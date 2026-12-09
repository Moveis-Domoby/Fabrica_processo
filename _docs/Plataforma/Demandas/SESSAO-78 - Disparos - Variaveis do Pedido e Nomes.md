---
titulo: "SESSAO-78 — Disparos: variáveis com os dados do pedido e aviso de cliente sem nome"
tipo: demanda
status: entregue no ramo
data: 2026-12-09
atualizado: 2026-12-09
tags: [plataforma, demanda, comercial, area/comercial]
---

# 🎯 SESSAO-78 — Disparos: variáveis com os dados do pedido do cliente e aviso de cliente sem nome

> Gravada pela fila do Escritório em 09/12/2026. Nasce da main (`452e792`, com a [[SESSAO-77 - Disparos Direto pela Interleads|SESSAO-77]] no ar). Branch: `sessao-78-variaveis-do-pedido-e-nomes`. Atualização do banco: `20261210100000` (depois da última das permissões, `20261209190000`). Estende a 77; não a refaz. ↪️ Revisão r1: a main (`01a4d47`, com a capa dos cards) foi trazida para a branch; no esquema esta atualização é o item 33.

## Leitura da sessão

[[MOC - Comercial]] · [[handoff_2026_12_09_sessao77_disparos_pela_interleads]] · [[SESSAO-77]] · [[D-532 - O disparo sai direto pela Interleads com modelo aprovado|D-532]]…[[D-536 - O que cada falha do disparo faz e nunca mandar duas vezes|D-536]] · [[Banco - Comercial]] · [[Banco - Integracao Tiny - Pedidos Clientes e Produtos]]

## O pedido (o dono, 09/12/2026 02:41)

- "Coloca por enquanto as variáveis puxando dos pedidos do cliente, os envios automáticos vou colocar depois"
- "Todos os clientes possuem nome dentro do sistema domoby, os que não possuem nome, deve aparecer um aviso no topo da lista dizendo que os clientes estão sem nome ou nao possuem nome de gente com um botao para clicar e navegar até eles na lista seja para editar o nome dele ou para remover"
- Custo por mensagem: "Deixa isso para quem disparar" — não mexer.

## Escopo

- **A · Variáveis do último pedido:** número, situação, data, previsão de entrega, valor e produtos (até 2 nomes + "e mais N"). O membro não tem `cliente_id`: o vínculo é pelo telefone (com e sem o 9º dígito). Último pedido = o mais recente pela data da compra, em qualquer situação, desempate pelo número. Uma fonte só para a prévia e o envio; o valor é lido na hora do envio; limpeza das regras da Meta. Falta o dado → não sai, erro no envio com o motivo em língua de gente. Prévia com o primeiro membro que tem todos os dados, numa requisição só. "Andamento na fábrica" só se houver leitura pronta.
- **B · Aviso de clientes sem nome:** no topo da lista não encerrada — sem nome, nome que não parece de pessoa, sem os dados do pedido que o modelo usa; "Ver clientes" filtra, "Mostrar todos" volta; editar o nome (do membro da lista, nunca do cadastro) e remover na linha; travado no disparo. No "Iniciar disparo": "N clientes não vão receber…" com "Ver clientes", disparo continua permitido.
- **Fora:** o custo por mensagem, os envios automáticos, a Interleads, qualquer envio de verdade.

## Critérios de aceite

- [x] As seis opções novas na variável, com o formato pedido e a limpeza das regras da Meta (testes).
- [x] Último pedido em qualquer situação, desempate pelo número, as duas formas do 9º dígito (bateria do banco e testes).
- [x] A prévia e o envio usam a mesma busca (a porta do banco) e o mesmo formato (o módulo puro); o envio lê na hora.
- [x] Falta o dado → não sai, erro no envio, o histórico diz o que faltou (testes do servidor).
- [x] O aviso com as duas linhas, "Ver clientes", "Mostrar todos", editar nome com histórico, remover com a confirmação da casa, travas no disparo (testes e vitrine).
- [x] O resumo do "Iniciar disparo" com quem não vai receber e o atalho (vitrine, sem confirmar).
- [x] EXPLAIN ×100: o último pedido de 500 membros com 600.000 vendas em 24,5 ms, pelo índice.
- [ ] "Andamento na fábrica": não há leitura pronta por pedido (o cálculo vive dentro da lista de Pedidos) — ficou como próximo passo.
- [ ] Envio de verdade com o modelo do dono: é do dono, depois da publicação.

Resultado: [[handoff_2026_12_09_sessao78_variaveis_do_pedido_e_nomes|handoff]] · [[SESSAO-78|diário]].
