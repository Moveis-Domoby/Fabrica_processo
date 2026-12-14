---
titulo: "SESSAO-82 — Painel do vendedor: a Programação da rota anônima, a simulação, o pedido de vaga e a reserva com prazo"
tipo: demanda
status: entregue no ramo (parte — frentes 1 a 5, 8 e 9; as 6 e 7 vão para a 82b)
data: 2026-12-14
atualizado: 2026-12-14
tags: [plataforma, demanda, comercial, rotas, permissoes, area/comercial, area/logistica-rotas, area/acesso-usuarios]
---

> Gravada pela fila do Escritório em 14/12/2026 a partir do pedido do dono (o arquivo da fila: `_escritorio/handoffs/sessao-82-painel-do-vendedor-rota-prompt-claude-code.md`). O pedido é a demanda inteira; aqui fica fiel, sem os números do banco (no diário) e sem os endereços das tarefas.

# 🎯 SESSAO-82 — Painel do vendedor: a Programação da rota anônima, a simulação, o pedido de vaga e a reserva com prazo

**Origem:** pedido do dono no chat, em 14/12/2026 às 04:52, e as respostas dele às 05:00. O plano inteiro está no projeto do Claude (fora do alcance da fila); este pedido é completo sem ele.
**Estado:** na fila do Escritório desde 14/12, por ordem do dono ("Vai pra fila", 07:19). As decisões provisórias do plano não foram revisadas por ele: seguem provisórias.
**Número:** 82. A 81 é a dos acertos das permissões e da limpeza dos campos antigos (aprovada; a publicação parou às 07:12 de 14/12, fora da janela, e espera a madrugada). Se 82 estiver ocupado no cofre, use o próximo livre e diga no reporte. Continuação desta frente: 82b.
**Frente:** `sessao-82-painel-do-vendedor-rota`. **Nasce da frente da 81** (`sessao-81-permissoes-acertos-e-limpeza`, aprovada e ainda não publicada), porque as duas mexem no catálogo de permissões e nos cargos.
- Leia o reporte, as revisões e a publicação da 81 em `_escritorio\handoffs\sessao-81-permissoes-acertos-e-limpeza-*.md` antes de codar.
- As suas atualizações do banco vêm **depois** das da 81: carimbo a partir de `20261214160000`.
- A 81 apaga 4 campos antigos de `plt_usuarios` (nível antigo, módulos, super admin antigo e "pode ajudar") e tira a prova "ninguém perdeu nada" da bateria. Não use nem recrie nada disso.
**A demanda não existe no cofre.** Este pedido é a demanda inteira. Grave-a em `_docs/Plataforma/Demandas/SESSAO-82 - Painel do Vendedor - Programacao da Rota.md`, dentro do teto de 25 KB (os números de "O que os dados dizem" podem ir para o diário), e acrescente a linha na Ordem das Sessões.

## O pedido do dono (texto fiel)
> **14/12, 04:52** — "Eu preciso de uma tela para os vendedores, eles nao terao praticamente nadda de permissoes alem dessa tela, do chat interno completo e das coisas pessoais, como afazeres e coisas do tipo
> - Essa tela ficara dento do setor comercial
> - O que eles porecisam ver nessa tela navegavel entre abas internas -> Meu clientes/ meus resultados/ Programação da rota (Essa é a principal por enquanto, por isso planeje bem em como fazer ela, pois precisamos que os vendedores vejam as datas para quando tem vaga no caminhão, porem sem conseguir alterar nada de nenhum caminhão, eles devem conseguir simular uma adição de pedido na rota para ver como ficaria o pedido que eles querem adicionar dentro da rota ja montada, caso eles vejam, que faz sentido enviam a solicitação para que a logistica avalie o pedido e confirme ou recuse a possibilidade, se recusar, eles podem sugerir uma data para incluir aquele pedido, a logistica deve ver o valor e a quantidade simulada de moveis, a partir da solicitação do vendedor, ele digita o movel que está simulando e os valores da venda, eles conseguem ver a programação de forma anonima na tela deles, vendo apenas o volume de cada pedido, sem ver nome do cliente, valor da venda, moveis inclusos (os moveis devem ver apenas a quantidade de volumes), a menos que sejam clientes deles, se o cliente for deles, eles veem tudo), planeje tudo a partir da minha ideia aqui"
>
> **05:00, as respostas dele:**
> - aprovada pela logística → **"Vira reserva com prazo"**;
> - vaga → **"Vamos subir para cubagem, logo mais iremos para uma calculadora de carga, mas por enquanto vamos por volumes com limite por caminhão"**;
> - pedidos de outros vendedores → **"Bairro e cidade, sem endereço"**.

**Esta sessão:** a casca do Painel do vendedor com as três abas e a aba **Programação da rota** completa. As abas Meus clientes e Meus resultados são a SESSAO-83: aqui elas nascem só como aba com "Em breve".

## Leitura da sessão
- **Mapas:** [[MOC - Logistica e ROTAS]] · [[MOC - Comercial]] · [[MOC - Acesso e Usuarios]]
- **Permissões:** [[PLT - Como Funcionam as Permissoes]] (catálogo, motor, espião, guarda dos botões)
- **Decisões:**
  - [[D-108 - A rota da Programacao e calculada PELAS RUAS parte da fabrica|D-108]] · [[D-109 - A ordem das paradas a sugestao e a do mais perto mas qualquer|D-109]] · [[D-111 - A Programacao em duas abas Programar e Ja programadas itens|D-111]] · [[D-128 - Varias rotas por dia no mesmo caminhao cada rota com o seu|D-128]] · [[D-175 - O CALENDARIO da programacao um modo de ver dentro de Rotas|D-175]] · [[D-193 - O ENDERECO DE ENTREGA DO PEDIDO vale na logistica inteiro sem|D-193]]
  - [[D-202 - OS AVISOS QUE CADA UM RECEBE ESCOLHIDOS EM CONFIGURACOES|D-202]] · [[D-540 - Nivel area e cargo a base nova das permissoes|D-540]] · [[D-544 - Toda tela botao e porta nova nasce no catalogo com area e|D-544]] · [[D-551 - Alcance diferente vira permissao separada|D-551]] · [[D-568 - Os vendedores ganham o Comercial inteiro menos a Interleads|D-568]] (esta sessão a substitui) · [[D-570 - O modo espiao a marca o guarda e a limpeza sem tabela nova|D-570]] · [[D-592 - A janela de chegada por rota e o Sai as|D-592]]
- **Banco:** [[Banco - Logistica ROTAS e Entregas 1]] · [[Banco - Logistica ROTAS e Entregas 2]] · [[Banco - Logistica ROTAS e Entregas 3]] · [[Banco - Usuarios Acesso e Logs]] · [[Banco - Comercial]] (só o que tocar)
- **Design:** [[Design - Logistica ROTAS e Pedidos]] · [[Design - Navegacao Menu Cabecalho e Perfil]]
- **Handoffs:** o da 81 · [[handoff_2026_12_10_sessao79_programacao_sem_pedido_esquecido|79]] · [[handoff_2026_12_11_sessao80_mensagem_da_vespera|80]]
- [[PLT - Lei de Desempenho e Escala]]

## O que os dados dizem

Os números lidos no banco vivo em 14/12 às 05:10 estão no diário: [[SESSAO-82]] (seção "O que os dados dizem").

## O que fazer

### Frente 1 · O vendedor só com o Painel, o chat e o que é pessoal
- **Catálogo** (`src/permissoes/catalogo.ts`, com `hoje: ''`). Nomes finais com a sessão; na tela, sempre em português:
  - Comercial › "Painel do vendedor":
    - ver o painel (operador);
    - ver o painel de qualquer vendedor (admin; alcance diferente = permissão separada);
    - pedir vaga (operador).
  - Rotas › "Pedidos de vaga":
    - ver os pedidos de vaga (administrativo);
    - responder: aprovar, recusar, sugerir e desfazer (administrativo).
  - Rotas › "Capacidade dos caminhões": definir o limite, as saídas, quem vê e fechar dia ou saída (administrativo).
- **O cargo Vendedor** passa a ter só:
  - o chat que tem hoje: `chat.conversar`, `chat.gravar`, `chat.grupo.criar`, `chat.ligar`, `chat.mencionar_todos`, `chat.mensagem.fixar`;
  - `inicio.sugestoes.enviar`;
  - ver o painel e pedir vaga.
  - Todo o resto sai: Rotas, PCP, Logística, Pedidos, Produção, o Comercial antigo e `avisos.logistica`.
  - As telas livres (Meu painel, Meus afazeres, Meu perfil, Avisos) continuam, porque não pedem permissão.
  - **Mudança de dado autorizada pelo dono** (texto fiel acima: "praticamente nada de permissões além dessa tela, do chat interno completo e das coisas pessoais"). Vai como atualização do banco, aplicada só pelo publicador.
- **[[D-568 - Os vendedores ganham o Comercial inteiro menos a Interleads|D-568]] é revista** por uma decisão nova. **Esta não é provisória:** foi o dono quem decidiu.
- **Os cargos que hoje têm `rotas.programacao.programar`** (`adm_logistica`, `adm_pcp_logistica`, `operador_rotas`) ganham ver e responder pedidos de vaga e definir a capacidade *(provisória: "a logística avalia" está no pedido)*. Também é atualização do banco pelo publicador.
- **A pessoa ligada ao vendedor do Tiny:**
  - Em Configurações › Equipe, um campo "Vendedor no Tiny" (lista dos `id_vendedor` distintos que aparecem nos pedidos, com o nome mais recente). Grava o **código**, não o nome *(provisória)*.
  - Coluna nova em `plt_usuarios`, com a leitura por coluna e o grant explícito ([[Memoria - Acesso Seguranca e Credenciais#E-50|E-50]]).
  - Quem edita: quem já edita a pessoa na Equipe.
  - Ninguém tem dois vendedores; o mesmo código não fica em duas pessoas.
- **Pedido de outro vendedor, sem vendedor ou da fábrica** fica anônimo para todo vendedor.

### Frente 2 · A capacidade dos caminhões (Configurações › Caminhões)
- **Por caminhão:**
  - limite de volumes por saída (número inteiro, vazio = não definido);
  - saídas por dia de segunda a sexta e no sábado (padrão vazio; domingo sem saída);
  - "Aparece para os vendedores" (nasce desligado).
  - Colunas em `plt_caminhoes` ([[D-047 - Regra permanente nenhuma tabela nova se uma existente pode|D-47]]).
  - **Unidade da carga:** guarde o limite de um jeito que permita trocar volumes por m³ sem refazer as telas (ver a Frente 3).
- **Fechar um dia ou uma saída** (feriado, caminhão na oficina), com o motivo:
  - Avalie reaproveitar `plt_rotas_saida` (chave dia + caminhão + rota, onde mora o "Sai às") com um "fechada" e o motivo. Fechar o dia = todas as saídas daquele caminhão, ou de todos.
  - Se não servir, diga por quê na decisão.
- **Validade da reserva sem pedido:** um ajuste geral, padrão de 48 h *(provisória)*.
- **Quem mexe:** a permissão de capacidade. A tela de Caminhões, hoje só de admin, mostra esses campos a quem tem essa permissão, mesmo sem poder editar o resto do caminhão.
- **Nada nasce preenchido.** O caminhão sem limite ou desligado não aparece para o vendedor. A tela dele diz "A logística ainda não abriu vagas para os vendedores" quando nenhum caminhão está visível.

### Frente 3 · A regra única da carga e a ocupação
- **Uma regra só no banco** para a carga de um pedido: a de hoje, em volumes.
  - A entrega do dia e as portas novas leem a mesma regra.
  - Ela devolve o número **e a unidade** ("volumes"). A tela mostra a unidade que vem do banco.
  - Quando a cubagem vier, muda a regra, não as telas.
- **A ocupação de uma saída** (dia + caminhão + rota) é o que já está programado ali mais as reservas ativas daquela saída.
- **A ocupação do dia** é a soma das saídas mais os **previstos sem caminhão** daquele dia.
- **A capacidade do dia** é a soma dos limites das saídas abertas dos caminhões visíveis.
- **Paradas avulsas** contam como parada, com 0 volume.

### Frente 4 · O Painel do vendedor › Programação da rota (a tela)
- **Rota:** uma só no Comercial, por exemplo `/comercial/painel-do-vendedor`, com as abas internas.
  - A aba vai no endereço (`?aba=`) para dar ligação direta *(provisória)*.
  - No menu Comercial: "Painel do vendedor".
  - Abre na aba **Programação da rota**. As outras duas mostram "Em breve" e são a 83.
- **Calendário de vagas:**
  - As próximas 3 semanas *(provisória)*, só os dias com saída de algum caminhão visível. Uma requisição na abertura.
  - Cada dia mostra uma barra em volumes com quatro partes: na rota, reservado, previsto e livre.
  - E o rótulo com ícone e texto: "Folgado", "Apertado" (80% ou mais) ou "Lotado". Dia fechado: "Sem saída", com o motivo.
- **O dia** (uma requisição no toque): as saídas, por caminhão e saída, com o "Sai às" quando existe e "X de Y volumes".
  - **As paradas na ordem salva** (ou a sugestão, como a Programação já faz):
    - pedido de outro: posição · bairro, cidade · volumes · estado (pronto, em produção, no PCP);
    - pedido do vendedor: cliente, número, móveis, valor e endereço, com o selo "seu cliente";
    - reserva de outro: "Reserva" · bairro, cidade · volumes;
    - reserva dele: tudo;
    - parada avulsa: "Outra parada".
  - **Embaixo, os previstos sem caminhão:** quantidade, volumes e os bairros (os dele, completos).
- **Sem mapa com traçado para o vendedor** *(provisória)*. O traçado revela as casas. Pino, só o do cliente dele.
- **Admin** (ver de qualquer vendedor): um seletor de vendedor no topo. Sem vendedor escolhido, vê tudo aberto.
- **Pessoa sem vendedor do Tiny ligado:** a tela abre, mostra tudo anônimo e avisa "Peça ao administrador para ligar sua conta ao seu cadastro de vendedor no Tiny".
- **Celular primeiro:** o vendedor vive no celular. Use 375 de largura e alvos de 44 px.
- **Ao vivo:**
  - O vendedor recebe pelo websocket um sinal **sem dado** ("o dia X mudou"), num tópico de área próprio do padrão `plt-aviso:` com acesso pela permissão. A tela busca de novo só aquele dia.
  - O sinal nasce dos fatos que já existem: programar, desprogramar, ordenar, entregar, não entregue, pedido de vaga e capacidade.
  - Nada de relógio, nada de `postgres_changes`.

### Frente 5 · A simulação
- **"Simular um pedido"** pede:
  - **Endereço:** pela busca de endereço da Programação, com o pino. O resultado guarda ponto, bairro e cidade.
  - **Móveis:** busca no catálogo (`produtos` ativos, paginada no servidor, por nome) com a quantidade; os volumes saem pela regra da Frente 3. Móvel fora do catálogo: nome livre e volumes digitados.
  - **O id do produto não é o id do item vendido.** Mostre o nome do produto como ele está; a ligação com o item vendido é a de `fn_produto_do_item`.
  - **Valor da venda** (obrigatório). **Nome do cliente** e **observação** (opcionais).
  - **Data desejada**, ou "melhores datas".
- **A resposta, para cada saída do dia** (e, em "melhores datas", das próximas saídas com vaga, até 5):
  - "Cabe" ou "Passa do limite em N volumes";
  - a posição sugerida pela inserção mais barata em linha reta: "entre {bairro A} e {bairro B}";
  - a melhor saída em destaque.
- **O acréscimo em km e minutos pelas ruas** só no toque da saída, calculado **no servidor**:
  - Pode ser um modo novo da `calcular-rota` ou uma função nova. Ela lê os pontos da saída pelo dia, caminhão e rota, confere a permissão por `plt_fn_servidor_pode` e devolve **só números**: km e minutos sem e com o pedido e a posição. Nunca devolve a geometria nem os pontos.
  - Respeite o cache e o limite do serviço de rotas (1 pedido por segundo, User-Agent identificado).
  - Serviço fora do ar: mostra a estimativa em linha reta, com aviso.
- **A simulação não grava nada.** Ela só vira registro quando o vendedor pede a vaga.

### Frente 6 · O pedido de vaga e a reserva (lado do vendedor)
- **"Pedir esta vaga"** grava o pedido com:
  - dia, caminhão e saída;
  - posição sugerida;
  - móveis (com produto, quantidade e volumes);
  - volumes totais, valor, endereço, ponto, bairro e cidade;
  - nome do cliente e observação;
  - acréscimo em km e minutos (se calculado).
- **O estado nasce "aguardando"** e **não segura vaga** *(provisória)*.
  - A saída mostra, a todos, "N pedidos de vaga aguardando", sem dizer de quem.
  - O vendedor pode pedir acima do limite, com o aviso *(provisória)*.
- **"Meus pedidos de vaga"** (na mesma aba, paginada), com estes estados:
  - aguardando (com "Cancelar");
  - aprovada: reserva até {validade}, com **"Ligar ao pedido do Tiny"**, que lista os pedidos dele vivos e sem programação;
  - recusada: motivo e datas sugeridas, com **"Aceitar esta data"** (vira reserva na hora se ainda couber; senão, vira pedido novo aguardando) e **"Pedir outra data"** (pedido novo, ligado ao anterior);
  - vencida;
  - cumprida;
  - remarcada;
  - desfeita pela logística (com o motivo);
  - cancelada.
- **Reserva:**
  - Aprovada, vale até a validade (padrão 48 h) se nenhum pedido for ligado.
  - Com pedido ligado, vale até o dia da reserva.
  - **Sem relógio:** "vencida" é calculada na leitura (validade passada ou dia passado sem programação), e a reserva vencida não conta na ocupação.
  - **Ligada a um pedido**, a data da reserva vale para aquele pedido nas contas da ocupação: ele sai dos previstos da data do Tiny e conta na saída reservada.
- **O banco:**
  - Não há tabela que sirva: a programação exige um card de pedido real, e o pedido de vaga nasce antes da venda. Então entra **uma tabela nova** para o pedido de vaga, com a justificativa na decisão.
  - A história são **fatos** no padrão da casa (o evento é a verdade; o estado guardado é projeção por gatilho — [[Memoria - Modelos Formulas e Possibilidades#M-13|M-13]]).
  - Com a coluna `espiao` e na lista do espião (o guarda grava a marca). Leitura só por porta.
  - Índices em vendedor, estado, dia + caminhão + rota e pedido ligado.
  - Toda ação entra na trilha ([[D-040 - Auditoria total toda atividade de usuario gera log persistido|D-40]]).

### Frente 7 · O lado da logística (Rotas › Programação › aba "Pedidos de vaga")
- **Aba nova** ao lado de Programar, Já programadas e Calendário, com contador dos que estão aguardando. A lista é paginada. Cada pedido mostra:
  - quem pediu, quando, e dia, caminhão e saída pedidos;
  - móveis, volumes e valor;
  - o endereço completo e o pino;
  - a saída com o pedido encaixado, com nomes (a logística vê tudo);
  - km e minutos a mais;
  - a ocupação depois.
- **Aprovar:**
  - Pode trocar dia, caminhão ou saída antes. Acima do limite, pede confirmação: "passa do limite em N volumes".
  - A aprovação confere a ocupação **na hora, com trava pela saída**, para dois aprovados não estourarem juntos sem aviso.
  - Vira reserva.
- **Recusar:**
  - Motivo obrigatório, de uma lista nova em `plt_motivos`, editável em Configurações › Utilitários.
  - A lista nasce com: Saída lotada · Fora da região da rota · O móvel não fica pronto até a data · Dia sem saída · Outro (com texto).
  - Até 3 sugestões de dia, caminhão e saída.
- **Desfazer uma reserva aprovada:** motivo obrigatório (mesma lista) e aviso ao vendedor.
- **As reservas aparecem na Programação da logística** (calendário e saídas) como "Reserva · {vendedor} · N volumes · {bairro}". Contam na ocupação, mas não são parada.
- **Na aba Programar,** o pedido ligado a uma reserva ganha o selo "Reservado: {dia} · {caminhão} · {saída}" e o botão **"Programar na reserva"**, que usa a porta de programar que já existe.
- **Ao programar o pedido ligado** (qualquer caminho de programar), a reserva fecha **por gatilho no fato da programação**:
  - "cumprida", se foi na saída reservada;
  - "remarcada", se foi em outra, com aviso ao vendedor.
  - Desprogramar depois não reabre a reserva *(provisória)*.
- **Avisos no sino**, pelo catálogo de avisos ([[D-202 - OS AVISOS QUE CADA UM RECEBE ESCOLHIDOS EM CONFIGURACOES|D-202]]):
  - "Pedido de vaga do vendedor", para quem pode responder;
  - "Resposta do pedido de vaga" (aprovada, recusada, desfeita, remarcada), para o vendedor.

### Frente 8 · O mapa sem vazamento
- **`plt_geocache`:** a leitura direta passa a exigir alguma permissão de Rotas, de entregas ou de endereço do pedido. Faça o inventário de quem lê; hoje só `buscarRotaPelasRuas`. A regra usa `(select …)`.
- **Confira que o cargo Vendedor novo não lê** `plt_programacoes`, `plt_caminhoes` além do nome, nem nenhum dado de pedido por fora das portas novas.

### Frente 9 · A prova do anonimato
- **Uma prova automática** na bateria:
  1. Monta dois vendedores (A e B), pedidos dos dois numa mesma saída, uma reserva de B e um previsto de B.
  2. Chama **todas** as portas novas como A.
  3. Reprova se aparecer qualquer nome, número de pedido, valor, móvel, telefone, endereço (rua ou número), coordenada ou id de card ou pedido de B.
- **Também prova:**
  - o admin com "ver de qualquer vendedor" vê tudo;
  - o vendedor sem permissão recebe a recusa em português;
  - o modo espião: o pedido de vaga feito num teste não aparece no real.

## Fora do escopo
- As abas Meus clientes e Meus resultados (SESSAO-83).
- Cubagem e m³, a calculadora de carga e as medidas dos móveis.
- Mostrar o estoque do móvel no pedido de vaga.
- Ligar o pedido à reserva sozinho (o vendedor liga à mão).
- Aprovação automática.
- Prazo de produção na simulação.
- Mexer na Programação da logística além da aba nova, das reservas no calendário e nas saídas, do selo e do "Programar na reserva".
- Mensagem ao cliente.
- Preencher limites ou ligar caminhões para os vendedores: quem faz é a logística, na tela.
- Mexer no Tiny.

## Critérios de aceite
- [ ] **Login como vendedor** (pelo ambiente de teste e pelo "ver como"):
  - o menu mostra só Início (Meu painel, Meus afazeres, Chat), Comercial › Painel do vendedor e Sugestão de melhoria;
  - qualquer outro endereço volta para a casa.
- [ ] **Com um caminhão visível e o limite definido,** o calendário mostra as 3 semanas com as quatro partes da barra e o rótulo, e um dia fechado aparece como "Sem saída", com o motivo.
- [ ] **No dia, o pedido de outro vendedor** mostra só posição, bairro, cidade, volumes e estado. **O pedido do vendedor** mostra tudo, com o selo.
- [ ] **A prova do anonimato** (Frente 9) passa. Sem ela, a sessão não está entregue.
- [ ] **A simulação** mostra cabe ou passa do limite, a posição entre dois bairros e a melhor saída. Os km e minutos chegam do servidor sem nenhum ponto ou traçado na resposta (conferido na aba de rede).
- [ ] **Pedido de vaga:**
  - nasce aguardando e não muda a ocupação;
  - aprovado, vira reserva e conta para todos;
  - vence sozinho na leitura depois da validade, sem relógio;
  - ligado a um pedido e programado na saída, fecha como cumprida; programado em outra, fecha como remarcada, com aviso.
- [ ] **Recusa** com motivo e 2 sugestões; o vendedor aceita uma e ela vira reserva.
- [ ] **Desfazer** uma reserva avisa o vendedor.
- [ ] **Dois aprovados na mesma saída** ao mesmo tempo não passam do limite sem a confirmação.
- [ ] **Avisos:** os dois avisos novos aparecem em Configurações › Avisos e chegam a quem deve.
- [ ] **Mapa:** o cargo Vendedor não lê `plt_geocache` direto (recusado). A Programação e as Entregas do dia da logística continuam desenhando a rota.
- [ ] **O cargo Vendedor** fica exatamente com o conjunto da Frente 1. Nenhum outro cargo muda além dos três da logística, que ganham as permissões novas (a 81 tirou a prova "ninguém perdeu nada": confira por comparação antes e depois).
- [ ] **Tempo real:** a logística programa um pedido e o calendário do vendedor aberto muda sem recarregar. O sinal no websocket não traz dado.
- [ ] **Telas** medidas no celular (375) e no tablet (768). Uma requisição na abertura e uma por toque no dia.
- [ ] **Portas** com p95 ≤ 50 ms no ×100 (a do calendário ≤ 150 ms). Prova de explain sem varredura sequencial em tabela grande. Avisos de desempenho e de segurança do banco sem item novo.
- [ ] **Catálogo, guarda dos botões, espião e varredura de escrita** verdes. `npm run test:banco`, `tsc`, lint e testes verdes.
- [ ] **ClickUp** movido para "fazendo", nunca concluído.
- [ ] **Cofre:** demanda, diário, handoff com "como testar passo a passo", uma decisão por escolha nova (as provisórias marcadas), lições na nota do tema, o bloco do banco e a Ordem das Sessões. `verificar.mjs --gerar` e `verificar.mjs` com zero erro.

## Notas para o executor
- **Toda porta nova:**
  - lê a pessoa por `plt_privado.fn_usuario_atual()`, nunca `auth.uid()`;
  - confere a permissão no topo;
  - filtra o espião (rode `node scripts/permissoes/espiao-filtro.mjs`);
  - entra no catálogo.
- **Porta que grava:** escolha a lista do gerador (`RECUSA_DENTRO`, `IGNORA_DENTRO`, `PODE_DENTRO`) com o motivo.
- **O anonimato se faz montando o JSON no banco com os campos permitidos.** Nunca devolver tudo e esconder na tela.
- **Bairro e cidade** saem do endereço de entrega do pedido como a logística usa ([[D-193 - O ENDERECO DE ENTREGA DO PEDIDO vale na logistica inteiro sem|D-193]]): vale o endereço editado na plataforma, quando existe.
- **Previstos** usam a mesma regra da lista "sem programação" da SESSAO-79 (sem retirada). A data deles é a de `vw_pedidos_para_rota` (já com a data mudada na plataforma), exceto quando o pedido está ligado a uma reserva.
- **"Melhores datas" e o calendário não podem virar cascata.** Uma porta monta tudo.
- **Função de servidor nova ou modo novo:** confere o login localmente e pergunta ao motor. Dentro de um teste do espião não grava cache real.
- **Não renumere migrations de outras frentes;** aplique só a sua (`--so`).
- **Teste no navegador com o usuário de teste** e as pessoas do ambiente de teste (`npm run teste:permissoes`). Nada sai para fora, e os rastros são apagados no fim.
- **Pode faltar tempo.** Se a sessão não couber, entregue as Frentes 1 a 5, 8 e 9 com o "Pedir esta vaga" escondido e deixe as Frentes 6 e 7 para a 82b. Diga isso no reporte.

## Para o publicador

A ordem de ligar, as conferências e as mudanças de dado autorizadas estão no handoff: [[handoff_2026_12_14_sessao82_painel_do_vendedor]].

## Tarefas no ClickUp

As três tarefas da lista PRODUÇÃO do DPTO TI (Comercial, Rotas, Acesso) — o dono cuida delas.
