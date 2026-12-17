/**
 * O banco local da vitrine (SESSAO-73): PGlite com o esquema e TODAS as
 * migrations, o armário (storage) em memória e os avisos ao vivo (o que o banco
 * grava em realtime.messages sai por SSE para todas as abas). Cada chamada roda
 * COMO QUEM ESTÁ LOGADO (papel authenticated) — a aba diz quem é (?eu=).
 */
import { PGlite } from '@electric-sql/pglite'
import { pg_trgm } from '@electric-sql/pglite/contrib/pg_trgm'
import { readFile, readdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { AMBIENTE, ESQUEMA_STORAGE } from '../supabase/testes/blocos/sessao-69-permissoes.mjs'
import { semente } from './semente.mjs'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const MIGRATIONS = path.join(RAIZ, 'supabase/migrations')
const AUTH = {
  adm: '00000000-0000-0000-0000-0000000079a1',
  log: '00000000-0000-0000-0000-0000000079a2',
  ent: '00000000-0000-0000-0000-0000000079a3',
}

async function montar() {
  const bd = new PGlite({ extensions: { pg_trgm } })
  await bd.exec(AMBIENTE)
  await bd.exec(ESQUEMA_STORAGE)
  await bd.exec(await readFile(path.join(RAIZ, '_docs/Supabase-fabrica/supabase-fabrica-schema.sql'), 'utf8'))
  for (const f of (await readdir(MIGRATIONS)).filter((x) => x.endsWith('.sql')).sort()) {
    await bd.exec(await readFile(path.join(MIGRATIONS, f), 'utf8'))
  }
  await bd.exec(`
    grant select on all tables in schema public to authenticated;
    insert into public.plt_usuarios (nome, email, cpf, usuario, papel, auth_user_id, modulos) values
      ('Wellington Vitrine', 'adm@vitrine.local', '979.000.001-01', 'vit.adm', 'admin', '${AUTH.adm}', array['fabrica']),
      ('Logística Vitrine', 'log@vitrine.local', '979.000.002-02', 'vit.log', 'logistica', '${AUTH.log}', array['fabrica']),
      ('Entregador Vitrine', 'ent@vitrine.local', '979.000.003-03', 'vit.ent', 'operador', '${AUTH.ent}', array['entregas']);
    insert into public.plt_usuario_setores (usuario_id, setor_id)
      select u.id, s.id from public.plt_usuarios u, public.plt_setores s where u.usuario = 'vit.ent' and s.codigo = 'rotas';
    insert into public.plt_etapas (setor_id, nome, ordem, eh_fila, conclui_producao)
      select s.id, e.nome, e.ordem, e.fila, e.conclui from public.plt_setores s
       cross join (values ('A LIMPAR', 10, true, false), ('EMBALANDO', 20, false, false), ('ENTREGUE', 30, false, false), ('EXPEDIÇÃO', 40, false, true)) e(nome, ordem, fila, conclui)
       where s.codigo = 'limpeza_embalagem';
  `)
  await bd.exec(semente(AUTH))
  // a atualização da etapa roda de novo AGORA (com a ENTREGUE da Limpeza cadastrada): desativa
  await bd.exec(await readFile(path.join(MIGRATIONS, '20261210120000_plt_etapa_desativada.sql'), 'utf8'))
  // o relógio das 7h30 (aqui, na mão): o resumo dos prontos esperando programação
  await bd.exec('select plt_privado.fn_avisar_prontos_sem_programacao()')
  return bd
}

export function bancoLocal() {
  return {
    name: 'banco-local-da-vitrine',
    configureServer(servidor) {
      const pronto = montar().then((bd) => {
        servidor.config.logger.info('  banco local pronto')
        return bd
      })
      const arquivos = new Map() // caminho → { corpo, tipo }
      const abas = new Set()
      const contagem = { rpc: {}, armario: 0 }
      let fila = Promise.resolve()
      /** Uma transação por chamada, uma de cada vez, como a pessoa da aba. */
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
        if (u.pathname === '/quem') return responder(await comoPessoa(eu, async (tx) => (await tx.query(`select id, nome, papel from public.plt_usuarios where auth_user_id = $1`, [AUTH[eu]])).rows[0], null))
        if (u.pathname.startsWith('/rpc/')) {
          const fn = u.pathname.slice(5)
          const args = JSON.parse((await corpoDe(req)).toString() || '{}')
          contagem.rpc[fn] = (contagem.rpc[fn] ?? 0) + 1
          return responder(
            await comoPessoa(eu, async (tx) => {
              const f = (await tx.query(
                `select p.proretset, p.prorettype::regtype::text as tipo, p.proargnames as nomes,
                        array(select format_type(t, null) from unnest(p.proargtypes) t) as tipos
                   from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = $1`, [fn])).rows
              if (f.length !== 1) throw new Error(`${f.length} versões de ${fn}`)
              const nomes = Object.keys(args)
              const valores = nomes.map((n) => {
                const t = f[0].tipos[(f[0].nomes ?? []).indexOf(n)]
                return t?.startsWith('json') && args[n] !== null ? JSON.stringify(args[n]) : args[n]
              })
              const chamada = `public.${fn}(${nomes.map((n, i) => `${n} => $${i + 1}::${f[0].tipos[f[0].nomes.indexOf(n)]}`).join(', ')})`
              if (f[0].proretset) return (await tx.query(`select to_jsonb(x) as x from ${chamada} x`, valores)).rows.map((r) => r.x)
              return (await tx.query(`select to_jsonb(${chamada}) as x`, valores)).rows[0].x
            }),
          )
        }
        if (u.pathname === '/tabela') {
          const q = JSON.parse((await corpoDe(req)).toString())
          const id = (x) => `"${String(x).replace(/[^a-z0-9_]/g, '')}"`
          const cond = q.filtros.map(([c, op, v], i) => (op === 'is' ? `${id(c)} is null` : op === 'in' ? `${id(c)}::text = any ($${i + 1}::text[])` : `${id(c)}::text = $${i + 1}`))
          const vals = q.filtros.map(([, op, v]) => (op === 'is' ? null : op === 'in' ? v.map(String) : String(v)))
          return responder(
            await comoPessoa(eu, async (tx) =>
              (await tx.query(
                `select to_jsonb(x) as x from (select * from public.${id(q.tabela)} ${cond.length ? 'where ' + cond.join(' and ') : ''} ${q.ordem.length ? 'order by ' + q.ordem.map(([c, asc]) => id(c) + (asc ? '' : ' desc')).join(', ') : ''} limit 200) x`,
                vals.map((v, i) => (q.filtros[i][1] === 'is' ? undefined : v)).filter((v) => v !== undefined))).rows.map((r) => r.x)),
          )
        }
        if (u.pathname === '/sql') return responder(await comoPessoa('', async (tx) => tx.exec((await corpoDe(req)).toString()), null))
        if (u.pathname === '/subir') {
          const caminho = u.searchParams.get('caminho')
          const corpo = await corpoDe(req)
          const la = await comoPessoa('', async (tx) => (await tx.query(`select 1 from storage.objects where name = $1`, [caminho])).rows.length > 0, null)
          if (la.data) return responder({ data: null, error: { message: 'The resource already exists', statusCode: '409' } })
          const r = await comoPessoa(eu, (tx) => tx.query(`insert into storage.objects (bucket_id, name) values ('plt-anexos', $1)`, [caminho]))
          if (!r.error) arquivos.set(caminho, { corpo, tipo: req.headers['content-type'] })
          return responder({ data: r.error ? null : { path: caminho }, error: r.error })
        }
        if (u.pathname === '/assinar') {
          contagem.armario += 1
          const { caminhos } = JSON.parse((await corpoDe(req)).toString())
          const r = await comoPessoa(eu, async (tx) => (await tx.query(`select name from storage.objects where bucket_id = 'plt-anexos' and name = any ($1::text[])`, [caminhos])).rows.map((x) => x.name))
          await new Promise((ok) => setTimeout(ok, 250)) // a rede de verdade: dá para ver a prévia borrada
          return responder({ data: caminhos.map((p) => (r.data?.includes(p) ? { path: p, signedUrl: `/local/arquivo?c=${encodeURIComponent(p)}`, error: null } : { path: p, signedUrl: '', error: 'not found' })), error: r.error })
        }
        if (u.pathname === '/arquivo') {
          const a = arquivos.get(u.searchParams.get('c'))
          if (!a) return void res.writeHead(404).end()
          res.setHeader('Content-Type', a.tipo)
          res.setHeader('Content-Length', a.corpo.length)
          res.setHeader('Cache-Control', 'max-age=3600')
          const nome = u.searchParams.get('download')
          if (nome) res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(nome)}`)
          return res.end(a.corpo)
        }
        res.writeHead(404).end()
      })
    },
  }
}
