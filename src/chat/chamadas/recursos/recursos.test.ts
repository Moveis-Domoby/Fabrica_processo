// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { Limite, arredondar, codificarRecado, corDaPessoa, emojiValido, lerRecado } from './protocolo'
import type { Recado } from './protocolo'
import { QuadroRabiscos } from './useRecursos'
import { ATALHOS, ATALHOS_MAC, acaoDaTecla, atalhosDoComputador } from './atalhos'
import { motivoDaFalhaDaTela, textoDaFalhaDaTela } from './falhaDaTela'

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

// SESSAO-72b (Frente 4) — o Mac do Guilherme
const UA_MAC_CHROME = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
const UA_MAC_SAFARI = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15'
const UA_WIN_CHROME = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'

describe('72b · os atalhos com o teclado do Mac (simulado)', () => {
  // o que um teclado de Mac de verdade manda: com o Option, o CARACTERE muda; a tecla não
  const mac = (p: Partial<KeyboardEvent>) =>
    ({ ctrlKey: false, metaKey: false, altKey: false, shiftKey: false, code: '', key: '', repeat: false, ...p }) as KeyboardEvent
  it('⌘+D e ⌘+E (como no Meet), e Control+D / Control+E também', () => {
    expect(acaoDaTecla(mac({ metaKey: true, code: 'KeyD', key: 'd' }), false)).toBe('microfone')
    expect(acaoDaTecla(mac({ metaKey: true, code: 'KeyE', key: 'e' }), true)).toBe('camera')
    expect(acaoDaTecla(mac({ ctrlKey: true, code: 'KeyD', key: 'd' }), false)).toBe('microfone')
    expect(acaoDaTecla(mac({ ctrlKey: true, code: 'KeyE', key: 'e' }), false)).toBe('camera')
  })
  it('Control+Option+H e Control+Option+C: o Option troca a letra ("˙", "ç"), a tecla continua a mesma', () => {
    expect(acaoDaTecla(mac({ ctrlKey: true, altKey: true, code: 'KeyH', key: '˙' }), false)).toBe('mao')
    expect(acaoDaTecla(mac({ ctrlKey: true, altKey: true, code: 'KeyC', key: 'ç' }), true)).toBe('chat')
    // a letra sozinha (sem a tecla certa) não dispara nada
    expect(acaoDaTecla(mac({ ctrlKey: true, altKey: true, code: 'KeyJ', key: 'h' }), false)).toBeNull()
  })
  it('o Option sozinho com Espaço (o espaço "inseparável" do Mac) não vira "falar"', () => {
    expect(acaoDaTecla(mac({ altKey: true, code: 'Space', key: ' ' }), false)).toBeNull()
    expect(acaoDaTecla(mac({ code: 'Space', key: ' ' }), false)).toBe('espaco')
  })
  it('a lista do "?" mostra as teclas do computador da pessoa', () => {
    expect(atalhosDoComputador(UA_MAC_CHROME)).toBe(ATALHOS_MAC)
    expect(atalhosDoComputador(UA_MAC_SAFARI)).toBe(ATALHOS_MAC)
    expect(atalhosDoComputador(UA_WIN_CHROME)).toBe(ATALHOS)
    expect(ATALHOS_MAC.map((a) => a.teclas).join(' | ')).toBe('⌘ + D | ⌘ + E | Control + Option + H | Control + Option + C | Espaço (segurando) | ?')
    expect(ATALHOS_MAC.some((a) => /Alt|Ctrl/.test(a.teclas))).toBe(false)
    expect(ATALHOS.some((a) => /⌘|Option/.test(a.teclas))).toBe(false)
  })
})

describe('72b · compartilhar a tela: o sistema bloqueou × a pessoa desistiu', () => {
  const erro = (name: string, message: string) => Object.assign(new Error(message), { name })
  it('o motivo', () => {
    expect(motivoDaFalhaDaTela(erro('NotAllowedError', 'Permission denied by system'))).toBe('sistema')
    expect(motivoDaFalhaDaTela(erro('NotAllowedError', 'Permission denied'))).toBeNull()
    expect(motivoDaFalhaDaTela(erro('AbortError', 'The user aborted a request.'))).toBeNull()
    expect(motivoDaFalhaDaTela(erro('NotReadableError', 'Could not start video source'))).toBe('outro')
  })
  it('no Mac: Ajustes do Sistema → Gravação de Tela, no nome do navegador — nunca "Windows"', () => {
    const t = textoDaFalhaDaTela('sistema', UA_MAC_CHROME)
    expect(t).toMatch(/Ajustes do Sistema → Privacidade e Segurança → Gravação de Tela/)
    expect(t).toMatch(/ligue o Chrome, feche e abra o Chrome de novo/)
    expect(t).not.toMatch(/Windows/)
    expect(textoDaFalhaDaTela('outro', UA_MAC_SAFARI)).toMatch(/Gravação de Tela.*Safari/)
  })
  it('no Windows: nunca "Mac" nem "Ajustes do Sistema"', () => {
    const t = textoDaFalhaDaTela('sistema', UA_WIN_CHROME)
    expect(t).toMatch(/Windows/)
    expect(t).not.toMatch(/Mac|Ajustes do Sistema/)
  })
})
