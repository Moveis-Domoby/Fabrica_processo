---
titulo: "Handoff — 2026-12-28 — SESSAO-97: o saldo que não chegava ao Tiny e o nome do aviso de teste"
tipo: handoff
data: 2026-12-28
atualizado: 2026-12-28
tags: [handoff, sessao, area/tiny-n8n, area/estoque]
---

# 📋 Handoff — 28/12/2026 — SESSAO-97

Demanda: [[SESSAO-97 - Saldo do Tiny Quantidade Invalida]] · diário: [[SESSAO-97]] · decisão: [[D-820 - Alvo zero no ajuste do Tiny vai por entrada ou saida|D-820]] · lição: [[Memoria - Tiny n8n e Integracoes 2#E-520|E-520]] · mapa: [[MOC - Tiny e n8n]].

## 1. O que o dono pediu
28/12/2026, 21:28, no chat com o Cowork: *"Ajuste os 3 pontos ai"* — dois deles nesta sessão: o erro do saldo do Tiny ("Campo quantidade inválido", seis produtos parados desde 06/11) e o nome do aviso "Estoque de peças - teste". O terceiro (Dashboards) é a SESSAO-98.

## 2. O que foi feito
- **O saldo chega ao Tiny.** Quando a plataforma manda o Tiny ficar com o número de peças livres e o depósito "Fábrica" da loja já está negativo (a loja vendeu sem saldo), o ajuste saía como "saída de um número negativo", e o Tiny recusava. Agora sai como **entrada** da diferença. Balanço normal e saída de verdade continuam iguais. Nenhuma quantidade zero ou negativa sai mais, em nenhum caso (provado numa varredura de 1.040 combinações).
- **O aviso de teste não era teste.** É o aviso que o sistema de estoque de peças recebe desde 06/11. Só o nome muda: "Estoque de peças - troca de etapa", ao lado do "troca de setor". Continua ligado, mesmo endereço, mesmos eventos, mesmo segredo.
- Técnico: uma atualização do banco (`20261228100000_plt_97_saldo_tiny_entrada.sql`) recria a leitura do saldo (mesma assinatura, só a chave de serviço) e troca o nome do aviso. O n8n, as funções do servidor e o site **não mudam**.
- **Outro caminho com a mesma conta?** Não: no repositório inteiro, só essa leitura monta "tipo + quantidade" para o Tiny (o n8n só repassa; a ponte da API nova só lê). Detalhe no diário.

## 3. Como testar, passo a passo
Depois que o publicador ligar a atualização do banco (só banco, entre 22h e 5h):
1. **Esperar a madrugada.** A varredura da madrugada põe os seis produtos de volta na fila do saldo sozinha — ninguém reenvia à mão.
2. No dia seguinte, abrir **Configurações › Integrações › Tiny** (a lista do saldo do estoque): os seis produtos (Estante Basic 15 nichos, Estante 4 nichos semi aberta, Estante Basic larga 4 nichos, Penteadeira camarim, Balcão Ponta Negra, Cadeira Tiffany rosa) **não aparecem mais como parados** com "Campo quantidade inválido".
3. No **Tiny**, abrir um deles (ex.: a Estante 4 nichos) e ver o estoque: o total das duas empresas é o mesmo número de peças livres que a plataforma mostra no Estoque; no histórico do depósito "Fábrica" da loja aparece uma **entrada** com a observação "Plataforma Domoby: estoque = …".
4. Em **Configurações › Integrações** (os avisos para outros programas): o aviso aparece como **"Estoque de peças - troca de etapa"**, ligado, com o mesmo endereço de antes.

## 4. Critérios de aceite
- ✅ Os 6 casos devolvem entrada com a quantidade positiva certa: Estante 4 nichos → **E 5**; Cadeira Tiffany → **E 2** (números do pedido). Os outros quatro: o pedido não trouxe os números deles; testados com números ilustrativos no mesmo formato (depósito da loja negativo, plataforma acima do total), todos entrada positiva — e a varredura cobre o formato inteiro.
- ✅ Balanço positivo e saída verdadeira iguais a hoje (casos próprios + 512 combinações da varredura idênticas à conta antiga).
- ✅ Nenhuma quantidade zero ou negativa: varredura de 1.040 combinações (loja e fábrica, livres 0/1/3/8, depósitos de −6 a 6) — toda quantidade positiva e o total do Tiny depois do ajuste igual às livres. Para cumprir o "nunca zero", o **alvo zero** sai por entrada/saída em vez de "balanço a zero" ([[D-820 - Alvo zero no ajuste do Tiny vai por entrada ou saida|D-820]], provisória — o Tiny termina no mesmo número).
- ✅ O aviso renomeado: mesmo id, ligado, mesmo endereço, eventos e segredo (bateria); rodar duas vezes não faz nada.
- ✅ tsc, lint, testes, build e a bateria do banco — números na seção 7 e no diário.

## 5. Decisões
- [[D-820 - Alvo zero no ajuste do Tiny vai por entrada ou saida|D-820]] ⏳ provisória — alvo zero por entrada/saída, nunca quantidade zero. Desfazer: voltar a comparação para "maior ou igual a zero".

## 6. O que está no ar e o que não está
**✅ ligado pela fila em 29/12/2026 às 18:41** — a atualização do banco `20261228100000_plt_97_saldo_tiny_entrada.sql`, aplicada sozinha (`--so`), depois da janela da mensagem da véspera. Nada mais muda: nem funções do servidor, nem n8n; o site sobe só com o cofre.
- **Antes:** corpo vivo da leitura com md5 `30fadffe…` = exatamente o corpo da migration 76 (sem entrada, com saída); 6 produtos parados na fila do saldo, os 6 com "quantidade inválida"; aviso id 9 "Estoque de peças - teste", ativo, `movimentacao_etapa`, para a função kanban-webhook; visitante e logado sem execução, serviço com.
- **Depois:** uma versão só da leitura, md5 `95571587…` = o corpo desta atualização, com entrada; visitante e logado sem execução, serviço com; aviso id 9 agora "Estoque de peças - troca de etapa", ativo, mesmo endereço e mesmo evento; o id 10 "troca de setor" igual; os 6 parados seguem na fila (não foram mexidos — a varredura da madrugada os põe de volta).

### Para o publicador — a ordem de ligar (só o banco)
**Janela:** só entre 22h e 5h. Fora disso: pare e diga "fora da janela".

**Antes (só leitura):**
```sql
-- 1) o corpo vivo é o da migration 76? (comparar com o bloco 2 de 20261016010000; se for diferente, PARE)
select md5(prosrc) as md5_vivo, position('v_tipo := ''S''' in prosrc) > 0 as tem_saida,
       position('v_tipo := ''E''' in prosrc) > 0 as ja_tem_entrada
  from pg_proc where oid = 'public.plt_fn_tiny_estoque_leitura(bigint, integer, jsonb)'::regprocedure;
-- esperado: tem_saida = true, ja_tem_entrada = false; e o corpo igual ao da 76 (pg_get_functiondef ao lado do arquivo)
-- 2) quantos parados na fila do saldo
select count(*) filter (where parado_em is not null) as parados,
       count(*) filter (where ultimo_erro ilike '%quantidade inv%') as quantidade_invalida
  from public.plt_tiny_estoque_fila;
-- 3) o aviso de hoje (anote id, url, eventos, ativo)
select id, nome, url, eventos, ativo from public.plt_webhooks where nome like 'Estoque de peças%' order by id;
```
**Aplicar:** só a nossa — `--so 20261228100000_plt_97_saldo_tiny_entrada.sql`.

**Dado que essa atualização muda (autorizado pelo dono, com todas as letras):** troca o nome do aviso "Estoque de peças - teste" para "Estoque de peças - troca de etapa" — *"Ajuste os 3 pontos ai"*, 28/12/2026 21:28, no chat com o Cowork (o pedido da fila diz: "É mudança de dado autorizada pelo dono"). **Nenhum outro dado muda.** Os produtos parados **não** são mexidos.

**Depois (só leitura):**
```sql
select position('v_tipo := ''E''' in prosrc) > 0 as tem_entrada
  from pg_proc where oid = 'public.plt_fn_tiny_estoque_leitura(bigint, integer, jsonb)'::regprocedure;   -- true
select has_function_privilege('anon', 'public.plt_fn_tiny_estoque_leitura(bigint, integer, jsonb)', 'execute') as visitante,
       has_function_privilege('authenticated', 'public.plt_fn_tiny_estoque_leitura(bigint, integer, jsonb)', 'execute') as logado,
       has_function_privilege('service_role', 'public.plt_fn_tiny_estoque_leitura(bigint, integer, jsonb)', 'execute') as servico;
-- esperado: false, false, true
select id, nome, url, eventos, ativo from public.plt_webhooks where nome like 'Estoque de peças%' order by id;
-- esperado: o MESMO id de antes com "Estoque de peças - troca de etapa", ativo, mesma url e eventos; o "troca de setor" igual
```
**Não reenvie os parados à mão:** a varredura da madrugada faz isso. Funções do servidor: nenhuma. Site: não muda.

## 7. Desempenho
Nenhuma tela nem porta de tela tocada. A leitura do saldo é chamada pelo n8n, um produto por vez; a mudança é um `if` a mais, sem consulta nova. Pacote inicial: 208,7 KB (igual à main — o site não muda). Nenhum relógio, nenhum `postgres_changes`. Sem dívida nova.

Testes: **tsc ✅ · lint ✅ · testes do site ✅** (1.951; duas que estouraram o tempo com a bateria do banco rodando junto passaram sozinhas: 23/23) **· build ✅ · bateria do banco:** 3.774 ✔, o bloco desta sessão inteiro verde; 4 ✘ só de **tempo** em telas que esta sessão não toca (chat, Programação, Integrações, Meus clientes), com a máquina cheia de outras mesas rodando — o da Programação já falhava nas rodadas da 91; nenhuma verificação de regra ou dado falhou **· permissões ✅ (207) · espião ✅ (109) · varredura de escrita ✅ (38).**

## 8. O cofre
Notas tocadas: a demanda, a linha na Ordem, [[D-820 - Alvo zero no ajuste do Tiny vai por entrada ou saida|D-820]], [[Memoria - Tiny n8n e Integracoes 2#E-520|E-520]], o bloco no fim de [[Banco - Filas e Integracoes Tiny e n8n 1]], o esquema (`supabase-fabrica-schema.sql`, item 66), a observação do aviso em [[handoff_2026_11_06_ajuste_cabecalhos_compactos]] e em [[000 - PROXIMOS PASSOS]]. Verificador: `verificar.mjs --gerar` + `verificar.mjs` → **✅ zero erro** (24 avisos, todos de notas antigas).

## 9. Ficou pendente
- O corpo vivo da leitura não foi lido pela sessão (a fila não tem acesso de leitura ao banco de produção): o publicador confere antes (seção 6).
- O depósito "Fábrica" da loja negativo continua (a loja vendendo sem saldo) — assunto de processo, fora do escopo.

### Aguardando decisão do dono
- [[D-820 - Alvo zero no ajuste do Tiny vai por entrada ou saida|D-820]] (provisória).

### Próximo passo sugerido
Ligar a atualização do banco; na manhã seguinte, conferir em Integrações › Tiny que os seis saíram dos parados.
