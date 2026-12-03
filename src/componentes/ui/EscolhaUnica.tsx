import { useId, useRef, type KeyboardEvent, type ReactNode } from 'react'
import { cn } from '@/lib/cn'

export interface OpcaoEscolha<T extends string> {
  valor: T
  titulo: string
  ajuda?: ReactNode
}

export interface EscolhaUnicaProps<T extends string> {
  /** O nome do grupo (visível, em cima dos cartões). */
  rotulo: string
  /** Esconde o nome (ele continua para o leitor de tela). */
  rotuloOculto?: boolean
  valor: T
  opcoes: OpcaoEscolha<T>[]
  aoMudar: (valor: T) => void
  desabilitado?: boolean
  /** Salvando: ocupado, SEM desabilitar (o foco do teclado não se perde). */
  ocupado?: boolean
  className?: string
}

/**
 * A escolha de uma opção só, em cartões (SESSAO-69 — no lugar da bolinha
 * nativa do navegador): grupo de opções com o padrão de teclado do leitor de
 * tela — Tab entra na marcada, as SETAS andam e marcam, espaço marca —, o
 * indicador próprio da casa, foco visível, cada cartão ≥ 44 px, claro e
 * escuro pelos tokens.
 */
export function EscolhaUnica<T extends string>({
  rotulo,
  rotuloOculto,
  valor,
  opcoes,
  aoMudar,
  desabilitado,
  ocupado,
  className,
}: EscolhaUnicaProps<T>) {
  const idRotulo = useId()
  const botoes = useRef<(HTMLButtonElement | null)[]>([])
  const marcada = Math.max(0, opcoes.findIndex((o) => o.valor === valor))

  function escolher(i: number) {
    const o = opcoes[i]
    if (!o || desabilitado || ocupado) return
    if (o.valor !== valor) aoMudar(o.valor)
  }

  function aoTeclar(e: KeyboardEvent<HTMLButtonElement>, i: number) {
    const passo = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0
    if (passo !== 0) {
      e.preventDefault()
      const prox = (i + passo + opcoes.length) % opcoes.length
      botoes.current[prox]?.focus()
      escolher(prox)
      return
    }
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault()
      escolher(i)
    }
  }

  return (
    <div
      role="radiogroup"
      aria-labelledby={idRotulo}
      aria-disabled={desabilitado || undefined}
      aria-busy={ocupado || undefined}
      className={cn('flex flex-col gap-1.5', className)}
    >
      <span id={idRotulo} className={cn('mb-1 text-sm font-medium text-texto', rotuloOculto && 'sr-only')}>
        {rotulo}
      </span>
      {opcoes.map((o, i) => {
        const esta = i === marcada && o.valor === valor
        return (
          <button
            key={o.valor}
            ref={(el) => {
              botoes.current[i] = el
            }}
            type="button"
            role="radio"
            aria-checked={esta}
            tabIndex={i === marcada ? 0 : -1}
            disabled={desabilitado}
            onClick={() => escolher(i)}
            onKeyDown={(e) => aoTeclar(e, i)}
            className={cn(
              'flex min-h-toque-md w-full items-start gap-3 rounded-dm border px-3 py-2 text-left transition-colors',
              esta ? 'border-acao-ativa bg-superficie-sutil' : 'border-borda hover:bg-superficie-sutil/60',
              'disabled:cursor-not-allowed disabled:opacity-60',
            )}
          >
            <span
              aria-hidden
              className={cn(
                'mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors',
                esta ? 'border-acao-ativa' : 'border-borda-forte',
              )}
            >
              {esta && <span className="size-2.5 rounded-full bg-acao-ativa" />}
            </span>
            <span className="flex min-w-0 flex-col">
              <span className="text-sm font-medium text-texto">{o.titulo}</span>
              {o.ajuda && <span className="text-xs text-texto-suave">{o.ajuda}</span>}
            </span>
          </button>
        )
      })}
    </div>
  )
}
