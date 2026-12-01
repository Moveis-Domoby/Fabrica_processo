import type { TomDePele } from './dados'

/**
 * SESSAO-62 · o que o seletor lembra NO APARELHO, por pessoa (nada vai ao
 * banco — é preferência, e o banco do plano gratuito é apertado):
 * - os emojis usados por último (Recentes, até 32, o mais novo primeiro);
 * - o tom de pele escolhido;
 * - as figurinhas usadas por último (Recentes da aba Figurinhas, até 24).
 */
const MAX_EMOJIS = 32
const MAX_FIGURINHAS = 24

function ler<T>(chave: string, padrao: T): T {
  try {
    const v = localStorage.getItem(chave)
    return v ? (JSON.parse(v) as T) : padrao
  } catch {
    return padrao
  }
}
function gravar(chave: string, valor: unknown) {
  try {
    localStorage.setItem(chave, JSON.stringify(valor))
  } catch {
    /* sem espaço ou modo privado: segue sem lembrar */
  }
}

const chaveRecentes = (eu: string) => `chat-emojis-recentes:${eu}`
const chaveTom = (eu: string) => `chat-emojis-tom:${eu}`
const chaveFigurinhas = (eu: string) => `chat-figurinhas-recentes:${eu}`

export function emojisRecentes(eu: string): string[] {
  const v = ler<unknown>(chaveRecentes(eu), [])
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string').slice(0, MAX_EMOJIS) : []
}
export function usarEmoji(eu: string, emoji: string): string[] {
  const lista = [emoji, ...emojisRecentes(eu).filter((e) => e !== emoji)].slice(0, MAX_EMOJIS)
  gravar(chaveRecentes(eu), lista)
  return lista
}

export type TomEscolhido = TomDePele | 'none'
const TONS_VALIDOS: TomEscolhido[] = ['none', 'light', 'medium-light', 'medium', 'medium-dark', 'dark']
export function tomDePele(eu: string): TomEscolhido {
  const v = ler<string>(chaveTom(eu), 'none')
  return (TONS_VALIDOS as string[]).includes(v) ? (v as TomEscolhido) : 'none'
}
export function escolherTom(eu: string, tom: TomEscolhido) {
  gravar(chaveTom(eu), tom)
}

export interface FigurinhaRecente {
  id: number
  sha256: string
  animada: boolean
  pacote_id?: number
}
export function figurinhasRecentes(eu: string): FigurinhaRecente[] {
  const v = ler<unknown>(chaveFigurinhas(eu), [])
  if (!Array.isArray(v)) return []
  return v
    .filter(
      (x): x is FigurinhaRecente =>
        typeof x === 'object' && x !== null && typeof (x as FigurinhaRecente).id === 'number' &&
        typeof (x as FigurinhaRecente).sha256 === 'string' && /^[0-9a-f]{64}$/.test((x as FigurinhaRecente).sha256),
    )
    .slice(0, MAX_FIGURINHAS)
}
export function usarFigurinha(eu: string, f: FigurinhaRecente) {
  const lista = [f, ...figurinhasRecentes(eu).filter((x) => x.id !== f.id)].slice(0, MAX_FIGURINHAS)
  gravar(chaveFigurinhas(eu), lista)
}
export function esquecerFigurinha(eu: string, id: number) {
  gravar(chaveFigurinhas(eu), figurinhasRecentes(eu).filter((x) => x.id !== id))
}
