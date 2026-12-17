import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { cn } from '@/lib/cn'

/**
 * O menu de ações do chat (SESSAO-60) — o da mensagem e o da conversa.
 * No computador: uma caixinha perto de onde se clicou (⋮ ou botão direito).
 * No celular (< 640 px): sobe de baixo, com alvos de 48 px (segurar o dedo
 * abre). Esc fecha, clicar fora fecha, as setas andam entre os itens e o foco
 * volta para quem abriu. Nada de biblioteca: é pequeno e é o mesmo nos dois.
 */
export interface ItemMenu {
  rotulo: string
  icone: ReactNode
  aoEscolher: () => void
  perigo?: boolean
  /**
   * SESSAO-70: o ícone num círculo colorido (o clipe, como no WhatsApp) —
   * classes de fundo e texto dos tokens (ex.: bg-etiqueta-azul-fundo text-etiqueta-azul-texto).
   */
  cor?: string
}

export function MenuDeAcoes({
  aberto,
  ancora,
  rotulo,
  itens,
  topo,
  aoFechar,
}: {
  aberto: boolean
  /** Onde o menu nasce (o ponto do clique ou o retângulo do botão). */
  ancora: { x: number; y: number } | null
  rotulo: string
  itens: ItemMenu[]
  /** Algo antes dos itens (a barra das reações rápidas). */
  topo?: ReactNode
  aoFechar: () => void
}) {
  const caixa = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null)
  const [celular, setCelular] = useState(() => window.innerWidth < 640)

  useLayoutEffect(() => {
    if (!aberto || !ancora || !caixa.current) return
    const estreito = window.innerWidth < 640
    setCelular(estreito)
    if (estreito) return
    const r = caixa.current.getBoundingClientRect()
    const left = Math.min(Math.max(8, ancora.x), window.innerWidth - r.width - 8)
    const top = ancora.y + r.height + 8 > window.innerHeight ? Math.max(8, ancora.y - r.height) : ancora.y
    setPos({ left, top })
  }, [aberto, ancora])

  useEffect(() => {
    if (!aberto) return
    const antes = document.activeElement as HTMLElement | null
    const primeiro = caixa.current?.querySelector<HTMLElement>('[role="menuitem"], button')
    primeiro?.focus()
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        aoFechar()
        return
      }
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
      const botoes = [...(caixa.current?.querySelectorAll<HTMLElement>('button') ?? [])]
      if (botoes.length === 0) return
      e.preventDefault()
      const i = botoes.indexOf(document.activeElement as HTMLElement)
      const prox = e.key === 'ArrowDown' ? (i + 1) % botoes.length : (i - 1 + botoes.length) % botoes.length
      botoes[prox].focus()
    }
    const aoTocarFora = (e: PointerEvent) => {
      if (caixa.current && !caixa.current.contains(e.target as Node)) aoFechar()
    }
    window.addEventListener('keydown', aoTeclar)
    window.addEventListener('pointerdown', aoTocarFora, true)
    return () => {
      window.removeEventListener('keydown', aoTeclar)
      window.removeEventListener('pointerdown', aoTocarFora, true)
      antes?.focus?.()
    }
  }, [aberto, aoFechar])

  if (!aberto) return null

  return createPortal(
    <>
      {celular && <div aria-hidden className="fixed inset-0 z-[60] bg-black/30" />}
      <div
        ref={caixa}
        role="menu"
        aria-label={rotulo}
        style={celular ? undefined : { left: pos?.left ?? -9999, top: pos?.top ?? -9999 }}
        className={cn(
          'z-[61] flex flex-col overflow-hidden border border-borda bg-superficie shadow-2xl',
          celular
            ? 'fixed inset-x-0 bottom-0 max-h-[80dvh] overflow-y-auto rounded-t-dm-lg pb-[env(safe-area-inset-bottom)]'
            : 'fixed w-60 rounded-dm-lg py-1',
        )}
      >
        {topo}
        {itens.map((item) => (
          <button
            key={item.rotulo}
            type="button"
            role="menuitem"
            onClick={() => {
              aoFechar()
              item.aoEscolher()
            }}
            className={cn(
              'flex w-full items-center gap-3 px-4 text-left text-sm hover:bg-superficie-sutil focus-visible:bg-superficie-sutil',
              // SESSAO-70: 44 px no computador também (o alvo mínimo da casa)
              celular ? 'min-h-12' : 'min-h-11',
              item.perigo ? 'text-danificado-texto' : 'text-texto',
            )}
          >
            <span
              aria-hidden
              className={cn(
                'inline-flex shrink-0 items-center justify-center',
                item.cor ? cn('size-8 rounded-full [&>svg]:size-[18px]', item.cor) : 'size-5 [&>svg]:size-[18px]',
              )}
            >
              {item.icone}
            </span>
            {item.rotulo}
          </button>
        ))}
      </div>
    </>,
    document.body,
  )
}
