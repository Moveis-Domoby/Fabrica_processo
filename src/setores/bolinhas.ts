import { nomeDoLugar } from '@/logistica/lugar'

/**
 * SESSAO-100 (frente 2): onde estão as peças do pedido que faltam entregar —
 * a resposta das portas das telas de entrega (a regra mora no banco, escrita
 * uma vez). Uma entrada por setor, na ordem do galpão.
 */
export interface EtapaDaBolinha {
  etapa?: string | null
  n: number
  /** A peça que ainda não foi liberada (conta no PCP). */
  sem_liberar?: boolean
}

export interface BolinhaDoPedido {
  setor_id: number
  nome: string
  cor?: string | null
  n: number
  /** Setor de fim (Expedição, ROTAS, ESTOQUE): a peça está pronta. */
  pronta?: boolean
  etapas: EtapaDaBolinha[]
}

const pecas = (n: number) => `${n} ${n === 1 ? 'peça' : 'peças'}`

/**
 * O texto do balão (e o nome acessível da bolinha):
 *   uma peça                     "LIMPEZA E EMBALAGEM · A LIMPAR"
 *   várias na mesma etapa        "FITAMENTO · A FITAR · 4 peças"
 *   duas etapas no mesmo setor   "LIMPEZA E EMBALAGEM · 2 em A LIMPAR, 1 em EXPEDIÇÃO"
 *   em mais de um setor          "CNC · A USINAR · 1 de 2 peças"
 *   pronta                       "Expedição · pronta"
 *   não liberada                 "PCP · ainda sem liberar"
 */
export function textoDaBolinha(bolinha: BolinhaDoPedido, todas: BolinhaDoPedido[]): string {
  const lugar = nomeDoLugar(bolinha.nome) ?? bolinha.nome
  const total = todas.reduce((soma, b) => soma + b.n, 0)
  const varios = todas.length > 1
  const partes: string[] = [lugar]
  const etapas = bolinha.etapas ?? []
  let contou = false
  if (bolinha.pronta) {
    partes.push(bolinha.n === 1 ? 'pronta' : `${bolinha.n} prontas`)
    contou = bolinha.n > 1
  } else if (etapas.length > 1) {
    partes.push(
      etapas.map((e) => `${e.n} em ${e.sem_liberar ? 'ainda sem liberar' : (e.etapa ?? 'sem etapa')}`).join(', '),
    )
    contou = true
  } else if (etapas.length === 1) {
    const e = etapas[0]!
    if (e.sem_liberar) partes.push('ainda sem liberar')
    else if (e.etapa) partes.push(e.etapa)
  }
  if (varios) partes.push(`${bolinha.n} de ${pecas(total)}`)
  else if (!contou && bolinha.n > 1) partes.push(pecas(bolinha.n))
  return partes.join(' · ')
}
