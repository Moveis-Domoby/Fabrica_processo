---
id: D-891
aliases: [D-891]
titulo: "O carimbo da bateria do banco vale 12 horas e só no mesmo dia"
tipo: decisao
data: 2026-12-30
status: provisoria
revisa: []
revisada_por: []
complementa: []
area: [processo]
tags: [decisao, area/processo, testes, bateria, provisoria]
---
# D-891 · ⏳ PROVISÓRIA — O carimbo da bateria do banco vale 12 horas e só no mesmo dia (30/12/2026, SESSAO-102)

A bateria do banco verde e completa deixa um **carimbo** na pasta do usuário do Windows (`~/.domoby-bateria/carimbos/`), com a **impressão digital do conteúdo** de tudo o que ela lê (a pasta `supabase/`, a `src/`, a `scripts/`, o esquema da integração, o fluxo do n8n que um bloco lê, os dados de execução que outro lê, `package.json`, o arquivo de versões travadas) e a versão do Node. Pedir a bateria com a mesma impressão digital responde na hora, verde. **Vale 12 horas e só no mesmo dia de Brasília**, porque há teste que usa a data de hoje. Não carimba: o parcial, o interrompido, o rodado com variável de ambiente que a bateria lê, nem a bateria que leu um arquivo que a impressão digital não cobre (o vigia anota cada leitura e o condutor confere no fim). `--de-novo` ignora o carimbo.

**Por quê:** oito baterias em 85 minutos para duas entregas prontas (30/12); a revisão e o publicador repetiam a mesma bateria sobre o mesmo conteúdo. **Desfazer:** apagar a pasta `carimbos` (ou rodar sempre com `--de-novo`); para mudar a validade, a constante `VALIDADE_CARIMBO_MS` do condutor.

Demanda: [[SESSAO-102 - Testes do Banco Um por Vez]] · diário: [[SESSAO-102]] · handoff: [[handoff_2026_12_30_sessao102_testes_do_banco_um_por_vez]] · mapa: [[MOC - Processo de Trabalho]].
