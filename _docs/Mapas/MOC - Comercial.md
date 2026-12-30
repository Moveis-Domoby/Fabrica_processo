---
titulo: "Mapa — Comercial"
tipo: mapa
area: comercial
atualizado: 2026-11-25
tags: [mapa, moc, area/comercial]
---

# 🗺️ MOC - Comercial

> O pós-venda da loja dentro da plataforma (o antigo Painel de Recompra): espelho das vendas do Tiny, recompra, campanhas e disparo pelo WhatsApp oficial, direto pela Interleads (o DataCrazy ficou só como reserva no servidor). Os crons de disparo rodam **só na fábrica**. As notas do módulo têm prefixo próprio e o atendimento humano tem pasta própria.

**No código:** `src/comercial/` · `supabase/functions/` (`_shared/interleads*.ts`, `_shared/enviar-modelo.ts`, `interleads`, `webhook-interleads`, `enviar-proximo-disparo`, `disparar-membro-individual`)

**API da Interleads** (rotas, ids da conta 48, eventos, modelos do WhatsApp): [[000 - INTERLEADS (indice)]]

**Notas da área:** [[PLT - Comercial - Integracao Interleads]] · [[PLT - Comercial - Debito Tecnico]] · [[PLT - Comercial - Dicionario de Metricas]] · [[PLT - Comercial - Fluxo do Dado]] · [[PLT - Comercial - Identidade do Cliente]] · [[PLT - Comercial - Integracao DataCrazy]] · [[PLT - Comercial - Legado e Cutover]] · [[PLT - Comercial - Maquina de Estados do Disparo]] · [[PLT - Comercial - Telas]] · [[SUPA - Comercial - Cron e Rotinas]] · [[SUPA - Comercial - Dominio de Dados]] · [[SUPA - Comercial - Edge Functions]] · [[000 - ATENDIMENTO (indice)]]

**Perguntas em aberto:** ver a seção "União das Plataformas" das perguntas em aberto — [[PLT - Perguntas em Aberto]]

## Últimas sessões da área (a mais nova primeiro)

- **101** · [[SESSAO-101 - Comercial sem Cancelados nem Devolvidos]] · [[handoff_2026_12_29_sessao101_comercial_sem_cancelados|handoff]] — 📦 no ramo (29/12, fila): o Comercial inteiro sem cancelados nem devolvidos (a venda pronta sabe o estado; a linha "Fora da conta" no Dashboard; o filtro "Situação" no Painel de recompra; o selo no histórico)
- **99** · [[SESSAO-99 - Menos Comprados So com o Catalogo]] · [[handoff_2026_12_28_sessao99_menos_comprados_so_catalogo|handoff]] — 📦 no ramo (28/12, fila): o "Menos comprados" do Dashboard só com o catálogo; "Personalizados e avulsos", "Todos" (a lista de antes) e "Não vendeu nada"
- **83** · [[SESSAO-83 - Painel do Vendedor - Clientes e Resultados]] · [[handoff_2026_12_23_sessao83_painel_do_vendedor_clientes_e_resultados|handoff]] — 📦 no ramo (23/12, fila): Meus clientes e Meus resultados do Painel do vendedor; venda sem cancelado nem devolvido (o Dashboard comercial segue contando)
- **78** · [[SESSAO-78 - Disparos - Variaveis do Pedido e Nomes]] · [[handoff_2026_12_09_sessao78_variaveis_do_pedido_e_nomes|handoff]] — 📦 entregue no ramo (09/12)
- **82** · [[SESSAO-82 - Painel do Vendedor - Programacao da Rota]] · [[handoff_2026_12_14_sessao82_painel_do_vendedor|handoff]] — 📦 no ramo (14/12, fila; parte 1: o Painel do vendedor e a Programação da rota anônima; o pedido de vaga na 82b)
- **82b** · [[SESSAO-82 - Painel do Vendedor - Programacao da Rota]] (continuação) · [[handoff_2026_12_14_sessao82b_pedidos_de_vaga|handoff]] — 📦 no ramo (14/12, fila; o pedido de vaga, a reserva com prazo e a aba da logística)
- **80** · [[SESSAO-80 - Mensagem da Vespera com Janela e Confirmacao do Cliente]] · [[handoff_2026_12_11_sessao80_mensagem_da_vespera|handoff]] — 📦 no ramo (11/12): os dois nomes no disparo ("no sistema" e "na Interleads", [[D-603 - Os dois nomes no sistema e na Interleads|D-603]]); a resposta à mensagem da véspera passa pelo mesmo retorno da Interleads
- **77** · [[SESSAO-77 - Disparos Direto pela Interleads]] · [[handoff_2026_12_09_sessao77_disparos_pela_interleads|handoff]] — 📦 entregue no ramo (09/12)
- **54** · [[SESSAO-54 - Comercial - Janelas da Plataforma e Limpeza da Funcao Antiga]] · [[handoff_2026_11_18_sessao54_comercial_janelas_e_limpeza|handoff]] — ✅ no ar (25/11)
- **32** · [[SESSAO-32 - Desempenho e Escala - Adequacao de Toda a Plataforma]] · [[handoff_2026_10_16_sessao32_desempenho_escala|handoff]]
- **21** · [[SESSAO-21 - Uniao 3 - Cutover e Desligamento]] · [[handoff_2026_09_22_sessao21_cutover|handoff]]
- **20** · [[SESSAO-20 - Uniao 2 - Modulo Comercial no Front]] · [[handoff_2026_09_16_sessao20_modulo_comercial|handoff]]
- **19** · [[SESSAO-19 - Uniao 1 - Banco do Comercial na Fabrica]] · [[handoff_2026_09_15_sessao19_banco_comercial|handoff]]

<!-- gerado:inicio -->
## Decisões vigentes (21)

- [[D-046 - Uniao das Plataformas o Painel de Recompra vira o modulo|D-46]] · União das Plataformas: o Painel de Recompra vira o módulo Comercial
- [[D-139 - SESSAO-32 o Comercial abre no mes atual e o periodo inteiro|D-139]] · SESSAO-32: o Comercial abre no mês atual e o período inteiro vem pronto do banco
- [[D-532 - O disparo sai direto pela Interleads com modelo aprovado|D-532]] · O disparo sai direto pela Interleads, com modelo aprovado pela Meta
- [[D-533 - Etiquetas e quem atende se configuram por lista na tela|D-533]] · Etiquetas e quem atende se configuram por lista, na tela
- [[D-561 - Falta o dado da variavel a mensagem nao sai|D-561]] · Falta o dado da variável: a mensagem não sai
- [[D-622 - O vendedor fica so com o Painel do vendedor o chat e o que e pessoal|D-622]] · O vendedor fica só com o Painel do vendedor, o chat e o que é pessoal
- [[D-623 - O Painel do vendedor a programacao da rota sem os dados dos outros vendedores|D-623]] · O Painel do vendedor: a programação da rota sem os dados dos outros vendedores
- [[D-626 - A pessoa ligada ao vendedor do Tiny pelo codigo|D-626]] · A pessoa ligada ao vendedor do Tiny pelo código
- [[D-629 - O pedido de vaga e a reserva com prazo duas tabelas a validade geral e a vencida na leitura|D-629]] · O pedido de vaga e a reserva com prazo: duas tabelas, a validade geral e a vencida na…
- [[D-630 - A logistica responde o pedido de vaga aprovar recusar desfazer e aceitar a data sugerida|D-630]] · A logística responde o pedido de vaga: aprovar, recusar, desfazer — e o vendedor aceita…
- [[D-631 - A reserva fecha ao programar os avisos dos pedidos de vaga e o sinal ao vivo|D-631]] · A reserva fecha ao programar; os avisos dos pedidos de vaga; o sinal ao vivo
- [[D-632 - A tela do vendedor o Pedir esta vaga o pino na fabrica e Meus pedidos de vaga no toque|D-632]] · A tela do vendedor: o "Pedir esta vaga", o pino na fábrica e "Meus pedidos de vaga" no…
- [[D-633 - D e o dia em que cada mensagem sai para o cliente|D-633]] · D é o dia em que cada mensagem sai para o cliente
- [[D-634 - O cliente le a data como quarta-feira 16 12|D-634]] · O cliente lê a data como "quarta-feira (16/12)"
- [[D-635 - D+1 que cai no domingo avisa a logistica|D-635]] · D+1 que cai no domingo gera aviso para a logística
- [[D-645 - O limite do dia pela media de moveis que sai sem configurar caminhao|D-645]] · O limite do dia pela média de móveis que sai, sem configurar caminhão (o modo média)
- [[D-727 - Em Todos a ultima compra e a feita com o proprio vendedor|D-727]] · Em "Todos" a última compra é a feita com o próprio vendedor
- [[D-736 - Marcar Nao avisar exige o motivo|D-736]] · Marcar "Não avisar" exige o motivo
- [[D-737 - O motivo do Nao avisar e uma lista com Outro|D-737]] · O motivo do "Não avisar" é uma lista com "Outro"
- [[D-830 - Menos comprados mostra so o que e do catalogo|D-830]] · "Menos comprados" mostra só o que é do catálogo; personalizado não entra
- [[D-880 - Venda e o que nao foi cancelado nem devolvido e o Comercial inteiro fica sem eles|D-880]] · Venda é o que não foi cancelado nem devolvido, e o Comercial inteiro fica sem eles no…

## Provisórias ⏳ — valem até o dono dizer o contrário (50)

- [[D-351 - A janela de confirmacao do Comercial pergunta no titulo e|D-351]] · A janela de confirmação do Comercial pergunta no título e avisa no corpo
- [[D-352 - Os avisos do Comercial sao os da casa e somem em 5 segundos|D-352]] · Os avisos do Comercial são os da casa e somem em 5 segundos
- [[D-353 - O texto de remover membros diz o que acontece com quem sai da|D-353]] · O texto de remover membros diz o que acontece com quem sai da lista
- [[D-354 - Os erros de parar o disparo e encerrar ganham titulo proprio|D-354]] · Os erros de parar o disparo e encerrar ganham título próprio
- [[D-355 - Durante o gesto a janela fica aberta com o botao girando|D-355]] · Durante o gesto a janela fica aberta com o botão girando
- [[D-356 - Trocar a ordem da tabela de clientes volta a pagina 1|D-356]] · Trocar a ordem da tabela de clientes volta à página 1
- [[D-357 - A ordem da tabela de clientes viaja dentro dos filtros|D-357]] · A ordem da tabela de clientes viaja dentro dos filtros
- [[D-534 - A conversa e passada quando o cliente responde|D-534]] · A conversa é passada quando o cliente responde, não no envio
- [[D-535 - O segredo das respostas mora numa tabela so do servidor|D-535]] · O segredo do endereço das respostas mora numa tabela própria, só do servidor
- [[D-536 - O que cada falha do disparo faz e nunca mandar duas vezes|D-536]] · O que cada falha do disparo faz, e nunca mandar duas vezes
- [[D-559 - O ultimo pedido do cliente no disparo e o mais recente em qualquer situacao|D-559]] · O último pedido do cliente no disparo é o mais recente, em qualquer situação
- [[D-560 - A regra do nome de pessoa nas listas de disparo|D-560]] · A regra do "nome de pessoa" nas listas de disparo
- [[D-590 - A tela Mensagens de entrega e so de admin|D-590]] · A tela "Mensagens de entrega" é só de admin
- [[D-591 - A mensagem da vespera sai todo dia no horario da tela|D-591]] · A mensagem da véspera sai todo dia no horário da tela
- [[D-592 - A janela de chegada por rota e o Sai as|D-592]] · A janela de chegada é por rota, com o "Sai às"
- [[D-593 - Um aviso por cliente por dia juntando os pedidos|D-593]] · Um aviso por cliente por dia, juntando os pedidos
- [[D-594 - O teste ate 3 contatos amostra e Enviar teste agora|D-594]] · O teste: até 3 contatos, a amostra e o "Enviar teste agora"
- [[D-595 - Os botoes valem pela ordem|D-595]] · Os botões valem pela ordem (editável)
- [[D-596 - Texto digitado lembrete e depois a logistica|D-596]] · Texto digitado: um lembrete; depois, a logística
- [[D-597 - O toque e do aviso o texto vai para o envio mais recente|D-597]] · O toque é do aviso; o texto vai para o envio mais recente
- [[D-598 - A IA volta no Falar com a loja e no fim do fluxo|D-598]] · A IA volta no "Falar com a loja" e no fim do fluxo
- [[D-599 - Nao avisar por pedido e os lembretes de quem ja foi avisado|D-599]] · "Não avisar" por pedido e o lembrete de quem já foi avisado
- [[D-600 - Vale a ultima resposta e o sistema nunca devolve a rota|D-600]] · Vale a última resposta; o sistema nunca devolve o pedido à rota
- [[D-601 - Os botoes do Outro assunto|D-601]] · Os botões do "Outro assunto": "Falar com a loja" e "Falar com logística"
- [[D-602 - Falar com a loja volta ao atendimento e Falar com logistica vai ao time|D-602]] · "Falar com a loja" volta ao atendimento; "Falar com logística" vai ao time Logística
- [[D-603 - Os dois nomes no sistema e na Interleads|D-603]] · Os dois nomes: "no sistema" e "na Interleads"
- [[D-604 - Achar o aviso da resposta e o fluxo aberto por 48 horas|D-604]] · Achar o aviso da resposta: o fluxo aberto, por 48 horas
- [[D-605 - Falha passageira tenta de novo ate as 20h|D-605]] · Falha passageira tenta de novo a cada 10 minutos, até as 20h
- [[D-636 - Dias corridos de D a D+30|D-636]] · Dias corridos, de D a D+30
- [[D-637 - A variavel de data vale no disparo e na mensagem da vespera|D-637]] · A variável de data vale nos dois lugares
- [[D-638 - O aviso do domingo vale para qualquer dia a frente|D-638]] · O aviso do domingo vale para qualquer dia à frente
- [[D-639 - Um aviso por lista e por domingo na primeira mensagem|D-639]] · Um aviso por lista e por domingo, na primeira mensagem
- [[D-640 - A linha do domingo e a da meia-noite no Iniciar Disparo|D-640]] · A linha do domingo e a da meia-noite no "Iniciar Disparo"
- [[D-646 - O pedido de vaga e a aprovacao pelo dia no modo media|D-646]] · O pedido de vaga e a aprovação pelo dia no modo média
- [[D-728 - O dado do Painel do vendedor mora em tabelas proprias|D-728]] · O dado do Painel do vendedor mora em quatro tabelas próprias, com gatilhos próprios
- [[D-729 - A ordem dos grupos dos pedidos em aberto e a frase da situacao|D-729]] · A ordem dos testes dos grupos dos pedidos em aberto e a frase da situação
- [[D-730 - Novos e recompra no Painel do vendedor|D-730]] · Novos e quem voltou a comprar: pela primeira venda da pessoa na loja inteira
- [[D-731 - Entregas no prazo do vendedor|D-731]] · Entregas no prazo: a entrega da plataforma, desde 19/10/2026, contra a data prevista que…
- [[D-732 - Os detalhes de Meus resultados e o ao vivo de Meus clientes|D-732]] · Os detalhes de Meus resultados e o ao vivo de Meus clientes
- [[D-831 - Catalogo e o movel ativo achado pelo codigo ou pelo nome igual|D-831]] · Catálogo é o móvel ativo no cadastro, achado pelo código ou pelo nome igual
- [[D-832 - Codigo fora do cadastro entra se vendeu nos ultimos 90 dias|D-832]] · Código fora do cadastro entra no catálogo se vendeu nos últimos 90 dias
- [[D-833 - Sob medida servico insumo e fora de linha ficam com os personalizados|D-833]] · Sob medida, serviço, insumo e móvel fora de linha ficam junto dos personalizados
- [[D-834 - Nao vendeu nada e uma opcao a parte|D-834]] · "Não vendeu nada" é uma opção à parte, dentro de "Só catálogo"
- [[D-835 - Mais comprados fica sem o filtro|D-835]] · "Mais comprados" fica sem o filtro
- [[D-836 - A conta do menos comprados nasce na venda pronta e a regra e lida na hora|D-836]] · A conta do "Menos comprados" nasce na venda pronta, e a regra do catálogo é lida na hora
- [[D-881 - No Dashboard os de fora aparecem numa linha e o filtro fica no Painel de recompra|D-881]] · No Dashboard, os de fora aparecem numa linha; o filtro fica no Painel de recompra
- [[D-882 - O historico do cliente mostra os de fora com selo sem somar|D-882]] · O histórico do cliente mostra os cancelados e devolvidos com selo, sem somar
- [[D-883 - Em Cancelados e devolvidos os filtros da vida do cliente ficam desligados|D-883]] · Em Cancelados e devolvidos os filtros da vida do cliente ficam desligados
- [[D-884 - O disparo continua vendo todos os pedidos|D-884]] · O disparo continua vendo todos os pedidos
- [[D-885 - O estado mora na venda pronta e as portas de forma nova ganham nome novo|D-885]] · O estado mora na venda pronta e as portas de forma nova ganham nome novo

## Onde mais ler (só o que a demanda tocar)

- **Banco:** [[Banco - Comercial]]
- **Lições:** [[Memoria - Tiny n8n e Integracoes 1]] · [[Memoria - Tiny n8n e Integracoes 2]]
<!-- gerado:fim -->
