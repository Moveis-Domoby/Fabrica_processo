---
titulo: "SESSAO-69 — Chat 2.0 · Correções do primeiro teste do dono"
tipo: demanda
status: entregue no ramo
data: 2026-12-03
atualizado: 2026-12-03
tags: [plataforma, demanda, chat, area/chat]
---

# 🎯 SESSAO-69 — Chat 2.0 · Correções do primeiro teste do dono

> Gravada pela fila do Escritório em 03/12/2026. Nasce da main (o Chat 2.0 no ar desde 03/12 02:31). Branch: `sessao-69-chat-correcoes-do-teste`. Atualização do banco: `20261203100000` (só o `grant` que o orquestrador já aplicou à mão às ~03:01). O número 69 estava livre na main e nas outras mesas. Em paralelo: [[SESSAO-70 - Chat 2.0 - Contato e Evento no Clipe|SESSAO-70]] (contato e evento no clipe — não tocar no menu do clipe nem nos validadores de tipo).

## O pedido (o dono, 03/12 02:56, depois de abrir o chat no ar no Opera GX, tela de 1920 px)

- "A tela do chat está com um rodapé grande e desnecessário."
- "O áudio no primeiro segundo é cortado a voz, mesmo mostrando o símbolo de que já está gravando."
- "Coloque um plano de fundo na tela do chat, ele está muito seco."
- "Imagens não estão sendo enviadas" · "Não consigo fazer o download de arquivos" · "Eu adicionei uma foto de perfil no grupo, porém ela não apareceu nem recarregando a página" — a causa (provada pelo orquestrador): a permissão de uma função da regra de leitura das figurinhas tirada na publicação ([[Memoria - Acesso Seguranca e Credenciais#E-391|E-391]]); já corrigida no banco às ~03:01.
- "Cadê o botão de ligação?" — escondido de propósito ([[D-503 - O que depende de conta externa fica escondido ate ligar|D-503]]); para o administrador, o telefone apagado que explica e leva à chave.
- "Remova esse markdown de navegador, vamos utilizar um próprio" — os controles nativos do navegador saem de todas as telas do chat.

## Critérios de aceite

- [ ] A atualização do banco com o `grant` (idempotente) + a varredura das funções de regra e a leitura do armário como quem está logado na bateria, provando que pegam.
- [ ] A imagem na proporção certa com a prévia borrada; "Não deu para abrir esta imagem" + "Tentar de novo" depois de 2 falhas; baixar com o nome original; a foto do grupo trocada aparece na lista, no cabeçalho e nos dados.
- [ ] A tela do chat na altura toda, sem faixa vazia e sem rolar a página (1920×1080, 1366×768, 1280×720, 768, 375).
- [ ] O áudio não perde o começo: "gravando" só com o som entrando; teste decodificado nos caminhos, 10× seguidas.
- [ ] O papel de parede próprio, leve, claro e escuro, contraste AA, sem pesar na rolagem.
- [ ] O telefone apagado só para administradores com Chamadas desligada; ligar a chave sem a conta recusa com mensagem humana.
- [ ] Interruptor, caixa de marcar e escolha única próprios em todas as telas do chat; lista dos controles nativos fora do chat.
- [ ] O portão de qualidade (itens 1–13) inteiro verde, com prova: [[SESSAO-69 - Portao de qualidade]].

## Leitura da sessão

- O pedido da fila: `_escritorio/handoffs/sessao-69-chat-correcoes-do-teste-prompt-claude-code.md` · guia comum §4 e §5 (`_escritorio/handoffs/chat2-guia-comum.md`)
- [[SESSAO-68 - Chat 2.0 - Decisoes do Dono e Portao de Qualidade]] · [[SESSAO-68 - Portao de qualidade]] · [[handoff_2026_12_02_sessao68_chat2_decisoes_do_dono]]
- [[Banco - Chat 2.0]] · [[MOC - Meu Painel Chat e Automacoes]] · [[Design - Chat 2.0]]
