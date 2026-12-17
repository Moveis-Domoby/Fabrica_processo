import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNotificacao } from '@/componentes/ui'
import { supabase } from '@/lib/supabase'
import { removerAnexo } from '../janela/api'

/** Escolhe o anexo como capa, ou tira a capa (`anexoId` nulo). Repetir o toque não repete o fato. */
export async function definirCapa(cardId: number, anexoId: number | null, operadorId?: string | null): Promise<string> {
  const { data, error } = await supabase.rpc('plt_fn_card_capa', {
    p_card_id: cardId,
    p_anexo_id: anexoId,
    p_operador_id: operadorId ?? null,
  })
  if (error) throw new Error(error.message)
  return data as string
}

/** Os dois gestos dos anexos (a capa e o tirar) e o que cada um relê — a janela e o visualizador usam os mesmos. */
export function useGestosDoAnexo(cardId: number) {
  const notificar = useNotificacao()
  const cliente = useQueryClient()
  const reler = () =>
    Promise.all([
      cliente.invalidateQueries({ queryKey: ['card-anexos', cardId] }),
      cliente.invalidateQueries({ queryKey: ['card-janela', cardId] }),
      cliente.invalidateQueries({ queryKey: ['quadro'] }),
    ])
  const falhou = (titulo: string) => (e: unknown) =>
    notificar({ titulo, descricao: e instanceof Error ? e.message : undefined, tom: 'danificado' })
  const capa = useMutation({
    mutationFn: (anexoId: number | null) => definirCapa(cardId, anexoId),
    onSuccess: async (_r, anexoId) => {
      notificar({ titulo: anexoId === null ? 'Capa removida' : 'Capa do card trocada', tom: 'perfeito' })
      await reler()
    },
    onError: falhou('Não deu para mudar a capa'),
  })
  const tirar = useMutation({
    mutationFn: (anexoId: number) => removerAnexo(anexoId),
    onSuccess: async () => {
      notificar({ titulo: 'Anexo tirado do card', tom: 'perfeito' })
      await reler()
    },
    onError: falhou('Não deu para tirar'),
  })
  return { capa, tirar, reler }
}
