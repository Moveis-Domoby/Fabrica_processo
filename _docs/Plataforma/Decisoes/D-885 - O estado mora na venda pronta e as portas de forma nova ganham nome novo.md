---
id: D-885
aliases: [D-885]
titulo: "O estado mora na venda pronta e as portas de forma nova ganham nome novo"
tipo: decisao
data: 2026-12-29
status: provisoria
revisa: []
revisada_por: []
complementa: [D-139]
area: [comercial]
tags: [decisao, area/comercial, dashboard, provisoria]
---
# D-885 · ⏳ PROVISÓRIA — O estado mora na venda pronta e as portas de forma nova ganham nome novo (29/12/2026, SESSAO-101)

Escolha técnica da SESSAO-101. **O estado** (venda, cancelado, devolvido) é uma coluna da venda pronta do Comercial, preenchida pela regra única (a mesma função usada pelo Painel do vendedor); o gatilho dos pedidos passa a ouvir a situação e os marcadores. As contas prontas (mês, itens do mês, clientes, ordem da compra e a conta do "Menos comprados") somam só venda; cliente sem nenhuma venda sai da conta de clientes. **Nenhuma linha sai da venda pronta** (o disparo lê todas). **As portas antigas** mantêm a forma (o filtro "Situação" viaja dentro dos filtros); **o que precisava de forma nova ganhou nome novo** — os números do topo com a linha "Fora da conta" e o histórico com o estado —, porque as atualizações antigas recriam as portas de hoje com a forma de hoje e a bateria as reaplica ([[Memoria - Chat 2.0 (noite de 01-12-2026)#E-387|E-387]], [[Memoria - Banco e SQL 2#A-360|A-360]]). A porta antiga do histórico e a dos números ficam no ar para o site de hoje. **Desfazer:** voltar as portas e as funções da tela pronta aos corpos de antes e reconstruir; a coluna pode ficar.

Demanda: [[SESSAO-101 - Comercial sem Cancelados nem Devolvidos]] · handoff: [[handoff_2026_12_29_sessao101_comercial_sem_cancelados]] · diário: [[SESSAO-101]] · mapa: [[MOC - Comercial]].
