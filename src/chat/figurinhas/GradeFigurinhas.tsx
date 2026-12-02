import { useRef } from 'react'
import type { ReactNode } from 'react'
import { useVirtualizer } from '@tanstack/react-virtual'
import { Star } from 'lucide-react'
import { cn } from '@/lib/cn'
import { ImagemFigurinha } from './ImagemFigurinha'
import type { Figurinha } from './api'

/**
 * SESSAO-62 · a grade de figurinhas VIRTUALIZADA (só as linhas à vista estão
 * na página — 500 figurinhas rolam leves no celular). Cada célula tem o
 * tamanho reservado (nada pula quando a imagem chega) e a imagem é
 * `loading="lazy"`.
 */
export function GradeFigurinhas({
  itens,
  colunas = 4,
  aoTocar,
  rotuloDoItem = () => 'Enviar a figurinha',
  extra,
  rodape,
  vazio,
  className,
}: {
  itens: Figurinha[]
  colunas?: number
  aoTocar: (f: Figurinha) => void
  rotuloDoItem?: (f: Figurinha) => string
  /** Um botão a mais sobre a célula (ex.: a estrela no "Ver pacote"). */
  extra?: (f: Figurinha) => ReactNode
  /** O fim da grade (o "Ver mais"). */
  rodape?: ReactNode
  vazio?: ReactNode
  className?: string
}) {
  const rolagem = useRef<HTMLDivElement>(null)
  const linhas = Math.ceil(itens.length / colunas)
  // a grade não é memorizada pelo compilador do React (o virtualizador muda a
  // cada rolagem) — é o uso documentado da biblioteca
  // eslint-disable-next-line react-hooks/incompatible-library
  const virtual = useVirtualizer({
    count: linhas,
    getScrollElement: () => rolagem.current,
    estimateSize: () => 84,
    overscan: 3,
  })

  if (itens.length === 0 && vazio) {
    return <div className={cn('min-h-0 flex-1 overflow-y-auto', className)}>{vazio}</div>
  }

  return (
    <div ref={rolagem} className={cn('min-h-0 flex-1 overflow-y-auto', className)}>
      <div className="relative w-full" style={{ height: virtual.getTotalSize() }} role="list">
        {virtual.getVirtualItems().map((linha) => (
          <div
            key={linha.key}
            className="absolute inset-x-0 grid gap-1 px-2"
            style={{ top: linha.start, height: 84, gridTemplateColumns: `repeat(${colunas}, minmax(0, 1fr))` }}
          >
            {itens.slice(linha.index * colunas, linha.index * colunas + colunas).map((f) => (
              <div key={f.id} role="listitem" className="relative flex items-center justify-center">
                <button
                  type="button"
                  onClick={() => aoTocar(f)}
                  aria-label={rotuloDoItem(f)}
                  className="flex size-20 items-center justify-center rounded-dm p-1 hover:bg-superficie-sutil focus-visible:bg-superficie-sutil"
                >
                  <ImagemFigurinha
                    sha256={f.sha256}
                    alt=""
                    width={72}
                    height={72}
                    loading="lazy"
                    decoding="async"
                    draggable={false}
                    className="size-[72px] object-contain"
                  />
                </button>
                {f.favorita && !extra && (
                  <Star aria-label="Favorita" className="pointer-events-none absolute top-0.5 right-1 size-3.5 fill-acao text-acao-ativa" />
                )}
                {extra?.(f)}
              </div>
            ))}
          </div>
        ))}
      </div>
      {rodape}
    </div>
  )
}
