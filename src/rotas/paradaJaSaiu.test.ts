import { beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * SESSAO-76c (A-084): o banco passou a responder com erro a parada que não
 * existe. O toque repetido em "Tirar da rota" cai aí — a parada já saiu, que é
 * o que a pessoa queria: a tela não mostra erro. Os outros erros seguem.
 */
const rpc = vi.fn()
vi.mock('@/lib/supabase', () => ({ supabase: { rpc: (...a: unknown[]) => rpc(...a) } }))

describe('tirar a parada avulsa duas vezes (SESSAO-76c)', () => {
  beforeEach(() => rpc.mockReset())

  it('a parada que já saiu da rota não é erro', async () => {
    const { removerParadaAvulsa } = await import('./api')
    rpc.mockResolvedValue({
      error: { code: 'P0002', message: 'Esta parada não existe ou já saiu da rota.' },
    })
    await expect(removerParadaAvulsa(5)).resolves.toBeUndefined()
  })

  it('a recusa de permissão continua sendo erro', async () => {
    const { removerParadaAvulsa } = await import('./api')
    rpc.mockResolvedValue({
      error: { code: '42501', message: 'Só a logística tira a parada da rota.' },
    })
    await expect(removerParadaAvulsa(5)).rejects.toThrow('Só a logística tira a parada da rota.')
  })

  it('reconhece a frase do banco mesmo sem o código', async () => {
    const { paradaJaSaiu } = await import('./api')
    expect(paradaJaSaiu({ message: 'Esta parada não existe ou já saiu da rota.' })).toBe(true)
    expect(paradaJaSaiu({ code: '42501', message: 'outra coisa' })).toBe(false)
  })
})
