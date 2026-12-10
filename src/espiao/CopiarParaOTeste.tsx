import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Copy } from 'lucide-react'
import { Botao, useNotificacao } from '@/componentes/ui'
import { supabase } from '@/lib/supabase'

/**
 * SESSAO-75 · "Copiar para o teste": dentro do modo espião, o card real é só para
 * olhar; a cópia (marcada, no mesmo setor, apontando para o real) é a que se mexe.
 * Nunca vai ao Tiny. Um clique = uma ida ao banco.
 */
export function CopiarParaOTeste({ cardId, pedido }: { cardId: number; pedido: boolean }) {
  const notificar = useNotificacao()
  const cliente = useQueryClient()
  const copiar = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc('plt_fn_espiao_copiar', { p_card_id: cardId })
      if (error) throw new Error(error.message)
      return data as number[]
    },
    onSuccess: async (ids) => {
      notificar({
        titulo: ids.length === 1 ? 'Cópia criada no teste' : `${ids.length} cópias criadas no teste`,
        descricao: 'Ela está no mesmo setor, com "Cópia do teste" no nome. O card real não muda.',
        tom: 'perfeito',
      })
      await cliente.invalidateQueries()
    },
    onError: (e) => notificar({ titulo: 'Não deu para copiar', descricao: e instanceof Error ? e.message : undefined, tom: 'danificado' }),
  })
  return (
    <section
      aria-label="Copiar para o teste"
      className="flex flex-col gap-2 rounded-dm-lg border-2 border-espiao-borda bg-card p-3 sm:flex-row sm:items-center sm:justify-between"
    >
      <p className="text-sm text-texto">
        Modo espião: este card é real e fica só para olhar. Para testar com ele, faça uma cópia
        {pedido ? ' (vão todas as unidades do pedido)' : ''}.
      </p>
      <Botao variante="secundaria" tamanho="sm" icone={<Copy />} carregando={copiar.isPending} onClick={() => copiar.mutate()}>
        Copiar para o teste
      </Botao>
    </section>
  )
}
