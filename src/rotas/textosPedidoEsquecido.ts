/** SESSAO-79: os textos dos selos da lista "sem programação" (puros, testados). */
import type { VoltaDeRota } from './api'
import { diaCurto, hojeNaFabrica } from './diaDaEntrega'

export function textoProntoHa(dias: number): string {
  if (dias <= 0) return 'Pronto hoje'
  return dias === 1 ? 'Pronto há 1 dia' : `Pronto há ${dias} dias`
}

export function textoNaoEntregue(volta: VoltaDeRota): string {
  const partes = [`Não entregue em ${diaCurto(volta.dia)}`]
  partes.push(volta.observacao ? `${volta.motivo} — “${volta.observacao}”` : volta.motivo)
  if (volta.combinado) partes.push(`combinado para ${diaCurto(volta.combinado)}`)
  return partes.join(' · ')
}

/** A entrega já devia ter acontecido (a data que vale é de antes de hoje). */
export function entregaVencida(dataPrevista: string | null | undefined, hoje = hojeNaFabrica()): boolean {
  return !!dataPrevista && dataPrevista < hoje
}
