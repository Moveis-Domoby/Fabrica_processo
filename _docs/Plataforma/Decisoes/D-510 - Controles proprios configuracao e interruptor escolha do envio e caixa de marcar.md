---
id: D-510
aliases: [D-510]
titulo: "Controles próprios: configuração é interruptor, escolha do envio é caixa de marcar"
tipo: decisao
data: 2026-12-03
status: provisoria
revisa: []
revisada_por: []
complementa: []
area: [painel-chat-automacoes]
tags: [decisao, area/painel-chat-automacoes, provisoria, chat-2, design]
---
# D-510 · ⏳ PROVISÓRIA — Controles próprios: configuração é interruptor, escolha do envio é caixa de marcar (03/12/2026, SESSAO-69)

O dono: "remova esse markdown de navegador, vamos utilizar um próprio" (a bolinha azul e a caixinha nativas do navegador). A plataforma ganhou três controles comuns em `src/componentes/ui`: **Interruptor** (liga/desliga), **Caixa de marcar** e **Escolha única** (cartões com indicador próprio). Regra adotada no chat: o que **fica valendo** (só administradores enviam, grupo aberto, canal obrigatório, som de mensagem, permitir gravar para fora) é **interruptor**; a escolha **de um envio só** ("enviar como arquivo", "aceitar mais de uma resposta" da enquete) é **caixa de marcar**; escolher uma entre várias (privado/aberto, chamadas do grupo, quem cria grupos) é **escolha única** em cartões.

Fora do chat ainda há 37 controles nativos em 16 telas (lista no handoff) — o dono decide se troca. A SESSAO-70 criou um interruptor do evento: juntar com este quando as duas estiverem na main. Demanda: [[SESSAO-69 - Chat 2.0 - Correcoes do Primeiro Teste do Dono]].
