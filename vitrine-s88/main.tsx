/**
 * A VITRINE da SESSAO-88: Fábrica › Produtos › Modelos com o banco local, já semeado
 * (vitrine-s88/bancoLocal.mjs). ?eu=adm (o Admin completo) · ?eu=ven (sem a permissão).
 *   /fabrica/produtos/modelos            a aba Modelos
 *   /fabrica/produtos/modelos?aba=tiny   a aba Produtos do Tiny
 */
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import '@fontsource-variable/inter/wght.css'
import '@fontsource/poppins/latin-500.css'
import '@fontsource/poppins/latin-600.css'
import '@fontsource/poppins/latin-700.css'
import './estilos.css'
import { ContextoSessao } from '@/autenticacao/sessao-contexto'
import type { Perfil } from '@/autenticacao/tipos'
import { ProvedorNotificacao } from '@/componentes/ui'
import { ProdutosModelos } from '@/paginas/ProdutosModelos'
import { podeAbrir, telasDoMenu } from '@/permissoes/telas'
import { pedirLocal } from './supabaseLocal'

const cliente = new QueryClient({ defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } } })
const quem = await pedirLocal('/quem')
const perfil = { ...quem.data, ativo: true, foto_caminho: null, areas: [], cargo: null, modo: null } as unknown as Perfil
const menu = telasDoMenu(perfil).filter((t) => t.menu?.grupo === 'fabrica')

createRoot(document.getElementById('root')!).render(
  <QueryClientProvider client={cliente}>
    <ContextoSessao.Provider value={{ carregando: false, sessao: null, perfil, vinculos: [], ehLider: false, recarregarPerfil: async () => undefined, sair: async () => undefined } as never}>
      <ProvedorNotificacao>
        <BrowserRouter>
          <div className="min-h-dvh bg-fundo p-2 sm:p-4">
            <nav className="mb-2 flex flex-wrap items-center gap-3 text-xs text-texto-suave" aria-label="Vitrine">
              <b>Vitrine (banco local) · {perfil.nome}</b>
              <span>Menu Fábrica: {menu.map((t) => `${t.menu?.secao} › ${t.menu?.rotulo}`).join(' · ') || 'nada'}</span>
              <Link to="/fabrica/produtos/modelos">Modelos</Link>
            </nav>
            <Routes>
              <Route
                path="/fabrica/produtos/modelos"
                element={podeAbrir(perfil, '/fabrica/produtos/modelos') ? <ProdutosModelos /> : <p>Sem permissão: a tela não abre.</p>}
              />
              <Route path="*" element={<Navigate to="/fabrica/produtos/modelos" replace />} />
            </Routes>
          </div>
        </BrowserRouter>
      </ProvedorNotificacao>
    </ContextoSessao.Provider>
  </QueryClientProvider>,
)
