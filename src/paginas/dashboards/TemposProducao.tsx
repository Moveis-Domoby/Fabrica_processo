import { lazy, Suspense, useEffect, useMemo, useRef, useState, type ComponentType } from 'react'
import { useSearchParams } from 'react-router'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  CalendarDays,
  CalendarRange,
  ClipboardCheck,
  ListOrdered,
  Search,
  Settings2,
  Sofa,
  Tv,
  UserRoundCheck,
  Users,
  X,
} from 'lucide-react'
import { Abas, Botao, Campo, Modal, Selecao, type Aba } from '@/componentes/ui'
import { CabecalhoDaTela } from '@/componentes/CabecalhoDaTela'
import { useSessao } from '@/autenticacao/sessao-contexto'
import { pode, podeAlguma } from '@/permissoes/motor'
import { useRegistrarAba } from '@/navegacao/registrarAba'
import { buscarSetores } from '@/kanban/api'
import { useAoVivo } from '@/lib/aoVivo'
import { FiltroPill } from '@/dashboards/componentes/Filtros'
import { abrirTempos, opcoesDosFiltros, type FiltrosTempos } from '@/dashboards/tempos/api'
import { CHAVE_DA_ABERTURA, semearAbertura } from '@/dashboards/tempos/consultas'
import {
  ehChavePeriodo,
  hojeNaFabrica,
  intervaloDoPeriodo,
  PERIODOS,
  type ChavePeriodo,
} from '@/dashboards/tempos/formato'
import { Interruptor } from '@/paginas/controleTempo/comum'
import { Carregando } from './tempos/comum'

type AbaTempos = 'dia' | 'periodo' | 'moveis' | 'pessoas' | 'conferir'
/**
 * SESSAO-98 (o dono, 28/12): as telas "Tempos por pessoa" e a lista de execuções de
 * "Pessoas" viraram abas daqui. Elas não usam os filtros de cima (setor, pessoa, móvel,
 * período): cada uma tem os filtros de antes, dentro dela.
 */
type AbaDeFora = 'presenca' | 'execucoes'
type AbaDaTela = AbaTempos | AbaDeFora
const ABAS_DE_FORA: readonly string[] = ['presenca', 'execucoes']
/** O que mora no endereço de cada lado (trocar de lado limpa o do outro: os dois usam `setor`). */
const PARAMETROS_DOS_TEMPOS = ['setor', 'p', 'de', 'ate', 'pessoa', 'modelo', 'historico']
const PARAMETROS_DAS_EXECUCOES = ['setor', 'dias', 'v', 'tempo']

/** As permissões de cada parte (a tela abre com qualquer uma — permissoes/telas.ts). */
const PERMISSOES_DOS_TEMPOS = ['dashboards.tempos_producao.ver', 'dashboards.tempos_producao.ver_setor']
const PERMISSOES_DA_PRESENCA = ['dashboards.tempos_pessoas.ver', 'dashboards.tempos_pessoas.ver_todos']
const PERMISSOES_DAS_EXECUCOES = ['dashboards.pessoas.ver']

export interface PropsAba {
  filtros: FiltrosTempos
  aoContador: (n: number | null) => void
}

function pedaco<M extends Record<string, unknown>>(carregar: () => Promise<M>, nome: keyof M) {
  return lazy(() => carregar().then((m) => ({ default: m[nome] as ComponentType<PropsAba> })))
}

// Cada aba é um pedaço próprio: o código e a leitura dela só chegam no clique (Lei §3/§9).
const PAINEIS: Record<AbaTempos, ComponentType<PropsAba>> = {
  dia: pedaco(() => import('./tempos/AbaDia'), 'AbaDia'),
  periodo: pedaco(() => import('./tempos/AbaPeriodo'), 'AbaPeriodo'),
  moveis: pedaco(() => import('./tempos/AbaMoveis'), 'AbaMoveis'),
  pessoas: pedaco(() => import('./tempos/AbaMontadores'), 'AbaMontadores'),
  conferir: pedaco(() => import('./tempos/AbaConferir'), 'AbaConferir'),
}

// SESSAO-98: as abas que vieram de outras telas — pedaço próprio cada uma, baixado
// (e lido) só quando a aba abre.
const AbaPresenca = lazy(() => import('./tempos/AbaPresenca').then((m) => ({ default: m.AbaPresenca })))
const AbaExecucoes = lazy(() =>
  import('./tempos/AbaExecucoes').then((m) => ({ default: m.AbaExecucoes })),
)

// SESSAO-47 (Bloco C): a janela "Configurar painel" (só o admin) — o código e a
// leitura dela só chegam no clique (Lei §3/§9).
const ConfigurarPainel = lazy(() =>
  import('./tempos/ConfigurarPainel').then((m) => ({ default: m.ConfigurarPainel })),
)

const CHAVE_SETOR = 'domoby:tempos-setor'
function setorLembrado(): number | null {
  try {
    return Number(localStorage.getItem(CHAVE_SETOR)) || null
  } catch {
    return null
  }
}
function lembrarSetor(id: number) {
  try {
    localStorage.setItem(CHAVE_SETOR, String(id))
  } catch {
    // sem armazenamento: o próximo acesso abre na Montagem
  }
}

/**
 * SESSAO-43 (F1) — Dashboards → Tempos de produção: o tempo certo de cada
 * setor de produção (o cálculo único da SESSAO-42), em cinco abas — Dia,
 * Período, Móveis, Montadores (ou Pessoas) e Conferir —, cada uma com UMA
 * porta pedida só no clique, e o botão ▶ Modo TV para quem tem a permissão.
 * Os filtros moram no endereço (o link leva à mesma visão); o setor fica
 * lembrado no aparelho. Ao vivo pelo canal do setor (Lei §4). Absorveu a tela
 * "Tempo por setor" (aba Período).
 *
 * SESSAO-47 (Bloco C): o botão "Configurar painel" (só o admin) abre a
 * configuração que vale para todos, na tela e na TV. E a tela ABRE no setor e no
 * período configurados: quando o endereço não diz aba, setor nem período, uma
 * porta de abertura resolve os três e já traz a resposta da aba (uma requisição
 * só); o que estiver no endereço sempre vence — link salvo abre onde apontava.
 */
export function TemposProducao() {
  const { perfil, carregando } = useSessao()
  // SESSAO-98: a tela abre para quem vê os tempos, a presença ou as execuções; cada
  // aba some para quem não tem a permissão dela.
  const veTempos = podeAlguma(perfil, PERMISSOES_DOS_TEMPOS)
  const vePresenca = podeAlguma(perfil, PERMISSOES_DA_PRESENCA)
  const veExecucoes = podeAlguma(perfil, PERMISSOES_DAS_EXECUCOES)
  const veOSetor = pode(perfil, 'dashboards.tempos_producao.ver_setor')
  const confere = veOSetor && pode(perfil, 'configuracoes.tempo.decidir')
  const cliente = useQueryClient()
  const [parametros, setParametros] = useSearchParams()
  const [conferirN, setConferirN] = useState<number | null>(null)
  const [escolher, setEscolher] = useState<'pessoa' | 'modelo' | null>(null)
  const [rotulos, setRotulos] = useState<{ pessoa?: string; modelo?: string }>({})
  const [configurando, setConfigurando] = useState(false)

  // A abertura: só com o endereço "limpo". O banco de antes não tem a porta — a
  // chamada falha e a tela abre como sempre abriu (aba Dia, o setor lembrado).
  // SESSAO-98: quem não vê os tempos (só a presença ou as execuções) não passa pela
  // abertura — a tela abre direto na aba dele.
  const enderecoLimpo =
    veTempos && !parametros.has('aba') && !parametros.has('setor') && !parametros.has('p')
  const abertura = useQuery({
    queryKey: CHAVE_DA_ABERTURA,
    queryFn: () => abrirTempos(setorLembrado(), hojeNaFabrica()),
    enabled: enderecoLimpo && !carregando && perfil !== null,
    staleTime: 0,
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  })
  const abrindo = enderecoLimpo && !abertura.isError
  const aberturaAplicada = useRef(0)
  useEffect(() => {
    if (!enderecoLimpo || !abertura.data || abertura.isFetching) return
    if (aberturaAplicada.current === abertura.dataUpdatedAt) return
    aberturaAplicada.current = abertura.dataUpdatedAt
    // a resposta da aba vai para onde a aba procura (ela não pede de novo) e o
    // endereço passa a dizer onde a tela abriu
    semearAbertura(cliente, abertura.data)
    const novos = new URLSearchParams(parametros)
    novos.set('aba', abertura.data.aba)
    if (abertura.data.setor_id !== null) novos.set('setor', String(abertura.data.setor_id))
    if (abertura.data.periodo !== '30') novos.set('p', abertura.data.periodo)
    setParametros(novos, { replace: true })
  }, [
    enderecoLimpo,
    abertura.data,
    abertura.isFetching,
    abertura.dataUpdatedAt,
    cliente,
    parametros,
    setParametros,
  ])

  const { data: setores = [] } = useQuery({
    queryKey: ['setores'],
    queryFn: () => buscarSetores(),
    staleTime: Infinity,
  })
  const producao = useMemo(
    () => setores.filter((s) => s.papel_no_fluxo === 'producao' && s.ativo),
    [setores],
  )

  const pedidoSetor = Number(parametros.get('setor')) || null
  const setor = useMemo(() => {
    const porId = (id: number | null) => producao.find((s) => s.id === id)
    return (
      porId(pedidoSetor) ??
      porId(setorLembrado()) ??
      producao.find((s) => /montagem/i.test(s.nome)) ??
      producao[0] ??
      null
    )
  }, [producao, pedidoSetor])

  const ehMontagem = setor ? /montagem/i.test(setor.nome) : true
  const abas: Aba<AbaDaTela>[] = [
    ...(veTempos
      ? [
          { valor: 'dia' as const, rotulo: 'Dia', icone: <CalendarDays aria-hidden /> },
          { valor: 'periodo' as const, rotulo: 'Período', icone: <CalendarRange aria-hidden /> },
          { valor: 'moveis' as const, rotulo: 'Móveis', icone: <Sofa aria-hidden /> },
          {
            valor: 'pessoas' as const,
            rotulo: ehMontagem ? 'Montadores' : 'Pessoas',
            icone: <Users aria-hidden />,
          },
        ]
      : []),
    ...(vePresenca
      ? [{ valor: 'presenca' as const, rotulo: 'Presença', icone: <UserRoundCheck aria-hidden /> }]
      : []),
    ...(veExecucoes
      ? [{ valor: 'execucoes' as const, rotulo: 'Execuções', icone: <ListOrdered aria-hidden /> }]
      : []),
    ...(veTempos && confere
      ? [
          {
            valor: 'conferir' as const,
            rotulo: conferirN !== null ? `Conferir (${conferirN})` : 'Conferir',
            icone: <ClipboardCheck aria-hidden />,
          },
        ]
      : []),
  ]
  const abaPadrao: AbaDaTela = veTempos ? 'dia' : vePresenca ? 'presenca' : 'execucoes'
  const pedida = parametros.get('aba')
  const aba = abas.find((a) => a.valor === pedida)?.valor ?? abaPadrao
  const ehDeFora = ABAS_DE_FORA.includes(aba)
  useRegistrarAba('/dashboards/tempos-de-producao', ehDeFora ? aba : null)

  useEffect(() => {
    // durante a abertura o setor ainda é um palpite — só o que abriu é lembrado
    // (SESSAO-98: nas abas de fora, `setor` no endereço é o filtro das execuções)
    if (setor && !abrindo && !ehDeFora) lembrarSetor(setor.id)
  }, [setor, abrindo, ehDeFora])

  const hoje = hojeNaFabrica()
  const chavePeriodo: ChavePeriodo = ehChavePeriodo(parametros.get('p'))
    ? (parametros.get('p') as ChavePeriodo)
    : '30'
  const { de, ate } = intervaloDoPeriodo(chavePeriodo, hoje, {
    de: parametros.get('de'),
    ate: parametros.get('ate'),
  })
  const pessoaId = parametros.get('pessoa')
  const modeloId = Number(parametros.get('modelo')) || null
  const trello = parametros.get('historico') !== '0'

  const filtros: FiltrosTempos | null = setor
    ? { setorId: setor.id, de, ate, pessoaId, modeloId, trello }
    : null

  // Ao vivo: o banco avisa no canal do setor quando um móvel sai dele (a
  // passagem fecha) — a aba aberta relê; as outras ficam marcadas.
  // SESSAO-47: é por este mesmo canal que a configuração nova do painel chega
  // (o salvar avisa os setores) — a aba relê a porta dela, que traz o painel.
  useAoVivo(setor ? `setor_${setor.id}` : 'tempos', [['tempos-producao']], {
    ligado: setor !== null && !abrindo && !ehDeFora,
    esperaMs: 1_500,
    espalharMs: 3_000,
  })


  /**
   * SESSAO-98: trocar de aba. Dentro dos tempos, como sempre (a aba Dia não vai no
   * endereço). Trocando de lado (tempos ↔ Presença ↔ Execuções), o endereço leva só
   * a aba — o `setor` de um lado não serve ao outro — e a aba Dia vai escrita (para
   * não disparar de novo a abertura, que escolheria a aba sozinha).
   */
  function trocarAba(valor: AbaDaTela) {
    const mesmoLado = !ABAS_DE_FORA.includes(valor) && !ehDeFora
    if (mesmoLado) {
      mudar({ aba: valor === 'dia' ? null : valor })
      return
    }
    const novos = new URLSearchParams(parametros)
    for (const k of [...PARAMETROS_DOS_TEMPOS, ...PARAMETROS_DAS_EXECUCOES]) novos.delete(k)
    novos.set('aba', valor)
    setParametros(novos, { replace: true })
  }

  function mudar(trocas: Record<string, string | null>) {
    const novos = new URLSearchParams(parametros)
    for (const [k, v] of Object.entries(trocas)) {
      if (v === null || v === '') novos.delete(k)
      else novos.set(k, v)
    }
    setParametros(novos, { replace: true })
  }

  if (carregando || !perfil) return null
  // SESSAO-47: a configuração vale para todos — só o administrador mexe (o banco recusa os outros)
  const configura = pode(perfil, 'dashboards.tempos_painel.configurar')

  const cabecalho = (
    <>
      {/* Ajuste de 06/11 (cabeçalhos compactos): a explicação foi para o ?. */}
      <CabecalhoDaTela
        titulo="Tempos de produção"
        rotuloAjuda="Como o tempo é contado"
        ajuda={
          <>
            Quanto tempo cada móvel levou no setor, com o expediente, o almoço e as pausas
            descontados — o mesmo tempo do card. {veOSetor ? '' : 'Você vê o que você montou.'}
            {vePresenca && ' Na aba Presença, o tempo de cada pessoa em produção, ausente e fora de setor.'}
            {veExecucoes && ' Na aba Execuções, cada execução do período, com quem fez e o tempo.'}
          </>
        }
      >
        {configura && (
          <Botao
            variante="secundaria"
            icone={<Settings2 aria-hidden />}
            onClick={() => setConfigurando(true)}
          >
            Configurar painel
          </Botao>
        )}
        {pode(perfil, 'modos.tv.botao') && (
          <Botao
            variante="secundaria"
            icone={<Tv aria-hidden />}
            onClick={() =>
              window.open(
                `/dashboards/modo-tv${setor && !abrindo && !ehDeFora ? `?setor=${setor.id}` : ''}`,
                '_blank',
                'noopener',
              )
            }
          >
            Modo TV
          </Botao>
        )}
      </CabecalhoDaTela>
      {configura && configurando && (
        <Suspense fallback={null}>
          <ConfigurarPainel
            setorAtual={abrindo || ehDeFora ? null : (setor?.id ?? null)}
            aoFechar={() => setConfigurando(false)}
          />
        </Suspense>
      )}
    </>
  )

  // a abertura ainda não respondeu: a tela ainda não sabe em que setor e aba abrir
  if (abrindo)
    return (
      <div className="flex flex-col gap-4">
        {cabecalho}
        <Carregando />
      </div>
    )

  return (
    <div className="flex flex-col gap-4">
      {cabecalho}

      {/* os filtros numa linha acima de tudo (regra 6 das dashboards) — SESSAO-98: só nas
          abas dos tempos; Presença e Execuções têm os filtros delas */}
      {!ehDeFora && (
      <div className="flex flex-col gap-3 rounded-dm-lg border border-borda bg-superficie p-3 sm:p-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="w-full max-w-60">
            <Selecao
              rotulo="Setor"
              opcoes={producao.map((s) => ({ valor: String(s.id), rotulo: s.nome }))}
              valor={setor ? String(setor.id) : undefined}
              aoMudar={(v) => mudar({ setor: v, pessoa: null, modelo: null })}
            />
          </div>
          {veOSetor && (
            <FiltroEscolhido
              rotulo="Pessoa"
              valor={pessoaId ? (rotulos.pessoa ?? 'Escolhida') : 'Todas'}
              ligado={pessoaId !== null}
              aoAbrir={() => setEscolher('pessoa')}
              aoLimpar={() => mudar({ pessoa: null })}
            />
          )}
          <FiltroEscolhido
            rotulo="Móvel"
            valor={modeloId ? (rotulos.modelo ?? 'Escolhido') : 'Todos'}
            ligado={modeloId !== null}
            aoAbrir={() => setEscolher('modelo')}
            aoLimpar={() => mudar({ modelo: null })}
          />
          <label className="flex min-h-toque-md items-center gap-2 text-sm text-texto-suave">
            <Interruptor
              ligado={trello}
              rotulo="Incluir o histórico do Trello"
              aoMudar={(ligado) => mudar({ historico: ligado ? null : '0' })}
            />
            Histórico do Trello
          </label>
        </div>
        {aba !== 'dia' && (
          <div className="flex flex-wrap items-end gap-3">
            <FiltroPill
              rotulo="Período"
              opcoes={PERIODOS}
              valor={chavePeriodo}
              aoMudar={(v) =>
                mudar({
                  p: v === '30' ? null : v,
                  ...(v === 'pers' ? { de, ate } : { de: null, ate: null }),
                })
              }
            />
            {chavePeriodo === 'pers' && (
              <div className="flex flex-wrap gap-2">
                <div className="w-40">
                  <Campo
                    rotulo="De"
                    type="date"
                    value={de}
                    max={ate}
                    onChange={(e) => mudar({ de: e.target.value })}
                  />
                </div>
                <div className="w-40">
                  <Campo
                    rotulo="Até"
                    type="date"
                    value={ate}
                    max={hoje}
                    onChange={(e) => mudar({ ate: e.target.value })}
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </div>
      )}

      <Abas
        rotulo="Partes dos tempos de produção"
        idBase="tempos-producao"
        abas={abas}
        valor={aba}
        aoMudar={trocarAba}
      />

      <div
        role="tabpanel"
        id="tempos-producao-painel"
        aria-labelledby={`tempos-producao-aba-${aba}`}
      >
        {aba === 'presenca' ? (
          <Suspense fallback={<Carregando />}>
            <AbaPresenca />
          </Suspense>
        ) : aba === 'execucoes' ? (
          <Suspense fallback={<Carregando />}>
            <AbaExecucoes />
          </Suspense>
        ) : !filtros ? (
          <p className="text-sm text-texto-suave">Nenhum setor de produção cadastrado.</p>
        ) : (
          <Suspense fallback={<Carregando />}>
            <PainelDosTempos aba={aba} filtros={filtros} aoContador={setConferirN} />
          </Suspense>
        )}
      </div>

      {setor && !ehDeFora && (
        <EscolherOpcao
          tipo={escolher}
          setorId={setor.id}
          aoFechar={() => setEscolher(null)}
          aoEscolher={(tipo, id, nome) => {
            setRotulos((r) => ({ ...r, [tipo]: nome }))
            mudar({ [tipo]: id })
            setEscolher(null)
          }}
        />
      )}
    </div>
  )
}

/** O painel de uma aba dos tempos (o pedaço dela). */
function PainelDosTempos({ aba, ...props }: PropsAba & { aba: AbaTempos }) {
  const Painel = PAINEIS[aba]
  return <Painel {...props} />
}

function FiltroEscolhido({
  rotulo,
  valor,
  ligado,
  aoAbrir,
  aoLimpar,
}: {
  rotulo: string
  valor: string
  ligado: boolean
  aoAbrir: () => void
  aoLimpar: () => void
}) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-sm font-medium text-texto-suave">{rotulo}</span>
      <span className="flex items-center gap-1">
        <button
          type="button"
          onClick={aoAbrir}
          className="flex min-h-toque-md max-w-56 items-center gap-2 rounded-dm border border-borda-forte bg-superficie px-3 text-left text-sm"
        >
          <Search aria-hidden className="size-4 shrink-0 text-texto-suave" />
          <span className="truncate">{valor}</span>
        </button>
        {ligado && (
          <button
            type="button"
            onClick={aoLimpar}
            aria-label={`Tirar o filtro de ${rotulo.toLowerCase()}`}
            className="toque-seguro rounded-dm p-1 text-texto-suave hover:text-texto"
          >
            <X aria-hidden className="size-4" />
          </button>
        )}
      </span>
    </div>
  )
}

/** As opções de pessoa ou de móvel, pedidas só quando a janela abre (Lei §3). */
function EscolherOpcao({
  tipo,
  setorId,
  aoFechar,
  aoEscolher,
}: {
  tipo: 'pessoa' | 'modelo' | null
  setorId: number
  aoFechar: () => void
  aoEscolher: (tipo: 'pessoa' | 'modelo', id: string, nome: string) => void
}) {
  const [busca, setBusca] = useState('')
  const [buscaParada, setBuscaParada] = useState('')
  useEffect(() => {
    const t = setTimeout(() => setBuscaParada(busca.trim()), 300)
    return () => clearTimeout(t)
  }, [busca])
  const { data, isPending } = useQuery({
    queryKey: [
      'tempos-producao',
      'opcoes',
      setorId,
      tipo === 'modelo' && buscaParada.length >= 2 ? buscaParada : null,
    ],
    queryFn: () =>
      opcoesDosFiltros(setorId, tipo === 'modelo' && buscaParada.length >= 2 ? buscaParada : null),
    enabled: tipo !== null,
    staleTime: 5 * 60_000,
  })
  const itens =
    tipo === 'pessoa'
      ? (data?.pessoas ?? [])
          .filter((p) => p.nome.toLowerCase().includes(busca.trim().toLowerCase()))
          .map((p) => ({ id: p.id, nome: p.nome }))
      : (data?.modelos ?? []).map((m) => ({ id: String(m.id), nome: m.nome }))
  return (
    <Modal
      aberto={tipo !== null}
      aoFechar={(aberto) => {
        if (!aberto) {
          setBusca('')
          aoFechar()
        }
      }}
      titulo={tipo === 'pessoa' ? 'Escolher a pessoa' : 'Escolher o móvel'}
      descricao={
        tipo === 'modelo'
          ? 'Os modelos que já têm tempo neste setor, ou procure pelo nome.'
          : undefined
      }
    >
      <div className="flex flex-col gap-3">
        <Campo
          rotulo={tipo === 'pessoa' ? 'Procurar pelo nome' : 'Procurar o móvel (2 letras ou mais)'}
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          autoFocus
        />
        {isPending ? (
          <Carregando />
        ) : itens.length === 0 ? (
          <p className="text-sm text-texto-suave">Nada encontrado.</p>
        ) : (
          <ul className="flex max-h-[clamp(14rem,50vh,28rem)] flex-col overflow-y-auto">
            {itens.map((i) => (
              <li key={i.id}>
                <button
                  type="button"
                  onClick={() => tipo && aoEscolher(tipo, i.id, i.nome)}
                  className="min-h-toque-md w-full rounded-dm px-3 text-left text-sm hover:bg-superficie-sutil"
                >
                  {i.nome}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Modal>
  )
}
