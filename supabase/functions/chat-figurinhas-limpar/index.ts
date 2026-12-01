// ============================================================================
// PLATAFORMA DE PRODUÇÃO DOMOBY · Edge Function `chat-figurinhas-limpar`
// SESSAO-62 (Chat 2.0 · figurinhas) — a limpeza da madrugada
//
// Quem chama é o RELÓGIO do banco (pg_cron `plt-chat-figurinhas-limpar`,
// 04:40 UTC = 01:40 de Natal), e SÓ quando há figurinha órfã (ninguém tem,
// nenhum pacote leva, nenhuma mensagem cita, há mais de um dia). Sem órfã, a
// função nem acorda.
//
//   POST + cabeçalho X-Segredo (o segredo mora em `plt_webhooks`, evento
//   "figurinhas_limpar"; quem confere é esta função, com a chave de serviço)
//   → { apagados, falhas }
//
// 1. `plt_fn_chat_figurinhas_orfas_tirar` (só a chave de serviço) tira as
//    órfãs do banco — conferindo de novo, com trava — e devolve os caminhos
//    (mais os arquivos do balde sem linha há mais de um dia);
// 2. os arquivos saem do armazenamento pela API (apagar pelo banco não apaga
//    o arquivo de verdade). Até 500 por chamada; a próxima noite pega o resto.
//
// Segredos: nenhum novo (SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY já existem
// em toda função).
// ============================================================================
import { createClient } from 'npm:@supabase/supabase-js@2'

const URL_SUPABASE = Deno.env.get('SUPABASE_URL')!
const CHAVE_SERVICO = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const BALDE = 'plt-figurinhas'
const POR_CHAMADA = 500

const banco = createClient(URL_SUPABASE, CHAVE_SERVICO, { auth: { persistSession: false } })

function resposta(corpo: unknown, status = 200) {
  return new Response(JSON.stringify(corpo), { status, headers: { 'Content-Type': 'application/json' } })
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return resposta({ erro: 'use POST' }, 405)
  const segredo = req.headers.get('x-segredo') ?? ''
  if (!segredo) return resposta({ erro: 'sem segredo' }, 401)
  const { data: gancho, error: erroGancho } = await banco
    .from('plt_webhooks')
    .select('id')
    .eq('ativo', true)
    .contains('eventos', ['figurinhas_limpar'])
    .eq('segredo', segredo)
    .limit(1)
  if (erroGancho) return resposta({ erro: 'não deu para conferir o segredo' }, 500)
  if (!gancho || gancho.length === 0) return resposta({ erro: 'segredo não confere' }, 401)

  const { data: caminhos, error } = await banco.rpc('plt_fn_chat_figurinhas_orfas_tirar', { p_limite: POR_CHAMADA })
  if (error) return resposta({ erro: 'a consulta das órfãs falhou' }, 500)
  const lista = ((caminhos ?? []) as unknown[]).map((c) => String(c)).filter((c) => /^figurinhas\/[0-9a-f]{64}\.webp$/.test(c))
  if (lista.length === 0) return resposta({ apagados: 0, falhas: 0 })

  let apagados = 0
  let falhas = 0
  for (let i = 0; i < lista.length; i += 100) {
    const lote = lista.slice(i, i + 100)
    const { data, error: erroApagar } = await banco.storage.from(BALDE).remove(lote)
    if (erroApagar) falhas += lote.length
    else apagados += data?.length ?? 0
  }
  return resposta({ apagados, falhas })
})
