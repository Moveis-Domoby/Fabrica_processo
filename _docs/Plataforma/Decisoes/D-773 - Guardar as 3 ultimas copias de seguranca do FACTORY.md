---
id: D-773
aliases: [D-773]
titulo: "Guardar as 3 últimas cópias de segurança do FACTORY e só avisar das mais velhas"
tipo: decisao
data: 2026-12-23
status: provisoria
revisa: []
revisada_por: []
complementa: [D-770]
area: [produtos]
tags: [decisao, area/produtos, factory, provisoria]
---
# D-773 · ⏳ PROVISÓRIA — Guardar as 3 últimas cópias de segurança do FACTORY e só avisar das mais velhas (23/12/2026, SESSAO-95)

⏳ Escolha do pedido da SESSAO-95, esperando o dono. Cada atualização guarda, antes de trocar, tudo o que troca ou tira em `C:\FACTORY-dev\_antes-da-atualizacao-<data e hora>\`, com um `LEIA.txt` (de qual versão para qual e como voltar) e a `lista.json` que a volta usa. O roteiro conta as 3 mais novas; as mais velhas aparecem num aviso na saída e **nada é apagado** — apagar é com o dono. A cópia que o Cowork fez em 23/12, 22:49 (`_antes-da-atualizacao-2026-12-23`), entra na conta.

**Desfazer:** mudar o número no roteiro (`COPIAS_GUARDADAS`).

Demanda: [[SESSAO-95 - Factory - Atualizar pelo Drive]] · handoff: [[handoff_2026_12_23_sessao95_factory_atualizar_pelo_drive]] · diário: [[SESSAO-95]] · uso: [[PLT - FACTORY - Atualizar pelo Drive e puxar de novo]] · mapa: [[MOC - Produtos]].
