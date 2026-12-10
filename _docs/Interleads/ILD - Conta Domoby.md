---
titulo: "Interleads — a conta da Domoby (ids de caixas, agentes, times, funil, etiquetas, atributos, modelos, fluxos e webhooks)"
tipo: referencia
data: 2026-12-10
atualizado: 2026-12-10
origem: "handoff da integração (09/12/2026), telas da Interleads vistas em 09/12, a tela de Modelos Meta e o Flow Builder em 09/12, e o aviso real de resposta guardado no banco"
tags: [interleads, conta, ids, whatsapp, funil, kanban, referencia]
---

# 🏷️ ILD - Conta Domoby

> [!warning] Isto envelhece
> Ids e listas mudam quando alguém mexe na Interleads. **Toda linha tem data.** Antes de depender de um número em código, confira pela API (a rota está ao lado) ou na tela. Código nunca fixa id de agente, time ou etiqueta: lê da API, como a plataforma faz ([[D-533 - Etiquetas e quem atende se configuram por lista na tela|D-533]]).

## Conta

| | Valor | Conferir com |
|---|---|---|
| Conta (`account_id`) | **48**, "Domoby" | `GET /api/v1/accounts/48` |
| Endereço | `https://appchat01.interleads.chat` | — |
| Versão | 5.6.0 (10/12/2026) | `GET /api` |
| Contatos | ~21,5 mil, importados do Datacrazy: `identifier = "datacrazy_<uuid>"`, `additional_attributes.source = "datacrazy"`, `contact_type = "lead"`, telefone E.164 (09/12) | `GET /contacts` |

## Caixas de entrada (09/12/2026)

| id | Nome | Canal | Serve para disparo? |
|---|---|---|---|
| **187** | **Domoby Oficial** | `Channel::Whatsapp`, provedor `whatsapp_cloud` (API oficial da Meta), número +55 84 9676-8491 | **sim**: é a única com modelos aprovados |
| 180 | moveisdomoby | Instagram | não |
| 188 | Móveis Domoby | Facebook/Messenger | não |
| 186 | Histórico Datacrazy | API (guarda o histórico importado) | não |

`GET /api/v1/accounts/48/inboxes` lista todas. `GET /inboxes/187` traz também os modelos (`message_templates`).

## Agentes (09/12/2026)

| id | Nome | Observação |
|---|---|---|
| 132 | Walace | dono; hoje a chave da API é dele |
| 133 | Gabriel | vendedor (`vendedor = gabriel`) |
| 134 | Gessica | vendedora (`vendedor = gessica`) |
| 135 | Logística | |
| 86 | Augusto | |
| 139 | Assistente Domoby | a IA de atendimento |

`GET /agents`.

## Times (09/12/2026)

| id | Nome |
|---|---|
| 9 | vendas |
| 10 | logistica |

`GET /teams`.

## Funil de vendas (kanban) (09/12/2026)

- **Funil 66 "Vendas".** Etapas, nesta ordem: `novo_lead`, `em_atendimento`, `negociacao`, `nao_responde`, `standby`, `ganho`, `perdido`.
- O fluxo publicado "Interleads · Atendimento iniciado (funil 66)" move o card quando o vendedor responde.
- `GET /funnels` e `GET /funnels/66` (rota própria da Interleads: [[ILD - Recursos Proprios da Interleads]]).

## Atributos personalizados do contato (09/12/2026)

| Chave | Tipo | Para quê |
|---|---|---|
| `vendedor` | lista (`gabriel`, `gessica`) | o dono do cliente, vindo do Datacrazy. A plataforma usa isso para passar a conversa ao vendedor ([[D-533 - Etiquetas e quem atende se configuram por lista na tela|D-533]]) |
| `cliente_ativo` | caixa de seleção | |
| `disparo_pendente` · `disparo_membro_id` · `disparo_lista_id` | caixa / texto / texto | do fluxo antigo F9/F10. **Não são mais usados** |

`GET /custom_attribute_definitions?attribute_model=1` (1 = contato, 0 = conversa).

## Etiquetas (vistas em 09/12/2026, lista parcial)

`agente-ia` · `agente-off` · `aguardando-lead` · `cliente-ativo` · `disparo` · `interno` · `loop-detectado` · `nao-receber-followup` (e outras que não apareceram na barra lateral).

- `disparo` é a etiqueta que o dono usou no teste da plataforma.
- **`agente-off` é, ao que tudo indica, o que desliga a IA numa conversa. Não foi confirmado.** No teste de 09/12 a IA respondeu ao cliente mesmo com a conversa já atribuída a uma pessoa. Confirmar antes de depender disso.

`GET /labels` dá a lista completa.

## Modelos aprovados da Meta, caixa 187 (09/12/2026, depois de "Sincronizar modelos")

| Nome | Categoria | Variáveis | Observação |
|---|---|---|---|
| `status_atualizado` | Utilidade | `{{1}}` `{{2}}` `{{3}}` | **o modelo de teste do dono**. "Olá, {{1}}. Passando para informar que o seu pedido {{2}} foi atualizado para o status: {{3}}…" |
| `domoby_pix_pagamento` | Utilidade | `{{1}}` | tem botão de copiar o Pix |
| `domoby_ainda_procurando` | Marketing | `{{nome}}` | |
| `domoby_atendimento_aberto` | Marketing | `{{nome}}` | |
| `domoby_ainda_esta_ai` | Marketing | `{{nome}}` | |
| `domoby_ultima_passadinha` | Marketing | `{{nome}}` | |
| `domoby_encerrando_atendimento` | Marketing | `{{nome}}` | |
| `domoby_loja_localizacao` | Marketing | `{{1}}` | cabeçalho com localização: a plataforma ainda não manda |
| `domoby_carrossel_mesas` · `_v2` · `_precos` | Marketing | `{{1}}` | carrossel: a plataforma ainda não manda |

- O modelo novo criado na Meta só aparece depois de **"Sincronizar modelos"** na tela Modelos Meta (`POST /inboxes/187/sync_templates`).
- Leia pela API: `GET /inboxes/187` (campo `message_templates`) ou, na rota própria, `GET /message_templates?inbox_id=187&status=approved`.

## Fluxos do Flow Builder (09/12/2026)

| Fluxo | Estado em 09/12 | Gatilho |
|---|---|---|
| F1 · Recepção e distribuição | rascunho | mensagem recebida, todas as caixas |
| F4 · Atendimento iniciado (Novo lead → Em atendimento) | rascunho | mensagem enviada pela equipe |
| F5 · Venda ganha ou perdida | rascunho | card atualizado |
| F6 · Follow-up (7 mensagens) | rascunho | mensagem enviada pela equipe |
| F7 · Resposta de comentário do Instagram | **publicado** | comentário, caixa 180 |
| F8 · domoby-dash: contato novo | rascunho | conversa criada |
| F9 · Disparos vindos do Supabase (id 114) | rascunho | webhook. **Obsoleto** desde a SESSAO-77 |
| F10 · Resposta ao disparo (id 122) | **pausado em 09/12/2026** pelo Claude, a pedido do dono | mensagem recebida, caixa 187. **Obsoleto** |
| Interleads · Atendimento iniciado (funil 66) | **publicado** | mensagem enviada pela equipe, 3 caixas |
| Interleads · Pós-venda PEC: agendador diário (funil 66) | rascunho | agendado, `30 12 * * 1-6` |
| Interleads · Pós-venda PEC: executor (caixa 187) | **publicado** | caixa 187 |
| Interleads · Resposta de comentário (180) | rascunho | comentário, caixa 180 |

`GET /flow_builder/flows` (rota própria: [[ILD - Recursos Proprios da Interleads]]).

## Webhooks da conta (10/12/2026)

| Dono | Para quê | Mexer? |
|---|---|---|
| n8n | automações do n8n | **não** |
| `domoby.interleads.chat` | painel da Interleads | **não** |
| `agentes.interleads.chat` | a IA de atendimento | **não** |
| **a plataforma** (id **886**, desde 09/12/2026 02:26) | respostas e falhas de entrega dos disparos. Eventos `message_created` e `message_updated` | só pela tela Configurações › Interleads |

O endereço do webhook da plataforma leva um segredo. **O segredo não se copia para lugar nenhum**: ele mora na tabela `plt_interleads_config`, que só o servidor lê. `GET /webhooks` mostra os endereços: cuidado ao colar a resposta em nota ou reporte.

## Ver também

[[000 - INTERLEADS (indice)]] · [[ILD - WhatsApp Oficial - Modelos e Envio]] · [[ILD - Webhooks e Eventos]] · [[PLT - Comercial - Integracao Interleads]]
