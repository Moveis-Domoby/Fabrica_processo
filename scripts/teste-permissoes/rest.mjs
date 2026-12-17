/**
 * SESSAO-76 · O AMBIENTE DE TESTE DAS PERMISSÕES — a tradução das consultas do
 * supabase-js (o formato do PostgREST) para SQL, no banco local (PGlite).
 *
 * Cobre o que a plataforma usa: select com colunas, apelido e uma relação
 * (muitos-para-um ou um-para-muitos), os filtros eq/neq/gt/gte/lt/lte/like/ilike/
 * is/in/cs/cd/ov (com not.) e or=(…), order, limit/offset, contagem, um objeto
 * só (single/maybeSingle), insert/upsert, update, delete e rpc. O que não cobre
 * responde erro claro ("o ambiente de teste não entende …") — nunca inventa dado.
 */

const id = (x) => {
  if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(x)) throw erroRest(400, 'PGRST100', `o ambiente de teste não entende o nome "${x}"`)
  return `"${x}"`
}

export function erroRest(status, code, message, details = null) {
  const e = new Error(message)
  e.rest = { status, corpo: { code, message, details, hint: null } }
  return e
}

/** Divide no nível de cima (vírgulas fora de parênteses e aspas). */
function dividir(texto, sep = ',') {
  const partes = []
  let fundo = 0
  let aspas = false
  let atual = ''
  for (const ch of texto) {
    if (ch === '"') aspas = !aspas
    if (!aspas && ch === '(') fundo += 1
    if (!aspas && ch === ')') fundo -= 1
    if (!aspas && fundo === 0 && ch === sep) {
      partes.push(atual)
      atual = ''
    } else atual += ch
  }
  if (atual !== '') partes.push(atual)
  return partes.map((p) => p.trim()).filter(Boolean)
}

/** O catálogo do banco: as colunas (e o tipo) de cada tabela e as chaves estrangeiras. */
export async function lerCatalogo(bd) {
  const colunas = new Map()
  for (const r of (await bd.query(`select c.relname as t, a.attname as col, format_type(a.atttypid, a.atttypmod) as tipo
      from pg_attribute a join pg_class c on c.oid = a.attrelid join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relkind in ('r', 'v', 'm', 'p') and a.attnum > 0 and not a.attisdropped`)).rows) {
    if (!colunas.has(r.t)) colunas.set(r.t, new Map())
    colunas.get(r.t).set(r.col, r.tipo)
  }
  const fks = (await bd.query(`select c.conname as nome, tf.relname as de, af.attname as col_de, tt.relname as para, at.attname as col_para
      from pg_constraint c join pg_class tf on tf.oid = c.conrelid join pg_class tt on tt.oid = c.confrelid
      join pg_attribute af on af.attrelid = c.conrelid and af.attnum = c.conkey[1]
      join pg_attribute at on at.attrelid = c.confrelid and at.attnum = c.confkey[1]
     where c.contype = 'f' and array_length(c.conkey, 1) = 1
       and tf.relnamespace = 'public'::regnamespace and tt.relnamespace = 'public'::regnamespace`)).rows
  const funcoes = new Map()
  for (const r of (await bd.query(`select p.proname as nome, coalesce(p.proargnames, '{}') as nomes, p.proretset as conjunto,
        p.pronargdefaults as padroes, p.pronargs as n, format_type(p.prorettype, null) as retorno,
        array(select format_type(t, null) from unnest(p.proargtypes) with ordinality x (t, i) order by i) as tipos
      from pg_proc p where p.pronamespace = 'public'::regnamespace and p.prokind = 'f'`)).rows) {
    if (!funcoes.has(r.nome)) funcoes.set(r.nome, [])
    funcoes.get(r.nome).push(r)
  }
  return { colunas, fks, funcoes }
}

const tipoDe = (cat, tabela, col) => cat.colunas.get(tabela)?.get(col)

/** select=… → a lista de expressões SQL (com a relação, quando houver). */
function montarSelect(cat, tabela, apelido, texto, params) {
  const itens = dividir(texto || '*')
  const saida = []
  for (const item0 of itens) {
    let item = item0
    let rotulo = null
    const m = /^([a-zA-Z_][a-zA-Z0-9_]*):(.+)$/.exec(item)
    if (m && !item.startsWith('*')) {
      rotulo = m[1]
      item = m[2]
    }
    const rel = /^([a-zA-Z_][a-zA-Z0-9_]*)(?:!([a-zA-Z_][a-zA-Z0-9_]*))?\((.*)\)$/s.exec(item)
    if (rel) {
      const [, outra, dica, dentro] = rel
      const nome = rotulo ?? outra
      const paraCima = cat.fks.find((f) => f.de === tabela && f.para === outra && (!dica || dica === 'inner' || f.nome === dica || f.col_de === dica))
      const paraBaixo = cat.fks.find((f) => f.de === outra && f.para === tabela && (!dica || dica === 'inner' || f.nome === dica || f.col_de === dica))
      const sub = `r${params.length}_${outra}`.slice(0, 50)
      if (paraCima) {
        saida.push(`(select to_jsonb(x) from (select ${montarSelect(cat, outra, sub, dentro, params).join(', ')} from public.${id(outra)} ${sub} where ${sub}.${id(paraCima.col_para)} = ${apelido}.${id(paraCima.col_de)} limit 1) x) as ${id(nome)}`)
      } else if (paraBaixo) {
        saida.push(`coalesce((select jsonb_agg(to_jsonb(x)) from (select ${montarSelect(cat, outra, sub, dentro, params).join(', ')} from public.${id(outra)} ${sub} where ${sub}.${id(paraBaixo.col_de)} = ${apelido}.${id(paraBaixo.col_para)}) x), '[]'::jsonb) as ${id(nome)}`)
      } else throw erroRest(400, 'PGRST200', `o ambiente de teste não acha a ligação entre ${tabela} e ${outra}`)
      continue
    }
    if (item === '*') {
      saida.push(`${apelido}.*`)
      continue
    }
    const cast = /^([a-zA-Z_][a-zA-Z0-9_]*)::([a-z0-9_ \[\]]+)$/.exec(item)
    if (cast) {
      saida.push(`${apelido}.${id(cast[1])}::${cast[2]} as ${id(rotulo ?? cast[1])}`)
      continue
    }
    saida.push(`${apelido}.${id(item)} as ${id(rotulo ?? item)}`)
  }
  return saida
}

/** O valor do filtro (texto) no tipo da coluna. */
function valorTipado(params, valor, tipo) {
  params.push(valor)
  return `$${params.length}::${tipo ?? 'text'}`
}

function listaDoIn(texto) {
  const dentro = texto.replace(/^\(/, '').replace(/\)$/, '')
  return dividir(dentro).map((v) => (v.startsWith('"') && v.endsWith('"') ? v.slice(1, -1).replace(/\\"/g, '"') : v))
}

function condicao(cat, tabela, apelido, col, expr, params) {
  let negar = false
  let e = expr
  if (e.startsWith('not.')) {
    negar = true
    e = e.slice(4)
  }
  const ponto = e.indexOf('.')
  if (ponto < 0) throw erroRest(400, 'PGRST100', `o ambiente de teste não entende o filtro "${col}=${expr}"`)
  const op = e.slice(0, ponto)
  const val = e.slice(ponto + 1)
  const tipo = tipoDe(cat, tabela, col)
  const c = `${apelido}.${id(col)}`
  let sql
  switch (op) {
    case 'eq': sql = `${c} = ${valorTipado(params, val, tipo)}`; break
    case 'neq': sql = `${c} <> ${valorTipado(params, val, tipo)}`; break
    case 'gt': sql = `${c} > ${valorTipado(params, val, tipo)}`; break
    case 'gte': sql = `${c} >= ${valorTipado(params, val, tipo)}`; break
    case 'lt': sql = `${c} < ${valorTipado(params, val, tipo)}`; break
    case 'lte': sql = `${c} <= ${valorTipado(params, val, tipo)}`; break
    case 'like': sql = `${c}::text like ${valorTipado(params, val.replace(/\*/g, '%'), 'text')}`; break
    case 'ilike': sql = `${c}::text ilike ${valorTipado(params, val.replace(/\*/g, '%'), 'text')}`; break
    case 'is':
      sql = val === 'null' ? `${c} is null` : val === 'true' ? `${c} is true` : val === 'false' ? `${c} is false` : `${c} is not null`
      break
    case 'in': {
      const lista = listaDoIn(val)
      params.push(lista)
      sql = `${c} = any ($${params.length}::${tipo && !tipo.endsWith('[]') ? `${tipo}[]` : 'text[]'})`
      break
    }
    case 'cs':
    case 'cd':
    case 'ov': {
      const opSql = { cs: '@>', cd: '<@', ov: '&&' }[op]
      sql = `${c} ${opSql} ${valorTipado(params, val, tipo)}`
      break
    }
    default:
      throw erroRest(400, 'PGRST100', `o ambiente de teste não entende o operador "${op}"`)
  }
  return negar ? `not (${sql})` : sql
}

function condicaoOu(cat, tabela, apelido, texto, params, juntar = ' or ') {
  const itens = dividir(texto.replace(/^\(/, '').replace(/\)$/, ''))
  return `(${itens.map((it) => {
    const sub = /^(or|and)\((.*)\)$/s.exec(it)
    if (sub) return condicaoOu(cat, tabela, apelido, `(${sub[2]})`, params, sub[1] === 'or' ? ' or ' : ' and ')
    const p = it.indexOf('.')
    return condicao(cat, tabela, apelido, it.slice(0, p), it.slice(p + 1), params)
  }).join(juntar)})`
}

const RESERVADOS = new Set(['select', 'order', 'limit', 'offset', 'on_conflict', 'columns'])

function montarWhere(cat, tabela, apelido, busca, params) {
  const conds = []
  for (const [k, v] of busca.entries()) {
    if (RESERVADOS.has(k)) continue
    if (k === 'or') conds.push(condicaoOu(cat, tabela, apelido, v, params))
    else if (k === 'and') conds.push(condicaoOu(cat, tabela, apelido, v, params, ' and '))
    else conds.push(condicao(cat, tabela, apelido, k, v, params))
  }
  return conds.length ? `where ${conds.join(' and ')}` : ''
}

function montarOrder(apelido, texto) {
  if (!texto) return ''
  return `order by ${dividir(texto).map((p) => {
    const [col, ...mods] = p.split('.')
    return `${apelido}.${id(col)}${mods.includes('desc') ? ' desc' : ''}${mods.includes('nullsfirst') ? ' nulls first' : mods.includes('nullslast') ? ' nulls last' : ''}`
  }).join(', ')}`
}

const tabelaDe = (cat, tabela) => {
  if (!cat.colunas.has(tabela)) throw erroRest(404, '42P01', `relation "public.${tabela}" does not exist`)
  return tabela
}

/**
 * Uma chamada de /rest/v1. `tx` é a transação já como a pessoa (papel e login).
 * Devolve { status, corpo, cabecalhos }.
 */
export async function atenderRest(tx, cat, { metodo, caminho, busca, corpo, cabecalhos }) {
  const prefer = cabecalhos.prefer ?? ''
  const umSo = (cabecalhos.accept ?? '').includes('vnd.pgrst.object')
  const params = []
  const resposta = (linhas, total) => {
    const extra = {}
    if (total != null) extra['content-range'] = `${linhas.length ? `0-${linhas.length - 1}` : '*'}/${total}`
    if (umSo) {
      if (linhas.length !== 1) throw erroRest(406, 'PGRST116', 'JSON object requested, multiple (or no) rows returned', `The result contains ${linhas.length} rows`)
      return { status: 200, corpo: linhas[0], cabecalhos: extra }
    }
    return { status: 200, corpo: linhas, cabecalhos: extra }
  }

  // ------------------------------------------------------------------ rpc
  if (caminho.startsWith('rpc/')) {
    const nome = caminho.slice(4)
    const args = metodo === 'GET' ? Object.fromEntries(busca.entries()) : (corpo ?? {})
    const versoes = cat.funcoes.get(nome) ?? []
    const nomes = Object.keys(args)
    const f = versoes.find((v) => nomes.every((n) => v.nomes.includes(n)) && v.n - v.padroes <= nomes.length)
      ?? (versoes.length === 1 ? versoes[0] : null)
    if (!f) throw erroRest(404, 'PGRST202', `Could not find the function public.${nome} in the schema cache`)
    const valores = nomes.map((n) => {
      const tipo = f.tipos[f.nomes.indexOf(n)]
      const v = args[n]
      if (v === null || v === undefined) return null
      if (tipo?.startsWith('json')) return JSON.stringify(v)
      return v
    })
    const chamada = `public.${id(nome)}(${nomes.map((n, i) => `${id(n)} => $${i + 1}::${f.tipos[f.nomes.indexOf(n)]}`).join(', ')})`
    if (f.conjunto) {
      const linhas = (await tx.query(`select to_jsonb(x) as x from ${chamada} x`, valores)).rows.map((r) => r.x)
      return resposta(linhas)
    }
    const r = (await tx.query(`select to_jsonb(${chamada}) as x`, valores)).rows[0]?.x ?? null
    return { status: 200, corpo: r, cabecalhos: {} }
  }

  // ------------------------------------------------------------------ tabela
  const tabela = tabelaDe(cat, caminho)
  const a = 't0'
  const comContagem = /count=(exact|planned|estimated)/.test(prefer)
  const devolver = /return=representation/.test(prefer)
  const sel = busca.get('select')

  if (metodo === 'GET' || metodo === 'HEAD') {
    const where = montarWhere(cat, tabela, a, busca, params)
    const colunas = montarSelect(cat, tabela, a, sel, params)
    const limite = busca.get('limit') ? `limit ${Number(busca.get('limit'))}` : ''
    const desloc = busca.get('offset') ? `offset ${Number(busca.get('offset'))}` : ''
    const linhas = metodo === 'HEAD' ? [] : (await tx.query(
      `select to_jsonb(x) as x from (select ${colunas.join(', ')} from public.${id(tabela)} ${a} ${where} ${montarOrder(a, busca.get('order'))} ${limite} ${desloc}) x`, params)).rows.map((r) => r.x)
    let total = null
    if (comContagem) {
      const p2 = []
      total = (await tx.query(`select count(*)::int as n from public.${id(tabela)} ${a} ${montarWhere(cat, tabela, a, busca, p2)}`, p2)).rows[0].n
    }
    if (metodo === 'HEAD') return { status: 200, corpo: null, cabecalhos: total != null ? { 'content-range': `*/${total}` } : {} }
    return resposta(linhas, total)
  }

  // Como o PostgREST: a linha só volta (e só as colunas do select=) quando o pedido traz
  // Prefer: return=representation. Sem isso, nada de "returning" — quem grava não
  // precisa poder ler a linha inteira (ex.: o tema em plt_usuarios, lida por coluna).
  const comoRetorno = async (sql, p) => {
    if (!devolver && comContagem) {
      // Prefer: count=exact numa gravação: quantas linhas mudaram (o "N novos" do lote)
      const n = (await tx.query(`with g as (${sql} returning 1) select count(*)::int as n from g`, p)).rows[0].n
      return { status: metodo === 'POST' ? 201 : 204, corpo: null, cabecalhos: { 'content-range': `*/${n}` } }
    }
    if (!devolver) {
      await tx.query(sql, p)
      return { status: metodo === 'POST' ? 201 : 204, corpo: null, cabecalhos: {} }
    }
    const colunas = montarSelect(cat, tabela, a, sel, params)
    const linhas = (await tx.query(`with g as (${sql} returning ${colunas.join(', ')}) select to_jsonb(g) as x from g`, p)).rows.map((r) => r.x)
    return resposta(linhas)
  }
  const retorno = () => ''

  if (metodo === 'POST') {
    const linhas = Array.isArray(corpo) ? corpo : [corpo]
    // SESSAO-76c: a gravação em lote do supabase-js manda ?columns="a","b" (entre aspas, como o
    // PostgREST aceita) e o corpo em lista; o nome vai sem as aspas.
    const semAspas = (c) => c.replace(/^"(.*)"$/, '$1').replace(/""/g, '"')
    const cols = busca.get('columns') ? dividir(busca.get('columns')).map(semAspas) : [...new Set(linhas.flatMap((l) => Object.keys(l ?? {})))]
    for (const c of cols) if (!tipoDe(cat, tabela, c)) throw erroRest(400, 'PGRST204', `Could not find the '${c}' column of '${tabela}' in the schema cache`)
    // Prefer: missing=default — a coluna que falta numa linha fica com o padrão da tabela (como o PostgREST):
    // grava linha a linha, cada uma só com as chaves que trouxe.
    if (/missing=default/.test(prefer) && linhas.some((l) => cols.some((c) => !(c in (l ?? {}))))) {
      const todas = []
      for (const l of linhas) {
        const r = await atenderRest(tx, cat, { metodo, caminho, busca: new URLSearchParams([...busca.entries()].filter(([k]) => k !== 'columns')),
          corpo: Object.fromEntries(Object.entries(l ?? {}).filter(([k]) => cols.includes(k))), cabecalhos: { ...cabecalhos, accept: 'application/json' } })
        if (Array.isArray(r.corpo)) todas.push(...r.corpo)
      }
      return devolver ? resposta(todas) : { status: 201, corpo: null, cabecalhos: {} }
    }
    params.push(JSON.stringify(linhas))
    let conflito = ''
    if (/resolution=(merge|ignore)-duplicates/.test(prefer)) {
      const alvo = busca.get('on_conflict') ? dividir(busca.get('on_conflict')).map(semAspas).map(id).join(', ') : null
      const pk = alvo ?? (await tx.query(`select string_agg(quote_ident(a.attname), ', ') as k from pg_index i join pg_attribute a on a.attrelid = i.indrelid and a.attnum = any (i.indkey) where i.indrelid = ('public.' || $1)::regclass and i.indisprimary`, [tabela])).rows[0].k
      conflito = /ignore-duplicates/.test(prefer) ? `on conflict (${pk}) do nothing` : `on conflict (${pk}) do update set ${cols.map((c) => `${id(c)} = excluded.${id(c)}`).join(', ')}`
    }
    return comoRetorno(`insert into public.${id(tabela)} as ${a} (${cols.map(id).join(', ')})
      select ${cols.map((c) => `r.${id(c)}`).join(', ')} from jsonb_populate_recordset(null::public.${id(tabela)}, $1::jsonb) r ${conflito} ${retorno(a)}`, params)
  }
  if (metodo === 'PATCH') {
    const cols = Object.keys(corpo ?? {})
    for (const c of cols) if (!tipoDe(cat, tabela, c)) throw erroRest(400, 'PGRST204', `Could not find the '${c}' column of '${tabela}' in the schema cache`)
    params.push(JSON.stringify(corpo))
    const where = montarWhere(cat, tabela, a, busca, params)
    return comoRetorno(`update public.${id(tabela)} ${a} set ${cols.map((c) => `${id(c)} = r.${id(c)}`).join(', ')}
      from jsonb_populate_record(null::public.${id(tabela)}, $1::jsonb) r ${where} ${retorno(a)}`, params)
  }
  if (metodo === 'DELETE') {
    const where = montarWhere(cat, tabela, a, busca, params)
    return comoRetorno(`delete from public.${id(tabela)} ${a} ${where} ${retorno(a)}`, params)
  }
  throw erroRest(405, 'PGRST000', `método ${metodo} não suportado no ambiente de teste`)
}
