/**
 * A VITRINE da SESSAO-93 (a partir da 89): Fábrica › Produtos › Modelos e o 3D com o banco local, já
 * semeado (vitrine-s89/bancoLocal.mjs). ?eu=adm (o Admin completo) · ?eu=ven (sem a permissão).
 *   /fabrica/produtos/modelos                       a lista (o selo 3D e o filtro "Com 3D")
 *   /fabrica/produtos/modelos?aba=tiny              os produtos do Tiny ("Ver em 3D")
 *   /fabrica/produtos/modelos/<código>/3d[?versao=&peca=]   o visualizador
 * A casca (menu, sino) é a de verdade só no site; aqui a tela do 3D ocupa a altura toda.
 */
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation } from 'react-router'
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
import { ProdutosModelo3D } from '@/paginas/ProdutosModelo3D'
import { podeAbrir } from '@/permissoes/telas'
import { pedirLocal } from './supabaseLocal'

const cliente = new QueryClient({ defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } } })
const quem = await pedirLocal('/quem')
const perfil = { ...quem.data, ativo: true, foto_caminho: null, areas: [], cargo: null, modo: null } as unknown as Perfil

// eslint-disable-next-line react-refresh/only-export-components -- a vitrine não precisa de recarga rápida
function Casca() {
  const { pathname } = useLocation()
  const do3d = /\/3d$/.test(pathname)
  return (
    <div className={do3d ? 'flex h-dvh flex-col bg-fundo p-2 sm:p-4' : 'min-h-dvh bg-fundo p-2 sm:p-4'}>
      <nav className="mb-2 flex flex-wrap items-center gap-3 text-xs text-texto-suave" aria-label="Vitrine">
        <b>Vitrine (banco local) · {perfil.nome}</b>
        <Link to="/fabrica/produtos/modelos">Modelos</Link>
      </nav>
      <Routes>
        <Route
          path="/fabrica/produtos/modelos"
          element={podeAbrir(perfil, '/fabrica/produtos/modelos') ? <ProdutosModelos /> : <p>Sem permissão: a tela não abre.</p>}
        />
        <Route
          path="/fabrica/produtos/modelos/:codigo/3d"
          element={podeAbrir(perfil, pathname) ? <ProdutosModelo3D /> : <p>Sem permissão: a tela do 3D não abre.</p>}
        />
        <Route path="*" element={<Navigate to="/fabrica/produtos/modelos" replace />} />
      </Routes>
    </div>
  )
}

createRoot(document.getElementById('root')!).render(
  <QueryClientProvider client={cliente}>
    <ContextoSessao.Provider value={{ carregando: false, sessao: null, perfil, vinculos: [], ehLider: false, recarregarPerfil: async () => undefined, sair: async () => undefined } as never}>
      <ProvedorNotificacao>
        <BrowserRouter>
          <Casca />
        </BrowserRouter>
      </ProvedorNotificacao>
    </ContextoSessao.Provider>
  </QueryClientProvider>,
)
