---
titulo: "Interleads — índice (atendimento, WhatsApp oficial e a API)"
tipo: indice
data: 2026-12-10
atualizado: 2026-12-10
origem: "pedido do dono em 10/12/2026: toda a documentação da API da Interleads dentro do cofre, para nenhum agente ter de pesquisar do zero"
tags: [interleads, api, chatwoot, whatsapp, atendimento, comercial, indice]
---

# 💬 Interleads — índice

> [!abstract] O que é
> A **Interleads** é onde a Domoby atende os clientes: WhatsApp oficial (caixa "Domoby Oficial"), Instagram e Facebook, com kanban de vendas, fluxos automáticos e a IA de atendimento. O DataCrazy está saindo. É também por ela que o módulo Comercial da plataforma **dispara mensagens** e **recebe as respostas** desde 09/12/2026 ([[SESSAO-77 - Disparos Direto pela Interleads]]).
>
> Por baixo, a Interleads é um **Chatwoot** modificado. `GET https://appchat01.interleads.chat/api` responde `{"version":"5.6.0"}`, que é a numeração da própria Interleads; o Chatwoot público estava na 4.20.3 em 10/12/2026. A Interleads **não publica documentação própria de API**: em 10/12/2026 a busca não achou nada. Por isso esta pasta junta três fontes:
> 1. a **especificação oficial do Chatwoot**: 166 rotas, geradas por script nas notas `ILD - API - …`;
> 2. as **rotas que a Interleads acrescentou**, lidas do código público do próprio app: [[ILD - Recursos Proprios da Interleads]];
> 3. o que **já foi provado na nossa conta**: ids, formatos que funcionaram e um aviso de resposta real.

## 🧭 Por onde começar

| Preciso… | Leia |
|---|---|
| chamar a API (endereço, chave, paginação, erros) | [[ILD - Como Chamar a API]] |
| saber os números da nossa conta (caixas, agentes, times, funil, etiquetas, fluxos, webhooks) | [[ILD - Conta Domoby]] |
| mandar modelo do WhatsApp, entender janela de 24h, custo e 9º dígito | [[ILD - WhatsApp Oficial - Modelos e Envio]] |
| receber eventos (respostas, falha de entrega) | [[ILD - Webhooks e Eventos]] |
| mexer em kanban, funis, Flow Builder, modelos Meta, mensagens agendadas e afins | [[ILD - Recursos Proprios da Interleads]] |
| entender como a **plataforma** usa a Interleads (ida, volta, tabelas, funções) | [[PLT - Comercial - Integracao Interleads]] |

## 📘 A referência completa da API (gerada)

Cada nota tem um **sumário em tabela** no topo. Leia o sumário e vá direto à rota. **Não leia as notas inteiras.**

| Nota | O que cobre | Rotas |
|---|---|---|
| [[ILD - API - Contatos]] | contatos, etiquetas do contato, atributos personalizados, filtros salvos | 31 |
| [[ILD - API - Conversas e Mensagens]] | conversas, atribuição, etiquetas da conversa, mensagens (com envio de modelo) | 27 |
| [[ILD - API - Conta, Caixas, Agentes e Times]] | conta, perfil, agentes, times, caixas, etiquetas, respostas prontas, robôs | 45 |
| [[ILD - API - Automacoes, Webhooks, Integracoes e Campanhas]] | webhooks, automações nativas, integrações, campanhas, auditoria, central de ajuda | 25 |
| [[ILD - API - Relatorios]] | relatórios v1 e v2 | 13 |
| [[ILD - API - Plataforma e Cliente Publico]] | API de super admin e API pública (não usamos) | 31 |
| [[ILD - API - Esquemas]] | os 133 objetos (contato, conversa, mensagem…). **Procure pelo nome**, não leia inteira | — |

✅ nas notas marca as rotas que a plataforma já usa e que foram provadas na conta 48.

## ⛔ Regras para qualquer agente

1. **Nenhuma mensagem sai para cliente sem o OK do dono, com todas as letras.** Teste só no número interno (74) 99933-4788, e só quando o dono autorizar. O `status_atualizado` é o modelo que o dono usa para testar o disparo, não uma regra: o teste de cada função usa o modelo dela (a mensagem da véspera, por exemplo, usa o modelo da véspera). *(Ajustada pelo dono em 11/12/2026.)*
2. **A chave da API é segredo.** Ela mora só no Supabase, como `INTERLEADS_API_TOKEN`, e quem cadastra é o dono. Nunca vai para código, cofre, reporte, print ou log. Hoje ela é o token de perfil do Wallace: tudo o que o sistema envia aparece como enviado por ele.
3. **Na conta 48, só o que é nosso.** Nunca mexa nos webhooks dos outros (n8n, `domoby.interleads.chat`, IA), nos fluxos, na IA nem nos atributos sem pedido do dono. O webhook da plataforma é um só e se liga ou desliga pela tela de Configurações › Interleads.
4. **Rota fora da especificação do Chatwoot** ([[ILD - Recursos Proprios da Interleads]]) foi lida do código do app e **não foi testada com token**. Antes de depender dela em produção, teste uma leitura (`GET`).
5. **A Interleads muda sem aviso:** ela é um produto de terceiros com versão própria. Se uma rota responder diferente do que está aqui, o formato real vale mais. Anote a diferença na nota e a data.

## 🔗 Onde mais ler

- **Código da plataforma:** `supabase/functions/_shared/interleads.ts` (o cliente da API), `_shared/interleads-puro.ts` (as regras puras e o formato do modelo), `_shared/enviar-modelo.ts`, `interleads/`, `webhook-interleads/`.
- **Decisões:**
  - [[D-532 - O disparo sai direto pela Interleads com modelo aprovado|D-532]] · [[D-533 - Etiquetas e quem atende se configuram por lista na tela|D-533]] · [[D-534 - A conversa e passada quando o cliente responde|D-534]];
  - [[D-535 - O segredo das respostas mora numa tabela so do servidor|D-535]] · [[D-536 - O que cada falha do disparo faz e nunca mandar duas vezes|D-536]];
  - [[D-559 - O ultimo pedido do cliente no disparo e o mais recente em qualquer situacao|D-559]] · [[D-560 - A regra do nome de pessoa nas listas de disparo|D-560]] · [[D-561 - Falta o dado da variavel a mensagem nao sai|D-561]].
- **Sessões:** [[SESSAO-77 - Disparos Direto pela Interleads]] · [[SESSAO-78 - Disparos - Variaveis do Pedido e Nomes]].
- **Mapa da área:** [[MOC - Comercial]].
- **O antigo (reserva):** [[PLT - Comercial - Integracao DataCrazy]].
- **Como o time atende (memória de negócio):** [[000 - ATENDIMENTO (indice)]].

## Como manter esta pasta

- As notas `ILD - API - …` são **geradas**. Para atualizar, rode de novo o gerador sobre a especificação nova do Chatwoot: `swagger/swagger.json` do repositório `chatwoot/chatwoot`. O script está descrito em [[ILD - Como Chamar a API]] §6. Não edite essas notas à mão; anote a correção nas notas escritas à mão.
- As notas escritas à mão são as outras: este índice, Como Chamar, Conta Domoby, WhatsApp, Webhooks, Recursos Próprios e a nota da plataforma. **Data em toda informação que muda** (ids, listas, status).
