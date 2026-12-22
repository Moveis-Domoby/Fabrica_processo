---
id: D-705
aliases: [D-705]
titulo: "O escopo \"modelos\" na chave da API, fechado nos dois sentidos"
tipo: decisao
data: 2026-12-22
status: provisoria
revisa: []
revisada_por: []
complementa: []
area: [produtos]
tags: [decisao, area/produtos, provisoria, factory]
---
# D-705 · ⏳ PROVISÓRIA — O escopo "modelos" na chave da API, fechado nos dois sentidos (22/12/2026, SESSAO-88)

⏳ Escolha da SESSAO-88 a partir do pedido do dono (22/12/2026), esperando a confirmação dele.

A chave da API ganha o escopo **modelos** (a chave do FACTORY): ela **só** manda e consulta modelos. As chaves de leitura e de escrita recebem 403 nas rotas de modelos; a chave de modelos recebe 403 em **todas** as outras rotas, inclusive as de leitura (setores, etapas, cards, automações). A regra antiga ("o que não é leitura exige escrita") deixaria uma chave nova ler setores e cards.

A chave se cria no formulário que já existe (Configurações → API e integrações), com a permissão de hoje. **Quem cria a chave do FACTORY é o dono.**

Demanda: [[SESSAO-88 - Produtos - Pacote do Movel e Porta do Factory]] · handoff: [[handoff_2026_12_22_sessao88_produtos_pacote_do_movel]] · contrato: [[PLT - Pacote do Movel (contrato com o Factory)]].
