/* eslint-disable react-refresh/only-export-components -- a vitrine é uma página solta */
/**
 * SESSAO-75 · a vitrine do modo espião: a casca de verdade com a faixa do
 * permissões), Configurações › Cargos e permissões e a Gestão da equipe, com o
 * banco de mentira (`supabaseFalso.ts`). Só para ver e fotografar.
 *   npx vite --config vite.vitrine75.config.ts --port 5175 --strictPort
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
import { ModoEspiao } from '@/paginas/ModoEspiao'
import { CopiarParaOTeste } from '@/espiao/CopiarParaOTeste'
import { FRASE_NAO_SAI } from '@/espiao/useNoTeste'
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
                  <Route path="/super-admin/modo-espiao" element={<ModoEspiao />} />
                  <Route path="/configuracoes/equipe" element={<Equipe />} />
                  <Route path="*" element={<Vazia nome={location.pathname} />} />
                </Route>
                {/* a faixa "Copiar para o teste" da janela do card e o aviso das listas, soltos (dados de mentira) */}
                <Route path="/fabrica/vitrine-copiar" element={<div className="flex max-w-2xl flex-col gap-4"><h2 className="text-lg font-semibold">Janela do card (trecho)</h2><CopiarParaOTeste cardId={1} pedido={false} /><CopiarParaOTeste cardId={2} pedido /><h2 className="text-lg font-semibold">Lista de disparo (trecho)</h2><p role="status" className="rounded-xl border border-espiao-borda bg-card p-3 text-sm text-texto">{FRASE_NAO_SAI}: dentro do modo espião, “Enviar” e “Disparar” ficam desligados.</p></div>} />
                <Route path="/" element={<Navigate to="/super-admin/modo-espiao" replace />} />
              </Routes>
            </Layout>
          </BrowserRouter>
        </ProvedorNotificacao>
      </ContextoSessao.Provider>
    </QueryClientProvider>
  </StrictMode>,
)
