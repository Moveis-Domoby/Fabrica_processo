/**
 * SESSAO-102 · Um programa de mentira, de poucos segundos, para provar o condutor sem gastar
 * a bateria de verdade. Imprime como a bateria (blocos e ✔/✘), usa o MESMO ajudante de
 * velocidade e anota no diário da prova quando começou e terminou (para conferir que
 * nunca duas rodaram ao mesmo tempo).
 *   node de-mentira.mjs <segundos> [modo]
 *   modos: verde · velocidade-na-2a · velocidade-reprova · funcionamento-reprova
 */
import fs from 'node:fs'
import { criarVelocidade, imprimirPlacar } from '../velocidade.mjs'

const [segundos = '3', modo = 'verde'] = process.argv.slice(2)
const DIARIO = process.env.BATERIA_DIARIO_TESTE
const nome = process.env.BATERIA_NOME_TESTE ?? 'sem nome'
const anotar = (ev) => { if (DIARIO) fs.appendFileSync(DIARIO, `${JSON.stringify({ nome, pid: process.pid, ev, t: Date.now() })}\n`) }
anotar('inicio')
let falhas = 0
const conferir = (ok, d, det = '') => {
  if (ok) console.log(`  \x1b[32m✔\x1b[0m ${d}`)
  else { falhas += 1; console.log(`  \x1b[31m✘\x1b[0m ${d}${det ? ` — ${det}` : ''}`) }
}
const velocidade = criarVelocidade(conferir)
console.log(`\n\x1b[1m== De mentira · ${nome} (${segundos} s, ${modo}) ==\x1b[0m`)
const fim = Date.now() + Number(segundos) * 1000
while (Date.now() < fim) { await new Promise((r) => setTimeout(r, 200)); anotar('vivo') }
conferir(true, 'o programa de mentira rodou')
console.log('\n\x1b[1m== De mentira · velocidade ==\x1b[0m')
let medidas = 0
if (modo === 'velocidade-na-2a') await velocidade('passa na 2ª medida (teto 50 ms)', async (n) => { medidas += 1; return n === 1 ? 80 : 20 }, (ms) => ms < 50)
if (modo === 'velocidade-reprova') await velocidade('reprova nas 3 (teto 50 ms)', async () => { medidas += 1; return 90 }, (ms) => ms < 50)
if (modo === 'funcionamento-reprova') { medidas += 1; conferir(false, 'funcionamento reprovado (não repete)') }
console.log(`  medidas feitas: ${medidas}`)
anotar('fim')
imprimirPlacar(falhas)
process.exit(falhas ? 1 : 0)
