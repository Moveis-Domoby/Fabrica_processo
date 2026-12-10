---
titulo: "Interleads — WhatsApp oficial: modelos da Meta, envio pela API, janela de 24h, custo e o 9º dígito"
tipo: referencia
data: 2026-12-10
atualizado: 2026-12-10
origem: "SESSAO-77 (envio provado em 09/12/2026 às 02:33 com o modelo status_atualizado), especificação do Chatwoot (template_params) e telas da Interleads"
tags: [interleads, whatsapp, meta, modelos, template, disparo, referencia]
---

# 📲 ILD - WhatsApp Oficial - Modelos e Envio

> Parte de [[000 - INTERLEADS (indice)]]. A caixa é a **187 "Domoby Oficial"** (API oficial da Meta). As rotas completas estão em [[ILD - API - Conversas e Mensagens]] e [[ILD - API - Contatos]].

## 1. A regra da janela de 24h

- **Fora das 24h depois da última mensagem do cliente, só sai modelo aprovado pela Meta.** Texto livre falha. Todo disparo da plataforma é modelo.
- Dentro da janela, qualquer mensagem sai.
- A conversa informa quando a janela fecha: `messaging_window_ends_at` (segundos Unix), `messaging_window_hours: 24` e `can_reply`. Esses campos vêm no aviso de mensagem ([[ILD - Webhooks e Eventos]]) e na conversa.

## 2. Ler os modelos

- **`GET /api/v1/accounts/48/inboxes/187`**, campo `message_templates`. Cada modelo tem `name`, `status`, `category`, `language` e `components` (`HEADER`, `BODY`, `FOOTER`, `BUTTONS`, `CAROUSEL`).
- **Use só os com `status = APPROVED`.**
- **As variáveis ficam no `text` do componente `BODY`**, de dois jeitos:
  - **com nome:** `{{nome}}`;
  - **numeradas:** `{{1}}`, `{{2}}`.
- **Sem os modelos novos?** Modelo criado na Meta só aparece depois de "Sincronizar modelos": botão na tela Modelos Meta, ou `POST /inboxes/187/sync_templates`.
- **Rota própria da Interleads**, com filtro: `GET /message_templates?inbox_id=187&status=approved`. Ela também tem `GET /message_templates/analytics?inbox_id=&days=` (entregues e lidas). Veja [[ILD - Recursos Proprios da Interleads]].
- **O que a plataforma aceita hoje** (`_shared/interleads-puro.ts`):
  - corpo de texto, com rodapé e botões fixos;
  - **não aceita:** cabeçalho com mídia ou localização, botão com variável e carrossel. Esses aparecem apagados na tela, com o motivo.

## 3. Mandar um modelo (o formato que funcionou)

**Conversa nova:** `POST /api/v1/accounts/48/conversations`
```json
{
  "inbox_id": 187,
  "contact_id": 12345,
  "source_id": "5584999998888",
  "status": "open",
  "message": {
    "content": "Olá, Ana. Passando para informar que o seu pedido 12835 foi atualizado para o status: Entregue. Caso tenha alguma dúvida, é só responder esta mensagem.",
    "template_params": {
      "name": "status_atualizado",
      "category": "UTILITY",
      "language": "pt_BR",
      "processed_params": { "body": { "1": "Ana", "2": "12835", "3": "Entregue" } }
    }
  }
}
```

**Conversa que já está aberta com o contato:** `POST /conversations/{id}/messages`, com `{ "content": …, "message_type": "outgoing", "template_params": { …igual… } }`.

**Provado em 09/12/2026, 02:33:** o modelo chegou no WhatsApp e a Interleads mostrou a conversa com o custo.

- **`processed_params = { "body": { "<variável>": "<valor>" } }`.** Vale para variável com nome (`{"body":{"nome":"Ana"}}`) e numerada (`{"body":{"1":"Ana"}}`). Na plataforma esse formato fica num lugar só: `montarProcessedParams` em `_shared/interleads-puro.ts`.
- **`content`** é o texto já montado, e é o que aparece no histórico da conversa. A especificação permite mandar o modelo cru com `template_params.content_mode = "raw_template"`. Isso não foi testado aqui.
- **`language` e `category`** vêm do próprio modelo lido na etapa 2. Não fixe no código.
- **Texto das variáveis, regra da Meta:** sem quebra de linha, sem tabulação e sem mais de 4 espaços seguidos. A plataforma limpa isso antes ([[SESSAO-78 - Disparos - Variaveis do Pedido e Nomes]]).
- **Falta um dado da variável:** a plataforma **não envia** e marca o erro ([[D-561 - Falta o dado da variavel a mensagem nao sai|D-561]]).

## 4. Achar ou criar o contato antes

1. **Buscar:** `GET /contacts/search?q=+5584999998888`, e também **sem o 9º dígito** (`+558499998888`). Aceite só o que bate no telefone exato.
2. **Não achou:** `POST /contacts` com `{ "name", "phone_number": "+55…", "inbox_id": 187 }`. O contato já nasce ligado à caixa.
3. **Achou, mas sem vínculo com a 187:** `POST /contacts/{id}/contact_inboxes` com `{ "inbox_id": 187, "source_id": "5584999998888" }`. O `source_id` é o número só com dígitos, com 55.
4. **Conversa aberta ou pendente na 187?** Use-a: `GET /contacts/{id}/conversations`. **Nunca duplique conversa.**

## 5. O 9º dígito

- No teste de 09/12/2026, a resposta do número de teste chegou do WhatsApp **sem o 9** (`+557499334788`), mas o contato estava salvo **com o 9** (`+5574999334788`).
- A Interleads mostrou um aviso dentro da conversa ("revise manualmente o telefone do contato"). **Nada quebrou:** a resposta caiu na mesma conversa, e a plataforma achou o cliente pelo número da conversa.
- **Regra:** compare telefone sempre nas duas formas, com e sem o 9. A plataforma faz isso no `interleads-puro.ts`.

## 6. Custo

- **Na conversa:** a Interleads mostra o custo de cada modelo. O de Utilidade saiu a **~US$ 0,0068** em 09/12/2026.
- **Pela API:**
  - por conversa: `GET /conversations/{id}/whatsapp_costs`;
  - por período: `GET /whatsapp_cost_report?since=&until=&inbox_id=`, que traz `free_count`, `paid_count` e outros (rotas próprias: [[ILD - Recursos Proprios da Interleads]]).
- **Na plataforma:** a lista de disparo usa a tabela `tarifas_mensagem_whatsapp` (Utilidade R$ 0,04, Marketing R$ 0,35, desde 24/07/2026). O campo é editável por quem dispara (decisão do dono, 09/12/2026).
- **Qualidade do número:** cada Marketing é cobrado, e disparo em massa com muitos bloqueios derruba a qualidade do número. Respeite o intervalo entre envios da lista. A Meta pode reclassificar um modelo de Utilidade usado como propaganda.

## 7. O que a Interleads faz sozinha depois do envio

- **IA de atendimento:** no teste de 09/12, a IA (agente 139) **respondeu ao cliente** mesmo com a conversa já atribuída a uma pessoa, e inventou um detalhe do pedido a partir do texto do modelo. Ver a etiqueta `agente-off` em [[ILD - Conta Domoby]].
- **Fluxos publicados:**
  - "Atendimento iniciado (funil 66)": mexe no kanban quando a equipe responde;
  - "Pós-venda PEC: executor (caixa 187)".
- **Status de entrega:** chega por `message_updated` (`status` `sent`, `delivered`, `read` ou `failed`). Veja [[ILD - Webhooks e Eventos]].

## Ver também

[[ILD - Conta Domoby]] · [[ILD - Como Chamar a API]] · [[PLT - Comercial - Integracao Interleads]] · [[D-532 - O disparo sai direto pela Interleads com modelo aprovado|D-532]]
