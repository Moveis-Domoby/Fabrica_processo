import { lazy, Suspense, useState } from 'react'
import { Link, Navigate } from 'react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Flag, KeyRound, ListChecks, Play, Plus, Printer, X } from 'lucide-react'
import { Botao, Campo, useNotificacao } from '@/componentes/ui'
import { CabecalhoDaTela } from '@/componentes/CabecalhoDaTela'
import { FiltroDoQuadro } from '@/kanban/componentes/FiltroDoQuadro'
import { BotaoChapas } from '@/kanban/corte/BotaoChapas'
import { BotaoOrdemFila } from '@/kanban/componentes/MarcasDoCard'
import { useSessao } from '@/autenticacao/sessao-contexto'
import { setorPinConferir } from '@/autenticacao/api'
import { buscarSetores, montarJuntos, soltarCardOuLote } from '@/kanban/api'
import { cardAuxiliar, setorAuxiliarTodos } from '@/tablet/api'
import { ModalPausarGeral } from '@/kanban/componentes/ModalPausarGeral'
import { acaoAoSoltar, pedeEstadoAoEnviar } from '@/kanban/arrasto'
import { useAgora } from '@/kanban/tempo'
import { useQuadro } from '@/kanban/useQuadro'
import { useFiltroDoQuadro } from '@/kanban/filtroQuadro'
import { useOrdemDaFila } from '@/kanban/prioridade'
import { useAbrirCard } from '@/kanban/janela/abrirCard'
import { QuadroKanban } from '@/kanban/componentes/QuadroKanban'
import { ModalMoverCard } from '@/kanban/componentes/ModalMoverCard'
import { ModalLinhaTempo } from '@/kanban/componentes/ModalLinhaTempo'
import { ModalParecer } from '@/kanban/componentes/ModalParecer'
import { ModalConcluirAvulso } from '@/kanban/componentes/ModalConcluirAvulso'
import { ModalMotivoPausa } from '@/kanban/componentes/ModalMotivoPausa'
import { ModalLevarLote } from '@/kanban/componentes/ModalLevarLote'
import { acaoLevaOLote, outrosDoLote } from '@/kanban/lote'
import type { Card, Etapa } from '@/kanban/tipos'
import { textoPecaConcluida } from '@/kanban/situacaoPlataforma'
import { pode, podeComoGestor, podeNoSetor } from '@/permissoes/motor'
import { Pode } from '@/permissoes/Pode'
import { CARDS_POR_IMPRESSAO } from '@/produtos/etiquetas/api'

// SESSAO-76c (A-034): o "Novo card avulso" é pedaço próprio — só baixa no clique (Lei §9).
// SESSAO-94: as etiquetas das peças dos cards marcados — pedaço próprio (com o QR), só no clique.
const ModalEtiquetas = lazy(() => import('@/produtos/etiquetas/ModalEtiquetas'))
const ModalNovoCardAvulso = lazy(() =>
  import('@/kanban/lancamento/ModalNovoCardAvulso').then((m) => ({ default: m.ModalNovoCardAvulso })),
)

/**
 * O quadro de um setor (RF-01): etapas internas como colunas, cards de
 * unidade. Quem vê: gente do setor e admin — o RLS garante por baixo, a tela
 * só evita a página vazia. Cada coluna pagina no servidor (SESSAO-22).
 *
 * SESSAO-24 (dono, 27/09 — "tudo arrastando, é mais rápido"): o quadro é SÓ
 * ARRASTO. Soltar na etapa de início inicia o tempo de quem arrastou (a
 * confirmação de recebimento vem antes, quando o setor pede o estado na
 * chegada — D-126); soltar numa etapa que leva a outro setor manda a peça
 * adiante (perguntando o estado só quando o setor pede ao enviar); soltar na
 * EXPEDIÇÃO da LIMPEZA E EMBALAGEM conclui a produção (D-127); o resto é só
 * mover.
 *
 * SESSAO-31 (Lei §2/§4 — regra 18): o quadro abre com UMA requisição e fica ao
 * vivo pelo websocket do setor (useQuadro) — sem relógio. O card avulso
 * (D-125) anda igual e tem o botão "Concluir". Soltar o card em execução no
 * PARADO (a etapa que pede o motivo — §4) pergunta o motivo antes.
 */
/** SESSAO-37 (D-147): setores que a linha de produção destravou pelo PIN nesta visita. */
const setoresDestravados = new Set<number>()

export function QuadroSetor({ setorId }: { setorId: number }) {
  const { perfil, vinculos, carregando } = useSessao()
  const notificar = useNotificacao()
  const clienteQuery = useQueryClient()
  const agora = useAgora()
  const abrirCard = useAbrirCard()

  // SESSAO-74: o que a pessoa faz aqui sai das permissões dela, neste setor.
  const veOQuadro =
    pode(perfil, 'producao.quadro.ver_todos') || podeNoSetor(perfil, vinculos, 'producao.quadro.ver', setorId)
  const soOlha = !podeNoSetor(perfil, vinculos, 'producao.card.executar', setorId)
  // SESSAO-76c: a mesma pergunta da porta de mover (quem é da logística move com o próprio PIN)
  const podeMoverCard = pode(perfil, 'producao.card.mover') || pode(perfil, 'producao.pin.mover_logistica')
  // SESSAO-76c (A-034): o card avulso nasce no quadro do setor para quem pode criar
  const [criandoAvulso, setCriandoAvulso] = useState(false)
  // SESSAO-94 (as etiquetas): marcar vários cards e imprimir as etiquetas de todos
  // (nulo = fora do modo de marcar); `imprimindo` = os marcados, na ordem do quadro.
  const [marcadosEtiqueta, setMarcadosEtiqueta] = useState<{ setorId: number; ids: Set<number> } | null>(null)
  const [imprimindo, setImprimindo] = useState<number[] | null>(null)
  /** Não é do setor, mas pode abrir com o PIN de entrada dele. */
  const pedePin = !veOQuadro && pode(perfil, 'producao.quadro.espiar_pin')
  const [, marcarDestravado] = useState(0)
  const destravadoAqui = setoresDestravados.has(setorId)

  const { data: setores = [], isPending: carregandoSetores } = useQuery({
    queryKey: ['setores'],
    queryFn: () => buscarSetores(),
  })
  const setor = setores.find((s) => s.id === setorId)

  // SESSAO-31: o quadro inteiro numa requisição e ao vivo pelo websocket do setor.
  // SESSAO-38 (D-154): a ordem da fila (o servidor ordena; lembrada no aparelho).
  const [ordemFila, mudarOrdemFila] = useOrdemDaFila('quadro')
  // SESSAO-40 (D-187 — pedido do dono com o vídeo do Trello): o filtro pelo nº
  // do pedido ou pelo nome do móvel; o servidor filtra cada coluna.
  const filtroQuadro = useFiltroDoQuadro()
  const quadro = useQuadro(
    Number.isFinite(setorId) ? setorId : undefined,
    ordemFila,
    filtroQuadro.aplicado,
  )
  const {
    etapas,
    colunas,
    pedidosPorId,
    execucoesPorCard,
    nomesUsuarios,
    pessoas,
    camposPorCard,
    auxiliosPorCard,
    temposPorCard,
  } = quadro
  // SESSAO-37 (D-147): cards com ajuda ATIVA agora — o dono pausado não os derruba.
  const cardsComAjudaAtiva = new Set(
    [...auxiliosPorCard.entries()]
      .filter(([, lista]) => lista.some((a) => a.pausado_em === null))
      .map(([id]) => id),
  )
  const totalNoSetor = [...colunas.values()].reduce((soma, c) => soma + c.total, 0)

  // SESSAO-24: o que o soltar precisa perguntar antes de ir ao banco.
  // SESSAO-42 ("Concluir o lote"): `lote` = levar o lote inteiro junto.
  const [encaminhando, setEncaminhando] = useState<{
    card: Card
    etapa: Etapa
    lote: boolean
  } | null>(null)
  const [concluindo, setConcluindo] = useState<{ card: Card; etapa: Etapa; lote: boolean } | null>(
    null,
  )
  const [perguntaLote, setPerguntaLote] = useState<{
    card: Card
    etapaId: number | null
    quantos: number
    destino: string
  } | null>(null)
  const [cardParecer, setCardParecer] = useState<Card | null>(null)
  const [inicioDepoisDoParecer, setInicioDepoisDoParecer] = useState<{
    card: Card
    etapaId: number
  } | null>(null)
  const [cardLinhaTempo, setCardLinhaTempo] = useState<Card | null>(null)
  const [concluindoAvulso, setConcluindoAvulso] = useState<Card | null>(null)
  const [parando, setParando] = useState<{ card: Card; etapa: Etapa } | null>(null)

  // Com o websocket conectado, o próprio aviso do setor relê o quadro (1 vez);
  // sem ele, a tela relê por conta própria.
  async function invalidarQuadro(forcar = false) {
    await Promise.all([
      forcar || !quadro.conectado ? quadro.reler() : Promise.resolve(),
      clienteQuery.invalidateQueries({ queryKey: ['linha-tempo'] }),
    ])
  }

  const mutacaoSoltar = useMutation({
    mutationFn: soltarCardOuLote,
    onSuccess: async (resultado) => {
      // SESSAO-42: "O lote todo" — quantos foram juntos.
      if (resultado.acao === 'lote') {
        notificar({
          titulo: `${resultado.cards ?? 0} cards do lote levados juntos`,
          tom: 'perfeito',
        })
      }
      // SESSAO-31 (D-127): a EXPEDIÇÃO concluiu — diz para onde a peça foi.
      if (resultado.acao === 'concluido') {
        notificar({
          titulo: textoPecaConcluida(resultado.destino),
          tom: 'perfeito',
        })
        await Promise.all([
          clienteQuery.invalidateQueries({ queryKey: ['pedidos-aguardo'] }),
          clienteQuery.invalidateQueries({ queryKey: ['produtos-reservados'] }),
          clienteQuery.invalidateQueries({ queryKey: ['aguardo-contagens'] }),
          clienteQuery.invalidateQueries({ queryKey: ['estoque'] }),
        ])
      }
      await invalidarQuadro()
    },
    onError: (excecao) => {
      notificar({
        titulo: 'Não deu para mover o card',
        descricao: excecao instanceof Error ? excecao.message : undefined,
        tom: 'danificado',
      })
      // O card volta para onde estava — o banco recusou a transação inteira.
      void invalidarQuadro(true)
    },
  })

  // SESSAO-36 (D-146): entrar no card em execução como auxiliar, pela sessão.
  const mutacaoAuxiliar = useMutation({
    mutationFn: (cardId: number) => cardAuxiliar(cardId),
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

  // SESSAO-37 (D-147): o AJUDAR EM TUDO — entra em todos os cards em execução
  // do setor de uma vez; e o PAUSAR GERAL (modal com o motivo).
  const mutacaoAuxiliarTodos = useMutation({
    mutationFn: () => setorAuxiliarTodos(setorId),
    onSuccess: async (quantos) => {
      notificar({
        titulo: `Você entrou em ${quantos} card${quantos === 1 ? '' : 's'} — o seu tempo começou em cada um`,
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
  const [pausarGeralAberto, setPausarGeralAberto] = useState(false)

  // SESSAO-42 ("Montar juntos"): no computador, quem monta é a própria sessão.
  const mutacaoMontar = useMutation({
    mutationFn: (cards: Card[]) => montarJuntos({ cardIds: cards.map((c) => c.id) }),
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

  // SESSAO-37 (D-147): a conferência do PIN do setor para a linha de produção.
  const [pinSetor, setPinSetor] = useState('')
  const mutacaoDestravar = useMutation({
    mutationFn: () => setorPinConferir(pinSetor),
    onSuccess: (resultado) => {
      setPinSetor('')
      if (resultado.setor.id !== setorId) {
        notificar({
          titulo: `Esse PIN é do setor ${resultado.setor.nome}`,
          descricao: 'Digite o PIN de entrada DESTE setor para abrir a tela dele.',
          tom: 'atencao',
        })
        return
      }
      setoresDestravados.add(setorId)
      marcarDestravado((x) => x + 1)
    },
    onError: (excecao) => {
      notificar({
        titulo: 'PIN não confere',
        descricao: excecao instanceof Error ? excecao.message : undefined,
        tom: 'danificado',
      })
    },
  })

  if (
    !carregando &&
    !veOQuadro &&
    // quem pode espiar chega até aqui para a tela do PIN decidir
    !pedePin
  )
    return <Navigate to="/" replace />
  if (!perfil) return null
  if (!carregandoSetores && setores.length > 0 && !setor) return <Navigate to="/" replace />
  // O PCP tem quadro próprio, com a liberação de pedidos.
  if (setor?.codigo === 'pcp') return <Navigate to="/producao/pcp" replace />
  if (!setor) return null

  // SESSAO-37 (D-147): a linha de produção abre livre os setores DELA; outro
  // setor só depois do PIN de entrada daquele setor (conferido no servidor).
  if (pedePin && !destravadoAqui) {
    return (
      <div className="flex flex-col gap-3">
        <CabecalhoDaTela titulo={setor.nome} />
        <div className="mx-auto flex max-w-sm flex-col items-center gap-4 py-12 text-center">
          <KeyRound aria-hidden className="size-10 text-texto-fraco" />
          <p className="text-sm text-texto-suave">
            Este setor não é o seu. Para dar uma olhada nele, digite o PIN de entrada DESTE setor (o
            mesmo que abre o tablet dele).
          </p>
          <form
            className="flex items-end gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              if (/^[0-9]{2}$/.test(pinSetor)) mutacaoDestravar.mutate()
            }}
          >
            <div className="w-36">
              <Campo
                rotulo="PIN do setor"
                type="password"
                inputMode="numeric"
                autoComplete="off"
                placeholder="2 dígitos"
                value={pinSetor}
                onChange={(e) => setPinSetor(e.target.value.replace(/\D/g, '').slice(0, 2))}
              />
            </div>
            <Botao
              type="submit"
              carregando={mutacaoDestravar.isPending}
              disabled={!/^[0-9]{2}$/.test(pinSetor)}
            >
              Abrir
            </Botao>
          </form>
        </div>
      </div>
    )
  }

  const terminal = setor.papel_no_fluxo === 'terminal'
  const podeGerirEtapas = podeComoGestor(perfil, vinculos, 'configuracoes.setores.etapas', setorId)
  const setorAtual = setor

  // SESSAO-94: o modo de marcar cards para as etiquetas (só o card do móvel; até 100)
  const marcando = marcadosEtiqueta?.setorId === setor.id ? marcadosEtiqueta.ids : null
  const sairDasEtiquetas = () => setMarcadosEtiqueta(null)
  const imprimirMarcados = () => {
    if (!marcando || marcando.size === 0) return
    // na ordem dos cards no quadro (as colunas da esquerda para a direita, de cima para baixo)
    const naOrdem = [
      ...(colunas.get('chegada')?.cards ?? []),
      ...etapas.flatMap((e) => colunas.get(String(e.id))?.cards ?? []),
    ]
      .map((c) => c.id)
      .filter((id) => marcando.has(id))
    const fora = [...marcando].filter((id) => !naOrdem.includes(id))
    setImprimindo([...naOrdem, ...fora])
  }

  function aoSoltarNaEtapa(card: Card, etapaId: number | null, loteTodo: boolean | null = null) {
    // SESSAO-37 (D-147): o nível logística acompanha só olhando (o banco
    // recusa de todo jeito — aqui a tela poupa o gesto).
    if (soOlha) {
      notificar({
        titulo: 'A logística acompanha a produção só olhando',
        descricao: 'Mover e executar é gesto do pessoal da produção.',
        tom: 'atencao',
      })
      return
    }
    const acao = acaoAoSoltar({ setor: setorAtual, etapas, card, etapaDestinoId: etapaId })
    // SESSAO-76c: mover (de etapa, para outro setor ou concluindo) é uma permissão própria
    if ((acao.tipo === 'mover' || acao.tipo === 'encaminhar' || acao.tipo === 'concluir') && !podeMoverCard) {
      notificar({ titulo: 'Você não tem a permissão de mover card.', tom: 'atencao' })
      return
    }
    // o card que espera o parecer da qualidade só começa com o parecer de quem pode dá-lo
    if (
      acao.tipo === 'iniciar' &&
      card.parecer_pendente_id != null &&
      !podeNoSetor(perfil, vinculos, 'producao.qualidade.parecer', setorId)
    ) {
      notificar({
        titulo: 'Este card espera o parecer da qualidade',
        descricao: 'Você não tem a permissão de dar o parecer — peça a quem pode.',
        tom: 'atencao',
      })
      return
    }
    // SESSAO-42 ("Concluir o lote"): o card montado junto com outros que ainda
    // rodam, solto numa etapa que leva adiante — pergunta antes: só ele ou o lote?
    if (loteTodo === null && acaoLevaOLote(acao)) {
      const outros = outrosDoLote(card.id, temposPorCard)
      if (outros.length > 0) {
        setPerguntaLote({
          card,
          etapaId,
          quantos: outros.length + 1,
          destino:
            acao.tipo === 'encaminhar'
              ? `Vai para ${setores.find((s) => s.id === acao.setorDestinoId)?.nome ?? 'o próximo setor'}.`
              : 'A produção dele termina aqui.',
        })
        return
      }
    }
    const lote = loteTodo === true
    // SESSAO-31 (D-126): o estado da peça só é perguntado quando o setor pede ao enviar.
    if (acao.tipo === 'encaminhar' && pedeEstadoAoEnviar(setorAtual, card)) {
      setEncaminhando({ card, etapa: acao.etapa, lote })
      return
    }
    if (
      acao.tipo === 'concluir' &&
      card.tipo === 'unidade' &&
      pedeEstadoAoEnviar(setorAtual, card)
    ) {
      setConcluindo({ card, etapa: acao.etapa, lote })
      return
    }
    // SESSAO-31 (§4): parar o card em execução pede o motivo.
    if (acao.tipo === 'parar') {
      setParando({ card, etapa: acao.etapa })
      return
    }
    if (acao.tipo === 'iniciar' && etapaId !== null && card.parecer_pendente_id != null) {
      // D-09 item 2 / D-126: o setor confirma a chegada antes do trabalho.
      setInicioDepoisDoParecer({ card, etapaId })
      setCardParecer(card)
      return
    }
    // O card muda de coluna na hora (mover e começar o tempo ficam no setor).
    if ((acao.tipo === 'mover' || acao.tipo === 'iniciar') && etapaId !== null) {
      quadro.moverOtimista(card, etapaId)
    }
    mutacaoSoltar.mutate({ card, etapaId, lote })
  }

  return (
    <div className="flex flex-col gap-3">
      {/* ↩️ Ajuste do dono (06/11 — cabeçalhos compactos): uma linha só — o nome
          do setor com o ?, Etapas do setor e o filtro juntos, a ordem da fila
          encostada à direita. O informativo de baixo foi para o ?. */}
      <CabecalhoDaTela
        titulo={setor.nome}
        selo={
          terminal && (
            <span className="inline-flex items-center gap-1 rounded-full bg-perfeito-fundo px-2.5 py-0.5 text-xs font-medium text-perfeito-texto">
              <Flag aria-hidden className="size-3.5" />
              fim de linha
            </span>
          )
        }
        rotuloAjuda="Como funciona o quadro do setor"
        ajuda={
          <span className="flex flex-col gap-2">
            {/* D-13 (terminais) e D-02 (fila × execução) — código fora da tela (D-27). */}
            <span>
              {terminal
                ? 'Unidade que chega aqui está concluída.'
                : quadro.carregando
                  ? 'Abrindo o quadro…'
                  : quadro.filtroAplicado
                    ? // o texto como foi digitado (o servidor devolve a régua: sem acento/espaço)
                      totalNoSetor === 1
                      ? `1 card bate com o filtro "${filtroQuadro.aplicado ?? quadro.filtroAplicado}".`
                      : `${totalNoSetor} cards batem com o filtro "${filtroQuadro.aplicado ?? quadro.filtroAplicado}".`
                    : `${totalNoSetor} card${totalNoSetor === 1 ? '' : 's'} no setor.`}
            </span>
            {!terminal && (
              <>
                <span>
                  Arraste o card: na etapa de trabalho o seu tempo começa; nas etapas que levam a
                  outro setor, ele segue para lá.
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Play aria-hidden className="size-3.5 shrink-0 text-perfeito-forte" />O ícone
                  verde ao lado do número marca a etapa em que soltar o card começa o tempo.
                </span>
                <span>
                  Para ver as outras colunas, segure o fundo do quadro (ou o botão do meio do mouse)
                  e arraste para o lado.
                </span>
              </>
            )}
          </span>
        }
      >
        {podeGerirEtapas && (
          <Link to={`/estrutura?setor=${setor.id}`}>
            <Botao variante="secundaria" icone={<ListChecks />}>
              Etapas do setor
            </Botao>
          </Link>
        )}
        <Pode permissao="producao.avulso.criar">
          <Botao variante="secundaria" icone={<Plus />} onClick={() => setCriandoAvulso(true)}>
            Novo card avulso
          </Botao>
        </Pode>
        {/* SESSAO-94: marcar vários cards e imprimir as etiquetas das peças de todos */}
        {!terminal && !marcando && pode(perfil, 'producao.card.imprimir_etiquetas') && (
          <Botao
            variante="secundaria"
            icone={<Printer />}
            onClick={() => setMarcadosEtiqueta({ setorId: setor.id, ids: new Set() })}
          >
            Etiquetas
          </Botao>
        )}
        {/* SESSAO-96: as chapas do FACTORY (só na SECC e na CNC) */}
        <BotaoChapas setor={setor} />
        <FiltroDoQuadro
          texto={filtroQuadro.texto}
          aoMudar={filtroQuadro.mudar}
          className="mr-auto"
        />
        <BotaoOrdemFila ordem={ordemFila} aoMudar={mudarOrdemFila} />
      </CabecalhoDaTela>

      {marcando && (
        <div
          role="region"
          aria-label="Marcar cards para as etiquetas"
          className="flex flex-col gap-2 rounded-dm border border-acao bg-acao/10 p-3 sm:flex-row sm:items-center"
        >
          <p className="min-w-0 flex-1 text-sm text-texto" aria-live="polite">
            {marcando.size === 0
              ? 'Toque nos cards dos móveis para marcar. As etiquetas saem na ordem dos cards no quadro.'
              : marcando.size >= CARDS_POR_IMPRESSAO
                ? `${marcando.size} cards marcados — o máximo de uma vez. Imprima estes e depois marque os outros.`
                : marcando.size === 1
                  ? '1 card marcado.'
                  : `${marcando.size} cards marcados.`}
          </p>
          <span className="flex flex-wrap gap-2">
            <Botao icone={<Printer />} disabled={marcando.size === 0} onClick={imprimirMarcados}>
              Imprimir as etiquetas
            </Botao>
            <Botao variante="fantasma" icone={<X />} onClick={sairDasEtiquetas}>
              Cancelar
            </Botao>
          </span>
        </div>
      )}

      <QuadroKanban
        marcacao={
          marcando
            ? {
                marcados: marcando,
                aoAlternar: (card) =>
                  setMarcadosEtiqueta((atual) => {
                    const ids = new Set(atual?.setorId === setor.id ? atual.ids : [])
                    if (ids.has(card.id)) ids.delete(card.id)
                    else if (ids.size < CARDS_POR_IMPRESSAO) ids.add(card.id)
                    return { setorId: setor.id, ids }
                  }),
                podeMarcar: (card, marcado) =>
                  card.tipo === 'unidade' && (marcado || marcando.size < CARDS_POR_IMPRESSAO),
                rotulos: { marcado: 'Marcado para as etiquetas', desmarcado: 'Marcar para as etiquetas' },
              }
            : undefined
        }
        setor={setor}
        etapas={etapas}
        colunas={colunas}
        pedidosPorId={pedidosPorId}
        agora={agora}
        setores={setores}
        aoSoltarNaEtapa={(card, etapaId) => aoSoltarNaEtapa(card, etapaId)}
        aoAbrirConcluir={
          pode(perfil, 'producao.avulso.concluir')
            ? (card) => card.tipo === 'avulso' && setConcluindoAvulso(card)
            : undefined
        }
        // SESSAO-42 ("Montar juntos"): só no setor que monta em lote (o quadro decide pela régua).
        aoMontarJuntos={soOlha || !pode(perfil, 'producao.card.montar_juntos') ? undefined : (cards) => mutacaoMontar.mutate(cards)}
        montandoJuntos={mutacaoMontar.isPending}
        camposPorCard={camposPorCard}
        carregando={quadro.carregando}
        // ↩️ 06/11: o filtro e a ordem moram no cabeçalho da tela (linha única).
        filtrando={Boolean(quadro.filtroAplicado)}
        execucao={{
          execucoesPorCard,
          nomesUsuarios,
          pessoas,
          aoAbrirCard: (card) => abrirCard(card.id),
          meuUsuarioId: perfil.id,
          gestoPendente: mutacaoSoltar.isPending || mutacaoAuxiliarTodos.isPending,
          aoLinhaTempo: setCardLinhaTempo,
          cardsComAjudaAtiva,
          temposPorCard,
          // SESSAO-36 (D-146): no computador o Auxiliar age pela própria sessão.
          // SESSAO-37 (D-147): a logística só olha — sem gesto nenhum.
          ...(soOlha
            ? {}
            : {
                aoAuxiliar: (card: Card) => mutacaoAuxiliar.mutate(card.id),
                aoAuxiliarTodos: () => mutacaoAuxiliarTodos.mutate(),
                aoPausarGeral: () => setPausarGeralAberto(true),
              }),
        }}
      />

      {imprimindo && (
        <Suspense fallback={null}>
          <ModalEtiquetas
            alvo={{ cards: imprimindo }}
            descricao={
              imprimindo.length === 1
                ? 'As etiquetas de todas as peças do card marcado.'
                : `As etiquetas de todas as peças dos ${imprimindo.length} cards marcados, na ordem do quadro.`
            }
            aoFechar={() => setImprimindo(null)}
            aoImprimir={sairDasEtiquetas}
          />
        </Suspense>
      )}

      {criandoAvulso && (
        <Suspense fallback={null}>
          <ModalNovoCardAvulso
            aberto
            setorInicial={{ id: setor.id, nome: setor.nome }}
            aoFechar={() => setCriandoAvulso(false)}
          />
        </Suspense>
      )}

      <ModalPausarGeral
        aberto={pausarGeralAberto}
        aoFechar={() => setPausarGeralAberto(false)}
        aoPausado={() => void invalidarQuadro()}
      />
      {quadro.erro && (
        <p className="rounded-dm border border-danificado-borda bg-danificado-fundo p-3 text-sm text-danificado-texto">
          {quadro.erro instanceof Error ? quadro.erro.message : 'Não deu para carregar o quadro.'}
        </p>
      )}

      <ModalConcluirAvulso
        key={concluindoAvulso?.id ?? 'concluir-fechado'}
        card={concluindoAvulso}
        aoFechar={() => setConcluindoAvulso(null)}
      />

      <ModalMotivoPausa
        key={parando ? `parar-${parando.card.id}` : 'parar-fechado'}
        modo="parar"
        card={parando?.card ?? null}
        etapaId={parando?.etapa.id}
        etapaNome={parando?.etapa.nome}
        pedidoNumero={
          parando?.card.pedido_id != null ? pedidosPorId.get(parando.card.pedido_id)?.numero : null
        }
        aoFechar={() => setParando(null)}
      />

      <ModalMoverCard
        modo="encaminhar"
        card={encaminhando?.card ?? null}
        pedido={
          encaminhando?.card.pedido_id != null
            ? pedidosPorId.get(encaminhando.card.pedido_id)
            : undefined
        }
        etapaDestino={encaminhando?.etapa}
        setorDestinoNome={
          encaminhando?.etapa.setor_destino_id != null
            ? setores.find((s) => s.id === encaminhando.etapa.setor_destino_id)?.nome
            : undefined
        }
        executorNome={
          encaminhando?.card.executor_atual_id
            ? nomesUsuarios.get(encaminhando.card.executor_atual_id)
            : undefined
        }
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
        etapaDestino={concluindo?.etapa}
        executorNome={
          concluindo?.card.executor_atual_id
            ? nomesUsuarios.get(concluindo.card.executor_atual_id)
            : undefined
        }
        lote={concluindo?.lote}
        aoFechar={() => setConcluindo(null)}
      />

      {/* SESSAO-42 ("Concluir o lote"): só este card ou o lote inteiro? */}
      <ModalLevarLote
        pergunta={perguntaLote}
        aoFechar={() => setPerguntaLote(null)}
        aoEscolher={(loteTodo) => {
          const pendente = perguntaLote
          setPerguntaLote(null)
          if (pendente) aoSoltarNaEtapa(pendente.card, pendente.etapaId, loteTodo)
        }}
      />

      <ModalLinhaTempo
        card={cardLinhaTempo}
        pedido={
          cardLinhaTempo?.pedido_id != null ? pedidosPorId.get(cardLinhaTempo.pedido_id) : undefined
        }
        tempoVivo={cardLinhaTempo ? temposPorCard.get(cardLinhaTempo.id) : undefined}
        aoFechar={() => setCardLinhaTempo(null)}
      />

      <ModalParecer
        card={cardParecer}
        pedido={
          cardParecer?.pedido_id != null ? pedidosPorId.get(cardParecer.pedido_id) : undefined
        }
        setores={setores}
        nomesUsuarios={nomesUsuarios}
        aoFechar={() => {
          setCardParecer(null)
          setInicioDepoisDoParecer(null)
        }}
        aoRegistrado={(_card, estado) => {
          // 🟢/🟡 seguem o fluxo: o arrasto que motivou o parecer acontece na
          // sequência. 🔴 não — o card acabou de ir para DANIFICADO (D-09).
          const pendente = inicioDepoisDoParecer
          setInicioDepoisDoParecer(null)
          if (estado !== 'danificado' && pendente) mutacaoSoltar.mutate(pendente)
        }}
      />
    </div>
  )
}
