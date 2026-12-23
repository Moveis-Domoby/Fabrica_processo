import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router'
import { ProvedorNotificacao } from '@/componentes/ui'
import { AvisosUrgentesNaCasca } from './AvisosUrgentesNaCasca'
import type { Aviso } from './api'

vi.mock('@/lib/supabase', () => ({ supabase: {} }))

/** SESSAO-86: a casca só traz o cartão (pedaço próprio) quando há urgente em aberto. */
const aviso = (urgente: boolean): Aviso => ({
  id: 1, tipo: 'cliente_aviso_entrega', titulo: 'Cliente quer falar com a logística', corpo: 'Pedido 900001 · ANA',
  card_id: 1, lida_em: null, criada_em: '2026-12-18T07:00:00Z', urgente, fechada_em: null, extra: { pedido: 900001 },
})
function desenhar(avisos: Aviso[]) {
  const cliente = new QueryClient()
  cliente.setQueryData(['avisos', 'u1'], avisos)
  render(
    <QueryClientProvider client={cliente}>
      <ProvedorNotificacao>
        <MemoryRouter>
          <AvisosUrgentesNaCasca usuarioId="u1" />
        </MemoryRouter>
      </ProvedorNotificacao>
    </QueryClientProvider>,
  )
}

describe('o cartão urgente na casca (SESSAO-86)', () => {
  it('com urgente em aberto, o cartão aparece', async () => {
    desenhar([aviso(true)])
    expect(await screen.findByRole('region', { name: 'Avisos urgentes' })).toBeInTheDocument()
  })
  it('sem urgente, nada é carregado', () => {
    desenhar([aviso(false)])
    expect(screen.queryByRole('region', { name: 'Avisos urgentes' })).not.toBeInTheDocument()
  })
})
