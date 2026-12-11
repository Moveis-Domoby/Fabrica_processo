import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Ban, CheckCircle2, EyeOff, Factory, PackageCheck, StickyNote, Undo2 } from 'lucide-react'
import { Botao, Modal, Selecao, useNotificacao } from '@/componentes/ui'
import { cn } from '@/lib/cn'
import { useSessao } from '@/autenticacao/sessao-contexto'
import { pode, podeAlguma } from '@/permissoes/motor'
import { buscarEtapasAtivas, janelaLiberacao, liberarNoPcp } from '../api'
import type { MesmaPeca, ReposicaoResumo, SugestaoAlocacao, SugestaoProducao, UnidadeLiberacao } from '../api'
import type { Card, Etapa, ItemKanban, PedidoResumo, Setor } from '../tipos'

const CHEGADA = 'chegada'

interface LinhaLiberacao {
  chave: string
  item_seq: number
  item_codigo: string | null
  item_descricao: string | null
  indice_unidade: number
  total_unidades: number
  jaLiberada: boolean
  /** SESSAO-50 (bloco A): a observação do item no Tiny, igual para todas as unidades dele. */
  observacao: string | null
  selecionada: boolean
  setorId: string
  etapaId: string
  /** SESSAO-24: usar a peça igual sem dono do estoque (a unidade nasce pronta). */
  usarEstoque: boolean
  /** D-201: usar a peça igual sem dono que já está em produção (passa a ser deste pedido). */
  usarProducao: boolean
  /** SESSAO-51 (bloco B · D-333): usar a MESMA peça que voltou da produção (marcada de início). */
  usarMesma: boolean
}

export interface ModalLiberarPedidoProps {
  cardPedido: Card | null
  pedido?: PedidoResumo
  /** SESSAO-25: quando o card é de REPOSIÇÃO de estoque (sem pedido). */
  reposicao?: ReposicaoResumo
  setores: Setor[]
  aoFechar: () => void
  /**
   * SESSAO-50 (frente 5): "Este pedido não vai ser produzido?" leva aos dois
   * botões novos do PCP (a página fecha esta janela e abre o modal do gesto).
   */
  aoCancelarPedido?: () => void
  aoOcultarPedido?: () => void
}

/**
 * A liberação do PCP (D-01/D-22): cada móvel do pedido vira um card de unidade
 * (k/n, calculado POR ITEM como o n8n faz hoje no ClickUp) e vai para o setor
 * que o PCP escolher — unidades do mesmo pedido podem seguir caminhos
 * diferentes, e a liberação pode ser parcial (o resto fica para depois).
 * SESSAO-25: o card de REPOSIÇÃO de estoque libera do mesmo jeito — as
 * unidades nascem sem pedido, com o produto do catálogo, e prontas ficam
 * livres no estoque.
 *
 * SESSAO-24: se existe no estoque peça IGUAL sem dono (mesmo produto; a
 * personalizada, mesmo SKU e descrição), a unidade mostra "Há N no estoque —
 * usar?". Aceitar faz a unidade nascer PRONTA em Pedidos em aguardo (não
 * volta à produção); recusar libera normal. A sugestão nunca decide sozinha —
 * vem desmarcada.
 *
 * D-78 (30/09): quando a VENDA já reservou a peça para a unidade (o pedido
 * chegou com peça pronta no estoque), ela vem MARCADA — o dono: "a peça é
 * reservada … mas deve aparecer no PCP ainda para ele liberar; se ele não
 * liberar, a peça volta para o estoque". Desmarcar e liberar para a produção
 * desfaz a reserva (o banco devolve a peça e o Tiny recebe de volta).
 *
 * D-201 (28/10, pedido do dono): a vaga que o estoque não cobre pode usar a
 * peça igual SEM DONO que ainda está em produção — da reposição de estoque ou
 * de pedido cancelado. Usar = a peça passa a ser deste pedido onde está
 * (setor, etapa, quem trabalha e o tempo seguem); a reposição só perde a peça.
 * Vem desmarcada, como a do estoque (a sugestão nunca decide sozinha).
 */
export function ModalLiberarPedido({
  cardPedido,
  pedido,
  reposicao,
  setores,
  aoFechar,
  aoCancelarPedido,
  aoOcultarPedido,
}: ModalLiberarPedidoProps) {
  const { perfil } = useSessao()
  // SESSAO-76c: usar a peça do estoque é dar uma peça ao pedido (a mesma pergunta da porta)
  const podeAlocar = podeAlguma(perfil, ['logistica.peca.alocar', 'pcp.pedido.liberar'])
  const notificar = useNotificacao()
  const clienteQuery = useQueryClient()

  const ehReposicao = cardPedido?.tipo === 'reposicao'
  const aberto = cardPedido !== null

  // SESSAO-30 (Lei de Desempenho): a janela abre com UMA requisição — os itens
  // em unidades, as já liberadas e as sugestões do estoque (SESSAO-24: peça
  // igual sem dono, uma por unidade ainda não liberada). A reposição tem UM
  // item — o produto × a quantidade a repor (SESSAO-25).
  const { data: janela, isPending: carregandoItens } = useQuery({
    queryKey: ['liberacao', cardPedido?.id ?? 0],
    queryFn: () => janelaLiberacao(cardPedido!.id),
    enabled: aberto,
  })
  const sugestoes = useMemo(() => janela?.sugestoes ?? [], [janela])
  const sugestaoPorChave = useMemo(
    () =>
      new Map<string, SugestaoAlocacao>(
        sugestoes.map((s) => [`${s.item_seq}:${s.indice_unidade}`, s]),
      ),
    [sugestoes],
  )
  const producaoPorChave = useMemo(
    () =>
      new Map<string, SugestaoProducao>(
        (janela?.em_producao ?? []).map((s) => [`${s.item_seq}:${s.indice_unidade}`, s]),
      ),
    [janela],
  )
  // SESSAO-51 (bloco B): a vaga cuja peça voltou da produção oferece a MESMA peça
  const mesmaPorChave = useMemo(
    () =>
      new Map<string, MesmaPeca>(
        (janela?.mesma_peca ?? []).map((m) => [`${m.item_seq}:${m.indice_unidade}`, m]),
      ),
    [janela],
  )
  const itens: ItemKanban[] = useMemo(() => janela?.itens ?? [], [janela])
  const unidadesExistentes = useMemo(() => janela?.ja_liberadas ?? [], [janela])
  const origem = ehReposicao ? 'Reposição de estoque' : `Pedido ${pedido?.numero ?? ''}`
  const { data: todasEtapas = [] } = useQuery({
    queryKey: ['etapas-ativas'],
    queryFn: buscarEtapasAtivas,
    enabled: aberto,
  })

  const etapasPorSetor = useMemo(() => {
    const mapa = new Map<number, Etapa[]>()
    for (const etapa of todasEtapas) {
      // SESSAO-50 (frente 5): o PCP não libera direto numa coluna que cancela a
      // fabricação (CANCELADO / NÃO ENCONTRADO) — virava laço; o banco também recusa.
      if (etapa.cancela_fabricacao) continue
      const lista = mapa.get(etapa.setor_id) ?? []
      lista.push(etapa)
      mapa.set(etapa.setor_id, lista)
    }
    return mapa
  }, [todasEtapas])

  // Destinos possíveis (SESSAO-30 — raio-x 3): só setor de PRODUÇÃO. A peça
  // pronta do estoque vai pela sugestão "usar?" (direto para o aguardo);
  // ESTOQUE, Pedidos em aguardo e ROTAS não são destino de liberação.
  const destinos = useMemo(
    () => setores.filter((s) => s.ativo && s.papel_no_fluxo === 'producao'),
    [setores],
  )

  // As linhas são DERIVADAS de itens + unidades já criadas; o que o usuário
  // mexe (seleção e destinos) vive à parte, em `ajustes` — assim não há
  // setState em effect e a lista nunca briga com o refetch.
  const linhasBase = useMemo(() => {
    const jaCriadas = new Set(unidadesExistentes.map((u) => `${u.item_seq}:${u.indice_unidade}`))
    const novas: LinhaLiberacao[] = []
    for (const item of itens) {
      for (let k = 1; k <= item.unidades; k += 1) {
        const jaLiberada = jaCriadas.has(`${item.seq}:${k}`)
        novas.push({
          chave: `${item.seq}:${k}`,
          item_seq: item.seq,
          item_codigo: item.codigo,
          item_descricao: item.descricao,
          indice_unidade: k,
          total_unidades: item.unidades,
          jaLiberada,
          observacao: item.observacao ?? null,
          selecionada: !jaLiberada,
          setorId: '',
          etapaId: CHEGADA,
          usarEstoque: false,
          usarProducao: false,
          usarMesma: false,
        })
      }
    }
    return novas
  }, [itens, unidadesExistentes])

  const [ajustes, setAjustes] = useState<Map<string, Partial<LinhaLiberacao>>>(new Map())
  const [destinoParaTodas, setDestinoParaTodas] = useState('')
  const [erro, setErro] = useState('')

  // Card novo no modal → zera os ajustes (ajuste de estado durante o render).
  const cardId = cardPedido?.id ?? 0
  const [cardAnterior, setCardAnterior] = useState(0)
  if (cardId !== cardAnterior) {
    setCardAnterior(cardId)
    setAjustes(new Map())
    setDestinoParaTodas('')
    setErro('')
  }

  // D-78: a peça reservada pela venda já vem marcada para usar (o PCP pode desmarcar).
  // SESSAO-51 (D-333): a mesma peça que voltou da produção vem MARCADA, com a coluna
  // onde ela parou já escolhida (quando ainda existe) — o PCP pode trocar as duas.
  const linhas = linhasBase.map((l) => {
    const mesma = l.jaLiberada ? undefined : mesmaPorChave.get(l.chave)
    return {
      ...l,
      usarEstoque: sugestaoPorChave.get(l.chave)?.reservada ?? false,
      ...(mesma
        ? {
            usarMesma: true,
            setorId: mesma.sugestao_vale && mesma.setor_id ? String(mesma.setor_id) : '',
            etapaId: mesma.sugestao_vale && mesma.etapa_id ? String(mesma.etapa_id) : CHEGADA,
          }
        : {}),
      ...ajustes.get(l.chave),
    }
  })
  const usaMesma = (l: LinhaLiberacao) => l.usarMesma && mesmaPorChave.has(l.chave)
  const pendentes = linhas.filter((l) => !l.jaLiberada)
  const selecionadas = pendentes.filter((l) => l.selecionada)
  // D-201: o banco só sugere a peça em produção para a vaga que o estoque não cobre.
  const usaProducao = (l: LinhaLiberacao) => l.usarProducao && producaoPorChave.has(l.chave)

  function mudarLinha(chave: string, mudancas: Partial<LinhaLiberacao>) {
    setAjustes((atuais) => {
      const novos = new Map(atuais)
      novos.set(chave, { ...novos.get(chave), ...mudancas })
      return novos
    })
  }

  function aplicarATodas(setorId: string) {
    setDestinoParaTodas(setorId)
    setAjustes((atuais) => {
      const novos = new Map(atuais)
      for (const linha of linhasBase) {
        if (linha.jaLiberada) continue
        const atual = novos.get(linha.chave)
        const selecionada = atual?.selecionada ?? linha.selecionada
        if (!selecionada) continue
        novos.set(linha.chave, { ...atual, setorId, etapaId: CHEGADA })
      }
      return novos
    })
  }

  // SESSAO-24: numa só confirmação, as unidades marcadas para usar o estoque
  // nascem prontas e as demais seguem para a produção. SESSAO-30: tudo numa
  // chamada só, numa transação no banco (tudo ou nada; o toque repetido não
  // duplica).
  const mutacao = useMutation({
    mutationFn: (unidades: UnidadeLiberacao[]) => liberarNoPcp(cardPedido!.id, unidades),
    onSuccess: async ({ alocadas, liberadas, vinculadas = 0, reaproveitadas = 0, ja_liberadas }) => {
      const partes = [
        reaproveitadas > 0
          ? reaproveitadas === 1
            ? 'a mesma peça voltou para a produção'
            : `${reaproveitadas} peças voltaram (as mesmas) para a produção`
          : null,
        liberadas > 0
          ? `${liberadas} unidade${liberadas === 1 ? '' : 's'} liberada${liberadas === 1 ? '' : 's'}`
          : null,
        alocadas > 0
          ? `${alocadas} do estoque — já pronta${alocadas === 1 ? '' : 's'} na Expedição`
          : null,
        vinculadas > 0
          ? `${vinculadas} que já ${vinculadas === 1 ? 'estava' : 'estavam'} em produção`
          : null,
        ja_liberadas > 0
          ? `${ja_liberadas} já ${ja_liberadas === 1 ? 'tinha' : 'tinham'} sido liberada${ja_liberadas === 1 ? '' : 's'}`
          : null,
      ].filter(Boolean)
      notificar({
        titulo: partes.join(' · '),
        descricao:
          liberadas > 0 ? `${origem} — cada unidade seguiu para o setor escolhido.` : origem,
        tom: 'perfeito',
      })
      aoFechar()
      await Promise.all([
        clienteQuery.invalidateQueries({ queryKey: ['cards'] }),
        clienteQuery.invalidateQueries({ queryKey: ['pedidos-resumo'] }),
        clienteQuery.invalidateQueries({ queryKey: ['pedido-unidades'] }),
        clienteQuery.invalidateQueries({ queryKey: ['liberacao'] }),
        clienteQuery.invalidateQueries({ queryKey: ['expedicao'] }),
        clienteQuery.invalidateQueries({ queryKey: ['reposicoes-resumo'] }),
        clienteQuery.invalidateQueries({ queryKey: ['estoque'] }),
        clienteQuery.invalidateQueries({ queryKey: ['pedidos-aguardo'] }),
        clienteQuery.invalidateQueries({ queryKey: ['produtos-reservados'] }),
        clienteQuery.invalidateQueries({ queryKey: ['aguardo-contagens'] }),
      ])
    },
    onError: async (excecao) => {
      setErro(excecao instanceof Error ? excecao.message : 'Não deu certo. Tente de novo.')
      // Tudo ou nada: nada mudou — relê só a janela (alguém pode ter liberado antes).
      await clienteQuery.invalidateQueries({ queryKey: ['liberacao'] })
    },
  })

  function aoLiberar() {
    if (!cardPedido || !perfil) return
    if (ehReposicao && !reposicao) {
      setErro('Ainda carregando o produto da reposição — tente de novo em um instante.')
      return
    }
    if (selecionadas.length === 0) {
      setErro('Selecione pelo menos uma unidade para liberar.')
      return
    }
    // SESSAO-76c: liberar só uma parte do pedido é uma permissão à parte (o banco confere de novo)
    if (
      !ehReposicao &&
      selecionadas.length < pendentes.length &&
      !pode(perfil, 'pcp.pedido.liberar_parcial')
    ) {
      setErro('Você não tem a permissão de liberar só uma parte do pedido — selecione todas as unidades.')
      return
    }
    const semDestino = selecionadas.filter(
      (l) =>
        l.setorId === '' &&
        (usaMesma(l) ||
          (!(l.usarEstoque && podeAlocar && sugestaoPorChave.has(l.chave)) &&
            !(usaProducao(l) && producaoPorChave.has(l.chave)))),
    )
    if (semDestino.length > 0) {
      setErro(
        `Escolha o setor de destino de ${semDestino.length === 1 ? '1 unidade selecionada' : `${semDestino.length} unidades selecionadas`}.`,
      )
      return
    }
    setErro('')
    mutacao.mutate(
      selecionadas.map((l): UnidadeLiberacao => {
        const mesma = usaMesma(l) ? mesmaPorChave.get(l.chave) : undefined
        if (mesma) {
          return {
            item_seq: l.item_seq,
            indice_unidade: l.indice_unidade,
            setor_id: Number(l.setorId),
            etapa_id: l.etapaId === CHEGADA ? null : Number(l.etapaId),
            peca_volta_id: mesma.peca_card_id,
          }
        }
        const sugestao = l.usarEstoque && podeAlocar ? sugestaoPorChave.get(l.chave) : undefined
        const emProducao = usaProducao(l) ? producaoPorChave.get(l.chave) : undefined
        return sugestao
          ? {
              item_seq: l.item_seq,
              indice_unidade: l.indice_unidade,
              peca_card_id: sugestao.peca_card_id,
            }
          : emProducao
            ? {
                item_seq: l.item_seq,
                indice_unidade: l.indice_unidade,
                peca_producao_id: emProducao.peca_card_id,
              }
            : {
                item_seq: l.item_seq,
                indice_unidade: l.indice_unidade,
                setor_id: Number(l.setorId),
                etapa_id: l.etapaId === CHEGADA ? null : Number(l.etapaId),
              }
      }),
    )
  }

  return (
    <Modal
      aberto={aberto}
      aoFechar={(estaAberto) => {
        if (!estaAberto) aoFechar()
      }}
      titulo={`Liberar unidades — ${origem}`}
      descricao={
        ehReposicao
          ? 'O estoque ficou abaixo do mínimo. Cada unidade vira um card próprio e segue para o setor escolhido; pronta, fica livre no estoque aguardando a venda.'
          : 'Cada unidade vira um card próprio e segue para o setor escolhido. Dá para liberar só uma parte agora — o resto fica no PCP para depois.'
      }
      tamanho="galpao"
      rodape={
        <>
          <Botao variante="secundaria" onClick={aoFechar}>
            Cancelar
          </Botao>
          <Botao
            carregando={mutacao.isPending}
            disabled={selecionadas.length === 0}
            onClick={aoLiberar}
          >
            Liberar {selecionadas.length > 0 ? selecionadas.length : ''} unidade
            {selecionadas.length === 1 ? '' : 's'}
          </Botao>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        {carregandoItens && <p className="text-sm text-texto-fraco">Carregando itens…</p>}

        {!carregandoItens && pendentes.length === 0 && linhas.length > 0 && (
          <p className="flex items-center gap-2 rounded-dm border border-perfeito-borda bg-perfeito-fundo p-3 text-sm text-perfeito-texto">
            <CheckCircle2 aria-hidden className="size-5 shrink-0" />
            Todas as unidades {ehReposicao ? 'desta reposição' : 'deste pedido'} já foram liberadas.
          </p>
        )}

        {pendentes.length > 1 && (
          <div className="rounded-dm border border-borda bg-superficie-sutil p-3">
            <Selecao
              rotulo="Mesmo destino para todas as selecionadas"
              placeholder="Escolher um setor para todas…"
              opcoes={destinos.map((s) => ({ valor: String(s.id), rotulo: s.nome }))}
              valor={destinoParaTodas}
              aoMudar={aplicarATodas}
              ajuda="Depois dá para ajustar unidade por unidade."
            />
          </div>
        )}

        <ul className="flex flex-col divide-y divide-borda rounded-dm border border-borda">
          {linhas.map((linha) => {
            const etapasDoDestino =
              linha.setorId === '' ? [] : (etapasPorSetor.get(Number(linha.setorId)) ?? [])
            // SESSAO-22 (D-48): destino de produção com fila não tem mais
            // "Chegada" — a fila é o padrão (o banco resolve igual sem etapa).
            const setorDestino = destinos.find((s) => String(s.id) === linha.setorId)
            const filaDoDestino = etapasDoDestino.find((e) => e.eh_fila)
            const producaoComFila =
              setorDestino?.papel_no_fluxo === 'producao' && filaDoDestino !== undefined
            const etapaExibida =
              producaoComFila && linha.etapaId === CHEGADA
                ? String(filaDoDestino!.id)
                : linha.etapaId
            // SESSAO-51 (D-333): a mesma peça que voltou da produção (vem marcada; com
            // ela marcada, as outras sugestões saem de cena).
            const mesma = linha.jaLiberada ? undefined : mesmaPorChave.get(linha.chave)
            const usandoMesma = mesma !== undefined && linha.usarMesma
            // SESSAO-24: peça igual sem dono no estoque para esta unidade.
            const sugestao =
              linha.jaLiberada || usandoMesma ? undefined : sugestaoPorChave.get(linha.chave)
            const usandoEstoque = sugestao !== undefined && linha.usarEstoque && podeAlocar
            // D-201: peça igual sem dono que ainda está em produção (o estoque não cobre).
            const emProducao =
              linha.jaLiberada || sugestao || usandoMesma ? undefined : producaoPorChave.get(linha.chave)
            const usandoProducao = emProducao !== undefined && linha.usarProducao
            return (
              <li key={linha.chave} className="flex flex-col gap-2 px-3 py-3">
                <div className="flex items-center justify-between gap-3">
                  <label className="flex flex-1 cursor-pointer items-center gap-3">
                    <input
                      type="checkbox"
                      className="size-5 shrink-0 accent-[var(--dm-acao)]"
                      checked={linha.jaLiberada || linha.selecionada}
                      disabled={linha.jaLiberada}
                      onChange={() => mudarLinha(linha.chave, { selecionada: !linha.selecionada })}
                    />
                    <span
                      className={cn(
                        'flex min-w-0 flex-col gap-1',
                        linha.jaLiberada ? 'text-texto-fraco' : 'text-texto',
                      )}
                    >
                      <span className="break-words">
                        {linha.item_descricao ?? 'Sem descrição'}{' '}
                        <span className="font-medium tabular-nums">
                          ({linha.indice_unidade}/{linha.total_unidades})
                        </span>
                      </span>
                      {/* SESSAO-50 (bloco A): a observação do item no Tiny, inteira (é a janela de detalhe) —
                          o mesmo desenho da faixa do card (ObservacaoDoItem), em <span> por estar dentro do rótulo */}
                      {linha.observacao && (
                        <span
                          className="flex min-w-0 items-start gap-1.5 rounded-sm border-l-[3px] border-atencao-borda bg-atencao-fundo/50 py-1 pr-2 pl-1.5 text-xs text-texto"
                          data-observacao-item=""
                        >
                          <StickyNote aria-hidden className="mt-px size-3.5 shrink-0 text-atencao-forte" />
                          <span className="break-words">
                            <span className="sr-only">Observação do item: </span>
                            {linha.observacao}
                          </span>
                        </span>
                      )}
                    </span>
                  </label>
                  {linha.jaLiberada && (
                    <span className="shrink-0 rounded-full bg-superficie-sutil px-2 py-0.5 text-xs font-medium text-texto-suave">
                      já liberada
                    </span>
                  )}
                </div>

                {mesma && linha.selecionada && (
                  <label
                    className={cn(
                      'ml-8 flex min-h-toque-md cursor-pointer items-center gap-3 rounded-dm border px-3 py-2 text-sm',
                      usandoMesma ? 'border-acao-ativa bg-superficie-sutil' : 'border-info-borda bg-info-fundo',
                    )}
                  >
                    <input
                      type="checkbox"
                      className="size-5 shrink-0 accent-[var(--dm-acao)]"
                      checked={linha.usarMesma}
                      onChange={() => mudarLinha(linha.chave, { usarMesma: !linha.usarMesma })}
                    />
                    <Undo2 aria-hidden className="size-5 shrink-0 text-info-texto" />
                    <span className="flex min-w-0 flex-col">
                      <span className="font-medium text-texto">
                        Usar a mesma peça
                        {mesma.setor ? ` (estava em ${[mesma.setor, mesma.etapa].filter(Boolean).join(' · ')})` : ''}
                      </span>
                      <span className="text-xs text-texto-suave">
                        {mesma.escolha === 'reposicao'
                          ? 'Ela voltou da produção e virou esta reposição.'
                          : `Ela voltou da produção${mesma.motivo || mesma.observacao ? ` — ${mesma.motivo ?? mesma.observacao}` : ''}.`}{' '}
                        {usandoMesma
                          ? 'A mesma peça volta, com a história dela, para a coluna escolhida abaixo.'
                          : 'Sem marcar, nasce uma peça nova e a antiga continua guardada.'}
                      </span>
                    </span>
                  </label>
                )}

                {sugestao && linha.selecionada && podeAlocar && (
                  <label
                    className={cn(
                      'ml-8 flex min-h-toque-md cursor-pointer items-center gap-3 rounded-dm border px-3 py-2 text-sm',
                      usandoEstoque
                        ? 'border-acao-ativa bg-superficie-sutil'
                        : 'border-perfeito-borda bg-perfeito-fundo',
                    )}
                  >
                    <input
                      type="checkbox"
                      className="size-5 shrink-0 accent-[var(--dm-acao)]"
                      checked={linha.usarEstoque}
                      onChange={() => mudarLinha(linha.chave, { usarEstoque: !linha.usarEstoque })}
                    />
                    <PackageCheck aria-hidden className="size-5 shrink-0 text-perfeito-forte" />
                    <span className="flex flex-col">
                      <span className="font-medium text-texto">
                        {sugestao.reservada
                          ? 'Peça do estoque reservada para este pedido — usar?'
                          : `Há ${sugestao.pecas_iguais} ${sugestao.pecas_iguais === 1 ? 'igual' : 'iguais'} no estoque, sem dono — usar?`}
                      </span>
                      <span className="text-xs text-texto-suave">
                        {sugestao.reservada
                          ? 'Separada quando a venda chegou.'
                          : sugestao.peca_origem === 'cancelamento' && sugestao.peca_origem_numero
                            ? `Veio do pedido ${sugestao.peca_origem_numero}, que foi cancelado.`
                            : sugestao.peca_origem === 'reposicao'
                              ? 'Veio da reposição de estoque.'
                              : // Ajuste de 28/09 ↪️ SESSAO-30 (raio-x 4): peça cadastrada pela
                                // logística (sem card pai) — o rótulo diz a origem certa.
                                'Veio da entrada manual da logística.'}{' '}
                        {usandoEstoque
                          ? 'Vai direto, pronta, para a Expedição — não passa pela produção.'
                          : sugestao.reservada
                            ? 'Sem marcar, a unidade vai para a produção e a peça volta a ficar livre no estoque.'
                            : 'Marque para usar; sem marcar, a unidade vai para a produção.'}
                      </span>
                    </span>
                  </label>
                )}

                {emProducao && linha.selecionada && (
                  <label
                    className={cn(
                      'ml-8 flex min-h-toque-md cursor-pointer items-center gap-3 rounded-dm border px-3 py-2 text-sm',
                      usandoProducao
                        ? 'border-acao-ativa bg-superficie-sutil'
                        : 'border-info-borda bg-info-fundo',
                    )}
                  >
                    <input
                      type="checkbox"
                      className="size-5 shrink-0 accent-[var(--dm-acao)]"
                      checked={linha.usarProducao}
                      onChange={() =>
                        mudarLinha(linha.chave, { usarProducao: !linha.usarProducao })
                      }
                    />
                    <Factory aria-hidden className="size-5 shrink-0 text-info-texto" />
                    <span className="flex flex-col">
                      <span className="font-medium text-texto">
                        Há {emProducao.pecas_iguais} igual
                        {emProducao.pecas_iguais === 1 ? '' : 'is'} em produção, sem dono — usar?
                      </span>
                      <span className="text-xs text-texto-suave">
                        Em {emProducao.setor_nome}
                        {emProducao.etapa_nome ? ` · ${emProducao.etapa_nome}` : ''} ·{' '}
                        {emProducao.peca_origem === 'cancelamento' && emProducao.peca_origem_numero
                          ? `era do pedido ${emProducao.peca_origem_numero}, cancelado.`
                          : 'era da reposição de estoque.'}{' '}
                        {usandoProducao
                          ? 'Passa a ser deste pedido onde está e segue a produção de lá.'
                          : 'Marque para usar; sem marcar, a unidade vai para a produção.'}
                      </span>
                    </span>
                  </label>
                )}

                {!linha.jaLiberada && linha.selecionada && !usandoEstoque && !usandoProducao && (
                  <div className="grid grid-cols-1 gap-2 pl-8 sm:grid-cols-2">
                    <Selecao
                      rotulo="Setor de destino"
                      placeholder="Escolher setor…"
                      opcoes={destinos.map((s) => ({ valor: String(s.id), rotulo: s.nome }))}
                      valor={linha.setorId}
                      aoMudar={(v) => mudarLinha(linha.chave, { setorId: v, etapaId: CHEGADA })}
                    />
                    {etapasDoDestino.length > 0 && (
                      <Selecao
                        rotulo="Etapa"
                        opcoes={[
                          ...(producaoComFila
                            ? []
                            : [{ valor: CHEGADA, rotulo: 'Chegada (sem etapa)' }]),
                          ...etapasDoDestino.map((e) => ({
                            valor: String(e.id),
                            rotulo: e.eh_fila ? `${e.nome} (fila)` : e.nome,
                          })),
                        ]}
                        valor={etapaExibida}
                        aoMudar={(v) => mudarLinha(linha.chave, { etapaId: v })}
                      />
                    )}
                  </div>
                )}
              </li>
            )
          })}
        </ul>

        {erro && (
          <p className="text-sm text-danificado-forte" role="alert">
            {erro}
          </p>
        )}

        {/* SESSAO-50 (frente 5): quem não vai produzir não libera no CANCELADO — cancela ou oculta. */}
        {!ehReposicao && pendentes.length > 0 && (aoCancelarPedido || aoOcultarPedido) && (
          <div className="flex flex-col gap-2 rounded-dm border border-borda bg-superficie-sutil p-3 text-sm text-texto sm:flex-row sm:items-center sm:justify-between">
            <span>
              Este pedido não vai ser produzido? Use <strong>Cancelar pedido</strong> ou{' '}
              <strong>Ocultar do PCP</strong>.
            </span>
            <span className="flex flex-wrap gap-2">
              {aoCancelarPedido && pode(perfil, 'pcp.pedido.cancelar') && (
                <Botao variante="secundaria" tamanho="sm" icone={<Ban />} onClick={aoCancelarPedido}>
                  Cancelar pedido
                </Botao>
              )}
              {aoOcultarPedido && podeAlguma(perfil, ['pcp.pedido.ocultar', 'pcp.pedido.remover']) && (
                <Botao variante="secundaria" tamanho="sm" icone={<EyeOff />} onClick={aoOcultarPedido}>
                  Ocultar do PCP
                </Botao>
              )}
            </span>
          </div>
        )}
      </div>
    </Modal>
  )
}
