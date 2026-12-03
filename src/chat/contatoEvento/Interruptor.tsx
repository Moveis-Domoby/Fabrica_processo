import { useId } from 'react'
import { cn } from '@/lib/cn'

/**
 * Interruptor liga/desliga (SESSAO-70) — no lugar da caixinha de marcar do
 * navegador (o dono, 03/12: "vamos utilizar um próprio"). `role="switch"`,
 * espaço e Enter trocam, foco visível, alvo de 44 px, claro e escuro pelos
 * tokens. ⚠️ A SESSAO-69 cria o interruptor comum da plataforma no mesmo
 * padrão: quando as duas estiverem na main, este dá lugar ao de lá.
 */
export function Interruptor({
  rotulo,
  ajuda,
  ligado,
  aoMudar,
  desabilitado,
}: {
  rotulo: string
  ajuda?: string
  ligado: boolean
  aoMudar: (ligado: boolean) => void
  desabilitado?: boolean
}) {
  const id = useId()
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex min-w-0 flex-col">
        <span id={`${id}-rotulo`} className="text-sm font-medium text-texto">
          {rotulo}
        </span>
        {ajuda && (
          <span id={`${id}-ajuda`} className="text-xs text-texto-suave">
            {ajuda}
          </span>
        )}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={ligado}
        aria-labelledby={`${id}-rotulo`}
        aria-describedby={ajuda ? `${id}-ajuda` : undefined}
        disabled={desabilitado}
        onClick={() => aoMudar(!ligado)}
        className="toque-seguro inline-flex h-toque-md w-16 shrink-0 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foco disabled:opacity-50"
      >
        <span
          aria-hidden
          className={cn(
            'relative inline-flex h-7 w-12 items-center rounded-full border-2 transition-colors',
            ligado ? 'border-acao-ativa bg-acao' : 'border-borda-forte bg-superficie-sutil',
          )}
        >
          <span
            className={cn(
              'absolute size-5 rounded-full shadow transition-transform motion-reduce:transition-none',
              ligado ? 'translate-x-[22px] bg-acao-texto' : 'translate-x-0.5 bg-texto-suave',
            )}
          />
        </span>
      </button>
    </div>
  )
}
