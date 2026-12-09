import { rgbaToThumbHash } from 'thumbhash'

/**
 * A foto no navegador (SESSAO-61 · P6): o plano gratuito do armário não tem a
 * transformação de imagem, então a compressão, a miniatura de 320 px e a
 * prévia borrada (thumbhash, ~25 bytes) nascem AQUI, antes de enviar.
 *
 *   foto  → WebP até 1600 px, ~80% (navegador sem WebP → JPEG)
 *   miniatura → 320 px no lado maior, mesmo formato
 *   prévia borrada → thumbhash de uma cópia de até 100 px
 */
export const LADO_FOTO = 1600
export const LADO_MINIATURA = 320
export const QUALIDADE = 0.8

let webpSuportado: boolean | null = null
/** O navegador sabe gravar WebP? (o Safari antigo não sabe) — perguntado uma vez. */
export function suportaWebp(): boolean {
  if (webpSuportado !== null) return webpSuportado
  try {
    const c = document.createElement('canvas')
    c.width = 1
    c.height = 1
    webpSuportado = c.toDataURL('image/webp').startsWith('data:image/webp')
  } catch {
    webpSuportado = false
  }
  return webpSuportado
}

export interface FotoPronta {
  foto: Blob
  miniatura: Blob
  mime: string
  extensao: string
  largura: number
  altura: number
  thumbhash: string
}

function medidas(largura: number, altura: number, lado: number) {
  const escala = Math.min(1, lado / Math.max(largura, altura))
  return { largura: Math.max(1, Math.round(largura * escala)), altura: Math.max(1, Math.round(altura * escala)) }
}

function paraBlob(canvas: HTMLCanvasElement, mime: string, qualidade: number): Promise<Blob> {
  return new Promise((resolver, rejeitar) =>
    canvas.toBlob((b) => (b ? resolver(b) : rejeitar(new Error('O navegador não conseguiu preparar a foto.'))), mime, qualidade),
  )
}

function desenhar(fonte: CanvasImageSource, largura: number, altura: number): HTMLCanvasElement {
  const c = document.createElement('canvas')
  c.width = largura
  c.height = altura
  const ctx = c.getContext('2d')
  if (!ctx) throw new Error('O navegador não conseguiu preparar a foto.')
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(fonte, 0, 0, largura, altura)
  return c
}

function base64(bytes: Uint8Array): string {
  let s = ''
  for (const b of bytes) s += String.fromCharCode(b)
  return btoa(s)
}

/** A prévia borrada (thumbhash) de uma fonte já desenhável. */
export function thumbhashDe(fonte: CanvasImageSource, largura: number, altura: number): string {
  const m = medidas(largura, altura, 100)
  const c = desenhar(fonte, m.largura, m.altura)
  const dados = c.getContext('2d')!.getImageData(0, 0, m.largura, m.altura)
  return base64(rgbaToThumbHash(m.largura, m.altura, dados.data))
}

export interface MiniaturaPronta {
  miniatura: Blob
  /** As medidas do original (não da miniatura). */
  largura: number
  altura: number
  thumbhash: string
}

/** SESSAO-73: só a miniatura e a prévia borrada de algo já desenhável (a foto, a página do PDF). */
export async function miniaturaDe(
  fonte: CanvasImageSource,
  largura: number,
  altura: number,
  lado: number,
): Promise<MiniaturaPronta> {
  const m = medidas(largura, altura, lado)
  const mime = suportaWebp() ? 'image/webp' : 'image/jpeg'
  return {
    miniatura: await paraBlob(desenhar(fonte, m.largura, m.altura), mime, 0.7),
    largura,
    altura,
    thumbhash: thumbhashDe(fonte, largura, altura),
  }
}

/**
 * Comprime a foto. `original`: "Enviar como arquivo (qualidade original)" —
 * nem passa por aqui (vai como documento). O bitmap é fechado no fim (memória).
 */
export async function prepararFoto(arquivo: Blob): Promise<FotoPronta> {
  const bitmap = await createImageBitmap(arquivo, { imageOrientation: 'from-image' })
  try {
    const webp = suportaWebp()
    const mime = webp ? 'image/webp' : 'image/jpeg'
    const m = medidas(bitmap.width, bitmap.height, LADO_FOTO)
    const mini = medidas(bitmap.width, bitmap.height, LADO_MINIATURA)
    const foto = await paraBlob(desenhar(bitmap, m.largura, m.altura), mime, QUALIDADE)
    const miniatura = await paraBlob(desenhar(bitmap, mini.largura, mini.altura), mime, 0.7)
    return {
      foto,
      miniatura,
      mime,
      extensao: webp ? 'webp' : 'jpg',
      largura: m.largura,
      altura: m.altura,
      thumbhash: thumbhashDe(bitmap, bitmap.width, bitmap.height),
    }
  } finally {
    bitmap.close()
  }
}

/** GIF (fica animado: não comprime) — só a miniatura do 1º quadro e as medidas. */
export async function prepararGif(arquivo: Blob): Promise<Omit<FotoPronta, 'foto' | 'extensao'> & { mime: string }> {
  const bitmap = await createImageBitmap(arquivo)
  try {
    const webp = suportaWebp()
    const mini = medidas(bitmap.width, bitmap.height, LADO_MINIATURA)
    return {
      miniatura: await paraBlob(desenhar(bitmap, mini.largura, mini.altura), webp ? 'image/webp' : 'image/jpeg', 0.7),
      mime: webp ? 'image/webp' : 'image/jpeg',
      largura: bitmap.width,
      altura: bitmap.height,
      thumbhash: thumbhashDe(bitmap, bitmap.width, bitmap.height),
    }
  } finally {
    bitmap.close()
  }
}

export interface VideoPronto {
  miniatura: Blob | null
  miniaturaMime: string
  largura: number | null
  altura: number | null
  duracao_s: number | null
  thumbhash: string | null
}

/**
 * O vídeo: as medidas, a duração e um quadro de capa (miniatura + prévia
 * borrada) — sem baixar nada, do arquivo que está no aparelho. O elemento e a
 * URL do objeto são soltos no fim.
 */
export function prepararVideo(arquivo: Blob, esperaMs = 8000): Promise<VideoPronto> {
  return new Promise((resolver) => {
    const url = URL.createObjectURL(arquivo)
    const video = document.createElement('video')
    const vazio: VideoPronto = { miniatura: null, miniaturaMime: 'image/jpeg', largura: null, altura: null, duracao_s: null, thumbhash: null }
    let acabou = false
    const fim = (r: VideoPronto) => {
      if (acabou) return
      acabou = true
      clearTimeout(prazo)
      video.removeAttribute('src')
      video.load()
      URL.revokeObjectURL(url)
      resolver(r)
    }
    const prazo = setTimeout(() => fim(vazio), esperaMs)
    video.muted = true
    video.preload = 'metadata'
    video.playsInline = true
    video.onerror = () => fim(vazio)
    video.onloadedmetadata = () => {
      video.currentTime = Math.min(0.5, (video.duration || 1) / 2)
    }
    video.onseeked = async () => {
      const largura = video.videoWidth
      const altura = video.videoHeight
      const duracao = Number.isFinite(video.duration) ? Math.round(video.duration * 10) / 10 : null
      if (!largura || !altura) return fim({ ...vazio, duracao_s: duracao })
      try {
        const webp = suportaWebp()
        const mime = webp ? 'image/webp' : 'image/jpeg'
        const mini = medidas(largura, altura, LADO_MINIATURA)
        const miniatura = await paraBlob(desenhar(video, mini.largura, mini.altura), mime, 0.7)
        fim({ miniatura, miniaturaMime: mime, largura, altura, duracao_s: duracao, thumbhash: thumbhashDe(video, largura, altura) })
      } catch {
        fim({ ...vazio, largura, altura, duracao_s: duracao })
      }
    }
    video.src = url
  })
}
