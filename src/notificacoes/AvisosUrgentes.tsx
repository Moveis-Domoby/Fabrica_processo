import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertTriangle, CalendarClock, Check, ChevronUp, X } from 'lucide-react'
import { Botao, useNotificacao } from '@/componentes/ui'
import { LinkConversa } from '@/rotas/avisoEntrega/AvisosDaRota'
import { buscarAvisos, destinoRemarcar, fecharUrgente, lerUrgente, pedidoDoAviso, urgenteAberto } from './api'
import type { Aviso } from './api'

/** O foco do toque no aviso urgente do sino vem para cá. */
export const ID_AVISOS_URGENTES = 'avisos-urgentes'
/** A partir de 4, aparecem os 3 mais novos e "mais N" (provisória do dono, 17/12). */
const VISIVEIS = 3

const quando = (iso: string) =>
  new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
const diaMes = (iso: string) => iso.slice(0, 10).split('-').reverse().slice(0, 2).join('/')

/**
 * SESSAO-86 (o dono, 17/12): o AVISO URGENTE de quem remarca a entrega — um
 * cartão fixo no canto superior direito de qualquer tela (no celular, a largura
 * toda, no topo), que só sai quando a pessoa toca em "Li". Volta ao sair e
 * entrar, ao recarregar e em outro aparelho (a lista vem do banco). Lê o MESMO
 * cache do sino (nenhum pedido a mais — Lei §3); o aviso novo, o "Li" de outro
 * aparelho e a remarcação chegam pelo canal da pessoa, que o sino ouve.
 */
export function AvisosUrgentes({ usuarioId }: { usuarioId: string }) {
  const clienteQuery = useQueryClient()
  const notificar = useNotificacao()
  const navegar = useNavigate()
  const [todos, setTodos] = useState(false)
  // "Recolher" (provisória): a pilha vira uma pílula vermelha que CONTINUA no canto — não é "Li";
  // ao remarcar, ela recolhe sozinha para não cobrir a Programação; um aviso novo a abre de novo
  const [recolhido, setRecolhido] = useState(false)
  const [quantosViu, setQuantosViu] = useState(0)

  const { data: avisos = [] } = useQuery({
    queryKey: ['avisos', usuarioId],
    queryFn: () => buscarAvisos(usuarioId, 20),
    enabled: false,
    staleTime: Infinity,
  })
  const abertos = avisos.filter(urgenteAberto)

  // otimista: o cartão sai na hora; o banco confirma (e o sinal tira dos outros aparelhos)
  const tirar = (id: number, campo: 'lida_em' | 'fechada_em') =>
    clienteQuery.setQueryData<Aviso[]>(['avisos', usuarioId], (atual) =>
      atual?.map((a) => (a.id === id ? { ...a, [campo]: new Date().toISOString(), extra: null } : a)),
    )
  const desfazer = () => void clienteQuery.invalidateQueries({ queryKey: ['avisos', usuarioId] })
  const li = useMutation({
    mutationFn: lerUrgente,
    onMutate: (id) => tirar(id, 'lida_em'),
    onError: (e) => {
      desfazer()
      notificar({ titulo: 'Não deu para confirmar', descricao: e.message, tom: 'danificado' })
    },
    onSuccess: () => void clienteQuery.invalidateQueries({ queryKey: ['avisos', 'historico'] }),
  })
  const fechar = useMutation({
    mutationFn: fecharUrgente,
    onMutate: (id) => tirar(id, 'fechada_em'),
    onError: (e) => {
      desfazer()
      notificar({ titulo: 'Não deu para fechar', descricao: e.message, tom: 'danificado' })
    },
  })

  if (abertos.length !== quantosViu) {
    setQuantosViu(abertos.length)
    if (abertos.length > quantosViu) setRecolhido(false)
  }
  if (abertos.length === 0) return null
  const mostrar = todos ? abertos : abertos.slice(0, VISIVEIS)
  const resto = abertos.length - mostrar.length

  return (
    <section
      id={ID_AVISOS_URGENTES}
      tabIndex={-1}
      aria-label="Avisos urgentes"
      aria-live="assertive"
      // por cima do conteúdo, abaixo do painel do sino (58) e dos avisos passageiros (60)
      // o vão entre os cartões não segura o toque (o que está embaixo continua clicável)
      className="pointer-events-none fixed inset-x-2 top-12 z-[57] flex max-h-[calc(100dvh-3.5rem)] flex-col gap-2 overflow-y-auto outline-none sm:inset-x-auto sm:top-14 sm:right-3 sm:w-[24rem] [&>*]:pointer-events-auto"
    >
      {recolhido ? (
        <button
          type="button"
          onClick={() => setRecolhido(false)}
          className="inline-flex min-h-toque-md items-center gap-1.5 self-end rounded-full border-2 border-danificado-forte bg-danificado-fundo px-3 text-sm font-semibold text-danificado-texto shadow-lg"
        >
          <AlertTriangle aria-hidden className="size-4" />
          {abertos.length === 1 ? '1 aviso urgente' : `${abertos.length} avisos urgentes`}
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setRecolhido(true)}
          className="inline-flex min-h-9 items-center gap-1 self-end rounded-full border border-borda bg-superficie px-3 text-xs font-medium text-texto-suave shadow"
        >
          <ChevronUp aria-hidden className="size-4" />
          Recolher
        </button>
      )}
      {!recolhido && mostrar.map((aviso) => (
        <CartaoUrgente
          key={aviso.id}
          aviso={aviso}
          lendo={li.isPending && li.variables === aviso.id}
          aoLer={() => li.mutate(aviso.id)}
          aoFechar={() => fechar.mutate(aviso.id)}
          aoRemarcar={(numero) => {
            setRecolhido(true)
            navegar(destinoRemarcar(numero))
          }}
        />
      ))}
      {!recolhido && resto > 0 && (
        <button
          type="button"
          onClick={() => setTodos(true)}
          className="min-h-toque-md self-end rounded-dm border border-danificado-forte bg-superficie px-3 text-sm font-semibold text-danificado-texto shadow-lg"
        >
          mais {resto}
        </button>
      )}
      {!recolhido && todos && abertos.length > VISIVEIS && (
        <button
          type="button"
          onClick={() => setTodos(false)}
          className="min-h-toque-md self-end rounded-dm border border-borda bg-superficie px-3 text-sm font-medium text-texto-suave shadow-lg"
        >
          Mostrar só os 3 mais novos
        </button>
      )}
    </section>
  )
}

function CartaoUrgente({
  aviso,
  lendo,
  aoLer,
  aoFechar,
  aoRemarcar,
}: {
  aviso: Aviso
  lendo: boolean
  aoLer: () => void
  aoFechar: () => void
  aoRemarcar: (numero: number) => void
}) {
  const extra = aviso.extra ?? {}
  const numero = pedidoDoAviso(aviso)
  return (
    <article
      aria-label={`Urgente: ${aviso.titulo}`}
      className="rounded-dm-lg border-2 border-danificado-forte bg-superficie p-3 shadow-xl"
    >
      <header className="flex items-center gap-2">
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-danificado-fundo px-2 py-0.5 text-xs font-semibold text-danificado-texto">
          <AlertTriangle aria-hidden className="size-3.5" />
          Urgente
        </span>
        <span className="ml-auto shrink-0 text-xs text-texto-fraco tabular-nums">{quando(aviso.criada_em)}</span>
        {/* o "X" é só do super admin: o banco diz quem pode e a porta confere de novo */}
        {extra.pode_fechar && (
          <button
            type="button"
            onClick={aoFechar}
            aria-label="Fechar este aviso (sem marcar como lido)"
            title="Fechar (sem marcar como lido)"
            className="toque-seguro -my-1 -mr-1 inline-flex size-9 shrink-0 items-center justify-center rounded-dm text-texto-suave hover:bg-superficie-sutil hover:text-texto"
          >
            <X aria-hidden className="size-5" />
          </button>
        )}
      </header>
      <p className="mt-2 text-sm font-semibold text-texto">{aviso.titulo}</p>
      <p className="mt-0.5 text-sm text-texto-suave">{aviso.corpo}</p>
      {extra.remarcado && (
        <p className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-perfeito-texto">
          <CalendarClock aria-hidden className="size-4" />
          Remarcado para {diaMes(extra.remarcado.dia)}
          {extra.remarcado.por ? ` por ${extra.remarcado.por}` : ''}
        </p>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {extra.remarcar && extra.fora_da_rota && numero !== null && (
          <Botao tamanho="md" icone={<CalendarClock />} onClick={() => aoRemarcar(numero)}>
            Remarcar
          </Botao>
        )}
        {extra.conversa_id ? <LinkConversa id={extra.conversa_id} rotulo="Abrir a conversa" /> : null}
        <Botao tamanho="md" variante="secundaria" icone={<Check />} carregando={lendo} onClick={aoLer} className="ml-auto">
          Li
        </Botao>
      </div>
    </article>
  )
}
