import { useState } from 'react'
import { keepPreviousData, useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router'
import { Box, Check, Lightbulb } from 'lucide-react'
import { Botao, Campo, CaixaDeMarcar, useNotificacao } from '@/componentes/ui'
import { useDebouncedValue } from '@/comercial/hooks/useDebouncedValue'
import { Pode } from '@/permissoes/Pode'
import { enderecoDo3d, ligarProdutos, listarProdutosDoTiny, type ProdutoDoTiny } from '../api'
import { DetalheDoModelo } from './DetalheDoModelo'
import { Miniatura } from './comuns'

/**
 * A aba "Produtos do Tiny": os móveis ativos do Tiny da fábrica com o modelo
 * ligado ou "sem modelo" — e a SUGESTÃO pelo nome, que a pessoa confirma. A
 * sugestão nunca liga sozinha.
 */
export function AbaProdutosTiny() {
  const notificar = useNotificacao()
  const cliente = useQueryClient()
  const [texto, setTexto] = useState('')
  const busca = useDebouncedValue(texto, 350)
  const [semModelo, setSemModelo] = useState(false)
  const [aberto, setAberto] = useState<number | null>(null)

  const consulta = useInfiniteQuery({
    queryKey: ['modelos', 'produtos', busca, semModelo],
    queryFn: ({ pageParam }) => listarProdutosDoTiny({ busca, semModelo, cursor: pageParam }),
    initialPageParam: null as { descricao: string; id: number } | null,
    getNextPageParam: (ultima) => ultima.proximo ?? undefined,
    placeholderData: keepPreviousData,
  })
  const itens = consulta.data?.pages.flatMap((p) => p.itens) ?? []
  const contas = consulta.data?.pages[0]?.contas ?? null

  const confirmar = useMutation({
    mutationFn: (p: ProdutoDoTiny) => ligarProdutos(p.sugestao!.id, [p.tiny_id], true),
    onSuccess: async (_r, p) => {
      notificar({ titulo: 'Ligado', descricao: `${p.descricao} → ${p.sugestao!.nome}`, tom: 'perfeito' })
      await Promise.all([
        cliente.invalidateQueries({ queryKey: ['modelos', 'produtos'] }),
        cliente.invalidateQueries({ queryKey: ['modelos', 'lista'] }),
      ])
    },
    onError: (e) => notificar({ titulo: 'Não deu para ligar', descricao: e instanceof Error ? e.message : undefined, tom: 'danificado' }),
  })

  return (
    <div className="flex flex-col gap-4">
      {contas && (
        <p className="text-sm text-texto-suave" aria-live="polite">
          <strong className="text-texto tabular-nums">{contas.com_modelo.toLocaleString('pt-BR')}</strong>{' '}
          {contas.com_modelo === 1 ? 'móvel' : 'móveis'} com modelo ·{' '}
          <strong className="text-texto tabular-nums">{contas.sem_modelo.toLocaleString('pt-BR')}</strong> sem modelo
        </p>
      )}
      <div className="flex flex-col gap-3 rounded-dm-lg border border-borda bg-superficie p-4">
        <Campo rotulo="Buscar no Tiny" placeholder="Nome ou SKU" value={texto} onChange={(e) => setTexto(e.target.value)} />
        <CaixaDeMarcar rotulo="Só os sem modelo" marcada={semModelo} aoMudar={setSemModelo} />
      </div>

      {consulta.isError ? (
        <p className="rounded-dm-lg border border-danificado-forte bg-superficie p-4 text-sm text-danificado-forte">
          {consulta.error instanceof Error ? consulta.error.message : 'Não deu para carregar os produtos.'}
        </p>
      ) : consulta.isPending ? (
        <p className="text-sm text-texto-fraco">Carregando…</p>
      ) : itens.length === 0 ? (
        <p className="rounded-dm-lg border border-borda bg-superficie p-5 text-sm text-texto-suave">Nenhum móvel com esses filtros.</p>
      ) : (
        <>
          <ul className="flex flex-col overflow-hidden rounded-dm-lg border border-borda bg-superficie">
            {itens.map((p) => (
              <li key={p.tiny_id} className="flex flex-col gap-2 border-b border-borda px-4 py-3 last:border-b-0 sm:flex-row sm:items-center">
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <Miniatura caminho={p.imagem} nome={p.descricao} className="size-12" />
                  <div className="min-w-0">
                    <p className="font-medium break-words text-texto">{p.descricao}</p>
                    <p className="text-xs text-texto-suave">{p.codigo ? `SKU ${p.codigo}` : 'sem SKU'}</p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                  {p.modelo ? (
                    <>
                      <Botao variante="fantasma" onClick={() => setAberto(p.modelo!.id)}>
                        Modelo: {p.modelo.nome}
                      </Botao>
                      {/* SESSAO-89: o móvel ligado a um modelo com 3D */}
                      {p.modelo.tem_3d && (
                        <Link
                          to={enderecoDo3d(p.modelo.codigo)}
                          className="inline-flex min-h-toque-md items-center gap-2 rounded-dm border border-borda-forte bg-superficie px-3 text-sm font-medium text-texto hover:bg-superficie-sutil"
                        >
                          <Box aria-hidden className="size-4" />
                          Ver em 3D
                        </Link>
                      )}
                    </>
                  ) : p.sugestao ? (
                    <>
                      <span className="text-sm text-texto-suave">
                        <Lightbulb aria-hidden className="mr-1 inline size-4 align-[-2px]" />
                        Sem modelo · sugestão: <strong className="text-texto">{p.sugestao.nome}</strong>
                      </span>
                      <Pode permissao="produtos.modelos.ligar">
                        <Botao
                          variante="secundaria"
                          icone={<Check aria-hidden />}
                          carregando={confirmar.isPending && confirmar.variables?.tiny_id === p.tiny_id}
                          onClick={() => confirmar.mutate(p)}
                        >
                          Confirmar
                        </Botao>
                      </Pode>
                    </>
                  ) : (
                    <span className="text-sm text-texto-fraco">Sem modelo</span>
                  )}
                </div>
              </li>
            ))}
          </ul>
          {consulta.hasNextPage && (
            <Botao variante="secundaria" carregando={consulta.isFetchingNextPage} onClick={() => consulta.fetchNextPage()}>
              Ver mais
            </Botao>
          )}
        </>
      )}
      {aberto !== null && <DetalheDoModelo modeloId={aberto} aoFechar={() => setAberto(null)} />}
    </div>
  )
}
