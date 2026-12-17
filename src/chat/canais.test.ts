import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { RealtimeClient } from '@supabase/realtime-js'

/**
 * SESSAO-85 — a reprise do canal pessoal só do que faltou.
 *
 * 1) Com a biblioteca de VERDADE (a versão instalada): o pedido de entrada que
 *    a biblioteca guarda é o que ela repete na reconexão; trocar com
 *    `updateJoinPayload` muda a PRÓXIMA entrada e mantém o resto (privado,
 *    presença, credencial).
 * 2) Com o canal simulado: cada queda troca o "desde" pela hora do último
 *    aviso recebido (na hora do servidor, com 5 s de folga), e a marca de
 *    reprise chega a cada ouvinte.
 */
const sb = vi.hoisted(() => {
  type Cb = (m: { event: string; payload: unknown; meta?: { replayed?: boolean } }) => void
  class CanalFalso {
    topic: string
    cb: Cb | null = null
    status: ((s: string) => void) | null = null
    carga: Record<string, unknown>
    pedidos: Record<string, unknown>[] = []
    nome: string
    opcoes: { config: Record<string, unknown> }
    constructor(nome: string, opcoes: { config: Record<string, unknown> }) {
      this.nome = nome
      this.opcoes = opcoes
      this.topic = `realtime:${nome}`
      this.carga = { config: { ...opcoes.config, presence: { enabled: false }, postgres_changes: [] }, access_token: 'credencial' }
    }
    joinPush = { payload: () => this.carga }
    updateJoinPayload = (p: Record<string, unknown>) => {
      this.carga = { ...this.carga, ...p }
      this.pedidos.push(this.carga)
    }
    on(_t: string, _f: unknown, cb: Cb) {
      this.cb = cb
      return this
    }
    subscribe(cb: (s: string) => void) {
      this.status = cb
      return this
    }
  }
  const canais: CanalFalso[] = []
  return {
    canais,
    supabase: {
      channel: (nome: string, opcoes: { config: Record<string, unknown> }) => {
        const c = new CanalFalso(nome, opcoes)
        canais.push(c)
        return c
      },
      getChannels: () => [],
      removeChannel: async () => undefined,
    },
  }
})
vi.mock('@/lib/supabase', () => ({ supabase: sb.supabase }))

import { FOLGA_REPRISE_MS, JANELA_REPRISE_MS, acertarRelogio, ouvirCanal, pedidoDaReconexao, pedirReprise } from './canais'

const esperar = (ms: number) => vi.advanceTimersByTimeAsync(ms)

describe('SESSAO-85 · a biblioteca de verdade guarda e repete o pedido de entrada', () => {
  it('sem troca, a reconexão repete o "desde" da abertura; com a troca, leva o novo — e mantém privado, presença e credencial', () => {
    const cliente = new RealtimeClient('ws://127.0.0.1:1/socket', {
      params: { apikey: 'x' },
      // nunca conecta de verdade: só o pedido guardado interessa
      transport: class {
        readyState = 0
        close() {}
        send() {}
      } as never,
    })
    void cliente.setAuth('credencial-do-teste')
    const canal = cliente.channel('plt-chat-u:teste', {
      config: { private: true, broadcast: { replay: { since: 1_000, limit: 25 } } },
    })
    canal.subscribe()
    const primeiro = canal.joinPush.payload() as { config: { broadcast: { replay: { since: number } }; private: boolean } }
    expect(primeiro.config.broadcast.replay.since).toBe(1_000)
    // o que a reconexão mandaria hoje: o MESMO pedido (o defeito)
    expect((canal.joinPush.payload() as typeof primeiro).config.broadcast.replay.since).toBe(1_000)
    canal.updateJoinPayload(pedidoDaReconexao(canal.joinPush.payload(), 90_000))
    const depois = canal.joinPush.payload() as typeof primeiro & { access_token?: string; config: { presence?: unknown } }
    expect(depois.config.broadcast.replay).toEqual({ since: 90_000 - FOLGA_REPRISE_MS, limit: 25 })
    expect(depois.config.private).toBe(true)
    expect(depois.config.presence).toEqual(primeiro.config && (primeiro.config as { presence?: unknown }).presence)
    expect(depois.access_token).toBe((primeiro as { access_token?: string }).access_token)
    void cliente.disconnect()
  })
})

describe('SESSAO-85 · o canal pessoal na reconexão (simulado)', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    sb.canais.length = 0
    acertarRelogio(Date.now() + 1_000) // o servidor está 1 s adiantado
  })
  afterEach(() => vi.useRealTimers())

  it('cada queda troca o "desde" pela hora do último aviso (servidor, −5 s); nunca a da abertura', async () => {
    pedirReprise('plt-chat-u:a', 5_000)
    const recebidos: [string, boolean][] = []
    const parar = ouvirCanal('plt-chat-u:a', (ev, _d, info) => recebidos.push([ev, info.reprise]))
    await esperar(0)
    const canal = sb.canais[0]
    expect((canal.opcoes.config.broadcast as { replay: { since: number } }).replay.since).toBe(5_000)
    canal.status!('SUBSCRIBED')
    await esperar(JANELA_REPRISE_MS + 10)
    const horaDoAviso = Date.now()
    canal.cb!({ event: 'aviso', payload: {} })
    await esperar(60_000) // a internet fica fora 1 minuto
    canal.status!('CHANNEL_ERROR')
    const segundo = canal.pedidos.at(-1) as { config: { broadcast: { replay: { since: number; limit: number } }; private: boolean } }
    expect(segundo.config.broadcast.replay).toEqual({ since: horaDoAviso + 1_000 - FOLGA_REPRISE_MS, limit: 25 })
    expect(segundo.config.private).toBe(true)
    expect((segundo as unknown as { access_token: string }).access_token).toBe('credencial')
    // volta: a reprise (marcada pelo servidor) chega com a marca; o que vem ao vivo depois, sem
    canal.status!('SUBSCRIBED')
    canal.cb!({ event: 'mensagem', payload: {}, meta: { replayed: true } })
    await esperar(JANELA_REPRISE_MS + 10)
    canal.cb!({ event: 'chamada', payload: {} })
    expect(recebidos).toEqual([
      ['aviso', false],
      ['mensagem', true],
      ['chamada', false],
    ])
    // segunda queda: o "desde" anda junto
    const horaDoUltimo = Date.now()
    await esperar(5_000)
    canal.status!('CLOSED')
    expect((canal.pedidos.at(-1) as typeof segundo).config.broadcast.replay.since).toBe(horaDoUltimo + 1_000 - FOLGA_REPRISE_MS)
    parar()
    await esperar(2_000)
  })

  it('sem a marca do servidor: o que chega logo ao entrar num canal com reprise conta como reprise', async () => {
    pedirReprise('plt-chat-u:b', 5_000)
    const recebidos: boolean[] = []
    const parar = ouvirCanal('plt-chat-u:b', (_e, _d, info) => recebidos.push(info.reprise))
    await esperar(0)
    const canal = sb.canais[0]
    canal.cb!({ event: 'chamada', payload: {} }) // antes de confirmar a entrada
    canal.status!('SUBSCRIBED')
    canal.cb!({ event: 'chamada', payload: {} }) // logo depois
    await esperar(JANELA_REPRISE_MS + 10)
    canal.cb!({ event: 'chamada', payload: {} }) // ao vivo
    expect(recebidos).toEqual([true, true, false])
    parar()
    await esperar(2_000)
  })

  it('canal sem reprise (quadro, conversa): nada muda na queda e nada é marcado como reprise', async () => {
    const recebidos: boolean[] = []
    const parar = ouvirCanal('plt-aviso:pcp', (_e, _d, info) => recebidos.push(info.reprise))
    await esperar(0)
    const canal = sb.canais[0]
    canal.status!('SUBSCRIBED')
    canal.cb!({ event: 'mudou', payload: {} })
    canal.status!('CHANNEL_ERROR')
    expect(canal.pedidos).toHaveLength(0)
    canal.status!('SUBSCRIBED')
    canal.cb!({ event: 'mudou', payload: {} })
    expect(recebidos).toEqual([false, false])
    parar()
    await esperar(2_000)
  })

  it('caiu antes de qualquer aviso: a reconexão mantém o "desde" da abertura (nada se perde)', async () => {
    pedirReprise('plt-chat-u:c', 7_000)
    const parar = ouvirCanal('plt-chat-u:c', () => undefined)
    await esperar(0)
    const canal = sb.canais[0]
    canal.status!('SUBSCRIBED')
    canal.status!('TIMED_OUT')
    expect(canal.pedidos).toHaveLength(0)
    expect((canal.joinPush.payload().config as { broadcast: { replay: { since: number } } }).broadcast.replay.since).toBe(7_000)
    parar()
    await esperar(2_000)
  })
})
