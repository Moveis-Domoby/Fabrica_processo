---
titulo: "Diário — SESSAO-82d · O limite do dia pela média de móveis (o modo média)"
tipo: execucao
data: 2026-12-17
atualizado: 2026-12-17
tags: [execucao, sessao, area/comercial, area/logistica-rotas]
---

# 📓 SESSAO-82d — diário (fila do Escritório, 17/12/2026)

Demanda: [[SESSAO-82d - Painel do Vendedor - Limite pela Media]] · handoff: [[handoff_2026_12_17_sessao82d_limite_pela_media]].

## Entendimento (no lugar do OK do dono — modo fila)
- O dono quer que, **enquanto nenhum caminhão está liberado**, o Painel do vendedor use como limite do dia a **média de móveis que saiu por dia** (60 dias, segunda a sexta e sábado à parte, todos os caminhões) e que o **pedido sem programação ocupe o dia da entrega**. A unidade é o móvel.
- Tudo o que já existia (o modo por caminhão) continua; liberar um caminhão volta a ele.
- Frentes 2 e 3: a simulação e o pedido de vaga **pelo dia**; a logística aprova **só o dia ou com caminhão e saída**; "Fechar o dia inteiro".
- Frente 4: as provisórias da 82 e da 82b confirmadas; o ClickUp fora das regras.
- Nenhuma pergunta ao dono: o pedido autoriza a estrutura (o caminhão opcional no pedido de vaga) e não há mudança de dado.

## Decisões técnicas
1. **Nenhuma porta nova** (as permissões e o catálogo não mudam): as dez portas tocadas ganham um ramo do modo média **no começo**, com `return` próprio; o caminho de antes fica igual (copiado por intervalo de linhas da versão viva, `20261214200000`).
2. **A régua única do dia**: `fn_vagas_dias_media(de, até, sem_vaga)` — calendário, dia, simulação, lista, aprovação e o "pedir" leem dela. A média (`fn_vagas_media`) entra numa leitura só (o índice da data da programação), sem tabela e sem relógio.
3. **Os móveis** = as unidades dos itens sem o frete (`vw_itens_producao.unidades`) — a mesma base de `fn_carga_pedido`, sem multiplicar pelos volumes.
4. **O pedido de vaga só do dia**: `caminhao_id` e `rota` aceitam nulo (os dois juntos — check validado). A carga gravada = soma das quantidades; unidade "moveis".
5. **A trava do dia** (`fn_vagas_travar_dia`, trava de conselho por dia) no aprovar e no aceitar a sugestão; a leitura da ocupação vem DEPOIS da trava (instrução nova, foto nova).
6. **"Fechar o dia inteiro"** = o fechamento sem caminhão da tabela que já existe; no modo média só ele conta.
7. **Numeração** D-645…D-648, E-440, A-340: ↪️ rodada 2: na 1ª entrega eram D-640…D-643 (pulados para não colidir com a 84 e a 85) — e mesmo assim colidiram: a 84 e a 85 usaram D-640…D-644. Renumeradas para D-645…D-648, o primeiro livre depois de conferir a main e todas as mesas abertas (lição E-441).
8. **A atualização do banco**: `20261217200000` (depois da `20261217100000` da 84, que está em outra mesa e não depende desta).

## Arquivos
- `supabase/migrations/20261217200000_plt_82d_limite_pela_media.sql` (nova).
- `supabase/testes/blocos/sessao-82d-limite-pela-media.mjs` (novo; ligado em `testar-migrations.mjs`); os blocos 82 e 82b reaplicam a 82d depois das suas (E-81).
- Telas: `src/comercial/vagas/{api.ts, ProgramacaoDaRota.tsx, JanelaDoDia.tsx, ModalSimular.tsx, MeusPedidosDeVaga.tsx}`, `src/rotas/{AbaPedidosDeVaga.tsx, pedidosDeVaga.ts, AbaProgramar.tsx, AbaCalendario.tsx, api.ts}`, `src/paginas/caminhoes/CapacidadeVagas.tsx`, `src/admin/capacidade.ts`; teste `src/comercial/vagas/modoMedia.test.ts`.
- O ambiente local de teste (`scripts/teste-permissoes/semente.mjs`): a fábrica de mentira ganhou 4 semanas de entregas passadas e um pedido sem programação na próxima sexta (só para a média ter número na tela local).
- Cofre: demanda, este diário, handoff, D-645…D-648, D-623…D-632 confirmadas, E-440, A-340, o bloco no fim de [[Banco - Logistica ROTAS e Entregas 3]], a Ordem; o ClickUp fora do `CLAUDE.md`, da nota do repositório, das Regras de Ouro e do modelo de demanda.

## Erros e como foram resolvidos
- `sed` com intervalo começando na linha 1 engoliu o pedido inteiro ao gravar a demanda (o fim do intervalo nunca casou) → `tail -n +2`.
- Variável `record` lida antes de preenchida na simulação (o laço das rotas pode ser vazio) → variáveis simples (A-340).
- O `capitalize` da tela pôs maiúscula em "o dia (caminhão a definir)" (E-440) → a maiúscula foi para a função do dia curto.
- O caminho de barra invertida do script de trocas sumiu no Git Bash (E-9) → `pathToFileURL`.

## Testes
- Bloco 82d: 47 conferências verdes (as médias batem com a consulta direta; o caso do dono; liberar/desligar caminhão; simulação; pedido e aprovação pelo dia; trava; recusar/aceitar; ligar e cumprir; fechar o dia; anonimato; Configurações). Ensaio local p95: calendário 10,8 ms, dia 46,9 ms, lista 18,1 ms, simulação 15,9 ms.
- Blocos 82 e 82b contra a versão nova: verdes (o modo por caminhão não mudou).
- `npm run test:banco` inteira, lint, tipos, 1647 testes do site e build: ver o handoff.

## Tela (ambiente local de teste — nenhum dado no banco real)
Prints em `C:\Users\wccau\.escritorio\telas\domoby\sessao-82d-limite-pela-media\`: 01 calendário (tablet), 02 a sexta com o previsto, 03 simulação pelo dia (celular), 04 pedir só o dia, 05–09 a logística (lista, detalhe, aprovar só o dia ou com caminhão, a reserva), 10 o quadro "Modo média ativo", 11 fechar o dia inteiro, 12 o 25/12 "Sem saída" no celular.

## Rodada de acerto (a bateria inteira)
- 1ª rodada: dois ✘ — (a) a média do bloco dependia das programações passadas que os blocos de cima deixam (5 em vez de 8) e, com ela, a quantidade da trava virou 0 → o bloco passou a tirar da janela, só na transação, as programações dos últimos 60 dias antes de montar o passado do teste (8 e 4 exatos, sozinho ou na bateria); (b) a lista "sem programação" da 79 (326 ms, teto 300) — **a main pura dá o mesmo** (669 ms com a máquina carregada; 261 ms na rodada limpa): oscilação da máquina, não desta entrega.
- 2ª rodada: o dia do vendedor no modo média p95 79 ms no banco cheio. O dia do modo por caminhão (82b) deu 43–61 ms no mesmo banco: o custo é a conta dos previstos de antes. Acerto: o dia do modo média monta a conta do que já leu (sem chamar a régua do dia, que relia os previstos); a prova compara com o modo de antes no mesmo banco (acréscimo ≤ 15 ms) e confere que o dia e o calendário dão a mesma conta.

## Rodada 2 (a revisão r1)
- A main de 17/12 (a 84 publicada) trazida para o ramo por junção (merge de origin/main): conflitos resolvidos — a Ordem e a lição da tela com as duas linhas; a bateria com o bloco da 84 antes do da 82d (a ordem de produção); os índices e o mapa do Comercial tomados da main e **regerados** pelo verificador.
- As decisões renumeradas D-640…D-643 → **D-645…D-648** (arquivo, id, título e todas as citações, por um roteiro que só troca o número solto nos arquivos desta sessão; nas notas comuns, só a ligação com o título).
- Testes depois da junção: lint, tipos, build e 201 arquivos / 1712 testes do site verdes; permissões (207 / 6499), espião (109) e varredura de escrita (38) verdes; bloco 82d verde (o dia, pela mediana: 45,4 × 40,9 ms e 57,8 × 58,4 ms nas duas rodadas). A medida antiga da lista "sem programação" da 79 (teto 300 ms) deu 307–350 ms nas rodadas depois da junção — comparação com a main pura na mesma hora no reporte.
