import { useState } from 'react'
import { keepPreviousData, useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Box, CheckCheck, Clock, Link2 } from 'lucide-react'
import { Botao, CaixaDeMarcar, Campo, Modal, useNotificacao } from '@/componentes/ui'
import { useDebouncedValue } from '@/comercial/hooks/useDebouncedValue'
import { usePermissao } from '@/permissoes/usePermissao'
import { cn } from '@/lib/cn'
import { ROTULO_FILTRO, aprovarVersoes, listarModelos, type FiltroModelos } from '../api'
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
  // SESSAO-93: "Aprovar os selecionados" — só no filtro "Esperando aprovação", para quem aprova
  const podeAprovar = usePermissao().pode('produtos.modelos.aprovar')
  const [marcadas, setMarcadas] = useState<Set<number>>(new Set())
  const [confirmar, setConfirmar] = useState(false)
  const notificar = useNotificacao()
  const cliente = useQueryClient()

  const consulta = useInfiniteQuery({
    queryKey: ['modelos', 'lista', busca, filtro],
    queryFn: ({ pageParam }) => listarModelos(busca, filtro, pageParam),
    initialPageParam: null as { em: string; id: number } | null,
    getNextPageParam: (ultima) => ultima.proximo ?? undefined,
    placeholderData: keepPreviousData,
  })
  const itens = consulta.data?.pages.flatMap((p) => p.itens) ?? []
  const esperando = consulta.data?.pages[0]?.esperando ?? 0
  const escolhendo = filtro === 'esperando' && podeAprovar
  const pendentes = itens.filter((m) => m.pendente_id !== null).map((m) => m.pendente_id as number)
  const selecionadas = pendentes.filter((id) => marcadas.has(id))
  const trocar = (id: number, marcar: boolean) =>
    setMarcadas((atual) => {
      const novo = new Set(atual)
      if (marcar) novo.add(id)
      else novo.delete(id)
      return novo
    })
  const mudarFiltro = (f: FiltroModelos | null) => {
    setFiltro(f)
    setMarcadas(new Set())
  }
  const aprovarLote = useMutation({
    mutationFn: () => aprovarVersoes(selecionadas.slice(0, 100)),
    onSuccess: async (r) => {
      setConfirmar(false)
      setMarcadas(new Set())
      notificar({
        titulo: r.aprovadas === 1 ? '1 modelo aprovado' : `${r.aprovadas} modelos aprovados`,
        descricao: r.falhas.length
          ? `${r.falhas.length} não ${r.falhas.length === 1 ? 'foi' : 'foram'}: ${r.falhas[0].erro}`
          : 'Eles passam a valer para corte, custo e carga.',
        tom: r.falhas.length ? 'atencao' : 'perfeito',
      })
      await cliente.invalidateQueries({ queryKey: ['modelos'] })
    },
    onError: (e) => notificar({ titulo: 'Não deu para aprovar', descricao: e instanceof Error ? e.message : undefined, tom: 'danificado' }),
  })

  return (
    <div className="flex flex-col gap-4">
      {esperando > 0 && (
        <button
          type="button"
          onClick={() => mudarFiltro('esperando')}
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
              onClick={() => mudarFiltro(f)}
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
          {escolhendo && pendentes.length > 0 && (
            <div className="flex flex-wrap items-center gap-3 rounded-dm-lg border border-borda bg-superficie px-4 py-2">
              <CaixaDeMarcar
                className="w-auto"
                marcada={selecionadas.length === pendentes.length}
                aoMudar={(m) => setMarcadas(m ? new Set(pendentes) : new Set())}
                rotulo={`Marcar todos os ${pendentes.length} desta lista`}
              />
              <Botao
                className="ml-auto"
                icone={<CheckCheck aria-hidden />}
                disabled={selecionadas.length === 0}
                onClick={() => setConfirmar(true)}
              >
                Aprovar os selecionados{selecionadas.length ? ` (${selecionadas.length})` : ''}
              </Botao>
            </div>
          )}
          <ul className="flex flex-col overflow-hidden rounded-dm-lg border border-borda bg-superficie" aria-busy={consulta.isFetching}>
            {itens.map((m) => (
              <li key={m.id} className="flex items-stretch border-b border-borda last:border-b-0">
                {escolhendo && m.pendente_id !== null && (
                  <CaixaDeMarcar
                    className="w-auto shrink-0 items-center px-4"
                    marcada={marcadas.has(m.pendente_id)}
                    aoMudar={(x) => trocar(m.pendente_id as number, x)}
                    rotulo={<span className="sr-only">Selecionar {m.nome}</span>}
                  />
                )}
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

      <Modal
        aberto={confirmar}
        aoFechar={setConfirmar}
        titulo={`Aprovar ${selecionadas.length === 1 ? 'o modelo selecionado' : `os ${selecionadas.length} modelos selecionados`}?`}
        rodape={
          <>
            <Botao variante="secundaria" onClick={() => setConfirmar(false)}>
              Voltar
            </Botao>
            <Botao carregando={aprovarLote.isPending} onClick={() => aprovarLote.mutate()}>
              Aprovar
            </Botao>
          </>
        }
      >
        <p className="text-sm text-texto">
          Cada versão que espera passa a valer para corte, custo e carga, como no aprovar de um por um — e fica registrado
          quem aprovou. Onde já havia uma versão aprovada, ela é substituída.
          {selecionadas.length > 100 ? ' São aprovados 100 por vez: toque de novo para os que sobrarem.' : ''}
        </p>
      </Modal>
    </div>
  )
}
