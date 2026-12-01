/**
 * A onda do áudio (SESSAO-61): 64 barras de 0 a 255, calculadas no aparelho
 * enquanto grava, guardadas em 88 letras (base64) — a bolha desenha a onda
 * sem baixar o áudio.
 */
export const BARRAS = 64

/** Reduz as amostras de volume (0 a 1, uma a cada ~50 ms) a 64 barras de 0 a 255. */
export function ondaDasAmostras(amostras: number[]): Uint8Array {
  const saida = new Uint8Array(BARRAS)
  if (amostras.length === 0) return saida
  const maior = Math.max(...amostras, 0.0001)
  for (let i = 0; i < BARRAS; i++) {
    const ini = Math.floor((i * amostras.length) / BARRAS)
    const fim = Math.max(ini + 1, Math.floor(((i + 1) * amostras.length) / BARRAS))
    let soma = 0
    for (let j = ini; j < fim && j < amostras.length; j++) soma += amostras[j]
    const media = soma / Math.max(1, Math.min(fim, amostras.length) - ini)
    // a raiz deixa a fala baixa ainda visível (como o WhatsApp)
    saida[i] = Math.round(Math.sqrt(media / maior) * 255)
  }
  return saida
}

export function ondaParaTexto(onda: Uint8Array): string {
  let s = ''
  for (const b of onda) s += String.fromCharCode(b)
  return btoa(s)
}

/** As 64 barras (0 a 1) de uma onda guardada; onda estragada vira uma linha baixa. */
export function ondaDoTexto(texto: unknown): number[] {
  if (typeof texto !== 'string') return Array(BARRAS).fill(0.15)
  try {
    const bin = atob(texto)
    const barras: number[] = []
    for (let i = 0; i < Math.min(BARRAS, bin.length); i++) barras.push(bin.charCodeAt(i) / 255)
    while (barras.length < BARRAS) barras.push(0.15)
    return barras
  } catch {
    return Array(BARRAS).fill(0.15)
  }
}
