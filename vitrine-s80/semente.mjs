// gera o SQL da semente da vitrine 80 (a rota de amanhã, com datas relativas ao dia)
// Tudo de mentira: nomes "(vitrine)", telefones inventados. Nada sai do computador.
export function semente(AUTH) {
  const hoje = new Date(Date.now() - 3 * 3600_000)
  const dia = (n) => {
    const d = new Date(hoje)
    d.setUTCDate(d.getUTCDate() + n)
    return d.toISOString().slice(0, 10)
  }
  const br = (iso) => iso.split('-').reverse().join('/')
  const pedido = (numero, cliente, fone, bairro) => ({
    id: String(8000000 + numero), numero: String(numero), data_pedido: br(dia(-20)), data_prevista: br(dia(1)),
    situacao: 'Preparando envio', total_produtos: '900.00', total_pedido: '900.00', valor_frete: '0.00',
    forma_pagamento: 'pix', meio_pagamento: '', forma_envio: 'X', parcelas: [], marcadores: [], obs: '', obs_interna: '',
    nome_vendedor: 'Vendedora', codigo_rastreamento: '', url_rastreamento: '', nome_transportador: 'Entrega própria',
    cliente: { codigo: '', nome: cliente, nome_fantasia: '', tipo_pessoa: 'F', cpf_cnpj: '', ie: '', rg: '', endereco: 'Rua das Dunas',
               numero: '80', complemento: '', bairro, cep: '59090-800', cidade: 'Natal', uf: 'RN', fone, email: '' },
    itens: [{ item: { id_produto: '', codigo: 'VT80', descricao: 'Guarda-roupa Casal 6 portas', unidade: 'UN', quantidade: '1.00', valor_unitario: '900.00' } }],
  })
  const j = (o) => `'${JSON.stringify(o).replace(/'/g, "''")}'::jsonb`
  // [número, cliente, celular, bairro, caminhão, rota, ordem]
  const P = [
    [98201, 'Ana Paula Souza (vitrine)', '84999990001', 'Ponta Negra', 'VIT0001', 1, 1],
    [98202, 'Bruno Lima (vitrine)', '(84) 3222-0000', 'Capim Macio', 'VIT0001', 1, 2],
    [98203, 'Carla Dias (vitrine)', '84999990003', 'Lagoa Nova', 'VIT0001', 1, 3],
    [98204, 'Davi Nunes (vitrine)', '84999990004', 'Tirol', 'VIT0001', 1, 4],
    [98205, 'Eva Rocha (vitrine)', '84999990005', 'Pium', 'VIT0001', 1, 5],
    [98206, 'Fábio Melo (vitrine)', '84999990006', 'Emaús', 'VIT0001', 2, 1],
    [98207, 'Gisele Prado (vitrine)', '84999990007', 'Nova Parnamirim', 'VIT0001', 2, 2],
  ]
  let sql = `
    insert into public.produtos (tiny_id, codigo, descricao, classe, situacao, unidade) values (8080001, 'VT80', 'Guarda-roupa Casal 6 portas', 'F', 'A', 'un') on conflict (tiny_id) do nothing;
    insert into public.plt_caminhoes (nome, placa) values ('Baú 1', 'VIT0001');
    update public.plt_setores set qualidade_envio_tipos = '{}', qualidade_recebimento_tipos = '{}';
    insert into public.plt_interleads_config (id, segredo_webhook, webhook_id, ligado_em) values (1, 'segredo-da-vitrine', 1, now())
      on conflict (id) do nothing;
  `
  for (const [n, c, f, b] of P) {
    sql += `select public.fn_upsert_pedido(p => ${j(pedido(n, c, f, b))}, p_tipo => 'inclusao_pedido', p_tiny_id => ${8000000 + n}, p_origem => 'webhook');\n`
    sql += `
      insert into public.plt_cards (tipo, pedido_id, card_pai_id, item_seq, item_codigo, item_descricao, indice_unidade, total_unidades)
        select 'unidade', p.id, c.id, 1, 'VT80', 'Guarda-roupa Casal 6 portas', 1, 1
          from public.pedidos p join public.plt_cards c on c.pedido_id = p.id and c.tipo = 'pedido' where p.numero = ${n};
      insert into public.plt_eventos (card_id, tipo, setor_destino_id, origem, ocorrido_em)
        select max(u.id), 'card_criado', (select id from public.plt_setores where codigo = 'aguardo'), 'api', now() - interval '2 days'
          from public.plt_cards u join public.pedidos p on p.id = u.pedido_id where p.numero = ${n} and u.tipo = 'unidade';
    `
  }
  const card = (n) => `(select c.id from public.plt_cards c join public.pedidos p on p.id = c.pedido_id where p.numero = ${n} and c.tipo = 'pedido')`
  const como = (a) => `select set_config('request.jwt.claim.sub', '${a}', false);`
  sql += como(AUTH.adm)
  for (const [n, , , , placa, rota, ordem] of P) {
    sql += `select public.plt_fn_programar_entrega(${card(n)}, '${dia(1)}', (select id from public.plt_caminhoes where placa = '${placa}'), ${rota}, null);
      update public.plt_programacoes set ordem = ${ordem} where card_id = ${card(n)};\n`
  }
  // Carla: a logística já falou com ela ("Não avisar")
  sql += `select public.plt_fn_programacao_nao_avisar(${card(98203)}, true);\n`
  // a configuração: PRODUÇÃO, com o modelo da Meta (o que o dono vai criar) e os textos padrão
  const modelo = {
    nome: 'entrega_amanha_janela', idioma: 'pt_BR', categoria: 'UTILITY',
    texto: 'Olá, {{1}}! 👋\nSua entrega Domoby já está programada 🚚\n\n📦 Pedido {{2}}\n📅 Amanhã, {{3}}\n⏰ Entre {{4}} e {{5}}\n\nToque em uma das opções abaixo para responder 👇',
    variaveis: { 1: { fonte: 'primeiro_nome' }, 2: { fonte: 'entrega_numero' }, 3: { fonte: 'entrega_data' }, 4: { fonte: 'janela_inicio' }, 5: { fonte: 'janela_fim' } },
    botoes: [{ titulo: 'Confirmo', acao: 'confirma' }, { titulo: 'Preciso remarcar', acao: 'nao_confirma' }, { titulo: 'Outro assunto', acao: 'outro_assunto' }],
  }
  sql += `select public.plt_fn_aviso_entrega_salvar(${j({ situacao: 'producao', horario: '18:15', modelo, mensagens: {}, conversa: { etiquetas_envio: ['agente-off'] }, contatos_teste: [{ telefone: '84988887777', nome: 'Wellington' }] })});\n`
  sql += como('')
  // a rodada das 18h15 (aqui, na mão, como a máquina) e o que cada cliente respondeu
  sql += `select public.plt_fn_aviso_entrega_preparar(true, false);\n`
  const aviso = (n) => `(select id from public.plt_avisos_entrega where ${n} = any (numeros) and modo = 'producao')`
  let conv = 700
  for (const n of [98201, 98204, 98205, 98206, 98207]) {
    conv += 1
    sql += `select public.plt_fn_aviso_entrega_anotar(${aviso(n)}, 'enviando', '{}');
      select public.plt_fn_aviso_entrega_anotar(${aviso(n)}, 'enviado', ${j({ contato_id: conv, conversa_id: conv, mensagem_id: conv * 10, botoes: modelo.botoes, agente_off_ja_estava: false, agente_off_posta: true })});\n`
  }
  sql += `select public.plt_fn_aviso_entrega_responder(${aviso(98201)}, 'confirma', 50001, 'Confirmo');
    select public.plt_fn_aviso_entrega_responder(${aviso(98204)}, 'nao_confirma', 50002, 'Preciso remarcar');
    select public.plt_fn_aviso_entrega_responder(${aviso(98205)}, 'outro_assunto', 50003, 'Outro assunto');
    select public.plt_fn_aviso_entrega_responder(${aviso(98205)}, 'logistica', 50004, 'Falar com logística');
    select public.plt_fn_aviso_entrega_responder(${aviso(98206)}, 'texto', 50005, 'vai chegar cedo?');
    select public.plt_fn_aviso_entrega_responder(${aviso(98206)}, 'texto', 50006, 'oi');\n`
  // a Rota 2 saiu mais tarde depois do envio: a tela avisa que os clientes têm a janela antiga
  sql += como(AUTH.log)
  sql += `select public.plt_fn_rota_sai_as('${dia(1)}', (select id from public.plt_caminhoes where placa = 'VIT0001'), 2, '15:30');\n`
  sql += como('')
  return sql
}
