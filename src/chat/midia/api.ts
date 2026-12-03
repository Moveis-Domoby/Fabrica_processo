import { supabase } from '@/lib/supabase'
import { mensagemDeErro } from '../rede'
import { ehSoLeitura } from '../soLeitura'

/**
 * As portas da frente de arquivos e áudio (SESSAO-61). Leitura só no clique
 * (a aba de mídia, quem ouviu, o espaço); o resto é POST.
 */
export const POR_PAGINA_MIDIA = 30

function falha(erro: { message: string }): Error {
  return new Error(mensagemDeErro(erro.message))
}

/** POST: eu ouvi este áudio (só a 1ª vez grava; o autor vê o microfone azul). */
export async function marcarOuvido(mensagemId: number): Promise<boolean> {
  const { data, error } = await supabase.rpc('plt_fn_chat_marcar_ouvido', { p_mensagem_id: mensagemId })
  if (error) throw falha(error)
  return data === true
}

export interface Ouvinte {
  usuario_id: string
  nome: string
  foto_caminho: string | null
  ouvido_em: string
  total: number
}

/** Quem ouviu o MEU áudio (os dados da mensagem), 20 por página, por nome. */
export async function quemOuviu(
  mensagemId: number,
  depois: { nome: string; id: string } | null,
): Promise<Ouvinte[]> {
  const { data, error } = await supabase.rpc('plt_fn_chat_ouvintes', {
    p_mensagem_id: mensagemId,
    p_depois_nome: depois?.nome ?? null,
    p_depois_id: depois?.id ?? null,
    p_limite: 20,
  })
  if (error) throw falha(error)
  return (data ?? []) as Ouvinte[]
}

export type AbaMidia = 'midia' | 'documento' | 'link'

export interface ArquivoDaMensagem {
  caminho: string
  nome: string
  mime: string
  tamanho: number
  largura?: number
  altura?: number
  duracao_s?: number
  miniatura?: string
  thumbhash?: string
  documento?: boolean
  /** Só no aparelho (a bolha local): a prévia do próprio arquivo. */
  local_url?: string
}

export interface ItemMidia {
  mensagem_id: number
  ordem?: number
  autor_id: string | null
  autor_nome: string
  criada_em: string
  arquivo?: ArquivoDaMensagem
  texto?: string
  links?: string[]
}

export interface CursorMidia {
  id: number
  ordem: number | null
}

/** Uma página de uma aba de "Mídia, links e documentos" (cursor = mensagem, ordem). */
export async function buscarMidia(conversaId: number, aba: AbaMidia, cursor: CursorMidia | null): Promise<ItemMidia[]> {
  // SESSAO-71: no grupo vazio do super admin, a porta dele (só leitura)
  const { data, error } = await supabase.rpc(ehSoLeitura(conversaId) ? 'plt_fn_chat_vazia_midia' : 'plt_fn_chat_midia', {
    p_conversa_id: conversaId,
    p_aba: aba,
    p_antes_id: cursor?.id ?? null,
    p_antes_ordem: cursor?.ordem ?? null,
    p_limite: POR_PAGINA_MIDIA,
  })
  if (error) throw falha(error)
  return (data ?? []) as ItemMidia[]
}

export function proximoCursor(pagina: ItemMidia[]): CursorMidia | null {
  if (pagina.length < POR_PAGINA_MIDIA) return null
  const u = pagina[pagina.length - 1]
  return { id: u.mensagem_id, ordem: u.ordem ?? null }
}

export interface EspacoBalde {
  balde: string
  arquivos: number
  bytes: number
}

export interface Espaco {
  baldes: EspacoBalde[]
  total_bytes: number
  limite_bytes: number
  banco_bytes: number
  banco_limite_bytes: number
  medido_em: string
}

/** O espaço dos arquivos (só admin): quanto cada armário usa, o total e o banco. */
export async function buscarEspaco(): Promise<Espaco> {
  const { data, error } = await supabase.rpc('plt_fn_chat_espaco')
  if (error) throw falha(error)
  return data as Espaco
}
