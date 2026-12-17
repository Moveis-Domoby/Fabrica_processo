import { describe, expect, it, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ProvedorNotificacao } from '@/componentes/ui'
import { perfilDeTeste } from '@/permissoes/perfisDeTeste'
import type { Perfil } from '@/autenticacao/tipos'

const estado = vi.hoisted(() => ({ perfil: null as Perfil | null, pode: new Set<string>() }))
vi.mock('@/autenticacao/sessao-contexto', () => ({
  useSessao: () => ({ perfil: estado.perfil, vinculos: [], recarregarPerfil: async () => {}, carregando: false, sessao: null, sair: async () => {} }),
}))
vi.mock('@/permissoes/usePermissao', () => ({
  usePermissao: () => ({ pode: (c: string) => estado.pode.has(c), podeAlguma: () => false, podeNoSetor: () => false, podeComoGestor: () => false }),
}))
vi.mock('@/lib/supabase', () => ({ supabase: { rpc: vi.fn(), functions: { invoke: vi.fn() } } }))
import { FaixaEspiao } from './FaixaEspiao'

const desenhar = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ProvedorNotificacao>
        <FaixaEspiao />
      </ProvedorNotificacao>
    </QueryClientProvider>,
  )

describe('SESSAO-75 · a faixa do modo espião', () => {
  beforeEach(() => {
    estado.pode = new Set()
  })

  it('no real, sem convite: nada aparece', () => {
    estado.perfil = perfilDeTeste({ espiao: null, espiao_convites: [] })
    desenhar()
    expect(screen.queryByRole('status')).toBeNull()
  })

  it('dentro do teste: a faixa diz quem vê e oferece "Voltar ao real"; o "Encerrar e apagar" é só do dono', () => {
    estado.perfil = perfilDeTeste({ espiao: '11111111-1111-4111-8111-111111111111' })
    const { unmount } = desenhar()
    expect(screen.getByText('Modo espião · só você e os convidados veem isto')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Voltar ao real/ })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Encerrar e apagar/ })).toBeNull()
    unmount()
    estado.pode = new Set(['super.espiao'])
    desenhar()
    expect(screen.getByRole('button', { name: /Encerrar e apagar/ })).toBeInTheDocument()
  })

  it('a conta temporária não tem "Voltar ao real" (ela só existe no teste)', () => {
    estado.perfil = perfilDeTeste({ espiao: '11111111-1111-4111-8111-111111111111', espiao_temporaria: true })
    desenhar()
    expect(screen.queryByRole('button', { name: /Voltar ao real/ })).toBeNull()
  })

  it('convidado, no real: "Entrar no teste"', () => {
    estado.perfil = perfilDeTeste({ espiao: null, espiao_convites: ['22222222-2222-4222-8222-222222222222'] })
    desenhar()
    expect(screen.getByText('Você foi convidado para um teste rápido')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Entrar no teste/ })).toBeInTheDocument()
  })
})
