import { AUDIO_AVISO_S, AUDIO_MAX_S } from './limites'
import { ondaDasAmostras, ondaParaTexto } from './onda'

/**
 * O gravador de áudio (SESSAO-61 · P7): microfone em mono, Opus em WebM
 * (Chrome, Edge, Android) ou MP4/AAC (Safari), ~24 kbps; pausar e retomar
 * continuam o MESMO áudio; "ouvir" no meio pega o que já foi gravado; a onda
 * (64 barras) é medida enquanto grava. Terminar, descartar ou sair da
 * conversa SOLTA o microfone (nenhuma luz acesa, nenhum fluxo vivo).
 */
export type MotivoErro = 'negado' | 'sem_microfone' | 'sem_suporte' | 'ocupado' | 'outro'

export class ErroDoGravador extends Error {
  motivo: MotivoErro
  constructor(motivo: MotivoErro, mensagem: string) {
    super(mensagem)
    this.motivo = motivo
  }
}

export interface Gravado {
  blob: Blob
  mime: string
  extensao: string
  duracao_s: number
  duracao_ms: number
  onda: string
}

interface Formato {
  pedido: string
  mime: string
  extensao: string
}

const FORMATOS: Formato[] = [
  { pedido: 'audio/webm;codecs=opus', mime: 'audio/webm', extensao: 'webm' },
  { pedido: 'audio/ogg;codecs=opus', mime: 'audio/ogg', extensao: 'ogg' },
  { pedido: 'audio/mp4;codecs=mp4a.40.2', mime: 'audio/mp4', extensao: 'm4a' },
  { pedido: 'audio/mp4', mime: 'audio/mp4', extensao: 'm4a' },
  { pedido: 'audio/aac', mime: 'audio/aac', extensao: 'aac' },
]

/** O formato que este navegador grava (null = não grava áudio). */
export function escolherFormato(): Formato | null {
  if (typeof MediaRecorder === 'undefined') return null
  for (const f of FORMATOS) {
    try {
      if (MediaRecorder.isTypeSupported(f.pedido)) return f
    } catch {
      // segue
    }
  }
  return null
}

export function gravacaoSuportada(): boolean {
  return Boolean(typeof navigator !== 'undefined' && typeof navigator.mediaDevices?.getUserMedia === 'function' && escolherFormato())
}

/** O formato que o gravador de fato entregou (o navegador pode ignorar o pedido). */
function formatoReal(mimeDoGravador: string, pedido: Formato): Formato {
  const base = (mimeDoGravador.split(';')[0] ?? '').trim().toLowerCase()
  return FORMATOS.find((f) => f.mime === base) ?? pedido
}

/** SESSAO-69: quanto esperar o microfone acordar antes de gravar assim mesmo (sala em silêncio total). */
export const ESPERA_MAXIMA_MICROFONE_MS = 2500
const PASSO_ESPERA_MS = 15

function esperar(ms: number) {
  return new Promise<void>((ok) => setTimeout(ok, ms))
}

/** Espera um evento (ou o prazo) — nunca trava. */
function esperarEvento(alvo: EventTarget, evento: string, prazoMs: number): Promise<boolean> {
  return new Promise((ok) => {
    const pronto = () => {
      clearTimeout(t)
      alvo.removeEventListener(evento, pronto)
      ok(true)
    }
    const t = setTimeout(() => {
      alvo.removeEventListener(evento, pronto)
      ok(false)
    }, prazoMs)
    alvo.addEventListener(evento, pronto)
  })
}

export class Gravador {
  private fluxo: MediaStream | null = null
  private contexto: AudioContext | null = null
  private analisador: AnalyserNode | null = null
  private amostrasTempo: Uint8Array<ArrayBuffer> | null = null
  private gravador: MediaRecorder | null = null
  private pedacos: Blob[] = []
  private formato: Formato | null = null
  private acumuladoMs = 0
  private inicio = 0
  private ultimaAmostra = 0
  readonly amostras: number[] = []
  /**
   * ↩️ SESSAO-69 (o dono: "o áudio corta o primeiro segundo, mesmo mostrando
   * o símbolo de que já está gravando"): 'preparando' = o microfone foi pedido
   * mas ainda não entrega som. A tela só mostra "gravando" (e o cronômetro só
   * conta) quando o som JÁ está sendo gravado: a trilha viva e sem mudo, o
   * primeiro sinal real na entrada e o gravador confirmando que começou.
   */
  estado: 'parado' | 'preparando' | 'gravando' | 'pausado' | 'fim' = 'parado'
  private ouvintesEstado = new Set<(estado: Gravador['estado']) => void>()
  /** A tela ouve "preparando → gravando → pausado…"; devolve como parar de ouvir. */
  ouvirEstado(ouvinte: (estado: Gravador['estado']) => void): () => void {
    this.ouvintesEstado.add(ouvinte)
    return () => {
      this.ouvintesEstado.delete(ouvinte)
    }
  }
  private mudarEstado(novo: Gravador['estado']) {
    this.estado = novo
    for (const o of this.ouvintesEstado) o(novo)
  }
  /** Descartado no meio do preparo (saiu da conversa, cancelou): não começa. */
  private desistiu = false
  /**
   * Revisão r1: o teto de 15 min (P7) mora AQUI, num temporizador — o quadro
   * de animação da tela congela com a aba escondida ou a tela apagada, e o
   * MediaRecorder continua gravando. Aos 15 min a gravação PAUSA (dá para
   * ouvir e enviar, não para continuar); aos 14 min, o aviso.
   */
  noLimite = false
  private ouvintesPrazo = new Set<(evento: 'limite' | 'um_minuto') => void>()
  /** A tela ouve "chegou ao limite" e "falta 1 minuto"; devolve como parar de ouvir. */
  ouvirPrazos(ouvinte: (evento: 'limite' | 'um_minuto') => void): () => void {
    this.ouvintesPrazo.add(ouvinte)
    return () => {
      this.ouvintesPrazo.delete(ouvinte)
    }
  }
  private prazoLimite: ReturnType<typeof setTimeout> | null = null
  private prazoAviso: ReturnType<typeof setTimeout> | null = null
  private avisou = false

  /** Arma os prazos para o tempo que FALTA (ao começar e ao retomar). */
  private agendarPrazos() {
    this.desagendarPrazos()
    const feito = this.duracaoMs()
    this.prazoLimite = setTimeout(() => {
      this.pausar()
      this.noLimite = true
      for (const o of this.ouvintesPrazo) o('limite')
    }, Math.max(0, AUDIO_MAX_S * 1000 - feito))
    if (!this.avisou && feito < AUDIO_AVISO_S * 1000) {
      this.prazoAviso = setTimeout(() => {
        this.avisou = true
        for (const o of this.ouvintesPrazo) o('um_minuto')
      }, AUDIO_AVISO_S * 1000 - feito)
    }
  }

  private desagendarPrazos() {
    if (this.prazoLimite) clearTimeout(this.prazoLimite)
    if (this.prazoAviso) clearTimeout(this.prazoAviso)
    this.prazoLimite = null
    this.prazoAviso = null
  }

  async iniciar(): Promise<void> {
    const formato = escolherFormato()
    if (!formato || !navigator.mediaDevices?.getUserMedia) {
      throw new ErroDoGravador('sem_suporte', 'Este navegador não grava áudio. Use o Chrome, o Edge ou o Safari atualizados.')
    }
    this.mudarEstado('preparando')
    try {
      this.fluxo = await navigator.mediaDevices.getUserMedia({
        audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      })
    } catch (e) {
      this.mudarEstado('parado')
      const nome = (e as { name?: string })?.name
      if (nome === 'NotAllowedError' || nome === 'SecurityError') {
        throw new ErroDoGravador('negado', 'O navegador está bloqueando o microfone para este site.')
      }
      if (nome === 'NotFoundError' || nome === 'OverconstrainedError') {
        throw new ErroDoGravador('sem_microfone', 'Nenhum microfone encontrado neste aparelho.')
      }
      if (nome === 'NotReadableError' || nome === 'AbortError') {
        throw new ErroDoGravador('ocupado', 'O microfone está sendo usado por outro programa. Feche-o e tente de novo.')
      }
      throw new ErroDoGravador('outro', 'Não deu para ligar o microfone.')
    }
    if (this.desistiu) {
      this.soltar()
      return
    }
    try {
      const Contexto = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (Contexto) {
        this.contexto = new Contexto()
        const fonte = this.contexto.createMediaStreamSource(this.fluxo)
        this.analisador = this.contexto.createAnalyser()
        this.analisador.fftSize = 512
        this.amostrasTempo = new Uint8Array(new ArrayBuffer(this.analisador.fftSize))
        fonte.connect(this.analisador)
        if (this.contexto.state === 'suspended') await this.contexto.resume().catch(() => undefined)
      }
    } catch {
      // sem a onda ao vivo: grava do mesmo jeito
    }
    // SESSAO-69: o microfone acordou de verdade? (o fone Bluetooth trocando de
    // modo e o microfone do Windows ligando entregam ~1 s de silêncio digital)
    await this.esperarMicrofoneAcordar()
    if (this.desistiu) {
      this.soltar()
      return
    }
    this.formato = formato
    this.gravador = new MediaRecorder(this.fluxo, { mimeType: formato.pedido, audioBitsPerSecond: 24000 })
    this.gravador.ondataavailable = (e) => {
      // nenhum pedaço é descartado: o 1º leva o cabeçalho do arquivo
      if (e.data && e.data.size > 0) this.pedacos.push(e.data)
    }
    // o gravador captura a partir do start() (o evento "start" chega um
    // instante DEPOIS, já com som gravado — medido no teste do áudio): o
    // "gravando" e o cronômetro valem a partir daqui, com o som já entrando
    this.gravador.start(1000)
    this.inicio = performance.now()
    this.mudarEstado('gravando')
    this.agendarPrazos()
  }

  /**
   * Espera o microfone entregar som de verdade: a trilha viva e sem mudo, e o
   * primeiro sinal na entrada (qualquer amostra diferente do silêncio digital
   * — o ruído de uma sala já conta). No máximo ESPERA_MAXIMA_MICROFONE_MS:
   * depois disso grava assim mesmo (sala em silêncio total).
   */
  private async esperarMicrofoneAcordar() {
    const limite = performance.now() + ESPERA_MAXIMA_MICROFONE_MS
    const trilha = this.fluxo?.getAudioTracks?.()[0]
    if (trilha && trilha.muted) await esperarEvento(trilha, 'unmute', ESPERA_MAXIMA_MICROFONE_MS)
    const a = this.analisador
    if (!a || !this.contexto || this.contexto.state !== 'running') return
    const amostras = new Float32Array(new ArrayBuffer(a.fftSize * 4))
    while (!this.desistiu && performance.now() < limite) {
      a.getFloatTimeDomainData(amostras)
      for (let i = 0; i < amostras.length; i++) if (amostras[i] !== 0) return
      await esperar(PASSO_ESPERA_MS)
    }
  }

  /** Quanto já foi gravado (sem as pausas). */
  duracaoMs(): number {
    if (this.estado === 'gravando') return this.acumuladoMs + (performance.now() - this.inicio)
    return this.acumuladoMs
  }

  /**
   * O volume agora (0 a 1) — chamado a cada quadro pela tela; também guarda a
   * amostra da onda (uma a cada ~50 ms, só gravando).
   */
  nivel(): number {
    if (!this.analisador || !this.amostrasTempo || this.estado !== 'gravando') return 0
    this.analisador.getByteTimeDomainData(this.amostrasTempo)
    let soma = 0
    for (const v of this.amostrasTempo) {
      const x = (v - 128) / 128
      soma += x * x
    }
    const rms = Math.min(1, Math.sqrt(soma / this.amostrasTempo.length) * 3)
    const agora = performance.now()
    if (agora - this.ultimaAmostra >= 50) {
      this.amostras.push(rms)
      this.ultimaAmostra = agora
    }
    return rms
  }

  pausar() {
    if (this.estado !== 'gravando' || !this.gravador) return
    this.gravador.pause()
    this.acumuladoMs = Math.min(this.acumuladoMs + (performance.now() - this.inicio), AUDIO_MAX_S * 1000)
    this.mudarEstado('pausado')
    this.desagendarPrazos()
  }

  retomar() {
    if (this.estado !== 'pausado' || !this.gravador || this.noLimite) return
    this.gravador.resume()
    this.inicio = performance.now()
    this.mudarEstado('gravando')
    this.agendarPrazos()
  }

  /** O que já foi gravado, para ouvir antes de enviar (com a gravação pausada). */
  async parcial(): Promise<Blob> {
    const g = this.gravador
    if (!g || !this.formato) return new Blob()
    if (g.state !== 'inactive') {
      await new Promise<void>((resolver) => {
        const pega = () => {
          g.removeEventListener('dataavailable', pega)
          resolver()
        }
        g.addEventListener('dataavailable', pega)
        g.requestData()
        setTimeout(pega, 1500) // navegador que não responde: segue com o que tem
      })
    }
    return new Blob(this.pedacos, { type: formatoReal(g.mimeType, this.formato).mime })
  }

  /** Termina e entrega o áudio pronto para enviar (solta o microfone). */
  async terminar(): Promise<Gravado> {
    const g = this.gravador
    if (!g || !this.formato) throw new ErroDoGravador('outro', 'Nada foi gravado.')
    this.desagendarPrazos()
    if (this.estado === 'gravando') {
      // SESSAO-69: pausa NA HORA do toque (o "parar" do navegador leva um
      // instante e gravaria além do que a tela mostrou)
      try {
        g.pause()
      } catch {
        // já parado
      }
      this.acumuladoMs += performance.now() - this.inicio
    }
    // o temporizador pausa no limite: aqui o número é o que foi gravado (a
    // folga de um quadro de relógio não passa de 15 min no banco)
    const duracaoMs = Math.min(this.acumuladoMs, AUDIO_MAX_S * 1000)
    if (g.state !== 'inactive') {
      await new Promise<void>((resolver) => {
        g.onstop = () => resolver()
        g.stop()
        setTimeout(resolver, 2000)
      })
    }
    const formato = formatoReal(g.mimeType, this.formato)
    const blob = new Blob(this.pedacos, { type: formato.mime })
    this.mudarEstado('fim')
    this.soltar()
    return {
      blob,
      mime: formato.mime,
      extensao: formato.extensao,
      duracao_ms: duracaoMs,
      duracao_s: Math.min(AUDIO_MAX_S, Math.round(duracaoMs / 100) / 10),
      onda: ondaParaTexto(ondaDasAmostras(this.amostras)),
    }
  }

  /** Joga fora (lixeira, cancelar, sair da conversa). */
  descartar() {
    this.desistiu = true
    try {
      if (this.gravador && this.gravador.state !== 'inactive') this.gravador.stop()
    } catch {
      // já parado
    }
    this.pedacos = []
    this.mudarEstado('fim')
    this.soltar()
  }

  /** Solta o microfone e o contexto de áudio — a luz do microfone apaga. */
  private soltar() {
    this.desagendarPrazos()
    for (const t of this.fluxo?.getTracks() ?? []) t.stop()
    this.fluxo = null
    if (this.contexto && this.contexto.state !== 'closed') void this.contexto.close().catch(() => undefined)
    this.contexto = null
    this.analisador = null
    if (this.gravador) {
      this.gravador.ondataavailable = null
      this.gravador.onstop = null
    }
    this.gravador = null
  }

  /** Para os testes: o microfone foi solto? */
  get solto(): boolean {
    return this.fluxo === null
  }
}
