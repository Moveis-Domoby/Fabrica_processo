import { describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { textoDaBolinha } from './bolinhas'
import type { BolinhaDoPedido } from './bolinhas'
import { BolinhasDoPedido } from './BolinhasDoPedido'
import { corCss, ehCorDoSetor } from './corDoSetor'

/** SESSAO-100 (frente 2): o texto do balão, a cor e o toque que não marca o pedido. */
const b = (nome: string, n: number, etapas: BolinhaDoPedido['etapas'], extra: Partial<BolinhaDoPedido> = {}): BolinhaDoPedido => ({
  setor_id: Math.round(Math.random() * 1e6),
  nome,
  n,
  etapas,
  cor: 'azul',
  ...extra,
})

describe('o texto do balão da bolinha', () => {
  it('os seis casos da demanda', () => {
    const uma = b('LIMPEZA E EMBALAGEM', 1, [{ etapa: 'A LIMPAR', n: 1 }])
    expect(textoDaBolinha(uma, [uma])).toBe('LIMPEZA E EMBALAGEM · A LIMPAR')
    const varias = b('FITAMENTO', 4, [{ etapa: 'A FITAR', n: 4 }])
    expect(textoDaBolinha(varias, [varias])).toBe('FITAMENTO · A FITAR · 4 peças')
    const duas = b('LIMPEZA E EMBALAGEM', 3, [
      { etapa: 'A LIMPAR', n: 2 },
      { etapa: 'EXPEDIÇÃO', n: 1 },
    ])
    expect(textoDaBolinha(duas, [duas])).toBe('LIMPEZA E EMBALAGEM · 2 em A LIMPAR, 1 em EXPEDIÇÃO')
    const cnc = b('CNC', 1, [{ etapa: 'A USINAR', n: 1 }])
    const pronta = b('PEDIDOS EM AGUARDO', 1, [{ n: 1 }], { pronta: true })
    expect(textoDaBolinha(cnc, [cnc, pronta])).toBe('CNC · A USINAR · 1 de 2 peças')
    expect(textoDaBolinha(pronta, [pronta])).toBe('Expedição · pronta')
    const pcp = b('PCP', 1, [{ n: 1, sem_liberar: true }])
    expect(textoDaBolinha(pcp, [pcp])).toBe('PCP · ainda sem liberar')
  })

  it('prontas em quantidade e pronta num pedido em dois setores', () => {
    const prontas = b('PEDIDOS EM AGUARDO', 3, [{ n: 3 }], { pronta: true })
    expect(textoDaBolinha(prontas, [prontas])).toBe('Expedição · 3 prontas')
    const pronta = b('PEDIDOS EM AGUARDO', 1, [{ n: 1 }], { pronta: true })
    const mont = b('MONTAGEM', 1, [{ etapa: 'A MONTAR', n: 1 }])
    expect(textoDaBolinha(pronta, [mont, pronta])).toBe('Expedição · pronta · 1 de 2 peças')
  })

  it('só os 12 nomes viram cor; sem cor = nulo (a bolinha vazada)', () => {
    expect(corCss('marinho')).toBe('var(--dm-setor-marinho)')
    expect(corCss('#ff0000')).toBeNull()
    expect(corCss(null)).toBeNull()
    expect(ehCorDoSetor('oliva')).toBe(true)
  })
})

describe('a bolinha no card', () => {
  it('nada sem peça (só frete); o nome acessível é o texto do balão', () => {
    const { container } = render(<BolinhasDoPedido setores={null} />)
    expect(container).toBeEmptyDOMElement()
    const s = [b('CNC', 1, [{ etapa: 'A USINAR', n: 1 }])]
    render(<BolinhasDoPedido setores={s} />)
    expect(screen.getByRole('button', { name: 'CNC · A USINAR' })).toBeInTheDocument()
  })

  it('o balão abre na hora com o mouse, com o toque e com o teclado; fecha no ESC; o toque não marca o pedido', async () => {
    const usuario = userEvent.setup()
    const marcou = vi.fn()
    const s = [b('CNC', 1, [{ etapa: 'A USINAR', n: 1 }]), b('PEDIDOS EM AGUARDO', 1, [{ n: 1 }], { pronta: true })]
    render(
      <label>
        <input type="checkbox" onChange={marcou} />
        <BolinhasDoPedido setores={s} />
      </label>,
    )
    const bolinha = screen.getByRole('button', { name: 'CNC · A USINAR · 1 de 2 peças' })
    fireEvent.mouseEnter(bolinha)
    expect(screen.getByRole('tooltip')).toHaveTextContent('CNC · A USINAR · 1 de 2 peças')
    fireEvent.mouseLeave(bolinha)
    expect(screen.queryByRole('tooltip')).toBeNull()
    await usuario.click(bolinha)
    expect(screen.getByRole('tooltip')).toBeInTheDocument()
    expect(marcou).not.toHaveBeenCalled()
    await usuario.keyboard('{Escape}')
    expect(screen.queryByRole('tooltip')).toBeNull()
    bolinha.focus()
    await usuario.keyboard('{Enter}')
    expect(screen.getByRole('tooltip')).toBeInTheDocument()
    expect(marcou).not.toHaveBeenCalled()
  })
})
