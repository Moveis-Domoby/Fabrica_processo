/**
 * SESSAO-76c · As frases de permissão na bateria antiga.
 *
 *   node scripts/permissoes/gerar.mjs --conferir --frases .tmp-76c/frases.json
 *   node supabase/testes/permissoes/frases-na-bateria.mjs .tmp-76c/frases.json
 *
 * O gerador das portas troca a frase antiga de papel ("é gesto da logística…") pela de
 * permissão ("Você não tem a permissão de …"). A bateria antiga conferia a frase antiga
 * por expressão regular: cada expressão que casava uma frase antiga trocada passa a
 * aceitar também a frase nova dela (a recusa continua sendo conferida, só a redação mudou).
 * Idempotente: rodar de novo não muda nada.
 */
import { readFile, readdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..')
const pares = JSON.parse(await readFile(process.argv[2], 'utf8'))
const escapar = (t) => t.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')
const arquivos = ['supabase/testes/testar-migrations.mjs',
  ...(await readdir(path.join(RAIZ, 'supabase/testes/blocos'))).filter((a) => a.endsWith('.mjs')).map((a) => `supabase/testes/blocos/${a}`)]
// a expressão literal num contexto de conferência: antes de .test( ou como argumento (depois de "(" ou ", ")
const LITERAL = /(?<=[(,]\s*|\s)\/((?:[^/\\\n[]|\\.|\[(?:[^\]\\\n]|\\.)*\])+)\/([gimsuy]*)(?=\s*(?:\.test\(|[,)]))/g
let total = 0
for (const arq of arquivos) {
  const p = path.join(RAIZ, arq)
  const texto = await readFile(p, 'utf8')
  let n = 0
  const novo = texto.replace(LITERAL, (tudo, fonte, flags) => {
    if (fonte.includes('Você não tem a permissão')) return tudo
    let re
    try { re = new RegExp(fonte, flags.replace('g', '')) } catch { return tudo }
    const novas = [...new Set(pares.filter(([antiga, nova]) => re.test(antiga) && !re.test(nova)).map(([, nova]) => nova))]
    if (!novas.length) return tudo
    n += 1
    return `/(?:${fonte})|${novas.map(escapar).join('|')}/${flags}`
  })
  if (n) {
    await writeFile(p, novo)
    console.log(`${arq}: ${n} conferência(s) aceitam também a frase de permissão`)
    total += n
  }
}
console.log(`total: ${total}`)
