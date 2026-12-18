import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { ContextoSessao, type EstadoSessao } from './sessao-contexto'
import { RotaProtegida } from './guardas'
import type { Perfil } from './tipos'
import { perfilDeTeste } from '@/permissoes/perfisDeTeste'
import { TELAS } from '@/permissoes/telas'

vi.mock('@/lib/supabase', () => ({ supabase: {} }))

function abrir(caminho: string, p: Perfil) {
  const sessao: EstadoSessao = {
    carregando: false,
    sessao: {} as EstadoSessao['sessao'],
    perfil: p,
    vinculos: [],
    recarregarPerfil: async () => {},
    sair: async () => {},
  }
  return render(
    <ContextoSessao.Provider value={sessao}>
      <MemoryRouter initialEntries={[caminho]}>
        <Routes>
          <Route element={<RotaProtegida />}>
            {TELAS.map((t) => (
              <Route key={t.rota} path={t.rota} element={<p>tela {t.rota}</p>} />
            ))}
          </Route>
        </Routes>
      </MemoryRouter>
    </ContextoSessao.Provider>,
  )
}

// SESSAO-74: o guarda de rota gerado da lista de telas — cada tela, com e sem a
// permissão dela; a URL direta sem permissão leva para a casa da pessoa.
describe('o guarda de cada tela', () => {
  const comParametro = (rota: string) => rota.replace(':codigo', 'montagem').replace(':id', '1')
  for (const tela of TELAS.filter((t) => t.permissao)) {
    const caminho = comParametro(tela.rota)
    it(`${caminho}: abre com a permissão, volta para a casa sem ela`, () => {
      const { unmount } = abrir(caminho, perfilDeTeste({ permissoes: [tela.permissao![0]] }))
      expect(screen.getByText(`tela ${tela.rota}`)).toBeInTheDocument()
      unmount()
      abrir(caminho, perfilDeTeste({ permissoes: [] }))
      expect(screen.getByText('tela /inicio/meu-painel')).toBeInTheDocument()
    })
  }

  it('as telas da própria pessoa abrem sem permissão nenhuma', () => {
    for (const tela of TELAS.filter((t) => t.livre)) {
      const { unmount } = abrir(tela.rota, perfilDeTeste())
      expect(screen.getByText(`tela ${tela.rota}`)).toBeInTheDocument()
      unmount()
    }
  })

  it('o dono abre tudo, inclusive o que ainda não está em cargo nenhum', () => {
    abrir('/configuracoes/auditoria', perfilDeTeste({ nivel: 'super_admin' }))
    expect(screen.getByText('tela /configuracoes/auditoria')).toBeInTheDocument()
  })

  it('endereço que não está na lista não abre para ninguém', () => {
    abrir('/inicio/qualquer-coisa', perfilDeTeste({ nivel: 'super_admin' }))
    expect(screen.queryByText(/qualquer-coisa/)).toBeNull()
  })
})

describe('os modos de tela', () => {
  it('a conta da TV que tenta outra tela cai na TV', () => {
    abrir('/inicio/meu-painel', perfilDeTeste({ modo: 'tv', permissoes: ['modos.tv.abrir', 'chat.conversar'] }))
    expect(screen.getByText('tela /dashboards/modo-tv')).toBeInTheDocument()
  })

  it('a conta da TV que tenta a tela de tempos também cai na TV', () => {
    abrir('/dashboards/tempos-de-producao', perfilDeTeste({ modo: 'tv', permissoes: ['dashboards.tempos_producao.ver'] }))
    expect(screen.getByText('tela /dashboards/modo-tv')).toBeInTheDocument()
  })

  it('o tablet do setor vive no /tablet', () => {
    abrir('/inicio/chat', perfilDeTeste({ modo: 'tablet', conta_tablet: true, permissoes: ['chat.conversar', 'modos.tablet.abrir'] }))
    expect(screen.getByText('tela /tablet')).toBeInTheDocument()
  })

  it('o entregador vive nas Entregas do dia (e abre o perfil e as sugestões)', () => {
    const ent = perfilDeTeste({ modo: 'entregador', permissoes: ['rotas.entregas_do_dia.ver_minhas', 'inicio.sugestoes.enviar', 'chat.conversar'] })
    const { unmount } = abrir('/inicio/chat', ent)
    expect(screen.getByText('tela /entregas/do-dia')).toBeInTheDocument()
    unmount()
    abrir('/tech/sugestao-de-melhoria', ent)
    expect(screen.getByText('tela /tech/sugestao-de-melhoria')).toBeInTheDocument()
  })

  it('gente comum com o botão da TV não fica presa (abre a TV e o resto)', () => {
    const p = perfilDeTeste({ permissoes: ['modos.tv.abrir', 'modos.tv.botao', 'chat.conversar'] })
    const { unmount } = abrir('/dashboards/modo-tv', p)
    expect(screen.getByText('tela /dashboards/modo-tv')).toBeInTheDocument()
    unmount()
    abrir('/inicio/chat', p)
    expect(screen.getByText('tela /inicio/chat')).toBeInTheDocument()
  })
})
