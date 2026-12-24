import { AlertTriangle, CheckCircle2, Layers } from 'lucide-react'
import { cn } from '@/lib/cn'
import type { ResumoDoCorte } from '../tipos'
import { linhaDoCorte, type Maquina } from './corte'

/**
 * SESSAO-96 · a linha curta do corte no card da SECC e da CNC: "CNC: 2 de 4
 * chapas · 58 min previstos". Sem projeto, nada aparece. Tudo cortado: "todas as
 * chapas cortadas" (o card NÃO se move sozinho — D-783 ⏳).
 */
export function LinhaDoCorte({
  corte,
  maquina,
  tamanho = 'padrao',
}: {
  corte: ResumoDoCorte | undefined
  maquina: Maquina | null
  tamanho?: 'padrao' | 'galpao'
}) {
  const linha = linhaDoCorte(corte, maquina)
  if (!linha) return null
  const Icone = linha.todas ? CheckCircle2 : Layers
  return (
    <p
      className={cn(
        'inline-flex min-w-0 flex-wrap items-center gap-1 tabular-nums',
        tamanho === 'galpao' ? 'text-base' : 'text-xs',
        linha.todas ? 'font-medium text-perfeito-texto' : 'text-texto-suave',
      )}
    >
      <Icone aria-hidden className="size-3.5 shrink-0" />
      <span>{linha.texto}</span>
      {linha.mudou && (
        <span className="inline-flex items-center gap-0.5 text-atencao-texto">
          <AlertTriangle aria-hidden className="size-3.5" />
          plano mudou
        </span>
      )}
    </p>
  )
}
