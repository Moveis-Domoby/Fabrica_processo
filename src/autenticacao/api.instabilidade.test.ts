import { describe, expect, it, vi, beforeEach } from 'vitest'
import { FunctionsFetchError, FunctionsHttpError } from '@supabase/supabase-js'

/**
 * SESSAO-58 — a resposta da função de entrada vira o erro certo no navegador:
 * o 503 com o código `indisponivel` (e a queda do servidor de funções) é
 * INSTABILIDADE; o resto continua o erro comum de sempre (a frase da função).
 */
const invocar = vi.fn()
vi.mock('@/lib/supabase', () => ({
  supabase: {
    functions: { invoke: (...args: unknown[]) => invocar(...args) },
    auth: { setSession: vi.fn(async () => ({ error: null })) },
  },
}))

const { entrar, ErroInstabilidade, FRASE_INSTABILIDADE } = await import('./api')

function respostaHttp(status: number, corpo: unknown) {
  return { data: null, error: new FunctionsHttpError(new Response(JSON.stringify(corpo), { status })) }
}

beforeEach(() => invocar.mockReset())

describe('chamar a função de entrada (SESSAO-58)', () => {
  it('503 com o código indisponivel → instabilidade, com a frase da função', async () => {
    invocar.mockResolvedValueOnce(respostaHttp(503, { erro: FRASE_INSTABILIDADE, codigo: 'indisponivel' }))
    const promessa = entrar('wallace', 'x')
    await expect(promessa).rejects.toBeInstanceOf(ErroInstabilidade)
    await expect(promessa).rejects.toThrow(FRASE_INSTABILIDADE)
  })

  it('a senha errada (401) continua o erro comum, com a frase da função', async () => {
    invocar.mockResolvedValueOnce(respostaHttp(401, { erro: 'Usuário ou senha incorretos.' }))
    const promessa = entrar('wallace', 'x')
    await expect(promessa).rejects.not.toBeInstanceOf(ErroInstabilidade)
    await expect(promessa).rejects.toThrow('Usuário ou senha incorretos.')
  })

  it('o servidor de funções fora (502 sem corpo da função) → instabilidade', async () => {
    invocar.mockResolvedValueOnce({ data: null, error: new FunctionsHttpError(new Response('bad gateway', { status: 502 })) })
    await expect(entrar('wallace', 'x')).rejects.toBeInstanceOf(ErroInstabilidade)
  })

  it('sem resposta nenhuma → instabilidade, pedindo para conferir a internet', async () => {
    invocar.mockResolvedValueOnce({ data: null, error: new FunctionsFetchError(new Error('fetch failed')) })
    await expect(entrar('wallace', 'x')).rejects.toThrow(/Confira a internet/)
  })
})
