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

/**
 * SESSAO-91: marcar "Não avisar" exige o motivo (o banco também recusa sem ele);
 * desmarcar (naoAvisar = false) não pede motivo. Marcado de novo com outro
 * motivo = trocar o motivo.
 */
export async function marcarNaoAvisar(
  cardId: number,
  naoAvisar: boolean,
  motivo: MotivoNaoAvisar | null = null,
  texto: string | null = null,
): Promise<void> {
  const { error } = await supabase.rpc('plt_fn_programacao_nao_avisar', {
    p_card_id: cardId,
    p_nao_avisar: naoAvisar,
    p_motivo: naoAvisar ? motivo : null,
    p_texto: naoAvisar && motivo === 'outro' ? texto : null,
  })
  if (error) throw new Error(error.message)
}

// ----------------------------------------------------------------------------
// SESSAO-91 · os motivos do "Não avisar" (o banco guarda o código; o texto mora aqui)
// ----------------------------------------------------------------------------
export type MotivoNaoAvisar = 'cliente_pediu' | 'ja_combinado' | 'sem_whatsapp' | 'outro'

export const MOTIVOS_NAO_AVISAR: { valor: MotivoNaoAvisar; titulo: string; curto: string }[] = [
  { valor: 'cliente_pediu', titulo: 'Cliente pediu para não receber mensagem', curto: 'Cliente pediu' },
  { valor: 'ja_combinado', titulo: 'Entrega já combinada direto com o cliente', curto: 'Já combinado' },
  { valor: 'sem_whatsapp', titulo: 'Número sem WhatsApp ou errado', curto: 'Sem WhatsApp' },
  { valor: 'outro', titulo: 'Outro', curto: 'Outro' },
]

/** O texto do "Outro": de 5 a 300 letras (sem contar os espaços das pontas). */
export const TEXTO_OUTRO_MIN = 5
export const TEXTO_OUTRO_MAX = 300

/** O que falta para confirmar (null = pode confirmar). */
export function faltaNoMotivo(motivo: MotivoNaoAvisar | '' | null | undefined, texto: string): string | null {
  if (!motivo) return 'Escolha o motivo.'
  if (motivo !== 'outro') return null
  const n = texto.trim().length
  if (n < TEXTO_OUTRO_MIN) return `Escreva o motivo (pelo menos ${TEXTO_OUTRO_MIN} letras).`
  if (n > TEXTO_OUTRO_MAX) return `O motivo pode ter até ${TEXTO_OUTRO_MAX} letras.`
  return null
}

const NAO_INFORMADO = 'motivo não informado'

/** O motivo em língua de gente: o inteiro (detalhe) ou o curto (selo). */
export function rotuloDoMotivoNaoAvisar(motivo: string | null | undefined, texto?: string | null, curto = false): string {
  const m = MOTIVOS_NAO_AVISAR.find((x) => x.valor === motivo)
  if (!m) return NAO_INFORMADO
  if (m.valor !== 'outro') return curto ? m.curto : m.titulo
  const t = (texto ?? '').trim()
  if (!t) return 'Outro'
  if (!curto) return `Outro: ${t}`
  return t.length > 28 ? `${t.slice(0, 27).trimEnd()}…` : t
}

/** O detalhe do motivo (o texto inteiro, quem marcou e quando). */
export function detalheDoNaoAvisar(s: SeloDoAviso | null | undefined): string {
  if (!s) return ''
  if (!s.nao_avisar_motivo) return 'O motivo não foi informado (marcado antes de o motivo ser obrigatório).'
  const quem = s.nao_avisar_por ? ` Marcado por ${s.nao_avisar_por}` : ''
  const quando = s.nao_avisar_em ? `${quem ? '' : ' Marcado'} em ${diaEHora(s.nao_avisar_em)}` : ''
  return `${rotuloDoMotivoNaoAvisar(s.nao_avisar_motivo, s.nao_avisar_texto)}.${quem}${quando}${quem || quando ? '.' : ''}`
}

const diaEHora = (iso: string) => {
  const d = new Date(iso)
  const dia = d.toLocaleDateString('pt-BR', { timeZone: 'America/Fortaleza', day: '2-digit', month: '2-digit' })
  return `${dia} às ${horaDe(iso)}`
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
  /** SESSAO-91: o motivo do "Não avisar" (código), o texto do "Outro", quem marcou e quando. */
  nao_avisar_motivo?: MotivoNaoAvisar
  nao_avisar_texto?: string
  nao_avisar_por?: string
  nao_avisar_em?: string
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
  // SESSAO-91: antes da rodada, "Não avisar · <motivo>"; depois, "Não avisado: <motivo>"
  if (s.nao_avisar && s.situacao === 'agendado')
    return { texto: `Não avisar · ${rotuloDoMotivoNaoAvisar(s.nao_avisar_motivo, s.nao_avisar_texto, true)}`, tom: 'neutro' }
  if (s.motivo === 'nao_avisar' && (s.situacao === 'nao_avisado' || s.nao_avisar))
    return { texto: `Não avisado: ${rotuloDoMotivoNaoAvisar(s.nao_avisar_motivo, s.nao_avisar_texto, true)}`, tom: s.nao_avisar ? 'neutro' : 'atencao' }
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
