/**
 * SESSAO-82b · O pedido de vaga e a reserva com prazo (o lado do vendedor e o da logística).
 *
 * Prova, num banco de teste e numa transação desfeita no fim (nada fica):
 *   1. as três atualizações rodam duas vezes; as portas são de quem está logado
 *      (nunca anônimo); as regras são privadas; as tabelas não se leem direto;
 *      a história só cresce; a projeção só muda pelos fatos;
 *   2. o pedido de vaga: nasce aguardando e NÃO muda a ocupação; a saída mostra
 *      "N aguardando" sem dizer de quem; o toque repetido não dobra; a logística
 *      recebe o aviso;
 *   3. aprovado vira reserva e conta para todos (o calendário, o dia, a
 *      simulação); o vendedor recebe o aviso; vence sozinho na leitura depois da
 *      validade (sem relógio);
 *   4. ligar ao pedido do Tiny: o pedido sai dos previstos e conta na saída
 *      reservada; programado na saída → "cumprida"; em outra → "remarcada", com
 *      aviso; desprogramar não reabre;
 *   5. recusa com motivo e 2 sugestões; "Aceitar esta data" vira reserva na hora
 *      (ou pedido novo aguardando, se não cabe mais); "Outro" pede o texto;
 *   6. desfazer avisa o vendedor;
 *   7. DOIS APROVADOS NA MESMA SAÍDA: o segundo não passa do limite sem a
 *      confirmação (e a aprovação passa pela trava da saída);
 *   8. A PROVA DO ANONIMATO ESTENDIDA: a reserva e o pedido de vaga de B nunca
 *      aparecem abertos para A, em nenhuma porta nova;
 *   9. O ESPIÃO: o pedido de vaga feito dentro de um teste não aparece no real;
 *  10. os avisos novos no catálogo e os públicos; a validade em Configurações;
 *  11. o ensaio das portas novas.
 */
import { readFile } from 'node:fs/promises'
import path from 'node:path'

const MINHAS = [
  '20261214190000_plt_82b_catalogo.sql',
  '20261214195000_plt_82b_motivo_tipo.sql',
  '20261214200000_plt_82b_pedidos_de_vaga.sql',
  '20261214210000_plt_82b_motivos_recusa.sql',
]

export default async function blocoPedidosDeVaga({ bd, conferir, velocidade, titulo, MIGRATIONS }) {
  titulo('SESSAO-82b · as quatro atualizações reaplicam por cima (os blocos de cima reaplicaram as antigas — E-81)')
  for (const m of MINHAS) {
    await bd.exec(await readFile(path.join(MIGRATIONS, m), 'utf8'))
    await bd.exec(await readFile(path.join(MIGRATIONS, m), 'utf8'))
  }
  conferir(true, 'as quatro rodam duas vezes seguidas sem erro')
  // E-81: a ordem de produção — a 82d recria as portas do painel e dos pedidos de vaga depois desta
  await bd.exec(await readFile(path.join(MIGRATIONS, '20261217200000_plt_82d_limite_pela_media.sql'), 'utf8'))

  const um = async (sql) => (await bd.query(sql)).rows[0]
  const linhas = async (sql) => (await bd.query(sql)).rows
  const como = (auth) => bd.exec(`select set_config('request.jwt.claim.sub', '${auth ?? ''}', false)`)
  const logado = async (auth, sql, papel = 'authenticated') => {
    await bd.exec('savepoint l82b')
    try {
      await como(auth)
      if (papel) await bd.exec(`set local role ${papel}`)
      const r = await um(sql)
      await bd.exec('reset role')
      await bd.exec('release savepoint l82b')
      return r
    } catch (e) {
      await bd.exec('rollback to savepoint l82b')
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

  titulo('SESSAO-82b · quem executa o quê')
  const NOMES = ['plt_fn_vaga_pedir', 'plt_fn_vaga_cancelar', 'plt_fn_vagas_minhas', 'plt_fn_vaga_pedidos_para_ligar', 'plt_fn_vaga_ligar',
    'plt_fn_vaga_aceitar_sugestao', 'plt_fn_vagas_contador', 'plt_fn_vagas_lista', 'plt_fn_vaga_detalhe', 'plt_fn_vaga_aprovar',
    'plt_fn_vaga_recusar', 'plt_fn_vaga_desfazer', 'plt_fn_vagas_reservas', 'plt_fn_vagas_validade_salvar']
  const portas = await linhas(`
    select p.proname as nome, bool_or(has_function_privilege('authenticated', p.oid, 'execute')) as logado,
           bool_or(has_function_privilege('anon', p.oid, 'execute')) as anonimo
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and p.proname = any (array[${NOMES.map((n) => `'${n}'`).join(', ')}])
     group by p.proname`)
  conferir(portas.length === NOMES.length && portas.every((p) => p.logado && !p.anonimo),
           `as ${NOMES.length} portas novas são de quem está logado, nunca anônimo`, JSON.stringify(portas.filter((p) => !p.logado || p.anonimo)))
  const priv = await um(`
    select bool_or(has_function_privilege('authenticated', p.oid, 'execute')) as logado
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'plt_privado' and p.proname in ('fn_vaga_ativa', 'fn_vaga_estado', 'fn_vagas_reservas', 'fn_vagas_ocupacao',
       'fn_vagas_travar_saida', 'fn_vaga_json', 'fn_vaga_moveis', 'fn_vaga_motivo', 'fn_vaga_projetar', 'fn_vaga_fechar_ao_programar',
       'fn_vaga_avisar_vendedor', 'fn_vaga_saida_limite', 'fn_vaga_validade_horas', 'fn_vagas_sinal_data_pedido')`)
  conferir(!priv.logado, 'as regras novas são privadas')
  const tabelas = await um(`
    select has_table_privilege('authenticated', 'public.plt_vagas', 'select') as le,
           has_table_privilege('authenticated', 'public.plt_vagas_fatos', 'select') as fatos,
           has_table_privilege('authenticated', 'public.plt_vagas', 'insert') as grava`)
  conferir(!tabelas.le && !tabelas.fatos && !tabelas.grava, 'os pedidos de vaga e a história não se leem nem se gravam direto (só pelas portas)', JSON.stringify(tabelas))
  const catalogo = await linhas(`select codigo, reservada from plt_privado.fn_catalogo()
                                  where codigo in ('rotas.vagas.ver', 'rotas.vagas.responder', 'comercial.painel_vendedor.pedir_vaga')`)
  conferir(catalogo.length === 3 && catalogo.every((c) => !c.reservada), 'as três permissões dos pedidos de vaga deixaram de ser reservadas (ganharam as portas)')
  const marcadas = await linhas(`select tabela from plt_privado.fn_espiao_tabelas() where tabela in ('plt_vagas', 'plt_vagas_fatos')`)
  conferir(marcadas.length === 2, 'as duas tabelas novas estão na lista do modo espião (a marca, o guarda, a limpeza)')
  const motivos = await linhas(`select texto from public.plt_motivos where tipo = 'vaga_recusa' and ativo order by ordem`)
  conferir(JSON.stringify(motivos.map((m) => m.texto)) === JSON.stringify(['Saída lotada', 'Fora da região da rota', 'O móvel não fica pronto até a data', 'Dia sem saída']),
           'os motivos iniciais de recusa (o "Outro", com texto, a tela sempre mostra)', JSON.stringify(motivos))
  const avisos = await linhas(`select tipo, publico from plt_privado.fn_avisos_catalogo() where tipo in ('vaga_pedido', 'vaga_resposta') order by tipo`)
  conferir(avisos.length === 2 && avisos[0].publico === 'vagas_logistica' && avisos[1].publico === 'vagas_vendedor',
           'os dois avisos novos no catálogo (Configurações › Avisos), cada um com o seu público', JSON.stringify(avisos))

  await bd.exec('begin')
  try {
    const A = '00000000-0000-0000-0000-00000082b0a1'
    const B = '00000000-0000-0000-0000-00000082b0b1'
    const ADM = '00000000-0000-0000-0000-00000082b0a0'
    const LOG = '00000000-0000-0000-0000-00000082b0a2'
    const SEM = '00000000-0000-0000-0000-00000082b0a3'
    const cargo = async (chave) => Number((await um(`select id from public.plt_cargos where tipo = 'cargo' and chave = '${chave}'`)).id)
    const pessoa = async (auth, nome, chave, nivel, n) => {
      await bd.exec(`insert into public.plt_usuarios (nome, email, cpf, usuario, auth_user_id, cargo_id, nivel, senha_padrao)
                     values ('${nome}', '${nome.replace(/\W/g, '').toLowerCase()}@s82b.teste', '8299000000${n}',
                             '${nome.replace(/\W/g, '').toLowerCase()}', '${auth}', ${await cargo(chave)}, '${nivel}', false)`)
      await bd.exec(`update public.plt_usuarios set cargo_id = ${await cargo(chave)}, nivel = '${nivel}', permissoes_extra = '{}', permissoes_tiradas = '{}' where auth_user_id = '${auth}'`)
      return (await um(`select id from public.plt_usuarios where auth_user_id = '${auth}'`)).id
    }
    const idA = await pessoa(A, 'Vendedora A 82b', 'vendedor', 'administrativo', 1)
    const idB = await pessoa(B, 'Vendedor B 82b', 'vendedor', 'administrativo', 2)
    await pessoa(ADM, 'Admin 82b', 'admin', 'admin', 3)
    const idLog = await pessoa(LOG, 'Logistica 82b', 'adm_logistica', 'administrativo', 4)
    await pessoa(SEM, 'Operador 82b', 'operador_producao', 'operador', 5)
    await bd.exec(`update public.plt_usuarios set vendedor_tiny_id = '8210001' where id = '${idA}';
                   update public.plt_usuarios set vendedor_tiny_id = '8210002' where id = '${idB}';`)

    await bd.exec(`
      update public.plt_setores set qualidade_envio_tipos = '{}', qualidade_recebimento_tipos = '{}' where codigo in ('aguardo', 'rotas', 'pcp');
      insert into public.produtos (tiny_id, codigo, descricao, classe, situacao, unidade, raw, tipo_estoque)
        values (9982101, 'S82bA', 'Cômoda Aberta 82b', 'F', 'A', 'un', '{"qtd_volumes": "2"}', 'movel'),
               (9982102, 'S82bB', 'Sofá Secreto B 82b', 'F', 'A', 'un', '{"qtd_volumes": "3"}', 'movel')
        on conflict (tiny_id) do nothing;
      insert into public.plt_caminhoes (nome, placa, carga_limite, saidas_semana, saidas_sabado, visivel_vendedores)
        values ('Baú Reservas 82b', 'TST82B1', 10, 2, 1, true);`)
    const CAM = Number((await um(`select id from public.plt_caminhoes where placa = 'TST82B1'`)).id)
    const HOJE = (await um(`select ((now() at time zone 'America/Fortaleza')::date)::text as d`)).d
    // dois dias úteis sem nenhum pedido dos blocos de cima (a bateria inteira deixa pedidos vivos com data)
    const livres = (await linhas(`select d::date::text as d from generate_series('${HOJE}'::date + 3, '${HOJE}'::date + 20, interval '1 day') d
      where extract(isodow from d) between 1 and 5
        and not exists (select 1 from plt_privado.vw_pedidos_para_rota v where plt_privado.fn_data_entrega(v.pedido_id, v.data_prevista) = d::date)
        and not exists (select 1 from public.plt_programacoes pr where pr.data_entrega = d::date)
      order by d`)).map((x) => x.d)
    const D = livres[0]
    const D2 = livres[1]
    const brasil = (iso) => iso.split('-').reverse().join('/')
    const j = (o) => `'${JSON.stringify(o).replace(/'/g, "''")}'::jsonb`
    const AGU = Number((await um(`select id from public.plt_setores where codigo = 'aguardo'`)).id)
    const pedido = (numero, vendedor, cliente, rua, bairro, valor, codigo, descricao, prevista) => ({
      id: String(8292000 + (numero % 1000)), numero: String(numero), data_pedido: brasil(HOJE), data_prevista: brasil(prevista),
      situacao: 'Preparando envio', total_produtos: valor, total_pedido: valor, valor_frete: '0.00',
      forma_pagamento: 'pix', meio_pagamento: '', forma_envio: 'X', parcelas: [], marcadores: [],
      obs: '', obs_interna: '', nome_vendedor: 'V', id_vendedor: vendedor, codigo_rastreamento: '', url_rastreamento: '',
      nome_transportador: 'Entrega própria',
      cliente: { codigo: '', nome: cliente, nome_fantasia: '', tipo_pessoa: 'F', cpf_cnpj: '', ie: '', rg: '',
                 endereco: rua, numero: '12', complemento: '', bairro, cep: '59000-821', cidade: 'Natal', uf: 'RN', fone: '84900000000', email: '' },
      itens: [{ item: { id_produto: '', codigo, descricao, unidade: 'UN', quantidade: '1.00', valor_unitario: valor } }],
    })
    const novo = async (p) => {
      const pid = Number((await um(`select public.fn_upsert_pedido(p => ${j(p)}, p_tipo => 'inclusao_pedido', p_tiny_id => ${Number(p.id)}, p_origem => 'webhook')::int as id`)).id)
      await bd.exec('set constraints plt_pedidos_zz_itens immediate; set constraints plt_pedidos_zz_itens deferred')
      const card = Number((await um(`select id from public.plt_cards where pedido_id = ${pid} and tipo = 'pedido'`)).id)
      await bd.exec(`
        insert into public.plt_cards (tipo, pedido_id, card_pai_id, item_seq, item_codigo, item_descricao, indice_unidade, total_unidades)
          values ('unidade', ${pid}, ${card}, 1, '${p.itens[0].item.codigo}', '${p.itens[0].item.descricao}', 1, 1);
        insert into public.plt_eventos (card_id, tipo, setor_destino_id, origem)
          values ((select max(id) from public.plt_cards where tipo = 'unidade'), 'card_criado', ${AGU}, 'api');`)
      return { pid, card, numero: Number(p.numero) }
    }
    // A: um pedido previsto para D2 (vai ser ligado à reserva de D); B: um programado em D (3 volumes) e um previsto em D
    const PA = await novo(pedido(998301, '8210001', 'Cliente Ana 82b', 'Rua Ana', 'Ponta Negra', '1500.00', 'S82bA', 'Cômoda Aberta 82b', D2))
    const PA2 = await novo(pedido(998303, '8210001', 'Cliente Ana Dois 82b', 'Rua Ana Dois', 'Capim Macio', '900.00', 'S82bA', 'Cômoda Aberta 82b', D2))
    const PB = await novo(pedido(998302, '8210002', 'Cliente Secreto Bruno 82b', 'Rua Segredo B', 'Lagoa Nova', '7777.77', 'S82bB', 'Sofá Secreto B 82b', D))
    await logado(LOG, `select public.plt_fn_programar_entrega(${PB.card}, '${D}', ${CAM}, 1) as r`)

    const chave = () => crypto.randomUUID()
    const MOV_A = [{ tiny_id: 9982101, quantidade: 1 }]
    const pedir = (auth, k, { dia = D, rota = 1, moveis = MOV_A, cliente = 'Cliente Simulado Ana', valor = 2500, endereco = 'Rua Nova Ana, 55', bairro = 'Neópolis', anterior = null } = {}) =>
      logado(auth, `select public.plt_fn_vaga_pedir('${k}', '${dia}', ${CAM}, ${rota}, -5.86, -35.19, '${endereco}', '${bairro}', 'Natal',
                     ${j(moveis)}, ${valor}, '${cliente}', 'TESTE obs', 1.5, 4, ${anterior ?? 'null'}) as r`)
    const painelDe = async (auth) => (await logado(auth, `select public.plt_fn_vendedor_painel() as r`)).r
    const diaDe = async (auth, dia = D) => (await logado(auth, `select public.plt_fn_vendedor_dia('${dia}') as r`)).r
    const saida = (d, rota = 1) => d.saidas.find((s) => s.caminhao_id === CAM && s.rota === rota)
    const avisosDe = async (id, tipo) => Number((await um(`select count(*)::int as n from public.plt_notificacoes where destinatario_id = '${id}' and tipo = '${tipo}'`)).n)

    titulo('SESSAO-82b · o pedido de vaga nasce aguardando e não segura vaga')
    const antes = (await painelDe(A)).dias.find((d) => d.dia === D)
    const k1 = chave()
    const p1 = (await pedir(A, k1)).r
    const rep = (await pedir(A, k1)).r
    conferir(p1.id > 0 && !p1.repetido && rep.repetido && rep.id === p1.id, 'pedir grava; o toque repetido (a mesma chave) devolve o mesmo pedido', JSON.stringify([p1, rep]))
    const depois = (await painelDe(A)).dias.find((d) => d.dia === D)
    conferir(Number(antes.reservado) === 0 && Number(depois.reservado) === 0 && Number(depois.livre) === Number(antes.livre),
             '"aguardando" não muda a ocupação (o reservado continua 0, o livre igual)', JSON.stringify([antes, depois]))
    const diaB0 = await diaDe(B)
    conferir(saida(diaB0).aguardando === 1 && !JSON.stringify(diaB0).includes('Cliente Simulado Ana'),
             'a saída mostra "1 pedido de vaga aguardando" a todos, sem dizer de quem', JSON.stringify(saida(diaB0)))
    conferir(await avisosDe(idLog, 'vaga_pedido') === 1, 'quem responde recebe o aviso "Pedido de vaga do vendedor"')
    const fato1 = await um(`select count(*)::int as n from public.plt_vagas_fatos where vaga_id = ${p1.id} and tipo = 'pedida'`)
    const trilha1 = await um(`select count(*)::int as n from public.plt_logs_atividade where acao = 'vaga_pedida' and (contexto ->> 'vaga_id')::bigint = ${p1.id}`)
    conferir(fato1.n === 1 && trilha1.n === 1, 'o pedido é um fato na história e entra na trilha')
    const semPerm = await erroDe(SEM, `select public.plt_fn_vaga_pedir('${chave()}', '${D}', ${CAM}, 1, -5.86, -35.19, 'Rua X', 'Bairro', 'Natal', ${j(MOV_A)}, 10) as r`)
    conferir(semPerm === 'Você não tem a permissão de pedir vaga no caminhão.', 'quem não pode pedir recebe a recusa em português', semPerm)
    const fechadaErr = await erroDe(A, `select public.plt_fn_vaga_pedir('${chave()}', '${D}', ${CAM}, 5, -5.86, -35.19, 'Rua X', 'Bairro', 'Natal', ${j(MOV_A)}, 10) as r`)
    conferir(/não está aberta aos vendedores/.test(fechadaErr ?? ''), 'a saída que não existe (ou fechada) é recusada', fechadaErr)
    const direto = await erroDe(A, `update public.plt_vagas set estado = 'aprovada' where id = ${p1.id} returning id`)
    conferir(direto !== null, 'ninguém muda o pedido de vaga direto pelo navegador')
    const apagarFato = await erroDe(null, `delete from public.plt_vagas_fatos where vaga_id = ${p1.id} returning id`, '')
    conferir(/só cresce/.test(apagarFato ?? ''), 'a história do pedido de vaga não se apaga (nem pela máquina)', apagarFato)
    const mudarDireto = await erroDe(null, `update public.plt_vagas set estado = 'aprovada' where id = ${p1.id} returning id`, '')
    conferir(/só muda pelos fatos/.test(mudarDireto ?? ''), 'a projeção não muda por fora dos fatos', mudarDireto)

    titulo('SESSAO-82b · a logística: a lista, o contador, o detalhe com nomes')
    const cont = (await logado(LOG, `select public.plt_fn_vagas_contador() as r`)).r
    const lista = (await logado(LOG, `select public.plt_fn_vagas_lista('aguardando') as r`)).r
    conferir(cont === 1 && lista.aguardando === 1 && lista.itens.length === 1 && lista.itens[0].vendedor === 'Vendedora A 82b'
             && lista.itens[0].cliente_nome === 'Cliente Simulado Ana' && Number(lista.itens[0].valor) === 2500 && lista.pode_responder,
             'a aba mostra o contador (1) e o pedido com quem pediu, o cliente, os móveis e o valor', JSON.stringify(lista.itens[0]))
    const det = (await logado(LOG, `select public.plt_fn_vaga_detalhe(${p1.id}) as r`)).r
    conferir(det.paradas.some((p) => p.cliente === 'Cliente Secreto Bruno 82b') && Number(det.ocupado) === 3 && Number(det.depois) === 5
             && det.posicao >= 1 && det.saidas.length > 0,
             'o detalhe: a saída com o pedido encaixado, com os nomes (a logística vê tudo), a ocupação antes e depois', JSON.stringify({ o: det.ocupado, d: det.depois, p: det.posicao }))
    const vendVe = await erroDe(A, `select public.plt_fn_vagas_lista('aguardando') as r`)
    conferir(vendVe === 'Você não tem a permissão de ver os pedidos de vaga.', 'o vendedor não abre a aba da logística', vendVe)

    titulo('SESSAO-82b · aprovado vira reserva e conta para todos')
    const ap = (await logado(LOG, `select public.plt_fn_vaga_aprovar(${p1.id}) as r`)).r
    conferir(ap.feito && ap.validade_ate, 'aprovar vira reserva, com a validade', JSON.stringify(ap))
    const comReserva = (await painelDe(B)).dias.find((d) => d.dia === D)
    conferir(Number(comReserva.reservado) === 2 && Number(comReserva.livre) === Number(antes.livre) - 2,
             'a reserva conta no calendário de todos (reservado 2, o livre cai 2)', JSON.stringify(comReserva))
    const s1B = saida(await diaDe(B))
    conferir(Number(s1B.ocupado) === 5 && Number(s1B.reservado) === 2 && s1B.aguardando === 0,
             'no dia: a saída com 3 na rota + 2 reservados = 5 de 10', JSON.stringify(s1B))
    const simB = (await logado(B, `select public.plt_fn_vendedor_simular(-5.82, -35.21, 6, '${D}') as r`)).r.opcoes.find((o) => o.rota === 1)
    conferir(Number(simB.ocupado) === 5 && !simB.cabe && Number(simB.passa_em) === 1, 'a simulação conta a reserva (5 + 6 passa em 1)', JSON.stringify(simB))
    conferir(await avisosDe(idA, 'vaga_resposta') === 1, 'o vendedor recebe o aviso "Resposta do pedido de vaga"')
    const minhas = (await logado(A, `select public.plt_fn_vagas_minhas() as r`)).r
    conferir(minhas.itens[0].estado === 'aprovada' && minhas.itens[0].validade_ate, '"Meus pedidos de vaga": aprovada, com a validade', JSON.stringify(minhas.itens[0]))
    const apDeNovo = await erroDe(LOG, `select public.plt_fn_vaga_aprovar(${p1.id}) as r`)
    conferir(/já foi respondido/.test(apDeNovo ?? ''), 'não se aprova duas vezes')

    titulo('SESSAO-82b · vence sozinho na leitura (sem relógio)')
    // o tempo passa: a validade de 48 h ficou para trás (um fato da máquina, só no teste)
    await bd.exec(`insert into public.plt_vagas_fatos (vaga_id, tipo, dados)
                   select id, 'aprovada', jsonb_build_object('validade_ate', now() - interval '1 minute') from public.plt_vagas where id = ${p1.id}`)
    const venc = (await logado(A, `select public.plt_fn_vagas_minhas() as r`)).r.itens[0]
    const semReserva = (await painelDe(B)).dias.find((d) => d.dia === D)
    conferir(venc.estado === 'vencida' && Number(semReserva.reservado) === 0, 'depois da validade, "vencida" na leitura e fora da ocupação', JSON.stringify([venc.estado, semReserva.reservado]))
    const ligarVencida = await erroDe(A, `select public.plt_fn_vaga_ligar(${p1.id}, ${PA.pid}) as r`)
    conferir(/reserva que ainda vale/.test(ligarVencida ?? ''), 'não se liga pedido a uma reserva vencida', ligarVencida)

    titulo('SESSAO-82b · ligar ao pedido do Tiny; programado na saída = cumprida, em outra = remarcada')
    const p2 = (await pedir(A, chave(), { cliente: 'Cliente Ligada' })).r
    await logado(LOG, `select public.plt_fn_vaga_aprovar(${p2.id}) as r`)
    const paraLigar = (await logado(A, `select public.plt_fn_vaga_pedidos_para_ligar(${p2.id}) as r`)).r
    conferir(paraLigar.itens.some((i) => i.numero === PA.numero) && !paraLigar.itens.some((i) => i.numero === PB.numero),
             '"Ligar ao pedido do Tiny" lista só os pedidos dela, vivos e sem programação', JSON.stringify(paraLigar.itens.map((i) => i.numero)))
    const ligarDeB = await erroDe(A, `select public.plt_fn_vaga_ligar(${p2.id}, ${PB.pid}) as r`)
    conferir(/pedido seu/.test(ligarDeB ?? ''), 'não liga o pedido de outro vendedor', ligarDeB)
    const prevAntes = (await diaDe(A, D2)).previstos.quantidade
    await logado(A, `select public.plt_fn_vaga_ligar(${p2.id}, ${PA.pid}) as r`)
    const prevDepois = (await diaDe(A, D2)).previstos.quantidade
    const reservaD = (await painelDe(A)).dias.find((d) => d.dia === D)
    conferir(prevDepois === prevAntes - 1 && Number(reservaD.reservado) === 2,
             'ligado: o pedido sai dos previstos da data do Tiny e conta na saída reservada (a carga do pedido)', JSON.stringify([prevAntes, prevDepois, reservaD.reservado]))
    // a validade sem pedido não vale mais: com pedido ligado vale até o dia
    await bd.exec(`insert into public.plt_vagas_fatos (vaga_id, tipo, dados) values (${p2.id}, 'aprovada', jsonb_build_object('validade_ate', now() - interval '1 minute'))`)
    conferir((await logado(A, `select public.plt_fn_vagas_minhas() as r`)).r.itens.find((i) => i.id === p2.id).estado === 'aprovada',
             'com pedido ligado, a reserva vale até o dia (a validade de horas não derruba)')
    const sel = (await logado(LOG, `select public.plt_fn_programacao_candidatos(p_busca => '${PA.numero}') as r`)).r.itens.find((i) => i.numero === PA.numero)
    conferir(sel?.reserva && sel.reserva.dia === D && Number(sel.reserva.caminhao_id) === CAM && sel.reserva.rota === 1 && sel.reserva.vendedor === 'Vendedora A 82b',
             'na aba Programar: o selo "Reservado: dia · caminhão · saída" (e o "Programar na reserva")', JSON.stringify(sel?.reserva))
    await logado(LOG, `select public.plt_fn_programar_entrega(${PA.card}, '${D}', ${CAM}, 1) as r`)
    const cumprida = (await logado(A, `select public.plt_fn_vagas_minhas() as r`)).r.itens.find((i) => i.id === p2.id)
    conferir(cumprida.estado === 'cumprida', 'programado na saída reservada: a reserva fecha como "cumprida" (pelo gatilho no fato)', cumprida.estado)
    const naRota = (await painelDe(A)).dias.find((d) => d.dia === D)
    conferir(Number(naRota.reservado) === 0 && Number(naRota.na_rota) === 5, 'e a carga passa de "reservado" para "na rota" (sem contar duas vezes)', JSON.stringify(naRota))
    await logado(LOG, `select public.plt_fn_desprogramar_entrega(${PA.card}) as r`)
    conferir((await logado(A, `select public.plt_fn_vagas_minhas() as r`)).r.itens.find((i) => i.id === p2.id).estado === 'cumprida',
             'desprogramar depois não reabre a reserva')

    const p3 = (await pedir(A, chave(), { cliente: 'Cliente Remarcada' })).r
    await logado(LOG, `select public.plt_fn_vaga_aprovar(${p3.id}) as r`)
    await logado(A, `select public.plt_fn_vaga_ligar(${p3.id}, ${PA2.pid}) as r`)
    const avisosAntes = await avisosDe(idA, 'vaga_resposta')
    await logado(LOG, `select public.plt_fn_programar_entrega(${PA2.card}, '${D}', ${CAM}, 2) as r`)
    const remarcada = (await logado(A, `select public.plt_fn_vagas_minhas() as r`)).r.itens.find((i) => i.id === p3.id)
    conferir(remarcada.estado === 'remarcada' && remarcada.programacao?.rota === 2 && await avisosDe(idA, 'vaga_resposta') === avisosAntes + 1,
             'programado em outra saída: "remarcada", com aviso ao vendedor', JSON.stringify(remarcada.programacao))

    titulo('SESSAO-82b · recusa com motivo e 2 sugestões; "Aceitar esta data"')
    const p4 = (await pedir(A, chave(), { cliente: 'Cliente Recusada' })).r
    const motivoId = Number((await um(`select id from public.plt_motivos where tipo = 'vaga_recusa' and texto = 'Saída lotada'`)).id)
    const semMotivo = await erroDe(LOG, `select public.plt_fn_vaga_recusar(${p4.id}, null, null) as r`)
    conferir(/Escolha o motivo/.test(semMotivo ?? ''), 'recusar sem motivo é recusado ("Outro" pede o texto)', semMotivo)
    const sugs = [{ dia: D2, caminhao_id: CAM, rota: 1 }, { dia: D2, caminhao_id: CAM, rota: 2 }]
    await logado(LOG, `select public.plt_fn_vaga_recusar(${p4.id}, ${motivoId}, 'cheia na terça', ${j(sugs)}) as r`)
    const recusada = (await logado(A, `select public.plt_fn_vagas_minhas() as r`)).r.itens.find((i) => i.id === p4.id)
    conferir(recusada.estado === 'recusada' && recusada.motivo.startsWith('Saída lotada') && recusada.sugestoes.length === 2
             && recusada.sugestoes[0].caminhao_nome === 'Baú Reservas 82b',
             'a recusa: o motivo e as 2 sugestões (com o nome do caminhão) chegam ao vendedor', JSON.stringify(recusada))
    const quatro = await erroDe(LOG, `select public.plt_fn_vaga_recusar(${(await pedir(A, chave())).r.id}, ${motivoId}, null, ${j([...sugs, ...sugs])}) as r`)
    conferir(/até 3 datas/.test(quatro ?? ''), 'mais de 3 sugestões é recusado', quatro)
    const ac = (await logado(A, `select public.plt_fn_vaga_aceitar_sugestao(${p4.id}, 0, '${chave()}') as r`)).r
    conferir(ac.estado === 'aprovada', '"Aceitar esta data": ainda cabe — vira reserva na hora', JSON.stringify(ac))
    const novaRes = (await logado(A, `select public.plt_fn_vagas_minhas() as r`)).r.itens.find((i) => i.id === ac.id)
    conferir(novaRes.dia === D2 && novaRes.rota === 1 && novaRes.anterior_id === p4.id, 'a reserva nova fica no dia sugerido, ligada ao pedido recusado', JSON.stringify(novaRes))
    const deNovo = await erroDe(A, `select public.plt_fn_vaga_aceitar_sugestao(${p4.id}, 1, '${chave()}') as r`)
    conferir(/já aceitou uma data/.test(deNovo ?? ''), 'a mesma recusa não vira duas reservas (uma data aceita por recusa)', deNovo)
    const recusadaAceita = (await logado(A, `select public.plt_fn_vagas_minhas() as r`)).r.itens.find((i) => i.id === p4.id)
    conferir(recusadaAceita.tem_seguinte === true && novaRes.tem_seguinte === false,
             'R2: "Meus pedidos de vaga" diz que a recusa já tem um pedido seguinte (a tela troca os botões)', JSON.stringify([recusadaAceita.tem_seguinte, novaRes.tem_seguinte]))
    // a outra sugestão, com a saída cheia: vira pedido novo aguardando
    const grande = [{ nome: 'Guarda-roupa enorme TESTE', carga: 11, quantidade: 1 }]
    const p5 = (await pedir(A, chave(), { moveis: grande, dia: D2 })).r
    await logado(LOG, `select public.plt_fn_vaga_recusar(${p5.id}, null, 'TESTE outro motivo', ${j(sugs)}) as r`)
    const ac2 = (await logado(A, `select public.plt_fn_vaga_aceitar_sugestao(${p5.id}, 1, '${chave()}') as r`)).r
    conferir(ac2.estado === 'aguardando' && Number(ac2.passa_em) > 0, 'não cabe mais: vira um pedido novo aguardando a logística', JSON.stringify(ac2))
    const outroTexto = (await logado(A, `select public.plt_fn_vagas_minhas() as r`)).r.itens.find((i) => i.id === p5.id)
    conferir(outroTexto.motivo === 'Outro: TESTE outro motivo', '"Outro" grava o texto escrito', outroTexto.motivo)
    // "Pedir outra data": um pedido novo, ligado ao anterior
    const outra = (await pedir(A, chave(), { anterior: p5.id, dia: D2, rota: 2 })).r
    const ligadaAnterior = (await logado(A, `select public.plt_fn_vagas_minhas() as r`)).r.itens.find((i) => i.id === outra.id)
    conferir(ligadaAnterior.anterior_id === p5.id && ligadaAnterior.estado === 'aguardando', '"Pedir outra data": pedido novo, aguardando, ligado ao anterior')
    const outraDeAprovada = await erroDe(A, `select public.plt_fn_vaga_pedir('${chave()}', '${D2}', ${CAM}, 1, -5.86, -35.19, 'Rua X', 'Bairro', 'Natal', ${j(MOV_A)}, 10, null, null, null, null, ${ac.id}) as r`)
    conferir(/foi recusado/.test(outraDeAprovada ?? ''), '"Pedir outra data" só de um pedido recusado', outraDeAprovada)

    titulo('SESSAO-82b · desfazer uma reserva avisa o vendedor; cancelar o aguardando')
    const avisosD = await avisosDe(idA, 'vaga_resposta')
    await logado(LOG, `select public.plt_fn_vaga_desfazer(${ac.id}, ${motivoId}) as r`)
    const desfeita = (await logado(A, `select public.plt_fn_vagas_minhas() as r`)).r.itens.find((i) => i.id === ac.id)
    conferir(desfeita.estado === 'desfeita' && desfeita.motivo === 'Saída lotada' && await avisosDe(idA, 'vaga_resposta') === avisosD + 1,
             'desfazer: "desfeita pela logística", com o motivo, e o vendedor é avisado', JSON.stringify(desfeita))
    await logado(A, `select public.plt_fn_vaga_cancelar(${outra.id}) as r`)
    conferir((await logado(A, `select public.plt_fn_vagas_minhas() as r`)).r.itens.find((i) => i.id === outra.id).estado === 'cancelada',
             'o vendedor cancela o pedido que ainda aguarda')
    const pagina1 = (await logado(A, `select public.plt_fn_vagas_minhas(null, null, 3) as r`)).r
    const pagina2 = (await logado(A, `select public.plt_fn_vagas_minhas(null, ${pagina1.itens[2].id}, 3) as r`)).r
    conferir(pagina1.itens.length === 3 && pagina1.tem_mais && pagina2.itens.every((i) => i.id < pagina1.itens[2].id),
             '"Meus pedidos de vaga" é paginado por cursor (o "Ver mais" busca só a próxima página)')

    titulo('SESSAO-82b · DOIS APROVADOS NA MESMA SAÍDA (o limite e a trava)')
    // D, Saída 1: 3 (B na rota) + 0 reservado; dois pedidos de 4 volumes (2 cômodas) cada: 3 + 4 = 7 cabe; 7 + 4 = 11 passa em 1
    const dois = [{ tiny_id: 9982101, quantidade: 2 }]
    const x1 = (await pedir(A, chave(), { moveis: dois, cliente: 'Cliente X1' })).r
    const x2 = (await pedir(B, chave(), { moveis: dois, cliente: 'Cliente X2 de B', endereco: 'Rua X2 de B, 99' })).r
    const a1 = (await logado(LOG, `select public.plt_fn_vaga_aprovar(${x1.id}) as r`)).r
    const a2 = (await logado(LOG, `select public.plt_fn_vaga_aprovar(${x2.id}) as r`)).r
    conferir(a1.feito && !a2.feito && a2.precisa_confirmar && Number(a2.passa_em) === 1,
             'o primeiro cabe; o segundo, conferido na hora, pede a confirmação: "passa do limite em 1 volume"', JSON.stringify([a1, a2]))
    conferir((await logado(A, `select public.plt_fn_vagas_minhas() as r`)).r && (await logado(LOG, `select public.plt_fn_vagas_lista('aguardando') as r`)).r.itens.some((i) => i.id === x2.id),
             'sem a confirmação nada foi gravado (o segundo continua aguardando)')
    const a2c = (await logado(LOG, `select public.plt_fn_vaga_aprovar(${x2.id}, null, null, null, true) as r`)).r
    conferir(a2c.feito && Number(a2c.acima_do_limite) === 1, 'com a confirmação, aprova acima do limite e a história guarda o quanto passou', JSON.stringify(a2c))
    const trava = await um(`select prosrc ~ 'fn_vagas_travar_saida' as a, (select prosrc ~ 'pg_advisory_xact_lock' from pg_proc where proname = 'fn_vagas_travar_saida') as b
                              from pg_proc where proname = 'plt_fn_vaga_aprovar'`)
    conferir(trava.a && trava.b, 'a aprovação confere a ocupação depois da trava da saída (dois ao mesmo tempo se enfileiram)')
    // trocar o dia/saída antes de aprovar
    const y = (await pedir(A, chave(), { cliente: 'Cliente Troca' })).r
    await logado(LOG, `select public.plt_fn_vaga_aprovar(${y.id}, '${D2}', ${CAM}, 2) as r`)
    const trocada = (await logado(A, `select public.plt_fn_vagas_minhas() as r`)).r.itens.find((i) => i.id === y.id)
    conferir(trocada.estado === 'aprovada' && trocada.dia === D2 && trocada.rota === 2, 'a logística troca o dia e a saída antes de aprovar', JSON.stringify(trocada))

    titulo('SESSAO-82b · A PROVA DO ANONIMATO ESTENDIDA (a reserva e o pedido de vaga de B, como A)')
    const xB = (await pedir(B, chave(), { cliente: 'Cliente Escondido Bento', valor: 6543.21, endereco: 'Rua Escondida B, 321', bairro: 'Tirol', moveis: [{ tiny_id: 9982102, quantidade: 1 }] })).r
    const comoA = {
      painel: await painelDe(A),
      dia: await diaDe(A),
      dia2: await diaDe(A, D2),
      minhas: (await logado(A, `select public.plt_fn_vagas_minhas() as r`)).r,
      ligar: (await logado(A, `select public.plt_fn_vaga_pedidos_para_ligar(${x1.id}) as r`)).r,
      simular: (await logado(A, `select public.plt_fn_vendedor_simular(-5.82, -35.21, 1, '${D}') as r`)).r,
      melhores: (await logado(A, `select public.plt_fn_vendedor_simular(-5.82, -35.21, 1) as r`)).r,
    }
    const texto = JSON.stringify(comoA)
    const DE_B = ['Cliente X2 de B', 'Rua X2 de B', 'Cliente Escondido Bento', '6543.21', 'Rua Escondida B', 'Sofá Secreto B 82b', 'Cliente Secreto Bruno 82b', '7777.77', 'Rua Segredo B', '998302']
    const vazou = DE_B.filter((x) => texto.includes(x))
    conferir(vazou.length === 0, 'nenhum cliente, valor, endereço ou móvel da reserva e do pedido de vaga de B aparece para A', vazou.join(' | '))
    const resB = saida(comoA.dia).reservas.filter((r) => !r.seu)
    conferir(resB.length >= 1 && resB.every((r) => JSON.stringify(Object.keys(r).sort()) === JSON.stringify(['bairro', 'cidade', 'seu', 'tipo', 'volumes'])),
             'a reserva de outro vendedor sai só com bairro, cidade e volumes', JSON.stringify(resB))
    const resA = saida(comoA.dia).reservas.find((r) => r.seu)
    conferir(resA && resA.cliente === 'Cliente X1' && resA.endereco.includes('Rua Nova Ana'), 'a reserva dela sai inteira, com "seu"', JSON.stringify(resA))
    // (os pedidos para ligar são os DELA: o id de cada um é o que ela escolhe)
    const chaves = [...JSON.stringify({ ...comoA, ligar: null }).matchAll(/"(vendedor_id|card_id|pedido_id|telefone)"\s*:/g)].map((m) => m[1])
    conferir(chaves.length === 0, 'nenhum id de vendedor, card ou pedido sai das portas do vendedor', chaves.join())
    const tentativas = []
    for (const sql of [
      `select public.plt_fn_vaga_cancelar(${xB.id}) as r`,
      `select public.plt_fn_vaga_pedidos_para_ligar(${xB.id}) as r`,
      `select public.plt_fn_vaga_ligar(${x2.id}, ${PA.pid}) as r`,
      `select public.plt_fn_vaga_aceitar_sugestao(${xB.id}, 0, '${chave()}') as r`,
      `select public.plt_fn_vaga_detalhe(${xB.id}) as r`,
      `select public.plt_fn_vagas_minhas('${idB}') as r`,
    ]) tentativas.push(await erroDe(A, sql))
    conferir(tentativas.every((e) => e && !/Bento|Escondida|6543|X2 de B/.test(e)),
             'as portas recusam A mexendo no pedido de vaga de B (e a recusa não revela nada)', JSON.stringify(tentativas))
    const admVe = (await logado(ADM, `select public.plt_fn_vagas_minhas('${idB}') as r`)).r
    conferir(admVe.itens.some((i) => i.cliente_nome === 'Cliente Escondido Bento'), 'o admin ("ver de qualquer vendedor") vê os pedidos de vaga de B')

    titulo('SESSAO-82b · O ESPIÃO: o pedido de vaga feito num teste não aparece no real')
    const TESTE = '00000000-0000-0000-0000-0000082b7e57'
    await bd.exec(`update public.plt_usuarios set espiao_sessao = '${TESTE}' where id = '${idA}'`)
    const pt = (await pedir(A, chave(), { cliente: 'Cliente Do Teste Espiao' })).r
    const marca = await um(`select espiao::text as e from public.plt_vagas where id = ${pt.id}`)
    const fatoMarca = await um(`select count(*)::int as n from public.plt_vagas_fatos where vaga_id = ${pt.id} and espiao = '${TESTE}'`)
    await bd.exec(`update public.plt_usuarios set espiao_sessao = null where id = '${idA}'`)
    const real = {
      lista: (await logado(LOG, `select public.plt_fn_vagas_lista('todas') as r`)).r,
      contador: (await logado(LOG, `select public.plt_fn_vagas_contador() as r`)).r,
      minhas: (await logado(A, `select public.plt_fn_vagas_minhas() as r`)).r,
      dia: await diaDe(B),
    }
    conferir(marca.e === TESTE && fatoMarca.n === 1, 'dentro do teste, o pedido e o fato nascem com a marca do teste', JSON.stringify(marca))
    conferir(!JSON.stringify(real).includes('Cliente Do Teste Espiao') && !real.lista.itens.some((i) => i.id === pt.id) && !real.minhas.itens.some((i) => i.id === pt.id),
             'no real (a logística, o próprio vendedor fora do teste, o dia de B), o pedido do teste não aparece')
    const sinalTeste = await um(`select count(*)::int as n from public.plt_notificacoes where tipo = 'vaga_pedido' and espiao = '${TESTE}'`)
    conferir(sinalTeste.n >= 1, 'o aviso do pedido feito no teste também nasce marcado (só o teste vê)', JSON.stringify(sinalTeste))

    titulo('SESSAO-82b · a validade em Configurações; os públicos dos avisos')
    const cap = (await logado(LOG, `select public.plt_fn_capacidade_abertura() as r`)).r
    conferir(cap.validade_horas === 48, 'a validade nasce em 48 horas (ajuste geral)', String(cap.validade_horas))
    await logado(LOG, `select public.plt_fn_vagas_validade_salvar(24) as r`)
    const v24 = (await logado(LOG, `select public.plt_fn_capacidade_abertura() as r`)).r.validade_horas
    const logV = await um(`select contexto from public.plt_logs_atividade where acao = 'vaga_validade' order by id desc limit 1`)
    conferir(v24 === 24 && logV?.contexto?.depois === 24, 'a logística muda a validade e fica na trilha')
    const vendVal = await erroDe(A, `select public.plt_fn_vagas_validade_salvar(1) as r`)
    conferir(/capacidade dos caminhões/.test(vendVal ?? ''), 'o vendedor não muda a validade', vendVal)
    const pub = await um(`select plt_privado.fn_aviso_publico_de('vagas_logistica', '${idLog}') as l, plt_privado.fn_aviso_publico_de('vagas_logistica', '${idA}') as la,
                                 plt_privado.fn_aviso_publico_de('vagas_vendedor', '${idA}') as v, plt_privado.fn_aviso_publico_de('vagas_vendedor', '${idLog}') as vl`)
    conferir(pub.l && !pub.la && pub.v && !pub.vl, 'o pedido de vaga é de quem responde; a resposta, de quem pede', JSON.stringify(pub))
    const cal = (await logado(LOG, `select public.plt_fn_rotas_calendario('${D}', '${D2}') as r`)).r
    conferir(Array.isArray(cal.reservas) && cal.reservas.some((r) => r.vendedor === 'Vendedora A 82b' && r.dia === D),
             'no calendário da logística: "Reserva · vendedor · volumes · bairro"', JSON.stringify(cal.reservas?.slice(0, 2)))
    const resLog = (await logado(LOG, `select public.plt_fn_vagas_reservas('${D}', '${D2}') as r`)).r
    conferir(resLog.some((r) => r.vendedor === 'Vendedor B 82b'), 'nas saídas de "Já programadas": as reservas do período')

    titulo('SESSAO-82b · o sinal ao vivo (o pedido de vaga e a data do pedido mudada na plataforma)')
    await bd.exec(`delete from realtime.messages where topic = 'plt-aviso:vagas'; select set_config('plt.vagas_' || to_char('${D}'::date, 'YYYYMMDD'), '', true)`)
    await pedir(B, chave(), { cliente: 'Cliente Sinal' })
    const sinais = await linhas(`select payload from realtime.messages where topic = 'plt-aviso:vagas'`)
    conferir(sinais.some((s) => s.payload.dia === D) && sinais.every((s) => Object.keys(s.payload).every((k) => k === 'dia')),
             'o pedido de vaga manda "o dia mudou", levando só o dia', JSON.stringify(sinais))

    titulo('SESSAO-82b · o ensaio das portas novas')
    for (let i = 0; i < 60; i += 1) await pedir(i % 2 ? A : B, chave(), { cliente: `Ensaio ${i}` })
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
    // R2: a ocupação é contada UMA vez por saída da página — e bate com a conta da saída
    const listaEnsaio = (await logado(LOG, `select public.plt_fn_vagas_lista('aguardando') as r`)).r
    const umaSaida = listaEnsaio.itens.filter((i) => i.dia === D && i.rota === 1)
    const ocupD = Number((await um(`select plt_privado.fn_vagas_ocupacao('${D}', ${CAM}, 1) as v`)).v)
    conferir(listaEnsaio.itens.length === 20 && listaEnsaio.tem_mais && umaSaida.length > 1 && umaSaida.every((i) => Number(i.ocupado) === ocupD),
             `R2: a lista mostra 20, sabe que há mais, e todos os da mesma saída trazem a mesma ocupação (${ocupD})`)
    const medirP95 = async (rotulo, auth, sql, teto) => {
      // SESSAO-102: pelo ajudante (mede de novo até 3 vezes antes de reprovar; o teto é o mesmo)
      await velocidade(`${rotulo} (teto ≤ ${teto} ms)`, async () => {
        const t = []
        for (let i = 0; i < 20; i += 1) {
          const ini = velocidade.agora()
          await logado(auth, sql)
          t.push(velocidade.agora() - ini)
        }
        t.sort((a, b) => a - b)
        console.log(`    ${rotulo}: mediana ${t[10].toFixed(1)} ms, p95 ${t[18].toFixed(1)} ms (teto ${teto} ms)`)
        return t[18]
      }, (ms) => ms <= teto, { texto: (ms) => `p95 ${ms.toFixed(1)} ms` })
    }
    await medirP95('a lista da logística (20 aguardando por página, 60+ pedidos)', LOG, `select public.plt_fn_vagas_lista('aguardando') as r`, 50)
    await medir('a lista da logística (20 por página)', LOG, `select public.plt_fn_vagas_lista('todas') as r`, 1500)
    await medir('o contador da aba', LOG, `select public.plt_fn_vagas_contador() as r`, 500)
    await medir('o detalhe (a saída encaixada)', LOG, `select public.plt_fn_vaga_detalhe(${x1.id}) as r`, 1500)
    await medir('os meus pedidos de vaga', A, `select public.plt_fn_vagas_minhas() as r`, 1500)
    await medir('o calendário do vendedor com as reservas', A, `select public.plt_fn_vendedor_painel() as r`, 1500)
    await medir('o dia do vendedor com as reservas', A, `select public.plt_fn_vendedor_dia('${D}') as r`, 1500)
  } finally {
    await bd.exec('rollback')
  }
}
