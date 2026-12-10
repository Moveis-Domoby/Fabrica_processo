import { describe, expect, it, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ModalMotivoEntrega } from './ModaisEntrega'
import * as api from './api'
import { hojeNaFabrica } from './diaDaEntrega'

/**
 * SESSAO-79 (frente 3): a janela "Não entregue" pergunta "Para quando ficou
 * combinado?" — obrigatória na entrega reagendada, opcional nos outros motivos,
 * escondida no pedido cancelado — e, para quem programa, oferece "Já colocar
 * na rota de dd/mm" (marcado). O entregador não vê essa opção.
 */
vi.mock('@/lib/supabase', () => ({ supabase: {} }))
vi.mock('@/componentes/ui/notificacao-contexto', async (original) => {
  const real = await original<typeof import('@/componentes/ui/notificacao-contexto')>()
  return { ...real, useNotificacao: () => () => {} }
})
vi.mock('./api', async (original) => {
  const real = await original<typeof import('./api')>()
  return { ...real, listarMotivos: vi.fn(), marcarNaoEntregue: vi.fn() }
})

const MOTIVOS = [
  { id: 1, tipo: 'nao_entregue', texto: 'Cliente estava ausente', ordem: 10, ativo: true },
  { id: 2, tipo: 'nao_entregue', texto: 'Entrega reagendada', ordem: 40, ativo: true },
  { id: 3, tipo: 'nao_entregue', texto: 'Cliente cancelou o pedido', ordem: 90, ativo: true },
]

function abrir(podeProgramar: boolean) {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={cliente}>
      <ModalMotivoEntrega
        tipo="nao_entregue"
        pedido={{ card_id: 77, numero: 14038, cliente_nome: 'Cliente de Emaús' }}
        podeProgramar={podeProgramar}
        aoFechar={() => {}}
      />
    </QueryClientProvider>,
  )
}

/** Amanhã, em AAAA-MM-DD, pelo fuso da fábrica. */
const amanha = () => {
  const [a, m, d] = hojeNaFabrica().split('-').map(Number)
  return new Date(Date.UTC(a!, m! - 1, d! + 1)).toISOString().slice(0, 10)
}

describe('"Não entregue" com a data combinada (SESSAO-79)', () => {
  beforeEach(() => {
    vi.mocked(api.listarMotivos).mockResolvedValue(MOTIVOS as never)
    vi.mocked(api.marcarNaoEntregue).mockResolvedValue()
  })

  it('na entrega reagendada a data é obrigatória; com ela, a logística já coloca na rota', async () => {
    const usuario = userEvent.setup()
    abrir(true)
    await usuario.click(await screen.findByRole('button', { name: 'Entrega reagendada' }))
    const campo = screen.getByLabelText('Para quando ficou combinado?')
    const botao = screen.getByRole('button', { name: 'Marcar não entregue' })
    expect(botao).toBeDisabled()
    const dia = amanha()
    await usuario.type(campo, dia)
    expect(botao).toBeEnabled()
    const [, m, d] = dia.split('-')
    const caixa = screen.getByRole('checkbox', { name: new RegExp(`Já colocar na rota de ${d}/${m}`) })
    expect(caixa).toBeChecked()
    await usuario.click(botao)
    expect(api.marcarNaoEntregue).toHaveBeenCalledWith(
      expect.objectContaining({ cardId: 77, motivoId: 2, dataCombinada: dia, colocarNaRota: true }),
    )
  })

  it('o entregador dá a data, mas não vê o "Já colocar na rota"', async () => {
    const usuario = userEvent.setup()
    abrir(false)
    await usuario.click(await screen.findByRole('button', { name: 'Entrega reagendada' }))
    await usuario.type(screen.getByLabelText('Para quando ficou combinado?'), amanha())
    expect(screen.queryByRole('checkbox', { name: /Já colocar na rota/ })).toBeNull()
    await usuario.click(screen.getByRole('button', { name: 'Marcar não entregue' }))
    expect(api.marcarNaoEntregue).toHaveBeenCalledWith(
      expect.objectContaining({ motivoId: 2, dataCombinada: amanha(), colocarNaRota: false }),
    )
  })

  it('nos outros motivos a data é opcional; no pedido cancelado ela some', async () => {
    const usuario = userEvent.setup()
    abrir(true)
    await usuario.click(await screen.findByRole('button', { name: 'Cliente estava ausente' }))
    expect(screen.getByLabelText('Para quando ficou combinado? (opcional)')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Marcar não entregue' })).toBeEnabled()
    await usuario.click(screen.getByRole('button', { name: 'Cliente cancelou o pedido' }))
    expect(screen.queryByLabelText(/Para quando ficou combinado/)).toBeNull()
  })
})
