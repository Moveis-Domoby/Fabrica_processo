---
id: D-554
aliases: [D-554]
titulo: "A chamada do sistema passa; o visitante sem login não"
tipo: decisao
data: 2026-12-08
status: provisoria
revisa: []
revisada_por: []
complementa: []
area: [acesso-usuarios]
tags: [decisao, area/acesso-usuarios, provisoria]
---
# D-554 · ⏳ PROVISÓRIA — A chamada do sistema passa; o visitante sem login não (08/12/2026, SESSAO-74)

⏳ Escolha da [[SESSAO-74 - Permissoes por Nivel Area e Cargo]], esperando o dono. Sem pessoa logada E fora dos papéis do navegador (gatilho, rotina agendada, n8n, chave de serviço), o motor responde SIM — como o "tem módulo" fazia. O visitante sem login (papel anon) também não tem pessoa, mas é recusado. Consequência: algumas portas que, chamadas sem pessoa, devolviam lista vazia, agora devolvem os dados para a chamada interna.
