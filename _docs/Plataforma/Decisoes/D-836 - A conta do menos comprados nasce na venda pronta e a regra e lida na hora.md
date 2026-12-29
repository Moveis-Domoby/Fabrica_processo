---
id: D-836
aliases: [D-836]
titulo: "A conta do \"Menos comprados\" nasce na venda pronta, e a regra do catálogo é lida na hora"
tipo: decisao
data: 2026-12-28
status: provisoria
revisa: []
revisada_por: []
complementa: [D-831]
area: [comercial]
tags: [decisao, area/comercial, dashboard, provisoria]
---
# D-836 · ⏳ PROVISÓRIA — A conta do "Menos comprados" nasce na venda pronta, e a regra do catálogo é lida na hora (28/12/2026, SESSAO-99)

⏳ Escolha técnica da SESSAO-99. **Onde nasce:** um gatilho novo na venda pronta do Comercial (a mesma que alimenta o quadro de hoje) — a base é a mesma por construção: os mesmos pedidos (sem o excluído no Tiny), a mesma data, a mesma contagem por vezes; pedido novo, alterado, com item trocado, excluído ou apagado refaz a conta dele; à prova de falha (o erro vira pendente e a próxima gravação refaz; nunca derruba o pedido do Tiny nem a venda pronta). **O que guarda (3 tabelas novas + pendentes):** um item por linha com o código (o desfazer exato e a "última venda" certa quando a mais recente some); a conta por (mês, código, nome) com a linha do período inteiro; e a conta por (mês, código) só do que não é personalizado — o catálogo não cresce com os pedidos, então "Só catálogo" e "Não vendeu nada" leem poucas linhas mesmo com o rabo de nomes únicos crescendo. **A regra:** aplicada na leitura, com o cadastro de hoje. **A página:** por deslocamento, 30 por vez, teto 100 — a lista é uma agregação calculada inteira a cada chamada (o cursor não economiza). A primeira página pode vir maior: a lixeira pede de novo só ela, do tamanho que estava na tela.

**Por que não uma tabela só (D-47):** a conta antiga dos itens por mês não tem o código e não pode mudar (o filtro do Painel de recompra e a sazonalidade vivem dela); a venda pronta também não tem o código. **Desfazer:** apagar o gatilho e as tabelas novas; nada antigo depende delas.

Demanda: [[SESSAO-99 - Menos Comprados So com o Catalogo]] · handoff: [[handoff_2026_12_28_sessao99_menos_comprados_so_catalogo]] · diário: [[SESSAO-99]] · mapa: [[MOC - Comercial]].
