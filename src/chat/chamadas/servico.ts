import { supabase } from '@/lib/supabase'
import { ouvirCanal, topicoDaPessoa } from '../canais'
import { mensagemDeErro } from '../rede'
import { registrarAtividade } from '@/logs/registro'
import type { RegistroAparelho } from './captura'
import type { ChamadaDaFuncao, LinhaHistorico, SinalChamada } from './tipos'

/**
 * Como o navegador fala com as chamadas (SESSAO-63): pela função do servidor
 * `chat-chamada` (iniciar/entrar devolvem a credencial numa resposta só) e
 * pelo canal PESSOAL que já existe (o evento 'chamada' — sem canal novo).
 * Injetável: a vitrine troca por um falso que fala entre abas.
 */
export interface RespostaConexao {
  chamada: ChamadaDaFuncao
  credencial: string
  servidor: string
}

export type PedidoChamada =
  | { acao: 'iniciar'; conversa_id: number; video: boolean; aparelho: string }
  | { acao: 'entrar'; chamada_id: number; aparelho: string }
  | { acao: 'recusar'; chamada_id: number }
  | { acao: 'encerrar'; chamada_id: number; motivo: 'sair' | 'cancelar' | 'sem_resposta' }
  // SESSAO-72: quem administra o grupo silencia (um ou todos) ou tira alguém da chamada
  | { acao: 'silenciar' | 'remover'; chamada_id: number; alvo: string }
  | { acao: 'silenciar_todos'; chamada_id: number }

export interface ServicoChamadas {
  pedir(pedido: Extract<PedidoChamada, { acao: 'iniciar' | 'entrar' }>): Promise<RespostaConexao>
  pedir(
    pedido: Extract<PedidoChamada, { acao: 'recusar' | 'encerrar' | 'silenciar' | 'remover' | 'silenciar_todos' }>,
  ): Promise<unknown>
  /** Ouve o evento 'chamada' do canal da pessoa; devolve a função de parar. */
  ouvir(eu: string, aoSinal: (s: SinalChamada) => void): () => void
  /**
   * SESSAO-85: a minha ligação mais recente (a mesma porta do histórico,
   * limite 1) — para conferir, depois de uma reprise, se aquela ligação ainda
   * está tocando para mim. Erro ou sem resposta = rejeita (a janela não abre).
   */
  ultimaChamada?(): Promise<LinhaHistorico | null>
  /**
   * SESSAO-85: o motivo de o microfone ou a câmera não ligar vai para o
   * registro de atividade que já existe (sem mídia, sem nome do aparelho).
   */
  registrar?(r: RegistroAparelho): void
}

const SEM_REDE = 'Sem conexão com a plataforma. Confira a internet e tente de novo.'

/**
 * Um pedido à função `chat-chamada`; o erro vira a frase humana que ela mandou
 * (SESSAO-68: passa pelo filtro — nada técnico ou em inglês chega à tela).
 */
export async function chamarFuncaoChamadas(corpo: Record<string, unknown>): Promise<unknown> {
  return pedirAFuncao(corpo as PedidoChamada)
}

async function pedirAFuncao(pedido: PedidoChamada): Promise<never> {
  const { data, error } = await supabase.functions.invoke('chat-chamada', { body: pedido })
  if (error) {
    let mensagem = SEM_REDE
    const contexto = (error as { context?: unknown }).context
    if (contexto instanceof Response) {
      try {
        const corpo = (await contexto.json()) as { erro?: string }
        if (corpo.erro) mensagem = mensagemDeErro(corpo.erro)
      } catch {
        /* resposta sem corpo: fica a mensagem de rede */
      }
    }
    throw new Error(mensagem)
  }
  return data as never
}

export const servicoReal: ServicoChamadas = {
  pedir: pedirAFuncao as ServicoChamadas['pedir'],
  ouvir: (eu, aoSinal) =>
    ouvirCanal(topicoDaPessoa(eu), (evento, dados, info) => {
      if (evento !== 'chamada') return
      aoSinal({
        ...(dados as unknown as SinalChamada),
        chamada_id: Number(dados.chamada_id),
        conversa_id: Number(dados.conversa_id),
        reprise: info.reprise,
      })
    }),
  ultimaChamada: async () => {
    const { data, error } = await supabase.rpc('plt_fn_chat_minhas_chamadas', { p_antes_id: null, p_limite: 1 })
    if (error) throw new Error(mensagemDeErro(error.message))
    const linha = ((data ?? []) as LinhaHistorico[])[0]
    return linha ? { ...linha, chamada_id: Number(linha.chamada_id), conversa_id: Number(linha.conversa_id) } : null
  },
  registrar: (r) => registrarAtividade('chat_chamada_aparelho', undefined, { ...r }),
}

/**
 * O histórico das chamadas (para a JUNÇÃO mostrar): por cursor, 30 por
 * página (teto 50 no banco). Só no clique — nenhuma tela lê isto ao abrir.
 */
export async function lerChamadasDaConversa(conversaId: number, antesId: number | null = null) {
  const { data, error } = await supabase.rpc('plt_fn_chat_chamadas', {
    p_conversa_id: conversaId,
    p_antes_id: antesId,
    p_limite: 30,
  })
  if (error) throw new Error(mensagemDeErro(error.message))
  return (data ?? []) as LinhaHistorico[]
}

export async function lerMinhasChamadas(antesId: number | null = null) {
  const { data, error } = await supabase.rpc('plt_fn_chat_minhas_chamadas', {
    p_antes_id: antesId,
    p_limite: 30,
  })
  if (error) throw new Error(mensagemDeErro(error.message))
  return (data ?? []) as LinhaHistorico[]
}
