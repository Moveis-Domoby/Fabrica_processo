/* eslint-disable react-refresh/only-export-components -- a vitrine é uma página solta */
/**
 * A VITRINE da SESSAO-94 (a etiqueta da peça): as telas de verdade com o banco local.
 *   /setor/secc                          o quadro da SECC (a página de verdade): "Etiquetas" marca vários cards
 *   /galpao/secc                         o quadro no tamanho do tablet, com a janela do tablet
 *   /fabrica/produtos/modelos            Modelos (o detalhe tem "Etiquetas das peças")
 *   /fabrica/produtos/modelos/<código>/3d?versao=&peca=   o 3D que o QR abre
 * ?eu=adm (Admin completo) · ?eu=ope (operador da SECC) · ?eu=ven (vendedora).
 */
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Link, Route, Routes, useLocation, useParams } from 'react-router'
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query'
import '@fontsource-variable/inter/wght.css'
import '@fontsource/poppins/latin-500.css'
import '@fontsource/poppins/latin-600.css'
import '@fontsource/poppins/latin-700.css'
import './estilos.css'
import { ContextoSessao } from '@/autenticacao/sessao-contexto'
import type { Perfil } from '@/autenticacao/tipos'
import { ProvedorNotificacao } from '@/componentes/ui'
import { buscarSetores } from '@/kanban/api'
import { QuadroKanban } from '@/kanban/componentes/QuadroKanban'
import { useAbrirCard } from '@/kanban/janela/abrirCard'
import { JanelaDoCardNaUrl } from '@/kanban/janela/JanelaDoCardNaUrl'
import { useAgora } from '@/kanban/tempo'
import { useQuadro } from '@/kanban/useQuadro'
import { QuadroSetor } from '@/paginas/QuadroSetor'
import { ProdutosModelos } from '@/paginas/ProdutosModelos'
import { ProdutosModelo3D } from '@/paginas/ProdutosModelo3D'
import { podeAbrir } from '@/permissoes/telas'
import { pedirLocal } from './supabaseLocal'

function useSetor() {
  const { codigo } = useParams()
  const { data = [] } = useQuery({ queryKey: ['setores'], queryFn: () => buscarSetores() })
  return data.find((s) => s.codigo === codigo)
}
function Setor() {
  const setor = useSetor()
  return setor ? <><QuadroSetor setorId={setor.id} /><JanelaDoCardNaUrl /></> : null
}
function Galpao() {
  const setor = useSetor()
  const q = useQuadro(setor?.id)
  const agora = useAgora()
  const abrir = useAbrirCard()
  if (!setor) return null
  return (
    <>
      <QuadroKanban
        setor={setor}
        etapas={q.etapas}
        colunas={q.colunas}
        pedidosPorId={q.pedidosPorId}
        agora={agora}
        aoSoltarNaEtapa={() => undefined}
        execucao={{ execucoesPorCard: q.execucoesPorCard, nomesUsuarios: q.nomesUsuarios, pessoas: q.pessoas, meuUsuarioId: '', gestoPendente: false, aoAbrirCard: (c) => abrir(c.id) }}
        tamanho="galpao"
        camposPorCard={q.camposPorCard}
        carregando={q.carregando}
      />
      <JanelaDoCardNaUrl modo="tablet" />
    </>
  )
}

const cliente = new QueryClient({ defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } } })
const quem = await pedirLocal('/quem')
const { vinculos, ...dados } = quem.data
const perfil = { ...dados, ativo: true, foto_caminho: null, areas: [], cargo: null, modo: null, modulos: ['fabrica'] } as unknown as Perfil

function Casca() {
  const { pathname } = useLocation()
  const do3d = /\/3d$/.test(pathname)
  return (
    <div className={do3d ? 'flex h-dvh flex-col bg-fundo p-2 sm:p-4' : 'min-h-dvh bg-fundo p-2 sm:p-4'}>
      <nav className="mb-2 flex flex-wrap gap-3 text-xs text-texto-suave" aria-label="Vitrine">
        <b>Vitrine (banco local) · {perfil.nome}</b>
        <Link to="/setor/secc">SECC</Link>
        <Link to="/galpao/secc">Galpão</Link>
        <Link to="/fabrica/produtos/modelos">Modelos</Link>
      </nav>
      <Routes>
        <Route path="/setor/:codigo" element={<Setor />} />
        <Route path="/galpao/:codigo" element={<Galpao />} />
        <Route
          path="/fabrica/produtos/modelos"
          element={podeAbrir(perfil, '/fabrica/produtos/modelos') ? <ProdutosModelos /> : <p>Sem permissão: a tela não abre.</p>}
        />
        <Route
          path="/fabrica/produtos/modelos/:codigo/3d"
          element={podeAbrir(perfil, pathname) ? <ProdutosModelo3D /> : <p>Sem permissão: a tela do 3D não abre.</p>}
        />
      </Routes>
    </div>
  )
}

createRoot(document.getElementById('root')!).render(
  <QueryClientProvider client={cliente}>
    <ContextoSessao.Provider value={{ carregando: false, sessao: null, perfil, vinculos, ehLider: false, recarregarPerfil: async () => undefined, sair: async () => undefined } as never}>
      <ProvedorNotificacao>
        <BrowserRouter>
          <Casca />
        </BrowserRouter>
      </ProvedorNotificacao>
    </ContextoSessao.Provider>
  </QueryClientProvider>,
)
