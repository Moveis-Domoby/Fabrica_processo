---
titulo: Handoff — 2026-12-30 — SESSAO-102 testes do banco um por vez
tipo: handoff
data: 2026-12-30
atualizado: 2026-12-30
tags: [handoff, sessao, testes, bateria, area/processo]
---

# 📋 Handoff — 2026-12-30 · SESSAO-102 · Testes do banco: um por vez, sem repetir à toa

Demanda: [[SESSAO-102 - Testes do Banco Um por Vez]] · diário (o detalhe técnico, a tabela dos tetos e as provas): [[SESSAO-102]] · mapas: [[MOC - Processo de Trabalho]] · [[MOC - Publicacao e Infra]].

## 1. O que o dono pediu

30/12, 18:42: *"Porque todos estão demorando tanto assim?"* — e, às 18:45, *"Mande"*, aos três consertos propostos: uma bateria por vez no PC; se só a velocidade reprovar, repetir só aquele teste; o publicador não repetir o que a revisão acabou de aprovar, se nada mudou.

## 2. O que foi feito

- **Uma bateria do banco por vez no PC.** Quem pede a bateria entra numa fila única do computador (a mesma para todas as mesas), na ordem de chegada, e vê a cada minuto quem está rodando, há quanto tempo e a sua posição. Quem está com a vez dá sinal de vida a cada 10 segundos; se o sinal parar por 1 minuto (programa morto, PC desligado, processo congelado), a vez vence sozinha e o próximo assume. Uma bateria que perdeu a vez se encerra sozinha — nunca duas ao mesmo tempo.
- **Velocidade reprovada mede de novo, ali mesmo.** Todo teste de tempo passa por um ajudante único que, se a medida passar do teto, mede de novo até 3 vezes (com pausas) e fica com a melhor. **Nenhum teto mudou.** Onde um mesmo teste misturava "usa o índice" com "leva até X ms", virou dois — o "usa o índice" não ganha segunda chance. No fim, a bateria diz em separado quantas reprovaram por velocidade e quantas por funcionamento, e mostra os 10 blocos mais demorados.
- **O mesmo conteúdo não roda duas vezes.** A bateria verde deixa um carimbo com a impressão digital do conteúdo de tudo o que ela lê; pedir de novo com o mesmo conteúdo (até 12 horas, no mesmo dia) responde na hora: "verde às HH:MM, na mesa X, com os mesmos arquivos". Mudou só texto do cofre: vale. Mudou código, banco ou teste (mesmo sem commit): roda.
- **Começar e esperar.** "Começar" solta a bateria fora da sessão e volta na hora; "esperar" aguarda no máximo 8 minutos e diz verde, reprovou ou ainda rodando. O `npm run test:banco` sozinho continua rodando e esperando até o fim.
- **Sem janela nenhuma na tela do dono** (o pedido dele às 22:11: *"Tem um cmd de node.js toda hora abrindo aqui no meu pc"*). A bateria solta pelo "começar" abria uma janela preta a cada vez — e, se ele a fechasse, a bateria morria (o que explica a bateria "encerrada de fora" às 21:38). Agora ela nasce escondida, e os programas que o condutor chama também.
- **Atualizada com a entrega das chapas de pedido encerrado** (publicada em 30/12, 21:40): a frente juntou a main, e o teste de velocidade dessa entrega também ganhou a segunda chance — as quatro medidas (a lista da CNC, com o filtro, a 2ª página e o detalhe), cada uma na sua conferência, com os mesmos limites.

Técnico, em uma linha: `supabase/testes/velocidade.mjs` (o ajudante), `supabase/testes/bateria/` (o condutor, o vigia, a bateria de mentira e a prova), `package.json` e a regra 21 do `CLAUDE.md` — detalhe no [[SESSAO-102|diário]].

## 3. Como testar, passo a passo

Não há tela: é a bateria do banco. Num terminal na pasta da frente (`npm --prefix <pasta>` ou a própria pasta):

1. `npm run test:banco:condutor` — a prova com a bateria de mentira (uns 6 minutos): nenhuma janela, duas ao mesmo tempo, três na fila, dono morto à força, dono congelado, velocidade, carimbo e começar/esperar. **Nenhuma janela preta aparece na tela** enquanto ela roda (um vigia de janelas confere do começo ao fim). Deve terminar em **CONDUTOR PROVADO**.
2. `npm run test:banco:comecar` — volta em segundos dizendo "bateria do banco solta", **sem abrir janela nenhuma**.
3. `npm run test:banco:esperar` — volta em até 8 minutos com "ainda rodando" (repita) e, no fim, **VERDE** com o tempo e o número de conferências; logo acima, os 10 blocos mais demorados.
4. De novo `npm run test:banco` — responde **na hora**: "verde às HH:MM, na mesa …, com os mesmos arquivos".
5. Para ver a fila: `npm run test:banco -- situacao`.

## 4. Critérios de aceite

| Critério | Situação |
|---|---|
| Duas mesas ao mesmo tempo: a segunda espera | ✅ prova "duas" (processos separados) |
| Três na fila na ordem de chegada | ✅ prova "tres" |
| Dono morto à força: o próximo assume em até 2 min, mesmo com o número do processo reaproveitado | ✅ prova "morto": assumiu em 66 s com o número do processo de um programa vivo |
| Dono congelado além do prazo e retomado: nunca duas | ✅ prova "congelado" (congelado 85 s pelo Windows) |
| Velocidade passa na 2ª: verde com as medidas; reprova nas 3: conta como velocidade | ✅ prova "velocidade" |
| Funcionamento reprovado: reprova na primeira, sem repetir | ✅ prova "velocidade" |
| Nenhum teto mudou (a lista antes e depois) | ✅ a tabela no diário |
| O número de conferências não caiu | ✅ ver §7 |
| Mesmo conteúdo em segundos; um caractere em `supabase/` ou `src/` roda; só `_docs/` vale | ✅ prova "carimbo" (214 ms) |
| Carimbo vencido, parcial ou de outro Node: roda | ✅ prova "carimbo" |
| "Começar" volta em segundos e sobrevive; "esperar" nunca passa de 8 min | ✅ prova "comecar" + o corte à força do comando que soltou (diário) |
| O "começar" e a prova do condutor não abrem **nenhuma** janela (acréscimo de 22:11) | ✅ cena "janela": o console do condutor solto está **escondido** e o do programa não tem janela; a lista de janelas visíveis do Windows é a mesma antes e durante; e o vigia de janelas, de pé a prova inteira (24 janelas no começo), não viu **nenhuma** janela nova. Na bateria de verdade, o console do condutor solto também conferido: escondido |
| **Uma** bateria de verdade, inteira e verde, pelo condutor novo | ✅ ver §7 |
| tsc, lint, testes, build; verificador do cofre zero erro | ✅ ver §8 |

## 5. Decisões (provisórias, esperando o dono)

- [[D-891 - O carimbo da bateria do banco vale 12 horas e so no mesmo dia|D-891]] — o carimbo vale 12 horas e só no mesmo dia de Brasília. Desfazer: apagar os carimbos ou rodar com `--de-novo`.
- [[D-892 - O teste de velocidade mede ate 3 vezes e vale a melhor medida|D-892]] — até 3 medidas, vale a melhor; os tetos são os mesmos. Desfazer: 1 tentativa no ajudante.
- [[D-893 - O revisor roda a propria bateria so quando a frente mexe no banco|D-893]] — o revisor roda a própria bateria (`--de-novo`) só quando a frente mexe no banco ou nas permissões; o publicador aceita o carimbo.

## 6. O que está no ar e o que não está

Nada vai para o banco, para as funções do servidor nem para o n8n; **nenhuma tela muda**. Só a branch, esperando o gerente. **✅ ligado pela fila em 30/12/2026 23:51:** conferência de antes (só testes, cofre e configuração mudam contra a main), lint, build, testes (2.060) e o portão da bateria (o carimbo da revisão, verde às 23:43, respondeu na hora); junção na main.

**Para o publicador — a ordem de ligar:** só juntar na main (o site sobe igual, nada muda para quem usa o sistema).
- **Antes:** a frente já juntou a main com a entrega das chapas (rodada 3); conferir que, contra a main de agora, ela só mexe em `supabase/testes/`, `package.json`, `.gitignore`, `CLAUDE.md` e `_docs/` (`git diff --stat origin/main...`); arquivo de tela, migration ou função mudados: **pare**.
- **Portão:** `npm run test:banco:comecar` e `npm run test:banco:esperar` — se o carimbo da revisão valer, responde na hora (o primeiro uso de verdade).
- **Depois:** o site abre como antes.
- **Dado:** nenhuma atualização do banco, nada grava, muda ou apaga dado que já existe — não há o que autorizar.

## 7. Desempenho

Nenhuma tela ou porta tocada. A bateria:
- **Antes** (a de sempre, na cópia congelada da main, dividindo o PC com as provas desta mesa): verde em **24 min 37 s**, **4.416 conferências**.
- **Depois** (pelo condutor, sozinha no PC): verde em **9 min 27 s** e, a final, em **13 min 12 s**, **4.443 conferências** (+27: as conferências separadas em duas e a varredura nova), 82 testes de velocidade, nenhum reprovado, nenhum precisou da repetição; carimbo deixado, e a chamada seguinte respondeu em 1,5 s. Os 10 blocos mais demorados e as tentativas do meio (uma caiu por erro meu, uma morreu com a janela preta fechada, uma pegou um teste antigo instável, endurecido) estão no [[SESSAO-102|diário]].
- **Rodada 2 (depois da correção da janela; o condutor mudou, então rodou de novo):** verde em **16 min 28 s**, 4.443 conferências, 82 testes de velocidade, nenhum reprovado; carimbo deixado; solta escondida, sem janela.
- **Rodada 3 (com a main juntada, a entrega das chapas dentro): a bateria que vale para o publicador** — verde em **16 min 55 s**, **4.483 conferências**, 86 testes de velocidade, nenhum reprovado; **carimbo deixado às 23:19** (é o que o portão do publicador encontra, se nada mudar).
- O mais demorado: a matriz das permissões (1 min 51 s), depois os ensaios ×100 da etiqueta (1 min 02 s) e das peças (42 s).
- Acelerar a bateria ficou fora do escopo (só a lista dos 10 mais demorados).

## 8. O cofre

Notas novas: a demanda, o diário, este handoff, [[D-891 - O carimbo da bateria do banco vale 12 horas e so no mesmo dia|D-891]], [[D-892 - O teste de velocidade mede ate 3 vezes e vale a melhor medida|D-892]], [[D-893 - O revisor roda a propria bateria so quando a frente mexe no banco|D-893]]; lições [[Memoria - Processo de Sessao Cofre e Dono#E-561|E-561]] (teto com o PC dividido reprova código bom; o remédio é a vez, não o teto) , [[Memoria - Git Shell e Windows 2#E-562|E-562]], [[Memoria - Processo de Sessao Cofre e Dono#E-563|E-563]] e [[Memoria - Git Shell e Windows 2#E-564|E-564]] (o processo solto pelo Windows abria janela); a linha na Ordem e no mapa das sessões. Verificador: **✅ zero erro** (26 avisos, todos de antes desta sessão: notas antigas acima do teto, índices grandes, citações como texto).

## 9. Ficou pendente

- **As regras do revisor** moram fora do git: o texto pronto está no anexo abaixo; o Cowork troca depois da publicação.
- **Outra mesa com a bateria antiga** (sem a trava) continua furando a fila até juntar a main (armadilha 5, aceita).
- O `CLAUDE.md` está a 3 bytes do teto de 10 KB: a próxima regra nova precisa enxugar outra.
- A bateria solta pelo "começar" nasce pelo WMI do Windows (escondida); se ele falhar, cai no jeito comum (processo separado), que pode morrer junto com a sessão — o condutor avisaria pelo "esperar" como **interrompida**.

### Aguardando decisão do dono

As três provisórias acima.

### Próximo passo sugerido

Depois de publicada, trocar as regras do revisor pelo anexo; numa conversa à parte, acelerar a bateria pelos 10 blocos mais demorados.

## Anexo — texto pronto para as regras do revisor

> **A bateria do banco na revisão (SESSAO-102).** Rode sempre pelo condutor: `npm run test:banco:comecar` e depois `npm run test:banco:esperar` (repita o esperar até ele dizer verde ou reprovou; nunca rode duas). Se a frente **mexe em `supabase/`** (atualizações do banco, funções, testes do banco) **ou nas permissões**, rode a sua com `--de-novo` (`npm run test:banco:comecar -- --de-novo`): a revisão é a conferência independente. Se **não mexe**, aceite o carimbo ("verde às HH:MM, na mesa X, com os mesmos arquivos"). Velocidade reprovada já foi medida 3 vezes com a vez garantida: é lentidão de verdade — reprove por ela, não rode a bateria inteira de novo.
>
> **No publicador:** aceite sempre o carimbo que valer (o mesmo conteúdo, até 12 horas, no mesmo dia); sem carimbo, rode pelo condutor, sem `--de-novo`.
