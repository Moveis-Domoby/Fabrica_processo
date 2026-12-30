// SESSAO-101 · o ensaio ×100 das portas do Comercial sem cancelados nem devolvidos
// (fora da bateria: pesado). Monta o banco de teste, enche a venda pronta com o
// volume de produção ×X (6.146 pedidos, 209 de fora, 4.667 clientes em 28/12) e
// mede as portas que esta sessão tocou, no padrão e em "Cancelados e devolvidos".
//   node supabase/testes/ensaio-s101.mjs [X=100]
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
const N = 6146 * X
console.log(`enchendo ×${X} (${N} vendas prontas)…`)
// a venda pronta direto (os gatilhos dela desligados SÓ neste banco de ensaio); 3,4% de fora
await bd.exec(`
  alter table public.plt_comercial_vendas disable trigger user;
  insert into public.plt_comercial_vendas (pedido_id, id, numero_pedido, nome_cliente, telefone_cliente, cid, telefone_digitos,
         telefone_normalizado, data_compra, mes, valor_pedido, numero_itens, itens_comprados, item_nomes, created_at, estado)
  select k, md5('ens:' || k)::uuid, k::text, 'Cliente Ensaio ' || (k % ${4667 * X}), '849' || lpad((k % ${4667 * X})::text, 8, '0'),
         '849' || lpad((k % ${4667 * X})::text, 8, '0'), '849' || lpad((k % ${4667 * X})::text, 8, '0'), '849' || lpad((k % ${4667 * X})::text, 8, '0'),
         d, to_char(d at time zone 'America/Sao_Paulo', 'YYYY-MM'), 100 + (k % 3000), 1 + k % 3, '[]'::jsonb,
         array['Produto Ensaio ' || (k % 900)], d,
         case when k % 29 = 0 then 'cancelado' when k % 500 = 0 then 'devolvido' else 'venda' end
    from (select k, (date '2023-09-01' + (k % 1215))::timestamp at time zone 'America/Sao_Paulo' as d from generate_series(1, ${N}) k) s;
  alter table public.plt_comercial_vendas enable trigger user;
`)
// as contas a partir da venda pronta (os mesmos passos da reconstrução, menos o acerto
// da venda pronta contra os pedidos — aqui não há pedidos, a venda pronta é a base)
console.log('refazendo as contas…')
const t0 = performance.now()
await bd.exec(`
  with s as (
    select v.pedido_id,
           case when v.estado = 'venda' then row_number() over w end      as ordem,
           case when v.estado = 'venda' then lag(v.data_compra) over w end as anterior
      from public.plt_comercial_vendas v
    window w as (partition by v.cid, (v.estado = 'venda') order by v.data_compra, v.pedido_id))
  update public.plt_comercial_vendas v set ordem_cliente = s.ordem, data_anterior = s.anterior from s where v.pedido_id = s.pedido_id;
  insert into public.plt_comercial_clientes (cid, nome_max, telefone_max, pedidos_vida, faturamento_vida, itens_vida, primeira_compra, ultima_compra, gap_dias)
  select v.cid, max(v.nome_cliente::text), max(v.telefone_cliente::text), count(*), sum(v.valor_pedido), coalesce(sum(v.numero_itens), 0),
         min(v.data_compra), max(v.data_compra), max(extract(day from (v.data_compra - v.data_anterior))) filter (where v.ordem_cliente = 2)
    from public.plt_comercial_vendas v where v.cid is not null and v.estado = 'venda' group by v.cid
  on conflict (cid) do nothing;
  insert into public.plt_comercial_mes (mes, receita, pedidos)
  select v.mes, sum(v.valor_pedido), count(*) from public.plt_comercial_vendas v where v.estado = 'venda' and v.mes is not null group by v.mes
  on conflict (mes) do nothing;
`)
console.log(`  contas: ${Math.round(performance.now() - t0)} ms`)
await bd.exec('analyze')
await bd.exec(`select set_config('request.jwt.claim.sub', '', false)`)

const mes = { dateFilter: 'specificMonth', specificMonth: '2026-11' }
const MEDIDAS = [
  ['números · mês (Painel)', `select public.plt_fn_comercial_numeros('${JSON.stringify(mes)}'::jsonb)`],
  ['números · 1 mês em instantes (Dashboard)', `select public.plt_fn_comercial_numeros('{"dateFilter":"custom","customDateStart":"2026-11-29T03:00:00Z","customDateEnd":"2026-12-29T02:59:59Z"}'::jsonb)`],
  ['números · todo o período', `select public.plt_fn_comercial_numeros('{"dateFilter":"all"}'::jsonb)`],
  ['números · mês · cancelados e devolvidos', `select public.plt_fn_comercial_numeros('${JSON.stringify({ ...mes, situacao: 'fora' })}'::jsonb)`],
  ['clientes · mês (padrão)', `select count(*) from public.fn_filter_customers('${JSON.stringify(mes)}'::jsonb, 20, 0)`],
  ['clientes · mês · cancelados e devolvidos', `select count(*) from public.fn_filter_customers('${JSON.stringify({ ...mes, situacao: 'fora' })}'::jsonb, 20, 0)`],
  ['clientes · todo o período · cancelados e devolvidos', `select count(*) from public.fn_filter_customers('{"dateFilter":"all","situacao":"fora"}'::jsonb, 20, 0)`],
  ['clientes · todo o período (pronto)', `select count(*) from public.fn_filter_customers('{"dateFilter":"all"}'::jsonb, 20, 0)`],
  ['gráfico · 6 meses', `select count(*) from public.fn_dashboard_revenue_chart('2026-07-01T03:00:00Z', '2026-12-31T02:59:59.999Z')`],
  ['histórico de um cliente', `select count(*) from public.plt_fn_comercial_vendas_cliente(array['84900000123'])`],
]
const p95 = (xs) => xs.sort((a, b) => a - b)[Math.ceil(xs.length * 0.95) - 1]
for (const [nome, sql] of MEDIDAS) {
  await bd.query(sql) // aquece
  const ts = []
  for (let i = 0; i < 10; i++) { const t = performance.now(); await bd.query(sql); ts.push(performance.now() - t) }
  console.log(`  ${nome}: p95 ${p95(ts).toFixed(1)} ms`)
}
const plano = (await bd.query(`explain select count(*) from public.plt_comercial_vendas v where v.estado <> 'venda'
   and v.data_compra >= '2026-11-01T03:00:00Z' and v.data_compra <= '2026-12-01T02:59:59Z'`)).rows.map((r) => r['QUERY PLAN']).join('\n')
console.log('  plano dos de fora no mês:\n' + plano.split('\n').map((l) => '    ' + l).join('\n'))
await bd.close()
