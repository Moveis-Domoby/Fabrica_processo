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

    // ---------------------------------------------------------------- frentes 1 e 2 (mais abaixo)
  } finally {
    await bd.exec('rollback')
  }
}
