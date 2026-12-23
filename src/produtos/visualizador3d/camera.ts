import { FLOATS_POR_PONTO, IDENTIDADE, type Cena, type Unidade, type Vetor } from './montar'

/**
 * SESSAO-89 · A VISTA (sem WebGL — testável). Os pedidos do dono de 14/12 (a nota
 * do formato, anexos da 88):
 *  - o olho gira em volta do alvo SEMPRE na mesma distância (a distância de partida
 *    é calculada uma vez: a menor em que o móvel montado cabe de qualquer lado);
 *  - só aproxima quem afasta ou junta dois dedos (ou a rodinha); girar e explodir
 *    nunca aproximam nem afastam;
 *  - dois dedos no mesmo sentido (ou o botão direito / Shift + arrastar) andam com o
 *    móvel (mexem no alvo);
 *  - câmera de 20°, como no SketchUp: 10° de meia abertura no lado MENOR da tela.
 */

export const MEIA_ABERTURA = (10 * Math.PI) / 180
/** De frente, um pouco de lado e de cima. */
export const VISTA_INICIAL = { giro: 0.55, altura: 0.32, zoom: 1 } as const
export const ZOOM_MIN = 0.08
export const ZOOM_MAX = 3

export interface EstadoDaVista {
  giro: number
  altura: number
  zoom: number
  alvo: Vetor
  /** 0…1: quanto o móvel está explodido */
  explodir: number
}

export interface Eixos {
  /** do alvo para o olho */
  paraOlho: Vetor
  frente: Vetor
  lado: Vetor
  cima: Vetor
  /** tangente da meia abertura vertical e horizontal */
  tv: number
  th: number
  proporcao: number
}

export interface Camera extends Eixos {
  matriz: Float32Array
  olho: Vetor
  distancia: number
}

const ponto = (a: Vetor, b: Vetor) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const vetorial = (a: Vetor, b: Vetor): Vetor => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const unitario = (a: Vetor): Vetor => {
  const t = Math.hypot(a[0], a[1], a[2]) || 1
  return [a[0] / t, a[1] / t, a[2] / t]
}

/** Matrizes 4×4 por coluna: a × b. */
export function multiplicar(a: Float32Array, b: Float32Array): Float32Array {
  const o = new Float32Array(16)
  for (let c = 0; c < 4; c += 1)
    for (let l = 0; l < 4; l += 1) {
      let s = 0
      for (let k = 0; k < 4; k += 1) s += a[k * 4 + l] * b[c * 4 + k]
      o[c * 4 + l] = s
    }
  return o
}

/** Os eixos da vista para um giro e uma altura (z para cima, como no SketchUp). */
export function eixos(giro: number, altura: number, largura: number, alturaTela: number): Eixos {
  const proporcao = (largura || 1) / (alturaTela || 1)
  // em pé (celular), a abertura de 20° vale para a largura
  const tv = proporcao < 1 ? Math.tan(MEIA_ABERTURA) / proporcao : Math.tan(MEIA_ABERTURA)
  const th = tv * proporcao
  const paraOlho: Vetor = [Math.cos(altura) * Math.sin(giro), -Math.cos(altura) * Math.cos(giro), Math.sin(altura)]
  const frente: Vetor = [-paraOlho[0], -paraOlho[1], -paraOlho[2]]
  const lado = unitario(vetorial(frente, [0, 0, 1]))
  const cima = vetorial(lado, frente)
  return { paraOlho, frente, lado, cima, tv, th, proporcao }
}

/**
 * A distância de partida: a menor em que o móvel MONTADO cabe na tela de qualquer
 * lado (24 giros × 3 alturas), com folga para os textos e os botões. Uma conta só,
 * ao abrir e quando o tamanho da tela muda.
 */
export function distanciaDePartida(unidades: Unidade[], largura: number, alturaTela: number): number {
  let d = 1
  for (const alt of [0, VISTA_INICIAL.altura, 0.8]) {
    for (let i = 0; i < 24; i += 1) {
      const e = eixos((i * Math.PI) / 12, alt, largura, alturaTela)
      const lx = e.th * 0.88
      const ly = e.tv * (e.proporcao < 1 ? 0.74 : 0.66)
      for (const u of unidades) {
        for (const q of u.cantos) {
          const z = ponto(q, e.frente)
          d = Math.max(d, Math.abs(ponto(q, e.lado)) / lx - z, Math.abs(ponto(q, e.cima)) / ly - z)
        }
      }
    }
  }
  return d
}

/** A câmera de agora: a matriz (perspectiva × vista), o olho e os eixos. */
export function montarCamera(v: EstadoDaVista, unidades: Unidade[], distanciaBase: number, largura: number, alturaTela: number): Camera {
  const e = eixos(v.giro, v.altura, largura, alturaTela)
  const distancia = distanciaBase * v.zoom
  const olho: Vetor = [v.alvo[0] + e.paraOlho[0] * distancia, v.alvo[1] + e.paraOlho[1] * distancia, v.alvo[2] + e.paraOlho[2] * distancia]
  // até onde o móvel vai (explodido vai mais longe): só para o corte de perto e de longe
  let raio = 1
  for (const u of unidades) {
    const ox = u.vai[0] * v.explodir - v.alvo[0]
    const oy = u.vai[1] * v.explodir - v.alvo[1]
    const oz = u.vai[2] * v.explodir - v.alvo[2]
    for (const q of u.cantos) raio = Math.max(raio, Math.hypot(q[0] + ox, q[1] + oy, q[2] + oz))
  }
  const perto = Math.max(distancia - raio * 1.1, distancia / 200, 5)
  const longe = distancia + raio * 1.1
  const projecao = new Float32Array([
    1 / e.th, 0, 0, 0,
    0, 1 / e.tv, 0, 0,
    0, 0, (longe + perto) / (perto - longe), -1,
    0, 0, (2 * longe * perto) / (perto - longe), 0,
  ])
  const { lado: s, cima: u, frente: f } = e
  const vista = new Float32Array([
    s[0], u[0], -f[0], 0,
    s[1], u[1], -f[1], 0,
    s[2], u[2], -f[2], 0,
    -ponto(s, olho), -ponto(u, olho), ponto(f, olho), 1,
  ])
  return { ...e, matriz: multiplicar(projecao, vista), olho, distancia }
}

/** Andar com o móvel: o alvo vai junto com os dedos (dx, dy em pontos da tela). Sem deixar o móvel se perder. */
export function andar(v: EstadoDaVista, cam: Camera, dx: number, dy: number, alturaTela: number, distanciaBase: number): Vetor {
  const k = (2 * cam.tv * cam.distancia) / (alturaTela || 1)
  const alvo: Vetor = [
    v.alvo[0] + (-cam.lado[0] * dx + cam.cima[0] * dy) * k,
    v.alvo[1] + (-cam.lado[1] * dx + cam.cima[1] * dy) * k,
    v.alvo[2] + (-cam.lado[2] * dx + cam.cima[2] * dy) * k,
  ]
  const limite = distanciaBase * 1.5
  const t = Math.hypot(alvo[0], alvo[1], alvo[2])
  return t > limite ? [(alvo[0] * limite) / t, (alvo[1] * limite) / t, (alvo[2] * limite) / t] : alvo
}

export const limitarZoom = (z: number) => Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, z))
export const limitarAltura = (a: number) => Math.max(-1.5, Math.min(1.5, a))

/**
 * O toque: a unidade mais perto do olho na direção do dedo (x, y de -1 a 1 na tela).
 * Anda pelos triângulos de cada unidade (Möller–Trumbore), com a unidade no lugar
 * em que está (explodida, gaveta aberta, porta girada). null = nada.
 */
export function tocar(cena: Cena, cam: Camera, x: number, y: number, explodir: number): Unidade | null {
  const D: Vetor = [
    cam.frente[0] + cam.lado[0] * x * cam.th + cam.cima[0] * y * cam.tv,
    cam.frente[1] + cam.lado[1] * x * cam.th + cam.cima[1] * y * cam.tv,
    cam.frente[2] + cam.lado[2] * x * cam.th + cam.cima[2] * y * cam.tv,
  ]
  const P = cena.posicoes
  let melhor: Unidade | null = null
  let maisPerto = Infinity
  for (const u of cena.unidades) {
    let ox = cam.olho[0] - u.vai[0] * explodir
    let oy = cam.olho[1] - u.vai[1] * explodir
    let oz = cam.olho[2] - u.vai[2] * explodir
    let [dx, dy, dz] = D
    const g = u.movimento?.inversa
    if (g && g !== IDENTIDADE) {
      // a unidade saiu do lugar: o raio do dedo volta para o lugar de origem dela
      const [x0, y0, z0] = [ox, oy, oz]
      ox = g[0] * x0 + g[4] * y0 + g[8] * z0 + g[12]
      oy = g[1] * x0 + g[5] * y0 + g[9] * z0 + g[13]
      oz = g[2] * x0 + g[6] * y0 + g[10] * z0 + g[14]
      ;[dx, dy, dz] = [g[0] * D[0] + g[4] * D[1] + g[8] * D[2], g[1] * D[0] + g[5] * D[1] + g[9] * D[2], g[2] * D[0] + g[6] * D[1] + g[10] * D[2]]
    }
    for (let k = 0; k < 4; k += 1) {
      const [ini, n] = u.trechos[k]
      const fim = (ini + n) * FLOATS_POR_PONTO
      for (let i = ini * FLOATS_POR_PONTO; i < fim; i += 3 * FLOATS_POR_PONTO) {
        const ax = P[i]
        const ay = P[i + 1]
        const az = P[i + 2]
        const e1x = P[i + 5] - ax
        const e1y = P[i + 6] - ay
        const e1z = P[i + 7] - az
        const e2x = P[i + 10] - ax
        const e2y = P[i + 11] - ay
        const e2z = P[i + 12] - az
        const hx = dy * e2z - dz * e2y
        const hy = dz * e2x - dx * e2z
        const hz = dx * e2y - dy * e2x
        const det = e1x * hx + e1y * hy + e1z * hz
        if (det > -1e-9 && det < 1e-9) continue
        const sx = ox - ax
        const sy = oy - ay
        const sz = oz - az
        const uu = (sx * hx + sy * hy + sz * hz) / det
        if (uu < 0 || uu > 1) continue
        const qx = sy * e1z - sz * e1y
        const qy = sz * e1x - sx * e1z
        const qz = sx * e1y - sy * e1x
        const vv = (dx * qx + dy * qy + dz * qz) / det
        if (vv < 0 || uu + vv > 1) continue
        const dist = (e2x * qx + e2y * qy + e2z * qz) / det
        if (dist > 0 && dist < maisPerto) {
          maisPerto = dist
          melhor = u
        }
      }
    }
  }
  return melhor
}

/** O ponto (x, y de -1 a 1) onde um ponto do espaço aparece na tela — para os testes e a conferência. */
export function naTela(cam: Camera, p: Vetor): [number, number] {
  const m = cam.matriz
  const x = m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]
  const y = m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]
  const w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]
  return [x / w, y / w]
}
