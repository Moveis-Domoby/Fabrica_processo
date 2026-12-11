import { useEffect, useRef, useState } from 'react'
import type { PointerEvent as EventoPonteiro, UIEvent } from 'react'
import { Link } from 'react-router'
import { Archive, ArrowLeft, AtSign, BellOff, Compass, EllipsisVertical, FolderX, Hash, Megaphone, MessageSquarePlus, Pin, Plus, Search, Star, WifiOff, X } from 'lucide-react'
import { Botao, useNotificacao } from '@/componentes/ui'
import { cn } from '@/lib/cn'
import { useSessao } from '@/autenticacao/sessao-contexto'
import { pode } from '@/permissoes/motor'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { quandoExcluiu } from '../grupos/exclusao'
import { estaSilenciada, rotuloContagem } from '../cache'
import { chaveConversa, useConversas } from '../consultas'
import { useChat } from '../contexto'
import { textoDeQuemDigita, useQuemDigita } from '../efemeros'
import { horaNaLista, previaDaConversa } from '../formato'
import { previaDoTipo } from '../mensagem/previa'
import { BolinhaPresenca } from '../BolinhaPresenca'
import { useSemRede } from '../rede'
import { ConviteAvisos } from '../notificacoes/AvisosDoChat'
import type { ConversaResumo, FiltroConversas } from '../tipos'
import { useAcoesDaConversa } from './acoesDaConversa'
import { AvatarChat } from './AvatarChat'
import { MenuDeAcoes } from './MenuDeAcoes'
import { ModalNovaConversa } from './ModaisNovos'
import { lerConfigChat } from '../grupos/api'
import { ModalExplorarSobDemanda as ModalExplorar, ModalNovoCanalAvisosSobDemanda as ModalNovoCanalAvisos, ModalNovoGrupoSobDemanda as ModalNovoGrupo } from '../grupos/sobDemanda'

const FILTROS: { valor: FiltroConversas; rotulo: string }[] = [
  { valor: 'todas', rotulo: 'Todas' },
  { valor: 'nao_lidas', rotulo: 'Não lidas' },
  { valor: 'mencoes', rotulo: 'Menções' },
  { valor: 'grupos', rotulo: 'Grupos' },
  { valor: 'canais', rotulo: 'Canais' },
  { valor: 'particulares', rotulo: 'Particulares' },
]

const TEMPO_SEGURAR_MS = 450

/**
 * A lista de conversas 2.0 (SESSAO-60): as fixadas no topo (até 5, na ordem
 * de fixação), 15 por página (a próxima só ao rolar até o fim ou no "Ver
 * mais"), pílulas de filtro, busca pelo nome, a pasta "Arquivadas" no fim e o
 * menu de cada conversa (⋮, botão direito ou segurar o dedo): fixar, não
 * lida, silenciar, arquivar. Tudo o que muda depois chega pelo websocket.
 */
export function ListaConversas({
  selecionada,
  aoEscolher,
  compacta = false,
  aoFecharConversa,
}: {
  selecionada: number | null
  aoEscolher: (conversaId: number) => void
  compacta?: boolean
  /** SESSAO-71 (revisão r1): a conversa aberta à direita foi apagada da lista pelo menu — fecha */
  aoFecharConversa?: () => void
}) {
  const { perfil } = useSessao()
  const chat = useChat()
  const eu = perfil?.id ?? ''
  const [filtro, setFiltro] = useState<FiltroConversas>('todas')
  const [busca, setBusca] = useState('')
  const [buscaFeita, setBuscaFeita] = useState('')
  const [buscaAberta, setBuscaAberta] = useState(false)
  const conversas = useConversas(eu, chat.pronto && eu !== '', filtro, buscaFeita)
  const itens = conversas.data?.pages.flatMap((p) => p.itens) ?? []
  const arquivadas = conversas.data?.pages[0]?.arquivadas ?? 0
  // SESSAO-68 (o dono, 02/12): a pasta diz quantas arquivadas têm mensagem não lida
  const arquivadasNaoLidas = conversas.data?.pages[0]?.arquivadasNaoLidas ?? 0
  const [novaConversa, setNovaConversa] = useState(false)
  const [novoCanal, setNovoCanal] = useState(false)
  // SESSAO-65: o "+" (novo grupo, explorar, novo canal de avisos)
  const [menuMais, setMenuMais] = useState<{ x: number; y: number } | null>(null)
  const [explorarAberto, setExplorarAberto] = useState(false)
  const [novoAviso, setNovoAviso] = useState(false)
  const notificar = useNotificacao()
  const podeCanalDeAvisos = pode(perfil, 'chat.canal_avisos.criar')
  // SESSAO-71 (o dono, 03/12): os grupos vazios ficam numa pasta à parte, só dele
  const veExcluidos = pode(perfil, 'chat.grupos_excluidos.ver')
  const clienteQuery = useQueryClient()
  // abrir pela pasta (lista filtrada): o resumo já está aqui — a conversa não relê
  function escolher(c: ConversaResumo) {
    if (filtro !== 'todas' || buscaFeita) clienteQuery.setQueryData(chaveConversa(eu, c.conversa_id), c)
    aoEscolher(c.conversa_id)
  }

  // P2: quem cria grupo sai da configuração (líder e admin sempre; os
  // demais só se o admin liberou) — a pergunta só vai ao servidor no clique
  async function pedirNovoGrupo() {
    if (pode(perfil, 'chat.grupo.criar_sempre')) return setNovoCanal(true)
    // SESSAO-76: sem a permissão de criar grupo, nem pergunta à configuração
    if (!pode(perfil, 'chat.grupo.criar'))
      return notificar({ titulo: 'Você não tem a permissão de criar grupo', descricao: 'Peça a um líder ou ao administrador.', tom: 'atencao' })
    try {
      const cfg = await lerConfigChat()
      if (cfg.pode_criar_grupo) setNovoCanal(true)
      else
        notificar({
          titulo: 'Criar grupo está liberado só para líderes e administradores',
          descricao: 'Peça a um líder para criar o grupo, ou ao administrador para liberar em Configurações → Chat.',
          tom: 'atencao',
        })
    } catch (e) {
      notificar({ titulo: 'Não deu para abrir', descricao: e instanceof Error ? e.message : undefined, tom: 'danificado' })
    }
  }
  // SESSAO-76c (B-029): o "Novo grupo" só aparece para quem pode criar AGORA — quem tem só a
  // permissão de criar depende da configuração (líderes e admins ou todos), lida no clique do "+"
  // (dado escondido só no clique: nenhuma leitura a mais ao abrir o chat)
  const criaSempre = pode(perfil, 'chat.grupo.criar_sempre')
  const podeCriar = pode(perfil, 'chat.grupo.criar')
  const configDoMenu = useQuery({
    queryKey: ['chat-config', 'criar-grupo'],
    queryFn: lerConfigChat,
    enabled: menuMais !== null && !criaSempre && podeCriar,
    staleTime: 60_000,
  })
  const mostraNovoGrupo = criaSempre || (podeCriar && configDoMenu.data?.pode_criar_grupo === true)
  const [menu, setMenu] = useState<{ conversa: ConversaResumo; x: number; y: number } | null>(null)
  const acoes = useAcoesDaConversa(eu, (id) => {
    if (id === selecionada) aoFecharConversa?.()
  })
  const semRede = useSemRede()

  // a busca vai ao servidor depois de uma pausa (uma leitura por intenção)
  useEffect(() => {
    const espera = setTimeout(() => setBuscaFeita(busca.trim()), 300)
    return () => clearTimeout(espera)
  }, [busca])

  function aoRolar(evento: UIEvent<HTMLUListElement>) {
    const alvo = evento.currentTarget
    const perto = alvo.scrollHeight - alvo.scrollTop - alvo.clientHeight < 80
    if (perto && conversas.hasNextPage && !conversas.isFetchingNextPage) void conversas.fetchNextPage()
  }

  // SESSAO-71: as duas pastas (Arquivadas e, para o super admin, Grupos excluídos)
  const vendoExcluidos = filtro === 'excluidos'
  const vendoPasta = filtro === 'arquivadas' || vendoExcluidos
  const vendoArquivadas = vendoPasta
  const fixadas = itens.filter((c) => c.fixada_em).length

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className={cn('flex flex-col gap-2 border-b border-borda', compacta ? 'p-2' : 'p-3')}>
        {vendoArquivadas ? (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setFiltro('todas')}
              aria-label="Voltar para todas as conversas"
              className="toque-seguro inline-flex h-toque-md w-toque-md items-center justify-center rounded-dm text-texto-suave hover:bg-superficie-sutil"
            >
              <ArrowLeft aria-hidden className="size-5" />
            </button>
            <p className="flex items-center gap-1.5 text-sm font-semibold text-texto">
              {vendoExcluidos ? (
                <>
                  <FolderX aria-hidden className="size-4" /> Grupos excluídos
                </>
              ) : (
                <>
                  <Archive aria-hidden className="size-4" /> Arquivadas
                </>
              )}
            </p>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <Botao variante="secundaria" tamanho="md" icone={<MessageSquarePlus />} onClick={() => setNovaConversa(true)}>
              Nova conversa
            </Botao>
            {/* SESSAO-65: novo grupo (P2), explorar e, para o admin, novo canal de avisos */}
            <Botao
              variante="secundaria"
              tamanho="md"
              icone={<Plus />}
              onClick={(e) => {
                const r = e.currentTarget.getBoundingClientRect()
                setMenuMais({ x: r.left, y: r.bottom + 4 })
              }}
              aria-label="Novo grupo, explorar e canais"
              aria-haspopup="menu"
              title="Novo grupo, explorar e canais"
              className="w-toque-md px-0"
            />
            <span className="ml-auto flex items-center gap-1">
              <Link
                to="/inicio/chat/favoritas"
                aria-label="Mensagens favoritas"
                title="Mensagens favoritas"
                className="toque-seguro inline-flex h-toque-md w-toque-md items-center justify-center rounded-dm text-texto-suave hover:bg-superficie-sutil"
              >
                <Star aria-hidden className="size-5" />
              </Link>
              <button
                type="button"
                onClick={() => {
                  setBuscaAberta((b) => !b)
                  setBusca('')
                }}
                aria-label="Buscar conversa"
                aria-pressed={buscaAberta}
                className="toque-seguro inline-flex h-toque-md w-toque-md items-center justify-center rounded-dm text-texto-suave hover:bg-superficie-sutil"
              >
                <Search aria-hidden className="size-5" />
              </button>
            </span>
          </div>
        )}
        {buscaAberta && !vendoArquivadas && (
          <div className="relative">
            <label htmlFor="chat-busca-conversas" className="sr-only">
              Buscar conversa pelo nome
            </label>
            <input
              id="chat-busca-conversas"
              type="search"
              autoFocus
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  e.preventDefault() // SESSAO-67 (auditoria): o balão do chat não fecha junto
                  setBusca('')
                  setBuscaAberta(false)
                }
              }}
              placeholder="Nome da conversa ou da pessoa"
              className="min-h-toque-md w-full rounded-dm border border-borda-forte bg-superficie px-3 pr-10 text-base text-texto placeholder:text-texto-suave"
            />
            {busca && (
              <button
                type="button"
                onClick={() => setBusca('')}
                aria-label="Limpar a busca"
                className="absolute top-1/2 right-0 inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-dm text-texto-suave"
              >
                <X aria-hidden className="size-4" />
              </button>
            )}
          </div>
        )}
        {!vendoArquivadas && (
          <div role="group" aria-label="Filtrar conversas" className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-0.5">
            {FILTROS.map((f) => (
              <button
                key={f.valor}
                type="button"
                aria-pressed={filtro === f.valor}
                onClick={() => setFiltro(f.valor)}
                className={cn(
                  // SESSAO-67 (auditoria): alvo de toque de 44 px
                  'inline-flex min-h-toque-md shrink-0 items-center rounded-full border px-3 text-sm whitespace-nowrap',
                  filtro === f.valor
                    ? 'border-acao-ativa bg-acao font-semibold text-acao-texto'
                    : 'border-borda bg-superficie text-texto-suave hover:bg-superficie-sutil',
                )}
              >
                {f.rotulo}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* SESSAO-66 (P18): o convite discreto para os avisos com o sistema fechado */}
      {!semRede && <ConviteAvisos />}
      {semRede && (
        <p role="status" className="flex items-center gap-2 border-b border-atencao-borda bg-atencao-fundo px-3 py-1.5 text-xs font-medium text-atencao-texto">
          <WifiOff aria-hidden className="size-4 shrink-0" />
          Sem internet — a lista volta a se atualizar sozinha quando a conexão voltar.
        </p>
      )}
      {vendoExcluidos && (
        <p className="border-b border-borda bg-superficie-sutil px-3 py-1.5 text-xs text-texto">
          Grupos que ninguém mais tem na lista. Só você vê, e só para ler.
        </p>
      )}
      <ul
        onScroll={aoRolar}
        aria-label={vendoExcluidos ? 'Grupos excluídos' : vendoArquivadas ? 'Conversas arquivadas' : 'Conversas'}
        className="min-h-0 flex-1 overflow-y-auto"
      >
        {(conversas.isPending || !chat.pronto) && (
          <li className="px-3 py-6 text-center text-sm text-texto-suave">
            {conversas.fetchStatus === 'paused'
              ? 'Sem internet: as conversas aparecem quando a conexão voltar.'
              : 'Carregando conversas…'}
          </li>
        )}
        {conversas.isError && (
          <li className="flex flex-col items-center gap-2 px-3 py-6 text-center">
            <span className="text-sm text-danificado-texto">{conversas.error.message}</span>
            <Botao variante="secundaria" onClick={() => void conversas.refetch()}>
              Tentar de novo
            </Botao>
          </li>
        )}
        {!conversas.isPending && !conversas.isError && itens.length === 0 && (
          <li className="px-3 py-8 text-center text-sm text-texto-suave">
            {buscaFeita
              ? 'Nenhuma conversa com esse nome.'
              : vendoExcluidos
                ? 'Nenhum grupo excluído.'
                : vendoArquivadas
                ? 'Nenhuma conversa arquivada.'
                : filtro === 'todas'
                  ? 'Nenhuma conversa ainda. Toque em “Nova conversa”.'
                  : 'Nenhuma conversa neste filtro.'}
          </li>
        )}
        {/* SESSAO-68: a pasta no TOPO (como no WhatsApp — com 7 por página, no fim
            ela sumia atrás do "Ver mais"); o número é quantas têm não lida */}
        {filtro === 'todas' && !buscaFeita && arquivadas > 0 && (
          <li>
            <button
              type="button"
              onClick={() => setFiltro('arquivadas')}
              aria-label={
                arquivadasNaoLidas > 0
                  ? `Arquivadas — ${arquivadasNaoLidas} com mensagem não lida`
                  : 'Arquivadas'
              }
              className="flex min-h-toque-lg w-full items-center gap-3 px-3 text-left text-sm text-texto-suave hover:bg-superficie-sutil"
            >
              <span className="inline-flex size-10 items-center justify-center">
                <Archive aria-hidden className="size-5" />
              </span>
              <span className="flex-1 font-medium">Arquivadas</span>
              {arquivadasNaoLidas > 0 && (
                <span className="inline-flex min-w-6 items-center justify-center rounded-full bg-superficie-sutil px-1.5 text-xs font-semibold text-texto tabular-nums">
                  {rotuloContagem(arquivadasNaoLidas)}
                </span>
              )}
            </button>
          </li>
        )}
        {/* SESSAO-71: a pasta dos grupos vazios — só o super admin (o banco confere de novo) */}
        {filtro === 'todas' && !buscaFeita && veExcluidos && !conversas.isPending && (
          <li>
            <button
              type="button"
              onClick={() => setFiltro('excluidos')}
              className="flex min-h-toque-lg w-full items-center gap-3 px-3 text-left text-sm text-texto-suave hover:bg-superficie-sutil"
            >
              <span className="inline-flex size-10 items-center justify-center">
                <FolderX aria-hidden className="size-5" />
              </span>
              <span className="flex-1 font-medium">Grupos excluídos</span>
            </button>
          </li>
        )}
        {itens.map((c, i) => (
          <LinhaConversa
            key={c.conversa_id}
            conversa={c}
            eu={eu}
            ativa={c.conversa_id === selecionada}
            separarFixadas={fixadas > 0 && i === fixadas}
            aoEscolher={() => escolher(c)}
            // SESSAO-71: o vazio do super admin não tem menu (só leitura)
            aoAbrirMenu={(x, y) => !c.so_leitura && setMenu({ conversa: c, x, y })}
          />
        ))}
        {conversas.hasNextPage && (
          <li className="p-2">
            <Botao
              variante="fantasma"
              tamanho="md"
              larguraTotal
              carregando={conversas.isFetchingNextPage}
              onClick={() => void conversas.fetchNextPage()}
            >
              Ver mais conversas
            </Botao>
          </li>
        )}
      </ul>

      <MenuDeAcoes
        aberto={menu !== null}
        ancora={menu}
        rotulo={`Opções da conversa ${menu?.conversa.titulo ?? ''}`}
        itens={menu ? acoes.itensDoMenu(menu.conversa) : []}
        aoFechar={() => setMenu(null)}
      />
      {acoes.modais}
      <ModalNovaConversa eu={eu} aberto={novaConversa} aoFechar={() => setNovaConversa(false)} aoAbrir={aoEscolher} />
      <ModalNovoGrupo eu={eu} aberto={novoCanal} aoFechar={() => setNovoCanal(false)} aoCriar={aoEscolher} />
      <ModalNovoCanalAvisos eu={eu} aberto={novoAviso} aoFechar={() => setNovoAviso(false)} aoCriar={aoEscolher} />
      <ModalExplorar eu={eu} aberto={explorarAberto} aoFechar={() => setExplorarAberto(false)} aoAbrir={aoEscolher} />
      <MenuDeAcoes
        aberto={menuMais !== null}
        ancora={menuMais}
        rotulo="Novo grupo, explorar e canais"
        itens={[
          ...(mostraNovoGrupo ? [{ rotulo: 'Novo grupo', icone: <Hash />, aoEscolher: () => void pedirNovoGrupo() }] : []),
          { rotulo: 'Explorar grupos e canais', icone: <Compass />, aoEscolher: () => setExplorarAberto(true) },
          ...(podeCanalDeAvisos ? [{ rotulo: 'Novo canal de avisos', icone: <Megaphone />, aoEscolher: () => setNovoAviso(true) }] : []),
        ]}
        aoFechar={() => setMenuMais(null)}
      />
    </div>
  )
}

function LinhaConversa({
  conversa: c,
  eu,
  ativa,
  separarFixadas,
  aoEscolher,
  aoAbrirMenu,
}: {
  conversa: ConversaResumo
  eu: string
  ativa: boolean
  separarFixadas: boolean
  aoEscolher: () => void
  aoAbrirMenu: (x: number, y: number) => void
}) {
  const digitando = textoDeQuemDigita(useQuemDigita(c.conversa_id), c.tipo === 'particular')
  const segurar = useRef<{ t: ReturnType<typeof setTimeout>; x: number; y: number; abriu: boolean } | null>(null)
  const titulo = c.titulo ?? 'Conta excluída'
  const silenciada = estaSilenciada(c)
  const textoPrevia = previaDoTipo({
    tipo: c.ultima_tipo,
    texto: c.ultima_previa,
    previaDados: c.ultima_previa_dados,
    apagada: c.ultima_apagada,
  })
  const previa = previaDaConversa({
    tipo: c.tipo,
    texto: c.ultima_id === null ? null : textoPrevia,
    autorId: c.ultima_autor_id,
    autorNome: c.ultima_autor_nome,
    eu,
    semAutor: c.ultima_tipo === 'sistema' || c.ultima_apagada === true,
  })
  const temMencao = (c.mencoes_nao_lidas ?? 0) > 0
  const naoLida = c.nao_lidas > 0 || c.marcada_nao_lida
  // SESSAO-71: excluído (na lista de quem estava) ou vazio (na pasta do super admin)
  const excluida = Boolean(c.excluida_em) && !c.so_leitura
  const textoLinha = excluida
    ? 'Grupo excluído'
    : c.so_leitura
      ? c.excluida_em
        ? `Excluído por ${c.excluida_por_nome ?? 'alguém'} em ${quandoExcluiu(c.excluida_em)}`
        : c.ultima_id !== null && previa
          ? `Todos saíram · ${previa}`
          : 'Todos saíram'
      : previa

  function aoApertar(e: EventoPonteiro<HTMLButtonElement>) {
    if (e.pointerType !== 'touch') return
    const x = e.clientX
    const y = e.clientY
    segurar.current = {
      x,
      y,
      abriu: false,
      t: setTimeout(() => {
        if (segurar.current) segurar.current.abriu = true
        aoAbrirMenu(x, y)
      }, TEMPO_SEGURAR_MS),
    }
  }
  function cancelarSegurar() {
    if (segurar.current) clearTimeout(segurar.current.t)
  }

  return (
    <li className={cn('group relative', separarFixadas && 'border-t-4 border-t-superficie-sutil')}>
      <button
        type="button"
        onClick={() => {
          if (segurar.current?.abriu) {
            segurar.current = null
            return
          }
          aoEscolher()
        }}
        onContextMenu={(e) => {
          e.preventDefault()
          aoAbrirMenu(e.clientX, e.clientY)
        }}
        onPointerDown={aoApertar}
        onPointerUp={cancelarSegurar}
        onPointerCancel={cancelarSegurar}
        onPointerMove={(e) => {
          const s = segurar.current
          if (s && (Math.abs(e.clientX - s.x) > 8 || Math.abs(e.clientY - s.y) > 8)) cancelarSegurar()
        }}
        aria-current={ativa ? 'true' : undefined}
        aria-label={excluida ? `${titulo} — grupo excluído` : undefined}
        className={cn(
          'flex w-full min-h-toque-lg items-center gap-3 border-b border-borda py-2.5 pr-12 pl-3 text-left transition-colors select-none hover:bg-superficie-sutil',
          ativa && 'border-l-4 border-l-acao-ativa bg-superficie-sutil pl-2',
        )}
      >
        <span className={cn('relative shrink-0', excluida && 'opacity-50')}>
          <AvatarChat tipo={c.tipo} nome={titulo} foto={c.foto_caminho} />
          {/* SESSAO-68: online (verde) / ausente (amarelo) — o mesmo tempo de "ausente" da plataforma */}
          {c.tipo === 'particular' && <BolinhaPresenca usuarioId={c.outro_id} />}
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="flex items-baseline justify-between gap-2">
            <span
              className={cn(
                'min-w-0 flex-1 truncate text-sm',
                excluida ? 'font-medium text-texto-suave' : naoLida ? 'font-bold text-texto' : 'font-medium text-texto',
              )}
            >
              {titulo}
            </span>
            <span className={cn('shrink-0 text-xs tabular-nums', naoLida && !silenciada ? 'font-semibold text-texto' : 'text-texto-suave')}>
              {horaNaLista(c.atividade_em)}
            </span>
          </span>
          <span className="flex items-center gap-1.5">
            <span
              className={cn(
                'min-w-0 flex-1 truncate text-xs',
                digitando ? 'font-medium text-perfeito-texto' : 'text-texto-suave',
                excluida && 'italic',
              )}
            >
              {digitando ?? (textoLinha || ' ')}
            </span>
            {silenciada && <BellOff aria-label="Silenciada" className="size-3.5 shrink-0 text-texto-suave" />}
            {c.fixada_em && <Pin aria-label="Fixada" className="size-3.5 shrink-0 text-texto-suave" />}
            {temMencao && (
              <span
                aria-label="Menção a você"
                className="inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-info-forte text-white"
              >
                <AtSign aria-hidden className="size-3.5" />
              </span>
            )}
            {c.nao_lidas > 0 ? (
              <span
                className={cn(
                  'inline-flex min-w-5 shrink-0 items-center justify-center rounded-full px-1.5 text-xs font-semibold tabular-nums',
                  silenciada ? 'bg-grafite-600 text-white' /* SESSAO-67 (auditoria): contraste ≥ 4,5:1 */ : 'bg-danificado-forte text-white',
                )}
                aria-label={`${rotuloContagem(c.nao_lidas)} não lida${c.nao_lidas === 1 ? '' : 's'}`}
              >
                {rotuloContagem(c.nao_lidas)}
              </span>
            ) : (
              c.marcada_nao_lida && (
                <span aria-label="Marcada como não lida" className="size-3 shrink-0 rounded-full bg-danificado-forte" />
              )
            )}
          </span>
        </span>
      </button>
      {!c.so_leitura && (
      <button
        type="button"
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect()
          aoAbrirMenu(r.left - 200, r.bottom)
        }}
        aria-label={`Opções da conversa ${titulo}`}
        aria-haspopup="menu"
        className="absolute top-1/2 right-0.5 inline-flex size-11 -translate-y-1/2 items-center justify-center rounded-dm text-texto-suave opacity-100 hover:bg-superficie focus-visible:opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
      >
        <EllipsisVertical aria-hidden className="size-4" />
      </button>
      )}
    </li>
  )
}
