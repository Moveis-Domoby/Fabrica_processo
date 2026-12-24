---
id: D-796
aliases: [D-796]
titulo: "Quem imprime as etiquetas: quem vê o card (e, pelo modelo, quem tem \"ver modelos\")"
tipo: decisao
data: 2026-12-24
status: provisoria
revisa: []
revisada_por: []
complementa: []
area: [produtos, kanban-producao]
tags: [decisao, area/produtos, area/kanban-producao, provisoria, etiqueta]
---
# D-796 · ⏳ PROVISÓRIA — Quem imprime as etiquetas: quem vê o card (e, pelo modelo, quem tem "ver modelos") (24/12/2026, SESSAO-94)

⏳ Pedido da SESSAO-94, esperando o dono. A porta das etiquetas usa a régua da janela do card (quem vê o card: o setor, o executor, os participantes, quem vê todos os quadros); o card que a pessoa não vê volta em "Sem etiqueta" como "Você não vê este card", sem o número do pedido. Pelo modelo, só com "ver modelos". ↪️ Rodada 2 (review r1): **a chave `producao.card.imprimir_etiquetas` no catálogo** ("Pode imprimir as etiquetas das peças", área Produção, tela "Dentro do card", nível operador) — os dois botões e a porta perguntam por ela, além da régua de quem vê o card. Como toda chave nova, nasce sozinha só no Admin completo e no dono; **para o galpão imprimir, a chave entra nos cargos** — ou por uma atualização de dado (pôr a chave nos cargos que já veem o quadro, esperando a resposta do dono) ou à mão, no painel de cargos. Cada impressão deixa um registro na Auditoria ("Imprimiu as etiquetas das peças": os cards ou o modelo, os pedidos, os modelos, quantas etiquetas, os que ficaram sem, os não aprovados e o papel).

Demanda: [[SESSAO-94 - Etiqueta da Peca]] · handoff: [[handoff_2026_12_24_sessao94_etiqueta_da_peca]] · diário: [[SESSAO-94]] · mapas: [[MOC - Produtos]] · [[MOC - Kanban e Producao]].
