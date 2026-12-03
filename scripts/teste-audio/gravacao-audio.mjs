/**
 * SESSAO-69 · O TESTE DO ÁUDIO DECODIFICADO (item 12 do portão).
 *
 * O dono: "o áudio no primeiro segundo é cortado a voz, mesmo mostrando o
 * símbolo de que já está gravando". Este teste roda a tela DE VERDADE do chat
 * (a vitrine da SESSAO-69, com o banco de mentira) num Chrome/Chromium com o
 * MICROFONE FALSO alimentado por um arquivo de som que começa no instante
 * zero (bipes alternados, sem silêncio), e decodifica (decodeAudioData) o
 * arquivo que a tela de fato enviou. Prova, em cada caminho:
 *   - os primeiros 300 ms têm o som (energia acima do limiar);
 *   - a duração bate com o tempo em que a tela mostrou "gravando" (± 150 ms);
 *   - pausar → retomar: o trecho retomado também não perde o começo.
 * Os caminhos: enviar direto (clique), segurar e soltar (dedo), gravar →
 * pausar → ouvir → enviar, e pausar → retomar → enviar. Cada um com o
 * microfone NA HORA e com o microfone que DEMORA A ACORDAR (os primeiros
 * 900 ms em silêncio digital — como o fone Bluetooth trocando de modo, ou o
 * microfone do Windows ligando): é aí que a tela mentia.
 *
 * Uso:  node scripts/teste-audio/gravacao-audio.mjs [--vezes 10] [--atraso 900]
 *   Sobe a vitrine sozinho numa porta livre (5179) e derruba no fim.
 *   Precisa de um Chrome/Edge (CHROME=caminho) e do playwright-core (no
 *   projeto, ou PLAYWRIGHT_CORE=caminho da pasta, ou o do npx).
 */
import { spawn } from 'node:child_process'
import { existsSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const arg = (nome, padrao) => {
  const i = process.argv.indexOf(`--${nome}`)
  return i > 0 ? process.argv[i + 1] : padrao
}
const VEZES = Number(arg('vezes', 10))
const ATRASO = Number(arg('atraso', 900))
const PORTA = Number(arg('porta', 5179))
const TOLERANCIA_MS = 150
const LIMIAR_RMS = 0.02

// --- o playwright e o navegador ---------------------------------------------
async function carregarPlaywright() {
  try {
    return await import('playwright-core')
  } catch {
    // segue
  }
  const candidatos = []
  if (process.env.PLAYWRIGHT_CORE) candidatos.push(process.env.PLAYWRIGHT_CORE)
  const npx = path.join(process.env.LOCALAPPDATA ?? '', 'npm-cache', '_npx')
  if (existsSync(npx)) {
    for (const d of readdirSync(npx)) candidatos.push(path.join(npx, d, 'node_modules', 'playwright-core'))
  }
  for (const c of candidatos) {
    const ent = path.join(c, 'index.mjs')
    if (existsSync(ent)) return import(pathToFileURL(ent).href)
  }
  throw new Error('playwright-core não encontrado (instale ou passe PLAYWRIGHT_CORE=pasta).')
}
function acharChrome() {
  const c = [
    process.env.CHROME,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
  ].filter(Boolean)
  const achado = c.find((p) => existsSync(p))
  if (!achado) throw new Error('Nenhum Chrome/Edge encontrado (passe CHROME=caminho).')
  return achado
}

// --- o som que começa no instante zero: bipes alternados (600/900 Hz a cada 120 ms) ---
function gerarWav(arquivo) {
  const taxa = 48000
  const segundos = 30
  const n = taxa * segundos
  const dados = Buffer.alloc(44 + n * 2)
  dados.write('RIFF', 0)
  dados.writeUInt32LE(36 + n * 2, 4)
  dados.write('WAVE', 8)
  dados.write('fmt ', 12)
  dados.writeUInt32LE(16, 16)
  dados.writeUInt16LE(1, 20)
  dados.writeUInt16LE(1, 22)
  dados.writeUInt32LE(taxa, 24)
  dados.writeUInt32LE(taxa * 2, 28)
  dados.writeUInt16LE(2, 32)
  dados.writeUInt16LE(16, 34)
  dados.write('data', 36)
  dados.writeUInt32LE(n * 2, 40)
  let fase = 0
  for (let i = 0; i < n; i++) {
    const t = i / taxa
    const f = Math.floor(t / 0.12) % 2 === 0 ? 600 : 900
    fase += (2 * Math.PI * f) / taxa
    // um "envelope de fala": sobe e desce a cada 120 ms, nunca chega a zero
    const env = 0.35 + 0.25 * Math.sin((Math.PI * (t % 0.12)) / 0.12)
    dados.writeInt16LE(Math.round(Math.sin(fase) * env * 32767), 44 + i * 2)
  }
  writeFileSync(arquivo, dados)
}

// --- a vitrine ----------------------------------------------------------------
async function subirVitrine() {
  const vite = path.join(RAIZ, 'node_modules', 'vite', 'bin', 'vite.js')
  const proc = spawn(process.execPath, [vite, '--config', path.join(RAIZ, 'vite.vitrine69.config.ts'), '--port', String(PORTA), '--strictPort'], {
    cwd: RAIZ,
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  try {
    await new Promise((ok, erro) => {
      const t = setTimeout(() => erro(new Error('a vitrine não subiu em 60 s')), 60_000)
      let saida = ''
      const ver = (b) => {
        saida += String(b)
        // a linha "Local: http://localhost:PORTA" (com ou sem as cores do terminal)
        if (saida.includes(`localhost:`) && saida.includes(String(PORTA))) {
          clearTimeout(t)
          ok()
        }
      }
      proc.stdout.on('data', ver)
      proc.stderr.on('data', (b) => process.stderr.write(b))
      proc.on('exit', (c) => erro(new Error(`a vitrine saiu (${c})`)))
    })
  } catch (e) {
    proc.kill()
    throw e
  }
  return proc
}

// --- dentro da página: o microfone que demora a acordar e a medição -----------
const MICROFONE_LENTO = (atraso) => {
  const original = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices)
  window.__microfones = 0
  // as marcas do gravador do navegador (para o relatório: quanto tempo ele gravou de fato)
  window.__marcas = []
  for (const m of ['start', 'pause', 'resume', 'stop']) {
    const orig = MediaRecorder.prototype[m]
    MediaRecorder.prototype[m] = function (...a) {
      window.__marcas.push([m, performance.now()])
      return orig.apply(this, a)
    }
  }
  // quando a TELA passou a dizer "gravando" (o instante exato, dentro da página)
  new MutationObserver(() => {
    const el = document.querySelector('[data-gravacao]')
    const v = el ? el.getAttribute('data-gravacao') : 'nada'
    if (window.__ultimaTela !== v) {
      window.__ultimaTela = v
      window.__marcas.push(['tela-' + v, performance.now()])
    }
  }).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-gravacao'] })
  // o instante em que a pessoa terminou cada trecho (Pausar, Enviar, soltar o dedo)
  const fim = (e) => {
    const b = e.target instanceof Element ? e.target.closest('button') : null
    const nome = b ? b.getAttribute('aria-label') : ''
    if (e.type === 'click' && /Enviar o áudio|Pausar a gravação/.test(nome || '')) window.__marcas.push(['fim', performance.now()])
    if (e.type === 'pointerup' && e.pointerType === 'touch' && /Gravando áudio/.test(nome || '')) window.__marcas.push(['fim', performance.now()])
  }
  document.addEventListener('click', fim, true)
  document.addEventListener('pointerup', fim, true)
  navigator.mediaDevices.getUserMedia = async (c) => {
    const fluxo = await original(c)
    window.__microfones += 1
    if (!atraso) return fluxo
    // os primeiros `atraso` ms: silêncio DIGITAL (o microfone ainda não entrega som)
    const ctx = new AudioContext()
    const fonte = ctx.createMediaStreamSource(fluxo)
    const ganho = ctx.createGain()
    ganho.gain.value = 0
    const destino = ctx.createMediaStreamDestination()
    fonte.connect(ganho).connect(destino)
    setTimeout(() => ganho.gain.setValueAtTime(1, ctx.currentTime), atraso)
    const saida = destino.stream
    const parar = saida.getAudioTracks()[0].stop.bind(saida.getAudioTracks()[0])
    saida.getAudioTracks()[0].stop = () => {
      parar()
      for (const t of fluxo.getTracks()) t.stop()
      void ctx.close()
    }
    return saida
  }
}

async function medirNaPagina(page) {
  return page.evaluate(async () => {
    const env = window.ultimoEnvio
    if (!env) return { erro: 'nada foi enviado' }
    const buf = await env.arquivo.arrayBuffer()
    const ctx = new OfflineAudioContext(1, 48000, 48000)
    const audio = await ctx.decodeAudioData(buf)
    const canal = audio.getChannelData(0)
    const rms = (ini, fim) => {
      const a = Math.floor(ini * audio.sampleRate)
      const b = Math.min(canal.length, Math.floor(fim * audio.sampleRate))
      let s = 0
      for (let i = a; i < b; i++) s += canal[i] * canal[i]
      return Math.sqrt(s / Math.max(1, b - a))
    }
    const janelas = []
    for (let t = 0; t < audio.duration; t += 0.1) janelas.push(Number(rms(t, t + 0.1).toFixed(3)))
    return { duracao_s: audio.duration, rms300: rms(0, 0.3), janelas, tipo: env.arquivo.type, bytes: buf.byteLength }
  })
}

// --- os caminhos --------------------------------------------------------------
const GRAVANDO = '[data-gravacao="gravando"]'

async function caminho(page, nome, passos) {
  await page.evaluate(() => {
    window.ultimoEnvio = undefined
    window.__marcas = []
  })
  const r = await passos()
  await page.waitForFunction(() => Boolean(window.ultimoEnvio), null, { timeout: 15_000 })
  const m = await medirNaPagina(page)
  const soltos = await page.evaluate(() => window.__microfones)
  const marcas = await page.evaluate(() => window.__marcas)
  // o tempo em que o gravador do navegador esteve gravando (start/resume → pause/stop)
  let ativo = 0
  let desde = null
  for (const [m, t] of marcas) {
    if (m === 'start' || m === 'resume') desde = t
    else if ((m === 'pause' || m === 'stop') && desde !== null) {
      ativo += t - desde
      desde = null
    }
  }
  const t0m = marcas.find(([m]) => m === 'start')?.[1] ?? 0
  // O TEMPO EM QUE A TELA MOSTROU "GRAVANDO": de cada "tela-gravando" até a
  // pessoa encerrar aquele trecho (Pausar, Enviar ou soltar o dedo) — medido
  // dentro da página (o clique do robô leva centenas de ms para sair daqui)
  let naTela = 0
  let abriu = null
  for (const [m, t] of marcas) {
    if (m === 'tela-gravando' && abriu === null) abriu = t
    else if (m === 'fim' && abriu !== null) {
      naTela += t - abriu
      abriu = null
    }
  }
  r.segurado_ms = Math.round(naTela)
  return { nome, ...r, ...m, microfones: soltos, gravador_ms: Math.round(ativo), marcas: marcas.map(([m, t]) => `${m}@${Math.round(t - t0m)}`).join('>') }
}

async function rodada(page, atraso) {
  await page.goto(`http://localhost:${PORTA}/inicio/chat?c=2`)
  await page.getByRole('button', { name: 'Gravar áudio' }).waitFor()
  const mic = () => page.getByRole('button', { name: 'Gravar áudio' })
  const esperarGravando = async () => {
    await page.waitForSelector(GRAVANDO, { timeout: 10_000 })
    return Date.now()
  }
  const res = []

  // 1 · enviar direto (computador: clique → Enviar, sem ouvir)
  res.push(
    await caminho(page, 'enviar direto', async () => {
      await mic().click()
      const t0 = await esperarGravando()
      await page.waitForTimeout(2000 - (Date.now() - t0))
      await page.getByRole('button', { name: 'Enviar o áudio' }).click()
      return { segurado_ms: Date.now() - t0 }
    }),
  )

  // 2 · segurar e soltar (celular/tablet: o dedo)
  res.push(
    await caminho(page, 'segurar e soltar', async () => {
      const alvo = await mic().elementHandle()
      const caixa = await alvo.boundingBox()
      const x = caixa.x + caixa.width / 2
      const y = caixa.y + caixa.height / 2
      await alvo.dispatchEvent('pointerdown', { pointerType: 'touch', pointerId: 7, isPrimary: true, button: 0, buttons: 1, clientX: x, clientY: y })
      const t0 = await esperarGravando()
      await page.waitForTimeout(2000 - (Date.now() - t0))
      await alvo.dispatchEvent('pointerup', { pointerType: 'touch', pointerId: 7, isPrimary: true, button: 0, buttons: 0, clientX: x, clientY: y })
      return { segurado_ms: Date.now() - t0 }
    }),
  )

  // 3 · gravar → pausar → ouvir → enviar
  res.push(
    await caminho(page, 'pausar, ouvir e enviar', async () => {
      await mic().click()
      const t0 = await esperarGravando()
      await page.waitForTimeout(1500 - (Date.now() - t0))
      await page.getByRole('button', { name: 'Pausar a gravação' }).click()
      const segurado = Date.now() - t0
      await page.getByRole('button', { name: 'Ouvir o que foi gravado' }).click()
      await page.waitForTimeout(600)
      await page.getByRole('button', { name: 'Enviar o áudio' }).click()
      return { segurado_ms: segurado }
    }),
  )

  // 4 · pausar → retomar → enviar (o trecho retomado também não perde o começo)
  res.push(
    await caminho(page, 'pausar e retomar', async () => {
      await mic().click()
      const t0 = await esperarGravando()
      await page.waitForTimeout(1000 - (Date.now() - t0))
      await page.getByRole('button', { name: 'Pausar a gravação' }).click()
      const parte1 = Date.now() - t0
      await page.waitForTimeout(700)
      await page.getByRole('button', { name: 'Continuar gravando' }).click()
      const t1 = await esperarGravando()
      await page.waitForTimeout(1000 - (Date.now() - t1))
      await page.getByRole('button', { name: 'Enviar o áudio' }).click()
      return { segurado_ms: parte1 + (Date.now() - t1), retomou_em_s: parte1 / 1000 }
    }),
  )
  return res.map((r) => ({ ...r, atraso }))
}

function conferir(r) {
  const problemas = []
  if (r.erro) problemas.push(r.erro)
  if (!(r.rms300 > LIMIAR_RMS)) problemas.push(`os primeiros 300 ms sem som (energia ${r.rms300?.toFixed(3)})`)
  const dif = Math.abs(r.duracao_s * 1000 - r.segurado_ms)
  if (!(dif <= TOLERANCIA_MS)) problemas.push(`duração ${Math.round(r.duracao_s * 1000)} ms × tempo segurado ${r.segurado_ms} ms (diferença ${Math.round(dif)} ms)`)
  if (r.retomou_em_s !== undefined) {
    const i = Math.round(r.retomou_em_s * 10)
    const depois = r.janelas.slice(i, i + 3)
    if (!(depois.length === 3 && depois.every((v) => v > LIMIAR_RMS))) problemas.push(`o começo do trecho retomado sem som (${JSON.stringify(depois)})`)
  }
  return problemas
}

// --- principal ----------------------------------------------------------------
const pasta = path.join(tmpdir(), 'domoby-s69-audio')
mkdirSync(pasta, { recursive: true })
const wav = path.join(pasta, 'bipes.wav')
gerarWav(wav)
const { chromium } = await carregarPlaywright()
const vitrine = await subirVitrine()
let falhas = 0
const linhas = []
try {
  const navegador = await chromium.launch({
    executablePath: acharChrome(),
    headless: true,
    args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', `--use-file-for-fake-audio-capture=${wav}`, '--autoplay-policy=no-user-gesture-required'],
  })
  try {
    for (let v = 1; v <= VEZES; v++) {
      for (const atraso of [0, ATRASO]) {
        const contexto = await navegador.newContext({ permissions: ['microphone'], viewport: { width: 1280, height: 800 } })
        await contexto.addInitScript(MICROFONE_LENTO, atraso)
        const page = await contexto.newPage()
        const erros = []
        page.on('pageerror', (e) => erros.push(e.message))
        const res = await rodada(page, atraso)
        for (const r of res) {
          const p = conferir(r)
          if (erros.length) p.push(...erros)
          if (p.length) falhas += 1
          const linha = `${p.length ? '✘' : '✔'} rodada ${v} · microfone ${atraso ? `lento (${atraso} ms)` : 'na hora'} · ${r.nome}: ${Math.round(r.duracao_s * 1000)} ms gravados × ${r.segurado_ms} ms na tela · gravador ${r.gravador_ms} ms (${r.marcas}) · começo ${r.rms300?.toFixed(3)}${p.length ? ' — ' + p.join('; ') : ''}`
          linhas.push(linha)
          console.log(linha)
        }
        await contexto.close()
      }
    }
  } finally {
    await navegador.close()
  }
} finally {
  vitrine.kill()
}
console.log(falhas ? `\n${falhas} caminho(s) falharam em ${linhas.length}.` : `\nTUDO VERDE — ${linhas.length} gravações decodificadas, nenhuma perdeu o começo.`)
process.exit(falhas ? 1 : 0)
