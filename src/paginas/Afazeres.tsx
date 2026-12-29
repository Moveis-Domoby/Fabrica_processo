import { lazy, Suspense, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  ChartColumn,
  CheckCircle2,
  ClipboardList,
  Eye,
  EyeOff,
  ListChecks,
  Plus,
  Timer,
} from 'lucide-react'
import { Abas, Botao, Campo, Modal, Selecao, useNotificacao, type Aba } from '@/componentes/ui'
import { CabecalhoDaTela } from '@/componentes/CabecalhoDaTela'
import { cn } from '@/lib/cn'
import { useSessao } from '@/autenticacao/sessao-contexto'
import { buscarSetores } from '@/kanban/api'
import { rotaDoSetor } from '@/navegacao/rotas'
import { formatarDuracao, formatarDuracaoMs, useAgora } from '@/kanban/tempo'
import { usePedidosDosCards } from '@/kanban/componentes/usePedidosDosCards'
import {
  criarTarefa,
  ehTarefaPessoal,
  msTempoTarefa,
  tarefaRodando,
} from '@/afazeres/api'
import type { Tarefa } from '@/afazeres/api'
import { useMeuTrabalho } from '@/afazeres/meuTrabalho'
import type { Card, PedidoResumo } from '@/kanban/tipos'
import { ModalTarefa } from '@/afazeres/ModalTarefa'
import { rotuloOrigemCard } from '@/kanban/rotulos'
import { useMeuTrabalhoAoVivo } from '@/lib/aoVivo'
import { sugestaoDaTarefa } from '@/tech/regras'
import { useAbrirSugestao } from '@/tech/abrirSugestao'
import { pode } from '@/permissoes/motor'
import { useRegistrarAba } from '@/navegacao/registrarAba'

/**
 * Meus afazeres (SESSAO-12/D-34 · SESSAO-23): cards COMPACTOS — clicar na
 * demanda abre o preview (ModalTarefa) com tudo: iniciar/parar o tempo,
 * editar, concluir, subtarefas e privacidade (pedido do dono, 23/09 — nada de
 * expansão na tela). A visão da liderança virou a filha "Afazeres do time".
 */
const NENHUM_CARD: Card[] = []
const NENHUMA_TAREFA: Tarefa[] = []

// ↪️ SESSAO-98 (o dono, 28/12): a tela Dashboards › Meu desempenho virou a aba
// "Meu desempenho" daqui — um pedaço próprio, baixado (e lido) só quando a aba abre.
const AbaMeuDesempenho = lazy(() =>
  import('./afazeres/AbaMeuDesempenho').then((m) => ({ default: m.AbaMeuDesempenho })),
)
type AbaAfazeres = 'afazeres' | 'meu-desempenho'
const ABA_MEU_DESEMPENHO: AbaAfazeres = 'meu-desempenho'

/**
 * SESSAO-98: Meus afazeres em duas abas — "Afazeres" (a de sempre, a que abre) e
 * "Meu desempenho" (só para quem tem a permissão dele; quem não tem nem vê a aba).
 * A aba vai no endereço (`?aba=meu-desempenho`); cada uma faz só a leitura dela.
 */
export function Afazeres() {
  const { perfil } = useSessao()
  const [parametros, setParametros] = useSearchParams()
  const [modalNova, setModalNova] = useState(false)
  const veDesempenho = pode(perfil, 'dashboards.meu_desempenho.ver')
  const aba: AbaAfazeres =
    veDesempenho && parametros.get('aba') === ABA_MEU_DESEMPENHO ? ABA_MEU_DESEMPENHO : 'afazeres'
  useRegistrarAba('/inicio/afazeres', aba === ABA_MEU_DESEMPENHO ? aba : null)

  if (!perfil) return null

  const abas: Aba<AbaAfazeres>[] = [
    { valor: 'afazeres', rotulo: 'Afazeres', icone: <ListChecks aria-hidden /> },
    { valor: ABA_MEU_DESEMPENHO, rotulo: 'Meu desempenho', icone: <ChartColumn aria-hidden /> },
  ]

  return (
    <div className="flex flex-col gap-4">
      <CabecalhoDaTela
        titulo="Meus afazeres"
        rotuloAjuda="Como funcionam os afazeres"
        ajuda={
          <>
            O que está sob a sua responsabilidade. Toque numa demanda para ver e agir — tempo,
            subtarefas, edição e conclusão, tudo no mesmo lugar.
            {veDesempenho && ' Na aba "Meu desempenho", os seus números — só você vê.'}
          </>
        }
      >
        {aba === 'afazeres' && (
          <Botao icone={<Plus />} onClick={() => setModalNova(true)}>
            Nova tarefa
          </Botao>
        )}
      </CabecalhoDaTela>

      {veDesempenho && (
        <Abas
          rotulo="Partes de Meus afazeres"
          idBase="afazeres"
          abas={abas}
          valor={aba}
          aoMudar={(valor) => {
            const novos = new URLSearchParams(parametros)
            if (valor === 'afazeres') novos.delete('aba')
            else novos.set('aba', valor)
            setParametros(novos, { replace: true })
          }}
        />
      )}

      <div
        role={veDesempenho ? 'tabpanel' : undefined}
        id={veDesempenho ? 'afazeres-painel' : undefined}
        aria-labelledby={veDesempenho ? `afazeres-aba-${aba}` : undefined}
        className="flex flex-col gap-4"
      >
        {aba === ABA_MEU_DESEMPENHO ? (
          <Suspense fallback={<p className="text-sm text-texto-suave">Carregando…</p>}>
            <AbaMeuDesempenho />
          </Suspense>
        ) : (
          <ListaDeAfazeres modalNova={modalNova} aoFecharNova={() => setModalNova(false)} />
        )}
      </div>
    </div>
  )
}

/** A aba "Afazeres": os cards e as tarefas sob a responsabilidade da pessoa (a de sempre). */
function ListaDeAfazeres({ modalNova, aoFecharNova }: { modalNova: boolean; aoFecharNova: () => void }) {
  const { perfil, vinculos } = useSessao()
  const notificar = useNotificacao()
  const clienteQuery = useQueryClient()
  const agora = useAgora()

  const cuidaDeTodos = pode(perfil, 'inicio.afazeres.todos')
  const abrirSugestao = useAbrirSugestao()

  const { data: setores = [] } = useQuery({ queryKey: ['setores'], queryFn: () => buscarSetores() })

  // SESSAO-32 (Lei §4): ao vivo pelo canal da pessoa — os relógios de 15 s saíram.
  useMeuTrabalhoAoVivo(perfil?.id)
  // SESSAO-55 (Lei §2): a tela inteira numa leitura — os cards delegados, as
  // tarefas, o "2/5" de cada tarefa (pronto do banco) e o número do pedido de
  // cada card. Antes eram 4 leituras, a dos pedidos em cascata.
  const { data: trabalho, pronto } = useMeuTrabalho(undefined, 'afazeres')
  const cards = pronto ? (trabalho?.cards ?? NENHUM_CARD) : NENHUM_CARD
  const tarefas = trabalho?.tarefas ?? NENHUMA_TAREFA
  // A porta traz o número de até 100 pedidos; passou disso (raro), o resto vem
  // pela leitura de sempre.
  const pedidosDaPorta = useMemo(
    () => new Map((pronto ? (trabalho?.pedidos ?? []) : []).map((p) => [p.pedido_id, p])),
    [trabalho, pronto],
  )
  const cardsSemPedido = useMemo(
    () =>
      pronto
        ? cards.filter((c) => c.pedido_id !== null && !pedidosDaPorta.has(c.pedido_id))
        : NENHUM_CARD,
    [cards, pedidosDaPorta, pronto],
  )
  const { data: pedidosAMais } = usePedidosDosCards(cardsSemPedido)
  const pedidosPorId = useMemo(() => {
    const mapa = new Map<number, Pick<PedidoResumo, 'numero'>>(pedidosDaPorta)
    for (const [id, p] of pedidosAMais ?? []) mapa.set(id, p)
    return mapa
  }, [pedidosDaPorta, pedidosAMais])

  // Só o contador "2/5" dos cards — o checklist inteiro vive no preview.
  const contadorPorMae = useMemo(
    () =>
      new Map(
        (pronto ? (trabalho?.subtarefas ?? []) : []).map((s) => [
          s.mae_id,
          { total: Number(s.total), feitas: Number(s.feitas) },
        ]),
      ),
    [trabalho, pronto],
  )

  // O preview: a tarefa aberta no modal (a fonte fresca vem da lista).
  const [tarefaAbertaId, setTarefaAbertaId] = useState<number | null>(null)
  const tarefaAberta = tarefas.find((t) => t.id === tarefaAbertaId) ?? null

  // ----- nova tarefa (modal — botão no topo da tela) -----
  // Aqui a tarefa é sempre PARA MIM (pedido do dono, 23/09): delegar mora na
  // tela "Afazeres do time".
  const [novoTitulo, setNovoTitulo] = useState('')
  const [novoSetor, setNovoSetor] = useState('')
  const [novaVisivel, setNovaVisivel] = useState(false)
  const setoresOndeCrio = cuidaDeTodos
    ? setores
    : setores.filter((s) => vinculos.some((v) => v.setor_id === s.id))
  const setorNovoId = novoSetor ? Number(novoSetor) : null

  const criarMutacao = useMutation({
    mutationFn: () =>
      criarTarefa({
        titulo: novoTitulo,
        setorId: setorNovoId,
        responsavelId: perfil!.id,
        criadaPor: perfil!.id,
        // D-51: a pessoal nasce privada, a menos que o dono a torne visível já
        // na criação.
        privada: !novaVisivel,
      }),
    onSuccess: async () => {
      notificar({ titulo: 'Tarefa criada', tom: 'perfeito' })
      aoFecharNova()
      setNovoTitulo('')
      setNovoSetor('')
      setNovaVisivel(false)
      await clienteQuery.invalidateQueries({ queryKey: ['afazeres'] })
    },
    onError: (excecao: unknown) =>
      notificar({
        titulo: 'Não deu para criar a tarefa',
        descricao: excecao instanceof Error ? excecao.message : undefined,
        tom: 'danificado',
      }),
  })

  if (!perfil) return null

  const totalMeus = cards.length + tarefas.length

  return (
    <>
      {totalMeus === 0 && (
        <p className="rounded-dm border border-borda bg-superficie p-4 text-sm text-texto-suave">
          Nada sob sua responsabilidade agora.
        </p>
      )}

      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => {
          const setor = setores.find((s) => s.id === card.setor_atual_id)
          const pedido = card.pedido_id === null ? undefined : pedidosPorId.get(card.pedido_id)
          return (
            <li
              key={`card-${card.id}`}
              className="flex flex-col gap-2 rounded-dm-lg border border-borda bg-superficie p-4"
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-semibold text-texto tabular-nums">
                  {rotuloOrigemCard(card, pedido)}
                </span>
                <span className="text-sm text-texto-suave tabular-nums">
                  {formatarDuracao(card.desde, agora)}
                </span>
              </div>
              <p className="line-clamp-2 text-sm text-texto">
                {card.item_descricao ?? 'Sem descrição'}
                {card.indice_unidade !== null && ` (${card.indice_unidade}/${card.total_unidades})`}
              </p>
              <div className="mt-auto flex items-center justify-between gap-2">
                <span className="rounded-full bg-superficie-sutil px-2.5 py-0.5 text-xs font-medium text-texto-suave">
                  {setor?.nome ?? '—'}
                </span>
                {setor && (
                  <Link to={rotaDoSetor(setor.codigo)}>
                    <Botao variante="secundaria" tamanho="sm" icone={<ClipboardList />}>
                      Abrir quadro
                    </Botao>
                  </Link>
                )}
              </div>
            </li>
          )
        })}

        {tarefas.map((tarefa) => {
          const minhaPessoal = ehTarefaPessoal(tarefa) && tarefa.responsavel_id === perfil.id
          const contador = contadorPorMae.get(tarefa.id) ?? { total: 0, feitas: 0 }
          // SESSAO-46 (D-264): "Testar a sugestão #N" abre a ficha da sugestão (aprovar/devolver).
          const sugestao = sugestaoDaTarefa(tarefa)
          return (
            <li key={`tarefa-${tarefa.id}`}>
              <button
                type="button"
                onClick={() => (sugestao === null ? setTarefaAbertaId(tarefa.id) : abrirSugestao(sugestao))}
                className={cn(
                  'flex h-full w-full flex-col gap-2 rounded-dm-lg border bg-superficie p-4 text-left transition-colors hover:border-borda-forte',
                  tarefa.situacao === 'em_andamento' ? 'border-acao-ativa' : 'border-borda',
                )}
              >
                <span className="flex items-start justify-between gap-2">
                  <span className="font-medium text-texto">{tarefa.titulo}</span>
                  {minhaPessoal && (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-superficie-sutil px-2.5 py-1 text-xs font-medium text-texto-suave">
                      {tarefa.privada ? (
                        <>
                          <EyeOff aria-hidden className="size-3.5" /> privada
                        </>
                      ) : (
                        <>
                          <Eye aria-hidden className="size-3.5" /> visível
                        </>
                      )}
                    </span>
                  )}
                </span>
                {tarefa.descricao && (
                  <span className="line-clamp-2 text-sm text-texto-suave">{tarefa.descricao}</span>
                )}
                <span className="mt-auto flex flex-wrap items-center gap-2 text-xs text-texto-fraco">
                  {contador.total > 0 && (
                    <span
                      className={cn(
                        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold tabular-nums',
                        contador.feitas === contador.total
                          ? 'bg-perfeito-fundo text-perfeito-texto'
                          : 'bg-superficie-sutil text-texto-suave',
                      )}
                    >
                      <ListChecks aria-hidden className="size-3.5" />
                      {contador.feitas}/{contador.total}
                    </span>
                  )}
                  {tarefaRodando(tarefa) ? (
                    <span className="inline-flex items-center gap-1 text-texto-suave tabular-nums">
                      <Timer aria-hidden className="size-3.5" />
                      contando — {formatarDuracaoMs(msTempoTarefa(tarefa, agora))}
                    </span>
                  ) : msTempoTarefa(tarefa, agora) > 0 ? (
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Timer aria-hidden className="size-3.5" />
                      pausada — {formatarDuracaoMs(msTempoTarefa(tarefa, agora))} guardado
                    </span>
                  ) : (
                    <span>toque para ver e agir</span>
                  )}
                </span>
              </button>
            </li>
          )
        })}
      </ul>

      {/* ---------------- preview da tarefa ---------------- */}
      <ModalTarefa tarefa={tarefaAberta} aoFechar={() => setTarefaAbertaId(null)} />

      {/* ---------------- nova tarefa ---------------- */}
      <Modal
        aberto={modalNova}
        aoFechar={(aberto) => {
          if (!aberto) aoFecharNova()
        }}
        titulo="Nova tarefa"
        rodape={
          <>
            <Botao variante="secundaria" onClick={() => aoFecharNova()}>
              Cancelar
            </Botao>
            <Botao
              icone={<CheckCircle2 />}
              disabled={!novoTitulo.trim()}
              carregando={criarMutacao.isPending}
              onClick={() => criarMutacao.mutate()}
            >
              Criar tarefa
            </Botao>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <Campo
            rotulo="O que precisa ser feito"
            placeholder="ex.: engraxar as caixas de cola"
            value={novoTitulo}
            onChange={(e) => setNovoTitulo(e.target.value)}
          />
          <Selecao
            rotulo="Setor"
            opcoes={[
              { valor: 'nenhum', rotulo: 'Sem setor (recado solto)' },
              ...setoresOndeCrio.map((s) => ({ valor: String(s.id), rotulo: s.nome })),
            ]}
            valor={novoSetor || 'nenhum'}
            aoMudar={(v) => setNovoSetor(v === 'nenhum' ? '' : v)}
          />
          {/* D-51: tarefa minha nasce privada; este é o gesto de já criá-la
              visível para líderes e admins. */}
          <label className="flex min-h-toque-md w-fit cursor-pointer items-center gap-2 text-sm text-texto">
            <input
              type="checkbox"
              checked={novaVisivel}
              onChange={(e) => setNovaVisivel(e.target.checked)}
              className="size-4 accent-marca-500"
            />
            Visível para a liderança
            <span className="text-xs text-texto-fraco">(desmarcado, só você vê esta tarefa)</span>
          </label>
        </div>
      </Modal>
    </>
  )
}
