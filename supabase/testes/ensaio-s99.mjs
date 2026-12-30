// SESSAO-99 · o ensaio ×100 do "Menos comprados" (fora da bateria: pesado).
// Monta o banco de teste (todas as migrations), enche a conta pronta com o volume
// de produção ×100 (estimado no handoff) e mede a porta nos quatro jeitos.
//   node supabase/testes/ensaio-s99.mjs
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
  create table if not exists realtime.messages (id uuid primary key default gen_random_uuid(), topic text not null,
    extension text not null default 'broadcast', payload jsonb, event text, private boolean default true, inserted_at timestamp not null default now());
  create or replace function realtime.topic() returns text language sql stable as $$ select nullif(current_setting('realtime.topic', true), '')::text $$;
  create or replace function realtime.send(payload jsonb, event text, topic text, private boolean default true)
    returns void language plpgsql as $$ begin insert into realtime.messages (payload, event, topic, private) values (payload, event, topic, private); end $$;
`)
await bd.exec(await readFile(path.join(RAIZ, '_docs/Supabase-fabrica/supabase-fabrica-schema.sql'), 'utf8'))
for (const f of (await readdir(MIGRATIONS)).filter((x) => x.endsWith('.sql')).sort()) {
  try { await bd.exec(await readFile(path.join(MIGRATIONS, f), 'utf8')) } catch (e) { console.log(`✘ ${f}: ${e.message}`) }
}
const X = Number(process.argv[2] ?? 100)
// produção em 28/12 (do pedido): 1.085 nomes no período inteiro, ~150–250 linhas por mês,
// ~40 meses; o catálogo ~1.000 móveis ativos. ×X: a conta e os nomes crescem X vezes
// (o rabo de nomes únicos cresce com os pedidos); o cadastro fica (o catálogo não cresce ×100).
console.log(`enchendo ×${X}…`)
await bd.exec(`
  insert into public.produtos (tiny_id, codigo, descricao, classe, tipo_variacao, situacao, unidade, raw, tipo_estoque)
  select 99500000 + k, case when k % 20 = 0 then null else 'ENS' || k end, 'Movel Ensaio ' || k || ' - Cor ' || (k % 7),
         case when k % 25 = 0 then 'S' else 'F' end, 'N', case when k % 15 = 0 then 'I' else 'A' end, 'un', '{}',
         case when k % 10 = 0 then 'insumo' else 'movel' end
    from generate_series(1, 1200) k on conflict (tiny_id) do nothing;
  -- o período inteiro: 1.085 × X linhas (60% com código de móvel, 20% personalizado, o resto avulso)
  insert into public.plt_comercial_itens_catalogo (mes, codigo, nome, nome_norm, personalizado, vezes, ultima_venda)
  select 'tudo', c.codigo, c.nome, plt_privado.fn_comercial_nome_norm(c.nome), c.pers, c.vezes, now() - (c.k % 900) * interval '1 day'
    from (select k, case when k % 5 < 3 then 'ENS' || (k % 1200 + 1) else '' end as codigo,
                 case when k % 5 = 3 then 'Movel Personalizado ' || k else 'Item Ensaio ' || k end as nome,
                 k % 5 = 3 as pers, 1 + (k % 40) as vezes
            from generate_series(1, 1085 * ${X}) k) c;
  -- 12 meses de 200 × X linhas
  insert into public.plt_comercial_itens_catalogo (mes, codigo, nome, nome_norm, personalizado, vezes, ultima_venda)
  select to_char(date_trunc('month', now()) - m * interval '1 month', 'YYYY-MM'), c.codigo, c.nome, plt_privado.fn_comercial_nome_norm(c.nome), c.pers, c.vezes,
         date_trunc('month', now()) - m * interval '1 month' + (c.k % 27) * interval '1 day'
    from generate_series(0, 11) m
   cross join (select k, case when k % 5 < 3 then 'ENS' || (k % 1200 + 1) else '' end as codigo,
                      case when k % 5 = 3 then 'Movel Personalizado ' || k else 'Item Ensaio ' || k end as nome,
                      k % 5 = 3 as pers, 1 + (k % 3) as vezes
                 from generate_series(1, 200 * ${X}) k) c
  on conflict do nothing;
  insert into public.plt_comercial_itens_codigo (mes, codigo, vezes, ultima_venda)
  select mes, codigo, sum(vezes), max(ultima_venda) from public.plt_comercial_itens_catalogo
   where codigo <> '' and not personalizado group by mes, codigo
  on conflict (mes, codigo) do update set vezes = excluded.vezes, ultima_venda = excluded.ultima_venda;
  analyze public.plt_comercial_itens_catalogo; analyze public.plt_comercial_itens_codigo; analyze public.produtos;`)
const n = (await bd.query(`select count(*)::int as n from public.plt_comercial_itens_catalogo`)).rows[0].n
console.log(`conta pronta: ${n} linhas`)
const ini = new Date(); ini.setDate(1)
const mi = `${ini.toISOString().slice(0, 7)}-01T00:00:00-03:00`
const mf = new Date(ini.getFullYear(), ini.getMonth() + 1, 0)
const mfs = `${mf.getFullYear()}-${String(mf.getMonth() + 1).padStart(2, '0')}-${mf.getDate()}T23:59:59-03:00`
for (const [rot, s, e, g] of [['Só catálogo · um mês', mi, mfs, 'catalogo'], ['Só catálogo · período inteiro', null, null, 'catalogo'],
                               ['Personalizados e avulsos · período inteiro', null, null, 'fora'], ['Não vendeu nada · um mês', mi, mfs, 'sem_venda']]) {
  const q = `select public.plt_fn_comercial_menos_comprados(${s ? `'${s}'` : 'null'}, ${e ? `'${e}'` : 'null'}, '${g}') as r`
  const t = []
  for (let i = 0; i < 10; i += 1) { const a = performance.now(); await bd.query(q); t.push(performance.now() - a) }
  t.sort((a, b) => a - b)
  console.log(`${rot}: p50 ${t[4].toFixed(1)} ms · p95 ${t[9].toFixed(1)} ms`)
}
if (process.env.PERFIL) {
  // as partes do caminho, separadas (para achar onde vai o tempo)
  const ym = mi.slice(0, 7)
  for (const q of [`select count(*) from plt_privado.fn_comercial_cat_catalogo('${ym}', '${ym}')`,
                   `select count(*) from plt_privado.fn_comercial_cat_catalogo(null, null)`,
                   `select count(*) from (select plt_privado.fn_comercial_nome_norm(descricao) from public.produtos where situacao = 'A') x`,
                   `select count(*) from plt_privado.fn_comercial_cat_classificar(null, null, null, null, true)`]) {
    for (let i = 0; i < 2; i += 1) await bd.query(q)
    const a = performance.now()
    await bd.query(q)
    console.log(`${(performance.now() - a).toFixed(1)} ms · ${q.slice(0, 110)}`)
  }
  if (process.env.PERFIL === 'plano') {
    const corpo = (await bd.query(`select prosrc from pg_proc where proname = 'fn_comercial_cat_catalogo'`)).rows[0].prosrc
      .replaceAll('p_mes_ini', `'${ym}'::text`).replaceAll('p_mes_fim', `'${ym}'::text`)
    const r = await bd.query(`explain (analyze, costs off) ${corpo}`)
    console.log(r.rows.map((x) => x['QUERY PLAN']).join('\n'))
  }
}
await bd.close()
