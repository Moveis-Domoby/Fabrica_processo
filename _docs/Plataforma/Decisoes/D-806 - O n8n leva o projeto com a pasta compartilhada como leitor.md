---
id: D-806
aliases: [D-806]
titulo: "O n8n leva o projeto, com a pasta compartilhada como leitor"
tipo: decisao
data: 2026-12-24
status: provisoria
revisa: []
revisada_por: []
complementa: [D-800]
area: [tiny-n8n, produtos]
tags: [decisao, area/tiny-n8n, area/produtos, corte, provisoria]
---
# D-806 · ⏳ PROVISÓRIA — O n8n leva o projeto, com a pasta compartilhada como leitor (24/12/2026, SESSAO-96)

⏳ Escolha do pedido. O fluxo `domoby-factory-cortes.json` olha a pasta Projetos a cada 10 minutos, só lê (todo pedido ao Google é GET), manda o `.factorypcp` novo ou mudado com a chave de cortes no cabeçalho e não guarda execução. Ligar é do dono: compartilhar a pasta FACTORY com a conta da empresa como leitor, importar, escolher as credenciais, ativar. Reserva: o roteiro do PC (`scripts/factory/cortes/enviar-projetos.mjs`).

Demanda: [[SESSAO-96 - Corte no Card]] · handoff: [[handoff_2026_12_24_sessao96_corte_no_card]] · diário: [[SESSAO-96]] · formato: [[PLT - FACTORY - Formato do Projeto de Corte]] · mapas: [[MOC - Kanban e Producao]] · [[MOC - Tablet e TV]].
