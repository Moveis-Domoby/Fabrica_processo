---
titulo: Handoff — 2026-12-14 — SESSAO-82 Painel do vendedor
tipo: handoff
data: 2026-12-14
atualizado: 2026-12-14
tags: [handoff, sessao, area/comercial, area/logistica-rotas, area/acesso-usuarios]
---

# 📋 Handoff — 14/12/2026 — SESSAO-82 · O Painel do vendedor (parte 1)

Demanda: [[SESSAO-82 - Painel do Vendedor - Programacao da Rota]] · diário: [[SESSAO-82]].

## 1. O que o dono pediu

Uma tela para os vendedores dentro do Comercial (Meus clientes · Meus resultados · **Programação da rota**, a principal), com quase nenhuma outra permissão além dela, do chat e do que é pessoal. Na Programação: ver as datas com vaga no caminhão **sem mexer em nenhum caminhão**, ver a rota **anônima** (dos outros, só bairro, cidade e volumes; dos clientes dele, tudo), **simular** um pedido na rota já montada e pedir a vaga para a logística aprovar (vira reserva com prazo) ou recusar sugerindo outra data. Vaga em volumes com limite por caminhão (a cubagem vem depois).

## 2. O que foi feito (frentes 1 a 5, 8 e 9; as 6 e 7 vão para a 82b)

- **O vendedor fica só com o Painel, o chat e o pessoal** ([[D-622 - O vendedor fica so com o Painel do vendedor o chat e o que e pessoal|D-622]]). O menu dele: Início (Meu painel, Meus afazeres, Chat), Comercial › Painel do vendedor e Tech › Sugestão de melhoria; qualquer outro endereço volta para a casa.
- **Comercial › Painel do vendedor** com as três abas; abre na Programação da rota (as outras dizem "Em breve"): o calendário das próximas 3 semanas (só os dias com saída), a barra em quatro partes (na rota, reservado, previsto, livre) e o rótulo Folgado / Apertado / Lotado / Sem saída com o motivo; o dia num toque, com as saídas, o "Sai às", "X de Y volumes", as paradas na ordem da rota (os de outro vendedor só com posição, bairro, cidade, volumes e estado; os dele inteiros, com o selo "Seu cliente") e os previstos sem caminhão ([[D-623 - O Painel do vendedor a programacao da rota sem os dados dos outros vendedores|D-623]]).
- **Simular um pedido**: o endereço com o pino, os móveis do catálogo (ou de nome livre, com os volumes), o valor, a data desejada ou "Melhores datas"; para cada saída: cabe ou passa do limite, "entre o bairro A e o bairro B", a melhor em destaque; os km e minutos a mais pelas ruas num toque, calculados no servidor, que devolve só números. Nada é gravado. **O "Pedir esta vaga" não aparece ainda** (82b).
- **A capacidade** (Configurações › Caminhões › aba "Capacidade e vagas"): limite por saída, saídas de segunda a sexta e no sábado, "Aparece para os vendedores", e fechar um dia ou uma saída com o motivo ([[D-624 - A capacidade dos caminhoes e o dia ou a saida fechada|D-624]]). Nada nasce preenchido: até a logística ligar, o vendedor vê "A logística ainda não abriu vagas para os vendedores".
- **A regra única da carga** e a ocupação somando os previstos ([[D-625 - A regra unica da carga e a ocupacao do dia somando os previstos|D-625]]).
- **O vendedor do Tiny na Equipe** (o campo "Vendedor no Tiny" na ficha) ([[D-626 - A pessoa ligada ao vendedor do Tiny pelo codigo|D-626]]).
- **Os três cargos da logística** ganham os pedidos de vaga (reservados até a 82b) e a capacidade ([[D-627 - A logistica avalia os tres cargos que programam ganham os pedidos de vaga e a capacidade|D-627]]).
- **O mapa sem vazamento**: o cache do mapa e os caminhões só para quem tem Rotas, entregas ou o endereço do pedido ([[D-628 - O mapa e os caminhoes so para quem tem Rotas entregas ou o endereco do pedido|D-628]]).
- **Ao vivo:** "o dia X mudou" pelo websocket (só a data); a tela relê o calendário e aquele dia.
- **A prova do anonimato** na bateria do banco ([[Memoria - Migrations Aplicador e Ensaio 2#A-328|A-328]]).

Prints: `imagens/sessao82-01-capacidade-dos-caminhoes-logistica.png`, `…-03-vendedor-calendario-de-vagas.png`, `…-04-vendedor-dia-anonimo.png`, `…-05-simulacao-no-celular.png`.

## 3. Como testar, passo a passo (depois de ligado)

1. **Antes:** a 81 no ar; o publicador liga as 3 atualizações do banco, a função de rotas e o site (abaixo). Em Configurações › Equipe › ficha do Gabriel e da Géssica, escolha o "Vendedor no Tiny" de cada um ("Morais" e "Gessica").
2. Como a logística (ou você): **Configurações › Caminhões › Capacidade e vagas** — no Hyundai HR, limite 15, 2 saídas na semana, 1 no sábado, ligue "Aparece para os vendedores", Salvar.
3. Pelo "ver como" do Gabriel (Equipe › ficha › Ver como esta pessoa vê) ou entrando como ele: o menu só com Início, Comercial › Painel do vendedor e Sugestão de melhoria.
4. **Painel do vendedor**: as 3 semanas com a barra e o rótulo. Toque num dia: os pedidos dos outros só com bairro, cidade e volumes; os dele inteiros, com "Seu cliente".
5. Feche um dia (Caminhões › Capacidade e vagas › Fechar, com o motivo): no Painel ele aparece como "Sem saída", com o motivo. Reabra.
6. **Simular um pedido**: endereço › Achar no mapa › escolha um móvel › valor › "Melhores datas" › Simular: as saídas com "Cabe", "entre … e …", a melhor em destaque; toque em "Ver km e minutos pelas ruas".
7. Com o Painel aberto num celular, programe um pedido no dia em Rotas › Programação: o dia muda sozinho no Painel.

## 4. Critérios de aceite

- ✅ Login como vendedor: o menu enxuto, outro endereço volta para a casa (ambiente local + teste do site).
- ✅ Calendário com as 3 semanas, as quatro partes, o rótulo e o dia fechado com o motivo (bateria + tela local).
- ✅ No dia, o pedido de outro só com posição, bairro, cidade, volumes e estado; o dele inteiro, com o selo.
- ✅ A prova do anonimato passa (todas as portas novas como A; o admin vê tudo; quem não pode recebe a recusa; quem não está ligado vê anônimo). ⏳ "o pedido de vaga feito num teste não aparece no real": é da 82b (a prova geral do espião já chama as portas novas como gente de fora).
- ✅ A simulação: cabe/passa, a posição entre dois bairros, a melhor. ⏳ Os km pelas ruas: a função devolve só números (código), mas a função do servidor não roda no ambiente local — conferir na rede depois de publicada.
- ⏳ Pedido de vaga, recusa, desfazer, dois aprovados ao mesmo tempo, os dois avisos do sino: **82b**.
- ✅ Mapa: o vendedor não lê o cache do mapa nem os caminhões direto (0 linhas); a logística lê (bateria).
- ✅ O cargo Vendedor exatamente com o conjunto; os três da logística com as novas; nenhum outro cargo muda (bateria).
- ✅ Tempo real: o sinal sai, levando só o dia (bateria). ⏳ Ver a tela mudar sozinha: o ambiente local não tem o websocket — conferir em produção.
- ✅ Celular (390) e tablet (768) — prints; 1 requisição na abertura da aba e 1 por toque no dia (rede do ambiente local).
- ⏳ p95 com ×100 no banco real e o EXPLAIN com dado de produção: não feitos (a fila não toca o banco real); ensaio local: calendário 6,5 ms, dia 20,5 ms, simulação 38 ms, melhores datas 50 ms (saída com 40 paradas).
- ✅ Catálogo, guarda dos botões, espião e varredura de escrita; `npm run test:banco`, tipos, lint e testes — todos verdes.
- ⏳ ClickUp: não mexido (modo fila — o dono cuida).

## 5. Decisões

- **Do dono:** [[D-622 - O vendedor fica so com o Painel do vendedor o chat e o que e pessoal|D-622]] (revisa a D-568).
- **Provisórias (⏳):** D-623 (a tela e o anonimato), D-624 (capacidade e fechamento — tabela própria), D-625 (a regra da carga e a ocupação), D-626 (o código do vendedor do Tiny), D-627 (os três cargos da logística), D-628 (o mapa e os caminhões).

## 6. O que está no ar e o que não está

**Ligado pela fila em 14/12/2026:** ✅ as três atualizações do banco (23:28–23:31), ✅ a função de rotas, ✅ o site (a main). Conferências: antes — a 81 no ar (0 colunas antigas), a lista do cargo Vendedor guardada (94 permissões, no arquivo de publicação da fila); depois — vendedor = 9, adm_logistica 83, adm_pcp_logistica 90, operador_rotas 63, caminhões visíveis aos vendedores = 0, a regra da carga = volumes. O vendedor do Tiny NÃO foi ligado (falta o OK do dono). **A ordem de ligar (o publicador, só depois da 81 no ar e só entre 22h e 5h):**

1. **Conferir antes** (só leitura): a 81 aplicada (`select count(*) from information_schema.columns where table_name = 'plt_usuarios' and column_name in ('papel','modulos','super_admin','pode_auxiliar')` = 0) e o cargo Vendedor como está hoje (`select permissoes from plt_cargos where chave = 'vendedor'` — guardar a lista).
2. ✅ ligado pela fila em 14/12/2026, 23:28–23:31 — **Banco**, uma de cada vez, com `--so`: `20261214160000_plt_82_catalogo` → `20261214170000_plt_82_painel_vendedor` → `20261214180000_plt_82_cargos`.
   - A terceira **muda dado** (autorizado pelo dono no pedido de 14/12, 04:52: o cargo Vendedor só com o painel, o chat e o pessoal; e as permissões novas nos três cargos da logística). Os motivos de recusa são da 82b (não entram agora).
   - **Depois:** `select chave, array_length(permissoes,1) from plt_cargos where chave in ('vendedor','adm_logistica','adm_pcp_logistica','operador_rotas')` (vendedor = 9); `select count(*) from plt_caminhoes where visivel_vendedores` = 0; `select plt_privado.fn_carga_unidade()` = volumes; como o Gabriel (ver como) o menu enxuto.
3. ✅ ligado pela fila em 14/12/2026, 23:33 — **Função do servidor** `calcular-rota` (o arquivo inteiro). **Depois:** a Programação da logística continua desenhando a rota pelas ruas.
4. ✅ ligado pela fila em 14/12/2026 (envio logo após a função) — **Site** (a main). **Depois:** o Painel do vendedor abre com "A logística ainda não abriu vagas…"; Rotas › Programação e Entregas do dia seguem iguais.
- **Não** preencher limites nem ligar caminhões (é a logística, na tela). **Ligar o vendedor do Tiny** do Gabriel (968751856) e da Géssica (1041888907): só com o OK do dono, ou ele faz na Equipe.
- **Plano de volta** (se precisar): voltar o site; o cargo Vendedor recebe de volta a lista guardada no passo 1 (pela tela de Cargos); as colunas e a tabela novas podem ficar (ninguém lê sem as portas).

## 7. Desempenho

1 requisição na abertura da aba e 1 por toque no dia; nenhum relógio buscando dado (a busca de móveis só espera a pessoa parar de digitar); nenhum `postgres_changes`; a lista de móveis por cursor, teto 50; JS inicial 175,6 KB (igual), a tela num pedaço de 6,8 KB. Ensaio local acima. **Falta:** o ×100 e o EXPLAIN no banco real (o publicador, na janela: `node supabase/testes/permissoes/desempenho.mjs` com as portas novas).

## 8. O cofre

Demanda, diário, este handoff, D-622 a D-628 (D-568 revista), lições E-433, E-434, A-328, A-329, o bloco do banco em [[Banco - Logistica ROTAS e Entregas 3]], a Ordem das Sessões. Verificador: **zero erro** (20 avisos antigos). Bateria do banco inteira verde (a antiga; permissões 195 conferências e 6227 chamadas; espião 109; varredura de escrita 38); lint, tipos, 1634 testes do site e build verdes.

## 9. Ficou pendente

- **82b:** o pedido de vaga (tabela de fatos, aguardando/aprovada/recusada/vencida/cumprida/remarcada/desfeita/cancelada), a reserva com prazo (a validade de 48 h), "Meus pedidos de vaga", a aba "Pedidos de vaga" na Programação da logística, o selo e o "Programar na reserva", os motivos de recusa, os dois avisos do sino, a prova "dois aprovados ao mesmo tempo".
- A entrega do dia passar a chamar a regra única da carga (hoje as duas contas são iguais e a bateria prova).
- Mudança só da data prevista de um pedido não avisa o Painel ao vivo (relê ao abrir ou ao tocar no dia).
- O pino do cliente do próprio vendedor no dia (não há mapa nenhum para o vendedor nesta entrega).
- A Géssica guarda o "abrir o modo tablet" como ajuste pessoal (não é do cargo): tirar ou não é do dono.

### Aguardando decisão do dono
As provisórias D-623 a D-628; a Géssica com o modo tablet; quem liga o vendedor do Tiny do Gabriel e da Géssica.
