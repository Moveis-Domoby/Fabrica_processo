import { createContext, useContext } from 'react'
import type { MensagemChat } from '../tipos'

/**
 * O que as bolhas de arquivo pedem à conversa (SESSAO-61): o visualizador
 * "encaminha" e "vai até a mensagem" pelos mesmos caminhos do menu da bolha.
 * Fora de uma conversa (a vitrine de um corpo solto), os botões somem.
 */
export interface AcoesDaMidia {
  irPara: (mensagemId: number) => void
  encaminhar: (m: MensagemChat) => void
}

export const ContextoMidia = createContext<AcoesDaMidia | null>(null)

export function useAcoesDaMidia(): AcoesDaMidia | null {
  return useContext(ContextoMidia)
}
