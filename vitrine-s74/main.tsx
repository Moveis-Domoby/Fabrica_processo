/* eslint-disable react-refresh/only-export-components -- a vitrine é uma página solta */
/**
 * SESSAO-74 · a vitrine das permissões: a casca de verdade (o menu sai das
 * permissões), Configurações › Cargos e permissões e a Gestão da equipe, com o
 * banco de mentira (`supabaseFalso.ts`). Só para ver e fotografar.
 *   npx vite --config vite.vitrine74.config.ts --port 5174 --strictPort
 *   ?quem=dono | admin | gestor | operador | administrativo  ·  /configuracoes/cargos  ·  /configuracoes/equipe
 */
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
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
import { Layout } from '@/componentes/Layout'
import { RotaProtegida } from '@/autenticacao/guardas'
import { Cargos } from '@/paginas/Cargos'
import { Equipe } from '@/paginas/Equipe'
import { perfilDaSessao, vinculosDaSessao } from './supabaseFalso'

const sessao: EstadoSessao = {
  carregando: false,
  sessao: { user: { id: 'vitrine' } } as unknown as EstadoSessao['sessao'],
  perfil: perfilDaSessao() as unknown as Perfil,
  vinculos: vinculosDaSessao(),
  recarregarPerfil: async () => undefined,
  sair: async () => undefined,
}
const cliente = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } })
const Vazia = ({ nome }: { nome: string }) => <p className="text-sm text-texto-suave">A tela “{nome}” não faz parte desta vitrine.</p>

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={cliente}>
      <ContextoSessao.Provider value={sessao}>
        <ProvedorNotificacao>
          <BrowserRouter>
            <Layout>
              <Routes>
                <Route element={<RotaProtegida />}>
                  <Route path="/configuracoes/cargos" element={<Cargos />} />
                  <Route path="/configuracoes/equipe" element={<Equipe />} />
                  <Route path="*" element={<Vazia nome={location.pathname} />} />
                </Route>
                <Route path="/" element={<Navigate to="/configuracoes/equipe" replace />} />
              </Routes>
            </Layout>
          </BrowserRouter>
        </ProvedorNotificacao>
      </ContextoSessao.Provider>
    </QueryClientProvider>
  </StrictMode>,
)
