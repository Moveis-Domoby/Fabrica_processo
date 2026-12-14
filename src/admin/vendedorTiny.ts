import { supabase } from '@/lib/supabase'

/**
 * SESSAO-82 · A pessoa ligada ao vendedor do Tiny (Configurações › Equipe): o
 * Painel do vendedor mostra inteiros os clientes dos pedidos com este código; os
 * outros, sem os dados. Grava o CÓDIGO do vendedor no Tiny, não o nome. Um por
 * pessoa e uma pessoa por código. O navegador não lê a coluna: só estas portas.
 */
export interface VendedorDoTiny {
  codigo: string
  nome: string
  pessoa_id: string | null
  pessoa: string | null
}

/** Os vendedores que aparecem nos pedidos (com o nome mais recente) e quem está ligado a cada um. */
export async function listarVendedoresTiny(): Promise<VendedorDoTiny[]> {
  const { data, error } = await supabase.rpc('plt_fn_vendedores_tiny')
  if (error) throw new Error(`Não deu para ler os vendedores do Tiny: ${error.message}`)
  return (data ?? []) as VendedorDoTiny[]
}

export async function ligarVendedorTiny(usuarioId: string, codigo: string | null): Promise<void> {
  const { error } = await supabase.rpc('plt_fn_pessoa_vendedor_tiny_definir', { p_usuario: usuarioId, p_codigo: codigo })
  if (error) throw new Error(error.message)
}
