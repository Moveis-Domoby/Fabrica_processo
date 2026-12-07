import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Eraser, Focus, Maximize2, Minimize2, Minus, PenLine, Plus, ScanSearch, Spline } from 'lucide-react'
import type { VideoTrack } from 'livekit-client'
import { cn } from '@/lib/cn'
import { CamadaRabiscos } from './CamadaRabiscos'
import { CORES_RABISCO, corDaPessoa, corDoRabisco } from './protocolo'
import type { RecursosVivos } from './useRecursos'

/**
 * SESSAO-72 — a TELA COMPARTILHADA em destaque (o dono, 04/12: "quem está
 * assistindo tem de rolar para ver o resto da tela").
 *
 *  · Padrão "Ajustar": a tela inteira cabe na área, sem rolagem (o retângulo
 *    do vídeo é calculado da área e da proporção do vídeo — o mesmo que
 *    `object-fit: contain`, mas com a caixa do tamanho certo, para os rabiscos
 *    caírem no lugar).
 *  · Zoom: 100% (o tamanho real da tela de quem apresenta), + e −; aí sim a
 *    área rola. "Ajustar" volta.
 *  · Tela cheia: o botão ou dois cliques na tela.
 *  · Rabiscos: quando quem apresenta libera, aparece a caneta (com as cores).
 */
const PASSOS = [0.5, 0.75, 1, 1.25, 1.5, 2]

export function PalcoTela({
  faixa,
  de,
  nome,
  souEu,
  recursos,
  eu,
  fixado,
  aoFixar,
  aoVoltar,
}: {
  faixa: VideoTrack
  /** A identidade de quem apresenta. */
  de: string
  nome: string
  souEu: boolean
  recursos: RecursosVivos
  eu: string
  fixado: boolean
  aoFixar: () => void
  /** Só para quem apresenta: voltar ao quadradinho. */
  aoVoltar?: () => void
}) {
  const area = useRef<HTMLDivElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const [tam, setTam] = useState({ w: 0, h: 0 })
  const [nativo, setNativo] = useState({ w: 16, h: 9 })
  const [zoom, setZoom] = useState<'ajustar' | number>('ajustar')
  const [cheia, setCheia] = useState(false)
  const [canetaPedida, setCaneta] = useState(false)
  const [cor, setCor] = useState(() => corDaPessoa(eu))
  const liberado = recursos.liberados.has(de)
  const podeRabiscar = liberado

  useEffect(() => {
    const el = video.current
    if (!el) return
    faixa.attach(el)
    const medir = () => {
      if (el.videoWidth > 0) setNativo({ w: el.videoWidth, h: el.videoHeight })
    }
    el.addEventListener('loadedmetadata', medir)
    el.addEventListener('resize', medir)
    medir()
    return () => {
      el.removeEventListener('loadedmetadata', medir)
      el.removeEventListener('resize', medir)
      faixa.detach(el)
    }
  }, [faixa])

  useLayoutEffect(() => {
    const el = area.current
    if (!el) return
    const medir = () => setTam({ w: el.clientWidth, h: el.clientHeight })
    medir()
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(medir) : null
    ro?.observe(el)
    return () => ro?.disconnect()
  }, [])

  useEffect(() => {
    const aoMudar = () => setCheia(document.fullscreenElement === area.current?.parentElement)
    document.addEventListener('fullscreenchange', aoMudar)
    return () => document.removeEventListener('fullscreenchange', aoMudar)
  }, [])
  // a caneta desliga sozinha quando quem apresenta fecha os rabiscos
  const caneta = canetaPedida && podeRabiscar

  const ajustado = zoom === 'ajustar'
  const escalaAjuste = tam.w > 0 && tam.h > 0 ? Math.min(tam.w / nativo.w, tam.h / nativo.h) : 0
  const escala = ajustado ? escalaAjuste : zoom
  const caixa = { width: Math.max(1, Math.floor(nativo.w * escala)), height: Math.max(1, Math.floor(nativo.h * escala)) }
  const percentual = Math.round(escala * 100)

  const mudarZoom = (sentido: 1 | -1) => {
    const atual = escala || 1
    const prox = sentido > 0 ? PASSOS.find((p) => p > atual + 0.01) : [...PASSOS].reverse().find((p) => p < atual - 0.01)
    setZoom(prox ?? (sentido > 0 ? PASSOS[PASSOS.length - 1] : PASSOS[0]))
  }
  const alternarCheia = () => {
    const alvo = area.current?.parentElement
    if (!alvo) return
    if (document.fullscreenElement) void document.exitFullscreen?.().catch(() => undefined)
    else void alvo.requestFullscreen?.().catch(() => undefined)
  }

  const botao =
    'toque-seguro inline-flex h-9 min-w-9 items-center justify-center gap-1 rounded-dm px-2 text-xs font-semibold text-white hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-white'

  return (
    <div className="relative flex h-full min-h-0 w-full flex-col overflow-hidden rounded-dm bg-black" data-palco-tela={de}>
      <div
        ref={area}
        className={cn('relative min-h-0 flex-1', ajustado ? 'flex items-center justify-center overflow-hidden' : 'overflow-auto')}
        onDoubleClick={caneta ? undefined : alternarCheia}
        data-zoom={ajustado ? 'ajustar' : String(zoom)}
      >
        <div className={cn('relative shrink-0', !ajustado && 'm-auto')} style={caixa}>
          <video ref={video} muted playsInline autoPlay className="block h-full w-full object-fill" />
          <CamadaRabiscos quadro={recursos.quadro} de={de} desenhando={caneta} cor={cor} aoDesenhar={recursos.desenhar} />
        </div>
      </div>

      {/* a barra do palco: quem apresenta, o zoom, a tela cheia, fixar e a caneta.
          Revisão r1: tem o espaço DELA, acima da imagem — por cima, cobria os menus e
          as abas de quem apresenta (e não dava para rabiscar ali) */}
      <div
        data-barra-palco
        className="order-first flex shrink-0 flex-wrap items-center gap-1 bg-grafite-900 p-1.5 text-white [@media(max-height:500px)]:p-0.5"
      >
        <span className="mr-auto truncate px-1 text-xs font-semibold">
          {souEu ? 'A sua tela' : `Tela de ${nome}`}
        </span>
        {aoVoltar && (
          <button type="button" className={cn(botao, 'bg-white/20')} onClick={aoVoltar}>
            Voltar para a chamada
          </button>
        )}
        {podeRabiscar && (
          <>
            <button
              type="button"
              className={cn(botao, caneta && 'bg-acao text-acao-texto hover:bg-acao-hover')}
              aria-pressed={caneta}
              onClick={() => setCaneta((v) => !v)}
              title="Rabiscar por cima da tela (some sozinho em 6 segundos)"
            >
              <PenLine aria-hidden className="size-4" />
              <span className="hidden sm:inline [@media(max-height:500px)]:hidden">Rabiscar</span>
            </button>
            {caneta && (
              <span role="radiogroup" aria-label="Cor do rabisco" className="flex items-center gap-0.5">
                {CORES_RABISCO.map((c, i) => (
                  <button
                    key={c.nome}
                    type="button"
                    role="radio"
                    aria-checked={cor === i}
                    aria-label={`Cor ${c.nome}`}
                    onClick={() => setCor(i)}
                    className={cn('toque-seguro size-6 rounded-full border-2', cor === i ? 'border-white' : 'border-transparent')}
                    style={{ background: corDoRabisco(i) }}
                  />
                ))}
              </span>
            )}
          </>
        )}
        {souEu && (
          <button
            type="button"
            className={cn(botao, liberado && 'bg-white/20')}
            aria-pressed={liberado}
            onClick={() => recursos.liberarRabiscos(!liberado)}
            title="Permitir que todos rabisquem por cima da sua tela (só dentro da chamada: não aparece na sua área de trabalho)"
          >
            <Spline aria-hidden className="size-4" />
            <span className="hidden sm:inline [@media(max-height:500px)]:hidden">{liberado ? 'Rabiscos liberados' : 'Permitir rabiscos'}</span>
          </button>
        )}
        {souEu && liberado && (
          <button type="button" className={botao} onClick={recursos.limparRabiscos} title="Apagar todos os rabiscos">
            <Eraser aria-hidden className="size-4" />
            <span className="hidden sm:inline [@media(max-height:500px)]:hidden">Limpar</span>
          </button>
        )}
        <span className="flex items-center rounded-dm bg-black/40" role="group" aria-label="Zoom da tela">
          <button type="button" className={cn(botao, ajustado && 'bg-white/20')} aria-pressed={ajustado} onClick={() => setZoom('ajustar')} title="Ajustar: a tela inteira, sem rolar">
            <ScanSearch aria-hidden className="size-4" />
            <span className="hidden sm:inline [@media(max-height:500px)]:hidden">Ajustar</span>
          </button>
          <button type="button" className={botao} onClick={() => mudarZoom(-1)} aria-label="Diminuir o zoom">
            <Minus aria-hidden className="size-4" />
          </button>
          <button type="button" className={cn(botao, 'tabular-nums')} onClick={() => setZoom(1)} title="100%: o tamanho real da tela" aria-label={`Zoom ${percentual}% — toque para 100%`}>
            {percentual}%
          </button>
          <button type="button" className={botao} onClick={() => mudarZoom(1)} aria-label="Aumentar o zoom">
            <Plus aria-hidden className="size-4" />
          </button>
        </span>
        {!souEu && (
          <button type="button" className={cn(botao, fixado && 'bg-white/20')} onClick={aoFixar} aria-pressed={fixado} aria-label={fixado ? 'Desafixar a tela' : 'Fixar a tela em destaque'}>
            <Focus aria-hidden className="size-4" />
          </button>
        )}
        <button type="button" className={botao} onClick={alternarCheia} aria-label={cheia ? 'Sair da tela cheia' : 'Tela cheia'} title="Tela cheia (ou dois cliques na tela)">
          {cheia ? <Minimize2 aria-hidden className="size-4" /> : <Maximize2 aria-hidden className="size-4" />}
        </button>
      </div>
    </div>
  )
}
