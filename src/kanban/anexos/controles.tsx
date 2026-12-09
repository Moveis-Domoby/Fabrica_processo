import type { ReactNode } from 'react'
import { RotateCw, ZoomIn, ZoomOut } from 'lucide-react'

export const BOTAO_ESCURO =
  'toque-seguro inline-flex size-11 shrink-0 items-center justify-center rounded-full text-white hover:bg-white/15 disabled:opacity-40'

/** A barrinha flutuante do visualizador: − · o tamanho · + (e, no PDF, a página). */
export function ControlesDeZoom({
  zoom,
  aoDiminuir,
  aoAumentar,
  children,
}: {
  zoom: number
  aoDiminuir: () => void
  aoAumentar: () => void
  children?: ReactNode
}) {
  return (
    <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center rounded-full bg-black/70 px-1 text-white">
      <button type="button" className={BOTAO_ESCURO} aria-label="Diminuir" disabled={zoom <= 1} onClick={aoDiminuir}>
        <ZoomOut aria-hidden className="size-5" />
      </button>
      <span className="w-12 text-center text-sm tabular-nums">{Math.round(zoom * 100)}%</span>
      <button type="button" className={BOTAO_ESCURO} aria-label="Aumentar" disabled={zoom >= 5} onClick={aoAumentar}>
        <ZoomIn aria-hidden className="size-5" />
      </button>
      {children}
    </div>
  )
}

export function NaoAbriu({ texto, aoTentarDeNovo }: { texto: string; aoTentarDeNovo: () => void }) {
  return (
    <div role="alert" className="absolute inset-x-4 top-1/2 flex -translate-y-1/2 flex-col items-center gap-3 text-center text-white">
      <p className="text-base font-medium">{texto}</p>
      <button
        type="button"
        onClick={aoTentarDeNovo}
        className="inline-flex min-h-toque-md items-center gap-2 rounded-dm border border-white/40 bg-white/10 px-4 text-sm font-medium hover:bg-white/20"
      >
        <RotateCw aria-hidden className="size-4" />
        Tentar de novo
      </button>
    </div>
  )
}
