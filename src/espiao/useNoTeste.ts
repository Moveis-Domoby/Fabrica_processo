import { useContext } from 'react'
import { ContextoSessao } from '@/autenticacao/sessao-contexto'

/** SESSAO-75: a frase dos botões que mandariam algo para fora, dentro de um teste. */
export const FRASE_NAO_SAI = 'No teste, isto não sai do sistema'

/**
 * SESSAO-75: a pessoa está dentro de um teste do modo espião? (Sem a sessão em
 * volta — uma tela solta nos testes — responde "não".)
 */
export function useNoTeste(): boolean {
  return Boolean(useContext(ContextoSessao)?.perfil?.espiao)
}
