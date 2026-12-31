import { describe, expect, it } from 'vitest'
import { ROTULO_SEM_MARCA, SELO_ENCERRADO, avisoDoPlano, estadoDaChapa, linhaDoCorte, maquinaDoSetor, minutos } from './corte'

describe('SESSAO-96 · a linha do corte no card', () => {
  it('só na SECC e na CNC', () => {
    expect(maquinaDoSetor('cnc')).toBe('cnc')
    expect(maquinaDoSetor('secc')).toBe('sec')
    expect(maquinaDoSetor('montagem')).toBeNull()
    expect(linhaDoCorte({ cnc: [4, 2, 3451] }, null)).toBeNull()
  })

  it('"CNC: 2 de 4 chapas · 58 min previstos" — a palavra "previsto" sempre aparece', () => {
    expect(linhaDoCorte({ cnc: [4, 2, 3451] }, 'cnc')?.texto).toBe('CNC: 2 de 4 chapas · 58 min previstos')
    expect(linhaDoCorte({ cnc: [1, 0, 833] }, 'cnc')?.texto).toBe('CNC: 0 de 1 chapa · 14 min previstos')
    // a seccionadora não tem tempo calculado pelo FACTORY: sem o tempo
    expect(linhaDoCorte({ sec: [1, 0, 0] }, 'sec')?.texto).toBe('SECC: 0 de 1 chapa')
  })

  it('sem projeto ou sem chapa nesta máquina, nada aparece', () => {
    expect(linhaDoCorte(undefined, 'cnc')).toBeNull()
    expect(linhaDoCorte({ sec: [1, 0, 0] }, 'cnc')).toBeNull()
  })

  it('tudo cortado: "todas as chapas cortadas"; o aviso do plano que mudou vai junto', () => {
    const l = linhaDoCorte({ cnc: [4, 4, 3451], mudou: true }, 'cnc')
    expect(l).toEqual({ texto: 'CNC: todas as chapas cortadas', todas: true, mudou: true })
  })

  it('o tempo e o aviso em português de gente', () => {
    expect(minutos(3451)).toBe('58 min')
    expect(minutos(4320)).toBe('1 h 12 min')
    expect(minutos(3600)).toBe('1 h')
    expect(avisoDoPlano(2)).toBe('O plano mudou depois de 2 chapas cortadas. Confira o que ainda falta.')
    expect(avisoDoPlano(1)).toContain('1 chapa cortada')
    expect(avisoDoPlano(0)).toBeNull()
  })
})

describe('SESSAO-96c · o projeto de pedido encerrado', () => {
  it('o selo diz o motivo em português de gente', () => {
    expect(SELO_ENCERRADO.entregue).toBe('Pedido entregue')
    expect(SELO_ENCERRADO.cancelado).toBe('Pedido cancelado')
    expect(SELO_ENCERRADO.concluido).toBe('Produção concluída')
  })

  it('nada é marcado como cortado sozinho: a chapa sem marca do encerrado é "sem registro de corte"', () => {
    expect(estadoDaChapa(null, null)).toBe('a_cortar')
    expect(estadoDaChapa(null, 'entregue')).toBe('sem_registro')
    expect(estadoDaChapa(null, 'concluido')).toBe('sem_registro')
    expect(estadoDaChapa('2026-12-30T10:00:00Z', 'entregue')).toBe('cortada')
    expect(estadoDaChapa('2026-12-30T10:00:00Z', null)).toBe('cortada')
    expect(ROTULO_SEM_MARCA.sem_registro).toBe('Sem registro de corte')
    expect(ROTULO_SEM_MARCA.a_cortar).toBe('A cortar')
  })
})
