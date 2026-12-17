// ============================================================================
// PLATAFORMA DOMOBY · Edge Function `interleads` — SESSAO-77
//
// A porta da tela para a Interleads (o catálogo do disparo e Configurações →
// Interleads). Só liga as peças; a regra mora em nucleo.ts (testada no Vitest).
// A conferência de token do portão fica LIGADA (o padrão) e a pessoa é conferida
// de novo aqui, localmente, com as chaves públicas do projeto.
//
// Segredo (só por nome): INTERLEADS_API_TOKEN. Opcionais: INTERLEADS_URL,
// INTERLEADS_CONTA_ID, INTERLEADS_CAIXA_ID.
// ============================================================================
import { createClient } from 'npm:@supabase/supabase-js@2'
import { createRemoteJWKSet, jwtVerify } from 'npm:jose@6'
import { configDoAmbiente, criarInterleads } from '../_shared/interleads.ts'
import { CORS, tratarPedido } from './nucleo.ts'
import type { AmbienteInterleads } from './nucleo.ts'

const URL_SUPABASE = Deno.env.get('SUPABASE_URL')!
const servidor = createClient(URL_SUPABASE, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false, autoRefreshToken: false },
})
const chavesPublicas = createRemoteJWKSet(new URL(`${URL_SUPABASE}/auth/v1/.well-known/jwks.json`))

const ambiente: AmbienteInterleads = {
  conferirToken: async (token) => {
    let payload: Record<string, unknown>
    try {
      payload = (await jwtVerify(token, chavesPublicas, { issuer: `${URL_SUPABASE}/auth/v1` })).payload
    } catch (e) {
      // projeto ainda com a chave simétrica: confere pelo servidor de login (mais lento, mas certo)
      if ((e as { code?: string }).code !== 'ERR_JWKS_NO_MATCHING_KEY') return null
      const { data, error } = await servidor.auth.getClaims(token)
      if (error || !data) return null
      payload = data.claims as Record<string, unknown>
    }
    return payload.role === 'authenticated' && typeof payload.sub === 'string' ? payload.sub : null
  },
  banco: servidor,
  api: criarInterleads(configDoAmbiente((nome) => Deno.env.get(nome))),
  urlWebhook: `${URL_SUPABASE}/functions/v1/webhook-interleads`,
  registro: (linha) => console.error(linha),
}

Deno.serve(async (req) => {
  const corpo = req.method === 'POST' ? await req.text() : ''
  const r = await tratarPedido(req.method, req.headers.get('Authorization'), corpo, ambiente)
  return new Response(r.corpo === null ? null : JSON.stringify(r.corpo), {
    status: r.status,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  })
})
