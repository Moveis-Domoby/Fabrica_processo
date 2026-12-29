import { supabase } from '@/lib/supabase'
import type { RespostaDasEtiquetas } from './montar'

/**
 * SESSAO-94 · As etiquetas das peças numa leitura só (Lei §2): de todos os cards
 * marcados (até 100, na ordem em que saem) ou de um modelo (a tela de Modelos).
 */
export const CARDS_POR_IMPRESSAO = 100

export type AlvoDasEtiquetas = { cards: number[] } | { modelo: number }

export async function buscarEtiquetas(alvo: AlvoDasEtiquetas): Promise<RespostaDasEtiquetas> {
  const { data, error } = await supabase.rpc('plt_fn_etiquetas_pecas', {
    p_card_ids: 'cards' in alvo ? alvo.cards : null,
    p_modelo_id: 'modelo' in alvo ? alvo.modelo : null,
  })
  if (error) throw new Error(`Não deu para buscar as etiquetas: ${error.message}`)
  return data as RespostaDasEtiquetas
}
