---
id: D-808
aliases: [D-808]
titulo: "O escopo \"cortes\" na chave da API, fechado nos dois sentidos"
tipo: decisao
data: 2026-12-24
status: provisoria
revisa: []
revisada_por: []
complementa: [D-800]
area: [produtos]
tags: [decisao, area/produtos, corte, provisoria]
---
# D-808 · ⏳ PROVISÓRIA — O escopo "cortes" na chave da API, fechado nos dois sentidos (24/12/2026, SESSAO-96)

⏳ Escolha técnica (como a [[D-705 - O escopo modelos na chave da API fechado nos dois sentidos|D-705]] dos modelos). A chave "Só projetos de corte (FACTORY)" usa só `POST /cortes`; qualquer outra rota dá 403, e nenhuma outra chave usa `/cortes`. Sem chave, 401. Limite: 60 envios por minuto por chave. Quem cria a chave é o dono, em Configurações › Integrações.

Demanda: [[SESSAO-96 - Corte no Card]] · handoff: [[handoff_2026_12_24_sessao96_corte_no_card]] · diário: [[SESSAO-96]] · formato: [[PLT - FACTORY - Formato do Projeto de Corte]] · mapas: [[MOC - Kanban e Producao]] · [[MOC - Tablet e TV]].
