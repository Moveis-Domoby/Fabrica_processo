import urlDosEmojis from 'virtual:emojis-pt'
import { ligarBandeiras } from './bandeiras'

/**
 * SESSAO-62 · os dados dos emojis (o seletor e o atalho `:` usam os MESMOS).
 *
 * - Baixados UMA vez, só quando a pessoa abre o seletor (nunca na abertura do
 *   chat). O arquivo é do próprio site, com cache de um ano; a 2ª vez sai do
 *   cache do navegador. Na memória da aba, um carregamento só.
 * - Emoji que o aparelho não sabe desenhar fica de fora (nada de quadradinho
 *   vazio): o teste desenha o emoji mais novo de cada versão do Unicode e
 *   fica com a versão mais nova que saiu desenhada.
 * - Bandeiras: o Windows não desenha bandeira de país. Lá (e só lá) entra a
 *   fonte pequena das bandeiras (~77 kB, do próprio site), baixada pelo
 *   navegador só quando uma bandeira aparece na tela; o resto continua com o
 *   desenho do próprio Windows.
 */
export interface EmojiDado {
  emoji: string
  category: number
  label: string
  version: number
  tags: string[]
  countryFlag?: true
  skins?: Partial<Record<TomDePele, string>>
}
export type TomDePele = 'light' | 'medium-light' | 'medium' | 'medium-dark' | 'dark'
export interface DadosEmojis {
  locale: string
  emojis: EmojiDado[]
  categories: { index: number; label: string }[]
  skinTones: Record<TomDePele, string>
}

const MARCA_BAIXADO = 'chat-emojis-baixados'
let promessa: Promise<DadosEmojis> | null = null
let prontos: DadosEmojis | null = null

// --- o teste do desenho (canvas): o mesmo método do seletor -------------------
const PILHA_EMOJI =
  "'Twemoji Country Flags', 'Apple Color Emoji', 'Noto Color Emoji', 'Segoe UI Emoji', 'Segoe UI Symbol', 'Twemoji Mozilla', 'Android Emoji', sans-serif"
function desenha(emoji: string): boolean {
  try {
    const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
    if (!c) return true
    const L = 2
    c.canvas.width = L
    c.canvas.height = L
    c.font = `2px ${PILHA_EMOJI}`
    c.textBaseline = 'middle'
    if (c.measureText(emoji).width >= L * 2) return false
    c.fillStyle = '#00f'
    c.fillText(emoji, 0, 0)
    const a = c.getImageData(0, 0, L, L).data
    c.clearRect(0, 0, L, L)
    c.fillStyle = '#f00'
    c.fillText(emoji, 0, 0)
    const b = c.getImageData(0, 0, L, L).data
    // emoji colorido: o desenho não muda com a cor do texto
    for (let i = 0; i < a.length; i += 4) if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2]) return false
    return true
  } catch {
    return true
  }
}

/** A versão mais nova do Unicode que o aparelho desenha (e se desenha bandeiras). */
export function versaoSuportada(emojis: EmojiDado[]): { versao: number; bandeiras: boolean } {
  const chave = 'chat-emojis-versao'
  try {
    const guardada = sessionStorage.getItem(chave)
    if (guardada) return JSON.parse(guardada) as { versao: number; bandeiras: boolean }
  } catch {
    /* sem armazenamento: confere de novo */
  }
  const porVersao = new Map<number, string>()
  for (const e of emojis) if (!e.countryFlag && !porVersao.has(e.version)) porVersao.set(e.version, e.emoji)
  const versoes = [...porVersao.keys()].sort((a, b) => b - a)
  let versao = versoes[versoes.length - 1] ?? 0
  for (const v of versoes) {
    if (desenha(porVersao.get(v)!)) {
      versao = v
      break
    }
  }
  const bandeiras = ligarBandeiras() || desenha('🇧🇷')
  const r = { versao, bandeiras }
  try {
    sessionStorage.setItem(chave, JSON.stringify(r))
  } catch {
    /* tudo bem */
  }
  return r
}

/** Os dados (já filtrados para o aparelho). Uma ida ao site, uma vez por aba. */
export function carregarEmojis(): Promise<DadosEmojis> {
  if (prontos) return Promise.resolve(prontos)
  promessa ??= fetch(urlDosEmojis)
    .then((r) => {
      if (!r.ok) throw new Error('Não deu para carregar os emojis. Confira a internet e tente de novo.')
      return r.json() as Promise<DadosEmojis>
    })
    .then((d) => {
      const { versao, bandeiras } = versaoSuportada(d.emojis)
      prontos = {
        ...d,
        emojis: d.emojis.filter((e) => e.version <= versao && (!e.countryFlag || bandeiras)),
      }
      try {
        localStorage.setItem(MARCA_BAIXADO, '1')
      } catch {
        /* tudo bem */
      }
      return prontos
    })
    .catch((e: unknown) => {
      promessa = null
      throw e instanceof TypeError
        ? new Error('Sem conexão com a internet. Os emojis aparecem quando a conexão voltar.')
        : e
    })
  return promessa
}

/** Os dados já estão na memória? (o atalho `:` só sugere com eles na mão) */
export function emojisNaMemoria(): DadosEmojis | null {
  return prontos
}

/** O aparelho já baixou os emojis alguma vez? (então o atalho `:` pode carregar do cache). */
export function emojisJaBaixadosNoAparelho(): boolean {
  try {
    return localStorage.getItem(MARCA_BAIXADO) === '1'
  } catch {
    return false
  }
}

/** Só para os testes. */
export function _zerarEmojis() {
  promessa = null
  prontos = null
}
