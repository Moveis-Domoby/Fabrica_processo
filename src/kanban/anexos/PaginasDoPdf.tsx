import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { TouchEvent as EventoToque } from 'react'
import { Loader2 } from 'lucide-react'
import { abrirPdf, desenharPagina, miniaturaDoPdf } from './pdf'
import type { Pdf } from './pdf'
import { porMiniaturaDepois } from './miniatura'
import type { AnexoDoCard } from '../janela/api'
import { ControlesDeZoom, NaoAbriu } from './controles'

const ZOOM_MAXIMO = 5
const limitar = (z: number) => Math.max(1, Math.min(ZOOM_MAXIMO, z))
/** Com zoom 1 a página ocupa a largura da tela — até esta (no monitor largo, uma folha de bom tamanho). */
const LARGURA_MAXIMA = 900

/**
 * O PDF desenhado dentro da plataforma (SESSAO-73 — o tablet Android não mostra
 * PDF na página): as páginas rolando, só as que estão perto da tela desenhadas;
 * zoom pelos botões, pela pinça, por Ctrl + roda e por + e −; "página 3 de 12".
 * Sem zoom, deslizar para o lado passa de anexo.
 */
export default function PaginasDoPdf({
  url,
  anexo,
  aoPassar,
  aoGanharMiniatura,
  aoTentarDeNovo,
}: {
  url: string
  anexo: AnexoDoCard
  aoPassar: (passo: -1 | 1) => void
  /** O PDF antigo acabou de ganhar a miniatura (quem mostra a capa relê). */
  aoGanharMiniatura: () => void
  aoTentarDeNovo: () => void
}) {
  const [pdf, setPdf] = useState<Pdf | null>(null)
  const [proporcao, setProporcao] = useState(1.414)
  const [falhou, setFalhou] = useState(false)
  const [zoom, setZoom] = useState(1)
  const [pagina, setPagina] = useState(1)
  const [larguraDoPalco, setLarguraDoPalco] = useState(0)
  const palco = useRef<HTMLDivElement>(null)

  // ---- abrir (e largar tudo ao sair) ---------------------------------------
  const aoGanhar = useRef(aoGanharMiniatura)
  useEffect(() => {
    aoGanhar.current = aoGanharMiniatura
  })
  // só o PDF que não tem (nulo); indefinido = banco de antes, não mexe
  const semMiniatura = anexo.miniatura === null && anexo.removido_em === null
  const { id, caminho } = anexo
  useEffect(() => {
    let vivo = true
    const abrindo = abrirPdf({ url })
    void (async () => {
      try {
        const aberto = await abrindo.promise
        const p1 = (await aberto.getPage(1)).getViewport({ scale: 1 })
        if (!vivo) return
        setProporcao(p1.height / p1.width)
        setPdf(aberto)
        if (!semMiniatura) return
        // a página 1 já está na mão: vira a miniatura (a capa deixa de ser o quadro de PDF)
        const m = await miniaturaDoPdf(aberto).catch(() => null)
        if (m && (await porMiniaturaDepois({ id, caminho }, m)) && vivo) aoGanhar.current()
      } catch {
        if (vivo) setFalhou(true)
      }
    })()
    return () => {
      vivo = false
      void abrindo.destroy()
    }
    // a miniatura que acabou de chegar não reabre o PDF
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url, id, caminho])

  useLayoutEffect(() => {
    const el = palco.current
    if (!el) return
    const medir = () => setLarguraDoPalco(el.clientWidth)
    medir()
    const olho = new ResizeObserver(medir)
    olho.observe(el)
    return () => olho.disconnect()
  }, [])

  // ---- zoom: o meio da tela continua no meio --------------------------------
  const zoomAntes = useRef(1)
  useLayoutEffect(() => {
    const el = palco.current
    const razao = zoom / zoomAntes.current
    zoomAntes.current = zoom
    if (!el || razao === 1) return
    el.scrollTop = (el.scrollTop + el.clientHeight / 2) * razao - el.clientHeight / 2
    el.scrollLeft = (el.scrollLeft + el.clientWidth / 2) * razao - el.clientWidth / 2
  }, [zoom])

  useEffect(() => {
    const el = palco.current
    if (!el) return
    const aoRodar = (e: WheelEvent) => {
      if (!e.ctrlKey) return // sem Ctrl, a roda rola as páginas
      e.preventDefault()
      setZoom((z) => limitar(z * (e.deltaY < 0 ? 1.15 : 1 / 1.15)))
    }
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === '+' || e.key === '=') setZoom((z) => limitar(z * 1.25))
      else if (e.key === '-') setZoom((z) => limitar(z / 1.25))
      else if (e.key === 'PageDown') el.scrollBy({ top: el.clientHeight * 0.9 })
      else if (e.key === 'PageUp') el.scrollBy({ top: -el.clientHeight * 0.9 })
      else if (e.key === 'ArrowDown') el.scrollBy({ top: 80 })
      else if (e.key === 'ArrowUp') el.scrollBy({ top: -80 })
      else return
      e.preventDefault()
    }
    el.addEventListener('wheel', aoRodar, { passive: false })
    document.addEventListener('keydown', aoTeclar)
    return () => {
      el.removeEventListener('wheel', aoRodar)
      document.removeEventListener('keydown', aoTeclar)
    }
  }, [])

  // ---- o dedo: pinça dá zoom; deslizar para o lado (sem zoom) passa -----------
  const gesto = useRef<{ x: number; y: number; dist: number; zoom: number } | null>(null)
  const distancia = (e: EventoToque) =>
    Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY)
  function aoTocar(e: EventoToque) {
    gesto.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
      dist: e.touches.length === 2 ? distancia(e) : 0,
      zoom,
    }
  }
  function aoMoverDedo(e: EventoToque) {
    const g = gesto.current
    if (g && g.dist > 0 && e.touches.length === 2) setZoom(limitar(g.zoom * (distancia(e) / g.dist)))
  }
  function aoTirarDedo(e: EventoToque) {
    const g = gesto.current
    if (e.touches.length > 0) return
    gesto.current = null
    if (!g || g.dist > 0 || zoom > 1) return
    const dx = e.changedTouches[0].clientX - g.x
    if (Math.abs(dx) > 60 && Math.abs(e.changedTouches[0].clientY - g.y) < 60) aoPassar(dx > 0 ? -1 : 1)
  }

  function aoRolar() {
    const el = palco.current
    if (!el) return
    const linha = el.getBoundingClientRect().top + el.clientHeight / 3
    let atual = 1
    for (const p of el.querySelectorAll<HTMLElement>('[data-pagina]')) {
      if (p.getBoundingClientRect().top > linha) break
      atual = Number(p.dataset.pagina)
    }
    setPagina(atual)
  }

  const largura = Math.floor(Math.min(LARGURA_MAXIMA, Math.max(0, larguraDoPalco - 16)) * zoom)
  return (
    <>
      <div
        ref={palco}
        role="document"
        aria-label={anexo.nome_arquivo}
        className="size-full overflow-auto overscroll-contain"
        style={{ touchAction: 'pan-x pan-y' }}
        onScroll={aoRolar}
        onTouchStart={aoTocar}
        onTouchMove={aoMoverDedo}
        onTouchEnd={aoTirarDedo}
      >
        {pdf && largura > 0 && (
          <div className="mx-auto flex w-fit flex-col gap-2 p-2 pb-20">
            {Array.from({ length: pdf.numPages }, (_, i) => (
              <Pagina key={i} pdf={pdf} numero={i + 1} largura={largura} proporcaoPadrao={proporcao} palco={palco} />
            ))}
          </div>
        )}
      </div>
      {!pdf && !falhou && <Loader2 aria-label="Abrindo o PDF" className="absolute size-8 animate-spin" />}
      {falhou && <NaoAbriu texto="Não deu para abrir este PDF" aoTentarDeNovo={aoTentarDeNovo} />}
      {pdf && (
        <ControlesDeZoom
          zoom={zoom}
          aoDiminuir={() => setZoom((z) => limitar(z / 1.25))}
          aoAumentar={() => setZoom((z) => limitar(z * 1.25))}
        >
          <span aria-live="polite" className="px-2 text-sm whitespace-nowrap tabular-nums">
            página {pagina} de {pdf.numPages}
          </span>
        </ControlesDeZoom>
      )}
    </>
  )
}

/** Uma página: o lugar dela já nasce reservado; desenha perto da tela e larga o desenho longe dela. */
function Pagina({
  pdf,
  numero,
  largura,
  proporcaoPadrao,
  palco,
}: {
  pdf: Pdf
  numero: number
  largura: number
  proporcaoPadrao: number
  palco: React.RefObject<HTMLDivElement | null>
}) {
  const caixa = useRef<HTMLDivElement>(null)
  const [perto, setPerto] = useState(false)
  const [proporcao, setProporcao] = useState(proporcaoPadrao)

  useEffect(() => {
    if (!caixa.current) return
    const olho = new IntersectionObserver(([e]) => setPerto(e.isIntersecting), {
      root: palco.current,
      rootMargin: '600px 0px',
    })
    olho.observe(caixa.current)
    return () => olho.disconnect()
  }, [palco])

  useEffect(() => {
    const el = caixa.current
    if (!el) return
    if (!perto) {
      for (const c of el.querySelectorAll('canvas')) c.width = c.height = 0 // devolve a memória
      el.replaceChildren()
      return
    }
    let vivo = true
    let cancelar: (() => void) | undefined
    // na pinça o zoom muda a cada instante: o desenho de antes estica até parar
    const espera = setTimeout(
      () => {
        void (async () => {
          const pagina = await pdf.getPage(numero)
          if (!vivo) return
          const natural = pagina.getViewport({ scale: 1 })
          setProporcao(natural.height / natural.width)
          const d = desenharPagina(pagina, largura * Math.min(window.devicePixelRatio || 1, 2))
          cancelar = d.cancelar
          await d.pronto
          if (!vivo) return
          d.canvas.className = 'block size-full'
          d.canvas.setAttribute('aria-hidden', 'true')
          el.replaceChildren(d.canvas)
        })().catch(() => undefined) // cancelado (passou adiante) ou o PDF fechou
      },
      el.childElementCount > 0 ? 200 : 0,
    )
    return () => {
      vivo = false
      clearTimeout(espera)
      cancelar?.()
    }
  }, [perto, pdf, numero, largura])

  return (
    <div
      ref={caixa}
      data-pagina={numero}
      role="img"
      aria-label={`Página ${numero}`}
      className="shrink-0 bg-white"
      style={{ width: largura, height: Math.round(largura * proporcao) }}
    />
  )
}
