import { useEffect, useSyncExternalStore } from 'react'
import { RoomEvent, Track } from 'livekit-client'
import type { Participant, RemoteParticipant, Room } from 'livekit-client'
import { servicoGravacao } from './servico'
import type { SinalGravacao } from './servico'

/**
 * O ESTADO da gravação (SESSAO-64) — leve, vive no pedaço da tela da chamada.
 *
 *  1 · Quem está gravando cada chamada (para o selo "● Gravando · Fulano" de
 *      TODOS): chega por dois caminhos, o que vier primeiro —
 *        · o evento 'gravacao' do banco no canal PESSOAL (a fonte da verdade:
 *          só existe se a função conferiu e gravou o fato);
 *        · a mensagem da própria sala do LiveKit (tópico 'plt-gravacao') que o
 *          navegador de quem grava manda a quem ENTRA DEPOIS (o canal pessoal
 *          não repete o passado). Quem grava saiu da sala → o selo some.
 *  2 · O meu gravador (a fase, o cronômetro, o andamento do envio) — o
 *      gravador de verdade (pesado) só baixa ao tocar "Gravar" e escreve aqui.
 */
export interface GravacaoAtiva {
  gravacaoId: number
  por: string
  porNome: string
  video: boolean
}

export type FaseGravador = 'ocioso' | 'abrindo' | 'gravando' | 'terminando'

export interface EstadoGravador {
  fase: FaseGravador
  chamadaId: number | null
  gravacaoId: number | null
  destino: string | null
  /** Quando começou a gravar (relógio do aparelho). */
  inicio: number | null
  enviado: number
  gravado: number
  /** SESSAO-72: do clique em "Começar" até o gravador ligar (ms). */
  atrasoInicioMs?: number
  /** SESSAO-72: do clique até a sessão do Drive abrir (o que antes cortava o começo). */
  atrasoSessaoMs?: number
}

export const TOPICO_SALA = 'plt-gravacao'

// ---------------------------------------------------------------- quem grava
const ativas = new Map<number, GravacaoAtiva | null>()
const ouvintes = new Set<() => void>()
const avisar = () => {
  for (const o of ouvintes) o()
}
const assinar = (o: () => void) => {
  ouvintes.add(o)
  return () => ouvintes.delete(o)
}

export function gravacaoDaChamada(chamadaId: number): GravacaoAtiva | null {
  return ativas.get(chamadaId) ?? null
}

/** Devolve o que mudou (para o aviso de "começou"/"parou" sair uma vez só). */
export function definirAtiva(
  chamadaId: number,
  g: GravacaoAtiva | null,
): 'comecou' | 'parou' | null {
  const antes = ativas.get(chamadaId) ?? null
  if (antes?.gravacaoId === g?.gravacaoId) return null
  if (!g && antes === null) return null
  ativas.set(chamadaId, g)
  avisar()
  return g ? 'comecou' : 'parou'
}

export function useGravacaoDaChamada(chamadaId: number | null): GravacaoAtiva | null {
  return useSyncExternalStore(assinar, () =>
    chamadaId === null ? null : gravacaoDaChamada(chamadaId),
  )
}

// ---------------------------------------------------------------- o meu gravador
const INICIAL: EstadoGravador = {
  fase: 'ocioso',
  chamadaId: null,
  gravacaoId: null,
  destino: null,
  inicio: null,
  enviado: 0,
  gravado: 0,
}
let meu: EstadoGravador = INICIAL
export function estadoDoGravador() {
  return meu
}
export function atualizarGravador(p: Partial<EstadoGravador> | null) {
  meu = p === null ? INICIAL : { ...meu, ...p }
  avisar()
}
export function useMeuGravador(): EstadoGravador {
  return useSyncExternalStore(assinar, estadoDoGravador)
}

// ---------------------------------------------------------------- a mensagem da sala
export interface MensagemSala {
  acao: 'comecou' | 'parou'
  gravacao_id: number
  por: string
  por_nome: string
  video: boolean
}

const codificar = new TextEncoder()
const decodificar = new TextDecoder()

/** O navegador de quem grava avisa a sala (todos, ou só quem acabou de entrar). */
export function anunciarNaSala(sala: Room, m: MensagemSala, para?: string[]) {
  void sala.localParticipant
    .publishData(codificar.encode(JSON.stringify(m)), {
      reliable: true,
      topic: TOPICO_SALA,
      ...(para ? { destinationIdentities: para } : {}),
    })
    .catch(() => undefined)
}

export function lerMensagemSala(dados: Uint8Array): MensagemSala | null {
  try {
    const m = JSON.parse(decodificar.decode(dados)) as MensagemSala
    if ((m.acao !== 'comecou' && m.acao !== 'parou') || !Number.isSafeInteger(m.gravacao_id))
      return null
    return m
  } catch {
    return null
  }
}

/**
 * Liga os dois ouvidos (canal pessoal + sala) enquanto a tela da chamada está
 * aberta. `aoMudar` dá o aviso de começou/parou (uma vez por mudança).
 */
export function useOuvirGravacoes(
  sala: Room,
  chamadaId: number | null,
  eu: string,
  aoMudar: (mudou: 'comecou' | 'parou', g: GravacaoAtiva) => void,
) {
  useEffect(() => {
    if (chamadaId === null) return
    const aplicar = (acao: 'comecou' | 'parou', g: GravacaoAtiva) => {
      const atual = gravacaoDaChamada(chamadaId)
      // "parou" de uma gravação que não é a atual (atrasado) não apaga a nova
      if (acao === 'parou' && atual && atual.gravacaoId !== g.gravacaoId) return
      // SESSAO-72: o número provisório (o gravador liga no clique, antes da
      // sessão do Drive abrir) troca pelo de verdade SEM um segundo aviso
      if (acao === 'comecou' && atual && atual.por === g.por && (atual.gravacaoId < 0 || g.gravacaoId < 0)) {
        if (g.gravacaoId > 0) definirAtiva(chamadaId, g)
        return
      }
      const mudou = definirAtiva(chamadaId, acao === 'comecou' ? g : null)
      if (mudou) aoMudar(mudou, g)
    }
    const doBanco = (s: SinalGravacao) => {
      if (s.chamada_id !== chamadaId) return
      aplicar(s.acao, {
        gravacaoId: s.gravacao_id,
        por: s.por,
        porNome: s.por_nome,
        video: s.video,
      })
    }
    const pararOuvirBanco = servicoGravacao().ouvir(eu, doBanco)

    const daSala = (dados: Uint8Array, _p?: RemoteParticipant, _k?: unknown, topico?: string) => {
      if (topico !== TOPICO_SALA) return
      const m = lerMensagemSala(dados)
      if (!m) return
      aplicar(m.acao, {
        gravacaoId: m.gravacao_id,
        por: m.por,
        porNome: m.por_nome,
        video: m.video,
      })
    }
    // quem grava saiu da sala (fechou a aba, caiu): o selo some
    const saiu = (p: Participant) => {
      const atual = gravacaoDaChamada(chamadaId)
      if (atual && atual.por === p.identity && p.identity !== eu) aplicar('parou', atual)
    }
    sala.on(RoomEvent.DataReceived, daSala)
    sala.on(RoomEvent.ParticipantDisconnected, saiu)
    return () => {
      pararOuvirBanco()
      sala.off(RoomEvent.DataReceived, daSala)
      sala.off(RoomEvent.ParticipantDisconnected, saiu)
    }
  }, [sala, chamadaId, eu, aoMudar])
}

/** SESSAO-72: alguma câmera ligada na sala agora (a minha ou a de alguém)? — decide se "Gravar" grava vídeo. */
export function algumaCameraLigada(sala: Room): boolean {
  const pessoas: Participant[] = [sala.localParticipant, ...sala.remoteParticipants.values()]
  return pessoas.some((p) => {
    const pub = p.getTrackPublication(Track.Source.Camera)
    return Boolean(pub && !pub.isMuted && pub.track)
  })
}

/** Para os testes. */
export function zerarEstado() {
  ativas.clear()
  meu = INICIAL
  avisar()
}
