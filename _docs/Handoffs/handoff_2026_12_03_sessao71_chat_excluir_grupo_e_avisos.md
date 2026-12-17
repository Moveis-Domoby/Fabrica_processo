---
titulo: Handoff — 2026-12-03 — SESSAO-71 · Chat 2.0, excluir grupo e avisos de 5 s
tipo: handoff
data: 2026-12-03
atualizado: 2026-12-03
tags: [handoff, sessao, sessao-71, chat, area/chat]
---

# 📋 Handoff — 03/12/2026 — SESSAO-71 · Chat 2.0: excluir grupo e avisos que somem em 5 s

Demanda: [[SESSAO-71 - Chat 2.0 - Excluir Grupo e Avisos de 5 Segundos]] · diário (o detalhe técnico): [[SESSAO-71]] · portão: [[SESSAO-71 - Portao de qualidade]]. Branch `sessao-71-chat-excluir-grupo-e-avisos` (da `sessao-69-chat-correcoes-do-teste`, `0c38fcb`). **Nada aplicado nem publicado por esta sessão.**

## 1. O que o dono pediu

03/12 04:22: excluir grupo para quem criou (todos saem; o grupo fica na lista de cada um até a pessoa apagar; depois de excluído ninguém interage nem tem acesso); grupos vazios só para o super admin, num filtro à parte, inclusive os em que ele não estava. E os avisos do canto ("Você saiu do grupo") sumindo em 5 s.

## 2. O que foi feito

- **Excluir grupo:** em **Dados do grupo**, uma **área de perigo** no fim, com "Excluir grupo" (ou "Excluir canal") — só para quem criou; nunca no canal obrigatório nem no Avisos gerais. Confirmação com o texto do pedido. O banco confere quem criou (não só a tela), encerra a chamada aberta, tira todo mundo e cada um fica com o grupo na lista; avisa ao vivo; grava na trilha de atividade sem conteúdo ([[D-519 - Excluir grupo so quem criou a marca e a lista de cada um|D-519]]).
- **Depois de excluído:** nenhuma mensagem nova entra (nem pela maquinaria), ninguém entra, ninguém lê mensagens, mídia, membros nem arquivos — provado com o papel de ex-membro no banco e na regra do armário.
- **Na lista de quem estava:** o grupo fica apagado, com "Grupo excluído"; ao abrir, só *"Este grupo foi excluído por <criador> em <data>."* e **"Apagar da minha lista"** (também no menu da conversa, com confirmação). Leitura provisória do "nem ter acesso" no topo das decisões: [[D-518 - Grupo excluido quem estava ve so o aviso e o apagar|D-518]].
- **A pasta "Grupos excluídos"** (só o super admin): uma linha logo abaixo de "Arquivadas". Dentro, os grupos vazios (excluídos que todos apagaram, ou em que todos saíram), 7 por vez; abrir mostra **só para ler** as mensagens, a mídia e, nos dados, quem criou, quem excluiu e quando e quem estava; cada abertura vai para a trilha. O admin comum não vê ([[D-520 - Grupos excluidos a pasta do super admin so leitura|D-520]]).
- **Avisos de 5 s:** todos os avisos de canto da plataforma somem em 5 s; com o mouse em cima ou o foco dentro, esperam, e retomam de onde pararam; o X fecha na hora ([[D-521 - Todo aviso de canto some em 5 segundos|D-521]]). Avisos presos de propósito (com "Desfazer"): **nenhum** existia.

## 3. Como testar, passo a passo (depois de publicado)

1. Crie um grupo de teste com uma pessoa. Abra **Dados do grupo** e role até o fim: aparece **Área de perigo → Excluir grupo**. Com a outra pessoa, no mesmo grupo, o botão **não** aparece.
2. Clique em **Excluir grupo**: a janela diz "Excluir o grupo "…"? Todos saem do grupo…" com **Cancelar** e **Excluir grupo**. Confirme: o aviso verde "Grupo excluído" some sozinho em 5 s; a conversa vira o aviso "Este grupo foi excluído por <o seu nome> em …" (o nome de quem excluiu, também para quem excluiu).
3. Na tela da outra pessoa (aberta ao mesmo tempo): a conversa troca na hora para o aviso, a caixa de escrever some e a lista mostra o grupo apagado com "Grupo excluído".
4. A outra pessoa toca **Apagar da minha lista** → confirma → o grupo some só da lista dela. Você faz o mesmo: agora ninguém tem o grupo.
5. Como você (super admin), na lista "Todas", toque **Grupos excluídos**: o grupo de teste está lá ("Excluído por … em …"). Abra: as mensagens aparecem, sem caixa de escrever, sem menu nas mensagens; em "Dados do grupo", quem criou, quem excluiu e quem estava. O grupo de teste antigo (vazio) também aparece aí — é esperado.
6. Com um administrador que não é super admin: a linha "Grupos excluídos" não aparece.
7. Qualquer aviso verde/amarelo no canto: some em 5 s; passe o mouse em cima e ele espera.

Prints: `C:\Users\wccau\.escritorio\telas\domoby\sessao-71-chat-excluir-grupo-e-avisos\` (lista 01, grupo excluído 02, membro sem a área de perigo 03, excluído ao vivo 04, área de perigo 05, confirmação 06, depois de excluir + aviso 07, apagar da lista 08, aviso pausado 09, super admin 10–13, admin comum 14; 375/768/1920 claro e grafite 20–23).

## 4. Critérios de aceite

Todos ✅ — prova e número de cada um no [[SESSAO-71 - Portao de qualidade|portão]]. O que **não** se viu de verdade: duas pessoas reais em dois navegadores com o banco de verdade (a vitrine simula o aviso ao vivo; o banco foi provado na bateria com papel simulado), e o Opera do dono (Chromium igual).

## 5. Decisões

Provisórias (o dono confirma ou troca): **[[D-518 - Grupo excluido quem estava ve so o aviso e o apagar|D-518]] (topo — "nem ter acesso" = só o aviso e o apagar, sem histórico; trocar para histórico só de leitura é pequeno: a regra de participação do banco + a tela)** · [[D-519 - Excluir grupo so quem criou a marca e a lista de cada um|D-519]] · [[D-520 - Grupos excluidos a pasta do super admin so leitura|D-520]] · [[D-521 - Todo aviso de canto some em 5 segundos|D-521]].

## 6. A ordem de ligar (para o publicador)

1. **Condições do pedido:** a 69 publicada **e** a 70 publicada (`estado=publicado` nos dois `.status`); antes das 06:00 de Brasília (ou o "pode publicar" do dono); review `APROVADO`; portão verde; `atualizar` + lint, build com o orçamento, `npm test`, `npm run test:banco` 2×.
   - ⚠️ **Ao atualizar com a main (a 70 já está lá):** o código, as atualizações do banco e o roteiro da bateria juntam **sozinhos** (provado juntando de teste numa pasta temporária, sem gravar). Os conflitos de verdade são **7 notas do cofre**, todos de "as duas sessões acrescentaram uma linha no mesmo lugar":
     - o mapa do chat e a ordem das sessões → manter as duas linhas (70 antes, 71 depois);
     - a nota do banco do chat → manter os dois blocos (o da 70 antes);
     - o esquema anotado (`supabase-fabrica-schema.sql`) → a 70 fica como **29** e esta vira **30**; **sem marcador de conflito sobrando** — a bateria carrega esse arquivo;
     - os três índices gerados (decisões, lições, esquema do banco) → pegar qualquer lado e rodar `node scripts/cofre/verificar.mjs --gerar` (eles se refazem).
   - Na junção de teste (resolvida assim): **JS inicial 239,4 KB** (teto 240) e `npm run test:banco` **3.046 ✔ / 0 ✘, TUDO VERDE** — com a porta da 70 presente, o bloco desta sessão provou "ex-membro: responder a um evento — recusado".
2. ✅ ligado pela fila em 04/12/2026 05:50 (antes: 0 arquivadas, porta ausente; depois: portas e 2 colunas presentes, 0 arquivadas, a porta das mensagens da 70 intacta). **Banco — só a `20261203120000_plt_chat_excluir_grupo.sql`**, depois da `20261203110000` (70).
   - Antes (leitura): `select count(*) from public.plt_chat_conversas where arquivada_em is not null` → esperado **0** (a coluna estava sem uso; se der mais que 0, **pare e avise**). `select to_regprocedure('public.plt_fn_chat_excluir_grupo(bigint)')` → nulo.
   - **Dados:** nenhum. Só estrutura e funções: duas colunas novas (nulas/falsas, sem reescrever tabela), índices, um gatilho, regras e portas. Nenhuma linha existente é gravada, mudada ou apagada — autorização de dado não é necessária.
   - Depois (leitura): `select to_regprocedure('public.plt_fn_chat_excluir_grupo(bigint)') is not null, to_regprocedure('public.plt_fn_chat_vazia_mensagens(bigint,bigint,integer)') is not null` → `true, true`; `select column_name from information_schema.columns where table_name in ('plt_chat_conversas','plt_chat_participantes') and column_name in ('excluida_por','excluida_na_lista')` → 2 linhas; a mesma contagem do "antes" continua **0**; `select prosrc ~ 'fn_chat_extras_do_tipo' from pg_proc where proname = 'plt_fn_chat_mensagens_v2'` → `true` (a porta das mensagens da 70 continua lá — esta não a recria).
3. ✅ conferido pela fila em 04/12/2026 05:51 (varredura 0 linhas; nenhuma regra do armário cita função sem permissão). **Conferência pós-banco OBRIGATÓRIA** (só leitura): (a) a varredura das funções de regra → **0 linhas** (a consulta está no handoff da 69, §6, e em `supabase/testes/blocos/sessao-69-permissoes.mjs`); (b) a leitura de `storage.objects` como `authenticated` responde sem erro (o roteiro da 69). Erro em qualquer uma → **não suba o site** e avise.
4. **Funções do servidor:** nenhuma mudou.
5. ✅ site enviado pela fila em 04/12/2026 ~05:55. **Site:** logo depois. A tela de entrada abre sem erro no console.

## 7. Desempenho

- Requisições: excluir = 1; apagar da lista = 1; abrir o grupo excluído = **0** (nada é pedido); a pasta = 1 por página de 7; abrir um vazio = 1 (as mensagens, que gravam a trilha); os dados dele = 1 no clique. O aviso ao vivo troca o cache no lugar (sem reler). Nenhum relógio buscando dado.
- Banco ×100 (3.123 conversas, 96.600 mensagens; mediana/p90): lista "Todas" 32,7/39,7 ms (antes 26,8/31,2 — os 100 excluídos a mais na lista), pasta dos vazios 32,6/37,5, página seguinte 33,4/38,7, excluir 3,7/4,9, apagar 1,9/2,8, ler o vazio 3,6/9,5, regra do armário ≤ 1,1. Todas ≤ 50 ms.
- JS inicial **238,2 → 239,3 KB** (teto 240). Pedaços: painel da conversa 31,97 → 33,50 KB (o modo só leitura e o aviso do excluído), dados do grupo 7,49 → 6,74, dados do vazio 1,63 (novo, só no clique do super admin).

## 8. O cofre

Verificador (`--gerar` e depois a verificação): **✅ zero erro** (13 avisos, todos de notas antigas: tetos de handoffs de novembro, índices grandes, citações como texto e um id pulado); camada 1 em 31,7 de 40 KB; 878 notas, 0 ligação quebrada em nota viva. Notas: as 4 decisões; lições [[Memoria - Migrations Aplicador e Ensaio 2#E-396|E-396]], [[Memoria - Front Telas e React 2#E-397|E-397]], [[Memoria - Banco e SQL 2#A-301|A-301]]; bloco novo em [[Banco - Chat 2.0]]; o esquema anotado; mapa da área e ordem das sessões. Bateria: 2.950 ✔ / 0 ✘ nas duas rodadas; testes 169 arquivos · 1.272 verdes nas duas.

## 9. Ficou pendente

- **Apagar de vez e restaurar** um grupo vazio: não foi pedido — próximo passo possível.
- **Canais de avisos criados antes** não têm "quem criou" guardado → ninguém os exclui pela tela (o dono decide se quer outra regra).
- A porta "responder ao evento" (SESSAO-70) não existe neste ramo: o teste dela no grupo excluído não roda aqui. Ela confere participação como as outras — o bloco da bateria desta sessão a testa sozinho quando as duas estiverem juntas (se a porta existir).
- Contraste do tema grafite (anterior): o texto suave sobre o cinza fica em 4,18:1 — as coisas novas desta sessão usam o texto normal.

### Aguardando decisão do dono

As 4 provisórias, sobretudo a leitura do "nem ter acesso".

### Próximo passo sugerido

Publicar depois da 69 e da 70; o dono refaz o teste (passos 1 a 7) com duas pessoas.
