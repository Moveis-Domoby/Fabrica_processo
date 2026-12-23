import {
  VISTA_INICIAL,
  andar,
  distanciaDePartida,
  limitarAltura,
  limitarZoom,
  montarCamera,
  tocar,
  type Camera,
  type EstadoDaVista,
} from './camera'
import { chaveDaPeca, posicionarMovimento, type Cena, type Unidade } from './montar'
import { MEDIDAS_DO_3D, Motor3d, type Cor } from './motor'

/**
 * SESSAO-89 · O CONTROLE do visualizador: a tela de desenho, o motor, a vista, os
 * dedos e o mouse — fora do React (a tela só manda "marque", "raio-x", "explodir",
 * "centralizar" e ouve "a pessoa marcou"). Só redesenha quando algo muda; ao
 * `liberar()`, solta a placa de vídeo e tira a tela de desenho da página.
 *
 * Os gestos (pedidos do dono em 14/12, na nota do formato do FACTORY):
 *   um dedo / arrastar → gira (sempre na mesma distância)
 *   dois dedos afastando ou juntando / rodinha → aproxima
 *   dois dedos no mesmo sentido / botão direito ou Shift + arrastar → anda com o móvel
 *   1 toque → marca a peça (e as iguais); na ferragem, marca a peça dela
 *   2 toques → abre ou fecha a porta ou a gaveta tocada
 */

export interface AoMudar {
  aoMarcar: (chave: string) => void
  /** o contexto da placa de vídeo caiu (o aparelho tirou a memória) */
  aoPerderO3d: () => void
}

export interface EstadoDaTela {
  marcada: string | null
  raioX: boolean
  /** 0…100 */
  explodir: number
}

export class Controle3d {
  readonly tela: HTMLCanvasElement
  private motor: Motor3d
  private vista: EstadoDaVista = { ...VISTA_INICIAL, alvo: [0, 0, 0], explodir: 0 }
  private distanciaBase = 1
  private camera: Camera | null = null
  private estado: EstadoDaTela = { marcada: null, raioX: false, explodir: 0 }
  private pedido = 0
  private relogio = 0
  private dedos = new Map<number, { x: number; y: number; anda: boolean }>()
  private toque: { x: number; y: number; h: number } | null = null
  private ultimoToque: { x: number; y: number; h: number } | null = null
  private pinca = 0
  private meioDosDedos: [number, number] | null = null
  private observador: ResizeObserver
  private liberado = false
  private readonly palco: HTMLElement
  private readonly cena: Cena
  private readonly cores: { marcada: Cor; fundo: Cor }
  private readonly avisos: AoMudar

  /** Devolve null quando o aparelho não mostra 3D (sem WebGL). */
  static criar(palco: HTMLElement, cena: Cena, cores: { marcada: Cor; fundo: Cor }, avisos: AoMudar): Controle3d | null {
    const tela = document.createElement('canvas')
    tela.className = 'absolute inset-0 block size-full'
    palco.appendChild(tela)
    const motor = Motor3d.criar(tela, cena)
    if (!motor) {
      tela.remove()
      return null
    }
    return new Controle3d(palco, tela, motor, cena, cores, avisos)
  }

  private constructor(palco: HTMLElement, tela: HTMLCanvasElement, motor: Motor3d, cena: Cena, cores: { marcada: Cor; fundo: Cor }, avisos: AoMudar) {
    this.palco = palco
    this.tela = tela
    this.motor = motor
    this.cena = cena
    this.cores = cores
    this.avisos = avisos
    motor.ajustarTamanho(tela)
    this.distanciaBase = distanciaDePartida(cena.unidades, tela.width, tela.height)
    palco.addEventListener('pointerdown', this.aoApertar)
    palco.addEventListener('pointermove', this.aoMover)
    palco.addEventListener('pointerup', this.aoSoltar)
    palco.addEventListener('pointercancel', this.aoSoltar)
    palco.addEventListener('contextmenu', this.semMenu)
    palco.addEventListener('wheel', this.aoRodar, { passive: false })
    tela.addEventListener('webglcontextlost', this.aoPerder)
    this.observador = new ResizeObserver(() => this.pedir())
    this.observador.observe(tela)
    this.pedir()
  }

  /** A tela mudou o que está marcado, o raio-x ou o explodir. */
  mudar(estado: EstadoDaTela): void {
    this.estado = estado
    this.vista.explodir = estado.explodir / 100
    this.pedir()
  }

  centralizar(): void {
    this.vista = { ...VISTA_INICIAL, alvo: [0, 0, 0], explodir: this.vista.explodir }
    this.pedir()
  }

  /** Para os testes e a conferência: o que um toque nesse ponto da tela acharia. */
  acharNaTela(cx: number, cy: number): Unidade | null {
    const cam = this.camera
    if (!cam) return null
    const r = this.tela.getBoundingClientRect()
    const t0 = performance.now()
    const u = tocar(this.cena, cam, ((cx - r.left) / r.width) * 2 - 1, 1 - ((cy - r.top) / r.height) * 2, this.vista.explodir)
    MEDIDAS_DO_3D.ultimoToqueMs = performance.now() - t0
    return u
  }

  /** Dois toques numa unidade: abre ou fecha a porta ou a gaveta dela. */
  abrirOuFechar(u: Unidade | null): boolean {
    if (!u?.movimento) return false
    u.movimento.destino = u.movimento.destino ? 0 : 1
    this.pedir()
    return true
  }

  get movimentos() {
    return this.cena.movimentos.map((m) => ({ tipo: m.tipo, aberto: m.aberto, destino: m.destino }))
  }

  get distancia(): number {
    return this.camera?.distancia ?? 0
  }

  private pedir = () => {
    if (!this.pedido && !this.liberado) this.pedido = requestAnimationFrame(this.desenhar)
  }

  private desenhar = () => {
    this.pedido = 0
    if (this.liberado) return
    const tela = this.tela
    if (this.motor.ajustarTamanho(tela)) this.distanciaBase = distanciaDePartida(this.cena.unidades, tela.width, tela.height)
    // as portas e as gavetas andando (sai devagar, chega devagar: ~0,4 s)
    const agora = performance.now()
    const dt = this.relogio ? Math.min(agora - this.relogio, 50) : 16
    let mexendo = false
    for (const mv of this.cena.movimentos) {
      if (mv.aberto === mv.destino) continue
      mv.aberto = mv.destino > mv.aberto ? Math.min(mv.destino, mv.aberto + dt / 420) : Math.max(mv.destino, mv.aberto - dt / 420)
      posicionarMovimento(mv)
      mexendo = true
    }
    this.relogio = mexendo ? agora : 0
    const cam = montarCamera(this.vista, this.cena.unidades, this.distanciaBase, tela.width, tela.height)
    this.camera = cam
    const m = this.estado.marcada
    this.motor.desenhar(
      this.cena,
      {
        camera: cam,
        explodir: this.vista.explodir,
        raioX: this.estado.raioX,
        marcada: (u) => m !== null && u.peca >= 0 && chaveDaPeca(this.cena.pecas[u.peca]) === m,
        corMarcada: this.cores.marcada,
        fundo: this.cores.fundo,
      },
      tela.width,
      tela.height,
    )
    if (mexendo) this.pedir()
  }

  private doisDedos() {
    const [a, b] = [...this.dedos.values()]
    return { distancia: Math.hypot(a.x - b.x, a.y - b.y), meio: [(a.x + b.x) / 2, (a.y + b.y) / 2] as [number, number] }
  }

  private andarCom(dx: number, dy: number) {
    if (!this.camera) return
    this.vista.alvo = andar(this.vista, this.camera, dx, dy, this.tela.clientHeight, this.distanciaBase)
  }

  private aoApertar = (e: PointerEvent) => {
    try {
      this.palco.setPointerCapture(e.pointerId)
    } catch {
      // o dedo já saiu
    }
    this.dedos.set(e.pointerId, { x: e.clientX, y: e.clientY, anda: e.button === 2 || e.button === 1 || e.shiftKey })
    this.toque = this.dedos.size === 1 ? { x: e.clientX, y: e.clientY, h: performance.now() } : null
    if (this.dedos.size === 2) {
      const d = this.doisDedos()
      this.pinca = d.distancia
      this.meioDosDedos = d.meio
    }
  }

  private aoMover = (e: PointerEvent) => {
    const d = this.dedos.get(e.pointerId)
    if (!d) return
    const dx = e.clientX - d.x
    const dy = e.clientY - d.y
    d.x = e.clientX
    d.y = e.clientY
    if (this.dedos.size === 1) {
      if (d.anda) this.andarCom(dx, dy)
      else {
        this.vista.giro -= dx * 0.008
        this.vista.altura = limitarAltura(this.vista.altura + dy * 0.008)
      }
    } else if (this.dedos.size === 2) {
      const dd = this.doisDedos()
      if (this.pinca > 0 && dd.distancia > 0) this.vista.zoom = limitarZoom(this.vista.zoom * (this.pinca / dd.distancia))
      if (this.meioDosDedos) this.andarCom(dd.meio[0] - this.meioDosDedos[0], dd.meio[1] - this.meioDosDedos[1])
      this.pinca = dd.distancia
      this.meioDosDedos = dd.meio
    }
    this.pedir()
  }

  private aoSoltar = (e: PointerEvent) => {
    if (!this.dedos.has(e.pointerId)) return
    this.dedos.delete(e.pointerId)
    this.meioDosDedos = null
    this.pinca = 0
    const t = this.toque
    this.toque = null
    if (!t || e.type !== 'pointerup') return
    const agora = performance.now()
    if (agora - t.h > 450 || Math.hypot(e.clientX - t.x, e.clientY - t.y) > 8) return
    const u = this.acharNaTela(e.clientX, e.clientY)
    const antes = this.ultimoToque
    if (antes && agora - antes.h < 420 && Math.hypot(e.clientX - antes.x, e.clientY - antes.y) < 30) {
      this.ultimoToque = null
      this.abrirOuFechar(u)
      return
    }
    this.ultimoToque = { x: e.clientX, y: e.clientY, h: agora }
    if (u && u.peca >= 0) this.avisos.aoMarcar(chaveDaPeca(this.cena.pecas[u.peca]))
  }

  private aoRodar = (e: WheelEvent) => {
    e.preventDefault()
    this.vista.zoom = limitarZoom(this.vista.zoom * Math.exp(e.deltaY * 0.0012))
    this.pedir()
  }

  private semMenu = (e: Event) => e.preventDefault()

  private aoPerder = (e: Event) => {
    e.preventDefault()
    if (!this.liberado) this.avisos.aoPerderO3d()
  }

  /** Solta tudo: os gestos, o desenho pendente, a placa de vídeo e a tela de desenho. */
  liberar(): void {
    if (this.liberado) return
    this.liberado = true
    const palco = this.palco
    palco.removeEventListener('pointerdown', this.aoApertar)
    palco.removeEventListener('pointermove', this.aoMover)
    palco.removeEventListener('pointerup', this.aoSoltar)
    palco.removeEventListener('pointercancel', this.aoSoltar)
    palco.removeEventListener('contextmenu', this.semMenu)
    palco.removeEventListener('wheel', this.aoRodar)
    this.tela.removeEventListener('webglcontextlost', this.aoPerder)
    this.observador.disconnect()
    if (this.pedido) cancelAnimationFrame(this.pedido)
    this.pedido = 0
    for (const mv of this.cena.movimentos) {
      mv.aberto = 0
      mv.destino = 0
      posicionarMovimento(mv)
    }
    this.motor.liberar()
    this.tela.remove()
    this.camera = null
  }
}
