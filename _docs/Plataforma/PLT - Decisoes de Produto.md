---
titulo: Plataforma — Decisões de Produto
tipo: indice
data: 2026-08-19
atualizado: 2026-11-18
tags: [plataforma, decisoes, produto]
---

# ⚖️ PLT — Decisões de Produto

> [!abstract] Como usar
> Toda decisão estrutural da plataforma ganha um ID (`D-NN`), a data, o que foi decidido e as alternativas descartadas. **Decisão revisada nunca é apagada** — ganha `↩️ revisada em AAAA-MM-DD`. Antes de propor qualquer arquitetura ou tela, ler este arquivo.

> [!info] ↪️ 18/11/2026 (SESSAO-49) — este arquivo virou o ÍNDICE
> Cada decisão mora agora na sua própria nota, em `Plataforma/Decisoes/` (`D-NNN - o que a decisão faz`), com o texto original intacto. **Não leia este índice inteiro:** leia o mapa da área (`Mapas/`) e abra só as decisões que ele aponta. Decisão nova = **nota nova** naquela pasta (copie o frontmatter de uma vizinha) — a lista abaixo é gerada por `node scripts/cofre/verificar.mjs --gerar`, ninguém a mantém à mão.

<!-- gerado:inicio -->
## As decisões, por área

**698 decisões** · 251 vigentes · 387 provisórias ⏳ (valem até o dono dizer o contrário) · 60 revisadas por outra. **Próxima livre: D-800.** A área é a principal da decisão; o mapa de cada área (`Mapas/`) lista também as que a tocam de lado.

### Kanban e Produção (41) — [[MOC - Kanban e Producao]]

- [[D-001 - Unidade do card hibrido|D-1]] · Unidade do card: híbrido
- [[D-012 - Setores do dia 1 os do ClickUp estrutura em 2 niveis|D-12]] · Setores do dia 1 = os do ClickUp; estrutura em 2 níveis configurável
- [[D-014 - Etapas internas cadastro livre cada uma com timer proprio|D-14]] · Etapas internas: cadastro livre, cada uma com timer próprio
- [[D-028 - Card do operador dados do produto espaco de imagens som|D-28]] · Card do operador: dados do produto, espaço de imagens, som discreto
- [[D-060 - Rotas das etapas etapa com nome de setor leva ao setor|D-60]] · Rotas das etapas: etapa com nome de setor leva ao setor; CONCLUÍDO leva ao próximo — SECC e CNC…
- [[D-102 - Trazer de volta um card arquivado bloco da automacao e botao|D-102]] · "Trazer de volta" um card arquivado — bloco da automação e botão do admin
- [[D-126 - A marcacao do estado da peca perfeito atencao danificado vira|D-126]] · A marcação do estado da peça (perfeito/atenção/danificado) vira CONFIGURAÇÃO — por setor, por…
- [[D-127 - A LIMPEZA E EMBALAGEM conclui pela etapa EXPEDICAO o botao|D-127]] · A LIMPEZA E EMBALAGEM conclui pela etapa EXPEDIÇÃO — o botão "Concluir produção" sai
- [[D-130 - O ajuste de peca um card avulso de ajuste que leva a peca|D-130]] · O ajuste de peça: um card avulso de "ajuste" que leva a peça de volta à produção com DESTINO…
- [[D-135 - Ajustes de tela do dono|D-135]] · Ajustes de tela do dono
- [[D-136 - As 6 decisoes provisorias da SESSAO-31 confirmadas pelo dono|D-136]] · As 6 decisões provisórias da SESSAO-31 confirmadas pelo dono
- [[D-150 - O prazo e a PRIORIDADE do card de producao|D-150]] · O prazo e a PRIORIDADE do card de produção ⏳
- [[D-151 - Quem muda a prioridade|D-151]] · Quem muda a prioridade ⏳
- [[D-152 - Os RESPONSAVEIS do card por setor|D-152]] · Os RESPONSÁVEIS do card, por setor ⏳
- [[D-153 - A etiqueta que fazia o papel de prioridade|D-153]] · A etiqueta que fazia o papel de prioridade ⏳
- [[D-154 - O organizador da fila entrega prioridade alfabetica|D-154]] · O organizador da fila: entrega, prioridade, alfabética ⏳
- [[D-155 - O card do setor sem o cliente e o card do PCP refeito|D-155]] · O card do setor sem o cliente e o card do PCP refeito ⏳
- [[D-171 - Onde o pedido em stand-by aparece|D-171]] · Onde o pedido em stand-by aparece ⏳
- [[D-173 - O botao MOVER do card a lideranca manda qualquer card|D-173]] · O botão MOVER do card: a liderança manda qualquer card de produção para a FILA de qualquer…
- [[D-187 - O FILTRO DOS QUADROS o numero do pedido ou o nome do movel|D-187]] · O FILTRO DOS QUADROS: o número do pedido ou o nome do móvel, em todo quadro de setor, no tablet…
- [[D-190 - O quadro com rolagem so dentro da coluna como no trello|D-190]] · O QUADRO COM ROLAGEM SÓ DENTRO DA COLUNA, como no Trello
- [[D-290 - Mover a peca para CANCELADO ou NAO ENCONTRADO cancela|D-290]] · Mover a peça para CANCELADO ou NÃO ENCONTRADO cancela a fabricação: sai da produção na hora,…
- [[D-291 - Excluir a peca cancelada e arquivar com fato nada e apagado|D-291]] · "Excluir" a peça cancelada é arquivar com fato; nada é apagado ⏳
- [[D-292 - Os dias da coluna moram na propria etapa Configuracoes|D-292]] · Os dias da coluna moram na própria etapa: Configurações → Setores e etapas, ao lado de "Cancela… ⏳
- [[D-293 - A limpeza roda dentro da rotina da madrugada que ja existe|D-293]] · A limpeza roda dentro da rotina da madrugada que já existe (a conferência com o Tiny, 03:00 de… ⏳
- [[D-294 - So o admin recupera a peca que ja saiu da coluna ela volta|D-294]] · Só o admin recupera a peça que já saiu da coluna; ela volta para a fila do setor dela (a LIMPEZA… ⏳
- [[D-295 - Arrastar de volta a peca volta a ser do pedido so quando|D-295]] · Arrastar de volta: a peça volta a ser do pedido só quando a vaga dele ainda está aberta; senão… ⏳
- [[D-298 - O acerto das pecas que ja estavam paradas|D-298]] · O acerto das peças que já estavam paradas ⏳
- [[D-302 - O destino do movel de pedido cancelado cada escolha e|D-302]] · O destino do móvel de pedido cancelado: cada escolha e as proteções ⏳
- [[D-312 - O PCP nao libera direto numa coluna que cancela|D-312]] · O PCP não libera direto numa coluna que cancela
- [[D-316 - Qual peca mostra qual observacao|D-316]] · Qual peça mostra qual observação ⏳
- [[D-317 - Como a observacao aparece|D-317]] · Como a observação aparece ⏳
- [[D-318 - O preenchimento das observacoes antigas|D-318]] · O preenchimento das observações antigas ⏳
- [[D-326 - Os detalhes da peca que sai e volta pela entrega parcial|D-326]] · Os detalhes da peça que sai e volta pela entrega parcial ⏳
- [[D-490 - A troca de pecas tem botao proprio em todos os setores fora do Mover|D-490]] · A troca de peças tem botão próprio na janela do card, em todos os setores, fora do Mover
- [[D-528 - A capa do card a regra quem muda e nunca no PCP|D-528]] · A capa do card: a regra, quem muda e nunca no PCP ⏳
- [[D-529 - A janela do card mostra os anexos direto|D-529]] · A janela do card mostra os anexos direto, sem 'Ver os anexos' ⏳
- [[D-530 - A miniatura nasce no aparelho e o PDF antigo ganha ao abrir|D-530]] · A miniatura nasce no aparelho; o PDF antigo ganha a dele na primeira vez que alguém abre ⏳
- [[D-531 - O visualizador dos anexos o que entrou e o que ficou de fora do Trello|D-531]] · O visualizador dos anexos: o que entrou e o que ficou de fora do Trello ⏳
- [[D-573 - A etapa ENTREGUE da Limpeza desativada e a etapa desativada continua visivel|D-573]] · A etapa "ENTREGUE" da Limpeza desativada; a etapa desativada continua visível com a peça ⏳
- [[D-574 - O aviso de nome de fim de linha na etapa so avisa|D-574]] · O aviso de nome de fim de linha na etapa só avisa, não bloqueia ⏳

### PCP (33) — [[MOC - PCP]]

- [[D-063 - Frete nao vira peca de producao o resto nasce no PCP e o PCP|D-63]] · Frete não vira peça de produção; o resto nasce no PCP e o PCP escolhe o lugar; pedido sem nada a…
- [[D-085 - Reposicao parada 2 dias uteis da FABRICA seg sex no PCP sai|D-85]] · Reposição parada 2 dias úteis da FÁBRICA (seg–sex) no PCP sai sozinha — o Sistema assina;…
- [[D-088 - O PCP em tres abas Reabastecimento Pedidos aguardando|D-88]] · O PCP em três abas: Reabastecimento · Pedidos aguardando liberação · Todos os pedidos;…
- [[D-090 - Reposicao automatica e escolha da operacao nao pendencia|D-90]] · Reposição automática é escolha da operação, não pendência do dono
- [[D-096 - O pedido vivo que so a conferencia achou entra no PCP|D-96]] · O pedido vivo que só a conferência achou entra no PCP
- [[D-117 - PCP do super admin seletor de situacao do pedido e arquivar|D-117]] · PCP do super admin: seletor de situação do pedido e arquivar em massa — sem mexer no Tiny
- [[D-120 - O pedido entregue sai da ROTAS e mora no PCP com tudo dele|D-120]] · O pedido entregue sai da ROTAS e mora no PCP, com tudo dele num clique
- [[D-132 - O PCP segue o Tiny pedido Faturado Pronto para envio|D-132]] · O PCP segue o Tiny: pedido Faturado, Pronto para envio ou Enviado sai do PCP
- [[D-168 - O PCP ganha horario de expediente|D-168]] · O PCP ganha horário de expediente ⏳
- [[D-169 - O stand-by no PCP|D-169]] · O STAND-BY no PCP ⏳
- [[D-201 - O PEDIDO NOVO USA PELO PCP A PECA SEM DONO QUE JA ESTA|D-201]] · O PEDIDO NOVO USA, PELO PCP, A PEÇA SEM DONO QUE JÁ ESTÁ EM PRODUÇÃO — da reposição de estoque…
- [[D-212 - Itens que o Tiny muda depois da liberacao|D-212]] · Itens que o Tiny muda depois da liberação ⏳
- [[D-215 - A peca ligada ao produto nao a posicao|D-215]] · A peça ligada ao produto, não à posição ⏳
- [[D-269 - O cancelamento no Tiny FECHA o stand-by do pedido na hora|D-269]] · O cancelamento no Tiny FECHA o stand-by do pedido, na hora do cancelamento; o painel de Motivos…
- [[D-296 - A reposicao so perde a peca|D-296]] · A reposição só perde a peça ⏳
- [[D-297 - Detalhes do cancelamento|D-297]] · Detalhes do cancelamento ⏳
- [[D-299 - A aba Cancelados e removidos volta para dentro do PCP|D-299]] · A aba "Cancelados e removidos" volta para dentro do PCP ⏳
- [[D-300 - Remover do PCP so a parte do PCP muda|D-300]] · Remover do PCP: só a parte do PCP muda ⏳
- [[D-301 - Para onde vai este movel quem aparece para Passar para outro|D-301]] · "Para onde vai este móvel?": quem aparece para "Passar para outro pedido" ⏳
- [[D-307 - Cancelar pedido e Ocultar do PCP no lugar do Remover do PCP|D-307]] · "Cancelar pedido" e "Ocultar do PCP" no lugar do "Remover do PCP"
- [[D-308 - Os detalhes do Cancelar pedido|D-308]] · Os detalhes do "Cancelar pedido" ⏳
- [[D-309 - Os detalhes do Ocultar do PCP|D-309]] · Os detalhes do "Ocultar do PCP" ⏳
- [[D-310 - Os 30 dias dos Pedidos ocultos moram na linha do PCP e|D-310]] · Os 30 dias dos "Pedidos ocultos" moram na linha do PCP e o admin muda na própria aba ⏳
- [[D-313 - Incluir pedido no PCP so o pedido que o PCP mostraria pagina|D-313]] · "Incluir pedido no PCP": só o pedido que o PCP mostraria, página a página ao rolar ⏳
- [[D-314 - As abas Cancelados e Pedidos ocultos|D-314]] · As abas "Cancelados" e "Pedidos ocultos" ⏳
- [[D-330 - Mover para o PCP a peca em producao volta ao PCP como vaga|D-330]] · "Mover para o PCP": a peça em produção volta ao PCP como vaga do pedido ou vira reposição de…
- [[D-331 - A lista Volta ao PCP com 5 sementes|D-331]] · A lista "Volta ao PCP" com 5 sementes ⏳
- [[D-332 - A reposicao que veio da producao|D-332]] · A reposição que veio da produção ⏳
- [[D-333 - Usar a mesma peca ao liberar de novo|D-333]] · "Usar a mesma peça" ao liberar de novo ⏳
- [[D-405 - Troca de pecas so entre pecas de pedido|D-405]] · A troca de peças é só entre duas peças de pedido; a de reposição de estoque fica fora ⏳
- [[D-406 - Quem troca pecas entre pedidos a regua do Liberar peca|D-406]] · Quem troca peças entre pedidos: a mesma régua do Liberar peça (logística, PCP e admin) ⏳
- [[D-407 - Duas pecas prontas nao trocam entre si|D-407]] · Duas peças prontas não trocam entre si ⏳
- [[D-408 - Pedido programado nao fica com a peca menos adiantada|D-408]] · Pedido programado para a entrega não fica com a peça menos adiantada ⏳

### Estoque (21) — [[MOC - Estoque]]

- [[D-007 - Estoque modulo da mesma plataforma fase 2|D-7]] · Estoque: módulo da mesma plataforma, fase 2
- [[D-053 - Estoque na frente a 25 troca de ordem com a 24 e absorve|D-53]] · Estoque na frente: a 25 troca de ordem com a 24 e absorve o estoque-base
- [[D-056 - O ID da peca e o SKU reservada ganha a segunda etiqueta a|D-56]] · O ID da peça é o SKU; reservada ganha a segunda etiqueta, a do pedido — fecha a Q-63
- [[D-062 - A sugestao do estoque na liberacao o que e peca igual e quem|D-62]] · A sugestão do estoque na liberação: o que é "peça igual" e quem aceita
- [[D-070 - O estoque dos acabados e a CONTAGEM da logistica entrada|D-70]] · O estoque dos acabados é a CONTAGEM da logística (entrada, baixa e contagem manual) — o Tiny sai…
- [[D-073 - Foto de cada produto no estoque so a logistica e o admin|D-73]] · Foto de cada produto no estoque — só a logística e o admin cadastram
- [[D-074 - Estoque enxuto i no lugar do texto abas em quadrados no canto|D-74]] · Estoque enxuto: "i" no lugar do texto, abas em quadrados no canto superior direito, cartão com a…
- [[D-076 - O Tiny sobe a plataforma vale o saldo SOMADO das duas|D-76]] · O Tiny sobe a plataforma: vale o saldo SOMADO das duas empresas; Tiny acima → a plataforma sobe…
- [[D-077 - A plataforma manda no Tiny entrada baixa e contagem daqui|D-77]] · A plataforma manda no Tiny: entrada, baixa e contagem daqui deixam o Tiny com o número da…
- [[D-078 - A venda reserva a peca na hora o pedido segue no PCP|D-78]] · A venda reserva a peça na hora; o pedido segue no PCP, que decide; nada da venda vai ao Tiny
- [[D-079 - Ponto de partida ligar copia uma vez o saldo do Tiny tudo|D-79]] · Ponto de partida: ligar copia uma vez o saldo do Tiny; tudo nasce desligado e só o admin liga
- [[D-081 - As fotos dos produtos vem do Tiny e aparecem inteiras sem|D-81]] · As fotos dos produtos vêm do Tiny e aparecem inteiras, sem corte
- [[D-083 - O Top X manda no estoque e o tamanho da pagina e so ele tem|D-83]] · O Top X manda no estoque: é o tamanho da página e só ele tem mínimo; a capacidade do galpão sai…
- [[D-084 - Sugestao por dias uteis de VENDA loja seg sab e minimo|D-84]] · Sugestão por dias úteis de VENDA (loja seg–sáb) e mínimo AUTOMÁTICO que trava ao editar; corte…
- [[D-118 - Reservados em venda ate a ENTREGA|D-118]] · Reservados em venda até a ENTREGA
- [[D-119 - Os numeros do estoque ficam PRONTOS no banco o ranking|D-119]] · Os números do estoque ficam PRONTOS no banco; o ranking das vendas anda de madrugada
- [[D-138 - SESSAO-32 o OK dos indices e os insumos separados dos moveis|D-138]] · SESSAO-32: o OK dos índices e os insumos separados dos móveis no estoque
- [[D-186 - Lancar qualquer movel para producao a qualquer momento|D-186]] · LANÇAR QUALQUER MÓVEL PARA PRODUÇÃO, A QUALQUER MOMENTO — o mesmo ícone da fábrica em todo…
- [[D-220 - O PCP e o Estoque falam das mesmas pecas com as mesmas|D-220]] · O PCP e o Estoque falam das mesmas peças com as mesmas palavras ⏳
- [[D-669 - O Top X e o pedido fora do comum vao para a aba Minimos e reposicao do Estoque|D-669]] · O Top X e o pedido fora do comum vão para a aba do Estoque, renomeada "Mínimos e reposição" ⏳
- [[D-672 - Quem so configura o estoque alcanca o Top X pela aba do Estoque|D-672]] · Quem só configura o estoque alcança o Top X pela aba do Estoque ⏳

### Expedição (9) — [[MOC - Expedicao]]

- [[D-133 - A Expedicao mostra so pedido vivo a previsao mais proxima|D-133]] · A Expedição mostra só pedido vivo, a previsão mais próxima primeiro
- [[D-157 - A Expedicao absorve Pedidos em aguardo os filtros|D-157]] · A Expedição absorve "Pedidos em aguardo": os filtros em quadradinhos e o fim da tela do aguardo ⏳
- [[D-219 - A Expedicao LIBERA a peca pronta para outro pedido|D-219]] · A Expedição LIBERA a peça pronta para outro pedido ⏳
- [[D-272 - O pedido em stand-by tambem entra na regra do adiantado|D-272]] · O pedido em stand-by também entra na regra do adiantado com falta ⏳
- [[D-273 - Quadradinho Saiu do PCP pelo Tiny nos filtros da Expedicao|D-273]] · Quadradinho "Saiu do PCP pelo Tiny" nos filtros da Expedição ⏳
- [[D-274 - Com a ida ao Tiny desligada os botoes de voltar ao PCP ficam|D-274]] · Com a ida ao Tiny desligada, os botões de voltar ao PCP ficam apagados, com a explicação ⏳
- [[D-275 - Detalhes do pedido adiantado no Tiny|D-275]] · Detalhes do pedido adiantado no Tiny ⏳
- [[D-343 - Na devolucao a entrega com dia escolhido ou corrigido aparece|D-343]] · Na devolução a entrega com dia escolhido ou corrigido aparece só com o dia ⏳
- [[D-410 - Na janela de liberar peca vem marcada a menos adiantada|D-410]] · Na janela de liberar peça, a oferta da troca vem com a peça menos adiantada marcada ⏳

### Logística e ROTAS (116) — [[MOC - Logistica e ROTAS]]

- [[D-093 - O endereco do cliente que o Tiny manda e o endereco|D-93]] · O endereço do cliente que o Tiny manda é o endereço de entrega das ROTAS
- [[D-108 - A rota da Programacao e calculada PELAS RUAS parte da fabrica|D-108]] · A rota da Programação é calculada PELAS RUAS, parte da fábrica e VOLTA para ela; distância e…
- [[D-112 - Busca de enderecos recusa do servico nao e nao existe|D-112]] · Busca de endereços: recusa do serviço não é "não existe"; um segundo buscador gratuito quando o…
- [[D-113 - Entregue e um fato so dos dois lados e entregue no Tiny fecha|D-113]] · "Entregue" é um fato só, dos dois lados — e entregue no Tiny fecha TUDO do pedido aqui
- [[D-116 - Motivos de nao entregue e de desfazer a entrega|D-116]] · Motivos de "não entregue" e de "desfazer a entrega" em Configurações → Utilitários
- [[D-121 - Entregas do dia e uma aba de ROTAS Entregas nao um filho|D-121]] · "Entregas do dia" é uma aba de ROTAS → Entregas, não um filho do menu
- [[D-128 - Varias rotas por dia no mesmo caminhao cada rota com o seu|D-128]] · Várias rotas por dia no mesmo caminhão — cada rota com o seu dia, a sua ordem e a sua equipe
- [[D-129 - Devolucao o entregador nao marca mais Pedido devolvido|D-129]] · Devolução: o entregador não marca mais "Pedido devolvido"; a LOGÍSTICA marca, as peças ficam "Em…
- [[D-156 - A rota aceita QUALQUER pedido vivo o Lancar para ROTAS deixa|D-156]] · A rota aceita QUALQUER pedido vivo; o "Lançar para ROTAS" deixa de ser passo ⏳
- [[D-158 - A equipe da rota so entregador|D-158]] · A equipe da rota: só entregador ⏳
- [[D-159 - O mapa da rota So a ida e So a volta o Programar sem espaco|D-159]] · O mapa da rota: "Só a ida" e "Só a volta"; o "Programar" sem espaço vazio ⏳
- [[D-170 - Lancar direto para as entregas e Devolver|D-170]] · "Lançar direto para as entregas" e "Devolver" ⏳
- [[D-174 - A rota no GOOGLE MAPS e no WAZE o link oficial sem custo|D-174]] · A rota no GOOGLE MAPS e no WAZE: o link oficial, sem custo, na ordem da plataforma; o entregador…
- [[D-175 - O CALENDARIO da programacao um modo de ver dentro de Rotas|D-175]] · O CALENDÁRIO da programação: um modo de ver dentro de Rotas → Programação, no formato do…
- [[D-193 - O ENDERECO DE ENTREGA DO PEDIDO vale na logistica inteiro sem|D-193]] · O ENDEREÇO DE ENTREGA DO PEDIDO vale na logística, inteiro; sem ele, o do cadastro
- [[D-196 - A PARADA AVULSA NA ROTA titulo endereco com pino observacao|D-196]] · A PARADA AVULSA NA ROTA: título, endereço com pino, observação, Feita/Não feita; a ordem…
- [[D-199 - FILTROS NA PROGRAMACAO DE CAMINHAO a lista para programar|D-199]] · FILTROS NA PROGRAMAÇÃO DE CAMINHÃO — a lista para programar com busca, situação, previsão,…
- [[D-213 - Reabrir a entrega|D-213]] · Reabrir a entrega ⏳
- [[D-214 - A volta atras no Tiny|D-214]] · A volta atrás no Tiny ⏳
- [[D-216 - O acerto do 13787|D-216]] · O acerto do 13787 ⏳
- [[D-217 - O Google Maps e o Waze vao pelo ENDERECO do pedido o ponto|D-217]] · O Google Maps e o Waze vão pelo ENDEREÇO do pedido; o ponto só manda quando uma pessoa o… ⏳
- [[D-218 - A busca de endereco confere o BAIRRO e o CEP o que ela nao|D-218]] · A busca de endereço confere o BAIRRO e o CEP; o que ela não acha (ou acha duvidoso) a logística… ⏳
- [[D-221 - A rota vai SEMPRE pelo endereco do cliente o ponto e so|D-221]] · A rota vai SEMPRE pelo endereço do cliente; o ponto é só do mapa da rota (e se acerta à mão);…
- [[D-267 - Pedido cancelado ou excluido no Tiny sai de ROTAS Entregas|D-267]] · Pedido cancelado (ou excluído) no Tiny sai de ROTAS → Entregas → "A entregar", mesmo lançado ou…
- [[D-270 - Fora do calendario conta so o que nao aparece na grade|D-270]] · "Fora do calendário" conta só o que não aparece na grade
- [[D-276 - Marcar como entregue no dia a entrega pode ser registrada|D-276]] · "Marcar como entregue no dia…": a entrega pode ser registrada no dia em que aconteceu de fato,…
- [[D-277 - O dia da entrega nunca fica antes do dia em que o pedido|D-277]] · O dia da entrega nunca fica antes do dia em que o pedido chegou à plataforma ⏳
- [[D-278 - A hora guardada para um dia passado e o fim do expediente|D-278]] · A hora guardada para um dia passado é o fim do expediente da fábrica naquele dia ⏳
- [[D-279 - No calendario das rotas o entregue aparece no dia REAL com|D-279]] · No calendário das rotas o entregue aparece no dia REAL, com a nota do dia programado quando… ⏳
- [[D-280 - Desfazer do dia e o toque repetido contam pelo dia em que|D-280]] · "Desfazer do dia" (e o toque repetido) contam pelo dia em que a entrega foi REGISTRADA, não pelo… ⏳
- [[D-281 - A correcao do dia da entrega motivo opcional registro novo|D-281]] · A correção do dia da entrega: motivo opcional, registro novo feito na hora ⏳
- [[D-282 - Varios comprovantes de uma vez|D-282]] · Vários comprovantes de uma vez
- [[D-283 - Detalhes da entrega no dia real|D-283]] · Detalhes da entrega no dia real ⏳
- [[D-319 - Editar o endereco de entrega do pedido com o original do Tiny|D-319]] · Editar o endereço de entrega do pedido, com o original do Tiny guardado e a pergunta "salvar…
- [[D-321 - O Tiny mudando o endereco por fora vence e avisa|D-321]] · O Tiny mudando o endereço por fora vence e avisa ⏳
- [[D-322 - Os detalhes do endereco do pedido|D-322]] · Os detalhes do endereço do pedido ⏳
- [[D-323 - Editar a parada avulsa|D-323]] · Editar a parada avulsa ⏳
- [[D-324 - Em Ja programadas o selo do endereco alterado fica na janela|D-324]] · Em "Já programadas" o selo do endereço alterado fica na janela, não no cartão ⏳
- [[D-325 - Na entrega parcial o que ainda esta na fabrica CONTINUA|D-325]] · Na entrega parcial, o que ainda está na fábrica CONTINUA em produção; "Limpar da produção" é a…
- [[D-327 - Revogar a decisao da entrega parcial quantas vezes for preciso|D-327]] · Revogar a decisão da entrega parcial, quantas vezes for preciso
- [[D-328 - Onde o pedido mostra Entregue em parte N de M e a parada|D-328]] · Onde o pedido mostra "Entregue em parte (N de M)" e a parada da rota ⏳
- [[D-329 - So a logistica o PCP e o admin escolhem Limpar da producao|D-329]] · Só a logística, o PCP e o admin escolhem "Limpar da produção" ⏳
- [[D-334 - Os pedidos entregues em parte antes desta sessao|D-334]] · Os pedidos entregues em parte antes desta sessão ⏳
- [[D-340 - A lista de pedidos ganha uma porta nova no banco com a hora do|D-340]] · A lista de pedidos ganha uma porta nova no banco com a hora do registro ⏳
- [[D-341 - A hora da entrega so aparece quando e a hora de verdade|D-341]] · A hora da entrega só aparece quando é a hora de verdade ⏳
- [[D-342 - O texto da linha da entrega na lista de pedidos dia escolhido|D-342]] · O texto da linha da entrega na lista de pedidos dia escolhido e registrado em ⏳
- [[D-346 - Depois que o resto e entregue o selo Entregue em parte some|D-346]] · Depois que o resto é entregue o selo Entregue em parte some das telas da logística ⏳
- [[D-347 - K ainda em producao so com deixar em producao e o pedido|D-347]] · K ainda em produção só com deixar em produção e o pedido aberto ⏳
- [[D-348 - O Calendario da Programacao fica sem o selo Entregue em parte|D-348]] · O Calendário da Programação fica sem o selo Entregue em parte ⏳
- [[D-349 - Em Entregues hoje o aviso em parte vira o selo com os numeros|D-349]] · Em Entregues hoje o aviso em parte vira o selo com os números ⏳
- [[D-350 - ROTAS Entregas fica como estava sem o selo novo|D-350]] · ROTAS → Entregas fica como estava sem o selo novo ⏳
- [[D-368 - A busca de endereco pela Geoapify Photon de reserva Nominatim|D-368]] · A busca de endereço pela Geoapify Photon de reserva Nominatim fora
- [[D-369 - Quando a busca de endereco nao responde a tela avisa e oferece|D-369]] · Quando a busca de endereço não responde a tela avisa e oferece marcar ou tentar de novo
- [[D-370 - A faixa busca de endereco fora mostra desde quando|D-370]] · A faixa busca de endereço fora mostra desde quando
- [[D-371 - A ordem mostrada e a ordem da rota a sugestao so propoe|D-371]] · A ordem mostrada é a ordem da rota — a sugestão só propõe
- [[D-372 - Tirar reprogramar ou remover uma parada nao reordena o resto|D-372]] · Tirar reprogramar ou remover uma parada não reordena o resto da rota
- [[D-373 - O pedido que ganha ponto no mapa nao muda de lugar na rota|D-373]] · O pedido que ganha ponto no mapa não muda de lugar na rota
- [[D-374 - Quem entra numa rota que ja existe vai para o lugar mais perto|D-374]] · Quem entra numa rota que já existe vai para o lugar mais perto
- [[D-375 - Aviso no sino quando a busca de endereco passa 1 hora fora|D-375]] · Aviso no sino quando a busca de endereço passa 1 hora fora
- [[D-376 - Incluir um pedido na montagem poe ele onde o caminho aumenta|D-376]] · Incluir um pedido na montagem põe ele onde o caminho aumenta menos ⏳
- [[D-377 - A numeracao sem buracos da rota e so na tela|D-377]] · A numeração sem buracos da rota é só na tela ⏳
- [[D-378 - A faixa da busca fora so em Rotas e para quem tem endereco|D-378]] · A faixa da busca fora só em Rotas e para quem tem endereço novo a procurar ⏳
- [[D-379 - Os textos dos avisos da busca e da montagem|D-379]] · Os textos dos avisos da busca e da montagem ⏳
- [[D-380 - A pausa entre consultas a Geoapify e as consultas por endereco|D-380]] · A pausa entre consultas à Geoapify e as consultas por endereço ⏳
- [[D-381 - O nao achei fica registrado como procurado pela Geoapify|D-381]] · O não achei fica registrado como procurado pela Geoapify ⏳
- [[D-382 - Tirar com a lista incompleta na tela deixa o resto depois na|D-382]] · Tirar com a lista incompleta na tela deixa o resto depois na ordem que tinha ⏳
- [[D-383 - A montagem com varios pedidos numa rota que ja existe entra no|D-383]] · A montagem com vários pedidos numa rota que já existe entra no fim ⏳
- [[D-384 - A parada avulsa nova segue a regra do lugar mais perto|D-384]] · A parada avulsa nova segue a regra do lugar mais perto ⏳
- [[D-385 - Na montagem um pedido so conta como programar sozinho|D-385]] · Na montagem um pedido só conta como programar sozinho ⏳
- [[D-386 - Dois pedidos no mesmo ponto do mapa ficam juntos o novo antes|D-386]] · Dois pedidos no mesmo ponto do mapa ficam juntos o novo antes ⏳
- [[D-390 - A busca digitada so aceita rua ou casa o lugar vira nao achei|D-390]] · A busca digitada só aceita rua ou casa; o lugar vira "não achei" com onde abrir o mapa
- [[D-391 - Com a rua nao achada o Salvar fica travado ate arrastar o pino|D-391]] · Com a rua não achada o Salvar fica travado até arrastar o pino
- [[D-392 - O pino salvo a mao e conferido antes de salvar|D-392]] · O pino salvo à mão é conferido antes de salvar
- [[D-393 - Ja programadas mostra os pedidos com o pino a conferir|D-393]] · Já programadas mostra os pedidos com o pino a conferir
- [[D-394 - A distancia para conferir o pino contra o CEP e 1 5 km|D-394]] · A distância para conferir o pino contra o CEP é 1,5 km ⏳
- [[D-395 - A busca digitada nao usa mais a memoria de buscas|D-395]] · A busca digitada não usa mais a memória de buscas ⏳
- [[D-396 - O lugar que vem no lugar da rua e o primeiro que o mapa|D-396]] · O lugar que vem no lugar da rua é o primeiro que o mapa devolve ⏳
- [[D-397 - Salvar assim mesmo no aviso libera o botao e nao salva sozinho|D-397]] · Salvar assim mesmo no aviso libera o botão e não salva sozinho ⏳
- [[D-398 - So o pino novo e conferido|D-398]] · Só o pino novo é conferido ⏳
- [[D-399 - O toque em pino a conferir mostra as rotas inteiras|D-399]] · O toque em pino a conferir mostra as rotas inteiras ⏳
- [[D-400 - A lista do pino a conferir conta de hoje em diante pelo dia da|D-400]] · A lista do pino a conferir conta de hoje em diante pelo dia da fábrica ⏳
- [[D-401 - A aba Programar avisa o ponto aproximado como Ja programadas|D-401]] · A aba Programar avisa o ponto aproximado como Já programadas
- [[D-402 - O ponto do CEP e consultado pelo navegador|D-402]] · O ponto do CEP é consultado pelo navegador
- [[D-571 - O cliente retira e o pedido de retirada fora da lista sem programacao|D-571]] · O cliente retira: o pedido de retirada fora da lista "sem programação" ⏳
- [[D-572 - O selo do transporte so quando nao e entrega propria|D-572]] · O selo do transporte só quando não é entrega própria ⏳
- [[D-575 - A data combinada no nao entregue|D-575]] · A data combinada no "não entregue": obrigatória na reagendada, escondida no cancelado ⏳
- [[D-576 - Quem marca nao entregue da a data e Ja colocar na rota e de quem programa|D-576]] · Quem marca "não entregue" dá a data; "Já colocar na rota" é de quem programa ⏳
- [[D-577 - O aviso diario dos pedidos prontos esperando programacao|D-577]] · O aviso diário "Pedidos prontos esperando programação": 7h30, de segunda a sábado ⏳
- [[D-578 - O que o aviso diario conta|D-578]] · O que o aviso diário conta: pronto com entrega vencida ou de hoje, ou sem data há 3 dias ⏳
- [[D-579 - Os selos Nao entregue em e Pronto ha N dias na lista sem programacao|D-579]] · Os selos "Não entregue em…" e "Pronto há N dias" na lista "sem programação" ⏳
- [[D-591 - A mensagem da vespera sai todo dia no horario da tela|D-591]] · A mensagem da véspera sai todo dia no horário da tela ⏳
- [[D-592 - A janela de chegada por rota e o Sai as|D-592]] · A janela de chegada é por rota, com o "Sai às" ⏳
- [[D-593 - Um aviso por cliente por dia juntando os pedidos|D-593]] · Um aviso por cliente por dia, juntando os pedidos ⏳
- [[D-594 - O teste ate 3 contatos amostra e Enviar teste agora|D-594]] · O teste: até 3 contatos, a amostra e o "Enviar teste agora" ⏳
- [[D-595 - Os botoes valem pela ordem|D-595]] · Os botões valem pela ordem (editável) ⏳
- [[D-596 - Texto digitado lembrete e depois a logistica|D-596]] · Texto digitado: um lembrete; depois, a logística ⏳
- [[D-599 - Nao avisar por pedido e os lembretes de quem ja foi avisado|D-599]] · "Não avisar" por pedido e o lembrete de quem já foi avisado ⏳
- [[D-600 - Vale a ultima resposta e o sistema nunca devolve a rota|D-600]] · Vale a última resposta; o sistema nunca devolve o pedido à rota ⏳
- [[D-605 - Falha passageira tenta de novo ate as 20h|D-605]] · Falha passageira tenta de novo a cada 10 minutos, até as 20h ⏳
- [[D-624 - A capacidade dos caminhoes e o dia ou a saida fechada|D-624]] · A capacidade dos caminhões e o dia ou a saída fechada
- [[D-625 - A regra unica da carga e a ocupacao do dia somando os previstos|D-625]] · A regra única da carga e a ocupação do dia somando os previstos
- [[D-628 - O mapa e os caminhoes so para quem tem Rotas entregas ou o endereco do pedido|D-628]] · O mapa e os caminhões só para quem tem Rotas, entregas ou o endereço do pedido
- [[D-630 - A logistica responde o pedido de vaga aprovar recusar desfazer e aceitar a data sugerida|D-630]] · A logística responde o pedido de vaga: aprovar, recusar, desfazer — e o vendedor aceita a data…
- [[D-631 - A reserva fecha ao programar os avisos dos pedidos de vaga e o sinal ao vivo|D-631]] · A reserva fecha ao programar; os avisos dos pedidos de vaga; o sinal ao vivo
- [[D-647 - Fechar o dia inteiro e o fechamento sem caminhao|D-647]] · "Fechar o dia inteiro" é o fechamento sem caminhão (a tabela que já existe) ⏳
- [[D-668 - A situacao da mensagem da vespera mora em Integracoes|D-668]] · A situação da mensagem da véspera mora em Integrações; a configuração dela continua em Mensagens… ⏳
- [[D-683 - O aviso urgente vale para os tres casos da resposta do cliente|D-683]] · O aviso urgente vale para os três casos da resposta do cliente
- [[D-685 - Remarcar sem poder programar os outros pedidos|D-685]] · Remarcar sem poder programar os outros pedidos ⏳
- [[D-688 - Depois de remarcado o cartao mostra quem remarcou e para que dia|D-688]] · Depois de remarcado, o cartão mostra quem remarcou e para que dia, até o "Li" ⏳
- [[D-736 - Marcar Nao avisar exige o motivo|D-736]] · Marcar "Não avisar" exige o motivo
- [[D-737 - O motivo do Nao avisar e uma lista com Outro|D-737]] · O motivo do "Não avisar" é uma lista com "Outro"
- [[D-738 - O texto do Outro tem de 5 a 300 letras|D-738]] · O texto do "Outro" tem de 5 a 300 letras ⏳
- [[D-739 - Desmarcar nao pede motivo|D-739]] · Desmarcar ("Avisar o cliente") não pede motivo ⏳
- [[D-740 - O motivo pode ser trocado pela mesma janelinha|D-740]] · O motivo pode ser trocado pela mesma janelinha ⏳
- [[D-741 - Os ja marcados continuam marcados com motivo nao informado|D-741]] · Os já marcados continuam marcados, com "motivo não informado" ⏳
- [[D-742 - O motivo vai junto para o Nao avisado da vespera|D-742]] · O motivo vai junto para o "Não avisado" da véspera ⏳

### Tiny e n8n (19) — [[MOC - Tiny e n8n]]

- [[D-031 - Entrada de pedidos a plataforma le o proprio banco sem tocar|D-31]] · Entrada de pedidos: a plataforma lê o próprio banco, sem tocar o n8n
- [[D-050 - Integracao Tiny banco edicao no Tiny edita aqui apagar|D-50]] · Integração Tiny → banco: edição no Tiny edita aqui, apagar no Tiny NÃO apaga aqui (só…
- [[D-080 - Um fluxo so no n8n para o Tiny da fabrica catalogo estoque|D-80]] · Um fluxo só no n8n para o Tiny da fábrica (catálogo + estoque); a carga avulsa do saldo morre
- [[D-082 - A foto do Tiny chega sozinha a plataforma a da camera fica|D-82]] · A foto do Tiny chega sozinha à plataforma — a da câmera fica, a apagada no Tiny também
- [[D-097 - O nome do cliente e gravado sem o codigo no lugar do apostrofo|D-97]] · O nome do cliente é gravado sem o código no lugar do apóstrofo
- [[D-098 - O cliente e achado pelo cadastro do Tiny o fluxo de vendas|D-98]] · O cliente é achado pelo cadastro do Tiny; o fluxo de vendas passa esse número — item C da…
- [[D-122 - As contas a receber voltam do Tiny todo dia na conferencia|D-122]] · As contas a receber voltam do Tiny todo dia, na conferência da madrugada
- [[D-123 - O Entregue vai ao Tiny mora dentro da automacao do Tiny|D-123]] · O "Entregue vai ao Tiny" mora dentro da automação do Tiny que já existia
- [[D-142 - Integracao completa com o Tiny as 6 perguntas do plano|D-142]] · Integração completa com o Tiny: as 6 perguntas do plano respondidas
- [[D-143 - Tiny completo o plano aprovado inteiro o que o Tiny nao avisa|D-143]] · Tiny completo: o plano aprovado inteiro; o que o Tiny não avisa, de hora em hora só das 8h às…
- [[D-144 - Os dados proprios da conta da FABRICA no Tiny ficam num|D-144]] · Os dados próprios da conta da FÁBRICA no Tiny ficam num módulo à parte — fora do Comercial e da…
- [[D-145 - A consulta de hora em hora pergunta os produtos alterados|D-145]] · A consulta de hora em hora pergunta os produtos alterados SÓ à fábrica
- [[D-148 - O que o Tiny nao avisa fica em dia pela conferencia|D-148]] · O que o Tiny não avisa fica em dia pela conferência da madrugada; o que foi apagado no Tiny é…
- [[D-194 - A data de entrega mudada ou removida so na plataforma o tiny|D-194]] · A DATA DE ENTREGA MUDADA OU REMOVIDA SÓ NA PLATAFORMA; o Tiny mudando a data, vale o Tiny
- [[D-271 - O pedido que o Tiny levou adiante e ainda tem produto|D-271]] · O pedido que o Tiny levou adiante e ainda tem produto por liberar aparece na Expedição com o…
- [[D-311 - O pedido excluido no Tiny sai do PCP de vez e segue o caminho|D-311]] · O pedido excluído no Tiny sai do PCP de vez e segue o caminho do cancelado
- [[D-315 - A observacao do item do Tiny na capa do card|D-315]] · A observação do item do Tiny na capa do card
- [[D-320 - Salvar na plataforma e no Tiny fica desligado por enquanto|D-320]] · "Salvar na plataforma e no Tiny" fica desligado por enquanto, com o porquê ⏳
- [[D-365 - API e integracoes rele as tres listas numa chamada so|D-365]] · API e integrações relê as três listas numa chamada só ⏳

### Tablet e TV (5) — [[MOC - Tablet e TV]]

- [[D-006 - Dispositivos tablet PC fixo por setor E celular pessoal|D-6]] · Dispositivos: tablet/PC fixo por setor E celular pessoal
- [[D-146 - Tablet 2 0 as 13 respostas provisorias da SESSAO-36|D-146]] · Tablet 2.0: as 13 respostas provisórias da SESSAO-36 + as escolhas extras do Claude ⏳
- [[D-147 - A arrumacao para entrar em producao limpa geral PINs curtos|D-147]] · A arrumação para entrar em produção: limpa geral, PINs curtos, dois níveis novos, pausa por…
- [[D-230 - A permissao Modo TV|D-230]] · A permissão Modo TV ⏳
- [[D-231 - O modo TV|D-231]] · O Modo TV ⏳

### Tempos e Painéis (40) — [[MOC - Tempos e Paineis]]

- [[D-002 - Timer dois contadores por etapa dash compara e soma|D-2]] · Timer: dois contadores por etapa, dash compara e soma
- [[D-029 - Controle de tempo pelo admin horario de funcionamento pausas|D-29]] · Controle de tempo pelo admin: horário de funcionamento, pausas manuais e correção retroativa
- [[D-042 - Dashboards guiados por imagem docs inspiracao dashboards e|D-42]] · Dashboards guiados por imagem: docs/inspiracao/dashboards/ é a régua
- [[D-094 - Bonificacao descartada|D-94]] · Bonificação descartada
- [[D-164 - Motivos de pausa ESPECIAIS Faltou peca Maquina quebrou|D-164]] · Motivos de pausa ESPECIAIS: "Faltou peça", "Máquina quebrou" e "Pausa solicitada por um líder" —…
- [[D-165 - O que nao contar o tempo quer dizer com precisao|D-165]] · O que "não contar o tempo" quer dizer, com precisão ⏳
- [[D-166 - O tempo do CARD nao muda com a pausa especial|D-166]] · O tempo do CARD não muda com a pausa especial ⏳
- [[D-167 - O TEMPO UTIL do card so o expediente do setor o PCP nao tem|D-167]] · O TEMPO ÚTIL do card: só o expediente do setor; o PCP não tem fila ⏳
- [[D-172 - A regua do tempo util vem na abertura do app Lei 2 8|D-172]] · A régua do tempo útil vem na abertura do app — Lei §2/§8 ⏳
- [[D-176 - O PAINEL DE MOTIVOS os maiores problemas da fabrica e|D-176]] · O PAINEL DE MOTIVOS: os maiores problemas da fábrica e das rotas, do maior para o menor
- [[D-197 - Sem card so 5 minutos contam como trabalho a tela segue|D-197]] · SEM CARD, SÓ 5 MINUTOS CONTAM COMO TRABALHO — a tela segue mostrando "trabalhando" até 15
- [[D-198 - O CARD ESQUECIDO na MONTAGEM 2 h rodando sem parar perguntam|D-198]] · O CARD ESQUECIDO: na MONTAGEM, 2 h rodando sem parar perguntam "ainda tem alguém neste card?" —…
- [[D-203 - O TEMPO CERTO o calendario da fabrica a pausa sozinha no fim|D-203]] · O TEMPO CERTO: o calendário da fábrica, a pausa sozinha no fim do expediente, as regras de tempo…
- [[D-204 - O que e o fim do expediente de um trecho|D-204]] · O que é o "fim do expediente" de um trecho ⏳
- [[D-205 - O trabalho simultaneo da mesma pessoa e dividido a forma|D-205]] · O trabalho simultâneo da mesma pessoa é dividido (a forma geral da resposta 12) ⏳
- [[D-206 - Retrabalho quais passagens saem da media|D-206]] · Retrabalho: quais passagens saem da média ⏳
- [[D-207 - Gesto de administrador|D-207]] · Gesto de administrador ⏳
- [[D-208 - A data oficial tira so das MEDIAS o tempo da pessoa conta|D-208]] · A data oficial tira só das MÉDIAS; o tempo da pessoa conta ⏳
- [[D-209 - Os dias da conta|D-209]] · Os dias da conta ⏳
- [[D-210 - O modelo sugerido pelo nome|D-210]] · O modelo sugerido pelo nome ⏳
- [[D-211 - Pequenas escolhas da tela e da regra|D-211]] · Pequenas escolhas da tela e da regra ⏳
- [[D-225 - Sem ranking nas abas internas ficam os Melhores tempos e|D-225]] · Sem ranking nas abas internas; ficam os "Melhores tempos" e o "Melhor da semana" ⏳
- [[D-226 - O que entra nas contas da tela Tempos de producao|D-226]] · O que entra nas contas da tela Tempos de produção ⏳
- [[D-227 - Quem ve o que na tela de tempos|D-227]] · Quem vê o quê na tela de tempos ⏳
- [[D-228 - A conferencia do historico do Trello e a lista Motivos|D-228]] · A conferência do histórico do Trello e a lista "Motivos de conferência" ⏳
- [[D-229 - A carga do historico do Trello|D-229]] · A carga do histórico do Trello ⏳
- [[D-232 - Tempo por setor mora dentro de Tempos de producao|D-232]] · "Tempo por setor" mora dentro de Tempos de produção ⏳
- [[D-233 - Periodos longos com 100 vezes o movimento de hoje passam|D-233]] · Períodos longos com 100 vezes o movimento de hoje passam do tempo-limite ⏳
- [[D-268 - A Visao do dia conta o que o QUADRO mostra a fila e a coluna|D-268]] · A Visão do dia conta o que o QUADRO mostra: a fila é a coluna da fila (com o card avulso), em…
- [[D-284 - Configurar painel em Tempos de producao uma configuracao|D-284]] · "Configurar painel" em Tempos de produção: uma configuração só, do admin, que vale para a tela e…
- [[D-285 - So o admin ve o botao Configurar painel e so ele salva|D-285]] · Só o admin vê o botão "Configurar painel" e só ele salva ⏳
- [[D-286 - Tres tipos de grafico empilhadas por montador barras e linhas|D-286]] · Três tipos de gráfico: empilhadas por montador, barras e linhas ⏳
- [[D-287 - Dupla com um desligado aparece como a letra ou o nome de quem|D-287]] · Dupla com um desligado aparece como a letra (ou o nome) de quem está ligado + "Outros" ⏳
- [[D-288 - A linha do tempo padrao virou uma marca na linha do dia|D-288]] · A "linha do tempo padrão" virou uma marca na linha do dia da aba Dia ⏳
- [[D-289 - Detalhes da configuracao do painel|D-289]] · Detalhes da configuração do painel ⏳
- [[D-358 - A porta de abertura junta as leituras de sempre e nao as|D-358]] · A porta de abertura junta as leituras de sempre e não as reescreve ⏳
- [[D-359 - O periodo dos paineis e resolvido no banco|D-359]] · O período dos painéis é resolvido no banco ⏳
- [[D-360 - O guardado dos paineis vale 30 segundos pelo endereco|D-360]] · O guardado dos painéis vale 30 segundos pelo endereço ⏳
- [[D-364 - As metas de Pessoas ganham guardado proprio|D-364]] · As metas de Pessoas ganham guardado próprio ⏳
- [[D-409 - Os tempos ficam com a peca fisica na troca|D-409]] · Na troca, os tempos ficam com a peça física e nada é recalculado ⏳

### Comercial (43) — [[MOC - Comercial]]

- [[D-046 - Uniao das Plataformas o Painel de Recompra vira o modulo|D-46]] · União das Plataformas: o Painel de Recompra vira o módulo Comercial
- [[D-139 - SESSAO-32 o Comercial abre no mes atual e o periodo inteiro|D-139]] · SESSAO-32: o Comercial abre no mês atual e o período inteiro vem pronto do banco
- [[D-351 - A janela de confirmacao do Comercial pergunta no titulo e|D-351]] · A janela de confirmação do Comercial pergunta no título e avisa no corpo ⏳
- [[D-352 - Os avisos do Comercial sao os da casa e somem em 5 segundos|D-352]] · Os avisos do Comercial são os da casa e somem em 5 segundos ⏳
- [[D-353 - O texto de remover membros diz o que acontece com quem sai da|D-353]] · O texto de remover membros diz o que acontece com quem sai da lista ⏳
- [[D-354 - Os erros de parar o disparo e encerrar ganham titulo proprio|D-354]] · Os erros de parar o disparo e encerrar ganham título próprio ⏳
- [[D-355 - Durante o gesto a janela fica aberta com o botao girando|D-355]] · Durante o gesto a janela fica aberta com o botão girando ⏳
- [[D-356 - Trocar a ordem da tabela de clientes volta a pagina 1|D-356]] · Trocar a ordem da tabela de clientes volta à página 1 ⏳
- [[D-357 - A ordem da tabela de clientes viaja dentro dos filtros|D-357]] · A ordem da tabela de clientes viaja dentro dos filtros ⏳
- [[D-532 - O disparo sai direto pela Interleads com modelo aprovado|D-532]] · O disparo sai direto pela Interleads, com modelo aprovado pela Meta
- [[D-533 - Etiquetas e quem atende se configuram por lista na tela|D-533]] · Etiquetas e quem atende se configuram por lista, na tela
- [[D-534 - A conversa e passada quando o cliente responde|D-534]] · A conversa é passada quando o cliente responde, não no envio ⏳
- [[D-535 - O segredo das respostas mora numa tabela so do servidor|D-535]] · O segredo do endereço das respostas mora numa tabela própria, só do servidor ⏳
- [[D-536 - O que cada falha do disparo faz e nunca mandar duas vezes|D-536]] · O que cada falha do disparo faz, e nunca mandar duas vezes ⏳
- [[D-559 - O ultimo pedido do cliente no disparo e o mais recente em qualquer situacao|D-559]] · O último pedido do cliente no disparo é o mais recente, em qualquer situação ⏳
- [[D-560 - A regra do nome de pessoa nas listas de disparo|D-560]] · A regra do "nome de pessoa" nas listas de disparo ⏳
- [[D-561 - Falta o dado da variavel a mensagem nao sai|D-561]] · Falta o dado da variável: a mensagem não sai
- [[D-590 - A tela Mensagens de entrega e so de admin|D-590]] · A tela "Mensagens de entrega" é só de admin ⏳
- [[D-597 - O toque e do aviso o texto vai para o envio mais recente|D-597]] · O toque é do aviso; o texto vai para o envio mais recente ⏳
- [[D-598 - A IA volta no Falar com a loja e no fim do fluxo|D-598]] · A IA volta no "Falar com a loja" e no fim do fluxo ⏳
- [[D-601 - Os botoes do Outro assunto|D-601]] · Os botões do "Outro assunto": "Falar com a loja" e "Falar com logística" ⏳
- [[D-602 - Falar com a loja volta ao atendimento e Falar com logistica vai ao time|D-602]] · "Falar com a loja" volta ao atendimento; "Falar com logística" vai ao time Logística ⏳
- [[D-603 - Os dois nomes no sistema e na Interleads|D-603]] · Os dois nomes: "no sistema" e "na Interleads" ⏳
- [[D-604 - Achar o aviso da resposta e o fluxo aberto por 48 horas|D-604]] · Achar o aviso da resposta: o fluxo aberto, por 48 horas ⏳
- [[D-623 - O Painel do vendedor a programacao da rota sem os dados dos outros vendedores|D-623]] · O Painel do vendedor: a programação da rota sem os dados dos outros vendedores
- [[D-629 - O pedido de vaga e a reserva com prazo duas tabelas a validade geral e a vencida na leitura|D-629]] · O pedido de vaga e a reserva com prazo: duas tabelas, a validade geral e a vencida na leitura
- [[D-632 - A tela do vendedor o Pedir esta vaga o pino na fabrica e Meus pedidos de vaga no toque|D-632]] · A tela do vendedor: o "Pedir esta vaga", o pino na fábrica e "Meus pedidos de vaga" no toque
- [[D-633 - D e o dia em que cada mensagem sai para o cliente|D-633]] · D é o dia em que cada mensagem sai para o cliente
- [[D-634 - O cliente le a data como quarta-feira 16 12|D-634]] · O cliente lê a data como "quarta-feira (16/12)"
- [[D-635 - D+1 que cai no domingo avisa a logistica|D-635]] · D+1 que cai no domingo gera aviso para a logística
- [[D-636 - Dias corridos de D a D+30|D-636]] · Dias corridos, de D a D+30 ⏳
- [[D-637 - A variavel de data vale no disparo e na mensagem da vespera|D-637]] · A variável de data vale nos dois lugares ⏳
- [[D-638 - O aviso do domingo vale para qualquer dia a frente|D-638]] · O aviso do domingo vale para qualquer dia à frente ⏳
- [[D-639 - Um aviso por lista e por domingo na primeira mensagem|D-639]] · Um aviso por lista e por domingo, na primeira mensagem ⏳
- [[D-640 - A linha do domingo e a da meia-noite no Iniciar Disparo|D-640]] · A linha do domingo e a da meia-noite no "Iniciar Disparo" ⏳
- [[D-645 - O limite do dia pela media de moveis que sai sem configurar caminhao|D-645]] · O limite do dia pela média de móveis que sai, sem configurar caminhão (o modo média)
- [[D-646 - O pedido de vaga e a aprovacao pelo dia no modo media|D-646]] · O pedido de vaga e a aprovação pelo dia no modo média ⏳
- [[D-727 - Em Todos a ultima compra e a feita com o proprio vendedor|D-727]] · Em "Todos" a última compra é a feita com o próprio vendedor
- [[D-728 - O dado do Painel do vendedor mora em tabelas proprias|D-728]] · O dado do Painel do vendedor mora em quatro tabelas próprias, com gatilhos próprios ⏳
- [[D-729 - A ordem dos grupos dos pedidos em aberto e a frase da situacao|D-729]] · A ordem dos testes dos grupos dos pedidos em aberto e a frase da situação ⏳
- [[D-730 - Novos e recompra no Painel do vendedor|D-730]] · Novos e quem voltou a comprar: pela primeira venda da pessoa na loja inteira ⏳
- [[D-731 - Entregas no prazo do vendedor|D-731]] · Entregas no prazo: a entrega da plataforma, desde 19/10/2026, contra a data prevista que vale ⏳
- [[D-732 - Os detalhes de Meus resultados e o ao vivo de Meus clientes|D-732]] · Os detalhes de Meus resultados e o ao vivo de Meus clientes ⏳

### Acesso e Usuários (70) — [[MOC - Acesso e Usuarios]]

- [[D-021 - Identidade e acesso uma tabela matricula senha padrao|D-21]] · Identidade e acesso: uma tabela, matrícula, senha padrão com troca obrigatória
- [[D-041 - Identidade Meu Perfil com 8 temas Domoby login com logo|D-41]] · Identidade: Meu Perfil com 8 temas Domoby; login com logo metálica
- [[D-043 - Meu Perfil nome de login editavel pelo proprio e-mail tambem|D-43]] · Meu Perfil: nome de login editável pelo próprio, e-mail também, foto própria, log de tudo
- [[D-049 - Saida de usuario excluir de fato so sem historia arquivar|D-49]] · Saída de usuário: excluir de fato só sem história; arquivar realoca as pendências ao líder
- [[D-052 - Cadastro de ADMIN nao exige setor|D-52]] · Cadastro de ADMIN não exige setor
- [[D-068 - Dados sensiveis do cadastro fora da API|D-68]] · Dados sensíveis do cadastro fora da API
- [[D-091 - Tres tipos de usuario da fabrica do comercial e dos dois|D-91]] · Três tipos de usuário — da fábrica, do comercial e dos dois — com permissões bem definidas; o…
- [[D-163 - Entrar sem digitar o e-mail o aparelho lembra o nome|D-163]] · Entrar sem digitar o e-mail: o aparelho lembra o nome de usuário, e o PIN aceita usuário
- [[D-191 - ESQUECI MINHA SENHA LIBERADO POR UM ADMINISTRADOR aviso|D-191]] · "ESQUECI MINHA SENHA" LIBERADO POR UM ADMINISTRADOR: aviso urgente na tela, 2 h, uma troca, só…
- [[D-192 - A REVISAO DE SEGURANCA a segunda camada de permissoes a trava|D-192]] · A REVISÃO DE SEGURANÇA: a segunda camada de permissões, a trava geral do PIN de setor e os…
- [[D-200 - O PEDIDO DE TROCA DE SENHA PARA E-MAIL SEM CADASTRO AVISA|D-200]] · O PEDIDO DE TROCA DE SENHA PARA E-MAIL SEM CADASTRO AVISA OS ADMINISTRADORES; a tela de quem…
- [[D-404 - O login honesto queda do servidor e aviso de instabilidade nunca senha incorreta|D-404]] · O login honesto: queda do servidor é aviso de instabilidade, nunca senha incorreta ⏳
- [[D-540 - Nivel area e cargo a base nova das permissoes|D-540]] · Nível, área e cargo: a base nova das permissões
- [[D-541 - Quem mexe em permissoes a hierarquia e o super admin invisivel|D-541]] · Quem mexe em permissões, a hierarquia e o super admin invisível
- [[D-542 - Modos de tela tablet TV e entregador viram permissao e cargo|D-542]] · Modos de tela: tablet, TV e entregador viram permissão e cargo
- [[D-543 - A conversao das pessoas de 08 12 ninguem perde o que usa|D-543]] · A conversão das pessoas de 08/12: ninguém perde o que usa
- [[D-544 - Toda tela botao e porta nova nasce no catalogo com area e|D-544]] · Toda tela, botão e porta nova nasce no catálogo, com área e nível
- [[D-546 - A area do admin e rotulo e filtro nao corta permissao|D-546]] · A área do admin é rótulo e filtro, não corta permissão ⏳
- [[D-547 - O admin cria outro admin como hoje so o super admin cria|D-547]] · O admin cria outro admin, como hoje; só o super admin cria super admin ⏳
- [[D-548 - Para quem esta abaixo o super admin aparece como Admin|D-548]] · Para quem está abaixo, o super admin aparece como Admin
- [[D-549 - O time do gestor|D-549]] · O time do gestor ⏳
- [[D-550 - O gestor ve so o time dele na Equipe e cadastra com|D-550]] · O gestor vê só o time dele na Equipe e cadastra com cargo pronto ⏳
- [[D-551 - Alcance diferente vira permissao separada|D-551]] · Alcance diferente vira permissão separada ⏳
- [[D-552 - A conta Testes continua Admin com a marca de conta de teste|D-552]] · A conta Testes continua Admin, com a marca de conta de teste ⏳
- [[D-553 - O cargo e generico e os setores sao da pessoa|D-553]] · O cargo é genérico e os setores são da pessoa ⏳
- [[D-554 - A chamada do sistema passa o visitante sem login nao|D-554]] · A chamada do sistema passa; o visitante sem login não ⏳
- [[D-555 - O admin nao mexe em outro admin a senha do dono e|D-555]] · O admin não mexe em outro admin; a senha do dono é decidida pelo próprio dono
- [[D-556 - Entregador Modo TV e pode ajudar sairam do cadastro viram cargo e|D-556]] · Entregador, Modo TV e 'pode ajudar' saíram do cadastro: viram cargo e ajuste
- [[D-557 - Espiar outro setor pelo PIN fica so para quem tinha o nivel|D-557]] · 'Espiar outro setor pelo PIN' fica só para quem tinha o nível 'linha de produção' ⏳
- [[D-558 - Os acessos por acidente que saem na conversao|D-558]] · Os acessos por acidente que saem na conversão
- [[D-562 - Voltar ao real sai do teste sem apagar|D-562]] · 'Voltar ao real' sai do teste sem apagar; só 'Encerrar e apagar' apaga ⏳
- [[D-563 - O teste esquecido se apaga sozinho depois de 24 horas sem gravacao|D-563]] · O teste esquecido se apaga sozinho depois de 24 horas sem gravação
- [[D-564 - A copia do real aponta para os anexos do real|D-564]] · A cópia do real aponta para os anexos do real, sem copiar arquivo ⏳
- [[D-565 - As automacoes nao rodam dentro do teste|D-565]] · As automações não rodam dentro do teste ⏳
- [[D-566 - O convite para pessoa real chega so pelo sino dela|D-566]] · O convite para pessoa real chega só pelo sino dela ⏳
- [[D-567 - O dono pode ter varios testes abertos cada pessoa num so|D-567]] · O dono pode ter vários testes abertos; cada pessoa está em um só por vez ⏳
- [[D-568 - Os vendedores ganham o Comercial inteiro menos a Interleads|D-568]] · Os vendedores ganham o Comercial inteiro com o disparo, menos Configurações › Interleads ⏳
- [[D-569 - O Comercial botao a botao e o disparo perguntando ao motor|D-569]] · O Comercial botão a botão, e as funções do servidor do disparo perguntando ao motor ⏳
- [[D-570 - O modo espiao a marca o guarda e a limpeza sem tabela nova|D-570]] · O modo espião: a marca, o guarda e a limpeza, sem tabela nova ⏳
- [[D-580 - A copia do teste e um card avulso ligado a peca real|D-580]] · A cópia do teste é um card avulso ligado à peça real
- [[D-581 - Os sinais ao vivo de dentro do teste nao saem|D-581]] · Os sinais ao vivo de dentro do teste não saem para ninguém
- [[D-582 - Marcar como lida no real de dentro do teste nao grava|D-582]] · Marcar como lida uma conversa ou um aviso real, de dentro do teste, não grava nada ⏳
- [[D-583 - Os arquivos do teste nao tem pasta propria a limpeza apaga todos|D-583]] · Os arquivos do teste não têm pasta própria; a limpeza apaga todos
- [[D-586 - O que cada porta que grava faz dentro do teste|D-586]] · O que cada porta que grava faz dentro de um teste do modo espião ⏳
- [[D-587 - O navegador nao grava direto nas tabelas sem marca de dentro do teste|D-587]] · O navegador não grava direto nas tabelas sem marca de dentro do teste ⏳
- [[D-589 - O guarda dos botoes e as excecoes da operacao|D-589]] · O guarda dos botões e as exceções da operação ⏳
- [[D-606 - A parada avulsa pede a permissao nao so estar na equipe da rota|D-606]] · A parada avulsa pede a permissão, não só estar na equipe da rota
- [[D-607 - O stand-by e de quem pode o stand-by|D-607]] · O stand-by é de quem pode o stand-by
- [[D-608 - As contas de modo ficam com o que a tela delas abre|D-608]] · As contas de modo ficam com o que a tela delas abre
- [[D-609 - O aviso de erro das automacoes e so do dono|D-609]] · O aviso de erro das automações é só do dono ⏳
- [[D-610 - Ver como esta pessoa ve acompanha a permissao de ajustar|D-610]] · Ver como esta pessoa vê acompanha a permissão de ajustar
- [[D-612 - O dono aparece como Admin e os testes seguem a decisao|D-612]] · O dono aparece como Admin para quem está abaixo e os testes seguem a decisão
- [[D-613 - Nada sai de dentro de um teste nem pelas funcoes do servidor|D-613]] · Nada sai de dentro de um teste, nem pelas funções do servidor ⏳
- [[D-614 - A recusa sem permissao sempre fala em portugues|D-614]] · A recusa sem permissão sempre fala, em português ⏳
- [[D-615 - Tarefa para outra pessoa pede a permissao do time|D-615]] · Tarefa para outra pessoa pede a permissão do time
- [[D-616 - O Gestor cadastra no time com a area do cargo|D-616]] · O Gestor cadastra no time com a área do cargo ⏳
- [[D-617 - A trava das portas aceita as duas regras de programar sem comentario|D-617]] · A trava das portas aceita as duas regras de programar sem comentário
- [[D-618 - Peca pronta na Expedicao tem publico proprio e o Joao Lucas recebe|D-618]] · Peça pronta na Expedição tem público próprio, e o João Lucas recebe
- [[D-619 - A limpeza das colunas antigas o que sai e o que fica|D-619]] · A limpeza das colunas antigas: o que sai e o que fica
- [[D-620 - Quem nasce sem cargo so a conta de aparelho o resto e recusado|D-620]] · Quem nasce sem cargo: só a conta de aparelho; o resto é recusado ⏳
- [[D-621 - O Raphael da Interleads continua Admin|D-621]] · O Raphael da Interleads continua Admin
- [[D-622 - O vendedor fica so com o Painel do vendedor o chat e o que e pessoal|D-622]] · O vendedor fica só com o Painel do vendedor, o chat e o que é pessoal
- [[D-626 - A pessoa ligada ao vendedor do Tiny pelo codigo|D-626]] · A pessoa ligada ao vendedor do Tiny pelo código
- [[D-627 - A logistica avalia os tres cargos que programam ganham os pedidos de vaga e a capacidade|D-627]] · A logística avalia: os três cargos que programam ganham os pedidos de vaga e a capacidade
- [[D-673 - Em Integracoes cada linha segue a permissao de ver e de mudar de hoje|D-673]] · Em Integrações, cada linha segue a permissão de ver e de mudar de hoje ⏳
- [[D-680 - A permissao nova Recebe e pode remarcar rota de um pedido com|D-680]] · A permissão nova "Recebe e pode remarcar rota de um pedido com entrega reagendada"
- [[D-681 - So Joao Lucas e Guilherme tem a permissao de remarcar o super|D-681]] · Só João Lucas e Guilherme têm a permissão de remarcar; o super admin, sempre
- [[D-684 - So o super admin tem o X que fecha o aviso urgente|D-684]] · Só o super admin tem o "X" que fecha o aviso urgente
- [[D-690 - O X do super admin fecha so para ele e nao conta|D-690]] · O "X" do super admin fecha só para ele e não conta como "Li" ⏳
- [[D-691 - O nivel minimo da permissao de remarcar e Operador|D-691]] · O nível mínimo da permissão de remarcar é Operador ⏳

### Auditoria e Logs (4) — [[MOC - Auditoria e Logs]]

- [[D-040 - Auditoria total toda atividade de usuario gera log persistido|D-40]] · Auditoria total: toda atividade de usuário gera log persistido
- [[D-095 - Auditoria no Painel admin o rastro de tudo quem quando onde|D-95]] · Auditoria no Painel admin: o rastro de tudo — quem, quando, onde, o quê e porquê
- [[D-305 - A trilha diz por que a pagina abriu|D-305]] · A trilha diz por que a página abriu ⏳
- [[D-345 - A Auditoria traduz a configuracao do painel de tempos na hora|D-345]] · A Auditoria traduz a configuração do painel de tempos na hora de mostrar ⏳

### Publicação e Infra (15) — [[MOC - Publicacao e Infra]]

- [[D-008 - Banco o mesmo Supabase da fabrica|D-8]] · Banco: o mesmo Supabase da fábrica
- [[D-015 - Stack escolhida pelo Claude Code e imutavel depois|D-15]] · Stack escolhida pelo Claude Code, e imutável depois
- [[D-019 - Banco o projeto da org Tech e o de producao e por ora e onde|D-19]] · Banco: o projeto da org Tech é o de produção, e por ora é onde se trabalha
- [[D-020 - Sem PR e sem protecao de branch enquanto o dono for o unico|D-20]] · Sem PR e sem proteção de branch enquanto o dono for o único
- [[D-047 - Regra permanente nenhuma tabela nova se uma existente pode|D-47]] · Regra permanente: nenhuma tabela nova se uma existente pode ser reutilizada
- [[D-303 - A versao e o codigo e documentacao nao publica a mudanca|D-303]] · A versão é o código e documentação não publica — ⏳ a mudança na Vercel só entra com o OK do dono ⏳
- [[D-304 - O momento seguro de recarregar|D-304]] · O momento seguro de recarregar ⏳
- [[D-306 - A plataforma abre como aplicativo um icone uma janela|D-306]] · A plataforma abre como aplicativo: um ícone, uma janela só
- [[D-335 - Os roteiros do cofre nao publicam o site|D-335]] · Os roteiros do cofre não publicam o site ⏳
- [[D-366 - Telas numa leitura sobem banco antes do site no mesmo gesto|D-366]] · Telas numa leitura sobem banco antes do site no mesmo gesto ⏳
- [[D-367 - Ficam de fora de proposito indice novo paginacao dos cadastros|D-367]] · Ficam de fora de propósito índice novo paginação dos cadastros e a porta do login ⏳
- [[D-403 - O alarme de queda da plataforma e-mail 2 falhas 5 min lembrete de 1 h|D-403]] · O alarme de queda da plataforma: e-mail, 2 falhas seguidas, 5 min, lembrete de 1 h ⏳
- [[D-733 - O aviso amarelo do JS inicial em 225 KB com o teto em 250|D-733]] · O aviso amarelo do JS inicial em 225 KB, com o teto em 250 ⏳
- [[D-734 - Um metodo so de medir o JS inicial o do index html|D-734]] · Um método só de medir o JS inicial: o do index.html, com gzip 9 ⏳
- [[D-735 - A casca leva so o que aparece na primeira tela ou roda desde a abertura|D-735]] · A casca leva só o que aparece na primeira tela ou roda desde a abertura ⏳

### Meu Painel, Chat e Automações (142) — [[MOC - Meu Painel Chat e Automacoes]]

- [[D-034 - Delegacao 3 modos por setor sorteio entre logados tarefa|D-34]] · Delegação: 3 modos por setor, sorteio entre logados, tarefa avulsa sem timer obrigatório
- [[D-051 - Meu Painel 2 0 tres filas subtarefas tarefa privada e|D-51]] · Meu Painel 2.0: três filas, subtarefas, tarefa privada e o painel pessoal
- [[D-066 - Aniversarios o Sistema publica os parabens nos Avisos gerais|D-66]] · Aniversários: o Sistema publica os parabéns nos Avisos gerais
- [[D-092 - Automacoes so admin cria por ora o modulo e o laboratorio|D-92]] · Automações: só admin cria, por ora; o módulo é o laboratório
- [[D-099 - A automacao pode mover o card sozinha e serve para tudo quem|D-99]] · A automação pode mover o card sozinha — e serve "para tudo"; quem monta e liga é só o super…
- [[D-103 - As regras do motor na hora no banco nunca derruba o gesto|D-103]] · As regras do motor: na hora, no banco, nunca derruba o gesto; cadeia até 5; obedece às regras de…
- [[D-104 - Teste ao vivo com os cards de teste|D-104]] · Teste ao vivo com os cards de teste
- [[D-105 - O editor de uma automacao e uma AREA DE TRABALHO menu|D-105]] · O editor de uma automação é uma ÁREA DE TRABALHO: menu recolhido, canvas na tela toda, barra…
- [[D-106 - O Se senao a condicao com DUAS saidas cada uma com|D-106]] · O "Se… senão": a condição com DUAS saídas, cada uma com os próprios passos
- [[D-107 - Excluir automacao some de vez o que ela fez FICA na Auditoria|D-107]] · Excluir automação: some de vez; o que ela fez FICA na Auditoria, marcado "automação excluída"
- [[D-131 - Mensagens podem ser editadas e apagadas no card e no chat|D-131]] · Mensagens podem ser editadas e apagadas — no card e no chat; a história fica
- [[D-162 - As notificacoes fecham com qualquer toque fora do painel|D-162]] · As notificações fecham com qualquer toque fora do painel
- [[D-202 - OS AVISOS QUE CADA UM RECEBE ESCOLHIDOS EM CONFIGURACOES|D-202]] · OS AVISOS QUE CADA UM RECEBE, ESCOLHIDOS EM CONFIGURAÇÕES → AVISOS; os erros de automação ganham…
- [[D-260 - Tech Sugestao de melhoria o quadro que toda a equipe acompanha|D-260]] · Tech → "Sugestão de melhoria": o quadro que toda a equipe acompanha
- [[D-261 - So o dono super admin move os cards do quadro de sugestoes|D-261]] · Só o dono (super admin) move os cards do quadro de sugestões
- [[D-262 - Recusar exige o motivo que vai no aviso para quem sugeriu|D-262]] · Recusar exige o motivo, que vai no aviso para quem sugeriu
- [[D-263 - Finalizada avisa quem sugeriu ele testa e APROVA ou DEVOLVE|D-263]] · Finalizada avisa quem sugeriu; ele testa e APROVA ou DEVOLVE com uma sugestão nova, com o…
- [[D-264 - A pendencia de teste e uma tarefa do Sistema da pessoa aviso|D-264]] · A pendência de teste é uma tarefa do Sistema da pessoa; aviso e pendência levam à ficha pelo… ⏳
- [[D-265 - A bolinha das sugestoes acompanha todo usuario em toda tela|D-265]] · A bolinha das sugestões acompanha todo usuário, em toda tela, menos o modo tablet ⏳
- [[D-266 - Ordem e numeros do quadro de sugestoes|D-266]] · Ordem e números do quadro de sugestões ⏳
- [[D-361 - O trabalho da pessoa e uma leitura so e traz so o que a tela|D-361]] · O trabalho da pessoa é uma leitura só e traz só o que a tela aberta mostra ⏳
- [[D-362 - O contador de subtarefas vem contado do banco|D-362]] · O contador de subtarefas vem contado do banco ⏳
- [[D-363 - O numero do pedido dos cards vem na mesma porta dos afazeres|D-363]] · O número do pedido dos cards vem na mesma porta dos afazeres ⏳
- [[D-387 - O aviso Busca de endereco fora do ar para admin e logistica|D-387]] · O aviso Busca de endereço fora do ar para admin e logística ⏳
- [[D-388 - A busca que volta nao vira aviso no sino|D-388]] · A busca que volta não vira aviso no sino ⏳
- [[D-389 - A chamada que so leu do guardado tambem avisa a busca fora|D-389]] · A chamada que só leu do guardado também avisa a busca fora ⏳
- [[D-412 - Fixar ate 5 conversas, na ordem de fixacao|D-412]] · Fixar até 5 conversas, na ordem de fixação ⏳
- [[D-413 - Fixar ate 3 mensagens por conversa|D-413]] · Fixar até 3 mensagens por conversa ⏳
- [[D-414 - Reacoes 1 por pessoa por mensagem|D-414]] · Reações: 1 por pessoa por mensagem ⏳
- [[D-416 - Confirmacao de leitura sempre ligada|D-416]] · Confirmação de leitura sempre ligada ⏳
- [[D-417 - Digitando so com a conversa aberta|D-417]] · 'Digitando…' só com a conversa aberta ⏳
- [[D-418 - Os gestos pessoais do chat nao vao para a trilha de atividad|D-418]] · Os gestos pessoais do chat não vão para a trilha de atividade ⏳
- [[D-419 - Na tela, a conversa em grupo se chama grupo|D-419]] · Na tela, a conversa em grupo se chama 'grupo' ⏳
- [[D-420 - Avisos gerais nao se arquivam|D-420]] · Avisos gerais não se arquivam ⏳
- [[D-421 - arroba todos|D-421]] · @todos ⏳
- [[D-422 - Encaminhar|D-422]] · Encaminhar ⏳
- [[D-423 - Busca de mensagens|D-423]] · Busca de mensagens ⏳
- [[D-424 - Rascunho por conversa guardado no aparelho|D-424]] · Rascunho por conversa guardado no aparelho ⏳
- [[D-426 - Arquivos do chat ate 25 MB programas bloqueados|D-426]] · Arquivos do chat até 25 MB; programas bloqueados ⏳
- [[D-427 - Uma mensagem por envio, ate 10 arquivos, uma legenda|D-427]] · Uma mensagem por envio, até 10 arquivos, uma legenda ⏳
- [[D-428 - Foto comprimida no aparelho|D-428]] · Foto comprimida no aparelho ⏳
- [[D-429 - Audio ate 15 min, no minimo 1 s|D-429]] · Áudio até 15 min, no mínimo 1 s ⏳
- [[D-430 - Gestos do audio como no WhatsApp|D-430]] · Gestos do áudio como no WhatsApp ⏳
- [[D-431 - Ouvido|D-431]] · 'Ouvido' ⏳
- [[D-432 - Encaminhar nao copia o arquivo|D-432]] · Encaminhar não copia o arquivo ⏳
- [[D-433 - Limpeza diaria dos orfaos|D-433]] · Limpeza diária dos órfãos ⏳
- [[D-434 - Espaco dos arquivos|D-434]] · Espaço dos arquivos ⏳
- [[D-435 - O mini reprodutor|D-435]] · O mini reprodutor ⏳
- [[D-437 - Emojis com o desenho do aparelho|D-437]] · Emojis com o desenho do aparelho ⏳
- [[D-438 - Recentes e tom de pele no aparelho|D-438]] · Recentes e tom de pele no aparelho ⏳
- [[D-439 - Atalho|D-439]] · Atalho `:` ⏳
- [[D-441 - Limites|D-441]] · Limites ⏳
- [[D-442 - Pacote da empresa|D-442]] · Pacote da empresa ⏳
- [[D-444 - GIF animado vira figurinha parada|D-444]] · GIF animado vira figurinha parada ⏳
- [[D-445 - Sem remover fundo|D-445]] · Sem 'remover fundo' ⏳
- [[D-446 - Chamadas de voz e video pelo LiveKit, nada de midia na Supab|D-446]] · Chamadas de voz e vídeo pelo LiveKit, nada de mídia na Supabase ⏳
- [[D-447 - Onde se liga|D-447]] · Onde se liga ⏳
- [[D-448 - Uma chamada viva por conversa|D-448]] · Uma chamada viva por conversa ⏳
- [[D-449 - Perdida em 45 s|D-449]] · Perdida em 45 s ⏳
- [[D-450 - Particular acaba quando um sai grupo acaba quando o ultimo s|D-450]] · Particular acaba quando um sai; grupo acaba quando o último sai ⏳
- [[D-452 - Ate 16 quadros de video por pagina e ate 50 pessoas na chama|D-452]] · Até 16 quadros de vídeo por página e até 50 pessoas na chamada ⏳
- [[D-454 - Economia de dados|D-454]] · 'Economia de dados' ⏳
- [[D-455 - Toque sintetizado no navegador|D-455]] · Toque sintetizado no navegador ⏳
- [[D-456 - Gravacao no navegador de quem grava, direto para o Google Dr|D-456]] · Gravação no navegador de quem grava, direto para o Google Drive da conta da empresa ⏳
- [[D-458 - Uma gravacao por vez em cada chamada|D-458]] · Uma gravação por vez em cada chamada ⏳
- [[D-459 - Quem grava pode parar ninguem mais para a gravacao dos outro|D-459]] · Quem grava pode parar; ninguém mais para a gravação dos outros ⏳
- [[D-460 - O e-mail de destino so aparece para quem gravou|D-460]] · O e-mail de destino só aparece para quem gravou ⏳
- [[D-461 - Chamada de voz grava so o audio de video, a grade composta|D-461]] · Chamada de voz grava só o áudio; de vídeo, a grade composta ⏳
- [[D-462 - Plano B do envio|D-462]] · Plano B do envio ⏳
- [[D-464 - Grupo aberto x privado|D-464]] · Grupo aberto x privado ⏳
- [[D-465 - So administradores poem, tiram, promovem e rebaixam|D-465]] · Só administradores põem, tiram, promovem e rebaixam ⏳
- [[D-466 - Ultimo admin sai o membro mais antigo vira admin|D-466]] · Último admin sai → o membro mais antigo vira admin ⏳
- [[D-468 - Varios canais de avisos o padrao e o mais antigo Avisos gera|D-468]] · Vários canais de avisos; o padrão é o mais antigo (Avisos gerais), sempre obrigatório e da… ⏳
- [[D-469 - Publico do canal pelo fato|D-469]] · Público do canal pelo fato ⏳
- [[D-470 - Canal obrigatorio|D-470]] · Canal obrigatório ⏳
- [[D-471 - Quem publica no canal|D-471]] · Quem publica no canal ⏳
- [[D-472 - Pedir ciencia|D-472]] · Pedir ciência ⏳
- [[D-473 - arroba todos|D-473]] · @todos ⏳
- [[D-474 - Enquete|D-474]] · Enquete ⏳
- [[D-475 - Mensagem de sistema sem frase pronta no banco|D-475]] · Mensagem de sistema sem frase pronta no banco ⏳
- [[D-476 - Na tela Grupo e Canal de avisos no banco o codigo segue cana|D-476]] · Na tela 'Grupo' e 'Canal de avisos'; no banco o código segue `canal`/`avisos` ⏳
- [[D-477 - A chamada vira UMA mensagem na conversa, que anda com ela|D-477]] · A chamada vira UMA mensagem na conversa, que anda com ela ⏳
- [[D-478 - A gravacao concluida vira um aviso na conversa|D-478]] · A gravação concluída vira um aviso na conversa ⏳
- [[D-479 - Avisos dentro do app|D-479]] · Avisos dentro do app ⏳
- [[D-480 - Avisos com o sistema fechado push|D-480]] · Avisos com o sistema fechado (push) ⏳
- [[D-481 - Quem recebe o push de mensagem|D-481]] · Quem recebe o push de mensagem ⏳
- [[D-482 - Chamada no push|D-482]] · Chamada no push ⏳
- [[D-483 - O push nasce DESLIGADO no banco|D-483]] · O push nasce DESLIGADO no banco ⏳
- [[D-484 - A enquete virou item do clipe|D-484]] · A enquete virou item do clipe ⏳
- [[D-485 - A conta do tablet nao aparece como online agora|D-485]] · A conta do tablet não aparece como 'online agora' ⏳
- [[D-487 - A leitura direta das mensagens e conversas sai da API|D-487]] · A leitura direta das mensagens e conversas sai da API (só pelas portas)
- [[D-488 - No celular e no tablet o Enter quebra a linha|D-488]] · No celular e no tablet o Enter quebra a linha (envia pelo botão) ⏳
- [[D-491 - Apagar mensagem apaga de verdade|D-491]] · Apagar mensagem apaga de verdade
- [[D-492 - Quem criou o grupo e administrador para sempre|D-492]] · Quem criou o grupo é administrador para sempre
- [[D-493 - Funcionarios tambem criam grupos|D-493]] · Funcionários também criam grupos
- [[D-494 - Arquivar e so pessoal e a conversa fica arquivada|D-494]] · Arquivar é só pessoal e a conversa fica arquivada
- [[D-495 - Figurinhas so dentro da plataforma|D-495]] · Figurinhas só dentro da plataforma
- [[D-496 - Limpeza das figurinhas sem dono aos sabados|D-496]] · Limpeza das figurinhas sem dono: uma vez por semana, aos sábados
- [[D-497 - Paginas do chat 10 mensagens e 7 conversas no banco|D-497]] · Páginas do chat: 10 mensagens e 7 conversas, com o teto no banco
- [[D-498 - Online segue o temporizador de ausente da plataforma|D-498]] · Online segue o temporizador de "ausente" da plataforma
- [[D-499 - O tablet so toca em chamada de grupo|D-499]] · O tablet só toca em chamada de grupo
- [[D-500 - Chamada em espera|D-500]] · Chamada em espera
- [[D-501 - Chamadas no grupo todos so administradores ou desligadas|D-501]] · Chamadas no grupo: todos, só administradores ou desligadas
- [[D-502 - Gravar para e-mail de fora pede codigo de confirmacao|D-502]] · Gravar para e-mail de fora pede código de confirmação
- [[D-503 - O que depende de conta externa fica escondido ate ligar|D-503]] · O que depende de conta externa fica escondido até ligar
- [[D-504 - O criador que sai do grupo|D-504]] · O criador que sai do grupo ⏳
- [[D-505 - Conversa arquivada nao avisa nem com mencao|D-505]] · Conversa arquivada não avisa nem com menção ⏳
- [[D-506 - O codigo da gravacao dura 10 minutos e aceita 5 tentativas|D-506]] · O código da gravação dura 10 minutos e aceita 5 tentativas ⏳
- [[D-507 - O papel de parede do chat e desenho proprio sem opcao Liso|D-507]] · O papel de parede do chat é desenho próprio, sem a opção Liso ⏳
- [[D-508 - Na tela do chat as bolinhas flutuantes ficam acima da caixa de escrever|D-508]] · Na tela do chat, as bolinhas flutuantes ficam acima da caixa de escrever ⏳
- [[D-509 - O microfone tem ate 2,5 s para acordar antes de gravar|D-509]] · O microfone tem até 2,5 s para acordar antes de gravar ⏳
- [[D-510 - Controles proprios configuracao e interruptor escolha do envio e caixa de marcar|D-510]] · Controles próprios: configuração é interruptor, escolha do envio é caixa de marcar ⏳
- [[D-511 - O contato da plataforma guarda so a pessoa o de fora guarda o nome|D-511]] · O contato da plataforma guarda só a pessoa; o de fora guarda o nome ⏳
- [[D-512 - As respostas do evento moram na tabela dos votos|D-512]] · As respostas do evento moram na tabela dos votos ⏳
- [[D-513 - Evento quem mexe e quando congela|D-513]] · Evento: quem mexe e quando congela ⏳
- [[D-514 - Encaminhar contato sim evento nao|D-514]] · Encaminhar: contato sim, evento não ⏳
- [[D-515 - Lembrete do evento pelo arquivo de agenda sem rotina nova|D-515]] · Lembrete do evento pelo arquivo de agenda, sem rotina nova no servidor ⏳
- [[D-516 - O clipe na ordem do WhatsApp so com o que existe|D-516]] · O clipe na ordem do WhatsApp, só com o que existe ⏳
- [[D-517 - Seletor de data e interruptor proprios no evento|D-517]] · Seletor de data e interruptor próprios no evento ⏳
- [[D-518 - Grupo excluido quem estava ve so o aviso e o apagar|D-518]] · Grupo excluído: quem estava vê só o aviso e o "Apagar da minha lista" (sem histórico) ⏳
- [[D-519 - Excluir grupo so quem criou a marca e a lista de cada um|D-519]] · Excluir grupo: só quem criou; a marca reaproveita a coluna sem uso e cada um guarda o grupo na… ⏳
- [[D-520 - Grupos excluidos a pasta do super admin so leitura|D-520]] · "Grupos excluídos": os grupos vazios numa pasta só do super admin, só para leitura ⏳
- [[D-521 - Todo aviso de canto some em 5 segundos|D-521]] · Todo aviso de canto some em 5 s (pausa com o mouse ou o foco) ⏳
- [[D-522 - A voz da gravacao em WebM e a troca para MP4 no n8n|D-522]] · A gravação de VOZ sai em WebM (metade do peso); a troca para MP4 é um passo do n8n, desligado…
- [[D-523 - Gravar video quando alguma camera esta ligada|D-523]] · "Gravar" grava VÍDEO se alguma câmera estiver ligada na hora; câmera que liga no meio de uma… ⏳
- [[D-524 - Recursos passageiros da chamada pelo canal de dados|D-524]] · Reações, mão levantada e rabiscos passam só pela sala da chamada (nada no banco); quem entra… ⏳
- [[D-525 - Moderar a chamada so quem administra o grupo|D-525]] · Quem administra o grupo silencia alguém, silencia todos e tira alguém da chamada (não da… ⏳
- [[D-526 - O chat da chamada e a conversa de sempre|D-526]] · O chat da chamada é a própria conversa (mesma porta de envio, mesmo compositor); sem tabela… ⏳
- [[D-527 - Mais dois recursos de mercado e as preferencias da chamada|D-527]] · Os dois recursos a mais: "Você está no mudo" e "Silenciar todos"; as preferências da chamada… ⏳
- [[D-641 - A ligacao comeca a tocar sem esperar a permissao|D-641]] · A ligação começa a tocar sem esperar a permissão ⏳
- [[D-642 - Ligacao com mais de 45 s nunca toca|D-642]] · Ligação com mais de 45 s nunca toca ⏳
- [[D-643 - Ligacao perdida com a internet fora nao gera aviso de canto|D-643]] · Ligação perdida enquanto a internet estava fora não gera aviso de canto ⏳
- [[D-644 - O motivo da camera e do microfone vai para o registro de atividade|D-644]] · O motivo da câmera e do microfone vai para o registro de atividade ⏳
- [[D-649 - Silenciado continua no mudo mesmo com a permissao chegando depois|D-649]] · Silenciado continua no mudo mesmo com a permissão chegando depois ⏳
- [[D-650 - No Mac os atalhos e a tela compartilhada falam a lingua do Mac|D-650]] · No Mac, os atalhos e a tela compartilhada falam a língua do Mac ⏳
- [[D-682 - O aviso urgente fica no canto de cima ate o Li e|D-682]] · O aviso urgente fica no canto de cima até o "Li" e não some ao sair e entrar
- [[D-686 - Quem recebia os avisos da logistica deixa de receber os tres casos|D-686]] · Quem recebia os avisos da logística deixa de receber os três casos ⏳
- [[D-687 - O aviso urgente nao se desliga em Configuracoes Avisos|D-687]] · O aviso urgente não se desliga em Configurações › Avisos ⏳
- [[D-689 - Avisos urgentes empilhados o mais novo em cima tres e mais N|D-689]] · Avisos urgentes empilhados: o mais novo em cima, três e "mais N" ⏳
- [[D-692 - A urgencia mora ao lado do catalogo de avisos e e copiada|D-692]] · A urgência mora ao lado do catálogo de avisos e é copiada no aviso ⏳
- [[D-693 - Recolher a pilha de avisos urgentes numa pilula que continua no canto|D-693]] · "Recolher" a pilha de avisos urgentes numa pílula que continua no canto ⏳
- [[D-694 - O aviso urgente nao se apaga pela tela e a trava pula|D-694]] · O aviso urgente não se apaga pela tela, e a trava pula calada ⏳

### Interface e Navegação (16) — [[MOC - Interface e Navegacao]]

- [[D-027 - Padroes de interface menu lateral modelo de sistema no cofre|D-27]] · Padrões de interface: menu lateral, modelo de sistema no cofre, microinterações, sem códigos…
- [[D-036 - Lei de navegacao hierarquia pai filho pai nunca navega rota|D-36]] · Lei de navegação: hierarquia pai→filho, pai nunca navega, rota sempre /pai/filho
- [[D-100 - O Painel admin vira Configuracoes nasce o Painel super admin|D-100]] · O "Painel admin" vira Configurações; nasce o Painel super admin (só o dono): Automações e…
- [[D-161 - O grupo Pedidos do menu mora logo abaixo de Rotas|D-161]] · O grupo "Pedidos" do menu mora logo abaixo de "Rotas"
- [[D-188 - A BUSCA GERAL a lupa ao lado do sino acha os cards de TODOS|D-188]] · A BUSCA GERAL: a lupa ao lado do sino acha os cards de TODOS os setores e diz onde cada um está
- [[D-344 - A busca geral diz Entregue em pelo dia real da entrega|D-344]] · A busca geral diz Entregue em pelo dia real da entrega ⏳
- [[D-660 - Configuracoes tem pagina principal por area e o menu segue as areas|D-660]] · Configurações tem uma página principal que mostra todas as telas, por área, e o menu segue as…
- [[D-661 - Os cartoes de Configuracoes nao tem espaco em branco|D-661]] · Os cartões de Configurações não têm espaço em branco por dentro
- [[D-662 - Tudo o que so liga e desliga vai para um lugar so Integracoes|D-662]] · Tudo o que só liga e desliga vai para um lugar só: Configurações › Sistema › Integrações
- [[D-663 - O Tech continua no menu com a Sugestao de melhoria dentro|D-663]] · O Tech continua no menu, com a Sugestão de melhoria dentro
- [[D-664 - O Super admin deixa de ser grupo do menu e vira area de Configuracoes|D-664]] · O Super admin deixa de ser grupo do menu e vira uma área de Configurações, só para o dono
- [[D-665 - Configuracoes primeiro os Dashboards depois|D-665]] · Configurações primeiro; os Dashboards depois
- [[D-666 - Os nomes e a ordem das areas de Configuracoes|D-666]] · Os nomes e a ordem das áreas de Configurações, e a tela de cada área ⏳
- [[D-667 - Gestao da equipe vira Equipe e Utilitarios vira Motivos e Etiquetas e campos|D-667]] · "Gestão da equipe" vira "Equipe"; "Utilitários" vira Motivos e Etiquetas e campos ⏳
- [[D-670 - Os enderecos de Configuracoes continuam de dois niveis|D-670]] · Os endereços de Configurações continuam de dois níveis; a área não entra no endereço ⏳
- [[D-671 - As areas que abrem e fecham valem so para Configuracoes|D-671]] · As áreas que abrem e fecham no menu valem só para Configurações ⏳

### Processo de Trabalho (15) — [[MOC - Processo de Trabalho]]

- [[D-010 - Metodo de trabalho sessoes Claude Code ordenadas CLAUDE md|D-10]] · Método de trabalho: sessões Claude Code ordenadas + CLAUDE.md com limites
- [[D-016 - Bloco 1 de construcao Sessoes 01 05|D-16]] · Bloco 1 de construção = Sessões 01→05
- [[D-017 - Formato dos prompts do Claude Code minimo so o caminho|D-17]] · Formato dos prompts do Claude Code: mínimo, só o caminho
- [[D-026 - Bloco noturno autonomo sessoes 07 12 sem perguntas durante|D-26]] · Bloco noturno autônomo: sessões 07→12 sem perguntas durante a execução
- [[D-030 - Publicacao adiada nenhum deploy no bloco noturno|D-30]] · Publicação adiada: nenhum deploy no bloco noturno
- [[D-035 - Plataforma funcional primeiro externo em standby Bloco 3|D-35]] · Plataforma funcional primeiro: externo em standby; Bloco 3 = Sessões 13→16 com checkpoint
- [[D-141 - As respostas do dono sobre o que ficou da SESSAO-32 e|D-141]] · As respostas do dono sobre o que ficou da SESSAO-32 e as pendências antigas
- [[D-336 - A leitura por camadas obrigatoria ate 40 KB o mapa da area|D-336]] · A leitura por camadas: obrigatória até 40 KB, o mapa da área e o resto só por ligação ⏳
- [[D-337 - Uma nota por decisao com nome em portugues a citacao vira|D-337]] · Uma nota por decisão, com nome em português; a citação vira ligação com apelido; número pulado… ⏳
- [[D-338 - Os tetos de tamanho do cofre o que e erro o que e aviso|D-338]] · Os tetos de tamanho do cofre: o que é erro, o que é aviso e o que não se cobra ⏳
- [[D-339 - O que saiu da frente o Arquivo a Ordem curta e a copia|D-339]] · O que saiu da frente: o Arquivo, a Ordem curta e a cópia repetida ⏳
- [[D-584 - O corte das duas frases no arquivo de regras do projeto|D-584]] · O corte das duas frases no arquivo de regras do projeto
- [[D-585 - A publicacao das permissoes sobe sozinha so de madrugada quando tudo estiver verde|D-585]] · A publicação das permissões (74 + 75 + 76) sobe sozinha, só de madrugada, quando tudo estiver…
- [[D-588 - O ambiente de teste local das permissoes|D-588]] · O ambiente de teste local das permissões: a Supabase de mentira, o login de verdade e a… ⏳
- [[D-648 - O ClickUp sai da casa nenhuma sessao mexe mais nele|D-648]] · O ClickUp sai da casa: nenhuma sessão mexe mais nele

### Produtos (49) — [[MOC - Produtos]]

- [[D-700 - O FACTORY e o sistema sao independentes e conversam por uma porta|D-700]] · O FACTORY e o sistema são independentes e conversam por uma porta de dados
- [[D-701 - O codigo do modelo e a identidade permanente e existe Unir|D-701]] · O código do modelo é a identidade permanente (e existe "Unir") ⏳
- [[D-702 - A carga inicial so a pasta DOMOBY como rascunho versao 0|D-702]] · A carga inicial: só a pasta DOMOBY, como rascunho, na versão 0 ⏳
- [[D-703 - O contrato do pacote do movel versao 1|D-703]] · O contrato do pacote do móvel, versão 1 ⏳
- [[D-704 - A miniatura do modelo mora no armario publico das fotos|D-704]] · A miniatura do modelo mora no armário público das fotos de produto ⏳
- [[D-705 - O escopo modelos na chave da API fechado nos dois sentidos|D-705]] · O escopo "modelos" na chave da API, fechado nos dois sentidos ⏳
- [[D-706 - Um produto do Tiny tem no maximo um modelo|D-706]] · Um produto do Tiny tem no máximo um modelo; um modelo serve a vários produtos ⏳
- [[D-707 - A sugestao pelo nome nunca liga sozinha|D-707]] · A sugestão pelo nome nunca liga sozinha ⏳
- [[D-708 - Os tetos do pacote e o limite de 20 envios por minuto|D-708]] · Os tetos do pacote e o limite de 20 envios por minuto ⏳
- [[D-709 - A versao aprovada vale ate outra ser aprovada|D-709]] · A versão aprovada vale até outra ser aprovada; a pendente mais nova substitui a mais antiga ⏳
- [[D-710 - As permissoes dos modelos nascem so no Admin completo e no Super admin|D-710]] · As permissões dos modelos nascem só no Admin completo e no Super admin ⏳
- [[D-711 - Modelos em Fabrica Produtos|D-711]] · O nome e o lugar: "Modelos", em Fábrica › Produtos ⏳
- [[D-712 - A ordem das etapas do FACTORY no sistema|D-712]] · A ordem das etapas do FACTORY no sistema
- [[D-713 - Nas pecas do movel manda o modelo|D-713]] · Nas peças do móvel, manda o modelo
- [[D-714 - O pacote que chega so vale depois de aprovado|D-714]] · O pacote que chega só vale depois de aprovado no sistema
- [[D-715 - O preco e calculado pelo sistema|D-715]] · O preço é calculado pelo sistema
- [[D-716 - O Parizot nunca tem acesso ao codigo do sistema|D-716]] · O Parizot nunca tem acesso ao código do sistema
- [[D-717 - Cada coisa do FACTORY no seu lugar|D-717]] · Cada coisa do FACTORY no seu lugar
- [[D-718 - Tres tabelas novas para os modelos|D-718]] · Três tabelas novas para os modelos (nenhuma existente serve) ⏳
- [[D-719 - O 3D mora em Fabrica Produtos com todos os niveis de detalhe|D-719]] · O 3D mora em Fábrica › Produtos, com todos os níveis de detalhe do FACTORY
- [[D-720 - Carregar ja o 3D dos 5 moveis que tem forma pronta|D-720]] · Carregar já o 3D dos 5 móveis que têm forma pronta, nos rascunhos, sem aprovar
- [[D-721 - A forma 3D e guardada tambem a parte|D-721]] · A forma 3D é guardada também à parte, um arquivo por versão, só baixado no clique ⏳
- [[D-722 - Qual 3D aparece a aprovada sem ela a mais nova com 3D|D-722]] · Qual 3D aparece: o da aprovada; sem ela, o da mais nova com 3D, com o selo da situação
- [[D-723 - Quem ve o 3D quem tem ver modelos|D-723]] · Quem vê o 3D: quem tem "ver modelos" — nenhuma permissão nova ⏳
- [[D-724 - O visualizador do sistema e reescrito em WebGL puro|D-724]] · O visualizador do sistema é reescrito em WebGL puro, num pedaço próprio ⏳
- [[D-725 - O endereco proprio do 3D com a peca marcada pelo endereco|D-725]] · O endereço próprio do 3D, com a versão e a peça pelo endereço ⏳
- [[D-726 - A excecao na guarda da versao por a forma onde nao havia|D-726]] · A exceção na guarda da versão: pôr a forma onde não havia, só na carga inicial ⏳
- [[D-750 - O sistema puxa os dados do FACTORY rodando o codigo dele no PC do dono|D-750]] · O sistema puxa os dados do FACTORY rodando o código dele no PC do dono
- [[D-751 - A fila roda o leitor do FACTORY no PC do dono para os 69 moveis DOMOBY|D-751]] · A fila roda o leitor do FACTORY no PC do dono para os 69 móveis DOMOBY
- [[D-752 - As versoes puxadas do FACTORY entram esperando aprovacao|D-752]] · As versões puxadas do FACTORY entram "Esperando aprovação" ⏳
- [[D-753 - A colagem da peca entra no contrato como versao 1.1|D-753]] · A colagem da peça entra no contrato como versão 1.1 ⏳
- [[D-754 - As pecas viram linhas no banco uma por peca fisica|D-754]] · As peças viram linhas no banco, uma por peça física (tabela nova) ⏳
- [[D-755 - Aprovar os selecionados na lista de modelos|D-755]] · "Aprovar os selecionados" na lista de modelos ⏳
- [[D-756 - Puxar de novo so cria versao quando o conteudo mudou|D-756]] · Puxar de novo só cria versão quando o conteúdo mudou ⏳
- [[D-757 - As regras tecnicas do puxador do FACTORY|D-757]] · As regras técnicas do puxador do FACTORY (número, medidas, fitas, tubos) ⏳
- [[D-770 - O FACTORY do PC se atualiza pela pasta do Google Drive|D-770]] · O FACTORY do PC se atualiza pela pasta do Google Drive onde o Parizot publica
- [[D-771 - O FACTORY se atualiza so quando a fila roda|D-771]] · O FACTORY se atualiza só quando a fila roda, não em horário marcado ⏳
- [[D-772 - A biblioteca do PC vira espelho da publicada|D-772]] · A biblioteca do PC vira espelho da publicada: o que saiu do pacote sai daqui ⏳
- [[D-773 - Guardar as 3 ultimas copias de seguranca do FACTORY|D-773]] · Guardar as 3 últimas cópias de segurança do FACTORY e só avisar das mais velhas ⏳
- [[D-790 - A etiqueta da peca sai do sistema no desenho do Parizot|D-790]] · A etiqueta da peça sai do sistema, no desenho do Parizot
- [[D-791 - Nada se faz no FACTORY o sistema puxa e implementa no nosso|D-791]] · Nada se faz no FACTORY: o sistema puxa de lá e implementa no nosso
- [[D-792 - O topo da etiqueta e o pedido ou Reposicao sem o nome do cliente|D-792]] · O topo da etiqueta: o pedido ou "Reposição", sem o nome do cliente ⏳
- [[D-793 - A etiqueta usa a versao aprovada sem ela a mais nova com pecas|D-793]] · A etiqueta usa a versão aprovada; sem ela, a mais nova com peças, com aviso na tela ⏳
- [[D-794 - Onde se imprime a etiqueta no card no quadro do setor e no modelo|D-794]] · Onde se imprime a etiqueta: no card, no quadro do setor (vários cards) e no modelo ⏳
- [[D-795 - O 3D pelo endereco abre para qualquer pessoa logada|D-795]] · O 3D pelo endereço (o QR) abre para qualquer pessoa logada ⏳
- [[D-796 - Quem imprime as etiquetas e quem ve o card|D-796]] · Quem imprime as etiquetas: quem vê o card (e, pelo modelo, quem tem "ver modelos") ⏳
- [[D-797 - Sem codigo de barras ate o corte vir e a marca so quando a cor se repete na impressao|D-797]] · Sem código de barras até o corte vir para o sistema; a marca só quando a mesma cor vem de duas… ⏳
- [[D-798 - Um desenho de etiqueta so o Completa ate o editor de modelos|D-798]] · Um desenho de etiqueta só, o "Completa", até o editor de modelos ⏳
- [[D-799 - O marcar varios cards para as etiquetas vale em todo setor de producao|D-799]] · O marcar vários cards para as etiquetas vale em todo setor de produção (não só na SECC) ⏳

### Revisadas por outra decisão (60) — ficam para a história; vale a que revisou

- [[D-003 - Destino do card manual hoje automacao via API amanha|D-3]] · Destino do card: manual hoje, automação via API amanhã → [[D-059 - Quadros de producao so por arrasto o unico botao e Concluir|D-59]], [[D-099 - A automacao pode mover o card sozinha e serve para tudo quem|D-99]]
- [[D-004 - Produtividade e bonificacao|D-4]] · Produtividade e bonificação → [[D-094 - Bonificacao descartada|D-94]]
- [[D-005 - Escopo producao primeiro logistica depois|D-5]] · Escopo: produção primeiro, logística depois → [[D-033 - ROTAS dentro da plataforma ClickUp nao recebe mais nada|D-33]]
- [[D-009 - Qualidade em 3 estados em TODA transicao com dupla atestacao|D-9]] · Qualidade em 3 estados em TODA transição, com dupla atestação → [[D-126 - A marcacao do estado da peca perfeito atencao danificado vira|D-126]]
- [[D-011 - API antecipada entrada de pedidos via n8n logo apos o kanban|D-11]] · API antecipada: entrada de pedidos via n8n logo após o kanban → [[D-023 - Replanejamento da jornada a partir da 5 posicao|D-23]]
- [[D-013 - Entrada unica e saidas terminais do fluxo|D-13]] · Entrada única e saídas terminais do fluxo → [[D-058 - O lugar da peca pronta com pedido Pedidos em aguardo|D-58]]
- [[D-018 - Fins de linha ESTOQUE e ROTAS nascem juntos|D-18]] · Fins de linha: ESTOQUE e ROTAS nascem juntos → [[D-058 - O lugar da peca pronta com pedido Pedidos em aguardo|D-58]]
- [[D-022 - Kanban liberacao parcial destino livre PCP com visao completa|D-22]] · Kanban: liberação parcial, destino livre, PCP com visão completa → [[D-054 - O fluxo do estoque so peca pronta perfeita e sem pedido|D-54]], [[D-125 - O card avulso quem cria como termina vinculo etiquetas quem|D-125]]
- [[D-023 - Replanejamento da jornada a partir da 5 posicao|D-23]] · Replanejamento da jornada a partir da 5ª posição → [[D-030 - Publicacao adiada nenhum deploy no bloco noturno|D-30]]
- [[D-024 - Execucao varios cards por pessoa com limite configuravel|D-24]] · Execução: vários cards por pessoa com limite configurável, iniciar… → [[D-048 - Execucao um por vez com pausa por lider tempo de PCP e|D-48]], [[D-059 - Quadros de producao so por arrasto o unico botao e Concluir|D-59]]
- [[D-025 - Qualidade nas transicoes detalhes de execucao|D-25]] · Qualidade nas transições: detalhes de execução → [[D-126 - A marcacao do estado da peca perfeito atencao danificado vira|D-126]]
- [[D-032 - Dashboards foco pesado em tempo so lider e admin|D-32]] · Dashboards: foco pesado em tempo; só líder e admin → [[D-051 - Meu Painel 2 0 tres filas subtarefas tarefa privada e|D-51]]
- [[D-033 - ROTAS dentro da plataforma ClickUp nao recebe mais nada|D-33]] · ROTAS dentro da plataforma; ClickUp não recebe mais nada → [[D-113 - Entregue e um fato so dos dois lados e entregue no Tiny fecha|D-113]]
- [[D-037 - Tela inicial Meu Painel com cockpit de metas configuraveis|D-37]] · Tela inicial = Meu Painel, com cockpit de metas configuráveis → [[D-051 - Meu Painel 2 0 tres filas subtarefas tarefa privada e|D-51]]
- [[D-038 - Logistica Estoque com ID digitavel sala de Pedidos em aguardo|D-38]] · Logística: Estoque com ID digitável, sala de Pedidos em aguardo,… → [[D-058 - O lugar da peca pronta com pedido Pedidos em aguardo|D-58]], [[D-156 - A rota aceita QUALQUER pedido vivo o Lancar para ROTAS deixa|D-156]]
- [[D-039 - ROTAS programacao de caminhao com mapa e sugestao caminhoes|D-39]] · ROTAS: programação de caminhão com mapa e sugestão; caminhões… → [[D-108 - A rota da Programacao e calculada PELAS RUAS parte da fabrica|D-108]], [[D-156 - A rota aceita QUALQUER pedido vivo o Lancar para ROTAS deixa|D-156]]
- [[D-045 - Logistica e ROTAS unidade pronta lancamento ID de producao|D-45]] · Logística e ROTAS: unidade pronta, lançamento, ID de produção,… → [[D-058 - O lugar da peca pronta com pedido Pedidos em aguardo|D-58]], [[D-113 - Entregue e um fato so dos dois lados e entregue no Tiny fecha|D-113]], [[D-156 - A rota aceita QUALQUER pedido vivo o Lancar para ROTAS deixa|D-156]]
- [[D-048 - Execucao um por vez com pausa por lider tempo de PCP e|D-48]] · Execução um por vez com pausa por líder; tempo de PCP e de aguardo são… → [[D-059 - Quadros de producao so por arrasto o unico botao e Concluir|D-59]]
- [[D-054 - O fluxo do estoque so peca pronta perfeita e sem pedido|D-54]] · O fluxo do estoque: só peça pronta, perfeita e sem pedido; abaixo do… → [[D-070 - O estoque dos acabados e a CONTAGEM da logistica entrada|D-70]], [[D-126 - A marcacao do estado da peca perfeito atencao danificado vira|D-126]], [[D-186 - Lancar qualquer movel para producao a qualquer momento|D-186]]
- [[D-055 - O numero do estoque o do Tiny menos o que a loja ja vendeu|D-55]] · O número do estoque: o do Tiny menos o que a loja já vendeu e ainda… → [[D-070 - O estoque dos acabados e a CONTAGEM da logistica entrada|D-70]]
- [[D-057 - Estoque em duas telas sugestao de minimo pelo top 20|D-57]] · Estoque em duas telas + sugestão de mínimo pelo top 20 → [[D-072 - Minimo e capacidade do galpao na plataforma a sugestao|D-72]]
- [[D-058 - O lugar da peca pronta com pedido Pedidos em aguardo|D-58]] · O lugar da peça pronta: com pedido → Pedidos em aguardo; o ESTOQUE… → [[D-126 - A marcacao do estado da peca perfeito atencao danificado vira|D-126]], [[D-156 - A rota aceita QUALQUER pedido vivo o Lancar para ROTAS deixa|D-156]]
- [[D-059 - Quadros de producao so por arrasto o unico botao e Concluir|D-59]] · Quadros de produção só por arrasto; o único botão é "Concluir… → [[D-125 - O card avulso quem cria como termina vinculo etiquetas quem|D-125]], [[D-127 - A LIMPEZA E EMBALAGEM conclui pela etapa EXPEDICAO o botao|D-127]], [[D-173 - O botao MOVER do card a lideranca manda qualquer card|D-173]]
- [[D-061 - Cancelamento em tres estagios a aba Cancelados guarda|D-61]] · Cancelamento em três estágios; a aba Cancelados guarda para sempre;… → [[D-088 - O PCP em tres abas Reabastecimento Pedidos aguardando|D-88]], [[D-290 - Mover a peca para CANCELADO ou NAO ENCONTRADO cancela|D-290]]
- [[D-065 - Chat interno canais particulares e Avisos gerais quem cria|D-65]] · Chat interno: canais, particulares e Avisos gerais — quem cria, quem… → [[D-131 - Mensagens podem ser editadas e apagadas no card e no chat|D-131]]
- [[D-067 - Chat por websocket leitura so por pagina 10 mensagens 5|D-67]] · Chat por websocket; leitura só por página — 10 mensagens, 5 conversas → [[D-131 - Mensagens podem ser editadas e apagadas no card e no chat|D-131]], [[D-411 - Paginas do chat 30 mensagens e 15 conversas|D-411]]
- [[D-071 - Top 20 a tela do estoque abre pelos 20 mais vendidos|D-71]] · Top 20+: a tela do estoque abre pelos 20 mais vendidos; só aparece o… → [[D-083 - O Top X manda no estoque e o tamanho da pagina e so ele tem|D-83]]
- [[D-072 - Minimo e capacidade do galpao na plataforma a sugestao|D-72]] · Mínimo e capacidade do galpão na plataforma; a sugestão de mínimo CABE… → [[D-083 - O Top X manda no estoque e o tamanho da pagina e so ele tem|D-83]], [[D-084 - Sugestao por dias uteis de VENDA loja seg sab e minimo|D-84]]
- [[D-075 - O quadrinho do PCP na Visao do dia conta o que o quadro|D-75]] · O quadrinho do PCP na Visão do dia conta o que o quadro do PCP mostra… → [[D-132 - O PCP segue o Tiny pedido Faturado Pronto para envio|D-132]]
- [[D-086 - Reservados o cartao mostra TUDO que esta em producao|D-86]] · Reservados: o cartão mostra TUDO que está em produção; a NECESSIDADE… → [[D-118 - Reservados em venda ate a ENTREGA|D-118]]
- [[D-087 - Liga desliga da reposicao automatica no Painel admin agendar|D-87]] · Liga/desliga da reposição automática no Painel admin =… → [[D-186 - Lancar qualquer movel para producao a qualquer momento|D-186]]
- [[D-089 - A lapidacao ao vivo do Estoque|D-89]] · A lapidação ao vivo do Estoque → [[D-186 - Lancar qualquer movel para producao a qualquer momento|D-186]]
- [[D-101 - Utilitarios etiquetas varias por card so a automacao poe|D-101]] · Utilitários: etiquetas (várias por card, só a automação põe e tira) e… → [[D-125 - O card avulso quem cria como termina vinculo etiquetas quem|D-125]], [[D-150 - O prazo e a PRIORIDADE do card de producao|D-150]]
- [[D-109 - A ordem das paradas a sugestao e a do mais perto mas qualquer|D-109]] · A ordem das paradas: a sugestão é a do mais perto, mas qualquer um da… → [[D-111 - A Programacao em duas abas Programar e Ja programadas itens|D-111]]
- [[D-110 - O mapa da Programacao mostra tambem a rota JA PROGRAMADA|D-110]] · O mapa da Programação mostra também a rota JÁ PROGRAMADA de cada… → [[D-111 - A Programacao em duas abas Programar e Ja programadas itens|D-111]]
- [[D-111 - A Programacao em duas abas Programar e Ja programadas itens|D-111]] · A Programação em duas abas — "Programar" e "Já programadas"; itens… → [[D-128 - Varias rotas por dia no mesmo caminhao cada rota com o seu|D-128]], [[D-159 - O mapa da rota So a ida e So a volta o Programar sem espaco|D-159]]
- [[D-114 - Cancelado ou devolvido com o movel pronto vai SOZINHO para|D-114]] · Cancelado ou devolvido com o móvel pronto vai SOZINHO para o estoque —… → [[D-124 - O marcador Devolvido do Tiny NAO e cancelamento a fabrica|D-124]], [[D-129 - Devolucao o entregador nao marca mais Pedido devolvido|D-129]]
- [[D-115 - O entregador usuario so de ROTAS a tela das entregas do dia|D-115]] · O entregador: usuário só de ROTAS, a tela das entregas do dia, a… → [[D-128 - Varias rotas por dia no mesmo caminhao cada rota com o seu|D-128]], [[D-129 - Devolucao o entregador nao marca mais Pedido devolvido|D-129]], [[D-542 - Modos de tela tablet TV e entregador viram permissao e cargo|D-542]]
- [[D-124 - O marcador Devolvido do Tiny NAO e cancelamento a fabrica|D-124]] · O marcador "Devolvido" do Tiny NÃO é cancelamento — a fábrica ainda… → [[D-129 - Devolucao o entregador nao marca mais Pedido devolvido|D-129]]
- [[D-125 - O card avulso quem cria como termina vinculo etiquetas quem|D-125]] · O card avulso: quem cria, como termina, vínculo, etiquetas, quem vê,… → [[D-150 - O prazo e a PRIORIDADE do card de producao|D-150]], [[D-152 - Os RESPONSAVEIS do card por setor|D-152]]
- [[D-134 - A area PEDIDOS Todos os pedidos sai do PCP e Cancelados sai|D-134]] · A área PEDIDOS: "Todos os pedidos" sai do PCP e "Cancelados" sai da… → [[D-299 - A aba Cancelados e removidos volta para dentro do PCP|D-299]]
- [[D-137 - SESSAO-32 as respostas do dono tempo logado medicao nos|D-137]] · SESSAO-32: as respostas do dono — tempo logado, medição nos aparelhos… → [[D-189 - O TABLET NAO CAI cada aparelho com a sua sessao quem sai|D-189]]
- [[D-140 - SESSAO-32 pedido excluido no Tiny nao existe em nenhum modulo|D-140]] · SESSAO-32: pedido excluído no Tiny não existe em nenhum módulo — uma… → [[D-311 - O pedido excluido no Tiny sai do PCP de vez e segue o caminho|D-311]]
- [[D-189 - O TABLET NAO CAI cada aparelho com a sua sessao quem sai|D-189]] · O TABLET NÃO CAI: cada aparelho com a sua sessão; quem sai do setor… → [[D-197 - Sem card so 5 minutos contam como trabalho a tela segue|D-197]]
- [[D-195 - A ENTREGA PARCIAL o entregador ou a logistica marca o que foi|D-195]] · A ENTREGA PARCIAL: o entregador (ou a logística) marca o que foi… → [[D-325 - Na entrega parcial o que ainda esta na fabrica CONTINUA|D-325]]
- [[D-411 - Paginas do chat 30 mensagens e 15 conversas|D-411]] · Páginas do chat: 30 mensagens e 15 conversas → [[D-497 - Paginas do chat 10 mensagens e 7 conversas no banco|D-497]]
- [[D-415 - Presenca so online agora|D-415]] · Presença só 'online agora' → [[D-498 - Online segue o temporizador de ausente da plataforma|D-498]]
- [[D-425 - Ir ate a mensagem traz ate 300 mensagens de uma vez|D-425]] · 'Ir até a mensagem' traz até 300 mensagens de uma vez; → [[D-497 - Paginas do chat 10 mensagens e 7 conversas no banco|D-497]]
- [[D-436 - Apagar mensagem de arquivoaudio|D-436]] · Apagar mensagem de arquivo/áudio → [[D-491 - Apagar mensagem apaga de verdade|D-491]]
- [[D-440 - Figurinha guardada uma vez pelo conteudo|D-440]] · Figurinha guardada uma vez pelo conteúdo → [[D-495 - Figurinhas so dentro da plataforma|D-495]]
- [[D-443 - Remover das minhas|D-443]] · Remover das minhas → [[D-496 - Limpeza das figurinhas sem dono aos sabados|D-496]]
- [[D-451 - O tablet do setor toca|D-451]] · O tablet do setor toca → [[D-499 - O tablet so toca em chamada de grupo|D-499]]
- [[D-453 - Atender uma chamada nova encerra a atual|D-453]] · Atender uma chamada nova encerra a atual → [[D-500 - Chamada em espera|D-500]]
- [[D-457 - E-mail de fora da empresa|D-457]] · E-mail de fora da empresa → [[D-502 - Gravar para e-mail de fora pede codigo de confirmacao|D-502]]
- [[D-463 - Quem cria grupo lideres e admins o admin libera para todos|D-463]] · Quem cria grupo: líderes e admins; o admin libera para todos → [[D-493 - Funcionarios tambem criam grupos|D-493]]
- [[D-467 - Apagar o grupo = arquivar|D-467]] · 'Apagar o grupo' = arquivar → [[D-494 - Arquivar e so pessoal e a conversa fica arquivada|D-494]]
- [[D-486 - Comecar chamada em grupo segue a regra de escrever|D-486]] · Começar chamada em grupo segue a regra de escrever → [[D-501 - Chamadas no grupo todos so administradores ou desligadas|D-501]]
- [[D-489 - Online agora e digitando mais economicos|D-489]] · “Online agora” e “digitando…” mais econômicos (5 min e 5 s) → [[D-498 - Online segue o temporizador de ausente da plataforma|D-498]]
- [[D-545 - As colunas antigas ficam ate uma sessao de limpeza|D-545]] · As colunas antigas ficam até uma sessão de limpeza → [[D-619 - A limpeza das colunas antigas o que sai e o que fica|D-619]]
- [[D-611 - Peca pronta na Expedicao continua so dos administradores|D-611]] · Peça pronta na Expedição continua só dos administradores → [[D-618 - Peca pronta na Expedicao tem publico proprio e o Joao Lucas recebe|D-618]]

### Números sem decisão

D-44 · D-64 · D-69 · D-149 · D-160 · D-177…D-185 · D-222…D-224 · D-234…D-259 · D-537…D-539 · D-651…D-659 · D-674…D-679 · D-695…D-699 · D-743…D-749 · D-758…D-769 · D-774…D-789 — reservados por sessões em paralelo e nunca usados; não existe texto para eles. D-44: reservada pela frente do histórico do Tiny e nunca escrita (as respostas do dono viraram a D-45). D-64: ficou sem uso.
<!-- gerado:fim -->

## Ver também

[[PLT - Visao Geral]] · [[PLT - Requisitos]] · [[PLT - Perguntas em Aberto]] · [[000 - ORDEM DAS SESSOES]] · [[PROMPT - Bloco 1 (Sessoes 01 a 05)]]
