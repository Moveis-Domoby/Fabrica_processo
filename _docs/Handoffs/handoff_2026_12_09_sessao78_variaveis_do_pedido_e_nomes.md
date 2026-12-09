---
titulo: Handoff — 2026-12-09 — SESSAO-78 · Variáveis do pedido e nomes nas listas de disparo
tipo: handoff
data: 2026-12-09
atualizado: 2026-12-09
tags: [handoff, sessao, sessao-78, comercial, area/comercial]
---

# 📋 Handoff — 09/12/2026 — SESSAO-78 · Variáveis do pedido e nomes nas listas de disparo

Demanda: [[SESSAO-78 - Disparos - Variaveis do Pedido e Nomes]] · diário: [[SESSAO-78]]. Branch `sessao-78-variaveis-do-pedido-e-nomes` (da main, `452e792`; na revisão r1 a main foi trazida para a branch em `01a4d47`, com a capa dos cards — junta sem conflito). **Nenhuma mensagem enviada, nada mudado na Interleads, nada aplicado no banco de produção, nada publicado.**

## 1. O que o dono pediu

09/12 02:41: *"Coloca por enquanto as variáveis puxando dos pedidos do cliente, os envios automáticos vou colocar depois"* e *"…os que não possuem nome, deve aparecer um aviso no topo da lista […] com um botao para clicar e navegar até eles na lista seja para editar o nome dele ou para remover"*. Custo por mensagem: *"Deixa isso para quem disparar"* — não mexido.

## 2. O que foi feito

- **Variáveis do pedido:** além de primeiro nome, nome completo e texto fixo, a variável aceita número, situação, data, previsão de entrega, valor (`R$ 600,00`) e produtos ("Mesa, Cadeira e mais 2") do **último pedido** do cliente, achado pelo telefone (com e sem o 9). O valor é lido **na hora do envio**.
- **Falta o dado, não sai:** sem pedido, sem previsão etc. → o cliente fica "erro no envio", sem custo, e o histórico diz o que faltou ("Sem previsão de entrega no último pedido").
- **A prévia** (cartão, janela e "Iniciar disparo") usa o primeiro cliente que tem todos os dados.
- **O aviso no topo da lista:** "N clientes desta lista estão sem nome ou com um nome que não parece de pessoa" e "N clientes sem os dados do pedido que o modelo usa", com **Ver clientes** (a tabela mostra só eles, com o motivo em cada linha, e **Mostrar todos**). Na linha: lápis para corrigir o nome (grava só na lista, com registro no histórico) e **Remover** (com a confirmação de sempre). Tudo travado enquanto dispara.
- **"Iniciar disparo"** mostra "N clientes não vão receber…" com **Ver clientes**; o disparo continua permitido.
- **"Andamento na fábrica" ficou de fora:** não existe uma leitura pronta disso por pedido (o cálculo vive dentro da tela de Pedidos). Próximo passo registrado.

## 3. Como testar, passo a passo (depois de publicado)

1. **Montar a lista.** Comercial › Painel de recompra → "Data da Compra": **Todo o período** → pesquise `74999334788` → **Listas** → marque o cliente → **Nova lista (1)** → nome "TESTE" → **Salvar Lista**. (Ou use a lista "Teste interleads" que já existe.)
2. Em "Mensagem e atendimento", **Escolher modelo** (ou **Alterar**) → **Status atualizado**. Variável 1: **Primeiro nome do cliente**. Variável 2: **Número do último pedido**. Variável 3: **Situação do último pedido**. A prévia na janela deve dizer *"…o seu pedido 12835 foi atualizado para o status: Entregue…"*. **Salvar**.
3. **Conferir a prévia** no cartão da lista: a mesma frase.
4. **Enviar** nesse cliente e conferir que o WhatsApp chegou igual à prévia.
5. **O aviso.** Numa lista de teste com mais gente (que ainda não recebeu), um cliente com nome estranho ("123", "Consumidor Final") faz aparecer a faixa laranja no topo. **Ver clientes** filtra; o lápis ao lado do nome abre o campo → escreva o nome → **Salvar**: o aviso some e o histórico do cliente mostra "Nome corrigido". **Remover** pergunta antes e tira o cliente da lista.
6. Clicar em **Disparar** (sem confirmar) mostra quantos não vão receber e o atalho **Ver clientes**.

Prints (vitrine com dados de mentira): `C:\Users\wccau\.escritorio\telas\domoby\sessao-78-variaveis-do-pedido-e-nomes\` — 01 o aviso (1280), 02 Ver clientes, 03–04 corrigir o nome, 05 remover, 06 o "Iniciar disparo", 07 as opções da variável, 08 celular escuro, 09 tablet claro, 10 disparando (travado).

## 4. Critérios de aceite

- ✅ Seis opções novas, formatos e limpeza das regras da Meta — testes (`variaveisDoPedido.test.ts`, 45 casos).
- ✅ Último pedido em qualquer situação, desempate pelo número, 9º dígito nas duas direções e com 55 — bateria do banco.
- ✅ Mesma regra na prévia e no envio (a busca numa porta do banco, o formato num arquivo só) e valor lido na hora — testes do servidor.
- ✅ Falta o dado → não sai, erro no envio, motivo em língua de gente — testes do servidor.
- ✅ Aviso, Ver clientes / Mostrar todos, corrigir nome com histórico, remover com confirmação, travas — testes da tela e vitrine (375/768/1280, claro e escuro, 0 erro no console, nada passando da largura).
- ✅ Resumo do "Iniciar disparo" — vitrine, sem confirmar.
- ✅ Ensaio ×100: 500 membros contra 600.000 vendas em 24,5 ms, pelo índice.
- ⏳ "Andamento na fábrica": sem leitura pronta — próximo passo.
- ⏳ Envio de verdade — do dono (§3).
- ⚠️ Não validado com o login de teste no site real: a porta nova ainda não existe no banco de produção, então a tela real não teria o que ler. Tudo foi visto na vitrine.

## 5. Decisões

Provisórias: [[D-559 - O ultimo pedido do cliente no disparo e o mais recente em qualquer situacao|D-559]] (último pedido em qualquer situação, cancelado inclusive — a alternativa é ignorar cancelados) · [[D-560 - A regra do nome de pessoa nas listas de disparo|D-560]] (a regra do nome e os exemplos; barra o envio só quando o modelo usa o nome). Do pedido do dono: [[D-561 - Falta o dado da variavel a mensagem nao sai|D-561]] (falta o dado = não sai).

## 6. A ordem de ligar (para o publicador)

**Nunca:** clicar em "Enviar", "Disparar"/"Confirmar disparo" ou "Ligar respostas"; chamar com corpo a `disparar-membro-individual`; pôr lista em "disparando"; mexer na Interleads; mexer no custo.

1. **Condições:** review `APROVADO`; main trazida; lint, build, `npm test` e `npm run test:banco` 2× verdes (fora de 00:00–00:30). `select count(*) from listas_disparo where status = 'disparando'` → **0** (senão: `status: parado`, "esperando o disparo terminar").
2. **Banco — só `20261210100000_plt_disparo_pedido_e_nomes.sql`** (`--so`). ✅ ligado pela fila em 09/12/2026 ~04:43 (Brasília): antes = depois (listas 4 rascunho/5 em andamento; membros 27/1/2/126; 6.004 pedidos); as duas funções e o valor novo existem; `authenticated` pode, `anon` não; varredura 0 linhas; prova do 12835 Entregue 22/07 R$ 600,00 prev. 25/07 bateu; maior lista (46 membros) em 8–12 ms (a 1ª chamada, fria, 129 ms).
   - **Dados: nenhum.** Um valor novo num tipo de evento e duas funções. Nenhuma linha existente é gravada, mudada ou apagada (a bateria confere a impressão das listas, membros e pedidos antes = depois). Não precisa de autorização de dado.
   - Antes (anote): `select status, count(*) from listas_disparo group by 1`; `select status, count(*) from listas_disparo_membros group by 1`; `select count(*) from pedidos`; `select to_regprocedure('public.plt_fn_disparo_pedidos(uuid,uuid)')` → nulo; `select 'nome_corrigido' = any(enum_range(null::tipo_evento_disparo)::text[])` → false.
   - Depois: as três contagens **iguais**; as duas funções existem (`to_regprocedure` de `plt_fn_disparo_pedidos(uuid,uuid)` e `plt_fn_disparo_corrigir_nome(uuid,text)` não nulos); o valor novo → true; `has_function_privilege('authenticated','public.plt_fn_disparo_pedidos(uuid,uuid)','execute')` e o mesmo para `plt_fn_disparo_corrigir_nome(uuid,text)` → **true**; `has_function_privilege('anon', …)` → false; a varredura das funções de regra (§6 do [[handoff_2026_12_03_sessao69_chat_correcoes_do_teste|handoff da 69]]) → 0 linhas.
   - Prova só de leitura, como máquina: `select membro_id, numero, situacao, data_pedido, data_prevista, total_pedido from plt_fn_disparo_pedidos((select lista_id from listas_disparo_membros where regexp_replace(telefone, '\D', '', 'g') in ('74999334788', '7499334788', '5574999334788') limit 1)) where numero is not null limit 5` — com a lista de teste do dono, espera-se o **12835**, Entregue, 22/07/2026, 600,00, previsão 25/07/2026. Medir: `explain analyze` dessa chamada para a maior lista (`select lista_id from listas_disparo_membros group by 1 order by count(*) desc limit 1`) ≤ 50 ms.
3. ✅ ligadas pela fila em 09/12/2026 ~04:44 (Brasília): as duas publicadas; `OPTIONS` → 200; o relógio da `enviar-proximo-disparo` seguiu 200 sem envio. **Funções, depois do banco:** `enviar-proximo-disparo` e `disparar-membro-individual` (conferência de token **ligada**, como hoje), mandando junto as três peças de `_shared` (`interleads-puro.ts`, `interleads.ts`, `enviar-modelo.ts`) nos mesmos caminhos. `interleads` e `webhook-interleads` **não precisam** subir (nada do que fazem mudou).
   - Depois: as duas ativas; `OPTIONS` em `disparar-membro-individual` → 200; nos registros, a próxima chamada do relógio da `enviar-proximo-disparo` → 200, sem erro de partida e sem envio (nenhuma lista disparando).
   - Para voltar: as versões de hoje estão na main (`01a4d47`; as funções são as mesmas desde a 77).
4. ✅ enviado pela fila em 09/12/2026 (Brasília), logo depois das funções. A 1ª montagem (~04:46) foi recusada pela Vercel (repositório privado de organização no plano gratuito); o dono deixou o repositório público de novo e a fila reenviou. **Site** (main), depois das funções. Abrir uma lista do Comercial (só olhar): sem erro no console; numa lista com modelo que usa o pedido, a prévia mostra o número do pedido.
5. **Não é do publicador:** o teste de envio (§3), a Interleads, o custo, os envios automáticos.

## 7. Desempenho

- A lista abre com as mesmas 4 leituras juntas (dívida 40, já registrada) **+ 1** só quando o modelo salvo usa o pedido (a leitura da prévia, que também alimenta o aviso); a janela reaproveita essa mesma leitura. Corrigir o nome = 1 gravação. Nenhum relógio buscando dado, nenhum `postgres_changes`.
- A conta do nome roda no navegador sobre os membros já carregados.
- Porta nova ×100: 24,5 ms e 45,2 ms no plano nas duas rodadas (35 e 41 ms a chamada inteira; a 2ª com o computador carregado pelo `npm test` logo antes — perto do teto de 50: o publicador mede no banco real, §6), pelo índice `plt_comercial_vendas_disparo_idx`, sem varredura das vendas. Corrigir o nome: pela chave do membro.
- JS inicial 239,6 KB (teto 250); a tela da lista 19,9 → 22,0 KB comprimida (junto com a main de `01a4d47`).
- Depois da junção com a main (a capa dos cards e a atualização `20261208100000` juntas): lint limpo; build verde; `npm test` 179 arquivos / 1.479 verdes; bateria do banco 2× seguidas (03:53 e 03:59), **3.130 ✔ / 0 ✘** cada; o ensaio ×100 em 18,8 e 32,4 ms no plano (29 e 30 ms a chamada). Antes da junção: 1.451 testes e 3.086 ✔, 24,5 e 45,2 ms.

## 8. Para a sessão de permissões (74): o que entra no catálogo, na área Comercial

| O quê | Quem pode hoje |
|---|---|
| Aviso "clientes sem nome…" e "Ver clientes" / "Mostrar todos" na lista de disparo | quem tem o Comercial |
| Lápis "Corrigir o nome" na linha do cliente (porta `plt_fn_disparo_corrigir_nome`) | quem tem o Comercial (regra das tabelas do disparo) |
| "Remover" na linha do cliente com problema (o remover de sempre) | quem tem o Comercial |
| Leitura do último pedido dos clientes da lista (porta `plt_fn_disparo_pedidos`) | quem tem o Comercial; a máquina do envio |

## 9. O cofre

Verificador (`--gerar` e depois sem nada): **✅ zero erro** (14 avisos, todos de notas antigas, os mesmos da 77). Notas: a demanda, as 3 decisões, o diário, [[Memoria - Git Shell e Windows 2#E-413|E-413]], [[Memoria - Tiny n8n e Integracoes 2#A-312|A-312]], o bloco novo em [[Banco - Comercial]], o esquema anotado, os mapas do Comercial e das sessões e a ordem das sessões.

## 10. Ficou pendente

- "Andamento na fábrica" como variável: separar o cálculo do estado do pedido (hoje dentro da lista de Pedidos) numa função e oferecer a opção.
- As provisórias D-559 e D-560 com o dono.
- O teste de envio do dono (§3).
