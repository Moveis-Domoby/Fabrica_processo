---
id: D-403
aliases: [D-403]
titulo: "O alarme de queda da plataforma: e-mail, 2 falhas seguidas, 5 min, lembrete de 1 h"
tipo: decisao
data: 2026-11-30
status: provisoria
revisa: []
revisada_por: []
complementa: []
area: [publicacao-infra, tiny-n8n]
tags: [decisao, area/publicacao-infra, area/tiny-n8n, provisoria]
---
# D-403 · ⏳ PROVISÓRIA — O alarme de queda da plataforma: e-mail, 2 falhas seguidas, 5 min, lembrete de 1 h (30/11/2026, SESSAO-58)

Depois da queda de 29/11 (~16 h sem ninguém saber), um **vigia no n8n da Hostinger** (fora da Supabase) chama o termômetro do sistema **a cada 5 min**. **2 falhas seguidas** dão o alarme; enquanto durar, **no máximo 1 lembrete por hora**; ao voltar, avisa quanto tempo ficou fora. **Canal: e-mail para o dono**, com um nó de **WhatsApp pronto e desligado** (o dono liga se quiser); e-mail e número são campos do fluxo, preenchidos na importação — nada no repositório. O termômetro acusa o **relógio do banco** quando a diferença passa de **60 s**. Escolhas vindas do pedido do dono como provisórias, valendo até ele dizer o contrário. Fluxo: [[N8N - Vigia da Plataforma]]; demanda: [[SESSAO-58 - Login Honesto e Alarme de Queda]].
