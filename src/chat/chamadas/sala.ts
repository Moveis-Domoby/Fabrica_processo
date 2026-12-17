import { useCallback, useEffect, useReducer, useRef, useState, useSyncExternalStore } from 'react'
import {
  AudioPresets,
  ConnectionQuality,
  DisconnectReason,
  LocalAudioTrack,
  LocalVideoTrack,
  ParticipantEvent,
  Room,
  RoomEvent,
  Track,
  VideoPresets,
  setLogLevel,
} from 'livekit-client'
import type { RemoteTrackPublication } from 'livekit-client'
import { RESTRICOES_AUDIO, restricoesVideo } from './captura'
import type { Aparelho, Captura, Motivo } from './captura'
import { MSG_LIMITE } from './regras'
import { ehAparelhoDeToque } from './toque'
import type { ConexaoSala } from './tipos'

export { ehAparelhoDeToque }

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
// a biblioteca escreve muito no console por padrão: só avisos e erros
setLogLevel('warn')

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
/**
 * SESSAO-67 (auditoria): 'ocupado' = outro programa está usando o microfone/câmera.
 * SESSAO-85: 'esperando' = a pergunta do navegador está aberta; 'sistema' =
 * bloqueado pelo sistema; 'outro' = falhou por outro motivo (nunca "bloqueou").
 */
export type EstadoPermissao = 'ok' | 'desligado' | 'esperando' | Motivo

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
  /**
   * SESSAO-85: o microfone e a câmera pedidos no clique (o motor das chamadas
   * cria e solta quando a ligação sai da tela).
   */
  captura: Captura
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

function mensagemDaFalha(e: unknown): string {
  const texto = e instanceof Error ? `${e.name} ${e.message}` : String(e)
  if (/limit|quota|exceed|429/i.test(texto)) return MSG_LIMITE
  return 'Não deu para conectar à chamada. Confira a internet e tente de novo.'
}

const FONTE: Record<Aparelho, Track.Source> = {
  microfone: Track.Source.Microphone,
  camera: Track.Source.Camera,
}

export function useSala(conexao: ConexaoSala, opcoes: OpcoesSala) {
  const [sala] = useState(criarSala)
  const [, atualizar] = useReducer((x: number) => x + 1, 0)
  const [estado, setEstado] = useState<EstadoConexao>('conectando')
  // SESSAO-85: o que a sala já ligou ou desligou; o "esperando" e o motivo da falha vêm da captura
  const [microfoneSala, setMicrofone] = useState<'ok' | 'desligado'>('desligado')
  const [cameraSala, setCamera] = useState<'ok' | 'desligado'>('desligado')
  const captura = opcoes.captura
  const foto = useSyncExternalStore(captura.assinar, captura.foto)
  const estadoDe = (a: Aparelho, daSala: 'ok' | 'desligado'): EstadoPermissao =>
    foto.pedindo.has(a) ? 'esperando' : (foto.falhas[a] ?? daSala)
  const microfone = estadoDe('microfone', microfoneSala)
  const camera = estadoDe('camera', cameraSala)
  const [economia, setEconomiaEstado] = useState(false)
  const [economiaAutomatica, setEconomiaAutomatica] = useState(false)
  const [redeFraca, setRedeFraca] = useState(false)
  const economiaRef = useRef(false)
  const esperaRef = useRef(opcoes.emEspera === true)
  // SESSAO-68: quem colocou ESTA chamada em espera (identidade → sim)
  const [esperandoPor, setEsperandoPor] = useState<ReadonlySet<string>>(() => new Set())
  const aoFalhar = useRef(opcoes.aoFalhar)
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
          : motivo === DisconnectReason.ROOM_DELETED || motivo === DisconnectReason.PARTICIPANT_REMOVED
            ? 'A chamada terminou.'
            : 'A conexão da chamada caiu. Ligue de novo.',
      )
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
      // SESSAO-85: o microfone e a câmera NÃO são pedidos aqui — já foram, no
      // clique (a captura); o efeito abaixo publica o que estiver pronto
      setEstado('conectada')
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

  // ---- SESSAO-85: publica na sala o que o navegador entregou (no clique ou
  // depois: "liberou, ligou") — só na chamada ativa e conectada
  const publicando = useRef(new Set<Aparelho>())
  useEffect(() => {
    if (estado === 'conectando') return
    for (const a of ['microfone', 'camera'] as const) {
      if (!foto.prontas.has(a) || publicando.current.has(a)) continue
      const faixa = captura.pegar(a)
      if (!faixa) continue
      // em espera, ou a economia de dados desligou o vídeo: não sobe (e não fica aceso)
      if (esperaRef.current || (a === 'camera' && economiaRef.current)) {
        faixa.stop()
        continue
      }
      publicando.current.add(a)
      const definir = a === 'microfone' ? setMicrofone : setCamera
      void (async () => {
        const eu = sala.localParticipant
        const local =
          a === 'microfone'
            ? new LocalAudioTrack(faixa, RESTRICOES_AUDIO, false)
            : new LocalVideoTrack(faixa, restricoesVideo(ehAparelhoDeToque()), false)
        try {
          const antiga = eu.getTrackPublication(FONTE[a])?.track
          if (antiga) await eu.unpublishTrack(antiga, true)
          await eu.publishTrack(local, { source: FONTE[a] })
          if (captura.acabou) {
            await eu.unpublishTrack(local, true).catch(() => undefined)
            return
          }
          definir('ok')
          captura.ligou(a)
        } catch (e) {
          local.stop()
          captura.falhou(a, e)
        } finally {
          publicando.current.delete(a)
          atualizar()
        }
      })()
    }
  }, [foto, estado, captura, sala])

  /**
   * Ligar/desligar pelo botão. Nunca publicado: pede pela captura (a
   * pergunta, se houver, com a explicação depois de 2 s; o botão diz
   * "Esperando você permitir"). Já publicado: liga/desliga na sala.
   */
  const alternar = useCallback(
    async (a: Aparelho) => {
      const eu = sala.localParticipant
      const pub = eu.getTrackPublication(FONTE[a])
      const ligado = a === 'microfone' ? eu.isMicrophoneEnabled : eu.isCameraEnabled
      const definir = a === 'microfone' ? setMicrofone : setCamera
      if (!pub?.track) {
        captura.desejar(a, true)
        captura.pedir([a])
        atualizar()
        return
      }
      const ligar = !ligado
      captura.desejar(a, ligar)
      try {
        if (a === 'microfone') await eu.setMicrophoneEnabled(ligar)
        else await eu.setCameraEnabled(ligar)
        definir(ligar ? 'ok' : 'desligado')
        if (ligar) captura.ligou(a)
      } catch (e) {
        definir('desligado')
        captura.falhou(a, e)
      }
      atualizar()
    },
    [sala, captura],
  )

  const alternarMicrofone = useCallback(() => alternar('microfone'), [alternar])

  const alternarCamera = useCallback(async () => {
    if (!sala.localParticipant.isCameraEnabled && economiaRef.current) {
      setEconomiaAutomatica(false)
      aplicarEconomia(false)
    }
    await alternar('camera')
  }, [sala, alternar, aplicarEconomia])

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
      antesDaEspera.current = { microfone: eu.isMicrophoneEnabled, camera: eu.isCameraEnabled }
      void eu.setMicrophoneEnabled(false).catch(() => undefined)
      void eu.setCameraEnabled(false).catch(() => undefined)
      void eu.setScreenShareEnabled(false).catch(() => undefined)
      assinar(false)
      avisar(true)
    } else if (antesDaEspera.current) {
      const antes = antesDaEspera.current
      antesDaEspera.current = null
      assinar(true)
      if (antes.microfone) void eu.setMicrophoneEnabled(true).catch((e) => captura.falhou('microfone', e))
      if (antes.camera) void eu.setCameraEnabled(true).catch((e) => captura.falhou('camera', e))
      // SESSAO-85: o que foi descartado durante a espera (nunca chegou a subir) é pedido de novo
      const faltam = (['microfone', 'camera'] as const).filter((a) => captura.quer(a) && !eu.getTrackPublication(FONTE[a])?.track)
      if (faltam.length) captura.pedir(faltam)
      avisar(false)
    }
    atualizar()
  }, [emEspera, estado, sala, captura])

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
    try {
      await sala.localParticipant.setScreenShareEnabled(ligar, { audio: true })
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

  /** "Tentar de novo" do aviso: pede outra vez pela captura (ou religa na sala). */
  const tentarDeNovo = useCallback(
    async (a: Aparelho) => {
      const eu = sala.localParticipant
      if (eu.getTrackPublication(FONTE[a])?.track) {
        const ligado = a === 'microfone' ? eu.isMicrophoneEnabled : eu.isCameraEnabled
        if (!ligado) await alternar(a)
        return
      }
      captura.desejar(a, true)
      captura.pedir([a])
    },
    [sala, captura, alternar],
  )
  const tentarMicrofoneDeNovo = useCallback(() => tentarDeNovo('microfone'), [tentarDeNovo])

  return {
    sala,
    estado,
    microfone,
    camera,
    /** SESSAO-85: a pergunta do navegador está aberta há mais de 2 s. */
    semResposta: foto.semResposta,
    economia,
    economiaAutomatica,
    redeFraca,
    /** SESSAO-68: as identidades de quem colocou esta chamada em espera. */
    esperandoPor,
    cameras,
    saidas,
    alternarMicrofone,
    alternarCamera,
    trocarCamera,
    escolherSaida,
    alternarTela,
    definirEconomia,
    tentarMicrofoneDeNovo,
    tentarDeNovo,
    ouvirAudio: () => void sala.startAudio().then(atualizar),
  }
}

export type SalaViva = ReturnType<typeof useSala>
