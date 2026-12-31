/**
 * SESSAO-91 · "Não avisar" só com motivo.
 *
 * Prova, numa transação desfeita no fim (nada fica):
 *   1. a atualização roda duas vezes; a marca antiga (sem motivo) continua de pé
 *      depois dela e nenhuma linha da programação muda; as duas portas são de
 *      quem está logado (nunca do visitante); a regra nova não é de ninguém;
 *   2. a porta recusa marcar sem motivo, com código inválido, "Outro" sem texto,
 *      com menos de 5 ou mais de 300 letras; a porta antiga não marca mais;
 *      quem não programa não marca;
 *   3. marcar com motivo grava o código, quem e quando, registra na Auditoria com
 *      o motivo e não vira "entrega reprogramada"; o selo traz o motivo, quem e
 *      quando; a marca antiga mostra o selo sem motivo;
 *   4. trocar o motivo (e informar o da marca antiga) registra o antes e o
 *      depois; o mesmo motivo de novo não registra nada;
 *   5. desmarcar não pede motivo, limpa tudo e registra (as duas portas);
 *   6. a rodada da véspera: o "Não avisado" do pedido marcado leva o motivo (no
 *      aviso e no fato); a marca antiga vai sem motivo; o selo mostra o motivo;
 *   7. a gravação direta fora das regras é recusada pelo banco;
 *   8. a porta tem o filtro do modo espião (a varredura de escrita prova o resto).
 */
import { readFile } from 'node:fs/promises'
import path from 'node:path'

const MINHA = '20261223210000_plt_91_nao_avisar_motivo.sql'

export default async function blocoNaoAvisarComMotivo({ bd, conferir, velocidade, titulo, MIGRATIONS }) {
  const sql91 = await readFile(path.join(MIGRATIONS, MINHA), 'utf8')
  titulo('SESSAO-91 · a atualização reaplica por cima (os blocos de cima reaplicaram as antigas — E-81)')
  await bd.exec(sql91)
  await bd.exec(sql91)
  conferir(true, 'a atualização roda duas vezes seguidas sem erro')

  const um = async (q) => (await bd.query(q)).rows[0]
  const linhas = async (q) => (await bd.query(q)).rows
  const como = (auth) => bd.exec(`select set_config('request.jwt.claim.sub', '${auth ?? ''}', false)`)
  const j = (o) => `'${JSON.stringify(o).replace(/'/g, "''")}'::jsonb`
  let sp = 0
  const logado = async (auth, q, papel = null) => {
    const nome = `l91_${sp++}`
    await bd.exec(`savepoint ${nome}`)
    try {
      await como(auth)
      if (papel) await bd.exec(`set local role ${papel}`)
      const r = await bd.query(q)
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
  const erroDe = async (auth, q, papel = null) => {
    try {
      await logado(auth, q, papel)
      return null
    } catch (e) {
      return e.message
    }
  }

  titulo('SESSAO-91 · as portas e a regra nova')
  const portas = await linhas(`
    select p.oid::regprocedure::text as assinatura,
           has_function_privilege('authenticated', p.oid, 'execute') as logado,
           has_function_privilege('anon', p.oid, 'execute') as anonimo,
           p.prosrc as corpo
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and p.proname = 'plt_fn_programacao_nao_avisar' order by 1`)
  conferir(portas.length === 2 && portas.every((p) => p.logado && !p.anonimo),
           'as duas portas (a nova, com o motivo, e a antiga, que só desmarca) são de quem está logado, nunca do visitante',
           JSON.stringify(portas.map((p) => [p.assinatura, p.logado, p.anonimo])))
  const nova = portas.find((p) => p.assinatura.includes('text'))
  conferir(!!nova && /fn_pode\('rotas\.programacao\.programar'\)/.test(nova.corpo) && /fn_espiao_atual/.test(nova.corpo),
           'a porta nova pergunta a mesma permissão de hoje e tem o filtro do modo espião')
  const regra = await um(`select has_function_privilege('authenticated', 'plt_privado.fn_nao_avisar_rotulo(text, text)', 'execute') as logado,
                                 has_function_privilege('anon', 'plt_privado.fn_nao_avisar_rotulo(text, text)', 'execute') as anonimo`)
  conferir(!regra.logado && !regra.anonimo, 'a regra do rótulo do motivo não é de ninguém de fora')
  const rot = await um(`select plt_privado.fn_nao_avisar_rotulo('cliente_pediu', null) as a, plt_privado.fn_nao_avisar_rotulo('ja_combinado', null) as b,
                               plt_privado.fn_nao_avisar_rotulo('sem_whatsapp', null) as c, plt_privado.fn_nao_avisar_rotulo('outro', ' Mudou de casa ') as d,
                               plt_privado.fn_nao_avisar_rotulo(null, null) as e`)
  conferir(rot.a === 'Cliente pediu para não receber mensagem' && rot.b === 'Entrega já combinada direto com o cliente'
           && rot.c === 'Número sem WhatsApp ou errado' && rot.d === 'Outro: Mudou de casa' && rot.e === 'motivo não informado',
           'os motivos em língua de gente', JSON.stringify(rot))

  await bd.exec('begin')
  try {
    const ADM = '00000000-0000-0000-0000-0000000091a1'
    const LOG = '00000000-0000-0000-0000-0000000091a2'
    const OPE = '00000000-0000-0000-0000-0000000091a4'
    // as pessoas pelo cargo (o modelo de permissões de hoje — como a prova da 86)
    const cargo = async (chave) => Number((await um(`select id from public.plt_cargos where tipo = 'cargo' and chave = '${chave}'`)).id)
    const cargoSoVer = Number((await um(`insert into public.plt_cargos (nome, nivel, area, permissoes)
                                          values ('Só vê a Programação 91', 'operador', 'rotas', array['rotas.programacao.ver']) returning id`)).id)
    // (o update depois do insert recalcula as permissões, como na prova da 86: na bateria inteira,
    //  com as atualizações antigas reaplicadas, só o insert não basta)
    const pessoa = async (auth, nome, usuario, cargoId, nivel, n, extra = []) => {
      await bd.exec(`insert into public.plt_usuarios (nome, email, cpf, usuario, auth_user_id, cargo_id, nivel, senha_padrao)
               values ('${nome}', '${usuario}@s91.teste', '9199000000${n}', '${usuario}', '${auth}', ${cargoId}, '${nivel}', false)`)
      await bd.exec(`update public.plt_usuarios set cargo_id = ${cargoId}, nivel = '${nivel}', permissoes_extra = array[${extra.map((x) => `'${x}'`).join(', ')}]::text[], permissoes_tiradas = '{}'
                     where auth_user_id = '${auth}'`)
    }
    await pessoa(ADM, 'Admin 91', 'admin91', await cargo('admin'), 'admin', 1)
    await pessoa(LOG, 'Logística 91', 'logistica91', await cargo('adm_logistica'), 'administrativo', 2, ['rotas.programacao.programar'])
    await pessoa(OPE, 'Operador 91', 'operador91', cargoSoVer, 'operador', 4)
    await bd.exec(`
      update public.plt_setores set qualidade_envio_tipos = '{}', qualidade_recebimento_tipos = '{}'
       where codigo in ('aguardo', 'rotas', 'devolucao', 'pcp');
      insert into public.produtos (tiny_id, codigo, descricao, classe, situacao, unidade)
        values (9910001, 'SX91A', 'Mesa Teste 91', 'F', 'A', 'un') on conflict (tiny_id) do nothing;
      insert into public.plt_caminhoes (nome, placa) values ('Baú 91', 'TST9191');`)
    const id = async (q) => Number((await um(q)).id)
    const AGU = await id(`select id from public.plt_setores where codigo = 'aguardo'`)
    const CAM = await id(`select id from public.plt_caminhoes where placa = 'TST9191'`)
    const HOJE = (await um(`select ((now() at time zone 'America/Fortaleza')::date)::text as d`)).d
    const AMANHA = (await um(`select ('${HOJE}'::date + 1)::text as d`)).d
    const brasil = (iso) => iso.split('-').reverse().join('/')
    const pedido = (numero, nome, fone) => ({
      id: String(9190000 + (numero % 1000)), numero: String(numero), data_pedido: brasil(HOJE), data_prevista: brasil(AMANHA),
      situacao: 'Preparando envio', total_produtos: '500.00', total_pedido: '500.00', valor_frete: '0.00',
      forma_pagamento: 'pix', meio_pagamento: '', forma_envio: 'X', parcelas: [], marcadores: [],
      obs: '', obs_interna: '', nome_vendedor: 'Vendedora 91', codigo_rastreamento: '', url_rastreamento: '',
      nome_transportador: 'Entrega própria',
      cliente: { codigo: '', nome, nome_fantasia: '', tipo_pessoa: 'F', cpf_cnpj: '', ie: '', rg: '',
                 endereco: 'Rua das Dunas', numero: '91', complemento: '', bairro: 'Ponta Negra', cep: '59090-910', cidade: 'Natal',
                 uf: 'RN', fone, email: '' },
      itens: [{ item: { id_produto: '', codigo: 'SX91A', descricao: 'Mesa Teste 91', unidade: 'UN', quantidade: '1.00', valor_unitario: '100.00' } }],
    })
    const novo = async (numero, nome, fone) => {
      const pid = (await um(`select public.fn_upsert_pedido(p => ${j(pedido(numero, nome, fone))}, p_tipo => 'inclusao_pedido', p_tiny_id => ${9190000 + (numero % 1000)}, p_origem => 'webhook')::int as id`)).id
      await bd.exec('set constraints plt_pedidos_zz_itens immediate; set constraints plt_pedidos_zz_itens deferred')
      const card = await id(`select id from public.plt_cards where pedido_id = ${pid} and tipo = 'pedido'`)
      await bd.exec(`
        insert into public.plt_cards (tipo, pedido_id, card_pai_id, item_seq, item_codigo, item_descricao, indice_unidade, total_unidades)
          values ('unidade', ${pid}, ${card}, 1, 'SX91A', 'Mesa Teste 91', 1, 1);
        insert into public.plt_eventos (card_id, tipo, setor_destino_id, origem)
          values ((select max(id) from public.plt_cards where tipo = 'unidade'), 'card_criado', ${AGU}, 'api');`)
      await logado(LOG, `select public.plt_fn_programar_entrega(${card}, '${AMANHA}', ${CAM}, 1, null)`)
      return { pid, card, numero }
    }
    // Gil: a marca antiga (como os 12 de 23/12, sem motivo); Hana, Igor, Júlia, Kaio: sem marca
    const G = await novo(991001, 'GIL ANTIGO TESTE91', '84999991001')
    const H = await novo(991002, 'HANA LIMA TESTE91', '84999991002')
    const I = await novo(991003, 'IGOR MELO TESTE91', '84999991003')
    const J = await novo(991004, 'JULIA DIAS TESTE91', '84999991004')
    const K = await novo(991005, 'KAIO NUNES TESTE91', '84999991005')
    // a marca antiga, gravada como a porta de antes gravava (só o "sim")
    await bd.exec(`update public.plt_programacoes set nao_avisar = true where card_id = ${G.card}`)
    const retrato = `select md5(string_agg(x::text, '|' order by x.card_id)) as h, count(*) filter (where x.nao_avisar)::int as marcados
                       from public.plt_programacoes x`
    const antes = await um(retrato)
    await bd.exec(sql91)
    const depois = await um(retrato)
    conferir(antes.h === depois.h && depois.marcados === antes.marcados,
             'rodar a atualização com uma marca antiga: nenhuma linha da programação muda e a marca continua de pé (nenhum desmarcado)',
             JSON.stringify({ antes, depois }))
    const g0 = await um(`select nao_avisar, nao_avisar_motivo, nao_avisar_por from public.plt_programacoes where card_id = ${G.card}`)
    conferir(g0.nao_avisar === true && g0.nao_avisar_motivo === null && g0.nao_avisar_por === null,
             'a marca antiga fica marcada, sem motivo ("motivo não informado")', JSON.stringify(g0))

    titulo('SESSAO-91 · marcar sem motivo é recusado (a trava não está só na tela)')
    const marcar = (card, motivo, texto = null) =>
      `select public.plt_fn_programacao_nao_avisar(${card}, true, ${motivo === null ? 'null' : `'${motivo}'`}::text, ${texto === null ? 'null' : `'${texto.replace(/'/g, "''")}'`}::text)`
    const desmarcar = (card) => `select public.plt_fn_programacao_nao_avisar(${card}, false, null::text, null::text)`
    const recusas = {
      semMotivo: await erroDe(LOG, marcar(H.card, null), 'authenticated'),
      vazio: await erroDe(LOG, marcar(H.card, '  '), 'authenticated'),
      invalido: await erroDe(LOG, marcar(H.card, 'porque_sim'), 'authenticated'),
      outroSemTexto: await erroDe(LOG, marcar(H.card, 'outro'), 'authenticated'),
      outroCurto: await erroDe(LOG, marcar(H.card, 'outro', ' abc '), 'authenticated'),
      outroLongo: await erroDe(LOG, marcar(H.card, 'outro', 'x'.repeat(301)), 'authenticated'),
      antiga: await erroDe(LOG, `select public.plt_fn_programacao_nao_avisar(${H.card}, true)`, 'authenticated'),
      operador: await erroDe(OPE, marcar(H.card, 'cliente_pediu'), 'authenticated'),
      visitante: await erroDe('', marcar(H.card, 'cliente_pediu'), 'anon'),
    }
    conferir(/Escolha o motivo/.test(recusas.semMotivo ?? '') && /Escolha o motivo/.test(recusas.vazio ?? '') && /Escolha o motivo/.test(recusas.invalido ?? ''),
             'sem motivo, com motivo em branco ou com código que não está na lista: recusado', JSON.stringify(recusas))
    conferir(/pelo menos 5 letras/.test(recusas.outroSemTexto ?? '') && /pelo menos 5 letras/.test(recusas.outroCurto ?? '') && /até 300 letras/.test(recusas.outroLongo ?? ''),
             '"Outro" sem texto, com menos de 5 letras (sem contar os espaços) ou com mais de 300: recusado')
    conferir(/Escolha o motivo/.test(recusas.antiga ?? ''), 'a porta antiga (sem motivo) não marca mais')
    conferir(/permissão/.test(recusas.operador ?? '') && !!recusas.visitante, 'quem não programa não marca; o visitante nem chega na porta')
    const h0 = await um(`select nao_avisar from public.plt_programacoes where card_id = ${H.card}`)
    conferir(h0.nao_avisar === false, 'nenhuma das tentativas recusadas marcou o pedido')

    titulo('SESSAO-91 · marcar com motivo')
    const reprog0 = (await um(`select count(*)::int as n from public.plt_logs_atividade where acao = 'entrega_reprogramada'`)).n
    await logado(LOG, marcar(H.card, 'cliente_pediu'), 'authenticated')
    await logado(LOG, marcar(I.card, 'outro', '  Cliente vai buscar na loja  '), 'authenticated')
    await logado(ADM, marcar(J.card, 'sem_whatsapp'), 'authenticated')
    await logado(LOG, marcar(K.card, 'ja_combinado'), 'authenticated')
    const prog = Object.fromEntries((await linhas(`
      select p.card_id, p.nao_avisar, p.nao_avisar_motivo as m, p.nao_avisar_texto as t, u.nome as por, p.nao_avisar_em is not null as em
        from public.plt_programacoes p left join public.plt_usuarios u on u.id = p.nao_avisar_por
       where p.card_id in (${H.card}, ${I.card}, ${J.card}, ${K.card})`)).map((r) => [r.card_id, r]))
    conferir(prog[H.card]?.nao_avisar && prog[H.card].m === 'cliente_pediu' && prog[H.card].t === null && prog[H.card].por === 'Logística 91' && prog[H.card].em
             && prog[I.card]?.m === 'outro' && prog[I.card].t === 'Cliente vai buscar na loja'
             && prog[J.card]?.m === 'sem_whatsapp' && prog[J.card].por === 'Admin 91' && prog[K.card]?.m === 'ja_combinado',
             'marcado com o código, o texto do "Outro" (sem os espaços das pontas), quem marcou e quando', JSON.stringify(prog))
    const logH = await um(`select contexto from public.plt_logs_atividade where acao = 'aviso_entrega_nao_avisar' and (contexto ->> 'card_id')::bigint = ${H.card}`)
    const logI = await um(`select contexto from public.plt_logs_atividade where acao = 'aviso_entrega_nao_avisar' and (contexto ->> 'card_id')::bigint = ${I.card}`)
    conferir(logH?.contexto?.nao_avisar_motivo === 'cliente_pediu' && logH.contexto.motivo_texto === 'Cliente pediu para não receber mensagem'
             && logI?.contexto?.motivo_texto === 'Outro: Cliente vai buscar na loja',
             'a Auditoria registra a marca com o motivo (o código, para contar depois, e o texto)', JSON.stringify([logH, logI]))
    const reprog1 = (await um(`select count(*)::int as n from public.plt_logs_atividade where acao = 'entrega_reprogramada'`)).n
    conferir(reprog1 === reprog0, 'marcar não vira "entrega reprogramada"', `${reprog0}/${reprog1}`)

    titulo('SESSAO-91 · o selo traz o motivo (a configuração em Produção)')
    await bd.exec(`insert into public.plt_interleads_config (id, segredo_webhook, webhook_id) values (1, 'segredo-teste-91', 91)
                   on conflict (id) do update set segredo_webhook = excluded.segredo_webhook, webhook_id = excluded.webhook_id`)
    const MODELO = {
      nome: 'entrega_amanha_janela', idioma: 'pt_BR', categoria: 'UTILITY',
      texto: 'Olá, {{1}}! Pedido {{2}} · {{3}} · entre {{4}} e {{5}}',
      variaveis: { 1: { fonte: 'primeiro_nome' }, 2: { fonte: 'entrega_numero' }, 3: { fonte: 'entrega_data' },
                   4: { fonte: 'janela_inicio' }, 5: { fonte: 'janela_fim' } },
      botoes: [{ titulo: 'Confirmo', acao: 'confirma' }, { titulo: 'Preciso remarcar', acao: 'nao_confirma' },
               { titulo: 'Outro assunto', acao: 'outro_assunto' }],
    }
    await logado(ADM, `select public.plt_fn_aviso_entrega_salvar(${j({ situacao: 'producao', horario: '18:15', modelo: MODELO, mensagens: {},
                                                                        conversa: { etiquetas_envio: ['agente-off'] }, contatos_teste: [] })}) as r`)
    const seloDe = async (card) => (await logado(LOG, `select aviso, nao_avisar from public.plt_fn_programadas(false, '${AMANHA}', ${CAM}, 200, 0, null) where card_id = ${card}`))
    const sH = await seloDe(H.card)
    const sI = await seloDe(I.card)
    const sG = await seloDe(G.card)
    conferir(sH?.nao_avisar === true && sH.aviso?.situacao === 'agendado' && sH.aviso.nao_avisar === true && sH.aviso.nao_avisar_motivo === 'cliente_pediu'
             && sH.aviso.nao_avisar_por === 'Logística 91' && !!sH.aviso.nao_avisar_em && sI.aviso?.nao_avisar_texto === 'Cliente vai buscar na loja',
             'o selo do pedido marcado traz o motivo, o texto do "Outro", quem marcou e quando', JSON.stringify([sH, sI]))
    conferir(sG?.nao_avisar === true && sG.aviso?.nao_avisar === true && !('nao_avisar_motivo' in sG.aviso) && !('nao_avisar_por' in sG.aviso),
             'o selo da marca antiga: marcado, sem motivo (a tela diz "motivo não informado")', JSON.stringify(sG))

    titulo('SESSAO-91 · trocar o motivo (e informar o da marca antiga)')
    await logado(ADM, marcar(H.card, 'outro', 'Cliente pediu ligação antes'), 'authenticated')
    const h1 = await um(`select p.nao_avisar_motivo as m, p.nao_avisar_texto as t, u.nome as por from public.plt_programacoes p
                           left join public.plt_usuarios u on u.id = p.nao_avisar_por where p.card_id = ${H.card}`)
    const troca = await um(`select contexto from public.plt_logs_atividade where acao = 'aviso_entrega_nao_avisar_motivo' and (contexto ->> 'card_id')::bigint = ${H.card}`)
    conferir(h1.m === 'outro' && h1.t === 'Cliente pediu ligação antes' && h1.por === 'Admin 91'
             && troca?.contexto?.motivo_texto === 'Outro: Cliente pediu ligação antes' && troca.contexto.motivo_antes === 'Cliente pediu para não receber mensagem',
             'trocar o motivo grava o novo (e quem trocou) e registra o antes e o depois', JSON.stringify({ h1, troca }))
    const nLogs = (await um(`select count(*)::int as n from public.plt_logs_atividade where (contexto ->> 'card_id')::bigint = ${H.card}`)).n
    await logado(ADM, marcar(H.card, 'outro', 'Cliente pediu ligação antes'), 'authenticated')
    const nLogs2 = (await um(`select count(*)::int as n from public.plt_logs_atividade where (contexto ->> 'card_id')::bigint = ${H.card}`)).n
    conferir(nLogs === nLogs2, 'o mesmo motivo de novo não muda nada nem registra', `${nLogs}/${nLogs2}`)
    await logado(LOG, marcar(G.card, 'ja_combinado'), 'authenticated')
    const g1 = await um(`select nao_avisar, nao_avisar_motivo as m from public.plt_programacoes where card_id = ${G.card}`)
    const trocaG = await um(`select contexto from public.plt_logs_atividade where acao = 'aviso_entrega_nao_avisar_motivo' and (contexto ->> 'card_id')::bigint = ${G.card}`)
    conferir(g1.nao_avisar && g1.m === 'ja_combinado' && trocaG?.contexto?.motivo_antes === 'motivo não informado',
             'na marca antiga, informar o motivo registra "antes: motivo não informado"', JSON.stringify({ g1, trocaG }))
    const reprog2 = (await um(`select count(*)::int as n from public.plt_logs_atividade where acao = 'entrega_reprogramada'`)).n
    conferir(reprog2 === reprog0, 'trocar o motivo não vira "entrega reprogramada"', `${reprog0}/${reprog2}`)

    titulo('SESSAO-91 · desmarcar não pede motivo')
    await logado(LOG, desmarcar(K.card), 'authenticated')
    const k1 = await um(`select nao_avisar, nao_avisar_motivo, nao_avisar_texto, nao_avisar_por, nao_avisar_em from public.plt_programacoes where card_id = ${K.card}`)
    const logK = await um(`select contexto from public.plt_logs_atividade where acao = 'aviso_entrega_avisar' and (contexto ->> 'card_id')::bigint = ${K.card}`)
    conferir(k1.nao_avisar === false && k1.nao_avisar_motivo === null && k1.nao_avisar_texto === null && k1.nao_avisar_por === null && k1.nao_avisar_em === null
             && logK?.contexto?.motivo_antes === 'Entrega já combinada direto com o cliente',
             'desmarcar limpa a marca e o motivo e registra na Auditoria (com o motivo que havia)', JSON.stringify({ k1, logK }))
    await logado(LOG, marcar(K.card, 'cliente_pediu'), 'authenticated')
    await logado(LOG, `select public.plt_fn_programacao_nao_avisar(${K.card}, false)`, 'authenticated')
    const k2 = await um(`select nao_avisar, nao_avisar_motivo from public.plt_programacoes where card_id = ${K.card}`)
    conferir(k2.nao_avisar === false && k2.nao_avisar_motivo === null, 'a porta antiga continua desmarcando (o site de antes, até o novo subir)', JSON.stringify(k2))
    const reprog3 = (await um(`select count(*)::int as n from public.plt_logs_atividade where acao = 'entrega_reprogramada'`)).n
    conferir(reprog3 === reprog0, 'desmarcar não vira "entrega reprogramada"')

    titulo('SESSAO-91 · a gravação direta fora das regras é recusada pelo banco')
    const direto = async (q) => {
      await bd.exec('savepoint d91')
      try {
        await bd.exec(q)
        return null
      } catch (e) {
        return e.message
      } finally {
        await bd.exec('rollback to savepoint d91')
      }
    }
    const d1 = await direto(`update public.plt_programacoes set nao_avisar_motivo = 'qualquer' where card_id = ${J.card}`)
    const d2 = await direto(`update public.plt_programacoes set nao_avisar_motivo = 'outro', nao_avisar_texto = null where card_id = ${J.card}`)
    const d3 = await direto(`update public.plt_programacoes set nao_avisar = false where card_id = ${J.card}`)
    const d4 = await direto(`update public.plt_programacoes set nao_avisar_texto = 'texto sem ser outro' where card_id = ${J.card}`)
    conferir([d1, d2, d3, d4].every((e) => e && e.includes('plt_programacoes_nao_avisar_motivo_ck')),
             'código fora da lista, "Outro" sem texto, tirar a marca deixando o motivo, texto fora do "Outro": a regra do banco recusa', JSON.stringify([d1, d2, d3, d4]))

    titulo('SESSAO-91 · a rodada da véspera leva o motivo para o "Não avisado"')
    // mais uma marca antiga (como os 12), para a rodada
    await bd.exec(`update public.plt_programacoes set nao_avisar = true where card_id = ${K.card}`)
    await um(`select public.plt_fn_aviso_entrega_preparar(true, false) as r`)
    const avs = await linhas(`select a.numeros[1] as numero, a.situacao, a.motivo, a.nao_avisar_motivo as m, a.nao_avisar_texto as t,
                                     (select e.dados from public.plt_avisos_entrega_eventos e where e.aviso_id = a.id and e.tipo = 'nao_avisado') as fato
                                from public.plt_avisos_entrega a where a.numeros && array[991001, 991002, 991003, 991004, 991005]`)
    const av = Object.fromEntries(avs.map((a) => [a.numero, a]))
    conferir(av[991002]?.situacao === 'nao_avisado' && av[991002].motivo === 'nao_avisar' && av[991002].m === 'outro' && av[991002].t === 'Cliente pediu ligação antes'
             && av[991002].fato?.nao_avisar_motivo === 'outro' && av[991002].fato?.nao_avisar_texto === 'Cliente pediu ligação antes'
             && av[991004]?.m === 'sem_whatsapp' && av[991004].fato?.nao_avisar_motivo === 'sem_whatsapp' && av[991001]?.m === 'ja_combinado',
             'o "Não avisado" do pedido marcado leva o motivo, no aviso e no fato (fica guardado depois que o pedido sai da rota)', JSON.stringify(avs))
    conferir(av[991005]?.situacao === 'nao_avisado' && av[991005].motivo === 'nao_avisar' && av[991005].m === null && av[991005].fato?.motivo === 'nao_avisar'
             && !('nao_avisar_motivo' in (av[991005].fato ?? {})),
             'a marca antiga vira "Não avisado" sem motivo (como antes; a tela diz "motivo não informado")', JSON.stringify(av[991005]))
    const sH2 = await seloDe(H.card)
    conferir(sH2.aviso?.situacao === 'nao_avisado' && sH2.aviso.motivo === 'nao_avisar' && sH2.aviso.nao_avisar_motivo === 'outro'
             && sH2.aviso.nao_avisar_texto === 'Cliente pediu ligação antes',
             'depois da rodada, o selo mostra o "Não avisado" com o motivo que foi junto', JSON.stringify(sH2))
    const n1 = (await um(`select count(*)::int as n from public.plt_avisos_entrega`)).n
    await um(`select public.plt_fn_aviso_entrega_preparar(true, false) as r`)
    const n2 = (await um(`select count(*)::int as n from public.plt_avisos_entrega`)).n
    conferir(n1 === n2, 'rodar duas vezes no mesmo dia continua sem duplicar', `${n1}/${n2}`)

    titulo('SESSAO-91 · ensaio ×100 (a lista de "Já programadas" com os selos e o motivo)')
    await bd.exec(`
      insert into public.plt_avisos_entrega (dia_entrega, caminhao_id, rota, card_ids, pedido_ids, numeros, telefone_chave, cliente_nome,
                                             modo, rodada, situacao, motivo, nao_avisar_motivo)
      select '${HOJE}'::date - (g % 300), ${CAM}, 1, array[-g::bigint], array[-g::bigint], array[g], 'pedido:-' || g, 'Ensaio',
             'producao', 'auto', 'nao_avisado', 'nao_avisar', 'cliente_pediu'
        from generate_series(1, 20000) g;
      analyze public.plt_avisos_entrega;`)
    await velocidade('a lista com o motivo no selo dentro do teto (300 ms no banco de teste, média de 10)', async () => {
      const t1 = velocidade.agora()
      for (let i = 0; i < 10; i += 1) await logado(LOG, `select count(*)::int as n from public.plt_fn_programadas(false, null, null, 50, 0, null)`)
      const msLista = (velocidade.agora() - t1) / 10
      console.log(`  ⏱️  "Já programadas" (até 50 linhas, com os selos e o motivo): ${msLista.toFixed(1)} ms — 20.000 avisos a mais`)
      return msLista
    }, (ms) => ms < 300)
  } finally {
    await bd.exec('rollback')
    await como('')
  }
}
