// ============================================================================
// PLATAFORMA DOMOBY · Edge Function `webhook-interleads` — SESSAO-77
//
// Só liga as peças; a regra mora em nucleo.ts (testada no Vitest). Publicada com
// a conferência de token DESLIGADA (config.toml): quem chama é a Interleads, sem
// token da Supabase. A porta é o segredo do endereço (`?k=`), gerado em
// Configurações → Interleads e guardado em plt_interleads_config.
//
// Segredo (só por nome): INTERLEADS_API_TOKEN (para passar a conversa adiante).
// ============================================================================
import { createClient } from 'npm:@supabase/supabase-js@2'
import { configDoAmbiente, criarInterleads } from '../_shared/interleads.ts'
import { criarWebhook } from './nucleo.ts'

// do ambiente da Supabase: segue trabalhando depois de responder
declare const EdgeRuntime: { waitUntil: (p: Promise<unknown>) => void } | undefined

const banco = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false, autoRefreshToken: false },
})

const tratar = criarWebhook({
  banco,
  api: criarInterleads(configDoAmbiente((nome) => Deno.env.get(nome))),
  lerSegredo: async () => {
    const { data, error } = await banco.from('plt_interleads_config').select('segredo_webhook').eq('id', 1).maybeSingle()
    if (error) throw new Error(error.message)
    return data?.segredo_webhook ?? null
  },
  registro: (linha) => console.error(linha),
  // SESSAO-80: a resposta à mensagem da véspera
  avisoEntrega: true,
})

Deno.serve(async (req) => {
  const r = await tratar(req.method, req.url, req.method === 'POST' ? await req.text() : '')
  if (r.depois) {
    const tarefa = r.depois().catch((e) => console.error('webhook-interleads: atendimento', e?.message))
    if (typeof EdgeRuntime !== 'undefined') EdgeRuntime.waitUntil(tarefa)
    else await tarefa
  }
  return new Response(JSON.stringify(r.corpo), { status: r.status, headers: { 'Content-Type': 'application/json' } })
})
