/* eslint-disable react-refresh/only-export-components -- a vitrine é uma página solta (sem recarga a quente de componentes) */
/**
 * SESSAO-70: a vitrine do contato e do evento (npx vite --config vite.vitrine70.config.ts --port 5170;
 *   ?recursos=ligados = chave Chamadas ligada (aparece o "Ligar") · ?tema=meia-noite = escuro · ?papel=admin).
 * Por cima da vitrine da SESSAO-68 (as telas de verdade, o banco de mentira). /inicio/chat?c=2 = o grupo com os
 * cartões; window.vitrine70.responde(1) = outra pessoa responde ao vivo.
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
import { EU } from '../vitrine-s68/dados'
import { papel, recursosIniciais } from './supabaseFalso'
import { definirRecursos } from '@/chat/recursos'

const sessao: EstadoSessao = {
  carregando: false,
  sessao: null,
  perfil: { id: EU, nome: 'Wellington Prado', papel, ativo: true, foto_caminho: null } as unknown as Perfil,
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

// SESSAO-70: ?tema=meia-noite (escuro) — os temas são a camada semântica dos tokens
const tema = new URLSearchParams(location.search).get('tema')
if (tema) document.documentElement.dataset.tema = tema

const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } })
// SESSAO-68: as três chaves do chat vêm na abertura do app — aqui, da URL (?recursos=ligados)
definirRecursos(cliente, recursosIniciais)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={cliente}>
      <BrowserRouter>
        <ContextoSessao.Provider value={sessao}>
          <ProvedorNotificacao>
            <ContextoChamadas.Provider value={recursosIniciais.chamadas ? chamadasFalsas : null}>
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
