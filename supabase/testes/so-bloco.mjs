// Atalho de quem desenvolve: monta o banco de teste (as migrations uma vez) e roda
// SÓ os blocos pedidos — a bateria inteira continua sendo `npm run test:banco`.
//   node supabase/testes/so-bloco.mjs sessao-80-aviso-da-vespera.mjs
import { PGlite } from '@electric-sql/pglite'
import { pg_trgm } from '@electric-sql/pglite/contrib/pg_trgm'
import { readFile, readdir } from 'node:fs/promises'
import { fileURLToPath, pathToFileURL } from 'node:url'
import path from 'node:path'
import { criarVelocidade, imprimirPlacar } from './velocidade.mjs'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const MIGRATIONS = path.join(RAIZ, 'supabase/migrations')
let falhas = 0
const conferir = (ok, d, det = '') => {
  if (ok) console.log(`  \x1b[32m✔\x1b[0m ${d}`)
  else {
    falhas += 1
    console.log(`  \x1b[31m✘\x1b[0m ${d}${det ? ` — ${det}` : ''}`)
  }
}
const titulo = (t) => console.log(`\n== ${t} ==`)
// SESSAO-102: o mesmo ajudante de velocidade da bateria inteira (os blocos o recebem igual)
const velocidade = criarVelocidade(conferir)
const bd = new PGlite({ extensions: { pg_trgm } })
await bd.exec(`
  do $$ begin
    if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
    if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
    if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role nologin bypassrls; end if;
  end $$;
  create schema if not exists auth; create schema if not exists extensions;
  create or replace function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  create schema if not exists realtime;
  create table if not exists realtime.messages (id uuid primary key default gen_random_uuid(), topic text not null,
    extension text not null default 'broadcast', payload jsonb, event text, private boolean default true, inserted_at timestamp not null default now());
  create or replace function realtime.topic() returns text language sql stable as $$ select nullif(current_setting('realtime.topic', true), '')::text $$;
  create or replace function realtime.send(payload jsonb, event text, topic text, private boolean default true)
    returns void language plpgsql as $$ begin insert into realtime.messages (payload, event, topic, private) values (payload, event, topic, private); end $$;
`)
await bd.exec(await readFile(path.join(RAIZ, '_docs/Supabase-fabrica/supabase-fabrica-schema.sql'), 'utf8'))
for (const f of (await readdir(MIGRATIONS)).filter((x) => x.endsWith('.sql')).sort()) {
  try {
    await bd.exec(await readFile(path.join(MIGRATIONS, f), 'utf8'))
  } catch (e) {
    falhas += 1
    console.log(`✘ ${f}: ${e.message}`)
  }
}
for (const b of process.argv.slice(2)) {
  await (await import(pathToFileURL(path.join(RAIZ, 'supabase/testes/blocos', b)).href)).default({ bd, conferir, velocidade, titulo, MIGRATIONS, RAIZ })
}
await bd.close()
imprimirPlacar(falhas)
console.log(falhas ? `\n${falhas} falha(s)` : '\nverde')
process.exit(falhas ? 1 : 0)
