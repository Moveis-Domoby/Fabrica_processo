import { supabase } from '@/lib/supabase'
import type { Resumo, SituacaoVersao } from '../../supabase/functions/_shared/pacote-do-movel.ts'

/**
 * Fábrica › Produtos › Modelos (SESSAO-88). Os modelos que o FACTORY manda, as
 * versões, a aprovação e a ligação com os produtos do Tiny da fábrica. Cada
 * chamada é UMA porta do banco (Lei §2–§3): a lista por cursor, o detalhe no
 * clique, uma ação por toque.
 */

export type { Resumo, SituacaoVersao }

export type FiltroModelos = 'esperando' | 'aprovados' | 'recusados' | 'rascunhos' | 'sem_produto' | 'com_3d'

export const ROTULO_FILTRO: Record<FiltroModelos, string> = {
  esperando: 'Esperando aprovação',
  aprovados: 'Aprovados',
  recusados: 'Recusados',
  rascunhos: 'Rascunhos',
  sem_produto: 'Sem produto ligado',
  com_3d: 'Com 3D',
}

export const ROTULO_SITUACAO: Record<SituacaoVersao, string> = {
  rascunho: 'Rascunho',
  pendente: 'Esperando aprovação',
  aprovada: 'Aprovada',
  recusada: 'Recusada',
  substituida: 'Substituída',
}

export const ROTULO_ORIGEM: Record<string, string> = {
  factory: 'FACTORY',
  carga_inicial: 'Carga inicial',
  teste: 'Teste',
  // SESSAO-93: o puxador que roda o leitor do FACTORY no PC do dono
  puxada_factory: 'Puxada do FACTORY',
}

export const POR_PAGINA_MODELOS = 50

export interface ModeloDaLista {
  id: number
  codigo: string
  nome: string
  linha: string | null
  foto: string | null
  versao: number | null
  situacao: SituacaoVersao
  versao_aprovada: number | null
  esperando: boolean
  produtos_ligados: number
  chegou_em: string
  /** SESSAO-89: alguma versão tem a forma 3D (o selo "3D") */
  tem_3d: boolean
  /** SESSAO-93: a versão que espera aprovação (o "Aprovar os selecionados") */
  pendente_id: number | null
}

export interface PaginaModelos {
  itens: ModeloDaLista[]
  proximo: { em: string; id: number } | null
  esperando: number
}

export async function listarModelos(
  busca: string,
  filtro: FiltroModelos | null,
  cursor: { em: string; id: number } | null,
): Promise<PaginaModelos> {
  const { data, error } = await supabase.rpc('plt_fn_modelos_lista', {
    p_busca: busca.trim() || null,
    p_filtro: filtro,
    p_cursor_em: cursor?.em ?? null,
    p_cursor_id: cursor?.id ?? null,
    p_limite: POR_PAGINA_MODELOS,
  })
  if (error) throw new Error(`Não deu para carregar os modelos: ${error.message}`)
  return data as PaginaModelos
}

export interface VersaoDoModelo {
  id: number
  codigo: string
  versao: number
  situacao: SituacaoVersao
  origem: string
  nome: string
  recebida_em: string
  alterado_em: string | null
  tamanho_bytes: number
  chave: string | null
  decidida_em: string | null
  decidida_por: string | null
  motivo: string | null
  /** SESSAO-89: onde está a forma 3D desta versão (nulo = sem 3D) */
  forma3d: string | null
}

export interface ProdutoLigado {
  tiny_id: number
  descricao: string | null
  codigo: string | null
  imagem: string | null
  ligado_em: string
  ligado_por: string | null
  pela_sugestao: boolean
}

export interface DetalheModelo {
  modelo: {
    id: number
    codigo: string
    nome: string
    linha: string | null
    situacao: SituacaoVersao
    foto: string | null
    chegou_em: string
    produtos_ligados: number
    unido_a: string | null
  }
  unidos: string[]
  pode_unir: boolean
  versoes: VersaoDoModelo[]
  pendente: { id: number; versao: number; resumo: Resumo; forma3d: string | null } | null
  aprovada: { id: number; versao: number; resumo: Resumo; decidida_em: string; forma3d: string | null } | null
  ultima: { id: number; versao: number; resumo: Resumo; forma3d: string | null } | null
  /** SESSAO-89: o 3D que vale (a aprovada; sem ela, a mais nova com forma) — nulo = sem 3D */
  forma3d: Forma3dDoModelo | null
  produtos: ProdutoLigado[]
}

/** A versão cuja forma 3D a tela mostra. */
export interface Forma3dDoModelo {
  versao_id: number
  versao: number
  situacao: SituacaoVersao
  caminho: string
}

export async function buscarDetalheModelo(id: number): Promise<DetalheModelo> {
  const { data, error } = await supabase.rpc('plt_fn_modelo_detalhe', { p_modelo_id: id })
  if (error) throw new Error(`Não deu para abrir o modelo: ${error.message}`)
  const d = data as DetalheModelo
  // SESSAO-89: o resumo guardado é imutável (a versão 0 da carga diz 'não tem'); quem
  // diz se há 3D é o arquivo — a tela nunca mostra 'não tem' com o 3D disponível
  for (const v of [d.pendente, d.aprovada, d.ultima]) {
    if (v?.forma3d) v.resumo = { ...v.resumo, tem_forma3d: true }
  }
  return d
}

/** SESSAO-89: o endereço próprio do 3D — o modelo e a forma da versão pedida (ou da que vale), numa leitura. */
export interface Forma3dDoEndereco {
  modelo: { id: number; codigo: string; nome: string; foto: string | null }
  versao_existe: boolean
  forma3d: Forma3dDoModelo | null
}

export async function buscarForma3dDoModelo(codigo: string, versao: number | null): Promise<Forma3dDoEndereco> {
  const { data, error } = await supabase.rpc('plt_fn_modelo_forma3d', { p_codigo: codigo, p_versao: versao })
  if (error) throw new Error(error.code === 'P0002' ? 'Modelo não encontrado.' : `Não deu para abrir o modelo: ${error.message}`)
  return data as Forma3dDoEndereco
}

/** O endereço do 3D de um modelo (com a versão e a peça, quando pedidas). */
export function enderecoDo3d(codigo: string, opcoes: { versao?: number | null; peca?: number | null } = {}): string {
  const q = new URLSearchParams()
  if (opcoes.versao != null) q.set('versao', String(opcoes.versao))
  if (opcoes.peca != null) q.set('peca', String(opcoes.peca))
  const busca = q.toString()
  return `/fabrica/produtos/modelos/${encodeURIComponent(codigo)}/3d${busca ? `?${busca}` : ''}`
}

async function acao(nome: string, args: Record<string, unknown>): Promise<Record<string, unknown>> {
  const { data, error } = await supabase.rpc(nome, args)
  if (error) throw new Error(error.message)
  return (data ?? {}) as Record<string, unknown>
}

export const aprovarVersao = (versaoId: number) => acao('plt_fn_modelo_aprovar', { p_versao_id: versaoId })

/** SESSAO-93: "Aprovar os selecionados" — a mesma porta do aprovar de um, uma vez por versão (até 100). */
export interface ResultadoDoLote {
  aprovadas: number
  ja_aprovadas: number
  falhas: { versao_id: number; erro: string }[]
}
export async function aprovarVersoes(versaoIds: number[]): Promise<ResultadoDoLote> {
  const { data, error } = await supabase.rpc('plt_fn_modelos_aprovar', { p_versao_ids: versaoIds })
  if (error) throw new Error(error.message)
  return data as ResultadoDoLote
}

/** SESSAO-93: uma peça física da versão (o número é o da forma 3D, da etiqueta e do QR). */
export interface PecaDoModelo {
  numero: number
  copia: number
  nome: string
  tipo: 'chapa' | 'tubo'
  comprimento_mm: number
  largura_mm: number | null
  espessura_mm: number | null
  perfil: string | null
  parede_mm: number | null
  material: string
  veio: boolean | null
  fitas: { c1: string | null; c2: string | null; l1: string | null; l2: string | null }
  colagem: { tipo: 'D' | 'E'; par: number } | null
  usinagens: number
}

export interface PaginaPecas {
  itens: PecaDoModelo[]
  proximo: { numero: number; copia: number } | null
}

export const POR_PAGINA_PECAS = 50

/** As peças de uma versão, por cursor (50 por vez) — só quando a pessoa pede para ver. */
export async function listarPecasDaVersao(versaoId: number, cursor: { numero: number; copia: number } | null): Promise<PaginaPecas> {
  const { data, error } = await supabase.rpc('plt_fn_modelo_pecas', {
    p_versao_id: versaoId,
    p_depois_numero: cursor?.numero ?? null,
    p_depois_copia: cursor?.copia ?? null,
    p_limite: POR_PAGINA_PECAS,
  })
  if (error) throw new Error(`Não deu para carregar as peças: ${error.message}`)
  return data as PaginaPecas
}
export const recusarVersao = (versaoId: number, motivo: string) =>
  acao('plt_fn_modelo_recusar', { p_versao_id: versaoId, p_motivo: motivo })
export const ligarProdutos = (modeloId: number, tinyIds: number[], pelaSugestao = false) =>
  acao('plt_fn_modelo_ligar', { p_modelo_id: modeloId, p_tiny_ids: tinyIds, p_pela_sugestao: pelaSugestao })
export const desligarProduto = (modeloId: number, tinyId: number) =>
  acao('plt_fn_modelo_desligar', { p_modelo_id: modeloId, p_tiny_id: tinyId })
export const unirModelos = (modeloId: number, destinoId: number) =>
  acao('plt_fn_modelo_unir', { p_modelo_id: modeloId, p_destino_id: destinoId })

export interface ProdutoDoTiny {
  tiny_id: number
  codigo: string | null
  descricao: string
  imagem: string | null
  modelo: { id: number; codigo: string; nome: string; tem_3d: boolean } | null
  sugestao: { id: number; codigo: string; nome: string; nota: number } | null
}

export interface PaginaProdutos {
  itens: ProdutoDoTiny[]
  proximo: { descricao: string; id: number } | null
  contas: { com_modelo: number; sem_modelo: number } | null
}

export async function listarProdutosDoTiny(parametros: {
  busca: string
  semModelo: boolean
  cursor: { descricao: string; id: number } | null
  parecidoCom?: number | null
  limite?: number
}): Promise<PaginaProdutos> {
  const { data, error } = await supabase.rpc('plt_fn_modelos_produtos', {
    p_busca: parametros.busca.trim() || null,
    p_sem_modelo: parametros.semModelo,
    p_cursor_desc: parametros.cursor?.descricao ?? null,
    p_cursor_id: parametros.cursor?.id ?? null,
    p_limite: parametros.limite ?? POR_PAGINA_MODELOS,
    p_parecido_com: parametros.parecidoCom ?? null,
  })
  if (error) throw new Error(`Não deu para carregar os produtos do Tiny: ${error.message}`)
  return data as PaginaProdutos
}
