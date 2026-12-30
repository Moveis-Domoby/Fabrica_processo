import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeftRight, House, Layers, LogOut, UsersRound } from 'lucide-react'
import { AvatarPessoa, Botao, Modal, useNotificacao } from '@/componentes/ui'
import { useSessao } from '@/autenticacao/sessao-contexto'
import type { OperadorIdentificado } from '@/autenticacao/api'
import { buscarSetores, montarJuntos, soltarCardOuLote } from '@/kanban/api'
import { acaoAoSoltar, pedeEstadoAoEnviar } from '@/kanban/arrasto'
import type { AcaoAoSoltar } from '@/kanban/arrasto'
import { useAgora } from '@/kanban/tempo'
import { useQuadro } from '@/kanban/useQuadro'
import { useFiltroDoQuadro } from '@/kanban/filtroQuadro'
import { useOrdemDaFila } from '@/kanban/prioridade'
import { useAbrirCard } from '@/kanban/janela/abrirCard'
import { JanelaDoCardNaUrl } from '@/kanban/janela/JanelaDoCardNaUrl'
import { QuadroKanban } from '@/kanban/componentes/QuadroKanban'
import { ModalMoverCard } from '@/kanban/componentes/ModalMoverCard'
import { ModalLinhaTempo } from '@/kanban/componentes/ModalLinhaTempo'
import { ModalParecer } from '@/kanban/componentes/ModalParecer'
import { ModalConcluirAvulso } from '@/kanban/componentes/ModalConcluirAvulso'
import { ModalMotivoPausa } from '@/kanban/componentes/ModalMotivoPausa'
import { ModalLevarLote } from '@/kanban/componentes/ModalLevarLote'
import { acaoLevaOLote, outrosDoLote } from '@/kanban/lote'
import type { Card } from '@/kanban/tipos'
import { textoPecaConcluida } from '@/kanban/situacaoPlataforma'
import { ModalPinOperador } from '@/tablet/ModalPinOperador'
import { BotaoAtualizarTela } from '@/tablet/BotaoAtualizarTela'
import { BotaoChapas } from '@/kanban/corte/BotaoChapas'
import { ModalPausarGeral } from '@/kanban/componentes/ModalPausarGeral'
import { AvisoCardsEsquecidos } from '@/kanban/componentes/AvisoCardsEsquecidos'
import { responderCardEsquecido, textoDaResposta } from '@/kanban/cardEsquecido'
import type { CardEsquecido } from '@/kanban/cardEsquecido'
import { ModalImagensProduto } from '@/tablet/ModalImagensProduto'
import { PainelPessoasSetor } from '@/tablet/PainelPessoasSetor'
import { presencaDeAgora } from '@/tablet/presenca'
import type { PresencaDoSetor } from '@/kanban/quadro'
import { TecladoPin } from '@/tablet/TecladoPin'
import { cardAuxiliar, setorAuxiliarTodos } from '@/tablet/api'
import { tabletEntrar } from '@/autenticacao/api'
import { prepararSom, tocarSomChegada } from '@/tablet/som'
import { useRecargaSegura } from '@/lib/versaoNova'
import { cancelarRecarga, prepararRecarga, recarregar } from '@/lib/recarga'
import { AvisoVersaoNova } from '@/componentes/AvisoVersaoNova'
import { pode } from '@/permissoes/motor'

const CHAVE_SETOR = 'plt-tela-setor-id'

/** O gesto que espera o PIN: um card solto numa coluna, ou o Concluir do avulso. */
type GestoComPin =
  | {
      tipo: 'soltar'
      card: Card
      etapaId: number | null
      acao: AcaoAoSoltar
      rotulo: string
      /** SESSAO-42 ("Concluir o lote"): levar o lote inteiro junto. */
      lote: boolean
    }
  | { tipo: 'concluir_avulso'; card: Card; rotulo: string }
  /** SESSAO-42 ("Montar juntos"): iniciar de uma vez os cards marcados na fila — o PIN diz quem monta. */
  | { tipo: 'montar_juntos'; cards: Card[]; rotulo: string }
  /** SESSAO-36 (D-146): entrar no card em execução como AUXILIAR (tempo próprio). */
  | { tipo: 'auxiliar'; card: Card; rotulo: string }
  /** SESSAO-37 (D-147): ajudar em TODOS os cards em execução do setor de uma vez. */
  | { tipo: 'auxiliar_todos'; rotulo: string }
  /** SESSAO-37 (D-147): a pessoa se pausa em tudo (o card segue com quem ficou). */
  | { tipo: 'pausar_geral'; rotulo: string }
  /** SESSAO-41 · ajuste (D-198): a resposta ao "ainda tem alguém?" do card esquecido. */
  | { tipo: 'card_esquecido'; item: CardEsquecido; aindaTem: boolean; rotulo: string }

/**
 * A TELA DO SETOR (SESSAO-07 / D-06 / D-28): o que o chão de fábrica vê o dia
 * inteiro. O dispositivo fica logado numa conta própria e mostra o setor em
 * tela cheia; card novo chega em tempo real com um som discreto. O operador
 * NÃO navega — ele age, e cada gesto pede o PIN e sai no nome de quem digitou.
 *
 * SESSAO-24 (dono, 27/09 — "tudo arrastando, é mais rápido"): a tela virou o
 * QUADRO de colunas do setor, só por arrasto. Soltar o card pede o PIN; na
 * etapa de trabalho o tempo do operador começa (com a confirmação de
 * recebimento antes, quando o setor pede o estado na chegada — D-126); na
 * etapa que leva a outro setor, o card segue (o estado da peça é perguntado só
 * quando o setor pede ao enviar); na EXPEDIÇÃO da LIMPEZA E EMBALAGEM, a peça
 * é concluída (D-127). Dados do produto, nunca do cliente (D-28).
 *
 * A mesma tela serve o celular pessoal logado: aparece o setor da pessoa.
 *
 * SESSAO-31 (Lei §2/§4): o quadro numa requisição e ao vivo pelo websocket do
 * setor — saiu a escuta da tabela de cards inteira e o relógio de 20 s. Soltar
 * o card em execução no PARADO (§4): o PIN, depois o motivo.
 */
export function TelaSetor() {
  const { perfil, vinculos, carregando, sair } = useSessao()
  // Pedido do dono (19/10): o tablet aberto pelo PIN do setor ganha o "Sair".
  const [confirmandoSaida, setConfirmandoSaida] = useState(false)
  const notificar = useNotificacao()
  const clienteQuery = useQueryClient()
  const agora = useAgora()
  const abrirCard = useAbrirCard()
  // Ajuste do dono (14/10 noite): o tablet fica o dia todo aberto — avisa versão nova.
  // ↩️ SESSAO-48 (frente 5): e se atualiza sozinho só no momento seguro — sem
  // janela aberta (o PIN é digitado numa) e 1 minuto sem toque; até lá, o aviso.
  const versaoNova = useRecargaSegura()

  const qualquerSetor = pode(perfil, 'producao.setor.qualquer')
  // SESSAO-36 (D-146): a conta de dispositivo do setor — entrou pelo PIN do setor.
  const contaTablet = perfil?.conta_tablet === true

  const { data: setores = [] } = useQuery({
    queryKey: ['setores'],
    queryFn: () => buscarSetores(),
  })

  // Setores que ESTE dispositivo pode exibir: os vínculos da conta (admin vê
  // todos). O PCP fica de fora — ele tem tela própria, mais completa (D-22) —
  // e os fins de linha também (o operador não trabalha neles).
  const idsVinculados = new Set(vinculos.map((v) => v.setor_id))
  const opcoes = setores.filter(
    (s) => s.papel_no_fluxo === 'producao' && (qualquerSetor || idsVinculados.has(s.id)),
  )

  const [setorId, setSetorId] = useState<number | null>(() => {
    try {
      const salvo = localStorage.getItem(CHAVE_SETOR)
      return salvo ? Number(salvo) : null
    } catch {
      return null
    }
  })
  const setor = opcoes.find((s) => s.id === setorId) ?? null

  function escolherSetor(id: number | null) {
    setSetorId(id)
    try {
      if (id === null) localStorage.removeItem(CHAVE_SETOR)
      else localStorage.setItem(CHAVE_SETOR, String(id))
    } catch {
      // sem localStorage: só não fica lembrado
    }
  }

  // Um vínculo só e nada salvo → a tela já abre no setor da pessoa (D-06).
  if (setorId === null && opcoes.length === 1) {
    escolherSetor(opcoes[0].id)
  }

  // ------------------------------------------------------------------
  // O quadro numa requisição, ao vivo pelo websocket do setor (SESSAO-31) —
  // a mesma chave de cache do quadro do setor.
  // ------------------------------------------------------------------
  // SESSAO-38 (D-154): a ordem da fila (o servidor ordena; lembrada no aparelho).
  const [ordemFila, mudarOrdemFila] = useOrdemDaFila('quadro')
  // SESSAO-40 (D-187): o filtro pelo nº do pedido ou nome (o servidor filtra).
  const filtroQuadro = useFiltroDoQuadro()
  const quadro = useQuadro(setor?.id, ordemFila, filtroQuadro.aplicado)
  const {
    etapas,
    colunas,
    cards,
    pedidosPorId,
    execucoesPorCard,
    nomesUsuarios,
    pessoas,
    camposPorCard,
    presencas: presencasLidas,
    auxiliosPorCard,
    esquecidos,
    temposPorCard,
  } = quadro
  // SESSAO-41 (D-189): quem está no setor AGORA — a carência de 15 min e a
  // saída de 1 h andam com o relógio da tela (nada é buscado de novo).
  const presencas = useMemo(
    () =>
      presencasLidas
        .map((p) => presencaDeAgora(p, agora))
        .filter((p): p is PresencaDoSetor => p !== null),
    [presencasLidas, agora],
  )
  const totalNoSetor = [...colunas.values()].reduce((soma, c) => soma + c.total, 0)
  // SESSAO-37 (D-147): cards com ajuda ATIVA agora — o dono pausado não os derruba.
  const cardsComAjudaAtiva = new Set(
    [...auxiliosPorCard.entries()]
      .filter(([, lista]) => lista.some((a) => a.pausado_em === null))
      .map(([id]) => id),
  )

  // Som discreto quando um card NOVO aparece no setor (D-28) — nunca na
  // primeira carga nem ao trocar de setor.
  // SESSAO-40: trocar ou limpar o filtro também não toca (os cards "novos" são
  // só os que o filtro escondia).
  const filtroDaTela = quadro.filtroAplicado
  const vistos = useRef<{
    setorId: number | null
    filtro: string | null | undefined
    ids: Set<number>
  } | null>(null)
  useEffect(() => {
    if (filtroDaTela === undefined) return // o quadro do filtro novo ainda não chegou
    const atuais = new Set(cards.map((c) => c.id))
    const base = vistos.current
    if (
      base &&
      base.setorId === setorId &&
      base.filtro === filtroDaTela &&
      [...atuais].some((id) => !base.ids.has(id))
    ) {
      tocarSomChegada()
    }
    vistos.current = { setorId, filtro: filtroDaTela, ids: atuais }
  }, [cards, setorId, filtroDaTela])

  // ------------------------------------------------------------------
  // Gestos com PIN (D-06): soltar o card pede o PIN; o resto vem depois.
  // ------------------------------------------------------------------
  const [gestoComPin, setGestoComPin] = useState<GestoComPin | null>(null)
  const [encaminhando, setEncaminhando] = useState<{
    card: Card
    acao: Extract<AcaoAoSoltar, { tipo: 'encaminhar' }>
    operador: OperadorIdentificado
    lote: boolean
  } | null>(null)
  const [concluindo, setConcluindo] = useState<{
    card: Card
    acao: Extract<AcaoAoSoltar, { tipo: 'concluir' }>
    operador: OperadorIdentificado
    lote: boolean
  } | null>(null)
  // SESSAO-42 ("Concluir o lote"): a pergunta "só este ou o lote todo?" vem antes do PIN.
  const [perguntaLote, setPerguntaLote] = useState<{
    card: Card
    etapaId: number | null
    quantos: number
    destino: string
  } | null>(null)
  const [contextoParecer, setContextoParecer] = useState<{
    card: Card
    etapaId: number
    operador: OperadorIdentificado
  } | null>(null)
  const [cardFotos, setCardFotos] = useState<Card | null>(null)
  const [cardHistorico, setCardHistorico] = useState<Card | null>(null)
  const [concluindoAvulso, setConcluindoAvulso] = useState<{
    card: Card
    operadorId: string
  } | null>(null)
  const [parando, setParando] = useState<{
    card: Card
    acao: Extract<AcaoAoSoltar, { tipo: 'parar' }>
    operadorId: string
  } | null>(null)
  // SESSAO-36: o painel das pessoas do setor (o ícone do canto superior direito)
  const [painelPessoas, setPainelPessoas] = useState(false)
  // SESSAO-36: trocar de setor na conta de tablet = o PIN do setor de destino
  const [trocandoSetor, setTrocandoSetor] = useState(false)
  const [pinTroca, setPinTroca] = useState('')
  const [erroTroca, setErroTroca] = useState('')
  const [trocando, setTrocando] = useState(false)

  // Com o websocket conectado, o aviso do setor relê o quadro; sem ele, a tela relê.
  async function invalidarQuadro(forcar = false) {
    await Promise.all([
      forcar || !quadro.conectado ? quadro.reler() : Promise.resolve(),
      clienteQuery.invalidateQueries({ queryKey: ['linha-tempo'] }),
    ])
  }

  const mutacaoSoltar = useMutation({
    mutationFn: soltarCardOuLote,
    onSuccess: async (resultado) => {
      if (resultado.acao === 'iniciado') notificar({ titulo: 'Tempo começou', tom: 'perfeito' })
      // SESSAO-42: "O lote todo" — quantos foram juntos.
      if (resultado.acao === 'lote')
        notificar({
          titulo: `${resultado.cards ?? 0} cards do lote levados juntos`,
          tom: 'perfeito',
        })
      if (resultado.acao === 'concluido')
        notificar({
          titulo: textoPecaConcluida(resultado.destino),
          tom: 'perfeito',
        })
      await invalidarQuadro()
    },
    onError: (excecao) => {
      notificar({
        titulo: 'Não deu para mover o card',
        descricao: excecao instanceof Error ? excecao.message : undefined,
        tom: 'danificado',
      })
      void invalidarQuadro(true)
    },
  })

  const mutacaoAuxiliar = useMutation({
    mutationFn: ({ cardId, operadorId }: { cardId: number; operadorId: string }) =>
      cardAuxiliar(cardId, operadorId),
    onSuccess: async () => {
      notificar({ titulo: 'Você entrou no card — o seu tempo começou', tom: 'perfeito' })
      await invalidarQuadro()
    },
    onError: (excecao) => {
      notificar({
        titulo: 'Não deu para auxiliar',
        descricao: excecao instanceof Error ? excecao.message : undefined,
        tom: 'danificado',
      })
    },
  })

  // SESSAO-37 (D-147): o AJUDAR EM TUDO no nome de quem digitou o PIN, e o
  // PAUSAR GERAL (o motivo vem no modal, depois do PIN).
  const mutacaoAuxiliarTodos = useMutation({
    mutationFn: (operadorId: string) => setorAuxiliarTodos(setorId!, operadorId),
    onSuccess: async (quantos) => {
      notificar({
        titulo: `Entrou em ${quantos} card${quantos === 1 ? '' : 's'} — o tempo começou em cada um`,
        tom: 'perfeito',
      })
      await invalidarQuadro()
    },
    onError: (excecao) => {
      notificar({
        titulo: 'Não deu para ajudar em tudo',
        descricao: excecao instanceof Error ? excecao.message : undefined,
        tom: 'danificado',
      })
    },
  })
  const [pausarGeralDe, setPausarGeralDe] = useState<OperadorIdentificado | null>(null)

  // SESSAO-42 ("Montar juntos"): no nome de quem digitou o PIN.
  const mutacaoMontar = useMutation({
    mutationFn: ({ cards, operadorId }: { cards: Card[]; operadorId: string }) =>
      montarJuntos({ cardIds: cards.map((c) => c.id), operadorId }),
    onSuccess: async (resposta) => {
      notificar({
        titulo: `${resposta.cards.length} cards montando juntos — o tempo começou e se divide entre eles`,
        tom: 'perfeito',
      })
      await invalidarQuadro()
    },
    onError: (excecao) => {
      notificar({
        titulo: 'Não deu para montar juntos',
        descricao: excecao instanceof Error ? excecao.message : undefined,
        tom: 'danificado',
      })
    },
  })

  // SESSAO-41 · ajuste (D-198): a resposta ao card esquecido, no nome de quem
  // digitou o PIN (quem está no card, o líder ou o admin — a trava é do banco).
  const mutacaoEsquecido = useMutation({
    mutationFn: responderCardEsquecido,
    onSuccess: async (resposta) => {
      notificar({
        titulo: textoDaResposta(resposta),
        tom: resposta.situacao === 'respondido' ? 'informativo' : 'perfeito',
      })
      await invalidarQuadro()
    },
    onError: (excecao) => {
      notificar({
        titulo: 'Não deu para responder',
        descricao: excecao instanceof Error ? excecao.message : undefined,
        tom: 'danificado',
      })
    },
  })

  function aoOperadorIdentificado(operador: OperadorIdentificado) {
    const gesto = gestoComPin
    if (!gesto) return
    setGestoComPin(null)
    notificar({ titulo: `${operador.nome} identificado`, tom: 'perfeito' })
    if (gesto.tipo === 'card_esquecido') {
      mutacaoEsquecido.mutate({
        cardId: gesto.item.card_id,
        aindaTem: gesto.aindaTem,
        operadorId: operador.usuario_id,
      })
      return
    }
    if (gesto.tipo === 'auxiliar') {
      // SESSAO-36: o PIN identifica quem entra no card como auxiliar.
      mutacaoAuxiliar.mutate({ cardId: gesto.card.id, operadorId: operador.usuario_id })
      return
    }
    if (gesto.tipo === 'auxiliar_todos') {
      mutacaoAuxiliarTodos.mutate(operador.usuario_id)
      return
    }
    if (gesto.tipo === 'pausar_geral') {
      setPausarGeralDe(operador)
      return
    }
    if (gesto.tipo === 'montar_juntos') {
      mutacaoMontar.mutate({ cards: gesto.cards, operadorId: operador.usuario_id })
      return
    }
    if (gesto.tipo === 'concluir_avulso') {
      setConcluindoAvulso({ card: gesto.card, operadorId: operador.usuario_id })
      return
    }
    const { card, etapaId, acao, lote } = gesto
    // SESSAO-31 (D-126): o estado só é perguntado quando o setor pede ao enviar.
    if (acao.tipo === 'encaminhar' && setor && pedeEstadoAoEnviar(setor, card)) {
      setEncaminhando({ card, acao, operador, lote })
    } else if (
      acao.tipo === 'concluir' &&
      card.tipo === 'unidade' &&
      setor &&
      pedeEstadoAoEnviar(setor, card)
    ) {
      setConcluindo({ card, acao, operador, lote })
    } else if (acao.tipo === 'parar') {
      // SESSAO-31 (§4): o motivo da parada, no nome de quem digitou o PIN.
      setParando({ card, acao, operadorId: operador.usuario_id })
    } else if (acao.tipo === 'iniciar' && etapaId !== null && card.parecer_pendente_id != null) {
      // A chegada ficou pendente: a confirmação vem antes do trabalho, no nome do MESMO operador.
      setContextoParecer({ card, etapaId, operador })
    } else {
      if ((acao.tipo === 'mover' || acao.tipo === 'iniciar') && etapaId !== null) {
        quadro.moverOtimista(card, etapaId)
      }
      mutacaoSoltar.mutate({ card, etapaId, operadorId: operador.usuario_id, lote })
    }
  }

  // ------------------------------------------------------------------
  if (carregando) return null
  if (!perfil) return null

  // Escolha de setor (dispositivo novo, ou conta com vários vínculos).
  if (!setor) {
    return (
      <div className="mx-auto flex min-h-dvh w-full max-w-2xl flex-col justify-center gap-6 p-6">
        <div>
          <h1 className="text-3xl">Tela do setor</h1>
          <p className="mt-1 text-texto-suave">
            Escolha o setor que este dispositivo vai mostrar. O quadro fica em tela cheia e cada
            gesto pede o PIN de quem agir.
          </p>
        </div>
        {opcoes.length === 0 ? (
          <p className="rounded-dm-lg border border-borda bg-superficie p-5 text-texto-suave">
            Esta conta não está vinculada a nenhum setor de produção — fale com a liderança.
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            {opcoes.map((s) => (
              <Botao
                key={s.id}
                variante="secundaria"
                tamanho="galpao"
                larguraTotal
                icone={<Layers />}
                onClick={() => escolherSetor(s.id)}
              >
                {s.nome}
              </Botao>
            ))}
          </div>
        )}
        <Link to="/" className="text-sm text-texto-suave underline">
          Voltar ao início
        </Link>
      </div>
    )
  }

  const setorAtual = setor
  function aoSoltarNaEtapa(card: Card, etapaId: number | null, loteTodo: boolean | null = null) {
    const acao = acaoAoSoltar({ setor: setorAtual, etapas, card, etapaDestinoId: etapaId })
    const destinoNome =
      acao.tipo === 'encaminhar' ? setores.find((s) => s.id === acao.setorDestinoId)?.nome : null
    // SESSAO-42 ("Concluir o lote"): o card montado junto com outros que ainda
    // rodam, solto numa etapa que leva adiante — só ele ou o lote? (antes do PIN)
    if (loteTodo === null && acaoLevaOLote(acao)) {
      const outros = outrosDoLote(card.id, temposPorCard)
      if (outros.length > 0) {
        setPerguntaLote({
          card,
          etapaId,
          quantos: outros.length + 1,
          destino:
            acao.tipo === 'encaminhar'
              ? `Vai para ${destinoNome ?? 'o próximo setor'}.`
              : 'A produção dele termina aqui.',
        })
        return
      }
    }
    const lote = loteTodo === true
    const rotulo = lote
      ? 'Levar o lote todo'
      : acao.tipo === 'encaminhar'
        ? `Mandar para ${destinoNome ?? 'o próximo setor'}`
        : acao.tipo === 'concluir'
          ? card.tipo === 'avulso'
            ? 'Concluir o card'
            : 'Concluir a peça'
          : acao.tipo === 'iniciar'
            ? 'Começar o trabalho'
            : acao.tipo === 'parar'
              ? 'Parar o card'
              : 'Mover'
    setGestoComPin({ tipo: 'soltar', card, etapaId, acao, rotulo, lote })
  }

  return (
    // O primeiro toque em qualquer lugar libera o áudio do navegador (D-28).
    <div className="flex min-h-dvh flex-col" onPointerDown={prepararSom}>
      <header className="flex flex-wrap items-center gap-3 bg-grafite-700 px-4 py-3">
        <h1 className="font-marca text-2xl font-semibold text-white sm:text-3xl">{setor.nome}</h1>
        <span className="rounded-full bg-grafite-600 px-3 py-1 text-sm font-medium text-grafite-100 tabular-nums">
          {totalNoSetor} no setor
        </span>
        {/* flex-wrap: no celular (375) os botões descem de linha em vez de empurrar o "Sair" para fora */}
        <span className="ml-auto flex flex-wrap items-center justify-end gap-1">
          {/* Ajuste de 12/11 (D-306): no aplicativo não há o "puxar para atualizar" do navegador. */}
          <BotaoAtualizarTela className="text-grafite-100 hover:bg-grafite-600" />
          {/* SESSAO-96: as chapas do FACTORY (só na SECC e na CNC); a marca pede o PIN na conta do tablet */}
          <BotaoChapas setor={setor} modoTablet={contaTablet} className="text-grafite-100 hover:bg-grafite-600" />
          {/* SESSAO-24 (F-07): alvo de toque de 44px também no cabeçalho do tablet (D-06). */}
          {(contaTablet || opcoes.length > 1) && (
            <Botao
              variante="fantasma"
              icone={<ArrowLeftRight />}
              className="text-grafite-100 hover:bg-grafite-600"
              onClick={() => {
                // SESSAO-36 (D-146): na conta do tablet, trocar de setor pede o
                // PIN do setor de DESTINO, sempre.
                if (contaTablet) {
                  setPinTroca('')
                  setErroTroca('')
                  setTrocandoSetor(true)
                } else {
                  escolherSetor(null)
                }
              }}
            >
              Trocar setor
            </Botao>
          )}
          {/* SESSAO-36 (D-146 resp. 9): as pessoas ativas no setor, com foto. */}
          <button
            type="button"
            aria-label="Pessoas no setor — Pausar, Sair e Entrar"
            onClick={() => setPainelPessoas(true)}
            className="flex min-h-toque-md items-center gap-1 rounded-dm px-2 py-1 hover:bg-grafite-600"
          >
            {presencas.length === 0 ? (
              <UsersRound aria-hidden className="size-6 text-grafite-100" />
            ) : (
              <span className="flex items-center -space-x-2">
                {presencas.slice(0, 3).map((p) => (
                  <AvatarPessoa key={p.usuario_id} nome={p.nome} foto={p.foto} tamanho="sm" />
                ))}
              </span>
            )}
            {presencas.length > 0 && (
              <span className="text-sm font-medium text-grafite-100 tabular-nums">
                {presencas.length}
              </span>
            )}
          </button>
          {/* Pedido do dono (19/10): sair do modo tablet volta à tela de entrar. */}
          {contaTablet && (
            <Botao
              variante="fantasma"
              icone={<LogOut />}
              className="text-grafite-100 hover:bg-grafite-600"
              onClick={() => setConfirmandoSaida(true)}
            >
              Sair
            </Botao>
          )}
          {/* A conta do tablet vive só aqui — o "casa" é das pessoas logadas. */}
          {!contaTablet && (
            <Link to="/" aria-label="Sair da tela do setor">
              <Botao
                variante="fantasma"
                icone={<House />}
                className="text-grafite-100 hover:bg-grafite-600"
              />
            </Link>
          )}
        </span>
      </header>

      <main className="flex-1 p-4">
        {/* SESSAO-41 · ajuste (D-198): "ainda tem alguém neste card?" — o PIN diz quem responde. */}
        <AvisoCardsEsquecidos
          itens={esquecidos}
          ocupado={mutacaoEsquecido.isPending}
          aoResponder={(item, aindaTem) =>
            setGestoComPin({
              tipo: 'card_esquecido',
              item,
              aindaTem,
              rotulo: aindaTem ? 'Ainda tem gente no card' : 'Pausar o card esquecido',
            })
          }
        />
        <p className="mb-3 text-sm text-texto-suave">
          Segure o card e arraste: na etapa de trabalho o seu tempo começa; nas etapas que levam a
          outro setor, ele segue para lá. Cada gesto pede o seu PIN.
        </p>
        <QuadroKanban
          setor={setor}
          etapas={etapas}
          colunas={colunas}
          pedidosPorId={pedidosPorId}
          agora={agora}
          setores={setores}
          tamanho="galpao"
          aoSoltarNaEtapa={(card, etapaId) => aoSoltarNaEtapa(card, etapaId)}
          // SESSAO-42 ("Montar juntos"): o PIN diz quem monta (só no setor que monta em lote).
          aoMontarJuntos={(cardsDoLote) =>
            setGestoComPin({ tipo: 'montar_juntos', cards: cardsDoLote, rotulo: 'Montar juntos' })
          }
          montandoJuntos={mutacaoMontar.isPending}
          aoAbrirConcluir={(card) =>
            card.tipo === 'avulso' &&
            setGestoComPin({ tipo: 'concluir_avulso', card, rotulo: 'Concluir o card' })
          }
          camposPorCard={camposPorCard}
          carregando={quadro.carregando}
          ordem={ordemFila}
          aoMudarOrdem={mudarOrdemFila}
          filtro={{ texto: filtroQuadro.texto, aoMudar: filtroQuadro.mudar }}
          filtrando={Boolean(quadro.filtroAplicado)}
          execucao={{
            execucoesPorCard,
            nomesUsuarios,
            pessoas,
            aoAbrirCard: (card) => abrirCard(card.id),
            // Tablet compartilhado: ninguém é "você" — o PIN diz quem agiu.
            meuUsuarioId: '',
            gestoPendente: mutacaoSoltar.isPending || mutacaoAuxiliarTodos.isPending,
            aoLinhaTempo: setCardHistorico,
            aoFotos: setCardFotos,
            cardsComAjudaAtiva,
            temposPorCard,
            // SESSAO-36 (D-146): o Auxiliar no card em execução — o PIN diz quem entra.
            aoAuxiliar: (card) =>
              setGestoComPin({ tipo: 'auxiliar', card, rotulo: 'Auxiliar no card' }),
            // SESSAO-37 (D-147): o topo da coluna — ajudar em TODOS de uma vez
            // e o pausar geral; o PIN diz de quem é o gesto.
            aoAuxiliarTodos: () =>
              setGestoComPin({ tipo: 'auxiliar_todos', rotulo: 'Ajudar em tudo' }),
            aoPausarGeral: () => setGestoComPin({ tipo: 'pausar_geral', rotulo: 'Pausar geral' }),
          }}
        />
      </main>

      {/* Sair do modo tablet (pedido do dono, 19/10) — com confirmação, para
          ninguém fechar o tablet do setor sem querer. */}
      <Modal
        aberto={confirmandoSaida}
        aoFechar={(v) => !v && setConfirmandoSaida(false)}
        titulo="Sair do modo tablet?"
        descricao={`O tablet volta para a tela de entrar. Para abrir de novo, digite o PIN do setor ${setor.nome}.`}
      >
        <div className="flex justify-end gap-2">
          <Botao variante="secundaria" onClick={() => setConfirmandoSaida(false)}>
            Ficar
          </Botao>
          <Botao icone={<LogOut />} onClick={() => void sair()}>
            Sair do tablet
          </Botao>
        </div>
      </Modal>

      {/* Quem é você? — o PIN antes de qualquer gesto (D-06). */}
      <ModalPinOperador
        acao={gestoComPin ? gestoComPin.rotulo : null}
        setorId={setor.id}
        aoFechar={() => setGestoComPin(null)}
        aoIdentificado={aoOperadorIdentificado}
      />

      {/* SESSAO-37 (D-147): o motivo do pausar geral, no nome de quem digitou o PIN. */}
      <ModalPausarGeral
        aberto={pausarGeralDe !== null}
        operadorId={pausarGeralDe?.usuario_id}
        operadorNome={pausarGeralDe?.nome}
        aoFechar={() => setPausarGeralDe(null)}
        aoPausado={() => void invalidarQuadro()}
      />

      <ModalMoverCard
        modo="encaminhar"
        card={encaminhando?.card ?? null}
        pedido={
          encaminhando?.card.pedido_id != null
            ? pedidosPorId.get(encaminhando.card.pedido_id)
            : undefined
        }
        etapaDestino={encaminhando?.acao.etapa}
        setorDestinoNome={
          encaminhando
            ? setores.find((s) => s.id === encaminhando.acao.setorDestinoId)?.nome
            : undefined
        }
        executorNome={
          encaminhando?.card.executor_atual_id
            ? nomesUsuarios.get(encaminhando.card.executor_atual_id)
            : undefined
        }
        operadorId={encaminhando?.operador.usuario_id}
        lote={encaminhando?.lote}
        aoFechar={() => setEncaminhando(null)}
      />

      <ModalMoverCard
        modo="concluir"
        card={concluindo?.card ?? null}
        pedido={
          concluindo?.card.pedido_id != null
            ? pedidosPorId.get(concluindo.card.pedido_id)
            : undefined
        }
        executorNome={
          concluindo?.card.executor_atual_id
            ? nomesUsuarios.get(concluindo.card.executor_atual_id)
            : undefined
        }
        etapaDestino={concluindo?.acao.etapa}
        operadorId={concluindo?.operador.usuario_id}
        lote={concluindo?.lote}
        aoFechar={() => setConcluindo(null)}
      />

      {/* SESSAO-42 ("Concluir o lote"): só este card ou o lote inteiro? (o PIN vem depois) */}
      <ModalLevarLote
        tamanho="galpao"
        pergunta={perguntaLote}
        aoFechar={() => setPerguntaLote(null)}
        aoEscolher={(loteTodo) => {
          const pendente = perguntaLote
          setPerguntaLote(null)
          if (pendente) aoSoltarNaEtapa(pendente.card, pendente.etapaId, loteTodo)
        }}
      />

      <ModalParecer
        card={contextoParecer?.card ?? null}
        pedido={
          contextoParecer?.card.pedido_id != null
            ? pedidosPorId.get(contextoParecer.card.pedido_id)
            : undefined
        }
        setores={setores}
        nomesUsuarios={nomesUsuarios}
        operadorId={contextoParecer?.operador.usuario_id}
        aoFechar={() => setContextoParecer(null)}
        aoRegistrado={(card, estado) => {
          // 🟢/🟡: o trabalho começa na sequência, no nome do MESMO operador.
          // 🔴 não — o card acabou de ir para DANIFICADO (D-09).
          const contexto = contextoParecer
          if (estado !== 'danificado' && contexto) {
            mutacaoSoltar.mutate({
              card,
              etapaId: contexto.etapaId,
              operadorId: contexto.operador.usuario_id,
            })
          }
        }}
      />

      {/* SESSAO-36 (D-146 resp. 9): as pessoas do setor — Pausar · Sair · Entrar, cada
          gesto com o PIN da própria pessoa. */}
      <PainelPessoasSetor
        aberto={painelPessoas}
        aoFechar={() => setPainelPessoas(false)}
        setorId={setor.id}
        setorNome={setor.nome}
        presencas={presencas}
        aoFeito={() => void invalidarQuadro()}
      />

      {/* SESSAO-36: trocar de setor na conta do tablet = o PIN do setor de destino. */}
      <Modal
        aberto={trocandoSetor}
        aoFechar={(estaAberto) => {
          if (!estaAberto) setTrocandoSetor(false)
        }}
        titulo="Trocar de setor"
        descricao="Digite o PIN do setor de DESTINO — o tablet passa a mostrar só ele."
      >
        <div className="flex flex-col gap-3">
          <TecladoPin
            pin={pinTroca}
            aoMudar={(p) => {
              setErroTroca('')
              setPinTroca(p)
            }}
            aoConfirmar={(p) => {
              setTrocando(true)
              setErroTroca('')
              // SESSAO-48 (frente 5 — o laço da troca de setor): a sessão nova é da
              // conta do setor de destino e a página recarrega UMA vez. Enquanto a
              // troca acontece, esta página não reage à sessão nova (antes ela
              // abria a plataforma com a conta nova E a recarga abria de novo), e o
              // setor de destino fica guardado no aparelho — a página nova abre
              // direto nele. O porquê ("troca de setor") vai para a trilha.
              prepararRecarga()
              tabletEntrar(p)
                .then(({ setor: destino }) => {
                  try {
                    localStorage.setItem(CHAVE_SETOR, String(destino.id))
                  } catch {
                    // sem localStorage: a página nova abre no único setor da conta
                  }
                  recarregar('troca_setor')
                })
                .catch((excecao: unknown) => {
                  cancelarRecarga()
                  setPinTroca('')
                  setErroTroca(
                    excecao instanceof Error ? excecao.message : 'Não deu certo. Tente de novo.',
                  )
                  setTrocando(false)
                })
            }}
            conferindo={trocando}
          />
          {erroTroca && (
            <p className="text-center text-sm text-danificado-forte" role="alert">
              {erroTroca}
            </p>
          )}
        </div>
      </Modal>

      {/* SESSAO-31: a janela do card no tablet — só para ver, sem dado de cliente (D-28). */}
      <JanelaDoCardNaUrl modo="tablet" />
      <AvisoVersaoNova nova={versaoNova} sozinha />

      <ModalMotivoPausa
        key={parando ? `parar-${parando.card.id}` : 'parar-fechado'}
        modo="parar"
        card={parando?.card ?? null}
        etapaId={parando?.acao.etapa.id}
        etapaNome={parando?.acao.etapa.nome}
        pedidoNumero={
          parando?.card.pedido_id != null ? pedidosPorId.get(parando.card.pedido_id)?.numero : null
        }
        operadorId={parando?.operadorId}
        tamanho="galpao"
        aoFechar={() => setParando(null)}
      />

      <ModalConcluirAvulso
        key={concluindoAvulso?.card.id ?? 'concluir-fechado'}
        card={concluindoAvulso?.card ?? null}
        operadorId={concluindoAvulso?.operadorId}
        aoFechar={() => setConcluindoAvulso(null)}
      />

      <ModalImagensProduto
        codigo={cardFotos?.item_codigo ?? null}
        descricao={cardFotos?.item_descricao ?? undefined}
        podeEditar={pode(perfil, 'configuracoes.imagens.enviar')}
        aoFechar={() => setCardFotos(null)}
      />

      <ModalLinhaTempo
        card={cardHistorico}
        pedido={
          cardHistorico?.pedido_id != null ? pedidosPorId.get(cardHistorico.pedido_id) : undefined
        }
        tempoVivo={cardHistorico ? temposPorCard.get(cardHistorico.id) : undefined}
        aoFechar={() => setCardHistorico(null)}
      />
    </div>
  )
}
