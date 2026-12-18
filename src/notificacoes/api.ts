import { supabase } from '@/lib/supabase'
import { sugestaoDoAviso } from '@/tech/regras'

/**
 * Avisos de plt_notificacoes (SESSAO-06 / D-09 / Q-18): o banco os cria
 * sozinho — 🟡/🔴 na entrega, divergência no recebimento, chegada em ESTOQUE.
 * Canal por ora é a plataforma (WhatsApp/e-mail é a Q-42, em aberto).
 * "Lida" é estado de leitura, não história — por isso aqui há UPDATE; o FATO
 * que gerou o aviso continua imutável em plt_eventos.
 */
export interface Aviso {
  id: number
  tipo: string
  titulo: string
  corpo: string
  card_id: number | null
  lida_em: string | null
  criada_em: string
}

/**
 * Para onde tocar no aviso leva (nulo = só marca como lido). SESSAO-31
 * (D-129): a devolução abre direto a telinha "Decidir situação" no Estoque.
 */
export function destinoDoAviso(
  aviso: Pick<Aviso, 'tipo' | 'card_id'> & { titulo?: string },
): string | null {
  // SESSAO-46 (D-264): "Sugestão #N pronta para testar" / "… recusada" abrem a ficha da sugestão.
  const sugestao = sugestaoDoAviso({ tipo: aviso.tipo, titulo: aviso.titulo ?? '' })
  if (sugestao !== null) return `?sugestao=${sugestao}`
  if (aviso.tipo === 'devolucao_decidir' && aviso.card_id !== null) {
    return `/fabrica/logistica/estoque?devolucao=${aviso.card_id}`
  }
  // SESSAO-41 (D-191): o pedido de troca de senha abre o aviso urgente (Liberar / Não liberar).
  if (aviso.tipo === 'senha_pedido') return '?senhas=1'
  // D-202 (28/10): os erros novos levam à tela onde se resolve (só admin chega lá).
  // ↪️ SESSAO-87: as duas chaves moram em Configurações › Integrações, no bloco certo.
  if (aviso.tipo === 'estoque_tiny_parado') return '/configuracoes/integracoes?aba=tiny'
  if (aviso.tipo === 'webhook_falhou') return '/configuracoes/integracoes?aba=outros'
  // SESSAO-41 · ajuste (D-198): o card esquecido abre a pergunta urgente (Sim / Não).
  if (aviso.tipo === 'card_esquecido') return '?esquecidos=1'
  // SESSAO-47: o pedido que o Tiny levou adiante com produto por liberar — o aviso
  // leva à Expedição já no filtro deles (é lá que se devolve ao PCP).
  if (aviso.tipo === 'pedido_adiantado_tiny')
    return '/fabrica/logistica/expedicao?filtro=saiu_do_pcp'
  // SESSAO-48 (frente 2): a peça cancelada na produção abre, no PCP, a janela
  // "O que aconteceu?" do pedido (o card do aviso é o do pedido).
  if (aviso.tipo === 'peca_cancelada_pcp' && aviso.card_id !== null)
    return `/fabrica/producao/pcp?aviso=${aviso.card_id}`
  // SESSAO-48 (frente 3): o pedido cancelado no Tiny com móveis em produção abre,
  // no Estoque (a casa das decisões da logística), a janela "Para onde vai este móvel?".
  if (aviso.tipo === 'pedido_cancelado_decidir' && aviso.card_id !== null)
    return `/fabrica/logistica/estoque?destino=${aviso.card_id}`
  // SESSAO-56 (ajustes — resposta do dono, 23/11): a busca de endereço fora há
  // 1 hora ou mais abre Rotas (é lá que se marca o ponto à mão).
  if (aviso.tipo === 'busca_endereco_fora') return '/fabrica/rotas/programacao'
  // SESSAO-79: o resumo diário dos pedidos prontos esperando programação abre a
  // Programação de caminhão já no filtro de atrasados.
  if (aviso.tipo === 'prontos_sem_programacao') return '/fabrica/rotas/programacao?previsao=atrasados'
  // SESSAO-80: a resposta do cliente à mensagem da véspera abre a rota programada
  if (aviso.tipo === 'cliente_aviso_entrega') return '/fabrica/rotas/programacao?aba=programadas'
  // SESSAO-84: a mensagem com data de domingo abre a Programação (é lá que se vê o que foi prometido)
  if (aviso.tipo === 'mensagem_domingo') return '/fabrica/rotas/programacao'
  // SESSAO-82b: o pedido de vaga abre a aba da logística; a resposta, os pedidos de vaga do vendedor
  if (aviso.tipo === 'vaga_pedido') return '/fabrica/rotas/programacao?aba=vagas'
  if (aviso.tipo === 'vaga_resposta') return '/comercial/painel-do-vendedor?vagas=1'
  // SESSAO-31 (§3): responsável e menção abrem a janela do card, ali mesmo.
  // SESSAO-42: "Móvel pulou a montagem" (saiu do setor sem ninguém iniciar) também.
  if (
    (aviso.tipo === 'card_responsavel' ||
      aviso.tipo === 'card_mencao' ||
      aviso.tipo === 'execucao_pulada') &&
    aviso.card_id !== null
  ) {
    return `?card=${aviso.card_id}`
  }
  return null
}

export async function buscarAvisos(usuarioId: string, limite = 20): Promise<Aviso[]> {
  const { data, error } = await supabase
    .from('plt_notificacoes')
    .select('id, tipo, titulo, corpo, card_id, lida_em, criada_em')
    .eq('destinatario_id', usuarioId)
    .order('criada_em', { ascending: false })
    .limit(limite)
  if (error) throw new Error(`Não deu para carregar os avisos: ${error.message}`)
  return (data ?? []) as Aviso[]
}

/**
 * Histórico completo de avisos, paginado NO SERVIDOR (SESSAO-23 — "Ver todos"
 * do sino; regra 17: a tela só requisita a página que mostra, e o total vem da
 * mesma consulta).
 */
export async function buscarAvisosPagina(parametros: {
  usuarioId: string
  pagina: number
  porPagina: number
}): Promise<{ avisos: Aviso[]; total: number }> {
  const { usuarioId, pagina, porPagina } = parametros
  const de = (pagina - 1) * porPagina
  const { data, error, count } = await supabase
    .from('plt_notificacoes')
    .select('id, tipo, titulo, corpo, card_id, lida_em, criada_em', { count: 'exact' })
    .eq('destinatario_id', usuarioId)
    .order('criada_em', { ascending: false })
    .range(de, de + porPagina - 1)
  if (error) throw new Error(`Não deu para carregar os avisos: ${error.message}`)
  return { avisos: (data ?? []) as Aviso[], total: count ?? 0 }
}

export async function marcarAvisoLido(id: number): Promise<void> {
  const { error } = await supabase
    .from('plt_notificacoes')
    .update({ lida_em: new Date().toISOString() })
    .eq('id', id)
  if (error) throw new Error(`Não deu para marcar o aviso como lido: ${error.message}`)
}

/** Apagar UM aviso já lido (a história do fato segue em plt_eventos). */
export async function apagarAviso(id: number): Promise<void> {
  const { error } = await supabase.from('plt_notificacoes').delete().eq('id', id)
  if (error) throw new Error(`Não deu para apagar o aviso: ${error.message}`)
}

/** Apagar todos os avisos já lidos — o RLS só deixa apagar os seus, lidos. */
export async function apagarLidas(usuarioId: string): Promise<void> {
  const { error } = await supabase
    .from('plt_notificacoes')
    .delete()
    .eq('destinatario_id', usuarioId)
    .not('lida_em', 'is', null)
  if (error) throw new Error(`Não deu para apagar os avisos lidos: ${error.message}`)
}

export async function marcarTodosLidos(usuarioId: string): Promise<void> {
  const { error } = await supabase
    .from('plt_notificacoes')
    .update({ lida_em: new Date().toISOString() })
    .eq('destinatario_id', usuarioId)
    .is('lida_em', null)
  if (error) throw new Error(`Não deu para marcar os avisos como lidos: ${error.message}`)
}
