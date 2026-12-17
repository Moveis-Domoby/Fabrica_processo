/**
 * Aparelho de toque (celular/tablet) ou estreito? (SESSAO-63; SESSAO-85: saiu
 * da sala para o motor das chamadas usar sem carregar a biblioteca do LiveKit.)
 */
export const ehAparelhoDeToque = () =>
  typeof window !== 'undefined' &&
  (window.matchMedia?.('(pointer: coarse)').matches === true || window.innerWidth < 768)
