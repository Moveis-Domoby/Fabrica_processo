// ============================================================================
// PLATAFORMA DE PRODUÇÃO DOMOBY · Edge Function `chat-push` — SESSAO-66
//
// Só liga as peças; a regra mora em nucleo.ts e a cifra em webpush.ts
// (testadas no Vitest com um serviço de push simulado).
//
// Publicada com a conferência de token do portão DESLIGADA (config.toml): quem
// chama é o banco (pg_net), com o cabeçalho X-Segredo que a função confere NO
// BANCO (plt_chat_push_config). O GET só devolve a chave PÚBLICA do VAPID.
//
// Segredos (só por nome): VAPID_PUBLICA, VAPID_PRIVADA, VAPID_CONTATO.
// SESSAO-68: POST {acao:'conferir'} com o login de um administrador liga a
// chave "Avisos com o sistema fechado" (o login é conferido aqui, localmente).
// ============================================================================
import { createClient } from 'npm:@supabase/supabase-js@2'
import { createRemoteJWKSet, jwtVerify } from 'npm:jose@6'
import { CORS, tratarPedido } from './nucleo.ts'
import type { AmbientePush } from './nucleo.ts'

const URL_SUPABASE = Deno.env.get('SUPABASE_URL')!
const CHAVE_SERVICO = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const PUBLICA = Deno.env.get('VAPID_PUBLICA') ?? ''
const PRIVADA = Deno.env.get('VAPID_PRIVADA') ?? ''
const CONTATO = Deno.env.get('VAPID_CONTATO') ?? ''

const servidor = createClient(URL_SUPABASE, CHAVE_SERVICO, {
  auth: { persistSession: false, autoRefreshToken: false },
})

// as chaves públicas do login (o jose guarda em cache no processo)
const chavesPublicas = createRemoteJWKSet(new URL(`${URL_SUPABASE}/auth/v1/.well-known/jwks.json`))

const ambiente: AmbientePush = {
  conferirToken: async (token) => {
    let payload: Record<string, unknown>
    try {
      payload = (await jwtVerify(token, chavesPublicas, { issuer: `${URL_SUPABASE}/auth/v1` })).payload
    } catch (e) {
      // projeto ainda com a chave simétrica: confere pelo servidor de login (o mesmo da chat-chamada)
      if ((e as { code?: string }).code !== 'ERR_JWKS_NO_MATCHING_KEY') return null
      const { data, error } = await servidor.auth.getClaims(token)
      if (error || !data) return null
      payload = data.claims as Record<string, unknown>
    }
    return payload.role === 'authenticated' && typeof payload.sub === 'string' ? payload.sub : null
  },
  vapid: PUBLICA && PRIVADA && CONTATO ? { publica: PUBLICA, privada: PRIVADA, contato: CONTATO } : null,
  rpc: (nome, args) => servidor.rpc(nome, args),
  enviar: async (url, init) => {
    const r = await fetch(url, { ...init, signal: AbortSignal.timeout(8000) })
    await r.body?.cancel()
    return { status: r.status }
  },
  urlFoto: (caminho) => (caminho ? `${URL_SUPABASE}/storage/v1/object/public/plt-imagens/${caminho}` : null),
  registro: (linha) => console.error(linha),
}

Deno.serve(async (req) => {
  const corpo = req.method === 'POST' ? await req.text() : ''
  const r = await tratarPedido(req.method, req.headers, corpo, ambiente)
  return new Response(r.corpo === null ? null : JSON.stringify(r.corpo), {
    status: r.status,
    // revisão r1: só a chave pública (GET com 200) vai para o cache — o 503
    // "ainda não ligado" e os POST nunca
    headers: {
      ...CORS,
      'Content-Type': 'application/json',
      'Cache-Control': req.method === 'GET' && r.status === 200 ? 'public, max-age=3600' : 'no-store',
    },
  })
})
