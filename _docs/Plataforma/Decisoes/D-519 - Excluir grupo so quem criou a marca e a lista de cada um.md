---
id: D-519
aliases: [D-519]
titulo: "Excluir grupo: só quem criou; a marca reaproveita a coluna sem uso e cada um guarda o grupo na lista até apagar"
tipo: decisao
data: 2026-12-03
status: provisoria
revisa: []
revisada_por: []
complementa: [D-492, D-494]
area: [painel-chat-automacoes]
tags: [decisao, area/painel-chat-automacoes, provisoria, chat-2, banco]
---
# D-519 · ⏳ PROVISÓRIA — Excluir grupo: só quem criou, a marca e a lista de cada um (03/12/2026, SESSAO-71)

- **Quem exclui:** só quem criou (`criada_por`), participando, conferido no banco. Vale para grupo e para canal de avisos **opcional**; nunca para o canal obrigatório nem para o Avisos gerais. O canal de avisos passa a guardar quem o criou (antes só o grupo guardava) — os canais criados antes disto não têm criador guardado e por isso **ninguém** os exclui pela tela (o dono decide se quer outra regra).
- **A marca:** `plt_chat_conversas.arquivada_em` estava **sem uso** desde a SESSAO-68 (o "arquivar o grupo para todos" saiu antes de ir ao ar; nenhuma porta grava nela — conferido por busca no código) e as regras que ainda a leem (explorar, entrar, o público dos canais) já tratam o marcado como fechado → passa a ser "excluída em"; + coluna pequena `excluida_por`. Evita duas colunas novas e fecha sozinho as portas de entrar.
- **A lista de cada um:** na mesma transação todos saem (`saiu_em`) e ganham `excluida_na_lista = true` (coluna booleana nova, fora da API). "Apagar da minha lista" desliga só a sua. Sem volta pela tela.
- **Na exclusão:** a chamada aberta acaba; um aviso ao vivo por pessoa (`conversa_alterada` com conversa, quando e quem — carga mínima); nenhuma mensagem nova entra (gatilho, vale até para a chave de serviço); a trilha `chat_grupo_excluido` sem conteúdo.
- **Fora do pedido (próximo passo possível):** apagar de vez e restaurar. Demanda: [[SESSAO-71 - Chat 2.0 - Excluir Grupo e Avisos de 5 Segundos]].
