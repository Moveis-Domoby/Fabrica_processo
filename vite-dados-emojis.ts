import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import type { Plugin } from 'vite'

/**
 * SESSAO-62 · os dados dos emojis EM PORTUGUÊS, servidos pelo próprio site
 * (P8 · guia §1.7: nunca de CDN de terceiros).
 *
 * Na montagem, o `emojibase-data/pt` (o mesmo padrão Unicode que o WhatsApp
 * usa) vira UM arquivo enxuto `assets/emojis-pt-<resumo>.json` — só o que o
 * seletor e o atalho `:` usam (o emoji, o nome, as palavras-chave, a
 * categoria, a versão do Unicode e os tons de pele), sem os códigos, os
 * apelidos em inglês e os emoticons. Mora em `assets/` (o nome leva o resumo
 * do conteúdo): a Vercel serve com cache de um ano (`vercel.json`).
 *
 * O site importa a URL por `virtual:emojis-pt`. No `npm run dev` (e na
 * vitrine) o mesmo arquivo sai de `/@emojis-pt.json`.
 */
const ID = 'virtual:emojis-pt'
const ID_RESOLVIDO = '\0' + ID
const ROTA_DEV = '/@emojis-pt.json'

interface EmojibaseEmoji {
  emoji: string
  label: string
  tags?: string[]
  group?: number
  subgroup?: number
  order?: number
  version: number
  skins?: { emoji: string; tone: number | number[] }[]
}
interface EmojibaseMensagens {
  groups: { key: string; message: string; order: number }[]
  subgroups: { key: string; message: string; order: number }[]
  skinTones: { key: string; message: string }[]
}

const TONS = ['light', 'medium-light', 'medium', 'medium-dark', 'dark'] as const

/** O arquivo enxuto: o formato de dados do seletor (frimousse), já em português. */
export function gerarDadosEmojis(): string {
  const exigir = createRequire(import.meta.url)
  const dados = JSON.parse(readFileSync(exigir.resolve('emojibase-data/pt/data.json'), 'utf8')) as EmojibaseEmoji[]
  const msgs = JSON.parse(readFileSync(exigir.resolve('emojibase-data/pt/messages.json'), 'utf8')) as EmojibaseMensagens
  const primeiraMaiuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)
  // a busca do seletor compara letra a letra: uma palavra-chave a mais, sem
  // acento, deixa "coracao" achar "coração" (só quando há acento)
  const semAcento = (t: string) => t.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
  const grupoComponente = msgs.groups.find((g) => g.key === 'component')?.order
  const bandeiras = new Set(
    msgs.subgroups.filter((s) => s.key === 'country-flag' || s.key === 'subdivision-flag').map((s) => s.order),
  )
  const emojis = dados
    .filter((e) => typeof e.group === 'number' && e.group !== grupoComponente)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    .map((e) => {
      const tons: Record<string, string> = {}
      for (const s of e.skins ?? []) if (typeof s.tone === 'number') tons[TONS[s.tone - 1]] = s.emoji
      return {
        emoji: e.emoji,
        category: e.group,
        label: primeiraMaiuscula(e.label),
        version: e.version,
        tags: (() => {
          const tags = e.tags ?? []
          const tudo = [e.label, ...tags].join(' ')
          const plano = semAcento(tudo)
          return plano === tudo.toLowerCase() ? tags : [...tags, plano]
        })(),
        ...(bandeiras.has(e.subgroup ?? -1) ? { countryFlag: true } : {}),
        ...(Object.keys(tons).length ? { skins: tons } : {}),
      }
    })
  const categories = msgs.groups
    .filter((g) => g.key !== 'component')
    .map((g) => ({ index: g.order, label: primeiraMaiuscula(g.message) }))
  const skinTones = Object.fromEntries(msgs.skinTones.map((t) => [t.key, primeiraMaiuscula(t.message)]))
  return JSON.stringify({ locale: 'pt', emojis, categories, skinTones })
}

export function dadosEmojis(): Plugin {
  let modo: 'build' | 'serve' = 'serve'
  let cache: string | null = null
  const conteudo = () => (cache ??= gerarDadosEmojis())
  return {
    name: 'dados-dos-emojis',
    configResolved(c) {
      modo = c.command
    },
    resolveId(id) {
      return id === ID ? ID_RESOLVIDO : null
    },
    load(id) {
      if (id !== ID_RESOLVIDO) return null
      if (modo === 'build') {
        const ref = this.emitFile({ type: 'asset', name: 'emojis-pt.json', source: conteudo() })
        return `export default import.meta.ROLLUP_FILE_URL_${ref}`
      }
      return `export default ${JSON.stringify(ROTA_DEV)}`
    },
    configureServer(servidor) {
      servidor.middlewares.use(ROTA_DEV, (_req, res) => {
        res.setHeader('Content-Type', 'application/json; charset=utf-8')
        res.end(conteudo())
      })
    },
  }
}
