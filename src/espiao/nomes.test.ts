import { describe, expect, it } from 'vitest'
import { quantosDe } from '@/espiao/nomes'

describe('SESSAO-75 · o "Encerrar e apagar" diz o que some, no singular e no plural', () => {
  it('1 conta temporária, 2 contas temporárias; 1 card, 3 cards', () => {
    expect(quantosDe('plt_usuarios', 1)).toBe('1 conta temporária')
    expect(quantosDe('plt_usuarios', 2)).toBe('2 contas temporárias')
    expect(quantosDe('plt_cards', 1)).toBe('1 card')
    expect(quantosDe('plt_cards', 3)).toBe('3 cards')
    expect(quantosDe('tabela_nova', 1)).toBe('1 outro registro')
  })
})
