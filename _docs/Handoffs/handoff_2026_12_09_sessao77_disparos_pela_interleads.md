---
titulo: Handoff — 2026-12-09 — SESSAO-77 · Disparos direto pela Interleads
tipo: handoff
data: 2026-12-09
atualizado: 2026-12-09
tags: [handoff, sessao, sessao-77, comercial, area/comercial]
---

# 📋 Handoff — 09/12/2026 — SESSAO-77 · Disparos direto pela Interleads

Demanda: [[SESSAO-77 - Disparos Direto pela Interleads]] · diário: [[SESSAO-77]]. Branch `sessao-77-disparos-pela-interleads` (da main, `c30abce`). **Nenhuma mensagem enviada, nada mudado na Interleads.** ✅ Banco, as quatro funções e o site ligados pela fila em 09/12/2026, entre ~02:08 e ~02:15 de Brasília (§6).

## 1. O que o dono pediu

08/12 23:15: *"Manda para a fila realizar tudo, só não dispara nenhuma mensagem pra ninguém."* e *"Deixa isso sendo possível configurar dentro do sistema domoby […] podendo adicionar etiquetas, selecionar o atendente responsável e tudo mais desse tipo."*

08/12 23:28: *"Cadastrei uma mensagem de utility com o nome principal de status_atualizado para utilizar de testes disparando para o meu numero 74999334788"*. O teste de envio é dele, depois da publicação: só para esse número e só com esse modelo.

## 2. O que foi feito

- **Na lista de disparo**, o cartão "Mensagem e atendimento" no lugar da anotação antiga: modelo aprovado, prévia com um cliente da lista, etiquetas e quem atende. A anotação antiga continua guardada, só não aparece.
- **Sem modelo, a tela não dispara:** "Disparar" e "Enviar" levam a escolher o modelo.
- **O envio** sai direto pela Interleads, reaproveita a conversa aberta, soma as etiquetas e nunca manda duas vezes.
- **As respostas** voltam sozinhas: o cliente vira "Em Negociação" na hora e a conversa vai para quem foi escolhido. Mensagem não entregue encerra o cliente com o motivo.
- **"Iniciar disparo"** mostra o modelo e a prévia, e o custo vem da tarifa vigente. **No histórico do cliente**, o link da conversa na Interleads. A auditoria da lista deixou de mostrar códigos.
- **Configurações › Interleads** (só administrador): o estado da chave e ligar ou desligar as respostas.

## 3. Como testar, passo a passo (depois de publicado)

1. **Cadastrar a chave.** No Supabase (Edge Functions › Secrets), crie o segredo `INTERLEADS_API_TOKEN` com o token do perfil de integração da Interleads (Perfil › Token de acesso). O Claude pode abrir esse pedido; quem digita é você.
2. **Ligar as respostas.** Configurações › Interleads tem de mostrar "Cadastrada e funcionando". Clique em **Ligar respostas** e confirme: aparece "Ligadas desde …".
3. **Montar a lista de teste**, só com o número **(74) 99933-4788** e só com o modelo de teste **"Status atualizado"** (`status_atualizado`):
   - Em Comercial › Painel de recompra, mude "Data da Compra" para **Todo o período** (o painel abre só no mês atual) e digite `74999334788` em "Pesquisar". Tem de sobrar **um** cliente, com esse telefone (em 09/12 era assim).
   - Na tabela Clientes, clique em **Listas**, marque esse cliente e clique em **Nova lista (1)**. Dê o nome "TESTE" e clique em **Salvar Lista**. A lista abre: confira que ela tem **1 membro** e que o telefone é o seu.
   - Se a busca não achar ninguém, pare e fale com o Claude: a lista só aceita quem já comprou, e não há campo para digitar um telefone. Não use outro cliente no lugar.
   - Em "Mensagem e atendimento", clique em **Escolher modelo** e escolha **Status atualizado**. Variável 1: "Primeiro nome do cliente". Variável 2: "Texto fixo", `TESTE-01`. Variável 3: "Texto fixo", `em produção`. Marque uma etiqueta no envio e, em "Quem atende", "Uma pessoa": você. Clique em **Salvar** e leia a prévia no cartão.
4. **Enviar.** Clique em **Enviar** nesse cliente e confira: o WhatsApp chega; a conversa aparece na caixa "Domoby Oficial" com a etiqueta; o cliente fica "Aguardando resposta".
5. **Responder** do celular. Em segundos ele vira "Em Negociação" sem recarregar, e a conversa vai para a pessoa escolhida.
6. **Se o passo 4 falhar com erro das variáveis:** o formato fica num lugar só — a função `montarProcessedParams`, em `supabase/functions/_shared/interleads-puro.ts`. Fale com o Claude.
7. **Só depois disso, listas de clientes.** O fluxo antigo de resposta na Interleads (F10) pode ser despublicado.

Prints: `C:\Users\wccau\.escritorio\telas\domoby\sessao-77-disparos-pela-interleads\` (01–17 vitrine com dados de mentira; 20–23 com o login de teste; `r2-01` a `r2-03` o modelo "Status atualizado" na vitrine; `r2-04` o número no Painel de recompra).

## 4. Critérios de aceite

Todos ✅ na demanda, menos o envio de verdade, que é do dono. **O que não se viu de verdade:** nenhuma rota da Interleads foi chamada. O formato do envio, o número de origem do contato e o conteúdo dos avisos seguem a investigação anexa e o funcionamento do Chatwoot; os testes usam uma Interleads falsa.

## 5. Decisões

Do dono: [[D-532 - O disparo sai direto pela Interleads com modelo aprovado|D-532]] · [[D-533 - Etiquetas e quem atende se configuram por lista na tela|D-533]]. Provisórias: [[D-534 - A conversa e passada quando o cliente responde|D-534]] · [[D-535 - O segredo das respostas mora numa tabela so do servidor|D-535]] · [[D-536 - O que cada falha do disparo faz e nunca mandar duas vezes|D-536]].

## 6. A ordem de ligar (para o publicador)

**Nunca:** clicar em "Enviar", "Disparar" ou "Ligar respostas"; chamar com corpo a `disparar-membro-individual` ou a `interleads`; pôr lista em "disparando"; criar o segredo.

1. **Condições do pedido:** review `APROVADO`; main trazida; lint, build, `npm test` e `npm run test:banco` 2× verdes (fora da faixa 00:00–00:30, [[Memoria - Testes e Validacao ao Vivo#E-407|E-407]]); antes das 06:00 de Brasília; `select count(*) from listas_disparo where status = 'disparando'` → **0** (senão, pare).
   - ✅ conferido pela fila em 09/12/2026 ~01:25–02:07 (Brasília): review APROVADO; main já em dia; lint limpo; build verde; `npm test` 1.389 verdes + 2 arquivos que estouraram o tempo com o computador a 100% (chat e PCP, nenhum tocado por esta sessão) e passaram sozinhos com mais folga; `test:banco` 2× verde (3.062 ✔ / 0 ✘); nenhuma lista em `disparando`.
   - Se a 72 ou a 73 entrarem antes: esta atualização continua depois das delas (`20261204100000`, `20261208100000`). Conflitos esperados só nas notas do cofre (as duas linhas ficam) e nas chamadas do fim de `testar-migrations.mjs` (ficam as duas).
2. **Banco — só a `20261209100000_plt_disparo_interleads.sql`.**
   - **Dados: nenhum.** Só colunas nulas, índices, duas conferências e uma tabela vazia. Nenhuma linha existente é gravada, mudada ou apagada: não precisa de autorização de dado.
   - Antes: `select status, count(*) from listas_disparo group by 1` e `select status, count(*) from listas_disparo_membros group by 1` (anote); `select to_regclass('public.plt_interleads_config')` → nulo.
   - ✅ ligado pela fila em 09/12/2026 ~02:08 (Brasília). Antes: listas rascunho 2 / em_andamento 4; membros aguardando_envio 25 / ganho 2 / perdido 126; a tabela nova não existia. Depois: as mesmas contagens; 0 listas com modelo ou atendimento; tabela nova com 0 linhas; logado lê a tabela nova = false; logado grava `modelo` e `atendimento` = true; varredura das funções de regra = 0 linhas; integração do Tiny intacta.
   - Depois: as duas contagens **iguais**; `select count(*) from listas_disparo where modelo is not null or atendimento is not null` → 0; `select count(*) from plt_interleads_config` → 0; `select has_table_privilege('authenticated','public.plt_interleads_config','select')` → **false**; `select has_column_privilege('authenticated','public.listas_disparo','modelo','update')` → **true** (se der false, a tela não salva: pare e avise); a varredura das funções de regra (§6 do [[handoff_2026_12_03_sessao69_chat_correcoes_do_teste|handoff da 69]]) → 0 linhas.
3. **Funções, depois do banco.** As quatro importam `../_shared/*.ts`: mande os três arquivos de `_shared` **junto**, mantendo as pastas (pela linha de comando da Supabase isso é automático; pelo conector, os caminhos precisam continuar `_shared/…` ao lado da pasta da função).
   - `interleads` (nova, conferência de token **ligada**): `index.ts`, `nucleo.ts`.
   - `webhook-interleads` (nova, conferência **desligada**): `index.ts`, `nucleo.ts`.
   - `enviar-proximo-disparo` e `disparar-membro-individual` (reescritas, conferência **ligada**): `index.ts`.
   - Depois: as quatro ativas. Prova de que subiram, sem enviar nada: `OPTIONS` em `interleads` e em `disparar-membro-individual` → 200; `POST` em `webhook-interleads` **sem** `?k=` → 401; a `enviar-proximo-disparo` é chamada pelo relógio a cada minuto: nos registros, 200 e nenhum erro de partida.
   - ✅ ligado pela fila em 09/12/2026 ~02:10 (Brasília): as quatro publicadas (com as três peças de `_shared`). `OPTIONS` em `interleads` e `disparar-membro-individual` → 200; `POST` em `webhook-interleads` sem `?k=` → 401; o relógio chamou a `enviar-proximo-disparo` nova às 02:09 → 200, sem erro e sem envio (nenhuma lista disparando).
   - Para voltar: as versões v15 estão no primeiro commit da branch.
4. **Site.** ✅ ligado pela fila em 09/12/2026 (~02:15 de Brasília), junto na main com este registro. A tela de entrada abre sem erro no console. Configurações › Interleads (só abrir) mostra "Falta cadastrar a chave no Supabase" enquanto o dono não a cadastrar: é o esperado.
5. **Não é do publicador:** o segredo, ligar as respostas, o F10, a IA e qualquer envio.

## 7. Para a sessão de permissões (74): o que entra no catálogo, na área Comercial

| O quê | Quem pode hoje |
|---|---|
| Tela Configurações › Interleads (`/configuracoes/interleads`) | administrador |
| Botões "Ligar respostas" e "Desligar respostas" (`interleads`: `ligar_respostas`, `desligar_respostas`, `estado`) | administrador (conferido no servidor) |
| Janela "Mensagem e atendimento": "Escolher modelo", "Alterar", "Salvar" (`interleads`: `catalogo`; grava em `listas_disparo`) | quem tem o Comercial |
| "Disparar" e "Enviar" (já existiam; agora exigem modelo) | quem tem o Comercial, pela tela |
| Link "Abrir conversa na Interleads" | quem tem o Comercial |

⚠️ `disparar-membro-individual` confere só o token do portão, não a pessoa (já era assim): a 74 deve pôr a conferência dentro dela.

## 8. Desempenho

- Requisições: a janela "Mensagem e atendimento" = 1 ao abrir (nada antes); Configurações › Interleads = 1; "Iniciar disparo" = 1 (a tarifa). Nenhum relógio buscando dado, nenhum `postgres_changes`. A lista continua abrindo com 4 leituras, agora juntas em vez de em fila (dívida 40, já registrada).
- Banco ×100 (16.000 membros, 600 listas): a busca do webhook pela conversa 0,3 ms, pelo telefone 0,3 ms, a falha de entrega 0,1 ms, todas pelo índice.
- JS inicial 239,4 → 239,5 KB (teto 250); a tela da lista 16,2 → 19,9 KB.
- Vitrine em 375, 768 e 1280, claro e grafite: zero erro no console, nada passando da largura.
- Lint e build verdes; testes 1.395 verdes; bateria do banco 2× com 3.062 ✔ / 0 ✘.

## 9. O cofre

Verificador: **✅ zero erro** (14 avisos, todos de notas antigas); camada 1 em 31,7 de 40 KB. Notas: as 5 decisões; lições [[Memoria - Tiny n8n e Integracoes 2#A-305|A-305]], [[Memoria - Testes e Validacao ao Vivo#E-407|E-407]], [[Memoria - Front Telas e React 2#E-408|E-408]]; bloco novo em [[Banco - Comercial]]; o esquema anotado; o mapa do Comercial e a ordem das sessões.

## 10. Ficou pendente

- O teste de envio do dono (§3). Até ele, o formato das variáveis é a melhor informação, não fato.
- A IA da Interleads pode responder a quem veio de disparo: nada mudou nela. Se não deve, é ajuste lá.
- Modelos com imagem, localização, carrossel ou botão que muda por cliente aparecem apagados, com o motivo.

### Aguardando decisão do dono

As três provisórias; a que mais muda o dia a dia é para cliente sem nome: hoje não manda; a alternativa é usar uma palavra no lugar do nome.

### Próximo passo sugerido

Publicar, o dono cadastrar a chave e fazer o teste do §3 com o número interno.
