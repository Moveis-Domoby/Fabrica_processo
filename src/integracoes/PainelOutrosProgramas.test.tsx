import { describe, expect, it, vi, beforeEach } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router'
import { ProvedorNotificacao } from '@/componentes/ui'
import { PainelOutrosProgramas } from './PainelOutrosProgramas'
import { alternarWebhook, revogarChaveApi } from '@/admin/api'

/**
 * Integrações › Outros programas (SESSAO-11; ↪️ SESSAO-87: era a tela "API e
 * integrações"): tudo o que a tela fazia continua (criar, revogar, ligar,
 * desligar) — e revogar, ligar e desligar perguntam antes. O botão da API nova
 * do Tiny saiu daqui (mora no bloco do Tiny, só para o dono).
 */
vi.mock('@/lib/supabase', () => ({ supabase: {} }))
vi.mock('@/autenticacao/sessao-contexto', () => ({
  useSessao: () => ({ perfil: { id: 'u1', nivel: 'admin', permissoes: ['configuracoes.api.gerir'] }, vinculos: [] }),
}))
vi.mock('@/admin/api', async (original) => {
  const real = await original<typeof import('@/admin/api')>()
  return {
    ...real,
    abrirApiIntegracoes: vi.fn(async () => ({
      chaves: [{ id: 7, nome: 'n8n produção', prefixo: 'dmb_ab', escopo: 'escrita', criada_em: '2026-12-01T10:00:00Z', revogada_em: null, ultimo_uso_em: null }],
      webhooks: [{ id: 3, nome: 'n8n avisos', url: 'https://exemplo.teste/w', eventos: ['card_criado'], ativo: true, criado_em: '2026-12-01T10:00:00Z' }],
      entregas: [],
    })),
    revogarChaveApi: vi.fn(async () => undefined),
    alternarWebhook: vi.fn(async () => undefined),
  }
})

function renderizar() {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter>
        <ProvedorNotificacao>
          <PainelOutrosProgramas />
        </ProvedorNotificacao>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('Integrações › Outros programas', () => {
  beforeEach(() => vi.clearAllMocks())

  it('sem o botão da API nova do Tiny (ele mora no bloco do Tiny)', async () => {
    renderizar()
    expect((await screen.findAllByText('n8n produção')).length).toBeGreaterThan(0)
    expect(screen.queryByRole('button', { name: /API nova/ })).toBeNull()
  })

  it('revogar pergunta antes; voltar não revoga', async () => {
    renderizar()
    fireEvent.click((await screen.findAllByRole('button', { name: 'Revogar' }))[0])
    const janela = await screen.findByRole('dialog')
    expect(within(janela).getByText(/para de entrar na hora/)).toBeInTheDocument()
    fireEvent.click(within(janela).getByRole('button', { name: 'Voltar' }))
    expect(revogarChaveApi).not.toHaveBeenCalled()
    fireEvent.click(screen.getAllByRole('button', { name: 'Revogar' })[0])
    fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Revogar' }))
    await waitFor(() => expect(revogarChaveApi).toHaveBeenCalled())
    expect(vi.mocked(revogarChaveApi).mock.calls[0][0]).toBe(7)
  })

  it('desligar um aviso para outro programa pergunta antes e chama a mesma porta', async () => {
    renderizar()
    fireEvent.click((await screen.findAllByRole('button', { name: 'ativo — desativar' }))[0])
    const janela = await screen.findByRole('dialog')
    expect(within(janela).getByText(/deixa de receber estes avisos/)).toBeInTheDocument()
    expect(alternarWebhook).not.toHaveBeenCalled()
    fireEvent.click(within(janela).getByRole('button', { name: 'Desligar' }))
    await waitFor(() => expect(alternarWebhook).toHaveBeenCalledWith(3, false))
  })
})
