// @vitest-environment node
// SESSAO-95 · O atualizador do FACTORY pelo Drive, com pastas de mentira (nada do Drive de verdade).
import { createHash } from 'node:crypto'
import { existsSync, mkdtempSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync, truncateSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { crc32, deflateRawSync } from 'node:zlib'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { ARQ_ESTADO, Parada, atualizar, caminhoSeguro, conferir, movelDomoby, voltar } from './lib.mjs'

const sha1 = (b) => createHash('sha1').update(b).digest('hex')
const GB = 1024 ** 3

/** Um zip mínimo (comprimido), como o .NET monta. */
function montarZip(entradas) {
  const locais = []
  const centrais = []
  let pos = 0
  for (const [nome, dado] of entradas) {
    const n = Buffer.from(nome, 'utf8')
    const buf = Buffer.from(dado)
    const comp = deflateRawSync(buf)
    const c = crc32(buf) >>> 0
    const h = Buffer.alloc(30)
    h.writeUInt32LE(0x04034b50, 0)
    h.writeUInt16LE(20, 4)
    h.writeUInt16LE(0x800, 6)
    h.writeUInt16LE(8, 8)
    h.writeUInt32LE(c, 14)
    h.writeUInt32LE(comp.length, 18)
    h.writeUInt32LE(buf.length, 22)
    h.writeUInt16LE(n.length, 26)
    locais.push(h, n, comp)
    const cd = Buffer.alloc(46)
    cd.writeUInt32LE(0x02014b50, 0)
    cd.writeUInt16LE(20, 4)
    cd.writeUInt16LE(20, 6)
    cd.writeUInt16LE(0x800, 8)
    cd.writeUInt16LE(8, 10)
    cd.writeUInt32LE(c, 16)
    cd.writeUInt32LE(comp.length, 20)
    cd.writeUInt32LE(buf.length, 24)
    cd.writeUInt16LE(n.length, 28)
    cd.writeUInt32LE(pos, 42)
    centrais.push(cd, n)
    pos += 30 + n.length + comp.length
  }
  const cdBuf = Buffer.concat(centrais)
  const fim = Buffer.alloc(22)
  fim.writeUInt32LE(0x06054b50, 0)
  fim.writeUInt16LE(entradas.length, 8)
  fim.writeUInt16LE(entradas.length, 10)
  fim.writeUInt32LE(cdBuf.length, 12)
  fim.writeUInt32LE(pos, 16)
  return Buffer.concat([...locais, cdBuf, fim])
}

let raiz, drive, factory

function escrever(arq, dado) {
  mkdirSync(path.dirname(arq), { recursive: true })
  writeFileSync(arq, dado)
}

/** Publica no "Drive" de mentira: o código (versao.json + arq) e o pacote com a biblioteca. */
function publicar({ id = 'v2', codigo, biblioteca, extrasIndice = [], extrasZip = [] }) {
  const arquivos = {}
  for (const [rel, dado] of Object.entries(codigo)) {
    const b = Buffer.from(dado)
    arquivos[rel] = [b.length, sha1(b)]
    escrever(path.join(drive, 'Programa', 'arq', sha1(b)), b)
  }
  escrever(path.join(drive, 'Programa', 'versao.json'), JSON.stringify({ id, carimbo: `versão ${id}`, arquivos }))
  const indice = []
  const zipEnt = [['greencam.rb', 'carregador']]
  let n = 1
  for (const [para, dado, extra] of biblioteca) {
    const nome = String(n++).padStart(5, '0')
    indice.push({ n: nome, para, tam: Buffer.byteLength(dado), ...(extra ?? {}) })
    zipEnt.push([`greencam/biblioteca/${nome}`, dado])
  }
  indice.push(...extrasIndice)
  zipEnt.push(...extrasZip, ['greencam/biblioteca/indice.json', '\uFEFF' + JSON.stringify(indice)])
  escrever(path.join(drive, 'Instalar', 'FACTORY.rbz'), montarZip(zipEnt))
}

/** A fotografia de uma pasta: caminho → sha1 (para provar "nada mudou"). */
function foto(p, base = '') {
  const r = {}
  if (!existsSync(path.join(p, base))) return r
  for (const it of readdirSync(path.join(p, base), { withFileTypes: true })) {
    const rel = base ? `${base}/${it.name}` : it.name
    if (it.isDirectory()) Object.assign(r, foto(p, rel))
    else r[rel] = sha1(readFileSync(path.join(p, rel)))
  }
  return r
}

const ler = (rel) => readFileSync(path.join(factory, rel), 'utf8')
const op = (extra = {}) => ({ drive, factory, espacoLivre: async () => 100 * GB, ...extra })

const BIB_V2 = [
  ['moveis/DOMOBY/Balcões/Balcão 2PT.skp', 'balcao-novo'],
  ['moveis/DOMOBY/Balcões/thumbs/Balcão 2PT.png', 'png-novo'],
  ['moveis/DOMOBY/Balcões/Balcão 3PT.skp', 'balcao3'],
  ['moveis/DOMOBY/Mesas/Mesa Nova.skp', 'mesa'],
  ['moveis/METALON/Mesa.skp', 'metalon-novo'],
  ['ferragens/dobradica.skp', 'dobradica'],
  ['catalogo.json', '{"novo":1}', { copia: true }],
  ['metalon_precos.json', '[]', { copia: true }],
  ['sobras.json', 'sobras-do-parizot', { copia: true }],
  ['pcp/aberto.json', 'pcp-do-parizot', { copia: true }],
  ['etiquetas.json', 'etiq', { copia: true }],
  ['0003/projeto.skp', 'projeto', { copia: true, raiz: 'projetos' }],
]

beforeEach(() => {
  raiz = mkdtempSync(path.join(os.tmpdir(), 's95-teste-'))
  drive = path.join(raiz, 'Drive', 'FACTORY')
  factory = path.join(raiz, 'FACTORY-dev')
  // o FACTORY do PC, como estava: código v1 e biblioteca velha
  escrever(path.join(factory, 'Plugins/greencam/a.rb'), 'a-v1')
  escrever(path.join(factory, 'Plugins/greencam/b.rb'), 'b-igual')
  escrever(path.join(factory, 'Plugins/greencam/sai.rb'), 'sai-v1')
  escrever(path.join(factory, 'Plugins/greencam/meu-rascunho.rb'), 'nao-e-do-programa')
  escrever(path.join(factory, 'Dados/GreenCAM/moveis/DOMOBY/Balcões/Balcão 2PT.skp'), 'balcao-velho')
  escrever(path.join(factory, 'Dados/GreenCAM/moveis/DOMOBY/Balcões/thumbs/Balcão 2PT.png'), 'png-velho')
  escrever(path.join(factory, 'Dados/GreenCAM/moveis/DOMOBY/Balcões/Balcão 3PT.skp'), 'balcao3')
  escrever(path.join(factory, 'Dados/GreenCAM/moveis/DOMOBY/Antigos/Rack Velho.skp'), 'rack')
  escrever(path.join(factory, 'Dados/GreenCAM/moveis/METALON/Mesa.skp'), 'metalon-velho')
  escrever(path.join(factory, 'Dados/GreenCAM/ferragens/dobradica.skp'), 'dobradica')
  escrever(path.join(factory, 'Dados/GreenCAM/ferragens/lixeira/apagada.skp'), 'na-lixeira')
  escrever(path.join(factory, 'Dados/GreenCAM/moveis/cache/x.bin'), 'cache')
  escrever(path.join(factory, 'Dados/GreenCAM/moveis/copia-antes-2026/x.skp'), 'copia')
  escrever(path.join(factory, 'Dados/GreenCAM/catalogo.json'), '{"velho":1}')
  escrever(path.join(factory, 'Dados/GreenCAM/sobras.json'), 'minhas-sobras')
  escrever(path.join(factory, 'Dados/GreenCAM/pcp/aberto.json'), 'meu-pcp')
  // a última atualização anotada: código v1 (com o sai.rb), pacote velho
  escrever(
    path.join(factory, ARQ_ESTADO),
    JSON.stringify({ codigo: { id: 'v1', carimbo: 'versão v1', arquivos: { 'a.rb': [4, sha1('a-v1')], 'b.rb': [7, sha1('b-igual')], 'sai.rb': [6, sha1('sai-v1')] } }, biblioteca: { tam: 1, data: '2026-12-16T00:00:00.000Z' } }),
  )
  publicar({ codigo: { 'a.rb': 'a-v2', 'b.rb': 'b-igual', 'novo/c.rb': 'c-v2' }, biblioteca: BIB_V2 })
})

afterEach(() => rmSync(raiz, { recursive: true, force: true }))

describe('atualizar o FACTORY pelo Drive', () => {
  it('versão nova: troca só o que mudou, guarda a cópia de segurança e diz os móveis DOMOBY pelo nome', async () => {
    const fotoDrive = foto(drive)
    const r = await atualizar(op())
    expect(r.semNovidade).toBe(false)
    expect(r.codigo.trocados).toEqual(['a.rb'])
    expect(r.codigo.novos).toEqual(['novo/c.rb'])
    expect(r.codigo.retirados).toEqual(['sai.rb'])
    expect(ler('Plugins/greencam/a.rb')).toBe('a-v2')
    expect(ler('Plugins/greencam/novo/c.rb')).toBe('c-v2')
    expect(existsSync(path.join(factory, 'Plugins/greencam/sai.rb'))).toBe(false)
    expect(ler('Plugins/greencam/meu-rascunho.rb')).toBe('nao-e-do-programa') // nunca veio de uma versão: fica
    // biblioteca: espelho do pacote, só nas pastas combinadas
    expect(ler('Dados/GreenCAM/moveis/DOMOBY/Balcões/Balcão 2PT.skp')).toBe('balcao-novo')
    expect(ler('Dados/GreenCAM/moveis/DOMOBY/Mesas/Mesa Nova.skp')).toBe('mesa')
    expect(ler('Dados/GreenCAM/catalogo.json')).toBe('{"novo":1}')
    expect(ler('Dados/GreenCAM/metalon_precos.json')).toBe('[]')
    expect(existsSync(path.join(factory, 'Dados/GreenCAM/moveis/DOMOBY/Antigos/Rack Velho.skp'))).toBe(false)
    // o que não se traz e o que não se tira
    expect(ler('Dados/GreenCAM/sobras.json')).toBe('minhas-sobras')
    expect(ler('Dados/GreenCAM/pcp/aberto.json')).toBe('meu-pcp')
    expect(existsSync(path.join(factory, 'Dados/GreenCAM/etiquetas.json'))).toBe(false)
    expect(existsSync(path.join(factory, 'Dados/GreenCAM/0003'))).toBe(false)
    expect(ler('Dados/GreenCAM/ferragens/lixeira/apagada.skp')).toBe('na-lixeira')
    expect(ler('Dados/GreenCAM/moveis/cache/x.bin')).toBe('cache')
    expect(ler('Dados/GreenCAM/moveis/copia-antes-2026/x.skp')).toBe('copia')
    // os nomes
    expect(r.biblioteca.domoby.novos.map((m) => m.nome)).toEqual(['Mesas/Mesa Nova'])
    expect(r.biblioteca.domoby.mudados).toEqual([{ nome: 'Balcões/Balcão 2PT', partes: ['desenho', 'miniatura'] }])
    expect(r.biblioteca.domoby.retirados.map((m) => m.nome)).toEqual(['Antigos/Rack Velho'])
    // a cópia de segurança, com o LEIA.txt
    const c = r.copiaDeSeguranca
    expect(readFileSync(path.join(c, 'LEIA.txt'), 'utf8')).toMatch(/Como voltar/)
    expect(readFileSync(path.join(c, 'greencam/a.rb'), 'utf8')).toBe('a-v1')
    expect(readFileSync(path.join(c, 'greencam/sai.rb'), 'utf8')).toBe('sai-v1')
    expect(readFileSync(path.join(c, 'GreenCAM/moveis/DOMOBY/Antigos/Rack Velho.skp'), 'utf8')).toBe('rack')
    expect(readFileSync(path.join(c, 'GreenCAM/catalogo.json'), 'utf8')).toBe('{"velho":1}')
    expect(existsSync(path.join(factory, '.atualizando-do-drive'))).toBe(false)
    // tudo confere, e o Drive não mudou
    expect((await conferir({ drive, factory })).ok).toBe(true)
    expect(foto(drive)).toEqual(fotoDrive)
  })

  it('a segunda rodada diz "sem novidade" e não grava nada', async () => {
    await atualizar(op())
    const antes = foto(factory)
    const r = await atualizar(op({ espacoLivre: async () => 0 })) // nem chega a olhar o disco
    expect(r.semNovidade).toBe(true)
    expect(foto(factory)).toEqual(antes)
  })

  it('o seco mostra tudo e não grava nada', async () => {
    const antes = foto(factory)
    const r = await atualizar(op({ seco: true }))
    expect(r.codigo.trocados).toEqual(['a.rb'])
    expect(r.biblioteca.domoby.novos.map((m) => m.nome)).toEqual(['Mesas/Mesa Nova'])
    expect(r.copiaDeSeguranca).toBeNull()
    expect(foto(factory)).toEqual(antes)
  })

  it('arquivo cortado (o Drive não terminou de baixar o pacote): para e não troca nada', async () => {
    const rbz = path.join(drive, 'Instalar', 'FACTORY.rbz')
    truncateSync(rbz, Math.floor(statSync(rbz).size / 2))
    const antes = foto(factory)
    await expect(atualizar(op())).rejects.toMatchObject({ motivo: 'drive' })
    expect(foto(factory)).toEqual(antes)
  })

  it('assinatura errada no código: para e não troca nada (nem o que já tinha chegado)', async () => {
    const v = JSON.parse(readFileSync(path.join(drive, 'Programa/versao.json'), 'utf8'))
    writeFileSync(path.join(drive, 'Programa/arq', v.arquivos['novo/c.rb'][1]), 'c-v2') // tamanho igual…
    writeFileSync(path.join(drive, 'Programa/arq', v.arquivos['a.rb'][1]), 'XXXX') // …conteúdo errado
    const antes = foto(factory)
    await expect(atualizar(op())).rejects.toMatchObject({ motivo: 'assinatura' })
    expect(foto(factory)).toEqual(antes)
  })

  it.each([['../../Windows/x.skp'], ['C:/x.skp'], ['/etc/x'], ['moveis/../../x.skp'], ['moveis/a:b.skp']])(
    'caminho malicioso no índice (%s): recusa o pacote inteiro',
    async (mau) => {
      publicar({
        codigo: { 'a.rb': 'a-v2', 'b.rb': 'b-igual' },
        biblioteca: BIB_V2,
        extrasIndice: [{ n: '99999', para: mau, tam: 3 }],
        extrasZip: [['greencam/biblioteca/99999', 'mal']],
      })
      const antes = foto(factory)
      await expect(atualizar(op())).rejects.toMatchObject({ motivo: expect.stringMatching(/caminho|drive/) })
      expect(foto(factory)).toEqual(antes)
    },
  )

  it('caminho malicioso na versão do código: recusa', async () => {
    publicar({ codigo: { '../fora.rb': 'x' }, biblioteca: BIB_V2 })
    const antes = foto(factory)
    await expect(atualizar(op())).rejects.toMatchObject({ motivo: 'caminho' })
    expect(foto(factory)).toEqual(antes)
  })

  it('falta de espaço: para antes de qualquer coisa', async () => {
    const antes = foto(factory)
    await expect(atualizar(op({ espacoLivre: async () => 3 * GB }))).rejects.toMatchObject({ motivo: 'espaco' })
    expect(foto(factory)).toEqual(antes)
  })

  it('parada no meio, enquanto traz do Drive: nada trocado e a pasta de espera some', async () => {
    const antes = foto(factory)
    await expect(
      atualizar(op({ depoisDeTrazer: async () => { throw new Parada('o Drive caiu', 'drive') } })),
    ).rejects.toMatchObject({ motivo: 'drive' })
    expect(foto(factory)).toEqual(antes)
  })

  it('parada no meio da troca: volta sozinho pela cópia de segurança', async () => {
    const antes = foto(factory)
    let n = 0
    const erro = await atualizar(
      op({ antesDeTrocar: async () => { if (++n === 3) throw new Error('disco cheio') } }),
    ).catch((e) => e)
    expect(erro).toMatchObject({ motivo: 'troca' })
    // fora a pasta da cópia de segurança (que fica, com o desfeito dentro), tudo igual
    const depois = Object.fromEntries(Object.entries(foto(factory)).filter(([k]) => !k.startsWith('_antes-da-atualizacao-')))
    expect(depois).toEqual(antes)
  })

  it('a volta pela cópia de segurança deixa o FACTORY como era', async () => {
    const antes = foto(factory)
    const r = await atualizar(op())
    const v = await voltar({ factory, copia: r.copiaDeSeguranca })
    expect(v.sairam).toBe(3) // novo/c.rb, Mesa Nova.skp, metalon_precos.json
    const depois = Object.fromEntries(Object.entries(foto(factory)).filter(([k]) => !k.startsWith('_antes-da-atualizacao-')))
    expect(depois).toEqual(antes)
    // e a próxima rodada vê a novidade de novo
    expect((await atualizar(op({ seco: true }))).semNovidade).toBe(false)
  })

  it('cópias de segurança velhas: avisa e não apaga', async () => {
    for (const d of ['2026-12-01-000000', '2026-12-02-000000', '2026-12-03-000000']) mkdirSync(path.join(factory, `_antes-da-atualizacao-${d}`))
    const r = await atualizar(op())
    expect(r.avisos.join(' ')).toMatch(/_antes-da-atualizacao-2026-12-01-000000/)
    expect(existsSync(path.join(factory, '_antes-da-atualizacao-2026-12-01-000000'))).toBe(true)
  })

  it('pasta que não existe: diz qual', async () => {
    await expect(atualizar(op({ drive: path.join(raiz, 'nao-existe') }))).rejects.toThrow(/Google Drive/)
  })
})

describe('peças pequenas', () => {
  it('caminhoSeguro', () => {
    expect(caminhoSeguro('moveis/DOMOBY/a.skp')).toBe(true)
    for (const m of ['', '../a', 'a/../b', '/a', '\\a', 'C:a', 'a:b', 'a//b', './a']) expect(caminhoSeguro(m)).toBe(false)
  })
  it('movelDomoby', () => {
    expect(movelDomoby('moveis/DOMOBY/Closet/Closets abertos/Closet 4PRAT.skp')).toEqual({ nome: 'Closet/Closets abertos/Closet 4PRAT', parte: 'desenho' })
    expect(movelDomoby('moveis/DOMOBY/Closet/Closets abertos/thumbs/Closet 4PRAT.png')).toEqual({ nome: 'Closet/Closets abertos/Closet 4PRAT', parte: 'miniatura' })
    expect(movelDomoby('moveis/DOMOBY/Balcões/fichas/Balcão 2PT.json')).toEqual({ nome: 'Balcões/Balcão 2PT', parte: 'ficha' })
    expect(movelDomoby('moveis/DOMOBY/Balcões/manifest.json')).toBeNull()
    expect(movelDomoby('moveis/METALON/Mesa.skp')).toBeNull()
  })
})
