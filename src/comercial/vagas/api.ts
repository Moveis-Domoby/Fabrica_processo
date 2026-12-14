import { supabase } from '@/lib/supabase'

/**
 * SESSAO-82 · O Painel do vendedor › Programação da rota.
 *
 * Tudo vem MONTADO do banco: o pedido de outro vendedor (ou sem vendedor, ou da
 * fábrica) chega só com posição, bairro, cidade, volumes e estado — a tela não
 * esconde nada, ela só mostra o que recebeu. A unidade da carga ("volumes") vem do
 * banco: quando a cubagem vier, muda a regra, não esta tela.
 */

export type RotuloDia = 'folgado' | 'apertado' | 'lotado' | 'sem_saida'

export interface DiaDeVagas {
  dia: string
  saidas: number
  abertas: number
  fechado: boolean
  motivo: string | null
  capacidade: number
  na_rota: number
  reservado: number
  previsto: number
  previstos: number
  livre: number
  rotulo: RotuloDia
}

export interface PainelDeVagas {
  hoje: string
  de: string
  ate: string
  unidade: string
  vendedor_ligado: boolean
  aberto: boolean
  ver_todos: boolean
  vendedores: { id: string; nome: string }[]
  algum_caminhao: boolean
  dias: DiaDeVagas[]
}

export type EstadoPedido = 'pronto' | 'em_producao' | 'no_pcp' | null

export type ParadaDaSaida =
  | { posicao: number; tipo: 'outra' }
  | {
      posicao: number
      tipo: 'pedido'
      seu: boolean
      bairro: string | null
      cidade: string | null
      volumes: number
      estado: EstadoPedido
      // só no pedido do próprio vendedor (ou para quem vê tudo)
      numero?: number
      cliente?: string
      valor?: number | null
      endereco?: string
      latitude?: number | null
      longitude?: number | null
      moveis?: { descricao: string; quantidade: number }[]
    }

export interface SaidaDoDia {
  caminhao_id: number
  caminhao_nome: string
  rota: number
  sai_as: string | null
  fechada: boolean
  motivo: string | null
  limite: number
  ocupado: number
  paradas: ParadaDaSaida[]
}

export interface DiaDaRota {
  dia: string
  unidade: string
  vendedor_ligado: boolean
  aberto: boolean
  saidas: SaidaDoDia[]
  previstos: {
    quantidade: number
    volumes: number
    bairros: { bairro: string | null; cidade: string | null; pedidos: number; volumes: number }[]
    meus: { numero: number; seu: boolean; cliente: string; valor: number | null; bairro: string | null; cidade: string | null; volumes: number }[]
  }
}

export interface OpcaoSimulada {
  dia: string
  caminhao_id: number
  caminhao_nome: string
  rota: number
  limite: number
  ocupado: number
  depois: number
  cabe: boolean
  passa_em: number
  posicao: number
  entre: [string, string]
  km_reta: number
  melhor?: boolean
}

export interface Simulacao {
  unidade: string
  dia: string | null
  carga: number
  opcoes: OpcaoSimulada[]
}

export interface MovelDoCatalogo {
  tiny_id: number
  nome: string
  carga: number
}

export interface Acrescimo {
  km_sem: number
  km_com: number
  min_sem: number
  min_com: number
  km_a_mais: number
  min_a_mais: number
  posicao: number | null
}

function falha(contexto: string, mensagem: string): Error {
  return new Error(`${contexto}: ${mensagem}`)
}

/** O calendário de vagas (uma requisição na abertura). */
export async function abrirPainel(vendedor: string | null): Promise<PainelDeVagas> {
  const { data, error } = await supabase.rpc('plt_fn_vendedor_painel', { p_vendedor: vendedor })
  if (error) throw falha('Não deu para abrir as vagas', error.message)
  return data as PainelDeVagas
}

/** Um dia: as saídas com as paradas e os previstos (uma requisição no toque). */
export async function lerDia(dia: string, vendedor: string | null): Promise<DiaDaRota> {
  const { data, error } = await supabase.rpc('plt_fn_vendedor_dia', { p_dia: dia, p_vendedor: vendedor })
  if (error) throw falha('Não deu para abrir o dia', error.message)
  return data as DiaDaRota
}

/** A simulação: não grava nada. Sem dia = as melhores datas (até 5 saídas com vaga). */
export async function simular(p: { latitude: number; longitude: number; carga: number; dia: string | null }): Promise<Simulacao> {
  const { data, error } = await supabase.rpc('plt_fn_vendedor_simular', {
    p_latitude: p.latitude,
    p_longitude: p.longitude,
    p_carga: p.carga,
    p_dia: p.dia,
  })
  if (error) throw falha('Não deu para simular', error.message)
  return data as Simulacao
}

/** Os móveis do catálogo, por nome, paginados no servidor (cursor). */
export async function buscarMoveis(
  busca: string,
  depois: { nome: string; id: number } | null,
): Promise<{ unidade: string; itens: MovelDoCatalogo[]; tem_mais: boolean }> {
  const { data, error } = await supabase.rpc('plt_fn_vendedor_moveis', {
    p_busca: busca.trim() || null,
    p_depois_nome: depois?.nome ?? null,
    p_depois_id: depois?.id ?? null,
    p_limite: 20,
  })
  if (error) throw falha('Não deu para buscar os móveis', error.message)
  return data as { unidade: string; itens: MovelDoCatalogo[]; tem_mais: boolean }
}

/**
 * Os km e minutos a mais pelas ruas, calculados NO SERVIDOR (só no toque da
 * saída). A resposta traz só números — nunca o traçado nem os pontos da rota.
 */
export async function calcularAcrescimo(p: {
  dia: string
  caminhaoId: number
  rota: number
  latitude: number
  longitude: number
}): Promise<Acrescimo> {
  const { data, error } = await supabase.functions.invoke('calcular-rota', {
    body: { modo: 'acrescimo', dia: p.dia, caminhao_id: p.caminhaoId, rota: p.rota, ponto: [p.latitude, p.longitude] },
  })
  if (error) throw new Error('O serviço de rotas não respondeu agora — fica a estimativa em linha reta.')
  return data as Acrescimo
}

// ------------------------------------------------------------- textos da tela
export const ROTULO_DIA: Record<RotuloDia, string> = {
  folgado: 'Folgado',
  apertado: 'Apertado',
  lotado: 'Lotado',
  sem_saida: 'Sem saída',
}

export const ROTULO_ESTADO: Record<Exclude<EstadoPedido, null>, string> = {
  pronto: 'Pronto',
  em_producao: 'Em produção',
  no_pcp: 'No PCP',
}

/** As quatro partes da barra do dia, em porcentagem da capacidade (a soma nunca passa de 100). */
export function partesDaBarra(d: Pick<DiaDeVagas, 'capacidade' | 'na_rota' | 'reservado' | 'previsto'>): {
  naRota: number
  reservado: number
  previsto: number
  livre: number
} {
  const cap = Number(d.capacidade)
  if (!cap || cap <= 0) return { naRota: 0, reservado: 0, previsto: 0, livre: 0 }
  let resto = 100
  const parte = (v: number) => {
    const p = Math.min(Math.max((Number(v) / cap) * 100, 0), resto)
    resto -= p
    return p
  }
  const naRota = parte(d.na_rota)
  const reservado = parte(d.reservado)
  const previsto = parte(d.previsto)
  return { naRota, reservado, previsto, livre: resto }
}

/** "3 volumes", "1 volume" — a unidade que veio do banco. */
export function comUnidade(n: number, unidade: string): string {
  const v = Number(n)
  const texto = Number.isInteger(v) ? String(v) : v.toLocaleString('pt-BR', { maximumFractionDigits: 1 })
  if (unidade === 'volumes') return `${texto} ${v === 1 ? 'volume' : 'volumes'}`
  if (unidade === 'm3') return `${texto} m³`
  return `${texto} ${unidade}`
}

/** "ter., 15/12" */
export function diaCurto(iso: string): string {
  const [a, m, d] = iso.split('-').map(Number)
  const data = new Date(a, m - 1, d)
  const semana = data.toLocaleDateString('pt-BR', { weekday: 'short' })
  return `${semana} ${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}`
}

export function nomeDaSaida(s: { caminhao_nome: string; rota: number }): string {
  return `${s.caminhao_nome} · Saída ${s.rota}`
}
