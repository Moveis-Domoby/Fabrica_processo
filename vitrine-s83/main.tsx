/**
 * A VITRINE da SESSAO-83: Comercial › Painel do vendedor com o banco local, já semeado
 * com dados INVENTADOS (vitrine-s83/bancoLocal.mjs).
 *   ?eu=adm  (o Admin: vê qualquer vendedor, com o "Ver como")
 *   ?eu=ven  (a vendedora Ana: só os dela, sem seletor)
 *   ?eu=ven2 (o vendedor Bruno)
 *   /comercial/painel-do-vendedor?aba=clientes · ?aba=resultados
 */
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import '@fontsource-variable/inter/wght.css'
import '@fontsource/poppins/latin-500.css'
import '@fontsource/poppins/latin-600.css'
import '@fontsource/poppins/latin-700.css'
import './estilos.css'
import { ContextoSessao } from '@/autenticacao/sessao-contexto'
import type { Perfil } from '@/autenticacao/tipos'
import { ProvedorNotificacao } from '@/componentes/ui'
import { PainelVendedor } from '@/comercial/paginas/PainelVendedor'
import { podeAbrir } from '@/permissoes/telas'
import { pedirLocal } from './supabaseLocal'

const cliente = new QueryClient({ defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } } })
const quem = await pedirLocal('/quem')
const perfil = { ...quem.data, ativo: true, foto_caminho: null, areas: [], cargo: null, modo: null } as unknown as Perfil

createRoot(document.getElementById('root')!).render(
  <QueryClientProvider client={cliente}>
    <ContextoSessao.Provider value={{ carregando: false, sessao: null, perfil, vinculos: [], ehLider: false, recarregarPerfil: async () => undefined, sair: async () => undefined } as never}>
      <ProvedorNotificacao>
        <BrowserRouter>
          <div className="min-h-dvh bg-fundo p-2 sm:p-4">
            <p className="mb-2 text-xs text-texto-suave">Vitrine (banco local, dados inventados) · {perfil.nome}</p>
            <Routes>
              <Route
                path="/comercial/painel-do-vendedor"
                element={podeAbrir(perfil, '/comercial/painel-do-vendedor') ? <PainelVendedor /> : <p>Sem permissão: a tela não abre.</p>}
              />
              <Route path="*" element={<Navigate to="/comercial/painel-do-vendedor?aba=clientes" replace />} />
            </Routes>
          </div>
        </BrowserRouter>
      </ProvedorNotificacao>
    </ContextoSessao.Provider>
  </QueryClientProvider>,
)
