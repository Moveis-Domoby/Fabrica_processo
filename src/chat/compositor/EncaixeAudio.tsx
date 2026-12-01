import type { PropsEncaixe } from './contrato'

/**
 * ENCAIXE DO ÁUDIO — FRENTE DE ARQUIVOS (SESSAO-60 deixa vazio).
 * Com o texto vazio, o compositor mostra ESTE encaixe no lugar do botão de
 * enviar quando `AUDIO_LIGADO` for `true` (o microfone, o cadeado, ouvir antes
 * de enviar). Enviar com `props.enviar({ tipo: 'audio', texto: '', dados })`
 * e avisar `props.avisar('gravando_audio')` enquanto grava.
 * Enquanto estiver desligado, o botão de enviar continua como hoje.
 */
export const AUDIO_LIGADO = false

export function EncaixeAudio(props: PropsEncaixe) {
  void props
  return null
}
