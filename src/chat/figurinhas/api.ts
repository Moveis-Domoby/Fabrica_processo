import { supabase } from '@/lib/supabase'
import { mensagemDeErro } from '../rede'

/**
 * SESSAO-62 · a camada de dados das figurinhas. Leitura só por porta e por
 * página; abrir a aba Figurinhas = UMA ida (pacotes + a 1ª página das
 * minhas); um pacote = uma ida no clique. O arquivo mora no balde PÚBLICO
 * `plt-figurinhas`, com o nome = o resumo (sha256) do conteúdo: o endereço
 * se calcula aqui, sem perguntar nada ao servidor, e o navegador guarda a
 * figurinha em cache para sempre (o mesmo nome é sempre o mesmo arquivo).
 */
export const BALDE_FIGURINHAS = 'plt-figurinhas'
export const POR_PAGINA_FIGURINHAS = 60
/** P9 (o limite do WhatsApp): parada até 100 kB; animada até 500 kB. */
export const MAX_PARADA = 100 * 1024
export const MAX_ANIMADA = 500 * 1024

export interface Figurinha {
  id: number
  sha256: string
  animada: boolean
  favorita?: boolean
  minha?: boolean
  usada_em?: string
  ordem?: number
}
export interface PacoteFigurinhas {
  id: number
  nome: string
  empresa: boolean
  qtd: number
  capa: string | null
}
export interface AberturaFigurinhas {
  admin: boolean
  pacotes: PacoteFigurinhas[]
  minhas: Figurinha[]
  limite: number
}
export interface EstadoFigurinha {
  figurinha_id: number
  minha: boolean
  favorita: boolean
}
export type AcaoFigurinha = 'adicionar' | 'favoritar' | 'desfavoritar' | 'remover' | 'por_no_pacote' | 'tirar_do_pacote' | 'mover'

function falha(erro: { message: string }): Error {
  return new Error(mensagemDeErro(erro.message))
}

export const caminhoDaFigurinha = (sha256: string) => `figurinhas/${sha256}.webp`

/** O endereço público da figurinha (calculado aqui — nenhuma ida ao servidor). */
export function urlDaFigurinha(sha256: string): string {
  return supabase.storage.from(BALDE_FIGURINHAS).getPublicUrl(caminhoDaFigurinha(sha256)).data.publicUrl
}

export async function abrirFigurinhas(): Promise<AberturaFigurinhas> {
  const { data, error } = await supabase.rpc('plt_fn_chat_figurinhas_abrir', { p_limite: POR_PAGINA_FIGURINHAS })
  if (error) throw falha(error)
  return data as AberturaFigurinhas
}

export interface CursorFigurinhas {
  favorita: boolean
  usada_em: string
  id: number
}
export async function minhasFigurinhas(cursor: CursorFigurinhas | null): Promise<Figurinha[]> {
  const { data, error } = await supabase.rpc('plt_fn_chat_figurinhas_minhas', {
    p_antes_favorita: cursor?.favorita ?? null,
    p_antes_usada: cursor?.usada_em ?? null,
    p_antes_id: cursor?.id ?? null,
    p_limite: POR_PAGINA_FIGURINHAS,
  })
  if (error) throw falha(error)
  return (data ?? []) as Figurinha[]
}

/** O cursor da próxima página (a última da página cheia), ou undefined. */
export function proximoCursor(pagina: Figurinha[]): CursorFigurinhas | undefined {
  const ultima = pagina[pagina.length - 1]
  if (pagina.length < POR_PAGINA_FIGURINHAS || !ultima?.usada_em) return undefined
  return { favorita: Boolean(ultima.favorita), usada_em: ultima.usada_em, id: ultima.id }
}

export async function figurinhasDoPacote(pacoteId: number): Promise<Figurinha[]> {
  const { data, error } = await supabase.rpc('plt_fn_chat_figurinhas_do_pacote', { p_pacote_id: pacoteId })
  if (error) throw falha(error)
  return (data ?? []) as Figurinha[]
}

export async function acaoFigurinha(
  figurinhaId: number,
  acao: AcaoFigurinha,
  pacoteId: number | null = null,
  origemId: number | null = null,
): Promise<EstadoFigurinha> {
  const { data, error } = await supabase.rpc('plt_fn_chat_figurinha_acao', {
    p_figurinha_id: figurinhaId,
    p_acao: acao,
    p_pacote_id: pacoteId,
    p_origem_id: origemId,
  })
  if (error) throw falha(error)
  return data as EstadoFigurinha
}

export async function mexerNoPacote(parametros: {
  acao: 'criar' | 'renomear' | 'apagar' | 'reordenar'
  pacoteId?: number | null
  nome?: string | null
  empresa?: boolean
  ordem?: number[] | null
}): Promise<PacoteFigurinhas | null> {
  const { data, error } = await supabase.rpc('plt_fn_chat_figurinha_pacote', {
    p_acao: parametros.acao,
    p_pacote_id: parametros.pacoteId ?? null,
    p_nome: parametros.nome ?? null,
    p_empresa: parametros.empresa ?? false,
    p_ordem: parametros.ordem ?? null,
  })
  if (error) throw falha(error)
  return (data ?? null) as PacoteFigurinhas | null
}

/** O resumo sha256 dos bytes (o nome do arquivo e a chave do dedupe). */
export async function resumoSha256(dados: Blob): Promise<string> {
  const bytes = await dados.arrayBuffer()
  const resumo = await crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(resumo), (b) => b.toString(16).padStart(2, '0')).join('')
}

/**
 * Sobe UMA figurinha já pronta (WebP) e a registra. O mesmo conteúdo que já
 * está no balde não sobe de novo (o nome é o resumo: "já existe" = pronto).
 */
export async function enviarFigurinha(parametros: {
  webp: Blob
  animada: boolean
  largura: number
  altura: number
  pacoteId: number | null
}): Promise<Figurinha> {
  const sha256 = await resumoSha256(parametros.webp)
  const { error: erroEnvio } = await supabase.storage
    .from(BALDE_FIGURINHAS)
    .upload(caminhoDaFigurinha(sha256), parametros.webp, {
      contentType: 'image/webp',
      cacheControl: '31536000',
      upsert: false,
    })
  if (erroEnvio && !/exist|duplicate|409/i.test(`${erroEnvio.message} ${(erroEnvio as { statusCode?: string }).statusCode ?? ''}`)) {
    throw falha(erroEnvio)
  }
  const { data, error } = await supabase.rpc('plt_fn_chat_figurinha_importar', {
    p_sha256: sha256,
    p_animada: parametros.animada,
    p_tamanho: parametros.webp.size,
    p_largura: parametros.largura,
    p_altura: parametros.altura,
    p_pacote_id: parametros.pacoteId,
  })
  if (error) throw falha(error)
  return data as Figurinha
}
