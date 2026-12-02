import { lerRecursos } from '../../recursos'
import type { RecursosChat } from '../../recursos'
import { pedirGravacao } from './servico'

/**
 * SESSAO-68 (o dono, 02/12): ligar a chave "Gravação" de Configurações → Chat.
 * Só liga se a função do servidor confirmar que a automação da gravação (o
 * n8n) está configurada e responde — senão, a mensagem humana dela volta como
 * erro. Devolve as três chaves já como ficaram no banco.
 */
export async function ligarGravacao(): Promise<RecursosChat> {
  const r = await pedirGravacao<{ recursos?: unknown }>({ acao: 'conferir_chave' })
  return lerRecursos(r?.recursos)
}
