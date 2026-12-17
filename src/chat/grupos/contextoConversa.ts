import { createContext, useContext } from 'react'
import type { TipoConversa, MensagemChat } from '../tipos'
import type { ResultadoEnquete } from './tipos'

/**
 * O que os desenhos das mensagens desta frente (enquete, sistema, aviso com
 * ciência) precisam saber da conversa aberta — sem mexer no balão da fundação.
 * A conversa (PainelConversa) fornece; fora dela (favoritas, testes), os
 * desenhos caem no modo só-leitura.
 */
export interface ContextoDaConversa {
  eu: string
  conversaId: number
  tipo: TipoConversa
  /** Nos canais de avisos: pode publicar (vê quem confirmou e lembra quem falta). */
  podePublicar: boolean
  /** Votar: otimista na tela, depois o servidor (a tela volta se der erro). */
  votar: (m: MensagemChat, opcoes: number[]) => void
  encerrarEnquete: (m: MensagemChat) => void
  verVotos: (m: MensagemChat) => void
  confirmarCiencia: (m: MensagemChat) => void
  verCiencias: (m: MensagemChat) => void
  /** O resultado que a tela já mostrava (para voltar se o voto falhar). */
  trocarEnquete: (id: number, enquete: ResultadoEnquete) => void
  /** SESSAO-66: o nome e a foto da conversa (o "Ligar de volta" da mensagem da chamada). */
  titulo?: string
  foto?: string | null
  /** SESSAO-70: EU administro este grupo (edito e cancelo o evento dos outros). */
  administra?: boolean
  /** SESSAO-70: troca a mensagem no cache (o evento editado ou cancelado volta pronto do servidor). */
  trocarMensagem?: (parcial: Pick<MensagemChat, 'id'> & Partial<MensagemChat>) => void
  /** SESSAO-70: abre outra conversa (o "Conversar" do cartão do contato). */
  abrirConversa?: (conversaId: number) => void
}

export const ContextoConversaGrupo = createContext<ContextoDaConversa | null>(null)

export function useContextoConversa(): ContextoDaConversa | null {
  return useContext(ContextoConversaGrupo)
}
