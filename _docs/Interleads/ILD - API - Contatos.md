---
titulo: "Interleads — Contatos, etiquetas do contato, atributos personalizados e filtros salvos"
tipo: referencia
data: 2026-12-10
atualizado: 2026-12-10
origem: "especificação OpenAPI oficial do Chatwoot (repositório chatwoot/chatwoot, pasta swagger/, commit d5c8c83), gerada por script; a Interleads roda sobre o Chatwoot"
tags: [interleads, api, chatwoot, referencia, contacts, contact-labels, custom-attributes]
---

# 📘 ILD - API - Contatos

> [!info] De onde vem e como ler
> **Gerada da especificação oficial do Chatwoot** (a base da Interleads), não escrita à mão. Fonte: `chatwoot/chatwoot`, pasta `swagger/`, commit `d5c8c83` (versão 4.20.3 do Chatwoot, de 2026-12-10). A nossa instância diz `5.6.0` em `GET /api` — é a numeração da própria Interleads por cima do Chatwoot. Rotas que a Interleads acrescentou estão em [[ILD - Recursos Proprios da Interleads]].
> - **Na conta da Domoby, `{account_id}` = `48`.** Base: `https://appchat01.interleads.chat`.
> - Autenticação, paginação e erros: [[ILD - Como Chamar a API]]. Ids da nossa conta: [[ILD - Conta Domoby]].
> - Os esquemas citados (`contact`, `conversation`…) estão em [[ILD - API - Esquemas]].
> - Textos das rotas em inglês, como na fonte. ✅ = rota que a plataforma já usa e foi provada na conta 48 (09/12/2026).


**O que tem aqui:** buscar, criar, atualizar e mesclar contatos; ligar contato a uma caixa (`contact_inboxes`); conversas do contato; etiquetas do contato; definições de atributos personalizados; filtros salvos.

## Sumário

`…` = `/api/v1/accounts/{account_id}`.

| Grupo | Método | Rota | O que faz |
|---|---|---|---|
| Contacts | `POST` | `…/actions/contact_merge` | Merge Contacts |
| Contacts | `GET` | `…/contacts` | List Contacts |
| Contacts | `POST` | `…/contacts` | Create Contact ✅ |
| Contacts | `POST` | `…/contacts/export` | Queue a contact export from Contacts |
| Contacts | `POST` | `…/contacts/filter` | Contact Filter |
| Contacts | `GET` | `…/contacts/search` | Search Contacts ✅ |
| Contacts | `GET` | `…/contacts/{id}` | Show Contact ✅ |
| Contacts | `PUT` | `…/contacts/{id}` | Update Contact |
| Contacts | `DELETE` | `…/contacts/{id}` | Delete Contact |
| Contacts | `POST` | `…/contacts/{id}/contact_inboxes` | Create contact inbox ✅ |
| Contacts | `GET` | `…/contacts/{id}/contactable_inboxes` | Get Contactable Inboxes |
| Contacts | `GET` | `…/contacts/{id}/conversations` | Contact Conversations ✅ |
| Contacts | `GET` | `…/data_exports` | List data exports |
| Contacts | `POST` | `…/data_exports` | Create a data export |
| Contacts | `POST` | `…/data_exports/preview` | Preview conversation export |
| Contacts | `GET` | `…/data_exports/{id}` | View a data export |
| Contacts | `GET` | `…/data_exports/{id}/download` | Download an export |
| Contacts | `POST` | `…/data_exports/{id}/rerun` | Run a previous contact export again |
| Contacts | `POST` | `…/data_exports/{id}/retry` | Retry a failed or stalled export |
| Contact Labels | `GET` | `…/contacts/{id}/labels` | List Labels |
| Contact Labels | `POST` | `…/contacts/{id}/labels` | Add Labels |
| Custom Attributes | `GET` | `…/custom_attribute_definitions` | List all custom attributes in an account ✅ |
| Custom Attributes | `POST` | `…/custom_attribute_definitions` | Add a new custom attribute |
| Custom Attributes | `GET` | `…/custom_attribute_definitions/{id}` | Get a custom attribute details |
| Custom Attributes | `PATCH` | `…/custom_attribute_definitions/{id}` | Update custom attribute in Account |
| Custom Attributes | `DELETE` | `…/custom_attribute_definitions/{id}` | Remove a custom attribute from account |
| Custom Filters | `GET` | `…/custom_filters` | List all custom filters |
| Custom Filters | `POST` | `…/custom_filters` | Create a custom filter |
| Custom Filters | `GET` | `…/custom_filters/{custom_filter_id}` | Get a custom filter details |
| Custom Filters | `PATCH` | `…/custom_filters/{custom_filter_id}` | Update a custom filter |
| Custom Filters | `DELETE` | `…/custom_filters/{custom_filter_id}` | Delete a custom filter |

## Contacts

### POST `/api/v1/accounts/{account_id}/actions/contact_merge`
**Merge Contacts** · `contactMerge` · etiqueta: Contacts · autenticação: userApiKey, userBearerAuth

> Merge two contacts into a single contact. The base contact remains and receives all
> data from the mergee contact. After the merge, the mergee contact is permanently deleted.
> 
> This action is irreversible. All conversations, labels, and custom attributes from the
> mergee contact will be moved to the base contact.

**Corpo** (`application/json`, esquema `inline`, obrigatório):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `base_contact_id` | integer | sim | ID of the contact that will remain after the merge and receive all data |
| `mergee_contact_id` | integer | sim | ID of the contact that will be merged into the base contact and deleted |

**Respostas:** `200` Contacts merged successfully → `contact_base` · `400` Bad request - invalid contact IDs or contacts cannot be merged → `bad_request_error` · `401` Unauthorized → `bad_request_error` · `404` One or both contacts not found → `bad_request_error`

### GET `/api/v1/accounts/{account_id}/contacts`
**List Contacts** · `contactList` · etiqueta: Contacts · autenticação: userApiKey, userBearerAuth

> Listing all the resolved contacts with pagination (Page size = 15). Resolved contacts are the ones with a value for identifier, email or phone number

| Parâmetro | Onde | Tipo | Obrig. | Descrição |
|---|---|---|---|---|
| `account_id` | path | integer | sim | The numeric ID of the account |
| `sort` | query | string (`name`, `email`, `phone_number`, `last_activity_at`, `-name`, `-email`, `-phone_number`, `-last_activity_at`) |  | The attribute by which list should be sorted |
| `page` | query | integer |  | The page parameter |

**Respostas:** `200` Success → `contacts_list_response` · `400` Bad Request Error → `bad_request_error`

### POST `/api/v1/accounts/{account_id}/contacts` ✅
**Create Contact** · `contactCreate` · etiqueta: Contacts · autenticação: userApiKey, userBearerAuth

> Create a new Contact

| Parâmetro | Onde | Tipo | Obrig. | Descrição |
|---|---|---|---|---|
| `account_id` | path | integer | sim | The numeric ID of the account |

**Corpo** (`application/json`, esquema `contact_create_payload`, obrigatório):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `inbox_id` | number | sim | ID of the inbox to which the contact belongs |
| `name` | string |  | name of the contact |
| `email` | string |  | email of the contact |
| `blocked` | boolean |  | whether the contact is blocked or not |
| `phone_number` | string |  | phone number of the contact |
| `avatar` | string (binary) |  | Send the form data with the avatar image binary or use the avatar_url |
| `avatar_url` | string |  | The url to a jpeg, png file for the contact avatar |
| `identifier` | string |  | A unique identifier for the contact in external system |
| `additional_attributes` | object |  | An object where you can store additional attributes for contact. example {"type":"customer", "age":30} |
| `custom_attributes` | object |  | An object where you can store custom attributes for contact. example {"type":"customer", "age":30}, this should have a valid custom attribute definition. |

**Respostas:** `200` Success → `extended_contact` · `400` Bad Request Error → `bad_request_error`

### POST `/api/v1/accounts/{account_id}/contacts/export`
**Queue a contact export from Contacts** · `contactExport` · etiqueta: Contacts · autenticação: userApiKey, userBearerAuth

> The existing Contacts endpoint returns an empty success response. The export appears in the account export history.

| Parâmetro | Onde | Tipo | Obrig. | Descrição |
|---|---|---|---|---|
| `account_id` | path | integer | sim | The numeric ID of the account |

**Corpo** (`application/json`, esquema `inline`):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `data_type` | string (`contacts`) |  |  |
| `column_names` | lista de string |  | Contact column names to export. Omitted or empty uses the default columns. |
| `payload` | lista de object |  | Contact filters, using the same format as POST /contacts/filter. A non-empty payload takes precedence over label. |
| `payload[].attribute_key` | string | sim |  |
| `payload[].attribute_model` | string/null |  |  |
| `payload[].filter_operator` | string | sim |  |
| `payload[].query_operator` | string/null |  |  |
| `payload[].custom_attribute_type` | string/null |  |  |
| `payload[].values` | lista de string/number/boolean | sim | Values must match the selected attribute and operator; text attributes require strings. |
| `payload[].timezone` | string |  | IANA timezone for date filters. Omit to use UTC. |
| `label` | string |  | An existing account label to select contacts when payload is absent or empty. Empty selects all resolved contacts. |
| `scope_name` | string |  | Display name for the selection. Does not filter contacts. |

**Respostas:** `200` The contact export was queued. · `401` Authentication or export permission required. · `422` Invalid contact export options. · `409` Both account export slots are occupied. → `data_export_capacity_conflict`

### POST `/api/v1/accounts/{account_id}/contacts/filter`
**Contact Filter** · `contactFilter` · etiqueta: Contacts · autenticação: userApiKey, userBearerAuth

> Filter contacts with custom filter options and pagination

| Parâmetro | Onde | Tipo | Obrig. | Descrição |
|---|---|---|---|---|
| `account_id` | path | integer | sim | The numeric ID of the account |
| `page` | query | number |  |  |

**Corpo** (`application/json`, esquema `inline`, obrigatório):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `payload` | lista de object |  |  |
| `payload[].attribute_key` | string |  | filter attribute name |
| `payload[].filter_operator` | string (`equal_to`, `not_equal_to`, `contains`, `does_not_contain`) |  | filter operator name |
| `payload[].values` | lista de string |  | array of the attribute values to filter |
| `payload[].timezone` | string |  | IANA timezone for created_at and last_activity_at date comparisons, including days_before. Omit to retain UTC behavior. Date-only custom attributes are not converted. |
| `payload[].query_operator` | string (`AND`, `OR`) |  | query operator name |

**Respostas:** `200` Success → `contacts_list_response` · `400` Bad Request Error → `bad_request_error`

### GET `/api/v1/accounts/{account_id}/contacts/search` ✅
**Search Contacts** · `contactSearch` · etiqueta: Contacts · autenticação: userApiKey, userBearerAuth

> Search the resolved contacts using a search key, currently supports email search (Page size = 15). Resolved contacts are the ones with a value for identifier, email or phone number

| Parâmetro | Onde | Tipo | Obrig. | Descrição |
|---|---|---|---|---|
| `account_id` | path | integer | sim | The numeric ID of the account |
| `q` | query | string |  | Search using contact `name`, `identifier`, `email` or `phone number` |
| `sort` | query | string (`name`, `email`, `phone_number`, `last_activity_at`, `-name`, `-email`, `-phone_number`, `-last_activity_at`) |  | The attribute by which list should be sorted |
| `page` | query | integer |  | The page parameter |

**Respostas:** `200` Success → `contacts_list_response` · `401` Authentication error → `bad_request_error`

### GET `/api/v1/accounts/{account_id}/contacts/{id}` ✅
**Show Contact** · `contactDetails` · etiqueta: Contacts · autenticação: userApiKey, userBearerAuth

> Get a contact belonging to the account using ID

**Respostas:** `200` Success → `contact_show_response` · `404` Contact not found → `bad_request_error` · `403` Access denied → `bad_request_error`

### PUT `/api/v1/accounts/{account_id}/contacts/{id}`
**Update Contact** · `contactUpdate` · etiqueta: Contacts · autenticação: userApiKey, userBearerAuth

> Update a contact belonging to the account using ID

**Corpo** (`application/json`, esquema `contact_update_payload`, obrigatório):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `name` | string |  | name of the contact |
| `email` | string |  | email of the contact |
| `blocked` | boolean |  | whether the contact is blocked or not |
| `phone_number` | string |  | phone number of the contact |
| `avatar` | string (binary) |  | Send the form data with the avatar image binary or use the avatar_url |
| `avatar_url` | string |  | The url to a jpeg, png file for the contact avatar |
| `identifier` | string |  | A unique identifier for the contact in external system |
| `additional_attributes` | object |  | An object where you can store additional attributes for contact. example {"type":"customer", "age":30} |
| `custom_attributes` | object |  | An object where you can store custom attributes for contact. example {"type":"customer", "age":30}, this should have a valid custom attribute definition. |

**Respostas:** `204` Success → `contact_base` · `404` Contact not found → `bad_request_error` · `403` Access denied → `bad_request_error`

### DELETE `/api/v1/accounts/{account_id}/contacts/{id}`
**Delete Contact** · `contactDelete` · etiqueta: Contacts · autenticação: userApiKey, userBearerAuth

> Delete a contact belonging to the account using ID

**Respostas:** `200` Success · `401` Unauthorized → `bad_request_error` · `404` Contact not found → `bad_request_error`

### POST `/api/v1/accounts/{account_id}/contacts/{id}/contact_inboxes` ✅
**Create contact inbox** · `contactInboxCreation` · etiqueta: Contacts · autenticação: userApiKey, userBearerAuth

> Create a contact inbox record for an inbox

| Parâmetro | Onde | Tipo | Obrig. | Descrição |
|---|---|---|---|---|
| `account_id` | path | integer | sim | The numeric ID of the account |
| `id` | path | number | sim | ID of the contact |

**Corpo** (`application/json`, esquema `inline`, obrigatório):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `inbox_id` | number | sim | The ID of the inbox |
| `source_id` | string |  | Contact Inbox Source Id |

**Respostas:** `200` Success → `contact_inboxes` · `401` Authentication error → `bad_request_error` · `422` Incorrect payload → `bad_request_error`

### GET `/api/v1/accounts/{account_id}/contacts/{id}/contactable_inboxes`
**Get Contactable Inboxes** · `contactableInboxesGet` · etiqueta: Contacts · autenticação: userApiKey, userBearerAuth

> Get List of contactable Inboxes

| Parâmetro | Onde | Tipo | Obrig. | Descrição |
|---|---|---|---|---|
| `account_id` | path | integer | sim | The numeric ID of the account |
| `id` | path | number | sim | ID of the contact |

**Respostas:** `200` Success → `contactable_inboxes_response` · `401` Authentication error → `bad_request_error` · `422` Incorrect payload → `bad_request_error`

### GET `/api/v1/accounts/{account_id}/contacts/{id}/conversations` ✅
**Contact Conversations** · `contactConversations` · etiqueta: Contacts · autenticação: userApiKey, userBearerAuth

> Get conversations associated with that contact

| Parâmetro | Onde | Tipo | Obrig. | Descrição |
|---|---|---|---|---|
| `id` | path | number | sim | ID of the contact |

**Respostas:** `200` Success → `contact_conversations_response` · `404` Contact not found → `bad_request_error` · `403` Access denied → `bad_request_error`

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

### POST `/api/v1/accounts/{account_id}/data_exports/{id}/rerun`
**Run a previous contact export again** · `dataExportRerun` · etiqueta: Contacts · autenticação: userApiKey, userBearerAuth

> Creates a new contact export using the saved selection. Migrate to POST /api/v1/accounts/{account_id}/data_exports with the previous entry's export_options.

**Respostas:** `200` Newly created export. → `data_export` · `401` Contact export permission required. · `404` Export unavailable in this account. · `409` Both account export slots are occupied. → `data_export_capacity_conflict` · `422` The export is still running or its selection is invalid.

### POST `/api/v1/accounts/{account_id}/data_exports/{id}/retry`
**Retry a failed or stalled export** · `dataExportRetry` · etiqueta: Contacts, Conversations · autenticação: userApiKey, userBearerAuth

> Re-evaluate the saved criteria on a new attempt of the same entry.

**Respostas:** `200` Export entry. → `data_export` · `401` Authentication or export permission required. · `404` Export unavailable in this account. · `409` The account is at capacity or this export cannot be retried. → `data_export_capacity_conflict` ou object

## Contact Labels

### GET `/api/v1/accounts/{account_id}/contacts/{id}/labels`
**List Labels** · `list-all-labels-of-a-contact` · etiqueta: Contact Labels · autenticação: userApiKey, userBearerAuth

> Lists all the labels of a contact

**Respostas:** `200` Success → `contact_labels` · `401` Unauthorized → `bad_request_error` · `404` Contact not found → `bad_request_error`

### POST `/api/v1/accounts/{account_id}/contacts/{id}/labels`
**Add Labels** · `contact-add-labels` · etiqueta: Contact Labels · autenticação: userApiKey, userBearerAuth

> Add labels to a contact. Note that this API would overwrite the existing list of labels associated to the conversation.

**Corpo** (`application/json`, esquema `inline`, obrigatório):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `labels` | lista de string | sim | Array of labels (comma-separated strings) |

**Respostas:** `200` Success → `contact_labels` · `401` Unauthorized → `bad_request_error` · `404` Contact not found → `bad_request_error`

## Custom Attributes

### GET `/api/v1/accounts/{account_id}/custom_attribute_definitions` ✅
**List all custom attributes in an account** · `get-account-custom-attribute` · etiqueta: Custom Attributes · autenticação: userApiKey, userBearerAuth

> Get details of custom attributes in an Account

| Parâmetro | Onde | Tipo | Obrig. | Descrição |
|---|---|---|---|---|
| `attribute_model` | query | string (`0`, `1`) | sim | conversation_attribute(0)/contact_attribute(1) |

**Respostas:** `200` Success → lista de `custom_attribute` · `403` Access denied → `bad_request_error`

### POST `/api/v1/accounts/{account_id}/custom_attribute_definitions`
**Add a new custom attribute** · `add-new-custom-attribute-to-account` · etiqueta: Custom Attributes · autenticação: userApiKey, userBearerAuth

> Add a new custom attribute to account

**Corpo** (`application/json`, esquema `custom_attribute_create_update_payload`, obrigatório):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `attribute_display_name` | string |  | Attribute display name |
| `attribute_display_type` | integer |  | Attribute display type (text- 0, number- 1, currency- 2, percent- 3, link- 4, date- 5, list- 6, checkbox- 7) |
| `attribute_description` | string |  | Attribute description |
| `attribute_key` | string |  | Attribute unique key value |
| `attribute_values` | lista de string |  | Attribute values |
| `attribute_model` | integer |  | Attribute type(conversation_attribute- 0, contact_attribute- 1) |
| `regex_pattern` | string |  | Regex pattern (Only applicable for type- text). The regex pattern is used to validate the attribute value(s). |
| `regex_cue` | string |  | Regex cue message (Only applicable for type- text). The cue message is shown when the regex pattern is not matched. |

**Respostas:** `200` Success → `custom_attribute` · `403` Access denied → `bad_request_error`

### GET `/api/v1/accounts/{account_id}/custom_attribute_definitions/{id}`
**Get a custom attribute details** · `get-details-of-a-single-custom-attribute` · etiqueta: Custom Attributes · autenticação: userApiKey, userBearerAuth

> Get the details of a custom attribute in the account

| Parâmetro | Onde | Tipo | Obrig. | Descrição |
|---|---|---|---|---|
| `account_id` | path | integer | sim | The numeric ID of the account |
| `id` | path | integer | sim | The ID of the custom attribute to be updated. |

**Respostas:** `200` Success → `custom_attribute` · `401` Unauthorized → `bad_request_error` · `404` The given attribute ID does not exist in the account → `bad_request_error`

### PATCH `/api/v1/accounts/{account_id}/custom_attribute_definitions/{id}`
**Update custom attribute in Account** · `update-custom-attribute-in-account` · etiqueta: Custom Attributes · autenticação: userApiKey, userBearerAuth

> Update a custom attribute in account

| Parâmetro | Onde | Tipo | Obrig. | Descrição |
|---|---|---|---|---|
| `id` | path | integer | sim | The ID of the custom attribute to be updated. |

**Corpo** (`application/json`, esquema `custom_attribute_create_update_payload`, obrigatório):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `attribute_display_name` | string |  | Attribute display name |
| `attribute_display_type` | integer |  | Attribute display type (text- 0, number- 1, currency- 2, percent- 3, link- 4, date- 5, list- 6, checkbox- 7) |
| `attribute_description` | string |  | Attribute description |
| `attribute_key` | string |  | Attribute unique key value |
| `attribute_values` | lista de string |  | Attribute values |
| `attribute_model` | integer |  | Attribute type(conversation_attribute- 0, contact_attribute- 1) |
| `regex_pattern` | string |  | Regex pattern (Only applicable for type- text). The regex pattern is used to validate the attribute value(s). |
| `regex_cue` | string |  | Regex cue message (Only applicable for type- text). The cue message is shown when the regex pattern is not matched. |

**Respostas:** `200` Success → `custom_attribute` · `404` Agent not found → `bad_request_error` · `403` Access denied → `bad_request_error`

### DELETE `/api/v1/accounts/{account_id}/custom_attribute_definitions/{id}`
**Remove a custom attribute from account** · `delete-custom-attribute-from-account` · etiqueta: Custom Attributes · autenticação: userApiKey, userBearerAuth

> Remove a custom attribute from account

| Parâmetro | Onde | Tipo | Obrig. | Descrição |
|---|---|---|---|---|
| `account_id` | path | integer | sim | The numeric ID of the account |
| `id` | path | integer | sim | The ID of the custom attribute to be deleted |

**Respostas:** `200` Success · `404` Custom attribute not found → `bad_request_error` · `403` Access denied → `bad_request_error`

## Custom Filters

### GET `/api/v1/accounts/{account_id}/custom_filters`
**List all custom filters** · `list-all-filters` · etiqueta: Custom Filters · autenticação: userApiKey, userBearerAuth

> List all custom filters in a category of a user

**Respostas:** `200` Success → lista de `custom_filter` · `401` Unauthorized → `bad_request_error`

### POST `/api/v1/accounts/{account_id}/custom_filters`
**Create a custom filter** · `create-a-custom-filter` · etiqueta: Custom Filters · autenticação: userApiKey, userBearerAuth

> Create a custom filter in the account

| Parâmetro | Onde | Tipo | Obrig. | Descrição |
|---|---|---|---|---|
| `account_id` | path | integer | sim | The numeric ID of the account |

**Corpo** (`application/json`, esquema `custom_filter_create_update_payload`, obrigatório):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `name` | string |  | The name of the custom filter |
| `type` | string (`conversation`, `contact`, `report`) |  | The description about the custom filter |
| `query` | object |  | A query that needs to be saved as a custom filter |

**Respostas:** `200` Success → `custom_filter` · `401` Unauthorized → `bad_request_error`

### GET `/api/v1/accounts/{account_id}/custom_filters/{custom_filter_id}`
**Get a custom filter details** · `get-details-of-a-single-custom-filter` · etiqueta: Custom Filters · autenticação: userApiKey, userBearerAuth

> Get the details of a custom filter in the account

**Respostas:** `200` Success → `custom_filter` · `401` Unauthorized → `bad_request_error` · `404` The given team ID does not exist in the account → `bad_request_error`

### PATCH `/api/v1/accounts/{account_id}/custom_filters/{custom_filter_id}`
**Update a custom filter** · `update-a-custom-filter` · etiqueta: Custom Filters · autenticação: userApiKey, userBearerAuth

> Update a custom filter's attributes

**Corpo** (`application/json`, esquema `custom_filter_create_update_payload`, obrigatório):

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `name` | string |  | The name of the custom filter |
| `type` | string (`conversation`, `contact`, `report`) |  | The description about the custom filter |
| `query` | object |  | A query that needs to be saved as a custom filter |

**Respostas:** `200` Success → `custom_filter` · `401` Unauthorized → `bad_request_error`

### DELETE `/api/v1/accounts/{account_id}/custom_filters/{custom_filter_id}`
**Delete a custom filter** · `delete-a-custom-filter` · etiqueta: Custom Filters · autenticação: userApiKey, userBearerAuth

> Delete a custom filter from the account

**Respostas:** `200` Success · `401` Unauthorized → `bad_request_error` · `404` The custom filter does not exist in the account → `bad_request_error`

## Ver também

[[000 - INTERLEADS (indice)]] · [[ILD - Como Chamar a API]] · [[ILD - API - Esquemas]] · [[ILD - Conta Domoby]]
