---
titulo: "Interleads — Relatórios (v1 e v2)"
tipo: referencia
data: 2026-12-10
atualizado: 2026-12-10
origem: "especificação OpenAPI oficial do Chatwoot (repositório chatwoot/chatwoot, pasta swagger/, commit d5c8c83), gerada por script; a Interleads roda sobre o Chatwoot"
tags: [interleads, api, chatwoot, referencia, reports]
---

# 📘 ILD - API - Relatorios

> [!info] De onde vem e como ler
> **Gerada da especificação oficial do Chatwoot** (a base da Interleads), não escrita à mão. Fonte: `chatwoot/chatwoot`, pasta `swagger/`, commit `d5c8c83` (versão 4.20.3 do Chatwoot, de 2026-12-10). A nossa instância diz `5.6.0` em `GET /api` — é a numeração da própria Interleads por cima do Chatwoot. Rotas que a Interleads acrescentou estão em [[ILD - Recursos Proprios da Interleads]].
> - **Na conta da Domoby, `{account_id}` = `48`.** Base: `https://appchat01.interleads.chat`.
> - Autenticação, paginação e erros: [[ILD - Como Chamar a API]]. Ids da nossa conta: [[ILD - Conta Domoby]].
> - Os esquemas citados (`contact`, `conversation`…) estão em [[ILD - API - Esquemas]].
> - Textos das rotas em inglês, como na fonte. ✅ = rota que a plataforma já usa e foi provada na conta 48 (09/12/2026).


**O que tem aqui:** métricas de conversas, agentes, caixas, etiquetas e times; resumos por período.

## Sumário

`…` = `/api/v1/accounts/{account_id}`.

| Grupo | Método | Rota | O que faz |
|---|---|---|---|
| Reports | `GET` | `…/reporting_events` | Account Reporting Events |
| Reports | `GET` | `/api/v2/accounts/{account_id}/reports` | Get Account reports |
| Reports | `GET` | `/api/v2/accounts/{account_id}/reports/conversations` | Account Conversation Metrics |
| Reports | `GET` | `/api/v2/accounts/{account_id}/reports/conversations/` | Agent Conversation Metrics |
| Reports | `GET` | `/api/v2/accounts/{account_id}/reports/conversations_summary` | Download aggregate conversation metrics as CSV |
| Reports | `GET` | `/api/v2/accounts/{account_id}/reports/first_response_time_distribution` | Get first response time distribution by channel |
| Reports | `GET` | `/api/v2/accounts/{account_id}/reports/inbox_label_matrix` | Get inbox-label matrix report |
| Reports | `GET` | `/api/v2/accounts/{account_id}/reports/outgoing_messages_count` | Get outgoing messages count grouped by entity |
| Reports | `GET` | `/api/v2/accounts/{account_id}/reports/summary` | Get Account reports summary |
| Reports | `GET` | `/api/v2/accounts/{account_id}/summary_reports/agent` | Get conversation statistics grouped by agent |
| Reports | `GET` | `/api/v2/accounts/{account_id}/summary_reports/channel` | Get conversation statistics grouped by channel type |
| Reports | `GET` | `/api/v2/accounts/{account_id}/summary_reports/inbox` | Get conversation statistics grouped by inbox |
| Reports | `GET` | `/api/v2/accounts/{account_id}/summary_reports/team` | Get conversation statistics grouped by team |

## Reports

### GET `/api/v1/accounts/{account_id}/reporting_events`
**Account Reporting Events** · `get-account-reporting-events` · etiqueta: Reports · autenticação: userApiKey, userBearerAuth

> Get paginated reporting events for the account. This endpoint returns reporting events such as first response time, resolution time, and other metrics. Only administrators can access this endpoint. Results are paginated with 25 items per page.

| Parâmetro | Onde | Tipo | Obrig. | Descrição |
|---|---|---|---|---|
| `page` | query | integer |  | The page parameter |
| `since` | query | string |  | The timestamp from where events should start (Unix timestamp in seconds) |
| `until` | query | string |  | The timestamp from where events should stop (Unix timestamp in seconds) |
| `inbox_id` | query | number |  | Filter events by inbox ID |
| `user_id` | query | number |  | Filter events by user/agent ID |
| `name` | query | string |  | Filter events by event name (e.g., first_response, resolution, reply_time) |

**Respostas:** `200` Success → `reporting_events_list_response` · `403` Access denied - Only administrators can access this endpoint → `bad_request_error`

### GET `/api/v2/accounts/{account_id}/reports`
**Get Account reports** · `list-all-conversation-statistics` · etiqueta: Reports · autenticação: userApiKey, userBearerAuth

> Get Account reports for a specific type, metric and date range

**Respostas:** `200` Success → lista de object · `404` reports not found → `bad_request_error` · `403` Access denied → `bad_request_error`

### GET `/api/v2/accounts/{account_id}/reports/conversations`
**Account Conversation Metrics** · `get-account-conversation-metrics` · etiqueta: Reports · autenticação: userApiKey, userBearerAuth

> Get conversation metrics for Account

**Respostas:** `200` Success → object · `404` reports not found → `bad_request_error` · `403` Access denied → `bad_request_error`

### GET `/api/v2/accounts/{account_id}/reports/conversations/`
**Agent Conversation Metrics** · `get-agent-conversation-metrics` · etiqueta: Reports · autenticação: userApiKey, userBearerAuth

> Get conversation metrics for Agent

**Respostas:** `200` Success → lista de `agent_conversation_metrics` · `404` reports not found → `bad_request_error` · `403` Access denied → `bad_request_error`

### GET `/api/v2/accounts/{account_id}/reports/conversations_summary`
**Download aggregate conversation metrics as CSV** · `downloadConversationSummary` · etiqueta: Reports · autenticação: userApiKey, userBearerAuth

> Use GET /api/v2/accounts/{account_id}/reports/summary with type=account for the aggregate metrics in JSON.

| Parâmetro | Onde | Tipo | Obrig. | Descrição |
|---|---|---|---|---|
| `since` | query | integer | sim | Start of the reporting period in Unix seconds. |
| `until` | query | integer | sim | End of the reporting period in Unix seconds. |
| `business_hours` | query | boolean |  |  |

**Respostas:** `200` CSV attachment with one account summary row for the period. → string · `401` Authentication or reports permission required.

### GET `/api/v2/accounts/{account_id}/reports/first_response_time_distribution`
**Get first response time distribution by channel** · `get-first-response-time-distribution` · etiqueta: Reports · autenticação: userApiKey, userBearerAuth

> Get the distribution of first response times grouped by channel type.
> Returns conversation counts in different time buckets (0-1h, 1-4h, 4-8h, 8-24h, 24h+) for each channel type.
> 
> **Note:** This API endpoint is available only in Chatwoot version 4.11.0 and above.

**Respostas:** `200` Success → `first_response_time_distribution` · `403` Access denied → `bad_request_error`

### GET `/api/v2/accounts/{account_id}/reports/inbox_label_matrix`
**Get inbox-label matrix report** · `get-inbox-label-matrix` · etiqueta: Reports · autenticação: userApiKey, userBearerAuth

> Get a matrix showing the count of conversations for each inbox-label combination.
> Returns a list of inboxes, labels, and a 2D matrix where each cell contains the count of conversations
> in a specific inbox that have a specific label applied.
> 
> **Note:** This API endpoint is available only in Chatwoot version 4.11.0 and above.

**Respostas:** `200` Success → `inbox_label_matrix` · `403` Access denied → `bad_request_error`

### GET `/api/v2/accounts/{account_id}/reports/outgoing_messages_count`
**Get outgoing messages count grouped by entity** · `get-outgoing-messages-count` · etiqueta: Reports · autenticação: userApiKey, userBearerAuth

> Get the count of outgoing messages grouped by a specified entity (agent, team, inbox, or label).
> When grouped by agent, messages sent by bots (AgentBot, Captain::Assistant) are excluded.
> 
> **Note:** This API endpoint is available only in Chatwoot version 4.11.0 and above.

| Parâmetro | Onde | Tipo | Obrig. | Descrição |
|---|---|---|---|---|
| `group_by` | query | string (`agent`, `team`, `inbox`, `label`) | sim | The entity to group outgoing message counts by. |

**Respostas:** `200` Success → `outgoing_messages_count` · `403` Access denied → `bad_request_error`

### GET `/api/v2/accounts/{account_id}/reports/summary`
**Get Account reports summary** · `list-all-conversation-statistics-summary` · etiqueta: Reports · autenticação: userApiKey, userBearerAuth

> Get Account reports summary for a specific type and date range

**Respostas:** `200` Success → `account_summary` · `404` reports not found → `bad_request_error` · `403` Access denied → `bad_request_error`

### GET `/api/v2/accounts/{account_id}/summary_reports/agent`
**Get conversation statistics grouped by agent** · `get-agent-summary-report` · etiqueta: Reports · autenticação: userApiKey, userBearerAuth

> Get conversation statistics grouped by agent for a given date range.
> Returns metrics for each agent including conversation counts, resolution counts,
> average first response time, average resolution time, and average reply time.

**Respostas:** `200` Success → `agent_summary` · `403` Access denied → `bad_request_error`

### GET `/api/v2/accounts/{account_id}/summary_reports/channel`
**Get conversation statistics grouped by channel type** · `get-channel-summary-report` · etiqueta: Reports · autenticação: userApiKey, userBearerAuth

> Get conversation counts grouped by channel type and status for a given date range.
> Returns statistics for each channel type including open, resolved, pending, snoozed, and total conversation counts.
> 
> **Note:** This API endpoint is available only in Chatwoot version 4.10.0 and above. The date range is limited to a maximum of 6 months.

**Respostas:** `200` Success → `channel_summary` · `400` Date range exceeds 6 months limit → `bad_request_error` · `403` Access denied → `bad_request_error`

### GET `/api/v2/accounts/{account_id}/summary_reports/inbox`
**Get conversation statistics grouped by inbox** · `get-inbox-summary-report` · etiqueta: Reports · autenticação: userApiKey, userBearerAuth

> Get conversation statistics grouped by inbox for a given date range.
> Returns metrics for each inbox including conversation counts, resolution counts,
> average first response time, average resolution time, and average reply time.

**Respostas:** `200` Success → `inbox_summary` · `403` Access denied → `bad_request_error`

### GET `/api/v2/accounts/{account_id}/summary_reports/team`
**Get conversation statistics grouped by team** · `get-team-summary-report` · etiqueta: Reports · autenticação: userApiKey, userBearerAuth

> Get conversation statistics grouped by team for a given date range.
> Returns metrics for each team including conversation counts, resolution counts,
> average first response time, average resolution time, and average reply time.

**Respostas:** `200` Success → `team_summary` · `403` Access denied → `bad_request_error`

## Ver também

[[000 - INTERLEADS (indice)]] · [[ILD - Como Chamar a API]] · [[ILD - API - Esquemas]] · [[ILD - Conta Domoby]]
