---
id: D-802
aliases: [D-802]
titulo: "O projeto liga sozinho ao pedido pelo número no nome"
tipo: decisao
data: 2026-12-24
status: provisoria
revisa: []
revisada_por: []
complementa: [D-800]
area: [kanban-producao, produtos]
tags: [decisao, area/kanban-producao, area/produtos, corte, provisoria]
---
# D-802 · ⏳ PROVISÓRIA — O projeto liga sozinho ao pedido pelo número no nome (24/12/2026, SESSAO-96)

⏳ Escolha do pedido. Quando o nome do projeto traz o número de um pedido que existe ("0068 14214 e nicho duplo"), a ligação nasce sozinha e a tela mostra "ligado pelo nome". Quem liga pode desligar e ligar à mão; a ligação desfeita à mão não volta sozinha na versão seguinte. Um projeto pode ter vários pedidos e um pedido vários projetos.

**Desfazer:** tirar o laço de ligar de `plt_fn_corte_receber`.

Demanda: [[SESSAO-96 - Corte no Card]] · handoff: [[handoff_2026_12_24_sessao96_corte_no_card]] · diário: [[SESSAO-96]] · formato: [[PLT - FACTORY - Formato do Projeto de Corte]] · mapas: [[MOC - Kanban e Producao]] · [[MOC - Tablet e TV]].
