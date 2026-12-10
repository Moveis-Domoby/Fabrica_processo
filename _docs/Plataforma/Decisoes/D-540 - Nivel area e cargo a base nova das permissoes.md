---
id: D-540
aliases: [D-540]
titulo: "Nível, área e cargo: a base nova das permissões"
tipo: decisao
data: 2026-12-08
status: vigente
revisa: ["[[D-091 - Tres tipos de usuario da fabrica do comercial e dos dois|D-91]]", "[[D-046 - Uniao das Plataformas o Painel de Recompra vira o modulo|D-46]]", "[[D-147 - A arrumacao para entrar em producao limpa geral PINs curtos|D-147]]", "[[D-052 - Cadastro de ADMIN nao exige setor|D-52]]"]
revisada_por: []
complementa: []
area: [acesso-usuarios]
tags: [decisao, area/acesso-usuarios]
---
# D-540 · Nível, área e cargo: a base nova das permissões (08/12/2026, SESSAO-74) — substitui [[D-091 - Tres tipos de usuario da fabrica do comercial e dos dois|D-91]], [[D-046 - Uniao das Plataformas o Painel de Recompra vira o modulo|D-46]], [[D-147 - A arrumacao para entrar em producao limpa geral PINs curtos|D-147]], [[D-052 - Cadastro de ADMIN nao exige setor|D-52]]

O dono (08/12/2026): *"Agora que a plataforma está crescendo de tamanho, precisamos alterar por completo a lógica de permissões dentro dela. As permissões devem ser modularizadas por tipos, setores, o que cada um/cargo pode fazer dentro do setor […]"*, confirmado com perguntas no Cowork às 23:10.

1. **Cinco níveis**, de cima para baixo: Super admin › Admin › Gestor › Administrativo › Operador.
2. **Áreas da empresa:** Produção, PCP e Pedidos, Logística, Rotas, Loja, Financeiro, Comercial e Administrativo. Loja e Financeiro são **áreas**, não níveis ("Gestor da Loja", "Administrativo Financeiro", "Admin Financeiro"). A lista é editável pelo super admin.
3. **Cargo = nível + área + a lista de permissões marcadas.** Toda pessoa tem um cargo. Os setores continuam sendo **da pessoa**: as ações de produção valem nos setores dela; o "gestor deste setor" é a marca de antes.
4. **Ajuste por pessoa:** além do cargo, marcar ou desmarcar uma permissão só para aquela pessoa — ela ganha o selo "personalizado".
5. **O catálogo** (Área › Tela › Ação, com o nível sugerido) é a fonte única: `src/permissoes/catalogo.ts`, com o espelho no banco. Nível e módulo antigos (papel, módulos, super admin) ficam preenchidos, mas nenhuma regra lê mais deles; saem numa sessão de limpeza (ver [[D-545 - As colunas antigas ficam ate uma sessao de limpeza|D-545]]).

Demanda: [[SESSAO-74 - Permissoes por Nivel Area e Cargo]]. Como funciona por dentro: [[PLT - Como Funcionam as Permissoes]].
