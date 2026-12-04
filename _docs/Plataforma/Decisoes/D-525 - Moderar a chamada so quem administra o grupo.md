---
id: D-525
aliases: [D-525]
titulo: "Quem administra o grupo silencia alguém, silencia todos e tira alguém da chamada (não da conversa); quem criou o grupo não é tirado"
tipo: decisao
data: 2026-12-04
status: provisoria
revisa: []
revisada_por: []
complementa: []
area: [painel-chat-automacoes]
tags: [decisao, area/painel-chat-automacoes, provisoria, seguranca]
---
# D-525 · ⏳ PROVISÓRIA — Quem administra o grupo silencia alguém, silencia todos e tira alguém da chamada (não da conversa); quem criou o grupo não é tirado (04/12/2026, SESSAO-72)

Pela função do servidor das chamadas, com a API de administração do LiveKit e um token só daquela sala por 60 s; o banco confere antes (`plt_fn_chat_chamada_moderar`): a pessoa está dentro da chamada viva, administra o grupo, o alvo está dentro e não é ela; na conversa particular ninguém modera. Silenciar desliga o microfone publicado (a pessoa liga de novo quando quiser — o servidor não religa o microfone de ninguém) e ela recebe o aviso "Fulano silenciou o seu microfone"; silenciar quem criou o grupo pode (como no Meet), tirar não. Tirar da chamada não tira do grupo: a pessoa vê "Um administrador do grupo tirou você da chamada. Você continua na conversa." e pode entrar de novo. Cada ação vai para a trilha (chamada, conversa e alvos; nada de conteúdo). Demanda: [[SESSAO-72 - Chat 2.0 - Chamadas Correcoes e Recursos]].
