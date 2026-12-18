---
id: D-645
aliases: [D-645]
titulo: "O limite do dia pela média de móveis que sai, sem configurar caminhão (o modo média)"
tipo: decisao
data: 2026-12-17
status: vigente
revisa: []
revisada_por: []
complementa: [D-624, D-625]
area: [comercial, logistica-rotas]
tags: [decisao, area/comercial, area/logistica-rotas]
---
# D-645 · O limite do dia pela média de móveis que sai, sem configurar caminhão (17/12/2026, SESSAO-82d)

**Decisão do dono** (17/12/2026, 01:16, chat do Cowork): *"Vamos momentaneamente colocar uma regra de que a media de moveis que realmente saem em uma entrega é o limite para os vendedores, pedidos que ainda nao foram programados devem ocupar a tela dos vendedores no dia da data de entregas do mesmo [...] puxe apenas a media de moveis por enquanto, nada mais que isso"*. À pergunta "a média é por dia ou por saída do caminhão?": *"Por dia, sábado à parte"*. Pedido na [[SESSAO-82d - Painel do Vendedor - Limite pela Media]].

- **Quando vale ("o modo média"):** enquanto **nenhum** caminhão estiver liberado para os vendedores com limite e saídas (a regra da [[D-624 - A capacidade dos caminhoes e o dia ou a saida fechada|D-624]]). ⏳ *Provisória (escolha da sessão, pelo "momentaneamente"):* basta a logística liberar um caminhão do jeito que já existe para o modo por caminhão voltar a mandar; desligar todos volta à média. Não há chave para ligar ou desligar o modo.
- **A unidade é o móvel:** a quantidade de unidades dos itens do pedido, sem o frete (a conta de "móveis" que a logística já usa, contando unidades — não os volumes).
- **O limite do dia** = a média (arredondada para baixo) de móveis **programados** por dia com entrega nos **últimos 60 dias** (de hoje − 60 a ontem), **de todos os caminhões**, só nos dias que tiveram entrega. Duas médias: **segunda a sexta** e **sábado** à parte. Domingo não tem saída. "Saiu" = a programação com data passada de um card de pedido vivo ou que saiu com a entrega (a mesma régua do "na rota"). Refeita **a cada leitura** (sem relógio e sem tabela nova), dentro da mesma requisição do painel.
- **A ocupação do dia** (em móveis) = o programado do dia **em qualquer caminhão** + as reservas que valem naquele dia (com ou sem caminhão) + os **previstos sem programação na data de entrega deles** (a regra que o dono descreveu: o pedido sem programação com entrega na sexta deixa a sexta ocupada; fora da retirada; o pedido ligado a uma reserva conta na reserva). Programado, o pedido passa de "previsto" para "na rota" sem contar duas vezes.
- **Livre** = limite − ocupação, nunca abaixo de zero. Rótulos de sempre: Folgado · Apertado (80%) · Lotado · Sem saída. Um dia sem nenhuma entrega na média (limite 0) aparece "Sem saída", com o motivo.
- **Nada além disso:** nenhuma média por caminhão ou por saída, nada de cubagem, nenhuma configuração nova para a logística preencher. O modo por caminhão continua funcionando.
- **Na tela do vendedor:** "X de Y móveis", a barra em quatro partes e a linha "Limite pela média de móveis que saíram por dia nos últimos 60 dias"; some o "a logística ainda não abriu vagas". Em Configurações › Caminhões › Capacidade e vagas, o quadro "Modo média ativo" com as duas médias e de quantos dias elas saíram.
- **A conferência direta** (o publicador compara com a porta): no handoff da 82d ([[handoff_2026_12_17_sessao82d_limite_pela_media]]).
