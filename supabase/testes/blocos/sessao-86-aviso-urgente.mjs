/**
 * SESSAO-86 · O aviso urgente para quem remarca a entrega.
 *
 * Prova, numa transação desfeita no fim (nada fica):
 *   1. as duas atualizações rodam duas vezes; o catálogo de avisos tem os 43 de
 *      antes (nenhum some) e o da entrega vai para o público novo, sempre ligado;
 *      a permissão nova existe, é explícita (fora do "tudo" do Admin); as portas
 *      novas são de quem está logado (nunca do visitante);
 *   2. os três casos ("Preciso remarcar", "Falar com logística" e o texto depois
 *      do lembrete) chegam URGENTES só a quem tem a permissão e ao super admin —
 *      o Admin comum e a logística de sempre não recebem; ninguém desliga;
 *   3. só o super admin com a permissão: o aviso chega a ele e não se perde;
 *   4. a leitura do sino traz o urgente mesmo atrás de 25 avisos mais novos;
 *   5. a trava: "Marcar todas como lidas", "Apagar lidas", a gravação direta da
 *      tela e a da chave de serviço não leem, não fecham e não apagam o urgente;
 *   6. o "Li" (só o dela; sinal para os aparelhos dela; Auditoria) e o "X" (só o
 *      super admin; não conta como "Li");
 *   7. remarcar: quem tem só a permissão nova programa esse pedido e nenhum
 *      outro; depois de remarcado, o cartão de quem não leu muda ao vivo;
 *   8. o modo espião: o urgente do teste some com o teste;
 *   9. o ensaio ×100 da leitura do sino.
 */
import { readFile } from 'node:fs/promises'
import path from 'node:path'

const CATALOGO = '20261218110000_plt_86_catalogo.sql'
const MINHA = '20261218120000_plt_86_aviso_urgente.sql'

export default async function blocoAvisoUrgente({ bd, conferir, velocidade, titulo, MIGRATIONS }) {
  titulo('SESSAO-86 · as duas atualizações rodam duas vezes (por cima das antigas — E-81)')
  for (const f of [CATALOGO, MINHA, CATALOGO, MINHA]) await bd.exec(await readFile(path.join(MIGRATIONS, f), 'utf8'))
  conferir(true, 'o catálogo e a atualização rodam duas vezes seguidas sem erro')

  const um = async (q) => (await bd.query(q)).rows[0]
  const linhas = async (q) => (await bd.query(q)).rows
  const como = (auth) => bd.exec(`select set_config('request.jwt.claim.sub', '${auth ?? ''}', false)`)
  const j = (o) => `'${JSON.stringify(o).replace(/'/g, "''")}'::jsonb`
  let sp = 0
  /** Roda como a pessoa (o papel da tela, se pedido) e devolve a 1ª linha; erro sobe. */
  const logado = async (auth, sql, papel = null) => {
    const nome = `l86_${sp++}`
    await bd.exec(`savepoint ${nome}`)
    try {
      await como(auth)
      if (papel) await bd.exec(`set local role ${papel}`)
      const r = await bd.query(sql)
      if (papel) await bd.exec('reset role')
      await bd.exec(`release savepoint ${nome}`)
      return r.rows[0]
    } catch (e) {
      await bd.exec(`rollback to savepoint ${nome}`)
      throw e
    } finally {
      await bd.exec('reset role')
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

  const cat = await linhas(`select tipo, publico, obrigatorio from plt_privado.fn_avisos_catalogo()`)
  const doEntrega = cat.find((c) => c.tipo === 'cliente_aviso_entrega')
  conferir(cat.length === 43 && new Set(cat.map((c) => c.tipo)).size === 43
           && ['mensagem_domingo', 'vaga_pedido', 'vaga_resposta', 'chegada_aguardo', 'card_esquecido', 'senha_pedido'].every((t) => cat.some((c) => c.tipo === t)),
           'o catálogo de avisos tem os 43 de antes (nenhum sumiu)', String(cat.length))
  conferir(doEntrega?.publico === 'remarcar_entrega' && doEntrega.obrigatorio === true,
           'o aviso da entrega vai para quem remarca e fica sempre ligado', JSON.stringify(doEntrega))
  const urg = await linhas(`select c.tipo from plt_privado.fn_avisos_catalogo() c where plt_privado.fn_aviso_urgente(c.tipo)`)
  conferir(urg.length === 1 && urg[0].tipo === 'cliente_aviso_entrega', 'só o aviso da entrega é urgente (o card esquecido e a senha ficam como estão)', JSON.stringify(urg))
  const perm = await um(`select acao, nivel, explicita, tela from plt_privado.fn_catalogo() where codigo = 'rotas.programacao.remarcar'`)
  conferir(perm?.acao === 'Recebe e pode remarcar rota de um pedido com entrega reagendada' && perm.nivel === 'operador'
           && perm.explicita === true && perm.tela === 'Programação',
           'a permissão nova está em Rotas › Programação, com o nome do dono, a partir de Operador, explícita', JSON.stringify(perm))
  const portas = await linhas(`
    select p.proname as nome,
           bool_or(has_function_privilege('authenticated', p.oid, 'execute')) as logado,
           bool_or(has_function_privilege('anon', p.oid, 'execute')) as anonimo
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and p.proname in ('plt_fn_meus_avisos', 'plt_fn_aviso_urgente_li', 'plt_fn_aviso_urgente_fechar')
     group by p.proname`)
  conferir(portas.length === 3 && portas.every((p) => p.logado && !p.anonimo), 'as três portas novas: de quem está logado, nunca do visitante', JSON.stringify(portas))
  const privadas = await um(`
    select bool_or(has_function_privilege('authenticated', p.oid, 'execute')) as logado
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'plt_privado' and p.proname in ('fn_aviso_urgente', 'fn_aviso_urgente_extra', 'fn_aviso_urgente_trava',
                                                        'fn_aviso_urgente_marcar', 'fn_pedido_saiu_pelo_cliente')`)
  conferir(!privadas.logado, 'as regras novas em plt_privado não são de ninguém de fora')
  const resp = await um(`select has_function_privilege('authenticated', 'public.plt_fn_aviso_entrega_responder(bigint, text, bigint, text)', 'execute') as l`)
  conferir(!resp.l, 'a resposta do cliente continua só da máquina')

  await bd.exec('begin')
  try {
    // o que o Supabase dá a quem está logado (o banco de teste não dá sozinho — desfeito no fim)
    await bd.exec('grant usage on schema public to authenticated; grant select, update, delete on public.plt_notificacoes to authenticated')
    const cargo = async (chave) => Number((await um(`select id from public.plt_cargos where tipo = 'cargo' and chave = '${chave}'`)).id)
    const cargoSoVer = Number((await um(`insert into public.plt_cargos (nome, nivel, area, permissoes)
                                          values ('Só vê a Programação 86', 'operador', 'rotas', array['rotas.programacao.ver', 'chat.conversar']) returning id`)).id)
    const pessoa = async (auth, nome, cargoId, nivel, n, extra = []) => {
      const u = nome.replace(/\W/g, '').toLowerCase()
      await bd.exec(`insert into public.plt_usuarios (nome, email, cpf, usuario, auth_user_id, cargo_id, nivel, senha_padrao)
                     values ('${nome}', '${u}@s86.teste', '8699000000${n}', '${u}', '${auth}', ${cargoId}, '${nivel}', false)`)
      await bd.exec(`update public.plt_usuarios set cargo_id = ${cargoId}, nivel = '${nivel}',
                       permissoes_extra = array[${extra.map((x) => `'${x}'`).join(', ')}]::text[], permissoes_tiradas = '{}'
                     where auth_user_id = '${auth}'`)
      return (await um(`select id from public.plt_usuarios where auth_user_id = '${auth}'`)).id
    }
    const A = {
      joao: '00000000-0000-0000-0000-0000000860a1', gui: '00000000-0000-0000-0000-0000000860a2', adm: '00000000-0000-0000-0000-0000000860a3',
      log: '00000000-0000-0000-0000-0000000860a4', dono: '00000000-0000-0000-0000-0000000860a5', rem: '00000000-0000-0000-0000-0000000860a6',
    }
    // a prova tira o dono e os de antes do caminho: o super admin desta prova é o único "dono" ativo
    await bd.exec(`update public.plt_usuarios set ativo = false where nivel = 'super_admin' or 'rotas.programacao.remarcar' = any (permissoes_efetivas)`)
    const ID = /** @type {Record<string, string>} */ ({
      joao: await pessoa(A.joao, 'Joao Remarca 86', await cargo('adm_logistica'), 'administrativo', 1, ['rotas.programacao.remarcar']),
      gui: await pessoa(A.gui, 'Gui Admin 86', await cargo('admin'), 'admin', 2, ['rotas.programacao.remarcar']),
      adm: await pessoa(A.adm, 'Outro Admin 86', await cargo('admin'), 'admin', 3),
      log: await pessoa(A.log, 'Logistica 86', await cargo('adm_logistica'), 'administrativo', 4),
      dono: await pessoa(A.dono, 'Dono 86', await cargo('super_admin'), 'super_admin', 5),
    })
    const tem = await linhas(`select usuario, 'rotas.programacao.remarcar' = any (permissoes_efetivas) as tem from public.plt_usuarios
                               where usuario in ('joaoremarca86', 'guiadmin86', 'outroadmin86', 'logistica86') order by usuario`)
    conferir(JSON.stringify(tem.map((t) => [t.usuario, t.tem])) ===
             JSON.stringify([['guiadmin86', true], ['joaoremarca86', true], ['logistica86', false], ['outroadmin86', false]]),
             'a permissão vem só pelo ajuste da pessoa: o Admin "tudo" e a logística de sempre não têm', JSON.stringify(tem))

    // ---- o cenário: três pedidos na rota de amanhã, cada um com a mensagem da véspera enviada
    await bd.exec(`
      update public.plt_setores set qualidade_envio_tipos = '{}', qualidade_recebimento_tipos = '{}' where codigo in ('aguardo', 'rotas', 'devolucao', 'pcp');
      insert into public.produtos (tiny_id, codigo, descricao, classe, situacao, unidade)
        values (9986601, 'SX86A', 'Mesa Teste 86', 'F', 'A', 'un') on conflict (tiny_id) do nothing;
      insert into public.plt_caminhoes (nome, placa) values ('Baú 86', 'TST8686');`)
    const id = async (sql) => Number((await um(sql)).id)
    const AGU = await id(`select id from public.plt_setores where codigo = 'aguardo'`)
    const CAM = await id(`select id from public.plt_caminhoes where placa = 'TST8686'`)
    const HOJE = (await um(`select ((now() at time zone 'America/Fortaleza')::date)::text as d`)).d
    const AMANHA = (await um(`select ('${HOJE}'::date + 1)::text as d`)).d
    const DEPOIS = (await um(`select ('${HOJE}'::date + 3)::text as d`)).d
    const brasil = (iso) => iso.split('-').reverse().join('/')
    const pedido = (numero, nome) => ({
      id: String(8686600 + (numero % 100)), numero: String(numero), data_pedido: brasil(HOJE), data_prevista: brasil(AMANHA),
      situacao: 'Preparando envio', total_produtos: '500.00', total_pedido: '500.00', valor_frete: '0.00',
      forma_pagamento: 'pix', meio_pagamento: '', forma_envio: 'X', parcelas: [], marcadores: [],
      obs: '', obs_interna: '', nome_vendedor: 'Vendedora 86', codigo_rastreamento: '', url_rastreamento: '',
      nome_transportador: 'Entrega própria',
      cliente: { codigo: '', nome, nome_fantasia: '', tipo_pessoa: 'F', cpf_cnpj: '', ie: '', rg: '',
                 endereco: 'Rua das Dunas', numero: '86', complemento: '', bairro: 'Ponta Negra', cep: '59090-860', cidade: 'Natal',
                 uf: 'RN', fone: '84999998600', email: '' },
      itens: [{ item: { id_produto: '', codigo: 'SX86A', descricao: 'Mesa Teste 86', unidade: 'UN', quantidade: '1.00', valor_unitario: '100.00' } }],
    })
    const novo = async (numero, nome) => {
      const pid = Number((await um(`select public.fn_upsert_pedido(p => ${j(pedido(numero, nome))}, p_tipo => 'inclusao_pedido',
                                     p_tiny_id => ${8686600 + (numero % 100)}, p_origem => 'webhook')::int as id`)).id)
      await bd.exec('set constraints plt_pedidos_zz_itens immediate; set constraints plt_pedidos_zz_itens deferred')
      const card = await id(`select id from public.plt_cards where pedido_id = ${pid} and tipo = 'pedido'`)
      await bd.exec(`
        insert into public.plt_cards (tipo, pedido_id, card_pai_id, item_seq, item_codigo, item_descricao, indice_unidade, total_unidades)
          values ('unidade', ${pid}, ${card}, 1, 'SX86A', 'Mesa Teste 86', 1, 1);
        insert into public.plt_eventos (card_id, tipo, setor_destino_id, origem)
          values ((select max(id) from public.plt_cards where tipo = 'unidade'), 'card_criado', ${AGU}, 'api');`)
      return { pid, card, numero }
    }
    const programar = (auth, p, d) => logado(auth, `select public.plt_fn_programar_entrega(${p.card}, '${d}', ${CAM}, 1, null) as r`)
    const P1 = await novo(986601, 'ANA TESTE86')
    const P2 = await novo(986602, 'BRUNO TESTE86')
    const P3 = await novo(986603, 'CARLA TESTE86')
    const P4 = await novo(986604, 'DAVI TESTE86')
    for (const p of [P1, P2, P3, P4]) await programar(A.log, p, AMANHA)
    const aviso = async (p, conversa) => Number((await um(`
      insert into public.plt_avisos_entrega (dia_entrega, caminhao_id, rota, card_ids, pedido_ids, numeros, telefone_chave, cliente_nome,
                                             modo, situacao, conversa_id, enviado_em)
      values ('${AMANHA}', ${CAM}, 1, array[${p.card}]::bigint[], array[${p.pid}]::bigint[], array[${p.numero}], '8499998${p.numero % 1000}',
              'Cliente ${p.numero}', 'producao', 'enviado', ${conversa}, now() - interval '1 hour') returning id`)).id)
    const AV1 = await aviso(P1, 8601)
    const AV2 = await aviso(P2, 8602)
    const AV3 = await aviso(P3, 8603)
    const AV4 = await aviso(P4, 8604)
    const responder = (av, acao, msg, texto = null) =>
      um(`select public.plt_fn_aviso_entrega_responder(${av}, '${acao}', ${msg}, ${texto ? `'${texto}'` : 'null'}) as r`)
    const QUEM = Object.fromEntries(Object.entries(ID).map(([k, v]) => [v, k]))
    const destinos = async (card, titulo) => (await linhas(`
      select destinatario_id as d, urgente from public.plt_notificacoes
       where tipo = 'cliente_aviso_entrega' and card_id = ${card} ${titulo ? `and titulo like '${titulo}%'` : ''}`))
      .map((x) => `${QUEM[x.d] ?? x.d}${x.urgente ? '' : ':comum'}`).sort()

    titulo('SESSAO-86 · os três casos chegam urgentes só a quem remarca e ao super admin')
    // o João tenta desligar: não dá (é urgente); e a escolha gravada à mão também não vale
    const desligar = await erroDe(A.joao, `select public.plt_fn_aviso_definir('cliente_aviso_entrega', false, null)`)
    conferir(/urgente e fica sempre ligado/.test(desligar ?? ''), 'quem tem a permissão não consegue desligar o aviso', desligar)
    await bd.exec(`update public.plt_usuarios set avisos = '{"cliente_aviso_entrega": false}' where id = '${ID.joao}'`)
    const sinaisAntes = Number((await um(`select count(*)::int as n from realtime.messages`)).n)
    let r = (await responder(AV1, 'nao_confirma', 86001)).r
    conferir(JSON.stringify(r.removidos) === '[986601]', '"Preciso remarcar": o pedido sai da rota', JSON.stringify(r))
    conferir(JSON.stringify(await destinos(P1.card)) === '["dono","gui","joao"]',
             '"Preciso remarcar": urgente para João, Guilherme e o super admin — o Admin comum e a logística de sempre não recebem',
             JSON.stringify(await destinos(P1.card)))
    const sinal = await um(`select payload from realtime.messages where event = 'aviso' and topic = 'plt-chat-u:${ID.joao}'
                              and (payload ->> 'tipo') = 'cliente_aviso_entrega' order by inserted_at desc limit 1`)
    const ex = sinal?.payload?.extra
    conferir(sinal?.payload?.urgente === true && ex?.remarcar === true && ex?.fora_da_rota === true && ex?.pedido === 986601
             && ex?.conversa_id === 8601 && ex?.pode_fechar === false,
             'o aviso chega ao vivo já urgente, com o pedido, a conversa e o "Remarcar"', JSON.stringify(sinal?.payload))
    const sinalDono = await um(`select payload from realtime.messages where event = 'aviso' and topic = 'plt-chat-u:${ID.dono}'
                                  and (payload ->> 'tipo') = 'cliente_aviso_entrega' order by inserted_at desc limit 1`)
    conferir(sinalDono?.payload?.extra?.pode_fechar === true, 'para o super admin, o cartão tem o "X"')
    conferir(Number((await um(`select count(*)::int as n from realtime.messages`)).n) > sinaisAntes, 'sem relógio: o aviso sai pelo canal de cada pessoa')

    r = (await responder(AV2, 'logistica', 86002)).r
    conferir(JSON.stringify(await destinos(P2.card)) === '["dono","gui","joao"]', '"Falar com logística": urgente para os mesmos três', JSON.stringify(await destinos(P2.card)))
    const ex2 = await logado(A.joao, `select extra from public.plt_fn_meus_avisos(20) where card_id = ${P2.card}`)
    conferir(ex2?.extra?.conversa_id === 8602 && !ex2.extra.remarcar && !ex2.extra.fora_da_rota,
             '"Falar com logística": o cartão abre a conversa, sem o "Remarcar"', JSON.stringify(ex2))
    await responder(AV3, 'texto', 86003, 'oi')
    conferir((await destinos(P3.card)).length === 0, 'o primeiro texto recebe o lembrete (não avisa ninguém)')
    await responder(AV3, 'texto', 86004, 'e aí?')
    conferir(JSON.stringify(await destinos(P3.card)) === '["dono","gui","joao"]', 'o texto depois do lembrete: urgente para os mesmos três', JSON.stringify(await destinos(P3.card)))

    titulo('SESSAO-86 · ninguém com a permissão: só o super admin recebe, e não se perde')
    await bd.exec('savepoint so_dono')
    await bd.exec(`update public.plt_usuarios set permissoes_extra = '{}' where id in ('${ID.joao}', '${ID.gui}')`)
    await responder(AV4, 'logistica', 86005)
    conferir(JSON.stringify(await destinos(P4.card)) === '["dono"]', 'só o super admin tem: o aviso chega a ele', JSON.stringify(await destinos(P4.card)))
    await bd.exec('rollback to savepoint so_dono; release savepoint so_dono')

    titulo('SESSAO-86 · a leitura do sino traz o urgente mesmo atrás de 25 avisos mais novos')
    await bd.exec(`insert into public.plt_notificacoes (destinatario_id, tipo, titulo, corpo, criada_em)
                   select '${ID.joao}', 'automacao', 'Aviso comum ' || g, 'TESTE 86', now() + make_interval(secs => g) from generate_series(1, 25) g`)
    const sino = await logado(A.joao, `select json_agg(x) as l from public.plt_fn_meus_avisos(20) x`)
    const lista = sino.l
    const urgentes = lista.filter((a) => a.urgente && a.lida_em === null)
    conferir(lista.length === 23 && urgentes.length === 3 && lista.filter((a) => !a.urgente).length === 20,
             'o sino: os 20 mais novos + os 3 urgentes em aberto, numa leitura só', `${lista.length} / ${urgentes.length}`)
    conferir(urgentes.every((a) => a.extra && a.extra.pedido) && lista.filter((a) => !a.urgente).every((a) => a.extra === null),
             'só o urgente leva o que o cartão mostra')
    const deOutro = await logado(A.adm, `select count(*)::int as n from public.plt_fn_meus_avisos(50) where card_id in (${P1.card}, ${P2.card})`)
    conferir(deOutro.n === 0, 'cada um lê só os seus (o Admin não vê os urgentes do João)')
    const visitante = await erroDe('', `select * from public.plt_fn_meus_avisos(20)`, 'anon')
    conferir(visitante !== null, 'o visitante não lê', visitante)

    titulo('SESSAO-86 · a trava: nada lê, fecha ou apaga o urgente fora das portas')
    const urgJoao = Number((await um(`select id from public.plt_notificacoes where destinatario_id = '${ID.joao}' and card_id = ${P1.card}`)).id)
    const estado = () => um(`select lida_em, fechada_em, urgente from public.plt_notificacoes where id = ${urgJoao}`)
    // "Marcar todas como lidas" do site de hoje (a gravação direta, com o papel da tela)
    const todas = await logado(A.joao, `with x as (update public.plt_notificacoes set lida_em = now()
                                          where destinatario_id = '${ID.joao}' and lida_em is null returning 1) select count(*)::int as n from x`, 'authenticated')
    let st = await estado()
    conferir(todas.n === 25 && st.lida_em === null, '"Marcar todas como lidas" marca os 25 comuns e pula os 3 urgentes', `${todas.n} / ${JSON.stringify(st)}`)
    const apagar = await logado(A.joao, `with x as (delete from public.plt_notificacoes where destinatario_id = '${ID.joao}' and lida_em is not null returning 1)
                                          select count(*)::int as n from x`, 'authenticated')
    conferir(apagar.n === 25 && (await estado()) !== undefined, '"Apagar lidas" apaga os comuns lidos e não leva os urgentes', String(apagar.n))
    for (const [nome, sql] of [
      ['marcar como lido pela gravação direta', `update public.plt_notificacoes set lida_em = now() where id = ${urgJoao}`],
      ['tirar a urgência pela gravação direta', `update public.plt_notificacoes set urgente = false where id = ${urgJoao}`],
      ['fechar pela gravação direta', `update public.plt_notificacoes set fechada_em = now() where id = ${urgJoao}`],
    ]) {
      await logado(A.joao, sql, 'authenticated').catch(() => null)
      st = await estado()
      conferir(st.lida_em === null && st.fechada_em === null && st.urgente === true, `a tela não consegue ${nome}`, JSON.stringify(st))
    }
    // a chave de serviço (sem pessoa): a trava é gatilho, vale para todos
    await bd.exec(`update public.plt_notificacoes set lida_em = now() where id = ${urgJoao}`)
    await bd.exec(`update public.plt_notificacoes set lida_em = now(), urgente = false where id = ${urgJoao}`)
    st = await estado()
    conferir(st.lida_em === null && st.urgente === true, 'nem a chave de serviço marca o urgente como lido', JSON.stringify(st))
    // um urgente LIDO (pela porta, abaixo) também não se apaga: o histórico fica
    await bd.exec(`insert into public.plt_notificacoes (destinatario_id, tipo, titulo, corpo) values ('${ID.log}', 'automacao', 'Comum 86', 'TESTE 86')`)
    const naoVira = await um(`with x as (update public.plt_notificacoes set urgente = true where destinatario_id = '${ID.log}' returning 1) select count(*)::int as n from x`)
    conferir(naoVira.n === 0 && (await um(`select count(*)::int as n from public.plt_notificacoes where destinatario_id = '${ID.log}' and not urgente`)).n === 1, 'um aviso comum não vira urgente por gravação')

    titulo('SESSAO-86 · o "Li" e o "X"')
    const urgGui = Number((await um(`select id from public.plt_notificacoes where destinatario_id = '${ID.gui}' and card_id = ${P1.card}`)).id)
    const urgDono = Number((await um(`select id from public.plt_notificacoes where destinatario_id = '${ID.dono}' and card_id = ${P1.card}`)).id)
    const alheio = await erroDe(A.gui, `select public.plt_fn_aviso_urgente_li(${urgJoao})`)
    conferir(/não encontrado/.test(alheio ?? ''), 'ninguém lê o aviso de outra pessoa', alheio)
    const li = (await logado(A.joao, `select public.plt_fn_aviso_urgente_li(${urgJoao}) as r`)).r
    st = await estado()
    const daGui = await um(`select lida_em from public.plt_notificacoes where id = ${urgGui}`)
    conferir(li.ja_estava === false && st.lida_em !== null && daGui.lida_em === null,
             'o "Li" do João tira o cartão dele e não o do Guilherme', JSON.stringify({ li, daGui }))
    const sinalLi = await um(`select payload from realtime.messages where event = 'aviso_lido' and topic = 'plt-chat-u:${ID.joao}' order by inserted_at desc limit 1`)
    conferir(Number(sinalLi?.payload?.id) === urgJoao, 'o "Li" sai pelo canal dele (todos os aparelhos dele, ao vivo)')
    const trilhaLi = await um(`select count(*)::int as n from public.plt_logs_atividade where acao = 'aviso_urgente_lido' and usuario_id = '${ID.joao}'
                                  and (contexto ->> 'notificacao_id')::bigint = ${urgJoao}`)
    conferir(trilhaLi.n === 1, 'quem leu e quando: no registro de atividades (Auditoria)')
    const li2 = (await logado(A.joao, `select public.plt_fn_aviso_urgente_li(${urgJoao}) as r`)).r
    conferir(li2.ja_estava === true, 'tocar "Li" de novo não muda nada')
    const apagaLido = await logado(A.joao, `with x as (delete from public.plt_notificacoes where id = ${urgJoao} returning 1) select count(*)::int as n from x`, 'authenticated')
    conferir(apagaLido.n === 0, 'o urgente lido também não se apaga (fica no histórico)')
    const xJoao = await erroDe(A.joao, `select public.plt_fn_aviso_urgente_fechar(${urgJoao})`)
    const xGui = await erroDe(A.gui, `select public.plt_fn_aviso_urgente_fechar(${urgGui})`)
    conferir(xJoao !== null && xGui !== null && /Li/.test(xGui), 'o "X" é recusado para quem não é o super admin (nem o Admin)', `${xJoao} | ${xGui}`)
    const x = (await logado(A.dono, `select public.plt_fn_aviso_urgente_fechar(${urgDono}) as r`)).r
    const dono = await um(`select lida_em, fechada_em from public.plt_notificacoes where id = ${urgDono}`)
    conferir(x.ja_estava === false && dono.fechada_em !== null && dono.lida_em === null,
             'o "X" do super admin fecha só para ele e não conta como "Li"', JSON.stringify(dono))
    const trilhaX = await um(`select count(*)::int as n from public.plt_logs_atividade where acao = 'aviso_urgente_fechado' and usuario_id = '${ID.dono}'`)
    conferir(trilhaX.n === 1, 'quem fechou e quando: no registro de atividades')
    const sinoDono = await logado(A.dono, `select count(*)::int as n from public.plt_fn_meus_avisos(20) where id = ${urgDono} and extra is null`)
    conferir(sinoDono.n === 1, 'fechado, o aviso fica no sino do dono sem o cartão')

    titulo('SESSAO-86 · remarcar: só o pedido que o cliente pediu para remarcar')
    // quem só vê a Programação e ganha a permissão nova agora (não recebeu os avisos acima)
    ID.rem = await pessoa(A.rem, 'So Remarca 86', cargoSoVer, 'operador', 6, ['rotas.programacao.remarcar'])
    const semPermissao = await erroDe(A.rem, `select 1`).then(async () => {
      await bd.exec(`update public.plt_usuarios set permissoes_extra = '{}' where id = '${ID.rem}'`)
      const e = await erroDe(A.rem, `select public.plt_fn_programar_entrega(${P1.card}, '${DEPOIS}', ${CAM}, 1, null)`)
      await bd.exec(`update public.plt_usuarios set permissoes_extra = array['rotas.programacao.remarcar'] where id = '${ID.rem}'`)
      return e
    })
    conferir(/não tem a permissão de programar/.test(semPermissao ?? ''), 'sem a permissão nova e sem "Pode programar": nem o pedido do cliente', semPermissao)
    const outro = await erroDe(A.rem, `select public.plt_fn_programar_entrega(${P2.card}, '${DEPOIS}', ${CAM}, 1, null)`)
    conferir(/só pode remarcar o pedido que saiu da rota/.test(outro ?? ''), 'quem só tem a permissão nova não programa outro pedido', outro)
    const tiraAntes = await um(`select count(*)::int as n from realtime.messages where event = 'aviso_mudou'`)
    const rem = await programar(A.rem, P1, DEPOIS)
    const prog = await um(`select data_entrega::text as d from public.plt_programacoes where card_id = ${P1.card}`)
    conferir(rem?.r && prog?.d === DEPOIS, 'quem só tem a permissão nova (sem "Pode programar") põe de volta na rota o pedido que saiu', JSON.stringify(prog))
    const fato = await um(`select dados from public.plt_avisos_entrega_eventos where aviso_id = ${AV1} and tipo = 'reprogramado'`)
    conferir(fato?.dados?.por === ID.rem && fato.dados.data === DEPOIS, 'o fato da remarcação guarda quem remarcou', JSON.stringify(fato))
    const mudou = await linhas(`select topic, payload from realtime.messages where event = 'aviso_mudou' order by inserted_at desc limit 5`)
    const paraGui = mudou.find((m) => m.topic === `plt-chat-u:${ID.gui}`)
    conferir(Number((await um(`select count(*)::int as n from realtime.messages where event = 'aviso_mudou'`)).n) - tiraAntes.n === 1
             && paraGui?.payload?.extra?.remarcado?.dia === DEPOIS && paraGui.payload.extra.remarcado.por === 'So Remarca 86'
             && paraGui.payload.extra.fora_da_rota !== true,
             'o cartão de quem ainda não leu (o Guilherme) muda ao vivo: "Remarcado para … por …"; quem já leu ou fechou não recebe', JSON.stringify(mudou))
    const denovo = await erroDe(A.rem, `select public.plt_fn_programar_entrega(${P1.card}, '${AMANHA}', ${CAM}, 1, null)`)
    conferir(/só pode remarcar/.test(denovo ?? ''), 'depois de remarcado, ele volta a ser um pedido comum (a permissão nova não o mexe mais)', denovo)
    const daLista = await logado(A.rem, `select (public.plt_fn_programacao_candidatos()) -> 'itens' as l`)
    conferir(Array.isArray(daLista?.l), 'a lista "sem programação" abre para quem vê a Programação', JSON.stringify(daLista).slice(0, 120))

    titulo('SESSAO-86 · o modo espião: o urgente do teste some com o teste')
    await bd.exec('savepoint esp86')
    const TESTE = '00000000-0000-0000-0000-00000086e5e5'
    // o João dentro de um teste: o aviso que nasce ali leva a marca do teste e não sai pelo canal
    await bd.exec(`update public.plt_usuarios set espiao_sessao = '${TESTE}' where id = '${ID.joao}'`)
    const sinaisEsp = Number((await um(`select count(*)::int as n from realtime.messages`)).n)
    await logado(A.joao, `select plt_privado.fn_avisar_publico('cliente_aviso_entrega', 'remarcar_entrega', null, null, 'TESTE AGENTE 86', 'do teste') as n`)
    await bd.exec(`update public.plt_usuarios set espiao_sessao = null where id = '${ID.joao}'`)
    const doTeste = await um(`select count(*)::int as n, bool_and(urgente) as urgente from public.plt_notificacoes where espiao = '${TESTE}'`)
    conferir(doTeste.n === 4 && doTeste.urgente
             && Number((await um(`select count(*)::int as n from realtime.messages`)).n) === sinaisEsp,
             'dentro do teste: o urgente nasce com a marca do teste e nada sai pelo canal', JSON.stringify(doTeste))
    const foraVe = await logado(A.gui, `select count(*)::int as n from public.plt_fn_meus_avisos(50) where titulo = 'TESTE AGENTE 86'`)
    conferir(foraVe.n === 0, 'quem está fora do teste não vê o urgente do teste')
    await bd.exec(`select set_config('plt.espiao_limpeza', 'on', true)`)
    await bd.exec(`delete from public.plt_notificacoes where espiao = '${TESTE}'`)
    await bd.exec(`select set_config('plt.espiao_limpeza', '', true)`)
    const sobrou = await um(`select count(*)::int as n from public.plt_notificacoes where espiao = '${TESTE}'`)
    conferir(sobrou.n === 0, 'o urgente nascido no teste é apagado pela limpeza do teste', JSON.stringify({ doTeste, sobrou }))
    await bd.exec('rollback to savepoint esp86; release savepoint esp86')

    titulo('SESSAO-86 · ensaio ×100: a leitura do sino com 20.000 avisos da pessoa')
    await bd.exec(`insert into public.plt_notificacoes (destinatario_id, tipo, titulo, corpo, criada_em, lida_em)
                   select '${ID.gui}', 'automacao', 'Volume ' || g, 'TESTE 86', now() - make_interval(mins => g), case when g % 3 = 0 then null else now() end
                     from generate_series(1, 20000) g;
                   analyze public.plt_notificacoes;`)
    const medirSino = async () => {
      const tempos = []
      for (let i = 0; i < 25; i += 1) {
        const t0 = velocidade.agora()
        await logado(A.gui, `select count(*) from public.plt_fn_meus_avisos(20)`)
        tempos.push(velocidade.agora() - t0)
      }
      tempos.sort((a, b) => a - b)
      return tempos[Math.floor(tempos.length * 0.95) - 1]
    }
    const p95 = await medirSino()
    const naGui = await logado(A.gui, `select count(*)::int as n, count(*) filter (where urgente)::int as u from public.plt_fn_meus_avisos(20)`)
    conferir(naGui.n === 20 && naGui.u === 3, 'com 20.000 avisos: os 20 mais novos (os 3 urgentes de agora estão entre eles)', JSON.stringify(naGui))
    await velocidade('a leitura do sino responde dentro do teto (p95 de 25; teto 50 ms)', async (n) => (n === 1 ? p95 : medirSino()), (ms) => ms <= 50,
      { texto: (ms) => `p95 ${ms.toFixed(1)} ms` })
    const plano = (await linhas(`explain select n.id from public.plt_notificacoes n where n.destinatario_id = '${ID.gui}'
                                   and n.urgente and n.lida_em is null and n.fechada_em is null order by n.criada_em desc limit 50`))
      .map((x) => x['QUERY PLAN']).join(' | ')
    conferir(/plt_notificacoes_urgentes_idx|Index/.test(plano) && !/Seq Scan/.test(plano), 'os urgentes em aberto vêm pelo índice novo (sem varrer a tabela)', plano)
  } finally {
    await bd.exec('rollback')
    await como('')
  }
}
