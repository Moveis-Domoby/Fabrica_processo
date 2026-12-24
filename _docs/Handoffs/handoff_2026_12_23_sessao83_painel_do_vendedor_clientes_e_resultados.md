---
titulo: Handoff — 2026-12-23 — SESSAO-83 Painel do vendedor, Meus clientes e Meus resultados
tipo: handoff
data: 2026-12-23
atualizado: 2026-12-23
tags: [handoff, sessao, area/comercial]
---

# 📋 Handoff — 23/12/2026 — SESSAO-83 · Painel do vendedor: Meus clientes e Meus resultados

Demanda: [[SESSAO-83 - Painel do Vendedor - Clientes e Resultados]] · diário: [[SESSAO-83]] · a casca: [[handoff_2026_12_14_sessao82_painel_do_vendedor]].

## 1. O que o dono pediu
14/12, 04:52: a tela dos vendedores com as abas Meus clientes / Meus resultados / Programação da rota, "se o cliente for deles, eles veem tudo". 23/12, 06:48: implementar as duas abas que faltavam, com o design montado antes; 07:03: "Aprovado".

## 2. O que foi feito
- **Meus clientes** (abre em "Pedido em aberto"): os pedidos em aberto do vendedor em grupos — Atrasados · Saem hoje · Previstos para hoje, sem caminhão · Próximos dias · Prontos, esperando retirada · Sem data prevista —, cada um com o cliente (bairro e cidade), o telefone **só para copiar**, o pedido (número, valor, o móvel ou "N itens"), a situação agora ("No PCP", "Em produção", "Pronto" + a frase: "Sai às 9h30 e ainda não ficou pronto", "Estava na rota de 22/12, sem baixa", "Previsto para hoje, sai em 24/12" (↪️ ajuste de 23/12: o caminhão depois da data prevista, em destaque e primeiro em Próximos dias), "Programado para 24/12, 1ª saída", "Reservado para…", "Não entregue: motivo, combinado para…", "Entregue em parte, 2 de 3"…) e o previsto com os dias de atraso. Os filtros com a contagem: Sem comprar há 60 / 90 / 180 dias (pela última compra na loja inteira) e Todos (↪️ 23/12: pela última compra **com o próprio vendedor**) (50 por vez, "Ver mais"). A **busca** por nome, telefone, CPF/CNPJ e número do pedido, no servidor, dentro do filtro escolhido. Um toque no cliente abre a **janela** com os pedidos feitos **com ele** (do mais novo; cancelado e devolvido aparecem, mas não somam; 20 por vez).
- **Meus resultados**: o mês (padrão: o atual) de 1 até ontem contra os mesmos dias do mês anterior (mês fechado: inteiro × inteiro), com o período escrito; Faturamento, Vendas, Ticket médio e Clientes com a diferença e o "antes"; o faturamento de seis meses em duas partes (até o mesmo dia; o resto), com os valores no toque; Quem comprou (novos e quem voltou); Entregas no prazo; os 5 móveis que mais vendeu; Fora da conta (cancelados e devolvidos).
- **"Ver como o vendedor"** só para quem vê qualquer vendedor; vale para as três abas; nestas duas não existe "Todos" (sem escolha, abre o primeiro vendedor ligado). O vendedor comum vê só o que é dele — decidido no banco.
- **Ao vivo**: os pedidos em aberto releem sozinhos quando um card ou uma rota muda (os avisos que já existem, sem dado de cliente).
- **O banco**: o dado de cada pedido por vendedor e por pessoa, guardado à parte e mantido pelos gatilhos — **nada do Comercial de hoje muda**.

> ⚠️ **Os números não vão bater com o Dashboard comercial nem com o Painel de Recompra**: aquelas telas ainda contam os cancelados (e não separam por vendedor); o Painel do vendedor segue a regra do dono (venda = sem cancelado nem devolvido; o excluído no Tiny fora). As telas de lá **não foram alteradas**, como o pedido mandou.

Prints (vitrine com dados inventados, nada no banco real): `C:\Users\wccau\.escritorio\telas\domoby\sessao-83-painel-do-vendedor-clientes-e-resultados\` — 01 pedidos em aberto (computador), 02 sem comprar há 60 dias, 03 a janela do cliente, 04 Meus resultados, 05 e 06 a vendedora no celular (clientes em cartões, resultados), 07 o tablet.

## 3. Como testar, passo a passo (depois de ligado)
1. Pelo "Ver como" do Gabriel (Configurações › Equipe › ficha › Ver como esta pessoa vê) ou entrando como ele: **Comercial › Painel do vendedor › Meus clientes**. Sem seletor de vendedor; abre em "Pedido em aberto" com os atrasados primeiro.
2. Confira um pedido de cada grupo: um que sai hoje sem estar pronto ("Sai às … e ainda não ficou pronto", em laranja), um que estava na rota de ontem sem baixa ("Estava na rota de …, sem baixa", nos atrasados), uma retirada pronta (em "Prontos, esperando retirada", nunca nos atrasados). Um previsto para hoje com o caminhão marcado para outro dia: no alto de "Próximos dias", em laranja, "Previsto para hoje, sai em …" (a mesma frase na janela do cliente e no celular).
3. Toque no telefone: aparece "Telefone copiado". Toque no nome: a janela com os pedidos dele com o Gabriel.
4. "Sem comprar há 60 dias": o maior total primeiro. Escolha alguém que você sabe que voltou a comprar com a Géssica: ele não aparece. Em "Todos", ele aparece só com os pedidos feitos com o Gabriel, e a "última compra" é a última **com o Gabriel** (não a da Géssica).
5. Busque por um nome, um telefone, um CPF e um número de pedido do Gabriel. Depois busque um cliente só da Géssica: nada aparece.
6. **Meus resultados**: "1 a 22 de dezembro, comparado com 1 a 22 de novembro" (o dia de ontem), os quatro números, o gráfico, quem comprou, as entregas no prazo, os móveis e o fora da conta. Troque para novembro: "1 a 30 de novembro, comparado com 1 a 31 de outubro".
7. Como admin (você): o "Ver como o vendedor" aparece nas três abas; troque para a Géssica e veja as duas abas dela.
8. No celular (ou janela estreita): os pedidos viram cartões; os resultados em duas colunas.

## 4. Critérios de aceite
- ✅ As duas abas no arranjo, na ordem e nos textos do design, no computador, no tablet (768) e no celular (390, em cartões) — vitrine com banco local (prints). As observações de julho do design não foram para a tela.
- ✅ Como vendedor: só os dele, sem seletor; busca por nome, telefone, documento e número (bateria + vitrine).
- ✅ Um pedido de cada situação conferido, inclusive o que sai hoje sem estar pronto e o da rota de ontem sem baixa (bateria).
- ✅ Retirada pronta nunca atrasada (bateria).
- ✅ Quem comprou depois com outro vendedor sai de "Sem comprar" (bateria).
- ⏳ **Novembro/2026 e 1 a 22 de dezembro × a consulta direta no banco real**: a regra bate com a consulta direta no banco de teste (bateria, o mês atual, os mesmos dias do anterior e o mês fechado); **no banco real é conferência do publicador** (seção 6) — a fila não lê a produção. A conferência dos anexos tem os números esperados; o banco andou desde as 07:00 de 23/12, e a diferença se explica com a consulta (não se ajusta a regra).
- ✅ Cancelados e devolvidos fora das vendas e mostrados à parte.
- ✅ Os números do Comercial iguais antes e depois (bateria: vendas, clientes, meses e cargos com a mesma impressão; nenhuma função antiga recriada). ⏳ No banco real: conferência do publicador.
- ✅ A prova da Frente 4: todas as portas como A, todos os filtros, a busca pelo nome, telefone, documento e número de B e da fábrica, todos os meses e todas as janelas — nada de B; cliente dos dois: A vê só os de A; o contrário também.
- ✅ Uma requisição por aba e uma por toque (rede da vitrine). ⚠️ Ensaio local (60 mil pedidos e 30 mil pessoas de um vendedor), p95: bloco sozinho — pedidos em aberto 44 ms, sem comprar 22, todos 22, busca 28, janela 13, resultados 37; **na bateria inteira** (banco de teste cheio de cards das outras provas) — pedidos em aberto **67 ms** (acima dos 50: o custo é a regra do pedido vivo que lê todos os cards de pedido, a mesma das outras telas da rota), sem comprar 45, todos 41, busca 45, janela 19, resultados 40. Sem varredura sequencial nas tabelas novas. ⏳ O ×100 com EXPLAIN no banco real: publicador; se passar de 50 ms, vira dívida registrada.
- ✅ Tipos, lint, testes do site, build; as abas em pedaços próprios. Bateria do banco inteira verde: TUDO VERDE, PERMISSÕES VERDES (207 conferências, 6916 chamadas), ESPIÃO VERDE (109), VARREDURA DE ESCRITA VERDE (38); 211 arquivos e 1894 testes do site.
- ✅ **Ajuste de 23/12 (rodada 3):** provas dos 4 casos do caminhão depois do previsto (grupo, frase, destaque), os casos 1 e 2 primeiro em Próximos dias e o cursor de 1 em 1 na mesma ordem; "Todos" pela última compra com o próprio vendedor (A há 100 dias, B há 10) e "Sem comprar" pela loja inteira; o mês fechado contra o anterior inteiro e a prova A × B (89 respostas) seguem verdes. Bateria inteira verde (TUDO, PERMISSÕES 207/6916, ESPIÃO 109, VARREDURA 38); 1894 testes do site; ensaio: pedidos em aberto 59,6 ms sozinho / 80,7 ms na bateria (sobe assim mesmo, ordem do dono). Prints r3-01…r3-04 (computador, janela, celular, Todos).
- ✅ **Rodada 4 (a main com a 89 dentro, o carimbo novo, as decisões D-728…D-732 e as lições E-472/A-373 renumeradas):** lint ok; build ok; 212 arquivos e 1924 testes do site; `test:banco` inteira com as duas atualizações juntas (a da 89 e esta): TUDO VERDE, PERMISSÕES VERDES (207 conferências, 6933 chamadas), ESPIÃO VERDE (109), VARREDURA DE ESCRITA VERDE (38), 0 falha; o bloco da 83 inteiro verde (os 4 casos, a ordem e o cursor, o "Todos", o mês fechado contra o anterior inteiro, a prova A × B com 89 respostas). Ensaio: pedidos em aberto 68,4 ms (sobe assim mesmo), sem comprar 34, todos 30, busca 33, janela 12, resultados 28. Vitrine com as duas atualizações: prints r4-01 (computador) e r4-02 (celular) com o caso 1. Verificador do cofre: zero erro.
- ✅ Validado no navegador **na vitrine** (dados inventados): nada gravado no sistema real.
- ✅ Cofre: demanda, Ordem, diário, este handoff, D-728…D-732, o Dicionário de Métricas, o bloco do banco, E-472 e A-373.

## 5. Decisões (todas ⏳ provisórias — para o dono)
[[D-728 - O dado do Painel do vendedor mora em tabelas proprias|D-728]] (onde mora o dado: tabelas próprias) · [[D-729 - A ordem dos grupos dos pedidos em aberto e a frase da situacao|D-729]] (a ordem dos testes dos grupos e a frase) · [[D-730 - Novos e recompra no Painel do vendedor|D-730]] (novo e recompra; quem compra e volta no mesmo mês conta nos dois) · [[D-731 - Entregas no prazo do vendedor|D-731]] (antes de 19/10 sem registro; sem data prevista não é "no prazo") · [[D-732 - Os detalhes de Meus resultados e o ao vivo de Meus clientes|D-732]] (gráfico do mês fechado sem divisão, fora da conta no mesmo período, o ao vivo).

## 6. A ordem de ligar (o publicador — só entre 22h e 5h; fora disso, "fora da janela")
**Antes:** trazer a main mais nova para a frente e rodar o portão de novo (`npm run test:banco`, lint, testes, build). ↪️ Rodada 4 (23/12): a main com a 89 (o 3D, no ar às 16:26) **já está dentro do ramo** (merge de `0c7bfd4`); a atualização desta sessão passou para o carimbo **`20261223200000`** (a da 89 ocupa `20261223100000` e já está no banco real) — ela roda **depois** da 89. Se a main andar de novo, traga-a e rode o portão.

1. **Conferir antes** (só leitura; guardar os resultados): ✅ feito pela fila em 23/12/2026, 22:52 — a atualização ainda não estava; vendas do Comercial 6120 / soma guardada; os dois painéis e os cargos guardados (impressão digital). Antes: a main nova (com a dieta do pacote inicial) juntada e o portão verde (lint, build, 1928 testes, a bateria inteira do banco).
   - a atualização ainda não está: `select to_regclass('public.plt_vendedor_vendas')` = nulo;
   - as vendas do Comercial: `select count(*), sum(valor_pedido) from plt_comercial_vendas`;
   - o Dashboard comercial (o período inteiro e o mês): `select public.fn_dashboard_scorecards('{}'::jsonb)` e `select public.fn_dashboard_scorecards(jsonb_build_object('dateFilter','specificMonth','specificMonth','2026-12'))` (como admin, ou pela chave de serviço) — guardar;
   - os cargos: `select md5(string_agg(chave || ':' || array_to_string(permissoes, ','), '|' order by chave)) from plt_cargos`.
2. ✅ **ligado pela fila em 23/12/2026, 22:53.** **Banco**, com `--so 20261223200000_plt_83_vendedor_clientes_resultados.sql --dados-autorizados` citando o pedido da SESSAO-83, seção "Para o publicador": *"Dado: só o preenchimento do dado derivado novo desta sessão. Nada que já existe muda."* — **grava dado só nas 4 tabelas novas** (a carga no fim da atualização); estrutura nova: tabelas, funções, gatilhos novos em pedidos, clientes, pedidos excluídos e cards, e as 3 portas.
3. **Conferir depois** (só leitura): ✅ feito pela fila em 23/12/2026, 23:00 — conferência do derivado 0/0/0; vendas do Comercial, os dois painéis e os cargos **iguais**; o derivado com o mesmo número de pedidos do Tiny; as 3 portas só para quem está logado; resultados do Gabriel e da Géssica = a consulta direta (dezembro até 22 e novembro inteiro × outubro inteiro), novembro inteiro igual aos anexos; pedidos em aberto p95 69 ms no real (acima de 50: subiu assim mesmo, anotado na dívida).
   - `select plt_privado.fn_vv_conferir()` → `pedidos_diferentes` 0, `pares_diferentes` 0, `pendentes` 0;
   - os 3 itens do passo 1 (vendas do Comercial, os dois painéis, os cargos): **iguais**;
   - `select count(*) from plt_vendedor_vendas` = o número de pedidos que existem no Tiny (`select count(*) from pedidos p where not exists (select 1 from plt_pedidos_excluidos_tiny x where x.pedido_id = p.id)`);
   - as 3 portas: executáveis por `authenticated`, não por `anon` (`has_function_privilege`);
   - **a conta** (a consulta direta, escrita sem o derivado — a mesma do bloco da bateria, `CONSULTA_DIRETA` em `supabase/testes/blocos/sessao-83-painel-vendedor-clientes.mjs`), com o código do Gabriel e da Géssica e os períodos: **dezembro aberto** 2026-12-01 a 2026-12-22 ("antes" = 2026-11-01 a 2026-11-22) → `select public.plt_fn_vendedor_resultados('<id da pessoa>', '2026-12-01')`; **novembro fechado** 2026-11-01 a 2026-11-30, com o "antes" = **outubro inteiro, 2026-10-01 a 2026-10-31** (o dia 31 entra — revisão r1) → `select public.plt_fn_vendedor_resultados('<id da pessoa>', '2026-11-01')`, conferindo `periodo.ate_antes` = 2026-10-31 e os números de "antes" = a consulta direta de outubro inteiro (pelo "ver como" do admin) e com a conferência dos anexos; diferença se explica com consulta (pedidos novos, cancelamentos depois das 07:00), **não se ajusta a regra**;
   - o ensaio: `EXPLAIN (ANALYZE, BUFFERS)` das três portas como o admin escolhendo o Gabriel (sem varredura sequencial em tabela grande; p95 ≤ 50 ms clientes/janela, ≤ 150 ms resultados).
   - **Se o p95 de "Pedido em aberto" passar de 50 ms no real** (no ensaio local deu 44–77 ms; a dívida já está registrada em [[PLT - Lei de Desempenho - Dividas e Andamento 4]], seção SESSAO-83): **sobe assim mesmo** e anota a medida real na dívida — **resposta do dono em 23/12/2026** (mandou continuar às 17:14 com a recomendação "subir assim mesmo e anotar para acelerar depois"; "sobe" às 08:11). Não pergunte de novo.
   - **O ajuste de 23/12** (só leitura, depois de ligar): `select public.plt_fn_vendedor_clientes('<id do Gabriel>')` como o admin — em "Próximos dias" (`grupo` 4), os pedidos com a frase "Previsto para …, sai em …" vêm primeiro; e `select public.plt_fn_vendedor_clientes('<id do Gabriel>', 'todos')` — a `ultima` de cada um é a última compra com ele. Nada disso grava.
4. ✅ **enviado pela fila em 23/12/2026, por volta das 23:05.** **Site** (a main). **Depois:** pelo "ver como", o Gabriel vê os clientes dele e nenhum exclusivo da Géssica, e o contrário; as duas abas abrem com números; a Programação da rota segue igual.
- **Funções do servidor:** nenhuma.
- **Ajuste de 23/12 (rodada 3):** a frase e a ordem do caminhão depois da data prevista; "Todos" pela última compra com o próprio vendedor — dentro da mesma atualização do banco (ainda não ligada), nenhuma atualização nova. **O que ela grava continua só o preenchimento das 4 tabelas novas** (autorizado no pedido original, "Para o publicador"); o dono autorizou publicar a 83 inteira com o ajuste em 23/12, 08:11.
- **Revisão r1 (rodada 2):** o mês fechado passou a comparar com o mês anterior **inteiro** (antes, novembro perdia o dia 31 de outubro); a bateria prova com um pedido no dia 31.
- **Plano de volta:** voltar o site; as tabelas e os gatilhos novos podem ficar (só a plataforma lê). Para tirar os gatilhos: `drop trigger plt_pedidos_vendedor_ins_del on pedidos` (e os outros 4 da seção 7 da atualização).

## 7. Desempenho
1 requisição na abertura de cada aba e 1 por toque (janela, filtro, mês, "Ver mais"); a busca espera a pessoa parar de digitar; nenhum relógio; nenhum `postgres_changes`; o ao vivo pelos canais que já existem. Listas por cursor (50; teto 100); janela 20 (teto 50). Pacote: as duas abas em pedaços próprios (Meus clientes 3,9 KB, Meus resultados 3,0 KB comprimidos). Ensaio local: ver o diário. **Falta**: o ×100 e o EXPLAIN no banco real (o publicador).

## 8. Ficou pendente
- A conferência com os números reais (o publicador, seção 6). ↪️ As vendas de julho/2026 **estão certas** (o dono, 23/12, 08:05: todas da Géssica, o Gabriel estava de férias) — não há pendência.
- A mudança só da data prevista no Tiny não avisa ao vivo (relê ao voltar para a aba).
- Na vitrine, a "Entregas no prazo" ficou sem entregas (a semente); a regra está provada na bateria.

### Aguardando decisão do dono
As provisórias D-728…D-732 (de D-729, só a parte do "previsto para hoje, programado para outro dia" foi decidida pelo dono em 23/12). Decidida no mesmo ajuste: [[D-727 - Em Todos a ultima compra e a feita com o proprio vendedor|D-727]].
