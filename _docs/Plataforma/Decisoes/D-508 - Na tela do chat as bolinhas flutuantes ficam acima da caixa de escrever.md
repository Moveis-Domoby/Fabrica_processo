---
id: D-508
aliases: [D-508]
titulo: "Na tela do chat, as bolinhas flutuantes ficam acima da caixa de escrever"
tipo: decisao
data: 2026-12-03
status: provisoria
revisa: []
revisada_por: []
complementa: ["[[D-265 - A bolinha das sugestoes acompanha todo usuario em toda tela|D-265]]"]
area: [painel-chat-automacoes]
tags: [decisao, area/painel-chat-automacoes, provisoria, chat-2]
---
# D-508 · ⏳ PROVISÓRIA — Na tela do chat, as bolinhas flutuantes ficam acima da caixa de escrever (03/12/2026, SESSAO-69)

A faixa vazia de ~95 px embaixo do chat (o "rodapé" que o dono não quis) era a folga que toda tela deixa para as bolinhas flutuantes (sugestões e "em execução agora"). Sem ela, a bolinha das sugestões caía em cima do campo de escrever. Agora, **só na tela do chat**, as bolinhas ficam pelo menos 96 px acima da borda de baixo (sobre a área das mensagens, nunca sobre a caixa de escrever nem o microfone), e a lista de mensagens ganha um respiro no fim para a última mensagem rolar para cima delas. Continuam arrastáveis; nas outras telas nada muda.

Desfazer: `src/lib/folgaDoChat.ts` (a folga) e o `paddingBottom` da lista no painel da conversa. Demanda: [[SESSAO-69 - Chat 2.0 - Correcoes do Primeiro Teste do Dono]].
