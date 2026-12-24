// SESSAO-95 · O FACTORY do PC se atualiza pela pasta do Google Drive onde o Parizot publica.
//
// A regra de ouro desta peça: a pasta do Drive é SÓ LEITURA. Nada aqui abre arquivo do
// Drive para escrita, nem apaga, nem renomeia lá. Tudo o que se grava fica dentro da
// pasta do FACTORY do PC (C:\FACTORY-dev) e no resumo da fila.
//
// O que se lê do Drive (e só isto):
//   Programa\versao.json + Programa\arq\<sha1>   o código (a mesma ideia do atualiza.rb do FACTORY)
//   Instalar\FACTORY.rbz                         o pacote com a biblioteca (greencam/biblioteca/indice.json)
//
// Ordem de toda rodada: conferir → planejar (sem gravar) → [seco para aqui] → trazer tudo
// para uma pasta de espera, conferindo cada arquivo → copiar os que vão sair para a cópia
// de segurança → trocar → anotar o estado. Qualquer falha antes da troca: a pasta de espera
// some e o FACTORY fica como estava. Falha durante a troca: volta sozinho pela cópia.

import { createHash } from 'node:crypto'
import { createReadStream, existsSync } from 'node:fs'
import { copyFile, mkdir, readdir, readFile, rename, rm, stat, statfs, writeFile } from 'node:fs/promises'
import { crc32 } from 'node:zlib'
import path from 'node:path'
import { abrirZip, extrairPara, lerEntrada } from './zip.mjs'

export const PASTAS_BIBLIOTECA = [
  'moveis',
  'moveis_variacoes',
  'ferragens',
  'ferragens_variacoes',
  'materiais',
  'componentes',
  'construcao',
  'organico',
  'usinagens',
]
export const SOLTOS_BIBLIOTECA = ['catalogo.json', 'metalon_precos.json']
export const ARQ_ESTADO = 'atualizacao-do-drive.json'
export const PREFIXO_COPIA = '_antes-da-atualizacao-'
export const ESPERA = '.atualizando-do-drive'
export const ESPACO_MINIMO = 4 * 1024 ** 3
export const COPIAS_GUARDADAS = 3
// o que o montar.ps1 do FACTORY nunca põe no pacote: não é da biblioteca publicada, fica aqui
const FORA = /(^|\/)(copia-antes-[^/]*|lixeira|cache)(\/|$)|\.(log|tmp|skb|bak)$/i
const DOMOBY = 'moveis/DOMOBY/'

export class Parada extends Error {
  constructor(msg, motivo = 'erro') {
    super(msg)
    this.motivo = motivo
  }
}

/** Caminho relativo aceito: sem "..", sem começar por barra, sem ":" (letra de disco ou fluxo do NTFS). */
export function caminhoSeguro(rel) {
  if (typeof rel !== 'string' || rel === '') return false
  if (/^[\\/]/.test(rel) || rel.includes(':') || rel.includes('\0')) return false
  return !rel.split(/[\\/]/).some((p) => p === '..' || p === '.' || p === '')
}

const norm = (rel) => rel.replace(/\\/g, '/')
const chave = (rel) => norm(rel).toLowerCase()

async function sha1(arq) {
  const h = createHash('sha1')
  for await (const p of createReadStream(arq)) h.update(p)
  return h.digest('hex')
}

async function crcDoArquivo(arq) {
  let c = 0
  for await (const p of createReadStream(arq)) c = crc32(p, c)
  return c >>> 0
}

async function tamanho(arq) {
  try {
    const s = await stat(arq)
    return s.isFile() ? s.size : -1
  } catch {
    return -1
  }
}

async function lerJson(arq) {
  try {
    return JSON.parse((await readFile(arq, 'utf8')).replace(/^\uFEFF/, ''))
  } catch {
    return null
  }
}

async function listarArquivos(raiz, base = '') {
  const saida = []
  let itens
  try {
    itens = await readdir(path.join(raiz, base), { withFileTypes: true })
  } catch {
    return saida
  }
  for (const it of itens) {
    const rel = base ? `${base}/${it.name}` : it.name
    if (it.isDirectory()) saida.push(...(await listarArquivos(raiz, rel)))
    else if (it.isFile()) saida.push(rel)
  }
  return saida
}

export function carimbo(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`
}

/** O móvel DOMOBY de um arquivo da biblioteca: { nome, parte } ou null. */
export function movelDomoby(rel) {
  if (!rel.startsWith(DOMOBY)) return null
  const resto = rel.slice(DOMOBY.length)
  let m = resto.match(/^(.*?)(?:^|\/)fichas\/([^/]+)\.json$/)
  if (m) return { nome: (m[1] ? `${m[1]}/` : '') + m[2], parte: 'ficha' }
  m = resto.match(/^(.*?)(?:^|\/)thumbs\/([^/]+)\.(png|jpg|jpeg|svg)$/i)
  if (m) return { nome: (m[1] ? `${m[1]}/` : '') + m[2], parte: 'miniatura' }
  m = resto.match(/^(.*)\.skp$/i)
  if (m) return { nome: m[1], parte: 'desenho' }
  return null
}

function arquivoDoEstado(estado) {
  return estado && typeof estado === 'object' ? estado : null
}

/**
 * Confere e planeja. Não grava nada em lugar nenhum.
 * Devolve { estado, versao, rbz, codigo, biblioteca, novidade } ou lança Parada.
 */
export async function planejar(op) {
  const programa = path.join(op.drive, 'Programa')
  const rbzArq = path.join(op.drive, 'Instalar', 'FACTORY.rbz')
  const plugin = path.join(op.factory, 'Plugins', 'greencam')
  const dados = path.join(op.factory, 'Dados', 'GreenCAM')
  for (const [p, o] of [
    [op.drive, 'a pasta do FACTORY no Google Drive'],
    [path.join(programa, 'versao.json'), 'a versão publicada do programa no Drive'],
    [rbzArq, 'o pacote com a biblioteca no Drive'],
    [plugin, 'o código do FACTORY neste PC'],
    [dados, 'a biblioteca do FACTORY neste PC'],
  ]) {
    if (!existsSync(p)) throw new Parada(`Não achei ${o} (${p}).`, 'pasta')
  }

  // conferir = planejar como se nunca tivesse atualizado (compara tudo, arquivo por arquivo)
  const estado = op.ignorarEstado ? null : arquivoDoEstado(await lerJson(path.join(op.factory, ARQ_ESTADO)))
  const versao = await lerJson(path.join(programa, 'versao.json'))
  if (!versao || !versao.id || !versao.arquivos || typeof versao.arquivos !== 'object' || !Object.keys(versao.arquivos).length) {
    throw new Parada('A versão publicada do programa no Drive está ilegível ou vazia (o Drive pode estar no meio da cópia).', 'drive')
  }
  const s = await stat(rbzArq)
  const rbz = { tam: s.size, data: s.mtime.toISOString() }

  const novidade = {
    codigo: !estado?.codigo || String(estado.codigo.id) !== String(versao.id),
    biblioteca: !estado?.biblioteca || estado.biblioteca.tam !== rbz.tam || estado.biblioteca.data !== rbz.data,
  }
  const plano = { estado, versao, rbz, novidade, codigo: null, biblioteca: null, programa, rbzArq, plugin, dados }
  if (!novidade.codigo && !novidade.biblioteca) return plano

  if (novidade.codigo) {
    const lista = Object.entries(versao.arquivos)
    for (const [rel, par] of lista) {
      if (!caminhoSeguro(rel) || !Array.isArray(par) || !/^[0-9a-f]{40}$/i.test(String(par[1]))) {
        throw new Parada(`A versão publicada traz um caminho ou assinatura recusada: "${rel}". Nada foi trocado.`, 'caminho')
      }
    }
    const trocados = []
    const novos = []
    for (const [rel, [tam, assin]] of lista) {
      const local = path.join(plugin, rel)
      const t = await tamanho(local)
      if (t < 0) novos.push({ rel, tam, assin })
      else if (t !== Number(tam) || (await sha1(local)) !== String(assin).toLowerCase()) trocados.push({ rel, tam, assin })
    }
    // só sai o que estava na versão anotada da última rodada (o mesmo cuidado do atualiza.rb:
    // arquivo que nunca veio de uma versão publicada não é "do programa" e fica)
    const novasChaves = new Set(lista.map(([rel]) => chave(rel)))
    const velhos = estado?.codigo?.arquivos ? Object.keys(estado.codigo.arquivos) : []
    const retirados = []
    for (const rel of velhos) {
      if (!caminhoSeguro(rel) || novasChaves.has(chave(rel))) continue
      if ((await tamanho(path.join(plugin, rel))) >= 0) retirados.push({ rel })
    }
    plano.codigo = { trocados, novos, retirados, total: lista.length }
  }

  if (novidade.biblioteca) {
    plano.biblioteca = await planejarBiblioteca(rbzArq, rbz, dados)
  }
  return plano
}

async function planejarBiblioteca(rbzArq, rbz, dados) {
  let zip
  try {
    zip = await abrirZip(rbzArq)
  } catch (e) {
    throw new Parada(`O pacote da biblioteca no Drive não abre como zip: ${e.message}. Pode ser que o Drive ainda não tenha terminado de baixar. Nada foi trocado.`, 'drive')
  }
  try {
    if (zip.tamanho !== rbz.tam) throw new Parada('O pacote mudou de tamanho enquanto era lido (o Drive está trocando o arquivo). Nada foi trocado.', 'drive')
    const ei = zip.entradas.get('greencam/biblioteca/indice.json')
    if (!ei) throw new Parada('O pacote do Drive não traz a biblioteca (falta o índice). Nada foi trocado.', 'drive')
    let indice
    try {
      indice = JSON.parse((await lerEntrada(zip, ei)).toString('utf8').replace(/^\uFEFF/, ''))
    } catch (e) {
      throw new Parada(`O índice da biblioteca no pacote está ilegível: ${e.message}. Nada foi trocado.`, 'drive')
    }
    if (!Array.isArray(indice)) throw new Parada('O índice da biblioteca no pacote não é uma lista. Nada foi trocado.', 'drive')

    const itens = []
    for (const it of indice) {
      if (!it || typeof it.para !== 'string') continue
      // caminho estranho em qualquer item (mesmo um que não se traz) = pacote em que não se confia
      if (!caminhoSeguro(it.para) || !caminhoSeguro(String(it.n ?? ''))) {
        throw new Parada(`O índice da biblioteca traz um caminho recusado: "${it.para}". Nada foi trocado.`, 'caminho')
      }
      if (it.raiz) continue
      const rel = norm(it.para)
      const topo = rel.split('/')[0]
      const entra = (PASTAS_BIBLIOTECA.includes(topo) && rel.includes('/')) || SOLTOS_BIBLIOTECA.includes(rel)
      if (!entra) continue
      if (FORA.test(rel)) continue
      const e = zip.entradas.get(`greencam/biblioteca/${it.n}`)
      if (!e) throw new Parada(`O pacote está incompleto: falta "${rel}". Nada foi trocado.`, 'drive')
      if (e.tam !== Number(it.tam)) throw new Parada(`O pacote não bate com o próprio índice em "${rel}". Nada foi trocado.`, 'drive')
      itens.push({ rel, n: it.n, tam: e.tam, crc: e.crc >>> 0 })
    }
    if (!itens.length) throw new Parada('O pacote não traz nenhum arquivo da biblioteca. Nada foi trocado.', 'drive')

    const trocados = []
    const novos = []
    const iguais = []
    for (const it of itens) {
      const local = path.join(dados, it.rel)
      const t = await tamanho(local)
      if (t < 0) novos.push(it)
      else if (t !== it.tam || (await crcDoArquivo(local)) !== it.crc) trocados.push(it)
      else iguais.push(it)
    }
    const doPacote = new Set(itens.map((i) => chave(i.rel)))
    const retirados = []
    for (const p of PASTAS_BIBLIOTECA) {
      for (const r of await listarArquivos(dados, p)) {
        if (FORA.test(r) || doPacote.has(chave(r))) continue
        retirados.push({ rel: r })
      }
    }
    return { itens: itens.length, trocados, novos, retirados, iguais: iguais.length, domoby: resumoDomoby(novos, trocados, retirados) }
  } finally {
    await zip.fechar()
  }
}

export function resumoDomoby(novos, trocados, retirados) {
  const porNome = new Map()
  const marca = (lista, tipo) => {
    for (const { rel } of lista) {
      const m = movelDomoby(rel)
      if (!m) continue
      const r = porNome.get(m.nome) ?? { nome: m.nome, partes: new Set(), desenho: null }
      r.partes.add(m.parte)
      if (m.parte === 'desenho') r.desenho = tipo
      porNome.set(m.nome, r)
    }
  }
  marca(novos, 'novo')
  marca(trocados, 'mudado')
  marca(retirados, 'retirado')
  const saida = { novos: [], mudados: [], retirados: [] }
  for (const r of [...porNome.values()].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))) {
    const partes = [...r.partes].sort()
    if (r.desenho === 'novo') saida.novos.push({ nome: r.nome, partes })
    else if (r.desenho === 'retirado') saida.retirados.push({ nome: r.nome, partes })
    else saida.mudados.push({ nome: r.nome, partes })
  }
  return saida
}

/** Cópias de segurança desta pasta, da mais nova para a mais velha. */
export async function copiasDeSeguranca(factory) {
  let itens = []
  try {
    itens = await readdir(factory, { withFileTypes: true })
  } catch {
    return []
  }
  return itens
    .filter((i) => i.isDirectory() && i.name.startsWith(PREFIXO_COPIA))
    .map((i) => i.name)
    .sort()
    .reverse()
}

async function espacoLivre(pasta) {
  const s = await statfs(pasta)
  return Number(s.bavail) * Number(s.bsize)
}

async function copiarConferindo(de, para, tam, conferir) {
  await mkdir(path.dirname(para), { recursive: true })
  await copyFile(de, para)
  if ((await tamanho(para)) !== Number(tam) || !(await conferir(para))) return false
  return true
}

function textoLeia(r, pasta) {
  const c = r.codigo
  const b = r.biblioteca
  const linhas = [
    `FACTORY deste PC: cópia de segurança da atualização pelo Google Drive (${new Date(r.quando).toLocaleString('pt-BR')}).`,
    '',
    'De onde para onde:',
    `  Código:     ${r.de.codigo ?? 'sem registro de atualização anterior (o que estava na pasta)'}`,
    `          ->  ${r.para.codigo}`,
    `  Biblioteca: ${r.de.biblioteca ?? 'sem registro de atualização anterior (o que estava na pasta)'}`,
    `          ->  ${r.para.biblioteca}`,
    '',
    'O que está aqui:',
    `  greencam\\   os arquivos do código (Plugins\\greencam) que foram trocados ou tirados: ${c ? c.trocados.length + c.retirados.length : 0}`,
    `  GreenCAM\\   os arquivos da biblioteca (Dados\\GreenCAM) que foram trocados ou tirados: ${b ? b.trocados.length + b.retirados.length : 0}`,
    '  lista.json  a lista exata (trocados, novos e tirados) que a volta usa.',
    '',
    'Como voltar atrás (a pasta inteira volta a ser o que era antes desta atualização):',
    `  node scripts/factory/atualizar-do-drive/atualizar.mjs --voltar "${pasta}"`,
    '  (no repositório do sistema; os arquivos que esta atualização trouxe de novo saem para',
    '   a subpasta _desfeito-<data> desta cópia, nada se apaga)',
    'Sem o roteiro: copie greencam\\ por cima de Plugins\\greencam\\ e GreenCAM\\ por cima de Dados\\GreenCAM\\',
    'e apague o arquivo atualizacao-do-drive.json da pasta do FACTORY (os arquivos novos da lista ficam).',
  ]
  return linhas.join('\r\n') + '\r\n'
}

const descCodigo = (v) => (v ? `${v.carimbo || ''} (id ${v.id})`.trim() : null)
const descBib = (b) => (b ? `pacote FACTORY.rbz de ${new Date(b.data).toLocaleString('pt-BR')}, ${b.tam} bytes` : null)

/**
 * A rodada inteira. op = { drive, factory, seco, agora, espacoLivre, esperarCopias, depoisDeTrazer, log }
 * Devolve o resumo (objeto) — semNovidade=true quando não havia nada a fazer.
 */
export async function atualizar(op) {
  const log = op.log ?? (() => {})
  const agora = op.agora ?? new Date()
  const plano = await planejar(op)
  const r = {
    quando: agora.toISOString(),
    seco: !!op.seco,
    drive: op.drive,
    factory: op.factory,
    semNovidade: !plano.novidade.codigo && !plano.novidade.biblioteca,
    de: { codigo: descCodigo(plano.estado?.codigo), biblioteca: descBib(plano.estado?.biblioteca) },
    para: { codigo: descCodigo(plano.versao), biblioteca: descBib(plano.rbz) },
    codigo: null,
    biblioteca: null,
    copiaDeSeguranca: null,
    avisos: [],
  }
  if (r.semNovidade) return r

  const livre = await (op.espacoLivre ?? espacoLivre)(op.factory)
  r.espacoLivre = livre
  if (livre < ESPACO_MINIMO) {
    throw new Parada(`Falta espaço no disco do FACTORY: ${(livre / 1024 ** 3).toFixed(1)} GB livres, o mínimo é 4 GB. Nada foi trocado.`, 'espaco')
  }

  const pc = plano.codigo
  const pb = plano.biblioteca
  r.codigo = pc
    ? { semNovidade: !pc.trocados.length && !pc.novos.length && !pc.retirados.length, total: pc.total, trocados: pc.trocados.map((x) => x.rel), novos: pc.novos.map((x) => x.rel), retirados: pc.retirados.map((x) => x.rel) }
    : { semNovidade: true, mesmaVersao: true }
  r.biblioteca = pb
    ? { semNovidade: !pb.trocados.length && !pb.novos.length && !pb.retirados.length, arquivosNoPacote: pb.itens, iguais: pb.iguais, trocados: pb.trocados.map((x) => x.rel), novos: pb.novos.map((x) => x.rel), retirados: pb.retirados.map((x) => x.rel), domoby: pb.domoby }
    : { semNovidade: true, mesmoPacote: true }

  const copias = await copiasDeSeguranca(op.factory)
  const nadaATrocar = r.codigo.semNovidade && r.biblioteca.semNovidade
  // a cópia desta rodada entra entre as guardadas: além dela, cabem COPIAS_GUARDADAS - 1
  const velhas = copias.slice(nadaATrocar ? COPIAS_GUARDADAS : COPIAS_GUARDADAS - 1)
  if (velhas.length) {
    r.avisos.push(`Há ${velhas.length} cópia(s) de segurança mais velha(s) que as ${COPIAS_GUARDADAS} últimas (nada foi apagado): ${velhas.join(', ')}`)
  }
  if (op.seco) return r

  const novoEstado = {
    atualizadoEm: r.quando,
    codigo: { id: plano.versao.id, carimbo: plano.versao.carimbo, arquivos: plano.versao.arquivos },
    biblioteca: { tam: plano.rbz.tam, data: plano.rbz.data },
  }
  if (!plano.novidade.codigo) novoEstado.codigo = plano.estado.codigo
  const arqEstado = path.join(op.factory, ARQ_ESTADO)

  if (nadaATrocar) {
    // só a anotação muda (a versão publicada já era a que está aqui)
    await gravarAtomico(arqEstado, JSON.stringify(novoEstado, null, 1))
    return r
  }

  if (op.esperarCopias) await op.esperarCopias(log)

  // 1 · trazer tudo para a pasta de espera, conferindo cada arquivo
  const espera = path.join(op.factory, ESPERA)
  await rm(espera, { recursive: true, force: true })
  await mkdir(espera, { recursive: true })
  try {
    if (pc) {
      for (const it of [...pc.trocados, ...pc.novos]) {
        const de = path.join(plano.programa, 'arq', String(it.assin))
        const para = path.join(espera, 'codigo', String(it.assin).toLowerCase())
        if (existsSync(para)) continue
        let ok = false
        try {
          ok = await copiarConferindo(de, para, it.tam, async (a) => (await sha1(a)) === String(it.assin).toLowerCase())
        } catch (e) {
          throw new Parada(`O arquivo "${it.rel}" do programa não pôde ser lido no Drive (${e.code ?? e.message}). Nada foi trocado.`, 'drive')
        }
        if (!ok) throw new Parada(`O arquivo "${it.rel}" do programa chegou diferente da assinatura publicada (o Drive pode estar no meio da cópia). Nada foi trocado.`, 'assinatura')
      }
    }
    if (pb && (pb.trocados.length || pb.novos.length)) {
      const zip = await abrirZip(plano.rbzArq).catch((e) => {
        throw new Parada(`O pacote da biblioteca deixou de abrir no meio: ${e.message}. Nada foi trocado.`, 'drive')
      })
      try {
        if (zip.tamanho !== plano.rbz.tam) throw new Parada('O pacote da biblioteca mudou no Drive durante a atualização. Nada foi trocado.', 'drive')
        for (const it of [...pb.trocados, ...pb.novos]) {
          const para = path.join(espera, 'biblioteca', it.n)
          await mkdir(path.dirname(para), { recursive: true })
          try {
            await extrairPara(zip, zip.entradas.get(`greencam/biblioteca/${it.n}`), para)
          } catch (e) {
            throw new Parada(`"${it.rel}" não saiu inteiro do pacote (${e.message}). Nada foi trocado.`, 'drive')
          }
        }
      } finally {
        await zip.fechar()
      }
    }
    if (op.depoisDeTrazer) await op.depoisDeTrazer()
  } catch (e) {
    await rm(espera, { recursive: true, force: true })
    throw e
  }

  // 2 · cópia de segurança (cópia, ainda não move nada) + LEIA.txt + lista.json
  let nomeCopia = PREFIXO_COPIA + carimbo(agora)
  let n = 2
  while (existsSync(path.join(op.factory, nomeCopia))) nomeCopia = `${PREFIXO_COPIA}${carimbo(agora)}-${n++}`
  const copia = path.join(op.factory, nomeCopia)
  const lista = {
    quando: r.quando,
    de: r.de,
    para: r.para,
    estadoAnterior: plano.estado,
    codigo: pc ? { trocados: pc.trocados.map((x) => x.rel), novos: pc.novos.map((x) => x.rel), retirados: pc.retirados.map((x) => x.rel) } : null,
    biblioteca: pb ? { trocados: pb.trocados.map((x) => x.rel), novos: pb.novos.map((x) => x.rel), retirados: pb.retirados.map((x) => x.rel) } : null,
  }
  try {
    await mkdir(copia, { recursive: true })
    for (const rel of pc ? pc.trocados.map((x) => x.rel) : []) {
      await mkdir(path.dirname(path.join(copia, 'greencam', rel)), { recursive: true })
      await copyFile(path.join(plano.plugin, rel), path.join(copia, 'greencam', rel))
    }
    for (const rel of pb ? pb.trocados.map((x) => x.rel) : []) {
      await mkdir(path.dirname(path.join(copia, 'GreenCAM', rel)), { recursive: true })
      await copyFile(path.join(plano.dados, rel), path.join(copia, 'GreenCAM', rel))
    }
    // a anotação de antes vai junto, byte a byte: a volta a devolve exatamente
    if (existsSync(arqEstado)) await copyFile(arqEstado, path.join(copia, ARQ_ESTADO))
    await writeFile(path.join(copia, 'lista.json'), JSON.stringify(lista, null, 1))
    await writeFile(path.join(copia, 'LEIA.txt'), '\uFEFF' + textoLeia(r, copia))
  } catch (e) {
    await rm(espera, { recursive: true, force: true })
    await rm(copia, { recursive: true, force: true })
    throw new Parada(`Não consegui montar a cópia de segurança (${e.code ?? e.message}). Nada foi trocado.`, 'copia')
  }
  r.copiaDeSeguranca = copia

  // 3 · trocar (local e rápido). Falhou no meio: volta sozinho pela cópia.
  try {
    if (pc) {
      for (const rel of pc.retirados.map((x) => x.rel)) await moverPara(path.join(plano.plugin, rel), path.join(copia, 'greencam', rel))
      for (const it of [...pc.trocados, ...pc.novos]) await porNoLugar(path.join(espera, 'codigo', String(it.assin).toLowerCase()), path.join(plano.plugin, it.rel), op)
    }
    if (pb) {
      for (const rel of pb.retirados.map((x) => x.rel)) await moverPara(path.join(plano.dados, rel), path.join(copia, 'GreenCAM', rel))
      for (const it of [...pb.trocados, ...pb.novos]) await porNoLugar(path.join(espera, 'biblioteca', it.n), path.join(plano.dados, it.rel), op)
    }
    await gravarAtomico(arqEstado, JSON.stringify(novoEstado, null, 1))
  } catch (e) {
    log(`A troca parou no meio (${e.message}); voltando pela cópia de segurança...`)
    await voltar({ factory: op.factory, copia, log, motivo: 'troca interrompida' }).catch((e2) => log(`A volta também falhou: ${e2.message}`))
    await rm(espera, { recursive: true, force: true })
    throw new Parada(`A troca parou no meio (${e.message}) e o FACTORY voltou ao que era, pela cópia de segurança ${copia}.`, 'troca')
  }
  await rm(espera, { recursive: true, force: true })
  return r
}

async function moverPara(de, para) {
  await mkdir(path.dirname(para), { recursive: true })
  await rename(de, para)
}

async function porNoLugar(de, para, op) {
  if (op.antesDeTrocar) await op.antesDeTrocar(para)
  await mkdir(path.dirname(para), { recursive: true })
  const novo = `${para}.novo-do-drive`
  await copyFile(de, novo)
  await rename(novo, para) // no Windows o rename troca o arquivo que já existe
}

async function gravarAtomico(arq, texto) {
  const tmp = `${arq}.tmp`
  await writeFile(tmp, texto)
  await rename(tmp, arq)
}

/**
 * A volta pela cópia de segurança: o que foi trocado ou tirado volta; o que a atualização
 * trouxe de novo sai para <copia>\_desfeito-<data>\ (nada se apaga); o estado volta ao anterior.
 */
export async function voltar({ factory, copia, log = () => {}, agora = new Date() }) {
  const lista = await lerJson(path.join(copia, 'lista.json'))
  if (!lista) throw new Parada(`A cópia ${copia} não tem a lista.json: volte à mão, como diz o LEIA.txt.`, 'voltar')
  const plugin = path.join(factory, 'Plugins', 'greencam')
  const dados = path.join(factory, 'Dados', 'GreenCAM')
  const desfeito = path.join(copia, `_desfeito-${carimbo(agora)}`)
  let voltaram = 0
  let sairam = 0
  for (const [base, sub, parte] of [
    [plugin, 'greencam', lista.codigo],
    [dados, 'GreenCAM', lista.biblioteca],
  ]) {
    if (!parte) continue
    for (const rel of parte.novos ?? []) {
      if (!caminhoSeguro(rel)) continue
      const a = path.join(base, rel)
      if ((await tamanho(a)) >= 0) {
        await moverPara(a, path.join(desfeito, sub, rel))
        sairam++
      }
    }
    for (const rel of [...(parte.trocados ?? []), ...(parte.retirados ?? [])]) {
      if (!caminhoSeguro(rel)) continue
      const guardado = path.join(copia, sub, rel)
      if ((await tamanho(guardado)) < 0) continue
      await mkdir(path.dirname(path.join(base, rel)), { recursive: true })
      await copyFile(guardado, path.join(base, rel))
      voltaram++
    }
  }
  const arqEstado = path.join(factory, ARQ_ESTADO)
  if (existsSync(path.join(copia, ARQ_ESTADO))) await copyFile(path.join(copia, ARQ_ESTADO), arqEstado)
  else if (lista.estadoAnterior) await gravarAtomico(arqEstado, JSON.stringify(lista.estadoAnterior, null, 1))
  else await rm(arqEstado, { force: true })
  log(`Voltou: ${voltaram} arquivo(s) de volta ao lugar, ${sairam} arquivo(s) novo(s) guardado(s) em ${desfeito}.`)
  return { voltaram, sairam, desfeito }
}

/**
 * Conferência só de leitura: o código bate com a versão publicada (todas as assinaturas) e a
 * biblioteca bate com o índice do pacote? Devolve { ok, codigo: {...}, biblioteca: {...} }.
 */
export async function conferir(op) {
  const p = await planejar({ ...op, ignorarEstado: true })
  const c = p.codigo
  const b = p.biblioteca
  const difCodigo = [...c.trocados, ...c.novos].map((x) => x.rel)
  const difBib = [...b.trocados, ...b.novos].map((x) => x.rel)
  return {
    ok: !difCodigo.length && !difBib.length && !b.retirados.length,
    codigo: { versao: descCodigo(p.versao), arquivos: c.total, diferentes: difCodigo },
    biblioteca: { pacote: descBib(p.rbz), arquivos: b.itens, diferentes: difBib, sobrando: b.retirados.map((x) => x.rel) },
  }
}
