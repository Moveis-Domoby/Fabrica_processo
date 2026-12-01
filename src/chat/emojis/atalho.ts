/**
 * SESSAO-62 · reconhecer o atalho `:` + letras logo antes do cursor (o pedaço
 * `:abc`, sem espaço no meio, 2 letras ou mais). Fica no pedaço do chat; a
 * busca e os dados ficam no motor do atalho (sob demanda).
 */
export function atalhoAntesDoCursor(texto: string, cursor: number): { inicio: number; termo: string } | null {
  const antes = texto.slice(0, cursor)
  const m = /(^|[\s(])(:([\p{L}\p{N}_+-]{2,24}))$/u.exec(antes)
  if (!m) return null
  return { inicio: cursor - m[2].length, termo: m[3] }
}

/** O aparelho já baixou os emojis alguma vez? (então o atalho pode carregar do cache) */
export function emojisJaBaixadosNoAparelho(): boolean {
  try {
    return localStorage.getItem('chat-emojis-baixados') === '1'
  } catch {
    return false
  }
}
