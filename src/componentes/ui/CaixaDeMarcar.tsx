import { useId, type ReactNode } from 'react'
import { Check } from 'lucide-react'
import { cn } from '@/lib/cn'

export interface CaixaDeMarcarProps {
  marcada: boolean
  aoMudar: (marcada: boolean) => void
  rotulo: ReactNode
  ajuda?: ReactNode
  desabilitado?: boolean
  className?: string
}

/**
 * A caixa de marcar da plataforma (SESSAO-69 — no lugar da caixinha nativa do
 * navegador): papel de caixa de marcar, o espaço marca e desmarca, foco
 * visível, a linha inteira é o alvo (≥ 44 px), o ✓ nas cores da casa (claro
 * e escuro pelos tokens). Para escolhas de um envio ("enviar como arquivo",
 * "aceitar mais de uma resposta"); configuração que fica valendo usa o
 * Interruptor.
 */
export function CaixaDeMarcar({ marcada, aoMudar, rotulo, ajuda, desabilitado, className }: CaixaDeMarcarProps) {
  const idAjuda = useId()
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={marcada}
      aria-describedby={ajuda ? idAjuda : undefined}
      disabled={desabilitado}
      onClick={() => aoMudar(!marcada)}
      // o Enter não marca (como a caixa de verdade): o Enter é de enviar o formulário
      onKeyDown={(e) => {
        if (e.key === 'Enter') e.preventDefault()
      }}
      className={cn(
        'inline-flex min-h-toque-md w-full items-start gap-3 rounded-dm py-2 text-left',
        'disabled:cursor-not-allowed disabled:opacity-60',
        className,
      )}
    >
      <span
        aria-hidden
        className={cn(
          'mt-px inline-flex size-5 shrink-0 items-center justify-center rounded border-2 transition-colors',
          marcada ? 'border-acao bg-acao text-acao-texto' : 'border-borda-forte bg-superficie',
        )}
      >
        {marcada && <Check className="size-3.5" strokeWidth={3} />}
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-sm text-texto">{rotulo}</span>
        {ajuda && (
          <span id={idAjuda} className="text-xs text-texto-suave">
            {ajuda}
          </span>
        )}
      </span>
    </button>
  )
}
