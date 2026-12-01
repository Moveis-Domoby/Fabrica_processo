import { describe, expect, it } from 'vitest'
import { ERRO_GENERICO, mensagemDeErro } from './rede'

describe('o erro de rede do navegador em português (revisão r1)', () => {
  it('"Failed to fetch" e afins viram o que fazer; erro de regra passa como veio', () => {
    expect(mensagemDeErro('TypeError: Failed to fetch')).toBe('Sem conexão com a internet. Confira a rede e tente de novo.')
    expect(mensagemDeErro('NetworkError when attempting to fetch resource.')).toMatch(/^Sem conexão/)
    expect(mensagemDeErro('Load failed')).toMatch(/^Sem conexão/)
    expect(mensagemDeErro('Você não participa desta conversa.')).toBe('Você não participa desta conversa.')
    expect(mensagemDeErro('Digite pelo menos 2 letras de uma palavra para buscar.')).toBe(
      'Digite pelo menos 2 letras de uma palavra para buscar.',
    )
  })

  it('SESSAO-67 (auditoria): erro técnico ou em inglês nunca vai para a tela', () => {
    for (const tecnico of [
      'JWT expired',
      'canceling statement due to statement timeout',
      'Could not find the function public.plt_fn_chat_conversas_v2(p_filtro) in the schema cache',
      'new row violates row-level security policy',
      'The object exceeded the maximum allowed size',
      'AbortError: Registration failed - push service error',
      'duplicate key value violates unique constraint "plt_chat_x"',
      '',
    ]) {
      expect(mensagemDeErro(tecnico)).toBe(ERRO_GENERICO)
    }
  })
})
