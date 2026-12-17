---
id: D-639
aliases: [D-639]
titulo: "Um aviso por lista e por domingo, na primeira mensagem"
tipo: decisao
data: 2026-12-17
status: provisoria
revisa: []
revisada_por: []
complementa: [D-561, D-603]
area: [comercial]
tags: [decisao, area/comercial, provisoria]
---
# D-639 · ⏳ PROVISÓRIA — Um aviso por lista e por domingo, na primeira mensagem (17/12/2026, SESSAO-84)

⏳ Escolha da SESSAO-84 (fila do Escritório), esperando a revisão do dono.

O aviso sai quando a PRIMEIRA mensagem com a data de domingo sai de verdade — um só por lista e por domingo (uma lista de 400 não gera 400 avisos); na véspera, um por dia de envio. O "já avisou" mora no histórico (da lista ou do aviso da véspera), com trava no banco (índice único). Não avisa: teste e amostra da véspera, prévia, lista do modo espião, mensagem que falhou. O aviso nunca atrapalha o envio. O toque abre Rotas › Programação.

- Como desfazer: as portas `plt_fn_disparo_domingo_avisar` e `plt_fn_aviso_entrega_domingo_avisar` (atualização `20261217100000`).

Demanda: [[SESSAO-84 - Variavel de Data nas Mensagens]].
