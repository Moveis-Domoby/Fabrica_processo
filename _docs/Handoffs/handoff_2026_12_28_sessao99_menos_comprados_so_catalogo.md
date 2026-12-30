---
titulo: Handoff — 2026-12-28 — SESSAO-99 · "Menos comprados" só com o catálogo
tipo: handoff
data: 2026-12-28
atualizado: 2026-12-28
tags: [handoff, sessao, sessao-99, area/comercial]
---

# 📋 Handoff — 28/12/2026 — SESSAO-99 · "Menos comprados" só com o catálogo

Demanda: [[SESSAO-99 - Menos Comprados So com o Catalogo]] · diário: [[SESSAO-99]] · mapa: [[MOC - Comercial]]. Feita pela fila no ramo `sessao-99-menos-comprados-so-catalogo` (da main `2ffb2925`). **Nada aplicado, nada publicado.**

## 1. O que o dono pediu
28/12, 21:31: "Precisamos ver quais sao os menos vendidos sem a lista dos personalizados (…) deixar apenas o que realmente vendemos do catalogo".

## 2. O que foi feito
- **O quadro "Top 30 Menos Comprados"** (Comercial › Dashboard) abre em **Mostrar: Só catálogo** e **Vendas: Vendeu no período** — só móveis do cadastro, cada um uma vez (os nomes digitados diferentes com o mesmo código somam), com o nome do cadastro e "última venda em dd/mm/aaaa"; do que vendeu menos para o que vendeu mais (empate: o parado há mais tempo, depois o nome).
- **Mostrar: Personalizados e avulsos** — o que a regra deixou de fora (personalizado, sob medida, frete, serviço, insumo, código antigo). **Mostrar: Todos** — exatamente a lista de antes, com a leitura de antes.
- **Vendas: Não vendeu nada** — os móveis ativos com código sem venda no período, "nunca vendeu" primeiro, depois os parados há mais tempo; embaixo, "N móveis sem código no Tiny não entram nesta lista."
- **Lixeira, "Restaurar", "Mostrar mais 30"** (com "30 de 93") e o seletor de mês funcionam juntos; esconder um item puxa o próximo sem perder o que já estava aberto. A lixeira aparece sempre em tela de toque. O "?" explica o que é catálogo. A barra do "menos" agora é pelo maior da própria lista.
- **O quadro "Mais comprados", o filtro "Itens comprados" do Painel de recompra e a sazonalidade não mudaram** (impressão digital igual antes e depois, na bateria).
- **No banco:** uma conta pronta nova, refeita a cada venda (nunca derruba a gravação do pedido), e a porta nova. A regra do catálogo é lida na hora, com o cadastro de hoje. Detalhe: [[Banco - Comercial]] (bloco de 28/12) e [[SESSAO-99]].

## 3. Como testar, passo a passo (depois de publicado)
1. Abra **Comercial › Dashboard** e desça até **Top 30 Menos Comprados**. Deve abrir em "Só catálogo" / "Vendeu no período", sem nenhum "PERSONALIZADO", frete, fechadura ou mesa sob medida.
2. Procure um móvel que você sabe que é vendido com nomes diferentes: ele aparece uma vez, com a soma.
3. Troque **Mostrar** para **Personalizados e avulsos**: aparecem os personalizados e os avulsos. Troque para **Todos**: é a lista que aparecia antes.
4. Volte para **Só catálogo** e troque **Vendas** para **Não vendeu nada**: primeiro os "nunca vendeu", depois os parados há mais tempo; embaixo, quantos móveis sem código ficaram de fora.
5. Toque **Mostrar mais 30** (o contador vai a "60 de …"); toque a lixeira de um item (ele some, o próximo sobe e aparece "Restaurar (1)"); toque **Restaurar**.
6. Troque o mês no quadro "Mais comprados": os dois quadros mudam juntos.
7. Toque o **ⓘ** ao lado do título: aparece a explicação do que é catálogo.

## 4. Critérios de aceite
| Critério | Situação |
|---|---|
| Abre em "Só catálogo" / "Vendeu no período", sem personalizado, avulso, serviço ou insumo | ✅ bateria (regra item a item) e tela (com respostas de exemplo) |
| Mesmo código com nomes diferentes = uma linha, com a soma | ✅ bateria |
| Personalizado com código de catálogo não soma no móvel | ✅ bateria |
| "Todos" = a lista de antes, na mesma ordem | ✅ por construção (é a mesma leitura e a mesma conta da tela antiga) + impressão digital da porta antiga igual antes/depois. A prova em três períodos no banco real fica para o publicador (§6) |
| Catálogo + Fora = total da porta antiga, em três períodos | ✅ bateria (este mês, o anterior, o período inteiro e um pedaço de mês); no real: conferência do publicador |
| "Não vendeu nada" só móvel ativo com código, última venda certa | ✅ bateria (pelo código e pelo nome; sem o "pai", o inativo, o apagado, o insumo) |
| "Mais comprados", "Itens comprados" e sazonalidade idênticos | ✅ bateria (impressão digital antes e depois de aplicar duas vezes) |
| Lixeira, "Restaurar", seletor de mês e "Mostrar mais 30" juntos | ✅ tela (respostas de exemplo) + bateria (página e chaves escondidas) |
| Pedido novo, alterado, item trocado, excluído | ✅ bateria (e apagado de vez; a "última venda" volta para a anterior; a conferência recontada = 0) |
| Quem não tem o Dashboard é recusado; visitante também | ✅ bateria |
| ≤ 1 leitura a mais na abertura; p95 ≤ 50 ms no ensaio ×100 | ✅ 1 leitura a mais. ⚠️ p95: só medido no banco local (PGlite), acima de 50 ms — ver §7 e a medida em produção no §6 |
| `tsc`, lint, testes, build no teto, `test:banco`; verificador zero erro | ✅ (resultado no §8) |
| Validado no navegador, prints das quatro listas a 1440 e a 375 | ✅ com respostas de exemplo da porta nova (ela ainda não existe no banco real); "Todos" e o erro com o banco real |

## 5. Decisões
Do dono: [[D-830 - Menos comprados mostra so o que e do catalogo|D-830]]. ⏳ Provisórias, para o dono: [[D-831 - Catalogo e o movel ativo achado pelo codigo ou pelo nome igual|D-831]] (catálogo pelo código ou nome igual) · [[D-832 - Codigo fora do cadastro entra se vendeu nos ultimos 90 dias|D-832]] (código fora do cadastro com venda nos 90 dias — **inclui o inativo e o apagado no Tiny vendidos há pouco**) · [[D-833 - Sob medida servico insumo e fora de linha ficam com os personalizados|D-833]] · [[D-834 - Nao vendeu nada e uma opcao a parte|D-834]] · [[D-835 - Mais comprados fica sem o filtro|D-835]] · [[D-836 - A conta do menos comprados nasce na venda pronta e a regra e lida na hora|D-836]] (técnica).

## 6. O que está no ar e o que não está — a ordem de ligar (publicador)
**✅ Banco ligado pela fila em 29/12/2026 às 17:33** (de dia, com a liberação do dono de 29/12 17:01); o site sobe logo depois. Antes: antes, traga a main mais nova para o ramo e rode o portão de novo. **Ordem: banco → site.** Nenhuma função do servidor. O site antigo continua funcionando com o banco novo (só acrescenta).

**Autorização de dado:** a atualização só **cria** tabelas novas e as **preenche a partir das vendas** (dado derivado). Nenhum dado existente é gravado, mudado ou apagado. Isso está autorizado no próprio pedido do dono ("Carga inicial da tabela nova a partir dos pedidos. É dado derivado; nenhum dado existente muda."; "O que o banco pode fazer: criar a tabela pronta, a porta e a manutenção dela, e carregar a tabela nova").

**Passo 1 — antes (só leitura), guarde o resultado:** ✅ feito pela fila em 29/12 17:20 (top_tudo 6a0f0e83…, top_dez 8363effb…, top_nov a3088170…, itens ac90aaed…, itens_mes b9ef1933…)
```sql
select md5(coalesce((select string_agg(item_name||':'||quantidade,'|') from public.fn_dashboard_top_items_overall(null,null)),'')) top_tudo,
       md5(coalesce((select string_agg(item_name||':'||quantidade,'|') from public.fn_dashboard_top_items_overall('2026-12-01T00:00:00-03:00','2026-12-31T23:59:59-03:00')),'')) top_dez,
       md5(coalesce((select string_agg(item_name||':'||quantidade,'|') from public.fn_dashboard_top_items_overall('2026-11-01T00:00:00-03:00','2026-11-30T23:59:59-03:00')),'')) top_nov,
       md5(coalesce((select string_agg(t::text,'|') from public.fn_dashboard_items(null,null) t),'')) itens,
       md5(coalesce((select string_agg(mes||':'||item_nome||':'||quantidade,'|' order by mes,item_nome) from public.plt_comercial_itens_mes),'')) itens_mes;
```
**Passo 2 — banco:** ✅ ligado pela fila em 29/12/2026 17:33 (só esta atualização; integração do Tiny intacta). Aplicar só `20261228200000_plt_99_menos_comprados.sql` (`--so`). Dura o tempo da carga (todas as vendas).

**Passo 3 — depois (só leitura):** ✅ conferido pela fila em 29/12 17:35 — as cinco impressões iguais às de antes; conferência da conta 0/0/0 e pendentes 0; visitante não executa; Catálogo + Fora = total antigo nos três períodos (dez 95 móveis / 296 + 26 = 322; nov 105 / 322 + 48 = 370, igual à referência; período inteiro 197 / 8.252 + 937 = 9.189); "Não vendeu nada" dez 84, nov 78, período inteiro 4; 30 móveis sem código. Tempo no banco real (quente): Só catálogo dez ≈ 18 ms, período inteiro 22–97 ms; Não vendeu nada dez ≈ 37 ms; Personalizados e avulsos dez ≈ 15 ms, período inteiro 22–67 ms (a 1ª chamada fria chegou a 329 ms). Códigos vendidos nos últimos 90 dias fora do cadastro ativo: 8 (454, 032, 876, 877, 409, 530, 271, 231).
- A mesma consulta do passo 1: **as cinco impressões iguais**.
- `select * from plt_privado.fn_comercial_cat_conferir();` → três linhas com **0** e `pendentes` 0.
- Catálogo + Fora = total antigo (troque as datas para novembro e para `null, null`):
```sql
with c as (select public.plt_fn_comercial_menos_comprados('2026-12-01T00:00:00-03:00','2026-12-31T23:59:59-03:00','catalogo','{}',0,1) r),
     f as (select public.plt_fn_comercial_menos_comprados('2026-12-01T00:00:00-03:00','2026-12-31T23:59:59-03:00','fora','{}',0,1) r)
select (c.r->>'total')::int moveis, (c.r->>'soma_vezes')::int catalogo, (f.r->>'soma_vezes')::int fora,
       (select sum(quantidade) from public.fn_dashboard_top_items_overall('2026-12-01T00:00:00-03:00','2026-12-31T23:59:59-03:00')) total_antigo
  from c, f;
```
  (Referência do Cowork em 28/12 à noite: dez 93 móveis / 277 + 26 = 303; nov 105 / 322 + 48 = 370; período inteiro 196 / 8.209 + 961 = 9.170. O banco anda e os 90 dias contam de hoje: diferença pequena se explica, não se ajusta.)
- Nada executável por visitante: `select has_function_privilege('anon','public.plt_fn_comercial_menos_comprados(timestamptz,timestamptz,text,text[],integer,integer)','execute');` → **false**.
- O tempo da porta (rode cada uma umas 5 vezes e anote o tempo): `explain (analyze, buffers) select public.plt_fn_comercial_menos_comprados(null,null,'catalogo');` e também com `'fora'`, `'sem_venda'` e com dezembro. Esperado: "Só catálogo" e "Não vendeu nada" em poucos ms; "Personalizados e avulsos" do período inteiro é o mais pesado (§7).
- Um pedido que chegar do Tiny depois: `fn_comercial_cat_conferir()` continua 0 e os pendentes 0.

**Passo 4 — site:** subir o ramo. Conferência no ar (só leitura): Comercial › Dashboard, o quadro sem personalizados, as quatro listas e o filtro "Itens comprados" do Painel de recompra abrindo como sempre.

**A lista para o dono — códigos vendidos nos últimos 90 dias que não estão no cadastro ativo** (rodar depois do passo 2 e colar no aviso de entrega, sem nome de cliente):
```sql
select c.codigo, max(c.ultima_venda)::date ultima, sum(c.vezes) vezes_90d,
       (select i.nome from public.plt_comercial_itens_catalogo i where i.mes='tudo' and i.codigo=c.codigo and not i.personalizado order by i.ultima_venda desc limit 1) nome
  from public.plt_comercial_itens_codigo c
 where c.mes = 'tudo' and c.ultima_venda >= now() - interval '90 days'
   and not exists (select 1 from public.produtos p where btrim(p.codigo)=c.codigo and p.situacao='A'
                     and not exists (select 1 from public.plt_produtos_excluidos_tiny x where x.tiny_id=p.tiny_id))
 group by c.codigo order by vezes_90d desc;
```

## 7. Desempenho
- **Rede:** 1 leitura a mais na abertura do Dashboard; 1 por troca de opção, por "Mostrar mais 30" e por toque na lixeira; "Todos" não lê nada. Nenhum relógio, nenhum `postgres_changes`.
- **Pacote:** JS inicial **208,7 KB** (a casca não mudou); pedaço do Dashboard comercial 17,4 KB comprimido.
- **Ensaio ×100 (banco local PGlite, 348 mil linhas na conta):** Só catálogo · mês p95 128 ms, · período inteiro 222 ms; Não vendeu nada · mês 238–260 ms; Personalizados e avulsos · período inteiro 1,2–2,5 s. O PGlite é várias vezes mais lento que o Postgres e não houve Postgres de verdade disponível nesta máquina — a medida que vale é a do §6 em produção. **Dívida registrada** em [[PLT - Lei de Desempenho - Dividas e Andamento 4]]: "Personalizados e avulsos" do período inteiro lê o rabo de nomes únicos inteiro.

## 8. O cofre
Demanda, linha na Ordem, diário, este handoff, 7 decisões (D-830…D-836), lições E-530, E-531 e A-421; [[Banco - Comercial]], [[PLT - Comercial - Telas]], [[PLT - Comercial - Dicionario de Metricas]], [[PLT - Comercial - Debito Tecnico]] (DT-G9 ✅, DT-BD3 ↪️), [[PLT - Comercial - Legado e Cutover]], o esquema (66ª linha) e o mapa do Comercial. Testes: lint limpo; `vitest` 215 arquivos / 1.957 verdes; build no teto (JS inicial 208,7 KB); `test:banco` **verde** (bateria 3820 conferências, permissões 207, espião 109, varredura de escrita 38 — na 1ª rodada, com a máquina disputada, um bloco antigo de tempo passou do teto por 24 ms e o espião pediu as tabelas novas na lista "de outra frente": acertado e rodado de novo, tudo verde); verificador do cofre **zero erro** (24 avisos, todos de notas antigas).

## 9. Ficou pendente
### Aguardando decisão do dono
- As provisórias D-831…D-835 — em especial: o inativo e o apagado no Tiny vendidos nos últimos 90 dias contam como catálogo (D-832).
- **Cancelados e devolvidos** continuam contando em todo o Dashboard (fora do escopo; o dono já decidiu em 09/12 que não são venda — tirar de todo o Dashboard de uma vez é uma sessão própria).
- Ideia: o filtro "Itens comprados" do Painel de recompra também lista os personalizados — dá para usar a mesma regra lá.
### Próximo passo sugerido
- Corrigir no Tiny os códigos da lista do §6 (o dono).
- Se a medida em produção de "Personalizados e avulsos" passar de 300 ms no período inteiro: guardar a classificação no fato (a dívida).
