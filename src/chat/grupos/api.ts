import { supabase } from '@/lib/supabase'
import { mensagemDeErro } from '../rede'
import type { MensagemFavorita } from '../tipos'
import type {
  CamposDaConversa,
  ConfigChat,
  ConversaExplorada,
  DadosConversa,
  DadosGrupoVazio,
  GrupoExcluido,
  MembroGrupo,
  PessoaCiencia,
  ResultadoEnquete,
  Visibilidade,
  Voto,
} from './tipos'

/**
 * A camada de dados dos grupos, canais de avisos e enquetes (SESSAO-65). Tudo
 * o que é escondido (dados do grupo, membros, explorar, quem votou, quem
 * confirmou) só vem no clique, uma página por vez (cursor no banco). O resto
 * é POST. Erro de regra vem do banco em português e é mostrado como veio.
 */
export const POR_PAGINA_MEMBROS = 20
export const POR_PAGINA_EXPLORAR = 20
export const POR_PAGINA_CIENCIA = 30
export const POR_PAGINA_VOTOS = 30

function falha(erro: { message: string }): Error {
  return new Error(mensagemDeErro(erro.message))
}

/** A configuração do chat e se EU posso criar grupo (no clique de "Novo grupo"). */
export async function lerConfigChat(): Promise<ConfigChat> {
  const { data, error } = await supabase.rpc('plt_fn_chat_config')
  if (error) throw falha(error)
  return data as ConfigChat
}

export async function definirConfigChat(criarGrupos: ConfigChat['criar_grupos']): Promise<ConfigChat> {
  const { data, error } = await supabase.rpc('plt_fn_chat_definir_config', { p_criar_grupos: criarGrupos })
  if (error) throw falha(error)
  return data as ConfigChat
}

export interface NovoGrupo {
  nome: string
  membros: string[]
  descricao: string
  visibilidade: Visibilidade
  soAdminsEnviam: boolean
  soAdminsEditam: boolean
}

export async function criarGrupo(g: NovoGrupo): Promise<number> {
  const { data, error } = await supabase.rpc('plt_fn_chat_criar_grupo', {
    p_nome: g.nome,
    p_membros: g.membros,
    p_descricao: g.descricao.trim() || null,
    p_visibilidade: g.visibilidade,
    p_so_admins_enviam: g.soAdminsEnviam,
    p_so_admins_editam: g.soAdminsEditam,
  })
  if (error) throw falha(error)
  return Number(data)
}

export interface NovoCanalAvisos {
  nome: string
  descricao: string
  /** null = a empresa toda. */
  setores: number[] | null
  obrigatorio: boolean
  escritores: string[]
}

export async function criarCanalAvisos(c: NovoCanalAvisos): Promise<number> {
  const { data, error } = await supabase.rpc('plt_fn_chat_criar_canal_avisos', {
    p_nome: c.nome,
    p_descricao: c.descricao.trim() || null,
    p_setores: c.setores,
    p_obrigatorio: c.obrigatorio,
    p_escritores: c.escritores,
  })
  if (error) throw falha(error)
  return Number(data)
}

export async function dadosDaConversa(conversaId: number): Promise<DadosConversa> {
  const { data, error } = await supabase.rpc('plt_fn_chat_dados_conversa', { p_conversa_id: conversaId })
  if (error) throw falha(error)
  return data as DadosConversa
}

export async function editarConversa(conversaId: number, campos: CamposDaConversa): Promise<DadosConversa> {
  const { data, error } = await supabase.rpc('plt_fn_chat_editar_conversa', {
    p_conversa_id: conversaId,
    p_campos: campos,
  })
  if (error) throw falha(error)
  return data as DadosConversa
}

export interface CursorMembros {
  ordem: number
  nome: string
  id: string
}

export async function membrosDaConversa(
  conversaId: number,
  busca: string,
  depois: CursorMembros | null,
): Promise<MembroGrupo[]> {
  const { data, error } = await supabase.rpc('plt_fn_chat_membros_v2', {
    p_conversa_id: conversaId,
    p_busca: busca.trim() || null,
    p_depois_ordem: depois?.ordem ?? null,
    p_depois_nome: depois?.nome ?? null,
    p_depois_id: depois?.id ?? null,
    p_limite: POR_PAGINA_MEMBROS,
  })
  if (error) throw falha(error)
  return (data ?? []) as MembroGrupo[]
}

export async function adicionarPessoas(conversaId: number, usuarios: string[]): Promise<number> {
  const { data, error } = await supabase.rpc('plt_fn_chat_adicionar_membros', {
    p_conversa_id: conversaId,
    p_usuarios: usuarios,
  })
  if (error) throw falha(error)
  return Number(data ?? 0)
}

export async function removerPessoa(conversaId: number, usuarioId: string): Promise<void> {
  const { error } = await supabase.rpc('plt_fn_chat_remover_membro', {
    p_conversa_id: conversaId,
    p_usuario: usuarioId,
  })
  if (error) throw falha(error)
}

export async function definirPapel(
  conversaId: number,
  usuarioId: string,
  papel: 'membro' | 'administrador' | 'escritor',
): Promise<void> {
  const { error } = await supabase.rpc('plt_fn_chat_definir_papel', {
    p_conversa_id: conversaId,
    p_usuario: usuarioId,
    p_papel: papel,
  })
  if (error) throw falha(error)
}

export async function sairDaConversa(conversaId: number): Promise<void> {
  const { error } = await supabase.rpc('plt_fn_chat_sair', { p_conversa_id: conversaId })
  if (error) throw falha(error)
}

/** SESSAO-71: excluir o grupo/canal (só quem criou — o banco confere). */
export async function excluirGrupo(conversaId: number): Promise<GrupoExcluido> {
  const { data, error } = await supabase.rpc('plt_fn_chat_excluir_grupo', { p_conversa_id: conversaId })
  if (error) throw falha(error)
  return data as GrupoExcluido
}

/** SESSAO-71: apagar o grupo excluído da minha lista (sem volta). */
export async function apagarDaLista(conversaId: number): Promise<void> {
  const { error } = await supabase.rpc('plt_fn_chat_apagar_da_lista', { p_conversa_id: conversaId })
  if (error) throw falha(error)
}

/** SESSAO-71: quem criou, quem excluiu e quem eram os membros de um grupo vazio (super admin, no clique). */
export async function dadosDoGrupoVazio(conversaId: number): Promise<DadosGrupoVazio> {
  const { data, error } = await supabase.rpc('plt_fn_chat_vazia_dados', { p_conversa_id: conversaId })
  if (error) throw falha(error)
  return data as DadosGrupoVazio
}

export async function explorar(
  tipo: 'grupos' | 'canais',
  busca: string,
  depois: { nome: string; id: number } | null,
): Promise<ConversaExplorada[]> {
  const { data, error } = await supabase.rpc('plt_fn_chat_explorar', {
    p_tipo: tipo,
    p_busca: busca.trim() || null,
    p_depois_nome: depois?.nome ?? null,
    p_depois_id: depois?.id ?? null,
    p_limite: POR_PAGINA_EXPLORAR,
  })
  if (error) throw falha(error)
  return (data ?? []) as ConversaExplorada[]
}

export async function entrarNaConversa(conversaId: number): Promise<void> {
  const { error } = await supabase.rpc('plt_fn_chat_entrar', { p_conversa_id: conversaId })
  if (error) throw falha(error)
}

export type FavoritaDaConversa = Pick<
  MensagemFavorita,
  'mensagem_id' | 'autor_id' | 'autor_nome' | 'tipo' | 'texto' | 'previa_dados' | 'apagada' | 'criada_em'
>

export async function favoritasDaConversa(conversaId: number, antesId: number | null): Promise<FavoritaDaConversa[]> {
  const { data, error } = await supabase.rpc('plt_fn_chat_favoritas_conversa', {
    p_conversa_id: conversaId,
    p_antes_id: antesId,
    p_limite: 30,
  })
  if (error) throw falha(error)
  return (data ?? []) as FavoritaDaConversa[]
}

// --- ciência dos avisos

export async function confirmarCiencia(mensagemId: number): Promise<{ qtd: number; minha: boolean }> {
  const { data, error } = await supabase.rpc('plt_fn_chat_ciente', { p_mensagem_id: mensagemId })
  if (error) throw falha(error)
  return data as { qtd: number; minha: boolean }
}

export async function listaDeCiencia(
  mensagemId: number,
  confirmaram: boolean,
  depois: { nome: string; id: string } | null,
): Promise<PessoaCiencia[]> {
  const { data, error } = await supabase.rpc('plt_fn_chat_ciencias', {
    p_mensagem_id: mensagemId,
    p_confirmaram: confirmaram,
    p_depois_nome: depois?.nome ?? null,
    p_depois_id: depois?.id ?? null,
    p_limite: POR_PAGINA_CIENCIA,
  })
  if (error) throw falha(error)
  return (data ?? []) as PessoaCiencia[]
}

export async function lembrarQuemFalta(mensagemId: number): Promise<number> {
  const { data, error } = await supabase.rpc('plt_fn_chat_lembrar_ciencia', { p_mensagem_id: mensagemId })
  if (error) throw falha(error)
  return Number(data ?? 0)
}

// --- enquetes

export async function votar(mensagemId: number, opcoes: number[]): Promise<ResultadoEnquete> {
  const { data, error } = await supabase.rpc('plt_fn_chat_votar', {
    p_mensagem_id: mensagemId,
    p_opcoes: opcoes,
  })
  if (error) throw falha(error)
  return data as ResultadoEnquete
}

export async function encerrarEnquete(mensagemId: number): Promise<void> {
  const { error } = await supabase.rpc('plt_fn_chat_encerrar_enquete', { p_mensagem_id: mensagemId })
  if (error) throw falha(error)
}

export async function quemVotou(
  mensagemId: number,
  opcao: number | null,
  depois: { nome: string; id: string } | null,
): Promise<Voto[]> {
  const { data, error } = await supabase.rpc('plt_fn_chat_votos', {
    p_mensagem_id: mensagemId,
    p_opcao: opcao,
    p_depois_nome: depois?.nome ?? null,
    p_depois_id: depois?.id ?? null,
    p_limite: POR_PAGINA_VOTOS,
  })
  if (error) throw falha(error)
  return (data ?? []) as Voto[]
}

/** Os setores (o público do canal de avisos) — só no clique do "Novo canal". */
export async function setoresAtivos(): Promise<{ id: number; nome: string }[]> {
  const { data, error } = await supabase
    .from('plt_setores')
    .select('id, nome')
    .eq('ativo', true)
    .order('ordem')
    .order('nome')
    .limit(100)
  if (error) throw falha(error)
  return (data ?? []) as { id: number; nome: string }[]
}
