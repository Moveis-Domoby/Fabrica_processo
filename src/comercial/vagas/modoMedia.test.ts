import { describe, expect, it } from 'vitest'
import { comUnidade, partesDaBarra, saidaOuDia, temVagas, textoDoDiaMedia } from './api'

describe('SESSAO-82d · o modo média (o limite do dia pela média de móveis)', () => {
  it('a unidade "moveis" no singular e no plural', () => {
    expect(comUnidade(1, 'moveis')).toBe('1 móvel')
    expect(comUnidade(16, 'moveis')).toBe('16 móveis')
  })
  it('no modo média sempre há dias para mostrar; no configurado, só com caminhão liberado', () => {
    expect(temVagas({ modo: 'media', algum_caminhao: false })).toBe(true)
    expect(temVagas({ modo: 'configurado', algum_caminhao: false })).toBe(false)
    expect(temVagas({ modo: 'configurado', algum_caminhao: true })).toBe(true)
    // o banco de antes (sem o modo) segue igual
    expect(temVagas({ algum_caminhao: false })).toBe(false)
  })
  it('o dia: "X de Y móveis" com as partes que existem', () => {
    expect(textoDoDiaMedia({ ocupado: 5, capacidade: 15, na_rota: 2, reservado: 0, previsto: 3 }, 'moveis')).toBe(
      '5 de 15 móveis · 2 na rota · 3 previstos',
    )
    expect(textoDoDiaMedia({ ocupado: 0, capacidade: 12, na_rota: 0, reservado: 0, previsto: 0 }, 'moveis')).toBe('0 de 12 móveis')
  })
  it('a barra do dia usa a média como capacidade', () => {
    expect(partesDaBarra({ capacidade: 16, na_rota: 4, reservado: 4, previsto: 8 })).toEqual({ naRota: 25, reservado: 25, previsto: 50, livre: 0 })
  })
  it('o pedido só do dia aparece como "o dia (caminhão a definir)"', () => {
    expect(saidaOuDia({ caminhao_id: null, caminhao_nome: null, rota: null })).toBe('o dia (caminhão a definir)')
    expect(saidaOuDia({ caminhao_id: 3, caminhao_nome: 'Hyundai HR', rota: 2 })).toBe('Hyundai HR · Saída 2')
  })
})
