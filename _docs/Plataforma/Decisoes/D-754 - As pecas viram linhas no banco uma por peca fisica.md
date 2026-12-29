---
id: D-754
aliases: [D-754]
titulo: "As peças viram linhas no banco, uma por peça física (tabela nova)"
tipo: decisao
data: 2026-12-23
status: provisoria
revisa: []
revisada_por: []
complementa: [D-718, D-047]
area: [produtos]
tags: [decisao, area/produtos, provisoria, factory]
---
# D-754 · ⏳ PROVISÓRIA — As peças viram linhas no banco, uma por peça física (tabela nova) (23/12/2026, SESSAO-93)

⏳ Pedido da SESSAO-93, esperando o dono. **D-47 conferida:** nenhuma tabela que existe serve — as "peças" de hoje (`plt_cards`) são unidades de produção de um pedido, com etapa, tempo e qualidade; os modelos (`plt_modelo_versoes`) guardam só o resumo. Nasce `plt_modelo_pecas`: uma linha por peça física, presa à versão (o número — o mesmo da forma 3D, da etiqueta e do QR —, o nome, o tipo, as medidas, o material, o veio, as fitas c1/c2/l1/l2 e a colagem), com o índice único pela versão. As peças nascem com a versão (na mesma transação de `plt_fn_modelo_receber`) e nunca mudam (a guarda vale até para a chave de serviço). As usinagens ficam no pacote guardado (na tabela, só a contagem). A ligação com os insumos do Estoque fica para depois. A linha com quantidade N (porta do FACTORY) vira N linhas (cópias 1…N, o mesmo número).

Demanda: [[SESSAO-93 - Produtos - Puxar do Factory]] · handoff: [[handoff_2026_12_23_sessao93_produtos_puxar_do_factory]] · diário: [[SESSAO-93]] · mapa: [[MOC - Produtos]].
