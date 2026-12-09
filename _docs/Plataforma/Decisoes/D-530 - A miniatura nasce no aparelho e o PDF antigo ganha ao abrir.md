---
id: D-530
aliases: [D-530]
titulo: "A miniatura nasce no aparelho; o PDF antigo ganha a dele na primeira vez que alguém abre"
tipo: decisao
data: 2026-12-08
status: provisoria
revisa: []
revisada_por: []
complementa: []
area: [kanban-producao]
tags: [decisao, area/kanban-producao, provisoria, anexos]
---
# D-530 · ⏳ PROVISÓRIA — A miniatura nasce no aparelho; o PDF antigo ganha a dele na primeira vez que alguém abre (08/12/2026, SESSAO-73)

- **No envio:** imagem e página 1 do PDF viram miniatura de 480 px no lado maior (medido: 12–16 KB) e a prévia borrada. Se falhar, o anexo entra sem ela.
- **PDF antigo:** mostra o quadro "PDF" com o nome; quando alguém o abre, a página 1 vira a miniatura e o quadro de todos muda ao vivo. Não se gera ao mostrar o quadro: na vitrine o quadro de PDF ficou legível, e são poucos.
- **Imagem antiga:** usa o original. **Word, ODT, HEIC:** quadro com o tipo e o nome; no visualizador, Baixar e Abrir em uma nova guia.
- **Dependência nova (autorizada na demanda):** `pdfjs-dist`, montagem "legacy" (tablets com navegador mais velho), só baixada ao abrir ou anexar um PDF.

Demanda: [[SESSAO-73 - Capa com a Previa do Anexo nos Cards]].
