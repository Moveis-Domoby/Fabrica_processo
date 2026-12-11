import { Suspense, lazy, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { Navigate, useSearchParams } from 'react-router'
import {
  keepPreviousData,
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import {
  AlertTriangle,
  Ban,
  Boxes,
  CheckSquare,
  CirclePause,
  Clock,
  EyeOff,
  ListChecks,
  OctagonAlert,
  PackageCheck,
  PackageOpen,
  PackagePlus,
  PackageX,
  PanelRightOpen,
  Plus,
  SearchX,
  SquarePen,
  Truck,
  Undo2,
} from 'lucide-react'
import { Abas, Botao, useNotificacao } from '@/componentes/ui'
import { CabecalhoDaTela } from '@/componentes/CabecalhoDaTela'
import { cn } from '@/lib/cn'
import { MaisAoRolar } from '@/componentes/MaisAoRolar'
import { useSessao } from '@/autenticacao/sessao-contexto'
import { pode, podeAlguma } from '@/permissoes/motor'
import { useAoVivo } from '@/lib/aoVivo'
import { buscarCardsPedidoPcp, buscarSetores, reposicoesResumo, tirarDoStandby } from '@/kanban/api'
import type { ReposicaoResumo } from '@/kanban/api'
import { textoEntregueEmParte } from '@/kanban/entregaParcial'
import { textoSeloVolta } from '@/kanban/voltaPcp'
import { BarraAjustePedidos, CaixaSelecao } from '@/pedidos/AjustePedidos'
// SESSAO-31 (Lei §9): a aba Lançamento manual é pedaço próprio — carrega no 1º clique.
const AbaLancamentoManual = lazy(() =>
  import('@/kanban/lancamento/AbaLancamentoManual').then((m) => ({
    default: m.AbaLancamentoManual,
  })),
)
// SESSAO-48 (frente 2) ↪️ SESSAO-50: as abas "Cancelados" e "Pedidos ocultos", a
// janela "O que aconteceu?" e os modais "Cancelar pedido" / "Ocultar do PCP" são
// pedaços próprios — carregam no 1º clique (Lei §9).
const AbaCancelados = lazy(() =>
  import('@/kanban/componentes/AbaCancelados').then((m) => ({ default: m.AbaCancelados })),
)
const AbaPedidosOcultos = lazy(() =>
  import('@/kanban/componentes/AbaPedidosOcultos').then((m) => ({
    default: m.AbaPedidosOcultos,
  })),
)
// SESSAO-51 (frente 3): a aba "Entregas parciais" (o revogar) — pedaço próprio, no 1º clique.
const AbaEntregasParciais = lazy(() =>
  import('@/kanban/componentes/AbaEntregasParciais').then((m) => ({
    default: m.AbaEntregasParciais,
  })),
)
const ModalSaidaPedido = lazy(() =>
  import('@/kanban/componentes/ModalSaidaPedido').then((m) => ({ default: m.ModalSaidaPedido })),
)
const ModalPecaCancelada = lazy(() =>
  import('@/kanban/componentes/ModalPecaCancelada').then((m) => ({
    default: m.ModalPecaCancelada,
  })),
)
import { arquivarCard } from '@/logistica/api'
import { avisoDaVolta } from '@/logistica/voltaPcp'
import { formatarDuracao, useAgora } from '@/kanban/tempo'
import { duracaoUtilDesde, formatarTempoUtil, noExpediente, tempoPcpMs } from '@/kanban/tempoUtil'
import { useReguaTempo } from '@/kanban/useReguaTempo'
import { ModalStandby } from '@/kanban/componentes/ModalStandby'
import { pedidoCancelado } from '@/kanban/situacao'
import { ModalNovoPedido } from '@/kanban/componentes/ModalNovoPedido'
import { ModalLiberarPedido } from '@/kanban/componentes/ModalLiberarPedido'
import { textoDoSelo } from '@/kanban/avisoPcp'
import type { AvisoCancelada, Card, PedidoResumo } from '@/kanban/tipos'
import type { AlvoSaidaPedido } from '@/kanban/componentes/ModalSaidaPedido'
import { useCamposDosPedidos } from '@/utilitarios/consultas'
import type { CampoMostrado } from '@/utilitarios/consultas'
import { EtiquetasDoCard } from '@/utilitarios/PilulaEtiqueta'
import { useAbrirCard } from '@/kanban/janela/abrirCard'
import {
  BotaoOrdemFila,
  ChipPrazo,
  PontoPrioridade,
  SeletorPrioridade,
} from '@/kanban/componentes/MarcasDoCard'
import { definirPrioridade, prioridadeDe, useOrdemDaFila } from '@/kanban/prioridade'
import { useFiltroDoQuadro } from '@/kanban/filtroQuadro'
import { FiltroDoQuadro, NadaBateComOFiltro } from '@/kanban/componentes/FiltroDoQuadro'
import type { Prioridade } from '@/kanban/prioridade'
import { Pode } from '@/permissoes/Pode'

/**
 * O quadro do PCP (D-01): um card por PEDIDO. O PCP enxerga o pedido inteiro,
 * decide, e "libera" — cada móvel vira um card de unidade que percorre os
 * setores sozinho. Pedido 100% liberado sai daqui e passa a ser acompanhado
 * na Expedição (D-22). O PCP também é a logística e trabalha no computador,
 * então esta tela é a mais completa do chão de fábrica.
 *
 * SESSAO-25: o ESTOQUE manda para cá o card de REPOSIÇÃO quando um produto
 * fica abaixo do mínimo do Tiny. O PCP decide o rumo (resposta 7 do dono):
 * libera as unidades para a produção ou não produz (arquiva).
 *
 * SESSAO-24: pedido CANCELADO no Tiny sai do quadro e vai para a aba
 * Cancelados (histórico para sempre, carregado só ao abrir — b3 do dono); a
 * liberação sugere peça igual sem dono do estoque; e as unidades de passagem
 * pelo PCP se arrastam (a etapa com nome de setor manda o card para ele).
 */
export function PCP() {
  const { perfil, carregando } = useSessao()
  const notificar = useNotificacao()
  const clienteQuery = useQueryClient()
  const agora = useAgora()
  const abrirCard = useAbrirCard()

  const veOPcp = pode(perfil, 'pcp.quadro.ver')
  // SESSAO-30 (D-117): o super admin marca pedidos ("aguardando liberação") e
  // muda a situação deles na plataforma ou arquiva — nada vai ao Tiny.
  // Marcados: pedido_id → número (para a confirmação). ↪️ 14/10 (D-134): "Todos
  // os pedidos" foi para a área Pedidos — com a mesma barra.
  const ajustaEmMassa = pode(perfil, 'pcp.pedido.ajustar')
  const [selecionando, setSelecionando] = useState(false)
  const [selecionados, setSelecionados] = useState<Map<number, number>>(() => new Map())
  function alternarSelecao(pedidoId: number, numero: number) {
    setSelecionados((atual) => {
      const novo = new Map(atual)
      if (novo.has(pedidoId)) novo.delete(pedidoId)
      else novo.set(pedidoId, numero)
      return novo
    })
  }
  function marcarVarios(pedidos: { pedidoId: number; numero: number }[]) {
    setSelecionados((atual) => {
      const novo = new Map(atual)
      for (const p of pedidos) novo.set(p.pedidoId, p.numero)
      return novo
    })
  }

  // Rodada de 30/09: as abas do PCP — solicitações de estoque e aguardando
  // liberação. A aba vive na URL (?aba=) — Voltar e link funcionam.
  // SESSAO-31 (D-125): + o Lançamento manual (card avulso e ajuste de peça).
  // ↩️ 14/10 (D-134): "Todos os pedidos" saiu daqui para a área Pedidos —
  // ?aba=todos leva para lá (↪️ SESSAO-48: ?aba=cancelados voltou a ser do PCP).
  const [parametros, setParametros] = useSearchParams()
  const abaParam = parametros.get('aba')
  // SESSAO-38 (D-169): + a aba Stand-by (os pedidos segurados pelo PCP).
  // ↪️ SESSAO-48 (frente 2): + "Cancelados e removidos" (?aba=cancelados — desde
  // 14/10 o link levava para Pedidos → Cancelados; a história inteira segue lá).
  // ↪️ SESSAO-50: ela vira duas — "Cancelados" (?aba=cancelados) e "Pedidos ocultos" (?aba=ocultos).
  // ↪️ SESSAO-51 (frente 3): + "Entregas parciais" (?aba=parciais — o revogar da decisão).
  const aba:
    'solicitacoes' | 'quadro' | 'standby' | 'cancelados' | 'ocultos' | 'parciais' | 'lancamento' =
    abaParam === 'solicitacoes'
      ? 'solicitacoes'
      : abaParam === 'lancamento'
        ? 'lancamento'
        : abaParam === 'standby'
          ? 'standby'
          : abaParam === 'cancelados'
            ? 'cancelados'
            : abaParam === 'ocultos'
              ? 'ocultos'
              : abaParam === 'parciais'
                ? 'parciais'
                : 'quadro'

  // SESSAO-50 (bloco B): "Cancelar pedido" e "Ocultar do PCP" — de qual pedido o modal está aberto.
  const [saida, setSaida] = useState<AlvoSaidaPedido | null>(null)

  // SESSAO-48 (frente 2): a janela "O que aconteceu?" do pedido com peça
  // cancelada na produção — pelo selo do card ou pelo sino (?aviso=<card do
  // pedido>). A janela lê o pedido sozinha (não precisa achá-lo no quadro).
  const idAvisoDoLink = (() => {
    const v = Number(parametros.get('aviso') ?? '')
    return Number.isInteger(v) && v > 0 ? v : null
  })()
  const [avisoAberto, setAvisoAberto] = useState<number | null>(null)
  const cardDoAviso = avisoAberto ?? idAvisoDoLink
  function fecharAviso() {
    setAvisoAberto(null)
    if (idAvisoDoLink !== null) {
      const novos = new URLSearchParams(parametros)
      novos.delete('aviso')
      setParametros(novos, { replace: true })
    }
  }

  const { data: setores = [] } = useQuery({ queryKey: ['setores'], queryFn: () => buscarSetores() })
  const setorPcp = setores.find((s) => s.codigo === 'pcp')

  // SESSAO-30 (Lei §3 e §4): cada aba só pede o que ela mostra (antes o quadro
  // e as solicitações rodavam em qualquer aba) e as mudanças chegam AO VIVO
  // pelo websocket do PCP — sem o relógio de 20 s.
  useAoVivo('pcp', [['cards'], ['reposicoes-resumo']], { espalharMs: 1_500 })

  // SESSAO-22: pedidos ABERTOS filtrados e paginados no SERVIDOR — pedido 100%
  // liberado sai do quadro lá (projeção liberado_completo_em, D-22/D-48), e a
  // tela só requisita as páginas que mostra (10 + "Ver mais").
  // SESSAO-23 (ajuste do dono): pedido encerrado no Tiny também fica de fora —
  // o filtro vive na porta plt_fn_cards_pedido_pcp.
  // SESSAO-38 (D-154): a ordem da fila — o servidor ordena (o urgente sempre
  // primeiro); trocar de ordem recomeça da 1ª página.
  const [ordemFila, mudarOrdemFila] = useOrdemDaFila('pcp')
  // SESSAO-40 (D-187): o filtro pelo nº do pedido ou pelo nome (o cliente no
  // pedido, o móvel na reposição) — o servidor filtra; trocar recomeça da 1ª página.
  const filtroPcp = useFiltroDoQuadro()
  const filtro = filtroPcp.aplicado
  const [ordemDasPaginas, setOrdemDasPaginas] = useState(`${ordemFila}|${filtro}`)
  const [paginasPedidos, setPaginasPedidos] = useState(1)
  const [paginasSolicitacoes, setPaginasSolicitacoes] = useState(1)
  const [paginasStandby, setPaginasStandby] = useState(1)
  if (ordemDasPaginas !== `${ordemFila}|${filtro}`) {
    setOrdemDasPaginas(`${ordemFila}|${filtro}`)
    setPaginasPedidos(1)
    setPaginasSolicitacoes(1)
    setPaginasStandby(1)
  }
  const consultasPedidos = useQueries({
    queries: Array.from({ length: paginasPedidos }, (_, pagina) => ({
      queryKey: ['cards', 'pcp-pedidos', setorPcp?.id, ordemFila, filtro ?? '', pagina],
      queryFn: () => buscarCardsPedidoPcp({ pagina, grupo: 'pedido', ordem: ordemFila, filtro }),
      enabled: setorPcp !== undefined && aba === 'quadro',
      placeholderData: keepPreviousData,
    })),
  })
  const cardsPedidoAbertos = useMemo(
    () => consultasPedidos.flatMap((c) => c.data?.cards ?? []),
    [consultasPedidos],
  )
  const totalPedidosAbertos =
    consultasPedidos[consultasPedidos.length - 1]?.data?.total ??
    consultasPedidos[0]?.data?.total ??
    0
  const carregandoPedidos = consultasPedidos.some((c) => c.isPending)
  const carregandoMaisPedidos = consultasPedidos[consultasPedidos.length - 1]?.isFetching ?? false

  // Rodada de 30/09: as SOLICITAÇÕES DE ESTOQUE (reposição) ganharam aba
  // própria — lançada à mão ou pela automática, ela aparece aqui na hora, sem
  // se perder atrás dos pedidos na paginação.
  const consultasSolicitacoes = useQueries({
    queries: Array.from({ length: paginasSolicitacoes }, (_, pagina) => ({
      queryKey: ['cards', 'pcp-solicitacoes', setorPcp?.id, ordemFila, filtro ?? '', pagina],
      queryFn: () => buscarCardsPedidoPcp({ pagina, grupo: 'reposicao', ordem: ordemFila, filtro }),
      enabled: setorPcp !== undefined && aba === 'solicitacoes',
      placeholderData: keepPreviousData,
    })),
  })
  const cardsSolicitacoes = useMemo(
    () => consultasSolicitacoes.flatMap((c) => c.data?.cards ?? []),
    [consultasSolicitacoes],
  )
  const totalSolicitacoes =
    consultasSolicitacoes[consultasSolicitacoes.length - 1]?.data?.total ??
    consultasSolicitacoes[0]?.data?.total ??
    0
  const carregandoSolicitacoes = consultasSolicitacoes.some((c) => c.isPending)
  const carregandoMaisSolicitacoes =
    consultasSolicitacoes[consultasSolicitacoes.length - 1]?.isFetching ?? false

  // SESSAO-38 (D-169): a aba Stand-by — a mesma porta do quadro, com o grupo
  // 'standby' (paginada no servidor, só pedida com a aba aberta — Lei §3).
  const consultasStandby = useQueries({
    queries: Array.from({ length: paginasStandby }, (_, pagina) => ({
      queryKey: ['cards', 'pcp-standby', setorPcp?.id, ordemFila, filtro ?? '', pagina],
      queryFn: () => buscarCardsPedidoPcp({ pagina, grupo: 'standby', ordem: ordemFila, filtro }),
      enabled: setorPcp !== undefined && aba === 'standby',
      placeholderData: keepPreviousData,
    })),
  })
  const cardsStandby = useMemo(
    () => consultasStandby.flatMap((c) => c.data?.cards ?? []),
    [consultasStandby],
  )
  const totalStandby =
    consultasStandby[consultasStandby.length - 1]?.data?.total ??
    consultasStandby[0]?.data?.total ??
    0
  const carregandoStandby = consultasStandby.some((c) => c.isPending)
  const carregandoMaisStandby = consultasStandby[consultasStandby.length - 1]?.isFetching ?? false
  const [paraStandby, setParaStandby] = useState<{ cardId: number; numero: number | null } | null>(
    null,
  )
  const [lancandoId, setLancandoId] = useState<number | null>(null)
  const sairDoStandby = useMutation({
    mutationFn: tirarDoStandby,
    onSuccess: async (_, v) => {
      notificar({
        titulo:
          v.destino === 'entregas'
            ? 'Lançado para as entregas — as peças estão prontas na Expedição'
            : 'Devolvido para aguardando liberação',
        tom: 'perfeito',
      })
      setLancandoId(null)
      await clienteQuery.invalidateQueries({ queryKey: ['cards'] })
    },
    onError: (excecao) =>
      notificar({
        titulo: 'Não deu para tirar do stand-by',
        descricao: excecao instanceof Error ? excecao.message : undefined,
        tom: 'danificado',
      }),
  })

  // SESSAO-25: o card de reposição não tem pedido — o resumo vem da porta dele.
  const idsReposicao = cardsSolicitacoes.map((c) => c.id).sort((a, b) => a - b)
  const { data: reposicoesPorId = new Map<number, ReposicaoResumo>() } = useQuery({
    queryKey: ['reposicoes-resumo', idsReposicao],
    queryFn: async () => new Map((await reposicoesResumo(idsReposicao)).map((r) => [r.card_id, r])),
    enabled: idsReposicao.length > 0,
  })
  const [arquivandoId, setArquivandoId] = useState<number | null>(null)
  const naoProduzir = useMutation({
    mutationFn: (cardId: number) =>
      arquivarCard(cardId, 'O PCP decidiu não produzir esta reposição.'),
    onSuccess: async () => {
      notificar({ titulo: 'Reposição arquivada — não será produzida', tom: 'perfeito' })
      setArquivandoId(null)
      await clienteQuery.invalidateQueries({ queryKey: ['cards'] })
      await clienteQuery.invalidateQueries({ queryKey: ['estoque'] })
    },
    onError: (excecao) =>
      notificar({
        titulo: 'Não deu para arquivar a reposição',
        descricao: excecao instanceof Error ? excecao.message : undefined,
        tom: 'danificado',
      }),
  })

  // SESSAO-38 (D-151): o PCP muda a prioridade direto no card (a do pedido
  // vale para todas as peças dele, em todos os setores).
  // SESSAO-76c: sem a permissão, a prioridade aparece mas não muda
  const podePriorizar = pode(perfil, 'producao.card.priorizar')
  const priorizar = useMutation({
    mutationFn: ({ cardId, prioridade }: { cardId: number; prioridade: Prioridade }) =>
      definirPrioridade(cardId, prioridade),
    onSuccess: async () => {
      await clienteQuery.invalidateQueries({ queryKey: ['cards'] })
    },
    onError: (excecao) =>
      notificar({
        titulo: 'Não deu para mudar a prioridade',
        descricao: excecao instanceof Error ? excecao.message : undefined,
        tom: 'danificado',
      }),
  })

  const [modalNovo, setModalNovo] = useState(false)
  const [cardParaLiberar, setCardParaLiberar] = useState<Card | null>(null)

  // Ajuste Estoque 2 (resposta 6 do dono): a bolinha vermelha do Estoque chega
  // com ?liberar=<card do pedido> — a decisão abre sozinha. Uma consulta
  // própria procura o card página a página NO SERVIDOR e devolve o objeto
  // pronto (nada de estado intermediário); o modal abre por derivação.
  const idLiberar = (() => {
    const v = Number(parametros.get('liberar') ?? '')
    return Number.isInteger(v) && v > 0 ? v : null
  })()
  const { data: cardDoLink = null, isFetched: buscouLiberar } = useQuery({
    queryKey: ['cards', 'pcp-liberar', idLiberar],
    enabled: idLiberar !== null && setorPcp !== undefined,
    queryFn: async () => {
      let vistos = 0
      for (let pagina = 0; pagina < 50; pagina++) {
        const r = await buscarCardsPedidoPcp({ pagina })
        const card = r.cards.find((c) => c.id === idLiberar)
        if (card) return card
        vistos += r.cards.length
        if (r.cards.length === 0 || vistos >= r.total) return null
      }
      return null
    },
  })
  function limparLiberar() {
    const novos = new URLSearchParams(parametros)
    novos.delete('liberar')
    setParametros(novos, { replace: true })
  }
  // SESSAO-50: da janela "O que aconteceu?" para o modal do gesto (uma janela por vez).
  function trocarAvisoPorSaida(numero: number | null, modo: AlvoSaidaPedido['modo']) {
    const id = cardDoAviso
    fecharAviso()
    if (id !== null) setSaida({ cardId: id, numero, modo })
  }
  useEffect(() => {
    if (idLiberar !== null && buscouLiberar && cardDoLink === null) {
      notificar({
        titulo: 'Este pedido não está mais aguardando liberação',
        descricao: 'O PCP já decidiu, ou o pedido saiu do quadro.',
        tom: 'atencao',
      })
      limparLiberar()
    }
    // limparLiberar/notificar são estáveis no uso — o gatilho é o resultado da busca.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idLiberar, buscouLiberar, cardDoLink])

  const todosOsCards = useMemo(
    () => [...cardsPedidoAbertos, ...cardsStandby, ...(cardDoLink ? [cardDoLink] : [])],
    [cardsPedidoAbertos, cardsStandby, cardDoLink],
  )
  // SESSAO-32 (Lei §3, dívida 15): o resumo do pedido e as etiquetas vêm na
  // própria página do quadro (plt_fn_pcp_quadro) — sem leitura em fila.
  const pedidosPorId = useMemo(() => {
    const mapa = new Map<number, PedidoResumo>()
    for (const c of todosOsCards) {
      if (c.pedido_id !== null && c.pedido_resumo) mapa.set(c.pedido_id, c.pedido_resumo)
    }
    return mapa
  }, [todosOsCards])
  // SESSAO-27 (D-101): etiquetas e campos do pedido — só dos cards mostrados.
  const etiquetasPorCard = useMemo(
    () => new Map(todosOsCards.map((c) => [c.id, c.etiquetas ?? []])),
    [todosOsCards],
  )
  const camposPorPedido = useCamposDosPedidos(
    todosOsCards.map((c) => c.pedido_id).filter((id): id is number => id !== null),
  )
  // SESSAO-50 (frente 5): da janela "Liberar unidades" para "Cancelar pedido" / "Ocultar do PCP".
  function trocarLiberarPorSaida(card: Card, modo: AlvoSaidaPedido['modo']) {
    const numero =
      card.pedido_id !== null ? (pedidosPorId.get(card.pedido_id)?.numero ?? null) : null
    setCardParaLiberar(null)
    if (idLiberar !== null) limparLiberar()
    setSaida({ cardId: card.id, numero, modo })
  }

  if (!carregando && !veOPcp) return <Navigate to="/" replace />
  if (!perfil) return null
  // ↩️ 14/10 (D-134): Todos os pedidos mora na área Pedidos — link antigo segue.
  // ↪️ SESSAO-48 (frente 2): ?aba=cancelados volta a ser do PCP ("Cancelados e removidos").
  if (abaParam === 'todos') return <Navigate to="/fabrica/pedidos/todos" replace />

  return (
    <div className="flex flex-col gap-4">
      {/* ↩️ Ajuste de 06/11 (cabeçalhos compactos): título menor, o "?" no lugar
          do "i" e as ações na mesma linha — a setinha de voltar mora aqui. */}
      <CabecalhoDaTela
        titulo="PCP"
        rotuloAjuda="Como o PCP funciona"
        ajuda={
          <span className="flex flex-col gap-2">
            {/* D-13: entrada única pelo PCP — código fora da tela (D-27). */}
            <span>
              Todo pedido entra por aqui — e o estoque manda para cá a solicitação do que ficou
              abaixo do mínimo.
            </span>
            <span>
              Libere as unidades para os setores — dá para liberar parcial e terminar depois.
            </span>
            {/* SESSAO-48 (frente 2) ↪️ SESSAO-50: o selo, Cancelar e Ocultar. */}
            <span>
              Pedido com o selo vermelho teve peça cancelada na produção: toque no selo para ver o
              que aconteceu e decidir — produzir de novo, cancelar o pedido ou ocultar do PCP.
            </span>
            <span>
              Pedido que não vai ser produzido: "Cancelar pedido" cancela também no Tiny e ele vai
              para "Cancelados"; "Ocultar do PCP" não mexe no Tiny e ele fica em "Pedidos ocultos",
              de onde dá para recuperar.
            </span>
          </span>
        }
      >
        {/* ↩️ 06/11 (varredura): as abas na linha presa do topo, à esquerda. */}
        <Abas
          rotulo="Visões do PCP"
          idBase="pcp"
          abas={[
            {
              valor: 'solicitacoes',
              rotulo: 'Reabastecimento',
              icone: <PackagePlus aria-hidden />,
            },
            {
              valor: 'quadro',
              rotulo: 'Pedidos aguardando liberação',
              icone: <PackageOpen aria-hidden />,
            },
            { valor: 'standby', rotulo: 'Stand-by', icone: <CirclePause aria-hidden /> },
            { valor: 'cancelados', rotulo: 'Cancelados', icone: <Ban aria-hidden /> },
            { valor: 'ocultos', rotulo: 'Pedidos ocultos', icone: <EyeOff aria-hidden /> },
            // SESSAO-76c: a lista das entregas parciais é de quem pode vê-la
            ...(pode(perfil, 'rotas.entrega.parcial_ver')
              ? [{ valor: 'parciais' as const, rotulo: 'Entregas parciais', icone: <PackageCheck aria-hidden /> }]
              : []),
            { valor: 'lancamento', rotulo: 'Lançamento manual', icone: <SquarePen aria-hidden /> },
          ]}
          valor={aba}
          aoMudar={(valor) => {
            const novos = new URLSearchParams(parametros)
            if (valor === 'quadro') novos.delete('aba')
            else novos.set('aba', valor)
            setParametros(novos, { replace: true })
          }}
          className="mr-auto"
        />
        {ajustaEmMassa && (
          <Botao
            variante={selecionando ? 'primaria' : 'secundaria'}
            icone={<ListChecks />}
            aria-pressed={selecionando}
            onClick={() => {
              setSelecionando((s) => !s)
              setSelecionados(new Map())
            }}
          >
            {selecionando ? 'Sair da seleção' : 'Selecionar pedidos'}
          </Botao>
        )}
        <Pode permissao="pcp.pedido.incluir">
          <Botao icone={<Plus />} onClick={() => setModalNovo(true)}>
            Incluir pedido no PCP
          </Botao>
        </Pode>
      </CabecalhoDaTela>

      {aba === 'solicitacoes' && (
        <div role="tabpanel" id="pcp-painel" aria-labelledby="pcp-aba-solicitacoes">
          <section aria-label="Reabastecimento" className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base">
                Reabastecimento{' '}
                <span className="text-texto-suave tabular-nums">({totalSolicitacoes})</span>
              </h2>
              <span className="flex w-full flex-wrap items-center justify-end gap-2 sm:w-auto">
                <FiltroDoQuadro texto={filtroPcp.texto} aoMudar={filtroPcp.mudar} />
                <BotaoOrdemFila ordem={ordemFila} aoMudar={mudarOrdemFila} />
              </span>
            </div>
            {carregandoSolicitacoes && <p className="text-sm text-texto-fraco">Carregando…</p>}
            {!carregandoSolicitacoes && cardsSolicitacoes.length === 0 && filtro && (
              <NadaBateComOFiltro filtro={filtro} />
            )}
            {!carregandoSolicitacoes && cardsSolicitacoes.length === 0 && !filtro && (
              <p className="rounded-dm border border-borda bg-superficie p-4 text-sm text-texto-suave">
                Nenhum reabastecimento agora — ele nasce quando um produto do Top X fica abaixo do
                mínimo (pela automática ou pelo lançamento da logística).
              </p>
            )}
            <ul className="grid auto-rows-fr grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {cardsSolicitacoes.map((card) => (
                <CartaoReposicaoPcp
                  key={card.id}
                  card={card}
                  aoPriorizar={(p) => priorizar.mutate({ cardId: card.id, prioridade: p })}
                  priorizando={!podePriorizar || (priorizar.isPending && priorizar.variables?.cardId === card.id)}
                  resumo={reposicoesPorId.get(card.id)}
                  agora={agora}
                  confirmandoArquivar={arquivandoId === card.id}
                  arquivando={naoProduzir.isPending && naoProduzir.variables === card.id}
                  aoLiberar={() => setCardParaLiberar(card)}
                  aoPedirArquivar={() => setArquivandoId(card.id)}
                  aoCancelarArquivar={() => setArquivandoId(null)}
                  aoArquivar={() => naoProduzir.mutate(card.id)}
                />
              ))}
            </ul>
            <MaisAoRolar
              temMais={cardsSolicitacoes.length < totalSolicitacoes}
              carregando={carregandoMaisSolicitacoes}
              aoChegar={() => setPaginasSolicitacoes((p) => p + 1)}
            />
          </section>
        </div>
      )}

      {aba === 'lancamento' && (
        <div role="tabpanel" id="pcp-painel" aria-labelledby="pcp-aba-lancamento">
          <Suspense fallback={<p className="text-sm text-texto-fraco">Carregando…</p>}>
            <AbaLancamentoManual ativa />
          </Suspense>
        </div>
      )}

      {aba === 'quadro' && (
        <div
          role="tabpanel"
          id="pcp-painel"
          aria-labelledby="pcp-aba-quadro"
          className="flex flex-col gap-6"
        >
          <section aria-label="Pedidos aguardando liberação" className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base">
                Aguardando liberação{' '}
                <span className="text-texto-suave tabular-nums">({totalPedidosAbertos})</span>
              </h2>
              <span className="flex flex-wrap items-center gap-2">
                {selecionando && cardsPedidoAbertos.length > 0 && (
                  <Botao
                    variante="fantasma"
                    tamanho="sm"
                    icone={<CheckSquare />}
                    onClick={() =>
                      marcarVarios(
                        cardsPedidoAbertos
                          .filter((c) => c.pedido_id !== null)
                          .map((c) => ({
                            pedidoId: c.pedido_id as number,
                            numero: pedidosPorId.get(c.pedido_id as number)?.numero ?? 0,
                          })),
                      )
                    }
                  >
                    Marcar os {cardsPedidoAbertos.length} da tela
                  </Botao>
                )}
                <FiltroDoQuadro texto={filtroPcp.texto} aoMudar={filtroPcp.mudar} />
                <BotaoOrdemFila ordem={ordemFila} aoMudar={mudarOrdemFila} />
              </span>
            </div>

            {carregandoPedidos && <p className="text-sm text-texto-fraco">Carregando…</p>}
            {!carregandoPedidos && cardsPedidoAbertos.length === 0 && filtro && (
              <NadaBateComOFiltro filtro={filtro} />
            )}
            {!carregandoPedidos && cardsPedidoAbertos.length === 0 && !filtro && (
              <p className="rounded-dm border border-borda bg-superficie p-4 text-sm text-texto-suave">
                Nenhum pedido aguardando. Pedido novo do Tiny entra aqui sozinho — o botão serve
                para trazer algum antigo que ficou de fora.
              </p>
            )}

            {/* SESSAO-38 (item 5 do dono): cards do mesmo tamanho na grade
                (auto-rows-fr), o aviso do estoque compacto e o lado direito com
                o prazo, a prioridade e as ações. */}
            <ul className="grid auto-rows-fr grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {cardsPedidoAbertos.map((card) => (
                <CartaoPedidoPcp
                  key={card.id}
                  card={card}
                  resumo={card.pedido_id === null ? undefined : pedidosPorId.get(card.pedido_id)}
                  agora={agora}
                  etiquetas={etiquetasPorCard.get(card.id)}
                  campos={card.pedido_id === null ? undefined : camposPorPedido.get(card.pedido_id)}
                  selecionando={selecionando}
                  selecionado={card.pedido_id !== null && selecionados.has(card.pedido_id)}
                  aoSelecionar={(numero) =>
                    card.pedido_id !== null && alternarSelecao(card.pedido_id, numero)
                  }
                  aoLiberar={() => setCardParaLiberar(card)}
                  aoAbrir={() => abrirCard(card.id)}
                  aoVerAviso={() => setAvisoAberto(card.id)}
                  aoCancelar={() =>
                    setSaida({
                      cardId: card.id,
                      numero: pedidosPorId.get(card.pedido_id ?? 0)?.numero ?? null,
                      modo: 'cancelar',
                    })
                  }
                  aoOcultar={() =>
                    setSaida({
                      cardId: card.id,
                      numero: pedidosPorId.get(card.pedido_id ?? 0)?.numero ?? null,
                      modo: 'ocultar',
                    })
                  }
                  aoPriorizar={(p) => priorizar.mutate({ cardId: card.id, prioridade: p })}
                  priorizando={!podePriorizar || (priorizar.isPending && priorizar.variables?.cardId === card.id)}
                  acoesExtras={
                    // SESSAO-38 (D-169): segurar o pedido — o motivo é obrigatório.
                    <Pode permissao="pcp.pedido.standby">
                      <Botao
                        variante="fantasma"
                        tamanho="sm"
                        icone={<CirclePause />}
                        className="min-h-toque-md px-2"
                        aria-label={`Pôr o pedido ${pedidosPorId.get(card.pedido_id ?? 0)?.numero ?? ''} em stand-by`}
                        title="Pôr em stand-by"
                        onClick={() =>
                          setParaStandby({
                            cardId: card.id,
                            numero:
                              card.pedido_id === null
                                ? null
                                : (pedidosPorId.get(card.pedido_id)?.numero ?? null),
                          })
                        }
                      />
                    </Pode>
                  }
                />
              ))}
            </ul>

            <MaisAoRolar
              temMais={cardsPedidoAbertos.length < totalPedidosAbertos}
              carregando={carregandoMaisPedidos}
              aoChegar={() => setPaginasPedidos((p) => p + 1)}
            />
          </section>
        </div>
      )}

      {aba === 'standby' && (
        <div
          role="tabpanel"
          id="pcp-painel"
          aria-labelledby="pcp-aba-standby"
          className="flex flex-col gap-3"
        >
          <section aria-label="Pedidos em stand-by" className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base">
                Em stand-by <span className="text-texto-suave tabular-nums">({totalStandby})</span>
              </h2>
              <span className="flex w-full flex-wrap items-center justify-end gap-2 sm:w-auto">
                <FiltroDoQuadro texto={filtroPcp.texto} aoMudar={filtroPcp.mudar} />
                <BotaoOrdemFila ordem={ordemFila} aoMudar={mudarOrdemFila} />
              </span>
            </div>
            {carregandoStandby && <p className="text-sm text-texto-fraco">Carregando…</p>}
            {!carregandoStandby && cardsStandby.length === 0 && filtro && (
              <NadaBateComOFiltro filtro={filtro} />
            )}
            {!carregandoStandby && cardsStandby.length === 0 && !filtro && (
              <p className="rounded-dm border border-borda bg-superficie p-4 text-sm text-texto-suave">
                Nenhum pedido em stand-by. Para segurar um pedido, use o botão de stand-by no card
                dele em "Aguardando liberação".
              </p>
            )}
            <ul className="grid auto-rows-fr grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {cardsStandby.map((card) => (
                <CartaoStandbyPcp
                  key={card.id}
                  card={card}
                  resumo={card.pedido_id === null ? undefined : pedidosPorId.get(card.pedido_id)}
                  agora={agora}
                  confirmandoLancar={lancandoId === card.id}
                  ocupado={sairDoStandby.isPending && sairDoStandby.variables?.cardId === card.id}
                  aoAbrir={() => abrirCard(card.id)}
                  aoVerAviso={() => setAvisoAberto(card.id)}
                  aoCancelar={() =>
                    setSaida({
                      cardId: card.id,
                      numero: pedidosPorId.get(card.pedido_id ?? 0)?.numero ?? null,
                      modo: 'cancelar',
                    })
                  }
                  aoOcultar={() =>
                    setSaida({
                      cardId: card.id,
                      numero: pedidosPorId.get(card.pedido_id ?? 0)?.numero ?? null,
                      modo: 'ocultar',
                    })
                  }
                  aoPedirLancar={() => setLancandoId(card.id)}
                  aoCancelarLancar={() => setLancandoId(null)}
                  aoLancar={() => sairDoStandby.mutate({ cardId: card.id, destino: 'entregas' })}
                  aoDevolver={() =>
                    sairDoStandby.mutate({ cardId: card.id, destino: 'aguardando' })
                  }
                />
              ))}
            </ul>
            <MaisAoRolar
              temMais={cardsStandby.length < totalStandby}
              carregando={carregandoMaisStandby}
              aoChegar={() => setPaginasStandby((p) => p + 1)}
            />
          </section>
        </div>
      )}

      {aba === 'cancelados' && (
        <div role="tabpanel" id="pcp-painel" aria-labelledby="pcp-aba-cancelados">
          <Suspense fallback={<p className="text-sm text-texto-fraco">Carregando…</p>}>
            <AbaCancelados />
          </Suspense>
        </div>
      )}

      {aba === 'ocultos' && (
        <div role="tabpanel" id="pcp-painel" aria-labelledby="pcp-aba-ocultos">
          <Suspense fallback={<p className="text-sm text-texto-fraco">Carregando…</p>}>
            <AbaPedidosOcultos />
          </Suspense>
        </div>
      )}

      {aba === 'parciais' && pode(perfil, 'rotas.entrega.parcial_ver') && (
        <div role="tabpanel" id="pcp-painel" aria-labelledby="pcp-aba-parciais">
          <Suspense fallback={<p className="text-sm text-texto-fraco">Carregando…</p>}>
            <AbaEntregasParciais podeRevogar={pode(perfil, 'rotas.entrega.parcial_revogar')} />
          </Suspense>
        </div>
      )}

      {cardDoAviso !== null && (
        <Suspense fallback={null}>
          <ModalPecaCancelada
            cardId={cardDoAviso}
            aoFechar={fecharAviso}
            aoCancelar={(numero) => trocarAvisoPorSaida(numero, 'cancelar')}
            aoOcultar={(numero) => trocarAvisoPorSaida(numero, 'ocultar')}
            podeResolver={pode(perfil, 'pcp.avisos.resolver')}
            podeCancelar={pode(perfil, 'pcp.pedido.cancelar')}
            podeOcultar={podeAlguma(perfil, ['pcp.pedido.ocultar', 'pcp.pedido.remover'])}
          />
        </Suspense>
      )}

      {saida !== null && (
        <Suspense fallback={null}>
          <ModalSaidaPedido alvo={saida} aoFechar={() => setSaida(null)} />
        </Suspense>
      )}

      <ModalStandby pedido={paraStandby} aoFechar={() => setParaStandby(null)} />

      {ajustaEmMassa && selecionando && (
        <BarraAjustePedidos
          selecionados={selecionados}
          aoLimpar={() => setSelecionados(new Map())}
          aoTerminar={() => setSelecionados(new Map())}
        />
      )}

      {setorPcp && (
        <ModalNovoPedido
          aberto={modalNovo}
          setorPcp={setorPcp}
          aoFechar={() => setModalNovo(false)}
        />
      )}
      {setorPcp && (
        <ModalLiberarPedido
          // Ajuste Estoque 2: a bolinha do Estoque (?liberar=) abre por derivação.
          cardPedido={cardParaLiberar ?? cardDoLink}
          pedido={(() => {
            const card = cardParaLiberar ?? cardDoLink
            return card && card.pedido_id !== null ? pedidosPorId.get(card.pedido_id) : undefined
          })()}
          reposicao={
            (cardParaLiberar ?? cardDoLink)
              ? reposicoesPorId.get((cardParaLiberar ?? cardDoLink)!.id)
              : undefined
          }
          setores={setores}
          aoFechar={() => {
            setCardParaLiberar(null)
            if (idLiberar !== null) limparLiberar()
          }}
          aoCancelarPedido={() => {
            const card = cardParaLiberar ?? cardDoLink
            if (card && card.tipo === 'pedido') trocarLiberarPorSaida(card, 'cancelar')
          }}
          aoOcultarPedido={() => {
            const card = cardParaLiberar ?? cardDoLink
            if (card && card.tipo === 'pedido') trocarLiberarPorSaida(card, 'ocultar')
          }}
        />
      )}
    </div>
  )
}

/**
 * SESSAO-25: o card de REPOSIÇÃO de estoque no PCP — o produto, quanto repor
 * (até o mínimo do Tiny), quanto já foi liberado e, quando houver, a
 * necessidade extrema (vendido sem estoque: esses pedidos têm card próprio).
 * Estado sempre com ícone + texto (M-12); "Não produzir" em dois toques.
 */
function CartaoReposicaoPcp({
  card,
  resumo,
  agora,
  confirmandoArquivar,
  arquivando,
  aoLiberar,
  aoPedirArquivar,
  aoCancelarArquivar,
  aoArquivar,
  aoPriorizar,
  priorizando,
}: {
  card: Card
  resumo?: ReposicaoResumo
  agora: number
  /** SESSAO-38 (D-150): a reposição tem a própria prioridade (vale para as peças dela). */
  aoPriorizar: (p: Prioridade) => void
  priorizando: boolean
  confirmandoArquivar: boolean
  arquivando: boolean
  aoLiberar: () => void
  aoPedirArquivar: () => void
  aoCancelarArquivar: () => void
  aoArquivar: () => void
}) {
  const regua = useReguaTempo()
  const total = card.total_unidades ?? 0
  const liberadas = resumo?.liberadas ?? 0
  const extrema = resumo ? Math.max(resumo.extrema_agora, resumo.extrema_na_criacao) : 0
  return (
    <li
      className={cn(
        'flex h-full flex-col gap-2 rounded-dm-lg bg-superficie p-4',
        prioridadeDe(card.prioridade) === 'urgente'
          ? 'border-2 border-danificado-forte'
          : 'border border-acao-ativa',
      )}
    >
      <header className="flex items-baseline justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 font-semibold text-texto">
          <PontoPrioridade prioridade={prioridadeDe(card.prioridade)} comTexto />
          <PackagePlus aria-hidden className="size-4 shrink-0" />
          Reposição de estoque
        </span>
        <span
          className="inline-flex items-center gap-1.5 text-sm text-texto-suave tabular-nums"
          title={
            card.desde ? 'No PCP desde ' + new Date(card.desde).toLocaleString('pt-BR') : undefined
          }
        >
          <Clock aria-hidden className="size-4" />
          {/* SESSAO-38 (D-167): só o expediente do PCP conta */}
          {regua
            ? duracaoUtilDesde(card.desde, agora, regua.pcp_setor_id, regua)
            : formatarDuracao(card.desde, agora)}
        </span>
      </header>

      <p className="line-clamp-2 text-sm text-texto">
        {card.item_descricao ?? 'Sem descrição'}
        {card.item_codigo && (
          <span className="text-texto-suave tabular-nums"> · SKU {card.item_codigo}</span>
        )}
      </p>
      {/* SESSAO-51 (bloco B): a reposição que veio de uma peça da produção diz de onde veio */}
      {card.pedido_resumo?.origem_producao && (
        <p className="flex items-start gap-1.5 text-xs text-info-texto">
          <Undo2 aria-hidden className="mt-px size-3.5 shrink-0" />
          <span className="break-words">
            Veio da produção
            {card.pedido_resumo.origem_producao.numero
              ? ` — era do pedido ${card.pedido_resumo.origem_producao.numero}`
              : ''}
            {card.pedido_resumo.origem_producao.setor
              ? `, estava em ${[card.pedido_resumo.origem_producao.setor, card.pedido_resumo.origem_producao.etapa].filter(Boolean).join(' · ')}`
              : ''}
          </span>
        </p>
      )}
      {resumo && (
        <p className="text-xs text-texto-fraco tabular-nums">
          Em estoque {resumo.em_estoque_agora ?? '—'} · mínimo {resumo.minimo ?? '—'}
        </p>
      )}
      {extrema > 0 && (
        <p className="flex flex-wrap gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-full bg-danificado-fundo px-2.5 py-0.5 text-xs font-medium text-danificado-texto">
            <OctagonAlert aria-hidden className="size-3.5" />
            Necessidade extrema: {extrema} vendido{extrema === 1 ? '' : 's'} sem estoque
          </span>
        </p>
      )}
      <div className="mt-auto flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-texto tabular-nums">
          Repor {total} {total === 1 ? 'unidade' : 'unidades'} · {liberadas}{' '}
          {liberadas === 1 ? 'liberada' : 'liberadas'}
        </p>
        <SeletorPrioridade
          valor={prioridadeDe(card.prioridade)}
          aoMudar={aoPriorizar}
          desabilitado={priorizando}
          compacto
        />
      </div>

      {confirmandoArquivar ? (
        <div className="flex flex-col gap-2 rounded-dm bg-superficie-sutil p-2">
          <p className="text-sm text-texto">Não produzir esta reposição? O card sai do PCP.</p>
          <div className="flex gap-2">
            <Botao variante="perigo" carregando={arquivando} onClick={aoArquivar}>
              Sim, não produzir
            </Botao>
            <Botao variante="fantasma" onClick={aoCancelarArquivar}>
              Voltar
            </Botao>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-2 sm:flex-row">
          <Pode permissao={PODE_LIBERAR}>
            <Botao
              variante={liberadas > 0 ? 'secundaria' : 'primaria'}
              icone={<PackageOpen />}
              larguraTotal
              disabled={total === 0 || !resumo}
              onClick={aoLiberar}
            >
              {liberadas > 0 ? 'Continuar liberação' : 'Liberar unidades'}
            </Botao>
          </Pode>
          <Pode permissao="pcp.pedido.cancelar">
            <Botao variante="fantasma" icone={<PackageX />} onClick={aoPedirArquivar}>
              Não produzir
            </Botao>
          </Pode>
        </div>
      )}
    </li>
  )
}

/**
 * SESSAO-38 (item 5 do dono): o card do PEDIDO no PCP, refeito — todos do
 * mesmo tamanho (a grade iguala as linhas; o rodapé vai para baixo), o aviso
 * de peça no estoque virou um chip pequeno (antes esticava só aquele card), e
 * o lado direito ganhou o prazo (a data de entrega do Tiny), a prioridade e as
 * ações. `acoesExtras` é o lugar reservado para mais um botão (o "stand-by",
 * que outra frente traz depois).
 */
function CartaoPedidoPcp({
  card,
  resumo,
  agora,
  etiquetas,
  campos,
  selecionando,
  selecionado,
  aoSelecionar,
  aoLiberar,
  aoAbrir,
  aoVerAviso,
  aoCancelar,
  aoOcultar,
  aoPriorizar,
  priorizando,
  acoesExtras,
}: {
  card: Card
  resumo?: PedidoResumo
  agora: number
  etiquetas?: number[]
  campos?: CampoMostrado[]
  selecionando: boolean
  selecionado: boolean
  aoSelecionar: (numero: number) => void
  aoLiberar: () => void
  aoAbrir: () => void
  /** SESSAO-48 (frente 2): tocar no selo da peça cancelada abre "O que aconteceu?". */
  aoVerAviso: () => void
  /** SESSAO-50 (bloco B): "Cancelar pedido" (cancela também no Tiny) e "Ocultar do PCP". */
  aoCancelar: () => void
  aoOcultar: () => void
  aoPriorizar: (p: Prioridade) => void
  priorizando: boolean
  acoesExtras?: ReactNode
}) {
  const liberadas = resumo?.unidades_liberadas ?? 0
  const total = resumo?.total_unidades ?? 0
  const prioridade = prioridadeDe(card.prioridade)
  const noEstoque = card.pecas_estoque ?? 0
  // SESSAO-45 (vídeo do dono, 04/11 — "o PCP mentindo sobre o estoque"): o chip fala
  // como o cartão do Estoque — RESERVADA para este pedido × LIVRE no estoque — e conta
  // só o que o pedido ainda precisa (o banco limita ao que falta liberar).
  const reservadas = Math.min(resumo?.pecas_reservadas ?? 0, noEstoque)
  const livres = noEstoque - reservadas
  const textoEstoque = [
    reservadas > 0 ? `${reservadas} reservada${reservadas === 1 ? '' : 's'}` : null,
    livres > 0 ? `${livres} livre${livres === 1 ? '' : 's'}` : null,
  ]
    .filter(Boolean)
    .join(' + ')
  const cancelado = pedidoCancelado(resumo?.situacao)
  // SESSAO-47: o pedido voltou ao PCP pela plataforma e o Tiny ainda não confirmou a situação pedida
  const esperandoTiny = avisoDaVolta(resumo?.volta_pcp)
  // SESSAO-38 (D-167): o tempo do pedido no PCP conta só o expediente do PCP
  // (e nunca o stand-by) — o relógio para à noite e no fim de semana.
  const regua = useReguaTempo()
  const pcpMs = regua
    ? tempoPcpMs(
        {
          entrou_pcp_em: resumo?.entrou_pcp_em ?? card.desde,
          standby_desde: resumo?.standby_desde,
          standby_periodos: resumo?.standby_periodos,
        },
        regua,
        agora,
      )
    : null
  const foraDoExpediente = regua !== null && !noExpediente(agora, regua.pcp_setor_id, regua)
  return (
    <li
      className={cn(
        'flex h-full min-w-0 flex-col gap-3 rounded-dm-lg bg-superficie p-4',
        prioridade === 'urgente' ? 'border-2 border-danificado-forte' : 'border border-borda',
      )}
    >
      <header className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="flex min-w-0 flex-wrap items-center gap-1.5 font-semibold text-texto tabular-nums">
            {selecionando && card.pedido_id !== null && (
              <CaixaSelecao
                marcado={selecionado}
                rotulo={`Selecionar o pedido ${resumo?.numero ?? ''}`}
                aoAlternar={() => aoSelecionar(resumo?.numero ?? 0)}
              />
            )}
            <PontoPrioridade prioridade={prioridade} comTexto />
            Pedido {resumo?.numero ?? '…'}
          </span>
          <p className="line-clamp-1 text-sm text-texto-suave" title={resumo?.cliente_nome}>
            {resumo?.cliente_nome || '…'}
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          <ChipPrazo data={resumo?.data_prevista} agora={agora} />
          <span
            className="inline-flex items-center gap-1 text-xs text-texto-suave tabular-nums"
            title={
              card.desde
                ? `No PCP desde ${new Date(card.desde).toLocaleString('pt-BR')} — conta só o horário de expediente do PCP${foraDoExpediente ? ' (agora está fora do expediente: o tempo não anda)' : ''}`
                : undefined
            }
          >
            <Clock aria-hidden className="size-3.5" />
            {pcpMs !== null ? formatarTempoUtil(pcpMs) : formatarDuracao(card.desde, agora)}
            {foraDoExpediente && <span className="sr-only"> — fora do expediente, parado</span>}
          </span>
        </div>
      </header>

      {/* Os avisos, todos do mesmo tamanho pequeno — nenhum estica o card sozinho. */}
      {(noEstoque > 0 ||
        cancelado ||
        resumo?.alterado_apos_liberacao ||
        esperandoTiny !== null ||
        resumo?.aviso_cancelada ||
        resumo?.entrega_parcial ||
        resumo?.voltou_producao ||
        (etiquetas?.length ?? 0) > 0) && (
        <div className="flex flex-wrap items-center gap-1.5">
          {/* SESSAO-51 (bloco A): entregue em parte — o resto segue aqui para liberar. */}
          {resumo?.entrega_parcial && (
            <span className="inline-flex items-center gap-1 rounded-full bg-info-fundo px-2 py-0.5 text-xs font-medium text-info-texto tabular-nums">
              <PackageCheck aria-hidden className="size-3.5" />
              {textoEntregueEmParte(resumo.entrega_parcial.entregues, resumo.entrega_parcial.total)}
            </span>
          )}
          {/* SESSAO-51 (bloco B): peça deste pedido que o administrador devolveu ao PCP. */}
          {resumo?.voltou_producao && (
            <span className="inline-flex max-w-full items-center gap-1 rounded-full bg-atencao-fundo px-2 py-0.5 text-xs font-medium text-atencao-texto">
              <Undo2 aria-hidden className="size-3.5 shrink-0" />
              <span className="break-words">{textoSeloVolta(resumo.voltou_producao)}</span>
            </span>
          )}
          {/* SESSAO-48 (frente 2): peça do pedido cancelada na produção — a vaga voltou ao PCP. */}
          {resumo?.aviso_cancelada && (
            <SeloPecaCancelada
              aviso={resumo.aviso_cancelada}
              numero={resumo.numero}
              aoAbrir={aoVerAviso}
            />
          )}
          {/* SESSAO-47: a logística devolveu o pedido ao PCP e o Tiny ainda não mostrou a situação nova. */}
          {esperandoTiny && (
            <span
              className="inline-flex max-w-full items-center gap-1 rounded-full bg-atencao-fundo px-2 py-0.5 text-xs font-medium text-atencao-texto"
              title={esperandoTiny.detalhe}
            >
              <AlertTriangle aria-hidden className="size-3.5 shrink-0" />
              <span className="break-words">{esperandoTiny.texto}</span>
            </span>
          )}
          {/* Rodada de 30/09 (D-62): há peça no galpão que atende este pedido. */}
          {noEstoque > 0 && (
            <span
              className="inline-flex items-center gap-1 rounded-full bg-perfeito-fundo px-2 py-0.5 text-xs font-medium text-perfeito-texto tabular-nums"
              title={[
                reservadas > 0
                  ? `${reservadas} peça${reservadas === 1 ? '' : 's'} do estoque separada${reservadas === 1 ? '' : 's'} para este pedido quando a venda chegou (no Estoque elas aparecem em "reservados em venda", não em "livres")`
                  : null,
                livres > 0
                  ? `${livres} peça${livres === 1 ? '' : 's'} livre${livres === 1 ? '' : 's'} no estoque serve${livres === 1 ? '' : 'm'} a este pedido — dá para usar`
                  : null,
              ]
                .filter(Boolean)
                .join(' · ')}
            >
              <Boxes aria-hidden className="size-3.5" />
              {textoEstoque} no estoque
            </span>
          )}
          {cancelado && (
            <span className="inline-flex items-center gap-1 rounded-full bg-danificado-fundo px-2 py-0.5 text-xs font-medium text-danificado-texto">
              <Ban aria-hidden className="size-3.5" />
              Cancelado no Tiny
            </span>
          )}
          {resumo?.alterado_apos_liberacao && (
            <span
              className="inline-flex items-center gap-1 rounded-full bg-atencao-fundo px-2 py-0.5 text-xs font-medium text-atencao-texto"
              title="Alterado no Tiny depois da liberação — confira"
            >
              <AlertTriangle aria-hidden className="size-3.5" />
              Alterado no Tiny
            </span>
          )}
          <EtiquetasDoCard ids={etiquetas} />
        </div>
      )}

      {/* SESSAO-27 (D-101): os campos customizados do pedido. */}
      {campos && campos.length > 0 && (
        <dl className="flex flex-col gap-0.5 text-xs">
          {campos.slice(0, 2).map((c) => (
            <div key={c.campoId} className="flex min-w-0 gap-1">
              <dt className="shrink-0 text-texto-suave">{c.nome}:</dt>
              <dd className="truncate font-medium text-texto" title={c.texto}>
                {c.texto}
              </dd>
            </div>
          ))}
          {campos.length > 2 && (
            <div className="text-texto-fraco">+{campos.length - 2} no card</div>
          )}
        </dl>
      )}

      <footer className="mt-auto flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-texto tabular-nums">
            {total > 0 ? (
              <>
                {liberadas} de {total} {total === 1 ? 'unidade liberada' : 'unidades liberadas'}
              </>
            ) : (
              'Sem itens a produzir'
            )}
          </p>
          <div className="flex items-center gap-1">
            <SeletorPrioridade
              valor={prioridade}
              aoMudar={aoPriorizar}
              desabilitado={priorizando}
              compacto
            />
            <Botao
              variante="fantasma"
              tamanho="sm"
              icone={<PanelRightOpen />}
              className="min-h-toque-md px-2"
              aria-label={`Abrir o card do pedido ${resumo?.numero ?? ''}`}
              title="Abrir o card"
              onClick={aoAbrir}
            />
            {/* o lugar do próximo botão (stand-by — outra frente) */}
            {acoesExtras}
          </div>
        </div>
        <Pode permissao={PODE_LIBERAR}>
          <Botao
            variante={liberadas > 0 ? 'secundaria' : 'primaria'}
            icone={<PackageOpen />}
            larguraTotal
            disabled={total === 0}
            onClick={aoLiberar}
          >
            {liberadas > 0 ? 'Continuar liberação' : 'Liberar unidades'}
          </Botao>
        </Pode>
        <AcoesSaida numero={resumo?.numero} aoCancelar={aoCancelar} aoOcultar={aoOcultar} />
      </footer>
    </li>
  )
}

/**
 * SESSAO-38 (D-169/D-170 ⏳): o card do pedido EM STAND-BY — o motivo, desde
 * quando e quem pôs, o tempo útil no PCP (parado: o stand-by não conta) e os
 * dois caminhos: lançar direto para as entregas (as peças que faltam ficam
 * prontas na Expedição, pulando a produção — dois toques) ou devolver para
 * aguardar liberação.
 */
function CartaoStandbyPcp({
  card,
  resumo,
  agora,
  confirmandoLancar,
  ocupado,
  aoAbrir,
  aoVerAviso,
  aoCancelar,
  aoOcultar,
  aoPedirLancar,
  aoCancelarLancar,
  aoLancar,
  aoDevolver,
}: {
  card: Card
  resumo?: PedidoResumo
  agora: number
  confirmandoLancar: boolean
  ocupado: boolean
  aoAbrir: () => void
  /** SESSAO-48 (frente 2): o pedido em stand-by também pode ter peça cancelada na produção. */
  aoVerAviso: () => void
  /** SESSAO-50 (bloco B): "Cancelar pedido" e "Ocultar do PCP" também no stand-by. */
  aoCancelar: () => void
  aoOcultar: () => void
  aoPedirLancar: () => void
  aoCancelarLancar: () => void
  aoLancar: () => void
  aoDevolver: () => void
}) {
  const regua = useReguaTempo()
  const liberadas = resumo?.unidades_liberadas ?? 0
  const total = resumo?.total_unidades ?? 0
  const faltam = Math.max(total - liberadas, 0)
  const pcpMs = tempoPcpMs(
    {
      entrou_pcp_em: resumo?.entrou_pcp_em ?? card.desde,
      standby_desde: resumo?.standby_desde,
      standby_periodos: resumo?.standby_periodos,
    },
    regua,
    agora,
  )
  const desde = resumo?.standby_desde ? new Date(resumo.standby_desde) : null
  // SESSAO-47: voltou ao PCP pela plataforma e o Tiny ainda não confirmou a situação pedida
  const esperandoTiny = avisoDaVolta(resumo?.volta_pcp)
  return (
    <li className="flex h-full min-w-0 flex-col gap-3 rounded-dm-lg border border-atencao-forte bg-superficie p-4">
      <header className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="font-semibold text-texto tabular-nums">
            Pedido {resumo?.numero ?? '…'}
          </span>
          <p className="line-clamp-1 text-sm text-texto-suave" title={resumo?.cliente_nome}>
            {resumo?.cliente_nome || '…'}
          </p>
        </div>
        <Botao
          variante="fantasma"
          tamanho="sm"
          icone={<PanelRightOpen />}
          className="min-h-toque-md px-2"
          aria-label={`Abrir o card do pedido ${resumo?.numero ?? ''}`}
          title="Abrir o card"
          onClick={aoAbrir}
        />
      </header>

      <div className="flex flex-col gap-1">
        <p>
          <span className="inline-flex max-w-full items-center gap-1 rounded-full bg-atencao-fundo px-2.5 py-0.5 text-xs font-medium text-atencao-texto">
            <CirclePause aria-hidden className="size-3.5 shrink-0" />
            <span className="break-words">Stand-by · {resumo?.standby_motivo ?? '…'}</span>
          </span>
        </p>
        {/* SESSAO-48 (frente 2): peça do pedido cancelada na produção — a vaga voltou ao PCP. */}
        {resumo?.aviso_cancelada && (
          <p>
            <SeloPecaCancelada
              aviso={resumo.aviso_cancelada}
              numero={resumo.numero}
              aoAbrir={aoVerAviso}
            />
          </p>
        )}
        {/* SESSAO-47: voltou ao PCP (em stand-by) pela plataforma e o Tiny ainda não confirmou. */}
        {esperandoTiny && (
          <p>
            <span
              className="inline-flex max-w-full items-center gap-1 rounded-full bg-atencao-fundo px-2.5 py-0.5 text-xs font-medium text-atencao-texto"
              title={esperandoTiny.detalhe}
            >
              <AlertTriangle aria-hidden className="size-3.5 shrink-0" />
              <span className="break-words">{esperandoTiny.texto}</span>
            </span>
          </p>
        )}
        <p className="text-xs text-texto-suave tabular-nums">
          {desde ? `Desde ${desde.toLocaleString('pt-BR', DIA_E_HORA)}` : 'Em stand-by'}
          {resumo?.standby_por ? ` · por ${resumo.standby_por}` : ''}
        </p>
        <p
          className="inline-flex items-center gap-1 text-xs text-texto-suave tabular-nums"
          title="O tempo útil do pedido no PCP fica parado enquanto ele está em stand-by."
        >
          <Clock aria-hidden className="size-3.5" />
          Tempo útil no PCP: {pcpMs !== null ? formatarTempoUtil(pcpMs) : '—'} (parado)
        </p>
        <p className="text-sm text-texto tabular-nums">
          {total > 0
            ? `${liberadas} de ${total} ${total === 1 ? 'unidade liberada' : 'unidades liberadas'}`
            : 'Sem itens a produzir'}
        </p>
      </div>

      <footer className="mt-auto flex flex-col gap-2">
        {confirmandoLancar ? (
          <div className="flex flex-col gap-2 rounded-dm bg-superficie-sutil p-2">
            <p className="text-sm text-texto">
              {faltam === 1
                ? 'A peça que falta fica pronta na Expedição sem passar pela produção, e o pedido entra nas rotas. Confirma?'
                : `As ${faltam} peças que faltam ficam prontas na Expedição sem passar pela produção, e o pedido entra nas rotas. Confirma?`}
            </p>
            <div className="flex flex-wrap gap-2">
              <Botao icone={<Truck />} carregando={ocupado} onClick={aoLancar}>
                Sim, lançar
              </Botao>
              <Botao variante="fantasma" onClick={aoCancelarLancar}>
                Voltar
              </Botao>
            </div>
          </div>
        ) : (
          <>
            <Pode permissao="rotas.rota.lancar">
              <Botao icone={<Truck />} larguraTotal disabled={ocupado} onClick={aoPedirLancar}>
                Lançar para as entregas
              </Botao>
            </Pode>
            <Pode permissao="pcp.pedido.devolver">
              <Botao
                variante="secundaria"
                icone={<Undo2 />}
                larguraTotal
                carregando={ocupado}
                onClick={aoDevolver}
              >
                Devolver para aguardando liberação
              </Botao>
            </Pode>
            <AcoesSaida numero={resumo?.numero} aoCancelar={aoCancelar} aoOcultar={aoOcultar} />
          </>
        )}
      </footer>
    </li>
  )
}

/**
 * SESSAO-48 (frente 2): o selo vermelho do pedido com peça cancelada na
 * produção ("Peça cancelada na produção" / "Peça não encontrada", com o número
 * quando mais de uma) — ícone + texto, nunca só cor (M-12). É um botão: tocar
 * abre a janela "O que aconteceu?". O alvo de toque cresce para 44 px sem
 * mudar o desenho (`toque-seguro`).
 */
function SeloPecaCancelada({
  aviso,
  numero,
  aoAbrir,
}: {
  aviso: AvisoCancelada
  numero?: number
  aoAbrir: () => void
}) {
  const Icone = aviso.motivo === 'nao_encontrada' ? SearchX : Ban
  const texto = textoDoSelo(aviso)
  return (
    <button
      type="button"
      onClick={aoAbrir}
      aria-haspopup="dialog"
      aria-label={`${texto}${numero ? ` no pedido ${numero}` : ''} — ver o que aconteceu`}
      title="Ver o que aconteceu"
      className="toque-seguro inline-flex max-w-full items-center gap-1 rounded-full border border-danificado-borda bg-danificado-fundo px-2 py-0.5 text-xs font-medium text-danificado-texto transition-colors hover:bg-danificado-borda/40"
    >
      <Icone aria-hidden className="size-3.5 shrink-0" />
      <span className="break-words">{texto}</span>
    </button>
  )
}

/**
 * SESSAO-50 (bloco B · frente 4 — resposta do dono de 12/11): as duas saídas do
 * pedido que não vai ser produzido, em todo card de pedido do PCP (aguardando
 * liberação e stand-by): "Ocultar do PCP" e "Cancelar pedido". Discretas (o
 * gesto do dia a dia é liberar), com texto e ícone, alvo de toque de 44 px; o
 * modal de cada uma diz o que acontece antes de confirmar.
 */
function AcoesSaida({
  numero,
  aoCancelar,
  aoOcultar,
}: {
  numero?: number
  aoCancelar: () => void
  aoOcultar: () => void
}) {
  return (
    <div className="grid grid-cols-2 gap-1">
      <Pode permissao={['pcp.pedido.ocultar', 'pcp.pedido.remover']}>
        <Botao
          variante="fantasma"
          tamanho="sm"
          icone={<EyeOff />}
          className="min-h-toque-md justify-center px-2 text-texto-suave"
          aria-label={`Ocultar do PCP o pedido ${numero ?? ''}`}
          onClick={aoOcultar}
        >
          Ocultar do PCP
        </Botao>
      </Pode>
      <Pode permissao="pcp.pedido.cancelar">
        <Botao
          variante="fantasma"
          tamanho="sm"
          icone={<Ban />}
          className="min-h-toque-md justify-center px-2 text-texto-suave"
          aria-label={`Cancelar o pedido ${numero ?? ''}`}
          onClick={aoCancelar}
        >
          Cancelar pedido
        </Botao>
      </Pode>
    </div>
  )
}

/** SESSAO-76c: liberar o pedido (inteiro, ou só uma parte — a janela confere qual). */
const PODE_LIBERAR = ['pcp.pedido.liberar', 'pcp.pedido.liberar_parcial'] as const

const DIA_E_HORA: Intl.DateTimeFormatOptions = {
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
}
