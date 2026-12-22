import { useState } from 'react'
import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query'
import { Combine } from 'lucide-react'
import { Botao, Campo, Modal, useNotificacao } from '@/componentes/ui'
import { useDebouncedValue } from '@/comercial/hooks/useDebouncedValue'
import { cn } from '@/lib/cn'
import { listarModelos, unirModelos, type DetalheModelo } from '../api'
import { Miniatura } from './comuns'

/**
 * "Unir com um modelo que já existe": o FACTORY mandou com código novo um móvel
 * que já está aqui. Só na primeira versão do código novo. Os próximos envios com
 * o código novo caem no modelo escolhido.
 */
export function UnirModelo({
  modelo,
  aoFechar,
  aoUnir,
}: {
  modelo: DetalheModelo['modelo']
  aoFechar: () => void
  aoUnir: () => Promise<unknown>
}) {
  const notificar = useNotificacao()
  const [texto, setTexto] = useState(modelo.nome)
  const busca = useDebouncedValue(texto, 350)
  const [escolhido, setEscolhido] = useState<number | null>(null)
  const consulta = useQuery({
    queryKey: ['modelos', 'lista', 'unir', busca],
    queryFn: () => listarModelos(busca, null, null),
    placeholderData: keepPreviousData,
  })
  const unir = useMutation({
    mutationFn: (destino: number) => unirModelos(modelo.id, destino),
    onSuccess: async () => {
      notificar({ titulo: 'Modelos unidos', descricao: `O código ${modelo.codigo} passa a cair no modelo escolhido.`, tom: 'perfeito' })
      await aoUnir()
    },
    onError: (e) => notificar({ titulo: 'Não deu para unir', descricao: e instanceof Error ? e.message : undefined, tom: 'danificado' }),
  })
  const opcoes = (consulta.data?.itens ?? []).filter((m) => m.id !== modelo.id)

  return (
    <Modal
      aberto
      aoFechar={(aberto) => !aberto && aoFechar()}
      titulo="Unir com um modelo que já existe"
      descricao={`"${modelo.nome}" chegou com o código ${modelo.codigo}. Escolha o modelo que já está aqui e é o mesmo móvel.`}
      rodape={
        <>
          <Botao variante="secundaria" onClick={aoFechar}>
            Voltar
          </Botao>
          <Botao icone={<Combine aria-hidden />} disabled={escolhido === null} carregando={unir.isPending} onClick={() => escolhido && unir.mutate(escolhido)}>
            Unir
          </Botao>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        <Campo rotulo="Buscar o modelo" value={texto} onChange={(e) => setTexto(e.target.value)} />
        <ul role="radiogroup" aria-label="Modelos" className="flex max-h-[50vh] flex-col divide-y divide-borda overflow-y-auto rounded-dm border border-borda">
          {opcoes.length === 0 ? (
            <li className="px-3 py-2 text-sm text-texto-suave">{consulta.isPending ? 'Carregando…' : 'Nenhum modelo com esse nome.'}</li>
          ) : (
            opcoes.map((m) => (
              <li key={m.id}>
                <button
                  type="button"
                  role="radio"
                  aria-checked={escolhido === m.id}
                  onClick={() => setEscolhido(m.id)}
                  className={cn(
                    'flex min-h-toque-md w-full items-center gap-3 px-3 py-2 text-left',
                    escolhido === m.id ? 'bg-acao/20 font-semibold' : 'hover:bg-superficie-sutil',
                  )}
                >
                  <Miniatura caminho={m.foto} nome={m.nome} className="size-10" />
                  <span className="min-w-0 flex-1 break-words">
                    {m.nome}
                    <span className="block text-xs font-normal text-texto-suave">{m.linha ?? ''}</span>
                  </span>
                </button>
              </li>
            ))
          )}
        </ul>
      </div>
    </Modal>
  )
}
