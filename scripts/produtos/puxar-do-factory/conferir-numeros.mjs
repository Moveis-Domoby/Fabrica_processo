/**
 * SESSAO-93 · A PROVA DO NÚMERO DA PEÇA nos 5 móveis que já têm 3D no sistema (SESSAO-89).
 *
 * Para cada um dos 5: lê o pacote que o puxador gravou e a forma 3D que já está no sistema
 * (os anexos da 89) e confere, peça por peça, que a peça de número N da lista é a peça N
 * da forma 3D (as mesmas medidas, com folga de 1,6 mm, e o mesmo material) — e que nenhum
 * número se repete. Sai com 1 se algum não bater.
 *
 *   node scripts/produtos/puxar-do-factory/conferir-numeros.mjs [--saida <pasta>] [--anexos89 <pasta>]
 */
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { conferirComA3d } from './montar-pacote.mjs'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..')
const arg = (n, p) => (process.argv.indexOf(n) > 0 ? process.argv[process.argv.indexOf(n) + 1] : p)
const saida = path.resolve(arg('--saida', path.join(RAIZ, '_escritorio/handoffs/sessao-93-saida')))
const anexos = path.resolve(arg('--anexos89', path.join(RAIZ, '_escritorio/handoffs/sessao-89-anexos')))
const CINCO = ['43a814c2', '7fb3774e', '8ed8c55b', 'b4f228fc', 'b74ed331']

let falhas = 0
for (const codigo of CINCO) {
  const pacote = JSON.parse(await readFile(path.join(saida, `${codigo}.json`), 'utf8'))
  const daSessao89 = JSON.parse(await readFile(path.join(anexos, 'formas3d', `${codigo}.json`), 'utf8'))
  const porNumero = new Map(daSessao89.pecas.map((p) => [p.n, p]))
  const vistos = new Set()
  const erros = []
  for (const p of pacote.pecas.filter((x) => x.tipo === 'chapa')) {
    if (vistos.has(p.ref)) erros.push(`o número ${p.ref} aparece duas vezes`)
    vistos.add(p.ref)
    const motivo = conferirComA3d(
      { n: p.ref, nome: p.nome, comprimento: p.comprimento_mm, largura: p.largura_mm, esp: p.espessura_mm, material: p.material },
      porNumero.get(p.ref),
    )
    if (motivo) erros.push(motivo)
  }
  const mesmaLista = JSON.stringify(pacote.forma3d.pecas) === JSON.stringify(daSessao89.pecas)
  if (!mesmaLista) erros.push('a lista de peças da forma 3D puxada é diferente da que está no sistema')
  falhas += erros.length
  console.log(`${erros.length ? '✘' : '✔'} ${codigo} ${pacote.modelo.nome}: ${vistos.size} peças, cada número é a mesma peça na forma 3D do sistema${erros.length ? ` — ${erros.join('; ')}` : ''}`)
}
if (falhas) process.exit(1)
console.log('Os 5: o número de cada peça da lista é o número da peça marcada no 3D.')
