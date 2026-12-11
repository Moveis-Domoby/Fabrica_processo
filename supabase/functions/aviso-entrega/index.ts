// ============================================================================
// PLATAFORMA DOMOBY · Edge Function `aviso-entrega` — SESSAO-80
//
// A mensagem da véspera. Só liga as peças; a regra mora em nucleo.ts e em
// _shared/aviso-entrega.ts (testadas no Vitest). Publicada com a conferência de
// token DESLIGADA (config.toml): quem chama de hora em hora é o banco (pg_net),
// com o X-Segredo da configuração; a tela manda o token do admin, conferido aqui
// localmente com as chaves públicas do projeto.
//
// Segredo (só por nome): INTERLEADS_API_TOKEN (o mesmo do disparo).
// ============================================================================
import { createClient } from 'npm:@supabase/supabase-js@2'
import { createRemoteJWKSet, jwtVerify } from 'npm:jose@6'
import { configDoAmbiente, criarInterleads } from '../_shared/interleads.ts'
import { CORS, tratarAviso } from './nucleo.ts'
import type { AmbienteAvisoEntrega } from './nucleo.ts'

const URL_SUPABASE = Deno.env.get('SUPABASE_URL')!
const servidor = createClient(URL_SUPABASE, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false, autoRefreshToken: false },
})
const chavesPublicas = createRemoteJWKSet(new URL(`${URL_SUPABASE}/auth/v1/.well-known/jwks.json`))

const ambiente: AmbienteAvisoEntrega = {
  banco: servidor,
  api: criarInterleads(configDoAmbiente((nome) => Deno.env.get(nome))),
  conferirToken: async (token) => {
    let payload: Record<string, unknown>
    try {
      payload = (await jwtVerify(token, chavesPublicas, { issuer: `${URL_SUPABASE}/auth/v1` })).payload
    } catch (e) {
      // projeto ainda com a chave simétrica: confere pelo servidor de login
      if ((e as { code?: string }).code !== 'ERR_JWKS_NO_MATCHING_KEY') return null
      const { data, error } = await servidor.auth.getClaims(token)
      if (error || !data) return null
      payload = data.claims as Record<string, unknown>
    }
    return payload.role === 'authenticated' && typeof payload.sub === 'string' ? payload.sub : null
  },
  lerSegredo: async () => {
    const { data, error } = await servidor.from('plt_avisos_entrega_config').select('segredo').eq('id', 1).maybeSingle()
    if (error) throw new Error(error.message)
    return data?.segredo ?? null
  },
  registro: (linha) => console.error(linha),
}

Deno.serve(async (req) => {
  const corpo = req.method === 'POST' ? await req.text() : ''
  const r = await tratarAviso(
    req.method,
    { segredo: req.headers.get('X-Segredo'), autorizacao: req.headers.get('Authorization') },
    corpo,
    ambiente,
  )
  return new Response(r.corpo === null ? null : JSON.stringify(r.corpo), {
    status: r.status,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  })
})
