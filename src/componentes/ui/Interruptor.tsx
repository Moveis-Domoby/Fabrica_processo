import { useId, type ReactNode } from 'react'
import { cn } from '@/lib/cn'

export interface InterruptorProps {
  ligado: boolean
  aoMudar: (ligado: boolean) => void
  /** O nome da opção (sempre lido pelo leitor de tela). */
  rotulo: string
  /** A explicação embaixo do nome. */
  ajuda?: ReactNode
  desabilitado?: boolean
  /** Salvando: marca como ocupado SEM desabilitar (o foco do teclado não se perde). */
  ocupado?: boolean
  /** Só o trilho, sem o texto ao lado (o nome vira o rótulo do leitor de tela). */
  semTexto?: boolean
  className?: string
}

/**
 * O interruptor liga/desliga da plataforma (SESSAO-69 — "nada de controle
 * nativo do navegador"): papel de interruptor (o leitor diz "ligado" /
 * "desligado"), espaço e Enter trocam, foco visível, a linha inteira é o
 * alvo (≥ 44 px), claro e escuro pelos tokens. O mesmo desenho do interruptor
 * das telas de tempo e de avisos.
 */
export function Interruptor({ ligado, aoMudar, rotulo, ajuda, desabilitado, ocupado, semTexto, className }: InterruptorProps) {
  const idAjuda = useId()
  const trilho = (
    <span
      aria-hidden
      className={cn(
        'relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors',
        ligado ? 'border-acao bg-acao' : 'border-borda-forte bg-superficie-sutil',
      )}
    >
      <span
        className={cn(
          'inline-block size-5 rounded-full bg-white shadow-sm ring-1 ring-black/10 transition-transform',
          ligado ? 'translate-x-6' : 'translate-x-1',
        )}
      />
    </span>
  )
  return (
    <button
      type="button"
      role="switch"
      aria-checked={ligado}
      aria-label={semTexto ? rotulo : undefined}
      aria-describedby={ajuda && !semTexto ? idAjuda : undefined}
      aria-busy={ocupado || undefined}
      disabled={desabilitado}
      onClick={() => !ocupado && aoMudar(!ligado)}
      className={cn(
        'group inline-flex min-h-toque-md items-center gap-3 rounded-dm text-left',
        'disabled:cursor-not-allowed disabled:opacity-60',
        semTexto ? 'toque-seguro justify-center' : 'w-full py-1',
        className,
      )}
    >
      {semTexto ? (
        trilho
      ) : (
        <>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="text-sm font-medium text-texto">{rotulo}</span>
            {ajuda && (
              <span id={idAjuda} className="text-xs text-texto-suave">
                {ajuda}
              </span>
            )}
          </span>
          {trilho}
        </>
      )}
    </button>
  )
}
