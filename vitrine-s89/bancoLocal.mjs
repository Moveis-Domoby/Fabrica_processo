/**
 * O banco local da vitrine da SESSAO-89 (a partir do da 88): PGlite com o esquema, o
 * armário (storage) e TODAS as migrations. Cada chamada roda COMO QUEM ESTÁ LOGADO
 * (papel authenticated) — a aba diz quem é (?eu=adm · ?eu=ven, sem a permissão).
 *
 * A semente: a carga inicial (69 rascunhos), a carga do 3D dos 5 (o roteiro de
 * verdade, pela porta do banco local), o exemplo do pacote (o Armário Multiuso, a 1ª
 * exportação do FACTORY com a forma, esperando aprovação), um modelo aprovado com uma
 * versão nova, um recusado, móveis do Tiny de mentira e duas ligações (uma com 3D).
 * O download do armário privado pergunta ao banco, como a pessoa, se a regra deixa ler.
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
  adm: '00000000-0000-0000-0000-0000000089a1',
  ven: '00000000-0000-0000-0000-0000000089a2',
}

async function montar(arquivos) {
  const P = await import(pathToFileURL(path.join(RAIZ, 'supabase/functions/_shared/pacote-do-movel.ts')).href)
  const CARGA = await import(pathToFileURL(path.join(RAIZ, 'scripts/produtos/carga-inicial-factory.mjs')).href)
  const CARGA3D = await import(pathToFileURL(path.join(RAIZ, 'scripts/produtos/carga-3d-inicial.mjs')).href)
  const bd = new PGlite({ extensions: { pg_trgm } })
  await bd.exec(AMBIENTE)
  await bd.exec(ESQUEMA_STORAGE)
  await bd.exec(await readFile(path.join(RAIZ, '_docs/Supabase-fabrica/supabase-fabrica-schema.sql'), 'utf8'))
  for (const f of (await readdir(MIGRATIONS)).filter((x) => x.endsWith('.sql')).sort()) {
    await bd.exec(await readFile(path.join(MIGRATIONS, f), 'utf8'))
  }
  const cargo = async (chave) => (await bd.query(`select id from public.plt_cargos where tipo = 'cargo' and chave = $1`, [chave])).rows[0].id
  for (const [eu, nome, chave, nivel, n] of [['adm', 'Wellington (vitrine)', 'admin', 'admin', 1], ['ven', 'Vendedora sem modelos (vitrine)', 'vendedor', 'administrativo', 2]]) {
    await bd.query(
      `insert into public.plt_usuarios (nome, email, cpf, usuario, auth_user_id, cargo_id, nivel, senha_padrao)
       values ($1, $2, $3, $4, $5, $6, $7, false)`,
      [nome, `${eu}@vitrine89.local`, `9890000000${n}`, `vit89.${eu}`, AUTH[eu], await cargo(chave), nivel],
    )
  }

  const j = (o) => JSON.stringify(o)
  const porta = {
    conferir: async (codigo, versao, impressao) =>
      (await bd.query(`select public.plt_fn_modelo_conferir($1, $2, $3) as r`, [codigo, versao, impressao])).rows[0].r,
    subir: async (a, caminho, bytes, tipo) => {
      if (arquivos.has(caminho)) return false
      arquivos.set(caminho, { corpo: Buffer.from(bytes), tipo })
      // o armário de verdade tem a linha do objeto (a regra de leitura olha para ela)
      await bd.query(`insert into storage.objects (bucket_id, name) values ($1, $2)`, [a === 'foto' ? 'plt-imagens' : 'plt-modelos', caminho])
      return true
    },
    apagar: async (_a, caminho) => void arquivos.delete(caminho),
    receber: async (linha) => (await bd.query(`select public.plt_fn_modelo_receber($1::jsonb) as r`, [j(linha)])).rows[0].r,
  }
  const enviar = (p) => P.receberPacote(porta, p, Buffer.byteLength(j(p)), { origem: 'factory', chaveId: null })

  // 1 · a carga inicial (os 69 rascunhos)
  let pacotes
  try {
    pacotes = await CARGA.montarPacotesDaCarga(process.env.ANEXOS_88 ?? CARGA.ANEXOS_PADRAO)
  } catch {
    pacotes = []
  }
  await CARGA.rodarCarga(porta, pacotes)

  // 1b · a carga do 3D dos 5 (o roteiro de verdade, pela porta do banco local)
  try {
    const formas = await CARGA3D.lerFormas(process.env.ANEXOS_89 ?? CARGA3D.ANEXOS_PADRAO)
    const portaCarga = {
      versaoDaCarga: async (codigo) => (await bd.query(`select public.plt_fn_modelo_carga3d_versao($1) as r`, [codigo])).rows[0].r,
      subir: porta.subir,
      apagar: porta.apagar,
      porForma: async (codigo, caminho) => (await bd.query(`select public.plt_fn_modelo_carga3d_gravar($1, $2) as r`, [codigo, caminho])).rows[0].r,
    }
    const r3d = await CARGA3D.rodarCarga3d(portaCarga, formas)
    console.log(`  carga do 3D: ${r3d.gravadas} gravadas, ${r3d.recusadas.length} recusadas ${JSON.stringify(r3d.recusadas)}`)
  } catch (e) {
    console.log(`  carga do 3D: sem os anexos (${e.message})`)
  }

  // 2 · o exemplo: a 1ª exportação do FACTORY (esperando aprovação, sem aprovada)
  const exemplo = JSON.parse(await readFile(path.join(RAIZ, 'scripts/produtos/exemplo-pacote-v1.json'), 'utf8'))
  await enviar(exemplo)

  // 3 · um modelo aprovado com a versão nova esperando (a comparação) e um recusado
  const base = (codigo, nome, versao, mexer = (p) => p) =>
    mexer({ ...JSON.parse(j(exemplo)), forma3d: null, modelo: { ...exemplo.modelo, codigo, nome, linha: 'DOMOBY/Balcões', versao } })
  await enviar(base('add64211', 'Balcão 2PT', 1))
  const id1 = (await bd.query(`select id from public.plt_modelo_versoes where codigo_recebido = 'add64211' and versao = 1`)).rows[0].id
  await bd.query(`select set_config('request.jwt.claim.sub', $1, false)`, [AUTH.adm])
  await bd.query(`select public.plt_fn_modelo_aprovar($1)`, [id1])
  await enviar(base('add64211', 'Balcão 2PT', 2, (p) => {
    p.peso_kg = 31.2
    p.pecas[0].comprimento_mm = 1700
    p.ferragens[0].qtd = 8
    return p
  }))
  await enviar(base('f2c96130', 'Balcão 3PT 120x86x42', 1))
  const id3 = (await bd.query(`select id from public.plt_modelo_versoes where codigo_recebido = 'f2c96130' and versao = 1`)).rows[0].id
  await bd.query(`select public.plt_fn_modelo_recusar($1, 'A porta do meio está 2 mm maior que o vão.')`, [id3])
  await bd.query(`select set_config('request.jwt.claim.sub', '', false)`)

  // 4 · móveis do Tiny de mentira: os nomes do catálogo, em duas cores (e alguns que não têm modelo)
  const nomes = pacotes.length ? pacotes.map((p) => p.modelo.nome.replace(/\s+\d+x\d+(x\d+)?$/, '')) : ['Balcão 2PT', 'Armário Multiuso']
  let n = 0
  for (const nome of [...nomes, 'Cantinho do café industrial', 'Penteadeira Retrô', 'Balcão caixa']) {
    for (const cor of ['Branco', 'Preto']) {
      n += 1
      await bd.query(
        `insert into public.produtos (tiny_id, codigo, descricao, classe, situacao, unidade, raw, tipo_estoque)
         values ($1, $2, $3, 'F', 'A', 'un', '{}', 'movel') on conflict (tiny_id) do nothing`,
        [9880000 + n, `V88-${n}`, `${nome} - ${cor}`],
      )
    }
  }
  // 5 · duas ligações para a aba Produtos do Tiny (uma com 3D: o Armário Multiuso; outra sem)
  await bd.query(`select set_config('request.jwt.claim.sub', $1, false)`, [AUTH.adm])
  const ligar = async (codigo, nome) => {
    const m = (await bd.query(`select id from public.plt_modelos where codigo = $1`, [codigo])).rows[0]
    const p = (await bd.query(`select tiny_id from public.produtos where descricao ilike $1 order by tiny_id limit 1`, [nome])).rows[0]
    if (m && p) await bd.query(`select public.plt_fn_modelo_ligar($1, array[$2]::bigint[])`, [m.id, p.tiny_id])
  }
  await ligar('8ed8c55b', 'Armário Multiuso%')
  await ligar('add64211', 'Balcão 2PT%')
  await bd.query(`select set_config('request.jwt.claim.sub', '', false)`)
  await bd.exec(`grant usage on schema storage to authenticated`)
  return bd
}

export function bancoLocal() {
  return {
    name: 'banco-local-da-vitrine-89',
    configureServer(servidor) {
      const arquivos = new Map() // caminho → { corpo, tipo }
      const pronto = montar(arquivos).then((bd) => {
        servidor.config.logger.info('  banco local pronto (vitrine 89)')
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
        const eu = req.headers['x-eu'] ?? 'adm'
        const responder = (o) => {
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify(o, (_k, v) => (typeof v === 'bigint' ? Number(v) : v)))
        }
        if (u.pathname === '/contagem') return responder(contagem)
        if (u.pathname === '/quem') {
          return responder(
            await comoPessoa(eu, async (tx) =>
              (await tx.query(`select id, nome, usuario, email, nivel, permissoes_efetivas as permissoes from public.plt_usuarios where auth_user_id = $1`, [AUTH[eu]])).rows[0], null),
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
        // o armário privado: só entrega se a REGRA deixa a pessoa ler (a consulta roda como ela)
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
