---
id: D-708
aliases: [D-708]
titulo: "Os tetos do pacote e o limite de 20 envios por minuto"
tipo: decisao
data: 2026-12-22
status: provisoria
revisa: []
revisada_por: []
complementa: []
area: [produtos]
tags: [decisao, area/produtos, provisoria, factory]
---
# D-708 · ⏳ PROVISÓRIA — Os tetos do pacote e o limite de 20 envios por minuto (22/12/2026, SESSAO-88)

⏳ Escolha da SESSAO-88 a partir do pedido do dono (22/12/2026), esperando a confirmação dele.

Tetos: **4 MB por pacote, 2.000 peças, 3 MB de forma 3D, 300 KB de foto** (e 100 KB de ficha de transporte, 500 usinagens por peça). Limite de **20 envios por minuto por chave** (todo envio conta, inclusive os recusados) → 429 com quantos segundos esperar.

**Por quê 20:** a biblioteca de 69 modelos sobe inteira em ~4 minutos; um FACTORY desgovernado não passa de ~80 MB por minuto no pior caso (e o repetido não grava nada), o que protege o plano gratuito (500 MB de banco, 1 GB de arquivos). O contador é o próprio registro das chamadas — sem tabela nova.

Demanda: [[SESSAO-88 - Produtos - Pacote do Movel e Porta do Factory]] · handoff: [[handoff_2026_12_22_sessao88_produtos_pacote_do_movel]] · contrato: [[PLT - Pacote do Movel (contrato com o Factory)]].
