/** SESSAO-75 · os nomes de gente do que um teste ocupa. */
/** O que cada tabela marcada é, em português — [singular, plural] (para a confirmação do "Encerrar e apagar"). */
const NOMES: Record<string, [string, string]> = {
  plt_cards: ['card', 'cards'],
  plt_eventos: ['movimento dos cards', 'movimentos dos cards'],
  plt_anexos: ['anexo', 'anexos'],
  plt_card_mensagens: ['mensagem dos cards', 'mensagens dos cards'],
  plt_tarefas: ['afazer', 'afazeres'],
  plt_metas: ['meta', 'metas'],
  plt_metas_eventos: ['registro do histórico das metas', 'registros do histórico das metas'],
  plt_chat_conversas: ['conversa do chat', 'conversas do chat'],
  plt_chat_mensagens: ['mensagem do chat', 'mensagens do chat'],
  plt_chat_participantes: ['participante do chat', 'participantes do chat'],
  plt_notificacoes: ['aviso do sino', 'avisos do sino'],
  plt_logs_atividade: ['registro de atividade', 'registros de atividade'],
  listas_disparo: ['lista de disparo', 'listas de disparo'],
  listas_disparo_membros: ['cliente nas listas', 'clientes nas listas'],
  listas_disparo_eventos: ['registro do histórico das listas', 'registros do histórico das listas'],
  plt_sugestoes: ['sugestão', 'sugestões'],
  plt_usuarios: ['conta temporária', 'contas temporárias'],
}
/** "1 conta temporária", "2 contas temporárias". */
export const quantosDe = (t: string, n: number) => {
  const [um, varios] = NOMES[t] ?? ['outro registro', 'outros registros']
  return `${n} ${n === 1 ? um : varios}`
}
