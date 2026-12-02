---
id: D-487
aliases: [D-487]
titulo: "A leitura direta das mensagens e conversas sai da API (só pelas portas)"
tipo: decisao
data: 2026-12-01
status: vigente
revisa: []
revisada_por: []
complementa: []
area: [painel-chat-automacoes]
tags: [decisao, area/painel-chat-automacoes, chat-2]
---
# D-487 · ⏳ PROVISÓRIA — A leitura direta das mensagens e conversas sai da API (só pelas portas) (01/12/2026, SESSAO-67)

Quem tem login deixa de ler **direto** as tabelas de mensagens e de conversas (permissão que vinha de setembro). Tudo continua passando pelas portas do chat, que não mudam. Motivo: pela leitura direta, quem participa de uma conversa lia o texto de uma mensagem **apagada**, o caminho dos arquivos e o id do aparelho de quem enviou. O site (o de hoje e o novo) não usa essa leitura. ⚠️ **É mudança de permissão no banco**: o dono confirma antes de ligar (a atualização é separada, `20261201170000`, e volta com uma linha).

Tomada sozinha na auditoria final da noite do Chat 2.0 (o dono não respondia; guia da noite §1.4: a opção mais conservadora e reversível) — **o dono confirma ou troca**. Demanda: [[SESSAO-67 - Chat 2.0 - Auditoria Final]] · auditoria: [[SESSAO-67 - Auditoria do Chat 2.0]] · handoff: [[handoff_2026_12_01_sessao67_chat2_auditoria_final]].

> ✅ Confirmada (02/12/2026, SESSAO-68): o pedido do dono manda a 12ª atualização continuar — é proteção extra e não muda nada na tela. Junto com ela, apagar passou a apagar de verdade ([[D-491 - Apagar mensagem apaga de verdade|D-491]]).
