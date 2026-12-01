import { createContext, useContext } from 'react'
import type { ConexaoSala, ConversaParaLigar, SinalChamada, SituacaoChamada } from './tipos'

/** A janela "chamada entrando" (pode aparecer por cima de uma chamada em curso). */
export interface Recebendo {
  sinal: SinalChamada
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
}

export interface EstadoChamadas {
  eu: string
  chamada: NaChamada | null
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
  /** A tela da chamada avisa: a conexão com a sala caiu de vez ou foi recusada. */
  falhou: (mensagem: string) => void
}

export const ContextoChamadas = createContext<EstadoChamadas | null>(null)

/** null fora do provedor (testes de tela, Modo TV): os botões somem. */
export function useChamadas(): EstadoChamadas | null {
  return useContext(ContextoChamadas)
}
