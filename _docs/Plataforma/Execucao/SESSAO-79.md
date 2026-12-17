---
titulo: "SESSAO-79 — diário de execução"
tipo: execucao
data: 2026-12-10
atualizado: 2026-12-10
tags: [execucao, sessao, area/logistica-rotas, area/kanban-producao]
---

# SESSAO-79 — diário (fila do Escritório, 10/12/2026)

Demanda: [[SESSAO-79 - Programacao de Caminhao sem Pedido Esquecido]] · Handoff: [[handoff_2026_12_10_sessao79_programacao_sem_pedido_esquecido]]

## Contexto e leitura

- Mesa: worktree `sessao-79-programacao-sem-pedido-esquecido`, nascida da main `1979dec`. Número 79 livre (conferido nas branches: a 74 e a 75 vão até D-570, E-417, A-315; esta sessão usa D-571…D-579, E-418/E-419, A-316).
- **Sem acesso de leitura ao banco vivo nesta mesa** (nenhuma ferramenta da Supabase carregada): as versões "vivas" saíram da última atualização que recria cada função (regra de ouro 5). O publicador confere o corpo vivo antes de aplicar (o handoff diz como).
- Levantamento das portas que movem peça para uma etapa feito por um agente de leitura: só `plt_fn_soltar_card`, `plt_fn_card_parar`, `plt_fn_pcp_liberar`, `plt_fn_pcp_aviso`, `plt_fn_resolver_danificado` conferiam `ativa`; `plt_fn_mover_card`, `fn_automacao_acao` e a API externa (`POST /cards/:id/mover`) gravavam o fato sem olhar. O quadro (`plt_fn_quadro_setor`) só montava colunas de etapas ativas → a peça numa etapa desativada sumia do quadro e do tablet. A janela (`plt_fn_card_janela`) já lia a etapa sem filtro.

## Decisões técnicas

- **Regra única da retirada** em `plt_privado.fn_eh_retirada(text)`, sobre `pedidos.raw->>'nome_transportador'` (a integração não muda). Sem coluna nova: a lista lê do pedido a cada chamada, então trocar o transporte no Tiny entra/sai sozinho.
- A **visão `vw_pedidos_para_rota` não muda** (alimenta Rotas, PCP, Expedição, AGUARDO e o "pode programar"). O filtro entra nas portas que contam o conjunto "sem programação": candidatos, `plt_fn_programacao` (o ramo sem programação; o ramo programado ganhou `programacao_data is not null` para a retirada sem rota não voltar pelo `p_data null`), o calendário (sem rota + fora) e `plt_fn_dash_dia` ("prontos esperando rota" = a regra dos candidatos, D-268).
- Selos na **mesma leitura** da lista: `transporte`, `pronto_ha_dias`, `nao_entregue` (lateral só nas linhas da página, índice parcial novo por card). As chaves só nascem quando há (E-237).
- **Trava da etapa desativada num gatilho** (M-14) em vez de porta por porta. O gatilho deixa passar o fato cuja peça já está na etapa (nada muda de lugar).
- `plt_fn_pedido_data_entrega` virou porta fina sobre `plt_privado.fn_mudar_data_entrega` (o miolo idêntico + `p_dados` no fato) — "a mesma regra e o mesmo fato" para o "não entregue".
- `plt_fn_entrega_nao_realizada`: **drop + create** (dois parâmetros novos com padrão; deixar as duas formas daria ambiguidade na chamada pelo nome). A chamada de 3 parâmetros do site antigo segue valendo — o banco pode subir antes do site.
- "Já colocar na rota": chama `plt_fn_programar_entrega` com a marca `plt.rota_montagem` ligada (desliga o "lugar mais perto") e grava `ordem = max(pedidos e paradas da rota) + 1`.
- Aviso diário: trava `pg_advisory_xact_lock` + "já existe aviso deste tipo criado hoje (Natal)?" com índice parcial próprio. O texto separa os pedidos por "; " (o sino mostra o corpo numa linha só — visto no print).
- Relógio: `cron.schedule('plt-aviso-prontos-sem-programacao', '30 10 * * 1-6', …)` só se não existir (reaplicar não duplica).

## Arquivos

- Banco: `supabase/migrations/20261210110000_plt_programacao_sem_retirada.sql`, `20261210120000_plt_etapa_desativada.sql`, `20261210130000_plt_nao_entregue_com_data_e_aviso.sql` (gerados por roteiro de extração da versão vigente com troca conferida por contagem de ocorrências).
- Bateria: `supabase/testes/blocos/sessao-79-programacao.mjs` (ligado no fim de `testar-migrations.mjs`).
- Tela: `src/rotas/CartaoPedido.tsx`, `SelosPedidoEsquecido.tsx`, `textosPedidoEsquecido.ts`, `ModaisEntrega.tsx`, `dataCombinada.ts`, `api.ts`, `AbaProgramar.tsx`, `filtrosProgramacao.ts`; `src/notificacoes/api.ts`; `src/paginas/EntregasDoDia.tsx`, `Rotas.tsx`, `Estrutura.tsx`; `src/kanban/etapaDesativada.ts`, `componentes/QuadroKanban.tsx`, `janela/JanelaDoCard.tsx`, `janela/api.ts`. Testes: `dataCombinada.test.ts`, `SelosPedidoEsquecido.test.tsx`, `NaoEntregueComData.test.tsx`, `avisoProntos.test.ts`, `etapaDesativada.test.ts`.
- Vitrine: `vitrine-s79/` + `vite.vitrine79.config.ts` (banco local semeado com o caso do dono).

## Erros e como foram resolvidos

- Teste "sem pedido nenhum, o relógio não gera nada" falhou na bateria inteira: pedidos de outros blocos têm `raw` nulo e `raw || '{…}'` continuava nulo → o teste passou a usar `coalesce(raw, '{}')`. (A regra em produção não muda: todo pedido do Tiny tem `raw`.)
- Peça de teste duplicada na mesma vaga (`plt_cards_unidade_vaga_uq`) → `item_seq` próprio por peça.
- `cd` num comando composto mudou a pasta de trabalho para `_docs` ([[Memoria - Git Shell e Windows 2#E-418|E-418]]); `node -e` com crase/cifrão estragou um comentário e um trecho (consertados com a ferramenta de arquivo).
- Vitrine: a leitura de `plt_cards`/`pedidos` como logado volta vazia (RLS) → o card da janela vem de `plt_fn_programadas` ([[Memoria - Regras de Negocio - Producao PCP Estoque e Rotas 3#A-316|A-316]]).

## Medições

- Bateria do banco: base 3130 ✔ / 0 ✘ (antes); depois 3179 ✔ / 0 ✘ (+49 desta sessão).
- Lista "sem programação" inteira: ~6 ms por chamada no banco de teste (média de 20); o último "não entregue" do card sai por índice (`plt_eventos_nao_entregue_card_idx`). **O ensaio ×100 com volume não foi feito** (sem banco vivo nesta mesa) — fica para o publicador medir antes/depois (o handoff traz as consultas).
