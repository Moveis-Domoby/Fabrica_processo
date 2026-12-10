---
titulo: "Interleads — rotas que não estão na especificação pública do Chatwoot (kanban, funis, Flow Builder, modelos Meta, mensagens agendadas, custos e o resto)"
tipo: referencia
data: 2026-12-10
atualizado: 2026-12-10
origem: "leitura do código público do app da Interleads em 10/12/2026 (manifesto /vite/.vite/manifest.json e os 588 arquivos JS do painel, versão 5.6.0): os clientes de API do próprio app, com método, rota e corpo"
tags: [interleads, api, kanban, funil, flow-builder, modelos, agendadas, referencia]
---

# 🧩 ILD - Recursos Proprios da Interleads

> [!warning] Como isto foi levantado, e o cuidado que pede
> A Interleads não publica documentação. Estas rotas foram **lidas do código do próprio painel** dela, os arquivos públicos que o navegador baixa, em **10/12/2026**, versão 5.6.0. Cada linha é o que o app chama. **Nenhuma foi testada com o nosso token.**
> - **A chave deve servir:** as rotas ficam embaixo de `/api/v1/accounts/48/` e o Chatwoot aceita `api_access_token` nesse lugar. Confirme com um `GET` antes de usar em produção.
> - **Parte vem da versão paga do Chatwoot** (Captain, SLA, SAML, empresas) e parte é **só da Interleads** (kanban, funis, Flow Builder, mensagens agendadas, custos do WhatsApp, chamadas, canais não oficiais).
> - **Nome do recurso → endereço:** `R` = `/api/v1/accounts/48/R`. Relatórios v2 = `/api/v2/accounts/48/R`.
> - **O "CRUD padrão"** do cliente do app é:
>   - `GET R` lista;
>   - `GET R/{id}` mostra;
>   - `POST R` cria;
>   - `PATCH R/{id}` altera;
>   - `DELETE R/{id}` apaga.
>
> Rotas que já estão na especificação oficial (contatos, conversas, mensagens, caixas…) ficam nas notas `ILD - API - …`. Aqui só o que **falta** nelas.

## 1. Kanban (cards de venda) — `kanban_items`

| Método | Rota | Corpo / parâmetros | Para quê |
|---|---|---|---|
| GET | `kanban_items` | `funnel_id` (obrigatório na tela), `stage_id`, `page`, `agent_id` | cards do funil, paginados |
| GET | `kanban_items?conversation_id=` | | o card de uma conversa |
| GET | `kanban_items?contact_id=&page=` | | cards abertos de um contato |
| GET | `kanban_items/{id}` | | um card |
| POST | `kanban_items` | `{ kanban_item: {...} }` | cria card |
| PUT | `kanban_items/{id}` | `{ kanban_item: {...} }`, ex.: `timer_started_at` | altera card |
| DELETE | `kanban_items/{id}` | | apaga card |
| POST | `kanban_items/{id}/move_to_stage` | `{ funnel_stage, stage_entered_at, funnel_id? }` | **muda a etapa** (ex.: `negociacao`) |
| POST | `kanban_items/{id}/move` | `{ funnel_id, funnel_stage?, stage_entered_at? }` | muda de funil |
| POST | `kanban_items/{id}/change_status` | `{ status }` | status do card (`open`, `overdue`, `pending`, `in_progress`…) |
| POST | `kanban_items/{id}/assign_agent` | `{ agent_id }` | põe responsável |
| DELETE | `kanban_items/{id}/remove_agent` | `{ agent_id }` | tira responsável |
| GET | `kanban_items/{id}/assigned_agents` | | responsáveis |
| POST | `kanban_items/{id}/labels` | `{ labels: [...] }` | etiquetas do card |
| POST | `kanban_items/reorder` | `{ positions }` | ordem na coluna |
| POST | `kanban_items/bulk_move_items` | itens, etapa, funil | mover em lote |
| POST | `kanban_items/bulk_assign_agent` | `{ item_ids, agent_id, mode: "replace" }` | responsável em lote |
| POST | `kanban_items/bulk_set_priority` | `{ item_ids, priority }` | prioridade em lote |
| GET | `kanban_items/search` | `query`, `funnel_id`, `agent_id` | busca |
| GET | `kanban_items/filter` | `funnel_id`, `stage_id`, `page`, `item_ids`, `query`, `priorities`, `statuses`, `labels`, `value_min`, `value_max`, `agent_id`, `inbox_ids`, `channel`, `date_start`, `date_end`, `scheduled_date_start`, `scheduled_date_end` | filtro completo |
| GET | `kanban_items/batch?funnel_id=` | | carga do quadro inteiro |
| GET | `kanban_items/reports` | `funnel_id`, `from`, `to`, `user_ids`, `inbox_id` | relatório |
| GET | `kanban_items/report_export` | os mesmos + `locale` (arquivo) | exportar relatório |
| GET | `kanban_items/export` | filtros (arquivo) | exportar cards |
| POST | `kanban_items/import_preview` · `kanban_items/import` | arquivo (`multipart`), `default_stage_id` | importar cards |
| GET | `kanban_items/{id}/time_report` · `/stage_time_breakdown` · `/counts` | | tempo por etapa e contadores |
| — | `kanban_items/{id}/create_checklist_item`, `update_checklist_item`, `toggle_checklist_item`, `delete_checklist_item`, `get_checklist`, `duplicate_checklist`, `search_checklist`, `checklist_progress_by_agent`, `assign_agent_to_checklist_item`, `remove_agent_from_checklist_item` | `checklist_item_id`, `text`, `due_date`, `agent_id`… | checklist do card |
| — | `kanban_items/{id}/update_note`, `get_notes`, `delete_note` · `/api/v1/accounts/48/kanban/items/{id}/note_attachments` | | notas e anexos do card |

**Automações do kanban:** `GET|POST kanban/automations` e `GET|PATCH|DELETE kanban/automations/{id}`, com corpo `{ kanban_automation: {...} }`.

**Configuração do kanban:** `GET|POST|PUT|DELETE kanban_config`, com corpo `{ kanban_config: { config: { title, default_view, auto_assignment, notifications_enabled, dragbar_enabled, … } } }`.

## 2. Funis — `funnels`

| Método | Rota | Corpo | Para quê |
|---|---|---|---|
| GET | `funnels` | | todos (um tem `is_default`) |
| GET | `funnels/{id}` | | um funil. Etapas em `stages`: objeto `{ "<id da etapa>": { name, position, color } }` |
| POST · PATCH · DELETE | `funnels` · `funnels/{id}` | JSON do funil | criar, alterar, apagar |
| PATCH | `funnels/{id}/reorder` | `{ stages }` | ordem das etapas |
| GET | `funnels/{id}/stage_stats` | filtros | quantos cards e valores por etapa |

O nosso é o **66 "Vendas"** ([[ILD - Conta Domoby]]).

## 3. Flow Builder — `flow_builder/…`

| Método | Rota | Corpo | Para quê |
|---|---|---|---|
| GET | `flow_builder/flows` | | lista os fluxos |
| GET | `flow_builder/flows/{id}` | | um fluxo |
| POST | `flow_builder/flows` | `{ flow: {...} }` | cria |
| PATCH | `flow_builder/flows/{id}` | `{ flow: {...} }` | altera |
| DELETE | `flow_builder/flows/{id}` | | apaga |
| POST | `flow_builder/flows/{id}/publish` · `/pause` | | **publica / pausa** (o F10 foi pausado pela tela em 09/12) |
| POST | `flow_builder/flows/validate` | `{ definition }` | valida antes de salvar |
| POST | `flow_builder/flows/{id}/test` | dados do teste | testa |
| POST | `flow_builder/flows/{id}/rotate_webhook_token` | | troca o token do gatilho "webhook" do fluxo |
| GET | `flow_builder/flows/{id}/executions` · `/executions/{exec}` | filtros | execuções (a tela mostra "N execuções hoje") |
| GET | `flow_builder/block_availability` | | blocos que a conta pode usar |
| POST | `flow_builder/http_requests/test` | `{ http_request }` | testa um bloco de chamada HTTP |
| CRUD | `flow_builder/connections` | | conexões de saída (ex.: a "Supabase - disparos (retorno)", id 8, hoje sem uso) |
| CRUD + POST | `flow_builder/voice_prompts` · `GET …/speech_models` | | falas para chamadas de voz |

**Gatilhos de automação** vistos no app:
- `message_created`, `conversation_created`, `conversation_updated`, `conversation_opened`, `conversation_resolved`;
- no Flow Builder também: mensagem enviada pela equipe, card atualizado, comentário, agendado (cron) e webhook.

**Condições:**
- **da mensagem:** `message_type`, `private_note`, `content`;
- **do contato:** `email`, `phone_number`, `company_name`, `contact_label`, `country_code`;
- **da conversa:** `inbox_id`, `status`, `assignee_id`, `team_id`, `priority`, `labels`, `conversation_language`;
- **outras:** `captain_condition` (IA), `browser_language`, `mail_subject`, `referer`;
- **do card:** `card.funnel_stage`, `card.funnel_id`, `card.status`, `card.labels`, `card.agents`, `card.title`.

## 4. Modelos da Meta — `message_templates` (e extras da caixa)

| Método | Rota | Corpo / parâmetros | Para quê |
|---|---|---|---|
| GET | `message_templates` | `inbox_id`, `channel_type`, `language`, `status` (`approved`) | modelos, com filtro (alternativa ao `GET /inboxes/187`) |
| GET | `message_templates/{id}` | | um modelo |
| POST · PATCH · DELETE | `message_templates` · `/{id}` | `{ message_template: { name, language, category, components, inbox_id… } }` | criar modelo (o "Novo modelo" da tela; a Meta ainda precisa aprovar), alterar, apagar |
| DELETE | `message_templates/destroy_multiple` | `{ ids }` | apagar vários |
| GET | `message_templates/analytics` | `inbox_id`, `days` | entregues e lidas por modelo (a coluna "Entregues" da tela) |
| POST | `inboxes/{id}/sync_templates` | | **"Sincronizar modelos"**: puxa da Meta |
| POST | `inboxes/{id}/refresh_whatsapp_cloud_status` | | atualiza o estado do número na Meta |
| GET | `inboxes/{id}/health` | | "Saúde da Conta" (qualidade do número) |
| GET | `inboxes/{id}/campaigns` | | campanhas da caixa |
| GET · PATCH | `inboxes/{id}/interactive_messages` | | mensagens interativas (botões e listas) |
| GET · POST | `inboxes/{id}/csat_template` | | modelo da pesquisa de satisfação |
| POST | `inboxes/{id}/register_webhook` | | registra o webhook do canal (pelo nome, o da Meta; não conferido) |

## 5. Mensagens agendadas — `scheduled_messages`

| Método | Rota | Para quê |
|---|---|---|
| GET | `scheduled_messages` | todas |
| GET | `conversations/{id}/scheduled_messages` · `…/count` | as da conversa |
| POST | `scheduled_messages` | agenda: JSON ou `multipart` com anexo |
| PATCH | `scheduled_messages/{id}` · `/{id}/reschedule` | altera / remarca |
| POST | `scheduled_messages/{id}/cancel` · `/retry` · `/resend` | cancela, tenta de novo, reenvia |
| DELETE | `scheduled_messages/{id}` · `conversations/{c}/scheduled_messages/{id}` | apaga |
| POST | `conversations/{c}/scheduled_messages/{id}/cancel` | cancela pela conversa |

**Cuidado:** mensagem agendada para depois da janela de 24h só sai se for modelo ([[ILD - WhatsApp Oficial - Modelos e Envio]]).

## 6. Custos do WhatsApp

- `GET whatsapp_cost_report?since=&until=&inbox_id=`: custo do período. Traz `free_count` e `paid_count`, por categoria e por chamada.
- `GET conversations/{id}/whatsapp_costs`: custo de uma conversa.

## 7. Conversas e mensagens: o que o app usa além da especificação

- **Conversa:**
  - `POST conversations/{id}/pin` · `/unpin` · `/mute` · `/unmute` · `/unread` (marcar como não lida);
  - `GET conversations/unread_counts` · `POST conversations/bulk_update_read_state`;
  - `GET conversations/{id}/participants` · `PATCH …/participants`;
  - `GET conversations/{id}/attachments` · `GET …/message_context/{msg}` · `GET …/message_search`;
  - `GET conversations/{id}/suggestions/{msg}` (sugestões da IA) · `GET …/inbox_assistant`;
  - `POST conversations/{id}/transcript` (envia a conversa por e-mail).
- **Mensagem:**
  - `POST conversations/{c}/messages/{m}/edit` · `/forward` · `/reactions` · `/poll_vote` · `/retry`;
  - `/translate` · `/auto_translate` · `/audio_transcription` · `/payment_status` · `/download_attachment`;
  - `DELETE conversations/{c}/messages/{m}`.
- **Comentários de rede social** (Instagram e Facebook): responder, responder no privado, esconder e apagar o comentário. Ficam numa rota própria do comentário.
- **Canais não oficiais do WhatsApp** (uazapi, WAHA, Evolution): `inboxes/{id}/whatsapp_uazapi/…`, `…/whatsapp_waha/…`, `…/whatsapp_evolution/…` (QR, sessão, proxy, sincronizar mensagens). **A Domoby usa a API oficial na 187**; estas não servem para ela.

## 8. Contatos e empresas: extras

- **Notas do contato:** `GET|POST|DELETE contacts/{id}/notes`. Corpo `{ content }`.
- **Contato:**
  - `POST contacts/filter`, `contacts/export` · `GET contacts/active`;
  - `GET contacts/{id}/contactable_inboxes`;
  - `POST contacts/{id}/destroy_custom_attributes` · `POST contacts/{id}/call`;
  - `POST actions/contact_merge` (mesclar dois contatos).
- **Empresas:**
  - `companies/{id}/contacts`, `companies/{id}/conversations`, `companies/{id}/notes`;
  - `POST companies/{id}/enrichment`.

## 9. O resto (para saber que existe)

| Recurso | O que é |
|---|---|
| `account_tasks` (`GET`, `GET reports`) | tarefas da equipe |
| `activity_types`, `calendar_events`, `google_calendar_integration` | agenda de atividades e Google Agenda (inclui `backfill_kanban`) |
| `chat_rooms` (+ categorias, enquetes, rascunhos, chamadas) | chat interno entre os atendentes da conta (recurso da Interleads) |
| `group_members`, `group_settings` | grupos de WhatsApp (canais não oficiais) |
| `voice`, `call_sessions`, `call_reports`, `inboxes/{id}/sip_*`, `wavoip`, `conversations/{id}/whatsapp_calls/*` | chamadas de voz pelo WhatsApp e telefonia |
| `captain/*` (assistants, documents, faq_suggestions, copilot_threads, custom_tools, mcp_servers, tasks…) | a IA do Chatwoot (Captain) |
| `mcp/servers` (`POST`, `PATCH`, `POST /{id}/rotate_token`) | o "Servidor MCP" da conta (tela Configurações › Servidor MCP): deixa uma IA externa operar a conta |
| `monitors` | monitores de conversa (ligados às automações) |
| `data_imports` | importação de dados (planilhas e outras fontes), com validação e registro de erros |
| `dashboard_apps` | "Aplicativos do Painel" (páginas externas dentro da conversa) |
| `macros`, `custom_roles`, `sla_policies`, `applied_slas`, `saml_settings`, `assignment_policies`, `agent_capacity_policies` | macros, papéis, SLA, login único, regras de distribuição |
| `onboarding` (`billing/*`, `limits`, `subscription`) | plano e cobrança da conta na Interleads. **Não mexer** |
| `offers`, `notificame/channels`, `mega_hub/connection`, `platform_banners` | ofertas no card, canais Notificame, conexão MegaHub, avisos da plataforma |
| relatórios v2: `reports`, `summary_reports` (`agent`, `inbox`, `label`, `team`), `live_reports` (`conversation_metrics`, `grouped_conversation_metrics`) | também na especificação: [[ILD - API - Relatorios]] |

## Ver também

[[000 - INTERLEADS (indice)]] · [[ILD - Como Chamar a API]] · [[ILD - Conta Domoby]] · [[ILD - WhatsApp Oficial - Modelos e Envio]]
