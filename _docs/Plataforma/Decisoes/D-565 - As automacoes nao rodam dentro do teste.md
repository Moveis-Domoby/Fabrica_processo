---
id: D-565
aliases: [D-565]
titulo: "As automações não rodam dentro do teste"
tipo: decisao
data: 2026-12-10
status: provisoria
revisa: []
revisada_por: []
complementa: []
area: [acesso-usuarios]
tags: [decisao, area/acesso-usuarios, provisoria]
---
# D-565 · ⏳ PROVISÓRIA — As automações não rodam dentro do teste (10/12/2026, SESSAO-75)

⏳ Escolha da [[SESSAO-75 - Permissoes Juncao Disparo e Modo Espiao]] (pedida no próprio pedido como provisória), esperando o dono. Para linha marcada não rodam Tiny, webhooks, n8n, Interleads, WhatsApp, e-mail, push nem automações. ⚠️ Nesta sessão o que garante isso é o guarda (o real não se mexe de dentro do teste, então nada real chega às automações) e a lista de disparo do teste não sai pelo disparo de verdade só se ninguém o iniciar; o corte em cada gatilho que manda para fora ficou na dívida (ver o handoff).

## ↪️ Rodada 2 (10/12/2026) — feito

Cada porta que chama para fora pula o que é de teste (ou quem age dentro de um teste): os avisos para outros sistemas (webhooks e n8n), o push do chat, as automações, a fila do Tiny (pedido e estoque) e o disparo do WhatsApp (o banco recusa a lista do teste começar a disparar e o cliente do teste ser dado como enviado; as funções do servidor do disparo também recusam). Provado com as filas vazias e com o mesmo gesto, fora do teste, entrando na fila.
