import { describe, expect, it } from 'vitest'
import { formatoPelosBytes, gifAnimado, lerWebp } from './converter'
import { ehIconeDoPacote, lerZip } from './zip'
import { POR_PAGINA_FIGURINHAS, proximoCursor } from './api'

/** SESSAO-62 · o tipo pelos bytes (não pela extensão), WebP animado, GIF animado e o zip do WhatsApp. */
const bytes = (...partes: (string | number[] | Uint8Array)[]) =>
  new Uint8Array(
    partes.flatMap((p) => (typeof p === 'string' ? Array.from(p, (c) => c.charCodeAt(0)) : Array.from(p))),
  )

const u16 = (n: number) => [n & 0xff, (n >> 8) & 0xff]
const u24 = (n: number) => [n & 0xff, (n >> 8) & 0xff, (n >> 16) & 0xff]
const u32 = (n: number) => [n & 0xff, (n >> 8) & 0xff, (n >> 16) & 0xff, (n >>> 24) & 0xff]

function webpVp8x(animada: boolean, w: number, h: number) {
  return bytes('RIFF', [0, 0, 0, 0], 'WEBP', 'VP8X', [10, 0, 0, 0], [animada ? 0x02 : 0, 0, 0, 0], u24(w - 1), u24(h - 1))
}

describe('o tipo da imagem pelos bytes', () => {
  it('reconhece WebP, PNG, JPG e GIF; recusa o resto (mesmo com a extensão certa)', () => {
    expect(formatoPelosBytes(webpVp8x(false, 512, 512))).toBe('webp')
    expect(formatoPelosBytes(bytes([0x89], 'PNG', [13, 10, 26, 10]))).toBe('png')
    expect(formatoPelosBytes(bytes([0xff, 0xd8, 0xff, 0xe0]))).toBe('jpeg')
    expect(formatoPelosBytes(bytes('GIF89a'))).toBe('gif')
    expect(formatoPelosBytes(bytes('MZ', [0x90, 0]))).toBeNull()
    expect(formatoPelosBytes(bytes('<svg'))).toBeNull()
  })
  it('WebP: animado ou não, e o tamanho do quadro', () => {
    expect(lerWebp(webpVp8x(true, 512, 512))).toEqual({ animada: true, largura: 512, altura: 512 })
    expect(lerWebp(webpVp8x(false, 300, 200))).toEqual({ animada: false, largura: 300, altura: 200 })
  })
  it('GIF com mais de um quadro é animado', () => {
    const quadro = [0x21, 0xf9, 0x04, 0, 0, 0, 0, 0]
    expect(gifAnimado(bytes('GIF89a', quadro))).toBe(false)
    expect(gifAnimado(bytes('GIF89a', quadro, quadro))).toBe(true)
  })
})

/** Um zip mínimo (arquivos guardados sem compressão), como o .wastickers. */
function zip(arquivos: { nome: string; dados: Uint8Array }[]): Blob {
  const enc = new TextEncoder()
  const partes: Uint8Array[] = []
  const central: Uint8Array[] = []
  let deslocamento = 0
  for (const a of arquivos) {
    const nome = enc.encode(a.nome)
    const n = a.dados.length
    const local = bytes(u32(0x04034b50), u16(20), u16(0), u16(0), u16(0), u16(0), u32(0), u32(n), u32(n), u16(nome.length), u16(0), nome)
    central.push(
      bytes(u32(0x02014b50), u16(20), u16(20), u16(0), u16(0), u16(0), u16(0), u32(0), u32(n), u32(n), u16(nome.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(deslocamento), nome),
    )
    partes.push(local, a.dados)
    deslocamento += local.length + n
  }
  const tamCentral = central.reduce((s, c) => s + c.length, 0)
  const fim = bytes(u32(0x06054b50), u16(0), u16(0), u16(arquivos.length), u16(arquivos.length), u32(tamCentral), u32(deslocamento), u16(0))
  return new Blob([...partes, ...central, fim] as BlobPart[])
}

describe('o pacote do WhatsApp (.wastickers / .zip)', () => {
  it('lê o título e as imagens; deixa de fora o que não é imagem; o ícone do pacote não é figurinha', async () => {
    const enc = new TextEncoder()
    const z = zip([
      { nome: 'title.txt', dados: enc.encode('Galpão\n') },
      { nome: 'author.txt', dados: enc.encode('Fulano') },
      { nome: 'tray.png', dados: bytes([0x89], 'PNG') },
      { nome: '01.webp', dados: webpVp8x(false, 512, 512) },
      { nome: 'pasta/02.webp', dados: webpVp8x(true, 512, 512) },
    ])
    const r = await lerZip(z)
    expect(r.titulo).toBe('Galpão')
    expect(r.imagens.map((i) => i.nome)).toEqual(['tray.png', '01.webp', '02.webp'])
    expect(r.imagens.filter((i) => !ehIconeDoPacote(i.nome))).toHaveLength(2)
    const segunda = new Uint8Array(await r.imagens[2].dados.arrayBuffer())
    expect(lerWebp(segunda)?.animada).toBe(true)
  })
  it('arquivo que não é zip: erro em português', async () => {
    await expect(lerZip(new Blob([bytes('isto não é um zip qualquer, só texto solto aqui')]))).rejects.toThrow(/não é um pacote/i)
  })
})

describe('as páginas das minhas figurinhas', () => {
  it('a página cheia dá o cursor da próxima; a incompleta não', () => {
    const cheia = Array.from({ length: POR_PAGINA_FIGURINHAS }, (_, i) => ({
      id: 100 - i,
      sha256: 'a'.repeat(64),
      animada: false,
      favorita: i < 3,
      usada_em: `2026-12-01T0${i % 10}:00:00Z`,
    }))
    const ultima = cheia[cheia.length - 1]
    expect(proximoCursor(cheia)).toEqual({ favorita: false, usada_em: ultima.usada_em, id: ultima.id })
    expect(proximoCursor(cheia.slice(0, 10))).toBeUndefined()
  })
})
