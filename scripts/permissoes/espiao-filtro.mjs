/**
 * SESSAO-75 (rodada 2) · O FILTRO DO MODO ESPIÃO NAS PORTAS QUE JÁ EXISTIAM
 *
 *   node scripts/permissoes/espiao-filtro.mjs            reescreve a atualização gerada
 *   node scripts/permissoes/espiao-filtro.mjs --conferir só confere (sai com erro se divergir)
 *
 * Para cada porta de LEITURA (as estáveis, mais a abertura) que lê uma tabela
 * marcada sem o filtro, troca cada leitura `from/join public.<tabela marcada> x`
 * por `from/join (select * from public.<tabela> where <filtro>) x`. O banco
 * "achata" a subconsulta: o plano e os índices são os mesmos, com o filtro a mais.
 *
 *  · porta comum: vê o real e o teste de quem pergunta
 *      (espiao is null or espiao = plt_privado.fn_espiao_atual())
 *  · painel e contagem (dashboards, tempos, metas, resumos): só o real, nem dentro
 *    do teste — "os dashboards nunca contam o marcado" — (espiao is null)
 *
 * Grava supabase/migrations/20261211320000_plt_espiao_portas.sql, com a trava de
 * impressão digital (como a das portas da SESSAO-74): se a função no banco não for
 * a versão de onde partiu (nem a nova), para e pede para gerar de novo.
 */
import { createHash } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const { montarBanco } = await import(pathToFileURL(path.join(RAIZ, 'supabase/testes/permissoes/montar-banco.mjs')).href)
const ARQ = 'supabase/migrations/20261211320000_plt_espiao_portas.sql'
const ANTES_DE = '20261211320000'
const md5 = (t) => createHash('md5').update(t.replace(/\r/g, '')).digest('hex')
const q = (t) => `'${String(t).replace(/'/g, "''")}'`

/** As portas de painel e contagem: só o real, sempre. */
export const SO_O_REAL = /^(plt_fn_dash_|plt_fn_tempos|plt_fn_tempo_|plt_fn_metas|plt_fn_meu_desempenho|plt_fn_modo_tv|plt_fn_resumo|plt_fn_painel|plt_fn_visao|plt_fn_motivos|fn_tempo|fn_tempos|fn_dash|fn_metas|fn_motivos|fn_resumo)/
/** As portas de escrita (voláteis) que também são leitura de tela. */
const LEITURA_VOLATIL = new Set(['plt_fn_abertura'])
/** Nunca: as do próprio espião, o motor e os gatilhos (a máquina enxerga tudo). */
const FORA = /^(fn_espiao_|plt_fn_espiao_|plt_espiao_|fn_pode|fn_usuario|fn_eh_|fn_catalogo|fn_permissoes|fn_aviso_publico_de|fn_alcanca)/

/**
 * As trocas a mais, por porta (texto exato que TEM que casar com a versão viva):
 * o card leva a marca do teste para a tela (o botão "Copiar para o teste" se
 * esconde pela marca, não pelo título).
 */
const TROCAS_A_MAIS = {
  fn_quadro_cards: [["'id', c.id, 'tipo', c.tipo,", "'id', c.id, 'espiao', c.espiao is not null, 'tipo', c.tipo,"]],
}

const NAO_E_ALIAS = new Set(['on', 'where', 'join', 'left', 'right', 'inner', 'outer', 'cross', 'full', 'natural', 'group', 'order', 'limit', 'offset',
  'for', 'union', 'except', 'intersect', 'using', 'lateral', 'window', 'having', 'returning', 'set', 'values', 'into', 'then', 'else', 'end', 'and', 'or', 'loop', 'when'])

export function filtrar(corpo, tabelas, soReal) {
  let trocas = 0
  const alvo = new RegExp(`\\b(from|join)(\\s+)public\\.(${tabelas.join('|')})\\b(\\s+(?:as\\s+)?([a-z_][a-z0-9_]*))?`, 'gi')
  const novo = corpo.replace(alvo, (tudo, palavra, espaco, tabela, resto, alias, pos, texto) => {
    // "delete from public.x" grava, não lê
    if (palavra.toLowerCase() === 'from' && /\bdelete\s+$/i.test(texto.slice(Math.max(0, pos - 12), pos))) return tudo
    const temAlias = alias && !NAO_E_ALIAS.has(alias.toLowerCase())
    const nome = temAlias ? alias : tabela
    const filtro = soReal ? `${tabela}.espiao is null` : `(${tabela}.espiao is null or ${tabela}.espiao = plt_privado.fn_espiao_atual())`
    trocas += 1
    return `${palavra}${espaco}(select * from public.${tabela} where ${filtro}) ${nome}${temAlias ? '' : resto ?? ''}`
  })
  return { novo, trocas }
}

async function gerar() {
  const bd = await montarBanco({ ate: ANTES_DE })
  const tabelas = (await bd.query(`select tabela from plt_privado.fn_espiao_tabelas()`)).rows.map((r) => r.tabela)
  const { rows } = await bd.query(`
    select n.nspname as esquema, p.proname as nome, p.oid::regprocedure::text as assinatura, p.prosrc as corpo,
           pg_get_functiondef(p.oid) as def, p.provolatile as vol
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname in ('public', 'plt_privado') and p.prokind = 'f' and p.prorettype <> 'trigger'::regtype
       and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e')
     order by 1, 2, 3`)
  await bd.close()
  const saida = []
  const impressoes = []
  for (const f of rows) {
    if (FORA.test(f.nome)) continue
    if (f.vol === 'v' && !LEITURA_VOLATIL.has(f.nome)) continue
    if (/fn_espiao_atual/.test(f.corpo)) continue
    const corpo = f.corpo.replace(/\r/g, '')
    let { novo, trocas } = filtrar(corpo, tabelas, SO_O_REAL.test(f.nome))
    for (const [de, para] of TROCAS_A_MAIS[f.nome] ?? []) {
      if (!novo.includes(de)) throw new Error(`${f.nome}: a troca a mais não casou com a versão viva → ${de}`)
      novo = novo.replace(de, () => para)
      trocas += 1
    }
    if (!trocas) continue
    const def = f.def.replace(/\r/g, '').replace(corpo, () => novo)
    saida.push(`${def.trim()};`)
    impressoes.push([f.assinatura, md5(corpo), md5(novo)])
  }
  return `-- ============================================================================
-- SESSAO-75 (rodada 2) · O FILTRO DO MODO ESPIÃO NAS PORTAS DE LEITURA
-- GERADO por scripts/permissoes/espiao-filtro.mjs. NÃO EDITE À MÃO.
-- Só o corpo muda: cada leitura de tabela marcada passa a ver o real e o teste de
-- quem pergunta (nos painéis e contagens, só o real). Assinatura, dono e quem
-- executa ficam como estão. ${saida.length} funções.
-- ============================================================================

do $trava$
declare
  v_f record;
  v_hoje text;
begin
  for v_f in select * from (values
${impressoes.map(([a, v, n]) => `    (${q(a)}, '${v}', '${n}')`).join(',\n')}
  ) as t (assinatura, antes, depois) loop
    select md5(replace(p.prosrc, chr(13), '')) into v_hoje from pg_proc p where p.oid = to_regprocedure(v_f.assinatura);
    if v_hoje is null or v_hoje not in (v_f.antes, v_f.depois) then
      raise exception 'A função % mudou depois que esta atualização foi gerada. Rode scripts/permissoes/espiao-filtro.mjs de novo.', v_f.assinatura;
    end if;
  end loop;
end $trava$;

${saida.join('\n\n')}
`
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const novo = await gerar()
  const atual = await readFile(path.join(RAIZ, ARQ), 'utf8').catch(() => '')
  if (atual.replace(/\r/g, '') === novo) console.log(`igual     ${ARQ}`)
  else if (process.argv.includes('--conferir')) {
    console.error(`DIVERGIU  ${ARQ} — rode node scripts/permissoes/espiao-filtro.mjs`)
    process.exit(1)
  } else {
    await writeFile(path.join(RAIZ, ARQ), novo)
    console.log(`gravado   ${ARQ} (${Math.round(novo.length / 1024)} KB)`)
  }
}
