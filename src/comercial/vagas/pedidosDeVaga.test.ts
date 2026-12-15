import { describe, expect, it } from 'vitest'
import { ehEcoDoMeuGesto, marcarMeuGesto, partesDaBarra, pinoPronto, ROTULO_ESTADO_VAGA } from './api'
import { chaveDaSaida, saidaDaChave, textoDaReserva } from '@/rotas/pedidosDeVaga'
import { destinoDoAviso } from '@/notificacoes/api'

describe('SESSAO-82b · o pino na fábrica', () => {
  it('"Simular" só libera com o endereço achado ou o pino mexido', () => {
    expect(pinoPronto({ achado: false, mexido: false })).toBe(false)
    expect(pinoPronto({ achado: true, mexido: false })).toBe(true)
    expect(pinoPronto({ achado: false, mexido: true })).toBe(true)
  })
})

describe('SESSAO-82b · a legenda "Reservado" tem conteúdo e a barra soma certo', () => {
  it('na rota + reservado + previsto + livre = 100, com o reservado no lugar dele', () => {
    const p = partesDaBarra({ capacidade: 20, na_rota: 3, reservado: 4, previsto: 3 })
    expect(p).toEqual({ naRota: 15, reservado: 20, previsto: 15, livre: 50 })
    expect(p.naRota + p.reservado + p.previsto + p.livre).toBe(100)
  })
  it('passando da capacidade, a barra para em 100 (o reservado vem antes do previsto)', () => {
    const p = partesDaBarra({ capacidade: 10, na_rota: 6, reservado: 6, previsto: 2 })
    expect(p.naRota + p.reservado + p.previsto + p.livre).toBeCloseTo(100)
    expect(p.reservado).toBeCloseTo(40)
    expect(p.previsto).toBe(0)
  })
})

describe('SESSAO-82b · as saídas e os textos', () => {
  it('a chave da saída vai e volta', () => {
    const s = { dia: '2026-12-16', caminhao_id: 3, rota: 2 }
    expect(saidaDaChave(chaveDaSaida(s))).toEqual(s)
    expect(saidaDaChave('lixo')).toBeNull()
  })
  it('"Reserva · vendedor · N volumes · bairro"', () => {
    expect(textoDaReserva({ vendedor: 'Géssica', volumes: 3, bairro: 'Ponta Negra' }, (n) => `${n} volumes`)).toBe(
      'Reserva · Géssica · 3 volumes · Ponta Negra',
    )
  })
  it('todos os estados têm texto de gente', () => {
    expect(Object.values(ROTULO_ESTADO_VAGA).every((t) => t.length > 3 && !/_/.test(t))).toBe(true)
  })
  it('os avisos novos abrem onde se resolve', () => {
    expect(destinoDoAviso({ tipo: 'vaga_pedido', card_id: null })).toBe('/fabrica/rotas/programacao?aba=vagas')
    expect(destinoDoAviso({ tipo: 'vaga_resposta', card_id: null })).toBe('/comercial/painel-do-vendedor?vagas=1')
  })
})

describe('SESSAO-82b · R2 · o eco do próprio gesto não relê', () => {
  it('o sinal que chega logo depois do gesto é eco; o que chega bem depois, não', () => {
    marcarMeuGesto()
    const agora = Date.now()
    expect(ehEcoDoMeuGesto(agora + 1000)).toBe(true)
    expect(ehEcoDoMeuGesto(agora + 60_000)).toBe(false)
  })
})
