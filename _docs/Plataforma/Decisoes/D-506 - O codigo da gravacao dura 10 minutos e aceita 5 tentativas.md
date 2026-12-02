---
id: D-506
aliases: [D-506]
titulo: "O código da gravação dura 10 minutos e aceita 5 tentativas"
tipo: decisao
data: 2026-12-02
status: provisoria
revisa: []
revisada_por: []
complementa: ["[[D-502 - Gravar para e-mail de fora pede codigo de confirmacao|D-502]]"]
area: [painel-chat-automacoes]
tags: [decisao, area/painel-chat-automacoes, provisoria, chat-2]
---
# D-506 · ⏳ PROVISÓRIA — O código da gravação dura 10 minutos e aceita 5 tentativas (02/12/2026, SESSAO-68)

O código vale 10 minutos e aceita até 5 tentativas; depois disso (ou vencido), é preciso pedir outro. Se o e-mail com o código não sai (a automação caiu), o pedido conta para o limite mesmo assim — senão o limite se furava. A automação do n8n não guarda nenhuma execução desse fluxo, nem as que dão erro, para o código nunca ficar salvo lá. Os códigos de mais de 2 dias da pessoa saem quando ela pede outro.

Tomada pela sessão sem perguntar — **o dono confirma ou troca**. Demanda: [[SESSAO-68 - Chat 2.0 - Decisoes do Dono e Portao de Qualidade]] · portão: [[SESSAO-68 - Portao de qualidade]] · handoff: [[handoff_2026_12_02_sessao68_chat2_decisoes_do_dono]].
