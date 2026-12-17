/**
 * SESSAO-77: a vitrine do disparo pela Interleads (dados de mentira; nada sai).
 *   npx vite --config vite.vitrine77.config.ts --port 5177 --strictPort
 *   /  (a lista) · /configuracoes/interleads · ?tema=grafite · ?chave=falta|recusada · ?status=disparando|encerrada
 */
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import '@fontsource-variable/inter/wght.css'
import './estilos.css'
import { ProvedorNotificacao } from '@/componentes/ui'
import { ListasDisparoDetalhe } from '@/comercial/components/ListasDisparo/ListasDisparoDetalhe'
import { ConfigInterleads } from '@/paginas/ConfigInterleads'

document.documentElement.dataset.tema = new URLSearchParams(location.search).get('tema') ?? 'claro'

createRoot(document.getElementById('root')!).render(
  <QueryClientProvider client={new QueryClient()}>
    <ProvedorNotificacao>
      <BrowserRouter>
        <main className="min-h-dvh bg-fundo p-3 text-texto sm:p-4">
          <Routes>
            <Route path="/configuracoes/interleads" element={<ConfigInterleads />} />
            <Route path="*" element={<div className="comercial w-full"><ListasDisparoDetalhe listaId="L" onBack={() => undefined} /></div>} />
          </Routes>
        </main>
      </BrowserRouter>
    </ProvedorNotificacao>
  </QueryClientProvider>,
)
