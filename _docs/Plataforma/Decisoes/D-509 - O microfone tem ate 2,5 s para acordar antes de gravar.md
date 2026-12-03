---
id: D-509
aliases: [D-509]
titulo: "O microfone tem até 2,5 s para acordar antes de gravar"
tipo: decisao
data: 2026-12-03
status: provisoria
revisa: []
revisada_por: []
complementa: ["[[D-430 - Gestos do audio como no WhatsApp|D-430]]"]
area: [painel-chat-automacoes]
tags: [decisao, area/painel-chat-automacoes, provisoria, chat-2]
---
# D-509 · ⏳ PROVISÓRIA — O microfone tem até 2,5 s para acordar antes de gravar (03/12/2026, SESSAO-69)

O dono: "o áudio no primeiro segundo é cortado, mesmo mostrando o símbolo de que já está gravando". Agora a tela diz **"Preparando o microfone…"** até o microfone entregar som de verdade (o primeiro sinal na entrada); só então aparecem o ponto vermelho e o cronômetro e o gravador começa. Se o microfone não der sinal em **2,5 s** (uma sala em silêncio total, sem nenhum ruído), grava assim mesmo — para não prender a pessoa esperando. Um fone Bluetooth que leve mais que isso para acordar ainda perderia o começo; o número pode subir se o dono vir isso.

Desfazer/ajustar: `ESPERA_MAXIMA_MICROFONE_MS` em `src/chat/midia/gravador.ts`. Demanda: [[SESSAO-69 - Chat 2.0 - Correcoes do Primeiro Teste do Dono]].
