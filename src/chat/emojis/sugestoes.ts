import type { DadosEmojis, EmojiDado, TomDePele } from './dados'

/**
 * SESSAO-62 · o atalho de texto: `:` + 2 letras sugere emojis (`:joi` → 👍).
 * Procura no nome e nas palavras-chave em português, sem acento; quem começa
 * pela palavra vem antes. Usa os dados que o seletor já baixou — antes de o
 * aparelho baixar os emojis, não sugere nada (nenhum download escondido).
 */
export function semAcento(t: string): string {
  return t.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
}

/** O pedaço `:abc` logo antes do cursor (sem espaço no meio), ou null. */
export function atalhoAntesDoCursor(texto: string, cursor: number): { inicio: number; termo: string } | null {
  const antes = texto.slice(0, cursor)
  const m = /(^|[\s(])(:([\p{L}\p{N}_+-]{2,24}))$/u.exec(antes)
  if (!m) return null
  return { inicio: cursor - m[2].length, termo: m[3] }
}

interface Indexado {
  e: EmojiDado
  chaves: string[]
}
const indices = new WeakMap<DadosEmojis, Indexado[]>()

export function sugerirEmojis(dados: DadosEmojis, termo: string, tom: TomDePele | 'none' = 'none', limite = 8): string[] {
  const t = semAcento(termo)
  if (t.length < 2) return []
  let idx = indices.get(dados)
  if (!idx) {
    idx = dados.emojis.map((e) => ({ e, chaves: [semAcento(e.label), ...e.tags.map(semAcento)] }))
    indices.set(dados, idx)
  }
  const pontuados: { emoji: string; p: number; i: number }[] = []
  idx.forEach(({ e, chaves }, i) => {
    let p = 0
    for (const c of chaves) {
      if (c === t) p = Math.max(p, 4)
      else if (c.startsWith(t)) p = Math.max(p, 3)
      else if (c.split(/[\s:-]+/).some((palavra) => palavra.startsWith(t))) p = Math.max(p, 2)
    }
    if (p > 0) pontuados.push({ emoji: (tom !== 'none' && e.skins?.[tom]) || e.emoji, p, i })
  })
  pontuados.sort((a, b) => b.p - a.p || a.i - b.i)
  return pontuados.slice(0, limite).map((x) => x.emoji)
}
