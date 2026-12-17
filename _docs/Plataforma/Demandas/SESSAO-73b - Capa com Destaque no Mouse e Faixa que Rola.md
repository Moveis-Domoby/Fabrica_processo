---
titulo: "SESSAO-73b — A capa ganha destaque no mouse e a faixa da janela rola junto"
tipo: demanda
status: entregue no ramo
data: 2026-12-09
atualizado: 2026-12-09
tags: [plataforma, demanda, kanban, anexos, area/kanban-producao]
---

# 🎯 SESSAO-73b — Destaque no mouse e a faixa da capa que rola junto

> Gravada pela fila do Escritório em 09/12/2026. Ajuste da [[SESSAO-73 - Capa com a Previa do Anexo nos Cards]] (no ar desde 09/12 02:56). Branch `sessao-73b-capa-destaque-e-rolagem`, da main `01a4d47`. **Só tela:** nenhum banco, nenhuma função do servidor.

## O pedido (o dono, 09/12/2026 04:03, com dois prints do card de SECC do pedido 14094)

> "Quando colocar o cursor do mouse em cima da imagem deve dar algum destaque.
> Quando abre o card, a imagem está ficando fixa, altere isso."

## O que fazer

1. **Destaque no mouse** em toda prévia que abre o arquivo: a capa do card no quadro (computador e tablet), a faixa da janela, as miniaturas dos anexos e as opções de "trocar a capa". Escurece de leve, ícone de ampliar no canto num botão redondo, a imagem cresce ~3 % dentro da caixa, mãozinha, ~150 ms. Teclado (Tab) com o mesmo destaque e o anel de foco; movimento reduzido sem o crescimento; no toque nada fica preso; no quadro não briga com o arrasto. Um padrão só.
2. **A faixa da capa rola junto** na janela do card, no computador: vira o 1º item da coluna da esquerda, a Atividade sobe até o topo; nada escondido embaixo dela. Celular como antes. Abre no topo; trocar de card volta ao topo.

**Fora:** o PCP, o banco, as funções, o visualizador em tela cheia, a cor de fundo da faixa.

## Critérios de aceite

- [x] Mouse na capa do card: escurece, cresce, ícone de ampliar, mãozinha; sair volta ao normal.
- [x] O mesmo na faixa da janela, nas miniaturas e nas opções de "trocar a capa" (lá o ícone é o da capa — ver o handoff).
- [x] Tab até a capa: destaque e anel de foco; Enter abre o arquivo.
- [x] Toque: o destaque só existe com mouse (regra do navegador "aponta com precisão"); segurar a capa arrasta o card. ⚠️ Tablet de verdade não visto.
- [x] Movimento reduzido: a imagem não cresce.
- [x] Janela a 1280: rolar a esquerda leva a faixa embora; nada atrás dela; a conversa rola separada com a caixa de escrever no lugar.
- [x] Janela a 768 e 375: tudo rola junto.
- [x] Testes de tela; tsc, lint, vitest, build verdes.
- [x] Prints (no handoff).

## Leitura da sessão

[[MOC - Kanban e Producao]] · [[handoff_2026_12_08_sessao73_capa_dos_cards]] · [[Design - Kanban Execucao e Qualidade]]

Entrega: [[handoff_2026_12_09_sessao73b_capa_destaque_e_rolagem|handoff]] · [[SESSAO-73b|diário]].
