---
titulo: "Interleads — API de Plataforma (super admin) e API pública do cliente (canal API e widget)"
tipo: referencia
data: 2026-12-10
atualizado: 2026-12-10
origem: "especificação OpenAPI oficial do Chatwoot (repositório chatwoot/chatwoot, pasta swagger/, commit d5c8c83), gerada por script; a Interleads roda sobre o Chatwoot"
tags: [interleads, api, chatwoot, referencia, accounts, account-users, agentbots]
---

# 📘 ILD - API - Plataforma e Cliente Publico

> [!info] De onde vem e como ler
> **Gerada da especificação oficial do Chatwoot** (a base da Interleads), não escrita à mão. Fonte: `chatwoot/chatwoot`, pasta `swagger/`, commit `d5c8c83` (versão 4.20.3 do Chatwoot, de 2026-12-10). A nossa instância diz `5.6.0` em `GET /api` — é a numeração da própria Interleads por cima do Chatwoot. Rotas que a Interleads acrescentou estão em [[ILD - Recursos Proprios da Interleads]].
> - **Na conta da Domoby, `{account_id}` = `48`.** Base: `https://appchat01.interleads.chat`.
> - Autenticação, paginação e erros: [[ILD - Como Chamar a API]]. Ids da nossa conta: [[ILD - Conta Domoby]].
> - Os esquemas citados (`contact`, `conversation`…) estão em [[ILD - API - Esquemas]].
> - Textos das rotas em inglês, como na fonte. ✅ = rota que a plataforma já usa e foi provada na conta 48 (09/12/2026).


**O que tem aqui:** **não serve para a Domoby no dia a dia**: a de Plataforma exige token de super admin da instalação (que é da Interleads, não nosso); a pública do cliente é para canais do tipo API e para o widget do site.

## Sumário

`…` = `/api/v1/accounts/{account_id}`.

| Grupo | Método | Rota | O que faz |
|---|---|---|---|
| Accounts | `POST` | `/platform/api/v1/accounts` | Create an Account |
| Accounts | `GET` | `/platform…` | Get an account details |
| Accounts | `PATCH` | `/platform…` | Update an account |
| Accounts | `DELETE` | `/platform…` | Delete an Account |
| Account Users | `GET` | `/platform…/account_users` | List all Account Users |
| Account Users | `POST` | `/platform…/account_users` | Create an Account User |
| Account Users | `DELETE` | `/platform…/account_users` | Delete an Account User |
| AgentBots | `GET` | `/platform/api/v1/agent_bots` | List all AgentBots |
| AgentBots | `POST` | `/platform/api/v1/agent_bots` | Create an Agent Bot |
| AgentBots | `GET` | `/platform/api/v1/agent_bots/{id}` | Get an agent bot details |
| AgentBots | `PATCH` | `/platform/api/v1/agent_bots/{id}` | Update an agent bot |
| AgentBots | `DELETE` | `/platform/api/v1/agent_bots/{id}` | Delete an AgentBot |
| Users | `POST` | `/platform/api/v1/users` | Create a User |
| Users | `GET` | `/platform/api/v1/users/{id}` | Get an user details |
| Users | `PATCH` | `/platform/api/v1/users/{id}` | Update a user |
| Users | `DELETE` | `/platform/api/v1/users/{id}` | Delete a User |
| Users | `GET` | `/platform/api/v1/users/{id}/login` | Get User SSO Link |
| Users | `POST` | `/platform/api/v1/users/{id}/token` | Get User Access Token |
| Contacts API | `POST` | `/public/api/v1/inboxes/{inbox_identifier}/contacts` | Create a contact |
| Contacts API | `GET` | `/public/api/v1/inboxes/{inbox_identifier}/contacts/{contact_identifier}` | Get a contact |
| Contacts API | `PATCH` | `/public/api/v1/inboxes/{inbox_identifier}/contacts/{contact_identifier}` | Update a contact |
| Conversations API | `GET` | `/public/api/v1/inboxes/{inbox_identifier}/contacts/{contact_identifier}/conversations` | List all conversations |
| Conversations API | `POST` | `/public/api/v1/inboxes/{inbox_identifier}/contacts/{contact_identifier}/conversations` | Create a conversation |
| Conversations API | `GET` | `/public/api/v1/inboxes/{inbox_identifier}/contacts/{contact_identifier}/conversations/{conversation_id}` | Get a single conversation |
| Conversations API | `POST` | `/public/api/v1/inboxes/{inbox_identifier}/contacts/{contact_identifier}/conversations/{conversation_id}/toggle_status` | Resolve a conversation |
| Conversations API | `POST` | `/public/api/v1/inboxes/{inbox_identifier}/contacts/{contact_identifier}/conversations/{conversation_id}/toggle_typing` | Toggle typing status |
| Conversations API | `POST` | `/public/api/v1/inboxes/{inbox_identifier}/contacts/{contact_identifier}/conversations/{conversation_id}/update_last_seen` | Update last seen and mark messages read |
| Messages API | `GET` | `/public/api/v1/inboxes/{inbox_identifier}/contacts/{contact_identifier}/conversations/{conversation_id}/messages` | List all messages |
| Messages API | `POST` | `/public/api/v1/inboxes/{inbox_identifier}/contacts/{contact_identifier}/conversations/{conversation_id}/messages` | Create a message |
| Messages API | `PATCH` | `/public/api/v1/inboxes/{inbox_identifier}/contacts/{contact_identifier}/conversations/{conversation_id}/messages/{message_id}` | Update a message |
| CSAT Survey Page | `GET` | `/survey/responses/{conversation_uuid}` | Get CSAT survey page |

## Accounts

### POST `/platform/api/v1/accounts`
**Create an Account** · `create-an-account` · etiqueta: Accounts · autenticação: platformAppApiKey, platformAppBearerAuth

> Create an Account

**Corpo** (`application/json`, esquema `account_create_update_payload`, obrigatório):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `name` | string |  | Name of the account |
| `locale` | string |  | The locale of the account |
| `domain` | string |  | The domain of the account |
| `support_email` | string |  | The support email of the account |
| `status` | string (`active`, `suspended`) |  | The status of the account |
| `limits` | object |  | The limits of the account |
| `custom_attributes` | object |  | The custom attributes of the account |

**Respostas:** `200` Success → `platform_account` · `401` Unauthorized → `bad_request_error`

### GET `/platform/api/v1/accounts/{account_id}`
**Get an account details** · `get-details-of-an-account` · etiqueta: Accounts · autenticação: platformAppApiKey, platformAppBearerAuth

> Get the details of an account

**Respostas:** `200` Success → `platform_account` · `401` Unauthorized → `bad_request_error` · `404` The given account does not exist → `bad_request_error`

### PATCH `/platform/api/v1/accounts/{account_id}`
**Update an account** · `update-an-account` · etiqueta: Accounts · autenticação: platformAppApiKey, platformAppBearerAuth

> Update an account's attributes

**Corpo** (`application/json`, esquema `account_create_update_payload`, obrigatório):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `name` | string |  | Name of the account |
| `locale` | string |  | The locale of the account |
| `domain` | string |  | The domain of the account |
| `support_email` | string |  | The support email of the account |
| `status` | string (`active`, `suspended`) |  | The status of the account |
| `limits` | object |  | The limits of the account |
| `custom_attributes` | object |  | The custom attributes of the account |

**Respostas:** `200` Success → `platform_account` · `401` Unauthorized → `bad_request_error`

### DELETE `/platform/api/v1/accounts/{account_id}`
**Delete an Account** · `delete-an-account` · etiqueta: Accounts · autenticação: platformAppApiKey, platformAppBearerAuth

> Delete an Account

**Respostas:** `200` Success · `401` Unauthorized → `bad_request_error` · `404` The account does not exist → `bad_request_error`

## Account Users

### GET `/platform/api/v1/accounts/{account_id}/account_users`
**List all Account Users** · `list-all-account-users` · etiqueta: Account Users · autenticação: platformAppApiKey, platformAppBearerAuth

> List all account users

**Respostas:** `200` Success → `account_user` · `401` Unauthorized → `bad_request_error`

### POST `/platform/api/v1/accounts/{account_id}/account_users`
**Create an Account User** · `create-an-account-user` · etiqueta: Account Users · autenticação: platformAppApiKey, platformAppBearerAuth

> Create an Account User

**Corpo** (`application/json`, esquema `account_user_create_update_payload`, obrigatório):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `user_id` | integer | sim | The ID of the user |
| `role` | string | sim | whether user is an administrator or agent |

**Respostas:** `200` Success → object · `401` Unauthorized → `bad_request_error`

### DELETE `/platform/api/v1/accounts/{account_id}/account_users`
**Delete an Account User** · `delete-an-account-user` · etiqueta: Account Users · autenticação: platformAppApiKey, platformAppBearerAuth

> Delete an Account User

**Respostas:** `200` Success · `401` Unauthorized → `bad_request_error` · `404` The account does not exist → `bad_request_error`

## AgentBots

### GET `/platform/api/v1/agent_bots`
**List all AgentBots** · `list-all-agent-bots` · etiqueta: AgentBots · autenticação: platformAppApiKey, platformAppBearerAuth

> List all agent bots available

**Respostas:** `200` Success → lista de `agent_bot` · `401` Unauthorized → `bad_request_error`

### POST `/platform/api/v1/agent_bots`
**Create an Agent Bot** · `create-an-agent-bot` · etiqueta: AgentBots · autenticação: platformAppApiKey, platformAppBearerAuth

> Create an agent bot

**Corpo** (`application/json`, esquema `platform_agent_bot_create_update_payload`, obrigatório):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `name` | string |  | The name of the agent bot |
| `description` | string |  | The description of the agent bot |
| `outgoing_url` | string |  | The webhook URL for the bot |
| `account_id` | integer |  | The account ID to associate the agent bot with |
| `avatar` | string (binary) |  | Send the form data with the avatar image binary or use the avatar_url |
| `avatar_url` | string |  | The url to a jpeg, png file for the agent bot avatar |

**Respostas:** `200` Success → `agent_bot` · `401` Unauthorized → `bad_request_error`

### GET `/platform/api/v1/agent_bots/{id}`
**Get an agent bot details** · `get-details-of-a-single-agent-bot` · etiqueta: AgentBots · autenticação: platformAppApiKey, platformAppBearerAuth

> Get the details of an agent bot

**Respostas:** `200` Success → `agent_bot` · `401` Unauthorized → `bad_request_error` · `404` The given agent bot ID does not exist → `bad_request_error`

### PATCH `/platform/api/v1/agent_bots/{id}`
**Update an agent bot** · `update-an-agent-bot` · etiqueta: AgentBots · autenticação: platformAppApiKey, platformAppBearerAuth

> Update an agent bot's attributes

**Corpo** (`application/json`, esquema `platform_agent_bot_create_update_payload`, obrigatório):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `name` | string |  | The name of the agent bot |
| `description` | string |  | The description of the agent bot |
| `outgoing_url` | string |  | The webhook URL for the bot |
| `account_id` | integer |  | The account ID to associate the agent bot with |
| `avatar` | string (binary) |  | Send the form data with the avatar image binary or use the avatar_url |
| `avatar_url` | string |  | The url to a jpeg, png file for the agent bot avatar |

**Respostas:** `200` Success → `agent_bot` · `401` Unauthorized → `bad_request_error`

### DELETE `/platform/api/v1/agent_bots/{id}`
**Delete an AgentBot** · `delete-an-agent-bot` · etiqueta: AgentBots · autenticação: platformAppApiKey, platformAppBearerAuth

> Delete an AgentBot

**Respostas:** `200` Success · `401` Unauthorized → `bad_request_error` · `404` The agent bot does not exist → `bad_request_error`

## Users

### POST `/platform/api/v1/users`
**Create a User** · `create-a-user` · etiqueta: Users · autenticação: platformAppApiKey, platformAppBearerAuth

> Create a User

**Corpo** (`application/json`, esquema `user_create_update_payload`, obrigatório):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `name` | string |  | Name of the user |
| `display_name` | string |  | Display name of the user |
| `email` | string |  | Email of the user |
| `password` | string |  | Password must contain uppercase, lowercase letters, number and a special character |
| `custom_attributes` | object |  | Custom attributes you want to associate with the user |

**Respostas:** `200` Success → `user` · `401` Unauthorized → `bad_request_error`

### GET `/platform/api/v1/users/{id}`
**Get an user details** · `get-details-of-a-user` · etiqueta: Users · autenticação: platformAppApiKey, platformAppBearerAuth

> Get the details of an user

**Respostas:** `200` Success → `user` · `401` Unauthorized → `bad_request_error` · `404` The given user does not exist → `bad_request_error`

### PATCH `/platform/api/v1/users/{id}`
**Update a user** · `update-a-user` · etiqueta: Users · autenticação: platformAppApiKey, platformAppBearerAuth

> Update a user's attributes

**Corpo** (`application/json`, esquema `user_create_update_payload`, obrigatório):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `name` | string |  | Name of the user |
| `display_name` | string |  | Display name of the user |
| `email` | string |  | Email of the user |
| `password` | string |  | Password must contain uppercase, lowercase letters, number and a special character |
| `custom_attributes` | object |  | Custom attributes you want to associate with the user |

**Respostas:** `200` Success → `user` · `401` Unauthorized → `bad_request_error`

### DELETE `/platform/api/v1/users/{id}`
**Delete a User** · `delete-a-user` · etiqueta: Users · autenticação: platformAppApiKey, platformAppBearerAuth

> Delete a User

**Respostas:** `200` Success · `401` Unauthorized → `bad_request_error` · `404` The user does not exist → `bad_request_error`

### GET `/platform/api/v1/users/{id}/login`
**Get User SSO Link** · `get-sso-url-of-a-user` · etiqueta: Users · autenticação: platformAppApiKey, platformAppBearerAuth

> Get the sso link of a user

**Respostas:** `200` Success → object · `401` Unauthorized → `bad_request_error` · `404` The given user does not exist → `bad_request_error`

### POST `/platform/api/v1/users/{id}/token`
**Get User Access Token** · `post-user-token` · etiqueta: Users · autenticação: platformAppApiKey, platformAppBearerAuth

> Get the access token of a user

**Respostas:** `200` Success → object · `401` Unauthorized · `404` The given user does not exist

## Contacts API

### POST `/public/api/v1/inboxes/{inbox_identifier}/contacts`
**Create a contact** · `create-a-contact` · etiqueta: Contacts API · sem autenticação

> Create a contact

**Corpo** (`application/json`, esquema `public_contact_create_update_payload`, obrigatório):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `identifier` | string |  | External identifier of the contact |
| `identifier_hash` | string |  | Identifier hash prepared for HMAC authentication |
| `email` | string |  | Email of the contact |
| `name` | string |  | Name of the contact |
| `phone_number` | string |  | Phone number of the contact |
| `avatar` | string (binary) |  | Send the form data with the avatar image binary or use the avatar_url |
| `custom_attributes` | object |  | Custom attributes of the customer |

**Respostas:** `200` Success → `public_contact` · `401` Unauthorized → `bad_request_error`

### GET `/public/api/v1/inboxes/{inbox_identifier}/contacts/{contact_identifier}`
**Get a contact** · `get-details-of-a-contact` · etiqueta: Contacts API · sem autenticação

> Get the details of a contact

**Respostas:** `200` Success → `public_contact` · `401` Unauthorized → `bad_request_error` · `404` The given contact does not exist → `bad_request_error`

### PATCH `/public/api/v1/inboxes/{inbox_identifier}/contacts/{contact_identifier}`
**Update a contact** · `update-a-contact` · etiqueta: Contacts API · sem autenticação

> Update a contact's attributes

**Corpo** (`application/json`, esquema `public_contact_create_update_payload`, obrigatório):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `identifier` | string |  | External identifier of the contact |
| `identifier_hash` | string |  | Identifier hash prepared for HMAC authentication |
| `email` | string |  | Email of the contact |
| `name` | string |  | Name of the contact |
| `phone_number` | string |  | Phone number of the contact |
| `avatar` | string (binary) |  | Send the form data with the avatar image binary or use the avatar_url |
| `custom_attributes` | object |  | Custom attributes of the customer |

**Respostas:** `200` Success → `public_contact_record` · `401` Unauthorized → `bad_request_error`

## Conversations API

### GET `/public/api/v1/inboxes/{inbox_identifier}/contacts/{contact_identifier}/conversations`
**List all conversations** · `list-all-contact-conversations` · etiqueta: Conversations API · sem autenticação

> List all conversations for the contact

**Respostas:** `200` Success → lista de `public_conversation` · `401` Unauthorized → `bad_request_error`

### POST `/public/api/v1/inboxes/{inbox_identifier}/contacts/{contact_identifier}/conversations`
**Create a conversation** · `create-a-conversation` · etiqueta: Conversations API · sem autenticação

> Create a conversation

**Corpo** (`application/json`, esquema `public_conversation_create_payload`, obrigatório):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `custom_attributes` | object |  | Custom attributes of the conversation |

**Respostas:** `200` Success → `public_conversation` · `401` Unauthorized → `bad_request_error`

### GET `/public/api/v1/inboxes/{inbox_identifier}/contacts/{contact_identifier}/conversations/{conversation_id}`
**Get a single conversation** · `get-single-conversation` · etiqueta: Conversations API · sem autenticação

> Retrieves the details of a specific conversation

**Respostas:** `200` Success → `public_conversation` · `401` Unauthorized → `bad_request_error` · `404` Conversation not found → `bad_request_error`

### POST `/public/api/v1/inboxes/{inbox_identifier}/contacts/{contact_identifier}/conversations/{conversation_id}/toggle_status`
**Resolve a conversation** · `resolve-conversation` · etiqueta: Conversations API · sem autenticação

> Marks a conversation as resolved

**Respostas:** `200` Conversation resolved successfully → `public_conversation` · `401` Unauthorized → `bad_request_error` · `404` Conversation not found → `bad_request_error`

### POST `/public/api/v1/inboxes/{inbox_identifier}/contacts/{contact_identifier}/conversations/{conversation_id}/toggle_typing`
**Toggle typing status** · `toggle-typing-status` · etiqueta: Conversations API · sem autenticação

> Toggles the typing status in a conversation

| Parâmetro | Onde | Tipo | Obrig. | Descrição |
|---|---|---|---|---|
| `typing_status` | query | string | sim | Typing status, either 'on' or 'off' |

**Corpo** (`application/json`, esquema `inline`, obrigatório):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `typing_status` | string (`on`, `off`) |  | The typing status to set |

**Respostas:** `200` Typing status toggled successfully · `401` Unauthorized → `bad_request_error` · `404` Conversation not found → `bad_request_error`

### POST `/public/api/v1/inboxes/{inbox_identifier}/contacts/{contact_identifier}/conversations/{conversation_id}/update_last_seen`
**Update last seen and mark messages read** · `update-last-seen` · etiqueta: Conversations API · sem autenticação

> Updates the contact's last seen time for the conversation and marks agent messages
> sent before that time as read. Use this to send read receipts from a custom client
> built on the API channel, so agents can see when the contact has read their messages.

**Respostas:** `200` Last seen updated successfully · `401` Unauthorized → `bad_request_error` · `404` Conversation not found → `bad_request_error`

## Messages API

### GET `/public/api/v1/inboxes/{inbox_identifier}/contacts/{contact_identifier}/conversations/{conversation_id}/messages`
**List all messages** · `list-all-conversation-messages` · etiqueta: Messages API · sem autenticação

> List all messages in the conversation

**Respostas:** `200` Success → lista de `public_message` · `401` Unauthorized → `bad_request_error`

### POST `/public/api/v1/inboxes/{inbox_identifier}/contacts/{contact_identifier}/conversations/{conversation_id}/messages`
**Create a message** · `create-a-message` · etiqueta: Messages API · sem autenticação

> Create a message

**Corpo** (`application/json`, esquema `public_message_create_payload`, obrigatório):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `content` | string |  | Content for the message |
| `echo_id` | string |  | Temporary identifier which will be passed back via websockets |

**Respostas:** `200` Success → `public_message` · `401` Unauthorized → `bad_request_error`

### PATCH `/public/api/v1/inboxes/{inbox_identifier}/contacts/{contact_identifier}/conversations/{conversation_id}/messages/{message_id}`
**Update a message** · `update-a-message` · etiqueta: Messages API · sem autenticação

> Update a message

**Corpo** (`application/json`, esquema `public_message_update_payload`, obrigatório):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `submitted_values` | object |  | Replies to the Bot Message Types |
| `submitted_values.name` | string |  | The name of the submiitted value |
| `submitted_values.title` | string |  | The title of the submitted value |
| `submitted_values.value` | string |  | The value of the submitted value |
| `submitted_values.csat_survey_response` | object |  | The CSAT survey response |
| `submitted_values.csat_survey_response.feedback_message` | string |  | The feedback message of the CSAT survey response |
| `submitted_values.csat_survey_response.rating` | integer |  | The rating of the CSAT survey response |

**Respostas:** `200` Success → `public_message` · `401` Unauthorized → `bad_request_error`

## CSAT Survey Page

### GET `/survey/responses/{conversation_uuid}`
**Get CSAT survey page** · `get-csat-survey-page` · etiqueta: CSAT Survey Page · sem autenticação

> You can redirect the client to this URL, instead of implementing the CSAT survey component yourself.

**Respostas:** `200` Success

## Ver também

[[000 - INTERLEADS (indice)]] · [[ILD - Como Chamar a API]] · [[ILD - API - Esquemas]] · [[ILD - Conta Domoby]]
