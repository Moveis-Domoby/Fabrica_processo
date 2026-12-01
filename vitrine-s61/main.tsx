/* eslint-disable react-refresh/only-export-components -- a vitrine é uma página solta (sem recarga a quente de componentes) */
/**
 * SESSAO-61: + arquivos, prints e áudio — o armário de mentira, um microfone
 * de mentira (um tom gerado no navegador, gravado pelo gravador de verdade) e
 * a tela "Espaço dos arquivos".
 *   npx vite --config vite.vitrine61.config.ts --port 5161
 *   /inicio/chat?c=2 · /configuracoes/espaco · ?cena=envio-lento|espaco-cheio
 *
 * A VITRINE do Chat 2.0 (SESSAO-60): as telas de verdade (`src/chat`, a
 * página do chat e as favoritas) com o banco de mentira (`supabaseFalso.ts`)
 * e uma sessão só de desenho. Serve para ver e fotografar em 375/768/1280 sem
 * tocar no banco de produção. Também serve às frentes de arquivos, emojis e
 * grupos para ver os encaixes ligados.
 *
 *   npx vite --config vite.vitrine.config.ts --port 5160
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
import { EspacoArquivos } from '@/paginas/EspacoArquivos'

// o microfone de mentira: um tom que sobe e desce (a onda mexe), gravado pelo
// MediaRecorder de verdade do navegador
if (navigator.mediaDevices) {
  navigator.mediaDevices.getUserMedia = async () => {
    if ((window as unknown as { __negarMic?: boolean }).__negarMic) {
      ;(window as unknown as { __negarMic?: boolean }).__negarMic = false
      throw Object.assign(new Error('Permissão negada'), { name: 'NotAllowedError' })
    }
    const ctx = new AudioContext()
    const osc = ctx.createOscillator()
    osc.frequency.value = 220
    const volume = ctx.createGain()
    const lfo = ctx.createOscillator()
    lfo.frequency.value = 1.3
    const lfoGanho = ctx.createGain()
    lfoGanho.gain.value = 0.4
    lfo.connect(lfoGanho).connect(volume.gain)
    volume.gain.value = 0.45
    const destino = ctx.createMediaStreamDestination()
    osc.connect(volume).connect(destino)
    osc.start()
    lfo.start()
    const fluxo = destino.stream
    for (const t of fluxo.getTracks()) {
      const parar = t.stop.bind(t)
      t.stop = () => {
        parar()
        ;(window as unknown as { __microfonesSoltos?: number }).__microfonesSoltos = ((window as unknown as { __microfonesSoltos?: number }).__microfonesSoltos ?? 0) + 1
        void ctx.close()
      }
    }
    ;(window as unknown as { __microfonesPedidos?: number }).__microfonesPedidos = ((window as unknown as { __microfonesPedidos?: number }).__microfonesPedidos ?? 0) + 1
    return fluxo
  }
}
import { EU } from './dados'

const sessao: EstadoSessao = {
  carregando: false,
  sessao: null,
  perfil: { id: EU, nome: 'Wellington Prado', papel: 'lider', ativo: true, foto_caminho: null } as unknown as Perfil,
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
        <Link to="/configuracoes/espaco">Espaço</Link>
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
                  <Route path="/configuracoes/espaco" element={<EspacoArquivos />} />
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
