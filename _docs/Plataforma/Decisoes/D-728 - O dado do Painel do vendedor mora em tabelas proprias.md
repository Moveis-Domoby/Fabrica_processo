---
id: D-728
aliases: [D-728]
titulo: "O dado do Painel do vendedor mora em quatro tabelas próprias, com gatilhos próprios"
tipo: decisao
data: 2026-12-23
status: provisoria
revisa: []
revisada_por: []
complementa: []
area: [comercial]
tags: [decisao, area/comercial, provisoria, painel-do-vendedor]
---
# D-728 · ⏳ PROVISÓRIA — O dado do Painel do vendedor mora em quatro tabelas próprias, com gatilhos próprios (23/12/2026, SESSAO-83)

⏳ Escolha da SESSAO-83 (fila, sem o dono na conversa) a partir do pedido e do design aprovado por ele em 23/12/2026, esperando a confirmação dele.

O pedido deixou escolher entre colunas novas nas vendas do Comercial ou tabela própria. A escolha: **quatro tabelas da plataforma** (`plt_vendedor_vendas` — um por pedido; `plt_vendedor_clientes` — vendedor × pessoa; `plt_vendedor_dia` — vendedor × dia; `plt_vendedor_pendentes`), exceção registrada à [[D-047 - Regra permanente nenhuma tabela nova se uma existente pode|D-47]]:

- **Nada do Comercial de hoje é tocado** (nem tabela, nem função, nem gatilho): "nenhum número das telas atuais pode mudar" fica garantido por construção — a bateria prova (os números e as funções iguais antes e depois). Colunas novas em `plt_comercial_vendas` obrigariam a recriar a maquinaria que as mantém.
- A chave é outra: o Comercial agrupa por telefone senão nome; o painel, pela pessoa (documento → telefone sem o 55 → cadastro).
- **Pela medição** (ensaio local com 60 mil pedidos e 30 mil pessoas de um vendedor): Meus clientes 22–45 ms, a janela 13 ms, Meus resultados 37 ms — as contas por vendedor × pessoa e por dia não dependem do volume do mês.
- **Gatilhos próprios** (os do Comercial só ouvem número, cliente, data, total, nome e itens): o pedido (+ situação, marcadores, vendedor), o cliente (documento, telefone, nome, bairro, cidade), o pedido excluído no Tiny e a entrega do card. Nas tabelas da integração só entram gatilhos; nenhuma coluna muda. À prova de falha: um erro vira pendente e a próxima gravação refaz.

Demanda: [[SESSAO-83 - Painel do Vendedor - Clientes e Resultados]] · handoff: [[handoff_2026_12_23_sessao83_painel_do_vendedor_clientes_e_resultados]] · diário: [[SESSAO-83]].
