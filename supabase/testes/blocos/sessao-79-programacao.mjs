/**
 * SESSAO-79 · A Programação de caminhão sem pedido esquecido.
 *
 * Prova, num banco de teste e numa transação desfeita no fim (nada fica):
 *   1. a retirada ("Retirada", "Retirada na fábrica") sai da lista "sem
 *      programação", das cidades, dos bairros, do calendário e do painel; a
 *      entrega ("Retirada - SHAOLIM TRANSPORTES", "Shaolin Transportes",
 *      "Entrega própria") fica; trocar o transporte faz entrar e sair; a
 *      retirada programada continua entre as programadas;
 *   2. o selo do transporte (só quando não é entrega própria) e o "Pronto há N dias";
 *   3. a etapa desativada: nenhuma porta leva peça para ela (a tela, a porta de
 *      mover e o fato gravado direto, como a API), a peça que já estava nela
 *      continua no quadro e na janela (com ativa = false) e sai normalmente; a
 *      atualização desativa só a "ENTREGUE" de LIMPEZA E EMBALAGEM que não conclui;
 *   4. o "não entregue" com a data combinada (obrigatória na reagendada, recusada
 *      no cancelado, de hoje em diante), a data do pedido mudada na plataforma com
 *      o fato, o "Já colocar na rota" (só quem programa; mesmo caminhão e rota, no
 *      fim da ordem) e o selo "Não entregue em …" na lista;
 *   5. o aviso diário: só com pedido na situação, um por pessoa de logística e
 *      admin, rodar de novo não duplica, a retirada não entra.
 */
import { readFile } from 'node:fs/promises'
import path from 'node:path'

const MINHAS = [
  '20261210110000_plt_programacao_sem_retirada.sql',
  '20261210120000_plt_etapa_desativada.sql',
  '20261210130000_plt_nao_entregue_com_data_e_aviso.sql',
]

export default async function blocoProgramacao79({ bd, conferir, velocidade, titulo, MIGRATIONS }) {
  titulo('SESSAO-79 · as três atualizações reaplicam por cima (os blocos de cima reaplicaram as antigas — E-81)')
  for (const m of MINHAS) {
    await bd.exec(await readFile(path.join(MIGRATIONS, m), 'utf8'))
    await bd.exec(await readFile(path.join(MIGRATIONS, m), 'utf8'))
  }
  conferir(true, 'as três rodam duas vezes seguidas sem erro')

  const um = async (sql) => (await bd.query(sql)).rows[0]
  const linhas = async (sql) => (await bd.query(sql)).rows
  const como = (auth) => bd.exec(`select set_config('request.jwt.claim.sub', '${auth ?? ''}', false)`)
  const j = (o) => `'${JSON.stringify(o).replace(/'/g, "''")}'::jsonb`
  const logado = async (auth, sql) => {
    await bd.exec('savepoint l79')
    try {
      await como(auth)
      const r = await um(sql)
      await bd.exec('release savepoint l79')
      return r
    } catch (e) {
      await bd.exec('rollback to savepoint l79')
      throw e
    } finally {
      await como('')
    }
  }
  const erroDe = async (auth, sql) => {
    try {
      await logado(auth, sql)
      return null
    } catch (e) {
      return e.message
    }
  }

  const formas = await um(`
    select count(*)::int as n,
           bool_and(has_function_privilege('authenticated', p.oid, 'execute')) as logado,
           bool_or(has_function_privilege('anon', p.oid, 'execute')) as anonimo
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and p.proname = 'plt_fn_entrega_nao_realizada'`)
  conferir(formas.n === 1 && formas.logado && !formas.anonimo,
           '"não entregue": uma forma só (a de 5 parâmetros), para quem está logado, nunca anônimo', JSON.stringify(formas))
  const priv = await um(`
    select bool_or(has_function_privilege('authenticated', p.oid, 'execute')) as logado,
           bool_or(has_function_privilege('anon', p.oid, 'execute')) as anonimo
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'plt_privado'
       and p.proname in ('fn_eh_retirada', 'fn_transporte_selo', 'fn_transportador_comparavel', 'fn_mudar_data_entrega',
                         'fn_motivo_pede_data', 'fn_avisar_prontos_sem_programacao', 'fn_validar_etapa_ativa')`)
  conferir(!priv.logado && !priv.anonimo, 'as regras novas são privadas (ninguém de fora executa)')

  titulo('SESSAO-79 · a regra única de "o cliente retira"')
  const regra = await linhas(`
    select t, plt_privado.fn_eh_retirada(t) as retira, plt_privado.fn_transporte_selo(t) as selo
      from unnest(array['Retirada', 'Retirada na fábrica', '  RETIRADA   NA  LOJA ', 'retirada',
                        'Retirada - SHAOLIM TRANSPORTES', 'Shaolin Transportes', 'Entrega própria',
                        'Entrega própria - PA', '', null, 'Retiradas']) as t`)
  const por = Object.fromEntries(regra.map((r) => [r.t ?? 'NULO', r]))
  conferir(por['Retirada'].retira && por['Retirada na fábrica'].retira && por['  RETIRADA   NA  LOJA '].retira && por['retirada'].retira,
           '"Retirada", "Retirada na fábrica", "retirada na loja" (com espaço sobrando e maiúscula) = o cliente retira')
  conferir(!por['Retirada - SHAOLIM TRANSPORTES'].retira && !por['Shaolin Transportes'].retira && !por['Entrega própria'].retira
           && !por[''].retira && !por['NULO'].retira && !por['Retiradas'].retira,
           '"Retirada - SHAOLIM TRANSPORTES", transportadora, entrega própria e vazio = entrega')
  conferir(por['Shaolin Transportes'].selo === 'Shaolin Transportes' && por['Retirada - SHAOLIM TRANSPORTES'].selo === 'Retirada - SHAOLIM TRANSPORTES'
           && por['Entrega própria'].selo === null && por['Entrega própria - PA'].selo === null && por[''].selo === null && por['NULO'].selo === null,
           'o selo do transporte: só quando não é entrega própria (nem vazio)', JSON.stringify(regra.map((r) => r.selo)))

  await bd.exec('begin')
  try {
    const ADM = '00000000-0000-0000-0000-0000000079a1'
    const LOG = '00000000-0000-0000-0000-0000000079a2'
    const ENT = '00000000-0000-0000-0000-0000000079a3'
    const OPE = '00000000-0000-0000-0000-0000000079a4'
    await bd.exec(`
      insert into public.plt_usuarios (nome, email, cpf, usuario, papel, auth_user_id, modulos) values
        ('Admin 79', 'adm79@teste.com', '79000000001', 'adm.79', 'admin', '${ADM}', array['fabrica']),
        ('Logística 79', 'log79@teste.com', '79000000002', 'log.79', 'logistica', '${LOG}', array['fabrica']),
        ('Entregador 79', 'ent79@teste.com', '79000000003', 'ent.79', 'operador', '${ENT}', array['entregas']),
        ('Operador 79', 'ope79@teste.com', '79000000004', 'ope.79', 'operador', '${OPE}', array['fabrica']);
      insert into public.plt_usuario_setores (usuario_id, setor_id)
        select u.id, s.id from public.plt_usuarios u, public.plt_setores s
         where (u.usuario, s.codigo) in (('log.79', 'aguardo'), ('ent.79', 'rotas'));
      update public.plt_setores set qualidade_envio_tipos = '{}', qualidade_recebimento_tipos = '{}'
       where codigo in ('aguardo', 'rotas', 'devolucao', 'pcp');
      insert into public.produtos (tiny_id, codigo, descricao, classe, situacao, unidade)
        values (9979001, 'SX79A', 'Cômoda Teste 79', 'F', 'A', 'un') on conflict (tiny_id) do nothing;
      insert into public.plt_caminhoes (nome, placa) values ('Baú 79', 'TST7979');`)
    const id = async (sql) => Number((await um(sql)).id)
    const AGU = await id(`select id from public.plt_setores where codigo = 'aguardo'`)
    const CAM = await id(`select id from public.plt_caminhoes where placa = 'TST7979'`)
    const HOJE = (await um(`select ((now() at time zone 'America/Fortaleza')::date)::text as d`)).d
    const dia = async (n) => (await um(`select ('${HOJE}'::date + ${n})::text as d`)).d
    const ONTEM = await dia(-1)
    const AMANHA = await dia(1)
    const DEPOIS = await dia(2)
    const brasil = (iso) => iso.split('-').reverse().join('/')

    const pedido = (numero, transportador, cidade = 'Natal', bairro = 'Centro', prevista = ONTEM) => ({
      id: String(7979000 + (numero % 1000)), numero: String(numero), data_pedido: brasil(ONTEM), data_prevista: brasil(prevista),
      situacao: 'Preparando envio', total_produtos: '500.00', total_pedido: '500.00', valor_frete: '0.00',
      forma_pagamento: 'pix', meio_pagamento: '', forma_envio: 'X', parcelas: [], marcadores: [],
      obs: '', obs_interna: '', nome_vendedor: 'Vendedora 79', codigo_rastreamento: '', url_rastreamento: '',
      nome_transportador: transportador,
      cliente: { codigo: '', nome: `Cliente Teste 79 ${numero}`, nome_fantasia: '', tipo_pessoa: 'F', cpf_cnpj: '', ie: '', rg: '',
                 endereco: 'Rua Teste 79', numero: '79', complemento: '', bairro, cep: '59000-790', cidade,
                 uf: 'RN', fone: '84999997979', email: '' },
      itens: [{ item: { id_produto: '', codigo: 'SX79A', descricao: 'Cômoda Teste 79', unidade: 'UN', quantidade: '1.00', valor_unitario: '100.00' } }],
    })
    const gravar = async (p) => {
      const r = await um(`select public.fn_upsert_pedido(p => ${j(p)}, p_tipo => 'inclusao_pedido', p_tiny_id => ${Number(p.id)}, p_origem => 'webhook')::int as id`)
      await bd.exec('set constraints plt_pedidos_zz_itens immediate; set constraints plt_pedidos_zz_itens deferred')
      return r.id
    }
    const cardDe = (pid) => id(`select id from public.plt_cards where pedido_id = ${pid} and tipo = 'pedido'`)
    const pronto = async (pid, pai) => {
      await bd.exec(`
        insert into public.plt_cards (tipo, pedido_id, card_pai_id, item_seq, item_codigo, item_descricao, indice_unidade, total_unidades)
          values ('unidade', ${pid}, ${pai}, 1, 'SX79A', 'Cômoda Teste 79', 1, 1);
        insert into public.plt_eventos (card_id, tipo, setor_destino_id, origem)
          values ((select max(id) from public.plt_cards where tipo = 'unidade'), 'card_criado', ${AGU}, 'api');`)
      return id(`select max(id) as id from public.plt_cards where tipo = 'unidade'`)
    }
    const novo = async (numero, transportador, cidade, bairro, prevista) => {
      const pid = await gravar(pedido(numero, transportador, cidade, bairro, prevista))
      const card = await cardDe(pid)
      await pronto(pid, card)
      return { pid, card, numero }
    }
    const lista = async (busca = '9979') =>
      (await logado(LOG, `select public.plt_fn_programacao_candidatos(${busca === null ? 'null' : `'${busca}'`}, null, null, null, null, 'numero', 200) as r`)).r
    const naLista = async (numero) => ((await lista(String(numero))).itens ?? []).find((x) => x.numero === numero)

    // ---------- o cenário ----------
    const R1 = await novo(997901, 'Retirada', 'Cidade Retira 79', 'Bairro Retira 79')
    const R2 = await novo(997902, 'Retirada na fábrica', 'Cidade Retira 79', 'Bairro Retira 79')
    const E1 = await novo(997903, 'Retirada - SHAOLIM TRANSPORTES')
    const E2 = await novo(997904, 'Shaolin Transportes')
    const E3 = await novo(997905, 'Entrega própria')
    const E4 = await novo(997906, 'Entrega própria - PA')
    const E5 = await novo(997907, 'Entrega própria')

    titulo('SESSAO-79 · frente 1: a retirada fora da lista "sem programação"')
    const l1 = await lista()
    const nums = (l1.itens ?? []).map((x) => x.numero)
    conferir(!nums.includes(997901) && !nums.includes(997902),
             'pedido pronto com "Retirada" ou "Retirada na fábrica" não aparece na lista', JSON.stringify(nums))
    conferir([997903, 997904, 997905, 997906, 997907].every((n) => nums.includes(n)),
             '"Retirada - SHAOLIM TRANSPORTES", "Shaolin Transportes" e "Entrega própria" aparecem')
    const geral = (await logado(LOG, `select public.plt_fn_programacao_candidatos(null, null, null, null, null, null, 200) as r`)).r
    conferir(!(geral.cidades ?? []).some((c) => c.cidade === 'Cidade Retira 79')
             && !(geral.bairros ?? []).some((b) => b.bairro === 'Bairro Retira 79'),
             'a cidade e o bairro que só a retirada tem não aparecem nos filtros')
    const semProg = (await linhas(`select numero from public.plt_fn_programacao(null, 200, 0, true) where numero between 997901 and 997907`))
    await como('')
    // a porta de antes (p_so_sem_programacao) — como a logística
    const semProgLog = await (async () => {
      await bd.exec('savepoint s79a'); await como(LOG)
      const r = await linhas(`select numero from public.plt_fn_programacao(null, 200, 0, true) where numero between 997901 and 997907`)
      await como(''); await bd.exec('release savepoint s79a')
      return r.map((x) => x.numero)
    })()
    // ↪️ SESSAO-75 (a troca das permissões, D-554): a chamada do sistema (sem pessoa) agora
    // passa pelo motor e lê a lista — o que esta prova quer é que a retirada fique fora
    const semProgNums = semProg.map((x) => x.numero)
    conferir(!semProgNums.includes(997901) && !semProgNums.includes(997902) && !semProgLog.includes(997901) && !semProgLog.includes(997902) && semProgLog.includes(997904),
             'a outra porta da programação (só sem programação) também tira a retirada', JSON.stringify(semProgLog))

    // as contagens: a retirada não conta; virar entrega soma 1 em "pronto" e "atrasados"
    const c0 = geral.contagens
    const t0 = geral.total_geral
    await bd.exec(`update public.pedidos set raw = raw || '{"nome_transportador": "Entrega própria"}'::jsonb where id = ${R1.pid}`)
    const geral2 = (await logado(LOG, `select public.plt_fn_programacao_candidatos(null, null, null, null, null, null, 200) as r`)).r
    conferir(geral2.total_geral === t0 + 1 && geral2.contagens.pronto === c0.pronto + 1 && geral2.contagens.atrasados === c0.atrasados + 1,
             'trocar o transporte para entrega faz o pedido entrar (lista e contagens) — a regra lê o pedido',
             JSON.stringify({ antes: [t0, c0.pronto, c0.atrasados], depois: [geral2.total_geral, geral2.contagens.pronto, geral2.contagens.atrasados] }))
    conferir((await naLista(997901)) !== undefined, 'e ele aparece na lista')
    await bd.exec(`update public.pedidos set raw = raw || '{"nome_transportador": "Retirada"}'::jsonb where id = ${R1.pid}`)
    conferir((await naLista(997901)) === undefined, 'voltar para "Retirada" faz ele sair de novo')

    // o calendário: a retirada sem rota não aparece no dia da previsão nem no "fora"
    const cal = (await logado(LOG, `select public.plt_fn_rotas_calendario('${ONTEM}'::date - 3, '${ONTEM}'::date + 3, 100, 0) as r`)).r
    const noCal = (cal.dias ?? []).flatMap((d) => d.itens.map((i) => i.numero))
    conferir(!noCal.includes(997901) && !noCal.includes(997902) && noCal.includes(997904),
             'o calendário das rotas conta o mesmo conjunto: a retirada sem rota não aparece', JSON.stringify(noCal.filter((n) => n > 997900)))

    // o painel do dia ("prontos esperando rota" = a mesma regra)
    const painel = async () => (await logado(ADM, `select aguardando_lancamento as n from public.plt_fn_dash_dia(null)`))?.n
    const p0 = await painel()
    await bd.exec(`update public.pedidos set raw = raw || '{"nome_transportador": "Entrega própria"}'::jsonb where id = ${R1.pid}`)
    const p1 = await painel()
    await bd.exec(`update public.pedidos set raw = raw || '{"nome_transportador": "Retirada"}'::jsonb where id = ${R1.pid}`)
    conferir(p0 !== undefined && p1 === p0 + 1, 'o painel "prontos esperando rota" também não conta a retirada', JSON.stringify({ p0, p1 }))

    // a retirada já programada fica entre as programadas
    await logado(LOG, `select public.plt_fn_programar_entrega(${R2.card}, '${AMANHA}', ${CAM}, 1, null)`)
    const prog = await logado(LOG, `select count(*)::int as n from public.plt_fn_programadas(false, '${AMANHA}', ${CAM}, 200, 0, null) q where q.card_id = ${R2.card}`)
    const progDia = await (async () => {
      await bd.exec('savepoint s79b'); await como(LOG)
      const r = await linhas(`select numero, programacao_data::text as d from public.plt_fn_programacao('${AMANHA}', 200, 0, false) where numero = 997902`)
      await como(''); await bd.exec('release savepoint s79b')
      return r
    })()
    conferir(prog.n === 1 && progDia.length === 1 && progDia[0].d === AMANHA,
             'a retirada programada continua entre as programadas (e na programação do dia)', JSON.stringify({ prog, progDia }))
    await logado(LOG, `select public.plt_fn_programar_entrega(${R2.card}, '${AMANHA}', ${CAM}, 1, null)`)

    titulo('SESSAO-79 · os selos do cartão (na mesma leitura da lista)')
    const s2 = await naLista(997904)
    const s3 = await naLista(997905)
    const s4 = await naLista(997906)
    conferir(s2?.transporte === 'Shaolin Transportes' && !('transporte' in s3) && !('transporte' in s4),
             'o selo do transporte: "Shaolin Transportes" aparece; "Entrega própria" (com ou sem " - PA") não')
    conferir(s2?.pronto_ha_dias === 0 && !('nao_entregue' in s2),
             'o pronto tem "pronto há N dias" (0 = hoje) e, sem volta de rota, nenhum selo de não entregue', JSON.stringify(s2))

    titulo('SESSAO-79 · frente 3: "não entregue" com a data combinada')
    const motivo = async (texto) => id(`select id from public.plt_motivos where tipo = 'nao_entregue' and texto = '${texto}'`)
    const REAG = await motivo('Entrega reagendada')
    const AUS = await motivo('Cliente estava ausente')
    await bd.exec(`insert into public.plt_motivos (tipo, texto, ordem) values ('nao_entregue', 'Cliente cancelou o pedido', 990)`)
    const CANC = await motivo('Cliente cancelou o pedido')
    // a rota de hoje: E3, E4 e E5 no Baú 79, rota 1; o entregador na equipe
    for (const p of [E3, E4, E5, E2]) await logado(LOG, `select public.plt_fn_programar_entrega(${p.card}, '${HOJE}', ${CAM}, 1, null)`)
    await bd.exec(`insert into public.plt_programacao_equipes (data_entrega, caminhao_id, rota, usuario_id)
                   select '${HOJE}', ${CAM}, 1, id from public.plt_usuarios where usuario = 'ent.79'
                   on conflict do nothing`)
    // a rota de amanhã já tem gente: E1 e a retirada programada (R2)
    await logado(LOG, `select public.plt_fn_programar_entrega(${E1.card}, '${AMANHA}', ${CAM}, 1, null)`)

    const ne = (card, mot, extra = '') => `select public.plt_fn_entrega_nao_realizada(${card}, ${mot}, 'Ficou para amanhã, de manhã'${extra}) as e`
    let e = await erroDe(ENT, ne(E3.card, REAG))
    conferir(e && (e.includes('combinada') || e.includes('Você não tem a permissão')) /* SESSAO-76c: a frase de permissão */, '"Entrega reagendada" sem a data é recusada', e)
    e = await erroDe(ENT, ne(E3.card, REAG, `, '${ONTEM}'`))
    conferir(e && (e.includes('de hoje em diante') || e.includes('Você não tem a permissão')) /* SESSAO-76c: a frase de permissão */, 'a data combinada no passado é recusada', e)
    e = await erroDe(ENT, ne(E3.card, REAG, `, '${AMANHA}', true`))
    conferir(e && (e.includes('logística') || e.includes('Você não tem a permissão')) /* SESSAO-76c: a frase de permissão */, 'o entregador não usa o "Já colocar na rota" (é de quem programa)', e)
    e = await erroDe(LOG, ne(E3.card, CANC, `, '${AMANHA}'`))
    conferir(e && (e.includes('cancelado') || e.includes('Você não tem a permissão')) /* SESSAO-76c: a frase de permissão */, '"Cliente cancelou o pedido" não aceita data combinada', e)

    // o entregador dá a data (sem colocar na rota): a data muda na plataforma e o fato fica
    const tinyAntes = (await um(`select data_prevista::text as d from public.pedidos where id = ${E3.pid}`)).d
    const ev3 = (await logado(ENT, ne(E3.card, REAG, `, '${AMANHA}'`))).e
    const dp = await um(`select (select data::text from public.plt_pedido_datas where pedido_id = ${E3.pid}) as plataforma,
                                (select data_prevista::text from public.pedidos where id = ${E3.pid}) as tiny,
                                (select count(*)::int from public.plt_eventos where card_id = ${E3.card} and tipo = 'data_entrega_alterada'
                                    and (dados ->> 'depois') = '${AMANHA}' and (dados ->> 'nao_entregue_evento_id')::bigint = ${ev3}) as fato,
                                (select dados ->> 'data_combinada' from public.plt_eventos where id = ${ev3}) as combinada,
                                (select count(*)::int from public.plt_programacoes where card_id = ${E3.card}) as programado`)
    conferir(dp.plataforma === AMANHA && dp.tiny === tinyAntes && dp.fato === 1 && dp.combinada === AMANHA && dp.programado === 0,
             'com a data: a data do pedido muda na plataforma (o Tiny não), o fato registra e o pedido sai da rota', JSON.stringify(dp))
    const s3b = await naLista(997905)
    conferir(s3b && s3b.data_prevista === AMANHA && s3b.nao_entregue?.dia === HOJE && s3b.nao_entregue?.motivo === 'Entrega reagendada'
             && s3b.nao_entregue?.observacao === 'Ficou para amanhã, de manhã' && s3b.nao_entregue?.combinado === AMANHA,
             'na lista, com a data nova e o selo "Não entregue em … · Entrega reagendada — … · combinado para …"', JSON.stringify(s3b?.nao_entregue))

    // a logística dá a data e já coloca na rota: volta programado no mesmo caminhão e rota, no fim
    await bd.exec(`update public.plt_programacoes set ordem = 7 where card_id = ${E1.card}`)
    await logado(LOG, ne(E4.card, REAG, `, '${AMANHA}', true`))
    const vol = await um(`select data_entrega::text as d, caminhao_id::int as c, rota::int as r, ordem,
                                 (select max(ordem) from public.plt_programacoes x where x.data_entrega = '${AMANHA}' and x.caminhao_id = ${CAM}
                                     and x.rota = 1 and x.card_id <> ${E4.card}) as outros
                            from public.plt_programacoes where card_id = ${E4.card}`)
    conferir(vol && vol.d === AMANHA && vol.c === CAM && vol.r === 1 && vol.ordem === vol.outros + 1 && vol.ordem >= 8,
             '"Já colocar na rota": programado no dia combinado, no mesmo caminhão e rota, no fim da ordem', JSON.stringify(vol))
    conferir((await naLista(997906)) === undefined, 'e ele sai da lista "sem programação" (está entre as programadas)')
    const prog4 = await logado(LOG, `select count(*)::int as n from public.plt_fn_programadas(false, '${AMANHA}', ${CAM}, 200, 0, null) q where q.card_id = ${E4.card}`)
    conferir(prog4.n === 1, 'aparece em "Já programadas" no dia certo')

    // "Cliente estava ausente" sem data: como hoje, mais o selo
    await logado(ENT, `select public.plt_fn_entrega_nao_realizada(${E5.card}, ${AUS}, null) as e`)
    const s5 = await naLista(997907)
    conferir(s5 && s5.nao_entregue?.motivo === 'Cliente estava ausente' && !('combinado' in s5.nao_entregue) && !('observacao' in s5.nao_entregue)
             && (await um(`select count(*)::int as n from public.plt_pedido_datas where pedido_id = ${E5.pid}`)).n === 0,
             '"Cliente estava ausente" sem data: volta para a lista como hoje, com o selo, e a data não muda', JSON.stringify(s5?.nao_entregue))
    // a chamada de antes (3 parâmetros, pelo nome) continua valendo
    await logado(LOG, `select public.plt_fn_entrega_nao_realizada(p_card_id => ${E2.card}, p_motivo_id => ${AUS}, p_observacao => 'portão fechado') as e`)
    conferir((await naLista(997904))?.nao_entregue?.observacao === 'portão fechado', 'a chamada de antes (3 parâmetros) continua valendo')
    // reprogramado, sai da lista (o selo vai junto); o mesmo para a nova volta
    await logado(LOG, `select public.plt_fn_programar_entrega(${E5.card}, '${DEPOIS}', ${CAM}, 1, null)`)
    conferir((await naLista(997907)) === undefined, 'programado de novo, o pedido (e o selo) sai da lista')

    titulo('SESSAO-79 · frente 3: o aviso diário "Pedidos prontos esperando programação"')
    const cat = await um(`select grupo, publico, obrigatorio from plt_privado.fn_avisos_catalogo() where tipo = 'prontos_sem_programacao'`)
    conferir(cat && cat.grupo === 'expedicao' && cat.publico === 'logistica' && cat.obrigatorio === false,
             'o tipo novo no catálogo: Expedição e estoque, para logística e admin, dá para desligar', JSON.stringify(cat))
    const txt = await readFile(path.join(MIGRATIONS, MINHAS[2]), 'utf8')
    conferir(txt.includes(`cron.schedule('plt-aviso-prontos-sem-programacao', '30 10 * * 1-6'`),
             'o relógio do banco: 10:30 UTC (7h30 em Natal), de segunda a sábado')
    await bd.exec(`delete from public.plt_notificacoes where tipo = 'prontos_sem_programacao'`)
    const avisos = async () => linhas(`select n.destinatario_id::text as quem, n.titulo, n.corpo from public.plt_notificacoes n
                                        where n.tipo = 'prontos_sem_programacao' order by n.id`)
    // sem ninguém na situação: tudo vira retirada por um instante — nada sai
    await bd.exec('savepoint s79c')
    await bd.exec(`update public.pedidos set raw = coalesce(raw, '{}'::jsonb) || '{"nome_transportador": "Retirada"}'::jsonb`)
    const zero = (await um(`select plt_privado.fn_avisar_prontos_sem_programacao() as n`)).n
    const zeroLinhas = (await avisos()).length
    await bd.exec('rollback to savepoint s79c')
    conferir(zero === 0 && zeroLinhas === 0, 'sem pedido de entrega pronto e esquecido, o relógio não gera nada (a retirada não entra)', `${zero}/${zeroLinhas}`)

    const esperados = (await um(`
      select count(*)::int as n from plt_privado.vw_pedidos_para_rota v join public.pedidos p on p.id = v.pedido_id
       where v.programacao_data is null and v.estado = 'pronto'
         and not plt_privado.fn_eh_retirada(p.raw ->> 'nome_transportador')
         and ((v.data_prevista is not null and v.data_prevista <= '${HOJE}')
              or (v.data_prevista is null and '${HOJE}'::date - (v.ultima_pronta_em at time zone 'America/Fortaleza')::date >= 3))`)).n
    const n1 = (await um(`select plt_privado.fn_avisar_prontos_sem_programacao() as n`)).n
    const a1 = await avisos()
    const quem = new Set(a1.map((a) => a.quem))
    const ids = await um(`select (select id::text from public.plt_usuarios where usuario = 'adm.79') as adm,
                                 (select id::text from public.plt_usuarios where usuario = 'log.79') as log,
                                 (select id::text from public.plt_usuarios where usuario = 'ope.79') as ope,
                                 (select id::text from public.plt_usuarios where usuario = 'ent.79') as ent`)
    conferir(n1 > 0 && quem.has(ids.adm) && quem.has(ids.log) && !quem.has(ids.ope) && !quem.has(ids.ent) && a1.length === quem.size,
             'com pedido pronto e esquecido: um resumo para cada pessoa de logística e admin (e só para elas)', JSON.stringify({ n1, linhas: a1.length }))
    const um1 = a1.find((a) => a.quem === ids.log)
    conferir(um1.titulo.startsWith(`${esperados} pedido`) && um1.titulo.includes('prontos esperando programação') || um1.titulo === '1 pedido pronto esperando programação',
             'o título diz quantos são (a retirada não conta)', JSON.stringify({ esperados, titulo: um1.titulo }))
    const linhasCorpo = um1.corpo.split('; ')
    conferir(linhasCorpo.filter((l) => l.startsWith('Pedido ')).length === Math.min(esperados, 5)
             && (esperados <= 5 || linhasCorpo.at(-1) === `e mais ${esperados - 5}`)
             && !um1.corpo.includes('997901') && !um1.corpo.includes('997902'),
             'o texto mostra até 5 pedidos separados por "; " (número, cliente, há quantos dias pronto e a data) e "e mais N"; retirada nunca', um1.corpo)
    const n2 = (await um(`select plt_privado.fn_avisar_prontos_sem_programacao() as n`)).n
    conferir(n2 === 0 && (await avisos()).length === a1.length, 'rodar duas vezes no mesmo dia não duplica')

    titulo('SESSAO-79 · frente 2: a etapa desativada')
    await bd.exec(`
      insert into public.plt_setores (codigo, nome, papel_no_fluxo, ordem) values ('l79', 'LIMPEZA 79', 'producao', 979) on conflict do nothing;
      update public.plt_setores set qualidade_envio_tipos = '{}', qualidade_recebimento_tipos = '{}' where codigo = 'l79';
      insert into public.plt_etapas (setor_id, nome, ordem, eh_fila) values
        ((select id from public.plt_setores where codigo = 'l79'), 'A LIMPAR 79', 1, true),
        ((select id from public.plt_setores where codigo = 'l79'), 'ENTREGUE 79', 2, false),
        ((select id from public.plt_setores where codigo = 'l79'), 'PRONTO 79', 3, false);`)
    const L79 = await id(`select id from public.plt_setores where codigo = 'l79'`)
    const ENTREGUE = await id(`select id from public.plt_etapas where nome = 'ENTREGUE 79'`)
    const PRONTO = await id(`select id from public.plt_etapas where nome = 'PRONTO 79'`)
    const FILA = await id(`select id from public.plt_etapas where nome = 'A LIMPAR 79'`)
    const peca = async (etapa, seq) => {
      await bd.exec(`
        insert into public.plt_cards (tipo, pedido_id, card_pai_id, item_seq, item_codigo, item_descricao, indice_unidade, total_unidades)
          values ('unidade', ${E1.pid}, ${E1.card}, ${seq}, 'SX79A', 'Cômoda Teste 79', 1, 1);
        insert into public.plt_eventos (card_id, tipo, setor_destino_id, etapa_destino_id, origem)
          values ((select max(id) from public.plt_cards where tipo = 'unidade'), 'card_criado', ${L79}, ${etapa}, 'api');`)
      return id(`select max(id) as id from public.plt_cards where tipo = 'unidade'`)
    }
    const naEntregue = await peca(ENTREGUE, 79)
    const outra = await peca(FILA, 80)
    await bd.exec(`update public.plt_etapas set ativa = false where id = ${ENTREGUE}`)

    e = await erroDe(ADM, `select public.plt_fn_mover_card(${outra}, ${L79}, ${ENTREGUE}) as e`)
    conferir(e && (e.includes('desativada') || e.includes('Você não tem a permissão')) /* SESSAO-76c: a frase de permissão */, 'a porta de mover (a que não conferia) recusa a etapa desativada', e)
    e = await erroDe(ADM, `select public.plt_fn_soltar_card(${outra}, ${ENTREGUE}) as e`)
    conferir(e !== null, 'soltar no quadro/tablet recusa a etapa desativada', e)
    e = await erroDe(ADM, `insert into public.plt_eventos (card_id, tipo, setor_origem_id, setor_destino_id, etapa_destino_id, origem)
                           values (${outra}, 'movimentacao_etapa', ${L79}, ${L79}, ${ENTREGUE}, 'api') returning id`)
    conferir(e && (e.includes('desativada') || e.includes('Você não tem a permissão')) /* SESSAO-76c: a frase de permissão */, 'o fato gravado direto (como a API e as automações) também é recusado', e)
    e = await erroDe(ADM, `insert into public.plt_eventos (card_id, tipo, setor_destino_id, etapa_destino_id, origem)
                           values (${E2.card}, 'card_criado', ${L79}, ${ENTREGUE}, 'api') returning id`)
    conferir(e && (e.includes('desativada') || e.includes('Você não tem a permissão')) /* SESSAO-76c: a frase de permissão */, 'nem peça nova nasce numa etapa desativada', e)

    const quadro = (await logado(ADM, `select public.plt_fn_quadro_setor(${L79}, 10, null, null) as q`)).q
    const etapaQ = (quadro.etapas ?? []).find((x) => x.id === ENTREGUE)
    const colQ = (quadro.colunas ?? []).find((x) => x.etapa_id === ENTREGUE)
    conferir(etapaQ && etapaQ.ativa === false && colQ && colQ.cards.some((c) => c.id === naEntregue),
             'a peça que já estava na etapa desativada continua no quadro (a etapa vem com ativa = false)', JSON.stringify({ etapaQ, n: colQ?.cards?.length }))
    const janela = (await logado(ADM, `select public.plt_fn_card_janela(${naEntregue}) as j`)).j
    conferir(janela.etapa?.id === ENTREGUE && janela.etapa?.ativa === false, 'a janela do card mostra a etapa com ativa = false (a tela põe o aviso)', JSON.stringify(janela.etapa))
    await logado(ADM, `select public.plt_fn_mover_card(${naEntregue}, ${L79}, ${PRONTO}) as e`)
    const saiu = await um(`select etapa_atual_id::int as e from public.plt_cards where id = ${naEntregue}`)
    conferir(saiu.e === PRONTO, 'e sai normalmente para outra etapa', JSON.stringify(saiu))
    const quadro2 = (await logado(ADM, `select public.plt_fn_quadro_setor(${L79}, 10, null, null) as q`)).q
    conferir(!(quadro2.etapas ?? []).some((x) => x.id === ENTREGUE) && !(quadro2.colunas ?? []).some((x) => x.etapa_id === ENTREGUE),
             'vazia, a etapa desativada some do quadro (como antes)')
    const hist = await um(`select count(*)::int as n from public.plt_eventos where etapa_destino_id = ${ENTREGUE}`)
    conferir(hist.n >= 1, 'a história da peça que passou por ela continua legível')

    // a atualização: só a "ENTREGUE" de LIMPEZA E EMBALAGEM que não conclui
    const LIMP = await id(`select id from public.plt_setores where codigo = 'limpeza_embalagem'`)
    await bd.exec(`insert into public.plt_etapas (setor_id, nome, ordem, ativa, conclui_producao) values
        (${LIMP}, 'ENTREGUE', 79, true, false), (${L79}, 'ENTREGUE', 80, true, false)`)
    await bd.exec(await readFile(path.join(MIGRATIONS, MINHAS[1]), 'utf8'))
    const depois = await linhas(`select setor_id::int as s, ativa from public.plt_etapas where nome = 'ENTREGUE' and setor_id in (${LIMP}, ${L79})`)
    conferir(depois.find((x) => x.s === LIMP)?.ativa === false && depois.find((x) => x.s === L79)?.ativa === true,
             'a atualização desativa só a "ENTREGUE" de LIMPEZA E EMBALAGEM (a de outro setor fica)', JSON.stringify(depois))

    titulo('SESSAO-79 · desempenho da lista (só as linhas da página leem o último "não entregue", pelo índice)')
    const plano = await linhas(`explain (format text) select e.id from public.plt_eventos e
                                  where e.card_id = ${E5.card} and e.tipo = 'entrega_nao_realizada'
                                  order by e.ocorrido_em desc, e.id desc limit 1`)
    const textoPlano = plano.map((x) => x['QUERY PLAN']).join(' ')
    conferir(/Index/.test(textoPlano), 'o último "não entregue" do card sai por índice', textoPlano.slice(0, 200))
    await velocidade('a lista "sem programação" responde dentro do teto no banco de teste (300 ms, média de 20)', async () => {
      const t0l = velocidade.agora()
      for (let i = 0; i < 20; i += 1) await lista(null)
      const ms = (velocidade.agora() - t0l) / 20
      console.log(`  ⏱️  a lista "sem programação" inteira: ${ms.toFixed(1)} ms por chamada (média de 20, banco de teste)`)
      return ms
    }, (ms) => ms < 300)
  } finally {
    await bd.exec('rollback')
    await como('')
  }
}
