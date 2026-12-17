---
id: D-543
aliases: [D-543]
titulo: "A conversão das pessoas de 08/12: ninguém perde o que usa"
tipo: decisao
data: 2026-12-08
status: vigente
revisa: []
revisada_por: []
complementa: []
area: [acesso-usuarios]
tags: [decisao, area/acesso-usuarios]
---
# D-543 · A conversão das pessoas de 08/12: ninguém perde o que usa (08/12/2026, SESSAO-74)

O dono (08/12/2026): *"Pode converter cada uma, porém deixa um agente fazer uma investigação gigante do que cada pessoa utiliza no dia a dia para que nenhuma permissão atual seja removida afetando o trabalho. Os admins terão quase permissão total, não irá mudar nada de hoje."*

- A conversão é **nominal** (pela investigação de uso de 08/12, pessoa por pessoa) e roda num arquivo de atualização só dela, o único que grava dados. Quem foi cadastrado depois de 08/12 cai na **regra de reserva**: o cargo mais próximo e, como ajuste, tudo o que a pessoa tinha e o cargo não dá — o conjunto novo **cobre** o de antes.
- Regras: tudo o que a pessoa **usa** fica (a tela inteira); tudo o que vem do **nível** fica; o acesso que só existia **por acidente de regra e nunca foi usado** pode sair, mas vai listado pessoa por pessoa para o dono aprovar antes de subir (na dúvida, fica); as **incoerências** de antes viram permissões explícitas que reproduzem o comportamento de quem usa.
- Cada pessoa convertida ganha um registro na Auditoria, com o motivo, o antes e o depois.

Demanda: [[SESSAO-74 - Permissoes por Nivel Area e Cargo]]. A conferência pessoa a pessoa: [[SESSAO-74]] (o diário) e `Execucao/dados/SESSAO-74-conferencia.json`.
