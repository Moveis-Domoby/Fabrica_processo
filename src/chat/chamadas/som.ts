/**
 * O toque das chamadas (SESSAO-63) — sintetizado pelo próprio navegador
 * (Web Audio): ZERO bytes de arquivo de som para baixar, e só existe quando
 * toca (este módulo mora no pedaço da janela "recebendo" e da tela da
 * chamada). Dois tons:
 *   · 'chamada'  — quem recebe: dois toques curtos, pausa (≈ 2 s por ciclo)
 *   · 'chamando' — quem liga: um tom longo, pausa (o "tu… tu…")
 * Vibra no celular junto com o toque de quem recebe (quando o aparelho deixa).
 * O navegador pode calar o som sem um toque anterior na página: a janela
 * aparece do mesmo jeito.
 */
type Tipo = 'chamada' | 'chamando'

export function tocar(tipo: Tipo): () => void {
  let contexto: AudioContext | null = null
  let parado = false
  let relogio: ReturnType<typeof setTimeout> | null = null
  try {
    const Construtor =
      window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    contexto = Construtor ? new Construtor() : null
  } catch {
    contexto = null
  }

  const bip = (inicio: number, duracao: number, freqs: number[]) => {
    if (!contexto) return
    const ganho = contexto.createGain()
    ganho.gain.setValueAtTime(0, inicio)
    ganho.gain.linearRampToValueAtTime(0.12, inicio + 0.02)
    ganho.gain.setValueAtTime(0.12, inicio + duracao - 0.04)
    ganho.gain.linearRampToValueAtTime(0, inicio + duracao)
    ganho.connect(contexto.destination)
    for (const f of freqs) {
      const osc = contexto.createOscillator()
      osc.type = 'sine'
      osc.frequency.value = f
      osc.connect(ganho)
      osc.start(inicio)
      osc.stop(inicio + duracao)
    }
  }

  const ciclo = () => {
    if (parado) return
    const agora = contexto?.currentTime ?? 0
    if (tipo === 'chamada') {
      bip(agora, 0.4, [440, 480])
      bip(agora + 0.6, 0.4, [440, 480])
      try {
        navigator.vibrate?.([400, 200, 400])
      } catch {
        /* sem vibração neste aparelho */
      }
      relogio = setTimeout(ciclo, 2600)
    } else {
      bip(agora, 1.2, [425])
      relogio = setTimeout(ciclo, 4000)
    }
  }
  void contexto?.resume?.().catch(() => undefined)
  ciclo()

  return () => {
    parado = true
    if (relogio) clearTimeout(relogio)
    try {
      navigator.vibrate?.(0)
    } catch {
      /* nada */
    }
    void contexto?.close().catch(() => undefined)
  }
}

/**
 * SESSAO-72 — os sons DISCRETOS de dentro da chamada (volume baixo, < 0,3 s):
 *  · 'entrou': dois tons subindo · 'saiu': dois tons descendo · 'mao': um
 *    "plim" agudo. Desligam nas preferências da chamada ("Sons da chamada").
 * Um contexto de áudio só, reaproveitado (e fechado quando a chamada acaba).
 */
export type Aviso = 'entrou' | 'saiu' | 'mao'
let ctxAvisos: AudioContext | null = null

export function avisoSonoro(tipo: Aviso) {
  try {
    const Construtor =
      window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Construtor) return
    ctxAvisos ??= new Construtor()
    const ctx = ctxAvisos
    void ctx.resume?.().catch(() => undefined)
    const notas = tipo === 'entrou' ? [523, 784] : tipo === 'saiu' ? [784, 523] : [1047]
    const agora = ctx.currentTime
    notas.forEach((f, i) => {
      const ini = agora + i * 0.12
      const g = ctx.createGain()
      g.gain.setValueAtTime(0, ini)
      g.gain.linearRampToValueAtTime(0.05, ini + 0.015)
      g.gain.linearRampToValueAtTime(0, ini + 0.11)
      g.connect(ctx.destination)
      const o = ctx.createOscillator()
      o.type = 'sine'
      o.frequency.value = f
      o.connect(g)
      o.start(ini)
      o.stop(ini + 0.12)
    })
  } catch {
    /* sem áudio neste aparelho: o aviso escrito continua */
  }
}

/** Solta o contexto dos avisos (a chamada acabou). */
export function soltarAvisosSonoros() {
  void ctxAvisos?.close().catch(() => undefined)
  ctxAvisos = null
}
