import { supabase } from '@/lib/supabase'
import type { Setor } from './tipos'

/**
 * SESSAO-90 · a busca dos setores num arquivo pequeno: o menu (a casca) e a
 * bolinha de execução só precisam dela, e importar `kanban/api` inteiro (8 KB)
 * levava o resto do kanban para o pacote inicial. As telas do kanban continuam
 * importando de `@/kanban/api`, que reexporta daqui.
 */
export async function buscarSetores(incluirInativos = false): Promise<Setor[]> {
  let consulta = supabase
    .from('plt_setores')
    .select(
      'id, codigo, nome, papel_no_fluxo, ordem, ativo, limite_execucoes_por_pessoa, modo_delegacao, cor, ' +
        'qualidade_envio_tipos, qualidade_recebimento_tipos',
    )
    .order('ordem')
    .order('id')
  if (!incluirInativos) consulta = consulta.eq('ativo', true)
  const { data, error } = await consulta
  if (error) throw new Error(`Não deu para carregar os setores: ${error.message}`)
  if (data === null) throw new Error('Não deu para carregar os setores: o servidor não devolveu dados.')
  return data as unknown as Setor[]
}
