---
id: D-560
aliases: [D-560]
titulo: "A regra do \"nome de pessoa\" nas listas de disparo"
tipo: decisao
data: 2026-12-09
status: provisoria
revisa: []
revisada_por: []
complementa: [D-536]
area: [comercial]
tags: [decisao, area/comercial, provisoria]
---
# D-560 · ⏳ PROVISÓRIA — A regra do "nome de pessoa" nas listas de disparo (09/12/2026, SESSAO-78)

Um nome **não parece de pessoa** quando: está vazio; não tem letra nenhuma ("123", "(84) 99999-0000"); tem "@"; tem 4 ou mais números seguidos (telefone no nome); tem só uma ou duas letras ("J", "AB"); ou é palavra de cadastro — "cliente", "consumidor final", "teste", "null", "sem nome", "não informado", "desconhecido"… — sozinha ou começando o nome ("Cliente 123", "Teste Agente"). Acento e maiúscula não importam. Exemplos que passam: "Ana", "Bia", "Maria da Silva", "JOSÉ CARLOS", "D'Ávila Souza".

A regra mora num lugar só (o arquivo de regras que a tela e o envio dividem) e vale assim:
- **No aviso da lista:** todo cliente que ainda vai receber e cai na regra aparece, use o modelo o nome ou não.
- **No envio:** só barra quando o modelo **usa o nome** (primeiro nome ou nome completo) — "Olá, 123" não sai; o cliente fica como erro no envio, sem custo. Modelo sem o nome manda normalmente.
- **Corrigir o nome** grava no **membro da lista**, nunca no cadastro do cliente; só antes do envio dele e com a lista fora do disparo.

Demanda: [[SESSAO-78 - Disparos - Variaveis do Pedido e Nomes]].
