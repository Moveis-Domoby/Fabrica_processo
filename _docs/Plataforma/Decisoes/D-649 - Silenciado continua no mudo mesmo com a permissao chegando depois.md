---
id: D-649
aliases: [D-649]
titulo: "Silenciado continua no mudo mesmo com a permissão chegando depois"
tipo: decisao
data: 2026-12-17
status: provisoria
revisa: []
revisada_por: []
complementa: [D-525, D-641]
area: [painel-chat-automacoes]
tags: [decisao, area/painel-chat-automacoes, provisoria, chat-2]
---
# D-649 · ⏳ PROVISÓRIA — Silenciado continua no mudo mesmo com a permissão chegando depois (17/12/2026, SESSAO-72b)

⏳ Escolha da SESSAO-72b (a junção dos recursos da chamada com a SESSAO-85), esperando a confirmação do dono.

A SESSAO-85 liga o microfone sozinho quando a pessoa libera a permissão ou conecta um aparelho ("liberou, ligou"). Na junção com a moderação da SESSAO-72:

- **Quem foi silenciado** (por quem administra o grupo, um a um ou "silenciar todos") ou **se silenciou** deixa de "querer" o microfone. A permissão que chegar depois, o aparelho conectado ou a volta para a janela **não reabrem** o microfone — mesmo que ele ainda nem tivesse subido (a pergunta do navegador aberta).
- **"Silenciar todos"** chega também a quem ainda está com a pergunta do navegador aberta; o aviso "Fulano silenciou o seu microfone" só aparece para quem estava com o microfone ligado ou ia ligar ao permitir (quem já estava no mudo não recebe aviso, como na 72).
- **Segurar Espaço** (ou usar o atalho) com a pergunta aberta mostra "Esperando você permitir o microfone"; **ao soltar o Espaço, o microfone fica no mudo**, mesmo que a pessoa permita depois. Para falar, ela toca no microfone (ou segura o Espaço de novo).

**Por quê:** abrir o microfone de alguém sem ela pedir é o pior erro possível numa chamada; na dúvida, mudo.

**Como desfazer:** no aparelho, o "silenciado" e o Espaço solto deixam de mexer no "quero" da captura.

Demanda: [[SESSAO-72 - Chat 2.0 - Chamadas Correcoes e Recursos]] (continuação 72b) · handoff: [[handoff_2026_12_17_sessao72b_ligacoes_recursos]].
