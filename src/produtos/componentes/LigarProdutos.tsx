import { useState } from 'react'
import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query'
import { Link2 } from 'lucide-react'
import { Botao, CaixaDeMarcar, Campo, Modal, useNotificacao } from '@/componentes/ui'
import { useDebouncedValue } from '@/comercial/hooks/useDebouncedValue'
import { ligarProdutos, listarProdutosDoTiny } from '../api'

/**
 * "Ligar produtos": os móveis do Tiny SEM modelo, os mais parecidos com o nome
 * do modelo primeiro (as cores); a pessoa marca e liga vários de uma vez.
 */
export function LigarProdutos({
  modeloId,
  nomeModelo,
  aoFechar,
  aoLigar,
}: {
  modeloId: number
  nomeModelo: string
  aoFechar: () => void
  aoLigar: () => Promise<unknown>
}) {
  const notificar = useNotificacao()
  const [texto, setTexto] = useState('')
  const busca = useDebouncedValue(texto, 350)
  const [marcados, setMarcados] = useState<Set<number>>(new Set())
  const consulta = useQuery({
    queryKey: ['modelos', 'produtos', 'ligar', modeloId, busca],
    queryFn: () => listarProdutosDoTiny({ busca, semModelo: true, cursor: null, parecidoCom: modeloId, limite: 30 }),
    placeholderData: keepPreviousData,
  })
  const ligar = useMutation({
    mutationFn: () => ligarProdutos(modeloId, [...marcados]),
    onSuccess: async (r) => {
      notificar({ titulo: `${Number(r.ligados ?? 0)} produto(s) ligado(s)`, descricao: nomeModelo, tom: 'perfeito' })
      await aoLigar()
      aoFechar()
    },
    onError: (e) => notificar({ titulo: 'Não deu para ligar', descricao: e instanceof Error ? e.message : undefined, tom: 'danificado' }),
  })
  const alternar = (id: number) =>
    setMarcados((atual) => {
      const novo = new Set(atual)
      if (novo.has(id)) novo.delete(id)
      else novo.add(id)
      return novo
    })

  return (
    <Modal
      aberto
      aoFechar={(aberto) => !aberto && aoFechar()}
      titulo="Ligar produtos do Tiny"
      descricao={`Marque as cores de "${nomeModelo}". Só aparecem os móveis que ainda não têm modelo.`}
      rodape={
        <>
          <Botao variante="secundaria" onClick={aoFechar}>
            Voltar
          </Botao>
          <Botao icone={<Link2 aria-hidden />} disabled={marcados.size === 0} carregando={ligar.isPending} onClick={() => ligar.mutate()}>
            {marcados.size === 0 ? 'Ligar' : `Ligar ${marcados.size}`}
          </Botao>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        <Campo rotulo="Buscar no Tiny" placeholder="Nome ou SKU" value={texto} onChange={(e) => setTexto(e.target.value)} />
        {consulta.isPending ? (
          <p className="text-sm text-texto-fraco">Carregando…</p>
        ) : consulta.isError ? (
          <p className="text-sm text-danificado-forte">{(consulta.error as Error).message}</p>
        ) : consulta.data.itens.length === 0 ? (
          <p className="text-sm text-texto-suave">Nenhum móvel sem modelo com esse nome.</p>
        ) : (
          <ul className="flex max-h-[50vh] flex-col divide-y divide-borda overflow-y-auto rounded-dm border border-borda">
            {consulta.data.itens.map((p) => (
              <li key={p.tiny_id} className="px-3 py-1">
                <CaixaDeMarcar
                  rotulo={`${p.descricao}${p.codigo ? ` (SKU ${p.codigo})` : ''}`}
                  marcada={marcados.has(p.tiny_id)}
                  aoMudar={() => alternar(p.tiny_id)}
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </Modal>
  )
}
