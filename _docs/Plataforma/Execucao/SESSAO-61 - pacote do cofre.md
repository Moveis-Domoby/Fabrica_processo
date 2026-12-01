---
titulo: "SESSAO-61 — pacote do cofre (para a junção colar)"
tipo: execucao
data: 2026-12-01
atualizado: 2026-12-01
tags: [execucao, sessao-61, chat, pacote-do-cofre, area/chat]
---

# 📦 SESSAO-61 — pacote do cofre

> Regra da noite de 01/12 (guia comum §1.5): as frentes não escrevem nas notas compartilhadas. Tudo o que iria para elas está aqui, **sem número** (`D-?`, `E-?`, `A-?`) — a junção (SESSAO-66) numera e cola. Diário: [[SESSAO-61]] · handoff: [[handoff_2026_12_01_sessao61_chat2_arquivos_e_audio]].

## 1. Decisões de produto (todas ⏳ provisórias — o dono valida)

- **D-? · Arquivos do chat até 25 MB; programas bloqueados** (P6): `.exe .msi .bat .cmd .com .scr .ps1 .vbs .js .jar .apk .dll .lnk` — pela extensão, pelo tipo e pelo conteúdo (o navegador olha os primeiros bytes: "MZ" do Windows e ELF do Linux); o banco confere de novo extensão, tipo, tamanho e o arquivo no armário.
- **D-? · Uma mensagem por envio, até 10 arquivos, uma legenda.** Várias fotos viram mosaico (4 + "+N"). Documentos vão na mesma mensagem, embaixo do mosaico. (O WhatsApp manda uma mensagem por foto; aqui o mosaico pedido pelo guia pede a mensagem única.)
- **D-? · Foto comprimida no aparelho** (WebP até 1600 px ~80%; sem WebP → JPEG) + miniatura de 320 px + prévia borrada; GIF vai como está (animado) com miniatura do 1º quadro. "Enviar como arquivo (qualidade original)" manda a foto como **documento** (sem reduzir, sem mosaico). HEIC, TIFF, SVG e vídeo fora de MP4/WebM/MOV vão como documento — regra única na tela e no banco (`fn_chat_eh_midia`, revisão r1).
- **D-? · Áudio até 15 min, no mínimo 1 s** (P7); aviso aos 14 min; aos 15 a gravação para sozinha (dá para ouvir e enviar). Opus em WebM (Chrome/Edge/Android), MP4/AAC no Safari; mono, ~24 kbps.
- **D-? · Gestos do áudio como no WhatsApp**: segurar grava e soltar envia sem ouvir; deslizar ~110 px para a esquerda cancela; ~80 px para cima trava; toque simples (< 0,3 s) abre o modo travado; no computador, clique. "Ouvir" só aparece depois de pausar.
- **D-? · "Ouvido"**: uma linha por pessoa por áudio, só a 1ª vez, quem gravou não conta. Meu áudio: microfone cinza → azul quando alguém ouviu. Áudio dos outros: verde enquanto eu não ouvi, azul depois. Nos dados da mensagem do áudio, aba "Ouviram". Ouvir não vai para a trilha de atividade (gesto pessoal, igual a "ler" — ver a provisória da fundação).
- **D-? · Encaminhar não copia o arquivo**: a conversa de destino ganha o direito de ler o mesmo arquivo (uma linha na tabela dos arquivos). Quem sai do grupo deixa de ler os arquivos dele.
- **D-? · Limpeza diária dos órfãos** (caso de calendário — ↩️ a Lei proíbe relógio que acorda para ver se há trabalho; este é o caso aceito pelo guia): 03:40 de Brasília, arquivo do chat que subiu e não virou mensagem há mais de 24 h é apagado; fica um registro com o total na trilha de atividade (sem nome de arquivo). Até 5.000 por dia.
- **D-? · Espaço dos arquivos** em Configurações (só admin): uso por armário, total contra 1 GB e banco contra 500 MB; alerta a partir de 80%. P19: mídia guardada para sempre (nada se apaga sozinho além dos órfãos).
- **D-? · O mini reprodutor** fica embaixo à esquerda (longe do balão do chat) e só aparece quando a bolha do áudio que toca sai da tela.
- **D-? · Apagar mensagem de arquivo/áudio**: continua como na fundação (só texto e menção apagam). Arquivo enviado fica (registro honesto). Se o dono quiser apagar anexo, é uma mudança na porta de apagar da fundação.

## 2. Memória de aprendizado (para a nota do tema)

- **E-? · Bancos de expressão regular do Postgres têm teto de repetição** (`{1,500}` passa de 255 → "invalid repetition count"). Correção: `+` e `left(…, 500)` depois. Pego na bateria.
- **E-? · `toque-seguro` põe `position: relative`** — botão com `absolute` + `toque-seguro` perde a posição (as setas do visualizador se empilharam). Correção: o `absolute` vai num invólucro.
- **E-? · `setPointerCapture` lança erro** com ponteiro que não está ativo (evento sintético, ponteiro já solto) e mata o gesto inteiro. Correção: `try/catch` em volta.
- **E-? · Pedaços preguiçosos diferentes chegam em tempos diferentes**: as bolhas de anexo e de áudio em pedaços separados faziam 2 idas ao armário para os links da mesma página. Correção: os dois corpos num pedaço só + janela de 16 ms no lote.
- **E-? · O reprodutor em sequência reaproveitava o "próximo" do 1º áudio** (repetia o 2º para sempre). Correção: o "próximo" recebe a faixa que acabou.
- **E-? · Limite de tempo no quadro de animação congela com a aba escondida** (o `requestAnimationFrame` para; o `MediaRecorder` não): o teto de 15 min do áudio passava. Correção: o teto mora no próprio gravador, num temporizador armado para o que falta (revisão r1). Regra: prazo que importa nunca depende de quadro de animação.
- **E-? · "É imagem" não é "o navegador mostra"**: `image/heic`, `image/svg+xml`, `image/tiff`, `video/x-matroska` passaram pela checagem de "mídia" e viraram mosaico vazio. Correção: uma regra só (`ehMidia` na tela = `fn_chat_eh_midia` no banco), e tudo o que não é mostrável vai como documento (revisão r1).
- **E-? (reincidência) · `$` numa substituição de texto vira `---
titulo: "SESSAO-61 — pacote do cofre (para a junção colar)"
tipo: execucao
data: 2026-12-01
atualizado: 2026-12-01
tags: [execucao, sessao-61, chat, pacote-do-cofre, area/chat]
---

# 📦 SESSAO-61 — pacote do cofre

> Regra da noite de 01/12 (guia comum §1.5): as frentes não escrevem nas notas compartilhadas. Tudo o que iria para elas está aqui, **sem número** (`D-?`, `E-?`, `A-?`) — a junção (SESSAO-66) numera e cola. Diário: [[SESSAO-61]] · handoff: [[handoff_2026_12_01_sessao61_chat2_arquivos_e_audio]].

## 1. Decisões de produto (todas ⏳ provisórias — o dono valida)

- **D-? · Arquivos do chat até 25 MB; programas bloqueados** (P6): `.exe .msi .bat .cmd .com .scr .ps1 .vbs .js .jar .apk .dll .lnk` — pela extensão, pelo tipo e pelo conteúdo (o navegador olha os primeiros bytes: "MZ" do Windows e ELF do Linux); o banco confere de novo extensão, tipo, tamanho e o arquivo no armário.
- **D-? · Uma mensagem por envio, até 10 arquivos, uma legenda.** Várias fotos viram mosaico (4 + "+N"). Documentos vão na mesma mensagem, embaixo do mosaico. (O WhatsApp manda uma mensagem por foto; aqui o mosaico pedido pelo guia pede a mensagem única.)
- **D-? · Foto comprimida no aparelho** (WebP até 1600 px ~80%; sem WebP → JPEG) + miniatura de 320 px + prévia borrada; GIF vai como está (animado) com miniatura do 1º quadro. "Enviar como arquivo (qualidade original)" manda a foto como **documento** (sem reduzir, sem mosaico). HEIC, TIFF e SVG vão como documento (o navegador não mostra com segurança).
- **D-? · Áudio até 15 min, no mínimo 1 s** (P7); aviso aos 14 min; aos 15 a gravação para sozinha (dá para ouvir e enviar). Opus em WebM (Chrome/Edge/Android), MP4/AAC no Safari; mono, ~24 kbps.
- **D-? · Gestos do áudio como no WhatsApp**: segurar grava e soltar envia sem ouvir; deslizar ~110 px para a esquerda cancela; ~80 px para cima trava; toque simples (< 0,3 s) abre o modo travado; no computador, clique. "Ouvir" só aparece depois de pausar.
- **D-? · "Ouvido"**: uma linha por pessoa por áudio, só a 1ª vez, quem gravou não conta. Meu áudio: microfone cinza → azul quando alguém ouviu. Áudio dos outros: verde enquanto eu não ouvi, azul depois. Nos dados da mensagem do áudio, aba "Ouviram". Ouvir não vai para a trilha de atividade (gesto pessoal, igual a "ler" — ver a provisória da fundação).
- **D-? · Encaminhar não copia o arquivo**: a conversa de destino ganha o direito de ler o mesmo arquivo (uma linha na tabela dos arquivos). Quem sai do grupo deixa de ler os arquivos dele.
- **D-? · Limpeza diária dos órfãos** (caso de calendário — ↩️ a Lei proíbe relógio que acorda para ver se há trabalho; este é o caso aceito pelo guia): 03:40 de Brasília, arquivo do chat que subiu e não virou mensagem há mais de 24 h é apagado; fica um registro com o total na trilha de atividade (sem nome de arquivo). Até 5.000 por dia.
- **D-? · Espaço dos arquivos** em Configurações (só admin): uso por armário, total contra 1 GB e banco contra 500 MB; alerta a partir de 80%. P19: mídia guardada para sempre (nada se apaga sozinho além dos órfãos).
- **D-? · O mini reprodutor** fica embaixo à esquerda (longe do balão do chat) e só aparece quando a bolha do áudio que toca sai da tela.
- **D-? · Apagar mensagem de arquivo/áudio**: continua como na fundação (só texto e menção apagam). Arquivo enviado fica (registro honesto). Se o dono quiser apagar anexo, é uma mudança na porta de apagar da fundação.

## 2. Memória de aprendizado (para a nota do tema)

- **E-? · Bancos de expressão regular do Postgres têm teto de repetição** (`{1,500}` passa de 255 → "invalid repetition count"). Correção: `+` e `left(…, 500)` depois. Pego na bateria.
- **E-? · `toque-seguro` põe `position: relative`** — botão com `absolute` + `toque-seguro` perde a posição (as setas do visualizador se empilharam). Correção: o `absolute` vai num invólucro.
- **E-? · `setPointerCapture` lança erro** com ponteiro que não está ativo (evento sintético, ponteiro já solto) e mata o gesto inteiro. Correção: `try/catch` em volta.
- **E-? · Pedaços preguiçosos diferentes chegam em tempos diferentes**: as bolhas de anexo e de áudio em pedaços separados faziam 2 idas ao armário para os links da mesma página. Correção: os dois corpos num pedaço só + janela de 16 ms no lote.
- **E-? · O reprodutor em sequência reaproveitava o "próximo" do 1º áudio** (repetia o 2º para sempre). Correção: o "próximo" recebe a faixa que acabou.
** — de novo, agora no `node` com `.replace`. Pego pela bateria. Correção: `split/join` ou conferir os `$` depois de editar SQL por script.
- **A-? · Lote de links por "dataloader"**: cada bolha pede o seu caminho; o armazém junta tudo o que foi pedido no mesmo instante e sai numa ida — a página não precisa saber quem tem mídia.
- **A-? · Microfone de mentira para a vitrine**: `AudioContext` → `createMediaStreamDestination()` dá um fluxo de verdade para o `MediaRecorder` de verdade; dá para testar gravar/pausar/ouvir/enviar no navegador da mesa sem microfone.
- **A-? · O armário confere no gatilho da mensagem, não no validador**: o validador por tipo da fundação é puro (só a forma dos dados); a conferência do arquivo no armário (existe, é da pessoa, tamanho e tipo) é um gatilho próprio, depois de gravar — erro desfaz a mensagem.

## 3. Esquema do banco (bloco novo para [[Banco - Chat Tarefas Automacoes e Configuracoes]])

**SESSAO-61 (20261201110000 — Chat 2.0, arquivos e áudio):**
- `plt_chat_arquivos (caminho, conversa_id → conversas, mensagem_id → mensagens, classe midia|documento|audio|miniatura, ordem 0–9)`, chave `(caminho, conversa_id)`; índices `(conversa_id, classe, mensagem_id desc, ordem)` e `(mensagem_id)`. RLS ligada, sem leitura pela API. Escrita só pelo gatilho `plt_chat_mensagens_arquivos` (depois de inserir anexo/áudio).
- `plt_chat_ouvidos (mensagem_id, usuario_id, ouvido_em)`, chave `(mensagem_id, usuario_id)`, índice `(usuario_id)`. RLS ligada, sem leitura pela API.
- Índice parcial `plt_chat_mensagens_links_idx (conversa_id, id desc) where texto ~* 'https?://' and apagada_em is null`.
- `plt_privado.fn_chat_eh_midia(mime)` (revisão r1): o que vai para o mosaico/aba Mídia; o resto é documento.
- Validadores `plt_privado.fn_chat_validar_anexo` / `_audio` (substituem os que recusavam); ajudantes `fn_chat_arquivo_bloqueado`, `fn_chat_caminho_valido`; gatilho `fn_chat_arquivos_conferir`.
- Armário `plt-chat` (privado, 25 MB) com 3 regras: enviar (`fn_chat_pode_enviar_arquivo`), ler (`fn_chat_pode_ler_arquivo`), apagar só o não usado (`fn_chat_pode_apagar_arquivo`).
- Portas: `plt_fn_chat_marcar_ouvido`, `plt_fn_chat_ouvintes`, `plt_fn_chat_midia`, `plt_fn_chat_espaco` (admin), `plt_fn_chat_orfaos` + `plt_fn_chat_orfaos_registrar` (só chave de serviço). `plt_fn_chat_mensagens_v2` recriada da vigente (+ `ouvido`).
- Agendamento `plt-chat-orfaos` (`40 6 * * *`) → função do servidor `chat-limpar-orfaos`.

## 4. Lei de Desempenho — andamento e dívidas

- Abrir conversa com 30 mídias: 1 leitura de dados + 1 ida ao armário (contado em teste e na vitrine). Nenhum relógio buscando dado; o "ouvido" chega pelo websocket da conversa já aberto.
- **Dívida (aceita):** a limpeza dos órfãos lê o armário inteiro uma vez por dia (anti-junção, ~41 ms com 12.600 objetos no banco local). Se o armário passar de ~200 mil objetos, olhar só os últimos 30 dias.
- **Dívida (pequena):** a miniatura é de 320 px para uma bolha de ~272 px — em tela de alta densidade fica um pouco suave (o original abre no toque).

## 5. Modelo de sistema (Design)

Componentes novos (não havia equivalente): bolha de áudio com onda, mosaico de fotos, visualizador em tela cheia, tela de envio de arquivos, painel de gravação sobre o compositor, mini reprodutor. Todos com tokens, alvos ≥ 44 px, rótulos em português e foco visível.

## 6. Ordem das sessões / mapa

SESSAO-61 entregue na branch `sessao-61-chat-anexos-e-audio` (não publicada). Linha para [[MOC - Sessoes e Handoffs]] e para o mapa do chat.

## 🔢 Números dados pela junção (SESSAO-66)

Na ordem em que aparecem acima:

- [[D-426 - Arquivos do chat ate 25 MB programas bloqueados|D-426]] ← D-? · Arquivos do chat até 25 MB; programas bloqueados (P6): `.exe .msi .bat .cmd .com .scr .ps1 .vbs .js .j…
- [[D-427 - Uma mensagem por envio, ate 10 arquivos, uma legenda|D-427]] ← D-? · Uma mensagem por envio, até 10 arquivos, uma legenda. Várias fotos viram mosaico (4 + "+N"). Documento…
- [[D-428 - Foto comprimida no aparelho|D-428]] ← D-? · Foto comprimida no aparelho (WebP até 1600 px ~80%; sem WebP → JPEG) + miniatura de 320 px + prévia bo…
- [[D-429 - Audio ate 15 min, no minimo 1 s|D-429]] ← D-? · Áudio até 15 min, no mínimo 1 s (P7); aviso aos 14 min; aos 15 a gravação para sozinha (dá para ouvir …
- [[D-430 - Gestos do audio como no WhatsApp|D-430]] ← D-? · Gestos do áudio como no WhatsApp: segurar grava e soltar envia sem ouvir; deslizar ~110 px para a esqu…
- [[D-431 - Ouvido|D-431]] ← D-? · "Ouvido": uma linha por pessoa por áudio, só a 1ª vez, quem gravou não conta. Meu áudio: microfone cin…
- [[D-432 - Encaminhar nao copia o arquivo|D-432]] ← D-? · Encaminhar não copia o arquivo: a conversa de destino ganha o direito de ler o mesmo arquivo (uma linh…
- [[D-433 - Limpeza diaria dos orfaos|D-433]] ← D-? · Limpeza diária dos órfãos (caso de calendário — ↩️ a Lei proíbe relógio que acorda para ver se há trab…
- [[D-434 - Espaco dos arquivos|D-434]] ← D-? · Espaço dos arquivos em Configurações (só admin): uso por armário, total contra 1 GB e banco contra 500…
- [[D-435 - O mini reprodutor|D-435]] ← D-? · O mini reprodutor fica embaixo à esquerda (longe do balão do chat) e só aparece quando a bolha do áudi…
- [[D-436 - Apagar mensagem de arquivoaudio|D-436]] ← D-? · Apagar mensagem de arquivo/áudio: continua como na fundação (só texto e menção apagam). Arquivo enviad…
- E-345 ← E-? · Bancos de expressão regular do Postgres têm teto de repetição (`{1,500}` passa de 255 → "invalid repet…
- E-346 ← E-? · `toque-seguro` põe `position: relative` — botão com `absolute` + `toque-seguro` perde a posição (as se…
- E-347 ← E-? · `setPointerCapture` lança erro com ponteiro que não está ativo (evento sintético, ponteiro já solto) e…
- E-348 ← E-? · Pedaços preguiçosos diferentes chegam em tempos diferentes: as bolhas de anexo e de áudio em pedaços s…
- E-349 ← E-? · O reprodutor em sequência reaproveitava o "próximo" do 1º áudio (repetia o 2º para sempre). Correção: …
- E-350 ← E-? · Limite de tempo no quadro de animação congela com a aba escondida (o `requestAnimationFrame` para; o `…
- E-351 ← E-? · "É imagem" não é "o navegador mostra": `image/heic`, `image/svg+xml`, `image/tiff`, `video/x-matroska`…
- E-352 ← E-? (reincidência) · `$` numa substituição de texto vira `---…
- A-275 ← A-? · Lote de links por "dataloader": cada bolha pede o seu caminho; o armazém junta tudo o que foi pedido n…
- A-276 ← A-? · Microfone de mentira para a vitrine: `AudioContext` → `createMediaStreamDestination()` dá um fluxo de …
- A-277 ← A-? · O armário confere no gatilho da mensagem, não no validador: o validador por tipo da fundação é puro (s…
