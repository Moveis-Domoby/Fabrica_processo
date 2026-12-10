/**
 * SESSAO-79 (frente 3 — provisória): "Para quando ficou combinado?" na janela
 * de "Não entregue". A MESMA regra do banco (plt_privado.fn_motivo_pede_data):
 * pelo texto do motivo, sem acento, sem maiúscula e sem espaço —
 *   · "Entrega reagendada"        → a data é obrigatória;
 *   · "Cliente cancelou o pedido" → o campo some;
 *   · os outros                    → a data é opcional.
 * O banco confere de novo: a tela só evita o vai e volta.
 */
export type RegraDataCombinada = 'obrigatoria' | 'opcional' | 'escondida'

/** O texto como o banco compara (fn_nome_comparavel): sem acento, minúsculo, sem espaço. */
export function textoComparavel(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, '')
}

export function regraDataCombinada(motivo: string | null | undefined): RegraDataCombinada {
  switch (textoComparavel(motivo ?? '')) {
    case 'entregareagendada':
      return 'obrigatoria'
    case 'clientecancelouopedido':
      return 'escondida'
    default:
      return 'opcional'
  }
}
