import { useCallback, useEffect, useReducer, useRef, useState, useSyncExternalStore } from 'react'
import {
  AudioPresets,
  ConnectionQuality,
  ConnectionState,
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
import { motivoDaFalhaDaTela } from './recursos/falhaDaTela'
import type { FalhaDaTela } from './recursos/falhaDaTela'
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
          : motivo === DisconnectReason.PARTICIPANT_REMOVED
            ? // SESSAO-72: quem administra o grupo tirou a pessoa da chamada (não da conversa)
              'Um administrador do grupo tirou você da chamada. Você continua na conversa.'
            : motivo === DisconnectReason.ROOM_DELETED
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


  // SESSAO-72 (revisão r1): os pedidos do microfone andam em FILA, um por vez,
  // com o valor explícito — num toque rápido do Espaço (liga e desliga antes de o
  // aparelho responder) o último pedido sempre vence, e o último é "desligar".
  // SESSAO-72b (a junção com a 85): o microfone que ainda NÃO subiu para a sala
  // (a pergunta do navegador aberta, bloqueado, sem aparelho) vai pela captura —
  // ligar = "quero" (sobe sozinho quando o navegador entregar: "liberou,
  // ligou"); desligar = "não quero" (o que o navegador entregar depois é
  // desligado ao chegar). Nunca religa quem saiu, está em espera ou foi
  // silenciado depois do pedido.
  const filaMicrofone = useRef<Promise<void>>(Promise.resolve())
  const microfonePedido = useRef<boolean | null>(null)
  /** Como o microfone vai ficar quando a fila acabar (no ar — não o "quero" da captura). */
  const microfoneVaiFicar = useCallback(
    () => microfonePedido.current ?? sala.localParticipant.isMicrophoneEnabled,
    [sala],
  )
  const definirMicrofone = useCallback(
    (ligar: boolean) => {
      microfonePedido.current = ligar
      const vez = filaMicrofone.current.then(async () => {
        const eu = sala.localParticipant
        // saiu da chamada, ela foi para a espera ou a captura acabou: nunca religa
        const naoReliga = ligar && (esperaRef.current || sala.state === ConnectionState.Disconnected || captura.acabou)
        if (naoReliga) {
          // nada
        } else if (!eu.getTrackPublication(FONTE.microfone)?.track) {
          // SESSAO-85: nunca publicado → pela captura (o botão diz "Esperando você permitir")
          captura.desejar('microfone', ligar)
          if (ligar) captura.pedir(['microfone'])
        } else {
          captura.desejar('microfone', ligar)
          try {
            await eu.setMicrophoneEnabled(ligar)
            setMicrofone(ligar ? 'ok' : 'desligado')
            if (ligar) captura.ligou('microfone')
          } catch (e) {
            setMicrofone('desligado')
            captura.falhou('microfone', e)
          }
        }
        if (filaMicrofone.current === vez) microfonePedido.current = null
        atualizar()
      })
      filaMicrofone.current = vez
      return vez
    },
    [sala, captura],
  )
  const alternarMicrofone = useCallback(() => definirMicrofone(!microfoneVaiFicar()), [definirMicrofone, microfoneVaiFicar])

  /**
   * SESSAO-72b · silenciado pelo administrador (ou por si mesmo): continua no
   * mudo. O "liberou, ligou" da 85 (a permissão chegou, um aparelho foi
   * conectado, a pessoa voltou para a janela) só liga o que a pessoa QUER — e
   * quem foi silenciado deixa de querer, mesmo que o microfone ainda nem tenha
   * subido (a pergunta do navegador ainda aberta).
   */
  // quando o SERVIDOR pôs o meu microfone no mudo (o recado de quem silenciou chega depois)
  const mudoPeloServidorEm = useRef(0)
  const silenciadoPorAdministrador = useCallback((): boolean => {
    const ia =
      microfoneVaiFicar() ||
      Date.now() - mudoPeloServidorEm.current < 10_000 ||
      (captura.quer('microfone') && captura.foto().pedindo.has('microfone'))
    mudoPeloServidorEm.current = 0
    captura.desejar('microfone', false)
    void definirMicrofone(false)
    return ia
  }, [captura, definirMicrofone, microfoneVaiFicar])

  // SESSAO-72b: o microfone que já está na sala foi para o mudo — pelo botão, pelo
  // Espaço solto ou pelo servidor (quem administra silenciou): deixa de ser "quero".
  // O "liberou, ligou" (85) nunca religa quem está no mudo.
  useEffect(() => {
    const aoMudo = (pub: { source?: Track.Source }, p: unknown) => {
      if (p === sala.localParticipant && pub.source === Track.Source.Microphone && !esperaRef.current) {
        // não foi a própria pessoa (o botão, o Espaço): foi o servidor
        if (microfonePedido.current === null) mudoPeloServidorEm.current = Date.now()
        captura.desejar('microfone', false)
      }
    }
    sala.on(RoomEvent.TrackMuted, aoMudo as never)
    return () => {
      sala.off(RoomEvent.TrackMuted, aoMudo as never)
    }
  }, [sala, captura])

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
      if (antes.microfone) {
        captura.desejar('microfone', true)
        void eu.setMicrophoneEnabled(true).catch((e) => captura.falhou('microfone', e))
      }
      if (antes.camera) void eu.setCameraEnabled(true).catch((e) => captura.falhou('camera', e))
      // SESSAO-85: o que foi descartado durante a espera (nunca chegou a subir) é pedido de novo
      const faltam = (['microfone', 'camera'] as const).filter((a) => captura.quer(a) && !eu.getTrackPublication(FONTE[a])?.track)
      if (faltam.length) captura.pedir(faltam)
      avisar(false)
    }
    atualizar()
  }, [emEspera, estado, sala, captura, microfoneVaiFicar])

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

  const [falhaTela, setFalhaTela] = useState<FalhaDaTela | null>(null)
  const fecharFalhaTela = useCallback(() => setFalhaTela(null), [])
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
      setFalhaTela(null)
    } catch (e) {
      // SESSAO-72b (Frente 4): desistir na janela do navegador não diz nada; o
      // sistema bloqueando (o Mac sem "Gravação de Tela") ou outra falha, diz
      setFalhaTela(ligar ? motivoDaFalhaDaTela(e) : null)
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
    definirMicrofone,
    microfoneVaiFicar,
    silenciadoPorAdministrador,
    /** SESSAO-72b: por que a tela não foi compartilhada (null = deu certo ou a pessoa desistiu). */
    falhaTela,
    fecharFalhaTela,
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
