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
- A 1ª rodada da bateria inteira acusou 4 diferenças no bloco SESSAO-32 (porta nova × porta de setembro): esperado — as de setembro contavam os cancelados que outros blocos criaram. A régua passou a ler só as vendas (ver "Arquivos" e a lição A-431).
- Um `cd` para a pasta da mesa num comando de teste (regra 20) — sem efeito fora da mesa; os comandos seguintes voltaram a usar `npm --prefix` e caminho absoluto. Lição registrada (E-550).

## Validação
- `tsc -b` limpo; `npm run lint` limpo; `vitest` 218 arquivos / 1.991 testes verdes (5 novos em `estadoVenda.test.tsx`); `npm run build` ok, JS inicial 208,3 KB (Dashboard comercial 17,6 KB, Painel de recompra 18,3 KB comprimidos).
- `test:banco` verde na 5ª rodada: bateria 4.268 conferências (bloco SESSAO-101 com 49), permissões 207, espião 109, varredura de escrita 38. Rodadas anteriores: (1–2) o bloco SESSAO-32 com a régua antiga; (3) a régua ainda errada por causa do E-551 + o bloco 99 reaplicando a 99 por cima da 101 (corrigido: reaplica as posteriores na ordem, antes da foto de "antes" e depois); (4) a prova das permissões recusou `fn_tem_modulo` numa porta nova → `fn_pode('comercial.recompra.ver')`, o mesmo que ela pergunta. Em duas rodadas, blocos antigos de TEMPO (vagas da logística, dia do vendedor) passaram do teto — outra mesa rodava a mesma bateria ao mesmo tempo; nada desta sessão toca neles; a rodada final passou inteira.
- Ensaio ×100 (`node supabase/testes/ensaio-s101.mjs`): ver a dívida em [[PLT - Lei de Desempenho - Dividas e Andamento 4]] (os de fora de um mês 14–17 ms pelo índice; o período inteiro dos caminhos de antes 0,5–1,0 s no PGlite — medir em produção).
- Navegador (porta 5171, usuário de teste): Painel de recompra (Vendas e "Cancelados e devolvidos", a pergunta de "Nova lista" — fechada em "Voltar", nada criado), histórico de vida com os selos, Dashboard com a linha "Fora da conta", a 1440 e a 375. As portas do Comercial responderam com **dados de exemplo** (interceptadas no navegador): o banco real ainda não tem a atualização e os prints não podem mostrar faturamento de verdade.

## Continuação — 30/12/2026 (a fila caiu depois do reporte; "Continue")
- O trabalho de 29/12 estava inteiro e commitado; o job caiu depois do reporte (o PC desligou ou a fila parou), sem revisão. Nada a refazer.
- A `origin/main` andou (a SESSAO-94 no ar com três atualizações de 24/12, e as decisões da variável de data confirmadas): trazida para o ramo por merge. Conflitos só nos índices gerados do cofre (decisões, lições, mapa do Comercial) → o nosso lado + `verificar.mjs --gerar`. Nenhuma das três atualizações da 94 toca o Comercial; a numeração D-880…D-885, E-550/E-551, A-430 continua livre (30/12: a A-430 foi usada pela SESSAO-96 no mesmo dia; a nossa virou A-431 na junção da publicação).
- A 94 trouxe uma dependência nova (o gerador de QR das etiquetas): `npm install` na mesa (o arquivo de travas já a trazia).
- Portão de novo: `tsc` ✅ · lint ✅ · `vitest` 219 arquivos / 2.003 ✅ · build ✅ (JS inicial 208,4 KB) · `test:banco` ✅ na 2ª rodada (bateria 4.303, permissões 207 / 7.094 chamadas, espião 109, varredura 38). A 1ª rodada teve só o teste de TEMPO da lista das vagas da logística em 52 ms (teto 50), com outra mesa rodando a mesma bateria ao mesmo tempo; esperei a outra terminar e rodei sozinho.
- Telas do Comercial: nenhuma mudança desde a validação de 29/12 (o merge não tocou `src/comercial`).

## Publicação — 30/12/2026 (fila)
- A main andou de novo (a SESSAO-96 no ar): juntada. Conflitos no cofre: os três índices gerados (a versão da main + `--gerar`) e a nota de lições do banco — **a 96 usou a A-430 no mesmo dia; a desta sessão virou A-431** (handoff e este diário corrigidos). As atualizações da 96 não tocam o Comercial.
- Portão com a main nova: lint ✅, build ✅ (JS inicial 208,5 KB), `npm test` 223 arquivos / 2.049 ✅, `test:banco` ✅ (tudo verde; permissões 207 / 7.119 chamadas, espião 109, varredura 38).
- Banco: a atualização ligada em 30/12 19:44 com o dado autorizado pelo dono em 29/12 18:41. As conferências de antes e de depois e as medidas de tempo estão no handoff (§6). A dívida do período inteiro foi fechada (tudo abaixo de 100 ms no real).
- Depois, no detalhe: as três conferências 0; Painel do vendedor por mês e estado 0 diferença; as duas impressões do disparo **iguais** às de antes; as duas portas novas fechadas para visitante; Dashboard = Painel em dezembro (233 pedidos, R$ 233.363,60, 220 clientes, 68 recorrentes; fora: 10 cancelados, R$ 6.739); vendas + fora = o total de antes em todos os meses (dezembro: +1 pedido de R$ 10.500 criado às 19:29, entre o antes e o depois); agosto a novembro iguais à conferência de 28/12; clientes 4.689 → 4.542, recorrentes 967 → 933; todo o período: 5.965 vendas, 199 cancelados (R$ 143.512,45), 12 devolvidos (R$ 7.150). Tempo no real: números do mês 12 ms, do período inteiro 9 ms; clientes do período inteiro 79 ms; "Cancelados e devolvidos" do período inteiro 64 ms, do mês 8 ms. Ganhos de campanha que depois foram cancelados: **0**.
