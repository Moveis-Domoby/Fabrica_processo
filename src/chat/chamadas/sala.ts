import { useCallback, useEffect, useReducer, useRef, useState } from 'react'
import {
  AudioPresets,
  ConnectionQuality,
  ConnectionState,
  DisconnectReason,
  MediaDeviceFailure,
  ParticipantEvent,
  Room,
  RoomEvent,
  Track,
  VideoPresets,
  setLogLevel,
} from 'livekit-client'
import type { RemoteTrackPublication } from 'livekit-client'
import { MSG_LIMITE } from './regras'
import type { ConexaoSala } from './tipos'

/**
 * A sala do LiveKit (SESSAO-63) — só existe dentro do pedaço da chamada.
 *
 * Leve na rede (pedido do dono):
 *  · simulcast: cada câmera sobe em camadas (180p + 360p no celular/tablet;
 *    180p + 360p + 720p no computador); o servidor manda a cada pessoa só a
 *    camada que cabe;
 *  · adaptiveStream: a qualidade recebida segue o TAMANHO do quadro na tela
 *    (quadro pequeno = camada pequena; quadro escondido = nada);
 *  · dynacast: camada que ninguém está vendo para de ser enviada;
 *  · vídeo de partida 640×360 no celular/tablet, 1280×720 no computador;
 *  · áudio Opus no perfil de VOZ (24 kbps), com supressão de silêncio (DTX)
 *    e redundância (RED — reenvia o pedaço anterior: aguenta perda de pacote);
 *  · "Economia de dados": só áudio (a própria câmera desliga e o vídeo dos
 *    outros deixa de vir); liga sozinho quando a rede fica fraca por 6 s.
 */
export const ehAparelhoDeToque = () =>
  typeof window !== 'undefined' &&
  (window.matchMedia?.('(pointer: coarse)').matches === true || window.innerWidth < 768)

// a biblioteca escreve muito no console por padrão: só erros (↩️ SESSAO-72: os avisos
// internos dela — ex.: a quem foi tirado da chamada — não dizem nada a ninguém)
setLogLevel('error')

export function criarSala(): Room {
  const toque = ehAparelhoDeToque()
  return new Room({
    adaptiveStream: true,
    dynacast: true,
    disconnectOnPageLeave: true,
    videoCaptureDefaults: { resolution: (toque ? VideoPresets.h360 : VideoPresets.h720).resolution },
    audioCaptureDefaults: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
    publishDefaults: {
      simulcast: true,
      videoSimulcastLayers: toque ? [VideoPresets.h180] : [VideoPresets.h180, VideoPresets.h360],
      videoCodec: 'vp8',
      // voz (24 kbps) em vez do padrão de música (48 kbps): é conversa, não som ambiente
      audioPreset: AudioPresets.speech,
      dtx: true,
      red: true,
    },
  })
}

export type EstadoConexao = 'conectando' | 'conectada' | 'reconectando'
// SESSAO-67 (auditoria): 'ocupado' = outro programa está usando o microfone/câmera
export type EstadoPermissao = 'ok' | 'negado' | 'sem_aparelho' | 'ocupado' | 'desligado'

export interface OpcoesSala {
  comCamera: boolean
  aoFalhar: (mensagem: string) => void
  /**
   * SESSAO-68: a chamada está EM ESPERA (a pessoa atendeu outra) — o
   * microfone, a câmera e a tela param de ir para esta sala, o som e o vídeo
   * dos outros deixam de vir, e quem está nela recebe "Fulano colocou a
   * chamada em espera" pelo canal de dados da sala (nada no banco).
   */
  emEspera?: boolean
  /** O nome de quem sou eu (vai no aviso da espera). */
  meuNome?: string
}

/** O recado do canal de dados da sala (SESSAO-68): só este formato é aceito. */
export interface RecadoEspera {
  tipo: 'espera'
  ligado: boolean
}
export const TOPICO_ESPERA = 'domoby-espera'

export function lerRecadoEspera(payload: Uint8Array): RecadoEspera | null {
  try {
    const r = JSON.parse(new TextDecoder().decode(payload)) as Partial<RecadoEspera>
    return r && r.tipo === 'espera' && typeof r.ligado === 'boolean' ? { tipo: 'espera', ligado: r.ligado } : null
  } catch {
    return null
  }
}

const TEMPO_REDE_FRACA_MS = 6000

/** SESSAO-72: o "controle da captura" (Chrome/Edge 109+); sem ele, null. */
interface ControleDaCaptura {
  setFocusBehavior?: (comportamento: 'focus-captured-surface' | 'no-focus-change') => void
}
export function novoControleDaCaptura(): ControleDaCaptura | null {
  const Construtor = (globalThis as { CaptureController?: new () => ControleDaCaptura }).CaptureController
  try {
    return Construtor ? new Construtor() : null
  } catch {
    return null
  }
}
/** Pede ao navegador para NÃO pular para a tela escolhida. Devolve se aceitou. */
export function pedirParaFicar(c: ControleDaCaptura): boolean {
  try {
    c.setFocusBehavior?.('no-focus-change')
    return typeof c.setFocusBehavior === 'function'
  } catch {
    return false
  }
}

function mensagemDaFalha(e: unknown): string {
  const texto = e instanceof Error ? `${e.name} ${e.message}` : String(e)
  if (/limit|quota|exceed|429/i.test(texto)) return MSG_LIMITE
  return 'Não deu para conectar à chamada. Confira a internet e tente de novo.'
}

function permissaoDaFalha(e: unknown): EstadoPermissao {
  const f = MediaDeviceFailure.getFailure(e)
  if (f === MediaDeviceFailure.NotFound) return 'sem_aparelho'
  // SESSAO-67 (auditoria): aparelho em uso por outro programa não é "bloqueado"
  if (f === MediaDeviceFailure.DeviceInUse || (e as { name?: string } | null)?.name === 'NotReadableError') return 'ocupado'
  return 'negado'
}

export function useSala(conexao: ConexaoSala, opcoes: OpcoesSala) {
  const [sala] = useState(criarSala)
  const [, atualizar] = useReducer((x: number) => x + 1, 0)
  const [estado, setEstado] = useState<EstadoConexao>('conectando')
  const [microfone, setMicrofone] = useState<EstadoPermissao>('desligado')
  const [camera, setCamera] = useState<EstadoPermissao>('desligado')
  const [economia, setEconomiaEstado] = useState(false)
  const [economiaAutomatica, setEconomiaAutomatica] = useState(false)
  const [redeFraca, setRedeFraca] = useState(false)
  const economiaRef = useRef(false)
  const esperaRef = useRef(opcoes.emEspera === true)
  // SESSAO-68: quem colocou ESTA chamada em espera (identidade → sim)
  const [esperandoPor, setEsperandoPor] = useState<ReadonlySet<string>>(() => new Set())
  const aoFalhar = useRef(opcoes.aoFalhar)
  const comCamera = useRef(opcoes.comCamera)
  useEffect(() => {
    aoFalhar.current = opcoes.aoFalhar
  }, [opcoes.aoFalhar])

  const aplicarEconomia = useCallback(
    (ligada: boolean) => {
      economiaRef.current = ligada
      setEconomiaEstado(ligada)
      if (ligada) void sala.localParticipant.setCameraEnabled(false).catch(() => undefined)
      for (const p of sala.remoteParticipants.values()) {
        for (const pub of p.videoTrackPublications.values()) pub.setSubscribed(!ligada)
      }
      atualizar()
    },
    [sala],
  )

  // ---- conectar uma vez; soltar tudo ao sair (nenhuma luz de câmera acesa)
  useEffect(() => {
    let vivo = true
    let relogioRede: ReturnType<typeof setTimeout> | null = null
    const re = () => atualizar()
    const eventos = [
      RoomEvent.ParticipantConnected,
      RoomEvent.ParticipantDisconnected,
      RoomEvent.TrackSubscribed,
      RoomEvent.TrackUnsubscribed,
      RoomEvent.TrackMuted,
      RoomEvent.TrackUnmuted,
      RoomEvent.LocalTrackPublished,
      RoomEvent.LocalTrackUnpublished,
      RoomEvent.ActiveSpeakersChanged,
      RoomEvent.ConnectionQualityChanged,
      RoomEvent.AudioPlaybackStatusChanged,
      RoomEvent.ActiveDeviceChanged,
      RoomEvent.MediaDevicesChanged,
    ] as const
    // cada ouvinte registrado aqui sai na limpeza (nada de removeAllListeners:
    // a própria biblioteca ouve a sala por dentro)
    const ouvintes: Array<[string, (...a: never[]) => void]> = []
    const ouvir = (ev: string, fn: (...a: never[]) => void) => {
      ;(sala.on as (e: string, f: (...a: never[]) => void) => void)(ev, fn)
      ouvintes.push([ev, fn])
    }
    for (const ev of eventos) ouvir(ev, re)

    const aoPublicar = (pub: RemoteTrackPublication) => {
      if (esperaRef.current || (economiaRef.current && pub.kind === Track.Kind.Video)) pub.setSubscribed(false)
      re()
    }
    // SESSAO-68: o recado "coloquei em espera" / "voltei" de quem está na sala
    ouvir(RoomEvent.DataReceived, ((payload: Uint8Array, participante?: { identity: string }) => {
      const recado = lerRecadoEspera(payload)
      if (!recado || !participante) return
      setEsperandoPor((m) => {
        const novo = new Set(m)
        if (recado.ligado) novo.add(participante.identity)
        else novo.delete(participante.identity)
        return novo
      })
    }) as never)
    ouvir(RoomEvent.ParticipantDisconnected, ((p: { identity: string }) => {
      setEsperandoPor((m) => {
        if (!m.has(p.identity)) return m
        const novo = new Set(m)
        novo.delete(p.identity)
        return novo
      })
    }) as never)
    ouvir(RoomEvent.TrackPublished, aoPublicar as never)
    ouvir(RoomEvent.Reconnecting, () => setEstado('reconectando'))
    ouvir(RoomEvent.Reconnected, () => setEstado('conectada'))
    ouvir(RoomEvent.Disconnected, ((motivo?: DisconnectReason) => {
      if (!vivo) return
      if (motivo === DisconnectReason.CLIENT_INITIATED) return
      aoFalhar.current(
        motivo === DisconnectReason.DUPLICATE_IDENTITY
          ? 'A chamada continuou em outro aparelho.'
          : motivo === DisconnectReason.PARTICIPANT_REMOVED
            ? // SESSAO-72: quem administra o grupo tirou a pessoa da chamada (não da conversa)
              'Um administrador do grupo tirou você da chamada. Você continua na conversa.'
            : motivo === DisconnectReason.ROOM_DELETED
              ? 'A chamada terminou.'
              : 'A conexão da chamada caiu. Ligue de novo.',
      )
    }) as never)
    ouvir(RoomEvent.MediaDevicesError, ((e: Error) => {
      const kind = (e as { kind?: string }).kind
      if (kind === 'videoinput') setCamera(permissaoDaFalha(e))
      else setMicrofone(permissaoDaFalha(e))
    }) as never)
    // rede fraca por 6 s → só áudio, com aviso (volta pelo botão)
    const aoQualidade = (q: ConnectionQuality) => {
      const ruim = q === ConnectionQuality.Poor || q === ConnectionQuality.Lost
      setRedeFraca(ruim)
      if (!ruim) {
        if (relogioRede) clearTimeout(relogioRede)
        relogioRede = null
        return
      }
      if (relogioRede || economiaRef.current) return
      relogioRede = setTimeout(() => {
        relogioRede = null
        if (!vivo || economiaRef.current) return
        if (sala.localParticipant.connectionQuality === ConnectionQuality.Poor ||
            sala.localParticipant.connectionQuality === ConnectionQuality.Lost) {
          setEconomiaAutomatica(true)
          aplicarEconomia(true)
        }
      }, TEMPO_REDE_FRACA_MS)
    }
    sala.localParticipant.on(ParticipantEvent.ConnectionQualityChanged, aoQualidade)

    void (async () => {
      try {
        await sala.connect(conexao.servidor, conexao.credencial, { autoSubscribe: true })
      } catch (e) {
        if (vivo) aoFalhar.current(mensagemDaFalha(e))
        return
      }
      if (!vivo) return
      setEstado('conectada')
      try {
        await sala.localParticipant.setMicrophoneEnabled(true)
        setMicrofone('ok')
      } catch (e) {
        setMicrofone(permissaoDaFalha(e))
      }
      // SESSAO-68: entrou já em espera (atendeu outra no meio da conexão): fica mudo
      if (esperaRef.current) {
        await sala.localParticipant.setMicrophoneEnabled(false).catch(() => undefined)
        re()
        return
      }
      if (comCamera.current && vivo) {
        try {
          await sala.localParticipant.setCameraEnabled(true)
          setCamera('ok')
        } catch (e) {
          setCamera(permissaoDaFalha(e))
        }
      }
      re()
    })()

    return () => {
      vivo = false
      if (relogioRede) clearTimeout(relogioRede)
      for (const [ev, fn] of ouvintes) (sala.off as (e: string, f: (...a: never[]) => void) => void)(ev, fn)
      sala.localParticipant.off(ParticipantEvent.ConnectionQualityChanged, aoQualidade)
      void sala.disconnect(true)
    }
  }, [sala, conexao.servidor, conexao.credencial, aplicarEconomia])

  // SESSAO-72 (revisão r1): os pedidos do microfone andam em FILA, um por vez,
  // com o valor explícito — num toque rápido do Espaço (liga e desliga antes de o
  // aparelho responder) o último pedido sempre vence, e o último é "desligar".
  const filaMicrofone = useRef<Promise<void>>(Promise.resolve())
  const microfonePedido = useRef<boolean | null>(null)
  /** Como o microfone vai ficar quando a fila acabar. */
  const microfoneVaiFicar = useCallback(
    () => microfonePedido.current ?? sala.localParticipant.isMicrophoneEnabled,
    [sala],
  )
  const definirMicrofone = useCallback(
    (ligar: boolean) => {
      microfonePedido.current = ligar
      const vez = filaMicrofone.current.then(async () => {
        // saiu da chamada ou ela foi para a espera: nunca religa
        if (!(ligar && (esperaRef.current || sala.state === ConnectionState.Disconnected))) {
          try {
            await sala.localParticipant.setMicrophoneEnabled(ligar)
            setMicrofone(ligar ? 'ok' : 'desligado')
          } catch (e) {
            setMicrofone(permissaoDaFalha(e))
          }
        }
        if (filaMicrofone.current === vez) microfonePedido.current = null
        atualizar()
      })
      filaMicrofone.current = vez
      return vez
    },
    [sala],
  )
  const alternarMicrofone = useCallback(() => definirMicrofone(!microfoneVaiFicar()), [definirMicrofone, microfoneVaiFicar])

  const alternarCamera = useCallback(async () => {
    const ligar = !sala.localParticipant.isCameraEnabled
    if (ligar && economiaRef.current) {
      setEconomiaAutomatica(false)
      aplicarEconomia(false)
    }
    try {
      await sala.localParticipant.setCameraEnabled(ligar)
      setCamera(ligar ? 'ok' : 'desligado')
    } catch (e) {
      setCamera(permissaoDaFalha(e))
    }
    atualizar()
  }, [sala, aplicarEconomia])

  // ---- SESSAO-68: pôr em espera / voltar (microfone e câmera só na ativa)
  const emEspera = opcoes.emEspera === true
  const antesDaEspera = useRef<{ microfone: boolean; camera: boolean } | null>(null)
  useEffect(() => {
    esperaRef.current = emEspera
    if (estado === 'conectando') return
    const eu = sala.localParticipant
    const avisar = (ligado: boolean) =>
      void eu
        .publishData(new TextEncoder().encode(JSON.stringify({ tipo: 'espera', ligado } satisfies RecadoEspera)), {
          reliable: true,
          topic: TOPICO_ESPERA,
        })
        .catch(() => undefined)
    const assinar = (sim: boolean) => {
      for (const p of sala.remoteParticipants.values()) {
        for (const pub of p.trackPublications.values()) {
          // voltando: o vídeo só volta se a economia de dados não estiver ligada
          pub.setSubscribed(sim && !(economiaRef.current && pub.kind === Track.Kind.Video))
        }
      }
    }
    if (emEspera) {
      if (antesDaEspera.current) return
      antesDaEspera.current = { microfone: microfoneVaiFicar(), camera: eu.isCameraEnabled }
      void eu.setMicrophoneEnabled(false).catch(() => undefined)
      void eu.setCameraEnabled(false).catch(() => undefined)
      void eu.setScreenShareEnabled(false).catch(() => undefined)
      assinar(false)
      avisar(true)
    } else if (antesDaEspera.current) {
      const antes = antesDaEspera.current
      antesDaEspera.current = null
      assinar(true)
      if (antes.microfone) void eu.setMicrophoneEnabled(true).catch((e) => setMicrofone(permissaoDaFalha(e)))
      if (antes.camera) void eu.setCameraEnabled(true).catch((e) => setCamera(permissaoDaFalha(e)))
      avisar(false)
    }
    atualizar()
  }, [emEspera, estado, sala, microfoneVaiFicar])

  const [cameras, setCameras] = useState<MediaDeviceInfo[]>([])
  const [saidas, setSaidas] = useState<MediaDeviceInfo[]>([])
  useEffect(() => {
    if (estado !== 'conectada') return
    void Room.getLocalDevices('videoinput', false).then(setCameras).catch(() => undefined)
    void Room.getLocalDevices('audiooutput', false).then(setSaidas).catch(() => undefined)
  }, [estado, camera])

  const trocarCamera = useCallback(async () => {
    if (cameras.length < 2) return
    const atual = sala.getActiveDevice('videoinput')
    const i = cameras.findIndex((c) => c.deviceId === atual)
    const proxima = cameras[(i + 1) % cameras.length]
    await sala.switchActiveDevice('videoinput', proxima.deviceId).catch(() => undefined)
    atualizar()
  }, [sala, cameras])

  const escolherSaida = useCallback(
    async (deviceId: string) => {
      await sala.switchActiveDevice('audiooutput', deviceId).catch(() => undefined)
      atualizar()
    },
    [sala],
  )

  const alternarTela = useCallback(async () => {
    const ligar = !sala.localParticipant.isScreenShareEnabled
    // SESSAO-72 (o dono, 04/12: "quando compartilho uma tela, ele me redireciona
    // para a tela que estou compartilhando"): o Chrome, por padrão, PULA para a
    // aba/janela escolhida. O "controle da captura" pede para ficar na chamada.
    // E a própria aba da chamada não aparece na lista (nada de espelho infinito).
    const controle = ligar ? novoControleDaCaptura() : null
    let focoPedido = controle ? pedirParaFicar(controle) : false
    try {
      await sala.localParticipant.setScreenShareEnabled(
        ligar,
        ligar
          ? {
              audio: true,
              selfBrowserSurface: 'exclude',
              surfaceSwitching: 'include',
              contentHint: 'detail',
              ...(controle ? { controller: controle } : {}),
            }
          : undefined,
      )
      // navegador que só aceita o pedido DEPOIS de escolher (até 1 s depois)
      if (controle && !focoPedido) focoPedido = pedirParaFicar(controle)
    } catch {
      /* a pessoa desistiu na janela do navegador: nada a fazer */
    }
    atualizar()
  }, [sala])

  const definirEconomia = useCallback(
    (ligada: boolean) => {
      setEconomiaAutomatica(false)
      aplicarEconomia(ligada)
    },
    [aplicarEconomia],
  )

  const tentarMicrofoneDeNovo = useCallback(async () => {
    try {
      await sala.localParticipant.setMicrophoneEnabled(true)
      setMicrofone('ok')
    } catch (e) {
      setMicrofone(permissaoDaFalha(e))
    }
  }, [sala])

  return {
    sala,
    estado,
    microfone,
    camera,
    economia,
    economiaAutomatica,
    redeFraca,
    /** SESSAO-68: as identidades de quem colocou esta chamada em espera. */
    esperandoPor,
    cameras,
    saidas,
    alternarMicrofone,
    definirMicrofone,
    microfoneVaiFicar,
    alternarCamera,
    trocarCamera,
    escolherSaida,
    alternarTela,
    definirEconomia,
    tentarMicrofoneDeNovo,
    ouvirAudio: () => void sala.startAudio().then(atualizar),
  }
}

export type SalaViva = ReturnType<typeof useSala>
