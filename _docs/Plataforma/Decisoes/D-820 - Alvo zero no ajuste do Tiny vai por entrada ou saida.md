---
id: D-820
aliases: [D-820]
titulo: "Alvo zero no ajuste do saldo do Tiny vai por entrada ou saída, não por balanço a zero"
tipo: decisao
data: 2026-12-28
status: provisoria
revisa: []
revisada_por: []
complementa: [D-076, D-077]
area: [tiny-n8n, estoque]
tags: [decisao, area/tiny-n8n, area/estoque, provisoria]
---
# D-820 · ⏳ PROVISÓRIA — Alvo zero no ajuste do saldo do Tiny vai por entrada ou saída, não por balanço a zero (28/12/2026, SESSAO-97)

⏳ Escolha da SESSAO-97 (fila), esperando o dono. O pedido trazia duas regras que se cruzam num caso só: a tabela dizia "alvo ≥ 0 → balanço com o alvo", e o critério de aceite dizia "nenhuma quantidade zero ou negativa sai da função, em nenhum caso". Quando o saldo que o depósito precisa ter dá **exatamente zero**, o balanço sairia com quantidade zero. A sessão escolheu: **alvo positivo → balanço; alvo zero ou negativo → entrada (falta no Tiny) ou saída (sobra no Tiny) da diferença.** O número final no Tiny é o mesmo (o depósito fica em zero e o total fica igual às peças livres), e nenhuma quantidade zero sai — o mesmo tipo de recusa do "Campo quantidade inválido" não tem como voltar por esse caminho.

**Desfazer:** na leitura do saldo, trocar `if v_qtd > 0` por `if v_qtd >= 0` (volta o balanço a zero).

Demanda: [[SESSAO-97 - Saldo do Tiny Quantidade Invalida]] · handoff: [[handoff_2026_12_28_sessao97_saldo_do_tiny_quantidade_invalida]] · diário: [[SESSAO-97]] · lição: [[Memoria - Tiny n8n e Integracoes 2#E-520|E-520]] · mapa: [[MOC - Tiny e n8n]].
