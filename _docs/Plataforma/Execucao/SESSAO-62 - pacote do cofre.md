---
titulo: "SESSAO-62 — pacote do cofre (para a junção colar)"
tipo: execucao
data: 2026-12-01
atualizado: 2026-12-01
tags: [execucao, sessao-62, chat, pacote-do-cofre, area/chat]
---

# 📦 SESSAO-62 — pacote do cofre

> Regra da noite (guia §1.5): sem número — a junção (SESSAO-66) numera e cola. Diário: [[SESSAO-62]].

## Decisões provisórias (Decisões de Produto)

- **D-? · Emojis com o desenho do aparelho** (P8): conjunto completo que o aparelho desenha; o que ele não desenha não aparece; bandeiras no Windows pela fonte pequena servida pelo site. Dados em português do próprio site, cache de 1 ano.
- **D-? · Recentes e tom de pele no aparelho**, por pessoa (nada no banco). Figurinhas recentes idem (24).
- **D-? · Atalho `:`** só depois de o aparelho ter baixado os emojis uma vez (nenhum download escondido).
- **D-? · Figurinha guardada uma vez pelo conteúdo** (P9) em **balde público com nome imprevisível** — risco aceito: quem tem o link vê. Alternativa (privado + link assinado) custaria uma ida a mais por página e baixaria a figurinha de novo a cada vez.
- **D-? · Limites:** 500 figurinhas por pessoa; 20 pacotes por pessoa; 10 pacotes da empresa; 120 por pacote; 300 figurinhas novas por pessoa por dia; parada ≤ 100 kB, animada ≤ 500 kB, até 512×512.
- **D-? · Pacote da empresa:** só o admin cria e mexe; todos veem; cada mudança vai para a trilha de atividade. Gestos pessoais (adicionar, favoritar, pacotes pessoais) fora da trilha (como a fundação decidiu para reações e favoritas — ↩️ toca D-40).
- **D-? · Remover das minhas** não apaga o arquivo; a **limpeza da madrugada** (rotina de calendário, ↩️ regra "trabalho nasce do fato") apaga o que ninguém tem, nenhum pacote leva e nenhuma mensagem cita, há mais de um dia.
- **D-? · GIF animado vira figurinha parada** (o 1º quadro) com aviso; WebP animado entra como veio.
- **D-? · Sem "remover fundo"** e sem texto escrito na figurinha (pesado / fora).

## Lições (Memória de Aprendizado)

- **E-? · Seletor de terceiros com estilo em linha** (frimousse põe `font-family` no botão): a pilha de fontes da casa não vale ali → bandeiras como letras no Windows. Conferir no navegador real; tirar o estilo em linha.
- **E-? · Função de atualizar o estado que muda algo de fora** (`splice` dentro do `setState(fn)`) quebra no modo estrito (a função roda 2×). Tirar o dado antes.
- **E-? · Medir o pacote em cópia com `node_modules` por junção** dá outro agrupamento (147 × 229 KB). Medir a base na própria pasta.
- **E-? · Bloco da bateria usando a conversa de outro bloco** quebra quando o outro tira gente dela: cada bloco cria a sua.
- **A-? · Dado escrito pelo banco no gatilho** (`dados` da figurinha completados pelo id): quem envia não consegue mentir e a tela não precisa de ida a mais.
- **A-? · Arquivo pelo conteúdo em balde público** = endereço calculado no navegador + cache eterno.
- **A-? · Zip no navegador sem biblioteca:** diretório central + `DecompressionStream('deflate-raw')`.

## Esquema do Banco (nota do chat — bloco novo no fim)

`plt_chat_figurinhas` (id, sha256 único, animada, tamanho, largura, altura, criada_por, criada_em) · `plt_chat_minhas_figurinhas` (usuario_id+figurinha_id, favorita, adicionada_em, usada_em; índice da lista) · `plt_chat_figurinha_pacotes` (id, nome ≤ 40, dono_id nulo = empresa) · `plt_chat_figurinha_pacote_itens` (pacote_id+figurinha_id, ordem) · índice parcial `plt_chat_mensagens_figurinha_idx`. Portas: `plt_fn_chat_figurinhas_abrir`, `_minhas`, `_do_pacote`, `plt_fn_chat_figurinha_importar`, `_acao`, `_pacote`; serviço: `plt_fn_chat_figurinhas_orfas_tirar`. Privado: `fn_chat_figurinha_completar` (gatilho), `fn_chat_validar_figurinha` (ligada), `fn_chat_figurinhas_orfas`, `fn_chat_figurinhas_limpeza_relogio` (cron `plt-chat-figurinhas-limpar`). Balde `plt-figurinhas` (público, WebP ≤ 500 kB). Tudo com RLS ligada e fora da API. Formato dos `dados` da figurinha: `{figurinha_id, sha256, animada[, pacote_id]}` (o contrato da fundação dizia `{sha256, animada, pacote_id}` — agora o id manda).

## Lei de Desempenho (andamento)

Abrir o chat: sem mudança. Abrir a conversa: sem ida a mais (figurinha pelo endereço público). Painel do emoji: 0 leitura do banco (o arquivo de dados é do site, 61 KB brotli, uma vez). Aba Figurinhas: 1 leitura; pacote: 1 no clique; "Ver mais": 1. Portas ×100 ≤ 10 ms (PGlite). JS inicial +0,2 KB.

## Modelo de Sistema

Painel do emoji (abas Emojis/Figurinhas) em cima do campo de escrever; no celular, da largura da tela. "+" das reações: o mesmo seletor no meio da tela. Emoji solto: classe `.emoji-nativo`. Bolha sem balão: `semBalao` no registro dos tipos.

## Mapa / Ordem das sessões

Linha da SESSAO-62 no mapa do Chat e na ordem das sessões: "Chat 2.0 · emojis e figurinhas — na branch, esperando a validação do dono".

## Rodada 2 (revisão r1)

- **E-? · Id sequencial + porta que só confere "existe"** abre o conteúdo de todos (pegar figurinha alheia pelo número, mesmo com o arquivo de nome imprevisível). Correção: uma regra única de "quem vê" (criou, tem, pacote da empresa/dela, mensagem numa conversa em que está, ou importou o mesmo conteúdo) em toda porta que pega o item para si e no envio.
- **A-? · Marca local de transação** (`set_config(..., true)`) para uma porta passar uma permissão a outra que ela chama, sem parâmetro exposto.
- **Banco:** + `plt_privado.fn_chat_figurinha_visivel(bigint, uuid)`.

## 🔢 Números dados pela junção (SESSAO-66)

Na ordem em que aparecem acima:

- [[D-437 - Emojis com o desenho do aparelho|D-437]] ← D-? · Emojis com o desenho do aparelho (P8): conjunto completo que o aparelho desenha; o que ele não desenha…
- [[D-438 - Recentes e tom de pele no aparelho|D-438]] ← D-? · Recentes e tom de pele no aparelho, por pessoa (nada no banco). Figurinhas recentes idem (24).…
- [[D-439 - Atalho|D-439]] ← D-? · Atalho `:` só depois de o aparelho ter baixado os emojis uma vez (nenhum download escondido).…
- [[D-440 - Figurinha guardada uma vez pelo conteudo|D-440]] ← D-? · Figurinha guardada uma vez pelo conteúdo (P9) em balde público com nome imprevisível — risco aceito: q…
- [[D-441 - Limites|D-441]] ← D-? · Limites: 500 figurinhas por pessoa; 20 pacotes por pessoa; 10 pacotes da empresa; 120 por pacote; 300 …
- [[D-442 - Pacote da empresa|D-442]] ← D-? · Pacote da empresa: só o admin cria e mexe; todos veem; cada mudança vai para a trilha de atividade. Ge…
- [[D-443 - Remover das minhas|D-443]] ← D-? · Remover das minhas não apaga o arquivo; a limpeza da madrugada (rotina de calendário, ↩️ regra "trabal…
- [[D-444 - GIF animado vira figurinha parada|D-444]] ← D-? · GIF animado vira figurinha parada (o 1º quadro) com aviso; WebP animado entra como veio.…
- [[D-445 - Sem remover fundo|D-445]] ← D-? · Sem "remover fundo" e sem texto escrito na figurinha (pesado / fora).…
- E-353 ← E-? · Seletor de terceiros com estilo em linha (frimousse põe `font-family` no botão): a pilha de fontes da …
- E-354 ← E-? · Função de atualizar o estado que muda algo de fora (`splice` dentro do `setState(fn)`) quebra no modo …
- E-355 ← E-? · Medir o pacote em cópia com `node_modules` por junção dá outro agrupamento (147 × 229 KB). Medir a bas…
- E-356 ← E-? · Bloco da bateria usando a conversa de outro bloco quebra quando o outro tira gente dela: cada bloco cr…
- A-278 ← A-? · Dado escrito pelo banco no gatilho (`dados` da figurinha completados pelo id): quem envia não consegue…
- A-279 ← A-? · Arquivo pelo conteúdo em balde público = endereço calculado no navegador + cache eterno.…
- A-280 ← A-? · Zip no navegador sem biblioteca: diretório central + `DecompressionStream('deflate-raw')`.…
- E-357 ← E-? · Id sequencial + porta que só confere "existe" abre o conteúdo de todos (pegar figurinha alheia pelo nú…
- A-281 ← A-? · Marca local de transação (`set_config(..., true)`) para uma porta passar uma permissão a outra que ela…
