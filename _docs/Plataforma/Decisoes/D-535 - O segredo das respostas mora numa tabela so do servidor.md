---
id: D-535
aliases: [D-535]
titulo: "O segredo do endereço das respostas mora numa tabela própria, só do servidor"
tipo: decisao
data: 2026-12-09
status: provisoria
revisa: []
revisada_por: []
complementa: [D-47]
area: [comercial]
tags: [decisao, area/comercial, provisoria]
---
# D-535 · ⏳ PROVISÓRIA — O segredo do endereço das respostas mora numa tabela própria, só do servidor (09/12/2026, SESSAO-77)

A Interleads não assina os avisos: a porta é um segredo no endereço, gerado ao clicar em "Ligar respostas" e trocado a cada vez. Procurada uma tabela que servisse ([[D-047 - Regra permanente nenhuma tabela nova se uma existente pode|D-47]]): o cofre do token do Tiny e as configurações do chat (push, gravação) e do tempo são cada uma de um assunto, com colunas próprias; nenhuma é genérica. Nasceu `plt_interleads_config`, uma linha, no molde do cofre do Tiny: RLS ligado sem regra e sem acesso para quem está logado (nem o administrador lê pelo navegador). Demanda: [[SESSAO-77 - Disparos Direto pela Interleads]].
