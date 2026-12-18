/**
 * A VITRINE da SESSAO-86 (o aviso urgente de quem remarca a entrega): as telas de verdade
 * com o banco local, já semeado (vitrine-s86/semente.mjs) — quatro clientes da rota de
 * amanhã responderam à mensagem da véspera e viraram avisos urgentes.
 *   /?eu=joao            o cartão no canto (João Lucas, com a permissão nova)
 *   /?eu=dono            o cartão do super admin, com o "X"
 *   /?eu=adm             o Admin comum: nenhum cartão
 *   /programacao?eu=...  Rotas › Programação (o "Remarcar" cai aqui, já buscando o pedido)
 *   /avisos?eu=joao      Configurações › Avisos (o aviso sempre ligado)
 *   /cargos?eu=dono      a tela de cargos com a permissão nova
 */
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Link, Route, Routes } from 'react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import '@fontsource-variable/inter/wght.css'
import '@fontsource/poppins/latin-500.css'
import '@fontsource/poppins/latin-600.css'
import '@fontsource/poppins/latin-700.css'
import './estilos.css'
import { ContextoSessao } from '@/autenticacao/sessao-contexto'
import type { Perfil } from '@/autenticacao/tipos'
import { ProvedorNotificacao } from '@/componentes/ui'
import { SinoNotificacoes } from '@/notificacoes/SinoNotificacoes'
import { AvisosUrgentes } from '@/notificacoes/AvisosUrgentes'
import { Programacao } from '@/paginas/Programacao'
import { ConfigAvisos } from '@/paginas/ConfigAvisos'
import { Cargos } from '@/paginas/Cargos'
import { pedirLocal } from './supabaseLocal'

const cliente = new QueryClient({ defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } } })
const quem = await pedirLocal('/quem')
const perfil = {
  ...quem.data, email: 'v@vitrine.local', telefone: null, matricula: 'V', senha_padrao: false, ativo: true, arquivado_em: null,
  tema: 'claro', foto_caminho: null, areas: [], cargo: null, modo: null,
} as unknown as Perfil
const { data: setores } = await pedirLocal('/tabela', JSON.stringify({ tabela: 'plt_setores', filtros: [], ordem: [] }))
const vinculos = (setores as { id: number }[]).map((s) => ({ setor_id: s.id, lider_do_setor: false, setor: s })) as never

createRoot(document.getElementById('root')!).render(
  <QueryClientProvider client={cliente}>
    <ContextoSessao.Provider value={{ carregando: false, sessao: null, perfil, vinculos, recarregarPerfil: async () => undefined, sair: async () => undefined } as never}>
      <ProvedorNotificacao>
        <BrowserRouter>
          <div className="min-h-dvh bg-fundo">
            <header className="sticky top-0 z-30 flex min-h-11 items-center gap-3 bg-grafite-700 px-3 text-xs text-grafite-100">
              <b className="truncate">Vitrine (banco local) · {perfil.nome}</b>
              <Link to="/">Início</Link>
              <Link to="/programacao">Programação</Link>
              <Link to="/avisos">Avisos</Link>
              <Link to="/cargos">Cargos</Link>
              <span className="ml-auto">{quem.data?.id && <SinoNotificacoes usuarioId={quem.data.id} compacto />}</span>
            </header>
            <main className="p-3 sm:p-4">
              <Routes>
                <Route path="/" element={<p className="text-sm text-texto-suave">Uma tela qualquer da plataforma — o cartão urgente fica no canto de cima.</p>} />
                <Route path="/fabrica/rotas/programacao" element={<Programacao />} />
                <Route path="/programacao" element={<Programacao />} />
                <Route path="/avisos" element={<ConfigAvisos />} />
                <Route path="/cargos" element={<Cargos />} />
              </Routes>
            </main>
            {quem.data?.id && <AvisosUrgentes usuarioId={quem.data.id} />}
          </div>
        </BrowserRouter>
      </ProvedorNotificacao>
    </ContextoSessao.Provider>
  </QueryClientProvider>,
)
