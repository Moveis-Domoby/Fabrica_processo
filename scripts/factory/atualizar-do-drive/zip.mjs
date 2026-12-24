// SESSAO-95 · Leitor de zip mínimo, só leitura, sem dependência nova.
//
// O FACTORY.rbz que o Parizot publica no Drive é um zip comum (montado pelo .NET,
// ZipFile + Optimal/Fastest/NoCompression). Aqui se lê o diretório central (no fim
// do arquivo) e se extrai uma entrada por vez: guardada (0) ou comprimida (8).
// Zip64 é aceito (o pacote está em 925 MB, mas pode passar de 4 GB um dia).
//
// Nada daqui escreve no zip: o arquivo é aberto só para leitura ('r').

import { open } from 'node:fs/promises'
import { createInflateRaw, crc32 } from 'node:zlib'
import { createReadStream, createWriteStream } from 'node:fs'
import { pipeline } from 'node:stream/promises'
import { Transform } from 'node:stream'

const ASSIN_FIM = 0x06054b50
const ASSIN_FIM64 = 0x06064b50
const ASSIN_LOC64 = 0x07064b50
const ASSIN_CENTRAL = 0x02014b50
const ASSIN_LOCAL = 0x04034b50

export class ZipErro extends Error {}

/** Abre o zip e devolve { entradas: Map<nome, entrada>, fechar() }. Recusa zip cortado. */
export async function abrirZip(caminho) {
  const fh = await open(caminho, 'r')
  try {
    const { size } = await fh.stat()
    if (size < 22) throw new ZipErro('o arquivo é pequeno demais para ser um zip (cortado?)')
    const fimTam = Math.min(size, 22 + 65535)
    const fim = Buffer.alloc(fimTam)
    await fh.read(fim, 0, fimTam, size - fimTam)
    let p = -1
    for (let i = fimTam - 22; i >= 0; i--) {
      if (fim.readUInt32LE(i) === ASSIN_FIM) { p = i; break }
    }
    if (p < 0) throw new ZipErro('o fim do zip não foi achado: o arquivo não chegou inteiro')
    let total = fim.readUInt16LE(p + 10)
    let cdTam = fim.readUInt32LE(p + 12)
    let cdIni = fim.readUInt32LE(p + 16)
    if (total === 0xffff || cdTam === 0xffffffff || cdIni === 0xffffffff) {
      const loc = p - 20
      if (loc < 0 || fim.readUInt32LE(loc) !== ASSIN_LOC64) throw new ZipErro('zip64 sem o localizador')
      const pos64 = Number(fim.readBigUInt64LE(loc + 8))
      const r64 = Buffer.alloc(56)
      await fh.read(r64, 0, 56, pos64)
      if (r64.readUInt32LE(0) !== ASSIN_FIM64) throw new ZipErro('zip64 com o fim estragado')
      total = Number(r64.readBigUInt64LE(32))
      cdTam = Number(r64.readBigUInt64LE(40))
      cdIni = Number(r64.readBigUInt64LE(48))
    }
    if (cdIni + cdTam > size) throw new ZipErro('o índice do zip aponta para fora do arquivo: cortado')
    const cd = Buffer.alloc(cdTam)
    await fh.read(cd, 0, cdTam, cdIni)
    const entradas = new Map()
    let q = 0
    for (let n = 0; n < total; n++) {
      if (q + 46 > cd.length || cd.readUInt32LE(q) !== ASSIN_CENTRAL) throw new ZipErro('o índice do zip está estragado')
      const metodo = cd.readUInt16LE(q + 10)
      const crc = cd.readUInt32LE(q + 16)
      let comp = cd.readUInt32LE(q + 20)
      let tam = cd.readUInt32LE(q + 24)
      const nLen = cd.readUInt16LE(q + 28)
      const xLen = cd.readUInt16LE(q + 30)
      const cLen = cd.readUInt16LE(q + 32)
      let local = cd.readUInt32LE(q + 42)
      const nome = cd.toString('utf8', q + 46, q + 46 + nLen)
      // campo extra zip64 (0x0001): os valores que estouraram, nesta ordem
      let x = q + 46 + nLen
      const xFim = x + xLen
      while (x + 4 <= xFim) {
        const id = cd.readUInt16LE(x)
        const len = cd.readUInt16LE(x + 2)
        if (id === 1) {
          let y = x + 4
          if (tam === 0xffffffff) { tam = Number(cd.readBigUInt64LE(y)); y += 8 }
          if (comp === 0xffffffff) { comp = Number(cd.readBigUInt64LE(y)); y += 8 }
          if (local === 0xffffffff) { local = Number(cd.readBigUInt64LE(y)); y += 8 }
        }
        x += 4 + len
      }
      entradas.set(nome, { nome, metodo, crc, comp, tam, local })
      q = xFim + cLen
    }
    return {
      caminho,
      tamanho: size,
      entradas,
      fh,
      fechar: () => fh.close(),
    }
  } catch (e) {
    await fh.close()
    throw e
  }
}

async function inicioDosDados(zip, e) {
  const h = Buffer.alloc(30)
  await zip.fh.read(h, 0, 30, e.local)
  if (h.readUInt32LE(0) !== ASSIN_LOCAL) throw new ZipErro(`a entrada ${e.nome} está estragada no zip`)
  const ini = e.local + 30 + h.readUInt16LE(26) + h.readUInt16LE(28)
  if (ini + e.comp > zip.tamanho) throw new ZipErro(`a entrada ${e.nome} passa do fim do arquivo: cortado`)
  return ini
}

function fluxoDaEntrada(zip, e, ini) {
  // um fluxo próprio por entrada (pelo caminho): o FileHandle compartilhado juntava ouvintes
  const fonte = createReadStream(zip.caminho, { start: ini, end: ini + e.comp - 1 })
  if (e.metodo === 0) return [fonte]
  if (e.metodo === 8) return [fonte, createInflateRaw()]
  throw new ZipErro(`a entrada ${e.nome} usa uma compressão que este leitor não conhece (${e.metodo})`)
}

function conferidor(e) {
  let c = 0
  let n = 0
  return new Transform({
    transform(pedaco, _enc, cb) {
      c = crc32(pedaco, c)
      n += pedaco.length
      cb(null, pedaco)
    },
    flush(cb) {
      if (n !== e.tam || c >>> 0 !== e.crc >>> 0) {
        cb(new ZipErro(`a entrada ${e.nome} saiu diferente do que o zip diz (tamanho ou conferência)`))
      } else cb()
    },
  })
}

/** Extrai uma entrada para um arquivo, conferindo tamanho e CRC. */
export async function extrairPara(zip, e, destino) {
  const ini = await inicioDosDados(zip, e)
  if (e.tam === 0) {
    await pipeline(async function* () {}, createWriteStream(destino))
    if (e.crc !== 0) throw new ZipErro(`a entrada ${e.nome} está estragada`)
    return
  }
  await pipeline(...fluxoDaEntrada(zip, e, ini), conferidor(e), createWriteStream(destino))
}

/** Lê uma entrada pequena para a memória (o indice.json), conferindo tamanho e CRC. */
export async function lerEntrada(zip, e) {
  const ini = await inicioDosDados(zip, e)
  const partes = []
  await pipeline(...fluxoDaEntrada(zip, e, ini), conferidor(e), async function (fonte) {
    for await (const p of fonte) partes.push(p)
  })
  return Buffer.concat(partes)
}
