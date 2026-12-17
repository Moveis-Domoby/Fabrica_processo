import { useState } from 'react'
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Ban, Bookmark, CalendarClock, CalendarPlus, CheckCircle2, Hourglass, Link2, RotateCcw, Undo2, XCircle } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Botao, Modal, useNotificacao } from '@/componentes/ui'
import { cn } from '@/lib/cn'
import { chaveDoGesto } from '@/rotas/api'
import { usePermissao } from '@/permissoes/usePermissao'
import {
  aceitarDataSugerida,
  cancelarPedidoDeVaga,
  comUnidade,
  diaCurto,
  ligarAoPedido,
  marcarMeuGesto,
  meusPedidosDeVaga,
  pedidosParaLigar,
  quandoCurto,
  ROTULO_ESTADO_VAGA,
  saidaOuDia,
} from './api'
import type { EstadoVaga, PedidoDeVaga } from './api'
import type { SimulacaoInicial } from './ModalSimular'

const moeda = (v: number | null | undefined) =>
  v == null ? '' : Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

/** Estado nunca só por cor: ícone + texto. */
const ESTADO: Record<EstadoVaga, { icone: LucideIcon; cor: string }> = {
  aguardando: { icone: Hourglass, cor: 'text-info-texto' },
  aprovada: { icone: Bookmark, cor: 'text-perfeito-texto' },
  recusada: { icone: XCircle, cor: 'text-danificado-texto' },
  vencida: { icone: CalendarClock, cor: 'text-atencao-texto' },
  cumprida: { icone: CheckCircle2, cor: 'text-perfeito-texto' },
  remarcada: { icone: RotateCcw, cor: 'text-atencao-texto' },
  desfeita: { icone: Undo2, cor: 'text-danificado-texto' },
  cancelada: { icone: Ban, cor: 'text-texto-suave' },
}

function SeloEstado({ estado }: { estado: EstadoVaga }) {
  const { icone: Icone, cor } = ESTADO[estado]
  return (
    <span className={cn('inline-flex items-center gap-1 text-sm font-semibold', cor)}>
      <Icone className="size-4" aria-hidden />
      {ROTULO_ESTADO_VAGA[estado]}
    </span>
  )
}

// SESSAO-82d: o pedido (ou a sugestão) só do dia aparece como "o dia (caminhão a definir)"
const saidaTexto = (s: { dia: string; caminhao_id: number | null; caminhao_nome: string | null; rota: number | null }) =>
  `${diaCurto(s.dia)} · ${saidaOuDia(s)}`

/** "Ligar ao pedido do Tiny": os pedidos dele, vivos e sem programação (uma requisição ao abrir). */
/** R2: o gesto relê só "Meus pedidos de vaga"; o calendário de trás relê uma vez, ao fechar. */
function useReler(aoMudar: () => void) {
  const clienteQuery = useQueryClient()
  return () => {
    aoMudar()
    void clienteQuery.invalidateQueries({ queryKey: ['vagas', 'minhas'] })
  }
}

function ModalLigar({ vaga, aoFechar, aoMudar }: { vaga: PedidoDeVaga; aoFechar: () => void; aoMudar: () => void }) {
  const notificar = useNotificacao()
  const reler = useReler(aoMudar)
  const q = useQuery({ queryKey: ['vagas', 'para-ligar', vaga.id], queryFn: () => pedidosParaLigar(vaga.id) })
  const ligar = useMutation({
    mutationFn: (pedidoId: number) => {
      marcarMeuGesto()
      return ligarAoPedido(vaga.id, pedidoId)
    },
    onSuccess: () => {
      notificar({ tom: 'perfeito', titulo: 'Reserva ligada ao pedido', descricao: 'Agora ela vale até o dia da entrega.' })
      reler()
      aoFechar()
    },
  })
  return (
    <Modal
      aberto
      aoFechar={(v) => !v && aoFechar()}
      titulo="Ligar ao pedido do Tiny"
      descricao={`A reserva de ${saidaTexto(vaga)} passa a valer para o pedido escolhido, até o dia da entrega.`}
      rodape={
        <Botao variante="secundaria" onClick={aoFechar}>
          Fechar
        </Botao>
      }
    >
      <div className="flex flex-col gap-2">
        {q.isPending && <p className="text-sm text-texto-suave">Buscando os seus pedidos…</p>}
        {q.isError && (
          <p className="text-sm text-danificado-texto" role="alert">
            {q.error instanceof Error ? q.error.message : 'Não deu para buscar os seus pedidos.'}
          </p>
        )}
        {q.data && !q.data.ligado && (
          <p className="text-sm text-atencao-texto">Peça ao administrador para ligar sua conta ao seu cadastro de vendedor no Tiny.</p>
        )}
        {q.data?.ligado && q.data.itens.length === 0 && (
          <p className="text-sm text-texto-suave">Nenhum pedido seu, vivo e sem programação, para ligar agora.</p>
        )}
        <ul className="flex flex-col gap-2">
          {q.data?.itens.map((p) => (
            <li key={p.pedido_id}>
              <button
                type="button"
                disabled={ligar.isPending}
                onClick={() => ligar.mutate(p.pedido_id)}
                className="flex min-h-11 w-full flex-col gap-0.5 rounded-dm border border-borda p-3 text-left text-sm hover:border-borda-forte focus-visible:outline focus-visible:outline-2"
              >
                <span className="font-semibold text-texto">
                  Nº {p.numero} · {p.cliente || 'Cliente sem nome'}
                </span>
                <span className="tabular-nums text-texto-suave">
                  {[p.bairro, p.cidade].filter(Boolean).join(', ')}
                  {p.data_prevista ? ` · previsto para ${diaCurto(p.data_prevista)}` : ''} · {comUnidade(p.volumes, q.data?.unidade ?? 'volumes')}
                </span>
              </button>
            </li>
          ))}
        </ul>
        {ligar.isError && (
          <p className="text-sm text-danificado-texto" role="alert">
            {ligar.error instanceof Error ? ligar.error.message : 'Não deu para ligar.'}
          </p>
        )}
      </div>
    </Modal>
  )
}

function CartaoDaVaga({
  v,
  podeMexer,
  aoLigar,
  aoPedirOutra,
  aoMudar,
}: {
  v: PedidoDeVaga
  podeMexer: boolean
  aoLigar: (v: PedidoDeVaga) => void
  aoPedirOutra: (v: PedidoDeVaga) => void
  aoMudar: () => void
}) {
  const notificar = useNotificacao()
  const reler = useReler(aoMudar)
  const [chave] = useState(() => chaveDoGesto())
  const cancelar = useMutation({
    mutationFn: () => {
      marcarMeuGesto()
      return cancelarPedidoDeVaga(v.id)
    },
    onSuccess: reler,
  })
  const aceitar = useMutation({
    mutationFn: (indice: number) => {
      marcarMeuGesto()
      return aceitarDataSugerida(v.id, indice, chave)
    },
    onSuccess: (r) => {
      notificar(
        r.estado === 'aprovada'
          ? { tom: 'perfeito', titulo: 'Vaga reservada', descricao: 'A data sugerida ainda cabia: virou reserva.' }
          : { tom: 'atencao', titulo: 'Pedido de vaga enviado', descricao: 'A data sugerida não cabe mais: a logística vai avaliar de novo.' },
      )
      reler()
    },
  })
  const erro = cancelar.error ?? aceitar.error
  // R2: a recusa que já tem um pedido seguinte não oferece aceitar nem pedir de novo
  const seguiu = v.estado === 'recusada' && !!v.tem_seguinte
  return (
    <li className="flex flex-col gap-1.5 rounded-dm border border-borda bg-superficie p-3 text-sm">
      <span className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold capitalize text-texto">{saidaTexto(v)}</span>
        <SeloEstado estado={v.estado} />
      </span>
      <span className="text-texto">
        {v.cliente_nome || 'Cliente sem nome'} · {[v.bairro, v.cidade].filter(Boolean).join(', ')}
      </span>
      <span className="text-texto-suave">{v.moveis.map((m) => `${m.quantidade}× ${m.nome}`).join(' · ')}</span>
      <span className="tabular-nums text-texto-suave">
        {comUnidade(v.carga, v.unidade)} · {moeda(v.valor)} · pedido em {quandoCurto(v.criado_em)}
      </span>

      {v.estado === 'aprovada' &&
        (v.pedido ? (
          <span className="text-perfeito-texto">Ligada ao pedido Nº {v.pedido.numero}: vale até o dia da entrega.</span>
        ) : (
          v.validade_ate && <span className="text-texto">Reserva até {quandoCurto(v.validade_ate)}. Ligue o pedido do Tiny para valer até o dia.</span>
        ))}
      {v.estado === 'vencida' && <span className="text-atencao-texto">A reserva venceu e não segura mais a vaga.</span>}
      {(v.estado === 'cumprida' || v.estado === 'remarcada') && v.programacao && (
        <span className="text-texto-suave">
          {v.estado === 'cumprida' ? 'Programado na saída reservada' : 'Programado em outra saída'}: {diaCurto(v.programacao.dia)} · Saída{' '}
          {v.programacao.rota}
        </span>
      )}
      {(v.estado === 'recusada' || v.estado === 'desfeita') && v.motivo && <span className="text-texto">Motivo: {v.motivo}</span>}

      {podeMexer && v.estado === 'aguardando' && (
        <Botao variante="secundaria" tamanho="sm" className="min-h-11 self-start" icone={<Ban />} carregando={cancelar.isPending} onClick={() => cancelar.mutate()}>
          Cancelar
        </Botao>
      )}
      {podeMexer && v.estado === 'aprovada' && !v.pedido && (
        <Botao variante="secundaria" tamanho="sm" className="min-h-11 self-start" icone={<Link2 />} onClick={() => aoLigar(v)}>
          Ligar ao pedido do Tiny
        </Botao>
      )}
      {seguiu && <span className="font-semibold text-texto">Data aceita: veja o pedido novo.</span>}
      {!seguiu && v.estado === 'recusada' && v.sugestoes.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <span className="text-texto-suave">A logística sugeriu:</span>
          {v.sugestoes.map((s, i) => (
            <span key={`${s.dia}-${s.caminhao_id}-${s.rota}`} className="flex flex-wrap items-center gap-2">
              <span className="font-semibold capitalize text-texto">{saidaTexto(s)}</span>
              {podeMexer && (
                <Botao tamanho="sm" className="min-h-11" icone={<CheckCircle2 />} carregando={aceitar.isPending && aceitar.variables === i} onClick={() => aceitar.mutate(i)}>
                  Aceitar esta data
                </Botao>
              )}
            </span>
          ))}
        </div>
      )}
      {podeMexer && !seguiu && v.estado === 'recusada' && (
        <Botao variante="secundaria" tamanho="sm" className="min-h-11 self-start" icone={<CalendarPlus />} onClick={() => aoPedirOutra(v)}>
          Pedir outra data
        </Botao>
      )}
      {erro && (
        <span className="text-danificado-texto" role="alert">
          {erro instanceof Error ? erro.message : 'Não deu.'}
        </span>
      )}
    </li>
  )
}

/**
 * SESSAO-82b · "Meus pedidos de vaga" — abre no toque (dado escondido só no
 * clique), paginado no servidor por cursor: "Ver mais" busca só a próxima página.
 * Todos os estados: aguardando (Cancelar), reservada (Ligar ao pedido do Tiny),
 * recusada (Aceitar esta data · Pedir outra data), vencida, cumprida, remarcada,
 * desfeita e cancelada. "Vencida" vem calculada do banco (sem relógio).
 */
export function MeusPedidosDeVaga({
  vendedor,
  aoFechar,
  aoPedirOutra,
}: {
  vendedor: string | null
  aoFechar: () => void
  aoPedirOutra: (inicial: SimulacaoInicial) => void
}) {
  const { pode } = usePermissao()
  const clienteQuery = useQueryClient()
  const [ligando, setLigando] = useState<PedidoDeVaga | null>(null)
  // R2: o calendário de trás relê uma vez só, ao fechar — e só se algo mudou aqui
  const [mudou, setMudou] = useState(false)
  const fechar = () => {
    if (mudou) {
      void clienteQuery.invalidateQueries({ queryKey: ['vagas', 'painel'] })
      void clienteQuery.invalidateQueries({ queryKey: ['vagas', 'dia'], refetchType: 'none' })
    }
    aoFechar()
  }
  const aoMudar = () => setMudou(true)
  const q = useInfiniteQuery({
    queryKey: ['vagas', 'minhas', vendedor],
    queryFn: ({ pageParam }) => meusPedidosDeVaga(vendedor, pageParam),
    initialPageParam: null as number | null,
    getNextPageParam: (ultima) => (ultima.tem_mais ? (ultima.itens[ultima.itens.length - 1]?.id ?? null) : null),
  })
  const itens = q.data?.pages.flatMap((p) => p.itens) ?? []
  const meus = q.data?.pages[0]?.meus ?? false
  const podeMexer = meus && pode('comercial.painel_vendedor.pedir_vaga')
  return (
    <Modal
      aberto
      aoFechar={(v) => !v && fechar()}
      titulo="Meus pedidos de vaga"
      descricao="Os pedidos de vaga mandados para a logística e as reservas aprovadas."
      tamanho="tela"
      rodape={
        <Botao variante="secundaria" onClick={fechar}>
          Fechar
        </Botao>
      }
    >
      <div className="flex flex-col gap-2 overflow-y-auto">
        {q.isPending && <p className="text-sm text-texto-suave">Carregando…</p>}
        {q.isError && (
          <p className="text-sm text-danificado-texto" role="alert">
            {q.error instanceof Error ? q.error.message : 'Não deu para abrir os pedidos de vaga.'}
          </p>
        )}
        {q.data && itens.length === 0 && (
          <p className="text-sm text-texto-suave">Nenhum pedido de vaga ainda. Simule um pedido e toque em "Pedir esta vaga".</p>
        )}
        <ul className="flex flex-col gap-2">
          {itens.map((v) => (
            <CartaoDaVaga
              key={v.id}
              v={v}
              podeMexer={podeMexer}
              aoLigar={setLigando}
              aoMudar={aoMudar}
              aoPedirOutra={(x) =>
                aoPedirOutra({
                  anteriorId: x.id,
                  endereco: x.endereco,
                  bairro: x.bairro,
                  cidade: x.cidade,
                  latitude: x.latitude,
                  longitude: x.longitude,
                  moveis: x.moveis,
                  valor: Number(x.valor),
                  cliente: x.cliente_nome,
                  observacao: x.observacao,
                })
              }
            />
          ))}
        </ul>
        {q.hasNextPage && (
          <Botao variante="fantasma" larguraTotal carregando={q.isFetchingNextPage} onClick={() => void q.fetchNextPage()}>
            Ver mais
          </Botao>
        )}
      </div>
      {ligando && <ModalLigar vaga={ligando} aoFechar={() => setLigando(null)} aoMudar={aoMudar} />}
    </Modal>
  )
}
