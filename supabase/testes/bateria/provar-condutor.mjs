/**
 * SESSAO-102 · A prova do condutor com a bateria DE MENTIRA (programas de poucos segundos),
 * em processos separados e numa pasta da vez própria (nunca a de verdade).
 *   node supabase/testes/bateria/provar-condutor.mjs            todas (uns 8 minutos)
 *   node supabase/testes/bateria/provar-condutor.mjs fila carimbo   só as pedidas
 * Cenas: janela · duas · tres · morto · congelado · velocidade · carimbo · comecar
 * Do começo ao fim, um vigia de janelas anota toda janela visível nova: nenhuma de console pode aparecer.
 */
import { execFileSync, spawn } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const AQUI = path.dirname(fileURLToPath(import.meta.url))
const CONDUTOR = path.join(AQUI, 'condutor.mjs')
const MENTIRA = path.join(AQUI, 'de-mentira.mjs').split(path.sep).join('/')
const BASE = fs.mkdtempSync(path.join(os.tmpdir(), 'prova-condutor-'))
const dormir = (ms) => new Promise((r) => setTimeout(r, ms))
let falhas = 0
const conferir = (ok, d, det = '') => {
  if (ok) console.log(`  \x1b[32m✔\x1b[0m ${d}`)
  else { falhas += 1; console.log(`  \x1b[31m✘\x1b[0m ${d}${det ? ` — ${det}` : ''}`) }
}

function novaCena(nome) {
  const dir = path.join(BASE, nome)
  const raiz = path.join(dir, 'raiz')
  for (const p of ['supabase', 'src', '_docs']) fs.mkdirSync(path.join(raiz, p), { recursive: true })
  fs.writeFileSync(path.join(raiz, 'supabase/a.sql'), 'select 1;\n')
  fs.writeFileSync(path.join(raiz, 'src/b.ts'), 'export {}\n')
  fs.writeFileSync(path.join(raiz, '_docs/nota.md'), 'texto\n')
  fs.writeFileSync(path.join(raiz, 'package.json'), '{}\n')
  const git = (...a) => execFileSync('git', ['-C', raiz, '-c', 'core.autocrlf=false', '-c', 'user.email=prova@local', '-c', 'user.name=prova', ...a], { stdio: 'ignore', windowsHide: true })
  git('init', '-q'); git('add', '-A'); git('commit', '-qm', 'fixture')
  return { dir, raiz, pasta: path.join(dir, 'pasta'), diario: path.join(dir, 'diario.jsonl') }
}

function lancar(cena, nome, { segundos = 3, modo = 'verde', args = ['--de-novo'], comando = 'rodar' } = {}) {
  const env = {
    ...process.env, BATERIA_PASTA: cena.pasta, BATERIA_RAIZ: cena.raiz, BATERIA_MESA: nome,
    BATERIA_PROGRAMAS: JSON.stringify([[MENTIRA, String(segundos), modo]]),
    BATERIA_DIARIO_TESTE: cena.diario, BATERIA_NOME_TESTE: nome,
  }
  const filho = spawn(process.execPath, [CONDUTOR, comando, ...args], { env, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true })
  let saida = ''
  filho.stdout.on('data', (d) => { saida += d })
  filho.stderr.on('data', (d) => { saida += d })
  const inicio = Date.now()
  const fim = new Promise((ok) => filho.on('close', (c) => ok({ codigo: c, ms: Date.now() - inicio })))
  return { nome, filho, fim, saida: () => saida }
}

/** Os intervalos em que cada programa de mentira esteve vivo (primeira e última anotação). */
function intervalos(cena) {
  if (!fs.existsSync(cena.diario)) return []
  const por = new Map()
  for (const l of fs.readFileSync(cena.diario, 'utf8').split('\n').filter(Boolean)) {
    const e = JSON.parse(l)
    const k = `${e.nome}#${e.pid}`
    const i = por.get(k) ?? { nome: e.nome, pid: e.pid, de: e.t, ate: e.t }
    i.de = Math.min(i.de, e.t); i.ate = Math.max(i.ate, e.t)
    por.set(k, i)
  }
  return [...por.values()].sort((a, b) => a.de - b.de)
}
const semSobreposicao = (iv) => iv.every((x, i) => i === 0 || x.de >= iv[i - 1].ate)
const esperarAte = async (cond, ms, passo = 250) => { const ate = Date.now() + ms; while (Date.now() < ate) { if (cond()) return true; await dormir(passo) } return cond() }
const comecou = (cena, nome) => intervalos(cena).filter((i) => i.nome === nome)

function suspender(pid, acao) {
  const ps = `Add-Type -Name N -Namespace W -MemberDefinition '[DllImport("ntdll.dll")] public static extern int NtSuspendProcess(IntPtr h); [DllImport("ntdll.dll")] public static extern int NtResumeProcess(IntPtr h);'; $p = [System.Diagnostics.Process]::GetProcessById(${pid}); [W.N]::Nt${acao}Process($p.Handle) | Out-Null`
  execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', ps], { stdio: 'ignore', windowsHide: true })
}

// ---------------------------------------------------------------- as janelas (o dono, 30/12 22:11)
// O tipo do Windows que lista as janelas VISÍVEIS (EnumWindows + IsWindowVisible) e olha o console de
// um processo (AttachConsole + GetConsoleWindow). A janela de console pertence ao conhost/Terminal,
// não ao node: por isso a lista é de janelas, não de processos.
const TIPO_JANELAS = `Add-Type @'
using System; using System.Runtime.InteropServices; using System.Text; using System.Collections.Generic;
public class Jan {
  public delegate bool CB(IntPtr h, IntPtr l);
  [DllImport("user32.dll")] public static extern bool EnumWindows(CB cb, IntPtr l);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint p);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
  [DllImport("kernel32.dll")] public static extern bool AttachConsole(uint p);
  [DllImport("kernel32.dll")] public static extern bool FreeConsole();
  [DllImport("kernel32.dll")] public static extern IntPtr GetConsoleWindow();
  public static List<string> Visiveis() {
    var r = new List<string>();
    EnumWindows((h, l) => { if (IsWindowVisible(h)) { uint p; GetWindowThreadProcessId(h, out p); var s = new StringBuilder(200); GetWindowText(h, s, 200); r.Add(h.ToInt64() + "|" + p + "|" + s); } return true; }, IntPtr.Zero);
    return r;
  }
  public static string Console(uint p) {
    FreeConsole();
    if (!AttachConsole(p)) return "sem-console";
    IntPtr h = GetConsoleWindow(); bool v = h != IntPtr.Zero && IsWindowVisible(h); FreeConsole();
    return h == IntPtr.Zero ? "sem-janela" : (v ? "VISIVEL" : "escondida");
  }
}
'@
`
const ps = (script) => ['-NoProfile', '-NonInteractive', '-EncodedCommand', Buffer.from(script, 'utf16le').toString('base64')]
const nomeDoProcesso = `function NomeDe($p) { try { (Get-Process -Id $p -ErrorAction Stop).ProcessName } catch { '?' } }`

/** Vigia de janelas: fica de pé a prova inteira e anota toda janela visível que NÃO existia no começo. */
function vigiarJanelas() {
  const script = `${TIPO_JANELAS}${nomeDoProcesso}
$base = @{}; foreach ($j in [Jan]::Visiveis()) { $base[$j.Split('|')[0]] = 1 }
[Console]::Out.WriteLine("PRONTO " + $base.Count); [Console]::Out.Flush()
while ($true) { foreach ($j in [Jan]::Visiveis()) { $c = $j.Split('|'); if (-not $base.ContainsKey($c[0])) { $base[$c[0]] = 1; [Console]::Out.WriteLine("NOVA|" + $c[0] + "|" + (NomeDe ([int]$c[1])) + "|" + $c[2]); [Console]::Out.Flush() } }; Start-Sleep -Milliseconds 300 }`
  const filho = spawn('powershell.exe', ps(script), { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true })
  const novas = []
  let pronto = false
  let base = 0
  filho.stdout.on('data', (d) => {
    for (const l of d.toString().split(/\r?\n/).filter(Boolean)) {
      if (l.startsWith('PRONTO')) { pronto = true; base = Number(l.split(' ')[1]) }
      else if (l.startsWith('NOVA|')) { const [, hwnd, proc, ...t] = l.split('|'); novas.push({ hwnd, proc, titulo: t.join('|'), quando: Date.now() }) }
    }
  })
  return { pronto: () => pronto, base: () => base, novas, parar: () => filho.kill() }
}
// as janelas que a bateria abriria: console (conhost/Terminal) ou um dos programas que ela chama
const DE_CONSOLE = /^(node|conhost|OpenConsole|WindowsTerminal|powershell|pwsh|cmd|git|bash|sh)$/i
function consoleDe(pid) {
  return execFileSync('powershell.exe', ps(`${TIPO_JANELAS}[Jan]::Console(${pid})`), { windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim()
}

const CENAS = {
  async janela() {
    console.log('\n== O "começar" não abre janela nenhuma na tela ==')
    const c = novaCena('janela')
    const antes = vigia.novas.length
    const s = lancar(c, 'escondida', { comando: 'comecar', segundos: 20 })
    const rs = await s.fim
    await esperarAte(() => comecou(c, 'escondida').length > 0, 20_000)
    const estado = (() => {
      const dir = path.join(c.pasta, 'execucoes')
      const id = fs.readdirSync(dir)[0]
      return JSON.parse(fs.readFileSync(path.join(dir, id, 'estado.json'), 'utf8'))
    })()
    const pidCondutor = estado.pid
    const pidPrograma = intervalos(c).find((i) => i.nome === 'escondida')?.pid
    const condutorConsole = pidCondutor ? consoleDe(pidCondutor) : '?'
    const programaConsole = pidPrograma ? consoleDe(pidPrograma) : '?'
    await dormir(2000)
    const abertas = vigia.novas.slice(antes).filter((j) => DE_CONSOLE.test(j.proc))
    conferir(rs.codigo === 0, '"começar" soltou a bateria de mentira')
    conferir(condutorConsole !== 'VISIVEL' && condutorConsole !== '?', `o console do condutor solto está escondido (${condutorConsole})`)
    conferir(programaConsole !== 'VISIVEL' && programaConsole !== '?', `o console do programa da bateria está escondido (${programaConsole})`)
    conferir(abertas.length === 0, 'a lista de janelas visíveis durante a bateria solta é a mesma de antes (nenhuma janela nova de console)', JSON.stringify(abertas))
    const e = lancar(c, 'escondida', { comando: 'esperar' }); const re = await e.fim
    conferir(re.codigo === 0 && /VERDE/.test(e.saida()), 'e a bateria escondida termina verde (o "esperar" vê)')
  },
  async duas() {
    console.log('\n== Duas mesas pedem a bateria ao mesmo tempo ==')
    const c = novaCena('duas')
    const a = lancar(c, 'mesa-A', { segundos: 6 })
    const b = lancar(c, 'mesa-B', { segundos: 6 })
    const [ra, rb] = await Promise.all([a.fim, b.fim])
    const iv = intervalos(c)
    conferir(ra.codigo === 0 && rb.codigo === 0, 'as duas terminam verdes', JSON.stringify({ ra, rb }))
    conferir(iv.length === 2 && semSobreposicao(iv), 'a segunda só começa quando a primeira termina (nunca as duas ao mesmo tempo)', JSON.stringify(iv))
    conferir(/na fila da bateria \(posição 1 de 1\) · rodando agora: mesa mesa-/.test(a.saida() + b.saida()), 'quem espera diz quem está rodando, há quanto tempo e a posição')
  },
  async tres() {
    console.log('\n== Três na fila entram na ordem de chegada ==')
    const c = novaCena('tres')
    const a = lancar(c, 'primeira', { segundos: 5 })
    await esperarAte(() => comecou(c, 'primeira').length > 0, 10_000)
    const b = lancar(c, 'segunda', { segundos: 3 })
    await dormir(1500)
    const t = lancar(c, 'terceira', { segundos: 3 })
    await Promise.all([a.fim, b.fim, t.fim])
    const ordem = intervalos(c).map((i) => i.nome)
    conferir(JSON.stringify(ordem) === JSON.stringify(['primeira', 'segunda', 'terceira']) && semSobreposicao(intervalos(c)), 'entram na ordem de chegada, uma por vez', JSON.stringify(ordem))
  },
  async morto() {
    console.log('\n== O dono da vez morto à força (e o número do processo reaproveitado) ==')
    const c = novaCena('morto')
    const a = lancar(c, 'morta', { segundos: 300 })
    await esperarAte(() => comecou(c, 'morta').length > 0, 15_000)
    const b = lancar(c, 'proxima', { segundos: 3 })
    await dormir(3000)
    const morte = Date.now()
    process.kill(a.filho.pid) // TerminateProcess: só o condutor; o programa dele fica órfão
    // o Windows reaproveita números: o dono gravado passa a apontar para um processo VIVO qualquer
    const dono = path.join(c.pasta, 'vez', 'dono.json')
    const d = JSON.parse(fs.readFileSync(dono, 'utf8'))
    fs.writeFileSync(dono, JSON.stringify({ ...d, pid: process.pid }))
    const rb = await b.fim
    const iv = intervalos(c)
    const prox = iv.find((i) => i.nome === 'proxima')
    const orfa = iv.find((i) => i.nome === 'morta')
    conferir(rb.codigo === 0 && prox && prox.de - morte <= 120_000, `a próxima assume sozinha em até 2 minutos (assumiu em ${prox ? Math.round((prox.de - morte) / 1000) : '?'} s), mesmo com o número do processo de um vivo`)
    conferir(orfa && prox && orfa.ate <= prox.de, `o programa órfão da morta se encerrou sozinho antes (${orfa ? Math.round((orfa.ate - morte) / 1000) : '?'} s depois da morte): nunca duas rodando`, JSON.stringify(iv))
    conferir(/a vez da mesa morta venceu/.test(b.saida()), 'a próxima diz que a vez venceu')
  },
  async congelado() {
    console.log('\n== O dono da vez congelado além do prazo e depois retomado ==')
    const c = novaCena('congelado')
    const a = lancar(c, 'congelada', { segundos: 60 })
    await esperarAte(() => comecou(c, 'congelada').length > 0, 15_000)
    const b = lancar(c, 'ativa', { segundos: 5 })
    await dormir(2000)
    suspender(a.filho.pid, 'Suspend')
    const congelou = Date.now()
    await dormir(85_000)
    suspender(a.filho.pid, 'Resume')
    const [ra, rb] = await Promise.all([a.fim, b.fim])
    const iv = intervalos(c)
    conferir(ra.codigo === 0 && rb.codigo === 0, 'as duas terminam verdes (a congelada volta para a fila e roda depois)', JSON.stringify({ ra, rb }))
    conferir(semSobreposicao(iv) && iv.map((i) => i.nome).join(',') === 'congelada,ativa,congelada', 'nunca duas rodando: a congelada parou, a ativa rodou, a congelada rodou de novo depois', JSON.stringify(iv.map((i) => ({ ...i, de: i.de - congelou, ate: i.ate - congelou }))))
    conferir(/bateria interrompida \(/.test(a.saida()) && /de volta para a fila/.test(a.saida()), 'a congelada, ao voltar, confere que a vez não é mais dela e volta para a fila')
  },
  async velocidade() {
    console.log('\n== Velocidade e funcionamento ==')
    const c = novaCena('velocidade')
    const v2 = lancar(c, 'v2', { segundos: 1, modo: 'velocidade-na-2a' }); const r2 = await v2.fim
    conferir(r2.codigo === 0 && /80\.0 ms → 20\.0 ms \(passou na 2ª medida\)/.test(v2.saida()), 'passou na 2ª medida: verde, com as medidas na tela')
    const v3 = lancar(c, 'v3', { segundos: 1, modo: 'velocidade-reprova' }); const r3 = await v3.fim
    conferir(r3.codigo === 1 && /90\.0 ms → 90\.0 ms → 90\.0 ms/.test(v3.saida()) && /velocidade: 1 · funcionamento: 0/.test(v3.saida()), 'reprovou nas 3: bateria reprovada, contada como velocidade')
    const f = lancar(c, 'f', { segundos: 1, modo: 'funcionamento-reprova' }); const rf = await f.fim
    conferir(rf.codigo === 1 && /medidas feitas: 1/.test(f.saida()) && /velocidade: 0 · funcionamento: 1/.test(f.saida()), 'funcionamento reprovado: reprova na primeira, sem repetir')
  },
  async carimbo() {
    console.log('\n== O carimbo ==')
    const c = novaCena('carimbo')
    const rodou = (x) => /▶ a vez é desta mesa/.test(x.saida())
    const r1 = lancar(c, 'm1', { args: [] }); await r1.fim
    const r2 = lancar(c, 'm2', { args: [] }); const t2 = await r2.fim
    conferir(rodou(r1) && !rodou(r2) && t2.codigo === 0 && t2.ms < 5000 && /verde às \d\d:\d\d, na mesa m1, com os mesmos arquivos/.test(r2.saida()), `mesmo conteúdo: a segunda sai verde em segundos (${t2.ms} ms), sem rodar`)
    fs.appendFileSync(path.join(c.raiz, 'supabase/a.sql'), 'x')
    const r3 = lancar(c, 'm3', { args: [] }); await r3.fim
    conferir(rodou(r3), 'um caractere mudado em supabase/ (sem commit): roda')
    fs.appendFileSync(path.join(c.raiz, 'src/b.ts'), 'y')
    const r3b = lancar(c, 'm3b', { args: [] }); await r3b.fim
    conferir(rodou(r3b), 'um caractere mudado em src/: roda')
    fs.appendFileSync(path.join(c.raiz, '_docs/nota.md'), 'só texto')
    const r4 = lancar(c, 'm4', { args: [] }); await r4.fim
    conferir(!rodou(r4) && /verde às/.test(r4.saida()), 'só um texto de _docs/ mudou: vale o carimbo')
    const arq = fs.readdirSync(path.join(c.pasta, 'carimbos')).map((a) => path.join(c.pasta, 'carimbos', a))
    const ultimo = arq.sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs)[0]
    const orig = JSON.parse(fs.readFileSync(ultimo, 'utf8'))
    fs.writeFileSync(ultimo, JSON.stringify({ ...orig, quando: orig.quando - 13 * 3600_000 }))
    const r5 = lancar(c, 'm5', { args: [] }); await r5.fim
    conferir(rodou(r5), 'carimbo vencido (mais de 12 h): roda')
    const novo = JSON.parse(fs.readFileSync(ultimo, 'utf8'))
    fs.writeFileSync(ultimo, JSON.stringify({ ...novo, node: 'v0.0.0' }))
    const r6 = lancar(c, 'm6', { args: [] }); await r6.fim
    conferir(rodou(r6), 'carimbo de outra versão do Node: roda')
    const r7 = lancar(c, 'm7', { args: ['--de-novo'] }); await r7.fim
    conferir(rodou(r7), '--de-novo ignora o carimbo e roda')
    const antes = fs.readdirSync(path.join(c.pasta, 'carimbos')).length
    const r8 = lancar(c, 'm8', { args: [], modo: 'funcionamento-reprova' }); await r8.fim
    const r9 = lancar(c, 'm9', { args: [], modo: 'funcionamento-reprova' }); await r9.fim
    conferir(rodou(r9) && fs.readdirSync(path.join(c.pasta, 'carimbos')).length === antes, 'a bateria reprovada (parcial) não deixa carimbo: a seguinte roda de novo')
    // quem estava na fila confere o carimbo ao pegar a vez
    fs.appendFileSync(path.join(c.raiz, 'supabase/a.sql'), 'z')
    const q1 = lancar(c, 'q1', { args: [], segundos: 4 })
    await esperarAte(() => comecou(c, 'q1').length > 0, 10_000)
    const q2 = lancar(c, 'q2', { args: [], segundos: 4 })
    await Promise.all([q1.fim, q2.fim])
    conferir(rodou(q1) && !rodou(q2) && /verde às \d\d:\d\d, na mesa q1/.test(q2.saida()) && /na fila da bateria/.test(q2.saida()), 'quem estava na fila confere o carimbo ao pegar a vez: a que acabou era do mesmo conteúdo, sai na hora')
  },
  async comecar() {
    console.log('\n== Começar e esperar ==')
    const c = novaCena('comecar')
    const ini = Date.now()
    const s = lancar(c, 'solta', { comando: 'comecar', segundos: 25 })
    const rs = await s.fim
    conferir(rs.codigo === 0 && Date.now() - ini < 15_000, `"começar" volta em segundos (${Math.round((Date.now() - ini) / 1000)} s)`, s.saida())
    await esperarAte(() => comecou(c, 'solta').length > 0, 20_000)
    conferir(comecou(c, 'solta').length > 0, 'a bateria continua depois de o comando que a soltou terminar')
    const e1 = lancar(c, 'solta', { comando: 'esperar', args: ['--ate', '4'] }); const re1 = await e1.fim
    conferir(re1.codigo === 3 && /AINDA RODANDO — rodando há/.test(e1.saida()) && re1.ms < 10_000, `"esperar" com prazo curto volta "ainda rodando" (código 3, ${Math.round(re1.ms / 1000)} s)`, e1.saida())
    const e2 = lancar(c, 'solta', { comando: 'esperar' }); const re2 = await e2.fim
    conferir(re2.codigo === 0 && /VERDE/.test(e2.saida()) && re2.ms < 480_000, `"esperar" volta "verde" (código 0) quando termina (${Math.round(re2.ms / 1000)} s)`, e2.saida())
    const r = lancar(c, 'solta', { comando: 'comecar', modo: 'funcionamento-reprova', segundos: 1 }); await r.fim
    const e3 = lancar(c, 'solta', { comando: 'esperar' }); const re3 = await e3.fim
    conferir(re3.codigo === 1 && /REPROVOU/.test(e3.saida()) && /funcionamento reprovado/.test(e3.saida()), '"esperar" volta "reprovou" (código 1) com as reprovações')
  },
}

const pedidas = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(CENAS)
const t0 = Date.now()
const vigia = vigiarJanelas()
await esperarAte(() => vigia.pronto(), 60_000)
console.log(`  (vigia de janelas de pé: ${vigia.base()} janelas visíveis no começo)`)
for (const n of pedidas) {
  const ti = Date.now()
  await CENAS[n]()
  console.log(`  (${n}: ${Math.round((Date.now() - ti) / 1000)} s)`)
}
await dormir(1500)
vigia.parar()
console.log('\n== A prova inteira: nenhuma janela de console apareceu na tela ==')
const deConsole = vigia.novas.filter((j) => DE_CONSOLE.test(j.proc))
conferir(deConsole.length === 0, `nenhuma janela nova de console em toda a prova (${vigia.novas.length} janela(s) nova(s) de outros programas no PC: ${[...new Set(vigia.novas.map((j) => j.proc))].join(', ') || 'nenhuma'})`, JSON.stringify(deConsole))
fs.rmSync(BASE, { recursive: true, force: true, maxRetries: 5 })
console.log(falhas ? `\n\x1b[31m${falhas} falha(s)\x1b[0m` : `\n\x1b[32mCONDUTOR PROVADO\x1b[0m (${Math.round((Date.now() - t0) / 1000)} s)`)
process.exit(falhas ? 1 : 0)
