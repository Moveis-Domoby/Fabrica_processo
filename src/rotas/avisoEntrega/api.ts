// SESSAO-80: a mensagem da véspera vista da tela. A configuração e a rota leem
// pelas portas do banco; o "Enviar teste agora" chama a função aviso-entrega (a
// chave da Interleads mora no servidor).
import { supabase } from '@/lib/supabase'
import { mensagemDaFuncao } from '@/comercial/lib/disparo/interleads'
import { horaCurta, lerConfigAviso } from '../../../supabase/functions/_shared/aviso-entrega-puro.ts'
import type { ConfigAviso } from '../../../supabase/functions/_shared/aviso-entrega-puro.ts'

export interface ProximaRota {
  dia: string
  amanha: boolean
  pedidos: number
  clientes: number
  sem_celular: number
  nao_avisar: number
  exemplo: {
    numero: number
    cliente_nome: string
    telefone: string | null
    endereco_curto: string | null
    rota: number
    janela_inicio: string
    janela_fim: string
  } | null
}

export interface AvisoDoTeste {
  id: number
  modo: 'teste' | 'amostra'
  telefone: string
  cliente_nome: string
  numeros: number[]
  dia_entrega: string
  situacao: string
  motivo: string | null
  criado_em: string
  enviado_em: string | null
  resposta: string | null
  respondido_em: string | null
  conversa_id: number | null
}

export interface EstadoAvisoEntrega {
  config: ConfigAviso
  atualizado_em: string | null
  atualizado_por: string | null
  respostas_ligadas: boolean
  proxima_rota: ProximaRota | null
  ultimo_teste: AvisoDoTeste[]
  ultima_rodada: { em: string; dia: string; resultado: 'ok' | 'sem_rota'; criados: number; manual: boolean } | null
}

export async function buscarAvisoEntrega(): Promise<EstadoAvisoEntrega> {
  const { data, error } = await supabase.rpc('plt_fn_aviso_entrega_config')
  if (error) throw new Error(error.message)
  return {
    config: lerConfigAviso(data.config),
    atualizado_em: data.config?.atualizado_em ?? null,
    atualizado_por: data.config?.atualizado_por ?? null,
    respostas_ligadas: !!data.respostas_ligadas,
    proxima_rota: data.proxima_rota ?? null,
    ultimo_teste: data.ultimo_teste ?? [],
    ultima_rodada: data.ultima_rodada ?? null,
  }
}

/** Grava a configuração inteira (o banco confere o essencial e registra o que mudou). */
export async function salvarAvisoEntrega(config: ConfigAviso): Promise<EstadoAvisoEntrega> {
  const { error } = await supabase.rpc('plt_fn_aviso_entrega_salvar', { p_config: config })
  if (error) throw new Error(error.message)
  return buscarAvisoEntrega()
}

export interface ClienteDaBase {
  id: number
  nome: string
  telefone: string
}
export async function buscarClientesDoTeste(busca: string, deslocamento = 0): Promise<{ itens: ClienteDaBase[]; mais: boolean }> {
  const { data, error } = await supabase.rpc('plt_fn_aviso_entrega_clientes', {
    p_busca: busca,
    p_limite: 10,
    p_deslocamento: deslocamento,
  })
  if (error) throw new Error(error.message)
  return data ?? { itens: [], mais: false }
}

export async function enviarTesteAgora(): Promise<{ enviados: number; tentar_depois: number; falharam: number }> {
  const { data, error } = await supabase.functions.invoke('aviso-entrega', { body: { acao: 'testar_agora' } })
  if (error) throw new Error(await mensagemDaFuncao(error))
  return data
}

/** O "Sai às" de uma rota ('HH:MM'; null = volta ao padrão da Configuração). */
export async function definirSaiAs(dia: string, caminhaoId: number, rota: number, saiAs: string | null): Promise<void> {
  const { error } = await supabase.rpc('plt_fn_rota_sai_as', {
    p_data: dia,
    p_caminhao_id: caminhaoId,
    p_rota: rota,
    p_sai_as: saiAs,
  })
  if (error) throw new Error(error.message)
}

export async function marcarNaoAvisar(cardId: number, naoAvisar: boolean): Promise<void> {
  const { error } = await supabase.rpc('plt_fn_programacao_nao_avisar', { p_card_id: cardId, p_nao_avisar: naoAvisar })
  if (error) throw new Error(error.message)
}

// ----------------------------------------------------------------------------
// Os selos da rota (o banco manda o dado; o texto mora aqui)
// ----------------------------------------------------------------------------
export interface SeloDoAviso {
  situacao: 'agendado' | 'pendente' | 'enviando' | 'tentar' | 'enviado' | 'falhou' | 'nao_avisado'
  motivo?: string
  resposta?: string
  modo?: string
  enviado_em?: string
  respondido_em?: string
  conversa_id?: number
  janela_inicio?: string
  janela_fim?: string
  horario?: string
  nao_avisar?: boolean
}
export interface RotaDoAviso {
  sai_as: string
  sai_as_definido?: boolean
  janela_inicio: string
  janela_fim: string
  situacao?: string
  enviada?: { em: string; inicio: string; fim: string }
  removidos?: { numeros: number[]; cliente_nome: string; respondido_em: string; conversa_id: number | null }[]
}

export type TomDoSelo = 'bom' | 'atencao' | 'neutro' | 'perigo'

const MOTIVOS: Record<string, string> = {
  sem_celular: 'sem celular',
  nao_avisar: 'não avisar',
}

/** O texto do selo do pedido (null = nenhum). */
export function textoDoSelo(s: SeloDoAviso | null | undefined): { texto: string; tom: TomDoSelo; conversa?: number } | null {
  if (!s) return null
  if (s.nao_avisar && (s.situacao === 'agendado' || s.motivo === 'nao_avisar')) return { texto: 'Não avisado: não avisar', tom: 'neutro' }
  switch (s.situacao) {
    case 'agendado':
    case 'pendente':
      return { texto: `Aviso sai às ${horaCurta(s.horario ?? '18:15')}`, tom: 'neutro' }
    case 'enviando':
    case 'tentar':
      return { texto: 'Enviando o aviso', tom: 'neutro' }
    case 'nao_avisado':
    case 'falhou': {
      const motivo = s.motivo ? (MOTIVOS[s.motivo] ?? (s.situacao === 'falhou' ? 'falhou' : s.motivo)) : 'falhou'
      return { texto: `Não avisado: ${motivo}`, tom: 'atencao' }
    }
    case 'enviado':
      switch (s.resposta) {
        case 'confirmou':
          return { texto: 'Cliente confirmou entrega', tom: 'bom', conversa: s.conversa_id }
        case 'logistica':
          return { texto: 'Cliente quer falar com a logística', tom: 'atencao', conversa: s.conversa_id }
        case 'texto_depois_lembrete':
          return { texto: 'Cliente respondeu por mensagem', tom: 'atencao', conversa: s.conversa_id }
        case 'nao_confirmou':
          return { texto: 'Cliente não confirmou', tom: 'perigo', conversa: s.conversa_id }
        default:
          return { texto: 'Aviso enviado', tom: 'neutro', conversa: s.conversa_id }
      }
  }
  return null
}

/** O cliente já recebeu a janela? (para lembrar ao tirar ou reprogramar) */
export function lembreteDoAvisado(s: SeloDoAviso | null | undefined): string | null {
  if (!s || s.situacao !== 'enviado' || s.modo === 'amostra') return null
  const janela = s.janela_inicio && s.janela_fim ? ` (${horaCurta(s.janela_inicio)} às ${horaCurta(s.janela_fim)})` : ''
  return `Este cliente já recebeu a mensagem da entrega de amanhã${janela}. Combine com ele.`
}

export const horaDe = (iso: string | null | undefined) =>
  iso
    ? new Date(iso).toLocaleTimeString('pt-BR', { timeZone: 'America/Fortaleza', hour: '2-digit', minute: '2-digit' })
    : ''
