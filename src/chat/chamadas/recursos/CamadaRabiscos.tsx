import { useEffect, useRef } from 'react'
import type { PointerEvent as EventoPonteiro } from 'react'
import { cn } from '@/lib/cn'
import { arredondar, corDoRabisco } from './protocolo'
import { useVersaoDoQuadro } from './useRecursos'
import type { QuadroRabiscos } from './useRecursos'

/**
 * SESSAO-72 — a camada dos rabiscos POR CIMA do vídeo da tela compartilhada.
 * Ela ocupa EXATAMENTE o retângulo do quadro do vídeo (quem a monta cuida de
 * que a caixa tenha a proporção do vídeo), então as coordenadas são 0–1 em
 * relação ao quadro: o traço cai no mesmo lugar em qualquer tamanho de tela.
 * Redesenha só quando chega traço ou enquanto algum está sumindo (relógio da
 * TELA — requestAnimationFrame —, nunca busca dado).
 */
export function CamadaRabiscos({
  quadro,
  de,
  desenhando,
  cor,
  aoDesenhar,
}: {
  quadro: QuadroRabiscos
  /** De quem é a tela (a identidade de quem apresenta). */
  de: string
  /** Liga a caneta (o ponteiro desenha em vez de passar para baixo). */
  desenhando: boolean
  cor: number
  aoDesenhar: (de: string, id: string, c: number, pontos: number[], fim?: boolean) => void
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const versao = useVersaoDoQuadro(quadro)
  const traco = useRef<{ id: string; ultimo: [number, number] | null } | null>(null)

  // o tamanho do canvas acompanha a caixa (nítido em tela de alta densidade)
  useEffect(() => {
    const c = canvas.current
    if (!c) return
    const ajustar = () => {
      const r = c.getBoundingClientRect()
      const d = Math.min(2, window.devicePixelRatio || 1)
      const w = Math.max(1, Math.round(r.width * d))
      const h = Math.max(1, Math.round(r.height * d))
      if (c.width !== w || c.height !== h) {
        c.width = w
        c.height = h
        desenharTudo()
      }
    }
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(ajustar) : null
    ro?.observe(c)
    ajustar()
    return () => ro?.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- desenharTudo lê o quadro na hora
  }, [])

  function desenharTudo(): boolean {
    const c = canvas.current
    const g = c?.getContext('2d')
    if (!c || !g) return false
    g.clearRect(0, 0, c.width, c.height)
    const vivos = quadro.vivos(de)
    const espessura = Math.max(3, Math.round(c.width / 320))
    g.lineCap = 'round'
    g.lineJoin = 'round'
    for (const t of vivos) {
      if (t.p.length < 2) continue
      g.globalAlpha = quadro.opacidade(t)
      g.strokeStyle = corDoRabisco(t.c)
      g.lineWidth = espessura
      g.beginPath()
      g.moveTo(t.p[0] * c.width, t.p[1] * c.height)
      if (t.p.length === 2) g.lineTo(t.p[0] * c.width + 0.1, t.p[1] * c.height + 0.1)
      for (let i = 2; i < t.p.length; i += 2) g.lineTo(t.p[i] * c.width, t.p[i + 1] * c.height)
      g.stroke()
    }
    g.globalAlpha = 1
    return vivos.length > 0
  }

  // chegou traço: desenha; enquanto houver traço vivo, um quadro por vez até sumir
  useEffect(() => {
    let quadroAnimacao = 0
    const passo = () => {
      if (desenharTudo()) quadroAnimacao = requestAnimationFrame(passo)
    }
    passo()
    return () => cancelAnimationFrame(quadroAnimacao)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a versão do quadro é o gatilho
  }, [versao, de])

  const ponto = (e: EventoPonteiro<HTMLCanvasElement>): [number, number] => {
    const r = e.currentTarget.getBoundingClientRect()
    return [arredondar((e.clientX - r.left) / r.width), arredondar((e.clientY - r.top) / r.height)]
  }
  const comecar = (e: EventoPonteiro<HTMLCanvasElement>) => {
    if (!desenhando || e.button > 0) return
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    const id = Math.random().toString(36).slice(2, 10)
    const p = ponto(e)
    traco.current = { id, ultimo: p }
    aoDesenhar(de, id, cor, p)
  }
  const mover = (e: EventoPonteiro<HTMLCanvasElement>) => {
    const t = traco.current
    if (!t) return
    const p = ponto(e)
    // ponto quase no mesmo lugar não vale um recado
    if (t.ultimo && Math.abs(p[0] - t.ultimo[0]) + Math.abs(p[1] - t.ultimo[1]) < 0.002) return
    t.ultimo = p
    aoDesenhar(de, t.id, cor, p)
  }
  const soltar = () => {
    const t = traco.current
    if (!t) return
    traco.current = null
    aoDesenhar(de, t.id, cor, [], true)
  }

  return (
    <canvas
      ref={canvas}
      aria-hidden
      data-rabiscos={de}
      onPointerDown={comecar}
      onPointerMove={mover}
      onPointerUp={soltar}
      onPointerCancel={soltar}
      className={cn('absolute inset-0 h-full w-full', desenhando ? 'cursor-crosshair touch-none' : 'pointer-events-none')}
    />
  )
}
