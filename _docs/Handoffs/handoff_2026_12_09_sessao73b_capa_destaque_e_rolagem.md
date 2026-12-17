---
titulo: Handoff — 2026-12-09 — SESSAO-73b · Destaque no mouse e a faixa da capa que rola
tipo: handoff
data: 2026-12-09
atualizado: 2026-12-09
tags: [handoff, sessao, sessao-73b, kanban, anexos, area/kanban-producao]
---

# 📋 Handoff — 09/12/2026 — SESSAO-73b · A capa reage ao mouse e a faixa rola junto

Demanda: [[SESSAO-73b - Capa com Destaque no Mouse e Faixa que Rola]] · diário (o detalhe técnico e as medições): [[SESSAO-73b]]. Branch `sessao-73b-capa-destaque-e-rolagem`, da main `01a4d47`. **Só site** — nada no banco, nenhuma função do servidor. Nada publicado por esta sessão.

## 1. O que o dono pediu

> "Quando colocar o cursor do mouse em cima da imagem deve dar algum destaque. Quando abre o card, a imagem está ficando fixa, altere isso." (09/12, 04:03)

## 2. O que foi feito

- **Destaque no mouse** em toda imagem que abre o arquivo: a capa do card no quadro (computador e tablet), a faixa da capa na janela, as miniaturas dos anexos e as opções de "trocar a capa". A imagem escurece de leve, cresce um pouquinho dentro do espaço dela e aparece no canto um botão redondo com o ícone de ampliar; o cursor vira a mãozinha.
- **Teclado:** chegando pelo Tab, o mesmo destaque e o anel de foco; Enter abre.
- **Toque:** o destaque só existe para quem tem mouse — no tablet nada fica "aceso" depois do toque. Segurar a capa continua arrastando o card, e o card que está voando no arrasto não acende.
- **Movimento reduzido** (ajuste do sistema): só escurece e mostra o ícone, sem crescer.
- **A faixa da capa rola junto** na janela do card, no computador: ela é agora o começo da coluna da esquerda e vai embora quando se rola, como no Trello; nada fica escondido embaixo dela. A Atividade (a conversa) sobe até o topo da janela, com mais altura, e continua rolando separada, com a caixa de escrever no lugar. No celular e no tablet tudo rola junto, como antes. A janela abre sempre com a capa inteira no topo.

![[sessao73b-01-quadro-sem-mouse-1280.png]]
![[sessao73b-02-quadro-mouse-na-capa-1280.png]]
![[sessao73b-04-janela-no-topo-1280.png]]
![[sessao73b-05-janela-rolada-1280.png]]
![[sessao73b-06-janela-mouse-na-miniatura-1280.png]]
![[sessao73b-07-trocar-a-capa-mouse-na-opcao.png]]
![[sessao73b-10-janela-rolada-768.png]]
![[sessao73b-11-janela-no-topo-375.png]]
![[sessao73b-12-janela-rolada-375.png]]
![[sessao73b-14-galpao-768-mouse-na-capa.png]]
![[sessao73b-15-galpao-arrastando-pela-capa.png]]

## 3. Como testar, passo a passo (depois de publicado)

1. No computador, abra o quadro de SECC. No card do pedido 14094 (tem capa), passe o mouse na imagem: ela escurece, cresce um pouco e aparece o ícone de ampliar no canto. Tire o mouse: volta ao normal.
2. Segure a imagem e arraste o card para outra coluna (ou só um pouco e devolva): o card se arrasta como antes.
3. Clique na imagem: o arquivo abre em tela cheia. Feche.
4. Clique no card para abrir a janela. A imagem aparece inteira no topo da coluna da esquerda; a Atividade ocupa a direita desde o topo.
5. Role a coluna da esquerda: a imagem sobe e some; "Definir quem pega no próximo setor" e o resto aparecem inteiros. A conversa da direita não se mexe.
6. Ainda na janela, passe o mouse nas miniaturas dos anexos: o mesmo destaque.
7. Só olhando: o botão "Capa" abre a lista das opções, e o mouse nelas dá o destaque (com o ícone da capa no canto). Feche sem escolher.
8. No celular, abra o mesmo card: tudo rola junto, a imagem vai embora rolando.

## 4. Critérios de aceite

- ✅ Mouse na capa do card: escurece, cresce, ícone, mãozinha; sair volta — medido na vitrine (crescimento 1,03, véu 25 %, ícone visível, cursor de mão).
- ✅ O mesmo na faixa, nas miniaturas e nas opções de "trocar a capa" (prints 06, 07, 08 e teste automático).
- ✅ Tab até a capa: destaque + anel de foco de 3 px; Enter abriu o visualizador.
- ✅ Toque: a regra do destaque está dentro de "só para quem tem mouse" (conferido no estilo montado); arrastar segurando a capa funciona e a cópia que voa não acende. ⚠️ **Não visto num tablet de verdade** — só o tamanho simulado.
- ✅ Movimento reduzido: sem crescimento, com o véu.
- ✅ 1280: rolar 320 px leva a faixa para fora; a caixa de escrever da conversa ficou no lugar.
- ✅ 768 e 375: tudo rola junto; abre no topo.
- ✅ Testes de tela (3 novos: destaque no card e na cópia do arrasto; a faixa dentro da área que rola; o destaque na faixa, nas miniaturas e em "trocar a capa"); tsc, lint, testes e build verdes.
- ✅ Prints acima (o print com o mouse no modo galpão também).

**Um desvio pequeno:** em "trocar a capa" o clique **escolhe** a capa, não abre o arquivo. O ícone do canto ali é o da capa (o mesmo do botão "Capa"), não o de ampliar — para não prometer o que o clique não faz. O resto do destaque é igual.

## 5. Decisões

Nenhuma decisão de produto nova. Técnicas no diário.

## 6. O que está no ar e o que não está

**✅ Site ligado pela fila em 09/12/2026 ~05:00** (banco e funções: nada a ligar). **A ordem de ligar (para o publicador):**
0. `conferir`: só os commits "SESSAO-73b" entram; qualquer commit das sessões 74, 77 (além do que já está na main) ou 78 → não suba.
1. ✅ (09/12, fila) **Banco:** nenhuma atualização. Se aparecer alguma → pare.
2. ✅ (09/12, fila) **Funções do servidor:** nenhuma.
3. ✅ ligado pela fila em 09/12/2026 ~05:00 — **Site:** subir. Antes: o site no ar abre o quadro de SECC com a capa do 14094 parada ao passar o mouse. Depois (só olhando, sem anexar, tirar ou trocar capa): o mouse na capa do 14094 dá o destaque; a janela desse card abre com a capa no topo da coluna da esquerda e a capa vai embora rolando.
4. **Dados:** nenhum dado gravado, mudado ou apagado — não precisa de autorização.

## 7. Desempenho

Nenhuma requisição nova (é só estilo e a ordem dos blocos). JS inicial 239,5 → 239,6 KB (teto 250). O crescimento é por `scale` (só composição, sem deslocar a tela). Nenhum relógio buscando dado.

## 8. O cofre

`verificar.mjs --gerar` e depois `verificar.mjs`: **✅ zero erro** (14 avisos, nenhum de nota desta sessão). Notas tocadas: esta, a demanda, o diário, a lição A-313 em [[Memoria - Front Telas e React 2]], [[000 - ORDEM DAS SESSOES]], [[MOC - Kanban e Producao]], [[MOC - Sessoes e Handoffs]].

## 9. Ficou pendente

- Conferir num tablet de verdade que nada fica aceso depois do toque.
- O botão voltar do celular ainda não fecha só o visualizador (pendência da 73, fora daqui).
