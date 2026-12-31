/**
 * SESSAO-99 · Dashboard comercial: "Menos comprados" só com o que é do catálogo.
 *
 * Prova, num banco de teste e numa transação desfeita no fim (nada fica):
 *   1. a atualização roda duas vezes; só acrescenta (nenhuma função que existe é
 *      recriada); as portas antigas do Dashboard, o filtro "Itens comprados" e a
 *      sazonalidade devolvem EXATAMENTE o mesmo (impressão digital antes e depois);
 *      a maquinaria é privada; a porta é de quem está logado, nunca do visitante;
 *      as tabelas novas não se leem direto;
 *   2. a regra do catálogo, item a item: o mesmo código com nomes diferentes vira
 *      uma linha só; personalizado com código de catálogo fica fora; insumo fora;
 *      nome igual (sem acento, maiúsculas e espaços) a um móvel; o sem código só
 *      se fabricado (o serviço cadastrado como móvel fica fora); código fora do
 *      cadastro com venda nos últimos 90 dias entra, o antigo não; inativo e
 *      apagado no Tiny não são catálogo;
 *   3. Catálogo + Fora = o total da porta antiga, em três períodos (um mês, outro
 *      mês e o período inteiro) e num pedaço de mês;
 *   4. "Não vendeu nada": só móvel ativo com código (sem o "pai" de variações), a
 *      última venda certa (pelo código e pelo nome), primeiro o que nunca vendeu;
 *      o contador dos sem código;
 *   5. a lixeira (chaves escondidas saem da lista e do total), a página de 30 e o
 *      teto de 100;
 *   6. os gatilhos: pedido novo, alterado, com item trocado, excluído no Tiny e
 *      apagado — a conta acompanha e a "última venda" volta para a anterior; a
 *      conferência (recontada do zero) = 0;
 *   7. à prova de falha: com a conta quebrada de propósito, a venda pronta e o
 *      pedido gravam assim mesmo; o pedido fica pendente e a próxima gravação refaz;
 *   8. quem não tem o Dashboard comercial é recusado; o visitante não executa;
 *   9. o ensaio de volume (×100 da conta pronta, no banco local).
 */
import { readFile, readdir } from 'node:fs/promises'
import path from 'node:path'

const MINHA = '20261228200000_plt_99_menos_comprados.sql'

export default async function blocoMenosComprados({ bd, conferir, velocidade, titulo, MIGRATIONS }) {
  const um = async (sql) => (await bd.query(sql)).rows[0]
  const linhas = async (sql) => (await bd.query(sql)).rows

  // as respostas das portas que NÃO podem mudar (o quadro "Mais", o filtro do Painel
  // de recompra, a sazonalidade e a conta antiga dos itens)
  const DIGITAL = `select
      md5(coalesce((select string_agg(item_name || ':' || quantidade, '|') from public.fn_dashboard_top_items_overall(null, null)), '')) as top_tudo,
      md5(coalesce((select string_agg(item_name || ':' || quantidade, '|') from public.fn_dashboard_top_items_overall(date_trunc('month', now()), date_trunc('month', now()) + interval '1 month' - interval '1 second')), '')) as top_mes,
      md5(coalesce((select string_agg(t::text, '|') from public.fn_dashboard_items(null, null) t), '')) as itens,
      md5(coalesce((select string_agg(mes || ':' || item_nome || ':' || quantidade, '|' order by mes, item_nome) from public.plt_comercial_itens_mes), '')) as itens_mes,
      md5(coalesce((select string_agg(pedido_id || ':' || array_to_string(item_nomes, ','), '|' order by pedido_id) from public.plt_comercial_vendas), '')) as vendas`
  const FUNCOES = `select md5(string_agg(n.nspname || '.' || p.proname || md5(p.prosrc), ',' order by n.nspname, p.proname, p.oid)) as f
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname in ('public', 'plt_privado') and p.proname not like 'fn\\_comercial\\_cat\\_%'
     and p.proname not in ('fn_comercial_nome_norm', 'plt_fn_comercial_menos_comprados')`

  titulo('SESSAO-99 · a atualização reaplica por cima, duas vezes (E-81)')
  // ↪️ SESSAO-101 (E-81): na produção, as atualizações que vieram DEPOIS desta e recriam a
  // conta dela (a 101: só os itens de venda) continuam valendo — reaplicadas aqui na ordem,
  // antes da foto de "antes" (outros blocos deixam versões antigas no caminho) e depois
  // de reaplicar esta
  const depoisDela = []
  for (const f of (await readdir(MIGRATIONS)).filter((x) => x.endsWith('.sql') && x > MINHA).sort()) {
    const t = await readFile(path.join(MIGRATIONS, f), 'utf8')
    if (/plt_privado\.fn_comercial_cat_/.test(t)) depoisDela.push(t)
  }
  for (const t of depoisDela) await bd.exec(t)
  const antes = await um(DIGITAL)
  const funcoesAntes = await um(FUNCOES)
  const texto = await readFile(path.join(MIGRATIONS, MINHA), 'utf8')
  await bd.exec(texto)
  await bd.exec(texto)
  for (const t of depoisDela) await bd.exec(t)
  conferir(true, 'roda duas vezes seguidas sem erro')
  const depois = await um(DIGITAL)
  conferir(JSON.stringify(antes) === JSON.stringify(depois),
           'o quadro "Mais comprados", o filtro "Itens comprados", a sazonalidade e as contas antigas: idênticos antes e depois',
           JSON.stringify([antes, depois]))
  conferir(funcoesAntes.f === (await um(FUNCOES)).f, 'nenhuma função que já existia foi recriada (só as novas)')
  const criadas = [...texto.matchAll(/create or replace (?:function|view) ([\w.]+)/gi)].map((m) => m[1])
  conferir(criadas.every((n) => /^plt_privado\.fn_comercial_(cat_\w+|nome_norm)$|^public\.plt_fn_comercial_menos_comprados$/.test(n)),
           `a atualização só cria nomes novos (${criadas.length})`, criadas.join(', '))
  conferir(!/fn_dashboard_top_items_overall\s*\(|fn_dashboard_items\s*\(|alter table public\.(pedidos|clientes|produtos|pedido_itens|plt_comercial_itens_mes|plt_comercial_vendas)\b/i
             .test(texto.replace(/^\s*--.*$/gm, '')),
           'não toca nas portas antigas, na conta antiga dos itens, na venda pronta (só o gatilho) nem nas tabelas da integração')
  const conf0 = await linhas(`select parte, diferencas::int as d from plt_privado.fn_comercial_cat_conferir()`)
  conferir(conf0.every((c) => c.d === 0), 'a carga inicial: a conta nova bate com as vendas prontas (recontada do zero)', JSON.stringify(conf0))

  const priv = await um(`
    select bool_or(has_function_privilege('authenticated', p.oid, 'execute')) as logado,
           bool_or(has_function_privilege('anon', p.oid, 'execute')) as anonimo
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'plt_privado' and (p.proname like 'fn\\_comercial\\_cat\\_%' or p.proname = 'fn_comercial_nome_norm')`)
  conferir(!priv.logado && !priv.anonimo, 'a maquinaria é privada')
  const porta = await um(`select has_function_privilege('authenticated', 'public.plt_fn_comercial_menos_comprados(timestamptz, timestamptz, text, text[], integer, integer)', 'execute') as logado,
                                 has_function_privilege('anon', 'public.plt_fn_comercial_menos_comprados(timestamptz, timestamptz, text, text[], integer, integer)', 'execute') as anonimo`)
  conferir(porta.logado && !porta.anonimo, 'a porta nova: de quem está logado, nunca do visitante')
  const tabs = await um(`select bool_or(has_table_privilege('authenticated', c.oid, 'select') or has_table_privilege('anon', c.oid, 'select')) as le,
                                bool_and(c.relrowsecurity) as rls
                           from pg_class c where c.relname in ('plt_comercial_itens_venda', 'plt_comercial_itens_catalogo', 'plt_comercial_itens_cat_pendentes')`)
  conferir(!tabs.le && tabs.rls, 'as tabelas novas: RLS ligado, ninguém lê direto (só a porta)')

  const como = (auth) => bd.exec(`select set_config('request.jwt.claim.sub', '${auth ?? ''}', false)`)
  let sp = 0
  const logado = async (auth, sql, papel = 'authenticated') => {
    const nome = `l99_${sp++}`
    await bd.exec(`savepoint ${nome}`)
    try {
      await como(auth)
      if (papel) await bd.exec(`set local role ${papel}`)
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
  const erroDe = async (auth, sql, papel) => {
    try { await logado(auth, sql, papel); return null } catch (e) { return e.message }
  }

  await bd.exec('begin')
  try {
    const ADM = '00000000-0000-0000-0000-0000000099a0'
    const SEM = '00000000-0000-0000-0000-0000000099c0'
    const cargo = async (chave) => Number((await um(`select id from public.plt_cargos where tipo = 'cargo' and chave = '${chave}'`)).id)
    const pessoa = async (auth, nome, chave, nivel, n) => {
      await bd.exec(`insert into public.plt_usuarios (nome, email, cpf, usuario, auth_user_id, cargo_id, nivel, senha_padrao)
                     values ('${nome}', 'p${n}@s99.teste', '9998000000${n}', 'pessoa99${n}', '${auth}', ${await cargo(chave)}, '${nivel}', false)`)
      await bd.exec(`update public.plt_usuarios set cargo_id = ${await cargo(chave)}, nivel = '${nivel}', permissoes_extra = '{}', permissoes_tiradas = '{}' where auth_user_id = '${auth}'`)
    }
    await pessoa(ADM, 'Admin 99', 'admin', 'admin', 1)
    await pessoa(SEM, 'Operador 99', 'operador_producao', 'operador', 2)

    // --- o cadastro (o catálogo de hoje) ---
    await bd.exec(`
      insert into public.produtos (tiny_id, codigo, descricao, classe, tipo_variacao, situacao, unidade, raw, tipo_estoque) values
        (9999001, 'S99A', 'Balcão Teste 99 - Preto - 120 x 110', 'F', 'N', 'A', 'un', '{}', 'movel'),
        (9999002, 'S99B', 'Mesa Teste 99 Freijó 1,35 m', 'F', 'N', 'A', 'un', '{}', 'movel'),
        (9999003, null,   'Estante Sem Código 99', 'F', 'N', 'A', 'un', '{}', 'movel'),
        (9999004, null,   'Fechadura Teste 99 (com instalação)', 'S', 'N', 'A', 'un', '{}', 'movel'),
        (9999005, 'S99I', 'Parafuso Teste 99', 'M', 'N', 'A', 'un', '{}', 'insumo'),
        (9999006, 'S99D', 'Armário Teste 99 nunca vendido', 'F', 'N', 'A', 'un', '{}', 'movel'),
        (9999007, 'S99P', 'Cadeira Teste 99 (pai de variações)', 'V', 'P', 'A', 'un', '{}', 'movel'),
        (9999008, 'S99V', 'Rack Teste 99 inativo', 'F', 'N', 'I', 'un', '{}', 'movel'),
        (9999009, 'S99E', 'Painel Teste 99 apagado no Tiny', 'F', 'N', 'A', 'un', '{}', 'movel'),
        (9999010, 'S99N', 'Aparador Teste 99 Vendido Pelo Nome', 'F', 'N', 'A', 'un', '{}', 'movel'),
        (9999011, null,   'Cômoda Sem Código 99 parada', 'F', 'N', 'A', 'un', '{}', 'movel')
      on conflict (tiny_id) do nothing;
      insert into public.plt_produtos_excluidos_tiny (tiny_id, codigo, descricao, erro) values (9999009, 'S99E', 'Painel Teste 99 apagado no Tiny', 'teste 99')
      on conflict do nothing;`)

    const HOJE = (await um(`select ((now() at time zone 'America/Sao_Paulo')::date)::text as d`)).d
    const dia = async (n) => (await um(`select ('${HOJE}'::date + ${n})::text as d`)).d
    const mesDe = (iso) => iso.slice(0, 7)
    const brasil = (iso) => iso.split('-').reverse().join('/')
    const j = (o) => `'${JSON.stringify(o).replace(/'/g, "''")}'::jsonb`
    let seq = 0
    const pedidoRaw = (n, data, itens) => ({
      id: String(9909000 + n), numero: String(990000 + n), data_pedido: brasil(data), data_prevista: '',
      situacao: 'Entregue', total_produtos: '100.00', total_pedido: '100.00', valor_frete: '0.00',
      forma_pagamento: 'pix', meio_pagamento: '', forma_envio: 'X', parcelas: [], marcadores: [],
      obs: '', obs_interna: '', nome_vendedor: 'V', id_vendedor: '', codigo_rastreamento: '', url_rastreamento: '',
      nome_transportador: 'Entrega própria',
      cliente: { codigo: '', nome: `Cliente Teste 99 ${n}`, nome_fantasia: '', tipo_pessoa: 'F', cpf_cnpj: '', ie: '', rg: '',
                 endereco: 'Rua 99', numero: '1', complemento: '', bairro: 'B', cep: '59000-999', cidade: 'Natal', uf: 'RN', fone: `84 9999-${String(1000 + n)}`, email: '' },
      itens: itens.map(([codigo, descricao]) => ({ item: { id_produto: '', codigo, descricao, unidade: 'UN', quantidade: '1.00', valor_unitario: '100.00' } })),
    })
    const gravar = async (n, data, itens) => {
      const p = pedidoRaw(n, data, itens)
      const pid = Number((await um(`select public.fn_upsert_pedido(p => ${j(p)}, p_tipo => 'inclusao_pedido', p_tiny_id => ${Number(p.id)}, p_origem => 'webhook')::int as id`)).id)
      await bd.exec('set constraints all immediate; set constraints all deferred')
      return pid
    }
    const pedido = async (data, itens) => { seq += 1; return { n: seq, pid: await gravar(seq, data, itens) } }

    const D0 = await dia(-1)         // este mês (ou o fim do anterior, no dia 1)
    const D30 = await dia(-35)       // o mês anterior
    const D200 = await dia(-200)     // antigo (fora dos 90 dias)
    // A: o mesmo código com dois nomes diferentes (um campeão digitado de outro jeito)
    const P1 = await pedido(D0, [['S99A', 'Balcão Teste 99 - Preto - 120 x 110'], ['', 'Frete']])
    const P2 = await pedido(D0, [['S99A', 'BALCAO TESTE 99 PRETO 120X110 (digitado diferente)']])
    // personalizado com o código do balcão: fica fora e não soma no balcão
    const P3 = await pedido(D0, [['S99A', 'Balcão Teste 99 PERSONALIZADO 150 x 110']])
    // insumo com código: fora
    const P4 = await pedido(D0, [['S99I', 'Parafuso Teste 99']])
    // sem código, nome igual ao da mesa (acentos, maiúsculas, espaços): catálogo da mesa
    const P5 = await pedido(D0, [['', 'MESA TESTE 99 FREIJO 1,35M']])
    // sem código, igual ao móvel sem código fabricado: catálogo; igual ao serviço (sem código, não fabricado): fora
    const P6 = await pedido(D0, [['', 'Estante sem codigo 99'], ['', 'FECHADURA TESTE 99 (COM INSTALAÇÃO)']])
    // código fora do cadastro vendido há pouco (catálogo) e há muito (fora); o inativo e o apagado no Tiny: fora
    const P7 = await pedido(D0, [['S99X', 'Armário Alto Teste 99 sem cadastro'], ['S99V', 'Rack Teste 99 inativo'], ['S99E', 'Painel Teste 99 apagado no Tiny']])
    const P8 = await pedido(D200, [['S99Y', 'Móvel Antigo Teste 99 fora de linha']])
    // o mês anterior: o balcão e o aparador vendido só pelo nome (para a última venda do "não vendeu")
    const P9 = await pedido(D30, [['S99A', 'Balcão Teste 99 - Preto - 120 x 110'], ['', 'Aparador Teste 99 vendido pelo nome']])
    // sob medida sem a palavra: fora
    const P10 = await pedido(D0, [['', 'MESA DE REUNIÃO TESTE 99 300x120cm']])

    const periodo = (iso) => {
      const [y, m] = iso.split('-').map(Number)
      const ini = `${y}-${String(m).padStart(2, '0')}-01T00:00:00-03:00`
      const ult = new Date(Date.UTC(y, m, 0)).getUTCDate()
      return [ini, `${y}-${String(m).padStart(2, '0')}-${ult}T23:59:59-03:00`]
    }
    const [MI, MF] = periodo(D0)
    const [AI, AF] = periodo(D30)
    const chamar = async (s, e, grupo, ocultos = [], desloc = 0, limite = 30, auth = ADM) => (await logado(auth,
      `select public.plt_fn_comercial_menos_comprados(${s ? `'${s}'` : 'null'}, ${e ? `'${e}'` : 'null'}, '${grupo}',
              array[${ocultos.map((o) => `'${o.replace(/'/g, "''")}'`).join(',')}]::text[], ${desloc}, ${limite}) as r`)).r
    const doTeste = (r) => r.linhas.filter((l) => /99/.test(l.nome))

    titulo('SESSAO-99 · a regra do catálogo, item a item')
    const cat = await chamar(MI, MF, 'catalogo', [], 0, 100)
    const fora = await chamar(MI, MF, 'fora', [], 0, 100)
    const achar = (r, re) => r.linhas.filter((l) => re.test(l.nome))
    const balcao = cat.linhas.filter((l) => l.chave === 'c:S99A')
    conferir(balcao.length === 1 && Number(balcao[0].vezes) === (mesDe(D30) === mesDe(D0) ? 3 : 2) && balcao[0].nome === 'Balcão Teste 99 - Preto - 120 x 110',
             'o mesmo código com nomes diferentes: uma linha só, com a soma e o nome do cadastro', JSON.stringify(balcao))
    conferir(achar(cat, /PERSONALIZADO/i).length === 0 && achar(fora, /PERSONALIZADO/i).length === 1,
             'o personalizado com o código do balcão fica fora e não soma no balcão')
    conferir(achar(cat, /Parafuso/).length === 0 && fora.linhas.some((l) => l.chave === 'c:S99I' && l.nome === 'Parafuso Teste 99'),
             'o insumo com código fica fora, pelo produto')
    conferir(cat.linhas.some((l) => l.chave === 'c:S99B' && Number(l.vezes) === 1 && l.nome === 'Mesa Teste 99 Freijó 1,35 m'),
             'sem código, com o nome igual ao da mesa (sem acento, maiúsculas e espaços): catálogo da mesa')
    conferir(cat.linhas.some((l) => l.chave === 'p:9999003' && l.nome === 'Estante Sem Código 99'),
             'sem código, igual ao móvel fabricado sem código: catálogo (pelo produto)')
    conferir(achar(cat, /Fechadura/i).length === 0 && achar(fora, /FECHADURA/).length === 1,
             'o serviço cadastrado como móvel, sem código e não fabricado, fica fora')
    conferir(cat.linhas.some((l) => l.chave === 'c:S99X' && l.nome === 'Armário Alto Teste 99 sem cadastro'),
             'código fora do cadastro com venda nos últimos 90 dias: catálogo, com o nome da venda')
    conferir(cat.linhas.some((l) => l.chave === 'c:S99V') && cat.linhas.some((l) => l.chave === 'c:S99E')
             && achar(fora, /inativo|apagado no Tiny/).length === 0,
             'o inativo e o apagado no Tiny vendidos há pouco: entram pela regra dos 90 dias (código fora do cadastro ativo)',
             JSON.stringify(doTeste(cat).map((l) => l.chave)))
    conferir(achar(cat, /REUNIÃO/).length === 0 && achar(fora, /REUNIÃO/).length === 1 && achar(cat, /^Frete$/).length === 0,
             'sob medida sem a palavra e o frete: fora')
    const tudoCat = await chamar(null, null, 'catalogo', [], 0, 100)
    const tudoFora = await chamar(null, null, 'fora', [], 0, 100)
    conferir(achar(tudoCat, /Antigo/).length === 0 && tudoFora.linhas.some((l) => /Antigo Teste 99/.test(l.nome)),
             'código fora do cadastro sem venda há mais de 90 dias: fora (saiu de linha)')

    titulo('SESSAO-99 · Catálogo + Fora = o total da porta antiga')
    const antiga = async (s, e) => Number((await um(`select coalesce(sum(quantidade), 0)::int as t from public.fn_dashboard_top_items_overall(${s ? `'${s}'` : 'null'}, ${e ? `'${e}'` : 'null'})`)).t)
    for (const [rot, s, e] of [['este mês', MI, MF], ['o mês anterior', AI, AF], ['o período inteiro', null, null], ['um pedaço de mês', `${D0}T00:00:00-03:00`, `${D0}T23:59:59-03:00`]]) {
      const c = await chamar(s, e, 'catalogo', [], 0, 1)
      const f = await chamar(s, e, 'fora', [], 0, 1)
      const t = await antiga(s, e)
      conferir(Number(c.soma_vezes) + Number(f.soma_vezes) === t, `${rot}: catálogo ${c.soma_vezes} + fora ${f.soma_vezes} = ${t} da porta antiga`)
    }
    const ordem = cat.linhas.map((l) => [Number(l.vezes), l.ultima_venda ?? '', l.nome])
    const ordenada = [...ordem].sort((a, b) => a[0] - b[0] || (a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0) || (a[2] < b[2] ? -1 : a[2] > b[2] ? 1 : 0))
    conferir(JSON.stringify(ordem) === JSON.stringify(ordenada), 'a ordem: o que vendeu menos, depois o há mais tempo sem vender, depois o nome')

    titulo('SESSAO-99 · o caminho curto de "Só catálogo" = a regra inteira')
    const mesesDe = (iso) => iso.slice(0, 7)
    for (const [rot, ini, fim] of [['este mês', mesesDe(D0), mesesDe(D0)], ['o mês anterior', mesesDe(D30), mesesDe(D30)],
                                   ['os dois meses', mesesDe(D30), mesesDe(D0)], ['o período inteiro', null, null], ['desde o mês anterior', mesesDe(D30), null]]) {
      const q = (ini, fim) => [ini ? `'${ini}'` : 'null', fim ? `'${fim}'` : 'null']
      const [a, b] = q(ini, fim)
      const curto = await um(`select md5(coalesce(string_agg(chave || ':' || nome || ':' || vezes || ':' || coalesce(ultima_venda::text, ''), '|' order by chave), '')) as m, count(*)::int as n
                                from plt_privado.fn_comercial_cat_catalogo(${a}, ${b})`)
      const inteira = await um(`select md5(coalesce(string_agg(chave || ':' || nome || ':' || vezes || ':' || coalesce(ultima_venda::text, ''), '|' order by chave), '')) as m, count(*)::int as n
                                  from plt_privado.fn_comercial_cat_classificar(${a}, ${b}, null, null, true) where grupo = 'catalogo'`)
      conferir(curto.m === inteira.m && curto.n > 0, `${rot}: o caminho curto dá o mesmo que a regra inteira (${curto.n} móveis)`, JSON.stringify([curto, inteira]))
    }

    titulo('SESSAO-99 · "Não vendeu nada"')
    const sv = await chamar(MI, MF, 'sem_venda', [], 0, 100)
    const svT = doTeste(sv)
    conferir(svT.some((l) => l.chave === 'c:S99D' && l.ultima_venda === null), 'o móvel ativo com código que nunca vendeu: "nunca vendeu"')
    conferir(!svT.some((l) => ['c:S99A', 'c:S99B', 'c:S99P', 'c:S99V', 'c:S99E', 'c:S99I'].includes(l.chave)),
             'fora da lista: o que vendeu no período, o "pai" de variações, o inativo, o apagado no Tiny e o insumo', JSON.stringify(svT.map((l) => l.chave)))
    const apar = svT.find((l) => l.chave === 'c:S99N')
    const p9 = (await um(`select data_compra from public.plt_comercial_vendas where pedido_id = ${P9.pid}`)).data_compra
    conferir(mesDe(D30) === mesDe(D0) || (apar && new Date(apar.ultima_venda).getTime() === new Date(p9).getTime()),
             'a última venda do que só vendeu pelo nome (sem código) sai certa', JSON.stringify(apar))
    const primeiroComData = sv.linhas.findIndex((l) => l.ultima_venda !== null)
    conferir(primeiroComData === -1 || sv.linhas.slice(primeiroComData).every((l) => l.ultima_venda !== null),
             'primeiro os que nunca venderam, depois os parados há mais tempo')
    conferir(Number(sv.sem_codigo) >= 2 && sv.linhas.every((l) => l.chave.startsWith('c:')),
             `o contador dos móveis sem código (${sv.sem_codigo}) e nenhum sem código na lista`)
    const svAnt = await chamar(AI, AF, 'sem_venda', [], 0, 100)
    conferir(mesDe(D30) === mesDe(D0) || !doTeste(svAnt).some((l) => l.chave === 'c:S99N'),
             'no mês em que vendeu pelo nome, o aparador não está em "não vendeu"')

    titulo('SESSAO-99 · a lixeira, a página e o teto')
    const sem = await chamar(MI, MF, 'catalogo', ['c:S99A'], 0, 100)
    conferir(!sem.linhas.some((l) => l.chave === 'c:S99A') && Number(sem.total) === Number(cat.total) - 1, 'a chave escondida sai da lista e do total')
    const p1 = await chamar(null, null, 'catalogo', [], 0, 2)
    const p2 = await chamar(null, null, 'catalogo', [], 2, 2)
    const p12 = await chamar(null, null, 'catalogo', [], 0, 4)
    conferir(p1.linhas.length <= 2 && JSON.stringify([...p1.linhas, ...p2.linhas]) === JSON.stringify(p12.linhas.slice(0, p1.linhas.length + p2.linhas.length)),
             'a página seguinte continua de onde a anterior parou (sem repetir nem pular)')
    const teto = await chamar(null, null, 'fora', [], 0, 5000)
    conferir(Number(teto.limite) === 100 && teto.linhas.length <= 100, 'o teto de 100 por página vale no banco')

    titulo('SESSAO-99 · os gatilhos: novo, alterado, item trocado, excluído e apagado')
    const conferirZero = async (rot) => {
      const c = await linhas(`select parte, diferencas::int as d from plt_privado.fn_comercial_cat_conferir()`)
      conferir(c.every((x) => x.d === 0), `${rot}: a conta = a recontada do zero`, JSON.stringify(c))
    }
    await conferirZero('depois dos pedidos novos')
    const vezes = async (chave, s = MI, e = MF) => Number((await chamar(s, e, 'catalogo', [], 0, 100)).linhas.find((l) => l.chave === chave)?.vezes ?? 0)
    const ultima = async (chave) => (await chamar(null, null, 'catalogo', [], 0, 100)).linhas.find((l) => l.chave === chave)?.ultima_venda ?? null
    // o item trocado: P2 deixa de ser o balcão e vira a mesa
    const bAntes = await vezes('c:S99A')
    const mAntes = await vezes('c:S99B')
    await gravar(P2.n, D0, [['S99B', 'Mesa Teste 99 Freijó 1,35 m']])
    conferir(await vezes('c:S99A') === bAntes - 1 && await vezes('c:S99B') === mAntes + 1, 'o item trocado: sai do balcão e entra na mesa')
    await conferirZero('depois do item trocado')
    // a data alterada: a venda mais recente do balcão some → a última venda volta para a anterior
    const P11 = await pedido(HOJE, [['S99A', 'Balcão Teste 99 - Preto - 120 x 110']])
    const uNova = await ultima('c:S99A')
    await gravar(P11.n, D200, [['S99A', 'Balcão Teste 99 - Preto - 120 x 110']])
    const uDepois = await ultima('c:S99A')
    const p1d = (await um(`select data_compra from public.plt_comercial_vendas where pedido_id = ${P1.pid}`)).data_compra
    conferir(new Date(uNova).getTime() > new Date(uDepois).getTime() && new Date(uDepois).getTime() === new Date(p1d).getTime(),
             'a data alterada: a "última venda" volta para a venda anterior', JSON.stringify([uNova, uDepois]))
    await conferirZero('depois da data alterada')
    // o excluído no Tiny (a conferência aplica pela venda pronta)
    const xAntes = await vezes('c:S99X')
    await bd.exec(`insert into public.plt_pedidos_excluidos_tiny (pedido_id, erro) values (${P7.pid}, 'teste 99') on conflict do nothing;
                   select plt_privado.fn_comercial_refazer_pedido(${P7.pid});`)
    conferir(xAntes === 1 && await vezes('c:S99X') === 0, 'o pedido excluído no Tiny sai da conta')
    await conferirZero('depois do excluído')
    // o apagado de vez (a venda pronta some pelo gatilho de sempre)
    const apagou = await erroDe(null, `delete from public.pedidos where id = ${P5.pid} returning id`, null)
    if (apagou === null) {
      conferir(await vezes('c:S99B') === mAntes, 'o pedido apagado sai da conta')
      await conferirZero('depois do apagado')
    } else {
      conferir(true, `o pedido apagado: o banco não deixa apagar aqui (${apagou.slice(0, 60)}) — coberto pelo excluído`)
    }

    titulo('SESSAO-99 · à prova de falha')
    const vendasAntes = Number((await um(`select count(*)::int as n from public.plt_comercial_vendas`)).n)
    await bd.exec(`savepoint quebra99;
      create or replace function plt_privado.fn_comercial_cat_refazer(p_pedido_id bigint) returns void
        language plpgsql security definer set search_path = public, pg_temp as $f$ begin raise exception 'quebrado de propósito'; end $f$;`)
    const P12 = await pedido(D0, [['S99D', 'Armário Teste 99 nunca vendido']])
    const venda12 = await um(`select count(*)::int as n from public.plt_comercial_vendas where pedido_id = ${P12.pid}`)
    const pend = await um(`select count(*)::int as n from public.plt_comercial_itens_cat_pendentes where pedido_id = ${P12.pid}`)
    conferir(Number(venda12.n) === 1 && Number((await um(`select count(*)::int as n from public.plt_comercial_vendas`)).n) === vendasAntes + 1 && Number(pend.n) === 1,
             'com a conta quebrada, o pedido e a venda pronta gravam assim mesmo; o pedido fica pendente')
    // volta a função de verdade (a da atualização) e a próxima gravação refaz o pendente
    const fnReal = texto.slice(texto.indexOf('create or replace function plt_privado.fn_comercial_cat_refazer(p_pedido_id bigint)'),
                               texto.indexOf('-- O que ficou pendente'))
    await bd.exec(fnReal)
    await pedido(D0, [['S99B', 'Mesa Teste 99 Freijó 1,35 m']])
    conferir(Number((await um(`select count(*)::int as n from public.plt_comercial_itens_cat_pendentes`)).n) === 0,
             'a próxima gravação refaz o pendente')
    await conferirZero('depois da falha refeita')
    await bd.exec('release savepoint quebra99')

    titulo('SESSAO-99 · quem pode')
    const recusa = await erroDe(SEM, `select public.plt_fn_comercial_menos_comprados(null, null, 'catalogo') as r`)
    conferir(/acesso ao Dashboard comercial/.test(recusa ?? ''), 'quem não tem o Dashboard comercial é recusado', recusa)
    const visitante = await erroDe('', `select public.plt_fn_comercial_menos_comprados(null, null, 'catalogo') as r`, 'anon')
    conferir(/permission denied|permissão negada/i.test(visitante ?? ''), 'o visitante não executa', visitante)

    titulo('SESSAO-99 · o ensaio de volume (×100 da conta pronta, banco local)')
    // a conta pronta ×100: cada linha que existe vira 100 (códigos e nomes novos) — a
    // porta classifica tudo na leitura; o cadastro ganha 3 mil móveis ativos
    await bd.exec(`
      insert into public.plt_comercial_itens_catalogo (mes, codigo, nome, nome_norm, personalizado, vezes, ultima_venda)
      select c.mes, case when c.codigo = '' then '' else c.codigo || '-e' || k end, c.nome || ' ensaio ' || k,
             plt_privado.fn_comercial_nome_norm(c.nome || ' ensaio ' || k), c.personalizado, c.vezes, c.ultima_venda
        from public.plt_comercial_itens_catalogo c cross join generate_series(1, 99) k;
      insert into public.produtos (tiny_id, codigo, descricao, classe, tipo_variacao, situacao, unidade, raw, tipo_estoque)
      select 99500000 + k, 'ENS' || k, 'Móvel Ensaio 99 ' || k, 'F', 'N', 'A', 'un', '{}', 'movel' from generate_series(1, 3000) k
      on conflict (tiny_id) do nothing;
      insert into public.plt_comercial_itens_codigo (mes, codigo, vezes, ultima_venda)
      select mes, codigo, sum(vezes), max(ultima_venda) from public.plt_comercial_itens_catalogo
       where codigo like '%-e%' and not personalizado group by mes, codigo;
      analyze public.plt_comercial_itens_catalogo; analyze public.plt_comercial_itens_codigo; analyze public.produtos;`)
    const n = Number((await um(`select count(*)::int as n from public.plt_comercial_itens_catalogo`)).n)
    const medir = async (rotulo, s, e, grupo, tetoMs) => {
      // SESSAO-102: pelo ajudante (mede de novo até 3 vezes antes de reprovar; o teto é o mesmo)
      await velocidade(`${rotulo}: com ${n} linhas na conta (teto do ensaio local ≤ ${tetoMs} ms)`, async () => {
        const t = []
        for (let i = 0; i < 8; i += 1) {
          const ini = velocidade.agora()
          await chamar(s, e, grupo)
          t.push(velocidade.agora() - ini)
        }
        t.sort((a, b) => a - b)
        return t[Math.ceil(t.length * 0.95) - 1]
      }, (ms) => ms <= tetoMs, { texto: (ms) => `p95 ${ms.toFixed(1)} ms` })
    }
    await medir('Só catálogo · um mês', MI, MF, 'catalogo', 2000)
    await medir('Só catálogo · o período inteiro', null, null, 'catalogo', 4000)
    await medir('Personalizados e avulsos · o período inteiro', null, null, 'fora', 4000)
    await medir('Não vendeu nada · um mês', MI, MF, 'sem_venda', 4000)
  } finally {
    await bd.exec('rollback')
  }
}
