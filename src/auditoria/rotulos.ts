/**
 * A língua da AUDITORIA (SESSAO-29 · D-95): a trilha guarda códigos de ação
 * (`movimentacao_setor`, `entrou`…) e ids; aqui eles viram frases de gente —
 * o QUÊ, o ONDE e os detalhes. Códigos internos nunca aparecem na tela (D-27).
 */

/** O que cada ação quer dizer. Código desconhecido vira frase pelo humanizador. */
export const ROTULO_ACAO: Record<string, string> = {
  // entrar e sair
  entrou: 'Entrou na plataforma',
  saiu: 'Saiu da plataforma',
  senha_alterada: 'Trocou a senha',
  // telas
  navegacao: 'Abriu a tela',
  // cards e movimentações
  card_criado: 'Card criado',
  movimentacao_setor: 'Moveu o card de setor',
  movimentacao_etapa: 'Moveu o card de etapa',
  card_arquivado: 'Arquivou o card',
  delegacao: 'Delegou o card',
  estorno: 'Desfez um gesto (estorno)',
  pedido_lancado_rotas: 'Lançou o pedido para as ROTAS',
  // SESSAO-38 (D-169): o stand-by do pedido no PCP — o motivo vai no "por quê"
  pedido_standby_entrou: 'Pôs o pedido em stand-by',
  pedido_standby_saiu: 'Tirou o pedido do stand-by',
  // SESSAO-47: a volta ao PCP do pedido que o Tiny tinha levado adiante
  pedido_volta_pcp: 'Devolveu o pedido ao PCP mudando a situação no Tiny',
  pedido_volta_pcp_fim: 'O Tiny mudou a situação do pedido devolvido ao PCP',
  // SESSAO-48: cancelar a fabricação de verdade (mover para CANCELADO / NÃO ENCONTRADO),
  // o aviso e a remoção no PCP, e o destino da peça de pedido cancelado no Tiny
  fabricacao_cancelada: 'Cancelou a fabricação da peça (saiu da produção)',
  fabricacao_retomada: 'Retomou a fabricação da peça',
  pcp_aviso_resolvido: 'Viu a peça cancelada e mandou produzir de novo',
  pedido_removido_pcp: 'Ocultou o pedido do PCP',
  pedido_devolvido_pcp: 'Trouxe o pedido de volta ao PCP',
  destino_pendente: 'Peça de pedido cancelado esperando a decisão do destino',
  destino_decidido: 'Decidiu o destino da peça do pedido cancelado',
  // SESSAO-50 (bloco B): Cancelar e Ocultar no PCP; o excluído no Tiny vira fato
  pedido_cancelado_plataforma: 'Cancelou o pedido pela plataforma (e pediu ao Tiny)',
  card_oculto: 'Peça ocultada junto com o pedido',
  pedido_excluido_tiny: 'Pedido excluído no Tiny — saiu do PCP',
  pedido_reencontrado_tiny: 'O Tiny achou o pedido de novo',
  pcp_ocultos_dias: 'Mudou quantos dias o pedido oculto fica na lista',
  pedido_cancelamento_reenviado: 'Pediu de novo ao Tiny o cancelamento do pedido',
  // SESSAO-51: a entrega parcial que mantém ou limpa a produção e o revogar (bloco A);
  // a peça devolvida ao PCP e reaproveitada na liberação (bloco B)
  peca_retirada_entrega_parcial: 'Tirou a peça da produção (entrega parcial)',
  peca_volta_entrega_parcial: 'A peça voltou para a produção (revogar da entrega parcial)',
  entrega_parcial_decisao_revogada: 'Revogou a decisão da entrega parcial',
  card_voltou_pcp: 'Devolveu a peça ao PCP',
  peca_reaproveitada_pcp: 'Liberou de novo a mesma peça que tinha voltado ao PCP',
  // SESSAO-59: a troca de pedido entre duas peças iguais (um registro em cada peça)
  peca_trocada: 'Trocou o pedido de duas peças iguais',
  pedido_entregue: 'Registrou a entrega do pedido',
  unidade_desvinculada: 'A peça ficou sem pedido',
  peca_alocada: 'Usou uma peça do estoque no pedido',
  peca_vinculada: 'Usou no pedido uma peça sem dono que estava em produção',
  id_producao_definido: 'Definiu o ID de produção',
  // execução
  execucao_iniciada: 'Iniciou a execução',
  execucao_finalizada: 'Finalizou a execução',
  execucao_pausada: 'Pausou a execução',
  execucao_retomada: 'Retomou a execução',
  limite_execucoes_alterado: 'Mudou o limite de execuções do setor',
  qualidade_setor_alterada: 'Mudou o estado da peça pedido no setor',
  // qualidade
  qualidade_marcada: 'Marcou o estado da peça',
  qualidade_parecer: 'Deu o parecer de qualidade',
  divergencia_registrada: 'Registrou divergência de qualidade',
  // pedidos vindos do Tiny
  pedido_atualizado: 'Pedido alterado no Tiny',
  pedido_cancelado: 'Pedido cancelado no Tiny',
  pedido_excluido_no_tiny: 'Pedido excluído no Tiny (a conferência não o achou)',
  pedido_voltou_no_tiny: 'Pedido achado de novo no Tiny',
  // estoque
  peca_reservada: 'Peça do estoque reservada para uma venda',
  peca_reserva_desfeita: 'Reserva de peça desfeita',
  estoque_reserva_avaliada: 'Reserva da venda conferida',
  estoque_foto_definida: 'Trocou a foto do produto',
  estoque_foto_tiny: 'Foto do produto copiada do Tiny',
  estoque_foto_tiny_falhou: 'Não deu para copiar a foto do Tiny',
  estoque_minimo_alterado: 'Mudou o mínimo do produto',
  estoque_minimo_automatico: 'Voltou o mínimo para o automático',
  estoque_capacidade_alterada: 'Mudou a capacidade do galpão',
  estoque_sugestoes_aplicadas: 'Aplicou as sugestões de mínimo',
  estoque_top_x_alterado: 'Mudou o Top X',
  estoque_cobertura_alterada: 'Mudou a cobertura do mínimo',
  estoque_corte_alterado: 'Mudou o corte de pedido grande',
  estoque_contagem_conferida: 'Conferiu a contagem do estoque',
  estoque_reposicao_ligada: 'Ligou a reposição automática',
  estoque_reposicao_desligada: 'Desligou a reposição automática',
  estoque_reposicao_lancada: 'Lançou reposição para a produção',
  estoque_tiny_ligado: 'Ligou o sincronismo do estoque com o Tiny',
  estoque_tiny_desligado: 'Desligou o sincronismo do estoque com o Tiny',
  estoque_tiny_ajustado: 'Estoque ajustado no Tiny',
  estoque_tiny_falha: 'Não deu para ajustar o estoque no Tiny',
  produto_tipo_definido: 'Mudou o tipo do produto (móvel, insumo ou peça)',
  // ROTAS e caminhões
  entrega_programada: 'Programou a entrega',
  entrega_reprogramada: 'Reprogramou a entrega',
  programacao_removida: 'Tirou a entrega da programação',
  rota_ordem_salva: 'Salvou a ordem das paradas',
  caminhao_criado: 'Cadastrou um caminhão',
  caminhao_alterado: 'Alterou um caminhão',
  caminhao_arquivado: 'Arquivou um caminhão',
  caminhao_reativado: 'Reativou um caminhão',
  caminhao_excluido: 'Excluiu um caminhão',
  // devolução e ajuste (SESSAO-31)
  pedido_devolvido: 'Marcou o pedido como devolvido',
  devolucao_decidida: 'Decidiu a situação da peça devolvida',
  entrega_desfeita: 'Desfez a entrega',
  // SESSAO-47: o administrador corrigiu o dia em que a entrega aconteceu de fato
  entrega_dia_corrigido: 'Corrigiu o dia da entrega',
  ajuste_aberto: 'Mandou a peça para ajuste',
  ajuste_concluido: 'O ajuste da peça terminou',
  // card (SESSAO-31)
  avulso_concluido: 'Concluiu o card avulso',
  card_editado: 'Alterou o card',
  responsavel_adicionado: 'Pôs um responsável no card',
  responsavel_removido: 'Tirou um responsável do card',
  anexo_removido: 'Tirou um anexo do card',
  capa_escolhida: 'Escolheu a capa do card',
  capa_tirada: 'Removeu a capa do card',
  comentario_editado: 'Editou um comentário do card',
  comentario_apagado: 'Apagou um comentário do card',
  // tarefas e metas
  tarefa_criada: 'Criou uma tarefa',
  tarefa_atualizada: 'Alterou uma tarefa',
  tarefa_iniciada: 'Iniciou uma tarefa',
  tarefa_concluida: 'Concluiu uma tarefa',
  tarefa_reatribuida: 'Passou uma tarefa para outra pessoa',
  fila_prioridade_reordenada: 'Reordenou a fila de prioridade',
  meta_criada: 'Criou uma meta',
  meta_alterada: 'Alterou uma meta',
  meta_encerrada: 'Encerrou uma meta',
  // equipe e cadastro
  perfil_atualizado: 'Atualizou um cadastro',
  tema_alterado: 'Trocou o tema da plataforma',
  data_nascimento_alterada: 'Alterou a data de nascimento',
  usuario_arquivado: 'Arquivou uma pessoa',
  usuario_reativado: 'Reativou uma pessoa',
  usuario_excluido: 'Excluiu um cadastro',
  // chat (nunca o conteúdo das mensagens)
  chat_canal_criado: 'Criou um grupo no chat',
  chat_canal_renomeado: 'Renomeou um grupo do chat',
  chat_membro_adicionado: 'Pôs uma pessoa num grupo do chat',
  chat_membro_removido: 'Tirou uma pessoa de um grupo do chat',
  chat_escritor_definido: 'Mudou quem escreve nos avisos gerais',
  chat_aviso_publicado: 'Publicou num canal de avisos',
  // SESSAO-65 (grupos e canais de avisos)
  chat_conversa_editada: 'Mudou os dados de um grupo do chat',
  chat_papel_definido: 'Mudou quem administra ou publica num grupo do chat',
  chat_saiu: 'Saiu de um grupo do chat',
  chat_entrou: 'Entrou num grupo aberto do chat',
  chat_grupo_arquivado: 'Arquivou um grupo do chat',
  chat_canal_avisos_criado: 'Criou um canal de avisos',
  chat_config_alterada: 'Mudou quem cria grupos no chat',
  chat_ciencia_lembrada: 'Lembrou quem falta confirmar um aviso',
  // SESSAO-64: a gravação das chamadas (o destino vai no contexto; nada do conteúdo)
  // SESSAO-63/66: as chamadas e os avisos do sistema fechado
  chat_chamada_iniciada: 'Ligou pelo chat',
  chat_chamada_entrou: 'Atendeu ou entrou numa chamada do chat',
  chat_chamada_recusada: 'Recusou uma chamada do chat',
  chat_chamada_encerrada: 'Saiu ou encerrou uma chamada do chat',
  // SESSAO-85: o motivo de o microfone ou a câmera não ligar numa chamada
  chat_chamada_aparelho: 'Microfone ou câmera não ligou numa chamada',
  chat_push_ligado: 'Ligou os avisos do chat neste aparelho',
  chat_push_desligado: 'Desligou os avisos do chat num aparelho',
  chat_gravacao_iniciada: 'Começou a gravar uma chamada',
  chat_gravacao_parada: 'Parou de gravar uma chamada',
  chat_gravacao_concluida: 'Gravação de chamada enviada ao Drive',
  chat_gravacao_falhou: 'Gravação de chamada interrompida',
  chat_gravacao_config: 'Mudou a gravação das chamadas (e-mail padrão, e-mail de fora)',
  // avisos do sino
  notificacao_enviada: 'Aviso enviado no sino',
  // automações, etiquetas e campos customizados (SESSAO-27)
  automacao_executada: 'Uma automação rodou',
  automacao_criada: 'Criou uma automação',
  automacao_editada: 'Alterou uma automação',
  automacao_ligada: 'Ligou uma automação',
  automacao_desligada: 'Desligou uma automação',
  automacao_arquivada: 'Arquivou uma automação',
  automacao_reativada: 'Reativou uma automação',
  automacao_excluida: 'Excluiu uma automação',
  etiqueta_adicionada: 'Pôs uma etiqueta no card',
  etiqueta_removida: 'Tirou uma etiqueta do card',
  card_desarquivado: 'Trouxe o card de volta',
  pcp_pedidos_ajustados: 'Ajustou pedidos no PCP (super admin)',
  etiqueta_criada: 'Cadastrou uma etiqueta',
  etiqueta_editada: 'Alterou uma etiqueta',
  etiqueta_arquivada: 'Arquivou uma etiqueta',
  etiqueta_reativada: 'Reativou uma etiqueta',
  etiqueta_excluida: 'Excluiu uma etiqueta',
  campo_criado: 'Cadastrou um campo customizado',
  campo_editado: 'Alterou um campo customizado',
  campo_arquivado: 'Arquivou um campo customizado',
  campo_reativado: 'Reativou um campo customizado',
  campo_excluido: 'Excluiu um campo customizado',
  campo_preenchido: 'Preencheu um campo customizado',
  campo_limpo: 'Limpou um campo customizado',
  // SESSAO-33: o Tiny completo e o alerta de erro das automações (D-142/D-143)
  automacao_erro: 'Erro numa automação',
  tiny_carga: 'Mexeu na carga do Tiny',
  tiny_mudancas_ligada: 'Ligou a consulta de hora em hora ao Tiny',
  tiny_mudancas_desligada: 'Desligou a consulta de hora em hora ao Tiny',
  tiny_fabrica_autorizacao: 'API nova do Tiny da fábrica',
  // SESSAO-42: o controle de tempo (Configurações → Controle de tempo) e o lote
  tempo_expediente_alterado: 'Mudou o expediente',
  tempo_calendario_alterado: 'Mudou o calendário',
  tempo_hora_extra_registrada: 'Registrou uma hora extra',
  tempo_hora_extra_cancelada: 'Cancelou uma hora extra',
  tempo_regras_alteradas: 'Mudou as regras de tempo',
  tempo_equipe_alterada: 'Mudou a equipe do painel de tempos',
  // SESSAO-47 (Bloco C): a configuração do painel de Tempos de produção (a tela e a TV)
  tempo_painel_alterado: 'Mudou a configuração do painel de tempos',
  tempo_modelo_alterado: 'Mudou os modelos de móvel',
  tempo_recalculo_pedido: 'Pediu o recálculo dos tempos',
  tempo_decisao: 'Decidiu o tempo de uma passagem',
  montar_juntos: 'Montou cards juntos (em lote)',
  // SESSAO-77: o retorno das respostas dos disparos (Configurações → Interleads)
  interleads_respostas_ligadas: 'Ligou as respostas da Interleads',
  interleads_respostas_desligadas: 'Desligou as respostas da Interleads',
  // SESSAO-80: a mensagem da véspera (Configurações → Mensagens de entrega e a rota)
  mensagens_entrega_configuradas: 'Mudou as mensagens de entrega',
  mensagens_entrega_teste_agora: 'Enviou o teste da mensagem de entrega',
  rota_sai_as: 'Mudou o horário de saída da rota',
  aviso_entrega_nao_avisar: 'Marcou um pedido para não avisar o cliente',
  aviso_entrega_avisar: 'Voltou a avisar o cliente de um pedido',
  // SESSAO-91: o motivo do "Não avisar" (trocar, ou informar o que faltou)
  aviso_entrega_nao_avisar_motivo: 'Trocou o motivo de não avisar o cliente',
  // SESSAO-43: o histórico do Trello, a conferência dele e a permissão Modo TV
  tempo_trello_carregado: 'Carregou o histórico de montagens do Trello',
  tempo_trello_nome_ligado: 'Ligou um nome do Trello a um modelo de móvel',
  tempo_trello_decisao: 'Decidiu o tempo de uma montagem do histórico do Trello',
  usuario_modo_tv: 'Mudou a permissão Modo TV de uma pessoa',
  // SESSAO-74: as permissões por nível, área e cargo
  permissoes_da_pessoa: 'Mudou o cargo, as áreas ou as permissões de uma pessoa',
  cargo_criado: 'Criou um cargo',
  cargo_editado: 'Mudou um cargo (o nível, a área ou as permissões)',
  cargo_arquivado: 'Arquivou um cargo',
  area_salva: 'Criou ou mudou uma área da empresa',
  // SESSAO-88: os modelos do FACTORY (Fábrica › Produtos)
  modelo_recebido: 'O FACTORY mandou um modelo (ou a carga inicial gravou um rascunho)',
  modelo_api: 'Chamada do FACTORY na porta de modelos',
  modelo_aprovado: 'Aprovou a versão de um modelo',
  modelo_recusado: 'Recusou a versão de um modelo',
  modelo_ligado: 'Ligou produtos do Tiny a um modelo',
  modelo_desligado: 'Desligou um produto do Tiny de um modelo',
  modelo_unido: 'Uniu um código novo a um modelo que já existe',
  // SESSAO-89: a carga do 3D dos rascunhos (o roteiro do publicador)
  modelo_forma3d_carregada: 'A forma 3D de um modelo foi carregada (o rascunho da carga inicial)',
  // SESSAO-94: a etiqueta da peça (o card, os cards marcados ou o modelo)
  pecas_etiquetas_impressas: 'Imprimiu as etiquetas das peças',
}

/** Código sem rótulo vira frase: "algo_novo" → "Algo novo". */
export function humanizar(codigo: string): string {
  const texto = codigo.replace(/_/g, ' ').trim()
  return texto ? texto.charAt(0).toUpperCase() + texto.slice(1) : 'Atividade'
}

// ---------------------------------------------------------------------------
// SESSAO-48 (frente 5 — "a plataforma recarrega sozinha"): a 1ª abertura de
// cada página grava POR QUE ela abriu (a navegação com a marca `abertura`). A
// Auditoria diz em português: "Abriu a plataforma — atualizou a página", "— a
// aba tinha sido descartada pelo navegador", "— versão nova (atualizou
// sozinha)", "— troca de setor no tablet"…
// ---------------------------------------------------------------------------

/** O que o navegador diz da carga da página. */
const CARGA_DA_ABERTURA: Record<string, string> = {
  navigate: 'abriu pelo endereço ou por um atalho',
  reload: 'atualizou a página',
  back_forward: 'voltou pelo botão de voltar do navegador',
  prerender: 'o navegador abriu antes da hora',
}
/** Quando foi a própria plataforma que recarregou. */
const RECARGA_DA_PLATAFORMA: Record<string, string> = {
  versao_nova: 'versão nova (atualizou sozinha)',
  versao_nova_botao: 'versão nova (tocou em Atualizar)',
  pedaco_sumido: 'versão nova (faltava uma parte da versão anterior)',
  troca_setor: 'troca de setor no tablet',
}
const ABA_DESCARTADA = 'a aba tinha sido descartada pelo navegador'

/** Esta linha da trilha é a abertura de uma página (e não uma troca de tela)? */
export function ehAbertura(acao: string, contexto?: Record<string, unknown> | null): boolean {
  return acao === 'navegacao' && contexto?.abertura === true
}

/** Por que a página abriu — o mais forte primeiro: a plataforma, a aba descartada, o navegador. */
export function porQueAbriu(contexto: Record<string, unknown>): string | null {
  const recarga = typeof contexto.recarga === 'string' ? RECARGA_DA_PLATAFORMA[contexto.recarga] : undefined
  if (recarga) return recarga
  if (contexto.descartada === true) return ABA_DESCARTADA
  const carga = typeof contexto.carga === 'string' ? CARGA_DA_ABERTURA[contexto.carga] : undefined
  return carga ?? null
}

export function rotuloDaAcao(acao: string, contexto?: Record<string, unknown> | null): string {
  if (contexto && ehAbertura(acao, contexto)) {
    const porque = porQueAbriu(contexto)
    return porque ? `Abriu a plataforma — ${porque}` : 'Abriu a plataforma'
  }
  // SESSAO-91: o "Não avisar" diz o motivo na própria linha
  if (contexto && ACOES_COM_MOTIVO.has(acao) && typeof contexto.motivo_texto === 'string')
    return `${ROTULO_ACAO[acao]} · motivo: ${contexto.motivo_texto}`
  return ROTULO_ACAO[acao] ?? humanizar(acao)
}

/** SESSAO-91: as ações do "Não avisar" que levam o motivo (a frase dele vem do banco, pronta). */
const ACOES_COM_MOTIVO = new Set(['aviso_entrega_nao_avisar', 'aviso_entrega_nao_avisar_motivo'])

export type GrupoAcao =
  | 'entradas'
  | 'telas'
  | 'movimentacoes'
  | 'execucoes'
  | 'qualidade'
  | 'pedidos'
  | 'estoque'
  | 'rotas'
  | 'tarefas'
  | 'equipe'
  | 'chat'
  | 'avisos'
  | 'automacoes'
  | 'tempo'

/** Os tipos do filtro — cada um manda ao servidor a lista das ações dele. */
export const GRUPOS_ACAO: { valor: GrupoAcao; rotulo: string; acoes: string[] }[] = [
  { valor: 'entradas', rotulo: 'Entradas e saídas', acoes: ['entrou', 'saiu', 'senha_alterada'] },
  { valor: 'telas', rotulo: 'Telas abertas', acoes: ['navegacao'] },
  {
    valor: 'movimentacoes',
    rotulo: 'Movimentações de cards',
    acoes: [
      'card_criado',
      'movimentacao_setor',
      'movimentacao_etapa',
      'card_arquivado',
      'delegacao',
      'estorno',
      'pedido_lancado_rotas',
      'pedido_entregue',
      'unidade_desvinculada',
      'peca_alocada',
      'peca_vinculada',
      'id_producao_definido',
      'card_desarquivado',
      'pcp_pedidos_ajustados',
      'pedido_standby_entrou',
      'pedido_standby_saiu',
      'pedido_volta_pcp',
      'pedido_volta_pcp_fim',
      // SESSAO-48
      'fabricacao_cancelada',
      'fabricacao_retomada',
      'pcp_aviso_resolvido',
      'pedido_removido_pcp',
      'pedido_devolvido_pcp',
      'destino_pendente',
      'destino_decidido',
      // SESSAO-50 (bloco B)
      'pedido_excluido_tiny',
      'pedido_reencontrado_tiny',
      'pedido_cancelado_plataforma',
      'card_oculto',
      'pcp_ocultos_dias',
      'pedido_cancelamento_reenviado',
      // SESSAO-51
      'peca_retirada_entrega_parcial',
      'peca_volta_entrega_parcial',
      'entrega_parcial_decisao_revogada',
      'card_voltou_pcp',
      'peca_reaproveitada_pcp',
      // SESSAO-59
      'peca_trocada',
      'ajuste_aberto',
      'ajuste_concluido',
      'avulso_concluido',
      'card_editado',
      'responsavel_adicionado',
      'responsavel_removido',
      'anexo_removido',
      'capa_escolhida',
      'capa_tirada',
      'comentario_editado',
      'comentario_apagado',
    ],
  },
  {
    valor: 'execucoes',
    rotulo: 'Execuções',
    acoes: [
      'execucao_iniciada',
      'execucao_finalizada',
      'execucao_pausada',
      'execucao_retomada',
      'limite_execucoes_alterado',
    ],
  },
  {
    valor: 'qualidade',
    rotulo: 'Qualidade',
    acoes: [
      'qualidade_marcada',
      'qualidade_parecer',
      'divergencia_registrada',
      'qualidade_setor_alterada',
    ],
  },
  {
    valor: 'pedidos',
    rotulo: 'Pedidos vindos do Tiny',
    acoes: [
      'pedido_atualizado',
      'pedido_cancelado',
      'pedido_excluido_no_tiny',
      'pedido_voltou_no_tiny',
    ],
  },
  {
    valor: 'estoque',
    rotulo: 'Estoque',
    acoes: Object.keys(ROTULO_ACAO).filter(
      (a) =>
        a.startsWith('estoque_') ||
        ['peca_reservada', 'peca_reserva_desfeita', 'produto_tipo_definido'].includes(a),
    ),
  },
  {
    valor: 'rotas',
    rotulo: 'ROTAS e caminhões',
    acoes: Object.keys(ROTULO_ACAO).filter(
      (a) =>
        a.startsWith('caminhao_') ||
        [
          'entrega_programada',
          // SESSAO-80: o "Sai às" da rota e o "Não avisar" do pedido
          'rota_sai_as',
          'aviso_entrega_nao_avisar',
          'aviso_entrega_avisar',
          // SESSAO-91: trocar o motivo do "Não avisar"
          'aviso_entrega_nao_avisar_motivo',
          'entrega_reprogramada',
          'programacao_removida',
          'rota_ordem_salva',
          'pedido_devolvido',
          'devolucao_decidida',
          'entrega_desfeita',
          'entrega_dia_corrigido',
        ].includes(a),
    ),
  },
  {
    valor: 'tarefas',
    rotulo: 'Tarefas e metas',
    acoes: Object.keys(ROTULO_ACAO).filter(
      (a) => a.startsWith('tarefa_') || a.startsWith('meta_') || a === 'fila_prioridade_reordenada',
    ),
  },
  {
    valor: 'equipe',
    rotulo: 'Equipe, cargos e permissões',
    acoes: [
      'perfil_atualizado',
      'tema_alterado',
      'data_nascimento_alterada',
      'usuario_arquivado',
      'usuario_reativado',
      'usuario_excluido',
      // SESSAO-43 (F3): a permissão Modo TV
      'usuario_modo_tv',
      // SESSAO-74: o cargo e as permissões da pessoa, os cargos e as áreas
      'permissoes_da_pessoa',
      'cargo_criado',
      'cargo_editado',
      'cargo_arquivado',
      'area_salva',
    ],
  },
  {
    valor: 'chat',
    rotulo: 'Chat (sem as mensagens)',
    acoes: Object.keys(ROTULO_ACAO).filter((a) => a.startsWith('chat_')),
  },
  { valor: 'avisos', rotulo: 'Avisos do sino', acoes: ['notificacao_enviada'] },
  {
    valor: 'automacoes',
    rotulo: 'Automações, etiquetas e campos',
    acoes: Object.keys(ROTULO_ACAO).filter(
      (a) =>
        a.startsWith('automacao_') ||
        a.startsWith('etiqueta_') ||
        a.startsWith('campo_') ||
        a.startsWith('tiny_') ||
        a.startsWith('interleads_') ||
        a.startsWith('mensagens_entrega_') ||
        a.startsWith('modelo_') ||
        a === 'pecas_etiquetas_impressas',
    ),
  },
  {
    valor: 'tempo',
    rotulo: 'Controle de tempo',
    acoes: Object.keys(ROTULO_ACAO).filter((a) => a.startsWith('tempo_') || a === 'montar_juntos'),
  },
]

export function grupoDaAcao(acao: string): GrupoAcao | null {
  return GRUPOS_ACAO.find((g) => g.acoes.includes(acao))?.valor ?? null
}

const TELAS: Record<string, string> = {
  '/': 'Início',
  '/entrar': 'Tela de entrada',
  '/inicio/meu-painel': 'Meu painel',
  '/inicio/afazeres': 'Meus afazeres',
  '/inicio/afazeres-do-time': 'Afazeres do time',
  '/inicio/meu-perfil': 'Meu perfil',
  '/inicio/avisos': 'Avisos',
  '/inicio/chat': 'Chat',
  '/tablet': 'Modo tablet',
  '/trocar-senha': 'Troca de senha',
  '/fabrica/logistica/expedicao': 'Logística · Expedição',
  '/fabrica/logistica/estoque': 'Logística · Estoque',
  // SESSAO-38: a tela "Pedidos em aguardo" virou a Expedição (o endereço antigo leva lá)
  '/fabrica/logistica/pedidos-em-aguardo': 'Logística · Expedição',
  '/fabrica/logistica/danificados': 'Logística · Danificados',
  '/fabrica/logistica/cancelados': 'Logística · Cancelados',
  '/fabrica/pedidos/todos': 'Pedidos · Todos os pedidos',
  '/fabrica/pedidos/cancelados': 'Pedidos · Cancelados',
  '/fabrica/produtos/modelos': 'Produtos · Modelos',
  '/api/modelos': 'A porta do FACTORY',
  '/fabrica/rotas/entregas': 'ROTAS · Entregas',
  '/fabrica/rotas/programacao': 'ROTAS · Programação',
  '/dashboards/meu-desempenho': 'Dashboards · Meu desempenho',
  '/dashboards/visao-do-dia': 'Dashboards · Visão do dia',
  '/dashboards/tempo-por-setor': 'Dashboards · Tempo por setor',
  // SESSAO-43: a tela nova de tempos (absorveu "Tempo por setor") e a TV
  '/dashboards/tempos-de-producao': 'Dashboards · Tempos de produção',
  '/dashboards/modo-tv': 'Dashboards · Modo TV',
  '/dashboards/pessoas': 'Dashboards · Pessoas',
  '/dashboards/qualidade': 'Dashboards · Qualidade',
  '/comercial/recompra': 'Comercial · Painel de Recompra',
  '/comercial/dashboard': 'Comercial · Dashboard',
  '/comercial/listas': 'Comercial · Listas de disparo',
  // SESSAO-27 (D-100): o "Painel admin" virou Configurações; Auditoria e
  // Automações moram no Super admin. Os endereços antigos (que estão na
  // trilha de antes) ganham o nome de hoje.
  // ↪️ SESSAO-87: as telas novas (Configurações por área); as antigas abaixo seguem com o nome delas
  '/configuracoes/equipe': 'Configurações · Equipe',
  '/configuracoes/cargos': 'Configurações · Cargos e permissões',
  '/configuracoes/integracoes': 'Configurações · Integrações',
  '/configuracoes/motivos': 'Configurações · Motivos',
  '/configuracoes/etiquetas-e-campos': 'Configurações · Etiquetas e campos',
  '/configuracoes/minimos-e-reposicao': 'Configurações · Mínimos e reposição',
  '/configuracoes/automacoes': 'Configurações · Automações',
  '/configuracoes/auditoria': 'Configurações · Auditoria',
  '/configuracoes/modo-espiao': 'Configurações · Modo espião',
  '/super-admin/modo-espiao': 'Super admin · Modo espião',
  '/configuracoes/setores-e-etapas': 'Configurações · Setores e etapas',
  '/configuracoes/tempo': 'Configurações · Controle de tempo',
  '/configuracoes/estoque': 'Configurações · Estoque',
  '/configuracoes/produtos': 'Configurações · Móveis, insumos e peças',
  '/configuracoes/api': 'Configurações · API e integrações',
  '/configuracoes/caminhoes': 'Configurações · Caminhões',
  '/configuracoes/chamadas': 'Configurações · Chamadas',
  '/configuracoes/interleads': 'Configurações · Interleads',
  '/configuracoes/mensagens-entrega': 'Configurações · Mensagens de entrega',
  '/configuracoes/utilitarios': 'Configurações · Utilitários',
  '/configuracoes/espaco': 'Configurações · Espaço dos arquivos',
  '/super-admin/automacoes': 'Super admin · Automações',
  '/super-admin/auditoria': 'Super admin · Auditoria',
  '/admin/equipe': 'Configurações · Gestão da equipe',
  '/admin/setores-e-etapas': 'Configurações · Setores e etapas',
  '/admin/tempo': 'Configurações · Controle de tempo',
  '/admin/estoque': 'Configurações · Estoque',
  '/admin/api': 'Configurações · API e integrações',
  '/admin/caminhoes': 'Configurações · Caminhões',
  '/admin/auditoria': 'Super admin · Auditoria',
  // ↩️ 06/11 (varredura): as telas novas que apareciam pelo endereço na Atividade
  '/configuracoes/avisos': 'Configurações · Avisos',
  '/configuracoes/chat': 'Configurações · Chat',
  '/dashboards/motivos': 'Dashboards · Motivos',
  '/dashboards/tempos-por-pessoa': 'Dashboards · Tempos por pessoa',
  '/tech/sugestao-de-melhoria': 'Tech · Sugestão de melhoria',
  '/entregas/do-dia': 'Entregas do dia',
  // os endereços que só levam a outra tela (pai ou antigo) ganham o nome do destino
  '/inicio': 'Meu painel',
  '/tech': 'Tech · Sugestão de melhoria',
  '/fabrica': 'Produção · PCP',
  '/fabrica/producao': 'Produção · PCP',
  '/producao': 'Produção · PCP',
  '/pcp': 'Produção · PCP',
  '/fabrica/logistica': 'Logística · Expedição',
  '/expedicao': 'Logística · Expedição',
  '/fabrica/pedidos': 'Pedidos · Todos os pedidos',
  '/fabrica/rotas': 'ROTAS · Entregas',
  '/entregas': 'Entregas do dia',
  '/afazeres': 'Meus afazeres',
  '/comercial': 'Comercial · Painel de Recompra',
  // SESSAO-98: o pai leva à primeira tela de Dashboards da pessoa (até 28/12, ao Meu desempenho)
  '/dashboards': 'Dashboards',
  '/dashboards/geral': 'Dashboards · Visão do dia',
  // SESSAO-87: o pai virou a página principal (antes, levava à Equipe)
  '/configuracoes': 'Configurações',
  '/equipe': 'Configurações · Gestão da equipe',
  '/admin': 'Configurações · Gestão da equipe',
  '/estrutura': 'Configurações · Setores e etapas',
  '/administracao': 'Configurações · Gestão da equipe',
  '/administracao/tempo': 'Configurações · Controle de tempo',
  '/administracao/api': 'Configurações · API e integrações',
  '/super-admin': 'Super admin · Automações',
}

/**
 * ↪️ SESSAO-98: as telas que viraram aba gravam a navegação com a aba no endereço
 * (`useRegistrarAba`). Os nomes antigos (acima) continuam para o que já está na trilha.
 */
const ABAS_DAS_TELAS: Record<string, string> = {
  '/dashboards/tempos-de-producao?aba=presenca': 'Dashboards · Tempos de produção › Presença',
  '/dashboards/tempos-de-producao?aba=execucoes': 'Dashboards · Tempos de produção › Execuções',
  '/inicio/afazeres?aba=meu-desempenho': 'Meus afazeres › Meu desempenho',
}

/** O nome da tela a partir do endereço — o quadro de cada setor pelo nome do setor. */
export function nomeDaTela(rota: string, setores: { codigo: string; nome: string }[] = []): string {
  const [semBusca, busca] = rota.split('?')
  const caminho = semBusca.replace(/\/+$/, '') || '/'
  // SESSAO-98: a aba que veio de uma tela antiga tem o nome dela
  const aba = new URLSearchParams(busca ?? '').get('aba')
  const daAba = aba ? ABAS_DAS_TELAS[`${caminho}?aba=${aba}`] : undefined
  if (daAba) return daAba
  if (TELAS[caminho]) return TELAS[caminho]
  const producao = caminho.match(/^\/fabrica\/producao\/([^/]+)$/)
  if (producao) {
    const setor = setores.find((s) => s.codigo === producao[1])
    return `Produção · ${setor?.nome ?? producao[1].toUpperCase()}`
  }
  if (/^\/comercial\/listas\/[^/]+$/.test(caminho)) return 'Comercial · Uma lista de disparo'
  if (/^\/fabrica\/produtos\/modelos\/[^/]+\/3d$/.test(caminho)) return 'Produtos · Um modelo em 3D'
  if (caminho.startsWith('/convite/')) return 'Convite'
  return caminho
}

/** Onde aconteceu: a tela (navegação) ou os setores/etapas do card. */
export function ondeAconteceu(
  linha: {
    acao: string
    rota: string | null
    setor_origem: string | null
    setor_destino: string | null
    etapa_origem: string | null
    etapa_destino: string | null
  },
  setores: { codigo: string; nome: string }[] = [],
): string | null {
  if (linha.rota) return nomeDaTela(linha.rota, setores)
  const origem = [linha.setor_origem, linha.etapa_origem].filter(Boolean).join(' · ')
  const destino = [linha.setor_destino, linha.etapa_destino].filter(Boolean).join(' · ')
  if (origem && destino && origem !== destino) return `${origem} → ${destino}`
  return origem || destino || null
}

const ESTADO_QUALIDADE: Record<string, string> = {
  perfeito: 'Perfeito estado',
  atencao: 'Estado de atenção',
  danificado: 'Danificado',
}
/** De onde veio o gesto — também a linha do tempo do card usa (SESSAO-27). */
export const ORIGEM: Record<string, string> = {
  interface: 'Pela tela',
  api: 'Pela integração',
  automacao: 'Automático',
  // SESSAO-33: de onde veio o alerta de erro
  fila_tiny: 'Fila do Tiny',
  n8n: 'Automação do n8n',
  tiny_fabrica_token: 'Renovação da API nova da fábrica',
}
const CHAVES: Record<string, string> = {
  // SESSAO-94: as etiquetas das peças
  cards: 'Cards',
  modelo_id: 'Modelo',
  modelos: 'Modelos',
  etiquetas: 'Etiquetas',
  sem_etiqueta: 'Cards sem etiqueta',
  nao_aprovados: 'Modelos ainda não aprovados',
  papel: 'Papel',
  sku: 'SKU',
  quantidade: 'Quantidade',
  antes: 'Antes',
  depois: 'Depois',
  data: 'Data',
  // SESSAO-91: o motivo do "Não avisar" (o código fica fora: é da máquina)
  motivo_texto: 'Motivo',
  motivo_antes: 'Motivo anterior',
  data_antes: 'Data antes',
  data_depois: 'Data depois',
  nome: 'Nome',
  matricula: 'Matrícula',
  campos: 'Campos alterados',
  estado_qualidade: 'Estado',
  origem: 'Como',
  deposito: 'Depósito',
  conta: 'Conta do Tiny',
  tiny_antes: 'No Tiny antes',
  tiny_depois: 'No Tiny depois',
  saldo_deposito: 'Saldo do depósito',
  tipo: 'Tipo',
  indicador: 'Indicador',
  periodo: 'Período',
  semanas: 'Semanas',
  produtos: 'Produtos',
  produtos_alterados: 'Produtos alterados',
  minimos_recalculados: 'Mínimos recalculados',
  cards_realocados: 'Cards passados ao líder',
  tarefas_realocadas: 'Tarefas passadas ao líder',
  execucoes_encerradas: 'Execuções encerradas',
  desde: 'Desde',
  membros: 'Pessoas',
  url: 'Endereço da foto',
  caminho: 'Arquivo',
  anterior: 'Arquivo anterior',
  automacao: 'Automação',
  etiqueta: 'Etiqueta',
  cor: 'Cor',
  campo: 'Campo',
  gatilho: 'Quando',
  situacao: 'Resultado',
  ligada: 'Estava ligada',
  estava_ligada: 'Estava ligada',
  passos: 'Passos',
  execucoes: 'Execuções no histórico',
  esperas_paradas: 'Esperas interrompidas',
  paradas: 'Paradas na rota',
  automatica: 'Voltou à ordem sugerida',
  // SESSAO-30 (D-117): o ajuste do super admin no PCP
  ajuste: 'Ajuste',
  pedidos: 'Pedidos',
  feitos: 'Feitos',
  nao_feitos: 'Não feitos',
  observacao: 'Observação',
  // SESSAO-33: o Tiny completo e o alerta de erro
  titulo: 'Aviso',
  corpo: 'O que aconteceu',
  fluxo: 'Automação',
  no: 'Passo',
  mensagem: 'Erro',
  erro: 'Erro',
  execucao: 'Execução no n8n',
  tipo_de_dado: 'O que era lido',
  item: 'Item',
  acao: 'O quê',
  rodada: 'Rodada',
  linhas: 'Itens na fila',
  resultado: 'Resultado',
  etapa: 'Etapa',
  relogio: 'Relógio da renovação',
}
/** As duas contas do Tiny e os gestos da carga (SESSAO-33). */
const CONTA_TINY: Record<string, string> = { loja: 'Loja', fabrica: 'Fábrica' }
const ACAO_CARGA: Record<string, string> = {
  contar: 'Contou no Tiny',
  carregar: 'Começou a carga',
  pausar: 'Pausou a carga',
  retomar: 'Retomou a carga',
}
/** Chaves que só servem à máquina (ids) — não vão para a tela. */
function ehChaveDeMaquina(chave: string): boolean {
  // automacao_excluida vira a etiqueta da linha, não um detalhe
  // card_ids (a ordem salva da rota — SESSAO-28) também é só da máquina
  return (
    chave === 'id' ||
    chave.endsWith('_id') ||
    chave.endsWith('_ids') ||
    chave === 'lancamento_id' ||
    chave === 'motivo' ||
    chave === 'nao_avisar_motivo' ||
    chave === 'automacao_excluida'
  )
}

function textoDoValor(chave: string, valor: unknown): string {
  if (valor === null || valor === undefined) return '—'
  if (chave === 'estado_qualidade' && typeof valor === 'string')
    return ESTADO_QUALIDADE[valor] ?? valor
  if (chave === 'origem' && typeof valor === 'string') return ORIGEM[valor] ?? valor
  if (chave === 'conta' && typeof valor === 'string') return CONTA_TINY[valor] ?? valor
  if (chave === 'acao' && typeof valor === 'string') return ACAO_CARGA[valor] ?? valor
  if (Array.isArray(valor))
    return valor.map((v) => (typeof v === 'object' ? JSON.stringify(v) : String(v))).join(', ')
  if (typeof valor === 'boolean') return valor ? 'sim' : 'não'
  if (typeof valor === 'object') return JSON.stringify(valor)
  const texto = String(valor)
  return texto.length > 160 ? `${texto.slice(0, 157)}…` : texto
}

/** Os detalhes do registro em língua de gente (sem ids). */
export function detalhesDoContexto(
  contexto: Record<string, unknown> | null,
): { rotulo: string; valor: string }[] {
  if (!contexto) return []
  // SESSAO-48 (frente 5): a abertura de uma página — tudo o que se sabe dela,
  // em português (a versão é da máquina: fica fora)
  if (contexto.abertura === true) {
    const detalhes: { rotulo: string; valor: string }[] = []
    const carga = typeof contexto.carga === 'string' ? CARGA_DA_ABERTURA[contexto.carga] : undefined
    if (carga) detalhes.push({ rotulo: 'O navegador', valor: carga })
    if (contexto.descartada === true) detalhes.push({ rotulo: 'Aba descartada', valor: 'sim — o navegador tinha tirado a aba da memória' })
    const recarga = typeof contexto.recarga === 'string' ? RECARGA_DA_PLATAFORMA[contexto.recarga] : undefined
    if (recarga) detalhes.push({ rotulo: 'Recarregada pela plataforma', valor: recarga })
    return detalhes
  }
  // SESSAO-52: a configuração do painel de tempos — o antes e o depois em português
  if (ehMudancaDoPainelDeTempos(contexto)) return detalhesDoPainelDeTempos(contexto)
  return Object.entries(contexto)
    .filter(([chave]) => !ehChaveDeMaquina(chave))
    .map(([chave, valor]) => ({
      rotulo: CHAVES[chave] ?? humanizar(chave),
      valor: textoDoValor(chave, valor),
    }))
}

/** O que mudou num pedido, na conferência com o Tiny. */
export const ROTULO_CAMPO_PEDIDO: Record<string, string> = {
  novo: 'pedido que não tinha chegado aqui',
  situacao: 'situação',
  previsao: 'previsão',
  obs: 'observação',
  obs_interna: 'observação interna',
  marcadores: 'marcadores',
  valores: 'valores',
  itens: 'itens',
  vendedor: 'vendedor',
  forma_envio: 'forma de envio',
  rastreio: 'rastreio',
  pagamento: 'pagamento',
  data: 'data do pedido',
  endereco_entrega: 'endereço de entrega',
  cadastro: 'cadastro no Tiny',
  cliente: 'cliente',
  outros: 'outros dados do Tiny',
}

export function rotuloDosCampos(campos: string[]): string {
  return campos.map((c) => ROTULO_CAMPO_PEDIDO[c] ?? humanizar(c)).join(', ')
}

/** "manual", "teste" e a madrugada, em língua de gente. */
export function rotuloDoMotivo(motivo: string | null | undefined): string {
  if (!motivo || motivo === 'madrugada') return 'Da madrugada (3h)'
  if (motivo === 'manual') return 'Rodada pedida à mão'
  return `Rodada de teste (${motivo})`
}

// ---------------------------------------------------------------------------
// SESSAO-50 (bloco C): a parada avulsa (pôr, editar — com o antes e o depois —,
// marcar, tirar), o ponto marcado à mão e o endereço de entrega mudado na
// plataforma, em língua de gente. Acrescentado no FIM (o arquivo é dividido com
// as outras frentes da sessão — a junção fica trivial).
// ---------------------------------------------------------------------------
const ACOES_DAS_ROTAS_50: Record<string, string> = {
  parada_avulsa_criada: 'Pôs uma parada avulsa na rota',
  parada_avulsa_editada: 'Editou a parada avulsa',
  parada_avulsa_removida: 'Tirou a parada avulsa da rota',
  parada_avulsa_feita: 'Marcou a parada avulsa como feita',
  parada_avulsa_nao_feita: 'Marcou a parada avulsa como não feita',
  parada_avulsa_reaberta: 'Desfez a marcação da parada avulsa',
  mapa_ponto_marcado: 'Marcou o ponto do endereço no mapa',
  mapa_ponto_desmarcado: 'Voltou o ponto do endereço à busca automática',
  endereco_entrega_alterado: 'Mudou o endereço de entrega do pedido (só na plataforma)',
  endereco_entrega_restaurado: 'Voltou o pedido ao endereço de entrega do Tiny',
  endereco_entrega_tiny_confirmado: 'O Tiny confirmou o endereço de entrega mudado na plataforma',
  endereco_entrega_tiny_substituido:
    'O endereço de entrega mudou no Tiny (o mudado na plataforma deixou de valer)',
}
Object.assign(ROTULO_ACAO, ACOES_DAS_ROTAS_50)
GRUPOS_ACAO.find((g) => g.valor === 'rotas')?.acoes.push(...Object.keys(ACOES_DAS_ROTAS_50))
Object.assign(CHAVES, {
  parada: 'Parada',
  titulo_antes: 'Título antes',
  titulo_depois: 'Título depois',
  endereco_antes: 'Endereço antes',
  endereco_depois: 'Endereço depois',
  ponto_antes: 'Ponto no mapa antes',
  ponto_depois: 'Ponto no mapa depois',
  observacao_antes: 'Observação antes',
  observacao_depois: 'Observação depois',
})

// ---------------------------------------------------------------------------
// SESSAO-52: a configuração do painel de Tempos de produção (a ação
// tempo_painel_alterado — SESSAO-47, Bloco C). A trilha guarda o que mudou em
// frases ("o_que_mudou") e também o antes e o depois com os NOMES INTERNOS das
// opções ({"grafico_tv":"barras"}) — que a tela mostrava crus. Aqui eles viram
// português do galpão, com as mesmas palavras das frases do banco
// (plt_privado.fn_tempos_painel_rotulo/_texto). A tradução é feita na leitura:
// vale também para os registros antigos, e a trilha não é reescrita (D-107).
// ---------------------------------------------------------------------------
const ROTULO_PAINEL_TEMPOS: Record<string, string> = {
  grafico_periodo: 'Gráfico da aba Período',
  grafico_tv: 'Gráfico da TV',
  linha_padrao: 'Marca do tempo padrão na linha do dia',
  abrir_setor_id: 'Setor em que a tela abre',
  abrir_periodo: 'Período em que a tela abre',
  medida: 'Número do tempo médio',
  tv_numeros: 'TV · os quatro números',
  tv_montadores: 'TV · a coluna dos montadores',
  tv_grafico: 'TV · o gráfico dos 14 dias',
  tv_melhor_semana: 'TV · o melhor da semana',
  tv_relogio: 'TV · o relógio',
  tv_dados_ate: 'TV · até quando há dados',
  tv_ao_vivo: 'TV · o selo "ao vivo"',
}
const GRAFICO_PAINEL_TEMPOS: Record<string, string> = {
  empilhadas: 'barras empilhadas por montador',
  barras: 'barras com o total',
  linhas: 'linhas por montador',
}
const PERIODO_PAINEL_TEMPOS: Record<string, string> = {
  hoje: 'hoje (aba Dia)',
  '7': '7 dias (aba Período)',
  '30': '30 dias (aba Período)',
}
const MEDIDA_PAINEL_TEMPOS: Record<string, string> = { media: 'média', mediana: 'mediana' }

function ehObjetoSimples(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

/** O registro é uma mudança da configuração do painel de tempos? (pelo formato do contexto) */
function ehMudancaDoPainelDeTempos(contexto: Record<string, unknown>): boolean {
  if (!Array.isArray(contexto.o_que_mudou)) return false
  return [contexto.antes, contexto.depois].every(
    (lado) =>
      lado === undefined ||
      (ehObjetoSimples(lado) && Object.keys(lado).every((k) => k in ROTULO_PAINEL_TEMPOS)),
  )
}

/**
 * O nome do setor de abertura não está no antes/depois (lá vai o número dele):
 * sai da frase que o banco escreveu — "Setor em que a tela abre: X → Y".
 */
function setorDaFrase(frases: unknown[], lado: 'antes' | 'depois'): string | null {
  const inicio = `${ROTULO_PAINEL_TEMPOS.abrir_setor_id}: `
  const frase = frases.find((f): f is string => typeof f === 'string' && f.startsWith(inicio))
  if (!frase) return null
  const partes = frase.slice(inicio.length).split(' → ')
  if (partes.length !== 2) return null
  return (lado === 'antes' ? partes[0] : partes[1]).trim() || null
}

function valorDoPainelDeTempos(
  chave: string,
  valor: unknown,
  frases: unknown[],
  lado: 'antes' | 'depois',
): string {
  if (chave === 'abrir_setor_id') {
    if (valor === null || valor === undefined) return 'o que o aparelho lembra'
    return setorDaFrase(frases, lado) ?? 'um setor escolhido'
  }
  if (valor === null || valor === undefined) return '—'
  if (typeof valor === 'boolean') return valor ? 'ligado' : 'desligado'
  const texto = String(valor)
  if (chave === 'grafico_periodo' || chave === 'grafico_tv')
    return GRAFICO_PAINEL_TEMPOS[texto] ?? 'outro tipo de gráfico'
  if (chave === 'medida') return MEDIDA_PAINEL_TEMPOS[texto] ?? 'outro número'
  if (chave === 'abrir_periodo') return PERIODO_PAINEL_TEMPOS[texto] ?? 'outro período'
  return 'outro valor'
}

function ladoDoPainelDeTempos(
  lado: unknown,
  frases: unknown[],
  qual: 'antes' | 'depois',
): string | null {
  if (!ehObjetoSimples(lado)) return null
  const itens = Object.entries(lado).map(
    ([chave, valor]) =>
      `${ROTULO_PAINEL_TEMPOS[chave]}: ${valorDoPainelDeTempos(chave, valor, frases, qual)}`,
  )
  return itens.length > 0 ? itens.join('; ') : null
}

function detalhesDoPainelDeTempos(
  contexto: Record<string, unknown>,
): { rotulo: string; valor: string }[] {
  const frases = contexto.o_que_mudou as unknown[]
  const detalhes: { rotulo: string; valor: string }[] = []
  const mudou = frases.filter((f): f is string => typeof f === 'string' && f.trim() !== '')
  if (mudou.length > 0) detalhes.push({ rotulo: 'O que mudou', valor: mudou.join('; ') })
  const antes = ladoDoPainelDeTempos(contexto.antes, frases, 'antes')
  if (antes) detalhes.push({ rotulo: 'Antes', valor: antes })
  const depois = ladoDoPainelDeTempos(contexto.depois, frases, 'depois')
  if (depois) detalhes.push({ rotulo: 'Depois', valor: depois })
  return detalhes
}
