#!/usr/bin/env node
// SESSAO-95 · Atualiza o FACTORY deste PC pela pasta do Google Drive onde o Parizot publica.
//
//   node scripts/factory/atualizar-do-drive/atualizar.mjs            atualiza (código e biblioteca)
//   node scripts/factory/atualizar-do-drive/atualizar.mjs --seco     mostra o que mudaria, sem gravar nada
//   ... --drive "G:\Meu Drive\FACTORY"   a pasta do Drive (padrão; ou FACTORY_DRIVE)
//   ... --factory "C:\FACTORY-dev"       a cópia do FACTORY que o sistema lê (padrão; ou FACTORY_PC)
//   ... --resumo <arquivo>               onde gravar o resumo (padrão: _escritorio/handoffs/sessao-95-saida/resumo.json
//                                        da pasta principal do repositório)
//   ... --sem-esperar                    não espera a cópia do puxador (%TEMP%\domoby-puxar-*) terminar
//   ... --conferir                       só confere (sem gravar): o código bate com a versão publicada e a
//                                        biblioteca com o índice do pacote, arquivo por arquivo
//   ... --voltar "<pasta da cópia>"      desfaz uma atualização pela cópia de segurança
//
// A pasta do Drive é só leitura: nada aqui grava, apaga ou renomeia lá.
// Saída: 0 = atualizou ou sem novidade · 1 = parou sem trocar nada (o motivo na tela) · 2 = uso errado.

import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, readdir, stat, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { Parada, atualizar, conferir, voltar } from './lib.mjs'

const PADRAO_DRIVE = 'G:\\Meu Drive\\FACTORY'
const PADRAO_FACTORY = 'C:\\FACTORY-dev'

function args(argv) {
  const o = { seco: false, esperar: true }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--seco') o.seco = true
    else if (a === '--conferir') o.conferir = true
    else if (a === '--sem-esperar') o.esperar = false
    else if (['--drive', '--factory', '--resumo', '--voltar'].includes(a)) {
      if (!argv[i + 1]) throw new Error(`${a} precisa de um caminho`)
      o[a.slice(2)] = argv[++i]
    } else throw new Error(`opção desconhecida: ${a}`)
  }
  return o
}

function pastaDoResumo() {
  const aqui = path.dirname(fileURLToPath(import.meta.url))
  try {
    const comum = execFileSync('git', ['-C', aqui, 'rev-parse', '--path-format=absolute', '--git-common-dir'], { encoding: 'utf8' }).trim()
    return path.join(path.dirname(comum), '_escritorio', 'handoffs', 'sessao-95-saida')
  } catch {
    return path.join(aqui, '..', '..', '..', '_escritorio', 'handoffs', 'sessao-95-saida')
  }
}

// O puxador da SESSAO-93 copia o C:\FACTORY-dev para %TEMP%\domoby-puxar-… no começo de cada
// leitura. Copiando: a pasta está crescendo. Espera parar de crescer (até 10 min).
async function tamanhoDaPasta(p) {
  let t = 0
  let itens = []
  try {
    itens = await readdir(p, { withFileTypes: true })
  } catch {
    return t
  }
  for (const i of itens) {
    const a = path.join(p, i.name)
    if (i.isDirectory()) t += await tamanhoDaPasta(a)
    else t += (await stat(a).catch(() => ({ size: 0 }))).size
  }
  return t
}

async function esperarCopias(log) {
  const tmp = os.tmpdir()
  const limite = Date.now() + 10 * 60 * 1000
  for (;;) {
    const pastas = (await readdir(tmp, { withFileTypes: true }).catch(() => []))
      .filter((i) => i.isDirectory() && i.name.startsWith('domoby-puxar-'))
      .map((i) => path.join(tmp, i.name))
    if (!pastas.length) return
    const antes = await Promise.all(pastas.map(tamanhoDaPasta))
    await new Promise((r) => setTimeout(r, 5000))
    const depois = await Promise.all(pastas.map(tamanhoDaPasta))
    if (antes.every((t, i) => t === depois[i])) return
    if (Date.now() > limite) throw new Parada('O puxador está copiando o FACTORY há mais de 10 minutos; tente de novo depois. Nada foi trocado.', 'puxador')
    log('O puxador está copiando o FACTORY para ler; esperando terminar...')
  }
}

const lista = (t, xs, max = 15) =>
  xs.length ? `${t} (${xs.length}): ${xs.slice(0, max).join(', ')}${xs.length > max ? `, e mais ${xs.length - max}` : ''}` : null

export function textoDoResumo(r) {
  const l = []
  l.push(r.seco ? '== FACTORY pelo Drive: SECO (nada foi gravado) ==' : '== FACTORY pelo Drive ==')
  if (r.semNovidade) {
    l.push('Sem novidade: o código e a biblioteca publicados são os mesmos da última atualização. Nada foi gravado.')
    return l.join('\n')
  }
  const c = r.codigo
  if (c.mesmaVersao) l.push('Código: sem novidade (mesma versão publicada).')
  else if (c.semNovidade) l.push(`Código: sem novidade — os ${c.total} arquivos já batem com a versão publicada (${r.para.codigo}).`)
  else {
    l.push(`Código: ${r.para.codigo} — ${c.trocados.length} trocado(s), ${c.novos.length} novo(s), ${c.retirados.length} tirado(s).`)
    for (const x of [lista('  trocados', c.trocados), lista('  novos', c.novos), lista('  tirados', c.retirados)]) if (x) l.push(x)
  }
  const b = r.biblioteca
  if (b.mesmoPacote) l.push('Biblioteca: sem novidade (mesmo pacote publicado).')
  else if (b.semNovidade) l.push(`Biblioteca: sem novidade — os ${b.arquivosNoPacote} arquivos já batem com o pacote (${r.para.biblioteca}).`)
  else {
    l.push(`Biblioteca: ${r.para.biblioteca} — ${b.trocados.length} trocado(s), ${b.novos.length} novo(s), ${b.retirados.length} tirado(s), ${b.iguais} igual(is).`)
    const d = b.domoby
    const nomes = (xs) => xs.map((m) => `${m.nome}${m.partes.length && !(m.partes.length === 1 && m.partes[0] === 'desenho') ? ` [${m.partes.join('+')}]` : ''}`)
    l.push(`  Móveis DOMOBY: ${d.novos.length} novo(s), ${d.mudados.length} mudado(s), ${d.retirados.length} retirado(s).`)
    for (const x of [lista('    novos', nomes(d.novos), 100), lista('    mudados', nomes(d.mudados), 100), lista('    retirados', nomes(d.retirados), 100)]) if (x) l.push(x)
  }
  if (r.copiaDeSeguranca) l.push(`Cópia de segurança: ${r.copiaDeSeguranca} (com o LEIA.txt de como voltar).`)
  for (const a of r.avisos) l.push(`Aviso: ${a}`)
  return l.join('\n')
}

async function principal() {
  let o
  try {
    o = args(process.argv.slice(2))
  } catch (e) {
    console.error(e.message)
    process.exit(2)
  }
  const factory = o.factory ?? process.env.FACTORY_PC ?? PADRAO_FACTORY
  const log = (t) => console.log(t)
  if (o.voltar) {
    const v = await voltar({ factory, copia: o.voltar, log })
    console.log(JSON.stringify(v))
    return
  }
  if (o.conferir) {
    const c = await conferir({ drive: o.drive ?? process.env.FACTORY_DRIVE ?? PADRAO_DRIVE, factory })
    console.log(c.ok ? 'CONFERE: o código bate com a versão publicada e a biblioteca com o pacote.' : 'NÃO CONFERE:')
    console.log(JSON.stringify(c, null, 1))
    if (!c.ok) process.exitCode = 1
    return
  }
  const inicio = Date.now()
  const r = await atualizar({
    drive: o.drive ?? process.env.FACTORY_DRIVE ?? PADRAO_DRIVE,
    factory,
    seco: o.seco,
    esperarCopias: o.esperar ? esperarCopias : null,
    log,
  })
  r.segundos = Math.round((Date.now() - inicio) / 100) / 10
  console.log(textoDoResumo(r))
  console.log(`(${r.segundos} s)`)
  // o resumo só se grava quando algo foi feito de verdade (o seco e o "sem novidade" não gravam nada)
  if (!o.seco && !r.semNovidade) {
    const arq = o.resumo ?? path.join(pastaDoResumo(), 'resumo.json')
    if (existsSync(path.dirname(path.dirname(arq))) || o.resumo) {
      await mkdir(path.dirname(arq), { recursive: true })
      await writeFile(arq, JSON.stringify(r, null, 1))
      console.log(`Resumo: ${arq}`)
    }
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  principal().catch((e) => {
    console.error(e instanceof Parada ? `PAROU: ${e.message}` : `ERRO: ${e.stack ?? e.message}`)
    process.exit(1)
  })
}
