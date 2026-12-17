import { beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * SESSAO-76 — trocar o tema de dentro de um teste do modo espião: a tela mostra a
 * frase do banco (e não "tente de novo"); outro erro continua com a frase de sempre.
 */
const resposta = vi.fn()
vi.mock('@/lib/supabase', () => ({
  supabase: { from: () => ({ update: () => ({ eq: () => resposta() }) }) },
}))
const { salvarTema, ehRecusaDoEspiao } = await import('./api')
const FRASE = "No modo espião só dá para mexer no que nasceu no teste. Use 'Copiar para o teste'."

beforeEach(() => resposta.mockReset())

describe('salvar o tema (SESSAO-76)', () => {
  it('a recusa do modo espião chega à tela como o banco disse', async () => {
    resposta.mockResolvedValue({ error: { message: FRASE } })
    await expect(salvarTema('eu', 'escuro')).rejects.toThrow(FRASE)
    expect(ehRecusaDoEspiao(FRASE)).toBe(true)
  })
  it('outro erro continua com a frase de sempre', async () => {
    resposta.mockResolvedValue({ error: { message: 'Failed to fetch' } })
    await expect(salvarTema('eu', 'escuro')).rejects.toThrow('Não consegui guardar o tema. Tente de novo.')
  })
  it('sem erro, grava', async () => {
    resposta.mockResolvedValue({ error: null })
    await expect(salvarTema('eu', 'escuro')).resolves.toBeUndefined()
  })
})
