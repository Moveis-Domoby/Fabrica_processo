import { MAX_ANIMADA, MAX_PARADA } from './api'

/**
 * SESSAO-62 · transformar uma imagem em figurinha, NO NAVEGADOR (nada de
 * servidor de imagem — o plano gratuito não tem):
 *
 * - O tipo é conferido pelos BYTES, não pela extensão (WebP, PNG, JPG, GIF).
 * - Parada: encaixada num quadrado de 512 × 512 (sem cortar, fundo
 *   transparente preservado) e gravada em WebP, baixando a qualidade até
 *   caber em 100 kB.
 * - WebP ANIMADO: aceito como está, até 500 kB e 512 × 512 (converter
 *   animação no navegador é pesado demais).
 * - GIF animado: vira figurinha PARADA (o 1º quadro), com aviso.
 * - WebP parado que já é figurinha (até 512 × 512 e 100 kB): fica como veio
 *   (é o caso dos pacotes do WhatsApp — e funciona até no navegador que não
 *   sabe gravar WebP).
 */
export type FormatoImagem = 'webp' | 'png' | 'jpeg' | 'gif'

export interface FigurinhaPreparada {
  webp: Blob
  animada: boolean
  largura: number
  altura: number
  aviso?: string
}

export class ErroFigurinha extends Error {}

export function formatoPelosBytes(b: Uint8Array): FormatoImagem | null {
  const ascii = (i: number, n: number) => String.fromCharCode(...b.subarray(i, i + n))
  if (b.length >= 12 && ascii(0, 4) === 'RIFF' && ascii(8, 4) === 'WEBP') return 'webp'
  if (b.length >= 8 && b[0] === 0x89 && ascii(1, 3) === 'PNG') return 'png'
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpeg'
  if (b.length >= 6 && (ascii(0, 6) === 'GIF87a' || ascii(0, 6) === 'GIF89a')) return 'gif'
  return null
}

/** WebP: animado? e o tamanho do quadro (cabeçalho VP8X, VP8 ou VP8L). */
export function lerWebp(b: Uint8Array): { animada: boolean; largura: number; altura: number } | null {
  const ascii = (i: number, n: number) => String.fromCharCode(...b.subarray(i, i + n))
  const u24 = (i: number) => b[i] | (b[i + 1] << 8) | (b[i + 2] << 16)
  const bloco = ascii(12, 4)
  if (bloco === 'VP8X' && b.length >= 30) {
    return { animada: (b[20] & 0x02) !== 0, largura: u24(24) + 1, altura: u24(27) + 1 }
  }
  if (bloco === 'VP8 ' && b.length >= 30) {
    return { animada: false, largura: (b[26] | (b[27] << 8)) & 0x3fff, altura: (b[28] | (b[29] << 8)) & 0x3fff }
  }
  if (bloco === 'VP8L' && b.length >= 25) {
    const v = b[21] | (b[22] << 8) | (b[23] << 16) | (b[24] << 24)
    return { animada: false, largura: (v & 0x3fff) + 1, altura: ((v >> 14) & 0x3fff) + 1 }
  }
  return null
}

/** GIF com mais de um quadro (mais de um bloco de controle de imagem). */
export function gifAnimado(b: Uint8Array): boolean {
  let n = 0
  for (let i = 0; i < b.length - 2; i++) {
    if (b[i] === 0x21 && b[i + 1] === 0xf9 && b[i + 2] === 0x04 && ++n > 1) return true
  }
  return false
}

async function decodificar(arquivo: Blob): Promise<ImageBitmap | HTMLImageElement> {
  if (typeof createImageBitmap === 'function') {
    try {
      return await createImageBitmap(arquivo)
    } catch {
      /* cai para o <img> */
    }
  }
  const url = URL.createObjectURL(arquivo)
  try {
    const img = new Image()
    img.decoding = 'async'
    img.src = url
    await img.decode()
    return img
  } finally {
    URL.revokeObjectURL(url)
  }
}

function paraWebp(canvas: HTMLCanvasElement, qualidade: number): Promise<Blob | null> {
  return new Promise((ok) => canvas.toBlob((b) => ok(b), 'image/webp', qualidade))
}

/** O navegador sabe gravar WebP? (o Safari não sabe: lá só entra WebP já pronto) */
let gravaWebp: boolean | null = null
export async function navegadorGravaWebp(): Promise<boolean> {
  if (gravaWebp !== null) return gravaWebp
  try {
    const c = document.createElement('canvas')
    c.width = c.height = 2
    const b = await paraWebp(c, 0.8)
    gravaWebp = b?.type === 'image/webp'
  } catch {
    gravaWebp = false
  }
  return gravaWebp
}

/**
 * Desenha a origem (ou o recorte dela) no quadrado de 512 e grava em WebP até
 * caber em 100 kB. `recorte` em pontos da imagem original; sem recorte, a
 * imagem inteira encaixada no quadrado.
 */
export async function desenharFigurinha(
  origem: ImageBitmap | HTMLImageElement | HTMLCanvasElement,
  recorte?: { x: number; y: number; lado: number },
): Promise<FigurinhaPreparada> {
  if (!(await navegadorGravaWebp())) {
    throw new ErroFigurinha(
      'Este navegador não consegue criar figurinhas. Use o Chrome, o Edge ou o Firefox (no iPhone, importe figurinhas que já são WebP).',
    )
  }
  const L = 512
  const canvas = document.createElement('canvas')
  canvas.width = L
  canvas.height = L
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new ErroFigurinha('Não deu para desenhar a figurinha neste aparelho.')
  ctx.clearRect(0, 0, L, L)
  ctx.imageSmoothingQuality = 'high'
  const w = 'naturalWidth' in origem ? origem.naturalWidth : origem.width
  const h = 'naturalHeight' in origem ? origem.naturalHeight : origem.height
  if (recorte) {
    ctx.drawImage(origem, recorte.x, recorte.y, recorte.lado, recorte.lado, 0, 0, L, L)
  } else {
    const escala = Math.min(L / w, L / h)
    const dw = Math.round(w * escala)
    const dh = Math.round(h * escala)
    ctx.drawImage(origem, Math.round((L - dw) / 2), Math.round((L - dh) / 2), dw, dh)
  }
  for (const q of [0.9, 0.8, 0.7, 0.6, 0.5, 0.4, 0.3]) {
    const b = await paraWebp(canvas, q)
    if (b && b.size <= MAX_PARADA) return { webp: b, animada: false, largura: L, altura: L }
  }
  // não coube nem a 30%: reduz o tamanho do desenho dentro do quadrado
  const menor = document.createElement('canvas')
  menor.width = menor.height = 384
  menor.getContext('2d')?.drawImage(canvas, 0, 0, 384, 384)
  const b = await paraWebp(menor, 0.6)
  if (b && b.size <= MAX_PARADA) return { webp: b, animada: false, largura: 384, altura: 384 }
  throw new ErroFigurinha('A imagem tem detalhe demais e não coube em 100 kB. Tente outra imagem ou recorte um pedaço.')
}

/** Um arquivo qualquer → figurinha pronta para subir (ou erro com o motivo). */
export async function prepararFigurinha(arquivo: Blob): Promise<FigurinhaPreparada> {
  if (arquivo.size > 15 * 1024 * 1024) throw new ErroFigurinha('Imagem grande demais (até 15 MB).')
  const cabeca = new Uint8Array(await arquivo.slice(0, 64).arrayBuffer())
  const formato = formatoPelosBytes(cabeca)
  if (!formato) throw new ErroFigurinha('Este arquivo não é uma imagem (WebP, PNG, JPG ou GIF).')

  if (formato === 'webp') {
    const info = lerWebp(cabeca)
    if (info?.animada) {
      if (arquivo.size > MAX_ANIMADA) throw new ErroFigurinha('Figurinha animada grande demais (até 500 kB).')
      if (info.largura > 512 || info.altura > 512) throw new ErroFigurinha('Figurinha animada maior que 512 × 512.')
      return { webp: arquivo.slice(0, arquivo.size, 'image/webp'), animada: true, largura: info.largura, altura: info.altura }
    }
    if (info && info.largura <= 512 && info.altura <= 512 && arquivo.size <= MAX_PARADA) {
      return { webp: arquivo.slice(0, arquivo.size, 'image/webp'), animada: false, largura: info.largura, altura: info.altura }
    }
  }

  let aviso: string | undefined
  if (formato === 'gif' && gifAnimado(new Uint8Array(await arquivo.arrayBuffer()))) {
    aviso = 'GIF animado vira figurinha parada (o primeiro quadro).'
  }
  let imagem: ImageBitmap | HTMLImageElement
  try {
    imagem = await decodificar(arquivo)
  } catch {
    throw new ErroFigurinha('Não deu para abrir esta imagem. Ela pode estar corrompida.')
  }
  try {
    const pronta = await desenharFigurinha(imagem)
    return { ...pronta, aviso }
  } finally {
    if ('close' in imagem) imagem.close()
  }
}
