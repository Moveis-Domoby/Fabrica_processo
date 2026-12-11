---
id: D-605
aliases: [D-605]
titulo: "Falha passageira tenta de novo a cada 10 minutos, até as 20h"
tipo: decisao
data: 2026-12-11
status: provisoria
revisa: []
revisada_por: []
complementa: []
area: [logistica-rotas, comercial]
tags: [decisao, area/logistica-rotas, provisoria]
---
# D-605 · ⏳ PROVISÓRIA — Falha passageira tenta de novo a cada 10 minutos, até as 20h (11/12/2026, SESSAO-80)

Interleads fora do ar ou pedindo espera: o aviso tenta de novo **a cada 10 minutos até as 20h** de Natal; depois vira "Não avisado" com o motivo. O relógio de tentar de novo **só existe enquanto há o que tentar** (nasce no fim da rodada que teve falha e sai sozinho) — nada de relógio por minuto o dia inteiro. Falha sem volta (falta dado, número recusado, modelo mudou) fica registrada com o motivo ([[D-536 - O que cada falha do disparo faz e nunca mandar duas vezes|D-536]]).

Demanda: [[SESSAO-80 - Mensagem da Vespera com Janela e Confirmacao do Cliente]].
