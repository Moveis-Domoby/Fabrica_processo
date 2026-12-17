/* eslint-disable react-refresh/only-export-components -- vitrine de desenvolvimento: um arquivo de entrada só */
/**
 * VITRINE DA SESSAO-63 (só no servidor de desenvolvimento — ver servicoFalso.ts).
 * Abra /vitrine-s63/index.html?quem=ana numa aba e ?quem=bia noutra (e
 * ?quem=caio para o grupo). Os botões de chamada, a janela "recebendo", a tela
 * da chamada e a janelinha minimizada são OS DE VERDADE; só o banco e a função
 * são falsos (entre abas), e a mídia vai pelo servidor LiveKit local.
 */
import './midiaFalsa'
import { StrictMode, useMemo } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter, Link, Route, Routes } from 'react-router'
import '@fontsource-variable/inter/wght.css'
import '@fontsource/poppins/latin-600.css'
import '../src/estilos/global.css'
import { ProvedorNotificacao } from '../src/componentes/ui'
import { ContextoSessao } from '../src/autenticacao/sessao-contexto'
import type { EstadoSessao } from '../src/autenticacao/sessao-contexto'
import { ProvedorChamadas } from '../src/chat/chamadas/ProvedorChamadas'
import { BotoesChamada } from '../src/chat/chamadas/BotoesChamada'
import { AvatarChat } from '../src/chat/componentes/AvatarChat'
import { CONVERSAS, PESSOAS, criarServicoFalso } from './servicoFalso'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { definirRecursos } from '../src/chat/recursos'
import { acertarRelogio } from '../src/chat/canais'

// SESSAO-85: a hora do "servidor" (na vitrine, a deste computador) — a conferência dos 45 s usa
acertarRelogio(Date.now())

// SESSAO-68: as chamadas só montam com a chave "Chamadas" ligada (Configurações → Chat);
// a vitrine liga as três (o app recebe isto na abertura). ?tablet=1 = a conta do tablet do setor.
const clienteQuery = new QueryClient()
definirRecursos(clienteQuery, { chamadas: true, gravacao: true, avisos: true })
const souTablet = new URLSearchParams(location.search).get('tablet') === '1'
// ?tabletDe=caio: o Caio é a conta do tablet do setor (como o banco: ninguém liga para ele em particular)
const contaTablet = new URLSearchParams(location.search).get('tabletDe')

const quem = new URLSearchParams(location.search).get('quem') ?? 'ana'
const eu = PESSOAS[quem] ?? PESSOAS.ana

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
            conversa={{ conversa_id: c.conversa_id, tipo: c.tipo, titulo: tituloDe(c), foto_caminho: null, pode_ligar: c.tipo !== 'avisos' && !(c.tipo === 'particular' && contaTablet !== null && c.membros.includes(contaTablet)), chamadas: 'todos' }}
          />
        </li>
      ))}
    </ul>
  )
}

function OutraTela() {
  return (
    <div className="rounded-dm border border-borda bg-superficie p-4 text-sm text-texto">
      <p className="font-semibold">Outra tela da plataforma</p>
      <p className="mt-1 text-texto-suave">A chamada continua na janelinha: dá para arrastar, voltar à tela cheia ou sair.</p>
      <p className="mt-3 h-[60vh] rounded-dm bg-superficie-sutil p-3">Conteúdo da tela…</p>
    </div>
  )
}

function Vitrine() {
  const servico = useMemo(() => criarServicoFalso(quem), [])
  const sessao = useMemo(
    () =>
      ({
        carregando: false,
        sessao: null,
        perfil: { id: eu.id, nome: eu.nome, papel: 'operador', conta_tablet: souTablet },
        vinculos: [],
        ehLider: false,
        recarregarPerfil: async () => undefined,
        sair: async () => undefined,
      }) as unknown as EstadoSessao,
    [],
  )
  return (
    <ContextoSessao.Provider value={sessao}>
      <ProvedorNotificacao>
        <HashRouter>
          <ProvedorChamadas servico={servico}>
            <div className="min-h-dvh bg-fundo">
              <header className="flex flex-wrap items-center gap-3 bg-grafite-700 px-4 py-2 text-white">
                <span className="font-semibold">Vitrine das chamadas · você é {eu.nome}</span>
                <nav className="flex gap-2 text-sm">
                  <Link className="rounded bg-grafite-800 px-2 py-1" to="/">Conversas</Link>
                  <Link className="rounded bg-grafite-800 px-2 py-1" to="/outra-tela">Outra tela</Link>
                  {/* SESSAO-85: a reprise do canal depois de uma queda de internet */}
                  <button
                    type="button"
                    className="rounded bg-grafite-800 px-2 py-1"
                    onClick={() => (window as unknown as { quedaEVolta: () => void }).quedaEVolta()}
                  >
                    Simular queda e volta da internet
                  </button>
                </nav>
              </header>
              <main className="mx-auto max-w-xl p-4">
                <Routes>
                  <Route path="/" element={<Conversas />} />
                  <Route path="/outra-tela" element={<OutraTela />} />
                </Routes>
              </main>
            </div>
          </ProvedorChamadas>
        </HashRouter>
      </ProvedorNotificacao>
    </ContextoSessao.Provider>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={clienteQuery}>
      <Vitrine />
    </QueryClientProvider>
  </StrictMode>,
)
