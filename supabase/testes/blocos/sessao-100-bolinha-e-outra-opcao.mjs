/**
 * SESSAO-100 · a bolinha do setor nos cards de entrega e a "Outra opção" no "Não entregue".
 *
 * Prova, numa transação desfeita no fim (nada fica):
 *   frente 3 · a porta do "não entregue", com a mesma assinatura, aceita o motivo
 *     da lista vazio SÓ com o texto (3 letras ou números, até 200); o texto é o
 *     motivo do fato, sem motivo_id e sem repetir na observação; a data segue
 *     opcional mesmo com o texto igual a um motivo da lista; o selo da lista lê;
 *     os motivos da lista seguem iguais; quem executa é igual a antes;
 *   frente 1 · (ver abaixo) as cores, a trava, a porta da cor, o setor novo;
 *   frente 2 · (ver abaixo) as bolinhas nas quatro portas e o sinal ao vivo.
 */
import { readFile } from 'node:fs/promises'
import path from 'node:path'

export const MIGRATION_OUTRA = '20261228210000_plt_100_outra_opcao.sql'
export const MIGRATION_CORES = '20261228220000_plt_100_cores_e_bolinha.sql'

export default async function blocoSessao100({ bd, conferir, titulo, MIGRATIONS }) {
  const nomes = (await import('node:fs')).readdirSync(MIGRATIONS)
  const minhas = [MIGRATION_OUTRA, MIGRATION_CORES].filter((m) => nomes.includes(m))
  titulo('SESSAO-100 · as atualizações reaplicam por cima (E-81)')
  for (const m of minhas) {
    const sql = await readFile(path.join(MIGRATIONS, m), 'utf8')
    await bd.exec(sql)
    await bd.exec(sql)
  }
  conferir(true, `as atualizações da sessão rodam duas vezes seguidas sem erro (${minhas.length})`)

  const um = async (q) => (await bd.query(q)).rows[0]
  const linhas = async (q) => (await bd.query(q)).rows
  const como = (auth) => bd.exec(`select set_config('request.jwt.claim.sub', '${auth ?? ''}', false)`)
  const j = (o) => `'${JSON.stringify(o).replace(/'/g, "''")}'::jsonb`
  let sp = 0
  const logado = async (auth, q) => {
    const nome = `l100_${sp++}`
    await bd.exec(`savepoint ${nome}`)
    try {
      await como(auth)
      const r = await bd.query(q)
      await bd.exec(`release savepoint ${nome}`)
      return r.rows[0]
    } catch (e) {
      await bd.exec(`rollback to savepoint ${nome}`)
      throw e
    } finally {
      await como('')
    }
  }
  const erroDe = async (auth, q) => {
    try {
      await logado(auth, q)
      return null
    } catch (e) {
      return e.message
    }
  }
  const id = async (q) => Number((await um(q)).id)

  titulo('SESSAO-100 · frente 3: quem executa a porta do "não entregue"')
  const porta = await um(`
    select has_function_privilege('authenticated', p.oid, 'execute') as logado,
           has_function_privilege('anon', p.oid, 'execute') as anonimo, p.prosrc as corpo
      from pg_proc p where p.oid = 'public.plt_fn_entrega_nao_realizada(bigint, bigint, text, date, boolean)'::regprocedure`)
  conferir(porta.logado && !porta.anonimo, 'a porta continua de quem está logado, nunca do visitante, com a mesma assinatura')
  conferir(/RECRIADA DEPOIS DA TROCA \(SESSAO-100\)/.test(porta.corpo) && /fn_espiao_atual/.test(porta.corpo),
           'o corpo leva a marca da trava (E-475) e o modo espião')

  await bd.exec('begin')
  try {
    const ADM = '00000000-0000-0000-0000-0000000100a1'
    const LOG = '00000000-0000-0000-0000-0000000100a2'
    const ENT = '00000000-0000-0000-0000-0000000100a3'
    const OPE = '00000000-0000-0000-0000-0000000100a4'
    // as pessoas pelo cargo (o modelo de permissões de hoje — como a prova da 91)
    const cargo = async (chave) => Number((await um(`select id from public.plt_cargos where tipo = 'cargo' and chave = '${chave}'`)).id)
    const pessoa = async (auth, nome, usuario, cargoId, nivel, n, extra = []) => {
      await bd.exec(`insert into public.plt_usuarios (nome, email, cpf, usuario, auth_user_id, cargo_id, nivel, senha_padrao)
               values ('${nome}', '${usuario}@s100.teste', '1009900000${n}', '${usuario}', '${auth}', ${cargoId}, '${nivel}', false)`)
      await bd.exec(`update public.plt_usuarios set cargo_id = ${cargoId}, nivel = '${nivel}', permissoes_extra = array[${extra.map((x) => `'${x}'`).join(', ')}]::text[], permissoes_tiradas = '{}'
                     where auth_user_id = '${auth}'`)
    }
    await pessoa(ADM, 'Admin 100', 'admin100', await cargo('admin'), 'admin', 1)
    await pessoa(LOG, 'Logística 100', 'logistica100', await cargo('adm_logistica'), 'administrativo', 2, ['rotas.programacao.programar'])
    await pessoa(ENT, 'Entregador 100', 'entregador100', await cargo('entregador'), 'operador', 3)
    await pessoa(OPE, 'Comercial 100', 'comercial100', await cargo('operador_comercial'), 'operador', 4)
    await bd.exec(`
      update public.plt_setores set qualidade_envio_tipos = '{}', qualidade_recebimento_tipos = '{}';
      insert into public.produtos (tiny_id, codigo, descricao, classe, situacao, unidade)
        values (9910001, 'SX100A', 'Cômoda Teste 100', 'F', 'A', 'un'),
               (9910002, 'SX100B', 'Mesa Teste 100', 'F', 'A', 'un') on conflict (tiny_id) do nothing;
      insert into public.plt_caminhoes (nome, placa) values ('Baú 100', 'TST1001');`)
    const SET = Object.fromEntries((await linhas(`select codigo, id from public.plt_setores`)).map((r) => [r.codigo, Number(r.id)]))
    const CAM = await id(`select id from public.plt_caminhoes where placa = 'TST1001'`)
    const HOJE = (await um(`select ((now() at time zone 'America/Fortaleza')::date)::text as d`)).d
    const AMANHA = (await um(`select ('${HOJE}'::date + 1)::text as d`)).d
    const brasil = (iso) => iso.split('-').reverse().join('/')
    const pedido = (numero, itens) => ({
      id: String(9100000 + (numero % 1000)), numero: String(numero), data_pedido: brasil(HOJE), data_prevista: brasil(HOJE),
      situacao: 'Preparando envio', total_produtos: '500.00', total_pedido: '500.00', valor_frete: '0.00',
      forma_pagamento: 'pix', meio_pagamento: '', forma_envio: 'X', parcelas: [], marcadores: [],
      obs: '', obs_interna: '', nome_vendedor: 'Vendedora 100', codigo_rastreamento: '', url_rastreamento: '',
      nome_transportador: 'Entrega própria',
      cliente: { codigo: '', nome: `Cliente Inventado ${numero}`, nome_fantasia: '', tipo_pessoa: 'F', cpf_cnpj: '', ie: '', rg: '',
                 endereco: 'Rua Inventada', numero: '100', complemento: '', bairro: 'Centro', cep: '59000-100', cidade: 'Natal',
                 uf: 'RN', fone: '84999990100', email: '' },
      itens: itens.map(([codigo, descricao, q]) => ({ item: { id_produto: '', codigo, descricao, unidade: 'UN', quantidade: `${q}.00`, valor_unitario: '100.00' } })),
    })
    const gravar = async (numero, itens) => {
      const r = await um(`select public.fn_upsert_pedido(p => ${j(pedido(numero, itens))}, p_tipo => 'inclusao_pedido', p_tiny_id => ${9100000 + (numero % 1000)}, p_origem => 'webhook')::int as id`)
      await bd.exec('set constraints plt_pedidos_zz_itens immediate; set constraints plt_pedidos_zz_itens deferred')
      const pid = Number(r.id)
      return { pid, card: await id(`select id from public.plt_cards where pedido_id = ${pid} and tipo = 'pedido'`), numero }
    }
    /** Uma peça do pedido no setor/etapa pedidos (o card nasce lá, pelo fato card_criado). */
    const peca = async (P, seq, indice, codigo, setor, etapa = null) => {
      await bd.exec(`
        insert into public.plt_cards (tipo, pedido_id, card_pai_id, item_seq, item_codigo, item_descricao, indice_unidade, total_unidades)
          values ('unidade', ${P.pid}, ${P.card}, ${seq}, '${codigo}', 'peça', ${indice}, 1);
        insert into public.plt_eventos (card_id, tipo, setor_destino_id, etapa_destino_id, origem)
          values ((select max(id) from public.plt_cards where tipo = 'unidade'), 'card_criado', ${setor}, ${etapa ?? 'null'}, 'api');`)
      return id(`select max(id) as id from public.plt_cards where tipo = 'unidade'`)
    }

    // ---------------------------------------------------------------- frente 3
    titulo('SESSAO-100 · frente 3: "Outra opção" no "Não entregue"')
    const P3 = await gravar(991001, [['SX100A', 'Cômoda Teste 100', 1]])
    await peca(P3, 1, 1, 'SX100A', SET.aguardo)
    const AUS = await id(`select id from public.plt_motivos where tipo = 'nao_entregue' and ativo order by ordem, id limit 1`)
    await bd.exec(`
      insert into public.plt_motivos (tipo, texto, ordem) select 'nao_entregue', 'Entrega reagendada', 991
       where not exists (select 1 from public.plt_motivos where tipo = 'nao_entregue' and texto = 'Entrega reagendada')`)
    const REAG = await id(`select id from public.plt_motivos where tipo = 'nao_entregue' and texto = 'Entrega reagendada'`)
    const programar = (P, dia = HOJE) => logado(LOG, `select public.plt_fn_programar_entrega(${P.card}, '${dia}', ${CAM}, 1, null)`)
    await programar(P3)
    const ne = (texto, extra = '') =>
      `select public.plt_fn_entrega_nao_realizada(${P3.card}, null, ${texto === null ? 'null' : `'${texto}'`}${extra}) as e`
    for (const [texto, rotulo] of [[null, 'sem texto'], ['   ', 'só espaço'], ['a .-', 'só 1 letra com ponto e traço'], ['ab', 'só 2 letras']]) {
      const e = await erroDe(LOG, ne(texto))
      conferir(e === 'Escreva o motivo de não ter entregue.', `sem motivo da lista e ${rotulo}: recusa com a frase`, e ?? 'aceitou')
    }
    const longo = await erroDe(LOG, ne('x'.repeat(201)))
    conferir(/até 200 letras/.test(longo ?? ''), 'mais de 200 letras: recusa', longo ?? 'aceitou')
    const semMotivoComTexto = await erroDe(LOG, `select public.plt_fn_entrega_nao_realizada(${P3.card}, 999999, 'portão fechado') as e`)
    conferir(semMotivoComTexto === 'Escolha o motivo de não ter entregue.', 'motivo da lista que não existe continua recusado (com texto ou não)')
    // o texto igual a "Entrega reagendada" não liga a data obrigatória
    const ev = Number((await logado(LOG, ne('Entrega reagendada'))).e)
    const fato = await um(`select observacao, dados from public.plt_eventos where id = ${ev}`)
    conferir(fato.observacao === 'Entrega reagendada' && fato.dados.motivo === 'Entrega reagendada'
             && !('motivo_id' in fato.dados) && !('observacao' in fato.dados) && !('data_combinada' in fato.dados),
             'o texto É o motivo (observação do evento e dados.motivo), sem motivo_id, sem repetir na observação e sem data — mesmo escrito igual a um motivo da lista',
             JSON.stringify(fato))
    const ficou = await um(`select count(*)::int as n from public.plt_programacoes where card_id = ${P3.card}`)
    conferir(ficou.n === 0, 'o pedido sai da rota e volta para "Programar" (como no motivo da lista)')
    const lista = (await logado(LOG, `select public.plt_fn_programacao_candidatos('991001', null, null, null, null, null, 50) as r`)).r
    const item = (lista.itens ?? []).find((x) => x.numero === 991001)
    conferir(item?.nao_entregue?.motivo === 'Entrega reagendada' && !item?.nao_entregue?.observacao,
             'o selo da lista mostra o texto como o motivo, sem detalhe repetido', JSON.stringify(item?.nao_entregue))
    // "Cliente cancelou o pedido" escrito não esconde a data; a data combinada vale
    await programar(P3)
    const ev2 = Number((await logado(LOG, ne('Cliente cancelou o pedido', `, '${AMANHA}'::date`))).e)
    const fato2 = await um(`select dados from public.plt_eventos where id = ${ev2}`)
    conferir(fato2.dados.data_combinada === AMANHA && fato2.dados.motivo === 'Cliente cancelou o pedido',
             'texto igual a "Cliente cancelou o pedido" não esconde a data: a data combinada é aceita')
    // os motivos da lista seguem iguais
    await programar(P3)
    const e3 = await erroDe(LOG, `select public.plt_fn_entrega_nao_realizada(${P3.card}, ${REAG}, 'detalhe') as e`)
    conferir(e3 === 'Diga para quando ficou combinada a entrega.', 'o motivo da lista "Entrega reagendada" continua pedindo a data')
    const ev4 = Number((await logado(LOG, `select public.plt_fn_entrega_nao_realizada(${P3.card}, ${AUS}, 'portão fechado') as e`)).e)
    const fato4 = await um(`select observacao, dados from public.plt_eventos where id = ${ev4}`)
    conferir(Number(fato4.dados.motivo_id) === AUS && fato4.dados.observacao === 'portão fechado'
             && fato4.observacao === `${fato4.dados.motivo} — portão fechado`,
             'motivo da lista + detalhe: grava como antes (motivo_id, motivo — detalhe, observação)', JSON.stringify(fato4))
    await programar(P3)
    const semPermissao = await erroDe(OPE, ne('portão fechado'))
    conferir(/permissão/.test(semPermissao ?? ''), 'quem não marca entrega continua recusado na "Outra opção"', semPermissao ?? 'aceitou')

    // ---------------------------------------------------------------- frente 1
    titulo('SESSAO-100 · frente 1: a cor de cada setor')
    const esperadas = { pcp: 'cinza', secc: 'marinho', cnc: 'roxo', fitamento: 'rosa', furacao: 'ciano', montagem: 'marrom',
                        limpeza_embalagem: 'azul', aguardo: 'verde', rotas: 'petroleo', estoque: 'grafite', devolucao: 'laranja' }
    const cores = Object.fromEntries((await linhas(`select codigo, cor from public.plt_setores`)).map((r) => [r.codigo, r.cor]))
    conferir(Object.entries(esperadas).every(([c, cor]) => cores[c] === cor),
             'os 11 setores com a cor da tabela', JSON.stringify(cores))
    const trava = await erroDe(null, `update public.plt_setores set cor = '#ff0000' where codigo = 'cnc'`)
    conferir(/plt_setores_cor_ck/.test(trava ?? ''), 'a trava recusa cor fora dos 12 nomes (o hexadecimal nunca)', trava ?? 'aceitou')
    const validada = await um(`select convalidated as v from pg_constraint where conname = 'plt_setores_cor_ck'`)
    conferir(validada.v === true, 'a trava está validada (todos os setores dentro dela)')
    const porta = await um(`
      select has_function_privilege('authenticated', 'public.plt_fn_setor_cor_definir(bigint, text)', 'execute') as logado,
             has_function_privilege('anon', 'public.plt_fn_setor_cor_definir(bigint, text)', 'execute') as anonimo,
             has_function_privilege('authenticated', 'plt_privado.fn_pedido_setores(bigint, integer)', 'execute') as regra`)
    conferir(porta.logado && !porta.anonimo && !porta.regra,
             'a porta da cor é de quem está logado (nunca do visitante); a regra das bolinhas não é de ninguém')
    const direto = await erroDe(ADM, `update public.plt_setores set cor = 'oliva' where codigo = 'cnc'`)
    conferir(/Configurações › Setores e etapas/.test(direto ?? ''), 'a gravação direta da cor é recusada, até para o admin', direto ?? 'aceitou')
    const semPerm = await erroDe(LOG, `select public.plt_fn_setor_cor_definir(${SET.cnc}, 'oliva') as r`)
    conferir(semPerm === 'Você não tem a permissão de criar e editar setores.', 'quem não edita setores é recusado pelo banco', semPerm ?? 'aceitou')
    const corRuim = await erroDe(ADM, `select public.plt_fn_setor_cor_definir(${SET.cnc}, 'vermelho') as r`)
    conferir(corRuim === 'Escolha uma das cores da lista.', 'cor fora da lista é recusada pela porta')
    await logado(ADM, `select public.plt_fn_setor_cor_definir(${SET.cnc}, 'oliva') as r`)
    const livre = await um(`select cor from public.plt_setores where id = ${SET.cnc}`)
    conferir(livre.cor === 'oliva', 'trocar por uma cor livre muda só o setor')
    await logado(ADM, `select public.plt_fn_setor_cor_definir(${SET.cnc}, 'marinho') as r`)
    const par = Object.fromEntries((await linhas(`select codigo, cor from public.plt_setores where codigo in ('cnc', 'secc')`)).map((r) => [r.codigo, r.cor]))
    conferir(par.cnc === 'marinho' && par.secc === 'oliva', 'trocar por cor em uso inverte as duas no mesmo gesto', JSON.stringify(par))
    const trilha = await um(`select contexto from public.plt_logs_atividade where acao = 'setor_cor_alterada' order by id desc limit 1`)
    conferir(trilha?.contexto?.cor_antes === 'oliva' && trilha.contexto.cor === 'marinho' && trilha.contexto.trocou_com_setor === 'SECC',
             'a Auditoria registra quem, de que cor, para que cor e com quem trocou', JSON.stringify(trilha?.contexto))
    // de volta (para as bolinhas abaixo)
    await logado(ADM, `select public.plt_fn_setor_cor_definir(${SET.cnc}, 'roxo') as r`)
    await logado(ADM, `select public.plt_fn_setor_cor_definir(${SET.secc}, 'marinho') as r`)
    // setor novo: nasce com a primeira cor livre; sem cor livre, sem cor (na bateria inteira, outros
    // blocos podem ter deixado setores de teste — a cor livre esperada é lida na hora)
    const livreAgora = async () => (await um(`select c from unnest(plt_privado.fn_setor_cores()) with ordinality t(c, i)
                                              where not exists (select 1 from public.plt_setores s where s.cor = t.c) order by i limit 1`))?.c ?? null
    if ((await livreAgora()) === null) {
      // os setores de teste dos blocos de cima já pegaram as 12: solta a cor de um deles (dentro da transação)
      await bd.exec(`select set_config('plt.setor_cor_porta', 'on', true);
        update public.plt_setores set cor = null where id = (select max(id) from public.plt_setores
          where cor is not null and codigo not in ('pcp', 'secc', 'cnc', 'fitamento', 'furacao', 'montagem', 'limpeza_embalagem', 'aguardo', 'rotas', 'estoque', 'devolucao'));
        select set_config('plt.setor_cor_porta', '', true);`)
    }
    const esperada = await livreAgora()
    await bd.exec(`insert into public.plt_setores (codigo, nome, papel_no_fluxo, ordem) values ('teste100a', 'TESTE 100 A', 'producao', 65)`)
    const novo = await um(`select cor from public.plt_setores where codigo = 'teste100a'`)
    conferir(esperada !== null && novo.cor === esperada, 'setor novo nasce com a primeira cor livre', `${novo.cor} (esperada ${esperada})`)
    let k = 0
    while ((await livreAgora()) !== null && k < 13) {
      await bd.exec(`insert into public.plt_setores (codigo, nome, papel_no_fluxo, ordem) values ('teste100c${k}', 'TESTE 100 C${k}', 'producao', 67)`)
      k++
    }
    await bd.exec(`insert into public.plt_setores (codigo, nome, papel_no_fluxo, ordem) values ('teste100b', 'TESTE 100 B', 'producao', 66)`)
    const semCor = await um(`select cor from public.plt_setores where codigo = 'teste100b'`)
    conferir(semCor.cor === null, 'sem cor livre, o setor novo fica sem cor (a bolinha vazada)')
    await bd.exec(`delete from public.plt_setores where codigo like 'teste100%'`)

    // ---------------------------------------------------------------- frente 2
    titulo('SESSAO-100 · frente 2: as bolinhas nas quatro portas')
    const etapa = async (setor, nome, ordem) => id(`insert into public.plt_etapas (setor_id, nome, ordem) values (${setor}, '${nome}', ${ordem}) returning id`)
    const ET = {
      usinar: await etapa(SET.cnc, 'A USINAR 100', 1),
      limpar: await etapa(SET.limpeza_embalagem, 'A LIMPAR 100', 1),
      expedir: await etapa(SET.limpeza_embalagem, 'EXPEDIÇÃO 100', 2),
    }
    // os pedidos inventados: um setor; dois setores; duas etapas no mesmo setor; no PCP; pronto; só frete
    const A = await gravar(991101, [['SX100A', 'Cômoda Teste 100', 1]])
    await peca(A, 1, 1, 'SX100A', SET.cnc, ET.usinar)
    const B = await gravar(991102, [['SX100A', 'Cômoda Teste 100', 1], ['SX100B', 'Mesa Teste 100', 1]])
    await peca(B, 1, 1, 'SX100A', SET.cnc, ET.usinar)
    await peca(B, 2, 1, 'SX100B', SET.aguardo)
    const C = await gravar(991103, [['SX100A', 'Cômoda Teste 100', 3]])
    await peca(C, 1, 1, 'SX100A', SET.limpeza_embalagem, ET.limpar)
    await peca(C, 1, 2, 'SX100A', SET.limpeza_embalagem, ET.limpar)
    await peca(C, 1, 3, 'SX100A', SET.limpeza_embalagem, ET.expedir)
    const D = await gravar(991104, [['SX100A', 'Cômoda Teste 100', 2]])
    const E = await gravar(991105, [['SX100A', 'Cômoda Teste 100', 1]])
    await peca(E, 1, 1, 'SX100A', SET.aguardo)
    const F = await gravar(991106, [['FRETE', 'Frete', 1]])
    const G = await gravar(991107, [['SX100A', 'Cômoda Teste 100', 2]])
    await peca(G, 1, 1, 'SX100A', SET.cnc, ET.usinar)
    const regra = async (P) => (await um(`
      select plt_privado.fn_pedido_setores(${P.pid}, pp.a_entregar) as s, pp.a_entregar, pp.unidades_prontas
        from plt_privado.vw_pedido_prontidao pp where pp.card_id = ${P.card}`))
    const rA = await regra(A)
    conferir(rA.s?.length === 1 && rA.s[0].nome === 'CNC' && rA.s[0].cor === 'roxo' && rA.s[0].etapas[0].etapa === 'A USINAR 100' && rA.s[0].n === 1,
             'um setor: uma bolinha, com a cor, o setor e a etapa', JSON.stringify(rA.s))
    const rB = await regra(B)
    conferir(rB.s?.length === 2 && rB.s[0].nome === 'CNC' && rB.s[1].nome === 'PEDIDOS EM AGUARDO' && rB.s[1].pronta === true && !rB.s[0].pronta,
             'dois setores: duas bolinhas, na ordem do galpão; a da Expedição é "pronta"', JSON.stringify(rB.s))
    const rC = await regra(C)
    conferir(rC.s?.length === 1 && rC.s[0].n === 3 && rC.s[0].etapas.length === 2 && rC.s[0].etapas[0].n === 2 && rC.s[0].etapas[1].n === 1,
             'duas etapas no mesmo setor: uma bolinha, com as duas etapas', JSON.stringify(rC.s))
    const rD = await regra(D)
    conferir(rD.s?.length === 1 && rD.s[0].nome === 'PCP' && rD.s[0].n === 2 && rD.s[0].etapas[0].sem_liberar === true,
             'no PCP (nada liberado): a bolinha do PCP, "ainda sem liberar"', JSON.stringify(rD.s))
    const rE = await regra(E)
    conferir(rE.s?.length === 1 && rE.s[0].pronta === true, 'pronto: a bolinha da Expedição', JSON.stringify(rE.s))
    const rF = await regra(F)
    conferir(rF.s === null, 'só frete: nenhuma bolinha')
    const rG = await regra(G)
    conferir(rG.s?.length === 2 && rG.s[0].nome === 'PCP' && rG.s[0].n === 1 && rG.s[1].nome === 'CNC',
             'liberado em parte: a peça que falta liberar conta no PCP', JSON.stringify(rG.s))
    const soma = (s) => (s ?? []).reduce((t, x) => t + x.n, 0)
    const prontas = (s) => (s ?? []).filter((x) => x.pronta).reduce((t, x) => t + x.n, 0)
    const todos = [rA, rB, rC, rD, rE, rF, rG]
    conferir(todos.every((r) => soma(r.s) === r.a_entregar), 'a soma das bolinhas é o que falta entregar, em todos',
             JSON.stringify(todos.map((r) => [soma(r.s), r.a_entregar])))
    conferir(todos.every((r) => prontas(r.s) === r.unidades_prontas), 'as prontas das bolinhas são as mesmas do selo')

    // as quatro portas: programar a, b, c (hoje), deixar d, e, f, g sem programação
    for (const P of [A, B, C]) await programar(P)
    const cand = (await logado(LOG, `select public.plt_fn_programacao_candidatos('9911', null, null, null, null, 'numero', 50) as r`)).r
    const porNum = Object.fromEntries((cand.itens ?? []).map((x) => [x.numero, x]))
    conferir(porNum[991104]?.setores?.[0]?.nome === 'PCP' && porNum[991105]?.setores?.[0]?.pronta === true
             && porNum[991106] !== undefined && !('setores' in porNum[991106]),
             'Programar: a chave "setores" vem com as bolinhas e só nasce quando há peça (só frete, sem a chave)',
             JSON.stringify(Object.keys(porNum)))
    const progr = await linhas(`select numero, setores from public.plt_fn_programadas(false, null, null, 50, 0, '9911')`)
    // (a porta de tabela, como a logística)
    await bd.exec(`select set_config('request.jwt.claim.sub', '${LOG}', false)`)
    const progrLog = await linhas(`select numero, setores from public.plt_fn_programadas(false, null, null, 50, 0, '9911')`)
    const rotasLog = await linhas(`select numero, setores from public.plt_fn_rotas('pronta', '9911', 50, 0)`)
    await bd.exec(`select set_config('request.jwt.claim.sub', '', false)`)
    const pg = Object.fromEntries(progrLog.map((x) => [x.numero, x.setores]))
    conferir(pg[991102]?.length === 2 && pg[991103]?.[0]?.etapas?.length === 2,
             'Já programadas: a coluna "setores" com as bolinhas', JSON.stringify(pg) + ` (sem pessoa: ${progr.length})`)
    const rt = Object.fromEntries(rotasLog.map((x) => [x.numero, x.setores]))
    conferir(rt[991101]?.[0]?.nome === 'CNC' && rt[991102]?.length === 2, 'Entregas › A entregar: a coluna "setores" com as bolinhas', JSON.stringify(rt))
    const dia = (await logado(LOG, `select public.plt_fn_entregas_do_dia('${HOJE}'::date, ${CAM}, 1) as r`)).r
    const ed = Object.fromEntries((dia.entregas ?? []).map((x) => [x.numero, x]))
    conferir(ed[991102]?.setores?.length === 2, 'Entregas do dia (logística): a chave "setores" com as bolinhas')
    await bd.exec(`insert into public.plt_programacao_equipes (data_entrega, caminhao_id, rota, usuario_id)
                   select '${HOJE}'::date, ${CAM}, 1, id from public.plt_usuarios where auth_user_id = '${ENT}'`)
    const diaEnt = (await logado(ENT, `select public.plt_fn_entregas_do_dia('${HOJE}'::date, ${CAM}, 1) as r`)).r
    conferir((diaEnt.entregas ?? []).length >= 3 && (diaEnt.entregas ?? []).every((x) => !('setores' in x)),
             'Entregas do dia (entregador): a tela dele não muda — sem a chave', JSON.stringify((diaEnt.entregas ?? []).map((x) => Object.keys(x).includes('setores'))))
    const acl = await linhas(`
      select p.proname, has_function_privilege('authenticated', p.oid, 'execute') as l, has_function_privilege('anon', p.oid, 'execute') as a,
             has_function_privilege('service_role', p.oid, 'execute') as s, p.prosrc ~ 'RECRIADA DEPOIS DA TROCA \\(SESSAO-100\\)' as marca
        from pg_proc p join pg_namespace n on n.oid = p.pronamespace
       where n.nspname = 'public' and p.proname in ('plt_fn_programacao_candidatos', 'plt_fn_programadas', 'plt_fn_rotas', 'plt_fn_entregas_do_dia')`)
    conferir(acl.length === 4 && acl.every((x) => x.l && !x.a && x.marca) && acl.find((x) => x.proname === 'plt_fn_programadas').s,
             'as quatro portas: de quem está logado, nunca do visitante (Já programadas também do servidor, como antes), com a marca da trava',
             JSON.stringify(acl))

    // o sinal ao vivo próprio
    titulo('SESSAO-100 · frente 2: o sinal ao vivo "setores"')
    await bd.exec(`delete from realtime.messages`)
    const idPeca = await id(`select id from public.plt_cards where pedido_id = ${A.pid} and tipo = 'unidade'`)
    await bd.exec(`select set_config('plt.avisado_rotas_setores', '', false)`)
    await bd.exec(`insert into public.plt_eventos (card_id, tipo, setor_origem_id, setor_destino_id, origem)
                   values (${idPeca}, 'movimentacao_setor', ${SET.cnc}, ${SET.fitamento}, 'api')`)
    const sinais = await linhas(`select topic, event from realtime.messages where topic = 'plt-aviso:rotas'`)
    conferir(sinais.some((m) => m.event === 'setores'), 'a peça de pedido que muda de setor manda o sinal "setores" no canal rotas', JSON.stringify(sinais))
    const rA2 = await regra(A)
    conferir(rA2.s?.[0]?.nome === 'FITAMENTO', 'e a bolinha já mostra o setor novo')
  } finally {
    await bd.exec('rollback')
  }
}
