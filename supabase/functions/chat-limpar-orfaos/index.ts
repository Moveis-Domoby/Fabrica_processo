// ============================================================================
// PLATAFORMA DE PRODUÇÃO DOMOBY · Edge Function `chat-limpar-orfaos` — SESSAO-61
//
// A limpeza diária dos ARQUIVOS ÓRFÃOS do chat (P19 · caso de calendário
// aceito pela Lei): arquivo que subiu ao armário plt-chat mas nunca virou
// mensagem (a pessoa fechou a tela no meio, a rede caiu e ela desistiu),
// há mais de 24 h. O banco não apaga do armário (a Supabase bloqueia apagar
// direto na tabela do armário): a lista sai do banco e quem apaga é esta
// função, pela API do armário, com a chave de serviço.
//
// Chamada pelo relógio do banco (pg_cron + pg_net, 03:40 de Brasília —
// agendado na atualização 20261201110000). Sem corpo, sem segredo próprio.
//
// ⚠️ Publicar com verify_jwt DESLIGADO (supabase/config.toml): o relógio
// chama sem chave. Quem chamar de fora só consegue o que o relógio já faz:
// apagar órfãos com mais de 24 h (nada de mensagem, nada recente, e — desde a
// SESSAO-67 — nunca a foto atual de um grupo). A resposta traz só números.
// ============================================================================
import { createClient } from 'npm:@supabase/supabase-js@2'

const URL_SUPABASE = Deno.env.get('SUPABASE_URL')!
const CHAVE_SERVICO = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const BALDE = 'plt-chat'
const POR_VEZ = 100 // a API do armário apaga em lotes
const TETO_POR_DIA = 5000 // freio: um dia com muitos órfãos termina no seguinte

const servidor = createClient(URL_SUPABASE, CHAVE_SERVICO, {
  auth: { persistSession: false, autoRefreshToken: false },
})

function resposta(corpo: unknown, status = 200) {
  return new Response(JSON.stringify(corpo), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  })
}

Deno.serve(async (req) => {
  // SESSAO-67 (auditoria): só POST (o relógio do banco chama assim)
  if (req.method !== 'POST') return resposta({ erro: 'Só POST.' }, 405)

  let arquivos = 0
  let bytes = 0
  try {
    while (arquivos < TETO_POR_DIA) {
      const { data, error } = await servidor.rpc('plt_fn_chat_orfaos', { p_limite: 500 })
      if (error) throw new Error(`lista dos órfãos: ${error.message}`)
      const lista = (data ?? []) as { caminho: string; bytes: number }[]
      if (lista.length === 0) break
      for (let i = 0; i < lista.length; i += POR_VEZ) {
        const lote = lista.slice(i, i + POR_VEZ)
        const { error: erroApagar } = await servidor.storage.from(BALDE).remove(lote.map((o) => o.caminho))
        if (erroApagar) throw new Error(`apagar do armário: ${erroApagar.message}`)
        arquivos += lote.length
        bytes += lote.reduce((s, o) => s + Number(o.bytes || 0), 0)
      }
      if (lista.length < 500) break
    }
  } catch (e) {
    // registra o que deu antes de cair (o resto fica para amanhã)
    await servidor.rpc('plt_fn_chat_orfaos_registrar', { p_arquivos: arquivos, p_bytes: bytes })
    // SESSAO-67 (auditoria): o detalhe técnico fica no registro da função, não na resposta
    console.error('chat-limpar-orfaos:', e instanceof Error ? e.message : String(e))
    return resposta({ ok: false, arquivos, bytes }, 500)
  }
  await servidor.rpc('plt_fn_chat_orfaos_registrar', { p_arquivos: arquivos, p_bytes: bytes })
  return resposta({ ok: true, arquivos, bytes })
})
