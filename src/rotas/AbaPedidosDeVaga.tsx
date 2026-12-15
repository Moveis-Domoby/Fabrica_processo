import { Suspense, lazy, useEffect, useState } from 'react'
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Ban, Bookmark, CheckCircle2, Eye, Hourglass, MapPin, Plus, Trash2, Undo2, XCircle } from 'lucide-react'
import { Botao, Campo, Modal, Selecao, useNotificacao } from '@/componentes/ui'
import { cn } from '@/lib/cn'
import { usePermissao } from '@/permissoes/usePermissao'
import { comUnidade, diaCurto, marcarMeuGesto, quandoCurto, ROTULO_ESTADO_VAGA } from '@/comercial/vagas/api'
import { listarMotivos } from './api'
import {
  aprovarPedidoDeVaga,
  chaveDaSaida,
  desfazerReserva,
  detalheDoPedidoDeVaga,
  listarPedidosDeVaga,
  recusarPedidoDeVaga,
  saidaDaChave,
} from './pedidosDeVaga'
import type { DetalheDaVaga, FiltroVagas, SaidaAberta, VagaDaLista } from './pedidosDeVaga'

const MapaPino = lazy(() => import('./MapaPinoParada'))

const moeda = (v: number | null | undefined) =>
  v == null ? '' : Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
const nomeSaida = (s: { dia: string; caminhao_nome: string | null; rota: number }) =>
  `${diaCurto(s.dia)} · ${s.caminhao_nome ?? 'Caminhão'} · Saída ${s.rota}`
const OUTRO = 'outro'

const FILTROS: { valor: FiltroVagas; rotulo: string }[] = [
  { valor: 'aguardando', rotulo: 'Aguardando' },
  { valor: 'reservas', rotulo: 'Reservas' },
  { valor: 'todas', rotulo: 'Todos' },
]

/** O motivo da lista de recusa (Configurações › Utilitários) ou "Outro", com o texto. */
function EscolhaDoMotivo({
  motivo,
  aoMotivo,
  texto,
  aoTexto,
}: {
  motivo: string
  aoMotivo: (v: string) => void
  texto: string
  aoTexto: (v: string) => void
}) {
  const motivos = useQuery({ queryKey: ['motivos', 'vaga_recusa'], queryFn: () => listarMotivos('vaga_recusa') })
  return (
    <div className="flex flex-col gap-2">
      <Selecao
        rotulo="Motivo"
        placeholder={motivos.isPending ? 'Carregando…' : 'Escolha o motivo'}
        opcoes={[...(motivos.data ?? []).map((m) => ({ valor: String(m.id), rotulo: m.texto })), { valor: OUTRO, rotulo: 'Outro (escrever)' }]}
        valor={motivo || undefined}
        aoMudar={aoMotivo}
      />
      <Campo
        rotulo={motivo === OUTRO ? 'Qual o motivo?' : 'Observação (opcional)'}
        value={texto}
        onChange={(e) => aoTexto(e.target.value.slice(0, 200))}
      />
    </div>
  )
}

const motivoValido = (motivo: string, texto: string) => (motivo === OUTRO ? texto.trim().length >= 2 : motivo !== '')

/**
 * R2 (uma leitura por toque): depois de responder, relê só a lista que está na tela (ela
 * traz a contagem dos que aguardam, que atualiza o contador da aba) e esquece o detalhe
 * do pedido respondido (não se relê o que fechou).
 */
function useDepoisDeResponder() {
  const clienteQuery = useQueryClient()
  return (id: number) => {
    clienteQuery.removeQueries({ queryKey: ['vagas', 'detalhe', id] })
    void clienteQuery.invalidateQueries({ queryKey: ['vagas', 'lista'] })
  }
}

/** Aprovar (com troca de dia, caminhão ou saída) — a confirmação acima do limite vem do banco. */
function ModalAprovar({ d, aoFechar, aoResolvido }: { d: DetalheDaVaga; aoFechar: () => void; aoResolvido: () => void }) {
  const depois = useDepoisDeResponder()
  const notificar = useNotificacao()
  const atual = chaveDaSaida({ dia: d.dia, caminhao_id: d.caminhao_id, rota: d.rota })
  const [escolha, setEscolha] = useState(atual)
  const [confirmar, setConfirmar] = useState<{ passa_em: number } | null>(null)
  const opcoes = d.saidas.some((s) => chaveDaSaida(s) === atual)
    ? d.saidas
    : [{ dia: d.dia, caminhao_id: d.caminhao_id, caminhao_nome: d.vaga.caminhao_nome ?? 'Caminhão', rota: d.rota, limite: d.limite ?? 0 }, ...d.saidas]
  const aprovar = useMutation({
    mutationFn: (comConfirmacao: boolean) => {
      marcarMeuGesto()
      const s = saidaDaChave(escolha)!
      return aprovarPedidoDeVaga({ id: d.vaga.id, dia: s.dia, caminhaoId: s.caminhao_id, rota: s.rota, confirmar: comConfirmacao })
    },
    onSuccess: (r) => {
      if (!r.feito) {
        setConfirmar({ passa_em: r.passa_em })
        return
      }
      notificar({ tom: 'perfeito', titulo: 'Pedido de vaga aprovado', descricao: 'Virou reserva. O vendedor foi avisado.' })
      depois(d.vaga.id)
      aoResolvido()
    },
  })
  return (
    <Modal
      aberto
      aoFechar={(v) => !v && aoFechar()}
      titulo="Aprovar o pedido de vaga"
      descricao="Vira reserva. Dá para trocar o dia, o caminhão ou a saída antes de aprovar."
      rodape={
        <>
          <Botao variante="secundaria" onClick={aoFechar}>
            Voltar
          </Botao>
          {confirmar ? (
            <Botao icone={<CheckCircle2 />} carregando={aprovar.isPending} onClick={() => aprovar.mutate(true)}>
              Aprovar mesmo assim
            </Botao>
          ) : (
            <Botao icone={<CheckCircle2 />} carregando={aprovar.isPending} onClick={() => aprovar.mutate(false)}>
              Aprovar
            </Botao>
          )}
        </>
      }
    >
      <div className="flex flex-col gap-3 text-sm">
        <Selecao
          rotulo="Saída"
          opcoes={opcoes.map((s: SaidaAberta) => ({ valor: chaveDaSaida(s), rotulo: nomeSaida(s) }))}
          valor={escolha}
          aoMudar={(v) => {
            setEscolha(v)
            setConfirmar(null)
          }}
        />
        {confirmar && (
          <p className="rounded-dm border border-atencao-forte bg-atencao-fundo p-2 font-semibold text-atencao-texto" role="alert">
            Passa do limite em {comUnidade(confirmar.passa_em, d.unidade)}. Confirme para aprovar mesmo assim.
          </p>
        )}
        {aprovar.isError && (
          <p className="text-danificado-texto" role="alert">
            {aprovar.error.message}
          </p>
        )}
      </div>
    </Modal>
  )
}

/** Recusar: o motivo é obrigatório; até 3 sugestões de dia, caminhão e saída. */
function ModalRecusar({ d, aoFechar, aoResolvido }: { d: DetalheDaVaga; aoFechar: () => void; aoResolvido: () => void }) {
  const depois = useDepoisDeResponder()
  const notificar = useNotificacao()
  const [motivo, setMotivo] = useState('')
  const [texto, setTexto] = useState('')
  const [sugestoes, setSugestoes] = useState<string[]>([])
  const [nova, setNova] = useState('')
  const recusar = useMutation({
    mutationFn: () => {
      marcarMeuGesto()
      return recusarPedidoDeVaga({
        id: d.vaga.id,
        motivoId: motivo === OUTRO ? null : Number(motivo),
        texto: texto.trim() || null,
        sugestoes: sugestoes.map((c) => saidaDaChave(c)!),
      })
    },
    onSuccess: () => {
      notificar({ tom: 'perfeito', titulo: 'Pedido de vaga recusado', descricao: 'O vendedor foi avisado, com as sugestões.' })
      depois(d.vaga.id)
      aoResolvido()
    },
  })
  const porChave = new Map(d.saidas.map((s) => [chaveDaSaida(s), s]))
  return (
    <Modal
      aberto
      aoFechar={(v) => !v && aoFechar()}
      titulo="Recusar o pedido de vaga"
      descricao="Diga o motivo e, se quiser, sugira até 3 outras saídas: o vendedor aceita uma com um toque."
      rodape={
        <>
          <Botao variante="secundaria" onClick={aoFechar}>
            Voltar
          </Botao>
          <Botao variante="perigo" icone={<XCircle />} carregando={recusar.isPending} disabled={!motivoValido(motivo, texto)} onClick={() => recusar.mutate()}>
            Recusar
          </Botao>
        </>
      }
    >
      <div className="flex flex-col gap-3 text-sm">
        <EscolhaDoMotivo motivo={motivo} aoMotivo={setMotivo} texto={texto} aoTexto={setTexto} />
        <div className="flex flex-col gap-2">
          <span className="font-semibold text-texto">Sugerir outras saídas ({sugestoes.length} de 3)</span>
          {sugestoes.map((c) => (
            <span key={c} className="flex items-center justify-between gap-2 rounded-dm bg-superficie-sutil px-2 py-1">
              <span className="capitalize">{porChave.get(c) ? nomeSaida(porChave.get(c)!) : c}</span>
              <button
                type="button"
                className="toque-seguro inline-flex size-11 items-center justify-center text-danificado-texto"
                aria-label="Tirar a sugestão"
                onClick={() => setSugestoes((l) => l.filter((x) => x !== c))}
              >
                <Trash2 className="size-4" aria-hidden />
              </button>
            </span>
          ))}
          {sugestoes.length < 3 && (
            <div className="flex flex-wrap items-end gap-2">
              <div className="min-w-0 flex-1">
                <Selecao
                  rotulo="Saída sugerida"
                  placeholder="Escolha a saída"
                  opcoes={d.saidas.filter((s) => !sugestoes.includes(chaveDaSaida(s))).map((s) => ({ valor: chaveDaSaida(s), rotulo: nomeSaida(s) }))}
                  valor={nova || undefined}
                  aoMudar={setNova}
                />
              </div>
              <Botao
                variante="secundaria"
                className="min-h-11"
                icone={<Plus />}
                disabled={!nova}
                onClick={() => {
                  setSugestoes((l) => [...l, nova])
                  setNova('')
                }}
              >
                Sugerir
              </Botao>
            </div>
          )}
        </div>
        {recusar.isError && (
          <p className="text-danificado-texto" role="alert">
            {recusar.error.message}
          </p>
        )}
      </div>
    </Modal>
  )
}

/** Desfazer uma reserva aprovada: o motivo (a mesma lista) e o aviso ao vendedor. */
function ModalDesfazer({ v, aoFechar }: { v: VagaDaLista; aoFechar: () => void }) {
  const depois = useDepoisDeResponder()
  const notificar = useNotificacao()
  const [motivo, setMotivo] = useState('')
  const [texto, setTexto] = useState('')
  const desfazer = useMutation({
    mutationFn: () => {
      marcarMeuGesto()
      return desfazerReserva({ id: v.id, motivoId: motivo === OUTRO ? null : Number(motivo), texto: texto.trim() || null })
    },
    onSuccess: () => {
      notificar({ tom: 'perfeito', titulo: 'Reserva desfeita', descricao: 'O vendedor foi avisado.' })
      depois(v.id)
      aoFechar()
    },
  })
  return (
    <Modal
      aberto
      aoFechar={(x) => !x && aoFechar()}
      titulo="Desfazer a reserva"
      descricao={`A reserva de ${v.vendedor ?? 'vendedor'} em ${nomeSaida(v)} deixa de valer. O vendedor é avisado.`}
      rodape={
        <>
          <Botao variante="secundaria" onClick={aoFechar}>
            Voltar
          </Botao>
          <Botao variante="perigo" icone={<Undo2 />} carregando={desfazer.isPending} disabled={!motivoValido(motivo, texto)} onClick={() => desfazer.mutate()}>
            Desfazer
          </Botao>
        </>
      }
    >
      <EscolhaDoMotivo motivo={motivo} aoMotivo={setMotivo} texto={texto} aoTexto={setTexto} />
      {desfazer.isError && (
        <p className="mt-2 text-sm text-danificado-texto" role="alert">
          {desfazer.error.message}
        </p>
      )}
    </Modal>
  )
}

/** O detalhe (um toque): a saída com o pedido encaixado, com os nomes, a ocupação antes e depois e o pino. */
function ModalDetalhe({ v, podeResponder, aoFechar }: { v: VagaDaLista; podeResponder: boolean; aoFechar: () => void }) {
  const q = useQuery({ queryKey: ['vagas', 'detalhe', v.id], queryFn: () => detalheDoPedidoDeVaga(v.id) })
  const [acao, setAcao] = useState<'aprovar' | 'recusar' | null>(null)
  const d = q.data
  return (
    <Modal
      aberto
      aoFechar={(x) => !x && aoFechar()}
      titulo={`Pedido de vaga de ${v.vendedor ?? 'vendedor'}`}
      descricao={nomeSaida(v)}
      tamanho="tela"
      rodape={
        <>
          <Botao variante="secundaria" onClick={aoFechar}>
            Fechar
          </Botao>
          {podeResponder && v.estado === 'aguardando' && d && (
            <>
              <Botao variante="secundaria" icone={<XCircle />} onClick={() => setAcao('recusar')}>
                Recusar
              </Botao>
              <Botao icone={<CheckCircle2 />} onClick={() => setAcao('aprovar')}>
                Aprovar
              </Botao>
            </>
          )}
        </>
      }
    >
      <div className="flex flex-col gap-3 overflow-y-auto text-sm">
        {q.isPending && <p className="text-texto-suave">Carregando a saída…</p>}
        {q.isError && (
          <p className="text-danificado-texto" role="alert">
            {q.error.message}
          </p>
        )}
        {d && (
          <>
            <p className="tabular-nums text-texto">
              Hoje a saída tem {comUnidade(d.ocupado, d.unidade)}
              {d.limite != null ? ` de ${comUnidade(d.limite, d.unidade)}` : ''}. Com este pedido: {comUnidade(d.depois, d.unidade)}
              {d.passa_em > 0 ? ` — passa do limite em ${comUnidade(d.passa_em, d.unidade)}` : ' — cabe'}.
            </p>
            {(v.km_mais != null || v.min_mais != null) && (
              <p className="tabular-nums text-texto-suave">
                Pelas ruas (calculado na simulação): +{Number(v.km_mais ?? 0).toLocaleString('pt-BR')} km e +{v.min_mais ?? 0} min
              </p>
            )}
            <section className="rounded-dm border border-borda p-3">
              <h3 className="mb-1 font-semibold text-texto">A saída com o pedido encaixado (posição {d.posicao})</h3>
              <ol className="divide-y divide-borda">
                {[...d.paradas.filter((p) => p.posicao < d.posicao), null, ...d.paradas.filter((p) => p.posicao >= d.posicao)].map((p, i) =>
                  p === null ? (
                    <li key="novo" className="flex items-center gap-2 rounded-dm bg-info-fundo px-2 py-2 font-semibold text-info-texto">
                      <Bookmark className="size-4" aria-hidden /> Este pedido · {[v.bairro, v.cidade].filter(Boolean).join(', ')} · {comUnidade(v.carga, d.unidade)}
                    </li>
                  ) : (
                    <li key={i} className="flex flex-wrap items-center gap-2 py-2">
                      <span className="w-6 text-right font-semibold tabular-nums text-texto-suave">{p.posicao}</span>
                      <span className="flex-1 text-texto">
                        {p.tipo === 'outra' ? 'Outra parada' : `Nº ${p.numero} · ${p.cliente || 'Cliente sem nome'}`}
                        {p.bairro ? ` · ${[p.bairro, p.cidade].filter(Boolean).join(', ')}` : ''}
                      </span>
                      <span className="tabular-nums text-texto-suave">{comUnidade(p.volumes, d.unidade)}</span>
                    </li>
                  ),
                )}
              </ol>
              {d.reservas.length > 0 && (
                <ul className="mt-1 border-t border-dashed border-borda pt-1 text-texto-suave">
                  {d.reservas.map((r) => (
                    <li key={r.id}>
                      Reserva · {r.vendedor ?? 'vendedor'} · {comUnidade(r.volumes, d.unidade)} · {r.bairro}
                    </li>
                  ))}
                </ul>
              )}
            </section>
            <section className="flex flex-col gap-1">
              <h3 className="flex items-center gap-1 font-semibold text-texto">
                <MapPin className="size-4" aria-hidden /> {v.endereco} · {[v.bairro, v.cidade].filter(Boolean).join(', ')}
              </h3>
              <div className="h-56 overflow-hidden rounded-dm border border-borda">
                <Suspense fallback={<p className="p-2 text-texto-suave">Abrindo o mapa…</p>}>
                  <MapaPino latitude={v.latitude} longitude={v.longitude} aoMover={() => undefined} />
                </Suspense>
              </div>
            </section>
          </>
        )}
      </div>
      {acao === 'aprovar' && d && <ModalAprovar d={d} aoFechar={() => setAcao(null)} aoResolvido={aoFechar} />}
      {acao === 'recusar' && d && <ModalRecusar d={d} aoFechar={() => setAcao(null)} aoResolvido={aoFechar} />}
    </Modal>
  )
}

function CartaoDoPedido({
  v,
  unidade,
  podeResponder,
  aoVer,
  aoDesfazer,
}: {
  v: VagaDaLista
  unidade: string
  podeResponder: boolean
  aoVer: () => void
  aoDesfazer: () => void
}) {
  const depois = Number(v.ocupado) + Number(v.carga)
  const passa = v.limite != null && depois > Number(v.limite)
  return (
    <li className="flex flex-col gap-1.5 rounded-dm border border-borda bg-superficie p-3 text-sm">
      <span className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold capitalize text-texto">{nomeSaida(v)}</span>
        <span className={cn('inline-flex items-center gap-1 font-semibold', v.estado === 'aguardando' ? 'text-info-texto' : 'text-texto-suave')}>
          {v.estado === 'aguardando' ? <Hourglass className="size-4" aria-hidden /> : <Bookmark className="size-4" aria-hidden />}
          {ROTULO_ESTADO_VAGA[v.estado]}
        </span>
      </span>
      <span className="text-texto">
        {v.vendedor ?? 'Vendedor'} · pediu em {quandoCurto(v.criado_em)}
      </span>
      <span className="text-texto">
        {v.cliente_nome || 'Cliente sem nome'} · {v.endereco} · {[v.bairro, v.cidade].filter(Boolean).join(', ')}
      </span>
      <span className="text-texto-suave">{v.moveis.map((m) => `${m.quantidade}× ${m.nome}`).join(' · ')}</span>
      <span className="tabular-nums text-texto-suave">
        {comUnidade(v.carga, unidade)} · {moeda(v.valor)}
        {v.km_mais != null ? ` · +${Number(v.km_mais).toLocaleString('pt-BR')} km e +${v.min_mais ?? 0} min pelas ruas` : ''}
      </span>
      {v.estado === 'aguardando' && v.limite != null && (
        <span className={cn('tabular-nums font-semibold', passa ? 'text-danificado-texto' : 'text-perfeito-texto')}>
          A saída ficaria com {comUnidade(depois, unidade)} de {comUnidade(v.limite, unidade)}
          {passa ? ` — passa do limite em ${comUnidade(depois - Number(v.limite), unidade)}` : ''}
        </span>
      )}
      {v.estado === 'aprovada' && (
        <span className="text-texto-suave">
          {v.pedido ? `Ligada ao pedido Nº ${v.pedido.numero}` : v.validade_ate ? `Reserva até ${quandoCurto(v.validade_ate)}` : ''}
        </span>
      )}
      {v.motivo && <span className="text-texto-suave">Motivo: {v.motivo}</span>}
      <span className="flex flex-wrap gap-2">
        <Botao variante="secundaria" tamanho="sm" className="min-h-11" icone={<Eye />} onClick={aoVer}>
          {v.estado === 'aguardando' && podeResponder ? 'Ver e responder' : 'Ver a saída'}
        </Botao>
        {podeResponder && v.estado === 'aprovada' && (
          <Botao variante="secundaria" tamanho="sm" className="min-h-11" icone={<Ban />} onClick={aoDesfazer}>
            Desfazer a reserva
          </Botao>
        )}
      </span>
    </li>
  )
}

/**
 * SESSAO-82b · Rotas › Programação › aba "Pedidos de vaga": os pedidos dos
 * vendedores, paginados no servidor (cursor). Cada um com quem pediu, quando,
 * a saída, os móveis, os volumes, o valor e o endereço; o toque abre a saída com
 * o pedido encaixado (com os nomes), o pino e a ocupação depois — e Aprovar /
 * Recusar. A reserva aprovada se desfaz com o motivo.
 */
export function AbaPedidosDeVaga({ ativa }: { ativa: boolean }) {
  const { pode } = usePermissao()
  const [filtro, setFiltro] = useState<FiltroVagas>('aguardando')
  const [vendo, setVendo] = useState<VagaDaLista | null>(null)
  const [desfazendo, setDesfazendo] = useState<VagaDaLista | null>(null)
  const q = useInfiniteQuery({
    queryKey: ['vagas', 'lista', filtro],
    queryFn: ({ pageParam }) => listarPedidosDeVaga(filtro, pageParam),
    initialPageParam: null as number | null,
    getNextPageParam: (ultima) => (ultima.tem_mais ? (ultima.itens[ultima.itens.length - 1]?.id ?? null) : null),
    enabled: ativa,
  })
  const primeira = q.data?.pages[0]
  const itens = q.data?.pages.flatMap((p) => p.itens) ?? []
  const podeResponder = pode('rotas.vagas.responder') && (primeira?.pode_responder ?? false)
  const clienteQuery = useQueryClient()
  const aguardando = primeira?.aguardando
  useEffect(() => {
    if (aguardando !== undefined) clienteQuery.setQueryData(['vagas', 'contador'], aguardando)
  }, [aguardando, clienteQuery])
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Quais pedidos de vaga">
        {FILTROS.map((f) => (
          <button
            key={f.valor}
            type="button"
            role="radio"
            aria-checked={filtro === f.valor}
            onClick={() => setFiltro(f.valor)}
            className={cn(
              'min-h-11 rounded-dm border px-4 text-sm',
              filtro === f.valor ? 'border-acao bg-superficie-sutil font-semibold text-texto' : 'border-borda text-texto-suave',
            )}
          >
            {f.rotulo}
            {f.valor === 'aguardando' && primeira ? ` (${primeira.aguardando})` : ''}
          </button>
        ))}
      </div>
      {q.isPending && <p className="text-sm text-texto-suave">Carregando os pedidos de vaga…</p>}
      {q.isError && (
        <p className="text-sm text-danificado-texto" role="alert">
          {q.error.message}
        </p>
      )}
      {q.data && itens.length === 0 && (
        <p className="rounded-dm border border-borda bg-superficie p-4 text-sm text-texto-suave">
          {filtro === 'aguardando' ? 'Nenhum pedido de vaga aguardando.' : filtro === 'reservas' ? 'Nenhuma reserva valendo.' : 'Nenhum pedido de vaga ainda.'}
        </p>
      )}
      <ul className="grid grid-cols-1 gap-2 lg:grid-cols-2">
        {itens.map((v) => (
          <CartaoDoPedido
            key={v.id}
            v={v}
            unidade={primeira?.unidade ?? 'volumes'}
            podeResponder={podeResponder}
            aoVer={() => setVendo(v)}
            aoDesfazer={() => setDesfazendo(v)}
          />
        ))}
      </ul>
      {q.hasNextPage && (
        <Botao variante="fantasma" larguraTotal carregando={q.isFetchingNextPage} onClick={() => void q.fetchNextPage()}>
          Ver mais
        </Botao>
      )}
      {vendo && <ModalDetalhe v={vendo} podeResponder={podeResponder} aoFechar={() => setVendo(null)} />}
      {desfazendo && <ModalDesfazer v={desfazendo} aoFechar={() => setDesfazendo(null)} />}
    </div>
  )
}
