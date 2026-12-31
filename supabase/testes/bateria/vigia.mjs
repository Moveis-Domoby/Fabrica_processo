/**
 * SESSAO-102 · O vigia: carregado (--import) em cada programa que o condutor solta.
 *
 * 1. ANOTA o que o programa lê do repositório (arquivos, pastas, módulos): no fim, o
 *    condutor confere que a impressão digital do carimbo cobre tudo o que foi lido.
 * 2. VIGIA A VEZ numa linha de execução à parte (anda mesmo com o programa ocupado):
 *    se a vez deixou de ser desta bateria, ou se o condutor parou de dar sinal (morto à
 *    força, congelado), o programa se encerra sozinho — nunca duas baterias rodando.
 *    Se foi o PC que dormiu (o próprio vigia ficou parado), dá ao condutor um prazo
 *    para renovar o sinal antes de julgar.
 */
import fs from 'node:fs'
import module from 'node:module'
import { fileURLToPath } from 'node:url'
import { Worker } from 'node:worker_threads'

const RASTRO = process.env.BATERIA_RASTRO
const VEZ = process.env.BATERIA_VEZ
const FICHA = process.env.BATERIA_FICHA
const MARCA = process.env.BATERIA_MARCA

// ---------------------------------------------------------------- 1. o rastro das leituras
if (RASTRO) {
  const lidos = new Set()
  const anotar = (alvo) => {
    try {
      if (typeof alvo === 'number' || alvo == null) return
      let p = alvo instanceof URL ? fileURLToPath(alvo) : Buffer.isBuffer(alvo) ? alvo.toString() : String(alvo)
      if (p.startsWith('file:')) p = fileURLToPath(p)
      lidos.add(p)
    } catch { /* nada: o rastro nunca derruba o teste */ }
  }
  const embrulhar = (obj, nome) => {
    const original = obj[nome]
    if (typeof original !== 'function') return
    obj[nome] = function (alvo, ...resto) { anotar(alvo); return original.call(this, alvo, ...resto) }
  }
  for (const n of ['readFileSync', 'readFile', 'readdirSync', 'readdir', 'openSync', 'open', 'createReadStream', 'opendirSync', 'opendir']) embrulhar(fs, n)
  for (const n of ['readFile', 'readdir', 'open', 'opendir']) embrulhar(fs.promises, n)
  module.syncBuiltinESMExports()
  if (typeof module.registerHooks === 'function') {
    module.registerHooks({
      load(url, contexto, proximo) { if (url.startsWith('file:')) anotar(url); return proximo(url, contexto) },
    })
  }
  process.on('exit', () => {
    try { fs.appendFileSync(RASTRO, [...lidos].join('\n') + '\n') } catch { /* nada */ }
  })
}

// ---------------------------------------------------------------- 2. o vigia da vez
if (VEZ && FICHA) {
  const codigo = `
    const fs = require('node:fs'); const path = require('node:path')
    const { workerData: d } = require('node:worker_threads')
    const PRAZO_SINAL = 40_000, FOLGA_SONO = 30_000
    let ultimo = Date.now(), folgaAte = 0
    const matar = (porque) => {
      try { if (d.marca) fs.writeFileSync(d.marca, porque) } catch {}
      process.kill(process.pid, 'SIGKILL')
    }
    setInterval(() => {
      const agora = Date.now()
      if (agora - ultimo > 15_000) folgaAte = agora + FOLGA_SONO // o vigia ficou parado: o PC dormiu
      ultimo = agora
      let dono = null
      try { dono = JSON.parse(fs.readFileSync(path.join(d.vez, 'dono.json'), 'utf8')) } catch {}
      if (!dono || dono.ficha !== d.ficha) return matar('a vez deixou de ser desta bateria')
      if (agora < folgaAte) return
      let vida = 0
      try { vida = fs.statSync(path.join(d.vez, 'vida')).mtimeMs } catch {}
      if (agora - vida > PRAZO_SINAL) matar('o condutor parou de dar sinal')
    }, 2000) // segura a linha do vigia viva; quem deixa o programa terminar é o unref() de fora
  `
  const vigia = new Worker(codigo, { eval: true, workerData: { vez: VEZ, ficha: FICHA, marca: MARCA } })
  vigia.unref()
}
