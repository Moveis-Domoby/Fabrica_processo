import { describe, expect, it } from 'vitest'
import {
  dataCurta,
  diferenca,
  haQuantosDias,
  lugar,
  mil,
  nomeDoMes,
  partesDoMovel,
  previstoCurto,
  reais,
  reaisInteiro,
  resumoDosItens,
  telefoneDeGente,
  textoAtraso,
  textoDoPeriodo,
} from './api'

const HOJE = '2026-12-23'

describe('SESSAO-83 · os formatos do Painel do vendedor', () => {
  it('o período: o mês até ontem contra os mesmos dias; o mês fechado; o dia 1', () => {
    expect(textoDoPeriodo({ periodo: { de: '2026-12-01', ate: '2026-12-22', de_antes: '2026-11-01', ate_antes: '2026-11-22' } })).toBe(
      '1 a 22 de dezembro, comparado com 1 a 22 de novembro',
    )
    expect(textoDoPeriodo({ periodo: { de: '2026-11-01', ate: '2026-11-30', de_antes: '2026-10-01', ate_antes: '2026-10-31' } })).toBe(
      '1 a 30 de novembro, comparado com 1 a 31 de outubro',
    )
    expect(textoDoPeriodo({ periodo: { de: '2026-03-01', ate: '2026-03-30', de_antes: '2026-02-01', ate_antes: '2026-02-28' } })).toBe(
      '1 a 30 de março, comparado com 1 a 28 de fevereiro',
    )
    expect(textoDoPeriodo({ periodo: { de: '2026-12-01', ate: '2026-12-01', de_antes: '2026-11-01', ate_antes: '2026-11-01' } })).toBe(
      '1 de dezembro, comparado com 1 de novembro',
    )
    expect(textoDoPeriodo({ sem_dias_fechados: true, periodo: { de: '2027-01-01', ate: '2026-12-31', de_antes: '2026-12-01', ate_antes: '2026-11-30' } })).toBe(
      'Ainda sem dias fechados',
    )
  })

  it('a diferença: ▲/▼ com a %, "Igual", e nada sem base anterior', () => {
    expect(diferenca(84096, 149574)).toEqual({ texto: '▼ 44%', sobe: false })
    expect(diferenca(75, 60)).toEqual({ texto: '▲ 25%', sobe: true })
    expect(diferenca(100, 100)).toEqual({ texto: 'Igual', sobe: null })
    expect(diferenca(100, 0)).toBeNull()
  })

  it('o previsto e o atraso: só no grupo dos atrasados; "hoje"; sem data', () => {
    expect(textoAtraso('2026-12-07', HOJE, 1)).toBe('16 dias de atraso')
    expect(textoAtraso('2026-12-22', HOJE, 1)).toBe('1 dia de atraso')
    expect(textoAtraso('2026-12-23', HOJE, 2)).toBe('hoje')
    expect(textoAtraso('2026-12-20', HOJE, 5)).toBe('')
    expect(previstoCurto('2026-12-07', HOJE, 1)).toBe('16 dias de atraso')
    expect(previstoCurto('2026-12-28', HOJE, 4)).toBe('Previsto 28/12')
    expect(previstoCurto(null, HOJE, 6)).toBe('Sem data prevista')
    expect(dataCurta('2027-01-10', HOJE)).toBe('10/01/2027')
  })

  it('o telefone, o dinheiro, os dias e o móvel', () => {
    expect(telefoneDeGente('84999998256')).toBe('(84) 99999-8256')
    expect(telefoneDeGente('8433331234')).toBe('(84) 3333-1234')
    expect(reais(599)).toBe('R$ 599')
    expect(reais(25585.2)).toBe('R$ 25.585,20')
    expect(reaisInteiro(84095.9)).toBe('R$ 84.096')
    expect(mil(124000)).toBe('R$ 124 mil')
    expect(mil(124000, true)).toBe('124 mil')
    expect(mil(0)).toBe('sem vendas')
    expect(haQuantosDias(99)).toBe('há 99 dias')
    expect(haQuantosDias(1)).toBe('ontem')
    expect(nomeDoMes('2026-12')).toBe('Dezembro de 2026')
    expect(partesDoMovel('Estante Basic 15 nichos - Branca - 90 × 182 × 30')).toEqual({ nome: 'Estante Basic 15 nichos', detalhe: 'Branca · 90 × 182 × 30' })
    expect(resumoDosItens(1, 'Mesa executiva industrial - Preta - 120 x 60')).toBe('Mesa executiva industrial')
    expect(resumoDosItens(3, 'Qualquer')).toBe('3 itens')
    expect(lugar('Tirol', 'Natal')).toBe('Tirol, Natal')
    expect(lugar('Tirol', 'Natal', true)).toBe('Retirada na loja')
  })
})
