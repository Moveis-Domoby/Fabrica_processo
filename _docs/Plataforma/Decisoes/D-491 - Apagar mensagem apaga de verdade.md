---
id: D-491
aliases: [D-491]
titulo: "Apagar mensagem apaga de verdade"
tipo: decisao
data: 2026-12-02
status: vigente
revisa: ["[[D-436 - Apagar mensagem de arquivoaudio|D-436]]"]
revisada_por: []
complementa: ["[[D-131 - Mensagens podem ser editadas e apagadas no card e no chat|D-131]]", "[[D-487 - A leitura direta das mensagens e conversas sai da API|D-487]]"]
area: [painel-chat-automacoes]
tags: [decisao, area/painel-chat-automacoes, chat-2]
---
# D-491 · Apagar mensagem apaga de verdade (02/12/2026, SESSAO-68)

Palavras do dono (02/12/2026, 04:03–04:04, respondendo as perguntas da noite do Chat 2.0): *"Por enquanto, vamos deixar que apagar uma mensagem de fato delete ela da existência, não vamos guardar esses dados por enquanto."*

Apagar uma mensagem (o autor — a regra de setembro —, agora também nos arquivos, áudios, figurinhas e enquetes que ele mandou) **elimina o conteúdo para sempre**: texto, dados, histórico de edições, arquivos no armazenamento (pela API do armazenamento), reações, favoritas, fixação, votos, ciências e "ouvido". Na conversa fica só **"🚫 Mensagem apagada"**, com quem e quando; a citação de quem respondeu vira "Mensagem apagada"; o encaminhamento já feito continua (é outra mensagem, com o arquivo dela). O histórico de edição das mensagens **não** apagadas continua. As mensagens que já estavam apagadas também perdem o conteúdo (ajuste de dados **autorizado pelo dono**, 02/12 04:03). ↩️ Revisa a parte de [[D-131 - Mensagens podem ser editadas e apagadas no card e no chat|D-131]] que guardava o texto da apagada para o admin (no chat; o card não muda). A retirada da leitura direta das mensagens ([[D-487 - A leitura direta das mensagens e conversas sai da API|D-487]]) continua — é proteção extra.

Decisão do dono. Demanda: [[SESSAO-68 - Chat 2.0 - Decisoes do Dono e Portao de Qualidade]] · portão: [[SESSAO-68 - Portao de qualidade]] · handoff: [[handoff_2026_12_02_sessao68_chat2_decisoes_do_dono]].
