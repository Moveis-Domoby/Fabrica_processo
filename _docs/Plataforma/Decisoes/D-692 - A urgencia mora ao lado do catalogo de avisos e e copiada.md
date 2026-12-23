---
id: D-692
aliases: [D-692]
titulo: "A urgência mora ao lado do catálogo de avisos e é copiada no aviso"
tipo: decisao
data: 2026-12-17
status: provisoria
revisa: []
revisada_por: []
complementa: [D-202]
area: [painel-chat-automacoes]
tags: [decisao, area/painel-chat-automacoes, provisoria]
---
# D-692 · ⏳ PROVISÓRIA — A urgência mora ao lado do catálogo de avisos e é copiada no aviso (17/12/2026, SESSAO-86)

⏳ Escolha da [[SESSAO-86 - Aviso Urgente para Quem Remarca a Entrega]] (o pedido sugeria "uma coluna nova no catálogo de avisos").

- A urgência é **do tipo do aviso** e mora numa regra ao lado do catálogo de avisos (`plt_privado.fn_aviso_urgente(tipo)`), pronta para outros tipos; é **copiada no aviso gravado** (a coluna `urgente` do aviso) na hora em que ele nasce. Só "Cliente respondeu à mensagem da entrega" nasce urgente; o card esquecido e a troca de senha não mudam.
- **Por que não uma coluna no catálogo:** mudar a forma do catálogo quebra a bateria do banco (as atualizações antigas o recriam com a forma de antes) e obrigaria reescrever atualizações já ligadas.
- Os avisos já gravados continuam comuns.

Demanda: [[SESSAO-86 - Aviso Urgente para Quem Remarca a Entrega]]. Avisos que cada um recebe: [[D-202 - OS AVISOS QUE CADA UM RECEBE ESCOLHIDOS EM CONFIGURACOES|D-202]].

## Ver também

[[PLT - Decisoes de Produto]] · [[PLT - Como Funcionam as Permissoes]] · [[MOC - Logistica e ROTAS]] · [[MOC - Meu Painel Chat e Automacoes]]
