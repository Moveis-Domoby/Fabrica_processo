---
titulo: Handoff — 2026-12-17 — SESSAO-84 a variável de data e o aviso do domingo
tipo: handoff
data: 2026-12-17
atualizado: 2026-12-17
tags: [handoff, sessao, area/comercial]
---

# 📋 Handoff — 2026-12-17 · SESSAO-84 (fila do Escritório)

Demanda: [[SESSAO-84 - Variavel de Data nas Mensagens]] · diário: [[SESSAO-84]] · decisões: [[D-633 - D e o dia em que cada mensagem sai para o cliente|D-633]]…[[D-640 - A linha do domingo e a da meia-noite no Iniciar Disparo|D-640]].

## 1. O que o dono pediu
> 15/12, 08:58 — "dentro das variaveis de sistema utilizadas nas mensagens, coloque uma variavel de data, onde eu posso selecionar a data no seguinte formato -> D (Hoje), D + 1(Amanhã) e assim por diante..."
> 15/12, 17:24 — "1 - O hoje é contado no dia que a mensagem sai par ao cliente / 2 - Okay / * Quando for D+1 para cair no domingo deve gerar um aviso para a logistica"

## 2. O que foi feito
- **A opção nova "Data (a partir do dia do envio)"** nas duas listas de variáveis (Comercial › Listas de disparo › Mensagem e atendimento; Configurações › Mensagens de entrega), logo antes de "Texto fixo". Ao escolher, aparece **"Qual dia"** com D (Hoje) a D+30 e o dia ao lado ("D+1 (Amanhã) · sex 18/12"), e a ajuda "Contada a partir do dia em que a mensagem sai para cada cliente." Nasce sem dia; salvar sem dia mostra **"Escolha o dia."**.
- **O cliente lê "quarta-feira (16/12)"**, contado do dia em que AQUELA mensagem sai (fuso de Natal) — na fila, no "Enviar" de um cliente, na véspera e no "Enviar teste agora". Uma conta só, usada pela tela e pelo servidor.
- **As prévias** mostram a data como sairia hoje; lista encerrada ou sem ninguém aguardando mostra "D+1 do dia do envio".
- **"Iniciar Disparo"** avisa, sem bloquear: "Este disparo deve passar da meia-noite…" e "Parte dos clientes vai ler domingo (20/12). A logística será avisada." (ou "Os clientes vão ler…").
- **Conserto:** a prévia da véspera sem rota calculava "amanhã" no fuso errado (depois das 21h dava depois de amanhã) — agora usa a mesma conta.
- **A data caiu no domingo:** quando a 1ª mensagem com data de domingo sai de verdade, a logística recebe no sino **"Mensagem com data de domingo (20/12)"** — "Lista … · modelo … · começou a sair às 14h10 · 120 clientes na fila. Domingo não costuma ter rota: confira o que foi prometido." Um aviso só por lista e por domingo (na véspera, um por dia de envio); o toque abre Rotas › Programação; dá para desligar em Configurações › Avisos (grupo Expedição e estoque). Fica no histórico da lista ("Data de domingo: logística avisada"). Teste, amostra, prévia, lista do modo espião e mensagem que falhou não avisam; o aviso só vai depois da mensagem sair e, se falhar, só registra.

## 3. Como testar, passo a passo
*(depois da subida — banco, funções e site; nada pede WhatsApp de verdade até o passo 6)*
1. Comercial › Listas de disparo › abra uma lista que ainda não disparou › **Mensagem e atendimento** › escolha um modelo com variável.
2. Numa variável, escolha **"Data (a partir do dia do envio)"**: aparece "Qual dia" com a frase de ajuda. Toque **Salvar** sem escolher o dia → "Escolha o dia." (print 02).
3. Abra "Qual dia": D (Hoje) a D+30, cada um com o dia da semana e a data (print 03). Escolha D+1: a prévia mostra a data de amanhã por extenso (ou "D+1 do dia do envio" se ninguém estiver aguardando envio — print 04).
4. Salve, feche e abra de novo: o dia escolhido continua lá.
5. Configurações › Mensagens de entrega › Modelo: o mesmo campo; "Salvar alterações" sem o dia é recusado ("Escolha o dia da variável de data." — print 07); com D+1 a prévia mostra amanhã (print 08). **Descartar** se não quiser mudar.
6. **O teste de verdade é do dono:** uma lista só com o número dele, um modelo aprovado com a variável de data; "Iniciar Disparo" mostra as linhas da meia-noite/domingo quando cabem. ⚠️ **Se testar num sábado com D+1, a logística recebe o aviso do domingo** (é o comportamento pedido).
- Prints: `Handoffs/imagens/sessao84/` (01–06 o disparo, 07–10 a véspera; 05/09 a 375 px, 06/10 a 768 px).

## 4. Critérios de aceite
- ✅ A opção nas duas telas, D a D+30 com a data ao lado — tela (prints 03, 08) e teste.
- ✅ Salvar sem dia recusado com a explicação (prints 02, 07). ✅ Manter o dia ao reabrir — as duas leituras guardam o dia (testes `lerModelo` e `lerModeloVespera`/`lerConfigAviso`). *Na tela não salvei (os registros são reais).*
- ✅ Relógio em 15/12 10h: D "terça-feira (15/12)", D+1 "quarta-feira (16/12)", D+30 "quinta-feira (14/01)"; 23h59/00h01; 21h30 com o UTC virado; virada de mês, de ano, 29/02/2028 — testes.
- ✅ Prévia e envio com o mesmo texto para a mesma hora — teste.
- ✅ Nova tentativa depois da meia-noite não manda duas vezes (acha pelo nome do modelo) — teste.
- ✅ "D+1 do dia do envio" na lista sem ninguém/encerrada (print 04); ✅ meia-noite só com data e fim no outro dia — teste.
- ✅ Prévia da véspera às 21h30 sem rota mostra amanhã — a conta comum (teste do fuso).
- ✅ Modelo de antes: mesmo texto, nenhum aviso — teste.
- ✅ Domingo: D+1 no sábado → um aviso (1 ou 50, fila ou "Enviar" pela mesma porta); D+2 na sexta avisa; D+1 na sexta e D no domingo não — testes do servidor e bateria.
- ✅ Dois envios juntos = um aviso (índice único); parar e retomar não repete — bateria.
- ✅ Falhou, teste, amostra, espião não avisam — testes e bateria. ✅ O aviso falhando não devolve o cliente nem manda de novo — teste.
- ✅ Quem desligou não recebe; logística com tudo ligado recebe; com todos desligados o "já avisou" continua valendo — bateria.
- ✅ "Iniciar Disparo" com a linha do domingo só quando cabe — teste.
- ✅ Catálogo: 42 + 1 — bateria.
- ✅ Interleads falsa em tudo; nenhum WhatsApp.
- ✅ tsc, lint, testes (1669), build. ✅ Bloco "SESSAO-84" da bateria inteiro verde (28 provas; porta p95 2,2 ms com 20.000 eventos); permissões (207), espião (109) e varredura de escrita (38) verdes. ⚠️ A bateria inteira termina com **1 falha que não é desta sessão**: o tempo da lista "sem programação" de Rotas (~336 ms no banco de teste, teto 300) — a mesma que o revisor da 82c viu, sensível à carga; esta sessão não toca essa lista nem as tabelas dela. O publicador roda de novo com a máquina livre.
- ✅ Prints das duas telas no computador, a 768 e a 375.

## 5. Decisões
- Do dono (vigentes): [[D-633 - D e o dia em que cada mensagem sai para o cliente|D-633]] (D = dia em que cada mensagem sai), [[D-634 - O cliente le a data como quarta-feira 16 12|D-634]] ("quarta-feira (16/12)"), [[D-635 - D+1 que cai no domingo avisa a logistica|D-635]] (domingo avisa a logística).
- ⏳ Provisórias: [[D-636 - Dias corridos de D a D+30|D-636]] dias corridos D..D+30 · [[D-637 - A variavel de data vale no disparo e na mensagem da vespera|D-637]] vale nos dois lugares · [[D-638 - O aviso do domingo vale para qualquer dia a frente|D-638]] qualquer dia à frente (não só D+1) · [[D-639 - Um aviso por lista e por domingo na primeira mensagem|D-639]] um aviso por lista e por domingo · [[D-640 - A linha do domingo e a da meia-noite no Iniciar Disparo|D-640]] as linhas no "Iniciar Disparo".

## 6. O que está no ar e o que não está — ORDEM DE LIGAR (publicador, só entre 22h e 5h)
Banco e funções ligados pela fila em 17/12/2026 (02:53–03:00, hora de Natal); o site sobe em seguida pela fila.

**Passo 1 · banco — `20261217100000_plt_84_aviso_domingo.sql`** ✅ ligado pela fila em 17/12/2026 02:53 (antes: catálogo 42, corpo da 82b, 0 disparando, 298/0 eventos; depois: 43, `mensagem_domingo` → logistica, portas fechadas para anon/authenticated, os 2 índices, 298/0 eventos) (só estrutura; **nenhum dado existente muda**: recria o catálogo de avisos, cria 2 índices e 2 portas; nada de insert/update/delete).
- Antes (leitura): `select count(*) from plt_privado.fn_avisos_catalogo();` → **42**; e conferir que o catálogo vivo é o da 82b: `select md5(string_agg(tipo||publico||nome, ',' order by tipo)) from plt_privado.fn_avisos_catalogo();` comparar com o mesmo cálculo no banco de teste com a atualização da 82b (ou `select prosrc ~ 'vaga_resposta' and prosrc !~ 'mensagem_domingo' from pg_proc where proname='fn_avisos_catalogo';` → true). Diferente → pare.
- Aplicar com `--so 20261217100000_plt_84_aviso_domingo.sql`.
- Depois: catálogo → **43** e `select publico from plt_privado.fn_avisos_catalogo() where tipo='mensagem_domingo'` → `logistica`; `select has_function_privilege('authenticated','public.plt_fn_disparo_domingo_avisar(uuid,date[],text,timestamptz)','execute'), has_function_privilege('anon','public.plt_fn_disparo_domingo_avisar(uuid,date[],text,timestamptz)','execute'), has_function_privilege('authenticated','public.plt_fn_aviso_entrega_domingo_avisar(bigint,date[],text,timestamptz)','execute')` → **false, false, false**; os dois índices existem (`select indexname from pg_indexes where indexname like '%domingo_uq'` → 2); contagens de `listas_disparo_eventos` e `plt_avisos_entrega_eventos` iguais antes e depois; varredura das funções de regra em zero.

**Passo 2 · funções** ✅ ligado pela fila em 17/12/2026 ~03:00 (as cinco, com 0 listas disparando) (antes do site — o servidor antigo recusaria a variável nova). Antes: `select count(*) from listas_disparo where status = 'disparando'` → **0** (senão pare: "esperando o disparo terminar"). Publicar com o `_shared/` inteiro e a conferência de token de cada uma como está hoje: `enviar-proximo-disparo`, `disparar-membro-individual`, `aviso-entrega`, `webhook-interleads`, `interleads`. Não mexer nos segredos.

**Passo 3 · site.** ✅ subido pela fila em 17/12/2026 ~03:05. Conferência no ar, sem enviar nada: abrir uma lista › Mensagem e atendimento e Configurações › Mensagens de entrega, ver a opção nova e os dias certos, fechar **sem salvar**.

## 7. Desempenho
- Telas: nenhuma requisição nova (a hora é local; a lista de dias é calculada na tela). Nenhum relógio buscando dado.
- Porta nova (a cada mensagem com domingo): ensaio com 20.000 eventos no histórico, p95 < 50 ms (bateria), pelo índice único.
- Pacote: só código pequeno nas telas já divididas; sem dependência nova.

## 8. O cofre
Notas: a demanda, a linha na Ordem e no mapa das sessões, o diário, 8 decisões (D-633…D-640), A-331 (Front 2), E-436 (Git Shell 2), o bloco no fim de [[Banco - Comercial]], a linha 55 no esquema, a linha das variáveis em [[PLT - Comercial - Integracao Interleads]]. Verificador: **zero erro** (21 avisos antigos; camada 1 com 31,7 KB de 40).

## 9. Ficou pendente
- **Retentativa que achou a mensagem já enviada depois da meia-noite:** o aviso do domingo é calculado com a hora da retentativa, não com a do envio original (caso raro: só se a Interleads cair exatamente no sábado 23h59 e a nova tentativa for no domingo).
- Na tela não salvei nenhum modelo com a data (os registros são de produção): o "salvar, fechar e abrir" está provado nos testes; o dono confere no passo 4.

### Aguardando decisão do dono
As provisórias D-636 a D-640 (sobretudo: o aviso vale para D+2 na sexta etc., não só D+1 no sábado).

### Próximo passo sugerido
Publicar (banco → funções → site) e o dono testar com a lista só com o número dele.
