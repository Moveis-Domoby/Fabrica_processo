import { thumbHashToAverageRGBA, thumbHashToDataURL } from 'thumbhash'
import { ehMidia, extensaoDe } from '@/chat/midia/limites'
import type { Card, Setor } from '../tipos'

/**
 * Como um anexo se mostra — a mesma regra do banco (fn_previa_do_anexo): HEIC,
 * SVG e TIFF são "arquivo", porque o navegador não os mostra.
 */
export type TipoDePrevia = 'imagem' | 'pdf' | 'audio' | 'arquivo'

export function previaDoMime(mime: string): TipoDePrevia {
  if (mime.startsWith('audio/')) return 'audio'
  if (mime === 'application/pdf') return 'pdf'
  return mime.startsWith('image/') && ehMidia(mime) ? 'imagem' : 'arquivo'
}

/** O que mostrar do anexo em tamanho pequeno: a miniatura; sem ela, o original se for imagem. */
export function caminhoDaPrevia(a: { mime: string; caminho: string; miniatura?: string | null }): string | null {
  return a.miniatura ?? (previaDoMime(a.mime) === 'imagem' ? a.caminho : null)
}

/**
 * NUNCA NO PCP (o dono, 08/12): card de pedido, card no setor de entrada ou
 * ainda não lançado não tem capa. O banco já não manda; a tela confere também.
 */
export function aceitaCapa(tipo: Card['tipo'], papelDoSetor: Setor['papel_no_fluxo'] | undefined): boolean {
  return tipo !== 'pedido' && papelDoSetor !== undefined && papelDoSetor !== 'entrada'
}

/** "DOCX", "HEIC"… — sem extensão no nome, "ARQUIVO". */
export function rotuloDoTipo(nome: string, previa: TipoDePrevia): string {
  if (previa === 'pdf') return 'PDF'
  return extensaoDe(nome).toUpperCase() || 'ARQUIVO'
}

export interface Borrada {
  url: string
  cor: string
}
const borradas = new Map<string, Borrada | null>()

/** A prévia borrada (thumbhash) e a cor média — feitas uma vez por imagem. */
export function borradaDe(hash: string | null | undefined): Borrada | null {
  if (!hash) return null
  const pronta = borradas.get(hash)
  if (pronta !== undefined) return pronta
  let b: Borrada | null = null
  try {
    const bytes = Uint8Array.from(atob(hash), (c) => c.charCodeAt(0))
    const { r, g, b: azul } = thumbHashToAverageRGBA(bytes)
    const n = (v: number) => Math.round(v * 255)
    b = { url: thumbHashToDataURL(bytes), cor: `rgb(${n(r)} ${n(g)} ${n(azul)})` }
  } catch {
    // prévia estragada: fica o fundo neutro
  }
  borradas.set(hash, b)
  return b
}
