---
titulo: "SESSAO-61 — Chat 2.0 · Arquivos, prints colados e áudio"
tipo: demanda
status: em desenvolvimento
data: 2026-12-01
atualizado: 2026-12-01
tags: [plataforma, demanda, chat, area/chat]
---

# 🎯 SESSAO-61 — Chat 2.0 · Arquivos, prints colados e áudio

> Gravada pela fila do Escritório em 01/12/2026 a partir do pedido da noite do Chat 2.0. Nasce da fundação ([[SESSAO-60 - Chat 2.0 - Fundacao Lista e Mensagens]], branch `sessao-59-chat-base`) e preenche os encaixes de anexo e áudio. Branch: `sessao-61-chat-anexos-e-audio`. Faixa de migration: `20261201110000`–`20261201119999`.

## O pedido do dono (texto fiel)

Do dono, 01/12/2026 02:11: *"cadastrar arquivos diversos, prints colados diretamente no chat com ctrl-v, gravar, pausar, ouvir antes de enviar e enviar áudio (assim como no WhatsApp, se ele clicar para enviar direto, vai sem ouvir mesmo)"*. Benchmark e provisórias da noite: [[Chat 2.0 - Benchmark de Mercado (01-12-2026)]] (P6 arquivos, P7 áudio, P19 retenção e espaço).

## O que é

- **Banco e armário:** armário privado `plt-chat` (25 MB), validadores de anexo e áudio, conferência do arquivo no armário pelo banco, "ouvido" do áudio, mídia/links/documentos da conversa por cursor, espaço dos arquivos (admin), limpeza diária dos órfãos.
- **Arquivos e prints:** clipe, arrastar e soltar, Ctrl+V; tela de envio com prévia, legenda e várias; foto comprimida + miniatura + prévia borrada; "qualidade original"; bloqueios; barra de envio, cancelar, reenviar sem duplicar; bolhas de foto/mosaico/vídeo/documento; visualizador; "Mídia, links e documentos"; painel de espaço.
- **Áudio:** microfone no lugar do enviar; clique no computador; segurar/soltar/deslizar/travar/toque no celular; pausar, retomar, ouvir antes, descartar, enviar direto; "gravando áudio…"; bolha com onda, velocidade, ouvido, sequência; mini reprodutor; permissão negada explicada; microfone solto sempre.

## Leitura da sessão

- Mapas: [[MOC - Meu Painel Chat e Automacoes]]
- Banco: [[Banco - Chat Tarefas Automacoes e Configuracoes]]
- Design: [[Design - Meu Painel Chat Automacoes e Tech]]
- Lei: [[PLT - Lei de Desempenho e Escala]]
- Fundação: [[handoff_2026_12_01_sessao60_chat2_fundacao]]

## Fora do escopo

Emoji/figurinha (62) · grupos/canais (65) · chamadas (63/64) · notificações do navegador (66) · transcrição de áudio · câmera dentro do app · edição de imagem.

## Critérios de aceite

- [ ] Anexar por clipe, arrastar e Ctrl+V (print), com tela de envio, legenda e várias imagens; foto comprimida + miniatura + prévia borrada; "qualidade original".
- [ ] Documento, vídeo e "qualquer arquivo" até 25 MB; executável e grande demais recusados no navegador **e** no banco.
- [ ] Áudio: gravar, pausar, retomar, ouvir antes, descartar, enviar; segurar-soltar-envia, deslizar-cancela, deslizar-trava; clique no computador — com teste e print em 375/768/1280.
- [ ] Bolha de áudio com onda, velocidade, ouvido/não ouvido, sequência e mini reprodutor.
- [ ] Visualizador e "Mídia, links e documentos" paginados; painel de espaço.
- [ ] Abrir uma conversa com 30 mídias = 1 leitura de dados + 1 de links assinados (contadas).
- [ ] De fora da conversa não baixa nada (harness); órfãos limpos.
- [ ] Rubrica do crítico inteira com prova.

## Resultado

Ver [[SESSAO-61]] (diário) e [[handoff_2026_12_01_sessao61_chat2_arquivos_e_audio]]. Pacote do cofre: [[SESSAO-61 - pacote do cofre]].
