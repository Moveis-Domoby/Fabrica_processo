import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'

/**
 * SESSAO-63 (revisão r1, ajuste 3) — a sala com o LiveKit SIMULADO e o relógio
 * falso do Vitest: a queda automática para só áudio (rede fraca 6 s), o "não
 * muda" quando a rede volta antes, o "não religa" com a economia já ligada, e a
 * permissão negada (entra só ouvindo / só com áudio). A mídia de verdade foi
 * provada na vitrine com o servidor local.
 */
const lk = vi.hoisted(() => {
  class Emissor {
    ouvintes = new Map<string, Set<(...a: unknown[]) => void>>()
    on(ev: string, fn: (...a: unknown[]) => void) {
      if (!this.ouvintes.has(ev)) this.ouvintes.set(ev, new Set())
      this.ouvintes.get(ev)!.add(fn)
      return this
    }
    off(ev: string, fn: (...a: unknown[]) => void) {
      this.ouvintes.get(ev)?.delete(fn)
      return this
    }
    emit(ev: string, ...a: unknown[]) {
      for (const fn of this.ouvintes.get(ev) ?? []) fn(...a)
    }
  }
  const salas: SalaFalsa[] = []
  const falhas = { microfone: null as unknown, camera: null as unknown, conectar: null as unknown }
  class LocalFalso extends Emissor {
    connectionQuality = 'excellent'
    isMicrophoneEnabled = false
    isCameraEnabled = false
    isScreenShareEnabled = false
    setMicrophoneEnabled = vi.fn(async (sim: boolean) => {
      if (sim && falhas.microfone) throw falhas.microfone
      this.isMicrophoneEnabled = sim
    })
    setCameraEnabled = vi.fn(async (sim: boolean) => {
      if (sim && falhas.camera) throw falhas.camera
      this.isCameraEnabled = sim
    })
  }
  class SalaFalsa extends Emissor {
    localParticipant = new LocalFalso()
    remoteParticipants = new Map<string, { videoTrackPublications: Map<string, { setSubscribed: (s: boolean) => void }> }>()
    connect = vi.fn(async () => {
      if (falhas.conectar) throw falhas.conectar
    })
    disconnect = vi.fn(async () => undefined)
    constructor() {
      super()
      salas.push(this)
    }
    static getLocalDevices = vi.fn(async () => [])
  }
  return { salas, falhas, SalaFalsa }
})

vi.mock('livekit-client', () => ({
  AudioPresets: { speech: { maxBitrate: 24_000 } },
  ConnectionQuality: { Excellent: 'excellent', Good: 'good', Poor: 'poor', Lost: 'lost', Unknown: 'unknown' },
  DisconnectReason: { CLIENT_INITIATED: 1, DUPLICATE_IDENTITY: 2, ROOM_DELETED: 5, PARTICIPANT_REMOVED: 4 },
  MediaDeviceFailure: {
    NotFound: 'NotFound',
    PermissionDenied: 'PermissionDenied',
    DeviceInUse: 'DeviceInUse',
    getFailure: (e: { name?: string }) =>
      e?.name === 'NotFoundError' ? 'NotFound' : e?.name === 'NotReadableError' ? 'DeviceInUse' : 'PermissionDenied',
  },
  ParticipantEvent: { ConnectionQualityChanged: 'connectionQualityChanged' },
  Room: lk.SalaFalsa,
  RoomEvent: new Proxy({}, { get: (_alvo, nome) => String(nome) }),
  Track: { Kind: { Video: 'video', Audio: 'audio' } },
  VideoPresets: {
    h180: { resolution: { width: 320, height: 180 } },
    h360: { resolution: { width: 640, height: 360 } },
    h720: { resolution: { width: 1280, height: 720 } },
  },
  setLogLevel: () => undefined,
}))

import { useSala } from './sala'

const CONEXAO = { servidor: 'ws://teste', credencial: 'x' }

function remotoComVideo() {
  const pub = { setSubscribed: vi.fn() }
  return { pub, participante: { videoTrackPublications: new Map([['v1', pub]]) } }
}

async function montar(comCamera = true) {
  const aoFalhar = vi.fn()
  const r = renderHook(() => useSala(CONEXAO, { comCamera, aoFalhar }))
  await act(async () => {
    await vi.advanceTimersByTimeAsync(0)
  })
  const sala = lk.salas[lk.salas.length - 1]
  return { r, sala, aoFalhar }
}

const mudarRede = (sala: InstanceType<typeof lk.SalaFalsa>, q: string) =>
  act(() => {
    sala.localParticipant.connectionQuality = q
    sala.localParticipant.emit('connectionQualityChanged', q)
  })

describe('a sala da chamada (LiveKit simulado)', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    lk.salas.length = 0
    lk.falhas.microfone = null
    lk.falhas.camera = null
    lk.falhas.conectar = null
  })
  afterEach(() => vi.useRealTimers())

  it('conecta, liga microfone e câmera; ao desmontar, desconecta (nada fica ligado)', async () => {
    const { r, sala } = await montar()
    expect(r.result.current.estado).toBe('conectada')
    expect(r.result.current.microfone).toBe('ok')
    expect(r.result.current.camera).toBe('ok')
    r.unmount()
    expect(sala.disconnect).toHaveBeenCalledWith(true)
    expect(sala.localParticipant.ouvintes.get('connectionQualityChanged')?.size ?? 0).toBe(0)
  })

  it('rede fraca por 6 s → economia ligada SOZINHA, com aviso; a câmera desliga e o vídeo dos outros deixa de vir', async () => {
    const { r, sala } = await montar()
    const { pub, participante } = remotoComVideo()
    sala.remoteParticipants.set('bia', participante)
    await mudarRede(sala, 'poor')
    expect(r.result.current.redeFraca).toBe(true)
    await act(async () => {
      await vi.advanceTimersByTimeAsync(5_900)
    })
    expect(r.result.current.economia).toBe(false)
    await act(async () => {
      await vi.advanceTimersByTimeAsync(200)
    })
    expect(r.result.current.economia).toBe(true)
    expect(r.result.current.economiaAutomatica).toBe(true)
    expect(sala.localParticipant.setCameraEnabled).toHaveBeenLastCalledWith(false)
    expect(pub.setSubscribed).toHaveBeenCalledWith(false)
  })

  it('a rede volta antes dos 6 s → nada muda', async () => {
    const { r, sala } = await montar()
    await mudarRede(sala, 'poor')
    await act(async () => {
      await vi.advanceTimersByTimeAsync(3_000)
    })
    await mudarRede(sala, 'good')
    await act(async () => {
      await vi.advanceTimersByTimeAsync(10_000)
    })
    expect(r.result.current.economia).toBe(false)
    expect(r.result.current.economiaAutomatica).toBe(false)
    expect(r.result.current.redeFraca).toBe(false)
  })

  it('economia já ligada à mão → a rede fraca não "religa" nem mostra o aviso automático', async () => {
    const { r, sala } = await montar()
    act(() => r.result.current.definirEconomia(true))
    const chamadasCamera = sala.localParticipant.setCameraEnabled.mock.calls.length
    await mudarRede(sala, 'lost')
    await act(async () => {
      await vi.advanceTimersByTimeAsync(10_000)
    })
    expect(r.result.current.economia).toBe(true)
    expect(r.result.current.economiaAutomatica).toBe(false)
    expect(sala.localParticipant.setCameraEnabled.mock.calls.length).toBe(chamadasCamera)
  })

  it('voltar o vídeo (desligar a economia) volta a assinar o vídeo dos outros', async () => {
    const { r, sala } = await montar()
    const { pub, participante } = remotoComVideo()
    sala.remoteParticipants.set('bia', participante)
    act(() => r.result.current.definirEconomia(true))
    act(() => r.result.current.definirEconomia(false))
    expect(pub.setSubscribed).toHaveBeenLastCalledWith(true)
  })

  it('microfone negado pelo navegador → a pessoa entra SÓ OUVINDO (a chamada segue conectada)', async () => {
    lk.falhas.microfone = Object.assign(new Error('Permission denied'), { name: 'NotAllowedError' })
    const { r, aoFalhar } = await montar(false)
    expect(r.result.current.estado).toBe('conectada')
    expect(r.result.current.microfone).toBe('negado')
    expect(aoFalhar).not.toHaveBeenCalled()
  })

  it('câmera negada → segue só com áudio; sem câmera no aparelho → "sem aparelho"', async () => {
    lk.falhas.camera = Object.assign(new Error('Permission denied'), { name: 'NotAllowedError' })
    const a = await montar(true)
    expect(a.r.result.current.microfone).toBe('ok')
    expect(a.r.result.current.camera).toBe('negado')
    a.r.unmount()
    lk.falhas.camera = Object.assign(new Error('Requested device not found'), { name: 'NotFoundError' })
    const b = await montar(true)
    expect(b.r.result.current.camera).toBe('sem_aparelho')
  })

  it('SESSAO-67: microfone em uso por outro programa → "ocupado" (não "bloqueado")', async () => {
    lk.falhas.microfone = Object.assign(new Error('Could not start audio source'), { name: 'NotReadableError' })
    const { r } = await montar(false)
    expect(r.result.current.estado).toBe('conectada')
    expect(r.result.current.microfone).toBe('ocupado')
  })

  it('o servidor recusa por limite do plano → a mensagem humana do limite; outra falha → a de rede', async () => {
    lk.falhas.conectar = new Error('could not establish signal connection: participant limit exceeded')
    const a = await montar(false)
    expect(a.aoFalhar).toHaveBeenCalledWith('As chamadas atingiram o limite do mês. Fale com o administrador.')
    a.r.unmount()
    lk.falhas.conectar = new Error('websocket closed')
    const b = await montar(false)
    expect(b.aoFalhar).toHaveBeenCalledWith('Não deu para conectar à chamada. Confira a internet e tente de novo.')
  })
})
