/**
 * SESSAO-102 · O CONDUTOR da bateria do banco (`npm run test:banco`).
 *
 * Roda os quatro programas de sempre, na mesma ordem e com a mesma saída, mas:
 *   1. UMA BATERIA POR VEZ NO PC: a vez mora numa pasta do usuário (fora de qualquer
 *      worktree, a mesma para todas as mesas); quem chega espera na fila, por ordem de
 *      chegada, e vê a cada minuto quem está rodando, há quanto tempo e a sua posição.
 *      A vez se prova por um SINAL DE VIDA renovado a cada 10 s, que vence em 60 s —
 *      nunca pelo número do processo (o Windows reaproveita). PC desligado, processo
 *      morto à força ou congelado: a vez vence sozinha e o próximo assume.
 *   2. NÃO REPETE O QUE JÁ PASSOU: a bateria verde deixa um CARIMBO com a impressão
 *      digital do conteúdo de tudo o que ela lê. Pedir de novo com o mesmo conteúdo
 *      (mesma versão do Node, até 12 h e no mesmo dia de Brasília) responde na hora.
 *   3. COMEÇAR E ESPERAR dentro dos cortes de tempo da fila de agentes:
 *        npm run test:banco                    roda e espera até o fim (o de sempre)
 *        npm run test:banco -- comecar         solta a bateria separada e volta na hora
 *        npm run test:banco -- esperar         espera no máximo 8 minutos e diz como está
 *        npm run test:banco -- situacao        mostra a vez, a fila e os carimbos
 *        … --de-novo                           ignora o carimbo e roda
 *   Saída do "esperar": 0 = verde · 1 = reprovou · 3 = ainda rodando · 4 = interrompida
 *   ou nada para esperar. A do "rodar": 0 = verde · 1 = reprovou.
 *
 * Variáveis só para provar o condutor com uma bateria de mentira (nunca carimbam na pasta
 * de verdade): BATERIA_PASTA (outra pasta da vez), BATERIA_PROGRAMAS (a lista de
 * programas, em JSON), BATERIA_RAIZ (outro repositório).
 */
import { execFileSync, spawn } from 'node:child_process'
import { createHash, randomBytes } from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

// a bateria solta pelo "começar" nasce fora da sessão (sem o ambiente dela): o ambiente
// da bateria de mentira vai junto, na linha de comando
const argv = process.argv.slice(2)
if (argv.includes('--ambiente')) Object.assign(process.env, JSON.parse(Buffer.from(argv[argv.indexOf('--ambiente') + 1], 'base64url').toString()))

const AQUI = path.dirname(fileURLToPath(import.meta.url))
export const RAIZ = process.env.BATERIA_RAIZ ? path.resolve(process.env.BATERIA_RAIZ) : path.resolve(AQUI, '../../..')
export const PASTA = process.env.BATERIA_PASTA ? path.resolve(process.env.BATERIA_PASTA) : path.join(os.homedir(), '.domoby-bateria')
const DE_MENTIRA = Boolean(process.env.BATERIA_PROGRAMAS)
const PROGRAMAS = DE_MENTIRA ? JSON.parse(process.env.BATERIA_PROGRAMAS) : [
  'supabase/testes/testar-migrations.mjs',
  'supabase/testes/permissoes/provas.mjs',
  'supabase/testes/permissoes/espiao.mjs',
  'supabase/testes/permissoes/espiao-escrita.mjs',
]
const MESA = process.env.BATERIA_MESA || path.basename(RAIZ)

// o que a bateria lê (a impressão digital): conferido no fim contra o rastro das leituras
export const COBERTURA = [
  'supabase/', 'src/', 'scripts/', 'package.json', 'package-lock.json',
  '_docs/Supabase-fabrica/supabase-fabrica-schema.sql',
  '_docs/Fabrica n8n/domoby-fila-tiny-completo.json',
  // os anexos da fila que três blocos leem quando existem (só na pasta principal; fora do git):
  // entram lidos direto do disco, com "não existe" quando faltam
  '_escritorio/handoffs/sessao-88-anexos/', '_escritorio/handoffs/sessao-89-anexos/', '_escritorio/handoffs/sessao-93-saida/',
  '_docs/Plataforma/Execucao/dados/',
]

const SINAL_MS = 10_000 // o dono da vez (e cada um na fila) renova o sinal
const PRAZO_MS = 60_000 // sinal mais velho que isso: venceu
const OLHAR_MS = 2_000 // quem espera olha a vez
const AVISO_MS = 60_000 // quem espera conta como está
const FOLGA_SONO_MS = 20_000 // acordou de um sono do PC: não julga ninguém antes disso
const CARENCIA_MS = 8_000 // assumiu uma vez vencida: dá tempo à bateria velha de se encerrar
const VALIDADE_CARIMBO_MS = 12 * 3600_000
const ESPERA_MAX_S = 480

const FILA = path.join(PASTA, 'fila')
const VEZ = path.join(PASTA, 'vez')
const DONO = path.join(VEZ, 'dono.json')
const VIDA = path.join(VEZ, 'vida')
const CARIMBOS = path.join(PASTA, 'carimbos')
const EXECUCOES = path.join(PASTA, 'execucoes')

// ------------------------------------------------------------------ pequenos ajudantes
const dormir = (ms) => new Promise((r) => setTimeout(r, ms))
const sorte = () => randomBytes(4).toString('hex')
const garantirPastas = () => { for (const p of [PASTA, FILA, CARIMBOS, EXECUCOES]) fs.mkdirSync(p, { recursive: true }) }
export const lerJson = (p) => { try { return JSON.parse(fs.readFileSync(p, 'utf8')) } catch { return null } }
function escreverJson(p, obj) {
  const tmp = `${p}.${sorte()}.tmp`
  fs.writeFileSync(tmp, JSON.stringify(obj, null, 2))
  for (let i = 0; ; i += 1) {
    try { fs.renameSync(tmp, p); return } catch (e) { if (i > 20) { try { fs.rmSync(tmp, { force: true }) } catch { /* nada */ } throw e } }
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 25)
  }
}
const tocar = (p) => {
  const t = new Date()
  try { fs.utimesSync(p, t, t) } catch { try { fs.writeFileSync(p, '') } catch { /* a pasta sumiu: quem chamou confere a vez */ } }
}
const idade = (p) => { try { return Date.now() - fs.statSync(p).mtimeMs } catch { return Infinity } }
const apagar = (p) => { try { fs.rmSync(p, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 }) } catch { /* nada */ } }
const fmtBR = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit' })
const diaFmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' })
export const horaBR = (ts) => fmtBR.format(new Date(ts))
export const diaBR = (ts) => diaFmt.format(new Date(ts))
export const duracao = (ms) => { const s = Math.round(ms / 1000); return s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, '0')} s` }
const semCor = (t) => t.replace(/\x1b\[[0-9;]*m/g, '')

// ------------------------------------------------------------------ a impressão digital
/** O conteúdo (não o commit) de tudo o que a bateria lê + a versão do Node. */
export function impressaoDigital(raiz = RAIZ) {
  const doGit = COBERTURA.filter((c) => !c.startsWith('_escritorio/')).map((c) => c.replace(/\/$/, ''))
  const lista = execFileSync('git', ['-C', raiz, 'ls-files', '-z', '-c', '-o', '--exclude-standard', '--', ...doGit], { maxBuffer: 64 * 1024 * 1024, windowsHide: true })
    .toString().split('\0').filter(Boolean)
  // o que mora fora do git (ignorado): direto do disco, pasta inteira; a pasta que falta conta como "não existe"
  const doDisco = []
  for (const c of COBERTURA.filter((x) => x.startsWith('_escritorio/'))) {
    const andar = (rel) => {
      let itens
      try { itens = fs.readdirSync(path.join(raiz, rel), { withFileTypes: true }) } catch { doDisco.push(`${rel}<não existe>`); return }
      for (const i of itens) (i.isDirectory() ? andar(`${rel}/${i.name}`) : doDisco.push(`${rel}/${i.name}`))
    }
    andar(c.replace(/\/$/, ''))
  }
  const arquivos = [...new Set([...lista, ...doDisco])].sort()
  const h = createHash('sha256')
  h.update(`node ${process.version} ${process.platform} ${process.arch}\n`)
  h.update(`programas ${JSON.stringify(PROGRAMAS)}\n`)
  for (const a of arquivos) {
    h.update(`${a}\0`)
    try { h.update(fs.readFileSync(path.join(raiz, a))) } catch { h.update('<sem o arquivo>') }
    h.update('\0')
  }
  return { impressao: h.digest('hex'), arquivos: arquivos.length }
}

/** O que foi lido e a impressão digital não cobre (o rastro do vigia). */
export function leiturasForaDaCobertura(rastro, raiz = RAIZ) {
  const fora = new Set()
  const base = path.resolve(raiz).toLowerCase()
  for (const linha of rastro) {
    if (!linha) continue
    const abs = path.resolve(linha)
    if (!abs.toLowerCase().startsWith(base + path.sep) && abs.toLowerCase() !== base) continue
    const rel = path.relative(raiz, abs).split(path.sep).join('/')
    if (!rel || rel.startsWith('node_modules/') || rel === 'node_modules' || rel.startsWith('.git/')) continue
    const coberto = COBERTURA.some((c) => (c.endsWith('/') ? rel === c.slice(0, -1) || rel.startsWith(c) : rel === c))
      || COBERTURA.some((c) => c.startsWith(`${rel}/`)) // a pasta que contém o que é coberto (só o "ler a pasta")
    if (!coberto) fora.add(rel)
  }
  return [...fora].sort()
}

/** Variáveis de ambiente que a bateria lê (process.env.X nos programas): com alguma ligada, não carimba. */
export function variaveisEspeciais(raiz = RAIZ) {
  const nomes = new Set()
  const pastas = ['supabase/testes', 'supabase/testes/blocos', 'supabase/testes/permissoes']
  for (const p of pastas) {
    let itens = []
    try { itens = fs.readdirSync(path.join(raiz, p)).filter((a) => a.endsWith('.mjs')) } catch { continue }
    for (const a of itens) {
      if (p === 'supabase/testes' && /^(bancada|ensaio)-/.test(a)) continue
      for (const m of fs.readFileSync(path.join(raiz, p, a), 'utf8').matchAll(/process\.env\.([A-Z_][A-Z0-9_]*)/g)) nomes.add(m[1])
    }
  }
  return [...nomes].filter((n) => !n.startsWith('BATERIA_') && process.env[n] != null && process.env[n] !== '')
}

// ------------------------------------------------------------------ o carimbo
export function carimboValido(impressao, agora = Date.now()) {
  const c = lerJson(path.join(CARIMBOS, `${impressao}.json`))
  if (!c || c.resultado !== 'verde' || c.impressao !== impressao || c.node !== process.version) return null
  if (agora - c.quando > VALIDADE_CARIMBO_MS || diaBR(c.quando) !== diaBR(agora)) return null
  return c
}
const frasesDoCarimbo = (c) => `verde às ${horaBR(c.quando)}, na mesa ${c.mesa}, com os mesmos arquivos (carimbo da bateria de ${duracao(c.duracaoMs)}; para rodar mesmo assim: --de-novo)`

// ------------------------------------------------------------------ a vez e a fila
const novaFicha = () => `${String(Date.now()).padStart(15, '0')}-${sorte()}`
function fichasNaFila() {
  let nomes = []
  try { nomes = fs.readdirSync(FILA).filter((a) => a.endsWith('.json')) } catch { /* nada */ }
  return nomes.sort().map((a) => ({ ficha: a.slice(0, -5), arquivo: path.join(FILA, a), idade: idade(path.join(FILA, a)), dados: lerJson(path.join(FILA, a)) }))
}
const quemTemAVez = () => lerJson(DONO)

function tentarCriarAVez(ficha, info) {
  try { fs.mkdirSync(VEZ) } catch { return false }
  tocar(VIDA)
  escreverJson(DONO, { ficha, ...info, desde: Date.now() })
  return true
}
function vencerAVez(julgado, avisar) {
  const destino = path.join(PASTA, `vez-vencida-${Date.now()}-${sorte()}`)
  try { fs.renameSync(VEZ, destino) } catch { return }
  const levado = lerJson(path.join(destino, 'dono.json'))
  if ((levado?.ficha ?? null) !== (julgado?.ficha ?? null)) {
    // corrida: o que eu levei não é o que eu julguei vencido — devolve
    try { fs.renameSync(destino, VEZ); return } catch { /* a vez já é de outro: o levado era sobra */ }
  }
  apagar(destino)
  avisar(`  ⚠ a vez ${julgado ? `da mesa ${julgado.mesa}` : 'sem dono'} venceu (sem sinal há mais de ${PRAZO_MS / 1000} s): a fila anda`)
}

/** Entra na fila e só volta com a vez na mão. */
async function pegarAVez({ info, avisar, aoMudar }) {
  garantirPastas()
  let ficha = novaFicha()
  let arquivo = path.join(FILA, `${ficha}.json`)
  escreverJson(arquivo, { ficha, ...info, chegou: Date.now() })
  let ultimoTique = Date.now()
  let julgarDesde = 0
  let ultimaRenovacao = Date.now()
  let ultimoAviso = 0
  let donoAvisado = null // quem estava rodando no último aviso: mudou, avisa na hora
  let assumiuVencida = false
  for (;;) {
    const agora = Date.now()
    if (agora - ultimoTique > 15_000) {
      julgarDesde = agora + FOLGA_SONO_MS // eu fiquei parado (o PC dormiu?): ninguém se julga antes de todos renovarem
      avisar(`  ⏸ o condutor ficou parado ${duracao(agora - ultimoTique)} (o PC dormiu?) — conferindo o lugar na fila`)
    }
    ultimoTique = agora
    if (!fs.existsSync(arquivo) || idade(arquivo) > PRAZO_MS) {
      apagar(arquivo)
      ficha = novaFicha()
      arquivo = path.join(FILA, `${ficha}.json`)
      escreverJson(arquivo, { ficha, ...info, chegou: Date.now() })
      ultimaRenovacao = Date.now()
      avisar('  ↩ o lugar na fila venceu enquanto o condutor esteve parado: voltei para o fim')
    }
    if (agora - ultimaRenovacao >= SINAL_MS) { tocar(arquivo); ultimaRenovacao = agora }
    const fila = fichasNaFila()
    if (agora >= julgarDesde) for (const f of fila) if (f.idade > PRAZO_MS && f.ficha !== ficha) apagar(f.arquivo)
    const vivas = fila.filter((f) => f.idade <= PRAZO_MS || f.ficha === ficha)
    const posicao = vivas.findIndex((f) => f.ficha === ficha) + 1
    const dono = quemTemAVez()
    const temVez = fs.existsSync(VEZ)
    if (posicao === 1) {
      if (!temVez) {
        if (tentarCriarAVez(ficha, info)) { apagar(arquivo); return { ficha, assumiuVencida } }
      } else if (agora >= julgarDesde && idade(VIDA) > PRAZO_MS) {
        vencerAVez(dono, avisar)
        assumiuVencida = true
        continue
      }
    }
    aoMudar?.({ posicao, naFila: vivas.length, dono })
    if (agora - ultimoAviso >= AVISO_MS || (dono && dono.ficha !== donoAvisado)) {
      donoAvisado = dono?.ficha ?? null
      ultimoAviso = agora
      avisar(dono
        ? `  ⏳ na fila da bateria (posição ${posicao} de ${vivas.length}) · rodando agora: mesa ${dono.mesa}, há ${duracao(agora - dono.desde)}`
        : `  ⏳ na fila da bateria (posição ${posicao} de ${vivas.length}) · a vez está passando de mão`)
    }
    await dormir(OLHAR_MS)
  }
}

/** Renova o sinal da vez; se ela deixou de ser minha, avisa (e para de renovar). */
function segurarAVez(ficha, aoPerder) {
  let ultimo = Date.now()
  const relogio = setInterval(() => {
    const agora = Date.now()
    const parou = agora - ultimo > PRAZO_MS
    ultimo = agora
    const dono = quemTemAVez()
    if (!dono || dono.ficha !== ficha) {
      clearInterval(relogio)
      aoPerder(parou ? 'o condutor ficou parado além do prazo e a vez passou para outra bateria' : 'a vez passou para outra bateria')
      return
    }
    tocar(VIDA)
  }, SINAL_MS)
  return () => clearInterval(relogio)
}
function soltarAVez(ficha) {
  if (quemTemAVez()?.ficha !== ficha) return
  const destino = path.join(PASTA, `vez-solta-${Date.now()}-${sorte()}`)
  try { fs.renameSync(VEZ, destino) } catch { return }
  apagar(destino)
}

// ------------------------------------------------------------------ rodar os programas
async function rodarProgramas({ ficha, escrever, execDir }) {
  const r = { conferencias: 0, reprovacoes: [], velocidade: 0, funcionamento: 0, blocos: [], interrompida: null, codigo: 0 }
  const vigia = pathToFileURL(path.join(AQUI, 'vigia.mjs')).href
  const rastro = path.join(execDir, 'rastro.txt')
  const marca = path.join(execDir, 'vigia-encerrou.txt')
  apagar(marca)
  for (const programa of PROGRAMAS) {
    if (quemTemAVez()?.ficha !== ficha) { r.interrompida = 'a vez deixou de ser desta bateria'; return r }
    const [arquivo, ...args] = Array.isArray(programa) ? programa : [programa]
    let bloco = { nome: `${path.basename(arquivo)} (o começo)`, inicio: Date.now() }
    let falhasAqui = 0
    let placar = null
    const ultimas = [] // as últimas linhas: se o programa cair sem nenhum ✘, elas dizem o porquê
    const filho = spawn(process.execPath, ['--import', vigia, path.resolve(RAIZ, arquivo), ...args], {
      cwd: RAIZ,
      env: { ...process.env, BATERIA_RASTRO: rastro, BATERIA_VEZ: VEZ, BATERIA_FICHA: ficha, BATERIA_MARCA: marca },
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
    })
    const linhas = (fluxo) => {
      let resto = ''
      fluxo.on('data', (pedaco) => {
        const partes = (resto + pedaco.toString()).split('\n')
        resto = partes.pop()
        for (const l of partes) tratar(l)
      })
      fluxo.on('end', () => { if (resto) tratar(resto) })
    }
    const tratar = (linha) => {
      const limpa = semCor(linha).replace(/\r$/, '')
      if (limpa.startsWith('@@placar ')) { try { placar = JSON.parse(limpa.slice(9)) } catch { /* nada */ } return }
      escrever(`${linha.replace(/\r$/, '')}\n`)
      const t = limpa.trim()
      if (t) { ultimas.push(t.slice(0, 200)); if (ultimas.length > 6) ultimas.shift() }
      if (/^== .* ==$/.test(t)) {
        r.blocos.push({ ...bloco, ms: Date.now() - bloco.inicio })
        bloco = { nome: t.slice(3, -3), inicio: Date.now() }
      } else if (t.startsWith('✔')) r.conferencias += 1
      else if (t.startsWith('✘')) { r.conferencias += 1; falhasAqui += 1; if (r.reprovacoes.length < 40) r.reprovacoes.push(t.slice(0, 300)) }
    }
    linhas(filho.stdout)
    linhas(filho.stderr)
    const codigo = await new Promise((ok) => filho.on('close', (c) => ok(c ?? 1)))
    r.blocos.push({ ...bloco, ms: Date.now() - bloco.inicio })
    if (fs.existsSync(marca)) { r.interrompida = fs.readFileSync(marca, 'utf8') || 'o vigia encerrou a bateria'; return r }
    if (placar) { r.velocidade += placar.velocidade; r.funcionamento += placar.funcionamento }
    else if (codigo !== 0) r.funcionamento += Math.max(1, falhasAqui)
    if (codigo !== 0 && falhasAqui === 0) r.reprovacoes.push(`✘ ${path.basename(arquivo)} caiu (código ${codigo}): ${ultimas.join(' ⏎ ')}`)
    if (codigo !== 0) { r.codigo = 1; return r } // como o "&&" de antes: parou no primeiro que reprovou
  }
  return r
}

// ------------------------------------------------------------------ uma execução inteira
async function executar({ deNovo, execId, escrever }) {
  garantirPastas()
  const id = execId ?? `${Date.now()}-${MESA.replace(/[^\w.-]+/g, '_').slice(0, 60)}-${sorte()}`
  const execDir = path.join(EXECUCOES, id)
  fs.mkdirSync(execDir, { recursive: true })
  const arqEstado = path.join(execDir, 'estado.json')
  const estado = { id, mesa: MESA, raiz: RAIZ, pid: process.pid, situacao: 'na-fila', inicio: Date.now(), ...(lerJson(arqEstado) ?? {}), situacaoFinal: null }
  estado.situacao = 'na-fila'
  const gravar = () => escreverJson(arqEstado, { ...estado, atualizado: Date.now() })
  gravar()
  const vida = setInterval(() => { try { tocar(path.join(execDir, 'vida')) } catch { /* nada */ } }, SINAL_MS)
  tocar(path.join(execDir, 'vida'))
  const terminar = (situacao, codigo, extra = {}) => {
    clearInterval(vida)
    Object.assign(estado, { situacao, codigo, fim: Date.now(), ...extra })
    gravar()
    return codigo
  }

  const especiais = variaveisEspeciais()
  const podeCarimbar = especiais.length === 0 && (!DE_MENTIRA || Boolean(process.env.BATERIA_PASTA))
  const digital = impressaoDigital()
  if (!deNovo) {
    const c = carimboValido(digital.impressao)
    if (c) {
      escrever(`\n✔ bateria do banco: ${frasesDoCarimbo(c)}\n`)
      return terminar('verde', 0, { doCarimbo: c, resumo: frasesDoCarimbo(c) })
    }
  }
  escrever(`\n== Bateria do banco (mesa ${MESA}) — ${digital.arquivos} arquivos na impressão digital ==\n`)
  if (especiais.length) escrever(`  ⚠ com ${especiais.join(', ')} ligada(s): roda, mas não deixa carimbo\n`)

  for (;;) {
    const { ficha, assumiuVencida } = await pegarAVez({
      info: { mesa: MESA, execucao: id, pid: process.pid },
      avisar: (t) => escrever(`${t}\n`),
      aoMudar: ({ posicao, naFila, dono }) => {
        if (estado.posicao !== posicao || estado.naFila !== naFila || estado.rodandoAgora?.mesa !== dono?.mesa) {
          Object.assign(estado, { posicao, naFila, rodandoAgora: dono ? { mesa: dono.mesa, desde: dono.desde } : null })
          gravar()
        }
      },
    })
    let perdeu = null
    const parar = segurarAVez(ficha, (porque) => { perdeu = porque })
    try {
      // quem estava na fila confere o carimbo ao pegar a vez: a bateria que acabou pode ter sido a mesma
      const agoraDigital = impressaoDigital()
      const c = deNovo ? null : carimboValido(agoraDigital.impressao)
      if (c) {
        escrever(`\n✔ bateria do banco: ${frasesDoCarimbo(c)}\n`)
        return terminar('verde', 0, { doCarimbo: c, resumo: frasesDoCarimbo(c) })
      }
      if (assumiuVencida) await dormir(CARENCIA_MS)
      Object.assign(estado, { situacao: 'rodando', comecouARodar: Date.now(), posicao: 0, rodandoAgora: null })
      gravar()
      escrever(`  ▶ a vez é desta mesa (${horaBR(Date.now())}): rodando os ${PROGRAMAS.length} programas\n`)
      apagar(path.join(execDir, 'rastro.txt'))
      const inicio = Date.now()
      const r = await rodarProgramas({ ficha, escrever, execDir })
      if (r.interrompida || perdeu) {
        escrever(`\n  ↩ bateria interrompida (${perdeu ?? r.interrompida}): de volta para a fila\n`)
        estado.situacao = 'na-fila'
        gravar()
        continue
      }
      const ms = Date.now() - inicio
      const verde = r.codigo === 0
      escrever(`\n== Os 10 blocos mais demorados ==\n`)
      for (const [i, b] of [...r.blocos].sort((a, b2) => b2.ms - a.ms).slice(0, 10).entries()) escrever(`  ${String(i + 1).padStart(2)}. ${duracao(b.ms).padStart(12)} · ${b.nome}\n`)
      const resumo = verde
        ? `VERDE em ${duracao(ms)} · ${r.conferencias} conferências`
        : `REPROVOU em ${duracao(ms)} · velocidade: ${r.velocidade} · funcionamento: ${r.funcionamento} · ${r.conferencias} conferências`
      escrever(`\n== Bateria do banco: ${resumo} ==\n`)
      if (!verde && r.velocidade > 0) escrever('  (a velocidade reprovada já foi medida 3 vezes com a vez garantida: é lentidão de verdade — não rode tudo de novo por causa dela)\n')
      let carimbou = false
      if (verde && podeCarimbar) {
        const fora = leiturasForaDaCobertura(fs.existsSync(path.join(execDir, 'rastro.txt')) ? fs.readFileSync(path.join(execDir, 'rastro.txt'), 'utf8').split('\n') : [])
        const depois = impressaoDigital()
        if (fora.length) escrever(`  ⚠ sem carimbo: a bateria leu o que a impressão digital não cobre — ${fora.slice(0, 10).join(', ')}${fora.length > 10 ? ' …' : ''}\n`)
        else if (depois.impressao !== agoraDigital.impressao) escrever('  ⚠ sem carimbo: arquivos mudaram enquanto a bateria rodava\n')
        else {
          escreverJson(path.join(CARIMBOS, `${agoraDigital.impressao}.json`), {
            impressao: agoraDigital.impressao, resultado: 'verde', quando: Date.now(), mesa: MESA, raiz: RAIZ,
            node: process.version, duracaoMs: ms, conferencias: r.conferencias, arquivos: agoraDigital.arquivos,
          })
          carimbou = true
          escrever(`  ✔ carimbo deixado: a mesma impressão digital responde na hora até ${horaBR(Math.min(Date.now() + VALIDADE_CARIMBO_MS, fimDoDiaBR()))}\n`)
        }
      }
      return terminar(verde ? 'verde' : 'reprovou', verde ? 0 : 1, {
        resumo, duracaoMs: ms, conferencias: r.conferencias, velocidade: r.velocidade, funcionamento: r.funcionamento,
        reprovacoes: r.reprovacoes, carimbou, blocos: [...r.blocos].sort((a, b2) => b2.ms - a.ms).slice(0, 10),
      })
    } finally {
      parar()
      soltarAVez(ficha)
    }
  }
}
function fimDoDiaBR() {
  // o último instante do dia de hoje em Brasília (UTC−3, sem horário de verão)
  const [a, m, d] = diaBR(Date.now()).split('-').map(Number)
  return Date.UTC(a, m - 1, d, 23 + 3, 59, 59)
}

// ------------------------------------------------------------------ começar e esperar
function comecar(deNovo) {
  garantirPastas()
  const id = `${Date.now()}-${MESA.replace(/[^\w.-]+/g, '_').slice(0, 60)}-${sorte()}`
  const execDir = path.join(EXECUCOES, id)
  fs.mkdirSync(execDir, { recursive: true })
  const log = path.join(execDir, 'saida.log')
  escreverJson(path.join(execDir, 'estado.json'), { id, mesa: MESA, raiz: RAIZ, situacao: 'comecando', inicio: Date.now(), atualizado: Date.now() })
  tocar(path.join(execDir, 'vida'))
  const ambiente = Object.fromEntries(Object.entries(process.env).filter(([k]) => k.startsWith('BATERIA_')))
  const args = [fileURLToPath(import.meta.url), 'rodar', '--execucao', id, '--saida', log, ...(deNovo ? ['--de-novo'] : []),
    ...(Object.keys(ambiente).length ? ['--ambiente', Buffer.from(JSON.stringify(ambiente)).toString('base64url')] : [])]
  let soltou = false
  if (process.platform === 'win32') {
    // pelo WMI: o processo nasce fora da árvore (e do "job") da sessão que pediu — sobrevive ao
    // fim do turno e ao corte do comando. SEM JANELA (o dono, 30/12 22:11: "um cmd de node.js toda
    // hora abrindo aqui"): o console que o Windows cria para ele nasce escondido (ShowWindow = 0)
    const linha = [process.execPath, ...args].map((a) => `"${a}"`).join(' ')
    const ps = `$si = New-CimInstance -ClassName Win32_ProcessStartup -ClientOnly -Property @{ ShowWindow = [uint16]0 }; `
      + `$r = Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{ CommandLine = '${linha.replace(/'/g, "''")}'; CurrentDirectory = '${RAIZ.replace(/'/g, "''")}'; ProcessStartupInformation = $si }; if ($r.ReturnValue -ne 0) { exit 1 }; $r.ProcessId`
    try {
      execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-EncodedCommand', Buffer.from(ps, 'utf16le').toString('base64')], { stdio: ['ignore', 'pipe', 'pipe'], timeout: 60_000, windowsHide: true })
      soltou = true
    } catch { /* cai no jeito comum */ }
  }
  if (!soltou) spawn(process.execPath, args, { cwd: RAIZ, detached: true, stdio: 'ignore', windowsHide: true }).unref()
  console.log(`▶ bateria do banco solta (mesa ${MESA}): ${id}`)
  console.log('  acompanhe com: npm run test:banco -- esperar   (volta em no máximo 8 minutos)')
  return 0
}

function ultimaDaMesa() {
  let ids = []
  try { ids = fs.readdirSync(EXECUCOES) } catch { /* nada */ }
  return ids.map((i) => lerJson(path.join(EXECUCOES, i, 'estado.json'))).filter((e) => e && e.raiz === RAIZ).sort((a, b) => b.inicio - a.inicio)[0] ?? null
}

async function esperar(id, ateS) {
  const limite = Date.now() + Math.min(ESPERA_MAX_S, ateS ?? ESPERA_MAX_S) * 1000
  const alvo = id ?? ultimaDaMesa()?.id
  if (!alvo) { console.log('nenhuma bateria desta mesa para esperar — comece uma: npm run test:banco -- comecar'); return 4 }
  const execDir = path.join(EXECUCOES, alvo)
  let ultimoAviso = 0
  for (;;) {
    const e = lerJson(path.join(execDir, 'estado.json'))
    if (!e) { console.log(`a bateria ${alvo} não existe`); return 4 }
    if (e.situacao === 'verde') { console.log(`✔ VERDE — ${e.resumo}`); return 0 }
    if (e.situacao === 'reprovou') {
      console.log(`✘ REPROVOU — ${e.resumo}`)
      for (const r of e.reprovacoes ?? []) console.log(`  ${r}`)
      console.log(`  a saída inteira: ${path.join(execDir, 'saida.log')}`)
      return 1
    }
    if (idade(path.join(execDir, 'vida')) > PRAZO_MS) {
      console.log(`✘ INTERROMPIDA — a bateria ${alvo} parou de dar sinal (${e.situacao}); a saída até ali: ${path.join(execDir, 'saida.log')}. Comece outra.`)
      return 4
    }
    const agora = Date.now()
    const como = e.situacao === 'rodando'
      ? `rodando há ${duracao(agora - (e.comecouARodar ?? e.inicio))}`
      : `na fila há ${duracao(agora - e.inicio)}${e.posicao ? ` (posição ${e.posicao} de ${e.naFila})` : ''}${e.rodandoAgora ? ` · rodando agora: mesa ${e.rodandoAgora.mesa}, há ${duracao(agora - e.rodandoAgora.desde)}` : ''}`
    if (agora >= limite) { console.log(`⏳ AINDA RODANDO — ${como}. Espere de novo: npm run test:banco -- esperar`); return 3 }
    if (agora - ultimoAviso >= AVISO_MS) { console.log(`  … ${como}`); ultimoAviso = agora }
    await dormir(3000)
  }
}

function situacao() {
  const dono = quemTemAVez()
  console.log(dono ? `a vez: mesa ${dono.mesa}, há ${duracao(Date.now() - dono.desde)} (sinal de ${duracao(idade(VIDA))} atrás)` : 'a vez: livre')
  for (const [i, f] of fichasNaFila().entries()) console.log(`  fila ${i + 1}: mesa ${f.dados?.mesa ?? '?'} (sinal de ${duracao(f.idade)} atrás)`)
  const d = impressaoDigital()
  const c = carimboValido(d.impressao)
  console.log(c ? `esta mesa: ${frasesDoCarimbo(c)}` : 'esta mesa: sem carimbo válido para o conteúdo de agora')
  return 0
}

// ------------------------------------------------------------------ a linha de comando
const ehPrincipal = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (ehPrincipal) {
  const valor = (n) => (argv.includes(n) ? argv[argv.indexOf(n) + 1] : undefined)
  const comando = argv.find((a) => !a.startsWith('--') && a !== valor('--execucao') && a !== valor('--saida') && a !== valor('--ambiente') && a !== valor('--ate')) ?? 'rodar'
  const deNovo = argv.includes('--de-novo')
  let codigo
  if (comando === 'comecar' || comando === 'começar') codigo = comecar(deNovo)
  else if (comando === 'esperar') codigo = await esperar(argv.find((a, i) => i > argv.indexOf('esperar') && !a.startsWith('--') && a !== valor('--ate')), valor('--ate') ? Number(valor('--ate')) : undefined)
  else if (comando === 'situacao' || comando === 'situação') codigo = situacao()
  else if (comando === 'rodar') {
    const arqSaida = valor('--saida')
    const fd = arqSaida ? fs.openSync(arqSaida, 'a') : null
    const escrever = fd !== null ? (t) => fs.writeSync(fd, t) : (t) => process.stdout.write(t)
    try {
      codigo = await executar({ deNovo, execId: valor('--execucao'), escrever })
    } catch (e) {
      escrever(`\n✘ o condutor caiu: ${e.stack ?? e.message}\n`)
      codigo = 1
    }
    if (fd !== null) fs.closeSync(fd)
  } else {
    console.log(`comando desconhecido: ${comando} (use: comecar, esperar, situacao ou nada)`)
    codigo = 4
  }
  process.exit(codigo)
}
