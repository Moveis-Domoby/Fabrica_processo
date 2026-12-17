import { supabase } from '@/lib/supabase'
import type { PedidoDeVaga } from '@/comercial/vagas/api'

/**
 * SESSAO-82b · Rotas › Programação › aba "Pedidos de vaga" (o lado da logística).
 * A logística vê tudo (o vendedor, o cliente, os móveis, o valor, o endereço e a
 * saída com os nomes). Aprovar confere a ocupação NA HORA, com a trava pela saída:
 * acima do limite, o banco devolve "precisa confirmar" e a tela pergunta.
 */

export type FiltroVagas = 'aguardando' | 'reservas' | 'todas'

export interface VagaDaLista extends PedidoDeVaga {
  vendedor: string | null
  limite: number | null
  /** a ocupação da saída sem este pedido (o programado + as outras reservas) — só no que aguarda */
  ocupado: number | null
}

export interface SaidaAberta {
  dia: string
  caminhao_id: number
  caminhao_nome: string
  rota: number
  limite: number
}

export interface DiaAberto {
  dia: string
  limite: number
  livre: number
}

export interface DetalheDaVaga {
  /** SESSAO-82d: "media" = a conta é do dia, em móveis; caminhão e saída são opcionais */
  modo?: 'media' | 'configurado'
  vaga: VagaDaLista
  dia: string
  caminhao_id: number | null
  rota: number | null
  unidade: string
  limite: number | null
  ocupado: number
  depois: number
  passa_em: number
  aberta: boolean
  motivo?: string | null
  posicao: number | null
  paradas: { posicao: number; tipo: 'pedido' | 'outra'; numero: number | null; cliente: string; bairro: string | null; cidade: string | null; volumes: number }[]
  reservas: { id: number; vendedor: string | null; volumes: number; bairro: string | null; cidade: string | null }[]
  saidas: SaidaAberta[]
  // SESSAO-82d · o modo média
  dias?: DiaAberto[]
  caminhoes?: { id: number; nome: string }[]
  rotas_do_dia?: { caminhao_id: number; caminhao_nome: string; rota: number }[]
}

export interface ReservaDoPeriodo {
  id: number
  dia: string
  /** SESSAO-82d: nulos na reserva só do dia */
  caminhao_id: number | null
  rota: number | null
  vendedor: string | null
  bairro: string | null
  cidade: string | null
  volumes: number
  numero: number | null
}

/** O contador da aba (os que estão aguardando) — só para quem vê os pedidos de vaga. */
export async function contarPedidosDeVaga(): Promise<number> {
  const { data, error } = await supabase.rpc('plt_fn_vagas_contador')
  if (error) throw new Error(`Não deu para contar os pedidos de vaga: ${error.message}`)
  return Number(data ?? 0)
}

export interface ListaDeVagas {
  itens: VagaDaLista[]
  tem_mais: boolean
  aguardando: number
  unidade: string
  pode_responder: boolean
  /** SESSAO-82d: no modo média, o limite e a ocupação de cada item são do DIA (em móveis) */
  modo?: 'media' | 'configurado'
}

export async function listarPedidosDeVaga(filtro: FiltroVagas, antesId: number | null): Promise<ListaDeVagas> {
  const { data, error } = await supabase.rpc('plt_fn_vagas_lista', { p_filtro: filtro, p_antes_id: antesId, p_limite: 20 })
  if (error) throw new Error(`Não deu para carregar os pedidos de vaga: ${error.message}`)
  return data as ListaDeVagas
}

/** O detalhe (um toque): a saída com o pedido encaixado — e, trocando a saída, a mesma conta na outra. */
export async function detalheDoPedidoDeVaga(
  id: number,
  saida?: { dia: string; caminhaoId: number | null; rota: number | null } | null,
): Promise<DetalheDaVaga> {
  const { data, error } = await supabase.rpc('plt_fn_vaga_detalhe', {
    p_id: id,
    p_dia: saida?.dia ?? null,
    p_caminhao_id: saida?.caminhaoId ?? null,
    p_rota: saida?.rota ?? null,
  })
  if (error) throw new Error(`Não deu para abrir o pedido de vaga: ${error.message}`)
  return data as DetalheDaVaga
}

export type RespostaAprovar =
  | { feito: true; validade_ate: string; acima_do_limite: number }
  | { feito: false; precisa_confirmar: true; passa_em: number; ocupado: number; limite: number; unidade: string }

export async function aprovarPedidoDeVaga(p: {
  id: number
  dia: string
  /** SESSAO-82d: nulos no modo média = aprovar só o dia */
  caminhaoId: number | null
  rota: number | null
  confirmar: boolean
}): Promise<RespostaAprovar> {
  const { data, error } = await supabase.rpc('plt_fn_vaga_aprovar', {
    p_id: p.id,
    p_dia: p.dia,
    p_caminhao_id: p.caminhaoId,
    p_rota: p.rota,
    p_confirmar: p.confirmar,
  })
  if (error) throw new Error(error.message)
  return data as RespostaAprovar
}

export async function recusarPedidoDeVaga(p: {
  id: number
  motivoId: number | null
  texto: string | null
  /** SESSAO-82d: no modo média, a sugestão é só o dia (caminhão e saída nulos) */
  sugestoes: { dia: string; caminhao_id: number | null; rota: number | null }[]
}): Promise<void> {
  const { error } = await supabase.rpc('plt_fn_vaga_recusar', {
    p_id: p.id,
    p_motivo_id: p.motivoId,
    p_texto: p.texto,
    p_sugestoes: p.sugestoes,
  })
  if (error) throw new Error(error.message)
}

export async function desfazerReserva(p: { id: number; motivoId: number | null; texto: string | null }): Promise<void> {
  const { error } = await supabase.rpc('plt_fn_vaga_desfazer', { p_id: p.id, p_motivo_id: p.motivoId, p_texto: p.texto })
  if (error) throw new Error(error.message)
}

/** As reservas de um período (as saídas de "Já programadas"): contam na ocupação, mas não são parada. */
export async function reservasDoPeriodo(de: string, ate: string): Promise<ReservaDoPeriodo[]> {
  const { data, error } = await supabase.rpc('plt_fn_vagas_reservas', { p_de: de, p_ate: ate })
  if (error) throw new Error(`Não deu para carregar as reservas: ${error.message}`)
  return (data ?? []) as ReservaDoPeriodo[]
}

/** A chave de uma saída nas listas de escolha. */
export function chaveDaSaida(s: { dia: string; caminhao_id: number; rota: number }): string {
  return `${s.dia}|${s.caminhao_id}|${s.rota}`
}

export function saidaDaChave(chave: string): { dia: string; caminhao_id: number; rota: number } | null {
  const [dia, cam, rota] = chave.split('|')
  if (!dia || !Number(cam) || !Number(rota)) return null
  return { dia, caminhao_id: Number(cam), rota: Number(rota) }
}

/** "Reserva · Géssica · 3 volumes · Ponta Negra" */
export function textoDaReserva(r: { vendedor: string | null; volumes: number; bairro: string | null }, comUnidade: (n: number) => string): string {
  return ['Reserva', r.vendedor ?? 'vendedor', comUnidade(r.volumes), r.bairro].filter(Boolean).join(' · ')
}
