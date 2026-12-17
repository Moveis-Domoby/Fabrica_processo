import { supabase } from '@/lib/supabase'
import { jaExiste } from '@/chat/midia/armario'
import type { MiniaturaPronta } from '@/chat/midia/imagem'
import { ARMARIO_ANEXOS } from './links'
import { previaDoMime } from './previa'

/**
 * SESSAO-73: a miniatura nasce NO APARELHO, no envio (o armário não transforma
 * imagem). 480 px no lado maior: a capa do tablet tem 160 px de altura e a faixa
 * da janela até 176 — em tela de densidade 2, ~350 px. (Os 320 px do chat ficam
 * borrados na faixa; 640 px quase dobra o peso sem diferença visível.)
 */
export const LADO_DA_MINIATURA = 480
/** PDF estragado ou enorme não segura o envio: passou disto, vai sem miniatura. */
const ESPERA_MS = 15_000

/** O lugar da miniatura se sabe pelo do anexo (a mesma conta do banco — ele confere). */
export function caminhoDaMiniatura(caminho: string): string {
  const barra = caminho.indexOf('/')
  return `${caminho.slice(0, barra)}/mini/${caminho.slice(barra + 1)}.webp`
}

async function gerar(arquivo: Blob, mime: string): Promise<MiniaturaPronta | null> {
  const previa = previaDoMime(mime)
  if (previa === 'imagem') {
    const { miniaturaDe } = await import('@/chat/midia/imagem')
    const bitmap = await createImageBitmap(arquivo, { imageOrientation: 'from-image' })
    try {
      return await miniaturaDe(bitmap, bitmap.width, bitmap.height, LADO_DA_MINIATURA)
    } finally {
      bitmap.close()
    }
  }
  if (previa === 'pdf') {
    const { abrirPdf, miniaturaDoPdf } = await import('./pdf')
    const abrindo = abrirPdf({ data: await arquivo.arrayBuffer() })
    const prazo = setTimeout(() => void abrindo.destroy(), ESPERA_MS)
    try {
      return await miniaturaDoPdf(await abrindo.promise)
    } finally {
      clearTimeout(prazo)
      void abrindo.destroy()
    }
  }
  return null // Word, ODT, HEIC: a capa é o quadro do arquivo
}

/** Nunca falha: sem miniatura, o anexo sobe igual. */
export async function prepararMiniatura(arquivo: Blob, mime: string): Promise<MiniaturaPronta | null> {
  let prazo: ReturnType<typeof setTimeout> | undefined
  try {
    return await Promise.race([
      gerar(arquivo, mime),
      new Promise<null>((ok) => {
        prazo = setTimeout(() => ok(null), ESPERA_MS)
      }),
    ])
  } catch {
    return null
  } finally {
    clearTimeout(prazo)
  }
}

/** Sobe a miniatura para o lugar dela. Já estar lá (outra pessoa gerou junto) serve. */
export async function subirMiniatura(caminhoDoAnexo: string, m: MiniaturaPronta): Promise<string | null> {
  const destino = caminhoDaMiniatura(caminhoDoAnexo)
  try {
    const { error } = await supabase.storage
      .from(ARMARIO_ANEXOS)
      .upload(destino, m.miniatura, { contentType: m.miniatura.type, upsert: false, cacheControl: '31536000' })
    return !error || jaExiste(`${error.message} ${JSON.stringify(error)}`) ? destino : null
  } catch {
    return null
  }
}

/** O PDF antigo, na primeira vez que alguém o abre: a página 1 vira a miniatura dele. */
export async function porMiniaturaDepois(anexo: { id: number; caminho: string }, m: MiniaturaPronta): Promise<boolean> {
  const destino = await subirMiniatura(anexo.caminho, m)
  if (!destino) return false
  const { error } = await supabase.rpc('plt_fn_anexo_miniatura', {
    p_anexo_id: anexo.id,
    p_miniatura: destino,
    p_thumbhash: m.thumbhash,
    p_largura: m.largura,
    p_altura: m.altura,
  })
  return !error
}
