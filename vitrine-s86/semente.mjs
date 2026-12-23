/**
 * A semente da vitrine da SESSAO-86: o João Lucas e o Guilherme com a permissão nova (por
 * ajuste da pessoa), o dono (super admin), um Admin comum e alguém que só remarca; uma rota de
 * amanhã com quatro clientes que receberam a mensagem da véspera — e as respostas que viram
 * os avisos urgentes ("Preciso remarcar" ×2, "Falar com logística", o texto depois do lembrete).
 * Tudo pelas portas de verdade (a resposta do cliente é a da máquina). Nomes com TESTE AGENTE.
 */
export async function semente(bd, AUTH) {
  const um = async (q) => (await bd.query(q)).rows[0]
  const cargo = async (chave) => Number((await um(`select id from public.plt_cargos where tipo = 'cargo' and chave = '${chave}'`)).id)
  const soVer = Number((await um(`insert into public.plt_cargos (nome, nivel, area, permissoes)
                                   values ('Só vê a Programação', 'operador', 'rotas', array['rotas.programacao.ver']) returning id`)).id)
  const pessoa = async (auth, nome, usuario, cargoId, nivel, n, extra = []) => {
    await bd.exec(`insert into public.plt_usuarios (nome, email, cpf, usuario, auth_user_id, cargo_id, nivel, senha_padrao)
                   values ('${nome}', '${usuario}@vitrine.local', '8698000000${n}', '${usuario}', '${auth}', ${cargoId}, '${nivel}', false)`)
    await bd.exec(`update public.plt_usuarios set cargo_id = ${cargoId}, nivel = '${nivel}',
                     permissoes_extra = array[${extra.map((x) => `'${x}'`).join(', ')}]::text[], permissoes_tiradas = '{}'
                   where auth_user_id = '${auth}'`)
  }
  await pessoa(AUTH.joao, 'João Lucas (vitrine)', 'vit.joao', await cargo('adm_logistica'), 'administrativo', 1, ['rotas.programacao.remarcar'])
  await pessoa(AUTH.gui, 'Guilherme (vitrine)', 'vit.gui', await cargo('admin'), 'admin', 2, ['rotas.programacao.remarcar'])
  await pessoa(AUTH.dono, 'Dono (vitrine)', 'vit.dono', await cargo('super_admin'), 'super_admin', 3)
  await pessoa(AUTH.adm, 'Admin comum (vitrine)', 'vit.adm', await cargo('admin'), 'admin', 4)

  await bd.exec(`
    update public.plt_setores set qualidade_envio_tipos = '{}', qualidade_recebimento_tipos = '{}' where codigo in ('aguardo', 'rotas', 'devolucao', 'pcp');
    insert into public.produtos (tiny_id, codigo, descricao, classe, situacao, unidade)
      values (9986101, 'VT86', 'Guarda-roupa TESTE AGENTE', 'F', 'A', 'un') on conflict (tiny_id) do nothing;
    insert into public.plt_caminhoes (nome, placa) values ('Baú TESTE AGENTE', 'VIT8686');`)
  const AGU = Number((await um(`select id from public.plt_setores where codigo = 'aguardo'`)).id)
  const CAM = Number((await um(`select id from public.plt_caminhoes where placa = 'VIT8686'`)).id)
  const HOJE = (await um(`select ((now() at time zone 'America/Fortaleza')::date)::text as d`)).d
  const AMANHA = (await um(`select ('${HOJE}'::date + 1)::text as d`)).d
  const brasil = (iso) => iso.split('-').reverse().join('/')
  const j = (o) => `'${JSON.stringify(o).replace(/'/g, "''")}'::jsonb`
  const novo = async (numero, nome, bairro) => {
    const p = {
      id: String(8686100 + (numero % 100)), numero: String(numero), data_pedido: brasil(HOJE), data_prevista: brasil(AMANHA),
      situacao: 'Preparando envio', total_produtos: '900.00', total_pedido: '900.00', valor_frete: '0.00',
      forma_pagamento: 'pix', meio_pagamento: '', forma_envio: 'X', parcelas: [], marcadores: [], obs: '', obs_interna: '',
      nome_vendedor: 'Vendedora', codigo_rastreamento: '', url_rastreamento: '', nome_transportador: 'Entrega própria',
      cliente: { codigo: '', nome, nome_fantasia: '', tipo_pessoa: 'F', cpf_cnpj: '', ie: '', rg: '', endereco: 'Rua TESTE AGENTE',
                 numero: String(numero % 100), complemento: '', bairro, cep: '59000-000', cidade: 'Natal', uf: 'RN', fone: '84999990000', email: '' },
      itens: [{ item: { id_produto: '', codigo: 'VT86', descricao: 'Guarda-roupa TESTE AGENTE', unidade: 'UN', quantidade: '1.00', valor_unitario: '900.00' } }],
    }
    await bd.exec('begin')
    const pid = Number((await um(`select public.fn_upsert_pedido(p => ${j(p)}, p_tipo => 'inclusao_pedido', p_tiny_id => ${Number(p.id)}, p_origem => 'webhook')::int as id`)).id)
    await bd.exec('commit')
    const card = Number((await um(`select id from public.plt_cards where pedido_id = ${pid} and tipo = 'pedido'`)).id)
    await bd.exec(`
      insert into public.plt_cards (tipo, pedido_id, card_pai_id, item_seq, item_codigo, item_descricao, indice_unidade, total_unidades)
        values ('unidade', ${pid}, ${card}, 1, 'VT86', 'Guarda-roupa TESTE AGENTE', 1, 1);
      insert into public.plt_eventos (card_id, tipo, setor_destino_id, origem)
        values ((select max(id) from public.plt_cards where tipo = 'unidade'), 'card_criado', ${AGU}, 'api');`)
    await bd.exec(`select set_config('request.jwt.claim.sub', '${AUTH.joao}', false)`)
    await bd.exec(`select public.plt_fn_programar_entrega(${card}, '${AMANHA}', ${CAM}, 1, null)`)
    await bd.exec(`select set_config('request.jwt.claim.sub', '', false)`)
    const av = Number((await um(`
      insert into public.plt_avisos_entrega (dia_entrega, caminhao_id, rota, card_ids, pedido_ids, numeros, telefone_chave, cliente_nome,
                                             modo, situacao, conversa_id, enviado_em)
      values ('${AMANHA}', ${CAM}, 1, array[${card}]::bigint[], array[${pid}]::bigint[], array[${numero}], '849999${numero % 10000}',
              '${nome}', 'producao', 'enviado', ${numero % 1000}, now() - interval '1 hour') returning id`)).id)
    return { pid, card, numero, av }
  }
  const responder = (av, acao, msg, texto = null) =>
    bd.exec(`select public.plt_fn_aviso_entrega_responder(${av}, '${acao}', ${msg}, ${texto ? `'${texto}'` : 'null'})`)
  const A = await novo(900101, 'ANA TESTE AGENTE', 'Ponta Negra')
  const B = await novo(900102, 'BRUNO TESTE AGENTE', 'Tirol')
  const C = await novo(900103, 'CARLA TESTE AGENTE', 'Lagoa Nova')
  const D = await novo(900104, 'DAVI TESTE AGENTE', 'Capim Macio')
  await responder(C.av, 'texto', 86103, 'oi')
  await responder(C.av, 'texto', 86104, 'que horas chega?')
  await responder(B.av, 'logistica', 86102)
  await responder(D.av, 'nao_confirma', 86105)
  await responder(A.av, 'nao_confirma', 86101)
}
