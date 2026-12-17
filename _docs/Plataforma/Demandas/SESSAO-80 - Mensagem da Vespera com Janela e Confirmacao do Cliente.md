---
titulo: "SESSAO-80 — Mensagem da véspera às 18h15: janela de chegada por rota, a resposta do cliente na rota e a IA da Interleads fora do fluxo"
tipo: demanda
status: em desenvolvimento
data: 2026-12-11
atualizado: 2026-12-11
tags: [plataforma, demanda, area/logistica-rotas, area/comercial]
---

# 🎯 SESSAO-80 — Mensagem da véspera com janela e confirmação do cliente

> Feita pela fila do Escritório (11/12/2026). O pedido da fila é a demanda inteira; o detalhe do "como é hoje" e a ordem de ligar estão no [[handoff_2026_12_11_sessao80_mensagem_da_vespera|handoff]]. Diário: [[SESSAO-80]].

## O que é

Na véspera, às 18h15, o cliente da rota de amanhã recebe pelo WhatsApp oficial a janela de chegada da rota dele e responde só tocando em botão; a resposta aparece na rota programada e a IA de atendimento fica fora desse fluxo. Nasce desligada, com modo teste.

## Leitura da sessão

- Mapas: [[MOC - Logistica e ROTAS]] · [[MOC - Comercial]]
- Interleads: [[PLT - Comercial - Integracao Interleads]] · [[ILD - Conta Domoby]] · [[ILD - WhatsApp Oficial - Modelos e Envio]] · [[ILD - Webhooks e Eventos]]
- Decisões: [[D-128 - Varias rotas por dia no mesmo caminhao cada rota com o seu|D-128]] · [[D-202 - OS AVISOS QUE CADA UM RECEBE ESCOLHIDOS EM CONFIGURACOES|D-202]] · [[D-371 - A ordem mostrada e a ordem da rota a sugestao so propoe|D-371]] · [[D-532 - O disparo sai direto pela Interleads com modelo aprovado|D-532]] a [[D-536 - O que cada falha do disparo faz e nunca mandar duas vezes|D-536]] · [[D-560 - A regra do nome de pessoa nas listas de disparo|D-560]] · [[D-561 - Falta o dado da variavel a mensagem nao sai|D-561]]
- Handoffs: [[handoff_2026_12_09_sessao77_disparos_pela_interleads|77]] · [[handoff_2026_12_09_sessao78_variaveis_do_pedido_e_nomes|78]] · [[handoff_2026_12_10_sessao79_programacao_sem_pedido_esquecido|79]]
- [[PLT - Lei de Desempenho e Escala]] · [[PLT - Modelo de Sistema]]

## O pedido do dono (texto fiel, 11/12/2026)
> **04:25** — "Eu li boa parte do documento que você me gerou e concordo, porém vamos iniciar a implementação aos poucos, colocando primeiro a mensagem das 18:15 avisando ao cliente que o pedido dele está programado para chegar entre x e y hora, joão lucas falou que o primeiro caminhão do dia sai no máximo de 8:30h e o segundo sai no máximo de 14:30h, a rota não segue a ordem exata por n fatores, a ordem é apenas a base para os entregadores.
> Como falei vamos para essa das 18:15h, porém deixe desligada por enquanto e coloque nas configurações um botão para ligar ela como teste ou produção, podendo também configurar o envio do horário e template de mensagem a ser enviado nessa tela de configurações.
> Ligar para teste abre uma caixinha para digitar o número ou selecionar um contato da base de clientes para enviar a mensagem de forma automática (Eu sou também um cliente, então fica mais fácil testar).
> Os botões de confirmo devem aparecer na rota programada como 'Cliente confirmou entrega' ou 'Cliente removido da rota por falar que não confirma a rota, entenda com ele o motivo', o primeiro botão agradece a confirmação com uma mensagem simples e agradável dentro do chat aberto, o segundo aparece uma mensagem avisando que assim que possível a logística entrará em contato para alinhar os detalhes, essas mensagens também devem poder ser configuradas na tela de configurações. Coloque os agentes na fila para implementarem tudo isso."
>
> **04:28** — "Lembrando que temos que desligar a IA para essas nossas mensagens no caso do cliente responder clicando os botões, enfim, a IA de atendimentos não pode responder esses clientes nesse fluxo, a menos que eles queiram incluir novos pedidos/itens ao pedido."
>
> **04:54** — "Não quero que tenha pergunta aberta nas mensagens, o cliente deve ser induzido a clicar em um dos botões e apenas isso, sem falar mais nada, se ele clicar em outro assunto abre uma dúvida no chat mesmo sobre 'desejo falar com a loja', 'desejo falar com a logística'."
>
> **05:02** — "O campo de nome do cliente no disparo de mensagens, vale apenas para o nome cadastrado para o interleads, ou vale para o nome cadastrado no sistema de fato? O nome do cliente que está no pedido, seria interessante ter essas duas variáveis."

## O que os dados dizem (banco vivo, 26/10 a 09/12: 33 dias de entrega)
- **A rota de amanhã fica pronta até as 18h.** Desde 25/10, ninguém pôs nem tirou pedido de rota entre 18h e 7h. Dos 203 pedidos que estavam na rota às 18h da véspera, 179 foram entregues no dia (88%), 10 falharam na porta e 14 mudaram do nosso lado.
- **A janela é por rota, não por parada:** a ordem é só a base do entregador (o dono confirma).
- **Rota 1, nos 25 dias em que saiu de manhã:** 76% das entregas até 12h, 83% até 12h30 e 88% até 13h. **Rota 2:** 92% até 18h e todas até 18h30.
- **Em 8 dos 33 dias a Rota 1 só saiu à tarde** (primeira entrega entre 12h e 16h13). Com a janela fixa da manhã, esses clientes esperariam a manhã inteira. Por isso cada rota ganha o "Sai às", que quem programa ajusta (Frente 4).
- 238 dos 258 clientes entregues (92%) têm celular cadastrado.

## O que fazer

### Frente 1 · Configurações › Mensagens de entrega (só admin)
Tela nova em Configurações, com o nome provisório "Mensagens de entrega" (para não confundir com Configurações › Avisos, que é o sino). Uma leitura ao abrir; cada mudança vai para a trilha.
- **Situação:** Desligada · Teste · Produção.
  - Nasce **desligada**.
  - "Produção" pede confirmação, mostrando quantos clientes receberiam a mensagem da próxima rota.
  - "Teste" abre a caixinha do teste (abaixo).
- **Horário do envio:** padrão 18:15, todos os dias; no domingo sai a mensagem da segunda *(provisória)*.
- **Modelo:** os modelos aprovados da caixa Domoby Oficial, como no disparo.
  - Cada variável do modelo é ligada a um dado: Primeiro nome e Nome completo **do pedido** (o cadastro do cliente no sistema) · Primeiro nome e Nome completo **na Interleads** (Frente 6) · Número do pedido · Data da entrega ("quinta-feira (11/12)") · Início da janela · Fim da janela · Período ("manhã" ou "tarde") · Endereço curto · Texto fixo.
  - Horas no formato "8h30", "12h30", "13h".
  - Prévia com um pedido real da próxima rota (ou um exemplo, se não houver rota).
  - Modelo sem botão de resposta rápida não serve para esta mensagem: a tela explica por quê.
  - Cada botão do modelo precisa ter até 20 letras, porque o lembrete (Frente 3) repete os mesmos botões dentro da conversa. Se passar, a tela explica e não aceita o modelo.
- **Os botões do modelo:** o catálogo passa a trazer os botões de resposta rápida. Cada botão ganha uma ação: Confirma a entrega · Não confirma (sai da rota) · Outro assunto (abre a escolha entre loja e logística) · Nenhuma.
  - Padrão pela ordem: 1º confirma, 2º não confirma, 3º outro assunto *(provisória)*.
- **As mensagens do fluxo** (mandadas na conversa aberta logo depois do toque). São editáveis, com marcadores para Primeiro nome, Pedido, Data, Início e Fim:
  - "Quando confirma" e "Quando não confirma" (só texto);
  - "Outro assunto": o texto e os dois botões, "Falar com a loja" e "Falar com logística", com o nome de cada um editável (até 20 letras);
  - "Quando escolhe a loja" e "Quando escolhe a logística" (só texto);
  - "Lembrete", para quem escreve em vez de tocar: o texto, com os mesmos botões do modelo.
  - **Regra do dono: nenhuma mensagem do fluxo faz pergunta aberta.** O cliente só toca em botão. Os textos padrão (mais abaixo) seguem isso, e a tela lembra a regra ao lado dos campos.
- **Janela por rota:** Rota 1 das 8h30 às 12h30; Rota 2 das 14h30 às 18h30; da Rota 3 em diante, igual à Rota 2 *(provisória)*.
- **Conversa na Interleads:**
  - etiquetas no envio, da lista da Interleads, como no disparo: padrão `agente-off` (veja a Frente 5);
  - quem recebe a conversa quando o cliente não confirma, escolhe a logística ou escreve depois do lembrete: padrão o time Logística, lido da API (nunca id fixo, [[D-533 - Etiquetas e quem atende se configuram por lista na tela|D-533]]);
  - quando o cliente escolhe a loja, a plataforma não atribui ninguém e a conversa volta ao atendimento normal da loja (padrão; dá para escolher um time);
  - se as respostas da Interleads estiverem desligadas (Configurações › Interleads), a tela avisa que os botões não vão funcionar e não deixa ligar Teste nem Produção.
- **Teste:** a caixinha para digitar um número ou buscar um cliente da base (por nome ou telefone; busca no servidor, paginada).
  - Até 3 contatos *(provisória)*.
  - Mostra o último teste: quando saiu, se chegou ou falhou, e o que o contato respondeu.
  - Botão **"Enviar teste agora"** *(provisória)*: faz o mesmo envio do teste na hora, sem esperar o horário.

### Frente 2 · O envio no horário
- **Um relógio do banco** no horário da Configuração (pg_cron, em UTC). Mudou o horário na tela, o relógio muda junto. Nada de relógio por minuto o dia inteiro, nem polling na tela.
- **Quem recebe:** pedido na rota de **amanhã** naquele momento, não entregue, não cancelado, fora de stand-by, com celular válido e sem "Não avisar" (Frente 4).
  - Um aviso por cliente por dia: dois pedidos do mesmo cliente no mesmo dia vão numa mensagem só, com os dois números *(provisória)*.
  - Parada avulsa não recebe.
- **A janela:** começa no "Sai às" da rota (Frente 4) ou, sem ele, no início da Configuração para aquela rota. O fim é o começo mais a duração da janela daquela rota (4 horas no padrão).
- **Por situação:**
  - **Desligada:** nada sai e nada é criado.
  - **Teste:** só os contatos de teste recebem.
    - O contato de teste com pedido na rota de amanhã (mesmo telefone, nas duas formas) recebe a mensagem do próprio pedido, e a resposta vale de verdade (selo e saída da rota).
    - O contato sem pedido recebe **uma amostra**: a mensagem do primeiro pedido da rota de amanhã, com o nome do contato de teste. A resposta à amostra recebe a resposta automática, mas **não mexe em pedido nenhum**.
    - Sem rota amanhã, nada sai, e a tela diz isso.
  - **Produção:** todos os clientes da rota de amanhã. Os contatos de teste não importam.
- **O envio:** pelo `enviarModelo`, com a mesma segurança do disparo:
  - nunca duas vezes;
  - falha passageira tenta de novo, até as 20h;
  - falha sem volta fica registrada com o motivo ([[D-536 - O que cada falha do disparo faz e nunca mandar duas vezes|D-536]]);
  - um pequeno intervalo entre um envio e outro.
- **Dado faltando** numa variável: a mensagem não sai para aquele cliente, e o motivo fica registrado ([[D-561 - Falta o dado da variavel a mensagem nao sai|D-561]]).
- **Registro:** cada aviso numa tabela nova: pedido(s), dia da entrega, caminhão, rota, janela, contato, conversa e mensagem na Interleads, situação, horários, resposta, e se era teste ou amostra. Rodar duas vezes no mesmo dia não duplica.

### Frente 3 · A resposta do cliente
- **Achar o aviso:** a mensagem de entrada da caixa 187 que vem do contato de um aviso de entrega enviado nas últimas 48 horas e ainda sem resposta. Use a ligação com a mensagem respondida, se vier. Se não vier, use o aviso mais recente da conversa (ou do telefone, nas duas formas).
- **Botão ou texto:** compare o texto recebido, sem acento, sem maiúscula e sem espaço sobrando, com os botões daquele aviso: os do modelo, os do "Outro assunto" e os do lembrete. Guarde no registro do aviso a identificação de cada mensagem com botões que a plataforma mandou.
- **Cliente que também está num disparo do Comercial:** o toque num botão do aviso de entrega é do aviso, nunca do disparo. Texto digitado vai para o envio mais recente dos dois *(provisória)*.
- **"Confirma a entrega":**
  - o pedido mostra **"Cliente confirmou entrega"** na rota programada;
  - sai a resposta "Quando confirma" na conversa aberta.
- **"Não confirma":**
  - o pedido do aviso (ou os pedidos, quando a mensagem juntou mais de um) **sai da rota** pelo mesmo caminho do "tirar da rota" de Já programadas: os outros mantêm a ordem e o entregador vê ao vivo. Isso só acontece se o pedido ainda estiver programado para o dia do aviso e não tiver sido entregue;
  - na rota daquele dia aparece o aviso **"Cliente removido da rota por falar que não confirma a rota, entenda com ele o motivo"**, com o cliente, o pedido, a hora da resposta e o atalho para abrir a conversa na Interleads;
  - o cartão do pedido em "Programar" mostra o mesmo aviso, até ele ser programado de novo ou entregue;
  - sai um aviso no sino para logística e admin (tipo novo no catálogo, no grupo Expedição e estoque; dá para desligar, como os outros);
  - sai a resposta "Quando não confirma";
  - a conversa vai para quem a Configuração diz (padrão: time Logística).
- **"Outro assunto":** a plataforma manda na conversa a mensagem "Outro assunto", com os dois botões. A rota não muda e a IA continua fora.
  - **"Falar com a loja":** a plataforma tira a `agente-off` que ela mesma pôs e manda "Quando escolhe a loja". A IA volta a atender essa conversa, como o dono pediu para quem quer comprar ou incluir itens, e a conversa segue o atendimento normal da loja. A rota não muda.
  - **"Falar com logística":** a conversa vai para a Logística e a IA continua fora. A rota mostra "Cliente quer falar com a logística", com o atalho da conversa, e o sino avisa logística e admin (o mesmo tipo novo do "não confirma", com texto próprio). Sai "Quando escolhe a logística".
- **Texto digitado** (não é botão nem bate com o texto de um botão) *(provisória)*:
  - na primeira vez, sai o "Lembrete" com os botões do modelo, e a rota não muda;
  - depois do lembrete, texto digitado não recebe mais nada automático: a conversa vai para a Logística, e o pedido mostra "Cliente respondeu por mensagem", com o atalho da conversa;
  - a IA continua fora nos dois casos.
- **Vale a última resposta** nos selos. O sistema **nunca devolve** o pedido à rota sozinho.
- **Resposta atrasada** (pedido já entregue, já reprogramado para outro dia, ou o dia já passou): só fica registrada; a rota não muda.
- **Amostra do teste:** só a resposta automática e o resultado na tela de Configurações.
- O mesmo evento duas vezes não muda nada, como no disparo.

### Frente 4 · A rota mostra os avisos
Em Rotas › Programação › Já programadas, tudo na mesma leitura da rota (uma requisição; índice no que filtrar):
- **"Sai às"** em cada rota (dia + caminhão + rota), ao lado do "Equipe":
  - padrão da Configuração (8h30 na Rota 1, 14h30 na Rota 2); quem programa ajusta;
  - mudou depois do envio: a tela avisa "Os clientes desta rota já receberam a janela antiga". Nesta fase não reenvia *(provisória)*.
- **Selo do pedido**, só com a situação em Teste ou Produção: "Aviso sai às 18h15" · "Aviso enviado" · "Cliente confirmou entrega" · "Cliente quer falar com a logística" · "Cliente respondeu por mensagem" · "Não avisado" com o motivo (sem celular, falhou, não avisar).
- **"Não avisar"** por pedido, para quem programa: por exemplo, o cliente com quem o João já falou *(provisória)*.
- **Tirar ou reprogramar um pedido cujo cliente já foi avisado:** a confirmação lembra "Este cliente já recebeu a mensagem da entrega de amanhã (8h30 às 12h30). Combine com ele." Nesta fase nada é enviado sozinho *(provisória)*.
- Tudo ao vivo pelo canal "rotas".

### Frente 5 · A IA de atendimento fora do fluxo
- **No envio:** as etiquetas da Configuração (padrão `agente-off`) entram na conversa, somadas às que já existem. Nunca troque a lista inteira. Guarde se a `agente-off` já estava lá antes.
- **Na resposta:** antes da resposta automática, confira se a `agente-off` continua na conversa. Se sumiu, ponha de novo e registre.
- **A IA volta** quando a plataforma tira a `agente-off`, e só se foi ela que pôs:
  - no toque "Falar com a loja";
  - no fim do fluxo: quando o pedido for entregue ou cancelado, ou no fim do dia seguinte ao da entrega avisada, o que vier primeiro *(provisória)*.
- Se a `agente-off` já estava na conversa antes do aviso, a plataforma nunca a tira.
- A prova de que a etiqueta desliga mesmo a IA fica para o teste do dono (o modo Teste com o número dele). Escreva no handoff como conferir.

### Frente 6 · Os dois nomes como variáveis (na véspera e no disparo do Comercial)
O catálogo de variáveis é um só para o disparo e para a mensagem da véspera. Ele passa a ter os dois nomes, cada um com rótulo que diz de onde vem:
- **O nome do sistema** (os de hoje):
  - no disparo, "Primeiro nome no sistema" e "Nome completo no sistema": o nome da lista, que veio das vendas e se corrige no lápis;
  - na véspera, "Primeiro nome do pedido" e "Nome completo do pedido".
- **O nome na Interleads** (novos): "Primeiro nome na Interleads" e "Nome completo na Interleads", o nome do contato lá.
  - É lido na hora do envio, do contato achado pelo telefone (o mesmo que o envio já acha).
  - Se o contato não existe, ou se o nome lá não parece de pessoa (a regra da 78), usa o nome do sistema e registra no histórico do cliente *(provisória)*.
  - Se nenhum dos dois serve, a mensagem não sai (a regra de hoje).
- **Modelo já salvo** continua com o mesmo texto: as escolhas antigas valem como "no sistema". Nenhum dado existente é regravado.
- **Prévia:** lê o nome da Interleads só do cliente da prévia (uma chamada ao servidor). O aviso do topo da lista continua conferindo o nome do sistema, que é o reserva.
- **O disparo não muda em mais nada:** a fila, o relógio, as travas e as regras da 77 e da 78 ficam como estão.

### Frente 7 · Cofre
- A demanda, a linha na Ordem das Sessões, o diário e o handoff em `_docs/Handoffs/`, com "como testar passo a passo". Inclua o roteiro do dono:
  1. criar o modelo na Meta (tela Modelos Meta da Interleads) e esperar a aprovação;
  2. "Sincronizar modelos";
  3. escolher o modelo na tela e ligar as variáveis e os botões;
  4. ligar o Teste com o número dele;
  5. receber às 18h15 (ou no "Enviar teste agora");
  6. tocar cada botão (também o "Outro assunto" e os dois que ele abre) e escrever um texto qualquer, conferindo que só a plataforma respondeu, sem a IA, e que a IA volta depois do "Falar com a loja".
- As decisões provisórias registradas.
- O esquema do banco atualizado; os mapas de Logística e de Comercial apontando para a sessão.
- A seção "para a sessão de permissões" (veja o topo).
- As ideias para depois:
  - o aviso de hoje, para quem entra na rota no próprio dia (1 em cada 3 paradas);
  - o imprevisto automático;
  - a saída e o "você é o próximo".

## Textos padrão das mensagens do fluxo (o dono edita na tela; nenhuma faz pergunta aberta; com emoji, no tom do modelo)
- **Quando confirma:** "Obrigado, {Primeiro nome}! ✅ Sua entrega está confirmada para {Data}, entre {Início} e {Fim}. Se algo mudar, avisamos por aqui. 🚚"
- **Quando não confirma:** "Tudo bem, {Primeiro nome}! 👍 Tiramos sua entrega da rota de {Data}. Assim que possível, nossa logística fala com você por aqui para alinhar os detalhes."
- **Outro assunto:** "Certo, {Primeiro nome}! 😊 Escolha abaixo com quem você quer falar 👇" Botões, sem emoji: "Falar com a loja" · "Falar com logística".
- **Quando escolhe a loja:** "Pronto, {Primeiro nome}! 🛋️ Agora é com o atendimento da loja. Pode escrever aqui que já te respondemos."
- **Quando escolhe a logística:** "Pronto, {Primeiro nome}! 🚚 Nossa logística vai falar com você por aqui assim que possível."
- **Lembrete:** "Olá, {Primeiro nome}! 👋 Para responder sobre a entrega de {Data}, é só tocar em uma das opções abaixo 👇" Com os botões do modelo.
- Os emojis contam no limite de letras do WhatsApp e alguns contam como dois: nos nomes de botão, não use emoji.

## O modelo que o dono vai criar na Meta (referência: a plataforma não cria modelo)
- Nome `entrega_amanha_janela`, categoria Utilidade, Português (BR).
- Tipo Utilidade › Padrão, sem cabeçalho e sem rodapé, com validade da mensagem de cerca de 6 horas.
- Corpo, sem pergunta aberta, em linhas (o texto final é o que a Meta aprovar; a prévia da tela lê do catálogo):
  "Olá, {{1}}! 👋 / Sua entrega Domoby já está programada 🚚 / (linha em branco) / 📦 Pedido {{2}} / 📅 Amanhã, {{3}} / ⏰ Entre {{4}} e {{5}} / (linha em branco) / Toque em uma das opções abaixo para responder 👇"
- Botões de resposta rápida, sem emoji: "Confirmo" · "Preciso remarcar" · "Outro assunto".
- A prévia da tela precisa respeitar as quebras de linha do modelo.
- Até ele existir aprovado, os testes da mesa usam modelos falsos.

## Decisões provisórias desta demanda

[[D-590 - A tela Mensagens de entrega e so de admin|D-590]] a [[D-605 - Falha passageira tenta de novo ate as 20h|D-605]] (as 14 do pedido + [[D-604 - Achar o aviso da resposta e o fluxo aberto por 48 horas|D-604]] e D-605, escolhas da sessão).

## Fora do escopo
- Qualquer outra mensagem: aviso de hoje, saída, próximo, imprevisto, entregue, não entregue.
- A tela do entregador (Entregas do dia).
- Criar ou editar modelo na Meta ou na Interleads; mexer na configuração da IA da Interleads; o n8n; o Tiny.
- Mandar qualquer WhatsApp de verdade, ligar Teste ou Produção, ou mexer em pedido real, nem para testar.
- As permissões e o espião (74, 75 e 76): só a lista no handoff.
- Apagar ou editar fato: nunca. Correção é fato novo.
- O ClickUp.

## Critérios de aceite
- [ ] A tela nasce em "Desligada". Desligada, o relógio roda e não cria nada.
- [ ] **Teste** com um contato que tem pedido na rota de amanhã: só ele recebe, com a janela da rota dele; ninguém mais.
- [ ] **Teste** sem pedido do contato: uma amostra só; a resposta à amostra não muda rota nenhuma.
- [ ] **Produção:** um aviso por cliente da rota de amanhã; rodar duas vezes não duplica; cliente sem celular fica com "Não avisado: sem celular".
- [ ] O "Sai às" muda a janela: a Rota 1 ajustada para 13h manda "entre 13h e 17h".
- [ ] **"Confirmo":** o selo "Cliente confirmou entrega" aparece ao vivo; a resposta automática sai na conversa; a conversa continua com `agente-off`.
- [ ] **"Preciso remarcar":**
  - o pedido sai da rota sem mexer na ordem dos outros;
  - o aviso aparece na rota e no cartão em "Programar";
  - o sino avisa logística e admin;
  - a resposta automática sai e a conversa vai para a Logística.
- [ ] Resposta atrasada (pedido reprogramado ou entregue): nada muda na rota.
- [ ] **"Outro assunto":** sai a mensagem com os dois botões, e a rota não muda.
- [ ] **"Falar com a loja":** a `agente-off` sai (só se foi a plataforma que pôs) e a resposta sai.
- [ ] **"Falar com logística":** a conversa vai para a Logística, o selo "Cliente quer falar com a logística" aparece ao vivo e o sino avisa.
- [ ] Texto digitado: na primeira vez sai o lembrete com os botões; na segunda, nada automático e o selo "Cliente respondeu por mensagem".
- [ ] Todo botão mandado dentro da conversa tem até 20 letras; modelo com botão maior é recusado na tela, com a explicação.
- [ ] Nenhum texto padrão do fluxo faz pergunta.
- [ ] **Os dois nomes**, no disparo e na véspera: com o nome na Interleads, a mensagem usa o de lá; sem contato ou com nome estranho lá, usa o do sistema e registra; o modelo já salvo manda o mesmo texto de antes.
- [ ] O toque no botão de um cliente que também está num disparo do Comercial não muda o membro do disparo.
- [ ] O mesmo evento duas vezes não muda nada.
- [ ] Fim do fluxo: com o pedido entregue, a `agente-off` posta pela plataforma sai; a que já estava antes fica.
- [ ] Tudo testado com a Interleads falsa (o `buscar` injetável). Nenhuma chamada de verdade.
- [ ] tsc, lint, vitest, build e a bateria do banco verdes (se uma falha já existia antes, só registre).
- [ ] Prints da tela de Configurações (desligada, teste e produção) e da rota com os selos, o "Sai às" e o aviso de removido, no computador, a 768 e a 375.
