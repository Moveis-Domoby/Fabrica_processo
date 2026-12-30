---
id: D-832
aliases: [D-832]
titulo: "Código fora do cadastro entra no catálogo se vendeu nos últimos 90 dias"
tipo: decisao
data: 2026-12-28
status: provisoria
revisa: []
revisada_por: []
complementa: [D-831]
area: [comercial]
tags: [decisao, area/comercial, dashboard, provisoria]
---
# D-832 · ⏳ PROVISÓRIA — Código fora do cadastro entra no catálogo se vendeu nos últimos 90 dias (28/12/2026, SESSAO-99)

⏳ Escolha do pedido da SESSAO-99, esperando o dono. Existe por causa de furo no cadastro: um armário vendido dezenas de vezes até dezembro não está no cadastro da fábrica e sumiria. O código fora do cadastro ativo com venda não personalizada nos últimos 90 dias (contados a partir de hoje) entra como catálogo, com o nome da venda mais recente; sem venda há mais de 90 dias, saiu de linha e fica fora. **Consequência:** o produto inativo ou apagado no Tiny que vendeu nos últimos 90 dias também entra (o código dele deixou de estar no cadastro ativo). Ele não aparece em "Não vendeu nada" (que só lista o ativo).

**Desfazer:** o número de dias está na função do caminho curto e na da classificação.

Demanda: [[SESSAO-99 - Menos Comprados So com o Catalogo]] · handoff: [[handoff_2026_12_28_sessao99_menos_comprados_so_catalogo]] · diário: [[SESSAO-99]] · mapa: [[MOC - Comercial]].
