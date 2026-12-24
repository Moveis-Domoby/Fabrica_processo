---
titulo: "SESSAO-95 — diário de execução (o FACTORY do PC se atualiza pelo Drive)"
tipo: execucao
data: 2026-12-23
atualizado: 2026-12-23
tags: [execucao, sessao-95, factory, area/produtos]
---

# 📓 SESSAO-95 — diário (23/12/2026, fila do Escritório)

Demanda: [[SESSAO-95 - Factory - Atualizar pelo Drive]] · handoff: [[handoff_2026_12_23_sessao95_factory_atualizar_pelo_drive]] · uso: [[PLT - FACTORY - Atualizar pelo Drive e puxar de novo]] · mapa: [[MOC - Produtos]].

## Entendimento e decisões técnicas

- Só roteiro e cofre: nenhum banco, nenhuma função, nenhuma tela; o site sai igual. Ramo `sessao-95-factory-atualizar-pelo-drive`, nascido de `origin/main` `db142cd` (conferido com `git fetch`: em dia).
- Número 95 livre. Numeração: a 91 usa D-736…D-742, E-475, A-375; a 93 roda sem commits (não se sabe quantas vai usar) → esta sessão pegou um bloco folgado: **D-770…D-773, E-490, A-390**.
- **Sem dependência nova:** o leitor de zip é próprio (`zip.mjs`, ~150 linhas: diretório central, zip64, guardado/comprimido, conferência do CRC na saída) — `zlib.crc32` e `createInflateRaw` do Node 26.
- **"Comparar por conteúdo" na biblioteca = tamanho + CRC32** do diretório central do zip contra o CRC do arquivo local, sem descompactar (A-390). No código, tamanho + SHA-1 da lista publicada (a mesma regra do `atualiza.rb` do Parizot).
- **"Há novidade?"** sem baixar nada: o `id` do `versao.json` e o tamanho + a data do `FACTORY.rbz`, contra `C:\FACTORY-dev\atualizacao-do-drive.json`. Sem novidade: 0,2 s, nada gravado (nem o resumo).
- **Caminho estranho em QUALQUER item do índice** (mesmo um que não se traz, como os projetos) recusa o pacote inteiro: índice mexido = pacote em que não se confia. Recusa `..`, `.`, vazio, começo com barra, `:` e o caractere nulo.
- **Código que sai:** só o que estava na versão anotada antes (como o `atualiza.rb`); na primeira rodada (sem anotação) nada sai do código. Arquivo de trabalho que o `montar.ps1` nunca publica (`.log .tmp .skb .bak`) também não sai da biblioteca, além de lixeira, cache e `copia-antes-…` (D-772).
- **Troca segura:** tudo vem primeiro para `C:\FACTORY-dev\.atualizando-do-drive\` conferido; a cópia de segurança copia os que vão ser trocados (e a anotação de antes, byte a byte) e grava `LEIA.txt` + `lista.json`; só então troca (arquivo `.novo-do-drive` + `rename`) e move os tirados para a cópia. Erro antes da troca: a espera some, nada mudou. Erro na troca: volta sozinho pela cópia. `--voltar <cópia>`: o que foi trocado/tirado volta; o que veio de novo vai para `<cópia>\_desfeito-<data>\` (nada se apaga); a anotação volta.
- **A 93:** a cópia do puxador em `%TEMP%\domoby-puxar-*` é esperada (pasta crescendo = copiando; até 10 min). Na hora da rodada não havia nenhuma. A 93 **não está na main** (o ramo dela está no commit da 90, com o trabalho ainda sem commit) → a ligação "o puxador atualiza antes de ler" ficou escrita na nota de uso e no reporte.

## Arquivos

- `scripts/factory/atualizar-do-drive/zip.mjs` — o leitor de zip.
- `scripts/factory/atualizar-do-drive/lib.mjs` — `planejar`, `atualizar`, `conferir`, `voltar`, `movelDomoby`, `caminhoSeguro`.
- `scripts/factory/atualizar-do-drive/atualizar.mjs` — o comando (`--seco`, `--conferir`, `--voltar`, `--drive`, `--factory`, `--resumo`, `--sem-esperar`).
- `scripts/factory/atualizar-do-drive/atualizar.test.mjs` — 19 testes com pastas de mentira (o zip de mentira montado no próprio teste).
- Cofre: a demanda, a Ordem, D-770…D-773, a nota de uso, o mapa de Produtos, E-490 e A-390 em [[Memoria - Git Shell e Windows 2]], este diário e o handoff.

## A rodada de verdade neste PC (23/12)

Antes, a foto da pasta do Drive (só nomes, tamanhos e datas, com `find -printf`, sem entrar em `Projetos`, `Producao`, `CNC` e `Seccionadora`): 341 itens.

1. `--seco` (4,5 s): código **sem novidade** (os 154 arquivos já batiam com a versão de 23/12, 20h09, id 20261223200955); biblioteca: pacote de 23/12 13:58, 925 541 705 bytes — **46 trocados, 0 novos, 0 tirados, 2 347 iguais**. Móveis DOMOBY: 3 mudados (desenho e miniatura): Closet 2CAB-1DIV-4PRAT, Closet 4GAV EMB-1CAB-1PRAT e Closet 4PRAT (os três em Closet › Closets abertos). O resto: o `manifest.json` dos Closets abertos, 18 mesas METALON (desenho + miniatura) e o manifest delas, o Passa Fio 59 mm (componentes) e o `catalogo.json`.
2. A rodada (12,8 s): o mesmo resultado; cópia em `C:\FACTORY-dev\_antes-da-atualizacao-2026-12-23-230551\` (46 arquivos + `LEIA.txt` + `lista.json`). Um aviso do Node (MaxListenersExceeded: o FileHandle do zip juntava ouvintes) → consertado com um fluxo por entrada pelo caminho, sem efeito no resultado.
3. A segunda rodada: **"Sem novidade… Nada foi gravado." em 0,17 s.**
4. `--conferir`: **CONFERE** — 154 arquivos do código com as assinaturas da versão publicada; 2 393 arquivos da biblioteca com o índice do pacote; nada sobrando.
5. Depois, a mesma foto do Drive: 341 itens, **idêntica** (o `diff` vazio). As saídas estão em `_escritorio/handoffs/sessao-95-saida/` (`seco.txt`, `rodada-1.txt`, `rodada-2.txt`, `conferencia.txt`, `resumo.json`, `drive-antes.tsv`, `drive-depois.tsv`).

O que ficou gravado em `C:\FACTORY-dev`: os 46 arquivos novos da biblioteca, `atualizacao-do-drive.json` e a pasta da cópia de segurança. Nada em `G:\`, no `%APPDATA%` ou no SketchUp.

## Testes

- `npx vitest run scripts/factory`: 19 verdes — versão nova (troca só o que mudou, tira o que saiu, não traz projetos/sobras/pcp/etiquetas, não tira lixeira/cache/copia-antes, nomes DOMOBY, cópia com LEIA, confere, o Drive de mentira igual), segunda rodada sem gravar nada, seco sem gravar, pacote cortado, assinatura errada, 5 caminhos maliciosos no índice + 1 na versão do código, falta de espaço, parada enquanto traz, parada no meio da troca (volta sozinho), a volta pela cópia (pasta igual à de antes, byte a byte), cópias velhas (avisa, não apaga), pasta que não existe.
- Primeira versão do teste da volta falhou: a anotação voltava reescrita (mesmo conteúdo, outro formato) → a cópia passou a guardar a anotação byte a byte.
- `npm run lint`, `tsc -b`: verdes. `npm test` inteiro: 1 947 verdes (uma falha na 1ª vez era do `cd` da E-490: um teste lê arquivo pelo caminho relativo; rodado da mesa, verde). `npm run build`: verde, JS inicial **208,7 KB** (igual à main; o site não mudou).

## Erros e como foram resolvidos

- E-490 (`cd` em comandos de leitura; `mk()` com crases no Bash) — registrado em [[Memoria - Git Shell e Windows 2#E-490|E-490]].
- O aviso de ouvintes do FileHandle — A-390.
