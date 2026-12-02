import { useQuery } from '@tanstack/react-query'
import type { QueryClient } from '@tanstack/react-query'

/**
 * SESSAO-68 (o dono, 02/12): as três chaves de Configurações → Chat —
 * Chamadas, Gravação e Avisos com o sistema fechado. Nascem desligadas; cada
 * uma só liga depois que a função do servidor confere a conta externa.
 * Desligada = nenhum botão, nenhum convite e nenhum pedaço baixado.
 *
 * Vêm na abertura do app (a mesma requisição de sempre — nada a mais): a
 * chave do cache é semeada lá e trocada no lugar quando o admin liga/desliga.
 * Sem a abertura (o banco de antes), tudo desligado.
 */
export interface RecursosChat {
  chamadas: boolean
  gravacao: boolean
  avisos: boolean
}

export const RECURSOS_DESLIGADOS: RecursosChat = { chamadas: false, gravacao: false, avisos: false }
export const CHAVE_RECURSOS_CHAT = ['chat-recursos'] as const

/** O que veio do banco (qualquer formato estranho = desligado). */
export function lerRecursos(bruto: unknown): RecursosChat {
  const r = (bruto ?? {}) as Partial<Record<keyof RecursosChat, unknown>>
  return { chamadas: r.chamadas === true, gravacao: r.gravacao === true, avisos: r.avisos === true }
}

/** O último retrato das chaves (para quem não é componente — o aviso do navegador). */
let atual: RecursosChat = RECURSOS_DESLIGADOS
export const recursosAgora = (): RecursosChat => atual

export function definirRecursos(clienteQuery: QueryClient, bruto: unknown): RecursosChat {
  const r = lerRecursos(bruto)
  atual = r
  clienteQuery.setQueryData(CHAVE_RECURSOS_CHAT, r)
  return r
}

/** As três chaves (nunca busca nada: só o que a abertura ou a Configuração gravou). */
export function useRecursosChat(): RecursosChat {
  const { data } = useQuery<RecursosChat>({
    queryKey: CHAVE_RECURSOS_CHAT,
    queryFn: () => RECURSOS_DESLIGADOS,
    enabled: false,
    staleTime: Infinity,
    initialData: undefined,
  })
  return data ?? RECURSOS_DESLIGADOS
}

export type RecursoChat = keyof RecursosChat
