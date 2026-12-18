import { RoomEvent } from 'livekit-client'
import type { Room } from 'livekit-client'

/**
 * O MISTURADOR de áudio da gravação (SESSAO-64): o microfone de todos (e o
 * som da tela compartilhada) num AudioContext → UMA faixa só para o gravador.
 * Acompanha a sala: quem entra passa a ser gravado; quem sai, deixa de ser.
 * `soltar()` desliga tudo (nenhuma fonte presa, contexto fechado).
 */
export interface Misturador {
  faixa: MediaStreamTrack
  soltar: () => void
}

type CtxAudio = typeof AudioContext

export function criarMisturador(sala: Room): Misturador {
  const Ctx: CtxAudio =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext: CtxAudio }).webkitAudioContext
  const ctx = new Ctx()
  const destino = ctx.createMediaStreamDestination()
  // SESSAO-72: UM canal (voz). O padrão do navegador são 2 canais iguais — o
  // arquivo do teste do dono pesava o dobro sem ganho nenhum.
  destino.channelCount = 1
  destino.channelCountMode = 'explicit'
  destino.channelInterpretation = 'speakers'
  const fontes = new Map<string, MediaStreamAudioSourceNode>()
  // um SILÊNCIO VIVO: sem nenhuma fonte, a faixa misturada não gera dado e o
  // gravador fica parado (ex.: todos com o microfone bloqueado). Volume zero.
  const silencio = criarSilencioVivo(ctx, destino)

  const faixasDaSala = (): MediaStreamTrack[] => {
    const lista: MediaStreamTrack[] = []
    for (const pub of sala.localParticipant.audioTrackPublications.values()) {
      const t = pub.track?.mediaStreamTrack
      if (t && t.readyState === 'live') lista.push(t)
    }
    for (const p of sala.remoteParticipants.values()) {
      for (const pub of p.audioTrackPublications.values()) {
        const t = pub.track?.mediaStreamTrack
        if (t && t.readyState === 'live') lista.push(t)
      }
    }
    return lista
  }

  const sincronizar = () => {
    const agora = new Set<string>()
    for (const t of faixasDaSala()) {
      agora.add(t.id)
      if (fontes.has(t.id)) continue
      try {
        const f = ctx.createMediaStreamSource(new MediaStream([t]))
        f.connect(destino)
        fontes.set(t.id, f)
      } catch {
        /* faixa que acabou de morrer: a próxima sincronização ignora */
      }
    }
    for (const [id, f] of fontes) {
      if (agora.has(id)) continue
      f.disconnect()
      fontes.delete(id)
    }
  }

  const eventos = [
    RoomEvent.TrackSubscribed,
    RoomEvent.TrackUnsubscribed,
    RoomEvent.LocalTrackPublished,
    RoomEvent.LocalTrackUnpublished,
    RoomEvent.ParticipantDisconnected,
    RoomEvent.ActiveDeviceChanged,
  ] as const
  for (const ev of eventos) sala.on(ev, sincronizar)
  sincronizar()
  void ctx.resume().catch(() => undefined)

  return {
    faixa: destino.stream.getAudioTracks()[0],
    soltar: () => {
      for (const ev of eventos) sala.off(ev, sincronizar)
      silencio()
      for (const f of fontes.values()) f.disconnect()
      fontes.clear()
      for (const t of destino.stream.getTracks()) t.stop()
      void ctx.close().catch(() => undefined)
    },
  }
}

/** Um oscilador em volume zero ligado ao destino: o relógio do áudio nunca para. Devolve como desligar. */
export function criarSilencioVivo(ctx: AudioContext, destino: AudioNode): () => void {
  const osc = ctx.createOscillator()
  const zero = ctx.createGain()
  zero.gain.value = 0
  osc.connect(zero).connect(destino)
  osc.start()
  return () => {
    try {
      osc.stop()
    } catch {
      /* já parado */
    }
    osc.disconnect()
    zero.disconnect()
  }
}
