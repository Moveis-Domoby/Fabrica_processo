// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { Limite, arredondar, codificarRecado, corDaPessoa, emojiValido, lerRecado } from './protocolo'
import type { Recado } from './protocolo'
import { QuadroRabiscos } from './useRecursos'
import { acaoDaTecla } from './atalhos'

/**
 * SESSAO-72 — as peças puras dos recursos da chamada: o que passa pela sala
 * (conferido na chegada), o limite de frequência, o quadro dos rabiscos (que
 * somem sozinhos) e os atalhos de teclado. A chamada de verdade (duas abas, o
 * servidor local) está no diário e no portão.
 */
const bytes = (o: unknown) => new TextEncoder().encode(JSON.stringify(o))

describe('o recado da sala: só o formato certo passa', () => {
  it('ida e volta', () => {
    const r: Recado = { t: 'traco', de: 'ana', id: 'x1', c: 2, p: [0.1, 0.2, 0.3, 0.4] }
    expect(lerRecado(codificarRecado(r))).toEqual(r)
    expect(lerRecado(bytes({ t: 'mao', on: true, em: 5 }))).toEqual({ t: 'mao', on: true, em: 5 })
    expect(lerRecado(bytes({ t: 'estado', mao: null, rabiscos: true }))).toEqual({ t: 'estado', mao: null, rabiscos: true })
  })
  it('reação: só emoji de verdade (nada de texto disfarçado)', () => {
    expect(emojiValido('👍')).toBe(true)
    expect(emojiValido('❤️')).toBe(true)
    expect(emojiValido('🇧🇷')).toBe(true)
    expect(emojiValido('oi')).toBe(false)
    expect(emojiValido('👍'.repeat(20))).toBe(false)
    expect(lerRecado(bytes({ t: 'reacao', e: '<b>x</b>' }))).toBeNull()
  })
  it('traço: cor da lista, pontos 0–1 em pares e com teto; o resto é ignorado', () => {
    expect(lerRecado(bytes({ t: 'traco', de: 'a', id: 'x', c: 9, p: [0, 0] }))).toBeNull()
    expect(lerRecado(bytes({ t: 'traco', de: 'a', id: 'x', c: 0, p: [0.1] }))).toBeNull()
    expect(lerRecado(bytes({ t: 'traco', de: 'a', id: 'x', c: 0, p: [5, 5] }))).toBeNull()
    expect(lerRecado(bytes({ t: 'traco', de: 'a', id: 'x', c: 0, p: Array(200).fill(0.5) }))).toBeNull()
    expect(lerRecado(bytes({ t: 'outra_coisa' }))).toBeNull()
    expect(lerRecado(new TextEncoder().encode('não é json'))).toBeNull()
  })
  it('moderação: só o aviso de silenciar; o nome vem cortado', () => {
    expect(lerRecado(bytes({ t: 'moderacao', acao: 'silenciou', por: 'Ana' }))).toEqual({ t: 'moderacao', acao: 'silenciou', por: 'Ana' })
    expect(lerRecado(bytes({ t: 'moderacao', acao: 'apagou', por: 'Ana' }))).toBeNull()
    expect((lerRecado(bytes({ t: 'moderacao', acao: 'silenciou', por: 'x'.repeat(500) })) as { por: string }).por).toHaveLength(80)
  })
  it('coordenadas arredondadas a 1/1000 e presas em 0–1; a cor de cada pessoa é sempre a mesma', () => {
    expect(arredondar(0.12345)).toBe(0.123)
    expect(arredondar(-1)).toBe(0)
    expect(arredondar(3)).toBe(1)
    expect(corDaPessoa('abc')).toBe(corDaPessoa('abc'))
    expect(corDaPessoa('abc')).toBeLessThan(5)
  })
})

describe('o limite de frequência (balde de fichas)', () => {
  it('5 de uma vez, depois uma a cada ~1,5 s', () => {
    let t = 0
    const l = new Limite(5, 0.7, () => t)
    const saiu = Array.from({ length: 8 }, () => l.tentar())
    expect(saiu).toEqual([true, true, true, true, true, false, false, false])
    t += 1500
    expect(l.tentar()).toBe(true)
    expect(l.tentar()).toBe(false)
  })
})

describe('o quadro dos rabiscos', () => {
  it('junta os pedaços do mesmo traço; some sozinho em 6 s; quem apresenta limpa só a própria tela', () => {
    let t = 0
    const q = new QuadroRabiscos(() => t)
    q.acrescentar('bia', 'ana', 't1', 0, [0.1, 0.1])
    q.acrescentar('bia', 'ana', 't1', 0, [0.2, 0.2])
    q.acrescentar('caio', 'dan', 't2', 1, [0.5, 0.5])
    expect(q.vivos('ana')).toHaveLength(1)
    expect(q.vivos('ana')[0].p).toEqual([0.1, 0.1, 0.2, 0.2])
    t = 5000
    expect(q.opacidade(q.vivos('ana')[0])).toBeLessThan(1) // sumindo
    t = 6100
    expect(q.vivos('ana')).toHaveLength(0)
    expect(q.vivos('dan')).toHaveLength(0)
    q.acrescentar('bia', 'ana', 't3', 0, [0.3, 0.3])
    q.acrescentar('bia', 'dan', 't4', 0, [0.3, 0.3])
    q.limpar('ana')
    expect(q.vivos('ana')).toHaveLength(0)
    expect(q.vivos('dan')).toHaveLength(1)
  })
})

describe('os atalhos de teclado', () => {
  const tecla = (p: Partial<KeyboardEvent>) =>
    ({ ctrlKey: false, metaKey: false, altKey: false, shiftKey: false, code: '', key: '', repeat: false, ...p }) as KeyboardEvent
  it('Ctrl+D, Ctrl+E, Ctrl+Alt+H, Ctrl+Alt+C — também dentro do campo de texto', () => {
    expect(acaoDaTecla(tecla({ ctrlKey: true, code: 'KeyD' }), false)).toBe('microfone')
    expect(acaoDaTecla(tecla({ ctrlKey: true, code: 'KeyE' }), true)).toBe('camera')
    expect(acaoDaTecla(tecla({ ctrlKey: true, altKey: true, code: 'KeyH', key: '˙' }), false)).toBe('mao')
    expect(acaoDaTecla(tecla({ metaKey: true, altKey: true, code: 'KeyC' }), true)).toBe('chat')
  })
  it('Espaço e "?" só fora do campo de texto; a repetição do Espaço também é da chamada (para ser barrada)', () => {
    expect(acaoDaTecla(tecla({ code: 'Space', key: ' ' }), false)).toBe('espaco')
    expect(acaoDaTecla(tecla({ code: 'Space', key: ' ' }), true)).toBeNull()
    expect(acaoDaTecla(tecla({ code: 'Space', key: ' ', repeat: true }), false)).toBe('espaco')
    expect(acaoDaTecla(tecla({ key: '?', shiftKey: true, code: 'Slash' }), false)).toBe('ajuda')
    expect(acaoDaTecla(tecla({ key: '?', shiftKey: true }), true)).toBeNull()
    expect(acaoDaTecla(tecla({ ctrlKey: true, shiftKey: true, code: 'KeyD' }), false)).toBeNull()
  })
})
