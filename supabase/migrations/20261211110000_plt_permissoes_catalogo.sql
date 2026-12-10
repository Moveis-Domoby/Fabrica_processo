-- ============================================================================
-- SESSAO-74 · 2 de 5 · O CATÁLOGO NO BANCO
-- GERADO por scripts/permissoes/gerar.mjs a partir de src/permissoes/catalogo.ts.
-- NÃO EDITE À MÃO: mude o .ts e gere de novo (um teste reprova se divergirem).
-- ============================================================================
create or replace function plt_privado.fn_catalogo()
returns table (codigo text, grupo text, area text, tela text, acao text, nivel text,
               so_super boolean, explicita boolean, modo text, reservada boolean)
language sql immutable set search_path = '' as $catalogo$
  values
    ('producao.quadro.ver', 'producao', 'producao', 'Quadro do setor', 'Pode ver o quadro dos setores dela', 'operador', false, false, null::text, false),
    ('producao.quadro.ver_todos', 'producao', 'producao', 'Quadro do setor', 'Pode ver o quadro de qualquer setor', 'administrativo', false, false, null::text, false),
    ('producao.quadro.espiar_pin', 'producao', 'producao', 'Quadro do setor', 'Pode abrir outro setor com o PIN dele', 'operador', false, false, null::text, false),
    ('producao.setor.qualquer', 'producao', 'producao', 'Quadro do setor', 'Pode agir em qualquer setor', 'admin', false, false, null::text, false),
    ('producao.card.executar', 'producao', 'producao', 'Trabalho no card', 'Pode iniciar, pausar e finalizar trabalho', 'operador', false, false, null::text, false),
    ('producao.card.mover', 'producao', 'producao', 'Trabalho no card', 'Pode mover card', 'operador', false, false, null::text, false),
    ('producao.card.mover_para_fila', 'producao', 'producao', 'Trabalho no card', 'Pode mover para a fila de outro setor', 'gestor', false, false, null::text, false),
    ('producao.card.montar_juntos', 'producao', 'producao', 'Trabalho no card', 'Pode montar juntos', 'operador', false, false, null::text, false),
    ('producao.qualidade.parecer', 'producao', 'producao', 'Trabalho no card', 'Pode marcar a qualidade e dar o parecer', 'operador', false, false, null::text, false),
    ('producao.card.pausar_outros', 'producao', 'producao', 'Trabalho no card', 'Pode pausar e retomar o trabalho dos outros', 'gestor', false, false, null::text, false),
    ('producao.card.estornar', 'producao', 'producao', 'Trabalho no card', 'Pode estornar', 'gestor', false, false, null::text, false),
    ('producao.auxiliar', 'producao', 'producao', 'Trabalho no card', 'Pode auxiliar em outro setor', 'operador', false, false, null::text, false),
    ('producao.pin.qualquer_setor', 'producao', 'producao', 'Produção pelo PIN', 'Pode agir em qualquer setor da produção pelo PIN', 'operador', false, false, null::text, false),
    ('producao.pin.mover_logistica', 'producao', 'producao', 'Produção pelo PIN', 'Pode mover e concluir nos setores dela, mesmo sendo da logística', 'administrativo', false, true, null::text, false),
    ('producao.card.editar', 'producao', 'producao', 'Dentro do card', 'Pode editar o card', 'operador', false, false, null::text, false),
    ('producao.card.editar_todos', 'producao', 'producao', 'Dentro do card', 'Alcança os cards de todos os setores', 'administrativo', false, false, null::text, false),
    ('producao.card.priorizar', 'producao', 'producao', 'Dentro do card', 'Pode priorizar', 'gestor', false, false, null::text, false),
    ('producao.card.etiquetar', 'producao', 'producao', 'Dentro do card', 'Pode pôr e tirar etiquetas', 'operador', false, false, null::text, false),
    ('producao.card.responsavel', 'producao', 'producao', 'Dentro do card', 'Pode definir o responsável do setor', 'operador', false, false, null::text, false),
    ('producao.card.delegar', 'producao', 'producao', 'Dentro do card', 'Pode entregar o card a uma pessoa', 'gestor', false, false, null::text, false),
    ('producao.card.capa', 'producao', 'producao', 'Dentro do card', 'Pode escolher a capa', 'operador', false, false, null::text, false),
    ('producao.card.arquivar', 'producao', 'producao', 'Dentro do card', 'Pode arquivar', 'admin', false, false, null::text, false),
    ('producao.card.desarquivar', 'producao', 'producao', 'Dentro do card', 'Pode desarquivar', 'admin', false, false, null::text, false),
    ('producao.card.voltar_pcp', 'producao', 'producao', 'Dentro do card', 'Pode mover a peça para o PCP', 'admin', false, false, null::text, false),
    ('producao.card.trocar_pecas', 'producao', 'producao', 'Dentro do card', 'Pode trocar peças entre pedidos', 'administrativo', false, false, null::text, false),
    ('producao.card.recuperar', 'producao', 'producao', 'Dentro do card', 'Pode recuperar peça cancelada', 'admin', false, false, null::text, false),
    ('producao.card.comentar', 'producao', 'producao', 'Conversa e anexos do card', 'Pode comentar', 'operador', false, false, null::text, false),
    ('producao.card.mensagem_propria', 'producao', 'producao', 'Conversa e anexos do card', 'Pode editar e apagar a própria mensagem', 'operador', false, false, null::text, false),
    ('producao.card.mensagem_outros', 'producao', 'producao', 'Conversa e anexos do card', 'Pode apagar mensagem dos outros', 'admin', false, false, null::text, true),
    ('producao.card.mensagem_historico', 'producao', 'producao', 'Conversa e anexos do card', 'Pode ver mensagem apagada e versões antigas', 'admin', false, false, null::text, false),
    ('producao.anexo.enviar', 'producao', 'producao', 'Conversa e anexos do card', 'Pode anexar', 'operador', false, false, null::text, false),
    ('producao.anexo.tirar', 'producao', 'producao', 'Conversa e anexos do card', 'Pode tirar anexo', 'operador', false, false, null::text, false),
    ('producao.anexo.ver_tirado', 'producao', 'producao', 'Conversa e anexos do card', 'Pode ver anexo tirado', 'admin', false, false, null::text, false),
    ('producao.avulso.criar', 'producao', 'producao', 'Cards avulsos', 'Pode criar card avulso', 'gestor', false, false, null::text, false),
    ('producao.avulso.editar', 'producao', 'producao', 'Cards avulsos', 'Pode editar avulso (todos)', 'admin', false, false, null::text, false),
    ('producao.avulso.editar_meus', 'producao', 'producao', 'Cards avulsos', 'Pode editar avulso (meus)', 'operador', false, false, null::text, false),
    ('producao.avulso.concluir', 'producao', 'producao', 'Cards avulsos', 'Pode concluir avulso', 'operador', false, false, null::text, false),
    ('producao.avulso.lancar', 'producao', 'producao', 'Cards avulsos', 'Pode lançar avulso na produção', 'operador', false, false, null::text, false),
    ('producao.avulso.lancar_todos', 'producao', 'producao', 'Cards avulsos', 'Pode lançar qualquer avulso na produção', 'administrativo', false, false, null::text, false),
    ('pcp.quadro.ver', 'pcp', 'pcp_pedidos', 'PCP', 'Pode ver o PCP', 'administrativo', false, false, null::text, false),
    ('pcp.pedido.liberar', 'pcp', 'pcp_pedidos', 'PCP', 'Pode liberar pedido', 'administrativo', false, false, null::text, false),
    ('pcp.pedido.liberar_parcial', 'pcp', 'pcp_pedidos', 'PCP', 'Pode fazer liberação parcial', 'administrativo', false, false, null::text, false),
    ('pcp.pedido.standby', 'pcp', 'pcp_pedidos', 'PCP', 'Pode pôr em standby', 'administrativo', false, false, null::text, false),
    ('pcp.pedido.ocultar', 'pcp', 'pcp_pedidos', 'PCP', 'Pode ocultar do PCP', 'administrativo', false, false, null::text, false),
    ('pcp.pedido.remover', 'pcp', 'pcp_pedidos', 'PCP', 'Pode remover do PCP', 'administrativo', false, false, null::text, false),
    ('pcp.pedido.cancelar', 'pcp', 'pcp_pedidos', 'PCP', 'Pode cancelar a fabricação', 'administrativo', false, false, null::text, false),
    ('pcp.pedido.devolver', 'pcp', 'pcp_pedidos', 'PCP', 'Pode devolver ao PCP o que foi tirado', 'administrativo', false, false, null::text, false),
    ('pcp.pedido.ajustar', 'pcp', 'pcp_pedidos', 'PCP', 'Pode ajustar pedidos em massa', 'super_admin', true, false, null::text, false),
    ('pcp.pedido.incluir', 'pcp', 'pcp_pedidos', 'PCP', 'Pode fazer lançamento manual', 'administrativo', false, false, null::text, false),
    ('pcp.avisos.resolver', 'pcp', 'pcp_pedidos', 'PCP', 'Pode resolver os avisos do PCP', 'administrativo', false, false, null::text, false),
    ('pcp.ajuste.abrir', 'pcp', 'pcp_pedidos', 'PCP', 'Pode abrir ajuste de peça', 'administrativo', false, false, null::text, false),
    ('pcp.producao.definir_id', 'pcp', 'pcp_pedidos', 'PCP', 'Pode definir o número de produção', 'administrativo', false, false, null::text, false),
    ('pedidos.todos.ver', 'pcp', 'pcp_pedidos', 'Pedidos', 'Pode ver todos os pedidos', 'administrativo', false, false, null::text, false),
    ('pedidos.cancelados.ver', 'pcp', 'pcp_pedidos', 'Pedidos', 'Pode ver cancelados', 'administrativo', false, false, null::text, false),
    ('pedidos.entrega.mudar_data', 'pcp', 'pcp_pedidos', 'Pedidos', 'Pode mudar a data da entrega', 'administrativo', false, false, null::text, false),
    ('pedidos.endereco.editar', 'pcp', 'pcp_pedidos', 'Pedidos', 'Pode editar o endereço', 'administrativo', false, false, null::text, false),
    ('pedidos.endereco.editar_entregue', 'pcp', 'pcp_pedidos', 'Pedidos', 'Pode editar o endereço do que já foi entregue', 'admin', false, false, null::text, false),
    ('pedidos.pedido.voltar_pcp', 'pcp', 'pcp_pedidos', 'Pedidos', 'Pode voltar o pedido ao PCP', 'administrativo', false, false, null::text, false),
    ('pedidos.pedido.devolver', 'pcp', 'pcp_pedidos', 'Pedidos', 'Pode devolver o pedido', 'administrativo', false, false, null::text, false),
    ('pedidos.tiny.ver', 'pcp', 'pcp_pedidos', 'Pedidos', 'Pode ver os dados do Tiny no pedido', 'administrativo', false, false, null::text, false),
    ('pedidos.campos.preencher', 'pcp', 'pcp_pedidos', 'Pedidos', 'Pode preencher os campos do pedido', 'administrativo', false, false, null::text, false),
    ('logistica.expedicao.ver', 'logistica', 'logistica', 'Expedição', 'Pode ver a expedição', 'administrativo', false, false, null::text, false),
    ('logistica.peca.alocar', 'logistica', 'logistica', 'Expedição', 'Pode dar uma peça a um pedido', 'administrativo', false, false, null::text, false),
    ('logistica.peca.liberar', 'logistica', 'logistica', 'Expedição', 'Pode liberar peça', 'administrativo', false, false, null::text, false),
    ('logistica.destino.decidir', 'logistica', 'logistica', 'Expedição', 'Pode decidir o destino das peças', 'administrativo', false, false, null::text, false),
    ('logistica.estoque.ver', 'logistica', 'logistica', 'Estoque', 'Pode ver o estoque', 'administrativo', false, false, null::text, false),
    ('logistica.estoque.movimentar', 'logistica', 'logistica', 'Estoque', 'Pode movimentar o estoque', 'administrativo', false, false, null::text, false),
    ('logistica.estoque.repor', 'logistica', 'logistica', 'Estoque', 'Pode lançar reposição', 'administrativo', false, false, null::text, false),
    ('logistica.estoque.minimos', 'logistica', 'logistica', 'Estoque', 'Pode definir os mínimos', 'administrativo', false, false, null::text, false),
    ('logistica.estoque.cobertura', 'logistica', 'logistica', 'Estoque', 'Pode definir a cobertura', 'administrativo', false, false, null::text, false),
    ('logistica.estoque.imagem', 'logistica', 'logistica', 'Estoque', 'Pode trocar a foto do produto', 'administrativo', false, false, null::text, false),
    ('logistica.danificados.ver', 'logistica', 'logistica', 'Danificados e devoluções', 'Pode ver os danificados', 'administrativo', false, false, null::text, false),
    ('logistica.danificados.resolver', 'logistica', 'logistica', 'Danificados e devoluções', 'Pode resolver os danificados', 'administrativo', false, false, null::text, false),
    ('logistica.devolucao.ver', 'logistica', 'logistica', 'Danificados e devoluções', 'Pode ver a decisão pós devolução', 'administrativo', false, false, null::text, false),
    ('logistica.devolucao.decidir', 'logistica', 'logistica', 'Danificados e devoluções', 'Pode decidir a devolução', 'administrativo', false, false, null::text, false),
    ('rotas.programacao.ver', 'rotas', 'rotas', 'Programação', 'Pode ver a programação', 'administrativo', false, false, null::text, false),
    ('rotas.programacao.programar', 'rotas', 'rotas', 'Programação', 'Pode programar um pedido', 'administrativo', false, false, null::text, false),
    ('rotas.programacao.desprogramar', 'rotas', 'rotas', 'Programação', 'Pode desprogramar', 'administrativo', false, false, null::text, false),
    ('rotas.rota.montar', 'rotas', 'rotas', 'Programação', 'Pode montar e ordenar a rota', 'administrativo', false, false, null::text, false),
    ('rotas.rota.equipe', 'rotas', 'rotas', 'Programação', 'Pode escolher a equipe do caminhão', 'administrativo', false, false, null::text, false),
    ('rotas.rota.lancar', 'rotas', 'rotas', 'Programação', 'Pode lançar rotas', 'administrativo', false, false, null::text, false),
    ('rotas.parada.salvar', 'rotas', 'rotas', 'Programação', 'Pode criar e editar parada avulsa', 'administrativo', false, false, null::text, false),
    ('rotas.parada.concluir', 'rotas', 'rotas', 'Programação', 'Pode concluir parada avulsa', 'operador', false, false, null::text, false),
    ('rotas.parada.remover', 'rotas', 'rotas', 'Programação', 'Pode tirar parada avulsa', 'administrativo', false, false, null::text, false),
    ('rotas.mapa.marcar', 'rotas', 'rotas', 'Programação', 'Pode marcar o ponto no mapa', 'administrativo', false, false, null::text, false),
    ('rotas.entregas.ver', 'rotas', 'rotas', 'Entregas', 'Pode ver as entregas', 'administrativo', false, false, null::text, false),
    ('rotas.entregas_do_dia.ver', 'rotas', 'rotas', 'Entregas', 'Pode ver as entregas do dia (todas)', 'operador', false, false, null::text, false),
    ('rotas.entregas_do_dia.ver_minhas', 'rotas', 'rotas', 'Entregas', 'Pode ver as entregas do dia (das minhas rotas)', 'operador', false, false, null::text, false),
    ('rotas.entrega.confirmar', 'rotas', 'rotas', 'Entregas', 'Pode confirmar entrega (todas)', 'operador', false, false, null::text, false),
    ('rotas.entrega.confirmar_minhas', 'rotas', 'rotas', 'Entregas', 'Pode confirmar entrega (das minhas rotas)', 'operador', false, false, null::text, false),
    ('rotas.entrega.parcial', 'rotas', 'rotas', 'Entregas', 'Pode fazer entrega parcial', 'operador', false, false, null::text, false),
    ('rotas.entrega.parcial_ver', 'rotas', 'rotas', 'Entregas', 'Pode ver as entregas parciais', 'administrativo', false, false, null::text, false),
    ('rotas.entrega.parcial_revogar', 'rotas', 'rotas', 'Entregas', 'Pode revogar entrega parcial', 'administrativo', false, false, null::text, false),
    ('rotas.entrega.nao_realizada', 'rotas', 'rotas', 'Entregas', 'Pode marcar entrega não realizada', 'operador', false, false, null::text, false),
    ('rotas.entrega.desfazer', 'rotas', 'rotas', 'Entregas', 'Pode desfazer entrega', 'operador', false, false, null::text, false),
    ('rotas.entrega.desfazer_antiga', 'rotas', 'rotas', 'Entregas', 'Pode desfazer entrega fora do prazo', 'admin', false, false, null::text, false),
    ('rotas.entrega.corrigir_dia', 'rotas', 'rotas', 'Entregas', 'Pode corrigir o dia da entrega', 'admin', false, false, null::text, false),
    ('comercial.recompra.ver', 'comercial', 'comercial', 'Comercial', 'Pode ver o painel de recompra', 'administrativo', false, false, null::text, false),
    ('comercial.dashboard.ver', 'comercial', 'comercial', 'Comercial', 'Pode ver o dashboard comercial', 'administrativo', false, false, null::text, false),
    ('comercial.listas.ver', 'comercial', 'comercial', 'Comercial', 'Pode ver as listas de disparo', 'administrativo', false, false, null::text, false),
    ('comercial.listas.criar', 'comercial', 'comercial', 'Comercial', 'Pode criar listas de disparo', 'administrativo', false, false, null::text, false),
    ('comercial.listas.disparar', 'comercial', 'comercial', 'Comercial', 'Pode disparar', 'administrativo', false, false, null::text, false),
    ('dashboards.meu_desempenho.ver', 'dashboards', 'producao', 'Dashboards', 'Pode ver o próprio desempenho', 'operador', false, false, null::text, false),
    ('dashboards.tempos_pessoas.ver', 'dashboards', 'producao', 'Dashboards', 'Pode ver os próprios tempos', 'operador', false, false, null::text, false),
    ('dashboards.tempos_pessoas.ver_todos', 'dashboards', 'producao', 'Dashboards', 'Pode ver os tempos de todos', 'gestor', false, false, null::text, false),
    ('dashboards.tempos_producao.ver', 'dashboards', 'producao', 'Dashboards', 'Pode ver os tempos de produção', 'operador', false, false, null::text, false),
    ('dashboards.tempos_producao.ver_setor', 'dashboards', 'producao', 'Dashboards', 'Pode ver os tempos de produção do setor', 'gestor', false, false, null::text, false),
    ('dashboards.tempos_painel.configurar', 'dashboards', 'producao', 'Dashboards', 'Pode configurar o painel de tempos', 'admin', false, false, null::text, false),
    ('dashboards.visao_do_dia.ver', 'dashboards', 'producao', 'Dashboards', 'Pode ver a visão do dia', 'gestor', false, false, null::text, false),
    ('dashboards.pessoas.ver', 'dashboards', 'producao', 'Dashboards', 'Pode ver o painel de pessoas', 'gestor', false, false, null::text, false),
    ('dashboards.qualidade.ver', 'dashboards', 'producao', 'Dashboards', 'Pode ver o painel de qualidade', 'gestor', false, false, null::text, false),
    ('dashboards.motivos.ver', 'dashboards', 'producao', 'Dashboards', 'Pode ver o painel de motivos', 'gestor', false, false, null::text, false),
    ('dashboards.metas.gerir', 'dashboards', 'producao', 'Dashboards', 'Pode criar metas para a equipe', 'gestor', false, false, null::text, false),
    ('dashboards.metas.ver_todas', 'dashboards', 'producao', 'Dashboards', 'Pode ver e editar as metas de todos', 'admin', false, false, null::text, false),
    ('chat.conversar', 'chat', 'administrativo', 'Chat', 'Pode conversar', 'operador', false, false, null::text, false),
    ('chat.grupo.criar', 'chat', 'administrativo', 'Chat', 'Pode criar grupo', 'operador', false, false, null::text, false),
    ('chat.grupo.criar_sempre', 'chat', 'administrativo', 'Chat', 'Pode criar grupo mesmo com a criação fechada', 'gestor', false, false, null::text, false),
    ('chat.canal_avisos.criar', 'chat', 'administrativo', 'Chat', 'Pode criar canal de avisos', 'admin', false, false, null::text, false),
    ('chat.mencionar_todos', 'chat', 'administrativo', 'Chat', 'Pode mencionar todos', 'operador', false, false, null::text, false),
    ('chat.ligar', 'chat', 'administrativo', 'Chat', 'Pode ligar', 'operador', false, false, null::text, false),
    ('chat.gravar', 'chat', 'administrativo', 'Chat', 'Pode gravar a chamada', 'operador', false, false, null::text, false),
    ('chat.mensagem.fixar', 'chat', 'administrativo', 'Chat', 'Pode fixar mensagem', 'operador', false, false, null::text, false),
    ('chat.mensagem.apagar_outros', 'chat', 'administrativo', 'Chat', 'Pode apagar mensagem dos outros', 'admin', false, false, null::text, true),
    ('chat.mensagem.historico', 'chat', 'administrativo', 'Chat', 'Pode ver mensagem apagada e versões antigas', 'admin', false, false, null::text, false),
    ('chat.grupos.administrar', 'chat', 'administrativo', 'Chat', 'Pode administrar os grupos de que participa', 'admin', false, false, null::text, false),
    ('chat.figurinhas.empresa', 'chat', 'administrativo', 'Chat', 'Pode cuidar das figurinhas da empresa', 'admin', false, false, null::text, false),
    ('chat.grupos_excluidos.ver', 'chat', 'administrativo', 'Chat', 'Pode ver os grupos excluídos', 'super_admin', true, false, null::text, false),
    ('inicio.afazeres.time', 'inicio', 'administrativo', 'Afazeres do time', 'Pode cuidar dos afazeres do time', 'gestor', false, false, null::text, false),
    ('inicio.afazeres.todos', 'inicio', 'administrativo', 'Afazeres do time', 'Pode cuidar dos afazeres de todos', 'admin', false, false, null::text, false),
    ('inicio.sugestoes.enviar', 'inicio', 'administrativo', 'Sugestões de melhoria', 'Pode enviar sugestão', 'operador', false, false, null::text, false),
    ('inicio.sugestoes.mover', 'inicio', 'administrativo', 'Sugestões de melhoria', 'Pode aprovar e mover as sugestões', 'super_admin', true, false, null::text, false),
    ('configuracoes.equipe.ver', 'configuracoes', 'administrativo', 'Equipe', 'Pode ver a equipe', 'gestor', false, false, null::text, false),
    ('configuracoes.equipe.cadastrar', 'configuracoes', 'administrativo', 'Equipe', 'Pode cadastrar pessoa', 'gestor', false, false, null::text, false),
    ('configuracoes.equipe.editar', 'configuracoes', 'administrativo', 'Equipe', 'Pode editar o cadastro', 'admin', false, false, null::text, false),
    ('configuracoes.equipe.vinculos', 'configuracoes', 'administrativo', 'Equipe', 'Pode pôr e tirar gente dos setores', 'gestor', false, false, null::text, false),
    ('configuracoes.equipe.arquivar', 'configuracoes', 'administrativo', 'Equipe', 'Pode arquivar e reativar', 'admin', false, false, null::text, false),
    ('configuracoes.equipe.excluir', 'configuracoes', 'administrativo', 'Equipe', 'Pode excluir', 'admin', false, false, null::text, false),
    ('configuracoes.equipe.resetar_senha', 'configuracoes', 'administrativo', 'Equipe', 'Pode liberar a troca de senha', 'admin', false, false, null::text, false),
    ('configuracoes.equipe.pin', 'configuracoes', 'administrativo', 'Equipe', 'Pode definir o PIN', 'gestor', false, false, null::text, false),
    ('configuracoes.equipe.nascimento', 'configuracoes', 'administrativo', 'Equipe', 'Pode ver e mudar a data de nascimento', 'admin', false, false, null::text, false),
    ('configuracoes.cargos.ver', 'configuracoes', 'administrativo', 'Cargos e permissões', 'Pode ver os cargos', 'admin', false, false, null::text, false),
    ('configuracoes.cargos.gerir', 'configuracoes', 'administrativo', 'Cargos e permissões', 'Pode criar e editar cargos', 'admin', false, false, null::text, false),
    ('configuracoes.permissoes.ajustar', 'configuracoes', 'administrativo', 'Cargos e permissões', 'Pode trocar o cargo e ajustar por pessoa', 'gestor', false, false, null::text, false),
    ('configuracoes.setores.ver', 'configuracoes', 'producao', 'Setores e etapas', 'Pode abrir Setores e etapas', 'gestor', false, false, null::text, false),
    ('configuracoes.setores.editar', 'configuracoes', 'producao', 'Setores e etapas', 'Pode criar e editar setores', 'admin', false, false, null::text, false),
    ('configuracoes.setores.etapas', 'configuracoes', 'producao', 'Setores e etapas', 'Pode editar as etapas', 'gestor', false, false, null::text, false),
    ('configuracoes.setores.limite', 'configuracoes', 'producao', 'Setores e etapas', 'Pode mudar o limite de trabalhos por pessoa', 'gestor', false, false, null::text, false),
    ('configuracoes.setores.qualidade', 'configuracoes', 'producao', 'Setores e etapas', 'Pode ligar o estado da peça', 'admin', false, false, null::text, false),
    ('configuracoes.setores.pin', 'configuracoes', 'producao', 'Setores e etapas', 'Pode definir o PIN do setor', 'admin', false, false, null::text, false),
    ('configuracoes.imagens.enviar', 'configuracoes', 'producao', 'Setores e etapas', 'Pode enviar imagens do cadastro', 'gestor', false, false, null::text, false),
    ('configuracoes.avisos.ver', 'configuracoes', 'administrativo', 'Avisos', 'Pode abrir a tela de avisos', 'gestor', false, false, null::text, false),
    ('configuracoes.avisos.dos_outros', 'configuracoes', 'administrativo', 'Avisos', 'Pode escolher os avisos dos outros', 'admin', false, false, null::text, false),
    ('configuracoes.tempo.regras', 'configuracoes', 'producao', 'Controle de tempo', 'Pode mudar as regras de tempo', 'admin', false, false, null::text, false),
    ('configuracoes.tempo.hora_extra', 'configuracoes', 'producao', 'Controle de tempo', 'Pode registrar hora extra', 'gestor', false, false, null::text, false),
    ('configuracoes.tempo.decidir', 'configuracoes', 'producao', 'Controle de tempo', 'Pode decidir os tempos duvidosos', 'gestor', false, false, null::text, false),
    ('configuracoes.estoque.gerir', 'configuracoes', 'logistica', 'Estoque, produtos e caminhões', 'Pode configurar o estoque', 'admin', false, false, null::text, false),
    ('configuracoes.produtos.gerir', 'configuracoes', 'logistica', 'Estoque, produtos e caminhões', 'Pode classificar os produtos', 'admin', false, false, null::text, false),
    ('configuracoes.caminhoes.gerir', 'configuracoes', 'logistica', 'Estoque, produtos e caminhões', 'Pode cuidar dos caminhões', 'admin', false, false, null::text, false),
    ('configuracoes.motivos.gerir', 'configuracoes', 'administrativo', 'Utilitários', 'Pode cuidar dos motivos', 'admin', false, false, null::text, false),
    ('configuracoes.etiquetas.criar', 'configuracoes', 'administrativo', 'Utilitários', 'Pode criar etiqueta', 'gestor', false, false, null::text, false),
    ('configuracoes.etiquetas.gerir', 'configuracoes', 'administrativo', 'Utilitários', 'Pode editar e apagar etiquetas', 'admin', false, false, null::text, false),
    ('configuracoes.campos.gerir', 'configuracoes', 'administrativo', 'Utilitários', 'Pode cuidar dos campos', 'admin', false, false, null::text, false),
    ('configuracoes.pcp.prazo_ocultos', 'configuracoes', 'administrativo', 'Utilitários', 'Pode mudar o prazo dos pedidos ocultos', 'admin', false, false, null::text, false),
    ('configuracoes.chat.gerir', 'configuracoes', 'administrativo', 'Chat, API e arquivos', 'Pode configurar o chat', 'admin', false, false, null::text, false),
    ('configuracoes.api.gerir', 'configuracoes', 'administrativo', 'Chat, API e arquivos', 'Pode cuidar da API', 'admin', false, false, null::text, false),
    ('configuracoes.interleads.ver', 'configuracoes', 'administrativo', 'Chat, API e arquivos', 'Pode ver a ligação com a Interleads', 'admin', false, false, null::text, false),
    ('configuracoes.espaco.ver', 'configuracoes', 'administrativo', 'Chat, API e arquivos', 'Pode ver o espaço dos arquivos', 'admin', false, false, null::text, false),
    ('avisos.pcp', 'avisos', 'administrativo', 'Receber avisos', 'Recebe os avisos do PCP', 'administrativo', false, false, null::text, false),
    ('avisos.logistica', 'avisos', 'administrativo', 'Receber avisos', 'Recebe os avisos da logística', 'administrativo', false, false, null::text, false),
    ('avisos.lideranca', 'avisos', 'administrativo', 'Receber avisos', 'Recebe os avisos da liderança', 'gestor', false, false, null::text, false),
    ('avisos.admin', 'avisos', 'administrativo', 'Receber avisos', 'Recebe os avisos de admin', 'admin', false, false, null::text, false),
    ('avisos.sistema', 'avisos', 'administrativo', 'Receber avisos', 'Recebe os erros das automações sem precisar ligar', 'super_admin', true, false, null::text, false),
    ('modos.tablet.so', 'modos', 'producao', 'Modo tablet', 'Conta de aparelho: vive só no modo tablet', 'operador', false, true, 'tablet', false),
    ('modos.tablet.abrir', 'modos', 'producao', 'Modo tablet', 'Pode abrir o modo tablet', 'operador', false, false, null::text, false),
    ('modos.tv.so', 'modos', 'producao', 'Modo TV', 'Conta da TV: vive só no modo TV', 'operador', false, true, 'tv', false),
    ('modos.tv.abrir', 'modos', 'producao', 'Modo TV', 'Pode abrir o modo TV', 'operador', false, false, null::text, false),
    ('modos.tv.botao', 'modos', 'producao', 'Modo TV', 'Tem o botão do modo TV', 'operador', false, true, null::text, false),
    ('modos.entregador.so', 'modos', 'rotas', 'Modo entregador', 'Conta de entregador: vive só nas Entregas do dia', 'operador', false, true, 'entregador', false),
    ('super.automacoes', 'super', 'administrativo', 'Plataforma', 'Automações', 'super_admin', true, false, null::text, false),
    ('super.auditoria', 'super', 'administrativo', 'Plataforma', 'Auditoria', 'super_admin', true, false, null::text, false),
    ('super.tiny', 'super', 'administrativo', 'Plataforma', 'Integração com o Tiny', 'super_admin', true, false, null::text, false),
    ('super.areas', 'super', 'administrativo', 'Plataforma', 'Áreas da empresa', 'super_admin', true, false, null::text, false),
    ('super.cargos_admin', 'super', 'administrativo', 'Plataforma', 'Cargos de nível Admin', 'super_admin', true, false, null::text, false),
    ('super.espiao', 'super', 'administrativo', 'Plataforma', 'Modo espião', 'super_admin', true, false, null::text, true),
    ('super.convidados', 'super', 'administrativo', 'Plataforma', 'Convidados de teste', 'super_admin', true, false, null::text, true)
$catalogo$;

-- Quem tinha o quê ANTES da troca: cada regra antiga e as permissões que ela dava.
-- Serve à regra de reserva da conversão e ao teste "ninguém perdeu nada".
create or replace function plt_privado.fn_permissoes_da_regra(p_regra text) returns text[]
language sql immutable set search_path = '' as $regra$
  select case p_regra
           when 'admin' then array['producao.quadro.ver_todos', 'producao.setor.qualquer', 'producao.card.executar', 'producao.card.mover', 'producao.card.mover_para_fila', 'producao.card.montar_juntos', 'producao.card.pausar_outros', 'producao.card.estornar', 'producao.auxiliar', 'producao.pin.qualquer_setor', 'producao.card.editar_todos', 'producao.card.delegar', 'producao.card.arquivar', 'producao.card.desarquivar', 'producao.card.voltar_pcp', 'producao.card.trocar_pecas', 'producao.card.recuperar', 'producao.card.mensagem_historico', 'producao.anexo.ver_tirado', 'producao.avulso.criar', 'producao.avulso.editar', 'producao.avulso.lancar_todos', 'pcp.quadro.ver', 'pcp.pedido.liberar', 'pcp.pedido.liberar_parcial', 'pcp.pedido.standby', 'pcp.pedido.ocultar', 'pcp.pedido.remover', 'pcp.pedido.cancelar', 'pcp.pedido.devolver', 'pcp.pedido.incluir', 'pcp.avisos.resolver', 'pcp.ajuste.abrir', 'pcp.producao.definir_id', 'pedidos.todos.ver', 'pedidos.cancelados.ver', 'pedidos.entrega.mudar_data', 'pedidos.endereco.editar', 'pedidos.endereco.editar_entregue', 'pedidos.pedido.voltar_pcp', 'pedidos.pedido.devolver', 'pedidos.tiny.ver', 'pedidos.campos.preencher', 'logistica.expedicao.ver', 'logistica.peca.alocar', 'logistica.peca.liberar', 'logistica.destino.decidir', 'logistica.estoque.ver', 'logistica.estoque.movimentar', 'logistica.estoque.repor', 'logistica.estoque.minimos', 'logistica.estoque.cobertura', 'logistica.estoque.imagem', 'logistica.danificados.ver', 'logistica.danificados.resolver', 'logistica.devolucao.ver', 'logistica.devolucao.decidir', 'rotas.programacao.ver', 'rotas.programacao.programar', 'rotas.programacao.desprogramar', 'rotas.rota.montar', 'rotas.rota.equipe', 'rotas.rota.lancar', 'rotas.parada.salvar', 'rotas.parada.concluir', 'rotas.parada.remover', 'rotas.mapa.marcar', 'rotas.entregas.ver', 'rotas.entregas_do_dia.ver', 'rotas.entrega.confirmar', 'rotas.entrega.parcial_ver', 'rotas.entrega.parcial_revogar', 'rotas.entrega.desfazer_antiga', 'rotas.entrega.corrigir_dia', 'comercial.recompra.ver', 'comercial.dashboard.ver', 'comercial.listas.ver', 'comercial.listas.criar', 'comercial.listas.disparar', 'dashboards.tempos_pessoas.ver_todos', 'dashboards.tempos_producao.ver_setor', 'dashboards.tempos_painel.configurar', 'dashboards.visao_do_dia.ver', 'dashboards.pessoas.ver', 'dashboards.qualidade.ver', 'dashboards.motivos.ver', 'dashboards.metas.gerir', 'dashboards.metas.ver_todas', 'chat.grupo.criar_sempre', 'chat.canal_avisos.criar', 'chat.mensagem.historico', 'chat.grupos.administrar', 'chat.figurinhas.empresa', 'inicio.afazeres.time', 'inicio.afazeres.todos', 'configuracoes.equipe.ver', 'configuracoes.equipe.cadastrar', 'configuracoes.equipe.editar', 'configuracoes.equipe.vinculos', 'configuracoes.equipe.arquivar', 'configuracoes.equipe.excluir', 'configuracoes.equipe.resetar_senha', 'configuracoes.equipe.pin', 'configuracoes.equipe.nascimento', 'configuracoes.cargos.ver', 'configuracoes.cargos.gerir', 'configuracoes.permissoes.ajustar', 'configuracoes.setores.ver', 'configuracoes.setores.editar', 'configuracoes.setores.etapas', 'configuracoes.setores.limite', 'configuracoes.setores.qualidade', 'configuracoes.setores.pin', 'configuracoes.imagens.enviar', 'configuracoes.avisos.ver', 'configuracoes.avisos.dos_outros', 'configuracoes.tempo.regras', 'configuracoes.tempo.hora_extra', 'configuracoes.tempo.decidir', 'configuracoes.estoque.gerir', 'configuracoes.produtos.gerir', 'configuracoes.caminhoes.gerir', 'configuracoes.motivos.gerir', 'configuracoes.etiquetas.criar', 'configuracoes.etiquetas.gerir', 'configuracoes.campos.gerir', 'configuracoes.pcp.prazo_ocultos', 'configuracoes.chat.gerir', 'configuracoes.api.gerir', 'configuracoes.interleads.ver', 'configuracoes.espaco.ver', 'avisos.pcp', 'avisos.logistica', 'avisos.lideranca', 'avisos.admin', 'modos.tv.abrir']::text[]
           when 'auxiliar' then array['producao.auxiliar', 'producao.pin.qualquer_setor']::text[]
           when 'comercial' then array['comercial.recompra.ver', 'comercial.dashboard.ver', 'comercial.listas.ver', 'comercial.listas.criar', 'comercial.listas.disparar']::text[]
           when 'entregas' then array['rotas.entregas_do_dia.ver_minhas']::text[]
           when 'executor' then array['producao.card.executar', 'producao.card.mover', 'producao.card.montar_juntos']::text[]
           when 'fabrica' then array['dashboards.meu_desempenho.ver', 'dashboards.tempos_pessoas.ver', 'dashboards.tempos_producao.ver']::text[]
           when 'fila' then array['producao.card.mover_para_fila']::text[]
           when 'lider' then array['producao.card.pausar_outros', 'producao.card.estornar', 'producao.card.delegar', 'producao.avulso.criar', 'pcp.pedido.standby', 'dashboards.tempos_pessoas.ver_todos', 'dashboards.tempos_producao.ver_setor', 'dashboards.visao_do_dia.ver', 'dashboards.pessoas.ver', 'dashboards.qualidade.ver', 'dashboards.motivos.ver', 'dashboards.metas.gerir', 'chat.grupo.criar_sempre', 'inicio.afazeres.time', 'configuracoes.equipe.ver', 'configuracoes.equipe.cadastrar', 'configuracoes.equipe.vinculos', 'configuracoes.equipe.pin', 'configuracoes.permissoes.ajustar', 'configuracoes.setores.ver', 'configuracoes.setores.etapas', 'configuracoes.setores.limite', 'configuracoes.imagens.enviar', 'configuracoes.avisos.ver', 'configuracoes.tempo.hora_extra', 'configuracoes.tempo.decidir', 'configuracoes.etiquetas.criar', 'avisos.lideranca']::text[]
           when 'logistica' then array['producao.quadro.ver_todos', 'producao.card.editar_todos', 'producao.card.trocar_pecas', 'producao.avulso.criar', 'producao.avulso.lancar_todos', 'pcp.quadro.ver', 'pcp.pedido.liberar', 'pcp.pedido.liberar_parcial', 'pcp.pedido.standby', 'pcp.pedido.ocultar', 'pcp.pedido.remover', 'pcp.pedido.cancelar', 'pcp.pedido.devolver', 'pcp.pedido.incluir', 'pcp.avisos.resolver', 'pcp.ajuste.abrir', 'pcp.producao.definir_id', 'pedidos.todos.ver', 'pedidos.cancelados.ver', 'pedidos.entrega.mudar_data', 'pedidos.endereco.editar', 'pedidos.pedido.voltar_pcp', 'pedidos.pedido.devolver', 'pedidos.tiny.ver', 'pedidos.campos.preencher', 'logistica.expedicao.ver', 'logistica.peca.alocar', 'logistica.peca.liberar', 'logistica.destino.decidir', 'logistica.estoque.ver', 'logistica.estoque.movimentar', 'logistica.estoque.repor', 'logistica.estoque.minimos', 'logistica.estoque.cobertura', 'logistica.estoque.imagem', 'logistica.danificados.ver', 'logistica.danificados.resolver', 'logistica.devolucao.ver', 'logistica.devolucao.decidir', 'rotas.programacao.ver', 'rotas.programacao.programar', 'rotas.programacao.desprogramar', 'rotas.rota.montar', 'rotas.rota.equipe', 'rotas.rota.lancar', 'rotas.parada.salvar', 'rotas.parada.concluir', 'rotas.parada.remover', 'rotas.mapa.marcar', 'rotas.entregas.ver', 'rotas.entregas_do_dia.ver', 'rotas.entrega.confirmar', 'rotas.entrega.parcial_ver', 'rotas.entrega.parcial_revogar', 'avisos.logistica']::text[]
           when 'nivel_logistica' then array['producao.pin.mover_logistica']::text[]
           when 'nivel_producao' then array['producao.quadro.espiar_pin']::text[]
           when 'pcp' then array['avisos.pcp']::text[]
           when 'so_entregas' then array['modos.entregador.so']::text[]
           when 'so_tv' then array['modos.tv.so']::text[]
           when 'super' then array['pcp.pedido.ajustar', 'chat.grupos_excluidos.ver', 'inicio.sugestoes.mover', 'avisos.sistema', 'super.automacoes', 'super.auditoria', 'super.tiny']::text[]
           when 'tablet' then array['modos.tablet.so']::text[]
           when 'todos' then array['producao.quadro.ver', 'producao.qualidade.parecer', 'producao.card.editar', 'producao.card.priorizar', 'producao.card.etiquetar', 'producao.card.responsavel', 'producao.card.capa', 'producao.card.comentar', 'producao.card.mensagem_propria', 'producao.anexo.enviar', 'producao.anexo.tirar', 'producao.avulso.editar_meus', 'producao.avulso.concluir', 'producao.avulso.lancar', 'rotas.entrega.confirmar_minhas', 'rotas.entrega.parcial', 'rotas.entrega.nao_realizada', 'rotas.entrega.desfazer', 'chat.conversar', 'chat.grupo.criar', 'chat.mencionar_todos', 'chat.ligar', 'chat.gravar', 'chat.mensagem.fixar', 'inicio.sugestoes.enviar', 'modos.tablet.abrir']::text[]
           when 'tv' then array['modos.tv.abrir', 'modos.tv.botao']::text[]
           else '{}'::text[] end
$regra$;
revoke all on function plt_privado.fn_catalogo(), plt_privado.fn_permissoes_da_regra(text) from public, anon, authenticated;

-- O catálogo mudou: a conta pronta de quem já tem cargo acompanha (o Admin
-- completo e o dono ganham sozinhos a permissão nova).
update public.plt_usuarios u
   set permissoes_efetivas = plt_privado.fn_permissoes_calcular(u.nivel, c.permissoes, u.permissoes_extra, u.permissoes_tiradas)
  from public.plt_cargos c
 where c.id = u.cargo_id
   and u.permissoes_efetivas is distinct from
       plt_privado.fn_permissoes_calcular(u.nivel, c.permissoes, u.permissoes_extra, u.permissoes_tiradas);
