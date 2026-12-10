---
titulo: "Interleads — esquemas (objetos) da API"
tipo: referencia
data: 2026-12-10
atualizado: 2026-12-10
origem: "especificação OpenAPI oficial do Chatwoot (repositório chatwoot/chatwoot, pasta swagger/, commit d5c8c83), gerada por script; a Interleads roda sobre o Chatwoot"
tags: [interleads, api, chatwoot, referencia, esquemas]
---

# 📘 ILD - API - Esquemas

> [!info] De onde vem e como ler
> **Gerada da especificação oficial do Chatwoot** (a base da Interleads), não escrita à mão. Fonte: `chatwoot/chatwoot`, pasta `swagger/`, commit `d5c8c83` (versão 4.20.3 do Chatwoot, de 2026-12-10). A nossa instância diz `5.6.0` em `GET /api` — é a numeração da própria Interleads por cima do Chatwoot. Rotas que a Interleads acrescentou estão em [[ILD - Recursos Proprios da Interleads]].
> - **Na conta da Domoby, `{account_id}` = `48`.** Base: `https://appchat01.interleads.chat`.
> - Autenticação, paginação e erros: [[ILD - Como Chamar a API]]. Ids da nossa conta: [[ILD - Conta Domoby]].
> - Os esquemas citados (`contact`, `conversation`…) estão em [[ILD - API - Esquemas]].
> - Textos das rotas em inglês, como na fonte. ✅ = rota que a plataforma já usa e foi provada na conta 48 (09/12/2026).


Cada esquema com os seus campos (até 2 níveis). Os pedidos e respostas das notas de rotas citam estes nomes.

## Sumário

`account` · `account_branded_email_layout_payload` · `account_create_update_payload` · `account_detail` · `account_show_response` · `account_summary` · `account_update_payload` · `account_user` · `account_user_create_update_payload` · `agent` · `agent_bot` · `agent_bot_create_update_payload` · `agent_conversation_metrics` · `agent_create_payload` · `agent_summary` · `agent_update_payload` · `article` · `article_create_update_payload` · `audit_log` · `automation_rule` · `automation_rule_create_update_payload` · `automation_rule_item` · `bad_request_error` · `branded_email_layout` · `campaign` · `campaign_create_payload` · `campaign_fields` · `campaign_update_payload` · `campaign_whatsapp_template_params` · `canned_response` · `canned_response_create_update_payload` · `category` · `category_create_update_payload` · `channel_summary` · `contact` · `contact_base` · `contact_conversation_message` · `contact_conversations` · `contact_conversations_response` · `contact_create_payload` · `contact_detail` · `contact_export_options` · `contact_inbox` · `contact_inboxes` · `contact_labels` · `contact_list` · `contact_list_item` · `contact_meta` · `contact_show_response` · `contact_update_payload` · `contactable_inboxes` · `contactable_inboxes_response` · `contacts_list_response` · `conversation` · `conversation_create_payload` · `conversation_export_options` · `conversation_labels` · `conversation_list` · `conversation_message_create_payload` · `conversation_messages` · `conversation_meta` · `conversation_show` · `conversation_status_toggle` · `custom_attribute` · `custom_attribute_create_update_payload` · `custom_filter` · `custom_filter_create_update_payload` · `data_export` · `data_export_capacity_conflict` · `data_export_page` · `extended_contact` · `first_response_time_distribution` · `generic_id` · `inbox` · `inbox_contact` · `inbox_create_api_channel_payload` · `inbox_create_email_channel_payload` · `inbox_create_line_channel_payload` · `inbox_create_payload` · `inbox_create_sms_channel_payload` · `inbox_create_telegram_channel_payload` · `inbox_create_web_widget_channel_payload` · `inbox_create_whatsapp_channel_payload` · `inbox_label_matrix` · `inbox_summary` · `inbox_update_api_channel_payload` · `inbox_update_email_channel_payload` · `inbox_update_line_channel_payload` · `inbox_update_payload` · `inbox_update_sms_channel_payload` · `inbox_update_telegram_channel_payload` · `inbox_update_web_widget_channel_payload` · `inbox_update_whatsapp_channel_payload` · `integrations_app` · `integrations_hook` · `integrations_hook_create_payload` · `integrations_hook_update_payload` · `label` · `label_create_update_payload` · `message` · `message_detailed` · `outgoing_messages_count` · `platform_account` · `platform_agent_bot_create_update_payload` · `portal` · `portal_config` · `portal_create_update_payload` · `portal_item` · `portal_logo` · `portal_meta` · `portal_single` · `public_contact` · `public_contact_create_update_payload` · `public_contact_record` · `public_conversation` · `public_conversation_create_payload` · `public_inbox` · `public_message` · `public_message_attachment` · `public_message_create_payload` · `public_message_sender` · `public_message_update_payload` · `reporting_event` · `reporting_event_meta` · `reporting_events_list_response` · `request_error` · `team` · `team_create_update_payload` · `team_summary` · `user` · `user_create_update_payload` · `webhook` · `webhook_create_update_payload`

## `account`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `id` | number |  | Account ID |
| `name` | string |  | Name of the account |
| `role` | string (`administrator`, `agent`) |  | The user role in the account |

## `account_branded_email_layout_payload`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `branded_email_layout` | string/null |  | Account-scoped Liquid HTML layout for branded email replies. Maximum length is 262,144 characters. Blank or null removes the account override. |

## `account_create_update_payload`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `name` | string |  | Name of the account |
| `locale` | string |  | The locale of the account |
| `domain` | string |  | The domain of the account |
| `support_email` | string |  | The support email of the account |
| `status` | string (`active`, `suspended`) |  | The status of the account |
| `limits` | object |  | The limits of the account |
| `custom_attributes` | object |  | The custom attributes of the account |

## `account_detail`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `id` | number |  | Account ID |
| `name` | string |  | Name of the account |
| `locale` | string |  | The locale of the account |
| `domain` | string |  | The domain of the account |
| `support_email` | string |  | The support email of the account |
| `status` | string |  | The status of the account |
| `created_at` | string (date-time) |  | The creation date of the account |
| `cache_keys` | object |  | Cache keys for the account |
| `features` | object |  | Enabled features for the account |
| `settings` | object |  | Account settings |
| `settings.auto_resolve_after` | number |  | Auto resolve conversations after specified minutes |
| `settings.auto_resolve_message` | string |  | Message to send when auto resolving |
| `settings.auto_resolve_ignore_waiting` | boolean |  | Whether to ignore waiting conversations for auto resolve |
| `custom_attributes` | object |  | Custom attributes of the account |
| `custom_attributes.plan_name` | string/null |  | Subscription plan name |
| `custom_attributes.subscribed_quantity` | number/null |  | Subscribed quantity |
| `custom_attributes.subscription_status` | string/null |  | Subscription status |
| `custom_attributes.subscription_ends_on` | string/null (date) |  | Subscription end date |
| `custom_attributes.industry` | string |  | Industry type |
| `custom_attributes.company_size` | string |  | Company size |
| `custom_attributes.timezone` | string |  | Account timezone |
| `custom_attributes.logo` | string |  | Account logo URL |
| `custom_attributes.onboarding_step` | string |  | Current onboarding step |
| `custom_attributes.marked_for_deletion_at` | string (date-time) |  | When account was marked for deletion |
| `custom_attributes.marked_for_deletion_reason` | string |  | Reason for account deletion |

## `account_show_response`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `id` | number |  | Account ID |
| `name` | string |  | Name of the account |
| `locale` | string |  | The locale of the account |
| `domain` | string |  | The domain of the account |
| `support_email` | string |  | The support email of the account |
| `status` | string |  | The status of the account |
| `created_at` | string (date-time) |  | The creation date of the account |
| `cache_keys` | object |  | Cache keys for the account |
| `features` | object |  | Enabled features for the account |
| `settings` | object |  | Account settings |
| `settings.auto_resolve_after` | number |  | Auto resolve conversations after specified minutes |
| `settings.auto_resolve_message` | string |  | Message to send when auto resolving |
| `settings.auto_resolve_ignore_waiting` | boolean |  | Whether to ignore waiting conversations for auto resolve |
| `custom_attributes` | object |  | Custom attributes of the account |
| `custom_attributes.plan_name` | string/null |  | Subscription plan name |
| `custom_attributes.subscribed_quantity` | number/null |  | Subscribed quantity |
| `custom_attributes.subscription_status` | string/null |  | Subscription status |
| `custom_attributes.subscription_ends_on` | string/null (date) |  | Subscription end date |
| `custom_attributes.industry` | string |  | Industry type |
| `custom_attributes.company_size` | string |  | Company size |
| `custom_attributes.timezone` | string |  | Account timezone |
| `custom_attributes.logo` | string |  | Account logo URL |
| `custom_attributes.onboarding_step` | string |  | Current onboarding step |
| `custom_attributes.marked_for_deletion_at` | string (date-time) |  | When account was marked for deletion |
| `custom_attributes.marked_for_deletion_reason` | string |  | Reason for account deletion |
| `latest_chatwoot_version` | string/null |  | Latest version of Chatwoot available |
| `subscribed_features` | lista de string |  | List of subscribed enterprise features (if enterprise edition is enabled) |

## `account_summary`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `avg_first_response_time` | string |  |  |
| `avg_resolution_time` | string |  |  |
| `conversations_count` | number |  |  |
| `incoming_messages_count` | number |  |  |
| `outgoing_messages_count` | number |  |  |
| `resolutions_count` | number |  |  |
| `previous` | object |  |  |
| `previous.avg_first_response_time` | string |  |  |
| `previous.avg_resolution_time` | string |  |  |
| `previous.conversations_count` | number |  |  |
| `previous.incoming_messages_count` | number |  |  |
| `previous.outgoing_messages_count` | number |  |  |
| `previous.resolutions_count` | number |  |  |

## `account_update_payload`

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

## `account_user`

> Array of account users

Lista de object.

## `account_user_create_update_payload`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `user_id` | integer | sim | The ID of the user |
| `role` | string | sim | whether user is an administrator or agent |

## `agent`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `id` | integer |  |  |
| `account_id` | integer |  |  |
| `availability_status` | string (`online`, `busy`, `offline`) |  | The effective availability status of the agent, derived from the configured availability, auto-offline setting, and current presence. To update an agent's configured availability, use the availability field in create or update requests. |
| `auto_offline` | boolean |  | Whether the agent is automatically marked offline when they are away. |
| `confirmed` | boolean |  | Whether the agent has confirmed their email address. |
| `email` | string |  | The email of the agent |
| `available_name` | string |  | The available name of the agent |
| `name` | string |  | The name of the agent |
| `role` | string (`agent`, `administrator`) |  | The role of the agent |
| `thumbnail` | string |  | The thumbnail of the agent |
| `custom_role_id` | integer/null |  | The custom role id of the agent |

## `agent_bot`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `id` | number |  | ID of the agent bot |
| `name` | string |  | The name of the agent bot |
| `description` | string |  | The description about the agent bot |
| `thumbnail` | string |  | The thumbnail of the agent bot |
| `outgoing_url` | string |  | The webhook URL for the bot |
| `bot_type` | string |  | The type of the bot |
| `bot_config` | object |  | The configuration of the bot |
| `account_id` | number |  | Account ID if it's an account specific bot |
| `access_token` | string |  | The access token for the bot |
| `system_bot` | boolean |  | Whether the bot is a system bot |

## `agent_bot_create_update_payload`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `name` | string |  | The name of the agent bot |
| `description` | string |  | The description of the agent bot |
| `outgoing_url` | string |  | The webhook URL for the bot |
| `avatar` | string (binary) |  | Send the form data with the avatar image binary or use the avatar_url |
| `avatar_url` | string |  | The url to a jpeg, png file for the agent bot avatar |
| `bot_type` | integer |  | The type of the bot (0 for webhook) |
| `bot_config` | object |  | The configuration for the bot |

## `agent_conversation_metrics`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `id` | number |  |  |
| `name` | string |  |  |
| `email` | string |  |  |
| `thumbnail` | string |  |  |
| `availability` | string |  |  |
| `metric` | object |  |  |
| `metric.open` | number |  |  |
| `metric.unattended` | number |  |  |

## `agent_create_payload`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `name` | string | sim | Full Name of the agent |
| `email` | string | sim | Email of the Agent |
| `role` | string (`agent`, `administrator`) | sim | Whether its administrator or agent |
| `availability` | string (`online`, `busy`, `offline`) |  | The configured availability of the agent. |
| `auto_offline` | boolean |  | Whether the agent is automatically marked offline when they are away. |

## `agent_summary`

> Agent summary report containing conversation statistics grouped by agent.

Lista de object.

## `agent_update_payload`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `role` | string (`agent`, `administrator`) | sim | Whether its administrator or agent |
| `availability` | string (`online`, `busy`, `offline`) |  | The configured availability of the agent. |
| `auto_offline` | boolean |  | Whether the agent is automatically marked offline when they are away. |

## `article`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `id` | integer |  |  |
| `content` | string |  | The text content. |
| `meta` | object |  |  |
| `position` | integer |  |  |
| `status` | integer (`draft`, `published`, `archived`) |  |  |
| `title` | string |  |  |
| `slug` | string |  |  |
| `views` | integer |  |  |
| `portal_id` | integer |  |  |
| `account_id` | integer |  |  |
| `author_id` | integer |  |  |
| `category_id` | integer |  |  |
| `folder_id` | integer |  |  |
| `associated_article_id` | integer |  | To associate similar articles to each other, e.g to provide the link for the reference. |

## `article_create_update_payload`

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

## `audit_log`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `id` | integer |  | Unique identifier for the audit log entry |
| `auditable_id` | integer |  | The ID of the audited object |
| `auditable_type` | string |  | The type of the audited object (e.g., Conversation, Contact, User) |
| `auditable` | object/null |  | The audited object data. Null for message deletion entries, which are served without the message payload. |
| `associated_id` | integer |  | The ID of the associated object (typically the account ID) |
| `associated_type` | string |  | The type of the associated object |
| `user_id` | integer |  | The ID of the user who performed the action |
| `user_type` | string |  | The type of user who performed the action |
| `username` | string |  | The email/username of the user who performed the action |
| `action` | string (`create`, `update`, `destroy`) |  | The action performed on the object |
| `audited_changes` | object |  | JSON object containing the changes made to the audited object |
| `version` | integer |  | Version number of the audit log entry |
| `comment` | string/null |  | Optional comment associated with the audit log entry |
| `request_uuid` | string |  | UUID to identify the request that generated this audit log |
| `created_at` | integer |  | Unix timestamp when the audit log entry was created |
| `remote_address` | string/null |  | IP address from which the action was performed. Masked to the network portion (for example 203.0.113.x) unless the account has the audit_log_ip_address feature enabled, in which case the full address is returned. |
| `location` | string/null |  | City and country resolved from remote_address, present only when the account has the ip_lookup feature enabled and the address has been resolved. Omitted when the account returns full IP addresses. |

## `automation_rule`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `payload` | lista de `automation_rule_item` ou `automation_rule_item` |  | Response payload that contains automation rule(s) |

## `automation_rule_create_update_payload`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `name` | string |  | Rule name |
| `description` | string |  | The description about the automation and actions |
| `event_name` | string (`conversation_created`, `conversation_updated`, `conversation_resolved`, `message_created`) |  | The event when you want to execute the automation actions |
| `active` | boolean |  | Enable/disable automation rule |
| `actions` | lista de object |  | Array of actions which you want to perform when condition matches, e.g add label support if message contains content help. |
| `conditions` | lista de object |  | Array of conditions on which conversation filter would work, e.g message content contains text help. |

## `automation_rule_item`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `id` | integer |  | The ID of the automation rule |
| `account_id` | integer |  | Account Id |
| `name` | string |  | The name of the rule |
| `description` | string |  | Description to give more context about the rule |
| `event_name` | string (`conversation_created`, `conversation_updated`, `message_created`) |  | Automation Rule event, on which we call the actions(conversation_created, conversation_updated, message_created) |
| `conditions` | lista de object |  | Array of conditions on which conversation/message filter would work |
| `conditions[].values` | lista de string |  |  |
| `conditions[].attribute_key` | string |  |  |
| `conditions[].query_operator` | string |  |  |
| `conditions[].filter_operator` | string |  |  |
| `actions` | lista de object |  | Array of actions which we perform when condition matches |
| `actions[].action_name` | string |  |  |
| `actions[].action_params` | lista de string |  |  |
| `created_on` | integer |  | The timestamp when the rule was created |
| `active` | boolean |  | Enable/disable automation rule |

## `bad_request_error`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `description` | string |  |  |
| `errors` | lista de `request_error` |  |  |
| `errors[].field` | string |  |  |
| `errors[].message` | string |  |  |
| `errors[].code` | string |  |  |

## `branded_email_layout`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `branded_email_layout` | string/null |  | Account-scoped Liquid HTML layout for branded email replies. |

## `campaign`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `id` | integer |  | Account-scoped campaign ID. Use this value in campaign API paths. |
| `title` | string |  |  |
| `description` | string/null |  |  |
| `account_id` | integer |  |  |
| `inbox` | `inbox` |  |  |
| `inbox.id` | number |  | ID of the inbox |
| `inbox.name` | string |  | The name of the inbox |
| `inbox.website_url` | string/null |  | Website URL |
| `inbox.page_id` | string/null |  | Facebook Page ID associated with the inbox |
| `inbox.instagram_id` | string/null |  | Instagram account ID associated with the inbox |
| `inbox.business_id` | string/null |  | TikTok business ID associated with the inbox |
| `inbox.provider_name` | string/null |  | Provider username or page name associated with the social inbox |
| `inbox.profile_id` | string/null |  | X profile ID associated with the inbox |
| `inbox.line_channel_id` | string/null |  | LINE channel ID associated with the inbox |
| `inbox.email` | string/null |  | Email address associated with the inbox |
| `inbox.bot_name` | string/null |  | Telegram bot name associated with the inbox |
| `inbox.inbox_identifier` | string/null |  | Public identifier associated with an API inbox |
| `inbox.channel_type` | string |  | The type of the inbox |
| `inbox.avatar_url` | string |  | The avatar image of the inbox |
| `inbox.widget_color` | string/null |  | Widget Color used for customization of the widget |
| `inbox.website_token` | string/null |  | Website Token |
| `inbox.enable_auto_assignment` | boolean |  | The flag which shows whether Auto Assignment is enabled or not |
| `inbox.web_widget_script` | string/null |  | Script used to load the website widget |
| `inbox.welcome_title` | string/null |  | Welcome title to be displayed on the widget |
| `inbox.welcome_tagline` | string/null |  | Welcome tagline to be displayed on the widget |
| `inbox.greeting_enabled` | boolean |  | The flag which shows whether greeting is enabled |
| `inbox.greeting_message` | string/null |  | A greeting message when the user starts the conversation |
| `inbox.channel_id` | number |  | ID of the channel this inbox belongs to |
| `inbox.working_hours_enabled` | boolean |  | The flag which shows whether working hours feature is enabled |
| `inbox.enable_email_collect` | boolean |  | The flag to enable collecting email from contacts |
| `inbox.csat_survey_enabled` | boolean |  | The flag to enable CSAT survey |
| `inbox.auto_assignment_config` | object |  | Configuration settings for auto assignment |
| `inbox.out_of_office_message` | string/null |  | Message to show when agents are out of office |
| `inbox.working_hours` | lista de object |  | Configuration for working hours of the inbox |
| `inbox.working_hours[].day_of_week` | number |  | Day of the week (0-6, where 0 is Sunday) |
| `inbox.working_hours[].closed_all_day` | boolean |  | Whether the inbox is closed for the entire day |
| `inbox.working_hours[].open_hour` | number/null |  | Hour when inbox opens (0-23) |
| `inbox.working_hours[].open_minutes` | number/null |  | Minutes of the hour when inbox opens (0-59) |
| `inbox.working_hours[].close_hour` | number/null |  | Hour when inbox closes (0-23) |
| `inbox.working_hours[].close_minutes` | number/null |  | Minutes of the hour when inbox closes (0-59) |
| `inbox.working_hours[].open_all_day` | boolean |  | Whether the inbox is open for the entire day |
| `inbox.timezone` | string |  | Timezone configuration for the inbox |
| `inbox.callback_webhook_url` | string/null |  | Webhook URL for callbacks |
| `inbox.allow_messages_after_resolved` | boolean |  | Whether to allow messages after a conversation is resolved |
| `inbox.lock_to_single_conversation` | boolean |  | Whether to lock a contact to a single conversation |
| `inbox.sender_name_type` | string |  | Type of sender name to display (e.g., friendly) |
| `inbox.business_name` | string/null |  | Business name associated with the inbox |
| `inbox.branded_email_layout` | string/null |  | Liquid HTML layout for branded email replies. Available to administrators for Email inbox show/update responses. |
| `inbox.hmac_mandatory` | boolean/null |  | Whether HMAC verification is mandatory |
| `inbox.selected_feature_flags` | array/null |  | Selected feature flags for the inbox |
| `inbox.reply_time` | string/null |  | Expected reply time |
| `inbox.messaging_service_sid` | string/null |  | Messaging service SID for SMS providers |
| `inbox.phone_number` | string/null |  | Phone number associated with the inbox |
| `inbox.medium` | string |  | Medium of communication (e.g., sms, email) |
| `inbox.provider` | string/null |  | Provider of the channel |
| `sender` | object |  | Sender details, or an empty object when no sender is assigned. |
| `message` | string |  |  |
| `template_params` | object/null |  |  |
| `campaign_status` | string (`active`, `processing`, `completed`) |  |  |
| `campaign_type` | string (`ongoing`, `one_off`) |  | Derived from the inbox type; website campaigns are ongoing and supported messaging campaigns are one-off. |
| `enabled` | boolean |  |  |
| `scheduled_at` | integer |  | Scheduled time in Unix seconds. Only present for one-off campaigns. |
| `started_at` | integer/null |  | Start time in Unix seconds. Only present for one-off campaigns. |
| `completed_at` | integer/null |  | Completion time in Unix seconds. Only present for one-off campaigns. |
| `audience` | array/null |  | Audience for a one-off campaign. Only present for one-off campaigns. |
| `trigger_rules` | object |  |  |
| `trigger_only_during_business_hours` | boolean |  |  |
| `created_at` | string (date-time) |  |  |
| `updated_at` | string (date-time) |  |  |

## `campaign_create_payload`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `campaign` | `campaign_fields` + object + object ou object ou object | sim | Choose the variant matching the inbox referenced by inbox_id. The channel type is stored on the inbox and cannot be inferred from this request by a schema validator. These variants describe the inputs needed for delivery; creation can accept incomplete inputs… |

## `campaign_fields`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `title` | string |  | Campaign title. |
| `description` | string/null |  | Internal description of the campaign. |
| `inbox_id` | integer |  | ID of an inbox in this account. Supported inbox types are Website, Twilio SMS, SMS, and WhatsApp. |
| `sender_id` | integer/null |  | ID of a user in this account to use as the campaign sender. |
| `message` | string |  | Campaign message content. |
| `enabled` | boolean |  | Whether an ongoing website campaign is enabled. This does not cancel a scheduled one-off campaign. |
| `scheduled_at` | string (date-time) |  | Scheduled time for a one-off campaign, as an ISO 8601 timestamp with timezone. Defaults to the current time when omitted; website campaigns ignore this field. Responses return Unix seconds instead. |
| `audience` | lista de object |  | Required when creating a one-off SMS or WhatsApp campaign. Provide at least one label from this account. Contacts matching any selected label are included. When updating, omit this field to retain the existing audience. |
| `audience[].type` | string (`Label`) | sim |  |
| `audience[].id` | integer | sim | ID of a label in this account. |
| `trigger_rules` | object |  | Website campaign trigger rules. Defaults to an empty object and can be omitted for a one-off campaign. |
| `trigger_only_during_business_hours` | boolean |  | Restrict an ongoing website campaign to inbox business hours. |
| `template_params` | `campaign_whatsapp_template_params` |  |  |
| `template_params.name` | string | sim | Name of the approved template in the selected inbox's message_templates. |
| `template_params.language` | string | sim | Language code matching that template in the selected inbox. |
| `template_params.namespace` | string |  | Template namespace, when present in the selected template. |
| `template_params.category` | string |  | Category of the selected template. |
| `template_params.processed_params` | object |  | Values for the selected template's variables, grouped by component. Supply all parameters needed by that template. May be omitted for a template without variables. Body keys use positional numbers or the template's named parameters. Liquid expressions such as… |
| `template_params.processed_params.body` | object |  |  |
| `template_params.processed_params.header` | object |  | Text parameter values or media_url, media_type, and optional media_name for a media header. |
| `template_params.processed_params.footer` | object |  |  |
| `template_params.processed_params.buttons` | lista de object |  |  |

## `campaign_update_payload`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `campaign` | `campaign_fields` | sim |  |

## `campaign_whatsapp_template_params`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `name` | string | sim | Name of the approved template in the selected inbox's message_templates. |
| `language` | string | sim | Language code matching that template in the selected inbox. |
| `namespace` | string |  | Template namespace, when present in the selected template. |
| `category` | string |  | Category of the selected template. |
| `processed_params` | object |  | Values for the selected template's variables, grouped by component. Supply all parameters needed by that template. May be omitted for a template without variables. Body keys use positional numbers or the template's named parameters. Liquid expressions such as… |
| `processed_params.body` | object |  |  |
| `processed_params.header` | object |  | Text parameter values or media_url, media_type, and optional media_name for a media header. |
| `processed_params.footer` | object |  |  |
| `processed_params.buttons` | lista de object |  |  |

## `canned_response`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `id` | integer | sim | ID of the canned response |
| `account_id` | integer | sim | Account Id |
| `short_code` | string | sim | Short Code for quick access of the canned response |
| `content` | string | sim | Message content for canned response |
| `created_at` | string | sim | The date and time when the canned response was created |
| `updated_at` | string | sim | The date and time when the canned response was updated |
| `files` | lista de object | sim | Files attached to the canned response |
| `files[].signed_id` | string | sim | Signed id of the file |
| `files[].filename` | string | sim | Name of the file |
| `files[].content_type` | string | sim | MIME type of the file |
| `files[].byte_size` | integer | sim | Size of the file in bytes |
| `files[].file_url` | string | sim | URL to access the file |

## `canned_response_create_update_payload`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `content` | string |  | Message content for canned response |
| `short_code` | string |  | Short Code for quick access of the canned response |
| `files` | lista de string |  | Signed ids of the uploaded files to attach, up to 15. The list replaces the files already attached; send an empty list to remove them all, or leave it out to keep them. |

## `category`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `id` | integer |  |  |
| `description` | string |  | The text content. |
| `locale` | string |  |  |
| `name` | string |  |  |
| `slug` | string |  |  |
| `position` | integer |  |  |
| `portal_id` | integer |  |  |
| `account_id` | integer |  |  |
| `associated_category_id` | integer |  | To associate similar categories to each other, e.g same category of product documentation in different languages |
| `parent_category_id` | integer |  | To define parent category, e.g product documentation has multiple level features in sales category or in engineering category. |

## `category_create_update_payload`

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

## `channel_summary`

> Channel summary report containing conversation counts grouped by channel type and status. Available in version 4.10.0+.

Tipo: object.

## `contact`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `payload` | lista de object |  |  |
| `payload[].additional_attributes` | object |  | The object containing additional attributes related to the contact |
| `payload[].availability_status` | string |  | The availability status of the contact |
| `payload[].email` | string |  | The email address of the contact |
| `payload[].id` | integer |  | The ID of the contact |
| `payload[].name` | string |  | The name of the contact |
| `payload[].phone_number` | string |  | The phone number of the contact |
| `payload[].blocked` | boolean |  | Whether the contact is blocked |
| `payload[].identifier` | string |  | The identifier of the contact |
| `payload[].thumbnail` | string |  | The thumbnail of the contact |
| `payload[].custom_attributes` | object |  | The custom attributes of the contact |
| `payload[].last_activity_at` | integer |  | The last activity at of the contact |
| `payload[].created_at` | integer |  | The created at of the contact |
| `payload[].contact_inboxes` | lista de `contact_inboxes` |  |  |

## `contact_base`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `id` | number |  |  |
| `payload` | lista de object |  |  |
| `payload[].additional_attributes` | object |  | The object containing additional attributes related to the contact |
| `payload[].availability_status` | string |  | The availability status of the contact |
| `payload[].email` | string |  | The email address of the contact |
| `payload[].id` | integer |  | The ID of the contact |
| `payload[].name` | string |  | The name of the contact |
| `payload[].phone_number` | string |  | The phone number of the contact |
| `payload[].blocked` | boolean |  | Whether the contact is blocked |
| `payload[].identifier` | string |  | The identifier of the contact |
| `payload[].thumbnail` | string |  | The thumbnail of the contact |
| `payload[].custom_attributes` | object |  | The custom attributes of the contact |
| `payload[].last_activity_at` | integer |  | The last activity at of the contact |
| `payload[].created_at` | integer |  | The created at of the contact |
| `payload[].contact_inboxes` | lista de `contact_inboxes` |  |  |

## `contact_conversation_message`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `id` | integer |  | ID of the message |
| `content` | string |  | Content of the message |
| `account_id` | integer |  | ID of the account |
| `inbox_id` | integer |  | ID of the inbox |
| `conversation_id` | integer |  | ID of the conversation |
| `message_type` | integer |  | Type of the message |
| `created_at` | integer |  | Timestamp when message was created |
| `updated_at` | string |  | Formatted datetime when message was updated |
| `private` | boolean |  | Whether the message is private |
| `status` | string |  | Status of the message |
| `source_id` | string/null |  | Source ID of the message |
| `content_type` | string |  | Type of the content |
| `content_attributes` | object |  | Attributes of the content |
| `sender_type` | string/null |  | Type of the sender |
| `sender_id` | integer/null |  | ID of the sender |
| `external_source_ids` | object |  | External source IDs |
| `additional_attributes` | object |  | Additional attributes of the message |
| `processed_message_content` | string/null |  | Processed message content |
| `sentiment` | object |  | Sentiment analysis of the message |
| `conversation` | object |  | Conversation details |
| `conversation.assignee_id` | integer/null |  | ID of the assignee |
| `conversation.unread_count` | integer |  | Count of unread messages |
| `conversation.last_activity_at` | integer |  | Timestamp of last activity |
| `conversation.contact_inbox` | object |  | Contact inbox details |
| `conversation.contact_inbox.source_id` | string |  | Source ID of the contact inbox |
| `sender` | object |  | Details of the sender |
| `sender.id` | integer |  | ID of the sender |
| `sender.name` | string |  | Name of the sender |
| `sender.available_name` | string |  | Available name of the sender |
| `sender.avatar_url` | string |  | URL of the sender's avatar |
| `sender.type` | string |  | Type of the sender |
| `sender.availability_status` | string |  | Availability status of the sender |
| `sender.thumbnail` | string |  | Thumbnail URL of the sender |

## `contact_conversations`

> array of conversations

Lista de `conversation` + object + object.

## `contact_conversations_response`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `payload` | lista de `conversation` + object |  | List of conversations for the contact |

## `contact_create_payload`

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

## `contact_detail`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `additional_attributes` | object |  | The object containing additional attributes related to the contact |
| `additional_attributes.city` | string |  | City of the contact |
| `additional_attributes.country` | string |  | Country of the contact |
| `additional_attributes.country_code` | string/null |  | Country code of the contact |
| `additional_attributes.created_at_ip` | string |  | IP address when the contact was created |
| `custom_attributes` | object |  | The custom attributes of the contact |
| `email` | string |  | The email address of the contact |
| `id` | integer |  | The ID of the contact |
| `identifier` | string/null |  | The identifier of the contact |
| `name` | string |  | The name of the contact |
| `phone_number` | string/null |  | The phone number of the contact |
| `thumbnail` | string |  | The thumbnail of the contact |
| `blocked` | boolean |  | Whether the contact is blocked |
| `type` | string (`contact`) |  | The type of entity |

## `contact_export_options`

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

## `contact_inbox`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `source_id` | string |  | Source identifier for the contact inbox |
| `inbox` | object |  |  |
| `inbox.id` | integer |  | ID of the inbox |
| `inbox.avatar_url` | string |  | URL for the inbox avatar |
| `inbox.channel_id` | integer |  | ID of the channel |
| `inbox.name` | string |  | Name of the inbox |
| `inbox.channel_type` | string |  | Type of channel |
| `inbox.provider` | string/null |  | Provider of the inbox |

## `contact_inboxes`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `source_id` | string |  | Contact Inbox Source Id |
| `inbox` | `inbox_contact` |  |  |
| `inbox.id` | number |  | ID of the inbox |
| `inbox.avatar_url` | string |  | The avatar image of the inbox |
| `inbox.channel_id` | number |  | The ID of the channel |
| `inbox.name` | string |  | The name of the inbox |
| `inbox.channel_type` | string |  | The type of the inbox |
| `inbox.provider` | string |  | The provider of the inbox |

## `contact_labels`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `payload` | lista de string |  | Array of labels |

## `contact_list`

> array of contacts

Lista de `contact`.

## `contact_list_item`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `additional_attributes` | object |  | The object containing additional attributes related to the contact |
| `additional_attributes.city` | string |  | City of the contact |
| `additional_attributes.country` | string |  | Country of the contact |
| `additional_attributes.country_code` | string/null |  | Country code of the contact |
| `additional_attributes.created_at_ip` | string |  | IP address when the contact was created |
| `availability_status` | string (`online`, `offline`) |  | Availability status of the contact |
| `email` | string/null |  | The email address of the contact |
| `id` | integer |  | The ID of the contact |
| `name` | string |  | The name of the contact |
| `phone_number` | string/null |  | The phone number of the contact |
| `blocked` | boolean |  | Whether the contact is blocked |
| `identifier` | string/null |  | The identifier of the contact |
| `thumbnail` | string |  | The thumbnail of the contact |
| `custom_attributes` | object |  | The custom attributes of the contact |
| `last_activity_at` | integer/null |  | Timestamp of last activity |
| `created_at` | integer |  | Timestamp when contact was created |
| `contact_inboxes` | lista de `contact_inbox` |  | List of inboxes associated with this contact |
| `contact_inboxes[].source_id` | string |  | Source identifier for the contact inbox |
| `contact_inboxes[].inbox` | object |  |  |
| `contact_inboxes[].inbox.id` | integer |  | ID of the inbox |
| `contact_inboxes[].inbox.avatar_url` | string |  | URL for the inbox avatar |
| `contact_inboxes[].inbox.channel_id` | integer |  | ID of the channel |
| `contact_inboxes[].inbox.name` | string |  | Name of the inbox |
| `contact_inboxes[].inbox.channel_type` | string |  | Type of channel |
| `contact_inboxes[].inbox.provider` | string/null |  | Provider of the inbox |

## `contact_meta`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `count` | integer |  | Total number of contacts |
| `current_page` | string/integer |  | Current page number |

## `contact_show_response`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `payload` | `contact_list_item` |  |  |
| `payload.additional_attributes` | object |  | The object containing additional attributes related to the contact |
| `payload.additional_attributes.city` | string |  | City of the contact |
| `payload.additional_attributes.country` | string |  | Country of the contact |
| `payload.additional_attributes.country_code` | string/null |  | Country code of the contact |
| `payload.additional_attributes.created_at_ip` | string |  | IP address when the contact was created |
| `payload.availability_status` | string (`online`, `offline`) |  | Availability status of the contact |
| `payload.email` | string/null |  | The email address of the contact |
| `payload.id` | integer |  | The ID of the contact |
| `payload.name` | string |  | The name of the contact |
| `payload.phone_number` | string/null |  | The phone number of the contact |
| `payload.blocked` | boolean |  | Whether the contact is blocked |
| `payload.identifier` | string/null |  | The identifier of the contact |
| `payload.thumbnail` | string |  | The thumbnail of the contact |
| `payload.custom_attributes` | object |  | The custom attributes of the contact |
| `payload.last_activity_at` | integer/null |  | Timestamp of last activity |
| `payload.created_at` | integer |  | Timestamp when contact was created |
| `payload.contact_inboxes` | lista de `contact_inbox` |  | List of inboxes associated with this contact |

## `contact_update_payload`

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

## `contactable_inboxes`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `source_id` | string |  | Contact Inbox Source Id |
| `inbox` | `inbox` |  |  |
| `inbox.id` | number |  | ID of the inbox |
| `inbox.name` | string |  | The name of the inbox |
| `inbox.website_url` | string/null |  | Website URL |
| `inbox.page_id` | string/null |  | Facebook Page ID associated with the inbox |
| `inbox.instagram_id` | string/null |  | Instagram account ID associated with the inbox |
| `inbox.business_id` | string/null |  | TikTok business ID associated with the inbox |
| `inbox.provider_name` | string/null |  | Provider username or page name associated with the social inbox |
| `inbox.profile_id` | string/null |  | X profile ID associated with the inbox |
| `inbox.line_channel_id` | string/null |  | LINE channel ID associated with the inbox |
| `inbox.email` | string/null |  | Email address associated with the inbox |
| `inbox.bot_name` | string/null |  | Telegram bot name associated with the inbox |
| `inbox.inbox_identifier` | string/null |  | Public identifier associated with an API inbox |
| `inbox.channel_type` | string |  | The type of the inbox |
| `inbox.avatar_url` | string |  | The avatar image of the inbox |
| `inbox.widget_color` | string/null |  | Widget Color used for customization of the widget |
| `inbox.website_token` | string/null |  | Website Token |
| `inbox.enable_auto_assignment` | boolean |  | The flag which shows whether Auto Assignment is enabled or not |
| `inbox.web_widget_script` | string/null |  | Script used to load the website widget |
| `inbox.welcome_title` | string/null |  | Welcome title to be displayed on the widget |
| `inbox.welcome_tagline` | string/null |  | Welcome tagline to be displayed on the widget |
| `inbox.greeting_enabled` | boolean |  | The flag which shows whether greeting is enabled |
| `inbox.greeting_message` | string/null |  | A greeting message when the user starts the conversation |
| `inbox.channel_id` | number |  | ID of the channel this inbox belongs to |
| `inbox.working_hours_enabled` | boolean |  | The flag which shows whether working hours feature is enabled |
| `inbox.enable_email_collect` | boolean |  | The flag to enable collecting email from contacts |
| `inbox.csat_survey_enabled` | boolean |  | The flag to enable CSAT survey |
| `inbox.auto_assignment_config` | object |  | Configuration settings for auto assignment |
| `inbox.out_of_office_message` | string/null |  | Message to show when agents are out of office |
| `inbox.working_hours` | lista de object |  | Configuration for working hours of the inbox |
| `inbox.working_hours[].day_of_week` | number |  | Day of the week (0-6, where 0 is Sunday) |
| `inbox.working_hours[].closed_all_day` | boolean |  | Whether the inbox is closed for the entire day |
| `inbox.working_hours[].open_hour` | number/null |  | Hour when inbox opens (0-23) |
| `inbox.working_hours[].open_minutes` | number/null |  | Minutes of the hour when inbox opens (0-59) |
| `inbox.working_hours[].close_hour` | number/null |  | Hour when inbox closes (0-23) |
| `inbox.working_hours[].close_minutes` | number/null |  | Minutes of the hour when inbox closes (0-59) |
| `inbox.working_hours[].open_all_day` | boolean |  | Whether the inbox is open for the entire day |
| `inbox.timezone` | string |  | Timezone configuration for the inbox |
| `inbox.callback_webhook_url` | string/null |  | Webhook URL for callbacks |
| `inbox.allow_messages_after_resolved` | boolean |  | Whether to allow messages after a conversation is resolved |
| `inbox.lock_to_single_conversation` | boolean |  | Whether to lock a contact to a single conversation |
| `inbox.sender_name_type` | string |  | Type of sender name to display (e.g., friendly) |
| `inbox.business_name` | string/null |  | Business name associated with the inbox |
| `inbox.branded_email_layout` | string/null |  | Liquid HTML layout for branded email replies. Available to administrators for Email inbox show/update responses. |
| `inbox.hmac_mandatory` | boolean/null |  | Whether HMAC verification is mandatory |
| `inbox.selected_feature_flags` | array/null |  | Selected feature flags for the inbox |
| `inbox.reply_time` | string/null |  | Expected reply time |
| `inbox.messaging_service_sid` | string/null |  | Messaging service SID for SMS providers |
| `inbox.phone_number` | string/null |  | Phone number associated with the inbox |
| `inbox.medium` | string |  | Medium of communication (e.g., sms, email) |
| `inbox.provider` | string/null |  | Provider of the channel |

## `contactable_inboxes_response`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `payload` | lista de `contact_inbox` |  | List of contactable inboxes for the contact |
| `payload[].source_id` | string |  | Source identifier for the contact inbox |
| `payload[].inbox` | object |  |  |
| `payload[].inbox.id` | integer |  | ID of the inbox |
| `payload[].inbox.avatar_url` | string |  | URL for the inbox avatar |
| `payload[].inbox.channel_id` | integer |  | ID of the channel |
| `payload[].inbox.name` | string |  | Name of the inbox |
| `payload[].inbox.channel_type` | string |  | Type of channel |
| `payload[].inbox.provider` | string/null |  | Provider of the inbox |

## `contacts_list_response`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `meta` | `contact_meta` |  |  |
| `meta.count` | integer |  | Total number of contacts |
| `meta.current_page` | string/integer |  | Current page number |
| `payload` | lista de `contact_list_item` |  | List of contacts |
| `payload[].additional_attributes` | object |  | The object containing additional attributes related to the contact |
| `payload[].additional_attributes.city` | string |  | City of the contact |
| `payload[].additional_attributes.country` | string |  | Country of the contact |
| `payload[].additional_attributes.country_code` | string/null |  | Country code of the contact |
| `payload[].additional_attributes.created_at_ip` | string |  | IP address when the contact was created |
| `payload[].availability_status` | string (`online`, `offline`) |  | Availability status of the contact |
| `payload[].email` | string/null |  | The email address of the contact |
| `payload[].id` | integer |  | The ID of the contact |
| `payload[].name` | string |  | The name of the contact |
| `payload[].phone_number` | string/null |  | The phone number of the contact |
| `payload[].blocked` | boolean |  | Whether the contact is blocked |
| `payload[].identifier` | string/null |  | The identifier of the contact |
| `payload[].thumbnail` | string |  | The thumbnail of the contact |
| `payload[].custom_attributes` | object |  | The custom attributes of the contact |
| `payload[].last_activity_at` | integer/null |  | Timestamp of last activity |
| `payload[].created_at` | integer |  | Timestamp when contact was created |
| `payload[].contact_inboxes` | lista de `contact_inbox` |  | List of inboxes associated with this contact |

## `conversation`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `id` | number |  | ID of the conversation |
| `messages` | lista de `message` |  |  |
| `messages[].id` | number |  | The ID of the message |
| `messages[].content` | string |  | The text content of the message |
| `messages[].account_id` | number |  | The ID of the account |
| `messages[].inbox_id` | number |  | The ID of the inbox |
| `messages[].conversation_id` | number |  | The ID of the conversation |
| `messages[].message_type` | integer (`0`, `1`, `2`, `3`) |  | The type of the message |
| `messages[].created_at` | integer |  | The time at which message was created |
| `messages[].updated_at` | integer/string |  | The time at which message was updated |
| `messages[].private` | boolean |  | The flags which shows whether the message is private or not |
| `messages[].status` | string/null (`sent`, `delivered`, `read`, `failed`, `None`) |  | The status of the message |
| `messages[].source_id` | string/null |  | The source ID of the message |
| `messages[].content_type` | string/null (`text`, `input_text`, `input_textarea`, `input_email`, `input_select`, `cards`, `form`, `article`, `incoming_email`, `input_csat`, `integrations`, `sticker`…) |  | The type of the template message |
| `messages[].content_attributes` | object |  | The content attributes for each content_type |
| `messages[].sender_type` | string/null (`Contact`, `User`, `AgentBot`, `Captain::Assistant`, `None`) |  | The type of the sender |
| `messages[].sender_id` | number/null |  | The ID of the sender |
| `messages[].external_source_ids` | object |  | The external source IDs of the message |
| `messages[].additional_attributes` | object |  | The additional attributes of the message |
| `messages[].processed_message_content` | string/null |  | The processed message content |
| `messages[].sentiment` | object/null |  | The sentiment of the message |
| `messages[].conversation` | object/null |  | The conversation object |
| `messages[].attachment` | object/null |  | The file object attached to the image |
| `messages[].sender` | object |  | User/Agent/AgentBot object |
| `account_id` | number |  | Account Id |
| `uuid` | string |  | UUID of the conversation |
| `additional_attributes` | object |  | The object containing additional attributes related to the conversation |
| `agent_last_seen_at` | number |  | The last activity at of the agent |
| `assignee_last_seen_at` | number |  | The last activity at of the assignee |
| `can_reply` | boolean |  | Whether the conversation can be replied to |
| `contact_last_seen_at` | number |  | The last activity at of the contact |
| `custom_attributes` | object |  | The object to save custom attributes for conversation, accepts custom attributes key and value |
| `inbox_id` | number |  | ID of the inbox |
| `labels` | lista de string |  | The labels of the conversation |
| `muted` | boolean |  | Whether the conversation is muted |
| `snoozed_until` | number/null |  | The time at which the conversation will be unmuted |
| `status` | string (`open`, `resolved`, `pending`) |  | The status of the conversation |
| `created_at` | number |  | The time at which conversation was created |
| `updated_at` | number |  | The time at which conversation was updated |
| `timestamp` | number |  | The time at which conversation was created |
| `first_reply_created_at` | number/null |  | The time at which the first reply was created |
| `unread_count` | number |  | The number of unread messages |
| `last_non_activity_message` | `message` ou null |  | The last non activity message |
| `last_message_at` | number/null |  | Unix timestamp of the most recent public, non-activity message. |
| `last_activity_at` | number |  | The last activity at of the conversation |
| `priority` | string/null |  | The priority of the conversation |
| `waiting_since` | number/null |  | The time at which the conversation was waiting |
| `sla_policy_id` | number/null |  | The ID of the SLA policy |
| `applied_sla` | object |  | The applied SLA |
| `sla_events` | lista de object |  |  |

## `conversation_create_payload`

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

## `conversation_export_options`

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

## `conversation_labels`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `payload` | lista de string |  | Array of labels |

## `conversation_list`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `data` | object |  |  |
| `data.meta` | object |  |  |
| `data.meta.mine_count` | number |  |  |
| `data.meta.unassigned_count` | number |  |  |
| `data.meta.assigned_count` | number |  |  |
| `data.meta.all_count` | number |  |  |
| `data.payload` | lista de `generic_id` + `conversation` + object |  | array of conversations |

## `conversation_message_create_payload`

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

## `conversation_messages`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `meta` | `conversation_meta` |  |  |
| `meta.labels` | lista de string |  | Labels associated with the conversation |
| `meta.additional_attributes` | object |  | Additional attributes of the conversation |
| `meta.additional_attributes.browser` | object |  |  |
| `meta.additional_attributes.referer` | string |  | Referrer URL |
| `meta.additional_attributes.initiated_at` | object |  |  |
| `meta.additional_attributes.browser_language` | string |  | Browser language setting |
| `meta.additional_attributes.conversation_language` | string |  | Conversation language |
| `meta.contact` | `contact_detail` |  |  |
| `meta.assignee` | `agent` |  | The agent assigned to the conversation |
| `meta.agent_last_seen_at` | string/null |  | Timestamp when the agent last saw the conversation |
| `meta.assignee_last_seen_at` | string/null |  | Timestamp when the assignee last saw the conversation |
| `payload` | lista de `message_detailed` |  | List of messages in the conversation |
| `payload[].id` | number |  | The ID of the message |
| `payload[].content` | string |  | The text content of the message |
| `payload[].inbox_id` | number |  | The ID of the inbox |
| `payload[].conversation_id` | number |  | The ID of the conversation |
| `payload[].message_type` | integer (`0`, `1`, `2`, `3`) |  | The type of the message (0: incoming, 1: outgoing, 2: activity, 3: template) |
| `payload[].content_type` | string (`text`, `input_text`, `input_textarea`, `input_email`, `input_select`, `cards`, `form`, `article`, `incoming_email`, `input_csat`, `integrations`, `sticker`…) |  | The type of the message content |
| `payload[].status` | string (`sent`, `delivered`, `read`, `failed`) |  | The status of the message |
| `payload[].content_attributes` | object |  | The content attributes for each content_type |
| `payload[].content_attributes.in_reply_to` | string/null |  | ID of the message this is replying to |
| `payload[].echo_id` | string/null |  | The echo ID of the message, used for deduplication |
| `payload[].created_at` | integer |  | The timestamp when message was created |
| `payload[].private` | boolean |  | The flag which shows whether the message is private or not |
| `payload[].source_id` | string/null |  | The source ID of the message |
| `payload[].sender` | `contact_detail` |  |  |
| `payload[].attachments` | lista de object |  | The list of attachments associated with the message |
| `payload[].attachments[].id` | number |  | The ID of the attachment |
| `payload[].attachments[].message_id` | number |  | The ID of the message |
| `payload[].attachments[].file_type` | string (`image`, `video`, `audio`, `file`, `location`, `fallback`, `share`, `story_mention`, `contact`, `ig_reel`) |  | The type of the attached file |
| `payload[].attachments[].account_id` | number |  | The ID of the account |
| `payload[].attachments[].data_url` | string |  | The URL of the attached file |
| `payload[].attachments[].thumb_url` | string |  | The thumbnail URL of the attached file |
| `payload[].attachments[].file_size` | number |  | The size of the attached file in bytes |

## `conversation_meta`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `labels` | lista de string |  | Labels associated with the conversation |
| `additional_attributes` | object |  | Additional attributes of the conversation |
| `additional_attributes.browser` | object |  |  |
| `additional_attributes.browser.device_name` | string |  | Name of the device |
| `additional_attributes.browser.browser_name` | string |  | Name of the browser |
| `additional_attributes.browser.platform_name` | string |  | Name of the platform |
| `additional_attributes.browser.browser_version` | string |  | Version of the browser |
| `additional_attributes.browser.platform_version` | string |  | Version of the platform |
| `additional_attributes.referer` | string |  | Referrer URL |
| `additional_attributes.initiated_at` | object |  |  |
| `additional_attributes.initiated_at.timestamp` | string |  | Timestamp when the conversation was initiated |
| `additional_attributes.browser_language` | string |  | Browser language setting |
| `additional_attributes.conversation_language` | string |  | Conversation language |
| `contact` | `contact_detail` |  |  |
| `contact.additional_attributes` | object |  | The object containing additional attributes related to the contact |
| `contact.additional_attributes.city` | string |  | City of the contact |
| `contact.additional_attributes.country` | string |  | Country of the contact |
| `contact.additional_attributes.country_code` | string/null |  | Country code of the contact |
| `contact.additional_attributes.created_at_ip` | string |  | IP address when the contact was created |
| `contact.custom_attributes` | object |  | The custom attributes of the contact |
| `contact.email` | string |  | The email address of the contact |
| `contact.id` | integer |  | The ID of the contact |
| `contact.identifier` | string/null |  | The identifier of the contact |
| `contact.name` | string |  | The name of the contact |
| `contact.phone_number` | string/null |  | The phone number of the contact |
| `contact.thumbnail` | string |  | The thumbnail of the contact |
| `contact.blocked` | boolean |  | Whether the contact is blocked |
| `contact.type` | string (`contact`) |  | The type of entity |
| `assignee` | `agent` |  | The agent assigned to the conversation |
| `agent_last_seen_at` | string/null |  | Timestamp when the agent last saw the conversation |
| `assignee_last_seen_at` | string/null |  | Timestamp when the assignee last saw the conversation |

## `conversation_show`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `id` | number |  | ID of the conversation |
| `messages` | lista de `message` |  |  |
| `messages[].id` | number |  | The ID of the message |
| `messages[].content` | string |  | The text content of the message |
| `messages[].account_id` | number |  | The ID of the account |
| `messages[].inbox_id` | number |  | The ID of the inbox |
| `messages[].conversation_id` | number |  | The ID of the conversation |
| `messages[].message_type` | integer (`0`, `1`, `2`, `3`) |  | The type of the message |
| `messages[].created_at` | integer |  | The time at which message was created |
| `messages[].updated_at` | integer/string |  | The time at which message was updated |
| `messages[].private` | boolean |  | The flags which shows whether the message is private or not |
| `messages[].status` | string/null (`sent`, `delivered`, `read`, `failed`, `None`) |  | The status of the message |
| `messages[].source_id` | string/null |  | The source ID of the message |
| `messages[].content_type` | string/null (`text`, `input_text`, `input_textarea`, `input_email`, `input_select`, `cards`, `form`, `article`, `incoming_email`, `input_csat`, `integrations`, `sticker`…) |  | The type of the template message |
| `messages[].content_attributes` | object |  | The content attributes for each content_type |
| `messages[].sender_type` | string/null (`Contact`, `User`, `AgentBot`, `Captain::Assistant`, `None`) |  | The type of the sender |
| `messages[].sender_id` | number/null |  | The ID of the sender |
| `messages[].external_source_ids` | object |  | The external source IDs of the message |
| `messages[].additional_attributes` | object |  | The additional attributes of the message |
| `messages[].processed_message_content` | string/null |  | The processed message content |
| `messages[].sentiment` | object/null |  | The sentiment of the message |
| `messages[].conversation` | object/null |  | The conversation object |
| `messages[].attachment` | object/null |  | The file object attached to the image |
| `messages[].sender` | object |  | User/Agent/AgentBot object |
| `account_id` | number |  | Account Id |
| `uuid` | string |  | UUID of the conversation |
| `additional_attributes` | object |  | The object containing additional attributes related to the conversation |
| `agent_last_seen_at` | number |  | The last activity at of the agent |
| `assignee_last_seen_at` | number |  | The last activity at of the assignee |
| `can_reply` | boolean |  | Whether the conversation can be replied to |
| `contact_last_seen_at` | number |  | The last activity at of the contact |
| `custom_attributes` | object |  | The object to save custom attributes for conversation, accepts custom attributes key and value |
| `inbox_id` | number |  | ID of the inbox |
| `labels` | lista de string |  | The labels of the conversation |
| `muted` | boolean |  | Whether the conversation is muted |
| `snoozed_until` | number/null |  | The time at which the conversation will be unmuted |
| `status` | string (`open`, `resolved`, `pending`) |  | The status of the conversation |
| `created_at` | number |  | The time at which conversation was created |
| `updated_at` | number |  | The time at which conversation was updated |
| `timestamp` | number |  | The time at which conversation was created |
| `first_reply_created_at` | number/null |  | The time at which the first reply was created |
| `unread_count` | number |  | The number of unread messages |
| `last_non_activity_message` | `message` ou null |  | The last non activity message |
| `last_message_at` | number/null |  | Unix timestamp of the most recent public, non-activity message. |
| `last_activity_at` | number |  | The last activity at of the conversation |
| `priority` | string/null |  | The priority of the conversation |
| `waiting_since` | number/null |  | The time at which the conversation was waiting |
| `sla_policy_id` | number/null |  | The ID of the SLA policy |
| `applied_sla` | object |  | The applied SLA |
| `sla_events` | lista de object |  |  |
| `meta` | object |  |  |
| `meta.sender` | object |  |  |
| `meta.sender.additional_attributes` | object |  | The additional attributes of the sender |
| `meta.sender.availability_status` | string |  | The availability status of the sender |
| `meta.sender.email` | string/null |  | The email of the sender |
| `meta.sender.id` | number |  | ID fo the sender |
| `meta.sender.name` | string |  | The name of the sender |
| `meta.sender.phone_number` | string/null |  | The phone number of the sender |
| `meta.sender.blocked` | boolean |  | Whether the sender is blocked |
| `meta.sender.identifier` | string/null |  | The identifier of the sender |
| `meta.sender.thumbnail` | string/null |  | Avatar URL of the contact |
| `meta.sender.custom_attributes` | object |  | The custom attributes of the sender |
| `meta.sender.last_activity_at` | number |  | The last activity at of the sender |
| `meta.sender.created_at` | number |  | The created at of the sender |
| `meta.channel` | string |  | Channel Type |
| `meta.assignee` | `user` |  |  |
| `meta.hmac_verified` | boolean |  | Whether the hmac is verified |
| `meta.participant_ids` | lista de number |  | IDs of the users participating in the conversation |

## `conversation_status_toggle`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `meta` | object |  |  |
| `payload` | object |  |  |
| `payload.success` | boolean |  |  |
| `payload.current_status` | string (`open`, `resolved`) |  |  |
| `payload.conversation_id` | number |  |  |

## `custom_attribute`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `id` | integer |  | Identifier |
| `attribute_display_name` | string |  | Attribute display name |
| `attribute_display_type` | string |  | Attribute display type (text, number, currency, percent, link, date, list, checkbox) |
| `attribute_description` | string |  | Attribute description |
| `attribute_key` | string |  | Attribute unique key value |
| `regex_pattern` | string |  | Regex pattern |
| `regex_cue` | string |  | Regex cue |
| `attribute_values` | string |  | Attribute values |
| `attribute_model` | string |  | Attribute type(conversation_attribute/contact_attribute) |
| `default_value` | string |  | Attribute default value |
| `created_at` | string |  | The date and time when the custom attribute was created |
| `updated_at` | string |  | The date and time when the custom attribute was updated |

## `custom_attribute_create_update_payload`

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

## `custom_filter`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `id` | number |  | The ID of the custom filter |
| `name` | string |  | The name of the custom filter |
| `type` | string (`conversation`, `contact`, `report`) |  | The description about the custom filter |
| `query` | object |  | A query that needs to be saved as a custom filter |
| `created_at` | string (date-time) |  | The time at which the custom filter was created |
| `updated_at` | string (date-time) |  | The time at which the custom filter was updated |

## `custom_filter_create_update_payload`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `name` | string |  | The name of the custom filter |
| `type` | string (`conversation`, `contact`, `report`) |  | The description about the custom filter |
| `query` | object |  | A query that needs to be saved as a custom filter |

## `data_export`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `id` | integer | sim |  |
| `name` | string | sim |  |
| `data_type` | string (`contacts`, `conversations`) | sim |  |
| `status` | string (`pending`, `processing`, `completed`, `failed`) | sim |  |
| `export_options` | object | sim | Validated body options with default columns filled in and duplicate columns removed. |
| `processed_records` | integer | sim |  |
| `total_records` | integer/null |  |  |
| `error_message` | string/null |  |  |
| `initiated_by` | object/null |  |  |
| `initiated_by.id` | integer |  |  |
| `initiated_by.name` | string |  |  |
| `initiated_by.email` | string |  |  |
| `created_at` | string (date-time) |  |  |
| `updated_at` | string (date-time) |  |  |
| `started_at` | string/null (date-time) |  |  |
| `completed_at` | string/null (date-time) |  |  |
| `artifacts_expired_at` | string/null (date-time) |  |  |
| `stalled` | boolean |  |  |
| `downloadable` | boolean | sim |  |
| `can_rerun` | boolean |  | Whether the legacy contact rerun endpoint can start a new export from this entry. |
| `file_format` | string (`csv`, `zip`) |  |  |
| `can_retry` | boolean |  |  |
| `expires_at` | string/null (date-time) |  |  |

## `data_export_capacity_conflict`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `payload` | lista de `data_export` | sim |  |
| `payload[].id` | integer | sim |  |
| `payload[].name` | string | sim |  |
| `payload[].data_type` | string (`contacts`, `conversations`) | sim |  |
| `payload[].status` | string (`pending`, `processing`, `completed`, `failed`) | sim |  |
| `payload[].export_options` | object | sim | Validated body options with default columns filled in and duplicate columns removed. |
| `payload[].processed_records` | integer | sim |  |
| `payload[].total_records` | integer/null |  |  |
| `payload[].error_message` | string/null |  |  |
| `payload[].initiated_by` | object/null |  |  |
| `payload[].initiated_by.id` | integer |  |  |
| `payload[].initiated_by.name` | string |  |  |
| `payload[].initiated_by.email` | string |  |  |
| `payload[].created_at` | string (date-time) |  |  |
| `payload[].updated_at` | string (date-time) |  |  |
| `payload[].started_at` | string/null (date-time) |  |  |
| `payload[].completed_at` | string/null (date-time) |  |  |
| `payload[].artifacts_expired_at` | string/null (date-time) |  |  |
| `payload[].stalled` | boolean |  |  |
| `payload[].downloadable` | boolean | sim |  |
| `payload[].can_rerun` | boolean |  | Whether the legacy contact rerun endpoint can start a new export from this entry. |
| `payload[].file_format` | string (`csv`, `zip`) |  |  |
| `payload[].can_retry` | boolean |  |  |
| `payload[].expires_at` | string/null (date-time) |  |  |
| `has_more` | boolean | sim |  |
| `capacity` | object |  |  |
| `capacity.limit` | integer | sim |  |
| `capacity.in_use` | integer | sim |  |
| `code` | string (`export_limit_reached`) | sim |  |

## `data_export_page`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `payload` | lista de `data_export` | sim |  |
| `payload[].id` | integer | sim |  |
| `payload[].name` | string | sim |  |
| `payload[].data_type` | string (`contacts`, `conversations`) | sim |  |
| `payload[].status` | string (`pending`, `processing`, `completed`, `failed`) | sim |  |
| `payload[].export_options` | object | sim | Validated body options with default columns filled in and duplicate columns removed. |
| `payload[].processed_records` | integer | sim |  |
| `payload[].total_records` | integer/null |  |  |
| `payload[].error_message` | string/null |  |  |
| `payload[].initiated_by` | object/null |  |  |
| `payload[].initiated_by.id` | integer |  |  |
| `payload[].initiated_by.name` | string |  |  |
| `payload[].initiated_by.email` | string |  |  |
| `payload[].created_at` | string (date-time) |  |  |
| `payload[].updated_at` | string (date-time) |  |  |
| `payload[].started_at` | string/null (date-time) |  |  |
| `payload[].completed_at` | string/null (date-time) |  |  |
| `payload[].artifacts_expired_at` | string/null (date-time) |  |  |
| `payload[].stalled` | boolean |  |  |
| `payload[].downloadable` | boolean | sim |  |
| `payload[].can_rerun` | boolean |  | Whether the legacy contact rerun endpoint can start a new export from this entry. |
| `payload[].file_format` | string (`csv`, `zip`) |  |  |
| `payload[].can_retry` | boolean |  |  |
| `payload[].expires_at` | string/null (date-time) |  |  |
| `has_more` | boolean | sim |  |
| `capacity` | object |  |  |
| `capacity.limit` | integer | sim |  |
| `capacity.in_use` | integer | sim |  |

## `extended_contact`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `payload` | lista de object |  |  |
| `payload[].additional_attributes` | object |  | The object containing additional attributes related to the contact |
| `payload[].availability_status` | string |  | The availability status of the contact |
| `payload[].email` | string |  | The email address of the contact |
| `payload[].id` | integer |  | The ID of the contact |
| `payload[].name` | string |  | The name of the contact |
| `payload[].phone_number` | string |  | The phone number of the contact |
| `payload[].blocked` | boolean |  | Whether the contact is blocked |
| `payload[].identifier` | string |  | The identifier of the contact |
| `payload[].thumbnail` | string |  | The thumbnail of the contact |
| `payload[].custom_attributes` | object |  | The custom attributes of the contact |
| `payload[].last_activity_at` | integer |  | The last activity at of the contact |
| `payload[].created_at` | integer |  | The created at of the contact |
| `payload[].contact_inboxes` | lista de `contact_inboxes` |  |  |
| `id` | number |  | Id of the user |
| `availability_status` | string (`online`, `offline`) |  | Availability status of the user |

## `first_response_time_distribution`

> First response time distribution report grouped by channel type. Shows the count of conversations with first response times in different time buckets.

Tipo: object.

## `generic_id`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `id` | number |  |  |

## `inbox`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `id` | number |  | ID of the inbox |
| `name` | string |  | The name of the inbox |
| `website_url` | string/null |  | Website URL |
| `page_id` | string/null |  | Facebook Page ID associated with the inbox |
| `instagram_id` | string/null |  | Instagram account ID associated with the inbox |
| `business_id` | string/null |  | TikTok business ID associated with the inbox |
| `provider_name` | string/null |  | Provider username or page name associated with the social inbox |
| `profile_id` | string/null |  | X profile ID associated with the inbox |
| `line_channel_id` | string/null |  | LINE channel ID associated with the inbox |
| `email` | string/null |  | Email address associated with the inbox |
| `bot_name` | string/null |  | Telegram bot name associated with the inbox |
| `inbox_identifier` | string/null |  | Public identifier associated with an API inbox |
| `channel_type` | string |  | The type of the inbox |
| `avatar_url` | string |  | The avatar image of the inbox |
| `widget_color` | string/null |  | Widget Color used for customization of the widget |
| `website_token` | string/null |  | Website Token |
| `enable_auto_assignment` | boolean |  | The flag which shows whether Auto Assignment is enabled or not |
| `web_widget_script` | string/null |  | Script used to load the website widget |
| `welcome_title` | string/null |  | Welcome title to be displayed on the widget |
| `welcome_tagline` | string/null |  | Welcome tagline to be displayed on the widget |
| `greeting_enabled` | boolean |  | The flag which shows whether greeting is enabled |
| `greeting_message` | string/null |  | A greeting message when the user starts the conversation |
| `channel_id` | number |  | ID of the channel this inbox belongs to |
| `working_hours_enabled` | boolean |  | The flag which shows whether working hours feature is enabled |
| `enable_email_collect` | boolean |  | The flag to enable collecting email from contacts |
| `csat_survey_enabled` | boolean |  | The flag to enable CSAT survey |
| `auto_assignment_config` | object |  | Configuration settings for auto assignment |
| `out_of_office_message` | string/null |  | Message to show when agents are out of office |
| `working_hours` | lista de object |  | Configuration for working hours of the inbox |
| `working_hours[].day_of_week` | number |  | Day of the week (0-6, where 0 is Sunday) |
| `working_hours[].closed_all_day` | boolean |  | Whether the inbox is closed for the entire day |
| `working_hours[].open_hour` | number/null |  | Hour when inbox opens (0-23) |
| `working_hours[].open_minutes` | number/null |  | Minutes of the hour when inbox opens (0-59) |
| `working_hours[].close_hour` | number/null |  | Hour when inbox closes (0-23) |
| `working_hours[].close_minutes` | number/null |  | Minutes of the hour when inbox closes (0-59) |
| `working_hours[].open_all_day` | boolean |  | Whether the inbox is open for the entire day |
| `timezone` | string |  | Timezone configuration for the inbox |
| `callback_webhook_url` | string/null |  | Webhook URL for callbacks |
| `allow_messages_after_resolved` | boolean |  | Whether to allow messages after a conversation is resolved |
| `lock_to_single_conversation` | boolean |  | Whether to lock a contact to a single conversation |
| `sender_name_type` | string |  | Type of sender name to display (e.g., friendly) |
| `business_name` | string/null |  | Business name associated with the inbox |
| `branded_email_layout` | string/null |  | Liquid HTML layout for branded email replies. Available to administrators for Email inbox show/update responses. |
| `hmac_mandatory` | boolean/null |  | Whether HMAC verification is mandatory |
| `selected_feature_flags` | array/null |  | Selected feature flags for the inbox |
| `reply_time` | string/null |  | Expected reply time |
| `messaging_service_sid` | string/null |  | Messaging service SID for SMS providers |
| `phone_number` | string/null |  | Phone number associated with the inbox |
| `medium` | string |  | Medium of communication (e.g., sms, email) |
| `provider` | string/null |  | Provider of the channel |

## `inbox_contact`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `id` | number |  | ID of the inbox |
| `avatar_url` | string |  | The avatar image of the inbox |
| `channel_id` | number |  | The ID of the channel |
| `name` | string |  | The name of the inbox |
| `channel_type` | string |  | The type of the inbox |
| `provider` | string |  | The provider of the inbox |

## `inbox_create_api_channel_payload`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `type` | string (`api`) | sim |  |
| `webhook_url` | string |  | Webhook URL for API channel inbox callbacks |
| `hmac_mandatory` | boolean |  | Require HMAC verification for incoming API channel messages |
| `additional_attributes` | object |  | Additional attributes stored on contacts created through the API channel |

## `inbox_create_email_channel_payload`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `type` | string (`email`) | sim |  |
| `email` | string | sim | Email address for the inbox |
| `imap_enabled` | boolean |  | Enable IMAP for inbound emails |
| `imap_login` | string |  | IMAP login username |
| `imap_password` | string |  | IMAP login password |
| `imap_address` | string |  | IMAP server address |
| `imap_port` | integer |  | IMAP server port |
| `imap_enable_ssl` | boolean |  | Enable SSL for IMAP |
| `imap_authentication` | string |  | IMAP authentication method |
| `smtp_enabled` | boolean |  | Enable SMTP for outbound emails |
| `smtp_login` | string |  | SMTP login username |
| `smtp_password` | string |  | SMTP login password |
| `smtp_address` | string |  | SMTP server address |
| `smtp_port` | integer |  | SMTP server port |
| `smtp_domain` | string |  | SMTP HELO domain |
| `smtp_enable_starttls_auto` | boolean |  | Automatically enable STARTTLS for SMTP |
| `smtp_enable_ssl_tls` | boolean |  | Enable SSL/TLS for SMTP |
| `smtp_openssl_verify_mode` | string |  | OpenSSL certificate verification mode for SMTP |
| `smtp_authentication` | string |  | SMTP authentication method |
| `provider` | string |  | Email provider |
| `verified_for_sending` | boolean |  | Whether the inbox is verified for sending emails |

## `inbox_create_line_channel_payload`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `type` | string (`line`) | sim |  |
| `line_channel_id` | string | sim | LINE channel ID |
| `line_channel_secret` | string | sim | LINE channel secret |
| `line_channel_token` | string | sim | LINE channel access token |

## `inbox_create_payload`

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

## `inbox_create_sms_channel_payload`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `type` | string (`sms`) | sim |  |
| `phone_number` | string | sim | SMS phone number |
| `provider_config` | object | sim | Bandwidth OAuth configuration. New SMS inboxes require client credentials. |
| `provider_config.account_id` | string | sim |  |
| `provider_config.application_id` | string | sim |  |
| `provider_config.client_id` | string | sim |  |
| `provider_config.client_secret` | string | sim |  |

## `inbox_create_telegram_channel_payload`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `type` | string (`telegram`) | sim |  |
| `bot_token` | string | sim | Telegram bot token |

## `inbox_create_web_widget_channel_payload`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `type` | string (`web_widget`) | sim |  |
| `website_url` | string | sim | URL at which the widget will be loaded |
| `welcome_title` | string |  | Welcome title to be displayed on the widget |
| `welcome_tagline` | string |  | Welcome tagline to be displayed on the widget |
| `widget_color` | string |  | A Hex-color string used to customize the widget |
| `reply_time` | string (`in_a_few_minutes`, `in_a_few_hours`, `in_a_day`) |  | Expected reply time shown on the widget |
| `pre_chat_form_enabled` | boolean |  | Enable the pre-chat form before starting a conversation |
| `pre_chat_form_options` | object |  | Pre-chat form configuration |
| `continuity_via_email` | boolean |  | Continue conversations over email when the contact leaves the website |
| `hmac_mandatory` | boolean |  | Require HMAC verification for contacts using the widget |
| `allowed_domains` | string |  | Comma-separated list of domains where the widget is allowed to load |
| `selected_feature_flags` | lista de string (`attachments`, `emoji_picker`, `end_conversation`, `use_inbox_avatar_for_bot`, `allow_mobile_webview`) |  | Enabled widget feature flags |

## `inbox_create_whatsapp_channel_payload`

Tipo: object ou object.

## `inbox_label_matrix`

> Inbox-label matrix report showing the count of conversations for each inbox-label combination.

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `inboxes` | lista de object |  | List of inboxes included in the report |
| `inboxes[].id` | number |  | The inbox ID |
| `inboxes[].name` | string |  | The inbox name |
| `labels` | lista de object |  | List of labels included in the report |
| `labels[].id` | number |  | The label ID |
| `labels[].title` | string |  | The label title |
| `matrix` | lista de lista de number |  | 2D array where matrix[i][j] represents the count of conversations in inboxes[i] with labels[j] |

## `inbox_summary`

> Inbox summary report containing conversation statistics grouped by inbox.

Lista de object.

## `inbox_update_api_channel_payload`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `webhook_url` | string |  | Webhook URL for API channel inbox callbacks |
| `hmac_mandatory` | boolean |  | Require HMAC verification for incoming API channel messages |
| `additional_attributes` | object |  | Additional attributes stored on contacts created through the API channel |

## `inbox_update_email_channel_payload`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `email` | string |  | Email address for the inbox |
| `imap_enabled` | boolean |  | Enable IMAP for inbound emails |
| `imap_login` | string |  | IMAP login username |
| `imap_password` | string |  | IMAP login password |
| `imap_address` | string |  | IMAP server address |
| `imap_port` | integer |  | IMAP server port |
| `imap_enable_ssl` | boolean |  | Enable SSL for IMAP |
| `imap_authentication` | string |  | IMAP authentication method |
| `smtp_enabled` | boolean |  | Enable SMTP for outbound emails |
| `smtp_login` | string |  | SMTP login username |
| `smtp_password` | string |  | SMTP login password |
| `smtp_address` | string |  | SMTP server address |
| `smtp_port` | integer |  | SMTP server port |
| `smtp_domain` | string |  | SMTP HELO domain |
| `smtp_enable_starttls_auto` | boolean |  | Automatically enable STARTTLS for SMTP |
| `smtp_enable_ssl_tls` | boolean |  | Enable SSL/TLS for SMTP |
| `smtp_openssl_verify_mode` | string |  | OpenSSL certificate verification mode for SMTP |
| `smtp_authentication` | string |  | SMTP authentication method |
| `provider` | string |  | Email provider |
| `verified_for_sending` | boolean |  | Whether the inbox is verified for sending emails |

## `inbox_update_line_channel_payload`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `line_channel_id` | string |  | LINE channel ID |
| `line_channel_secret` | string |  | LINE channel secret |
| `line_channel_token` | string |  | LINE channel access token |

## `inbox_update_payload`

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

## `inbox_update_sms_channel_payload`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `phone_number` | string |  | SMS phone number |
| `provider_config` | object |  | Provider-specific SMS configuration |

## `inbox_update_telegram_channel_payload`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `bot_token` | string |  | Telegram bot token |

## `inbox_update_web_widget_channel_payload`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `website_url` | string |  | URL at which the widget will be loaded |
| `welcome_title` | string |  | Welcome title to be displayed on the widget |
| `welcome_tagline` | string |  | Welcome tagline to be displayed on the widget |
| `widget_color` | string |  | A Hex-color string used to customize the widget |
| `reply_time` | string (`in_a_few_minutes`, `in_a_few_hours`, `in_a_day`) |  | Expected reply time shown on the widget |
| `pre_chat_form_enabled` | boolean |  | Enable the pre-chat form before starting a conversation |
| `pre_chat_form_options` | object |  | Pre-chat form configuration |
| `continuity_via_email` | boolean |  | Continue conversations over email when the contact leaves the website |
| `hmac_mandatory` | boolean |  | Require HMAC verification for contacts using the widget |
| `allowed_domains` | string |  | Comma-separated list of domains where the widget is allowed to load |
| `selected_feature_flags` | lista de string (`attachments`, `emoji_picker`, `end_conversation`, `use_inbox_avatar_for_bot`, `allow_mobile_webview`) |  | Enabled widget feature flags |

## `inbox_update_whatsapp_channel_payload`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `phone_number` | string |  | WhatsApp phone number |
| `provider` | string (`whatsapp_cloud`, `default`) |  | WhatsApp provider. `default` is supported only for existing deprecated 360dialog setups. |
| `provider_config` | object |  | WhatsApp provider configuration. Cloud channels use `api_key`, `phone_number_id`, `business_account_id`, and `app_secret`; legacy 360dialog channels use `api_key`. |
| `provider_config.api_key` | string |  | Provider API key |
| `provider_config.phone_number_id` | string |  | Phone number ID for WhatsApp Cloud |
| `provider_config.business_account_id` | string |  | Business account ID for WhatsApp Cloud |
| `provider_config.app_secret` | string |  | App secret of your Meta app, used to verify incoming webhook signatures. Required for manually configured Cloud channels that already have one, when moving an embedded signup channel to manual setup, and when switching a channel to `whatsapp_cloud`. It cannot… |

## `integrations_app`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `id` | string |  | The ID of the integration |
| `name` | string |  | The name of the integration |
| `description` | string |  | The description about the team |
| `hook_type` | string |  | Whether the integration is an account or inbox integration |
| `enabled` | boolean |  | Whether the integration is enabled for the account |
| `allow_multiple_hooks` | boolean |  | Whether multiple hooks can be created for the integration |
| `hooks` | lista de object |  | If there are any hooks created for this integration |

## `integrations_hook`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `id` | string |  | The ID of the integration hook |
| `app_id` | string |  | The ID of the integration app |
| `inbox_id` | string |  | Inbox ID if its an Inbox integration |
| `account_id` | string |  | Account ID of the integration |
| `status` | boolean |  | Whether the integration hook is enabled for the account |
| `hook_type` | boolean |  | Whether its an account or inbox integration hook |
| `settings` | object |  | The associated settings for the integration |

## `integrations_hook_create_payload`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `app_id` | integer |  | The ID of app for which integration hook is being created |
| `inbox_id` | integer |  | The inbox ID, if the hook is an inbox hook |
| `status` | integer |  | The status of the integration (0 for inactive, 1 for active) |
| `settings` | object |  | The settings required by the integration |

## `integrations_hook_update_payload`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `status` | integer |  | The status of the integration (0 for inactive, 1 for active) |
| `settings` | object |  | The settings required by the integration |

## `label`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `id` | number |  | The ID of the label |
| `title` | string |  | The title of the label |
| `description` | string |  | The description of the label |
| `color` | string |  | Hex color code for the label |
| `show_on_sidebar` | boolean |  | Whether the label should appear in the sidebar |

## `label_create_update_payload`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `title` | string |  | The label title |
| `description` | string |  | A short description for the label |
| `color` | string |  | Hex color code for the label |
| `show_on_sidebar` | boolean |  | Whether the label should appear in the sidebar |

## `message`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `id` | number |  | The ID of the message |
| `content` | string |  | The text content of the message |
| `account_id` | number |  | The ID of the account |
| `inbox_id` | number |  | The ID of the inbox |
| `conversation_id` | number |  | The ID of the conversation |
| `message_type` | integer (`0`, `1`, `2`, `3`) |  | The type of the message |
| `created_at` | integer |  | The time at which message was created |
| `updated_at` | integer/string |  | The time at which message was updated |
| `private` | boolean |  | The flags which shows whether the message is private or not |
| `status` | string/null (`sent`, `delivered`, `read`, `failed`, `None`) |  | The status of the message |
| `source_id` | string/null |  | The source ID of the message |
| `content_type` | string/null (`text`, `input_text`, `input_textarea`, `input_email`, `input_select`, `cards`, `form`, `article`, `incoming_email`, `input_csat`, `integrations`, `sticker`…) |  | The type of the template message |
| `content_attributes` | object |  | The content attributes for each content_type |
| `sender_type` | string/null (`Contact`, `User`, `AgentBot`, `Captain::Assistant`, `None`) |  | The type of the sender |
| `sender_id` | number/null |  | The ID of the sender |
| `external_source_ids` | object |  | The external source IDs of the message |
| `additional_attributes` | object |  | The additional attributes of the message |
| `processed_message_content` | string/null |  | The processed message content |
| `sentiment` | object/null |  | The sentiment of the message |
| `conversation` | object/null |  | The conversation object |
| `attachment` | object/null |  | The file object attached to the image |
| `sender` | object |  | User/Agent/AgentBot object |

## `message_detailed`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `id` | number |  | The ID of the message |
| `content` | string |  | The text content of the message |
| `inbox_id` | number |  | The ID of the inbox |
| `conversation_id` | number |  | The ID of the conversation |
| `message_type` | integer (`0`, `1`, `2`, `3`) |  | The type of the message (0: incoming, 1: outgoing, 2: activity, 3: template) |
| `content_type` | string (`text`, `input_text`, `input_textarea`, `input_email`, `input_select`, `cards`, `form`, `article`, `incoming_email`, `input_csat`, `integrations`, `sticker`…) |  | The type of the message content |
| `status` | string (`sent`, `delivered`, `read`, `failed`) |  | The status of the message |
| `content_attributes` | object |  | The content attributes for each content_type |
| `content_attributes.in_reply_to` | string/null |  | ID of the message this is replying to |
| `echo_id` | string/null |  | The echo ID of the message, used for deduplication |
| `created_at` | integer |  | The timestamp when message was created |
| `private` | boolean |  | The flag which shows whether the message is private or not |
| `source_id` | string/null |  | The source ID of the message |
| `sender` | `contact_detail` |  |  |
| `sender.additional_attributes` | object |  | The object containing additional attributes related to the contact |
| `sender.additional_attributes.city` | string |  | City of the contact |
| `sender.additional_attributes.country` | string |  | Country of the contact |
| `sender.additional_attributes.country_code` | string/null |  | Country code of the contact |
| `sender.additional_attributes.created_at_ip` | string |  | IP address when the contact was created |
| `sender.custom_attributes` | object |  | The custom attributes of the contact |
| `sender.email` | string |  | The email address of the contact |
| `sender.id` | integer |  | The ID of the contact |
| `sender.identifier` | string/null |  | The identifier of the contact |
| `sender.name` | string |  | The name of the contact |
| `sender.phone_number` | string/null |  | The phone number of the contact |
| `sender.thumbnail` | string |  | The thumbnail of the contact |
| `sender.blocked` | boolean |  | Whether the contact is blocked |
| `sender.type` | string (`contact`) |  | The type of entity |
| `attachments` | lista de object |  | The list of attachments associated with the message |
| `attachments[].id` | number |  | The ID of the attachment |
| `attachments[].message_id` | number |  | The ID of the message |
| `attachments[].file_type` | string (`image`, `video`, `audio`, `file`, `location`, `fallback`, `share`, `story_mention`, `contact`, `ig_reel`) |  | The type of the attached file |
| `attachments[].account_id` | number |  | The ID of the account |
| `attachments[].data_url` | string |  | The URL of the attached file |
| `attachments[].thumb_url` | string |  | The thumbnail URL of the attached file |
| `attachments[].file_size` | number |  | The size of the attached file in bytes |

## `outgoing_messages_count`

> Outgoing messages count report grouped by entity (agent, team, inbox, or label).

Lista de object.

## `platform_account`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `id` | number |  | Account ID |
| `name` | string |  | Name of the account |

## `platform_agent_bot_create_update_payload`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `name` | string |  | The name of the agent bot |
| `description` | string |  | The description of the agent bot |
| `outgoing_url` | string |  | The webhook URL for the bot |
| `account_id` | integer |  | The account ID to associate the agent bot with |
| `avatar` | string (binary) |  | Send the form data with the avatar image binary or use the avatar_url |
| `avatar_url` | string |  | The url to a jpeg, png file for the agent bot avatar |

## `portal`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `payload` | lista de `portal_item` |  |  |
| `payload[].id` | integer |  | The ID of the portal |
| `payload[].archived` | boolean |  | Whether the portal is archived |
| `payload[].color` | string |  | The color code for the portal |
| `payload[].config` | `portal_config` |  | Configuration settings for the portal |
| `payload[].custom_domain` | string |  | Custom domain for the portal |
| `payload[].header_text` | string |  | The header text for the portal |
| `payload[].homepage_link` | string |  | Homepage link for the portal |
| `payload[].name` | string |  | Name of the portal |
| `payload[].slug` | string |  | URL slug for the portal |
| `payload[].page_title` | string |  | Page title for the portal |
| `payload[].account_id` | integer |  | ID of the account the portal belongs to |
| `payload[].inbox` | `inbox` |  |  |
| `payload[].logo` | `portal_logo` |  |  |
| `payload[].meta` | `portal_meta` |  |  |

## `portal_config`

> Configuration settings for the portal

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `allowed_locales` | lista de object |  | List of allowed locales for the portal |
| `allowed_locales[].code` | string |  | The language code |
| `allowed_locales[].articles_count` | integer |  | Number of articles in this locale |
| `allowed_locales[].categories_count` | integer |  | Number of categories in this locale |

## `portal_create_update_payload`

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

## `portal_item`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `id` | integer |  | The ID of the portal |
| `archived` | boolean |  | Whether the portal is archived |
| `color` | string |  | The color code for the portal |
| `config` | `portal_config` |  | Configuration settings for the portal |
| `config.allowed_locales` | lista de object |  | List of allowed locales for the portal |
| `config.allowed_locales[].code` | string |  | The language code |
| `config.allowed_locales[].articles_count` | integer |  | Number of articles in this locale |
| `config.allowed_locales[].categories_count` | integer |  | Number of categories in this locale |
| `custom_domain` | string |  | Custom domain for the portal |
| `header_text` | string |  | The header text for the portal |
| `homepage_link` | string |  | Homepage link for the portal |
| `name` | string |  | Name of the portal |
| `slug` | string |  | URL slug for the portal |
| `page_title` | string |  | Page title for the portal |
| `account_id` | integer |  | ID of the account the portal belongs to |
| `inbox` | `inbox` |  |  |
| `inbox.id` | number |  | ID of the inbox |
| `inbox.name` | string |  | The name of the inbox |
| `inbox.website_url` | string/null |  | Website URL |
| `inbox.page_id` | string/null |  | Facebook Page ID associated with the inbox |
| `inbox.instagram_id` | string/null |  | Instagram account ID associated with the inbox |
| `inbox.business_id` | string/null |  | TikTok business ID associated with the inbox |
| `inbox.provider_name` | string/null |  | Provider username or page name associated with the social inbox |
| `inbox.profile_id` | string/null |  | X profile ID associated with the inbox |
| `inbox.line_channel_id` | string/null |  | LINE channel ID associated with the inbox |
| `inbox.email` | string/null |  | Email address associated with the inbox |
| `inbox.bot_name` | string/null |  | Telegram bot name associated with the inbox |
| `inbox.inbox_identifier` | string/null |  | Public identifier associated with an API inbox |
| `inbox.channel_type` | string |  | The type of the inbox |
| `inbox.avatar_url` | string |  | The avatar image of the inbox |
| `inbox.widget_color` | string/null |  | Widget Color used for customization of the widget |
| `inbox.website_token` | string/null |  | Website Token |
| `inbox.enable_auto_assignment` | boolean |  | The flag which shows whether Auto Assignment is enabled or not |
| `inbox.web_widget_script` | string/null |  | Script used to load the website widget |
| `inbox.welcome_title` | string/null |  | Welcome title to be displayed on the widget |
| `inbox.welcome_tagline` | string/null |  | Welcome tagline to be displayed on the widget |
| `inbox.greeting_enabled` | boolean |  | The flag which shows whether greeting is enabled |
| `inbox.greeting_message` | string/null |  | A greeting message when the user starts the conversation |
| `inbox.channel_id` | number |  | ID of the channel this inbox belongs to |
| `inbox.working_hours_enabled` | boolean |  | The flag which shows whether working hours feature is enabled |
| `inbox.enable_email_collect` | boolean |  | The flag to enable collecting email from contacts |
| `inbox.csat_survey_enabled` | boolean |  | The flag to enable CSAT survey |
| `inbox.auto_assignment_config` | object |  | Configuration settings for auto assignment |
| `inbox.out_of_office_message` | string/null |  | Message to show when agents are out of office |
| `inbox.working_hours` | lista de object |  | Configuration for working hours of the inbox |
| `inbox.working_hours[].day_of_week` | number |  | Day of the week (0-6, where 0 is Sunday) |
| `inbox.working_hours[].closed_all_day` | boolean |  | Whether the inbox is closed for the entire day |
| `inbox.working_hours[].open_hour` | number/null |  | Hour when inbox opens (0-23) |
| `inbox.working_hours[].open_minutes` | number/null |  | Minutes of the hour when inbox opens (0-59) |
| `inbox.working_hours[].close_hour` | number/null |  | Hour when inbox closes (0-23) |
| `inbox.working_hours[].close_minutes` | number/null |  | Minutes of the hour when inbox closes (0-59) |
| `inbox.working_hours[].open_all_day` | boolean |  | Whether the inbox is open for the entire day |
| `inbox.timezone` | string |  | Timezone configuration for the inbox |
| `inbox.callback_webhook_url` | string/null |  | Webhook URL for callbacks |
| `inbox.allow_messages_after_resolved` | boolean |  | Whether to allow messages after a conversation is resolved |
| `inbox.lock_to_single_conversation` | boolean |  | Whether to lock a contact to a single conversation |
| `inbox.sender_name_type` | string |  | Type of sender name to display (e.g., friendly) |
| `inbox.business_name` | string/null |  | Business name associated with the inbox |
| `inbox.branded_email_layout` | string/null |  | Liquid HTML layout for branded email replies. Available to administrators for Email inbox show/update responses. |
| `inbox.hmac_mandatory` | boolean/null |  | Whether HMAC verification is mandatory |
| `inbox.selected_feature_flags` | array/null |  | Selected feature flags for the inbox |
| `inbox.reply_time` | string/null |  | Expected reply time |
| `inbox.messaging_service_sid` | string/null |  | Messaging service SID for SMS providers |
| `inbox.phone_number` | string/null |  | Phone number associated with the inbox |
| `inbox.medium` | string |  | Medium of communication (e.g., sms, email) |
| `inbox.provider` | string/null |  | Provider of the channel |
| `logo` | `portal_logo` |  |  |
| `logo.id` | integer |  | ID of the logo file |
| `logo.portal_id` | integer |  | ID of the portal this logo belongs to |
| `logo.file_type` | string |  | MIME type of the file |
| `logo.account_id` | integer |  | ID of the account |
| `logo.file_url` | string |  | URL to access the logo file |
| `logo.blob_id` | integer |  | ID of the blob |
| `logo.filename` | string |  | Name of the file |
| `meta` | `portal_meta` |  |  |
| `meta.all_articles_count` | integer |  | Total number of articles |
| `meta.archived_articles_count` | integer/null |  | Number of archived articles |
| `meta.published_count` | integer/null |  | Number of published articles |
| `meta.draft_articles_count` | integer/null |  | Number of draft articles |
| `meta.categories_count` | integer |  | Number of categories |
| `meta.default_locale` | string |  | Default locale for the portal |

## `portal_logo`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `id` | integer |  | ID of the logo file |
| `portal_id` | integer |  | ID of the portal this logo belongs to |
| `file_type` | string |  | MIME type of the file |
| `account_id` | integer |  | ID of the account |
| `file_url` | string |  | URL to access the logo file |
| `blob_id` | integer |  | ID of the blob |
| `filename` | string |  | Name of the file |

## `portal_meta`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `all_articles_count` | integer |  | Total number of articles |
| `archived_articles_count` | integer/null |  | Number of archived articles |
| `published_count` | integer/null |  | Number of published articles |
| `draft_articles_count` | integer/null |  | Number of draft articles |
| `categories_count` | integer |  | Number of categories |
| `default_locale` | string |  | Default locale for the portal |

## `portal_single`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `payload` | `portal_item` |  |  |
| `payload.id` | integer |  | The ID of the portal |
| `payload.archived` | boolean |  | Whether the portal is archived |
| `payload.color` | string |  | The color code for the portal |
| `payload.config` | `portal_config` |  | Configuration settings for the portal |
| `payload.custom_domain` | string |  | Custom domain for the portal |
| `payload.header_text` | string |  | The header text for the portal |
| `payload.homepage_link` | string |  | Homepage link for the portal |
| `payload.name` | string |  | Name of the portal |
| `payload.slug` | string |  | URL slug for the portal |
| `payload.page_title` | string |  | Page title for the portal |
| `payload.account_id` | integer |  | ID of the account the portal belongs to |
| `payload.inbox` | `inbox` |  |  |
| `payload.logo` | `portal_logo` |  |  |
| `payload.meta` | `portal_meta` |  |  |

## `public_contact`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `id` | integer |  | Id of the contact |
| `source_id` | string |  | The session identifier of the contact |
| `name` | string/null |  | Name of the contact when available |
| `email` | string/null |  | Email of the contact |
| `phone_number` | string/null |  | Phone number of the contact |
| `pubsub_token` | string |  | The token to be used to connect to chatwoot websocket |

## `public_contact_create_update_payload`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `identifier` | string |  | External identifier of the contact |
| `identifier_hash` | string |  | Identifier hash prepared for HMAC authentication |
| `email` | string |  | Email of the contact |
| `name` | string |  | Name of the contact |
| `phone_number` | string |  | Phone number of the contact |
| `avatar` | string (binary) |  | Send the form data with the avatar image binary or use the avatar_url |
| `custom_attributes` | object |  | Custom attributes of the customer |

## `public_contact_record`

> Full serialized contact record returned when the public API renders a Contact model directly.

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `id` | integer |  | Id of the contact |
| `name` | string/null |  | Name of the contact when available |
| `email` | string/null |  | Email of the contact |
| `phone_number` | string/null |  | Phone number of the contact |
| `identifier` | string/null |  | Identifier of the contact |
| `blocked` | boolean |  | Whether the contact is blocked |
| `additional_attributes` | object/null |  | Additional attributes of the contact when present |
| `custom_attributes` | object/null |  | Custom attributes of the contact when present |
| `contact_type` | string/null |  | Contact type of the contact when available |
| `country_code` | string/null |  | Country code of the contact |
| `last_activity_at` | string/null |  | Last activity timestamp of the contact in ISO 8601 format |
| `created_at` | string/null |  | Created timestamp of the contact in ISO 8601 format |
| `updated_at` | string/null |  | Updated timestamp of the contact in ISO 8601 format |
| `last_name` | string/null |  | Last name of the contact |
| `middle_name` | string/null |  | Middle name of the contact |
| `location` | string/null |  | Location of the contact |
| `account_id` | integer |  | Account id of the contact |
| `company_id` | integer/null |  | Company id of the contact |
| `label_list` | lista de string |  | Labels applied to the contact |

## `public_conversation`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `id` | integer |  | Id of the conversation |
| `uuid` | string |  | UUID of the conversation |
| `inbox_id` | integer |  | The inbox id of the conversation |
| `contact_last_seen_at` | integer |  | Timestamp of when the contact last seen the conversation (Unix timestamp) |
| `status` | string (`open`, `resolved`, `pending`, `snoozed`) |  | The status of the conversation |
| `agent_last_seen_at` | integer |  | Timestamp of when the agent last seen the conversation (Unix timestamp) |
| `messages` | lista de `public_message` |  | Messages in the conversation |
| `messages[].id` | integer |  | Id of the message |
| `messages[].content` | string/null |  | Text content of the message. Can be null for attachment-only messages. |
| `messages[].message_type` | integer |  | Denotes the message type. Possible values: 0 (incoming), 1 (outgoing), 2 (activity), 3 (template) |
| `messages[].content_type` | string |  | Content type of the message |
| `messages[].content_attributes` | object |  | Additional content attributes of the message |
| `messages[].created_at` | integer |  | Created at Unix timestamp of the message |
| `messages[].conversation_id` | integer |  | Display Id of the conversation the message belongs to |
| `messages[].attachments` | lista de `public_message_attachment` |  | Attachments if any |
| `messages[].sender` | `public_message_sender` |  | Polymorphic sender payload returned by push_event_data. Available fields vary by sender type. |
| `contact` | `public_contact_record` |  | Full serialized contact record returned when the public API renders a Contact model directly. |
| `contact.id` | integer |  | Id of the contact |
| `contact.name` | string/null |  | Name of the contact when available |
| `contact.email` | string/null |  | Email of the contact |
| `contact.phone_number` | string/null |  | Phone number of the contact |
| `contact.identifier` | string/null |  | Identifier of the contact |
| `contact.blocked` | boolean |  | Whether the contact is blocked |
| `contact.additional_attributes` | object/null |  | Additional attributes of the contact when present |
| `contact.custom_attributes` | object/null |  | Custom attributes of the contact when present |
| `contact.contact_type` | string/null |  | Contact type of the contact when available |
| `contact.country_code` | string/null |  | Country code of the contact |
| `contact.last_activity_at` | string/null |  | Last activity timestamp of the contact in ISO 8601 format |
| `contact.created_at` | string/null |  | Created timestamp of the contact in ISO 8601 format |
| `contact.updated_at` | string/null |  | Updated timestamp of the contact in ISO 8601 format |
| `contact.last_name` | string/null |  | Last name of the contact |
| `contact.middle_name` | string/null |  | Middle name of the contact |
| `contact.location` | string/null |  | Location of the contact |
| `contact.account_id` | integer |  | Account id of the contact |
| `contact.company_id` | integer/null |  | Company id of the contact |
| `contact.label_list` | lista de string |  | Labels applied to the contact |

## `public_conversation_create_payload`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `custom_attributes` | object |  | Custom attributes of the conversation |

## `public_inbox`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `identifier` | string |  | Inbox identifier |
| `name` | string |  | Name of the inbox |
| `timezone` | string |  | The timezone defined on the inbox |
| `working_hours` | lista de object |  | The working hours defined on the inbox |
| `working_hours[].day_of_week` | integer |  | Day of the week as a number. Sunday -> 0, Saturday -> 6 |
| `working_hours[].open_all_day` | boolean |  | Whether or not the business is open the whole day |
| `working_hours[].closed_all_day` | boolean |  | Whether or not the business is closed the whole day |
| `working_hours[].open_hour` | integer |  | Opening hour. Can be null if closed all day |
| `working_hours[].open_minutes` | integer |  | Opening minute. Can be null if closed all day |
| `working_hours[].close_hour` | integer |  | Closing hour. Can be null if closed all day |
| `working_hours[].close_minutes` | integer |  | Closing minute. Can be null if closed all day |
| `working_hours_enabled` | boolean |  | Whether of not the working hours are enabled on the inbox |
| `csat_survey_enabled` | boolean |  | Whether of not the Customer Satisfaction survey is enabled on the inbox |
| `greeting_enabled` | boolean |  | Whether of not the Greeting Message is enabled on the inbox |
| `identity_validation_enabled` | boolean |  | Whether of not the User Identity Validation is enforced on the inbox |

## `public_message`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `id` | integer |  | Id of the message |
| `content` | string/null |  | Text content of the message. Can be null for attachment-only messages. |
| `message_type` | integer |  | Denotes the message type. Possible values: 0 (incoming), 1 (outgoing), 2 (activity), 3 (template) |
| `content_type` | string |  | Content type of the message |
| `content_attributes` | object |  | Additional content attributes of the message |
| `created_at` | integer |  | Created at Unix timestamp of the message |
| `conversation_id` | integer |  | Display Id of the conversation the message belongs to |
| `attachments` | lista de `public_message_attachment` |  | Attachments if any |
| `attachments[].id` | integer |  | Id of the attachment |
| `attachments[].message_id` | integer |  | Id of the parent message |
| `attachments[].file_type` | string (`image`, `audio`, `video`, `file`, `location`, `fallback`, `share`, `story_mention`, `contact`, `ig_reel`, `ig_post`, `ig_story`…) |  | Type of the attached file |
| `attachments[].account_id` | integer |  | Id of the account |
| `attachments[].extension` | string/null |  | File extension |
| `attachments[].data_url` | string/null |  | URL of the file. Can be null when an attachment variant has no external URL. |
| `attachments[].thumb_url` | string |  | URL of the file thumbnail |
| `attachments[].file_size` | integer |  | File size in bytes |
| `attachments[].width` | integer/null |  | Width of the attachment when available |
| `attachments[].height` | integer/null |  | Height of the attachment when available |
| `attachments[].coordinates_lat` | number |  | Latitude for location attachments |
| `attachments[].coordinates_long` | number |  | Longitude for location attachments |
| `attachments[].fallback_title` | string/null |  | Fallback title for location, fallback, and contact attachments when available |
| `attachments[].meta` | object |  | Metadata for contact attachments |
| `attachments[].transcribed_text` | string |  | Transcribed text for audio attachments |
| `sender` | `public_message_sender` |  | Polymorphic sender payload returned by push_event_data. Available fields vary by sender type. |
| `sender.id` | integer |  | Id of the sender |
| `sender.name` | string/null |  | Name of the sender when available |
| `sender.avatar_url` | string |  | Avatar URL of the sender. Present for senders of type user, agent_bot, and captain_assistant. Not present for contact senders (use thumbnail instead). |
| `sender.thumbnail` | string |  | Avatar/thumbnail URL of the sender. Contact senders use this field; user senders may also include it. |
| `sender.type` | string (`contact`, `user`, `agent_bot`, `captain_assistant`) |  | Type of the sender |
| `sender.available_name` | string/null |  | Display name for user senders |
| `sender.availability_status` | string/null |  | Availability status for user senders |
| `sender.email` | string/null |  | Email of the sender when the sender is a contact |
| `sender.phone_number` | string/null |  | Phone number of the sender when the sender is a contact |
| `sender.identifier` | string/null |  | Identifier of the sender when the sender is a contact |
| `sender.blocked` | boolean |  | Whether the sender is blocked when the sender is a contact |
| `sender.additional_attributes` | object/null |  | Additional attributes when the sender is a contact and available |
| `sender.custom_attributes` | object/null |  | Custom attributes when the sender is a contact and available |
| `sender.description` | string/null |  | Description when the sender is a captain assistant |
| `sender.created_at` | string/null |  | Created timestamp in ISO 8601 format when the sender is a captain assistant |

## `public_message_attachment`

> Attachment payload. Available fields vary by attachment file_type.

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `id` | integer |  | Id of the attachment |
| `message_id` | integer |  | Id of the parent message |
| `file_type` | string (`image`, `audio`, `video`, `file`, `location`, `fallback`, `share`, `story_mention`, `contact`, `ig_reel`, `ig_post`, `ig_story`…) |  | Type of the attached file |
| `account_id` | integer |  | Id of the account |
| `extension` | string/null |  | File extension |
| `data_url` | string/null |  | URL of the file. Can be null when an attachment variant has no external URL. |
| `thumb_url` | string |  | URL of the file thumbnail |
| `file_size` | integer |  | File size in bytes |
| `width` | integer/null |  | Width of the attachment when available |
| `height` | integer/null |  | Height of the attachment when available |
| `coordinates_lat` | number |  | Latitude for location attachments |
| `coordinates_long` | number |  | Longitude for location attachments |
| `fallback_title` | string/null |  | Fallback title for location, fallback, and contact attachments when available |
| `meta` | object |  | Metadata for contact attachments |
| `transcribed_text` | string |  | Transcribed text for audio attachments |

## `public_message_create_payload`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `content` | string |  | Content for the message |
| `echo_id` | string |  | Temporary identifier which will be passed back via websockets |

## `public_message_sender`

> Polymorphic sender payload returned by push_event_data. Available fields vary by sender type.

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `id` | integer |  | Id of the sender |
| `name` | string/null |  | Name of the sender when available |
| `avatar_url` | string |  | Avatar URL of the sender. Present for senders of type user, agent_bot, and captain_assistant. Not present for contact senders (use thumbnail instead). |
| `thumbnail` | string |  | Avatar/thumbnail URL of the sender. Contact senders use this field; user senders may also include it. |
| `type` | string (`contact`, `user`, `agent_bot`, `captain_assistant`) |  | Type of the sender |
| `available_name` | string/null |  | Display name for user senders |
| `availability_status` | string/null |  | Availability status for user senders |
| `email` | string/null |  | Email of the sender when the sender is a contact |
| `phone_number` | string/null |  | Phone number of the sender when the sender is a contact |
| `identifier` | string/null |  | Identifier of the sender when the sender is a contact |
| `blocked` | boolean |  | Whether the sender is blocked when the sender is a contact |
| `additional_attributes` | object/null |  | Additional attributes when the sender is a contact and available |
| `custom_attributes` | object/null |  | Custom attributes when the sender is a contact and available |
| `description` | string/null |  | Description when the sender is a captain assistant |
| `created_at` | string/null |  | Created timestamp in ISO 8601 format when the sender is a captain assistant |

## `public_message_update_payload`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `submitted_values` | object |  | Replies to the Bot Message Types |
| `submitted_values.name` | string |  | The name of the submiitted value |
| `submitted_values.title` | string |  | The title of the submitted value |
| `submitted_values.value` | string |  | The value of the submitted value |
| `submitted_values.csat_survey_response` | object |  | The CSAT survey response |
| `submitted_values.csat_survey_response.feedback_message` | string |  | The feedback message of the CSAT survey response |
| `submitted_values.csat_survey_response.rating` | integer |  | The rating of the CSAT survey response |

## `reporting_event`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `id` | number |  | ID of the reporting event |
| `name` | string |  | Name of the event (e.g., first_response, resolution, reply_time) |
| `value` | number (double) |  | Value of the metric in seconds |
| `value_in_business_hours` | number (double) |  | Value of the metric in seconds, calculated only for business hours |
| `event_start_time` | string (date-time) |  | The timestamp when the event started |
| `event_end_time` | string (date-time) |  | The timestamp when the event ended |
| `account_id` | number |  | ID of the account |
| `conversation_id` | number/null |  | ID of the conversation |
| `inbox_id` | number/null |  | ID of the inbox |
| `user_id` | number/null |  | ID of the user/agent |
| `created_at` | string (date-time) |  | The timestamp when the reporting event was created |
| `updated_at` | string (date-time) |  | The timestamp when the reporting event was last updated |

## `reporting_event_meta`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `count` | integer |  | Total number of reporting events |
| `current_page` | integer |  | Current page number |
| `total_pages` | integer |  | Total number of pages |

## `reporting_events_list_response`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `meta` | `reporting_event_meta` |  |  |
| `meta.count` | integer |  | Total number of reporting events |
| `meta.current_page` | integer |  | Current page number |
| `meta.total_pages` | integer |  | Total number of pages |
| `payload` | lista de `reporting_event` |  | List of reporting events |
| `payload[].id` | number |  | ID of the reporting event |
| `payload[].name` | string |  | Name of the event (e.g., first_response, resolution, reply_time) |
| `payload[].value` | number (double) |  | Value of the metric in seconds |
| `payload[].value_in_business_hours` | number (double) |  | Value of the metric in seconds, calculated only for business hours |
| `payload[].event_start_time` | string (date-time) |  | The timestamp when the event started |
| `payload[].event_end_time` | string (date-time) |  | The timestamp when the event ended |
| `payload[].account_id` | number |  | ID of the account |
| `payload[].conversation_id` | number/null |  | ID of the conversation |
| `payload[].inbox_id` | number/null |  | ID of the inbox |
| `payload[].user_id` | number/null |  | ID of the user/agent |
| `payload[].created_at` | string (date-time) |  | The timestamp when the reporting event was created |
| `payload[].updated_at` | string (date-time) |  | The timestamp when the reporting event was last updated |

## `request_error`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `field` | string |  |  |
| `message` | string |  |  |
| `code` | string |  |  |

## `team`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `id` | number |  | The ID of the team |
| `name` | string |  | The name of the team |
| `description` | string/null |  | The description about the team |
| `allow_auto_assign` | boolean |  | If this setting is turned on, the system would automatically assign the conversation to an agent in the team while assigning the conversation to a team |
| `icon` | string |  | An emoji or icon shown next to the team |
| `icon_color` | string |  | The color used for the team icon |
| `account_id` | number |  | The ID of the account with the team is a part of |
| `is_member` | boolean |  | This field shows whether the current user is a part of the team |

## `team_create_update_payload`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `name` | string |  | The name of the team |
| `description` | string |  | The description of the team |
| `allow_auto_assign` | boolean |  | If this setting is turned on, the system would automatically assign the conversation to an agent in the team while assigning the conversation to a team |
| `icon` | string |  | An emoji or icon shown next to the team |
| `icon_color` | string |  | The color used for the team icon |

## `team_summary`

> Team summary report containing conversation statistics grouped by team.

Lista de object.

## `user`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `id` | number |  |  |
| `access_token` | string |  |  |
| `account_id` | number |  |  |
| `available_name` | string |  |  |
| `avatar_url` | string |  |  |
| `confirmed` | boolean |  |  |
| `display_name` | string/null |  |  |
| `message_signature` | string/null |  |  |
| `email` | string |  |  |
| `hmac_identifier` | string |  |  |
| `inviter_id` | number/null |  |  |
| `name` | string |  |  |
| `provider` | string |  |  |
| `pubsub_token` | string |  |  |
| `role` | string (`agent`, `administrator`) |  |  |
| `ui_settings` | object |  |  |
| `uid` | string |  |  |
| `type` | string/null |  |  |
| `custom_attributes` | object |  | Available for users who are created through platform APIs and has custom attributes associated. |
| `accounts` | lista de object |  |  |
| `accounts[].id` | number |  |  |
| `accounts[].name` | string |  |  |
| `accounts[].status` | string |  |  |
| `accounts[].active_at` | string/null (date-time) |  |  |
| `accounts[].role` | string (`administrator`, `agent`) |  |  |
| `accounts[].permissions` | lista de string |  |  |
| `accounts[].availability` | string |  |  |
| `accounts[].availability_status` | string |  |  |
| `accounts[].auto_offline` | boolean |  |  |
| `accounts[].custom_role_id` | number/null |  |  |
| `accounts[].custom_role` | object/null |  |  |

## `user_create_update_payload`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `name` | string |  | Name of the user |
| `display_name` | string |  | Display name of the user |
| `email` | string |  | Email of the user |
| `password` | string |  | Password must contain uppercase, lowercase letters, number and a special character |
| `custom_attributes` | object |  | Custom attributes you want to associate with the user |

## `webhook`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `id` | number |  | The ID of the webhook |
| `url` | string |  | The url to which the events will be send |
| `name` | string |  | The name of the webhook |
| `subscriptions` | lista de string (`conversation_created`, `conversation_status_changed`, `conversation_updated`, `contact_created`, `contact_updated`, `message_created`, `message_updated`, `webwidget_triggered`, `conversation_typing_on`, `conversation_typing_off`, `article_created`, `article_updated`…) |  | The list of subscribed events |
| `secret` | string |  | Secret used to sign webhook requests. Signed webhook deliveries include `X-Chatwoot-Timestamp` and `X-Chatwoot-Signature`; the signature is `sha256=` followed by the HMAC-SHA256 of `{timestamp}.{raw_request_body}` using this secret. Deliveries also include `X… |
| `account_id` | number |  | The id of the account which the webhook object belongs to |

## `webhook_create_update_payload`

| Campo | Tipo | Obrig. | Descrição |
|---|---|---|---|
| `url` | string |  | The url where the events should be sent |
| `name` | string |  | The name of the webhook |
| `subscriptions` | lista de string (`conversation_created`, `conversation_status_changed`, `conversation_updated`, `message_created`, `message_updated`, `contact_created`, `contact_updated`, `webwidget_triggered`, `conversation_typing_on`, `conversation_typing_off`, `article_created`, `article_updated`…) |  | The events you want to subscribe to. |

## Ver também

[[000 - INTERLEADS (indice)]] · [[ILD - Como Chamar a API]]
