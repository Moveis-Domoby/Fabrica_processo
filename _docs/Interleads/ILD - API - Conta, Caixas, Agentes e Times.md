---
titulo: "Interleads — Conta, perfil, agentes, times, caixas de entrada, etiquetas, respostas prontas e robôs da conta"
tipo: referencia
data: 2026-12-10
atualizado: 2026-12-10
origem: "especificação OpenAPI oficial do Chatwoot (repositório chatwoot/chatwoot, pasta swagger/, commit d5c8c83), gerada por script; a Interleads roda sobre o Chatwoot"
tags: [interleads, api, chatwoot, referencia, account, profile, agents]
---

# 📘 ILD - API - Conta, Caixas, Agentes e Times

> [!info] De onde vem e como ler
> **Gerada da especificação oficial do Chatwoot** (a base da Interleads), não escrita à mão. Fonte: `chatwoot/chatwoot`, pasta `swagger/`, commit `d5c8c83` (versão 4.20.3 do Chatwoot, de 2026-12-10). A nossa instância diz `5.6.0` em `GET /api` — é a numeração da própria Interleads por cima do Chatwoot. Rotas que a Interleads acrescentou estão em [[ILD - Recursos Proprios da Interleads]].
> - **Na conta da Domoby, `{account_id}` = `48`.** Base: `https://appchat01.interleads.chat`.
> - Autenticação, paginação e erros: [[ILD - Como Chamar a API]]. Ids da nossa conta: [[ILD - Conta Domoby]].
> - Os esquemas citados (`contact`, `conversation`…) estão em [[ILD - API - Esquemas]].
> - Textos das rotas em inglês, como na fonte. ✅ = rota que a plataforma já usa e foi provada na conta 48 (09/12/2026).


**O que tem aqui:** dados da conta e do perfil do dono do token; agentes; times e membros; caixas de entrada (de onde saem os modelos do WhatsApp: `GET /inboxes/{id}` traz `message_templates`); etiquetas da conta; respostas prontas; robôs.

## Sumário

`…` = `/api/v1/accounts/{account_id}`.

| Grupo | Método | Rota | O que faz |
|---|---|---|---|
| Account | `GET` | `…` | Get account details |
| Account | `PATCH` | `…` | Update account |
| Profile | `GET` | `/api/v1/profile` | Fetch user profile |
| Profile | `PUT` | `/api/v1/profile` | Update user profile |
| Agents | `GET` | `…/agents` | List Agents in Account ✅ |
| Agents | `POST` | `…/agents` | Add a New Agent |
| Agents | `PATCH` | `…/agents/{id}` | Update Agent in Account |
| Agents | `DELETE` | `…/agents/{id}` | Remove an Agent from Account |
| Teams | `GET` | `…/teams` | List all teams ✅ |
| Teams | `POST` | `…/teams` | Create a team |
| Teams | `GET` | `…/teams/{team_id}` | Get a team details |
| Teams | `PATCH` | `…/teams/{team_id}` | Update a team |
| Teams | `DELETE` | `…/teams/{team_id}` | Delete a team |
| Teams | `GET` | `…/teams/{team_id}/team_members` | List Agents in Team |
| Teams | `POST` | `…/teams/{team_id}/team_members` | Add a New Agent |
| Teams | `PATCH` | `…/teams/{team_id}/team_members` | Update Agents in Team |
| Teams | `DELETE` | `…/teams/{team_id}/team_members` | Remove an Agent from Team |
| Inboxes | `GET` | `…/branded_email_layout` | Get account branded email layout |
| Inboxes | `PATCH` | `…/branded_email_layout` | Update account branded email layout |
| Inboxes | `POST` | `…/inbox_members` | Add a New Agent |
| Inboxes | `PATCH` | `…/inbox_members` | Update Agents in Inbox |
| Inboxes | `DELETE` | `…/inbox_members` | Remove an Agent from Inbox |
| Inboxes | `GET` | `…/inbox_members/{inbox_id}` | List Agents in Inbox |
| Inboxes | `GET` | `…/inboxes` | List all inboxes |
| Inboxes | `POST` | `…/inboxes` | Create an inbox |
| Inboxes | `GET` | `…/inboxes/{id}` | Get an inbox ✅ |
| Inboxes | `PATCH` | `…/inboxes/{id}` | Update Inbox |
| Inboxes | `GET` | `…/inboxes/{id}/agent_bot` | Show Inbox Agent Bot |
| Inboxes | `GET` | `…/inboxes/{id}/message_templates` | List WhatsApp message templates |
| Inboxes | `POST` | `…/inboxes/{id}/set_agent_bot` | Add or remove agent bot |
| Inbox API | `GET` | `/public/api/v1/inboxes/{inbox_identifier}` | Inbox details |
| Labels | `GET` | `…/labels` | List all labels ✅ |
| Labels | `POST` | `…/labels` | Create a label |
| Labels | `GET` | `…/labels/{id}` | Get a label |
| Labels | `PATCH` | `…/labels/{id}` | Update a label |
| Labels | `DELETE` | `…/labels/{id}` | Delete a label |
| Canned Responses | `GET` | `…/canned_responses` | List all Canned Responses in an Account |
| Canned Responses | `POST` | `…/canned_responses` | Add a New Canned Response |
| Canned Responses | `PATCH` | `…/canned_responses/{id}` | Update Canned Response in Account |
| Canned Responses | `DELETE` | `…/canned_responses/{id}` | Remove a Canned Response from Account |
| Account AgentBots | `GET` | `…/agent_bots` | List all AgentBots |
| Account AgentBots | `POST` | `…/agent_bots` | Create an Agent Bot |
| Account AgentBots | `GET` | `…/agent_bots/{id}` | Get an agent bot details |
| Account AgentBots | `PATCH` | `…/agent_bots/{id}` | Update an agent bot |
| Account AgentBots | `DELETE` | `…/agent_bots/{id}` | Delete an AgentBot |

## Account

### GET `/api/v1/accounts/{account_id}`
**Get account details** · `get-account-details` · etiqueta: Account · autenticação: userApiKey, userBearerAuth

> Get the details of the current account

| Parâmetro | Onde | Tipo | Obrig. | Descrição |
|---|---|---|---|---|
| `account_id` | path | integer | sim | The numeric ID of the account |

**Respostas:** `200` Success → `account_show_response` · `401` Unauthorized → `bad_request_error` · `404` Account not found → `bad_request_error`

### PATCH `/api/v1/accounts/{account_id}`
**Update account** · `update-account` · etiqueta: Account · autenticação: userApiKey, userBearerAuth

> Update account details, settings, and custom attributes

| Parâmetro | Onde | Tipo | Obrig. | Descrição |
|---|---|---|---|---|
| `account_id` | path | integer | sim | The numeric ID of the account |

**Corpo** (`application/json`, esquema `account_update_payload`, obrigatório):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `name` | string |  | Name of the account |
| `locale` | string |  | The locale of the account |
| `domain` | string |  | The domain of the account |
| `support_email` | string |  | The support email of the account |
| `auto_resolve_after` | integer/null |  | Auto resolve conversations after specified minutes |
| `auto_resolve_message` | string/null |  | Message to send when auto resolving |
| `auto_resolve_ignore_waiting` | boolean/null |  | Whether to ignore waiting conversations for auto resolve |
| `industry` | string |  | Industry type |
| `company_size` | string |  | Company size |
| `timezone` | string |  | Account timezone |

**Corpo** (`application/x-www-form-urlencoded`, esquema `account_update_payload`, obrigatório):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `name` | string |  | Name of the account |
| `locale` | string |  | The locale of the account |
| `domain` | string |  | The domain of the account |
| `support_email` | string |  | The support email of the account |
| `auto_resolve_after` | integer/null |  | Auto resolve conversations after specified minutes |
| `auto_resolve_message` | string/null |  | Message to send when auto resolving |
| `auto_resolve_ignore_waiting` | boolean/null |  | Whether to ignore waiting conversations for auto resolve |
| `industry` | string |  | Industry type |
| `company_size` | string |  | Company size |
| `timezone` | string |  | Account timezone |

**Respostas:** `200` Success → `account_detail` · `401` Unauthorized (requires administrator role) → `bad_request_error` · `404` Account not found → `bad_request_error` · `422` Validation error → `bad_request_error`

## Profile

### GET `/api/v1/profile`
**Fetch user profile** · `fetchProfile` · etiqueta: Profile · autenticação: userApiKey, userBearerAuth

> Get the user profile details

**Respostas:** `200` Success → `user` · `401` Unauthorized → `bad_request_error`

### PUT `/api/v1/profile`
**Update user profile** · `updateProfile` · etiqueta: Profile · autenticação: userApiKey, userBearerAuth

> Update the user profile details

**Corpo** (`application/json`, esquema `inline`, obrigatório):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `profile` | object | sim |  |
| `profile.name` | string |  |  |
| `profile.email` | string |  |  |
| `profile.display_name` | string |  |  |
| `profile.message_signature` | string |  |  |
| `profile.phone_number` | string |  |  |
| `profile.current_password` | string |  |  |
| `profile.password` | string |  |  |
| `profile.password_confirmation` | string |  |  |
| `profile.ui_settings` | object |  |  |

**Corpo** (`multipart/form-data`, esquema `inline`, obrigatório):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `profile` | object | sim |  |
| `profile.name` | string |  |  |
| `profile.email` | string |  |  |
| `profile.display_name` | string |  |  |
| `profile.message_signature` | string |  |  |
| `profile.phone_number` | string |  |  |
| `profile.current_password` | string |  |  |
| `profile.password` | string |  |  |
| `profile.password_confirmation` | string |  |  |
| `profile.avatar` | string (binary) |  |  |
| `profile.ui_settings` | object |  |  |

**Respostas:** `200` Success → `user` · `401` Unauthorized

## Agents

### GET `/api/v1/accounts/{account_id}/agents` ✅
**List Agents in Account** · `get-account-agents` · etiqueta: Agents · autenticação: userApiKey, userBearerAuth

> Get Details of Agents in an Account

**Respostas:** `200` Success → lista de `agent` · `403` Access denied → `bad_request_error`

### POST `/api/v1/accounts/{account_id}/agents`
**Add a New Agent** · `add-new-agent-to-account` · etiqueta: Agents · autenticação: userApiKey, userBearerAuth

> Add a new Agent to Account

**Corpo** (`application/json`, esquema `agent_create_payload`, obrigatório):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `name` | string | sim | Full Name of the agent |
| `email` | string | sim | Email of the Agent |
| `role` | string (`agent`, `administrator`) | sim | Whether its administrator or agent |
| `availability` | string (`online`, `busy`, `offline`) |  | The configured availability of the agent. |
| `auto_offline` | boolean |  | Whether the agent is automatically marked offline when they are away. |

**Respostas:** `200` Success → `agent` · `403` Access denied → `bad_request_error`

### PATCH `/api/v1/accounts/{account_id}/agents/{id}`
**Update Agent in Account** · `update-agent-in-account` · etiqueta: Agents · autenticação: userApiKey, userBearerAuth

> Update an Agent in Account

| Parâmetro | Onde | Tipo | Obrig. | Descrição |
|---|---|---|---|---|
| `id` | path | integer | sim | The ID of the agent to be updated. |

**Corpo** (`application/json`, esquema `agent_update_payload`, obrigatório):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `role` | string (`agent`, `administrator`) | sim | Whether its administrator or agent |
| `availability` | string (`online`, `busy`, `offline`) |  | The configured availability of the agent. |
| `auto_offline` | boolean |  | Whether the agent is automatically marked offline when they are away. |

**Respostas:** `200` Success → `agent` · `404` Agent not found → `bad_request_error` · `403` Access denied → `bad_request_error`

### DELETE `/api/v1/accounts/{account_id}/agents/{id}`
**Remove an Agent from Account** · `delete-agent-from-account` · etiqueta: Agents · autenticação: userApiKey, userBearerAuth

> Remove an Agent from Account

| Parâmetro | Onde | Tipo | Obrig. | Descrição |
|---|---|---|---|---|
| `id` | path | integer | sim | The ID of the agent to be deleted. |

**Respostas:** `200` Success · `404` Agent not found → `bad_request_error` · `403` Access denied → `bad_request_error`

## Teams

### GET `/api/v1/accounts/{account_id}/teams` ✅
**List all teams** · `list-all-teams` · etiqueta: Teams · autenticação: userApiKey, userBearerAuth

> List all teams available in the current account

**Respostas:** `200` Success → lista de `team` · `401` Unauthorized → `bad_request_error`

### POST `/api/v1/accounts/{account_id}/teams`
**Create a team** · `create-a-team` · etiqueta: Teams · autenticação: userApiKey, userBearerAuth

> Create a team in the account

| Parâmetro | Onde | Tipo | Obrig. | Descrição |
|---|---|---|---|---|
| `account_id` | path | integer | sim | The numeric ID of the account |

**Corpo** (`application/json`, esquema `team_create_update_payload`, obrigatório):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `name` | string |  | The name of the team |
| `description` | string |  | The description of the team |
| `allow_auto_assign` | boolean |  | If this setting is turned on, the system would automatically assign the conversation to an agent in the team while assigning the conversation to a team |
| `icon` | string |  | An emoji or icon shown next to the team |
| `icon_color` | string |  | The color used for the team icon |

**Respostas:** `200` Success → `team` · `401` Unauthorized → `bad_request_error`

### GET `/api/v1/accounts/{account_id}/teams/{team_id}`
**Get a team details** · `get-details-of-a-single-team` · etiqueta: Teams · autenticação: userApiKey, userBearerAuth

> Get the details of a team in the account

**Respostas:** `200` Success → `team` · `401` Unauthorized → `bad_request_error` · `404` The given team ID does not exist in the account → `bad_request_error`

### PATCH `/api/v1/accounts/{account_id}/teams/{team_id}`
**Update a team** · `update-a-team` · etiqueta: Teams · autenticação: userApiKey, userBearerAuth

> Update a team's attributes

**Corpo** (`application/json`, esquema `team_create_update_payload`, obrigatório):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `name` | string |  | The name of the team |
| `description` | string |  | The description of the team |
| `allow_auto_assign` | boolean |  | If this setting is turned on, the system would automatically assign the conversation to an agent in the team while assigning the conversation to a team |
| `icon` | string |  | An emoji or icon shown next to the team |
| `icon_color` | string |  | The color used for the team icon |

**Respostas:** `200` Success → `team` · `401` Unauthorized → `bad_request_error`

### DELETE `/api/v1/accounts/{account_id}/teams/{team_id}`
**Delete a team** · `delete-a-team` · etiqueta: Teams · autenticação: userApiKey, userBearerAuth

> Delete a team from the account

**Respostas:** `200` Success · `401` Unauthorized → `bad_request_error` · `404` The team does not exist in the account → `bad_request_error`

### GET `/api/v1/accounts/{account_id}/teams/{team_id}/team_members`
**List Agents in Team** · `get-team-members` · etiqueta: Teams · autenticação: userApiKey, userBearerAuth

> Get Details of Agents in an Team

| Parâmetro | Onde | Tipo | Obrig. | Descrição |
|---|---|---|---|---|
| `account_id` | path | integer | sim | The numeric ID of the account |
| `team_id` | path | integer | sim | The ID of the team to be updated |

**Respostas:** `200` Success → lista de `agent` · `403` Access denied → `bad_request_error` · `404` Team not found → `bad_request_error`

### POST `/api/v1/accounts/{account_id}/teams/{team_id}/team_members`
**Add a New Agent** · `add-new-agent-to-team` · etiqueta: Teams · autenticação: userApiKey, userBearerAuth

> Add a new Agent to Team

**Corpo** (`application/json`, esquema `inline`, obrigatório):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `user_ids` | lista de integer | sim | IDs of users to be added to the team |

**Respostas:** `200` Success → lista de `agent` · `403` Access denied → `bad_request_error` · `404` Team not found → `bad_request_error` · `422` User must exist → `bad_request_error`

### PATCH `/api/v1/accounts/{account_id}/teams/{team_id}/team_members`
**Update Agents in Team** · `update-agents-in-team` · etiqueta: Teams · autenticação: userApiKey, userBearerAuth

> All agents except the one passed in params will be removed

**Corpo** (`application/json`, esquema `inline`, obrigatório):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `user_ids` | lista de integer | sim | IDs of users to be added to the team |

**Respostas:** `200` Success → lista de `agent` · `403` Access denied → `bad_request_error` · `404` Team not found → `bad_request_error` · `422` User must exist → `bad_request_error`

### DELETE `/api/v1/accounts/{account_id}/teams/{team_id}/team_members`
**Remove an Agent from Team** · `delete-agent-in-team` · etiqueta: Teams · autenticação: userApiKey, userBearerAuth

> Remove an Agent from Team

**Corpo** (`application/json`, esquema `inline`, obrigatório):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `user_ids` | lista de integer | sim | IDs of users to be deleted from the team |

**Respostas:** `200` Success · `403` Access denied → `bad_request_error` · `404` Team not found → `bad_request_error` · `422` User must exist → `bad_request_error`

## Inboxes

### GET `/api/v1/accounts/{account_id}/branded_email_layout`
**Get account branded email layout** · `getAccountBrandedEmailLayout` · etiqueta: Inboxes · autenticação: userApiKey, userBearerAuth

> Get the account-scoped Liquid HTML layout used as the fallback for branded email replies.

| Parâmetro | Onde | Tipo | Obrig. | Descrição |
|---|---|---|---|---|
| `account_id` | path | integer | sim | The numeric ID of the account |

**Respostas:** `200` Success → `branded_email_layout` · `401` Unauthorized → `bad_request_error`

### PATCH `/api/v1/accounts/{account_id}/branded_email_layout`
**Update account branded email layout** · `updateAccountBrandedEmailLayout` · etiqueta: Inboxes · autenticação: userApiKey, userBearerAuth

> Update or clear the account-scoped Liquid HTML layout used as the fallback for branded email replies.

| Parâmetro | Onde | Tipo | Obrig. | Descrição |
|---|---|---|---|---|
| `account_id` | path | integer | sim | The numeric ID of the account |

**Corpo** (`application/json`, esquema `account_branded_email_layout_payload`, obrigatório):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `branded_email_layout` | string/null |  | Account-scoped Liquid HTML layout for branded email replies. Maximum length is 262,144 characters. Blank or null removes the account override. |

**Respostas:** `200` Success → `branded_email_layout` · `401` Unauthorized → `bad_request_error` · `422` Validation failed → `bad_request_error`

### POST `/api/v1/accounts/{account_id}/inbox_members`
**Add a New Agent** · `add-new-agent-to-inbox` · etiqueta: Inboxes · autenticação: userApiKey, userBearerAuth

> Add a new Agent to Inbox

**Corpo** (`application/json`, esquema `inline`, obrigatório):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `inbox_id` | integer | sim | The ID of the inbox |
| `user_ids` | lista de integer | sim | IDs of users to be added to the inbox |

**Respostas:** `200` Success → object · `404` Inbox not found → `bad_request_error` · `403` Access denied → `bad_request_error` · `422` User must exist → `bad_request_error`

### PATCH `/api/v1/accounts/{account_id}/inbox_members`
**Update Agents in Inbox** · `update-agents-in-inbox` · etiqueta: Inboxes · autenticação: userApiKey, userBearerAuth

> All agents except the one passed in params will be removed

**Corpo** (`application/json`, esquema `inline`, obrigatório):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `inbox_id` | string | sim | The ID of the inbox |
| `user_ids` | lista de integer | sim | IDs of users to be added to the inbox |

**Respostas:** `200` Success → object · `404` Inbox not found → `bad_request_error` · `403` Access denied → `bad_request_error` · `422` User must exist → `bad_request_error`

### DELETE `/api/v1/accounts/{account_id}/inbox_members`
**Remove an Agent from Inbox** · `delete-agent-in-inbox` · etiqueta: Inboxes · autenticação: userApiKey, userBearerAuth

> Remove an Agent from Inbox

**Corpo** (`application/json`, esquema `inline`, obrigatório):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `inbox_id` | string | sim | The ID of the inbox |
| `user_ids` | lista de integer | sim | IDs of users to be deleted from the inbox |

**Respostas:** `200` Success · `404` Inbox not found → `bad_request_error` · `403` Access denied → `bad_request_error` · `422` User must exist → `bad_request_error`

### GET `/api/v1/accounts/{account_id}/inbox_members/{inbox_id}`
**List Agents in Inbox** · `get-inbox-members` · etiqueta: Inboxes · autenticação: userApiKey, userBearerAuth

> Get Details of Agents in an Inbox

| Parâmetro | Onde | Tipo | Obrig. | Descrição |
|---|---|---|---|---|
| `inbox_id` | path | integer | sim | The ID of the Inbox |

**Respostas:** `200` Success → object · `404` Inbox not found → `bad_request_error` · `403` Access denied → `bad_request_error`

### GET `/api/v1/accounts/{account_id}/inboxes`
**List all inboxes** · `listAllInboxes` · etiqueta: Inboxes · autenticação: userApiKey, userBearerAuth

> List all inboxes available in the current account

| Parâmetro | Onde | Tipo | Obrig. | Descrição |
|---|---|---|---|---|
| `account_id` | path | integer | sim | The numeric ID of the account |

**Respostas:** `200` Success → object · `404` Inbox not found → `bad_request_error` · `403` Access denied → `bad_request_error`

### POST `/api/v1/accounts/{account_id}/inboxes`
**Create an inbox** · `inboxCreation` · etiqueta: Inboxes · autenticação: userApiKey, userBearerAuth

> You can create more than one website inbox in each account

| Parâmetro | Onde | Tipo | Obrig. | Descrição |
|---|---|---|---|---|
| `account_id` | path | integer | sim | The numeric ID of the account |

**Corpo** (`application/json`, esquema `inbox_create_payload`, obrigatório):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `name` | string |  | The name of the inbox. |
| `avatar` | string (binary) |  | Image file for avatar. |
| `greeting_enabled` | boolean |  | Enable greeting message. |
| `greeting_message` | string |  | Greeting message to send when greeting messages are enabled. |
| `enable_email_collect` | boolean |  | Enable email collection. Available for: `Website` |
| `csat_survey_enabled` | boolean |  | Enable CSAT survey. |
| `csat_config` | object |  | CSAT survey configuration. |
| `csat_config.response_window_days` | integer |  | Number of elapsed days after the survey is sent during which responses and changes are accepted. Applies to outstanding surveys too. |
| `csat_config.display_type` | string (`emoji`, `star`) |  | Display style for the CSAT survey. |
| `csat_config.message` | string |  | Message shown with the CSAT survey. |
| `csat_config.button_text` | string |  | Text shown on the CSAT survey button. |
| `csat_config.language` | string |  | Language code for the CSAT survey. |
| `csat_config.survey_rules` | object |  | Rules that decide when to show the CSAT survey. |
| `csat_config.survey_rules.operator` | string |  |  |
| `csat_config.survey_rules.values` | lista de string |  |  |
| `enable_auto_assignment` | boolean |  | Enable Auto Assignment. |
| `working_hours_enabled` | boolean |  | Enable working hours. |
| `out_of_office_message` | string |  | Out of office message to send outside working hours. |
| `timezone` | string |  | Timezone of the inbox. |
| `allow_messages_after_resolved` | boolean |  | Allow messages after conversation is resolved. Available for: `Website` |
| `lock_to_single_conversation` | boolean |  | Lock contact messages to a single active conversation. Available for: `API` `LINE` `Telegram` `WhatsApp` `SMS` |
| `portal_id` | integer |  | Id of the help center portal to attach to the inbox. |
| `sender_name_type` | string (`friendly`, `professional`) |  | Sender name type for outbound email replies. Available for: `Website` `Email` |
| `business_name` | string |  | Business name for outbound email replies. Available for: `Website` `Email` |
| `channel` | `inbox_create_web_widget_channel_payload` ou `inbox_create_api_channel_payload` ou `inbox_create_email_channel_payload` ou `inbox_create_line_channel_payload` ou `inbox_create_telegram_channel_payload` ou `inbox_create_whatsapp_channel_payload` ou `inbox_create_sms_channel_payload` |  |  |

**Respostas:** `200` Success → `inbox` · `404` Inbox not found → `bad_request_error` · `403` Access denied → `bad_request_error`

### GET `/api/v1/accounts/{account_id}/inboxes/{id}` ✅
**Get an inbox** · `GetInbox` · etiqueta: Inboxes · autenticação: userApiKey, userBearerAuth

> Get an inbox available in the current account

| Parâmetro | Onde | Tipo | Obrig. | Descrição |
|---|---|---|---|---|
| `account_id` | path | integer | sim | The numeric ID of the account |
| `id` | path | number | sim | ID of the inbox |

**Respostas:** `200` Success → `inbox` · `404` Inbox not found → `bad_request_error` · `403` Access denied → `bad_request_error`

### PATCH `/api/v1/accounts/{account_id}/inboxes/{id}`
**Update Inbox** · `updateInbox` · etiqueta: Inboxes · autenticação: userApiKey, userBearerAuth

> Update an existing inbox

| Parâmetro | Onde | Tipo | Obrig. | Descrição |
|---|---|---|---|---|
| `account_id` | path | integer | sim | The numeric ID of the account |
| `id` | path | number | sim | ID of the inbox |

**Corpo** (`application/json`, esquema `inbox_update_payload`, obrigatório):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `name` | string |  | The name of the inbox. |
| `avatar` | string (binary) |  | Image file for avatar. |
| `greeting_enabled` | boolean |  | Enable greeting message. |
| `greeting_message` | string |  | Greeting message to send when greeting messages are enabled. |
| `enable_email_collect` | boolean |  | Enable email collection. Available for: `Website` |
| `csat_survey_enabled` | boolean |  | Enable CSAT survey. |
| `csat_config` | object |  | CSAT survey configuration. |
| `csat_config.response_window_days` | integer |  | Number of elapsed days after the survey is sent during which responses and changes are accepted. Applies to outstanding surveys too. |
| `csat_config.display_type` | string (`emoji`, `star`) |  | Display style for the CSAT survey. |
| `csat_config.message` | string |  | Message shown with the CSAT survey. |
| `csat_config.button_text` | string |  | Text shown on the CSAT survey button. |
| `csat_config.language` | string |  | Language code for the CSAT survey. |
| `csat_config.survey_rules` | object |  | Rules that decide when to show the CSAT survey. |
| `csat_config.survey_rules.operator` | string |  |  |
| `csat_config.survey_rules.values` | lista de string |  |  |
| `enable_auto_assignment` | boolean |  | Enable Auto Assignment. |
| `working_hours_enabled` | boolean |  | Enable working hours. |
| `out_of_office_message` | string |  | Out of office message to send outside working hours. |
| `timezone` | string |  | Timezone of the inbox. |
| `allow_messages_after_resolved` | boolean |  | Allow messages after conversation is resolved. Available for: `Website` |
| `lock_to_single_conversation` | boolean |  | Lock contact messages to a single active conversation. Available for: `API` `LINE` `Telegram` `WhatsApp` `SMS` |
| `portal_id` | integer |  | Id of the help center portal to attach to the inbox. |
| `sender_name_type` | string (`friendly`, `professional`) |  | Sender name type for outbound email replies. Available for: `Website` `Email` |
| `business_name` | string |  | Business name for outbound email replies. Available for: `Website` `Email` |
| `branded_email_layout` | string/null |  | Liquid HTML layout for outbound email replies. Must include `{{ content_for_layout }}` and be 262,144 characters or shorter. Available for: `Email` |
| `channel` | `inbox_update_web_widget_channel_payload` ou `inbox_update_api_channel_payload` ou `inbox_update_email_channel_payload` ou `inbox_update_line_channel_payload` ou `inbox_update_telegram_channel_payload` ou `inbox_update_whatsapp_channel_payload` ou `inbox_update_sms_channel_payload` |  |  |

**Respostas:** `200` Success → `inbox` · `404` Inbox not found → `bad_request_error` · `403` Access denied → `bad_request_error`

### GET `/api/v1/accounts/{account_id}/inboxes/{id}/agent_bot`
**Show Inbox Agent Bot** · `getInboxAgentBot` · etiqueta: Inboxes · autenticação: userApiKey, userBearerAuth

> See if an agent bot is associated to the Inbox

| Parâmetro | Onde | Tipo | Obrig. | Descrição |
|---|---|---|---|---|
| `account_id` | path | integer | sim | The numeric ID of the account |
| `id` | path | number | sim | ID of the inbox |

**Respostas:** `204` Success → `agent_bot` · `404` Inbox not found, Agent bot not found → `bad_request_error` · `403` Access denied → `bad_request_error`

### GET `/api/v1/accounts/{account_id}/inboxes/{id}/message_templates`
**List WhatsApp message templates** · `listWhatsappMessageTemplates` · etiqueta: Inboxes · autenticação: userApiKey, userBearerAuth

> List the cached message templates available for a native or Twilio WhatsApp inbox

| Parâmetro | Onde | Tipo | Obrig. | Descrição |
|---|---|---|---|---|
| `account_id` | path | integer | sim | The numeric ID of the account |
| `id` | path | number | sim | ID of the native or Twilio WhatsApp inbox |
| `name` | query | string |  | Exact template name to filter by |

**Respostas:** `200` Success → object · `404` Inbox not found → `bad_request_error` · `403` Access denied → `bad_request_error` · `422` The inbox is not a WhatsApp inbox → `bad_request_error`

### POST `/api/v1/accounts/{account_id}/inboxes/{id}/set_agent_bot`
**Add or remove agent bot** · `updateAgentBot` · etiqueta: Inboxes · autenticação: userApiKey, userBearerAuth

> To add an agent bot pass agent_bot id, to remove agent bot from an inbox pass null

| Parâmetro | Onde | Tipo | Obrig. | Descrição |
|---|---|---|---|---|
| `account_id` | path | integer | sim | The numeric ID of the account |
| `id` | path | number | sim | ID of the inbox |

**Corpo** (`application/json`, esquema `inline`, obrigatório):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `agent_bot` | number | sim | Agent bot ID |

**Respostas:** `204` Success · `404` Inbox not found, Agent bot not found → `bad_request_error` · `403` Access denied → `bad_request_error`

## Inbox API

### GET `/public/api/v1/inboxes/{inbox_identifier}`
**Inbox details** · `get-details-of-a-inbox` · etiqueta: Inbox API · sem autenticação

> Get the details of an inbox

**Respostas:** `200` Success → `public_inbox` · `401` Unauthorized → `bad_request_error` · `404` The given inbox does not exist → `bad_request_error`

## Labels

### GET `/api/v1/accounts/{account_id}/labels` ✅
**List all labels** · `list-all-labels` · etiqueta: Labels · autenticação: userApiKey, userBearerAuth

> List all labels available in the current account

**Respostas:** `200` Success → object · `401` Unauthorized → `bad_request_error`

### POST `/api/v1/accounts/{account_id}/labels`
**Create a label** · `create-a-label` · etiqueta: Labels · autenticação: userApiKey, userBearerAuth

> Create a label in the account

**Corpo** (`application/json`, esquema `label_create_update_payload`, obrigatório):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `title` | string |  | The label title |
| `description` | string |  | A short description for the label |
| `color` | string |  | Hex color code for the label |
| `show_on_sidebar` | boolean |  | Whether the label should appear in the sidebar |

**Respostas:** `200` Success → `label` · `401` Unauthorized → `bad_request_error`

### GET `/api/v1/accounts/{account_id}/labels/{id}`
**Get a label** · `get-details-of-a-single-label` · etiqueta: Labels · autenticação: userApiKey, userBearerAuth

> Get the details of a label in the account

**Respostas:** `200` Success → `label` · `401` Unauthorized → `bad_request_error` · `404` The given label ID does not exist in the account → `bad_request_error`

### PATCH `/api/v1/accounts/{account_id}/labels/{id}`
**Update a label** · `update-a-label` · etiqueta: Labels · autenticação: userApiKey, userBearerAuth

> Update a label's attributes

**Corpo** (`application/json`, esquema `label_create_update_payload`, obrigatório):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `title` | string |  | The label title |
| `description` | string |  | A short description for the label |
| `color` | string |  | Hex color code for the label |
| `show_on_sidebar` | boolean |  | Whether the label should appear in the sidebar |

**Respostas:** `200` Success → `label` · `401` Unauthorized → `bad_request_error`

### DELETE `/api/v1/accounts/{account_id}/labels/{id}`
**Delete a label** · `delete-a-label` · etiqueta: Labels · autenticação: userApiKey, userBearerAuth

> Delete a label from the account

**Respostas:** `200` Success · `401` Unauthorized → `bad_request_error` · `404` The label does not exist in the account → `bad_request_error`

## Canned Responses

### GET `/api/v1/accounts/{account_id}/canned_responses`
**List all Canned Responses in an Account** · `get-account-canned-response` · etiqueta: Canned Responses · autenticação: userApiKey, userBearerAuth

> Get Details of Canned Responses in an Account

**Respostas:** `200` Success → lista de `canned_response` · `403` Access denied → `bad_request_error`

### POST `/api/v1/accounts/{account_id}/canned_responses`
**Add a New Canned Response** · `add-new-canned-response-to-account` · etiqueta: Canned Responses · autenticação: userApiKey, userBearerAuth

> Add a new Canned Response to Account

**Corpo** (`application/json`, esquema `canned_response_create_update_payload`, obrigatório):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `content` | string |  | Message content for canned response |
| `short_code` | string |  | Short Code for quick access of the canned response |
| `files` | lista de string |  | Signed ids of the uploaded files to attach, up to 15. The list replaces the files already attached; send an empty list to remove them all, or leave it out to keep them. |

**Respostas:** `200` Success → `canned_response` · `422` The request was not saved → object ou object · `403` Access denied → `bad_request_error`

### PATCH `/api/v1/accounts/{account_id}/canned_responses/{id}`
**Update Canned Response in Account** · `update-canned-response-in-account` · etiqueta: Canned Responses · autenticação: userApiKey, userBearerAuth

> Update a Canned Response in Account

| Parâmetro | Onde | Tipo | Obrig. | Descrição |
|---|---|---|---|---|
| `id` | path | integer | sim | The ID of the canned response to be updated. |

**Corpo** (`application/json`, esquema `canned_response_create_update_payload`, obrigatório):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `content` | string |  | Message content for canned response |
| `short_code` | string |  | Short Code for quick access of the canned response |
| `files` | lista de string |  | Signed ids of the uploaded files to attach, up to 15. The list replaces the files already attached; send an empty list to remove them all, or leave it out to keep them. |

**Respostas:** `200` Success → `canned_response` · `404` Agent not found → `bad_request_error` · `422` The request was not saved → object ou object · `403` Access denied → `bad_request_error`

### DELETE `/api/v1/accounts/{account_id}/canned_responses/{id}`
**Remove a Canned Response from Account** · `delete-canned-response-from-account` · etiqueta: Canned Responses · autenticação: userApiKey, userBearerAuth

> Remove a Canned Response from Account

| Parâmetro | Onde | Tipo | Obrig. | Descrição |
|---|---|---|---|---|
| `id` | path | integer | sim | The ID of the canned response to be deleted |

**Respostas:** `200` Success · `404` Canned Response not found → `bad_request_error` · `403` Access denied → `bad_request_error`

## Account AgentBots

### GET `/api/v1/accounts/{account_id}/agent_bots`
**List all AgentBots** · `list-all-account-agent-bots` · etiqueta: Account AgentBots · autenticação: userApiKey, userBearerAuth

> List all agent bots available for the current account

**Respostas:** `200` Success → lista de `agent_bot` · `401` Unauthorized → `bad_request_error`

### POST `/api/v1/accounts/{account_id}/agent_bots`
**Create an Agent Bot** · `create-an-account-agent-bot` · etiqueta: Account AgentBots · autenticação: userApiKey, userBearerAuth

> Create an agent bot in the account

**Corpo** (`application/json`, esquema `agent_bot_create_update_payload`, obrigatório):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `name` | string |  | The name of the agent bot |
| `description` | string |  | The description of the agent bot |
| `outgoing_url` | string |  | The webhook URL for the bot |
| `avatar` | string (binary) |  | Send the form data with the avatar image binary or use the avatar_url |
| `avatar_url` | string |  | The url to a jpeg, png file for the agent bot avatar |
| `bot_type` | integer |  | The type of the bot (0 for webhook) |
| `bot_config` | object |  | The configuration for the bot |

**Respostas:** `200` Success → `agent_bot` · `401` Unauthorized → `bad_request_error`

### GET `/api/v1/accounts/{account_id}/agent_bots/{id}`
**Get an agent bot details** · `get-details-of-a-single-account-agent-bot` · etiqueta: Account AgentBots · autenticação: userApiKey, userBearerAuth

> Get the details of an agent bot in the account

**Respostas:** `200` Success → `agent_bot` · `401` Unauthorized → `bad_request_error` · `404` The given agent bot ID does not exist in the account → `bad_request_error`

### PATCH `/api/v1/accounts/{account_id}/agent_bots/{id}`
**Update an agent bot** · `update-an-account-agent-bot` · etiqueta: Account AgentBots · autenticação: userApiKey, userBearerAuth

> Update an agent bot's attributes

**Corpo** (`application/json`, esquema `agent_bot_create_update_payload`, obrigatório):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `name` | string |  | The name of the agent bot |
| `description` | string |  | The description of the agent bot |
| `outgoing_url` | string |  | The webhook URL for the bot |
| `avatar` | string (binary) |  | Send the form data with the avatar image binary or use the avatar_url |
| `avatar_url` | string |  | The url to a jpeg, png file for the agent bot avatar |
| `bot_type` | integer |  | The type of the bot (0 for webhook) |
| `bot_config` | object |  | The configuration for the bot |

**Respostas:** `200` Success → `agent_bot` · `401` Unauthorized → `bad_request_error`

### DELETE `/api/v1/accounts/{account_id}/agent_bots/{id}`
**Delete an AgentBot** · `delete-an-account-agent-bot` · etiqueta: Account AgentBots · autenticação: userApiKey, userBearerAuth

> Delete an AgentBot from the account

**Respostas:** `200` Success · `401` Unauthorized → `bad_request_error` · `404` The agent bot does not exist in the account → `bad_request_error`

## Ver também

[[000 - INTERLEADS (indice)]] · [[ILD - Como Chamar a API]] · [[ILD - API - Esquemas]] · [[ILD - Conta Domoby]]
