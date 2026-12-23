import { useState } from 'react'
import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query'
import { Box, Clock, Link2 } from 'lucide-react'
import { Botao, Campo } from '@/componentes/ui'
import { useDebouncedValue } from '@/comercial/hooks/useDebouncedValue'
import { cn } from '@/lib/cn'
import { ROTULO_FILTRO, listarModelos, type FiltroModelos } from '../api'
import { DetalheDoModelo } from './DetalheDoModelo'
import { quando } from '../formatar'
import { Miniatura, SituacaoDoModelo } from './comuns'

const FILTROS: FiltroModelos[] = ['esperando', 'aprovados', 'recusados', 'rascunhos', 'sem_produto', 'com_3d']

/** A aba "Modelos": a lista paginada no servidor por cursor (50 por vez), com busca e filtros. */
export function AbaModelos() {
  const [texto, setTexto] = useState('')
  const busca = useDebouncedValue(texto, 350)
  const [filtro, setFiltro] = useState<FiltroModelos | null>(null)
  const [aberto, setAberto] = useState<number | null>(null)

  const consulta = useInfiniteQuery({
    queryKey: ['modelos', 'lista', busca, filtro],
    queryFn: ({ pageParam }) => listarModelos(busca, filtro, pageParam),
    initialPageParam: null as { em: string; id: number } | null,
    getNextPageParam: (ultima) => ultima.proximo ?? undefined,
    placeholderData: keepPreviousData,
  })
  const itens = consulta.data?.pages.flatMap((p) => p.itens) ?? []
  const esperando = consulta.data?.pages[0]?.esperando ?? 0

  return (
    <div className="flex flex-col gap-4">
      {esperando > 0 && (
        <button
          type="button"
          onClick={() => setFiltro('esperando')}
          className="flex min-h-toque-md items-center gap-2 rounded-dm-lg border border-atencao-borda bg-atencao-fundo px-4 py-3 text-left text-atencao-texto"
        >
          <Clock aria-hidden className="size-5 shrink-0" />
          <span>
            <strong className="tabular-nums">{esperando}</strong>{' '}
            {esperando === 1 ? 'modelo esperando aprovação' : 'modelos esperando aprovação'}
          </span>
        </button>
      )}

      <div className="flex flex-col gap-3 rounded-dm-lg border border-borda bg-superficie p-4">
        <Campo rotulo="Buscar pelo nome" placeholder="ex.: balcão 3 portas" value={texto} onChange={(e) => setTexto(e.target.value)} />
        <div role="group" aria-label="Filtros" className="flex flex-wrap gap-2">
          {[null, ...FILTROS].map((f) => (
            <button
              key={f ?? 'todos'}
              type="button"
              aria-pressed={filtro === f}
              onClick={() => setFiltro(f)}
              className={cn(
                'min-h-toque-md rounded-full border px-4 text-sm font-medium',
                filtro === f ? 'border-transparent bg-acao text-acao-texto' : 'border-borda-forte bg-superficie text-texto hover:bg-superficie-sutil',
              )}
            >
              {f ? ROTULO_FILTRO[f] : 'Todos'}
            </button>
          ))}
        </div>
      </div>

      {consulta.isError ? (
        <p className="rounded-dm-lg border border-danificado-forte bg-superficie p-4 text-sm text-danificado-forte">
          {consulta.error instanceof Error ? consulta.error.message : 'Não deu para carregar os modelos.'}
        </p>
      ) : consulta.isPending ? (
        <p className="text-sm text-texto-fraco">Carregando…</p>
      ) : itens.length === 0 ? (
        <p className="rounded-dm-lg border border-borda bg-superficie p-5 text-sm text-texto-suave">
          Nenhum modelo com esses filtros.
        </p>
      ) : (
        <>
          <ul className="flex flex-col overflow-hidden rounded-dm-lg border border-borda bg-superficie" aria-busy={consulta.isFetching}>
            {itens.map((m) => (
              <li key={m.id} className="border-b border-borda last:border-b-0">
                <button
                  type="button"
                  onClick={() => setAberto(m.id)}
                  className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-superficie-sutil focus-visible:bg-superficie-sutil"
                >
                  <Miniatura caminho={m.foto} nome={m.nome} />
                  <span className="flex min-w-0 flex-1 flex-col gap-1">
                    <span className="font-medium break-words text-texto">{m.nome}</span>
                    <span className="text-xs text-texto-suave">
                      {m.linha ?? 'sem linha'} · {m.versao === 0 ? 'retrato da carga inicial' : `versão ${m.versao ?? '—'}`}
                      {m.versao_aprovada !== null && m.versao_aprovada !== m.versao ? ` (vale a ${m.versao_aprovada})` : ''}
                      {' · '}chegou {quando(m.chegou_em)}
                    </span>
                    <span className="flex flex-wrap items-center gap-2">
                      <SituacaoDoModelo situacao={m.situacao} />
                      {m.tem_3d && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-borda-forte px-2 py-0.5 text-xs font-semibold text-texto">
                          <Box aria-hidden className="size-3.5" />
                          3D
                        </span>
                      )}
                      <span className={cn('inline-flex items-center gap-1 text-xs', m.produtos_ligados ? 'text-texto' : 'text-texto-fraco')}>
                        <Link2 aria-hidden className="size-3.5" />
                        {m.produtos_ligados === 0
                          ? 'sem produto ligado'
                          : `${m.produtos_ligados} ${m.produtos_ligados === 1 ? 'produto ligado' : 'produtos ligados'}`}
                      </span>
                    </span>
                  </span>
                </button>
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
