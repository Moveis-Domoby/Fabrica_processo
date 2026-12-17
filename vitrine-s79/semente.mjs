// gera o SQL da semente da vitrine 79 (datas relativas ao dia)
export function semente(AUTH) {
  const hoje = new Date(Date.now() - 3 * 3600_000)
  const dia = (n) => { const d = new Date(hoje); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10) }
  const br = (iso) => iso.split('-').reverse().join('/')
  const pedido = (numero, transportador, cliente, bairro, cidade, prevista) => ({
    id: String(7900000 + numero), numero: String(numero), data_pedido: br(dia(-20)), data_prevista: br(prevista),
    situacao: 'Preparando envio', total_produtos: '900.00', total_pedido: '900.00', valor_frete: '0.00',
    forma_pagamento: 'pix', meio_pagamento: '', forma_envio: 'X', parcelas: [], marcadores: [], obs: '', obs_interna: '',
    nome_vendedor: 'Vendedora', codigo_rastreamento: '', url_rastreamento: '', nome_transportador: transportador,
    cliente: { codigo: '', nome: cliente, nome_fantasia: '', tipo_pessoa: 'F', cpf_cnpj: '', ie: '', rg: '', endereco: 'Rua das Flores',
               numero: '120', complemento: '', bairro, cep: '59150-000', cidade, uf: 'RN', fone: '84999990000', email: '' },
    itens: [{ item: { id_produto: '', codigo: 'VT79', descricao: 'Guarda-roupa Casal 6 portas', unidade: 'UN', quantidade: '1.00', valor_unitario: '900.00' } }],
  })
  const j = (o) => `'${JSON.stringify(o).replace(/'/g, "''")}'::jsonb`
  const P = [
    [97978, 'Shaolin Transportes', 'Maria das Graças (vitrine)', 'Centro', 'Monte Alegre', dia(-13), 'pronto', -14],
    [97982, 'Entrega própria', 'João Batista (vitrine)', 'Pium', 'Parnamirim', dia(-10), 'pronto', -10],
    [98038, 'Entrega própria', 'Ana Paula (vitrine)', 'Emaús', 'Parnamirim', dia(-8), 'pronto', -9],
    [98096, 'Retirada', 'Cliente que retira (vitrine)', 'Lagoa Nova', 'Natal', dia(-3), 'pronto', -3],
    [98110, 'Entrega própria - PA', 'Carlos Eduardo (vitrine)', 'Capim Macio', 'Natal', dia(5), 'producao', 0],
    [98120, 'Retirada - SHAOLIM TRANSPORTES', 'Fernanda Lima (vitrine)', 'Centro', 'Macaíba', dia(1), 'pronto', -1],
    [98130, 'Entrega própria', 'Pedro Henrique (vitrine)', 'Ponta Negra', 'Natal', dia(0), 'pronto', -2],
  ]
  let sql = `
    insert into public.produtos (tiny_id, codigo, descricao, classe, situacao, unidade) values (7979001, 'VT79', 'Guarda-roupa Casal 6 portas', 'F', 'A', 'un') on conflict (tiny_id) do nothing;
    insert into public.plt_caminhoes (nome, placa) values ('Baú 1', 'VIT0001');
    insert into public.plt_motivos (tipo, texto, ordem) values ('nao_entregue', 'Cliente cancelou o pedido', 95);
    update public.plt_setores set qualidade_envio_tipos = '{}', qualidade_recebimento_tipos = '{}';
  `
  for (const [n, t, c, b, ci, prev, estado, diasPronto] of P) {
    sql += `select public.fn_upsert_pedido(p => ${j(pedido(n, t, c, b, ci, prev))}, p_tipo => 'inclusao_pedido', p_tiny_id => ${7900000 + n}, p_origem => 'webhook');\n`
    const setor = estado === 'pronto' ? `(select id from public.plt_setores where codigo = 'aguardo')` : `(select id from public.plt_setores where codigo = 'limpeza_embalagem')`
    const etapa = estado === 'pronto' ? 'null' : `(select id from public.plt_etapas where nome = 'A LIMPAR')`
    sql += `
      insert into public.plt_cards (tipo, pedido_id, card_pai_id, item_seq, item_codigo, item_descricao, indice_unidade, total_unidades)
        select 'unidade', p.id, c.id, 1, 'VT79', 'Guarda-roupa Casal 6 portas', 1, 1
          from public.pedidos p join public.plt_cards c on c.pedido_id = p.id and c.tipo = 'pedido' where p.numero = ${n};
      insert into public.plt_eventos (card_id, tipo, setor_destino_id, etapa_destino_id, origem, ocorrido_em)
        select max(u.id), 'card_criado', ${setor}, ${etapa}, 'api', now() + interval '${diasPronto} days'
          from public.plt_cards u join public.pedidos p on p.id = u.pedido_id where p.numero = ${n} and u.tipo = 'unidade';
    `
  }
  const card = (n) => `(select c.id from public.plt_cards c join public.pedidos p on p.id = c.pedido_id where p.numero = ${n} and c.tipo = 'pedido')`
  const como = (a) => `select set_config('request.jwt.claim.sub', '${a}', false);`
  // a rota de hoje: 97982, 98038 e 98130 no Baú 1; o entregador na equipe
  sql += como(AUTH.adm)
  for (const n of [97982, 98038, 98130]) sql += `select public.plt_fn_programar_entrega(${card(n)}, '${dia(-1)}', (select id from public.plt_caminhoes where placa = 'VIT0001'), 1, null);\n`
  sql += `update public.plt_programacoes set data_entrega = '${dia(0)}' where card_id = ${card(98130)};
    insert into public.plt_programacao_equipes (data_entrega, caminhao_id, rota, usuario_id)
      select d, (select id from public.plt_caminhoes where placa = 'VIT0001'), 1, (select id from public.plt_usuarios where usuario = 'vit.ent')
        from unnest(array['${dia(-1)}'::date, '${dia(0)}'::date]) d on conflict do nothing;\n`
  // ontem: 97982 "Cliente estava ausente"; 98038 "Entrega reagendada" com a data combinada (pelo entregador)
  sql += como(AUTH.ent)
  sql += `select public.plt_fn_entrega_nao_realizada(${card(97982)}, (select id from public.plt_motivos where tipo = 'nao_entregue' and texto = 'Cliente estava ausente'), null);
    select public.plt_fn_entrega_nao_realizada(${card(98038)}, (select id from public.plt_motivos where tipo = 'nao_entregue' and texto = 'Entrega reagendada'),
      'Ficou para amanhã, pela manhã', '${dia(1)}');\n`
  sql += como('')
  // a etapa ENTREGUE da Limpeza com uma peça dentro (como a mesa do caso)
  sql += `
    insert into public.plt_cards (tipo, pedido_id, card_pai_id, item_seq, item_codigo, item_descricao, indice_unidade, total_unidades)
      select 'unidade', p.id, c.id, 2, 'VT79', 'Mesa de jantar (vitrine)', 1, 1
        from public.pedidos p join public.plt_cards c on c.pedido_id = p.id and c.tipo = 'pedido' where p.numero = 98096;
    insert into public.plt_eventos (card_id, tipo, setor_destino_id, etapa_destino_id, origem)
      select max(u.id), 'card_criado', (select id from public.plt_setores where codigo = 'limpeza_embalagem'),
             (select id from public.plt_etapas where nome = 'ENTREGUE'), 'api'
        from public.plt_cards u where u.item_descricao = 'Mesa de jantar (vitrine)';
  `
  return sql
}
