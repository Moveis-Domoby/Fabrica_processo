// ============================================================================
// PLATAFORMA DE PRODUÇÃO DOMOBY · Edge Function `autenticacao`
//
// A porta só liga as peças: o cliente da Supabase com a chave de serviço, os
// segredos de ambiente e o servidor HTTP do Deno. TODO o comportamento (as
// ações, a trava, o login honesto da SESSAO-58) mora em `nucleo.ts` — sem Deno
// e com o banco injetado, para o Vitest provar as respostas com o banco
// recusando (src/autenticacao/loginHonesto.test.ts).
//
// Publicar os DOIS arquivos juntos (index.ts + nucleo.ts), com verify_jwt
// LIGADO como sempre (o navegador chama com a chave pública).
// ============================================================================
import { createClient } from 'npm:@supabase/supabase-js@2'
import { criarAtendimento } from './nucleo.ts'

const URL_SUPABASE = Deno.env.get('SUPABASE_URL')!
const CHAVE_SERVICO = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const CHAVE_ANON = Deno.env.get('SUPABASE_ANON_KEY')!

// SESSAO-58: toda chamada do cliente ao banco e ao servidor de login tem
// tempo-limite — "fora do tempo" vira 503 honesto, nunca uma espera sem fim.
const TEMPO_LIMITE_MS = 10_000
const comTempoLimite: typeof fetch = (url, opcoes) =>
  fetch(url, { ...opcoes, signal: opcoes?.signal ?? AbortSignal.timeout(TEMPO_LIMITE_MS) })

// Cliente com a chave de serviço: ignora RLS. Só existe DENTRO desta função.
const servidor = createClient(URL_SUPABASE, CHAVE_SERVICO, {
  auth: { persistSession: false, autoRefreshToken: false },
  global: { fetch: comTempoLimite },
})

Deno.serve(
  criarAtendimento({
    servidor,
    urlSupabase: URL_SUPABASE,
    chaveServico: CHAVE_SERVICO,
    chaveAnon: CHAVE_ANON,
    segredo: (nome) => Deno.env.get(nome),
    tempoLimiteMs: TEMPO_LIMITE_MS,
  }),
)
