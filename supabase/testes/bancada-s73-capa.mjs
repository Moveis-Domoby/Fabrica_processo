/**
 * Bancada da SESSAO-73 (a capa dos cards): o esquema e TODAS as migrations no
 * PGlite e o volume ×100 de 08/12 (316 anexos → 31.600; ~60 cards com anexo nos
 * setores → 6.000, mais 14.000 sem). Mede o quadro com e sem as capas (a regra
 * trocada por uma vazia no MESMO banco — A-242), a janela, a regra da capa e a
 * leitura do armário: mediana e p95 de 41 chamadas + o plano.
 *
 * Uso: node supabase/testes/bancada-s73-capa.mjs
 */
import { PGlite } from '@electric-sql/pglite'
import { pg_trgm } from '@electric-sql/pglite/contrib/pg_trgm'
import { readFile, readdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { AMBIENTE, ESQUEMA_STORAGE } from './blocos/sessao-69-permissoes.mjs'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const MIGRATIONS = path.join(RAIZ, 'supabase/migrations')
const bd = new PGlite({ extensions: { pg_trgm } })
await bd.exec(AMBIENTE)
await bd.exec(ESQUEMA_STORAGE)
await bd.exec(await readFile(path.join(RAIZ, '_docs/Supabase-fabrica/supabase-fabrica-schema.sql'), 'utf8'))
for (const f of (await readdir(MIGRATIONS)).filter((x) => x.endsWith('.sql')).sort()) {
  await bd.exec(await readFile(path.join(MIGRATIONS, f), 'utf8'))
}
const EU = '00000000-0000-0000-0000-00000000b073'
await bd.exec(`
  insert into public.plt_usuarios (nome, email, cpf, usuario, papel, auth_user_id) values
    ('Bancada', 'bancada73@teste.com', '973.000.009-09', 'bancada73', 'operador', '${EU}');
  insert into public.plt_etapas (setor_id, nome, ordem, eh_fila)
    select s.id, e.nome, e.ordem, e.ordem = 10 from public.plt_setores s
     cross join (values ('A FAZER', 10), ('FAZENDO', 20), ('PARADO', 30), ('CONCLUÍDO', 40)) e(nome, ordem) where s.papel_no_fluxo = 'producao';
  insert into public.plt_usuario_setores (usuario_id, setor_id)
    select u.id, s.id from public.plt_usuarios u, public.plt_setores s where u.usuario = 'bancada73' and s.codigo = 'limpeza_embalagem';
  alter table public.plt_cards disable trigger user;
  insert into public.plt_cards (tipo, titulo, setor_atual_id, etapa_atual_id, desde)
    select 'avulso', 'Volume ' || g, e.setor_id, e.id, now() - make_interval(mins => g)
      from generate_series(1, 20000) g
      join (select id, setor_id, row_number() over (order by id) - 1 as n, count(*) over () as t from public.plt_etapas) e on e.n = g % e.t;
  alter table public.plt_cards enable trigger user;
  insert into public.plt_anexos (card_id, tipo, caminho, nome_arquivo, mime, tamanho, enviado_em, miniatura, thumbhash, largura, altura, removido_em)
    select c.id, 'foto', c.id || '/' || k || '.jpg', k || '.jpg', case when k = 2 then 'application/pdf' else 'image/jpeg' end, 1000, now() - make_interval(mins => k),
           c.id || '/mini/' || k || '.jpg.webp', 'HBkSHYSIeHiPiHh8eJd4eTN0EEQG', 800, 600, case when k = 5 then now() end
      from public.plt_cards c cross join generate_series(1, 5) k where c.titulo like 'Volume %' and split_part(c.titulo, ' ', 2)::int % 10 < 6 and c.id % 2 = 0;
  update public.plt_cards c set anexos_qtd = 4 where exists (select 1 from public.plt_anexos a where a.card_id = c.id);
  insert into storage.objects (bucket_id, name) select 'plt-anexos', miniatura from public.plt_anexos;
  create unique index on storage.objects (bucket_id, name);
  analyze;
  select set_config('request.jwt.claim.sub', '${EU}', false);
`)
const um = async (sql) => (await bd.query(sql)).rows[0]
console.log('volume', await um(`select (select count(*)::int from public.plt_cards) as cards, (select count(*)::int from public.plt_anexos) as anexos`))
const S = (await um(`select id from public.plt_setores where codigo = 'limpeza_embalagem'`)).id
const alvo = (await um(`select a.card_id as id from public.plt_anexos a join public.plt_cards c on c.id = a.card_id where c.setor_atual_id = ${S} limit 1`)).id
const ids = (await um(`select array_agg(id)::text as a from (select id from public.plt_cards where setor_atual_id = ${S} order by id limit 100) x`)).a
const lote = (await um(`select string_agg(quote_literal(a.miniatura), ',') as l from (select miniatura from public.plt_anexos a join public.plt_cards c on c.id = a.card_id where c.setor_atual_id = ${S} and a.removido_em is null limit 40) a`)).l

async function medir(nome, sql, papel) {
  const t = []
  for (let i = 0; i < 44; i += 1) {
    const ini = performance.now()
    if (papel) await bd.exec(`begin; set local role authenticated; ${sql}; commit`)
    else await bd.query(sql)
    if (i > 2) t.push(performance.now() - ini)
  }
  t.sort((a, b) => a - b)
  console.log(`${nome}: mediana ${t[20].toFixed(1)} ms · p95 ${t[38].toFixed(1)} ms`)
}
await medir('quadro do setor COM as capas', `select public.plt_fn_quadro_setor(${S}, 10)`)
await medir('quadro do setor, 50 por coluna, COM', `select public.plt_fn_quadro_setor(${S}, 50)`)
await medir('a regra da capa, 100 cards', `select * from plt_privado.fn_capas_dos_cards('${ids}')`)
await medir('janela do card', `select public.plt_fn_card_janela(${alvo})`)
await medir('lista dos anexos', `select * from public.plt_fn_anexos(${alvo})`)
await medir('armário: 40 miniaturas como quem está logado', `select name from storage.objects where bucket_id = 'plt-anexos' and name in (${lote})`, true)
const plano = async (t, sql) => console.log(`\n-- ${t}\n` + (await bd.query(`explain (analyze, buffers) ${sql}`)).rows.map((r) => r['QUERY PLAN']).join('\n'))
// o corpo da regra, aberto (a função não é embutida: o plano dela só se vê assim)
const corpo = (await um(`select prosrc from pg_proc where proname = 'fn_capas_dos_cards'`)).prosrc.replace('p_ids', `'${ids}'::bigint[]`)
await plano('a regra da capa (corpo), 100 cards', corpo)
await plano('a miniatura na regra de leitura', `select 1 from public.plt_anexos a where a.miniatura = '${alvo}/mini/1.jpg.webp'`)
await bd.exec(`create or replace function plt_privado.fn_capas_dos_cards(p_ids bigint[]) returns table (card_id bigint, capa jsonb) language sql stable security definer set search_path = public, pg_temp as $$ select null::bigint, null::jsonb where false $$`)
console.log('')
await medir('quadro do setor SEM as capas (mesmo banco)', `select public.plt_fn_quadro_setor(${S}, 10)`)
await medir('quadro do setor, 50 por coluna, SEM', `select public.plt_fn_quadro_setor(${S}, 50)`)
await bd.close()
