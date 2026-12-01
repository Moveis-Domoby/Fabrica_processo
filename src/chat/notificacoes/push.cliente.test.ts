import { beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * SESSAO-66 r1 — "Desligar" na lista de Meu Perfil: o aparelho ATUAL desliga
 * de verdade (cancela no navegador + apaga no banco); outro aparelho só sai do
 * banco. O banco e o navegador são simulados.
 */
const rpc = vi.fn()
vi.mock('@/lib/supabase', () => ({ supabase: { rpc: (...a: unknown[]) => rpc(...a) } }))

const { desligarAparelho, lerMeusAparelhos } = await import('./push')

const DAQUI = 'https://fcm.googleapis.com/fcm/send/abc-este-aparelho-0123456789'
let cancelou = 0

beforeEach(() => {
  rpc.mockReset()
  cancelou = 0
  const assinatura = {
    endpoint: DAQUI,
    unsubscribe: async () => {
      cancelou++
      return true
    },
  }
  Object.defineProperty(navigator, 'serviceWorker', {
    configurable: true,
    value: { getRegistration: async () => ({ pushManager: { getSubscription: async () => assinatura } }) },
  })
})

describe('meus aparelhos (Meu Perfil)', () => {
  it('a lista marca ESTE aparelho pelo fim do endereço', async () => {
    rpc.mockResolvedValueOnce({
      data: [
        { id: 1, aparelho: 'Chrome no Android', criada_em: '', usada_em: null, endpoint_fim: DAQUI.slice(-24) },
        { id: 2, aparelho: 'Edge no Windows', criada_em: '', usada_em: null, endpoint_fim: 'outro-aparelho-9876543210' },
      ],
      error: null,
    })
    const lista = await lerMeusAparelhos()
    expect(lista.map((a) => a.este)).toEqual([true, false])
  })

  it('desligar ESTE aparelho cancela no navegador e apaga no banco pelo endereço', async () => {
    rpc.mockResolvedValue({ data: 1, error: null })
    await desligarAparelho({ id: 1, este: true })
    expect(cancelou).toBe(1)
    expect(rpc).toHaveBeenCalledWith('plt_fn_chat_push_cancelar', { p_endpoint: DAQUI })
  })

  it('desligar OUTRO aparelho só apaga no banco (o navegador daqui continua assinado)', async () => {
    rpc.mockResolvedValue({ data: 1, error: null })
    await desligarAparelho({ id: 2, este: false })
    expect(cancelou).toBe(0)
    expect(rpc).toHaveBeenCalledWith('plt_fn_chat_push_cancelar', { p_id: 2 })
  })
})
