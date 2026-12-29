---
id: D-845
aliases: [D-845]
titulo: "Tempos de produção abre com a permissão de qualquer parte, e cada aba segue a dela"
tipo: decisao
data: 2026-12-28
status: provisoria
revisa: []
revisada_por: []
complementa: [D-840, D-227]
area: [tempos-paineis, acesso-usuarios]
tags: [decisao, area/tempos-paineis, area/acesso-usuarios, dashboards, provisoria]
---
# D-845 · ⏳ PROVISÓRIA — Tempos de produção abre com a permissão de qualquer parte, e cada aba segue a dela (28/12/2026, SESSAO-98)

⏳ Escolha da sessão (o pedido pediu para dizer como resolveu), esperando o dono. A tela abre para quem tem a permissão dos tempos de produção, **ou** a da presença (a própria ou a de todos), **ou** a do painel de pessoas — esta última a mais, para quem só via "Pessoas" não perder a lista de execuções. Cada aba some para quem não tem a dela: Dia, Período, Móveis e Montadores pedem a dos tempos; Presença, a da presença; Execuções, a do painel de pessoas; Conferir, como antes. Quem só tem a presença (os operadores) abre direto nela, sem a leitura de abertura dos tempos. Os filtros de cima (setor, pessoa, móvel, período, histórico do Trello) só aparecem nas abas dos tempos; Presença e Execuções têm os filtros delas. Trocar de lado limpa o endereço (as duas partes usam `setor`), e a aba Dia passa a ir escrita no endereço quando se volta a ela, para não refazer a abertura. Nenhuma regra nova no banco: cada porta continua decidindo o que devolve.

**Desfazer:** tirar a permissão do painel de pessoas da lista da tela.

Demanda: [[SESSAO-98 - Dashboards em Tres Telas]] · handoff: [[handoff_2026_12_28_sessao98_dashboards_em_tres_telas]] · diário: [[SESSAO-98]] · mapas: [[MOC - Tempos e Paineis]] · [[MOC - Interface e Navegacao]].
