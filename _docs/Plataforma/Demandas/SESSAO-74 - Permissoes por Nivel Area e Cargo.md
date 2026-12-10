---
titulo: "SESSAO-74 — Permissões por nível, área e cargo (a base nova)"
tipo: demanda
status: entregue no ramo
data: 2026-12-08
atualizado: 2026-12-09
tags: [plataforma, demanda, permissoes, area/acesso-usuarios]
---

# 🎯 SESSAO-74 — Permissões por nível, área e cargo (a base nova)

> Gravada pela fila do Escritório em 09/12/2026 a partir do pedido do dono (08/12/2026, 22:48, confirmado no Cowork às 23:10). É a **parte 1 de 3**: a 75 faz o modo espião e os convidados; a 76 testa tudo no navegador por área, e só então **74 + 75 + 76 sobem juntas**. Branch: `sessao-74-permissoes-niveis-areas-cargos`. O texto completo do pedido mora em `_escritorio/handoffs/sessao-74-permissoes-niveis-areas-cargos-prompt-claude-code.md`.

## O pedido do dono (texto fiel, 08/12/2026)

> *"Agora que a plataforma está crescendo de tamanho, precisamos alterar por completo a lógica de permissões dentro dela. As permissões devem ser modularizadas por tipos, setores, o que cada um/cargo pode fazer dentro do setor e coisas do tipo. Deixe centralizada em alguns tipos de hierarquia: Super admin, admin, gestor, administrativo, operador, loja, financeiro, e os cargos coloque se baseando nessa métrica principal, para que quando um novo card for adicionado ele já venha modularizado por área da empresa e nível de acesso em cada coisa. […] Super admin tem acesso a absolutamente tudo e é irrastreável para quem tem cargo mais baixo […]. Admin continua com as mesmas permissões que possui atualmente na plataforma, porém o super admin pode definir se a pessoa é admin financeira, loja e assim por diante. Um admin, quando for adicionar alguém para o sistema, nem chega a conseguir ver o nível super admin […]."*
> *"Crie as permissões numa lista modularizada por área, no estilo: Rotas > Pode confirmar entrega > Pode ver programação > Pode programar um pedido […]. Os únicos que têm controle de permissões são Super admin, admin e os gestores de cada setor; o gestor tem acesso à permissão apenas do próprio time."*
> *"Teste o funcionamento de LITERALMENTE TODAS antes de subir para produção."*

## O que é

A base nova de quem pode o quê: nível + área + cargo, um catálogo Área › Tela › Ação, um motor único no banco e na tela, as telas de Cargos e Equipe, os modos de tela, o dono invisível para quem está abaixo e a conversão das 26 contas sem ninguém perder o que usa.

## Leitura da sessão

- Mapas: [[MOC - Acesso e Usuarios]] · [[MOC - Tablet e TV]]
- Banco: [[Banco - Usuarios Acesso e Logs]]
- Decisões que mudam: [[D-091 - Tres tipos de usuario da fabrica do comercial e dos dois|D-91]] · [[D-046 - Uniao das Plataformas o Painel de Recompra vira o modulo|D-46]] · [[D-100 - O Painel admin vira Configuracoes nasce o Painel super admin|D-100]] · [[D-115 - O entregador usuario so de ROTAS a tela das entregas do dia|D-115]] · [[D-146 - Tablet 2 0 as 13 respostas provisorias da SESSAO-36|D-146]] · [[D-147 - A arrumacao para entrar em producao limpa geral PINs curtos|D-147]]
- A investigação de uso de 08/12 (só leitura no banco vivo): `_escritorio/handoffs/sessao-74-investigacao-de-uso.md`

## Critérios de aceite

- [x] Inventário de 100% das portas, políticas, regras do armário, sinais ao vivo, funções do servidor e rotas ([[SESSAO-74-inventario]]).
- [x] O guarda verde no banco e na tela.
- [x] Catálogo do código = catálogo do banco; rota, porta ou botão sem permissão reprova.
- [x] A matriz completa verde, gerada do catálogo.
- [x] "Ninguém perdeu nada" verde para as 26 contas; o que alguém ganhou, listado.
- [x] Os 7 casos da investigação, cada um num teste com o nome.
- [x] Os públicos de aviso iguais.
- [x] Hierarquia e o dono invisível provados.
- [x] Os modos de tela como antes.
- [x] As telas Cargos e permissões e a Equipe nova (prints na vitrine).
- [x] Desempenho antes × depois no handoff.
- [x] tsc, lint, vitest, build e a bateria do banco verdes.

Decisões: [[D-540 - Nivel area e cargo a base nova das permissoes|D-540]] a [[D-558 - Os acessos por acidente que saem na conversao|D-558]]. Diário: [[SESSAO-74]]. Handoff: [[handoff_2026_12_09_sessao74_permissoes]].
