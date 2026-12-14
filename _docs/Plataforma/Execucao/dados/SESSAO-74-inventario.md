---
titulo: "SESSAO-74 — o inventário das portas (Frente 0)"
tipo: dados
data: 2026-12-09
tags: [dados, sessao-74, permissoes]
---
# SESSAO-74 · O inventário: porta → regra de antes → permissão nova

> GERADO por `node scripts/permissoes/inventario.mjs`. A regra de antes é a da versão viva de cada função antes da troca; a permissão nova é a que a função pergunta ao motor depois dela ("ou" = basta uma). Base do guarda e da prova "ninguém perdeu nada". Diário: [[SESSAO-74]].

**Contagem:** 440 portas públicas · 82 funções privadas · 14 gatilhos · 99 políticas do banco · 18 regras do armário de arquivos · 4 sinais ao vivo · 8 linhas de funções do servidor · 53 telas.

## Telas (rota → permissão → menu)
| Rota | Permissão | Menu |
|---|---|---|
| `/trocar-senha` | livre — a senha é da própria pessoa | — |
| `/inicio/meu-painel` | livre — a casa de todo mundo: mostra só o que é da pessoa | Meu painel |
| `/inicio/afazeres` | livre — as tarefas da própria pessoa | Meus afazeres |
| `/inicio/afazeres-do-time` | `inicio.afazeres.time` ou `inicio.afazeres.todos` | Afazeres do time |
| `/inicio/meu-perfil` | livre — o cadastro da própria pessoa | — |
| `/inicio/avisos` | livre — a caixa de avisos da própria pessoa | — |
| `/inicio/chat` | `chat.conversar` | Chat |
| `/inicio/chat/favoritas` | `chat.conversar` | — |
| `/inicio/chat/figurinhas` | `chat.conversar` | — |
| `/entregas/do-dia` | `rotas.entregas_do_dia.ver` ou `rotas.entregas_do_dia.ver_minhas` | Entregas do dia |
| `/tablet` | `modos.tablet.abrir` | — |
| `/setores/:id` | `producao.quadro.ver` ou `producao.quadro.ver_todos` | — |
| `/fabrica/producao/pcp` | `pcp.quadro.ver` | — |
| `/fabrica/producao/:codigo` | `producao.quadro.ver` ou `producao.quadro.ver_todos` | — |
| `/fabrica/logistica/expedicao` | `logistica.expedicao.ver` | Logística › Expedição |
| `/fabrica/logistica/estoque` | `logistica.estoque.ver` | Logística › Estoque |
| `/fabrica/logistica/danificados` | `logistica.danificados.ver` | Logística › Danificados |
| `/fabrica/rotas/entregas` | `rotas.entregas.ver` | Rotas › Entregas |
| `/fabrica/rotas/programacao` | `rotas.programacao.ver` | Rotas › Programação |
| `/fabrica/pedidos/todos` | `pedidos.todos.ver` | Pedidos › Todos os pedidos |
| `/fabrica/pedidos/cancelados` | `pedidos.cancelados.ver` | Pedidos › Cancelados |
| `/comercial/recompra` | `comercial.recompra.ver` | Painel de recompra |
| `/comercial/dashboard` | `comercial.dashboard.ver` | Dashboard |
| `/comercial/listas` | `comercial.listas.ver` | Listas de disparo |
| `/comercial/listas/:id` | `comercial.listas.ver` | — |
| `/dashboards/meu-desempenho` | `dashboards.meu_desempenho.ver` | Meu desempenho |
| `/dashboards/tempos-por-pessoa` | `dashboards.tempos_pessoas.ver` ou `dashboards.tempos_pessoas.ver_todos` | Tempos por pessoa |
| `/dashboards/tempos-de-producao` | `dashboards.tempos_producao.ver` ou `dashboards.tempos_producao.ver_setor` | Tempos de produção |
| `/dashboards/tempo-por-setor` | `dashboards.tempos_producao.ver` ou `dashboards.tempos_producao.ver_setor` | — |
| `/dashboards/visao-do-dia` | `dashboards.visao_do_dia.ver` | Visão do dia |
| `/dashboards/pessoas` | `dashboards.pessoas.ver` | Pessoas |
| `/dashboards/qualidade` | `dashboards.qualidade.ver` | Qualidade |
| `/dashboards/motivos` | `dashboards.motivos.ver` | Motivos |
| `/dashboards/modo-tv` | `modos.tv.abrir` | — |
| `/configuracoes/equipe` | `configuracoes.equipe.ver` | Gestão da equipe |
| `/configuracoes/cargos` | `configuracoes.cargos.ver` | Cargos e permissões |
| `/configuracoes/setores-e-etapas` | `configuracoes.setores.ver` | Setores e etapas |
| `/configuracoes/avisos` | `configuracoes.avisos.ver` | Avisos |
| `/configuracoes/tempo` | `configuracoes.tempo.regras` ou `configuracoes.tempo.hora_extra` | Controle de tempo |
| `/configuracoes/estoque` | `configuracoes.estoque.gerir` | Estoque |
| `/configuracoes/produtos` | `configuracoes.produtos.gerir` | Móveis, insumos e peças |
| `/configuracoes/caminhoes` | `configuracoes.caminhoes.gerir` | Caminhões |
| `/configuracoes/utilitarios` | `configuracoes.motivos.gerir` ou `configuracoes.etiquetas.gerir` ou `configuracoes.campos.gerir` | Utilitários |
| `/configuracoes/chat` | `configuracoes.chat.gerir` | Chat |
| `/configuracoes/chamadas` | `configuracoes.chat.gerir` | Chamadas |
| `/configuracoes/api` | `configuracoes.api.gerir` | API e integrações |
| `/configuracoes/interleads` | `configuracoes.interleads.ver` | Interleads |
| `/configuracoes/mensagens-entrega` | `configuracoes.mensagens_entrega.gerir` | Mensagens de entrega |
| `/configuracoes/espaco` | `configuracoes.espaco.ver` | Espaço dos arquivos |
| `/super-admin/automacoes` | `super.automacoes` | Automações |
| `/super-admin/auditoria` | `super.auditoria` | Auditoria |
| `/super-admin/modo-espiao` | `super.espiao` | Modo espião |
| `/tech/sugestao-de-melhoria` | `inicio.sugestoes.enviar` | Sugestão de melhoria |

## Funções do servidor
| Função | Regra de antes | Agora |
|---|---|---|
| autenticacao · criar-usuario | admin ou líder (papel) | `configuracoes.equipe.cadastrar` + cargo que pode dar + setor que gere |
| autenticacao · editar-usuario | admin | `configuracoes.equipe.editar` + time + cargo que pode dar |
| autenticacao · pin-definir | admin ou líder (papel) nos setores dele | `configuracoes.equipe.pin` + time |
| autenticacao · setor-pin-definir | admin | `configuracoes.setores.pin` |
| autenticacao · setor-pin-conferir | qualquer logado (a tela: nível linha de produção) | `producao.quadro.espiar_pin` |
| chat-chamada · chat-gravacao · chat-push (ligar as chaves) | admin (pela porta do banco) | `configuracoes.chat.gerir` (pela porta) |
| chat-gravacao · iniciar | quem está na chamada | `chat.gravar` (pela porta) |
| api · calcular-rota · geocodificar · fotos-tiny · saude · tiny-* | chave de serviço ou pessoa ativa (sem nível) | sem mudança (chamada do sistema) |

## Sinais ao vivo
- `fn_card_pode_ouvir`
- `fn_chat_pode_ouvir`
- `fn_aviso_pode_ouvir`
- `fn_chat_pode_transmitir` — a linha de cada um está na tabela das funções.

## Regras do armário de arquivos (produção)
| Regra | De quando | Pergunta |
|---|---|---|
| plt_imagens_leitura | antes | — |
| plt_imagens_escrita | troca | `configuracoes.imagens.enviar` |
| plt_imagens_remocao | troca | `configuracoes.imagens.enviar` |
| plt_imagens_perfil_proprio | antes | dono do arquivo / quem está na conversa |
| plt_imagens_perfil_proprio_troca | antes | dono do arquivo / quem está na conversa |
| plt_imagens_perfil_proprio_remocao | antes | dono do arquivo / quem está na conversa |
| plt_imagens_estoque_logistica | troca | `logistica.estoque.imagem` |
| plt_anexos_enviar | antes | — |
| plt_anexos_ler | antes | — |
| plt_sugestoes_enviar | antes | dono do arquivo / quem está na conversa |
| plt_sugestoes_ler | antes | dono do arquivo / quem está na conversa |
| plt_chat_arquivo_enviar | antes | dono do arquivo / quem está na conversa |
| plt_chat_arquivo_ler | antes | dono do arquivo / quem está na conversa |
| plt_chat_arquivo_apagar | antes | dono do arquivo / quem está na conversa |
| plt_figurinhas_enviar | antes | dono do arquivo / quem está na conversa |
| plt_chat_grupo_foto_gravar | antes | dono do arquivo / quem está na conversa |
| plt_chat_grupo_foto_ler | antes | dono do arquivo / quem está na conversa |
| plt_figurinhas_ler | antes | dono do arquivo / quem está na conversa |

## Políticas do banco
| Política | Regra de antes | Agora |
|---|---|---|
| public.plt_usuarios · plt_usuarios_leitura (SELECT) | — | — |
| public.plt_usuario_setores · plt_usuario_setores_leitura (SELECT) | — | — |
| public.plt_setores · plt_setores_leitura (SELECT) | — | — |
| public.plt_etapas · plt_etapas_leitura (SELECT) | — | — |
| public.plt_horarios_funcionamento · plt_horarios_leitura (SELECT) | — | — |
| public.plt_pausas_tempo · plt_pausas_leitura (SELECT) | — | — |
| public.plt_presencas · plt_presencas_leitura (SELECT) | — | — |
| public.plt_metas_eventos · plt_metas_eventos_leitura (SELECT) | — | — |
| public.plt_etiquetas · plt_etiquetas_leitura (SELECT) | — | — |
| public.plt_campos · plt_campos_leitura (SELECT) | — | — |
| public.plt_campos_valores · plt_campos_valores_leitura (SELECT) | — | — |
| realtime.messages · plt_avisos_ouvir (SELECT) | — | — |
| realtime.messages · plt_card_ouvir (SELECT) | — | — |
| public.plt_caminhoes · plt_caminhoes_leitura (SELECT) | — | — |
| public.plt_chat_conversas · plt_chat_conversas_leitura (SELECT) | — | — |
| public.plt_chat_mensagens · plt_chat_mensagens_leitura (SELECT) | — | — |
| public.plt_chat_participantes · plt_chat_participantes_leitura (SELECT) | — | — |
| public.plt_geocache · plt_geocache_leitura (SELECT) | — | — |
| public.plt_logs_atividade · plt_logs_atividade_grava_proprio (INSERT) | — | — |
| public.plt_notificacoes · plt_notificacoes_marcar_lida (UPDATE) | — | — |
| public.plt_notificacoes · plt_notificacoes_apaga_lidas (DELETE) | — | — |
| public.plt_presencas · plt_presencas_propria_insere (INSERT) | — | — |
| public.plt_presencas · plt_presencas_propria_edita (UPDATE) | — | — |
| public.plt_presencas · plt_presencas_propria_exclui (DELETE) | — | — |
| realtime.messages · plt_chat_ouvir (SELECT) | — | — |
| realtime.messages · plt_sugestoes_ouvir (SELECT) | — | — |
| public.plt_usuarios · plt_usuarios_edicao (UPDATE) | admin | `configuracoes.equipe.editar` |
| realtime.messages · plt_chat_transmitir (INSERT) | — | — |
| realtime.messages · plt_chat_online_ouvir (SELECT) | — | — |
| public.plt_caminhoes · plt_caminhoes_admin_insere (INSERT) | admin | `configuracoes.caminhoes.gerir` |
| public.plt_cards · plt_cards_admin_ajusta (UPDATE) | admin | `producao.setor.qualquer` |
| public.plt_cards · plt_cards_criacao (INSERT) | admin; setores da pessoa | `producao.setor.qualquer` ou `producao.quadro.ver` |
| public.plt_cards · plt_cards_leitura (SELECT) | admin; setores da pessoa | `producao.setor.qualquer` ou `producao.quadro.ver` |
| public.plt_chaves_api · plt_chaves_api_admin (ALL) | admin | `configuracoes.api.gerir` |
| public.plt_usuario_setores · plt_usuario_setores_gestao_insere (INSERT) | admin | — |
| public.plt_webhooks · plt_webhooks_admin (ALL) | admin | `configuracoes.api.gerir` |
| public.plt_webhook_entregas · plt_webhook_entregas_admin (SELECT) | admin | `configuracoes.api.gerir` |
| public.plt_etapas · plt_etapas_gestao_insere (INSERT) | admin | `configuracoes.setores.etapas` |
| public.plt_campos_valores · plt_espiao_mundo (ALL) | *nova* | — |
| public.plt_eventos · plt_eventos_leitura (SELECT) | admin; setores da pessoa | `producao.setor.qualquer` |
| public.plt_eventos · plt_eventos_registro (INSERT) | admin; setores da pessoa | `producao.setor.qualquer` |
| public.plt_horarios_funcionamento · plt_horarios_admin_insere (INSERT) | admin | `configuracoes.tempo.regras` |
| public.plt_horarios_funcionamento · plt_horarios_admin_edita (UPDATE) | admin | `configuracoes.tempo.regras` |
| public.plt_horarios_funcionamento · plt_horarios_admin_exclui (DELETE) | admin | `configuracoes.tempo.regras` |
| public.plt_pausas_tempo · plt_pausas_admin_insere (INSERT) | admin | `configuracoes.tempo.regras` |
| public.plt_pausas_tempo · plt_pausas_admin_edita (UPDATE) | admin | `configuracoes.tempo.regras` |
| public.plt_pausas_tempo · plt_pausas_admin_exclui (DELETE) | admin | `configuracoes.tempo.regras` |
| public.plt_logs_atividade · plt_logs_atividade_leitura (SELECT) | super admin | `super.auditoria` |
| public.plt_medicoes_web · plt_medicoes_web_leitura (SELECT) | super admin | `super.auditoria` |
| public.plt_metas · plt_metas_criacao (INSERT) | admin | `dashboards.metas.ver_todas` ou `dashboards.metas.gerir` |
| public.plt_metas · plt_metas_leitura (SELECT) | admin; setores da pessoa | `dashboards.metas.ver_todas` ou `dashboards.metas.gerir` |
| public.plt_notificacoes · plt_notificacoes_proprias (SELECT) | admin | `configuracoes.avisos.dos_outros` |
| public.plt_programacoes · plt_programacoes_leitura (SELECT) | logística (admin, nível logística ou setor de entrada/fim de linha) | `rotas.programacao.ver` ou `rotas.entregas.ver` ou `rotas.entregas_do_dia.ver` |
| public.plt_setores · plt_setores_admin_insere (INSERT) | admin | `configuracoes.setores.editar` |
| public.plt_tarefas · plt_tarefas_criacao (INSERT) | admin | `inicio.afazeres.todos` ou `inicio.afazeres.time` |
| public.plt_tarefas · plt_tarefas_leitura (SELECT) | admin; setores da pessoa | `inicio.afazeres.todos` |
| public.plt_visualizacoes · plt_visualizacoes_leitura (SELECT) | admin; setores da pessoa | `producao.setor.qualquer` |
| public.plt_visualizacoes · plt_visualizacoes_proprias_insere (INSERT) | admin | `producao.setor.qualquer` |
| public.plt_visualizacoes · plt_visualizacoes_proprias_edita (UPDATE) | admin | `producao.setor.qualquer` |
| public.plt_visualizacoes · plt_visualizacoes_proprias_exclui (DELETE) | admin | `producao.setor.qualquer` |
| public.plt_usuarios · plt_usuarios_admin_exclui (DELETE) | admin | `configuracoes.equipe.excluir` |
| public.listas_disparo · listas_disparo_insere (INSERT) | *nova* | `comercial.listas.criar` ou `comercial.listas.renomear` ou `comercial.listas.apagar` ou `comercial.listas.membros` ou `comercial.listas.corrigir_nome` ou `comercial.listas.mensagem` ou `comercial.listas.custo` ou `comercial.listas.enviar_membro` ou `comercial.listas.disparar` |
| public.plt_programacoes · plt_espiao_mundo (ALL) | *nova* | — |
| public.listas_disparo_membros · listas_disparo_membros_ver (SELECT) | *nova* | `comercial.listas.ver` ou `comercial.dashboard.ver` |
| public.listas_disparo_membros · listas_disparo_membros_insere (INSERT) | *nova* | `comercial.listas.criar` ou `comercial.listas.renomear` ou `comercial.listas.apagar` ou `comercial.listas.membros` ou `comercial.listas.corrigir_nome` ou `comercial.listas.mensagem` ou `comercial.listas.custo` ou `comercial.listas.enviar_membro` ou `comercial.listas.disparar` |
| public.plt_tarefas · plt_espiao_mundo (ALL) | *nova* | — |
| public.listas_disparo_eventos · listas_disparo_eventos_ver (SELECT) | *nova* | `comercial.listas.ver` ou `comercial.dashboard.ver` |
| public.listas_disparo_eventos · listas_disparo_eventos_insere (INSERT) | *nova* | `comercial.listas.criar` ou `comercial.listas.renomear` ou `comercial.listas.apagar` ou `comercial.listas.membros` ou `comercial.listas.corrigir_nome` ou `comercial.listas.mensagem` ou `comercial.listas.custo` ou `comercial.listas.enviar_membro` ou `comercial.listas.disparar` |
| public.listas_disparo_eventos · listas_disparo_eventos_edita (UPDATE) | *nova* | `comercial.listas.criar` ou `comercial.listas.renomear` ou `comercial.listas.apagar` ou `comercial.listas.membros` ou `comercial.listas.corrigir_nome` ou `comercial.listas.mensagem` ou `comercial.listas.custo` ou `comercial.listas.enviar_membro` ou `comercial.listas.disparar` |
| public.plt_notificacoes · plt_espiao_mundo (ALL) | *nova* | — |
| public.listas_disparo_eventos · listas_disparo_eventos_exclui (DELETE) | *nova* | `comercial.listas.apagar` ou `comercial.listas.membros` |
| public.tarifas_mensagem_whatsapp · tarifas_comercial (ALL) | módulo | `comercial.listas.ver` ou `comercial.dashboard.ver` ou `comercial.listas.custo` |
| public.webhook_eventos_crm · webhook_eventos_crm_comercial_leitura (SELECT) | módulo | `comercial.listas.ver` ou `comercial.dashboard.ver` |
| public.plt_cards · plt_espiao_mundo (ALL) | *nova* | — |
| public.plt_eventos · plt_espiao_mundo (ALL) | *nova* | — |
| public.plt_logs_atividade · plt_espiao_mundo (ALL) | *nova* | — |
| public.plt_chat_conversas · plt_espiao_mundo (ALL) | *nova* | — |
| public.plt_chat_participantes · plt_espiao_mundo (ALL) | *nova* | — |
| public.plt_chat_mensagens · plt_espiao_mundo (ALL) | *nova* | — |
| public.listas_disparo · plt_espiao_mundo (ALL) | *nova* | — |
| public.listas_disparo_membros · plt_espiao_mundo (ALL) | *nova* | — |
| public.listas_disparo_eventos · plt_espiao_mundo (ALL) | *nova* | — |
| public.plt_metas · plt_espiao_mundo (ALL) | *nova* | — |
| public.plt_metas_eventos · plt_espiao_mundo (ALL) | *nova* | — |
| public.plt_caminhoes · plt_caminhoes_admin_edita (UPDATE) | admin | `configuracoes.caminhoes.gerir` |
| public.plt_caminhoes · plt_caminhoes_admin_exclui (DELETE) | admin | — |
| public.plt_setores · plt_setores_admin_edita (UPDATE) | admin | `configuracoes.setores.editar` |
| public.plt_setores · plt_setores_admin_exclui (DELETE) | admin | — |
| public.plt_etapas · plt_etapas_gestao_edita (UPDATE) | admin | `configuracoes.setores.etapas` |
| public.plt_etapas · plt_etapas_gestao_exclui (DELETE) | admin | — |
| public.plt_usuario_setores · plt_usuario_setores_gestao_edita (UPDATE) | admin | — |
| public.plt_usuario_setores · plt_usuario_setores_gestao_exclui (DELETE) | admin | — |
| public.plt_metas · plt_metas_edicao (UPDATE) | admin | `dashboards.metas.ver_todas` |
| public.listas_disparo · listas_disparo_edita (UPDATE) | *nova* | `comercial.listas.ver` ou `comercial.dashboard.ver` ou `comercial.listas.criar` ou `comercial.listas.renomear` ou `comercial.listas.apagar` ou `comercial.listas.membros` ou `comercial.listas.corrigir_nome` ou `comercial.listas.mensagem` ou `comercial.listas.custo` ou `comercial.listas.enviar_membro` ou `comercial.listas.disparar` |
| public.listas_disparo · listas_disparo_exclui (DELETE) | *nova* | `comercial.listas.ver` ou `comercial.dashboard.ver` |
| public.listas_disparo_membros · listas_disparo_membros_edita (UPDATE) | *nova* | `comercial.listas.ver` ou `comercial.dashboard.ver` ou `comercial.listas.criar` ou `comercial.listas.renomear` ou `comercial.listas.apagar` ou `comercial.listas.membros` ou `comercial.listas.corrigir_nome` ou `comercial.listas.mensagem` ou `comercial.listas.custo` ou `comercial.listas.enviar_membro` ou `comercial.listas.disparar` |
| public.listas_disparo_membros · listas_disparo_membros_exclui (DELETE) | *nova* | `comercial.listas.ver` ou `comercial.dashboard.ver` |
| public.plt_tarefas · plt_tarefas_atualizacao (UPDATE) | admin | `inicio.afazeres.todos` ou `inicio.afazeres.time` |
| public.listas_disparo · listas_disparo_ver (SELECT) | *nova* | `comercial.listas.ver` ou `comercial.dashboard.ver` |

## Funções
| Função | Regra de antes | Permissão nova | Alcance |
|---|---|---|---|
| privada · `fn_ajuste_concluir` | setor da pessoa (ou admin); pelo PIN, setor ou "pode ajudar"; logística só olha | — |  |
| privada · `fn_alcanca_card` | *nova* | `producao.avulso.editar` ou `producao.avulso.editar_meus` ou `producao.card.editar_todos` | livre |
| privada · `fn_alcanca_entrega` | *nova* | `rotas.entrega.confirmar` ou `rotas.entrega.confirmar_minhas` | livre |
| privada · `fn_alertar_erro` | nível; super admin | `avisos.sistema` ou `avisos.admin` | a pessoa do PIN / do aviso |
| privada · `fn_anexos_do_card` | admin; quem edita o card (admin, logística, líder do setor; no avulso, criador e responsáveis) | `producao.anexo.tirar` | card que alcança |
| privada · `fn_aparelho_no_setor` | *nova* | `producao.setor.qualquer` | livre |
| privada · `fn_arquivar_pedido_excluido` | nível | `avisos.admin` | a pessoa do PIN / do aviso |
| privada · `fn_automacao_acao` | nível; marca de líder | `avisos.admin` | a pessoa do PIN / do aviso |
| privada · `fn_autor_do_gesto` | admin; setores da pessoa; nível; "pode ajudar" | `producao.card.executar` ou `producao.pin.mover_logistica` ou `producao.pin.qualquer_setor` | setores da pessoa, a pessoa do PIN / do aviso |
| privada · `fn_avisar_logistica` | logística da pessoa; nível | `avisos.logistica` | a pessoa do PIN / do aviso |
| privada · `fn_avisar_publico` | público do aviso (admin, liderança, logística, PCP) | — |  |
| privada · `fn_aviso_ligado` | super admin | `avisos.sistema` | a pessoa do PIN / do aviso |
| privada · `fn_aviso_pode_ouvir` | logística (admin, nível logística ou setor de entrada/fim de linha); módulo; entregador; Modo TV; setor da pessoa, logística ou admin | `logistica.estoque.ver` ou `logistica.expedicao.ver` ou `pcp.quadro.ver` ou `rotas.programacao.ver` ou `rotas.entregas.ver` ou `rotas.entregas_do_dia.ver` ou `rotas.entregas_do_dia.ver_minhas` ou `modos.tv.abrir` ou `logistica.danificados.ver` ou `comercial.listas.ver` | a pessoa do PIN / do aviso |
| privada · `fn_aviso_publico_de` | logística da pessoa; nível; marca de líder | `avisos.admin` ou `avisos.lideranca` ou `avisos.logistica` ou `avisos.pcp` ou `avisos.peca_pronta` ou `avisos.sistema` | a pessoa do PIN / do aviso |
| privada · `fn_card_esquecido_disparar` | nível | `avisos.admin` | a pessoa do PIN / do aviso |
| privada · `fn_card_pode_ouvir` | quem vê o card ou a equipe da rota | — |  |
| privada · `fn_catalogo` | *nova* | `producao.quadro.ver` ou `producao.quadro.ver_todos` ou `producao.quadro.espiar_pin` ou `producao.setor.qualquer` ou `producao.card.executar` ou `producao.card.mover` ou `producao.card.mover_para_fila` ou `producao.card.montar_juntos` ou `producao.qualidade.parecer` ou `producao.card.pausar_outros` ou `producao.card.estornar` ou `producao.auxiliar` ou `producao.pin.qualquer_setor` ou `producao.pin.mover_logistica` ou `producao.card.editar` ou `producao.card.editar_todos` ou `producao.card.priorizar` ou `producao.card.etiquetar` ou `producao.card.responsavel` ou `producao.card.delegar` ou `producao.card.capa` ou `producao.card.arquivar` ou `producao.card.desarquivar` ou `producao.card.voltar_pcp` ou `producao.card.trocar_pecas` ou `producao.card.recuperar` ou `producao.card.comentar` ou `producao.card.mensagem_propria` ou `producao.card.mensagem_outros` ou `producao.card.mensagem_historico` ou `producao.anexo.enviar` ou `producao.anexo.tirar` ou `producao.anexo.ver_tirado` ou `producao.avulso.criar` ou `producao.avulso.editar` ou `producao.avulso.editar_meus` ou `producao.avulso.concluir` ou `producao.avulso.lancar` ou `producao.avulso.lancar_todos` ou `pcp.quadro.ver` ou `pcp.pedido.liberar` ou `pcp.pedido.liberar_parcial` ou `pcp.pedido.standby` ou `pcp.pedido.ocultar` ou `pcp.pedido.remover` ou `pcp.pedido.cancelar` ou `pcp.pedido.devolver` ou `pcp.pedido.ajustar` ou `pcp.pedido.incluir` ou `pcp.avisos.resolver` ou `pcp.ajuste.abrir` ou `pcp.producao.definir_id` ou `pedidos.todos.ver` ou `pedidos.cancelados.ver` ou `pedidos.entrega.mudar_data` ou `pedidos.endereco.editar` ou `pedidos.endereco.editar_entregue` ou `pedidos.pedido.voltar_pcp` ou `pedidos.pedido.devolver` ou `pedidos.tiny.ver` ou `pedidos.campos.preencher` ou `logistica.expedicao.ver` ou `logistica.peca.alocar` ou `logistica.peca.liberar` ou `logistica.destino.decidir` ou `logistica.estoque.ver` ou `logistica.estoque.movimentar` ou `logistica.estoque.repor` ou `logistica.estoque.minimos` ou `logistica.estoque.cobertura` ou `logistica.estoque.imagem` ou `logistica.danificados.ver` ou `logistica.danificados.resolver` ou `logistica.devolucao.ver` ou `logistica.devolucao.decidir` ou `rotas.programacao.ver` ou `rotas.programacao.programar` ou `rotas.programacao.desprogramar` ou `rotas.rota.montar` ou `rotas.rota.equipe` ou `rotas.rota.lancar` ou `rotas.parada.salvar` ou `rotas.parada.concluir` ou `rotas.parada.remover` ou `rotas.mapa.marcar` ou `rotas.entregas.ver` ou `rotas.entregas_do_dia.ver` ou `rotas.entregas_do_dia.ver_minhas` ou `rotas.entrega.confirmar` ou `rotas.entrega.confirmar_minhas` ou `rotas.entrega.parcial` ou `rotas.entrega.parcial_ver` ou `rotas.entrega.parcial_revogar` ou `rotas.entrega.nao_realizada` ou `rotas.entrega.desfazer` ou `rotas.entrega.desfazer_antiga` ou `rotas.entrega.corrigir_dia` ou `comercial.recompra.ver` ou `comercial.recompra.exportar` ou `comercial.dashboard.ver` ou `comercial.listas.ver` ou `comercial.listas.exportar` ou `comercial.listas.criar` ou `comercial.listas.renomear` ou `comercial.listas.apagar` ou `comercial.listas.membros` ou `comercial.listas.corrigir_nome` ou `comercial.listas.mensagem` ou `comercial.listas.custo` ou `comercial.listas.enviar_membro` ou `comercial.listas.disparar` ou `dashboards.meu_desempenho.ver` ou `dashboards.tempos_pessoas.ver` ou `dashboards.tempos_pessoas.ver_todos` ou `dashboards.tempos_producao.ver` ou `dashboards.tempos_producao.ver_setor` ou `dashboards.tempos_painel.configurar` ou `dashboards.visao_do_dia.ver` ou `dashboards.pessoas.ver` ou `dashboards.qualidade.ver` ou `dashboards.motivos.ver` ou `dashboards.metas.gerir` ou `dashboards.metas.ver_todas` ou `chat.conversar` ou `chat.grupo.criar` ou `chat.grupo.criar_sempre` ou `chat.canal_avisos.criar` ou `chat.mencionar_todos` ou `chat.ligar` ou `chat.gravar` ou `chat.mensagem.fixar` ou `chat.mensagem.apagar_outros` ou `chat.mensagem.historico` ou `chat.grupos.administrar` ou `chat.figurinhas.empresa` ou `chat.grupos_excluidos.ver` ou `inicio.afazeres.time` ou `inicio.afazeres.todos` ou `inicio.sugestoes.enviar` ou `inicio.sugestoes.mover` ou `configuracoes.equipe.ver` ou `configuracoes.equipe.cadastrar` ou `configuracoes.equipe.editar` ou `configuracoes.equipe.vinculos` ou `configuracoes.equipe.arquivar` ou `configuracoes.equipe.excluir` ou `configuracoes.equipe.resetar_senha` ou `configuracoes.equipe.pin` ou `configuracoes.equipe.nascimento` ou `configuracoes.cargos.ver` ou `configuracoes.cargos.gerir` ou `configuracoes.permissoes.ajustar` ou `configuracoes.setores.ver` ou `configuracoes.setores.editar` ou `configuracoes.setores.etapas` ou `configuracoes.setores.limite` ou `configuracoes.setores.qualidade` ou `configuracoes.setores.pin` ou `configuracoes.imagens.enviar` ou `configuracoes.avisos.ver` ou `configuracoes.avisos.dos_outros` ou `configuracoes.tempo.regras` ou `configuracoes.tempo.hora_extra` ou `configuracoes.tempo.decidir` ou `configuracoes.estoque.gerir` ou `configuracoes.produtos.gerir` ou `configuracoes.caminhoes.gerir` ou `configuracoes.motivos.gerir` ou `configuracoes.etiquetas.criar` ou `configuracoes.etiquetas.gerir` ou `configuracoes.campos.gerir` ou `configuracoes.pcp.prazo_ocultos` ou `configuracoes.chat.gerir` ou `configuracoes.api.gerir` ou `configuracoes.interleads.ver` ou `configuracoes.interleads.ligar` ou `configuracoes.mensagens_entrega.gerir` ou `configuracoes.espaco.ver` ou `avisos.pcp` ou `avisos.logistica` ou `avisos.lideranca` ou `avisos.admin` ou `avisos.peca_pronta` ou `avisos.sistema` ou `modos.tablet.so` ou `modos.tablet.abrir` ou `modos.tv.so` ou `modos.tv.abrir` ou `modos.tv.botao` ou `modos.entregador.so` ou `super.automacoes` ou `super.auditoria` ou `super.tiny` ou `super.areas` ou `super.cargos_admin` ou `super.espiao` ou `super.convidados` | livre |
| privada · `fn_chat_administra` | nível | `chat.grupos.administrar` | a pessoa do PIN / do aviso |
| privada · `fn_chat_contato_cartao` | nível | — |  |
| privada · `fn_chat_eh_lider` | nível; marca de líder | `chat.grupo.criar_sempre` | livre |
| privada · `fn_chat_garantir_admin` | nível | — |  |
| privada · `fn_chat_pode_criar_grupo` | admin ou líder | `chat.grupo.criar_sempre` ou `chat.grupo.criar` | livre |
| privada · `fn_chat_pode_editar_dados` | nível | `chat.grupos.administrar` | a pessoa do PIN / do aviso |
| privada · `fn_chat_pode_escrever` | nível | `chat.conversar` ou `chat.grupos.administrar` | a pessoa do PIN / do aviso |
| privada · `fn_chat_pode_fixar_mensagem` | só "pessoa ativa logada" (ou nenhuma) | `chat.mensagem.fixar` | a pessoa do PIN / do aviso |
| privada · `fn_chat_pode_ler_arquivo` | super admin | `chat.grupos_excluidos.ver` | livre |
| privada · `fn_chat_pode_ligar` | administrador do grupo ou admin | `chat.ligar` | a pessoa do PIN / do aviso |
| privada · `fn_chat_pode_mencionar_todos` | administrador do grupo ou admin | `chat.mencionar_todos` | a pessoa do PIN / do aviso |
| privada · `fn_chat_pode_mexer_evento` | administrador do grupo ou admin | — |  |
| privada · `fn_chat_por_na_conversa` | nível | — |  |
| privada · gatilho · `fn_chat_usuario_arquivado` | nível | — |  |
| privada · `fn_chat_vazia_abrir_leitura` | super admin | `chat.grupos_excluidos.ver` | livre |
| privada · `fn_eh_admin` | nível | — |  |
| privada · `fn_eh_entregador` | módulos | `rotas.entregas_do_dia.ver_minhas` | a pessoa do PIN / do aviso |
| privada · `fn_eh_lider_de` | marca de líder | — |  |
| privada · `fn_eh_lider_de_algum` | nível; marca de líder | `configuracoes.equipe.ver` | a pessoa do PIN / do aviso |
| privada · `fn_eh_logistica` | nível; módulos | `avisos.logistica` | a pessoa do PIN / do aviso |
| privada · `fn_eh_so_tv` | nível; módulos | — |  |
| privada · `fn_eh_super_admin` | nível; super admin | — |  |
| privada · `fn_endereco_mudar` | admin; logística (admin, nível logística ou setor de entrada/fim de linha) | `pedidos.endereco.editar` ou `pedidos.endereco.editar_entregue` | livre |
| privada · `fn_lider_do_setor` | marca de líder | — |  |
| privada · gatilho · `fn_lista_disparo_conferir` | *nova* | `comercial.listas.criar` ou `comercial.listas.apagar` ou `comercial.listas.disparar` ou `comercial.listas.renomear` ou `comercial.listas.mensagem` ou `comercial.listas.custo` ou `comercial.listas.membros` ou `comercial.listas.corrigir_nome` ou `comercial.listas.enviar_membro` | livre |
| privada · gatilho · `fn_logar_usuario` | nível | — |  |
| privada · `fn_motivos_alcance` | setores em que é líder (admin: todos) | `dashboards.motivos.ver` | onde é gestor |
| privada · `fn_na_equipe_da_rota` | só "pessoa ativa logada" (ou nenhuma) | `rotas.entrega.confirmar_minhas` | livre |
| privada · `fn_negar_sem_modulo` | módulo | `comercial.recompra.ver` ou `dashboards.tempos_producao.ver` | livre |
| privada · `fn_pcp_ocultos_linhas` | logística (admin, nível logística ou setor de entrada/fim de linha) | `pcp.quadro.ver` | livre |
| privada · `fn_pcp_pecas_do_pedido` | nível | — |  |
| privada · `fn_pode_anexar` | logística ou equipe da rota; setor, executor, participante, logística ou admin | — | entrega que alcança |
| privada · `fn_pode_criar_avulso` | admin; logística (admin, nível logística ou setor de entrada/fim de linha); líder de algum setor | `producao.avulso.criar` | livre |
| privada · `fn_pode_editar_card` | admin; logística (admin, nível logística ou setor de entrada/fim de linha); líder do setor | `producao.card.editar` | card que alcança |
| privada · `fn_pode_gerir_cargo` | *nova* | `configuracoes.cargos.gerir` ou `super.cargos_admin` | livre |
| privada · `fn_pode_ler_anexo` | admin; quem vê o card ou a equipe da rota | `producao.anexo.ver_tirado` | livre |
| privada · `fn_pode_mexer_entrega` | logística (admin, nível logística ou setor de entrada/fim de linha) | — | entrega que alcança |
| privada · `fn_pode_mover_para_fila` | nível; marca de líder | `producao.card.mover_para_fila` | a pessoa do PIN / do aviso |
| privada · `fn_pode_priorizar` | admin; logística (admin, nível logística ou setor de entrada/fim de linha); quem edita o card (admin, logística, líder do setor; no avulso, criador e responsáveis) | `producao.card.priorizar` ou `producao.card.editar_todos` | card que alcança |
| privada · `fn_pode_ver_card` | admin; logística (admin, nível logística ou setor de entrada/fim de linha); setores da pessoa | `producao.quadro.ver_todos` ou `producao.quadro.ver` | setores da pessoa |
| privada · `fn_pode_ver_expedicao` | admin; nível; módulos | `logistica.expedicao.ver` | livre |
| privada · `fn_pode_ver_quadro` | admin; logística (admin, nível logística ou setor de entrada/fim de linha); setores da pessoa | `producao.quadro.ver_todos` ou `producao.quadro.ver` ou `producao.quadro.espiar_pin` | setores da pessoa |
| privada · `fn_pode_vincular` | *nova* | `configuracoes.equipe.vinculos` ou `producao.setor.qualquer` | onde é gestor |
| privada · gatilho · `fn_reagir_pedido` | nível | `avisos.admin` | a pessoa do PIN / do aviso |
| privada · gatilho · `fn_reagir_qualidade` | nível; marca de líder | `avisos.peca_pronta` ou `avisos.admin` ou `avisos.lideranca` | onde é gestor, a pessoa do PIN / do aviso |
| privada · gatilho · `fn_recusa_em_portugues` | *nova* | `dashboards.metas.ver_todas` ou `dashboards.metas.gerir` | onde é gestor |
| privada · `fn_rota_aplicar_ordem` | logística (admin, nível logística ou setor de entrada/fim de linha) | `rotas.rota.montar` ou `rotas.parada.salvar` ou `rotas.programacao.programar` ou `rotas.programacao.desprogramar` | livre |
| privada · `fn_setores_dashboard` | admin; marca de líder | `dashboards.visao_do_dia.ver` | onde é gestor |
| privada · `fn_setores_que_giro` | *nova* | `producao.setor.qualquer` | livre |
| privada · `fn_setores_que_lidero` | marca de líder | `configuracoes.equipe.ver` | onde é gestor |
| privada · gatilho · `fn_tarefa_mudar_recusa` | *nova* | `inicio.afazeres.todos` ou `inicio.afazeres.time` | onde é gestor |
| privada · gatilho · `fn_tarefa_para_outros` | *nova* | `inicio.afazeres.todos` ou `inicio.afazeres.time` | onde é gestor |
| privada · `fn_tem_modo_tv` | módulos | `modos.tv.botao` | a pessoa do PIN / do aviso |
| privada · `fn_tem_modulo` | nível; módulos | `dashboards.tempos_producao.ver` ou `comercial.recompra.ver` ou `rotas.entregas_do_dia.ver` ou `rotas.entregas_do_dia.ver_minhas` ou `modos.tv.botao` | livre |
| privada · `fn_tempo_calendario_mudou` | nível | — |  |
| privada · `fn_tempo_card_refazer` | nível | `avisos.admin` | a pessoa do PIN / do aviso |
| privada · `fn_tempo_card_trechos` | nível | — |  |
| privada · `fn_tempo_card_vivo` | nível | — |  |
| privada · `fn_tempo_equipe_refazer` | nível | — |  |
| privada · `fn_tempo_montagens_refazer` | nível | — |  |
| privada · `fn_tempo_passagens_medir` | nível | — |  |
| privada · `fn_tempo_setores_hora_extra` | admin | `configuracoes.tempo.hora_extra` | onde é gestor |
| privada · `fn_tempo_so_admin` | admin | `configuracoes.tempo.regras` | livre |
| privada · `fn_tempo_trabalho_da_pessoa` | nível | — |  |
| privada · `fn_tempo_trello_montadores` | nível | — |  |
| privada · `fn_tempo_trello_pessoa` | nível | — |  |
| privada · `fn_tempos_acesso` | admin; módulo; conta só da TV; setores em que é líder (admin: todos) | `dashboards.tempos_producao.ver_setor` ou `dashboards.tempos_producao.ver` | onde é gestor |
| privada · `fn_tempos_ve_todos` | admin; nível; marca de líder | `dashboards.tempos_pessoas.ver_todos` | livre |
| privada · `fn_tiny_produto_excluir` | nível | `avisos.admin` | a pessoa do PIN / do aviso |
| privada · `fn_tiny_recursos` | só "pessoa ativa logada" (ou nenhuma) | `pedidos.pesquisa.php` | livre |
| privada · `fn_ultimo_que_administra` | *nova* | `configuracoes.permissoes.ajustar` | livre |
| privada · `fn_usuario_pode_como_gestor` | *nova* | `producao.setor.qualquer` | a pessoa do PIN / do aviso |
| privada · `fn_usuario_pode_no_setor` | *nova* | `producao.setor.qualquer` | a pessoa do PIN / do aviso |
| privada · gatilho · `fn_validar_api` | logística da pessoa; nível | `producao.card.arquivar` ou `logistica.danificados.resolver` ou `pcp.pedido.cancelar` ou `logistica.estoque.movimentar` ou `rotas.entrega.confirmar` ou `rotas.entrega.confirmar_minhas` ou `rotas.rota.lancar` | a pessoa do PIN / do aviso |
| privada · gatilho · `fn_validar_auxilio` | nível; "pode ajudar" | `producao.card.executar` ou `producao.setor.qualquer` ou `producao.auxiliar` | a pessoa do PIN / do aviso |
| privada · gatilho · `fn_validar_delegacao` | nível; marca de líder | `producao.card.delegar` | onde é gestor |
| privada · gatilho · `fn_validar_execucao` | nível; marca de líder | `producao.card.pausar_outros` ou `producao.card.estornar` | onde é gestor |
| privada · gatilho · `fn_validar_marcas` | nível | `producao.card.desarquivar` ou `configuracoes.etiquetas.gerir` | a pessoa do PIN / do aviso |
| privada · gatilho · `fn_validar_tarefa` | admin; setores da pessoa | `inicio.afazeres.todos` | livre |
| `fn_clientes_consolidados` | módulo | `comercial.recompra.ver` ou `comercial.dashboard.ver` ou `comercial.listas.criar` | livre |
| `fn_dashboard_items` | módulo | `comercial.dashboard.ver` | livre |
| `fn_dashboard_purchase_frequency` | módulo | `comercial.dashboard.ver` | livre |
| `fn_dashboard_revenue_chart` | módulo | `comercial.dashboard.ver` | livre |
| `fn_dashboard_scorecards` | módulo | `comercial.dashboard.ver` ou `comercial.recompra.ver` | livre |
| `fn_dashboard_top_items_overall` | módulo | `comercial.dashboard.ver` ou `comercial.recompra.ver` | livre |
| `fn_dashboard_transition_clients` | módulo | `comercial.dashboard.ver` | livre |
| `fn_dashboard_transitions_summary` | módulo | `comercial.dashboard.ver` | livre |
| `fn_filter_customers` | módulo | `comercial.recompra.ver` ou `comercial.listas.criar` | livre |
| `fn_vendas_cliente` | módulo | `comercial.recompra.ver` ou `comercial.dashboard.ver` ou `comercial.listas.ver` | livre |
| `fn_vendas_disparo_por_telefone` | módulo | `comercial.listas.ver` ou `comercial.dashboard.ver` ou `comercial.recompra.ver` | livre |
| `plt_fn_abertura` | nível; super admin; módulos; marca de líder; "pode ajudar" | — |  |
| `plt_fn_aguardo_contagens` | logística (admin, nível logística ou setor de entrada/fim de linha) | `logistica.expedicao.ver` | livre |
| `plt_fn_ajuste_abrir` | logística (admin, nível logística ou setor de entrada/fim de linha) | `pcp.ajuste.abrir` ou `logistica.devolucao.decidir` | livre |
| `plt_fn_alocar_peca` | logística (admin, nível logística ou setor de entrada/fim de linha) | `logistica.peca.alocar` ou `pcp.pedido.liberar` ou `logistica.devolucao.decidir` | livre |
| `plt_fn_anexo_miniatura` | quem vê o card ou a equipe da rota | — |  |
| `plt_fn_anexo_registrar` | quem vê o card ou a equipe da rota; setor da pessoa (ou admin); pelo PIN, setor ou "pode ajudar"; logística só olha | `producao.anexo.enviar` | a pessoa do PIN / do aviso |
| `plt_fn_anexo_remover` | admin; quem edita o card (admin, logística, líder do setor; no avulso, criador e responsáveis); setor da pessoa (ou admin); pelo PIN, setor ou "pode ajudar"; logística só olha | `producao.anexo.tirar` | card que alcança, a pessoa do PIN / do aviso |
| `plt_fn_anexos` | admin; quem vê o card ou a equipe da rota | `producao.anexo.ver_tirado` | livre |
| `plt_fn_api_abertura` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_area_salvar` | *nova* | `super.areas` | livre |
| `plt_fn_arquivar_card` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_arquivar_usuario` | admin; nível | `configuracoes.equipe.arquivar` | time (abaixo) |
| `plt_fn_auditoria` | super admin | `super.auditoria` | livre |
| `plt_fn_auditoria_conferencias` | super admin | `super.auditoria` | livre |
| `plt_fn_automacao` | super admin | `super.automacoes` | livre |
| `plt_fn_automacao_arquivar` | super admin | `super.automacoes` | livre |
| `plt_fn_automacao_chamada` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_automacao_erro` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_automacao_excluir` | super admin | `super.automacoes` | livre |
| `plt_fn_automacao_execucoes` | super admin | `super.automacoes` | livre |
| `plt_fn_automacao_ligar` | super admin | `super.automacoes` | livre |
| `plt_fn_automacao_salvar` | super admin | `super.automacoes` | livre |
| `plt_fn_automacoes` | super admin | `super.automacoes` | livre |
| `plt_fn_automacoes_abertura` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_auxilio_encerrar` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_aviso_definir` | admin; público do aviso (admin, liderança, logística, PCP); super admin | `configuracoes.avisos.dos_outros` ou `avisos.sistema` | time (abaixo), a pessoa do PIN / do aviso |
| `plt_fn_aviso_entrega_achar` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_aviso_entrega_anotar` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_aviso_entrega_clientes` | admin | `configuracoes.mensagens_entrega.gerir` | livre |
| `plt_fn_aviso_entrega_config` | admin | `configuracoes.mensagens_entrega.gerir` | livre |
| `plt_fn_aviso_entrega_falha_whatsapp` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_aviso_entrega_fim_rodada` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_aviso_entrega_para_encerrar` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_aviso_entrega_preparar` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_aviso_entrega_responder` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_aviso_entrega_salvar` | admin | `configuracoes.mensagens_entrega.gerir` | livre |
| `plt_fn_avisos` | admin; público do aviso (admin, liderança, logística, PCP); nível; super admin | `configuracoes.avisos.dos_outros` ou `avisos.sistema` | time (abaixo), a pessoa do PIN / do aviso |
| `plt_fn_avulso_concluir` | quem edita o card (admin, logística, líder do setor; no avulso, criador e responsáveis); setor da pessoa (ou admin); pelo PIN, setor ou "pode ajudar"; logística só olha | `producao.avulso.concluir` | card que alcança, a pessoa do PIN / do aviso |
| `plt_fn_avulso_criar` | admin, logística ou líder | — |  |
| `plt_fn_avulso_lancar` | logística (admin, nível logística ou setor de entrada/fim de linha); quem edita o card (admin, logística, líder do setor; no avulso, criador e responsáveis) | `producao.avulso.lancar` ou `producao.avulso.lancar_todos` | card que alcança |
| `plt_fn_avulsos` | admin, logística ou líder | — |  |
| `plt_fn_busca_cards` | admin; logística (admin, nível logística ou setor de entrada/fim de linha); setores da pessoa | `producao.quadro.ver_todos` ou `producao.quadro.ver` | livre |
| `plt_fn_busca_fora_avisar` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_caminhoes_abertura` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_campo_arquivar` | admin | `configuracoes.campos.gerir` | livre |
| `plt_fn_campo_definir` | admin; logística (admin, nível logística ou setor de entrada/fim de linha); quem edita o card (admin, logística, líder do setor; no avulso, criador e responsáveis) | `producao.card.editar` ou `pedidos.campos.preencher` | card que alcança |
| `plt_fn_campo_excluir` | admin | `configuracoes.campos.gerir` | livre |
| `plt_fn_campo_salvar` | admin | `configuracoes.campos.gerir` | livre |
| `plt_fn_card_auxiliar` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_card_capa` | quem vê o card ou a equipe da rota; setor da pessoa (ou admin); pelo PIN, setor ou "pode ajudar"; logística só olha | `producao.card.capa` | a pessoa do PIN / do aviso |
| `plt_fn_card_comentar` | quem vê o card ou a equipe da rota; setor da pessoa (ou admin); pelo PIN, setor ou "pode ajudar"; logística só olha | `producao.card.comentar` | a pessoa do PIN / do aviso |
| `plt_fn_card_editar` | quem edita o card (admin, logística, líder do setor; no avulso, criador e responsáveis) | `producao.card.editar` | card que alcança |
| `plt_fn_card_esquecido_responder` | setor da pessoa (ou admin); pelo PIN, setor ou "pode ajudar"; logística só olha; nível; marca de líder | `producao.card.pausar_outros` | onde é gestor |
| `plt_fn_card_etiqueta` | quem edita o card (admin, logística, líder do setor; no avulso, criador e responsáveis) | `producao.card.etiquetar` | card que alcança |
| `plt_fn_card_historico` | setor, executor, participante, logística ou admin; nível | — |  |
| `plt_fn_card_janela` | admin; logística (admin, nível logística ou setor de entrada/fim de linha); líder do setor; quem edita o card (admin, logística, líder do setor; no avulso, criador e responsáveis); quem vê o card ou a equipe da rota; admin, logística ou quem edita; setores da pessoa | `producao.card.pausar_outros` ou `producao.setor.qualquer` ou `producao.card.editar_todos` ou `producao.card.editar` ou `producao.card.responsavel` ou `producao.avulso.concluir` ou `producao.anexo.enviar` ou `producao.anexo.ver_tirado` | setores da pessoa, onde é gestor, card que alcança |
| `plt_fn_card_mensagem_apagar` | quem vê o card ou a equipe da rota | `producao.card.mensagem_propria` | livre |
| `plt_fn_card_mensagem_editar` | quem vê o card ou a equipe da rota | `producao.card.mensagem_propria` | livre |
| `plt_fn_card_mensagem_versoes` | admin; quem vê o card ou a equipe da rota | `producao.card.mensagem_historico` | livre |
| `plt_fn_card_mensagens` | admin; quem vê o card ou a equipe da rota | `producao.card.mensagem_historico` | livre |
| `plt_fn_card_mover_para_fila` | admin; admin ou líder (fora da logística); setores da pessoa | — | setores da pessoa |
| `plt_fn_card_parar` | setor da pessoa (ou admin); pelo PIN, setor ou "pode ajudar"; logística só olha | — |  |
| `plt_fn_card_pausar` | setor da pessoa (ou admin); pelo PIN, setor ou "pode ajudar"; logística só olha | — |  |
| `plt_fn_card_prioridade` | admin, logística ou quem edita | — |  |
| `plt_fn_card_responsavel` | quem edita o card (admin, logística, líder do setor; no avulso, criador e responsáveis) | `producao.card.responsavel` | card que alcança |
| `plt_fn_card_responsavel_setor` | admin; logística (admin, nível logística ou setor de entrada/fim de linha); líder do setor; nível; "pode ajudar" | `producao.card.responsavel` ou `producao.card.editar_todos` ou `producao.card.executar` ou `producao.setor.qualquer` ou `producao.auxiliar` | onde é gestor, a pessoa do PIN / do aviso |
| `plt_fn_card_retomar` | setor da pessoa (ou admin); pelo PIN, setor ou "pode ajudar"; logística só olha | — |  |
| `plt_fn_card_voltar_pcp` | admin | `producao.card.voltar_pcp` | livre |
| `plt_fn_card_voltar_pcp_previa` | admin | `producao.card.voltar_pcp` | livre |
| `plt_fn_cards_pedido_pcp` | admin; setores da pessoa | `pcp.quadro.ver` | livre |
| `plt_fn_cargo_arquivar` | *nova* | — |  |
| `plt_fn_cargo_salvar` | *nova* | `configuracoes.permissoes.ajustar` | livre |
| `plt_fn_cargos` | *nova* | `configuracoes.cargos.ver` ou `configuracoes.cargos.gerir` | livre |
| `plt_fn_chat_abrir_particular` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_chat_adicionar_membros` | administrador do grupo ou admin | — |  |
| `plt_fn_chat_apagar` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_chat_apagar_da_lista` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_chat_apagar_v2` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_chat_buscar` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_chat_cancelar_evento` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_chat_chamada_aviso` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_chat_chamada_encerrar` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_chat_chamada_entrar` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_chat_chamada_iniciar` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_chat_chamada_recusar` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_chat_chamadas` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_chat_ciencias` | administrador do grupo ou admin | — |  |
| `plt_fn_chat_ciente` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_chat_config` | admin | `configuracoes.chat.gerir` | livre |
| `plt_fn_chat_conversas` | administrador do grupo ou admin; nível | — |  |
| `plt_fn_chat_conversas_v2` | super admin; administrador do grupo ou admin; nível | `chat.grupos_excluidos.ver` | livre |
| `plt_fn_chat_criar_canal` | admin ou líder; nível | `chat.grupo.criar_sempre` | livre |
| `plt_fn_chat_criar_canal_avisos` | admin; nível | `chat.canal_avisos.criar` | livre |
| `plt_fn_chat_criar_grupo` | nível | `chat.grupo.criar` ou `chat.grupo.criar_sempre` | livre |
| `plt_fn_chat_dados_conversa` | admin; administrador do grupo ou admin; nível | `chat.canal_avisos.criar` | livre |
| `plt_fn_chat_definir_config` | admin | `configuracoes.chat.gerir` | livre |
| `plt_fn_chat_definir_escritor` | admin; nível | `chat.canal_avisos.criar` | livre |
| `plt_fn_chat_definir_papel` | administrador do grupo ou admin; nível | — |  |
| `plt_fn_chat_editar` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_chat_editar_conversa` | admin; administrador do grupo ou admin; nível | `chat.canal_avisos.criar` | livre |
| `plt_fn_chat_editar_evento` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_chat_encaminhar` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_chat_encerrar_enquete` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_chat_entrar` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_chat_enviar` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_chat_enviar_v2` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_chat_espaco` | admin | `configuracoes.espaco.ver` | livre |
| `plt_fn_chat_excluir_grupo` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_chat_explorar` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_chat_favoritar` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_chat_favoritas` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_chat_favoritas_conversa` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_chat_figurinha_acao` | admin | `chat.figurinhas.empresa` | livre |
| `plt_fn_chat_figurinha_importar` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_chat_figurinha_pacote` | admin | `chat.figurinhas.empresa` | livre |
| `plt_fn_chat_figurinhas_abrir` | admin | `chat.figurinhas.empresa` | livre |
| `plt_fn_chat_figurinhas_do_pacote` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_chat_figurinhas_minhas` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_chat_figurinhas_orfas_tirar` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_chat_fixar_mensagem` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_chat_gravacao_codigo_conferir` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_chat_gravacao_codigo_estado` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_chat_gravacao_codigo_pedir` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_chat_gravacao_concluir` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_chat_gravacao_config` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_chat_gravacao_config_salvar` | admin | `configuracoes.chat.gerir` | livre |
| `plt_fn_chat_gravacao_dados` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_chat_gravacao_falhar` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_chat_gravacao_iniciar` | só "pessoa ativa logada" (ou nenhuma) | `chat.gravar` | a pessoa do PIN / do aviso |
| `plt_fn_chat_gravacao_parar` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_chat_gravacao_sessao` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_chat_gravacoes` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_chat_leitores` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_chat_lembrar_ciencia` | administrador do grupo ou admin | — |  |
| `plt_fn_chat_marcar_lida` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_chat_marcar_ouvido` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_chat_membros` | nível | — |  |
| `plt_fn_chat_membros_v2` | nível | — |  |
| `plt_fn_chat_mensagens` | admin | `chat.mensagem.historico` | livre |
| `plt_fn_chat_mensagens_v2` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_chat_midia` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_chat_minhas_chamadas` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_chat_orfaos` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_chat_orfaos_registrar` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_chat_ouvintes` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_chat_preferir` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_chat_push_assinar` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_chat_push_cancelar` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_chat_push_chamada` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_chat_push_mensagem` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_chat_push_meus` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_chat_push_resultado` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_chat_reacoes` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_chat_reagir` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_chat_recurso_desligar` | admin | `configuracoes.chat.gerir` | livre |
| `plt_fn_chat_recurso_ligar` | nível | `configuracoes.chat.gerir` | a pessoa do PIN / do aviso |
| `plt_fn_chat_remover_membro` | administrador do grupo ou admin | — |  |
| `plt_fn_chat_renomear_canal` | administrador do grupo ou admin | — |  |
| `plt_fn_chat_responder_evento` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_chat_sair` | nível | — |  |
| `plt_fn_chat_vazia_dados` | super admin; nível | `chat.grupos_excluidos.ver` | livre |
| `plt_fn_chat_vazia_mensagens` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_chat_vazia_midia` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_chat_versoes` | admin | `chat.mensagem.historico` | livre |
| `plt_fn_chat_votar` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_chat_votos` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_concluir_producao` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_danificados` | logística (admin, nível logística ou setor de entrada/fim de linha) | `logistica.danificados.ver` | livre |
| `plt_fn_dash_agora` | setores em que é líder (admin: todos) | `dashboards.visao_do_dia.ver` | onde é gestor |
| `plt_fn_dash_danificados_abertos` | setores em que é líder (admin: todos) | `dashboards.qualidade.ver` ou `dashboards.visao_do_dia.ver` | onde é gestor |
| `plt_fn_dash_danificados_dia` | setores em que é líder (admin: todos) | `dashboards.visao_do_dia.ver` | onde é gestor |
| `plt_fn_dash_dia` | setores em que é líder (admin: todos) | `dashboards.visao_do_dia.ver` | onde é gestor |
| `plt_fn_dash_estoque` | setores em que é líder (admin: todos) | `dashboards.visao_do_dia.ver` | onde é gestor |
| `plt_fn_dash_execucoes` | setores em que é líder (admin: todos); nível | `dashboards.pessoas.ver` | onde é gestor |
| `plt_fn_dash_fim_de_linha` | setores em que é líder (admin: todos) | `dashboards.visao_do_dia.ver` | onde é gestor |
| `plt_fn_dash_motivos` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_dash_motivos_detalhe` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_dash_pcp_dia` | setores em que é líder (admin: todos) | `dashboards.visao_do_dia.ver` | onde é gestor |
| `plt_fn_dash_pessoas_abertura` | só "pessoa ativa logada" (ou nenhuma) | `dashboards.pessoas.ver` | livre |
| `plt_fn_dash_producao_hora` | setores em que é líder (admin: todos) | `dashboards.visao_do_dia.ver` | onde é gestor |
| `plt_fn_dash_qualidade` | setores em que é líder (admin: todos) | `dashboards.qualidade.ver` | onde é gestor |
| `plt_fn_dash_qualidade_abertura` | só "pessoa ativa logada" (ou nenhuma) | `dashboards.qualidade.ver` | livre |
| `plt_fn_dash_tempos_item` | setores em que é líder (admin: todos) | `dashboards.visao_do_dia.ver` ou `dashboards.pessoas.ver` | onde é gestor |
| `plt_fn_dash_tempos_pessoa` | setores em que é líder (admin: todos) | `dashboards.pessoas.ver` | onde é gestor |
| `plt_fn_dash_tempos_setor` | setores em que é líder (admin: todos) | `dashboards.visao_do_dia.ver` ou `dashboards.pessoas.ver` | onde é gestor |
| `plt_fn_dash_tendencia_semanas` | setores em que é líder (admin: todos) | `dashboards.visao_do_dia.ver` | onde é gestor |
| `plt_fn_dash_visao_do_dia` | só "pessoa ativa logada" (ou nenhuma) | `dashboards.visao_do_dia.ver` | livre |
| `plt_fn_definir_id_producao` | logística (admin, nível logística ou setor de entrada/fim de linha) | `pcp.producao.definir_id` | livre |
| `plt_fn_definir_limite_execucoes` | admin; líder do setor | `configuracoes.setores.limite` | onde é gestor |
| `plt_fn_definir_nascimento` | admin | `configuracoes.equipe.nascimento` | time (abaixo) |
| `plt_fn_desarquivar_card` | admin | `producao.card.desarquivar` | livre |
| `plt_fn_desarquivar_usuario` | admin | `configuracoes.equipe.arquivar` | time (abaixo) |
| `plt_fn_desprogramar_entrega` | logística (admin, nível logística ou setor de entrada/fim de linha) | `rotas.programacao.desprogramar` | livre |
| `plt_fn_destino_decidir` | logística (admin, nível logística ou setor de entrada/fim de linha) | `logistica.destino.decidir` | livre |
| `plt_fn_destino_pendentes` | logística (admin, nível logística ou setor de entrada/fim de linha) | `logistica.destino.decidir` | livre |
| `plt_fn_devolucao_decidir` | logística (admin, nível logística ou setor de entrada/fim de linha) | `logistica.devolucao.decidir` | livre |
| `plt_fn_devolucao_detalhe` | logística (admin, nível logística ou setor de entrada/fim de linha) | `logistica.devolucao.ver` | livre |
| `plt_fn_devolucao_realocar_opcoes` | logística (admin, nível logística ou setor de entrada/fim de linha) | `logistica.devolucao.decidir` | livre |
| `plt_fn_devolucoes` | logística (admin, nível logística ou setor de entrada/fim de linha) | `logistica.devolucao.ver` | livre |
| `plt_fn_disparo_corrigir_nome` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_disparo_pedidos` | módulo | `comercial.listas.ver` | livre |
| `plt_fn_entrega_corrigir_dia` | admin | `rotas.entrega.corrigir_dia` | livre |
| `plt_fn_entrega_desfazer` | admin; logística ou equipe da rota | `rotas.entrega.desfazer_antiga` ou `rotas.entrega.desfazer` | entrega que alcança |
| `plt_fn_entrega_nao_realizada` | logística (admin, nível logística ou setor de entrada/fim de linha); logística ou equipe da rota | `rotas.entrega.nao_realizada` | entrega que alcança |
| `plt_fn_entrega_parcial` | logística (admin, nível logística ou setor de entrada/fim de linha); logística ou equipe da rota | `rotas.entrega.parcial` ou `rotas.entrega.confirmar` | entrega que alcança |
| `plt_fn_entrega_parcial_abrir` | logística (admin, nível logística ou setor de entrada/fim de linha); logística ou equipe da rota | `rotas.entrega.parcial` ou `rotas.entrega.confirmar` | entrega que alcança |
| `plt_fn_entrega_parcial_previa` | logística (admin, nível logística ou setor de entrada/fim de linha) | `rotas.entrega.parcial_revogar` | livre |
| `plt_fn_entrega_parcial_revogar` | logística (admin, nível logística ou setor de entrada/fim de linha) | `rotas.entrega.parcial_revogar` | livre |
| `plt_fn_entrega_pecas` | logística ou equipe da rota | — | entrega que alcança |
| `plt_fn_entregadores` | logística (admin, nível logística ou setor de entrada/fim de linha); módulos | `rotas.rota.equipe` ou `rotas.entregas_do_dia.ver_minhas` | a pessoa do PIN / do aviso |
| `plt_fn_entregas_do_dia` | logística (admin, nível logística ou setor de entrada/fim de linha); entregador | `rotas.entregas_do_dia.ver` ou `rotas.entregas_do_dia.ver_minhas` | livre |
| `plt_fn_entregas_parciais` | logística (admin, nível logística ou setor de entrada/fim de linha) | `rotas.entrega.parcial_ver` | livre |
| `plt_fn_equipe_abertura` | nível; super admin; módulos; marca de líder; "pode ajudar" | `configuracoes.equipe.ver` ou `configuracoes.equipe.cadastrar` ou `configuracoes.equipe.vinculos` | onde é gestor, time (abaixo) |
| `plt_fn_equipe_autorizar` | *nova* | `configuracoes.equipe.cadastrar` ou `configuracoes.equipe.editar` ou `configuracoes.equipe.pin` ou `configuracoes.setores.pin` ou `producao.quadro.espiar_pin` ou `producao.setor.qualquer` | onde é gestor, time (abaixo) |
| `plt_fn_equipe_definir` | logística (admin, nível logística ou setor de entrada/fim de linha); entregador | `rotas.rota.equipe` ou `rotas.entregas_do_dia.ver_minhas` | a pessoa do PIN / do aviso |
| `plt_fn_espiao_abrir` | *nova* | `super.espiao` | livre |
| `plt_fn_espiao_conta_registrar` | *nova* | — |  |
| `plt_fn_espiao_convidar` | *nova* | `super.convidados` | livre |
| `plt_fn_espiao_copiar` | *nova* | `producao.quadro.ver` ou `producao.quadro.ver_todos` | livre |
| `plt_fn_espiao_encerrar` | *nova* | — |  |
| `plt_fn_espiao_entrar` | *nova* | `super.espiao` | livre |
| `plt_fn_espiao_testes` | *nova* | `super.espiao` | livre |
| `plt_fn_espiao_voltar` | *nova* | — |  |
| `plt_fn_estoque` | logística (admin, nível logística ou setor de entrada/fim de linha) | `logistica.estoque.ver` | livre |
| `plt_fn_estoque_baixar_personalizada` | logística (admin, nível logística ou setor de entrada/fim de linha) | `logistica.estoque.movimentar` | livre |
| `plt_fn_estoque_config` | logística (admin, nível logística ou setor de entrada/fim de linha) | `logistica.estoque.ver` | livre |
| `plt_fn_estoque_configuracoes` | logística (admin, nível logística ou setor de entrada/fim de linha) | `logistica.estoque.ver` ou `configuracoes.estoque.gerir` | livre |
| `plt_fn_estoque_definir_cobertura` | logística (admin, nível logística ou setor de entrada/fim de linha) | `logistica.estoque.cobertura` | livre |
| `plt_fn_estoque_definir_corte` | admin | `configuracoes.estoque.gerir` | livre |
| `plt_fn_estoque_definir_imagem` | logística (admin, nível logística ou setor de entrada/fim de linha) | `logistica.estoque.imagem` | livre |
| `plt_fn_estoque_definir_minimo` | logística (admin, nível logística ou setor de entrada/fim de linha) | `logistica.estoque.minimos` | livre |
| `plt_fn_estoque_definir_top_x` | logística (admin, nível logística ou setor de entrada/fim de linha) | `logistica.estoque.minimos` | livre |
| `plt_fn_estoque_lancar_reposicao` | logística (admin, nível logística ou setor de entrada/fim de linha) | `logistica.estoque.repor` | livre |
| `plt_fn_estoque_minimo_automatico` | logística (admin, nível logística ou setor de entrada/fim de linha) | `logistica.estoque.minimos` | livre |
| `plt_fn_estoque_movimentar` | logística (admin, nível logística ou setor de entrada/fim de linha) | `logistica.estoque.movimentar` | livre |
| `plt_fn_estoque_personalizadas` | logística (admin, nível logística ou setor de entrada/fim de linha) | `logistica.estoque.ver` | livre |
| `plt_fn_estoque_produtos` | logística (admin, nível logística ou setor de entrada/fim de linha) | `logistica.estoque.ver` | livre |
| `plt_fn_estoque_reposicao_desligar` | admin | `configuracoes.estoque.gerir` | livre |
| `plt_fn_estoque_reposicao_ligar` | admin | `configuracoes.estoque.gerir` | livre |
| `plt_fn_estoque_reposicao_situacao` | logística (admin, nível logística ou setor de entrada/fim de linha) | `logistica.estoque.ver` ou `configuracoes.estoque.gerir` | livre |
| `plt_fn_estoque_resumo` | logística (admin, nível logística ou setor de entrada/fim de linha) | `logistica.estoque.ver` | livre |
| `plt_fn_estornar_evento` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_etiqueta_arquivar` | admin | `configuracoes.etiquetas.gerir` | livre |
| `plt_fn_etiqueta_excluir` | admin | `configuracoes.etiquetas.gerir` | livre |
| `plt_fn_etiqueta_salvar` | admin; líder de algum setor | `configuracoes.etiquetas.criar` ou `configuracoes.etiquetas.gerir` | livre |
| `plt_fn_excluir_usuario` | admin | `configuracoes.equipe.excluir` | time (abaixo) |
| `plt_fn_expedicao` | logística (admin, nível logística ou setor de entrada/fim de linha) | `logistica.expedicao.ver` | livre |
| `plt_fn_expedicao_kanban` | logística (admin, nível logística ou setor de entrada/fim de linha) | `logistica.expedicao.ver` | livre |
| `plt_fn_foto_tiny_definir` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_foto_tiny_falhou` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_fotos_tiny_conferir` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_fotos_tiny_pendentes` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_geo_marcar` | logística (admin, nível logística ou setor de entrada/fim de linha) | `rotas.mapa.marcar` ou `pedidos.endereco.editar` | livre |
| `plt_fn_lancar_rotas` | logística (admin, nível logística ou setor de entrada/fim de linha) | `rotas.rota.lancar` ou `pcp.pedido.ajustar` | livre |
| `plt_fn_ler_nascimento` | admin | `configuracoes.equipe.nascimento` | time (abaixo) |
| `plt_fn_liberar_peca` | logística (admin, nível logística ou setor de entrada/fim de linha) | `logistica.peca.liberar` | livre |
| `plt_fn_liberar_peca_destino` | logística (admin, nível logística ou setor de entrada/fim de linha) | `logistica.peca.liberar` | livre |
| `plt_fn_linha_tempo_card` | quem vê o card ou a equipe da rota | — |  |
| `plt_fn_lote_soltar` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_medicoes_web_resumo` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_medir_tela` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_metas_painel` | admin; líder do setor; setores da pessoa | `dashboards.metas.ver_todas` ou `dashboards.metas.gerir` | onde é gestor |
| `plt_fn_meu_desempenho` | só "pessoa ativa logada" (ou nenhuma) | `dashboards.meu_desempenho.ver` | livre |
| `plt_fn_meu_desempenho_abertura` | só "pessoa ativa logada" (ou nenhuma) | `dashboards.meu_desempenho.ver` | livre |
| `plt_fn_meu_perfil` | *nova* | — |  |
| `plt_fn_meu_tempo_dias` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_meu_tempo_tarefas` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_meu_trabalho` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_minhas_execucoes` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_modo_tv` | admin; Modo TV | `modos.tv.abrir` | livre |
| `plt_fn_montar_juntos` | setor da pessoa (ou admin); pelo PIN, setor ou "pode ajudar"; logística só olha | `producao.card.montar_juntos` | a pessoa do PIN / do aviso |
| `plt_fn_motivo_salvar` | admin | `configuracoes.motivos.gerir` | livre |
| `plt_fn_motivos` | admin | `configuracoes.motivos.gerir` | livre |
| `plt_fn_motivos_config` | admin | `configuracoes.motivos.gerir` | livre |
| `plt_fn_mover_card` | admin; setores da pessoa; nível | `producao.card.mover` ou `producao.pin.mover_logistica` ou `producao.setor.qualquer` | setores da pessoa, a pessoa do PIN / do aviso |
| `plt_fn_ordenar_rota` | logística (admin, nível logística ou setor de entrada/fim de linha) | `rotas.rota.montar` | livre |
| `plt_fn_parada_avulsa_concluir` | logística (admin, nível logística ou setor de entrada/fim de linha) | `rotas.parada.concluir` | livre |
| `plt_fn_parada_avulsa_remover` | logística (admin, nível logística ou setor de entrada/fim de linha) | `rotas.parada.remover` | livre |
| `plt_fn_parada_avulsa_salvar` | logística (admin, nível logística ou setor de entrada/fim de linha) | `rotas.parada.salvar` ou `rotas.rota.montar` | livre |
| `plt_fn_paradas_avulsas` | logística (admin, nível logística ou setor de entrada/fim de linha) | `rotas.programacao.ver` ou `rotas.entregas.ver` ou `rotas.entregas_do_dia.ver` | livre |
| `plt_fn_pcp_ajustar_pedidos` | super admin | `pcp.pedido.ajustar` | livre |
| `plt_fn_pcp_aviso` | logística (admin, nível logística ou setor de entrada/fim de linha) | `pcp.avisos.resolver` ou `pcp.quadro.ver` | livre |
| `plt_fn_pcp_aviso_resolver` | logística (admin, nível logística ou setor de entrada/fim de linha) | `pcp.avisos.resolver` | livre |
| `plt_fn_pcp_cancelados` | logística (admin, nível logística ou setor de entrada/fim de linha) | `pcp.quadro.ver` ou `pedidos.cancelados.ver` | livre |
| `plt_fn_pcp_cancelar` | logística (admin, nível logística ou setor de entrada/fim de linha) | `pcp.pedido.cancelar` | livre |
| `plt_fn_pcp_devolver` | logística (admin, nível logística ou setor de entrada/fim de linha) | `pcp.pedido.devolver` | livre |
| `plt_fn_pcp_incluir_lista` | logística (admin, nível logística ou setor de entrada/fim de linha) | `pcp.pedido.incluir` | livre |
| `plt_fn_pcp_liberacao` | logística (admin, nível logística ou setor de entrada/fim de linha) | `pcp.quadro.ver` ou `pcp.pedido.liberar` | livre |
| `plt_fn_pcp_liberar` | logística (admin, nível logística ou setor de entrada/fim de linha) | `pcp.pedido.liberar` ou `pcp.pedido.liberar_parcial` | livre |
| `plt_fn_pcp_ocultar` | logística (admin, nível logística ou setor de entrada/fim de linha) | `pcp.pedido.ocultar` ou `pcp.pedido.remover` | livre |
| `plt_fn_pcp_ocultos` | logística (admin, nível logística ou setor de entrada/fim de linha) | `pcp.quadro.ver` | livre |
| `plt_fn_pcp_ocultos_dias` | admin | `configuracoes.pcp.prazo_ocultos` | livre |
| `plt_fn_pcp_pedido_detalhe` | logística (admin, nível logística ou setor de entrada/fim de linha) | `pedidos.todos.ver` ou `pcp.quadro.ver` ou `logistica.expedicao.ver` ou `rotas.entregas.ver` ou `rotas.programacao.ver` | livre |
| `plt_fn_pcp_quadro` | admin; setores da pessoa | `pcp.quadro.ver` | livre |
| `plt_fn_pcp_remover` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_pcp_saida_previa` | logística (admin, nível logística ou setor de entrada/fim de linha) | `pcp.pedido.ocultar` ou `pcp.pedido.cancelar` ou `pcp.pedido.remover` | livre |
| `plt_fn_pcp_standby` | quem edita o card (admin, logística, líder do setor; no avulso, criador e responsáveis) | `pcp.pedido.standby` ou `logistica.peca.liberar` | card que alcança |
| `plt_fn_pcp_standby_sair` | quem edita o card (admin, logística, líder do setor; no avulso, criador e responsáveis) | `pcp.pedido.standby` | card que alcança |
| `plt_fn_pcp_todos_pedidos` | logística (admin, nível logística ou setor de entrada/fim de linha) | `pcp.quadro.ver` | livre |
| `plt_fn_peca_cancelada_recuperar` | admin | `producao.card.recuperar` | livre |
| `plt_fn_pedido_data_entrega` | logística (admin, nível logística ou setor de entrada/fim de linha) | `pedidos.entrega.mudar_data` | livre |
| `plt_fn_pedido_devolver` | logística (admin, nível logística ou setor de entrada/fim de linha) | `pedidos.pedido.devolver` | livre |
| `plt_fn_pedido_endereco` | admin; logística (admin, nível logística ou setor de entrada/fim de linha) | `pedidos.endereco.editar` ou `pedidos.endereco.editar_entregue` | livre |
| `plt_fn_pedido_endereco_restaurar` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_pedido_endereco_salvar` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_pedido_itens_kanban` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_pedido_producao` | logística (admin, nível logística ou setor de entrada/fim de linha) | `pedidos.todos.ver` ou `pcp.quadro.ver` ou `logistica.expedicao.ver` ou `rotas.entregas.ver` ou `rotas.programacao.ver` | livre |
| `plt_fn_pedido_tiny` | logística (admin, nível logística ou setor de entrada/fim de linha) | `pedidos.tiny.ver` | livre |
| `plt_fn_pedido_unidades` | logística (admin, nível logística ou setor de entrada/fim de linha) | `pedidos.todos.ver` ou `pcp.quadro.ver` ou `logistica.expedicao.ver` ou `rotas.entregas.ver` ou `rotas.programacao.ver` | livre |
| `plt_fn_pedido_voltar_pcp` | logística (admin, nível logística ou setor de entrada/fim de linha) | `pedidos.pedido.voltar_pcp` | livre |
| `plt_fn_pedidos_aguardo` | logística (admin, nível logística ou setor de entrada/fim de linha) | `logistica.expedicao.ver` | livre |
| `plt_fn_pedidos_cancelados` | logística (admin, nível logística ou setor de entrada/fim de linha) | `pedidos.cancelados.ver` | livre |
| `plt_fn_pedidos_kanban` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_pedidos_lista` | logística (admin, nível logística ou setor de entrada/fim de linha) | `pedidos.todos.ver` | livre |
| `plt_fn_pedidos_pagina` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_pessoa_ajustar` | *nova* | `configuracoes.permissoes.ajustar` | time (abaixo) |
| `plt_fn_pessoa_cargo` | *nova* | `configuracoes.permissoes.ajustar` ou `configuracoes.equipe.editar` | time (abaixo) |
| `plt_fn_pessoa_entrar` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_pessoa_pausar` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_pessoa_permissoes` | *nova* | `configuracoes.permissoes.ajustar` | time (abaixo) |
| `plt_fn_pessoa_sair` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_produto_definir_tipo` | admin | `configuracoes.produtos.gerir` | livre |
| `plt_fn_produto_estrutura` | admin | `configuracoes.produtos.gerir` | livre |
| `plt_fn_produtos_classificacao` | admin | `configuracoes.produtos.gerir` | livre |
| `plt_fn_produtos_reservados` | logística (admin, nível logística ou setor de entrada/fim de linha) | `logistica.estoque.ver` | livre |
| `plt_fn_produtos_unidades` | admin | `configuracoes.produtos.gerir` | livre |
| `plt_fn_programacao` | logística (admin, nível logística ou setor de entrada/fim de linha) | `rotas.programacao.ver` | livre |
| `plt_fn_programacao_candidatos` | logística (admin, nível logística ou setor de entrada/fim de linha) | `rotas.programacao.ver` | livre |
| `plt_fn_programacao_detalhe` | logística (admin, nível logística ou setor de entrada/fim de linha) | `rotas.programacao.ver` | livre |
| `plt_fn_programacao_nao_avisar` | logística (admin, nível logística ou setor de entrada/fim de linha) | `rotas.programacao.programar` | livre |
| `plt_fn_programadas` | logística (admin, nível logística ou setor de entrada/fim de linha) | `rotas.programacao.ver` ou `rotas.entregas.ver` ou `rotas.entregas_do_dia.ver` | livre |
| `plt_fn_programar_entrega` | logística (admin, nível logística ou setor de entrada/fim de linha) | `rotas.programacao.programar` ou `rotas.rota.montar` | livre |
| `plt_fn_programar_rota` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_programar_rota_paradas` | logística (admin, nível logística ou setor de entrada/fim de linha) | `rotas.rota.montar` | livre |
| `plt_fn_quadro_coluna` | setor da pessoa, logística ou admin | — |  |
| `plt_fn_quadro_setor` | setor da pessoa, logística ou admin | — |  |
| `plt_fn_registrar_entrega` | logística ou equipe da rota | — | entrega que alcança |
| `plt_fn_registrar_log` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_registrar_parecer` | admin; setores da pessoa; nível | `producao.qualidade.parecer` ou `producao.setor.qualquer` | setores da pessoa, a pessoa do PIN / do aviso |
| `plt_fn_regua_tempo` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_reposicao_unidades` | logística (admin, nível logística ou setor de entrada/fim de linha) | `logistica.estoque.ver` ou `pcp.quadro.ver` | livre |
| `plt_fn_reposicoes_resumo` | logística (admin, nível logística ou setor de entrada/fim de linha) | `logistica.estoque.ver` ou `pcp.quadro.ver` | livre |
| `plt_fn_resolver_danificado` | logística (admin, nível logística ou setor de entrada/fim de linha) | `logistica.danificados.resolver` | livre |
| `plt_fn_rota_ordenar` | logística (admin, nível logística ou setor de entrada/fim de linha) | `rotas.rota.montar` | entrega que alcança |
| `plt_fn_rota_sai_as` | logística (admin, nível logística ou setor de entrada/fim de linha) | `rotas.programacao.programar` | livre |
| `plt_fn_rotas` | logística (admin, nível logística ou setor de entrada/fim de linha) | `rotas.entregas.ver` | livre |
| `plt_fn_rotas_calendario` | logística (admin, nível logística ou setor de entrada/fim de linha) | `rotas.programacao.ver` | livre |
| `plt_fn_rotas_do_dia` | logística (admin, nível logística ou setor de entrada/fim de linha) | `rotas.programacao.ver` ou `rotas.entregas.ver` ou `rotas.entregas_do_dia.ver` | livre |
| `plt_fn_saude_hora` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_senha_conferir` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_senha_decidir` | admin; nível | `configuracoes.equipe.resetar_senha` ou `avisos.admin` | time (abaixo), a pessoa do PIN / do aviso |
| `plt_fn_senha_pedidos` | admin; nível | `configuracoes.equipe.resetar_senha` | livre |
| `plt_fn_senha_situacao` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_senha_solicitar` | nível | `avisos.admin` | a pessoa do PIN / do aviso |
| `plt_fn_senha_usado` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_servidor_pode` | *nova* | — | a pessoa do PIN / do aviso |
| `plt_fn_servidor_pode_sair` | *nova* | — | a pessoa do PIN / do aviso |
| `plt_fn_setor_auxiliar_todos` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_setor_qualidade_definir` | admin | `configuracoes.setores.qualidade` | livre |
| `plt_fn_soltar_card` | setor da pessoa (ou admin); pelo PIN, setor ou "pode ajudar"; logística só olha | — |  |
| `plt_fn_sugestao_aprovar` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_sugestao_criar` | só "pessoa ativa logada" (ou nenhuma) | `inicio.sugestoes.enviar` | livre |
| `plt_fn_sugestao_detalhe` | super admin | `inicio.sugestoes.mover` | livre |
| `plt_fn_sugestao_mover` | super admin | `inicio.sugestoes.mover` | livre |
| `plt_fn_sugestoes_alocacao` | logística (admin, nível logística ou setor de entrada/fim de linha) | `logistica.peca.alocar` ou `pcp.quadro.ver` ou `pcp.pedido.liberar` | livre |
| `plt_fn_sugestoes_quadro` | super admin | `inicio.sugestoes.mover` | livre |
| `plt_fn_tarefa_pausar` | admin | `inicio.afazeres.todos` | livre |
| `plt_fn_tempo_calendario` | admin | `configuracoes.tempo.regras` | livre |
| `plt_fn_tempo_config_salvar` | admin | `configuracoes.tempo.regras` | livre |
| `plt_fn_tempo_decidir` | admin; líder do setor | `configuracoes.tempo.decidir` | onde é gestor |
| `plt_fn_tempo_desligar_abertura` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_tempo_equipe` | admin; nível; "pode ajudar" | `configuracoes.tempo.regras` ou `producao.card.executar` ou `producao.auxiliar` | a pessoa do PIN / do aviso |
| `plt_fn_tempo_equipe_salvar` | admin; nível | `configuracoes.tempo.regras` | livre |
| `plt_fn_tempo_excecao_remover` | admin | `configuracoes.tempo.regras` | livre |
| `plt_fn_tempo_excecao_salvar` | admin | `configuracoes.tempo.regras` | livre |
| `plt_fn_tempo_expediente` | admin; nível | `configuracoes.tempo.regras` | livre |
| `plt_fn_tempo_expediente_salvar` | admin | `configuracoes.tempo.regras` | livre |
| `plt_fn_tempo_hora_extra_cancelar` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_tempo_hora_extra_salvar` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_tempo_horas_extras` | admin | `configuracoes.tempo.regras` | livre |
| `plt_fn_tempo_modelo_confirmar` | admin | `configuracoes.tempo.regras` | livre |
| `plt_fn_tempo_modelo_juntar` | admin | `configuracoes.tempo.regras` | livre |
| `plt_fn_tempo_modelo_separar` | admin | `configuracoes.tempo.regras` | livre |
| `plt_fn_tempo_modelos` | admin | `configuracoes.tempo.regras` | livre |
| `plt_fn_tempo_recalcular` | admin | `configuracoes.tempo.regras` | livre |
| `plt_fn_tempo_recalculos` | admin | `configuracoes.tempo.regras` | livre |
| `plt_fn_tempo_regras` | admin | `configuracoes.tempo.regras` | livre |
| `plt_fn_tempo_regras_salvar` | admin | `configuracoes.tempo.regras` | livre |
| `plt_fn_tempo_trello_decidir` | admin; líder do setor | `configuracoes.tempo.decidir` | onde é gestor |
| `plt_fn_tempo_trello_ligar` | admin | `configuracoes.tempo.regras` | livre |
| `plt_fn_tempo_trello_sem_modelo` | admin | `configuracoes.tempo.regras` | livre |
| `plt_fn_tempos_abertura` | conta só da TV | — |  |
| `plt_fn_tempos_conferir` | líder do setor/admin; senão a própria pessoa (com o módulo) | — |  |
| `plt_fn_tempos_dia` | líder do setor/admin; senão a própria pessoa (com o módulo); nível | — |  |
| `plt_fn_tempos_modelo_passagens` | líder do setor/admin; senão a própria pessoa (com o módulo) | — |  |
| `plt_fn_tempos_montadores` | líder do setor/admin; senão a própria pessoa (com o módulo); nível | — |  |
| `plt_fn_tempos_moveis` | líder do setor/admin; senão a própria pessoa (com o módulo); nível | — |  |
| `plt_fn_tempos_opcoes` | líder do setor/admin; senão a própria pessoa (com o módulo) | — |  |
| `plt_fn_tempos_painel` | admin; nível | `dashboards.tempos_painel.configurar` | livre |
| `plt_fn_tempos_painel_salvar` | admin | `dashboards.tempos_painel.configurar` | livre |
| `plt_fn_tempos_periodo` | líder do setor/admin; senão a própria pessoa (com o módulo) | — |  |
| `plt_fn_tempos_pessoa_detalhe` | admin ou líder; nível | `dashboards.tempos_pessoas.ver` | livre |
| `plt_fn_tempos_pessoas` | admin ou líder; nível | `dashboards.tempos_pessoas.ver` | livre |
| `plt_fn_tempos_procurar` | líder do setor/admin; senão a própria pessoa (com o módulo); nível | — |  |
| `plt_fn_tiny_aviso` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_tiny_carga` | super admin | `super.tiny` | livre |
| `plt_fn_tiny_carga_painel` | super admin | `super.tiny` | livre |
| `plt_fn_tiny_entrega_ligar` | super admin | `super.tiny` | livre |
| `plt_fn_tiny_entrega_reenviar` | super admin | `super.tiny` | livre |
| `plt_fn_tiny_entrega_situacao` | admin | `configuracoes.caminhoes.gerir` ou `super.tiny` | livre |
| `plt_fn_tiny_estoque_ajustado` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_tiny_estoque_aviso` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_tiny_estoque_desligar` | admin | `configuracoes.estoque.gerir` | livre |
| `plt_fn_tiny_estoque_leitura` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_tiny_estoque_ligar` | admin | `configuracoes.estoque.gerir` | livre |
| `plt_fn_tiny_estoque_proximos` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_tiny_estoque_situacao` | logística (admin, nível logística ou setor de entrada/fim de linha) | `logistica.estoque.ver` ou `configuracoes.estoque.gerir` | livre |
| `plt_fn_tiny_estoque_varrer` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_tiny_fabrica_autorizar_preparar` | super admin | `super.tiny` | livre |
| `plt_fn_tiny_fabrica_falha` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_tiny_fabrica_renovacao_reservar` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_tiny_fabrica_token_gravar` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_tiny_mudancas_ligar` | super admin | `super.tiny` | livre |
| `plt_fn_tiny_pedido_resultado` | nível | `avisos.admin` | a pessoa do PIN / do aviso |
| `plt_fn_tiny_reservas_presas` | logística (admin, nível logística ou setor de entrada/fim de linha) | `logistica.estoque.ver` ou `configuracoes.estoque.gerir` | livre |
| `plt_fn_tiny_token_ler` | só "pessoa ativa logada" (ou nenhuma) | — |  |
| `plt_fn_troca_avaliar` | logística (admin, nível logística ou setor de entrada/fim de linha) | `producao.card.trocar_pecas` | livre |
| `plt_fn_trocar_pecas` | logística (admin, nível logística ou setor de entrada/fim de linha) | `producao.card.trocar_pecas` | livre |
| `plt_fn_vinculo_buscar` | admin, logística ou líder | — |  |
