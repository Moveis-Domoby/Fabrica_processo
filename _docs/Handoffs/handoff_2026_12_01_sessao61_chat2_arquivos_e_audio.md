---
titulo: Handoff — 2026-12-01 · SESSAO-61 Chat 2.0 · arquivos, prints colados e áudio
tipo: handoff
data: 2026-12-01
atualizado: 2026-12-01
tags: [handoff, sessao, sessao-61, chat, area/chat]
---

# 📋 Handoff — 01/12/2026 · SESSAO-61: Chat 2.0 · arquivos, prints colados e áudio

Demanda: [[SESSAO-61 - Chat 2.0 - Arquivos Prints e Audio]] · diário: [[SESSAO-61]] · pacote do cofre: [[SESSAO-61 - pacote do cofre]] · fundação: [[handoff_2026_12_01_sessao60_chat2_fundacao]]. Fila do Escritório, branch `sessao-61-chat-anexos-e-audio` (nasce de `sessao-59-chat-base`). **Nada publicado** (ordem do dono para a noite).

## 1. O que o dono pediu
*"cadastrar arquivos diversos, prints colados diretamente no chat com ctrl-v, gravar, pausar, ouvir antes de enviar e enviar áudio (assim como no WhatsApp, se ele clicar para enviar direto, vai sem ouvir mesmo)"* (01/12, 02:11).

## 2. O que foi feito
- **Arquivos:** clipe ("Foto ou vídeo", "Documento"), arrastar e soltar na conversa (a área acende), Ctrl+V de print/imagem/arquivos copiados. Tela de envio com prévia grande, miniaturas, tirar, adicionar, legenda, "Enviar como arquivo (qualidade original)", avisos antes de enviar (25 MB, programa). Foto reduzida no aparelho (WebP 1600 px) + miniatura 320 px + prévia borrada. Barra de envio na bolha, cancelar, "não enviada — tocar para reenviar" sem subir de novo nem duplicar.
- **Bolhas:** foto (proporção reservada, prévia borrada), mosaico até 4 + "+N", vídeo tocando na bolha, documento com ícone/nome/tamanho/baixar, legenda.
- **Visualizador:** tela cheia, zoom (roda, pinça, botões, duplo toque), setas/deslizar entre as fotos da conversa (e as mais antigas pela aba de mídia), baixar, encaminhar, ir para a mensagem, Esc.
- **Mídia, links e documentos** (menu ⋮ da conversa): três abas, 30 por página, "Ver mais".
- **Áudio:** microfone no lugar do enviar com o campo vazio; clique grava (computador); segurar grava e soltar envia, deslizar à esquerda cancela, para cima trava, toque simples trava (celular/tablet); Pausar/Retomar, Ouvir (só depois de pausar), Lixeira, Enviar; "gravando áudio…" para os outros; 15 min (aviso aos 14), < 1 s descartado; microfone bloqueado explicado; microfone solto sempre.
- **Bolha de áudio:** ▶/⏸, onda clicável/arrastável, duração, 1×/1,5×/2× lembrada, rosto com microfone (cinza → azul quando ouviram; verde enquanto eu não ouvi), toca o próximo em sequência, um toca por vez. **Mini reprodutor** ao sair da conversa. Dados da mensagem do áudio: aba "Ouviram".
- **Configurações → Espaço dos arquivos** (admin): uso por armário, total × 1 GB e banco × 500 MB, alerta em 80%.
- **Banco:** 1 atualização (só em arquivo) + 1 função do servidor (limpeza dos órfãos).

### Rodada 2 (revisão r1)
- Foto de iPhone (HEIC), desenho vetorial, TIFF e vídeo que o navegador não toca chegam como **documento** (nome, ícone, baixar) — antes viravam um mosaico vazio. O banco aplica a mesma regra.
- O limite de **15 minutos** do áudio vale também com a aba escondida ou a tela do celular apagada.
- Reenvio de arquivo que já tinha subido não dá mais "recusado" quando o armário responde de um jeito diferente.

## 3. Como testar, passo a passo
Antes: subir o banco e o site da fundação, depois os desta frente (§6). Sem banco: a vitrine (`npx vite --config vite.vitrine61.config.ts --port 5161` → `/inicio/chat?c=2`; microfone e armário de mentira).
1. Conversa → campo vazio: o botão da direita é o **microfone**. No computador, clique: grava (bolinha vermelha, tempo, onda). **Pausar** → aparece **▶ Ouvir**; ouça; **Continuar gravando**; **Enviar**. A bolha aparece com a barra subindo e depois o ✓.
2. No celular: **segure** o microfone, fale, **solte**: vai direto. Segure e **deslize para a esquerda**: cancela. Segure e **deslize para cima**: trava (solte a mão; Pausar/Ouvir/Lixeira/Enviar). Um **toque** só também trava.
3. Toque ▶ num áudio de outra pessoa: o microfone dele fica azul para quem gravou. Toque **1×** para 1,5× e 2×. Volte à lista: a faixa do áudio aparece embaixo.
4. Tire um print e aperte **Ctrl+V** na conversa: abre a tela de envio; escreva a legenda; Enter.
5. Arraste 3 fotos e um PDF do computador para a conversa: tela de envio com as 4; tire uma; envie: mosaico + documento.
6. Arraste um `.exe`: aparece "Este arquivo não vai…" e o enviar fica apagado.
6b. Cole (Ctrl+V) uma foto de iPhone (.HEIC) e um vídeo .mkv: aparecem como documentos com "baixar".
7. Toque numa foto: visualizador; roda do mouse aproxima; setas; Esc fecha.
8. ⋮ da conversa → **Mídia, links e documentos**.
9. Configurações → **Espaço dos arquivos**.

| | |
|---|---|
| ![[imagens/sessao61-02-bolhas-foto-video-audio-1280.png]] | ![[imagens/sessao61-03-audio-tocando-1,5x-ouvido-1280.png]] |
| ![[imagens/sessao61-04-gravando-computador-1280.png]] | ![[imagens/sessao61-05-pausado-ouvindo-antes-de-enviar-1280.png]] |
| ![[imagens/sessao61-08-print-colado-tela-de-envio-1280.png]] | ![[imagens/sessao61-09-foto-subindo-com-barra-1280.png]] |
| ![[imagens/sessao61-14-segurando-deslize-para-cancelar-375.png]] | ![[imagens/sessao61-16-travado-pausado-ouvir-375.png]] |
| ![[imagens/sessao61-28-executavel-recusado-375.png]] | ![[imagens/sessao61-29-mosaico-e-documento-enviados-375.png]] |
| ![[imagens/sessao61-30-mini-reprodutor-na-lista-375.png]] | ![[imagens/sessao61-26-arrastar-e-soltar-375.png]] |
| ![[imagens/sessao61-12-visualizador-com-zoom-1280.png]] | ![[imagens/sessao61-22-midia-da-conversa-768.png]] |
| ![[imagens/sessao61-21-espaco-alerta-80-768.png]] | ![[imagens/sessao61-25-microfone-bloqueado-768.png]] |

## 4. Critérios de aceite
- ✅ Clipe, arrastar, Ctrl+V, tela de envio, legenda, várias, compressão + miniatura + prévia borrada, qualidade original (vitrine + testes).
- ✅ Até 25 MB; executável e grande demais recusados no navegador (teste + print) **e** no banco (bateria: tamanho, extensão, tipo, conteúdo do armário).
- ✅ Áudio: todos os gestos e botões com teste (10 testes) e prints em 375/768/1280. ⚠️ Gestos testados com eventos de toque sintéticos — falta um aparelho de verdade.
- ✅ Bolha de áudio: onda, velocidade, ouvido, sequência (testes) e mini reprodutor (vitrine).
- ✅ Visualizador, mídia paginada, painel de espaço.
- ✅ 30 mídias = 1 leitura (a página) + 1 ida ao armário (teste + vitrine contando).
- ✅ De fora não lê/lista/baixa (bateria com papel simulado); órfãos listados só para a função do servidor (bateria). ⚠️ A apagada de verdade pela API do armário não roda no banco local.

## 5. Decisões
Todas provisórias, no pacote §1: 25 MB e bloqueios; 1 mensagem por envio (até 10); foto reduzida e "como arquivo" = documento; áudio 1 s–15 min; os gestos; "ouvido"; encaminhar sem copiar; limpeza dos órfãos às 03:40; painel de espaço; mini reprodutor embaixo; anexo não se apaga (como na fundação).

## 6. A ordem de ligar (quando o dono mandar) — depois da fundação
Nada está no ar. **Banco, função e site juntos, fora do expediente**, e **depois das 3 da fundação**.
1. **Antes (só leitura):** as 3 da fundação aplicadas (`select proname from pg_proc where proname = 'plt_fn_chat_enviar_v2'` → 1 linha); `select count(*) from storage.buckets where id = 'plt-chat'` → 0; `select count(*) from cron.job where jobname = 'plt-chat-orfaos'` → 0; e se outra frente recriou `plt_fn_chat_mensagens_v2` depois da fundação (a junção confere: esta atualização recria a página a partir da da fundação + 1 campo).
2. **Função do servidor primeiro:** publicar `chat-limpar-orfaos` com a conferência de token **desligada** (está no `supabase/config.toml`). Sem segredo novo (usa as chaves que a Supabase já dá).
3. **Banco:** `20261201110000_plt_chat2_arquivos_e_audio.sql` (aplicador com `--so`). **Não grava, muda nem apaga dado existente**: tabelas novas vazias, funções, índices (o dos links é parcial — só mensagens com link; trava curta), o armário novo e as regras dele, e o agendamento da limpeza. Não precisa de autorização de dados.
4. **Depois (só leitura):** `select public, file_size_limit from storage.buckets where id='plt-chat'` → privado, 26214400; `select count(*) from pg_policies where schemaname='storage' and policyname like 'plt_chat_arquivo_%'` → 3; `select schedule from cron.job where jobname='plt-chat-orfaos'` → `40 6 * * *`; `select count(*) from plt_chat_arquivos` → 0.
5. **Site** no mesmo momento. Conferir no navegador: abrir uma conversa com foto → 1 leitura da página + 1 pedido de links ao armário.
6. Dia seguinte: a trilha de atividade ganha `chat_orfaos_limpos` só se houve órfão (sem nome de arquivo).

## 7. Desempenho
Pacote inicial 229,2 → **229,7 KB** (+0,5); tudo de arquivo e áudio em pedaços sob demanda (detalhe no diário). Volume ×100: página com áudios 9,3 ms · Mídia 3,3 · Links 3,0 · leitura do armário 1,1 ms/arquivo · espaço 31 ms (admin) · órfãos 24 ms (lote diário, anti-junção). Nenhum relógio buscando dado; o "ouvido" chega pelo canal da conversa já aberto.

## 8. Ficou pendente
- **Aparelho de verdade:** gestos do microfone, gravar no iPhone (MP4) e no Android, pinça do visualizador.
- **Junção (66):** a página de mensagens recriada (+ `ouvido`) — se outra frente também recriar, juntar à mão; as mudanças pequenas na fundação (lista no diário); a prévia de anexo misto mostra "📄 primeiro arquivo"; "apagar" anexo (porta da fundação).
- **Espaço:** com ~10 fotos por pessoa por mês o 1 GB enche em ~1 ano (o painel avisa em 80%).

### Aguardando decisão do dono
As provisórias do §5.
