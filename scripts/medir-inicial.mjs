#!/usr/bin/env node
/**
 * SESSAO-90 · `npm run medir:inicial` — o "antes e depois" do JS inicial.
 *
 * Mede o que o navegador baixa ao abrir a plataforma (o script de entrada e os
 * `modulepreload` do `index.html` montado), com o MESMO método e o mesmo gzip
 * do portão da montagem (`vite-pacote-inicial.ts`).
 *
 *   npm run medir:inicial                → monta numa pasta temporária COM mapa
 *                                          de fonte e imprime total, arquivos,
 *                                          pastas e pacotes (apaga a pasta no fim)
 *   npm run medir:inicial -- --dist dist → só mede uma montagem que já existe
 *                                          (sem mapa: só total e arquivos)
 *   … -- --json saida.json               → grava a medida inteira em JSON
 *   … -- --top 40                        → quantas linhas por lista (padrão 25)
 *
 * ⚠️ A-372: montagem sem as duas variáveis públicas da Supabase (`.env.local`)
 * dá número falso (o cliente some do pacote). O roteiro avisa.
 */
import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  AVISO_JS_INICIAL_KB,
  NIVEL_GZIP,
  TETO_JS_INICIAL_KB,
  kb,
  medirInicial,
} from '../vite-pacote-inicial.ts'

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const args = process.argv.slice(2)
const opcao = (nome) => {
  const i = args.indexOf(nome)
  return i >= 0 ? args[i + 1] : undefined
}
const TOP = Number(opcao('--top') ?? 25)

// ── as variáveis públicas (A-372) ──────────────────────────────────────────
const temEnv = ['.env.local', '.env', '.env.production', '.env.production.local'].some((n) => {
  const p = path.join(raiz, n)
  return existsSync(p) && /VITE_SUPABASE_URL\s*=\s*\S/.test(readFileSync(p, 'utf8'))
})
if (!temEnv && !process.env.VITE_SUPABASE_URL) {
  console.warn(
    '⚠️  Sem VITE_SUPABASE_URL no ambiente nem no .env.local: o número sai FALSO (o cliente da Supabase some do pacote — A-372).',
  )
}

// ── montar (ou usar a montagem que já existe) ──────────────────────────────
let dist = opcao('--dist') ? path.resolve(raiz, opcao('--dist')) : undefined
let temporaria
if (!dist) {
  temporaria = mkdtempSync(path.join(tmpdir(), 'domoby-medir-inicial-'))
  dist = temporaria
  console.log(`Montando com mapa de fonte em ${dist} …`)
  const vite = path.join(raiz, 'node_modules', 'vite', 'bin', 'vite.js')
  const r = spawnSync(
    process.execPath,
    [vite, 'build', '--sourcemap', '--outDir', dist, '--emptyOutDir', '--logLevel', 'warn'],
    { cwd: raiz, stdio: 'inherit' },
  )
  if (r.status !== 0) {
    rmSync(temporaria, { recursive: true, force: true })
    process.exit(r.status ?? 1)
  }
}

try {
  const html = readFileSync(path.join(dist, 'index.html'), 'utf8')
  const ler = (nome) => {
    const p = path.join(dist, nome)
    return existsSync(p) ? readFileSync(p, 'utf8') : undefined
  }
  const medida = medirInicial(html, ler)
  if (medida.faltando.length) console.warn(`⚠️  O index.html cita arquivos que não existem: ${medida.faltando.join(', ')}`)

  const total = medida.comprimido / 1024
  const selo = total > TETO_JS_INICIAL_KB ? '❌ ACIMA DO TETO' : total > AVISO_JS_INICIAL_KB ? '⚠️  acima do aviso' : '✅'
  console.log(
    `\nJS inicial: ${kb(medida.comprimido)} KB comprimidos (gzip ${NIVEL_GZIP}) · ${kb(medida.bruto)} KB brutos · ${medida.arquivos.length} arquivos — teto ${TETO_JS_INICIAL_KB}, aviso ${AVISO_JS_INICIAL_KB} ${selo}\n`,
  )
  console.log('Por arquivo (comprimido · bruto):')
  for (const a of [...medida.arquivos].sort((x, y) => y.comprimido - x.comprimido)) {
    console.log(`  ${kb(a.comprimido).padStart(7)} KB · ${kb(a.bruto).padStart(7)} KB  ${a.nome}`)
  }

  // ── com mapa de fonte: o peso por fonte, pasta e pacote ──────────────────
  const porFonte = new Map()
  let comMapa = 0
  for (const a of medida.arquivos) {
    const p = path.join(dist, `${a.nome}.map`)
    if (!existsSync(p)) continue
    comMapa++
    const codigo = ler(a.nome) ?? ''
    const mapa = JSON.parse(readFileSync(p, 'utf8'))
    const brutos = bytesPorFonte(codigo, mapa)
    // o comprimido de cada fonte = a sua fatia do bruto × o comprimido do arquivo (estimativa)
    const somaBrutos = [...brutos.values()].reduce((s, v) => s + v, 0) || 1
    for (const [fonte, bytes] of brutos) {
      const atual = porFonte.get(fonte) ?? { bruto: 0, comprimido: 0 }
      atual.bruto += bytes
      atual.comprimido += (bytes / somaBrutos) * a.comprimido
      porFonte.set(fonte, atual)
    }
  }

  const relatorio = { total: medida, fontes: {}, pastas: {}, pacotes: {} }
  if (comMapa) {
    const pastas = new Map()
    const pacotes = new Map()
    for (const [fonte, peso] of porFonte) {
      const pacote = pacoteDe(fonte)
      const chave = pacote ?? pastaDe(fonte)
      const destino = pacote ? pacotes : pastas
      const atual = destino.get(chave) ?? { bruto: 0, comprimido: 0 }
      atual.bruto += peso.bruto
      atual.comprimido += peso.comprimido
      destino.set(chave, atual)
      relatorio.fontes[fonte] = peso
    }
    imprimir('Por pacote (node_modules)', pacotes)
    imprimir('Por pasta (código nosso)', pastas)
    imprimir('Por arquivo de fonte', porFonte)
    for (const [k, v] of pastas) relatorio.pastas[k] = v
    for (const [k, v] of pacotes) relatorio.pacotes[k] = v
    console.log('\n(o comprimido por fonte é a fatia do bruto × o comprimido do arquivo: estimativa; o total por arquivo é exato)')
  } else {
    console.log('\n(sem mapa de fonte: rode sem --dist para ver pastas e pacotes)')
  }

  const json = opcao('--json')
  if (json) {
    writeFileSync(path.resolve(raiz, json), JSON.stringify(relatorio, null, 2))
    console.log(`\nMedida gravada em ${json}`)
  }
} finally {
  if (temporaria) rmSync(temporaria, { recursive: true, force: true })
}

function imprimir(titulo, mapa) {
  const linhas = [...mapa].sort((a, b) => b[1].bruto - a[1].bruto)
  const soma = linhas.reduce((s, [, v]) => s + v.bruto, 0)
  console.log(`\n${titulo} — ${kb(soma)} KB brutos (bruto · ~comprimido):`)
  for (const [nome, v] of linhas.slice(0, TOP)) {
    console.log(`  ${kb(v.bruto).padStart(7)} KB · ~${kb(v.comprimido).padStart(6)} KB  ${nome}`)
  }
  if (linhas.length > TOP) console.log(`  … mais ${linhas.length - TOP}`)
}

function normalizar(fonte) {
  const f = fonte.replace(/\\/g, '/')
  const nm = f.lastIndexOf('node_modules/')
  if (nm >= 0) return f.slice(nm)
  const src = f.indexOf('/src/')
  return src >= 0 ? f.slice(src + 1) : f.replace(/^(\.\.\/)+/, '')
}

function pacoteDe(fonte) {
  const f = normalizar(fonte)
  const m = /node_modules\/((?:@[^/]+\/)?[^/]+)/.exec(f)
  return m ? m[1] : undefined
}

function pastaDe(fonte) {
  const f = normalizar(fonte)
  const i = f.indexOf('src/')
  if (i < 0) return f.includes('\0') || f.startsWith('vite/') || f.includes('virtual') ? '(montagem)' : f
  const partes = f.slice(i).split('/')
  return partes.length > 2 ? partes.slice(0, 3).join('/') : partes.join('/')
}

/**
 * Bytes do código gerado atribuídos a cada fonte, pelo mapa (VLQ decodificado
 * aqui — sem dependência): cada trecho entre dois segmentos é da fonte do
 * primeiro. Trecho sem fonte entra como "(sem fonte)".
 */
function bytesPorFonte(codigo, mapa) {
  const fontes = (mapa.sources ?? []).map((s) => normalizar(s))
  const resultado = new Map()
  const somar = (fonte, n) => resultado.set(fonte, (resultado.get(fonte) ?? 0) + n)
  const linhas = codigo.split('\n')
  const linhasMapa = (mapa.mappings ?? '').split(';')
  let fonteAtual = 0
  for (let l = 0; l < linhas.length; l++) {
    const linha = linhas[l]
    const segmentos = (linhasMapa[l] ?? '').split(',').filter(Boolean).map(decodificarVlq)
    let coluna = 0
    let colunaAnterior = 0
    let fonteDoTrecho = '(sem fonte)'
    for (const seg of segmentos) {
      coluna += seg[0]
      if (coluna > colunaAnterior) somar(fonteDoTrecho, Buffer.byteLength(linha.slice(colunaAnterior, coluna)))
      if (seg.length >= 4) {
        fonteAtual += seg[1]
        fonteDoTrecho = fontes[fonteAtual] ?? '(sem fonte)'
      } else {
        fonteDoTrecho = '(sem fonte)'
      }
      colunaAnterior = Math.max(colunaAnterior, coluna)
    }
    somar(fonteDoTrecho, Buffer.byteLength(linha.slice(colunaAnterior)) + 1)
  }
  return resultado
}

function decodificarVlq(texto) {
  const BASE64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
  const valores = []
  let valor = 0
  let desloc = 0
  for (const c of texto) {
    const d = BASE64.indexOf(c)
    valor += (d & 31) << desloc
    if (d & 32) {
      desloc += 5
    } else {
      valores.push(valor & 1 ? -(valor >>> 1) : valor >>> 1)
      valor = 0
      desloc = 0
    }
  }
  return valores
}
