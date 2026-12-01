import { describe, expect, it } from 'vitest'
import { mensagemDeErro } from './rede'

describe('o erro de rede do navegador em português (revisão r1)', () => {
  it('"Failed to fetch" e afins viram o que fazer; erro de regra passa como veio', () => {
    expect(mensagemDeErro('TypeError: Failed to fetch')).toBe('Sem conexão com a internet. Confira a rede e tente de novo.')
    expect(mensagemDeErro('NetworkError when attempting to fetch resource.')).toMatch(/^Sem conexão/)
    expect(mensagemDeErro('Load failed')).toMatch(/^Sem conexão/)
    expect(mensagemDeErro('Você não participa desta conversa.')).toBe('Você não participa desta conversa.')
  })
})
