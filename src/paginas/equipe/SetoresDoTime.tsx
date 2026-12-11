import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Check } from 'lucide-react'
import { Botao, CaixaDeMarcar, useNotificacao } from '@/componentes/ui'
import { supabase } from '@/lib/supabase'
import type { Setor } from '@/kanban/tipos'
import type { PessoaDaEquipe } from '@/permissoes/api'
import { Pode } from '@/permissoes/Pode'
import { usePermissao } from '@/permissoes/usePermissao'

/**
 * SESSAO-76c (B-047): quem PÕE E TIRA GENTE DOS SETORES sem editar o cadastro inteiro
 * (o Gestor) vê, na ficha de quem é do time dele, os setores que ELE gere — e marca
 * ou desmarca a pessoa ali. A regra do banco confere de novo (só nos setores que a
 * pessoa gere, nunca a marca de gestor) e recusa com a frase.
 */
export function SetoresDoTime({ pessoa, setores }: { pessoa: PessoaDaEquipe; setores: Setor[] }) {
  const { podeComoGestor } = usePermissao()
  const notificar = useNotificacao()
  const cliente = useQueryClient()
  const meus = setores.filter((s) => podeComoGestor('configuracoes.equipe.vinculos', s.id))
  const [marcados, setMarcados] = useState<Set<number>>(() => new Set(pessoa.setores.map((v) => v.setor_id)))

  const salvar = useMutation({
    mutationFn: async () => {
      const antes = new Set(pessoa.setores.map((v) => v.setor_id))
      for (const s of meus) {
        if (marcados.has(s.id) && !antes.has(s.id)) {
          const { error } = await supabase.from('plt_usuario_setores').insert({ usuario_id: pessoa.id, setor_id: s.id })
          if (error) throw new Error(error.message)
        } else if (!marcados.has(s.id) && antes.has(s.id)) {
          const { error } = await supabase.from('plt_usuario_setores').delete().eq('usuario_id', pessoa.id).eq('setor_id', s.id)
          if (error) throw new Error(error.message)
        }
      }
    },
    onSuccess: async () => {
      notificar({ titulo: `Setores de ${pessoa.nome} salvos`, tom: 'perfeito' })
      await cliente.invalidateQueries({ queryKey: ['equipe'] })
    },
    onError: (e) =>
      notificar({ titulo: 'Não deu para salvar os setores', descricao: e instanceof Error ? e.message : undefined, tom: 'danificado' }),
  })

  if (meus.length === 0) return null
  return (
    <Pode permissao="configuracoes.equipe.vinculos">
      <fieldset className="rounded-dm border border-borda p-3">
        <legend className="px-1 text-sm font-medium text-texto">
          Setores <span className="font-normal text-texto-fraco">(os que você gere)</span>
        </legend>
        <ul className="flex flex-col divide-y divide-borda">
          {meus.map((s) => (
            <li key={s.id} className="px-1">
              <CaixaDeMarcar
                rotulo={s.nome}
                marcada={marcados.has(s.id)}
                aoMudar={(v) => {
                  const novo = new Set(marcados)
                  if (v) novo.add(s.id)
                  else novo.delete(s.id)
                  setMarcados(novo)
                }}
              />
            </li>
          ))}
        </ul>
        <div className="mt-2 flex justify-end">
          <Botao tamanho="sm" icone={<Check />} carregando={salvar.isPending} onClick={() => salvar.mutate()}>
            Salvar setores
          </Botao>
        </div>
      </fieldset>
    </Pode>
  )
}
