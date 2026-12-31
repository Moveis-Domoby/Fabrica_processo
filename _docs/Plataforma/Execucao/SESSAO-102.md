---
titulo: "SESSAO-102 — diário: testes do banco um por vez"
tipo: execucao
data: 2026-12-30
atualizado: 2026-12-30
tags: [execucao, sessao, testes, bateria, area/processo]
---

# SESSAO-102 — diário (fila do Escritório, 30/12/2026)

Demanda: [[SESSAO-102 - Testes do Banco Um por Vez]] · handoff: [[handoff_2026_12_30_sessao102_testes_do_banco_um_por_vez]] · decisões: [[D-891 - O carimbo da bateria do banco vale 12 horas e so no mesmo dia|D-891]] · [[D-892 - O teste de velocidade mede ate 3 vezes e vale a melhor medida|D-892]] · [[D-893 - O revisor roda a propria bateria so quando a frente mexe no banco|D-893]] · lições: [[Memoria - Processo de Sessao Cofre e Dono#E-561|E-561]] · [[Memoria - Git Shell e Windows 2#E-562|E-562]].

Ramo `sessao-102-testes-do-banco-um-por-vez`, nascido de `origin/main` `b43616fa` (já com a 96, a 100 e a 101). Numeração: o topo nas mesas era D-890 e E-560 (outra mesa); esta sessão usou D-891…D-893, E-561 e E-562.

## O que mudou (arquivos)

| Arquivo | O quê |
|---|---|
| `supabase/testes/velocidade.mjs` (novo) | o ajudante único: `velocidade(descrição, medir, passou, { texto, antesDeRepetir })` mede até 3 vezes (pausas 1 s e 3 s), vale a melhor, imprime todas; `agora()` e `tempoDoPlano()` são os únicos relógios; `imprimirPlacar(falhas)` (a linha `@@placar` que o condutor lê); `medidasPorFora(raiz)` (a trava para o futuro) |
| `supabase/testes/bateria/condutor.mjs` (novo) | o condutor: a vez do PC (`~/.domoby-bateria/vez/`, criada por `mkdir`, atômico), a fila por ordem de chegada (`fila/<hora>-<sorte>.json`), o sinal de vida (10 s / vence em 60 s; nada pelo número do processo), o carimbo (`carimbos/<impressão>.json`), `comecar` / `esperar` / `situacao`, os 10 blocos mais demorados e o placar velocidade × funcionamento |
| `supabase/testes/bateria/vigia.mjs` (novo) | carregado em cada programa da bateria (`--import`): anota as leituras (rastro) e, numa linha de execução à parte, encerra o programa se a vez deixou de ser dele ou se o condutor parou de dar sinal (40 s; folga de 30 s se foi o PC que dormiu) |
| `supabase/testes/bateria/de-mentira.mjs`, `provar-condutor.mjs` (novos) | a bateria de mentira e a prova do condutor (7 cenas, pasta da vez própria) — `npm run test:banco:condutor` |
| `package.json` | `test:banco` → o condutor; + `test:banco:comecar`, `test:banco:esperar`, `test:banco:condutor` |
| `testar-migrations.mjs`, `bloco-s61.mjs`, `bloco-s62-figurinhas.mjs`, 23 blocos, `so-bloco.mjs` | todo teste de velocidade pelo ajudante; o ajudante entra como mais um item dos blocos (`{ bd, conferir, velocidade, titulo, MIGRATIONS }`), igual no `so-bloco.mjs`; a varredura do fim |
| `CLAUDE.md` | a regra 21 (começar e esperar; nunca duas; velocidade já repetida) — e 6 enxugadas de texto para caber no teto de 10 KB |

A armadilha 1 (os roteiros de permissão leem o começo do arquivo grande até `await bd.exec(await readFile(ESQUEMA_INTEGRACAO`): o começo ganhou só uma linha de `import` e a criação do ajudante, fora de `bd.exec` — as provas de permissão montaram o banco igual (verdes na bateria).

## Os tetos: antes e depois (nenhum mudou)

| Onde | Teto (antes = depois) | O que mudou |
|---|---|---|
| grande · S-96 tempos (scorecard e detalhe de 1 pessoa) | < 1500 ms cada | separado: "traz 90 ou mais pessoas" (funcionamento) |
| grande · S-54 volume do Comercial | sem teto (só mostra) | o relógio passou para o ajudante |
| grande · S-56 leitura da rota (20 mil paradas) | < 50 ms | separado do "pelo índice" |
| grande · S-56 ajustes · leitura com o ponto | < 50 ms | separado do "pelos índices" |
| grande · S-56 ajustes · reprogramar com a inserção | < 200 ms | **grava**: ponto de volta antes da 1ª; cada repetição desfaz e refaz |
| grande · S-60 portas do chat (8) | < 400 ms cada | as medidas numa função |
| grande · S-65 portas (9) | < 400 ms cada | idem |
| S-61 portas (6) · página/mídia · regra do armário | < 400 · < 60 · < 20 ms | idem (duas conferências, como antes) |
| S-62 figurinhas (7) | < 50 ms | "favoritar" grava, idempotente (já 7× por medida) |
| 63 · 4 planos das chamadas · 4 escritas | < 50 ms · < 400 ms no total | planos: separado do índice; escritas **gravam**: cada repetição é outra chamada igual (nada depois conta as chamadas) |
| 64 · 3 planos · 4 idas da gravação | < 50 ms · < 400 ms | planos separados; idas **gravam**: ponto de volta |
| 66 · quem recebe o aviso | < 50 ms (média de 20) | — |
| 70 · 7 planos | ≤ 50 (4) e ≤ 100 ms (3 que **gravam**) | separado do índice; as que gravam: ponto de volta antes da 1ª, desfaz a cada repetição |
| 72 · 2 planos · moderar | < 50 · < 50 ms (média de 20) | planos separados; moderar idempotente |
| 77 · 3 planos | ≤ 50 ms | separado do índice |
| 78 · o último pedido de 500 membros | ≤ 50 ms | separado do índice |
| 79 · lista "sem programação" | < 300 ms (média de 20) | — |
| 80 · achar o aviso | < 50 ms (média de 20) | — |
| 82 · calendário, dia, simulação · melhores datas | < 1500 · < 3000 ms (mediana de 5) | — |
| 82b · lista da logística · lista, detalhe, meus, calendário, dia · contador | ≤ 50 (p95 de 20) · < 1500 · < 500 ms | — |
| 82d · calendário · lista · simulação · o dia A×B | ≤ 150 · ≤ 50 · ≤ 150 ms (p95) · p95 ≤ 50 ou mediana ≤ a outra + 15 ms | A×B liga e desliga o modo (termina igual) |
| 83 · 6 telas do vendedor | p95 ≤ 150, 150, 150, 200, 100, 300 ms | — |
| 84 · a porta do disparo · 86 · o sino · 87 · Integrações | p95 < 50 · ≤ 50 · < 50 ms | 84 grava, um aviso só por lista/domingo |
| 88 · 7 medidas · 89 · 4 · 93 · 3 | p50 ≤ 150×4, 100, 300×2 · 150, 150, 100, 50 · 50, 50, 150 ms | — |
| 94 · 1, 30 e 100 cards | p50 ≤ 50, 150, 300 ms | separado: "N etiquetas numa leitura" (funcionamento) |
| 96 · lista, detalhe, cards, fora | p95 < 300, < 100, < 150, < 100 ms | as cinco medidas numa função |
| 99 · 4 contas | p95 ≤ 2000, 4000, 4000, 4000 ms | — |
| 96c (rodada 3, veio com a main) · lista da CNC, com o filtro, 2ª página, detalhe | p95 < 300, < 300, < 300, < 100 ms | os quatro tetos numa conferência viraram quatro, uma por porta, cada uma repetindo só a sua medida |

A 100 e a 101 não têm teto de tempo (só planos sem tempo). As bancadas (`bancada-*`), os ensaios (`ensaio-s99/s101`) e `permissoes/desempenho.mjs` **não fazem parte da bateria** e ficaram como estavam. A medida que só grava e não dava para repetir sem mudar o que vem depois: **nenhuma** (todas viraram ponto de volta, outra igual ou idempotente).

## As provas

- **A bateria de mentira** (`npm run test:banco:condutor`, 7 cenas, ~5 min ao todo): duas ao mesmo tempo (a 2ª espera), três na ordem de chegada, dono morto à força com o número do processo apontando para um vivo (o próximo assumiu em 66 s; o programa órfão se encerrou antes), dono congelado 85 s pelo Windows (`NtSuspendProcess`) e retomado (a congelada parou, a outra rodou, a congelada voltou para a fila e rodou depois — nunca duas), velocidade na 2ª medida / nas 3 / funcionamento sem repetir, o carimbo (9 casos) e o começar/esperar. Todas verdes — saída em [[#Registro das provas]].
- **Sobrevive ao corte do comando:** `comecar` dentro de um comando da sessão que ficou rodando e foi **parado à força** (o "TaskStop" da fila, que mata a árvore do comando); a bateria de mentira de 60 s seguiu e terminou verde (o `esperar` depois viu). A bateria solta nasce pelo WMI do Windows (`Win32_Process.Create`), fora da árvore e do "job" da sessão.
- **A bateria antiga (referência), na cópia congelada do código da main:** verde em **24 min 37 s**, **4.416 conferências** (✔), sem outra bateria no PC, mas dividindo-o com as provas do condutor desta mesa.
- **A bateria nova, pelo condutor (a de verdade), com o PC só para ela:**
  - 21:14 — caiu em 2 min (a figurinha alheia presa dentro da função: [[Memoria - Processo de Sessao Cofre e Dono#E-563|E-563]]); o `esperar` disse "reprovou" mas sem a causa → o condutor passou a mostrar por que um programa cai sem nenhum ✘.
  - 21:20 — **verde em 9 min 27 s, 4.443 conferências** (eram 4.416: +27 das conferências separadas em duas e da varredura nova); sem carimbo, porque **o rastro achou leituras fora da impressão digital**: os anexos da fila que os blocos 88, 89 e 93 leem quando existem (`_escritorio/handoffs/sessao-88-anexos`, `sessao-89-anexos`, `sessao-93-saida`, fora do git, só na pasta principal). Entraram na impressão digital, lidos do disco.
  - 21:30 — **o condutor e a bateria foram encerrados de fora às 21:38** (nenhum erro na saída nem no registro do Windows). ↪️ **Revisto na rodada 2:** a causa provável é a **janela preta** — a bateria solta pelo WMI nascia com um console visível na tela do dono (ele reclamou às 22:11), e fechar a janela encerra o condutor e a bateria juntos. Não era outra mesa. O condutor fez o que devia: o `esperar` respondeu **interrompida** (código 4) e, na seguinte, "a vez … venceu (sem sinal há mais de 60 s): a fila anda".
  - 21:39 — reprovou por **funcionamento** num teste antigo do chat (as 5 fixadas na ordem de fixação): com a bateria rápida, duas fixações caíam no mesmo milésimo. Endurecido com 5 ms entre as fixações (nenhum teto, nenhuma conferência a menos) — [[Memoria - Processo de Sessao Cofre e Dono#E-563|E-563]].
  - 21:47 — **VERDE em 13 min 12 s, 4.443 conferências, 82 testes de velocidade, 0 reprovados, 0 salvos na repetição; carimbo deixado.** A chamada seguinte (`npm run test:banco`) respondeu em 1,5 s: "verde às 22:00, na mesa sessao-102…, com os mesmos arquivos".
  - Os 10 blocos mais demorados (a de 21:47): a matriz das permissões 1 min 51 s · S-94 ensaio 1 min 02 s · S-93 42 s · S-70 35 s · S-96 34 s · S-72 26 s · S-88 25 s · S-78 23 s · S-63 19 s · S-65 19 s.
- Ao lado da de hoje: **24 min 37 s** (a antiga, dividindo o PC com as provas desta mesa) × **9 min 27 s / 13 min 12 s** (a nova, sozinha no PC).

## Erros e como foram resolvidos

- **O primeiro `grep` abriu com `cd`** (regra 20; E-562). Daí em diante, caminho absoluto em todo comando.
- **A bateria de referência lia os arquivos que eu editava:** rodar a antiga na própria mesa enquanto convertia os blocos a deixaria meio velha, meio nova. Parei a primeira e rodei numa **cópia congelada** (`git archive HEAD`) — que, na primeira tentativa, reprovou por falta de `_docs/Fabrica n8n/domoby-fila-tiny-completo.json`: **a bateria lê o cofre** além do esquema. Isso entrou na impressão digital, e daí nasceu o rastro das leituras (o vigia).
- **Heredoc com `\\n` dentro de JSON** chegou como `\n` (o E-551 de novo): a troca não casou e o roteiro parou sem escrever nada; as trocas com barra invertida foram feitas pela ferramenta de editar arquivo.
- **Uma medida pelo plano que grava** (S-70: responder, editar e cancelar o evento medidos com `EXPLAIN ANALYZE`): repetir o plano grava de novo (cancelar duas vezes). Resolvido com o ponto de volta antes da 1ª medida e `antesDeRepetir` desfazendo.
- **CLAUDE.md no teto de 10 KB** já antes (10.224 B): a regra nova coube enxugando seis frases sem perder regra.
- **Outra mesa com a bateria antiga** (sem a trava, armadilha 5) às 20:56: esperei ela terminar antes de rodar a minha.

## Registro das provas

**A prova do condutor** (`npm run test:banco:condutor`, rodada de novo no fim, com tudo pronto): **CONDUTOR PROVADO em 340 s** — 28 conferências verdes: duas (15 s) · três (14 s) · morto (assumiu em 66 s; 73 s) · congelado (162 s) · velocidade (10 s) · carimbo (33 s; a 2ª chamada em 185 ms) · começar/esperar (33 s; "começar" em 1 s, "esperar" curto devolve código 3 em 6 s).

**Variável especial:** com `ANEXOS_88` ligada, o condutor acha a variável e não carimba; uma leitura em `_docs/Plataforma/` (texto) aparece como fora da cobertura e não carimba.

**Site:** `npm run lint` verde (depois de apagar a cópia congelada da main, que ele também lia) · `npm run build` verde (o portão do pacote passou) · `npm test` 225 arquivos, 2.058 testes verdes.

**Um tropeço no fim:** ao gravar este registro por um `node -e` no shell, as crases do texto viraram comandos (`npm run lint\`, `npm run build\`…); todos falharam na hora ("script não existe") sem rodar nada, e o texto foi refeito pela ferramenta de arquivo — o [[Memoria - Git Shell e Windows 2#E-562|E-562]] de novo: texto com crase ou barra não passa pelo shell.

## Rodada 2 (30/12, 22:10–22:55) — sem janela nenhuma

O acréscimo do dono às 22:11 (*"Tem um cmd de node.js toda hora abrindo aqui no meu pc"*) e a revisão r1:

- **O "começar" sem janela:** `Win32_Process.Create` passa a receber `ProcessStartupInformation` com `ShowWindow = 0` (`New-CimInstance -ClassName Win32_ProcessStartup -ClientOnly`). O console que o Windows cria para o condutor solto nasce escondido; os programas da bateria (com `windowsHide`) não ganham janela.
- **Os auxiliares com `windowsHide: true`:** o PowerShell que solta, o `git ls-files` da impressão digital, o `git` das cenas e o PowerShell que congela/retoma na prova. O `spawn` dos programas da bateria já tinha.
- **A prova das janelas** (`provar-condutor.mjs`): uma cena nova, **janela** — solta a bateria de mentira pelo "começar" e confere, pelo próprio Windows (`AttachConsole` + `GetConsoleWindow` + `IsWindowVisible`), que o console do condutor solto está **escondido** e que o do programa **não tem janela**; e que a lista de janelas visíveis (`EnumWindows` + `IsWindowVisible`, que pega também as de console, que são do conhost/Terminal) não ganhou nenhuma janela de console. Além disso, **um vigia de janelas fica de pé a prova inteira** e anota toda janela visível nova: conhost, Terminal, node, PowerShell, cmd, git ou bash reprovam.
- **Um tropeço na cena "duas":** quando a espera começava no instante em que a vez trocava de mão, o aviso de quem estava rodando só vinha 1 minuto depois. Agora o aviso sai também quando muda quem está rodando.
- **Resultados:**
  - cena "janela" sozinha: 6/6, condutor "escondida", programa "sem-janela";
  - corte à força do comando que soltou (bateria de mentira de 40 s): seguiu e terminou verde;
  - prova inteira (`npm run test:banco:condutor`): **CONDUTOR PROVADO em 353 s, 33 conferências**, vigia de janelas com 24 janelas no começo e **0 janelas novas**. (A conta da rodada 1 era 27, não 28 como escrevi.)
  - bateria de verdade solta escondida (console do condutor conferido durante: **escondida**): **VERDE em 16 min 28 s, 4.443 conferências**, 82 testes de velocidade, 0 reprovados, carimbo deixado.
  - lint ✅, `npm test` ✅ 225 arquivos / 2.058 testes.
- Um controle positivo do vigia (abrir de propósito uma janela visível para ver o vigia acusar) **não foi feito**, para não abrir janela na tela do dono. O enumerador funciona: lista as 24 janelas que já estavam abertas, e o console escondido aparece como "escondida", não como "VISIVEL".
- Lição: [[Memoria - Git Shell e Windows 2#E-564|E-564]].

## Rodada 3 (30/12, 23:00–23:25) — a main com a 96c

- **Juntei a main** (`git merge origin/main`, 7 commits da SESSAO-96c, chapas de pedido encerrado, publicada às 21:40). Conflitos: a linha dos blocos no fim do arquivo grande (a 96c acrescentou o bloco dela logo depois da 101; ficou com o ajudante passado aos dois) e os dois índices gerados do cofre, refeitos com `verificar.mjs --gerar`.
- **O bloco da 96c media tempo por fora do ajudante** (`performance.now()` na função `tempo` do ensaio ×100) — a varredura desta sessão reprovaria a bateria na main. Convertido: as quatro portas (lista da CNC, com o filtro, 2ª página, detalhe) pelo ajudante, **os mesmos tetos** (p95 < 300, < 300, < 300, < 100 ms), uma conferência por porta (antes, uma só com os quatro). Na tabela dos tetos acima.
- **Bateria de verdade no conteúdo juntado** (começar escondido + esperar): **VERDE em 16 min 55 s, 4.483 conferências** (4.443 + as do bloco da 96c, que agora conta 4 de velocidade em vez de 1), **86 testes de velocidade**, 0 reprovados, 0 salvos na repetição; **carimbo deixado** (23:19). As da 96c: lista p95 52,5 ms, filtro 48,0, 2ª página 42,8, detalhe 10,1.
- lint ✅, build ✅ (o portão do pacote), `npm test` ✅ 225 arquivos / 2.060 testes (a 96c trouxe 2), verificador zero erro.
