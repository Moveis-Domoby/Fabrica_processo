---
id: D-724
aliases: [D-724]
titulo: "O visualizador do sistema é reescrito em WebGL puro, num pedaço próprio"
tipo: decisao
data: 2026-12-23
status: provisoria
revisa: []
revisada_por: []
complementa: [D-716]
area: [produtos]
tags: [decisao, area/produtos, provisoria, factory, 3d]
---
# D-724 · ⏳ PROVISÓRIA — O visualizador do sistema é reescrito em WebGL puro, num pedaço próprio (23/12/2026, SESSAO-89)

⏳ Escolha da SESSAO-89, esperando o dono. Nenhuma biblioteca 3D: WebGL puro, escrito no sistema a partir do COMPORTAMENTO da página do FACTORY (o código é do Parizot e não foi copiado): `src/produtos/visualizador3d/` (a montagem, a vista e o toque sem a placa de vídeo, testados; o motor e o controle). Mora num pedaço próprio, baixado só no clique (13 KB compactado; teto 60 KB); o JS inicial não cresceu. Fechar solta o contexto da placa de vídeo e o bloco.

Demanda: [[SESSAO-89 - Produtos - Visualizador 3D]] · handoff: [[handoff_2026_12_23_sessao89_produtos_visualizador_3d]] · diário: [[SESSAO-89]] · mapa: [[MOC - Produtos]].
