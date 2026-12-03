/**
 * Bancada da SESSAO-71 (excluir grupo e a pasta "Grupos excluídos"): carrega o
 * esquema e TODAS as migrations no PGlite, monta o volume ×100 — a pessoa em
 * 122 conversas (36 mil mensagens) + 3.000 grupos de outras pessoas, dos quais
 * 600 em que todos saíram, 300 excluídos já apagados de todas as listas e 100
 * excluídos ainda na lista dela — e mede as portas novas e as tocadas:
 * mediana e p90 de 31 chamadas + o topo do EXPLAIN (ANALYZE, BUFFERS).
 * A pessoa é super admin (o pior caso da lista: as duas pernas da consulta).
 * As escritas (excluir, apagar da lista) rodam dentro de um ponto de volta.
 *
 * Uso: node supabase/testes/bancada-s71-excluir.mjs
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

const EU = '00000000-0000-0000-0000-00000000b071'
await bd.exec(`
  insert into public.plt_usuarios (nome, email, cpf, usuario, papel, auth_user_id, super_admin) values
    ('Bancada Eu', 'bancada71.eu@teste.com', '971.000.001-01', 'bancada71.eu', 'admin', '${EU}', true),
    ('Bancada Outra', 'bancada71.outra@teste.com', '971.000.002-02', 'bancada71.outra', 'lider', null, false),
    ('Bancada Mais', 'bancada71.mais@teste.com', '971.000.003-03', 'bancada71.mais', 'operador', null, false);
`)
const id = async (u) => (await bd.query(`select id from public.plt_usuarios where usuario = '${u}'`)).rows[0].id
const eu = await id('bancada71.eu')
const outra = await id('bancada71.outra')
const mais = await id('bancada71.mais')
await bd.exec(`alter table public.plt_chat_mensagens disable trigger user`)
await bd.exec(`
  -- a pessoa em 122 conversas com 300 mensagens cada (36 mil)
  insert into public.plt_chat_conversas (tipo, nome, criada_por) select 'canal', 'Volume ' || g, '${eu}'::uuid from generate_series(1, 122) g;
  insert into public.plt_chat_participantes (conversa_id, usuario_id, papel)
  select c.id, u.id, 'membro' from public.plt_chat_conversas c
   cross join (values ('${eu}'::uuid), ('${outra}'::uuid)) u(id) where c.nome like 'Volume %' on conflict do nothing;
  insert into public.plt_chat_mensagens (conversa_id, autor_id, tipo, texto, criada_em)
  select c.id, case when g % 3 = 0 then '${eu}'::uuid else '${outra}'::uuid end, 'texto',
         'Mensagem de volume ' || g, now() - make_interval(mins => 36000 - g)
    from public.plt_chat_conversas c cross join generate_series(1, 300) g where c.nome like 'Volume %';
  -- 3.000 grupos dos outros (2 pessoas, 20 mensagens cada)
  insert into public.plt_chat_conversas (tipo, nome, criada_por) select 'canal', 'Outros ' || g, '${outra}'::uuid from generate_series(1, 3000) g;
  insert into public.plt_chat_participantes (conversa_id, usuario_id, papel)
  select c.id, u.id, 'membro' from public.plt_chat_conversas c
   cross join (values ('${outra}'::uuid), ('${mais}'::uuid)) u(id) where c.nome like 'Outros %';
  insert into public.plt_chat_mensagens (conversa_id, autor_id, tipo, texto, criada_em)
  select c.id, '${outra}'::uuid, 'texto', 'Conversa dos outros ' || g, now() - make_interval(mins => 9000 - g)
    from public.plt_chat_conversas c cross join generate_series(1, 20) g where c.nome like 'Outros %';
  insert into public.plt_chat_arquivos (caminho, conversa_id, mensagem_id, classe, ordem)
  select conversa_id || '/x/' || id || '.webp', conversa_id, id, 'midia', 0 from public.plt_chat_mensagens where id % 20 = 0;
`)
await bd.exec(`alter table public.plt_chat_mensagens enable trigger user`)
await bd.exec(`
  -- 600 em que todos saíram; 300 excluídos e já apagados de todas as listas
  update public.plt_chat_participantes p set saiu_em = now() - interval '2 days'
    from public.plt_chat_conversas c where c.id = p.conversa_id and c.nome in (select 'Outros ' || g from generate_series(1, 600) g);
  update public.plt_chat_conversas set arquivada_em = now() - interval '1 day', excluida_por = '${outra}'::uuid
   where nome in (select 'Outros ' || g from generate_series(601, 900) g);
  update public.plt_chat_participantes p set saiu_em = c.arquivada_em
    from public.plt_chat_conversas c where c.id = p.conversa_id and c.nome in (select 'Outros ' || g from generate_series(601, 900) g);
  -- 100 excluídos ainda na lista da pessoa (ela estava)
  insert into public.plt_chat_participantes (conversa_id, usuario_id, papel)
  select c.id, '${eu}'::uuid, 'membro' from public.plt_chat_conversas c where c.nome in (select 'Outros ' || g from generate_series(901, 1000) g);
  update public.plt_chat_conversas set arquivada_em = now() - interval '3 hours', excluida_por = '${outra}'::uuid
   where nome in (select 'Outros ' || g from generate_series(901, 1000) g);
  update public.plt_chat_participantes p set saiu_em = c.arquivada_em, excluida_na_lista = true
    from public.plt_chat_conversas c where c.id = p.conversa_id and c.nome in (select 'Outros ' || g from generate_series(901, 1000) g);
`)
await bd.exec(`vacuum analyze`)
await bd.exec(`select set_config('request.jwt.claim.sub', '${EU}', false)`)
const um = async (sql) => (await bd.query(sql)).rows[0]
const meu = (await um(`select id from public.plt_chat_conversas where nome = 'Volume 60'`)).id
const vazio = (await um(`select id from public.plt_chat_conversas where nome = 'Outros 700'`)).id
const naLista = (await um(`select id from public.plt_chat_conversas where nome = 'Outros 950'`)).id
const arqVazio = (await um(`select caminho from public.plt_chat_arquivos where conversa_id = ${vazio} limit 1`))?.caminho
const arqMeu = (await um(`select caminho from public.plt_chat_arquivos where conversa_id = ${meu} limit 1`)).caminho
const arqAlheio = (await um(`select a.caminho from public.plt_chat_arquivos a join public.plt_chat_conversas c on c.id = a.conversa_id where c.nome = 'Outros 2000' limit 1`)).caminho

const contagem = await um(`select (select count(*) from public.plt_chat_conversas)::int as conversas,
                                  (select count(*) from public.plt_chat_participantes)::int as participantes,
                                  (select count(*) from public.plt_chat_mensagens)::int as mensagens`)
console.log(`Volume: ${contagem.conversas} conversas, ${contagem.participantes} participações, ${contagem.mensagens} mensagens\n`)

async function medir(nome, sql, { escrita = false } = {}) {
  const t = []
  for (let i = 0; i < 31; i++) {
    if (escrita) await bd.exec('begin')
    const t0 = performance.now()
    await bd.query(sql())
    t.push(performance.now() - t0)
    if (escrita) await bd.exec('rollback')
  }
  t.sort((a, b) => a - b)
  if (escrita) await bd.exec('begin')
  const plano = (await bd.query(`explain (analyze, buffers) ${sql()}`)).rows.map((r) => r['QUERY PLAN'])
  if (escrita) await bd.exec('rollback')
  console.log(`| ${nome} | ${t[15].toFixed(1)} ms | ${t[27].toFixed(1)} ms | ${plano[0].replace(/\|/g, '/')} |`)
}

// A/B no MESMO banco (A-242): a lista de antes (a da SESSAO-68) com outro nome
{
  const m68 = (await readFile(path.join(MIGRATIONS, '20261202100000_plt_chat2_decisoes_do_dono.sql'), 'utf8')).replace(/\r\n/g, '\n')
  const i = m68.indexOf('create function public.plt_fn_chat_conversas_v2(')
  const f = m68.indexOf('\n$$;\n', i) + 4
  await bd.exec(m68.slice(i, f).replace('public.plt_fn_chat_conversas_v2(', 'public.plt_fn_chat_conversas_v2_antes('))
}
console.log('| Porta | mediana | p90 | EXPLAIN (ANALYZE, BUFFERS) — topo |')
console.log('|---|---|---|---|')
await medir('lista "Todas" (`plt_fn_chat_conversas_v2`, com 100 excluídos na lista)', () => `select * from public.plt_fn_chat_conversas_v2()`)
await medir('A/B: a MESMA lista com a porta de antes (SESSAO-68)', () => `select * from public.plt_fn_chat_conversas_v2_antes()`)
await medir('lista "Grupos"', () => `select * from public.plt_fn_chat_conversas_v2('grupos')`)
await medir('pasta "Grupos excluídos" 1ª página (super admin, 900 vazios em 3.122)', () => `select * from public.plt_fn_chat_conversas_v2('excluidos')`)
await medir('pasta "Grupos excluídos" página seguinte (cursor)', () => `select * from public.plt_fn_chat_conversas_v2('excluidos', null, now() - interval '30 hours', 2147483647)`)
await medir('uma conversa só (o resumo do vazio, abrir por link)', () => `select * from public.plt_fn_chat_conversas_v2('todas', null, null, null, 7, ${vazio})`)
await medir('excluir o grupo (`plt_fn_chat_excluir_grupo`, 2 pessoas)', () => `select public.plt_fn_chat_excluir_grupo(${meu})`, { escrita: true })
await medir('apagar da lista (`plt_fn_chat_apagar_da_lista`)', () => `select public.plt_fn_chat_apagar_da_lista(${naLista})`, { escrita: true })
await medir('ler o vazio, 1ª página (`plt_fn_chat_vazia_mensagens`, grava a trilha)', () => `select public.plt_fn_chat_vazia_mensagens(${vazio})`, { escrita: true })
await medir('dados do vazio (`plt_fn_chat_vazia_dados`)', () => `select public.plt_fn_chat_vazia_dados(${vazio})`)
await medir('mídia do vazio (`plt_fn_chat_vazia_midia`)', () => `select public.plt_fn_chat_vazia_midia(${vazio})`, { escrita: true })
await medir('mensagens da conversa dela (porta comum, regra de participar recriada)', () => `select public.plt_fn_chat_mensagens_v2(${meu})`)
await medir('enviar texto (gatilho novo da conversa excluída)', () => `select public.plt_fn_chat_enviar_v2(${meu}, 'texto', 'oi', null, null, gen_random_uuid(), false)`, { escrita: true })
await medir('regra do armário: arquivo da conversa dela', () => `select plt_privado.fn_chat_pode_ler_arquivo('${arqMeu}')`)
await medir('regra do armário: arquivo de grupo alheio (cai no ramo do super admin)', () => `select plt_privado.fn_chat_pode_ler_arquivo('${arqAlheio}')`)
if (arqVazio) await medir('regra do armário: arquivo do vazio (super admin)', () => `select plt_privado.fn_chat_pode_ler_arquivo('${arqVazio}')`)
await medir('dados do grupo (`plt_fn_chat_dados_conversa`, + pode_excluir)', () => `select public.plt_fn_chat_dados_conversa(${meu})`)
await bd.close()
