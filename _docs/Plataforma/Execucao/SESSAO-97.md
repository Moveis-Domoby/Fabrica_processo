---
titulo: "SESSAO-97 — diário de execução"
tipo: execucao
data: 2026-12-28
tags: [execucao, area/tiny-n8n, area/estoque]
---

# SESSAO-97 — O saldo que não chega ao Tiny ("Campo quantidade inválido") e o nome do aviso de teste

Demanda: [[SESSAO-97 - Saldo do Tiny Quantidade Invalida]] · handoff: [[handoff_2026_12_28_sessao97_saldo_do_tiny_quantidade_invalida]] · decisão: [[D-820 - Alvo zero no ajuste do Tiny vai por entrada ou saida|D-820]] · lição: [[Memoria - Tiny n8n e Integracoes 2#E-520|E-520]].

Fila do Escritório, 28/12/2026, mesa própria (worktree `sessao-97-saldo-do-tiny-quantidade-invalida`, nascida de `origin/main` = `2ffb2925`). Número 97 livre (a Ordem ia até a 95; 96 e 98 são frentes de outras mesas).

## Leitura
CLAUDE.md, Regras de Ouro, o pedido (duas vezes), a migration 76 (`20261016010000`, a última que define a leitura do saldo), a 42 (`20260930120000`: `fn_tiny_id_loja`, `fn_estoque_criar_pecas`, a fila), a de 06/11 (`20261106010000`, o aviso "Estoque de peças - teste"), a criação de `plt_webhooks` (`20260828080000`), a bateria de 30/09 (o bloco "Estoque × Tiny") e as notas do banco (`Banco - Filas e Integracoes Tiny e n8n 1`).

## O corpo vivo
A mesa não tem acesso de leitura ao banco de produção (nenhuma ferramenta do Supabase disponível na fila). A função foi recriada a partir da **migration 76**, a última no repositório que a define (`grep` em todas as migrations: 42 → 57 → 76). O handoff manda o publicador conferir o corpo vivo contra o da 76 antes de aplicar (e parar se for diferente).

## Outros caminhos que gravam saldo no Tiny
Procurei no repositório inteiro (migrations, funções do servidor, `src/`): o único que monta "tipo + quantidade" para o Tiny é `plt_fn_tiny_estoque_leitura` (o n8n só repassa o objeto `estoque`). A função de borda `tiny-v3` é um repasse de leitura (lista fixa de caminhos de consulta); nenhuma outra função monta lançamento de estoque. As versões antigas (42 e 57) têm a mesma conta, mas estão substituídas pela 76.

## A conta nova (ramo 2, "a plataforma manda")
```
alvo := saldo do depósito + (livres − total do Tiny)
alvo > 0                  → B, alvo
alvo ≤ 0, livres > total  → E, livres − total
alvo ≤ 0, livres < total  → S, total − livres
```
Desvio consciente da tabela do pedido: o alvo **zero** vai por entrada/saída e não por "balanço a zero" — o critério de aceite pede "nenhuma quantidade zero, em nenhum caso"; o Tiny termina no mesmo número ([[D-820 - Alvo zero no ajuste do Tiny vai por entrada ou saida|D-820]], provisória).

Os ramos 1 (ponto de partida) e 3 (ler) e a escolha do depósito/observações: copiados sem mudança (o `diff` contra a 76 mostra só o bloco do tipo).

## O aviso
`update public.plt_webhooks set nome = 'Estoque de peças - troca de etapa' where nome = 'Estoque de peças - teste' and 'movimentacao_etapa' = any (eventos)` — idempotente (na segunda vez não acha nada). Só o nome muda.

## Arquivos
- `supabase/migrations/20261228100000_plt_97_saldo_tiny_entrada.sql` (carimbo depois de todas as frentes abertas: 93/94 têm `20261224130000…140000`, 96 tem `20261224110000`).
- `supabase/testes/blocos/sessao-97-saldo-tiny.mjs` + a chamada no fim de `testar-migrations.mjs`.
- Cofre: a demanda, a linha na Ordem, D-820, E-520, o bloco na nota do banco, o esquema, a observação do aviso no handoff de 06/11 e nos Próximos passos.

## Comandos e resultados
- `npx tsc` ✅ · `npm run lint` ✅ · `npm run build` ✅ (JS inicial 208,7 KB, igual à main — o site não muda).
- `npm test`: 1.951 verdes, 1 falha + 1 arquivo com tempo esgotado (chat e listas de disparo) **com a bateria do banco rodando junto**; os dois arquivos sozinhos: 23/23 ✅.
- `node supabase/testes/testar-migrations.mjs` (rodada 3, a final): **3.774 ✔**, o bloco SESSAO-97 inteiro verde (os 6 casos, balanço e saída iguais, a varredura de 1.040 combinações — 842 iguais à conta de antes, 63 viram entrada, 72 com alvo zero, o aviso renomeado). **4 ✘ só de TEMPO** em blocos que esta sessão não toca (página do chat 126 ms, a lista da Programação da 79 404 ms, a abertura de Integrações p95 86 ms, Meus clientes p95 178 ms), com ~40 processos do Node de outras mesas rodando na máquina; o da 79 já falhava nas rodadas da 91 (`s91-banco-depois.log`, `s91r2-banco.log`). Nenhuma verificação de regra/dado falhou.
- Rodada 1: cortada pelo tempo limite da ferramenta (10 min). Rodada 2: a varredura falhou porque o "já igual" conclui e TIRA o produto da fila — as leituras seguintes davam "fora da fila"; corrigido pondo o produto de volta na fila antes de cada leitura da varredura.
- Provas de permissão ✅ (207 conferências, 6.950 chamadas da matriz) · espião ✅ (109) · varredura de escrita ✅ (38).
- `node scripts/cofre/verificar.mjs --gerar` e `verificar.mjs`: ✅ zero erro (24 avisos, todos de notas antigas).

## Erros e como foram resolvidos
- `node -e` com `/tmp/...` no Git Bash: o Node do Windows não enxerga o `/tmp` do Git Bash → arquivo temporário dentro da mesa, apagado depois.
- A primeira versão do bloco de teste apagava uma linha de `eventos` com `.catch()` dentro da transação — apagar evento é proibido (append-only) e o erro abortaria a transação; tirado (o caso só da fábrica não precisa: sem o depósito "Fábrica" da loja, a conta já cai no Geral).

## Rodada 2 (28/12/2026, review r1: juntar a main nova)
- A review pediu juntar `origin/main` (`3c95c82f`, a publicação da SESSAO-98 — só site e cofre, **nenhuma migration nova**) e resolver os conflitos do cofre.
- **Não feito nesta mesa:** `git merge --no-edit origin/main` foi **recusado pela permissão da ferramenta** (duas tentativas, a regra da fila proíbe merge). Não contornei por outro caminho.
- Prévia por `git merge-tree --write-tree --name-only origin/main HEAD` — conflito só em 4 notas do cofre. A receita para quem juntar:
  1. `_docs/Plataforma/Demandas/000 - ORDEM DAS SESSOES.md`: manter as duas linhas, **97º antes da 98º** (depois da 95º);
  2. `_docs/Mapas/MOC - Sessoes e Handoffs.md`: manter as duas, **98 no topo, 97 logo abaixo** (a mais nova primeiro);
  3. `_docs/Plataforma/PLT - Decisoes de Produto.md` e `PLT - Memoria de Aprendizado.md`: aceitar qualquer lado e rodar `node scripts/cofre/verificar.mjs --gerar` e `node scripts/cofre/verificar.mjs` (zero erro) — são índices gerados;
  4. depois: `npm run lint`, `npm run build`, `npm test`. A bateria do banco não precisa rodar de novo (a main não trouxe migration).
- Números não colidem (a 98 usou D-840…D-846 e A-420; esta, D-820 e E-520).
