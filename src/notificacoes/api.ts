import { supabase } from '@/lib/supabase'
import { sugestaoDoAviso } from '@/tech/regras'

/**
 * Avisos de plt_notificacoes (SESSAO-06 / D-09 / Q-18): o banco os cria
 * sozinho — 🟡/🔴 na entrega, divergência no recebimento, chegada em ESTOQUE.
 * Canal por ora é a plataforma (WhatsApp/e-mail é a Q-42, em aberto).
 * "Lida" é estado de leitura, não história — por isso aqui há UPDATE; o FATO
 * que gerou o aviso continua imutável em plt_eventos.
 */
export interface Aviso {
  id: number
  tipo: string
  titulo: string
  corpo: string
  card_id: number | null
  lida_em: string | null
  criada_em: string
  /** SESSAO-86: urgente = o cartão no canto da tela até o "Li" (só a porta lê ou fecha). */
  urgente?: boolean
  /** SESSAO-86: o super admin fechou o cartão no "X" (não conta como "Li"). */
  fechada_em?: string | null
  /** SESSAO-86: o que o cartão urgente mostra (só no urgente em aberto). */
  extra?: ExtraDoUrgente | null
}

/** SESSAO-86: o que o cartão urgente mostra — calculado pelo banco. */
export interface ExtraDoUrgente {
  pedido?: number
  conversa_id?: number
  /** É o "Preciso remarcar" (o pedido saiu da rota pela resposta do cliente). */
  remarcar?: boolean
  /** O pedido continua fora da rota (o "Remarcar" aparece). */
  fora_da_rota?: boolean
  remarcado?: { dia: string; por?: string }
  /** O "X" — só o super admin (a porta confere de novo). */
  pode_fechar?: boolean
}

/** SESSAO-86: o foco do toque no aviso urgente do sino vai para a pilha de cartões. */
export const ID_AVISOS_URGENTES = 'avisos-urgentes'

/** SESSAO-86: o urgente ainda em aberto (sem "Li" e sem o "X") — o que vira cartão. */
export const urgenteAberto = (a: Pick<Aviso, 'urgente' | 'lida_em' | 'fechada_em'>) =>
  a.urgente === true && a.lida_em === null && !a.fechada_em

/** SESSAO-86: o número do pedido do aviso (o banco manda; os antigos trazem no texto). */
export function pedidoDoAviso(aviso: Pick<Aviso, 'corpo' | 'extra'>): number | null {
  if (aviso.extra?.pedido) return aviso.extra.pedido
  const achado = /Pedido ([0-9]+)/.exec(aviso.corpo)
  return achado ? Number(achado[1]) : null
}

/** SESSAO-86: "Remarcar" — Rotas › Programação › Programar, já buscando o pedido. */
export const destinoRemarcar = (numero: number) => `/fabrica/rotas/programacao?busca=${numero}`

/**
 * Para onde tocar no aviso leva (nulo = só marca como lido). SESSAO-31
 * (D-129): a devolução abre direto a telinha "Decidir situação" no Estoque.
 */
export function destinoDoAviso(
  aviso: Pick<Aviso, 'tipo' | 'card_id'> & { titulo?: string; corpo?: string; extra?: ExtraDoUrgente | null },
): string | null {
  // SESSAO-46 (D-264): "Sugestão #N pronta para testar" / "… recusada" abrem a ficha da sugestão.
  const sugestao = sugestaoDoAviso({ tipo: aviso.tipo, titulo: aviso.titulo ?? '' })
  if (sugestao !== null) return `?sugestao=${sugestao}`
  if (aviso.tipo === 'devolucao_decidir' && aviso.card_id !== null) {
    return `/fabrica/logistica/estoque?devolucao=${aviso.card_id}`
  }
  // SESSAO-41 (D-191): o pedido de troca de senha abre o aviso urgente (Liberar / Não liberar).
  if (aviso.tipo === 'senha_pedido') return '?senhas=1'
  // D-202 (28/10): os erros novos levam à tela onde se resolve (só admin chega lá).
  // ↪️ SESSAO-87: as duas chaves moram em Configurações › Integrações, no bloco certo.
  if (aviso.tipo === 'estoque_tiny_parado') return '/configuracoes/integracoes?aba=tiny'
  if (aviso.tipo === 'webhook_falhou') return '/configuracoes/integracoes?aba=outros'
  // SESSAO-41 · ajuste (D-198): o card esquecido abre a pergunta urgente (Sim / Não).
  if (aviso.tipo === 'card_esquecido') return '?esquecidos=1'
  // SESSAO-47: o pedido que o Tiny levou adiante com produto por liberar — o aviso
  // leva à Expedição já no filtro deles (é lá que se devolve ao PCP).
  if (aviso.tipo === 'pedido_adiantado_tiny')
    return '/fabrica/logistica/expedicao?filtro=saiu_do_pcp'
  // SESSAO-48 (frente 2): a peça cancelada na produção abre, no PCP, a janela
  // "O que aconteceu?" do pedido (o card do aviso é o do pedido).
  if (aviso.tipo === 'peca_cancelada_pcp' && aviso.card_id !== null)
    return `/fabrica/producao/pcp?aviso=${aviso.card_id}`
  // SESSAO-48 (frente 3): o pedido cancelado no Tiny com móveis em produção abre,
  // no Estoque (a casa das decisões da logística), a janela "Para onde vai este móvel?".
  if (aviso.tipo === 'pedido_cancelado_decidir' && aviso.card_id !== null)
    return `/fabrica/logistica/estoque?destino=${aviso.card_id}`
  // SESSAO-56 (ajustes — resposta do dono, 23/11): a busca de endereço fora há
  // 1 hora ou mais abre Rotas (é lá que se marca o ponto à mão).
  if (aviso.tipo === 'busca_endereco_fora') return '/fabrica/rotas/programacao'
  // SESSAO-79: o resumo diário dos pedidos prontos esperando programação abre a
  // Programação de caminhão já no filtro de atrasados.
  if (aviso.tipo === 'prontos_sem_programacao') return '/fabrica/rotas/programacao?previsao=atrasados'
  // SESSAO-80: a resposta do cliente à mensagem da véspera abre a rota programada.
  // ↪️ SESSAO-86: o "Preciso remarcar" (o pedido saiu da rota) abre Programar já no pedido.
  if (aviso.tipo === 'cliente_aviso_entrega') {
    const numero = pedidoDoAviso({ corpo: aviso.corpo ?? '', extra: aviso.extra })
    if (numero !== null && (aviso.extra?.remarcar || aviso.titulo?.startsWith('Cliente tirado da rota')))
      return destinoRemarcar(numero)
    return '/fabrica/rotas/programacao?aba=programadas'
  }
  // SESSAO-84: a mensagem com data de domingo abre a Programação (é lá que se vê o que foi prometido)
  if (aviso.tipo === 'mensagem_domingo') return '/fabrica/rotas/programacao'
  // SESSAO-82b: o pedido de vaga abre a aba da logística; a resposta, os pedidos de vaga do vendedor
  if (aviso.tipo === 'vaga_pedido') return '/fabrica/rotas/programacao?aba=vagas'
  if (aviso.tipo === 'vaga_resposta') return '/comercial/painel-do-vendedor?vagas=1'
  // SESSAO-31 (§3): responsável e menção abrem a janela do card, ali mesmo.
  // SESSAO-42: "Móvel pulou a montagem" (saiu do setor sem ninguém iniciar) também.
  if (
    (aviso.tipo === 'card_responsavel' ||
      aviso.tipo === 'card_mencao' ||
      aviso.tipo === 'execucao_pulada') &&
    aviso.card_id !== null
  ) {
    return `?card=${aviso.card_id}`
  }
  return null
}

/**
 * O sino: os mais novos E todos os urgentes em aberto (por mais antigos que
 * sejam), numa requisição só — a mesma leitura serve aos cartões urgentes
 * (SESSAO-86, Lei §3). A porta lê só os da pessoa logada; o `usuarioId` é a
 * chave do cache.
 */
export async function buscarAvisos(_usuarioId: string, limite = 20): Promise<Aviso[]> {
  const { data, error } = await supabase.rpc('plt_fn_meus_avisos', { p_limite: limite })
  if (error) throw new Error(`Não deu para carregar os avisos: ${error.message}`)
  return (data ?? []) as Aviso[]
}

/**
 * Histórico completo de avisos, paginado NO SERVIDOR (SESSAO-23 — "Ver todos"
 * do sino; regra 17: a tela só requisita a página que mostra, e o total vem da
 * mesma consulta).
 */
export async function buscarAvisosPagina(parametros: {
  usuarioId: string
  pagina: number
  porPagina: number
}): Promise<{ avisos: Aviso[]; total: number }> {
  const { usuarioId, pagina, porPagina } = parametros
  const de = (pagina - 1) * porPagina
  const { data, error, count } = await supabase
    .from('plt_notificacoes')
    .select('id, tipo, titulo, corpo, card_id, lida_em, criada_em, urgente, fechada_em', { count: 'exact' })
    .eq('destinatario_id', usuarioId)
    .order('criada_em', { ascending: false })
    .range(de, de + porPagina - 1)
  if (error) throw new Error(`Não deu para carregar os avisos: ${error.message}`)
  return { avisos: (data ?? []) as Aviso[], total: count ?? 0 }
}

export async function marcarAvisoLido(id: number): Promise<void> {
  const { error } = await supabase
    .from('plt_notificacoes')
    .update({ lida_em: new Date().toISOString() })
    .eq('id', id)
  if (error) throw new Error(`Não deu para marcar o aviso como lido: ${error.message}`)
}

/** Apagar UM aviso já lido (a história do fato segue em plt_eventos). */
export async function apagarAviso(id: number): Promise<void> {
  const { error } = await supabase.from('plt_notificacoes').delete().eq('id', id)
  if (error) throw new Error(`Não deu para apagar o aviso: ${error.message}`)
}

/** Apagar todos os avisos já lidos — o RLS só deixa apagar os seus, lidos. */
export async function apagarLidas(usuarioId: string): Promise<void> {
  const { error } = await supabase
    .from('plt_notificacoes')
    .delete()
    .eq('destinatario_id', usuarioId)
    .eq('urgente', false) // SESSAO-86: o urgente não se apaga (o banco também trava)
    .not('lida_em', 'is', null)
  if (error) throw new Error(`Não deu para apagar os avisos lidos: ${error.message}`)
}

export async function marcarTodosLidos(usuarioId: string): Promise<void> {
  const { error } = await supabase
    .from('plt_notificacoes')
    .update({ lida_em: new Date().toISOString() })
    .eq('destinatario_id', usuarioId)
    .eq('urgente', false) // SESSAO-86: o urgente só sai pelo "Li" (o banco também trava)
    .is('lida_em', null)
  if (error) throw new Error(`Não deu para marcar os avisos como lidos: ${error.message}`)
}

/** SESSAO-86: o "Li" do cartão urgente (a única porta que lê o urgente). */
export async function lerUrgente(id: number): Promise<void> {
  const { error } = await supabase.rpc('plt_fn_aviso_urgente_li', { p_id: id })
  if (error) throw new Error(`Não deu para confirmar a leitura: ${error.message}`)
}

/** SESSAO-86: o "X" do cartão urgente — só o super admin (a porta recusa os outros). */
export async function fecharUrgente(id: number): Promise<void> {
  const { error } = await supabase.rpc('plt_fn_aviso_urgente_fechar', { p_id: id })
  if (error) throw new Error(`Não deu para fechar o aviso: ${error.message}`)
}
