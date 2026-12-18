import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { CircleCheck, CirclePause } from 'lucide-react'
import { cn } from '@/lib/cn'
import { useSessao } from '@/autenticacao/sessao-contexto'
import { podeAbrir, ROTA_INTEGRACOES } from '@/permissoes/telas'

/**
 * SESSAO-87 (o dono, 17/12 17:39 — "rota de apenas ligar ou desligar vai para um
 * único lugar"): nas telas de onde uma chave saiu fica esta linha — o estado e o
 * link "Mudar em Integrações", SEM botão. Quem não abre Integrações vê só o estado.
 */
export function EstadoComLink({
  titulo,
  ligado,
  texto,
  bloco,
  children,
}: {
  titulo: string
  ligado: boolean
  texto: string
  /** O bloco de Integrações onde a chave mora (`?aba=`). */
  bloco: string
  children?: ReactNode
}) {
  const { perfil } = useSessao()
  const Icone = ligado ? CircleCheck : CirclePause
  return (
    <section
      aria-label={titulo}
      className={cn(
        'flex flex-wrap items-center gap-3 rounded-dm-lg border bg-superficie px-4 py-3',
        ligado ? 'border-perfeito-borda' : 'border-borda',
      )}
    >
      <Icone aria-hidden className={cn('size-5 shrink-0', ligado ? 'text-perfeito-forte' : 'text-texto-suave')} />
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="text-sm font-semibold text-texto">{titulo}</span>
        <span className="text-sm text-texto-suave">{texto}</span>
        {children}
      </div>
      {podeAbrir(perfil, ROTA_INTEGRACOES) && (
        <Link
          to={`${ROTA_INTEGRACOES}?aba=${bloco}`}
          className="inline-flex min-h-toque-md items-center text-sm font-medium text-texto underline underline-offset-4"
        >
          Mudar em Integrações
        </Link>
      )}
    </section>
  )
}
