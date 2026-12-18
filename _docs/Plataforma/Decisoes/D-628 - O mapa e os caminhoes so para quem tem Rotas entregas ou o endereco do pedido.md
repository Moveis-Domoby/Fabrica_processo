---
id: D-628
aliases: [D-628]
titulo: "O mapa e os caminhões só para quem tem Rotas, entregas ou o endereço do pedido"
tipo: decisao
data: 2026-12-14
status: vigente
revisa: []
revisada_por: []
complementa: []
area: [logistica-rotas, acesso-usuarios]
tags: [decisao, area/logistica-rotas, area/acesso-usuarios]
---
# D-628 · ✅ O mapa e os caminhões só para quem tem Rotas, entregas ou o endereço do pedido (14/12/2026, SESSAO-82)

**✅ Confirmada pelo dono em 17/12/2026, 01:16** (chat do Cowork, sobre as decisões provisórias do plano do Painel do vendedor): *"J revisei e estou de acordo"*. Registrado na [[SESSAO-82d - Painel do Vendedor - Limite pela Media]]. O "⏳" do texto abaixo é a história da escolha; ela vale como está. O modo média (a [[D-645 - O limite do dia pela media de moveis que sai sem configurar caminhao|D-645]]) vale por cima dela enquanto nenhum caminhão estiver liberado.

⏳ Escolha da [[SESSAO-82 - Painel do Vendedor - Programacao da Rota]] (o mapa sem vazamento). A leitura direta do cache do mapa (`plt_geocache`: os pontos e o traçado de cada rota) e dos caminhões (`plt_caminhoes`) deixa de ser de qualquer pessoa logada: o mapa pede ver a programação, as entregas, as entregas do dia, marcar o ponto ou editar o endereço do pedido; os caminhões, uma dessas de Rotas, cuidar dos caminhões ou a capacidade. Inventário de quem lê direto: o mapa só na Programação (a rota pelas ruas); os caminhões na Programação e em Configurações › Caminhões. O vendedor recebe o nome do caminhão só pelas portas do painel. A busca de endereço (a função do servidor) continua para qualquer pessoa ativa.
