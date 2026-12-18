import { supabase } from '@/lib/supabase'
import type { SituacaoAviso } from '../../supabase/functions/_shared/aviso-entrega-puro.ts'

/**
 * SESSAO-87 · Configurações › Sistema › Integrações: tudo o que se liga e desliga
 * num lugar só. A tela abre com UMA leitura (Lei §2): o estado de cada linha que a
 * pessoa pode ver — `null` nas outras (cada linha segue a permissão de ver de hoje).
 * As listas e a medida do espaço ficam no clique; a conferência da chave da
 * Interleads passa pela Interleads e chega depois, sem travar a tela.
 */
export interface EstadoIntegracoes {
  tiny_estoque: { ligado_desde: string | null; na_fila: number; parados: number; ultima_leitura_em: string | null } | null
  reposicao: { ligada: boolean } | null
  tiny_entrega: {
    ligado_desde: string | null
    ultimo_ok_em: string | null
    pausado: boolean
    esperando: number
    parados: number
  } | null
  tiny_consulta: { ligada: boolean | null; ultima: string | null } | null
  tiny_acesso: { ligado: boolean; renovado_em: string | null } | null
  interleads: { respostas_ligadas: boolean; ligado_em: string | null } | null
  vespera: { situacao: SituacaoAviso; respostas_ligadas: boolean } | null
  chat: {
    criar_grupos: 'todos' | 'lideres'
    recursos: { chamadas: boolean; gravacao: boolean; avisos: boolean }
  } | null
  gravacao: {
    email_padrao?: string
    dominio_empresa?: string
    permitir_externo?: boolean
    atualizado_em?: string | null
  } | null
  outros: { avisos: number; avisos_ligados: number; chaves_ativas: number } | null
  espaco: Record<string, never> | null
}

export const CHAVE_INTEGRACOES = ['integracoes'] as const

export async function abrirIntegracoes(): Promise<EstadoIntegracoes> {
  const { data, error } = await supabase.rpc('plt_fn_integracoes_abrir')
  if (error) throw new Error(`Não deu para abrir as integrações: ${error.message}`)
  return data as EstadoIntegracoes
}

/** "18/12 às 09:30" — no fuso da fábrica. */
export function dataCurta(iso: string | null | undefined): string {
  if (!iso) return ''
  return new Date(iso).toLocaleString('pt-BR', {
    timeZone: 'America/Fortaleza',
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}
