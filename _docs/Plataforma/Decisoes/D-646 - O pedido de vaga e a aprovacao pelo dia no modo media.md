---
id: D-646
aliases: [D-646]
titulo: "O pedido de vaga e a aprovação pelo dia no modo média"
tipo: decisao
data: 2026-12-17
status: provisoria
revisa: []
revisada_por: []
complementa: [D-629, D-630, D-631, D-645]
area: [comercial, logistica-rotas]
tags: [decisao, area/comercial, area/logistica-rotas, provisoria]
---
# D-646 · ⏳ PROVISÓRIA — O pedido de vaga e a aprovação pelo dia no modo média (17/12/2026, SESSAO-82d)

⏳ Escolhas da [[SESSAO-82d - Painel do Vendedor - Limite pela Media]] para fazer o pedido de vaga ([[D-629 - O pedido de vaga e a reserva com prazo duas tabelas a validade geral e a vencida na leitura|D-629]]) funcionar no modo média ([[D-645 - O limite do dia pela media de moveis que sai sem configurar caminhao|D-645]]). O que o pedido mandou está marcado; o resto espera o dono.

- **O pedido de vaga pede só o dia** (pedido): o caminhão e a saída do pedido de vaga deixam de ser obrigatórios — os dois juntos, ou nenhum. A carga gravada é a **soma das quantidades** (móveis), com a unidade "móveis".
- **A simulação responde pelo dia** (pedido): "Cabe no dia" ou "Passa da média do dia em N móveis". Escolha: quando o dia já tem rota programada, mostra a **melhor rota existente** (o menor acréscimo em linha reta) com a posição, "entre o bairro A e o B" e o botão dos km pelas ruas; sem rota, só o cabe ou não cabe. "Melhores datas" = os **5 próximos dias com folga**; a "melhor" é o mais cedo.
- **A logística aprova só o dia ou já com caminhão e saída** (pedido). Escolha: no modo média o caminhão e a saída **vêm só do que a logística escolhe na hora** (em branco = só o dia); o caminhão pode ser qualquer um que não esteja arquivado (no modo média nenhum está liberado aos vendedores).
- **A trava é do dia** (pedido): dois aprovados ao mesmo tempo no mesmo dia se enfileiram e o segundo confere a ocupação depois do primeiro; acima da média, só com "Aprovar mesmo assim" (registrado como "acima do limite"). O "Aceitar esta data" do vendedor passa pela mesma trava.
- **Recusar sugere dias** (escolha): no modo média as sugestões são só o dia; aceitar vira reserva do dia se ainda couber, senão pedido novo aguardando (a regra da [[D-630 - A logistica responde o pedido de vaga aprovar recusar desfazer e aceitar a data sugerida|D-630]]).
- **A reserva do dia se cumpre no dia** (escolha): programado o pedido ligado no mesmo dia, em **qualquer** caminhão, a reserva sem caminhão fica "cumprida"; em outro dia, "remarcada" (com aviso). A reserva com caminhão segue a regra de antes.
- **Na Programação da logística** (escolha): o selo "Reservado: dia · o dia (caminhão a definir)" sem o botão "Programar na reserva" (falta o caminhão); no calendário, "Reserva do dia · vendedor · bairro".
- **O que muda de modo no meio do caminho:** um pedido só do dia que ainda aguarda quando a logística liberar um caminhão precisa que a logística escolha a saída ao aprovar; a reserva do dia continua contando no calendário da logística.
