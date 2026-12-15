---
titulo: Handoff — 2026-12-14 — SESSAO-81 (permissões: os acertos depois da publicação e a limpeza)
tipo: handoff
data: 2026-12-14
atualizado: 2026-12-14
tags: [handoff, sessao, permissoes, limpeza]
---

# 📋 Handoff — 2026-12-14 — SESSAO-81

> Demanda: [[SESSAO-81 - Permissoes os Acertos Depois da Publicacao e a Limpeza]]. Detalhe técnico: [[SESSAO-81]]. **Publicação autorizada pelo dono** (14/12, 04:56), pela porta da fila, **só entre 22h e 5h**.

## 1. O que o dono pediu

Depois da avaliação de antes e depois das permissões (Cowork, 14/12): *"Pode tirar"* (o chat e as sugestões dos tablets) · *"Confirmo, mas pode colocar para joao lucas tambem essa permissao, ele nao pode perder"* · *"Pode avaliar a limpeza agora, nao teremos volta por enquanto, salva num backup aqui na minha maquina"* · *"Nao se preocupe com isso, ele entra quando quiser"* (o Raphael continua Admin) · *"POde mandar pra fila com a permissao de publicar"*.

## 2. O que foi feito

- **Tablets:** as 6 contas de tablet perdem os 7 ajustes de chat e sugestões que a conversão tinha devolvido; ficam só com o cargo. Conta de tablet nova nasce só com o cargo.
- **"Peça pronta na Expedição":** permissão própria ("Recebe o aviso de peça pronta na Expedição", grupo Avisos). Os administradores continuam recebendo; o **João Lucas** passa a receber (ajuste individual, com o motivo na trilha). "Peça entrou no estoque" continua só dos administradores.
- **Segurança:** a marca do modo espião não pode mais ser chamada por quem não está logado; prova na bateria de que nenhuma função nova com privilégio fica aberta ao visitante.
- **Painel de recompra:** quem não pode ver as listas de disparo não vê o seletor de listas nem o histórico de disparos dos clientes, e o botão "Listas" do quadro Clientes some (com ele, "Nova lista" e "Adicionar a uma lista existente") — a tela não pede ao banco o que ele recusaria. Quem pode só uma das duas ações vê só o botão dela (rodada 2 da revisão).
- **A limpeza:** saem da tabela de pessoas o nível antigo, os módulos, a marca de super admin e o "pode ajudar". **Ficam** a marca de aparelho (tablet) e a marca de gestor do setor. Pessoa nova sem cargo é recusada ("Escolha o cargo da pessoa."), menos a conta de aparelho.
- **O cofre em dia:** Ordem das Sessões (74, 75, 76, 76c no ar 14/12; 77 e 78 09/12; 79 10/12; 80 11/12), o mapa de Acesso e Usuários (o modelo novo), o handoff da 76c (site no ar), as decisões confirmadas pelo dono.

## 3. Como testar, passo a passo (depois de no ar)

1. **Tablet:** no tablet da MONTAGEM, digite o PIN do setor. O quadro abre normalmente; arraste um card, digite o seu PIN: o gesto grava. Não aparece chat nem sugestões (nunca apareceram na tela do tablet).
2. **Cargos e permissões:** Configurações › Equipe › ficha de um tablet (se aparecer) ou de qualquer pessoa › aba Permissões › grupo **Avisos**: aparece "Recebe o aviso de peça pronta na Expedição".
3. **João Lucas:** Configurações › Equipe › ficha do João Lucas › Permissões › Avisos: "Recebe o aviso de peça pronta na Expedição" marcado como ajuste dele. Quando uma peça de pedido ficar pronta e entrar na Expedição, o sino dele toca com "Peça pronta na Expedição".
4. **Peça no estoque:** quando uma peça sem dono entrar no ESTOQUE, só os administradores recebem (o João Lucas não).
5. **Painel de recompra:** como você (Admin), Comercial › Painel de recompra: o botão "Listas de Disparo" continua no alto. Para uma pessoa que tenha só o Painel de recompra (sem as listas e sem o dashboard), nem esse botão nem o botão "Listas" do quadro Clientes aparecem, e a tela abre sem erro.
6. **Equipe:** cadastrar uma pessoa nova e trocar o cargo dela funcionam como antes.

Prints (ambiente local): na pasta da mesa da fila, `01-tablet-secc-primeiro-uso-do-pin.png` … `07-painel-recompra-admin-com-seletor.png`.

## 4. Critérios de aceite

- ✅ As 6 contas de tablet sem ajuste individual; chat e sugestões recusam com a frase; o tablet abre e trabalha sem erro (banco das provas + navegador local).
- ✅ João Lucas com o ajuste; quem recebe (João e Admin) e quem não (Administrativo sem a permissão) provados com a peça de verdade chegando à Expedição; "Peça entrou no estoque" igual.
- ✅ Nenhuma função security definer nova executável pelo visitante (prova na bateria).
- ✅ O Painel de recompra abre sem erro, sem o seletor e sem o botão "Listas" para quem não pode ver as listas (navegador local, rede sem nenhuma leitura das listas; testes do site).
- ✅ Bloco B: zero citação às 4 colunas no banco (o guarda do próprio banco e o das permissões), nas funções do servidor e no site (teste novo); cadastrar, trocar cargo, primeiro uso do PIN de um setor e entrar por PIN provados no ambiente local **depois** de apagar. ⚠️ Desvio: a bateria antiga (os blocos de antes da troca) continua montando gente pelas colunas, **só no banco do teste**, pela ponte — ver §9.
- ✅ `conta_tablet` e `lider_do_setor` intactas (prova na bateria).
- ✅ Baterias verdes duas vezes seguidas, lint, tipos, build, `npm test` (1623) e o ×100 sem piora.
- ✅ Catálogo igual nos dois lados; inventário das portas regenerado.
- ✅ O cofre em dia; verificador com zero erro (§8).

## 4b. Desempenho

Nenhuma tela nova; nenhuma porta de leitura nova. O Painel de recompra faz **menos** requisições para quem não vê as listas (2 a menos). O aviso da peça pronta pergunta ao motor a mesma coisa que antes, com outra permissão. JS inicial 175 KB comprimido (≤ 250). ×100 antes × depois desta sessão, no mesmo banco: sem piora (quadro 69→61 ms, PCP 26→24, abertura 15→14; detalhe no diário).

## 5. Decisões

- [[D-618 - Peca pronta na Expedicao tem publico proprio e o Joao Lucas recebe|D-618]] ✅ (dono) — revisa a D-611.
- [[D-619 - A limpeza das colunas antigas o que sai e o que fica|D-619]] ✅ (dono) — fecha a D-545.
- [[D-620 - Quem nasce sem cargo so a conta de aparelho o resto e recusado|D-620]] ⏳ provisória — sem cargo: aparelho vira tablet, o resto é recusado. Desfazer: o gatilho do cadastro volta a escolher um cargo padrão.
- [[D-621 - O Raphael da Interleads continua Admin|D-621]] ✅ (dono).
- Confirmadas pelo dono (14/12, "Confirmo"): D-606, D-607, D-608, D-610, D-612 e D-548, D-615 (mantida). D-611 revisada. Nenhuma outra provisória foi promovida.

## 6. Para o publicador — a ordem de ligar (só 22h–5h)

**Antes (só leitura):**
1. Ninguém usando: `select count(*) from plt_logs_atividade where criado_em > now() - interval '10 minutes'` = 0 (até 3 esperas de 15 min).
2. `select count(*) from listas_disparo where status = 'disparando'` = 0.
3. `select count(*) from plt_usuarios where espiao_sessao is not null or espiao is not null` = 0.
4. Os tablets: `select usuario, permissoes_extra from plt_usuarios where conta_tablet order by 1` (6 linhas; os 7 ajustes ou já vazios — os dois casos servem). O João Lucas: `select (select chave from plt_cargos where id = u.cargo_id), permissoes_extra from plt_usuarios u where id = '280ab52e-aa24-4def-8f93-dee7525ab35c'` = `adm_pcp_logistica`.
5. **O backup novo (obrigatório antes da última atualização):** `select u.id, u.usuario, u.nome, u.ativo, u.papel, u.modulos, u.super_admin, u.conta_tablet, u.pode_auxiliar, coalesce((select jsonb_agg(jsonb_build_object('setor', s.codigo, 'gestor', us.lider_do_setor) order by s.codigo) from plt_usuario_setores us join plt_setores s on s.id = us.setor_id where us.usuario_id = u.id), '[]') as setores from plt_usuarios u order by u.usuario` → gravar em `C:\Users\wccau\Domoby\Domoby - fabrica\_escritorio\backups\permissoes-colunas-antigas-<data>-<hora>-antes-de-apagar.json` (fora do git; **sem CPF, e-mail, telefone, PIN ou senha**). Comparar com `…-2026-12-14-0501.json`: liste quem mudou ou nasceu. **27 contas ou mais, nenhuma vazia — senão não apague.**

**O banco, uma por vez, pelo aplicador da casa, pelo nome do arquivo** (`node supabase/aplicar-migrations.mjs --confirmar --so <arquivo>`):
1. ✅ ligado pela fila em 14/12/2026 22:48 · `20261214100000_plt_81_tablets_sem_chat` (**dado autorizado:** "Pode tirar") → depois: as 6 contas de tablet com `permissoes_extra = '{}'`; `select count(*) from plt_logs_atividade where acao = 'permissoes_da_pessoa' and contexto->>'motivo' like 'SESSAO-81%'` = 6 (ou 0, se já estavam limpas).
2. ✅ ligado pela fila em 14/12/2026 22:48 · `20261214110000_plt_81_catalogo` → `select count(*) from plt_privado.fn_catalogo() where codigo = 'avisos.peca_pronta'` = 1; os Admins com ela na conta pronta: `select count(*) from plt_usuarios where nivel = 'admin' and ativo and not ('avisos.peca_pronta' = any (permissoes_efetivas))` = 0.
3. ✅ ligado pela fila em 14/12/2026 22:48 · `20261214120000_plt_81_peca_pronta` (**dado autorizado:** o João Lucas) → `select publico from plt_privado.fn_avisos_catalogo() where tipo in ('chegada_aguardo','chegada_estoque')` = `peca_pronta`, `admin`; o João com `avisos.peca_pronta` em `permissoes_extra`; `select plt_privado.fn_aviso_publico_de('peca_pronta', '280ab52e-aa24-4def-8f93-dee7525ab35c')` = true.
4. ✅ ligado pela fila em 14/12/2026 22:48 · `20261214130000_plt_81_espiao_marca_fechada` → `select has_function_privilege('anon','public.plt_espiao_marca()','execute')` = false e `has_function_privilege('authenticated', …)` = true.
5. ✅ ligado pela fila em 14/12/2026 22:48 · `20261214140000_plt_81_limpeza_ninguem_le` → `select count(*) from pg_proc where proname in ('fn_converter_pela_reserva','fn_permissoes_de_hoje','fn_regras_de_hoje','fn_reserva_chave','fn_permissoes_da_regra')` = 0.
6. ✅ ligada pela fila em 14/12/2026 22:50, **logo depois** da 7ª (a porta só publica função com o banco inteiro ligado) · **(recomendado aqui) a função `autenticacao`** — ver "A janela" abaixo.
7. ✅ ligado pela fila em 14/12/2026 22:49 (retrato novo: `_escritorio/backups/permissoes-colunas-antigas-2026-12-14-2249-antes-de-apagar.json`, 27 contas, igual ao das 05:01) · `20261214150000_plt_81_limpeza_apaga_colunas` (**apaga dado autorizado:** "Pode avaliar a limpeza agora, nao teremos volta por enquanto, salva num backup aqui na minha maquina") — só com o backup do passo 5 gravado e conferido. **Se ela falhar ("A limpeza parou SEM APAGAR"), pare, não insista.** Depois: `select column_name from information_schema.columns where table_name = 'plt_usuarios' and column_name in ('papel','modulos','super_admin','pode_auxiliar','conta_tablet')` = só `conta_tablet`; `select count(*) from plt_privado.fn_colunas_antigas_citadas()` = 0.

**A janela:** a `autenticacao` nova não grava nenhuma coluna antiga — funciona antes e depois da limpeza. Ligando-a **entre a 5ª e a 6ª atualização** (passo 6), a janela em que a função antiga gravaria uma coluna apagada fica em zero, e a ordem "banco → funções → site" continua valendo para tudo o que a função precisa. Se a porta só aceitar banco inteiro → funções, ligue a `autenticacao` **logo depois** da última, com a conferência "ninguém usando" (o risco de minutos que o Cowork aceitou).

**Funções do servidor:** só a `autenticacao` mudou.

**Site:** por último.

**Depois (só leitura):** as 6 contas de tablet sem ajuste; o João com a permissão; `select usuario, nivel, (select chave from plt_cargos where id = cargo_id), areas from plt_usuarios where ativo order by 1` (ninguém sem nível/cargo/área); o Wallace o único `super_admin`; as 4 colunas não existem; `conta_tablet` e a marca de gestor iguais ao retrato. Com o usuário de teste: entrada, casa, quadro de um setor, PCP, Programação, Equipe e Cargos abrem sem erro no console. **Só olhar.** Os registros da `autenticacao` por alguns minutos: nenhuma chamada com erro.

**⛔ O plano de volta de 14/12 deixou de valer.** Ele devolveria funções que leem as colunas apagadas (o roteiro agora se recusa a rodar). Para devolver as colunas: `C:\Users\wccau\Domoby\Domoby - fabrica\_escritorio\backups\permissoes-colunas-antigas-2026-12-14-0501-restaurar.sql` (e o retrato novo do passo 5) — só com o OK do dono. **Se qualquer conferência falhar depois de ligar: pare**, status `parado`, com o que entrou, o que falhou e esses caminhos.

## 7. O que está no ar e o que não está

✅ **No ar desde 14/12/2026, 22:48–22:50 (fila):** as 6 atualizações do banco (a de 11/12 já estava ligada), a função de login e, em seguida, o site. Conferências de antes e de depois batidas — detalhe no relatório de publicação da fila.

## 8. O cofre

Verificador: **zero erro** (20 avisos, todos de antes: notas de história acima do teto; a nota do banco de usuários passou de 30 KB — ela já estava acima). Notas: a demanda, o diário, as decisões D-618 a D-621 e as confirmadas, as lições [[Memoria - Acesso Seguranca e Credenciais#E-431|E-431]], [[Memoria - Git Shell e Windows 2#E-432|E-432]], [[Memoria - Acesso Seguranca e Credenciais#A-324|A-324]], [[Memoria - Migrations Aplicador e Ensaio 2#A-325|A-325]], [[Memoria - Migrations Aplicador e Ensaio 2#A-326|A-326]], [[Memoria - Migrations Aplicador e Ensaio 2#A-327|A-327]], a nota do banco, o esquema, o mapa, o guia das permissões.

## 9. Ficou pendente

- **O João Lucas não abre Configurações › Avisos** (o cargo dele não tem essa tela): ele recebe o aviso, mas não consegue desligá-lo sozinho. Não inventei tela — decidir se o cargo ganha "abrir a tela de avisos".
- **A lista de conversas do chat não pergunta "pode conversar"**: quem não tem o chat (tablet, entregador) ainda recebe a conversa de avisos da empresa se pedir direto ao banco (a tela não pede). Não mexi: mexer na porta mais usada do chat pede decisão.
- **O botão "Dashboard" do Painel de recompra** aparece para quem não tem o dashboard (a rota manda de volta): antigo, fora do escopo.
- **A bateria antiga** ainda cita as colunas antigas (só no banco do teste, pela ponte): reescrever os ~200 cadastros dela é uma sessão própria.

### Aguardando decisão do dono

- [[D-620 - Quem nasce sem cargo so a conta de aparelho o resto e recusado|D-620]] (provisória).
- Se o cargo "Administrativo de PCP e Logística" deve abrir Configurações › Avisos.
