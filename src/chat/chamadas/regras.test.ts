import { describe, expect, it } from 'vitest'
import { cronometro, formatarDuracao, podeComecarChamada, podeEntrarNaChamada, podeLigarNaConversa, textoDaChamada } from './regras'

describe('regras das chamadas (SESSAO-63)', () => {
  it('liga em particular e grupo; nos avisos, não', () => {
    expect(podeLigarNaConversa('particular')).toBe(true)
    expect(podeLigarNaConversa('canal')).toBe(true)
    expect(podeLigarNaConversa('grupo')).toBe(true)
    expect(podeLigarNaConversa('avisos')).toBe(false)
    expect(podeLigarNaConversa('canal_avisos')).toBe(false)
    expect(podeLigarNaConversa(null)).toBe(false)
  })

  it('duração e cronômetro em português', () => {
    expect(formatarDuracao(38)).toBe('38 s')
    expect(formatarDuracao(240)).toBe('4 min')
    expect(formatarDuracao(3900)).toBe('1 h 05 min')
    expect(cronometro(7_000)).toBe('0:07')
    expect(cronometro(750_000)).toBe('12:30')
    expect(cronometro(3_723_000)).toBe('1:02:03')
  })

  const EU = 'eu'
  const OUTRO = 'outro'
  const c = (o: Partial<Parameters<typeof textoDaChamada>[0]>) => ({
    video: false,
    situacao: 'encerrada' as const,
    iniciada_por: OUTRO,
    duracao_s: 240,
    minha_resposta: 'atendeu' as const,
    ...o,
  })

  it('o texto da chamada na linha do tempo (para a junção)', () => {
    expect(textoDaChamada(c({}), EU)).toBe('📞 Chamada de voz · 4 min')
    expect(textoDaChamada(c({ video: true, duracao_s: 3900 }), EU)).toBe('🎥 Chamada de vídeo · 1 h 05 min')
    expect(textoDaChamada(c({ situacao: 'perdida', minha_resposta: 'perdeu', duracao_s: null }), EU)).toBe(
      '📞 Chamada perdida',
    )
    expect(textoDaChamada(c({ situacao: 'perdida', iniciada_por: EU, minha_resposta: 'ligou' }), EU)).toBe(
      '📞 Chamada de voz · não atendida',
    )
    expect(textoDaChamada(c({ situacao: 'cancelada', minha_resposta: 'perdeu' }), EU)).toBe('📞 Chamada perdida')
    expect(textoDaChamada(c({ situacao: 'cancelada', iniciada_por: EU, minha_resposta: 'ligou' }), EU)).toBe(
      '📞 Chamada de voz · cancelada',
    )
    expect(textoDaChamada(c({ situacao: 'recusada', iniciada_por: EU }), EU)).toBe('📞 Chamada de voz · recusada')
    expect(textoDaChamada(c({ situacao: 'em_andamento', video: true }), EU)).toBe('🎥 Chamada de vídeo em andamento')
    // grupo: outros falaram, eu não atendi
    expect(textoDaChamada(c({ minha_resposta: 'perdeu' }), EU)).toBe('📞 Chamada perdida')
    expect(textoDaChamada(c({ minha_resposta: 'recusou' }), EU)).toBe('📞 Chamada de voz · recusada')
  })
})


describe('SESSAO-68 · quem liga e quem entra (o espelho do banco)', () => {
  const base = { ligadas: true, tipo: 'canal' }
  it('chave da empresa desligada: ninguém liga nem entra', () => {
    expect(podeComecarChamada({ ...base, ligadas: false })).toBe(false)
    expect(podeEntrarNaChamada({ ...base, ligadas: false })).toBe(false)
  })
  it('grupo: todos · só administradores · desligadas', () => {
    expect(podeComecarChamada({ ...base, chamadas: 'todos' })).toBe(true)
    expect(podeComecarChamada({ ...base, chamadas: 'admins' })).toBe(false)
    expect(podeComecarChamada({ ...base, chamadas: 'admins', administra: true })).toBe(true)
    expect(podeEntrarNaChamada({ ...base, chamadas: 'admins' })).toBe(true)
    expect(podeComecarChamada({ ...base, chamadas: 'desligadas', administra: true })).toBe(false)
    expect(podeEntrarNaChamada({ ...base, chamadas: 'desligadas' })).toBe(false)
  })
  it('tablet: não começa chamada, não recebe particular, entra na do grupo', () => {
    expect(podeComecarChamada({ ...base, souTablet: true })).toBe(false)
    expect(podeEntrarNaChamada({ ...base, souTablet: true })).toBe(true)
    expect(podeComecarChamada({ ligadas: true, tipo: 'particular', outroNaoAtende: true })).toBe(false)
    expect(podeEntrarNaChamada({ ligadas: true, tipo: 'particular', souTablet: true })).toBe(false)
    expect(podeComecarChamada({ ligadas: true, tipo: 'particular' })).toBe(true)
  })
  it('canais de avisos continuam sem chamada', () => {
    expect(podeComecarChamada({ ligadas: true, tipo: 'avisos' })).toBe(false)
  })
})
