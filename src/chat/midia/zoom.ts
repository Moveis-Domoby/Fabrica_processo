import { useCallback, useRef, useState } from 'react'
import type { PointerEvent as EventoPonteiro, WheelEvent } from 'react'

const MAXIMO = 5

/**
 * O tamanho dentro dos limites. O que a tela mostra como "100%" É 1: ampliar e
 * voltar o mesmo tanto dá 1,0000000000000002 (SESSAO-73, revisão r2), e a pinça
 * para em 100,3% — nos dois a pessoa já está vendo 100%.
 */
export const limitarZoom = (zoom: number) => (Math.round(zoom * 100) <= 100 ? 1 : Math.min(MAXIMO, zoom))

interface Vista {
  zoom: number
  x: number
  y: number
}
const INTEIRA: Vista = { zoom: 1, x: 0, y: 0 }
/**
 * O ÚNICO jeito de mudar o tamanho (SESSAO-73, revisão r1): chegou a 100% por
 * qualquer caminho, a imagem volta ao lugar — em 100% não dá para arrastá-la de volta.
 */
const comZoom = (v: Vista, pedido: number): Vista => {
  const zoom = limitarZoom(pedido)
  return zoom === 1 ? INTEIRA : { ...v, zoom }
}

/**
 * O zoom da imagem em tela cheia (nasceu no visualizador do chat, SESSAO-61;
 * ↪️ SESSAO-73: virou gancho para o visualizador dos anexos dos cards usar o
 * MESMO): roda do mouse, pinça, duplo toque, botões; com zoom, arrastar anda
 * pela imagem; sem zoom, deslizar para o lado passa (`aoPassar` −1 / +1).
 * `ligado` falso (vídeo): os gestos não fazem nada.
 */
export function useZoom(ligado: boolean, aoPassar: (passo: -1 | 1) => void) {
  const [vista, setVista] = useState(INTEIRA)
  const { zoom } = vista
  const ponteiros = useRef(new Map<number, { x: number; y: number }>())
  const inicioGesto = useRef<{ dist: number; zoom: number; x: number; y: number; dx: number; dy: number } | null>(null)
  /** Houve dois dedos neste gesto: até todos saírem, nada de passar de arquivo. */
  const foiPinca = useRef(false)

  const voltarAoTamanho = useCallback(() => setVista(INTEIRA), [])
  const aumentar = useCallback(() => setVista((v) => comZoom(v, v.zoom * 1.25)), [])
  const diminuir = useCallback(() => setVista((v) => comZoom(v, v.zoom / 1.25)), [])

  function aoRodar(e: WheelEvent<HTMLDivElement>) {
    if (!ligado) return
    const fator = e.deltaY < 0 ? 1.15 : 1 / 1.15
    setVista((v) => comZoom(v, v.zoom * fator))
  }
  function aoApertar(e: EventoPonteiro<HTMLDivElement>) {
    if (!ligado) return
    try { e.currentTarget.setPointerCapture?.(e.pointerId) } catch { /* ponteiro já solto */ }
    ponteiros.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    const pts = [...ponteiros.current.values()]
    const dist = pts.length >= 2 ? Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) : 0
    inicioGesto.current = { dist, zoom, x: e.clientX, y: e.clientY, dx: vista.x, dy: vista.y }
    if (pts.length >= 2) foiPinca.current = true
  }
  function aoMover(e: EventoPonteiro<HTMLDivElement>) {
    if (!ponteiros.current.has(e.pointerId) || !inicioGesto.current) return
    ponteiros.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    const pts = [...ponteiros.current.values()]
    const g = inicioGesto.current
    if (pts.length >= 2 && g.dist > 0) {
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y)
      setVista((v) => comZoom(v, g.zoom * (dist / g.dist)))
    } else if (zoom > 1) {
      const [x, y] = [g.dx + (e.clientX - g.x), g.dy + (e.clientY - g.y)]
      setVista((v) => ({ ...v, x, y }))
    }
  }
  function aoSoltar(e: EventoPonteiro<HTMLDivElement>) {
    const g = inicioGesto.current
    const eraUm = ponteiros.current.size === 1
    const pinca = foiPinca.current
    ponteiros.current.delete(e.pointerId)
    const [resta] = ponteiros.current.values()
    if (!resta) {
      inicioGesto.current = null
      foiPinca.current = false
    } else {
      // saiu um dedo da pinça: o que ficou arrasta a partir de onde ELE está (a imagem não pula)
      inicioGesto.current = { dist: 0, zoom, x: resta.x, y: resta.y, dx: vista.x, dy: vista.y }
    }
    // deslizar para o lado (sem zoom, um dedo só do começo ao fim) troca de foto
    if (g && eraUm && !pinca && zoom === 1) {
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
      onDoubleClick: () => setVista((v) => (v.zoom > 1 ? INTEIRA : { ...INTEIRA, zoom: 2.5 })),
      style: { touchAction: 'none' as const },
    },
    estiloDaImagem: { transform: `translate(${vista.x}px, ${vista.y}px) scale(${zoom})` },
  }
}
