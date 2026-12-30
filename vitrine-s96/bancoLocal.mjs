/**
 * O banco local da vitrine da SESSAO-96: PGlite com o esquema, o armário (storage) e
 * TODAS as migrations. Cada chamada roda COMO QUEM ESTÁ LOGADO (papel authenticated) —
 * a aba diz quem é: ?eu=opc (operador da CNC) · ?eu=tab (o tablet da CNC; marca pelo
 * PIN) · ?eu=ops (operador da SECC) · ?eu=pcp (quem libera no PCP: liga projeto e pedido).
 *
 * A semente: os pedidos 14218 e 14214 com os cards (na CNC e na SECC), os dois projetos
 * dos anexos mandados pelo MESMO caminho da porta (projeto-factory.ts), um projeto da
 * Minimarcenaria de mentira (o 14214 com outro código e os nomes trocados — nenhum
 * nome de cliente) e dois de fora (um "JP"). O "sinal ao vivo" do banco
 * (realtime.messages) vira uma lista que a vitrine pergunta (só aqui, no teste).
 */
import { PGlite } from '@electric-sql/pglite'
import { pg_trgm } from '@electric-sql/pglite/contrib/pg_trgm'
import { readFile, readdir } from 'node:fs/promises'
import { fileURLToPath, pathToFileURL } from 'node:url'
import path from 'node:path'
import { AMBIENTE, ESQUEMA_STORAGE } from '../supabase/testes/blocos/sessao-69-permissoes.mjs'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const MIGRATIONS = path.join(RAIZ, 'supabase/migrations')
export const AUTH = {
  opc: '00000000-0000-0000-0000-0000000096a1',
  tab: '00000000-0000-0000-0000-0000000096a2',
  ops: '00000000-0000-0000-0000-0000000096a3',
  pcp: '00000000-0000-0000-0000-0000000096a4',
}
/** Os PINs de mentira do tablet da vitrine: 11 = a pessoa da CNC; 22 = a da SECC. */
export const PINS = { 11: 'opc', 22: 'ops' }

async function montar(arquivos) {
  const PF = await import(pathToFileURL(path.join(RAIZ, 'supabase/functions/_shared/projeto-factory.ts')).href)
  const bd = new PGlite({ extensions: { pg_trgm } })
  await bd.exec(AMBIENTE)
  await bd.exec(ESQUEMA_STORAGE)
  await bd.exec(await readFile(path.join(RAIZ, '_docs/Supabase-fabrica/supabase-fabrica-schema.sql'), 'utf8'))
  for (const f of (await readdir(MIGRATIONS)).filter((x) => x.endsWith('.sql')).sort()) {
    await bd.exec(await readFile(path.join(MIGRATIONS, f), 'utf8'))
  }
  const setor = async (codigo) => (await bd.query(`select id from public.plt_setores where codigo = $1`, [codigo])).rows[0].id
  const CNC = await setor('cnc')
  const SEC = await setor('secc')
  const cargo = async (chave) => (await bd.query(`select id from public.plt_cargos where tipo = 'cargo' and chave = $1`, [chave])).rows[0].id
  for (const [eu, nome, chave, nivel, n, s, tablet] of [
    ['opc', 'Carlos da CNC (vitrine)', 'operador_producao', 'operador', 1, CNC, false],
    ['tab', 'Tablet da CNC (vitrine)', 'tablet', 'operador', 2, CNC, true],
    ['ops', 'Sônia da SECC (vitrine)', 'operador_producao', 'operador', 3, SEC, false],
    ['pcp', 'Paula do PCP (vitrine)', 'adm_pcp_logistica', 'administrativo', 4, null, false],
  ]) {
    await bd.query(
      `insert into public.plt_usuarios (nome, email, cpf, usuario, auth_user_id, cargo_id, nivel, senha_padrao, conta_tablet)
       values ($1, $2, $3, $4, $5, $6, $7, false, $8)`,
      [nome, `${eu}@vitrine96.local`, tablet ? null : `9960000000${n}`, `vit96.${eu}`, AUTH[eu], await cargo(chave), nivel, tablet],
    )
    if (s) await bd.query(`insert into public.plt_usuario_setores (usuario_id, setor_id) select id, $2 from public.plt_usuarios where auth_user_id = $1`, [AUTH[eu], s])
  }

  // os pedidos e os cards (o 14218 na CNC; o 14214: dois na CNC e um na SECC)
  await bd.exec(`insert into public.pedidos (numero, situacao, origem, data_prevista) values (14218, 'aprovado', 'webhook', current_date + 7), (14214, 'aprovado', 'webhook', current_date + 5)`)
  const unidade = async (numero, desc, i, total, s) => {
    const pid = (await bd.query(`select id from public.pedidos where numero = $1`, [numero])).rows[0].id
    const id = (await bd.query(`insert into public.plt_cards (tipo, pedido_id, item_seq, item_codigo, item_descricao, indice_unidade, total_unidades)
                                values ('unidade', $1, 1, 'V96', $2, $3, $4) returning id`, [pid, desc, i, total])).rows[0].id
    await bd.query(`insert into public.plt_eventos (card_id, tipo, setor_destino_id, origem) values ($1, 'card_criado', $2, 'api')`, [id, s])
    return id
  }
  await unidade(14218, 'Closet Open 5N Freijó', 1, 1, CNC)
  await unidade(14214, 'Closet Open módulo', 1, 3, CNC)
  await unidade(14214, 'Closet Open módulo', 2, 3, CNC)
  await unidade(14214, 'Closet Open módulo', 3, 3, SEC)

  // os projetos pelo MESMO caminho da porta
  const j = (o) => JSON.stringify(o)
  const porta = {
    conferir: async (d) => (await bd.query(`select public.plt_fn_corte_conferir($1::jsonb) as r`, [j(d)])).rows[0].r,
    subir: async (caminho, bytes) => {
      if (arquivos.has(caminho)) return false
      arquivos.set(caminho, { corpo: Buffer.from(bytes), tipo: 'application/gzip' })
      await bd.query(`insert into storage.objects (bucket_id, name) values ('plt-cortes', $1)`, [caminho])
      return true
    },
    apagar: async (caminho) => void arquivos.delete(caminho),
    receber: async (linha) => (await bd.query(`select public.plt_fn_corte_receber($1::jsonb) as r`, [j(linha)])).rows[0].r,
  }
  const EX = path.join(RAIZ, 'scripts/factory/cortes/exemplos')
  const p18 = JSON.parse(await readFile(path.join(EX, '0069-14218.factorypcp.json'), 'utf8'))
  const p14 = JSON.parse(await readFile(path.join(EX, '0068-14214-e-nicho-duplo.factorypcp.json'), 'utf8'))
  const mandar = (a, pasta = null) => PF.receberProjeto(porta, a, Buffer.byteLength(j(a)), { pasta, arquivoHora: new Date().toISOString() }, { chaveId: null, origem: 'teste' })
  console.log('  14218:', j((await mandar(p18)).corpo))
  console.log('  14214:', j((await mandar(p14)).corpo))
  // a Minimarcenaria de mentira: o 14214 com outro código e os móveis com nome neutro
  const mini = JSON.parse(j(p14))
  mini.projeto.cod = '0038'
  mini.projeto.nome = '0038 Minimarcenaria (exemplo da vitrine)'
  let k = 0
  for (const pl of Object.values(mini.projeto.estado.planos)) for (const p of Object.values(pl.pecas ?? {})) if (p.etq) p.etq.mov = `Móvel de exemplo ${(k++ % 4) + 1}`
  console.log('  mini:', j((await mandar(mini, 'Minimarcenaria')).corpo))
  const fora = JSON.parse(j(p18))
  fora.projeto.cod = '0061'
  fora.projeto.nome = '0061 - Outro cliente'
  await mandar(fora)
  const jp = JSON.parse(j(p18))
  jp.projeto.cod = '0058'
  jp.projeto.nome = '0058 JP 28-12 parte 2'
  await mandar(jp)
  // SESSAO-96c: os projetos de pedido encerrado (a tabela de 30/12, com números de mentira):
  // o 0074 do pedido entregue, o 0081 da produção concluída, o 0083 do cancelado — e o
  // 0071, ainda no PCP, que continua "a cortar". O 0074 tem uma chapa marcada.
  await bd.exec(`insert into public.pedidos (numero, situacao, origem) values
                   (91231, 'Entregue', 'backfill'), (91248, 'Preparando envio', 'backfill'),
                   (91250, 'Cancelado', 'backfill'), (91025, 'Preparando envio', 'backfill')`)
  await bd.exec(`insert into public.plt_cards (tipo, pedido_id) select 'pedido', id from public.pedidos where numero in (91231, 91248, 91250, 91025)`)
  await bd.exec(`update public.plt_cards set liberado_completo_em = now() where tipo = 'pedido' and pedido_id in (select id from public.pedidos where numero in (91231, 91248))`)
  await bd.exec(`insert into public.plt_cards (tipo, pedido_id, item_seq, item_codigo, item_descricao, indice_unidade, total_unidades)
                 select 'unidade', id, 1, 'V96C', 'Móvel pronto', 1, 1 from public.pedidos where numero in (91231, 91248)`)
  await bd.exec(`update public.plt_cards set concluido_em = now() where tipo = 'unidade' and pedido_id in (select id from public.pedidos where numero in (91231, 91248))`)
  for (const [cod, numero] of [['0071', 91025], ['0083', 91250], ['0081', 91248], ['0074', 91231]]) {
    const c = JSON.parse(j(p14))
    c.projeto.cod = cod
    c.projeto.nome = `${cod} ${numero}`
    console.log(`  ${cod}:`, j((await mandar(c)).corpo))
  }
  const ch74 = (await bd.query(`select c.id from public.plt_corte_chapas c join public.plt_corte_projetos p on p.versao_atual_id = c.versao_id
                                 where p.codigo = '0074' and c.maquina = 'cnc' order by c.ordem limit 1`)).rows[0].id
  const opcId = (await bd.query(`select id from public.plt_usuarios where auth_user_id = $1`, [AUTH.opc])).rows[0].id
  const v74 = (await bd.query(`select versao_id from public.plt_corte_chapas where id = $1`, [ch74])).rows[0].versao_id
  await bd.query(`insert into public.plt_corte_fatos (versao_id, chapa_id, tipo, usuario_id, sessao_id, setor_id) values ($1, $2, 'chapa_cortada', $3, $3, $4)`,
                 [v74, ch74, opcId, CNC])
  await bd.exec(`grant usage on schema storage to authenticated`)
  return bd
}

export function bancoLocal() {
  return {
    name: 'banco-local-da-vitrine-96',
    configureServer(servidor) {
      const arquivos = new Map()
      const pronto = montar(arquivos).then((bd) => {
        servidor.config.logger.info('  banco local pronto (vitrine 96)')
        return bd
      })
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
        const eu = req.headers['x-eu'] ?? 'opc'
        const responder = (o) => {
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify(o, (_k, v) => (typeof v === 'bigint' ? Number(v) : v)))
        }
        if (u.pathname === '/contagem') return responder(contagem)
        if (u.pathname === '/quem') {
          return responder(await comoPessoa(eu, async (tx) =>
            (await tx.query(`select id, nome, usuario, email, nivel, conta_tablet, permissoes_efetivas as permissoes from public.plt_usuarios where auth_user_id = $1`, [AUTH[eu]])).rows[0], null))
        }
        // os sinais ao vivo que o banco mandou depois de um número (a vitrine pergunta; o site usa o websocket)
        if (u.pathname === '/sinais') {
          const desde = Number(u.searchParams.get('desde') ?? 0)
          const bd = await pronto
          const linhas = (await bd.query(`select topic, event from realtime.messages order by inserted_at, id offset $1`, [desde])).rows
          return responder({ data: { total: desde + linhas.length, sinais: linhas }, error: null })
        }
        if (u.pathname === '/pin') {
          const { pin } = JSON.parse((await corpoDe(req)).toString() || '{}')
          const quem = PINS[pin]
          if (!quem) return responder({ data: null, error: { message: 'PIN não reconhecido.' } })
          return responder(await comoPessoa(quem, async (tx) =>
            (await tx.query(`select id as usuario_id, nome, coalesce(matricula, '') as matricula from public.plt_usuarios where auth_user_id = $1`, [AUTH[quem]])).rows[0], null))
        }
        if (u.pathname.startsWith('/rpc/')) {
          const fn = u.pathname.slice(5)
          const args = JSON.parse((await corpoDe(req)).toString() || '{}')
          contagem.rpc[fn] = (contagem.rpc[fn] ?? 0) + 1
          return responder(await comoPessoa(eu, async (tx) => {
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
          }))
        }
        // o armário privado: só entrega se a REGRA deixa a pessoa ler (a consulta roda como ela)
        if (u.pathname === '/baixar') {
          const nome = u.searchParams.get('c')
          const balde = u.searchParams.get('a')
          contagem.baixar[nome] = (contagem.baixar[nome] ?? 0) + 1
          const pode = await comoPessoa(eu, async (tx) =>
            (await tx.query(`select count(*)::int as n from storage.objects where bucket_id = $1 and name = $2`, [balde, nome])).rows[0].n)
          const a = arquivos.get(nome)
          if (pode.error || !pode.data || !a) return void res.writeHead(pode.error ? 500 : 403).end()
          res.setHeader('Content-Type', a.tipo)
          return res.end(a.corpo)
        }
        res.writeHead(404).end()
      })
    },
  }
}
