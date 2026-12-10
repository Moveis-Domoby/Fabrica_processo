---
titulo: Handoff — 2026-12-10 — SESSAO-79 Programação de caminhão sem pedido esquecido
tipo: handoff
data: 2026-12-10
atualizado: 2026-12-10
tags: [handoff, sessao, area/logistica-rotas, area/kanban-producao]
---

# 📋 Handoff — 10/12/2026 — SESSAO-79 · Programação de caminhão sem pedido esquecido

Demanda: [[SESSAO-79 - Programacao de Caminhao sem Pedido Esquecido]] · Diário: [[SESSAO-79]] · Feita pela fila, no ramo `sessao-79-programacao-sem-pedido-esquecido` (nada aplicado nem publicado).

## 1. O que o dono pediu

10/12/2026, 03:45–03:59, a partir dos pedidos 13978, 13982, 14038 e 14096: *"Mande as correções para a fila"* — três correções para nenhum pedido pronto ficar esquecido na Programação de caminhão.

## 2. O que foi feito

- **Retirada fora da lista "sem programação"** ([[D-571 - O cliente retira e o pedido de retirada fora da lista sem programacao|D-571]]): o pedido com transporte "Retirada" ou "Retirada na …" não aparece mais na lista, nas contagens, nas cidades, nos bairros, no calendário das rotas (sem rota) nem no "prontos esperando rota" do painel do dia. "Retirada - SHAOLIM TRANSPORTES" continua sendo entrega. Programado, continua entre as programadas; Rotas do dia, PCP, Expedição e PEDIDOS EM AGUARDO não mudam.
- **Cartão que não deixa esquecer**: selo do transporte quando não é entrega própria ([[D-572 - O selo do transporte so quando nao e entrega propria|D-572]]), **"Pronto há N dias"** (vermelho com a entrega vencida) e **"Não entregue em 02/12 · motivo — 'detalhe' · combinado para 03/12"** ([[D-579 - Os selos Nao entregue em e Pronto ha N dias na lista sem programacao|D-579]]) — tudo na mesma leitura da lista.
- **A etapa "ENTREGUE" da Limpeza** ([[D-573 - A etapa ENTREGUE da Limpeza desativada e a etapa desativada continua visivel|D-573]]): desativada (não apagada) pela atualização do banco; nenhuma porta leva peça para etapa desativada (trava no banco, vale para tela, tablet, automação e API); a peça que já está nela continua no quadro e na janela do card com o aviso *"Esta etapa foi desativada: mova a peça para a etapa certa."* e sai normalmente. Em Configurações, nome de fim de linha sem concluir a produção ganha aviso ([[D-574 - O aviso de nome de fim de linha na etapa so avisa|D-574]]).
- **"Não entregue" com a data combinada** ([[D-575 - A data combinada no nao entregue|D-575]], [[D-576 - Quem marca nao entregue da a data e Ja colocar na rota e de quem programa|D-576]]): "Para quando ficou combinado?" — obrigatório na entrega reagendada, opcional nos outros, escondido no pedido cancelado; a data vira a data de entrega do pedido na plataforma (o Tiny não muda); quem programa vê "Já colocar na rota de dd/mm" (marcado): volta no mesmo caminhão e rota, no fim da ordem.
- **Aviso diário "Pedidos prontos esperando programação"** ([[D-577 - O aviso diario dos pedidos prontos esperando programacao|D-577]], [[D-578 - O que o aviso diario conta|D-578]]): 7h30 de Natal, segunda a sábado, para admin e logística (desligável); até 5 pedidos e "e mais N"; o toque abre a Programação no filtro de atrasados.

## 3. Como testar, passo a passo (depois de publicado)

1. **Rotas → Programação de caminhão → Programar.** O 14096 (retirada) não aparece; o 13978 aparece com o selo "Shaolin Transportes" e "Pronto há N dias" em vermelho. Print: ![[sessao79-01-lista-sem-programacao-computador.png]] (vitrine, celular: ![[sessao79-02-lista-sem-programacao-375.png]]).
2. **Filtro "Previsão de entrega → Atrasados"**: só os vencidos. ![[sessao79-03-filtro-atrasados-768.png]]
3. **Rotas → Entregas → um pedido de uma rota → "Não entregue"** (só olhar, sem confirmar em pedido real): escolher "Entrega reagendada" → o campo "Para quando ficou combinado?" aparece e o botão fica travado até ter a data; com a data, "Já colocar na rota de dd/mm" vem marcado (logística/admin). "Cliente cancelou o pedido" esconde o campo. ![[sessao79-05-nao-entregue-reagendada-logistica-768.png]] ![[sessao79-06-nao-entregue-ausente-data-opcional-375.png]]
4. **LIMPEZA E EMBALAGEM**: a coluna "ENTREGUE" aparece só enquanto tiver peça, com o aviso; arrastar outra peça para ela não funciona; a peça dela vai para EXPEDIÇÃO normalmente. A janela do card mostra o mesmo aviso. ![[sessao79-07-quadro-limpeza-etapa-desativada.png]] ![[sessao79-08-janela-do-card-etapa-desativada.png]] ![[sessao79-09-tablet-limpeza-etapa-desativada-768.png]]
5. **Configurações → Setores e etapas → LIMPEZA E EMBALAGEM**: digitar "Retirado pelo cliente" em "Nova etapa" mostra o aviso (sem criar). ![[sessao79-10-configuracoes-aviso-nome-fim-de-linha.png]]
6. **No dia útil seguinte, 7h30**: o sino de admin e logística traz "N pedidos prontos esperando programação"; o toque abre a lista em Atrasados. ![[sessao79-04-aviso-diario-no-sino-768.png]] (print da vitrine antes da troca do separador: hoje os pedidos saem separados por "; ").

Os prints são da **vitrine** (as telas de verdade sobre um banco local com as três atualizações e o caso do dono de mentira) — o banco de produção não tem as atualizações ainda.

## 4. Critérios de aceite

- ✅ Retirada: fora da lista, das contagens, cidades e bairros; "Retirada - SHAOLIM", "Shaolin" e "Entrega própria" ficam; trocar o transporte entra/sai; a programada continua — bateria (bloco 79, frente 1) e vitrine.
- ✅ Selo do transporte: "Shaolin Transportes" sim, "Entrega própria" não — bateria + teste de tela + vitrine.
- ✅ Etapa: a "ENTREGUE" da Limpeza desativada pela atualização (só a que não conclui); nenhuma porta move para etapa desativada (mover, soltar, fato direto, peça nova); a peça aparece no quadro e na janela com o aviso e sai; aviso de nome em Configurações — bateria + vitrine.
- ✅ Reagendada: exige data; a data muda na plataforma (o Tiny não) com o fato; "Já colocar na rota" = dia, caminhão e rota certos, fim da ordem; sem a opção / entregador → lista com data nova e selo — bateria + testes de tela + vitrine (confirmado no banco local).
- ✅ "Cliente estava ausente" sem data: como hoje + selo — bateria.
- ✅ Selos numa leitura só — a porta da lista traz tudo (vitrine: 1 chamada).
- ✅ Aviso diário: com o caso, um resumo por pessoa de logística/admin; sem caso, nada; 2× no dia não duplica; retirada fora; o toque abre Atrasados — bateria + teste de tela + vitrine. ⏳ O relógio de verdade só existe no banco real (o de teste não tem pg_cron): conferir depois de ligar.
- ✅ tsc, lint, vitest (185 arquivos / 1.498), build, bateria do banco (3.179 ✔ / 0 ✘).
- ✅ Prints no computador, 768 e 375.

## 5. Decisões

Todas ⏳ provisórias, para o dono: [[D-571 - O cliente retira e o pedido de retirada fora da lista sem programacao|D-571]] (inclui tirar a retirada do calendário e do painel do dia — escolha da sessão) · [[D-572 - O selo do transporte so quando nao e entrega propria|D-572]] · [[D-573 - A etapa ENTREGUE da Limpeza desativada e a etapa desativada continua visivel|D-573]] · [[D-574 - O aviso de nome de fim de linha na etapa so avisa|D-574]] · [[D-575 - A data combinada no nao entregue|D-575]] · [[D-576 - Quem marca nao entregue da a data e Ja colocar na rota e de quem programa|D-576]] · [[D-577 - O aviso diario dos pedidos prontos esperando programacao|D-577]] · [[D-578 - O que o aviso diario conta|D-578]] · [[D-579 - Os selos Nao entregue em e Pronto ha N dias na lista sem programacao|D-579]].

## 6. A ordem de ligar (para o publicador)

**Nunca:** confirmar "Não entregue", programar, mudar data, mover a mesa do 14096 nem marcar nada no Tiny em pedido real; **não rodar o aviso na mão** (o primeiro sai sozinho).

0. **Condições:** review aprovado; main trazida; lint, build, `npm test` e `npm run test:banco` verdes. Esta mesa **não teve leitura do banco vivo**: antes de cada atualização, conferir que o corpo vivo de cada função recriada é o da atualização de origem (`pg_get_functiondef`, comparando com o fim de linha normalizado): candidatos ← `20261125100000`; `plt_fn_programacao` ← `20261105020000`; calendário ← `20261109050000`; `plt_fn_dash_dia` ← `20261106030000`; `plt_fn_quadro_setor` ← `20261111010000`; `plt_fn_card_janela` ← `20261208100000`; `plt_fn_entrega_nao_realizada` ← `20261022020000`; `plt_fn_pedido_data_entrega` ← `20261027040000`; `fn_avisos_catalogo` ← `20261201100000`. Diferente → parar (alguém mexeu depois).
   - ✅ conferido pela fila em 10/12/2026 05:10: os 9 corpos vivos batem com a origem (o de `plt_fn_programacao` é o de `20261105020000`); lint, build, 1.498 testes e a bateria do banco verdes.
1. **Banco — `20261210110000_plt_programacao_sem_retirada.sql`** (`--so`). **Dados: nenhum** (funções e um índice).
   - Antes (anotar): `select r->>'total_geral', r->'contagens' from (select public.plt_fn_programacao_candidatos(null,null,null,null,null,'numero',200) r) x` como admin; a lista de números; `select count(*) from plt_eventos where tipo = 'entrega_nao_realizada'`.
   - Depois: o 14096 (hoje a única retirada) **saiu**; os prontos que a logística ainda não programou continuam (de madrugada: 13978, 13982, 14038); o 13978 com `transporte = 'Shaolin Transportes'`; total_geral = antes − (retiradas sem programação). `to_regprocedure('plt_privado.fn_eh_retirada(text)')` não nulo; `has_function_privilege('authenticated','plt_privado.fn_eh_retirada(text)','execute')` → false; o índice `plt_eventos_nao_entregue_card_idx` existe. Medir `explain analyze` da lista ≤ 50 ms.
   - ✅ ligado pela fila em 10/12/2026 ~05:08: total 11 → 10, o 14096 saiu; 13978 (Shaolin Transportes), 13982 e 14038 continuam; a função nova existe sem execute para `authenticated`; o índice existe. A medida do tempo da lista não foi feita (a consulta só de leitura não mede).
2. **Banco — `20261210120000_plt_etapa_desativada.sql`** (`--so`). **Dados: UMA linha de configuração** — `plt_etapas.ativa = false` na "ENTREGUE" de LIMPEZA E EMBALAGEM que não conclui a produção (id 30 hoje). **Autorizado pelo dono em 10/12/2026**, no pedido desta demanda ("Desative (não apague) … Autorizado pelo dono em 10/12"). Nenhuma peça é movida; nenhum fato é gravado ou apagado.
   - Antes: `select id, nome, ativa, conclui_producao from plt_etapas where id = 30` → ENTREGUE, true, false; `select id, pedido_id from plt_cards where etapa_atual_id = 30 and arquivado_em is null` (a mesa do 14096, se ainda estiver).
   - Depois: id 30 com `ativa = false`; o gatilho `plt_eventos_validar_etapa_ativa` existe em `plt_eventos`; `plt_fn_quadro_setor(<id da Limpeza>)` traz a etapa 30 com `ativa: false` e a mesa na coluna (se ainda estiver nela); as outras etapas do setor intactas.
   - ✅ ligado pela fila em 10/12/2026 ~05:11 (antes: ENTREGUE ativa, não conclui; mesa 14543402 nela): id 30 desativada, gatilho criado, a mesa segue na coluna 30 do quadro da Limpeza, as outras 6 etapas intactas.
3. **Banco — `20261210130000_plt_nao_entregue_com_data_e_aviso.sql`** (`--so`). **Dados: nenhum** (funções, catálogo, índice e o relógio).
   - Depois: `plt_fn_entrega_nao_realizada` com **uma** forma, `(bigint, bigint, text, date, boolean)`, execute para `authenticated`, não para `anon`; `plt_fn_pedido_data_entrega(bigint,date,boolean)` igual de fora; `select * from plt_privado.fn_avisos_catalogo() where tipo = 'prontos_sem_programacao'` → 1 linha (expedicao, logistica); `select jobname, schedule, active from cron.job where jobname = 'plt-aviso-prontos-sem-programacao'` → `30 10 * * 1-6`, ativo; a varredura das funções de regra (§6 do [[handoff_2026_12_03_sessao69_chat_correcoes_do_teste|handoff da 69]]) → 0 linhas.
   - ✅ ligado pela fila em 10/12/2026 ~05:13: uma forma só (5 argumentos; authenticated sim, anon não); data de entrega igual; o tipo novo no catálogo (expedição, logística); relógio `30 10 * * 1-6` ativo; varredura da 69 → 0 linhas.
4. **Funções do servidor:** nenhuma.
5. **Site** (main), depois do banco. Conferência no ar, só olhar: Programação de caminhão com os selos; a janela de "não entregue" com o campo da data; o quadro da Limpeza. **Sem confirmar nada.**
6. **Para voltar:** as funções antigas estão nas atualizações de origem (item 0); a etapa volta com `update plt_etapas set ativa = true where id = 30` (só com o dono); o relógio sai com `cron.unschedule('plt-aviso-prontos-sem-programacao')`.

## 7. Desempenho

- A lista "sem programação" continua 1 requisição (os selos vêm nela; o último "não entregue" por lateral só nas linhas da página, pelo índice parcial novo). ~6 ms por chamada no banco de teste. **⏳ Ensaio ×100 com volume não feito** (sem banco vivo nesta mesa) — o publicador mede no item 1.
- O gatilho novo em `plt_eventos` lê uma etapa e um card pela chave, só em fato de chegada com etapa.
- O aviso diário: 1 consulta por dia (relógio do banco), trava + índice parcial; nada na tela. Nenhum relógio buscando dado, nenhum `postgres_changes`.
- Pacote: entrada `index` 174,2 KB comprimido (o mesmo pedaço de antes; as telas tocadas seguem nos pedaços delas).

## 8. Para a sessão de permissões (76): o que entra no catálogo e no filtro do espião

| O quê | Onde | Quem pode hoje |
|---|---|---|
| Selos da lista (transporte, pronto há N dias, não entregue) | Rotas → Programação → Programar (porta `plt_fn_programacao_candidatos`) | logística/admin (`fn_pode_ver_expedicao`) |
| Campo "Para quando ficou combinado?" na janela "Não entregue" | Entregas do dia, Rotas → Entregas (porta `plt_fn_entrega_nao_realizada`) | quem marca não entregue (`fn_pode_mexer_entrega`) |
| "Já colocar na rota de dd/mm" | a mesma janela | logística/admin (`fn_pode_ver_expedicao`) |
| Aviso de etapa desativada (coluna e janela) | quadro do setor, tablet, janela do card | quem vê o quadro |
| Aviso de nome de fim de linha | Configurações → Setores e etapas | quem gere etapas |
| Relógio `plt-aviso-prontos-sem-programacao` (7h30, seg–sáb) | banco | máquina — o resumo **nunca pode contar nem avisar linha marcada** pelo espião: quando a 76 chegar, a regra do aviso (`fn_avisar_prontos_sem_programacao`) precisa do filtro dela |
| Aviso "Pedidos prontos esperando programação" | sino (tipo `prontos_sem_programacao`) | admin + logística |

## 9. O cofre

Demanda, diário, 9 decisões provisórias, [[Memoria - Git Shell e Windows 2#E-418|E-418]], [[Memoria - Regras de Negocio - Producao PCP Estoque e Rotas 3#E-419|E-419]], [[Memoria - Regras de Negocio - Producao PCP Estoque e Rotas 3#A-316|A-316]], blocos novos em [[Banco - Logistica ROTAS e Entregas 2]] e [[Banco - Setores Etapas e Execucao]], o esquema anotado (34–36), a ordem das sessões e os mapas. Verificador (`--gerar` e depois sem nada): **✅ zero erro** (14 avisos, todos de notas antigas). Leitura da demanda: 123,2 KB (meta 150).

## 10. Ficou pendente

- **Ideia para depois:** o botão **"Cliente retirou"** na Expedição — fechar a retirada pela plataforma e mandar "Entregue" ao Tiny pela fila de saída que já existe.
- Os motivos "Entrega reagendada" e "Cliente cancelou o pedido" são reconhecidos pelo texto: renomear em Configurações desliga a regra da data (vira opcional).
- O 14096 e os três prontos atrasados continuam com a logística (nada foi mexido).
- Ensaio ×100 no banco real (item 1 do §6).
