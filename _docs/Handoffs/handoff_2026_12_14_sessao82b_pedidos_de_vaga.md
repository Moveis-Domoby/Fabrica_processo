---
titulo: Handoff — 2026-12-14 — SESSAO-82b Pedidos de vaga e a reserva com prazo
tipo: handoff
data: 2026-12-14
atualizado: 2026-12-14
tags: [handoff, sessao, area/comercial, area/logistica-rotas]
---

# 📋 Handoff — 14/12/2026 — SESSAO-82b · O pedido de vaga, a reserva com prazo e a aba da logística

Demanda: [[SESSAO-82 - Painel do Vendedor - Programacao da Rota]] (frentes 6 e 7) · diário: [[SESSAO-82b]] · a parte 1: [[handoff_2026_12_14_sessao82_painel_do_vendedor]].

## 1. O que foi feito

- **O vendedor pede a vaga** da simulação ("Pedir esta vaga", com o resumo e o aviso quando passa do limite). O pedido nasce **aguardando** e **não segura vaga**; a saída mostra a todos "N pedidos de vaga aguardando", sem dizer de quem.
- **"Meus pedidos de vaga"** (botão ao lado de "Simular", abre no toque, "Ver mais" por página): aguardando (Cancelar), reservada (validade, **Ligar ao pedido do Tiny**), recusada (motivo, **Aceitar esta data**, **Pedir outra data** — a simulação já preenchida), vencida, cumprida, remarcada, desfeita e cancelada.
- **A reserva com prazo**: vale **48 h** sem pedido ligado (ajuste geral, em Configurações › Caminhões › Capacidade e vagas) e até o dia com pedido ligado; **vencida é calculada na leitura** (sem relógio). A reserva conta na ocupação de todos (a barra "Reservado" ganhou conteúdo); a de outro vendedor aparece só com bairro, cidade e volumes. O pedido ligado sai dos previstos.
- **Rotas › Programação › "Pedidos de vaga (N)"**: a lista (Aguardando · Reservas · Todos); o toque abre a saída com o pedido encaixado e os nomes, a ocupação antes e depois e o pino; **Aprovar** (troca de dia, caminhão ou saída; acima do limite pede "Aprovar mesmo assim"; trava pela saída), **Recusar** (motivo da lista nova ou "Outro" escrito; até 3 sugestões), **Desfazer a reserva** (motivo; o vendedor é avisado).
- **Na aba Programar**: o selo "Reservado: dia · caminhão · saída" e **"Programar na reserva"**. Programar o pedido ligado **por qualquer caminho** fecha a reserva: **cumprida** (na saída reservada) ou **remarcada** (em outra, com aviso). As reservas também aparecem no **calendário** e em **"Já programadas"**.
- **Dois avisos novos** em Configurações › Avisos: "Pedido de vaga do vendedor" (quem responde) e "Resposta do pedido de vaga" (o vendedor). O toque abre onde se resolve.
- **Os motivos de recusa** em Configurações › Utilitários › Motivos da entrega › "Recusa do pedido de vaga", nascidos com Saída lotada · Fora da região da rota · O móvel não fica pronto até a data · Dia sem saída (+ "Outro", escrito na hora).
- **Ajustes da revisão da 82:** o **"Simular" só libera** com o endereço achado ou o pino mexido; a legenda "Reservado" com conteúdo (a barra soma certo — teste); o sinal ao vivo também quando a **data do pedido muda na plataforma** (a do Tiny não: a tabela é da integração).

Prints: `imagens/sessao82b-02-simular-bloqueado-com-o-pino-na-fabrica-celular.png`, `…-03-pedir-esta-vaga-confirmacao-celular.png`, `…-06-logistica-aba-pedidos-de-vaga-tablet.png`, `…-10-recusada-com-a-data-sugerida-celular.png`, `…-12-dia-com-a-reserva-celular.png`.

## 2. Como testar, passo a passo (depois de ligado)

1. **Antes:** a 81 e a 82 no ar; o publicador liga as 4 atualizações desta e o site. Um caminhão com limite, saídas e "Aparece para os vendedores" (Configurações › Caminhões › Capacidade e vagas).
2. Como vendedor (ou "ver como"): Comercial › Painel do vendedor › **Simular um pedido**. Digite o endereço, o bairro e a cidade; se a busca não achar, o "Simular" fica cinza até você arrastar o pino. Móvel, valor, Simular.
3. Numa saída, **Pedir esta vaga** › Pedir a vaga. Toque no dia: "1 pedido de vaga aguardando"; o "livre" não muda. **Meus pedidos de vaga**: aguardando.
4. Como a logística: Rotas › Programação › **Pedidos de vaga (1)** › Ver e responder. **Recusar** com "Saída lotada" e uma saída sugerida.
5. Como vendedor: o sino "Pedido de vaga recusado" abre os pedidos de vaga; **Aceitar esta data** → "Reservada até …". O calendário mostra "N reservados" naquele dia; o dia mostra a reserva com "Sua reserva".
6. Como a logística: o calendário mostra "Reserva · vendedor · N volumes · bairro"; em Pedidos de vaga › Reservas › **Desfazer a reserva** (motivo) — o vendedor recebe o aviso.
7. (Com o vendedor ligado ao Tiny) uma reserva aprovada › **Ligar ao pedido do Tiny** › o pedido; em Programar aparece "Reservado: …" e **Programar na reserva** → a reserva vira "Cumprida".

## 3. Critérios de aceite

- ✅ Pedido de vaga (nasce aguardando, não muda a ocupação), aprovação (vira reserva e conta para todos), vencimento na leitura, cumprida e remarcada (com aviso), recusa com motivo e sugestões, "Aceitar esta data" (reserva na hora ou pedido novo aguardando), desfazer com aviso — bateria (bloco 82b) e tela local.
- ✅ **Dois aprovados na mesma saída**: o segundo, conferido depois da trava, pede a confirmação ("passa do limite em 1 volume"); sem ela nada grava.
- ✅ **Anonimato com as portas novas**: a reserva e o pedido de vaga de B nunca aparecem abertos para A (todas as portas do vendedor; as que mexem recusam sem revelar). ✅ **Espião**: o pedido de vaga feito num teste não aparece no real (a logística, o próprio vendedor fora do teste, o dia de outro); o aviso nasce marcado.
- ✅ "Simular" bloqueado com o pino na fábrica e sem endereço achado (tela local + teste).
- ✅ Bateria do banco: **TUDO VERDE**, **PERMISSÕES VERDES** (195 conferências, 6499 chamadas da matriz), **ESPIÃO VERDE** (109), **VARREDURA DE ESCRITA VERDE** (38).
- ✅ Lint, tipos, testes (196 arquivos, 1641 testes) e build verdes.
- ✅ Telas no ambiente local, celular (390) e tablet (768); 1 requisição na abertura da aba do vendedor e 1 por toque. ↪️ Rodada 2: depois de cada gesto, a escrita + 1 leitura (pedir, recusar, aceitar; fechar "Meus pedidos" = 1). ⚠️ A aba da logística abre com 2 (a lista + o contador) e "Já programadas" ganhou 1 — **dívidas registradas**.
- ⏳ p95 no banco real (×100 + EXPLAIN): não feito (a fila não toca o banco real). Ensaio local (mediana): contador 2,6 ms; detalhe 14,8; meus pedidos 5,3; calendário do vendedor 11,7; o dia 26,6; ↪️ rodada 2: **a lista da logística p95 12,7 ms** (a ocupação somada por saída, numa consulta só).
- ✅ Verificador do cofre: ver o reporte (zero erro).

## 4. Decisões (todas ⏳ provisórias)

[[D-629 - O pedido de vaga e a reserva com prazo duas tabelas a validade geral e a vencida na leitura|D-629]] (as duas tabelas, a validade, a vencida) · [[D-630 - A logistica responde o pedido de vaga aprovar recusar desfazer e aceitar a data sugerida|D-630]] (a aba da logística, o "Outro" na tela, "Aceitar" sem passar pela logística quando cabe) · [[D-631 - A reserva fecha ao programar os avisos dos pedidos de vaga e o sinal ao vivo|D-631]] (fechar ao programar, as reservas na Programação, os avisos, o sinal) · [[D-632 - A tela do vendedor o Pedir esta vaga o pino na fabrica e Meus pedidos de vaga no toque|D-632]] (a tela do vendedor).

## 5. A ordem de ligar (o publicador — só depois da 81 e da 82 no ar; só entre 22h e 5h)

1. **Conferir antes** (só leitura): as da 82 aplicadas — `select count(*) from information_schema.columns where table_name = 'plt_caminhoes' and column_name = 'visivel_vendedores'` = 1 e `select to_regclass('public.plt_saidas_fechadas')` não nulo; as desta ainda não — `select to_regclass('public.plt_vagas')` nulo; `select count(*) from plt_motivos where tipo = 'vaga_recusa'` falha ou 0. ✅ ligado pela fila em 15/12/2026, 00:00 — bateu (1; não nulo; nulo; 0).
2. **Banco**, uma de cada vez, com `--so`, nesta ordem: `20261214190000_plt_82b_catalogo` → `20261214195000_plt_82b_motivo_tipo` → `20261214200000_plt_82b_pedidos_de_vaga` → `20261214210000_plt_82b_motivos_recusa`. ✅ ligado pela fila em 15/12/2026, 00:00–00:05 (as três antigas que só mudaram para a bateria NÃO foram reaplicadas; a conferência de depois bateu inteira).
   - As três primeiras são **só estrutura** (a terceira acrescenta uma coluna com padrão 48 à configuração do tempo — uma linha, sem reescrever nada que já existe).
   - A quarta **grava dado**: 4 motivos de recusa novos (só acrescenta; não duplica). **Autorizada** no pedido da 82 ("Para o publicador", item 3: "Os motivos iniciais de recusa") e no da 82b ("Mudança de dado: só os motivos iniciais de recusa").
   - **Depois:** `select count(*) from plt_vagas` = 0; `select texto from plt_motivos where tipo = 'vaga_recusa' order by ordem` = os 4; `select vaga_reserva_horas from plt_tempo_config` = 48; `select codigo, reservada from plt_privado.fn_catalogo() where codigo in ('rotas.vagas.ver','rotas.vagas.responder','comercial.painel_vendedor.pedir_vaga')` = 3 × falso; `select tipo, publico from plt_privado.fn_avisos_catalogo() where grupo = 'vagas'` = 2 linhas; `select convalidated from pg_constraint where conname = 'plt_motivos_tipo_ck'` = verdadeiro.
3. **Funções do servidor:** nenhuma nesta (a `calcular-rota` é a da 82). ✅ nada a publicar (15/12/2026).
4. **Site** (a main). **Depois, com o usuário de teste:** (a) um pedido de vaga feito e **cancelado** em "Meus pedidos de vaga"; (b) Rotas › Programação mostra a aba "Pedidos de vaga" e abre; (c) **nada sobra no banco real**: o pedido de teste fica como "cancelado" (o pedido de vaga não se apaga — é história; anotar o id no reporte) e nenhuma reserva vale (`select count(*) from plt_vagas where estado = 'aprovada'` = 0). ✅ site enviado pela fila em 15/12/2026 (a conferência com o usuário de teste fica para o dono: a fila não tem usuário de teste nem endereço configurados).
5. **×100 e EXPLAIN** (na janela): `plt_fn_vagas_lista('aguardando')`, `plt_fn_vagas_contador()`, `plt_fn_vendedor_painel()`, `plt_fn_vendedor_dia(<dia>)`, `plt_fn_programacao_candidatos()` e `plt_fn_rotas_calendario(<semana>)` — as duas últimas ganharam uma leitura de `plt_vagas` pelo índice do pedido/saída. ⏳ não feito pela fila: as portas pedem pessoa logada e a fila só tem leitura sem login.
- **Plano de volta:** voltar o site; as tabelas novas podem ficar (só as portas leem). Os 4 motivos podem ser desligados pela tela (Utilitários).

## 6. Desempenho

Vendedor: 1 requisição na abertura; "Meus pedidos de vaga", o dia, ligar e o detalhe: 1 no toque; nenhum relógio; nenhum `postgres_changes`; listas por cursor (teto 50); escrita idempotente (a chave do gesto). Dívidas novas: o contador da aba (+1 na Programação para quem vê os pedidos de vaga) e as reservas em "Já programadas" (+1) — [[PLT - Lei de Desempenho - Dividas e Andamento 4]]. JS inicial 175,6 KB (igual); a tela do vendedor 10,1 KB.

## 6b. Rodada 2 (a revisão)

Uma leitura por toque (o eco ao vivo do próprio gesto não relê); a lista da logística dentro dos 50 ms; o aviso do sino abre "Meus pedidos de vaga" com o painel aberto; a recusa já aceita mostra "Data aceita: veja o pedido novo." no lugar dos botões. Detalhe no diário.

## 7. Ficou pendente

- A **data que muda no Tiny** não avisa o Painel ao vivo (a tabela dos pedidos é da integração; ele relê ao abrir e no toque).
- A entrega do dia chamar a regra única da carga (porta trancada — continua da 82).
- O **"Programar na reserva"** e o "Ligar" não foram vistos na tela local (o vendedor de teste não está ligado a um vendedor do Tiny) — a bateria prova as portas e o selo; conferir depois de ligar o vendedor do Tiny de alguém.
- Os rótulos da Auditoria para as ações novas (aparecem com o nome técnico até ganharem texto).
- O ×100 no banco real (o publicador).

### Aguardando decisão do dono
As provisórias D-629 a D-632; as da 82 continuam.
