---
titulo: "SESSAO-71 — Chat 2.0 · Excluir grupo e avisos que somem em 5 s"
tipo: demanda
status: entregue no ramo
data: 2026-12-03
atualizado: 2026-12-03
tags: [plataforma, demanda, chat, area/chat]
---

# 🎯 SESSAO-71 — Chat 2.0 · Excluir grupo e avisos que somem em 5 s

> Gravada pela fila do Escritório em 03/12/2026. Nasce da branch da [[SESSAO-69 - Chat 2.0 - Correcoes do Primeiro Teste do Dono|SESSAO-69]] (aprovada e publicada às 04:56). Branch: `sessao-71-chat-excluir-grupo-e-avisos`. Atualização do banco: `20261203120000`, **depois** da `20261203110000` da [[SESSAO-70 - Chat 2.0 - Contato e Evento no Clipe|SESSAO-70]] (que não está neste ramo). O número 71 estava livre na main e nas outras mesas.

## O pedido (o dono, 03/12/2026 04:22)

- "Opção de excluir grupo para quem criou. A exclusão remove todo mundo do mesmo também. O grupo continua existindo até que todos apaguem ele, porém quando excluído, ninguém mais consegue interagir e nem ter acesso a quem ainda tem ele vinculado. Grupo onde todos já excluíram da tela, ou seja, grupos vazios, devem ficar visíveis apenas para o super admin (eu mesmo), porém em um filtro à parte, como arquivados, por exemplo. Inclusive os grupos em que eu mesmo não participava, eles aparecem apenas quando entram nesse caso."
- "Esses avisos *(o verde 'Você saiu do grupo', no canto de baixo)* devem sumir rápido, em 5 segundos."

## Critérios de aceite

- [x] "Excluir grupo" em Dados do grupo, numa área de perigo, só para quem criou (nunca o canal obrigatório), com a confirmação do texto do pedido.
- [x] No banco: só quem criou (conferido lá); marca com quando e por quem; todos saem na mesma transação e cada um guarda o grupo na lista; chamada aberta encerra; aviso ao vivo de carga mínima; avisos com o sistema fechado param; trilha sem conteúdo.
- [x] Depois de excluído ninguém interage nem lê (banco e armazenamento), testado com papel simulado de ex-membro.
- [x] Na lista: apagado, "Grupo excluído"; ao abrir, só o aviso e "Apagar da minha lista" (também no menu da conversa).
- [x] Grupo vazio só para o super admin, numa pasta à parte, 7 por vez, só leitura, cada abertura na trilha; admin comum não vê.
- [x] Nenhuma linha existente alterada pela atualização.
- [x] Os avisos de canto da plataforma somem em 5 s, pausam com o mouse/foco, o X fecha, o leitor de tela continua.
- [x] O portão de qualidade inteiro verde: [[SESSAO-71 - Portao de qualidade]].

## Leitura da sessão

- O pedido da fila: `_escritorio/handoffs/sessao-71-chat-excluir-grupo-e-avisos-prompt-claude-code.md` · guia comum §4 e §5 · os pedidos da 69 (§0) e da 70
- [[SESSAO-69 - Portao de qualidade]] · [[SESSAO-68 - Portao de qualidade]] · [[handoff_2026_12_03_sessao69_chat_correcoes_do_teste]]
- [[Banco - Chat 2.0]] · [[MOC - Meu Painel Chat e Automacoes]]

## Decisões provisórias

[[D-518 - Grupo excluido quem estava ve so o aviso e o apagar|D-518]] (no topo: a leitura do "nem ter acesso") · [[D-519 - Excluir grupo so quem criou a marca e a lista de cada um|D-519]] · [[D-520 - Grupos excluidos a pasta do super admin so leitura|D-520]] · [[D-521 - Todo aviso de canto some em 5 segundos|D-521]]

Diário: [[SESSAO-71]] · Handoff: [[handoff_2026_12_03_sessao71_chat_excluir_grupo_e_avisos]]
