---
id: D-642
aliases: [D-642]
titulo: "\"Fechar o dia inteiro\" é o fechamento sem caminhão (a tabela que já existe)"
tipo: decisao
data: 2026-12-17
status: provisoria
revisa: []
revisada_por: []
complementa: [D-624, D-640]
area: [logistica-rotas]
tags: [decisao, area/logistica-rotas, provisoria]
---
# D-642 · ⏳ PROVISÓRIA — "Fechar o dia inteiro" é o fechamento sem caminhão (17/12/2026, SESSAO-82d)

⏳ Escolha da [[SESSAO-82d - Painel do Vendedor - Limite pela Media]] (o pedido mandou reaproveitar a tabela dos fechamentos "se der" e dizer a escolha aqui).

- **Reaproveitada** a tabela dos fechamentos da [[D-624 - A capacidade dos caminhoes e o dia ou a saida fechada|D-624]] ([[D-047 - Regra permanente nenhuma tabela nova se uma existente pode|D-47]]): ela já aceitava o fechamento **sem caminhão e sem saída** (= o dia de todos). Nenhuma coluna nova, nenhuma porta nova: fechar e reabrir são as portas de sempre, com o motivo e a trilha.
- **No modo média só o dia inteiro conta:** o fechamento de um caminhão ou de uma saída não fecha o dia (a média é do dia, de todos os caminhões). Na tela, em modo média, a seção vira "Fechar o dia inteiro" (só o dia e o motivo) — pense em 25/12 e 01/01.
- O dia fechado aparece "Sem saída" para o vendedor, com o motivo; não se simula nem se pede vaga nele; a logística não aprova nele.
