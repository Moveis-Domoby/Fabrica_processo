import { Suspense, lazy, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  MapPinPlus,
  MessageCircle,
  MessageSquarePlus,
  PackageCheck,
  Paperclip,
  RotateCcw,
  Truck,
  Undo2,
} from 'lucide-react'
import { Botao, Campo, Modal, useNotificacao } from '@/componentes/ui'
import { CabecalhoDaTela } from '@/componentes/CabecalhoDaTela'
import { cn } from '@/lib/cn'
import {
  chaveDoGesto,
  comentarNoCard,
  enderecoLegivel,
  entregasDoDia,
  linkWhatsApp,
  registrarEntrega,
  salvarParadaAvulsa,
} from '@/rotas/api'
import type { DadosParadaAvulsa, EntregaDoDia, TipoMotivo } from '@/rotas/api'
import { ModalMotivoEntrega } from '@/rotas/ModaisEntrega'
import { ModalEntregaParcial } from '@/rotas/ModalEntregaParcial'
import { ConfirmarEntrega } from '@/rotas/ConfirmarEntrega'
import { diaCurto, diaNaFabrica, diaPorExtenso, registradaHoje } from '@/rotas/diaDaEntrega'
import { EscolhaDeComprovantes, ModalComprovantes } from '@/rotas/ModalComprovantes'
import { useComprovantes } from '@/rotas/useComprovantes'
import { contarComprovantes } from '@/rotas/enviarComprovantes'
import type { ComprovanteEscolhido } from '@/rotas/enviarComprovantes'
import { ModalParadaAvulsa } from '@/rotas/ModalParadaAvulsa'
import { BotaoRotaGoogleMaps, BotoesParada } from '@/rotas/BotoesNavegacao'
import type { PontoDoMiniMapa } from '@/rotas/MiniMapaEntregas'
import { CartaoParadaDoDia } from '@/rotas/ParadaAvulsaDoDia'
import {
  CHAVES_PARADA_AVULSA,
  lugarDaAvulsa,
  ordemDoDiaParaOBanco,
  pendenteNoDia,
  rotaDoDia,
} from '@/rotas/paradasAvulsas'
import { SeloEntregueEmParte } from '@/rotas/SeloEntregueEmParte'
import { SeloEstado } from '@/rotas/SeloEstado'
import { BolinhasDoPedido } from '@/setores/BolinhasDoPedido'
import {
  fraseEntregaIncompleta,
  pedeConfirmacaoDeEntrega,
  prontoParaEntregar,
} from '@/rotas/estadoPedido'
import { useAoVivo } from '@/lib/aoVivo'
import { Pode } from '@/permissoes/Pode'

const MiniMapa = lazy(() => import('@/rotas/MiniMapaEntregas'))
// SESSAO-41 (D-196): a lista que se arrasta só baixa quando a janela do "momento" abre
const ModalMomentoParada = lazy(() => import('@/rotas/ModalMomentoParada'))

function horaCurta(iso: string | null): string {
  return iso
    ? new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
    : ''
}

function dataLonga(iso: string): string {
  return new Date(`${iso}T12:00:00`).toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
  })
}

/**
 * Entregas do dia (SESSAO-30 · D-115): a tela do entregador — celular primeiro,
 * botões grandes (D-06). Uma requisição traz tudo (Lei §2): o caminhão do dia
 * dele, as paradas na ordem salva da rota, cada uma com cliente, nº do
 * pedido, VOLUMES, endereço, observação, o detalhe de quem programou e os
 * móveis. Por pedido: Comentário · Entregue (com comprovante e observação,
 * opcionais) · Não entregue · Anexar comprovante · (↩️ SESSAO-31, D-129: o
 * "Pedido devolvido" saiu — é da logística) ·
 * WhatsApp · Mapa. A logística e o admin também abrem (escolhendo o caminhão).
 *
 * ↪️ D-121 (09/10, pedido do dono): para a logística, é uma ABA de ROTAS →
 * Entregas (`embutida` — a aba já diz o nome, sem título próprio); a rota
 * própria ficou só para o entregador.
 *
 * ↪️ SESSAO-41 (D-196, pedido do dono): a PARADA AVULSA — o entregador (na
 * rota de hoje) ou a logística põe uma parada a qualquer momento; ela aparece
 * MISTURADA às entregas pela ordem da rota (no mapa e no Google Maps também),
 * com "Feita" / "Não feita". Depois de pôr, a pessoa escolhe o momento dela
 * arrastando — só a parada que ela pôs se mexe; o resto é da logística.
 */
export function EntregasDoDia({ embutida = false }: { embutida?: boolean }) {
  // SESSAO-31 (D-128): a rota escolhida (caminhão + nº da rota no dia).
  const [escolha, setEscolha] = useState<{ caminhaoId: number; rota: number } | null>(null)
  // A logística pode olhar outro dia (o entregador vê sempre o de hoje).
  const [dia, setDia] = useState<string | null>(null)
  const [verMapa, setVerMapa] = useState(true)
  const [comMotivo, setComMotivo] = useState<{
    tipo: Exclude<TipoMotivo, 'pausa' | 'devolucao' | 'saida'>
    entrega: EntregaDoDia
  } | null>(null)
  const [comentando, setComentando] = useState<EntregaDoDia | null>(null)
  // SESSAO-41 (D-195): a entrega parcial — o entregador marca o que foi entregue.
  const [parcial, setParcial] = useState<EntregaDoDia | null>(null)
  // SESSAO-41 (D-196): a janela da parada avulsa (a chave do gesto) e a do "momento"
  const [janelaParada, setJanelaParada] = useState<string | null>(null)
  const [momento, setMomento] = useState<{ destaque: number | null; vez: number } | null>(null)
  const notificar = useNotificacao()
  const clienteQuery = useQueryClient()
  // SESSAO-47 (pedido do dono): vários comprovantes de uma vez — a janela é da
  // TELA (e não do card) porque o card sai da lista quando o pedido é entregue e
  // os comprovantes continuam subindo; a cada arquivo que sobe, a contagem relê.
  const comprovantes = useComprovantes(
    () => void clienteQuery.invalidateQueries({ queryKey: ['entregas-do-dia'] }),
  )

  const { data, isPending, isError, error } = useQuery({
    queryKey: ['entregas-do-dia', dia, escolha?.caminhaoId ?? null, escolha?.rota ?? null],
    queryFn: () =>
      entregasDoDia({ data: dia, caminhaoId: escolha?.caminhaoId, rota: escolha?.rota }),
  })
  // A rota mudou (outro entregador marcou, a logística programou) → AO VIVO (Lei §4).
  // SESSAO-100: só a logística (que vê a bolinha do setor) ouve também o sinal próprio dela —
  // o celular do entregador não relê a cada peça que anda no galpão.
  const souLogistica = !!data?.sou_logistica
  useAoVivo('rotas', [['entregas-do-dia']], {
    eventos: ['mudou', 'setores'],
    esperaPorEvento: { setores: 2000 },
    aceitar: (evento) => evento !== 'setores' || souLogistica,
  })

  // SESSAO-39 (D-174): a mesma ordem de "Já programadas" (a salva ou a sugestão).
  // SESSAO-41 (D-196): com as paradas avulsas MISTURADAS pela ordem (numeradas de novo).
  const itens = useMemo(
    () => rotaDoDia(data?.entregas ?? [], data?.paradas_avulsas ?? []),
    [data?.entregas, data?.paradas_avulsas],
  )
  const entregas = useMemo(
    () => itens.flatMap((i) => (i.tipo === 'pedido' ? [i.entrega] : [])),
    [itens],
  )
  // SESSAO-30 (D-120): o entregue sai da rota (lista e mapa) e mora no PCP; o do
  // dia fica recolhido aqui só para o entregador poder desfazer (D-113).
  const entreguesHoje = entregas.filter((e) => e.entregue_em)
  const feitas = entreguesHoje.length
  // SESSAO-47: o que foi entregue NESTE dia de fato, programado para outro dia
  // (a parada dele continua na rota em que estava programada — é lá que se desfaz).
  const deOutroDia = data?.entregues_de_outro_dia ?? []
  // A lista: o que falta entregar e as paradas avulsas (a marcada fica, com "Desfazer").
  const naLista = useMemo(
    () => itens.filter((i) => i.tipo === 'avulsa' || !i.entrega.entregue_em),
    [itens],
  )
  // O que ainda está para fazer (a linha do mapa e o Google Maps).
  const pendentes = useMemo(() => itens.filter(pendenteNoDia), [itens])
  const pontosDoMapa = useMemo(
    (): PontoDoMiniMapa[] =>
      naLista.map((i) =>
        i.tipo === 'pedido'
          ? {
              chave: `p${i.entrega.card_id}`,
              latitude: i.entrega.latitude,
              longitude: i.entrega.longitude,
              posicao: i.posicao,
              apagada: false,
              avulsa: false,
            }
          : {
              chave: `a${i.parada.id}`,
              latitude: i.parada.latitude,
              longitude: i.parada.longitude,
              posicao: i.posicao,
              apagada: i.parada.situacao !== 'pendente',
              avulsa: true,
            },
      ),
    [naLista],
  )
  const lugaresPendentes = useMemo(
    () => pendentes.map((i) => (i.tipo === 'pedido' ? i.entrega : lugarDaAvulsa(i.parada))),
    [pendentes],
  )
  const posicoesPendentes = useMemo(() => pendentes.map((i) => i.posicao), [pendentes])
  const [verEntregues, setVerEntregues] = useState(false)
  const caminhao = data?.caminhoes.find((c) => c.id === data.caminhao_id && c.rota === data.rota)
  // O nome da rota só aparece quando o mesmo caminhão tem mais de uma no dia.
  const rotasDoCaminhao = (id: number) => data?.caminhoes.filter((c) => c.id === id).length ?? 0
  const nomeDaEscolha = (c: { id: number; nome: string; rota: number }) =>
    rotasDoCaminhao(c.id) > 1 || c.rota > 1 ? `${c.nome} · Rota ${c.rota}` : c.nome
  // SESSAO-41 (D-196): pôr parada exige uma rota escolhida (o banco confere quem pode).
  const rotaAtual =
    data && data.caminhao_id !== null && data.rota !== null
      ? { data: data.data, caminhaoId: data.caminhao_id, rota: data.rota }
      : null

  const porParada = useMutation({
    mutationFn: async (v: {
      dados: DadosParadaAvulsa
      chave: string
      alvo: { data: string; caminhaoId: number; rota: number }
    }) => {
      // ↪️ SESSAO-56 (ajustes — provisória: a regra do dono para quem entra
      // numa rota): o banco põe a parada no lugar mais perto do caminho (sem
      // pino, no fim), sem mexer na ordem dos pedidos; depois a pessoa arrasta
      // para o momento certo, se quiser.
      return salvarParadaAvulsa({ ...v.dados, ...v.alvo, chave: v.chave })
    },
    onSuccess: async (r) => {
      notificar({
        titulo: r.repetido ? 'A parada já estava na rota' : 'Parada avulsa na rota',
        descricao: 'Agora arraste para o momento em que o caminhão vai parar nela.',
        tom: 'perfeito',
      })
      setJanelaParada(null)
      await Promise.all(
        CHAVES_PARADA_AVULSA.map((queryKey) => clienteQuery.invalidateQueries({ queryKey })),
      )
      setMomento({ destaque: r.id, vez: Date.now() })
    },
    onError: (erro) =>
      notificar({
        titulo: 'Não deu para pôr a parada',
        descricao: erro instanceof Error ? erro.message : undefined,
        tom: 'danificado',
      }),
  })

  return (
    <div className={cn('flex w-full max-w-3xl flex-col gap-4', !embutida && 'mx-auto')}>
      <div className="flex flex-col gap-1">
        {/* ↩️ Ajuste de 06/11 (cabeçalhos compactos): o título do entregador no
            cabeçalho padrão (com a setinha de voltar). O dia e o "N de M
            entregues" ficam à vista — é o andamento do dia, não explicação. */}
        {!embutida && <CabecalhoDaTela titulo="Entregas do dia" icone={<Truck />} />}
        {data && (
          <p className="text-sm text-texto-suave first-letter:uppercase">
            {dataLonga(data.data)}
            {entregas.length > 0 &&
              ` · ${feitas} de ${entregas.length} entregue${entregas.length === 1 ? '' : 's'}`}
          </p>
        )}
      </div>

      {data?.sou_logistica && (
        <div className="w-48">
          <Campo
            rotulo="Ver outro dia"
            type="date"
            value={dia ?? data.data}
            onChange={(e) => {
              setDia(e.target.value || null)
              setEscolha(null)
            }}
          />
        </div>
      )}

      {isPending && <p className="text-sm text-texto-fraco">Carregando as entregas…</p>}
      {isError && (
        <p className="rounded-dm border border-danificado-borda bg-danificado-fundo p-3 text-sm text-danificado-texto">
          {error instanceof Error ? error.message : 'Não deu para carregar as entregas.'}
        </p>
      )}

      {data && data.caminhoes.length === 0 && (
        <p className="rounded-dm-lg border border-borda bg-superficie p-4 text-texto-suave">
          {data.sou_logistica
            ? `Nenhum caminhão programado ${dia ? 'neste dia' : 'para hoje'}.`
            : 'Nenhum caminhão liberado para você hoje. Quem programa a rota escolhe quem leva cada caminhão.'}
        </p>
      )}

      {data && data.caminhoes.length > 1 && (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Rota">
          {data.caminhoes.map((c) => {
            const ativa = c.id === data.caminhao_id && c.rota === data.rota
            return (
              <button
                key={`${c.id}-${c.rota}`}
                type="button"
                aria-pressed={ativa}
                onClick={() => setEscolha({ caminhaoId: c.id, rota: c.rota })}
                className={cn(
                  'min-h-12 rounded-dm border px-4 text-sm font-medium',
                  ativa
                    ? 'border-acao-ativa bg-acao/15 text-texto'
                    : 'border-borda bg-superficie text-texto-suave',
                )}
              >
                {nomeDaEscolha(c)} · {c.entregas}
              </button>
            )
          })}
        </div>
      )}

      {caminhao && (
        <p className="text-sm text-texto">
          <span className="font-medium">{nomeDaEscolha(caminhao)}</span>
          {caminhao.placa && <span className="text-texto-suave"> · {caminhao.placa}</span>}
          {caminhao.equipe.length > 0 && (
            <span className="text-texto-suave"> · {caminhao.equipe.join(', ')}</span>
          )}
        </p>
      )}

      {naLista.length > 0 && (
        <section aria-label="Mapa da rota" className="flex flex-col gap-2">
          <Botao
            variante="fantasma"
            tamanho="sm"
            className="self-start"
            icone={verMapa ? <ChevronUp /> : <ChevronDown />}
            onClick={() => setVerMapa((v) => !v)}
          >
            {verMapa ? 'Esconder o mapa' : 'Ver o mapa'}
          </Botao>
          {verMapa && (
            <div className="h-56 overflow-hidden rounded-dm-lg border border-borda sm:h-72">
              <Suspense
                fallback={<p className="p-3 text-sm text-texto-fraco">Carregando o mapa…</p>}
              >
                <MiniMapa pontos={pontosDoMapa} />
              </Suspense>
            </div>
          )}
        </section>
      )}

      {(pendentes.length > 0 || rotaAtual) && (
        // SESSAO-39 (D-174): o que falta da rota, na ordem, de onde o aparelho está.
        // SESSAO-41 (D-196): com as paradas avulsas pendentes; + pôr parada avulsa.
        <div className="flex flex-wrap gap-2">
          {pendentes.length > 0 && (
            <BotaoRotaGoogleMaps
              paradas={lugaresPendentes}
              origem="aqui"
              posicoes={posicoesPendentes}
              tamanho="lg"
            />
          )}
          {rotaAtual && (
            // SESSAO-76c (A-082): estar na equipe da rota não basta — pôr parada é da permissão
            <Pode permissao={['rotas.parada.salvar', 'rotas.rota.montar']}>
              <Botao
                tamanho="lg"
                variante="secundaria"
                icone={<MapPinPlus />}
                onClick={() => setJanelaParada(chaveDoGesto())}
              >
                Adicionar parada avulsa
              </Botao>
            </Pode>
          )}
        </div>
      )}

      {data && entregas.length > 0 && pendentes.length === 0 && (
        <p className="rounded-dm-lg border border-perfeito-borda bg-perfeito-fundo p-4 text-perfeito-texto">
          Todas as entregas do dia foram feitas.
        </p>
      )}

      <ol className="flex flex-col gap-3">
        {naLista.map((item) => {
          if (item.tipo === 'avulsa')
            return (
              <CartaoParadaDoDia
                key={`avulsa-${item.parada.id}`}
                parada={item.parada}
                posicao={item.posicao}
                souLogistica={data?.sou_logistica ?? false}
                aoMudarMomento={() => setMomento({ destaque: item.parada.id, vez: Date.now() })}
                // SESSAO-56 (B2): tirar a parada não muda o lugar de mais ninguém
                ordemSemEla={ordemDoDiaParaOBanco(itens).filter(
                  (r) => !(r.t === 'a' && r.id === item.parada.id),
                )}
              />
            )
          const entrega = item.entrega
          return (
            <CartaoEntrega
              key={entrega.card_id}
              entrega={entrega}
              aoNaoEntregue={() => setComMotivo({ tipo: 'nao_entregue', entrega })}
              aoParcial={() => setParcial(entrega)}
              aoDesfazer={() => setComMotivo({ tipo: 'desfazer_entrega', entrega })}
              aoComentar={() => setComentando(entrega)}
              aoAnexar={() => comprovantes.abrir(entrega)}
              aoEntregarComComprovantes={(arquivos) =>
                comprovantes.abrir(entrega, { arquivos, depoisDaEntrega: true })
              }
            />
          )
        })}
      </ol>

      {(entreguesHoje.length > 0 || deOutroDia.length > 0) && (
        <section aria-label="Entregues" className="flex flex-col gap-2">
          <Botao
            variante="fantasma"
            tamanho="sm"
            className="self-start"
            icone={verEntregues ? <ChevronUp /> : <ChevronDown />}
            aria-expanded={verEntregues}
            onClick={() => setVerEntregues((v) => !v)}
          >
            Entregues {dia ? 'neste dia' : 'hoje'} ({entreguesHoje.length + deOutroDia.length})
          </Botao>
          {verEntregues && (
            <ul className="flex flex-col divide-y divide-borda rounded-dm-lg border border-borda bg-superficie px-3">
              {entreguesHoje.map((e) => {
                // SESSAO-47: a parada da rota de hoje pode ter sido entregue em outro
                // dia de fato ("entregue ontem") — a linha diz o dia, não uma hora
                const diaReal = e.entregue_no_dia ?? diaNaFabrica(e.entregue_em)
                const emOutroDia = diaReal !== null && data !== undefined && diaReal !== data.data
                return (
                  <li key={e.card_id} className="flex flex-wrap items-center gap-2 py-2 text-sm">
                    <CheckCircle2 aria-hidden className="size-4 shrink-0 text-perfeito-forte" />
                    <span className="min-w-0 flex-1 text-texto">
                      Pedido {e.numero} · {e.cliente_nome || 'Sem cliente'}
                      <span className="text-texto-suave">
                        {' '}
                        ·{' '}
                        {emOutroDia ? `entregue em ${diaCurto(diaReal)}` : horaCurta(e.entregue_em)}
                        {e.entregue_por ? ` · ${e.entregue_por}` : ''}
                      </span>
                    </span>
                    {/* SESSAO-53: o selo de todas as telas ("Entregue em parte (N de M)");
                        o "em parte" de antes fica para o banco que ainda não manda a conta */}
                    {e.entregue_em_parte ? (
                      <SeloEntregueEmParte parcial={e.entregue_em_parte} className="shrink-0" />
                    ) : (
                      e.entrega_parcial && (
                        <span className="shrink-0 rounded-full bg-atencao-fundo px-2 py-0.5 text-xs font-medium text-atencao-texto">
                          em parte
                        </span>
                      )
                    )}
                    {/* SESSAO-41 (D-195): a parcial não se desfaz (as que voltaram já estão com a logística).
                        SESSAO-47: "do dia" = registrada hoje (quem marcou hoje "entregue ontem" desfaz hoje). */}
                    {e.entregue_por_gente &&
                    !e.entrega_parcial &&
                    registradaHoje(e.entrega_registrada_em, e.entregue_em) ? (
                      <Pode permissao="rotas.entrega.desfazer">
                        <Botao
                          variante="secundaria"
                          tamanho="sm"
                          icone={<Undo2 />}
                          onClick={() => setComMotivo({ tipo: 'desfazer_entrega', entrega: e })}
                        >
                          Desfazer
                        </Botao>
                      </Pode>
                    ) : (
                      // SESSAO-44 (D-213): explica em vez de esconder o desfazer. ↪️ SESSAO-53: a frase
                      // longa quebra a linha (com shrink-0 ela vazava a tela do celular — rolagem lateral)
                      <span className="min-w-0 text-xs text-texto-suave">{porQueNaoDesfaz(e)}</span>
                    )}
                  </li>
                )
              })}
              {/* SESSAO-47: entregues neste dia de fato, mas da rota de outro dia */}
              {deOutroDia.map((e) => (
                <li
                  key={`outro-dia-${e.card_id}`}
                  className="flex flex-wrap items-center gap-2 py-2 text-sm"
                >
                  <CheckCircle2 aria-hidden className="size-4 shrink-0 text-perfeito-forte" />
                  <span className="min-w-0 flex-1 text-texto">
                    Pedido {e.numero} · {e.cliente_nome || 'Sem cliente'}
                    <span className="text-texto-suave">
                      {e.entregue_por ? ` · ${e.entregue_por}` : ''} · programado para{' '}
                      {diaCurto(e.programado_para)}
                      {e.caminhao_nome ? ` (${e.caminhao_nome})` : ''}
                    </span>
                  </span>
                  {e.entrega_parcial && (
                    <span className="shrink-0 rounded-full bg-atencao-fundo px-2 py-0.5 text-xs font-medium text-atencao-texto">
                      em parte
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <ModalMotivoEntrega
        key={comMotivo ? `${comMotivo.tipo}-${comMotivo.entrega.card_id}` : 'motivo-fechado'}
        tipo={comMotivo?.tipo ?? 'nao_entregue'}
        pedido={comMotivo?.entrega ?? null}
        podeProgramar={data?.sou_logistica ?? false}
        aoFechar={() => setComMotivo(null)}
      />
      <ModalEntregaParcial
        key={parcial ? `parcial-${parcial.card_id}` : 'parcial-fechado'}
        pedido={parcial}
        aoFechar={() => setParcial(null)}
      />
      <ModalComentario
        key={comentando ? `comentario-${comentando.card_id}` : 'comentario-fechado'}
        entrega={comentando}
        aoFechar={() => setComentando(null)}
      />
      <ModalComprovantes envio={comprovantes} />
      <ModalParadaAvulsa
        key={janelaParada ?? 'parada-fechada'}
        aberto={janelaParada !== null && rotaAtual !== null}
        titulo={caminhao ? `Parada avulsa — ${nomeDaEscolha(caminhao)}` : undefined}
        descricao="Buscar material, levar uma peça, passar num endereço. Depois de salvar, você escolhe o momento dela na rota."
        carregando={porParada.isPending}
        aoFechar={() => setJanelaParada(null)}
        aoSalvar={(dados) => {
          if (janelaParada && rotaAtual)
            porParada.mutate({
              dados,
              chave: janelaParada,
              alvo: rotaAtual,
            })
        }}
      />
      {rotaAtual && momento && (
        <Suspense fallback={null}>
          <ModalMomentoParada
            key={`momento-${momento.vez}`}
            aberto
            itens={itens}
            destaque={momento.destaque}
            data={rotaAtual.data}
            caminhaoId={rotaAtual.caminhaoId}
            rota={rotaAtual.rota}
            aoFechar={() => setMomento(null)}
          />
        </Suspense>
      )}
    </div>
  )
}

/** O card de uma parada: os dados que o entregador precisa + os botões (D-115). */
function CartaoEntrega({
  entrega,
  aoNaoEntregue,
  aoParcial,
  aoDesfazer,
  aoComentar,
  aoAnexar,
  aoEntregarComComprovantes,
}: {
  entrega: EntregaDoDia
  aoNaoEntregue: () => void
  /** SESSAO-41 (D-195): marcar o que foi entregue (o resto volta para a fábrica). */
  aoParcial: () => void
  aoDesfazer: () => void
  aoComentar: () => void
  aoAnexar: () => void
  /** SESSAO-47: a entrega foi registrada — os comprovantes escolhidos no painel sobem em seguida. */
  aoEntregarComComprovantes: (arquivos: ComprovanteEscolhido[]) => void
}) {
  const [entregando, setEntregando] = useState(false)
  const [verItens, setVerItens] = useState(false)
  const whatsapp = linkWhatsApp(entrega.telefone)
  const entregue = entrega.entregue_em !== null
  // SESSAO-38 (D-156): a rota aceita pedido ainda em produção — o card avisa; o
  // "Entregue" ↩️ (ajuste) não trava: pede a confirmação no painel da entrega.
  const pronto = prontoParaEntregar(entrega.estado)

  return (
    <li
      className={cn(
        'flex flex-col gap-3 rounded-dm-lg border bg-superficie p-4',
        entregue ? 'border-perfeito-borda' : 'border-borda',
      )}
    >
      {/* "Entregue" abre o painel EM CIMA, dentro do card (pedido do dono). */}
      {entregando && !entregue && (
        <PainelEntregue
          entrega={entrega}
          aoFechar={() => setEntregando(false)}
          aoEntregarComComprovantes={aoEntregarComComprovantes}
        />
      )}

      <div className="flex items-start gap-3">
        <span
          aria-label={`Parada ${entrega.posicao}`}
          className={cn(
            'flex size-9 shrink-0 items-center justify-center rounded-full text-base font-bold tabular-nums',
            entregue ? 'bg-superficie-sutil text-texto-suave' : 'bg-acao text-acao-texto',
          )}
        >
          {entrega.posicao}
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <p className="text-lg font-semibold text-texto">
            {entrega.cliente_nome || 'Sem cliente'}
          </p>
          <p className="flex flex-wrap items-center gap-x-1 text-sm text-texto-suave tabular-nums">
            <span>Pedido {entrega.numero}</span>
            {/* SESSAO-100: só para quem vê como logística (a porta só manda para ela) */}
            <BolinhasDoPedido setores={entrega.setores} />
            <span aria-hidden>·</span>{' '}
            <span className="font-medium text-texto">
              {entrega.volumes} volume{entrega.volumes === 1 ? '' : 's'}
            </span>
            {entrega.volumes !== entrega.unidades &&
              ` (${entrega.unidades} móve${entrega.unidades === 1 ? 'l' : 'is'})`}
          </p>
          {!entregue && !pronto && (
            <SeloEstado
              estado={entrega.estado}
              prontas={entrega.prontas}
              total={entrega.a_entregar ?? entrega.unidades}
              className="self-start"
            />
          )}
          {/* SESSAO-53: o pedido já teve uma parte entregue (a parada de agora leva o resto)
              ou a entrega desta parada foi em parte — o mesmo selo do PCP e da ficha */}
          <SeloEntregueEmParte parcial={entrega.entregue_em_parte} className="self-start" />
        </div>
        {entregue && (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-perfeito-fundo px-2.5 py-1 text-sm font-medium text-perfeito-texto">
            <CheckCircle2 aria-hidden className="size-4" />
            {horaCurta(entrega.entregue_em)}
          </span>
        )}
      </div>

      <div className="flex flex-col gap-1 text-sm">
        <p className="text-texto">{enderecoLegivel(entrega)}</p>
        {entrega.complemento && (
          <p className="text-texto-suave">Complemento: {entrega.complemento}</p>
        )}
        {entrega.detalhe && (
          <p className="rounded-dm border border-atencao-borda bg-atencao-fundo px-2 py-1 text-atencao-texto">
            {entrega.detalhe}
          </p>
        )}
        {entrega.obs && <p className="text-texto-suave">OBS: {entrega.obs}</p>}
      </div>

      <div>
        <button
          type="button"
          className="flex min-h-10 items-center gap-1 text-sm font-medium text-texto-suave"
          aria-expanded={verItens}
          onClick={() => setVerItens((v) => !v)}
        >
          {verItens ? (
            <ChevronUp aria-hidden className="size-4" />
          ) : (
            <ChevronDown aria-hidden className="size-4" />
          )}
          Produtos ({entrega.itens.length})
        </button>
        {verItens && (
          <ul className="mt-1 flex flex-col gap-1 text-sm">
            {entrega.itens.map((item, i) => (
              <li key={i} className="flex justify-between gap-3">
                <span className="text-texto">
                  {item.quantidade}× {item.descricao}
                </span>
                {item.volumes !== item.quantidade && (
                  <span className="shrink-0 text-texto-suave tabular-nums">
                    {item.volumes} vol.
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>

      {entrega.comentarios.length > 0 && (
        <div className="flex flex-col gap-1 rounded-dm bg-superficie-sutil p-2 text-sm">
          {entrega.comentarios.slice(0, 2).map((c, i) => (
            <p key={i} className="text-texto">
              <span className="font-medium">{c.por ?? 'Alguém'}:</span> {c.texto}
            </p>
          ))}
        </div>
      )}

      {entregue && (
        <p className="text-sm text-texto-suave">
          {entrega.entrega_parcial ? 'Entregue EM PARTE' : 'Entregue'} por{' '}
          {entrega.entregue_por ?? 'Sistema (Tiny)'} às {horaCurta(entrega.entregue_em)}
          {entrega.comprovantes > 0 &&
            ` · ${entrega.comprovantes} comprovante${entrega.comprovantes === 1 ? '' : 's'}`}
        </p>
      )}

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {whatsapp && (
          <a href={whatsapp} target="_blank" rel="noreferrer" className="contents">
            <Botao variante="secundaria" icone={<MessageCircle />} className="w-full">
              WhatsApp
            </Botao>
          </a>
        )}
        {/* SESSAO-39 (D-174): no lugar do "Mapa", já navegando até esta entrega. */}
        <BotoesParada parada={entrega} />
        <Pode permissao="producao.card.comentar">
          <Botao
            variante="secundaria"
            icone={<MessageSquarePlus />}
            className="w-full"
            onClick={aoComentar}
          >
            Comentário
          </Botao>
        </Pode>
        <Pode permissao="producao.anexo.enviar">
          <Botao variante="secundaria" icone={<Paperclip />} className="w-full" onClick={aoAnexar}>
            Comprovante
          </Botao>
        </Pode>
      </div>

      {!entregue ? (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <Pode permissao={['rotas.entrega.confirmar', 'rotas.entrega.confirmar_minhas']}>
            <Botao
              tamanho="lg"
              icone={<CheckCircle2 />}
              onClick={() => setEntregando(true)}
              disabled={entregando}
            >
              Entregue
            </Botao>
          </Pode>
          <Pode permissao="rotas.entrega.nao_realizada">
            <Botao tamanho="lg" variante="secundaria" icone={<RotateCcw />} onClick={aoNaoEntregue}>
              Não entregue
            </Botao>
          </Pode>
          <Pode permissao="rotas.entrega.parcial">
            <Botao
              tamanho="lg"
              variante="secundaria"
              icone={<PackageCheck />}
              className="sm:col-span-2"
              onClick={aoParcial}
            >
              Entrega parcial
            </Botao>
          </Pode>
        </div>
      ) : entrega.entregue_por_gente &&
        !entrega.entrega_parcial &&
        registradaHoje(entrega.entrega_registrada_em, entrega.entregue_em) ? (
        <Pode permissao="rotas.entrega.desfazer">
          <Botao variante="fantasma" icone={<Undo2 />} className="self-start" onClick={aoDesfazer}>
            Desfazer a entrega
          </Botao>
        </Pode>
      ) : (
        entrega.entregue_em && (
          <p className="text-xs text-texto-suave">{porQueNaoDesfaz(entrega)}</p>
        )
      )}
    </li>
  )
}

/**
 * SESSAO-44 (D-213): por que a entrega não se desfaz aqui — a parcial vai pela
 * decisão da logística; a do Tiny e a de outro dia, só o administrador reabre
 * (na ficha do pedido). ↪️ SESSAO-47: "outro dia" = REGISTRADA em outro dia.
 */
function porQueNaoDesfaz(e: Pick<EntregaDoDia, 'entregue_por_gente' | 'entrega_parcial'>): string {
  if (e.entrega_parcial)
    return 'Entrega parcial: as peças que voltaram seguem pela decisão da logística.'
  if (!e.entregue_por_gente) return 'Veio do Tiny: só um administrador reabre, na ficha do pedido.'
  return 'Foi registrada em outro dia: só um administrador reabre, na ficha do pedido.'
}

/**
 * O painel do "Entregue" (D-115): comprovante de pagamento (foto, PDF, Word —
 * opcional) e observação (opcional). A entrega é registrada primeiro (é o
 * fato que importa); o comprovante sobe em seguida, direto ao armário.
 * ↪️ SESSAO-47 (pedido do dono): os três botões — "Confirmar entrega" (hoje),
 * "Ainda não" e "Marcar como entregue no dia..." (o dia em que foi de fato) —
 * e VÁRIOS comprovantes de uma vez: a pessoa escolhe aqui; registrada a
 * entrega, a janela dos comprovantes (da tela) sobe um por um e diz qual
 * falhou. A entrega nunca depende do comprovante.
 */
function PainelEntregue({
  entrega,
  aoFechar,
  aoEntregarComComprovantes,
}: {
  entrega: EntregaDoDia
  aoFechar: () => void
  aoEntregarComComprovantes: (arquivos: ComprovanteEscolhido[]) => void
}) {
  const notificar = useNotificacao()
  const clienteQuery = useQueryClient()
  const [arquivos, setArquivos] = useState<ComprovanteEscolhido[]>([])
  const [observacao, setObservacao] = useState('')
  // ↩️ SESSAO-38 (ajuste): o pedido que ainda aparece em produção pede a
  // confirmação explícita; se a tela estava velha, o banco pede e ela aparece.
  const [incompleto, setIncompleto] = useState(!prontoParaEntregar(entrega.estado))

  const confirmar = useMutation({
    // `dia` = o dia em que foi entregue de fato (nulo = hoje)
    mutationFn: (dia: string | null) =>
      registrarEntrega({
        cardId: entrega.card_id,
        observacao,
        confirmarIncompleto: incompleto,
        dia,
      }),
    onSuccess: async (_nada, dia) => {
      notificar({
        titulo: `Pedido ${entrega.numero} entregue`,
        descricao:
          [
            dia ? `Marcado como entregue em ${diaPorExtenso(dia)}.` : null,
            arquivos.length > 0 ? `Enviando ${contarComprovantes(arquivos.length)}…` : null,
          ]
            .filter(Boolean)
            .join(' ') || undefined,
        tom: 'perfeito',
      })
      aoFechar()
      // a entrega já vale; os comprovantes sobem agora, cada um por si
      if (arquivos.length > 0) aoEntregarComComprovantes(arquivos)
      await clienteQuery.invalidateQueries({ queryKey: ['entregas-do-dia'] })
    },
    onError: (erro) => {
      if (pedeConfirmacaoDeEntrega(erro)) {
        setIncompleto(true)
        return
      }
      notificar({
        titulo: 'Não deu para registrar a entrega',
        descricao: erro instanceof Error ? erro.message : undefined,
        tom: 'danificado',
      })
    },
  })

  return (
    // sem <form>: com três botões, o Enter no campo da observação não pode confirmar sozinho
    <div className="flex flex-col gap-3 rounded-dm border border-acao-ativa bg-acao/10 p-3">
      <p className="text-sm font-medium text-texto">
        Confirmar a entrega do pedido {entrega.numero}
      </p>
      <ConfirmarEntrega
        numero={entrega.numero}
        tamanho="lg"
        aviso={
          incompleto
            ? fraseEntregaIncompleta(entrega.prontas ?? 0, entrega.a_entregar ?? entrega.unidades)
            : null
        }
        chegouEm={entrega.chegou_em}
        carregando={confirmar.isPending}
        aoConfirmar={(dia) => confirmar.mutate(dia)}
        aoCancelar={aoFechar}
      >
        <EscolhaDeComprovantes
          itens={arquivos}
          aoMudar={setArquivos}
          desabilitado={confirmar.isPending}
          rotulo="Anexar comprovantes (opcional)"
        />
        <Campo
          rotulo="Observação (opcional)"
          placeholder="Ex.: recebido pela vizinha"
          value={observacao}
          onChange={(e) => setObservacao(e.target.value)}
        />
      </ConfirmarEntrega>
    </div>
  )
}

function ModalComentario({
  entrega,
  aoFechar,
}: {
  entrega: EntregaDoDia | null
  aoFechar: () => void
}) {
  const notificar = useNotificacao()
  const clienteQuery = useQueryClient()
  const [texto, setTexto] = useState('')
  const salvar = useMutation({
    mutationFn: () => comentarNoCard(entrega!.card_id, texto),
    onSuccess: async () => {
      notificar({ titulo: 'Comentário salvo', tom: 'perfeito' })
      aoFechar()
      await clienteQuery.invalidateQueries({ queryKey: ['entregas-do-dia'] })
    },
    onError: (erro) =>
      notificar({
        titulo: 'Não deu para comentar',
        descricao: erro instanceof Error ? erro.message : undefined,
        tom: 'danificado',
      }),
  })
  return (
    <Modal
      aberto={entrega !== null}
      aoFechar={(v) => !v && aoFechar()}
      titulo={`Comentário — pedido ${entrega?.numero ?? ''}`}
      descricao={entrega?.cliente_nome}
    >
      <form
        className="flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault()
          if (texto.trim()) salvar.mutate()
        }}
      >
        <label className="flex flex-col gap-1 text-sm font-medium text-texto">
          O que aconteceu
          <textarea
            className="min-h-28 rounded-dm border border-borda bg-superficie p-2 text-base text-texto"
            maxLength={1000}
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            autoFocus
          />
        </label>
        <div className="flex flex-wrap gap-2">
          <Botao type="submit" disabled={!texto.trim()} carregando={salvar.isPending}>
            Salvar comentário
          </Botao>
          <Botao type="button" variante="secundaria" onClick={aoFechar}>
            Cancelar
          </Botao>
        </div>
      </form>
    </Modal>
  )
}

// ↪️ SESSAO-47: o "Comprovante" fora da entrega (D-115 — anexar a qualquer hora)
// deixou de ser uma janela de um arquivo só: é a `ModalComprovantes` da tela
// (vários de uma vez, o estado de cada um à vista, tentar de novo só o que falhou).
