/**
 * Bancada de medição do chat (SESSAO-60, revisão r1): carrega o esquema e as
 * migrations UMA vez no PGlite, monta o volume ×100 da bateria e mede, lado a
 * lado, a lista e a abertura de HOJE (setembro / a abertura da main) e as da
 * fundação 2.0. Mais rápida que a bateria inteira — para comparar versões.
 *
 * Uso: node supabase/testes/bancada-chat.mjs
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
// a abertura de HOJE (a vigente na main), com outro nome
const migHoje = (await readFile(path.join(MIGRATIONS, '20261111050000_plt_abertura_motivo.sql'), 'utf8')).replace(/\r\n/g, '\n')
const ini = migHoje.indexOf('create or replace function public.plt_fn_abertura(')
const fim = migHoje.indexOf('$$;', migHoje.indexOf('return v_ret;')) + 3
await bd.exec(migHoje.slice(ini, fim).replace('function public.plt_fn_abertura(', 'function public.plt_fn_abertura_hoje('))

// o volume da bateria: a pessoa em 122 conversas, 36 mil mensagens
const EU = '00000000-0000-0000-0000-00000000b001'
await bd.exec(`
  insert into public.plt_usuarios (nome, email, cpf, usuario, papel, auth_user_id) values
    ('Bancada Eu', 'bancada.eu@teste.com', '963.000.001-01', 'bancada.eu', 'operador', '${EU}'),
    ('Bancada Outra', 'bancada.outra@teste.com', '963.000.002-02', 'bancada.outra', 'lider', null);
`)
const [eu] = (await bd.query(`select id from public.plt_usuarios where usuario = 'bancada.eu'`)).rows
const [outra] = (await bd.query(`select id from public.plt_usuarios where usuario = 'bancada.outra'`)).rows
await bd.exec(`alter table public.plt_chat_mensagens disable trigger plt_chat_mensagens_transmitir`)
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
  analyze;
`)
await bd.exec(`alter table public.plt_chat_mensagens enable trigger plt_chat_mensagens_transmitir`)
// o autovacuum de produção mantém o mapa de visibilidade em dia (índice sem tocar a tabela)
await bd.exec(`vacuum analyze public.plt_chat_mensagens`)
await bd.exec(`select set_config('request.jwt.claim.sub', '${EU}', false)`)

async function medir(nome, sql) {
  const t = []
  for (let i = 0; i < 31; i++) {
    const t0 = performance.now()
    await bd.query(sql)
    t.push(performance.now() - t0)
  }
  t.sort((a, b) => a - b)
  console.log(`${nome.padEnd(48)} mediana ${t[15].toFixed(1).padStart(6)} ms · p90 ${t[27].toFixed(1).padStart(6)} ms`)
}
// HOJE de verdade: a main tem o índice (conversa, id) SEM o autor — mede assim primeiro
await bd.exec(`drop index public.plt_chat_mensagens_conversa_idx; create index plt_chat_mensagens_conversa_idx on public.plt_chat_mensagens (conversa_id, id desc)`)
await bd.exec(`vacuum analyze public.plt_chat_mensagens`)
await medir('HOJE  lista de setembro (5), índice da main', `select * from public.plt_fn_chat_conversas()`)
await medir('HOJE  abertura da main, índice da main', `select public.plt_fn_abertura_hoje(null, false)`)
await medir('2.0   lista nova, índice da main', `select * from public.plt_fn_chat_conversas_v2()`)
// o índice da fundação (com o autor incluído)
await bd.exec(`drop index public.plt_chat_mensagens_conversa_idx; create index plt_chat_mensagens_conversa_idx on public.plt_chat_mensagens (conversa_id, id desc) include (autor_id)`)
await bd.exec(`vacuum analyze public.plt_chat_mensagens`)
await medir('HOJE  lista de setembro (5)', `select * from public.plt_fn_chat_conversas()`)
await medir('2.0   lista nova pedindo 5', `select * from public.plt_fn_chat_conversas_v2('todas', null, null, null, 5)`)
await medir('2.0   lista nova (fixadas + 15)', `select * from public.plt_fn_chat_conversas_v2()`)
await medir('2.0   lista com filtro Não lidas', `select * from public.plt_fn_chat_conversas_v2('nao_lidas')`)
await medir('2.0   lista com busca', `select * from public.plt_fn_chat_conversas_v2('todas', 'volume 6')`)
await medir('HOJE  abertura (a da main)', `select public.plt_fn_abertura_hoje(null, false)`)
await medir('2.0   abertura nova', `select public.plt_fn_abertura(null, false)`)
// experimentos (BANCADA_EXP=1): variantes da lista para achar onde vai o tempo
if (process.env.BANCADA_EXP) {
  const portas = (await readFile(path.join(MIGRATIONS, '20261201101000_plt_chat2_fundacao_portas.sql'), 'utf8')).replace(/\r\n/g, '\n')
  const i0 = portas.indexOf('create or replace function public.plt_fn_chat_conversas_v2(')
  const f0 = portas.indexOf('$$;', portas.indexOf('return query', i0)) + 3
  const corpo = portas.slice(i0, f0)
  const variantes = {
    semFuncoesPorLinha: (c) => c.replace('plt_privado.fn_chat_pode_escrever(f.id, v_eu)', 'true').replace('plt_privado.fn_chat_administra(f.id, v_eu)', 'false'),
    semMembros: (c) => c.replace(/\(select count\(\*\)::int from public\.plt_chat_participantes x\s+where x\.conversa_id = f\.id and x\.saiu_em is null\)/, '0'),
    semContagem: (c) => c.replace('limit 100) x', 'limit 0) x'),
  }
  for (const [nome, mudar] of Object.entries(variantes)) {
    await bd.exec(mudar(corpo).replace('function public.plt_fn_chat_conversas_v2(', 'function public.exp_' + nome + '('))
    await medir('EXP ' + nome, 'select * from public.exp_' + nome + '()')
  }
}
await bd.close()
