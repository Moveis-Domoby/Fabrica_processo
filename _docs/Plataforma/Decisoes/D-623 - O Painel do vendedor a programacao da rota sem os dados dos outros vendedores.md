---
id: D-623
aliases: [D-623]
titulo: "O Painel do vendedor: a programação da rota sem os dados dos outros vendedores"
tipo: decisao
data: 2026-12-14
status: vigente
revisa: []
revisada_por: []
complementa: []
area: [comercial, logistica-rotas]
tags: [decisao, area/comercial, area/logistica-rotas]
---
# D-623 · ✅ O Painel do vendedor: a programação da rota sem os dados dos outros vendedores (14/12/2026, SESSAO-82)

**✅ Confirmada pelo dono em 17/12/2026, 01:16** (chat do Cowork, sobre as decisões provisórias do plano do Painel do vendedor): *"J revisei e estou de acordo"*. Registrado na [[SESSAO-82d - Painel do Vendedor - Limite pela Media]]. O "⏳" do texto abaixo é a história da escolha; ela vale como está. O modo média (a [[D-645 - O limite do dia pela media de moveis que sai sem configurar caminhao|D-645]]) vale por cima dela enquanto nenhum caminhão estiver liberado.

⏳ Escolhas da [[SESSAO-82 - Painel do Vendedor - Programacao da Rota]] a partir do pedido do dono (bairro e cidade, sem endereço — *dele*, 05:00), esperando a revisão.

- Comercial › **Painel do vendedor** (`/comercial/painel-do-vendedor`), com as abas no endereço (`?aba=`); abre na **Programação da rota**; Meus clientes e Meus resultados dizem "Em breve" (a 83).
- O calendário mostra as **próximas 3 semanas**, só os dias com saída de algum caminhão visível; a barra em quatro partes (na rota, reservado, previsto, livre) e o rótulo **Folgado / Apertado (80% ou mais) / Lotado / Sem saída** (com o motivo).
- O pedido de **outro vendedor, sem vendedor ou da fábrica** chega só com posição, bairro, cidade, volumes e estado — montado no banco. O do vendedor chega inteiro, com o selo "Seu cliente".
- **Sem mapa** para o vendedor (o traçado revela as casas); nesta entrega também não há o pino do cliente dele.
- O admin com "ver de qualquer vendedor" escolhe o vendedor no topo; sem escolher, vê tudo aberto.
- Ao vivo: o banco manda **"o dia X mudou"** no tópico `plt-aviso:vagas`, levando só a data; a tela relê o calendário e aquele dia.
