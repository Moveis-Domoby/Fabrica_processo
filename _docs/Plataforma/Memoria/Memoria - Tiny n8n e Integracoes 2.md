---
titulo: "Memória de aprendizado — Tiny n8n e Integracoes (parte 2 de 2)"
tipo: memoria-tema
tema: tiny-n8n
atualizado: 2026-11-18
tags: [memoria, aprendizado, tema/tiny-n8n]
---

# 🧠 Memoria - Tiny n8n e Integracoes 2

> Lições deste tema, movidas de [[PLT - Memoria de Aprendizado]] em 18/11/2026 sem reescrever. Entrada nova entra **aqui**, na seção do tipo dela, com o id no título (`### E-NNN`); o próximo número livre está no índice.

## 🟢 Acertos que viraram padrão (A-NN)

### A-57

- [2026-10-08] **A-57** (Claude Code, SESSAO-30) · **Refazer o retrato de partida da demanda no banco E no n8n antes de levar as perguntas ao dono.** A demanda (retrato de 06/10) dizia "3 pedidos entregues no Tiny e abertos aqui"; a releitura de 08/10 achou **21** — os 3 + os **18 da carga de teste da S28** (lançados sem peças, 11 programados) — e mais 3 pedidos "Entregue" no Tiny com peça em produção/no aguardo (a pergunta 1 deixou de ser hipotética). E a API do n8n mostrou o fluxo antigo "ClickUp ROTAS → Tiny (entregue)" **rodando no próprio dia** — a equipe ainda entrega pelo ClickUp —, o que muda a recomendação de quando desligá-lo (antes de a logística passar para a plataforma, a entrega pararia de chegar ao Tiny). **Método:** uma consulta de leitura por caso da demanda (com o `now()` do banco — [[Memoria - Processo de Sessao Cofre e Dono#E-76|E-76]]) + a lista dos fluxos do n8n com as últimas execuções; pergunta ao dono leva o número de HOJE (primo do [[Memoria - Regras de Negocio - Producao PCP Estoque e Rotas 1#E-67|E-67]]: a premissa da pergunta envelhece).

### A-58

- [2026-10-08] **A-58** (Claude Code, SESSAO-30) · **A chave da API do n8n da casa só LÊ** (criar fluxo deu 403). Fluxo novo vira **arquivo importável na pasta `Fabrica n8n/`, sem segredo** — o token do Tiny vem de variável do n8n (`TINY_FABRICA_TOKEN`, a do fluxo do estoque; o do ClickUp tem o token escrito no nó) — e entra no ar com o dono (Import → Publish), com a chave da plataforma desligada até a prova. Para descobrir de onde um fluxo tira o token sem expor nada: imprimir só a FORMA do valor ("expressão `$env.X`" ou "literal de N caracteres"), nunca o valor.

### A-60

- [2026-10-09] **A-60** (Claude Code, SESSAO-30, [[D-123 - O Entregue vai ao Tiny mora dentro da automacao do Tiny|D-123]]) · **Mexer em automação PUBLICADA do n8n pela API sem quebrar:** no n8n 2.x, `PUT /workflows/{id}` numa automação publicada **republica na hora** (não há rascunho de segurança). Receita que funcionou: (1) ler a OpenAPI do próprio n8n (`/api/v1/openapi.yml`) antes; (2) guardar a cópia e o `activeVersionId` (o caminho de volta é `POST /workflows/{id}/activate {versionId}`); (3) montar o corpo a partir de `activeVersion.nodes/connections`, só ACRESCENTANDO, e provar com comparação profunda que os nós e ligações de antes vão idênticos (sem colisão de nome, id e caminho de webhook); (4) mandar `settings` só com as chaves que a API aceita (as outras o servidor mantém); (5) esperar a automação ficar ociosa; (6) depois: comparar de novo, gatilho com envio vazio e um trabalho real pequeno pela parte antiga. Automação com "salvar execução com sucesso: nenhuma" só mostra erro — a prova de sucesso é o efeito no banco. E: **conferir a CONTA do Tiny pela chave que um fluxo que já funciona usa** (comparar o resumo das chaves, nunca o valor) — o arquivo de 08/10 estava com a conta errada.

### A-64

- [2026-10-15] **A-64** (Claude Code, SESSAO-31, depois da validação) · **Teste em produção pedido pelo dono ("anexe um arquivo qualquer"):** (1) conferir antes QUEM escuta o fato que o teste gera (webhooks ativos, automações, avisos) — aqui nenhum webhook ouvia `anexo_adicionado`; (2) escolher o registro que menos confunde a equipe (o pedido da própria Loja Domoby, não o de um cliente); (3) arquivo que se anuncia como teste ("TESTE… pode apagar"); (4) conferir na tela que o teste mostrou o que devia; (5) dizer ao dono onde está e que se tira depois (o histórico guarda). Sem entrega pendente e com o card do pedido entregue arquivado, o caminho pela tela foi a janela do card de um pedido em produção.

### A-69

- [2026-10-16] **A-69** (Claude Code, SESSAO-32, insumos) · **Classe do Tiny não é tipo de estoque — o "simples" mistura revenda e insumo; o código fiscal separa, numa regra só, e o admin corrige numa tela.** No Tiny da fábrica a classe S tinha cadeiras e bases de revenda (código fiscal do capítulo 94 — móveis) junto com fita, bucha, sapata, cola, thinner. Contar toda S como móvel inflou "móveis em estoque" (4.895 — eram 130) e deixou a fila do Tiny transformar insumo em milhares de cartões (≈4.765 → 5.090 em poucas horas, até a correção). **Padrão:** o tipo é coluna calculada e guardada (`coalesce(à mão, automático)` por função imutável) e TODAS as contas leem a coluna — nunca a regra copiada em cada função; o admin corrige em Configurações sem código ([[D-138 - SESSAO-32 o OK dos indices e os insumos separados dos moveis|D-138]]). Antes de criar coluna calculada numa tabela que outro sistema grava, conferir que quem grava lista as colunas (o `fn_upsert_produto` lista — um insert genérico quebraria). E a foto antes/depois no banco real (contagem por tipo, Top X, fila, resumo, como a pessoa) é o que prova que só a conta mudou.

### A-70

- [2026-10-16] **A-70** (Claude Code, SESSAO-32, Comercial) · **View sobre o JSON bruto é custo pago a cada leitura — a tela pronta se mantém no fato; e filtro de data em "ou" de ramos esconde o índice.** `vendas_marketing` desmontava os 5.568 pedidos do Tiny a cada leitura (3,3 s); a projeção (`plt_comercial_*`) é refeita por gatilho à prova de falha só para o pedido/cliente que mudou, com reconstrução e conferência (`fn_comercial_conferir` = 0) e pendentes refeitos na próxima gravação — nada de relógio. Prova: porta antiga com outro nome × nova, na bateria e no banco real desfeito. E o filtro `(modo = all) or (ini is null and fim is null) or (ini and data >= ini) or …` faz o planejador varrer a tabela (20–40 ms); resolver os limites uma vez e escrever `data >= coalesce(ini, -infinity) and data <= coalesce(fim, infinity) or (sem limites and data is null)` dá o MESMO recorte com o índice (3 ms) — inclusive no plano genérico.

### A-71

- [2026-10-16] **A-71** (Claude Code, SESSAO-32, [[D-140 - SESSAO-32 pedido excluido no Tiny nao existe em nenhum modulo|D-140]]) · **Uma verdade só para todos os módulos — e conferência que só CONTA o que não achou esconde divergência.** O Tiny não avisa exclusão; a conferência da madrugada ouvia "Pedido não localizado" do 13622 toda noite e só somava em "não encontrados" — o pedido ficou 8 dias vivo no Comercial (outubro R$ 14.051,90 a mais que o Tiny), na lista de Pedidos e com 32 cartões na produção. **Padrão:** todo veredito da conferência vira fato aplicado (marcação + reação), e a marcação é uma só, lida por todos os módulos (o dono: "fábrica e comercial devem reagir às mesmas tabelas, aos mesmos dados"). **Receita da diferença:** valor do Tiny × plataforma por mês → a diferença bate com a soma de quais pedidos? (aqui, um só, ao centavo) → a fila da conferência guarda a resposta do Tiny para cada um. E bloco à prova de falha que engole erro precisa de prova na bateria do efeito (o arquivamento falhava em silêncio por causa da origem — `fn_validar_api`).

### A-72

- [2026-10-16] **A-72** (Claude Code, SESSAO-33) · **Sessão na nuvem com os sites oficiais do Tiny bloqueados (403 da política de rede): o Swagger oficial da v3 tem espelho público no GitHub, e o GitHub passa.** `github.com/opastorello/olist-mcp-server` guarda o `swagger.json` ("Olist ERP API v3", versão 3.1, 28/02/2026, baixado da URL oficial do Swagger) — clonado só para leitura, fora do repositório; somado ao que o cofre já conferiu e aos dados reais que o banco guarda (o `raw` de cada cópia do Tiny), dá fonte para cada linha sem inventar. **Não contornar a política** (nada de buscar a internet por outro serviço, nem pelo banco); avisar o dono do endereço bloqueado e de como liberar (menu do ambiente → Editar → Acesso à rede). De quebra: essa versão não tem logs de movimentação, depósitos nem orçamentos — afirmação do plano 003 a reconferir.

### A-77

- [2026-10-17] **A-77** (Claude Code, SESSAO-33 — em casa) · **Tabela de linha única que passa a ter duas: auditar leitores E escritores antes de a 2ª linha nascer.** Leitores: as funções publicadas (fonte de cada uma), as funções do banco (`prosrc`), visões, `cron.job` e o `pg_stat_statements` (pega quem não está no código) — na `tiny_auth` todos filtravam pelo `id`. Os riscos estavam nos **escritores**: a manutenção que apaga a tabela inteira e recarrega, e o modo de teste do renovador que grava sempre na linha 1. No `ILIKE`, o `_` casa qualquer caractere (o `tiny-auth-refresh-cron` "casou" `tiny_auth`) — escapar (`\_`) ou conferir à mão. Trabalho pesado de leitura vai para um ajudante: a conversa recebe só o veredito.

### A-78

- [2026-10-18] **A-78** (Claude Code, SESSAO-33 — em casa) · **Tiny: o que só aparece ao vivo.** (1) A opção "Aplicativos" (API v3) só existe com a extensão grátis **"Gestão de Aplicativos"** (plano a partir de Construa) e **cada empresa precisa do próprio aplicativo** — a fábrica não tinha. (2) Loja e fábrica estão no **mesmo login** — troca-se pelo **Multiempresa** (não pedir para sair e entrar). (3) A autorização volta na hora quando a sessão do Tiny está aberta no mesmo navegador; a 1ª tentativa, sem ela, morreu na tela de login sem voltar à função (nenhum GET no registro). (4) **O plano da LOJA só aceita filtro de data dos últimos 2 anos** (código 31) — a fábrica aceitou 2015; janela que começa em 2015 tem de começar no piso do plano. (5) O aplicativo da loja (Comercial) não tem "Ordem de Compra" (403). **Lição: antes de desenhar janela de data ou recurso da API nova, perguntar ao Tiny de verdade (1 chamada) em cada conta — a documentação não diz o plano de quem chama.**

### A-82

- [2026-10-18] **A-82** (Claude Code, SESSAO-33 — conferindo a carga do Tiny) · **`succeeded` no histórico do relógio que chama `net.http_post` só diz que o pedido SAIU** — não que a função fez o trabalho (o renovador respondeu "ainda válido" e não renovou, e o relógio marcou sucesso). A prova é o efeito no banco (o `updated_at` da linha do token, o status da linha da fila) ou a resposta guardada do pedido. Na mesma linha: o "bateu com o Tiny?" se confere refazendo no banco a conta do painel (as janelas da contagem mais recente + `plt_privado.fn_tiny_aqui` de agora) antes de abrir a tela — e a carga se acompanha pela própria fila (a frente pelo id, o ritmo a cada 10 min, o que falta por tipo), sem chamar o Tiny.

### A-100

- [2026-10-21] **A-100** (Claude Code, supervisor da SESSAO-38) · **A bateria tem um bloco que depende do RELÓGIO:** "SESSAO-33 · o fluxo do n8n … ponta a ponta" falha das 00h às 06h de Natal porque `fn_tiny_fabrica_em_varredura()` tira a conta da fábrica do lote na madrugada — não é defeito de quem está mexendo (provado: falha igual sem a migration nova). Dívida: congelar o relógio no bloco. Junto: o teste "o dono toca no botão" da tela de API falha só na suíte inteira (instável).

### A-119

- [2026-10-27] **A-119** (Claude Code, SESSAO-41) · **"Muda aqui, mas o Tiny manda se mudar lá":** guardar junto da data da plataforma a data do Tiny daquele momento; a que vale é derivada (`fn_data_entrega` nas portas, junção nas visões que muitas portas leem) — o Tiny mudou depois, a da plataforma deixa de valer sozinha, sem gatilho na integração e sem tocar a tabela dela.

### A-135

- [2026-11-04] **A-135** (Claude Code, SESSAO-44) · **Itens que o Tiny mudou, sem guardar cópia:** o gatilho adiado `after update of raw … when ((old.raw -> 'itens') is distinct from (new.raw -> 'itens'))` recebe a lista de ANTES no `old.raw` — basta resumir as duas listas pelas mesmas regras (frete fora, quantidade arredondada, chave de produto) e comparar. No COMMIT os itens novos já estão gravados ([[Memoria - Banco e SQL 2#A-47|A-47]]).

### A-223

- [2026-11-12] **A-223** (Claude Code, SESSAO-50 · frente 4) · **Vontade nova na fila de saída do Tiny = conferir antes a lista do fluxo do n8n:** o nó "Validar pedido" do fluxo da situação do pedido (dentro do workflow principal) só deixa passar as situações da lista `PERMITIDAS` — sem `cancelado` nela, a fila reenviaria o cancelamento a cada 3 min para sempre (a linha nunca fecha). A lista é somada na subida, pela API do n8n (cópia antes, comparação depois, volta pela versão). E `plt_privado.fn_tiny_situacao_api` também não traduzia `cancelado` — somado na migration.

### A-224

- [2026-11-12] **A-224** (Claude Code, SESSAO-50 · frente 3) · **O "não localizado" do Tiny só vale na conta da LOJA:** a conta da fábrica responde "não localizado" para pedido que é da outra empresa — a detecção de excluído ficou presa a `conta = 'loja'` (a bateria prova: o da fábrica não marca nada).

### A-225

- [2026-11-12] **A-225** (Claude Code, SESSAO-50 · bloco A, regra 10) · **Coluna nova em tabela da integração muda a impressão digital que o aplicador confere** (regra 10: a estrutura da integração não muda) → dado novo por item do pedido mora numa tabela da plataforma com a mesma chave (`plt_itens_observacao (pedido_id, seq)`, apagada junto com o pedido), escrita pelo mesmo caminho que grava os itens.

### E-313

- [2026-11-23] **E-313** (Claude Code, SESSAO-56) · **Serviço gratuito sem chave, chamado do servidor, foi cortado sem aviso** (o Nominatim) e a tela ficou dias "procurando no mapa…". *Correção:* toda dependência externa precisa de uma falha VISÍVEL na tela, não silenciosa — a busca ganhou buscador com chave, reserva, disjuntor, faixa e aviso no sino.

### E-321

- [2026-11-24] **E-321** (Claude Code, SESSAO-57) · **Resposta "de lugar" de um geocodificador (bairro, cidade, área do CEP) foi tratada como "achou"** no modo livre da busca digitada — o pino caiu a ~5 km da casa com cara de certo (o 13961). *Correção:* todo modo de busca separa rua/casa de lugar; lugar vira "não achei" + onde abrir o mapa.

### E-322

- [2026-11-24] **E-322** (Claude Code, SESSAO-57) · **Cache de busca gravado com a regra errada contamina as consultas seguintes** (o bairro gravado como se fosse a rua). *Correção:* quando a regra muda, o cache daquela classe de chave é ignorado ou versionado (as chaves da busca digitada deixaram de ser lidas).

### E-324

- [2026-11-24] **E-324** (Claude Code, validação de 24/11) · **O degrau de apoio também é cortado do servidor e falha em silêncio:** o serviço de CEP respondia HTTP 429 a todas as chamadas da função — a rua não achada caía no centro da cidade e a conferência do pino nunca perguntava, sem ninguém saber (a falha visível da [[#E-313|E-313]] cobria só o buscador principal). *Correção:* o CEP passou a ser consultado pelo navegador (o serviço aceita chamada direta), com o servidor de reserva.

### E-326

- [2026-11-24] **E-326** (Claude Code, validação de 24/11) · **"O CEP é de outra rua" estava errado:** o serviço de CEP e o mapa ainda chamam a rua pelo nome antigo. *Correção:* antes de dizer que o endereço está errado, conferir o nome oficial da rua do CEP nos Correios (ViaCEP).

### A-305

- [2026-12-09] **A-305** (Claude Code, SESSAO-77) · **Envio para fora que cai no meio é "não sei", não é "falhou".** Tempo esgotado ou erro 5xx no pedido que manda a mensagem não diz se ela saiu; devolver para a fila e mandar de novo a cada minuto enche o cliente de mensagens repetidas. *Padrão:* só o pedido que MANDA marca a tentativa como incerta; a próxima procura o que já saiu antes de mandar. E o que vem depois do envio (etiqueta, registro) nunca o desfaz.

### A-312

- [2026-12-09] **A-312** (Claude Code, SESSAO-78, fila) · **Prévia da tela e envio do servidor com a MESMA regra: a busca numa porta do banco, o formato no arquivo de regras puro.** A porta (`plt_fn_disparo_pedidos`) devolve o dado bruto do último pedido — a tela pede a lista inteira numa requisição, o envio pede o membro dele na hora; o formato (data, valor, "e mais N"), as faltas e a limpeza das regras da Meta moram em `interleads-puro.ts`, que a tela e as funções importam. Nada da regra se repete em dois lugares; o teste do arquivo puro vale para os dois lados. Bom também para o aviso: a conta de "quem não vai receber" é a mesma função que o envio usa para recusar ([[D-561 - Falta o dado da variavel a mensagem nao sai|D-561]]).


### A-320

- [2026-12-11] **A-320** (Claude Code, SESSAO-80, fila) · **O fluxo com a Interleads em duas metades: o banco decide e grava (uma porta da máquina por passo, testada na bateria), o servidor só conversa (testado no Vitest com a Interleads falsa).** A mensagem da véspera: `preparar` (quem recebe), `anotar` (cada fato — o aviso é projeção por gatilho), `responder` (selo, sair da rota, sino) e `para_encerrar`; o servidor só manda mensagem, etiqueta e time, e anota o que fez. A reivindicação ("enviando" só de pendente/tentar) e o fato com a mensagem do cliente como chave única garantem "nunca duas vezes" e "o mesmo evento duas vezes não muda nada" no banco, não no código. Vale para o próximo fluxo automático (o aviso de hoje, a saída, o "você é o próximo").

### A-380

- [2026-12-23] **A-380** (Claude Code, SESSAO-93, fila) · **Rodar o programa de outra pessoa (o FACTORY) sem tocar nele: cópia provisória, APPDATA próprio e retrato antes/depois.** O puxador copia a pasta de dados e o plugin do FACTORY para uma pasta provisória, roda o leitor dele com `APPDATA` apontando para a cópia (a trava de só leitura dele ligada), um processo por móvel, e apaga a cópia no fim. A prova de que nada foi gravado é a lista de arquivos com tamanho e data (`find -printf '%T@ %s %p'`) da pasta do FACTORY e do APPDATA, antes e depois, comparada com `cmp`. Lição de bônus: **na máquina do dono outras pessoas mexem ao mesmo tempo** — no meio da sessão o Cowork abriu o SketchUp e atualizou o FACTORY duas vezes (com cópia de segurança e um LEIA.txt na pasta). Mudança no retrato não é culpa automática: ver a hora de cada arquivo contra a hora das minhas rodadas e procurar o registro de quem mexeu, antes de concluir.
### A-410

- [2026-12-24] **A-410** (Claude Code, SESSAO-96) · **A conta escondida do formato de outro programa se tira do próprio arquivo — e se confere em TODAS as peças.** O projeto do FACTORY (`.factorypcp`) às vezes traz o contorno da peça já no lugar da chapa (`_g.cont`) e às vezes não (projetos antigos: 112 peças em 23/12). Em vez de adivinhar o giro e o lado, comparei o contorno de origem com o que o FACTORY gravou: girar `ang` graus (anti-horário, y para cima) e deslocar `dx, dy` bateu, e o lado B só bateu espelhando na largura antes (`x → maior x − x`). Conferido em 1.381 de 1.381 peças dos 9 projetos da pasta (só leitura) e virou teste com as 67 peças dos anexos (`porNoLugar`). **Como usar:** para qualquer dado derivado que o outro programa grava "às vezes", escreva a conta, rode contra todos os casos em que ele gravou e só então use a conta onde ele não gravou.

### E-520

- [2026-12-28] **E-520** (Claude Code, SESSAO-97, fila) · **O Tiny recusa balanço negativo E recusa entrada/saída com quantidade zero ou negativa ("Campo quantidade inválido").** A conta do saldo trocava o balanço negativo por "saída de total − livres" sem olhar o sinal: com o depósito "Fábrica" da loja negativo (a loja vendeu sem saldo) e a plataforma ACIMA do total do Tiny, a saída saía negativa — 6 produtos parados de 06/11 a 28/12, o saldo errado no Tiny e a varredura da madrugada repetindo a falha todo dia. *Correção:* quando o alvo do depósito não é positivo, o tipo sai do sinal da diferença — falta no Tiny é **entrada** da diferença, sobra é **saída**; a bateria varre as combinações e prova que nenhuma quantidade zero ou negativa sai. Lição geral: toda escrita em sistema de fora com "tipo + quantidade" prova o sinal da quantidade em **todos** os ramos, não só no ramo que motivou a troca.
