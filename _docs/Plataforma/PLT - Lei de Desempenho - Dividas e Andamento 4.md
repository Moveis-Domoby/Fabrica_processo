---
titulo: "Lei de Desempenho — as dívidas registradas e o andamento (parte 4 de 4)"
tipo: lei-dividas
atualizado: 2026-11-25
tags: [plataforma, desempenho, dividas]
---

# ⚡ PLT - Lei de Desempenho - Dividas e Andamento 4

> O §14 de [[PLT - Lei de Desempenho e Escala]]: a tabela das dívidas e o andamento de cada sessão, em ordem de data. **Dívida nova e andamento novo entram no fim da última parte.** Partes: [[PLT - Lei de Desempenho - Dividas e Andamento 1]] · [[PLT - Lei de Desempenho - Dividas e Andamento 2]] · [[PLT - Lei de Desempenho - Dividas e Andamento 3]] · [[PLT - Lei de Desempenho - Dividas e Andamento 4]].
> Esta parte nasceu em 24/11/2026, na subida que juntou as sessões 52 a 56 (a parte 3 ia passar do teto).

**Andamento (SESSAO-52 · datas e textos certos na busca, na devolução, na lista de pedidos e na Auditoria, 18/11 — [[D-340 - A lista de pedidos ganha uma porta nova no banco com a hora do|D-340]]…[[D-345 - A Auditoria traduz a configuracao do painel de tempos na hora|D-345]]; no ramo, junto na subida de 24/11 ↪️ 25/11: ✅ no ar, banco e site, pela subida de 25/11):**
- **Requisições:** a lista de pedidos segue com uma chamada (a porta nova substitui a antiga na tela); busca e devolução, nenhuma a mais.
- **Ensaio ×100** (562.700 pedidos; 15.167 entregues, 3.033 com o dia escolhido ou corrigido): a busca 16–38 ms e a devolução 15 ms (dentro do teto; a diferença para antes é ruído); a página nova da lista = a lista de sempre + 1 a 16 ms. A junção com a função que devolve tabela virava varredura — trocada por subconsulta na chave (lição [[Memoria - Banco e SQL 2#E-295|E-295]]).
- **Pacote:** JS inicial 233,0 KB (teto 250). **Celular e tablet:** as 4 telas sem rolagem lateral.
- **Dívida nova:** a 38 (abaixo).

**Andamento (SESSAO-53 · "Entregue em parte" na Programação, na Expedição e nas Entregas do dia, 18/11 — [[D-346 - Depois que o resto e entregue o selo Entregue em parte some|D-346]]…[[D-350 - ROTAS Entregas fica como estava sem o selo novo|D-350]]; no ramo, junto na subida de 24/11 ↪️ 25/11: ✅ no ar, banco e site, pela subida de 25/11):**
- **1 requisição por tela:** nenhuma porta nova; o dado novo entra na resposta que já existia, e só o pedido entregue em parte paga a conta (10 blocos, 0,8 ms por pedido na versão final).
- **Ensaio ×100** (máquina carregada; vale a comparação e a contagem de blocos): Já programadas com 50 linhas com o selo 63.037 → 64.111 blocos (+1,7%); Entregas do dia 130 → 154 ms; Programar e Expedição sem diferença fora do ruído.
- ✅ **Pago (de produto):** o item 1 de [[D-328 - Onde o pedido mostra Entregue em parte N de M e a parada|D-328]] (fica de fora o Calendário).
- **Dívidas:** nenhuma nova. As portas da aba Programar e da Expedição seguem lentas no ×100 como já estavam (dívidas 25 e 30).

**Andamento (SESSAO-54 · Comercial: janelas da plataforma e a ordem da tabela de clientes no banco, 18/11 — [[D-351 - A janela de confirmacao do Comercial pergunta no titulo e|D-351]]…[[D-357 - A ordem da tabela de clientes viaja dentro dos filtros|D-357]]; no ramo, junto na subida de 24/11 ↪️ 25/11: ✅ no ar, banco e site, pela subida de 25/11):**
- **Requisições:** nenhuma a mais; trocar a ordem da tabela = 1 requisição (a página nova).
- ✅ **Pago (lei de requisição):** a tabela de clientes ordenava só a página que estava na tela — agora a ordem vai para o banco (vale depois de banco e site subirem).
- **Pacote:** JS inicial 233,0 KB; a lista de disparo 16,08 KB e o Painel de Recompra 16,61 KB.
- **Dívidas novas:** a 39 e a 40 (abaixo; as duas já existiam, foram medidas agora).

**Andamento (SESSAO-55 · telas que abrem com uma leitura, 18/11 — [[D-358 - A porta de abertura junta as leituras de sempre e nao as|D-358]]…[[D-367 - Ficam de fora de proposito indice novo paginacao dos cadastros|D-367]]; no ramo, junto na subida de 24/11 ↪️ 25/11: ✅ no ar, banco e site, pela subida de 25/11):**
- ✅ **Dívida 20 — paga:** a bolinha, o Meu Painel e os Meus afazeres leem a mesma resposta (uma porta).
- ↪️ **Dívida 18 — paga para:** Pessoas, Qualidade, Meu desempenho, Equipe, API e integrações, Caminhões, Automações; Tempo por setor (já estava); Controle de tempo (o "Desligar o tempo" foi de 3 para 1). **Segue aberta para:** a configuração do Estoque, Programação e Pedidos em aguardo, e o Comercial (~10 leituras, os gráficos).
- **1 requisição por tela** provada por teste de tela (14 provas); nenhum relógio buscando dado; RLS com `(select auth.uid())`; pacote 232,9 KB.
- **Ensaio ×100:** 11 de 16 portas dentro do teto; o que ficou fora são leituras antigas que a porta só junta — as dívidas 41 a 47 (abaixo).
- **Não medido:** os avisos da Supabase no banco vivo e o INP em aparelho.

**Andamento (SESSAO-56 · a busca de endereço pela Geoapify e a ordem da rota que não se mexe sozinha, 23–24/11 — [[D-368 - A busca de endereco pela Geoapify Photon de reserva Nominatim|D-368]]…[[D-389 - A chamada que so leu do guardado tambem avisa a busca fora|D-389]]; banco e função no ar em 24/11):**
- **1 requisição por tela:** abrir Rotas não ganhou leitura; o estado da busca viaja na resposta da própria busca e a faixa não consulta nada. Tirar, reprogramar e remover parada = uma chamada (a ordem vai junto); "Já programadas" deixou de ler a rota inteira antes de pôr parada (uma requisição a menos no clique).
- **Sem relógio:** a busca que falha para de insistir e tenta de novo só em gesto; o aviso no sino nasce da chamada da busca, uma vez por queda.
- **Chamada externa:** tempo limite (6 s) e disjuntor na função e na tela; a nova tentativa é do usuário.
- **Escrita idempotente:** a porta do aviso trava a linha e confere de novo (duas chamadas juntas não avisam duas vezes).
- **Dívidas:** nenhuma nova. **Não medido:** o plano no banco vivo e LCP/INP.

**Andamento (SESSAO-57 · o pino certo, e os ajustes de 24 e 25/11 — [[D-390 - A busca digitada so aceita rua ou casa o lugar vira nao achei|D-390]]…[[D-402 - O ponto do CEP e consultado pelo navegador|D-402]]):**
- **1 requisição por tela:** "N pedidos com o pino a conferir" é conta na tela, com o que "Já programadas" já traz; a aba Programar ganhou o ponto aproximado e o CEP **na porta que já tinha** (nenhuma leitura nova); o selo "Entregue em parte" entra na mesma porta (subida de 25/11).
- **Chamada externa:** a conferência do CEP roda só no clique de salvar, com tempo limite, e nunca bloqueia; o CEP pelo navegador tem tempo limite de 4 s, é lembrado uma vez por CEP na sessão e a falha não fica guardada.
- **Escolha consciente (provisória [[D-395 - A busca digitada nao usa mais a memoria de buscas|D-395]]):** "Achar no mapa" deixou de usar a memória de buscas — uma consulta ao buscador por toque (a memória antiga tinha o bairro gravado como rua). Gesto da pessoa, não relógio.
- **Dívidas:** nenhuma nova. **Não medido:** LCP/INP.

| # | Dívida | Estado |
|---|---|---|
| 38 | **A lista de pedidos com duas portas** (SESSAO-52): a porta nova (com a hora do registro) e a antiga, que segue para o site de antes. | Aberta, pequena. **Caminho:** quando o retorno da porta antiga for mudado de vez, a hora entra nela e a porta nova sai. |
| 39 | **A tabela de clientes do Comercial com 100× o volume passa do teto de 50 ms** (`fn_filter_customers`, medida na SESSAO-54): conta e ordena o resultado inteiro a cada página, pagina por deslocamento e não tem teto de página. | Aberta (já existia). **Caminho:** cursor por (última compra, chave do cliente) + total só quando a tela mostra + teto de 100. |
| 40 | **A lista de disparo abre com 4 leituras em cascata** (lista, números, membros, eventos) e relê 3 a cada aviso (SESSAO-54). ↪️ SESSAO-77: as 4 saem **juntas** (sem cascata), e o aviso relê as 4 (os eventos mostram a resposta e o motivo da falha). | Aberta (já existia). **Caminho:** a porta de abertura da tela. |
| 41 | **As metas com muitas metas:** `plt_fn_metas_painel` calcula o progresso ao vivo — 292 ms com 300 metas (Pessoas e Meu Painel). | Aberta. **Caminho:** o progresso como projeção mantida no fato, ou a 1ª página de metas menor. |
| 42 | **O tempo em afazeres do Meu desempenho:** ~300 ms em 7 dias e ~1,3 s em 90 dias com o volume ×100. | Aberta. **Caminho:** resumo por pessoa × dia mantido no gesto (como o da produção). |
| 43 | **As últimas entregas dos webhooks sem índice por data:** 79 ms com 100 mil linhas (varredura inteira). | Aberta. **Caminho:** índice por (criada_em desc, id desc) — mudança de esquema, **pede o OK do dono** — e o plano de crescimento da tabela. |
| 44 | **Listas de cadastro sem página nas configurações:** Equipe 180 KB, Automações 187 KB, os horários do "Desligar o tempo" 759 KB com o volume ×100; caminhões, chaves e webhooks. Hoje são pequenas. | Aberta. **Caminho:** página no servidor por cursor; no "Desligar o tempo", só os horários de pessoa. |
| 45 | **Meus afazeres como 1ª tela do app = 2 requisições** (a abertura do app + a porta do trabalho; antes eram 4). | Aberta. **Caminho:** a abertura do app ganhar o retrato dos afazeres — é recriar a porta do login, fora do pedido. |
| 46 | **Os catálogos de etiquetas e de campos têm validade de 5 min:** com o app aberto há mais de 5 min, a entrada na tela relê os dois. | Aberta. **Caminho:** validade infinita + invalidação por sinal, como os setores. |
| 47 | **Motivos e Visão do dia** leem as visualizações salvas numa leitura à parte, uma vez por sessão. | Aberta, pequena. **Caminho:** a porta de cada tela resolver a visualização (como a SESSAO-55 fez nos painéis). |
| 48 | **O teste de tela "Tempos de produção · a abertura > endereço limpo: UMA chamada…"** falhou na main de 24/11 (segundo o pedido da subida) — não vem das sessões 52–56. Na rodada da subida, com a máquina livre, passou (825 de 825): o mais provável é tempo esgotado com a máquina dividida. | Aberta, a observar. **Caminho:** se voltar a falhar com a máquina livre, abrir sessão própria. |

---

## 🌙 Chat 2.0 (noite de 01/12/2026) — as medições e as dívidas das 7 frentes

> Colado pela junção (SESSAO-66) dos pacotes do cofre. Pacote inicial do site com tudo junto: **237,1 KB comprimidos** (teto 250; a main 233,2). Abrir o chat = 1 leitura; abrir uma conversa = 1 leitura (+ 1 de links só com mídia). Tempo real só pelo websocket; push pela fila do pg_net, sem relógio.

#### SESSAO-60 · 5. Lei de desempenho (dívidas para a última parte de [[PLT - Lei de Desempenho - Dividas e Andamento 4]])

- Dívida ?: **busca geral** (sem tela nesta frente — a fundação só usa a busca dentro da conversa) com um termo presente em quase todas as mensagens ordena todos os achados: PGlite 0,17–0,3 s com 36 mil. Fica para a frente que ligar a tela da busca geral. Saída se pesar: limitar aos últimos N meses ou a um teto de achados.
- Nota de segurança (baixa): no "digitando…" e na presença, quem transmite diz o próprio id e nome (o Realtime não carimba quem enviou) — um participante pode fingir ser outro no "digitando…"; a conta do tablet entra na presença. A junção pode filtrar o tablet e conferir o id contra os participantes.
- ~~Dívida: a contagem das não lidas da lista~~ → resolvida na revisão r1 (índice com o autor incluído): lista 32 → 18,5 ms, abertura 33 → 21 ms no mesmo volume. Se um dia crescer muito: contador guardado por gatilho.

#### SESSAO-61 · 4. Lei de Desempenho — andamento e dívidas

- Abrir conversa com 30 mídias: 1 leitura de dados + 1 ida ao armário (contado em teste e na vitrine). Nenhum relógio buscando dado; o "ouvido" chega pelo websocket da conversa já aberto.
- **Dívida (aceita):** a limpeza dos órfãos lê o armário inteiro uma vez por dia (anti-junção, ~41 ms com 12.600 objetos no banco local). Se o armário passar de ~200 mil objetos, olhar só os últimos 30 dias.
- **Dívida (pequena):** a miniatura é de 320 px para uma bolha de ~272 px — em tela de alta densidade fica um pouco suave (o original abre no toque).

#### SESSAO-62 · Lei de Desempenho (andamento)

Abrir o chat: sem mudança. Abrir a conversa: sem ida a mais (figurinha pelo endereço público). Painel do emoji: 0 leitura do banco (o arquivo de dados é do site, 61 KB brotli, uma vez). Aba Figurinhas: 1 leitura; pacote: 1 no clique; "Ver mais": 1. Portas ×100 ≤ 10 ms (PGlite). JS inicial +0,2 KB.

#### SESSAO-63 · Lei de desempenho (andamento)

- Abrir o chat e abrir uma conversa: **sem requisição nova** (os botões usam o que o cabeçalho já tem; as chamadas vivas chegam pelo canal pessoal). Ligar = 1 ida à função; atender = 1; recusar/encerrar = 1. Histórico só no clique (a junção).
- Pacote inicial +2,9 KB; o LiveKit (152 KB) só baixa quando toca ou liga.
- **Dívida nova (registrar):** no `/tablet` o provedor das chamadas abre o canal pessoal (o chat não está montado lá) — 1 assinatura de websocket a mais por tablet. Esperado e pequeno; registrar para a conta de canais do plano gratuito.

#### SESSAO-64 · Lei de desempenho

- Portas novas medidas ×100 (73 mil gravações): ≤ 1 ms de leitura; 4 escritas em 18 ms. Nenhuma varredura sequencial.
- Rede: abrir o chat e abrir uma conversa = **0 a mais**; abrir a chamada = 0 a mais; tocar "Gravar" = 1 (a configuração) + 1 (iniciar); cada parte de 8 MB = 1 pedido ao Google (não à Supabase); parar = 2 (parar + concluir). Canal novo: nenhum (evento novo no canal pessoal + mensagem da sala do LiveKit).
- Relógios: o cronômetro da tela (1 s) e o relógio de quadros do compositor (Worker, 24 qps) **desenham**, não buscam dado.
- Dívida: nenhuma nova.

#### SESSAO-65 · 4. Lei de desempenho — dívidas

- **Dívida ?** · Página do canal de avisos com ~3.000 pessoas no PGlite ×100: 50,4 ms (no limite). A conta da ciência por mensagem (`count` por aviso) é a parte que sobra; se crescer, guardar a contagem numa projeção por gatilho.
- **Dívida ?** · Mudar o público de um canal percorre todas as pessoas ativas (gesto raro do admin; ~3.000 no ×100).
- **Dívida ?** · "Lembrar quem falta" manda um sinal por pessoa (até o público inteiro).

#### SESSAO-66 · 4. Lei de desempenho

- Push: o gatilho de cada mensagem só chama a função se alguém da conversa (fora o autor) tem aparelho assinado — junção pela chave das participações + o índice da pessoa nas assinaturas; nada de relógio (a fila do pg_net, depois do commit). Porta de quem recebe: < 1 ms no grupo de teste.
- A mensagem da chamada acha a mensagem pelo índice parcial `plt_chat_mensagens_chamada_idx` (só as de chamada) — o gatilho de "a chamada andou" não varre as mensagens.
- Dívida: o cabeçalho da conversa no celular (390 px) com ligar + vídeo + busca + menu corta o nome do grupo cedo ("Mont…") — para a auditoria (SESSAO-67) decidir se a busca vai para o menu no celular.


#### SESSAO-67 · a auditoria final (o conjunto)

Medições com volume ×100 (a pessoa em 122 conversas, 36 mil mensagens): a tabela das 10 portas mais chamadas, antes e depois, está em [[SESSAO-67 - Auditoria do Chat 2.0]] §4. Todas ≤ 50 ms, menos a busca geral no pior caso.

- ✅ A dívida do cabeçalho no celular (SESSAO-66): a lupa foi para o menu "⋮" no celular e no balão.
- ✅ Busca geral com hífen ou aspas: 2,6 s → 0,2 s (a "frase" virou "todas as palavras").
- ✅ Releituras inteiras depois de evento (conversa fora da página, "entrou", desarquivar, papel/remoção de membro) → leitura só da conversa ou mudança no lugar.
- ✅ Realtime ≈ 2,7 → ≈ 1,6 milhão de mensagens/mês (presença sai após 5 min escondida; "digitando" a cada 5 s com freio geral; lida a cada 2 s; tablet fora do sinal de mensagem).
- Dívida: **busca geral com uma palavra que está em quase todas as mensagens** — ~200 ms com ×100 (o normal: 2 ms). **Caminho:** limitar a busca geral aos últimos meses ou uma coluna de busca já calculada (~100 B por mensagem).
- Dívida: **a mensagem chega duas vezes a quem está com a conversa aberta** (canal da conversa + canal pessoal) — ~0,3 milhão/mês do Realtime. **Caminho:** um canal só por pessoa com a mensagem completa (muda o contrato de websocket das frentes).
- Dívida: **7 índices de `plt_chat_mensagens` criados sem `concurrently`** — hoje a tabela é pequena; ligar fora do expediente. **Caminho:** índice novo numa atualização própria com `concurrently` quando a tabela passar de ~1 milhão de linhas.
- Dívida: **mandar foto = 4 idas** (foto e miniatura em série + a mensagem + o link assinado da própria foto). **Caminho:** subir as duas juntas e reaproveitar o endereço local no lugar do link.

#### SESSAO-68 · as decisões do dono e o portão de qualidade

Medições ×100 (a mesma bancada da 67) e o pacote: [[SESSAO-68 - Portao de qualidade]].

- ✅ **Busca geral com palavra comum** (a dívida da 67): 155 ms (p90 554) → **27 ms (p90 29)** — a busca anda por janelas de número de mensagem, da mais nova para trás; a resposta é a mesma (provado na bateria).
- ✅ Páginas com o teto NO BANCO: 10 mensagens, 7 conversas (+ fixadas) — o navegador não consegue pedir mais.
- ✅ Pacote inicial 238,6 → **237,4 KB**: o motor das chamadas e o da presença viraram pedaços próprios (a casca fica e roda ao lado das telas); as ações das chaves só no pedaço da Configuração.
- ✅ Figurinhas: links assinados em lote, guardados até perto de vencer (abrir a aba = 1 ida de links; abrir conversa com figurinhas = 1).
- Realtime com o "online/ausente" novo: ≈ 0,36 milhão/mês da presença (só a troca de estado é anunciada; uma aba por navegador no canal) + ≈ 1,44 milhão do resto = **≈ 1,8 de 2 milhões** — cabe com ~10% de folga. **Atenção:** é a parte que mais cresce com gente nova; com mais de ~35 pessoas, rever (o caminho: anunciar só a entrada/saída e calcular o "ausente" no aparelho de quem vê).
- Dívida: ligar a chave "Chamadas" deixa a lista guardada dos OUTROS aparelhos com o "posso ligar" antigo até a pessoa reabrir o app (no aparelho do admin a lista é relida). **Caminho:** um sinal "recursos" no canal pessoal (1 mensagem por pessoa, só no gesto do admin).

## SESSAO-73 (08/12/2026) — o padrão da mídia privada

- **Mídia privada = 1 ida ao armário por desenho**, em lote e em cache, junto da leitura da tela (`criarLinks`, do chat; agora um assinador por armário). Quadro com capas e janela do card: 1 leitura + 1 ida, contado em teste e na vitrine. Nada é pedido de hora em hora: a imagem na tela guarda o link.
- Biblioteca pesada (pdf.js) só no uso: o JS inicial foi de 239,4 para 239,5 KB.
- Medido ×100 no banco local (20.000 cards vivos): o quadro do setor tem mediana de 56 ms **sem** as capas e 61 com elas — acima dos 50 ms já antes desta sessão, num volume que a fábrica não tem hoje.

## SESSAO-75 (10/12/2026) — o modo espião

- **Dívida nova — as portas ficam 2 a 4 vezes mais lentas para quem está DENTRO de um teste do modo espião** (×100 local: a programação do admin 203 → 826 ms; o quadro 63 → 165 ms). Para quem está fora, no ruído (−5% a +12%). Só afeta quem testa. **Caminho:** `EXPLAIN ANALYZE` no banco real na SESSAO-76, como admin dentro de um teste; suspeita: o guarda por linha nas gravações que as portas de leitura fazem (registro de atividade, projeções) e o filtro do espião sem índice combinado.
- **Dívida nova — 204 portas antigas leem tabela marcada sem o filtro do espião** (`supabase/testes/permissoes/espiao-divida.json`): a lista só diminui; porta nova sem o filtro reprova.
- ↪️ Rodada 2 (10/12): com o filtro do espião em 177 portas de leitura, para quem está fora a medição ×100 ficou de −29% a +5% (ruído); a lentidão dentro do teste não se repetiu (quadro 62 ms, programação do admin 179 ms). Continua a conferir na 76, no banco real. A dívida das portas sem filtro caiu de 204 para 105 (as que gravam).

## SESSAO-82b (14/12/2026) — o pedido de vaga e a reserva

- **Dívida nova — o contador da aba "Pedidos de vaga"**: a Programação de caminhão abre com **1 requisição a mais** (uma conta pelo índice do estado), só para quem vê os pedidos de vaga ([[D-630 - A logistica responde o pedido de vaga aprovar recusar desfazer e aceitar a data sugerida|D-630]]). **Caminho:** levar o número para a abertura do app (o mesmo lugar dos números do sino) ou para a porta da aba Programar.
- **Dívida nova — as reservas em "Já programadas"**: 1 requisição a mais junto da das paradas avulsas, na mesma janela de dias ([[D-631 - A reserva fecha ao programar os avisos dos pedidos de vaga e o sinal ao vivo|D-631]]). **Caminho:** a porta das paradas avulsas (ou a de "Já programadas") devolver as reservas junto.
- ↪️ Rodada 2: depois de cada gesto, 1 leitura (a do que está na tela) — o eco ao vivo do próprio gesto não relê; a lista da logística com p95 12,7 ms no ensaio local (era 80,8).
- Dentro da lei: a aba do vendedor continua com 1 requisição na abertura ("Meus pedidos de vaga" só no toque, por cursor); os pedidos de vaga por cursor (teto 50); escrita idempotente pela chave do gesto; nenhum relógio (vencida na leitura); o sinal sem dado no websocket. O ×100 e o EXPLAIN no banco real ficam para o publicador (o roteiro está no handoff).

## SESSAO-88 (22/12/2026) — os modelos do FACTORY

- **Dívida nova — a aba "Produtos do Tiny" lê a tabela de produtos da integração sem índice de nome** (a tabela da integração não se altera): no ensaio ×100 (21.400 móveis), a 1ª página com as contas e a sugestão leva **85 ms** e a busca "só sem modelo" **76 ms** (↪️ review r1: eram 117 e 276 ms; a sugestão passou a ser calculada uma vez por nome da página — com os nomes reais do catálogo, 149 → 78 ms e 198 → 98 ms) (banco local; o real tem 214 móveis — ×1 fica em poucos ms). Dentro do "nenhuma > 300 ms", acima dos 50 ms de tela. **Caminho:** se o número de móveis crescer de verdade, um índice de nome criado pela integração (com o OK do dono) ou uma projeção própria dos móveis.
- Dentro da lei: a tela abre com **1 requisição** (a lista, por cursor, com quantos esperam aprovação na mesma leitura); a aba, o detalhe e cada "Ver mais" com 1 cada; as fotos vêm do armário público (nenhuma leitura para assinar); nenhum relógio, nenhum `postgres_changes`; a sugestão pelo nome usa o "mais parecido" pelo índice GiST (`<->`), não compara com todos; ×100: lista 18 ms, busca 22 ms, detalhe 4 ms; a tela num pedaço próprio (8,3 KB comprimidos), o pacote inicial em 241 KB.

## SESSAO-83 (23/12/2026) — Painel do vendedor: Meus clientes e Meus resultados

- **Dívida nova — "Pedido em aberto" acima dos 50 ms no ensaio local** (`plt_fn_vendedor_clientes` com o filtro aberto): p95 **44–77 ms** no banco de teste (60 mil pedidos e 30 mil pessoas de um vendedor; 67–77 ms com a bateria inteira, o banco cheio de cards das outras provas). O custo **não é a tela nova**: é a regra única do pedido vivo (`vw_pedidos_vivos_regra`), que percorre todos os cards de pedido não arquivados para achar os vivos — a mesma conta das telas da rota (dívidas 24 e 25). As tabelas novas andam pelo índice (sem comprar 22–49 ms, todos 24–41, busca 28–45, janela 13–19, resultados 24–40). **Caminho:** levar o "vivo" do pedido para uma projeção mantida pelo fato (a mesma que resolveria as dívidas 24/25), ou guardar no derivado do vendedor a marca "vivo" mantida pelos gatilhos do card. Nenhum atalho foi tomado; a medição no banco real (×100 + EXPLAIN) é do publicador — ver o handoff, seção 6. ↪️ **23/12/2026, o dono:** se passar de 50 ms no real, **sobe assim mesmo** e fica esta dívida para acelerar depois (a resposta à pergunta da fila, mandada continuar às 17:14). Ensaio local depois do ajuste de 23/12 (a frase do caminhão depois do previsto): bloco sozinho 59,6 ms; bateria inteira 80,7 ms (o computador ocupado com as outras provas; as outras portas: sem comprar 32, todos 33, busca 34, janela 12, resultados 53). ↪️ **Medida no banco real (23/12/2026, 22:54, a fila ao ligar):** pedidos em aberto p95 **69 ms** (média 64; 20 chamadas como o admin escolhendo o Gabriel) — **acima dos 50**, subiu assim mesmo pela resposta do dono; a dívida segue aberta. As outras portas no real: sem comprar 36 ms, todos 35, busca 37, janela 22, resultados 7.
- Dentro da lei: 1 requisição por aba e 1 por toque (janela, filtro, mês, "Ver mais"); a busca só espera parar de digitar; listas por cursor (50, teto 100; janela 20, teto 50); ao vivo pelos avisos que já existem, sem relógio nem `postgres_changes`; as duas abas em pedaços próprios (3,9 e 3,0 KB comprimidos).

## SESSAO-99 (28/12/2026) — "Menos comprados" só com o catálogo

- **Dívida nova — "Personalizados e avulsos" do período inteiro lê o rabo inteiro.** A lista do que ficou fora é, por natureza, o rabo de nomes únicos (personalizado, sob medida, avulso), que cresce com os pedidos; a porta classifica todas as linhas do período a cada leitura. Ensaio ×100 no banco local (348 mil linhas na conta): ~1,2–2,5 s; um mês: bem menos. O banco local é várias vezes mais lento que o Postgres de verdade — a medida em produção (só leitura) está no handoff para o publicador. **O que pagaria:** guardar a classificação no fato (gatilho também no cadastro de produtos) e só a regra dos 90 dias na leitura. Não é a opção que abre (é a terceira escolha do filtro).
- **"Só catálogo" e "Não vendeu nada"** leem pela conta por código e pelo índice ([[Memoria - Desempenho e Tempo Real#A-421|A-421]]): ensaio ×100 local ~110–250 ms (antes do caminho curto, ~900–1.000 ms); a medida em produção vai no handoff.
- Dentro da lei: **1 leitura a mais** na abertura do Dashboard (a do quadro); 1 por troca de opção, por "Mostrar mais 30" e por toque na lixeira (pede só a primeira página, do tamanho que estava na tela); "Todos" não lê nada (é a lista de antes, que já veio); nenhum relógio, nenhum `postgres_changes`; JS inicial 208,7 KB (a casca não mudou).

## SESSAO-101 (29/12/2026) — o Comercial sem cancelados nem devolvidos

- **Dentro da lei:** nenhuma leitura a mais na abertura do Dashboard comercial e do Painel de recompra (a leitura dos números trocou de porta e trouxe junto a linha "Fora da conta"); o histórico continua com uma leitura por janela; nenhum relógio, nenhum `postgres_changes`; JS inicial 208,3 KB.
- **Os de fora** (a linha "Fora da conta" e o filtro "Cancelados e devolvidos" de um mês) saem pelo índice parcial próprio: ensaio ×100 no banco local (614 mil vendas, 21 mil de fora) **14–17 ms**; o histórico de um cliente 4 ms.
- **Dívida nova (a medir em produção) — o "período inteiro" das portas de números e de clientes.** No mesmo ensaio local: números do período inteiro p95 550 ms (o caminho pronto de sempre + a soma dos de fora), clientes do período inteiro 1,0 s (o caminho pronto de sempre, que conta a lista inteira de clientes) e "Cancelados e devolvidos" do período inteiro 0,6 s; os de um mês, no padrão, 170–320 ms. São os caminhos de antes com um filtro a mais; o banco local é várias vezes mais lento que o Postgres. A medida que vale é a do publicador ([[handoff_2026_12_29_sessao101_comercial_sem_cancelados]], §6 passo 3); se passar de 300 ms no real, o remédio é a soma pronta dos de fora por mês (como a do mês das vendas) e o total de clientes guardado. ✅ **Medido no banco real em 30/12/2026 (fila): números do período inteiro 9 ms, clientes do período inteiro 79 ms, "Cancelados e devolvidos" do período inteiro 64 ms — tudo abaixo de 300 ms; dívida fechada.**
