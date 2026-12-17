---
id: D-636
aliases: [D-636]
titulo: "Dias corridos, de D a D+30"
tipo: decisao
data: 2026-12-17
status: provisoria
revisa: []
revisada_por: []
complementa: [D-561, D-603]
area: [comercial]
tags: [decisao, area/comercial, provisoria]
---
# D-636 · ⏳ PROVISÓRIA — Dias corridos, de D a D+30 (17/12/2026, SESSAO-84)

⏳ Escolha da SESSAO-84 (fila do Escritório), esperando a revisão do dono.

A variável de data conta dias corridos, de D (hoje) a D+30. D+1 no sábado é domingo: a data não pula para segunda (sai domingo, e a logística é avisada). Dias úteis, dias para trás e data fixa ficam fora.

- Como desfazer: trocar a conta em `data-envio-puro.ts` (um lugar só) e o teto `DIAS_MAX`.

Demanda: [[SESSAO-84 - Variavel de Data nas Mensagens]].
