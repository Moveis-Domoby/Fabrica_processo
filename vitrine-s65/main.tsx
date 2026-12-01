/* eslint-disable react-refresh/only-export-components -- a vitrine é uma página solta (sem recarga a quente de componentes) */
/**
 * A VITRINE dos grupos, canais de avisos e enquetes (SESSAO-65, sobre a da SESSAO-60): as telas de verdade (`src/chat`, a
 * página do chat e as favoritas) com o banco de mentira (`supabaseFalso.ts`)
 * e uma sessão só de desenho. Serve para ver e fotografar em 375/768/1280 sem
 * tocar no banco de produção. Também serve às frentes de arquivos, emojis e
 * grupos para ver os encaixes ligados.
 *
 *   npx vite --config vite.vitrine65.config.ts --port 5165 (?papel=admin = o administrador)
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
import { EU } from './dados'
import { papel } from './supabaseFalso'

const sessao: EstadoSessao = {
  carregando: false,
  sessao: null,
  perfil: { id: EU, nome: 'Wellington Prado', papel, ativo: true, foto_caminho: null } as unknown as Perfil,
  vinculos: [],
  ehLider: true,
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
      </nav>
      {children}
    </div>
  )
}

const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } })

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={cliente}>
      <BrowserRouter>
        <ContextoSessao.Provider value={sessao}>
          <ProvedorNotificacao>
            <ProvedorChat eu={EU}>
              <Casca>
                <Routes>
                  <Route path="/inicio/chat" element={<Chat />} />
                  <Route path="/inicio/chat/favoritas" element={<ChatFavoritas />} />
                  <Route path="/configuracoes/chat" element={<ConfigChat />} />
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
          </ProvedorNotificacao>
        </ContextoSessao.Provider>
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
)
