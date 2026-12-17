/**
 * A VITRINE da SESSAO-80 (a mensagem da véspera): as telas de verdade com o
 * banco local, já semeado (vitrine-s80/semente.mjs) — uma rota de amanhã com
 * clientes que confirmaram, não confirmaram, pediram a logística e escreveram.
 *   /config                          Configurações › Mensagens de entrega (?eu=adm)
 *   /programacao?aba=programadas     Já programadas com os selos, o "Sai às" e o removido (?eu=log)
 *   /programacao                     Programar: o cartão do cliente removido
 * A Interleads é de mentira (supabaseLocal.ts): nada sai do computador.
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
import { ConfigMensagensEntrega } from '@/paginas/ConfigMensagensEntrega'
import { Programacao } from '@/paginas/Programacao'
import { pedirLocal } from './supabaseLocal'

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
            <nav className="mb-2 flex flex-wrap items-center gap-3 text-xs text-texto-suave" aria-label="Vitrine">
              <b>Vitrine (banco local) · {perfil.nome}</b>
              <Link to="/config">Mensagens de entrega</Link>
              <Link to="/programacao?aba=programadas">Já programadas</Link>
              <Link to="/programacao">Programar</Link>
              {quem.data?.id && <SinoNotificacoes usuarioId={quem.data.id} compacto />}
            </nav>
            <Routes>
              <Route path="/config" element={<ConfigMensagensEntrega />} />
              <Route path="/programacao" element={<Programacao />} />
            </Routes>
          </div>
        </BrowserRouter>
      </ProvedorNotificacao>
    </ContextoSessao.Provider>
  </QueryClientProvider>,
)
