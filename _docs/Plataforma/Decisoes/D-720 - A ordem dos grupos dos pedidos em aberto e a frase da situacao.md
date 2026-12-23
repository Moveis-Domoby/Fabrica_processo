---
id: D-720
aliases: [D-720]
titulo: "A ordem dos testes dos grupos dos pedidos em aberto e a frase da situação"
tipo: decisao
data: 2026-12-23
status: provisoria
revisa: []
revisada_por: []
complementa: []
area: [comercial]
tags: [decisao, area/comercial, provisoria, painel-do-vendedor]
---
# D-720 · ⏳ PROVISÓRIA — A ordem dos testes dos grupos dos pedidos em aberto e a frase da situação (23/12/2026, SESSAO-83)

⏳ Escolha da SESSAO-83 (fila, sem o dono na conversa) a partir do pedido e do design aprovado por ele em 23/12/2026, esperando a confirmação dele.

Cada pedido em aberto entra em **um** grupo, testando nesta ordem: (1) retirada na loja e tudo pronto → *Prontos, esperando retirada*; (2) na rota de hoje → *Saem hoje*; (3) data prevista passou **ou** estava numa rota de dia anterior sem baixa → *Atrasados*; (4) previsto para hoje e sem programação → *Previstos para hoje, sem caminhão*; (5) previsto para depois ou já programado para outro dia → *Próximos dias* (o previsto para hoje mas programado para amanhã vai aqui); (6) o resto → *Sem data prevista*. Na tela: Atrasados · Saem hoje · Previstos para hoje · Próximos dias · Prontos, esperando retirada · Sem data. Dentro do grupo: a data prevista mais antiga primeiro, depois a data do pedido.

A frase da situação, a primeira que valer: na rota de hoje ("1ª saída, às 9h30" / em destaque "Sai às 9h30 e ainda não ficou pronto" ou "…e só 1 de 2 está pronta"); rota de dia anterior (em destaque "Estava na rota de 22/12, sem baixa"); programado ("Programado para 24/12, 1ª saída"); a reserva que vale ("Reservado para 24/12"); a última resposta "não entregue" ("Não entregue: motivo, combinado para 26/12"); entrega em parte ("Entregue em parte, 2 de 3"); retirada ("Esperando o cliente retirar" / "Retirada na loja · …"); pronto sem rota ("Sem caminhão marcado"); senão as peças ("1 de 2 peças prontas" / "Peça ainda não ficou pronta"). O atraso em dias aparece só no grupo dos atrasados.

Demanda: [[SESSAO-83 - Painel do Vendedor - Clientes e Resultados]] · handoff: [[handoff_2026_12_23_sessao83_painel_do_vendedor_clientes_e_resultados]] · diário: [[SESSAO-83]].

## ↪️ 23/12/2026 — o caminhão programado para depois da data prevista (o dono, pelo ajuste da SESSAO-83)
O dono leu o resumo das provisórias e mudou **só** a parte do "previsto para hoje, programado para outro dia" (o resto segue ⏳ provisório):
- **Previsto para hoje e programado para depois:** continua em *Próximos dias*, com a frase **em destaque** "Previsto para hoje, sai em 24/12".
- **Previsto para um dia futuro e programado para depois dele:** mesmo grupo, em destaque, "Previsto para 26/12, sai em 28/12".
- **Já atrasado e programado para um dia futuro:** continua em *Atrasados*, com "Programado para 24/12, 1ª saída".
- **Programado para a data prevista ou antes:** nada muda.
- Dentro de *Próximos dias*, os dois casos em destaque vêm **primeiro** (depois, a data prevista mais antiga, a data do pedido, o número); o cursor da lista segue a mesma ordem.
- Se o pedido também não está pronto, vale a frase deste ajuste; "1 de 2 peças prontas" segue onde já aparecia (a frase sem programação). A mesma frase na janela do cliente e nos cartões do celular; o destaque é o da tela (cor + ícone), a frase diz tudo.
- Também em [[D-727 - Em Todos a ultima compra e a feita com o proprio vendedor|D-727]] (o filtro "Todos", no mesmo ajuste).
