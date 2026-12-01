import type { ArquivoDaMensagem } from './api'
import { ehMidia } from './limites'

/**
 * Vai para o mosaico: foto ou vídeo que o navegador MOSTRA e que não foi
 * "como arquivo" (revisão r1: HEIC, SVG, TIFF, MKV… são documento, mesmo sem
 * a marca — a mesma regra do banco, fn_chat_eh_midia).
 */
export function ehMidiaDaBolha(a: ArquivoDaMensagem): boolean {
  return !a.documento && ehMidia(a.mime)
}
