/**
 * SESSAO-72 — o que passa pelo CANAL DE DADOS da sala do LiveKit (o dono,
 * 04/12: reações, levantar a mão, rabiscos na tela compartilhada, avisos da
 * moderação). Tudo PASSAGEIRO: nada vai para o banco nem para o tempo real da
 * Supabase. Um tópico só; cada recado tem um `t` (o tipo) e é conferido na
 * chegada — o que não tem o formato certo é ignorado (a sala é de todos: nunca
 * confiar no que chega).
 */
export const TOPICO_RECURSOS = 'domoby-recursos'

/** As 6 reações rápidas (como no Meet); o "+" abre o seletor completo. */
export const REACOES_RAPIDAS = ['👍', '❤️', '😂', '😮', '👏', '🎉'] as const

/**
 * As cores dos rabiscos — pelos TOKENS do tema (nenhuma cor solta); pela sala
 * vai só o NÚMERO da cor, e cada tela pinta com o token dela.
 */
export const CORES_RABISCO = [
  { token: '--dm-danificado-forte', nome: 'vermelho' },
  { token: '--dm-marca-400', nome: 'amarelo' },
  { token: '--dm-perfeito-forte', nome: 'verde' },
  { token: '--dm-info-forte', nome: 'azul' },
  { token: '--dm-etiqueta-violeta-borda', nome: 'roxo' },
  { token: '--dm-grafite-50', nome: 'branco' },
] as const

/** A cor (o valor do token) para pintar no canvas. */
export function corDoRabisco(i: number): string {
  const c = CORES_RABISCO[i] ?? CORES_RABISCO[0]
  if (typeof document === 'undefined') return 'red'
  return getComputedStyle(document.documentElement).getPropertyValue(c.token).trim() || 'red'
}

/** Quanto tempo o traço fica na tela antes de sumir sozinho. */
export const RABISCO_VIDA_MS = 6000
/** Quanto tempo a reação sobe na tela. */
export const REACAO_VIDA_MS = 3200

export type Recado =
  /** Uma reação (emoji) que sobe na tela de todos. */
  | { t: 'reacao'; e: string }
  /** Levantei / abaixei a mão. `em` = quando levantou (relógio de quem levantou: a ordem). */
  | { t: 'mao'; on: boolean; em: number }
  /** Quem administra: abaixa todas as mãos. */
  | { t: 'abaixar_todas' }
  /** Quem apresenta: rabiscos liberados (ou não) sobre a MINHA tela. */
  | { t: 'rabiscos'; on: boolean }
  /**
   * Um pedaço de traço sobre a tela de `de` (quem apresenta): pontos x,y
   * NORMALIZADOS (0–1) em relação ao quadro do vídeo — o traço cai no mesmo
   * lugar em telas de tamanhos diferentes. `id` junta os pedaços de um traço.
   */
  | { t: 'traco'; de: string; id: string; c: number; p: number[]; fim?: boolean }
  /** Quem apresenta: apaga todos os rabiscos da tela dele. */
  | { t: 'limpar' }
  /** Para quem acabou de entrar: o meu estado (mão levantada, rabiscos liberados). */
  | { t: 'estado'; mao: number | null; rabiscos: boolean }
  /** Aviso da moderação a quem foi silenciado (o servidor já silenciou). */
  | { t: 'moderacao'; acao: 'silenciou'; por: string }

const ehNumero = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const MAX_PONTOS = 120 // 60 pontos por recado (x, y)

/** Um emoji de verdade, curto (nada de texto disfarçado de reação). */
export function emojiValido(e: unknown): e is string {
  if (typeof e !== 'string' || e.length === 0 || e.length > 16) return false
  return /^\p{Extended_Pictographic}/u.test(e) || /^\p{Regional_Indicator}{2}$/u.test(e)
}

export function lerRecado(dados: Uint8Array): Recado | null {
  let r: Record<string, unknown>
  try {
    r = JSON.parse(new TextDecoder().decode(dados)) as Record<string, unknown>
  } catch {
    return null
  }
  if (!r || typeof r !== 'object') return null
  switch (r.t) {
    case 'reacao':
      return emojiValido(r.e) ? { t: 'reacao', e: r.e } : null
    case 'mao':
      return typeof r.on === 'boolean' && ehNumero(r.em) ? { t: 'mao', on: r.on, em: r.em } : null
    case 'abaixar_todas':
      return { t: 'abaixar_todas' }
    case 'rabiscos':
      return typeof r.on === 'boolean' ? { t: 'rabiscos', on: r.on } : null
    case 'traco': {
      const p = r.p
      if (typeof r.de !== 'string' || typeof r.id !== 'string' || r.id.length > 40) return null
      if (!Number.isInteger(r.c) || (r.c as number) < 0 || (r.c as number) >= CORES_RABISCO.length) return null
      if (!Array.isArray(p) || p.length < 2 || p.length > MAX_PONTOS || p.length % 2 !== 0) return null
      if (!p.every((v) => ehNumero(v) && v >= -0.05 && v <= 1.05)) return null
      return { t: 'traco', de: r.de, id: r.id, c: r.c as number, p: p as number[], ...(r.fim === true ? { fim: true } : {}) }
    }
    case 'limpar':
      return { t: 'limpar' }
    case 'estado':
      return {
        t: 'estado',
        mao: ehNumero(r.mao) ? r.mao : null,
        rabiscos: r.rabiscos === true,
      }
    case 'moderacao':
      return r.acao === 'silenciou' && typeof r.por === 'string'
        ? { t: 'moderacao', acao: 'silenciou', por: r.por.slice(0, 80) }
        : null
    default:
      return null
  }
}

export function codificarRecado(r: Recado): Uint8Array<ArrayBuffer> {
  return new TextEncoder().encode(JSON.stringify(r))
}

/** Arredonda as coordenadas (3 casas = 1/1000 da tela: sobra para qualquer monitor) — recado menor. */
export const arredondar = (v: number) => Math.round(Math.min(1, Math.max(0, v)) * 1000) / 1000

/**
 * O LIMITE DE FREQUÊNCIA por pessoa (balde de fichas): `capacidade` recados de
 * uma vez, repõe `porSegundo`. Vale dos dois lados — quem envia não passa do
 * limite, e quem recebe descarta o excesso de quem mandou demais.
 */
export class Limite {
  private fichas: number
  private ultimo: number
  private readonly capacidade: number
  private readonly porSegundo: number
  private readonly agora: () => number
  constructor(capacidade: number, porSegundo: number, agora: () => number = () => Date.now()) {
    this.capacidade = capacidade
    this.porSegundo = porSegundo
    this.agora = agora
    this.fichas = capacidade
    this.ultimo = agora()
  }
  tentar(): boolean {
    const t = this.agora()
    this.fichas = Math.min(this.capacidade, this.fichas + ((t - this.ultimo) / 1000) * this.porSegundo)
    this.ultimo = t
    if (this.fichas < 1) return false
    this.fichas -= 1
    return true
  }
}

/** Reações: até 5 de uma vez, depois 1 a cada ~1,5 s por pessoa. */
export const novoLimiteReacoes = (agora?: () => number) => new Limite(5, 0.7, agora)
/** Rabiscos: até 20 recados por segundo por pessoa (os pontos vão em lote). */
export const novoLimiteTracos = (agora?: () => number) => new Limite(20, 20, agora)

/** A cor de cada pessoa (o número; sempre a mesma para a mesma pessoa, sem combinar nada). */
export function corDaPessoa(identidade: string): number {
  let h = 0
  for (const c of identidade) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return h % (CORES_RABISCO.length - 1) // o branco fica de fora (é escolha, não padrão)
}
