import { supabase } from '@/lib/supabase'
import type { Resumo, SituacaoVersao } from '../../supabase/functions/_shared/pacote-do-movel.ts'

/**
 * Fábrica › Produtos › Modelos (SESSAO-88). Os modelos que o FACTORY manda, as
 * versões, a aprovação e a ligação com os produtos do Tiny da fábrica. Cada
 * chamada é UMA porta do banco (Lei §2–§3): a lista por cursor, o detalhe no
 * clique, uma ação por toque.
 */

export type { Resumo, SituacaoVersao }

export type FiltroModelos = 'esperando' | 'aprovados' | 'recusados' | 'rascunhos' | 'sem_produto'

export const ROTULO_FILTRO: Record<FiltroModelos, string> = {
  esperando: 'Esperando aprovação',
  aprovados: 'Aprovados',
  recusados: 'Recusados',
  rascunhos: 'Rascunhos',
  sem_produto: 'Sem produto ligado',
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
  pendente: { id: number; versao: number; resumo: Resumo } | null
  aprovada: { id: number; versao: number; resumo: Resumo; decidida_em: string } | null
  ultima: { id: number; versao: number; resumo: Resumo } | null
  produtos: ProdutoLigado[]
}

export async function buscarDetalheModelo(id: number): Promise<DetalheModelo> {
  const { data, error } = await supabase.rpc('plt_fn_modelo_detalhe', { p_modelo_id: id })
  if (error) throw new Error(`Não deu para abrir o modelo: ${error.message}`)
  return data as DetalheModelo
}

async function acao(nome: string, args: Record<string, unknown>): Promise<Record<string, unknown>> {
  const { data, error } = await supabase.rpc(nome, args)
  if (error) throw new Error(error.message)
  return (data ?? {}) as Record<string, unknown>
}

export const aprovarVersao = (versaoId: number) => acao('plt_fn_modelo_aprovar', { p_versao_id: versaoId })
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
  modelo: { id: number; codigo: string; nome: string } | null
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
