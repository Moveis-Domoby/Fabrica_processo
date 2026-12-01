import { describe, expect, it } from 'vitest'
import { soEmojis } from './soEmojis'
import { atalhoAntesDoCursor, semAcento, sugerirEmojis } from './sugestoes'
import type { DadosEmojis } from './dados'
import { desenhoDe } from '../mensagem/porTipo'
import type { MensagemChat } from '../tipos'

/** SESSAO-62 · emoji sozinho grande, o atalho `:` e a busca sem acento. */
describe('emoji sozinho (1 a 3, sem texto)', () => {
  it('conta emojis como a pessoa vê (tom de pele, família, bandeira contam um)', () => {
    expect(soEmojis('👍')).toBe(1)
    expect(soEmojis(' 👍🏽 ')).toBe(1)
    expect(soEmojis('👨‍👩‍👧')).toBe(1)
    expect(soEmojis('🇧🇷')).toBe(1)
    expect(soEmojis('😂😂')).toBe(2)
    expect(soEmojis('❤️ 🙏 👏')).toBe(3)
    expect(soEmojis('1️⃣')).toBe(1)
  })
  it('com letra, número, pontuação ou mais de 3: não', () => {
    expect(soEmojis('oi 👍')).toBe(0)
    expect(soEmojis('👍!')).toBe(0)
    expect(soEmojis('😂😂😂😂')).toBe(0)
    expect(soEmojis('123')).toBe(0)
    expect(soEmojis('')).toBe(0)
    expect(soEmojis(null)).toBe(0)
  })
  it('a bolha de texto só com emoji (sem citação) e a figurinha saem sem balão', () => {
    const m = (x: Partial<MensagemChat>) => ({ id: 1, tipo: 'texto', texto: '👍', ...x }) as MensagemChat
    expect(desenhoDe('texto').semBalao?.(m({}))).toBe(true)
    expect(desenhoDe('texto').semBalao?.(m({ texto: 'beleza 👍' }))).toBe(false)
    expect(desenhoDe('texto').semBalao?.(m({ resposta: { id: 2 } as MensagemChat['resposta'] }))).toBe(false)
    expect(desenhoDe('texto').semBalao?.(m({ apagada_em: '2026-12-01T00:00:00Z' }))).toBe(false)
    expect(desenhoDe('figurinha').semBalao?.(m({ tipo: 'figurinha', texto: '' }))).toBe(true)
  })
})

const DADOS: DadosEmojis = {
  locale: 'pt',
  categories: [{ index: 0, label: 'Smileys e emoções' }],
  skinTones: { light: 'Pele clara', 'medium-light': '', medium: '', 'medium-dark': '', dark: '' },
  emojis: [
    { emoji: '😂', category: 0, label: 'Rosto chorando de rir', version: 0.6, tags: ['kkk', 'hahaha'] },
    { emoji: '👍', category: 1, label: 'Polegar para cima', version: 0.6, tags: ['joia', 'beleza', 'ok'], skins: { medium: '👍🏽' } },
    { emoji: '❤️', category: 0, label: 'Coração vermelho', version: 0.6, tags: ['amor', 'coração'] },
    { emoji: '🙏', category: 1, label: 'Mãos juntas', version: 0.6, tags: ['por favor', 'obrigado'] },
  ],
}

describe('atalho `:` + letras', () => {
  it('acha o pedaço `:abc` logo antes do cursor (2 letras ou mais, sem espaço)', () => {
    expect(atalhoAntesDoCursor('olha :joi', 9)).toEqual({ inicio: 5, termo: 'joi' })
    expect(atalhoAntesDoCursor(':jo', 3)).toEqual({ inicio: 0, termo: 'jo' })
    expect(atalhoAntesDoCursor(':j', 2)).toBeNull()
    expect(atalhoAntesDoCursor('são 10:30', 9)).toBeNull()
    expect(atalhoAntesDoCursor('http://x', 8)).toBeNull()
  })
  it(':joi → 👍 (palavra-chave em português), e com o tom de pele escolhido', () => {
    expect(sugerirEmojis(DADOS, 'joi')[0]).toBe('👍')
    expect(sugerirEmojis(DADOS, 'joi', 'medium')[0]).toBe('👍🏽')
  })
  it('sem acento acha com acento; acha pelo começo de qualquer palavra', () => {
    expect(semAcento('Coração')).toBe('coracao')
    expect(sugerirEmojis(DADOS, 'coracao')).toEqual(['❤️'])
    expect(sugerirEmojis(DADOS, 'favor')).toEqual(['🙏'])
    expect(sugerirEmojis(DADOS, 'x')).toEqual([])
  })
})
