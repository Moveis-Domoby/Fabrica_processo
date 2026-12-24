---
id: D-809
aliases: [D-809]
titulo: "Seis tabelas novas para os cortes: o leve no banco, o pesado no armário"
tipo: decisao
data: 2026-12-24
status: provisoria
revisa: []
revisada_por: []
complementa: [D-800]
area: [produtos, kanban-producao]
tags: [decisao, area/produtos, area/kanban-producao, corte, provisoria]
---
# D-809 · ⏳ PROVISÓRIA — Seis tabelas novas para os cortes: o leve no banco, o pesado no armário (24/12/2026, SESSAO-96)

⏳ Escolha técnica ([[D-047 - Regra permanente nenhuma tabela nova se uma existente pode|D-47]]: nenhuma existente serve). `plt_corte_projetos`, `plt_corte_versoes`, `plt_corte_chapas` (o leve: uma linha por chapa com peça), `plt_corte_fatos` (cortada · desfeita · plano conferido, append-only), `plt_corte_ligacoes`, `plt_corte_moveis`. O desenho e as peças vão compactados ao armário privado `plt-cortes`, um arquivo por versão, só baixado no clique. Mesmo conteúdo (impressão digital) não faz nada; conteúdo novo vira versão nova.

Demanda: [[SESSAO-96 - Corte no Card]] · handoff: [[handoff_2026_12_24_sessao96_corte_no_card]] · diário: [[SESSAO-96]] · formato: [[PLT - FACTORY - Formato do Projeto de Corte]] · mapas: [[MOC - Kanban e Producao]] · [[MOC - Tablet e TV]].
