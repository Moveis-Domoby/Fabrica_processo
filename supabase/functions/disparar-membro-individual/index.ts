// supabase/functions/disparar-membro-individual/index.ts
//
// Dispara UM membro específico e registra o envio na tabela
// listas_disparo_membros.
//
// Chamado pelo frontend quando o usuário clica em "Enviar" na linha do membro
// (supabase.functions.invoke, direto do browser).
//
// [DT-D3, corrigido] Headers CORS e preflight OPTIONS.
// [DT-D7, corrigido] UPDATE de envio condicionado a status='aguardando_envio'.
//
// [SESSAO-77] Dois caminhos, escolhidos pela LISTA:
//   · com modelo escolhido (listas_disparo.modelo): o modelo aprovado sai direto
//     pela API da Interleads (_shared/enviar-modelo.ts);
//   · sem modelo: o gatilho do DataCrazy, como sempre (reserva — pela tela, lista
//     sem modelo não dispara mais).
//
// Variáveis de ambiente:
//   SUPABASE_URL
//   SUPABASE_SERVICE_ROLE_KEY
//   INTERLEADS_API_TOKEN            (lista com modelo)
//   DATACRAZY_WEBHOOK_TRIGGER_URL   (lista sem modelo)

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { configDoAmbiente, criarInterleads } from "../_shared/interleads.ts";
import { dispararPelaInterleads } from "../_shared/enviar-modelo.ts";
import { criarConferencia } from "../_shared/quem-chamou.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const DATACRAZY_TRIGGER_URL = Deno.env.get("DATACRAZY_WEBHOOK_TRIGGER_URL") ?? "";

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);
const interleads = criarInterleads(configDoAmbiente((nome) => Deno.env.get(nome)));
// SESSAO-75: antes conferia só o token do portão; agora a PESSOA precisa da
// permissão de enviar para um cliente (pergunta ao motor das permissões).
const exigir = criarConferencia(SUPABASE_URL, supabase);

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function jsonResponse(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...CORS_HEADERS },
  });
}

// Soma N dias úteis a uma data, pulando SOMENTE domingo
function addDiasUteisSemDomingo(dataInicio: Date, dias: number): Date {
  const resultado = new Date(dataInicio);
  let diasSomados = 0;
  while (diasSomados < dias) {
    resultado.setDate(resultado.getDate() + 1);
    if (resultado.getDay() !== 0) { // 0 = domingo
      diasSomados++;
    }
  }
  return resultado;
}

// Formato DataCrazy: "74999334788" -> "+55 (74) 99933-4788"
function formatarTelefoneDataCrazy(telefone: string): string {
  let digits = telefone.replace(/\D/g, "");
  if (digits.startsWith("55") && digits.length > 11) {
    digits = digits.slice(2);
  }
  if (digits.length === 11) {
    return `+55 (${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
  }
  if (digits.length === 10) {
    return `+55 (${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return `+55${digits}`;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: CORS_HEADERS });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "method_not_allowed" }, 405);
  }

  let body: { membro_id?: string };
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ error: "invalid_json" }, 400);
  }

  const permissao = await exigir(
    req.headers.get("Authorization"),
    ["comercial.listas.enviar_membro"],
    "Você não tem a permissão de enviar para um cliente da lista.",
    // SESSAO-76c (B-X13): de dentro de um teste do modo espião, nada sai — nem para o cliente real
    { sai: true },
  );
  if ("status" in permissao) {
    return jsonResponse(
      { error: permissao.status === 409 ? "espiao" : "sem_permissao", mensagem: permissao.mensagem },
      permissao.status,
    );
  }

  const { membro_id } = body;
  if (!membro_id) {
    return jsonResponse({ error: "membro_id obrigatório" }, 400);
  }

  // 1) Buscar o membro
  const { data: membro, error: membroError } = await supabase
    .from("listas_disparo_membros")
    .select("*")
    .eq("id", membro_id)
    .single();

  if (membroError || !membro) {
    return jsonResponse({ error: "membro_nao_encontrado" }, 404);
  }

  // SESSAO-75: o que nasceu num teste do modo espião nunca sai do sistema
  if (membro.espiao) {
    return jsonResponse({ error: "espiao", mensagem: "No teste, isto não sai do sistema." }, 409);
  }

  if (membro.status !== "aguardando_envio") {
    return jsonResponse(
      { error: `status_invalido: membro está em "${membro.status}", não em "aguardando_envio"` },
      409,
    );
  }

  // 2) Buscar a lista: a janela de resposta, o modelo e o atendimento
  const { data: lista, error: listaError } = await supabase
    .from("listas_disparo")
    .select("id, janela_resposta_dias, modelo, atendimento, espiao")
    .eq("id", membro.lista_id)
    .single();

  if (listaError || !lista) {
    return jsonResponse({ error: "lista_nao_encontrada" }, 404);
  }

  if (lista.espiao) {
    return jsonResponse({ error: "espiao", mensagem: "No teste, isto não sai do sistema." }, 409);
  }

  // 3) [DT-D7] Reivindicar o membro ATOMICAMENTE antes de chamar o CRM
  const dataEnvio = new Date();
  const prazoResposta = addDiasUteisSemDomingo(dataEnvio, lista.janela_resposta_dias);

  const { data: claimData, error: claimError } = await supabase
    .from("listas_disparo_membros")
    .update({
      status: "aguardando_resposta",
      data_envio: dataEnvio.toISOString(),
      prazo_resposta_limite: prazoResposta.toISOString(),
    })
    .eq("id", membro.id)
    .eq("status", "aguardando_envio")
    .select("id");

  if (claimError) {
    return jsonResponse({ error: "erro_ao_reivindicar_membro" }, 500);
  }

  if (!claimData || claimData.length === 0) {
    return jsonResponse({ error: "membro_ja_disparado_por_outro_processo" }, 409);
  }

  // 4) Lista com modelo: direto pela API da Interleads (a função comum guarda os
  //    números, registra o evento e trata a falha). `mensagem` é o que a tela mostra.
  if (lista.modelo) {
    const envio = await dispararPelaInterleads(supabase, interleads, lista, membro);
    return envio.ok
      ? jsonResponse({ ok: true, aviso: envio.aviso }, 200)
      : jsonResponse({ error: envio.destino, mensagem: envio.mensagem }, 502);
  }

  // 4b) Lista sem modelo: o webhook de gatilho do DataCrazy
  try {
    const resposta = await fetch(DATACRAZY_TRIGGER_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nome: membro.nome_cliente,
        telefone: formatarTelefoneDataCrazy(membro.telefone),
        membro_id: membro.id,
        lista_id: membro.lista_id,
      }),
    });

    if (!resposta.ok) {
      const textoErro = await resposta.text();
      await supabase
        .from("listas_disparo_membros")
        .update({ status: "aguardando_envio", data_envio: null, prazo_resposta_limite: null })
        .eq("id", membro.id)
        .eq("status", "aguardando_resposta");
      return jsonResponse({ error: `datacrazy_falhou: ${resposta.status} ${textoErro}` }, 502);
    }
  } catch (err) {
    await supabase
      .from("listas_disparo_membros")
      .update({ status: "aguardando_envio", data_envio: null, prazo_resposta_limite: null })
      .eq("id", membro.id)
      .eq("status", "aguardando_resposta");
    return jsonResponse({ error: `erro_de_rede: ${err}` }, 502);
  }

  // 5) Registrar evento de auditoria
  await supabase.from("listas_disparo_eventos").insert({
    lista_id: membro.lista_id,
    membro_id: membro.id,
    tipo_evento: "envio_registrado",
    descricao: `Envio manual disparado via DataCrazy para ${membro.nome_cliente || membro.telefone}.`,
  });

  return jsonResponse({ ok: true }, 200);
});
