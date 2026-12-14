/**
 * SESSAO-76c · O PLANO DE VOLTA das permissões (74 + 75 + 76 + 76c).
 *
 *   node scripts/permissoes/plano-de-volta.mjs --lista
 *       monta o banco local ANTES (até a mensagem da véspera, o que está no ar) e DEPOIS
 *       (todas as atualizações) e grava em scripts/permissoes/plano-de-volta.json o que
 *       MUDA: as funções, as regras (políticas, inclusive as do armário) e os gatilhos.
 *   node scripts/permissoes/plano-de-volta.mjs --consulta > consulta.sql
 *       escreve UMA consulta só de leitura (select). Rodada no banco real LOGO ANTES de
 *       ligar, ela devolve o texto do arquivo de volta: as definições de HOJE de tudo o que
 *       vai mudar (e o "apagar" do que vai nascer). O publicador guarda esse texto como
 *       arquivo na mesa. NÃO se aplica — é o plano B, só com o OK do dono.
 *   node scripts/permissoes/plano-de-volta.mjs --testar
 *       a prova no banco local: monta o ANTES, roda a consulta, aplica as atualizações,
 *       aplica o arquivo de volta e confere que funções, regras e gatilhos voltaram
 *       IGUAIS ao antes. Depois aplica as atualizações de novo (o "aplica e devolve").
 *
 * O que o plano NÃO desfaz: os DADOS (a conversão das pessoas, os cargos) e as colunas e
 * tabelas novas — elas ficam, sem uso, e as funções antigas não as leem. Nada se apaga.
 */
import { readFile, readdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

// ⛔ SESSAO-81 (14/12/2026): ESTE PLANO DEIXOU DE VALER. A limpeza apagou do banco as colunas
// antigas da pessoa (papel, modulos, super_admin, pode_auxiliar); o arquivo de volta devolveria
// funções que leem colunas que não existem mais. Fica só como história. Para devolver as colunas,
// o backup e o roteiro de restaurar estão na máquina do dono (fora do repositório) — ver o
// handoff da SESSAO-81. Rodar este roteiro de novo exige escrever --mesmo-depois-da-limpeza.
if (!process.argv.includes('--mesmo-depois-da-limpeza')) {
  console.error('Este plano de volta deixou de valer com a limpeza das colunas antigas (SESSAO-81, 14/12/2026). Ver o handoff da SESSAO-81.')
  process.exit(1)
}

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const { montarBanco } = await import(pathToFileURL(path.join(RAIZ, 'supabase/testes/permissoes/montar-banco.mjs')).href)
const ANTES = '20261211100000_plt_permissoes_motor'
const ARQ_LISTA = path.join(RAIZ, 'scripts/permissoes/plano-de-volta.json')
const q = (t) => `'${String(t).replace(/'/g, "''")}'`

const SQL_FUNCOES = `
  select p.oid::regprocedure::text as assinatura, md5(pg_get_functiondef(p.oid)) as def, pg_get_function_result(p.oid) as resultado,
         (select string_agg(x::text, ',' order by x::text) from unnest(coalesce(p.proacl, acldefault('f', p.proowner))) x) as acl
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname in ('public', 'plt_privado') and p.prokind = 'f'
     and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e')`
const SQL_POLITICAS = `
  select schemaname || '.' || tablename as tabela, policyname as nome,
         md5(coalesce(permissive, '') || cmd || roles::text || coalesce(qual, '') || coalesce(with_check, '')) as def
    from pg_policies where schemaname in ('public', 'storage')`
const SQL_GATILHOS = `
  select n.nspname || '.' || c.relname as tabela, t.tgname as nome, md5(pg_get_triggerdef(t.oid)) as def
    from pg_trigger t join pg_class c on c.oid = t.tgrelid join pg_namespace n on n.oid = c.relnamespace
   where not t.tgisinternal and n.nspname in ('public', 'storage')`

async function retrato(bd) {
  const f = new Map((await bd.query(SQL_FUNCOES)).rows.map((r) => [r.assinatura, r]))
  const p = new Map((await bd.query(SQL_POLITICAS)).rows.map((r) => [`${r.tabela}|${r.nome}`, r]))
  const g = new Map((await bd.query(SQL_GATILHOS)).rows.map((r) => [`${r.tabela}|${r.nome}`, r]))
  return { f, p, g }
}

const diferentes = (a, b, campo = 'def') => [...new Set([...a.keys(), ...b.keys()])].filter((k) => a.get(k)?.[campo] !== b.get(k)?.[campo] || (campo === 'def' && a.get(k)?.acl !== b.get(k)?.acl)).sort()

async function lista() {
  const antes = await montarBanco({ ate: ANTES })
  const ra = await retrato(antes)
  await antes.close()
  const depois = await montarBanco()
  const rd = await retrato(depois)
  await depois.close()
  const funcoes = diferentes(ra.f, rd.f).map((k) => ({
    assinatura: k,
    nasce: !ra.f.has(k),
    some: !rd.f.has(k),
    // o tipo de volta mudou: "create or replace" não serve, a volta apaga e cria
    recriar: ra.f.has(k) && rd.f.has(k) && ra.f.get(k).resultado !== rd.f.get(k).resultado,
  }))
  const politicas = diferentes(ra.p, rd.p).map((k) => ({ chave: k, nasce: !ra.p.has(k) }))
  const gatilhos = diferentes(ra.g, rd.g).map((k) => ({ chave: k, nasce: !ra.g.has(k) }))
  const saida = { gerado: 'scripts/permissoes/plano-de-volta.mjs --lista', antes_de: ANTES, funcoes, politicas, gatilhos }
  await writeFile(ARQ_LISTA, `${JSON.stringify(saida, null, 1)}\n`)
  return saida
}

/** A consulta só de leitura que devolve o arquivo de volta (uma linha, uma coluna "plano"). */
function consulta({ funcoes, politicas, gatilhos }) {
  const pedaco = (ordem, sql) => `  select ${ordem} as ordem, (${sql}) as linha`
  const partes = []
  // 1 · tira o que vai nascer (gatilho e regra primeiro: eles usam as funções novas)
  for (const g of gatilhos) {
    const [tab, nome] = g.chave.split('|')
    partes.push(pedaco(1, `select 'drop trigger if exists ' || quote_ident(${q(nome)}) || ' on ' || ${q(tab)} || ';'`))
  }
  for (const p of politicas) {
    const [tab, nome] = p.chave.split('|')
    partes.push(pedaco(1, `select 'drop policy if exists ' || quote_ident(${q(nome)}) || ' on ' || ${q(tab)} || ';'`))
  }
  // 2 · as funções de HOJE, com quem pode executar (as que vão nascer: apagar, no fim)
  for (const f of funcoes) {
    const sig = q(f.assinatura)
    partes.push(pedaco(2, `select case when to_regprocedure(${sig}) is null then null else
        ${f.recriar ? `'drop function if exists ' || ${sig} || ' cascade;' || chr(10) || ` : ''}pg_get_functiondef(to_regprocedure(${sig})) || ';' || chr(10)
        || 'revoke all on function ' || ${sig} || ' from public, anon, authenticated, service_role;'
        || coalesce((select string_agg(case when a.grantee = 0 then 'grant execute on function ' || ${sig} || ' to public;'
                                       else 'grant execute on function ' || ${sig} || ' to ' || quote_ident(r.rolname) || ';' end, ' ')
                       from aclexplode((select coalesce(p.proacl, acldefault('f', p.proowner)) from pg_proc p where p.oid = to_regprocedure(${sig}))) a
                       left join pg_roles r on r.oid = a.grantee
                      where a.privilege_type = 'EXECUTE'), '') end`))
  }
  // 3 · as regras e os gatilhos de HOJE
  for (const p of politicas) {
    const [tab, nome] = p.chave.split('|')
    const [esq, t] = tab.split('.')
    partes.push(pedaco(3, `select 'create policy ' || quote_ident(policyname) || ' on ' || ${q(tab)} || ' as ' || permissive || ' for ' || cmd
        || ' to ' || array_to_string(array(select quote_ident(x) from unnest(roles) x), ', ')
        || coalesce(' using (' || qual || ')', '') || coalesce(' with check (' || with_check || ')', '') || ';'
       from pg_policies where schemaname = ${q(esq)} and tablename = ${q(t)} and policyname = ${q(nome)}`))
  }
  for (const g of gatilhos) {
    const [tab, nome] = g.chave.split('|')
    partes.push(pedaco(3, `select pg_get_triggerdef(t.oid) || ';' from pg_trigger t where t.tgrelid = to_regclass(${q(tab)}) and t.tgname = ${q(nome)} and not t.tgisinternal`))
  }
  // 4 · as funções que vão nascer (hoje não existem): apagar
  for (const f of funcoes) {
    const sig = q(f.assinatura)
    partes.push(pedaco(4, `select case when to_regprocedure(${sig}) is null then 'drop function if exists ' || ${sig} || ' cascade;' end`))
  }
  return `-- O PLANO DE VOLTA (SESSAO-76c) — CONSULTA SÓ DE LEITURA.
-- Rode no banco real LOGO ANTES de ligar as permissões. A resposta (uma linha, coluna "plano")
-- é o arquivo que devolve as funções, as regras e os gatilhos à versão de hoje. Guarde-o.
-- Gerada por scripts/permissoes/plano-de-volta.mjs --consulta (${funcoes.length} funções, ${politicas.length} regras, ${gatilhos.length} gatilhos).
with partes as (
${partes.join('\n  union all\n')}
)
select '-- PLANO DE VOLTA das permissões — gerado do banco real em ' || to_char(now() at time zone 'America/Fortaleza', 'DD/MM/YYYY HH24:MI') || chr(10)
       || '-- Aplicar SÓ com o OK do dono. Devolve funções, regras e gatilhos; não mexe em dados.' || chr(10)
       || 'begin;' || chr(10) || 'set local lock_timeout = ''10s'';' || chr(10)
       || string_agg(linha, chr(10) order by ordem) || chr(10) || 'commit;' || chr(10) as plano
  from partes where linha is not null;
`
}

async function testar() {
  const l = JSON.parse(await readFile(ARQ_LISTA, 'utf8'))
  const bd = await montarBanco({ ate: ANTES })
  const antes = await retrato(bd)
  const plano = (await bd.query(consulta(l))).rows[0].plano
  const pasta = path.join(RAIZ, 'supabase/migrations')
  const novas = (await readdir(pasta)).filter((a) => a.endsWith('.sql') && a >= ANTES).sort()
  for (const a of novas) await bd.exec(await readFile(path.join(pasta, a), 'utf8'))
  const ligado = await retrato(bd)
  await bd.exec(plano)
  const voltou = await retrato(bd)
  const resto = [
    ...diferentes(antes.f, voltou.f).map((k) => `função ${k}`),
    ...diferentes(antes.p, voltou.p).map((k) => `regra ${k}`),
    ...diferentes(antes.g, voltou.g).map((k) => `gatilho ${k}`),
  ]
  // de novo: as atualizações aplicam por cima da volta (o "aplica e devolve" é repetível)
  for (const a of novas) await bd.exec(await readFile(path.join(pasta, a), 'utf8'))
  const religado = await retrato(bd)
  const resto2 = [...diferentes(ligado.f, religado.f), ...diferentes(ligado.p, religado.p), ...diferentes(ligado.g, religado.g)]
  await bd.close()
  console.log(`plano: ${plano.length} caracteres; ${l.funcoes.length} funções, ${l.politicas.length} regras, ${l.gatilhos.length} gatilhos`)
  console.log(resto.length ? `✘ não voltou igual: ${resto.slice(0, 15).join(' | ')}` : '✔ aplicado e devolvido: funções, regras e gatilhos IGUAIS ao antes')
  console.log(resto2.length ? `✘ religar deu diferente: ${resto2.slice(0, 15).join(' | ')}` : '✔ religado depois da volta: igual ao ligado')
  process.exit(resto.length || resto2.length ? 1 : 0)
}

const arg = process.argv[2]
if (arg === '--lista') {
  const s = await lista()
  console.log(`gravado scripts/permissoes/plano-de-volta.json: ${s.funcoes.length} funções, ${s.politicas.length} regras, ${s.gatilhos.length} gatilhos`)
} else if (arg === '--consulta') {
  process.stdout.write(consulta(JSON.parse(await readFile(ARQ_LISTA, 'utf8'))))
} else if (arg === '--testar') {
  await testar()
} else {
  console.error('use --lista, --consulta ou --testar')
  process.exit(2)
}
