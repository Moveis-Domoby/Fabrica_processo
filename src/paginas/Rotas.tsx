import { Suspense, lazy, useState } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  CalendarDays,
  CheckCircle2,
  MapPin,
  MessageCircle,
  PackageCheck,
  PackageX,
  RotateCcw,
  Search,
  Truck,
} from 'lucide-react'
import { Abas, Botao, Campo, useNotificacao } from '@/componentes/ui'
import type { Aba } from '@/componentes/ui'
import { CabecalhoDaTela } from '@/componentes/CabecalhoDaTela'
import { cn } from '@/lib/cn'
import { useAoVivo } from '@/lib/aoVivo'
import { useAcesso } from '@/logistica/acesso'
import { urlFotoCaminhao } from '@/admin/caminhoes'
import {
  enderecoLegivel,
  linkMapa,
  linkWhatsApp,
  listarEntregas,
  registrarEntrega,
} from '@/rotas/api'
import type { Entrega, TipoMotivo } from '@/rotas/api'
import { ModalDevolvido, ModalMotivoEntrega } from '@/rotas/ModaisEntrega'
import { ModalEntregaParcial } from '@/rotas/ModalEntregaParcial'
import { ConfirmarEntrega } from '@/rotas/ConfirmarEntrega'
import { diaPorExtenso } from '@/rotas/diaDaEntrega'
import { SeloEstado } from '@/rotas/SeloEstado'
import { BolinhasDoPedido } from '@/setores/BolinhasDoPedido'
import { LegendaDosSetores } from '@/setores/LegendaDosSetores'
import {
  fraseEntregaIncompleta,
  pedeConfirmacaoDeEntrega,
  prontoParaEntregar,
} from '@/rotas/estadoPedido'
import { Pode } from '@/permissoes/Pode'
import { pode } from '@/permissoes/motor'

const POR_PAGINA = 20

// ↪️ D-121 (09/10, pedido do dono): "Entregas do dia" é uma ABA desta tela, não
// um filho de rota (D-36) — na URL (`?aba=do-dia`) para o Voltar e o link
// funcionarem. A tela do dia é pedaço próprio do pacote: só vem se a aba abrir.
const EntregasDoDia = lazy(() =>
  import('@/paginas/EntregasDoDia').then((m) => ({ default: m.EntregasDoDia })),
)

// SESSAO-76c (A-092/A-093): a lista das entregas parciais também aqui — quem cuida
// das rotas não abre o PCP. O mesmo componente do PCP, pedaço próprio, só se a aba abrir.
const AbaEntregasParciais = lazy(() =>
  import('@/kanban/componentes/AbaEntregasParciais').then((m) => ({
    default: m.AbaEntregasParciais,
  })),
)

type AbaEntregas = 'a-entregar' | 'do-dia' | 'parciais'

const ABAS: Aba<AbaEntregas>[] = [
  { valor: 'a-entregar', rotulo: 'A entregar', icone: <Truck /> },
  { valor: 'do-dia', rotulo: 'Entregas do dia', icone: <CalendarDays /> },
]
const ABA_PARCIAIS: Aba<AbaEntregas> = {
  valor: 'parciais',
  rotulo: 'Entregas parciais',
  icone: <PackageCheck />,
}

// ↩️ SESSAO-38 (D-156): "A entregar" = o pedido PROGRAMADO (pronto ou ainda em
// produção — o cartão diz) + o pronto ainda sem programação; o "Lançar para
// ROTAS" deixou de ser passo. ↪️ SESSAO-30 (D-120): só o que FALTA entregar —
// o entregue sai da ROTAS e mora em Pedidos → Todos os pedidos.

function dataLegivel(iso: string | null): string {
  return iso ? new Date(`${iso}T00:00:00`).toLocaleDateString('pt-BR') : '—'
}

/**
 * ROTAS → Entregas (SESSAO-11 / D-33; revista na SESSAO-15 / D-45): as
 * entregas nascem AQUI — nada mais se cria no ClickUp. A entrega é por PEDIDO
 * COMPLETO ("não vamos entregar 10 móveis se ele pediu 30"), e SÓ o pedido
 * lançado pelos Pedidos em aguardo aparece. O card mostra o dia e o caminhão
 * programados (D-39). Quem vê: a logística — admin, PCP (que É a logística)
 * e terminais.
 *
 * SESSAO-30 (D-113): "Entregue" fecha tudo do pedido aqui e, com a chave
 * "Entregue vai ao Tiny" ligada (super admin), o Tiny fica "Entregue" pela
 * fila; "Desfazer" (só a do dia, com motivo) volta os dois lados. "Não
 * entregue" (motivo) devolve o pedido para "Programar"; "Pedido devolvido"
 * leva os móveis ao ESTOQUE sem dono (D-114). O fluxo do ClickUp segue vivo.
 */
export function Rotas() {
  // SESSAO-38: o mesmo gate da logística das outras telas (inclui o nível Logística — D-147).
  const { perfil, tenhoAcesso, semAcesso } = useAcesso('rotas.entregas.ver')
  const notificar = useNotificacao()
  const clienteQuery = useQueryClient()
  const [parametros, setParametros] = useSearchParams()
  const veParciais = pode(perfil, 'rotas.entrega.parcial_ver')
  const abaPedida = parametros.get('aba')
  const aba: AbaEntregas =
    abaPedida === 'do-dia' ? 'do-dia' : abaPedida === 'parciais' && veParciais ? 'parciais' : 'a-entregar'
  // Cada aba só pede o que mostra (regra 17): a lista só com "A entregar" aberta.
  const listaAberta = tenhoAcesso && aba === 'a-entregar'

  const [busca, setBusca] = useState('')
  const [pagina, setPagina] = useState(0)
  const [entregando, setEntregando] = useState<Entrega | null>(null)
  // ↩️ SESSAO-38 (ajuste): o pedido que ainda aparece em produção pede a
  // confirmação explícita (o banco pede de novo se a tela estava velha).
  const [confirmarIncompleto, setConfirmarIncompleto] = useState(false)
  const [comMotivo, setComMotivo] = useState<{
    tipo: Exclude<TipoMotivo, 'pausa' | 'devolucao' | 'saida'>
    entrega: Entrega
  } | null>(null)
  const [devolvendo, setDevolvendo] = useState<Entrega | null>(null)
  // SESSAO-41 (D-195): a entrega parcial — a logística também marca.
  const [parcial, setParcial] = useState<Entrega | null>(null)

  const { data: entregas = [], isPending } = useQuery({
    queryKey: ['rotas', 'pronta', busca, pagina],
    queryFn: () =>
      listarEntregas({
        situacao: 'pronta',
        busca: busca || undefined,
        limite: POR_PAGINA,
        deslocamento: pagina * POR_PAGINA,
      }),
    enabled: listaAberta,
  })
  // SESSAO-30 (Lei §4): entrega/programação mudou → AO VIVO, sem o relógio de 30 s.
  // SESSAO-100: + o sinal próprio da bolinha do setor (a peça andou no galpão), juntado em ~2 s
  useAoVivo('rotas', [['rotas']], { eventos: ['mudou', 'setores'], esperaPorEvento: { setores: 2000 }, ligado: listaAberta })
  const total = Number(entregas[0]?.contagem_total ?? 0)

  const entregarMutacao = useMutation({
    // SESSAO-47: `dia` = o dia em que foi entregue de fato (nulo = hoje)
    mutationFn: (v: { entrega: Entrega; confirmar: boolean; dia: string | null }) =>
      registrarEntrega({
        cardId: v.entrega.card_id,
        confirmarIncompleto: v.confirmar,
        dia: v.dia,
      }),
    onSuccess: async (_dados, v) => {
      notificar({
        titulo: `Pedido ${v.entrega.numero} entregue`,
        descricao: v.dia ? `Marcado como entregue em ${diaPorExtenso(v.dia)}.` : undefined,
        tom: 'perfeito',
      })
      setEntregando(null)
      setConfirmarIncompleto(false)
      await clienteQuery.invalidateQueries({ queryKey: ['rotas'] })
    },
    onError: (excecao) => {
      if (pedeConfirmacaoDeEntrega(excecao)) {
        setConfirmarIncompleto(true)
        return
      }
      notificar({
        titulo: 'Não deu para registrar a entrega',
        descricao: excecao instanceof Error ? excecao.message : undefined,
        tom: 'danificado',
      })
    },
  })

  if (semAcesso) return <Navigate to="/" replace />
  if (!perfil) return null

  return (
    <div className="flex flex-col gap-4">
      {/* ↩️ Ajuste de 06/11 (cabeçalhos compactos): a explicação de cada aba foi
          para o "?"; as abas ficam na linha do título, e a busca (só de "A
          entregar") subiu para a mesma linha, com o rótulo só para o leitor de tela. */}
      <CabecalhoDaTela
        titulo="Entregas"
        icone={<Truck />}
        rotuloAjuda="Como funciona a tela de entregas"
        ajuda={
          aba === 'a-entregar' ? (
            <>
              As entregas da fábrica, por pedido completo: o que já tem rota (pronto ou ainda em
              produção) e o pronto que ainda espera rota. Programe o dia e o caminhão em{' '}
              <Link to="/rotas/programacao" className="font-medium text-texto underline">
                Programação
              </Link>
              . Entregue, o pedido sai daqui e fica no PCP → Todos os pedidos, com tudo dele. Com o
              "Entregue vai ao Tiny" ligado, a entrega registrada aqui vai também para o Tiny.
              <LegendaDosSetores />
            </>
          ) : aba === 'parciais' ? (
            <>
              Os pedidos entregues em parte e o que ficou na fábrica — a mesma lista do PCP.
            </>
          ) : (
            <>
              O caminhão de cada dia, parada por parada na ordem da rota — a mesma tela que o
              entregador abre no celular.
              <LegendaDosSetores />
            </>
          )
        }
      >
        {aba === 'a-entregar' && (
          <div className="mr-auto w-full max-w-md min-w-56 flex-1">
            <Campo
              rotulo="Buscar"
              rotuloOculto
              type="search"
              prefixo={<Search />}
              placeholder="Buscar: nº do pedido ou cliente"
              value={busca}
              onChange={(e) => {
                setBusca(e.target.value)
                setPagina(0)
              }}
            />
          </div>
        )}
        <Abas
          rotulo="Entregas"
          abas={veParciais ? [...ABAS, ABA_PARCIAIS] : ABAS}
          valor={aba}
          aoMudar={(proxima) =>
            setParametros((atual) => {
              const novos = new URLSearchParams(atual)
              if (proxima === 'a-entregar') novos.delete('aba')
              else novos.set('aba', proxima)
              return novos
            })
          }
          idBase="entregas"
        />
      </CabecalhoDaTela>

      <div
        role="tabpanel"
        id="entregas-painel"
        aria-labelledby={`entregas-aba-${aba}`}
        className="flex flex-col gap-4"
      >
        {aba === 'do-dia' ? (
          <Suspense fallback={<p className="text-sm text-texto-fraco">Carregando as entregas…</p>}>
            <EntregasDoDia embutida />
          </Suspense>
        ) : aba === 'parciais' ? (
          <Suspense fallback={<p className="text-sm text-texto-fraco">Carregando…</p>}>
            <AbaEntregasParciais podeRevogar={pode(perfil, 'rotas.entrega.parcial_revogar')} />
          </Suspense>
        ) : (
          <>
            {isPending && <p className="text-sm text-texto-fraco">Carregando…</p>}
            {!isPending && entregas.length === 0 && (
              <p className="rounded-dm border border-borda bg-superficie p-4 text-sm text-texto-suave">
                Nenhuma entrega por aqui{busca ? ' para esta busca' : ' ainda'} — o pedido aparece
                quando ganha rota na Programação ou quando fica pronto.
              </p>
            )}

            <ul className="flex flex-col gap-3">
              {entregas.map((entrega) => {
                const whatsapp = linkWhatsApp(entrega.telefone)
                const mapa = linkMapa(entrega)
                const confirmando = entregando?.card_id === entrega.card_id
                // ainda em produção na fábrica (ou o banco avisou que a tela estava velha)
                const incompleto = !prontoParaEntregar(entrega.estado) || confirmarIncompleto
                return (
                  <li
                    key={entrega.card_id}
                    className={cn(
                      'flex flex-col gap-3 rounded-dm-lg border bg-superficie p-4',
                      entrega.situacao_entrega === 'pronta' ? 'border-acao-ativa' : 'border-borda',
                    )}
                  >
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="text-lg font-semibold text-texto tabular-nums">
                        Pedido {entrega.numero}
                      </span>
                      {/* SESSAO-100: em que setor e etapa estão as peças */}
                      <BolinhasDoPedido setores={entrega.setores} />
                      {entrega.estado ? (
                        <SeloEstado
                          estado={entrega.estado}
                          prontas={entrega.unidades_prontas}
                          total={entrega.total_unidades}
                        />
                      ) : (
                        <span className="rounded-full bg-acao px-2.5 py-0.5 text-sm font-semibold text-acao-texto">
                          pronta para entrega
                        </span>
                      )}
                      <span className="ml-auto text-sm text-texto-suave tabular-nums">
                        previsão {dataLegivel(entrega.data_prevista)}
                      </span>
                    </div>

                    {/* D-39: o dia e o caminhão programados, no card. */}
                    {entrega.programacao_data ? (
                      <p className="flex flex-wrap items-center gap-2 text-sm text-texto">
                        {entrega.caminhao_foto ? (
                          <img
                            src={urlFotoCaminhao(entrega.caminhao_foto) ?? undefined}
                            alt=""
                            className="size-8 rounded-dm object-cover"
                          />
                        ) : (
                          <Truck aria-hidden className="size-5 text-texto-suave" />
                        )}
                        <span className="font-medium tabular-nums">
                          {dataLegivel(entrega.programacao_data)}
                        </span>
                        <span className="text-texto-suave">
                          · {entrega.caminhao_nome}
                          {entrega.caminhao_placa ? ` (${entrega.caminhao_placa})` : ''}
                        </span>
                      </p>
                    ) : (
                      entrega.situacao_entrega === 'pronta' && (
                        <p className="text-sm text-texto-suave">
                          Sem programação —{' '}
                          <Link
                            to="/rotas/programacao"
                            className="font-medium text-texto underline"
                          >
                            programar caminhão
                          </Link>
                        </p>
                      )
                    )}

                    {/* O card de entrega, no formato que o entregador já conhece. */}
                    <div className="flex flex-col gap-1 text-sm">
                      <p className="font-medium text-texto">
                        {entrega.cliente_nome || 'Sem cliente'}
                      </p>
                      <p className="text-texto-suave">{enderecoLegivel(entrega)}</p>
                      {entrega.complemento && (
                        <p className="text-texto-suave">Complemento: {entrega.complemento}</p>
                      )}
                      {entrega.obs && <p className="text-texto-suave">OBS: {entrega.obs}</p>}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {whatsapp && (
                        <a href={whatsapp} target="_blank" rel="noreferrer">
                          <Botao variante="secundaria" tamanho="sm" icone={<MessageCircle />}>
                            WhatsApp
                          </Botao>
                        </a>
                      )}
                      {mapa && (
                        <a href={mapa} target="_blank" rel="noreferrer">
                          <Botao variante="secundaria" tamanho="sm" icone={<MapPin />}>
                            Mapa
                          </Botao>
                        </a>
                      )}
                      {entrega.situacao_entrega === 'pronta' && !confirmando && (
                        <span className="ml-auto flex flex-wrap items-center justify-end gap-2">
                          <Pode permissao="rotas.entrega.nao_realizada">
                            <Botao
                              variante="secundaria"
                              tamanho="sm"
                              icone={<RotateCcw />}
                              onClick={() => setComMotivo({ tipo: 'nao_entregue', entrega })}
                            >
                              Não entregue
                            </Botao>
                          </Pode>
                          <Pode permissao="pedidos.pedido.devolver">
                            <Botao
                              variante="secundaria"
                              tamanho="sm"
                              icone={<PackageX />}
                              onClick={() => setDevolvendo(entrega)}
                            >
                              Pedido devolvido
                            </Botao>
                          </Pode>
                          <Pode permissao="rotas.entrega.parcial">
                            <Botao
                              variante="secundaria"
                              tamanho="sm"
                              icone={<PackageCheck />}
                              onClick={() => setParcial(entrega)}
                            >
                              Entrega parcial
                            </Botao>
                          </Pode>
                          <Pode
                            permissao={[
                              'rotas.entrega.confirmar',
                              'rotas.entrega.confirmar_minhas',
                            ]}
                          >
                            <Botao
                              icone={<CheckCircle2 />}
                              onClick={() => {
                                setConfirmarIncompleto(false)
                                setEntregando(entrega)
                              }}
                            >
                              Entregue
                            </Botao>
                          </Pode>
                        </span>
                      )}
                    </div>

                    {/* SESSAO-47 (pedido do dono): depois do "Entregue", os três botões —
                        confirmar com hoje, ainda não, ou marcar o dia em que foi entregue de
                        fato. Com peças em produção o aviso fica e os dois de confirmar valem
                        como a confirmação explícita. */}
                    {entrega.situacao_entrega === 'pronta' && confirmando && (
                      <ConfirmarEntrega
                        numero={entrega.numero}
                        pergunta="Confirmar a entrega do pedido inteiro?"
                        aviso={
                          incompleto
                            ? fraseEntregaIncompleta(
                                entrega.unidades_prontas ?? 0,
                                entrega.total_unidades,
                              )
                            : null
                        }
                        carregando={entregarMutacao.isPending}
                        aoConfirmar={(dia) =>
                          entregarMutacao.mutate({ entrega, confirmar: incompleto, dia })
                        }
                        aoCancelar={() => {
                          setEntregando(null)
                          setConfirmarIncompleto(false)
                        }}
                      />
                    )}
                  </li>
                )
              })}
            </ul>

            <ModalMotivoEntrega
              key={comMotivo ? `${comMotivo.tipo}-${comMotivo.entrega.card_id}` : 'motivo-fechado'}
              tipo={comMotivo?.tipo ?? 'nao_entregue'}
              pedido={comMotivo?.entrega ?? null}
              podeProgramar={tenhoAcesso}
              aoFechar={() => setComMotivo(null)}
            />
            <ModalDevolvido
              key={devolvendo ? `devolvido-${devolvendo.card_id}` : 'devolvido-fechado'}
              pedido={devolvendo}
              aoFechar={() => setDevolvendo(null)}
            />
            <ModalEntregaParcial
              key={parcial ? `parcial-${parcial.card_id}` : 'parcial-fechado'}
              pedido={parcial}
              aoFechar={() => setParcial(null)}
            />

            {total > POR_PAGINA && (
              <div className="flex items-center justify-end gap-2">
                <Botao
                  variante="secundaria"
                  tamanho="sm"
                  disabled={pagina === 0}
                  onClick={() => setPagina((p) => Math.max(0, p - 1))}
                >
                  Anterior
                </Botao>
                <span className="text-sm text-texto-suave tabular-nums">
                  {pagina * POR_PAGINA + 1}–{pagina * POR_PAGINA + entregas.length} de {total}
                </span>
                <Botao
                  variante="secundaria"
                  tamanho="sm"
                  disabled={(pagina + 1) * POR_PAGINA >= total}
                  onClick={() => setPagina((p) => p + 1)}
                >
                  Próxima
                </Botao>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
