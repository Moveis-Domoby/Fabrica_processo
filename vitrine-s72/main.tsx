/* eslint-disable react-refresh/only-export-components -- vitrine de desenvolvimento: um arquivo de entrada só */
/**
 * VITRINE DA SESSAO-72 — os recursos DENTRO da chamada, com mídia de verdade
 * (o servidor LiveKit LOCAL em modo de desenvolvimento) e tudo o mais falso:
 *   · o banco e a função das chamadas: os da vitrine das chamadas (entre abas);
 *   · a gravação: o "Google Drive + n8n" falso que grava o arquivo no disco
 *     da mesa (vitrine-s64/servidorGoogleFalso.ts, porta 8764);
 *   · o chat: o banco de mentira da vitrine do chat (o mesmo da SESSAO-71) —
 *     só na aba do Wellington (?quem=wellington), que administra o grupo
 *     "Montagem — turno da manhã" (o mesmo número nas duas vitrines);
 *   · silenciar e tirar da chamada: a API de administração do servidor LOCAL
 *     (pela passagem /lk da vitrine), com a mesma função da `chat-chamada`.
 *
 *   npx vite build --config vite.vitrine72.config.ts
 *   npx vite preview --config vite.vitrine72.config.ts --port 5172 --strictPort
 *   → /?quem=wellington  ·  /?quem=bia  ·  /?quem=caio   (?tema=grafite)
 *
 * Só para a mesa: não entra no site (o `vite build` do site usa vite.config.ts).
 */
import '../vitrine-s63/midiaFalsa'
import { StrictMode, useMemo } from 'react'
import type { ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Link, Route, Routes } from 'react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import '@fontsource-variable/inter/wght.css'
import '@fontsource/poppins/latin-500.css'
import '@fontsource/poppins/latin-600.css'
import '@fontsource/poppins/latin-700.css'
import './estilos.css'
import { ContextoSessao } from '@/autenticacao/sessao-contexto'
import type { EstadoSessao } from '@/autenticacao/sessao-contexto'
import type { Perfil } from '@/autenticacao/tipos'
import { ProvedorNotificacao } from '@/componentes/ui'
import { ProvedorChat } from '@/chat/ProvedorChat'
import { BalaoChat } from '@/chat/BalaoChat'
import { Chat } from '@/paginas/Chat'
import { definirRecursos } from '@/chat/recursos'
import { ProvedorChamadas } from '@/chat/chamadas/ProvedorChamadas'
import { BotoesChamada } from '@/chat/chamadas/BotoesChamada'
import { AvatarChat } from '@/chat/componentes/AvatarChat'
import { trocarServicoGravacao } from '@/chat/chamadas/gravacao/servico'
import { forcarWebm } from '@/chat/chamadas/gravacao/regras'
import type { PedidoChamada, ServicoChamadas } from '@/chat/chamadas/servico'
import { moderarNoLiveKit } from '../supabase/functions/chat-chamada/nucleo'
import { EU } from '../vitrine-s71/dados'
import { CONVERSAS, PESSOAS, criarServicoFalso } from '../vitrine-s63/servicoFalso'
import { criarServicoGravacaoFalso } from '../vitrine-s64/servicoGravacaoFalso'

// o Wellington (o "eu" da vitrine do chat) entra no grupo das chamadas e administra
PESSOAS.wellington = { id: EU, nome: 'Wellington Prado' }
const grupo = CONVERSAS.find((c) => c.conversa_id === 2)!
if (!grupo.membros.includes('wellington')) grupo.membros.unshift('wellington')
const ADMINISTRA_O_GRUPO = new Set(['wellington'])

const params = new URLSearchParams(location.search)
const quem = params.get('quem') ?? 'wellington'
const eu = PESSOAS[quem] ?? PESSOAS.wellington
const comChat = quem === 'wellington'

const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } })
definirRecursos(cliente, { chamadas: true, gravacao: true, avisos: true })
trocarServicoGravacao(criarServicoGravacaoFalso(quem, { planoB: false }))
// ?formato=webm: obriga o caminho do WebM (o MP4 é o padrão)
forcarWebm(params.get('formato') === 'webm')

/** O serviço das chamadas da vitrine + moderar pela API do servidor LOCAL (como a função faz). */
function servicoComModeracao(): ServicoChamadas {
  const base = criarServicoFalso(quem)
  const pedir = async (p: PedidoChamada) => {
    if (p.acao !== 'silenciar' && p.acao !== 'silenciar_todos' && p.acao !== 'remover') {
      return (base.pedir as (x: PedidoChamada) => Promise<unknown>)(p)
    }
    // a regra do banco (plt_fn_chat_chamada_moderar): só quem administra o grupo
    if (!ADMINISTRA_O_GRUPO.has(quem)) throw new Error('Só quem administra o grupo pode fazer isso.')
    const sala = `plt-chamada-${p.chamada_id}`
    const outros = Object.values(PESSOAS).map((x) => x.id).filter((id) => id !== eu.id)
    const alvos = p.acao === 'silenciar_todos' ? outros : [p.alvo]
    const r = await moderarNoLiveKit(
      { url: `${location.origin}/lk`, chave: 'devkey', segredo: 'secret' },
      { conferirToken: async () => null, rpc: async () => ({ data: null, error: null }), livekit: null },
      p.acao,
      sala,
      alvos,
    )
    if (r.status !== 200) throw new Error((r.corpo as { erro: string }).erro)
    return r.corpo
  }
  // SESSAO-72b: a conferência da reprise e o registro do motivo (da 85) passam direto
  return { ...base, pedir: pedir as ServicoChamadas['pedir'] }
}

const sessao: EstadoSessao = {
  carregando: false,
  sessao: null,
  perfil: {
    id: eu.id,
    nome: eu.nome,
    usuario: quem,
    email: '',
    telefone: null,
    matricula: '1',
    papel: 'operador',
    super_admin: false,
    senha_padrao: false,
    ativo: true,
    arquivado_em: null,
    tema: params.get('tema') ?? 'claro',
    foto_caminho: null,
    modulos: ['fabrica'],
  } as unknown as Perfil,
  vinculos: [],
  ehLider: false,
  recarregarPerfil: async () => undefined,
  sair: async () => undefined,
}

function tituloDe(c: (typeof CONVERSAS)[number]) {
  if (c.tipo !== 'particular') return c.nome ?? ''
  const outro = c.membros.find((m) => m !== quem) ?? ''
  return PESSOAS[outro]?.nome ?? ''
}

function Conversas() {
  const minhas = CONVERSAS.filter((c) => c.membros.includes(quem))
  return (
    <ul className="flex flex-col gap-2">
      {minhas.map((c) => (
        <li key={c.conversa_id} className="flex items-center gap-2 rounded-dm border border-borda bg-superficie px-3 py-2">
          <AvatarChat tipo={c.tipo as 'canal' | 'particular' | 'avisos'} nome={tituloDe(c)} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-texto">{tituloDe(c)}</p>
            <p className="truncate text-xs text-texto-suave">
              {c.tipo === 'particular' ? 'Conversa particular' : c.tipo === 'avisos' ? 'Avisos (sem chamada)' : `${c.membros.length} pessoas`}
            </p>
          </div>
          <BotoesChamada
            conversa={{
              conversa_id: c.conversa_id,
              tipo: c.tipo,
              titulo: tituloDe(c),
              foto_caminho: null,
              pode_ligar: c.tipo !== 'avisos',
              chamadas: 'todos',
            }}
          />
        </li>
      ))}
    </ul>
  )
}

function Casca({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-fundo">
      <header className="flex flex-wrap items-center gap-3 bg-grafite-700 px-4 py-2 text-white">
        <span className="font-semibold">Vitrine das chamadas · você é {eu.nome}</span>
        <nav className="flex gap-2 text-sm">
          <Link className="rounded bg-grafite-800 px-2 py-1" to={`/?${params}`}>
            Conversas
          </Link>
          {comChat && (
            <Link className="rounded bg-grafite-800 px-2 py-1" to={`/inicio/chat?c=2&${params}`}>
              Chat do grupo
            </Link>
          )}
        </nav>
      </header>
      <main className="mx-auto max-w-xl p-4">{children}</main>
    </div>
  )
}

function Vitrine() {
  const servico = useMemo(() => servicoComModeracao(), [])
  const rotas = (
    <Casca>
      <Routes>
        <Route path="/" element={<Conversas />} />
        <Route path="/inicio/chat" element={<Chat />} />
      </Routes>
      {comChat && <BalaoChat />}
    </Casca>
  )
  return (
    <ContextoSessao.Provider value={sessao}>
      <ProvedorNotificacao>
        <ProvedorChamadas servico={servico}>{comChat ? <ProvedorChat eu={EU}>{rotas}</ProvedorChat> : rotas}</ProvedorChamadas>
      </ProvedorNotificacao>
    </ContextoSessao.Provider>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={cliente}>
      <BrowserRouter>
        <Vitrine />
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
)
