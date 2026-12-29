---
id: D-796
aliases: [D-796]
titulo: "Quem imprime as etiquetas: quem vê o card (e, pelo modelo, quem tem \"ver modelos\")"
tipo: decisao
data: 2026-12-24
status: vigente
revisa: []
revisada_por: []
complementa: []
area: [produtos, kanban-producao]
tags: [decisao, area/produtos, area/kanban-producao, etiqueta]
---
# D-796 · Quem imprime as etiquetas: quem vê o card (e, pelo modelo, quem tem "ver modelos") (24/12/2026, SESSAO-94)

✅ **Vigente desde 28/12/2026, 21:32** (o dono, à pergunta "dar a permissão de imprimir etiquetas a todos os cargos que já veem o quadro dos setores — galpão, líderes, PCP e logística — e publicar as etiquetas depois da revisão": **"Sim, pode seguir"**). A atualização `20261224150000_plt_94_cargos` põe a chave em todo cargo que tem "ver o quadro dos setores dela" ou "ver o quadro de qualquer setor" (a escolha sai da permissão, não de nomes); só acrescenta; fora o Admin completo (já tem tudo), o cargo arquivado e o cargo de uma tela só (tablet, TV, entregador — [[D-608 - As contas de modo ficam com o que a tela delas abre|D-608]]); quem teve a chave tirada à mão continua sem; cada cargo mudado fica na trilha como "cargo editado". O resto desta nota vale como estava.

O pedido da SESSAO-94: A porta das etiquetas usa a régua da janela do card (quem vê o card: o setor, o executor, os participantes, quem vê todos os quadros); o card que a pessoa não vê volta em "Sem etiqueta" como "Você não vê este card", sem o número do pedido. Pelo modelo, só com "ver modelos". ↪️ Rodada 2 (review r1): **a chave `producao.card.imprimir_etiquetas` no catálogo** ("Pode imprimir as etiquetas das peças", área Produção, tela "Dentro do card", nível operador) — os dois botões e a porta perguntam por ela, além da régua de quem vê o card. Como toda chave nova, nasce sozinha só no Admin completo e no dono; **para o galpão imprimir, a chave entra nos cargos** — ou por uma atualização de dado (pôr a chave nos cargos que já veem o quadro, esperando a resposta do dono) ou à mão, no painel de cargos. Cada impressão deixa um registro na Auditoria ("Imprimiu as etiquetas das peças": os cards ou o modelo, os pedidos, os modelos, quantas etiquetas, os que ficaram sem, os não aprovados e o papel).

Demanda: [[SESSAO-94 - Etiqueta da Peca]] · handoff: [[handoff_2026_12_24_sessao94_etiqueta_da_peca]] · diário: [[SESSAO-94]] · mapas: [[MOC - Produtos]] · [[MOC - Kanban e Producao]].
