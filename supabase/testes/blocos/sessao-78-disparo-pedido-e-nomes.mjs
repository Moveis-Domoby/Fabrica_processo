/**
 * SESSAO-78 · As variáveis com o último pedido do cliente e a correção do nome.
 *
 * Prova: a atualização roda duas vezes e nenhuma linha que existia muda; o
 * último pedido é o mais recente em QUALQUER situação (Cancelado também), com
 * desempate pelo número; o telefone casa com e sem o 9º dígito e com o 55;
 * membro sem pedido volta com tudo nulo; quem não tem o Comercial é negado;
 * corrigir o nome grava NO MEMBRO (o cadastro do cliente não muda), registra o
 * evento e trava no disparo, na lista encerrada e no membro já enviado; e o
 * ensaio ×100 da busca para uma lista de 500 membros. Tudo desfeito no fim.
 */
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { VARREDURA } from './sessao-69-permissoes.mjs'

export default async function blocoDisparoPedidoENomes({ bd, conferir, velocidade, titulo, MIGRATIONS }) {
  titulo('SESSAO-78 · disparo: último pedido do cliente e o nome do membro')
  const linhas = async (sql) => (await bd.query(sql)).rows
  const um = async (sql) => (await linhas(sql))[0]
  const COMERCIAL = '00000000-0000-0000-0000-0000007807a2'
  const FABRICA = '00000000-0000-0000-0000-0000007807a3'
  const LISTA = '00000000-0000-0000-0000-000000780001'
  const OUTRA = '00000000-0000-0000-0000-000000780002'
  const membro = (n) => `00000000-0000-0000-0078-${String(n).padStart(12, '0')}`

  async function comoLogado(auth, sql) {
    await bd.exec('savepoint s78')
    try {
      await bd.exec(`select set_config('request.jwt.claim.sub', '${auth}', true)`)
      await bd.exec('set local role authenticated')
      const r = await linhas(sql)
      await bd.exec('reset role')
      await bd.exec('release savepoint s78')
      return { linhas: r, erro: null }
    } catch (e) {
      await bd.exec('rollback to savepoint s78')
      return { linhas: [], erro: e.message }
    } finally {
      await bd.exec(`select set_config('request.jwt.claim.sub', '', true)`)
    }
  }

  await bd.exec('begin')
  try {
    await bd.exec(`
      insert into public.plt_usuarios (nome, email, cpf, usuario, papel, auth_user_id, modulos) values
        ('Disparo78 Comercial', 'disparo78.comercial@teste.com', '978.852.741-22', 'disparo78.comercial', 'operador', '${COMERCIAL}', '{comercial}'),
        ('Disparo78 Fabrica', 'disparo78.fabrica@teste.com', '978.246.813-33', 'disparo78.fabrica', 'operador', '${FABRICA}', '{fabrica}');
      insert into public.clientes (nome, fone, raw) values
        ('Cliente S78 Com Nove', '(74) 99933-4788', '{}'::jsonb),
        ('Cliente S78 Cancelado', '(84) 98111-2233', '{}'::jsonb),
        ('Cliente S78 Sem Nove', '(84) 9888-7766', '{}'::jsonb);
      -- origem backfill: o pedido de teste não vira card
      insert into public.pedidos (numero, cliente_id, situacao, data_pedido, data_prevista, total_pedido, origem, raw) values
        (978001, (select id from public.clientes where nome = 'Cliente S78 Com Nove'), 'Entregue', '2026-05-01', null, 100.00, 'backfill',
         '{"cliente": {"nome": "Cliente S78 Com Nove"}, "itens": [{"item": {"descricao": "Banco S78"}}]}'::jsonb),
        (978002, (select id from public.clientes where nome = 'Cliente S78 Com Nove'), 'Cancelado', '2026-07-22', null, 50.00, 'backfill',
         '{"cliente": {"nome": "Cliente S78 Com Nove"}, "itens": []}'::jsonb),
        (978003, (select id from public.clientes where nome = 'Cliente S78 Com Nove'), 'Entregue', '2026-07-22', '2026-07-25', 600.00, 'backfill',
         '{"cliente": {"nome": "Cliente S78 Com Nove"}, "itens": [{"item": {"descricao": "Mesa S78"}}, {"item": {"descricao": "Cadeira S78"}}, {"item": {"descricao": "Cadeira S78"}}]}'::jsonb),
        (978009, (select id from public.clientes where nome = 'Cliente S78 Cancelado'), 'Entregue', '2026-06-01', '2026-06-10', 300.00, 'backfill',
         '{"cliente": {"nome": "Cliente S78 Cancelado"}, "itens": []}'::jsonb),
        (978010, (select id from public.clientes where nome = 'Cliente S78 Cancelado'), 'Cancelado', '2026-08-01', null, 900.00, 'backfill',
         '{"cliente": {"nome": "Cliente S78 Cancelado"}, "itens": []}'::jsonb),
        (978020, (select id from public.clientes where nome = 'Cliente S78 Sem Nove'), 'Preparando envio', '2026-09-01', '2026-09-30', 1234.50, 'backfill',
         '{"cliente": {"nome": "Cliente S78 Sem Nove"}, "itens": []}'::jsonb);
      insert into public.listas_disparo (id, nome) values ('${LISTA}', 'TESTE 78'), ('${OUTRA}', 'TESTE 78 disparando');
      insert into public.listas_disparo_membros (id, lista_id, telefone, nome_cliente, status) values
        ('${membro(1)}', '${LISTA}', '74999334788', 'Com Nove', 'aguardando_envio'),
        ('${membro(2)}', '${LISTA}', '7499334788', 'Sem o nove na lista', 'aguardando_envio'),
        ('${membro(3)}', '${LISTA}', '5574999334788', 'Com o 55', 'aguardando_envio'),
        ('${membro(4)}', '${LISTA}', '84981112233', '123', 'aguardando_envio'),
        ('${membro(5)}', '${LISTA}', '84998887766', 'Nove a mais na lista', 'aguardando_envio'),
        ('${membro(6)}', '${LISTA}', '11900000000', 'Sem pedido', 'aguardando_envio'),
        ('${membro(7)}', '${LISTA}', '11911111111', 'Já enviado', 'aguardando_resposta'),
        ('${membro(8)}', '${OUTRA}', '11922222222', 'Na lista disparando', 'aguardando_envio');`)
    // a Supabase dá às tabelas o acesso de quem está logado; o banco de teste não
    await bd.exec(`grant select, update, insert on public.listas_disparo, public.listas_disparo_membros, public.listas_disparo_eventos to authenticated`)

    const foto = `select md5(coalesce((select string_agg(l::text, '|' order by l.id) from public.listas_disparo l), '')
      || coalesce((select string_agg(m::text, '|' order by m.id) from public.listas_disparo_membros m), '')
      || coalesce((select string_agg(p.numero::text || p.situacao, '|' order by p.id) from public.pedidos p), '')) as f`
    const antes = (await um(foto)).f
    const migration = await readFile(path.join(MIGRATIONS, '20261210100000_plt_disparo_pedido_e_nomes.sql'), 'utf8')
    await bd.exec(migration)
    await bd.exec(migration)
    conferir((await um(foto)).f === antes, 'a atualização roda de novo (2×) e nenhuma linha que existia muda')

    const pedidos = await linhas(
      `select membro_id, numero, situacao, data_pedido::text as data_pedido, data_prevista::text as data_prevista,
              total_pedido::text as total_pedido, itens
         from public.plt_fn_disparo_pedidos('${LISTA}') order by membro_id`,
    )
    const de = (n) => pedidos.find((p) => p.membro_id === membro(n))
    conferir(pedidos.length === 7, `a lista inteira numa leitura só: um por membro (${pedidos.length})`)
    conferir(
      de(1).numero === 978003 && de(1).situacao === 'Entregue' && de(1).data_pedido === '2026-07-22' &&
        de(1).data_prevista === '2026-07-25' && Number(de(1).total_pedido) === 600,
      'o último pedido: o mais recente; no mesmo dia, o de número maior',
    )
    conferir(JSON.stringify(de(1).itens) === JSON.stringify(['Mesa S78', 'Cadeira S78', 'Cadeira S78']), 'os nomes dos itens do pedido')
    conferir(de(2).numero === 978003 && de(3).numero === 978003, 'o telefone da lista sem o 9 e com o 55 acha o mesmo pedido')
    conferir(de(4).numero === 978010 && de(4).situacao === 'Cancelado', 'o último pedido vale em qualquer situação (Cancelado também)')
    conferir(de(5).numero === 978020, 'o 9 a mais na lista acha o cadastro antigo, sem o 9')
    conferir(de(6).numero === null && de(6).situacao === null, 'membro sem pedido: tudo nulo')
    const so = await linhas(`select numero from public.plt_fn_disparo_pedidos('${LISTA}', '${membro(4)}')`)
    conferir(so.length === 1 && so[0].numero === 978010, 'o envio lê só o membro dele')

    const comercial = await comoLogado(COMERCIAL, `select numero from public.plt_fn_disparo_pedidos('${LISTA}')`)
    conferir(comercial.erro === null && comercial.linhas.length === 7, `quem tem o Comercial lê ${comercial.erro ?? ''}`)
    const fabrica = await comoLogado(FABRICA, `select numero from public.plt_fn_disparo_pedidos('${LISTA}')`)
    conferir(/acesso ao módulo Comercial/.test(fabrica.erro ?? ''), 'quem não tem o Comercial é negado')

    // corrigir o nome
    const nomeDoCadastro = (await um(`select nome from public.clientes where nome = 'Cliente S78 Cancelado'`)).nome
    const corrigiu = await comoLogado(COMERCIAL, `select public.plt_fn_disparo_corrigir_nome('${membro(4)}', '  Maria   da Silva ') as n`)
    conferir(corrigiu.linhas[0]?.n === 'Maria da Silva', `quem tem o Comercial corrige o nome ${corrigiu.erro ?? ''}`)
    conferir((await um(`select nome_cliente from public.listas_disparo_membros where id = '${membro(4)}'`)).nome_cliente === 'Maria da Silva', 'o nome é gravado no membro da lista')
    conferir((await um(`select nome from public.clientes where nome = 'Cliente S78 Cancelado'`))?.nome === nomeDoCadastro, 'o cadastro do cliente não muda')
    const ev = await um(`select tipo_evento::text as t, descricao, lista_id from public.listas_disparo_eventos where membro_id = '${membro(4)}'`)
    conferir(ev?.t === 'nome_corrigido' && ev.descricao === "Nome de '123' corrigido para 'Maria da Silva'." && ev.lista_id === LISTA, 'o histórico da lista e do membro registra a correção')
    const igual = await comoLogado(COMERCIAL, `select public.plt_fn_disparo_corrigir_nome('${membro(4)}', 'Maria da Silva') as n`)
    conferir(igual.erro === null && Number((await um(`select count(*) as n from public.listas_disparo_eventos where membro_id = '${membro(4)}'`)).n) === 1, 'o mesmo nome de novo não gera outro evento')

    const recusas = [
      [membro(7), 'Novo', /já recebeu a mensagem/, 'o membro já enviado'],
      [membro(1), '   ', /Escreva o nome/, 'o nome vazio'],
    ]
    await bd.exec(`update public.listas_disparo set status = 'disparando' where id = '${OUTRA}'`)
    recusas.push([membro(8), 'Novo', /Pare o disparo/, 'a lista disparando'])
    for (const [id, nome, msg, oque] of recusas) {
      const r = await comoLogado(COMERCIAL, `select public.plt_fn_disparo_corrigir_nome('${id}', '${nome}')`)
      conferir(msg.test(r.erro ?? ''), `não corrige ${oque}`)
    }
    await bd.exec(`update public.listas_disparo set status = 'encerrada' where id = '${OUTRA}'`)
    const encerrada = await comoLogado(COMERCIAL, `select public.plt_fn_disparo_corrigir_nome('${membro(8)}', 'Novo')`)
    conferir(/Pare o disparo/.test(encerrada.erro ?? ''), 'não corrige na lista encerrada')
    const semModulo = await comoLogado(FABRICA, `select public.plt_fn_disparo_corrigir_nome('${membro(1)}', 'Novo')`)
    conferir(/não está mais na lista/.test(semModulo.erro ?? ''), 'quem não tem o Comercial não enxerga o membro')
    conferir((await linhas(VARREDURA)).length === 0, 'nenhuma função de regra sem permissão (a varredura segue em zero)')

    // ×100: ~6.000 vendas em produção → 600.000; uma lista de 500 membros
    const inicio = Date.now()
    await bd.exec(`
      set local session_replication_role = replica;
      insert into public.pedidos (numero, situacao, data_pedido, data_prevista, total_pedido, origem)
        select 5000000 + i, case when i % 7 = 0 then 'Cancelado' else 'Entregue' end,
               date '2020-01-01' + (i % 2500), date '2020-01-10' + (i % 2500), 100 + i % 900, 'backfill'
          from generate_series(1, 600000) i;
      insert into public.plt_comercial_vendas (pedido_id, id, numero_pedido, telefone_normalizado, data_compra, item_nomes)
        select p.id, md5('s78:' || p.numero)::uuid, p.numero::varchar,
               '84' || (900000000 + (p.numero - 5000000) % 430000), p.data_pedido::timestamp at time zone 'America/Sao_Paulo',
               array['Item ' || (p.numero % 50)]
          from public.pedidos p where p.numero > 5000000;
      set local session_replication_role = origin;
      insert into public.listas_disparo (id, nome) values ('00000000-0000-0000-0000-000000780500', 'L500');
      insert into public.listas_disparo_membros (lista_id, telefone, nome_cliente)
        select '00000000-0000-0000-0000-000000780500', case when i % 2 = 0 then '84' || (900000000 + i * 800) else '84' || (80000000 + i * 800) end, 'C' || i
          from generate_series(1, 500) i;
      analyze public.pedidos; analyze public.plt_comercial_vendas; analyze public.listas_disparo_membros;`)
    console.log(`  (montagem ×100 em ${Math.round((Date.now() - inicio) / 1000)} s)`)
    const sql = `select * from public.plt_fn_disparo_pedidos('00000000-0000-0000-0000-000000780500')`
    const achados = (await linhas(`select count(numero) as n from (${sql}) x`))[0].n
    conferir(Number(achados) > 0, `a lista de 500 acha pedidos (${achados})`)
    // o plano de DENTRO da função (a chamada em si é uma caixa preta no EXPLAIN)
    const dentro = `with membros as (
        select m.id, case when length(d.digitos) > 11 and d.digitos like '55%' then substring(d.digitos from 3) else d.digitos end as fone
          from public.listas_disparo_membros m
          cross join lateral (select regexp_replace(coalesce(m.telefone, ''), '\\D', '', 'g') as digitos) d
         where m.lista_id = '00000000-0000-0000-0000-000000780500'),
      formas as (select mb.id, case when length(mb.fone) = 11 and substr(mb.fone, 3, 1) = '9' then array[mb.fone, left(mb.fone, 2) || substr(mb.fone, 4)]
                                    when length(mb.fone) = 10 and substr(mb.fone, 3, 1) in ('6','7','8','9') then array[mb.fone, left(mb.fone, 2) || '9' || substr(mb.fone, 3)]
                                    when mb.fone <> '' then array[mb.fone] else array[]::text[] end as fones from membros mb)
      select f.id, u.* from formas f left join lateral (
        select p.numero, p.situacao, p.data_pedido, p.data_prevista, p.total_pedido, v.item_nomes
          from public.plt_comercial_vendas v join public.pedidos p on p.id = v.pedido_id
         where v.telefone_normalizado = any (f.fones)
         order by v.data_compra desc nulls last, p.numero desc limit 1) u on true`
    await bd.query(dentro)
    const plano = (await linhas(`explain (analyze, buffers) ${dentro}`)).map((l) => l['QUERY PLAN']).join('\n')
    const ms = velocidade.tempoDoPlano(plano)
    await bd.query(sql)
    const t0 = velocidade.agora()
    await bd.query(sql)
    const chamada = velocidade.agora() - t0
    console.log(`  ⏱️  o último pedido de 500 membros: ${ms} ms no plano, ${chamada.toFixed(1)} ms a chamada inteira, com 600.000 vendas`)
    // SESSAO-102: o índice (funcionamento) e o teto (velocidade) em conferências separadas
    conferir(/plt_comercial_vendas_disparo_idx/.test(plano) && !/Seq Scan on plt_comercial_vendas/.test(plano), 'o último pedido de 500 membros: pelo índice')
    await velocidade('o último pedido de 500 membros: ≤ 50 ms', async (n) => (n === 1 ? ms
      : velocidade.tempoDoPlano(await linhas(`explain (analyze, buffers) ${dentro}`))), (t) => t <= 50)
  } finally {
    await bd.exec('rollback')
  }
}
