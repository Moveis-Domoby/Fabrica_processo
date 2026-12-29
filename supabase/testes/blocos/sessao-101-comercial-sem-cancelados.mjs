/**
 * SESSAO-101 · O Comercial sem cancelados nem devolvidos.
 *
 * Prova, num banco de teste e numa transação desfeita no fim (nada fica):
 *   1. a atualização roda duas vezes; a conferência da tela pronta, a da conta do
 *      "Menos comprados" e a do Painel do vendedor dão 0; o Painel do vendedor dá o
 *      MESMO resultado com a regra única; a maquinaria é privada; as portas novas são
 *      de quem está logado, nunca do visitante; quem não tem o Comercial é recusado;
 *   2. a bateria com pedidos inventados: cancelar, devolver, voltar atrás, os dois
 *      juntos (conta como cancelado), excluir no Tiny, trocar item de pedido
 *      cancelado, cliente com a única compra cancelada — a cada passo as contas
 *      batem com a recontagem e com o que se espera (o mês desfaz só o que somou);
 *   3. vendas + cancelados + devolvidos = o total de antes, em pedidos e em valor,
 *      em três períodos; o Dashboard (período em instantes) e o Painel de recompra
 *      (do mês) dão os mesmos números; os meses batem com o Painel do vendedor por
 *      estado;
 *   4. o filtro "Cancelados e devolvidos": quem só teve cancelado aparece (pedidos na
 *      vida 0), combina com período, busca e item; os filtros da vida não valem lá;
 *      os outros filtros do padrão seguem valendo;
 *   5. o histórico do cliente traz o estado de cada pedido (o de fora aparece);
 *   6. o disparo continua vendo TODOS os pedidos (as duas portas: mesmo corpo e o
 *      cancelado aparece nelas);
 *   7. à prova de falha: com a tela pronta quebrada de propósito, mudar a situação
 *      grava o pedido assim mesmo; ele fica pendente e a próxima gravação refaz;
 *   8. a conta da 99: o item de pedido cancelado sai; Catálogo + Fora = a porta antiga.
 */
import { readFile } from 'node:fs/promises'
import path from 'node:path'

const MINHA = '20261229100000_plt_101_comercial_sem_cancelados.sql'

export default async function blocoComercialSemCancelados({ bd, conferir, titulo, MIGRATIONS }) {
  const um = async (sql) => (await bd.query(sql)).rows[0]
  const linhas = async (sql) => (await bd.query(sql)).rows
  const zerado = (rs) => rs.every((r) => Number(r.d) === 0)

  titulo('SESSAO-101 · a atualização reaplica por cima, duas vezes (E-81)')
  await bd.exec(`select set_config('request.jwt.claim.sub', '', false)`)
  const texto = await readFile(path.join(MIGRATIONS, MINHA), 'utf8')
  const DISPARO = `select md5(string_agg(p.proname || md5(replace(p.prosrc, chr(13), '')), ',' order by p.proname)) as f
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public' and p.proname in ('fn_vendas_disparo_por_telefone', 'plt_fn_disparo_pedidos', 'fn_vendas_cliente')`
  const disparoAntes = (await um(DISPARO)).f
  await bd.exec(texto)
  await bd.exec(texto)
  conferir(true, 'roda duas vezes seguidas sem erro')
  conferir(disparoAntes === (await um(DISPARO)).f, 'as duas portas do disparo e o histórico de antes (fn_vendas_cliente): corpo intocado')
  const conf = async () => [
    ...(await linhas(`select parte, diferencas as d from plt_privado.fn_comercial_conferir()`)),
    ...(await linhas(`select parte, diferencas as d from plt_privado.fn_comercial_cat_conferir()`)),
  ]
  conferir(zerado(await conf()), 'a carga: a tela pronta e a conta do "Menos comprados" batem com a recontagem', JSON.stringify(await conf()))
  const criadas = [...texto.matchAll(/create or replace (?:function|view) ([\w.]+)/gi)].map((m) => m[1].toLowerCase())
  conferir(!criadas.some((n) => /fn_vendas_disparo_por_telefone|plt_fn_disparo_pedidos|public\.fn_vendas_cliente|vendas_marketing/.test(n)),
           'não recria o disparo, o histórico antigo nem a view vendas_marketing', criadas.join(', '))
  conferir(!/alter table public\.(pedidos|clientes|pedido_itens|listas_disparo\w*|plt_vendedor_\w+)\b|(update|delete from|insert into) public\.(pedidos|clientes|pedido_itens|listas_disparo\w*|plt_vendedor_\w+)\b/i
             .test(texto.replace(/^\s*--.*$/gm, '')),
           'não muda as tabelas da integração, as listas de disparo nem as contas do Painel do vendedor')
  const marcas = await um(`select count(*)::int as n from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and p.prosrc like '%RECRIADA DEPOIS DA TROCA (SESSAO-101)%'`)
  conferir(marcas.n === 9, `as 9 portas recriadas levam a marca da troca (${marcas.n})`)

  const priv = await um(`
    select bool_or(has_function_privilege('authenticated', p.oid, 'execute')) as logado,
           bool_or(has_function_privilege('anon', p.oid, 'execute')) as anonimo
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'plt_privado' and p.proname in ('fn_estado_da_venda', 'fn_comercial_vendas_com_estado', 'fn_comercial_periodo',
           'fn_comercial_sequencia', 'fn_comercial_clientes_refazer', 'fn_comercial_refazer_pedido', 'fn_comercial_reconstruir',
           'fn_comercial_conferir', 'fn_comercial_cat_itens_de', 'fn_comercial_cat_reconstruir', 'fn_comercial_cat_conferir', 'fn_vv_de')`)
  conferir(!priv.logado && !priv.anonimo, 'a maquinaria é privada (nem logado nem visitante executa)')
  const portas = await um(`
    select has_function_privilege('authenticated', 'public.plt_fn_comercial_numeros(jsonb)', 'execute') as n_l,
           has_function_privilege('anon', 'public.plt_fn_comercial_numeros(jsonb)', 'execute') as n_a,
           has_function_privilege('authenticated', 'public.plt_fn_comercial_vendas_cliente(text[], text, text)', 'execute') as h_l,
           has_function_privilege('anon', 'public.plt_fn_comercial_vendas_cliente(text[], text, text)', 'execute') as h_a,
           (select bool_or(has_function_privilege('anon', p.oid, 'execute')) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
             where n.nspname = 'public' and p.proname in ('fn_filter_customers', 'fn_dashboard_scorecards', 'fn_dashboard_revenue_chart',
               'fn_dashboard_top_items_overall', 'fn_dashboard_items', 'fn_dashboard_purchase_frequency', 'fn_dashboard_transitions_summary',
               'fn_dashboard_transition_clients', 'fn_clientes_consolidados')) as velhas_a`)
  conferir(portas.n_l && !portas.n_a && portas.h_l && !portas.h_a && !portas.velhas_a,
           'as portas novas e as recriadas: de quem está logado, nunca do visitante', JSON.stringify(portas))
  const gat = await um(`select pg_get_triggerdef(t.oid) as d from pg_trigger t where t.tgname = 'plt_pedidos_comercial_upd'`)
  conferir(/situacao/.test(gat.d) && /marcadores/.test(gat.d), 'o gatilho dos pedidos ouve a situação e os marcadores')

  let sp = 0
  const como = (auth) => bd.exec(`select set_config('request.jwt.claim.sub', '${auth ?? ''}', false)`)
  const logado = async (auth, sql) => {
    const nome = `l101_${sp++}`
    await bd.exec(`savepoint ${nome}`)
    try {
      await como(auth)
      await bd.exec('set local role authenticated')
      const r = await um(sql)
      await bd.exec('reset role')
      await bd.exec(`release savepoint ${nome}`)
      return r
    } catch (e) {
      await bd.exec(`rollback to savepoint ${nome}`)
      await bd.exec('reset role')
      throw e
    } finally {
      await como('')
    }
  }
  const erroDe = async (auth, sql) => { try { await logado(auth, sql); return null } catch (e) { return e.message } }

  await bd.exec('begin')
  try {
    // ---------------------------------------------------------------- o cenário
    // Clientes e pedidos próprios (faixa 1010001…), em 2041 (nenhum outro bloco usa)
    await bd.exec(`
      insert into public.clientes (nome, fone, raw) values
        ('Cliente 101 A', '(84) 91010-0001', '{}'::jsonb),
        ('Cliente 101 B', '(84) 91010-0002', '{}'::jsonb),
        ('Cliente 101 C', '(84) 91010-0003', '{}'::jsonb),
        ('Cliente 101 D', '(84) 91010-0004', '{}'::jsonb),
        ('Cliente 101 E', '(84) 91010-0005', '{}'::jsonb);
      insert into public.pedidos (numero, tiny_id, cliente_id, situacao, marcadores, data_pedido, total_pedido, raw)
      select n, n * 10, (select id from public.clientes where nome = 'Cliente 101 ' || c), s, m::text[], d::date, v,
             jsonb_build_object('cliente', jsonb_build_object('nome', 'Cliente 101 ' || c),
                                'itens', jsonb_build_array(jsonb_build_object('item', jsonb_build_object(
                                  'descricao', i, 'codigo', '', 'quantidade', '1.00', 'valor_unitario', v::text))))
        from (values
          (1010001, 'A', 'Entregue',  '{}',            '2041-03-05', 100.00, 'Produto 101 X'),
          (1010002, 'A', 'Entregue',  '{}',            '2041-03-20', 200.00, 'Produto 101 Y'),
          (1010003, 'A', 'Entregue',  '{}',            '2041-04-10', 300.00, 'Produto 101 X'),
          (1010004, 'B', 'Entregue',  '{}',            '2041-03-07', 400.00, 'Produto 101 X'),
          (1010005, 'B', 'Entregue',  '{Devolvido}',   '2041-04-02', 500.00, 'Produto 101 Y'),
          (1010006, 'C', 'Cancelado', '{}',            '2041-03-15', 600.00, 'Produto 101 Z'),
          (1010007, 'D', 'Entregue',  '{}',            '2041-04-20', 700.00, 'Produto 101 X'),
          (1010008, 'D', 'Cancelado', '{" devolvido "}', '2041-04-21', 800.00, 'Produto 101 Y'),
          (1010009, 'E', 'Entregue',  '{}',            '2041-03-25', 900.00, 'Produto 101 W')
        ) as t(n, c, s, m, d, v, i);
    `)
    const pid = async (n) => Number((await um(`select id from public.pedidos where numero = ${n}`)).id)
    const estado = async (n) => (await um(`select estado from public.plt_comercial_vendas where pedido_id = ${await pid(n)}`))?.estado ?? null
    const mes = async (m) => (await um(`select coalesce((select receita::text from public.plt_comercial_mes where mes = '${m}'), '0') as r,
                                               coalesce((select pedidos from public.plt_comercial_mes where mes = '${m}'), 0) as p`))
    const cli = async (c) => await um(`select pedidos_vida as n, faturamento_vida::text as f from public.plt_comercial_clientes where nome_max = 'Cliente 101 ${c}'`)
    const ordemDe = async (n) => (await um(`select ordem_cliente as o, data_anterior::date::text as a from public.plt_comercial_vendas where pedido_id = ${await pid(n)}`))

    titulo('SESSAO-101 · a regra: venda, cancelado, devolvido (os dois juntos = cancelado)')
    const est = [await estado(1010001), await estado(1010005), await estado(1010006), await estado(1010008)]
    conferir(JSON.stringify(est) === JSON.stringify(['venda', 'devolvido', 'cancelado', 'cancelado']),
             'Entregue = venda; o marcador "Devolvido" = devolvido; Cancelado = cancelado; cancelado E devolvido = cancelado (uma vez)', JSON.stringify(est))
    const m3 = await mes('2041-03'), m4 = await mes('2041-04')
    conferir(m3.p === 4 && Number(m3.r) === 1600 && m4.p === 2 && Number(m4.r) === 1000,
             'o mês soma só as vendas (março 4 / 1600; abril 2 / 1000)', JSON.stringify([m3, m4]))
    const semVenda = await um(`select count(*)::int as n from public.plt_comercial_clientes where nome_max = 'Cliente 101 C'`)
    const linhaC = await um(`select count(*)::int as n from public.plt_comercial_vendas where nome_cliente = 'Cliente 101 C'`)
    conferir(semVenda.n === 0 && linhaC.n === 1, 'o cliente com a única compra cancelada sai da conta de clientes — e a linha da venda pronta fica')
    const b5 = await ordemDe(1010005), b4 = await ordemDe(1010004)
    conferir(b4.o === 1 && b5.o === null && b5.a === null, 'a ordem da compra e a anterior: só entre as vendas', JSON.stringify([b4, b5]))
    conferir(zerado(await conf()), 'conferências 0')

    titulo('SESSAO-101 · cancelar, voltar atrás, devolver, os dois juntos (o mês desfaz só o que somou)')
    await bd.exec(`update public.pedidos set situacao = 'Cancelado' where numero = 1010002`)
    const a2 = await mes('2041-03'), oA3 = await ordemDe(1010003), cA = await cli('A')
    conferir(a2.p === 3 && Number(a2.r) === 1400 && oA3.o === 2 && oA3.a === '2041-03-05' && cA.n === 2 && Number(cA.f) === 400,
             'cancelou: sai do mês na hora; a 3ª compra vira a 2ª, com a 1ª como anterior; a vida do cliente perde o pedido',
             JSON.stringify([a2, oA3, cA]))
    await bd.exec(`update public.pedidos set obs = 'só a observação' where numero = 1010002`)
    conferir(JSON.stringify(await mes('2041-03')) === JSON.stringify(a2), 'gravar de novo o cancelado (sem mudar nada da conta) não tira duas vezes')
    await bd.exec(`update public.pedidos set situacao = 'Cancelado', marcadores = '{Devolvido}' where numero = 1010002`)
    conferir(JSON.stringify(await mes('2041-03')) === JSON.stringify(a2) && (await estado(1010002)) === 'cancelado',
             'cancelado que ganha o "Devolvido": continua cancelado, uma vez; o mês não mexe')
    await bd.exec(`update public.pedidos set situacao = 'Entregue', marcadores = '{}' where numero = 1010002`)
    const a3 = await mes('2041-03'), oA3b = await ordemDe(1010003)
    conferir(a3.p === 4 && Number(a3.r) === 1600 && oA3b.o === 3 && (await estado(1010002)) === 'venda',
             'voltou atrás (venda → cancelado → venda): o mês volta exatamente ao de antes; a ordem também', JSON.stringify([a3, oA3b]))
    await bd.exec(`update public.pedidos set marcadores = '{Devolvido}' where numero = 1010004`)
    const a4 = await mes('2041-03')
    conferir((await estado(1010004)) === 'devolvido' && a4.p === 3 && Number(a4.r) === 1200 && (await cli('B')) == null,
             'devolveu (só o marcador mudou): sai do mês; o cliente sem nenhuma venda sai da conta de clientes', JSON.stringify(a4))
    await bd.exec(`update public.pedidos set marcadores = '{}' where numero = 1010004`)
    conferir(zerado(await conf()), 'conferências 0 depois de tudo isso', JSON.stringify(await conf()))

    titulo('SESSAO-101 · trocar item de pedido cancelado, excluir no Tiny')
    const itensAntes = await um(`select md5(string_agg(mes || item_nome || quantidade, ',' order by mes, item_nome)) as f from public.plt_comercial_itens_mes where mes like '2041-%'`)
    await bd.exec(`update public.pedidos set raw = jsonb_set(raw, '{itens}', '[{"item": {"descricao": "Produto 101 TROCADO", "codigo": "", "quantidade": "1.00", "valor_unitario": "600.00"}}]'::jsonb)
                    where numero = 1010006`)
    const itensDepois = await um(`select md5(string_agg(mes || item_nome || quantidade, ',' order by mes, item_nome)) as f from public.plt_comercial_itens_mes where mes like '2041-%'`)
    const venda6 = await um(`select item_nomes from public.plt_comercial_vendas where pedido_id = ${await pid(1010006)}`)
    const cat6 = await um(`select count(*)::int as n from public.plt_comercial_itens_venda where pedido_id = ${await pid(1010006)}`)
    conferir(itensAntes.f === itensDepois.f && venda6.item_nomes[0] === 'Produto 101 TROCADO' && cat6.n === 0,
             'trocar o item do cancelado: a venda pronta acompanha, os itens do mês e a conta do "Menos comprados" não mudam')
    await bd.exec(`insert into public.plt_pedidos_excluidos_tiny (pedido_id, tiny_id, numero, erro)
                   select id, tiny_id, numero, 'teste 101' from public.pedidos where numero = 1010009`)
    await bd.exec(`select plt_privado.fn_comercial_refazer_pedido(${await pid(1010009)})`)
    const m3x = await mes('2041-03'), sai9 = await um(`select count(*)::int as n from public.plt_comercial_vendas where pedido_id = ${await pid(1010009)}`)
    conferir(m3x.p === 3 && sai9.n === 0 && (await cli('E')) == null, 'excluído no Tiny: sai da venda pronta, do mês e dos clientes (como sempre)', JSON.stringify(m3x))
    conferir(zerado(await conf()), 'conferências 0')

    titulo('SESSAO-101 · vendas + cancelados + devolvidos = o total de antes (três períodos), Dashboard = Painel')
    const PERIODOS = [
      ['março', { dateFilter: 'specificMonth', specificMonth: '2041-03' }, '2041-03-01T00:00:00-03:00', '2041-03-31T23:59:59.999-03:00'],
      ['abril', { dateFilter: 'specificMonth', specificMonth: '2041-04' }, '2041-04-01T00:00:00-03:00', '2041-04-30T23:59:59.999-03:00'],
      ['março e abril', { dateFilter: 'custom', customDateStart: '2041-03-01T00:00:00-03:00', customDateEnd: '2041-04-30T23:59:59-03:00' },
       '2041-03-01T00:00:00-03:00', '2041-04-30T23:59:59.999-03:00'],
    ]
    const j = (o) => `'${JSON.stringify(o)}'::jsonb`
    for (const [nome, filtro, ini, fim] of PERIODOS) {
      const n = (await um(`select public.plt_fn_comercial_numeros(${j(filtro)}) as r`)).r
      const tot = await um(`select count(*)::int as p, coalesce(sum(valor_pedido), 0)::numeric as v from public.plt_comercial_vendas
                             where data_compra between '${ini}' and '${fim}' and cid is not null`)
      const pedidosOk = n.total_orders + n.fora.cancelados + n.fora.devolvidos === tot.p
      const valorOk = Number(n.total_revenue) + Number(n.fora.valor_cancelados) + Number(n.fora.valor_devolvidos) === Number(tot.v)
      conferir(pedidosOk && valorOk, `${nome}: vendas + cancelados + devolvidos = o total de antes (${tot.p} pedidos)`, JSON.stringify({ n, tot }))
      // o Dashboard manda instantes ('custom'); o Painel manda o mês: mesmos números
      const dash = (await um(`select public.plt_fn_comercial_numeros(${j({ dateFilter: 'custom', customDateStart: ini, customDateEnd: fim })}) as r`)).r
      const velha = await um(`select total_orders as o, total_revenue::numeric as r, total_clients as c, recurrents as rc from public.fn_dashboard_scorecards(${j(filtro)})`)
      conferir(dash.total_orders === n.total_orders && Number(dash.total_revenue) === Number(n.total_revenue) && dash.total_clients === n.total_clients
               && dash.recurrents === n.recurrents && velha.o === n.total_orders && Number(velha.r) === Number(n.total_revenue) && velha.c === n.total_clients,
               `${nome}: Dashboard e Painel de recompra (e a porta de sempre) dão os mesmos pedidos, faturamento, clientes e recorrentes`)
    }
    const graf = await linhas(`select month_str, revenue::numeric as r, orders from public.fn_dashboard_revenue_chart('2041-03-01T00:00:00-03:00', '2041-04-30T23:59:59.999-03:00') order by 1`)
    const grafMes = await linhas(`select month_str, revenue::numeric as r, orders from public.fn_dashboard_revenue_chart('2041-03-01T03:00:00Z', '2041-05-01T02:59:59Z') order by 1`)
    conferir(graf.length === 2 && graf[0].orders === 3 && graf[1].orders === 2 && JSON.stringify(graf) === JSON.stringify(grafMes),
             'o gráfico do faturamento conta só as vendas (o caminho pronto e o venda a venda dão o mesmo)', JSON.stringify([graf, grafMes]))
    const top = await linhas(`select item_name, quantidade from public.fn_dashboard_top_items_overall('2041-03-01T00:00:00-03:00', '2041-04-30T23:59:59.999-03:00') where item_name like 'Produto 101%' order by 1`)
    conferir(JSON.stringify(top) === JSON.stringify([{ item_name: 'Produto 101 X', quantidade: 4 }, { item_name: 'Produto 101 Y', quantidade: 1 }]),
             'os mais comprados: só os itens das vendas (Z e TROCADO, do cancelado, e o Y do devolvido ficam fora)', JSON.stringify(top))
    const vv = await linhas(`
      with c as (select mes, estado, count(*)::int as n from public.plt_comercial_vendas where mes like '2041-%' group by 1, 2),
           v as (select to_char(data, 'YYYY-MM') as mes, estado, count(*)::int as n from public.plt_vendedor_vendas where data >= '2041-01-01' group by 1, 2)
      select coalesce(c.mes, v.mes) as mes, coalesce(c.estado, v.estado) as estado, c.n as comercial, v.n as vendedor
        from c full join v on v.mes = c.mes and v.estado = c.estado where c.n is distinct from v.n`)
    conferir(vv.length === 0, 'cada mês bate com o Painel do vendedor no total de pedidos por estado', JSON.stringify(vv))
    const vvConf = await um(`select plt_privado.fn_vv_conferir()::text as t`)
    conferir(!/[1-9]/.test(vvConf.t.replace(/"[^"]*":/g, '')), 'o Painel do vendedor com a regra única: a conferência dele dá 0', vvConf.t)

    titulo('SESSAO-101 · o filtro "Cancelados e devolvidos" do Painel de recompra')
    const fora = (f) => linhas(`select nome_cliente, quantidade_pedidos as q, faturamento_total::numeric as f, pedidos_vida as vida,
                                       data_primeira_compra, is_recorrente, total_count from public.fn_filter_customers(${j({ situacao: 'fora', ...f })}, 50, 0)
                                 where nome_cliente like 'Cliente 101%' order by nome_cliente`)
    const f1 = await fora({ dateFilter: 'custom', customDateStart: '2041-03-01T00:00:00-03:00', customDateEnd: '2041-04-30T23:59:59-03:00' })
    conferir(JSON.stringify(f1.map((r) => [r.nome_cliente, r.q, r.vida])) === JSON.stringify([['Cliente 101 B', 1, 1], ['Cliente 101 C', 1, 0], ['Cliente 101 D', 1, 1]])
             && f1.find((r) => r.nome_cliente === 'Cliente 101 C').data_primeira_compra === null,
             'lista quem teve cancelado ou devolvido no período — inclusive quem nunca teve venda (pedidos na vida 0, sem 1ª compra)', JSON.stringify(f1))
    const f2 = await fora({ dateFilter: 'specificMonth', specificMonth: '2041-03' })
    const f4 = await fora({ dateFilter: 'custom', customDateStart: '2041-03-01T00:00:00-03:00', customDateEnd: '2041-04-30T23:59:59-03:00', selectedItems: ['Produto 101 TROCADO'] })
    const f5 = await fora({ dateFilter: 'custom', customDateStart: '2041-03-01T00:00:00-03:00', customDateEnd: '2041-04-30T23:59:59-03:00', searchQuery: '91010-0004' })
    conferir(f2.map((r) => r.nome_cliente).join() === 'Cliente 101 C' 
             && f4.map((r) => r.nome_cliente).join() === 'Cliente 101 C' && f5.map((r) => r.nome_cliente).join() === 'Cliente 101 D',
             'combina com o período, a busca (pelo telefone) e o item', JSON.stringify([f2, f4, f5].map((x) => x.map((r) => r.nome_cliente))))
    const f6 = await fora({ dateFilter: 'custom', customDateStart: '2041-03-01T00:00:00-03:00', customDateEnd: '2041-04-30T23:59:59-03:00',
                            purchaseCount: ['5'], inactiveBeforeDate: '2000-01-01', recompraMinDays: '900', spendAmount: '999999', spendType: 'total', spendMode: 'above' })
    conferir(f6.length === 3, 'os filtros da vida do cliente não valem nesse modo (a tela os desliga)', JSON.stringify(f6))
    const tudoFora = await fora({ dateFilter: 'all' })
    conferir(tudoFora.length === 3, 'em "Todo o período" também (lê os de fora pelo índice, sem o caminho pronto)')
    const kFora = (await um(`select public.plt_fn_comercial_numeros(${j({ situacao: 'fora', dateFilter: 'custom', customDateStart: '2041-03-01T00:00:00-03:00', customDateEnd: '2041-04-30T23:59:59-03:00' })}) as r`)).r
    conferir(kFora.total_clients === 3 && kFora.total_orders === 3 && Number(kFora.total_revenue) === 1900 && kFora.recurrents === 0,
             'os números do topo nesse modo: os clientes e os pedidos de fora do período', JSON.stringify(kFora))

    titulo('SESSAO-101 · o padrão ("Vendas"): os filtros de sempre, um a um e juntos')
    const pad = (f) => linhas(`select nome_cliente, quantidade_pedidos as q, pedidos_vida as vida from public.fn_filter_customers(${j(f)}, 50, 0)
                                where nome_cliente like 'Cliente 101%' order by nome_cliente`)
    const P = { dateFilter: 'custom', customDateStart: '2041-03-01T00:00:00-03:00', customDateEnd: '2041-04-30T23:59:59-03:00' }
    const g1 = await pad(P)
    const g2 = await pad({ ...P, purchaseCount: ['3'] })
    const g3 = await pad({ ...P, selectedItems: ['Produto 101 Y'] })
    const g4 = await pad({ ...P, searchQuery: '91010-0004' })
    const g5 = await pad({ ...P, spendAmount: '700', spendType: 'total', spendMode: 'above' })
    const g6 = await pad({ ...P, inactiveBeforeDate: '2041-04-15T00:00:00-03:00' })
    const g7 = await pad({ ...P, recompraMinDays: '10', recompraMaxDays: '20' })
    const g8 = await pad({ ...P, purchaseCount: ['3'], recompraMinDays: '10', spendAmount: '500', spendType: 'total', spendMode: 'above' })
    const nomes = (g) => g.map((r) => r.nome_cliente.slice(-1)).join('')
    conferir(nomes(g1) === 'ABD' && nomes(g2) === 'A' && nomes(g3) === 'A' && nomes(g4) === 'D' && nomes(g5) === 'D' && nomes(g6) === 'AB'
             && nomes(g7) === 'A' && nomes(g8) === 'A' && g1[0].vida === 3,
             'período, qtd. de compras, item, busca, gasto, inativo, tempo de recompra e todos juntos: só vendas',
             JSON.stringify([g1, g2, g3, g4, g5, g6, g7, g8].map(nomes)))
    const todo = await pad({ dateFilter: 'all' })
    conferir(nomes(todo) === 'ABD', '"Todo o período" (o caminho pronto): sem quem só teve cancelado')

    titulo('SESSAO-101 · o histórico do cliente traz o estado (o de fora aparece, com o selo)')
    const h = await linhas(`select numero_pedido, estado from public.plt_fn_comercial_vendas_cliente(array['(84) 91010-0004']) order by numero_pedido`)
    conferir(JSON.stringify(h) === JSON.stringify([{ numero_pedido: '1010007', estado: 'venda' }, { numero_pedido: '1010008', estado: 'cancelado' }]),
             'os dois pedidos, cada um com o estado', JSON.stringify(h))

    titulo('SESSAO-101 · o disparo continua vendo TODOS os pedidos')
    const disp = await linhas(`select numero_pedido from public.fn_vendas_disparo_por_telefone('84910100004', '2041-01-01', '2041-12-31') order by 1`)
    conferir(disp.map((r) => r.numero_pedido).join() === '1010007,1010008', 'o ganho da campanha lê o cancelado também (como antes)', JSON.stringify(disp))

    titulo('SESSAO-101 · quem pode')
    const cargo = async (chave) => Number((await um(`select id from public.plt_cargos where tipo = 'cargo' and chave = '${chave}'`)).id)
    const ADM = '00000000-0000-0000-0000-0000000101a0'
    const SEM = '00000000-0000-0000-0000-0000000101c0'
    for (const [auth, chave, nivel, n] of [[ADM, 'admin', 'admin', 1], [SEM, 'operador_producao', 'operador', 2]]) {
      await bd.exec(`insert into public.plt_usuarios (nome, email, cpf, usuario, auth_user_id, cargo_id, nivel, senha_padrao)
                     values ('Pessoa 101 ${n}', 'p${n}@s101.teste', '9997000000${n}', 'pessoa101${n}', '${auth}', ${await cargo(chave)}, '${nivel}', false)`)
      await bd.exec(`update public.plt_usuarios set cargo_id = ${await cargo(chave)}, nivel = '${nivel}', permissoes_extra = '{}', permissoes_tiradas = '{}' where auth_user_id = '${auth}'`)
    }
    const okAdm = await logado(ADM, `select (public.plt_fn_comercial_numeros('{"dateFilter":"specificMonth","specificMonth":"2041-03"}'::jsonb)->'fora'->>'cancelados') as c`)
    const okH = await logado(ADM, `select count(*)::int as n from public.plt_fn_comercial_vendas_cliente(array['(84) 91010-0004'])`)
    const e1 = await erroDe(SEM, `select public.plt_fn_comercial_numeros('{}'::jsonb) as r`)
    const e2 = await erroDe(SEM, `select count(*) from public.plt_fn_comercial_vendas_cliente(array['(84) 91010-0004'])`)
    conferir(okAdm.c !== null && okH.n === 2 && /acesso ao Comercial/.test(e1 ?? '') && /acesso ao Comercial/.test(e2 ?? ''),
             'quem tem o Comercial lê; quem não tem é recusado com a frase de sempre', JSON.stringify({ okAdm, okH, e1, e2 }))

    titulo('SESSAO-101 · à prova de falha: a tela pronta quebrada não derruba a gravação do Tiny')
    const corpoBom = (await um(`select pg_get_functiondef('plt_privado.fn_comercial_vendas_com_estado(bigint[])'::regprocedure) as d`)).d
    await bd.exec(`create or replace function plt_privado.fn_comercial_vendas_com_estado(p_ids bigint[])
      returns table (pedido_id bigint, id uuid, numero_pedido varchar, nome_cliente varchar, telefone_cliente varchar,
        cid text, telefone_digitos text, telefone_normalizado text, data_compra timestamptz, mes text,
        valor_pedido numeric(10,2), numero_itens integer, itens_comprados jsonb, item_nomes text[], created_at timestamptz, estado text)
      language plpgsql set search_path = public, pg_temp as $$ begin raise exception 'quebrado de propósito (teste 101)'; end $$`)
    await bd.exec(`update public.pedidos set situacao = 'Cancelado' where numero = 1010003`)
    const gravou = await um(`select situacao from public.pedidos where numero = 1010003`)
    const pend = await um(`select count(*)::int as n from public.plt_comercial_pendentes where pedido_id = ${await pid(1010003)}`)
    await bd.exec(corpoBom)
    await bd.exec(`update public.pedidos set obs = 'outra gravação' where numero = 1010001`)  // não muda a conta; não dispara
    await bd.exec(`update public.pedidos set total_pedido = 100.01 where numero = 1010001`)  // dispara e refaz os pendentes
    await bd.exec(`update public.pedidos set total_pedido = 100.00 where numero = 1010001`)
    const refeito = await estado(1010003)
    const pend2 = await um(`select count(*)::int as n from public.plt_comercial_pendentes`)
    conferir(gravou.situacao === 'Cancelado' && pend.n === 1 && refeito === 'cancelado' && pend2.n === 0 && zerado(await conf()),
             'o pedido grava; fica pendente; a próxima gravação refaz; conferências 0', JSON.stringify({ gravou, pend, refeito, pend2 }))

    titulo('SESSAO-101 · a conta do "Menos comprados": Catálogo + Fora = a porta antiga, sem os de fora')
    for (const [ini, fim] of [['2041-03-01T00:00:00-03:00', '2041-03-31T23:59:59-03:00'], ['2041-04-01T00:00:00-03:00', '2041-04-30T23:59:59-03:00'], [null, null]]) {
      const a = ini ? `'${ini}'` : 'null', b = fim ? `'${fim}'` : 'null'
      const r = await um(`select (public.plt_fn_comercial_menos_comprados(${a}, ${b}, 'catalogo', '{}', 0, 1)->>'soma_vezes')::int as c,
                                 (public.plt_fn_comercial_menos_comprados(${a}, ${b}, 'fora', '{}', 0, 1)->>'soma_vezes')::int as f,
                                 (select coalesce(sum(quantidade), 0)::int from public.fn_dashboard_top_items_overall(${a}, ${b})) as velha`)
      conferir(r.c + r.f === r.velha, `Catálogo + Fora = a porta antiga (${ini ?? 'todo o período'})`, JSON.stringify(r))
    }
    const cat = await um(`select count(*)::int as n from public.plt_comercial_itens_venda iv join public.plt_comercial_vendas v on v.pedido_id = iv.pedido_id where v.estado <> 'venda'`)
    conferir(cat.n === 0, 'nenhum item de pedido cancelado ou devolvido na conta do "Menos comprados"')

    titulo('SESSAO-101 · o índice dos de fora')
    await bd.exec('set local enable_seqscan = off')
    const plano = (await linhas(`explain select count(*) from public.plt_comercial_vendas v where v.estado <> 'venda' and v.data_compra >= '2041-03-01' and v.data_compra <= '2041-04-30'`)).map((r) => r['QUERY PLAN']).join('\n')
    await bd.exec('set local enable_seqscan = on')
    conferir(/plt_comercial_vendas_fora_idx/.test(plano), 'os de fora por data saem pelo índice próprio', plano)
  } finally {
    await bd.exec('rollback')
    await bd.exec(`select set_config('request.jwt.claim.sub', '', false)`)
  }
}
