/**
 * SESSAO-62 · "emoji sozinho fica grande" (como no WhatsApp e no Telegram):
 * a mensagem que é SÓ 1 a 3 emojis (sem letra, número ou pontuação; espaços
 * entre eles valem) aparece grande, sem balão. Conta emojis como a pessoa vê
 * (um 👍🏽, um 👨‍👩‍👧 e uma 🇧🇷 contam um cada), não por caractere.
 */
const PICTOGRAFICO = /\p{Extended_Pictographic}/u
const INDICADOR_REGIONAL = /^[\u{1F1E6}-\u{1F1FF}]{2}$/u
// tecla: 1️⃣ #️⃣ *️⃣
const TECLA = /^[0-9#*]\uFE0F?\u20E3$/u

let segmentador: Intl.Segmenter | null | undefined
function graficos(texto: string): string[] {
  if (segmentador === undefined) {
    segmentador = typeof Intl !== 'undefined' && 'Segmenter' in Intl ? new Intl.Segmenter('pt', { granularity: 'grapheme' }) : null
  }
  if (segmentador) return Array.from(segmentador.segment(texto), (s) => s.segment)
  return Array.from(texto)
}

function ehEmoji(g: string): boolean {
  return PICTOGRAFICO.test(g) || INDICADOR_REGIONAL.test(g) || TECLA.test(g)
}

/** Quantos emojis a mensagem tem, se ela for SÓ emojis (1 a 3); senão 0. */
export function soEmojis(texto: string | null | undefined, maximo = 3): number {
  const t = (texto ?? '').trim()
  if (!t || t.length > 64) return 0
  let n = 0
  for (const g of graficos(t)) {
    if (/^\s+$/u.test(g)) continue
    if (!ehEmoji(g)) return 0
    n += 1
    if (n > maximo) return 0
  }
  return n
}
