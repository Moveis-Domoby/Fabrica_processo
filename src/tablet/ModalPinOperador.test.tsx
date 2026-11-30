import { describe, expect, it, vi, beforeEach } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { ModalPinOperador } from './ModalPinOperador'
import { ErroInstabilidade, pinIdentificar } from '@/autenticacao/api'

/**
 * SESSAO-58: o "quem é você?" do tablet (o PIN da pessoa). Com o servidor
 * fora, o PIN NÃO foi recusado: aviso âmbar, o PIN fica e o "Tentar de novo"
 * reenvia o mesmo. O PIN errado de verdade continua no vermelho e limpa.
 */
vi.mock('@/lib/supabase', () => ({ supabase: {} }))
vi.mock('@/autenticacao/api', () => {
  class ErroInstabilidade extends Error {}
  return {
    ErroInstabilidade,
    ehInstabilidade: (e: unknown) => e instanceof ErroInstabilidade,
    pinIdentificar: vi.fn(),
    pinVerificar: vi.fn(),
  }
})

const FRASE = 'O sistema está com instabilidade. Seu PIN não foi recusado — tente de novo em alguns minutos.'

function desenhar() {
  const aoIdentificado = vi.fn()
  render(<ModalPinOperador acao="Iniciar" setorId={2} aoFechar={() => {}} aoIdentificado={aoIdentificado} />)
  return { aoIdentificado }
}

function digitar(pin: string) {
  for (const d of pin) fireEvent.click(screen.getByRole('button', { name: `Dígito ${d}` }))
  fireEvent.click(screen.getByRole('button', { name: /^ok$/i }))
}

beforeEach(() => vi.clearAllMocks())

describe('ModalPinOperador — a queda do servidor (SESSAO-58)', () => {
  it('aviso âmbar, o PIN fica e o "Tentar de novo" reenvia o mesmo PIN', async () => {
    vi.mocked(pinIdentificar)
      .mockRejectedValueOnce(new ErroInstabilidade(FRASE))
      .mockResolvedValueOnce({ usuario_id: 'u1', nome: 'Pessoa', matricula: 'MDM-1', papel: 'operador' })
    const { aoIdentificado } = desenhar()
    digitar('1234')
    const aviso = await screen.findByRole('alert')
    expect(aviso).toHaveTextContent(FRASE)
    expect(aviso.className).toMatch(/atencao/)
    expect(screen.getByLabelText('PIN: 4 dígito(s)')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /tentar de novo/i }))
    await waitFor(() => expect(aoIdentificado).toHaveBeenCalled())
    expect(pinIdentificar).toHaveBeenNthCalledWith(2, '1234')
  })

  it('o PIN errado de verdade continua no vermelho e limpa o PIN', async () => {
    vi.mocked(pinIdentificar).mockRejectedValueOnce(new Error('PIN não encontrado.'))
    desenhar()
    digitar('1234')
    const erro = await screen.findByRole('alert')
    expect(erro).toHaveTextContent('PIN não encontrado.')
    expect(erro.className).toMatch(/danificado/)
    expect(screen.getByLabelText('PIN: 0 dígito(s)')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /tentar de novo/i })).not.toBeInTheDocument()
  })
})
