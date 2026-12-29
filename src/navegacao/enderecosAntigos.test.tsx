import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Navigate, Route, Routes, useLocation } from 'react-router'
import {
  destinoDoEnderecoAntigo,
  ROTAS_ANTIGAS_DE_CONFIGURACOES,
  ROTAS_ANTIGAS_DE_DASHBOARDS,
} from './enderecosAntigos'

/**
 * SESSAO-87 (Frente 5): todo endereço antigo de Configurações e do Super admin leva
 * ao lugar novo, com a aba — avisos já gravados no sino, links do chat, das
 * atualizações do banco e favoritos apontam para eles.
 */
describe('os endereços antigos', () => {
  it.each([
    ['/configuracoes/chat', '', '/configuracoes/integracoes?aba=chat'],
    ['/configuracoes/chamadas', '', '/configuracoes/integracoes?aba=chat'],
    ['/configuracoes/api', '', '/configuracoes/integracoes?aba=outros'],
    ['/administracao/api', '', '/configuracoes/integracoes?aba=outros'],
    ['/configuracoes/interleads', '', '/configuracoes/integracoes?aba=whatsapp'],
    ['/configuracoes/espaco', '', '/configuracoes/integracoes?aba=espaco'],
    ['/configuracoes/estoque', '', '/fabrica/logistica/estoque?aba=minimos'],
    ['/configuracoes/minimos-e-reposicao', '', '/fabrica/logistica/estoque?aba=minimos'],
    ['/configuracoes/utilitarios', '', '/configuracoes/etiquetas-e-campos'],
    ['/configuracoes/utilitarios', '?aba=etiquetas', '/configuracoes/etiquetas-e-campos'],
    ['/configuracoes/utilitarios', '?aba=campos', '/configuracoes/etiquetas-e-campos?aba=campos'],
    ['/configuracoes/utilitarios', '?aba=motivos', '/configuracoes/motivos?aba=entrega'],
    ['/configuracoes/utilitarios', '?aba=pausa', '/configuracoes/motivos?aba=pausa'],
    ['/configuracoes/utilitarios', '?aba=saida', '/configuracoes/motivos?aba=saida'],
    ['/configuracoes/utilitarios', '?aba=standby', '/configuracoes/motivos?aba=standby'],
    ['/configuracoes/utilitarios', '?aba=mover', '/configuracoes/motivos?aba=mover'],
    ['/configuracoes/utilitarios', '?aba=conferencia', '/configuracoes/motivos?aba=conferencia'],
    ['/super-admin', '', '/configuracoes'],
    ['/super-admin/automacoes', '?a=12', '/configuracoes/automacoes?a=12'],
    ['/super-admin/auditoria', '', '/configuracoes/auditoria'],
    ['/super-admin/modo-espiao', '', '/configuracoes/modo-espiao'],
    ['/admin/auditoria', '', '/configuracoes/auditoria'],
  ])('%s%s → %s', (de, busca, para) => {
    expect(destinoDoEnderecoAntigo(de, busca)).toBe(para)
  })

  it('a volta da autorização do Tiny que partiu da tela antiga cai no bloco do Tiny, com o resultado', () => {
    expect(destinoDoEnderecoAntigo('/configuracoes/api', '?tiny_fabrica=erro&motivo=tiny_recusou')).toBe(
      '/configuracoes/integracoes?tiny_fabrica=erro&motivo=tiny_recusou&aba=tiny',
    )
  })

  it('endereço que não é antigo não é tocado', () => {
    expect(destinoDoEnderecoAntigo('/configuracoes/equipe')).toBeNull()
    expect(destinoDoEnderecoAntigo('/fabrica/logistica/estoque')).toBeNull()
  })

  it('cada rota antiga da lista tem destino (nenhuma cai no vazio)', () => {
    for (const rota of ROTAS_ANTIGAS_DE_CONFIGURACOES) {
      expect(destinoDoEnderecoAntigo(rota.replace('/*', '/automacoes'))).not.toBeNull()
    }
  })

  it('no roteador, o endereço antigo navega para o novo', () => {
    function Onde() {
      const l = useLocation()
      return <p>em {l.pathname + l.search}</p>
    }
    function Redirecionar() {
      const { pathname, search } = useLocation()
      return <Navigate to={destinoDoEnderecoAntigo(pathname, search) ?? '/'} replace />
    }
    render(
      <MemoryRouter initialEntries={['/configuracoes/utilitarios?aba=pausa']}>
        <Routes>
          {ROTAS_ANTIGAS_DE_CONFIGURACOES.map((r) => (
            <Route key={r} path={r} element={<Redirecionar />} />
          ))}
          <Route path="*" element={<Onde />} />
        </Routes>
      </MemoryRouter>,
    )
    expect(screen.getByText('em /configuracoes/motivos?aba=pausa')).toBeInTheDocument()
  })
})

/**
 * SESSAO-98 (o dono, 28/12): os Dashboards ficaram com três telas — cada endereço
 * antigo leva à aba (ou à parte) nova, com o resto do endereço junto.
 */
describe('os endereços antigos dos Dashboards', () => {
  it.each([
    ['/dashboards/tempos-por-pessoa', '', '/dashboards/tempos-de-producao?aba=presenca'],
    ['/dashboards/pessoas', '', '/dashboards/tempos-de-producao?aba=execucoes'],
    ['/dashboards/pessoas', '?dias=30&setor=6', '/dashboards/tempos-de-producao?dias=30&setor=6&aba=execucoes'],
    ['/dashboards/pessoas', '?v=12', '/dashboards/tempos-de-producao?v=12&aba=execucoes'],
    ['/dashboards/meu-desempenho', '', '/inicio/afazeres?aba=meu-desempenho'],
    ['/dashboards/qualidade', '', '/dashboards/motivos#qualidade'],
    ['/dashboards/qualidade', '?dias=30', '/dashboards/motivos?dias=30#qualidade'],
  ])('%s%s → %s', (de, busca, para) => {
    expect(destinoDoEnderecoAntigo(de, busca)).toBe(para)
  })

  it('cada rota antiga da lista tem destino', () => {
    for (const rota of ROTAS_ANTIGAS_DE_DASHBOARDS) expect(destinoDoEnderecoAntigo(rota)).not.toBeNull()
  })

  it('as telas que ficaram não são tocadas (o Modo TV, a Visão do dia, Motivos, Tempo por setor)', () => {
    expect(destinoDoEnderecoAntigo('/dashboards/modo-tv')).toBeNull()
    expect(destinoDoEnderecoAntigo('/dashboards/visao-do-dia')).toBeNull()
    expect(destinoDoEnderecoAntigo('/dashboards/motivos')).toBeNull()
    expect(destinoDoEnderecoAntigo('/dashboards/tempos-de-producao')).toBeNull()
    // o de "Tempo por setor" continua com o redirecionamento dele (App.tsx)
    expect(destinoDoEnderecoAntigo('/dashboards/tempo-por-setor')).toBeNull()
  })

  it.each([
    ['/dashboards/tempos-por-pessoa', 'em /dashboards/tempos-de-producao?aba=presenca'],
    ['/dashboards/pessoas?dias=30', 'em /dashboards/tempos-de-producao?dias=30&aba=execucoes'],
    ['/dashboards/meu-desempenho', 'em /inicio/afazeres?aba=meu-desempenho'],
    ['/dashboards/qualidade', 'em /dashboards/motivos#qualidade'],
  ])('no roteador, %s navega para a aba certa', (de, onde) => {
    function Onde() {
      const l = useLocation()
      return <p>em {l.pathname + l.search + l.hash}</p>
    }
    function Redirecionar() {
      const { pathname, search } = useLocation()
      return <Navigate to={destinoDoEnderecoAntigo(pathname, search) ?? '/'} replace />
    }
    render(
      <MemoryRouter initialEntries={[de]}>
        <Routes>
          {ROTAS_ANTIGAS_DE_DASHBOARDS.map((r) => (
            <Route key={r} path={r} element={<Redirecionar />} />
          ))}
          <Route path="*" element={<Onde />} />
        </Routes>
      </MemoryRouter>,
    )
    expect(screen.getByText(onde)).toBeInTheDocument()
  })
})
