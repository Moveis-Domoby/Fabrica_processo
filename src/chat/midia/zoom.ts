import { useCallback, useRef, useState } from 'react'
import type { PointerEvent as EventoPonteiro, WheelEvent } from 'react'

const MAXIMO = 5

/**
 * O zoom da imagem em tela cheia (nasceu no visualizador do chat, SESSAO-61;
 * ↪️ SESSAO-73: virou gancho para o visualizador dos anexos dos cards usar o
 * MESMO): roda do mouse, pinça, duplo toque, botões; com zoom, arrastar anda
 * pela imagem; sem zoom, deslizar para o lado passa (`aoPassar` −1 / +1).
 * `ligado` falso (vídeo): os gestos não fazem nada.
 */
export function useZoom(ligado: boolean, aoPassar: (passo: -1 | 1) => void) {
  const [zoom, setZoom] = useState(1)
  const [desloca, setDesloca] = useState({ x: 0, y: 0 })
  const ponteiros = useRef(new Map<number, { x: number; y: number }>())
  const inicioGesto = useRef<{ dist: number; zoom: number; x: number; y: number; dx: number; dy: number } | null>(null)

  const voltarAoTamanho = useCallback(() => {
    setZoom(1)
    setDesloca({ x: 0, y: 0 })
  }, [])
  const aumentar = useCallback(() => setZoom((z) => Math.min(MAXIMO, z * 1.25)), [])
  const diminuir = useCallback(() => setZoom((z) => Math.max(1, z / 1.25)), [])

  function aoRodar(e: WheelEvent<HTMLDivElement>) {
    if (!ligado) return
    setZoom((z) => {
      const novo = Math.max(1, Math.min(MAXIMO, z * (e.deltaY < 0 ? 1.15 : 1 / 1.15)))
      if (novo === 1) setDesloca({ x: 0, y: 0 })
      return novo
    })
  }
  function aoApertar(e: EventoPonteiro<HTMLDivElement>) {
    if (!ligado) return
    try { e.currentTarget.setPointerCapture?.(e.pointerId) } catch { /* ponteiro já solto */ }
    ponteiros.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    const pts = [...ponteiros.current.values()]
    const dist = pts.length >= 2 ? Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) : 0
    inicioGesto.current = { dist, zoom, x: e.clientX, y: e.clientY, dx: desloca.x, dy: desloca.y }
  }
  function aoMover(e: EventoPonteiro<HTMLDivElement>) {
    if (!ponteiros.current.has(e.pointerId) || !inicioGesto.current) return
    ponteiros.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    const pts = [...ponteiros.current.values()]
    const g = inicioGesto.current
    if (pts.length >= 2 && g.dist > 0) {
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y)
      setZoom(Math.max(1, Math.min(MAXIMO, g.zoom * (dist / g.dist))))
    } else if (zoom > 1) {
      setDesloca({ x: g.dx + (e.clientX - g.x), y: g.dy + (e.clientY - g.y) })
    }
  }
  function aoSoltar(e: EventoPonteiro<HTMLDivElement>) {
    const g = inicioGesto.current
    const eraUm = ponteiros.current.size === 1
    ponteiros.current.delete(e.pointerId)
    if (ponteiros.current.size === 0) inicioGesto.current = null
    // deslizar para o lado (sem zoom) troca de foto
    if (g && eraUm && zoom === 1) {
      const dx = e.clientX - g.x
      if (Math.abs(dx) > 60 && Math.abs(e.clientY - g.y) < 80) aoPassar(dx > 0 ? -1 : 1)
    }
  }

  return {
    zoom,
    voltarAoTamanho,
    aumentar,
    diminuir,
    propsDoPalco: {
      onWheel: aoRodar,
      onPointerDown: aoApertar,
      onPointerMove: aoMover,
      onPointerUp: aoSoltar,
      onPointerCancel: aoSoltar,
      onDoubleClick: () => {
        setZoom((z) => (z > 1 ? 1 : 2.5))
        setDesloca({ x: 0, y: 0 })
      },
      style: { touchAction: 'none' as const },
    },
    estiloDaImagem: { transform: `translate(${desloca.x}px, ${desloca.y}px) scale(${zoom})` },
  }
}
