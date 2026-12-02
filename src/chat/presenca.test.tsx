import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, render } from '@testing-library/react'
import { CARENCIA_MS } from '@/tablet/presenca'

/**
 * SESSAO-68 · a presença do chat segue o "ausente" da plataforma: online em
 * qualquer tela (aba escondida também), ausente com o MESMO tempo sem gesto
 * (15 min), fora quando fecha. Anuncia só quando o estado muda.
 */
const estado = vi.hoisted(() => ({
  canais: [] as { topico: string; tracks: unknown[]; removido: boolean; sync?: () => void; status?: (s: string) => void; retrato: Record<string, unknown[]> }[],
}))
vi.mock('@/lib/supabase', () => ({
  supabase: {
    channel(topico: string) {
      const c = { topico, tracks: [] as unknown[], removido: false, retrato: {} as Record<string, unknown[]> } as (typeof estado.canais)[number]
      const api = {
        on: (_t: string, _f: unknown, cb: () => void) => {
          c.sync = cb
          return api
        },
        subscribe: (cb: (s: string) => void) => {
          c.status = cb
          return api
        },
        track: async (x: unknown) => {
          c.tracks.push(x)
          return 'ok'
        },
        presenceState: () => c.retrato,
        c,
      }
      estado.canais.push(c)
      return api
    },
    removeChannel: async (api: { c: (typeof estado.canais)[number] }) => {
      api.c.removido = true
      return 'ok'
    },
  },
}))

import { estadoPeloGesto, lerRetrato, usePresenca, usePresencaDe, useOnline } from './presenca'

/** O motor da presença vem sob demanda (pedaço próprio): espera ele chegar. */
async function motor() {
  await act(async () => {
    await vi.dynamicImportSettled()
  })
}
function Ligar({ eu }: { eu: string }) {
  usePresenca(eu)
  return null
}
function Ver({ id }: { id: string }) {
  const p = usePresencaDe(id)
  const on = useOnline(id)
  return <span data-testid="v">{`${p ?? 'fora'}|${on}`}</span>
}

beforeEach(() => {
  estado.canais.length = 0
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

describe('a presença do chat (SESSAO-68)', () => {
  it('o mesmo tempo do "ausente" da plataforma (15 min) decide', () => {
    expect(CARENCIA_MS).toBe(15 * 60_000)
    const t = 1_000_000
    expect(estadoPeloGesto(t, t + CARENCIA_MS - 1)).toBe('online')
    expect(estadoPeloGesto(t, t + CARENCIA_MS)).toBe('ausente')
    expect(estadoPeloGesto(null)).toBe('online')
  })

  it('o retrato: online se qualquer aparelho está online; sem "estado" (versão de antes) = online', () => {
    const m = lerRetrato({ a: [{ estado: 'ausente' }, { estado: 'online' }], b: [{ estado: 'ausente' }], c: [{}], d: [] })
    expect([...m]).toEqual([['a', 'online'], ['b', 'ausente'], ['c', 'online']])
  })

  it('anuncia online ao entrar, ausente aos 15 min sem gesto, online no gesto — e nada repetido; aba escondida não sai', async () => {
    const { unmount } = render(<Ligar eu="u1" />)
    await motor()
    const c = estado.canais[0]
    expect(c.topico).toBe('plt-chat-online')
    act(() => c.status?.('SUBSCRIBED'))
    expect(c.tracks).toEqual([{ estado: 'online' }])
    // a aba escondida continua no canal (a pessoa está na plataforma)
    Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
    act(() => vi.advanceTimersByTime(CARENCIA_MS - 2_000))
    expect(c.removido).toBe(false)
    expect(c.tracks).toHaveLength(1)
    act(() => vi.advanceTimersByTime(3_000))
    expect(c.tracks).toEqual([{ estado: 'online' }, { estado: 'ausente' }])
    // ficar parado mais tempo não anuncia de novo
    act(() => vi.advanceTimersByTime(CARENCIA_MS * 3))
    expect(c.tracks).toHaveLength(2)
    // o gesto volta a online na hora; outro gesto não anuncia nada
    act(() => {
      window.dispatchEvent(new Event('pointerdown'))
      window.dispatchEvent(new Event('keydown'))
    })
    expect(c.tracks).toEqual([{ estado: 'online' }, { estado: 'ausente' }, { estado: 'online' }])
    Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true })
    // fechar = sai do canal (fora)
    unmount()
    expect(c.removido).toBe(true)
  })

  it('quem lê vê verde só para online; ausente aparece como ausente', async () => {
    render(
      <>
        <Ligar eu="u1" />
        <Ver id="u2" />
      </>,
    )
    await motor()
    const c = estado.canais[0]
    const v = () => document.querySelector('[data-testid="v"]')!.textContent
    expect(v()).toBe('fora|false')
    c.retrato = { u2: [{ estado: 'ausente' }] }
    act(() => c.sync?.())
    expect(v()).toBe('ausente|false')
    c.retrato = { u2: [{ estado: 'online' }] }
    act(() => c.sync?.())
    expect(v()).toBe('online|true')
  })

  it('duas abas do mesmo navegador: só UMA entra no canal (a trava); fechar a dona passa a vez', async () => {
    vi.useRealTimers()
    const fila: (() => void)[] = []
    let ocupada = false
    const locks = {
      request: (_n: string, f: () => Promise<void> | void) => {
        const tentar = () => {
          ocupada = true
          return Promise.resolve(f()).finally(() => {
            ocupada = false
            fila.shift()?.()
          })
        }
        if (!ocupada) return tentar()
        return new Promise<void>((ok) => fila.push(() => void tentar().then(ok)))
      },
    }
    Object.defineProperty(navigator, 'locks', { value: locks, configurable: true })
    try {
      const a = render(<Ligar eu="u9" />)
      const b = render(<Ligar eu="u9" />)
      await motor()
      await act(async () => {})
      expect(estado.canais.filter((c) => !c.removido)).toHaveLength(1)
      a.unmount()
      await act(async () => {})
      const vivos = estado.canais.filter((c) => !c.removido)
      expect(vivos).toHaveLength(1)
      expect(estado.canais).toHaveLength(2)
      b.unmount()
    } finally {
      Object.defineProperty(navigator, 'locks', { value: undefined, configurable: true })
    }
  })
})
