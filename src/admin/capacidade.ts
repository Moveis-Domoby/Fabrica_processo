import { supabase } from '@/lib/supabase'

/**
 * SESSAO-82 · A capacidade dos caminhões para os vendedores (Configurações ›
 * Caminhões › Capacidade e vagas): o limite de carga por saída, as saídas por
 * dia, quem aparece para os vendedores e o dia ou a saída fechada. Tudo pelas
 * portas (a permissão "definir a capacidade dos caminhões").
 */

export interface CaminhaoCapacidade {
  id: number
  nome: string
  placa: string | null
  foto: string | null
  limite: number | null
  saidas_semana: number | null
  saidas_sabado: number | null
  visivel: boolean
}

export interface Fechamento {
  id: number
  dia: string
  caminhao_id: number | null
  caminhao_nome: string | null
  rota: number | null
  motivo: string
  por: string | null
  em: string
}

export interface TelaCapacidade {
  unidade: string
  /** SESSAO-82b: por quantas horas a reserva aprovada vale sem pedido ligado (padrão 48) */
  validade_horas?: number
  /** SESSAO-82d: o modo média (ativo enquanto nenhum caminhão está liberado) e as duas médias da hora */
  media?: { ativo: boolean; semana: number; sabado: number; dias_semana: number; dias_sabado: number; de: string; ate: string }
  caminhoes: CaminhaoCapacidade[]
  fechadas: Fechamento[]
}

export async function abrirCapacidade(): Promise<TelaCapacidade> {
  const { data, error } = await supabase.rpc('plt_fn_capacidade_abertura')
  if (error) throw new Error(`Não deu para abrir a capacidade: ${error.message}`)
  return data as TelaCapacidade
}

export async function salvarCapacidade(c: {
  id: number
  limite: number | null
  saidasSemana: number
  saidasSabado: number
  visivel: boolean
}): Promise<void> {
  const { error } = await supabase.rpc('plt_fn_caminhao_capacidade_salvar', {
    p_caminhao_id: c.id,
    p_limite: c.limite,
    p_saidas_semana: c.saidasSemana,
    p_saidas_sabado: c.saidasSabado,
    p_visivel: c.visivel,
  })
  if (error) throw new Error(error.message)
}

export async function fecharSaida(f: { dia: string; caminhaoId: number | null; rota: number | null; motivo: string }): Promise<void> {
  const { error } = await supabase.rpc('plt_fn_saida_fechar', {
    p_dia: f.dia,
    p_caminhao_id: f.caminhaoId,
    p_rota: f.rota,
    p_motivo: f.motivo,
  })
  if (error) throw new Error(error.message)
}

export async function reabrirSaida(id: number): Promise<void> {
  const { error } = await supabase.rpc('plt_fn_saida_reabrir', { p_id: id })
  if (error) throw new Error(error.message)
}

/** "Todos os caminhões · o dia inteiro", "Hyundai HR · Saída 2"… */
export function oQueFechou(f: Pick<Fechamento, 'caminhao_nome' | 'rota'>): string {
  if (!f.caminhao_nome) return 'Todos os caminhões · o dia inteiro'
  return f.rota ? `${f.caminhao_nome} · Saída ${f.rota}` : `${f.caminhao_nome} · o dia inteiro`
}

/** SESSAO-82b: a validade da reserva sem pedido ligado (ajuste geral, em horas). */
export async function salvarValidadeDaReserva(horas: number): Promise<void> {
  const { error } = await supabase.rpc('plt_fn_vagas_validade_salvar', { p_horas: horas })
  if (error) throw new Error(error.message)
}
