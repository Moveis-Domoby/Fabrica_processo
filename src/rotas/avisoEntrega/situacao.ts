import { dataPorExtenso, horaCurta } from '../../../supabase/functions/_shared/aviso-entrega-puro.ts'
import type { ConfigAviso, SituacaoAviso } from '../../../supabase/functions/_shared/aviso-entrega-puro.ts'
import { formasDoTelefone } from '../../../supabase/functions/_shared/interleads-puro.ts'
import type { EstadoAvisoEntrega } from './api'

/** SESSAO-87: os textos da situação da mensagem da véspera (SESSAO-80), usados em Integrações e em Mensagens de entrega. */
export const ROTULO_SITUACAO: Record<SituacaoAviso, string> = { desligada: 'Desligada', teste: 'Teste', producao: 'Produção' }

export const formatarTelefone = (t: string) => {
  const d = formasDoTelefone(t)[0] ?? t
  return d.length === 11 ? `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}` : d.length === 10 ? `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}` : t
}

export function textoDaProducao(estado: EstadoAvisoEntrega, c: ConfigAviso) {
  const r = estado.proxima_rota
  const hora = horaCurta(c.horario)
  if (!r) return `Todos os dias às ${hora}, todos os clientes da rota do dia seguinte recebem a mensagem. Hoje não há nenhuma rota programada.`
  const dia = r.amanha ? 'de amanhã' : `de ${dataPorExtenso(r.dia)}`
  const extra = [
    r.sem_celular ? `${r.sem_celular} pedido(s) sem celular` : '',
    r.nao_avisar ? `${r.nao_avisar} marcado(s) para não avisar` : '',
  ].filter(Boolean)
  return `Todos os dias às ${hora}, os clientes da rota do dia seguinte recebem a mensagem. Na rota ${dia}, ${r.clientes} cliente(s) receberiam${extra.length ? ` (${extra.join(' e ')} ficam sem)` : ''}.`
}
