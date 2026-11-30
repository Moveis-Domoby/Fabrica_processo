// ============================================================================
// PLATAFORMA DE PRODUÇÃO DOMOBY · Edge Function `saude` — SESSAO-58
//
// O termômetro do sistema: 200 com tudo bem, 503 apontando a parte que falhou
// (dados pela chave de serviço, servidor de login, relógio do banco). Chamado
// de FORA pelo vigia do n8n a cada 5 min — e qualquer pessoa pode abrir o
// endereço no navegador para ver ("Quando ninguém consegue entrar", passo 1).
//
// ⚠️ Publicar com verify_jwt DESLIGADO (supabase/config.toml): o vigia chama
// sem chave nenhuma. A resposta não tem dado de ninguém nem chave.
// Publicar os DOIS arquivos juntos (index.ts + termometro.ts).
// Precisa da atualização do banco 20261130100000_plt_saude_hora (a hora do
// banco) — sem ela, a parte "relogio" responde falhou (PGRST202).
// ============================================================================
import { createClient } from 'npm:@supabase/supabase-js@2'
import { medirSaude } from './termometro.ts'

const URL_SUPABASE = Deno.env.get('SUPABASE_URL')!
const CHAVE_SERVICO = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const CHAVE_ANON = Deno.env.get('SUPABASE_ANON_KEY')!

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
}

// O MESMO jeito de ler que as outras funções usam (cliente com a chave de
// serviço) — foi exatamente esse caminho que quebrou em 29/11.
const servidor = createClient(URL_SUPABASE, CHAVE_SERVICO, {
  auth: { persistSession: false, autoRefreshToken: false },
})

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method !== 'GET' && req.method !== 'POST') {
    return new Response(JSON.stringify({ erro: 'Só GET.' }), {
      status: 405,
      headers: { ...CORS, 'Content-Type': 'application/json' },
    })
  }

  const { status, corpo } = await medirSaude({
    // tabela pequena e estável (os setores), 1 linha, 1 coluna
    lerDados: (sinal) => servidor.from('plt_setores').select('id').limit(1).abortSignal(sinal),
    horaDoBanco: (sinal) => servidor.rpc('plt_fn_saude_hora').abortSignal(sinal),
    saudeDoLogin: (sinal) =>
      fetch(`${URL_SUPABASE}/auth/v1/health`, { headers: { apikey: CHAVE_ANON }, signal: sinal }),
  })

  return new Response(JSON.stringify(corpo), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  })
})
