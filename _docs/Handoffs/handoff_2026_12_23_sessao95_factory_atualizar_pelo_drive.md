---
titulo: Handoff — 2026-12-23 — SESSAO-95 (o FACTORY do PC se atualiza pelo Drive)
tipo: handoff
data: 2026-12-23
atualizado: 2026-12-23
tags: [handoff, sessao, sessao-95, factory, area/produtos]
---

# 📋 Handoff — 2026-12-23 — SESSAO-95: o FACTORY do PC se atualiza pelo Drive

Demanda: [[SESSAO-95 - Factory - Atualizar pelo Drive]] · diário (o detalhe técnico): [[SESSAO-95]] · uso: [[PLT - FACTORY - Atualizar pelo Drive e puxar de novo]] · mapa: [[MOC - Produtos]].

## 1. O que o dono pediu

> **23/12, 22:44:** "Ele falou que para atualizar o factory, tem que puxar do drive, da uma olhada la e atualiza o meu codigo do factory por aqui, pode pedir acesso as pastas que eu libero"
> **23/12, 22:55:** "Pronto, baixei e loguei no drive desktop"

## 2. O que foi feito

- **O atualizador:** um comando só traz para a cópia do FACTORY do PC o que o Parizot publicou na pasta do Google Drive — o programa e a biblioteca (móveis, ferragens, materiais, componentes, peças, usinagens e o cadastro de preços). Traz só o que mudou, confere cada arquivo, guarda antes uma cópia de segurança com um "leia-me" de como voltar, e diz o que mudou, com os móveis DOMOBY pelo nome. Tem o modo "só mostrar" (nada é gravado), a conferência ("tudo bate com o publicado") e a volta pela cópia. Sem novidade, termina em menos de um segundo sem gravar nada.
- **Rodado de verdade no PC (23/12, 23:05):** o programa já estava em dia; na biblioteca vieram 46 arquivos — **3 móveis DOMOBY mudados** (desenho e miniatura): **Closet 2CAB-1DIV-4PRAT, Closet 4GAV EMB-1CAB-1PRAT e Closet 4PRAT** (os três em Closets abertos); nenhum novo, nenhum retirado. O resto: 18 mesas de metalon, um passa-fio e o cadastro de preços. A segunda rodada disse "sem novidade". A pasta do Drive ficou idêntica.
- **A receita da fila** ("atualiza o FACTORY"): atualizar pelo Drive → puxar → conferir → carga pelo publicador — [[PLT - FACTORY - Atualizar pelo Drive e puxar de novo]].
- Técnico: `scripts/factory/atualizar-do-drive/` (o comando, a lógica, um leitor de zip próprio sem dependência nova e 19 testes) — detalhe em [[SESSAO-95]].

## 3. Como testar, passo a passo

Não há tela: é um comando da fila. Na pasta do repositório (caminhos absolutos):

1. `node scripts/factory/atualizar-do-drive/atualizar.mjs --seco` → deve dizer **"Sem novidade… Nada foi gravado."** (a atualização de 23/12 já rodou). Se o Parizot tiver publicado algo novo depois, mostra o que mudaria, sem gravar.
2. `node scripts/factory/atualizar-do-drive/atualizar.mjs --conferir` → **"CONFERE"**: 154 arquivos do programa e 2 393 da biblioteca batem com o publicado.
3. Abrir `C:\FACTORY-dev\_antes-da-atualizacao-2026-12-23-230551\LEIA.txt` → de qual versão para qual, o que está guardado (46 arquivos) e como voltar.
4. (Opcional) `npx vitest run scripts/factory` → 19 testes verdes, com pastas de mentira: versão nova, arquivo cortado, assinatura errada, caminho malicioso, falta de espaço, parada no meio e a volta.
5. As saídas da rodada de verdade: `_escritorio/handoffs/sessao-95-saida/` (o seco, as duas rodadas, a conferência, o resumo e a foto do Drive antes e depois).

## 4. Critérios de aceite

- ✅ O seco e a rodada de verdade aconteceram neste PC; o resumo diz o que mudou, com os 3 móveis DOMOBY pelo nome (`resumo.json`, `rodada-1.txt`).
- ✅ Depois da rodada, o código bate com a versão publicada (154 assinaturas) e a biblioteca com o índice do pacote (2 393 arquivos) — `--conferir`.
- ✅ A segunda rodada disse "sem novidade" em 0,17 s e não gravou nada.
- ✅ Nada mudou em `G:\Meu Drive\FACTORY`: 341 itens com tamanho e data, antes e depois, idênticos (sem abrir as quatro pastas proibidas).
- ✅ Testes com pastas de mentira: versão nova, arquivo cortado, assinatura errada, caminho malicioso no índice (5 formas) e na versão do código, falta de espaço, parada no meio (nada trocado; e no meio da troca, volta sozinho) e a volta pela cópia de segurança.
- ✅ A cópia de segurança existe e tem o `LEIA.txt`.
- ✅ `tsc`, lint, testes (1 947) e build verdes; JS inicial 208,7 KB (o site não mudou). Nenhuma dependência nova.
- ⏳ Ligar ao puxador: a SESSAO-93 ainda não está na main — fica escrito na nota de uso.

## 5. Decisões

- [[D-770 - O FACTORY do PC se atualiza pela pasta do Google Drive|D-770]] · **vigente** (o dono, 23/12, 22:44 e 22:55): o FACTORY do PC se atualiza pela pasta do Drive onde o Parizot publica.
- [[D-771 - O FACTORY se atualiza so quando a fila roda|D-771]] ⏳ · só quando a fila roda, nada por relógio. Desfazer: uma tarefa agendada chamando o mesmo comando.
- [[D-772 - A biblioteca do PC vira espelho da publicada|D-772]] ⏳ · o que saiu do pacote sai daqui (para a cópia, nunca apagado). Desfazer: a volta, ou a regra "só traz".
- [[D-773 - Guardar as 3 ultimas copias de seguranca do FACTORY|D-773]] ⏳ · as 3 últimas cópias; das mais velhas, só aviso.

## 6. O que está no ar e o que não está

- **Banco, funções, site:** nada. O site sai igual.
- **No PC do dono (autorizado pelas frases acima):** `C:\FACTORY-dev\Dados\GreenCAM` atualizada (46 arquivos), `C:\FACTORY-dev\atualizacao-do-drive.json` (a anotação) e a cópia `_antes-da-atualizacao-2026-12-23-230551\`. Nada no Drive, no `%APPDATA%` ou no SketchUp.
- ✅ ligado pela fila em 23/12/2026, 23:35 — roteiro e cofre juntados à main (banco e funções: nada a ligar).
- **Para o publicador:** só juntar o roteiro e o cofre à main, na janela das 22h às 5h, com a main mais nova e o portão de novo (a 93, se estiver esperando, vai primeiro). Conferência no ar, sem login: o site abre na tela de entrar, sem erro no console. Não há o que ligar no banco nem nas funções; o comando não grava dado de ninguém.

## 7. Desempenho

Nenhuma tela, porta ou tabela tocada; JS inicial igual (208,7 KB). O comando: "há novidade?" sem baixar nada (0,2 s); o seco compara 2 393 arquivos sem descompactar o pacote de 925 MB (4,5 s); a rodada completa levou 12,8 s.

## 8. O cofre

Verificador: o resumo está no reporte da fila (rodado depois de `--gerar`, zero erro). Notas tocadas: a demanda, a Ordem, D-770…D-773, a nota de uso, [[MOC - Produtos]], [[MOC - Sessoes e Handoffs]], E-490 e A-390 em [[Memoria - Git Shell e Windows 2]], o diário e este handoff.

## 9. Ficou pendente

- Ligar a atualização ao puxador quando a SESSAO-93 entrar na main (a opção "atualizar antes de ler").
- A cópia que o Cowork fez às 22:49 e a desta rodada são as 2 guardadas; da 4ª em diante, a saída avisa (nada se apaga).

### Aguardando decisão do dono

As três provisórias acima (só pela fila; espelho do publicado; 3 cópias).

### Próximo passo sugerido

Quando o Parizot publicar de novo: "atualiza o FACTORY" → a fila roda o atualizador e, em seguida, o puxador.
