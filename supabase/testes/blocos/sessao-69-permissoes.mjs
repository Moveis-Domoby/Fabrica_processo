/**
 * SESSAO-69 · O incidente de 03/12 (o link assinado voltando 400 em TODO
 * armário privado) — e o teste que teria pegado isso.
 *
 * Por que o portão da SESSAO-68 não viu: o banco de teste principal NÃO tem
 * o esquema `storage` (as regras do armário nem nascem), e tudo roda como o
 * dono do banco, que não passa pela checagem de permissão das funções. Este
 * bloco fecha os dois buracos:
 *
 *   (a) VARREDURA GERAL, depois de todas as migrations: nenhuma função citada
 *       numa regra (qual/with_check) de `authenticated` ou `public` pode ficar
 *       sem `execute` para `authenticated` — o Postgres confere a permissão de
 *       TODA função das regras de SELECT de uma tabela antes de olhar
 *       qualquer linha, então UMA função sem permissão derruba a leitura
 *       inteira da tabela. Roda no banco principal E num banco irmão que
 *       nasce COM o esquema `storage` (como a Supabase), onde as regras do
 *       armário existem de verdade.
 *   (b) PAPEL SIMULADO em storage.objects: como `authenticated`, com uma
 *       pessoa participante, um `select` por armário privado responde SEM
 *       ERRO e só com o que ela pode ler.
 *
 * E prova que pega: tira a permissão de propósito (ponto de volta) — a
 * varredura acha a função e a leitura dá "permission denied"; volta.
 *
 * Itens fixos do portão a partir desta sessão (o portão da SESSAO-69, 10 e 11).
 */
import { PGlite } from '@electric-sql/pglite'
import { pg_trgm } from '@electric-sql/pglite/contrib/pg_trgm'
import { readFile, readdir } from 'node:fs/promises'
import path from 'node:path'

/** A consulta do pedido (§0), igual à que o publicador roda depois do banco. */
export const VARREDURA = `
  select n.nspname, p.proname, pol.schemaname as esquema_tabela, pol.tablename, pol.policyname
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    join pg_policies pol on (coalesce(pol.qual,'')||' '||coalesce(pol.with_check,'')) ~ ('\\m'||p.proname||'\\M')
   where n.nspname in ('plt_privado','public')
     and not has_function_privilege('authenticated', p.oid, 'execute')
     and ('authenticated' = any(pol.roles) or 'public' = any(pol.roles))
   order by 1, 2, 4, 5`

const ARMARIOS_PRIVADOS = ['plt-chat', 'plt-anexos', 'plt-sugestoes', 'plt-figurinhas']

/** O mínimo do esquema `storage` da Supabase (como o harness já faz com o `realtime`). */
export const ESQUEMA_STORAGE = `
  create schema if not exists storage;
  create table if not exists storage.buckets (
    id text primary key, name text not null, owner uuid, public boolean default false,
    file_size_limit bigint, allowed_mime_types text[],
    created_at timestamptz default now(), updated_at timestamptz default now());
  create table if not exists storage.objects (
    id uuid primary key default gen_random_uuid(), bucket_id text references storage.buckets (id),
    name text, owner uuid, owner_id text, metadata jsonb, user_metadata jsonb, version text,
    created_at timestamptz default now(), updated_at timestamptz default now(),
    last_accessed_at timestamptz default now());
  alter table storage.objects enable row level security;
  create or replace function storage.foldername(name text) returns text[]
    language plpgsql immutable as $f$
  declare _parts text[];
  begin
    select string_to_array(name, '/') into _parts;
    return _parts[1:array_length(_parts, 1) - 1];
  end $f$;
  create or replace function storage.filename(name text) returns text
    language plpgsql immutable as $f$
  declare _parts text[];
  begin
    select string_to_array(name, '/') into _parts;
    return _parts[array_length(_parts, 1)];
  end $f$;
  create or replace function storage.extension(name text) returns text
    language plpgsql immutable as $f$
  declare _parts text[]; _filename text;
  begin
    select string_to_array(name, '/') into _parts;
    select _parts[array_length(_parts, 1)] into _filename;
    return reverse(split_part(reverse(_filename), '.', 1));
  end $f$;
  grant usage on schema storage to anon, authenticated, service_role;
  grant select, insert, update, delete on storage.objects to authenticated, service_role;
  grant select on storage.buckets to authenticated, service_role;
`

/** O ambiente da Supabase do harness principal (papéis, auth.uid, realtime). */
export const AMBIENTE = `
  do $$
  begin
    if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
    if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
    if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role nologin bypassrls; end if;
  end;
  $$;
  create schema if not exists auth;
  create schema if not exists extensions;
  create or replace function auth.uid() returns uuid
    language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  create schema if not exists realtime;
  create table if not exists realtime.messages (
    id uuid primary key default gen_random_uuid(), topic text not null,
    extension text not null default 'broadcast', payload jsonb, event text,
    private boolean default true, inserted_at timestamp not null default now());
  alter table realtime.messages enable row level security;
  create or replace function realtime.topic() returns text
    language sql stable as $$ select nullif(current_setting('realtime.topic', true), '')::text $$;
  create or replace function realtime.send(payload jsonb, event text, topic text, private boolean default true)
    returns void language plpgsql as $$
  begin
    insert into realtime.messages (payload, event, topic, private) values (payload, event, topic, private);
  end $$;
  grant usage on schema realtime to authenticated;
  grant select on realtime.messages to authenticated;
`

export default async function blocoPermissoes({ bd, conferir, titulo, MIGRATIONS, RAIZ }) {
  const MINHA = await readFile(path.join(MIGRATIONS, '20261203100000_plt_chat_permissao_leitura_figurinhas.sql'), 'utf8')

  // ------------------------------------------------------------------------
  titulo('SESSAO-69 · (a) varredura: nenhuma função de regra sem permissão para quem está logado (banco principal)')
  await bd.exec(MINHA)
  await bd.exec(MINHA)
  conferir(true, 'a atualização da permissão roda duas vezes seguidas sem erro (idempotente)')
  const semPermissao = (await bd.query(VARREDURA)).rows
  conferir(semPermissao.length === 0, 'a varredura volta ZERO linhas no banco principal', JSON.stringify(semPermissao))

  // ------------------------------------------------------------------------
  titulo('SESSAO-69 · banco irmão COM o armário (storage) desde o começo, como a Supabase')
  const irmao = new PGlite({ extensions: { pg_trgm } })
  const t0 = Date.now()
  try {
    await irmao.exec(AMBIENTE)
    await irmao.exec(ESQUEMA_STORAGE)
    await irmao.exec(await readFile(path.join(RAIZ, '_docs/Supabase-fabrica/supabase-fabrica-schema.sql'), 'utf8'))
    const arquivos = (await readdir(MIGRATIONS)).filter((f) => f.endsWith('.sql')).sort()
    let falhou = null
    for (const arquivo of arquivos) {
      try {
        await irmao.exec(await readFile(path.join(MIGRATIONS, arquivo), 'utf8'))
      } catch (erro) {
        falhou = `${arquivo}: ${erro.message}`
        break
      }
    }
    conferir(falhou === null, `todas as ${arquivos.length} migrations rodam com o armário presente (${Math.round((Date.now() - t0) / 1000)} s)`, falhou ?? '')
    if (falhou) return

    const linhas = async (sql) => (await irmao.query(sql)).rows
    const um = async (sql) => (await linhas(sql))[0]

    const regras = await linhas(`select policyname from pg_policies where schemaname = 'storage' and tablename = 'objects' and cmd = 'SELECT' order by 1`)
    conferir(
      ['plt_anexos_ler', 'plt_chat_arquivo_ler', 'plt_figurinhas_ler', 'plt_sugestoes_ler'].every((r) => regras.some((x) => x.policyname === r)),
      'as regras de leitura dos 4 armários privados nasceram (chat, anexos dos cards, sugestões, figurinhas)',
      regras.map((r) => r.policyname).join(', '),
    )
    const privados = await linhas(`select id, public from storage.buckets where id in (${ARMARIOS_PRIVADOS.map((a) => `'${a}'`).join(',')}) order by 1`)
    conferir(privados.length === 4 && privados.every((b) => b.public === false), 'os 4 armários existem e são privados', JSON.stringify(privados))

    titulo('SESSAO-69 · (a) varredura com o armário: zero linhas')
    const semPermissao2 = await linhas(VARREDURA)
    conferir(semPermissao2.length === 0, 'a varredura volta ZERO linhas (o armário incluído)', JSON.stringify(semPermissao2))
    const semUso = await linhas(`
      select distinct n.nspname
        from pg_proc p join pg_namespace n on n.oid = p.pronamespace
        join pg_policies pol on (coalesce(pol.qual,'')||' '||coalesce(pol.with_check,'')) ~ ('\\m'||p.proname||'\\M')
       where n.nspname in ('plt_privado','public','storage')
         and ('authenticated' = any(pol.roles) or 'public' = any(pol.roles))
         and not has_schema_privilege('authenticated', n.oid, 'usage')`)
    conferir(semUso.length === 0, 'quem está logado também enxerga o esquema de cada função das regras', JSON.stringify(semUso))

    // --- as pessoas e o que cada uma pode ler
    const AUTH = {
      ana: '00000000-0000-0000-0000-0000006907a1',
      bia: '00000000-0000-0000-0000-0000006907a2',
      cid: '00000000-0000-0000-0000-0000006907a3',
    }
    // SESSAO-81: este banco irmão não tem a ponte da bateria antiga — a pessoa nasce pelo cargo
    await irmao.exec(`
      insert into public.plt_usuarios (nome, email, cpf, usuario, cargo_id, auth_user_id) values
        ('Permissões Ana', 'perm.ana@teste.com', '969.413.579-11', 'perm.ana', (select c.id from public.plt_cargos c where c.tipo = 'cargo' and c.chave = 'operador_producao'), '${AUTH.ana}'),
        ('Permissões Bia', 'perm.bia@teste.com', '969.852.741-22', 'perm.bia', (select c.id from public.plt_cargos c where c.tipo = 'cargo' and c.chave = 'operador_producao'), '${AUTH.bia}'),
        ('Permissões Cid', 'perm.cid@teste.com', '969.246.813-33', 'perm.cid', (select c.id from public.plt_cargos c where c.tipo = 'cargo' and c.chave = 'operador_producao'), '${AUTH.cid}');
      update public.plt_chat_config set criar_grupos = 'todos' where id = 1;
    `)
    const P = {}
    for (const k of Object.keys(AUTH)) P[k] = (await um(`select id from public.plt_usuarios where usuario = 'perm.${k}'`)).id
    const como = async (quem) => irmao.exec(`select set_config('request.jwt.claim.sub', '${quem ? AUTH[quem] : ''}', false)`)
    await como('ana')
    const GRUPO = (await um(`select public.plt_fn_chat_criar_grupo('Permissões — grupo', array['${P.bia}']::uuid[])::int as id`)).id
    await como('cid')
    const OUTRO = (await um(`select public.plt_fn_chat_criar_grupo('Permissões — de fora', array['${P.cid}']::uuid[])::int as id`)).id
    await como(null)
    const uuid = async () => (await um(`select gen_random_uuid()::text as u`)).u
    const daAna = `${GRUPO}/${P.ana}/${await uuid()}.webp`
    const doGrupoOutro = `${OUTRO}/${P.cid}/${await uuid()}.webp`
    const fotoDoGrupo = `${GRUPO}/grupo/${await uuid()}.webp`
    await irmao.exec(`
      insert into storage.objects (bucket_id, name) values
        ('plt-chat', '${daAna}'),
        ('plt-chat', '${doGrupoOutro}'),
        ('plt-chat', '${fotoDoGrupo}'),
        ('plt-anexos', '999999/anexo-de-um-card-que-nao-existe.pdf'),
        ('plt-sugestoes', '${P.cid}/print.png'),
        ('plt-figurinhas', 'figurinhas/${'a'.repeat(64)}.webp');
    `)

    // (b) como quem está logado — o papel de verdade, com ponto de volta (E-161)
    const lerComo = async (quem, balde) => {
      await irmao.exec('savepoint s69')
      try {
        await como(quem)
        await irmao.exec('set local role authenticated')
        const r = await linhas(`select name from storage.objects where bucket_id = '${balde}' order by name`)
        await irmao.exec('rollback to savepoint s69')
        return { nomes: r.map((x) => x.name), erro: null }
      } catch (erro) {
        await irmao.exec('rollback to savepoint s69')
        return { nomes: [], erro: erro.message }
      }
    }

    titulo('SESSAO-69 · (b) leitura de storage.objects como quem está logado, armário por armário')
    await irmao.exec('begin')
    try {
      const ver = {}
      for (const balde of ARMARIOS_PRIVADOS) ver[balde] = await lerComo('bia', balde)
      for (const balde of ARMARIOS_PRIVADOS) {
        conferir(ver[balde].erro === null, `"${balde}": a Bia (logada, participante) lê sem erro`, ver[balde].erro ?? '')
      }
      conferir(
        ver['plt-chat'].nomes.includes(fotoDoGrupo) && !ver['plt-chat'].nomes.includes(daAna) && !ver['plt-chat'].nomes.includes(doGrupoOutro),
        'no chat a Bia vê a foto do grupo dela — e NÃO o arquivo que a Ana ainda não mandou, nem o da conversa em que não está',
        JSON.stringify(ver['plt-chat'].nomes),
      )
      const daAutora = await lerComo('ana', 'plt-chat')
      conferir(
        daAutora.erro === null && daAutora.nomes.includes(daAna) && daAutora.nomes.includes(fotoDoGrupo) && !daAutora.nomes.includes(doGrupoOutro),
        'a Ana (autora) vê o arquivo dela e a foto do grupo — e não o da outra conversa',
        JSON.stringify(daAutora),
      )
      conferir(ver['plt-anexos'].nomes.length === 0, 'o anexo de um card que ela não vê fica de fora', JSON.stringify(ver['plt-anexos'].nomes))
      conferir(ver['plt-figurinhas'].nomes.length === 0, 'a figurinha que ninguém mandou para ela fica de fora', JSON.stringify(ver['plt-figurinhas'].nomes))
      conferir(ver['plt-sugestoes'].nomes.length === 1, 'as sugestões seguem a regra delas (todo logado lê os prints)', JSON.stringify(ver['plt-sugestoes'].nomes))
      const deFora = await lerComo('cid', 'plt-chat')
      conferir(deFora.erro === null && !deFora.nomes.includes(daAna) && deFora.nomes.includes(doGrupoOutro),
        'o Cid (fora do grupo) não vê o arquivo do grupo da Ana', JSON.stringify(deFora))
      const anonimo = await (async () => {
        await irmao.exec('savepoint s69a')
        try {
          await como(null)
          await irmao.exec('set local role authenticated')
          const r = await linhas(`select count(*)::int as n from storage.objects`)
          await irmao.exec('rollback to savepoint s69a')
          return r[0].n
        } catch (e) {
          await irmao.exec('rollback to savepoint s69a')
          return e.message
        }
      })()
      conferir(anonimo === 0, 'sem pessoa (sessão vencida) não lê nada — e também não dá erro', String(anonimo))

      titulo('SESSAO-69 · o teste PEGA o incidente: sem a permissão, a varredura acha e a leitura quebra')
      await irmao.exec('savepoint s69_incidente')
      await irmao.exec(`revoke all on function plt_privado.fn_chat_figurinha_pode_ler(text) from public, anon, authenticated`)
      const achou = await linhas(VARREDURA)
      conferir(
        achou.length === 1 && achou[0].proname === 'fn_chat_figurinha_pode_ler' && achou[0].policyname === 'plt_figurinhas_ler',
        'sem o grant, a varredura acha exatamente a função da figurinha na regra de leitura do armário',
        JSON.stringify(achou),
      )
      const quebrou = await lerComo('bia', 'plt-chat')
      conferir(
        /permission denied for function fn_chat_figurinha_pode_ler/.test(quebrou.erro ?? ''),
        'e a leitura do ARMÁRIO DO CHAT (outro armário!) quebra com "permission denied" — o incidente reproduzido',
        quebrou.erro ?? 'não quebrou',
      )
      const quebrouAnexos = await lerComo('bia', 'plt-anexos')
      conferir(/permission denied/.test(quebrouAnexos.erro ?? ''), 'os anexos dos cards também quebravam (o mesmo erro)', quebrouAnexos.erro ?? 'não quebrou')
      await irmao.exec('rollback to savepoint s69_incidente')
      await irmao.exec(MINHA)
      const depois = await lerComo('bia', 'plt-chat')
      conferir(depois.erro === null && (await linhas(VARREDURA)).length === 0, 'com a atualização desta sessão, volta a ler e a varredura fica em zero')
    } finally {
      await irmao.exec('rollback')
    }

    // SESSAO-73: a miniatura dos anexos no armário de verdade (o mesmo banco irmão)
    await (await import('./sessao-73-capa.mjs')).blocoArmarioDaCapa({ bd: irmao, conferir, titulo })
  } finally {
    await irmao.close()
  }
}
