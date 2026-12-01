---
titulo: "SESSAO-65 — os EXPLAIN ×100 (arquivo de dados do diário)"
tipo: execucao
data: 2026-12-01
atualizado: 2026-12-01
tags: [execucao, sessao-65, chat, desempenho, area/chat]
---

# 📊 SESSAO-65 — EXPLAIN e tempos com volume ×100

Arquivo de dados do diário [[SESSAO-65]] (rodada 2, pedido da revisão r1). Saída **colada sem edição** do bloco "SESSAO-65 · volume ×100 e EXPLAIN" da bateria (`npm run test:banco`, PGlite em WebAssembly — bem mais lento que o Postgres de produção), rodada de 01/12/2026 (a que fechou com 2.421 ✔ e 0 ✘).

Volume: um grupo com 3.000 pessoas, o canal da empresa com 3.168, 30.001 ciências, 14.999 votos e 1.200 grupos abertos, por cima do volume da fundação (36 mil mensagens, 120 conversas).

Leitura rápida:
- Toda porta abaixo do teto largo da bateria (400 ms). As de tela ficam até ~50 ms, **menos a página do canal da empresa com 3.168 pessoas: 50–57 ms entre as rodadas** (dívida registrada no pacote: guardar a contagem de ciências por gatilho se o uso crescer).
- Membros de um grupo comum, ciências e votos saem pelas chaves. "Explorar" usa o índice parcial dos abertos.
- No grupo de 3.000 o planejador lê a tabela de participantes inteira, de propósito: o grupo é 1/4 das linhas, e a página precisa de todos para ordenar por nome.

```text
== SESSAO-65 · volume ×100 e EXPLAIN: membros, explorar, página do canal com ciência e enquete, lista ==
  volume: grupo com 3000 pessoas, canal da empresa com 3168, 30001 ciências, 14999 votos, 1.200 grupos abertos
  ⏱ membros, 1ª página (grupo de 3.000): mediana 18.3 ms (pior 20.7 ms)
  ⏱ membros com busca "volume 12": mediana 49.0 ms (pior 54.1 ms)
  ⏱ membros, página do meio (cursor): mediana 12.8 ms (pior 13.0 ms)
  ⏱ explorar grupos (1.200 abertos): mediana 5.6 ms (pior 9.9 ms)
  ⏱ explorar grupos com busca: mediana 8.4 ms (pior 11.6 ms)
  ⏱ página do canal da empresa (ciência, visto por N, enquete) — 3.000+ pessoas: mediana 57.2 ms (pior 59.4 ms)
  ⏱ quem falta (1ª página, 3.000+ no público): mediana 24.7 ms (pior 31.4 ms)
  ⏱ lista 2.0 (120+ conversas, a mesma régua da fundação): mediana 32.1 ms (pior 40.0 ms)
  ⏱ abertura do app inteira: mediana 35.1 ms (pior 38.7 ms)
  ✔ toda porta nova/alterada responde com o volume ×100 (PGlite, teto largo de 400 ms)
  --- EXPLAIN membros do grupo de 3.000 (o planejador lê a tabela: o grupo tem 1/4 de todas as linhas) ---
    Seq Scan on plt_chat_participantes x (actual time=1.570..5.774 rows=3000.00 loops=1)
      Filter: ((saiu_em IS NULL) AND (conversa_id = 1349))
      Rows Removed by Filter: 6651
      Buffers: shared hit=113
    Planning Time: 0.270 ms
    Execution Time: 8.347 ms
  --- EXPLAIN membros da conversa ---
    Index Scan using plt_chat_participantes_pkey on plt_chat_participantes x (actual time=0.049..0.082 rows=16.00 loops=1)
      Index Cond: (conversa_id = 141)
      Filter: (saiu_em IS NULL)
      Rows Removed by Filter: 2
      Index Searches: 1
      Buffers: shared hit=3
    Planning Time: 0.184 ms
    Execution Time: 0.143 ms
  --- EXPLAIN explorar grupos abertos ---
    Limit (actual time=0.104..0.127 rows=20.00 loops=1)
      Buffers: shared hit=3
      ->  Index Only Scan using plt_chat_conversas_abertas_idx on plt_chat_conversas c (actual time=0.100..0.112 rows=20.00 loops=1)
            Heap Fetches: 20
            Index Searches: 1
            Buffers: shared hit=3
    Planning Time: 0.200 ms
    Execution Time: 0.158 ms
  --- EXPLAIN ciências de um aviso ---
    Aggregate (actual time=0.126..0.130 rows=1.00 loops=1)
      Buffers: shared hit=3
      ->  Index Only Scan using plt_chat_ciencias_pkey on plt_chat_ciencias ci (actual time=0.106..0.110 rows=1.00 loops=1)
            Index Cond: (mensagem_id = 36361)
            Heap Fetches: 1
            Index Searches: 1
            Buffers: shared hit=3
    Planning Time: 0.142 ms
    Execution Time: 0.177 ms
  --- EXPLAIN votos de uma enquete ---
    GroupAggregate (actual time=0.153..0.159 rows=1.00 loops=1)
      Group Key: opcao
      Buffers: shared hit=3
      ->  Index Only Scan using plt_chat_votos_opcao_idx on plt_chat_votos v (actual time=0.109..0.118 rows=2.00 loops=1)
            Index Cond: (mensagem_id = 36357)
            Heap Fetches: 3
            Index Searches: 1
            Buffers: shared hit=3
    Planning Time: 0.227 ms
    Execution Time: 0.214 ms
  ✔ os membros de um grupo comum saem da chave (conversa, pessoa) — sem varrer a tabela
  ✔ "Explorar" anda pelo índice dos abertos (nome, id)
  ✔ as ciências de um aviso saem da chave (mensagem, pessoa)
  ✔ os votos de uma enquete saem do índice (mensagem, …)
  📦 ciências: 3808 kB para 30001 (130 B/linha) · votos: 2464 kB para 14999 (168 B/linha)
```

## Rodada 3 (revisão r2) — dívidas acima de 50 ms

- **Página do canal da empresa com 3.168 pessoas:** 50–57 ms entre as rodadas (já registrada).
- **Busca de membros num grupo de 3.000 pessoas:** 40–59 ms de mediana entre as rodadas do executor e da revisão (pior ~61 ms). Sem índice no nome sem acento — caminho no pacote do cofre, §8.
