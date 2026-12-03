import { useLocation } from 'react-router'

/**
 * SESSAO-69: a tela do chat ocupa a altura toda (sem a folga de baixo das
 * outras telas). As bolinhas flutuantes (sugestões, "em execução agora")
 * sobem acima da caixa de escrever ali, para não cobrir o campo nem o
 * microfone — no resto da plataforma, nada muda.
 */
export const FOLGA_DO_CHAT_PX = 96

export function useFolgaDoChat(): number {
  const { pathname } = useLocation()
  return pathname === '/inicio/chat' ? FOLGA_DO_CHAT_PX : 0
}
