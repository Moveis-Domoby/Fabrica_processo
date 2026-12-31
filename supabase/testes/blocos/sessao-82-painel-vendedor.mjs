/**
 * SESSAO-82 · O Painel do vendedor — a programação da rota anônima e a simulação.
 *
 * Prova, num banco de teste e numa transação desfeita no fim (nada fica):
 *   1. as três atualizações rodam duas vezes; as portas são de quem está logado
 *      (nunca anônimo), a dos pontos é só da máquina, as regras são privadas, a
 *      coluna do vendedor do Tiny e a tabela dos fechamentos não se leem direto;
 *   2. o cargo Vendedor tem exatamente o conjunto pedido; os três da logística
 *      ganham as três permissões novas;
 *   3. A PROVA DO ANONIMATO: dois vendedores (A e B), pedidos dos dois e um da
 *      fábrica na mesma saída, um previsto de B; todas as portas novas chamadas
 *      como A não deixam aparecer nome, número, valor, móvel, telefone, rua,
 *      número da casa, coordenada nem id de card ou pedido de B; o de A aparece
 *      inteiro, com o selo; o admin com "ver de qualquer vendedor" vê tudo; quem
 *      não tem a permissão recebe a recusa em português; quem não está ligado ao
 *      Tiny vê tudo anônimo;
 *   4. o calendário: as quatro partes (na rota, reservado, previsto, livre), o
 *      rótulo, o dia fechado com o motivo, a saída fechada tirando capacidade;
 *   5. a simulação: cabe / passa do limite, a posição entre dois bairros, a
 *      melhor saída, "melhores datas" só com vaga, nada gravado;
 *   6. a regra da carga bate com os volumes da entrega do dia;
 *   7. o sinal ao vivo: programar manda "o dia mudou" no tópico das vagas, só com o
 *      dia; quem ouve é quem tem o painel;
 *   8. o mapa: o vendedor não lê plt_geocache nem plt_caminhoes direto; a
 *      logística lê;
 *   9. a capacidade: só quem pode define; o fechamento e a reabertura ficam na
 *      trilha; o vendedor do Tiny: um por pessoa, recusa o repetido;
 *  10. o ensaio das portas (tempo de cada chamada, com a rota cheia).
 */
import { readFile } from 'node:fs/promises'
import path from 'node:path'

const MINHAS = [
  '20261214160000_plt_82_catalogo.sql',
  '20261214170000_plt_82_painel_vendedor.sql',
  '20261214180000_plt_82_cargos.sql',
]

export default async function blocoPainelVendedor({ bd, conferir, velocidade, titulo, MIGRATIONS }) {
  titulo('SESSAO-82 · as três atualizações reaplicam por cima (os blocos de cima reaplicaram as antigas — E-81)')
  for (const m of MINHAS) {
    await bd.exec(await readFile(path.join(MIGRATIONS, m), 'utf8'))
    await bd.exec(await readFile(path.join(MIGRATIONS, m), 'utf8'))
  }
  conferir(true, 'as três rodam duas vezes seguidas sem erro')
  // E-81: a ordem de produção — a 82d recria as portas do painel depois desta
  await bd.exec(await readFile(path.join(MIGRATIONS, '20261217200000_plt_82d_limite_pela_media.sql'), 'utf8'))

  const um = async (sql) => (await bd.query(sql)).rows[0]
  const linhas = async (sql) => (await bd.query(sql)).rows
  const como = (auth) => bd.exec(`select set_config('request.jwt.claim.sub', '${auth ?? ''}', false)`)
  const logado = async (auth, sql, papel = 'authenticated') => {
    await bd.exec('savepoint l82')
    try {
      await como(auth)
      if (papel) await bd.exec(`set local role ${papel}`)
      const r = await um(sql)
      await bd.exec('reset role')
      await bd.exec('release savepoint l82')
      return r
    } catch (e) {
      await bd.exec('rollback to savepoint l82')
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

  titulo('SESSAO-82 · quem executa o quê')
  const portas = await linhas(`
    select p.proname as nome,
           bool_or(has_function_privilege('authenticated', p.oid, 'execute')) as logado,
           bool_or(has_function_privilege('anon', p.oid, 'execute')) as anonimo,
           bool_or(has_function_privilege('service_role', p.oid, 'execute')) as maquina
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public'
       and p.proname in ('plt_fn_vendedor_painel', 'plt_fn_vendedor_dia', 'plt_fn_vendedor_simular', 'plt_fn_vendedor_moveis',
                         'plt_fn_capacidade_abertura', 'plt_fn_caminhao_capacidade_salvar', 'plt_fn_saida_fechar',
                         'plt_fn_saida_reabrir', 'plt_fn_vendedores_tiny', 'plt_fn_pessoa_vendedor_tiny',
                         'plt_fn_pessoa_vendedor_tiny_definir', 'plt_fn_vagas_pontos')
     group by p.proname`)
  const porNome = Object.fromEntries(portas.map((p) => [p.nome, p]))
  conferir(portas.length === 12 && portas.filter((p) => p.nome !== 'plt_fn_vagas_pontos').every((p) => p.logado && !p.anonimo),
           'as 11 portas da tela são de quem está logado, nunca anônimo', JSON.stringify(portas))
  conferir(porNome.plt_fn_vagas_pontos && !porNome.plt_fn_vagas_pontos.logado && !porNome.plt_fn_vagas_pontos.anonimo && porNome.plt_fn_vagas_pontos.maquina,
           'os pontos de uma saída: só a máquina (a função do servidor) — o navegador nunca recebe')
  const priv = await um(`
    select bool_or(has_function_privilege('authenticated', p.oid, 'execute')) as logado
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'plt_privado' and p.proname in ('fn_carga_unidade', 'fn_carga_produto', 'fn_carga_pedido', 'fn_vendedor_do_pedido',
       'fn_saidas_do_dia', 'fn_saida_fechada', 'fn_vagas_paradas', 'fn_vagas_encaixe', 'fn_vagas_quem', 'fn_vagas_saidas',
       'fn_vagas_sinal_dia', 'fn_vagas_sinal', 'fn_vagas_sinal_tudo')`)
  conferir(!priv.logado, 'as regras novas são privadas')
  const colunas = await um(`
    select has_column_privilege('authenticated', 'public.plt_usuarios', 'vendedor_tiny_id', 'select') as le,
           has_column_privilege('authenticated', 'public.plt_usuarios', 'vendedor_tiny_id', 'update') as grava,
           has_table_privilege('authenticated', 'public.plt_saidas_fechadas', 'select') as fechadas`)
  conferir(!colunas.le && !colunas.grava && !colunas.fechadas,
           'o vendedor do Tiny da pessoa e os fechamentos não se leem nem se gravam direto (só pelas portas)', JSON.stringify(colunas))

  titulo('SESSAO-82 · os cargos')
  const cargos = Object.fromEntries((await linhas(`select chave, permissoes from public.plt_cargos where tipo = 'cargo' and chave is not null`)).map((c) => [c.chave, c.permissoes]))
  const VENDEDOR = ['chat.conversar', 'chat.gravar', 'chat.grupo.criar', 'chat.ligar', 'chat.mencionar_todos', 'chat.mensagem.fixar',
    'comercial.painel_vendedor.pedir_vaga', 'comercial.painel_vendedor.ver', 'inicio.sugestoes.enviar']
  conferir(JSON.stringify([...cargos.vendedor].sort()) === JSON.stringify([...VENDEDOR].sort()),
           'o cargo Vendedor fica só com o painel, o chat que tinha e as sugestões', JSON.stringify(cargos.vendedor))
  const NOVAS = ['rotas.vagas.ver', 'rotas.vagas.responder', 'rotas.capacidade.definir']
  conferir(['adm_logistica', 'adm_pcp_logistica', 'operador_rotas'].every((k) => NOVAS.every((x) => cargos[k].includes(x))),
           'os três cargos que programam a rota ganham ver e responder os pedidos de vaga e a capacidade')
  const outros = Object.entries(cargos).filter(([k, v]) => !['adm_logistica', 'adm_pcp_logistica', 'operador_rotas', 'vendedor'].includes(k)
    && v.some((x) => [...NOVAS, 'comercial.painel_vendedor.ver', 'comercial.painel_vendedor.ver_todos', 'comercial.painel_vendedor.pedir_vaga'].includes(x)))
  conferir(outros.length === 0, 'nenhum outro cargo ganhou as permissões novas (o Admin completo as tem pelo "tudo")', outros.map((o) => o[0]).join())

  await bd.exec('begin')
  try {
    const A = '00000000-0000-0000-0000-0000000082a1'
    const B = '00000000-0000-0000-0000-0000000082b1'
    const ADM = '00000000-0000-0000-0000-0000000082a0'
    const LOG = '00000000-0000-0000-0000-0000000082a2'
    const SEM = '00000000-0000-0000-0000-0000000082a3'
    const NOV = '00000000-0000-0000-0000-0000000082a4'
    const cargo = async (chave) => Number((await um(`select id from public.plt_cargos where tipo = 'cargo' and chave = '${chave}'`)).id)
    const pessoa = async (auth, nome, chave, nivel) => {
      await bd.exec(`insert into public.plt_usuarios (nome, email, cpf, usuario, auth_user_id, cargo_id, nivel, senha_padrao)
                     values ('${nome}', '${nome.replace(/\W/g, '').toLowerCase()}@s82.teste', '82${String(Math.abs(auth.charCodeAt(35) * 97 + auth.charCodeAt(34))).padStart(9, '0')}',
                             '${nome.replace(/\W/g, '').toLowerCase()}', '${auth}', ${await cargo(chave)}, '${nivel}', false)`)
      // na bateria inteira, a ponte (só do teste) reconverte quem nasce pelas colunas antigas: o cargo de novo
      await bd.exec(`update public.plt_usuarios set cargo_id = ${await cargo(chave)}, nivel = '${nivel}', permissoes_extra = '{}', permissoes_tiradas = '{}' where auth_user_id = '${auth}'`)
      return (await um(`select id from public.plt_usuarios where auth_user_id = '${auth}'`)).id
    }
    const idA = await pessoa(A, 'Vendedora A 82', 'vendedor', 'administrativo')
    const idB = await pessoa(B, 'Vendedor B 82', 'vendedor', 'administrativo')
    await pessoa(ADM, 'Admin 82', 'admin', 'admin')
    await pessoa(LOG, 'Logistica 82', 'adm_logistica', 'administrativo')
    await pessoa(SEM, 'Operador 82', 'operador_producao', 'operador')
    await pessoa(NOV, 'Vendedor Novo 82', 'vendedor', 'administrativo')
    await bd.exec(`update public.plt_usuarios set vendedor_tiny_id = '8200001' where id = '${idA}';
                   update public.plt_usuarios set vendedor_tiny_id = '8200002' where id = '${idB}';`)

    // a fábrica de teste: um caminhão visível (limite 10, 2 saídas na semana e 1 no sábado) e um escondido
    await bd.exec(`
      update public.plt_setores set qualidade_envio_tipos = '{}', qualidade_recebimento_tipos = '{}' where codigo in ('aguardo', 'rotas', 'pcp');
      insert into public.produtos (tiny_id, codigo, descricao, classe, situacao, unidade, raw, tipo_estoque)
        values (9982001, 'S82A', 'Cômoda Aberta 82', 'F', 'A', 'un', '{"qtd_volumes": "2"}', 'movel'),
               (9982002, 'S82B', 'Sofá Secreto B 82', 'F', 'A', 'un', '{"qtd_volumes": "3"}', 'movel'),
               (9982003, 'S82F', 'Mesa Fábrica 82', 'F', 'A', 'un', '{"qtd_volumes": ""}', 'movel')
        on conflict (tiny_id) do nothing;
      insert into public.plt_caminhoes (nome, placa, carga_limite, saidas_semana, saidas_sabado, visivel_vendedores)
        values ('Baú Vagas 82', 'TST8282', 10, 2, 1, true), ('Fiorino Escondida 82', 'TST8283', 5, 1, null, false);`)
    const CAM = Number((await um(`select id from public.plt_caminhoes where placa = 'TST8282'`)).id)
    const ESC = Number((await um(`select id from public.plt_caminhoes where placa = 'TST8283'`)).id)
    const HOJE = (await um(`select ((now() at time zone 'America/Fortaleza')::date)::text as d`)).d
    // D = um dia útil (segunda a sexta) dentro das 3 semanas em que nenhum pedido dos blocos de cima
    // está previsto nem programado (a bateria inteira deixa pedidos vivos com data)
    const D = (await um(`select max(d)::date::text as d from generate_series('${HOJE}'::date + 8, '${HOJE}'::date + 20, interval '1 day') d
      where extract(isodow from d) between 1 and 5
        and not exists (select 1 from plt_privado.vw_pedidos_para_rota v where plt_privado.fn_data_entrega(v.pedido_id, v.data_prevista) = d::date)
        and not exists (select 1 from public.plt_programacoes pr where pr.data_entrega = d::date)`)).d
    const DOMINGO = (await um(`select min(d)::date::text as d from generate_series('${HOJE}'::date + 1, '${HOJE}'::date + 8, interval '1 day') d where extract(isodow from d) = 7`)).d
    const brasil = (iso) => iso.split('-').reverse().join('/')
    const j = (o) => `'${JSON.stringify(o).replace(/'/g, "''")}'::jsonb`
    const AGU = Number((await um(`select id from public.plt_setores where codigo = 'aguardo'`)).id)

    const pedido = (numero, vendedor, nomeVendedor, cliente, rua, casa, bairro, fone, valor, codigo, descricao, prevista) => ({
      id: String(8282000 + (numero % 1000)), numero: String(numero), data_pedido: brasil(HOJE), data_prevista: brasil(prevista),
      situacao: 'Preparando envio', total_produtos: valor, total_pedido: valor, valor_frete: '0.00',
      forma_pagamento: 'pix', meio_pagamento: '', forma_envio: 'X', parcelas: [], marcadores: [],
      obs: '', obs_interna: '', nome_vendedor: nomeVendedor, id_vendedor: vendedor, codigo_rastreamento: '', url_rastreamento: '',
      nome_transportador: 'Entrega própria',
      cliente: { codigo: '', nome: cliente, nome_fantasia: '', tipo_pessoa: 'F', cpf_cnpj: '', ie: '', rg: '',
                 endereco: rua, numero: casa, complemento: '', bairro, cep: '59000-820', cidade: 'Natal',
                 uf: 'RN', fone, email: '' },
      itens: [{ item: { id_produto: '', codigo, descricao, unidade: 'UN', quantidade: '1.00', valor_unitario: valor } }],
    })
    const novo = async (p, lat, lon) => {
      const pid = Number((await um(`select public.fn_upsert_pedido(p => ${j(p)}, p_tipo => 'inclusao_pedido', p_tiny_id => ${Number(p.id)}, p_origem => 'webhook')::int as id`)).id)
      await bd.exec('set constraints plt_pedidos_zz_itens immediate; set constraints plt_pedidos_zz_itens deferred')
      const card = Number((await um(`select id from public.plt_cards where pedido_id = ${pid} and tipo = 'pedido'`)).id)
      await bd.exec(`
        insert into public.plt_cards (tipo, pedido_id, card_pai_id, item_seq, item_codigo, item_descricao, indice_unidade, total_unidades)
          values ('unidade', ${pid}, ${card}, 1, '${p.itens[0].item.codigo}', '${p.itens[0].item.descricao}', 1, 1);
        insert into public.plt_eventos (card_id, tipo, setor_destino_id, origem)
          values ((select max(id) from public.plt_cards where tipo = 'unidade'), 'card_criado', ${AGU}, 'api');
        insert into public.plt_geocache (chave, endereco, latitude, longitude, resolvido, fonte, consultado_em)
          select md5(lower(plt_privado.fn_endereco_geocodificavel(ee.endereco, ee.numero, ee.bairro, ee.cidade, ee.uf, ee.cep))),
                 'teste 82', ${lat}, ${lon}, true, 'manual', now()
            from plt_privado.vw_endereco_entrega ee where ee.pedido_id = ${pid}
          on conflict (chave) do update set latitude = excluded.latitude, longitude = excluded.longitude;`)
      return { pid, card, numero: Number(p.numero) }
    }
    const PA = await novo(pedido(998201, '8200001', 'Vendedora A', 'Cliente Aberta Ana 82', 'Rua Aberta A', '101', 'Ponta Negra', '84911110001', '1234.56', 'S82A', 'Cômoda Aberta 82', D), -5.88, -35.17)
    const PB = await novo(pedido(998202, '8200002', 'Vendedor B', 'Cliente Secreto Bruno 82', 'Rua Segredo B', '777', 'Lagoa Nova', '84922220002', '7777.77', 'S82B', 'Sofá Secreto B 82', D), -5.81234, -35.21234)
    const PF = await novo(pedido(998203, '0', '', 'Cliente Fabrica Fausto 82', 'Rua Fabrica F', '303', 'Alecrim', '84933330003', '3333.33', 'S82F', 'Mesa Fábrica 82', D), -5.79, -35.23)
    const PB2 = await novo(pedido(998204, '8200002', 'Vendedor B', 'Cliente Previsto Paulo 82', 'Rua Prevista P', '404', 'Tirol', '84944440004', '4444.44', 'S82B', 'Sofá Secreto B 82', D), -5.80, -35.20)
    // um previsto da fábrica (sem vendedor): não pode sumir da conta nem abrir para ninguém
    await novo(pedido(998205, '', '', 'Cliente Previsto Fabrica 82', 'Rua Prevista F', '505', 'Quintas', '84955550005', '5555.55', 'S82F', 'Mesa Fábrica 82', D), -5.78, -35.22)

    // A logística programa os três na Saída 1 do caminhão visível (a porta de verdade)
    for (const p of [PA, PB, PF])
      await logado(LOG, `select public.plt_fn_programar_entrega(${p.card}, '${D}', ${CAM}, 1) as r`)
    const naRota = await um(`select count(*)::int as n from public.plt_programacoes where data_entrega = '${D}' and caminhao_id = ${CAM} and rota = 1`)
    conferir(naRota.n === 3, 'o cenário: A, B e um da fábrica na mesma saída; um previsto de B sem programação', JSON.stringify(naRota))

    titulo('SESSAO-82 · A PROVA DO ANONIMATO (todas as portas novas, como a vendedora A)')
    const comoA = {
      painel: (await logado(A, `select public.plt_fn_vendedor_painel() as r`)).r,
      dia: (await logado(A, `select public.plt_fn_vendedor_dia('${D}') as r`)).r,
      simularDia: (await logado(A, `select public.plt_fn_vendedor_simular(-5.82, -35.21, 2, '${D}') as r`)).r,
      simularMelhores: (await logado(A, `select public.plt_fn_vendedor_simular(-5.82, -35.21, 2) as r`)).r,
      moveis: (await logado(A, `select public.plt_fn_vendedor_moveis('82') as r`)).r,
    }
    const texto = JSON.stringify(comoA)
    const DE_B = ['Cliente Previsto Fabrica 82', '5555.55', 'Rua Prevista F', '998205', 'Cliente Secreto Bruno 82', 'Cliente Previsto Paulo 82', 'Cliente Fabrica Fausto 82', '998202', '998204', '998203',
      '7777.77', '4444.44', '3333.33', 'Rua Segredo B', 'Rua Prevista P', 'Rua Fabrica F', '"777"', '"404"', '"303"',
      '84922220002', '84944440004', '84933330003', '-5.81234', '-35.21234', '-5.8,', '-35.2,', '-5.79', '-35.23']
    const vazou = DE_B.filter((x) => texto.includes(x))
    // o móvel de B só pode aparecer na busca do catálogo (é o catálogo, não o pedido de B)
    const textoSemCatalogo = JSON.stringify({ ...comoA, moveis: null })
    if (textoSemCatalogo.includes('Sofá Secreto B 82') || textoSemCatalogo.includes('Mesa Fábrica 82')) vazou.push('móvel do pedido de outro')
    const ids = [PB.pid, PB.card, PF.pid, PF.card, PB2.pid, PB2.card].map(String)
    const chaves = [...texto.matchAll(/"(card_id|pedido_id|parada_id|cliente_id|telefone|fone|cpf)"\s*:/g)].map((m) => m[1])
    conferir(vazou.length === 0, 'nenhum nome, número, valor, móvel, telefone, rua, número da casa ou coordenada de B (nem da fábrica) aparece', vazou.join(' | '))
    conferir(chaves.length === 0, 'nenhum id de card ou de pedido (de ninguém) sai das portas do vendedor', chaves.join())
    const saida1 = comoA.dia.saidas.find((s) => s.caminhao_id === CAM && s.rota === 1)
    const deB = saida1.paradas.filter((p) => !p.seu)
    conferir(deB.length === 2 && deB.every((p) => JSON.stringify(Object.keys(p).sort()) === JSON.stringify(['bairro', 'cidade', 'estado', 'posicao', 'seu', 'tipo', 'volumes'])),
             'o pedido de outro (e o da fábrica) sai só com posição, bairro, cidade, volumes e estado', JSON.stringify(deB))
    // (os ids do banco de teste são pequenos e colidem com posição e volumes: a prova dos ids é pela chave, acima)
    void ids
    const meu = saida1.paradas.find((p) => p.seu)
    conferir(meu && meu.cliente === 'Cliente Aberta Ana 82' && meu.numero === 998201 && Number(meu.valor) === 1234.56
             && meu.endereco.includes('Rua Aberta A') && meu.moveis[0].descricao === 'Cômoda Aberta 82' && meu.volumes == 2,
             'o pedido da própria vendedora sai inteiro (cliente, número, móveis, valor, endereço), com o selo "seu cliente"', JSON.stringify(meu))
    conferir(comoA.dia.previstos.quantidade === 2 && comoA.dia.previstos.meus.length === 0
             && ['Tirol', 'Quintas'].every((b) => comoA.dia.previstos.bairros.some((x) => x.bairro === b)),
             'os previstos de B e da fábrica: só a quantidade, os volumes e os bairros', JSON.stringify(comoA.dia.previstos))
    conferir(comoA.dia.saidas.every((s) => s.caminhao_id !== ESC), 'o caminhão escondido dos vendedores não aparece')

    // B vê o dele e A anônima (o espelho)
    const diaB = (await logado(B, `select public.plt_fn_vendedor_dia('${D}') as r`)).r
    const textoB = JSON.stringify(diaB)
    conferir(textoB.includes('Cliente Secreto Bruno 82') && textoB.includes('Cliente Previsto Paulo 82') && !textoB.includes('Cliente Aberta Ana 82') && !textoB.includes('1234.56'),
             'o vendedor B vê os dele inteiros (o da rota e o previsto) e não vê os de A')

    titulo('SESSAO-82 · o admin, quem não pode e quem não está ligado')
    const adm = (await logado(ADM, `select public.plt_fn_vendedor_dia('${D}') as r`)).r
    const textoAdm = JSON.stringify(adm)
    conferir(adm.aberto && ['Cliente Secreto Bruno 82', 'Cliente Aberta Ana 82', 'Cliente Fabrica Fausto 82', 'Cliente Previsto Paulo 82'].every((x) => textoAdm.includes(x)),
             'o admin ("ver de qualquer vendedor"), sem escolher ninguém, vê tudo aberto')
    const admComoA = (await logado(ADM, `select public.plt_fn_vendedor_dia('${D}', '${idA}') as r`)).r
    conferir(!admComoA.aberto && !JSON.stringify(admComoA).includes('Cliente Secreto Bruno 82') && JSON.stringify(admComoA).includes('Cliente Aberta Ana 82'),
             'escolhendo a vendedora A no seletor, o admin vê como ela')
    const painelAdm = (await logado(ADM, `select public.plt_fn_vendedor_painel() as r`)).r
    conferir(painelAdm.ver_todos && painelAdm.vendedores.some((v) => v.nome === 'Vendedora A 82'), 'o seletor de vendedores vem para o admin')
    conferir(!comoA.painel.ver_todos && comoA.painel.vendedores.length === 0, 'e não vem para o vendedor')
    const recusa = await erroDe(SEM, `select public.plt_fn_vendedor_dia('${D}') as r`)
    conferir(recusa === 'Você não tem a permissão de ver o painel do vendedor.', 'quem não tem a permissão recebe a recusa em português', recusa)
    const outro = await erroDe(A, `select public.plt_fn_vendedor_dia('${D}', '${idB}') as r`)
    conferir(outro === 'Você não tem a permissão de ver o painel de outro vendedor.', 'o vendedor não abre o painel de outro', outro)
    const novato = (await logado(NOV, `select public.plt_fn_vendedor_dia('${D}') as r`)).r
    conferir(!novato.vendedor_ligado && !JSON.stringify(novato).includes('Cliente '), 'quem não está ligado a um vendedor do Tiny vê tudo anônimo (e a tela avisa)')

    titulo('SESSAO-82 · o calendário de vagas')
    const dD = comoA.painel.dias.find((d) => d.dia === D)
    // capacidade = 2 saídas × 10; na rota = A (2) + B (3) + fábrica (1) = 6; previsto = B2 (3) + fábrica (1) = 4
    conferir(dD && Number(dD.capacidade) === 20 && Number(dD.na_rota) === 6 && Number(dD.previsto) === 4 && Number(dD.reservado) === 0
             && Number(dD.livre) === 10 && dD.rotulo === 'folgado' && dD.previstos === 2,
             'o dia: capacidade 20 (2 saídas de 10), 6 na rota, 4 previstos (2 pedidos), 0 reservado, 10 livres — "Folgado"', JSON.stringify(dD))
    conferir(comoA.painel.unidade === 'volumes' && comoA.painel.algum_caminhao && comoA.painel.dias.every((d) => d.dia !== DOMINGO),
             'a unidade vem do banco ("volumes"); domingo não aparece (sem saída)')
    await logado(LOG, `select public.plt_fn_caminhao_capacidade_salvar(${CAM}, 8, 1, 1, true) as r`)
    const apertado = (await logado(A, `select public.plt_fn_vendedor_painel() as r`)).r.dias.find((d) => d.dia === D)
    conferir(apertado.rotulo === 'lotado' && Number(apertado.capacidade) === 8, 'com 1 saída de 8 e 10 volumes, o dia fica "Lotado"', JSON.stringify(apertado))
    await logado(LOG, `select public.plt_fn_caminhao_capacidade_salvar(${CAM}, 11, 1, 1, true) as r`)
    const ap2 = (await logado(A, `select public.plt_fn_vendedor_painel() as r`)).r.dias.find((d) => d.dia === D)
    conferir(ap2.rotulo === 'apertado', 'com 10 de 11 (80% ou mais), "Apertado"', JSON.stringify(ap2))
    await logado(LOG, `select public.plt_fn_caminhao_capacidade_salvar(${CAM}, 10, 2, 1, true) as r`)
    const fechou = (await logado(LOG, `select public.plt_fn_saida_fechar('${D}', null, null, 'Feriado municipal') as r`)).r
    const fechado = (await logado(A, `select public.plt_fn_vendedor_painel() as r`)).r.dias.find((d) => d.dia === D)
    conferir(fechado.fechado && fechado.rotulo === 'sem_saida' && fechado.motivo === 'Feriado municipal',
             'o dia fechado aparece como "Sem saída", com o motivo', JSON.stringify(fechado))
    await logado(LOG, `select public.plt_fn_saida_reabrir(${fechou}) as r`)
    await logado(LOG, `select public.plt_fn_saida_fechar('${D}', ${CAM}, 2, 'Caminhão na oficina à tarde') as r`)
    const umaSaida = (await logado(A, `select public.plt_fn_vendedor_painel() as r`)).r.dias.find((d) => d.dia === D)
    conferir(!umaSaida.fechado && Number(umaSaida.capacidade) === 10 && umaSaida.abertas === 1,
             'fechar só a Saída 2 tira a capacidade dela; o dia continua aberto', JSON.stringify(umaSaida))
    const trilha = await um(`select count(*)::int as n from public.plt_logs_atividade where acao in ('saida_fechada', 'saida_reaberta', 'caminhao_capacidade')`)
    conferir(trilha.n >= 6, 'capacidade, fechamento e reabertura ficam na trilha', JSON.stringify(trilha))
    const vendFecha = await erroDe(A, `select public.plt_fn_saida_fechar('${D}', null, null, 'tentativa') as r`)
    const vendCap = await erroDe(A, `select public.plt_fn_caminhao_capacidade_salvar(${CAM}, 99, 5, 5, true) as r`)
    conferir(/não tem a permissão de definir a capacidade/.test(vendFecha ?? '') && /não tem a permissão de definir a capacidade/.test(vendCap ?? ''),
             'o vendedor não muda nada de nenhum caminhão (nem fecha dia)')

    titulo('SESSAO-82 · a simulação')
    const sim = (await logado(A, `select public.plt_fn_vendedor_simular(-5.82, -35.21, 2, '${D}') as r`)).r
    const op = sim.opcoes.find((o) => o.caminhao_id === CAM && o.rota === 1)
    conferir(sim.opcoes.length === 1 && op && op.cabe && Number(op.ocupado) === 6 && Number(op.depois) === 8 && op.melhor === true,
             'no dia D: a Saída 1 (a 2 está fechada) — 6 + 2 = 8 de 10, cabe, em destaque', JSON.stringify(sim.opcoes))
    conferir(Array.isArray(op.entre) && op.entre.length === 2 && op.entre.every((b) => typeof b === 'string' && b.length > 0) && op.posicao >= 1,
             `a posição sugerida "entre ${op.entre?.[0]} e ${op.entre?.[1]}"`)
    const passa = (await logado(A, `select public.plt_fn_vendedor_simular(-5.82, -35.21, 7, '${D}') as r`)).r.opcoes[0]
    conferir(!passa.cabe && Number(passa.passa_em) === 3 && !passa.melhor, 'com 7 volumes: "passa do limite em 3 volumes"', JSON.stringify(passa))
    const melhores = (await logado(A, `select public.plt_fn_vendedor_simular(-5.82, -35.21, 7) as r`)).r.opcoes
    conferir(melhores.length > 0 && melhores.length <= 5 && melhores.every((o) => o.cabe) && !melhores.some((o) => o.dia === D && o.rota === 1),
             '"melhores datas": até 5 saídas, só as que têm vaga', JSON.stringify(melhores.map((o) => [o.dia, o.rota])))
    const nadaGravou = await um(`select (select count(*) from public.plt_programacoes where data_entrega = '${D}')::int as prog`)
    conferir(nadaGravou.prog === 3, 'a simulação não grava nada')
    const semPonto = await erroDe(A, `select public.plt_fn_vendedor_simular(null, null, 2, '${D}') as r`)
    conferir(semPonto === 'Marque o endereço do cliente no mapa para simular.', 'sem o ponto, pede para marcar no mapa', semPonto)

    titulo('SESSAO-82 · a regra da carga = os volumes da entrega do dia')
    const doDia = (await logado(LOG, `select public.plt_fn_entregas_do_dia('${D}', ${CAM}, 1) as r`)).r
    const pelaRegra = await linhas(`select p.numero, plt_privado.fn_carga_pedido(p.id) as c from public.pedidos p where p.numero in (998201, 998202, 998203)`)
    const bate = pelaRegra.every((x) => Number(doDia.entregas.find((e) => e.numero === x.numero)?.volumes) === Number(x.c))
    conferir(bate && pelaRegra.length === 3, 'a carga de cada pedido pela regra única = os volumes da entrega do dia (2, 3 e 1 — vazio conta 1)', JSON.stringify(pelaRegra))

    titulo('SESSAO-82 · o sinal ao vivo (sem dado)')
    await bd.exec(`delete from realtime.messages where topic = 'plt-aviso:vagas'; select set_config('plt.vagas_' || to_char('${D}'::date, 'YYYYMMDD'), '', true)`)
    await logado(LOG, `select public.plt_fn_desprogramar_entrega(${PF.card}) as r`)
    const sinais = await linhas(`select payload, event from realtime.messages where topic = 'plt-aviso:vagas'`)
    conferir(sinais.length >= 1 && sinais.every((s) => JSON.stringify(Object.keys(s.payload)) === '["dia"]' || Object.keys(s.payload).length === 0)
             && sinais.some((s) => s.payload.dia === D),
             'desprogramar manda "o dia mudou" no tópico das vagas, levando só o dia', JSON.stringify(sinais))
    const ouve = await um(`select (select plt_privado.fn_usuario_pode('${idA}', 'comercial.painel_vendedor.ver')) as a`)
    const ouveA = await logado(A, `select plt_privado.fn_aviso_pode_ouvir('plt-aviso:vagas') as v`, '')
    const ouveSem = await logado(SEM, `select plt_privado.fn_aviso_pode_ouvir('plt-aviso:vagas') as v`, '')
    const ouveRotas = await logado(A, `select plt_privado.fn_aviso_pode_ouvir('plt-aviso:rotas') as v`, '')
    conferir(ouve.a && ouveA.v && !ouveSem.v && !ouveRotas.v, 'quem tem o painel ouve o tópico das vagas; quem não tem, não; o vendedor não ouve mais o de Rotas')

    titulo('SESSAO-82 · o mapa sem vazamento')
    // o Supabase dá a leitura da tabela a quem está logado (o teste imita); quem decide é a regra
    await bd.exec('grant select on public.plt_geocache, public.plt_caminhoes, public.plt_programacoes to authenticated')
    const geoA = await logado(A, `select count(*)::int as n from public.plt_geocache`)
    const camA = await logado(A, `select count(*)::int as n from public.plt_caminhoes`)
    const progA = await logado(A, `select count(*)::int as n from public.plt_programacoes`)
    const geoLog = await logado(LOG, `select count(*)::int as n from public.plt_geocache`)
    const camLog = await logado(LOG, `select count(*)::int as n from public.plt_caminhoes`)
    conferir(geoA.n === 0 && camA.n === 0 && progA.n === 0, 'o vendedor não lê o mapa, os caminhões nem a programação direto (0 linhas)', JSON.stringify([geoA, camA, progA]))
    conferir(geoLog.n > 0 && camLog.n > 0, 'a logística continua lendo o mapa e os caminhões (a rota segue desenhando)')

    titulo('SESSAO-82 · o vendedor do Tiny na Equipe')
    const lista = (await logado(ADM, `select public.plt_fn_vendedores_tiny() as r`)).r
    conferir(lista.some((v) => v.codigo === '8200001' && v.pessoa === 'Vendedora A 82') && !lista.some((v) => v.codigo === '0'),
             'a lista dos vendedores dos pedidos (sem o 0 da fábrica), com quem está ligado', JSON.stringify(lista.filter((v) => v.codigo.startsWith('82'))))
    const repetido = await erroDe(ADM, `select public.plt_fn_pessoa_vendedor_tiny_definir((select id from public.plt_usuarios where auth_user_id = '${NOV}'), '8200001') as r`)
    conferir(/já está ligado a Vendedora A 82/.test(repetido ?? ''), 'o mesmo código não fica em duas pessoas', repetido)
    await logado(ADM, `select public.plt_fn_pessoa_vendedor_tiny_definir((select id from public.plt_usuarios where auth_user_id = '${NOV}'), '8200009') as r`)
    const leu = (await logado(ADM, `select public.plt_fn_pessoa_vendedor_tiny((select id from public.plt_usuarios where auth_user_id = '${NOV}')) as r`)).r
    const log = await um(`select contexto from public.plt_logs_atividade where acao = 'usuario_vendedor_tiny' order by id desc limit 1`)
    conferir(leu === '8200009' && log?.contexto?.depois === '8200009', 'ligar grava o código e fica na trilha')
    const vendLiga = await erroDe(A, `select public.plt_fn_pessoa_vendedor_tiny_definir('${idA}', '8200005') as r`)
    conferir(/não tem a permissão de editar o cadastro/.test(vendLiga ?? ''), 'o vendedor não liga a si mesmo', vendLiga)

    titulo('SESSAO-82 · o ensaio das portas (a rota cheia: 40 paradas na saída)')
    for (let i = 0; i < 37; i += 1) {
      await bd.exec(`insert into public.plt_paradas_avulsas (data_entrega, caminhao_id, rota, ordem, titulo, endereco, latitude, longitude, situacao, criada_por, chave_criacao)
                     values ('${D}', ${CAM}, 1, null, 'Parada ensaio ${i}', 'Rua ${i}', ${-5.8 - i / 1000}, ${-35.2 - i / 1000}, 'pendente', '${idA}', gen_random_uuid())`)
    }
    const medir = async (rotulo, auth, sql, teto) => {
      // SESSAO-102: pelo ajudante (mede de novo até 3 vezes antes de reprovar; o teto é o mesmo)
      await velocidade(`${rotulo} (teto < ${teto} ms)`, async () => {
        const t = []
        for (let i = 0; i < 5; i += 1) {
          const ini = velocidade.agora()
          await logado(auth, sql)
          t.push(velocidade.agora() - ini)
        }
        t.sort((a, b) => a - b)
        console.log(`    ${rotulo}: mediana ${t[2].toFixed(1)} ms (teto do ensaio local ${teto} ms)`)
        return t[2]
      }, (ms) => ms < teto, { texto: (ms) => `mediana ${ms.toFixed(1)} ms` })
    }
    await medir('o calendário (3 semanas)', A, `select public.plt_fn_vendedor_painel() as r`, 1500)
    await medir('o dia (a saída com 40 paradas)', A, `select public.plt_fn_vendedor_dia('${D}') as r`, 1500)
    await medir('a simulação do dia', A, `select public.plt_fn_vendedor_simular(-5.82, -35.21, 2, '${D}') as r`, 1500)
    await medir('as melhores datas', A, `select public.plt_fn_vendedor_simular(-5.82, -35.21, 1) as r`, 3000)
  } finally {
    await bd.exec('rollback')
  }
}
