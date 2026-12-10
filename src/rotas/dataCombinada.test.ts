import { describe, expect, it } from 'vitest'
import { regraDataCombinada } from './dataCombinada'

describe('a data combinada no "não entregue" (SESSAO-79)', () => {
  it('é obrigatória na entrega reagendada, com ou sem acento e maiúscula', () => {
    expect(regraDataCombinada('Entrega reagendada')).toBe('obrigatoria')
    expect(regraDataCombinada('  ENTREGA  REAGENDADA ')).toBe('obrigatoria')
  })
  it('some no pedido cancelado', () => {
    expect(regraDataCombinada('Cliente cancelou o pedido')).toBe('escondida')
  })
  it('é opcional nos outros motivos e sem motivo', () => {
    expect(regraDataCombinada('Cliente estava ausente')).toBe('opcional')
    expect(regraDataCombinada('Caminhão quebrou')).toBe('opcional')
    expect(regraDataCombinada(null)).toBe('opcional')
  })
})
