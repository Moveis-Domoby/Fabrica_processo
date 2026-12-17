import { createContext, useContext } from 'react'
import type { Captura } from './captura'
import type { ConexaoSala, ConversaParaLigar, SinalChamada, SituacaoChamada } from './tipos'

/** A janela "chamada entrando" (pode aparecer por cima de uma chamada em curso). */
export interface Recebendo {
  sinal: SinalChamada
  /**
   * SESSAO-85: quanto tempo a janela ainda toca (ms). A que chegou ao vivo toca
   * o tempo cheio; a que o banco confirmou depois de uma reprise, só o que
   * falta dos 45 s.
   */
  tocaPorMs?: number
}

/** Ligando, chamando, conectando ou na chamada (uma sala só por aba). */
export interface NaChamada {
  chamadaId: number | null
  conversaId: number
  tipoConversa: string
  titulo: string
  foto: string | null
  video: boolean
  souQuemLigou: boolean
  /** 'iniciando' = pedindo a credencial; o resto vem do banco. */
  situacao: 'iniciando' | SituacaoChamada
  /** Quando alguém atendeu (o cronômetro conta daqui). */
  atendidaEm: number | null
  conexao: ConexaoSala | null
  minimizada: boolean
  /** Entrar com a câmera ligada (atender "só com voz" desliga). */
  comCamera: boolean
  /**
   * SESSAO-85: o microfone e a câmera pedidos NO CLIQUE (Ligar/Atender), sem
   * esperar a ligação conectar. A sala publica o que vier daqui.
   */
  captura: Captura
}

export interface EstadoChamadas {
  eu: string
  /** A chamada ATIVA (microfone e câmera vão só para ela). */
  chamada: NaChamada | null
  /**
   * SESSAO-68 (o dono, 02/12): a chamada EM ESPERA — atender uma nova durante
   * outra põe a atual aqui (não encerra). No máximo uma.
   */
  emEspera: NaChamada | null
  /** SESSAO-68: esta sessão é a conta do tablet do setor (botões grandes; só atende chamada de grupo). */
  souTablet: boolean
  recebendo: Recebendo | null
  /** As chamadas vivas que o canal pessoal anunciou, por conversa (para o "Entrar"). */
  vivas: ReadonlyMap<number, { chamadaId: number; video: boolean }>
  ligar: (conversa: ConversaParaLigar, video: boolean) => void
  atender: (comCamera: boolean) => void
  recusar: () => void
  /** Sair (ou cancelar, se ninguém atendeu ainda). */
  encerrar: () => void
  entrarNaViva: (conversa: ConversaParaLigar) => void
  /**
   * SESSAO-66: entrar numa chamada pelo número (a mensagem "em andamento —
   * Entrar" da linha do tempo, ou o "Atender" da notificação do sistema).
   */
  entrarPorId: (conversa: ConversaParaLigar, chamadaId: number, video: boolean) => void
  /** SESSAO-66: recusar pelo número (o "Recusar" da notificação do sistema). */
  recusarPorId: (chamadaId: number) => void
  minimizar: (sim: boolean) => void
  /** SESSAO-68: troca a ativa pela que está em espera (a ativa vai para a espera). */
  alternar: () => void
  /** SESSAO-68: encerra a chamada em espera (a ativa continua). */
  encerrarEspera: () => void
  /** SESSAO-68: a sala da chamada em espera caiu de vez. */
  falhouEspera: (mensagem: string) => void
  /** A tela da chamada avisa: a conexão com a sala caiu de vez ou foi recusada. */
  falhou: (mensagem: string) => void
  /**
   * SESSAO-72: quem administra o grupo silencia alguém, silencia todos ou tira
   * alguém da chamada ATIVA (a função do servidor confere de novo no banco).
   * Erro = a frase humana da função.
   */
  moderar: (acao: 'silenciar' | 'remover' | 'silenciar_todos', alvo?: string) => Promise<void>
}

export const ContextoChamadas = createContext<EstadoChamadas | null>(null)

/** null fora do provedor (testes de tela, Modo TV): os botões somem. */
export function useChamadas(): EstadoChamadas | null {
  return useContext(ContextoChamadas)
}

/**
 * SESSAO-68: cada tela de chamada (a ativa e a em espera, as duas montadas —
 * a sala da que espera continua conectada) sabe qual é a dela.
 */
export interface Tela {
  chamada: NaChamada
  emEspera: boolean
}

export const ContextoTela = createContext<Tela | null>(null)

export function useTela(): Tela | null {
  return useContext(ContextoTela)
}
