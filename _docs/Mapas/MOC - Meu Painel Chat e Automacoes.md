---
titulo: "Mapa — Meu Painel, Chat e Automações"
tipo: mapa
area: painel-chat-automacoes
atualizado: 2026-11-25
tags: [mapa, moc, area/painel-chat-automacoes]
---

# 🗺️ MOC - Meu Painel Chat e Automacoes

> O que cerca a produção: o Meu Painel (filas pessoais, subtarefas, tarefa privada), os afazeres e a delegação, o chat interno (canais, particulares, Avisos gerais), os avisos que cada um escolhe receber, as automações em canvas ("quando… faça…", "se… senão") e o quadro Tech → Sugestão de melhoria.

**No código:** `src/paginas/MeuPainel.tsx` · `src/afazeres/` · `src/chat/` · `src/notificacoes/` · `src/paginas/ConfigAvisos.tsx` · `src/automacoes/` · `src/tech/`

**Perguntas em aberto:** Q-42 (onde o líder recebe os alertas) — [[PLT - Perguntas em Aberto]]

## Últimas sessões da área (a mais nova primeiro)

- **60–66** · Chat 2.0 (noite de 01/12): [[SESSAO-66 - Chat 2.0 - Juncao e Notificacoes]] (a junção) · [[handoff_2026_12_01_sessao66_chat2_juncao_notificacoes|handoff do Chat 2.0 inteiro]] — 📦 no ramo, espera o dono · frentes: [[SESSAO-60 - Chat 2.0 - Fundacao Lista e Mensagens|60]] · [[SESSAO-61 - Chat 2.0 - Arquivos Prints e Audio|61]] · [[SESSAO-62 - Chat 2.0 - Emojis e Figurinhas|62]] · [[SESSAO-63 - Chat 2.0 - Chamadas de Voz e Video|63]] · [[SESSAO-64 - Chat 2.0 - Gravacao das Chamadas|64]] · [[SESSAO-65 - Chat 2.0 - Grupos Canais de Avisos e Enquetes|65]] · benchmark: [[Chat 2.0 - Benchmark de Mercado (01-12-2026)]] · banco: [[Banco - Chat 2.0]] · design: [[Design - Chat 2.0]] · lições: [[Memoria - Chat 2.0 (noite de 01-12-2026)]]
- **55** · [[SESSAO-55 - Telas que Abrem com Uma Leitura Dashboards Configuracoes e Meu Painel]] · [[handoff_2026_11_18_sessao55_telas_numa_leitura|handoff]] — ✅ no ar (25/11)
- **46** · [[SESSAO-46 - Tech - Sugestao de Melhoria]] · [[handoff_2026_11_05_sessao46_tech_sugestoes|handoff]]
- **31** · [[SESSAO-31 - Kanban Completo - Card Avulso Janela do Card Anexos e Conversa]] · [[handoff_2026_10_14_sessao31_kanban_completo|handoff]]
- **27** · [[SESSAO-27 - Automacoes em Canvas]] · [[handoff_2026_10_02_sessao27_automacoes_canvas|handoff]]
- **26** · [[SESSAO-26 - Chat Interno]] · [[handoff_2026_09_27_sessao26_chat|handoff]]
- **23** · [[SESSAO-23 - Meu Painel 2 - Filas Pessoais Subtarefas e Tempos]] · [[handoff_2026_09_23_sessao23_meu_painel_2|handoff]]
- **17** · [[SESSAO-17 - Automacoes Internas]]
- **14** · [[SESSAO-14 - Meu Painel e Metas]] · [[handoff_2026_09_01_sessao14_meu_painel|handoff]]
- **12** · [[SESSAO-12 - Tarefas e Delegacao]] · [[handoff_2026_08_28_sessao12_tarefas|handoff]]

<!-- gerado:inicio -->
## Decisões vigentes (19)

- [[D-034 - Delegacao 3 modos por setor sorteio entre logados tarefa|D-34]] · Delegação: 3 modos por setor, sorteio entre logados, tarefa avulsa sem timer obrigatório
- [[D-051 - Meu Painel 2 0 tres filas subtarefas tarefa privada e|D-51]] · Meu Painel 2.0: três filas, subtarefas, tarefa privada e o painel pessoal
- [[D-066 - Aniversarios o Sistema publica os parabens nos Avisos gerais|D-66]] · Aniversários: o Sistema publica os parabéns nos Avisos gerais
- [[D-092 - Automacoes so admin cria por ora o modulo e o laboratorio|D-92]] · Automações: só admin cria, por ora; o módulo é o laboratório
- [[D-099 - A automacao pode mover o card sozinha e serve para tudo quem|D-99]] · A automação pode mover o card sozinha — e serve "para tudo"; quem monta e liga é só o…
- [[D-102 - Trazer de volta um card arquivado bloco da automacao e botao|D-102]] · "Trazer de volta" um card arquivado — bloco da automação e botão do admin
- [[D-103 - As regras do motor na hora no banco nunca derruba o gesto|D-103]] · As regras do motor: na hora, no banco, nunca derruba o gesto; cadeia até 5; obedece às…
- [[D-104 - Teste ao vivo com os cards de teste|D-104]] · Teste ao vivo com os cards de teste
- [[D-105 - O editor de uma automacao e uma AREA DE TRABALHO menu|D-105]] · O editor de uma automação é uma ÁREA DE TRABALHO: menu recolhido, canvas na tela toda,…
- [[D-106 - O Se senao a condicao com DUAS saidas cada uma com|D-106]] · O "Se… senão": a condição com DUAS saídas, cada uma com os próprios passos
- [[D-107 - Excluir automacao some de vez o que ela fez FICA na Auditoria|D-107]] · Excluir automação: some de vez; o que ela fez FICA na Auditoria, marcado "automação…
- [[D-131 - Mensagens podem ser editadas e apagadas no card e no chat|D-131]] · Mensagens podem ser editadas e apagadas — no card e no chat; a história fica
- [[D-162 - As notificacoes fecham com qualquer toque fora do painel|D-162]] · As notificações fecham com qualquer toque fora do painel
- [[D-202 - OS AVISOS QUE CADA UM RECEBE ESCOLHIDOS EM CONFIGURACOES|D-202]] · OS AVISOS QUE CADA UM RECEBE, ESCOLHIDOS EM CONFIGURAÇÕES → AVISOS; os erros de…
- [[D-260 - Tech Sugestao de melhoria o quadro que toda a equipe acompanha|D-260]] · Tech → "Sugestão de melhoria": o quadro que toda a equipe acompanha
- [[D-261 - So o dono super admin move os cards do quadro de sugestoes|D-261]] · Só o dono (super admin) move os cards do quadro de sugestões
- [[D-262 - Recusar exige o motivo que vai no aviso para quem sugeriu|D-262]] · Recusar exige o motivo, que vai no aviso para quem sugeriu
- [[D-263 - Finalizada avisa quem sugeriu ele testa e APROVA ou DEVOLVE|D-263]] · Finalizada avisa quem sugeriu; ele testa e APROVA ou DEVOLVE com uma sugestão nova, com…
- [[D-375 - Aviso no sino quando a busca de endereco passa 1 hora fora|D-375]] · Aviso no sino quando a busca de endereço passa 1 hora fora

## Provisórias ⏳ — valem até o dono dizer o contrário (84)

- [[D-264 - A pendencia de teste e uma tarefa do Sistema da pessoa aviso|D-264]] · A pendência de teste é uma tarefa do Sistema da pessoa; aviso e pendência levam à ficha…
- [[D-265 - A bolinha das sugestoes acompanha todo usuario em toda tela|D-265]] · A bolinha das sugestões acompanha todo usuário, em toda tela, menos o modo tablet
- [[D-266 - Ordem e numeros do quadro de sugestoes|D-266]] · Ordem e números do quadro de sugestões
- [[D-361 - O trabalho da pessoa e uma leitura so e traz so o que a tela|D-361]] · O trabalho da pessoa é uma leitura só e traz só o que a tela aberta mostra
- [[D-362 - O contador de subtarefas vem contado do banco|D-362]] · O contador de subtarefas vem contado do banco
- [[D-363 - O numero do pedido dos cards vem na mesma porta dos afazeres|D-363]] · O número do pedido dos cards vem na mesma porta dos afazeres
- [[D-387 - O aviso Busca de endereco fora do ar para admin e logistica|D-387]] · O aviso Busca de endereço fora do ar para admin e logística
- [[D-388 - A busca que volta nao vira aviso no sino|D-388]] · A busca que volta não vira aviso no sino
- [[D-389 - A chamada que so leu do guardado tambem avisa a busca fora|D-389]] · A chamada que só leu do guardado também avisa a busca fora
- [[D-411 - Paginas do chat 30 mensagens e 15 conversas|D-411]] · Páginas do chat: 30 mensagens e 15 conversas
- [[D-412 - Fixar ate 5 conversas, na ordem de fixacao|D-412]] · Fixar até 5 conversas, na ordem de fixação
- [[D-413 - Fixar ate 3 mensagens por conversa|D-413]] · Fixar até 3 mensagens por conversa
- [[D-414 - Reacoes 1 por pessoa por mensagem|D-414]] · Reações: 1 por pessoa por mensagem
- [[D-415 - Presenca so online agora|D-415]] · Presença só 'online agora'
- [[D-416 - Confirmacao de leitura sempre ligada|D-416]] · Confirmação de leitura sempre ligada
- [[D-417 - Digitando so com a conversa aberta|D-417]] · 'Digitando…' só com a conversa aberta
- [[D-418 - Os gestos pessoais do chat nao vao para a trilha de atividad|D-418]] · Os gestos pessoais do chat não vão para a trilha de atividade
- [[D-419 - Na tela, a conversa em grupo se chama grupo|D-419]] · Na tela, a conversa em grupo se chama 'grupo'
- [[D-420 - Avisos gerais nao se arquivam|D-420]] · Avisos gerais não se arquivam
- [[D-421 - arroba todos|D-421]] · @todos
- [[D-422 - Encaminhar|D-422]] · Encaminhar
- [[D-423 - Busca de mensagens|D-423]] · Busca de mensagens
- [[D-424 - Rascunho por conversa guardado no aparelho|D-424]] · Rascunho por conversa guardado no aparelho
- [[D-425 - Ir ate a mensagem traz ate 300 mensagens de uma vez|D-425]] · 'Ir até a mensagem' traz até 300 mensagens de uma vez;
- [[D-426 - Arquivos do chat ate 25 MB programas bloqueados|D-426]] · Arquivos do chat até 25 MB; programas bloqueados
- [[D-427 - Uma mensagem por envio, ate 10 arquivos, uma legenda|D-427]] · Uma mensagem por envio, até 10 arquivos, uma legenda
- [[D-428 - Foto comprimida no aparelho|D-428]] · Foto comprimida no aparelho
- [[D-429 - Audio ate 15 min, no minimo 1 s|D-429]] · Áudio até 15 min, no mínimo 1 s
- [[D-430 - Gestos do audio como no WhatsApp|D-430]] · Gestos do áudio como no WhatsApp
- [[D-431 - Ouvido|D-431]] · 'Ouvido'
- [[D-432 - Encaminhar nao copia o arquivo|D-432]] · Encaminhar não copia o arquivo
- [[D-433 - Limpeza diaria dos orfaos|D-433]] · Limpeza diária dos órfãos
- [[D-434 - Espaco dos arquivos|D-434]] · Espaço dos arquivos
- [[D-435 - O mini reprodutor|D-435]] · O mini reprodutor
- [[D-436 - Apagar mensagem de arquivoaudio|D-436]] · Apagar mensagem de arquivo/áudio
- [[D-437 - Emojis com o desenho do aparelho|D-437]] · Emojis com o desenho do aparelho
- [[D-438 - Recentes e tom de pele no aparelho|D-438]] · Recentes e tom de pele no aparelho
- [[D-439 - Atalho|D-439]] · Atalho `:`
- [[D-440 - Figurinha guardada uma vez pelo conteudo|D-440]] · Figurinha guardada uma vez pelo conteúdo
- [[D-441 - Limites|D-441]] · Limites
- [[D-442 - Pacote da empresa|D-442]] · Pacote da empresa
- [[D-443 - Remover das minhas|D-443]] · Remover das minhas
- [[D-444 - GIF animado vira figurinha parada|D-444]] · GIF animado vira figurinha parada
- [[D-445 - Sem remover fundo|D-445]] · Sem 'remover fundo'
- [[D-446 - Chamadas de voz e video pelo LiveKit, nada de midia na Supab|D-446]] · Chamadas de voz e vídeo pelo LiveKit, nada de mídia na Supabase
- [[D-447 - Onde se liga|D-447]] · Onde se liga
- [[D-448 - Uma chamada viva por conversa|D-448]] · Uma chamada viva por conversa
- [[D-449 - Perdida em 45 s|D-449]] · Perdida em 45 s
- [[D-450 - Particular acaba quando um sai grupo acaba quando o ultimo s|D-450]] · Particular acaba quando um sai; grupo acaba quando o último sai
- [[D-451 - O tablet do setor toca|D-451]] · O tablet do setor toca
- [[D-452 - Ate 16 quadros de video por pagina e ate 50 pessoas na chama|D-452]] · Até 16 quadros de vídeo por página e até 50 pessoas na chamada
- [[D-453 - Atender uma chamada nova encerra a atual|D-453]] · Atender uma chamada nova encerra a atual
- [[D-454 - Economia de dados|D-454]] · 'Economia de dados'
- [[D-455 - Toque sintetizado no navegador|D-455]] · Toque sintetizado no navegador
- [[D-456 - Gravacao no navegador de quem grava, direto para o Google Dr|D-456]] · Gravação no navegador de quem grava, direto para o Google Drive da conta da empresa
- [[D-457 - E-mail de fora da empresa|D-457]] · E-mail de fora da empresa
- [[D-458 - Uma gravacao por vez em cada chamada|D-458]] · Uma gravação por vez em cada chamada
- [[D-459 - Quem grava pode parar ninguem mais para a gravacao dos outro|D-459]] · Quem grava pode parar; ninguém mais para a gravação dos outros
- [[D-460 - O e-mail de destino so aparece para quem gravou|D-460]] · O e-mail de destino só aparece para quem gravou
- [[D-461 - Chamada de voz grava so o audio de video, a grade composta|D-461]] · Chamada de voz grava só o áudio; de vídeo, a grade composta
- [[D-462 - Plano B do envio|D-462]] · Plano B do envio
- [[D-463 - Quem cria grupo lideres e admins o admin libera para todos|D-463]] · Quem cria grupo: líderes e admins; o admin libera para todos
- [[D-464 - Grupo aberto x privado|D-464]] · Grupo aberto x privado
- [[D-465 - So administradores poem, tiram, promovem e rebaixam|D-465]] · Só administradores põem, tiram, promovem e rebaixam
- [[D-466 - Ultimo admin sai o membro mais antigo vira admin|D-466]] · Último admin sai → o membro mais antigo vira admin
- [[D-467 - Apagar o grupo = arquivar|D-467]] · 'Apagar o grupo' = arquivar
- [[D-468 - Varios canais de avisos o padrao e o mais antigo Avisos gera|D-468]] · Vários canais de avisos; o padrão é o mais antigo (Avisos gerais), sempre obrigatório e…
- [[D-469 - Publico do canal pelo fato|D-469]] · Público do canal pelo fato
- [[D-470 - Canal obrigatorio|D-470]] · Canal obrigatório
- [[D-471 - Quem publica no canal|D-471]] · Quem publica no canal
- [[D-472 - Pedir ciencia|D-472]] · Pedir ciência
- [[D-473 - arroba todos|D-473]] · @todos
- [[D-474 - Enquete|D-474]] · Enquete
- [[D-475 - Mensagem de sistema sem frase pronta no banco|D-475]] · Mensagem de sistema sem frase pronta no banco
- [[D-476 - Na tela Grupo e Canal de avisos no banco o codigo segue cana|D-476]] · Na tela 'Grupo' e 'Canal de avisos'; no banco o código segue `canal`/`avisos`
- [[D-477 - A chamada vira UMA mensagem na conversa, que anda com ela|D-477]] · A chamada vira UMA mensagem na conversa, que anda com ela
- [[D-478 - A gravacao concluida vira um aviso na conversa|D-478]] · A gravação concluída vira um aviso na conversa
- [[D-479 - Avisos dentro do app|D-479]] · Avisos dentro do app
- [[D-480 - Avisos com o sistema fechado push|D-480]] · Avisos com o sistema fechado (push)
- [[D-481 - Quem recebe o push de mensagem|D-481]] · Quem recebe o push de mensagem
- [[D-482 - Chamada no push|D-482]] · Chamada no push
- [[D-483 - O push nasce DESLIGADO no banco|D-483]] · O push nasce DESLIGADO no banco
- [[D-484 - A enquete virou item do clipe|D-484]] · A enquete virou item do clipe
- [[D-485 - A conta do tablet nao aparece como online agora|D-485]] · A conta do tablet não aparece como 'online agora'

## Revisadas por outra (4) — só para a história

[[D-037 - Tela inicial Meu Painel com cockpit de metas configuraveis|D-37]] · [[D-065 - Chat interno canais particulares e Avisos gerais quem cria|D-65]] · [[D-067 - Chat por websocket leitura so por pagina 10 mensagens 5|D-67]] · [[D-101 - Utilitarios etiquetas varias por card so a automacao poe|D-101]]

## Onde mais ler (só o que a demanda tocar)

- **Banco:** [[Banco - Chat Tarefas Automacoes e Configuracoes]]
- **Lições:** [[Memoria - Front Telas e React 1]] · [[Memoria - Front Telas e React 2]] · [[Memoria - Regras de Negocio - Producao PCP Estoque e Rotas 1]] · [[Memoria - Regras de Negocio - Producao PCP Estoque e Rotas 2]] · [[Memoria - Regras de Negocio - Producao PCP Estoque e Rotas 3]]
- **Design:** [[Design - Meu Painel Chat Automacoes e Tech]]
<!-- gerado:fim -->
