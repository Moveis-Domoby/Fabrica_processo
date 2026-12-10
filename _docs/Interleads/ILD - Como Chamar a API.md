---
titulo: "Interleads — como chamar a API (endereço, chave, formatos, paginação, erros)"
tipo: referencia
data: 2026-12-10
atualizado: 2026-12-10
origem: "especificação do Chatwoot (commit d5c8c83) + o que a plataforma provou na conta 48 em 09/12/2026 (SESSAO-77) + leitura do código público do app da Interleads em 10/12/2026"
tags: [interleads, api, chatwoot, autenticacao, referencia]
---

# 🔑 ILD - Como Chamar a API

> Parte de [[000 - INTERLEADS (indice)]]. Os ids da conta estão em [[ILD - Conta Domoby]].

## 1. Endereço e versão

| | |
|---|---|
| Base | `https://appchat01.interleads.chat` |
| Rotas da conta (o que a Domoby usa) | `/api/v1/accounts/48/…` (Application API do Chatwoot) |
| Relatórios novos | `/api/v2/accounts/48/reports…`, `summary_reports`, `live_reports` |
| Versão (pública, sem chave) | `GET /api` → `{"version":"5.6.0","timestamp":"…","queue_services":"ok","data_services":"ok"}` em 10/12/2026. Serve como sinal de "está no ar" |
| Especificação | **não fica exposta** na instância: `GET /swagger/swagger.json` responde erro. A referência daqui vem do repositório público do Chatwoot |

## 2. A chave

- **Cabeçalho que funciona (provado):** `api_access_token: <token>`. É o **token de acesso do perfil** de um usuário: avatar › Configurações do perfil › Token de acesso.
- **Também existe:** `Authorization: Bearer <token>`. A especificação do Chatwoot diz que vale a partir da 4.19. **Não foi testado na nossa instância.**
- **O token tem o poder de quem é dono dele.** Ler modelos da caixa e cadastrar webhook exige **administrador**. Tudo o que for enviado aparece como enviado por esse usuário (hoje o Walace, id 132). O ideal, quando o dono decidir, é um usuário só para a integração.
- **Onde mora:** só no segredo `INTERLEADS_API_TOKEN` do Supabase (projeto `axnzldwgwsmepukdiljx`). As funções leem de lá. Ninguém mais guarda.
- **Testar a chave sem efeito colateral:** `GET /api/v1/accounts/48/inboxes/187`. A tela Configurações › Interleads faz isso.

## 3. Formatos

- **Envio:** `Content-Type: application/json`. Anexos vão em `multipart/form-data`, com o campo `attachments[]`.
- **Corpo "embrulhado" ou solto:** o Rails aceita os dois, ou seja, o corpo com o nome do recurso por fora ou os campos soltos.
  - O webhook foi cadastrado com `{ "webhook": { "url", "subscriptions" } }` e funcionou. A especificação mostra os campos soltos.
  - Nas rotas próprias da Interleads o app sempre embrulha: `{ kanban_item: … }`, `{ flow: … }`, `{ message_template: … }`, `{ mcp_server: … }`.
- **Respostas:** muitas listas vêm dentro de `payload`, às vezes com `meta`. Exemplos:
  - `GET /contacts/search` → `{ meta, payload: [contatos] }`;
  - `GET /contacts/{id}` → `{ payload: contato }`;
  - `GET /webhooks` → `{ payload: { webhooks: [...] } }`.

  Leia o esquema em [[ILD - API - Esquemas]] e **desconfie**: o cliente da plataforma (`_shared/interleads.ts`) aceita lista solta ou dentro de `payload`.
- **Datas:** algumas vêm em segundos Unix (`created_at` da mensagem) e outras em texto ISO (`updated_at`), às vezes no mesmo objeto. Veja o aviso real em [[ILD - Webhooks e Eventos]].
- **Telefone:** E.164 com `+` (`+5584999998888`). O `source_id` do vínculo contato↔caixa do WhatsApp é o número **só com dígitos**, com 55 (`5584999998888`). Detalhes do 9º dígito em [[ILD - WhatsApp Oficial - Modelos e Envio]].

## 4. Paginação e busca

- **Contatos:** 15 por página. Use `?page=N` (`GET /contacts`, `GET /contacts/search`).
- **Busca de contato:** `GET /contacts/search?q=+5584…`. Busca também por telefone, apesar de a especificação falar em e-mail. Ela devolve parecidos: **confira o telefone exato** na resposta antes de usar.
- **Conversas:** `GET /conversations` é paginado por `page`, com filtros `status`, `assignee_type`, `inbox_id` e `labels`. As contagens ficam em `meta`.
- **Rotas próprias da Interleads:** `page` e filtros por parâmetro de busca. Exemplo: `kanban_items?funnel_id=&stage_id=&page=&agent_id=`.

## 5. Erros e limites

| Código | O que costuma ser | O que a plataforma faz (D-536) |
|---|---|---|
| `401` / `403` | chave errada, sem permissão, ou usuário que não é administrador | **para o disparo** e avisa: "chave recusada" |
| `404` | id que não existe nesta conta | trata como "não encontrado" |
| `422` / outros `4xx` | dado recusado (número inválido, modelo não aprovado, parâmetro faltando). O texto vem da Interleads ou da Meta | marca o membro como erro de envio, com o texto |
| `429` | limite de pedidos | tenta de novo no próximo minuto |
| `5xx` / rede | Interleads fora | tenta de novo; **antes de reenviar, confere se a mensagem já saiu** |

- Não há número oficial de limite por minuto. Ritmo seguro: um pedido de cada vez, com tempo limite de 15 s, que é o que a plataforma usa.
- **O webhook não tem assinatura.** Proteja o endereço com um segredo no caminho (`?k=`), como a plataforma faz ([[D-535 - O segredo das respostas mora numa tabela so do servidor|D-535]]).

## 6. Atualizar a referência gerada

As notas `ILD - API - …` saem do script `gerar-api-interleads.py`, que fica nesta pasta.
1. **Baixar a especificação:** clone só a pasta de especificação do Chatwoot.
   ```
   git clone --depth 1 --filter=blob:none --sparse https://github.com/chatwoot/chatwoot
   cd chatwoot
   git sparse-checkout set --no-cone swagger/
   ```
2. **Gerar:** `python3 gerar-api-interleads.py <chatwoot>/swagger/swagger.json <pasta de saída> <commit> <AAAA-MM-DD>`.
3. **Trocar** as notas `ILD - API - …` pelas novas.
4. **Fechar:** rode `node scripts/cofre/verificar.mjs --gerar` e depois `node scripts/cofre/verificar.mjs`.

O script marca com ✅ as rotas que a plataforma usa. Se a plataforma passar a usar outra rota, acrescente-a na lista `USADAS` do script.

## Ver também

[[ILD - API - Esquemas]] · [[ILD - Recursos Proprios da Interleads]] · [[PLT - Comercial - Integracao Interleads]]
