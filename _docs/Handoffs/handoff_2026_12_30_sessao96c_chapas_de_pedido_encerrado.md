---
titulo: Handoff — 2026-12-30 — SESSAO-96c chapas de pedido encerrado
tipo: handoff
data: 2026-12-30
atualizado: 2026-12-30
tags: [handoff, sessao, factory, corte, area/kanban-producao, area/tablet-tv]
---

# 📋 Handoff — 30/12/2026 — SESSAO-96c: o projeto de pedido encerrado sai da lista "a cortar"

Demanda: [[SESSAO-96c - Chapas de Pedido Encerrado]] · diário (o detalhe técnico): [[SESSAO-96c]] · decisão: [[D-890 - O projeto de corte se encerra quando todos os pedidos dele se encerram|D-890]] ⏳ · banco: [[Banco - Cortes do FACTORY]] · origem: [[SESSAO-96 - Corte no Card]].

## 1. O que o dono pediu
O Cowork achou a falha (a tela "Chapas" chamava de "a cortar" toda chapa sem marca, sem olhar o pedido; a primeira carga do Drive traria projetos já produzidos), propôs a regra e perguntou se mandava o conserto para a fila antes de ligar os projetos do FACTORY. **30/12, 19:25 — "cONTINUE".**

## 2. O que foi feito
- **A regra de "projeto encerrado"** mora num lugar só no banco: um pedido com peça viva continua aberto (troca, reposição); entregue ou cancelado encerra; liberado por completo sem peça viva encerra ("produção concluída"); o resto (no PCP, liberado em parte) fica aberto. O projeto encerra quando **todos** os pedidos dele encerram. Minimarcenaria e projeto sem pedido ligado ficam como hoje.
- **Na tela "Chapas":** o projeto encerrado sai da lista "a cortar" e da conta das chapas da máquina. O filtro virou **"Mostrar também os já cortados e os de pedido encerrado"**; com ele, o cartão traz o selo "Pedido entregue", "Pedido cancelado" ou "Produção concluída" e diz "N de M chapas cortadas · K sem registro de corte".
- **Nada é marcado como cortado sozinho:** a chapa sem marca do encerrado diz **"Sem registro de corte"** (no detalhe, na tela da chapa e no bloco "Corte" da janela do card). "Chapa cortada" e "Desfazer" continuam funcionando, para quem quiser acertar a história.
- **Mesma quantidade de requisições:** o motivo vem nas leituras de sempre; nenhum aviso ao vivo novo.
- Técnico: uma atualização do banco (só estrutura: uma visão e as três portas da tela recriadas da 96). Detalhe no [[SESSAO-96c|diário]].

## 3. Como testar, passo a passo
*Antes: o publicador liga a atualização do banco e sobe o site (seção 6). Em 30/12 não há nenhum projeto de corte no banco: até a carga, a tela fica vazia. O teste de verdade é depois da carga (com o dono).*
1. Entre como admin e abra **Fábrica › Produção › CNC** → **Chapas**. Deve aparecer só o que ainda falta cortar: dos projetos de pedido de 30/12, só o do **14025** (projeto 0071), mais os da Minimarcenaria.
2. A linha de cima ("Na CNC: N chapas a cortar · X previstos") não conta os projetos do 14214, 14218, 14231/14242 e 14248.
3. Marque **"Mostrar também os já cortados e os de pedido encerrado"**: aparecem o 0068 (14214), o 0069 (14218) e o 0074 (14231 e 14242) com o selo **"Pedido entregue"** e o 0081 (14248) com **"Produção concluída"**, cada um com "0 de N chapas cortadas · N sem registro de corte".
4. Toque no 0068: o selo no alto, a frase "O pedido está encerrado: … sem registro de corte" e cada chapa com **"Sem registro de corte"** (nunca "A cortar", nunca um nome ou uma hora).
5. Toque numa chapa: o aviso "Pedido entregue: esta chapa está sem registro de corte. Marque só se ela foi cortada." e o botão **Chapa cortada**. Se quiser, marque e depois **Desfazer** (volta a "sem registro").
6. Abra um card do 14025 na CNC → **Corte › Ver as chapas do FACTORY**: as chapas dizem "a cortar". Num card de pedido encerrado, o selo aparece e as chapas dizem "sem registro de corte".
7. Prints da vitrine (banco local, números de pedido de mentira): `Handoffs/imagens/sessao96c/`.

## 4. Critérios de aceite
- ✅ Os cinco casos da tabela: só o do 14025 fica "a cortar" (bateria do banco, bloco da 96c).
- ✅ Pedido entregue com peça de troca viva: o projeto volta; concluída a troca, encerra de novo.
- ✅ Liberado em parte, com as liberadas concluídas: continua "a cortar".
- ✅ Dois pedidos, um entregue e um em produção: "a cortar".
- ✅ Cancelado (no Tiny e pela plataforma): sai, com "Pedido cancelado"; a peça cancelada não conta como viva.
- ✅ Minimarcenaria, projeto sem pedido ligado e ligação desfeita: iguais a hoje.
- ✅ A ocupação = a soma da lista inteira, página por página, com encerrados no meio; nenhuma página curta, nenhum projeto pulado ou repetido.
- ✅ Com o filtro ligado, todos aparecem com o motivo; a chapa sem marca do encerrado diz "sem registro de corte" (bateria + vitrine).
- ✅ Nenhuma chapa, fato, marca, projeto ou evento gravado pela atualização (conferido com dados, reaplicando-a; o arquivo não tem nenhuma gravação).
- ✅ Ensaio ×100 (900 projetos, 5.400 chapas, 450 encerrados): ver a seção 7; a regra de um projeto sai pelos índices.
- ⏳ A peça do modo espião não abre o projeto real: a regra compara a marca do espião do projeto com a da peça; o banco de teste não consegue montar uma peça marcada fora de uma sessão de teste, então a prova ficou no desenho (o bloco diz isso).
- ✅ Prints a 1280, 1024×768 (tablet da CNC) e 390, com o filtro ligado e desligado: `Handoffs/imagens/sessao96c/` (01 a 08). O bloco "Corte" da janela de um card de pedido encerrado não tem print (a vitrine só tem cards de pedidos abertos); a bateria prova o motivo nele.
- ✅ tsc e build verdes; lint verde; `npm test` 222 arquivos, 2.046 testes verdes; a bateria do banco inteira verde (migrations + permissões 207 conferências e 7.034 chamadas + espião 109 + escrita 38); verificador com zero erro.

## 5. Decisões
Provisória ⏳ (levar ao dono): [[D-890 - O projeto de corte se encerra quando todos os pedidos dele se encerram|D-890]] — a regra acima, mais duas escolhas da sessão: com motivos diferentes, o selo é "entregue" > "concluída" > "cancelado"; a peça de um pedido cancelado que espera a decisão do destino conta como viva (o projeto fica "a cortar" até alguém decidir). Para desfazer: recriar as três portas da 96 (sem a visão).

## 6. O que está no ar e o que não está — a ordem de ligar (para o publicador)
**Ligado pela fila em 30/12/2026** (banco 21:40, site em seguida). Ordem: **banco → site**. Nenhuma função do servidor, nenhum n8n. **Nada no banco entre 18h e 18h40.**

**Dados:** nenhum é gravado, mudado ou apagado. A atualização é só estrutura (uma visão nova e três funções recriadas, mesmas assinaturas e permissões). Não precisa de autorização de dado.

1. ✅ ligado pela fila em 30/12/2026 21:40 — **Banco** — `npm run banco:aplicar -- --so 20261230100000_plt_96c_chapas_encerradas.sql`.
   - **Antes (só leitura):** o corpo vivo das três funções é o da 96 — compare `md5(prosrc)` de `plt_fn_chapas_lista`, `plt_fn_chapas_projeto` e `plt_fn_card_corte` com o do arquivo `20261224170000_plt_96_cortes.sql` (normalize o fim de linha). Diferente: **pare**. `select count(*) from pg_views where viewname = 'vw_corte_encerrado'` → 0. Anote `select (select count(*) from plt_corte_projetos), (select count(*) from plt_corte_chapas), (select count(*) from plt_corte_chapas where cortada_em is not null), (select count(*) from plt_corte_fatos)` (em 30/12, 19:15: zero).
   - **Confira também como as peças ficam guardadas hoje (só leitura)** — a mesa não tinha acesso de leitura ao banco vivo: `select count(*) filter (where cancelada_em is not null and concluido_em is null and arquivado_em is null) as canceladas_soltas, count(*) filter (where reposicao_origem_card_id is not null) as reposicoes from plt_cards where tipo = 'unidade'` — é só para registrar; a regra trata a cancelada como não viva e a reposição como peça normal do pedido.
   - **Depois:** a visão existe e **não** tem permissão para `authenticated` nem `anon` (`has_table_privilege`); as três funções executam para `authenticated` e não para `anon`; as quatro contagens iguais às de antes; `select count(*) from plt_privado.vw_corte_encerrado` roda (= nº de projetos).
2. ✅ ligado pela fila em 30/12/2026 ~21:45 — **Site** — subir o ramo na main. Conferência: a tela "Chapas" das duas máquinas abre (vazia até a carga), sem erro no console; o texto do filtro é o novo.

**Não rode a carga dos projetos** (fica para o n8n, com o dono).

## 7. Desempenho
- Requisições: as mesmas da 96 (a lista 1 + 1 por "Ver mais"; o detalhe 1 no clique; o bloco do card 1 no clique). Nenhum aviso ao vivo novo; nada de relógio.
- Ensaio ×100 local (900 projetos, 5.400 chapas, 450 encerrados, 3.600 cards), na bateria inteira: **lista p50 49 ms · p95 54 ms**; com o filtro p95 48 ms; 2ª página p95 41 ms; detalhe p95 9 ms (rodando o bloco sozinho com o PC ocupado: p95 91 ms). A/B no mesmo banco: a lista da 96 dá ~33 ms; a regra para os 900 projetos custa ~40 ms no banco de teste (a primeira versão, que repetia a conta três vezes, dava 311 ms — corrigida). A regra de um projeto sai pelos índices, sem varredura de cards, ligações ou pedidos.
- Observação (não é dívida nova, mas fica anotado): a lista calcula a regra para todos os projetos de pedido a cada abertura, como a 96 já somava todas as chapas. Se os projetos chegarem a muitos milhares, a saída é guardar o "encerrado" como projeção por gatilho.
- Pacote: JS inicial **208,5 KB** (igual ao da main); a tela "Chapas" continua pedaço próprio.

## 8. O cofre
Notas novas: a demanda, este handoff, o diário, [[D-890 - O projeto de corte se encerra quando todos os pedidos dele se encerram|D-890]], a lição [[Memoria - Regras de Negocio - Producao PCP Estoque e Rotas 3#E-560|E-560]] (lista "a fazer" de fonte de fora olha o que já terminou antes da primeira carga); o bloco novo em [[Banco - Cortes do FACTORY]]; a linha no esquema e na Ordem. Verificador: **zero erro** (25 avisos, todos antigos); camada 1 31,6 KB de 40 KB. O mapa das sessões bateu no teto: as quatro linhas de ajustes de 30/09 foram para o arquivo [[Sessoes e Handoffs - ajustes de ago-set 2026]] (como a 95 fez).

## 9. Ficou pendente
- A prova do modo espião com uma sessão de teste de verdade (o banco de teste não monta).
- ~~A conferência no banco vivo de como a peça cancelada e a de troca estão guardadas~~ feita pela fila em 30/12 21:30: 9 peças com cancelamento ainda soltas (nem concluídas nem arquivadas; a regra as trata como não vivas) e nenhuma reposição ligada à origem. Antes: o corpo vivo das três portas era idêntico ao da 96; nenhuma visão; 0 projetos, 0 chapas, 0 marcas, 0 fatos. Depois: a visão sem permissão para logado nem visitante; as três portas executam só para logado; as contagens iguais (0) e a visão roda (0).

### Aguardando decisão do dono
A regra provisória (seção 5), principalmente: o selo com motivos misturados e a peça que espera decisão de destino contando como viva.

### Próximo passo sugerido
Ligar esta atualização e o site; depois a carga dos projetos pelo n8n, e conferir no galpão que a CNC vê só o 14025 e a Minimarcenaria.
