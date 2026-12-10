import { memo } from 'react'
import { CalendarClock, Clock, RotateCcw, Truck } from 'lucide-react'
import { cn } from '@/lib/cn'
import type { VoltaDeRota } from './api'
import { entregaVencida, textoNaoEntregue, textoProntoHa } from './textosPedidoEsquecido'

/**
 * SESSAO-79 — os selos que não deixam pedido esquecido na lista "sem
 * programação" (todos vêm na MESMA leitura da lista; a chave só vem quando há):
 *
 *   · o TRANSPORTE quando não é entrega própria ("Shaolin Transportes");
 *   · "PRONTO HÁ N DIAS" — em vermelho quando a data de entrega já passou;
 *   · "NÃO ENTREGUE EM 02/12 · Entrega reagendada — 'Ficou para amanhã…' ·
 *     combinado para 03/12" — a última volta de rota do pedido.
 *
 * Ícone + texto, nunca só a cor.
 */

export const SelosPedidoEsquecido = memo(function SelosPedidoEsquecido({
  transporte,
  prontoHaDias,
  naoEntregue,
  dataPrevista,
}: {
  transporte?: string | null
  prontoHaDias?: number | null
  naoEntregue?: VoltaDeRota | null
  dataPrevista: string | null
}) {
  const temPronto = typeof prontoHaDias === 'number'
  if (!transporte && !temPronto && !naoEntregue) return null
  const vencida = entregaVencida(dataPrevista)
  return (
    <span className="flex flex-wrap items-center gap-1">
      {transporte && (
        <span className="inline-flex items-center gap-1 rounded-full border border-borda bg-superficie-sutil px-2 py-0.5 text-xs font-medium text-texto">
          <Truck aria-hidden className="size-3.5 shrink-0" />
          {transporte}
        </span>
      )}
      {temPronto && (
        <span
          className={cn(
            'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium tabular-nums',
            vencida ? 'bg-danificado-fundo text-danificado-texto' : 'bg-superficie-sutil text-texto-suave',
          )}
          title={vencida ? 'Pronto e com a data de entrega já passada' : undefined}
        >
          {vencida ? (
            <CalendarClock aria-hidden className="size-3.5 shrink-0" />
          ) : (
            <Clock aria-hidden className="size-3.5 shrink-0" />
          )}
          {textoProntoHa(prontoHaDias)}
          {vencida && <span className="sr-only"> — a data de entrega já passou</span>}
        </span>
      )}
      {naoEntregue && (
        <span className="inline-flex max-w-full items-start gap-1 rounded-dm border border-atencao-borda bg-atencao-fundo px-2 py-0.5 text-xs font-medium text-atencao-texto">
          <RotateCcw aria-hidden className="mt-px size-3.5 shrink-0" />
          <span className="min-w-0 break-words">{textoNaoEntregue(naoEntregue)}</span>
        </span>
      )}
    </span>
  )
})
