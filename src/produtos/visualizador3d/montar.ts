import {
  MILESIMO_EM_MM,
  POLEGADA_EM_MM,
  type Forma3d,
  type MalhaDaForma,
} from '../../../supabase/functions/_shared/forma3d.ts'

/**
 * SESSAO-89 · A MONTAGEM DO MÓVEL (sem WebGL — testável): a forma 3D do FACTORY
 * vira UM bloco de pontos para a placa de vídeo, já no lugar e em milímetros, com
 * as arestas vivas calculadas aqui (borda ou dobra acima de ~25°). Escrito no
 * sistema a partir do COMPORTAMENTO do visualizador do FACTORY (a nota do formato,
 * anexos da 88) — nenhum código de lá.
 *
 * Cada ponto ocupa 20 bytes: a posição (3 × float32), a direção da face (3 × int8
 * + 1 de sobra) e a cor (4 × uint8, a última é a opacidade).
 *
 * Por unidade (a peça com as ferragens dela, ou uma ferragem solta), seis trechos
 * contíguos no bloco: 0 · as faces da peça · 1 · o vidro da peça · 2 · as faces do
 * resto (ferragens) · 3 · o vidro do resto · 4 · as linhas da peça · 5 · as linhas
 * do resto. O desenho e o toque andam por esses trechos.
 */

export const BYTES_POR_PONTO = 20
export const FLOATS_POR_PONTO = BYTES_POR_PONTO / 4

/** Quanto o "Explodir" afasta cada unidade do meio do móvel (no fim do controle). */
export const AFASTAMENTO_DO_EXPLODIR = 1.15

export type Vetor = [number, number, number]

/** O movimento de uma gaveta (anda) ou de uma porta (gira), já em mm. */
export interface Movimento {
  tipo: 'gaveta' | 'porta'
  /** gaveta: quanto anda (mm) */
  anda?: Vetor
  /** porta: o ponto do eixo (mm, no lugar do desenho), a direção e o ângulo (radianos) */
  ponto?: Vetor
  eixo?: Vetor
  angulo?: number
  /** 0 = fechada, 1 = aberta (o que se vê agora) e para onde vai */
  aberto: number
  destino: number
  /** a matriz de agora (4×4, por coluna) e a inversa (para o toque) */
  matriz: Float32Array
  inversa: Float32Array
}

export interface Unidade {
  numero: number
  /** índice em `pecas` (-1 = ferragem solta, sem peça) */
  peca: number
  movimento: Movimento | null
  /** [primeiro ponto, quantos pontos] de cada um dos seis trechos */
  trechos: [number, number][]
  /** os 8 cantos da caixa (para a vista caber) */
  cantos: Vetor[]
  /** o meio de onde a unidade sai no explodir (o da chapa, quando é peça) */
  meio: Vetor
  /** para onde ela vai com o explodir no fim */
  vai: Vetor
}

/** A peça como a tela mostra (medidas em mm, nome sem o código do desenho). */
export interface PecaVista {
  numero: number
  nome: string
  comprimento: number
  largura: number
  espessura: number
  material: string
}

export interface Cena {
  bloco: ArrayBuffer
  /** o mesmo bloco, lido como float32 (o toque usa as posições) */
  posicoes: Float32Array
  pecas: PecaVista[]
  unidades: Unidade[]
  movimentos: Movimento[]
  /** largura, altura e profundidade do móvel montado (mm) */
  tamanho: Vetor
  triangulos: number
  linhas: number
}

export const IDENTIDADE = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1])

/** "chapa_lateral_direita#3" → "Lateral direita" (o texto do arquivo nunca vira HTML: a tela só põe texto). */
export function nomeDaPeca(bruto: string): string {
  const t = String(bruto)
    .replace(/#\d+$/, '')
    .replace(/^chapa_/, '')
    .replace(/_\d+$/, '')
    .replace(/_/g, ' ')
    .trim()
  return t ? t.charAt(0).toUpperCase() + t.slice(1) : 'Peça'
}

/** A chave de "peças iguais": mesmo nome, medidas e material — a peça serve em qualquer um dos lugares. */
export const chaveDaPeca = (p: PecaVista) => `${p.nome}|${p.comprimento}|${p.largura}|${p.espessura}|${p.material}`

/**
 * As arestas vivas de uma forma: a borda solta (um triângulo só) ou a dobra entre
 * dois triângulos com mais de ~25° (|cos| < 0,9). A diagonal de uma face lisa não
 * aparece. Devolve os pares de pontos (índices da malha).
 */
export function arestasVivas(m: MalhaDaForma): Uint32Array {
  const p = m.p
  const t = m.t
  const nv = p.length / 3
  const nt = t.length / 3
  const normais = new Float32Array(nt * 3)
  // a aresta (menor, maior) → o 1º triângulo que a usa; -1 = dobra viva; -2 = lisa
  const vistas = new Map<number, number>()
  for (let i = 0; i < nt; i += 1) {
    const a = t[i * 3] * 3
    const b = t[i * 3 + 1] * 3
    const c = t[i * 3 + 2] * 3
    const ux = p[b] - p[a]
    const uy = p[b + 1] - p[a + 1]
    const uz = p[b + 2] - p[a + 2]
    const vx = p[c] - p[a]
    const vy = p[c + 1] - p[a + 1]
    const vz = p[c + 2] - p[a + 2]
    const nx = uy * vz - uz * vy
    const ny = uz * vx - ux * vz
    const nz = ux * vy - uy * vx
    const tam = Math.hypot(nx, ny, nz) || 1
    normais[i * 3] = nx / tam
    normais[i * 3 + 1] = ny / tam
    normais[i * 3 + 2] = nz / tam
    for (let lado = 0; lado < 3; lado += 1) {
      const v0 = t[i * 3 + lado]
      const v1 = t[i * 3 + ((lado + 1) % 3)]
      const chave = v0 < v1 ? v0 * nv + v1 : v1 * nv + v0
      const antes = vistas.get(chave)
      if (antes === undefined) vistas.set(chave, i)
      else if (antes >= 0) {
        const cos = normais[antes * 3] * normais[i * 3] + normais[antes * 3 + 1] * normais[i * 3 + 1] + normais[antes * 3 + 2] * normais[i * 3 + 2]
        vistas.set(chave, Math.abs(cos) < 0.9 ? -1 : -2)
      }
    }
  }
  const pares: number[] = []
  for (const [chave, estado] of vistas) {
    if (estado !== -2) pares.push(Math.floor(chave / nv), chave % nv)
  }
  return Uint32Array.from(pares)
}

/** A matriz da gaveta (anda f do caminho) ou da porta (gira f do ângulo), e a inversa. */
export function posicionarMovimento(m: Movimento): void {
  const f = m.aberto * m.aberto * (3 - 2 * m.aberto) // sai devagar e chega devagar
  if (f <= 0) {
    m.matriz = IDENTIDADE
    m.inversa = IDENTIDADE
    return
  }
  if (m.tipo === 'gaveta') {
    const [x, y, z] = m.anda!
    m.matriz = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x * f, y * f, z * f, 1])
    m.inversa = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -x * f, -y * f, -z * f, 1])
  } else {
    m.matriz = giroEmVolta(m.ponto!, m.eixo!, m.angulo! * f)
    m.inversa = giroEmVolta(m.ponto!, m.eixo!, -m.angulo! * f)
  }
}

/** Giro de `angulo` em volta da reta que passa por `o` na direção `e` (unitária). */
export function giroEmVolta(o: Vetor, e: Vetor, angulo: number): Float32Array {
  const c = Math.cos(angulo)
  const s = Math.sin(angulo)
  const k = 1 - c
  const [x, y, z] = e
  // as três colunas da rotação (Rodrigues)
  const r00 = c + x * x * k
  const r10 = y * x * k + z * s
  const r20 = z * x * k - y * s
  const r01 = x * y * k - z * s
  const r11 = c + y * y * k
  const r21 = z * y * k + x * s
  const r02 = x * z * k + y * s
  const r12 = y * z * k - x * s
  const r22 = c + z * z * k
  return new Float32Array([
    r00, r10, r20, 0,
    r01, r11, r21, 0,
    r02, r12, r22, 0,
    o[0] - (r00 * o[0] + r01 * o[1] + r02 * o[2]),
    o[1] - (r10 * o[0] + r11 * o[1] + r12 * o[2]),
    o[2] - (r20 * o[0] + r21 * o[1] + r22 * o[2]),
    1,
  ])
}

/**
 * Monta a cena inteira a partir da forma (JÁ VALIDADA por `validarForma3d`).
 * Tudo vira milímetro; o meio do móvel fica na origem.
 */
export function montarCena(forma: Forma3d): Cena {
  const pecasDoArquivo = forma.pecas ?? []
  const pecas: PecaVista[] = pecasDoArquivo.map((p) => ({
    numero: p.n,
    nome: nomeDaPeca(p.nome),
    comprimento: p.c,
    largura: p.l,
    espessura: p.e,
    material: String(p.mat ?? '').replace(/_/g, ' '),
  }))
  const cores = forma.cores ?? []
  const padrao = forma.padrao ?? [220, 214, 204]
  const corDe = (n: number): [number, number, number, number] => {
    const c = n >= 0 && cores[n] ? cores[n] : padrao
    return [c[0], c[1], c[2], c.length > 3 ? Math.round(c[3] * 2.55) : 255]
  }

  // a cor de cada triângulo de cada malha (o trecho "c": cor, quantos, cor, quantos…)
  const corDosTriangulos = forma.malhas.map((m) => {
    // -1 = a cor herdada do item; o que o trecho não cobre fica com a cor 0
    const ct = new Int32Array(m.t.length / 3)
    let o = 0
    for (let a = 0; a < m.c.length; a += 2) for (let b = 0; b < m.c[a + 1]; b += 1) ct[o++] = m.c[a]
    return ct
  })
  const arestasDaMalha = new Map<number, Uint32Array>()
  const arestas = (i: number) => {
    let a = arestasDaMalha.get(i)
    if (!a) {
      a = arestasVivas(forma.malhas[i])
      arestasDaMalha.set(i, a)
    }
    return a
  }

  // cada item no lugar (mm) e agrupado pela unidade
  interface ItemNoLugar {
    malha: number
    pontos: Float32Array
    marca: boolean
    cor: [number, number, number, number]
  }
  let maiorUnidade = pecas.length
  for (const it of forma.itens) if (it[2] > maiorUnidade) maiorUnidade = it[2]
  const porUnidade: ItemNoLugar[][] = Array.from({ length: maiorUnidade + 1 }, () => [])
  const caixa = Array.from({ length: maiorUnidade + 1 }, () => ({
    mn: [Infinity, Infinity, Infinity], mx: [-Infinity, -Infinity, -Infinity],
    pmn: [Infinity, Infinity, Infinity], pmx: [-Infinity, -Infinity, -Infinity],
  }))
  const mn = [Infinity, Infinity, Infinity]
  const mx = [-Infinity, -Infinity, -Infinity]
  let pontosTri = 0
  let pontosLin = 0
  for (const it of forma.itens) {
    const m = forma.malhas[it[0]]
    const n = m.p.length / 3
    const w = new Float32Array(n * 3)
    const cx = caixa[it[2]]
    const marca = it[1] > 0
    for (let q = 0; q < n; q += 1) {
      const x = m.p[q * 3] * MILESIMO_EM_MM
      const y = m.p[q * 3 + 1] * MILESIMO_EM_MM
      const z = m.p[q * 3 + 2] * MILESIMO_EM_MM
      for (let a = 0; a < 3; a += 1) {
        const v = it[4 + a] * x + it[7 + a] * y + it[10 + a] * z + it[13 + a] * POLEGADA_EM_MM
        w[q * 3 + a] = v
        if (v < cx.mn[a]) cx.mn[a] = v
        if (v > cx.mx[a]) cx.mx[a] = v
        if (marca) {
          if (v < cx.pmn[a]) cx.pmn[a] = v
          if (v > cx.pmx[a]) cx.pmx[a] = v
        }
        if (v < mn[a]) mn[a] = v
        if (v > mx[a]) mx[a] = v
      }
    }
    porUnidade[it[2]].push({ malha: it[0], pontos: w, marca, cor: corDe(it[3]) })
    pontosTri += m.t.length
    pontosLin += arestas(it[0]).length
  }
  const vazio = mn[0] === Infinity
  const meioDoMovel: Vetor = vazio ? [0, 0, 0] : [(mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2, (mn[2] + mx[2]) / 2]
  const metade = vazio ? [1, 1, 1] : [0, 1, 2].map((a) => (mx[a] - mn[a]) / 2 || 1)
  const maior = Math.max(...metade)
  // o lado mais curto do móvel abre um pouco mais no explodir
  const ganho = metade.map((h) => Math.sqrt(maior / h))

  const bloco = new ArrayBuffer((pontosTri + pontosLin) * BYTES_POR_PONTO)
  const f32 = new Float32Array(bloco)
  const i8 = new Int8Array(bloco)
  const u8 = new Uint8Array(bloco)
  let o = 0
  const por = (w: Float32Array, q: number, nx: number, ny: number, nz: number, c: [number, number, number, number]) => {
    const fi = o * FLOATS_POR_PONTO
    const bi = o * BYTES_POR_PONTO
    f32[fi] = w[q * 3] - meioDoMovel[0]
    f32[fi + 1] = w[q * 3 + 1] - meioDoMovel[1]
    f32[fi + 2] = w[q * 3 + 2] - meioDoMovel[2]
    i8[bi + 12] = Math.round(nx * 127)
    i8[bi + 13] = Math.round(ny * 127)
    i8[bi + 14] = Math.round(nz * 127)
    u8[bi + 16] = c[0]
    u8[bi + 17] = c[1]
    u8[bi + 18] = c[2]
    u8[bi + 19] = c[3]
    o += 1
  }

  const trechos: [number, number][][] = porUnidade.map(() => [])
  // as faces: por unidade, (peça | resto) × (opaco | vidro)
  porUnidade.forEach((itens, u) => {
    for (let k = 0; k < 4; k += 1) {
      const inicio = o
      const daPeca = k < 2
      const vidro = k % 2 === 1
      for (const it of itens) {
        if (it.marca !== daPeca) continue
        const m = forma.malhas[it.malha]
        const ct = corDosTriangulos[it.malha]
        const w = it.pontos
        const nt = m.t.length / 3
        for (let j = 0; j < nt; j += 1) {
          const c = ct[j] >= 0 ? corDe(ct[j]) : it.cor
          if (c[3] < 255 !== vidro) continue
          const a = m.t[j * 3]
          const b = m.t[j * 3 + 1]
          const e = m.t[j * 3 + 2]
          const ux = w[b * 3] - w[a * 3]
          const uy = w[b * 3 + 1] - w[a * 3 + 1]
          const uz = w[b * 3 + 2] - w[a * 3 + 2]
          const vx = w[e * 3] - w[a * 3]
          const vy = w[e * 3 + 1] - w[a * 3 + 1]
          const vz = w[e * 3 + 2] - w[a * 3 + 2]
          let nx = uy * vz - uz * vy
          let ny = uz * vx - ux * vz
          let nz = ux * vy - uy * vx
          const tam = Math.hypot(nx, ny, nz) || 1
          nx /= tam
          ny /= tam
          nz /= tam
          por(w, a, nx, ny, nz, c)
          por(w, b, nx, ny, nz, c)
          por(w, e, nx, ny, nz, c)
        }
      }
      trechos[u].push([inicio, o - inicio])
    }
  })
  const triangulos = o / 3
  // as linhas: por unidade, peça | resto (a cor da linha contrasta com a do item)
  porUnidade.forEach((itens, u) => {
    for (let k = 0; k < 2; k += 1) {
      const inicio = o
      for (const it of itens) {
        if (it.marca !== (k === 0)) continue
        const pares = arestas(it.malha)
        const [r, g, b] = it.cor
        const escura = 0.3 * r + 0.59 * g + 0.11 * b < 77
        // a linha da ferragem é mais leve: não vira um borrão
        const cor: [number, number, number, number] = escura ? [204, 204, 209, it.marca ? 153 : 84] : [37, 43, 53, it.marca ? 153 : 84]
        for (let j = 0; j < pares.length; j += 1) por(it.pontos, pares[j], 0, 0, 1, cor)
      }
      trechos[u].push([inicio, o - inicio])
    }
  })
  const linhas = (o - triangulos * 3) / 2

  const unidades: Unidade[] = []
  porUnidade.forEach((_itens, u) => {
    const tr = trechos[u]
    if (tr[0][1] + tr[1][1] + tr[2][1] + tr[3][1] === 0) return
    const cx = caixa[u]
    const a = cx.mn.map((v, i) => v - meioDoMovel[i])
    const b = cx.mx.map((v, i) => v - meioDoMovel[i])
    const temPeca = cx.pmn[0] !== Infinity
    const pa = temPeca ? cx.pmn.map((v, i) => v - meioDoMovel[i]) : a
    const pb = temPeca ? cx.pmx.map((v, i) => v - meioDoMovel[i]) : b
    const cantos: Vetor[] = []
    for (let k = 0; k < 8; k += 1) cantos.push([k & 1 ? b[0] : a[0], k & 2 ? b[1] : a[1], k & 4 ? b[2] : a[2]])
    const meio: Vetor = [(pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2, (pa[2] + pb[2]) / 2]
    unidades.push({
      numero: u,
      peca: u >= 1 && u <= pecas.length ? u - 1 : -1,
      movimento: null,
      trechos: tr,
      cantos,
      meio,
      vai: [meio[0] * ganho[0] * AFASTAMENTO_DO_EXPLODIR, meio[1] * ganho[1] * AFASTAMENTO_DO_EXPLODIR, meio[2] * ganho[2] * AFASTAMENTO_DO_EXPLODIR],
    })
  })

  // os movimentos (dois toques): a gaveta anda, a porta gira em volta da borda das dobradiças
  const porNumero = new Map(unidades.map((u) => [u.numero, u]))
  const movimentos: Movimento[] = (forma.mov ?? []).map((m) => {
    const mv: Movimento =
      'c' in m
        ? { tipo: 'gaveta', anda: [m.c[0] * POLEGADA_EM_MM, m.c[1] * POLEGADA_EM_MM, m.c[2] * POLEGADA_EM_MM], aberto: 0, destino: 0, matriz: IDENTIDADE, inversa: IDENTIDADE }
        : {
            tipo: 'porta',
            ponto: [m.g[0] * POLEGADA_EM_MM - meioDoMovel[0], m.g[1] * POLEGADA_EM_MM - meioDoMovel[1], m.g[2] * POLEGADA_EM_MM - meioDoMovel[2]],
            eixo: (() => {
              const t = Math.hypot(m.g[3], m.g[4], m.g[5]) || 1
              return [m.g[3] / t, m.g[4] / t, m.g[5] / t] as Vetor
            })(),
            angulo: (m.g[6] * Math.PI) / 180,
            aberto: 0,
            destino: 0,
            matriz: IDENTIDADE,
            inversa: IDENTIDADE,
          }
    for (const n of m.u ?? []) {
      const u = porNumero.get(n)
      if (u) u.movimento = mv
    }
    return mv
  })

  return {
    bloco,
    posicoes: f32,
    pecas,
    unidades,
    movimentos,
    tamanho: vazio ? [0, 0, 0] : [mx[0] - mn[0], mx[2] - mn[2], mx[1] - mn[1]],
    triangulos,
    linhas,
  }
}
