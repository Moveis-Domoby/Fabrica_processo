import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { useChamadas } from './contexto'

/**
 * O botão redondo da chamada (SESSAO-63; alvo ≥ 44 px; 56 px na barra de
 * baixo no computador, 48 px no celular; 64 px no tablet do setor). ↩️
 * SESSAO-72: saiu de TelaChamada.tsx (os painéis novos usam o mesmo); no
 * celular a legenda some (o nome continua no leitor de tela e na dica) — a
 * barra cabe numa linha em 375 px.
 */
export function Controle({
  rotulo,
  legenda,
  onClick,
  children,
  perigo = false,
  ativo = false,
  desligado = false,
  pequeno = false,
  disabled = false,
  interruptor = false,
  pressionado,
  focarAoAbrir = false,
  selo,
  legendaSempre = false,
  expandido,
  controla,
}: {
  rotulo: string
  legenda?: string
  onClick: () => void
  children: ReactNode
  perigo?: boolean
  ativo?: boolean
  desligado?: boolean
  pequeno?: boolean
  disabled?: boolean
  /** SESSAO-67 (auditoria): botão liga/desliga — anuncia "pressionado" (= ativo). */
  interruptor?: boolean
  /** SESSAO-67 (auditoria): o "pressionado" quando não é o mesmo que `ativo` (microfone, câmera). */
  pressionado?: boolean
  /** SESSAO-67 (auditoria): o foco vem para este botão quando a tela abre. */
  focarAoAbrir?: boolean
  /** SESSAO-72: o número no canto (não lidas do chat, mãos levantadas). */
  selo?: number
  /** SESSAO-72: a legenda aparece também no celular (os botões do menu "Mais"). */
  legendaSempre?: boolean
  /** SESSAO-72: botão que abre um painel (chat, pessoas, mais). */
  expandido?: boolean
  controla?: string
}) {
  const ref = useRef<HTMLButtonElement>(null)
  // SESSAO-68: no tablet do setor os botões da chamada têm 64 px (mão de galpão)
  const tablet = useChamadas()?.souTablet === true
  useEffect(() => {
    if (focarAoAbrir) ref.current?.focus()
  }, [focarAoAbrir])
  const botao = (
    <button
      ref={ref}
      type="button"
      aria-label={selo ? `${rotulo} (${selo})` : rotulo}
      title={rotulo}
      aria-pressed={pressionado ?? (interruptor ? ativo : undefined)}
      aria-expanded={expandido}
      aria-controls={controla}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center rounded-full transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:opacity-40',
        tablet ? 'size-16' : pequeno ? 'size-11' : legendaSempre ? 'size-14' : 'size-12 sm:size-14',
        perigo
          ? 'bg-danificado-forte text-white hover:brightness-110'
          : desligado
            ? 'bg-white text-grafite-950 hover:bg-grafite-200'
            : ativo
              ? 'bg-acao text-acao-texto hover:bg-acao-hover'
              : 'bg-grafite-800 text-white hover:bg-grafite-700',
      )}
    >
      {children}
      {selo ? (
        <span
          aria-hidden
          className="absolute -top-1 -right-1 inline-flex min-w-5 items-center justify-center rounded-full bg-danificado-forte px-1 text-xs font-semibold text-white tabular-nums"
        >
          {selo > 99 ? '99+' : selo}
        </span>
      ) : null}
    </button>
  )
  if (!legenda) return botao
  return (
    <span className={cn('flex flex-col items-center gap-1', tablet ? 'w-20' : legendaSempre ? 'w-20' : 'w-12 sm:w-16')}>
      {botao}
      <span
        aria-hidden
        className={cn(
          'text-center text-xs leading-tight text-grafite-200',
          !legendaSempre && !tablet && 'hidden sm:block [@media(max-height:500px)]:hidden',
        )}
      >
        {legenda}
      </span>
    </span>
  )
}
