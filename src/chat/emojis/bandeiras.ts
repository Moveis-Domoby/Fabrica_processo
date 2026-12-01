import { polyfillCountryFlagEmojis } from 'country-flag-emoji-polyfill'
import fonteDasBandeiras from 'country-flag-emoji-polyfill/dist/TwemojiCountryFlags.woff2?url'

/**
 * SESSAO-62 · bandeiras no Windows (P8). O Windows desenha os emojis, menos
 * as bandeiras de país (aparecem duas letras). Onde o aparelho desenha emoji
 * mas não bandeira — e só lá —, entra a fonte pequena das bandeiras (~77 kB,
 * servida pelo próprio site). O navegador só a baixa quando uma bandeira
 * aparece na tela (a fonte vale só para os caracteres de bandeira): o resto
 * dos emojis continua com o desenho do próprio Windows.
 *
 * Chamada quando o chat abre (a conversa pode ter bandeira recebida) e
 * quando o seletor carrega. Uma vez por aba.
 */
let conferido = false
let ligada = false
export function ligarBandeiras(): boolean {
  if (conferido || typeof window === 'undefined' || import.meta.env.MODE === 'test') return ligada
  conferido = true
  try {
    ligada = polyfillCountryFlagEmojis('Twemoji Country Flags', fonteDasBandeiras)
  } catch {
    ligada = false
  }
  return ligada
}
