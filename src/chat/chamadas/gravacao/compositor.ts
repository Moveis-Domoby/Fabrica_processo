import { Track } from 'livekit-client'
import type { Participant, Room } from 'livekit-client'
import { VIDEO_ALTURA, VIDEO_LARGURA, VIDEO_QUADROS } from './regras'

/**
 * O COMPOSITOR do vídeo da gravação (SESSAO-64): desenha a grade da chamada
 * num canvas 1280×720 a no máximo 24 quadros — quem fala (ou a tela
 * compartilhada) em destaque, os outros em miniatura embaixo, o nome de cada
 * um, a hora e o selo "Gravado na plataforma Domoby". O canvas vira a faixa de
 * vídeo do gravador.
 *
 * O relógio dos quadros mora num Worker (o relógio da aba escondida o
 * navegador segura em 1 por segundo; o do Worker, não) — é o RELÓGIO DA TELA,
 * não busca dado nenhum. `soltar()` para o Worker, revoga a URL dele, para a
 * faixa e solta cada <video> usado (nenhum fluxo vivo depois).
 */
export interface Compositor {
  faixa: MediaStreamTrack
  soltar: () => void
  /** Só para os testes e a vitrine: desenha um quadro agora. */
  desenhar: () => void
}

interface Item {
  chave: string
  pessoa: Participant
  nome: string
  faixa: MediaStreamTrack | null
  tela: boolean
}

interface Area {
  x: number
  y: number
  w: number
  h: number
}

const FAIXA_MINIATURAS = 144
const MARGEM = 8
const MINIATURAS_MAX = 5

/** As cores saem dos tokens do tema (nenhuma cor solta no código). */
function cores() {
  const css = getComputedStyle(document.documentElement)
  const v = (nome: string, reserva: string) => css.getPropertyValue(nome).trim() || reserva
  return {
    fundo: v('--dm-grafite-950', 'black'),
    quadro: v('--dm-grafite-900', 'black'),
    avatar: v('--dm-grafite-700', 'gray'),
    texto: v('--dm-grafite-50', 'white'),
    gravando: v('--dm-danificado-forte', 'red'),
    falando: v('--dm-acao', 'gold'),
    etiqueta: 'rgba(0, 0, 0, 0.6)',
  }
}

const iniciais = (nome: string) =>
  nome
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join('') || '?'

export function criarCompositor(sala: Room, eu: string): Compositor {
  const canvas = document.createElement('canvas')
  canvas.width = VIDEO_LARGURA
  canvas.height = VIDEO_ALTURA
  const g = canvas.getContext('2d', { alpha: false })!
  const c = cores()
  const videos = new Map<string, HTMLVideoElement>()

  const elemento = (t: MediaStreamTrack) => {
    let v = videos.get(t.id)
    if (!v) {
      v = document.createElement('video')
      v.muted = true
      v.playsInline = true
      v.srcObject = new MediaStream([t])
      void v.play().catch(() => undefined)
      videos.set(t.id, v)
    }
    return v
  }

  const itens = (): Item[] => {
    const lista: Item[] = []
    const pessoas: Participant[] = [sala.localParticipant, ...sala.remoteParticipants.values()]
    for (const p of pessoas) {
      const nome = p.identity === eu ? `${p.name || 'Você'}` : p.name || 'Alguém'
      const cam = p.getTrackPublication(Track.Source.Camera)
      const tela = p.getTrackPublication(Track.Source.ScreenShare)
      const faixaCam = cam && !cam.isMuted ? (cam.track?.mediaStreamTrack ?? null) : null
      const faixaTela = tela && !tela.isMuted ? (tela.track?.mediaStreamTrack ?? null) : null
      if (faixaTela)
        lista.push({
          chave: `${p.identity}:tela`,
          pessoa: p,
          nome: `Tela de ${nome}`,
          faixa: faixaTela,
          tela: true,
        })
      lista.push({ chave: `${p.identity}:cam`, pessoa: p, nome, faixa: faixaCam, tela: false })
    }
    return lista
  }

  const escolherDestaque = (l: Item[]): Item | undefined =>
    l.find((i) => i.tela) ??
    l.find((i) => i.faixa && i.pessoa.isSpeaking) ??
    l.find((i) => i.faixa && i.pessoa.identity !== eu) ??
    l.find((i) => i.faixa) ??
    l.find((i) => i.pessoa.identity !== eu) ??
    l[0]

  const etiqueta = (texto: string, x: number, y: number, tamanho: number) => {
    g.font = `600 ${tamanho}px Inter, system-ui, sans-serif`
    const w = Math.min(g.measureText(texto).width, VIDEO_LARGURA - x - 16)
    g.fillStyle = c.etiqueta
    g.fillRect(x, y - tamanho - 6, w + 16, tamanho + 12)
    g.fillStyle = c.texto
    g.fillText(texto, x + 8, y, w)
  }

  const quadro = (a: Area, i: Item, grande: boolean) => {
    g.fillStyle = c.quadro
    g.fillRect(a.x, a.y, a.w, a.h)
    const v = i.faixa && i.faixa.readyState === 'live' ? elemento(i.faixa) : null
    if (v && v.readyState >= 2 && v.videoWidth > 0) {
      const vw = v.videoWidth
      const vh = v.videoHeight
      // tela compartilhada inteira (sem cortar); câmera preenche o quadro
      const escala = i.tela ? Math.min(a.w / vw, a.h / vh) : Math.max(a.w / vw, a.h / vh)
      const dw = vw * escala
      const dh = vh * escala
      g.save()
      g.beginPath()
      g.rect(a.x, a.y, a.w, a.h)
      g.clip()
      g.drawImage(v, a.x + (a.w - dw) / 2, a.y + (a.h - dh) / 2, dw, dh)
      g.restore()
    } else {
      const r = Math.min(a.w, a.h) * (grande ? 0.18 : 0.28)
      g.fillStyle = c.avatar
      g.beginPath()
      g.arc(a.x + a.w / 2, a.y + a.h / 2, r, 0, Math.PI * 2)
      g.fill()
      g.fillStyle = c.texto
      g.font = `600 ${Math.round(r * 0.8)}px Poppins, system-ui, sans-serif`
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.fillText(iniciais(i.pessoa.name || '?'), a.x + a.w / 2, a.y + a.h / 2)
      g.textAlign = 'start'
      g.textBaseline = 'alphabetic'
    }
    if (i.pessoa.isSpeaking && !i.tela) {
      g.strokeStyle = c.falando
      g.lineWidth = grande ? 6 : 4
      g.strokeRect(a.x + 2, a.y + 2, a.w - 4, a.h - 4)
    }
    etiqueta(i.nome, a.x + 8, a.y + a.h - 10, grande ? 22 : 15)
  }

  const desenhar = () => {
    g.fillStyle = c.fundo
    g.fillRect(0, 0, VIDEO_LARGURA, VIDEO_ALTURA)
    const l = itens()
    const destaque = escolherDestaque(l)
    const outros = l.filter((i) => i !== destaque)
    const comFaixa = outros.length > 0
    const principal: Area = comFaixa
      ? { x: 0, y: 0, w: VIDEO_LARGURA, h: VIDEO_ALTURA - FAIXA_MINIATURAS - MARGEM * 2 }
      : { x: 0, y: 0, w: VIDEO_LARGURA, h: VIDEO_ALTURA }
    if (destaque) quadro(principal, destaque, true)
    if (comFaixa) {
      const mostrar = outros.slice(0, MINIATURAS_MAX)
      const w = Math.round((FAIXA_MINIATURAS * 16) / 9)
      const total = mostrar.length * w + (mostrar.length - 1) * MARGEM
      let x = Math.round((VIDEO_LARGURA - total) / 2)
      const y = VIDEO_ALTURA - FAIXA_MINIATURAS - MARGEM
      for (const i of mostrar) {
        quadro({ x, y, w, h: FAIXA_MINIATURAS }, i, false)
        x += w + MARGEM
      }
      if (outros.length > MINIATURAS_MAX)
        etiqueta(`+${outros.length - MINIATURAS_MAX}`, x - w + 8, y + 30, 18)
    }
    // o selo e a hora (sempre no alto)
    g.font = '600 18px Inter, system-ui, sans-serif'
    const selo = 'Gravado na plataforma Domoby'
    const ws = g.measureText(selo).width
    g.fillStyle = c.etiqueta
    g.fillRect(12, 12, ws + 44, 34)
    g.fillStyle = c.gravando
    g.beginPath()
    g.arc(30, 29, 7, 0, Math.PI * 2)
    g.fill()
    g.fillStyle = c.texto
    g.fillText(selo, 44, 35)
    const hora = new Date().toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'medium' })
    const wh = g.measureText(hora).width
    g.fillStyle = c.etiqueta
    g.fillRect(VIDEO_LARGURA - wh - 36, 12, wh + 24, 34)
    g.fillStyle = c.texto
    g.fillText(hora, VIDEO_LARGURA - wh - 24, 35)
    // solta o <video> de quem saiu ou desligou a câmera
    const vivas = new Set(l.map((i) => i.faixa?.id).filter(Boolean))
    for (const [id, v] of videos) {
      if (vivas.has(id)) continue
      v.pause()
      v.srcObject = null
      videos.delete(id)
    }
  }

  desenhar()
  const fluxo = canvas.captureStream(VIDEO_QUADROS)
  const faixa = fluxo.getVideoTracks()[0]

  // o relógio dos quadros (Worker; sem Worker, o relógio comum)
  let worker: Worker | null = null
  let urlWorker: string | null = null
  let relogio: ReturnType<typeof setInterval> | null = null
  const intervalo = Math.round(1000 / VIDEO_QUADROS)
  try {
    urlWorker = URL.createObjectURL(
      new Blob(
        [
          'let r;onmessage=(e)=>{clearInterval(r);if(e.data>0)r=setInterval(()=>postMessage(0),e.data)}',
        ],
        {
          type: 'text/javascript',
        },
      ),
    )
    worker = new Worker(urlWorker)
    worker.onmessage = desenhar
    worker.postMessage(intervalo)
  } catch {
    if (urlWorker) URL.revokeObjectURL(urlWorker)
    urlWorker = null
    worker = null
    relogio = setInterval(desenhar, intervalo) // relógio da TELA (desenho), não busca dado
  }

  return {
    faixa,
    desenhar,
    soltar: () => {
      worker?.postMessage(0)
      worker?.terminate()
      if (urlWorker) URL.revokeObjectURL(urlWorker)
      if (relogio) clearInterval(relogio)
      for (const t of fluxo.getTracks()) t.stop()
      for (const v of videos.values()) {
        v.pause()
        v.srcObject = null
      }
      videos.clear()
      canvas.width = 0
      canvas.height = 0
    },
  }
}
