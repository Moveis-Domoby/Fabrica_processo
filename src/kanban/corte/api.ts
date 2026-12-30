import { supabase } from '@/lib/supabase'
import type { DesenhoDoProjeto } from '../../../supabase/functions/_shared/projeto-factory.ts'
import type { Maquina, MotivoEncerrado } from './corte'

/**
 * SESSAO-96 · a camada de dados das chapas do FACTORY. Cada tela pede só o que
 * mostra (Lei §2): a lista da máquina (1 requisição, por cursor), o detalhe de um
 * projeto (1 no clique) e o desenho das chapas (1 arquivo do armário, só quando
 * alguém toca numa chapa — e guardado: a mesma versão não baixa duas vezes).
 */

export interface ProjetoDaLista {
  id: number
  codigo: string
  nome: string
  tipo: 'pedido' | 'minimarcenaria'
  recebido_em: string
  versao: number
  chapas: number
  cortadas: number
  tempo_s: number
  falta_s: number
  materiais: string[]
  pedidos: number[]
  plano_mudou: number
  /** SESSAO-96c: o projeto de pedido encerrado (o motivo) — nulo = aberto. */
  encerrado: MotivoEncerrado | null
}

export interface ListaDeChapas {
  maquina: Maquina
  setor_id: number | null
  ocupacao: { chapas: number; tempo_s: number; mini_chapas: number; mini_tempo_s: number } | null
  projetos: ProjetoDaLista[]
  proximo: { em: string; id: number } | null
  pode_ligar: boolean
}

export async function listaDeChapas(
  maquina: Maquina,
  depoisDe: { em: string; id: number } | null = null,
  incluirCortados = false,
): Promise<ListaDeChapas> {
  const { data, error } = await supabase.rpc('plt_fn_chapas_lista', {
    p_maquina: maquina,
    p_cursor_em: depoisDe?.em ?? null,
    p_cursor_id: depoisDe?.id ?? null,
    p_limite: 30,
    p_incluir_cortados: incluirCortados,
  })
  if (error) throw new Error(`Não deu para carregar as chapas: ${error.message}`)
  return data as ListaDeChapas
}

export interface ChapaDoProjeto {
  id: number
  maquina: Maquina
  ordem: number
  numero: number
  material: string
  espessura: number
  largura: number
  altura: number
  sobra: boolean
  pecas: number
  tempo_s: number | null
  moveis: string[]
  sobra_texto: string | null
  cortada_em: string | null
  cortada_por: string | null
}

export interface DetalheDoProjeto {
  projeto: { id: number; codigo: string; nome: string; tipo: 'pedido' | 'minimarcenaria'; pasta: string | null; recebido_em: string; encerrado: MotivoEncerrado | null }
  versao: { id: number; versao: number; recebida_em: string; arquivo_hora: string | null; arquivo: string; tempo_total_s: number | null; aferido: boolean | null }
  chapas: ChapaDoProjeto[]
  plano_mudou: number
  pedidos: { ligacao_id: number; numero: number; pelo_nome: boolean; ligado_em: string; ligado_por: string | null }[]
  moveis: { chave: string; nome: string | null; pecas: number }[]
  moveis_a_mais: number
  cards: { movel: string; card_id: number; rotulo: string; confirmado_por: string | null; confirmado_em: string }[]
  cards_dos_pedidos: { card_id: number; pedido: number; rotulo: string }[]
  pode_ligar: boolean
}

export async function detalheDoProjeto(projetoId: number, maquina: Maquina | null): Promise<DetalheDoProjeto> {
  const { data, error } = await supabase.rpc('plt_fn_chapas_projeto', { p_projeto_id: projetoId, p_maquina: maquina })
  if (error) throw new Error(`Não deu para abrir o projeto: ${error.message}`)
  return data as DetalheDoProjeto
}

/** O desenho das chapas (o arquivo compactado do armário), lido no aparelho. */
export async function desenhoDoProjeto(caminho: string): Promise<DesenhoDoProjeto> {
  const { data, error } = await supabase.storage.from('plt-cortes').download(caminho)
  if (error || !data) throw new Error('Não deu para baixar o desenho das chapas. Tente de novo.')
  const fluxo = data.stream().pipeThrough(new DecompressionStream('gzip'))
  return JSON.parse(await new Response(fluxo).text()) as DesenhoDoProjeto
}

export async function marcarChapa(chapaId: number, cortada: boolean, operadorId?: string): Promise<{ faltam?: number; repetido: boolean }> {
  const { data, error } = await supabase.rpc('plt_fn_chapa_marcar', {
    p_chapa_id: chapaId,
    p_cortada: cortada,
    p_operador_id: operadorId ?? null,
  })
  if (error) throw new Error(error.message)
  return data as { faltam?: number; repetido: boolean }
}

export async function conferirPlano(projetoId: number, operadorId?: string): Promise<void> {
  const { error } = await supabase.rpc('plt_fn_corte_plano_conferido', { p_projeto_id: projetoId, p_operador_id: operadorId ?? null })
  if (error) throw new Error(error.message)
}

export async function ligarPedido(projetoId: number, numero: number): Promise<void> {
  const { error } = await supabase.rpc('plt_fn_corte_ligar', { p_projeto_id: projetoId, p_pedido_numero: numero })
  if (error) throw new Error(error.message)
}

export async function desligarPedido(ligacaoId: number): Promise<void> {
  const { error } = await supabase.rpc('plt_fn_corte_desligar', { p_ligacao_id: ligacaoId })
  if (error) throw new Error(error.message)
}

export async function movelDoCard(projetoId: number, movel: string, cardId: number | null): Promise<void> {
  const { error } = await supabase.rpc('plt_fn_corte_movel_card', { p_projeto_id: projetoId, p_movel_chave: movel, p_card_id: cardId })
  if (error) throw new Error(error.message)
}

export interface ProjetoDeFora {
  id: number
  codigo: string
  nome: string
  pasta: string | null
  sugestao: 'minimarcenaria' | null
  aceito_tipo: 'pedido' | 'minimarcenaria' | null
  aceito_em: string | null
  visto_em: string
}

export async function projetosDeFora(depoisDe: { em: string; id: number } | null = null): Promise<{ projetos: ProjetoDeFora[]; proximo: { em: string; id: number } | null }> {
  const { data, error } = await supabase.rpc('plt_fn_cortes_fora', { p_cursor_em: depoisDe?.em ?? null, p_cursor_id: depoisDe?.id ?? null, p_limite: 30 })
  if (error) throw new Error(`Não deu para carregar a lista: ${error.message}`)
  return data as { projetos: ProjetoDeFora[]; proximo: { em: string; id: number } | null }
}

export async function aceitarProjeto(projetoId: number, tipo: 'pedido' | 'minimarcenaria', numero?: number): Promise<void> {
  const { error } = await supabase.rpc('plt_fn_corte_aceitar', { p_projeto_id: projetoId, p_tipo: tipo, p_pedido_numero: numero ?? null })
  if (error) throw new Error(error.message)
}

export interface CorteDoCard {
  projetos: {
    id: number
    codigo: string
    nome: string
    versao: number
    recebida_em: string
    pelo_nome: boolean
    so_dele: boolean
    plano_mudou: number
    encerrado: MotivoEncerrado | null
    moveis_a_mais: number
    chapas: (Pick<ChapaDoProjeto, 'id' | 'maquina' | 'ordem' | 'numero' | 'material' | 'espessura' | 'sobra' | 'pecas' | 'tempo_s' | 'cortada_em' | 'cortada_por'>)[]
  }[]
}

export async function corteDoCard(cardId: number): Promise<CorteDoCard> {
  const { data, error } = await supabase.rpc('plt_fn_card_corte', { p_card_id: cardId })
  if (error) throw new Error(`Não deu para carregar o corte: ${error.message}`)
  return data as CorteDoCard
}
