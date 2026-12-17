---
id: D-633
aliases: [D-633]
titulo: "D é o dia em que cada mensagem sai para o cliente"
tipo: decisao
data: 2026-12-17
status: vigente
revisa: []
revisada_por: []
complementa: [D-561, D-603]
area: [comercial]
tags: [decisao, area/comercial]
---
# D-633 · D é o dia em que cada mensagem sai para o cliente (17/12/2026, SESSAO-84)

✅ Decisão do dono.

O "hoje" da variável de data é contado no dia em que AQUELA mensagem sai para AQUELE cliente (no fuso de Natal), não no dia em que o disparo começou. Vale para a fila, para o botão "Enviar" de um cliente só, para a mensagem da véspera e para o "Enviar teste agora".

- Resposta do dono no chat, 15/12/2026 17:24: "O hoje é contado no dia que a mensagem sai para o cliente".
- Consequência: um disparo que atravessa a meia-noite muda a data de um cliente para o outro — a tela avisa no "Iniciar Disparo" ([[D-636 - Dias corridos de D a D+30|D-636]]).

Demanda: [[SESSAO-84 - Variavel de Data nas Mensagens]].
