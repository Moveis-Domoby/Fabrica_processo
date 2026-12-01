import type { ComponentType } from 'react'
import type { Room } from 'livekit-client'

/**
 * O ENCAIXE da gravação (SESSAO-64 nasce desta frente). A tela da chamada
 * desenha, na barra de botões, o componente registrado aqui — e passa a sala
 * do LiveKit inteira (de onde a gravação pega as faixas de áudio e vídeo:
 * `sala.localParticipant` e `sala.remoteParticipants`, as publicações e os
 * `MediaStreamTrack` de cada faixa). Sem registro, nada aparece (nenhum botão
 * que não faz nada).
 *
 * Como a 64 liga: um módulo dela chama `registrarBotaoGravar(BotaoGravar)` e é
 * importado no topo de TelaChamada.tsx (uma linha).
 */
export interface PropsBotaoGravar {
  sala: Room
  chamadaId: number
  conversaId: number
}

let registrado: ComponentType<PropsBotaoGravar> | null = null

export function registrarBotaoGravar(componente: ComponentType<PropsBotaoGravar> | null) {
  registrado = componente
}

export function botaoGravarRegistrado(): ComponentType<PropsBotaoGravar> | null {
  return registrado
}

/**
 * SESSAO-64: o SELO "● Gravando · Fulano" — no alto da tela cheia e na
 * janelinha minimizada, para TODOS na chamada. Mesmo molde do botão: sem
 * registro, nada aparece.
 */
export interface PropsSeloGravacao {
  sala: Room
  chamadaId: number
  compacto?: boolean
}

let seloRegistrado: ComponentType<PropsSeloGravacao> | null = null

export function registrarSeloGravacao(componente: ComponentType<PropsSeloGravacao> | null) {
  seloRegistrado = componente
}

export function seloGravacaoRegistrado(): ComponentType<PropsSeloGravacao> | null {
  return seloRegistrado
}
