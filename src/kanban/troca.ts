import { supabase } from '@/lib/supabase'
import type { EscolhaDoTiny } from '@/logistica/api'

/**
 * SESSAO-59: trocar o pedido dono de duas peças iguais (o mesmo móvel), cada
 * uma onde está — sem voltar ao PCP. A janela lê a peça ao abrir (uma
 * requisição) e lê de novo quando o número do outro pedido é encontrado; o
 * gesto é um toque, idempotente pela chave. O banco confere tudo de novo.
 */

/** O retrato de uma peça na troca (o mesmo para a de origem e as do outro pedido). */
export interface PecaDaTroca {
  ok: boolean
  motivo: string | null
  peca_id: number
  descricao: string | null
  indice: number
  total: number
  numero: number
  pedido_id: number
  /** "FITAMENTO · Fitando" */
  onde: string | null
  setor: string | null
  etapa: string | null
  /** Quem está trabalhando nela agora. */
  executor: string | null
  pausado: boolean
  /** Está em PEDIDOS EM AGUARDO (pronta). */
  pronta: boolean
  entrega_prevista: string | null
  situacao_tiny: string | null
  /** Só nas peças do outro pedido: os pedidos adiantados no Tiny que ficariam com a peça não pronta. */
  tiny?: { numero: number; pedido_id: number; situacao: string | null }[]
}

export interface AvaliacaoTroca {
  ok: boolean
  motivo: string | null
  origem: PecaDaTroca
  destino?: {
    numero: number
    pedido_id: number
    cliente: string
    situacao_tiny: string | null
    entrega_prevista: string | null
  }
  /** As peças do outro pedido que podem trocar com a de origem — a menos adiantada primeiro. */
  candidatas?: PecaDaTroca[]
  /**
   * SESSAO-59b: a ida ao Tiny está ligada? Desligada, as duas saídas do Tiny ficam
   * apagadas, com o porquê (como na janela de liberar peça). O banco de antes não
   * manda: ausente = ligada (o banco recusa explicando, como antes).
   */
  tiny_ligado?: boolean
}

export async function avaliarTroca(pecaId: number, numero: number | null): Promise<AvaliacaoTroca> {
  const { data, error } = await supabase.rpc('plt_fn_troca_avaliar', {
    p_peca_id: pecaId,
    p_numero: numero,
  })
  if (error) throw new Error(error.message)
  return data as AvaliacaoTroca
}

export interface ResultadoTroca {
  feito: boolean
  repetido?: boolean
  numero_a?: number
  numero_b?: number
  tiny?: { numero: number; pedida: string; situacao: string | null }[]
}

export async function trocarPecas(parametros: {
  pecaA: number
  pecaB: number
  numeroA: number
  numeroB: number
  motivo: string
  chave: string
  tiny: EscolhaDoTiny | null
}): Promise<ResultadoTroca> {
  const { data, error } = await supabase.rpc('plt_fn_trocar_pecas', {
    p_peca_a: parametros.pecaA,
    p_peca_b: parametros.pecaB,
    p_motivo: parametros.motivo.trim() || null,
    p_chave: parametros.chave,
    p_tiny: parametros.tiny,
    p_numero_a: parametros.numeroA,
    p_numero_b: parametros.numeroB,
  })
  if (error) throw new Error(error.message)
  return data as ResultadoTroca
}

/**
 * Quem vê "Trocar com peça de outro pedido" (o banco confere de novo): a
 * logística, o PCP e o admin, fora do tablet, numa peça VIVA de pedido que está
 * num setor de produção ou em PEDIDOS EM AGUARDO — nunca cancelada, de ajuste
 * ou esperando o destino de um pedido cancelado.
 */
export function mostraTrocar(parametros: {
  tipo: string
  pedidoId: number | null
  vivo: boolean
  papelDoSetor: string | null | undefined
  codigoDoSetor: string | null | undefined
  tablet: boolean
  acessoLogistica: boolean
  cancelada: boolean
  ajuste: boolean
  destinoPendente: boolean
}): boolean {
  return (
    parametros.acessoLogistica &&
    !parametros.tablet &&
    parametros.tipo === 'unidade' &&
    parametros.pedidoId !== null &&
    parametros.vivo &&
    (parametros.papelDoSetor === 'producao' || parametros.codigoDoSetor === 'aguardo') &&
    !parametros.cancelada &&
    !parametros.ajuste &&
    !parametros.destinoPendente
  )
}

/** "1/2" só quando o pedido tem mais de uma. */
export function kn(p: Pick<PecaDaTroca, 'indice' | 'total'>): string {
  return `${p.indice}/${p.total}`
}

/**
 * "em PEDIDOS EM AGUARDO (pronta)" / "em FITAMENTO · Fitando" — SESSAO-59b: sem artigo
 * ("do MONTAGEM", "do LIMPEZA E EMBALAGEM" saíam errados; o nome do setor é livre).
 */
export function ondeDaPeca(p: Pick<PecaDaTroca, 'onde' | 'pronta'>): string {
  const onde = p.onde || 'produção'
  return p.pronta ? `em ${onde} (pronta)` : `em ${onde}`
}

/** "15/12" a partir de "2026-12-15". */
export function diaMes(iso: string | null | undefined): string | null {
  if (!iso) return null
  const [, m, d] = iso.slice(0, 10).split('-')
  return d && m ? `${d}/${m}` : null
}

/**
 * O resumo antes de confirmar: quem fica com qual peça (e a entrega prevista de
 * cada pedido). Ex.: "O 14030 fica com a peça em PEDIDOS EM AGUARDO (pronta).
 * O 14020 fica com a peça em FITAMENTO · Fitando."
 */
export function resumoDaTroca(
  origem: PecaDaTroca,
  escolhida: PecaDaTroca,
  entregaDestino?: string | null,
): string[] {
  const entrega = (iso: string | null | undefined) => {
    const dia = diaMes(iso)
    return dia ? ` — entrega prevista ${dia}` : ''
  }
  return [
    `O ${escolhida.numero} fica com a peça ${ondeDaPeca(origem)}${entrega(entregaDestino ?? escolhida.entrega_prevista)}.`,
    `O ${origem.numero} fica com a peça ${ondeDaPeca(escolhida)}${entrega(origem.entrega_prevista)}.`,
  ]
}

/** A escolha do Tiny só é obrigatória quando a peça escolhida a pede. */
export function faltaEscolhaTiny(
  candidatas: PecaDaTroca[],
  escolhida: number | null,
  escolhaTiny: EscolhaDoTiny | null,
): boolean {
  const peca = candidatas.find((c) => c.peca_id === escolhida)
  return (peca?.tiny?.length ?? 0) > 0 && escolhaTiny === null
}

/** O que a troca muda: os quadros, a janela do card, o PCP, a Expedição, a busca. */
export const RELER_TROCA: string[][] = [
  ['quadro'],
  ['cards'],
  ['card-janela'],
  ['linha-tempo'],
  ['busca-geral'],
  ['pedidos-lista'],
  ['pedido-ficha'],
  ['pedido-unidades'],
  ['expedicao'],
  ['pcp'],
]
