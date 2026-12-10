---
titulo: "Interleads — Conversas, atribuição, etiquetas da conversa e mensagens (inclui envio de modelo do WhatsApp)"
tipo: referencia
data: 2026-12-10
atualizado: 2026-12-10
origem: "especificação OpenAPI oficial do Chatwoot (repositório chatwoot/chatwoot, pasta swagger/, commit d5c8c83), gerada por script; a Interleads roda sobre o Chatwoot"
tags: [interleads, api, chatwoot, referencia, conversations, conversation, conversation-assignments]
---

# 📘 ILD - API - Conversas e Mensagens

> [!info] De onde vem e como ler
> **Gerada da especificação oficial do Chatwoot** (a base da Interleads), não escrita à mão. Fonte: `chatwoot/chatwoot`, pasta `swagger/`, commit `d5c8c83` (versão 4.20.3 do Chatwoot, de 2026-12-10). A nossa instância diz `5.6.0` em `GET /api` — é a numeração da própria Interleads por cima do Chatwoot. Rotas que a Interleads acrescentou estão em [[ILD - Recursos Proprios da Interleads]].
> - **Na conta da Domoby, `{account_id}` = `48`.** Base: `https://appchat01.interleads.chat`.
> - Autenticação, paginação e erros: [[ILD - Como Chamar a API]]. Ids da nossa conta: [[ILD - Conta Domoby]].
> - Os esquemas citados (`contact`, `conversation`…) estão em [[ILD - API - Esquemas]].
> - Textos das rotas em inglês, como na fonte. ✅ = rota que a plataforma já usa e foi provada na conta 48 (09/12/2026).


**O que tem aqui:** listar, filtrar, abrir conversa (inclusive já com a mensagem de modelo), mudar status e prioridade, atribuir a pessoa ou time, etiquetas da conversa, listar e criar mensagens.

## Sumário

`…` = `/api/v1/accounts/{account_id}`.

| Grupo | Método | Rota | O que faz |
|---|---|---|---|
| Conversations | `GET` | `…/conversations` | Conversations List |
| Conversations | `POST` | `…/conversations` | Create New Conversation ✅ |
| Conversations | `POST` | `…/conversations/filter` | Conversations Filter |
| Conversations | `GET` | `…/conversations/meta` | Get Conversation Counts |
| Conversations | `GET` | `…/conversations/{conversation_id}` | Conversation Details |
| Conversations | `PATCH` | `…/conversations/{conversation_id}` | Update Conversation |
| Conversations | `POST` | `…/conversations/{conversation_id}/custom_attributes` | Update Custom Attributes |
| Conversations | `POST` | `…/conversations/{conversation_id}/destroy_custom_attributes` | Destroy Custom Attributes |
| Conversations | `GET` | `…/conversations/{conversation_id}/labels` | List Labels ✅ |
| Conversations | `POST` | `…/conversations/{conversation_id}/labels` | Add Labels ✅ |
| Conversations | `GET` | `…/conversations/{conversation_id}/reporting_events` | Conversation Reporting Events |
| Conversations | `POST` | `…/conversations/{conversation_id}/toggle_priority` | Toggle Priority |
| Conversations | `POST` | `…/conversations/{conversation_id}/toggle_status` | Toggle Status |
| Conversations | `POST` | `…/conversations/{conversation_id}/toggle_typing_status` | Toggle Typing Status |
| Conversations | `POST` | `…/conversations/{conversation_id}/update_last_seen` | Update Last Seen |
| Conversations | `GET` | `…/data_exports` | List data exports |
| Conversations | `POST` | `…/data_exports` | Create a data export |
| Conversations | `POST` | `…/data_exports/preview` | Preview conversation export |
| Conversations | `GET` | `…/data_exports/{id}` | View a data export |
| Conversations | `GET` | `…/data_exports/{id}/download` | Download an export |
| Conversations | `POST` | `…/data_exports/{id}/retry` | Retry a failed or stalled export |
| Conversation | `GET` | `/accounts/{account_id}/conversations/{conversation_id}/messages` | Get messages from a conversation |
| Conversation Assignments | `POST` | `…/conversations/{conversation_id}/assignments` | Assign Conversation ✅ |
| Messages | `GET` | `…/conversations/{conversation_id}/messages` | Get messages ✅ |
| Messages | `POST` | `…/conversations/{conversation_id}/messages` | Create New Message ✅ |
| Messages | `PATCH` | `…/conversations/{conversation_id}/messages/{message_id}` | Update message status |
| Messages | `DELETE` | `…/conversations/{conversation_id}/messages/{message_id}` | Delete a message |

## Conversations

### GET `/api/v1/accounts/{account_id}/conversations`
**Conversations List** · `conversationList` · etiqueta: Conversations · autenticação: userApiKey, userBearerAuth

> List all the conversations with pagination

| Parâmetro | Onde | Tipo | Obrig. | Descrição |
|---|---|---|---|---|
| `assignee_type` | query | string (`me`, `unassigned`, `all`, `assigned`) |  | Filter conversations by assignee type. |
| `status` | query | string (`all`, `open`, `resolved`, `pending`, `snoozed`) |  | Filter by conversation status. |
| `sort_by` | query | string (`last_activity_at_asc`, `last_activity_at_desc`, `last_message_at_desc`, `last_message_at_asc`, `created_at_asc`, `created_at_desc`, `priority_asc`, `priority_desc`, `waiting_since_asc`, `waiting_since_desc`, `priority_desc_created_at_asc`, `unread`) |  | Order conversations before pagination. Last message sorting requires the account feature and places conversations without public messages last. |
| `q` | query | string |  | Filters conversations with messages containing the search term |
| `inbox_id` | query | integer |  |  |
| `team_id` | query | integer |  |  |
| `labels` | query | lista de string |  |  |
| `page` | query | integer |  | paginate through conversations |

**Respostas:** `200` Success → `conversation_list` · `400` Bad Request Error → `bad_request_error`

### POST `/api/v1/accounts/{account_id}/conversations` ✅
**Create New Conversation** · `newConversation` · etiqueta: Conversations · autenticação: agentBotApiKey, agentBotBearerAuth, userApiKey, userBearerAuth

> Creating a conversation in chatwoot requires a source id. 
> 
>  Learn more about source_id: https://www.chatwoot.com/hc/user-guide/articles/1677839703-how-to-create-an-api-channel-inbox#send-messages-to-the-api-channel

**Corpo** (`application/json`, esquema `conversation_create_payload`, obrigatório):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `source_id` | string | sim | Conversation source id |
| `inbox_id` | integer |  | Id of inbox in which the conversation is created <br/> Allowed Inbox Types: Website, Phone, Api, Email |
| `contact_id` | integer |  | Contact Id for which conversation is created |
| `additional_attributes` | object |  | Lets you specify attributes like browser information |
| `custom_attributes` | object |  | The object to save custom attributes for conversation, accepts custom attributes key and value |
| `status` | string (`open`, `resolved`, `pending`) |  | Specify the conversation whether it's pending, open, closed |
| `assignee_id` | integer |  | Agent Id for assigning a conversation to an agent |
| `team_id` | integer |  | Team Id for assigning a conversation to a team\ |
| `snoozed_until` | string (date-time) |  | Snoozed until date time |
| `message` | object |  | The initial message to be sent to the conversation |
| `message.content` | string | sim | The content of the message |
| `message.template_params` | object |  | The template params for the message in case of whatsapp Channel |
| `message.template_params.name` | string |  | Name of the template |
| `message.template_params.category` | string |  | Category of the template |
| `message.template_params.language` | string |  | Language of the template |
| `message.template_params.processed_params` | object |  | The processed param values for template variables in template |

**Respostas:** `200` Success → object · `403` Access denied → `bad_request_error`

### POST `/api/v1/accounts/{account_id}/conversations/filter`
**Conversations Filter** · `conversationFilter` · etiqueta: Conversations · autenticação: userApiKey, userBearerAuth

> Filter conversations with custom filter options and pagination

| Parâmetro | Onde | Tipo | Obrig. | Descrição |
|---|---|---|---|---|
| `page` | query | number |  |  |
| `sort_by` | query | string (`last_activity_at_asc`, `last_activity_at_desc`, `last_message_at_desc`, `last_message_at_asc`, `created_at_asc`, `created_at_desc`, `priority_asc`, `priority_desc`, `waiting_since_asc`, `waiting_since_desc`, `priority_desc_created_at_asc`, `unread`) |  | Order conversations before pagination. Last message sorting requires the account feature and places conversations without public messages last. |

**Corpo** (`application/json`, esquema `inline`, obrigatório):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `payload` | lista de object |  |  |
| `payload[].attribute_key` | string |  | filter attribute name |
| `payload[].filter_operator` | string (`equal_to`, `not_equal_to`, `contains`, `does_not_contain`) |  | filter operator name |
| `payload[].values` | lista de string |  | array of the attribute values to filter |
| `payload[].timezone` | string |  | IANA timezone for created_at and last_activity_at date comparisons, including days_before. Omit to retain UTC behavior. Date-only custom attributes are not converted. |
| `payload[].query_operator` | string (`AND`, `OR`) |  | query operator name |

**Respostas:** `200` Success → `conversation_list` · `400` Bad Request Error → `bad_request_error`

### GET `/api/v1/accounts/{account_id}/conversations/meta`
**Get Conversation Counts** · `conversationListMeta` · etiqueta: Conversations · autenticação: userApiKey, userBearerAuth

> Get open, unassigned and all Conversation counts

| Parâmetro | Onde | Tipo | Obrig. | Descrição |
|---|---|---|---|---|
| `status` | query | string (`all`, `open`, `resolved`, `pending`, `snoozed`) |  | Filter by conversation status. |
| `q` | query | string |  | Filters conversations with messages containing the search term |
| `inbox_id` | query | integer |  |  |
| `team_id` | query | integer |  |  |
| `labels` | query | lista de string |  |  |

**Respostas:** `200` Success → object · `400` Bad Request Error → `bad_request_error`

### GET `/api/v1/accounts/{account_id}/conversations/{conversation_id}`
**Conversation Details** · `get-details-of-a-conversation` · etiqueta: Conversations · autenticação: agentBotBearerAuth, userApiKey, userBearerAuth

> Get all details regarding a conversation with all messages in the conversation

**Respostas:** `200` Success → `conversation_show` · `403` Access denied → `bad_request_error` · `404` Conversation not found → `bad_request_error`

### PATCH `/api/v1/accounts/{account_id}/conversations/{conversation_id}`
**Update Conversation** · `update-conversation` · etiqueta: Conversations · autenticação: agentBotApiKey, agentBotBearerAuth, userApiKey, userBearerAuth

> Update Conversation Attributes

**Corpo** (`application/json`, esquema `inline`, obrigatório):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `priority` | string/null (`urgent`, `high`, `medium`, `low`, `None`) |  | The priority of the conversation. Set to null to clear the priority. |
| `sla_policy_id` | number |  | The ID of the SLA policy (Available only in Enterprise edition) |

**Respostas:** `200` Success → `conversation` · `401` Unauthorized → `bad_request_error` · `404` Conversation not found → `bad_request_error` · `422` Validation error → object

### POST `/api/v1/accounts/{account_id}/conversations/{conversation_id}/custom_attributes`
**Update Custom Attributes** · `update-custom-attributes-of-a-conversation` · etiqueta: Conversations · autenticação: agentBotBearerAuth, userApiKey, userBearerAuth

> Updates the custom attributes of a conversation

**Corpo** (`application/json`, esquema `inline`, obrigatório):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `custom_attributes` | object | sim | The custom attributes to be set for the conversation |
| `merge` | boolean |  | When true, only the keys sent in `custom_attributes` are updated and the remaining keys are kept intact. When false (default), the whole custom attributes hash is replaced. Use the destroy_custom_attributes endpoint to remove keys. |

**Respostas:** `200` Success → object · `401` Unauthorized → `bad_request_error` · `404` Conversation not found → `bad_request_error`

### POST `/api/v1/accounts/{account_id}/conversations/{conversation_id}/destroy_custom_attributes`
**Destroy Custom Attributes** · `destroy-custom-attributes-of-a-conversation` · etiqueta: Conversations · autenticação: userApiKey, userBearerAuth

> Removes the given custom attribute keys from a conversation

**Corpo** (`application/json`, esquema `inline`, obrigatório):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `custom_attributes` | lista de string | sim | The list of custom attribute keys to remove from the conversation |

**Respostas:** `200` Success → object · `401` Unauthorized → `bad_request_error` · `404` Conversation not found → `bad_request_error`

### GET `/api/v1/accounts/{account_id}/conversations/{conversation_id}/labels` ✅
**List Labels** · `list-all-labels-of-a-conversation` · etiqueta: Conversations · autenticação: agentBotBearerAuth, userApiKey, userBearerAuth

> Lists all the labels of a conversation

**Respostas:** `200` Success → `conversation_labels` · `404` Conversation not found → `bad_request_error` · `401` Unauthorized → `bad_request_error`

### POST `/api/v1/accounts/{account_id}/conversations/{conversation_id}/labels` ✅
**Add Labels** · `conversation-add-labels` · etiqueta: Conversations · autenticação: agentBotBearerAuth, userApiKey, userBearerAuth

> Add labels to a conversation. Note that this API would overwrite the existing list of labels associated to the conversation.

**Corpo** (`application/json`, esquema `inline`, obrigatório):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `labels` | lista de string | sim | Array of labels (comma-separated strings) |

**Respostas:** `200` Success → `conversation_labels` · `404` Conversation not found → `bad_request_error` · `401` Unauthorized → `bad_request_error`

### GET `/api/v1/accounts/{account_id}/conversations/{conversation_id}/reporting_events`
**Conversation Reporting Events** · `get-conversation-reporting-events` · etiqueta: Conversations · autenticação: userApiKey, userBearerAuth

> Get reporting events for a specific conversation. This endpoint returns events such as first response time, resolution time, and other metrics for the conversation, sorted by creation time in ascending order.

**Respostas:** `200` Success → lista de `reporting_event` · `403` Access denied → `bad_request_error` · `404` Conversation not found → `bad_request_error`

### POST `/api/v1/accounts/{account_id}/conversations/{conversation_id}/toggle_priority`
**Toggle Priority** · `toggle-priority-of-a-conversation` · etiqueta: Conversations · autenticação: agentBotApiKey, agentBotBearerAuth, userApiKey, userBearerAuth

> Toggles the priority of conversation

**Corpo** (`application/json`, esquema `inline`):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `priority` | string/null (`urgent`, `high`, `medium`, `low`, `None`) |  | The priority of the conversation. Omit or set to null to clear the priority. |

**Respostas:** `200` Success · `401` Unauthorized → `bad_request_error` · `404` Conversation not found → `bad_request_error` · `422` Validation error → object

### POST `/api/v1/accounts/{account_id}/conversations/{conversation_id}/toggle_status`
**Toggle Status** · `toggle-status-of-a-conversation` · etiqueta: Conversations · autenticação: agentBotApiKey, agentBotBearerAuth, userApiKey, userBearerAuth

> Toggle the status of a conversation. Pass `status` to explicitly set the
> conversation state. Use `snoozed` along with `snoozed_until` to snooze a
> conversation until a specific time. If `snoozed_until` is omitted, the
> conversation is snoozed until the next reply from the contact. Regardless
> of the value provided, snoozed conversations always reopen on the next
> reply from the contact.

**Corpo** (`application/json`, esquema `inline`, obrigatório):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `status` | string (`open`, `resolved`, `pending`, `snoozed`) | sim | The status of the conversation |
| `snoozed_until` | number |  | When status is `snoozed`, schedule the reopen time as a Unix timestamp in seconds. If not provided, the conversation is snoozed until the next customer reply. The conversation always reopens when the customer replies. |

**Respostas:** `200` Success → object · `404` Conversation not found → `bad_request_error` · `401` Unauthorized → `bad_request_error`

### POST `/api/v1/accounts/{account_id}/conversations/{conversation_id}/toggle_typing_status`
**Toggle Typing Status** · `toggle-typing-status-of-a-conversation` · etiqueta: Conversations · autenticação: agentBotApiKey, agentBotBearerAuth, userApiKey, userBearerAuth

> Toggles the typing status for a conversation.

**Corpo** (`application/json`, esquema `inline`, obrigatório):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `typing_status` | string (`on`, `off`) | sim | Typing status to set. |
| `is_private` | boolean |  | Whether the typing event is for private notes. |

**Respostas:** `200` Success · `401` Unauthorized → `bad_request_error` · `404` Conversation not found → `bad_request_error`

### POST `/api/v1/accounts/{account_id}/conversations/{conversation_id}/update_last_seen`
**Update Last Seen** · `conversationUpdateLastSeen` · etiqueta: Conversations · autenticação: userApiKey, userBearerAuth

> Updates the last seen of the conversation so that conversations will have the bubbles in the agents screen

**Respostas:** `200` Success → `conversation_show` · `403` Access denied → `bad_request_error` · `404` Contact not found → `bad_request_error`

### GET `/api/v1/accounts/{account_id}/data_exports`
**List data exports** · `dataExportList` · etiqueta: Contacts, Conversations · autenticação: userApiKey, userBearerAuth

> List authorized entries. The active filter also reports account-wide capacity across both types.

| Parâmetro | Onde | Tipo | Obrig. | Descrição |
|---|---|---|---|---|
| `status` | query | string (`active`) |  |  |
| `before_id` | query | integer |  |  |

**Respostas:** `200` A page of export entries, newest ID first. → `data_export_page` · `401` Authentication or export permission required. · `422` Invalid export options.

### POST `/api/v1/accounts/{account_id}/data_exports`
**Create a data export** · `contactExportCreate` · etiqueta: Contacts, Conversations · autenticação: userApiKey, userBearerAuth

> Queue a private file. Contacts accept the existing flat body or defaults. Conversation exports require an administrator with Reports enabled.

**Corpo** (`application/json`, esquema `inline`):

**Respostas:** `200` Export entry. → `data_export` · `401` Authentication or export permission required. · `422` Invalid export options. · `409` Both account export slots are occupied. → `data_export_capacity_conflict`

### POST `/api/v1/accounts/{account_id}/data_exports/preview`
**Preview conversation export** · `conversationExportPreview` · etiqueta: Contacts, Conversations · autenticação: userApiKey, userBearerAuth

> Read up to five matching conversations with the chosen columns. Full message history affects the file format.

**Corpo** (`application/json`, esquema `conversation_export_options`, obrigatório):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `data_type` | string (`conversations`) | sim |  |
| `columns` | lista de string (`conversation_display_id`, `created_at`, `last_activity_at`, `last_resolved_at`, `inbox_name`, `team_name`, `assignee_name`, `contact_name`, `status`, `priority`, `labels`, `contact_id`…) |  | Ordered columns. The first must be conversation_display_id. Captain and SLA fields require the corresponding account feature. |
| `include_message_history` | boolean |  |  |
| `filters` | object |  | Combine fields with AND, choices inside a field with OR. Use none for an unset optional choice. Creation date bounds are UTC. |
| `filters.created_at` | object |  |  |
| `filters.created_at.gte` | string (date-time) |  |  |
| `filters.created_at.lt` | string (date-time) |  |  |
| `filters.inbox_ids` | lista de integer |  |  |
| `filters.assignee_ids` | lista de integer ou string (`none`) |  |  |
| `filters.team_ids` | lista de integer ou string (`none`) |  |  |
| `filters.label_ids` | lista de integer ou string (`none`) |  |  |
| `filters.statuses` | lista de string (`open`, `resolved`, `pending`, `snoozed`) |  |  |
| `filters.priorities` | lista de string (`urgent`, `high`, `medium`, `low`, `none`) |  |  |

**Respostas:** `200` Up to five matches in descending conversation ID order, as in the export file. → object · `401` Authentication or export permission required. · `422` Invalid export options.

### GET `/api/v1/accounts/{account_id}/data_exports/{id}`
**View a data export** · `dataExportShow` · etiqueta: Contacts, Conversations · autenticação: userApiKey, userBearerAuth

> Retrieve status, record counts, download availability and expiry.

**Respostas:** `200` Export entry. → `data_export` · `401` Authentication or export permission required. · `404` Export unavailable in this account.

### GET `/api/v1/accounts/{account_id}/data_exports/{id}/download`
**Download an export** · `dataExportDownload` · etiqueta: Contacts, Conversations · autenticação: userApiKey, userBearerAuth

> Get a private attachment URL valid for at most five minutes and capped at file expiry.

**Respostas:** `200` Authorized download. → object · `401` Authentication or export permission required. · `404` Export unavailable in this account.

### POST `/api/v1/accounts/{account_id}/data_exports/{id}/retry`
**Retry a failed or stalled export** · `dataExportRetry` · etiqueta: Contacts, Conversations · autenticação: userApiKey, userBearerAuth

> Re-evaluate the saved criteria on a new attempt of the same entry.

**Respostas:** `200` Export entry. → `data_export` · `401` Authentication or export permission required. · `404` Export unavailable in this account. · `409` The account is at capacity or this export cannot be retried. → `data_export_capacity_conflict` ou object

## Conversation

### GET `/accounts/{account_id}/conversations/{conversation_id}/messages`
**Get messages from a conversation** · `getConversationMessages` · etiqueta: Conversation · sem autenticação

> Returns all messages from a specific conversation

**Respostas:** `200` Success → `conversation_messages`

## Conversation Assignments

### POST `/api/v1/accounts/{account_id}/conversations/{conversation_id}/assignments` ✅
**Assign Conversation** · `assign-a-conversation` · etiqueta: Conversation Assignments · autenticação: agentBotApiKey, agentBotBearerAuth, userApiKey, userBearerAuth

> Assign a conversation to an agent or a team

**Corpo** (`application/json`, esquema `inline`, obrigatório):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `assignee_id` | number |  | Id of the assignee user |
| `team_id` | number |  | Id of the team. If the assignee_id is present, this param would be ignored |

**Respostas:** `200` Success → `user` · `401` Unauthorized → `bad_request_error` · `404` Conversation not found → `bad_request_error`

## Messages

### GET `/api/v1/accounts/{account_id}/conversations/{conversation_id}/messages` ✅
**Get messages** · `list-all-messages` · etiqueta: Messages · autenticação: userApiKey, userBearerAuth

> List all messages of a conversation

| Parâmetro | Onde | Tipo | Obrig. | Descrição |
|---|---|---|---|---|
| `after` | query | integer |  | Fetch messages after the message with this ID. Returns up to 100 messages in ascending order. |
| `before` | query | integer |  | Fetch messages before the message with this ID. Returns up to 20 messages in ascending order. |

**Respostas:** `200` Success → object · `404` Conversation not found → `bad_request_error` · `401` Unauthorized → `bad_request_error`

### POST `/api/v1/accounts/{account_id}/conversations/{conversation_id}/messages` ✅
**Create New Message** · `create-a-new-message-in-a-conversation` · etiqueta: Messages · autenticação: agentBotApiKey, agentBotBearerAuth, userApiKey, userBearerAuth

> Create a new message in the conversation.
> 
> Use `application/json` for text messages and `multipart/form-data` when the
> message includes file attachments.
> 
> ### Multipart attachment request
> 
> Send files with the `attachments[]` form field. `curl -F` sets the
> `multipart/form-data` content type and boundary automatically.
> 
> ```bash
> curl -X POST "https://app.chatwoot.com/api/v1/accounts/{account_id}/conversations/{conversation_id}/messages" \
>   -H "Authorization: Bearer <your-api-token>" \
>   -F "content=Here is the screenshot" \
>   -F "message_type=outgoing" \
>   -F "private=false" \
>   -F "attachments[]=@/path/to/screenshot.png"
> ```
> 
> ### Replying to a message
> 
> Set `content_attributes.in_reply_to` to a Chatwoot message ID in this conversation,
> or `content_attributes.in_reply_to_external_id` to its `source_id`.
> Chatwoot resolves the other reference and displays the quoted message.
> 
> ```json
> {
>   "content": "Yes, that one is in stock",
>   "content_attributes": {
>     "in_reply_to_external_id": "external-message-123"
>   }
> }
> ```
> 
> ## WhatsApp Template Messages
> 
> For WhatsApp channels, you can send structured template messages using the `template_params` field. 
> Templates must be pre-approved in WhatsApp Business Manager.
> 
> By default, `content` is treated as the already-rendered transcript text for
> compatibility with existing API and mobile clients. To submit the original
> template body instead, set `template_params.content_mode` to `raw_template`;
> Chatwoot will substitute `processed_params.body` before saving the transcript.
> 
> ### Example Templates
> 
> **Text with Image Header:**
> ```json
> {
>   "content": "Hi your order 121212 is confirmed. Please wait for further updates",
>   "template_params": {
>     "name": "order_confirmation",
>     "category": "MARKETING",
>     "language": "en",
>     "processed_params": {
>       "body": {
>         "1": "121212"
>       },
>       "header": {
>         "media_url": "https://picsum.photos/200/300",
>         "media_type": "image"
>       }
>     }
>   }
> }
> ```
> 
> **Text with Copy Code Button:**
> ```json
> {
>   "content": "Special offer! Get 30% off your next purchase. Use the code below",
>   "template_params": {
>     "name": "discount_coupon",
>     "category": "MARKETING",
>     "language": "en",
>     "processed_params": {
>       "body": {
>         "discount_percentage": "30"
>       },
>       "buttons": [{
>         "type": "copy_code",
>         "parameter": "SAVE20"
>       }]
>     }
>   }
> }
> ```

**Corpo** (`application/json`, esquema `conversation_message_create_payload`, obrigatório):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `content` | string | sim | The content of the message |
| `message_type` | string (`outgoing`, `incoming`) |  | The type of the message |
| `private` | boolean |  | Flag to identify if it is a private note |
| `content_type` | string (`text`, `input_email`, `cards`, `input_select`, `form`, `article`) |  | Content type of the message |
| `content_attributes` | object |  | Attributes based on the content type. For `input_select`, provide an `items` array with `title`, `value`, and optional `description`. WhatsApp list messages use `description` as the row subtitle when present. For replies, set `in_reply_to` to a Chatwoot messa… |
| `source_id` | string |  | External message ID, returned as `source_id`. Use it with `content_attributes.in_reply_to_external_id` to reference this message in a reply. |
| `sender_type` | string (`AgentBot`) |  | Use `AgentBot` with `sender_id` to send an outgoing message as that bot. |
| `sender_id` | integer |  | Agent bot ID when `sender_type` is `AgentBot`. |
| `echo_id` | string |  | Client-generated ID returned in the response and real-time event to match an optimistic message. |
| `campaign_id` | integer |  | The campaign id to which the message belongs |
| `template_params` | object |  | WhatsApp template parameters for sending structured messages |
| `template_params.name` | string | sim | Name of the WhatsApp template (must be approved in WhatsApp Business Manager) |
| `template_params.category` | string (`UTILITY`, `MARKETING`, `SHIPPING_UPDATE`, `TICKET_UPDATE`, `ISSUE_RESOLUTION`) | sim | Category of the template |
| `template_params.language` | string | sim | Language code of the template (BCP 47 format) |
| `template_params.content_mode` | string (`raw_template`, `rendered`) |  | Format of the top-level `content` field. Existing clients may send rendered content or omit this field. Set this to `raw_template` only when `content` contains the original template body placeholders. |
| `template_params.processed_params` | object | sim | Processed template parameters organized by component type |
| `template_params.processed_params.body` | object |  | Body component parameters with variable placeholders |
| `template_params.processed_params.header` | object |  | Header component parameters for media templates |
| `template_params.processed_params.buttons` | lista de object |  | Button component parameters for interactive templates |

**Corpo** (`multipart/form-data`, esquema `inline`, obrigatório):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `content` | string |  | The content of the message |
| `message_type` | string (`outgoing`, `incoming`) |  | The type of the message |
| `private` | boolean |  | Flag to identify if it is a private note |
| `content_type` | string (`text`, `input_email`, `cards`, `input_select`, `form`, `article`) |  | Content type of the message |
| `content_attributes` | object |  | Attributes based on the content type |
| `attachments[]` | lista de string (binary) |  | Files to attach to the message |

Exemplo (`multipart/form-data`):
```json
{
  "content": "Here is the screenshot",
  "message_type": "outgoing",
  "private": false,
  "attachments[]": [
    "screenshot.png"
  ]
}
```

**Respostas:** `200` Success → `generic_id` + `message` · `404` Conversation not found → `bad_request_error` · `403` Access denied → `bad_request_error`

### PATCH `/api/v1/accounts/{account_id}/conversations/{conversation_id}/messages/{message_id}`
**Update message status** · `update-message-status` · etiqueta: Messages · autenticação: userApiKey, userBearerAuth

> Updates the delivery status of a single message. Available only for messages in
> API channel inboxes, where your own system is responsible for delivering messages
> and reporting what happened. Use this to push `sent`, `delivered`, and `read`
> receipts into Chatwoot, for example, to mark an agent's message as read when the
> end user views it in your client, so the agent sees the read indicator on the
> message.
> 
> A message already marked `read` cannot be moved back to `delivered`. When
> reporting a failure, include `external_error` with the reason, which is shown to
> the agent along with the failed indicator.

**Corpo** (`application/json`, esquema `inline`, obrigatório):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `status` | string (`sent`, `delivered`, `read`, `failed`) | sim | The new status of the message |
| `external_error` | string |  | Error description, stored only when status is failed |

**Respostas:** `200` Success → `generic_id` + `message` · `401` Unauthorized → `bad_request_error` · `403` The message does not belong to an API channel inbox → `bad_request_error` · `404` The message or conversation does not exist in the account → `bad_request_error`

### DELETE `/api/v1/accounts/{account_id}/conversations/{conversation_id}/messages/{message_id}`
**Delete a message** · `delete-a-message` · etiqueta: Messages · autenticação: userApiKey, userBearerAuth

> Delete a message and it's attachments from the conversation.

**Respostas:** `200` Success · `401` Unauthorized → `bad_request_error` · `404` The message or conversation does not exist in the account → `bad_request_error`

## Ver também

[[000 - INTERLEADS (indice)]] · [[ILD - Como Chamar a API]] · [[ILD - API - Esquemas]] · [[ILD - Conta Domoby]]
