import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { SelosPedidoEsquecido } from './SelosPedidoEsquecido'
import { entregaVencida, textoNaoEntregue, textoProntoHa } from './textosPedidoEsquecido'

describe('os selos do pedido esquecido (SESSAO-79)', () => {
  it('escreve o "não entregue" como o dono pediu', () => {
    expect(
      textoNaoEntregue({
        dia: '2026-12-02',
        motivo: 'Entrega reagendada',
        observacao: 'Ficou para amanhã, quinta-feira (03/12), pela manhã',
        combinado: '2026-12-03',
      }),
    ).toBe('Não entregue em 02/12 · Entrega reagendada — “Ficou para amanhã, quinta-feira (03/12), pela manhã” · combinado para 03/12')
    expect(textoNaoEntregue({ dia: '2026-12-02', motivo: 'Cliente estava ausente' })).toBe(
      'Não entregue em 02/12 · Cliente estava ausente',
    )
  })
  it('conta os dias de pronto', () => {
    expect(textoProntoHa(0)).toBe('Pronto hoje')
    expect(textoProntoHa(1)).toBe('Pronto há 1 dia')
    expect(textoProntoHa(14)).toBe('Pronto há 14 dias')
  })
  it('a entrega vencida é a de antes de hoje', () => {
    expect(entregaVencida('2026-11-27', '2026-12-10')).toBe(true)
    expect(entregaVencida('2026-12-10', '2026-12-10')).toBe(false)
    expect(entregaVencida(null, '2026-12-10')).toBe(false)
  })
  it('mostra o transporte, o pronto em vermelho com a data passada e o não entregue', () => {
    render(
      <SelosPedidoEsquecido
        transporte="Shaolin Transportes"
        prontoHaDias={14}
        naoEntregue={{ dia: '2026-12-02', motivo: 'Entrega reagendada', combinado: '2026-12-03' }}
        dataPrevista="2026-11-27"
      />,
    )
    expect(screen.getByText('Shaolin Transportes')).toBeInTheDocument()
    const pronto = screen.getByText('Pronto há 14 dias')
    expect(pronto.className).toContain('danificado')
    expect(screen.getByText(/a data de entrega já passou/)).toBeInTheDocument()
    expect(screen.getByText(/Não entregue em 02\/12 · Entrega reagendada · combinado para 03\/12/)).toBeInTheDocument()
  })
  it('sem nada, não mostra nada', () => {
    const { container } = render(<SelosPedidoEsquecido dataPrevista={null} />)
    expect(container).toBeEmptyDOMElement()
  })
})
