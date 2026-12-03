---
id: D-520
aliases: [D-520]
titulo: "\"Grupos excluídos\": os grupos vazios numa pasta só do super admin, só para leitura"
tipo: decisao
data: 2026-12-03
status: provisoria
revisa: []
revisada_por: []
complementa: [D-100]
area: [painel-chat-automacoes]
tags: [decisao, area/painel-chat-automacoes, provisoria, chat-2]
---
# D-520 · ⏳ PROVISÓRIA — "Grupos excluídos": a pasta do super admin, só leitura (03/12/2026, SESSAO-71)

- **Vazio** = grupo ou canal em que ninguém participa **e** ninguém mais o tem na lista — excluído (todos apagaram) **ou** em que todos saíram. O Avisos gerais nunca conta. Some para todos, menos para o super admin.
- **Onde:** uma linha "Grupos excluídos" logo abaixo de "Arquivadas", no topo da lista "Todas" — **só para o super admin** (sempre à vista para ele, sem contagem, para não custar uma leitura a mais na abertura). Dentro, 7 por vez (cursor no banco), com "Excluído por X em data" ou "Todos saíram". O admin comum não vê a linha e o banco recusa a pasta para ele.
- **Abrir:** só leitura — as mensagens (10 por vez), a mídia e, no clique, quem criou, quem excluiu e quando e quem eram os membros (até 50). Nada de reagir, votar, responder, buscar, ligar. Cada abertura grava `chat_grupo_vazio_aberto` na trilha, sem conteúdo. Por baixo, portas próprias que conferem quem é e que o grupo está vazio e só então leem pela porta comum (que não foi recriada — ver [[Memoria - Banco e SQL 2#A-301|A-301]]).
- O grupo de teste antigo (vazio, sem administrador) aparece aí — esperado; ninguém mexe nele. Demanda: [[SESSAO-71 - Chat 2.0 - Excluir Grupo e Avisos de 5 Segundos]].
