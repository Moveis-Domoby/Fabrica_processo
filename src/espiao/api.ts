/**
 * SESSAO-75 · o modo espião (o mundo à parte dentro da produção).
 * As portas do banco (abrir, entrar, voltar, convidar, a lista) e as da função
 * do servidor (a conta temporária e "encerrar e apagar", que mexem em login e
 * em arquivo). Nenhuma leitura fica repetindo: cada uma é um clique.
 */
import { supabase } from '@/lib/supabase'
import { chamarAutenticacao } from '@/autenticacao/api'

export interface TesteAberto {
  id: string
  desde: string
  dentro: { id: string; nome: string; temporaria: boolean }[]
  convidados: string[]
  /** As linhas do teste, por tabela (quanto ele ocupa). */
  ocupa: Record<string, number>
  /** 24 h sem nenhuma gravação: a tela encerra sozinha. */
  esquecido: boolean
}

async function rpc<T>(nome: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(nome, args)
  if (error) throw new Error(error.message)
  return data as T
}

export const listarTestes = () => rpc<TesteAberto[]>('plt_fn_espiao_testes')
export const abrirTeste = () => rpc<string>('plt_fn_espiao_abrir')
export const entrarNoTeste = (teste: string) => rpc<null>('plt_fn_espiao_entrar', { p_teste: teste })
export const voltarAoReal = () => rpc<null>('plt_fn_espiao_voltar')
export const convidar = (teste: string, pessoa: string) => rpc<null>('plt_fn_espiao_convidar', { p_teste: teste, p_pessoa: pessoa })

export const criarContaDeTeste = (dados: { teste: string; nome: string; cargo_id: number; setores: number[] }) =>
  chamarAutenticacao<{ usuario: string; senha: string }>('espiao-conta', dados)

export const encerrarTeste = (teste: string) =>
  chamarAutenticacao<{ antes: Record<string, number>; depois: Record<string, number> }>('espiao-encerrar', { teste })

/** O total de linhas que o teste ocupa. */
export const totalOcupado = (ocupa: Record<string, number>) => Object.values(ocupa).reduce((a, b) => a + b, 0)
