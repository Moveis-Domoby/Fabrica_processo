---
id: D-890
aliases: [D-890]
titulo: "O projeto de corte se encerra quando todos os pedidos dele se encerram"
tipo: decisao
data: 2026-12-30
status: provisoria
revisa: []
revisada_por: []
complementa: [D-800, D-805]
area: [kanban-producao, produtos]
tags: [decisao, area/kanban-producao, area/produtos, corte, provisoria]
---
# D-890 · ⏳ PROVISÓRIA — O projeto de corte se encerra quando todos os pedidos dele se encerram (30/12/2026, SESSAO-96c)

⏳ A regra foi proposta pelo Cowork e o dono mandou seguir ("cONTINUE", 30/12, 19:25); ela fica provisória até o dono conferir no galpão.

**Um pedido ligado a um projeto de corte está encerrado, nesta ordem:**
1. **tem peça viva** (card de unidade não concluído, não cancelado e não arquivado) → **aberto**, mesmo entregue — a troca e a reposição precisam de corte;
2. está **Entregue** (no Tiny, ou a entrega registrada aqui) → encerrado, selo **"Pedido entregue"**; **Cancelado** (no Tiny, excluído no Tiny ou cancelado pela plataforma — a mesma régua do PCP) → **"Pedido cancelado"**;
3. foi **liberado por completo** no PCP e não tem peça viva → **"Produção concluída"**;
4. qualquer outro caso (no PCP, liberado em parte…) → **aberto**.

**O projeto de pedido** está encerrado quando **todos** os pedidos ligados (vivos) estão. Sem pedido ligado: aberto. **Minimarcenaria** nunca encerra sozinha. A peça do modo espião não abre nem fecha projeto real, e o contrário também.

**O que muda na tela "Chapas":** o encerrado sai da lista "a cortar", da ocupação e da conta das chapas da máquina; o filtro "Mostrar também os já cortados e os de pedido encerrado" traz todos, com o selo. **Nada é marcado como cortado sozinho:** a chapa sem marca do encerrado diz "sem registro de corte" (na tela e no bloco "Corte" da janela do card). Marcar e desfazer continuam valendo, para acertar a história.

**Escolhas da sessão (provisórias):**
- Projeto com pedidos encerrados por motivos diferentes: o selo é "Pedido entregue" se algum foi entregue; senão "Produção concluída"; senão "Pedido cancelado".
- A peça de um pedido cancelado que ainda espera a decisão do destino continua contando como **viva** (o projeto fica "a cortar" até alguém decidir) — é a leitura literal da regra.
- A regra mora numa visão só do banco (`plt_privado.vw_corte_encerrado`); a lista, a próxima página, a ocupação, o detalhe e o bloco do card leem a mesma.

Demanda: [[SESSAO-96c - Chapas de Pedido Encerrado]] · handoff: [[handoff_2026_12_30_sessao96c_chapas_de_pedido_encerrado]] · diário: [[SESSAO-96c]] · banco: [[Banco - Cortes do FACTORY]] · mapas: [[MOC - Kanban e Producao]] · [[MOC - Tablet e TV]].
