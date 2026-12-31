/**
 * SESSAO-100 (frente 3): "Outra opção" no "Não entregue" — o motivo escrito na
 * hora. A MESMA regra do banco (a porta do "não entregue"): pelo menos 3 letras
 * ou números (espaço, ponto e traço não contam) e até 200 letras. O banco
 * confere de novo; a tela só trava o botão.
 */
export const MOTIVO_OUTRO_MAX = 200

export function motivoOutroValido(texto: string): boolean {
  const limpo = texto.trim()
  return limpo.replace(/[^\p{L}\p{N}]/gu, '').length >= 3 && limpo.length <= MOTIVO_OUTRO_MAX
}
