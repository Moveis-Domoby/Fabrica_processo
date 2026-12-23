/**
 * O banco local da vitrine da SESSAO-83 (a partir do da 88): PGlite com o esquema e
 * TODAS as migrations. Cada chamada roda COMO QUEM ESTÁ LOGADO (papel authenticated) —
 * a aba diz quem é (?eu=adm · ?eu=ven · ?eu=ven2 · ?eu=ope, sem a permissão).
 *
 * A semente é INVENTADA (o repositório é público): clientes, telefones e documentos
 * de mentira, pedidos de sete meses dos dois vendedores pela MESMA porta da integração
 * do Tiny (fn_upsert_pedido) — o dado derivado do painel nasce pelos gatilhos de
 * verdade —, pedidos em aberto de cada situação, rotas de hoje e de ontem, entregas.
 */
import { PGlite } from '@electric-sql/pglite'
import { pg_trgm } from '@electric-sql/pglite/contrib/pg_trgm'
import { readFile, readdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { AMBIENTE, ESQUEMA_STORAGE } from '../supabase/testes/blocos/sessao-69-permissoes.mjs'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const MIGRATIONS = path.join(RAIZ, 'supabase/migrations')
const AUTH = {
  adm: '00000000-0000-0000-0000-0000000083e1',
  ven: '00000000-0000-0000-0000-0000000083e2',
  ven2: '00000000-0000-0000-0000-0000000083e3',
  ope: '00000000-0000-0000-0000-0000000083e4',
}

const NOMES = ['Ana', 'Bruna', 'Carla', 'Diego', 'Elisa', 'Fábio', 'Gisele', 'Heitor', 'Iara', 'Jonas', 'Karina', 'Lucas', 'Marta', 'Nilton',
  'Olívia', 'Paulo', 'Quésia', 'Rafael', 'Sônia', 'Tiago', 'Úrsula', 'Vítor', 'Wanda', 'Xênia', 'Yuri', 'Zélia']
const SOBRENOMES = ['Teste', 'Exemplo', 'Modelo', 'Amostra', 'Fictício', 'Inventado']
const BAIRROS = [['Tirol', 'Natal'], ['Lagoa Nova', 'Natal'], ['Ponta Negra', 'Natal'], ['Alecrim', 'Natal'], ['Capim Macio', 'Natal'],
  ['Nova Parnamirim', 'Parnamirim'], ['Cajupiranga', 'Parnamirim'], ['Centro', 'Macaíba'], ['Pajuçara', 'Natal'], ['Neópolis', 'Natal']]
const MOVEIS = [
  ['V83-01', 'Estante 5 nichos - Branca - 60 x 182 x 30', 429, 'movel'],
  ['V83-02', 'Mesa de escritório - Preta - 120 x 75 x 60', 649, 'movel'],
  ['V83-03', 'Armário multiuso 2 portas - Branco - 80 x 182 x 40', 899, 'movel'],
  ['V83-04', 'Mesa de cabeceira - Freijó - 40 x 55 x 32', 249, 'movel'],
  ['V83-05', 'Penteadeira com espelho - Branca - 90 x 140 x 40', 1149, 'movel'],
  ['V83-06', 'Rack para TV - Preto - 160 x 55 x 40', 799, 'movel'],
  ['V83-07', 'Lâmpada de LED (acessório)', 35, 'insumo'],
  ['V83-08', 'Fechadura com chave (acessório)', 45, 'insumo'],
]

// um sorteio que dá sempre o mesmo resultado (a vitrine é a mesma toda vez)
let semente = 83
const sorte = () => {
  semente = (semente * 1103515245 + 12345) % 2147483648
  return semente / 2147483648
}
const um = (lista) => lista[Math.floor(sorte() * lista.length)]

async function montar() {
  const bd = new PGlite({ extensions: { pg_trgm } })
  await bd.exec(AMBIENTE)
  await bd.exec(ESQUEMA_STORAGE)
  await bd.exec(await readFile(path.join(RAIZ, '_docs/Supabase-fabrica/supabase-fabrica-schema.sql'), 'utf8'))
  for (const f of (await readdir(MIGRATIONS)).filter((x) => x.endsWith('.sql')).sort()) {
    await bd.exec(await readFile(path.join(MIGRATIONS, f), 'utf8'))
  }
  const q1 = async (sql, p) => (await bd.query(sql, p)).rows[0]
  const cargo = async (chave) => (await q1(`select id from public.plt_cargos where tipo = 'cargo' and chave = $1`, [chave])).id
  for (const [eu, nome, chave, nivel, n, codigo] of [
    ['adm', 'Wellington (vitrine)', 'admin', 'admin', 1, null],
    ['ven', 'Ana Vendedora (vitrine)', 'vendedor', 'administrativo', 2, '7001'],
    ['ven2', 'Bruno Vendedor (vitrine)', 'vendedor', 'administrativo', 3, '7002'],
    ['ope', 'Operador sem o painel (vitrine)', 'operador_producao', 'operador', 4, null],
  ]) {
    await bd.query(
      `insert into public.plt_usuarios (nome, email, cpf, usuario, auth_user_id, cargo_id, nivel, senha_padrao, vendedor_tiny_id)
       values ($1, $2, $3, $4, $5, $6, $7, false, $8)`,
      [nome, `${eu}@vitrine83.local`, `9830000000${n}`, `vit83.${eu}`, AUTH[eu], await cargo(chave), nivel, codigo],
    )
  }
  await bd.exec(`update public.plt_setores set qualidade_envio_tipos = '{}', qualidade_recebimento_tipos = '{}' where codigo in ('aguardo', 'rotas', 'pcp');
                 insert into public.plt_caminhoes (nome, placa) values ('Baú da vitrine', 'VIT83A1');`)
  for (const [i, [codigo, descricao, , tipo]] of MOVEIS.entries()) {
    await bd.query(`insert into public.produtos (tiny_id, codigo, descricao, classe, situacao, unidade, raw, tipo_estoque)
                    values ($1, $2, $3, 'F', 'A', 'un', '{}', $4) on conflict (tiny_id) do nothing`, [9830100 + i, codigo, descricao, tipo])
  }
  const CAM = (await q1(`select id from public.plt_caminhoes where placa = 'VIT83A1'`)).id
  const AGU = (await q1(`select id from public.plt_setores where codigo = 'aguardo'`)).id
  const HOJE = (await q1(`select ((now() at time zone 'America/Fortaleza')::date)::text as d`)).d
  const dia = async (n) => (await q1(`select ($1::date + $2::int)::text as d`, [HOJE, n])).d
  const brasil = (iso) => iso.split('-').reverse().join('/')

  // os clientes (inventados)
  const clientes = []
  for (let k = 0; k < 90; k += 1) {
    const [bairro, cidade] = um(BAIRROS)
    clientes.push({
      nome: `${NOMES[k % NOMES.length]} ${SOBRENOMES[Math.floor(k / NOMES.length) % SOBRENOMES.length]}`,
      cpf: k % 3 === 0 ? '' : `000.${String(100 + k).padStart(3, '0')}.000-${String(k % 100).padStart(2, '0')}`,
      fone: `(84) 90000-${String(1000 + k).padStart(4, '0')}`,
      bairro, cidade,
    })
  }
  let seq = 0
  const pedido = async ({ vendedor, cli, data, prevista = null, situacao = 'Entregue', marcadores = [], itens, transportador = 'Entrega própria', pronto = false }) => {
    seq += 1
    const total = itens.reduce((s, [m, q]) => s + MOVEIS[m][2] * q, 0)
    const p = {
      id: String(8300000 + seq), numero: String(20000 + seq), data_pedido: brasil(data), data_prevista: prevista ? brasil(prevista) : '',
      situacao, total_produtos: total.toFixed(2), total_pedido: total.toFixed(2), valor_frete: '0.00',
      forma_pagamento: 'pix', meio_pagamento: '', forma_envio: 'X', parcelas: [], marcadores: [],
      obs: '', obs_interna: '', nome_vendedor: 'V', id_vendedor: vendedor, codigo_rastreamento: '', url_rastreamento: '',
      nome_transportador: transportador,
      cliente: { codigo: '', nome: cli.nome, nome_fantasia: '', tipo_pessoa: 'F', cpf_cnpj: cli.cpf, ie: '', rg: '',
                 endereco: 'Rua da Vitrine', numero: '83', complemento: '', bairro: cli.bairro, cep: '59000-000', cidade: cli.cidade, uf: 'RN', fone: cli.fone, email: '' },
      itens: itens.map(([m, q]) => ({ item: { id_produto: '', codigo: MOVEIS[m][0], descricao: MOVEIS[m][1], unidade: 'UN', quantidade: `${q}.00`, valor_unitario: MOVEIS[m][2].toFixed(2) } })),
    }
    const pid = (await q1(`select public.fn_upsert_pedido(p => $1::jsonb, p_tipo => 'inclusao_pedido', p_tiny_id => $2, p_origem => 'webhook')::int as id`,
      [JSON.stringify(p), Number(p.id)])).id
    await bd.exec('set constraints all immediate')
    if (marcadores.length) await bd.query(`update public.pedidos set marcadores = $1 where id = $2`, [marcadores, pid])
    const card = (await q1(`select id from public.plt_cards where pedido_id = $1 and tipo = 'pedido'`, [pid]))?.id
    if (pronto && card) {
      let u = 0
      for (const [m, q] of itens) {
        for (let k = 0; k < q; k += 1) {
          u += 1
          const unidade = (await q1(`insert into public.plt_cards (tipo, pedido_id, card_pai_id, item_seq, item_codigo, item_descricao, indice_unidade, total_unidades)
                                     values ('unidade', $1, $2, 1, $3, $4, $5, $6) returning id`, [pid, card, MOVEIS[m][0], MOVEIS[m][1], u, 99])).id
          await bd.query(`insert into public.plt_eventos (card_id, tipo, setor_destino_id, origem) values ($1, 'card_criado', $2, 'api')`, [unidade, AGU])
        }
      }
    }
    return { pid, card }
  }
  const itensAoAcaso = () => {
    const n = sorte() < 0.7 ? 1 : 2
    return Array.from({ length: n }, () => [Math.floor(sorte() * (sorte() < 0.15 ? 8 : 6)), sorte() < 0.8 ? 1 : 2])
  }

  // sete meses de vendas dos dois vendedores (+ a fábrica, que não é de ninguém)
  for (let d = -210; d <= -1; d += 1) {
    const data = await dia(d)
    for (const [vendedor, chance] of [['7001', 0.55], ['7002', 0.4], ['0', 0.08]]) {
      if (sorte() > chance) continue
      const cli = vendedor === '7001' ? clientes[Math.floor(sorte() * 60)] : vendedor === '7002' ? clientes[30 + Math.floor(sorte() * 60)] : um(clientes)
      const r = sorte()
      const ped = await pedido({ vendedor, cli, data, prevista: await dia(d + 10), itens: itensAoAcaso(),
        situacao: r < 0.05 ? 'Cancelado' : 'Entregue', marcadores: r > 0.97 ? ['Devolvido'] : [] })
      // a entrega registrada (o registro começa em 19/10)
      if (r >= 0.05 && ped.card && d + 12 < 0) {
        const entregue = await dia(d + (sorte() < 0.75 ? 8 : 14))
        if (entregue >= '2026-10-19') {
          await bd.query(`update public.plt_cards set entrega_em = ($1::date + time '15:00') at time zone 'America/Fortaleza' where id = $2`, [entregue, ped.card])
        }
      }
    }
  }

  // os pedidos em aberto da Ana: um de cada situação
  const prog = (card, d, rota = 1) => bd.query(`insert into public.plt_programacoes (card_id, data_entrega, caminhao_id, rota) values ($1, $2, $3, $4)`, [card, d, CAM, rota])
  await bd.query(`insert into public.plt_rotas_saida (data_entrega, caminhao_id, rota, sai_as) values ($1, $2, 1, '09:30')`, [HOJE, CAM])
  const viva = (o) => pedido({ vendedor: '7001', situacao: 'Preparando envio', ...o })
  await viva({ cli: clientes[1], data: await dia(-25), prevista: await dia(-16), itens: [[1, 1]] })
  await viva({ cli: clientes[2], data: await dia(-20), prevista: await dia(-13), itens: [[2, 1]], pronto: true })
  const rOntem = await viva({ cli: clientes[4], data: await dia(-15), prevista: await dia(-6), itens: [[4, 1]], pronto: true })
  await prog(rOntem.card, await dia(-1))
  await viva({ cli: clientes[5], data: await dia(-12), prevista: await dia(-5), itens: [[0, 1], [3, 1]] })
  const s1 = await viva({ cli: clientes[7], data: await dia(-9), prevista: HOJE, itens: [[1, 1]] })
  await prog(s1.card, HOJE)
  const s2 = await viva({ cli: clientes[8], data: await dia(-9), prevista: HOJE, itens: [[0, 1]], pronto: true })
  await prog(s2.card, HOJE)
  await viva({ cli: clientes[10], data: await dia(-7), prevista: HOJE, itens: [[0, 1]], pronto: true })
  await viva({ cli: clientes[11], data: await dia(-7), prevista: HOJE, itens: [[5, 1]] })
  await viva({ cli: clientes[13], data: await dia(-5), prevista: await dia(1), itens: [[2, 1], [3, 2]] })
  const f1 = await viva({ cli: clientes[14], data: await dia(-5), prevista: await dia(3), itens: [[1, 1]], pronto: true })
  await prog(f1.card, await dia(2), 2)
  // o ajuste de 23/12: previsto para hoje, o caminhão só amanhã (e 1 de 2 peças ainda na fábrica)
  const c1 = await viva({ cli: clientes[22], data: await dia(-8), prevista: HOJE, itens: [[0, 1], [2, 1]] })
  await prog(c1.card, await dia(1))
  // previsto para daqui a 2 dias, o caminhão só daqui a 4
  const c2 = await viva({ cli: clientes[23], data: await dia(-6), prevista: await dia(2), itens: [[3, 1]], pronto: true })
  await prog(c2.card, await dia(4))
  await viva({ cli: clientes[16], data: await dia(-4), prevista: await dia(-2), itens: [[3, 1]], transportador: 'Retirada na loja', pronto: true })
  await viva({ cli: clientes[17], data: await dia(-3), prevista: await dia(5), itens: [[4, 1]], transportador: 'Retirada na loja' })
  await viva({ cli: clientes[19], data: await dia(-2), itens: [[2, 2]] })
  const ne = await viva({ cli: clientes[20], data: await dia(-10), prevista: await dia(4), itens: [[5, 1]], pronto: true })
  await bd.query(`insert into public.plt_eventos (card_id, tipo, origem, observacao, dados)
                  values ($1, 'entrega_nao_realizada', 'interface', 'Cliente ausente', jsonb_build_object('motivo', 'Cliente ausente', 'data_combinada', $2::text))`,
    [ne.card, await dia(4)])
  // e um do Bruno (a Ana nunca vê)
  await pedido({ vendedor: '7002', situacao: 'Preparando envio', cli: clientes[80], data: await dia(-3), prevista: await dia(2), itens: [[1, 1]] })
  await bd.exec(`analyze`)
  return bd
}

export function bancoLocal() {
  return {
    name: 'banco-local-da-vitrine-83',
    configureServer(servidor) {
      const pronto = montar().then((bd) => {
        servidor.config.logger.info('  banco local pronto (vitrine 83)')
        return bd
      })
      const contagem = { rpc: {} }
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
        res.writeHead(404).end()
      })
    },
  }
}
