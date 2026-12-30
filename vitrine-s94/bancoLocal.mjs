/**
 * O banco local da vitrine da SESSAO-94 (a etiqueta da peça): PGlite com o esquema, o
 * armário e TODAS as migrations; a carga inicial dos 69 rascunhos (os anexos da 88), a
 * carga dos móveis puxados do FACTORY (a saída da 93, pelo roteiro de verdade) e um
 * pedido de mentira na SECC com móveis ligados a esses modelos — um aprovado, um com
 * peças coladas, um sem peças, um sem modelo — e uma reposição. Cada chamada roda COMO
 * QUEM ESTÁ LOGADO (papel authenticated): ?eu=adm (Admin completo) · ?eu=ope (operador
 * da SECC, sem "ver modelos") · ?eu=ven (vendedora, sem a SECC e sem "ver modelos").
 * O armário privado pergunta ao banco, como a pessoa, se a regra deixa ler. Os avisos ao
 * vivo (realtime.messages) saem por SSE. Nada sai do computador.
 */
import { PGlite } from '@electric-sql/pglite'
import { pg_trgm } from '@electric-sql/pglite/contrib/pg_trgm'
import { readFile, readdir } from 'node:fs/promises'
import { fileURLToPath, pathToFileURL } from 'node:url'
import path from 'node:path'
import { AMBIENTE, ESQUEMA_STORAGE } from '../supabase/testes/blocos/sessao-69-permissoes.mjs'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const MIGRATIONS = path.join(RAIZ, 'supabase/migrations')
const AUTH = {
  adm: '00000000-0000-0000-0000-0000000094a1',
  ope: '00000000-0000-0000-0000-0000000094a2',
  ven: '00000000-0000-0000-0000-0000000094a3',
}

async function montar(arquivos) {
  const CARGA = await import(pathToFileURL(path.join(RAIZ, 'scripts/produtos/carga-inicial-factory.mjs')).href)
  const PUXADA = await import(pathToFileURL(path.join(RAIZ, 'scripts/produtos/carga-puxada-factory.mjs')).href)
  const bd = new PGlite({ extensions: { pg_trgm } })
  await bd.exec(AMBIENTE)
  await bd.exec(ESQUEMA_STORAGE)
  await bd.exec(await readFile(path.join(RAIZ, '_docs/Supabase-fabrica/supabase-fabrica-schema.sql'), 'utf8'))
  for (const f of (await readdir(MIGRATIONS)).filter((x) => x.endsWith('.sql')).sort()) {
    await bd.exec(await readFile(path.join(MIGRATIONS, f), 'utf8'))
  }
  const cargo = async (chave) => (await bd.query(`select id from public.plt_cargos where tipo = 'cargo' and chave = $1`, [chave])).rows[0].id
  for (const [eu, nome, chave, nivel, n] of [
    ['adm', 'Wellington (vitrine)', 'admin', 'admin', 1],
    ['ope', 'Geovane da SECC (vitrine)', 'operador_producao', 'operador', 2],
    ['ven', 'Vendedora (vitrine)', 'vendedor', 'administrativo', 3],
  ]) {
    await bd.query(
      `insert into public.plt_usuarios (nome, email, cpf, usuario, auth_user_id, cargo_id, nivel, senha_padrao)
       values ($1, $2, $3, $4, $5, $6, $7, false)`,
      [nome, `${eu}@vitrine94.local`, `9490000000${n}`, `vit94.${eu}`, AUTH[eu], await cargo(chave), nivel],
    )
  }
  await bd.exec(`
    grant select on all tables in schema public to authenticated;
    insert into public.plt_usuario_setores (usuario_id, setor_id)
      select u.id, s.id from public.plt_usuarios u, public.plt_setores s where u.usuario = 'vit94.ope' and s.codigo = 'secc';
    insert into public.plt_etapas (setor_id, nome, ordem, eh_fila)
      select s.id, e.nome, e.ordem, e.fila from public.plt_setores s
       cross join (values ('A FAZER', 10, true), ('FAZENDO', 20, false), ('PARADO', 30, false), ('CONCLUÍDO', 40, false)) e(nome, ordem, fila)
       where s.papel_no_fluxo = 'producao' and not exists (select 1 from public.plt_etapas x where x.setor_id = s.id);`)

  const porta = {
    conferir: async (codigo, versao, impressao) =>
      (await bd.query(`select public.plt_fn_modelo_conferir($1, $2, $3) as r`, [codigo, versao, impressao])).rows[0].r,
    subir: async (a, caminho, bytes, tipo) => {
      if (arquivos.has(caminho)) return false
      arquivos.set(caminho, { corpo: Buffer.from(bytes), tipo })
      await bd.query(`insert into storage.objects (bucket_id, name) values ($1, $2)`, [a === 'foto' ? 'plt-imagens' : 'plt-modelos', caminho])
      return true
    },
    apagar: async (_a, caminho) => void arquivos.delete(caminho),
    receber: async (linha) => (await bd.query(`select public.plt_fn_modelo_receber($1::jsonb) as r`, [JSON.stringify(linha)])).rows[0].r,
  }

  // 1 · a carga inicial (os 69 rascunhos) e 2 · os móveis puxados do FACTORY (a saída da 93)
  try {
    await CARGA.rodarCarga(porta, await CARGA.montarPacotesDaCarga(process.env.ANEXOS_88 ?? CARGA.ANEXOS_PADRAO))
  } catch (e) {
    console.log(`  carga inicial: sem os anexos (${e.message})`)
  }
  try {
    const r = await PUXADA.rodarCargaPuxada(porta, await PUXADA.lerPacotes(process.env.SAIDA_93 ?? PUXADA.SAIDA_PADRAO))
    console.log(`  carga puxada: ${r.novos} novos, ${r.pecas} peças, ${r.recusados.length} recusados`)
  } catch (e) {
    console.log(`  carga puxada: sem a saída do puxador (${e.message})`)
  }

  // 3 · o Aparador aprovado (os outros ficam "esperando aprovação": a tela avisa antes de imprimir)
  await bd.query(`select set_config('request.jwt.claim.sub', $1, false)`, [AUTH.adm])
  const pend = (await bd.query(`select v.id from public.plt_modelo_versoes v where v.codigo_recebido = 'a4dba40c' and v.situacao = 'pendente'`)).rows[0]
  if (pend) await bd.query(`select public.plt_fn_modelo_aprovar($1)`, [pend.id])

  // 4 · os móveis do Tiny e as ligações: Aparador (aprovado), Mesa executiva (peças coladas),
  //     Armário Multiuso (o 3D da 89), Mesa de reunião (só o rascunho: sem peças), e um sem modelo
  const moveis = [
    [9940001, 'V94-APAR', 'Aparador Ponta negra 80x86x40 - Branco', 'a4dba40c'],
    [9940002, 'V94-MEXE', 'Mesa executiva - Branco', '75213882'],
    [9940003, 'V94-ARMU', 'Armário Multiuso - Branco', '8ed8c55b'],
    [9940004, 'V94-MREU', 'Mesa de reunião com central de carregamento - Preto', 'b0a9bb2c'],
    [9940005, 'V94-SEMM', 'Cantinho do café industrial - Preto', null],
  ]
  for (const [tiny, sku, desc, codigo] of moveis) {
    await bd.query(
      `insert into public.produtos (tiny_id, codigo, descricao, classe, situacao, unidade, raw, tipo_estoque)
       values ($1, $2, $3, 'F', 'A', 'un', '{}', 'movel') on conflict (tiny_id) do nothing`, [tiny, sku, desc])
    const m = codigo && (await bd.query(`select id from public.plt_modelos where codigo = $1`, [codigo])).rows[0]
    if (m) await bd.query(`select public.plt_fn_modelo_ligar($1, array[$2]::bigint[])`, [m.id, tiny])
  }
  await bd.query(`select set_config('request.jwt.claim.sub', '', false)`)

  // 5 · o pedido 99401 na SECC (um card por móvel) e uma reposição do Aparador
  const secc = (await bd.query(`select id from public.plt_setores where codigo = 'secc'`)).rows[0].id
  const pid = (await bd.query(`insert into public.pedidos (numero, situacao, data_pedido, data_prevista, origem)
                               values (99401, 'aprovado', current_date, current_date + 7, 'webhook') returning id`)).rows[0].id
  const pai = (await bd.query(`select id from public.plt_cards where pedido_id = $1 and tipo = 'pedido'`, [pid])).rows[0].id
  let seq = 0
  for (const [tiny, sku, desc] of moveis) {
    seq += 1
    const c = (await bd.query(
      `insert into public.plt_cards (tipo, pedido_id, card_pai_id, item_seq, item_codigo, item_descricao, indice_unidade, total_unidades)
       values ('unidade', $1, $2, $3, $4, $5, 1, 1) returning id`, [pid, pai, seq, sku, desc])).rows[0].id
    await bd.query(`insert into public.plt_eventos (card_id, tipo, setor_destino_id, origem) values ($1, 'card_criado', $2, 'api')`, [c, secc])
    void tiny
  }
  const rep = (await bd.query(
    `insert into public.plt_cards (tipo, produto_tiny_id, item_codigo, item_descricao, indice_unidade, total_unidades)
     values ('unidade', 9940001, 'V94-APAR', 'Aparador Ponta negra 80x86x40 - Branco', 1, 1) returning id`)).rows[0].id
  await bd.query(`insert into public.plt_eventos (card_id, tipo, setor_destino_id, origem) values ($1, 'card_criado', $2, 'api')`, [rep, secc])
  await bd.exec(`delete from realtime.messages; grant usage on schema storage to authenticated;`)
  return bd
}

export function bancoLocal() {
  return {
    name: 'banco-local-da-vitrine-94',
    configureServer(servidor) {
      const arquivos = new Map() // caminho → { corpo, tipo }
      const pronto = montar(arquivos).then((bd) => {
        servidor.config.logger.info('  banco local pronto (vitrine 94)')
        return bd
      })
      const abas = new Set()
      const contagem = { rpc: {}, baixar: {} }
      let fila = Promise.resolve()
      const comoPessoa = (eu, f, papel = 'authenticated') => {
        const vez = fila.then(async () => {
          const bd = await pronto
          try {
            const r = await bd.transaction(async (tx) => {
              await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [AUTH[eu] ?? ''])
              if (papel) await tx.exec(`set local role ${papel}`)
              return f(tx)
            })
            const avisos = (await bd.query('delete from realtime.messages returning topic, event, payload')).rows
            for (const a of avisos) for (const aba of abas) aba.write(`data: ${JSON.stringify(a)}\n\n`)
            return { data: r, error: null }
          } catch (e) {
            return { data: null, error: { message: e.message, code: e.code } }
          }
        })
        fila = vez.catch(() => undefined)
        return vez
      }
      const corpoDe = async (req) => {
        const partes = []
        for await (const p of req) partes.push(p)
        return Buffer.concat(partes)
      }
      servidor.middlewares.use('/local', async (req, res) => {
        const u = new URL(req.url, 'http://x')
        const eu = req.headers['x-eu'] ?? 'adm'
        const responder = (o) => {
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify(o, (_k, v) => (typeof v === 'bigint' ? Number(v) : v)))
        }
        if (u.pathname === '/avisos') {
          res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' })
          res.write(':\n\n')
          abas.add(res)
          req.on('close', () => abas.delete(res))
          return
        }
        if (u.pathname === '/contagem') return responder(contagem)
        if (u.pathname === '/zerar') {
          contagem.rpc = {}
          contagem.baixar = {}
          return responder({ ok: true })
        }
        if (u.pathname === '/quem') {
          return responder(
            await comoPessoa(eu, async (tx) => {
              const p = (await tx.query(`select id, nome, usuario, email, nivel, permissoes_efetivas as permissoes from public.plt_usuarios where auth_user_id = $1`, [AUTH[eu]])).rows[0]
              const vinculos = (await tx.query(
                `select us.setor_id, false as lider_do_setor, to_jsonb(s) as setor from public.plt_usuario_setores us
                   join public.plt_setores s on s.id = us.setor_id where us.usuario_id = $1`, [p.id])).rows
              return { ...p, vinculos }
            }, null),
          )
        }
        if (u.pathname.startsWith('/rpc/')) {
          const fn = u.pathname.slice(5)
          const args = JSON.parse((await corpoDe(req)).toString() || '{}')
          contagem.rpc[fn] = (contagem.rpc[fn] ?? 0) + 1
          return responder(
            await comoPessoa(eu, async (tx) => {
              const f = (await tx.query(
                `select p.proretset, p.proargnames as nomes, array(select format_type(t, null) from unnest(p.proargtypes) t) as tipos
                   from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = $1`, [fn])).rows
              if (f.length !== 1) throw new Error(`${f.length} versões de ${fn}`)
              const nomes = Object.keys(args)
              const valores = nomes.map((nome) => {
                const t = f[0].tipos[(f[0].nomes ?? []).indexOf(nome)]
                return t?.startsWith('json') && args[nome] !== null ? JSON.stringify(args[nome]) : args[nome]
              })
              const chamada = `public.${fn}(${nomes.map((nome, i) => `${nome} => $${i + 1}::${f[0].tipos[f[0].nomes.indexOf(nome)]}`).join(', ')})`
              if (f[0].proretset) return (await tx.query(`select to_jsonb(x) as x from ${chamada} x`, valores)).rows.map((r) => r.x)
              return (await tx.query(`select to_jsonb(${chamada}) as x`, valores)).rows[0].x
            }),
          )
        }
        if (u.pathname === '/tabela') {
          const q = JSON.parse((await corpoDe(req)).toString())
          const id = (x) => `"${String(x).replace(/[^a-z0-9_]/g, '')}"`
          const cond = q.filtros.map(([c, op], i) => (op === 'is' ? `${id(c)} is null` : op === 'in' ? `${id(c)}::text = any ($${i + 1}::text[])` : `${id(c)}::text = $${i + 1}`))
          const vals = q.filtros.map(([, op, v]) => (op === 'is' ? null : op === 'in' ? v.map(String) : String(v)))
          return responder(
            await comoPessoa(eu, async (tx) =>
              (await tx.query(
                `select to_jsonb(x) as x from (select * from public.${id(q.tabela)} ${cond.length ? 'where ' + cond.join(' and ') : ''} ${q.ordem.length ? 'order by ' + q.ordem.map(([c, asc]) => id(c) + (asc ? '' : ' desc')).join(', ') : ''} limit 200) x`,
                vals.map((v, i) => (q.filtros[i][1] === 'is' ? undefined : v)).filter((v) => v !== undefined))).rows.map((r) => r.x)),
          )
        }
        // o registro de cada impressão (para o reporte): os últimos da Auditoria
        if (u.pathname === '/registros') {
          return responder(await comoPessoa('', async (tx) =>
            (await tx.query(`select l.acao, u.nome, l.rota, l.contexto, l.criado_em from public.plt_logs_atividade l
                               left join public.plt_usuarios u on u.id = l.usuario_id
                              where l.acao = 'pecas_etiquetas_impressas' order by l.id desc limit 20`)).rows, null))
        }
        if (u.pathname === '/baixar') {
          const nome = u.searchParams.get('c')
          const balde = u.searchParams.get('a')
          contagem.baixar[nome] = (contagem.baixar[nome] ?? 0) + 1
          const pode = await comoPessoa(eu, async (tx) =>
            (await tx.query(`select count(*)::int as n from storage.objects where bucket_id = $1 and name = $2`, [balde, nome])).rows[0].n)
          const a = arquivos.get(nome)
          if (pode.error || !pode.data || !a) return void res.writeHead(pode.error ? 500 : 400).end()
          res.setHeader('Content-Type', a.tipo)
          return res.end(a.corpo)
        }
        if (u.pathname === '/arquivo') {
          const a = arquivos.get(u.searchParams.get('c'))
          if (!a) return void res.writeHead(404).end()
          res.setHeader('Content-Type', a.tipo)
          res.setHeader('Cache-Control', 'max-age=3600')
          return res.end(a.corpo)
        }
        res.writeHead(404).end()
      })
    },
  }
}
