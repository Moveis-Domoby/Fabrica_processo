---
id: D-642
aliases: [D-642]
titulo: "Ligação com mais de 45 s nunca toca"
tipo: decisao
data: 2026-12-17
status: provisoria
revisa: []
revisada_por: []
complementa: []
area: [painel-chat-automacoes]
tags: [decisao, area/painel-chat-automacoes, provisoria, chat-2]
---
# D-642 · ⏳ PROVISÓRIA — Ligação com mais de 45 s nunca toca (17/12/2026, SESSAO-85)

⏳ Escolha registrada pela demanda da SESSAO-85 (pedido do dono de 17/12), esperando a confirmação dele.

Depois de uma queda de internet, o aviso "tocar" que volta na reprise **nunca abre a janela direto**: o navegador espera a rajada acabar e pergunta **uma vez** ao banco (a porta do histórico, limite 1) se aquela ligação ainda está tocando para a pessoa. Só abre se estiver e tiver **menos de 45 s na hora do servidor** — o mesmo tempo em que hoje ela vira "perdida" ([[D-449 - Perdida em 45 s|D-449]]) — e toca só o que falta. Sem resposta do banco, não abre.

**Como desfazer:** trocar o limite (constante do tempo de toque) ou abrir a janela direto também na reprise (não recomendado: era a janela fantasma).

Demanda: [[SESSAO-85 - Ligacoes - Janela Fantasma e Camera e Microfone]] · handoff: [[handoff_2026_12_17_sessao85_ligacoes_janela_e_camera]].
