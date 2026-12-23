---
titulo: "Mapa — Meu Painel, Chat e Automações"
tipo: mapa
area: painel-chat-automacoes
atualizado: 2026-12-18
tags: [mapa, moc, area/painel-chat-automacoes]
---

# 🗺️ MOC - Meu Painel Chat e Automacoes

> O que cerca a produção: o Meu Painel, os afazeres e a delegação, o chat interno e as ligações, os avisos que cada um escolhe receber, as automações em canvas ("quando… faça…", "se… senão") e o quadro Tech → Sugestão de melhoria.

**No código:** `src/paginas/MeuPainel.tsx` · `src/afazeres/` · `src/chat/` · `src/notificacoes/` · `src/paginas/ConfigAvisos.tsx` · `src/automacoes/` · `src/tech/`

**Perguntas em aberto:** Q-42 (onde o líder recebe os alertas) — [[PLT - Perguntas em Aberto]]

## Últimas sessões da área (a mais nova primeiro; as de antes: [[MOC - Sessoes e Handoffs]])

- **86** · [[SESSAO-86 - Aviso Urgente para Quem Remarca a Entrega]] · [[handoff_2026_12_18_sessao86_aviso_urgente|handoff]] — 📦 no ramo (o aviso urgente)
- **85** · [[SESSAO-85 - Ligacoes - Janela Fantasma e Camera e Microfone]] · [[handoff_2026_12_17_sessao85_ligacoes_janela_e_camera|handoff]] — 📦 no ramo
- **72 / 72b** · [[SESSAO-72 - Chat 2.0 - Chamadas Correcoes e Recursos]] · [[handoff_2026_12_17_sessao72b_ligacoes_recursos|handoff (72b)]] — 📦 no ramo
- **70** · [[SESSAO-70 - Chat 2.0 - Contato e Evento no Clipe]] · [[handoff_2026_12_03_sessao70_chat_contato_e_evento|handoff]] — ✅ no ar 03/12
- **69** · [[SESSAO-69 - Chat 2.0 - Correcoes do Primeiro Teste do Dono]] · [[handoff_2026_12_03_sessao69_chat_correcoes_do_teste|handoff]] — 📦 no ramo
- **71** · [[SESSAO-71 - Chat 2.0 - Excluir Grupo e Avisos de 5 Segundos]] · [[handoff_2026_12_03_sessao71_chat_excluir_grupo_e_avisos|handoff]] — ✅ no ar 04/12
- **60–68** · Chat 2.0 (01–02/12): [[SESSAO-66 - Chat 2.0 - Juncao e Notificacoes]] · [[handoff_2026_12_01_sessao66_chat2_juncao_notificacoes|handoff]] · [[SESSAO-67 - Chat 2.0 - Auditoria Final]] · [[handoff_2026_12_01_sessao67_chat2_auditoria_final|handoff]] · [[SESSAO-68 - Chat 2.0 - Decisoes do Dono e Portao de Qualidade]] · [[handoff_2026_12_02_sessao68_chat2_decisoes_do_dono|handoff]] · [[Banco - Chat 2.0]] · [[Design - Chat 2.0]]
- **55** · [[SESSAO-55 - Telas que Abrem com Uma Leitura Dashboards Configuracoes e Meu Painel]] · [[handoff_2026_11_18_sessao55_telas_numa_leitura|handoff]] — ✅ no ar
- Mais antigas (46 Tech, 31 kanban, 27 automações, 26 chat interno, 23, 17, 14, 12): em [[MOC - Sessoes e Handoffs]]

<!-- gerado:inicio -->
## Decisões vigentes (35)

- [[D-034 - Delegacao 3 modos por setor sorteio entre logados tarefa|D-34]] · Delegação: 3 modos por setor, sorteio entre logados, tarefa…
- [[D-051 - Meu Painel 2 0 tres filas subtarefas tarefa privada e|D-51]] · Meu Painel 2.0: três filas, subtarefas, tarefa privada e o…
- [[D-066 - Aniversarios o Sistema publica os parabens nos Avisos gerais|D-66]] · Aniversários: o Sistema publica os parabéns nos Avisos…
- [[D-092 - Automacoes so admin cria por ora o modulo e o laboratorio|D-92]] · Automações: só admin cria, por ora; o módulo é o laboratório
- [[D-099 - A automacao pode mover o card sozinha e serve para tudo quem|D-99]] · A automação pode mover o card sozinha — e serve "para tudo";…
- [[D-102 - Trazer de volta um card arquivado bloco da automacao e botao|D-102]] · "Trazer de volta" um card arquivado — bloco da automação e…
- [[D-103 - As regras do motor na hora no banco nunca derruba o gesto|D-103]] · As regras do motor: na hora, no banco, nunca derruba o…
- [[D-104 - Teste ao vivo com os cards de teste|D-104]] · Teste ao vivo com os cards de teste
- [[D-105 - O editor de uma automacao e uma AREA DE TRABALHO menu|D-105]] · O editor de uma automação é uma ÁREA DE TRABALHO: menu…
- [[D-106 - O Se senao a condicao com DUAS saidas cada uma com|D-106]] · O "Se… senão": a condição com DUAS saídas, cada uma com os…
- [[D-107 - Excluir automacao some de vez o que ela fez FICA na Auditoria|D-107]] · Excluir automação: some de vez; o que ela fez FICA na…
- [[D-131 - Mensagens podem ser editadas e apagadas no card e no chat|D-131]] · Mensagens podem ser editadas e apagadas — no card e no chat;…
- [[D-162 - As notificacoes fecham com qualquer toque fora do painel|D-162]] · As notificações fecham com qualquer toque fora do painel
- [[D-202 - OS AVISOS QUE CADA UM RECEBE ESCOLHIDOS EM CONFIGURACOES|D-202]] · OS AVISOS QUE CADA UM RECEBE, ESCOLHIDOS EM CONFIGURAÇÕES →…
- [[D-260 - Tech Sugestao de melhoria o quadro que toda a equipe acompanha|D-260]] · Tech → "Sugestão de melhoria": o quadro que toda a equipe…
- [[D-261 - So o dono super admin move os cards do quadro de sugestoes|D-261]] · Só o dono (super admin) move os cards do quadro de sugestões
- [[D-262 - Recusar exige o motivo que vai no aviso para quem sugeriu|D-262]] · Recusar exige o motivo, que vai no aviso para quem sugeriu
- [[D-263 - Finalizada avisa quem sugeriu ele testa e APROVA ou DEVOLVE|D-263]] · Finalizada avisa quem sugeriu; ele testa e APROVA ou DEVOLVE…
- [[D-375 - Aviso no sino quando a busca de endereco passa 1 hora fora|D-375]] · Aviso no sino quando a busca de endereço passa 1 hora fora
- [[D-487 - A leitura direta das mensagens e conversas sai da API|D-487]] · A leitura direta das mensagens e conversas sai da API (só…
- [[D-491 - Apagar mensagem apaga de verdade|D-491]] · Apagar mensagem apaga de verdade
- [[D-492 - Quem criou o grupo e administrador para sempre|D-492]] · Quem criou o grupo é administrador para sempre
- [[D-493 - Funcionarios tambem criam grupos|D-493]] · Funcionários também criam grupos
- [[D-494 - Arquivar e so pessoal e a conversa fica arquivada|D-494]] · Arquivar é só pessoal e a conversa fica arquivada
- [[D-495 - Figurinhas so dentro da plataforma|D-495]] · Figurinhas só dentro da plataforma
- [[D-496 - Limpeza das figurinhas sem dono aos sabados|D-496]] · Limpeza das figurinhas sem dono: uma vez por semana, aos…
- [[D-497 - Paginas do chat 10 mensagens e 7 conversas no banco|D-497]] · Páginas do chat: 10 mensagens e 7 conversas, com o teto no…
- [[D-498 - Online segue o temporizador de ausente da plataforma|D-498]] · Online segue o temporizador de "ausente" da plataforma
- [[D-499 - O tablet so toca em chamada de grupo|D-499]] · O tablet só toca em chamada de grupo
- [[D-500 - Chamada em espera|D-500]] · Chamada em espera
- [[D-501 - Chamadas no grupo todos so administradores ou desligadas|D-501]] · Chamadas no grupo: todos, só administradores ou desligadas
- [[D-502 - Gravar para e-mail de fora pede codigo de confirmacao|D-502]] · Gravar para e-mail de fora pede código de confirmação
- [[D-503 - O que depende de conta externa fica escondido ate ligar|D-503]] · O que depende de conta externa fica escondido até ligar
- [[D-522 - A voz da gravacao em WebM e a troca para MP4 no n8n|D-522]] · A gravação de VOZ sai em WebM (metade do peso); a troca para…
- [[D-682 - O aviso urgente fica no canto de cima ate o Li e|D-682]] · O aviso urgente fica no canto de cima até o "Li" e não some…

## Provisórias ⏳ — valem até o dono dizer o contrário (109)

Com os títulos o mapa passaria do teto: o título de cada uma está em [[PLT - Decisoes de Produto]].

[[D-264 - A pendencia de teste e uma tarefa do Sistema da pessoa aviso|D-264]] · [[D-265 - A bolinha das sugestoes acompanha todo usuario em toda tela|D-265]] · [[D-266 - Ordem e numeros do quadro de sugestoes|D-266]] · [[D-361 - O trabalho da pessoa e uma leitura so e traz so o que a tela|D-361]] · [[D-362 - O contador de subtarefas vem contado do banco|D-362]] · [[D-363 - O numero do pedido dos cards vem na mesma porta dos afazeres|D-363]] · [[D-387 - O aviso Busca de endereco fora do ar para admin e logistica|D-387]] · [[D-388 - A busca que volta nao vira aviso no sino|D-388]] · [[D-389 - A chamada que so leu do guardado tambem avisa a busca fora|D-389]] · [[D-412 - Fixar ate 5 conversas, na ordem de fixacao|D-412]] · [[D-413 - Fixar ate 3 mensagens por conversa|D-413]] · [[D-414 - Reacoes 1 por pessoa por mensagem|D-414]] · [[D-416 - Confirmacao de leitura sempre ligada|D-416]] · [[D-417 - Digitando so com a conversa aberta|D-417]] · [[D-418 - Os gestos pessoais do chat nao vao para a trilha de atividad|D-418]] · [[D-419 - Na tela, a conversa em grupo se chama grupo|D-419]] · [[D-420 - Avisos gerais nao se arquivam|D-420]] · [[D-421 - arroba todos|D-421]] · [[D-422 - Encaminhar|D-422]] · [[D-423 - Busca de mensagens|D-423]] · [[D-424 - Rascunho por conversa guardado no aparelho|D-424]] · [[D-426 - Arquivos do chat ate 25 MB programas bloqueados|D-426]] · [[D-427 - Uma mensagem por envio, ate 10 arquivos, uma legenda|D-427]] · [[D-428 - Foto comprimida no aparelho|D-428]] · [[D-429 - Audio ate 15 min, no minimo 1 s|D-429]] · [[D-430 - Gestos do audio como no WhatsApp|D-430]] · [[D-431 - Ouvido|D-431]] · [[D-432 - Encaminhar nao copia o arquivo|D-432]] · [[D-433 - Limpeza diaria dos orfaos|D-433]] · [[D-434 - Espaco dos arquivos|D-434]] · [[D-435 - O mini reprodutor|D-435]] · [[D-437 - Emojis com o desenho do aparelho|D-437]] · [[D-438 - Recentes e tom de pele no aparelho|D-438]] · [[D-439 - Atalho|D-439]] · [[D-441 - Limites|D-441]] · [[D-442 - Pacote da empresa|D-442]] · [[D-444 - GIF animado vira figurinha parada|D-444]] · [[D-445 - Sem remover fundo|D-445]] · [[D-446 - Chamadas de voz e video pelo LiveKit, nada de midia na Supab|D-446]] · [[D-447 - Onde se liga|D-447]] · [[D-448 - Uma chamada viva por conversa|D-448]] · [[D-449 - Perdida em 45 s|D-449]] · [[D-450 - Particular acaba quando um sai grupo acaba quando o ultimo s|D-450]] · [[D-452 - Ate 16 quadros de video por pagina e ate 50 pessoas na chama|D-452]] · [[D-454 - Economia de dados|D-454]] · [[D-455 - Toque sintetizado no navegador|D-455]] · [[D-456 - Gravacao no navegador de quem grava, direto para o Google Dr|D-456]] · [[D-458 - Uma gravacao por vez em cada chamada|D-458]] · [[D-459 - Quem grava pode parar ninguem mais para a gravacao dos outro|D-459]] · [[D-460 - O e-mail de destino so aparece para quem gravou|D-460]] · [[D-461 - Chamada de voz grava so o audio de video, a grade composta|D-461]] · [[D-462 - Plano B do envio|D-462]] · [[D-464 - Grupo aberto x privado|D-464]] · [[D-465 - So administradores poem, tiram, promovem e rebaixam|D-465]] · [[D-466 - Ultimo admin sai o membro mais antigo vira admin|D-466]] · [[D-468 - Varios canais de avisos o padrao e o mais antigo Avisos gera|D-468]] · [[D-469 - Publico do canal pelo fato|D-469]] · [[D-470 - Canal obrigatorio|D-470]] · [[D-471 - Quem publica no canal|D-471]] · [[D-472 - Pedir ciencia|D-472]] · [[D-473 - arroba todos|D-473]] · [[D-474 - Enquete|D-474]] · [[D-475 - Mensagem de sistema sem frase pronta no banco|D-475]] · [[D-476 - Na tela Grupo e Canal de avisos no banco o codigo segue cana|D-476]] · [[D-477 - A chamada vira UMA mensagem na conversa, que anda com ela|D-477]] · [[D-478 - A gravacao concluida vira um aviso na conversa|D-478]] · [[D-479 - Avisos dentro do app|D-479]] · [[D-480 - Avisos com o sistema fechado push|D-480]] · [[D-481 - Quem recebe o push de mensagem|D-481]] · [[D-482 - Chamada no push|D-482]] · [[D-483 - O push nasce DESLIGADO no banco|D-483]] · [[D-484 - A enquete virou item do clipe|D-484]] · [[D-485 - A conta do tablet nao aparece como online agora|D-485]] · [[D-488 - No celular e no tablet o Enter quebra a linha|D-488]] · [[D-504 - O criador que sai do grupo|D-504]] · [[D-505 - Conversa arquivada nao avisa nem com mencao|D-505]] · [[D-506 - O codigo da gravacao dura 10 minutos e aceita 5 tentativas|D-506]] · [[D-507 - O papel de parede do chat e desenho proprio sem opcao Liso|D-507]] · [[D-508 - Na tela do chat as bolinhas flutuantes ficam acima da caixa de escrever|D-508]] · [[D-509 - O microfone tem ate 2,5 s para acordar antes de gravar|D-509]] · [[D-510 - Controles proprios configuracao e interruptor escolha do envio e caixa de marcar|D-510]] · [[D-511 - O contato da plataforma guarda so a pessoa o de fora guarda o nome|D-511]] · [[D-512 - As respostas do evento moram na tabela dos votos|D-512]] · [[D-513 - Evento quem mexe e quando congela|D-513]] · [[D-514 - Encaminhar contato sim evento nao|D-514]] · [[D-515 - Lembrete do evento pelo arquivo de agenda sem rotina nova|D-515]] · [[D-516 - O clipe na ordem do WhatsApp so com o que existe|D-516]] · [[D-517 - Seletor de data e interruptor proprios no evento|D-517]] · [[D-518 - Grupo excluido quem estava ve so o aviso e o apagar|D-518]] · [[D-519 - Excluir grupo so quem criou a marca e a lista de cada um|D-519]] · [[D-520 - Grupos excluidos a pasta do super admin so leitura|D-520]] · [[D-521 - Todo aviso de canto some em 5 segundos|D-521]] · [[D-523 - Gravar video quando alguma camera esta ligada|D-523]] · [[D-524 - Recursos passageiros da chamada pelo canal de dados|D-524]] · [[D-525 - Moderar a chamada so quem administra o grupo|D-525]] · [[D-526 - O chat da chamada e a conversa de sempre|D-526]] · [[D-527 - Mais dois recursos de mercado e as preferencias da chamada|D-527]] · [[D-641 - A ligacao comeca a tocar sem esperar a permissao|D-641]] · [[D-642 - Ligacao com mais de 45 s nunca toca|D-642]] · [[D-643 - Ligacao perdida com a internet fora nao gera aviso de canto|D-643]] · [[D-644 - O motivo da camera e do microfone vai para o registro de atividade|D-644]] · [[D-649 - Silenciado continua no mudo mesmo com a permissao chegando depois|D-649]] · [[D-650 - No Mac os atalhos e a tela compartilhada falam a lingua do Mac|D-650]] · [[D-686 - Quem recebia os avisos da logistica deixa de receber os tres casos|D-686]] · [[D-687 - O aviso urgente nao se desliga em Configuracoes Avisos|D-687]] · [[D-689 - Avisos urgentes empilhados o mais novo em cima tres e mais N|D-689]] · [[D-692 - A urgencia mora ao lado do catalogo de avisos e e copiada|D-692]] · [[D-693 - Recolher a pilha de avisos urgentes numa pilula que continua no canto|D-693]] · [[D-694 - O aviso urgente nao se apaga pela tela e a trava pula|D-694]]

## Revisadas por outra (17) — só para a história

[[D-037 - Tela inicial Meu Painel com cockpit de metas configuraveis|D-37]] · [[D-065 - Chat interno canais particulares e Avisos gerais quem cria|D-65]] · [[D-067 - Chat por websocket leitura so por pagina 10 mensagens 5|D-67]] · [[D-101 - Utilitarios etiquetas varias por card so a automacao poe|D-101]] · [[D-411 - Paginas do chat 30 mensagens e 15 conversas|D-411]] · [[D-415 - Presenca so online agora|D-415]] · [[D-425 - Ir ate a mensagem traz ate 300 mensagens de uma vez|D-425]] · [[D-436 - Apagar mensagem de arquivoaudio|D-436]] · [[D-440 - Figurinha guardada uma vez pelo conteudo|D-440]] · [[D-443 - Remover das minhas|D-443]] · [[D-451 - O tablet do setor toca|D-451]] · [[D-453 - Atender uma chamada nova encerra a atual|D-453]] · [[D-457 - E-mail de fora da empresa|D-457]] · [[D-463 - Quem cria grupo lideres e admins o admin libera para todos|D-463]] · [[D-467 - Apagar o grupo = arquivar|D-467]] · [[D-486 - Comecar chamada em grupo segue a regra de escrever|D-486]] · [[D-489 - Online agora e digitando mais economicos|D-489]]

## Onde mais ler (só o que a demanda tocar)

- **Banco:** [[Banco - Chat Tarefas Automacoes e Configuracoes]]
- **Lições:** [[Memoria - Front Telas e React 1]] · [[Memoria - Front Telas e React 2]] · [[Memoria - Regras de Negocio - Producao PCP Estoque e Rotas 1]] · [[Memoria - Regras de Negocio - Producao PCP Estoque e Rotas 2]] · [[Memoria - Regras de Negocio - Producao PCP Estoque e Rotas 3]]
- **Design:** [[Design - Meu Painel Chat Automacoes e Tech]]
<!-- gerado:fim -->
