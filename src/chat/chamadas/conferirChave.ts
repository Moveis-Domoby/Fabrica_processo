import { lerRecursos } from '../recursos'
import type { RecursosChat } from '../recursos'
import { chamarFuncaoChamadas } from './servico'

/**
 * SESSAO-68 — a chave "Chamadas" de Configurações → Chat. Ligar pede à função
 * `chat-chamada` que confira a conta das chamadas (os segredos existem e o
 * serviço responde); só então o banco liga. Devolve as três chaves novas — a
 * tela de Configurações grava no cache (definirRecursos). Erro = a frase
 * humana da função ("A conta das chamadas ainda não foi criada…").
 *
 * Arquivo pequeno de propósito: a tela de Configurações importa isto sem
 * baixar nada das chamadas (nem a biblioteca do LiveKit).
 */
export async function ligarChamadas(): Promise<RecursosChat> {
  const r = (await chamarFuncaoChamadas({ acao: 'conferir' })) as { recursos?: unknown }
  return lerRecursos(r?.recursos)
}
