---
id: D-625
aliases: [D-625]
titulo: "A regra única da carga e a ocupação do dia somando os previstos"
tipo: decisao
data: 2026-12-14
status: vigente
revisa: []
revisada_por: []
complementa: []
area: [logistica-rotas]
tags: [decisao, area/logistica-rotas]
---
# D-625 · ✅ A regra única da carga e a ocupação do dia somando os previstos (14/12/2026, SESSAO-82)

**✅ Confirmada pelo dono em 17/12/2026, 01:16** (chat do Cowork, sobre as decisões provisórias do plano do Painel do vendedor): *"J revisei e estou de acordo"*. Registrado na [[SESSAO-82d - Painel do Vendedor - Limite pela Media]]. O "⏳" do texto abaixo é a história da escolha; ela vale como está. O modo média (a [[D-640 - O limite do dia pela media de moveis que sai sem configurar caminhao|D-640]]) vale por cima dela enquanto nenhum caminhão estiver liberado.

⏳ Escolhas da [[SESSAO-82 - Painel do Vendedor - Programacao da Rota]].

- **Uma regra só** no banco para a carga: `plt_privado.fn_carga_produto` / `fn_carga_pedido` (unidades × volumes do cadastro do Tiny, vazio ou 0 = 1, sem frete, o produto achado pelo código ou pelo nome) e `fn_carga_unidade` ("volumes"). A tela mostra a unidade que vem do banco. A bateria prova que bate com os volumes da entrega do dia; a entrega do dia passa a chamar a regra quando for recriada (não foi tocada agora para não mexer numa porta trancada pela impressão digital).
- **Ocupação de uma saída** = o programado ali (+ as reservas, na 82b). **Do dia** = as saídas dos caminhões visíveis + os **previstos sem caminhão** daquele dia (a regra da lista "sem programação" da SESSAO-79, sem retirada, pela data da entrega já mudada na plataforma). **Capacidade do dia** = os limites das saídas abertas. A parada avulsa conta como parada, com carga 0.
- A simulação: "cabe" ou "passa do limite em N" por saída (sem os previstos), a posição pela inserção mais barata em linha reta ("entre o bairro A e o bairro B"), a melhor = a que cabe com o menor acréscimo; "melhores datas" = até 5 saídas com vaga, de amanhã até 6 semanas. Os km e minutos pelas ruas só no toque, calculados no servidor, que devolve só números.
