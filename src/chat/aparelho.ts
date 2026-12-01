/**
 * Jeitos do aparelho que o chat respeita — SESSAO-67 (auditoria).
 */

/** Aparelho de toque sem mouse (celular, tablet): Enter quebra a linha, o envio é pelo botão. */
export function aparelhoDeToque(): boolean {
  if (typeof window === 'undefined') return false
  return (
    window.matchMedia?.('(pointer: coarse)').matches === true &&
    window.matchMedia?.('(hover: hover)').matches !== true
  )
}

/** Quem pediu menos movimento no aparelho rola sem animação. */
export function rolagemSuave(): ScrollBehavior {
  if (typeof window === 'undefined') return 'auto'
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true ? 'auto' : 'smooth'
}
