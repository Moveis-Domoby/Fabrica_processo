---
id: D-630
aliases: [D-630]
titulo: "A logística responde o pedido de vaga: aprovar, recusar, desfazer — e o vendedor aceita a data sugerida"
tipo: decisao
data: 2026-12-14
status: provisoria
revisa: []
revisada_por: []
complementa: [D-627, D-629]
area: [logistica-rotas, comercial]
tags: [decisao, area/logistica-rotas, area/comercial, provisoria]
---
# D-630 · ⏳ PROVISÓRIA — A logística responde o pedido de vaga (14/12/2026, SESSAO-82b)

⏳ Escolhas da 82b, esperando a revisão do dono.

- **Rotas › Programação › aba "Pedidos de vaga"** (só para quem vê os pedidos de vaga), com o contador dos que aguardam no rótulo da aba. Filtros: Aguardando · Reservas · Todos; paginada por cursor. O toque abre a saída **com o pedido encaixado e com os nomes** (a logística vê tudo), a ocupação antes e depois, os km do vendedor e o pino.
- **O contador custa uma requisição pequena** na abertura da Programação (só para quem vê os pedidos de vaga) — fora do orçamento de 1 por tela: **dívida registrada** na lei de desempenho.
- **Aprovar**: dá para trocar o dia, o caminhão ou a saída (só as saídas abertas aos vendedores). A ocupação é conferida **na hora, depois da trava da saída** (dois aprovados ao mesmo tempo se enfileiram); acima do limite o banco devolve "passa do limite em N" e a tela pede **"Aprovar mesmo assim"** — a história guarda quanto passou.
- **Recusar**: motivo obrigatório da lista nova (Configurações › Utilitários › Motivos da entrega › "Recusa do pedido de vaga"), nascida com Saída lotada · Fora da região da rota · O móvel não fica pronto até a data · Dia sem saída. **"Outro" (com o texto) aparece sempre na tela**, como nas outras listas da casa — não é uma linha da lista. Até **3 sugestões** de dia, caminhão e saída (só saídas abertas).
- **Desfazer**: só a reserva **aprovada** (ainda não programada), com motivo da mesma lista; o vendedor é avisado.
- **"Aceitar esta data"** (o vendedor, na recusa): vira **reserva na hora** se ainda couber (com a mesma trava da saída, sem passar pela logística); se não couber mais, vira um **pedido novo aguardando**, e a logística é avisada. Os dois ficam ligados ao recusado.
- **"Pedir outra data"**: abre a simulação já preenchida com o pedido recusado; o pedido novo nasce ligado a ele.
