// ============================================================================
// PLATAFORMA DE PRODUÇÃO DOMOBY · Edge Function `chat-chamada` — SESSAO-63
//
// Só liga as peças; a regra mora em nucleo.ts (testada no Vitest).
//
// Publicada com a conferência de token do portão DESLIGADA (config.toml):
// o aviso do LiveKit chega sem token da Supabase (vem assinado pelo LiveKit),
// e o token de quem chama é conferido AQUI, localmente, com as chaves
// públicas do projeto (JWKS em cache — Lei de Desempenho §… "sessão por token
// verificado localmente").
//
// Segredos (só por nome): LIVEKIT_URL, LIVEKIT_API_KEY, LIVEKIT_API_SECRET.
// ============================================================================
import { createClient } from 'npm:@supabase/supabase-js@2'
import { createRemoteJWKSet, jwtVerify } from 'npm:jose@6'
import { CORS, tratarPedido } from './nucleo.ts'
import type { AmbienteChamada } from './nucleo.ts'

const URL_SUPABASE = Deno.env.get('SUPABASE_URL')!
const CHAVE_SERVICO = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const LK_URL = Deno.env.get('LIVEKIT_URL') ?? ''
const LK_CHAVE = Deno.env.get('LIVEKIT_API_KEY') ?? ''
const LK_SEGREDO = Deno.env.get('LIVEKIT_API_SECRET') ?? ''

const servidor = createClient(URL_SUPABASE, CHAVE_SERVICO, {
  auth: { persistSession: false, autoRefreshToken: false },
})

// As chaves públicas do login ficam em cache no processo (o jose guarda e só
// busca de novo quando aparece uma chave que ele não conhece).
const chavesPublicas = createRemoteJWKSet(new URL(`${URL_SUPABASE}/auth/v1/.well-known/jwks.json`))

const ambiente: AmbienteChamada = {
  conferirToken: async (token) => {
    let payload: Record<string, unknown>
    try {
      payload = (await jwtVerify(token, chavesPublicas, { issuer: `${URL_SUPABASE}/auth/v1` })).payload
    } catch (e) {
      // Projeto ainda com a chave SIMÉTRICA (a JWKS não tem a chave do token):
      // o getClaims confere pelo servidor de login — mais lento, mas certo. A
      // troca para as chaves assimétricas é pré-requisito da Lei (§ sessão).
      if ((e as { code?: string }).code !== 'ERR_JWKS_NO_MATCHING_KEY') return null
      const { data, error } = await servidor.auth.getClaims(token)
      if (error || !data) return null
      payload = data.claims as Record<string, unknown>
    }
    return payload.role === 'authenticated' && typeof payload.sub === 'string' ? payload.sub : null
  },
  rpc: (nome, args) => servidor.rpc(nome, args),
  livekit: LK_URL && LK_CHAVE && LK_SEGREDO ? { url: LK_URL, chave: LK_CHAVE, segredo: LK_SEGREDO } : null,
  registro: (linha) => console.error(linha),
}

Deno.serve(async (req) => {
  const corpo = req.method === 'POST' ? await req.text() : ''
  const r = await tratarPedido(req.method, req.url, req.headers, corpo, ambiente)
  return new Response(r.corpo === null ? null : JSON.stringify(r.corpo), {
    status: r.status,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  })
})
