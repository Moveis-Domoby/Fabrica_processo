---
titulo: Handoff — 2026-12-29 — SESSAO-101 · O Comercial sem cancelados nem devolvidos
tipo: handoff
data: 2026-12-29
atualizado: 2026-12-29
tags: [handoff, sessao, sessao-101, area/comercial]
---

# 📋 Handoff — 29/12/2026 — SESSAO-101 · O Comercial sem cancelados nem devolvidos

Demanda: [[SESSAO-101 - Comercial sem Cancelados nem Devolvidos]] · diário: [[SESSAO-101]] · mapa: [[MOC - Comercial]]. Feita pela fila no ramo `sessao-101-comercial-sem-cancelados` (da main `90804f7c`, já com a 99). **Nada aplicado, nada publicado.**

## 1. O que o dono pediu
09/12 (regra): "venda é tudo o que não foi cancelado nem devolvido; cancelados e devolvidos vão para um filtro à parte, e a visão padrão do Comercial fica sem eles". 28/12 23:46: "sim" (tirar do Dashboard comercial inteiro). 29/12 18:41: "Sim, mande" (recalculando os totais do Dashboard e do Painel de recompra).

## 2. O que foi feito
- **Dashboard comercial:** todos os quadros contam só venda (números, faturamento, sazonalidade, mais e menos comprados, recompradores, recordes, frequência, tempo entre compras). Sob os números do topo, a linha **"Fora da conta: N cancelados (R$ X) e N devolvidos (R$ Y)"**, do mesmo período, vinda na mesma leitura.
- **Painel de recompra:** os mesmos números (Dashboard e Painel dão o mesmo no mesmo período). Filtro novo **"Situação"**: **Vendas** (o padrão) · **Cancelados e devolvidos** — mostra quem cancelou ou devolveu no período, inclusive quem nunca teve venda ("Total Vida" pode ser 0). Nesse modo, quantidade de compras, inativo, tempo de recompra e gasto ficam desligados, com a explicação; período, busca e item continuam valendo. **"Nova lista"** nesse modo pergunta antes: "Criar a lista mesmo assim?".
- **Histórico do cliente** (Histórico de vida e Itens do período): os cancelados e devolvidos continuam aparecendo, com o selo "Cancelado" ou "Devolvido" e o valor riscado, e não somam nos totais. "Top Produtos" dos recordes conta só venda.
- **Banco:** a venda pronta sabe se vale (nenhuma linha sai — o disparo continua vendo todos os pedidos); as contas prontas somam só venda; o gatilho ouve a situação e os marcadores (cancelou → sai na hora; voltou atrás → entra de novo; à prova de falha); a regra é escrita uma vez só, dividida com o Painel do vendedor. Detalhe: [[Banco - Comercial]] (bloco de 29/12) e [[SESSAO-101]].

## 3. Como testar, passo a passo (depois de publicado)
1. **Comercial › Dashboard**, cards em "1 mês": embaixo dos seis números aparece "Fora da conta: … cancelados (R$ …) e … devolvidos (R$ …)". Troque para "Tudo" e "3 meses": a linha acompanha.
2. **Comercial › Painel de recompra**, "Do mês" no mesmo mês: Total Pedidos, Faturamento, Clientes e Recorrentes iguais aos do Dashboard em "Personalizado" com o mesmo mês.
3. No Painel, **Situação → Cancelados e devolvidos**: aparece "Mostrando os cancelados e devolvidos do período…", os filtros Qtd. compras, Inativo antes de, Tempo de recompra e Gasto ficam apagados; a tabela lista quem cancelou ou devolveu (alguém com "Total Vida" 0, se houver). Combine com a busca e com um item.
4. Toque "Listas", marque um cliente e "Nova lista": aparece "Criar a lista mesmo assim?". Toque **Voltar** (não crie).
5. Volte para **Vendas**: tudo como antes, os filtros religados.
6. Toque o número de "Total Vida" de um cliente que teve cancelado: na linha do tempo, o pedido aparece com o selo "Cancelado" e o valor riscado; os totais do topo da janela não o somam, e uma frase diz quantos ficaram fora.

## 4. Critérios de aceite
| Critério | Situação |
|---|---|
| Dashboard e Painel, no mesmo período: mesmos pedidos, faturamento, clientes e recorrentes | ✅ bateria (três períodos; o jeito do Dashboard e o do Painel, e a porta de sempre) |
| Números batem com a conferência de 28/12 (o banco anda: explicar com consulta) | ⏳ publicador (§6, passo 3 — o banco real só tem os números depois de ligar) |
| Vendas + cancelados + devolvidos = o total de antes, em pedidos e valor, em três períodos | ✅ bateria; no real: §6 passo 3 |
| Todos os meses batem com o Painel do vendedor por estado | ✅ bateria; no real: §6 passo 3 |
| Bateria inventada: cancelar, devolver, voltar atrás, os dois juntos, excluir no Tiny, trocar item de cancelado, única compra cancelada | ✅ bloco "SESSAO-101" (cada passo conferido contra a recontagem) |
| "Situação" lista quem só teve cancelado, combina com período, busca e item | ✅ bateria + tela (com respostas de exemplo) |
| Os outros filtros do Painel, um a um e juntos | ✅ bateria (8 combinações) |
| Histórico com o selo, totais sem os de fora | ✅ tela (respostas de exemplo) + bateria (a porta traz o estado) |
| As duas portas do disparo idênticas antes e depois | ✅ bateria (corpo intocado; o cancelado continua aparecendo nelas); no real: impressão digital do §6 |
| Nenhuma leitura a mais na abertura; p95 ≤ 50 ms no ×100 | ✅ nenhuma leitura a mais (a dos números foi trocada pela porta nova). p95: ver §7 |
| `tsc`, lint, testes, build, `test:banco`; verificador zero erro | ver §8 |
| Navegador com o usuário de teste, sem criar lista nem disparar; prints a 1440 e a 375 | ✅ com respostas de exemplo das portas do Comercial (o banco real ainda não tem a atualização, e os prints não podem mostrar faturamento de verdade) |

## 5. Decisões
Do dono: [[D-880 - Venda e o que nao foi cancelado nem devolvido e o Comercial inteiro fica sem eles|D-880]]. ⏳ Provisórias: [[D-881 - No Dashboard os de fora aparecem numa linha e o filtro fica no Painel de recompra|D-881]] (linha no Dashboard, filtro no Painel) · [[D-882 - O historico do cliente mostra os de fora com selo sem somar|D-882]] (selo sem somar) · [[D-883 - Em Cancelados e devolvidos os filtros da vida do cliente ficam desligados|D-883]] (filtros da vida desligados) · [[D-884 - O disparo continua vendo todos os pedidos|D-884]] (o disparo vê tudo) · [[D-885 - O estado mora na venda pronta e as portas de forma nova ganham nome novo|D-885]] (técnica: duas portas novas em vez de recriar as antigas com forma nova).

## 6. A ordem de ligar (publicador)
**De dia também** (liberação do dono de 29/12 17:01), **menos entre 18h e 18h40**. Antes: traga a main mais nova para o ramo e rode o portão de novo. **Ordem: banco → site.** Nenhuma função do servidor. **O site de hoje funciona com o banco novo** (as portas antigas mantêm a forma; só passam a contar venda); o site novo precisa do banco novo.

**Dado autorizado:** marcar o estado em cada venda pronta e recalcular as contas prontas do Comercial (mês, itens do mês, clientes, ordem da compra e a conta do "Menos comprados") — **autorizado pelo dono em 29/12/2026 18:41** ("Sim, mande", à pergunta "posso mandar para a fila o Comercial sem cancelados nem devolvidos, recalculando os totais do Dashboard comercial e do Painel de recompra?"). Nada em `pedidos`, `clientes`, `pedido_itens`, listas de disparo ou contas do Painel do vendedor muda.

**Passo 1 — antes (só leitura; guarde tudo):** ✅ feito pela fila em 30/12/2026 19:20.
```sql
-- (a) o total de antes por mês (hoje a conta do mês soma tudo)
select mes, pedidos, receita from public.plt_comercial_mes order by mes;
select count(*) clientes, count(*) filter (where pedidos_vida >= 2) recorrentes from public.plt_comercial_clientes;
-- (b) as duas portas do disparo (impressão digital)
select md5(string_agg(x::text, '|' order by x::text)) disparo_pedidos
  from (select l.id lista, d.* from public.listas_disparo l cross join lateral public.plt_fn_disparo_pedidos(l.id) d) x;
select md5(string_agg(x::text, '|' order by x::text)) disparo_ganho
  from (select m.id, v.* from public.listas_disparo_membros m
         cross join lateral public.fn_vendas_disparo_por_telefone(
           case when length(regexp_replace(m.telefone, '\D', '', 'g')) > 11 and regexp_replace(m.telefone, '\D', '', 'g') like '55%'
                then substring(regexp_replace(m.telefone, '\D', '', 'g') from 3) else regexp_replace(m.telefone, '\D', '', 'g') end,
           '2000-01-01', '2100-01-01') v) x;
```
**Passo 2 — banco:** ✅ ligado pela fila em 30/12/2026 19:44. Aplicar só `20261229100000_plt_101_comercial_sem_cancelados.sql` (`--so`). Trava curta (`lock_timeout` 5 s) no gatilho de `pedidos`; se não sair, espere e tente de novo. A carga é a das ~6 mil vendas.

**Passo 3 — depois (só leitura):** ✅ conferido pela fila em 30/12/2026 19:45–19:55: tudo bateu (o disparo igual; agosto a novembro = 28/12; < 100 ms no real; 0 ganho depois cancelado): [[SESSAO-101]], "Publicação".
```sql
select * from plt_privado.fn_comercial_conferir();      -- tudo 0
select * from plt_privado.fn_comercial_cat_conferir();  -- tudo 0
select plt_privado.fn_vv_conferir();                    -- tudo 0 (Painel do vendedor com a regra única)
-- vendas + cancelados + devolvidos = o total de antes (compare "total"/"valor_total" com o passo 1a, mês a mês;
-- "vendas" tem de ser igual a plt_comercial_mes.pedidos)
select mes, count(*) filter (where estado = 'venda') vendas, count(*) filter (where estado = 'cancelado') cancelados,
       count(*) filter (where estado = 'devolvido') devolvidos, count(*) total, sum(valor_pedido) valor_total,
       sum(valor_pedido) filter (where estado = 'venda') valor_vendas
  from public.plt_comercial_vendas where mes is not null group by mes order by mes;
-- o Painel do vendedor por mês e estado (0 linhas = bate)
with c as (select mes, estado, count(*) n from public.plt_comercial_vendas where mes is not null group by 1, 2),
     v as (select to_char(data, 'YYYY-MM') mes, estado, count(*) n from public.plt_vendedor_vendas where data is not null group by 1, 2)
select * from c full join v using (mes, estado) where c.n is distinct from v.n;
-- Dashboard × Painel no mesmo mês (os dois jeitos de mandar o período dão o mesmo) + a linha "Fora da conta"
select public.plt_fn_comercial_numeros('{"dateFilter":"specificMonth","specificMonth":"2026-12"}'),
       public.plt_fn_comercial_numeros('{"dateFilter":"custom","customDateStart":"2026-12-01T03:00:00Z","customDateEnd":"2027-01-01T02:59:59Z"}');
select count(*) clientes, count(*) filter (where pedidos_vida >= 2) recorrentes from public.plt_comercial_clientes;
-- nada executável por visitante
select has_function_privilege('anon', 'public.plt_fn_comercial_numeros(jsonb)', 'execute'),
       has_function_privilege('anon', 'public.plt_fn_comercial_vendas_cliente(text[],text,text)', 'execute');  -- false, false
```
- As duas impressões do disparo (passo 1b): **iguais**.
- A conferência de 28/12 (arquivo fora do git, `_escritorio/handoffs/sessao-101-anexos/conferencia.md`): os meses e "todo o período" devem bater em pedidos, cancelados, devolvidos e faturamento; o que mudou desde 28/12 23:50 se explica com a consulta mês a mês acima (pedidos novos de 29/12, mudança de situação).
- O tempo: `explain (analyze, buffers)` de `plt_fn_comercial_numeros` (mês e `{"dateFilter":"all"}`), de `fn_filter_customers` com `{"dateFilter":"all","situacao":"fora"}` e do mês com `"situacao":"fora"` — esperado poucos ms (os de fora saem pelo índice próprio).
- **Ganhos de campanha que depois foram cancelados** (só registrar, nada muda — aproximação pelo telefone e pela janela do resultado):
```sql
select count(*) from public.listas_disparo_membros m
 where m.status = 'ganho'
   and exists (select 1 from public.plt_comercial_vendas v where v.telefone_normalizado = regexp_replace(regexp_replace(m.telefone, '\D', '', 'g'), '^55(?=\d{10,11}$)', '')
                 and v.data_compra >= m.data_envio and v.estado <> 'venda')
   and not exists (select 1 from public.plt_comercial_vendas v where v.telefone_normalizado = regexp_replace(regexp_replace(m.telefone, '\D', '', 'g'), '^55(?=\d{10,11}$)', '')
                 and v.data_compra >= m.data_envio and v.data_compra <= coalesce(m.data_resultado, m.prazo_resultado_limite, now()) and v.estado = 'venda');
```
**Passo 4 — site:** subir o ramo. Conferência no ar (só leitura): os passos 1, 2, 3, 5 e 6 do §3 (sem criar lista).

**Se precisar voltar:** reaplicar a troca das permissões só para as 9 portas não basta (a conta mudou); o caminho é uma atualização que recrie as funções da tela pronta e as portas com os corpos de antes e rode a reconstrução — a coluna nova pode ficar.

## 7. Desempenho
- **Rede:** nenhuma leitura a mais na abertura das duas telas (a dos números trocou de porta, na mesma leitura); o histórico continua com uma leitura por janela. Nenhum relógio, nenhum `postgres_changes`.
- **Pacote:** JS inicial **208,3 KB** (antes 208,7; a casca não mudou); pedaço do Dashboard comercial 17,6 KB, do Painel de recompra 18,3 KB comprimidos.
- **Ensaio ×100** (`node supabase/testes/ensaio-s101.mjs`, banco local PGlite, 614 mil vendas, 21 mil de fora): os de fora de um mês **14–17 ms** (pelo índice próprio); histórico de um cliente 4 ms; números de um mês 170–245 ms; clientes de um mês 320 ms; período inteiro: números 550 ms, clientes 1,0 s, "Cancelados e devolvidos" 0,6 s (caminhos de antes + um filtro). O PGlite é várias vezes mais lento que o Postgres; **a medida que vale é a do §6 passo 3**. Dívida registrada em [[PLT - Lei de Desempenho - Dividas e Andamento 4]].

## 8. O cofre e os testes
Demanda, linha na Ordem, diário, este handoff, D-880…D-885, lições E-550 e A-431, [[Banco - Comercial]], [[PLT - Comercial - Dicionario de Metricas]] (o aviso "as telas de cima ainda contam os cancelados" saiu), [[PLT - Comercial - Telas]], o mapa do Comercial e o das sessões. `tsc` ✅ · lint ✅ · `vitest` 219 arquivos / 2.003 verdes · build ✅ (JS inicial 208,4 KB) · `test:banco` **verde** (30/12, com a main mais nova: bateria 4.303 conferências, permissões 207, espião 109, varredura de escrita 38) · verificador do cofre **zero erro**. Antes do verde: o bloco antigo da tela pronta (régua lendo só as vendas), o bloco da 99 (reaplicar na ordem de produção) e a prova das permissões (a porta nova pergunta ao motor) — no diário. Duas rodadas tiveram blocos antigos de tempo (vagas e Painel do vendedor) acima do teto com outra mesa rodando a mesma bateria ao mesmo tempo; a rodada final, sozinha, passou inteira.

## 9. Ficou pendente
### Aguardando decisão do dono
- As provisórias D-881…D-885.
- **A regra dos 7 dias na recompra** (também de 09/12): o Dashboard e o Painel ainda chamam de recomprador quem tem 2 vendas em qualquer intervalo — fora do escopo, sessão própria.
- **Ganhos de campanha que depois foram cancelados:** continuam contando como ganho (a consulta do §6 diz quantos são).
### Observado (não mexido)
- O filtro "Itens comprados" lista só os itens vendidos: item que só aparece em pedido cancelado não está na lista (no modo "Cancelados e devolvidos" dá para filtrar pelos outros).
- Quem tem só o Dashboard (sem o Painel de recompra) vê o histórico vazio — o portão antigo do módulo; já era assim e a porta nova manteve.
- Os botões do período dos cards do Dashboard passam da tela no celular (já era assim).
### Próximo passo sugerido
- A sessão da regra dos 7 dias e da pessoa pelo CPF no Comercial, juntas.
