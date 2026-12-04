---
id: D-522
aliases: [D-522]
titulo: "A gravação de VOZ sai em WebM (metade do peso); a troca para MP4 é um passo do n8n, desligado até o servidor ter o ffmpeg"
tipo: decisao
data: 2026-12-04
status: vigente
revisa: []
revisada_por: []
complementa: []
area: [painel-chat-automacoes]
tags: [decisao, area/painel-chat-automacoes, gravacao]
---
# D-522 · A gravação de VOZ sai em WebM (metade do peso); a troca para MP4 é um passo do n8n, desligado até o servidor ter o ffmpeg (04/12/2026, SESSAO-72)

O dono (04/12, pelo chat da sala): *"Coloca para baixar em webm e converte para MP4 quando subir para o drive"* — e, diante do porém (o servidor do n8n precisa do programa de conversão), escolheu a opção 1: gravar já em WebM e deixar o passo de conversão preparado e **desligado**. Motivo medido: no MP4 o Chrome fixa o som em 96 kbit/s (43 MB por hora de voz, mesmo mono); no WebM respeita os 48 kbit/s mono (~22 MB por hora). O WebM do navegador sai sem a duração no cabeçalho; a conversão (sem recomprimir, mesmo tamanho) troca o conteúdo do MESMO arquivo do Drive (o link do e-mail continua valendo). O VÍDEO continua em MP4 (720p, ~700 kbit/s + som 96 kbit/s mono). Fluxo: `_docs/Fabrica n8n/domoby-gravacao-converter-mp4.json`; ligar = conferir `ffmpeg -version` no servidor do n8n, importar e ligar o nó "Converter para MP4 (desligado)" do fluxo concluir. Demanda: [[SESSAO-72 - Chat 2.0 - Chamadas Correcoes e Recursos]].
