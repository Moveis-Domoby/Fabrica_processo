import { supabase } from '@/lib/supabase'
import { mensagemDeErro } from './rede'
import { ehSoLeitura } from './soLeitura'
import type {
  ConversaResumo,
  CursorConversas,
  FiltroConversas,
  MembroChat,
  MensagemChat,
  MensagemFavorita,
  PaginaConversas,
  PaginaMensagens,
  PapelNoChat,
  Pessoa,
  ResultadoBusca,
  TipoMensagem,
} from './tipos'

/**
 * A camada de dados do chat (SESSAO-26 → Chat 2.0, SESSAO-60). Lei do dono: a
 * comunicação é por websocket; LEITURA só por página. ↩️ Decisão do dono
 * (02/12, SESSAO-68): 7 conversas (fora as fixadas, que vêm junto na 1ª
 * página) e 10 mensagens por página — e o TETO é do banco (a porta nunca
 * devolve mais, mesmo pedindo). Abrir uma conversa continua sendo uma ida ao
 * servidor; a próxima página só quando a pessoa rola até o topo. O resto é
 * POST. Erro de regra vem do banco já em português e é mostrado como veio.
 */
export const POR_PAGINA_CONVERSAS = 7
export const POR_PAGINA_MENSAGENS = 10
/** "Pular até a citada": no máximo 10 páginas (o banco recusa além de 100 mensagens). */
export const MAX_PAGINAS_ATE_CITADA = 10
export const POR_PAGINA_PESSOAS = 10
export const POR_PAGINA_FAVORITAS = 30
export const POR_PAGINA_BUSCA = 20

function falha(erro: { message: string }): Error {
  // sem rede, o navegador devolve "Failed to fetch": vira português com o que fazer
  return new Error(mensagemDeErro(erro.message))
}

/** Uma página da lista. A 1ª traz as fixadas, o total (o badge) e quantas estão arquivadas. */
export async function buscarConversas(
  cursor: CursorConversas | null,
  filtro: FiltroConversas = 'todas',
  busca = '',
): Promise<PaginaConversas> {
  const { data, error } = await supabase.rpc('plt_fn_chat_conversas_v2', {
    p_filtro: filtro,
    p_busca: busca.trim() || null,
    p_antes_em: cursor?.em ?? null,
    p_antes_id: cursor?.id ?? null,
    p_limite: POR_PAGINA_CONVERSAS,
  })
  if (error) throw falha(error)
  return montarPaginaConversas((data ?? []) as ConversaResumo[], cursor === null)
}

/**
 * A página da lista a partir das linhas (uma regra só — a busca e a abertura
 * do app, que já traz a 1ª página, usam esta): a 1ª página leva o total e as
 * arquivadas; a página normal (sem as fixadas) cheia tem próxima.
 */
export function montarPaginaConversas(itens: ConversaResumo[], primeira: boolean): PaginaConversas {
  const normais = itens.filter((c) => !c.fixada_em)
  const ultima = normais[normais.length - 1]
  return {
    itens,
    totalNaoLidas: primeira ? (itens[0]?.total_nao_lidas ?? 0) : null,
    arquivadas: primeira ? (itens[0]?.arquivadas ?? 0) : null,
    arquivadasNaoLidas: primeira ? (itens[0]?.arquivadas_nao_lidas ?? 0) : null,
    proximo:
      normais.length >= POR_PAGINA_CONVERSAS && ultima
        ? { em: ultima.atividade_em, id: ultima.conversa_id }
        : null,
  }
}

/** O resumo de UMA conversa (abrir por link, ou particular recém-aberta). */
export async function buscarConversa(conversaId: number): Promise<ConversaResumo | null> {
  const { data, error } = await supabase.rpc('plt_fn_chat_conversas_v2', {
    p_conversa_id: conversaId,
  })
  if (error) throw falha(error)
  return ((data ?? []) as ConversaResumo[])[0] ?? null
}

/**
 * Uma página de mensagens (10), da mais nova para a mais antiga. `ateId`:
 * "ir até a mensagem" — o banco confere que ela existe e não está a mais de
 * 100 mensagens; a página continua de 10 (quem pula pede as seguintes).
 */
export async function buscarMensagens(
  conversaId: number,
  antesId: number | null,
  ateId: number | null = null,
): Promise<PaginaMensagens> {
  // SESSAO-71: o grupo vazio do super admin lê pela porta dele (só leitura, com a trilha)
  const { data, error } = ehSoLeitura(conversaId)
    ? await supabase.rpc('plt_fn_chat_vazia_mensagens', {
        p_conversa_id: conversaId,
        p_antes_id: antesId,
        p_limite: POR_PAGINA_MENSAGENS,
      })
    : await supabase.rpc('plt_fn_chat_mensagens_v2', {
        p_conversa_id: conversaId,
        p_antes_id: antesId,
        p_limite: POR_PAGINA_MENSAGENS,
        ...(ateId ? { p_ate_id: ateId } : {}),
      })
  if (error) throw falha(error)
  const pagina = (data ?? {}) as Partial<PaginaMensagens>
  return {
    mensagens: pagina.mensagens ?? [],
    fixadas: pagina.fixadas ?? null,
    min_lida: Number(pagina.min_lida ?? 0),
    ponteiro: Number(pagina.ponteiro ?? 0),
    marcada_nao_lida: pagina.marcada_nao_lida ?? false,
  }
}

/** SESSAO-31 (D-131): editar a própria mensagem (a versão anterior fica guardada). */
export async function editarMensagem(mensagemId: number, texto: string): Promise<void> {
  const { error } = await supabase.rpc('plt_fn_chat_editar', {
    p_mensagem_id: mensagemId,
    p_texto: texto,
  })
  if (error) throw falha(error)
}

/**
 * Apagar a própria mensagem — ↩️ SESSAO-68 (o dono, 02/12: "apagar uma
 * mensagem de fato delete ela da existência"): o banco tira todo o conteúdo e
 * devolve os arquivos que ficaram sem uso; o navegador de quem apagou os tira
 * do armário. Se o armário falhar, a tela não trava (a limpeza diária pega).
 */
export async function apagarMensagem(mensagemId: number): Promise<void> {
  const { data, error } = await supabase.rpc('plt_fn_chat_apagar_v2', { p_mensagem_id: mensagemId })
  if (error) throw falha(error)
  const caminhos = ((data ?? {}) as { caminhos?: unknown }).caminhos
  const lista = Array.isArray(caminhos) ? caminhos.filter((c): c is string => typeof c === 'string') : []
  if (lista.length > 0) {
    try {
      await supabase.storage.from('plt-chat').remove(lista)
    } catch {
      // a limpeza diária dos arquivos sem uso tira o que escapar
    }
  }
}

/** SESSAO-31 (D-131): as versões anteriores — só o admin, só onde participa. */
export async function versoesDaMensagem(
  mensagemId: number,
): Promise<{ texto: string; trocada_por: string | null; trocada_em: string }[]> {
  const { data, error } = await supabase.rpc('plt_fn_chat_versoes', { p_mensagem_id: mensagemId })
  if (error) throw falha(error)
  return (data ?? []) as { texto: string; trocada_por: string | null; trocada_em: string }[]
}

export interface Envio {
  tipo?: TipoMensagem
  texto: string
  dados?: Record<string, unknown> | null
  respostaA?: number | null
  /** O id que o aparelho gerou: reenviar com o mesmo id não duplica. */
  clienteId: string
}

/** POST: a porta única de envio — devolve a mensagem pronta (quem envia não relê nada). */
export async function enviarMensagem(conversaId: number, envio: Envio): Promise<MensagemChat> {
  const { data, error } = await supabase.rpc('plt_fn_chat_enviar_v2', {
    p_conversa_id: conversaId,
    p_tipo: envio.tipo ?? 'texto',
    p_texto: envio.texto,
    p_dados: envio.dados ?? null,
    p_resposta_a: envio.respostaA ?? null,
    p_cliente_id: envio.clienteId,
  })
  if (error) throw falha(error)
  if (!data) throw new Error('A mensagem não voltou do servidor. Tente de novo.')
  return data as MensagemChat
}

/** POST: encaminhar para até 5 conversas (o servidor copia a original). */
export async function encaminharMensagem(
  mensagemId: number,
  conversas: number[],
  clienteId: string,
): Promise<{ conversa_id: number; mensagem_id: number }[]> {
  const { data, error } = await supabase.rpc('plt_fn_chat_encaminhar', {
    p_mensagem_id: mensagemId,
    p_conversas: conversas,
    p_cliente_id: clienteId,
  })
  if (error) throw falha(error)
  return (data ?? []) as { conversa_id: number; mensagem_id: number }[]
}

/** POST: reagir (o mesmo emoji de novo tira; outro troca). Devolve a reação que ficou. */
export async function reagir(mensagemId: number, emoji: string | null): Promise<string | null> {
  const { data, error } = await supabase.rpc('plt_fn_chat_reagir', {
    p_mensagem_id: mensagemId,
    p_emoji: emoji,
  })
  if (error) throw falha(error)
  return (data as string | null) ?? null
}

/** Quem reagiu (o toque no chip): 30 por vez, por nome. */
export async function quemReagiu(
  mensagemId: number,
  depois: { nome: string; id: string } | null,
): Promise<{ usuario_id: string; nome: string; foto_caminho: string | null; emoji: string; total: number }[]> {
  const { data, error } = await supabase.rpc('plt_fn_chat_reacoes', {
    p_mensagem_id: mensagemId,
    p_depois_nome: depois?.nome ?? null,
    p_depois_id: depois?.id ?? null,
  })
  if (error) throw falha(error)
  return (data ?? []) as {
    usuario_id: string
    nome: string
    foto_caminho: string | null
    emoji: string
    total: number
  }[]
}

/** POST: favoritar/desfavoritar (pessoal). */
export async function favoritar(mensagemId: number, favorita: boolean): Promise<boolean> {
  const { data, error } = await supabase.rpc('plt_fn_chat_favoritar', {
    p_mensagem_id: mensagemId,
    p_favorita: favorita,
  })
  if (error) throw falha(error)
  return Boolean(data)
}

/** As minhas favoritas de todas as conversas, a mais nova primeiro (cursor = id). */
export async function buscarFavoritas(antesId: number | null): Promise<MensagemFavorita[]> {
  const { data, error } = await supabase.rpc('plt_fn_chat_favoritas', {
    p_antes_id: antesId,
    p_limite: POR_PAGINA_FAVORITAS,
  })
  if (error) throw falha(error)
  return (data ?? []) as MensagemFavorita[]
}

/** POST: fixar/desafixar mensagem na conversa (P4: até 3). */
export async function fixarMensagem(mensagemId: number, fixar: boolean): Promise<void> {
  const { error } = await supabase.rpc('plt_fn_chat_fixar_mensagem', {
    p_mensagem_id: mensagemId,
    p_fixar: fixar,
  })
  if (error) throw falha(error)
}

export type AcaoConversa =
  | 'fixar'
  | 'desafixar'
  | 'arquivar'
  | 'desarquivar'
  | 'silenciar'
  | 'dessilenciar'
  | 'nao_lida'
  | 'lida'

export interface EstadoPreferencias {
  conversa_id: number
  fixada_em: string | null
  arquivada: boolean
  silenciada_ate: string | null
  marcada_nao_lida: boolean
}

/** POST: as preferências da pessoa na conversa. Devolve o estado novo. */
export async function preferir(
  conversaId: number,
  acao: AcaoConversa,
  ate: string | null = null,
): Promise<EstadoPreferencias> {
  const { data, error } = await supabase.rpc('plt_fn_chat_preferir', {
    p_conversa_id: conversaId,
    p_acao: acao,
    p_ate: ate,
  })
  if (error) throw falha(error)
  return data as EstadoPreferencias
}

/** "Dados da mensagem": quem leu (lida = true) ou quem falta, 20 por vez. */
export async function leitoresDaMensagem(
  mensagemId: number,
  lida: boolean,
  depois: { nome: string; id: string } | null,
): Promise<{ usuario_id: string; nome: string; foto_caminho: string | null; total: number }[]> {
  const { data, error } = await supabase.rpc('plt_fn_chat_leitores', {
    p_mensagem_id: mensagemId,
    p_lida: lida,
    p_depois_nome: depois?.nome ?? null,
    p_depois_id: depois?.id ?? null,
  })
  if (error) throw falha(error)
  return (data ?? []) as { usuario_id: string; nome: string; foto_caminho: string | null; total: number }[]
}

/** A busca de mensagens (na conversa ou em todas), 20 por página, a mais nova primeiro. */
export async function buscarNasMensagens(
  termo: string,
  conversaId: number | null,
  antesId: number | null,
): Promise<ResultadoBusca[]> {
  const { data, error } = await supabase.rpc('plt_fn_chat_buscar', {
    p_termo: termo,
    p_conversa_id: conversaId,
    p_antes_id: antesId,
    p_limite: POR_PAGINA_BUSCA,
  })
  if (error) throw falha(error)
  return (data ?? []) as ResultadoBusca[]
}

/** POST: o ponteiro de leitura só anda para frente. */
export async function marcarLida(conversaId: number, ateId: number): Promise<number> {
  const { data, error } = await supabase.rpc('plt_fn_chat_marcar_lida', {
    p_conversa_id: conversaId,
    p_ate_id: ateId,
  })
  if (error) throw falha(error)
  return Number(data ?? 0)
}

/** POST: a mesma particular para o par, quem quer que abra primeiro. */
export async function abrirParticular(outroId: string): Promise<number> {
  const { data, error } = await supabase.rpc('plt_fn_chat_abrir_particular', { p_outro: outroId })
  if (error) throw falha(error)
  return Number(data)
}

/** POST: só líder ou admin (o banco confere). */
export async function criarCanal(nome: string, membros: string[]): Promise<number> {
  const { data, error } = await supabase.rpc('plt_fn_chat_criar_canal', {
    p_nome: nome,
    p_membros: membros,
  })
  if (error) throw falha(error)
  return Number(data)
}

export async function renomearCanal(conversaId: number, nome: string): Promise<void> {
  const { error } = await supabase.rpc('plt_fn_chat_renomear_canal', {
    p_conversa_id: conversaId,
    p_nome: nome,
  })
  if (error) throw falha(error)
}

/** Membros, 10 por página. `papel` filtra (nos avisos: 'escritor'). */
export async function buscarMembros(parametros: {
  conversaId: number
  pagina: number
  papel?: PapelNoChat
}): Promise<{ membros: MembroChat[]; total: number }> {
  const { data, error } = await supabase.rpc('plt_fn_chat_membros', {
    p_conversa_id: parametros.conversaId,
    p_papel: parametros.papel ?? null,
    p_limite: POR_PAGINA_PESSOAS,
    p_deslocamento: parametros.pagina * POR_PAGINA_PESSOAS,
  })
  if (error) throw falha(error)
  const linhas = (data ?? []) as {
    usuario_id: string
    nome: string
    foto_caminho: string | null
    papel: PapelNoChat
    ativo: boolean
    total: number
  }[]
  return {
    membros: linhas.map((l) => ({
      id: l.usuario_id,
      nome: l.nome,
      foto_caminho: l.foto_caminho,
      papel: l.papel,
      ativo: l.ativo,
    })),
    total: linhas[0]?.total ?? 0,
  }
}

export async function adicionarMembros(conversaId: number, usuarios: string[]): Promise<number> {
  const { data, error } = await supabase.rpc('plt_fn_chat_adicionar_membros', {
    p_conversa_id: conversaId,
    p_usuarios: usuarios,
  })
  if (error) throw falha(error)
  return Number(data ?? 0)
}

export async function removerMembro(conversaId: number, usuarioId: string): Promise<void> {
  const { error } = await supabase.rpc('plt_fn_chat_remover_membro', {
    p_conversa_id: conversaId,
    p_usuario: usuarioId,
  })
  if (error) throw falha(error)
}

/** Avisos gerais: só o admin decide quem escreve (resposta 3 do dono). */
export async function definirEscritor(usuarioId: string, pode: boolean): Promise<void> {
  const { error } = await supabase.rpc('plt_fn_chat_definir_escritor', {
    p_usuario: usuarioId,
    p_pode: pode,
  })
  if (error) throw falha(error)
}

/**
 * Pessoas ativas para conversar ou pôr num canal: 10 por página, busca no
 * servidor (regra 17). Só colunas de trabalho — CPF e afins nem são legíveis.
 */
export async function buscarPessoas(parametros: {
  busca: string
  pagina: number
  exceto: string
}): Promise<{ pessoas: Pessoa[]; total: number }> {
  const de = parametros.pagina * POR_PAGINA_PESSOAS
  let consulta = supabase
    .from('plt_usuarios')
    .select('id, nome, foto_caminho', { count: 'exact' })
    .eq('ativo', true)
    .eq('conta_tablet', false) // a chave do tablet do setor não é gente
    .neq('id', parametros.exceto)
    .order('nome')
    .range(de, de + POR_PAGINA_PESSOAS - 1)
  const busca = parametros.busca.trim()
  if (busca) consulta = consulta.ilike('nome', `%${busca.replace(/[%_]/g, '')}%`)
  const { data, error, count } = await consulta
  if (error) throw falha(error)
  return { pessoas: (data ?? []) as Pessoa[], total: count ?? 0 }
}

/** Um id novo para o envio (o reenvio usa o mesmo — o banco não duplica). */
export function novoIdDeEnvio(): string {
  return crypto.randomUUID()
}
