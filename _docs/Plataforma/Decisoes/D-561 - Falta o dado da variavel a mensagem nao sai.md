---
id: D-561
aliases: [D-561]
titulo: "Falta o dado da variável: a mensagem não sai"
tipo: decisao
data: 2026-12-09
status: vigente
revisa: []
revisada_por: []
complementa: [D-536]
area: [comercial]
tags: [decisao, area/comercial]
---
# D-561 · Falta o dado da variável: a mensagem não sai (09/12/2026, SESSAO-78 — do pedido do dono)

Quando o modelo usa um dado que o cliente não tem (sem pedido para o telefone, pedido sem previsão de entrega, sem nome de pessoa…), **a mensagem não sai** para ele: o cliente é encerrado como "erro no envio", sem custo, e o histórico diz em língua de gente o que faltou ("Sem previsão de entrega no último pedido"). A fila segue para o próximo.

**Antes do envio,** esses clientes aparecem no aviso do topo da lista e no resumo do "Iniciar disparo" ("N clientes não vão receber…"); o disparo continua permitido — quem dispara decide. Se a leitura dos pedidos falhar (problema do nosso banco, não do cliente), o cliente volta para a fila e o envio tenta no minuto seguinte. Complementa [[D-536 - O que cada falha do disparo faz e nunca mandar duas vezes|D-536]]. Demanda: [[SESSAO-78 - Disparos - Variaveis do Pedido e Nomes]].
