---
id: D-721
aliases: [D-721]
titulo: "A forma 3D é guardada também à parte, um arquivo por versão, só baixado no clique"
tipo: decisao
data: 2026-12-23
status: provisoria
revisa: []
revisada_por: []
complementa: [D-703]
area: [produtos]
tags: [decisao, area/produtos, provisoria, factory, 3d]
---
# D-721 · ⏳ PROVISÓRIA — A forma 3D é guardada também à parte, um arquivo por versão, só baixado no clique (23/12/2026, SESSAO-89)

⏳ Escolha da SESSAO-89, esperando o dono. Ao receber um pacote com forma 3D (a porta do FACTORY e a carga), a forma vai também para um arquivo próprio, compactado, no armário privado `plt-modelos` (`formas/<código>/v<versão>-<impressão da forma>.json.gz`); a versão guarda o caminho (coluna `forma3d_caminho`). O pacote inteiro continua como chegou. A tela do 3D só baixa a forma (dezenas de KB), nunca o pacote (até 4 MB). O arquivo é imutável: guardado na aba e no cache do navegador sem prazo.
**Quem lê o arquivo (decisão técnica):** regra no armário (não endereço assinado): só quem está logado, com "ver modelos", e só o arquivo de uma versão que a pessoa enxerga (o modo espião filtra; arquivo solto nunca abre). O visitante nunca lê. Escolhida porque não pede porta nova nem leitura a mais.

Demanda: [[SESSAO-89 - Produtos - Visualizador 3D]] · handoff: [[handoff_2026_12_23_sessao89_produtos_visualizador_3d]] · diário: [[SESSAO-89]] · mapa: [[MOC - Produtos]].
