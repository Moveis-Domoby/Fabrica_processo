---
titulo: Diário — SESSAO-101 · O Comercial sem cancelados nem devolvidos
tipo: execucao
data: 2026-12-29
atualizado: 2026-12-29
tags: [execucao, sessao-101, area/comercial]
---

# 📓 Diário — SESSAO-101 · O Comercial sem cancelados nem devolvidos

Demanda: [[SESSAO-101 - Comercial sem Cancelados nem Devolvidos]] · handoff: [[handoff_2026_12_29_sessao101_comercial_sem_cancelados]] · mapa: [[MOC - Comercial]].
Fila do Escritório, worktree própria, ramo `sessao-101-comercial-sem-cancelados`, nascido da `origin/main` `90804f7c` (29/12 18:42, já com a 99 no ar). Número 101 livre (100 com a mesa da bolinha do setor, ainda no ramo). Nada aplicado, nada publicado.

## Leitura
Camada 1 (CLAUDE.md, Regras de Ouro), o pedido duas vezes, [[MOC - Comercial]], [[Banco - Comercial]], [[PLT - Comercial - Dicionario de Metricas]], [[PLT - Comercial - Telas]], os handoffs da 83 e da 99, as atualizações 86/87, a troca das permissões (`20261211120000`, onde mora o corpo vivo das 9 portas do Comercial), a 83 e a 99. Lições usadas: E-387 e A-360 (forma nova = nome novo), E-17/E-178 (a bateria reaplica as antigas), E-81, A-326 (a marca "RECRIADA DEPOIS DA TROCA").

## Decisões técnicas
1. **O estado na venda pronta** (coluna `estado`), preenchido por **uma função só** (`plt_privado.fn_estado_da_venda`), que o Painel do vendedor passa a chamar (`fn_vv_de` recriada do corpo vivo da 83, só a expressão trocada; `fn_vv_conferir` = 0 na bateria).
2. **Nenhuma linha sai** da venda pronta (o disparo lê todas). As contas somam só venda; cliente sem venda sai da conta de clientes; a ordem da compra só entre vendas.
3. **Forma nova = nome novo** (E-387/A-360): `fn_comercial_vendas_de`, `fn_dashboard_scorecards` e `fn_vendas_cliente` são recriadas com a forma de hoje pelas atualizações de setembro e outubro, e a 2ª rodada da bateria quebraria em "cannot change return type". Por isso: `fn_comercial_vendas_com_estado` (irmã), `plt_fn_comercial_numeros` (os números + a linha "Fora da conta", numa leitura) e `plt_fn_comercial_vendas_cliente` (o histórico com o estado). **Desvio do texto do pedido** (que falava em apagar e criar `fn_vendas_cliente` de novo): registrado no reporte e na [[D-885 - O estado mora na venda pronta e as portas de forma nova ganham nome novo|D-885]].
4. **O filtro "Situação" viaja dentro dos filtros** (`"situacao": "fora"`) — as portas antigas mantêm a assinatura; o modo "fora" tem um ramo próprio (lê pelo índice parcial dos de fora, junção com a vida do cliente opcional, filtros da vida ignorados).
5. **A reconstrução acerta só onde difere** (upsert com `where … is distinct from`): na carga, só as ~209 vendas que mudam de estado acordam o gatilho da conta da 99; depois, `fn_comercial_cat_reconstruir()` por garantia.
6. **A atualização foi montada a partir dos corpos vivos** (um roteiro de apoio, fora do git, extraiu os corpos e aplicou as trocas conferindo que cada uma acontece exatamente uma vez).

## Arquivos
- `supabase/migrations/20261229100000_plt_101_comercial_sem_cancelados.sql` (nova).
- `supabase/testes/blocos/sessao-101-comercial-sem-cancelados.mjs` (bloco novo) + a chamada em `testar-migrations.mjs`.
- `supabase/testes/testar-migrations.mjs`, bloco SESSAO-32: a régua das portas (as de setembro com outro nome) passa a ler só as vendas (`vendas_marketing_v26v`, recontada dos pedidos pela regra única); a view `vendas_marketing` e o disparo seguem comparados com a view inteira.
- `supabase/testes/ensaio-s101.mjs` (o ensaio ×100, fora da bateria).
- Tela: `src/comercial/lib/estadoVenda.tsx` (+ teste), `types.ts`, `hooks/useScorecardsData.ts`, `hooks/useCustomersPaginated.ts`, `hooks/useTopClientsData.ts`, `components/FilterBar.tsx`, `KPICards.tsx`, `Dashboard/ScorecardsRow.tsx`, `CustomerLifetimeModal.tsx`, `ItemsModal.tsx`, `paginas/PainelRecompra.tsx`.
- Cofre: a demanda, a linha na Ordem, este diário, o handoff, D-880…D-885, [[Banco - Comercial]] (bloco de 29/12), [[PLT - Comercial - Dicionario de Metricas]], [[PLT - Comercial - Telas]], o mapa do Comercial.

## Erros e como foram resolvidos
- O bloco novo errou de saída em três checagens (teste, não código): a busca por "101 D" casava os telefones (a busca também procura os dígitos do termo — comportamento de sempre); o "inativo antes de" esperado estava errado (o cliente A também cabia); e a gravação que devia refazer o pendente não mudava nada (o gatilho só acorda quando o valor muda). Corrigido o teste.
- A 1ª rodada da bateria inteira acusou 4 diferenças no bloco SESSAO-32 (porta nova × porta de setembro): esperado — as de setembro contavam os cancelados que outros blocos criaram. A régua passou a ler só as vendas (ver "Arquivos" e a lição A-430).
- Um `cd` para a pasta da mesa num comando de teste (regra 20) — sem efeito fora da mesa; os comandos seguintes voltaram a usar `npm --prefix` e caminho absoluto. Lição registrada (E-550).

## Validação
Ver o handoff (§4 e §8): bateria, lint, testes, build, o navegador com respostas de exemplo (o banco real ainda não tem a atualização) e o ensaio ×100.
