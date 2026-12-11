---
titulo: "SESSAO-76a — diário (permissões, etapa 2: testes da metade A, a operação)"
tipo: execucao
data: 2026-12-11
atualizado: 2026-12-11
tags: [plataforma, execucao, permissoes, testes]
---

# 📓 SESSAO-76a — diário

Demanda: o pedido da fila `sessao-76a-testes-operacao` (etapa 2 de 3 da [[SESSAO-76 - Permissoes Pendencias e Ambiente de Teste]]). Guia: [[SESSAO-76-como-testar]]. **Sem mudança de código:** só testar e anotar; quem conserta é a 76c.

## O que foi feito

- **Mesa:** nasceu de `sessao-76-permissoes-pendencias` (`cdd86c7`), conferida.
- **Ambiente:** `npm run teste:permissoes` subiu sozinho (app 5342, servidor 5341) e foi derrubado no fim pelo `teste:permissoes:desligar` (PIDs 4496 e 4972). Nenhum processo matado pelo nome.
- **Método** (lição [[Memoria - Testes e Validacao ao Vivo#A-320|A-320]]):
  1. Para cada uma das 12 pessoas que entram, foi feita a varredura do menu e de 16 endereços diretos.
  2. Depois veio a varredura de 76 portas com ids que não existem. Ela não serviu para a produção: [[Memoria - Testes e Validacao ao Vivo#E-425|E-425]].
  3. Então, uma segunda varredura com os cards de mentira de verdade, só com quem NÃO pode.
  4. Por fim, as ações de "pode" pela tela ou pela função da tela.
- **Resultado:** 112 linhas, com ✅ 75, ❌ 9 e ⏭️ 28. O resumo agrupado por causa está no topo da matriz da fila, `_escritorio/handoffs/sessao-76-matriz-A.md`. A cópia sem marcação do cofre ([[SESSAO-76-matriz-A]]) não foi mexida: ela é gerada.
- **Prints:** 45 na pasta de telas da sala (`sessao-76a-testes-operacao/`). As provas do console estão em `provas/`: `v-<pessoa>.json` (menu, endereços e portas), `real-res.json`, `avisos.json` e `t-*.json` (os botões de cada tela).

## Os ❌ (detalhe na matriz)

| Causa provável | Linhas |
|---|---|
| A equipe da rota (o Entregador) cria, conclui e tira parada avulsa sem a permissão | A-082, A-083, A-084 |
| O stand-by aceita quem pode "liberar peça" (o Op. Rotas pôs em stand-by) | A-043 |
| A ação sem botão ao alcance de quem pode: arquivar, desarquivar, criar avulso | A-022, A-023, A-034 |
| A caixa de comentar aparece para quem teve "comentar" tirado | A-027 |
| O aviso "peça pronta" chega só a Super e Admin | A-099 |

## Erros meus e como foram resolvidos

- **Ids que não existem não provam a recusa**: refeito com os ids reais. Ficou registrado na lição E-425.
- **O print com nome relativo caiu na raiz da mesa**, e não na pasta de telas: movido, e dali em diante o caminho foi sempre absoluto. A mesa terminou limpa.

## Rastros (ambiente local, banco na memória)

Tudo foi gravado no banco de mentira, que some ao desligar: o pedido 976021 arquivado, 976003 ocultado e recuperado, 976001 com 1 unidade liberada, 976002 em stand-by, avulsos "TESTE AGENTE…", parada avulsa, entregas, devolução e mensagem apagada. Nada tocou a produção.

## Rodada 2 (a revisão pediu as provas)

- **Ambiente:** subi de novo duas vezes. Na primeira, o app ficou na porta 5413 e foi derrubado pelos PIDs 20884 e 2428. Na segunda, ficou na 5485 e foi derrubado pelos PIDs 7808 e 12720. As duas foram desligadas pelo `teste:permissoes:desligar`.
- **`provas/r2-acoes-e-recusas.json`:** 89 chamadas, cada uma com a linha, o lado, a pessoa, a porta, o pedido e a resposta. Fecha as 28 linhas ✅ apontadas pela revisão e os ❌ A-023, A-034, A-043, A-082, A-083 e A-084. Os defeitos se repetiram:
  - o Op. Rotas põe em stand-by;
  - o Entregador cria, conclui e tira a própria parada.
- **`provas/r2-producao-pode.json`:** fecha o lado "pode" de A-004, A-006, A-012, A-015 e A-016, que também diziam só "(passou)".
- **A-007, A-008 e A-017:** o gesto foi completado pela tela, com print:
  - mover para a fila da SECC;
  - montar juntos 2 cards;
  - prioridade urgente.
- **A-023:** ganhou o print da janela de um card arquivado, aberta pelo Admin, sem botão de desarquivar.
- **A conta não mudou:** ✅ 75 · ❌ 9 · ⏭️ 28. Nenhum ✅ virou ⏭️.
