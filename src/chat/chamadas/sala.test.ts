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
  const falhas = { microfone: null as unknown, camera: null as unknown, conectar: null as unknown, religar: null as unknown }
  // SESSAO-85: a faixa que a sala publica vem da captura (pedida no clique)
  class FaixaLocal {
    mediaStreamTrack: { kind: string; stop: () => void }
    constructor(mediaStreamTrack: { kind: string; stop: () => void }) {
      this.mediaStreamTrack = mediaStreamTrack
    }
    stop() {
      this.mediaStreamTrack.stop()
    }
  }
  class LocalFalso extends Emissor {
    connectionQuality = 'excellent'
    isMicrophoneEnabled = false
    isCameraEnabled = false
    isScreenShareEnabled = false
    pubs = new Map<string, { track: FaixaLocal }>()
    getTrackPublication = (fonte: string) => this.pubs.get(fonte)
    publishTrack = vi.fn(async (t: FaixaLocal, o: { source: string }) => {
      this.pubs.set(o.source, { track: t })
      if (o.source === 'microphone') this.isMicrophoneEnabled = true
      if (o.source === 'camera') this.isCameraEnabled = true
    })
    unpublishTrack = vi.fn(async (t: FaixaLocal) => {
      for (const [k, v] of this.pubs) if (v.track === t) this.pubs.delete(k)
      t.stop()
    })
    setMicrophoneEnabled = vi.fn(async (sim: boolean) => {
      if (sim && falhas.religar) throw falhas.religar
      this.isMicrophoneEnabled = sim
    })
    setCameraEnabled = vi.fn(async (sim: boolean) => {
      if (sim && falhas.religar) throw falhas.religar
      this.isCameraEnabled = sim
    })
    // SESSAO-68: a tela e o canal de dados (o recado da espera)
    setScreenShareEnabled = vi.fn(async (sim: boolean) => {
      this.isScreenShareEnabled = sim
    })
    publishData = vi.fn<(dados: Uint8Array, opcoes?: unknown) => Promise<void>>(async () => undefined)
  }
  class SalaFalsa extends Emissor {
    localParticipant = new LocalFalso()
    remoteParticipants = new Map<
      string,
      {
        name?: string
        videoTrackPublications: Map<string, { setSubscribed: (s: boolean) => void }>
        trackPublications?: Map<string, { kind?: string; setSubscribed: (s: boolean) => void }>
      }
    >()
    connect = vi.fn(async () => {
      if (falhas.conectar) throw falhas.conectar
    })
    disconnect = vi.fn(async () => undefined)
    opcoes: unknown
    constructor(opcoes?: unknown) {
      super()
      this.opcoes = opcoes
      salas.push(this)
    }
    static getLocalDevices = vi.fn(async () => [])
  }
  return { salas, falhas, SalaFalsa, FaixaLocal }
})

vi.mock('livekit-client', () => ({
  AudioPresets: { speech: { maxBitrate: 24_000 } },
  ConnectionQuality: { Excellent: 'excellent', Good: 'good', Poor: 'poor', Lost: 'lost', Unknown: 'unknown' },
  ConnectionState: { Disconnected: 'disconnected' },
  DisconnectReason: { CLIENT_INITIATED: 1, DUPLICATE_IDENTITY: 2, ROOM_DELETED: 5, PARTICIPANT_REMOVED: 4 },
  LocalAudioTrack: lk.FaixaLocal,
  LocalVideoTrack: lk.FaixaLocal,
  ParticipantEvent: { ConnectionQualityChanged: 'connectionQualityChanged' },
  Room: lk.SalaFalsa,
  RoomEvent: new Proxy({}, { get: (_alvo, nome) => String(nome) }),
  Track: { Kind: { Video: 'video', Audio: 'audio' }, Source: { Microphone: 'microphone', Camera: 'camera' } },
  VideoPresets: {
    h180: { resolution: { width: 320, height: 180 } },
    h360: { resolution: { width: 640, height: 360 } },
    h720: { resolution: { width: 1280, height: 720 } },
  },
  setLogLevel: () => undefined,
}))

import { useSala } from './sala'
import { Captura } from './captura'
import type { RegistroAparelho } from './captura'

const CONEXAO = { servidor: 'ws://teste', credencial: 'x' }

/**
 * SESSAO-85: o navegador simulado. `segurar` = a pergunta fica aberta (sem
 * resposta) até o teste chamar `responder()`.
 */
const nav = {
  segurar: false,
  pedidos: [] as MediaStreamConstraints[],
  faixas: [] as { kind: string; stop: () => void; parada: boolean }[],
  responder: null as null | (() => void),
}
function faixa(kind: string) {
  const f = { kind, parada: false, stop: () => (f.parada = true) }
  nav.faixas.push(f)
  return f
}
const midiaFalsa = {
  getUserMedia: async (c: MediaStreamConstraints) => {
    nav.pedidos.push(c)
    if (nav.segurar) await new Promise<void>((ok) => (nav.responder = ok))
    if (c.audio && lk.falhas.microfone) throw lk.falhas.microfone
    if (c.video && lk.falhas.camera) throw lk.falhas.camera
    const lista = [...(c.audio ? [faixa('audio')] : []), ...(c.video ? [faixa('video')] : [])]
    return { getTracks: () => lista, getAudioTracks: () => lista.filter((t) => t.kind === 'audio') }
  },
} as unknown as MediaDevices
const registros: RegistroAparelho[] = []
const novaCaptura = (video: boolean, nav: { navegador: string; sistema: string } = { navegador: 'Chrome', sistema: 'Windows' }) =>
  new Captura({ video }, { midia: midiaFalsa, permissoes: null, janela: null, registrar: (r) => registros.push(r), ...nav })

function remotoComVideo() {
  const pub = { setSubscribed: vi.fn() }
  return { pub, participante: { videoTrackPublications: new Map([['v1', pub]]) } }
}

async function montar(comCamera = true, nav?: { navegador: string; sistema: string }) {
  const aoFalhar = vi.fn()
  // como o motor: a captura nasce NO CLIQUE, antes da sala
  const captura = novaCaptura(comCamera, nav)
  const r = renderHook(({ emEspera }: { emEspera: boolean }) => useSala(CONEXAO, { comCamera, aoFalhar, emEspera, captura }), {
    initialProps: { emEspera: false },
  })
  await act(async () => {
    await vi.advanceTimersByTimeAsync(0)
  })
  const sala = lk.salas[lk.salas.length - 1]
  return { r, sala, aoFalhar, captura }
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
    lk.falhas.religar = null
    nav.segurar = false
    nav.pedidos.length = 0
    nav.faixas.length = 0
    nav.responder = null
    registros.length = 0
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

  it('SESSAO-85 · uma pergunta só para os dois, publicada na sala; "Só voz" nunca pede a câmera', async () => {
    const a = await montar(true)
    expect(nav.pedidos).toHaveLength(1)
    expect(nav.pedidos[0].audio).toBeTruthy()
    expect(nav.pedidos[0].video).toBeTruthy()
    expect(a.sala.localParticipant.publishTrack).toHaveBeenCalledTimes(2)
    a.r.unmount()
    nav.pedidos.length = 0
    const b = await montar(false)
    expect(nav.pedidos).toEqual([expect.objectContaining({ video: false })])
    expect(b.r.result.current.camera).toBe('desligado')
  })

  it('SESSAO-85 · a pergunta sem resposta: "esperando"; em 2 s a tela explica; clicar não marca ligado nem pede de novo; permitir aos 30 s liga os dois sozinho', async () => {
    nav.segurar = true
    const { r, sala } = await montar(true)
    expect(r.result.current.estado).toBe('conectada')
    expect(r.result.current.microfone).toBe('esperando')
    expect(r.result.current.camera).toBe('esperando')
    expect(r.result.current.semResposta).toBe(false)
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2_000)
    })
    expect(r.result.current.semResposta).toBe(true)
    await act(async () => {
      await r.result.current.alternarMicrofone()
      await r.result.current.alternarCamera()
    })
    expect(nav.pedidos).toHaveLength(1) // nada de segunda pergunta (a biblioteca esperava 10 s e desistia calada)
    expect(sala.localParticipant.isMicrophoneEnabled).toBe(false)
    expect(sala.localParticipant.isCameraEnabled).toBe(false)
    expect(r.result.current.microfone).toBe('esperando')
    await act(async () => {
      await vi.advanceTimersByTimeAsync(28_000)
      nav.responder!()
      await vi.advanceTimersByTimeAsync(0)
    })
    expect(r.result.current.microfone).toBe('ok')
    expect(r.result.current.camera).toBe('ok')
    expect(r.result.current.semResposta).toBe(false)
    expect(sala.localParticipant.isMicrophoneEnabled).toBe(true)
    expect(sala.localParticipant.isCameraEnabled).toBe(true)
  })

  it('SESSAO-85 · PC sem câmera numa ligação de vídeo: o microfone é pedido sozinho — a pessoa fala', async () => {
    lk.falhas.camera = Object.assign(new Error('Requested device not found'), { name: 'NotFoundError' })
    const { r, sala } = await montar(true)
    expect(nav.pedidos).toHaveLength(2)
    expect(nav.pedidos[1]).toEqual(expect.objectContaining({ video: false }))
    expect(r.result.current.microfone).toBe('ok')
    expect(r.result.current.camera).toBe('sem_aparelho')
    expect(sala.localParticipant.isMicrophoneEnabled).toBe(true)
  })

  it('SESSAO-85 · o motivo certo: Windows, outra falha (nunca "o navegador bloqueou")', async () => {
    lk.falhas.microfone = Object.assign(new Error('Permission denied by system'), { name: 'NotAllowedError' })
    const a = await montar(false)
    expect(a.r.result.current.microfone).toBe('sistema')
    a.r.unmount()
    lk.falhas.microfone = Object.assign(new Error('Starting audio failed'), { name: 'AbortError' })
    const b = await montar(false)
    expect(b.r.result.current.microfone).toBe('outro')
  })

  it('SESSAO-85 · Mac simulado (Safari): bloqueado pelo sistema → "sistema", a chamada segue; o registro leva Safari e Mac', async () => {
    lk.falhas.microfone = Object.assign(new Error('Permission denied by system'), { name: 'NotAllowedError' })
    const { r, captura } = await montar(true, { navegador: 'Safari', sistema: 'Mac' })
    expect(r.result.current.estado).toBe('conectada')
    expect(r.result.current.microfone).toBe('sistema')
    expect(r.result.current.camera).toBe('sistema')
    captura.definirChamada(77)
    expect(registros).toContainEqual({ chamada_id: 77, aparelho: 'microfone', motivo: 'sistema', navegador: 'Safari', sistema: 'Mac' })
  })

  it('SESSAO-85 · o registro: uma vez por ligação, por aparelho e por motivo — com o navegador, sem nome de aparelho', async () => {
    lk.falhas.camera = Object.assign(new Error('Permission denied'), { name: 'NotAllowedError' })
    const { captura, r } = await montar(true)
    expect(registros).toHaveLength(0) // ainda sem o número da ligação
    captura.definirChamada(42)
    await act(async () => {
      await r.result.current.tentarDeNovo('camera')
      await vi.advanceTimersByTimeAsync(0)
    })
    expect(registros).toEqual([{ chamada_id: 42, aparelho: 'camera', motivo: 'negado', navegador: 'Chrome', sistema: 'Windows' }])
  })

  it('SESSAO-85 · encerrar com a pergunta aberta: nada fica ligado, nem se a pessoa permitir depois', async () => {
    nav.segurar = true
    const { r, captura, sala } = await montar(true)
    captura.encerrar()
    r.unmount()
    await act(async () => {
      nav.responder!()
      await vi.advanceTimersByTimeAsync(0)
    })
    expect(nav.faixas.length).toBeGreaterThan(0)
    expect(nav.faixas.every((f) => f.parada)).toBe(true)
    expect(sala.localParticipant.publishTrack).not.toHaveBeenCalled()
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

  // ---------------------------------------------------------------------------
  // SESSAO-68 (o dono, 02/12): a chamada em espera
  // ---------------------------------------------------------------------------
  const recado = (dados: Uint8Array) => JSON.parse(new TextDecoder().decode(dados))

  it('SESSAO-68 · em espera: microfone, câmera e tela param; o som e o vídeo dos outros deixam de vir; o recado vai pela sala', async () => {
    const { r, sala } = await montar(true)
    const audio = { kind: 'audio', setSubscribed: vi.fn() }
    const video = { kind: 'video', setSubscribed: vi.fn() }
    sala.remoteParticipants.set('bia', { name: 'Bia', videoTrackPublications: new Map(), trackPublications: new Map([['a', audio], ['v', video]]) })
    await act(async () => {
      r.rerender({ emEspera: true })
      await vi.advanceTimersByTimeAsync(0)
    })
    expect(sala.localParticipant.isMicrophoneEnabled).toBe(false)
    expect(sala.localParticipant.isCameraEnabled).toBe(false)
    expect(sala.localParticipant.setScreenShareEnabled).toHaveBeenCalledWith(false)
    expect(audio.setSubscribed).toHaveBeenLastCalledWith(false)
    expect(video.setSubscribed).toHaveBeenLastCalledWith(false)
    const [dados, opcoes] = sala.localParticipant.publishData.mock.calls.at(-1)!
    expect(recado(dados)).toEqual({ tipo: 'espera', ligado: true })
    expect(opcoes).toEqual({ reliable: true, topic: 'domoby-espera' })

    // voltar: o que estava ligado volta; os outros voltam a ser ouvidos
    await act(async () => {
      r.rerender({ emEspera: false })
      await vi.advanceTimersByTimeAsync(0)
    })
    expect(sala.localParticipant.isMicrophoneEnabled).toBe(true)
    expect(sala.localParticipant.isCameraEnabled).toBe(true)
    expect(audio.setSubscribed).toHaveBeenLastCalledWith(true)
    expect(video.setSubscribed).toHaveBeenLastCalledWith(true)
    expect(recado(sala.localParticipant.publishData.mock.calls.at(-1)![0])).toEqual({ tipo: 'espera', ligado: false })
  })

  it('SESSAO-68 · voltando com a economia de dados ligada: o áudio volta, o vídeo dos outros não', async () => {
    const { r, sala } = await montar(false)
    const video = { kind: 'video', setSubscribed: vi.fn() }
    sala.remoteParticipants.set('bia', { videoTrackPublications: new Map(), trackPublications: new Map([['v', video]]) })
    act(() => r.result.current.definirEconomia(true))
    await act(async () => {
      r.rerender({ emEspera: true })
      await vi.advanceTimersByTimeAsync(0)
    })
    await act(async () => {
      r.rerender({ emEspera: false })
      await vi.advanceTimersByTimeAsync(0)
    })
    expect(video.setSubscribed).toHaveBeenLastCalledWith(false)
  })

  it('SESSAO-68 · o recado de quem está na sala: "em espera" aparece e some quando ele volta ou sai; recado estranho é ignorado', async () => {
    const { r, sala } = await montar(false)
    const enviar = (o: unknown) =>
      act(() => sala.emit('DataReceived', new TextEncoder().encode(JSON.stringify(o)), { identity: 'bia' }))
    enviar({ tipo: 'espera', ligado: true })
    expect([...r.result.current.esperandoPor]).toEqual(['bia'])
    enviar({ tipo: 'outra-coisa', ligado: false })
    act(() => sala.emit('DataReceived', new TextEncoder().encode('não é json'), { identity: 'bia' }))
    expect([...r.result.current.esperandoPor]).toEqual(['bia'])
    enviar({ tipo: 'espera', ligado: false })
    expect(r.result.current.esperandoPor.size).toBe(0)
    enviar({ tipo: 'espera', ligado: true })
    act(() => sala.emit('ParticipantDisconnected', { identity: 'bia' }))
    expect(r.result.current.esperandoPor.size).toBe(0)
  })
})

describe('SESSAO-72 · o retorno da voz e o compartilhar tela', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    lk.salas.length = 0
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('o microfone é pedido com cancelamento de eco, supressão de ruído e ganho automático', async () => {
    const { sala } = await montar(false)
    expect((sala.opcoes as { audioCaptureDefaults: unknown }).audioCaptureDefaults).toEqual({
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
    })
  })

  it('compartilhar: pede ao navegador para FICAR na chamada (não pular para a tela) e tira a própria aba da lista', async () => {
    const pedidos: string[] = []
    vi.stubGlobal(
      'CaptureController',
      class {
        setFocusBehavior(c: string) {
          pedidos.push(c)
        }
      },
    )
    const { r, sala } = await montar(false)
    await act(async () => {
      await r.result.current.alternarTela()
    })
    const [ligar, opcoes] = sala.localParticipant.setScreenShareEnabled.mock.calls[0] as unknown as [boolean, Record<string, unknown>]
    expect(ligar).toBe(true)
    expect(opcoes).toMatchObject({ audio: true, selfBrowserSurface: 'exclude', surfaceSwitching: 'include', contentHint: 'detail' })
    expect(opcoes.controller).toBeDefined()
    expect(pedidos).toEqual(['no-focus-change'])
  })

  it('navegador sem o controle da captura: compartilha do mesmo jeito (sem o pedido)', async () => {
    vi.stubGlobal('CaptureController', undefined)
    const { r, sala } = await montar(false)
    await act(async () => {
      await r.result.current.alternarTela()
    })
    const [, opcoes] = sala.localParticipant.setScreenShareEnabled.mock.calls[0] as unknown as [boolean, Record<string, unknown>]
    expect(opcoes.controller).toBeUndefined()
  })

  it('tirado da chamada por quem administra: a mensagem diz isso (e que continua na conversa)', async () => {
    const { sala, aoFalhar } = await montar(false)
    act(() => sala.emit('Disconnected', 4))
    expect(aoFalhar).toHaveBeenCalledWith('Um administrador do grupo tirou você da chamada. Você continua na conversa.')
  })
})

describe('SESSAO-72 (revisão r1) · a fila do microfone', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    lk.salas.length = 0
  })
  afterEach(() => vi.useRealTimers())

  it('segurava o Espaço quando a chamada foi para a espera: ao voltar, continua no mudo', async () => {
    const { r, sala } = await montar(false)
    await act(() => r.result.current.definirMicrofone(false))
    await act(() => r.result.current.definirMicrofone(true)) // segurou
    act(() => {
      void r.result.current.definirMicrofone(false) // a tela saiu: solta (ainda na fila)
      r.rerender({ emEspera: true })
    })
    await act(async () => void (await vi.advanceTimersByTimeAsync(0)))
    r.rerender({ emEspera: false })
    await act(async () => void (await vi.advanceTimersByTimeAsync(0)))
    expect(sala.localParticipant.isMicrophoneEnabled).toBe(false)
  })

  it('um "ligar" que estava na fila não religa o microfone numa chamada que já acabou', async () => {
    const { r, sala } = await montar(false)
    await act(() => r.result.current.definirMicrofone(false))
    ;(sala as unknown as { state: string }).state = 'disconnected'
    await act(() => r.result.current.definirMicrofone(true))
    expect(sala.localParticipant.isMicrophoneEnabled).toBe(false)
  })
})
