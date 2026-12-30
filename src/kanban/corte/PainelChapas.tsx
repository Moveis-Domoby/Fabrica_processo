import { useEffect, useMemo, useState } from 'react'
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Layers,
  Link2,
  Scissors,
  Undo2,
  Unlink,
} from 'lucide-react'
import { Abas, BadgeEstado, Botao, Campo, Modal, Selecao, useNotificacao } from '@/componentes/ui'
import { ouvirCanal } from '@/chat/canais'
import { cn } from '@/lib/cn'
import { ModalPinOperador } from '@/tablet/ModalPinOperador'
import { usePermissao } from '@/permissoes/usePermissao'
import type { OperadorIdentificado } from '@/autenticacao/api'
import { nomeDoMaterial } from '../../../supabase/functions/_shared/projeto-factory.ts'
import {
  aceitarProjeto,
  conferirPlano,
  desenhoDoProjeto,
  desligarPedido,
  detalheDoProjeto,
  ligarPedido,
  listaDeChapas,
  marcarChapa,
  movelDoCard,
  projetosDeFora,
  type ChapaDoProjeto,
  type DetalheDoProjeto,
  type ProjetoDaLista,
} from './api'
import {
  NOME_DA_MAQUINA,
  ROTULO_SEM_MARCA,
  SELO_ENCERRADO,
  avisoDoPlano,
  medidaDaChapa,
  minutos,
  type Maquina,
  type MotivoEncerrado,
} from './corte'
import { DesenhoDaChapa } from './DesenhoDaChapa'

/**
 * SESSAO-96 · a tela "Chapas" da SECC e da CNC: os projetos com chapa a cortar
 * naquela máquina (os nossos e os da Minimarcenaria, com o selo), o desenho de cada
 * chapa e o botão grande "Chapa cortada". Abre pelo botão do quadro e do tablet.
 *
 * - Lei §2: a lista é 1 requisição (por cursor; "Ver mais" busca a próxima); o
 *   detalhe, 1 no clique; o desenho, 1 arquivo só quando alguém toca numa chapa.
 * - Ao vivo pelo MESMO canal do quadro (o do setor da máquina): outra tela marcou,
 *   esta relê. Nada de relógio.
 * - No tablet, quem marca é a pessoa do PIN (com nome e hora). Marcar não move o
 *   card (D-804 ⏳). Desfazer é um fato novo.
 * - O tempo é sempre PREVISTO (o FACTORY calcula; ninguém mede).
 */
export interface PainelChapasProps {
  maquina: Maquina
  setorId: number
  /** No tablet (a conta do setor), cada marca pede o PIN da pessoa. */
  modoTablet: boolean
  aberto: boolean
  aoFechar: () => void
}

type Gesto =
  | { tipo: 'marcar'; chapa: ChapaDoProjeto; cortada: boolean }
  | { tipo: 'conferir'; projetoId: number }

export function PainelChapas({ maquina, setorId, modoTablet, aberto, aoFechar }: PainelChapasProps) {
  const cliente = useQueryClient()
  const notificar = useNotificacao()
  const nome = NOME_DA_MAQUINA[maquina]
  const [aba, setAba] = useState<'cortar' | 'fora'>('cortar')
  const [cortados, setCortados] = useState(false)
  const [projetoId, setProjetoId] = useState<number | null>(null)
  const [chapaId, setChapaId] = useState<number | null>(null)
  const [gestoComPin, setGestoComPin] = useState<Gesto | null>(null)

  // ---- ao vivo: o canal do setor da máquina (o mesmo do quadro) ------------
  useEffect(() => {
    if (!aberto) return
    let espera: ReturnType<typeof setTimeout> | null = null
    const parar = ouvirCanal(`plt-aviso:setor_${setorId}`, (evento) => {
      if (evento !== 'mudou') return
      if (espera) clearTimeout(espera)
      espera = setTimeout(() => {
        void cliente.invalidateQueries({ queryKey: ['chapas', maquina] })
        void cliente.invalidateQueries({ queryKey: ['chapas-projeto'] })
      }, 150 + Math.random() * 500)
    })
    return () => {
      if (espera) clearTimeout(espera)
      parar()
    }
  }, [aberto, setorId, maquina, cliente])

  const lista = useInfiniteQuery({
    queryKey: ['chapas', maquina, cortados],
    queryFn: ({ pageParam }) => listaDeChapas(maquina, pageParam, cortados),
    initialPageParam: null as { em: string; id: number } | null,
    getNextPageParam: (ultima) => ultima.proximo,
    enabled: aberto,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  })
  const primeira = lista.data?.pages[0]
  const projetos = useMemo(() => lista.data?.pages.flatMap((p) => p.projetos) ?? [], [lista.data])
  // quem liga projeto e pedido: quem libera no PCP, os admins e quem recebe a permissão
  // (D-807 ⏳) — a tela pergunta, e o banco confere de novo em cada porta
  const { podeAlguma } = usePermissao()
  const podeLigar = podeAlguma('producao.chapas.ligar', 'pcp.pedido.liberar') && primeira?.pode_ligar === true

  const detalhe = useQuery({
    queryKey: ['chapas-projeto', projetoId, maquina],
    queryFn: () => detalheDoProjeto(projetoId!, maquina),
    enabled: aberto && projetoId !== null,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  })
  const arquivo = detalhe.data?.versao.arquivo ?? null
  const desenho = useQuery({
    queryKey: ['chapas-desenho', arquivo],
    queryFn: () => desenhoDoProjeto(arquivo!),
    enabled: aberto && chapaId !== null && arquivo !== null,
    staleTime: Infinity,
    gcTime: 30 * 60 * 1000,
    refetchOnWindowFocus: false,
  })

  const reler = () => {
    void cliente.invalidateQueries({ queryKey: ['chapas', maquina] })
    void cliente.invalidateQueries({ queryKey: ['chapas-projeto'] })
  }
  const marcar = useMutation({
    mutationFn: (v: { chapa: ChapaDoProjeto; cortada: boolean; operadorId?: string }) =>
      marcarChapa(v.chapa.id, v.cortada, v.operadorId),
    onSuccess: (r, v) => {
      notificar({
        titulo: v.cortada
          ? r.faltam === 0
            ? 'Todas as chapas cortadas'
            : `Chapa ${v.chapa.numero} cortada`
          : `Chapa ${v.chapa.numero} voltou a faltar`,
        tom: 'perfeito',
      })
      reler()
    },
    onError: (e: Error) => notificar({ titulo: 'Não deu para marcar', descricao: e.message, tom: 'danificado' }),
  })
  const conferir = useMutation({
    mutationFn: (v: { projetoId: number; operadorId?: string }) => conferirPlano(v.projetoId, v.operadorId),
    onSuccess: () => {
      notificar({ titulo: 'Plano conferido', tom: 'perfeito' })
      reler()
    },
    onError: (e: Error) => notificar({ titulo: 'Não deu para conferir', descricao: e.message, tom: 'danificado' }),
  })

  function pedir(g: Gesto) {
    if (modoTablet) {
      setGestoComPin(g)
      return
    }
    executar(g)
  }
  function executar(g: Gesto, operador?: OperadorIdentificado) {
    if (g.tipo === 'marcar') marcar.mutate({ chapa: g.chapa, cortada: g.cortada, operadorId: operador?.usuario_id })
    else conferir.mutate({ projetoId: g.projetoId, operadorId: operador?.usuario_id })
  }

  const chapas = detalhe.data?.chapas ?? []
  const chapa = chapas.find((c) => c.id === chapaId) ?? null
  const desenhoDaChapa = chapa && desenho.data
    ? desenho.data.chapas.find((d) => d.maquina === chapa.maquina && d.ordem === chapa.ordem) ?? null
    : null

  const voltar = () => {
    if (chapaId !== null) setChapaId(null)
    else setProjetoId(null)
  }

  const titulo = chapa
    ? `Chapa ${chapa.numero} · ${detalhe.data?.projeto.codigo ?? ''}`
    : detalhe.data
      ? `${detalhe.data.projeto.nome}`
      : `Chapas da ${nome}`

  return (
    <Modal aberto={aberto} aoFechar={(a) => !a && aoFechar()} titulo={titulo} tamanho="tela">
      <div className="flex min-h-0 flex-1 flex-col">
        {projetoId !== null && (
          <div className="border-b border-borda px-4 py-2">
            <Botao variante="fantasma" icone={<ArrowLeft />} onClick={voltar} className="min-h-toque-galpao">
              {chapaId !== null ? 'Voltar às chapas do projeto' : 'Voltar à lista'}
            </Botao>
          </div>
        )}
        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          {projetoId === null && (
            <ListaDaMaquina
              nome={nome}
              aba={aba}
              aoMudarAba={setAba}
              podeLigar={podeLigar}
              carregando={lista.isLoading}
              erro={lista.error as Error | null}
              projetos={projetos}
              ocupacao={primeira?.ocupacao ?? null}
              temMais={!!lista.hasNextPage}
              carregandoMais={lista.isFetchingNextPage}
              aoVerMais={() => void lista.fetchNextPage()}
              cortados={cortados}
              aoMudarCortados={setCortados}
              aoAbrir={(id) => setProjetoId(id)}
            />
          )}
          {projetoId !== null && chapaId === null && (
            <DetalheDoProjetoNaTela
              carregando={detalhe.isLoading}
              erro={detalhe.error as Error | null}
              dados={detalhe.data}
              maquina={maquina}
              aoAbrirChapa={setChapaId}
              aoConferir={() => pedir({ tipo: 'conferir', projetoId })}
              conferindo={conferir.isPending}
              aoMudou={reler}
            />
          )}
          {chapa && (
            <ChapaNaTela
              chapa={chapa}
              encerrado={detalhe.data?.projeto.encerrado ?? null}
              desenho={desenhoDaChapa}
              pecas={desenho.data?.pecas ?? {}}
              carregandoDesenho={desenho.isLoading}
              erroDesenho={desenho.error as Error | null}
              pendente={marcar.isPending}
              anterior={chapas[chapas.indexOf(chapa) - 1] ?? null}
              proxima={chapas[chapas.indexOf(chapa) + 1] ?? null}
              aoIr={setChapaId}
              aoMarcar={(cortada) => pedir({ tipo: 'marcar', chapa, cortada })}
            />
          )}
        </div>
      </div>
      <ModalPinOperador
        acao={gestoComPin ? (gestoComPin.tipo === 'marcar' ? (gestoComPin.cortada ? 'Chapa cortada' : 'Desfazer a marca') : 'Conferi o que falta') : null}
        setorId={setorId}
        aoFechar={() => setGestoComPin(null)}
        aoIdentificado={(op) => {
          const g = gestoComPin
          setGestoComPin(null)
          if (g) executar(g, op)
        }}
      />
    </Modal>
  )
}

// ---------------------------------------------------------------------------- a lista

function ListaDaMaquina(props: {
  nome: string
  aba: 'cortar' | 'fora'
  aoMudarAba: (a: 'cortar' | 'fora') => void
  podeLigar: boolean
  carregando: boolean
  erro: Error | null
  projetos: ProjetoDaLista[]
  ocupacao: { chapas: number; tempo_s: number; mini_chapas: number; mini_tempo_s: number } | null
  temMais: boolean
  carregandoMais: boolean
  aoVerMais: () => void
  cortados: boolean
  aoMudarCortados: (v: boolean) => void
  aoAbrir: (id: number) => void
}) {
  const { nome, ocupacao } = props
  return (
    <div className="flex flex-col gap-4">
      {props.podeLigar && (
        <Abas
          rotulo="O que mostrar"
          idBase="chapas"
          abas={[
            { valor: 'cortar', rotulo: 'A cortar' },
            { valor: 'fora', rotulo: 'Fora do sistema' },
          ]}
          valor={props.aba}
          aoMudar={props.aoMudarAba}
        />
      )}
      {props.aba === 'fora' && props.podeLigar ? (
        <ForaDoSistema />
      ) : (
        <div role="tabpanel" id="chapas-painel" className="flex flex-col gap-3">
          {ocupacao && (
            <p className="rounded-dm bg-superficie-sutil px-4 py-3 text-base text-texto">
              <Layers aria-hidden className="mr-2 inline size-5 align-text-bottom text-texto-suave" />
              Na {nome}: <strong className="tabular-nums">{ocupacao.chapas}</strong>{' '}
              {ocupacao.chapas === 1 ? 'chapa' : 'chapas'} a cortar ·{' '}
              <strong className="tabular-nums">{minutos(ocupacao.tempo_s)}</strong> previstos
              {ocupacao.mini_chapas > 0 && (
                <span className="text-texto-suave">
                  {' '}
                  (da Minimarcenaria: {ocupacao.mini_chapas} {ocupacao.mini_chapas === 1 ? 'chapa' : 'chapas'} ·{' '}
                  {minutos(ocupacao.mini_tempo_s)})
                </span>
              )}
            </p>
          )}
          <label className="inline-flex min-h-toque-md items-center gap-2 text-sm text-texto-suave">
            <input
              type="checkbox"
              className="size-5"
              checked={props.cortados}
              onChange={(e) => props.aoMudarCortados(e.target.checked)}
            />
            Mostrar também os já cortados e os de pedido encerrado
          </label>
          {props.carregando && <p className="text-texto-suave">Carregando as chapas…</p>}
          {props.erro && <p className="text-danificado-texto">{props.erro.message}</p>}
          {!props.carregando && !props.erro && props.projetos.length === 0 && (
            <p className="text-texto-suave">
              {props.cortados ? `Nenhum projeto de corte na ${nome}.` : `Nenhum projeto com chapa a cortar na ${nome}.`}
            </p>
          )}
          <ul className="grid gap-3 sm:grid-cols-2">
            {props.projetos.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => props.aoAbrir(p.id)}
                  className="flex min-h-toque-galpao w-full flex-col gap-1.5 rounded-dm border border-borda bg-superficie p-4 text-left hover:border-borda-forte focus-visible:outline-2 focus-visible:outline-foco"
                >
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-marca text-lg font-semibold text-texto">{p.nome}</span>
                    {p.tipo === 'minimarcenaria' && <SeloMini />}
                    {p.encerrado && <SeloEncerrado motivo={p.encerrado} />}
                  </span>
                  {p.pedidos.length > 0 && (
                    <span className="text-sm text-texto-suave">
                      {p.pedidos.length === 1 ? 'Pedido' : 'Pedidos'} {p.pedidos.join(', ')}
                    </span>
                  )}
                  {p.encerrado ? (
                    <span className="text-base text-texto tabular-nums">
                      <strong>{p.cortadas}</strong> de <strong>{p.chapas}</strong> {p.chapas === 1 ? 'chapa cortada' : 'chapas cortadas'}
                      {p.chapas - p.cortadas > 0 ? ` · ${p.chapas - p.cortadas} sem registro de corte` : ''}
                    </span>
                  ) : (
                    <span className="text-base text-texto tabular-nums">
                      <strong>{p.cortadas}</strong> de <strong>{p.chapas}</strong> {p.chapas === 1 ? 'chapa' : 'chapas'} ·{' '}
                      {minutos(p.falta_s)} previstos {p.cortadas > 0 ? 'para o que falta' : ''}
                    </span>
                  )}
                  <span className="text-sm text-texto-suave">{p.materiais.map(nomeDoMaterial).join(' · ')}</span>
                  {p.plano_mudou > 0 && <AvisoPlano n={p.plano_mudou} compacto />}
                </button>
              </li>
            ))}
          </ul>
          {props.temMais && (
            <Botao variante="secundaria" onClick={props.aoVerMais} disabled={props.carregandoMais} className="self-center">
              {props.carregandoMais ? 'Carregando…' : 'Ver mais'}
            </Botao>
          )}
        </div>
      )}
    </div>
  )
}

function SeloMini() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-etiqueta-violeta-borda bg-etiqueta-violeta-fundo px-2.5 py-0.5 text-xs font-semibold text-etiqueta-violeta-texto">
      Minimarcenaria
    </span>
  )
}

/** SESSAO-96c: o projeto de pedido encerrado — o motivo, com ícone e texto (nunca só cor). */
function SeloEncerrado({ motivo }: { motivo: MotivoEncerrado }) {
  return <BadgeEstado estado="informativo" tamanho="sm" rotulo={SELO_ENCERRADO[motivo]} />
}

function AvisoPlano({ n, compacto = false }: { n: number; compacto?: boolean }) {
  return (
    <span
      className={cn(
        'inline-flex items-start gap-1.5 rounded-dm border border-atencao-borda bg-atencao-fundo text-atencao-texto',
        compacto ? 'px-2 py-1 text-xs' : 'px-3 py-2 text-sm',
      )}
    >
      <AlertTriangle aria-hidden className="mt-0.5 size-4 shrink-0" />
      {avisoDoPlano(n)}
    </span>
  )
}

// ---------------------------------------------------------------------------- o detalhe

function DetalheDoProjetoNaTela(props: {
  carregando: boolean
  erro: Error | null
  dados: DetalheDoProjeto | undefined
  maquina: Maquina
  aoAbrirChapa: (id: number) => void
  aoConferir: () => void
  conferindo: boolean
  aoMudou: () => void
}) {
  const d = props.dados
  if (props.carregando) return <p className="text-texto-suave">Abrindo o projeto…</p>
  if (props.erro) return <p className="text-danificado-texto">{props.erro.message}</p>
  if (!d) return null
  const faltam = d.chapas.filter((c) => !c.cortada_em).length
  const encerrado = d.projeto.encerrado
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        {d.projeto.tipo === 'minimarcenaria' && <SeloMini />}
        {encerrado && <SeloEncerrado motivo={encerrado} />}
        <span className="text-sm text-texto-suave">
          Projeto {d.projeto.codigo} do FACTORY · versão {d.versao.versao} · chegou em{' '}
          {new Date(d.versao.recebida_em).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}
        </span>
      </div>
      {d.plano_mudou > 0 && (
        <div className="flex flex-wrap items-center gap-3">
          <AvisoPlano n={d.plano_mudou} />
          <Botao variante="secundaria" onClick={props.aoConferir} disabled={props.conferindo}>
            Conferi o que falta
          </Botao>
        </div>
      )}
      {d.projeto.tipo === 'pedido' && <PedidosDoProjeto dados={d} aoMudou={props.aoMudou} />}
      <p className="text-base text-texto">
        {encerrado && faltam > 0 ? (
          <>
            O pedido está encerrado: <strong>{faltam}</strong> de {d.chapas.length} {d.chapas.length === 1 ? 'chapa' : 'chapas'} sem
            registro de corte. Se quiser acertar a história, toque numa chapa e marque.
          </>
        ) : faltam === 0 ? (
          <span className="inline-flex items-center gap-1.5 font-semibold text-perfeito-texto">
            <CheckCircle2 aria-hidden className="size-5" /> Todas as chapas cortadas
          </span>
        ) : (
          <>
            Faltam <strong>{faltam}</strong> de {d.chapas.length} {d.chapas.length === 1 ? 'chapa' : 'chapas'} · toque numa
            chapa para ver o desenho e marcar.
          </>
        )}
      </p>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {d.chapas.map((c) => (
          <li key={c.id}>
            <button
              type="button"
              onClick={() => props.aoAbrirChapa(c.id)}
              className={cn(
                'flex min-h-toque-galpao w-full flex-col gap-1 rounded-dm border p-4 text-left focus-visible:outline-2 focus-visible:outline-foco',
                c.cortada_em ? 'border-perfeito-borda bg-perfeito-fundo' : 'border-borda bg-superficie hover:border-borda-forte',
              )}
            >
              <span className="font-marca text-lg font-semibold text-texto">
                Chapa {c.numero}
                {c.sobra && <span className="ml-2 text-sm font-medium text-texto-suave">(retalho)</span>}
              </span>
              <span className="text-sm text-texto">{nomeDoMaterial(c.material)}</span>
              <span className="text-sm text-texto-suave tabular-nums">
                {medidaDaChapa(c.largura, c.altura, c.espessura)} · {c.pecas} {c.pecas === 1 ? 'peça' : 'peças'}
                {c.tempo_s ? ` · ${minutos(c.tempo_s)} previstos` : ''}
              </span>
              {c.cortada_em ? (
                <span className="inline-flex items-center gap-1 text-sm font-medium text-perfeito-texto">
                  <CheckCircle2 aria-hidden className="size-4" />
                  Cortada por {c.cortada_por ?? 'alguém'} às{' '}
                  {new Date(c.cortada_em).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-sm text-texto-suave">
                  <Scissors aria-hidden className="size-4" /> {ROTULO_SEM_MARCA[encerrado ? 'sem_registro' : 'a_cortar']}
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Os pedidos ligados (pelo nome ou à mão), trocar e desligar; qual móvel é qual card. */
function PedidosDoProjeto({ dados: d, aoMudou }: { dados: DetalheDoProjeto; aoMudou: () => void }) {
  const notificar = useNotificacao()
  const [numero, setNumero] = useState('')
  const ligar = useMutation({
    mutationFn: () => ligarPedido(d.projeto.id, Number(numero)),
    onSuccess: () => {
      setNumero('')
      notificar({ titulo: 'Pedido ligado', tom: 'perfeito' })
      aoMudou()
    },
    onError: (e: Error) => notificar({ titulo: 'Não deu para ligar', descricao: e.message, tom: 'danificado' }),
  })
  const desligar = useMutation({
    mutationFn: (id: number) => desligarPedido(id),
    onSuccess: () => {
      notificar({ titulo: 'Pedido desligado', tom: 'perfeito' })
      aoMudou()
    },
    onError: (e: Error) => notificar({ titulo: 'Não deu para desligar', descricao: e.message, tom: 'danificado' }),
  })
  const confirmar = useMutation({
    mutationFn: (v: { movel: string; cardId: number | null }) => movelDoCard(d.projeto.id, v.movel, v.cardId),
    onSuccess: () => aoMudou(),
    onError: (e: Error) => notificar({ titulo: 'Não deu para confirmar', descricao: e.message, tom: 'danificado' }),
  })
  const cardDoMovel = new Map(d.cards.map((c) => [c.movel, c]))
  return (
    <section className="flex flex-col gap-2 rounded-dm border border-borda p-3" aria-label="Pedidos do projeto">
      <h3 className="text-sm font-semibold text-texto">Pedidos</h3>
      {d.pedidos.length === 0 && <p className="text-sm text-texto-suave">Nenhum pedido ligado.</p>}
      <ul className="flex flex-wrap gap-2">
        {d.pedidos.map((p) => (
          <li key={p.ligacao_id} className="inline-flex items-center gap-2 rounded-full bg-superficie-sutil px-3 py-1 text-sm">
            <Link2 aria-hidden className="size-4 text-texto-suave" />
            Pedido {p.numero}
            <span className="text-xs text-texto-suave">{p.pelo_nome ? 'ligado pelo nome' : `ligado por ${p.ligado_por ?? 'alguém'}`}</span>
            {d.pode_ligar && (
              <button
                type="button"
                className="toque-seguro inline-flex items-center text-texto-suave hover:text-danificado-texto"
                aria-label={`Desligar o pedido ${p.numero}`}
                disabled={desligar.isPending}
                onClick={() => desligar.mutate(p.ligacao_id)}
              >
                <Unlink aria-hidden className="size-4" />
              </button>
            )}
          </li>
        ))}
      </ul>
      {d.moveis_a_mais > 0 && (
        <p className="text-sm text-atencao-texto">
          + {d.moveis_a_mais} {d.moveis_a_mais === 1 ? 'móvel de fora do pedido' : 'móveis de fora do pedido'}
        </p>
      )}
      {d.pode_ligar && (
        <form
          className="flex flex-wrap items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            if (/^\d{3,7}$/.test(numero)) ligar.mutate()
          }}
        >
          <Campo
            rotulo="Ligar a outro pedido (número)"
            inputMode="numeric"
            value={numero}
            onChange={(e) => setNumero(e.target.value.replace(/\D/g, ''))}
          />
          <Botao type="submit" variante="secundaria" disabled={!/^\d{3,7}$/.test(numero) || ligar.isPending}>
            Ligar
          </Botao>
        </form>
      )}
      {d.pode_ligar && d.moveis.length > 0 && d.cards_dos_pedidos.length > 0 && (
        <div className="mt-2 flex flex-col gap-2">
          <h4 className="text-sm font-semibold text-texto">Qual móvel é qual card</h4>
          <p className="text-xs text-texto-suave">
            Sem confirmar, cada card do pedido mostra o corte do projeto inteiro. Confirmado, o card mostra só as chapas
            do móvel dele.
          </p>
          {d.moveis.map((m, i) => {
            const atual = cardDoMovel.get(m.chave)
            return (
              <div key={m.chave} className="flex flex-wrap items-end gap-2">
                <Selecao
                  rotulo={`Móvel ${i + 1}: ${m.nome ?? 'móvel'} (${m.pecas} peças)`}
                  opcoes={[
                    { valor: '', rotulo: 'Sem confirmar (o projeto inteiro)' },
                    ...d.cards_dos_pedidos.map((c) => ({ valor: String(c.card_id), rotulo: `Pedido ${c.pedido} · ${c.rotulo}` })),
                  ]}
                  valor={atual ? String(atual.card_id) : ''}
                  aoMudar={(v) => confirmar.mutate({ movel: m.chave, cardId: v ? Number(v) : null })}
                />
                {atual?.confirmado_por && (
                  <span className="pb-2 text-xs text-texto-suave">confirmado por {atual.confirmado_por}</span>
                )}
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}

// ---------------------------------------------------------------------------- a chapa

function ChapaNaTela(props: {
  chapa: ChapaDoProjeto
  encerrado: MotivoEncerrado | null
  desenho: Parameters<typeof DesenhoDaChapa>[0]['chapa'] | null
  pecas: Parameters<typeof DesenhoDaChapa>[0]['pecas']
  carregandoDesenho: boolean
  erroDesenho: Error | null
  pendente: boolean
  anterior: ChapaDoProjeto | null
  proxima: ChapaDoProjeto | null
  aoIr: (id: number) => void
  aoMarcar: (cortada: boolean) => void
}) {
  const c = props.chapa
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-base text-texto">
          <strong>{nomeDoMaterial(c.material)}</strong> · {medidaDaChapa(c.largura, c.altura, c.espessura)}
          {c.sobra ? ' · retalho' : ''} · {c.pecas} {c.pecas === 1 ? 'peça' : 'peças'}
          {c.tempo_s ? ` · ${minutos(c.tempo_s)} previstos` : ''}
        </p>
        <span className="flex gap-1">
          <Botao variante="secundaria" icone={<ChevronLeft />} disabled={!props.anterior} onClick={() => props.anterior && props.aoIr(props.anterior.id)} aria-label="Chapa anterior" />
          <Botao variante="secundaria" icone={<ChevronRight />} disabled={!props.proxima} onClick={() => props.proxima && props.aoIr(props.proxima.id)} aria-label="Próxima chapa" />
        </span>
      </div>
      <div className="rounded-dm border border-borda bg-superficie p-2">
        {props.carregandoDesenho && <p className="p-6 text-center text-texto-suave">Baixando o desenho…</p>}
        {props.erroDesenho && <p className="p-6 text-center text-danificado-texto">{props.erroDesenho.message}</p>}
        {props.desenho && <DesenhoDaChapa chapa={props.desenho} pecas={props.pecas} className="mx-auto max-h-[52dvh] w-full" />}
      </div>
      <p className="text-xs text-texto-suave">
        Como no FACTORY: a peça tracejada com "B" vai virada (o lado B para cima); a parte hachurada é a sobra.
      </p>
      {c.cortada_em ? (
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-2 text-lg font-semibold text-perfeito-texto">
            <CheckCircle2 aria-hidden className="size-6" />
            Cortada por {c.cortada_por ?? 'alguém'} às{' '}
            {new Date(c.cortada_em).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
          </span>
          <Botao variante="secundaria" tamanho="galpao" icone={<Undo2 />} disabled={props.pendente} onClick={() => props.aoMarcar(false)}>
            Desfazer
          </Botao>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {props.encerrado && (
            <p className="text-sm text-texto-suave">
              {SELO_ENCERRADO[props.encerrado]}: esta chapa está sem registro de corte. Marque só se ela foi cortada.
            </p>
          )}
          <Botao tamanho="galpao" icone={<Scissors />} disabled={props.pendente} onClick={() => props.aoMarcar(true)} className="w-full sm:w-auto">
            Chapa cortada
          </Botao>
        </div>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------- fora do sistema

function ForaDoSistema() {
  const cliente = useQueryClient()
  const notificar = useNotificacao()
  const [numeros, setNumeros] = useState<Record<number, string>>({})
  const fora = useInfiniteQuery({
    queryKey: ['chapas-fora'],
    queryFn: ({ pageParam }) => projetosDeFora(pageParam),
    initialPageParam: null as { em: string; id: number } | null,
    getNextPageParam: (u) => u.proximo,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  })
  const aceitar = useMutation({
    mutationFn: (v: { id: number; tipo: 'pedido' | 'minimarcenaria'; numero?: number }) => aceitarProjeto(v.id, v.tipo, v.numero),
    onSuccess: () => {
      notificar({ titulo: 'Aceito', descricao: 'O projeto entra quando for mandado de novo (o FACTORY salvando ou a próxima carga).', tom: 'perfeito' })
      void cliente.invalidateQueries({ queryKey: ['chapas-fora'] })
    },
    onError: (e: Error) => notificar({ titulo: 'Não deu para aceitar', descricao: e.message, tom: 'danificado' }),
  })
  const itens = fora.data?.pages.flatMap((p) => p.projetos) ?? []
  return (
    <div role="tabpanel" id="chapas-painel" className="flex flex-col gap-3">
      <p className="text-sm text-texto-suave">
        Projetos do FACTORY que não entraram: não têm número de pedido no nome nem são da Minimarcenaria. Daqui só se
        guarda o código e o nome. Para trazer um deles, diga de quem é.
      </p>
      {fora.isLoading && <p className="text-texto-suave">Carregando…</p>}
      {fora.error && <p className="text-danificado-texto">{(fora.error as Error).message}</p>}
      {!fora.isLoading && itens.length === 0 && <p className="text-texto-suave">Nada fora do sistema.</p>}
      <ul className="flex flex-col gap-2">
        {itens.map((p) => (
          <li key={p.id} className="flex flex-col gap-2 rounded-dm border border-borda p-3">
            <span className="font-semibold text-texto">{p.nome}</span>
            {p.sugestao === 'minimarcenaria' && !p.aceito_tipo && (
              <span className="text-sm text-atencao-texto">Parece ser da Minimarcenaria — confirme.</span>
            )}
            {p.aceito_tipo ? (
              <span className="text-sm text-perfeito-texto">
                Aceito como {p.aceito_tipo === 'minimarcenaria' ? 'Minimarcenaria' : 'pedido'} — entra no próximo envio.
              </span>
            ) : (
              <span className="flex flex-wrap items-end gap-2">
                <Botao variante="secundaria" disabled={aceitar.isPending} onClick={() => aceitar.mutate({ id: p.id, tipo: 'minimarcenaria' })}>
                  É da Minimarcenaria
                </Botao>
                <Campo
                  rotulo="ou do pedido (número)"
                  inputMode="numeric"
                  value={numeros[p.id] ?? ''}
                  onChange={(e) => setNumeros({ ...numeros, [p.id]: e.target.value.replace(/\D/g, '') })}
                />
                <Botao
                  variante="secundaria"
                  disabled={!/^\d{3,7}$/.test(numeros[p.id] ?? '') || aceitar.isPending}
                  onClick={() => aceitar.mutate({ id: p.id, tipo: 'pedido', numero: Number(numeros[p.id]) })}
                >
                  Ligar ao pedido
                </Botao>
              </span>
            )}
          </li>
        ))}
      </ul>
      {fora.hasNextPage && (
        <Botao variante="secundaria" onClick={() => void fora.fetchNextPage()} disabled={fora.isFetchingNextPage} className="self-center">
          Ver mais
        </Botao>
      )}
    </div>
  )
}
