---
id: D-544
aliases: [D-544]
titulo: "Toda tela, botão e porta nova nasce no catálogo, com área e nível"
tipo: decisao
data: 2026-12-08
status: vigente
revisa: []
revisada_por: []
complementa: []
area: [acesso-usuarios]
tags: [decisao, area/acesso-usuarios]
---
# D-544 · Toda tela, botão e porta nova nasce no catálogo, com área e nível (08/12/2026, SESSAO-74)

O dono (08/12/2026): *"para que quando um novo card for adicionado ele já venha modularizado por área da empresa e nível de acesso em cada coisa"*.

- Toda rota declara a permissão dela (ou por que é da própria pessoa) na lista de telas; todo item de menu sai dessa lista; todo botão de ação pergunta ao motor (`<Pode>` ou `pode()`); toda porta nova do banco chama `plt_privado.fn_pode*`.
- Testes reprovam: rota sem permissão, código que não existe no catálogo, permissão que nenhuma porta usa (salvo as reservadas), e qualquer regra que volte a decidir pelo nível, pelo módulo ou pela marca de líder — no banco e na tela.

Demanda: [[SESSAO-74 - Permissoes por Nivel Area e Cargo]]. O passo a passo para a próxima sessão: [[PLT - Como Funcionam as Permissoes]].
