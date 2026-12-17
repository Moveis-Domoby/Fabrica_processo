---
id: D-536
aliases: [D-536]
titulo: "O que cada falha do disparo faz, e nunca mandar duas vezes"
tipo: decisao
data: 2026-12-09
status: provisoria
revisa: []
revisada_por: []
complementa: [D-532]
area: [comercial]
tags: [decisao, area/comercial, provisoria]
---
# D-536 · ⏳ PROVISÓRIA — O que cada falha do disparo faz, e nunca mandar duas vezes (09/12/2026, SESSAO-77)

- **Problema da ligação ou do modelo** (sem chave, chave recusada, modelo que sumiu, mudou ou perdeu a aprovação, caixa não encontrada, algo inesperado): o cliente volta para "aguardando envio" e a fila **para sozinha**, com a explicação. Nada de tentar a cada minuto.
- **Problema daquele número** (recusado pela Interleads, telefone incompleto, ou cliente **sem nome** quando o modelo usa o nome): o cliente é encerrado com "erro no envio" e a fila segue.
- **Interleads lenta ou fora do ar:** volta para a fila e tenta no minuto seguinte.
- **Caiu no meio do envio:** não dá para saber se a mensagem saiu. O cliente volta para a fila marcado, e a tentativa seguinte **procura a mensagem na conversa** (últimas 24 h) antes de mandar.
- **As etiquetas falharam depois de a mensagem sair:** o envio vale; a linha do tempo avisa.

A escolha que o dono pode querer trocar: para cliente sem nome, usar uma palavra no lugar (ex.: "cliente") em vez de não mandar. Demanda: [[SESSAO-77 - Disparos Direto pela Interleads]].
