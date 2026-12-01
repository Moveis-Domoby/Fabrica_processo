// ============================================================================
// PLATAFORMA DE PRODUÇÃO DOMOBY · Edge Function `chat-gravacao` — SESSAO-64
//
// Só liga as peças; a regra mora em nucleo.ts (testada no Vitest).
//
// Publicada com a conferência de token do portão DESLIGADA (config.toml), como
// a `chat-chamada`: o token de quem grava é conferido AQUI, localmente, com as
// chaves públicas do projeto (JWKS em cache — Lei de Desempenho: "sessão por
// token verificado localmente"). Sem token válido, nada passa (401).
//
// Segredos (só por nome): N8N_GRAVACAO_URL, N8N_GRAVACAO_SEGREDO.
// Chave do plano de envio: GRAVACAO_ENVIO = 'direto' (padrão: o navegador
// manda as partes direto ao Google) ou 'n8n' (plano B: as partes passam pela
// função e pelo n8n). Trocar a chave não exige publicar de novo.
// ============================================================================
import { createClient } from 'npm:@supabase/supabase-js@2'
import { createRemoteJWKSet, jwtVerify } from 'npm:jose@6'
import { CORS, tratarPedido } from './nucleo.ts'
import type { AmbienteGravacao } from './nucleo.ts'

const URL_SUPABASE = Deno.env.get('SUPABASE_URL')!
const CHAVE_SERVICO = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const N8N_URL = Deno.env.get('N8N_GRAVACAO_URL') ?? ''
const N8N_SEGREDO = Deno.env.get('N8N_GRAVACAO_SEGREDO') ?? ''
const MODO = Deno.env.get('GRAVACAO_ENVIO') === 'n8n' ? 'n8n' : 'direto'

const servidor = createClient(URL_SUPABASE, CHAVE_SERVICO, {
  auth: { persistSession: false, autoRefreshToken: false },
})

const chavesPublicas = createRemoteJWKSet(new URL(`${URL_SUPABASE}/auth/v1/.well-known/jwks.json`))

const ambiente: AmbienteGravacao = {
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
  rpc: (nome, args) => servidor.rpc(nome, args),
  n8n: N8N_URL && N8N_SEGREDO ? { url: N8N_URL, segredo: N8N_SEGREDO } : null,
  modo: MODO,
  registro: (linha) => console.error(linha),
}

Deno.serve(async (req) => {
  const corpo = req.method === 'POST' ? await req.arrayBuffer() : new ArrayBuffer(0)
  const r = await tratarPedido(req.method, req.url, req.headers, corpo, ambiente)
  return new Response(r.corpo === null ? null : JSON.stringify(r.corpo), {
    status: r.status,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  })
})
