import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'
import { ProvedorNotificacao } from '@/componentes/ui'
import { AvisosUrgentes } from './AvisosUrgentes'
import { destinoDoAviso, pedidoDoAviso, urgenteAberto } from './api'
import type { Aviso } from './api'

const lerUrgente = vi.fn<(id: number) => Promise<void>>(async () => undefined)
const fecharUrgente = vi.fn<(id: number) => Promise<void>>(async () => undefined)
vi.mock('@/lib/supabase', () => ({ supabase: {} }))
vi.mock('./api', async (original) => ({
  ...(await original<typeof import('./api')>()),
  lerUrgente: (id: number) => lerUrgente(id),
  fecharUrgente: (id: number) => fecharUrgente(id),
}))

/**
 * SESSAO-86 (o dono, 17/12): o aviso urgente de quem remarca a entrega — o
 * cartão no canto da tela até o "Li"; o "X" só para o super admin; o "Remarcar"
 * só no "Preciso remarcar", enquanto o pedido está fora da rota.
 */
const urgente = (id: number, extra: Aviso['extra'], titulo = 'Cliente tirado da rota de 18/12: não confirmou'): Aviso => ({
  id,
  tipo: 'cliente_aviso_entrega',
  titulo,
  corpo: `Pedido ${900000 + id} · CLIENTE ${id} · respondeu às 18:40. Entenda com ele o motivo.`,
  card_id: id,
  lida_em: null,
  criada_em: `2026-12-17T21:${String(10 + id).padStart(2, '0')}:00Z`,
  urgente: true,
  fechada_em: null,
  extra,
})

function Endereco() {
  const { pathname, search } = useLocation()
  return <output data-testid="endereco">{pathname + search}</output>
}

function desenhar(avisos: Aviso[]) {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  cliente.setQueryData(['avisos', 'u1'], avisos)
  render(
    <QueryClientProvider client={cliente}>
      <ProvedorNotificacao>
      <MemoryRouter initialEntries={['/inicio']}>
        <Routes>
          <Route path="*" element={<><AvisosUrgentes usuarioId="u1" /><Endereco /></>} />
        </Routes>
      </MemoryRouter>
      </ProvedorNotificacao>
    </QueryClientProvider>,
  )
  return cliente
}

describe('Aviso urgente de quem remarca a entrega (SESSAO-86)', () => {
  it('o cartão mostra o selo, o título, o corpo, a hora e o "Li"; o "Remarcar" leva a Programar já no pedido', () => {
    desenhar([urgente(1, { pedido: 900001, remarcar: true, fora_da_rota: true, conversa_id: 77 })])
    expect(screen.getByRole('region', { name: 'Avisos urgentes' })).toBeInTheDocument()
    expect(screen.getAllByText('Urgente').length).toBeGreaterThan(0)
    expect(screen.getByText(/Cliente tirado da rota/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Abrir a conversa/ })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Fechar este aviso/ })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /Remarcar/ }))
    expect(screen.getByTestId('endereco').textContent).toBe('/fabrica/rotas/programacao?busca=900001')
  })

  it('o "Li" tira o cartão (otimista) e chama a porta', async () => {
    desenhar([urgente(1, { pedido: 900001 })])
    fireEvent.click(screen.getByRole('button', { name: 'Li' }))
    await waitFor(() => expect(lerUrgente).toHaveBeenCalledWith(1))
    expect(screen.queryByRole('region', { name: 'Avisos urgentes' })).not.toBeInTheDocument()
  })

  it('o "X" aparece só quando o banco diz que pode (o super admin) e não conta como "Li"', async () => {
    desenhar([urgente(1, { pedido: 900001, pode_fechar: true })])
    fireEvent.click(screen.getByRole('button', { name: /Fechar este aviso/ }))
    await waitFor(() => expect(fecharUrgente).toHaveBeenCalledWith(1))
    expect(screen.queryByRole('region', { name: 'Avisos urgentes' })).not.toBeInTheDocument()
  })

  it('depois de remarcado: "Remarcado para dd/mm por Fulano" no lugar do "Remarcar"', () => {
    desenhar([urgente(1, { pedido: 900001, remarcar: true, remarcado: { dia: '2026-12-20', por: 'João Lucas' } })])
    expect(screen.getByText(/Remarcado para 20\/12 por João Lucas/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Remarcar/ })).not.toBeInTheDocument()
  })

  it('"Falar com logística" não tem "Remarcar"', () => {
    desenhar([urgente(1, { pedido: 900001, conversa_id: 5 }, 'Cliente quer falar com a logística (entrega de 18/12)')])
    expect(screen.queryByRole('button', { name: /Remarcar/ })).not.toBeInTheDocument()
  })

  it('a partir de 4: os 3 mais novos (o mais novo em cima) e "mais N"', () => {
    desenhar([4, 3, 2, 1].map((i) => urgente(i, { pedido: 900000 + i })))
    const cartoes = screen.getAllByRole('article')
    expect(cartoes).toHaveLength(3)
    expect(cartoes[0]).toHaveAccessibleName(/Urgente/)
    expect(screen.getByText(`Pedido 900004 · CLIENTE 4 · respondeu às 18:40. Entenda com ele o motivo.`)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'mais 1' }))
    expect(screen.getAllByRole('article')).toHaveLength(4)
  })

  it('"Recolher" vira uma pílula que continua no canto (não é "Li"); tocar nela abre de novo', () => {
    desenhar([2, 1].map((i) => urgente(i, { pedido: 900000 + i })))
    fireEvent.click(screen.getByRole('button', { name: 'Recolher' }))
    expect(screen.queryAllByRole('article')).toHaveLength(0)
    expect(lerUrgente).not.toHaveBeenCalledWith(2)
    fireEvent.click(screen.getByRole('button', { name: /2 avisos urgentes/ }))
    expect(screen.getAllByRole('article')).toHaveLength(2)
  })

  it('lido, fechado ou comum não vira cartão', () => {
    desenhar([
      { ...urgente(1, {}), lida_em: '2026-12-17T22:00:00Z' },
      { ...urgente(2, {}), fechada_em: '2026-12-17T22:00:00Z' },
      { ...urgente(3, {}), urgente: false },
    ])
    expect(screen.queryByRole('region', { name: 'Avisos urgentes' })).not.toBeInTheDocument()
  })
})

describe('o toque no aviso do sino (SESSAO-86)', () => {
  it('"Preciso remarcar" abre Programar no pedido; os outros dois, a rota programada', () => {
    const base = { tipo: 'cliente_aviso_entrega', card_id: 1 }
    expect(destinoDoAviso({ ...base, titulo: 'Cliente tirado da rota de 18/12: não confirmou', corpo: 'Pedido 900001 · ANA' }))
      .toBe('/fabrica/rotas/programacao?busca=900001')
    expect(destinoDoAviso({ ...base, titulo: 'Cliente quer falar com a logística (entrega de 18/12)', corpo: 'Pedido 900002 · BIA' }))
      .toBe('/fabrica/rotas/programacao?aba=programadas')
    expect(pedidoDoAviso({ corpo: 'sem número', extra: { pedido: 7 } })).toBe(7)
    expect(urgenteAberto({ urgente: true, lida_em: null, fechada_em: null })).toBe(true)
  })
})
