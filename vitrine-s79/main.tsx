/* eslint-disable react-refresh/only-export-components -- a vitrine é uma página solta */
/**
 * A VITRINE da SESSAO-79 (a Programação de caminhão sem pedido esquecido): as
 * telas de verdade com o banco local, já semeado (vitrine-s79/semente.mjs).
 *   /programacao          a lista "sem programação" com os selos (?eu=log, ?eu=adm)
 *   /nao-entregue         a janela "Não entregue" de um pedido na rota de hoje (?eu=ent = o entregador)
 *   /setor/limpeza_embalagem  o quadro com a etapa ENTREGUE desativada (e a janela do card)
 *   /galpao/limpeza_embalagem o mesmo quadro no tamanho do tablet
 *   /estrutura            Configurações → Setores e etapas (o aviso do nome de fim de linha)
 *   /avisos               o sino com o resumo "Pedidos prontos esperando programação"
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
import { Botao, ProvedorNotificacao } from '@/componentes/ui'
import { buscarSetores } from '@/kanban/api'
import { QuadroKanban } from '@/kanban/componentes/QuadroKanban'
import { useAbrirCard } from '@/kanban/janela/abrirCard'
import { JanelaDoCardNaUrl } from '@/kanban/janela/JanelaDoCardNaUrl'
import { useAgora } from '@/kanban/tempo'
import { useQuadro } from '@/kanban/useQuadro'
import { SinoNotificacoes } from '@/notificacoes/SinoNotificacoes'
import { Estrutura } from '@/paginas/Estrutura'
import { Programacao } from '@/paginas/Programacao'
import { QuadroSetor } from '@/paginas/QuadroSetor'
import { ModalMotivoEntrega } from '@/rotas/ModaisEntrega'
import { pedirLocal, supabase } from './supabaseLocal'

function Setor() {
  const { codigo } = useParams()
  const { data = [] } = useQuery({ queryKey: ['setores'], queryFn: () => buscarSetores() })
  const setor = data.find((s) => s.codigo === codigo)
  return setor ? <><QuadroSetor setorId={setor.id} /><JanelaDoCardNaUrl /></> : null
}
function Galpao() {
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
function NaoEntregue({ podeProgramar }: { podeProgramar: boolean }) {
  const [aberto, setAberto] = useState(true)
  // o pedido 98130 está na rota de hoje (a porta de Já programadas acha o card dele)
  const { data: card } = useQuery({
    queryKey: ['vitrine-card-98130'],
    queryFn: async () =>
      ((await supabase.rpc('plt_fn_programadas', { p_entregues: false, p_data: null, p_caminhao_id: null, p_limite: 50, p_deslocamento: 0, p_busca: '98130' })).data as { card_id: number }[] | null)?.map((x) => ({ id: x.card_id }))[0] ?? null,
  })
  return (
    <div className="p-4">
      <Botao onClick={() => setAberto(true)}>Abrir "Não entregue" do pedido 98130</Botao>
      <ModalMotivoEntrega
        tipo="nao_entregue"
        pedido={aberto && card ? { card_id: card.id, numero: 98130, cliente_nome: 'Pedro Henrique (vitrine)' } : null}
        podeProgramar={podeProgramar}
        aoFechar={() => setAberto(false)}
      />
    </div>
  )
}

const cliente = new QueryClient({ defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } } })
const quem = await pedirLocal('/quem')
const ent = quem.data?.papel === 'operador'
const perfil = { ...quem.data, ativo: true, foto_caminho: null, modulos: ent ? ['entregas'] : ['fabrica'] } as unknown as Perfil
const { data: setores } = await pedirLocal('/tabela', JSON.stringify({ tabela: 'plt_setores', filtros: [], ordem: [] }))
const vinculos = (ent ? [] : (setores as { id: number }[]).map((s) => ({ setor_id: s.id, lider_do_setor: false, setor: s }))) as never

createRoot(document.getElementById('root')!).render(
  <QueryClientProvider client={cliente}>
    <ContextoSessao.Provider value={{ carregando: false, sessao: null, perfil, vinculos, ehLider: perfil.papel === 'admin', recarregarPerfil: async () => undefined, sair: async () => undefined }}>
      <ProvedorNotificacao>
        <BrowserRouter>
          <div className="min-h-dvh bg-fundo p-2 sm:p-4">
            <nav className="mb-2 flex flex-wrap items-center gap-3 text-xs text-texto-suave" aria-label="Vitrine">
              <b>Vitrine (banco local) · {perfil.nome}</b>
              <Link to="/programacao">Programação</Link>
              <Link to="/nao-entregue">Não entregue</Link>
              <Link to="/setor/limpeza_embalagem">Limpeza</Link>
              <Link to="/galpao/limpeza_embalagem">Galpão</Link>
              <Link to="/estrutura">Estrutura</Link>
              <Link to="/avisos">Avisos</Link>
              {quem.data?.id && <SinoNotificacoes usuarioId={quem.data.id} compacto />}
            </nav>
            <Routes>
              <Route path="/programacao" element={<Programacao />} />
              <Route path="/nao-entregue" element={<NaoEntregue podeProgramar={!ent} />} />
              <Route path="/setor/:codigo" element={<Setor />} />
              <Route path="/galpao/:codigo" element={<Galpao />} />
              <Route path="/estrutura" element={<Estrutura />} />
              <Route path="/avisos" element={<p className="p-4 text-sm">Toque no sino lá em cima.</p>} />
            </Routes>
          </div>
        </BrowserRouter>
      </ProvedorNotificacao>
    </ContextoSessao.Provider>
  </QueryClientProvider>,
)
