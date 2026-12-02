import { beforeEach, describe, expect, it, vi } from 'vitest'

/** SESSAO-68 (o dono, 02/12): apagar é apagar de verdade — a porta nova e o armário. */
const rpc = vi.fn()
const remover = vi.fn()
const daPasta = vi.fn((balde: string) => ({ balde, remove: remover }))
vi.mock('@/lib/supabase', () => ({ supabase: { rpc: (...a: unknown[]) => rpc(...a), storage: { from: (b: string) => daPasta(b) } } }))

const { apagarMensagem } = await import('./api')

describe('apagarMensagem', () => {
  beforeEach(() => {
    rpc.mockReset()
    remover.mockReset()
    daPasta.mockClear()
  })

  it('chama a porta nova e tira do armário os arquivos que ficaram sem uso', async () => {
    rpc.mockResolvedValue({ data: { mensagem_id: 5, caminhos: ['3/u/a.webp', '3/u/a_min.webp'] }, error: null })
    remover.mockResolvedValue({ data: [], error: null })
    await apagarMensagem(5)
    expect(rpc).toHaveBeenCalledWith('plt_fn_chat_apagar_v2', { p_mensagem_id: 5 })
    expect(daPasta).toHaveBeenCalledWith('plt-chat')
    expect(remover).toHaveBeenCalledWith(['3/u/a.webp', '3/u/a_min.webp'])
  })

  it('sem arquivo: nem toca no armário', async () => {
    rpc.mockResolvedValue({ data: { mensagem_id: 5, caminhos: [] }, error: null })
    await apagarMensagem(5)
    expect(remover).not.toHaveBeenCalled()
  })

  it('o armário falhou: a tela não trava (a limpeza diária pega)', async () => {
    rpc.mockResolvedValue({ data: { mensagem_id: 5, caminhos: ['3/u/a.webp'] }, error: null })
    remover.mockRejectedValue(new Error('rede'))
    await expect(apagarMensagem(5)).resolves.toBeUndefined()
  })

  it('a porta recusou: o erro do banco vem em português', async () => {
    rpc.mockResolvedValue({ data: null, error: { message: 'Cada um apaga só a própria mensagem.' } })
    await expect(apagarMensagem(5)).rejects.toThrow('Cada um apaga só a própria mensagem.')
  })
})
