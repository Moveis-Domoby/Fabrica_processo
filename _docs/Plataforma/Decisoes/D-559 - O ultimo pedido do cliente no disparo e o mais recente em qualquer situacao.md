---
id: D-559
aliases: [D-559]
titulo: "O último pedido do cliente no disparo é o mais recente, em qualquer situação"
tipo: decisao
data: 2026-12-09
status: provisoria
revisa: []
revisada_por: []
complementa: [D-532]
area: [comercial]
tags: [decisao, area/comercial, provisoria]
---
# D-559 · ⏳ PROVISÓRIA — O último pedido do cliente no disparo é o mais recente, em qualquer situação (09/12/2026, SESSAO-78)

As variáveis do pedido (número, situação, data, previsão, valor, produtos) saem do **último pedido** do cliente: o mais recente pela data da compra, **em qualquer situação, inclusive Cancelado**; no mesmo dia, o de número maior. O membro da lista não guarda o cliente: o vínculo é pelo **telefone**, com e sem o 9º dígito (o 9 só em celular). Pedido excluído no Tiny não conta (ele já não é venda, [[D-140 - SESSAO-32 pedido excluido no Tiny nao existe em nenhum modulo|D-140]]).

A busca mora numa porta do banco só (a prévia da tela e o envio do servidor leem dela) e o formato mora no arquivo de regras que a tela e o servidor dividem. O valor é o da **hora do envio**: se o pedido mudou depois de montar a lista, sai o atual.

A alternativa que o dono pode preferir: ignorar o cancelado (ficar com o último pedido não cancelado). Demanda: [[SESSAO-78 - Disparos - Variaveis do Pedido e Nomes]].
