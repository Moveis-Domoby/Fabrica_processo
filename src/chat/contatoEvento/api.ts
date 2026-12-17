import { supabase } from '@/lib/supabase'
import { mensagemDeErro } from '../rede'
import type { ResultadoEnquete } from '../grupos/tipos'
import type { MensagemChat } from '../tipos'
import type { DadosEvento } from './formato'

/**
 * SESSAO-70 · as portas do evento (o envio do contato e do evento vai pela
 * porta única de envio, como todo tipo). Tudo POST, uma ida por gesto; o
 * "quem vai" usa a porta de votos da enquete (quemVotou), só no clique.
 */
function falha(erro: { message: string }): Error {
  return new Error(mensagemDeErro(erro.message))
}

/** 0 Vou · 1 Talvez · 2 Não vou · null = tirar a resposta. Devolve o resultado. */
export async function responderEvento(mensagemId: number, resposta: number | null): Promise<ResultadoEnquete> {
  const { data, error } = await supabase.rpc('plt_fn_chat_responder_evento', {
    p_mensagem_id: mensagemId,
    p_resposta: resposta,
  })
  if (error) throw falha(error)
  return data as ResultadoEnquete
}

/** Quem criou e os administradores do grupo. Devolve a mensagem pronta. */
export async function editarEvento(mensagemId: number, nome: string, dados: DadosEvento): Promise<MensagemChat> {
  const { data, error } = await supabase.rpc('plt_fn_chat_editar_evento', {
    p_mensagem_id: mensagemId,
    p_nome: nome,
    p_dados: dados,
  })
  if (error) throw falha(error)
  return data as MensagemChat
}

export async function cancelarEvento(mensagemId: number): Promise<MensagemChat> {
  const { data, error } = await supabase.rpc('plt_fn_chat_cancelar_evento', { p_mensagem_id: mensagemId })
  if (error) throw falha(error)
  return data as MensagemChat
}
