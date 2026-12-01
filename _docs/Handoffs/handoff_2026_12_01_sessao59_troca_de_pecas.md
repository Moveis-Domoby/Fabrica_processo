---
titulo: Handoff — 2026-12-01 · SESSAO-59 trocar peças entre pedidos, sem voltar ao PCP
tipo: handoff
data: 2026-12-01
atualizado: 2026-12-01
tags: [handoff, sessao, sessao-59, area/kanban-producao, area/pcp, area/expedicao]
---

# 📋 Handoff — 01/12/2026 · SESSAO-59: trocar peças entre pedidos, sem voltar ao PCP

Demanda: [[SESSAO-59 - Troca de Pecas entre Pedidos]] · diário: [[SESSAO-59]] · executada pela fila do Escritório (sem o dono na conversa). Na entrega nada estava aplicado nem publicado. ↪️ **01/12/2026 ~03:00: banco ligado e site publicado pela fila** (autorização do dono de 24/11) — ver a seção 6.

## 1. O que o dono pediu

O suporte (30/11): *"Os pedidos poderiam ser liberados sem necessariamente terem que voltar ao PCP. Poderia ser trocado dentro de limpeza, corte, montagem etc."* O dono (01/12): troca-se o **pedido dono** de duas peças iguais — o urgente fica com a mais adiantada e o outro fica com a que estava com o urgente, **exatamente onde ela está**. Nada muda além do dono de cada peça. Etiqueta física não é problema da plataforma; a troca vale para qualquer peça de pedido.

## 2. O que foi feito

- **Uma opção nova na janela do card:** "Trocar com peça de outro pedido". Para o administrador ela aparece dentro do **Mover**, logo depois do "PCP"; para quem não tem o Mover (o nível logística, ou a peça já pronta em PEDIDOS EM AGUARDO) vira um botão próprio "Trocar com outro pedido". Só aparece para logística, PCP e admin, fora do tablet, e só em peça de pedido que pode trocar.
- **A janela "Trocar com peça de outro pedido":** a pessoa digita o número do outro pedido; aparecem as peças desse móvel nele (k/n, setor · etapa, quem está nela). Uma só já vem marcada; mais de uma, a pessoa escolhe. Antes de confirmar, o resumo: *"O 14030 fica com a peça de PEDIDOS EM AGUARDO (pronta) — entrega prevista 03/12. O 14020 fica com a peça do FITAMENTO · Fitando — entrega prevista 10/12."* Motivo opcional, as três saídas do Tiny quando cabe, e o botão **Trocar**. Os recusados aparecem na própria janela, em português.
- **Na janela "Liberar peça" da Expedição (a do print):** quando o pedido de destino já tem o móvel em produção, no lugar do erro vermelho aparece a oferta: *"O 14030 tem esta peça no FITAMENTO · Fitando. Trocar? A pronta vai para o 14030 e o 14020 fica com a do FITAMENTO · Fitando, sem voltar ao PCP."* Com mais de uma, vem marcada a menos adiantada. Escolhendo trocar, some a pergunta do PCP e o botão vira "Trocar". Com a vaga ainda no PCP, a janela segue igual a hoje.
- **O registro:** a história de cada peça conta a troca ("Trocou de pedido com a peça do pedido 14030: era do 14020 (1/1) e passou a ser do 14030 (1/1) — continua em FITAMENTO · Fitando."); a Auditoria mostra "Trocou o pedido de duas peças iguais"; o sino da logística, do PCP e do admin diz quem trocou e quem ficou com qual (aviso novo em Configurações → Avisos: "Peças trocadas entre pedidos").
- **O que não muda:** setor, etapa, fila, quem está trabalhando, o tempo correndo, pausa, qualidade, etiquetas, anexos, conversa e história ficam com a peça física. Nenhuma peça nasce, nenhuma é arquivada, nenhum pedido volta ao PCP.
- **O tablet** não ganhou botão; o card dele mostra o pedido novo na hora (o aviso ao vivo de sempre).
- Técnico (uma linha): fato novo em cada peça + projeção irmã da do "peça ligada ao pedido", a troca do índice da vaga sem fato falso, duas portas (ler e trocar) — ver o [[SESSAO-59|diário]].

## 3. Como testar, passo a passo

*Depende de ligar a atualização do banco e subir o site (seção 6). Use pedidos de teste ou combine com a fábrica — a troca é real.*

1. Ache dois pedidos com o **mesmo móvel** (mesmo produto, cor e medidas): o A com a peça pronta em PEDIDOS EM AGUARDO e o B com a peça num setor de produção (de preferência com alguém trabalhando nela).
2. Abra o card da peça do B no quadro do setor → **Mover** → **Trocar com peça de outro pedido** (no celular ou para a logística, o botão "Trocar com outro pedido").
3. Digite o número do A. A peça dele aparece já marcada, com "PEDIDOS EM AGUARDO (pronta)" e o resumo de quem fica com qual.
4. Escreva um motivo (opcional) e toque **Trocar**. Deve aparecer "Peças trocadas".
5. Confira: o card no FITAMENTO (ou onde estava) continua no mesmo lugar, com a mesma pessoa e o tempo correndo, mas agora diz "Pedido A"; a peça pronta, na Expedição, agora é do B. O PCP não ganhou nada novo. O sino avisou.
6. Abra "Ver o tempo por etapa e o histórico" de uma das peças: a troca está lá. Em Auditoria, "Trocou o pedido de duas peças iguais".
7. Na Expedição, em **Liberar para outro pedido** de um pedido com peça pronta, digite um pedido que já tem o mesmo móvel em produção: a oferta da troca aparece no lugar do erro. Digite um pedido que ainda espera o móvel no PCP: a janela é a de sempre.
8. Recusas para ver: outra cor/medida, o mesmo pedido, duas prontas, pedido programado que ficaria com a peça menos adiantada (diz "tire-o da programação antes"), peça em ROTAS.

Prints (tela simulada, sem gravar nada): `.escritorio/telas/domoby/sessao-59-troca-de-pecas-entre-pedidos/01…12` — a opção no Mover, a janela com 2 peças, o resumo, o erro na janela, o Tiny, o motivo de não dar, 375 e 768; a oferta na janela de liberar peça, o modo troca, 375 e 768.

## 4. Critérios de aceite

- ✅ **O caso do dono** (A pronta × B no FITAMENTO com alguém fitando): provado na bateria do banco — a peça de A segue em PEDIDOS EM AGUARDO e é do B (1/1); a de B segue no FITAMENTO com a mesma pessoa, a execução e o resto da peça idênticos, e é do A; nenhuma peça nasce/é arquivada; nenhum pedido volta ao PCP; B fica com tudo pronto e A não.
- ✅ **O caso do suporte** (FITAMENTO × LIMPEZA E EMBALAGEM): bateria.
- ✅ **B com 2 iguais:** a lista mostra as duas (a menos adiantada primeiro) e só a escolhida troca (bateria + tela).
- ✅ **Recusas com o motivo:** outra cor, mesmo pedido, pedido entregue, pedido cancelado, peça cancelada, danificada, em ROTAS, no ESTOQUE, as duas prontas, programado com a menos adiantada, quem não tem permissão (bateria).
- ✅ **O mesmo toque duas vezes** = uma troca só; **duas ao mesmo tempo:** a segunda recusa ("acabou de mudar de pedido") — trava em ordem fixa pelo id. A concorrência real (duas conexões) não dá para simular na bateria local; foi provada a recusa da segunda.
- ✅ **O índice único da vaga** não estourou em nenhum caso (inclusive 1/1 ↔ 2/2).
- ✅ **O registro:** a história das duas peças, a Auditoria (registro de atividade) e o sino (bateria).
- ✅ **Janela de liberar peça:** oferta com o móvel em produção; igual a hoje com a vaga no PCP (bateria + testes de tela + prints).
- ✅ **Tiny:** "Pronto para envio" que fica com a peça não pronta mostra as 3 saídas; "Voltar para Preparando envio" põe na fila de saída do Tiny; "Deixar como está" não pede nada; com a ida ao Tiny desligada, explica (bateria + tela).
- ✅ **Prints** no computador, a 375 e a 768 (com respostas simuladas — as portas ainda não existem no banco de produção).

## 5. Decisões (todas ⏳ provisórias, escolha da fila)

- [[D-405 - Troca de pecas so entre pecas de pedido|D-405]] · Só peça de pedido com peça de pedido, do mesmo móvel; reposição, ajuste, cancelada, danificada, ESTOQUE, ROTAS e pós-devolução ficam fora.
- [[D-406 - Quem troca pecas entre pedidos a regua do Liberar peca|D-406]] · Quem troca: a mesma régua do "Liberar peça" (logística, PCP e admin); o PCP já entra por ela.
- [[D-407 - Duas pecas prontas nao trocam entre si|D-407]] · Duas prontas não trocam.
- [[D-408 - Pedido programado nao fica com a peca menos adiantada|D-408]] · Pedido programado não fica com a menos adiantada ("mais adiantada" = pronta, depois a ordem do setor, depois a da etapa).
- [[D-409 - Os tempos ficam com a peca fisica na troca|D-409]] · Os tempos ficam com a peça física; nada é recalculado.
- [[D-410 - Na janela de liberar peca vem marcada a menos adiantada|D-410]] · Na janela de liberar peça vem marcada a menos adiantada.
- Escolhas de tela registradas no diário: o lugar da opção (dentro do Mover, ao lado do PCP, como o dono pediu em 17/11 para o PCP; botão próprio para quem não tem o Mover).

## 6. O que está no ar e o que não está — a ordem de ligar (para o publicador)

> **✅ Ligado pela fila em 01/12/2026, por volta das 03:00 (fora do horário de produção):**
> - **Conferências de antes — ✅ bateram:** o corpo vivo de `fn_recalcular_liberacao`, `plt_fn_liberar_peca_destino` e `fn_avisos_catalogo` era idêntico ao das migrations 20261111010000, 20261105010000 e 20261124120000 (md5 igual; também `fn_liberar_peca_avaliar` e `plt_fn_liberar_peca`, que não são recriadas); as portas novas não existiam; 0 registro `peca_trocada`; o check dos tipos validado e igual à lista da SESSAO-51.
> - **Banco — ✅ ligado pela fila em 01/12/2026 ~03:00:** `20261201100000_plt_troca_de_pecas.sql` aplicada (integração do Tiny intacta: estrutura e linhas idênticas). A `20261116010000` não foi reaplicada (já estava no ar; aqui só mudou um comentário).
> - **Conferências de depois — ✅ bateram:** as duas portas existem, `anon` não executa e `authenticated` executa; `plt_privado.fn_troca_avaliar` sem execute para `authenticated`; o check validado e com `peca_trocada`; `plt_fn_liberar_peca` com a mesma assinatura de 6 argumentos e o mesmo corpo; `fn_liberar_peca_avaliar` intocada; o aviso `pecas_trocadas` no catálogo; os dois gatilhos novos ligados; 0 troca gravada. A conferência do "Liberar peça" como logística não dá para fazer pela consulta do publicador (sem login) — foi lida a regra interna num par real (14020 × 14030, o do print): o liberar responde o mesmo motivo de antes e a troca responde "as duas já estão prontas" (as duas estão em PEDIDOS EM AGUARDO).
> - **Medida da porta de leitura no ar:** ~25 ms por leitura (`explain analyze` em dois pares reais), dentro do orçamento.
> - **Site — ✅ publicado pela fila em 01/12/2026 ~03:05.** A conferência no ar com login (abrir a janela num card real) fica com o dono — o publicador não entra no site.

Na entrega: nada no ar. **Ordem: 1) banco → 2) site.** Nenhuma função do servidor. **A atualização do banco não grava, não muda e não apaga nenhum dado existente** — só estrutura (o tipo de registro novo, funções, gatilhos, o catálogo de avisos que é uma função). Por isso não precisou de autorização do dono para dado.

**Antes (só leitura):**
- o corpo vivo das funções que a atualização recria bate com a última versão das migrations: `select md5(prosrc) from pg_proc where proname in ('fn_recalcular_liberacao','plt_fn_liberar_peca_destino','fn_avisos_catalogo')` — conferir que nenhuma foi mexida à mão depois de 24/11 (comparar com o texto das migrations 20261111010000, 20261105010000, 20261124120000);
- as portas novas ainda não existem: `select to_regprocedure('public.plt_fn_troca_avaliar(bigint,integer)'), to_regprocedure('public.plt_fn_trocar_pecas(bigint,bigint,text,text,text,integer,integer)')` → nulos;
- nenhum registro com o tipo novo: `select count(*) from plt_eventos where tipo = 'peca_trocada'` → 0;
- o check dos tipos de evento validado: `select convalidated from pg_constraint where conname = 'plt_eventos_tipo_check'`.

**Aplicar:** `npm run banco:aplicar -- --confirmar --so 20261201100000_plt_troca_de_pecas.sql` (a mudança na migration da SESSAO-51 é só um comentário no lugar do `validate` — não precisa reaplicar).
- ⚠️ O `validate` do check dos tipos de evento varre a tabela de eventos (só leitura, trava leve) — aplicar fora do horário de produção.

**Depois (só leitura):**
- as portas existem e só quem tem login executa: `select has_function_privilege('anon','public.plt_fn_trocar_pecas(bigint,bigint,text,text,text,integer,integer)','execute')` → falso; o mesmo com `authenticated` → verdadeiro; idem `plt_fn_troca_avaliar(bigint,integer)`; `plt_privado.fn_troca_avaliar` sem execute para `authenticated`;
- o check validado e com `peca_trocada`: `select convalidated, pg_get_constraintdef(oid) like '%peca_trocada%' from pg_constraint where conname='plt_eventos_tipo_check'`;
- o "Liberar peça" de hoje segue igual: `select public.plt_fn_liberar_peca_destino(<peça pronta real>, <pedido que espera o móvel no PCP>)` como logística → `ok: true` e sem a chave `troca`; e `plt_fn_liberar_peca` com a mesma assinatura de 6 argumentos.

**Site:** subir a branch. **Conferência no ar, só leitura:** abrir "Trocar com peça de outro pedido" num card real, digitar um pedido com o mesmo móvel e ver a lista — **sem confirmar. Não troque peças de pedidos reais.**

## 7. Desempenho

- Requisições: a janela da troca lê **1 vez ao abrir** e **1 vez quando o número é achado** (espera parar de digitar); a oferta na janela de liberar peça vem **na mesma leitura** de sempre (0 requisição a mais). Nenhum relógio, nenhum `postgres_changes`; as telas abertas mudam pelo aviso ao vivo que o próprio fato já dispara (quadro de cada setor, PCP, Expedição).
- Portas: a leitura vai por índices existentes — o pedido pelo número (`pedidos (numero desc)`) e as peças dele pelo índice da vaga (`pedido_id`, …). **Não foi feito o ensaio ×100 com `EXPLAIN`** (sem acesso ao banco de verdade na mesa e a bateria local não mediu essa porta) — fica para o publicador medir uma vez no ar (é uma leitura de um pedido; o volume por pedido é pequeno).
- Pacote: a janela da troca é um pedaço próprio (4,97 kB + 3,98 kB), baixado só no clique; o inicial não cresceu de forma relevante.
- Escrita idempotente (chave do toque); a ida ao Tiny vai pela fila de saída que já existe (com tentativas e disjuntor). Nenhuma dívida nova.

## 8. O cofre

Resumo do verificador: ver a seção "Memória e handoff no cofre" do reporte da fila (rodado com `--gerar` e depois sem — zero erro). Notas tocadas: as decisões [[D-405 - Troca de pecas so entre pecas de pedido|D-405]]…[[D-410 - Na janela de liberar peca vem marcada a menos adiantada|D-410]]; lições [[Memoria - Banco e SQL 2#A-269|A-269]], [[Memoria - Regras de Negocio - Producao PCP Estoque e Rotas 3#A-270|A-270]], [[Memoria - Git Shell e Windows 2#E-334|E-334]]; o bloco novo no fim de [[Banco - PCP e Liberacao 3]]; a demanda e a linha na [[000 - ORDEM DAS SESSOES]].

## 9. Ficou pendente

- O banco vivo não foi lido nesta mesa (sem a ligação do banco): o publicador confere o corpo das três funções recriadas antes de aplicar (seção 6).
- O ensaio ×100 da porta de leitura (seção 7).

### Aguardando decisão do dono

- As seis provisórias da seção 5.
- **Ideia para depois:** trocar uma peça de pedido com uma peça de **reposição de estoque** que está em produção (hoje fica fora — ela entra pela liberação de unidades do PCP).

### Próximo passo sugerido

Revisar a janela (prints), ligar o banco fora do horário de produção e subir o site; testar uma troca combinada com a fábrica.
