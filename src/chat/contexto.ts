import { createContext, useContext } from 'react'

export interface EstadoChat {
  /** O canal da pessoa já está ouvindo (ou desistiu de esperar): a lista pode ler. */
  pronto: boolean
  /** Total de não lidas de todas as conversas — o badge do balão. */
  totalNaoLidas: number
  /**
   * A conversa aberta e à vista (a do balão ou a da tela cheia). Mensagem
   * nova nela não vira "não lida" — ela é marcada como lida na hora.
   */
  definirConversaVisivel: (conversaId: number | null) => void
}

export const ContextoChat = createContext<EstadoChat | null>(null)

/**
 * SESSAO-72: o mesmo estado para o CHAT DENTRO DA CHAMADA — a tela da chamada
 * mora acima das telas do app (fora deste provedor) e lê daqui. Vazio = sem o
 * chat nesta tela (o /tablet não monta o chat).
 */
const ouvintesDaPonte = new Set<() => void>()
export const ponteChat: {
  v?: EstadoChat
  /** SESSAO-72b: o chat da chamada se redesenha SÓ quando o estado do chat muda (nunca com o relógio da chamada). */
  assinar: (fn: () => void) => () => void
  definir: (v: EstadoChat | undefined) => void
} = {
  assinar(fn) {
    ouvintesDaPonte.add(fn)
    return () => void ouvintesDaPonte.delete(fn)
  },
  definir(v) {
    ponteChat.v = v
    for (const fn of [...ouvintesDaPonte]) fn()
  },
}

export function useChat(): EstadoChat {
  const estado = useContext(ContextoChat)
  if (!estado) throw new Error('useChat() precisa estar dentro de <ProvedorChat>.')
  return estado
}
