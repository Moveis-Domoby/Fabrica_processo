---
titulo: Handoff — 2026-12-17 — SESSAO-82d O limite do dia pela média de móveis
tipo: handoff
data: 2026-12-17
atualizado: 2026-12-17
tags: [handoff, sessao, area/comercial, area/logistica-rotas]
---

# 📋 Handoff — 17/12/2026 — SESSAO-82d · O limite do dia pela média de móveis (o modo média)

Demanda: [[SESSAO-82d - Painel do Vendedor - Limite pela Media]] · diário: [[SESSAO-82d]] · a parte 1 e 2: [[handoff_2026_12_14_sessao82_painel_do_vendedor]], [[handoff_2026_12_14_sessao82b_pedidos_de_vaga]].

## 1. O que o dono pediu
17/12, 01:16: *"a media de moveis que realmente saem em uma entrega é o limite para os vendedores, pedidos que ainda nao foram programados devem ocupar a tela dos vendedores no dia da data de entregas"* — por dia, sábado à parte, só a média de móveis. *"J revisei e estou de acordo"* (as provisórias do plano). *"Fodase o clickup, para de usar isso ai"*.

## 2. O que foi feito
- **O modo média** ([[D-645 - O limite do dia pela media de moveis que sai sem configurar caminhao|D-645]]): enquanto nenhum caminhão está liberado aos vendedores, o calendário mostra **segunda a sábado** das 3 semanas com **"X de Y móveis"**; o limite é a média de móveis que saiu por dia nos últimos 60 dias (todos os caminhões; segunda a sexta e sábado à parte). A ocupação soma o programado em qualquer caminhão, as reservas do dia e os **previstos sem programação na data de entrega** (o caso do dono). Liberar um caminhão volta ao modo por caminhão; desligar volta à média.
- **O dia num toque**: "X de Y móveis no dia", as rotas já programadas (anônimas, em móveis), as reservas do dia e os previstos.
- **A simulação pelo dia**: "Cabe no dia" / "Passa da média do dia em N móveis"; com rota no dia, a melhor rota existente (posição e km); "Melhores datas" = os 5 próximos dias com folga.
- **O pedido de vaga pelo dia**; na logística, **aprovar só o dia ou com caminhão e saída**, a **trava pelo dia** (o segundo não passa da média sem "Aprovar mesmo assim"), **recusar sugerindo dias** ([[D-646 - O pedido de vaga e a aprovacao pelo dia no modo media|D-646]]).
- **Configurações › Caminhões › Capacidade e vagas**: o quadro **"Modo média ativo"** (as duas médias e de quantos dias) e **"Fechar o dia inteiro"** — o fechamento sem caminhão da tabela que já existia ([[D-647 - Fechar o dia inteiro e o fechamento sem caminhao|D-647]]).
- **Cofre**: as provisórias D-623…D-632 confirmadas pelo dono (17/12, 01:16); o ClickUp fora do `CLAUDE.md` da raiz, da nota do repositório, do `CLAUDE.md` do cofre, das Regras de Ouro e do modelo de demanda ([[D-648 - O ClickUp sai da casa nenhuma sessao mexe mais nele|D-648]]).

Prints (ambiente local de teste, nada no banco real): `C:\Users\wccau\.escritorio\telas\domoby\sessao-82d-limite-pela-media\` — 01 calendário (tablet), 02 a sexta com o previsto, 03 simulação (celular), 04 pedir só o dia, 05–09 a logística, 10 "Modo média ativo", 11–12 o dia fechado e o "Sem saída" no celular.

## 3. Como testar, passo a passo (depois de ligado)
1. **Configurações › Caminhões › Capacidade e vagas**: no alto, "Modo média ativo" com os móveis por dia de segunda a sexta e de sábado.
2. Como vendedor (ou "Ver como" do Gabriel): **Comercial › Painel do vendedor** — as 3 semanas de segunda a sábado com "X de Y móveis" e a linha "Limite pela média…". Não aparece mais "a logística ainda não abriu vagas".
3. Ache um dia com "previstos": toque — "Previstos para este dia, ainda sem caminhão" com os bairros (os seus clientes completos).
4. **Simular um pedido** › endereço, móveis, valor › Melhores datas › Simular: "Cabe no dia", e, se o dia já tem rota, "na rota … Saída N" com a posição. **Pedir esta vaga** › o resumo diz "o dia (caminhão a definir)".
5. Como a logística: **Rotas › Programação › Pedidos de vaga** — o pedido com "O dia ficaria com X de Y móveis". **Ver e responder › Aprovar**: deixe "Só o dia" ou escolha o caminhão e a saída. Com o dia cheio, aparece "Passa da média do dia em N móveis" e "Aprovar mesmo assim".
6. Em Capacidade e vagas, **Fechar o dia inteiro** 25/12 com "Natal": no Painel do vendedor o 25/12 fica "Sem saída · Natal". (Para testar e desfazer: **Reabrir** na lista.)
7. Libere um caminhão (limite, saídas e "Aparece para os vendedores"): o Painel volta ao modo por caminhão (volumes, por saída). Desligue: volta à média.

## 4. Critérios de aceite
- ✅ Sem caminhão liberado: as 3 semanas de segunda a sábado com "X de Y móveis"; as duas médias batem com a consulta direta (bloco 82d; local: 8 e 4 com o passado do teste).
- ✅ O caso do dono: o pedido sem programação ocupa a sexta em "previsto" (2 móveis, não os 6 volumes); para outro vendedor, anônimo; programado em caminhão que nem aparece para os vendedores, vira "na rota" sem contar duas vezes.
- ✅ Liberar um caminhão volta ao modo configurado; desligar volta à média.
- ✅ Simulação pelo dia (com e sem rota; melhores datas); pedido de vaga pelo dia; aprovar só o dia; aprovar com caminhão e saída; a trava pelo dia.
- ✅ "Fechar o dia inteiro" deixa o dia "Sem saída" com o motivo; fechar um caminhão só não fecha o dia.
- ✅ A prova do anonimato no modo média (calendário, dia, simulação; a reserva de outro só com bairro, cidade e móveis) e a da 82/82b seguem verdes.
- ⏳ Desempenho no banco real (p95 ×100 e EXPLAIN): não feito pela fila. Ensaio local, bloco sozinho (p95): calendário 8,5 ms (teto 150), dia 19,6 ms (teto 50), lista 15,2 ms, simulação 8,6 ms. **Na bateria inteira** (o banco de teste cheio de pedidos dos outros blocos) o dia passa de 50 ms **nos dois modos** — o do modo por caminhão, de antes, deu 43–61 ms no mesmo banco: o custo é a conta dos previstos que já existia (todos os pedidos vivos com a data de entrega). A prova passou a ser o acréscimo do modo média sobre o modo de antes (até 15 ms); o teto absoluto se mede no banco real (abaixo). O dia do modo média monta a conta do que já leu (não lê os previstos duas vezes).
- ✅ Bateria do banco, lint, tipos, testes e build — números na seção 8.
- ✅ Telas no celular e no tablet (ambiente local); nada saiu, nenhum rastro no banco real.
- ✅ Cofre: provisórias confirmadas, ClickUp fora, diário, este handoff, verificador.

## 5. Decisões
**Do dono:** [[D-645 - O limite do dia pela media de moveis que sai sem configurar caminhao|D-645]] (menos o "volta sozinho ao liberar um caminhão", ⏳) e [[D-648 - O ClickUp sai da casa nenhuma sessao mexe mais nele|D-648]]. **Provisórias (⏳):** D-646 (os detalhes do pedido de vaga e da aprovação pelo dia), D-647 (fechar o dia = fechamento sem caminhão). **Confirmadas:** D-623…D-632.

## 6. A ordem de ligar (o publicador — só entre 22h e 5h; só depois da 82b no ar)
**Nenhuma mudança de dado existente.** A atualização só acrescenta estrutura (o caminhão e a saída do pedido de vaga passam a aceitar vazio, com uma regra de "os dois ou nenhum" que valida as linhas existentes sem mudá-las) e recria funções.

1. **Conferir antes** (só leitura): ✅ ligado pela fila em 18/12/2026, 03:39 — a 82b no ar; 0 caminhões liberados; 0 pedidos de vaga (0 com caminhão); a consulta direta deu 15 (segunda a sexta, 39 dias) e 12 (sábado, 7 dias).
   - a 82b no ar: `select to_regclass('public.plt_vagas') is not null` = true;
   - os três caminhões desligados: `select count(*) from plt_caminhoes where arquivado_em is null and visivel_vendedores and carga_limite is not null and (coalesce(saidas_semana,0) > 0 or coalesce(saidas_sabado,0) > 0)` = **0**;
   - os pedidos de vaga com caminhão: `select count(*), count(caminhao_id) from plt_vagas` (os dois iguais — guardar);
   - **a consulta direta da média** (guardar o resultado):
```sql
with por_dia as (
  select pr.data_entrega as dia, sum(round(pi.quantidade))::numeric as moveis
    from plt_programacoes pr
    join plt_cards pc on pc.id = pr.card_id and pc.tipo = 'pedido'
    join pedido_itens pi on pi.pedido_id = pc.pedido_id
   where pr.espiao is null and pc.espiao is null
     and pr.data_entrega between (now() at time zone 'America/Fortaleza')::date - 60
                             and (now() at time zone 'America/Fortaleza')::date - 1
     and (pc.arquivado_em is null or pc.entrega_evento_id is not null)
     and not plt_privado.fn_eh_frete(pi.descricao) and round(coalesce(pi.quantidade, 0)) >= 1
   group by 1)
select coalesce(floor(avg(moveis) filter (where extract(isodow from dia) between 1 and 5)), 0)::int as semana,
       coalesce(floor(avg(moveis) filter (where extract(isodow from dia) = 6)), 0)::int as sabado,
       (count(*) filter (where extract(isodow from dia) between 1 and 5))::int as dias_semana,
       (count(*) filter (where extract(isodow from dia) = 6))::int as dias_sabado
  from por_dia;
```
   (o Cowork tinha visto cerca de 15 a 16 de segunda a sexta e 12 no sábado — a régua dele não descontava o card cancelado sem entrega; diferença pequena é esperada.)
2. **Banco**, com `--so 20261217200000_plt_82d_limite_pela_media.sql` (só estrutura e funções). ✅ ligado pela fila em 18/12/2026, 03:4x (integração do Tiny intacta).
3. **Conferir depois** (só leitura): ✅ ligado pela fila em 18/12/2026, 03:4x — a porta deu 15/12/39/7, igual à consulta direta; modo média = true; 0 pedidos de vaga (nada mudou); a regra validada; 18 dias nas 3 semanas. EXPLAIN da média: 20 ms, pelo índice da data da programação, sem varredura grande. O p95 ×100 do painel e do dia não foi medido (as portas pedem pessoa logada; a consulta da fila não loga).
   - `select * from plt_privado.fn_vagas_media()` → `semana`, `sabado`, `dias_semana`, `dias_sabado` **iguais** à consulta direta do passo 1 (rodar as duas de novo, no mesmo minuto);
   - `select plt_privado.fn_vagas_modo_media()` = **true** (os três caminhões seguem desligados → o modo média vale);
   - `select count(*), count(caminhao_id) from plt_vagas` = o guardado (nada mudou);
   - `select convalidated from pg_constraint where conname = 'plt_vagas_saida_ou_dia_ck'` = true;
   - `select count(*) from plt_privado.fn_vagas_dias_media((now() at time zone 'America/Fortaleza')::date, (now() at time zone 'America/Fortaleza')::date + 20)` = 18.
4. **Funções do servidor:** nenhuma. ✅ (nada a ligar)
5. **Site** (a main). **Depois:** o Painel do vendedor abre com os dias de segunda a sábado e "X de Y móveis" (pelo "ver como" do Gabriel, sem gravar nada); Configurações › Caminhões › Capacidade e vagas mostra "Modo média ativo"; Rotas › Programação › Pedidos de vaga abre.
6. **Desempenho (na janela, só leitura, com pessoa logada se o ensaio permitir):** `plt_fn_vendedor_painel()` p95 ≤ 150 ms e `plt_fn_vendedor_dia(<uma sexta>)` ≤ 50 ms; `EXPLAIN (ANALYZE, BUFFERS)` de `select * from plt_privado.fn_vagas_media()` sem varredura grande (usa o índice da data da programação).
- **Plano de volta:** voltar o site; as funções voltam reaplicando a `20261214200000` (que recria as portas da 82b — atenção: ela também recria tabelas com "se não existir" e não desfaz o caminhão opcional, o que é inofensivo). Ou: liberar um caminhão pela tela de Capacidade, que tira o modo média na hora.

## 7. Desempenho
1 requisição na abertura do Painel e 1 por toque (o dia, a simulação, o detalhe); nenhuma porta nova; nenhum relógio; nenhum `postgres_changes`. A média é uma leitura pelo índice `plt_programacoes (data_entrega, caminhao_id)` dentro da mesma requisição. Sem índice novo (o pedido de vaga por dia usa o índice parcial da saída, que começa pelo dia). JS: a tela do vendedor e a aba da logística continuam nos pedaços de antes (build verde).

## 7b. Rodada 2 (a revisão r1)
- A main de 17/12 (a 84 publicada, com a atualização `20261217100000` — vem antes desta) foi trazida para o ramo; a bateria roda o bloco da 84 antes do da 82d.
- **As decisões desta sessão foram renumeradas para D-645…D-648** (a 84 e a 85 usaram D-640…D-644). Nenhum número repetido no cofre (verificador).
- A prova de tempo do dia aquece os dois modos e compara pelas medianas (o p95 de 20 amostras oscilava).
- Testes depois da junção: lint, tipos, build, 201 arquivos / 1712 testes do site; PERMISSÕES (207 / 6499), ESPIÃO (109) e VARREDURA DE ESCRITA (38) verdes; bloco 82d verde. A bateria principal parou numa **medida antiga de tempo da sessão 79** (a lista "sem programação", teto 300 ms): 307–366 ms nas rodadas desta noite. **Na main pura, na mesma sequência, deu 392 ms** (e 208 ms em outra hora) e no ramo 308 ms logo depois: é a máquina, não esta entrega (o bloco da 79 reaplica a versão dele da lista). Fica para o dono/revisor rodar de novo numa hora calma.
- Tela conferida de novo no ambiente local depois da junção (prints `r2-01…r2-03`).

## 8. O cofre e os testes
- `npm run test:banco` inteira **verde**: TUDO VERDE (migrations idempotentes, integração intacta, eventos imutáveis) · PERMISSÕES VERDES (207 conferências, 6499 chamadas da matriz) · ESPIÃO VERDE (109) · VARREDURA DE ESCRITA VERDE (38). Bloco 82d: 49 conferências; blocos 82 e 82b verdes contra a versão nova. Na bateria inteira, o dia: p95 53,7 ms no modo média × 59,0 ms no modo por caminhão (mesmo banco).
- Lint, tipos, 197 arquivos e 1647 testes do site, build: verdes.
- Verificador do cofre: **zero erro** (20 avisos antigos).

## 9. Ficou pendente
- **O dia do vendedor no banco real:** se o p95 passar de 50 ms, a causa é a conta dos previstos de antes (varre os pedidos vivos para achar os do dia) — dívida a registrar, não desta entrega.
- **Uma medida antiga da bateria oscila com a máquina carregada:** a lista "sem programação" da sessão 79 (teto 300 ms) deu 326–348 ms nas rodadas com outras coisas rodando e 261 ms na rodada limpa; na main pura, carregada, deu 669 ms (a mesma oscilação, sem esta entrega).
- O ×100 e o EXPLAIN no banco real (o publicador).
- A média conta **programações** passadas (não a entrega confirmada): um pedido programado que não saiu e não foi reprogramado ainda conta. Se o dono quiser "só o que foi entregue", é uma linha na regra.
- O calendário da logística mostra a reserva só do dia sem número de móveis ("Reserva do dia · vendedor · bairro") — a porta do calendário não foi recriada.
- Um defeito antigo, fora do escopo: o campo "Validade (horas)" da reserva tira a letra "D" em vez de tirar o que não é número (só aparece se alguém digitar letras).

### Aguardando decisão do dono
As provisórias D-646 e D-647, e o "volta sozinho" da D-645.
