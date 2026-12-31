---
titulo: "SESSAO-96c — diário: o projeto de pedido encerrado sai da lista \"a cortar\""
tipo: execucao
data: 2026-12-30
atualizado: 2026-12-30
tags: [execucao, sessao, factory, corte, area/kanban-producao, area/tablet-tv]
---

# SESSAO-96c — diário (fila do Escritório, 30/12/2026)

Demanda: [[SESSAO-96c - Chapas de Pedido Encerrado]] · handoff: [[handoff_2026_12_30_sessao96c_chapas_de_pedido_encerrado]] · decisão: [[D-890 - O projeto de corte se encerra quando todos os pedidos dele se encerram|D-890]] ⏳ · banco: [[Banco - Cortes do FACTORY]] · origem: [[SESSAO-96 - Corte no Card]].

## Antes de codar
- Mesa: worktree `sessao-96c-chapas-de-pedido-encerrado`, nascida de `origin/main` (`eb020201`, a 96 publicada).
- Carimbo: **`20261230100000`**, depois da última da main (`20261228200000`, a 99), da 100 (`20261228210000`/`220000`) e da 101 (`20261229100000`). Nenhuma das duas recria as três portas daqui (busca nas duas mesas).
- Números: D-890 e E-560 (a maior em todas as mesas era D-885 / E-551 / A-431, na 101; deixei folga para as que estão publicando).
- **A conferência no banco vivo (só leitura) não foi feita:** esta mesa só tem a chave pública do site; a de leitura do servidor não está aqui e o modo fila proíbe procurar credencial. A leitura de "viva" saiu das atualizações e das notas do banco: a peça cancelada fica com `cancelada_em` (projeção do fato, SESSAO-48); a de troca e a de reposição são cards de unidade normais do pedido (a troca muda o `pedido_id`; a reposição nasce no pedido). O sentido da regra não mudou. Fica para o publicador conferir (handoff, seção 6).

## Decisões técnicas
- **A regra mora numa visão** (`plt_privado.vw_corte_encerrado`), não numa função: a visão é embutida na consulta (a função com `set search_path` não é — E-65), então a lista continua uma consulta só. A lista, a próxima página (a consulta do "tem mais"), a ocupação, o detalhe e o bloco do card fazem `join` nela.
- **Espião:** as peças e os cards do pedido contam só com a **mesma marca** do projeto (`espiao is not distinct from p.espiao`) — a peça do teste não abre o projeto real e vice-versa. As ligações seguem o filtro de sempre de quem olha.
- **Entregue** = a situação do Tiny normalizada (`fn_situacao_normalizada`) ou a entrega registrada aqui (`entrega_evento_id` no card do pedido, a mesma de `fn_entregue`). **Cancelado** = a régua de `fn_pedido_cancelado` (Tiny, excluído no Tiny, cancelado pela plataforma), escrita dentro da visão para respeitar a marca do espião.
- **O selo de vários pedidos:** entregue > concluída > cancelado (provisória, na D-890).
- **Tela:** o filtro passa a "Mostrar também os já cortados e os de pedido encerrado"; o selo é o `BadgeEstado` (informativo: ícone + texto), sem componente novo; "sem registro de corte" no cartão da lista, nas chapas do detalhe, na tela da chapa e no bloco "Corte" da janela. Nenhuma requisição nova: a chave `encerrado` vem nas leituras de sempre.

## Arquivos
- `supabase/migrations/20261230100000_plt_96c_chapas_encerradas.sql` — a visão e as três portas recriadas da 96.
- `supabase/testes/blocos/sessao-96c-encerrados.mjs` (+ a linha em `testar-migrations.mjs`) — os casos da demanda, a ocupação página por página, o filtro, marcar/desfazer no encerrado, nada gravado, o ensaio ×100.
- `src/kanban/corte/corte.ts` (+ teste), `api.ts`, `PainelChapas.tsx`, `BlocoCorteDoCard.tsx`.
- `vitrine-s96/bancoLocal.mjs` — quatro projetos novos na semente (0074 entregue com uma chapa marcada, 0081 produção concluída, 0083 cancelado, 0071 no PCP), números de pedido de mentira.

## Erros e como foram resolvidos
- O `prettier --write` reformatou os arquivos inteiros da tela (linhas que não eram minhas) → voltei os arquivos e reapliquei só as trocas, sem o formatador.
- O número da decisão saiu primeiro como D-813 nos comentários (de memória) → trocado por D-890 depois de olhar as mesas (E-36 de novo, em escala pequena: número não sai de memória).
- A bateria de outra mesa estava no ar às 19:24 → esperei terminar (19:43) antes de rodar a minha.

## Erros (continuação)
- A primeira bateria parou no meu bloco: duas peças de teste iguais no mesmo pedido batiam na unicidade da vaga (`plt_cards_unidade_vaga_uq`) → a peça de teste ganha o índice seguinte por pedido. Depois, o `cancelado_plataforma_em` exige o evento junto (`plt_cards_cancelado_plataforma_ck`) → o teste grava um evento e aponta para ele.
- A marca do espião não fica numa peça gravada fora de uma sessão de teste (o guarda a tira) → a prova do espião vira "não montável no banco de teste" e o bloco diz isso.
- **A primeira versão da lista dava 311 ms** no ensaio ×100 (a da 96: 33 ms no mesmo banco): o planejador repetia o CASE da regra em cada `bool_or` e a lista lia a visão três vezes → `offset 0` na conta por pedido (uma vez só) e a lista lê a regra **uma vez por chamada** (`v_fechados`), usada na página, no "tem mais" e na ocupação → 56 ms (A/B no mesmo banco, `tmp-s96c/ab.mjs` fora do repositório).

## Testes
- Bloco da 96c sozinho (`so-bloco.mjs`): verde, 38 conferências.
- Bateria inteira (20:13–20:3x): **verde** — "TUDO VERDE", permissões 207 conferências / 7.034 chamadas, espião 109, escrita 38. O tempo da lista "sem programação" da 79, que caiu na primeira rodada com o PC cheio (328 ms), passou na segunda (183 ms). Ensaio da 96c: lista p50 49 ms · p95 54 ms; filtro p95 48; 2ª página p95 41; detalhe p95 9. O bloco da 96 (que reaplica a versão antiga) dá p50 27 ms no mesmo banco.
- `npm run lint` verde · `npm test` 222 arquivos / 2.046 testes verdes · `npm run build` verde · JS inicial 208,5 KB (igual).
- Vitrine (banco local, `vite.vitrine96.config.ts`, porta 5296): prints 01–08 em `Handoffs/imagens/sessao96c/` — a lista sem os encerrados (ocupação 13 chapas: 0071, 0068, 0069 e a Minimarcenaria), com o filtro (os três selos, "1 de 4 chapas cortadas · 3 sem registro de corte" no 0074), o detalhe e a chapa do encerrado, o tablet da CNC a 1024×768 e o celular a 390.
