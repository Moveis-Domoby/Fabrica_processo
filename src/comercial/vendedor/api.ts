import { supabase } from '@/lib/supabase'

/**
 * SESSAO-83 · Painel do vendedor › Meus clientes e Meus resultados.
 *
 * Tudo vem MONTADO do banco (uma requisição por aba, uma por toque): a regra de
 * venda (sem cancelado nem devolvido), a pessoa (CPF/CNPJ → telefone → cadastro),
 * o grupo de cada pedido em aberto e a frase da situação. A tela só formata.
 * O vendedor comum recebe só o que é dele — decidido no servidor.
 */

export type FiltroClientes = 'aberto' | '60' | '90' | '180' | 'todos'
export type EstadoPedidoVivo = 'no_pcp' | 'em_producao' | 'pronto'

/** grupo: 1 atrasado · 2 sai hoje · 3 previsto para hoje sem caminhão · 4 próximos · 5 retirada pronta · 6 sem data */
export type GrupoAberto = 1 | 2 | 3 | 4 | 5 | 6

export interface SituacaoVivo {
  estado: EstadoPedidoVivo
  prontas: number
  pecas: number
  nota: string | null
  destaque: boolean
  retirada: boolean
}

export interface LinhaAberto {
  chave: string
  grupo: GrupoAberto
  pessoa: string
  numero: number
  valor: number
  data: string | null
  prevista: string | null
  retirada: boolean
  cliente: string
  telefone: string
  bairro: string | null
  cidade: string | null
  itens: number
  item: string | null
  situacao: SituacaoVivo | null
}

export interface LinhaCliente {
  chave: string
  pessoa: string
  cliente: string
  telefone: string
  bairro: string | null
  cidade: string | null
  pedidos: number
  total: number
  ultima: string | null
  dias: number | null
}

export interface VendedorDaLista {
  id: string
  nome: string
}

export interface RespostaClientes {
  hoje: string
  vendedor_id: string | null
  vendedor_ligado: boolean
  ver_todos: boolean
  vendedores: VendedorDaLista[]
  filtro: FiltroClientes
  contagens: Record<FiltroClientes, number>
  grupos: Partial<Record<string, number>>
  linhas: (LinhaAberto | LinhaCliente)[]
  tem_mais: boolean
  depois: string | null
}

export interface PedidoDaJanela {
  chave: string
  numero: number
  data: string | null
  valor: number
  estado: 'venda' | 'cancelado' | 'devolvido'
  entregue_dia: string | null
  situacao: SituacaoVivo | null
  grupo: GrupoAberto | null
  prevista: string | null
  itens: string[]
}

export interface RespostaJanela {
  hoje: string
  pessoa: string
  cliente: string
  telefone: string
  bairro: string | null
  cidade: string | null
  pedidos: number
  total: number
  lista: PedidoDaJanela[]
  tem_mais: boolean
  antes: string | null
}

export interface MesDoGrafico {
  mes: string
  ate: number
  resto: number
  vendas: number
}

export interface RespostaResultados {
  hoje: string
  vendedor_id: string | null
  vendedor_ligado: boolean
  ver_todos: boolean
  vendedores: VendedorDaLista[]
  meses: string[]
  mes?: string
  mes_aberto?: boolean
  sem_dias_fechados?: boolean
  periodo?: { de: string; ate: string; de_antes: string; ate_antes: string }
  corte?: number | null
  numeros?: {
    faturamento: number
    vendas: number
    clientes: number
    faturamento_antes: number
    vendas_antes: number
    clientes_antes: number
  }
  quem?: { novos: number; voltaram: number; novos_antes: number; voltaram_antes: number }
  prazo?: {
    sem_registro: boolean
    entregues: number
    no_prazo: number
    sem_registro_antes: boolean
    entregues_antes: number
    no_prazo_antes: number
  }
  grafico?: MesDoGrafico[]
  moveis?: { descricao: string; unidades: number; valor: number }[]
  fora?: { cancelados: number; valor_cancelados: number; devolvidos: number; valor_devolvidos: number }
}

async function chamar<T>(porta: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(porta, args)
  if (error) throw new Error(error.message || 'Não consegui abrir agora. Tente de novo em instantes.')
  return data as T
}

export const abrirClientes = (p: { vendedor: string | null; filtro: FiltroClientes; busca: string; depois: string | null }) =>
  chamar<RespostaClientes>('plt_fn_vendedor_clientes', {
    p_vendedor: p.vendedor,
    p_filtro: p.filtro,
    p_busca: p.busca.trim() || null,
    p_depois: p.depois,
    p_limite: 50,
  })

export const abrirCliente = (pessoa: string, vendedor: string | null, antes: string | null) =>
  chamar<RespostaJanela>('plt_fn_vendedor_cliente', { p_pessoa: pessoa, p_vendedor: vendedor, p_antes: antes, p_limite: 20 })

export const abrirResultados = (vendedor: string | null, mes: string | null) =>
  chamar<RespostaResultados>('plt_fn_vendedor_resultados', { p_vendedor: vendedor, p_mes: mes ? `${mes}-01` : null })

// ---------------------------------------------------------------- os grupos

export const GRUPOS: { grupo: GrupoAberto; nome: string; nota: string }[] = [
  { grupo: 1, nome: 'Atrasados', nota: 'A data prevista passou e o pedido não está na rota de hoje' },
  { grupo: 2, nome: 'Saem hoje', nota: 'Programados na rota de hoje' },
  { grupo: 3, nome: 'Previstos para hoje, sem caminhão', nota: 'A logística ainda não programou' },
  { grupo: 4, nome: 'Próximos dias', nota: '' },
  { grupo: 5, nome: 'Prontos, esperando retirada', nota: '' },
  { grupo: 6, nome: 'Sem data prevista', nota: 'Falta combinar a data com o cliente' },
]

export const FILTROS: { filtro: FiltroClientes; nome: string }[] = [
  { filtro: 'aberto', nome: 'Pedido em aberto' },
  { filtro: '60', nome: 'Sem comprar há 60 dias' },
  { filtro: '90', nome: 'Há 90 dias' },
  { filtro: '180', nome: 'Há 180 dias' },
  { filtro: 'todos', nome: 'Todos' },
]

export const ROTULO_ESTADO_VIVO: Record<EstadoPedidoVivo, string> = {
  no_pcp: 'No PCP',
  em_producao: 'Em produção',
  pronto: 'Pronto',
}

// ---------------------------------------------------------------- os formatos

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']

/** "dd/mm" (com o ano quando não é o do dia de hoje). */
export function dataCurta(iso: string | null | undefined, hoje: string): string {
  if (!iso) return ''
  const [a, m, d] = iso.slice(0, 10).split('-')
  return `${d}/${m}${a === hoje.slice(0, 4) ? '' : `/${a}`}`
}

/** "dd/mm/aaaa" */
export function dataCheia(iso: string | null | undefined): string {
  if (!iso) return ''
  const [a, m, d] = iso.slice(0, 10).split('-')
  return `${d}/${m}/${a}`
}

function diasEntre(de: string, ate: string): number {
  return Math.round((Date.parse(`${ate.slice(0, 10)}T12:00:00Z`) - Date.parse(`${de.slice(0, 10)}T12:00:00Z`)) / 864e5)
}

/** A segunda linha do "Previsto": os dias de atraso (só no grupo dos atrasados), "hoje" ou nada. */
export function textoAtraso(prevista: string | null, hoje: string, grupo: GrupoAberto): string {
  if (!prevista) return ''
  if (grupo === 1 && prevista < hoje) {
    const n = diasEntre(prevista, hoje)
    return n === 1 ? '1 dia de atraso' : `${n} dias de atraso`
  }
  return prevista === hoje ? 'hoje' : ''
}

/** O "Previsto" do cartão do celular: o atraso, ou "Previsto dd/mm", ou "Sem data prevista". */
export function previstoCurto(prevista: string | null, hoje: string, grupo: GrupoAberto): string {
  if (!prevista) return 'Sem data prevista'
  const atraso = textoAtraso(prevista, hoje, grupo)
  return atraso && atraso !== 'hoje' ? atraso : `Previsto ${dataCurta(prevista, hoje)}`
}

/** "há 99 dias" / "ontem" / "hoje" */
export function haQuantosDias(dias: number | null): string {
  if (dias === null || dias === undefined) return ''
  if (dias <= 0) return 'hoje'
  return dias === 1 ? 'ontem' : `há ${dias} dias`
}

/** O telefone só com dígitos, no formato de gente: (84) 99999-1234 */
export function telefoneDeGente(digitos: string | null | undefined): string {
  const d = (digitos ?? '').replace(/\D/g, '')
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`
  if (d.length === 9) return `${d.slice(0, 5)}-${d.slice(5)}`
  if (d.length === 8) return `${d.slice(0, 4)}-${d.slice(4)}`
  return d
}

const NUM = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 2 })
const INTEIRO = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 })

/** R$ com centavos só quando há (R$ 599 · R$ 25.585,20) */
export function reais(n: number | null | undefined): string {
  const v = Number(n ?? 0)
  return `R$ ${Number.isInteger(v) ? INTEIRO.format(v) : new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(v)}`
}

export function reaisInteiro(n: number | null | undefined): string {
  return `R$ ${INTEIRO.format(Math.round(Number(n ?? 0)))}`
}

export function numero(n: number | null | undefined): string {
  return NUM.format(Number(n ?? 0))
}

/** "R$ 124 mil" (no celular sem o R$) · "sem vendas" */
export function mil(n: number, curto = false): string {
  if (!n) return curto ? '0' : 'sem vendas'
  const v = n >= 1000 ? `${INTEIRO.format(Math.round(n / 1000))} mil` : INTEIRO.format(Math.round(n))
  return curto ? v : `R$ ${v}`
}

/** "Dezembro de 2026" a partir de "2026-12" */
export function nomeDoMes(mes: string): string {
  const [a, m] = mes.split('-')
  const nome = MESES[Number(m) - 1] ?? ''
  return `${nome.charAt(0).toUpperCase()}${nome.slice(1)} de ${a}`
}

export function mesMinusculo(iso: string): string {
  return MESES[Number(iso.slice(5, 7)) - 1] ?? ''
}

export function mesAbreviado(mes: string): string {
  return mesMinusculo(`${mes}-01`).slice(0, 3)
}

function trecho(de: string, ate: string): string {
  const d1 = Number(de.slice(8, 10))
  const d2 = Number(ate.slice(8, 10))
  const nome = mesMinusculo(de)
  return d1 === d2 ? `${d1} de ${nome}` : `${d1} a ${d2} de ${nome}`
}

/** "1 a 22 de dezembro, comparado com 1 a 22 de novembro" */
export function textoDoPeriodo(r: Pick<RespostaResultados, 'periodo' | 'sem_dias_fechados'>): string {
  if (!r.periodo) return ''
  if (r.sem_dias_fechados) return 'Ainda sem dias fechados'
  return `${trecho(r.periodo.de, r.periodo.ate)}, comparado com ${trecho(r.periodo.de_antes, r.periodo.ate_antes)}`
}

/** A diferença em %: "▲ 12%", "▼ 9%", "Igual" — sem base anterior, nada. */
export function diferenca(agora: number, antes: number): { texto: string; sobe: boolean | null } | null {
  if (!antes) return null
  const p = Math.round(((agora - antes) / antes) * 100)
  if (p === 0) return { texto: 'Igual', sobe: null }
  return { texto: `${p > 0 ? '▲' : '▼'} ${Math.abs(p)}%`, sobe: p > 0 }
}

/** "Estante Basic 15 nichos - Branca - 90 × 182 × 30" → { nome, detalhe: "Branca · 90 × 182 × 30" } */
export function partesDoMovel(descricao: string): { nome: string; detalhe: string } {
  const partes = descricao.split(' - ').map((p) => p.trim()).filter(Boolean)
  return { nome: partes[0] ?? descricao, detalhe: partes.slice(1).join(' · ') }
}

/** O que vai embaixo do número do pedido: o móvel (quando é 1) ou "N itens". */
export function resumoDosItens(itens: number, item: string | null): string {
  if (itens === 1 && item) return partesDoMovel(item).nome
  return itens === 1 ? '1 item' : `${itens} itens`
}

export function lugar(bairro: string | null, cidade: string | null, retirada = false): string {
  if (retirada) return 'Retirada na loja'
  return [bairro, cidade].filter(Boolean).join(', ')
}

/** Copia o telefone (só os dígitos, sem formatação estranha) — o telefone é só para copiar. */
export async function copiarTelefone(digitos: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(telefoneDeGente(digitos))
    return true
  } catch {
    return false
  }
}
