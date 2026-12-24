---
titulo: Handoff — 2026-12-23 — SESSAO-91 · "Não avisar" só com motivo
tipo: handoff
data: 2026-12-23
atualizado: 2026-12-23
tags: [handoff, sessao, sessao-91, area/logistica-rotas]
---

# 📋 Handoff — 23/12/2026 — SESSAO-91 · "Não avisar" só com motivo

Demanda: [[SESSAO-91 - Nao Avisar So com Motivo]] · diário: [[SESSAO-91]] · mapa: [[MOC - Logistica e ROTAS]]. Feita pela fila no ramo `sessao-91-nao-avisar-com-motivo` (da main `55833fe`, com a 89 e a 90; na rodada 2, de 24/12, juntada à main `07a0739` — com a 83 no ar e a 95 — sem conflito pendente). **Nada aplicado, nada publicado, nenhuma mensagem enviada.**

## 1. O que o dono pediu

23/12, 21:58: "Preciso de uma opção que quando seja marcado nao avisar, seja informado o motivo de forma obrigatoria". O formato, na resposta logo depois: "Lista + Outro".

## 2. O que foi feito

- **Marcar pede o motivo:** em Rotas › Programação › Já programadas, "Não avisar" abre a janelinha "Por que não avisar o cliente?" com quatro opções — Cliente pediu para não receber mensagem · Entrega já combinada direto com o cliente · Número sem WhatsApp ou errado · Outro (escreve, de 5 a 300 letras). Sem motivo o "Confirmar" não libera; "Cancelar" não marca nada. **O banco também recusa** marcar sem motivo (a porta antiga só desmarca).
- **O motivo aparece onde a marca aparece:** o selo vira "Não avisar · Cliente pediu" (o rótulo curto; no "Outro", o começo do texto). Passar o mouse ou tocar mostra o motivo inteiro, quem marcou e quando. Depois da rodada das 18h15, o selo diz "Não avisado: <motivo>" — o motivo vai junto para o aviso e o fato do "não avisado" e fica guardado mesmo se o pedido sair da rota.
- **Trocar o motivo:** quem pode marcar toca no selo e a janelinha abre preenchida, com o motivo de hoje, quem e quando (só confirma se mudar). Vale antes da rodada; depois dela o selo mostra o que foi junto.
- **Desmarcar ("Avisar o cliente")** não pede motivo; a marca e o motivo saem juntos.
- **Auditoria:** "Marcou um pedido para não avisar o cliente · motivo: …", "Trocou o motivo de não avisar o cliente · motivo: …" (com o anterior no detalhe) e "Voltou a avisar o cliente de um pedido" (com o motivo que havia). O código do motivo fica guardado para contar depois.
- **Os já marcados (12 em 23/12):** continuam marcados, com "Não avisar · motivo não informado"; quem pode marcar toca e informa. Nenhum dado antigo muda.

Detalhe técnico (porta, colunas, a rodada, o selo, a Auditoria): [[SESSAO-91]] e [[Banco - Logistica ROTAS e Entregas 3]].

## 3. Como testar, passo a passo (depois de publicado)

1. Entre como alguém que programa entregas e abra **Rotas › Programação › Já programadas**.
2. Nos pedidos marcados antes (os de 26/12 em diante), o selo diz **"Não avisar · motivo não informado"**. Os de amanhã, se a rodada das 18h15 já correu, dizem **"Não avisado: motivo não informado"**.
3. Num pedido de um dia **depois de amanhã** sem marca, toque em **"Não avisar"**: abre a janelinha com as quatro opções; o "Confirmar" está apagado.
4. Escolha **"Outro"** e escreva "abc": continua apagado, e aparece "pelo menos 5 letras". Escreva um motivo de verdade: libera. (Se não quiser marcar de verdade, toque em **Cancelar** — nada muda.)
5. Marcando, o selo vira **"Não avisar · <motivo>"**; passe o mouse ou toque nele: aparece o motivo inteiro, quem marcou e quando.
6. Toque no selo de novo: a janelinha abre preenchida; troque o motivo e confirme. Em **Super admin › Auditoria**, filtrando ROTAS, aparecem a marcação e a troca, cada uma com o motivo.
7. Toque em **"Avisar o cliente"**: a marca sai sem pedir nada (e aparece na Auditoria).
8. No dia seguinte à rodada, o pedido marcado mostra **"Não avisado: <motivo>"**.

Prints (o site desta mesa, com o banco real, só olhando; nada gravado) em `C:\Users\wccau\.escritorio\telas\domoby\sessao-91-nao-avisar-com-motivo\`: 01 o selo "motivo não informado" · 02 a janelinha · 03 "Outro" curto sem confirmar · 04–05 a 768 · 06–07 a 375 · 08 o selo com motivo e 09 a troca preenchida (estes dois com a resposta da leitura mudada **só no navegador**, porque a porta nova ainda não está no banco real).

## 4. Critérios de aceite

- ✅ A janelinha com as quatro opções; sem escolher não confirma; "Outro" sem texto ou com menos de 5 letras não confirma — testes da tela + prints 02/03/05/07.
- ✅ A porta chamada direto, sem motivo, em branco, com código inválido, "Outro" curto/longo, pela porta antiga ou por quem não programa: recusada — bateria (bloco da 91).
- ✅ Marcado com motivo: o selo mostra o rótulo curto e o detalhe mostra o texto, quem e quando — bateria (o selo da leitura) + testes da tela + print 08.
- ✅ Desmarcar não pede motivo, limpa e registra — bateria.
- ✅ Trocar o motivo funciona e registra (antes e depois) — bateria + testes da tela + print 09.
- ✅ A rodada da véspera gera o "não avisado" com o motivo (no aviso e no fato) e o selo mostra "Não avisado: <motivo>" — bateria (a rodada de verdade no banco de teste, sem Interleads; nada sai) + testes da tela.
- ✅ Os já marcados continuam marcados, com "motivo não informado"; a atualização não muda nenhuma linha (impressão da tabela igual antes/depois) — bateria + prints 01/04/06 (os reais).
- ✅ A Auditoria mostra o motivo — bateria (o registro) + testes da tela (a frase).
- ✅ Modo espião: a porta tem o filtro (bateria) e a varredura de escrita do espião chama a porta nova com motivo válido, de dentro do teste, com os ids reais: nenhuma linha real muda (bateria das permissões).
- ✅ tsc, lint, testes (213 arquivos / 1.934), build e a bateria do banco — números abaixo (§9). Verificador do cofre: §9.
- ✅ Prints no computador, a 768 e a 375.

## 5. Decisões

Do dono (vigentes): [[D-736 - Marcar Nao avisar exige o motivo|D-736]] (marcar exige o motivo; revisa em parte a [[D-599 - Nao avisar por pedido e os lembretes de quem ja foi avisado|D-599]]) · [[D-737 - O motivo do Nao avisar e uma lista com Outro|D-737]] (a lista com "Outro").
Provisórias (⏳): [[D-738 - O texto do Outro tem de 5 a 300 letras|D-738]] (5 a 300) · [[D-739 - Desmarcar nao pede motivo|D-739]] · [[D-740 - O motivo pode ser trocado pela mesma janelinha|D-740]] (+ só antes da rodada) · [[D-741 - Os ja marcados continuam marcados com motivo nao informado|D-741]] · [[D-742 - O motivo vai junto para o Nao avisado da vespera|D-742]].

## 6. A ordem de ligar (para o publicador)

**Só entre 22h e 5h** (fora disso: parar, "fora da janela"). **Nunca entre 18h e 18h40** (a véspera roda às 18h15). **Nunca** marcar, desmarcar ou trocar motivo de pedido real, nem rodar a véspera à mão.

0. **Condições:** gerente aprovou; main trazida; lint, build, `npm test` e a bateria verdes. A 83 já está no ar (banco ligado em 23/12, 22:53); o carimbo desta é depois do dela e as duas não mexem nas mesmas coisas. A main já está juntada neste ramo (rodada 2): se a main andar de novo, juntar e rodar a bateria antes.
1. **Banco — só `20261223210000_plt_91_nao_avisar_motivo.sql`** (`--so`).
   - **Dados: nenhum muda.** Só estrutura (colunas novas vazias, uma regra, um índice, funções). Não precisa de autorização de dado.
   - **Antes (só leitura; diferente → parar):** o corpo vivo, com fim de linha normalizado, igual ao da origem — `plt_fn_programacao_nao_avisar(bigint,boolean)` ← `20261211370000`; `plt_fn_aviso_entrega_preparar(boolean,boolean)`, `plt_privado.fn_aviso_selo(bigint,date,boolean)` e `plt_privado.fn_logar_programacao()` ← `20261211100000`. Anotar: `select count(*) filter (where nao_avisar) as marcados, md5(string_agg(card_id||':'||nao_avisar, ',' order by card_id)) from plt_programacoes` e `select count(*) from plt_avisos_entrega`. Hoje deve dar 12 marcados (ou o número que estiver — anote).
   - ✅ ligado pela fila em 24/12/2026 01:43 (Brasília). Antes: as quatro funções vivas com o corpo igual ao da origem (md5 do corpo, fim de linha normalizado), e também a lista de alvos da véspera igual à da origem; 12 marcados de 403 programações (md5 `6ced8e1b…`), 14 avisos. Antes de aplicar: lint, build, `npm test` 215/1.957 verdes; bateria: permissões 207 ✅, espião 109 ✅, varredura de escrita 38 ✅, atualizações com 1 ✘ só no tempo da lista "sem programação" da 79 (320 ms × 300; não é desta sessão), o bloco da 91 todo verde.
   - ✅ conferido depois, pela fila: 12 marcados, mesmo md5; 0 com motivo; os 14 avisos idênticos (fora as colunas novas, vazias); visitante sem execução nas duas portas e na regra do rótulo, `authenticated` com as duas portas e sem a regra; a varredura das funções de regra → 0 linhas; a porta recusou (numa transação só de leitura, como um super admin) marcar sem motivo, com código inventado e pela porta antiga — "Escolha o motivo de não avisar o cliente."; Já programadas no banco real ~39 ms (a 1ª, fria, 135 ms).
   - **Depois:** a mesma consulta → **o mesmo número de marcados e o mesmo md5**; `select count(*) from plt_programacoes where nao_avisar_motivo is not null` → 0; avisos com a mesma contagem; `has_function_privilege('anon', 'public.plt_fn_programacao_nao_avisar(bigint,boolean,text,text)', 'execute')` → **false** e `('authenticated', …)` → **true** (as duas assinaturas); `has_function_privilege('authenticated', 'plt_privado.fn_nao_avisar_rotulo(text,text)', 'execute')` → false; a varredura das funções de regra (§6 do [[handoff_2026_12_03_sessao69_chat_correcoes_do_teste|handoff da 69]]) → 0 linhas. **A porta recusa sem motivo** — provar sem mudar nada, numa transação desfeita: `begin; select set_config('request.jwt.claim.sub', '<auth de quem programa>', true); set local role authenticated; select public.plt_fn_programacao_nao_avisar(<card marcado qualquer>, true, null, null); rollback;` → erro "Escolha o motivo de não avisar o cliente." (curto; fora do horário da véspera). Medir Já programadas como logística ≤ 50 ms.
2. **Funções do servidor:** nenhuma muda. ✅ (nada a publicar)
3. **Site** (main), por último. ✅ ligado pela fila em 24/12/2026, junto na main com este registro. **Conferência no ar, sem mudar nada:** abrir Já programadas; os marcados aparecem com **"motivo não informado"**; abrir a janelinha num deles e **Cancelar**.
4. **Para voltar:** recriar as quatro funções pelas atualizações de origem (item 1) e `drop function public.plt_fn_programacao_nao_avisar(bigint, boolean, text, text)`; as colunas novas podem ficar (vazias não atrapalham) — o site anterior volta a funcionar com elas.

## 7. Desempenho

- Já programadas: **as mesmas leituras de antes** (o motivo vem no selo, na mesma leitura); a janelinha não lê nada ao abrir; confirmar = 1 escrita. Nenhum relógio, nenhum `postgres_changes` (o canal "rotas" já avisa a tela).
- Ensaio ×100 no banco de teste: Já programadas (50 linhas, selos com motivo) **15,8 ms** com 20.000 avisos a mais; o motivo é lido pelo `card_id` (chave única) só para o pedido marcado.
- JS inicial **208,7 KB** (`npm run medir:inicial`; teto 250, aviso 225) — a tela mexida é pedaço próprio. Nenhuma dívida nova.

## 8. O cofre

Demanda, linha na Ordem, diário, 7 decisões, [[Memoria - Banco e SQL 2#E-474|E-474]] e [[Memoria - Banco e SQL 2#A-375|A-375]], o bloco em [[Banco - Logistica ROTAS e Entregas 3]], o esquema (item 65), os mapas (Logística, Comercial — a linha do "Não avisar" junto da mensagem da véspera — e Sessões).

## 9. Testes e verificador

**Rodada 2 (24/12, com a main nova junto — a 83 no ar e a 95; a atualização da 91 roda depois da da 83):**
- lint ✅ · build ✅ · testes ✅ **215 arquivos / 1.957 testes** · JS inicial **208,7 KB**.
- Bateria do banco, os quatro roteiros um a um: permissões ✅ **207** (6.950 chamadas da matriz) · espião ✅ **109** · varredura de escrita do espião ✅ **38** · atualizações **3.761 ✔**, com o bloco da 83 e o da 91 (30, todos ✔; "Já programadas" ×100 em 50 ms) verdes.
- **3 ✘, nenhum desta sessão:**
  - a lista "sem programação" da 79 (tempo, a de sempre);
  - a lista de pedidos de vaga da 82b (tempo: p95 50,9 ms × teto 50);
  - o painel de tempos da 38 ("o líder vê o tempo que não conta, no dia"). Este depende do relógio: a prova pausa 30 min para trás e, rodada logo depois da meia-noite, a pausa cai no dia anterior. Passou em todas as rodadas de 23/12 com o mesmo código (a junção só acrescentou a linha do bloco da 83 na bateria), e a 91 não toca no tempo de produção.
- Na primeira rodada de 24/12 caiu também o limite do código de gravação da 68 (janela de 30 s, relógio); na segunda passou.
- Verificador do cofre: gerar e conferir → ✅ zero erro (24 avisos, todos de antes).

**Rodada 1 (23/12, antes da junção):**
- lint ✅ · tsc ✅ · testes ✅ **213 arquivos / 1.934 testes** · build ✅ · JS inicial **208,7 KB**.
- **Bateria do banco**, os quatro roteiros um a um:
  - permissões ✅ **207 conferências** (6.848 chamadas da matriz);
  - espião ✅ **109** (depois da marca "RECRIADA DEPOIS DA TROCA" na porta antiga — [[Memoria - Banco e SQL 2#E-475|E-475]]);
  - varredura de escrita do espião ✅ **38** (a porta nova chamada de dentro de um teste, com os ids reais e motivo válido: nenhuma linha real mudou);
  - atualizações: **3.677 ✔**; o bloco da 91 inteiro verde (30); **2 ✘ de TEMPO de outras sessões**, que oscilam com a máquina e já caíam sem esta mudança: a lista "sem programação" da 79 (~314 ms; caiu também na rodada de antes, sem a 91) e a lista de pedidos de vaga da 82b (p95 51,6 ms × teto 50; na mesma rodada, a outra medida dela deu 42,1 ms). Na rodada anterior, no lugar desta, caiu a do dia do vendedor da 82d (também tempo).
  - **A/B no mesmo banco** (o selo de antes × o desta sessão, 3 vezes, 20 chamadas cada): 13,4 × 14,1 · 13,8 × 12,8 · 12,4 × 13,2 ms — **sem piora** ([[Memoria - Migrations Aplicador e Ensaio 2#A-242|A-242]]).
- **Verificador do cofre:** gerar os índices e depois a conferência → **✅ zero erro** (23 avisos, todos de antes).

## 10. Ficou pendente

- O dono olhar as provisórias (em especial o tamanho do "Outro" e o "trocar só antes da rodada").
- O painel que conta os motivos (fora do escopo; os códigos ficam prontos).
- O ClickUp do pedido não foi criado: as regras da casa não usam mais o ClickUp.
