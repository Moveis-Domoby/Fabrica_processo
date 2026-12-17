import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { ContextoSessao, type EstadoSessao } from '@/autenticacao/sessao-contexto'
import { Pode } from './Pode'
import { perfilDeTeste } from './perfisDeTeste'
import { telasDoMenu } from './telas'
import type { Perfil, VinculoSetor } from '@/autenticacao/tipos'

vi.mock('@/lib/supabase', () => ({ supabase: {} }))

const vinculo = (setor_id: number, gestor = false): VinculoSetor => ({ setor_id, gestor, setor: { id: setor_id, nome: `S${setor_id}`, codigo: `s${setor_id}` } })
function com(perfil: Perfil, vinculos: VinculoSetor[], ui: React.ReactNode) {
  const sessao = { carregando: false, sessao: null, perfil, vinculos, recarregarPerfil: async () => {}, sair: async () => {} } as EstadoSessao
  return render(<ContextoSessao.Provider value={sessao}>{ui}</ContextoSessao.Provider>)
}

describe('<Pode>', () => {
  it('mostra só para quem tem a permissão (ou o que vem no lugar)', () => {
    const { unmount } = com(perfilDeTeste({ permissoes: ['rotas.entrega.confirmar'] }), [], <Pode permissao="rotas.entrega.confirmar">o botão</Pode>)
    expect(screen.getByText('o botão')).toBeInTheDocument()
    unmount()
    com(perfilDeTeste(), [], <Pode permissao="rotas.entrega.confirmar" senao="sem">o botão</Pode>)
    expect(screen.queryByText('o botão')).toBeNull()
    expect(screen.getByText('sem')).toBeInTheDocument()
  })

  it('no setor: só nos setores da pessoa (ou em todos, com "qualquer setor")', () => {
    const p = perfilDeTeste({ permissoes: ['producao.card.mover'] })
    const { unmount } = com(p, [vinculo(6)], <Pode permissao="producao.card.mover" setor={6}>aqui</Pode>)
    expect(screen.getByText('aqui')).toBeInTheDocument()
    unmount()
    const r = com(p, [vinculo(6)], <Pode permissao="producao.card.mover" setor={2}>aqui</Pode>)
    expect(screen.queryByText('aqui')).toBeNull()
    r.unmount()
    com(perfilDeTeste({ permissoes: ['producao.card.mover', 'producao.setor.qualquer'] }), [], <Pode permissao="producao.card.mover" setor={2}>aqui</Pode>)
    expect(screen.getByText('aqui')).toBeInTheDocument()
  })

  it('como gestor: só onde a pessoa tem a marca de gestor', () => {
    const p = perfilDeTeste({ permissoes: ['producao.card.estornar'] })
    const { unmount } = com(p, [vinculo(2, true), vinculo(6)], <Pode permissao="producao.card.estornar" gestorDe={2}>estornar</Pode>)
    expect(screen.getByText('estornar')).toBeInTheDocument()
    unmount()
    com(p, [vinculo(2, true), vinculo(6)], <Pode permissao="producao.card.estornar" gestorDe={6}>estornar</Pode>)
    expect(screen.queryByText('estornar')).toBeNull()
  })
})

describe('o menu sai das permissões', () => {
  const rotulos = (p: Perfil) => telasDoMenu(p).map((t) => t.menu?.rotulo)
  it('o operador vê as telas dele; o grupo sem tela some', () => {
    const r = rotulos(perfilDeTeste({ permissoes: ['chat.conversar', 'dashboards.meu_desempenho.ver', 'inicio.sugestoes.enviar'] }))
    expect(r).toContain('Meu desempenho')
    expect(r).not.toContain('Expedição')
    expect(r).not.toContain('Gestão da equipe')
    expect(telasDoMenu(perfilDeTeste()).some((t) => t.menu?.grupo === 'configuracoes')).toBe(false)
  })
  it('o gestor vê a Equipe e não vê Cargos e permissões', () => {
    const r = rotulos(perfilDeTeste({ nivel: 'gestor', permissoes: ['configuracoes.equipe.ver', 'configuracoes.permissoes.ajustar'] }))
    expect(r).toContain('Gestão da equipe')
    expect(r).not.toContain('Cargos e permissões')
  })
  it('o admin não vê o menu do dono; o dono vê', () => {
    expect(rotulos(perfilDeTeste({ nivel: 'admin', permissoes: ['configuracoes.cargos.ver'] }))).not.toContain('Auditoria')
    expect(rotulos(perfilDeTeste({ nivel: 'super_admin' }))).toContain('Auditoria')
  })
  it('as Entregas do dia viram item próprio só para quem não tem Rotas', () => {
    expect(rotulos(perfilDeTeste({ permissoes: ['rotas.entregas_do_dia.ver_minhas'] }))).toContain('Entregas do dia')
    expect(rotulos(perfilDeTeste({ permissoes: ['rotas.entregas_do_dia.ver', 'rotas.entregas.ver'] }))).not.toContain('Entregas do dia')
  })
})
