/* eslint-disable react-refresh/only-export-components -- a vitrine é uma página solta */
/**
 * A VITRINE da capa dos cards (SESSAO-73): as telas de verdade com o banco local.
 *   /semear            monta os cards e envia os anexos pelo caminho de verdade
 *   /setor/:codigo     o quadro do setor (a página de verdade) · ?eu=ope = outra pessoa
 *   /galpao/:codigo    o quadro no tamanho do tablet, com a janela do tablet
 *   /pcp               o PCP de verdade
 *   /entrada           um quadro de setor de entrada RECEBENDO capa (a tela tem de esconder)
 */
import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Link, Route, Routes, useParams } from 'react-router'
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
import { PCP } from '@/paginas/PCP'
import { QuadroSetor } from '@/paginas/QuadroSetor'
import { semear } from './semear'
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
function Galpao({ entrada = false }: { entrada?: boolean }) {
  const { codigo } = useParams()
  const { data = [] } = useQuery({ queryKey: ['setores'], queryFn: () => buscarSetores() })
  const setor = data.find((s) => s.codigo === (codigo ?? 'limpeza_embalagem'))
  const q = useQuadro(setor?.id)
  const agora = useAgora()
  const abrir = useAbrirCard()
  if (!setor) return null
  return (
    <>
      <QuadroKanban
        setor={entrada ? { ...setor, papel_no_fluxo: 'entrada' } : setor}
        etapas={q.etapas}
        colunas={q.colunas}
        pedidosPorId={q.pedidosPorId}
        agora={agora}
        aoSoltarNaEtapa={() => undefined}
        execucao={{ execucoesPorCard: q.execucoesPorCard, nomesUsuarios: q.nomesUsuarios, pessoas: q.pessoas, meuUsuarioId: '', gestoPendente: false, aoAbrirCard: (c) => abrir(c.id) }}
        tamanho={entrada ? 'padrao' : 'galpao'}
        camposPorCard={q.camposPorCard}
        carregando={q.carregando}
      />
      <JanelaDoCardNaUrl modo={entrada ? 'padrao' : 'tablet'} />
    </>
  )
}
function Semear() {
  const [texto, setTexto] = useState('')
  return (
    <div className="flex flex-col gap-3 p-4">
      <button type="button" className="w-fit rounded-dm bg-acao px-4 py-2 text-grafite-950" onClick={() => void semear(setTexto).catch((e: unknown) => setTexto(String(e)))}>
        Semear
      </button>
      <pre id="saida" className="text-xs">{texto}</pre>
    </div>
  )
}

const cliente = new QueryClient({ defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } } })
const quem = await pedirLocal('/quem')
const perfil = { ...quem.data, ativo: true, foto_caminho: null, modulos: ['fabrica'] } as unknown as Perfil
const { data: setores } = await pedirLocal('/tabela', JSON.stringify({ tabela: 'plt_setores', filtros: [], ordem: [] }))
const vinculos = (setores as { id: number }[]).map((s) => ({ setor_id: s.id, lider_do_setor: false, setor: s })) as never

createRoot(document.getElementById('root')!).render(
  <QueryClientProvider client={cliente}>
    <ContextoSessao.Provider value={{ carregando: false, sessao: null, perfil, vinculos, ehLider: perfil.papel === 'admin', recarregarPerfil: async () => undefined, sair: async () => undefined }}>
      <ProvedorNotificacao>
        <BrowserRouter>
          <div className="min-h-dvh bg-fundo p-2 sm:p-4">
            <nav className="mb-2 flex flex-wrap gap-3 text-xs text-texto-suave" aria-label="Vitrine">
              <b>Vitrine (banco local) · {perfil.nome}</b>
              <Link to="/setor/limpeza_embalagem">Limpeza</Link>
              <Link to="/galpao/limpeza_embalagem">Galpão</Link>
              <Link to="/pcp">PCP</Link>
            </nav>
            <Routes>
              <Route path="/semear" element={<Semear />} />
              <Route path="/setor/:codigo" element={<Setor />} />
              <Route path="/galpao/:codigo" element={<Galpao />} />
              <Route path="/entrada" element={<Galpao entrada />} />
              <Route path="/pcp" element={<><PCP /><JanelaDoCardNaUrl /></>} />
            </Routes>
          </div>
        </BrowserRouter>
      </ProvedorNotificacao>
    </ContextoSessao.Provider>
  </QueryClientProvider>,
)
