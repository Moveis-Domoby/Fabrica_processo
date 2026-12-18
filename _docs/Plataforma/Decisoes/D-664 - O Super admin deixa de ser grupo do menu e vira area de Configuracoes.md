---
id: D-664
aliases: [D-664]
titulo: "O Super admin deixa de ser grupo do menu e vira uma área de Configurações, só para o dono"
tipo: decisao
data: 2026-12-18
status: vigente
revisa: ["[[D-100 - O Painel admin vira Configuracoes nasce o Painel super admin|D-100]]"]
revisada_por: []
complementa: []
area: [interface, acesso-usuarios]
tags: [decisao, area/interface, area/acesso-usuarios]
---
# D-664 · ✅ O Super admin deixa de ser grupo do menu e vira uma área de Configurações, só para o dono (18/12/2026, SESSAO-87)

✅ Decisão do dono, registrada pela SESSAO-87 (fila do Escritório).

Decisão do dono (aprovada com o mapa ao mandar para a fila, 18/12, 02:39). Automações, Auditoria e Modo espião saem do grupo próprio do menu e viram a área "Super admin" de Configurações, com o rótulo discreto "Só você vê". Cada uma continua com a permissão dela (hoje, só o dono tem). Os endereços passam a ser `/configuracoes/automacoes`, `/configuracoes/auditoria` e `/configuracoes/modo-espiao`; os antigos `/super-admin/*` redirecionam.

Revisa [[D-100 - O Painel admin vira Configuracoes nasce o Painel super admin|D-100]] só no lugar das telas do dono: o resto dela continua.

Demanda: [[SESSAO-87 - Configuracoes por Area e Integracoes]].
