---
id: D-573
aliases: [D-573]
titulo: "A etapa \"ENTREGUE\" da Limpeza desativada; a etapa desativada continua visível com a peça"
tipo: decisao
data: 2026-12-10
status: provisoria
revisa: []
revisada_por: []
complementa: []
area: [kanban-producao]
tags: [decisao, area/kanban-producao, provisoria]
---
# D-573 · ⏳ PROVISÓRIA — A etapa "ENTREGUE" da Limpeza desativada; a etapa desativada continua visível com a peça (10/12/2026, SESSAO-79)

A etapa "ENTREGUE" de LIMPEZA E EMBALAGEM (que **não conclui a produção**) é **desativada, não apagada** — autorizado pelo dono em 10/12/2026 no pedido desta demanda. A história das peças que passaram por ela continua legível.

Para isso, duas garantias que valem para qualquer etapa desativada:
- **ninguém leva peça para ela** — a trava mora no banco (um gatilho, não em cada porta): a tela, o tablet, a porta de mover, as automações e a API externa são recusadas;
- **a peça que já está nela não some** — o quadro do setor mostra a coluna (só enquanto tem peça) com o aviso *"Esta etapa foi desativada: mova a peça para a etapa certa."*, a coluna não recebe card, e a janela do card mostra o mesmo aviso. A peça sai normalmente (ex.: para EXPEDIÇÃO). Vazia, a coluna some como antes.

Nenhuma peça real foi movida (a do 14096 é da logística). Demanda: [[SESSAO-79 - Programacao de Caminhao sem Pedido Esquecido]].
