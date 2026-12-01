/**
 * Bancada da auditoria final do Chat 2.0 (SESSAO-67): carrega o esquema e TODAS as
 * migrations UMA vez no PGlite, monta o volume ×100 (a pessoa em 122 conversas,
 * 36 mil mensagens, reações, favoritas e arquivos) e mede as 10 portas mais
 * chamadas pela tela: mediana e p90 de 31 chamadas + a linha de topo do
 * EXPLAIN (ANALYZE, BUFFERS). Também imprime o tamanho em disco de cada
 * tabela do chat por linha (base da estimativa de 1 ano).
 *
 * Uso: node supabase/testes/bancada-chat-auditoria.mjs
 */
import { PGlite } from '@electric-sql/pglite'
import { pg_trgm } from '@electric-sql/pglite/contrib/pg_trgm'
import { readFile, readdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const MIGRATIONS = path.join(RAIZ, 'supabase/migrations')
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
  create table if not exists realtime.messages (id uuid primary key default gen_random_uuid(), topic text not null, extension text not null default 'broadcast', payload jsonb, event text, private boolean default true, inserted_at timestamp not null default now());
  create or replace function realtime.topic() returns text language sql stable as $$ select nullif(current_setting('realtime.topic', true), '')::text $$;
  create or replace function realtime.send(payload jsonb, event text, topic text, private boolean default true) returns void language plpgsql as $$ begin insert into realtime.messages (payload, event, topic, private) values (payload, event, topic, private); end $$;
`)
await bd.exec(await readFile(path.join(RAIZ, '_docs/Supabase-fabrica/supabase-fabrica-schema.sql'), 'utf8'))
for (const f of (await readdir(MIGRATIONS)).filter((x) => x.endsWith('.sql')).sort()) {
  await bd.exec(await readFile(path.join(MIGRATIONS, f), 'utf8'))
}

const EU = '00000000-0000-0000-0000-00000000b001'
await bd.exec(`
  insert into public.plt_usuarios (nome, email, cpf, usuario, papel, auth_user_id) values
    ('Bancada Eu', 'bancada.eu@teste.com', '963.000.001-01', 'bancada.eu', 'admin', '${EU}'),
    ('Bancada Outra', 'bancada.outra@teste.com', '963.000.002-02', 'bancada.outra', 'lider', null);
`)
const [eu] = (await bd.query(`select id from public.plt_usuarios where usuario = 'bancada.eu'`)).rows
const [outra] = (await bd.query(`select id from public.plt_usuarios where usuario = 'bancada.outra'`)).rows
await bd.exec(`alter table public.plt_chat_mensagens disable trigger user`)
await bd.exec(`
  insert into public.plt_chat_conversas (tipo, nome) select 'canal', 'Volume ' || g from generate_series(1, 120) g;
  insert into public.plt_chat_participantes (conversa_id, usuario_id, papel)
  select c.id, u.id, 'membro' from public.plt_chat_conversas c
   cross join (values ('${eu.id}'::uuid), ('${outra.id}'::uuid)) u(id)
   where c.nome like 'Volume %' on conflict do nothing;
  insert into public.plt_chat_mensagens (conversa_id, autor_id, tipo, texto, criada_em)
  select c.id, case when g % 3 = 0 then '${eu.id}'::uuid else '${outra.id}'::uuid end, 'texto',
         'Mensagem de volume ' || g || ' sobre a montagem do guarda-roupa e a entrega da semana',
         now() - make_interval(mins => 36000 - g)
    from public.plt_chat_conversas c cross join generate_series(1, 300) g where c.nome like 'Volume %';
  insert into public.plt_chat_reacoes (mensagem_id, usuario_id, emoji)
  select id, '${outra.id}'::uuid, '👍' from public.plt_chat_mensagens where id % 7 = 0;
  insert into public.plt_chat_favoritas (usuario_id, mensagem_id)
  select '${eu.id}'::uuid, id from public.plt_chat_mensagens where id % 50 = 0;
  insert into public.plt_chat_arquivos (caminho, conversa_id, mensagem_id, classe, ordem)
  select conversa_id || '/x/' || id || '.webp', conversa_id, id, 'midia', 0 from public.plt_chat_mensagens where id % 20 = 0;
`)
await bd.exec(`alter table public.plt_chat_mensagens enable trigger user`)
await bd.exec(`vacuum analyze`)
await bd.exec(`select set_config('request.jwt.claim.sub', '${EU}', false)`)
const [conv] = (await bd.query(`select id from public.plt_chat_conversas where nome = 'Volume 60'`)).rows
const [msg] = (await bd.query(`select max(id) id from public.plt_chat_mensagens where conversa_id = ${conv.id}`)).rows
const [meio] = (await bd.query(`select id from public.plt_chat_mensagens where conversa_id = ${conv.id} order by id offset 150 limit 1`)).rows

async function medir(nome, sql) {
  const t = []
  for (let i = 0; i < 31; i++) {
    const t0 = performance.now()
    await bd.query(sql())
    t.push(performance.now() - t0)
  }
  t.sort((a, b) => a - b)
  const plano = (await bd.query(`explain (analyze, buffers) ${sql()}`)).rows.map((r) => r['QUERY PLAN'])
  console.log(`| ${nome} | ${t[15].toFixed(1)} ms | ${t[27].toFixed(1)} ms | ${plano[0].replace(/\|/g, '/')} |`)
}

console.log('| Porta | mediana | p90 | EXPLAIN (ANALYZE, BUFFERS) — topo |')
console.log('|---|---|---|---|')
if (process.env.EXP_BUSCA) {
  const q = (await bd.query(`select plt_privado.fn_chat_consulta_busca($1)::text q`, [process.env.EXP_BUSCA])).rows[0].q
  console.log(q)
  const p = await bd.query(`explain (analyze, buffers) select m.id from public.plt_chat_mensagens m where m.apagada_em is null and to_tsvector('portuguese', plt_privado.fn_chat_sem_acento(m.texto)) @@ $1::tsquery and m.conversa_id = any (array(select plt_privado.fn_chat_minhas_conversas())) order by m.id desc limit 20`, [q])
  console.log(p.rows.map((r) => r['QUERY PLAN']).join('\n'))
  process.exit(0)
}
if (!process.env.SO_BUSCA) await medir('abertura do app (`plt_fn_abertura`)', () => `select public.plt_fn_abertura(null, false)`)
await medir('lista de conversas (`plt_fn_chat_conversas_v2`)', () => `select * from public.plt_fn_chat_conversas_v2()`)
await medir('lista, filtro Não lidas', () => `select * from public.plt_fn_chat_conversas_v2('nao_lidas')`)
await medir('mensagens 1ª página (`plt_fn_chat_mensagens_v2`)', () => `select public.plt_fn_chat_mensagens_v2(${conv.id})`)
await medir('mensagens página seguinte (cursor)', () => `select public.plt_fn_chat_mensagens_v2(${conv.id}, ${meio.id})`)
await medir('enviar texto (`plt_fn_chat_enviar_v2`)', () => `select public.plt_fn_chat_enviar_v2(${conv.id}, 'texto', 'oi da bancada', null, null, gen_random_uuid(), false)`)
await medir('marcar lida (`plt_fn_chat_marcar_lida`)', () => `select public.plt_fn_chat_marcar_lida(${conv.id}, ${msg.id})`)
await medir('reagir (`plt_fn_chat_reagir`)', () => `select public.plt_fn_chat_reagir(${msg.id}, '❤️')`)
await medir('busca geral (`plt_fn_chat_buscar`)', () => `select * from public.plt_fn_chat_buscar('guarda-roupa entrega')`)
await medir('busca geral, 1 palavra comum', () => `select * from public.plt_fn_chat_buscar('entrega')`)
await medir('busca geral, palavra rara', () => `select * from public.plt_fn_chat_buscar('xilofone')`)
await medir('busca dentro da conversa', () => `select * from public.plt_fn_chat_buscar('guarda-roupa entrega', ${conv.id})`)
if (process.env.SO_BUSCA) process.exit(0)
await medir('mídia da conversa (`plt_fn_chat_midia`)', () => `select public.plt_fn_chat_midia(${conv.id})`)
await medir('favoritas (`plt_fn_chat_favoritas`)', () => `select * from public.plt_fn_chat_favoritas()`)
await medir('figurinhas ao abrir o seletor (`plt_fn_chat_figurinhas_abrir`)', () => `select public.plt_fn_chat_figurinhas_abrir()`)

// tamanho por linha (base da estimativa de 1 ano)
const tam = await bd.query(`
  select c.relname, c.reltuples::bigint linhas, pg_total_relation_size(c.oid) total, pg_relation_size(c.oid) dados
    from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relkind = 'r' and c.relname in ('plt_chat_mensagens','plt_chat_reacoes','plt_chat_favoritas','plt_chat_arquivos','plt_chat_participantes')`)
console.log('\n| Tabela | linhas | total com índices | bytes por linha (total) |')
console.log('|---|---|---|---|')
for (const r of tam.rows) console.log(`| ${r.relname} | ${r.linhas} | ${(Number(r.total) / 1048576).toFixed(1)} MB | ${r.linhas > 0 ? Math.round(Number(r.total) / Number(r.linhas)) : '-'} |`)
// o peso de cada índice das mensagens (36 mil linhas)
const idx = await bd.query(`
  select i.relname, pg_relation_size(i.oid) as b
    from pg_index x join pg_class i on i.oid = x.indexrelid
   where x.indrelid = 'public.plt_chat_mensagens'::regclass
   order by 2 desc`)
const sozinha = Number((await bd.query(`select pg_relation_size('public.plt_chat_mensagens') as b`)).rows[0].b)
console.log('\n| Parte de plt_chat_mensagens | tamanho | bytes por mensagem |')
console.log('|---|---|---|')
console.log(`| a tabela (sem índices) | ${(sozinha / 1048576).toFixed(1)} MB | ${Math.round(sozinha / 36000)} |`)
for (const r of idx.rows) console.log(`| ${r.relname} | ${(Number(r.b) / 1048576).toFixed(2)} MB | ${Math.round(Number(r.b) / 36000)} |`)
await bd.close()
