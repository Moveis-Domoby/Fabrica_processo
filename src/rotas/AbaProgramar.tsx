import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Bookmark, MapPinPlus, Pencil, Route, Truck, X } from 'lucide-react'
import { Botao, Dica, useNotificacao } from '@/componentes/ui'
import { useDebouncedValue } from '@/comercial/hooks/useDebouncedValue'
import { filtroAplicavel } from '@/kanban/filtroQuadro'
import { cn } from '@/lib/cn'
import { listarCaminhoes } from '@/admin/caminhoes'
import {
  chaveDoGesto,
  dataLegivel,
  listarCandidatos,
  listarParadasAvulsas,
  listarProgramadas,
  ordenarRotaComParadas,
  programarEntrega,
  programarRota,
  programarRotaComParadas,
} from './api'
import type { DadosParadaAvulsa, PedidoProgramacao } from './api'
import { CartaoParadaAvulsa, NumeroParadaAvulsa } from './CartaoParadaAvulsa'
import { CartaoPedido } from './CartaoPedido'
import { FiltrosProgramar } from './FiltrosProgramar'
import { escolhaInicial, filtrosDoServidor, marcadosVivos, temFiltro } from './filtrosProgramacao'
import type { EscolhaDosFiltros } from './filtrosProgramacao'
import { ListaArrastavel } from './ListaArrastavel'
import { MapaProgramacao } from './MapaProgramacao'
import type { ParadaNoMapa, RotaNoMapa } from './MapaProgramacao'
import { ModalParadaAvulsa } from './ModalParadaAvulsa'
import { ModalPontoNoMapa } from './ModalPontoNoMapa'
import type { PedidoParaMarcar } from './ModalPontoNoMapa'
import { ModalProgramar } from './ModalProgramar'
import { PainelRota } from './PainelRota'
import { pedidosParaVer } from './pedidosParaVer'
import {
  dadosDaParada,
  ehAvulsa,
  itemDoRascunho,
  marcadoresDaRota,
  misturarNaOrdem,
  ordemComONovoNoFim,
  paradaSalva,
  refDaMontagem,
  refDoItem,
} from './paradasAvulsas'
import type { ItemAvulsa, RascunhoParada } from './paradasAvulsas'
import { formatarDistancia, sugerirProximos, temPonto } from './proximidade'
import type { Ponto } from './proximidade'
import {
  COR_MONTAGEM,
  MAXIMO_PARADAS,
  decodificarLinha,
  formatarDuracao,
  inserirNaRota,
  ordemDaRota,
  ordemSugerida,
  ordenarCandidatos,
  pontosDaRota,
  separarTrechos,
  somarPecas,
  trechosEmLinhaReta,
} from './rotaRuas'
import { resumoDoTrajeto, trechosDaRota } from './trechos'
import type { Trajeto } from './trechos'
import { useGeocodificarFaltantes } from './useGeocodificarFaltantes'
import { useRotaPelasRuas } from './useRotaPelasRuas'
import { useAoVivo } from '@/lib/aoVivo'
import { Pode } from '@/permissoes/Pode'
import { usePermissao } from '@/permissoes/usePermissao'

// SESSAO-50 (bloco C): a janela "Editar endereço" só baixa no clique (Lei §9)
const JanelaEnderecoPedido = lazy(() =>
  import('./JanelaEnderecoPedido').then((m) => ({ default: m.JanelaEnderecoPedido })),
)

const RAIO_SUGESTAO_KM = 5
const SEM_PONTOS: Ponto[] = []
const SEM_PEDIDOS: PedidoProgramacao[] = []
const CHAVE_PROGRAMACAO = ['programacao']

/** SESSAO-41 (D-196): a rota em montagem tem pedidos E paradas avulsas (ainda não salvas). */
type ItemMontagem = PedidoProgramacao | ItemAvulsa

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`

const idsDe = (lista: { card_id: number }[]) => lista.map((p) => p.card_id)
const mesmaOrdem = (a: number[], b: number[]) =>
  a.length === b.length && a.every((id, i) => id === b[i])

function hojeIso(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/**
 * A aba "Programar" (SESSAO-15 → SESSAO-28 → ajustes de 03/10, D-111): os
 * pedidos SEM programação; marcar um o SOBE para o bloco "Na rota", numerado na
 * ordem das paradas, onde se ARRASTA para mudar a ordem (a rota recalcula); o
 * resto fica embaixo, pelo dia de entrega mais perto (ou "mais perto" / número
 * — a setinha do "Ordenar"). Cada pedido mostra os seus móveis. Programar =
 * dia + caminhão + rota (D-128: o caminhão faz várias rotas no dia), numa
 * chamada só (o banco programa e salva a ordem junto).
 *
 * ↪️ SESSAO-38 (D-156, pedido do dono): a lista traz TODO pedido vivo — pronto,
 * em produção ou ainda no PCP (cada cartão diz qual); não depende mais do
 * "Lançar para ROTAS". O mapa mostra a rota inteira, só a ida ou só a volta. O
 * bloco "Na rota" só existe com pedido marcado e fica colado à lista (sem
 * espaço reservado).
 *
 * ↪️ SESSAO-41 (D-196, pedido do dono): o bloco "Na rota" virou "Rota
 * programada" e aceita PARADA AVULSA (título, endereço com o pino no mapa,
 * observação) — entra na lista junto com os pedidos (arrasta igual), aparece
 * pinada no mapa (quadrado "A") e é programada junto, numa transação. Sem
 * parada nenhuma (nem nesta montagem, nem na rota escolhida), o caminho é o
 * de antes.
 *
 * ↪️ SESSAO-41 (D-199, pedido do dono): a lista "Sem programação" ganhou
 * filtros (busca, situação, previsão, cidade, bairro) e ordens novas (cliente
 * A–Z/Z–A, mais peças, mais novo/antigo) — quem filtra e ordena é o SERVIDOR,
 * numa requisição só com as opções. O pedido marcado para a rota NÃO sai dela
 * quando um filtro o esconde da lista.
 */
export function AbaProgramar({
  ativa,
  aoProgramar,
}: {
  ativa: boolean
  /** Programou: a tela vai para "Já programadas", no dia, caminhão e rota. */
  aoProgramar: (dia: string, caminhaoId: number, rota: number) => void
}) {
  const notificar = useNotificacao()
  const clienteQuery = useQueryClient()

  // Os marcados para a rota, com os dados de quando foram marcados (D-199: o filtro
  // pode tirá-los da lista — da rota, não).
  const [marcados, setMarcados] = useState<Map<number, PedidoProgramacao>>(() => new Map())
  // SESSAO-56 (B1, pedido do dono — ↩️ revisa a D-111): a ordem da montagem é
  // SEMPRE uma lista guardada. A sugestão só propõe o lugar de quem entra;
  // tirar um pedido só o tira da lista — os outros não mudam de lugar.
  const [rascunho, setRascunho] = useState<number[]>([])
  // SESSAO-79: o aviso "Pedidos prontos esperando programação" abre a lista já
  // no filtro de atrasados (?previsao=atrasados) — só a escolha inicial
  const [parametros] = useSearchParams()
  const [escolha, setEscolha] = useState<EscolhaDosFiltros>(() =>
    escolhaInicial(parametros.get('previsao'), parametros.get('busca')),
  )
  // SESSAO-86: o "Remarcar" com a tela já aberta troca só o ?busca= — a lista segue o endereço
  const buscaDaUrl = parametros.get('busca')
  const [buscaVista, setBuscaVista] = useState(buscaDaUrl)
  if (buscaDaUrl !== buscaVista) {
    setBuscaVista(buscaDaUrl)
    if (buscaDaUrl) setEscolha(escolhaInicial(null, buscaDaUrl))
  }
  const [confirmando, setConfirmando] = useState(false)
  const [caminhaoId, setCaminhaoId] = useState('')
  const [trajeto, setTrajeto] = useState<Trajeto>('inteira')
  // SESSAO-41 (D-196): as paradas avulsas da montagem (ids negativos, só da tela)
  const [avulsas, setAvulsas] = useState<ItemAvulsa[]>([])
  const proximoIdAvulsa = useRef(-1)
  // a janela da parada aberta (o número muda a cada abertura — a janela começa limpa)
  const [janelaParada, setJanelaParada] = useState<number | null>(null)
  // SESSAO-45: a janela de marcar/acertar o ponto do endereço no mapa
  const [pontoDe, setPontoDe] = useState<PedidoParaMarcar | null>(null)
  // SESSAO-76c: marcar o ponto no mapa é uma permissão (a mesma da porta: ou quem edita o endereço)
  const permissao = usePermissao()
  const podeMarcarNoMapa = permissao.podeAlguma('rotas.mapa.marcar', 'pedidos.endereco.editar')
  const podeEditarEndereco = permissao.podeAlguma('pedidos.endereco.editar', 'pedidos.endereco.editar_entregue')
  // SESSAO-82b: "Programar na reserva" — a porta de programar que já existe, no dia, caminhão e saída
  // da reserva do vendedor; o gatilho no fato da programação fecha a reserva como "cumprida"
  const podeProgramar = permissao.pode('rotas.programacao.programar')
  // SESSAO-86 (o dono, 17/12): quem remarca a entrega programa SÓ o pedido que saiu da rota pela
  // resposta do cliente (o selo da lista) — a porta do banco confere o mesmo
  const podeRemarcar = permissao.pode('rotas.programacao.remarcar')
  const naReserva = useMutation({
    mutationFn: (p: PedidoProgramacao) =>
      programarEntrega({ cardId: p.card_id, data: p.reserva!.dia, caminhaoId: p.reserva!.caminhao_id!, rota: p.reserva!.rota! }),
    onSuccess: async (_r, p) => {
      notificar({ titulo: `Pedido ${p.numero} programado na reserva`, tom: 'perfeito' })
      await Promise.all([
        clienteQuery.invalidateQueries({ queryKey: ['programacao'] }),
        clienteQuery.invalidateQueries({ queryKey: ['programadas'] }),
        clienteQuery.invalidateQueries({ queryKey: ['rotas'] }),
        clienteQuery.invalidateQueries({ queryKey: ['vagas'] }),
      ])
      aoProgramar(p.reserva!.dia, p.reserva!.caminhao_id!, p.reserva!.rota!)
    },
    onError: (excecao) =>
      notificar({
        titulo: 'Não deu para programar na reserva',
        descricao: excecao instanceof Error ? excecao.message : undefined,
        tom: 'danificado',
      }),
  })
  // SESSAO-50 (bloco C): editar a parada da montagem (o rascunho, ainda fora do
  // banco — muda só na tela) e o endereço de entrega do pedido
  const [editandoRascunho, setEditandoRascunho] = useState<number | null>(null)
  const [enderecoDe, setEnderecoDe] = useState<{ pedidoId: number; numero: number } | null>(null)

  // SESSAO-41 (D-199): a busca vai ao servidor depois de 300 ms parada, com 2+ letras
  const buscaAplicada = filtroAplicavel(useDebouncedValue(escolha.busca, 300))
  const filtros = useMemo(() => filtrosDoServidor(escolha, buscaAplicada), [escolha, buscaAplicada])
  const {
    data: dados,
    isPending,
    isFetching,
    isPlaceholderData,
  } = useQuery({
    queryKey: ['programacao', 'candidatos', filtros],
    queryFn: () => listarCandidatos(filtros),
    enabled: ativa,
    // trocar o filtro mantém a lista de antes até a nova chegar (sem piscar)
    placeholderData: keepPreviousData,
  })
  const pedidos = dados?.itens ?? SEM_PEDIDOS
  const totalCandidatos = dados?.total ?? 0
  const filtrando = temFiltro(escolha)
  // só a lista SEM filtro e inteira diz que um marcado sumiu de verdade
  const listaCompletaSemFiltro =
    !filtrando && !isPlaceholderData && dados !== undefined && dados.total <= dados.itens.length
  // SESSAO-30 (Lei §4): pedido lançado/programado/"não entregue" → AO VIVO, sem relógio.
  // SESSAO-100: + o sinal próprio da bolinha do setor (a peça andou no galpão), juntado em ~2 s
  useAoVivo('rotas', [['programacao']], { eventos: ['mudou', 'setores'], esperaPorEvento: { setores: 2000 }, ligado: ativa })
  const { data: caminhoes = [] } = useQuery({
    queryKey: ['caminhoes', false],
    queryFn: () => listarCaminhoes(false),
    enabled: ativa,
  })

  // Geocodificação preguiçosa: quem ainda não tem ponto vai à Edge Function
  // (alguns por vez), uma vez só por chave nesta visita. ↪️ SESSAO-56: o mesmo
  // gancho de "Já programadas" — a busca que não responde avisa no cartão.
  useGeocodificarFaltantes(pedidos, CHAVE_PROGRAMACAO, ativa)

  // ---- a rota que se está montando ----------------------------------------
  const naLista = useMemo(() => new Map(pedidos.map((p) => [p.card_id, p])), [pedidos])
  const listaSelecionados = useMemo(
    () => marcadosVivos(marcados, naLista, listaCompletaSemFiltro),
    [marcados, naLista, listaCompletaSemFiltro],
  )
  const itensMontando = useMemo<ItemMontagem[]>(
    () => [...listaSelecionados, ...avulsas],
    [listaSelecionados, avulsas],
  )
  const ordemMontando = useMemo(
    () => ordemDaRota(itensMontando, { rascunho }),
    [itensMontando, rascunho],
  )
  const idsMontando = useMemo(() => idsDe(ordemMontando), [ordemMontando])
  const ordemDaSugestao = useMemo(() => idsDe(ordemSugerida(itensMontando)), [itensMontando])
  const ajustada = !mesmaOrdem(idsMontando, ordemDaSugestao)
  const porId = useMemo(
    () => new Map(listaSelecionados.map((p) => [p.card_id, p])),
    [listaSelecionados],
  )
  const avulsaPorId = useMemo(() => new Map(avulsas.map((a) => [a.card_id, a])), [avulsas])

  const naoSelecionados = useMemo(
    () => pedidos.filter((p) => !marcados.has(p.card_id)),
    [pedidos, marcados],
  )
  const referencia = useMemo(() => ordemMontando.filter(temPonto) as Ponto[], [ordemMontando])
  // a ordem é a do servidor; só "mais perto" se calcula aqui (depende da rota montada)
  const listaOrdenada = useMemo(
    () =>
      escolha.ordem === 'perto'
        ? ordenarCandidatos(naoSelecionados, 'perto', referencia)
        : naoSelecionados,
    [naoSelecionados, escolha.ordem, referencia],
  )
  const sugestoes = useMemo(
    () => sugerirProximos(listaSelecionados, pedidos, RAIO_SUGESTAO_KM),
    [listaSelecionados, pedidos],
  )
  const sugestaoDe = useMemo(
    () => new Map(sugestoes.map((s) => [s.item.card_id, s.distanciaKm])),
    [sugestoes],
  )

  const pontosRota = useMemo(() => pontosDaRota(ordemMontando), [ordemMontando])
  const estadoRota = useRotaPelasRuas(
    pontosRota.length - 2 > MAXIMO_PARADAS ? SEM_PONTOS : pontosRota,
  )
  const geometria =
    estadoRota.estado === 'pronta'
      ? estadoRota.rota.geometria
      : estadoRota.estado === 'calculando'
        ? (estadoRota.anterior?.geometria ?? null)
        : null
  const pronta = estadoRota.estado === 'pronta'
  const trechosNoMapa = useMemo(() => {
    if (!geometria) return null
    const linha = decodificarLinha(geometria)
    // a linha de ANTES (outra ordem) não se corta pelos pontos de agora
    return pronta ? separarTrechos(linha, pontosRota) : [linha]
  }, [geometria, pronta, pontosRota])
  const trechos = useMemo(
    () => trechosDaRota(estadoRota, trechosEmLinhaReta(pontosRota)),
    [estadoRota, pontosRota],
  )

  // SESSAO-41 (D-196): a parada avulsa com o marcador próprio, na mesma numeração
  const paradasNoMapa: ParadaNoMapa[] = useMemo(
    () => marcadoresDaRota(ordemMontando),
    [ordemMontando],
  )
  const rotasNoMapa: RotaNoMapa[] = useMemo(
    () => [
      {
        id: 'montagem',
        cor: COR_MONTAGEM,
        paradas: paradasNoMapa,
        trechos: trechosNoMapa,
        recalculando: estadoRota.estado === 'calculando' && trechosNoMapa !== null,
      },
    ],
    [paradasNoMapa, trechosNoMapa, estadoRota.estado],
  )
  const numerosNoMapa = useMemo(() => paradasNoMapa.map((p) => p.numero), [paradasNoMapa])
  // ↩️ 06/11: o "Ver pedidos" do mapa em tela cheia — a rota na ordem.
  const paraVer = useMemo(() => pedidosParaVer(ordemMontando), [ordemMontando])
  const pecas = somarPecas(listaSelecionados)
  const kmTotal = trechos.reduce((s, t) => s + t.km, 0)
  const resumoTrajeto = resumoDoTrajeto(trajeto, trechos, numerosNoMapa)
  const resumoMapa =
    ordemMontando.length === 0
      ? null
      : resumoTrajeto !== null
        ? resumoTrajeto
        : estadoRota.estado === 'pronta'
          ? `${ordemMontando.length} parada(s) · ${pecas} peças · ${formatarDistancia(estadoRota.rota.distancia_m / 1000)} · ${formatarDuracao(estadoRota.rota.duracao_s)} dirigindo`
          : estadoRota.estado === 'calculando'
            ? `${ordemMontando.length} parada(s) · calculando a rota…`
            : pontosRota.length > 0
              ? `${ordemMontando.length} parada(s) · ${formatarDistancia(kmTotal)} em linha reta`
              : `${ordemMontando.length} parada(s) · nenhuma no mapa`

  // ---- gestos ------------------------------------------------------------
  // SESSAO-56 (B1): tirar = só sai da lista; incluir = entra onde o caminho
  // aumenta menos, sem mexer na ordem relativa dos que já estavam (sem ponto
  // no mapa: no fim — e fica lá quando o ponto chegar).
  // ↪️ SESSAO-56 (ajustes — revisão): o gesto é ESTÁVEL (não muda a cada
  // marcação) para o `memo` do CartaoPedido valer — os marcados e a ordem da
  // tela são lidos por ref, e o rascunho muda pela forma funcional.
  const marcadosRef = useRef(marcados)
  const ordemRef = useRef(ordemMontando)
  useEffect(() => {
    marcadosRef.current = marcados
    ordemRef.current = ordemMontando
  })
  const alternar = useCallback((p: PedidoProgramacao) => {
    const sai = marcadosRef.current.has(p.card_id)
    setMarcados((atual) => {
      const novo = new Map(atual)
      if (sai) novo.delete(p.card_id)
      else novo.set(p.card_id, p)
      return novo
    })
    setRascunho((atual) =>
      sai
        ? atual.filter((id) => id !== p.card_id)
        : idsDe(inserirNaRota<ItemMontagem>(ordemRef.current, p)),
    )
  }, [])
  const escolherSugestao = alternar
  const reordenar = useCallback((novos: number[]) => setRascunho(novos), [])
  // a sugestão inteira de novo (o mais perto primeiro) — vira a ordem da tela e fica
  const voltarSugestao = useCallback(() => setRascunho(ordemDaSugestao), [ordemDaSugestao])
  function limpar() {
    setMarcados(new Map())
    setRascunho([])
    setTrajeto('inteira')
    setAvulsas([])
  }

  // SESSAO-41 (D-196): a parada avulsa entra na montagem — ↪️ SESSAO-56: como o
  // pedido, no lugar onde o caminho aumenta menos (sem pino, no fim)
  function porAvulsa(dados: DadosParadaAvulsa) {
    const id = proximoIdAvulsa.current
    proximoIdAvulsa.current -= 1
    const rascunhoParada: RascunhoParada = { ...dados, chave: chaveDoGesto() }
    const item = itemDoRascunho(rascunhoParada, id)
    setAvulsas((atual) => [...atual, item])
    setRascunho(idsDe(inserirNaRota<ItemMontagem>(ordemMontando, item)))
    setJanelaParada(null)
  }
  const tirarAvulsa = useCallback((id: number) => {
    setAvulsas((atual) => atual.filter((a) => a.card_id !== id))
    setRascunho((atual) => atual.filter((x) => x !== id))
  }, [])
  // SESSAO-50 (bloco C): a parada da montagem editada (ainda não está no banco —
  // muda só na tela, com a mesma chave do gesto; o lugar dela na rota não muda)
  function editarRascunho(id: number, dados: DadosParadaAvulsa) {
    setAvulsas((atual) =>
      atual.map((a) =>
        a.card_id === id && !paradaSalva(a.avulsa)
          ? itemDoRascunho({ ...a.avulsa, ...dados }, id)
          : a,
      ),
    )
    setEditandoRascunho(null)
  }
  // e o "Editar" dos balões do mapa (pelo card_id da parada no mapa)
  const aoEditarAvulsaNoMapa = useCallback((cardId: number) => setEditandoRascunho(cardId), [])
  const aoEditarEnderecoNoMapa = useCallback(
    (cardId: number) => {
      const p = porId.get(cardId)
      if (p) setEnderecoDe({ pedidoId: p.pedido_id, numero: p.numero })
    },
    [porId],
  )
  const rascunhoEmEdicao = editandoRascunho !== null ? avulsaPorId.get(editandoRascunho) : undefined

  const programarMutacao = useMutation({
    mutationFn: async (v: {
      data: string
      caminhaoId: number
      rota: number
      /** A montagem NA ORDEM da tela: pedidos e paradas avulsas novas. */
      montagem: ItemMontagem[]
    }): Promise<{ ordemSalva: boolean }> => {
      const cardIds = v.montagem.filter((p) => !ehAvulsa(p)).map((p) => p.card_id)
      const novas = v.montagem.flatMap((p) =>
        ehAvulsa(p) && !paradaSalva(p.avulsa) ? [p.avulsa] : [],
      )
      // ↪️ SESSAO-56 (ajustes — resposta do dono, 23/11): UM pedido sozinho
      // entra pela porta de um pedido só — o banco o põe no lugar mais perto do
      // caminho da rota escolhida (rota vazia = 1ª parada; sem ponto = no fim),
      // sem mexer na ordem dos outros. Uma chamada só. A montagem com vários
      // pedidos continua abaixo: o bloco novo entra no fim, na ordem da tela.
      if (cardIds.length === 1 && novas.length === 0 && v.montagem.length === 1) {
        await programarEntrega({
          cardId: cardIds[0],
          data: v.data,
          caminhaoId: v.caminhaoId,
          rota: v.rota,
        })
        return { ordemSalva: true }
      }
      // D-109: a rota escolhida do caminhão naquele dia (D-128) — quem já está
      // nela fica na ordem dela e os novos entram no FIM, na ordem da montagem.
      // ↪️ SESSAO-56 (B1): a ordem da tela é SEMPRE gravada — acabou a rota que
      // nascia sem ordem "porque ninguém arrastou" (e que se reordenava sozinha
      // ao tirar um pedido ou quando um ponto chegava).
      // SESSAO-41 (D-196): a rota pode já ter parada avulsa (posta em "Já
      // programadas" ou pelo entregador) — elas dividem a ordem com os pedidos.
      const [programadas, paradasDoDia] = await Promise.all([
        listarProgramadas({ data: v.data, caminhaoId: v.caminhaoId, limite: 200 }),
        listarParadasAvulsas({ de: v.data, ate: v.data }).catch((erro: unknown) => {
          // sem parada nova, a leitura das paradas não pode travar o programar de sempre
          if (novas.length === 0) return []
          throw erro
        }),
      ])
      const existentes = programadas.filter((p) => p.rota === v.rota)
      const paradasExistentes = paradasDoDia.filter(
        (p) => p.caminhao_id === v.caminhaoId && p.rota === v.rota,
      )
      if (novas.length === 0 && paradasExistentes.length === 0) {
        const ordem = [...idsDe(ordemDaRota(existentes)), ...cardIds]
        await programarRota({
          data: v.data,
          caminhaoId: v.caminhaoId,
          rota: v.rota,
          cardIds,
          ordem,
        })
        return { ordemSalva: true }
      }

      // Com parada: tudo numa transação (pedidos + paradas + a ordem da tela).
      const tela = v.montagem.map(refDaMontagem)
      const jaNaRota = misturarNaOrdem(existentes, paradasExistentes).map(refDoItem)
      const base = { data: v.data, caminhaoId: v.caminhaoId, rota: v.rota, cardIds, paradas: novas }
      if (jaNaRota.length === 0) {
        await programarRotaComParadas({ ...base, ordem: tela })
        return { ordemSalva: true }
      }
      // A rota já tinha itens: o banco põe a ordem da tela ANTES do que já estava
      // — programa sem ordem e, em seguida, salva o que já estava primeiro e o
      // novo no FIM (como sempre foi). Se só a ordem falhar, a programação fica.
      const ids = await programarRotaComParadas({ ...base, ordem: null })
      try {
        await ordenarRotaComParadas({
          data: v.data,
          caminhaoId: v.caminhaoId,
          rota: v.rota,
          itens: ordemComONovoNoFim(jaNaRota, tela, ids),
        })
        return { ordemSalva: true }
      } catch {
        return { ordemSalva: false }
      }
    },
    onSuccess: async (resultado, v) => {
      const nPedidos = v.montagem.filter((p) => !ehAvulsa(p)).length
      const nParadas = v.montagem.length - nPedidos
      notificar({
        titulo:
          (nPedidos === 1 ? 'Entrega programada' : `${nPedidos} entregas programadas`) +
          (nParadas > 0 ? ` · ${plural(nParadas, 'parada avulsa', 'paradas avulsas')}` : ''),
        descricao: resultado.ordemSalva
          ? undefined
          : 'A ordem não ficou salva (a rota mudou noutra tela) — confira e salve em "Já programadas".',
        tom: resultado.ordemSalva ? 'perfeito' : 'atencao',
      })
      limpar()
      setConfirmando(false)
      await Promise.all([
        clienteQuery.invalidateQueries({ queryKey: ['programacao'] }),
        clienteQuery.invalidateQueries({ queryKey: ['programadas'] }),
        clienteQuery.invalidateQueries({ queryKey: ['rotas'] }),
        clienteQuery.invalidateQueries({ queryKey: ['paradas-avulsas'] }),
        clienteQuery.invalidateQueries({ queryKey: ['entregas-do-dia'] }),
      ])
      aoProgramar(v.data, v.caminhaoId, v.rota)
    },
    onError: (excecao) =>
      notificar({
        titulo: 'Não deu para programar',
        descricao: excecao instanceof Error ? excecao.message : undefined,
        tom: 'danificado',
      }),
  })

  const opcoesCaminhao = caminhoes.map((c) => ({
    valor: String(c.id),
    rotulo: c.placa ? `${c.nome} · ${c.placa}` : c.nome,
  }))
  const semPonto = ordemMontando.filter((p) => !temPonto(p)).length
  const nAvulsas = avulsas.length
  // SESSAO-86: a montagem é só o pedido que saiu da rota pela resposta do cliente
  const soORemarcavel =
    listaSelecionados.length === 1 && nAvulsas === 0 && !!listaSelecionados[0].aviso_cliente
  // ↩️ Ajuste do dono (06/11): o "Adicionar parada avulsa" mora UMA vez, no topo
  // do mapa (saiu de baixo do mapa e do cabeçalho da rota), e a explicação foi
  // para o ? ao lado dele.
  const botaoParada = (
    <span className="flex shrink-0 items-center gap-0.5">
      <Pode permissao="rotas.parada.salvar">
        <Botao
          variante="secundaria"
          tamanho="sm"
          icone={<MapPinPlus />}
          onClick={() => setJanelaParada(Date.now())}
        >
          Adicionar parada avulsa
        </Botao>
      </Pode>
      <Dica rotulo="Como montar a rota" compacta>
        Marque pedidos na lista para montar a rota — ela sai da fábrica, passa pelas entregas e
        volta. Dá para pôr também uma parada avulsa (buscar material, passar num endereço).
      </Dica>
    </span>
  )

  return (
    // duas colunas só quando a ÁREA da tela tem espaço (container, não janela — E-30):
    // com os dois menus abertos numa tela de 1024, a lista ficava com 221 px. Numa
    // coluna só: "Na rota" → mapa → a lista; em duas: o mapa à direita, fixo.
    // ↩️ SESSAO-38 (pedido do dono, imagem 3): a coluna da esquerda é UMA pilha
    // ("Na rota" + "Sem programação") — antes eram duas linhas de grade e a linha
    // de cima esticava até a altura do mapa, deixando um vão entre "Na rota" e a
    // lista. Agora "Na rota" só existe com pedido marcado e cresce na medida em
    // que a lista encolhe; o "Ordenar por" fica no cabeçalho da lista.
    <div className="@container flex flex-col gap-5">
      <div className="flex flex-col gap-5 @3xl:grid @3xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] @3xl:items-start">
        {/* Numa coluna só esta pilha "some" (contents) e cada parte vai para a sua vez (order). */}
        <div className="contents @3xl:col-start-1 @3xl:row-start-1 @3xl:flex @3xl:min-w-0 @3xl:flex-col @3xl:gap-5">
          {/* Rota programada (↩️ SESSAO-41, era "Na rota"): os marcados sobem,
              numerados, e se arrastam (D-111) — com as paradas avulsas no meio. */}
          {ordemMontando.length > 0 && (
            <section className="order-1 flex min-w-0 flex-col gap-2 rounded-dm-lg border border-acao-ativa bg-superficie-sutil p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-base">
                  <Route aria-hidden className="size-5 text-texto-suave" />
                  Rota programada{' '}
                  <span className="text-sm font-normal text-texto-suave tabular-nums">
                    ({ordemMontando.length} · {pecas} {pecas === 1 ? 'peça' : 'peças'})
                  </span>
                </h2>
              </div>
              <p className="text-xs text-texto-suave">
                {ajustada
                  ? 'Ordem da montagem (diferente da sugestão) — ela não muda sozinha'
                  : 'Ordem sugerida: o mais perto, a partir da fábrica'}{' '}
                · arraste para mudar
              </p>
              <ListaArrastavel
                ids={idsMontando}
                rotulo="Pedidos e paradas na rota, na ordem"
                aoReordenar={reordenar}
              >
                {(id, indice) => {
                  const a = avulsaPorId.get(id)
                  if (a) {
                    return (
                      // SESSAO-50 (bloco C): os botões numa linha própria embaixo (Editar ·
                      // Tirar) — ao lado do cartão eles espremiam o texto em 375 px
                      <div className="flex min-h-toque-lg flex-col gap-2 rounded-dm-lg border border-acao-ativa bg-superficie p-3">
                        <div className="flex min-w-0 items-start gap-3">
                          <NumeroParadaAvulsa numero={indice + 1} />
                          <CartaoParadaAvulsa parada={a.avulsa} />
                        </div>
                        <span className="flex flex-wrap justify-end gap-2">
                          <Botao
                            variante="secundaria"
                            icone={<Pencil />}
                            aria-label={`Editar a parada "${a.avulsa.titulo}"`}
                            onClick={() => setEditandoRascunho(id)}
                          >
                            Editar
                          </Botao>
                          <Botao
                            variante="fantasma"
                            icone={<X />}
                            aria-label={`Tirar a parada "${a.avulsa.titulo}" da rota`}
                            onClick={() => tirarAvulsa(id)}
                          >
                            Tirar
                          </Botao>
                        </span>
                      </div>
                    )
                  }
                  const p = porId.get(id)
                  if (!p) return null
                  return (
                    // div, não label: tocar no cartão não tira o pedido da rota (só a caixinha)
                    <div className="flex min-h-toque-lg items-start gap-3 rounded-dm-lg border border-acao-ativa bg-superficie p-3">
                      <input
                        type="checkbox"
                        className="mt-1 size-5 shrink-0 accent-marca-500"
                        checked
                        onChange={() => alternar(p)}
                        aria-label={`Tirar o pedido ${p.numero} da rota`}
                      />
                      <span
                        className="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-acao text-xs font-bold text-acao-texto tabular-nums"
                        aria-label={`${indice + 1}ª parada`}
                      >
                        {indice + 1}
                      </span>
                      <CartaoPedido
                        pedido={p}
                        aoMarcarNoMapa={p.geo_chave && podeMarcarNoMapa ? () => setPontoDe(p) : undefined}
                        aoEditarEndereco={
                          podeEditarEndereco
                            ? () => setEnderecoDe({ pedidoId: p.pedido_id, numero: p.numero })
                            : undefined
                        }
                      />
                    </div>
                  )
                }}
              </ListaArrastavel>
            </section>
          )}

          <section className="order-3 flex min-w-0 flex-col gap-3">
            {/* ↩️ 06/11: a explicação foi para o i ao lado do título (relative: o
                balão ancora nesta linha). */}
            <div className="relative flex items-center gap-1">
              <h2 className="text-base">
                Sem programação{' '}
                <span className="text-sm font-normal text-texto-suave tabular-nums">
                  ({dados?.total_geral ?? 0})
                </span>
              </h2>
              <Dica rotulo="Sobre os pedidos sem programação" compacta>
                Todos os pedidos em andamento ainda sem rota — prontos, em produção ou ainda no PCP.
                Programado, o pedido passa para "Já programadas".
              </Dica>
            </div>
            <FiltrosProgramar escolha={escolha} aoMudar={setEscolha} dados={dados} />
            {filtrando && dados && (
              <p className="text-sm text-texto-suave tabular-nums" aria-live="polite">
                {totalCandidatos === 1
                  ? '1 pedido bate com os filtros'
                  : `${totalCandidatos} pedidos batem com os filtros`}
                {isFetching && ' · atualizando…'}
              </p>
            )}
            {isPending && <p className="text-sm text-texto-fraco">Carregando…</p>}
            {!isPending && pedidos.length === 0 && (
              <p className="rounded-dm border border-borda bg-superficie p-4 text-sm text-texto-suave">
                {filtrando
                  ? 'Nenhum pedido bate com os filtros. Limpe os filtros para ver todos.'
                  : 'Nenhum pedido em andamento sem programação.'}
              </p>
            )}
            {totalCandidatos > pedidos.length && (
              <p className="text-xs text-atencao-texto tabular-nums">
                Mostrando os {pedidos.length} primeiros de {totalCandidatos} — use a busca e os
                filtros para achar os outros.
              </p>
            )}
            <ul className="flex flex-col gap-2">
              {listaOrdenada.map((p) => {
                const distancia = sugestaoDe.get(p.card_id)
                return (
                  <li key={p.card_id}>
                    <label
                      className={cn(
                        'flex min-h-toque-lg cursor-pointer items-start gap-3 rounded-dm-lg border bg-superficie p-3',
                        distancia !== undefined ? 'border-atencao-borda' : 'border-borda',
                      )}
                    >
                      <input
                        type="checkbox"
                        className="mt-1 size-5 shrink-0 accent-marca-500"
                        checked={false}
                        onChange={() => alternar(p)}
                        aria-label={`Selecionar o pedido ${p.numero}`}
                      />
                      <CartaoPedido
                        pedido={p}
                        aoMarcarNoMapa={p.geo_chave && podeMarcarNoMapa ? () => setPontoDe(p) : undefined}
                        aoEditarEndereco={
                          podeEditarEndereco
                            ? () => setEnderecoDe({ pedidoId: p.pedido_id, numero: p.numero })
                            : undefined
                        }
                        selo={
                          distancia !== undefined ? (
                            <span className="rounded-full bg-atencao-fundo px-2 py-0.5 text-xs font-medium text-atencao-texto">
                              sugestão · {formatarDistancia(distancia)}
                            </span>
                          ) : undefined
                        }
                      />
                    </label>
                    {p.reserva && (
                      <div className="-mt-1 flex flex-wrap items-center gap-2 rounded-b-dm-lg border border-t-0 border-borda bg-superficie-sutil px-3 py-2 text-sm">
                        <span className="inline-flex items-center gap-1 font-semibold text-texto">
                          <Bookmark className="size-4" aria-hidden />
                          Reservado: {dataLegivel(p.reserva.dia)} ·{' '}
                          {p.reserva.caminhao_id == null
                            ? 'o dia (caminhão a definir)'
                            : `${p.reserva.caminhao_nome ?? 'caminhão'} · Saída ${p.reserva.rota}`}
                        </span>
                        {p.reserva.vendedor && <span className="text-texto-suave">({p.reserva.vendedor})</span>}
                        {podeProgramar && p.reserva.caminhao_id != null && (
                          <Botao
                            tamanho="sm"
                            variante="secundaria"
                            className="min-h-11"
                            icone={<Truck />}
                            carregando={naReserva.isPending && naReserva.variables?.card_id === p.card_id}
                            onClick={() => naReserva.mutate(p)}
                          >
                            Programar na reserva
                          </Botao>
                        )}
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          </section>
        </div>

        {/* ↩️ Ajuste do dono (06/11 — "ficou sobreposto à linha de baixo e o scroll
            não desce até lá"): a coluna do mapa cabe na tela — gruda logo abaixo da
            barra escura de cima (44 px) e, com a barra de baixo à vista, para antes
            dela; o que passar rola por dentro. */}
        <section
          className={cn(
            'order-2 flex min-w-0 flex-col gap-3 @3xl:sticky @3xl:top-[calc(var(--dm-topo-fixo,2.75rem)+0.75rem)] @3xl:col-start-2 @3xl:row-start-1 @3xl:self-start @3xl:overflow-x-hidden @3xl:overflow-y-auto',
            ordemMontando.length > 0
              ? '@3xl:max-h-[calc(100dvh-var(--dm-topo-fixo,2.75rem)-11.75rem)]'
              : '@3xl:max-h-[calc(100dvh-var(--dm-topo-fixo,2.75rem)-1.75rem)]',
          )}
        >
          {/* "Mapa" e o botão da parada numa linha; a legenda embaixo, pequena.
              relative: o balão do i do botão da parada ancora aqui. */}
          <div className="relative flex flex-col gap-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base">Mapa</h2>
              {botaoParada}
            </div>
            <p className="text-xs text-texto-suave">
              F = fábrica (saída e volta) · amarelo numerado = ordem das paradas · quadrado "A" =
              parada avulsa · âmbar = pedidos próximos (até {RAIO_SUGESTAO_KM} km)
            </p>
          </div>
          <MapaProgramacao
            rotas={rotasNoMapa}
            trajeto={trajeto}
            aoMudarTrajeto={setTrajeto}
            resumo={resumoMapa}
            sugestoes={sugestoes}
            aoEscolherSugestao={escolherSugestao}
            paradasParaVer={paraVer}
            classeAltura={
              ordemMontando.length > 0
                ? 'h-[22rem] shrink-0 @3xl:h-[clamp(14rem,calc(100dvh-27rem),32rem)]'
                : 'h-[22rem] shrink-0 @3xl:h-[clamp(16rem,calc(100dvh-11rem),32rem)]'
            }
            aoEditarAvulsa={aoEditarAvulsaNoMapa}
            aoEditarEndereco={podeEditarEndereco ? aoEditarEnderecoNoMapa : undefined}
          />
          {ordemMontando.length > 0 && (
            <PainelRota
              titulo="Rota que você está montando"
              cor={COR_MONTAGEM}
              paradas={ordemMontando}
              estado={estadoRota}
              trechos={trechos}
              trajeto={trajeto}
              ajustada={ajustada}
              aoVoltarSugestao={voltarSugestao}
              compacto
            />
          )}
          {paradasNoMapa.length > MAXIMO_PARADAS && (
            <p className="text-xs text-atencao-texto">
              Mais de {MAXIMO_PARADAS} paradas no mapa: a rota pelas ruas não é calculada —
              mostrando em linha reta.
            </p>
          )}
        </section>
      </div>

      {ordemMontando.length > 0 && (
        <div className="sticky bottom-24 z-10 flex flex-wrap items-center gap-3 rounded-dm-lg border border-acao-ativa bg-superficie p-3 shadow-lg">
          <span className="text-sm text-texto tabular-nums">
            {listaSelecionados.length} pedido(s) · {pecas} {pecas === 1 ? 'peça' : 'peças'}
            {nAvulsas > 0 && ` · ${plural(nAvulsas, 'parada avulsa', 'paradas avulsas')}`}
            {estadoRota.estado === 'pronta' && (
              <span className="text-texto-suave">
                {' '}
                · rota de {formatarDistancia(estadoRota.rota.distancia_m / 1000)} pelas ruas, ida e
                volta
              </span>
            )}
            {semPonto > 0 && (
              <span className="text-texto-suave"> · {semPonto} sem ponto no mapa</span>
            )}
            {listaSelecionados.length === 0 && (
              <span className="text-atencao-texto">
                {' '}
                · marque ao menos um pedido para programar
              </span>
            )}
          </span>
          <span className="ml-auto flex gap-2">
            <Botao variante="fantasma" onClick={limpar}>
              Limpar
            </Botao>
            {!podeProgramar && podeRemarcar && !soORemarcavel && listaSelecionados.length > 0 && (
              <span className="self-center text-xs text-atencao-texto">
                Você só programa o pedido que o cliente pediu para remarcar — um por vez.
              </span>
            )}
            {(podeProgramar || (podeRemarcar && soORemarcavel)) && (
              <Botao
                icone={<Truck />}
                onClick={() => setConfirmando(true)}
                disabled={listaSelecionados.length === 0}
              >
                Programar
              </Botao>
            )}
          </span>
        </div>
      )}

      {confirmando && (
        <ModalProgramar
          titulo={`Programar ${listaSelecionados.length} pedido(s)`}
          resumo={`${listaSelecionados.length} pedido(s) · ${pecas} ${pecas === 1 ? 'peça' : 'peças'}${nAvulsas > 0 ? ` · ${plural(nAvulsas, 'parada avulsa', 'paradas avulsas')}` : ''} — numa rota nova do caminhão, ou ${listaSelecionados.length === 1 && nAvulsas === 0 ? 'numa rota que ele já tem no dia, no lugar mais perto do caminho' : 'no fim de uma rota que ele já tem no dia'}.`}
          diaInicial={hojeIso()}
          caminhaoInicial={caminhaoId}
          opcoesCaminhao={opcoesCaminhao}
          padraoRota="nova"
          carregando={programarMutacao.isPending}
          aoFechar={() => setConfirmando(false)}
          aoConfirmar={(data, caminhao, rota) => {
            setCaminhaoId(String(caminhao))
            programarMutacao.mutate({
              data,
              caminhaoId: caminhao,
              rota,
              montagem: ordemMontando,
            })
          }}
        />
      )}

      <ModalPontoNoMapa
        key={pontoDe ? `ponto-${pontoDe.numero}` : 'ponto-fechado'}
        pedido={pontoDe}
        aoFechar={() => setPontoDe(null)}
      />
      <ModalParadaAvulsa
        key={janelaParada ?? 'parada-fechada'}
        aberto={janelaParada !== null}
        descricao="Buscar material, levar uma peça, passar num endereço — a parada entra na rota que você está montando e é programada junto."
        aoFechar={() => setJanelaParada(null)}
        aoSalvar={porAvulsa}
      />
      {/* SESSAO-50 (bloco C): editar a parada da montagem e o endereço de entrega do pedido */}
      {rascunhoEmEdicao && editandoRascunho !== null && (
        <ModalParadaAvulsa
          key={`editar-rascunho-${editandoRascunho}`}
          aberto
          inicial={dadosDaParada(rascunhoEmEdicao.avulsa)}
          descricao="Mude o título, o endereço, o pino ou a observação — a parada segue no mesmo lugar da rota que você está montando."
          aoFechar={() => setEditandoRascunho(null)}
          aoSalvar={(dados) => editarRascunho(editandoRascunho, dados)}
        />
      )}
      {enderecoDe && (
        <Suspense fallback={null}>
          <JanelaEnderecoPedido
            key={`endereco-${enderecoDe.pedidoId}`}
            pedidoId={enderecoDe.pedidoId}
            numero={enderecoDe.numero}
            aoFechar={() => setEnderecoDe(null)}
          />
        </Suspense>
      )}
    </div>
  )
}
