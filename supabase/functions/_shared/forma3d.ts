// ============================================================================
// PLATAFORMA DOMOBY · A FORMA 3D DO MÓVEL (o formato do visualizador do
// FACTORY, versão 3) — SESSAO-89. As regras PURAS, num lugar só.
//
// Sem Deno, sem rede, sem banco, sem WebGL: a porta da API (pelo validador do
// pacote, pacote-do-movel.ts), a carga do 3D (scripts/produtos/carga-3d-inicial.mjs),
// o visualizador do sistema (src/produtos/visualizador3d) e o `npm test` usam
// ESTE arquivo. O formato: _docs/Plataforma/PLT - Pacote do Movel (contrato com
// o Factory).md (a forma 3D) e a nota dos anexos da 88.
//
// O formato (o que o visualizador lê; campo a mais é aceito e ignorado):
//   v: 3 · nome? · pecas: [{n, nome, c, l, e, mat?}] (medidas em mm)
//   cores: [[r, g, b] | [r, g, b, opacidade 0–100]] · padrao?: [r, g, b]
//   malhas: [{p: [x, y, z, …] em MILÉSIMOS DE POLEGADA, t: [a, b, c, …] (índices
//            dos pontos), c: [cor, quantos triângulos, cor, quantos, …]}]
//   itens: [[malha, peça que marca (1…; 0 = nenhuma), unidade do explodir,
//            cor herdada (-1 = a padrão), 9 números da rotação, 3 da posição
//            em POLEGADAS]]
//   mov?: [{u: [unidades], c: [x, y, z] (a gaveta anda, em polegadas)}
//          | {u: [unidades], g: [x, y, z, ex, ey, ez, graus] (a porta gira)}]
// ============================================================================

export interface FalhaForma {
  campo: string
  erro: string
}

export interface PecaDaForma {
  n: number
  nome: string
  c: number
  l: number
  e: number
  mat?: string
}

export interface MalhaDaForma {
  p: number[]
  t: number[]
  c: number[]
}

export type ItemDaForma = number[]

export type MovimentoDaForma = { u: number[]; c: number[] } | { u: number[]; g: number[] }

export interface Forma3d {
  v: 3
  nome?: string
  pecas?: PecaDaForma[]
  cores?: number[][]
  padrao?: number[]
  malhas: MalhaDaForma[]
  itens: ItemDaForma[]
  mov?: MovimentoDaForma[]
}

/** Os tetos do que se desenha (o arquivo inteiro já tem o teto de 3 MB). */
export const TETOS_FORMA = {
  malhas: 20_000,
  itens: 100_000,
  pecas: 2_000,
  unidades: 100_000,
  cores: 1_000,
  movimentos: 2_000,
  /** soma dos triângulos desenhados (as malhas repetidas pelos itens) */
  triangulos: 3_000_000,
} as const

/** Milésimo de polegada → milímetro (os pontos das malhas). */
export const MILESIMO_EM_MM = 0.0254
/** Polegada → milímetro (a posição dos itens e os movimentos). */
export const POLEGADA_EM_MM = 25.4

type Obj = Record<string, unknown>
const ehObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v)
const ehNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const ehInt = (v: unknown): v is number => ehNum(v) && Number.isInteger(v)

class Recusa extends Error {
  falha: FalhaForma
  constructor(falha: FalhaForma) {
    super(falha.erro)
    this.falha = falha
  }
}
function recusar(campo: string, erro: string): never {
  throw new Recusa({ campo, erro })
}

function todosNumeros(v: unknown, campo: string, inteiros = false): number[] {
  if (!Array.isArray(v)) recusar(campo, `"${campo}" tem que ser uma lista de números.`)
  for (let i = 0; i < v.length; i += 1) {
    if (!(inteiros ? ehInt(v[i]) : ehNum(v[i]))) recusar(`${campo}[${i}]`, `"${campo}[${i}]" tem que ser ${inteiros ? 'número inteiro' : 'número'}.`)
  }
  return v as number[]
}

/**
 * Confere a forma 3D no formato que o visualizador lê: cada índice dentro da
 * lista dele, cada número de verdade. Devolve null (tudo certo) ou o campo e o
 * que está errado. Nunca lança. Campo a mais é aceito (o FACTORY pode mandar mais
 * do que o sistema desenha).
 */
export function validarForma3d(f: unknown, prefixo = 'forma3d'): FalhaForma | null {
  try {
    if (!ehObj(f)) recusar(prefixo, `"${prefixo}" tem que ser o objeto do visualizador.`)
    if (f.v !== 3) recusar(`${prefixo}.v`, `"${prefixo}.v" tem que ser 3 (o formato do visualizador, versão 3).`)
    if (f.nome !== undefined && f.nome !== null && typeof f.nome !== 'string') recusar(`${prefixo}.nome`, `"${prefixo}.nome" tem que ser texto.`)

    const pecas = f.pecas ?? []
    if (!Array.isArray(pecas)) recusar(`${prefixo}.pecas`, `"${prefixo}.pecas" tem que ser a lista das peças.`)
    if (pecas.length > TETOS_FORMA.pecas) recusar(`${prefixo}.pecas`, `"${prefixo}.pecas" passa de ${TETOS_FORMA.pecas}.`)
    pecas.forEach((p, i) => {
      const c = `${prefixo}.pecas[${i}]`
      if (!ehObj(p)) recusar(c, `"${c}" tem que ser um objeto.`)
      if (!ehInt(p.n)) recusar(`${c}.n`, `"${c}.n" tem que ser o número da peça.`)
      if (typeof p.nome !== 'string' || p.nome.length > 200) recusar(`${c}.nome`, `"${c}.nome" tem que ser texto (até 200 letras).`)
      for (const m of ['c', 'l', 'e']) if (!ehNum(p[m])) recusar(`${c}.${m}`, `"${c}.${m}" tem que ser número (mm).`)
      if (p.mat !== undefined && p.mat !== null && (typeof p.mat !== 'string' || p.mat.length > 200))
        recusar(`${c}.mat`, `"${c}.mat" tem que ser texto (até 200 letras).`)
    })

    const cores = f.cores ?? []
    if (!Array.isArray(cores)) recusar(`${prefixo}.cores`, `"${prefixo}.cores" tem que ser uma lista.`)
    if (cores.length > TETOS_FORMA.cores) recusar(`${prefixo}.cores`, `"${prefixo}.cores" passa de ${TETOS_FORMA.cores}.`)
    cores.forEach((cor, i) => {
      const c = `${prefixo}.cores[${i}]`
      const n = todosNumeros(cor, c)
      if (n.length < 3 || n.length > 4 || n.slice(0, 3).some((x) => x < 0 || x > 255) || (n.length === 4 && (n[3] < 0 || n[3] > 100)))
        recusar(c, `"${c}" tem que ser [vermelho, verde, azul] de 0 a 255 (e a opacidade de 0 a 100).`)
    })
    if (f.padrao !== undefined && f.padrao !== null) {
      const n = todosNumeros(f.padrao, `${prefixo}.padrao`)
      if (n.length !== 3 || n.some((x) => x < 0 || x > 255)) recusar(`${prefixo}.padrao`, `"${prefixo}.padrao" tem que ser [vermelho, verde, azul].`)
    }

    if (!Array.isArray(f.malhas)) recusar(`${prefixo}.malhas`, `"${prefixo}.malhas" tem que ser a lista das formas.`)
    if (f.malhas.length > TETOS_FORMA.malhas) recusar(`${prefixo}.malhas`, `"${prefixo}.malhas" passa de ${TETOS_FORMA.malhas}.`)
    const triangulosDaMalha: number[] = []
    f.malhas.forEach((m, i) => {
      const c = `${prefixo}.malhas[${i}]`
      if (!ehObj(m)) recusar(c, `"${c}" tem que ser um objeto (p, t, c).`)
      const p = todosNumeros(m.p, `${c}.p`)
      if (p.length % 3 !== 0) recusar(`${c}.p`, `"${c}.p" tem que ter os pontos de 3 em 3 (x, y, z).`)
      const nv = p.length / 3
      const t = todosNumeros(m.t, `${c}.t`, true)
      if (t.length % 3 !== 0) recusar(`${c}.t`, `"${c}.t" tem que ter os triângulos de 3 em 3.`)
      for (let k = 0; k < t.length; k += 1) if (t[k] < 0 || t[k] >= nv) recusar(`${c}.t[${k}]`, `"${c}.t[${k}]" aponta para um ponto que não existe.`)
      const nt = t.length / 3
      const cc = todosNumeros(m.c, `${c}.c`, true)
      if (cc.length % 2 !== 0) recusar(`${c}.c`, `"${c}.c" tem que ser pares (cor, quantos triângulos).`)
      let soma = 0
      for (let k = 0; k < cc.length; k += 2) {
        if (cc[k] < -1 || cc[k] >= cores.length) recusar(`${c}.c[${k}]`, `"${c}.c[${k}]" aponta para uma cor que não existe.`)
        if (cc[k + 1] < 0) recusar(`${c}.c[${k + 1}]`, `"${c}.c[${k + 1}]" não pode ser negativo.`)
        soma += cc[k + 1]
      }
      if (soma > nt) recusar(`${c}.c`, `"${c}.c" pinta mais triângulos do que a forma tem.`)
      triangulosDaMalha.push(nt)
    })

    if (!Array.isArray(f.itens)) recusar(`${prefixo}.itens`, `"${prefixo}.itens" tem que ser a lista dos itens.`)
    if (f.itens.length > TETOS_FORMA.itens) recusar(`${prefixo}.itens`, `"${prefixo}.itens" passa de ${TETOS_FORMA.itens}.`)
    let triangulos = 0
    f.itens.forEach((it, i) => {
      const c = `${prefixo}.itens[${i}]`
      const n = todosNumeros(it, c)
      if (n.length < 16) recusar(c, `"${c}" tem que ter 16 números (forma, peça, unidade, cor e a posição).`)
      if (!ehInt(n[0]) || n[0] < 0 || n[0] >= triangulosDaMalha.length) recusar(`${c}[0]`, `"${c}[0]" aponta para uma forma que não existe.`)
      if (!ehInt(n[1]) || n[1] < 0 || n[1] > pecas.length) recusar(`${c}[1]`, `"${c}[1]" aponta para uma peça que não existe.`)
      if (!ehInt(n[2]) || n[2] < 0 || n[2] > TETOS_FORMA.unidades) recusar(`${c}[2]`, `"${c}[2]" (a unidade) está fora da faixa.`)
      if (!ehInt(n[3]) || n[3] < -1 || n[3] >= cores.length) {
        if (n[3] !== -1) recusar(`${c}[3]`, `"${c}[3]" aponta para uma cor que não existe.`)
      }
      triangulos += triangulosDaMalha[n[0]]
    })
    if (triangulos > TETOS_FORMA.triangulos) recusar(`${prefixo}.itens`, `A forma passa de ${TETOS_FORMA.triangulos.toLocaleString('pt-BR')} triângulos.`)

    if (f.mov !== undefined && f.mov !== null) {
      if (!Array.isArray(f.mov)) recusar(`${prefixo}.mov`, `"${prefixo}.mov" tem que ser uma lista.`)
      if (f.mov.length > TETOS_FORMA.movimentos) recusar(`${prefixo}.mov`, `"${prefixo}.mov" passa de ${TETOS_FORMA.movimentos}.`)
      f.mov.forEach((m, i) => {
        const c = `${prefixo}.mov[${i}]`
        if (!ehObj(m)) recusar(c, `"${c}" tem que ser um objeto.`)
        const u = todosNumeros(m.u ?? [], `${c}.u`, true)
        if (u.some((x) => x < 0 || x > TETOS_FORMA.unidades)) recusar(`${c}.u`, `"${c}.u" tem unidade fora da faixa.`)
        if (m.c !== undefined) {
          if (todosNumeros(m.c, `${c}.c`).length !== 3) recusar(`${c}.c`, `"${c}.c" tem que ser [x, y, z].`)
        } else if (m.g !== undefined) {
          const g = todosNumeros(m.g, `${c}.g`)
          if (g.length !== 7) recusar(`${c}.g`, `"${c}.g" tem que ser [ponto (3), direção (3), graus].`)
          if (Math.hypot(g[3], g[4], g[5]) === 0) recusar(`${c}.g`, `"${c}.g" tem a direção do giro vazia.`)
        } else {
          recusar(c, `"${c}" tem que ter "c" (gaveta) ou "g" (porta).`)
        }
      })
    }
    return null
  } catch (e) {
    if (e instanceof Recusa) return e.falha
    return { campo: prefixo, erro: 'A forma 3D não segue o formato do visualizador.' }
  }
}

/**
 * As medidas do móvel montado pela forma (a caixa de todos os itens), em mm:
 * largura = x, altura = z, profundidade = y (o eixo do SketchUp).
 */
export function medidasDaForma(f: Forma3d): { largura: number; altura: number; profundidade: number } {
  const mn = [Infinity, Infinity, Infinity]
  const mx = [-Infinity, -Infinity, -Infinity]
  for (const it of f.itens) {
    const p = f.malhas[it[0]].p
    for (let q = 0; q < p.length; q += 3) {
      const x = p[q] * MILESIMO_EM_MM
      const y = p[q + 1] * MILESIMO_EM_MM
      const z = p[q + 2] * MILESIMO_EM_MM
      for (let a = 0; a < 3; a += 1) {
        const v = it[4 + a] * x + it[7 + a] * y + it[10 + a] * z + it[13 + a] * POLEGADA_EM_MM
        if (v < mn[a]) mn[a] = v
        if (v > mx[a]) mx[a] = v
      }
    }
  }
  if (mn[0] === Infinity) return { largura: 0, altura: 0, profundidade: 0 }
  const r = (n: number) => Math.round(n * 10) / 10
  return { largura: r(mx[0] - mn[0]), altura: r(mx[2] - mn[2]), profundidade: r(mx[1] - mn[1]) }
}

/** A folga da conferência das medidas (as sapatas e os pés somam até ~8 mm na altura). */
export const FOLGA_MEDIDAS_MM = 15

/**
 * Confere as medidas da forma com as do modelo. Devolve null (bate, dentro da
 * folga) ou o texto do que não bate.
 */
export function conferirMedidas(
  forma: Forma3d,
  modelo: { largura: number; altura: number; profundidade: number },
  folga = FOLGA_MEDIDAS_MM,
): string | null {
  const m = medidasDaForma(forma)
  const fora = (['largura', 'altura', 'profundidade'] as const).filter((k) => Math.abs(m[k] - modelo[k]) > folga)
  if (!fora.length) return null
  const fmt = (o: typeof m) => `${Math.round(o.largura)} × ${Math.round(o.altura)} × ${Math.round(o.profundidade)} mm`
  return `As medidas da forma (${fmt(m)}) não batem com as do modelo (${fmt(modelo)}) em ${fora.join(', ')} (folga de ${folga} mm).`
}

/** O caminho do arquivo da forma no armário privado: muda com a impressão digital da forma. */
export const caminhoDaForma = (codigo: string, versao: number, impressaoDaForma: string) =>
  `formas/${codigo}/v${versao}-${impressaoDaForma.slice(0, 16)}.json.gz`

/** O caminho de uma forma bem formado (a regra do armário e a tela conferem). */
export const CAMINHO_DA_FORMA = /^formas\/[a-z0-9-]{4,40}\/v\d{1,7}-[0-9a-f]{16}\.json\.gz$/
