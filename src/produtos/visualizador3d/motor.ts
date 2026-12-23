import type { Camera } from './camera'
import { BYTES_POR_PONTO, IDENTIDADE, type Cena, type Unidade } from './montar'

/**
 * SESSAO-89 · O MOTOR WebGL do visualizador (WebGL puro, sem biblioteca 3D). Só
 * desenha quando alguém pede (parado não gasta nada). `liberar()` solta tudo: o
 * bloco na placa de vídeo, o programa e o próprio contexto (a prova da memória).
 */

export type Cor = [number, number, number]

/** As contas de quem mede (a tela de conferência e o reporte). */
export const MEDIDAS_DO_3D = {
  contextosVivos: 0,
  blocosVivos: 0,
  ultimaMontagemMs: 0,
  ultimoToqueMs: 0,
  ultimoDesenhoMs: 0,
}

const SOMBREADOR_DE_PONTOS = `
attribute vec3 posicao; attribute vec3 normal; attribute vec4 cor;
uniform mat4 camera; uniform mat4 movimento; uniform vec3 deslocamento;
uniform vec4 corFixa; uniform float usarCorFixa; uniform float opacidade; uniform float luz; uniform float esmaecer;
varying vec4 corFinal;
void main() {
  gl_Position = camera * vec4((movimento * vec4(posicao, 1.0)).xyz + deslocamento, 1.0);
  vec3 n = mat3(movimento[0].xyz, movimento[1].xyz, movimento[2].xyz) * normal;
  vec4 c = mix(vec4(cor.rgb, cor.a * opacidade), corFixa, usarCorFixa);
  if (esmaecer > 0.5) c.rgb = c.rgb * 0.62 + vec3(0.18, 0.20, 0.24);
  float sombra = luz > 0.5 ? 0.82 + 0.18 * abs(n.z) - 0.11 * abs(n.x) : 1.0;
  corFinal = vec4(c.rgb * sombra, c.a);
}`
const SOMBREADOR_DE_COR = `precision mediump float; varying vec4 corFinal; void main() { gl_FragColor = corFinal; }`

export interface OpcoesDoDesenho {
  camera: Camera
  explodir: number
  raioX: boolean
  /** a unidade está marcada? (a peça e as iguais a ela) */
  marcada: (u: Unidade) => boolean
  corMarcada: Cor
  fundo: Cor
}

const LINHA_NO_ESCURO: Cor = [0.8, 0.83, 0.88]

export class Motor3d {
  private gl: WebGLRenderingContext
  private programa: WebGLProgram
  private sombreadores: WebGLShader[]
  private bloco: WebGLBuffer
  private u: Record<string, WebGLUniformLocation | null>
  private liberado = false

  /** Devolve null quando o aparelho não mostra 3D (sem WebGL). */
  static criar(tela: HTMLCanvasElement, cena: Cena): Motor3d | null {
    const gl = (tela.getContext('webgl', { antialias: true, alpha: false }) ??
      tela.getContext('experimental-webgl', { antialias: true, alpha: false })) as WebGLRenderingContext | null
    if (!gl) return null
    try {
      return new Motor3d(gl, cena)
    } catch {
      gl.getExtension('WEBGL_lose_context')?.loseContext()
      return null
    }
  }

  private constructor(gl: WebGLRenderingContext, cena: Cena) {
    this.gl = gl
    const sombreador = (tipo: number, texto: string) => {
      const s = gl.createShader(tipo)
      if (!s) throw new Error('sem sombreador')
      gl.shaderSource(s, texto)
      gl.compileShader(s)
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'sombreador')
      return s
    }
    this.sombreadores = [sombreador(gl.VERTEX_SHADER, SOMBREADOR_DE_PONTOS), sombreador(gl.FRAGMENT_SHADER, SOMBREADOR_DE_COR)]
    const p = gl.createProgram()
    if (!p) throw new Error('sem programa')
    for (const s of this.sombreadores) gl.attachShader(p, s)
    gl.linkProgram(p)
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? 'programa')
    gl.useProgram(p)
    this.programa = p
    this.u = Object.fromEntries(
      ['camera', 'movimento', 'deslocamento', 'corFixa', 'usarCorFixa', 'opacidade', 'luz', 'esmaecer'].map((n) => [n, gl.getUniformLocation(p, n)]),
    )
    const b = gl.createBuffer()
    if (!b) throw new Error('sem bloco')
    gl.bindBuffer(gl.ARRAY_BUFFER, b)
    gl.bufferData(gl.ARRAY_BUFFER, cena.bloco, gl.STATIC_DRAW)
    this.bloco = b
    const atributo = (nome: string, n: number, tipo: number, normalizar: boolean, inicio: number) => {
      const a = gl.getAttribLocation(p, nome)
      gl.enableVertexAttribArray(a)
      gl.vertexAttribPointer(a, n, tipo, normalizar, BYTES_POR_PONTO, inicio)
    }
    atributo('posicao', 3, gl.FLOAT, false, 0)
    atributo('normal', 3, gl.BYTE, true, 12)
    atributo('cor', 4, gl.UNSIGNED_BYTE, true, 16)
    MEDIDAS_DO_3D.contextosVivos += 1
    MEDIDAS_DO_3D.blocosVivos += 1
  }

  /** O tamanho do desenho em pixels de verdade (até 2× a tela, para não pesar no celular). */
  ajustarTamanho(tela: HTMLCanvasElement): boolean {
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const w = Math.round(tela.clientWidth * dpr)
    const h = Math.round(tela.clientHeight * dpr)
    if (w && h && (tela.width !== w || tela.height !== h)) {
      tela.width = w
      tela.height = h
      return true
    }
    return false
  }

  private trecho(un: Unidade, qual: number, explodir: number, cor: Cor | null, opacidade: number, luz = false, esmaecer = false) {
    const [ini, n] = un.trechos[qual]
    if (!n) return
    const gl = this.gl
    gl.uniform3f(this.u.deslocamento, un.vai[0] * explodir, un.vai[1] * explodir, un.vai[2] * explodir)
    gl.uniformMatrix4fv(this.u.movimento, false, un.movimento ? un.movimento.matriz : IDENTIDADE)
    if (cor) {
      gl.uniform1f(this.u.usarCorFixa, 1)
      gl.uniform4f(this.u.corFixa, cor[0], cor[1], cor[2], opacidade)
    } else {
      gl.uniform1f(this.u.usarCorFixa, 0)
      gl.uniform1f(this.u.opacidade, opacidade)
    }
    gl.uniform1f(this.u.luz, luz ? 1 : 0)
    gl.uniform1f(this.u.esmaecer, esmaecer ? 1 : 0)
    gl.drawArrays(qual < 4 ? gl.TRIANGLES : gl.LINES, ini, n)
  }

  desenhar(cena: Cena, o: OpcoesDoDesenho, largura: number, altura: number): void {
    if (this.liberado) return
    const t0 = performance.now()
    const gl = this.gl
    gl.viewport(0, 0, largura, altura)
    gl.clearColor(o.fundo[0], o.fundo[1], o.fundo[2], 1)
    gl.depthMask(true)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    gl.uniformMatrix4fv(this.u.camera, false, o.camera.matriz)
    gl.enable(gl.DEPTH_TEST)
    gl.depthFunc(gl.LEQUAL)
    gl.enable(gl.POLYGON_OFFSET_FILL)
    gl.polygonOffset(1, 1)
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
    const ex = o.explodir
    const marcada = o.corMarcada
    const escura: Cor = [marcada[0] * 0.72, marcada[1] * 0.72, marcada[2] * 0.72]
    const us = cena.unidades
    // no tema escuro as linhas pretas sumiriam: viram claras
    const escuro = 0.3 * o.fundo[0] + 0.59 * o.fundo[1] + 0.11 * o.fundo[2] < 0.4
    const linha = (un: Unidade, qual: number, a: number) =>
      escuro ? this.trecho(un, qual, ex, LINHA_NO_ESCURO, Math.min(1, a * 0.7)) : this.trecho(un, qual, ex, null, a)
    if (!o.raioX) {
      // o móvel como ele é; a peça marcada na cor de destaque e, onde outra a esconde, aparece por trás
      gl.disable(gl.BLEND)
      for (const un of us) {
        if (o.marcada(un)) {
          this.trecho(un, 0, ex, marcada, 1, true)
          this.trecho(un, 1, ex, marcada, 1, true)
        } else this.trecho(un, 0, ex, null, 1, true)
        this.trecho(un, 2, ex, null, 1, true)
      }
      gl.enable(gl.BLEND)
      gl.depthMask(false)
      for (const un of us) {
        linha(un, 4, 1)
        linha(un, 5, 1)
      }
      // o vidro, por cima de tudo o que é opaco
      for (const un of us) {
        if (!o.marcada(un)) this.trecho(un, 1, ex, null, 1, true)
        this.trecho(un, 3, ex, null, 1, true)
      }
      gl.depthFunc(gl.GREATER)
      for (const un of us) {
        if (!o.marcada(un)) continue
        this.trecho(un, 0, ex, marcada, 0.42)
        this.trecho(un, 1, ex, marcada, 0.42)
        this.trecho(un, 4, ex, escura, 0.9)
      }
      gl.depthFunc(gl.LEQUAL)
    } else {
      // raio-x: a peça marcada cheia; o resto transparente, de trás para a frente; as
      // linhas de dentro mais fortes e as ferragens quase cheias
      gl.disable(gl.BLEND)
      for (const un of us) {
        if (!o.marcada(un)) continue
        this.trecho(un, 0, ex, marcada, 1, true)
        this.trecho(un, 1, ex, marcada, 1, true)
      }
      gl.enable(gl.BLEND)
      gl.depthMask(false)
      for (const un of us) if (o.marcada(un)) this.trecho(un, 4, ex, escura, 1)
      const cam = o.camera
      const longe = (un: Unidade) =>
        (un.meio[0] + un.vai[0] * ex - cam.olho[0]) * cam.frente[0] +
        (un.meio[1] + un.vai[1] * ex - cam.olho[1]) * cam.frente[1] +
        (un.meio[2] + un.vai[2] * ex - cam.olho[2]) * cam.frente[2]
      const ordem = us.slice().sort((a, b) => longe(b) - longe(a))
      for (const un of ordem) {
        if (!o.marcada(un)) {
          this.trecho(un, 0, ex, null, 0.16, true, true)
          this.trecho(un, 1, ex, null, 0.16, true, true)
          linha(un, 4, 1.35)
        }
        this.trecho(un, 2, ex, null, 0.5, true, true)
        this.trecho(un, 3, ex, null, 0.3, true, true)
        linha(un, 5, 1.6)
      }
    }
    gl.depthMask(true)
    MEDIDAS_DO_3D.ultimoDesenhoMs = performance.now() - t0
  }

  get contextoPerdido(): boolean {
    return this.gl.isContextLost()
  }

  /** Solta a memória: o bloco, o programa, os sombreadores e o contexto (a placa de vídeo devolve tudo). */
  liberar(): void {
    if (this.liberado) return
    this.liberado = true
    const gl = this.gl
    gl.bindBuffer(gl.ARRAY_BUFFER, null)
    gl.deleteBuffer(this.bloco)
    for (const s of this.sombreadores) {
      gl.detachShader(this.programa, s)
      gl.deleteShader(s)
    }
    gl.deleteProgram(this.programa)
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    MEDIDAS_DO_3D.contextosVivos -= 1
    MEDIDAS_DO_3D.blocosVivos -= 1
  }
}
