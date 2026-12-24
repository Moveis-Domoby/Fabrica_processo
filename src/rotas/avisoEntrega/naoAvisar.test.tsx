import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ProvedorNotificacao } from '@/componentes/ui'
import { detalheDoNaoAvisar, faltaNoMotivo, rotuloDoMotivoNaoAvisar, textoDoSelo } from './api'
import { ModalNaoAvisar } from './AvisosDaRota'

/**
 * SESSAO-91 · "Não avisar" só com motivo (o dono, 23/12/2026): a janelinha com a
 * lista e o "Outro", o selo com o motivo e o "motivo não informado" dos
 * marcados antes.
 */
const rpc = vi.fn(async (nome: string, args: unknown) => ({ data: nome && args ? null : null, error: null as { message: string } | null }))
vi.mock('@/lib/supabase', () => ({ supabase: { rpc: (nome: string, args: unknown) => rpc(nome, args) } }))

beforeEach(() => rpc.mockClear())

describe('os motivos e o selo', () => {
  it('o motivo em língua de gente: o inteiro e o curto', () => {
    expect(rotuloDoMotivoNaoAvisar('cliente_pediu')).toBe('Cliente pediu para não receber mensagem')
    expect(rotuloDoMotivoNaoAvisar('cliente_pediu', null, true)).toBe('Cliente pediu')
    expect(rotuloDoMotivoNaoAvisar('ja_combinado', null, true)).toBe('Já combinado')
    expect(rotuloDoMotivoNaoAvisar('sem_whatsapp', null, true)).toBe('Sem WhatsApp')
    expect(rotuloDoMotivoNaoAvisar('outro', ' Vai buscar na loja ')).toBe('Outro: Vai buscar na loja')
    expect(rotuloDoMotivoNaoAvisar('outro', 'Vai buscar na loja', true)).toBe('Vai buscar na loja')
    expect(rotuloDoMotivoNaoAvisar('outro', 'Um texto bem comprido que não cabe no selo', true)).toBe('Um texto bem comprido que n…')
    expect(rotuloDoMotivoNaoAvisar(null)).toBe('motivo não informado')
    expect(rotuloDoMotivoNaoAvisar('nao_avisar')).toBe('motivo não informado')
  })

  it('o que falta para confirmar', () => {
    expect(faltaNoMotivo('', '')).toBe('Escolha o motivo.')
    expect(faltaNoMotivo('cliente_pediu', '')).toBeNull()
    expect(faltaNoMotivo('outro', '')).toMatch(/pelo menos 5 letras/)
    expect(faltaNoMotivo('outro', '  abcd  ')).toMatch(/pelo menos 5 letras/)
    expect(faltaNoMotivo('outro', 'abcde')).toBeNull()
    expect(faltaNoMotivo('outro', 'x'.repeat(301))).toMatch(/até 300 letras/)
  })

  it('antes da rodada: "Não avisar · <motivo curto>"; a marca antiga: "motivo não informado"', () => {
    expect(textoDoSelo({ situacao: 'agendado', nao_avisar: true, nao_avisar_motivo: 'cliente_pediu' })?.texto).toBe('Não avisar · Cliente pediu')
    expect(textoDoSelo({ situacao: 'agendado', nao_avisar: true })?.texto).toBe('Não avisar · motivo não informado')
  })

  it('depois da rodada: "Não avisado: <motivo>" (o que foi junto no aviso)', () => {
    const s = textoDoSelo({ situacao: 'nao_avisado', motivo: 'nao_avisar', nao_avisar: true, nao_avisar_motivo: 'sem_whatsapp' })
    expect(s?.texto).toBe('Não avisado: Sem WhatsApp')
    expect(textoDoSelo({ situacao: 'nao_avisado', motivo: 'nao_avisar', nao_avisar: true })?.texto).toBe('Não avisado: motivo não informado')
    // desmarcado depois da rodada: o que aconteceu continua aparecendo
    expect(textoDoSelo({ situacao: 'nao_avisado', motivo: 'nao_avisar', nao_avisar_motivo: 'outro', nao_avisar_texto: 'Mudou de casa' })?.texto).toBe(
      'Não avisado: Mudou de casa',
    )
    // o "sem celular" fica como estava
    expect(textoDoSelo({ situacao: 'nao_avisado', motivo: 'sem_celular' })?.texto).toBe('Não avisado: sem celular')
  })

  it('o detalhe: o texto inteiro, quem marcou e quando', () => {
    const d = detalheDoNaoAvisar({
      situacao: 'agendado',
      nao_avisar: true,
      nao_avisar_motivo: 'outro',
      nao_avisar_texto: 'Cliente vai buscar na loja',
      nao_avisar_por: 'Ana Logística',
      nao_avisar_em: '2026-12-23T21:58:00-03:00',
    })
    expect(d).toBe('Outro: Cliente vai buscar na loja. Marcado por Ana Logística em 23/12 às 21:58.')
    expect(detalheDoNaoAvisar({ situacao: 'agendado', nao_avisar: true })).toMatch(/não foi informado/)
  })
})

function montar(aviso: Parameters<typeof ModalNaoAvisar>[0]['aviso'] = null) {
  const aoFechar = vi.fn()
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ProvedorNotificacao>
        <ModalNaoAvisar cardId={77} aviso={aviso} aoFechar={aoFechar} />
      </ProvedorNotificacao>
    </QueryClientProvider>,
  )
  return { aoFechar }
}

describe('a janelinha "Por que não avisar o cliente?"', () => {
  it('as quatro opções; sem escolher, não confirma; "Outro" pede o texto (5 letras ou mais)', async () => {
    const { aoFechar } = montar()
    expect(screen.getByText('Por que não avisar o cliente?')).toBeInTheDocument()
    for (const t of ['Cliente pediu para não receber mensagem', 'Entrega já combinada direto com o cliente', 'Número sem WhatsApp ou errado', 'Outro'])
      expect(screen.getByRole('radio', { name: t })).toBeInTheDocument()
    const confirmar = screen.getByRole('button', { name: 'Confirmar' })
    expect(confirmar).toBeDisabled()
    fireEvent.click(screen.getByRole('radio', { name: 'Outro' }))
    expect(confirmar).toBeDisabled()
    const caixa = screen.getByLabelText('Qual é o motivo?')
    fireEvent.change(caixa, { target: { value: 'abc' } })
    expect(confirmar).toBeDisabled()
    expect(screen.getByText(/pelo menos 5 letras/)).toBeInTheDocument()
    fireEvent.change(caixa, { target: { value: 'Cliente vai buscar na loja' } })
    expect(confirmar).toBeEnabled()
    fireEvent.click(confirmar)
    await waitFor(() => expect(aoFechar).toHaveBeenCalled())
    expect(rpc).toHaveBeenCalledWith('plt_fn_programacao_nao_avisar', {
      p_card_id: 77,
      p_nao_avisar: true,
      p_motivo: 'outro',
      p_texto: 'Cliente vai buscar na loja',
    })
  })

  it('um motivo da lista confirma sem texto; "Cancelar" não marca nada', async () => {
    const { aoFechar } = montar()
    fireEvent.click(screen.getByRole('radio', { name: 'Número sem WhatsApp ou errado' }))
    expect(screen.queryByLabelText('Qual é o motivo?')).toBeNull()
    expect(screen.getByRole('button', { name: 'Confirmar' })).toBeEnabled()
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(aoFechar).toHaveBeenCalled()
    expect(rpc).not.toHaveBeenCalled()
  })

  it('trocar o motivo: abre preenchida, mostra o de hoje, e só confirma se mudar', async () => {
    const { aoFechar } = montar({
      situacao: 'agendado',
      nao_avisar: true,
      nao_avisar_motivo: 'cliente_pediu',
      nao_avisar_por: 'Ana Logística',
      nao_avisar_em: '2026-12-23T21:58:00-03:00',
    })
    expect(screen.getByRole('radio', { name: 'Cliente pediu para não receber mensagem' })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByText(/Marcado por Ana Logística em 23\/12 às 21:58/)).toBeInTheDocument()
    const confirmar = screen.getByRole('button', { name: 'Confirmar' })
    expect(confirmar).toBeDisabled()
    fireEvent.click(screen.getByRole('radio', { name: 'Entrega já combinada direto com o cliente' }))
    expect(confirmar).toBeEnabled()
    fireEvent.click(confirmar)
    await waitFor(() => expect(aoFechar).toHaveBeenCalled())
    expect(rpc).toHaveBeenCalledWith('plt_fn_programacao_nao_avisar', { p_card_id: 77, p_nao_avisar: true, p_motivo: 'ja_combinado', p_texto: null })
  })

  it('a marca antiga (sem motivo): abre vazia, para informar', () => {
    montar({ situacao: 'agendado', nao_avisar: true })
    expect(screen.getByText(/não foi informado/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Confirmar' })).toBeDisabled()
    expect(screen.getAllByRole('radio').every((r) => r.getAttribute('aria-checked') === 'false')).toBe(true)
  })
})
