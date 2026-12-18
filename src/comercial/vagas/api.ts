import { supabase } from '@/lib/supabase'

/**
 * SESSAO-82 · O Painel do vendedor › Programação da rota.
 *
 * Tudo vem MONTADO do banco: o pedido de outro vendedor (ou sem vendedor, ou da
 * fábrica) chega só com posição, bairro, cidade, volumes e estado — a tela não
 * esconde nada, ela só mostra o que recebeu. A unidade da carga ("volumes") vem do
 * banco: quando a cubagem vier, muda a regra, não esta tela.
 *
 * SESSAO-82d · O "modo média" (provisório, ordem do dono): enquanto nenhum caminhão
 * está liberado para os vendedores, o limite do dia é a média de MÓVEIS que saiu
 * por dia nos últimos 60 dias (segunda a sexta e sábado à parte). O banco diz o
 * modo ("media" | "configurado") e a unidade ("moveis"); nada é calculado aqui.
 */
export type ModoVagas = 'media' | 'configurado'

/** As duas médias da hora (o limite do dia no modo média). */
export interface MediaDasVagas {
  semana: number
  sabado: number
  dias_semana: number
  dias_sabado: number
  de?: string
  ate?: string
}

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
  /** SESSAO-82d (modo média): o ocupado do dia (na rota + reservado + previsto) */
  ocupado?: number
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
  /** SESSAO-82d: ausente = o banco de antes (configurado) */
  modo?: ModoVagas
  media?: MediaDasVagas
}

/** SESSAO-82d: a tela tem dias para mostrar (o modo média sempre tem; o configurado, só com caminhão liberado). */
export function temVagas(p: Pick<PainelDeVagas, 'algum_caminhao' | 'modo'>): boolean {
  return p.modo === 'media' || p.algum_caminhao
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
  /** SESSAO-82d: nulo no modo média (a rota já programada não tem limite: o limite é do dia) */
  limite: number | null
  /** SESSAO-82b: o programado + as reservas que valem */
  ocupado: number
  na_rota?: number
  reservado?: number
  /** SESSAO-82b: "N pedidos de vaga aguardando" (sem dizer de quem; não segura vaga) */
  aguardando?: number
  reservas?: ReservaDaSaida[]
  paradas: ParadaDaSaida[]
}

export interface DiaDaRota {
  dia: string
  unidade: string
  vendedor_ligado: boolean
  aberto: boolean
  saidas: SaidaDoDia[]
  // SESSAO-82d · o modo média: o dia inteiro, em móveis
  modo?: ModoVagas
  limite?: number
  ocupado?: number
  na_rota?: number
  reservado?: number
  previsto?: number
  fechado?: boolean
  motivo?: string | null
  /** as reservas do dia (com ou sem caminhão); de outro vendedor, só bairro, cidade e móveis */
  reservas?: ReservaDaSaida[]
  aguardando?: number
  previstos: {
    quantidade: number
    volumes: number
    bairros: { bairro: string | null; cidade: string | null; pedidos: number; volumes: number }[]
    meus: { numero: number; seu: boolean; cliente: string; valor: number | null; bairro: string | null; cidade: string | null; volumes: number }[]
  }
}

export interface OpcaoSimulada {
  /** SESSAO-82d: "media" = a resposta é do DIA (o caminhão, se vier, é a melhor rota já programada) */
  modo?: ModoVagas
  dia: string
  caminhao_id: number | null
  caminhao_nome: string | null
  rota: number | null
  limite: number
  ocupado: number
  depois: number
  cabe: boolean
  passa_em: number
  posicao: number | null
  entre: [string, string] | null
  km_reta: number | null
  melhor?: boolean
  /** SESSAO-82b: os pedidos de vaga aguardando nesta saída */
  aguardando?: number
}

export interface Simulacao {
  modo?: ModoVagas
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
  if (unidade === 'moveis') return `${texto} ${v === 1 ? 'móvel' : 'móveis'}`
  return `${texto} ${unidade}`
}

/** SESSAO-82d: "X de Y móveis · N na rota · N reservados · N previstos" (o dia no modo média). */
export function textoDoDiaMedia(d: Pick<DiaDeVagas, 'ocupado' | 'capacidade' | 'na_rota' | 'reservado' | 'previsto'>, unidade: string): string {
  const partes = [`${Number(d.ocupado ?? 0)} de ${comUnidade(d.capacidade, unidade)}`]
  if (Number(d.na_rota) > 0) partes.push(`${Number(d.na_rota)} na rota`)
  if (Number(d.reservado) > 0) partes.push(`${Number(d.reservado)} reservados`)
  if (Number(d.previsto) > 0) partes.push(`${Number(d.previsto)} previstos`)
  return partes.join(' · ')
}

/** "ter., 15/12" */
export function diaCurto(iso: string): string {
  const [a, m, d] = iso.split('-').map(Number)
  const data = new Date(a, m - 1, d)
  // SESSAO-82d: a maiúscula só no dia da semana (o "capitalize" da tela punha maiúscula em tudo o que vem depois)
  const semana = data.toLocaleDateString('pt-BR', { weekday: 'short' }).replace(/^./, (c) => c.toUpperCase())
  return `${semana} ${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}`
}

export function nomeDaSaida(s: { caminhao_nome: string | null; rota: number | null }): string {
  return `${s.caminhao_nome ?? 'Caminhão'} · Saída ${s.rota ?? '?'}`
}

/** SESSAO-82d: a saída, ou "o dia (caminhão a definir)" no pedido só do dia. */
export function saidaOuDia(s: { caminhao_id: number | null; caminhao_nome: string | null; rota: number | null }): string {
  return s.caminhao_id == null ? 'o dia (caminhão a definir)' : nomeDaSaida(s)
}

// ---------------------------------------------------------------------------
// SESSAO-82b · O pedido de vaga e a reserva com prazo (o lado do vendedor)
// ---------------------------------------------------------------------------

export type EstadoVaga =
  | 'aguardando'
  | 'aprovada'
  | 'recusada'
  | 'vencida'
  | 'cumprida'
  | 'remarcada'
  | 'desfeita'
  | 'cancelada'

export interface MovelDaVaga {
  tiny_id: number | null
  nome: string
  quantidade: number
  /** a carga de UMA unidade */
  carga: number
}

export interface SugestaoDeVaga {
  dia: string
  /** SESSAO-82d: nulo = a sugestão só do dia (modo média) */
  caminhao_id: number | null
  caminhao_nome: string | null
  rota: number | null
}

export interface PedidoDeVaga {
  id: number
  estado: EstadoVaga
  dia: string
  /** SESSAO-82d: nulo = o pedido só do dia (modo média) */
  caminhao_id: number | null
  caminhao_nome: string | null
  rota: number | null
  posicao: number | null
  moveis: MovelDaVaga[]
  /** SESSAO-82d: a soma das quantidades (os móveis) */
  moveis_n?: number
  carga: number
  unidade: string
  valor: number
  endereco: string
  bairro: string | null
  cidade: string | null
  latitude: number
  longitude: number
  cliente_nome: string | null
  observacao: string | null
  km_mais: number | null
  min_mais: number | null
  validade_ate: string | null
  motivo: string | null
  anterior_id: number | null
  sugestoes: SugestaoDeVaga[]
  pedido: { id: number; numero: number } | null
  /** R2: a recusa que já tem um pedido seguinte (a data aceita ou outra pedida) */
  tem_seguinte?: boolean
  programacao: { dia: string; caminhao_id: number; rota: number } | null
  criado_em: string
  respondido_em: string | null
  respondido_por: string | null
}

export interface ReservaDaSaida {
  tipo: 'reserva'
  seu: boolean
  bairro: string | null
  cidade: string | null
  volumes: number
  // só na reserva do próprio vendedor (ou para quem vê tudo)
  id?: number
  cliente?: string
  valor?: number
  endereco?: string
  moveis?: MovelDaVaga[]
  validade_ate?: string | null
  numero?: number | null
}

/** Pedir esta vaga (aguardando: não segura vaga). A chave do gesto: o toque repetido não dobra. */
export async function pedirVaga(p: {
  chave: string
  dia: string
  /** SESSAO-82d: nulos no modo média (o pedido é só do dia) */
  caminhaoId: number | null
  rota: number | null
  latitude: number
  longitude: number
  endereco: string
  bairro: string
  cidade: string
  moveis: { tiny_id: number | null; nome: string; quantidade: number; carga: number }[]
  valor: number
  cliente: string | null
  observacao: string | null
  kmMais: number | null
  minMais: number | null
  anteriorId: number | null
}): Promise<{ id: number; repetido: boolean; passa_em?: number }> {
  const { data, error } = await supabase.rpc('plt_fn_vaga_pedir', {
    p_chave: p.chave,
    p_dia: p.dia,
    p_caminhao_id: p.caminhaoId,
    p_rota: p.rota,
    p_latitude: p.latitude,
    p_longitude: p.longitude,
    p_endereco: p.endereco,
    p_bairro: p.bairro,
    p_cidade: p.cidade,
    p_moveis: p.moveis,
    p_valor: p.valor,
    p_cliente: p.cliente,
    p_observacao: p.observacao,
    p_km_mais: p.kmMais,
    p_min_mais: p.minMais,
    p_anterior_id: p.anteriorId,
  })
  if (error) throw falha('Não deu para pedir a vaga', error.message)
  return data as { id: number; repetido: boolean; passa_em?: number }
}

/** "Meus pedidos de vaga" — paginado no servidor por cursor (o id). */
export async function meusPedidosDeVaga(
  vendedor: string | null,
  antesId: number | null,
): Promise<{ itens: PedidoDeVaga[]; tem_mais: boolean; unidade: string; meus: boolean }> {
  const { data, error } = await supabase.rpc('plt_fn_vagas_minhas', {
    p_vendedor: vendedor,
    p_antes_id: antesId,
    p_limite: 20,
  })
  if (error) throw falha('Não deu para abrir os pedidos de vaga', error.message)
  return data as { itens: PedidoDeVaga[]; tem_mais: boolean; unidade: string; meus: boolean }
}

export async function cancelarPedidoDeVaga(id: number): Promise<void> {
  const { error } = await supabase.rpc('plt_fn_vaga_cancelar', { p_id: id })
  if (error) throw falha('Não deu para cancelar', error.message)
}

export interface PedidoParaLigar {
  pedido_id: number
  numero: number
  cliente: string
  bairro: string | null
  cidade: string | null
  data_prevista: string | null
  volumes: number
}

/** Os pedidos do vendedor, vivos e sem programação (no toque de "Ligar ao pedido do Tiny"). */
export async function pedidosParaLigar(id: number): Promise<{ ligado: boolean; unidade?: string; itens: PedidoParaLigar[] }> {
  const { data, error } = await supabase.rpc('plt_fn_vaga_pedidos_para_ligar', { p_id: id })
  if (error) throw falha('Não deu para buscar os seus pedidos', error.message)
  return data as { ligado: boolean; unidade?: string; itens: PedidoParaLigar[] }
}

export async function ligarAoPedido(id: number, pedidoId: number): Promise<void> {
  const { error } = await supabase.rpc('plt_fn_vaga_ligar', { p_id: id, p_pedido_id: pedidoId })
  if (error) throw falha('Não deu para ligar ao pedido', error.message)
}

/** "Aceitar esta data": vira reserva na hora se ainda couber; senão, pedido novo aguardando. */
export async function aceitarDataSugerida(
  id: number,
  indice: number,
  chave: string,
): Promise<{ id: number; estado?: 'aprovada' | 'aguardando'; repetido: boolean; passa_em?: number }> {
  const { data, error } = await supabase.rpc('plt_fn_vaga_aceitar_sugestao', { p_id: id, p_indice: indice, p_chave: chave })
  if (error) throw falha('Não deu para aceitar a data', error.message)
  return data as { id: number; estado?: 'aprovada' | 'aguardando'; repetido: boolean; passa_em?: number }
}

export const ROTULO_ESTADO_VAGA: Record<EstadoVaga, string> = {
  aguardando: 'Aguardando a logística',
  aprovada: 'Reservada',
  recusada: 'Recusada',
  vencida: 'Vencida',
  cumprida: 'Cumprida',
  remarcada: 'Remarcada',
  desfeita: 'Desfeita pela logística',
  cancelada: 'Cancelada',
}

/** "16/12 às 14:30" (hora de Natal) */
export function quandoCurto(iso: string): string {
  const d = new Date(iso)
  const dia = d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', timeZone: 'America/Fortaleza' })
  const hora = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Fortaleza' })
  return `${dia} às ${hora}`
}

// R2 (a lei: uma leitura por toque): o gesto desta tela muda o banco, e o banco manda o
// sinal ao vivo "o dia mudou" — o ECO do próprio gesto. A tela já relê o que precisa no fim
// do gesto; o eco que chega logo depois é ignorado (não é relógio: só compara a hora do
// gesto com a do sinal).
let ultimoGesto = 0
export function marcarMeuGesto(): void {
  ultimoGesto = Date.now()
}
export function ehEcoDoMeuGesto(agora = Date.now(), janelaMs = 5000): boolean {
  return agora - ultimoGesto < janelaMs
}

/** "Simular" só libera com o endereço achado ou o pino mexido (o pino parado na fábrica dá "0 km a mais"). */
export function pinoPronto(p: { achado: boolean; mexido: boolean }): boolean {
  return p.achado || p.mexido
}
