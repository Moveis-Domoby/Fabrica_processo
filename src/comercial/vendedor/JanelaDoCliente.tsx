import { useInfiniteQuery } from '@tanstack/react-query'
import { BadgeEstado, Botao, Modal } from '@/componentes/ui'
import { abrirCliente, dataCheia, dataCurta, lugar, reais } from './api'
import type { PedidoDaJanela, RespostaJanela } from './api'
import { BotaoCopiar, NotaDaSituacao, SeloDoEstado } from './MeusClientes'

/**
 * SESSAO-83 · A janela do cliente (um toque, uma requisição): o nome, o lugar, o
 * telefone para copiar e os pedidos feitos COM ESTE vendedor, do mais novo para o
 * mais antigo ("Ver mais" de 20 em 20). O que a pessoa comprou com outro vendedor
 * não aparece nem se insinua. O telefone é só para copiar — nenhum botão de mensagem.
 */
export function JanelaDoCliente({ pessoa, vendedor, aoFechar }: { pessoa: string; vendedor: string | null; aoFechar: () => void }) {
  const q = useInfiniteQuery({
    queryKey: ['vendedor', 'cliente', vendedor, pessoa],
    queryFn: ({ pageParam }) => abrirCliente(pessoa, vendedor, pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (ultima: RespostaJanela) => (ultima.tem_mais ? ultima.antes : null),
  })
  const c = q.data?.pages[0]
  const pedidos = q.data?.pages.flatMap((p) => p.lista) ?? []
  return (
    <Modal aberto aoFechar={(v) => !v && aoFechar()} titulo={c?.cliente ?? 'Cliente'} descricao={c ? lugar(c.bairro, c.cidade) || undefined : undefined} tamanho="galpao">
      {q.isError && (
        <p role="alert" className="rounded-dm border border-danificado-borda bg-danificado-fundo p-3 text-sm text-danificado-texto">
          {(q.error as Error).message}
        </p>
      )}
      {q.isPending && <p className="text-sm text-texto-suave">Carregando…</p>}
      {c && (
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-borda pb-3 text-sm">
            <span className="rounded-dm border border-borda-forte">
              <BotaoCopiar telefone={c.telefone} nome={c.cliente} comTexto />
            </span>
            <span>
              <strong className="tabular-nums">{c.pedidos} {c.pedidos === 1 ? 'pedido' : 'pedidos'}</strong> <span className="text-texto-suave">com você</span>
            </span>
            <span>
              <strong className="tabular-nums">{reais(c.total)}</strong> <span className="text-texto-suave">no total</span>
            </span>
          </div>
          <ul className="flex flex-col divide-y divide-borda">
            {pedidos.map((p) => (
              <PedidoNaJanela key={p.chave} p={p} hoje={c.hoje} />
            ))}
          </ul>
          {q.hasNextPage && (
            <div>
              <Botao variante="secundaria" onClick={() => q.fetchNextPage()} carregando={q.isFetchingNextPage}>
                Ver mais
              </Botao>
            </div>
          )}
        </div>
      )}
    </Modal>
  )
}

function PedidoNaJanela({ p, hoje }: { p: PedidoDaJanela; hoje: string }) {
  return (
    <li className="flex flex-col gap-1.5 py-3">
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <strong className="tabular-nums">
          Pedido nº {p.numero} <span className="font-normal text-texto-suave">de {dataCheia(p.data)}</span>
        </strong>
        <strong className="tabular-nums">{reais(p.valor)}</strong>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {p.situacao ? (
          <>
            <SeloDoEstado estado={p.situacao.estado} />
            <NotaDaSituacao
              texto={[
                p.situacao.nota,
                // "Previsto para hoje, sai em 24/12" já diz o previsto
                p.prevista && !p.situacao.nota?.startsWith('Previsto') ? `Previsto ${dataCurta(p.prevista, hoje)}` : null,
              ].filter(Boolean).join(' · ')}
              destaque={p.situacao.destaque}
            />
          </>
        ) : p.estado === 'cancelado' ? (
          <BadgeEstado estado="danificado" rotulo="Cancelado" tamanho="sm" />
        ) : p.estado === 'devolvido' ? (
          <BadgeEstado estado="atencao" rotulo="Devolvido" tamanho="sm" />
        ) : (
          <>
            <BadgeEstado estado="neutro" rotulo="Entregue" tamanho="sm" />
            {p.entregue_dia && <span className="text-xs text-texto-suave">em {dataCurta(p.entregue_dia, hoje)}</span>}
          </>
        )}
      </div>
      <ul className="flex flex-col text-xs text-texto-suave">
        {p.itens.map((i, k) => (
          <li key={k}>{i}</li>
        ))}
      </ul>
    </li>
  )
}
