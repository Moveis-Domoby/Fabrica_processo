---
titulo: "FACTORY — atualizar pelo Drive e puxar de novo (a receita da fila)"
tipo: nota
area: produtos
criado: 2026-12-23
atualizado: 2026-12-23
tags: [plataforma, factory, produtos, area/produtos, receita]
---

# 🔄 FACTORY — atualizar pelo Drive e puxar de novo

> O que a fila faz quando o dono disser **"atualiza o FACTORY"**. Nasceu na [[SESSAO-95 - Factory - Atualizar pelo Drive]] ([[D-770 - O FACTORY do PC se atualiza pela pasta do Google Drive|D-770]]). O puxador é da SESSAO-93 (pedido em `_escritorio/handoffs/sessao-93-produtos-puxar-do-factory-prompt-claude-code.md`).

## A ordem certa (nunca pule nem inverta)

1. **Atualizar pelo Drive** — traz para `C:\FACTORY-dev` o que o Parizot publicou (código e biblioteca).
2. **Puxar** — o puxador da SESSAO-93 lê os móveis DOMOBY do FACTORY já atualizado e monta os pacotes.
3. **Conferir** — os pacotes passam pelo validador e o resumo diz o que mudou.
4. **Carga pelo publicador** — só ele grava no banco, na janela das 22h às 5h, com o OK do dono.

## 1 · Atualizar pelo Drive

No repositório do sistema (sem `cd`: caminho absoluto):

```
node "<repo>/scripts/factory/atualizar-do-drive/atualizar.mjs" --seco      # mostra o que mudaria, não grava nada
node "<repo>/scripts/factory/atualizar-do-drive/atualizar.mjs"             # atualiza
node "<repo>/scripts/factory/atualizar-do-drive/atualizar.mjs" --conferir  # prova: tudo bate com o publicado
```

- **Padrões:** Drive em `G:\Meu Drive\FACTORY` (`--drive` ou `FACTORY_DRIVE`), FACTORY em `C:\FACTORY-dev` (`--factory` ou `FACTORY_PC`).
- **Sem novidade** (mesma versão do código e mesmo pacote): termina em menos de 1 s e **não grava nada**.
- **O resumo** (o que mudou, com os móveis DOMOBY novos, mudados e retirados pelo nome) sai na tela e em `_escritorio/handoffs/sessao-95-saida/resumo.json` (a pasta principal do repositório; troque com `--resumo`).
- **Antes de trocar**, espera terminar a cópia do puxador (`%TEMP%\domoby-puxar-…`, até 10 min; `--sem-esperar` desliga).
- **Saída 1 = parou sem trocar nada**, com o motivo: pasta que falta, menos de 4 GB livres, pacote cortado (o Drive ainda baixando), assinatura errada, caminho estranho no índice. Basta rodar de novo depois.
- **Voltar:** `atualizar.mjs --voltar "C:\FACTORY-dev\_antes-da-atualizacao-<data>"` (o `LEIA.txt` de cada cópia diz o mesmo e o jeito à mão). As cópias se guardam; das mais velhas que as 3 últimas a saída só avisa ([[D-773 - Guardar as 3 ultimas copias de seguranca do FACTORY|D-773]] ⏳).

## ⛔ O que nunca se faz

- **Nada se grava, apaga ou renomeia em `G:\`** — é a pasta de verdade do Parizot e das máquinas da fábrica (o login do Drive tem escrita: um erro ali para a produção).
- Não se abrem `Projetos\`, `Producao\`, `CNC\` e `Seccionadora\` do Drive; não se roda nada de lá (`Instalar tudo.bat`, `Instalar FACTORY PCP.exe`, `instalar_tudo.ps1`).
- O roteiro não instala nada no SketchUp do dono e não muda o código do Parizot.

## O que se traz e o que não se traz

- **Código:** `Plugins\greencam\` = a lista de `Programa\versao.json` (cada arquivo de `Programa\arq\<assinatura>`, conferido pela assinatura). Sai só o arquivo que estava na versão anotada antes.
- **Biblioteca:** `Dados\GreenCAM\` = do `Instalar\FACTORY.rbz` (o `greencam/biblioteca/indice.json`), só `moveis`, `moveis_variacoes`, `ferragens`, `ferragens_variacoes`, `materiais`, `componentes`, `construcao`, `organico`, `usinagens`, `catalogo.json` e `metalon_precos.json`. Projetos, sobras, etiquetas, consumo, opções e `pcp` **nunca**. O que saiu do pacote sai daqui para a cópia ([[D-772 - A biblioteca do PC vira espelho da publicada|D-772]] ⏳); lixeira, cache e `copia-antes-…` ficam.
- **Quando:** só quando a fila roda ([[D-771 - O FACTORY se atualiza so quando a fila roda|D-771]] ⏳).

## Ligação com o puxador

Quando a SESSAO-93 entrar na main, o puxador ganha a opção de atualizar antes de ler (chamando `atualizar()` de `scripts/factory/atualizar-do-drive/lib.mjs`). Enquanto não entra, a fila roda os dois comandos, nesta ordem.

Diário: [[SESSAO-95]] · handoff: [[handoff_2026_12_23_sessao95_factory_atualizar_pelo_drive]] · mapa: [[MOC - Produtos]].
