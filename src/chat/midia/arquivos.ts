import type { ArquivoDaMensagem } from './api'

/** Vai para o mosaico (foto ou vídeo que não foi "como arquivo"). */
export function ehMidiaDaBolha(a: ArquivoDaMensagem): boolean {
  return !a.documento && (a.mime.startsWith('image/') || a.mime.startsWith('video/'))
}
