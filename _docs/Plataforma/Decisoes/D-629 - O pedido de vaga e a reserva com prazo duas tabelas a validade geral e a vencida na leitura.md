---
id: D-629
aliases: [D-629]
titulo: "O pedido de vaga e a reserva com prazo: duas tabelas, a validade geral e a vencida na leitura"
tipo: decisao
data: 2026-12-14
status: vigente
revisa: []
revisada_por: []
complementa: [D-623, D-625]
area: [comercial, logistica-rotas]
tags: [decisao, area/comercial, area/logistica-rotas]
---
# D-629 · ✅ O pedido de vaga e a reserva com prazo (14/12/2026, SESSAO-82b)

**✅ Confirmada pelo dono em 17/12/2026, 01:16** (chat do Cowork, sobre as decisões provisórias do plano do Painel do vendedor): *"J revisei e estou de acordo"*. Registrado na [[SESSAO-82d - Painel do Vendedor - Limite pela Media]]. O "⏳" do texto abaixo é a história da escolha; ela vale como está. O modo média (a [[D-645 - O limite do dia pela media de moveis que sai sem configurar caminhao|D-645]]) vale por cima dela enquanto nenhum caminhão estiver liberado.

⏳ Escolhas da 82b ([[SESSAO-82 - Painel do Vendedor - Programacao da Rota]], frentes 6 e 7) a partir do pedido do dono (*"aprovada pela logística → vira reserva com prazo"*), esperando a revisão.

- **Tabela nova, e são duas** ([[D-047 - Regra permanente nenhuma tabela nova se uma existente pode|D-47]]): a programação pede um card de pedido real e o pedido de vaga nasce **antes da venda** — nada existente serve. `plt_vagas` é a **projeção** (o estado, a saída aprovada, a validade, o pedido ligado, o motivo e as sugestões — só o gatilho dos fatos escreve) e `plt_vagas_fatos` é a **história** (só cresce), no padrão da mensagem da véspera ([[Memoria - Modelos Formulas e Possibilidades#M-13|M-13]]). As duas são do **modo espião** (a marca, o guarda e a limpeza).
- **"Aguardando" não segura vaga**; a saída mostra a todos "N pedidos de vaga aguardando", sem dizer de quem. O vendedor **pode pedir acima do limite**, com o aviso na tela.
- **A validade** da reserva sem pedido ligado é um **ajuste geral** (padrão **48 h**), guardado na configuração do tempo da fábrica (uma coluna, sem tabela nova) e mudado em Configurações › Caminhões › Capacidade e vagas por quem define a capacidade.
- **Vencida é calculada na leitura** (sem relógio): a aprovada sem pedido vale até a validade; com pedido ligado vale até o dia; dia passado sem programação = vencida. A vencida não conta na ocupação e não se liga a pedido.
- **A ocupação da saída** = o programado + as reservas que valem (a ligada conta a carga do **pedido**, pela regra única). O pedido ligado a uma reserva **sai dos previstos** da data do Tiny.
- **"Ligar ao pedido do Tiny"** lista os pedidos do vendedor vivos, sem programação, fora da retirada e sem outra reserva; um pedido, uma reserva.
- **Bairro e cidade** do pedido de vaga são escritos pelo vendedor na simulação (a busca de endereço não os devolve) — é o que os outros vendedores veem da reserva.
