/**
 * SESSAO-76 · DESLIGA o ambiente de teste das permissões que ESTA mesa subiu.
 *
 *   npm run teste:permissoes:desligar            todos os desta mesa
 *   npm run teste:permissoes:desligar -- 5702    só o da porta do app 5702
 *
 * Lê os PIDs guardados em .teste-permissoes/<porta>.pid (cada ambiente grava os
 * seus ao subir), pede para o ambiente se desligar sozinho e, se ele não sair,
 * derruba SÓ aqueles PIDs (com os filhos). Nunca procura processo pelo nome nem
 * por pedaço do comando: o Escritório e o próprio agente também têm "node" e o
 * nome da mesa no comando (a queda de 11/12, 05:53).
 */
import { spawnSync } from 'node:child_process'
import { readdir, readFile, rm } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const PASTA = path.join(RAIZ, '.teste-permissoes')
const so = process.argv[2]
const vivo = (pid) => { try { process.kill(pid, 0); return true } catch { return false } }
const arquivos = (await readdir(PASTA).catch(() => [])).filter((f) => f.endsWith('.pid') && (!so || f === `${so}.pid`))
if (!arquivos.length) console.log('Nenhum ambiente de teste desta mesa está no ar.')
for (const f of arquivos) {
  const info = JSON.parse(await readFile(path.join(PASTA, f), 'utf8'))
  await fetch(`${info.api}/local/desligar`, { method: 'POST' }).catch(() => null)
  for (let i = 0; i < 20 && vivo(info.pid); i += 1) await new Promise((ok) => setTimeout(ok, 250))
  for (const pid of [info.vite, info.pid]) {
    if (!pid || !vivo(pid)) continue
    if (process.platform === 'win32') spawnSync('taskkill', ['/PID', String(pid), '/T', '/F'], { stdio: 'ignore' })
    else process.kill(pid, 'SIGTERM')
  }
  await rm(path.join(PASTA, f), { force: true })
  console.log(`desligado  ${info.app} (PIDs ${info.pid} e ${info.vite})`)
}
