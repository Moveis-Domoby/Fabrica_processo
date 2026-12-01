import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { Smile, Sticker, X } from 'lucide-react'
import { cn } from '@/lib/cn'
import type { FigurinhaEscolhida } from '../figurinhas/AbaFigurinhas'
import { SeletorEmoji } from './SeletorEmoji'

// as figurinhas são outro pedaço: só baixam quando a pessoa toca na aba
const AbaFigurinhas = lazy(() => import('../figurinhas/AbaFigurinhas'))

/**
 * SESSAO-62 · o painel do emoji (pedaço próprio, carregado SÓ no clique do
 * 😊 ou do "+" das reações). Duas abas: Emojis e Figurinhas (a de figurinhas
 * só no compositor — reação é emoji).
 *
 * Compositor: o painel nasce em cima do campo de escrever (no celular, da
 * largura da tela), sem cobrir o que se escreve. Reação: no meio da tela, com
 * o fundo escurecido. Esc fecha; tocar fora fecha.
 */
function posicao(modo: 'compositor' | 'reacao', ancora: HTMLElement | null | undefined): CSSProperties | null {
  if (modo === 'reacao' || !ancora) return null
  const cel = window.innerWidth < 640
  const r = ancora.getBoundingClientRect()
  const largura = cel ? window.innerWidth : Math.min(372, window.innerWidth - 16)
  const altura = Math.max(240, Math.min(cel ? 340 : 420, r.top - 12))
  const esquerda = cel ? 0 : Math.min(Math.max(8, r.left), window.innerWidth - largura - 8)
  return { left: esquerda, bottom: window.innerHeight - r.top + 4, width: largura, height: altura }
}

export default function PainelEmoji({
  eu,
  modo,
  ancora,
  aoEscolherEmoji,
  aoEnviarFigurinha,
  aoFechar,
}: {
  eu: string
  modo: 'compositor' | 'reacao'
  /** O campo de escrever (o painel nasce em cima dele). */
  ancora?: HTMLElement | null
  aoEscolherEmoji: (emoji: string) => void
  aoEnviarFigurinha?: (f: FigurinhaEscolhida) => void
  aoFechar: () => void
}) {
  const painel = useRef<HTMLDivElement>(null)
  const [aba, setAba] = useState<'emojis' | 'figurinhas'>('emojis')
  const [celular, setCelular] = useState(() => window.innerWidth < 640)
  // onde o painel nasce: calculado ao abrir e de novo quando a tela muda de tamanho
  const [estilo, setEstilo] = useState<CSSProperties | null>(() => posicao(modo, ancora))

  const posicionar = useCallback(() => {
    setCelular(window.innerWidth < 640)
    setEstilo(posicao(modo, ancora))
  }, [ancora, modo])

  useEffect(() => {
    window.addEventListener('resize', posicionar)
    window.visualViewport?.addEventListener('resize', posicionar)
    function tecla(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault() // SESSAO-67 (auditoria): o balão do chat não fecha junto
        e.stopPropagation()
        aoFechar()
      }
    }
    function fora(e: PointerEvent) {
      const alvo = e.target as Element | null
      if (!alvo || painel.current?.contains(alvo)) return
      // a janela de importar (outra camada) e o próprio botão do emoji não fecham
      if (alvo.closest('[role="dialog"], [data-botao-emoji]')) return
      aoFechar()
    }
    document.addEventListener('keydown', tecla, true)
    document.addEventListener('pointerdown', fora, true)
    return () => {
      window.removeEventListener('resize', posicionar)
      window.visualViewport?.removeEventListener('resize', posicionar)
      document.removeEventListener('keydown', tecla, true)
      document.removeEventListener('pointerdown', fora, true)
    }
  }, [aoFechar, posicionar])

  const comFigurinhas = modo === 'compositor' && Boolean(aoEnviarFigurinha)
  const colunas = celular ? Math.max(7, Math.min(9, Math.floor((window.innerWidth - 16) / 44))) : 8

  const conteudo = (
    <div
      ref={painel}
      role="dialog"
      aria-label={modo === 'reacao' ? 'Escolher a reação' : 'Emojis e figurinhas'}
      data-painel-emoji
      className={cn(
        'fixed z-50 flex flex-col overflow-hidden border border-borda bg-superficie shadow-2xl',
        modo === 'reacao'
          ? 'inset-x-0 bottom-0 h-[min(70dvh,26rem)] rounded-t-dm-lg sm:inset-auto sm:top-1/2 sm:left-1/2 sm:h-[26rem] sm:w-[23.25rem] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-dm-lg'
          : celular
            ? 'rounded-t-dm-lg'
            : 'rounded-dm-lg',
      )}
      style={modo === 'compositor' ? (estilo ?? { visibility: 'hidden' }) : undefined}
    >
      <div className="flex items-center gap-1 border-b border-borda px-1.5 py-1">
        {comFigurinhas ? (
          <div role="tablist" aria-label="Emojis ou figurinhas" className="flex gap-1">
            {(
              [
                ['emojis', 'Emojis', <Smile key="e" aria-hidden className="size-4" />],
                ['figurinhas', 'Figurinhas', <Sticker key="f" aria-hidden className="size-4" />],
              ] as const
            ).map(([valor, rotulo, icone]) => (
              <button
                key={valor}
                type="button"
                role="tab"
                aria-selected={aba === valor}
                onClick={() => setAba(valor)}
                className={cn(
                  'inline-flex min-h-11 items-center gap-1.5 rounded-dm px-3 text-sm font-semibold',
                  aba === valor ? 'bg-superficie-sutil text-texto' : 'text-texto-suave hover:bg-superficie-sutil',
                )}
              >
                {icone}
                {rotulo}
              </button>
            ))}
          </div>
        ) : (
          <p className="px-2 text-sm font-semibold text-texto">Reagir com qualquer emoji</p>
        )}
        <button
          type="button"
          onClick={aoFechar}
          aria-label="Fechar"
          className="ml-auto inline-flex size-11 items-center justify-center rounded-dm text-texto-suave hover:bg-superficie-sutil"
        >
          <X aria-hidden className="size-5" />
        </button>
      </div>
      <div className="flex min-h-0 flex-1 flex-col" role={comFigurinhas ? 'tabpanel' : undefined}>
        {aba === 'emojis' ? (
          <SeletorEmoji eu={eu} aoEscolher={aoEscolherEmoji} colunas={colunas} focarBusca={!celular} />
        ) : (
          <Suspense fallback={<p className="p-6 text-center text-sm text-texto-fraco">Carregando as figurinhas…</p>}>
            <AbaFigurinhas eu={eu} aoEnviar={aoEnviarFigurinha!} colunas={celular ? 4 : 4} />
          </Suspense>
        )}
      </div>
    </div>
  )

  return createPortal(
    modo === 'reacao' ? (
      <>
        <div aria-hidden className="fixed inset-0 z-40 bg-grafite-950/40" />
        {conteudo}
      </>
    ) : (
      conteudo
    ),
    document.body,
  )
}
