import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  TouchSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import type { DragEndEvent, Modifier } from '@dnd-kit/core'
import { Suspense, lazy, useCallback, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import {
  ArrowRight,
  Ban,
  ChevronDown,
  CircleCheckBig,
  Handshake,
  Inbox,
  Layers,
  ListFilter,
  Pause,
  Play,
  Square,
  SquareCheckBig,
  TriangleAlert,
  X,
} from 'lucide-react'
import { cn } from '@/lib/cn'
import { Botao } from '@/componentes/ui'
import { CartaoUnidade } from './CartaoUnidade'
import { BotaoOrdemFila } from './MarcasDoCard'
import { FiltroDoQuadro } from './FiltroDoQuadro'
import type { OrdemDaFila } from '../prioridade'
import { useCamposDasPecas } from '@/utilitarios/consultas'
import type { CampoMostrado } from '@/utilitarios/consultas'
import { etapaDeInicio } from '../arrasto'
import { AVISO_ETAPA_DESATIVADA } from '../etapaDesativada'
import { SensorDoMouse, useArrastarParaOLado } from './arrastarQuadro'
import { useAlturaAteOFim } from './alturaDoQuadro'
import { useReguaTempo } from '../useReguaTempo'
import type { TempoVivo } from '../tempoUtil'
import { aceitaCapa } from '../anexos/previa'
import type { Card, Etapa, ExecucaoAberta, MotivoCancelamento, PedidoDoCard, Setor } from '../tipos'
import { maquinaDoSetor, type Maquina } from '../corte/corte'

// SESSAO-73: o visualizador dos anexos — pedaço próprio, só baixa ao tocar numa capa.
const VisualizadorDeAnexos = lazy(() => import('../anexos/VisualizadorDeAnexos'))

/** SESSAO-42: o banco aceita de 2 a 20 cards no "Montar juntos". */
const LOTE_MAXIMO = 20

/**
 * O instante do fim do arrasto (só no evento de soltar — nunca no desenho).
 * Fora do componente: com o "Montar juntos", o compilador do React passou a
 * desconfiar do `onDragEnd` e acusar o relógio como se fosse chamado no render.
 */
const instanteAgora = () => Date.now()

/** Id de coluna no drag-and-drop para cards ainda sem etapa (PCP/terminais). */
const CHEGADA = 'chegada'

/**
 * Uma coluna paginada do quadro (SESSAO-22): a tela só requisita o que mostra —
 * cada coluna carrega 10 cards por vez e "Ver mais" busca os próximos; o total
 * real vem do servidor junto com a primeira página.
 */
export interface ColunaPaginada {
  cards: Card[]
  total: number
  carregandoMais?: boolean
  aoVerMais?: () => void
}

const COLUNA_VAZIA: ColunaPaginada = { cards: [], total: 0 }

/** O que os cards precisam saber além de si mesmos (SESSAO-05). */
export interface ContextoExecucao {
  /** Execução aberta por card (de plt_vw_execucoes). */
  execucoesPorCard: Map<number, ExecucaoAberta>
  /** id → nome, para dizer QUEM executa. */
  nomesUsuarios: Map<string, string>
  /** Quem está olhando a tela (para o "você"). */
  meuUsuarioId: string
  gestoPendente: boolean
  aoLinhaTempo?: (card: Card) => void
  /** Tablet (D-28): o espaço de imagens da peça. */
  aoFotos?: (card: Card) => void
  /** SESSAO-31: nome e foto de quem aparece nos cards (responsáveis) — vem com o quadro. */
  pessoas?: Map<string, { nome: string; foto: string | null }>
  /** SESSAO-31 (§3): clicar no card (sem arrastar) abre a janela dele. */
  aoAbrirCard?: (card: Card) => void
  /** SESSAO-36 (D-146): entrar no card em execução como AUXILIAR (tempo próprio). */
  aoAuxiliar?: (card: Card) => void
  /** SESSAO-37 (D-147): cards com ajuda ATIVA agora (o dono pausado não derruba o card). */
  cardsComAjudaAtiva?: Set<number>
  /** SESSAO-37 (D-147): o topo da coluna em execução — ajudar em TODOS os cards de uma vez. */
  aoAuxiliarTodos?: () => void
  /** SESSAO-37 (D-147): o pausar geral — a PESSOA se pausa em todos os cards (o card segue com quem ficou). */
  aoPausarGeral?: () => void
  /**
   * SESSAO-42 (F4): o tempo do móvel no setor de cada card (vem com o quadro
   * — `tempos`). Em execução, o card mostra este tempo, não o relógio corrido.
   */
  temposPorCard?: Map<number, TempoVivo>
  /** SESSAO-96: a máquina do corte do setor (a CNC ou a SECC); o quadro preenche pelo setor. */
  maquinaDoCorte?: Maquina | null
}

/**
 * SESSAO-42 ("Montar juntos"): o modo de seleção da coluna da FILA — os cards
 * marcados e o que fazer com eles. Só existe no setor que monta em lote.
 */
interface SelecaoDoLote {
  /** null = fora do modo de seleção (só o botão "Montar juntos"). */
  marcados: Set<number> | null
  aoEntrar: () => void
  aoAlternar: (card: Card) => void
  aoCancelar: () => void
  aoConfirmar: () => void
  pendente: boolean
}

/**
 * SESSAO-94 (as etiquetas das peças): o modo de marcar cards em TODAS as colunas
 * — tocar no card marca/desmarca; quem chama decide o que fazer com os marcados.
 */
export interface MarcacaoDoQuadro {
  marcados: Set<number>
  aoAlternar: (card: Card) => void
  /** o card pode ser marcado agora (ex.: só o card do móvel; o teto de cards) */
  podeMarcar: (card: Card, marcado: boolean) => boolean
  rotulos: { marcado: string; desmarcado: string }
}

interface ColunaProps {
  id: string
  titulo: string
  ehFila?: boolean
  ehDanificado?: boolean
  /** SESSAO-24: soltar aqui inicia o tempo de quem arrastou. */
  ehInicio?: boolean
  /** SESSAO-24: soltar aqui leva o card para este setor (nome já resolvido). */
  levaPara?: string
  /** SESSAO-31 (D-127): soltar a peça aqui conclui a produção (a EXPEDIÇÃO). */
  conclui?: boolean
  /**
   * SESSAO-48: soltar a peça aqui cancela a fabricação (o CANCELADO e o NÃO
   * ENCONTRADO) — ela sai da produção e some da coluna em `dias` dias.
   */
  cancela?: { motivo: MotivoCancelamento; dias: number }
  dados: ColunaPaginada
  pedidosPorId: Map<number, PedidoDoCard>
  agora: number
  terminal: boolean
  aoConcluir?: (card: Card) => void
  arrastavel: boolean
  execucao: ContextoExecucao
  tamanho: 'padrao' | 'galpao'
  /** SESSAO-27 (D-101): os campos customizados preenchidos de cada peça mostrada. */
  camposPorCard: Map<number, CampoMostrado[]>
  /** true logo depois de um arrasto — o clique que vem junto não abre a janela. */
  acabouDeArrastar: () => boolean
  /** SESSAO-73: tocar na capa abre o arquivo; ausente = este setor não tem capa (o PCP). */
  aoAbrirCapa?: (card: Card) => void
  /** SESSAO-40 (D-187): o quadro está filtrado — a coluna diz quantos batem. */
  filtrando?: boolean
  /** SESSAO-42: a coluna da FILA no setor que monta em lote — o "Montar juntos". */
  lote?: SelecaoDoLote
  /** SESSAO-94: marcar cards em todas as colunas (as etiquetas). */
  marcacao?: MarcacaoDoQuadro
  /**
   * SESSAO-79: a etapa foi desativada em Configurações, mas ainda tem peça — a
   * coluna aparece com o aviso e não recebe card (o banco também recusa).
   */
  desativada?: boolean
}

/**
 * SESSAO-42 ("Montar juntos"): o card da fila no modo de seleção — tocar no
 * card marca/desmarca (caixinha grande à esquerda; o estado também em texto
 * acessível). Não arrasta nem abre a janela enquanto o modo está ligado.
 */
function CardSelecionavel({
  marcado,
  bloqueado,
  aoAlternar,
  children,
  rotulos = { marcado: 'Marcado para montar junto', desmarcado: 'Marcar para montar junto' },
}: {
  marcado: boolean
  bloqueado: boolean
  aoAlternar: () => void
  children: ReactNode
  rotulos?: { marcado: string; desmarcado: string }
}) {
  return (
    <div
      role="checkbox"
      aria-checked={marcado}
      aria-disabled={bloqueado}
      aria-label={marcado ? rotulos.marcado : rotulos.desmarcado}
      tabIndex={0}
      onClick={() => !bloqueado && aoAlternar()}
      onKeyDown={(e) => {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault()
          if (!bloqueado) aoAlternar()
        }
      }}
      className={cn(
        'flex items-stretch gap-2 rounded-dm outline-none focus-visible:ring-2 focus-visible:ring-acao',
        bloqueado ? 'cursor-not-allowed opacity-50' : 'cursor-pointer',
      )}
    >
      <span
        aria-hidden
        className={cn(
          'flex w-11 shrink-0 items-center justify-center rounded-dm border-2',
          marcado ? 'border-acao-ativa bg-acao/10 text-acao-ativa' : 'border-borda bg-superficie',
        )}
      >
        {marcado ? <SquareCheckBig className="size-6" /> : <Square className="size-6" />}
      </span>
      <div className={cn('min-w-0 flex-1 rounded-dm', marcado && 'ring-2 ring-acao')}>
        {children}
      </div>
    </div>
  )
}

function Coluna({
  id,
  titulo,
  ehFila = false,
  ehDanificado = false,
  ehInicio = false,
  levaPara,
  conclui = false,
  cancela,
  dados,
  pedidosPorId,
  agora,
  terminal,
  aoConcluir,
  arrastavel,
  execucao,
  tamanho,
  camposPorCard,
  acabouDeArrastar,
  aoAbrirCapa,
  filtrando = false,
  lote,
  marcacao,
  desativada = false,
}: ColunaProps) {
  const { setNodeRef, isOver } = useDroppable({ id, disabled: desativada })
  const marcados = lote?.marcados ?? null
  const { cards, total } = dados
  const restantes = total - cards.length

  // Indicador de espera da demanda: com 2+ cards sem ninguém, o que espera há
  // mais tempo ganha destaque (a ordenação por chegada já o põe no topo).
  const esperando = cards.filter((c) => c.executor_atual_id === null)
  const maisAntigoEsperandoId =
    !terminal && esperando.length >= 2
      ? esperando.reduce((a, b) => ((a.desde ?? '') <= (b.desde ?? '') ? a : b)).id
      : null

  return (
    // ↩️ Ajuste do dono (14/10 noite): a coluna inteira (de cima a baixo) recebe
    // o card, mas o painel só cresce com os cards — vazia, é só o cabeçalho. Entre
    // as colunas, uma linha fina e clara marca a área (a borda à esquerda).
    <section
      ref={setNodeRef}
      aria-label={
        desativada
          ? `Etapa ${titulo}, desativada, com ${total} card(s): mova cada peça para a etapa certa`
          : levaPara
          ? `Etapa ${titulo}: solte aqui para mandar o card para ${levaPara}`
          : conclui
            ? `Etapa ${titulo}: solte aqui a peça pronta para concluir a produção`
            : cancela
              ? `Etapa ${titulo} com ${total} card(s): soltar a peça aqui tira ela da produção`
              : `Etapa ${titulo} com ${total} card(s)`
      }
      // SESSAO-41 (D-190): a coluna tem a altura do quadro e rola POR DENTRO —
      // o cabeçalho fica parado, só a lista de cards anda.
      className={cn(
        'flex min-h-0 shrink-0 snap-start flex-col self-stretch px-1.5',
        tamanho === 'galpao' ? 'w-[85vw] max-w-sm sm:w-80' : 'w-[85vw] max-w-xs sm:w-72',
      )}
    >
      <div
        className={cn(
          'flex max-h-full min-h-0 flex-col rounded-dm-lg border bg-superficie-sutil/40 transition-colors',
          isOver ? 'border-acao-ativa bg-acao/5 ring-2 ring-acao' : 'border-borda/40',
          (levaPara || conclui) && !isOver && 'border-dashed',
        )}
      >
        <header
          className={cn(
            'flex shrink-0 flex-col gap-1 px-3 py-2.5',
            (cards.length > 0 || restantes > 0) && 'border-b border-borda/40',
          )}
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-texto">{titulo}</h3>
            <span className="flex items-center gap-2">
              {ehFila && (
                <span className="rounded-full bg-info-fundo px-2 py-0.5 text-xs font-medium text-info-texto">
                  fila
                </span>
              )}
              {ehDanificado && (
                <span className="rounded-full bg-danificado-fundo px-2 py-0.5 text-xs font-medium text-danificado-texto">
                  🔴 dano
                </span>
              )}
              {/* ↩️ Ajuste do dono (06/11): no computador, o "soltar aqui começa o
                  tempo" virou só o ícone verde ao lado do número (a frase fica no
                  leitor de tela e ao passar o mouse). O tablet segue com o texto. */}
              {ehInicio && tamanho !== 'galpao' && (
                <span
                  role="img"
                  aria-label="soltar aqui começa o tempo"
                  title="Soltar aqui começa o tempo"
                  className="inline-flex"
                >
                  <Play aria-hidden className="size-4 text-perfeito-forte" />
                </span>
              )}
              {/* SESSAO-22: o contador é o TOTAL real do servidor, não só o carregado. */}
              {!levaPara && (!conclui || total > 0) && (
                <span className="rounded-full bg-superficie px-2 py-0.5 text-xs font-medium text-texto-suave tabular-nums">
                  {total}
                </span>
              )}
            </span>
          </div>
          {/* SESSAO-40 (D-187): filtrado, quantos cards desta coluna batem (o
              "N cartões correspondem aos filtros" do Trello do vídeo). */}
          {filtrando && !levaPara && (
            <span className="inline-flex items-center gap-1 text-xs text-texto-suave">
              <ListFilter aria-hidden className="size-3.5" />
              {total === 0
                ? 'nenhum card bate com o filtro'
                : total === 1
                  ? '1 card bate com o filtro'
                  : `${total} cards batem com o filtro`}
            </span>
          )}
          {/* SESSAO-79: a etapa desativada com peça dentro — o aviso, ícone + texto (M-12). */}
          {desativada && (
            <span
              role="status"
              className="flex items-start gap-1 rounded-dm border border-atencao-borda bg-atencao-fundo px-2 py-1 text-xs font-medium text-atencao-texto"
            >
              <TriangleAlert aria-hidden className="mt-px size-3.5 shrink-0" />
              {AVISO_ETAPA_DESATIVADA}
            </span>
          )}
          {/* SESSAO-24: o que soltar aqui faz — ícone + texto (M-12). */}
          {ehInicio && tamanho === 'galpao' && (
            <span className="inline-flex items-center gap-1 text-xs text-texto-suave">
              <Play aria-hidden className="size-3.5 text-perfeito-forte" />
              soltar aqui começa o tempo
            </span>
          )}
          {levaPara && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-texto">
              <ArrowRight aria-hidden className="size-3.5" />
              leva para {levaPara}
            </span>
          )}
          {conclui && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-texto">
              <CircleCheckBig aria-hidden className="size-3.5 text-perfeito-forte" />
              conclui a produção
            </span>
          )}
          {/* SESSAO-48: a coluna que cancela a fabricação diz o que acontece (M-12). */}
          {cancela && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-texto">
              <Ban aria-hidden className="size-3.5 shrink-0 text-danificado-forte" />
              tira da produção · some em {cancela.dias} {cancela.dias === 1 ? 'dia' : 'dias'}
            </span>
          )}
          {/* SESSAO-37 (D-147): a coluna com card em execução ganha o AJUDAR EM
              TUDO (entra como auxiliar em todos de uma vez) e o PAUSAR GERAL
              (a pessoa se pausa em tudo — o card segue com quem ficou). */}
          {cards.some((c) => c.executor_atual_id !== null) &&
            (execucao.aoAuxiliarTodos || execucao.aoPausarGeral) && (
              <div className="mt-1 flex flex-wrap gap-1.5">
                {execucao.aoAuxiliarTodos && (
                  <Botao
                    tamanho="sm"
                    variante="secundaria"
                    icone={<Handshake />}
                    disabled={execucao.gestoPendente}
                    onClick={execucao.aoAuxiliarTodos}
                  >
                    Ajudar em tudo
                  </Botao>
                )}
                {execucao.aoPausarGeral && (
                  <Botao
                    tamanho="sm"
                    variante="fantasma"
                    icone={<Pause />}
                    disabled={execucao.gestoPendente}
                    onClick={execucao.aoPausarGeral}
                  >
                    Pausar geral
                  </Botao>
                )}
              </div>
            )}
          {/* SESSAO-42 ("Montar juntos"): no setor que monta em lote, a FILA
              inicia vários cards do mesmo modelo de uma vez (o tempo se divide). */}
          {lote && !marcados && cards.some((c) => c.executor_atual_id === null) && (
            <div className="mt-1 flex flex-wrap gap-1.5">
              <Botao
                tamanho="sm"
                variante="secundaria"
                icone={<Layers />}
                className="min-h-toque-md"
                disabled={execucao.gestoPendente || lote.pendente}
                onClick={lote.aoEntrar}
              >
                Montar juntos
              </Botao>
            </div>
          )}
          {lote && marcados && (
            <div className="mt-1 flex flex-col gap-1.5">
              <p className="text-xs text-texto-suave" aria-live="polite">
                {marcados.size < 2
                  ? 'Toque nos cards do mesmo modelo para montar juntos (a cor pode mudar).'
                  : `${marcados.size} cards marcados.`}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {marcados.size >= 2 && (
                  <Botao
                    tamanho="sm"
                    icone={<Layers />}
                    className="min-h-toque-md"
                    carregando={lote.pendente}
                    onClick={lote.aoConfirmar}
                  >
                    Montar juntos ({marcados.size})
                  </Botao>
                )}
                <Botao
                  tamanho="sm"
                  variante="fantasma"
                  icone={<X />}
                  className="min-h-toque-md"
                  onClick={lote.aoCancelar}
                >
                  Cancelar
                </Botao>
              </div>
            </div>
          )}
        </header>

        {(cards.length > 0 || restantes > 0) && (
          <div
            className="flex min-h-0 flex-col gap-2 overflow-y-auto overscroll-contain p-2"
            aria-label={`Cards da etapa ${titulo}`}
          >
            {cards.map((card) => {
              const execucaoAberta = execucao.execucoesPorCard.get(card.id)
              const comuns = {
                card,
                pedido: card.pedido_id === null ? undefined : pedidosPorId.get(card.pedido_id),
                agora,
                terminal,
                // ↩️ Ajuste do dono (14/10 noite): o "Concluir" é SÓ do card avulso
                // (D-125) — a peça conclui na etapa que conclui (D-127).
                aoConcluir: card.tipo === 'avulso' ? aoConcluir : undefined,
                aoLinhaTempo: execucao.aoLinhaTempo,
                aoFotos: execucao.aoFotos,
                aoAuxiliar: execucao.aoAuxiliar,
                execucaoDesde: execucaoAberta?.iniciou_em,
                executorNome: card.executor_atual_id
                  ? execucao.nomesUsuarios.get(card.executor_atual_id)
                  : undefined,
                souExecutor: card.executor_atual_id === execucao.meuUsuarioId,
                esperandoHaMaisTempo: card.id === maisAntigoEsperandoId,
                gestoPendente: execucao.gestoPendente,
                tamanho,
                campos: camposPorCard.get(card.id),
                pessoas: execucao.pessoas,
                // SESSAO-37 (D-147): com ajuda ativa, o dono pausado não derruba o card.
                ajudaAtiva: execucao.cardsComAjudaAtiva?.has(card.id) ?? false,
                aoAbrir: execucao.aoAbrirCard
                  ? (c: Card) => {
                      if (!acabouDeArrastar()) execucao.aoAbrirCard?.(c)
                    }
                  : undefined,
                semCapa: !aoAbrirCapa,
                aoAbrirCapa: (c: Card) => {
                  if (!acabouDeArrastar()) aoAbrirCapa?.(c)
                },
                // SESSAO-42 (F4): o tempo do móvel no setor (o fechado + o vivo)
                tempoVivo: execucao.temposPorCard?.get(card.id),
                // SESSAO-48: na coluna que cancela, em quantos dias a peça some dela
                diasNaColuna: cancela?.dias,
                // SESSAO-96: a linha das chapas do FACTORY (só na SECC e na CNC)
                maquinaDoCorte: execucao.maquinaDoCorte ?? null,
              }
              if (marcacao) {
                // SESSAO-94: no modo das etiquetas, tocar no card marca (sem arrastar nem abrir).
                const marcado = marcacao.marcados.has(card.id)
                return (
                  <CardSelecionavel
                    key={card.id}
                    marcado={marcado}
                    bloqueado={!marcacao.podeMarcar(card, marcado)}
                    aoAlternar={() => marcacao.aoAlternar(card)}
                    rotulos={marcacao.rotulos}
                  >
                    <CartaoUnidade {...comuns} aoAbrir={undefined} aoAbrirCapa={undefined} />
                  </CardSelecionavel>
                )
              }
              if (lote && marcados) {
                // SESSAO-42: no modo "Montar juntos", tocar no card marca (sem arrastar nem abrir).
                const marcado = marcados.has(card.id)
                return (
                  <CardSelecionavel
                    key={card.id}
                    marcado={marcado}
                    bloqueado={
                      card.executor_atual_id !== null || (!marcado && marcados.size >= LOTE_MAXIMO)
                    }
                    aoAlternar={() => lote.aoAlternar(card)}
                  >
                    <CartaoUnidade {...comuns} aoAbrir={undefined} aoAbrirCapa={undefined} />
                  </CardSelecionavel>
                )
              }
              return arrastavel ? (
                <CardArrastavel key={card.id} {...comuns} />
              ) : (
                <CartaoUnidade key={card.id} {...comuns} />
              )
            })}

            {restantes > 0 && dados.aoVerMais && (
              <Botao
                variante="fantasma"
                tamanho="sm"
                icone={<ChevronDown />}
                className="min-h-toque-md"
                carregando={dados.carregandoMais}
                onClick={dados.aoVerMais}
              >
                Ver mais ({restantes})
              </Botao>
            )}
          </div>
        )}
      </div>
    </section>
  )
}

/** O quadro ainda abrindo: o desenho das colunas, sem aviso nenhum (nada pisca). */
function EsqueletoDoQuadro({ tamanho }: { tamanho: 'padrao' | 'galpao' }) {
  return (
    <div
      className="flex divide-x divide-borda/40 overflow-hidden pb-3"
      aria-busy="true"
      aria-label="Abrindo o quadro"
    >
      {[0, 1, 2, 3].map((i) => (
        <div
          key={i}
          className={cn(
            'flex shrink-0 flex-col gap-2 px-1.5',
            tamanho === 'galpao' ? 'w-[85vw] max-w-sm sm:w-80' : 'w-[85vw] max-w-xs sm:w-72',
          )}
        >
          <div className="h-11 animate-pulse rounded-dm-lg bg-superficie-sutil/60" />
          {i === 0 && <div className="h-28 animate-pulse rounded-dm-lg bg-superficie-sutil/40" />}
        </div>
      ))}
    </div>
  )
}

type CardArrastavelProps = Parameters<typeof CartaoUnidade>[0]

/**
 * Pedido do dono (19/10): o card arrastado ia "infinito" — o card de verdade
 * andava DENTRO do quadro, esticava a área de rolagem e a rolagem automática
 * corria atrás dele sem fim. Agora quem anda é uma CÓPIA flutuante por cima
 * da tela (fora do quadro): o quadro nunca estica, a rolagem lateral para no
 * fim das colunas, e a cópia fica presa à janela.
 */
const presoNaJanela: Modifier = ({ transform, draggingNodeRect, windowRect }) => {
  if (!draggingNodeRect || !windowRect) return transform
  const minX = windowRect.left - draggingNodeRect.left
  const maxX = windowRect.right - draggingNodeRect.right
  const minY = windowRect.top - draggingNodeRect.top
  const maxY = windowRect.bottom - draggingNodeRect.bottom
  return {
    ...transform,
    x: Math.min(Math.max(transform.x, minX), Math.max(minX, maxX)),
    y: Math.min(Math.max(transform.y, minY), Math.max(minY, maxY)),
  }
}

function CardArrastavel(props: CardArrastavelProps) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: props.card.id,
  })

  return (
    <>
      <div
        ref={setNodeRef}
        {...attributes}
        {...listeners}
        // SESSAO-31: Enter abre a janela do card; Espaço segue pegando para arrastar.
        onKeyDown={(e) => {
          if (e.key === 'Enter' && props.aoAbrir) {
            e.preventDefault()
            props.aoAbrir(props.card)
            return
          }
          listeners?.onKeyDown?.(e)
        }}
        aria-roledescription="card arrastável"
        aria-description={
          props.aoAbrir ? 'Enter abre o card; Espaço pega para arrastar.' : undefined
        }
        // o card fica no lugar, apagado, enquanto a cópia flutua (não estica o quadro)
        className={cn(
          'touch-manipulation rounded-dm',
          isDragging ? 'cursor-grabbing opacity-40' : 'cursor-grab',
        )}
      >
        <CartaoUnidade {...props} />
      </div>
      {isDragging &&
        createPortal(
          <DragOverlay modifiers={[presoNaJanela]} dropAnimation={null} zIndex={60}>
            <div className="cursor-grabbing rounded-dm shadow-lg">
              <CartaoUnidade {...props} arrastando />
            </div>
          </DragOverlay>,
          document.body,
        )}
    </>
  )
}

export interface QuadroKanbanProps {
  setor: Setor
  etapas: Etapa[]
  /** Uma coluna paginada por chave: 'chegada' (sem etapa) ou o id da etapa. */
  colunas: Map<string, ColunaPaginada>
  pedidosPorId: Map<number, PedidoDoCard>
  agora: number
  /**
   * SESSAO-24: o GESTO do quadro — o card foi solto numa coluna (nula =
   * Chegada). Quem chama decide o que perguntar antes (estado da peça,
   * parecer, PIN) e manda ao banco, que resolve o resto.
   */
  aoSoltarNaEtapa: (card: Card, etapaId: number | null) => void
  /** SESSAO-31 (D-125): o "Concluir" do card avulso (a peça conclui na EXPEDIÇÃO). */
  aoAbrirConcluir?: (card: Card) => void
  /** Para as colunas que encaminham dizerem PARA ONDE (id → setor). */
  setores?: Setor[]
  /** Os dados de execução da SESSAO-05. */
  execucao: ContextoExecucao
  /** 'galpao' = a tela do setor no tablet (colunas e letra maiores — D-06). */
  tamanho?: 'padrao' | 'galpao'
  /**
   * SESSAO-31 (Lei §2): os campos de cada card já vieram com o quadro (uma
   * requisição) — sem isto, o quadro pergunta à parte (o jeito antigo).
   */
  camposPorCard?: Map<number, CampoMostrado[]>
  /**
   * ↩️ Ajuste do dono (14/10 noite): o quadro ainda não chegou — mostra o
   * esqueleto das colunas e NENHUM aviso (o "setor sem fila" piscava ao trocar
   * de setor, porque as etapas ainda estavam vazias).
   */
  carregando?: boolean
  /**
   * SESSAO-38 (D-154): a ordem da fila — o servidor ordena as colunas; o botão
   * (só o ícone) passa para a próxima ordem. Sem `aoMudarOrdem`, sem botão.
   */
  ordem?: OrdemDaFila
  aoMudarOrdem?: (ordem: OrdemDaFila) => void
  /**
   * SESSAO-40 (D-187 — o filtro do Trello do vídeo do dono): o campo de filtro
   * do topo (o texto e quem o muda) e se o servidor está filtrando agora —
   * filtrando, cada coluna diz quantos cards batem. Sem `filtro`, sem campo.
   */
  filtro?: { texto: string; aoMudar: (texto: string) => void }
  filtrando?: boolean
  /**
   * SESSAO-42 ("Montar juntos"): iniciar de uma vez os cards marcados na FILA
   * (quem chama pede o PIN no tablet e manda ao banco). Só aparece no setor que
   * monta em lote (a régua diz — `lotes`). Sem a função, sem botão.
   */
  aoMontarJuntos?: (cards: Card[]) => void
  montandoJuntos?: boolean
  /** SESSAO-94: marcar cards em todas as colunas (as etiquetas das peças). */
  marcacao?: MarcacaoDoQuadro
}

/**
 * O quadro de um setor (RF-01/RF-07): etapas internas como colunas, cada uma
 * paginada no servidor (SESSAO-22 — a tela só requisita o que mostra).
 *
 * A coluna "Chegada" ACABOU nos setores de produção (D-48): card que chega cai
 * direto na etapa fila do setor, resolvida pelo banco. Ela só aparece onde a
 * estrutura não mudou (PCP e terminais), num setor de produção ainda SEM fila
 * cadastrada, ou — transitoriamente — se sobrou card sem etapa (com aviso).
 *
 * SESSAO-24 (dono, 27/09): o quadro é só ARRASTO — o botão "Mover" saiu.
 * Mouse arrasta depois de 8px; no toque, segurar ~0,2s pega o card (um
 * deslize rápido continua rolando a tela); pelo teclado, Espaço pega e as
 * setas levam. A coluna de início diz "começa o tempo"; a que encaminha diz
 * "leva para X" (e fica sempre vazia: o card segue para o outro setor).
 */
export function QuadroKanban({
  setor,
  etapas,
  colunas,
  pedidosPorId,
  agora,
  aoSoltarNaEtapa,
  aoAbrirConcluir,
  setores = [],
  execucao,
  tamanho = 'padrao',
  camposPorCard: camposVindos,
  carregando = false,
  ordem = 'prioridade',
  aoMudarOrdem,
  filtro,
  filtrando = false,
  aoMontarJuntos,
  montandoJuntos = false,
  marcacao,
}: QuadroKanbanProps) {
  const sensores = useSensors(
    // Só o botão esquerdo pega o card — o do meio é da mãozinha (arrastarQuadro).
    useSensor(SensorDoMouse, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
    // SESSAO-31: só o Espaço pega o card (o Enter abre a janela).
    useSensor(KeyboardSensor, {
      keyboardCodes: { start: ['Space'], cancel: ['Escape'], end: ['Space', 'Enter'] },
    }),
  )
  // O clique que o navegador dispara no fim de um arrasto não abre a janela.
  const arrastouEm = useRef(0)
  const acabouDeArrastar = () => Date.now() - arrastouEm.current < 300
  const terminal = setor.papel_no_fluxo === 'terminal'
  const producao = setor.papel_no_fluxo === 'producao'
  const temFila = etapas.some((e) => e.eh_fila)
  // SESSAO-96: a CNC e a SECC mostram a linha das chapas do FACTORY nos cards
  const maquinaDoCorte = maquinaDoSetor(setor.codigo)
  const execucaoDoQuadro = useMemo(() => ({ ...execucao, maquinaDoCorte }), [execucao, maquinaDoCorte])
  const inicioId = producao ? etapaDeInicio(etapas)?.id : undefined
  const nomeDoSetor = new Map(setores.map((s) => [s.id, s.nome]))

  // SESSAO-42 ("Montar juntos"): só no setor de produção que monta em lote (a
  // régua diz). A seleção vive aqui; trocar de setor a esquece.
  const regua = useReguaTempo()
  const montaEmLote =
    producao && Boolean(aoMontarJuntos) && regua?.lotes?.[String(setor.id)] === true
  const [selecao, setSelecao] = useState<{ setorId: number; marcados: Set<number> } | null>(null)
  const marcados = selecao?.setorId === setor.id ? selecao.marcados : null
  const loteDaFila = (etapa: Etapa): SelecaoDoLote | undefined =>
    montaEmLote && etapa.eh_fila
      ? {
          marcados,
          pendente: montandoJuntos,
          aoEntrar: () => setSelecao({ setorId: setor.id, marcados: new Set() }),
          aoCancelar: () => setSelecao(null),
          aoAlternar: (card) =>
            setSelecao((atual) => {
              const lista = new Set(atual?.setorId === setor.id ? atual.marcados : [])
              if (lista.has(card.id)) lista.delete(card.id)
              else lista.add(card.id)
              return { setorId: setor.id, marcados: lista }
            }),
          aoConfirmar: () => {
            if (!marcados || marcados.size < 2) return
            const escolhidos = dadosDe(String(etapa.id)).cards.filter((c) => marcados.has(c.id))
            setSelecao(null)
            aoMontarJuntos?.(escolhidos)
          },
        }
      : undefined

  const dadosDe = (chave: string) => colunas.get(chave) ?? COLUNA_VAZIA
  // SESSAO-73: a capa tocada, aberta em tela cheia
  const [capaAberta, setCapaAberta] = useState<{ card: Card; anexoId: number } | null>(null)
  const fecharCapa = useCallback(() => setCapaAberta(null), [])
  const abrirCapa = aceitaCapa('unidade', setor.papel_no_fluxo)
    ? (card: Card) => card.capa && setCapaAberta({ card, anexoId: card.capa.anexo_id })
    : undefined
  const chegada = dadosDe(CHEGADA)
  // Produção com fila não desenha a "Chegada" — a menos que tenha sobrado card
  // sem etapa (situação de exceção, avisada abaixo).
  const mostrarChegada = !producao || !temFila || chegada.total > 0
  const todosOsCards = [
    ...(mostrarChegada ? chegada.cards : []),
    ...etapas.flatMap((e) => dadosDe(String(e.id)).cards),
  ]
  const camposPerguntados = useCamposDasPecas(camposVindos ? [] : todosOsCards.map((c) => c.id))
  const camposPorCard = camposVindos ?? camposPerguntados
  // Pedido do dono (15/10): a "mãozinha" — o quadro corre para o lado com o
  // botão do meio do mouse, ou com o esquerdo no fundo vazio.
  const { arrastando: correndoQuadro, propsDoQuadro } = useArrastarParaOLado()
  // SESSAO-41 (D-190): o quadro vai até o pé da janela; as colunas rolam por
  // dentro. Embaixo dele: o respiro da página (↩️ 06/11: a dica da mãozinha
  // saiu — o quadro ganhou a altura dela).
  const alturaQuadro = useAlturaAteOFim(
    propsDoQuadro.ref,
    tamanho === 'galpao' ? 20 : 100,
    !(carregando && etapas.length === 0),
  )

  function aoSoltar(evento: DragEndEvent) {
    arrastouEm.current = instanteAgora()
    const card = todosOsCards.find((c) => c.id === evento.active.id)
    if (!card || evento.over === null) return
    const etapaId = evento.over.id === CHEGADA ? null : Number(evento.over.id)
    if (etapaId === card.etapa_atual_id) return
    // SESSAO-79: a etapa desativada não recebe card (a coluna só existe para esvaziar)
    if (etapaId !== null && etapas.find((e) => e.id === etapaId)?.ativa === false) return
    aoSoltarNaEtapa(card, etapaId)
  }

  // SESSAO-40: o filtro à esquerda, a ordem à direita. A barra fica na MESMA
  // posição com o quadro abrindo ou aberto — o campo não perde o foco enquanto
  // o quadro do filtro novo chega.
  const barraDoTopo = (aoMudarOrdem || filtro) && (
    <div className="flex items-center justify-end gap-2 pb-2">
      {filtro && (
        <FiltroDoQuadro
          texto={filtro.texto}
          aoMudar={filtro.aoMudar}
          tamanho={tamanho}
          className="mr-auto"
        />
      )}
      {aoMudarOrdem && <BotaoOrdemFila ordem={ordem} aoMudar={aoMudarOrdem} />}
    </div>
  )

  return (
    <>
      {barraDoTopo}
      {carregando && etapas.length === 0 ? (
        <EsqueletoDoQuadro tamanho={tamanho} />
      ) : (
        <DndContext
          sensors={sensores}
          // Só rola para os lados (as colunas), devagar, e nunca a página para baixo.
          autoScroll={{
            threshold: { x: 0.12, y: 0 },
            acceleration: 6,
            layoutShiftCompensation: false,
          }}
          onDragStart={() => (arrastouEm.current = Date.now())}
          onDragCancel={() => (arrastouEm.current = Date.now())}
          onDragEnd={aoSoltar}
        >
          <div
            {...propsDoQuadro}
            style={alturaQuadro === null ? undefined : { height: alturaQuadro }}
            className={cn(
              'flex snap-x snap-mandatory divide-x divide-borda/40 overflow-x-auto overflow-y-hidden pb-3 sm:snap-none',
              correndoQuadro ? 'cursor-grabbing select-none' : 'cursor-grab',
            )}
            aria-label={`Quadro do setor ${setor.nome}`}
          >
            {mostrarChegada && (
              <Coluna
                id={CHEGADA}
                titulo="Chegada"
                dados={chegada}
                pedidosPorId={pedidosPorId}
                agora={agora}
                terminal={terminal}
                aoConcluir={aoAbrirConcluir}
                arrastavel={etapas.length > 0}
                execucao={execucaoDoQuadro}
                camposPorCard={camposPorCard}
                acabouDeArrastar={acabouDeArrastar}
                aoAbrirCapa={abrirCapa}
                tamanho={tamanho}
                filtrando={filtrando}
                marcacao={marcacao}
              />
            )}
            {etapas.map((etapa) => (
              <Coluna
                key={etapa.id}
                id={String(etapa.id)}
                titulo={etapa.nome}
                ehFila={etapa.eh_fila}
                ehDanificado={etapa.eh_danificado}
                ehInicio={etapa.id === inicioId}
                levaPara={
                  etapa.setor_destino_id !== null
                    ? (nomeDoSetor.get(etapa.setor_destino_id) ?? 'outro setor')
                    : undefined
                }
                conclui={etapa.conclui_producao}
                cancela={
                  etapa.cancela_fabricacao
                    ? { motivo: etapa.cancela_motivo ?? 'cancelada', dias: etapa.cancela_dias ?? 7 }
                    : undefined
                }
                lote={marcacao ? undefined : loteDaFila(etapa)}
                marcacao={marcacao}
                desativada={etapa.ativa === false}
                dados={dadosDe(String(etapa.id))}
                pedidosPorId={pedidosPorId}
                agora={agora}
                terminal={terminal}
                aoConcluir={aoAbrirConcluir}
                arrastavel
                execucao={execucaoDoQuadro}
                camposPorCard={camposPorCard}
                acabouDeArrastar={acabouDeArrastar}
                aoAbrirCapa={abrirCapa}
                tamanho={tamanho}
                filtrando={filtrando}
              />
            ))}
          </div>
          {/* ↩️ Ajuste do dono (06/11): a dica "Para ver as outras colunas…" saiu
              da tela ("é inútil") — a explicação mora no ? do cabeçalho. */}

          {producao && !temFila && (
            <p className="flex items-center gap-2 rounded-dm border border-atencao-borda bg-atencao-fundo p-4 text-sm text-atencao-texto">
              <TriangleAlert aria-hidden className="size-5 shrink-0" />
              Este setor ainda não tem uma etapa de fila cadastrada — os cards chegam sem etapa. Um
              líder do setor ou admin cadastra a fila em Setores e etapas; feito isso, todo card que
              chegar cai direto nela.
            </p>
          )}
          {producao && temFila && chegada.total > 0 && (
            <p className="flex items-center gap-2 rounded-dm border border-atencao-borda bg-atencao-fundo p-4 text-sm text-atencao-texto">
              <TriangleAlert aria-hidden className="size-5 shrink-0" />
              {chegada.total} card(s) ainda estão sem etapa — arraste cada um para a fila do setor
              (a coluna Chegada some quando esvaziar).
            </p>
          )}
          {etapas.length === 0 && !producao && (
            <p className="flex items-center gap-2 rounded-dm border border-borda bg-superficie p-4 text-sm text-texto-suave">
              <Inbox aria-hidden className="size-5 shrink-0" />
              Este setor ainda não tem etapas internas cadastradas — os cards ficam na Chegada. Um
              líder do setor ou admin cadastra as etapas em Estrutura (cada etapa nova já nasce
              contando tempo).
            </p>
          )}
        </DndContext>
      )}
      {capaAberta && (
        <Suspense fallback={null}>
          <VisualizadorDeAnexos
            cardId={capaAberta.card.id}
            anexoId={capaAberta.anexoId}
            // a capa de AGORA (o quadro relê ao trocar); o card saiu da página → a de quando abriu
            capa={(todosOsCards.find((c) => c.id === capaAberta.card.id) ?? capaAberta.card).capa}
            podeMudarCapa
            // no tablet só se vê (como a janela do card)
            somenteVer={tamanho === 'galpao'}
            aoFechar={fecharCapa}
          />
        </Suspense>
      )}
    </>
  )
}
