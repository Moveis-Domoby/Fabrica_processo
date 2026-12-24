---
id: D-734
aliases: [D-734]
titulo: "Um método só de medir o JS inicial: o do index.html, com gzip 9"
tipo: decisao
data: 2026-12-23
status: provisoria
revisa: []
revisada_por: []
complementa: [D-733]
area: [publicacao-infra, interface]
tags: [decisao, area/publicacao-infra, provisoria, desempenho, pacote-inicial]
---
# D-734 · ⏳ PROVISÓRIA — Um método só de medir o JS inicial: o do index.html, com gzip 9 (23/12/2026, SESSAO-90)

⏳ Escolha do pedido da SESSAO-90, esperando o dono. O JS inicial é o que o navegador baixa ao abrir: o script de entrada e os `modulepreload` do `index.html` montado, cada arquivo comprimido com **gzip nível 9**. O portão da montagem e o roteiro `npm run medir:inicial` usam o mesmo arquivo (`vite-pacote-inicial.ts`), então dão o mesmo número. Antes havia dois (a entrada e o que ela importa, gzip 6: 242,8 KB; o `index.html`, gzip 9: 250,0 KB — a lição [[Memoria - Desempenho e Tempo Real#A-372|A-372]]). Comparar sessões só com este método, na mesma máquina e com as variáveis públicas preenchidas.

Demanda: [[SESSAO-90 - Dieta do Pacote Inicial]] · handoff: [[handoff_2026_12_23_sessao90_dieta_do_pacote_inicial]] · diário: [[SESSAO-90]] · lei: [[PLT - Lei de Desempenho e Escala]] §9 · mapa: [[MOC - Publicacao e Infra]].
