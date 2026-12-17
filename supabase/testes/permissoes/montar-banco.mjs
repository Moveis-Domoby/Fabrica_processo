/**
 * SESSAO-74 — monta o banco local (PGlite) com o esquema da integração e as
 * migrations, uma vez. Não toca em Supabase nenhum.
 */
import { PGlite } from '@electric-sql/pglite'
import { pg_trgm } from '@electric-sql/pglite/contrib/pg_trgm'
import { readFile, readdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

export const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..')
const MIGRATIONS = path.join(RAIZ, 'supabase/migrations')

/** O preparo (papéis, auth, realtime) sai da própria bateria, para não haver duas cópias. */
async function preparo() {
  const texto = await readFile(path.join(RAIZ, 'supabase/testes/testar-migrations.mjs'), 'utf8')
  const ate = texto.indexOf('await bd.exec(await readFile(ESQUEMA_INTEGRACAO')
  return [...texto.slice(0, ate).matchAll(/await bd\.exec\(`([\s\S]*?)`\)/g)].map((m) => m[1])
}

/** O mesmo banco, num motor novo: o PGlite perde um pouco de pilha a cada erro, e as provas recusam milhares de vezes. */
export async function renovar(bd) {
  const copia = await bd.dumpDataDir('none')
  await bd.close()
  return new PGlite({ loadDataDir: copia, extensions: { pg_trgm } })
}

export async function montarBanco({ ate } = {}) {
  const bd = new PGlite({ extensions: { pg_trgm } })
  for (const sql of await preparo()) await bd.exec(sql)
  await bd.exec(await readFile(path.join(RAIZ, '_docs/Supabase-fabrica/supabase-fabrica-schema.sql'), 'utf8'))
  const arquivos = (await readdir(MIGRATIONS)).filter((f) => f.endsWith('.sql')).sort()
  for (const a of arquivos) {
    if (ate && a >= ate) break
    try {
      await bd.exec(await readFile(path.join(MIGRATIONS, a), 'utf8'))
    } catch (e) {
      throw new Error(`${a}: ${e.message}`)
    }
  }
  return bd
}
