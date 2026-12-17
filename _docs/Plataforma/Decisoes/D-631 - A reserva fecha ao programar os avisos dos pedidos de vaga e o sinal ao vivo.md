---
id: D-631
aliases: [D-631]
titulo: "A reserva fecha ao programar; os avisos dos pedidos de vaga; o sinal ao vivo"
tipo: decisao
data: 2026-12-14
status: vigente
revisa: []
revisada_por: []
complementa: [D-202, D-623, D-629]
area: [logistica-rotas, comercial]
tags: [decisao, area/logistica-rotas, area/comercial]
---
# D-631 · ✅ A reserva fecha ao programar, os avisos e o sinal (14/12/2026, SESSAO-82b)

**✅ Confirmada pelo dono em 17/12/2026, 01:16** (chat do Cowork, sobre as decisões provisórias do plano do Painel do vendedor): *"J revisei e estou de acordo"*. Registrado na [[SESSAO-82d - Painel do Vendedor - Limite pela Media]]. O "⏳" do texto abaixo é a história da escolha; ela vale como está. O modo média (a [[D-640 - O limite do dia pela media de moveis que sai sem configurar caminhao|D-640]]) vale por cima dela enquanto nenhum caminhão estiver liberado.

⏳ Escolhas da 82b, esperando a revisão do dono.

- **Fechar a reserva** é um gatilho no fato da programação (programar ou reprogramar, **por qualquer caminho**): a reserva que vale, ligada ao pedido do card, vira **"cumprida"** se foi na saída reservada, ou **"remarcada"** se foi em outra (com aviso ao vendedor). **Desprogramar depois não reabre.** A reserva vencida não fecha (fica vencida). O real fecha o real; o teste do modo espião, o do teste.
- **Na aba Programar**, o pedido ligado a uma reserva que vale ganha o selo **"Reservado: dia · caminhão · saída"** e o botão **"Programar na reserva"** (a porta de programar que já existe) — para quem pode programar.
- **As reservas na Programação da logística**: no calendário (modo semana) e em cada saída de "Já programadas", como **"Reserva · vendedor · N volumes · bairro"**. Contam na ocupação, mas não são parada. Em "Já programadas" é uma requisição a mais (a da janela das paradas já existia) — **dívida registrada**.
- **Dois avisos novos** no catálogo ([[D-202 - OS AVISOS QUE CADA UM RECEBE ESCOLHIDOS EM CONFIGURACOES|D-202]]), num grupo novo **"Vagas nos caminhões"**: **"Pedido de vaga do vendedor"** (para quem pode **responder** os pedidos de vaga) e **"Resposta do pedido de vaga"** (aprovada, recusada, desfeita, remarcada — para o vendedor que pediu). Os públicos são ligados às **permissões que já existem** (responder e pedir vaga), sem permissão nova no grupo Avisos. O toque leva à aba da logística e a "Meus pedidos de vaga".
- **O sinal ao vivo** ("o dia X mudou", sem dado) também sai quando um pedido de vaga muda e quando a **data do pedido é mudada na plataforma**. A data que muda **no Tiny** não avisa: a tabela dos pedidos é da integração e não ganha gatilho novo — o Painel relê ao abrir e ao tocar no dia. Quem vê os pedidos de vaga também ouve o sinal (o contador muda sem recarregar).
