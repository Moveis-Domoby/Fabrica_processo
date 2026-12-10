---
id: D-91
aliases: [D-91, D-091]
titulo: "Três tipos de usuário — da fábrica, do comercial e dos dois — com permissões bem definidas; o dashboard do Comercial fica no Comercial"
tipo: decisao
data: 2026-10-01
status: vigente
revisa: []
revisada_por: ["[[D-540 - Nivel area e cargo a base nova das permissoes|D-540]]"]
complementa: ["[[D-046 - Uniao das Plataformas o Painel de Recompra vira o modulo|D-46]]"]
area: [acesso-usuarios]
tags: [decisao, area/acesso-usuarios]
---
# D-91 · Três tipos de usuário — da fábrica, do comercial e dos dois — com permissões bem definidas; o dashboard do Comercial fica no Comercial (01/10/2026) — ↪️ D-46

> [!warning] ↪️ Substituída na parte de acesso pela [[D-540 - Nivel area e cargo a base nova das permissoes|D-540]] (SESSAO-74, 08/12/2026): quem pode o quê agora é o cargo (nível + área + permissões). O resto desta nota continua valendo.

**Decidido (respostas do dono às Q-66 e Q-68, 01/10):**

- Depois do admin, quem ganha o módulo `comercial` é o **usuário do comercial**. A plataforma separa **usuário da fábrica**, **usuário do comercial** e **usuário dos dois**, e as permissões de cada um precisam ser **bem definidas** (o desenho fino nasce numa demanda própria).
- O **dashboard do Comercial fica dentro do Comercial** (`/comercial/dashboard`), por enquanto. Renomear os filhos do pai Dashboards por domínio **não é pendência**.
