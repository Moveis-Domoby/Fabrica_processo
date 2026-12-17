---
id: D-640
aliases: [D-640]
titulo: "A linha do domingo e a da meia-noite no \"Iniciar Disparo\""
tipo: decisao
data: 2026-12-17
status: provisoria
revisa: []
revisada_por: []
complementa: [D-561, D-603]
area: [comercial]
tags: [decisao, area/comercial, provisoria]
---
# D-640 · ⏳ PROVISÓRIA — A linha do domingo e a da meia-noite no "Iniciar Disparo" (17/12/2026, SESSAO-84)

⏳ Escolha da SESSAO-84 (fila do Escritório), esperando a revisão do dono.

No "Iniciar Disparo", sem bloquear: se o modelo usa a data e o fim estimado passa da meia-noite, "Este disparo deve passar da meia-noite…"; se a data de algum dia previsto de envio cai num domingo, "Parte dos clientes vai ler domingo (20/12). A logística será avisada." (ou "Os clientes vão ler…" quando são todos). A conta usa o ritmo real: o maior entre o intervalo e 1 minuto. Lista sem ninguém aguardando, ou encerrada: a prévia mostra "D+1 do dia do envio".

- Como desfazer: o componente `AvisosDaData` do `DispararModal`.

Demanda: [[SESSAO-84 - Variavel de Data nas Mensagens]].
