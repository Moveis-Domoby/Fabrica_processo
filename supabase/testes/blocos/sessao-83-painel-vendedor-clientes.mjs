/**
 * SESSAO-83 · Painel do vendedor — Meus clientes e Meus resultados.
 *
 * Prova, num banco de teste e numa transação desfeita no fim (nada fica):
 *   1. a atualização roda duas vezes; a maquinaria é privada; as portas são de quem
 *      está logado (nunca do visitante); só acrescenta (nenhuma função, visão ou
 *      gatilho que já existe é recriado) e os números do Comercial não mudam;
 *   2. a regra das vendas: cancelado, devolvido (o marcador), cancelado E devolvido
 *      (conta uma vez, como cancelado), excluído no Tiny (fora), sem vendedor / a
 *      fábrica (fora de todos), a pessoa pelo documento → telefone → cadastro;
 *   3. os gatilhos: troca de vendedor, cancelamento, marcador, documento do cliente
 *      e a entrega atualizam o derivado (e o derivado = o recontado do zero);
 *   4. os grupos de "Pedido em aberto", um pedido de cada situação (inclusive o que
 *      sai hoje sem estar pronto e o que estava na rota de ontem sem baixa); a
 *      retirada pronta nunca é atraso;
 *   5. "sem comprar": quem comprou depois com outro vendedor sai; a ordem e o cursor;
 *   6. a janela do cliente: só os pedidos feitos com ele; cancelado e devolvido
 *      aparecem, mas não somam;
 *   7. Meus resultados batem com a consulta direta (o mês atual até ontem × os
 *      mesmos dias do anterior; o mês fechado inteiro); novos e recompra;
 *      entregas no prazo; os móveis; o que ficou fora da conta;
 *   8. A PROVA: o vendedor A chama todas as portas, todos os filtros e a busca pelo
 *      nome, telefone, documento e número de B — nada de B nem da fábrica;
 *      e o vendedor comum não escolhe outro vendedor;
 *   9. o ensaio de volume (as portas no tempo da lei, no banco local).
 */
import { readFile } from 'node:fs/promises'
import path from 'node:path'

const MINHA = '20261223200000_plt_83_vendedor_clientes_resultados.sql'

// A CONSULTA DIRETA dos resultados (a mesma do handoff, para o publicador): escrita
// sobre as tabelas da integração, sem o dado derivado nem as regras novas
export const CONSULTA_DIRETA = (codigo, de, ate) => `
  with ped as (
    select p.id, p.data_pedido, coalesce(p.total_pedido, 0) as valor,
           case when length(regexp_replace(coalesce(c.cpf_cnpj, ''), '\\D', '', 'g')) >= 11 then 'd' || regexp_replace(c.cpf_cnpj, '\\D', '', 'g')
                when length(regexp_replace(coalesce(nullif(trim(c.fone), ''), c.raw ->> 'celular', ''), '\\D', '', 'g')) >= 8
                  then 't' || regexp_replace(regexp_replace(coalesce(nullif(trim(c.fone), ''), c.raw ->> 'celular', ''), '\\D', '', 'g'), '^55(\\d{10,})$', '\\1')
                when p.cliente_id is not null then 'c' || p.cliente_id else 'p' || p.id end as quem,
           nullif(nullif(btrim(coalesce(p.raw ->> 'id_vendedor', '')), ''), '0') as vendedor,
           lower(coalesce(p.situacao, '')) like 'cancel%' as cancelado,
           exists (select 1 from unnest(coalesce(p.marcadores, '{}')) m where lower(btrim(m)) = 'devolvido') as devolvido
      from public.pedidos p left join public.clientes c on c.id = p.cliente_id
     where not exists (select 1 from public.plt_pedidos_excluidos_tiny x where x.pedido_id = p.id)),
  venda as (select * from ped where not cancelado and not devolvido),
  primeira as (select quem, min(data_pedido) as d from venda group by quem)
  select count(*)::int as vendas, coalesce(sum(v.valor), 0)::numeric as faturamento, count(distinct v.quem)::int as clientes,
         count(distinct v.quem) filter (where f.d between '${de}' and '${ate}')::int as novos,
         count(distinct v.quem) filter (where v.data_pedido >= f.d + 7)::int as voltaram,
         (select count(*)::int from ped where vendedor = '${codigo}' and cancelado and data_pedido between '${de}' and '${ate}') as cancelados,
         (select count(*)::int from ped where vendedor = '${codigo}' and not cancelado and devolvido and data_pedido between '${de}' and '${ate}') as devolvidos
    from venda v join primeira f on f.quem = v.quem
   where v.vendedor = '${codigo}' and v.data_pedido between '${de}' and '${ate}'`

export default async function blocoPainelVendedorClientes({ bd, conferir, velocidade, titulo, MIGRATIONS }) {
  const um = async (sql) => (await bd.query(sql)).rows[0]
  const linhas = async (sql) => (await bd.query(sql)).rows

  titulo('SESSAO-83 · os números do Comercial antes de reaplicar (a prova de "só acrescenta")')
  const NUMEROS_COMERCIAL = `select md5(coalesce((select string_agg(pedido_id || ':' || coalesce(valor_pedido, 0) || ':' || coalesce(cid, ''), ',' order by pedido_id) from public.plt_comercial_vendas), '')) as vendas,
      md5(coalesce((select string_agg(cid || ':' || pedidos_vida || ':' || coalesce(faturamento_vida, 0), ',' order by cid) from public.plt_comercial_clientes), '')) as clientes,
      md5(coalesce((select string_agg(mes || ':' || coalesce(receita, 0) || ':' || coalesce(pedidos, 0), ',' order by mes) from public.plt_comercial_mes), '')) as meses,
      md5(coalesce((select string_agg(chave || ':' || array_to_string(permissoes, ','), '|' order by chave) from public.plt_cargos), '')) as cargos`
  const antes = await um(NUMEROS_COMERCIAL)
  const objetosAntes = await um(`select md5(string_agg(n.nspname || '.' || p.proname || md5(p.prosrc), ',' order by n.nspname, p.proname, p.oid)) as f
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname in ('public', 'plt_privado') and p.proname not like 'fn_vv\\_%' and p.proname not in ('plt_fn_vendedor_clientes', 'plt_fn_vendedor_cliente', 'plt_fn_vendedor_resultados')`)

  titulo('SESSAO-83 · a atualização reaplica por cima, duas vezes (E-81)')
  await bd.exec(await readFile(path.join(MIGRATIONS, MINHA), 'utf8'))
  await bd.exec(await readFile(path.join(MIGRATIONS, MINHA), 'utf8'))
  conferir(true, 'roda duas vezes seguidas sem erro')
  const depois = await um(NUMEROS_COMERCIAL)
  conferir(JSON.stringify(antes) === JSON.stringify(depois), 'os números das telas atuais do Comercial e os cargos: iguais antes e depois', JSON.stringify([antes, depois]))
  const objetosDepois = await um(`select md5(string_agg(n.nspname || '.' || p.proname || md5(p.prosrc), ',' order by n.nspname, p.proname, p.oid)) as f
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname in ('public', 'plt_privado') and p.proname not like 'fn_vv\\_%' and p.proname not in ('plt_fn_vendedor_clientes', 'plt_fn_vendedor_cliente', 'plt_fn_vendedor_resultados')`)
  conferir(objetosAntes.f === objetosDepois.f, 'nenhuma função que já existia foi recriada (só as novas)')
  const texto = await readFile(path.join(MIGRATIONS, MINHA), 'utf8')
  const criadas = [...texto.matchAll(/create or replace (?:function|view) ([\w.]+)/gi)].map((m) => m[1])
  conferir(criadas.every((n) => /^plt_privado\.fn_vv_|^public\.plt_fn_vendedor_(clientes|cliente|resultados)$/.test(n)),
           `a atualização só cria nomes novos (${criadas.length})`, criadas.filter((n) => !/fn_vv_|plt_fn_vendedor_(clientes|cliente|resultados)$/.test(n)).join(', '))
  conferir(!/\balter table public\.(pedidos|clientes|pedido_itens)\b/i.test(texto), 'as tabelas da integração do Tiny não se alteram (só ganham gatilhos novos)')

  const priv = await um(`
    select bool_or(has_function_privilege('authenticated', p.oid, 'execute')) as logado
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'plt_privado' and p.proname like 'fn_vv\\_%'`)
  conferir(!priv.logado, 'a maquinaria do painel é privada')
  const portas = await linhas(`
    select p.proname as nome, bool_or(has_function_privilege('authenticated', p.oid, 'execute')) as logado,
           bool_or(has_function_privilege('anon', p.oid, 'execute')) as anonimo
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and p.proname in ('plt_fn_vendedor_clientes', 'plt_fn_vendedor_cliente', 'plt_fn_vendedor_resultados')
     group by p.proname`)
  conferir(portas.length === 3 && portas.every((p) => p.logado && !p.anonimo), 'as 3 portas novas: de quem está logado, nunca do visitante', JSON.stringify(portas))
  const tabelas = await um(`select bool_or(has_table_privilege('authenticated', c.oid, 'select')) as le, bool_and(c.relrowsecurity) as rls
    from pg_class c where c.relname in ('plt_vendedor_vendas', 'plt_vendedor_clientes', 'plt_vendedor_dia', 'plt_vendedor_pendentes')`)
  conferir(!tabelas.le && tabelas.rls, 'as tabelas do dado derivado: RLS ligado, ninguém lê direto (só as portas)')

  const como = (auth) => bd.exec(`select set_config('request.jwt.claim.sub', '${auth ?? ''}', false)`)
  const logado = async (auth, sql, papel = 'authenticated') => {
    await bd.exec('savepoint l83')
    try {
      await como(auth)
      if (papel) await bd.exec(`set local role ${papel}`)
      const r = await um(sql)
      await bd.exec('reset role')
      await bd.exec('release savepoint l83')
      return r
    } catch (e) {
      await bd.exec('rollback to savepoint l83')
      await bd.exec('reset role')
      throw e
    } finally {
      await como('')
    }
  }
  const erroDe = async (auth, sql, papel) => {
    try {
      await logado(auth, sql, papel)
      return null
    } catch (e) {
      return e.message
    }
  }

  await bd.exec('begin')
  try {
    const A = '00000000-0000-0000-0000-0000000083a1'
    const B = '00000000-0000-0000-0000-0000000083b1'
    const ADM = '00000000-0000-0000-0000-0000000083a0'
    const SEM = '00000000-0000-0000-0000-0000000083c0'
    const cargo = async (chave) => Number((await um(`select id from public.plt_cargos where tipo = 'cargo' and chave = '${chave}'`)).id)
    const pessoa = async (auth, nome, chave, nivel, n) => {
      await bd.exec(`insert into public.plt_usuarios (nome, email, cpf, usuario, auth_user_id, cargo_id, nivel, senha_padrao)
                     values ('${nome}', '${nome.replace(/\W/g, '').toLowerCase()}@s83.teste', '8398000000${n}',
                             '${nome.replace(/\W/g, '').toLowerCase()}', '${auth}', ${await cargo(chave)}, '${nivel}', false)`)
      await bd.exec(`update public.plt_usuarios set cargo_id = ${await cargo(chave)}, nivel = '${nivel}', permissoes_extra = '{}', permissoes_tiradas = '{}' where auth_user_id = '${auth}'`)
      return (await um(`select id from public.plt_usuarios where auth_user_id = '${auth}'`)).id
    }
    // (os vendedores das outras provas saem da frente: a 1ª escolha de quem vê todos é a deste bloco)
    await bd.exec(`update public.plt_usuarios set vendedor_tiny_id = null where vendedor_tiny_id is not null`)
    const idA = await pessoa(A, 'AAA Vendedora A 83', 'vendedor', 'administrativo', 1)
    const idB = await pessoa(B, 'BBB Vendedor B 83', 'vendedor', 'administrativo', 2)
    await pessoa(ADM, 'Admin 83', 'admin', 'admin', 3)
    await pessoa(SEM, 'Operador 83', 'operador_producao', 'operador', 4)
    await bd.exec(`update public.plt_usuarios set vendedor_tiny_id = '8330001' where id = '${idA}';
                   update public.plt_usuarios set vendedor_tiny_id = '8330002' where id = '${idB}';
                   update public.plt_setores set qualidade_envio_tipos = '{}', qualidade_recebimento_tipos = '{}' where codigo in ('aguardo', 'rotas', 'pcp');
                   insert into public.produtos (tiny_id, codigo, descricao, classe, situacao, unidade, raw, tipo_estoque)
                     values (9983301, 'S83M', 'Estante Teste 83 - Branca - 90 x 182 x 30', 'F', 'A', 'un', '{}', 'movel'),
                            (9983302, 'S83N', 'Mesa Teste 83 - Preta - 80 x 75 x 45', 'F', 'A', 'un', '{}', 'movel'),
                            (9983303, 'S83L', 'Lampada Teste 83', 'F', 'A', 'un', '{}', 'insumo')
                     on conflict (tiny_id) do nothing;
                   insert into public.plt_caminhoes (nome, placa) values ('Baú 83', 'TST83A1');`)
    const CAM = Number((await um(`select id from public.plt_caminhoes where placa = 'TST83A1'`)).id)
    const HOJE = (await um(`select ((now() at time zone 'America/Fortaleza')::date)::text as d`)).d
    const dia = async (n) => (await um(`select ('${HOJE}'::date + ${n})::text as d`)).d
    const brasil = (iso) => iso.split('-').reverse().join('/')
    const j = (o) => `'${JSON.stringify(o).replace(/'/g, "''")}'::jsonb`
    const AGU = Number((await um(`select id from public.plt_setores where codigo = 'aguardo'`)).id)
    let seq = 0
    // um pedido de mentira, pela porta da integração (cria o cliente, o pedido e o card)
    const pedido = async ({ vendedor, cliente, cpf = '', fone = '', bairro = 'Bairro 83', data = HOJE, prevista = null, valor = '100.00',
                            codigo = 'S83M', descricao = 'Estante Teste 83 - Branca - 90 x 182 x 30', qtd = 1, situacao = 'Preparando envio',
                            marcadores = [], transportador = 'Entrega própria', pronto = false }) => {
      seq += 1
      const numero = 983000 + seq
      const p = {
        id: String(8383000 + seq), numero: String(numero), data_pedido: brasil(data), data_prevista: prevista ? brasil(prevista) : '',
        situacao, total_produtos: valor, total_pedido: valor, valor_frete: '0.00',
        forma_pagamento: 'pix', meio_pagamento: '', forma_envio: 'X', parcelas: [], marcadores: marcadores.map((m) => ({ marcador: { descricao: m } })),
        obs: '', obs_interna: '', nome_vendedor: 'V', id_vendedor: vendedor, codigo_rastreamento: '', url_rastreamento: '',
        nome_transportador: transportador,
        cliente: { codigo: '', nome: cliente, nome_fantasia: '', tipo_pessoa: 'F', cpf_cnpj: cpf, ie: '', rg: '',
                   endereco: 'Rua 83', numero: '12', complemento: '', bairro, cep: '59000-822', cidade: 'Natal', uf: 'RN', fone, email: '' },
        itens: [{ item: { id_produto: '', codigo, descricao, unidade: 'UN', quantidade: `${qtd}.00`, valor_unitario: (Number(valor) / qtd).toFixed(2) } },
                { item: { id_produto: '', codigo: 'FRETE', descricao: 'Frete', unidade: 'UN', quantidade: '1.00', valor_unitario: '0.00' } }],
      }
      const pid = Number((await um(`select public.fn_upsert_pedido(p => ${j(p)}, p_tipo => 'inclusao_pedido', p_tiny_id => ${Number(p.id)}, p_origem => 'webhook')::int as id`)).id)
      await bd.exec('set constraints plt_pedidos_zz_itens immediate; set constraints plt_pedidos_zz_itens deferred')
      // a integração grava os marcadores à parte (o array de texto)
      if (marcadores.length) await bd.exec(`update public.pedidos set marcadores = array[${marcadores.map((m) => `'${m}'`).join(',')}] where id = ${pid}`)
      const card = (await um(`select id from public.plt_cards where pedido_id = ${pid} and tipo = 'pedido'`))?.id
      if (pronto && card) {
        for (let u = 1; u <= qtd; u += 1) {
          await bd.exec(`
            insert into public.plt_cards (tipo, pedido_id, card_pai_id, item_seq, item_codigo, item_descricao, indice_unidade, total_unidades)
              values ('unidade', ${pid}, ${card}, 1, '${codigo}', '${descricao}', ${u}, ${qtd});
            insert into public.plt_eventos (card_id, tipo, setor_destino_id, origem)
              values ((select max(id) from public.plt_cards where tipo = 'unidade'), 'card_criado', ${AGU}, 'api');`)
        }
      }
      return { pid, card: card ? Number(card) : null, numero }
    }
    const prog = (card, d, rota = 1) => bd.exec(`insert into public.plt_programacoes (card_id, data_entrega, caminhao_id, rota) values (${card}, '${d}', ${CAM}, ${rota})`)

    const VA = '8330001'
    const VB = '8330002'
    const [D200, D100, D40, D10, D3, ONTEM, AMANHA, D5] = [await dia(-200), await dia(-100), await dia(-40), await dia(-10), await dia(-3), await dia(-1), await dia(1), await dia(5)]
    const D3F = await dia(3)
    const ddmm = (iso) => `${iso.slice(8)}/${iso.slice(5, 7)}`
    // --- os clientes ---
    // X: só da A, com CPF; uma venda antiga, uma recente, uma cancelada, uma devolvida, uma cancelada E devolvida
    const X1 = await pedido({ vendedor: VA, cliente: 'Xavier Cliente da A', cpf: '111.222.333-44', fone: '(84) 98888-0001', data: D200, valor: '500.00', situacao: 'Entregue' })
    const X2 = await pedido({ vendedor: VA, cliente: 'Xavier Cliente da A', cpf: '111.222.333-44', fone: '(84) 98888-0001', data: D200, valor: '300.00', situacao: 'Cancelado' })
    const X3 = await pedido({ vendedor: VA, cliente: 'Xavier Cliente da A', cpf: '111.222.333-44', fone: '(84) 98888-0001', data: D200, valor: '250.00', situacao: 'Entregue', marcadores: ['Devolvido'] })
    const X4 = await pedido({ vendedor: VA, cliente: 'Xavier Cliente da A', cpf: '111.222.333-44', fone: '(84) 98888-0001', data: D200, valor: '90.00', situacao: 'Cancelado', marcadores: ['Devolvido'] })
    // Y: exclusiva do B (os dados que A nunca pode receber)
    const Y1 = await pedido({ vendedor: VB, cliente: 'Yolanda Segredo do B', cpf: '999.888.777-66', fone: '(84) 97777-5555', bairro: 'Bairro Secreto B', data: D10, valor: '4321.00', situacao: 'Entregue' })
    // Z: comprou com a A há 100 dias e com o B há 10 (sai do "sem comprar" da A; a A não vê o pedido do B)
    const Z1 = await pedido({ vendedor: VA, cliente: 'Zuleica Duas Lojas', cpf: '555.444.333-22', fone: '84 96666-1111', data: D100, valor: '700.00', situacao: 'Entregue' })
    const Z2 = await pedido({ vendedor: VB, cliente: 'Zuleica Duas Lojas', cpf: '555.444.333-22', fone: '84 96666-1111', data: D10, valor: '6543.21', situacao: 'Entregue' })
    // W: sem documento, dois cadastros com o mesmo telefone (55 na frente num deles) → uma pessoa; parada há 100 dias
    const W1 = await pedido({ vendedor: VA, cliente: 'Wanda Sem Documento', fone: '+55 (84) 95555-2222', data: D100, valor: '800.00', situacao: 'Entregue' })
    const W2 = await pedido({ vendedor: VA, cliente: 'Wanda S. Documento', fone: '(84) 95555-2222', data: await dia(-95), valor: '200.00', situacao: 'Entregue' })
    // a fábrica (vendedor 0) e o sem vendedor: de ninguém
    const F1 = await pedido({ vendedor: '0', cliente: 'Fabiano Fabrica 83', cpf: '123.123.123-12', data: D40, valor: '999.00', situacao: 'Entregue' })
    const F2 = await pedido({ vendedor: '', cliente: 'Fabiano Fabrica 83', cpf: '123.123.123-12', data: D40, valor: '888.00', situacao: 'Entregue' })
    // o excluído no Tiny: não é venda (nem existe aqui)
    const E1 = await pedido({ vendedor: VA, cliente: 'Ernesto Excluido 83', cpf: '321.321.321-32', data: D40, valor: '777.00', situacao: 'Entregue' })
    await bd.exec(`insert into public.plt_pedidos_excluidos_tiny (pedido_id, erro) values (${E1.pid}, 'teste 83') on conflict do nothing`)

    // --- os pedidos em aberto da A (um de cada situação) ---
    const ab = {}
    ab.atrasado = await pedido({ vendedor: VA, cliente: 'Atrasado da A', fone: '84 91111-0001', data: D10, prevista: D3, valor: '599.00' })
    ab.saiNaoPronto = await pedido({ vendedor: VA, cliente: 'Sai Hoje Sem Pronto', fone: '84 91111-0002', data: D10, prevista: HOJE, valor: '399.00' })
    await prog(ab.saiNaoPronto.card, HOJE, 1)
    await bd.exec(`insert into public.plt_rotas_saida (data_entrega, caminhao_id, rota, sai_as) values ('${HOJE}', ${CAM}, 1, '09:30')`)
    ab.saiPronto = await pedido({ vendedor: VA, cliente: 'Sai Hoje Pronto', fone: '84 91111-0003', data: D10, prevista: HOJE, valor: '419.00', pronto: true })
    await prog(ab.saiPronto.card, HOJE, 1)
    ab.rotaOntem = await pedido({ vendedor: VA, cliente: 'Rota de Ontem', fone: '84 91111-0004', data: D10, prevista: AMANHA, valor: '1800.00', pronto: true })
    await prog(ab.rotaOntem.card, ONTEM, 1)
    ab.hojeSemCaminhao = await pedido({ vendedor: VA, cliente: 'Hoje Sem Caminhao', fone: '84 91111-0005', data: D10, prevista: HOJE, valor: '1100.00', pronto: true })
    ab.proximo = await pedido({ vendedor: VA, cliente: 'Proximo da A', fone: '84 91111-0006', data: D10, prevista: D5, valor: '649.00', qtd: 2 })
    ab.programadoFuturo = await pedido({ vendedor: VA, cliente: 'Programado Futuro', fone: '84 91111-0007', data: D10, prevista: D5, valor: '2087.00', pronto: true })
    await prog(ab.programadoFuturo.card, AMANHA, 2)
    ab.retiradaPronta = await pedido({ vendedor: VA, cliente: 'Retira Pronto', fone: '84 91111-0008', data: D10, prevista: D3, valor: '617.00', transportador: 'Retirada na loja', pronto: true })
    ab.retiradaNaoPronta = await pedido({ vendedor: VA, cliente: 'Retira Sem Pronto', fone: '84 91111-0009', data: D10, prevista: D3, valor: '3696.00', transportador: 'Retirada na loja' })
    // o ajuste de 23/12 (o caminhão programado para DEPOIS da data prevista)
    // caso 1: previsto para hoje, programado para amanhã, e ainda não pronto (1 de 2 não importa: vale a frase do ajuste)
    ab.hojeSaiDepois = await pedido({ vendedor: VA, cliente: 'Previsto Hoje Sai Depois', fone: '84 91111-0012', data: D10, prevista: HOJE, valor: '880.00', qtd: 2 })
    await prog(ab.hojeSaiDepois.card, AMANHA, 1)
    // caso 2: previsto para daqui a 3 dias, programado para daqui a 5
    ab.futuroSaiDepois = await pedido({ vendedor: VA, cliente: 'Previsto Futuro Sai Depois', fone: '84 91111-0013', data: D10, prevista: D3F, valor: '770.00', pronto: true })
    await prog(ab.futuroSaiDepois.card, D5, 1)
    // caso 3: já atrasado e programado para amanhã
    ab.atrasadoProgramado = await pedido({ vendedor: VA, cliente: 'Atrasado Programado', fone: '84 91111-0014', data: D10, prevista: D3, valor: '660.00', pronto: true })
    await prog(ab.atrasadoProgramado.card, AMANHA, 1)
    // caso 4: programado para a própria data prevista
    ab.programadoNoDia = await pedido({ vendedor: VA, cliente: 'Programado No Dia', fone: '84 91111-0015', data: D10, prevista: D5, valor: '550.00', pronto: true })
    await prog(ab.programadoNoDia.card, D5, 1)
    ab.semData = await pedido({ vendedor: VA, cliente: 'Sem Data da A', fone: '84 91111-0010', data: D10, valor: '25585.20' })
    ab.doB = await pedido({ vendedor: VB, cliente: 'Yolanda Segredo do B', cpf: '999.888.777-66', fone: '(84) 97777-5555', bairro: 'Bairro Secreto B', data: D3, prevista: D3, valor: '1234.00' })
    ab.canceladoVivo = await pedido({ vendedor: VA, cliente: 'Cancelado Nao Aparece', fone: '84 91111-0011', data: D3, prevista: D5, valor: '50.00', situacao: 'Cancelado' })

    const NUM_B = [Y1.numero, Z2.numero, ab.doB.numero]
    const RASTRO_B = /Yolanda|Segredo|Bairro Secreto|977775555|97777-5555|999888777|4321|6543|:1234[,}]|Fabiano|Fabrica|Ernesto|Excluido/
    const temNumeroB = (txt) => NUM_B.some((n) => txt.includes(String(n)))

    titulo('SESSAO-83 · a regra das vendas (venda, cancelado, devolvido, excluído, fábrica) e a pessoa')
    const est = async (p) => (await um(`select estado, vendedor, pessoa from public.plt_vendedor_vendas where pedido_id = ${p.pid}`))
    conferir((await est(X1)).estado === 'venda' && (await est(X2)).estado === 'cancelado' && (await est(X3)).estado === 'devolvido'
             && (await est(X4)).estado === 'cancelado', 'venda · cancelado · devolvido (o marcador) · cancelado E devolvido conta como cancelado',
             JSON.stringify([await est(X1), await est(X2), await est(X3), await est(X4)]))
    conferir((await est(E1)) === undefined, 'o excluído no Tiny não está no dado derivado')
    conferir((await est(F1)).vendedor === null && (await est(F2)).vendedor === null, 'a fábrica (0) e o sem vendedor ficam sem vendedor')
    conferir((await est(W1)).pessoa === (await est(W2)).pessoa && (await est(Z1)).pessoa === (await est(Z2)).pessoa
             && (await est(X1)).pessoa !== (await est(Z1)).pessoa,
             'a pessoa: o mesmo documento é uma pessoa; sem documento, o telefone só com dígitos e sem o 55 (dois cadastros) é uma pessoa')
    const conf0 = await um(`select plt_privado.fn_vv_conferir() as r`)
    conferir(conf0.r.pedidos_diferentes === 0 && conf0.r.pares_diferentes === 0 && conf0.r.pendentes === 0,
             'o derivado = o recontado do zero, depois de todas as gravações do teste', JSON.stringify(conf0.r))

    titulo('SESSAO-83 · os gatilhos: vendedor, cancelamento, marcador, documento e entrega')
    await bd.exec(`update public.pedidos set raw = jsonb_set(raw, '{id_vendedor}', '"8330002"') where id = ${X1.pid}`)
    conferir((await est(X1)).vendedor === VB, 'troca de vendedor no Tiny: o pedido passa ao outro vendedor')
    await bd.exec(`update public.pedidos set raw = jsonb_set(raw, '{id_vendedor}', '"8330001"') where id = ${X1.pid}`)
    await bd.exec(`update public.pedidos set situacao = 'Cancelado' where id = ${W2.pid}`)
    conferir((await est(W2)).estado === 'cancelado', 'cancelamento no Tiny: deixa de ser venda')
    await bd.exec(`update public.pedidos set situacao = 'Entregue' where id = ${W2.pid}`)
    await bd.exec(`update public.pedidos set marcadores = array['Devolvido'] where id = ${W2.pid}`)
    conferir((await est(W2)).estado === 'devolvido', 'o marcador "Devolvido" no Tiny: deixa de ser venda')
    await bd.exec(`update public.pedidos set marcadores = '{}' where id = ${W2.pid}`)
    const pessoaAntes = (await est(W1)).pessoa
    await bd.exec(`update public.clientes set cpf_cnpj = '777.777.777-77' where id = (select cliente_id from public.pedidos where id = ${W1.pid})`)
    conferir((await est(W1)).pessoa !== pessoaAntes, 'o documento do cliente no Tiny: a pessoa muda de chave')
    await bd.exec(`update public.clientes set cpf_cnpj = null where id = (select cliente_id from public.pedidos where id = ${W1.pid})`)
    conferir((await est(W1)).pessoa === pessoaAntes, '…e volta quando o documento sai')
    // a entrega no card do pedido (Y1 do B, para o prazo do B; X1 da A, no prazo)
    const entregar = async (p, d) => {
      await bd.exec(`select set_config('plt.entrega_maquinaria', 'on', true)`)
      await bd.exec(`update public.plt_cards set entrega_em = ('${d}'::date + time '15:00') at time zone 'America/Fortaleza' where id = ${p.card}`)
    }
    const conf1 = await um(`select plt_privado.fn_vv_conferir() as r`)
    conferir(conf1.r.pedidos_diferentes === 0 && conf1.r.pares_diferentes === 0, 'depois de cada mudança, o derivado continua = o recontado', JSON.stringify(conf1.r))

    titulo('SESSAO-83 · Pedido em aberto: os grupos e a situação de cada um')
    const clientesDe = async (auth, filtro = 'aberto', busca = null, depois = null, vendedor = null, limite = 50) =>
      (await logado(auth, `select public.plt_fn_vendedor_clientes(${vendedor ? `'${vendedor}'` : 'null'}, '${filtro}', ${busca === null ? 'null' : `'${busca.replace(/'/g, "''")}'`}, ${depois ? `'${depois}'` : 'null'}, ${limite}) as r`)).r
    const cA = await clientesDe(A)
    const linhaDe = (r, p) => r.linhas.find((l) => l.numero === p.numero)
    const G = { 1: 'atrasado', 2: 'hoje', 3: 'semcam', 4: 'prox', 5: 'retirar', 6: 'semdata' }
    const grupoDe = (p) => G[linhaDe(cA, p)?.grupo]
    conferir(cA.vendedor_ligado && cA.contagens.aberto === 14 && cA.linhas.length === 14, `A tem 14 pedidos em aberto (o cancelado e o do B fora): ${cA.contagens.aberto}`,
             JSON.stringify(cA.linhas.map((l) => [l.numero, l.cliente, l.grupo])))
    conferir(grupoDe(ab.atrasado) === 'atrasado' && grupoDe(ab.saiNaoPronto) === 'hoje' && grupoDe(ab.saiPronto) === 'hoje'
             && grupoDe(ab.rotaOntem) === 'atrasado' && grupoDe(ab.hojeSemCaminhao) === 'semcam' && grupoDe(ab.proximo) === 'prox'
             && grupoDe(ab.programadoFuturo) === 'prox' && grupoDe(ab.retiradaPronta) === 'retirar' && grupoDe(ab.retiradaNaoPronta) === 'atrasado'
             && grupoDe(ab.semData) === 'semdata',
             'cada pedido no seu grupo (a rota de ontem sem baixa é atraso; o programado para outro dia vai a "Próximos dias")',
             JSON.stringify(Object.fromEntries(Object.entries(ab).map(([k, p]) => [k, grupoDe(p)]))))
    conferir(grupoDe(ab.hojeSaiDepois) === 'prox' && grupoDe(ab.futuroSaiDepois) === 'prox' && grupoDe(ab.atrasadoProgramado) === 'atrasado'
             && grupoDe(ab.programadoNoDia) === 'prox',
             'o caminhão depois do previsto: casos 1 e 2 em "Próximos dias", o atrasado programado em "Atrasados", o programado no dia em "Próximos dias"',
             JSON.stringify([grupoDe(ab.hojeSaiDepois), grupoDe(ab.futuroSaiDepois), grupoDe(ab.atrasadoProgramado), grupoDe(ab.programadoNoDia)]))
    conferir(grupoDe(ab.retiradaPronta) !== 'atrasado', 'a retirada pronta nunca aparece como atrasada (mesmo com a data passada)')
    const ordem = cA.linhas.map((l) => l.grupo)
    conferir(ordem.every((g, i) => i === 0 || ordem[i - 1] <= g), 'a ordem na tela: atrasados · saem hoje · previstos para hoje · próximos · retirada · sem data', ordem.join(','))
    const nota = (p) => linhaDe(cA, p)?.situacao?.nota
    const dest = (p) => linhaDe(cA, p)?.situacao?.destaque
    conferir(nota(ab.saiNaoPronto) === 'Sai às 9h30 e ainda não ficou pronto' && dest(ab.saiNaoPronto) === true,
             'o que sai hoje sem estar pronto: "Sai às 9h30 e ainda não ficou pronto", em destaque', nota(ab.saiNaoPronto))
    conferir(nota(ab.saiPronto) === '1ª saída, às 9h30' && !dest(ab.saiPronto), '"1ª saída, às 9h30"', nota(ab.saiPronto))
    conferir(nota(ab.rotaOntem) === `Estava na rota de ${ONTEM.slice(8)}/${ONTEM.slice(5, 7)}, sem baixa` && dest(ab.rotaOntem) === true,
             '"Estava na rota de dd/mm, sem baixa", em destaque', nota(ab.rotaOntem))
    conferir(nota(ab.programadoFuturo) === `Programado para ${AMANHA.slice(8)}/${AMANHA.slice(5, 7)}, 2ª saída`, '"Programado para dd/mm, 2ª saída"', nota(ab.programadoFuturo))
    conferir(nota(ab.hojeSaiDepois) === `Previsto para hoje, sai em ${ddmm(AMANHA)}` && dest(ab.hojeSaiDepois) === true,
             'caso 1 (e não pronto, 2 peças): "Previsto para hoje, sai em dd/mm", em destaque', nota(ab.hojeSaiDepois))
    conferir(nota(ab.futuroSaiDepois) === `Previsto para ${ddmm(D3F)}, sai em ${ddmm(D5)}` && dest(ab.futuroSaiDepois) === true,
             'caso 2: "Previsto para dd/mm, sai em dd/mm", em destaque', nota(ab.futuroSaiDepois))
    conferir(nota(ab.atrasadoProgramado) === `Programado para ${ddmm(AMANHA)}, 1ª saída` && !dest(ab.atrasadoProgramado),
             'caso 3: o atrasado programado segue "Programado para dd/mm, 1ª saída"', nota(ab.atrasadoProgramado))
    conferir(nota(ab.programadoNoDia) === `Programado para ${ddmm(D5)}, 1ª saída` && !dest(ab.programadoNoDia)
             && nota(ab.programadoFuturo) === `Programado para ${ddmm(AMANHA)}, 2ª saída` && !dest(ab.programadoFuturo),
             'caso 4: programado no dia previsto ou antes, nada muda', `${nota(ab.programadoNoDia)} | ${nota(ab.programadoFuturo)}`)
    const prox = cA.linhas.filter((l) => l.grupo === 4).map((l) => l.numero)
    conferir(prox[0] === ab.hojeSaiDepois.numero && prox[1] === ab.futuroSaiDepois.numero && prox.length === 5,
             'casos 1 e 2 primeiro dentro de "Próximos dias"', prox.join(','))
    conferir(nota(ab.hojeSemCaminhao) === 'Sem caminhão marcado', '"Sem caminhão marcado"', nota(ab.hojeSemCaminhao))
    conferir(nota(ab.proximo) === '0 de 2 peças prontas' && linhaDe(cA, ab.proximo).situacao.estado === 'no_pcp', '"0 de 2 peças prontas", No PCP', nota(ab.proximo))
    conferir(nota(ab.atrasado) === 'Peça ainda não ficou pronta', '"Peça ainda não ficou pronta"', nota(ab.atrasado))
    conferir(nota(ab.retiradaPronta) === 'Esperando o cliente retirar' && nota(ab.retiradaNaoPronta) === 'Retirada na loja · peça ainda não ficou pronta',
             'a retirada: "Esperando o cliente retirar" / "Retirada na loja · …"', `${nota(ab.retiradaPronta)} | ${nota(ab.retiradaNaoPronta)}`)
    // "Não entregue: motivo, combinado para dd/mm" (a última resposta)
    await bd.exec(`insert into public.plt_eventos (card_id, tipo, origem, observacao, dados)
                     values (${ab.proximo.card}, 'entrega_nao_realizada', 'interface', 'Cliente ausente',
                             jsonb_build_object('motivo', 'Cliente ausente', 'data_combinada', '${D5}'))`)
    // a reserva da logística que vale
    const cA2 = await clientesDe(A)
    conferir(linhaDe(cA2, ab.proximo).situacao.nota === `Não entregue: Cliente ausente, combinado para ${D5.slice(8)}/${D5.slice(5, 7)}`,
             '"Não entregue: {motivo}", com a data combinada', linhaDe(cA2, ab.proximo).situacao.nota)
    const g = cA.grupos
    conferir(g['1'] === 4 && g['2'] === 2 && g['3'] === 1 && g['4'] === 5 && g['5'] === 1 && g['6'] === 1, 'as contagens de cada grupo', JSON.stringify(g))
    // a busca dentro do filtro
    const bNome = await clientesDe(A, 'aberto', 'sai hoje')
    const bNum = await clientesDe(A, 'aberto', String(ab.semData.numero))
    const bFone = await clientesDe(A, 'aberto', '91111-0004')
    conferir(bNome.linhas.length === 2 && bNum.linhas.length === 1 && bNum.linhas[0].numero === ab.semData.numero && bFone.linhas.length === 1
             && bFone.linhas[0].numero === ab.rotaOntem.numero, 'a busca em "Pedido em aberto": nome (sem acento), número do pedido e telefone',
             JSON.stringify([bNome.linhas.length, bNum.linhas.length, bFone.linhas.length]))
    // o cursor: 4 por página, sem repetir e sem pular
    let vistos = []
    let cur = null
    for (let k = 0; k < 5; k += 1) {
      const pg = await clientesDe(A, 'aberto', null, cur, null, 4)
      vistos = vistos.concat(pg.linhas.map((l) => l.numero))
      if (!pg.tem_mais) break
      cur = pg.depois
    }
    conferir(vistos.length === 14 && new Set(vistos).size === 14 && JSON.stringify(vistos) === JSON.stringify(cA.linhas.map((l) => l.numero)),
             'o "Ver mais" (cursor, 4 por vez): todos, na mesma ordem, sem repetir', vistos.join(','))
    // a página que corta "Próximos dias" no meio (1 por vez): a sub-ordem dos casos 1 e 2 vale também no cursor
    let um1 = []
    cur = null
    for (let k = 0; k < 20; k += 1) {
      const pg = await clientesDe(A, 'aberto', null, cur, null, 1)
      um1 = um1.concat(pg.linhas.map((l) => l.numero))
      if (!pg.tem_mais) break
      cur = pg.depois
    }
    conferir(JSON.stringify(um1) === JSON.stringify(cA.linhas.map((l) => l.numero)),
             'o cursor de 1 em 1 passa por "Próximos dias" com os casos 1 e 2 primeiro, na mesma ordem', um1.join(','))

    titulo('SESSAO-83 · Sem comprar há 60/90/180 dias e Todos')
    const s60 = await clientesDe(A, '60')
    const nomes = (r) => r.linhas.map((l) => l.cliente)
    conferir(nomes(s60).includes('Xavier Cliente da A') && nomes(s60).some((n) => n.startsWith('Wanda')) && !nomes(s60).includes('Zuleica Duas Lojas'),
             'sem comprar há 60 dias: quem comprou depois com outro vendedor (a Zuleica) sai da lista', JSON.stringify(nomes(s60)))
    const zTodos = (await clientesDe(A, 'todos')).linhas.find((l) => l.cliente === 'Zuleica Duas Lojas')
    conferir(zTodos && zTodos.pedidos === 1 && Number(zTodos.total) === 700 && zTodos.ultima === D100 && zTodos.dias === 100,
             'em "Todos" a Zuleica (comprou com A há 100 dias e com B há 10) aparece com 1 pedido, o total e a ÚLTIMA COMPRA COM A (não insinua a venda do B)', JSON.stringify(zTodos))
    const zB = (await clientesDe(B, 'todos')).linhas.find((l) => l.cliente === 'Zuleica Duas Lojas')
    conferir(zB && zB.ultima === D10, 'e para o B, a última compra dela com o B', JSON.stringify(zB))
    const xLinha = s60.linhas.find((l) => l.cliente === 'Xavier Cliente da A')
    conferir(xLinha.pedidos === 1 && Number(xLinha.total) === 500, 'cancelado e devolvido não somam (o Xavier: 1 pedido, R$ 500)', JSON.stringify(xLinha))
    const totais = s60.linhas.map((l) => Number(l.total))
    conferir(totais.every((t, i) => i === 0 || totais[i - 1] >= t), 'sem comprar: o maior total primeiro', totais.join(','))
    const td = (await clientesDe(A, 'todos')).linhas.map((l) => l.ultima)
    conferir(td.every((d, i) => i === 0 || td[i - 1] >= d), 'todos: a compra mais recente primeiro', td.join(','))
    const c180 = (await clientesDe(A, '180')).linhas
    conferir(c180.length === 1 && c180[0].cliente === 'Xavier Cliente da A' && (await clientesDe(A, '90')).contagens['90'] === 2,
             'os cortes de 90 e 180 dias', JSON.stringify(c180.map((l) => l.cliente)))
    let pTodos = []
    cur = null
    for (let k = 0; k < 30; k += 1) {
      const pg = await clientesDe(A, 'todos', null, cur, null, 2)
      pTodos = pTodos.concat(pg.linhas.map((l) => l.pessoa))
      if (!pg.tem_mais) break
      cur = pg.depois
    }
    const todosA = await clientesDe(A, 'todos', null, null, null, 100)
    conferir(pTodos.length === todosA.contagens.todos && new Set(pTodos).size === pTodos.length,
             `o cursor de "Todos" (2 por vez): ${pTodos.length} pessoas, sem repetir`, `${pTodos.length} × ${todosA.contagens.todos}`)
    const bDoc = await clientesDe(A, 'todos', '111.222.333')
    const bNumL = await clientesDe(A, 'todos', String(X1.numero))
    const bTel = await clientesDe(A, '60', '95555 2222')
    conferir(bDoc.linhas.length === 1 && bNumL.linhas.length === 1 && bNumL.linhas[0].cliente === 'Xavier Cliente da A' && bTel.linhas.length === 1,
             'a busca na lista: documento, número do pedido e telefone (dentro do filtro)', JSON.stringify([bDoc.linhas.length, bNumL.linhas.length, bTel.linhas.length]))

    titulo('SESSAO-83 · a janela do cliente: só os pedidos feitos com ele')
    const pX = xLinha.pessoa
    const jX = (await logado(A, `select public.plt_fn_vendedor_cliente('${pX}') as r`)).r
    conferir(jX.lista.length === 4 && jX.pedidos === 1 && Number(jX.total) === 500
             && jX.lista.filter((p) => p.estado === 'cancelado').length === 2 && jX.lista.some((p) => p.estado === 'devolvido'),
             'a janela: os 4 pedidos com ele (cancelado e devolvido aparecem), mas o total e a contagem só das vendas', JSON.stringify(jX.lista.map((p) => [p.numero, p.estado])))
    const jZ = (await logado(A, `select public.plt_fn_vendedor_cliente('${zTodos.pessoa}') as r`)).r
    conferir(jZ.lista.length === 1 && jZ.lista[0].numero === Z1.numero && !temNumeroB(JSON.stringify(jZ)) && !/6543/.test(JSON.stringify(jZ)),
             'cliente que comprou com os dois: A vê só o pedido de A', JSON.stringify(jZ.lista.map((p) => p.numero)))
    const jVivo = (await logado(A, `select public.plt_fn_vendedor_cliente('${linhaDe(cA, ab.saiNaoPronto).pessoa}') as r`)).r
    conferir(jVivo.lista[0].situacao?.nota === 'Sai às 9h30 e ainda não ficou pronto' && jVivo.lista[0].itens[0].startsWith('1x '),
             'na janela o vivo tem a mesma situação da lista, e os itens "1x …"', JSON.stringify(jVivo.lista[0]))
    const pessoaY = (await um(`select pessoa from public.plt_vendedor_vendas where pedido_id = ${Y1.pid}`)).pessoa
    const erroY = await erroDe(A, `select public.plt_fn_vendedor_cliente('${pessoaY}') as r`)
    conferir(erroY && /não está entre os seus/.test(erroY), 'a janela de um cliente exclusivo do B, pedida pela A: recusada sem dizer nada dele', erroY)

    titulo('SESSAO-83 · Meus resultados batem com a consulta direta')
    // pedidos do mês atual e do anterior (para a comparação), da A
    const ini = (await um(`select date_trunc('month', '${HOJE}'::date)::date::text as d, (date_trunc('month', '${HOJE}'::date) - interval '1 month')::date::text as a,
                                  extract(day from '${HOJE}'::date)::int as dd`))
    const noMes = async (n) => (await um(`select ('${ini.d}'::date + ${n})::text as d`)).d
    const noAnt = async (n) => (await um(`select ('${ini.a}'::date + ${n})::text as d`)).d
    if (ini.dd > 1) {
      await pedido({ vendedor: VA, cliente: 'Xavier Cliente da A', cpf: '111.222.333-44', data: await noMes(0), valor: '1000.00', situacao: 'Entregue', qtd: 2 })
      await pedido({ vendedor: VA, cliente: 'Novo do Mes', cpf: '222.000.000-01', data: await noMes(0), valor: '300.00', situacao: 'Entregue',
                     codigo: 'S83N', descricao: 'Mesa Teste 83 - Preta - 80 x 75 x 45', qtd: 3 })
      await pedido({ vendedor: VA, cliente: 'Lampada do Mes', cpf: '222.000.000-02', data: await noMes(0), valor: '40.00', situacao: 'Entregue',
                     codigo: 'S83L', descricao: 'Lampada Teste 83', qtd: 9 })
      await pedido({ vendedor: VA, cliente: 'Cancelado do Mes', cpf: '222.000.000-03', data: await noMes(0), valor: '1748.00', situacao: 'Cancelado' })
    }
    await pedido({ vendedor: VA, cliente: 'Do Mes Anterior', cpf: '222.000.000-04', data: await noAnt(0), valor: '450.00', situacao: 'Entregue' })
    const res = (await logado(A, `select public.plt_fn_vendedor_resultados() as r`)).r
    const per = res.periodo
    const dir = await um(CONSULTA_DIRETA(VA, per.de, per.ate))
    const dirA = await um(CONSULTA_DIRETA(VA, per.de_antes, per.ate_antes))
    conferir(res.numeros.vendas === dir.vendas && Number(res.numeros.faturamento) === Number(dir.faturamento) && res.numeros.clientes === dir.clientes
             && res.quem.novos === dir.novos && res.quem.voltaram === dir.voltaram && res.fora.cancelados === dir.cancelados && res.fora.devolvidos === dir.devolvidos,
             `o mês atual até ontem (${per.de} a ${per.ate}): vendas, faturamento, clientes, novos, voltaram e cancelados = a consulta direta`,
             JSON.stringify([res.numeros, res.quem, res.fora, dir]))
    conferir(res.numeros.vendas_antes === dirA.vendas && Number(res.numeros.faturamento_antes) === Number(dirA.faturamento) && res.numeros.clientes_antes === dirA.clientes
             && res.quem.novos_antes === dirA.novos && res.quem.voltaram_antes === dirA.voltaram,
             `os mesmos dias do mês anterior (${per.de_antes} a ${per.ate_antes}) = a consulta direta`, JSON.stringify([res.numeros, dirA]))
    const diasMes = Number((await um(`select (date '${per.ate}' - date '${per.de}') as n`)).n)
    const diasAnt = Number((await um(`select (date '${per.ate_antes}' - date '${per.de_antes}') as n`)).n)
    conferir(ini.dd === 1 ? res.sem_dias_fechados : (per.ate === (await dia(-1)) && diasAnt <= diasMes),
             'o período: do dia 1 até ontem; o anterior, os mesmos dias (ou até o último dia dele)', JSON.stringify(per))
    if (ini.dd > 1) {
      const un = res.moveis.map((m) => m.unidades)
      conferir(res.moveis.some((m) => m.descricao.startsWith('Mesa Teste 83') && m.unidades === 3) && un.every((u, i) => i === 0 || un[i - 1] >= u)
               && !res.moveis.some((m) => /Lampada/.test(m.descricao)),
               'os móveis que mais vendeu: em unidades, só móvel (a lâmpada fica fora)', JSON.stringify(res.moveis))
      conferir(res.fora.cancelados >= 1 && Number(res.fora.valor_cancelados) >= 1748, 'o cancelado do mês fora da conta, em número e valor', JSON.stringify(res.fora))
    }
    conferir(res.grafico.length === 6 && res.grafico[5].mes === res.mes, 'o gráfico: seis meses, o escolhido por último', JSON.stringify(res.grafico.map((m) => m.mes)))
    const mesAnt = res.meses[1]
    if (mesAnt) {
      const resAnt = (await logado(A, `select public.plt_fn_vendedor_resultados(null, '${mesAnt}-01') as r`)).r
      const fim = (await um(`select (date '${mesAnt}-01' + interval '1 month' - interval '1 day')::date::text as d`)).d
      const dirM = await um(CONSULTA_DIRETA(VA, `${mesAnt}-01`, fim))
      conferir(!resAnt.mes_aberto && resAnt.periodo.ate === fim && resAnt.numeros.vendas === dirM.vendas
               && Number(resAnt.numeros.faturamento) === Number(dirM.faturamento) && resAnt.corte === null,
               'o mês fechado: inteiro contra inteiro, = a consulta direta', JSON.stringify([resAnt.periodo, resAnt.numeros, dirM]))
    }
    // revisão r1: o mês fechado de 30 dias contra o anterior de 31 — o dia 31 do anterior entra no "antes"
    const mes30 = []
    for (const m of res.meses.slice(1)) {
      const r30 = await um(`select extract(day from (date '${m}-01' + interval '1 month' - interval '1 day'))::int as dias,
                                   (date '${m}-01' - interval '1 day')::date::text as fim_ant,
                                   (date '${m}-01' - interval '1 month')::date::text as ini_ant,
                                   extract(day from (date '${m}-01' - interval '1 day'))::int as dias_ant`)
      if (r30.dias === 30 && r30.dias_ant === 31) mes30.push({ m, ...r30 })
    }
    conferir(mes30.length > 0, 'há um mês de 30 dias depois de um de 31 entre os meses do vendedor (o caso de novembro)', JSON.stringify(res.meses))
    if (mes30.length) {
      const { m, fim_ant, ini_ant } = mes30[0]
      await pedido({ vendedor: VA, cliente: 'Do Dia 31', cpf: '222.000.000-31', data: fim_ant, valor: '310.00', situacao: 'Entregue' })
      const r30 = (await logado(A, `select public.plt_fn_vendedor_resultados(null, '${m}-01') as r`)).r
      const dir30 = await um(CONSULTA_DIRETA(VA, ini_ant, fim_ant))
      conferir(r30.periodo.de_antes === ini_ant && r30.periodo.ate_antes === fim_ant,
               `o mês fechado ${m} compara com o anterior inteiro (${ini_ant} a ${fim_ant}, o dia 31 incluído)`, JSON.stringify(r30.periodo))
      conferir(r30.numeros.vendas_antes === dir30.vendas && Number(r30.numeros.faturamento_antes) === Number(dir30.faturamento)
               && r30.numeros.clientes_antes === dir30.clientes && r30.quem.novos_antes === dir30.novos && r30.quem.voltaram_antes === dir30.voltaram,
               'os números de "antes" do mês fechado = a consulta direta do mês anterior inteiro (com o pedido do dia 31)', JSON.stringify([r30.numeros, r30.quem, dir30]))
    }
    // entregas no prazo (a entrega do card, contra a data prevista)
    await entregar(ab.atrasado, ONTEM)       // previsto para 3 dias atrás → fora do prazo
    await entregar(ab.hojeSemCaminhao, ONTEM) // previsto para hoje → no prazo
    const resP = (await logado(A, `select public.plt_fn_vendedor_resultados() as r`)).r
    const ontemNoMes = (await um(`select date '${ONTEM}' >= date_trunc('month', '${HOJE}'::date)::date as v`)).v
    conferir(!ontemNoMes || (resP.prazo.entregues === 2 && resP.prazo.no_prazo === 1),
             'entregas no prazo: dos entregues no período, quantos até a data prevista (1 de 2)', JSON.stringify(resP.prazo))
    const resVelho = (await logado(A, `select public.plt_fn_vendedor_resultados(null, '${res.meses.at(-1)}-01') as r`)).r
    conferir(resVelho.prazo.sem_registro === (resVelho.periodo.ate < '2026-10-19'), 'antes de 19/10/2026: "Sem registro"', JSON.stringify(resVelho.prazo))

    titulo('SESSAO-83 · A PROVA: o vendedor A nunca recebe nada do B nem da fábrica')
    const respostas = []
    for (const f of ['aberto', '60', '90', '180', 'todos']) {
      for (const busca of [null, 'Yolanda', 'Segredo', '97777', '97777-5555', '999.888.777-66', '99988877766', ...NUM_B.map(String), 'Fabiano', 'Ernesto', '123.123.123-12']) {
        respostas.push(JSON.stringify(await clientesDe(A, f, busca)))
      }
    }
    for (const m of res.meses) respostas.push(JSON.stringify((await logado(A, `select public.plt_fn_vendedor_resultados(null, '${m}-01') as r`)).r))
    for (const l of todosA.linhas) respostas.push(JSON.stringify((await logado(A, `select public.plt_fn_vendedor_cliente('${l.pessoa}') as r`)).r))
    const vazou = respostas.filter((t) => RASTRO_B.test(t) || temNumeroB(t))
    conferir(vazou.length === 0, `${respostas.length} respostas das 3 portas como A (todos os filtros, a busca pelo nome, telefone, documento e número de B e da fábrica, todos os meses, todas as janelas): nada de B`,
             vazou.slice(0, 2).join(' | ').slice(0, 600))
    const buscaB = await clientesDe(A, 'todos', 'Yolanda')
    conferir(buscaB.linhas.length === 0, 'a busca pelo nome de um cliente exclusivo do B volta vazia para A')
    const outro = await erroDe(A, `select public.plt_fn_vendedor_clientes('${idB}') as r`)
    const outroR = await erroDe(A, `select public.plt_fn_vendedor_resultados('${idB}') as r`)
    conferir(outro && outroR && /outro vendedor/.test(outro), 'o vendedor comum não escolhe outro vendedor (recusa, decidido no servidor)', outro)
    conferir(cA.ver_todos === false && cA.vendedores.length === 0, 'o vendedor comum não recebe a lista de vendedores (sem seletor)')
    const cB = await clientesDe(B, 'todos')
    conferir(cB.linhas.some((l) => l.cliente === 'Zuleica Duas Lojas' && Number(l.total) === 6543.21) && !JSON.stringify(cB).includes('Xavier'),
             'e o contrário: B vê a Zuleica só com o dele, e nada do Xavier (exclusivo de A)')
    const semP = await erroDe(SEM, `select public.plt_fn_vendedor_clientes() as r`)
    conferir(semP && /permissão/.test(semP), 'sem a permissão do painel: recusado', semP)
    const anon = await erroDe('', `select public.plt_fn_vendedor_clientes() as r`, 'anon')
    conferir(!!anon, 'o visitante (sem login) nem chama')
    const adm = await clientesDe(ADM)
    conferir(adm.ver_todos && adm.vendedores.length >= 2 && adm.vendedor_id === idA && adm.contagens.aberto === 14,
             'quem vê todos: sem escolha, abre no primeiro vendedor ligado (pelo nome); não existe "Todos"', JSON.stringify([adm.vendedor_id, adm.vendedores]))
    const admB = await clientesDe(ADM, 'todos', null, null, idB)
    conferir(admB.vendedor_id === idB && admB.linhas.some((l) => l.cliente === 'Yolanda Segredo do B'), 'e escolhe o vendedor no "Ver como"')

    titulo('SESSAO-83 · o ensaio de volume (banco local)')
    // ×100 do vendedor de verdade (~3 mil pessoas, ~3,7 mil pedidos): 3.000 pessoas × 100 = 300 mil pares
    // é pesado demais para o banco local; o ensaio enche o vendedor A com 60 mil pedidos e 30 mil
    // pessoas DIRETO no derivado (o caminho de leitura das portas é o mesmo) e mede o p95.
    await bd.exec(`
      insert into public.plt_vendedor_vendas (pedido_id, numero, vendedor, pessoa, cliente_id, data, valor, estado, primeira, itens)
      select 90000000 + g, 90000000 + g, '${VA}', md5('ens' || (g % 30000))::uuid, null, '${HOJE}'::date - (g % 400), 100 + (g % 900),
             case when g % 23 = 0 then 'cancelado' when g % 41 = 0 then 'devolvido' else 'venda' end,
             '${HOJE}'::date - 400 + (g % 30000) % 300,
             jsonb_build_array(jsonb_build_object('p', 9983301 + (g % 2), 'd', 'Móvel ' || (g % 40), 'q', 1 + g % 3, 'v', 100))
        from generate_series(1, 60000) g;
      insert into public.plt_vendedor_clientes (vendedor, pessoa, pedidos, total, ultima_com_ele, ultima_loja, nome, telefone, busca)
      select '${VA}', md5('ens' || k)::uuid, 2, 1000 + k % 5000, '${HOJE}'::date - (k % 400), '${HOJE}'::date - (k % 380),
             'Pessoa Ensaio ' || k, '8490000' || lpad(k::text, 4, '0'), 'pessoa ensaio ' || k || ' 8490000' || lpad(k::text, 4, '0')
        from generate_series(0, 29999) k;
      insert into public.plt_vendedor_dia (vendedor, dia, vendas, valor)
      select '${VA}', '${HOJE}'::date - d, 150, 150000 from generate_series(1, 400) d
      on conflict (vendedor, dia) do update set vendas = excluded.vendas, valor = excluded.valor;
      analyze public.plt_vendedor_vendas; analyze public.plt_vendedor_clientes; analyze public.plt_vendedor_dia;`)
    // SESSAO-102: pelo ajudante (mede de novo até 3 vezes antes de reprovar; o teto é o mesmo)
    const medir = async (rotulo, sql, teto) => {
      let p95 = Infinity
      await velocidade(`${rotulo} (teto do ensaio local ≤ ${teto} ms)`, async () => {
        const t = []
        for (let k = 0; k < 12; k += 1) {
          const ini2 = velocidade.agora()
          await logado(A, sql)
          t.push(velocidade.agora() - ini2)
        }
        t.sort((a, b) => a - b)
        p95 = Math.min(p95, t[Math.ceil(t.length * 0.95) - 1])
        return t[Math.ceil(t.length * 0.95) - 1]
      }, (ms) => ms <= teto, { texto: (ms) => `p95 ${ms.toFixed(1)} ms` })
      return p95
    }
    await medir('Meus clientes · pedidos em aberto', `select public.plt_fn_vendedor_clientes() as r`, 150)
    await medir('Meus clientes · sem comprar há 60 dias', `select public.plt_fn_vendedor_clientes(null, '60') as r`, 150)
    await medir('Meus clientes · todos, a 3ª página', `select public.plt_fn_vendedor_clientes(null, 'todos', null, '${(await clientesDe(A, 'todos', null, null, null, 100)).depois}') as r`, 150)
    await medir('Meus clientes · busca pelo nome', `select public.plt_fn_vendedor_clientes(null, 'todos', 'ensaio 2999') as r`, 200)
    await medir('a janela do cliente', `select public.plt_fn_vendedor_cliente(md5('ens5')::uuid) as r`, 100)
    await medir('Meus resultados', `select public.plt_fn_vendedor_resultados() as r`, 300)
    const plano = (await linhas(`explain select * from public.plt_vendedor_clientes c where c.vendedor = '${VA}' and c.ultima_loja <= '${HOJE}'::date - 60 order by c.total desc, c.pessoa limit 51`)).map((r) => r['QUERY PLAN']).join(' ')
    conferir(!/Seq Scan on plt_vendedor_clientes/.test(plano), 'sem comprar: pelo índice (sem varredura sequencial)', plano.slice(0, 300))
    const plano2 = (await linhas(`explain select * from public.plt_vendedor_vendas v where v.vendedor = '${VA}' and v.data between '${HOJE}'::date - 30 and '${HOJE}'::date`)).map((r) => r['QUERY PLAN']).join(' ')
    conferir(!/Seq Scan on plt_vendedor_vendas/.test(plano2), 'o período do vendedor: pelo índice', plano2.slice(0, 300))
    const plano3 = (await linhas(`explain select * from public.plt_vendedor_clientes c where c.vendedor = '${VA}' order by coalesce(c.ultima_com_ele, date '1900-01-01') desc, c.pessoa limit 51`)).map((r) => r['QUERY PLAN']).join(' ')
    conferir(/plt_vendedor_clientes_ultima_idx/.test(plano3), 'todos: a última compra com o vendedor pelo índice', plano3.slice(0, 300))
  } finally {
    await bd.exec('rollback')
  }
}
