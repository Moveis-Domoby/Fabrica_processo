// supabase/functions/enviar-proximo-disparo/index.ts
//
// Roda via cron (sugestão: a cada 1 minuto). Para cada lista com
// status = "disparando", verifica se já passou o intervalo configurado
// desde o último envio; se sim, dispara o PRÓXIMO contato aguardando envio
// (um por vez) chamando o gatilho de webhook do CRM (Interleads ou DataCrazy).
//
// Quando não sobrar ninguém "aguardando_envio" na lista, a lista passa
// para status "em_andamento" (envio concluído, aguardando timers de
// resposta/resultado correrem).
//
// [DT-D7, corrigido] O membro é "reivindicado" com um UPDATE atômico
// condicionado a status='aguardando_envio' ANTES de chamar o CRM. Se o POST
// falhar DEPOIS da reivindicação, o membro volta para 'aguardando_envio'.
//
// [DT-D21, corrigido] Ordenação do próximo membro com desempate por `id`.
//
// [Interleads, 09/12/2026] Se o secret INTERLEADS_DISPARO_URL existir, o
// disparo vai para o fluxo "F9 · Disparos vindos do Supabase" da Interleads
// e o telefone segue no formato +55DDNNNNNNNNN. Sem esse secret, continua
// indo para o DataCrazy como antes (DATACRAZY_WEBHOOK_TRIGGER_URL).
//
// Variáveis de ambiente:
//   SUPABASE_URL
//   SUPABASE_SERVICE_ROLE_KEY
//   INTERLEADS_DISPARO_URL          -> URL de webhook do fluxo F9 na Interleads
//   DATACRAZY_WEBHOOK_TRIGGER_URL   -> usado só se INTERLEADS_DISPARO_URL não existir

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const INTERLEADS_URL = Deno.env.get("INTERLEADS_DISPARO_URL") ?? "";
const DATACRAZY_TRIGGER_URL = Deno.env.get("DATACRAZY_WEBHOOK_TRIGGER_URL") ?? "";
const USA_INTERLEADS = INTERLEADS_URL.length > 0;
const DESTINO_URL = USA_INTERLEADS ? INTERLEADS_URL : DATACRAZY_TRIGGER_URL;
const NOME_CRM = USA_INTERLEADS ? "Interleads" : "DataCrazy";

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

// Soma N dias úteis a uma data, pulando SOMENTE domingo (sábado conta normal)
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

// Converte telefone armazenado (somente dígitos, sem DDI) para o formato
// esperado pelo DataCrazy: +55 (DDD) NNNNN-NNNN
// Ex: "74999334788" -> "+55 (74) 99933-4788"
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

// Formato E.164 esperado pela Interleads: +55DDNNNNNNNNN
// Ex: "74999334788" -> "+5574999334788"
function formatarTelefoneInterleads(telefone: string): string {
  let digits = telefone.replace(/\D/g, "");
  if (digits.startsWith("55") && digits.length > 11) {
    digits = digits.slice(2);
  }
  return `+55${digits}`;
}

function formatarTelefone(telefone: string): string {
  return USA_INTERLEADS ? formatarTelefoneInterleads(telefone) : formatarTelefoneDataCrazy(telefone);
}

Deno.serve(async (_req: Request) => {
  const resultado = {
    crm: NOME_CRM,
    listas_verificadas: 0,
    envios_realizados: 0,
    listas_concluidas: 0,
    membros_perdidos_para_outro_processo: 0,
    erros: [] as string[],
  };

  // 1) Buscar todas as listas em "disparando"
  const { data: listas, error: listasError } = await supabase
    .from("listas_disparo")
    .select("*")
    .eq("status", "disparando");

  if (listasError) {
    return new Response(JSON.stringify({ error: listasError.message }), { status: 500 });
  }

  for (const lista of listas ?? []) {
    resultado.listas_verificadas++;

    // 2) Verificar se já passou o intervalo desde o último envio
    const agora = new Date();
    const intervaloMs = lista.intervalo_disparo_segundos * 1000;
    const podeEnviar =
      !lista.ultimo_envio_em ||
      agora.getTime() - new Date(lista.ultimo_envio_em).getTime() >= intervaloMs;

    if (!podeEnviar) continue;

    // 3) Buscar o próximo membro aguardando envio
    const { data: proximoMembro, error: membroError } = await supabase
      .from("listas_disparo_membros")
      .select("*")
      .eq("lista_id", lista.id)
      .eq("status", "aguardando_envio")
      .order("criado_em", { ascending: true })
      .order("id", { ascending: true })
      .limit(1)
      .maybeSingle();

    if (membroError) {
      resultado.erros.push(`Lista ${lista.id}: ${membroError.message}`);
      continue;
    }

    // 4) Se não tem mais ninguém aguardando envio, encerra a fila dessa lista
    if (!proximoMembro) {
      await supabase
        .from("listas_disparo")
        .update({ status: "em_andamento" })
        .eq("id", lista.id);

      await supabase.from("listas_disparo_eventos").insert({
        lista_id: lista.id,
        tipo_evento: "lista_encerrada",
        descricao: "Fila de envio concluída — todos os membros já foram disparados.",
      });

      resultado.listas_concluidas++;
      continue;
    }

    // 5) [DT-D7] Reivindicar o membro ATOMICAMENTE antes de chamar o CRM
    const dataEnvio = new Date();
    const prazoResposta = addDiasUteisSemDomingo(dataEnvio, lista.janela_resposta_dias ?? 3);

    const { data: claimData, error: claimError } = await supabase
      .from("listas_disparo_membros")
      .update({
        status: "aguardando_resposta",
        data_envio: dataEnvio.toISOString(),
        prazo_resposta_limite: prazoResposta.toISOString(),
      })
      .eq("id", proximoMembro.id)
      .eq("status", "aguardando_envio")
      .select("id");

    if (claimError) {
      resultado.erros.push(`Lista ${lista.id}: falha ao reivindicar membro ${proximoMembro.id}: ${claimError.message}`);
      continue;
    }

    if (!claimData || claimData.length === 0) {
      resultado.membros_perdidos_para_outro_processo++;
      continue;
    }

    // 6) Disparar o webhook de gatilho do CRM
    try {
      const resposta = await fetch(DESTINO_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nome: (proximoMembro.nome_cliente ?? '').trim(),
          telefone: formatarTelefone((proximoMembro.telefone ?? '').trim()),
          membro_id: proximoMembro.id,
          lista_id: lista.id,
        }),
      });

      if (!resposta.ok) {
        const textoErro = await resposta.text();
        resultado.erros.push(
          `Falha ao disparar membro ${proximoMembro.id} (${NOME_CRM}): ${resposta.status} ${textoErro}`
        );
        await supabase
          .from("listas_disparo_membros")
          .update({ status: "aguardando_envio", data_envio: null, prazo_resposta_limite: null })
          .eq("id", proximoMembro.id)
          .eq("status", "aguardando_resposta");
        continue;
      }
    } catch (err) {
      resultado.erros.push(`Erro de rede ao disparar membro ${proximoMembro.id} (${NOME_CRM}): ${err}`);
      await supabase
        .from("listas_disparo_membros")
        .update({ status: "aguardando_envio", data_envio: null, prazo_resposta_limite: null })
        .eq("id", proximoMembro.id)
        .eq("status", "aguardando_resposta");
      continue;
    }

    // 7) Sucesso: registrar o avanço do timer da lista e o evento de auditoria
    await supabase
      .from("listas_disparo")
      .update({ ultimo_envio_em: dataEnvio.toISOString() })
      .eq("id", lista.id);

    await supabase.from("listas_disparo_eventos").insert({
      lista_id: lista.id,
      membro_id: proximoMembro.id,
      tipo_evento: "envio_registrado",
      descricao: `Disparo enviado via fila para ${NOME_CRM} (intervalo: ${lista.intervalo_disparo_segundos}s)`,
      payload: { data_envio: dataEnvio.toISOString(), prazo_resposta_limite: prazoResposta.toISOString() },
    });

    resultado.envios_realizados++;
  }

  return new Response(JSON.stringify(resultado), { status: 200 });
});
