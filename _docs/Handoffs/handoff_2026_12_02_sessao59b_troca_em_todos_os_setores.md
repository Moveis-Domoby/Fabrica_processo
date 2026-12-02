---
titulo: Handoff — 2026-12-02 · SESSAO-59b a troca de peças com botão próprio em todos os setores
tipo: handoff
data: 2026-12-02
atualizado: 2026-12-02
tags: [handoff, sessao, sessao-59, area/kanban-producao, area/expedicao]
---

# 📋 Handoff — 02/12/2026 · SESSAO-59b: a troca de peças com botão próprio, em todos os setores

Continuação da [[SESSAO-59 - Troca de Pecas entre Pedidos]] (handoff [[handoff_2026_12_01_sessao59_troca_de_pecas]]) · diário: [[SESSAO-59#SESSAO-59b|SESSAO-59, seção 59b]] · executada pela fila do Escritório. **✅ Banco ligado pela fila em 02/12/2026 05:08; site publicado em seguida** ↪️ *na entrega: "nada aplicado nem publicado"*.

## 1. O que o dono pediu

02/12, 03:41: *"alguns setores não têm essa coisa de movimentar card, eles são os seguintes: SECC, CNC e FURAÇÃO; por dentro do card desses setores não é possível realizar a troca, vamos colocar para eles também"*. Mais dois acertos da revisão da 59: o texto "do MONTAGEM" e os botões do Tiny ativos com a ida ao Tiny desligada.

**O rumo mudou no começo:** na tela, com o administrador, o card da FURAÇÃO **mostrava o Mover** e a troca estava dentro dele; no SECC e no CNC só havia cards avulsos de lote de corte. O furo era a troca **escondida dentro do Mover**, que esses setores não usam. Pergunta ao dono pelo chat; resposta: *"O mover deve existir para todo tipo de card, seja avulso ou não; o de trocar pedido entra apenas para os cards que são de pedido de fato, com um botão próprio que pára de ser dentro de mover, porém faça isso para TODOS os setores, nenhum deles deve ser exceção."* → [[D-490 - A troca de pecas tem botao proprio em todos os setores fora do Mover|D-490]]. E sobre o Tiny (que pede um ajuste mínimo no banco): *"Pode fazer esse ajuste"*.

## 2. O que foi feito

- **Botão próprio "Trocar com outro pedido"** na janela do card de peça de pedido, ao lado do Mover, em **todos os setores** (SECC, CNC, FITAMENTO, FURAÇÃO, MONTAGEM, LIMPEZA E EMBALAGEM e PEDIDOS EM AGUARDO) — pela regra, sem nome de setor no código. Quem vê: logística, PCP e admin (a régua de antes). A logística e a peça pronta seguem como estavam (já tinham o botão).
- **O Mover não tem mais a troca dentro dele** (nada duplicado) e **não mudou** em mais nada: os mesmos cards (peça e avulso), as mesmas pessoas.
- **Card avulso** (o lote de corte do SECC/CNC) não tem troca — não é de pedido. **Tablet:** continua sem a troca.
- **Texto:** "fica com a peça **em** MONTAGEM · Montando", "**em** PEDIDOS EM AGUARDO (pronta)"; na janela de liberar peça, "tem esta peça **em** FITAMENTO · Fitando … fica com a que está em FITAMENTO". Some "do MONTAGEM" / "do LIMPEZA E EMBALAGEM".
- **Tiny desligado:** na janela da troca, "Voltar para Em aberto (Tiny)" e "Voltar para Preparando envio (Tiny)" ficam apagados, com a mesma explicação da janela de liberar peça; "Deixar como está" segue valendo.
- Técnico (uma linha): a leitura da troca passa a responder também se a ida ao Tiny está ligada — ver o diário e o bloco novo de [[Banco - PCP e Liberacao 3]].

## 3. Como testar, passo a passo

*Depois de ligar a atualização do banco e subir o site (seção 6). Não toque em "Trocar" com pedidos reais.*

1. Entre como administrador. Fábrica → Controle de produção → **FURAÇÃO**. Abra um card de **pedido** (ex.: o Armário Alto do 14027).
2. No alto da janela: **Mover** e, ao lado, **Trocar com outro pedido**.
3. Toque em **Mover**: a lista começa em "PCP" e segue com os setores — **sem** "Trocar com peça de outro pedido". Feche.
4. Toque em **Trocar com outro pedido**: abre a janela; digite um pedido que não tem esse móvel → "O pedido … não tem esse móvel … em produção". Cancele.
5. Repita no **SECC**, no **CNC**, no **FITAMENTO**, na **MONTAGEM** e na **LIMPEZA E EMBALAGEM** num card de pedido: o botão está lá em todos.
6. Abra um **card avulso** (ex.: "Lote 01 - Mini Marcenaria" no CNC): o Mover aparece; o botão de trocar não.
7. Entre com um usuário **operador**: o botão de trocar não aparece em setor nenhum. No **modo tablet**, também não.
8. Com dois pedidos do mesmo móvel, a lista mostra a peça e o resumo diz "fica com a peça **em** …".
9. Com "Entregue vai ao Tiny" desligado (Configurações → Caminhões) e um pedido "Pronto para envio" que ficaria com a peça não pronta: os dois botões do Tiny aparecem apagados, com a explicação.

Prints (pasta da sala `.escritorio/telas/domoby/sessao-59b-troca-em-secc-cnc-furacao/`): `00-*` (antes: o Mover com a troca dentro, os quadros de SECC/CNC/FURAÇÃO), `01`–`04` (FURAÇÃO real: botão, Mover sem a troca, janela, recusa), `05`–`06` (LIMPEZA real), `10-secc|cnc|furacao-computador|768|375` (a janela do card; SECC e CNC com o rótulo do setor trocado só no navegador, porque hoje não há peça de pedido lá), `11` (janela da troca no celular), `12` (simulado: candidata, texto "em", Tiny apagado).

## 4. Critérios de aceite

- ✅ **Admin, card de pedido em SECC, CNC e FURAÇÃO mostra "Trocar com outro pedido" e abre a janela** — FURAÇÃO na tela com dado real; SECC e CNC na tela com o rótulo simulado (não há peça de pedido lá hoje) + testes de tela dos 6 setores.
- ✅ **Setores com o Mover: sem botão duplicado** — ↪️ pela resposta do dono, a troca saiu do Mover e o botão próprio vale para todos; nenhum lugar tem as duas (teste + print 02).
- ✅ **Logística e peça pronta seguem como hoje** (o botão próprio de sempre — teste).
- ✅ **Quem não pode trocar não vê o botão** (operador, líder sem acesso, tablet — testes).
- ✅ **Sem "do MONTAGEM"/"do LIMPEZA E EMBALAGEM"** (testes + print 12).
- ✅ **Tiny desligado: botões apagados com o porquê** (teste + print 12 simulado; no ar depende da atualização do banco).
- ✅ **Testes de tela** "botão próprio em todo setor" e "nada dentro do Mover" — ↪️ o par pedido ("sem Mover → botão / com Mover → dentro") virou "sempre botão próprio, nunca dentro do Mover" pela resposta do dono.
- ✅ **Prints** computador, 768 e 375 de SECC, CNC e FURAÇÃO.

## 5. Decisões

- [[D-490 - A troca de pecas tem botao proprio em todos os setores fora do Mover|D-490]] · **vigente (o dono decidiu no chat)** — botão próprio em todos os setores, fora do Mover; o Mover não muda. Desfazer: voltar a condição do botão e a opção no Mover.
- As seis provisórias da 59 seguem como estão.
- Agrupamento no SECC/CNC: não achei risco (o corte lá é por card avulso de lote, sem pedido; o "montar juntos" fica com a peça física; a contagem de cada pedido é recalculada pela própria troca) — detalhe no diário.

## 6. O que está no ar e o que não está — a ordem de ligar (para o publicador)

> **✅ Ligado pela fila em 02/12/2026, 05:08:**
> - **Conferências de antes — ✅ bateram:** o corpo vivo de `plt_fn_troca_avaliar` era idêntico ao da `20261201100000` (md5 igual, 388 caracteres — ninguém mexeu à mão); a função existia, `anon` sem execução e `authenticated` com; `fn_tiny_entrega_desde` e `fn_troca_avaliar` (privadas) existem; 0 registro `peca_trocada`.
> - **Banco — ✅ ligado pela fila em 02/12/2026 05:08:** `20261202100000_plt_troca_tiny_ligado.sql` aplicada (integração do Tiny intacta: estrutura e linhas idênticas). Nenhum dado gravado, mudado ou apagado.
> - **Conferências de depois — ✅ bateram:** a definição tem `tiny_ligado`; `anon` não executa, `authenticated` executa; continua `security definer` e `stable`; 0 registro `peca_trocada` (o mesmo de antes).
> - **Funções do servidor:** nenhuma.
> - **Site — ✅ publicado pela fila em 02/12/2026, logo depois do banco** (só os 3 commits da 59b + o do registro da publicação). A conferência no ar com login fica com o dono — o publicador não entra no site.

Na entrega: **nada no ar**. Ordem: **1) banco → 2) site.** Nenhuma função do servidor. (O site novo funciona também com o banco antigo — sem a resposta nova ele trata o Tiny como ligado, como hoje; mas suba o banco primeiro.)

**A atualização do banco não grava, não muda e não apaga dado nenhum** — só recria uma função de leitura (mesmo nome, mesmos argumentos, mesma permissão) para devolver uma informação a mais. O dono autorizou o ajuste no chat da sala em 02/12 ("Pode fazer esse ajuste").

**Antes (só leitura):**
- o corpo vivo da porta bate com a 59: `select md5(prosrc) from pg_proc where oid = 'public.plt_fn_troca_avaliar(bigint,integer)'::regprocedure` — comparar com o corpo da seção 6 de `20261201100000_plt_troca_de_pecas.sql` (ninguém mexeu à mão depois de 01/12);
- `select public.plt_fn_troca_avaliar(...)` não é para chamar como publicador (pede login) — basta conferir que `select to_regprocedure('public.plt_fn_troca_avaliar(bigint,integer)')` não é nulo.

**Aplicar:** `npm run banco:aplicar -- --confirmar --so 20261202100000_plt_troca_tiny_ligado.sql` (leve; pode ser em horário de produção — só troca o corpo de uma função de leitura).

**Depois (só leitura):**
- `select pg_get_functiondef('public.plt_fn_troca_avaliar(bigint,integer)'::regprocedure) like '%tiny_ligado%'` → verdadeiro;
- `select has_function_privilege('anon','public.plt_fn_troca_avaliar(bigint,integer)','execute')` → falso; o mesmo com `authenticated` → verdadeiro;
- `select count(*) from plt_eventos where tipo = 'peca_trocada'` → o mesmo número de antes (nada gravado).

**Site:** ⚠️ rode `conferir` e veja que entram **só os commits desta frente** (SESSAO-59b). Qualquer commit do chat novo (60–67) ou de outra frente → **não suba**. Depois, `site`.
**Conferência no ar:** abrir um card de pedido na FURAÇÃO e ver os dois botões; abrir a troca e digitar um número — **sem confirmar**.

## 7. Desempenho

- Requisições: iguais às da 59 — a janela da troca lê 1 vez ao abrir e 1 quando o número é achado; o botão novo não lê nada (só abre a janela no clique). Nenhum relógio, nenhum `postgres_changes`.
- Porta: a leitura ganhou uma consulta de uma linha (a configuração das Rotas, por código) — custo desprezível perto dos ~25 ms medidos na 59.
- Pacote: igual (janela da troca 5,00 kB em pedaço próprio; inicial 122,13 kB comprimido). Nenhuma dívida nova.

## 8. O cofre

Verificador: ver a seção "Memória e handoff no cofre" do reporte da fila (`--gerar` e depois sem — zero erro). Notas tocadas: [[D-490 - A troca de pecas tem botao proprio em todos os setores fora do Mover|D-490]] (nova); lição [[Memoria - Processo de Sessao Cofre e Dono#E-386|E-386]] (a premissa do pedido não batia com a tela); bloco novo no fim de [[Banco - PCP e Liberacao 3]]; a seção 59b do diário; a linha na [[000 - ORDEM DAS SESSOES]] e em [[MOC - Sessoes e Handoffs]].

## 9. Ficou pendente

- Ver na tela, com o dono, um card de pedido **real** no SECC e no CNC (hoje não há nenhum).
- A troca com candidata real e o Tiny apagado só foram vistos com resposta simulada (não havia par de pedidos com o mesmo móvel em produção; o banco vivo ainda não manda a informação do Tiny).

### Aguardando decisão do dono

- Nada novo. As seis provisórias da 59 seguem.

### Próximo passo sugerido

Ligar o banco e subir o site; abrir um card de pedido em cada setor e conferir o botão.
