---
id: D-571
aliases: [D-571]
titulo: "O cliente retira: o pedido de retirada fora da lista \"sem programação\""
tipo: decisao
data: 2026-12-10
status: provisoria
revisa: []
revisada_por: []
complementa: []
area: [logistica-rotas]
tags: [decisao, area/logistica-rotas, provisoria]
---
# D-571 · ⏳ PROVISÓRIA — O cliente retira: o pedido de retirada fora da lista "sem programação" (10/12/2026, SESSAO-79)

"O cliente retira" é **uma regra só, no banco**: o nome do transportador do Tiny, sem acento, sem maiúscula e sem espaço sobrando, é **"retirada"** ou começa com **"retirada na "** (fábrica, loja). Qualquer outro nome é entrega — inclusive **"Retirada - SHAOLIM TRANSPORTES"** (a transportadora parceira buscando na fábrica).

O pedido de retirada **sem programação** sai da lista "sem programação" da Programação de caminhão e de tudo o que conta esse conjunto: as contagens (pronto, em produção, no PCP, atrasados, hoje, semana…), as cidades, os bairros, o **calendário das rotas** (o "sem rota" e o "fora do calendário") e o número "prontos esperando rota" do painel do dia (que segue a mesma regra dos candidatos — [[D-268 - A Visao do dia conta o que o QUADRO mostra a fila e a coluna|D-268]]).

**Não muda:** o pedido já programado continua entre as programadas; Rotas do dia, PCP, Expedição e PEDIDOS EM AGUARDO continuam mostrando a retirada; programar uma retirada continua possível. A regra lê o pedido a cada chamada: se o vendedor trocar o transporte no Tiny, ele entra ou sai da lista sozinho. A alternativa que o dono pode preferir: manter a retirada no calendário. Demanda: [[SESSAO-79 - Programacao de Caminhao sem Pedido Esquecido]].
