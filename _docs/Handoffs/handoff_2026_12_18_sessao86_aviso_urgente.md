---
titulo: Handoff — 2026-12-18 — SESSAO-86, o aviso urgente para quem remarca a entrega
tipo: handoff
data: 2026-12-18
atualizado: 2026-12-18
tags: [handoff, sessao, area/logistica-rotas, area/meu-painel-chat, area/acesso-usuarios]
---

# 📋 Handoff — 18/12/2026 · SESSAO-86

Demanda: [[SESSAO-86 - Aviso Urgente para Quem Remarca a Entrega]] · diário (o detalhe técnico): [[SESSAO-86]] · feita pela fila do Escritório, sem o dono na conversa. **Nasceu da frente da 82d** (o limite pela média), que mexe na Programação: **só sobe depois da 82d no ar.**

## 1. O que o dono pediu

> **17/12, 03:07** — "essa notificação ficou sem prioridade alguma, vamos colocar uma permissao que seria para logistica de 'Recebe e pode remarcar rota de um pedido com entrega reagendada' e se essa permissao estiver ativa para a pessoa, ela recebe uma notificação de 'urgencia' que fica no canto superior direito da tela até a pessoa confirmar que leu, mesmo que ela logue e deslogue não deve sumir a notificação"

E logo depois: só João Lucas e Guilherme por enquanto; os três casos; o dono sempre tem, e só ele tem um botão de fechar.

## 2. O que foi feito

- **A permissão nova** em Rotas › Programação: "Recebe e pode remarcar rota de um pedido com entrega reagendada" (a partir de Operador; o "tudo" do Admin não a leva). A atualização do banco a dá **só ao João Lucas e ao Guilherme**, por ajuste da pessoa; o dono tem sempre.
- **O aviso urgente:** "Preciso remarcar", "Falar com logística" e o texto depois do lembrete chegam **só** a quem tem a permissão e ao dono (os outros 7 que recebiam deixam de receber). Viram um **cartão vermelho no canto de cima de toda tela** (no celular, a largura toda, logo abaixo da barra), com "Urgente", o título, o texto, a hora, **"Remarcar"** (só no "Preciso remarcar", enquanto o pedido estiver fora da rota), **"Abrir a conversa"** e **"Li"**. Só sai com o "Li" — recarregar, sair e entrar ou abrir em outro aparelho, ele volta. O "Li" tira o cartão de todos os aparelhos da pessoa, ao vivo, e não o dos outros.
- **O "X"** aparece só no cartão do dono; fecha só para ele e não conta como "Li".
- **Vários avisos** empilham (o mais novo em cima; a partir de 4, os 3 mais novos e "mais N"). **"Recolher"** transforma a pilha numa pílula vermelha que continua no canto (não é "Li"); o "Remarcar" recolhe sozinho para não cobrir a Programação.
- **Remarcar:** o botão abre Rotas › Programação › Programar já buscando o pedido. Quem tem a permissão nova põe esse pedido de volta na rota mesmo sem "Pode programar um pedido" — **só esse pedido**; os outros, não. Depois de remarcado, o cartão de quem ainda não leu mostra, ao vivo, "Remarcado para dd/mm por Fulano".
- **No sino**, o urgente aparece com o selo e o toque leva ao cartão; "Marcar todas como lidas" e "Apagar lidas" não o levam — a trava é do banco (nem uma gravação direta lê, fecha ou apaga o urgente). O toque no aviso do "Preciso remarcar" (no sino) abre Programar no pedido.
- **Configurações › Avisos** mostra o aviso como "Sempre ligado", com a explicação na descrição.
- Quem leu e quem fechou, e quando, vão para a Auditoria.

## 3. Como testar, passo a passo

**Antes:** o publicador liga as duas atualizações do banco e sobe o site (seção 6). O teste de verdade é do dono, com um pedido de teste criado pelo Cowork com o OK dele, como em 17/12 — **nunca com o "Enviar teste agora" nem com WhatsApp de verdade**.

1. Configurações › Cargos e permissões › Editar qualquer cargo › procure "remarcar": aparece em Rotas › Programação, "Recebe e pode remarcar rota de um pedido com entrega reagendada" ([print](imagens/sessao86-10-tela-de-cargos-com-a-permissao-nova.png)).
2. Equipe › João Lucas e Guilherme: a permissão aparece como "a mais". Andson, Vinícius e os outros Admins não têm.
3. Com o pedido de teste respondido "Preciso remarcar": João, Guilherme e o dono veem o cartão no canto de cima de qualquer tela ([computador](imagens/sessao86-01-cartoes-empilhados-computador.png), [768](imagens/sessao86-06-tablet-768-super-admin-com-X.png), [375](imagens/sessao86-07-celular-375-joao.png)). Os outros não recebem nada desse aviso.
4. Recarregue, saia e entre, abra em outro aparelho: o cartão continua.
5. Toque em **Remarcar**: abre Programar já com o pedido buscado ([print](imagens/sessao86-02-remarcar-abre-programar-no-pedido.png)); marque, Programar, escolha dia e caminhão. No cartão de quem ainda não leu aparece "Remarcado para dd/mm por Fulano" ([print](imagens/sessao86-04-super-admin-com-X-e-remarcado.png)).
6. Toque em **Li**: o cartão some — também no outro aparelho da mesma pessoa, sem recarregar; o dos outros continua ([print](imagens/sessao86-08-celular-depois-do-Li-recarregado.png)).
7. Como dono: o **X** fecha o cartão só para você; o aviso fica no sino com o selo "Urgente" ([print](imagens/sessao86-05-sino-com-selo-urgente-depois-do-X.png)).
8. No sino: "Marcar todas como lidas" e "Apagar lidas" não tiram o urgente.
9. Configurações › Avisos (como o João): o aviso está "Sempre ligado" ([print](imagens/sessao86-09-configuracoes-avisos-sempre-ligado.png)).

Os prints são da **vitrine com o banco local** (`npx vite --config vite.vitrine86.config.ts --port 5186`, `?eu=joao|dono|adm`): o banco real ainda não tem a atualização. Nos prints 04 e 05 o "X" aparece abaixo do selo — foi corrigido depois (o 06 já mostra o certo, no canto).

## 4. Critérios de aceite

- ✅ A permissão em Rotas › Programação com o nome do dono; João e Guilherme têm, os outros não (bloco do banco + atualização com os dois ids).
- ✅ Os três casos: urgente só para quem tem e para o super admin (bloco: "o Admin comum e a logística de sempre não recebem").
- ✅ O cartão no canto em todas as telas (montado na casca); recarregar/outro aparelho: volta (vitrine e bloco).
- ✅ "Marcar todas" e "Apagar lidas" não tiram o urgente; a gravação direta (tela e chave de serviço) também não — bloco.
- ✅ O "Li" tira de todos os aparelhos dela (sinal no canal dela) e não o dos outros — bloco + vitrine.
- ✅ O "X" só para o super admin; a porta recusa os outros (inclusive o Admin) — bloco.
- ✅ "Remarcar" abre Programar no pedido — vitrine e teste da tela.
- ✅ Só com a permissão nova: programa esse pedido e não outro — bloco (a porta de verdade).
- ✅ Depois de remarcado, o cartão de quem não leu mostra quem e para que dia, ao vivo — bloco + vitrine.
- ✅ Configurações › Avisos: obrigatório para quem tem — print 09 e bloco (a porta recusa desligar).
- ✅ O toque no aviso do sino do "Preciso remarcar" abre Programar no pedido — teste da tela.
- ✅ O catálogo de avisos tem os 43 de antes — bloco.
- ✅ Modo espião: nada sai, o urgente do teste some com o teste — bloco.
- ✅ Interleads falsa; nenhum WhatsApp (só o banco local e o banco de teste).
- ✅ tsc, lint, testes (1721 + 2), build; permissões, espião e varredura verdes; o bloco desta sessão verde na bateria. ⚠️ A bateria principal tem 1 ✘ antigo: o tempo da lista da sessão 79 (358 ms × teto 300), o mesmo que a 82d mediu na main pura — nada daqui toca essa lista.

## 5. Decisões

**Do dono (vigentes):** [[D-680 - A permissao nova Recebe e pode remarcar rota de um pedido com|D-680]] a permissão · [[D-681 - So Joao Lucas e Guilherme tem a permissao de remarcar o super|D-681]] só João e Guilherme · [[D-682 - O aviso urgente fica no canto de cima ate o Li e|D-682]] o cartão até o "Li" · [[D-683 - O aviso urgente vale para os tres casos da resposta do cliente|D-683]] os três casos · [[D-684 - So o super admin tem o X que fecha o aviso urgente|D-684]] o "X" só do dono.

**Provisórias (⏳):** [[D-685 - Remarcar sem poder programar os outros pedidos|D-685]] remarcar sem programar os outros · [[D-686 - Quem recebia os avisos da logistica deixa de receber os tres casos|D-686]] os outros saem do aviso · [[D-687 - O aviso urgente nao se desliga em Configuracoes Avisos|D-687]] não se desliga · [[D-688 - Depois de remarcado o cartao mostra quem remarcou e para que dia|D-688]] "Remarcado para…" · [[D-689 - Avisos urgentes empilhados o mais novo em cima tres e mais N|D-689]] empilhados, "mais N" · [[D-690 - O X do super admin fecha so para ele e nao conta|D-690]] o "X" não é "Li" · [[D-691 - O nivel minimo da permissao de remarcar e Operador|D-691]] Operador · [[D-692 - A urgencia mora ao lado do catalogo de avisos e e copiada|D-692]] a urgência ao lado do catálogo (não numa coluna dele — a bateria quebraria) · [[D-693 - Recolher a pilha de avisos urgentes numa pilula que continua no canto|D-693]] **"Recolher"** (nasceu no teste: a pilha cobria o "Programar") · [[D-694 - O aviso urgente nao se apaga pela tela e a trava pula|D-694]] o urgente não se apaga pela tela.

## 6. O que está no ar e o que não está

**✅ No ar desde 22/12/2026, 23:4x (fila):** banco (as duas atualizações) e site. Antes, tudo só no ramo `sessao-86-aviso-urgente-da-logistica` (nascido da 82d). Nenhuma função do servidor muda.

### Para o publicador — a ordem (só entre 22h e 5h; **só depois da 82d no ar**; senão pare com "esperando a 82d subir")

1. ✅ ligado pela fila em 22/12/2026, 23:4x (junção só no cofre; lint, build, 1798 testes e a bateria inteira do banco verdes, inclusive a medida da 79). Traga a main mais nova para a frente e rode o portão (lint, build, testes, `npm run test:banco`). Conflito não trivial: pare e diga onde. Se a 87 já estiver na main, ela usa `20261218100000` — as desta frente vêm depois.
2. ✅ ligado pela fila em 22/12/2026, 23:4x (43 avisos, `logistica`; os cinco corpos vivos com o mesmo md5 dos de origem; 5850 avisos; João e Guilherme). **Banco, antes (só leitura):**
   - o catálogo de avisos vivo é o da 84: `select count(*) from plt_privado.fn_avisos_catalogo()` = **43** e `select publico from plt_privado.fn_avisos_catalogo() where tipo = 'cliente_aviso_entrega'` = `logistica`. Diferente: **pare**.
   - os corpos vivos batem com os de origem (`pg_get_functiondef`): `public.plt_fn_aviso_entrega_responder` = o da `20261211100000`; `public.plt_fn_programar_entrega` = o da `20261211370000`; `plt_privado.fn_aviso_publico_de` = o da `20261214200000` (com `vagas_logistica`); `plt_privado.fn_aviso_transmitir` = o da `20261014180000`. Diferente: pare.
   - `select count(*) from public.plt_notificacoes` (anote) e `select id, nome from public.plt_usuarios where id in ('280ab52e-aa24-4def-8f93-dee7525ab35c', 'ac679f3b-c1c3-4be2-80be-fa8244a63fb4')` → João Lucas e Guilherme.
3. ✅ ligado pela fila em 22/12/2026, 23:4x. **Banco — ligar, nesta ordem, cada uma sozinha (`--so`):** `20261218110000_plt_86_catalogo.sql` e depois `20261218120000_plt_86_aviso_urgente.sql`.
4. ✅ ligado pela fila em 22/12/2026, 23:4x (tudo bateu: 43/1, `remarcar_entrega` obrigatório, permissão explícita, extra só João e Guilherme, efetiva os dois + o dono, 5850 avisos e 0 urgentes, portas fora do visitante, 2 gatilhos). **Banco, depois (só leitura):**
   - `select count(*), count(*) filter (where tipo = 'mensagem_domingo') from plt_privado.fn_avisos_catalogo()` = 43 e 1; `cliente_aviso_entrega` com `publico = 'remarcar_entrega'` e `obrigatorio = true`.
   - `select codigo, explicita from plt_privado.fn_catalogo() where codigo = 'rotas.programacao.remarcar'` → existe, `true`.
   - `select usuario from public.plt_usuarios where 'rotas.programacao.remarcar' = any (permissoes_extra)` → **só** João Lucas e Guilherme; `select usuario, nivel from public.plt_usuarios where ativo and 'rotas.programacao.remarcar' = any (permissoes_efetivas)` → os dois + o dono.
   - `select count(*) from public.plt_notificacoes` = o de antes, e `count(*) filter (where urgente)` = 0 (os avisos já gravados continuam comuns).
   - as portas novas não são do visitante: `has_function_privilege('anon', 'public.plt_fn_meus_avisos(integer)', 'execute')`, `…plt_fn_aviso_urgente_li(bigint)…` e `…plt_fn_aviso_urgente_fechar(bigint)…` = false; com `authenticated` = true.
   - `select count(*) from pg_trigger where tgname in ('plt_notificacoes_urgente_marca', 'plt_notificacoes_urgente_trava')` = 2.
5. ✅ ligado pela fila em 22/12/2026, 23:4x. **O site**, por último (o sino passa a ler pela porta nova — banco e site juntos, [[Memoria - Migrations Aplicador e Ensaio 1#E-73|E-73]]).
6. **Conferência no ar, sem gerar aviso de verdade:** a tela de cargos com a permissão nova; Configurações › Avisos (como um Admin com a permissão… ou o dono) com o aviso "Sempre ligado"; a Programação abrindo normalmente; o sino abrindo.

### O que muda dado que já existe (com a autorização)

- **A permissão nova para João Lucas e Guilherme**, por ajuste da pessoa — o dono, 17/12/2026: *"por enquanto deixe a permissao ativa apenas para joao lucas e guilherme e para mim sempre terá essa"*. Nenhuma outra pessoa muda.
- **A conta pronta das permissões** é recalculada pela atualização do catálogo (o padrão de toda mudança de catálogo): só a do dono ganha o código novo (super admin = tudo); como a permissão é explícita, nenhum cargo a ganha.
- **Estrutura (sem autorização necessária):** duas colunas novas nos avisos (os já gravados ficam comuns, `urgente = false`), um índice, regras, gatilhos e portas.

## 7. Desempenho

- **Abertura e sino:** nenhuma requisição a mais — a leitura direta do sino virou uma porta (a mesma única requisição), que traz junto os urgentes; o cartão lê o mesmo cache. O "Li", o "X" e a remarcação chegam pelo canal da pessoa (websocket), sem relógio.
- **Ensaio ×100:** a porta do sino com 20 mil avisos da pessoa: **p95 8,8 ms** no bloco sozinho e **33,4 ms** na bateria inteira (teto 50); os urgentes em aberto pelo índice novo, sem varrer a tabela. A primeira versão (um CTE lido duas vezes) dava 76 ms — reescrita.
- **Escrita:** "Li"/"X" = um update por chave primária + um registro; a trava é um gatilho de uma linha.
- **Pacote:** o cartão é pedaço próprio, carregado só quando há urgente em aberto — JS inicial **241,3 KB** (teto 250; com o cartão na abertura dava 251,9).
- Nenhuma dívida nova.

## 8. O cofre

- Demanda, linha na Ordem, diário [[SESSAO-86]], este handoff, 15 decisões (D-680…D-694), as lições [[Memoria - Git Shell e Windows 2#E-460|E-460]], [[Memoria - Banco e SQL 2#E-461|E-461]], [[Memoria - Banco e SQL 2#A-360|A-360]], [[Memoria - Front Telas e React 2#E-462|E-462]], [[Memoria - Front Telas e React 2#A-361|A-361]]; [[PLT - Como Funcionam as Permissoes]] (a permissão e a regra "só esses pedidos"); [[D-202 - OS AVISOS QUE CADA UM RECEBE ESCOLHIDOS EM CONFIGURACOES|D-202]] (a urgência); o bloco no fim de [[Banco - Chat Tarefas Automacoes e Configuracoes]]; `supabase-fabrica-schema.sql`.
- O resumo do verificador está no reporte da fila.

## 9. Ficou pendente

- **Publicar** (seção 6), depois da 82d.
- A pílula "N avisos urgentes" fica por cima das janelas que abrem no meio da tela (ex.: Programar). Não atrapalha o uso; se incomodar, dá para baixá-la de camada.
- Quem só tem a permissão nova (sem "Pode programar") e cobrir o João precisa também ver a Programação — dar pela Equipe.

### Aguardando decisão do dono

As provisórias D-685…D-694 — principalmente o **"Recolher"** (D-693), que não estava no pedido.

### Próximo passo sugerido

O dono testa com um pedido de teste (criado pelo Cowork com o OK dele) os três casos e o "Li"/"X" em dois aparelhos.
