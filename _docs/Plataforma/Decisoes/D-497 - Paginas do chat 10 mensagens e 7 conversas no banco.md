---
id: D-497
aliases: [D-497]
titulo: "Páginas do chat: 10 mensagens e 7 conversas, com o teto no banco"
tipo: decisao
data: 2026-12-02
status: vigente
revisa: ["[[D-411 - Paginas do chat 30 mensagens e 15 conversas|D-411]]", "[[D-425 - Ir ate a mensagem traz ate 300 mensagens de uma vez|D-425]]"]
revisada_por: []
complementa: ["[[D-067 - Chat por websocket leitura so por pagina 10 mensagens 5|D-67]]"]
area: [painel-chat-automacoes]
tags: [decisao, area/painel-chat-automacoes, chat-2]
---
# D-497 · Páginas do chat: 10 mensagens e 7 conversas, com o teto no banco (02/12/2026, SESSAO-68)

Palavras do dono (02/12/2026, 04:03–04:04, respondendo as perguntas da noite do Chat 2.0): *"Carrega apenas 10 mensagens paginadas no banco, inclusive o banco só manda 10 por vez, tanto para não pesar na tela quanto para não pesar no banco. A paginação de conversas desce de 15 para 7, com a mesma lógica de paginar no banco também."*

Mensagens: **10 por página**, e a porta do banco **nunca devolve mais de 10**, mesmo que o navegador peça. Conversas: **7 por página**, teto no banco; as fixadas (até 5) continuam vindo **junto** na 1ª página, por cima das 7. Abrir uma conversa continua sendo 1 requisição; a próxima página só quando a pessoa rola até o topo. "Ir até a mensagem citada" também anda de 10 em 10 (até 100 mensagens para trás). ↩️ Revisa as páginas da noite (30/15) e o "ir até a mensagem traz até 300".

Decisão do dono. Demanda: [[SESSAO-68 - Chat 2.0 - Decisoes do Dono e Portao de Qualidade]] · portão: [[SESSAO-68 - Portao de qualidade]] · handoff: [[handoff_2026_12_02_sessao68_chat2_decisoes_do_dono]].
