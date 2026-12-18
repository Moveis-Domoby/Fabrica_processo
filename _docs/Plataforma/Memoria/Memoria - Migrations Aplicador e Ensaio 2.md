---
titulo: "Memória de aprendizado — Migrations Aplicador e Ensaio (parte 2 de 2)"
tipo: memoria-tema
tema: migrations
atualizado: 2026-11-18
tags: [memoria, aprendizado, tema/migrations]
---

# 🧠 Memoria - Migrations Aplicador e Ensaio 2

> Lições deste tema, movidas de [[PLT - Memoria de Aprendizado]] em 18/11/2026 sem reescrever. Entrada nova entra **aqui**, na seção do tipo dela, com o id no título (`### E-NNN`); o próximo número livre está no índice.

## 🔴 Erros e correções (E-NN)

### E-19

- [2026-08-28] **E-19** (Claude Code) · Reaplicar as migrations no banco real quebrou: a migration ANTIGA recria o `check` de tipos de evento com a lista da ÉPOCA, e o banco já tinha linhas dos tipos criados por migrations FUTURAS → **correção:** o check das migrations antigas vira `not valid` (valida só linhas novas) e a migration MAIS NOVA do check valida tudo. **Lição: constraint recriada por migration antiga precisa tolerar o futuro que o banco já viveu — o teste de 2 rodadas não pega porque os dados de cenário nascem DEPOIS das rodadas.** ↪️ 21/09 (S22): o **`validate constraint` da migration antiga também muda de casa** — a migration 25 validava a lista da época dela e quebraria a reaplicação num banco com os tipos de pausa; validar é papel exclusivo da migration MAIS NOVA do check.

### E-136

- [2026-10-21] **E-136** (Claude Code, SESSAO-38 · F5) · O [[Memoria - Migrations Aplicador e Ensaio 1#E-81|E-81]] de novo: o bloco da bateria da frente dos cards REAPLICA a migration dela (20261022010000) no meio da bateria — ela recria o quadro do PCP, a janela, o "junto" do quadro e o check dos eventos SEM o stand-by, e o meu bloco (mais abaixo) quebrou com "violates check constraint plt_eventos_tipo_check" → **correção:** o bloco dela reaplica as duas na ordem de produção (a dela e a do stand-by). **Lição: antes de recriar função de outra frente, procurar no harness quem reaplica a migration dela (`MIGRATIONS, '2026…`) — a reaplicação no meio da bateria desfaz quem veio depois.**

### E-137

- [2026-10-21] **E-137** (Claude Code, SESSAO-38 · F5) · O ensaio da migration no banco real (begin → migration com DDL → gestos como a pessoa do PCP → a abertura das 21 pessoas → rollback) durou **~15 s** com as travas da DDL em `plt_cards`: cada chamada daqui ao banco custa ~100 ms de ida e volta e a volta pelas 21 aberturas foi pela rede (madrugada, 03:50 de Natal — ninguém usando; nada gravado, conferido) → **correção:** depois de aplicar, as medidas foram feitas num bloco `DO` dentro do banco ([[Memoria - Acesso Seguranca e Credenciais#A-75|A-75]]: 5× cada porta, `clock_timestamp`), sem DDL aberta. **Lição (primo do [[Memoria - Migrations Aplicador e Ensaio 1#E-66|E-66]]): ensaio com DDL é só a migration + 2–3 conferências; laço de chamadas pela rede e medidas vão para depois de aplicar, num bloco dentro do banco.**

### E-144

- [2026-10-21] **E-144** (Claude Code, SESSAO-39) · O [[Memoria - Migrations Aplicador e Ensaio 1#E-81|E-81]]/E-136 pela terceira vez: recriei o check dos tipos de motivo (o 'mover') e movi o `validate` para a minha migration ([[Memoria - Migrations Aplicador e Ensaio 2#E-19|E-19]]), mas um bloco da bateria da SESSAO-38 REAPLICA a migration do stand-by no meio dos testes — o check voltou sem o 'mover' e o meu bloco quebrou ao cadastrar motivo do Mover ("current transaction is aborted" escondendo a causa) e o F5 acusou o check não validado → **correção:** o bloco que reaplica a do stand-by reaplica também a do Mover logo depois (ordem de produção) e a frase do teste do F5 passou a dizer que cada check é validado pela migration mais nova dele. **Lição (a mesma do [[Memoria - Migrations Aplicador e Ensaio 2#E-136|E-136]], agora regra de partida):** antes de recriar check/função de outra frente, `grep "MIGRATIONS, '2026"` na bateria — quem reaplica a migration dela tem de reaplicar a sua em seguida.

### E-147

- [2026-10-21] **E-147** (Claude Code, SESSAO-39) · O primeiro ensaio ×100 não terminava: a geração dos fatos escolhia "o k-ésimo card/pessoa" com subconsulta `order by id offset k limit 1` POR LINHA (150 mil linhas × varredura) — e os pedidos vivos estavam em ×20, não ×100. → **Correção:** carga sem gatilhos (`session_replication_role = replica`) e as escolhas por JUNÇÃO com tabelas numeradas (`row_number()` + índice) — 200 mil fatos em ~24 s; vivos em ×100 (5.000). **Regra ([[Memoria - Regras de Negocio - Producao PCP Estoque e Rotas 2#A-103|A-103]]):** ensaio de volume gera dados por junção, nunca por subconsulta por linha; conferir a escala de CADA tabela contra o ×100 de hoje.

### E-157

- [2026-10-23] **E-157** (Claude Code, SESSAO-40) · O [[Memoria - Processo de Sessao Cofre e Dono#E-142|E-142]] de novo, agora com PRODUTOS: o bloco novo da bateria usou os produtos `940001/940002` e os SKUs `S40A/S40B` — os mesmos do bloco da "migration 40" (o número da migration virou prefixo de dado de teste lá atrás). O `on conflict do nothing` manteve o produto antigo, com uma reposição aberta de outro bloco, e 3 conferências do lançamento falharam com um card a mais ("3 + 2" virou 6) → **correção:** produtos `1940401/1940402`, SKUs `SX40A/SX40B` e um nome de móvel que só o bloco usa ("Estante Trello 40"), porque a busca pelo nome também esbarrou em "Estante Teste" de outros blocos. **Lição: a faixa reservada na bateria vale para TODO dado de teste — pessoas, produtos, SKUs, números de pedido e até nomes que a busca vai procurar; conferir com `grep` antes que o número/nome está livre no arquivo inteiro.**

## 🟢 Acertos que viraram padrão (A-NN)

### A-10

- [2026-08-26] **A-10** (Claude Code) · **Testar migration contra o esquema REAL de produção antes de aplicar**: carregar o `.sql` da integração num Postgres descartável, rodar as migrations DUAS vezes e comparar uma impressão digital (md5 da estrutura) das tabelas existentes antes/depois. Foi isso que deu confiança para aplicar num banco com integração viva.

### A-73

- [2026-10-17] **A-73** (Claude Code, SESSAO-33) · **Ensaio ×100 ANTES de subir pega o que a bateria não pega.** A bateria provou que tudo funcionava; o ensaio com o volume ×100 (e a carga de 3 milhões de linhas na fila) mostrou que três coisas já falhavam no volume de HOJE — "Pausar" linha a linha, a fila varrendo as pausadas, o painel contando a fila. Padrão: interruptor em vez de marcar linhas; índice na ordem em que a fila lê (`conta, prioridade, id`) com o teto resolvido uma vez; contas prontas mantidas por gatilho de instrução (tabela de transição) e de linha (só quando a situação muda); "quantos aqui" calculado quando o dado chega, não a cada abertura; números de fila com teto ("mais de 10 mil"); consulta "existe?" com `order by … limit 1` para o planejador andar no índice. O programa do ensaio fica em `Execucao/dados/` — reaproveitar.

### A-79

- [2026-10-18] **A-79** (Claude Code, SESSAO-33 — em casa, migration 93) · **Limite que depende da data de hoje se confere na hora da CHAMADA, não só na hora de enfileirar — e resposta que repetir não muda encerra sem barulho.** O plano da loja aceita "os últimos 2 anos" contados de hoje: o piso anda um dia a cada meia-noite, e a fila guarda linhas por horas (a carga leva a noite) — a janela que nasceu no piso de ontem pediria um dia antes do que o Tiny aceita. Padrão: o piso numa função só (`fn_tiny_piso`), aplicado ao enfileirar E na reserva do lote, com a data acertada GRAVADA na linha (a página seguinte e o "quantos aqui" leem a mesma janela que se pediu); o que o Tiny devolve igual a cada tentativa (31 — fora do plano; 403 — o aplicativo sem o módulo) vira resposta final, com o motivo em português e sem sino; o painel tira da comparação o que o Tiny não conta (nem zero, nem "contando…" para sempre) e mostra o motivo onde o dono já olha (os últimos erros); e uma função de acerto, idempotente, conserta o que já estava na fila no mesmo gesto da aplicação. Ao recriar várias funções de uma vez: o md5 do corpo de cada uma no banco contra o do arquivo (programa) e o texto copiado por extração, nunca à mão ([[Memoria - Migrations Aplicador e Ensaio 1#E-24|E-24]]).

### A-86

- [2026-10-21] **A-86** (Claude Code, SESSAO-38 cards) · **Bloco de conversão de dados dentro da migration se prova rodando a MIGRATION DE NOVO na bateria, depois de semear o caso** (a etiqueta "URGENTE" num card): prova a conversão com linha de verdade e a idempotência com dados que as duas rodadas não têm (primo do [[Memoria - Migrations Aplicador e Ensaio 2#E-19|E-19]]/E-41 — o banco real já viveu o que a rodada não viveu).

### A-90

- [2026-10-21] **A-90** (Claude Code, SESSAO-38) · **Mudar a REGRA de uma porta mexe nos testes antigos que amarravam a regra velha** — a bateria acusou só 2 (as mensagens "não foi lançado"); conferir cada vermelho: se é a regra antiga (atualizar com nota ↩️) ou o efeito colateral (consertar). Guardar a função copiada do banco real (md5 do corpo vivo = md5 do arquivo) antes de recriar — as 12 bateram.

### A-97

- [2026-10-21] **A-97** (Claude Code, SESSAO-38 · F5) · **Recriar porta de outra frente por EXTRAÇÃO, nunca à mão:** um gerador (no scratchpad) lê a última `create or replace function` da migration viva, confere o md5 do corpo contra `pg_proc.prosrc` do banco, aplica trocas de texto com contagem exigida (exatamente 1 ocorrência — senão para) e monta a migration nova. Oito portas grandes (a janela do card tem 10 KB) recriadas sem um caractere copiado à mão; depois de aplicar, o md5 de cada corpo no banco bateu com o arquivo. Quando a frente dona avisou "chame, não recrie" (o concluir do pedido), bastou tirar o bloco do gerador e gerar de novo.

### A-131

- [2026-10-31] **A-131** (Claude Code, SESSAO-42) · **Ensaio ×100 sem fatos:** semear as projeções direto com `set session_replication_role = replica` (gatilhos e chaves desligados no semear), `analyze` e medir a 2ª chamada — 300 mil passagens e 600 mil trechos em ~60 s no PGlite.

### A-132

- [2026-10-31] **A-132** (Claude Code, SESSAO-42) · **Banco de desenvolvimento em segundos:** o preâmbulo da bateria + as 122 migrations guardados num retrato do PGlite (`dumpDataDir('gzip')` → `loadDataDir`); cada rodada aplica só as migrations novas (duas vezes) e uma prova `.sql`/`.mjs` — 8 s em vez de ~2 min. Rodar UM bloco da bateria nele: recortar o texto do bloco e executar com `AsyncFunction('bd','conferir','titulo', corpo)`.

### A-199

- [2026-11-09] **A-199** (Claude Code, SESSAO-47) · **Explorador do banco do ensaio já montado:** o ensaio ×100 grava o PGlite em disco; um programa de 40 linhas reabre a pasta e roda as consultas de um arquivo (`--==` separa, mediana de N rodadas, `explain` com tempo). Provar uma hipótese de plano custa 1 minuto em vez dos 6 de remontar — as duas correções de desempenho do bloco A foram escolhidas assim, comparando a regra de antes, a commitada e a candidata no MESMO banco.

### A-203

- [2026-11-09] **A-203** (Claude Code, SESSAO-47) · **A bateria do banco de frentes paralelas se junta por PROGRAMA, não à mão:** as duas frentes põem um bloco novo no mesmo ponto do arquivo e o conflito sai entrelaçado (linhas iguais no meio dos dois blocos). `juntar-bateria.mjs`: tira do arquivo da frente o bloco novo dela, junta o resto em três vias (`git merge-file --diff3`), resolve o único conflito que sobra (a lista de reaplicação — as duas entradas, a nossa antes) e põe o bloco da frente depois dos nossos; no fim, `node --check`. A segunda junção da mesma frente (commits posteriores) sai limpa.

### A-210

- [2026-11-09] **A-210** (Claude Code, SESSAO-47) · **A guarda do plano sob medida tem preço — medir COM e SEM antes de deixá-la.** `plan_cache_mode` posto na função vale também para as funções chamadas por dentro dela (cada uma replaneja a cada linha): no calendário das rotas, 6 semanas levavam 3,0 s com a guarda e 1,2 s sem. Lá, quem fazia o plano genérico desandar era um pré-filtro (`pedido in (os do período união os de data mudada)`) que não tirava linha nenhuma — a condição final já o implicava. Tirado o pré-filtro, 8 chamadas seguidas respondem igual em qualquer ordem de período, e a guarda saiu (migration `20261109050000`). **Ordem do remédio: primeiro achar a consulta que desanda; a guarda é o último recurso.** A bateria amarra a mesma resposta, letra por letra, antes × depois.

### A-211

- [2026-11-09] **A-211** (Claude Code, SESSAO-47) · **Subida num programa só, pronto ANTES de pedir o OK:** (1) confere, só lendo, o md5 do corpo de cada função que será recriada contra o último `create` das migrations já aplicadas (fim de linha normalizado) — para na primeira diferença, antes de escrever; (2) aplica as migrations na ordem pelo aplicador da casa (`--so`, uma transação cada, a integração do Tiny conferida em cada uma; o falso alarme de "linhas mudaram" por um aviso do Tiny no meio não derruba); (3) manda o ramo para a `main`. A conta local do md5 se prova antes num banco de ensaio (o que o Postgres calcula do `prosrc` = o calculado do arquivo). Em 09/11: 31 funções, 31 iguais; 5 migrations; site publicado — num comando.

### A-215

- [2026-11-11] **A-215** (Claude Code, SESSAO-48 · frente 3) · **Procura "por candidato" com o ensaio ×100 antes de fechar a tela (368 → 33 ms típico, 75 ms pior caso):** ler a fila do PCP UMA vez (o índice parcial da fila), os itens de cada pedido pela chave do item (`lateral` — o custo é o tamanho da fila, nunca a popularidade do móvel) e só as primeiras linhas, na ordem, pagam a regra e a conta cara, até o 10º. `setor in (select …)` × `= any(array(…))` muda o índice que o planejador escolhe.

### A-217

- [2026-11-11] **A-217** (Claude Code, SESSAO-48) · **Frentes em paralelo, cada uma na sua cópia (worktree no rascunho), juntadas na ordem dos números:** a base primeiro (o que as outras leem); cada frente com migration reservada, faixa de teste própria (pedidos/produtos) e escopo próprio na bateria; arquivos compartilhados só com acréscimo no FIM (`api.ts`) e a migration na cadeia do bloco 38 logo depois da base; antes de juntar, conferir por programa que nenhuma função é recriada por duas migrations (`sobreposicao.mjs`); conflito na bateria = "as duas acrescentaram no mesmo lugar" → manter as duas em ordem de número ([[Memoria - Git Shell e Windows 1#E-262|E-262]]).

### A-229

- [2026-11-12] **A-229** (Claude Code, SESSAO-50) · **Ensaio com a máquina dividida (três frentes + bateria ao mesmo tempo):** só comparar ANTES × DEPOIS da MESMA rodada, intercalados; número de rodadas diferentes não se compara (a rodada 2 do ×100 do bloco B saiu ~2× mais lenta só por dividir a máquina com a bateria). Para o número final, rodar sozinho.

### A-242

- [2026-11-17] **A-242** (Claude Code, SESSAO-51) · **Porta que "piorou" no ensaio ×100: A/B no MESMO banco antes de concluir.** O ANTES × DEPOIS do ensaio mede em bancos diferentes (entre as duas medidas entram os dados novos e um `analyze`) — o quadro do PCP deu 81 → 96 ms. Trocando só o corpo da função (a versão de antes × a nova, 3 rodadas alternadas, mesmo banco) deu 74–83 ms as duas e +0,3% de blocos lidos. Roteiro: extrair o `CREATE` da função das duas migrations, `bd.exec(corpo)`, medir, trocar, medir.

### E-302

- [2026-11-18] **E-302** (Claude Code, SESSAO-54) · **O bloco novo da bateria usou os ajudantes de outro bloco** (que moram num escopo próprio) e o erro só apareceu no fim de uma rodada de 7 minutos; na troca em massa, um nome novo colidiu com um contador que já existia (mais uma rodada perdida). *Correção:* bloco novo nasce com os seus ajudantes; antes de rodar, buscar cada nome novo no bloco — `node --check` não pega nenhum dos dois.

### E-303

- [2026-11-18] **E-303** (Claude Code, SESSAO-54) · **Remover uma função do banco quebra conferências antigas da bateria** (ela aplica tudo antes de conferir). *Correção:* procurar o nome na bateria inteira ANTES de escrever a migration e ajustar as conferências antigas no mesmo commit, dizendo o porquê.

### A-259

- [2026-11-18] **A-259** (Claude Code, SESSAO-55) · **Ensaio ×100 que se monta sozinho:** carrega o esquema + todas as migrations, reusa a semeadura do ensaio da SESSAO-47 e mede antes × depois; fora do teto, mede leitura por leitura (diz qual pesa).

### E-311

- [2026-11-18] **E-311** (Claude Code, SESSAO-55) · **Ensaio fora da bateria sem os grants que o Supabase dá por padrão ao `authenticated`.** *Correção:* repetir o bloco que concede o esquema `auth` e a leitura de `public` (menos a tabela de usuários).

### E-314

- [2026-11-23] **E-314** (Claude Code, SESSAO-56) · **"Aproveitar" para melhorar o destino da reprogramação quebrou 6 conferências antigas.** *Correção:* a bateria é quem diz o que é contrato; o que a demanda chama de "certo" não se mexe sem o dono.

### E-315

- [2026-11-23] **E-315** (Claude Code, SESSAO-56) · **Assinatura nova (drop + create) × bateria que reaplica migration antiga no meio:** a antiga recria a assinatura velha. *Correção:* reaplicar a nova logo depois, no bloco que a testa.

### A-262

- [2026-11-23] **A-262** (Claude Code, SESSAO-56) · **Regra nova do dono que revisa uma antiga:** as conferências antigas que provavam a regra velha mudam JUNTO, no mesmo commit, com o porquê ao lado. Diferente de "aproveitar": aqui é a resposta do dono.

### E-317

- [2026-11-23] **E-317** (Claude Code, SESSAO-56) · **A bateria reaplica migrations antigas no meio:** a 1ª rodada passou "verde" provando a versão velha da porta. *Correção:* toda porta recriada por uma migration nova é reaplicada no bloco que a testa.

### A-263

- [2026-11-24] **A-263** (Claude Code, subida de 24/11) · **Juntar várias entregas que acrescentam blocos à bateria no mesmo ponto:** o git encaixa o bloco novo *depois do último bloco que já existe* sempre que o contexto bate — a ordem final dos blocos pode sair diferente da ordem dos cherry-picks **sem conflito nenhum**. Conferir a ordem pelos títulos dos blocos no fim e, para cada ramo, procurar o trecho inteiro da versão do próprio ramo no arquivo final (e cada linha que ele acrescentou no meio).

### A-265

- [2026-11-24] **A-265** (Claude Code, ajuste de 24/11) · **Antes de recriar uma porta por extração, procurar todas as frentes abertas que recriam a mesma porta** (as worktrees do Escritório e os ramos não juntados): a última a aplicar ganha, e a outra perde o que acrescentou em silêncio.

### E-328

- [2026-11-25] **E-328** (Claude Code, subida de 25/11) · **A bateria aplica pela ordem do NOME do arquivo; produção, pela ordem em que se aplica.** A atualização da 53 (18/11, nunca aplicada) recriava a porta de Programar a partir de uma versão anterior ao ajuste de 24/11 (já aplicado): na bateria a de 24/11 vencia e tudo passava; em produção, aplicar a da 53 depois apagaria o aviso do ponto aproximado. *Correção:* a porta saiu da atualização antiga e foi para uma NOVA, com data depois de todas as que estão no ar, feita da versão viva + só o que a entrega trazia; a bateria prova as duas coisas juntas e que a nova = a viva + o acréscimo; a conferência de antes de aplicar compara o corpo vivo com a versão mais nova dos arquivos. Toda subida que junta frentes antigas confere cada função que elas recriam contra as atualizações que entraram na main depois.

### E-396

- [2026-12-03] **E-396** (Claude Code, SESSAO-71) · **Compor SQL com `String.replace(marcador, texto)` come um `$` de cada `$$`:** no texto de substituição do `replace` do JavaScript, `$$` quer dizer "um `$`" — os corpos das funções recriadas saíram com `$;` no lugar de `$$;` e a migration nem rodou ("syntax error at or near $"). *Correção:* substituir com uma função (`.replace(marca, () => texto)`), que não interpreta nada; e rodar a migration no banco local logo depois de compor.

### E-398

- [2026-12-04] **E-398** (Claude Code, SESSAO-72) · **Parâmetro novo com valor padrão numa função que a bateria reaplica cria DUAS funções com o mesmo nome — e o banco recusa a chamada ("function … is not unique"):** a porta de iniciar a gravação ganharia `p_video default null`; mas os blocos das chamadas e da gravação reaplicam as migrations antigas (E-81), que recriam a assinatura de 4 parâmetros ao lado da de 5. Provado no PGlite: `f(1,2)` com as duas versões dá erro de ambiguidade. *Correção:* porta NOVA com nome próprio (`plt_fn_chat_gravacao_iniciar_v2`, recriada da viva), a antiga fica intacta (a função do servidor de antes continua funcionando até a nova subir); a limpeza da antiga vai para uma sessão futura. Regra: mudar a assinatura de uma porta que outro bloco reaplica = nome novo, nunca parâmetro a mais.

### A-314

- [2026-12-10] **A-314** (Claude Code, SESSAO-75, fila) · **Apagar um conjunto marcado em muitas tabelas que apontam umas para as outras (card ↔ evento, mensagem ↔ resposta), sem ordem fixa:** em vez de escrever a ordem "filhos antes" à mão (que quebra quando uma sessão nova põe uma chave), a limpeza do modo espião roda **em voltas**: em cada volta, um `delete … where espiao = $1` por tabela, cada um no seu próprio `begin … exception when foreign_key_violation` (a tabela que ainda tem quem aponte para ela fica para a volta seguinte), até a contagem zerar (2 voltas na bateria). Antes das voltas, o que a máquina gravou **sem** a marca mas pendurado no que vai sumir sai pelas chaves estrangeiras lidas do próprio catálogo (`pg_constraint`), não de uma lista escrita. Idempotente de graça: rodar de novo acha zero.

### A-315

- [2026-12-10] **A-315** (Claude Code, SESSAO-75, fila) · **Coluna nova com valor padrão numa tabela grande e viva, sem reescrever a tabela:** `add column … uuid` (sem padrão) e, em outro comando, `alter column … set default <função>` — o padrão só vale para as linhas novas; as antigas ficam nulas sem tocar em disco. Com a função no padrão, quem grava precisa executar a função: ela mora em `public` com `grant execute … to public` (a chave de serviço e o n8n também gravam), devolvendo só o que é de quem grava.

### E-420

- [2026-12-10] **E-420** (Claude Code, SESSAO-75 rodada 2, fila; renumerada na rodada 3 — o número colidiu com uma lição da SESSAO-79) · **A trava de impressão digital de uma atualização gerada parou a bateria** quando uma atualização POSTERIOR recriou algumas das mesmas funções (o filtro do modo espião): a bateria roda todas as atualizações de novo, na ordem, e a trava da primeira não reconhecia nem a versão "de antes" nem a "dela" — era a da seguinte. *Correção:* a trava aceita também a versão marcada pela atualização posterior (o corpo traz a marca dela), porque rodar tudo de novo, na ordem, devolve a versão posterior logo em seguida. *Regra:* atualização que recria função de outra atualização gerada conta com a trava dela — marque o corpo e ensine a trava.

### A-317

- [2026-12-10] **A-317** (Claude Code, SESSAO-75 rodada 2, fila; renumerada na rodada 3 — o número colidiu com uma lição da SESSAO-79) · **Pôr um filtro em centenas de portas sem reescrever cada uma à mão:** um gerador lê a versão viva de cada porta de leitura e troca `from/join public.<tabela> a` por `from/join (select * from public.<tabela> where <filtro>) a` (o banco achata a subconsulta: o plano e os índices ficam os mesmos). Com a trava de impressão digital, como as portas da SESSAO-74. E a prova não confere a porta, confere o **resultado**: chama todas as portas como gente de fora, com os ids do que deveria estar escondido, e procura o rastro no que voltou — sem a atualização, a prova falha (conferido).

### E-421

- [2026-12-10] **E-421** (Claude Code, SESSAO-75 rodada 3, fila) · **A frente longa ficou para trás da main e os números colidiram de novo** (a segunda vez na mesma frente: a [[Memoria - Git Shell e Windows 2#E-413|E-413]] da 74 já tinha colidido): enquanto a 75 estava em revisão, a 79 entrou na main com 3 atualizações que recriam 8 portas que a 75 também recria, e com [[D-571 - O cliente retira e o pedido de retirada fora da lista sem programacao|D-571]]…[[D-579 - Os selos Nao entregue em e Pronto ha N dias na lista sem programacao|D-579]], [[Memoria - Git Shell e Windows 2#E-418|E-418]], [[Memoria - Regras de Negocio - Producao PCP Estoque e Rotas 3#E-419|E-419]] e [[Memoria - Regras de Negocio - Producao PCP Estoque e Rotas 3#A-316|A-316]] — os mesmos números que a 75 tinha usado. A trava de impressão digital teria parado a ligação (e, sem ela, a 79 seria desfeita). *Correção:* trazer a main por `cherry-pick`, gerar as portas de novo e renumerar as notas da frente. *Regra:* frente que fica aberta por mais de um dia confere a `origin/main` **a cada rodada** (`git log HEAD..origin/main`), antes de mexer, e pega os números das notas novas depois de trazer a main.

### A-325

- [2026-12-14] **A-325** (Claude Code, SESSAO-81, fila) · **Depois de apagar uma coluna, a bateria que roda TUDO duas vezes precisa do banco de antes da limpeza.** As atualizações de agosto a novembro, rodadas de novo, criam índice e regra na coluna apagada; e os blocos antigos montam gente por ela. **Como ficou:** antes da 2ª rodada o teste devolve as colunas (a limpeza, no fim da rodada, apaga de novo); depois das rodadas, a ponte da bateria antiga devolve as colunas e a regra de reserva **só no banco do teste**, com outro nome (`teste_*`), tirada das próprias atualizações de história; e um bloco antigo que reaplica "todas as seguintes" pula a limpeza. O banco das provas das permissões não tem ponte: lá a limpeza é provada.

### A-326

- [2026-12-14] **A-326** (Claude Code, SESSAO-81, fila) · **Função que uma atualização posterior recria leva a marca "RECRIADA DEPOIS DA TROCA" no corpo.** A atualização das portas de 11/12 (já ligada) tem uma trava de impressão digital que, ao rodar tudo de novo na bateria, recusa qualquer versão diferente da dela. Recriar uma porta depois (o público do aviso da peça pronta) quebrava a 2ª rodada. A trava (no gerador) passou a aceitar a versão marcada — como já aceitava a do espião. No banco real nada muda: aquela atualização já está ligada e não roda de novo. **Regra:** porta recriada depois da troca parte da versão viva e põe a marca na primeira linha do corpo.

### A-327

- [2026-12-14] **A-327** (Claude Code, SESSAO-81, fila) · **Atualização ligada não se reescreve: o gerador do catálogo aponta para o arquivo vivo.** O espelho do catálogo era gerado sempre no arquivo de 11/12 — que já está no banco real; uma permissão nova ali nunca chegaria. Desde a SESSAO-81 o gerador grava num arquivo novo (o nome mora numa constante do gerador); depois que ele for ligado, a próxima mudança troca a constante por outro arquivo novo.

### E-434

- [2026-12-14] **E-434** (Claude Code, SESSAO-82, fila) · **Um catálogo antigo reaplicado na bateria recusa o cargo que ganhou permissão nova.** O bloco da SESSAO-27 reaplica "todas as atualizações depois da minha", na ordem — e o catálogo de 11/12 (sem as permissões da 82) rodou depois que a atualização dos cargos já tinha dado ao Vendedor o "ver o painel": o recálculo do fim do arquivo parou em "A permissão … não existe no catálogo". Tirar os catálogos antigos da reaplicação quebrou outra coisa (a conversão de 11/12 usa uma função que só o catálogo de 11/12 cria). **Correção:** na reaplicação, cada arquivo de catálogo roda inteiro, mas com o corpo de `fn_catalogo` do arquivo MAIS NOVO (em produção o catálogo vigente é sempre o do mais novo). Permissão nova num cargo padrão = rodar a bateria inteira, não só o bloco.

### A-328

- [2026-12-14] **A-328** (Claude Code, SESSAO-82, fila) · **A prova do anonimato: serializar tudo e procurar os segredos.** Para provar que uma porta não vaza: montar dois donos (A e B) com dados ÚNICOS e fáceis de achar (nome, número, valor com centavos, rua, número da casa, telefone, coordenada com 5 casas), chamar TODAS as portas como A, juntar as respostas num texto só e reprovar se qualquer dado de B aparecer; conferir também as CHAVES que nunca podem sair (`card_id`, `pedido_id`, telefone) e o formato exato do item anônimo (a lista das chaves). Os ids de banco de teste são pequenos e colidem com posição e volumes — a prova dos ids é pela chave, não pelo número.

### A-340

- [2026-12-17] **A-340** (Claude Code, SESSAO-82d, fila) · **Um modo novo numa porta que já existe: ramo no começo, o resto intacto, e os blocos antigos reaplicam a nova.** Para o "modo média" recriei as portas a partir da versão viva (copiadas por intervalo de linhas da migration que as criou por último) e pus o ramo novo no começo, com `return` próprio — o caminho antigo ficou byte a byte igual. Os blocos da bateria que reaplicam as migrations antigas (82 e 82b) passaram a reaplicar a nova logo depois das suas ([[Memoria - Migrations Aplicador e Ensaio 1#E-81|E-81]]): assim as provas antigas rodam contra a versão de produção e provam que o modo de antes não mudou. Em plpgsql, variável `record` que pode não ser preenchida (o "melhor" de um laço vazio) quebra ao ler o campo — usar variáveis simples.
