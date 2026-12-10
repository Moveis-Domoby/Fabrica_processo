---
titulo: "Interleads — webhooks da conta e os eventos (lista, formato real, segurança e como a plataforma recebe)"
tipo: referencia
data: 2026-12-10
atualizado: 2026-12-10
origem: "especificação do Chatwoot (webhook_create_update_payload), lista de eventos lida do código do app da Interleads em 10/12/2026 e o aviso real guardado em webhook_eventos_crm (09/12/2026 02:34)"
tags: [interleads, webhook, eventos, payload, referencia]
---

# 📨 ILD - Webhooks e Eventos

> Parte de [[000 - INTERLEADS (indice)]]. As rotas de webhook estão em [[ILD - API - Automacoes, Webhooks, Integracoes e Campanhas]].

## 1. Cadastrar

- **Listar:** `GET /api/v1/accounts/48/webhooks` → `{ payload: { webhooks: [ { id, url, subscriptions, name? } ] } }`.
- **Criar:** `POST /webhooks` com `{ "webhook": { "url": "https://…", "subscriptions": ["message_created", "message_updated"] } }`. Funcionou assim em 09/12/2026. Os campos soltos (`url`, `name`, `subscriptions`) também valem.
- **Mudar ou apagar:** `PATCH /webhooks/{id}` e `DELETE /webhooks/{id}`.
- **Exige token de administrador.**
- **Regra da casa:** a plataforma mantém **um** webhook dela, o 886, e nunca toca nos outros ([[ILD - Conta Domoby]]).

## 2. Os eventos

**Da especificação do Chatwoot:**
- `conversation_created` · `conversation_status_changed` · `conversation_updated`;
- `message_created` · `message_updated`;
- `contact_created` · `contact_updated`;
- `webwidget_triggered` · `conversation_typing_on` · `conversation_typing_off`;
- `article_created` · `article_updated` · `article_deleted`.

**Acrescentados pela Interleads** (lidos do app em 10/12/2026): `chat_room_message_created`, `chat_room_message_updated`, `chat_room_message_deleted` e `chat_room_updated`. São do chat interno entre os atendentes e não interessam à plataforma.

**Não há evento de kanban** (card criado ou movido) na lista do webhook. Mudança de etapa só aparece se um **fluxo** do Flow Builder avisar.

| Evento | Quando chega | Quem usa |
|---|---|---|
| `message_created` | toda mensagem nova da conta (todas as caixas, de cliente, de agente, de robô, nota privada) | a plataforma: resposta do cliente ao disparo |
| `message_updated` | mudança na mensagem, inclusive o **status de entrega** do WhatsApp (`sent`, `delivered`, `read`, `failed`) | a plataforma: falha de entrega do modelo |
| `conversation_status_changed` | aberta, resolvida, pendente, adiada | — |
| `conversation_updated` | atribuição, etiqueta, atributos | — |
| `contact_created` / `contact_updated` | contato novo ou alterado | — |

> [!warning] Volume
> `message_created` chega para **todas** as mensagens da conta. O receptor tem de responder `200` rápido e jogar fora o que não interessa **sem gravar nada**: outra caixa, `private: true`, saída de agente, outros eventos. A plataforma só grava em `webhook_eventos_crm` o que casou com um membro de lista.

## 3. O formato real (resposta do cliente, 09/12/2026)

Cortado e com dados pessoais trocados. Estrutura e nomes de campo **exatamente como chegaram**:

```json
{
  "event": "message_created",
  "id": 1498578,
  "message_type": "incoming",
  "content": "Opa, perfeito, agradeço o status",
  "content_type": "text",
  "private": false,
  "status": "sent",
  "source_id": "wamid.<…>",
  "created_at": "2026-12-09T05:34:04.000Z",
  "account": { "id": 48, "name": "Domoby" },
  "inbox": { "id": 187, "name": "Domoby Oficial" },
  "sender": {
    "id": 90211, "name": "<nome do cliente>", "phone_number": "+5574999990000",
    "identifier": "datacrazy_<uuid>", "contact_type": "lead",
    "whatsapp_bsuid": "BR.<…>", "whatsapp_username": null,
    "custom_attributes": { "cliente_ativo": true },
    "additional_attributes": { "source": "datacrazy" }
  },
  "conversation": {
    "id": 10315, "inbox_id": 187, "status": "open", "channel": "Channel::Whatsapp",
    "labels": ["disparo"], "priority": null, "can_reply": true,
    "messaging_window_hours": 24, "messaging_window_ends_at": 1796880844,
    "contact_inbox": { "id": 95622, "source_id": "5574999990000" },
    "meta": {
      "sender": { "id": 90211, "type": "contact", "phone_number": "+5574999990000" },
      "assignee": { "id": 132, "name": "Walace", "type": "user" },
      "assignee_type": "User", "team": null, "channel": "Channel::Whatsapp"
    },
    "messages": [ { "id": 1498578, "message_type": 0, "direction": "incoming", "sender_type": "Contact", "created_at": 1796794444 } ],
    "custom_attributes": {}, "first_reply_created_at": "2026-12-09T05:33:01.504Z"
  },
  "message_context": { "id": 1498578, "direction": "incoming", "sender_type": "Contact", "message_type": "incoming" },
  "content_attributes": {}, "additional_attributes": {}
}
```

O que reparar:
- **`message_type` muda de forma:** no topo vem em texto (`"incoming"`); dentro de `conversation.messages` vem em número (`0` = recebida, `1` = enviada, `2` = atividade, `3` = modelo). A Interleads acrescenta `direction` e `message_context` para desfazer a dúvida.
- **Datas misturadas:** texto ISO no topo, segundos Unix dentro da conversa.
- **Campos que só a Interleads manda:** `whatsapp_bsuid`, `contact_type`, `messaging_window_*`, `can_reply`, `calls_only`, `message_context`, `direction`, `echo`.
- **O telefone do `sender`** é o salvo no contato (com o 9). O WhatsApp pode ter respondido de outra forma ([[ILD - WhatsApp Oficial - Modelos e Envio]] §5). **Ache o membro pela conversa primeiro**; o telefone é a reserva.
- **Falha de entrega** chega como `message_updated` da mensagem enviada, com `status: "failed"`. O motivo vem em `content_attributes.external_error`, quando a Meta manda.

## 4. Segurança

- **O webhook do Chatwoot não traz assinatura** que dê para conferir.
- **Proteção da plataforma:** um segredo aleatório no endereço (`…/functions/v1/webhook-interleads?k=<segredo>`), conferido em tempo constante. O segredo fica guardado na tabela `plt_interleads_config`, que só o servidor lê ([[D-535 - O segredo das respostas mora numa tabela so do servidor|D-535]]).
- **A função do Supabase roda com `verify_jwt` desligado**, porque a Interleads não manda token.
- **Para trocar o segredo:** desligue e ligue as respostas em Configurações › Interleads. Sai um segredo novo, e o webhook pode ganhar outro id: atualize [[ILD - Conta Domoby]].

## 5. Como a plataforma reage

Detalhe em [[PLT - Comercial - Integracao Interleads]] e [[D-536 - O que cada falha do disparo faz e nunca mandar duas vezes|D-536]].

| Chega | A plataforma faz |
|---|---|
| `message_created`, `incoming`, caixa 187, não privada, de um membro "aguardando resposta" | membro vira "Em Negociação" (`respondido_aguardando_resultado`); começa a contar o prazo do resultado; passa a conversa para quem a lista escolheu e põe as etiquetas da resposta ([[D-534 - A conversa e passada quando o cliente responde|D-534]]); grava o bruto como `interleads_resposta` |
| `message_updated` da mensagem de modelo, com `failed` | membro vira perdido com erro de envio; grava o bruto como `interleads_falha_envio` |
| qualquer outra coisa | `200` e nada gravado |
| o mesmo evento duas vezes | nada muda (o status do membro já mudou) |

## Ver também

[[ILD - Conta Domoby]] · [[ILD - Como Chamar a API]] · [[000 - INTERLEADS (indice)]]
