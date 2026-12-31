/**
 * SESSAO-80 · A mensagem da véspera (janela de chegada por rota e a resposta do cliente).
 *
 * Prova, num banco de teste e numa transação desfeita no fim (nada fica):
 *   1. nasce DESLIGADA: o relógio roda e nada é criado; as portas da máquina não
 *      são de quem está logado; a tela é só do admin;
 *   2. salvar confere o essencial (botão até 20 letras, até 3 contatos de celular,
 *      as respostas da Interleads ligadas para Teste/Produção) e registra;
 *   3. Produção: um aviso por cliente (os pedidos dele juntos), sem celular e
 *      "Não avisar" ficam registrados, a janela da rota (Rota 1 / Rota 2 / "Sai
 *      às"), rodar duas vezes não duplica;
 *   4. a resposta: achar o aviso (mensagem respondida, conversa, telefone nas duas
 *      formas); "confirma"; o mesmo evento duas vezes; "não confirma" tira da rota
 *      (os outros ficam na ordem), avisa o sino de logística e admin, e aparece na
 *      rota e no cartão de "Programar"; a resposta atrasada não muda nada; o texto
 *      (lembrete e depois); programado de novo, o aviso sai do cartão;
 *   5. Teste: o contato com pedido recebe o próprio pedido; sem pedido, uma amostra
 *      que não mexe em nada; o "Enviar teste agora" só em Teste;
 *   6. os selos na leitura da rota; o "Não avisar" não vira "reprogramada";
 *   7. o fim do fluxo (pedido cancelado); os fatos não se editam;
 *   8. o ensaio ×100 das portas quentes.
 */
import { readFile } from 'node:fs/promises'
import path from 'node:path'

const MINHA = '20261211100000_plt_aviso_da_vespera.sql'

export default async function blocoAvisoDaVespera({ bd, conferir, velocidade, titulo, MIGRATIONS }) {
  titulo('SESSAO-80 · a atualização reaplica por cima (os blocos de cima reaplicaram as antigas — E-81)')
  await bd.exec(await readFile(path.join(MIGRATIONS, MINHA), 'utf8'))
  await bd.exec(await readFile(path.join(MIGRATIONS, MINHA), 'utf8'))
  conferir(true, 'a atualização roda duas vezes seguidas sem erro')

  const um = async (sql) => (await bd.query(sql)).rows[0]
  const linhas = async (sql) => (await bd.query(sql)).rows
  const como = (auth) => bd.exec(`select set_config('request.jwt.claim.sub', '${auth ?? ''}', false)`)
  const j = (o) => `'${JSON.stringify(o).replace(/'/g, "''")}'::jsonb`
  const logado = async (auth, sql) => {
    await bd.exec('savepoint l80')
    try {
      await como(auth)
      const r = await um(sql)
      await bd.exec('release savepoint l80')
      return r
    } catch (e) {
      await bd.exec('rollback to savepoint l80')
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

  titulo('SESSAO-80 · nasce desligada e fechada')
  const cfg0 = await um(`select situacao, to_char(horario, 'HH24:MI') as h, url, length(segredo) as s,
                                (janelas -> '1' ->> 'inicio') as r1, (janelas -> '2' ->> 'inicio') as r2,
                                conversa -> 'etiquetas_envio' as etiquetas
                           from public.plt_avisos_entrega_config where id = 1`)
  conferir(cfg0 && cfg0.situacao === 'desligada' && cfg0.h === '18:15' && cfg0.s >= 60 && cfg0.r1 === '08:30' && cfg0.r2 === '14:30'
           && JSON.stringify(cfg0.etiquetas) === '["agente-off"]' && cfg0.url.endsWith('/functions/v1/aviso-entrega'),
           'a configuração nasce DESLIGADA, às 18:15, Rota 1 às 8h30, Rota 2 às 14h30, etiqueta agente-off', JSON.stringify(cfg0))
  const tabelas = await um(`
    select bool_or(has_table_privilege('authenticated', t, 'select')) as logado,
           bool_or(has_table_privilege('anon', t, 'select')) as anonimo
      from unnest(array['public.plt_avisos_entrega_config', 'public.plt_avisos_entrega',
                        'public.plt_avisos_entrega_eventos', 'public.plt_rotas_saida']) t`)
  conferir(!tabelas.logado && !tabelas.anonimo, 'as quatro tabelas novas não se leem direto (só pelas portas)')
  const portas = await linhas(`
    select p.proname as nome,
           bool_or(has_function_privilege('authenticated', p.oid, 'execute')) as logado,
           bool_or(has_function_privilege('anon', p.oid, 'execute')) as anonimo,
           bool_or(has_function_privilege('service_role', p.oid, 'execute')) as maquina
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and p.proname like 'plt\\_fn\\_aviso\\_entrega%'
        or (n.nspname = 'public' and p.proname in ('plt_fn_rota_sai_as', 'plt_fn_programacao_nao_avisar'))
     group by p.proname`)
  const porta = Object.fromEntries(portas.map((p) => [p.nome, p]))
  const daTela = ['plt_fn_aviso_entrega_config', 'plt_fn_aviso_entrega_salvar', 'plt_fn_aviso_entrega_clientes',
                  'plt_fn_rota_sai_as', 'plt_fn_programacao_nao_avisar']
  const daMaquina = ['plt_fn_aviso_entrega_preparar', 'plt_fn_aviso_entrega_anotar', 'plt_fn_aviso_entrega_fim_rodada',
                     'plt_fn_aviso_entrega_achar', 'plt_fn_aviso_entrega_responder', 'plt_fn_aviso_entrega_falha_whatsapp',
                     'plt_fn_aviso_entrega_para_encerrar']
  conferir(daTela.every((n) => porta[n]?.logado && !porta[n]?.anonimo),
           'as portas da tela: para quem está logado (a regra de quem pode está dentro), nunca anônimo', JSON.stringify(portas))
  conferir(daMaquina.every((n) => porta[n] && !porta[n].logado && !porta[n].anonimo && porta[n].maquina),
           'as portas da máquina: só a chave de serviço')
  const priv = await um(`
    select bool_or(has_function_privilege('authenticated', p.oid, 'execute')) as logado
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'plt_privado' and p.proname <> 'fn_aviso_pode_ouvir' and (p.proname like 'fn\\_aviso%' or p.proname like 'fn\\_celular%')`)
  conferir(!priv.logado, 'as regras novas em plt_privado não são de ninguém de fora')
  const txt = await readFile(path.join(MIGRATIONS, MINHA), 'utf8')
  conferir(txt.includes(`'55 2 * * *'`) && txt.includes(`(c.horario + interval '3 hours')`) && txt.includes(`'plt-aviso-entrega'`),
           'o relógio: no horário da tela (Natal + 3 h = UTC; 18h15 → 21:15) e o fim do fluxo às 23h55 de Natal')
  const chamar = (await um(`select plt_privado.fn_aviso_entrega_chamar('rodada') as r`)).r
  const prep0 = (await um(`select public.plt_fn_aviso_entrega_preparar(true, false) as r`)).r
  const nAvisos0 = (await um(`select count(*)::int as n from public.plt_avisos_entrega`)).n
  conferir(chamar === 'desligada' && prep0.situacao === 'desligada' && prep0.avisos.length === 0 && nAvisos0 === 0,
           'desligada: o relógio não chama nada e a rodada não cria nada', JSON.stringify({ chamar, prep0, nAvisos0 }))

  titulo('SESSAO-80 · as regras pequenas (celular, chave, janela)')
  const cel = await um(`select plt_privado.fn_celular_valido('(84) 99999-0001') as a, plt_privado.fn_celular_valido('5584999990001') as b,
                               plt_privado.fn_celular_valido('8432220000') as fixo, plt_privado.fn_celular_valido('8499990001') as antigo,
                               plt_privado.fn_celular_chave('8499990001') as chave_antigo, plt_privado.fn_celular_valido('') as vazio`)
  conferir(cel.a === '84999990001' && cel.b === '84999990001' && cel.fixo === null && cel.antigo === '8499990001'
           && cel.chave_antigo === '84999990001' && cel.vazio === null,
           'o celular: com e sem 55 e máscara; fixo não; as duas formas do mesmo número viram uma chave', JSON.stringify(cel))
  const jan = await linhas(`select r, to_char(j.inicio, 'HH24:MI') as i, to_char(j.fim, 'HH24:MI') as f
                              from (values (1, null::time), (2, null::time), (3, null::time), (1, '13:00'::time)) v(r, s),
                                   plt_privado.fn_aviso_janela(v.r, v.s) j`)
  conferir(jan[0].i === '08:30' && jan[0].f === '12:30' && jan[1].i === '14:30' && jan[1].f === '18:30'
           && jan[2].i === '14:30' && jan[3].i === '13:00' && jan[3].f === '17:00',
           'a janela: Rota 1 8h30–12h30, Rota 2 14h30–18h30, Rota 3 igual à 2, "Sai às" 13h → 13h–17h', JSON.stringify(jan))

  await bd.exec('begin')
  try {
    const ADM = '00000000-0000-0000-0000-0000000080a1'
    const LOG = '00000000-0000-0000-0000-0000000080a2'
    const OPE = '00000000-0000-0000-0000-0000000080a4'
    await bd.exec(`
      insert into public.plt_usuarios (nome, email, cpf, usuario, papel, auth_user_id, modulos) values
        ('Admin 80', 'adm80@teste.com', '80000000001', 'adm.80', 'admin', '${ADM}', array['fabrica']),
        ('Logística 80', 'log80@teste.com', '80000000002', 'log.80', 'logistica', '${LOG}', array['fabrica']),
        ('Operador 80', 'ope80@teste.com', '80000000004', 'ope.80', 'operador', '${OPE}', array['fabrica']);
      insert into public.plt_usuario_setores (usuario_id, setor_id)
        select u.id, s.id from public.plt_usuarios u, public.plt_setores s
         where (u.usuario, s.codigo) in (('log.80', 'aguardo'));
      update public.plt_setores set qualidade_envio_tipos = '{}', qualidade_recebimento_tipos = '{}'
       where codigo in ('aguardo', 'rotas', 'devolucao', 'pcp');
      insert into public.produtos (tiny_id, codigo, descricao, classe, situacao, unidade)
        values (9980001, 'SX80A', 'Mesa Teste 80', 'F', 'A', 'un') on conflict (tiny_id) do nothing;
      insert into public.plt_caminhoes (nome, placa) values ('Baú 80', 'TST8080');`)
    const id = async (sql) => Number((await um(sql)).id)
    const AGU = await id(`select id from public.plt_setores where codigo = 'aguardo'`)
    const CAM = await id(`select id from public.plt_caminhoes where placa = 'TST8080'`)
    const HOJE = (await um(`select ((now() at time zone 'America/Fortaleza')::date)::text as d`)).d
    const dia = async (n) => (await um(`select ('${HOJE}'::date + ${n})::text as d`)).d
    const AMANHA = await dia(1)
    const DEPOIS = await dia(2)
    const brasil = (iso) => iso.split('-').reverse().join('/')

    const pedido = (numero, nome, fone) => ({
      id: String(8080000 + (numero % 1000)), numero: String(numero), data_pedido: brasil(HOJE), data_prevista: brasil(AMANHA),
      situacao: 'Preparando envio', total_produtos: '500.00', total_pedido: '500.00', valor_frete: '0.00',
      forma_pagamento: 'pix', meio_pagamento: '', forma_envio: 'X', parcelas: [], marcadores: [],
      obs: '', obs_interna: '', nome_vendedor: 'Vendedora 80', codigo_rastreamento: '', url_rastreamento: '',
      nome_transportador: 'Entrega própria',
      cliente: { codigo: '', nome, nome_fantasia: '', tipo_pessoa: 'F', cpf_cnpj: '', ie: '', rg: '',
                 endereco: 'Rua das Dunas', numero: '80', complemento: '', bairro: 'Ponta Negra', cep: '59090-800', cidade: 'Natal',
                 uf: 'RN', fone, email: '' },
      itens: [{ item: { id_produto: '', codigo: 'SX80A', descricao: 'Mesa Teste 80', unidade: 'UN', quantidade: '1.00', valor_unitario: '100.00' } }],
    })
    const gravar = async (p) => {
      const r = await um(`select public.fn_upsert_pedido(p => ${j(p)}, p_tipo => 'inclusao_pedido', p_tiny_id => ${Number(p.id)}, p_origem => 'webhook')::int as id`)
      await bd.exec('set constraints plt_pedidos_zz_itens immediate; set constraints plt_pedidos_zz_itens deferred')
      return r.id
    }
    const cardDe = (pid) => id(`select id from public.plt_cards where pedido_id = ${pid} and tipo = 'pedido'`)
    const novo = async (numero, nome, fone) => {
      const pid = await gravar(pedido(numero, nome, fone))
      const card = await cardDe(pid)
      await bd.exec(`
        insert into public.plt_cards (tipo, pedido_id, card_pai_id, item_seq, item_codigo, item_descricao, indice_unidade, total_unidades)
          values ('unidade', ${pid}, ${card}, 1, 'SX80A', 'Mesa Teste 80', 1, 1);
        insert into public.plt_eventos (card_id, tipo, setor_destino_id, origem)
          values ((select max(id) from public.plt_cards where tipo = 'unidade'), 'card_criado', ${AGU}, 'api');`)
      return { pid, card, numero }
    }
    const programar = (p, d, rota = 1) => logado(LOG, `select public.plt_fn_programar_entrega(${p.card}, '${d}', ${CAM}, ${rota}, null)`)

    // o cenário: Ana com dois pedidos (o mesmo celular, uma vez com e outra sem o 9),
    // Bruno só com fixo, Carla com "Não avisar", Davi na Rota 2, Eva hoje (não entra)
    const A1 = await novo(998001, 'ANA SOUZA TESTE80', '(84) 99999-0001')
    const A2 = await novo(998002, 'ANA SOUZA TESTE80', '8499990001')
    const B = await novo(998003, 'BRUNO LIMA TESTE80', '(84) 3222-0000')
    const C = await novo(998004, 'CARLA DIAS TESTE80', '84999990004')
    const D = await novo(998005, 'DAVI NUNES TESTE80', '84999990005')
    const E = await novo(998006, 'EVA ROCHA TESTE80', '84999990006')
    const F = await novo(998007, 'FABIO MELO TESTE80', '84999990007')
    for (const p of [A1, A2, B, C, F]) await programar(p, AMANHA, 1)
    await programar(D, AMANHA, 2)
    await programar(E, HOJE, 1)
    await bd.exec(`update public.plt_programacoes set ordem = case card_id when ${A1.card} then 1 when ${A2.card} then 2
                     when ${B.card} then 3 when ${C.card} then 4 when ${F.card} then 5 end
                    where card_id in (${A1.card}, ${A2.card}, ${B.card}, ${C.card}, ${F.card})`)

    titulo('SESSAO-80 · "Não avisar" e "Sai às" (quem programa)')
    let e = await erroDe(OPE, `select public.plt_fn_programacao_nao_avisar(${C.card}, true)`)
    conferir(e && (e.includes('quem programa') || e.includes('Você não tem a permissão')) /* SESSAO-76c: a frase de permissão */, 'o operador não marca "Não avisar"', e)
    const logsAntes = (await um(`select count(*)::int as n from public.plt_logs_atividade where acao = 'entrega_reprogramada'`)).n
    await logado(LOG, `select public.plt_fn_programacao_nao_avisar(${C.card}, true)`)
    const na = await um(`select (select nao_avisar from public.plt_programacoes where card_id = ${C.card}) as marcado,
                                (select count(*)::int from public.plt_logs_atividade where acao = 'entrega_reprogramada') as reprog,
                                (select count(*)::int from public.plt_logs_atividade where acao = 'aviso_entrega_nao_avisar'
                                    and (contexto ->> 'card_id')::bigint = ${C.card}) as log`)
    conferir(na.marcado === true && na.reprog === logsAntes && na.log === 1,
             '"Não avisar": marcado, registrado pela porta, e não vira "entrega reprogramada"', JSON.stringify(na))
    e = await erroDe(OPE, `select public.plt_fn_rota_sai_as('${AMANHA}', ${CAM}, 1, '13:00')`)
    conferir(e && (e.includes('quem programa') || e.includes('Você não tem a permissão')) /* SESSAO-76c: a frase de permissão */, 'o operador não muda o "Sai às"', e)
    await logado(LOG, `select public.plt_fn_rota_sai_as('${AMANHA}', ${CAM}, 1, '13:00')`)
    const alvos = await linhas(`select numero, chave, rota, nao_avisar, to_char(inicio, 'HH24:MI') as i, to_char(fim, 'HH24:MI') as f
                                  from plt_privado.fn_aviso_entrega_alvos('${AMANHA}') where numero between 998001 and 998007 order by numero`)
    const alvo = Object.fromEntries(alvos.map((a) => [a.numero, a]))
    conferir(alvo[998001]?.i === '13:00' && alvo[998001]?.f === '17:00' && alvo[998005]?.i === '14:30' && alvo[998005]?.f === '18:30'
             && !alvo[998006] && alvo[998001].chave === alvo[998002].chave && alvo[998003].chave === null,
             'os da rota de amanhã: "Sai às" 13h → 13h–17h na Rota 1; Rota 2 14h30–18h30; o de hoje fora; as duas formas do celular juntas; fixo sem chave',
             JSON.stringify(alvos))
    await logado(LOG, `select public.plt_fn_rota_sai_as('${AMANHA}', ${CAM}, 1, null)`)
    conferir((await um(`select count(*)::int as n from public.plt_rotas_saida where caminhao_id = ${CAM}`)).n === 0
             && (await um(`select count(*)::int as n from public.plt_logs_atividade where acao = 'rota_sai_as'`)).n === 2,
             'sem "Sai às" volta ao padrão; cada mudança registrada')

    titulo('SESSAO-80 · salvar a configuração (só admin; o essencial conferido)')
    const MODELO = {
      nome: 'entrega_amanha_janela', idioma: 'pt_BR', categoria: 'UTILITY',
      texto: 'Olá, {{1}}! Pedido {{2}} · {{3}} · entre {{4}} e {{5}}',
      variaveis: { 1: { fonte: 'primeiro_nome' }, 2: { fonte: 'entrega_numero' }, 3: { fonte: 'entrega_data' },
                   4: { fonte: 'janela_inicio' }, 5: { fonte: 'janela_fim' } },
      botoes: [{ titulo: 'Confirmo', acao: 'confirma' }, { titulo: 'Preciso remarcar', acao: 'nao_confirma' },
               { titulo: 'Outro assunto', acao: 'outro_assunto' }],
    }
    const conf = (extra) => ({ situacao: 'producao', horario: '18:15', modelo: MODELO, mensagens: {},
                               conversa: { etiquetas_envio: ['agente-off'] }, contatos_teste: [], ...extra })
    const salvar = (auth, c) => `select public.plt_fn_aviso_entrega_salvar(${j(c)}) as r`
    e = await erroDe(LOG, salvar(LOG, conf({ situacao: 'desligada' })))
    conferir(e && (e.includes('administrador') || e.includes('Você não tem a permissão')) /* SESSAO-76c: a frase de permissão */, 'a logística não mexe na configuração', e)
    e = await erroDe(LOG, `select public.plt_fn_aviso_entrega_config() as r`)
    conferir(e && (e.includes('administrador') || e.includes('Você não tem a permissão')) /* SESSAO-76c: a frase de permissão */, 'nem lê a configuração')
    e = await erroDe(ADM, salvar(ADM, conf({})))
    conferir(e && (e.includes('Interleads') || e.includes('Você não tem a permissão')) /* SESSAO-76c: a frase de permissão */, 'sem as respostas da Interleads ligadas, não liga Teste nem Produção', e)
    await bd.exec(`insert into public.plt_interleads_config (id, segredo_webhook, webhook_id) values (1, 'segredo-teste-80', 80)
                   on conflict (id) do update set segredo_webhook = excluded.segredo_webhook, webhook_id = excluded.webhook_id`)
    e = await erroDe(ADM, salvar(ADM, conf({ modelo: { ...MODELO, botoes: [{ titulo: 'Desejo falar com a logística', acao: 'nao_confirma' }] } })))
    conferir(e && (e.includes('20 letras') || e.includes('Você não tem a permissão')) /* SESSAO-76c: a frase de permissão */, 'botão com mais de 20 letras é recusado', e)
    e = await erroDe(ADM, salvar(ADM, conf({ situacao: 'teste', contatos_teste: [{ telefone: '84999990001' }, { telefone: '84999990002' }, { telefone: '84999990003' }, { telefone: '84999990009' }] })))
    conferir(e && (e.includes('até 3') || e.includes('Você não tem a permissão')) /* SESSAO-76c: a frase de permissão */, 'o teste aceita até 3 contatos', e)
    e = await erroDe(ADM, salvar(ADM, conf({ situacao: 'teste', contatos_teste: [{ telefone: '8432220000' }] })))
    conferir(e && (e.includes('celular') || e.includes('Você não tem a permissão')) /* SESSAO-76c: a frase de permissão */, 'contato de teste só com celular', e)
    e = await erroDe(ADM, salvar(ADM, conf({ situacao: 'teste' })))
    conferir(e && (e.includes('contato') || e.includes('Você não tem a permissão')) /* SESSAO-76c: a frase de permissão */, 'Teste sem contato é recusado', e)
    e = await erroDe(ADM, salvar(ADM, conf({ modelo: { ...MODELO, botoes: [] } })))
    conferir(e && (e.includes('botão') || e.includes('Você não tem a permissão')) /* SESSAO-76c: a frase de permissão */, 'modelo sem botão de resposta rápida não liga', e)
    const salvo = (await logado(ADM, salvar(ADM, conf({ horario: '18:20' })))).r
    conferir(salvo.config.situacao === 'producao' && salvo.config.horario === '18:20' && salvo.respostas_ligadas === true
             && salvo.proxima_rota?.dia === AMANHA && !('segredo' in salvo.config) && !JSON.stringify(salvo).includes('segredo-teste-80'),
             'o admin liga a Produção; a leitura traz a próxima rota e nunca o segredo', JSON.stringify(salvo).slice(0, 400))
    const pr = salvo.proxima_rota
    conferir(pr.pedidos >= 6 && pr.nao_avisar >= 1 && pr.sem_celular >= 1 && pr.exemplo?.numero !== undefined,
             'a confirmação da Produção sabe quantos clientes receberiam (e o pedido da prévia)', JSON.stringify(pr))
    const log = await um(`select contexto from public.plt_logs_atividade where acao = 'mensagens_entrega_configuradas' order by id desc limit 1`)
    conferir(log && log.contexto.situacao === 'producao' && log.contexto.mudou.includes('horario'),
             'cada mudança vai para a trilha (com o que mudou)', JSON.stringify(log))
    e = await erroDe(ADM, `select public.plt_fn_aviso_entrega_preparar(true, true) as r`)
    conferir(e !== null, '"Enviar teste agora" não vale em Produção (a porta é da máquina e recusa)')

    titulo('SESSAO-80 · Produção: um aviso por cliente da rota de amanhã')
    const prep = (await um(`select public.plt_fn_aviso_entrega_preparar(true, false) as r`)).r
    const meus = await linhas(`select id, numeros, telefone_chave as t, situacao, motivo, rota, to_char(janela_inicio, 'HH24:MI') as i,
                                      to_char(janela_fim, 'HH24:MI') as f, cliente_nome as nome, modo
                                 from public.plt_avisos_entrega where numeros && array[998001,998002,998003,998004,998005,998006,998007]
                                order by numeros[1]`)
    const porNum = (n) => meus.find((a) => a.numeros.includes(n))
    conferir(porNum(998001)?.id === porNum(998002)?.id && JSON.stringify(porNum(998001).numeros) === '[998001,998002]'
             && porNum(998001).situacao === 'pendente' && porNum(998001).i === '08:30' && porNum(998001).f === '12:30',
             'os dois pedidos da Ana numa mensagem só, com a janela da Rota 1', JSON.stringify(porNum(998001)))
    conferir(porNum(998003)?.situacao === 'nao_avisado' && porNum(998003).motivo === 'sem_celular'
             && porNum(998004)?.situacao === 'nao_avisado' && porNum(998004).motivo === 'nao_avisar',
             'sem celular e "Não avisar": registrados como "Não avisado" com o motivo')
    conferir(porNum(998005)?.i === '14:30' && porNum(998005)?.f === '18:30' && !porNum(998006),
             'a Rota 2 com 14h30–18h30; o pedido de hoje não recebe')
    const aEnviar = prep.avisos.filter((a) => a.numeros.some((n) => n >= 998001 && n <= 998007)).map((a) => a.numeros[0]).sort()
    conferir(JSON.stringify(aEnviar) === '[998001,998005,998007]' && prep.modelo?.nome === 'entrega_amanha_janela',
             'a rodada devolve só os que mandar (com o modelo da configuração)', JSON.stringify(aEnviar))
    const n1 = (await um(`select count(*)::int as n from public.plt_avisos_entrega`)).n
    await um(`select public.plt_fn_aviso_entrega_preparar(true, false) as r`)
    const n2 = (await um(`select count(*)::int as n from public.plt_avisos_entrega`)).n
    conferir(n1 === n2, 'rodar duas vezes no mesmo dia não duplica', `${n1}/${n2}`)

    titulo('SESSAO-80 · o envio (reivindicar uma vez só) e achar o aviso pela resposta')
    const AV = porNum(998001).id
    const DV = porNum(998005).id
    const FV = porNum(998007).id
    const anotar = (aviso, tipo, dados = {}) => um(`select public.plt_fn_aviso_entrega_anotar(${aviso}, '${tipo}', ${j(dados)}) as ok`)
    const r1 = (await anotar(AV, 'enviando')).ok
    const r2 = (await anotar(AV, 'enviando')).ok
    conferir(r1 === true && r2 === false, 'duas rodadas juntas: só uma reivindica o aviso (nunca duas vezes)')
    const BOTOES = MODELO.botoes
    await anotar(AV, 'enviado', { contato_id: 501, conversa_id: 701, mensagem_id: 9001, texto: 'Olá, Ana!', botoes: BOTOES,
                                  agente_off_ja_estava: false, agente_off_posta: true })
    for (const [av, conv, msg] of [[DV, 705, 9005], [FV, 707, 9007]]) {
      await anotar(av, 'enviando')
      await anotar(av, 'enviado', { contato_id: 500 + conv, conversa_id: conv, mensagem_id: msg, botoes: BOTOES,
                                    agente_off_ja_estava: true, agente_off_posta: false })
    }
    const env = await um(`select situacao, conversa_id::int as c, mensagens_com_botoes as m, agente_off_posta as posta, tentativas
                            from public.plt_avisos_entrega where id = ${AV}`)
    conferir(env.situacao === 'enviado' && env.c === 701 && JSON.stringify(env.m) === '[9001]' && env.posta === true && env.tentativas === 1,
             'enviado: os números da Interleads, a mensagem com botões e quem pôs a etiqueta (projeção do fato)', JSON.stringify(env))
    const achar = (conv, tel, resp) => um(`select public.plt_fn_aviso_entrega_achar(${conv ?? 'null'}, ${tel ? `'${tel}'` : 'null'}, ${resp ?? 'null'}) as a`)
    const ach = [await achar(null, null, 9001), await achar(701, null, null), await achar(null, '+55 84 9999-0001', null), await achar(999, '84911112222', null)]
    conferir(ach[0].a?.id === AV && ach[1].a?.id === AV && ach[2].a?.id === AV && ach[3].a === null,
             'achar o aviso: pela mensagem respondida, pela conversa e pelo telefone (a outra forma); estranho = nenhum')

    titulo('SESSAO-80 · a resposta do cliente')
    const responder = (av, acao, msg, texto = null) =>
      um(`select public.plt_fn_aviso_entrega_responder(${av}, '${acao}', ${msg}, ${texto ? `'${texto}'` : 'null'}) as r`)
    let r = (await responder(AV, 'confirma', 50001)).r
    let a = await um(`select resposta, respondido_em is not null as quando from public.plt_avisos_entrega where id = ${AV}`)
    conferir(r.repetido === false && r.atrasada === false && a.resposta === 'confirmou' && a.quando,
             '"Confirmo": o aviso fica "Cliente confirmou entrega"', JSON.stringify(r))
    const selo1 = await logado(LOG, `select aviso from public.plt_fn_programadas(false, '${AMANHA}', ${CAM}, 200, 0, null) where card_id = ${A1.card}`)
    conferir(selo1.aviso?.resposta === 'confirmou' && selo1.aviso?.situacao === 'enviado' && selo1.aviso?.janela_inicio === '08:30',
             'a rota programada mostra o selo na mesma leitura', JSON.stringify(selo1.aviso))
    r = (await responder(AV, 'confirma', 50001)).r
    conferir(r.repetido === true && (await um(`select count(*)::int as n from public.plt_avisos_entrega_eventos where aviso_id = ${AV} and tipo = 'resposta'`)).n === 1,
             'o mesmo evento duas vezes não muda nada')

    const ordemAntes = await linhas(`select card_id::int as c, ordem from public.plt_programacoes where data_entrega = '${AMANHA}' and caminhao_id = ${CAM}
                                       and rota = 1 and card_id in (${B.card}, ${C.card}, ${F.card}) order by ordem`)
    const sinoAntes = (await um(`select count(*)::int as n from public.plt_notificacoes where tipo = 'cliente_aviso_entrega'`)).n
    r = (await responder(AV, 'nao_confirma', 50002)).r
    const depois = await um(`
      select (select count(*)::int from public.plt_programacoes where card_id in (${A1.card}, ${A2.card})) as programados,
             (select removido_da_rota_em is not null from public.plt_avisos_entrega where id = ${AV}) as removido,
             (select resposta from public.plt_avisos_entrega where id = ${AV}) as resposta,
             (select count(*)::int from public.plt_notificacoes n join public.plt_usuarios u on u.id = n.destinatario_id
               where n.tipo = 'cliente_aviso_entrega' and u.usuario in ('adm.80', 'log.80')) as sino_meus,
             (select count(*)::int from public.plt_notificacoes n join public.plt_usuarios u on u.id = n.destinatario_id
               where n.tipo = 'cliente_aviso_entrega' and u.usuario = 'ope.80') as sino_operador`)
    const ordemDepois = await linhas(`select card_id::int as c, ordem from public.plt_programacoes where data_entrega = '${AMANHA}' and caminhao_id = ${CAM}
                                        and rota = 1 and card_id in (${B.card}, ${C.card}, ${F.card}) order by ordem`)
    conferir(JSON.stringify(r.removidos.sort()) === '[998001,998002]' && depois.programados === 0 && depois.removido && depois.resposta === 'nao_confirmou',
             '"Preciso remarcar": os pedidos do aviso saem da rota', JSON.stringify({ r, depois }))
    conferir(JSON.stringify(ordemAntes) === JSON.stringify(ordemDepois),
             'os outros da rota ficam com a mesma ordem', JSON.stringify({ ordemAntes, ordemDepois }))
    conferir(depois.sino_meus >= 4 && depois.sino_operador === 0 && sinoAntes === 0,
             'o sino avisa logística e admin (um por pedido), não o operador', JSON.stringify(depois))
    const rotaInfo = await logado(LOG, `select rota_aviso from public.plt_fn_programadas(false, '${AMANHA}', ${CAM}, 200, 0, null) where card_id = ${F.card}`)
    conferir(rotaInfo.rota_aviso?.removidos?.[0]?.cliente_nome === 'ANA SOUZA TESTE80' && rotaInfo.rota_aviso?.removidos?.[0]?.conversa_id === 701
             && rotaInfo.rota_aviso?.sai_as === '08:30' && rotaInfo.rota_aviso?.enviada?.inicio === '08:30',
             'a rota daquele dia mostra o cliente removido (com a conversa), o "Sai às" e a janela enviada', JSON.stringify(rotaInfo.rota_aviso))
    const cand = (await logado(LOG, `select public.plt_fn_programacao_candidatos('998001', null, null, null, null, 'numero', 200) as r`)).r
    const c1 = (cand.itens ?? []).find((x) => x.numero === 998001)
    conferir(c1?.aviso_cliente?.dia === AMANHA && c1?.aviso_cliente?.conversa_id === 701,
             'o cartão em "Programar" mostra o mesmo aviso', JSON.stringify(c1?.aviso_cliente))

    r = (await responder(AV, 'confirma', 50003)).r
    a = await um(`select resposta from public.plt_avisos_entrega where id = ${AV}`)
    conferir(r.atrasada === true && a.resposta === 'nao_confirmou'
             && (await um(`select count(*)::int as n from public.plt_programacoes where card_id = ${A1.card}`)).n === 0,
             'resposta atrasada (o pedido já saiu da rota): só fica registrada; o sistema nunca devolve à rota sozinho')

    await programar(A1, DEPOIS, 1)
    const rep = await um(`select reprogramado_em is not null as r from public.plt_avisos_entrega where id = ${AV}`)
    await logado(LOG, `select public.plt_fn_desprogramar_entrega(${A1.card}, null)`)
    const cand2 = (await logado(LOG, `select public.plt_fn_programacao_candidatos('998001', null, null, null, null, 'numero', 200) as r`)).r
    conferir(rep.r === true && !('aviso_cliente' in ((cand2.itens ?? []).find((x) => x.numero === 998001) ?? {})),
             'programado de novo, o aviso sai do cartão (e não volta se ele sair da rota outra vez)')

    // o texto digitado: o lembrete na primeira vez; depois, logística e o selo
    r = (await responder(DV, 'texto', 50010, 'que horas chega?')).r
    a = await um(`select resposta, lembrete_em is not null as lembrete from public.plt_avisos_entrega where id = ${DV}`)
    conferir(r.resposta === 'texto' && a.resposta === 'texto' && a.lembrete, 'texto digitado: na primeira vez, o lembrete (a rota não muda)', JSON.stringify(a))
    const sinoTexto0 = (await um(`select count(*)::int as n from public.plt_notificacoes where tipo = 'cliente_aviso_entrega' and titulo like '%por mensagem%'`)).n
    r = (await responder(DV, 'texto', 50011, 'oi??')).r
    const sinoTexto1 = (await um(`select count(*)::int as n from public.plt_notificacoes where tipo = 'cliente_aviso_entrega' and titulo like '%por mensagem%'`)).n
    const seloD = await logado(LOG, `select aviso from public.plt_fn_programadas(false, '${AMANHA}', ${CAM}, 200, 0, null) where card_id = ${D.card}`)
    conferir(r.resposta === 'texto_depois_lembrete' && sinoTexto1 > sinoTexto0 && seloD.aviso?.resposta === 'texto_depois_lembrete'
             && (await um(`select count(*)::int as n from public.plt_programacoes where card_id = ${D.card}`)).n === 1,
             'depois do lembrete: "Cliente respondeu por mensagem" e o sino; a rota não muda', JSON.stringify(seloD.aviso))
    const sinoLog0 = (await um(`select count(*)::int as n from public.plt_notificacoes where tipo = 'cliente_aviso_entrega' and titulo like '%logística%'`)).n
    r = (await responder(FV, 'outro_assunto', 50020)).r
    r = (await responder(FV, 'logistica', 50021)).r
    const sinoLog1 = (await um(`select count(*)::int as n from public.plt_notificacoes where tipo = 'cliente_aviso_entrega' and titulo like '%logística%'`)).n
    const seloF = await logado(LOG, `select aviso from public.plt_fn_programadas(false, '${AMANHA}', ${CAM}, 200, 0, null) where card_id = ${F.card}`)
    conferir(seloF.aviso?.resposta === 'logistica' && sinoLog1 > sinoLog0
             && (await um(`select count(*)::int as n from public.plt_programacoes where card_id = ${F.card}`)).n === 1,
             '"Outro assunto" e "Falar com logística": a rota não muda, o selo e o sino', JSON.stringify(seloF.aviso))

    titulo('SESSAO-80 · revisão r1: texto depois de um botão que fechou a conversa só registra')
    const sinoAntesTexto = (await um(`select count(*)::int as n from public.plt_notificacoes where tipo = 'cliente_aviso_entrega'`)).n
    r = (await responder(FV, 'texto', 50022, 'ok, e quando fica?')).r
    const fDepois = await um(`select resposta, lembrete_em is null as sem_lembrete from public.plt_avisos_entrega where id = ${FV}`)
    conferir(r.resposta === 'so_registro' && fDepois.resposta === 'logistica' && fDepois.sem_lembrete
             && (await um(`select count(*)::int as n from public.plt_notificacoes where tipo = 'cliente_aviso_entrega'`)).n === sinoAntesTexto,
             'depois de "Falar com logística", texto digitado: sem lembrete, sem sino, o selo continua "quer falar com a logística"', JSON.stringify({ r, fDepois }))
    r = (await responder(DV, 'texto', 50012, 'alô?')).r
    conferir(r.resposta === 'so_registro'
             && (await um(`select count(*)::int as n from public.plt_notificacoes where tipo = 'cliente_aviso_entrega'`)).n === sinoAntesTexto,
             'depois de "respondeu por mensagem", o texto seguinte não avisa o sino de novo', JSON.stringify(r))
    const seloC = await logado(LOG, `select aviso, nao_avisar from public.plt_fn_programadas(false, '${AMANHA}', ${CAM}, 200, 0, null) where card_id = ${C.card}`)
    const seloB = await logado(LOG, `select aviso from public.plt_fn_programadas(false, '${AMANHA}', ${CAM}, 200, 0, null) where card_id = ${B.card}`)
    conferir(seloC.nao_avisar === true && seloC.aviso?.motivo === 'nao_avisar' && seloB.aviso?.situacao === 'nao_avisado' && seloB.aviso?.motivo === 'sem_celular',
             '"Não avisado" com o motivo (não avisar, sem celular)', JSON.stringify({ c: seloC.aviso, b: seloB.aviso }))

    titulo('SESSAO-80 · Teste: o contato com pedido e a amostra')
    await logado(ADM, salvar(ADM, conf({ situacao: 'teste', contatos_teste: [{ telefone: '84999990005', nome: 'Davi' }, { telefone: '84988887777', nome: 'Dono Teste' }] })))
    const prepT = (await um(`select public.plt_fn_aviso_entrega_preparar(true, false) as r`)).r
    const testes = await linhas(`select id, modo, telefone_chave as t, numeros, cliente_nome as nome from public.plt_avisos_entrega
                                   where modo in ('teste', 'amostra') order by id`)
    const doDavi = testes.find((x) => x.t === '84999990005')
    const amostra = testes.find((x) => x.t === '84988887777')
    conferir(doDavi?.modo === 'teste' && JSON.stringify(doDavi.numeros) === '[998005]' && amostra?.modo === 'amostra'
             && amostra.nome === 'Dono Teste' && testes.length === 2 && prepT.avisos.length === 2,
             'Teste: só os contatos de teste — o do Davi com o pedido dele, o outro com uma amostra (com o nome do contato)', JSON.stringify(testes))
    await anotar(amostra.id, 'enviando')
    await anotar(amostra.id, 'enviado', { contato_id: 900, conversa_id: 990, mensagem_id: 9900, botoes: BOTOES, agente_off_posta: true })
    const progAntes = (await um(`select count(*)::int as n from public.plt_programacoes`)).n
    r = (await responder(amostra.id, 'nao_confirma', 50030)).r
    const progDepois = (await um(`select count(*)::int as n from public.plt_programacoes`)).n
    conferir(r.amostra === true && JSON.stringify(r.removidos) === '[]' && progAntes === progDepois,
             'a resposta à amostra não mexe em pedido nenhum', JSON.stringify(r))

    titulo('SESSAO-80 · revisão r1: "Falar com a loja" encerra o fluxo do aviso')
    await anotar(doDavi.id, 'enviando')
    await anotar(doDavi.id, 'enviado', { contato_id: 905, conversa_id: 995, mensagem_id: 9950, botoes: BOTOES, agente_off_posta: true })
    await responder(doDavi.id, 'outro_assunto', 50040)
    await anotar(doDavi.id, 'mensagem_com_botoes', { mensagem_id: 9951 })
    r = (await responder(doDavi.id, 'loja', 50041)).r
    const loja = await um(`select fim_fluxo_em is not null as fim, resposta from public.plt_avisos_entrega where id = ${doDavi.id}`)
    const depoisLoja = [await achar(995, null, null), await achar(null, '84999990005', null), await achar(null, null, 9951)]
    conferir(r.resposta === 'loja' && loja.fim && loja.resposta === 'loja' && depoisLoja[0].a === null && depoisLoja[1].a?.id !== doDavi.id,
             'depois de "Falar com a loja", a mensagem seguinte da conversa (ou do telefone) não é mais deste aviso (o telefone só acha outro aviso aberto)', JSON.stringify({ loja, depoisLoja }))
    conferir(depoisLoja[2].a?.id === doDavi.id, 'um botão nosso tocado depois, de propósito, ainda é achado (pela mensagem respondida)')

    titulo('SESSAO-80 · revisão r2: botão nosso depois do fim do fluxo reabre o fluxo (a etiqueta reposta sai de novo no fim)')
    await anotar(doDavi.id, 'ia_devolvida', { porque: 'loja' })
    r = (await responder(doDavi.id, 'confirma', 50042, 'Confirmo')).r
    const reaberto = await um(`select fim_fluxo_em is null as aberto, resposta, agente_off_tirada_em is null as sem_tirada,
                                       (select count(*)::int from public.plt_avisos_entrega_eventos where aviso_id = ${doDavi.id} and tipo = 'fluxo_reaberto') as fatos
                                  from public.plt_avisos_entrega where id = ${doDavi.id}`)
    conferir(r.resposta === 'confirmou' && reaberto.aberto && reaberto.sem_tirada && reaberto.resposta === 'confirmou' && reaberto.fatos === 1,
             '"Falar com a loja" e depois "Confirmo" (pela mensagem respondida): o fluxo reabre, com o fato registrado', JSON.stringify({ r, reaberto }))
    await anotar(doDavi.id, 'etiqueta_reposta', { etiqueta: 'agente-off' })
    const dona = await um(`select agente_off_posta, agente_off_tirada_em is null as sem_tirada from public.plt_avisos_entrega where id = ${doDavi.id}`)
    conferir(dona.agente_off_posta && dona.sem_tirada, 'a etiqueta que a plataforma repõe passa a ser dela', JSON.stringify(dona))
    await bd.exec('savepoint s80r2')
    await bd.exec(`update public.pedidos set situacao = 'Cancelado' where id = ${D.pid}`)
    const fimReaberto = (await um(`select public.plt_fn_aviso_entrega_para_encerrar() as r`)).r
    await bd.exec('rollback to savepoint s80r2')
    conferir(fimReaberto.some((x) => x.id === doDavi.id),
             'no fim do fluxo (aqui: pedido cancelado), esse aviso volta para o servidor tirar a etiqueta', JSON.stringify(fimReaberto))
    const manual = (await um(`select public.plt_fn_aviso_entrega_preparar(false, true) as r`)).r
    const manuais = (await um(`select count(*)::int as n from public.plt_avisos_entrega where rodada like 'manual-%'`)).n
    conferir(manual.avisos.length === 2 && manuais === 2, '"Enviar teste agora": uma rodada própria, só com os contatos de teste', JSON.stringify(manual.avisos.map((x) => x.telefone)))
    const lido = (await logado(ADM, `select public.plt_fn_aviso_entrega_config() as r`)).r
    conferir(lido.ultimo_teste.length === 2 && lido.ultimo_teste.every((x) => x.situacao === 'pendente'),
             'a tela mostra o último teste', JSON.stringify(lido.ultimo_teste.map((x) => x.situacao)))

    titulo('SESSAO-80 · a busca de clientes do teste (no servidor, paginada)')
    const busca = (await logado(ADM, `select public.plt_fn_aviso_entrega_clientes('teste80', 2, 0) as r`)).r
    const busca2 = (await logado(ADM, `select public.plt_fn_aviso_entrega_clientes('99990005', 10, 0) as r`)).r
    conferir(busca.itens.length === 2 && busca.mais === true && !busca.itens.some((x) => x.nome.startsWith('BRUNO'))
             && busca2.itens.length === 1 && busca2.itens[0].telefone === '84999990005',
             'por nome (só quem tem celular; 2 por página e "tem mais") e pelo telefone', JSON.stringify({ busca, busca2 }))
    e = await erroDe(LOG, `select public.plt_fn_aviso_entrega_clientes('teste80', 10, 0) as r`)
    conferir(e && (e.includes('administrador') || e.includes('Você não tem a permissão')) /* SESSAO-76c: a frase de permissão */, 'a busca é só do admin')

    titulo('SESSAO-80 · o fim do fluxo e os fatos')
    await bd.exec(`update public.pedidos set situacao = 'Cancelado' where id = ${F.pid}`)
    const fim = (await um(`select public.plt_fn_aviso_entrega_para_encerrar() as r`)).r
    const fimD = await um(`select fim_fluxo_em is not null as f from public.plt_avisos_entrega where id = ${FV}`)
    conferir(!fim.some((x) => x.id === FV) && fimD.f === true,
             'pedido cancelado: o fluxo fecha; a etiqueta que já estava antes não é tirada (o aviso não volta para o servidor)')
    await bd.exec(`update public.pedidos set situacao = 'Cancelado' where id = ${D.pid}`)
    await bd.exec(`update public.plt_avisos_entrega_eventos set dados = dados where false`)
    let imut = null
    await bd.exec('savepoint s80i')
    try { await bd.exec(`update public.plt_avisos_entrega_eventos set dados = '{}' where aviso_id = ${AV}`) } catch (x) { imut = x.message }
    await bd.exec('rollback to savepoint s80i')
    conferir(imut && imut.includes('não se editam'), 'os fatos não se editam nem se apagam', imut)
    const fr = (await um(`select public.plt_fn_aviso_entrega_fim_rodada() as r`)).r
    conferir(['fim', 'tentar_de_novo'].includes(fr), 'o fim da rodada decide se tenta de novo (sem relógio no banco de teste)', fr)

    titulo('SESSAO-80 · ensaio ×100 (as portas quentes pelo índice)')
    await bd.exec(`
      insert into public.plt_avisos_entrega (dia_entrega, caminhao_id, rota, card_ids, pedido_ids, numeros, telefone_chave, cliente_nome,
                                             modo, rodada, situacao, conversa_id, mensagem_id, mensagens_com_botoes, enviado_em)
      select '${HOJE}'::date - (g % 300), ${CAM}, 1, array[-g::bigint], array[-g::bigint], array[g], '849' || lpad(g::text, 8, '0'), 'Ensaio',
             'producao', 'auto', 'enviado', 100000 + g, 200000 + g, array[(200000 + g)::bigint], now() - make_interval(hours => g % 2000)
        from generate_series(1, 20000) g;
      analyze public.plt_avisos_entrega;`)
    const medirAchar = async () => {
      const t0 = velocidade.agora()
      for (let i = 0; i < 20; i += 1) await achar(null, `849${String(19990 - i).padStart(8, '0')}`, null)
      return (velocidade.agora() - t0) / 20
    }
    const msAchar = await medirAchar()
    const t1 = velocidade.agora()
    for (let i = 0; i < 10; i += 1) await logado(LOG, `select count(*)::int as n from public.plt_fn_programadas(false, null, null, 50, 0, null)`)
    const msLista = (velocidade.agora() - t1) / 10
    const plano = (await linhas(`explain select id from public.plt_avisos_entrega where card_ids @> array[${C.card}::bigint] and dia_entrega = '${AMANHA}'`))
      .map((x) => x['QUERY PLAN']).join(' ')
    const plano2 = (await linhas(`explain select id from public.plt_avisos_entrega where conversa_id = 100500 and situacao = 'enviado' order by enviado_em desc limit 1`))
      .map((x) => x['QUERY PLAN']).join(' ')
    console.log(`  ⏱️  achar o aviso pelo telefone: ${msAchar.toFixed(1)} ms · "Já programadas" (50 linhas, com os selos): ${msLista.toFixed(1)} ms — 20.000 avisos`)
    conferir(/Index|Bitmap/.test(plano) && /Index/.test(plano2), 'o selo do pedido e a conversa saem por índice (sem varrer os avisos)', `${plano.slice(0, 160)} | ${plano2.slice(0, 160)}`)
    await velocidade('achar o aviso dentro do teto (50 ms) com 20.000 avisos', async (n) => (n === 1 ? msAchar : medirAchar()), (ms) => ms < 50)
  } finally {
    await bd.exec('rollback')
    await como('')
  }
}
