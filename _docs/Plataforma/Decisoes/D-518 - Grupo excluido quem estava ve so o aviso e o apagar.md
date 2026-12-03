---
id: D-518
aliases: [D-518]
titulo: "Grupo excluído: quem estava vê só o aviso e o \"Apagar da minha lista\" (sem histórico)"
tipo: decisao
data: 2026-12-03
status: provisoria
revisa: []
revisada_por: []
complementa: [D-492]
area: [painel-chat-automacoes]
tags: [decisao, area/painel-chat-automacoes, provisoria, chat-2]
---
# D-518 · ⏳ PROVISÓRIA — Grupo excluído: quem estava vê só o aviso e o "Apagar da minha lista" (03/12/2026, SESSAO-71)

O dono (03/12 04:22): *"quando excluído, ninguém mais consegue interagir e nem ter acesso a quem ainda tem ele vinculado."* Ele não respondeu à pergunta do orquestrador; vale a **leitura do orquestrador**, registrada aqui como provisória: "nem ter acesso" = quem ainda tem o grupo excluído na lista **não abre mensagens, mídia nem membros**. Vê só o nome apagado com "Grupo excluído", ao abrir *"Este grupo foi excluído por <criador> em <data>."* e o botão **"Apagar da minha lista"** (também no menu da conversa). O banco recusa toda leitura e toda ação (quem estava sai na exclusão).

**Se o dono preferir o histórico só para leitura (como no WhatsApp):** a troca é pequena e mora em dois lugares — a regra de participação do banco (`plt_privado.fn_chat_participa`: aceitar quem tem `excluida_na_lista` para LER; as portas de escrita já exigem participação ativa por conta própria) e a tela (`PainelGrupoExcluido` → o painel normal em modo só leitura, como o do super admin). Demanda: [[SESSAO-71 - Chat 2.0 - Excluir Grupo e Avisos de 5 Segundos]].
