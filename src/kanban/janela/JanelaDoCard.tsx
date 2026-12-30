import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  AlignLeft,
  Archive,
  ArchiveRestore,
  ArrowRightLeft,
  Ban,
  BellOff,
  CalendarClock,
  CircleCheckBig,
  CirclePause,
  Clock,
  DoorOpen,
  EyeOff,
  Handshake,
  History,
  Link2,
  Moon,
  Pause,
  Flag,
  Pencil,
  Play,
  Printer,
  Repeat,
  RotateCcw,
  Save,
  SearchX,
  SlidersHorizontal,
  StickyNote,
  Tag,
  TriangleAlert,
  Users,
  Wrench,
} from 'lucide-react'
import { AVISO_ETAPA_DESATIVADA } from '../etapaDesativada'
import { Botao, Campo, Modal, useNotificacao } from '@/componentes/ui'
import { useSessao } from '@/autenticacao/sessao-contexto'
import { pode, podeComoGestor, podeNoSetor } from '@/permissoes/motor'
import { Pode } from '@/permissoes/Pode'
import { arquivarCard } from '@/logistica/api'
import { desarquivarCard } from '@/utilitarios/api'
import { cn } from '@/lib/cn'
import { AvatarChat } from '@/chat/componentes/AvatarChat'
import { ROTULO_DESTINO_FINAL } from '@/logistica/devolucao'
import { CamposDoCard } from '@/utilitarios/CamposDoCard'
import { EtiquetasDoCard } from '@/utilitarios/PilulaEtiqueta'
import { textoDoValorCampo } from '@/utilitarios/tipos'
import { definirEtiquetaDoCard, definirResponsavel, editarCard } from '../avulso'
import type { PessoaMini } from '../avulso'
import { ModalConcluirAvulso } from '../componentes/ModalConcluirAvulso'
import { ModalMotivoPausa } from '../componentes/ModalMotivoPausa'
import { ModalMoverParaFila } from '../componentes/ModalMoverParaFila'
import { mostraMover } from '../mover'
import { retomarCard } from '../pausa'
import { auxilioEncerrar, cardAuxiliar } from '@/tablet/api'
import { ModalPinOperador } from '@/tablet/ModalPinOperador'
import { HistoricoDoCard } from '../componentes/ModalLinhaTempo'
import { SeletorEtiquetas, SeletorPessoas } from '../lancamento/Seletores'
import { nomeDoCard, rotuloOrigemCard } from '../rotulos'
import { formatarDuracao, useAgora } from '../tempo'
import { duracaoUtilDesde, formatarTempoUtil, tempoPcpMs, textoTempoDoMovel } from '../tempoUtil'
import { TEXTO_PAUSA_AUTOMATICA, pausaAutomatica } from '../pausa'
import { pecaCancelada, textoCancelada } from '../cancelada'
import { recuperarPecaCancelada } from '../apiCancelamento'
import { useReguaTempo } from '../useReguaTempo'
import { abrirJanela } from './api'
import type { JanelaDoCard as DadosJanela } from './api'
import { useAcesso } from '@/logistica/acesso'
import type { AlvoSaidaPedido } from '../componentes/ModalSaidaPedido'

// SESSAO-50 (frente 4): o modal de Cancelar/Ocultar só baixa no clique (pedaço próprio).
const ModalSaidaPedido = lazy(() =>
  import('../componentes/ModalSaidaPedido').then((m) => ({ default: m.ModalSaidaPedido })),
)
// SESSAO-51 (bloco B): "Mover para o PCP" — pedaço próprio, só no clique.
const ModalVoltarPcp = lazy(() =>
  import('../componentes/ModalVoltarPcp').then((m) => ({ default: m.ModalVoltarPcp })),
)
import { mostraVoltarPcp } from '../voltaPcp'
// SESSAO-59: "Trocar com peça de outro pedido" — pedaço próprio, só no clique.
const ModalTrocarPeca = lazy(() =>
  import('../componentes/ModalTrocarPeca').then((m) => ({ default: m.ModalTrocarPeca })),
)
import { mostraTrocar } from '../troca'
// SESSAO-94: as etiquetas das peças do móvel — pedaço próprio (com o QR), só no clique.
const ModalEtiquetas = lazy(() => import('@/produtos/etiquetas/ModalEtiquetas'))
import { AnexosDoCard } from './AnexosDoCard'
import { BlocoCorteDoCard } from '../corte/BlocoCorteDoCard'
import { CopiarParaOTeste } from '@/espiao/CopiarParaOTeste'
import { FaixaDaCapa } from './FaixaDaCapa'
import { aceitaCapa } from '../anexos/previa'
// SESSAO-73: o visualizador dos anexos — pedaço próprio, só no clique.
const VisualizadorDeAnexos = lazy(() => import('../anexos/VisualizadorDeAnexos'))
import { ResponsaveisPorSetor } from './ResponsaveisPorSetor'
import { ChipPrazo, PontoPrioridade, SeletorPrioridade } from '../componentes/MarcasDoCard'
import { ROTULO_PRIORIDADE, definirPrioridade, prioridadeDe } from '../prioridade'
import type { Prioridade } from '../prioridade'
import { ouvirCanal } from '@/chat/canais'
import { ObservacaoDoItem } from '../componentes/ObservacaoDoItem'
import { topicoDoCard } from './conversa'

const diaMes = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`
function hojeIso(agora: number): string {
  const d = new Date(agora)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/**
 * A JANELA DO CARD (SESSAO-31 · §3 — para TODO card: avulso, peça, reposição
 * e o card do pedido). Abre por cima da tela, com link próprio (`?card=`), ESC
 * fecha, no celular ocupa a tela. Abrir = 1 requisição (↪️ SESSAO-73: com os
 * anexos e a capa — o dono pediu que o arquivo abra sem clicar em mais nada) +
 * 1 ida ao armário pelos links; o histórico só no clique; fechar esquece o que
 * era pesado (D-89).
 *
 * No tablet (`modo="tablet"`) é só para ver e sem dado de cliente (D-28) —
 * mudar o card é pelo computador ou pelo celular (decisão provisória); a
 * exceção é Pausar/Retomar (§4), que pedem o PIN de quem age.
 */
export function JanelaDoCard({
  cardId,
  aoFechar,
  modo = 'padrao',
  colunaDireita,
}: {
  cardId: number
  aoFechar: () => void
  modo?: 'padrao' | 'tablet'
  /** A coluna da direita (a conversa do card — etapa F). */
  colunaDireita?: (dados: DadosJanela) => ReactNode
}) {
  const consulta = useQuery({
    queryKey: ['card-janela', cardId],
    queryFn: () => abrirJanela(cardId),
    gcTime: 0,
    staleTime: 0,
  })
  const dados = consulta.data
  // SESSAO-50 (bloco A): a observação do item mudou no Tiny com a janela aberta —
  // o banco avisa no canal do card (o mesmo da conversa: tópico estreito, nenhum
  // canal novo) e a janela relê. Nada de relógio.
  const clienteDaJanela = useQueryClient()
  useEffect(
    () =>
      ouvirCanal(topicoDoCard(cardId), (evento) => {
        if (evento === 'card_mudou')
          void clienteDaJanela.invalidateQueries({ queryKey: ['card-janela', cardId] })
      }),
    [cardId, clienteDaJanela],
  )
  // SESSAO-73: o anexo aberto em tela cheia, por cima da janela
  const [anexoAberto, setAnexoAberto] = useState<number | null>(null)
  const fecharAnexo = useCallback(() => setAnexoAberto(null), [])
  // a capa nunca aparece no PCP (a regra mora no banco e aqui); mudar é de quem
  // pode anexar — no tablet a janela é só para ver
  const { perfil } = useSessao()
  const comCapa = dados !== undefined && aceitaCapa(dados.card.tipo, dados.setor?.papel_no_fluxo)
  // SESSAO-76c: a capa é uma permissão própria (além de poder anexar no card)
  const podeMudarCapa =
    comCapa && dados.permissoes.anexar && modo !== 'tablet' && pode(perfil, 'producao.card.capa')
  // O card do PEDIDO (o do PCP) não tem produto: o título é o pedido.
  const doPedido = dados?.card.tipo === 'pedido'
  const titulo = !dados
    ? 'Card'
    : doPedido
      ? `Pedido ${dados.pedido?.numero ?? '…'}`
      : nomeDoCard(dados.card)
  const descricao = !dados
    ? undefined
    : doPedido
      ? 'Card do pedido'
      : rotuloOrigemCard(dados.card, dados.pedido)

  return (
    <Modal
      aberto
      aoFechar={(v) => !v && aoFechar()}
      titulo={titulo}
      descricao={descricao}
      tamanho="tela"
    >
      {consulta.isPending && <p className="p-5 text-sm text-texto-fraco">Abrindo o card…</p>}
      {consulta.isError && (
        <p className="m-5 rounded-dm border border-danificado-borda bg-danificado-fundo p-3 text-sm text-danificado-texto">
          {consulta.error instanceof Error ? consulta.error.message : 'Não deu para abrir o card.'}
        </p>
      )}
      {dados && (
        // a chave do card: trocar de card sem fechar a janela volta a rolagem ao topo
        <div key={cardId} className="flex min-h-0 flex-1 flex-col overflow-y-auto lg:overflow-hidden">
          <div className="grid shrink-0 grow grid-cols-1 lg:min-h-0 lg:shrink lg:basis-0 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,26rem)] lg:overflow-hidden">
            {/* SESSAO-73b: a capa é o 1º item da coluna que rola — vai embora
                rolando junto (como no Trello) e nada fica escondido embaixo
                dela; a Atividade sobe até o topo, com a altura toda. */}
            <div data-rolagem-do-card className="min-w-0 lg:overflow-y-auto">
              {comCapa && dados.card.capa && (
                <FaixaDaCapa
                  cardId={cardId}
                  capa={dados.card.capa}
                  anexos={dados.anexos ?? []}
                  podeMudar={podeMudarCapa}
                  aoAbrir={setAnexoAberto}
                />
              )}
              <LadoDoCard
                dados={dados}
                modo={modo}
                podeMudarCapa={podeMudarCapa}
                aoAbrirAnexo={setAnexoAberto}
              />
            </div>
            <aside
              aria-label="Atividade do card"
              className="flex min-h-80 min-w-0 flex-col border-t border-borda lg:min-h-0 lg:border-t-0 lg:border-l"
            >
              {colunaDireita ? (
                colunaDireita(dados)
              ) : (
                <p className="p-5 text-sm text-texto-suave">A conversa do card aparece aqui.</p>
              )}
            </aside>
          </div>
        </div>
      )}
      {dados && anexoAberto !== null && (
        <Suspense fallback={null}>
          <VisualizadorDeAnexos
            cardId={cardId}
            anexoId={anexoAberto}
            anexos={dados.anexos}
            total={dados.anexos_total}
            capa={comCapa ? dados.card.capa : null}
            podeMudarCapa={podeMudarCapa}
            somenteVer={modo === 'tablet'}
            podeTirar={pode(perfil, 'producao.anexo.tirar')}
            aoFechar={fecharAnexo}
          />
        </Suspense>
      )}
    </Modal>
  )
}

function LadoDoCard({
  dados,
  modo,
  podeMudarCapa,
  aoAbrirAnexo,
}: {
  dados: DadosJanela
  modo: 'padrao' | 'tablet'
  podeMudarCapa: boolean
  aoAbrirAnexo: (anexoId: number) => void
}) {
  const agora = useAgora(30_000)
  // SESSAO-38 (F5 · D-167): os relógios de espera contam só o expediente do
  // setor; o card do pedido conta o tempo útil no PCP (sem o stand-by).
  const regua = useReguaTempo()
  const notificar = useNotificacao()
  const clienteQuery = useQueryClient()
  const { card, permissoes } = dados
  const tablet = modo === 'tablet'
  const { perfil, vinculos: vinculosDaSessao } = useSessao()
  const vinculos = vinculosDaSessao ?? []
  // SESSAO-76c: o avulso se alcança pelo "editar avulso" (todos, ou os meus: os que
  // criei ou em que sou responsável) — ou sendo gestor do setor em que ele está.
  const alcancaAvulso =
    card.tipo !== 'avulso' ||
    pode(perfil, 'producao.avulso.editar') ||
    (pode(perfil, 'producao.avulso.editar_meus') &&
      (card.criado_por_id === perfil?.id || (card.responsaveis ?? []).includes(perfil?.id ?? ''))) ||
    vinculos.some((v) => v.setor_id === card.setor_atual_id && v.gestor)
  const podeEditar = permissoes.editar && !tablet && alcancaAvulso
  // SESSAO-76c: cada gesto pergunta a permissão dele (o alcance vem do banco, em `permissoes`)
  const podeEtiquetar = podeEditar && pode(perfil, 'producao.card.etiquetar')
  const podeResponsavel = podeEditar && pode(perfil, 'producao.card.responsavel')
  const pessoas = dados.pessoas
  const [verHistorico, setVerHistorico] = useState(false)
  // SESSAO-50 (frente 4): "Cancelar pedido" e "Ocultar do PCP" em todo pedido do PCP —
  // também na janela do card do pedido (a demanda: quadro, aba Stand-by e a janela).
  const [saida, setSaida] = useState<AlvoSaidaPedido | null>(null)
  const { tenhoAcesso: acessoLogistica } = useAcesso('producao.card.trocar_pecas')
  const podeSairDoPcp =
    card.tipo === 'pedido' &&
    !tablet &&
    acessoLogistica &&
    dados.setor?.papel_no_fluxo === 'entrada' &&
    !dados.arquivado_em &&
    !card.liberado_completo_em
  const [concluindo, setConcluindo] = useState(false)
  // SESSAO-31 (§4): Pausar (com o motivo) / Retomar. No tablet, o PIN antes.
  // SESSAO-36 (D-146): Auxiliar / Sair do auxílio — idem.
  const [pausando, setPausando] = useState<{ operadorId?: string } | null>(null)
  const [pinPara, setPinPara] = useState<
    'pausar' | 'retomar' | 'auxiliar' | 'sair_auxilio' | 'mover' | null
  >(null)
  // SESSAO-39 (D-173): o botão Mover — líder (de qualquer setor) e admin; no tablet, o PIN antes.
  const [movendo, setMovendo] = useState<{ operadorId?: string } | null>(null)

  const releituras = async () => {
    await Promise.all([
      clienteQuery.invalidateQueries({ queryKey: ['card-janela', card.id] }),
      clienteQuery.invalidateQueries({ queryKey: ['avulsos'] }),
    ])
  }
  const falhou = (titulo: string) => (e: unknown) =>
    notificar({ titulo, descricao: e instanceof Error ? e.message : undefined, tom: 'danificado' })

  // ---- nome, descrição, datas --------------------------------------------
  const [editandoNome, setEditandoNome] = useState(false)
  const [nome, setNome] = useState(card.titulo ?? '')
  const [editandoDescricao, setEditandoDescricao] = useState(false)
  const [descricao, setDescricao] = useState(card.descricao ?? '')
  const editar = useMutation({
    mutationFn: (mudancas: Parameters<typeof editarCard>[1]) => editarCard(card.id, mudancas),
    onSuccess: async () => {
      setEditandoNome(false)
      setEditandoDescricao(false)
      await releituras()
    },
    onError: falhou('Não deu para salvar'),
  })

  // ---- responsáveis e etiquetas (cada toque é um gesto — idempotente no banco)
  const [editandoResponsaveis, setEditandoResponsaveis] = useState(false)
  const [editandoEtiquetas, setEditandoEtiquetas] = useState(false)
  const responsaveis: PessoaMini[] = (card.responsaveis ?? []).map((id) => ({
    id,
    nome: pessoas[id]?.nome ?? 'alguém',
    foto: pessoas[id]?.foto ?? null,
  }))
  const trocarResponsaveis = useMutation({
    mutationFn: async (novos: PessoaMini[]) => {
      const antes = new Set(responsaveis.map((p) => p.id))
      const depois = new Set(novos.map((p) => p.id))
      for (const p of novos) if (!antes.has(p.id)) await definirResponsavel(card.id, p.id, true)
      for (const p of responsaveis)
        if (!depois.has(p.id)) await definirResponsavel(card.id, p.id, false)
    },
    onSuccess: releituras,
    onError: falhou('Não deu para mudar os responsáveis'),
  })
  // ---- prioridade (SESSAO-38 · D-150/D-151): na peça, muda a do pedido ------
  const prioridadeAtual: Prioridade = dados.prioridade
    ? dados.prioridade.valor
    : prioridadeDe(card.prioridade)
  const podePriorizar = (permissoes.priorizar ?? false) && !tablet && pode(perfil, 'producao.card.priorizar')
  const priorizar = useMutation({
    mutationFn: (p: Prioridade) => definirPrioridade(card.id, p),
    onSuccess: async (r) => {
      notificar({
        titulo: r.do_pedido
          ? `Prioridade ${ROTULO_PRIORIDADE[r.prioridade].toLowerCase()} — vale para todas as peças do pedido`
          : `Prioridade ${ROTULO_PRIORIDADE[r.prioridade].toLowerCase()}`,
        tom: 'perfeito',
      })
      await Promise.all([
        releituras(),
        clienteQuery.invalidateQueries({ queryKey: ['quadro'] }),
        clienteQuery.invalidateQueries({ queryKey: ['cards'] }),
      ])
    },
    onError: falhou('Não deu para mudar a prioridade'),
  })

  const trocarEtiquetas = useMutation({
    mutationFn: async (novas: number[]) => {
      const antes = new Set(card.etiquetas ?? [])
      const depois = new Set(novas)
      for (const id of novas) if (!antes.has(id)) await definirEtiquetaDoCard(card.id, id, true)
      for (const id of antes) if (!depois.has(id)) await definirEtiquetaDoCard(card.id, id, false)
    },
    onSuccess: releituras,
    onError: falhou('Não deu para mudar as etiquetas'),
  })

  // ---- estado e tempo ------------------------------------------------------
  const executor = card.executor_atual_id ? pessoas[card.executor_atual_id]?.nome : null
  const pausado = card.executor_atual_id !== null && card.pausado_em !== null
  const motivo = card.pausa_motivo ?? null
  // SESSAO-42: a pausa que o sistema fez sozinho (fim do expediente / sem resposta ao aviso)
  const automatica = pausado ? pausaAutomatica(motivo) : null
  // No tablet a conta é do dispositivo: o botão aparece pelo estado e o banco
  // decide com o PIN (o próprio executor, o líder, o admin).
  const vivo = !dados.arquivado_em
  // SESSAO-76c: o trabalho de outra pessoa só pausa/retoma quem é gestor do setor com a permissão
  const doOutro = card.executor_atual_id !== null && card.executor_atual_id !== perfil?.id
  const podeNosOutros =
    !doOutro || podeComoGestor(perfil, vinculos, 'producao.card.pausar_outros', card.setor_atual_id)
  const podePausar = tablet
    ? vivo && card.executor_atual_id !== null && !pausado
    : permissoes.pausar && podeNosOutros
  const podeRetomar = tablet ? vivo && pausado : permissoes.retomar && podeNosOutros
  const retomar = useMutation({
    mutationFn: (operadorId?: string) => retomarCard({ cardId: card.id, operadorId }),
    onSuccess: async () => {
      notificar({ titulo: 'Retomado — o tempo voltou a contar', tom: 'perfeito' })
      await Promise.all([
        releituras(),
        clienteQuery.invalidateQueries({ queryKey: ['quadro'] }),
        clienteQuery.invalidateQueries({ queryKey: ['linha-tempo'] }),
      ])
    },
    onError: falhou('Não deu para retomar'),
  })
  // SESSAO-36 (D-146): entrar no card como AUXILIAR (tempo próprio) e sair dele.
  const auxilios = dados.auxilios ?? []
  const auxiliar = useMutation({
    mutationFn: (operadorId?: string) => cardAuxiliar(card.id, operadorId),
    onSuccess: async () => {
      notificar({ titulo: 'Entrou no card — o tempo próprio começou', tom: 'perfeito' })
      await Promise.all([releituras(), clienteQuery.invalidateQueries({ queryKey: ['quadro'] })])
    },
    onError: falhou('Não deu para auxiliar'),
  })
  const sairAuxilio = useMutation({
    mutationFn: (operadorId?: string) => auxilioEncerrar(card.id, operadorId),
    onSuccess: async () => {
      notificar({ titulo: 'Saiu do auxílio — o card segue para quem ficou', tom: 'perfeito' })
      await Promise.all([releituras(), clienteQuery.invalidateQueries({ queryKey: ['quadro'] })])
    },
    onError: falhou('Não deu para sair do auxílio'),
  })
  const podeAuxiliar = tablet
    ? vivo && card.executor_atual_id !== null && !pausado
    : permissoes.auxiliar &&
      !permissoes.sair_auxilio &&
      // fora dos setores dela, auxiliar é uma permissão própria
      (podeNoSetor(perfil, vinculos, 'producao.card.executar', card.setor_atual_id) ||
        pode(perfil, 'producao.auxiliar'))
  const podeSairAuxilio = tablet ? vivo && auxilios.length > 0 : permissoes.sair_auxilio
  const podeMover = mostraMover({
    card,
    vivo,
    papelDoSetor: dados.setor?.papel_no_fluxo,
    tablet,
    liberado: pode(perfil, 'producao.card.mover_para_fila'),
  })
  const hoje = hojeIso(agora)
  // SESSAO-38 (D-150): no card de pedido as datas vêm do Tiny (início = a data
  // do pedido, vencimento = a data de entrega) e não se editam aqui.
  const prazo = dados.prazo ?? {
    inicio: card.inicio_em ?? null,
    vencimento: card.vence_em ?? null,
    do_pedido: false,
  }
  const podeEditarDatas = (permissoes.editar_datas ?? !prazo.do_pedido) && podeEditar
  const atrasado = prazo.vencimento != null && prazo.vencimento < hoje && !dados.arquivado_em
  const ondeEsta = dados.arquivado_em
    ? card.concluido_em && card.tipo === 'avulso'
      ? 'Concluído'
      : 'Arquivado'
    : [dados.setor?.nome, dados.etapa?.nome].filter(Boolean).join(' · ')
  // SESSAO-48 (frentes 1 e 4): a peça com a fabricação cancelada — o aviso diz que
  // ela saiu da produção; depois que a limpeza a tirou da coluna, só o admin a
  // recupera (ela volta para a fila do setor, sem dono).
  const cancelada = pecaCancelada(card) ? card.cancelada_em : null
  const podeRecuperar = Boolean(cancelada) && Boolean(dados.arquivado_em) && !tablet && pode(perfil, 'producao.card.recuperar')
  // SESSAO-51 (bloco B · D-330): "Mover para o PCP" — admin, fora do tablet, peça viva em setor de produção
  const [voltandoPcp, setVoltandoPcp] = useState(false)
  const podeVoltarPcp = mostraVoltarPcp({
    tipo: card.tipo,
    vivo,
    papelDoSetor: dados.setor?.papel_no_fluxo,
    tablet,
    liberado: pode(perfil, 'producao.card.voltar_pcp'),
    cancelada: Boolean(card.cancelada_em),
    ajuste: Boolean(card.ajuste_destino),
    destinoPendente: Boolean(card.destino_pendente_em),
  })
  // SESSAO-59: "Trocar com peça de outro pedido" — logística, PCP e admin, fora do tablet,
  // peça viva de pedido em setor de produção ou em PEDIDOS EM AGUARDO
  const [trocando, setTrocando] = useState(false)
  // SESSAO-94: a janela das etiquetas das peças
  const [etiquetando, setEtiquetando] = useState(false)
  const podeTrocar = mostraTrocar({
    tipo: card.tipo,
    pedidoId: card.pedido_id,
    vivo,
    papelDoSetor: dados.setor?.papel_no_fluxo,
    codigoDoSetor: dados.setor?.codigo,
    tablet,
    acessoLogistica,
    cancelada: Boolean(card.cancelada_em),
    ajuste: Boolean(card.ajuste_destino),
    destinoPendente: Boolean(card.destino_pendente_em),
  })
  const recuperar = useMutation({
    mutationFn: () => recuperarPecaCancelada(card.id),
    onSuccess: async (r) => {
      notificar({
        titulo: r.feito ? `Peça recuperada — voltou para ${r.etapa ?? 'a fila'}` : 'Esta peça já tinha sido recuperada',
        tom: 'perfeito',
      })
      await Promise.all([
        releituras(),
        clienteQuery.invalidateQueries({ queryKey: ['quadro'] }),
        clienteQuery.invalidateQueries({ queryKey: ['busca-geral'] }),
      ])
    },
    onError: falhou('Não deu para recuperar a peça'),
  })
  // SESSAO-76c (A-022 / A-023): arquivar e trazer de volta pela janela — as mesmas
  // portas de Danificados / reposição do PCP e de Automações (o banco confere a permissão).
  const [confirmandoArquivo, setConfirmandoArquivo] = useState(false)
  // (o card do PEDIDO sai do PCP pelo Ocultar/Cancelar, que cuidam do Tiny e das peças)
  const podeArquivar = !tablet && vivo && card.tipo !== 'pedido' && pode(perfil, 'producao.card.arquivar')
  // a peça cancelada já guardada volta pelo "Recuperar a peça" (que a põe na fila)
  const podeDesarquivar =
    !tablet && !vivo && !cancelada && pode(perfil, 'producao.card.desarquivar')
  const reler = () =>
    Promise.all([
      releituras(),
      clienteQuery.invalidateQueries({ queryKey: ['quadro'] }),
      clienteQuery.invalidateQueries({ queryKey: ['busca-geral'] }),
    ])
  const arquivar = useMutation({
    mutationFn: () => arquivarCard(card.id, 'Arquivado pela janela do card.'),
    onSuccess: async () => {
      setConfirmandoArquivo(false)
      notificar({ titulo: 'Card arquivado — saiu do quadro', tom: 'perfeito' })
      await reler()
    },
    onError: falhou('Não deu para arquivar'),
  })
  const desarquivar = useMutation({
    mutationFn: () => desarquivarCard(card.id, 'Trazido de volta pela janela do card.'),
    onSuccess: async () => {
      notificar({ titulo: 'Card trazido de volta', tom: 'perfeito' })
      await reler()
    },
    onError: falhou('Não deu para trazer de volta'),
  })

  return (
    <div className="flex flex-col gap-5 p-4 sm:p-5">
      {/* ---------- cabeçalho ---------- */}
      <header className="flex flex-col gap-2">
        {/* SESSAO-79: a peça numa etapa desativada — o aviso (ícone + texto, M-12) */}
        {!dados.arquivado_em && dados.etapa?.ativa === false && (
          <p
            role="status"
            className="flex items-start gap-2 rounded-dm border border-atencao-borda bg-atencao-fundo px-3 py-2 text-sm font-medium text-atencao-texto"
          >
            <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
            {AVISO_ETAPA_DESATIVADA}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-superficie-sutil px-2.5 py-0.5 text-xs font-medium text-texto">
            {ondeEsta || '—'}
          </span>
          {card.ajuste_destino && (
            <span className="inline-flex items-center gap-1 rounded-full bg-info-fundo px-2.5 py-0.5 text-xs font-medium text-info-texto">
              <Wrench aria-hidden className="size-3.5" />
              Ajuste · vai para {ROTULO_DESTINO_FINAL[card.ajuste_destino].toLowerCase()}
            </span>
          )}
          {cancelada && (
            // SESSAO-48: ícone + texto (M-12)
            <span className="inline-flex items-center gap-1 rounded-full bg-danificado-fundo px-2.5 py-0.5 text-xs font-medium text-danificado-texto">
              {card.cancelada_motivo === 'nao_encontrada' ? (
                <SearchX aria-hidden className="size-3.5" />
              ) : (
                <Ban aria-hidden className="size-3.5" />
              )}
              {textoCancelada(card.cancelada_motivo, cancelada)}
            </span>
          )}
          <span className="ml-auto flex flex-wrap items-center gap-2">
            {/* O nome já está no topo da janela — aqui só o gesto de mudar. */}
            {permissoes.editar_nome && !tablet && !editandoNome && (
              <Botao
                variante="fantasma"
                tamanho="sm"
                icone={<Pencil />}
                onClick={() => {
                  setNome(card.titulo ?? '')
                  setEditandoNome(true)
                }}
              >
                Renomear
              </Botao>
            )}
            {podePausar && (
              <Botao
                variante="secundaria"
                tamanho={tablet ? 'lg' : 'sm'}
                icone={<Pause />}
                onClick={() => (tablet ? setPinPara('pausar') : setPausando({}))}
              >
                Pausar
              </Botao>
            )}
            {podeRetomar && (
              <Botao
                variante="secundaria"
                tamanho={tablet ? 'lg' : 'sm'}
                icone={<Play />}
                carregando={retomar.isPending}
                onClick={() => (tablet ? setPinPara('retomar') : retomar.mutate(undefined))}
              >
                Retomar
              </Botao>
            )}
            {podeAuxiliar && (
              <Botao
                variante="secundaria"
                tamanho={tablet ? 'lg' : 'sm'}
                icone={<Handshake />}
                carregando={auxiliar.isPending}
                onClick={() => (tablet ? setPinPara('auxiliar') : auxiliar.mutate(undefined))}
              >
                Auxiliar
              </Botao>
            )}
            {podeSairAuxilio && (
              <Botao
                variante="secundaria"
                tamanho={tablet ? 'lg' : 'sm'}
                icone={<DoorOpen />}
                carregando={sairAuxilio.isPending}
                onClick={() =>
                  tablet ? setPinPara('sair_auxilio') : sairAuxilio.mutate(undefined)
                }
              >
                Sair do auxílio
              </Botao>
            )}
            {/* ↪️ SESSAO-51 (ajuste do dono, 17/11 — D-330): um botão só — o PCP é uma opção
                DENTRO do Mover (a primeira da lista, só para o administrador). Se a pessoa só
                puder devolver ao PCP, o Mover abre direto a janela do PCP. */}
            {(podeMover || podeVoltarPcp) && (
              <Botao
                variante="secundaria"
                tamanho={tablet ? 'lg' : 'sm'}
                icone={<ArrowRightLeft />}
                onClick={() =>
                  tablet ? setPinPara('mover') : podeMover ? setMovendo({}) : setVoltandoPcp(true)
                }
              >
                Mover
              </Botao>
            )}
            {/* SESSAO-59b (resposta do dono, 02/12): a troca tem botão próprio, fora do Mover, em
                TODOS os setores — só no card de pedido, para quem pode trocar (logística, PCP e admin). */}
            {podeTrocar && (
              <Botao
                variante="secundaria"
                tamanho="sm"
                icone={<Repeat />}
                onClick={() => setTrocando(true)}
              >
                Trocar com outro pedido
              </Botao>
            )}
            {permissoes.concluir && !tablet && pode(perfil, 'producao.avulso.concluir') && (
              <Botao
                variante="secundaria"
                tamanho="sm"
                icone={<CircleCheckBig />}
                onClick={() => setConcluindo(true)}
              >
                Concluir
              </Botao>
            )}
            {/* SESSAO-94: as etiquetas de todas as peças deste móvel (quem vê o card e tem a chave) */}
            {card.tipo === 'unidade' && pode(perfil, 'producao.card.imprimir_etiquetas') && (
              <Botao
                variante="secundaria"
                tamanho={tablet ? 'lg' : 'sm'}
                icone={<Printer />}
                onClick={() => setEtiquetando(true)}
              >
                Etiquetas das peças
              </Botao>
            )}
            {/* SESSAO-76c (A-022): arquivar o card pela janela, com confirmação */}
            {podeArquivar && !confirmandoArquivo && (
              <Botao
                variante="secundaria"
                tamanho="sm"
                icone={<Archive />}
                onClick={() => setConfirmandoArquivo(true)}
              >
                Arquivar
              </Botao>
            )}
            {/* SESSAO-76c (A-023): o card arquivado volta pela própria janela */}
            {podeDesarquivar && (
              <Botao
                variante="secundaria"
                tamanho="sm"
                icone={<ArchiveRestore />}
                carregando={desarquivar.isPending}
                onClick={() => desarquivar.mutate()}
              >
                Trazer de volta
              </Botao>
            )}
          </span>
        </div>
        {podeArquivar && confirmandoArquivo && (
          <div
            role="alert"
            className="flex flex-col gap-2 rounded-dm border border-atencao-borda bg-atencao-fundo p-3 text-sm text-atencao-texto sm:flex-row sm:items-center"
          >
            <p className="min-w-0 flex-1">
              Arquivar tira o card do quadro (ele fica guardado, com a história). Arquivar mesmo?
            </p>
            <span className="flex gap-2">
              <Botao
                variante="perigo"
                tamanho="sm"
                icone={<Archive />}
                carregando={arquivar.isPending}
                onClick={() => arquivar.mutate()}
              >
                Sim, arquivar
              </Botao>
              <Botao variante="fantasma" tamanho="sm" onClick={() => setConfirmandoArquivo(false)}>
                Não
              </Botao>
            </span>
          </div>
        )}
        {editandoNome && (
          <form
            className="flex flex-wrap items-end gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              editar.mutate({ titulo: nome })
            }}
          >
            <div className="min-w-0 flex-1">
              <Campo
                rotulo="Nome do card"
                maxLength={200}
                autoFocus
                value={nome}
                onChange={(e) => setNome(e.target.value)}
              />
            </div>
            <Botao type="submit" tamanho="sm" icone={<Save />} carregando={editar.isPending}>
              Salvar
            </Botao>
            <Botao
              type="button"
              variante="secundaria"
              tamanho="sm"
              onClick={() => setEditandoNome(false)}
            >
              Cancelar
            </Botao>
          </form>
        )}
        {/* O estado: na fila, em execução por quem, pausado (ícone + texto — M-12). */}
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-texto-suave tabular-nums">
          {pausado && automatica ? (
            // SESSAO-42: a pausa que o sistema fez sozinho — ícone + texto próprios.
            <span className="inline-flex min-w-0 items-center gap-1 font-medium text-atencao-texto">
              {automatica === 'fim_expediente' ? (
                <Moon aria-hidden className="size-4 shrink-0" />
              ) : (
                <BellOff aria-hidden className="size-4 shrink-0" />
              )}
              <span className="min-w-0 break-words">
                Pausado · {TEXTO_PAUSA_AUTOMATICA[automatica]} · {executor ?? '…'}
              </span>
            </span>
          ) : pausado ? (
            <span className="inline-flex min-w-0 items-center gap-1 font-medium text-atencao-texto">
              <Pause aria-hidden className="size-4 shrink-0" />
              <span className="min-w-0 break-words">
                Pausado{motivo ? ` · ${motivo}` : ''} · há{' '}
                {regua
                  ? duracaoUtilDesde(card.pausado_em, agora, card.setor_atual_id, regua)
                  : formatarDuracao(card.pausado_em, agora)}{' '}
                · {executor ?? '…'}
              </span>
            </span>
          ) : executor ? (
            <span className="inline-flex items-center gap-1 text-texto">
              <Play aria-hidden className="size-4 text-perfeito-forte" />
              {dados.tempo ? (
                // SESSAO-42 (F4): o TEMPO DO MÓVEL no setor (o mesmo do card no
                // quadro) — só o expediente conta, parando no fim do expediente.
                <span title="Tempo do móvel neste setor — conta só o expediente (o almoço e a noite não contam)">
                  Em execução por {executor} · {textoTempoDoMovel(dados.tempo, regua, agora)} no
                  setor
                  {dados.tempo.lote ? ' · montado junto com outros' : ''}
                </span>
              ) : (
                <>
                  Em execução por {executor} há{' '}
                  {formatarDuracao(dados.execucao?.iniciou_em ?? card.desde, agora)}
                </>
              )}
            </span>
          ) : motivo && vivo ? (
            // SESSAO-31 (§4): solto no PARADO com o motivo.
            <span className="inline-flex min-w-0 items-center gap-1 font-medium text-atencao-texto">
              <Pause aria-hidden className="size-4 shrink-0" />
              <span className="min-w-0 break-words">
                Parado · {motivo} · há{' '}
                {regua
                  ? duracaoUtilDesde(card.desde, agora, card.setor_atual_id, regua)
                  : formatarDuracao(card.desde, agora)}
              </span>
            </span>
          ) : (
            vivo &&
            (card.tipo === 'pedido' && dados.pedido?.standby_desde ? (
              // SESSAO-38 (D-169): o pedido segurado pelo PCP — o tempo não anda.
              <span className="inline-flex min-w-0 items-center gap-1 font-medium text-atencao-texto">
                <CirclePause aria-hidden className="size-4 shrink-0" />
                <span className="min-w-0 break-words">
                  Em stand-by
                  {dados.pedido.standby_motivo ? ` · ${dados.pedido.standby_motivo}` : ''}
                </span>
              </span>
            ) : card.tipo === 'pedido' && regua && dados.pedido?.entrou_pcp_em ? (
              <span className="inline-flex items-center gap-1">
                <Clock aria-hidden className="size-4" />
                Tempo útil no PCP: {formatarTempoUtil(tempoPcpMs(dados.pedido, regua, agora) ?? 0)}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1">
                <Clock aria-hidden className="size-4" />
                Esperando há{' '}
                {regua
                  ? duracaoUtilDesde(card.desde, agora, card.setor_atual_id, regua)
                  : formatarDuracao(card.desde, agora)}
              </span>
            ))
          )}
          {/* SESSAO-36 (D-146): quem está no card como AUXILIAR, com o tempo próprio. */}
          {auxilios.map((a) => (
            <span
              key={a.usuario_id}
              className="inline-flex min-w-0 items-center gap-1 text-texto-suave"
            >
              <Handshake aria-hidden className="size-4 shrink-0" />
              <span className="min-w-0 break-words">
                {pessoas[a.usuario_id]?.nome ?? 'alguém'} ajudando
                {a.pausado_em
                  ? ` (pausado${a.pausa_motivo ? ` · ${a.pausa_motivo}` : ''})`
                  : a.ultimo_inicio
                    ? ` há ${formatarDuracao(a.ultimo_inicio, agora)}`
                    : ''}
              </span>
            </span>
          ))}
          {card.vinculo_rotulo && (
            <span className="inline-flex min-w-0 items-center gap-1">
              <Link2 aria-hidden className="size-4 shrink-0" />
              {card.vinculo_rotulo}
            </span>
          )}
          {/* D-28: o tablet não mostra dado de cliente. */}
          {!tablet && dados.pedido?.cliente_nome && (
            <span>Cliente: {dados.pedido.cliente_nome}</span>
          )}
        </p>
        {/* SESSAO-48: a peça com a fabricação cancelada — o que aconteceu e como desfazer. */}
        {cancelada && (
          <div
            role="status"
            className="flex flex-col gap-2 rounded-dm-lg border border-danificado-forte/40 bg-danificado-fundo p-3 text-sm text-danificado-texto sm:flex-row sm:items-center"
          >
            <p className="min-w-0 flex-1">
              {card.cancelada_motivo === 'nao_encontrada'
                ? 'A peça não foi encontrada e saiu da produção'
                : 'A fabricação desta peça foi cancelada e ela saiu da produção'}
              {card.cancelada_pedido_numero != null
                ? ` (era do pedido ${card.cancelada_pedido_numero}; a vaga voltou ao PCP)`
                : ''}
              .{' '}
              {dados.arquivado_em
                ? 'Ela já saiu da coluna e ficou guardada — só o administrador a traz de volta.'
                : 'Para desfazer, arraste-a de volta para uma etapa de produção.'}
            </p>
            {podeRecuperar && (
              <Botao
                variante="secundaria"
                tamanho="sm"
                icone={<RotateCcw />}
                carregando={recuperar.isPending}
                onClick={() => recuperar.mutate()}
              >
                Recuperar a peça
              </Botao>
            )}
          </div>
        )}
      </header>

      {/* SESSAO-50 (frente 4): a saída do PCP pela janela do pedido — o mesmo modal do quadro */}
      {podeSairDoPcp && (
        <section
          aria-label="Saída do PCP"
          className="flex flex-col gap-2 rounded-dm-lg border border-borda bg-superficie-sutil p-3 sm:flex-row sm:items-center sm:justify-between"
        >
          <p className="text-sm text-texto-suave">Este pedido não vai ser produzido?</p>
          <div className="grid grid-cols-2 gap-2 sm:flex">
            {/* SESSAO-76c: cada saída pergunta a própria permissão (a mesma das portas) */}
            <Pode permissao={['pcp.pedido.ocultar', 'pcp.pedido.remover']}>
              <Botao
                variante="secundaria"
                tamanho="sm"
                icone={<EyeOff />}
                className="whitespace-nowrap px-2.5"
                onClick={() => setSaida({ cardId: card.id, numero: dados.pedido?.numero ?? null, modo: 'ocultar' })}
              >
                Ocultar do PCP
              </Botao>
            </Pode>
            <Pode permissao="pcp.pedido.cancelar">
              <Botao
                variante="secundaria"
                tamanho="sm"
                icone={<Ban />}
                className="whitespace-nowrap px-2.5"
                onClick={() => setSaida({ cardId: card.id, numero: dados.pedido?.numero ?? null, modo: 'cancelar' })}
              >
                Cancelar pedido
              </Botao>
            </Pode>
          </div>
        </section>
      )}
      {saida && (
        <Suspense fallback={null}>
          <ModalSaidaPedido alvo={saida} aoFechar={() => setSaida(null)} />
        </Suspense>
      )}

      {/* SESSAO-75: dentro do modo espião, o real é só para olhar — para testar, copie */}
      {perfil?.espiao && !tablet && !card.espiao && (pode(perfil, 'producao.quadro.ver') || pode(perfil, 'producao.quadro.ver_todos')) && (
        // (a mesma permissão de ver o quadro; o banco confere de novo que a pessoa vê este card)
        <CopiarParaOTeste cardId={card.id} pedido={card.tipo === 'pedido'} />
      )}

      {/* ---------- propriedades ---------- */}
      <section aria-label="Propriedades" className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {/* SESSAO-38 (item 2.4 — D-152): quem pegou o card em cada setor (da
            história, só leitura) e quem vai pegar nos próximos. */}
        <Propriedade icone={<Users aria-hidden className="size-4" />} rotulo="Responsáveis" largo>
          <ResponsaveisPorSetor
            cardId={card.id}
            setores={dados.responsaveis_por_setor ?? []}
            pessoas={pessoas}
            somenteVer={tablet || !pode(perfil, 'producao.card.responsavel')}
          />
          {/* Os responsáveis do card como um todo (o avulso nasce com eles). */}
          {(responsaveis.length > 0 || (podeResponsavel && card.tipo === 'avulso')) && (
            <div className="mt-2 flex flex-col gap-1.5 border-t border-borda pt-2">
              <div className="flex items-center gap-2 text-xs font-medium text-texto-suave">
                Do card todo
                {podeResponsavel && (
                  <Botao
                    variante="fantasma"
                    tamanho="sm"
                    className="ml-auto"
                    onClick={() => setEditandoResponsaveis((v) => !v)}
                  >
                    {editandoResponsaveis ? 'Pronto' : 'Editar'}
                  </Botao>
                )}
              </div>
              {editandoResponsaveis ? (
                <SeletorPessoas
                  escolhidas={responsaveis}
                  aoMudar={(novos) => trocarResponsaveis.mutate(novos)}
                />
              ) : responsaveis.length === 0 ? (
                <span className="text-sm text-texto-fraco">Ninguém</span>
              ) : (
                <ul className="flex flex-col gap-1">
                  {responsaveis.map((p) => (
                    <li key={p.id} className="flex items-center gap-2 text-sm text-texto">
                      <AvatarChat nome={p.nome} foto={p.foto} tamanho="sm" />
                      {p.nome}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </Propriedade>

        {/* SESSAO-50 (bloco A): a observação do item no Tiny, inteira, logo acima das
            Datas — só na peça que tem (também no tablet, só para ver). */}
        {card.observacao_item && (
          <Propriedade
            icone={<StickyNote aria-hidden className="size-4" />}
            rotulo="Observação do item (Tiny)"
            largo
          >
            <ObservacaoDoItem texto={card.observacao_item} inteira />
          </Propriedade>
        )}

        <Propriedade icone={<CalendarClock aria-hidden className="size-4" />} rotulo="Datas">
          {podeEditarDatas ? (
            <div className="grid grid-cols-2 gap-2">
              <Campo
                rotulo="Início"
                type="date"
                value={prazo.inicio ?? ''}
                onChange={(e) => editar.mutate({ inicio_em: e.target.value || null })}
              />
              <Campo
                rotulo="Vencimento"
                type="date"
                value={prazo.vencimento ?? ''}
                onChange={(e) => editar.mutate({ vence_em: e.target.value || null })}
              />
            </div>
          ) : (
            <dl className="flex flex-col gap-1 text-sm">
              <div className="flex flex-wrap items-center gap-1.5">
                <dt className="text-texto-suave">Início:</dt>
                <dd className="text-texto tabular-nums">
                  {prazo.inicio ? diaMes(prazo.inicio) : '—'}
                </dd>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <dt className="text-texto-suave">Vencimento:</dt>
                <dd className="flex items-center gap-1.5 text-texto tabular-nums">
                  {prazo.vencimento ? (
                    <>
                      <ChipPrazo data={prazo.vencimento} agora={agora} />
                      {diaMes(prazo.vencimento)}
                    </>
                  ) : (
                    '—'
                  )}
                </dd>
              </div>
              {prazo.do_pedido && (
                <p className="text-xs text-texto-fraco">
                  Do pedido no Tiny: o início é o dia do pedido; o vencimento, a entrega combinada
                  pelo vendedor.
                </p>
              )}
            </dl>
          )}
          {atrasado && (
            <p className="mt-1 inline-flex items-center gap-1 text-sm font-medium text-danificado-texto">
              <TriangleAlert aria-hidden className="size-4" />
              Atrasado
            </p>
          )}
        </Propriedade>

        {/* SESSAO-38 (item 2.3 — D-150): a prioridade deixou de ser etiqueta. */}
        <Propriedade icone={<Flag aria-hidden className="size-4" />} rotulo="Prioridade">
          {podePriorizar ? (
            <SeletorPrioridade
              valor={prioridadeAtual}
              aoMudar={(p) => priorizar.mutate(p)}
              desabilitado={priorizar.isPending}
            />
          ) : (
            <span className="inline-flex items-center gap-2 text-sm text-texto">
              <PontoPrioridade prioridade={prioridadeAtual} />
              {ROTULO_PRIORIDADE[prioridadeAtual]}
            </span>
          )}
          {(dados.prioridade?.do_pedido || card.tipo === 'pedido') && (
            <p className="mt-1 text-xs text-texto-fraco">Vale para todas as peças do pedido.</p>
          )}
          {dados.prioridade?.da_reposicao && (
            <p className="mt-1 text-xs text-texto-fraco">Vale para as peças desta reposição.</p>
          )}
        </Propriedade>

        <Propriedade
          icone={<Tag aria-hidden className="size-4" />}
          rotulo="Etiquetas"
          podeEditar={podeEtiquetar}
          editando={editandoEtiquetas}
          aoEditar={() => setEditandoEtiquetas((v) => !v)}
        >
          {editandoEtiquetas ? (
            <SeletorEtiquetas
              escolhidas={card.etiquetas ?? []}
              aoMudar={(novas) => trocarEtiquetas.mutate(novas)}
            />
          ) : (card.etiquetas ?? []).length === 0 ? (
            <span className="text-sm text-texto-fraco">Nenhuma</span>
          ) : (
            <EtiquetasDoCard ids={card.etiquetas} />
          )}
        </Propriedade>

        <Propriedade
          icone={<SlidersHorizontal aria-hidden className="size-4" />}
          rotulo="Campos"
          podeEditar={false}
        >
          {/* SESSAO-38 (item 2.5): vazio fica limpo — o admin cria campos em Utilitários. */}
          {dados.campos.length === 0 ? (
            <span className="text-sm text-texto-fraco">Sem campos personalizados.</span>
          ) : podeEditar ? (
            <CamposDoCard card={card} podeEditar />
          ) : (
            <dl className="flex flex-col gap-0.5 text-sm">
              {dados.campos.map((c) => (
                <div key={c.id} className="flex gap-1">
                  <dt className="text-texto-suave">{c.nome}:</dt>
                  <dd className="text-texto">
                    {c.valor === null ? '—' : textoDoValorCampo(c, c.valor)}
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </Propriedade>
      </section>

      {/* ---------- descrição ---------- */}
      <section aria-label="Descrição" className="flex flex-col gap-2">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-texto">
          <AlignLeft aria-hidden className="size-4 text-texto-suave" />
          Descrição
          {podeEditar && !editandoDescricao && (
            <Botao
              variante="fantasma"
              tamanho="sm"
              icone={<Pencil />}
              onClick={() => {
                setDescricao(card.descricao ?? '')
                setEditandoDescricao(true)
              }}
            >
              {card.descricao ? 'Editar' : 'Escrever'}
            </Botao>
          )}
        </h3>
        {editandoDescricao ? (
          <form
            className="flex flex-col gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              editar.mutate({ descricao: descricao.trim() || null })
            }}
          >
            <textarea
              className="min-h-32 rounded-dm border border-borda-forte bg-superficie p-3 text-sm text-texto"
              maxLength={5000}
              autoFocus
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              aria-label="Descrição do card"
            />
            <div className="flex gap-2">
              <Botao type="submit" tamanho="sm" icone={<Save />} carregando={editar.isPending}>
                Salvar
              </Botao>
              <Botao
                type="button"
                variante="secundaria"
                tamanho="sm"
                onClick={() => setEditandoDescricao(false)}
              >
                Cancelar
              </Botao>
            </div>
          </form>
        ) : card.descricao ? (
          <p className="whitespace-pre-wrap break-words text-sm text-texto">{card.descricao}</p>
        ) : (
          <p className="text-sm text-texto-fraco">Sem descrição.</p>
        )}
      </section>

      {/* ---------- SESSAO-96: o corte do FACTORY (só no clique) ---------- */}
      {card.tipo === 'unidade' && card.pedido_id !== null && <BlocoCorteDoCard cardId={card.id} />}

      {/* ---------- anexos (↪️ SESSAO-73: já vêm na abertura) ---------- */}
      <AnexosDoCard
        cardId={card.id}
        anexos={dados.anexos}
        total={dados.anexos_total ?? card.anexos_qtd ?? 0}
        capaId={podeMudarCapa ? (card.capa?.anexo_id ?? null) : undefined}
        // SESSAO-76c: no tablet anexa quem digita o PIN — o banco confere a permissão DELA
        podeAnexar={tablet ? vivo && card.setor_atual_id !== null : permissoes.anexar}
        setorDoPin={tablet ? card.setor_atual_id : undefined}
        podeTirar={pode(perfil, 'producao.anexo.tirar')}
        somenteVer={tablet}
        verRemovidos={permissoes.ver_removidos && pode(perfil, 'producao.anexo.ver_tirado')}
        aoAbrir={aoAbrirAnexo}
      />

      {/* ---------- tempo e histórico (no clique) ---------- */}
      <section aria-label="Histórico" className="flex flex-col gap-2">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-texto">
          <History aria-hidden className="size-4 text-texto-suave" />
          Tempo e histórico
        </h3>
        {verHistorico ? (
          <HistoricoDoCard
            card={card}
            pedido={dados.pedido}
            tempoVivo={dados.tempo ?? undefined}
            comCampos={false}
            alturaLimitada={false}
          />
        ) : (
          <Botao
            variante="secundaria"
            tamanho="sm"
            icone={<History />}
            className="self-start"
            onClick={() => setVerHistorico(true)}
          >
            Ver o tempo por etapa e o histórico
          </Botao>
        )}
      </section>

      {tablet && (
        <p className={cn('rounded-dm bg-superficie-sutil px-3 py-2 text-xs text-texto-suave')}>
          No tablet, pausar, retomar, mover, anexar e escrever na conversa pedem o seu PIN (vale o
          que você pode fazer). Para mudar a prioridade, as etiquetas, a descrição ou os
          responsáveis, use o computador ou o celular.
        </p>
      )}

      <ModalMotivoPausa
        key={pausando ? 'pausar-aberto' : 'pausar-fechado'}
        modo="pausar"
        card={pausando ? card : null}
        pedidoNumero={dados.pedido?.numero ?? null}
        operadorId={pausando?.operadorId}
        tamanho={tablet ? 'galpao' : 'padrao'}
        aoFechar={() => setPausando(null)}
      />

      {voltandoPcp && (
        <Suspense fallback={null}>
          <ModalVoltarPcp cardId={card.id} aoFechar={() => setVoltandoPcp(false)} />
        </Suspense>
      )}

      {trocando && (
        <Suspense fallback={null}>
          <ModalTrocarPeca cardId={card.id} aoFechar={() => setTrocando(false)} />
        </Suspense>
      )}

      {etiquetando && (
        <Suspense fallback={null}>
          <ModalEtiquetas
            alvo={{ cards: [card.id] }}
            descricao={`As etiquetas de todas as peças deste móvel${dados.pedido?.numero ? ` (pedido ${dados.pedido.numero})` : ''}.`}
            aoFechar={() => setEtiquetando(false)}
          />
        </Suspense>
      )}

      <ModalMoverParaFila
        key={movendo ? 'mover-aberto' : 'mover-fechado'}
        card={movendo ? card : null}
        naFila={dados.etapa?.eh_fila ?? false}
        executorNome={executor}
        pedidoNumero={dados.pedido?.numero ?? null}
        operadorId={movendo?.operadorId}
        tamanho={tablet ? 'galpao' : 'padrao'}
        aoEscolherPcp={
          podeVoltarPcp
            ? () => {
                setMovendo(null)
                setVoltandoPcp(true)
              }
            : undefined
        }
        aoFechar={() => setMovendo(null)}
      />

      {tablet && card.setor_atual_id !== null && (
        <ModalPinOperador
          acao={
            pinPara === 'pausar'
              ? 'Pausar o card'
              : pinPara === 'retomar'
                ? 'Retomar o card'
                : pinPara === 'auxiliar'
                  ? 'Auxiliar no card'
                  : pinPara === 'sair_auxilio'
                    ? 'Sair do auxílio'
                    : pinPara === 'mover'
                      ? 'Mover o card'
                      : null
          }
          setorId={card.setor_atual_id}
          aoFechar={() => setPinPara(null)}
          aoIdentificado={(operador) => {
            const gesto = pinPara
            setPinPara(null)
            if (gesto === 'pausar') setPausando({ operadorId: operador.usuario_id })
            if (gesto === 'retomar') retomar.mutate(operador.usuario_id)
            // SESSAO-36 (D-146): o PIN diz quem entra/sai do auxílio.
            if (gesto === 'auxiliar') auxiliar.mutate(operador.usuario_id)
            if (gesto === 'sair_auxilio') sairAuxilio.mutate(operador.usuario_id)
            // SESSAO-39 (D-173): o PIN diz quem move — o banco aceita só líder ou admin.
            if (gesto === 'mover') setMovendo({ operadorId: operador.usuario_id })
          }}
        />
      )}

      <ModalConcluirAvulso
        key={concluindo ? 'concluir-aberto' : 'concluir-fechado'}
        card={concluindo ? card : null}
        aoFechar={() => {
          setConcluindo(false)
          void releituras()
        }}
      />
    </div>
  )
}

function Propriedade({
  icone,
  rotulo,
  podeEditar = false,
  editando = false,
  aoEditar,
  largo = false,
  children,
}: {
  icone: ReactNode
  rotulo: string
  podeEditar?: boolean
  editando?: boolean
  aoEditar?: () => void
  /** ocupa as duas colunas (a seção dos responsáveis por setor) */
  largo?: boolean
  children: ReactNode
}) {
  return (
    <div
      className={cn(
        'flex min-w-0 flex-col gap-1.5 rounded-dm border border-borda p-3',
        largo && 'sm:col-span-2',
      )}
    >
      <div className="flex items-center gap-2 text-xs font-semibold tracking-wide text-texto-suave uppercase">
        {icone}
        {rotulo}
        {podeEditar && aoEditar && (
          <Botao
            variante="fantasma"
            tamanho="sm"
            className="ml-auto normal-case"
            onClick={aoEditar}
          >
            {editando ? 'Pronto' : 'Editar'}
          </Botao>
        )}
      </div>
      {children}
    </div>
  )
}
