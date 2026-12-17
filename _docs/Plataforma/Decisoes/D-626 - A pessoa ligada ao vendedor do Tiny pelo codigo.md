---
id: D-626
aliases: [D-626]
titulo: "A pessoa ligada ao vendedor do Tiny pelo código"
tipo: decisao
data: 2026-12-14
status: provisoria
revisa: []
revisada_por: []
complementa: []
area: [acesso-usuarios, comercial]
tags: [decisao, area/acesso-usuarios, area/comercial, provisoria]
---
# D-626 · ⏳ PROVISÓRIA — A pessoa ligada ao vendedor do Tiny pelo código (14/12/2026, SESSAO-82)

⏳ Escolha da [[SESSAO-82 - Painel do Vendedor - Programacao da Rota]]. Em Configurações › Equipe, o campo **"Vendedor no Tiny"** lista os códigos de vendedor que aparecem nos pedidos dos últimos 2 anos (com o nome mais recente) e grava o **código** (`plt_usuarios.vendedor_tiny_id`), não o nome. Um por pessoa, uma pessoa por código (o repetido é recusado dizendo com quem está). Quem edita: quem já edita o cadastro (e a pessoa está no time dela). O navegador não lê a coluna: só pelas portas. Sem código ligado, o Painel abre com tudo anônimo e o aviso "Peça ao administrador…". O pedido com código 0 ou vazio é da fábrica: anônimo para todo vendedor.
