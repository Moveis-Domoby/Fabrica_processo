// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { MSG_SEM_LIVEKIT, MSG_SEM_LOGIN, tratarPedido } from '../../../supabase/functions/chat-chamada/nucleo.ts'
import type { AmbienteChamada } from '../../../supabase/functions/chat-chamada/nucleo.ts'
import {
  assinarAviso,
  assinarCredencial,
  conferirAviso,
  lerCorpoJwt,
} from '../../../supabase/functions/chat-chamada/livekit.ts'

/**
 * SESSAO-63 — a função do servidor `chat-chamada`, sem Deno: o token conferido
 * (simulado), o banco (simulado) e os segredos do LiveKit SIMULADOS (valores
 * de teste, não de nenhuma conta).
 */
const LK = { url: 'ws://127.0.0.1:7880', chave: 'chave-de-teste', segredo: 'segredo-de-teste-com-32-caracteres!!' }
const EU = '11111111-2222-3333-4444-555555555555'
const AGORA = Date.parse('2026-12-01T05:00:00Z')

interface Chamado {
  nome: string
  args: Record<string, unknown>
}

function ambiente(troca: Partial<AmbienteChamada> = {}, respostas: Record<string, unknown> = {}) {
  const chamados: Chamado[] = []
  const amb: AmbienteChamada = {
    conferirToken: async (t) => (t === 'token-bom' ? EU : null),
    rpc: async (nome, args) => {
      chamados.push({ nome, args })
      const r = respostas[nome]
      if (r && typeof r === 'object' && 'erro' in (r as object)) return { data: null, error: (r as { erro: never }).erro }
      return {
        data: r ?? { chamada_id: 7, sala: 'plt-chamada-7', eu_id: EU, eu_nome: 'Ana', video: true, situacao: 'tocando' },
        error: null,
      }
    },
    livekit: LK,
    agoraMs: () => AGORA,
    ...troca,
  }
  return { amb, chamados }
}

const comToken = (t = 'token-bom') => new Headers({ Authorization: `Bearer ${t}` })
const pedir = (amb: AmbienteChamada, corpo: unknown, cab = comToken(), url = 'http://x/chat-chamada') =>
  tratarPedido('POST', url, cab, JSON.stringify(corpo), amb)

describe('chat-chamada · a pessoa e a participação', () => {
  it('sem token ou com token inválido: 401 com mensagem humana, e o banco nem é chamado', async () => {
    const { amb, chamados } = ambiente()
    for (const cab of [new Headers(), comToken('token-ruim')]) {
      const r = await pedir(amb, { acao: 'iniciar', conversa_id: 3, video: true }, cab)
      expect(r.status).toBe(401)
      expect(r.corpo).toEqual({ erro: MSG_SEM_LOGIN })
    }
    expect(chamados).toHaveLength(0)
  })

  it('token que estoura na conferência (chave desconhecida) também é 401', async () => {
    const { amb } = ambiente({ conferirToken: async () => Promise.reject(new Error('jwks')) })
    expect((await pedir(amb, { acao: 'entrar', chamada_id: 1 })).status).toBe(401)
  })

  it('iniciar: UMA ida ao banco com o sub do token, e a credencial na mesma resposta', async () => {
    const { amb, chamados } = ambiente()
    const r = await pedir(amb, { acao: 'iniciar', conversa_id: 3, video: true, aparelho: 'aba-1' })
    expect(r.status).toBe(200)
    expect(chamados).toEqual([
      { nome: 'plt_fn_chat_chamada_iniciar', args: { p_auth: EU, p_conversa_id: 3, p_video: true, p_aparelho: 'aba-1' } },
    ])
    const corpo = r.corpo as { credencial: string; servidor: string; chamada: { sala: string } }
    expect(corpo.servidor).toBe(LK.url)
    const c = lerCorpoJwt(corpo.credencial)
    expect(c).toMatchObject({ iss: LK.chave, sub: EU, name: 'Ana' })
    expect(c.video).toMatchObject({ room: 'plt-chamada-7', roomJoin: true, canPublish: true, canSubscribe: true })
  })

  it('a credencial é curta (10 min) e sem poder de administrar a sala', async () => {
    const { amb } = ambiente()
    const r = await pedir(amb, { acao: 'entrar', chamada_id: 7 })
    const c = lerCorpoJwt((r.corpo as { credencial: string }).credencial) as {
      exp: number
      nbf: number
      video: Record<string, unknown>
    }
    expect(c.exp - Math.floor(AGORA / 1000)).toBe(600)
    for (const poder of ['roomAdmin', 'roomCreate', 'roomList', 'roomRecord', 'ingressAdmin', 'hidden']) {
      expect(c.video[poder]).toBeUndefined()
    }
  })

  it('a assinatura da credencial confere com o segredo (e não com outro)', async () => {
    const token = await assinarCredencial({ ...LK, sala: 'plt-chamada-1', identidade: EU, nome: 'Ana', agoraMs: AGORA })
    const [cab, corpo, ass] = token.split('.')
    const chave = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(LK.segredo),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify'],
    )
    const bytes = Uint8Array.from(atob(ass.replace(/-/g, '+').replace(/_/g, '/') + '=='.slice(0, (4 - (ass.length % 4)) % 4)), (x) =>
      x.charCodeAt(0),
    )
    expect(await crypto.subtle.verify('HMAC', chave, bytes, new TextEncoder().encode(`${cab}.${corpo}`))).toBe(true)
  })

  it('de fora da conversa: o banco recusa e a função devolve 403 com a frase do banco — SEM credencial', async () => {
    const { amb } = ambiente({}, {
      plt_fn_chat_chamada_entrar: { erro: { code: '42501', message: 'Você não participa desta conversa.' } },
    })
    const r = await pedir(amb, { acao: 'entrar', chamada_id: 9 })
    expect(r.status).toBe(403)
    expect(r.corpo).toEqual({ erro: 'Você não participa desta conversa.' })
    expect(JSON.stringify(r.corpo)).not.toContain('credencial')
  })

  it('regra de negócio (chamada terminada, cheia): 409 com a frase do banco', async () => {
    const { amb } = ambiente({}, {
      plt_fn_chat_chamada_entrar: { erro: { code: '23514', message: 'Esta chamada já terminou.' } },
    })
    expect(await pedir(amb, { acao: 'entrar', chamada_id: 9 })).toEqual({ status: 409, corpo: { erro: 'Esta chamada já terminou.' } })
  })

  it('erro inesperado do banco: 500 genérico (nada do erro técnico vaza)', async () => {
    const { amb } = ambiente({}, { plt_fn_chat_chamada_recusar: { erro: { code: 'XX000', message: 'segredo interno' } } })
    const r = await pedir(amb, { acao: 'recusar', chamada_id: 9 })
    expect(r.status).toBe(500)
    expect(JSON.stringify(r.corpo)).not.toContain('segredo interno')
  })

  it('sem os segredos do LiveKit: nem toca (503 humano, banco não chamado)', async () => {
    const { amb, chamados } = ambiente({ livekit: null })
    const r = await pedir(amb, { acao: 'iniciar', conversa_id: 3, video: false })
    expect(r).toEqual({ status: 503, corpo: { erro: MSG_SEM_LIVEKIT } })
    expect(chamados).toHaveLength(0)
  })

  it('recusar e encerrar passam o motivo e não emitem credencial', async () => {
    const { amb, chamados } = ambiente({}, { plt_fn_chat_chamada_encerrar: { chamada_id: 9, situacao: 'perdida' } })
    const r = await pedir(amb, { acao: 'encerrar', chamada_id: 9, motivo: 'sem_resposta' })
    expect(r).toEqual({ status: 200, corpo: { chamada: { chamada_id: 9, situacao: 'perdida' } } })
    expect(chamados[0]).toEqual({
      nome: 'plt_fn_chat_chamada_encerrar',
      args: { p_auth: EU, p_chamada_id: 9, p_motivo: 'sem_resposta' },
    })
  })

  it('pedido torto: 400 (ação desconhecida, id inválido, corpo ilegível); GET: 405', async () => {
    const { amb } = ambiente()
    expect((await pedir(amb, { acao: 'apagar' })).status).toBe(400)
    expect((await pedir(amb, { acao: 'entrar', chamada_id: '1; drop' })).status).toBe(400)
    expect((await pedir(amb, { acao: 'iniciar', conversa_id: 3 })).status).toBe(400)
    expect((await tratarPedido('POST', 'http://x/', comToken(), '{', amb)).status).toBe(400)
    expect((await tratarPedido('GET', 'http://x/', comToken(), '', amb)).status).toBe(405)
    expect((await tratarPedido('OPTIONS', 'http://x/', new Headers(), '', amb)).status).toBe(204)
  })
})

describe('chat-chamada · o aviso do LiveKit (webhook) com a assinatura conferida', () => {
  const URL_AVISO = 'http://x/chat-chamada?aviso=livekit'
  const corpoAviso = (evento: string, extra: Record<string, unknown> = {}) =>
    JSON.stringify({ event: evento, room: { name: 'plt-chamada-7' }, ...extra })

  it('assinado certo: vai ao banco com a sala, o evento e a pessoa', async () => {
    const { amb, chamados } = ambiente({}, { plt_fn_chat_chamada_aviso: 'encerrada' })
    const corpo = corpoAviso('participant_left', { participant: { identity: EU } })
    const cab = new Headers({ Authorization: await assinarAviso(corpo, LK.chave, LK.segredo, AGORA) })
    const r = await tratarPedido('POST', URL_AVISO, cab, corpo, amb)
    expect(r).toEqual({ status: 200, corpo: { ok: true, situacao: 'encerrada' } })
    expect(chamados).toEqual([
      { nome: 'plt_fn_chat_chamada_aviso', args: { p_sala: 'plt-chamada-7', p_evento: 'participant_left', p_identidade: EU } },
    ])
  })

  it('a conexão que caiu (aborted) conta como saída', async () => {
    const { amb, chamados } = ambiente()
    const corpo = corpoAviso('participant_connection_aborted', { participant: { identity: EU } })
    const cab = new Headers({ Authorization: await assinarAviso(corpo, LK.chave, LK.segredo, AGORA) })
    await tratarPedido('POST', URL_AVISO, cab, corpo, amb)
    expect(chamados[0].args.p_evento).toBe('participant_left')
  })

  it('sem assinatura, com outro segredo, corpo trocado ou vencida: 401 e o banco não é chamado', async () => {
    const { amb, chamados } = ambiente()
    const corpo = corpoAviso('room_finished')
    const casos = [
      new Headers(),
      new Headers({ Authorization: await assinarAviso(corpo, LK.chave, 'outro-segredo', AGORA) }),
      new Headers({ Authorization: await assinarAviso(corpo, 'outra-chave', LK.segredo, AGORA) }),
      new Headers({ Authorization: await assinarAviso(corpoAviso('participant_joined'), LK.chave, LK.segredo, AGORA) }),
      new Headers({ Authorization: await assinarAviso(corpo, LK.chave, LK.segredo, AGORA - 3_600_000) }),
    ]
    for (const cab of casos) {
      expect((await tratarPedido('POST', URL_AVISO, cab, corpo, amb)).status).toBe(401)
    }
    expect(chamados).toHaveLength(0)
  })

  it('evento que não interessa (ex.: faixa publicada): 200 sem ir ao banco', async () => {
    const { amb, chamados } = ambiente()
    const corpo = corpoAviso('track_published')
    const cab = new Headers({ Authorization: await assinarAviso(corpo, LK.chave, LK.segredo, AGORA) })
    expect((await tratarPedido('POST', URL_AVISO, cab, corpo, amb)).status).toBe(200)
    expect(chamados).toHaveLength(0)
  })

  it('conferirAviso: algoritmo diferente de HS256 é recusado', async () => {
    const corpo = corpoAviso('room_finished')
    const t = await assinarAviso(corpo, LK.chave, LK.segredo, AGORA)
    const [, resto, ass] = t.split('.')
    const cab = btoa(JSON.stringify({ alg: 'none', typ: 'JWT' })).replace(/=+$/, '')
    const r = await conferirAviso(`${cab}.${resto}.${ass}`, corpo, LK.chave, LK.segredo, AGORA)
    expect(r.ok).toBe(false)
  })
})
