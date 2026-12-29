import { describe, expect, it, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ModalMotivoEntrega } from './ModaisEntrega'
import * as api from './api'
import { motivoOutroValido } from './motivoOutro'

/**
 * SESSAO-100 (frente 3): "Outra opção" é o último botão da janela "Não
 * entregue"; o campo vira "Qual foi o motivo?", obrigatório (3 letras ou
 * números, até 200), e o confirmar fica travado sem ele. A data segue opcional,
 * mesmo com o texto igual a um motivo da lista (a regra olha o botão).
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
]

function abrir(tipo: 'nao_entregue' | 'desfazer_entrega' = 'nao_entregue') {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={cliente}>
      <ModalMotivoEntrega
        tipo={tipo}
        pedido={{ card_id: 77, numero: 990001, cliente_nome: 'Cliente inventado' }}
        aoFechar={() => {}}
      />
    </QueryClientProvider>,
  )
}

describe('"Outra opção" no "Não entregue" (SESSAO-100)', () => {
  beforeEach(() => {
    vi.mocked(api.listarMotivos).mockResolvedValue(MOTIVOS as never)
    vi.mocked(api.marcarNaoEntregue).mockClear().mockResolvedValue()
  })

  it('a regra do texto: 3 letras ou números, espaço, ponto e traço não contam, até 200', () => {
    expect(motivoOutroValido('ab')).toBe(false)
    expect(motivoOutroValido(' . - . ')).toBe(false)
    expect(motivoOutroValido('a.b-')).toBe(false)
    expect(motivoOutroValido('abc')).toBe(true)
    expect(motivoOutroValido('ç é 1')).toBe(true)
    expect(motivoOutroValido('x'.repeat(200))).toBe(true)
    expect(motivoOutroValido('x'.repeat(201))).toBe(false)
  })

  it('é o último botão, pede o texto com o cursor dentro e trava o confirmar', async () => {
    const usuario = userEvent.setup()
    abrir()
    await screen.findByRole('button', { name: 'Entrega reagendada' })
    const botoes = screen.getAllByRole('button', { pressed: false })
    expect(botoes[botoes.length - 1]).toHaveTextContent('Outra opção')
    await usuario.type(screen.getByLabelText('Detalhe (opcional)'), 'portão')
    await usuario.click(screen.getByRole('button', { name: 'Outra opção' }))
    const campo = screen.getByLabelText(/Qual foi o motivo\?/)
    expect(campo).toHaveFocus()
    expect(campo).toHaveValue('portão')
    expect(campo).toHaveAttribute('maxLength', '200')
    const confirmar = screen.getByRole('button', { name: 'Marcar não entregue' })
    await usuario.clear(campo)
    await usuario.type(campo, 'a .-')
    expect(confirmar).toBeDisabled()
    await usuario.type(campo, 'bc')
    expect(confirmar).toBeEnabled()
    // a data continua opcional
    expect(screen.getByLabelText('Para quando ficou combinado? (opcional)')).toBeInTheDocument()
    await usuario.click(confirmar)
    expect(api.marcarNaoEntregue).toHaveBeenCalledWith(
      expect.objectContaining({ cardId: 77, motivoId: null, observacao: 'a .-bc', dataCombinada: null }),
    )
  })

  it('texto igual a "Entrega reagendada" não torna a data obrigatória; voltar à lista devolve o detalhe', async () => {
    const usuario = userEvent.setup()
    abrir()
    await usuario.click(await screen.findByRole('button', { name: 'Outra opção' }))
    await usuario.type(screen.getByLabelText(/Qual foi o motivo\?/), 'Entrega reagendada')
    expect(screen.getByRole('button', { name: 'Marcar não entregue' })).toBeEnabled()
    await usuario.click(screen.getByRole('button', { name: 'Cliente estava ausente' }))
    expect(screen.getByLabelText('Detalhe (opcional)')).toHaveValue('Entrega reagendada')
  })

  it('o "Desfazer a entrega" não ganha a "Outra opção"', async () => {
    abrir('desfazer_entrega')
    await screen.findByRole('button', { name: 'Entrega reagendada' })
    expect(screen.queryByRole('button', { name: 'Outra opção' })).toBeNull()
  })
})
