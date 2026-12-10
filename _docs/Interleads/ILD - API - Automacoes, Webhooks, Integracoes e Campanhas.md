---
titulo: "Interleads — Webhooks da conta, regras de automação, integrações, campanhas, auditoria e central de ajuda"
tipo: referencia
data: 2026-12-10
atualizado: 2026-12-10
origem: "especificação OpenAPI oficial do Chatwoot (repositório chatwoot/chatwoot, pasta swagger/, commit d5c8c83), gerada por script; a Interleads roda sobre o Chatwoot"
tags: [interleads, api, chatwoot, referencia, webhooks, automation-rule, integrations]
---

# 📘 ILD - API - Automacoes, Webhooks, Integracoes e Campanhas

> [!info] De onde vem e como ler
> **Gerada da especificação oficial do Chatwoot** (a base da Interleads), não escrita à mão. Fonte: `chatwoot/chatwoot`, pasta `swagger/`, commit `d5c8c83` (versão 4.20.3 do Chatwoot, de 2026-12-10). A nossa instância diz `5.6.0` em `GET /api` — é a numeração da própria Interleads por cima do Chatwoot. Rotas que a Interleads acrescentou estão em [[ILD - Recursos Proprios da Interleads]].
> - **Na conta da Domoby, `{account_id}` = `48`.** Base: `https://appchat01.interleads.chat`.
> - Autenticação, paginação e erros: [[ILD - Como Chamar a API]]. Ids da nossa conta: [[ILD - Conta Domoby]].
> - Os esquemas citados (`contact`, `conversation`…) estão em [[ILD - API - Esquemas]].
> - Textos das rotas em inglês, como na fonte. ✅ = rota que a plataforma já usa e foi provada na conta 48 (09/12/2026).


**O que tem aqui:** cadastrar e manter webhooks (é por aqui que as respostas chegam ao sistema), regras de automação nativas, integrações (hooks), campanhas nativas, trilha de auditoria e central de ajuda.

## Sumário

`…` = `/api/v1/accounts/{account_id}`.

| Grupo | Método | Rota | O que faz |
|---|---|---|---|
| Webhooks | `GET` | `…/webhooks` | List all webhooks ✅ |
| Webhooks | `POST` | `…/webhooks` | Add a webhook ✅ |
| Webhooks | `PATCH` | `…/webhooks/{webhook_id}` | Update a webhook object ✅ |
| Webhooks | `DELETE` | `…/webhooks/{webhook_id}` | Delete a webhook ✅ |
| Automation Rule | `GET` | `…/automation_rules` | List all automation rules in an account |
| Automation Rule | `POST` | `…/automation_rules` | Add a new automation rule |
| Automation Rule | `GET` | `…/automation_rules/{id}` | Get a automation rule details |
| Automation Rule | `PATCH` | `…/automation_rules/{id}` | Update automation rule in Account |
| Automation Rule | `DELETE` | `…/automation_rules/{id}` | Remove a automation rule from account |
| Integrations | `GET` | `…/integrations/apps` | List all the Integrations |
| Integrations | `POST` | `…/integrations/hooks` | Create an integration hook |
| Integrations | `PATCH` | `…/integrations/hooks/{hook_id}` | Update an Integration Hook |
| Integrations | `DELETE` | `…/integrations/hooks/{hook_id}` | Delete an Integration Hook |
| Campaigns | `GET` | `…/campaigns` | List campaigns |
| Campaigns | `POST` | `…/campaigns` | Create a campaign |
| Campaigns | `GET` | `…/campaigns/{id}` | Get a campaign |
| Campaigns | `PATCH` | `…/campaigns/{id}` | Update a campaign |
| Campaigns | `DELETE` | `…/campaigns/{id}` | Delete a campaign |
| Audit Logs | `GET` | `…/audit_logs` | List Audit Logs in Account |
| Help Center | `GET` | `…/portals` | List all portals in an account |
| Help Center | `POST` | `…/portals` | Add a new portal |
| Help Center | `GET` | `…/portals/{portal_slug}` | Get a portal details |
| Help Center | `PATCH` | `…/portals/{portal_slug}` | Update a portal |
| Help Center | `POST` | `…/portals/{portal_slug}/articles` | Add a new article |
| Help Center | `POST` | `…/portals/{portal_slug}/categories` | Add a new category |

## Webhooks

### GET `/api/v1/accounts/{account_id}/webhooks` ✅
**List all webhooks** · `list-all-webhooks` · etiqueta: Webhooks · autenticação: userApiKey, userBearerAuth

> List all webhooks in the account

**Respostas:** `200` Success → lista de `webhook` · `401` Unauthorized → `bad_request_error`

### POST `/api/v1/accounts/{account_id}/webhooks` ✅
**Add a webhook** · `create-a-webhook` · etiqueta: Webhooks · autenticação: userApiKey, userBearerAuth

> Add a webhook subscription to the account

| Parâmetro | Onde | Tipo | Obrig. | Descrição |
|---|---|---|---|---|
| `account_id` | path | integer | sim | The numeric ID of the account |

**Corpo** (`application/json`, esquema `webhook_create_update_payload`, obrigatório):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `url` | string |  | The url where the events should be sent |
| `name` | string |  | The name of the webhook |
| `subscriptions` | lista de string (`conversation_created`, `conversation_status_changed`, `conversation_updated`, `message_created`, `message_updated`, `contact_created`, `contact_updated`, `webwidget_triggered`, `conversation_typing_on`, `conversation_typing_off`, `article_created`, `article_updated`…) |  | The events you want to subscribe to. |

**Respostas:** `200` Success → `webhook` · `401` Unauthorized → `bad_request_error`

### PATCH `/api/v1/accounts/{account_id}/webhooks/{webhook_id}` ✅
**Update a webhook object** · `update-a-webhook` · etiqueta: Webhooks · autenticação: userApiKey, userBearerAuth

> Update a webhook object in the account

| Parâmetro | Onde | Tipo | Obrig. | Descrição |
|---|---|---|---|---|
| `account_id` | path | integer | sim | The numeric ID of the account |

**Corpo** (`application/json`, esquema `webhook_create_update_payload`, obrigatório):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `url` | string |  | The url where the events should be sent |
| `name` | string |  | The name of the webhook |
| `subscriptions` | lista de string (`conversation_created`, `conversation_status_changed`, `conversation_updated`, `message_created`, `message_updated`, `contact_created`, `contact_updated`, `webwidget_triggered`, `conversation_typing_on`, `conversation_typing_off`, `article_created`, `article_updated`…) |  | The events you want to subscribe to. |

**Respostas:** `200` Success → `webhook` · `401` Unauthorized → `bad_request_error`

### DELETE `/api/v1/accounts/{account_id}/webhooks/{webhook_id}` ✅
**Delete a webhook** · `delete-a-webhook` · etiqueta: Webhooks · autenticação: userApiKey, userBearerAuth

> Delete a webhook from the account

**Respostas:** `200` Success · `401` Unauthorized → object · `404` The webhook does not exist in the account → `bad_request_error`

## Automation Rule

### GET `/api/v1/accounts/{account_id}/automation_rules`
**List all automation rules in an account** · `get-account-automation-rule` · etiqueta: Automation Rule · autenticação: userApiKey, userBearerAuth

> Get details of automation rules in an Account

| Parâmetro | Onde | Tipo | Obrig. | Descrição |
|---|---|---|---|---|
| `account_id` | path | integer | sim | The numeric ID of the account |
| `page` | query | integer |  | The page parameter |

**Respostas:** `200` Success → `automation_rule` · `403` Access denied → `bad_request_error`

### POST `/api/v1/accounts/{account_id}/automation_rules`
**Add a new automation rule** · `add-new-automation-rule-to-account` · etiqueta: Automation Rule · autenticação: userApiKey, userBearerAuth

> Add a new automation rule to account

**Corpo** (`application/json`, esquema `automation_rule_create_update_payload`, obrigatório):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `name` | string |  | Rule name |
| `description` | string |  | The description about the automation and actions |
| `event_name` | string (`conversation_created`, `conversation_updated`, `conversation_resolved`, `message_created`) |  | The event when you want to execute the automation actions |
| `active` | boolean |  | Enable/disable automation rule |
| `actions` | lista de object |  | Array of actions which you want to perform when condition matches, e.g add label support if message contains content help. |
| `conditions` | lista de object |  | Array of conditions on which conversation filter would work, e.g message content contains text help. |

**Respostas:** `200` Success → `automation_rule` · `403` Access denied → `bad_request_error`

### GET `/api/v1/accounts/{account_id}/automation_rules/{id}`
**Get a automation rule details** · `get-details-of-a-single-automation-rule` · etiqueta: Automation Rule · autenticação: userApiKey, userBearerAuth

> Get the details of a automation rule in the account

| Parâmetro | Onde | Tipo | Obrig. | Descrição |
|---|---|---|---|---|
| `id` | path | integer | sim | The ID of the automation rule to be updated. |

**Respostas:** `200` Success → `automation_rule` · `401` Unauthorized → `bad_request_error` · `404` The given rule ID does not exist in the account → `bad_request_error`

### PATCH `/api/v1/accounts/{account_id}/automation_rules/{id}`
**Update automation rule in Account** · `update-automation-rule-in-account` · etiqueta: Automation Rule · autenticação: userApiKey, userBearerAuth

> Update a automation rule in account

| Parâmetro | Onde | Tipo | Obrig. | Descrição |
|---|---|---|---|---|
| `id` | path | integer | sim | The ID of the automation rule to be updated. |

**Corpo** (`application/json`, esquema `automation_rule_create_update_payload`, obrigatório):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `name` | string |  | Rule name |
| `description` | string |  | The description about the automation and actions |
| `event_name` | string (`conversation_created`, `conversation_updated`, `conversation_resolved`, `message_created`) |  | The event when you want to execute the automation actions |
| `active` | boolean |  | Enable/disable automation rule |
| `actions` | lista de object |  | Array of actions which you want to perform when condition matches, e.g add label support if message contains content help. |
| `conditions` | lista de object |  | Array of conditions on which conversation filter would work, e.g message content contains text help. |

**Respostas:** `200` Success → `automation_rule` · `403` Access denied → `bad_request_error` · `404` Rule not found → `bad_request_error`

### DELETE `/api/v1/accounts/{account_id}/automation_rules/{id}`
**Remove a automation rule from account** · `delete-automation-rule-from-account` · etiqueta: Automation Rule · autenticação: userApiKey, userBearerAuth

> Remove a automation rule from account

| Parâmetro | Onde | Tipo | Obrig. | Descrição |
|---|---|---|---|---|
| `id` | path | integer | sim | The ID of the automation rule to be deleted |

**Respostas:** `200` Success · `403` Access denied → `bad_request_error` · `404` automation rule not found → `bad_request_error`

## Integrations

### GET `/api/v1/accounts/{account_id}/integrations/apps`
**List all the Integrations** · `get-details-of-all-integrations` · etiqueta: Integrations · autenticação: userApiKey, userBearerAuth

> Get the details of all Integrations available for the account

**Respostas:** `200` Success → object · `401` Unauthorized → `bad_request_error` · `404` Url not found → `bad_request_error`

### POST `/api/v1/accounts/{account_id}/integrations/hooks`
**Create an integration hook** · `create-an-integration-hook` · etiqueta: Integrations · autenticação: userApiKey, userBearerAuth

> Create an integration hook

| Parâmetro | Onde | Tipo | Obrig. | Descrição |
|---|---|---|---|---|
| `account_id` | path | integer | sim | The numeric ID of the account |

**Corpo** (`application/json`, esquema `integrations_hook_create_payload`, obrigatório):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `app_id` | integer |  | The ID of app for which integration hook is being created |
| `inbox_id` | integer |  | The inbox ID, if the hook is an inbox hook |
| `status` | integer |  | The status of the integration (0 for inactive, 1 for active) |
| `settings` | object |  | The settings required by the integration |

**Respostas:** `200` Success → `integrations_hook` · `401` Unauthorized → `bad_request_error`

### PATCH `/api/v1/accounts/{account_id}/integrations/hooks/{hook_id}`
**Update an Integration Hook** · `update-an-integrations-hook` · etiqueta: Integrations · autenticação: userApiKey, userBearerAuth

> Update an Integration Hook

| Parâmetro | Onde | Tipo | Obrig. | Descrição |
|---|---|---|---|---|
| `account_id` | path | integer | sim | The numeric ID of the account |
| `hook_id` | path | integer | sim | The numeric ID of the integration hook |

**Corpo** (`application/json`, esquema `integrations_hook_update_payload`, obrigatório):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `status` | integer |  | The status of the integration (0 for inactive, 1 for active) |
| `settings` | object |  | The settings required by the integration |

**Respostas:** `200` Success → `integrations_hook` · `401` Unauthorized → `bad_request_error`

### DELETE `/api/v1/accounts/{account_id}/integrations/hooks/{hook_id}`
**Delete an Integration Hook** · `delete-an-integration-hook` · etiqueta: Integrations · autenticação: userApiKey, userBearerAuth

> Delete an Integration Hook

| Parâmetro | Onde | Tipo | Obrig. | Descrição |
|---|---|---|---|---|
| `account_id` | path | integer | sim | The numeric ID of the account |
| `hook_id` | path | integer | sim | The numeric ID of the integration hook |

**Respostas:** `200` Success · `401` Unauthorized → `bad_request_error` · `404` The hook does not exist in the account → `bad_request_error`

## Campaigns

### GET `/api/v1/accounts/{account_id}/campaigns`
**List campaigns** · `list-campaigns` · etiqueta: Campaigns · autenticação: userApiKey, userBearerAuth

> List all campaigns in the account. The response is an unpaginated array. Requires an account administrator and API access enabled for the account.

**Respostas:** `200` Success → lista de `campaign` · `401` Authentication failed or the user is not an account administrator · `403` API access is disabled for the account

### POST `/api/v1/accounts/{account_id}/campaigns`
**Create a campaign** · `create-campaign` · etiqueta: Campaigns · autenticação: userApiKey, userBearerAuth

> Create a campaign. For a supported messaging inbox, provide scheduled_at to schedule a one-off campaign; omitting it makes the campaign eligible for the next scheduler run. Website campaigns use trigger_rules instead. Channel-specific campaign availability and requirements still apply. One-off campaigns require at least one audience label for delivery. WhatsApp campaigns also require template_params with the selected template name, language, and any variable values. A successful creation response does not confirm delivery. Requires an account administrator and API access enabled for the account.

**Corpo** (`application/json`, esquema `campaign_create_payload`, obrigatório):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `campaign` | `campaign_fields` + object + object ou object ou object | sim | Choose the variant matching the inbox referenced by inbox_id. The channel type is stored on the inbox and cannot be inferred from this request by a schema validator. These variants describe the inputs needed for delivery; creation can accept incomplete inputs… |

**Respostas:** `200` Success → `campaign` · `401` Authentication failed or the user is not an account administrator · `403` API access is disabled for the account · `422` Campaign validation failed

### GET `/api/v1/accounts/{account_id}/campaigns/{id}`
**Get a campaign** · `get-campaign` · etiqueta: Campaigns · autenticação: userApiKey, userBearerAuth

> Retrieve a campaign using its account-scoped ID. Requires an account administrator and API access enabled for the account.

**Respostas:** `200` Success → `campaign` · `401` Authentication failed or the user is not an account administrator · `403` API access is disabled for the account

### PATCH `/api/v1/accounts/{account_id}/campaigns/{id}`
**Update a campaign** · `update-campaign` · etiqueta: Campaigns · autenticação: userApiKey, userBearerAuth

> Update campaign fields, including scheduled_at to reschedule an active one-off campaign. Completed campaigns cannot be updated. Requires an account administrator and API access enabled for the account.

**Corpo** (`application/json`, esquema `campaign_update_payload`, obrigatório):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `campaign` | `campaign_fields` | sim |  |

**Respostas:** `200` Success → `campaign` · `401` Authentication failed or the user is not an account administrator · `403` API access is disabled for the account · `422` Campaign validation failed

### DELETE `/api/v1/accounts/{account_id}/campaigns/{id}`
**Delete a campaign** · `delete-campaign` · etiqueta: Campaigns · autenticação: userApiKey, userBearerAuth

> Delete a campaign from the account. Requires an account administrator and API access enabled for the account.

**Respostas:** `200` Success · `401` Authentication failed or the user is not an account administrator · `403` API access is disabled for the account

## Audit Logs

### GET `/api/v1/accounts/{account_id}/audit_logs`
**List Audit Logs in Account** · `get-account-audit-logs` · etiqueta: Audit Logs · autenticação: userApiKey, userBearerAuth

> Get Details of Audit Log entries for an Account. This endpoint is only available in Enterprise editions and requires the audit_logs feature to be enabled.

| Parâmetro | Onde | Tipo | Obrig. | Descrição |
|---|---|---|---|---|
| `page` | query | integer |  | Page number for pagination |
| `q` | query | string |  | Filter entries by the name or email of the user who performed the action |
| `types` | query | lista de string |  | Filter entries by the type of the audited record |
| `since` | query | integer |  | Only return entries created at or after this unix timestamp |
| `until` | query | integer |  | Only return entries created at or before this unix timestamp |
| `sort` | query | string (`desc`, `asc`) |  | Order of the entries by creation time |

**Respostas:** `200` Success → object · `403` Access denied → `bad_request_error` · `422` Feature not enabled or not available in current plan → `bad_request_error`

## Help Center

### GET `/api/v1/accounts/{account_id}/portals`
**List all portals in an account** · `get-portal` · etiqueta: Help Center · autenticação: userApiKey, userBearerAuth

> Get details of portals in an Account

| Parâmetro | Onde | Tipo | Obrig. | Descrição |
|---|---|---|---|---|
| `account_id` | path | integer | sim | The numeric ID of the account |

**Respostas:** `200` Success → `portal` · `403` Access denied → `bad_request_error`

### POST `/api/v1/accounts/{account_id}/portals`
**Add a new portal** · `add-new-portal-to-account` · etiqueta: Help Center · autenticação: userApiKey, userBearerAuth

> Add a new portal to account

**Corpo** (`application/json`, esquema `portal_create_update_payload`, obrigatório):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `color` | string |  | Header color for help-center in hex format |
| `custom_domain` | string |  | Custom domain to display help center. |
| `header_text` | string |  | Help center header |
| `homepage_link` | string |  | link to main dashboard |
| `name` | string |  | Name for the portal |
| `page_title` | string |  | Page title for the portal |
| `slug` | string |  | Slug for the portal to display in link |
| `archived` | boolean |  | Status to check if portal is live |
| `config` | object |  | Configuration about supporting locales |

**Respostas:** `200` Success → `portal` · `403` Access denied → `bad_request_error`

### GET `/api/v1/accounts/{account_id}/portals/{portal_slug}`
**Get a portal details** · `get-details-of-a-single-portal` · etiqueta: Help Center · autenticação: userApiKey, userBearerAuth

> Get the details of a portal in the account

| Parâmetro | Onde | Tipo | Obrig. | Descrição |
|---|---|---|---|---|
| `account_id` | path | integer | sim | The numeric ID of the account |
| `portal_slug` | path | string | sim | The slug of the portal. The numeric portal ID is not accepted. |

**Respostas:** `200` Success → `portal_item` · `401` Unauthorized → `bad_request_error` · `404` The given portal slug does not exist in the account → `bad_request_error`

### PATCH `/api/v1/accounts/{account_id}/portals/{portal_slug}`
**Update a portal** · `update-portal-to-account` · etiqueta: Help Center · autenticação: userApiKey, userBearerAuth

> Update a portal to account

| Parâmetro | Onde | Tipo | Obrig. | Descrição |
|---|---|---|---|---|
| `account_id` | path | integer | sim | The numeric ID of the account |
| `portal_slug` | path | string | sim | The slug of the portal. The numeric portal ID is not accepted. |

**Corpo** (`application/json`, esquema `portal_create_update_payload`, obrigatório):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `color` | string |  | Header color for help-center in hex format |
| `custom_domain` | string |  | Custom domain to display help center. |
| `header_text` | string |  | Help center header |
| `homepage_link` | string |  | link to main dashboard |
| `name` | string |  | Name for the portal |
| `page_title` | string |  | Page title for the portal |
| `slug` | string |  | Slug for the portal to display in link |
| `archived` | boolean |  | Status to check if portal is live |
| `config` | object |  | Configuration about supporting locales |

**Respostas:** `200` Success → `portal_single` · `403` Access denied → `bad_request_error` · `404` Portal not found → `bad_request_error`

### POST `/api/v1/accounts/{account_id}/portals/{portal_slug}/articles`
**Add a new article** · `add-new-article-to-account` · etiqueta: Help Center · autenticação: userApiKey, userBearerAuth

> Add a new article to portal

**Corpo** (`application/json`, esquema `article_create_update_payload`, obrigatório):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `title` | string |  | The title of the article |
| `slug` | string |  | The slug of the article |
| `position` | integer |  | article position in category |
| `content` | string |  | The text content. |
| `description` | string |  | The description of the article |
| `category_id` | integer |  | The category id of the article |
| `author_id` | integer |  | The author agent id of the article |
| `associated_article_id` | integer |  | To associate similar articles to each other, e.g to provide the link for the reference. |
| `status` | integer |  | The status of the article. 0 for draft, 1 for published, 2 for archived |
| `locale` | string |  | The locale of the article |
| `meta` | object |  | Use for search |

**Respostas:** `200` Success → `article` · `403` Access denied → `bad_request_error`

### POST `/api/v1/accounts/{account_id}/portals/{portal_slug}/categories`
**Add a new category** · `add-new-category-to-account` · etiqueta: Help Center · autenticação: userApiKey, userBearerAuth

> Add a new category to portal

**Corpo** (`application/json`, esquema `category_create_update_payload`, obrigatório):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `name` | string |  | The name of the category |
| `description` | string |  | A description for the category |
| `position` | integer |  | Category position in the portal list to sort |
| `slug` | string |  | The category slug used in the URL |
| `locale` | string |  | The locale of the category |
| `icon` | string |  | The icon of the category as a string (emoji) |
| `parent_category_id` | integer |  | To define parent category, e.g product documentation has multiple level features in sales category or in engineering category. |
| `associated_category_id` | integer |  | To associate similar categories to each other, e.g same category of product documentation in different languages |

**Respostas:** `200` Success → `category` · `403` Access denied → `bad_request_error`

## Ver também

[[000 - INTERLEADS (indice)]] · [[ILD - Como Chamar a API]] · [[ILD - API - Esquemas]] · [[ILD - Conta Domoby]]
