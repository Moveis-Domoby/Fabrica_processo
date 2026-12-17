---
id: D-624
aliases: [D-624]
titulo: "A capacidade dos caminhões e o dia ou a saída fechada"
tipo: decisao
data: 2026-12-14
status: vigente
revisa: []
revisada_por: []
complementa: []
area: [logistica-rotas]
tags: [decisao, area/logistica-rotas]
---
# D-624 · ✅ A capacidade dos caminhões e o dia ou a saída fechada (14/12/2026, SESSAO-82)

**✅ Confirmada pelo dono em 17/12/2026, 01:16** (chat do Cowork, sobre as decisões provisórias do plano do Painel do vendedor): *"J revisei e estou de acordo"*. Registrado na [[SESSAO-82d - Painel do Vendedor - Limite pela Media]]. O "⏳" do texto abaixo é a história da escolha; ela vale como está. O modo média (a [[D-640 - O limite do dia pela media de moveis que sai sem configurar caminhao|D-640]]) vale por cima dela enquanto nenhum caminhão estiver liberado.

⏳ Escolhas da [[SESSAO-82 - Painel do Vendedor - Programacao da Rota]] (o dono: *"por enquanto vamos por volumes com limite por caminhão"*).

- Em `plt_caminhoes` (sem tabela nova, [[D-047 - Regra permanente nenhuma tabela nova se uma existente pode|D-47]]): o **limite por saída** (`carga_limite`, número; a tela pede inteiro), a **unidade** (`carga_unidade`, hoje "volumes"; aceita "m3" para a cubagem), as **saídas por dia** de segunda a sexta e no sábado (domingo nunca) e **"Aparece para os vendedores"** (nasce desligado). Nada nasce preenchido.
- **O dia ou a saída fechada** ganhou uma tabela própria, `plt_saidas_fechadas` (dia; caminhão vazio = todos; saída vazia = o dia inteiro; motivo; reabrir marca a data e a linha fica). **Por que não `plt_rotas_saida`** (avaliado, como a demanda pediu): lá a chave pede caminhão e saída (fechar o dia de todos viraria uma linha por caminhão e saída), o "Sai às" é obrigatório e a porta do "Sai às" **apaga a linha** quando o horário é limpo — o fechamento sumiria junto, e mudar essa porta mexeria na mensagem da véspera.
- Quem mexe: a permissão nova **"definir a capacidade dos caminhões"**, numa aba **Capacidade e vagas** em Configurações › Caminhões (quem só tem ela vê só essa aba).
- A validade da reserva (48 h) fica para a 82b, junto com as reservas.
