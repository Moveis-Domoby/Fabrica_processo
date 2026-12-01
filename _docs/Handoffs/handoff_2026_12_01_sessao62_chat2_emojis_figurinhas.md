---
titulo: Handoff — 2026-12-01 · SESSAO-62 Chat 2.0 · emojis e figurinhas
tipo: handoff
data: 2026-12-01
atualizado: 2026-12-01
tags: [handoff, sessao, sessao-62, chat, area/chat]
---

# 📋 Handoff — 01/12/2026 · SESSAO-62: Chat 2.0 · emojis e figurinhas

Demanda: [[SESSAO-62 - Chat 2.0 - Emojis e Figurinhas]] · diário: [[SESSAO-62]] · pacote do cofre: [[SESSAO-62 - pacote do cofre]] · fundação: [[handoff_2026_12_01_sessao60_chat2_fundacao]]. Fila do Escritório, branch `sessao-62-chat-emojis-e-figurinhas` (nasce da fundação). **Nada publicado.**

## 1. O que o dono pediu

01/12 02:11: *"Adicionar emojis, todos os do WhatsApp"* e *"Adicionar, favoritar e importar figurinhas"*.

## 2. O que foi feito

- **Emojis:** botão 😊 no campo de escrever abre o painel (só no clique). Todas as categorias, busca em português (com ou sem acento), tons de pele e recentes lembrados no aparelho; emoji que o aparelho não desenha some; **bandeiras no Windows** (fonte pequena, só lá). O emoji entra onde está o cursor. `:` + letras sugere (`:joi` → 👍). Mensagem só com 1 a 3 emojis aparece grande, sem balão. O "+" das reações abre o mesmo seletor.
- **Figurinhas:** aba Figurinhas no mesmo painel (Recentes, Favoritas, Minhas, cada pacote — os meus e os da empresa); tocar envia. A figurinha aparece sem balão (160/180 px); a animada toca, menos para quem pediu ao sistema "reduzir movimento". Tocar na recebida: Adicionar às minhas, Favoritar, Ver pacote (se veio do pacote da empresa).
- **Importar:** WebP, PNG, JPG, GIF (vários) e o pacote do WhatsApp (`.wastickers`/`.zip`), tudo transformado no navegador e mostrado antes de salvar, com o destino (só nas minhas, um pacote, um pacote novo; o admin, o da empresa). **Criar de uma foto:** recorte quadrado (arrastar e zoom).
- **Minhas figurinhas** (Chat → Minhas figurinhas): pacotes, renomear, apagar, reordenar, pôr e mover entre pacotes, favoritar, remover. O admin cuida do pacote da empresa.
- **Banco:** a figurinha é guardada **uma vez só** pelo conteúdo; a limpeza da madrugada apaga a que ninguém usa. Detalhe técnico: [[SESSAO-62]].

## 3. Como testar, passo a passo

Antes: aplicar a atualização do banco, publicar a função da limpeza e subir o site (§6). Sem banco: a vitrine (`npx vite --config vite.vitrine62.config.ts --port 5162`, abrir `/inicio/chat?c=2`).

1. Numa conversa, toque no 😊: abre Emojis | Figurinhas. Busque "coracao" (sem acento) e "bandeira" — no Windows as bandeiras aparecem.
2. Toque no ✋ e escolha um tom: os emojis de mão mudam e o tom fica lembrado.
3. Escreva "bom dia", ponha o cursor no meio e escolha um emoji: ele entra no cursor.
4. Escreva `:joi`: aparece 👍; setas trocam, Enter põe (não envia).
5. Envie só 👍: fica grande, sem balão.
6. ⋮ numa mensagem → "+" : o seletor; escolha um emoji: vira a reação.
7. 😊 → Figurinhas → ícone de importar → escolha imagens e um `.wastickers`: prévia, aviso no GIF animado, recusa do arquivo que não é imagem; "Salvar" → o pacote novo aparece.
8. Toque numa figurinha da aba: ela é enviada. Na conversa, toque numa recebida: Adicionar às minhas / Favoritar / Ver pacote.
9. Engrenagem da aba → Minhas figurinhas: setas reordenam, "Mover para…" troca de pacote, lixeira remove.

| | |
|---|---|
| ![[imagens/sessao62-01-conversa-figurinhas-e-emoji-grande-1280.png]] | ![[imagens/sessao62-02-seletor-de-emoji-1280.png]] |
| ![[imagens/sessao62-03-busca-bandeiras-no-windows-1280.png]] | ![[imagens/sessao62-05-atalho-dois-pontos-1280.png]] |
| ![[imagens/sessao62-06-aba-figurinhas-1280.png]] | ![[imagens/sessao62-08-tocar-na-figurinha-recebida-1280.png]] |
| ![[imagens/sessao62-10-mais-reacoes-1280.png]] | ![[imagens/sessao62-11-importar-previa-1280.png]] |
| ![[imagens/sessao62-14-criar-de-foto-recorte-1280.png]] | ![[imagens/sessao62-16-pacote-gerenciar-reordenar-1280.png]] |
| ![[imagens/sessao62-21-seletor-375.png]] | ![[imagens/sessao62-23-minhas-figurinhas-375.png]] |

### Rodada 2 (revisão r1)

- **Privacidade:** ninguém pega pelo número uma figurinha que nunca viu (criou, já tem, pacote da empresa, mensagem numa conversa em que está, ou importou o mesmo arquivo). Provado no banco.
- O menu da figurinha mostra o estado (sem "Adicionar" quando já é minha; "Tirar das favoritas").
- Com a aba em erro, importar e criar de foto ficam desligados.
- Prints de todos os estados (vazio, erro, 120 figurinhas, pacote vazio) em 375/768/1280.

| | |
|---|---|
| ![[imagens/sessao62-r2-02-aba-erro-1280.png]] | ![[imagens/sessao62-r2-03-cento-e-vinte-figurinhas-1280.png]] |
| ![[imagens/sessao62-r2-11-menu-da-minha-figurinha-768.png]] | ![[imagens/sessao62-r2-16-importar-768.png]] |
| ![[imagens/sessao62-r2-20-aba-vazia-375.png]] | ![[imagens/sessao62-r2-23-pacote-vazio-375.png]] |

## 4. Critérios de aceite

- ✅ Seletor completo, busca em português, tons, recentes; baixa só no clique (rede da vitrine: os dados chegam depois do clique); bandeiras no Chrome do Windows da mesa (print 03).
- ✅ Emoji grande, atalho `:`, inserção no cursor, "+" das reações (testes de tela + vitrine).
- ✅ Figurinhas: enviar, adicionar, favoritar, pacotes, pacote da empresa (bateria), importar arquivos e `.wastickers`, criar de foto, gerenciar — prints em 375/768/1280 na vitrine.
- ✅ Mesmo arquivo = uma linha (bateria: 3 importações, 2 pessoas, maiúsculas no nome → 1 linha) e um arquivo (o nome é o resumo do conteúdo; o balde não aceita trocar).
- ✅ Pacote inicial 229,2 → 229,4 KB; pedaços e dados medidos (§7).
- ⏳ Rubrica do crítico: com a revisão da fila.

## 5. Decisões

Todas provisórias, no pacote do cofre: emojis com o desenho do aparelho; recentes/tom no aparelho; atalho só depois do 1º download; **balde público com nome imprevisível** (quem tem o link vê — desfazer = balde privado + link assinado); limites (500 por pessoa, 20 pacotes, 10 da empresa, 120 por pacote, 300 novas/dia, 100/500 kB); pacote da empresa só admin e na trilha; gestos pessoais fora da trilha; limpeza diária de madrugada; GIF animado vira parada.

## 6. O que está no ar e o que não está — a ordem de ligar (quando o dono mandar)

Nada no ar. **Depois da fundação** (as 3 dela antes), banco e site juntos:

1. **Antes (só leitura):** as 3 da fundação aplicadas; `select count(*) from plt_chat_mensagens where tipo = 'figurinha'` → 0; `select to_regclass('public.plt_chat_figurinhas')` → nulo.
2. **Banco:** `20261201120000_plt_chat2_figurinhas.sql` (`--so`). **Não grava, muda nem apaga dado existente:** tabelas novas vazias, funções, um gatilho só do tipo figurinha, um índice parcial nas mensagens (hoje sem nenhuma linha que entre nele — mas varre a tabela ao criar: fora do expediente, trava de 5 s), o balde (linha de configuração do armazenamento, criada pela própria atualização, como nas sugestões) e o agendamento da madrugada.
3. **Depois (só leitura):** `select count(*) from pg_proc where proname like 'plt_fn_chat_figurinha%'` → 6 (+1 de serviço); `select public from storage.buckets where id = 'plt-figurinhas'` → true; `select jobname from cron.job where jobname = 'plt-chat-figurinhas-limpar'` → 1 linha.
4. **Função do servidor** `chat-figurinhas-limpar` (sem segredo novo). Para a limpeza chamar a função falta **uma linha de configuração** em `plt_webhooks` (nome, endereço da função, evento `figurinhas_limpar`, segredo gerado) — **grava dado: só com o OK do dono**. Sem ela, a rotina só decide ("sem endereço") e nada se apaga.
5. **Site** no mesmo momento.

## 7. Desempenho

Abrir chat/conversa: sem ida a mais (figurinha por endereço público, calculado no navegador). Painel: 0 leitura do banco; os dados dos emojis 60,9 KB (brotli) uma vez, cache de 1 ano. Aba Figurinhas 1 leitura; pacote 1 no clique. Portas com volume ×100 (PGlite): 1,7–10 ms; planos por índice, sem varredura. JS inicial +0,2 KB; PainelEmoji 11,7 KB; figurinhas 2,5 + grade 7,8 (com a aba ou o "Ver pacote") + importar 5,9 + tela 4,5 KB; pedaço do chat 20,6 → 24,6 KB. Crescimento em 1 ano (30 pessoas, ~5 figurinhas novas/pessoa/mês, 2 mil envios/mês): ~1.800 figurinhas ≈ 0,5 MB no banco + ≈ 70 MB de arquivos no pior caso (40 kB média) — o painel de espaço da junção acompanha. Sem relógio buscando dado nem `postgres_changes`.

## 8. O cofre

Só arquivos próprios (regra da noite): demanda, diário, pacote, este handoff e 12 prints em `imagens/`. Verificador: ver o reporte da fila.

## 9. Ficou pendente

- **Junção (66):** colar o pacote do cofre; o contrato da figurinha agora é `{figurinha_id, sha256, animada[, pacote_id]}`; a prévia "Figurinha" na lista pode ganhar um ícone.
- **Testes de aparelho real:** celular com teclado (o painel no lugar do teclado), iPhone (Safari não grava WebP: criar de foto avisa; importar WebP pronto funciona), "reduzir movimento".
- A limpeza só apaga arquivos quando a linha de configuração do §6 existir.

### Aguardando decisão do dono
O balde público (ou privado) e a linha de configuração da limpeza.

### Próximo passo sugerido
Validar na vitrine; depois ligar com a fundação.
