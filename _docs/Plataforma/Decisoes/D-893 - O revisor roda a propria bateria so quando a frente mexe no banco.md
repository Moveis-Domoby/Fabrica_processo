---
id: D-893
aliases: [D-893]
titulo: "O revisor roda a própria bateria só quando a frente mexe no banco"
tipo: decisao
data: 2026-12-30
status: provisoria
revisa: []
revisada_por: []
complementa: [D-891]
area: [processo]
tags: [decisao, area/processo, testes, fila, provisoria]
---
# D-893 · ⏳ PROVISÓRIA — O revisor roda a própria bateria só quando a frente mexe no banco (30/12/2026, SESSAO-102)

Na fila do Escritório: **se a frente mexe em `supabase/` ou nas permissões**, o revisor roda a própria bateria com `--de-novo` (uma conferência independente onde há risco); **se não mexe, aceita o carimbo**. **O publicador sempre aceita o carimbo que valer** (o mesmo conteúdo, até 12 h, no mesmo dia — [[D-891 - O carimbo da bateria do banco vale 12 horas e so no mesmo dia|D-891]]). O texto pronto para as regras do revisor está no anexo do handoff da SESSAO-102 (o arquivo das regras mora fora do git; o Cowork troca depois da publicação).

**Por quê:** mantém uma segunda bateria independente só onde a mudança é do banco; no resto, o carimbo prova que o conteúdo é o mesmo que já passou. **Desfazer:** o revisor volta a rodar sempre com `--de-novo`.

Demanda: [[SESSAO-102 - Testes do Banco Um por Vez]] · handoff: [[handoff_2026_12_30_sessao102_testes_do_banco_um_por_vez]] · mapa: [[MOC - Processo de Trabalho]].
