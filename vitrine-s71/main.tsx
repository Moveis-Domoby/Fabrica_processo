/* eslint-disable react-refresh/only-export-components -- a vitrine é uma página solta (sem recarga a quente de componentes) */
/**
 * SESSAO-71: excluir grupo, o grupo excluído na lista, a pasta "Grupos excluídos" do super admin e os avisos de 5 s
 *   (npx vite --config vite.vitrine71.config.ts --port 5171 --strictPort; ?papel=super · ?papel=admin · ?tema=grafite).
 *
 * SESSAO-69: a vitrine das correções do primeiro teste do dono (npx vite --config vite.vitrine69.config.ts --port 5169;
 *   ?casca=real = a tela dentro da casca DE VERDADE da plataforma — menu, barra, bolinhas —
 *   para medir a altura do chat; ?links=falham = os links do armário falham; window.ultimoEnvio = o último arquivo enviado).
 *
 * SESSAO-68: a vitrine das decisões do dono (npx vite --config vite.vitrine68.config.ts --port 5168;
 *   ?recursos=ligados · ?contas=ok · ?papel=admin · /configuracoes/chat).
 *
 * A VITRINE da junção (SESSAO-66, sobre a dos grupos da SESSAO-65): as chamadas e a gravação na linha do tempo, o convite dos avisos e Meu Perfil → Avisos do chat; e, como antes, os grupos, canais de avisos e enquetes: as telas de verdade (`src/chat`, a
 * página do chat e as favoritas) com o banco de mentira (`supabaseFalso.ts`)
 * e uma sessão só de desenho. Serve para ver e fotografar em 375/768/1280 sem
 * tocar no banco de produção. Também serve às frentes de arquivos, emojis e
 * grupos para ver os encaixes ligados.
 *
 *   npx vite --config vite.vitrine66.config.ts --port 5166 (?papel=admin = o administrador)
 *   /inicio/chat · /inicio/chat?c=2 · /inicio/chat/favoritas · /balao
 */
import { StrictMode } from 'react'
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
import { ChatFavoritas } from '@/paginas/ChatFavoritas'
import { ConfigChat } from '@/paginas/ConfigChat'
import { ContextoChamadas } from '@/chat/chamadas/contexto'
import type { EstadoChamadas } from '@/chat/chamadas/contexto'
import { SecaoAvisosDoChat } from '@/chat/notificacoes/AvisosDoChat'
import { EU } from './dados'
import { papel, recursosIniciais, superAdmin } from './supabaseFalso'
// SESSAO-68 (portão): o roteiro do navegador em fases (window.roteiro68)
import './roteiro'
import { definirRecursos } from '@/chat/recursos'
import { Layout } from '@/componentes/Layout'

const sessao: EstadoSessao = {
  carregando: false,
  sessao: null,
  perfil: { id: EU, nome: 'Wellington Prado', usuario: 'wellington', email: '', telefone: null, matricula: '1', papel, super_admin: superAdmin, senha_padrao: false, ativo: true, arquivado_em: null, tema: new URLSearchParams(location.search).get('tema') ?? 'claro', foto_caminho: null, modulos: ['fabrica'] } as unknown as Perfil,
  vinculos: [],
  ehLider: papel === 'lider',
  recarregarPerfil: async () => undefined,
  sair: async () => undefined,
}

function Casca({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-fundo p-2 sm:p-4">
      <nav className="mb-2 flex gap-3 text-xs text-texto-fraco" aria-label="Vitrine">
        <span className="font-semibold">Vitrine do chat (dados de mentira)</span>
        <Link to="/inicio/chat">Chat</Link>
        <Link to="/inicio/chat/favoritas">Favoritas</Link>
        <Link to="/balao">Balão</Link>
        <Link to="/inicio/meu-perfil">Meu Perfil</Link>
      </nav>
      {children}
    </div>
  )
}

// SESSAO-66: as chamadas de mentira — os botões da linha do tempo só registram
// o pedido no console da aba (a vitrine das chamadas de verdade é a da SESSAO-63)
const registrar = (o: string) => (...a: unknown[]) => console.info('[vitrine] ' + o, ...a)
const chamadasFalsas = {
  eu: EU,
  chamada: null,
  recebendo: null,
  vivas: new Map(),
  ligar: registrar('ligar'),
  atender: registrar('atender'),
  recusar: registrar('recusar'),
  encerrar: registrar('encerrar'),
  entrarNaViva: registrar('entrarNaViva'),
  entrarPorId: registrar('entrarPorId'),
  recusarPorId: registrar('recusarPorId'),
  minimizar: registrar('minimizar'),
  falhou: registrar('falhou'),
} as unknown as EstadoChamadas

const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } })
// SESSAO-68: as três chaves do chat vêm na abertura do app — aqui, da URL (?recursos=ligados)
definirRecursos(cliente, recursosIniciais)

const cascaReal = new URLSearchParams(location.search).get('casca') === 'real'
const rotas = (
  <Routes>
    <Route path="/inicio/chat" element={<Chat />} />
    <Route path="/inicio/chat/favoritas" element={<ChatFavoritas />} />
    <Route path="/configuracoes/chat" element={<ConfigChat />} />
    <Route path="/inicio/meu-perfil" element={<div className="mx-auto max-w-3xl"><SecaoAvisosDoChat /></div>} />
    <Route
      path="*"
      element={
        <div className="flex min-h-[80dvh] flex-col gap-3 rounded-dm-lg border border-borda bg-superficie p-4">
          <h1 className="font-semibold text-texto">Uma tela qualquer da plataforma</h1>
          <p className="text-sm text-texto-suave">O balão do chat fica no canto; toque nele para abrir.</p>
        </div>
      }
    />
  </Routes>
)

createRoot(document.getElementById('root')!).render(
  cascaReal ? (
    <StrictMode>
      <QueryClientProvider client={cliente}>
        <BrowserRouter>
          <ContextoSessao.Provider value={sessao}>
            <ProvedorNotificacao>
              <ContextoChamadas.Provider value={chamadasFalsas}>
                <Layout>{rotas}</Layout>
              </ContextoChamadas.Provider>
            </ProvedorNotificacao>
          </ContextoSessao.Provider>
        </BrowserRouter>
      </QueryClientProvider>
    </StrictMode>
  ) :
  <StrictMode>
    <QueryClientProvider client={cliente}>
      <BrowserRouter>
        <ContextoSessao.Provider value={sessao}>
          <ProvedorNotificacao>
            <ContextoChamadas.Provider value={chamadasFalsas}>
            <ProvedorChat eu={EU}>
              <Casca>
                <Routes>
                  <Route path="/inicio/chat" element={<Chat />} />
                  <Route path="/inicio/chat/favoritas" element={<ChatFavoritas />} />
                  <Route path="/configuracoes/chat" element={<ConfigChat />} />
                  <Route path="/inicio/meu-perfil" element={<div className="mx-auto max-w-3xl"><SecaoAvisosDoChat /></div>} />
                  <Route
                    path="*"
                    element={
                      <div className="flex min-h-[80dvh] flex-col gap-3 rounded-dm-lg border border-borda bg-superficie p-4">
                        <h1 className="font-semibold text-texto">Uma tela qualquer da plataforma</h1>
                        <p className="text-sm text-texto-suave">O balão do chat fica no canto; toque nele para abrir.</p>
                      </div>
                    }
                  />
                </Routes>
                <BalaoChat />
              </Casca>
            </ProvedorChat>
            </ContextoChamadas.Provider>
          </ProvedorNotificacao>
        </ContextoSessao.Provider>
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
)
