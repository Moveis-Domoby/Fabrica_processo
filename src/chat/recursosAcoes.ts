import { supabase } from '@/lib/supabase'
import { mensagemDeErro } from './rede'
import { lerRecursos } from './recursos'
import type { RecursoChat, RecursosChat } from './recursos'

/**
 * SESSAO-68 — ligar e desligar as três chaves (só a tela de Configurações →
 * Chat usa). Mora fora de recursos.ts de propósito: o que o app inteiro lê
 * (as chaves) fica no pacote inicial; as ações, só no pedaço da Configuração.
 */
/** Desligar uma chave: o administrador, direto pelo banco (não depende de conta externa). */
export async function desligarRecurso(recurso: RecursoChat): Promise<RecursosChat> {
  const { data, error } = await supabase.rpc('plt_fn_chat_recurso_desligar', { p_recurso: recurso })
  if (error) throw new Error(mensagemDeErro(error.message))
  return lerRecursos(data)
}

/**
 * Ligar "Avisos com o sistema fechado": a função `chat-push` confere as chaves
 * dos avisos (existem e assinam) e só então liga no banco.
 */
export async function ligarAvisos(): Promise<RecursosChat> {
  const { data, error } = await supabase.functions.invoke('chat-push', { body: { acao: 'conferir' } })
  if (error) {
    let mensagem = 'Não deu para falar com o servidor. Confira a internet e tente de novo.'
    const contexto = (error as { context?: unknown }).context
    if (contexto instanceof Response) {
      try {
        const corpo = (await contexto.json()) as { erro?: string }
        if (corpo.erro) mensagem = mensagemDeErro(corpo.erro)
      } catch {
        /* sem corpo: fica a frase de rede */
      }
    }
    throw new Error(mensagem)
  }
  return lerRecursos((data as { recursos?: unknown } | null)?.recursos)
}

/** Ligar uma chave (cada uma pela função do servidor dela — carregada só no clique). */
export async function ligarRecurso(recurso: RecursoChat): Promise<RecursosChat> {
  if (recurso === 'chamadas') return (await import('./chamadas/conferirChave')).ligarChamadas()
  if (recurso === 'gravacao') return (await import('./chamadas/gravacao/conferirChave')).ligarGravacao()
  return ligarAvisos()
}
