/**
 * A VITRINE da SESSAO-87: Configurações › Integrações e a aba "Mínimos e reposição",
 * as telas de verdade com o servidor de mentira (supabaseFalso.ts).
 *   /integracoes?eu=adm    o Admin: sem as duas do dono no Tiny
 *   /integracoes?eu=joao   só a situação da entrega no Tiny (quem cuida dos caminhões)
 *   /integracoes?eu=dono   tudo
 *   /minimos?eu=adm        a aba do Estoque com o Top X e o estado das duas chaves
 */
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Link, Route, Routes } from 'react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import '@fontsource-variable/inter/wght.css'
import './estilos.css'
import { ContextoSessao } from '@/autenticacao/sessao-contexto'
import type { Perfil } from '@/autenticacao/tipos'
import { ProvedorNotificacao } from '@/componentes/ui'
import { Integracoes } from '@/paginas/Integracoes'
import { Estoque } from '@/paginas/Estoque'
import { QUEM } from './supabaseFalso'

const ADMIN = [
  'configuracoes.estoque.gerir', 'configuracoes.caminhoes.gerir', 'configuracoes.interleads.ver', 'configuracoes.interleads.ligar',
  'configuracoes.mensagens_entrega.gerir', 'configuracoes.chat.gerir', 'configuracoes.api.gerir', 'configuracoes.espaco.ver',
  'logistica.estoque.ver', 'logistica.estoque.minimos', 'logistica.estoque.cobertura',
]
const perfil = {
  id: 'vitrine', nome: QUEM === 'dono' ? 'Dono (vitrine)' : QUEM === 'joao' ? 'João Lucas (vitrine)' : 'Admin (vitrine)',
  usuario: 'vitrine', email: 'v@v', telefone: null, matricula: 'V-1', senha_padrao: false, ativo: true, arquivado_em: null,
  tema: 'claro', foto_caminho: null, areas: [], cargo: null, modo: null,
  nivel: QUEM === 'dono' ? 'super_admin' : QUEM === 'joao' ? 'administrativo' : 'admin',
  permissoes: QUEM === 'joao' ? ['configuracoes.caminhoes.gerir', 'logistica.estoque.ver'] : QUEM === 'dono' ? [] : ADMIN,
} as unknown as Perfil

const cliente = new QueryClient({ defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } } })

createRoot(document.getElementById('root')!).render(
  <QueryClientProvider client={cliente}>
    <ContextoSessao.Provider value={{ carregando: false, sessao: null, perfil, vinculos: [], recarregarPerfil: async () => undefined, sair: async () => undefined }}>
      <ProvedorNotificacao>
        <BrowserRouter>
          <div className="min-h-dvh bg-fundo p-2 sm:p-4">
            <nav className="mb-2 flex flex-wrap items-center gap-3 text-xs text-texto-suave" aria-label="Vitrine">
              <b>Vitrine (servidor de mentira) · {perfil.nome}</b>
              <Link to={`/integracoes?eu=${QUEM}`}>Integrações</Link>
              <Link to={`/minimos?eu=${QUEM}&aba=minimos`}>Mínimos e reposição</Link>
            </nav>
            <Routes>
              <Route path="/integracoes" element={<Integracoes />} />
              <Route path="/minimos" element={<Estoque />} />
              <Route path="/configuracoes/integracoes" element={<Integracoes />} />
            </Routes>
          </div>
        </BrowserRouter>
      </ProvedorNotificacao>
    </ContextoSessao.Provider>
  </QueryClientProvider>,
)
