---
titulo: "PLT — Comercial: integração Interleads (o disparo pelo WhatsApp oficial e a volta das respostas)"
tipo: nota
area: [comercial]
data: 2026-12-10
atualizado: 2026-12-10
origem: "SESSAO-77 e SESSAO-78 (código, handoffs e o teste do dono em 09/12/2026)"
tags: [plataforma, comercial, interleads, whatsapp, disparo, webhook, integracao]
---

# 💬 PLT — Comercial · Integração Interleads

> [!info] O papel
> Desde 09/12/2026 o módulo Comercial **manda o modelo do WhatsApp direto pela API da Interleads** e **recebe a resposta do cliente** por webhook ([[D-532 - O disparo sai direto pela Interleads com modelo aprovado|D-532]]). O DataCrazy ficou só como reserva no servidor, para lista **sem** modelo, que a tela não dispara mais ([[PLT - Comercial - Integracao DataCrazy]]).
> A documentação da **API da Interleads** em si (rotas, ids da conta, eventos, modelos) mora em [[000 - INTERLEADS (indice)]]. Esta nota é o **lado da plataforma**.

## Divisão de responsabilidade

| Fato | Quem é a autoridade |
|---|---|
| O texto da mensagem | o **modelo aprovado pela Meta**, escolhido na lista (`listas_disparo.modelo`) |
| A mensagem saiu | **nós**, quando a Interleads devolve a conversa e a mensagem; os 3 números ficam no membro |
| A mensagem não foi entregue | **Interleads/Meta**, pelo evento `message_updated` com `failed` |
| O cliente respondeu | **Interleads**, pelo evento `message_created` recebido na caixa 187 |
| Quem atende a conversa | **a lista** (`listas_disparo.atendimento`), aplicado quando o cliente responde ([[D-534 - A conversa e passada quando o cliente responde|D-534]]) |
| O cliente comprou | **Tiny** (o relógio `verificar-vendas-disparo`), como antes |

## 📤 Ida — como sai um disparo

1. **A tela salva a configuração na lista** ("Mensagem e atendimento"):
   - modelo, idioma, categoria e texto;
   - variáveis: primeiro nome, nome completo, texto fixo ou dados do último pedido ([[D-559 - O ultimo pedido do cliente no disparo e o mais recente em qualquer situacao|D-559]]);
   - **SESSAO-84:** "Data (a partir do dia do envio)", de D (Hoje) a D+30, gravada `{ fonte: 'data_envio', dias }` — sai "quarta-feira (16/12)", contada do dia em que cada mensagem sai, no fuso de Natal ([[D-633 - D e o dia em que cada mensagem sai para o cliente|D-633]], [[D-634 - O cliente le a data como quarta-feira 16 12|D-634]]); vale também na mensagem da véspera; a data de domingo avisa a logística, uma vez por lista e por domingo ([[D-635 - D+1 que cai no domingo avisa a logistica|D-635]], [[D-639 - Um aviso por lista e por domingo na primeira mensagem|D-639]]);
   - etiquetas do envio;
   - quem atende quando o cliente responder.

   O catálogo (modelos, atendentes, times e etiquetas) vem da função `interleads`, ação `catalogo`, numa requisição só, com 5 min de memória.
2. **Quem envia:**
   - **na fila:** o relógio de 1 em 1 minuto (`enviar-proximo-disparo`) pega o próximo membro, respeitando o intervalo da lista;
   - **no botão "Enviar":** `disparar-membro-individual`.

   Os dois reivindicam o membro antes, e nada sai duas vezes.
3. **`_shared/enviar-modelo.ts`:**
   - acha ou cria o contato pelo telefone, nas duas formas do 9º dígito;
   - garante o vínculo com a caixa 187;
   - **reaproveita conversa aberta**;
   - manda o modelo: `template_params` com `processed_params = { body: {…} }`. O formato está em [[ILD - WhatsApp Oficial - Modelos e Envio]].
4. **Deu certo:** grava `interleads_contato_id`, `interleads_conversa_id` e `interleads_mensagem_id` no membro. O membro vai para "aguardando resposta", e as etiquetas do envio entram na conversa.
5. **Falhou:** o que cada falha faz está em [[D-536 - O que cada falha do disparo faz e nunca mandar duas vezes|D-536]].
   - **Chave ou modelo:** a fila para sozinha.
   - **Número recusado:** o membro fica perdido com erro de envio.
   - **Interleads fora:** tenta de novo. Antes de reenviar, confere se a mensagem já saiu.
   - **Faltou dado de variável:** a mensagem não sai ([[D-561 - Falta o dado da variavel a mensagem nao sai|D-561]]).

## 📥 Volta — a resposta

- **Endereço:** `webhook-interleads`, com o segredo `?k=` guardado em `plt_interleads_config` ([[D-535 - O segredo das respostas mora numa tabela so do servidor|D-535]]).
- **Quem liga:** Configurações › Interleads (só admin), pela função `interleads`, ações `estado`, `ligar_respostas` e `desligar_respostas`.
- **Resposta:** `message_created` recebida na caixa 187, de um membro aguardando resposta.
  - O membro é achado pela **conversa**; o telefone é a reserva.
  - O membro vira `respondido_aguardando_resultado` ("Em Negociação"), e o prazo do resultado começa a contar.
  - A conversa passa para quem a lista escolheu e recebe as etiquetas da resposta.
  - A tela muda sozinha, pelo aviso ao vivo da lista.
- **Falha de entrega:** `message_updated` da nossa mensagem, com `failed`. O membro fica perdido, com motivo `erro_envio_mensagem`.
- **Registro bruto** em `webhook_eventos_crm`, tipos `interleads_resposta` e `interleads_falha_envio`. Só o que casou com um membro.

## 🗄️ No banco

Detalhe em [[Banco - Comercial]], blocos SESSAO-77 e SESSAO-78.
- `listas_disparo.modelo` e `listas_disparo.atendimento`, os dois `jsonb`.
- `listas_disparo_membros.interleads_contato_id`, `interleads_conversa_id` e `interleads_mensagem_id`, com índices parciais.
- `plt_interleads_config`: uma linha, só o servidor lê.
- `plt_fn_disparo_pedidos(lista, membro?)`: os dados do último pedido de cada membro, para as variáveis.
- `plt_fn_disparo_corrigir_nome`: corrigir o nome do membro na lista ([[D-560 - A regra do nome de pessoa nas listas de disparo|D-560]]).

## 🔐 Segredos e configuração

- `INTERLEADS_API_TOKEN`: segredo do Supabase. O dono cadastrou em 09/12/2026; é o token do perfil do Walace.
- Conta 48 e caixa 187 são constantes no código, com troca opcional por variável de ambiente (`INTERLEADS_URL`, `INTERLEADS_CONTA_ID`, `INTERLEADS_CAIXA_ID`).
- O custo por mensagem sai da tabela `tarifas_mensagem_whatsapp` e é editável por quem dispara.

## 🧪 Provado

Em 09/12/2026, de 02:33 a 02:35, o dono disparou `status_atualizado` para o número interno:
- a mensagem chegou;
- a conversa entrou na caixa 187 com a etiqueta;
- a resposta virou "Em Negociação" em segundos;
- a conversa foi passada para o Walace.

O F10 da Interleads foi pausado no mesmo dia. A IA da Interleads **respondeu ao cliente** mesmo com a conversa atribuída: ver [[ILD - Conta Domoby]] (etiqueta `agente-off`).

## Ver também

[[MOC - Comercial]] · [[PLT - Comercial - Maquina de Estados do Disparo]] · [[SESSAO-77 - Disparos Direto pela Interleads]] · [[SESSAO-78 - Disparos - Variaveis do Pedido e Nomes]] · [[ILD - Webhooks e Eventos]]
