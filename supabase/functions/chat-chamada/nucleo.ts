// ============================================================================
// PLATAFORMA DE PRODUÇÃO DOMOBY · Edge Function `chat-chamada` — o núcleo
// (SESSAO-63)
//
// As peças vêm INJETADAS (o index.ts só liga): o Vitest prova tudo sem Deno
// (src/chat/chamadas/funcaoServidor.test.ts).
//
//   POST { acao: 'iniciar', conversa_id, video, aparelho? }
//        → { chamada, credencial, servidor }   (uma resposta só)
//   POST { acao: 'entrar', chamada_id, aparelho? }      → idem
//   POST { acao: 'recusar', chamada_id }                → { chamada }
//   POST { acao: 'encerrar', chamada_id, motivo }       → { chamada }
//        motivo: 'sair' | 'cancelar' | 'sem_resposta'
//   POST ?aviso=livekit  (o webhook do LiveKit, assinado) → { ok }
//   POST { acao: 'conferir' }  (SESSAO-68 — o administrador liga a chave
//        "Chamadas" em Configurações → Chat): confere que a conta do LiveKit
//        existe e responde e, só então, liga a chave no banco → { recursos }
//
// A pessoa é conferida pelo token, LOCALMENTE (chaves assimétricas, JWKS em
// cache — sem perguntar ao servidor de login "quem sou eu"). A participação
// na conversa é conferida no banco, na mesma ida que grava (as portas
// plt_fn_chat_chamada_*, só da chave de serviço). Segredos só por nome:
// LIVEKIT_URL, LIVEKIT_API_KEY, LIVEKIT_API_SECRET.
// ============================================================================
import { assinarCredencial, assinarTokenConferir, conferirAviso, enderecoDaApi } from './livekit.ts'

export interface ConfigLiveKit {
  url: string
  chave: string
  segredo: string
}

export interface ErroBanco {
  code?: string
  message?: string
}

export interface AmbienteChamada {
  /** Confere o token do login localmente; devolve o `sub` ou null. */
  conferirToken: (token: string) => Promise<string | null>
  /** Uma porta do banco pela chave de serviço. */
  rpc: (nome: string, args: Record<string, unknown>) => PromiseLike<{ data: unknown; error: ErroBanco | null }>
  /** null = os segredos do LiveKit ainda não foram postos. */
  livekit: ConfigLiveKit | null
  agoraMs?: () => number
  registro?: (linha: string) => void
  /** SESSAO-68: o fetch (injetável no teste) para conferir a conta do LiveKit. */
  buscar?: (url: string, init: RequestInit) => Promise<Response>
}

export const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

export interface Resposta {
  status: number
  corpo: unknown
}

const erro = (status: number, mensagem: string): Resposta => ({ status, corpo: { erro: mensagem } })

export const MSG_SEM_LIVEKIT = 'As chamadas ainda não foram ligadas. Fale com o administrador.'
export const MSG_SEM_LOGIN = 'Entre de novo na plataforma para usar as chamadas.'
export const MSG_FALHA = 'Não deu para completar a chamada agora. Tente de novo em instantes.'
// SESSAO-68: a chave "Chamadas" de Configurações → Chat
export const MSG_SEM_CONTA = 'A conta das chamadas ainda não foi criada. Crie a conta e ponha as chaves na Supabase antes de ligar.'
export const MSG_CONTA_RECUSOU = 'A conta das chamadas recusou as chaves. Confira as chaves postas na Supabase.'
export const MSG_SEM_RESPOSTA = 'O serviço de chamadas não respondeu. Tente de novo em instantes.'
export const TEMPO_CONFERIR_MS = 5000

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const idValido = (v: unknown): v is number => typeof v === 'number' && Number.isSafeInteger(v) && v > 0

/** O erro do banco vira mensagem humana (as portas já escrevem em português). */
function erroDoBanco(e: ErroBanco, amb: AmbienteChamada): Resposta {
  if (e.code === '42501') return erro(403, e.message ?? 'Você não participa desta conversa.')
  if (e.code === '23514') return erro(409, e.message ?? 'Não deu para fazer isso nesta chamada.')
  amb.registro?.(`chat-chamada: falha no banco ${e.code ?? ''}`)
  return erro(500, MSG_FALHA)
}

interface LinhaChamada {
  chamada_id: number
  sala: string
  eu_id: string
  eu_nome: string
}

export async function tratarPedido(
  metodo: string,
  url: string,
  cabecalhos: Headers,
  corpoTexto: string,
  amb: AmbienteChamada,
): Promise<Resposta> {
  if (metodo === 'OPTIONS') return { status: 204, corpo: null }
  if (metodo !== 'POST') return erro(405, 'Use POST.')

  // ---- o aviso do LiveKit (webhook): assinatura conferida antes de tudo
  if (new URL(url).searchParams.get('aviso') === 'livekit') {
    if (!amb.livekit) return erro(503, MSG_SEM_LIVEKIT)
    const conferido = await conferirAviso(
      cabecalhos.get('Authorization'),
      corpoTexto,
      amb.livekit.chave,
      amb.livekit.segredo,
      amb.agoraMs?.() ?? Date.now(),
    )
    if (!conferido.ok) {
      amb.registro?.(`chat-chamada: aviso recusado (${conferido.motivo})`)
      return erro(401, 'Aviso sem assinatura válida.')
    }
    const { evento, sala, identidade } = conferido.aviso
    const evMap: Record<string, string> = {
      room_finished: 'room_finished',
      participant_left: 'participant_left',
      participant_connection_aborted: 'participant_left',
      participant_joined: 'participant_joined',
    }
    if (!evMap[evento] || !sala) return { status: 200, corpo: { ok: true, ignorado: true } }
    const { data, error } = await amb.rpc('plt_fn_chat_chamada_aviso', {
      p_sala: sala,
      p_evento: evMap[evento],
      p_identidade: identidade,
    })
    if (error) return erroDoBanco(error, amb)
    return { status: 200, corpo: { ok: true, situacao: data } }
  }

  // ---- a pessoa: token conferido localmente
  const token = (cabecalhos.get('Authorization') ?? '').replace(/^Bearer\s+/i, '').trim()
  const sub = token ? await amb.conferirToken(token).catch(() => null) : null
  if (!sub || !UUID.test(sub)) return erro(401, MSG_SEM_LOGIN)

  let corpo: Record<string, unknown>
  try {
    corpo = JSON.parse(corpoTexto || '{}')
  } catch {
    return erro(400, 'Pedido ilegível.')
  }
  const acao = corpo.acao
  const aparelho = typeof corpo.aparelho === 'string' ? corpo.aparelho.slice(0, 40) : null

  if (acao === 'iniciar' || acao === 'entrar') {
    // sem os segredos, nem toca: ninguém fica esperando uma chamada que não conecta
    if (!amb.livekit) return erro(503, MSG_SEM_LIVEKIT)
    let res: { data: unknown; error: ErroBanco | null }
    if (acao === 'iniciar') {
      if (!idValido(corpo.conversa_id) || typeof corpo.video !== 'boolean') return erro(400, 'Pedido incompleto.')
      res = await amb.rpc('plt_fn_chat_chamada_iniciar', {
        p_auth: sub,
        p_conversa_id: corpo.conversa_id,
        p_video: corpo.video,
        p_aparelho: aparelho,
      })
    } else {
      if (!idValido(corpo.chamada_id)) return erro(400, 'Pedido incompleto.')
      res = await amb.rpc('plt_fn_chat_chamada_entrar', {
        p_auth: sub,
        p_chamada_id: corpo.chamada_id,
        p_aparelho: aparelho,
      })
    }
    if (res.error) return erroDoBanco(res.error, amb)
    const chamada = res.data as LinhaChamada
    const credencial = await assinarCredencial({
      chave: amb.livekit.chave,
      segredo: amb.livekit.segredo,
      sala: chamada.sala,
      identidade: chamada.eu_id,
      nome: chamada.eu_nome,
      agoraMs: amb.agoraMs?.(),
    })
    return { status: 200, corpo: { chamada, credencial, servidor: amb.livekit.url } }
  }

  if (acao === 'conferir') {
    if (!amb.livekit) return erro(503, MSG_SEM_CONTA)
    const resposta = await conferirContaLiveKit(amb.livekit, amb)
    if (resposta) return resposta
    const res = await amb.rpc('plt_fn_chat_recurso_ligar', { p_auth: sub, p_recurso: 'chamadas' })
    if (res.error) {
      if (res.error.code === '42501') return erro(403, 'Só o administrador liga as chaves do chat.')
      return erroDoBanco(res.error, amb)
    }
    return { status: 200, corpo: { recursos: res.data } }
  }

  if (acao === 'recusar' || acao === 'encerrar') {
    if (!idValido(corpo.chamada_id)) return erro(400, 'Pedido incompleto.')
    const res =
      acao === 'recusar'
        ? await amb.rpc('plt_fn_chat_chamada_recusar', { p_auth: sub, p_chamada_id: corpo.chamada_id })
        : await amb.rpc('plt_fn_chat_chamada_encerrar', {
            p_auth: sub,
            p_chamada_id: corpo.chamada_id,
            p_motivo: corpo.motivo,
          })
    if (res.error) return erroDoBanco(res.error, amb)
    return { status: 200, corpo: { chamada: res.data } }
  }

  return erro(400, 'Ação desconhecida.')
}

/**
 * SESSAO-68: a conta do LiveKit existe e responde? Uma chamada leve de
 * administração (listar salas, pela API Twirp) com tempo limite. Devolve a
 * resposta de erro (mensagem humana) ou null quando está tudo certo.
 */
async function conferirContaLiveKit(lk: ConfigLiveKit, amb: AmbienteChamada): Promise<Resposta | null> {
  const buscar = amb.buscar ?? ((url: string, init: RequestInit) => fetch(url, init))
  let r: Response
  try {
    const token = await assinarTokenConferir(lk.chave, lk.segredo, amb.agoraMs?.() ?? Date.now())
    r = await buscar(`${enderecoDaApi(lk.url)}/twirp/livekit.RoomService/ListRooms`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: '{}',
      signal: AbortSignal.timeout(TEMPO_CONFERIR_MS),
    })
  } catch {
    amb.registro?.('chat-chamada: o LiveKit não respondeu na conferência')
    return erro(503, MSG_SEM_RESPOSTA)
  }
  if (r.status === 401 || r.status === 403) return erro(409, MSG_CONTA_RECUSOU)
  if (!r.ok) {
    amb.registro?.(`chat-chamada: o LiveKit respondeu ${r.status} na conferência`)
    return erro(503, MSG_SEM_RESPOSTA)
  }
  return null
}
