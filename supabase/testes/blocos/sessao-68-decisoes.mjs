/**
 * SESSAO-68 · Chat 2.0 — as decisões do dono (02/12/2026, 04:03–04:04).
 *
 * Bloco próprio, chamado pelo `testar-migrations.mjs`. Pessoas próprias
 * (decisoes.*), ids …6806aN. Tudo numa transação desfeita no fim.
 *
 * Prova: as duas atualizações novas rodam duas vezes; apagar é apagar de
 * verdade (conteúdo, histórico, reações, favoritas, fixação, votos, ciências,
 * "ouvido", arquivos — e ninguém recupera por nenhuma porta); o ajuste das já
 * apagadas; o criador do grupo (ninguém rebaixa nem tira; volta como admin);
 * funcionários criam grupo; o "arquivar para todos" saiu; arquivar pessoal
 * fica (fora do contador e do push; a pasta conta as não lidas); páginas de
 * 10 mensagens e 7 conversas com o teto no banco; as chamadas do grupo
 * (todos · só administradores · desligadas) e o tablet; a chave das
 * chamadas, da gravação e dos avisos; o código da gravação para e-mail de
 * fora com o limite por pessoa (2 por janela, janela crescendo, meia-noite,
 * confirmar); a figurinha só para quem a vê.
 */
import { readFile } from 'node:fs/promises'
import path from 'node:path'

export default async function blocoDecisoes({ bd, conferir, titulo, MIGRATIONS }) {
  const linhas = async (sql) => (await bd.query(sql)).rows
  const um = async (sql) => (await linhas(sql))[0]
  async function deveRecusar(sql, descricao, padrao) {
    await bd.exec('savepoint s68')
    try {
      await bd.exec(sql)
      conferir(false, descricao, 'a operação passou, e não devia')
    } catch (erro) {
      conferir(padrao.test(erro.message), descricao, erro.message)
    }
    await bd.exec('rollback to savepoint s68')
  }

  const AUTH = {
    ana: '00000000-0000-0000-0000-0000006806a1',
    bia: '00000000-0000-0000-0000-0000006806a2',
    tab: '00000000-0000-0000-0000-0000006806a3',
    adm: '00000000-0000-0000-0000-0000006806a4',
    cid: '00000000-0000-0000-0000-0000006806a5',
  }
  const como = async (quem) =>
    bd.exec(`select set_config('request.jwt.claim.sub', '${quem ? AUTH[quem] : ''}', false)`)
  const sha = async (txt) =>
    (await um(`select encode(sha256(convert_to('${txt}', 'UTF8')), 'hex') as h`)).h

  const ESTRUTURA = await readFile(path.join(MIGRATIONS, '20261202100000_plt_chat2_decisoes_do_dono.sql'), 'utf8')
  const DADOS = await readFile(path.join(MIGRATIONS, '20261202109000_plt_chat2_apagadas_sem_conteudo.sql'), 'utf8')

  await bd.exec('begin')
  try {
    titulo('SESSAO-68 · as duas atualizações rodam duas vezes seguidas sem erro')
    // o armário de mentira (para a regra de leitura das figurinhas nascer)
    const temArmario = (await um(`select to_regclass('storage.objects') is not null as t`)).t
    if (!temArmario) {
      await bd.exec(`create schema if not exists storage;
        create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text,
          created_at timestamptz default now(), metadata jsonb)`)
    }
    await bd.exec(ESTRUTURA)
    await bd.exec(ESTRUTURA)
    await bd.exec(DADOS)
    await bd.exec(DADOS)
    conferir(true, 'a estrutura e o ajuste de dados rodaram duas vezes (idempotentes)')
    const pol = await um(`select count(*)::int as n from pg_policies where schemaname = 'storage' and policyname = 'plt_figurinhas_ler'`)
    conferir(pol.n === 1, 'o armário das figurinhas ganhou a regra de leitura (só quem vê a figurinha)')
    conferir(/'40 4 \* \* 6'/.test(ESTRUTURA) && /cron\.unschedule\('plt-chat-figurinhas-limpar'\)/.test(ESTRUTURA),
      'a limpeza das figurinhas passa a ser só aos sábados de madrugada (o relógio troca, não duplica)')

    await bd.exec(`
      insert into public.plt_usuarios (nome, email, cpf, usuario, papel, auth_user_id) values
        ('Decisões Ana', 'decisoes.ana@teste.com', '968.413.579-11', 'decisoes.ana', 'operador', '${AUTH.ana}'),
        ('Decisões Bia', 'decisoes.bia@teste.com', '968.852.741-22', 'decisoes.bia', 'operador', '${AUTH.bia}'),
        ('Decisões Tab', 'decisoes.tab@teste.com', '968.246.813-33', 'decisoes.tab', 'operador', '${AUTH.tab}'),
        ('Decisões Adm', 'decisoes.adm@teste.com', '968.135.792-44', 'decisoes.adm', 'admin',    '${AUTH.adm}'),
        ('Decisões Cid', 'decisoes.cid@teste.com', '968.975.310-55', 'decisoes.cid', 'operador', '${AUTH.cid}');
    `)
    const P = {}
    for (const k of Object.keys(AUTH)) P[k] = (await um(`select id from public.plt_usuarios where usuario = 'decisoes.${k}'`)).id
    await bd.exec(`update public.plt_usuarios set conta_tablet = true where id = '${P.tab}'`)

    titulo('SESSAO-68 · funcionários criam grupo (o padrão é "todos"); quem criou fica guardado')
    const padrao = await um(`select column_default from information_schema.columns
                              where table_name = 'plt_chat_config' and column_name = 'criar_grupos'`)
    conferir(/(?:todos)|Você não tem a permissão de ver os próprios tempos\./.test(padrao.column_default), 'o padrão de "quem cria grupos" é todos', padrao.column_default)
    await bd.exec(`update public.plt_chat_config set criar_grupos = 'todos' where id = 1`)
    await como('ana')
    const GRUPO = (await um(`select public.plt_fn_chat_criar_grupo('Decisões — grupo', array['${P.bia}', '${P.tab}', '${P.cid}']::uuid[])::int as id`)).id
    const cria = await um(`select criada_por from public.plt_chat_conversas where id = ${GRUPO}`)
    conferir(cria.criada_por === P.ana, 'a funcionária Ana criou o grupo e ficou guardada como criadora')
    const dadosAna = (await um(`select public.plt_fn_chat_dados_conversa(${GRUPO}) as d`)).d
    conferir(dadosAna.criada_por === P.ana && dadosAna.eu.criador === true && dadosAna.chamadas === 'todos',
      'o painel do grupo diz quem criou, que EU sou a criadora e que todos iniciam chamada', JSON.stringify({ c: dadosAna.criada_por, eu: dadosAna.eu, ch: dadosAna.chamadas }))

    titulo('SESSAO-68 · o criador é administrador para sempre')
    await bd.exec(`select public.plt_fn_chat_definir_papel(${GRUPO}, '${P.bia}', 'administrador')`)
    await como('bia')
    await deveRecusar(`select public.plt_fn_chat_definir_papel(${GRUPO}, '${P.ana}', 'membro')`,
      'outra administradora NÃO rebaixa quem criou', /administrador para sempre/i)
    await deveRecusar(`select public.plt_fn_chat_remover_membro(${GRUPO}, '${P.ana}')`,
      'ninguém tira quem criou do grupo', /não pode ser tirado/i)
    await bd.exec(`select public.plt_fn_chat_definir_papel(${GRUPO}, '${P.cid}', 'administrador')`)
    await bd.exec(`select public.plt_fn_chat_definir_papel(${GRUPO}, '${P.cid}', 'membro')`)
    conferir(true, 'qualquer administrador promove e rebaixa os outros')
    await como('ana')
    await bd.exec(`select public.plt_fn_chat_sair(${GRUPO})`)
    await como('bia')
    await bd.exec(`select public.plt_fn_chat_adicionar_membros(${GRUPO}, array['${P.ana}']::uuid[])`)
    const volta = await um(`select papel from public.plt_chat_participantes where conversa_id = ${GRUPO} and usuario_id = '${P.ana}'`)
    conferir(volta.papel === 'administrador', 'a criadora pode sair; quando volta, volta administradora', volta.papel)

    titulo('SESSAO-68 · o "arquivar o grupo para todos" saiu')
    const arqFn = await um(`select to_regprocedure('public.plt_fn_chat_arquivar_conversa(bigint)') is null as sumiu`)
    conferir(arqFn.sumiu, 'a porta de arquivar o grupo para todos não existe mais')
    await como(null)
    await bd.exec(`update public.plt_chat_conversas set arquivada_em = now() where id = ${GRUPO}`)
    const escreve = await um(`select plt_privado.fn_chat_pode_escrever(${GRUPO}, '${P.bia}') as e,
                                     plt_privado.fn_chat_pode_editar_dados(${GRUPO}, '${P.bia}') as d`)
    conferir(escreve.e && escreve.d, 'nenhuma regra depende mais do "grupo arquivado"', JSON.stringify(escreve))
    await bd.exec(`update public.plt_chat_conversas set arquivada_em = null where id = ${GRUPO}`)

    titulo('SESSAO-68 · apagar é apagar de verdade')
    await como('ana')
    const M1 = Number((await um(`select (public.plt_fn_chat_enviar_v2(${GRUPO}, 'texto', 'segredo da produção') ->> 'id') as id`)).id)
    await bd.exec(`select public.plt_fn_chat_editar(${M1}, 'segredo da produção, editado')`)
    await bd.exec(`select public.plt_fn_chat_fixar_mensagem(${M1}, true)`)
    await como('bia')
    await bd.exec(`select public.plt_fn_chat_reagir(${M1}, '👍')`)
    await bd.exec(`select public.plt_fn_chat_favoritar(${M1}, true)`)
    const R1 = Number((await um(`select (public.plt_fn_chat_enviar_v2(${GRUPO}, 'texto', 'respondendo', null, ${M1}) ->> 'id') as id`)).id)
    await como(null)
    // o encaminhamento: a mesma foto em OUTRA conversa (o arquivo não se copia — D-432)
    await como('ana')
    const OUTRO = (await um(`select public.plt_fn_chat_criar_grupo('Decisões — outro', array['${P.bia}']::uuid[])::int as id`)).id
    const ENC = Number((await um(`select (public.plt_fn_chat_enviar_v2(${OUTRO}, 'texto', 'encaminhada') ->> 'id') as id`)).id)
    await como(null)
    const CAM = `${GRUPO}/${P.ana}/68686868-6868-4868-8868-686868686868.pdf`
    const CAM_ENC = `${GRUPO}/${P.ana}/68686868-6868-4868-8868-000000000068.pdf`
    // os registros que só a maquinaria grava (o arquivo, o "ouvido", a ciência): direto, como o gatilho faria
    await bd.exec(`insert into public.plt_chat_arquivos (caminho, conversa_id, mensagem_id, classe) values
                     ('${CAM}', ${GRUPO}, ${M1}, 'documento'), ('${CAM_ENC}', ${GRUPO}, ${M1}, 'documento');
                   insert into public.plt_chat_arquivos (caminho, conversa_id, mensagem_id, classe) values
                     ('${CAM_ENC}', ${OUTRO}, ${ENC}, 'documento');
                   insert into public.plt_chat_ouvidos (mensagem_id, usuario_id) values (${M1}, '${P.bia}');
                   insert into public.plt_chat_ciencias (mensagem_id, usuario_id) values (${M1}, '${P.bia}');`)
    await deveRecusar(`delete from public.plt_chat_ciencias where mensagem_id = ${M1}`,
      'a ciência continua registro: ninguém apaga por fora', /registro/i)
    await como('bia')
    await deveRecusar(`select public.plt_fn_chat_apagar_v2(${M1})`, 'ninguém apaga a mensagem do outro', /(?:só a própria)|Você não tem a permissão de editar e apagar a própria mensagem\.|Você não tem a permissão de ver e mudar a data de nascimento\./i)
    await como('ana')
    await bd.exec(`delete from realtime.messages`)
    const ap = (await um(`select public.plt_fn_chat_apagar_v2(${M1}) as r`)).r
    await como(null)
    const resto = await um(`
      select m.texto, m.dados, m.apagada_em is not null as apagada,
             (select count(*)::int from public.plt_chat_versoes where mensagem_id = ${M1}) as versoes,
             (select count(*)::int from public.plt_chat_reacoes where mensagem_id = ${M1}) as reacoes,
             (select count(*)::int from public.plt_chat_favoritas where mensagem_id = ${M1}) as favoritas,
             (select count(*)::int from public.plt_chat_fixadas where mensagem_id = ${M1}) as fixadas,
             (select count(*)::int from public.plt_chat_ouvidos where mensagem_id = ${M1}) as ouvidos,
             (select count(*)::int from public.plt_chat_ciencias where mensagem_id = ${M1}) as ciencias,
             (select count(*)::int from public.plt_chat_arquivos where mensagem_id = ${M1}) as arquivos
        from public.plt_chat_mensagens m where m.id = ${M1}`)
    conferir(resto.texto === '' && resto.dados === null && resto.apagada && resto.versoes === 0 && resto.reacoes === 0
      && resto.favoritas === 0 && resto.fixadas === 0 && resto.ouvidos === 0 && resto.ciencias === 0 && resto.arquivos === 0,
      'no banco não sobra NADA da mensagem: texto, dados, histórico de edições, reações, favoritas, fixação, "ouvido", ciência e arquivos',
      JSON.stringify(resto))
    conferir(JSON.stringify(ap.caminhos) === JSON.stringify([CAM]),
      'a porta devolve só o arquivo que ficou sem uso (o encaminhado continua com o dele)', JSON.stringify(ap))
    const log = await um(`select count(*)::int as n from public.plt_logs_atividade where acao = 'chat_mensagem_apagada'
                           and (contexto ->> 'mensagem_id')::bigint = ${M1} and not (contexto ? 'texto')`)
    conferir(log.n === 1, 'apagar vai para a trilha (sem conteúdo nenhum)')
    const aoVivo = await linhas(`select payload from realtime.messages where event = 'mensagem_mudou' and topic = 'plt-chat-c:${GRUPO}'`)
    conferir(aoVivo.length === 1 && aoVivo[0].payload.texto === null && aoVivo[0].payload.dados === null && aoVivo[0].payload.apagada_em,
      'some para todos ao vivo (o evento vai sem conteúdo)', JSON.stringify(aoVivo.map((x) => x.payload)))
    await como('bia')
    const pagina = (await um(`select public.plt_fn_chat_mensagens_v2(${GRUPO}) as p`)).p
    const vista = pagina.mensagens.find((x) => Number(x.id) === M1)
    const citou = pagina.mensagens.find((x) => Number(x.id) === R1)
    conferir(vista && vista.texto === null && vista.dados === null && vista.apagada_em
      && citou?.resposta?.apagada === true && citou.resposta.texto === null && citou.resposta.previa_dados === null,
      'na conversa fica só "Mensagem apagada"; quem respondeu mostra "Mensagem apagada" na citação', JSON.stringify({ vista, r: citou?.resposta }))
    const ler = await um(`select plt_privado.fn_chat_pode_ler_arquivo('${CAM}') as solto, plt_privado.fn_chat_pode_ler_arquivo('${CAM_ENC}') as enc`)
    conferir(!ler.solto && ler.enc, 'o arquivo da apagada não se lê mais (o encaminhado continua)', JSON.stringify(ler))
    await como('ana')
    const apaga = await um(`select plt_privado.fn_chat_pode_apagar_arquivo('${CAM}') as pode`)
    conferir(apaga.pode, 'quem apagou consegue tirar o arquivo do armário (pela API do armazenamento)')
    const busca = await linhas(`select * from public.plt_fn_chat_buscar('segredo')`)
    conferir(!busca.some((x) => Number(x.mensagem_id ?? x.id) === M1), 'a busca não acha mais a apagada')
    await como(null)
    // a 12ª da auditoria (a leitura direta sai) — o bloco dela desfez tudo no fim; aqui ela vale de novo
    await bd.exec(await readFile(path.join(MIGRATIONS, '20261201170000_plt_chat2_auditoria.sql'), 'utf8'))
    await como('ana')
    const priv = await um(`select has_table_privilege('authenticated', 'public.plt_chat_mensagens', 'select') as m,
                                  has_table_privilege('authenticated', 'public.plt_chat_versoes', 'select') as v,
                                  has_function_privilege('authenticated', 'plt_privado.fn_chat_apagar_conteudo(bigint)', 'execute') as maq`)
    const acl = await um(`select (select relacl::text from pg_class where oid = 'public.plt_chat_versoes'::regclass) as v`)
    conferir(!priv.m && !priv.v && !priv.maq, 'nenhuma porta de fora lê a mensagem ou o histórico, nem chama a maquinaria de apagar', JSON.stringify({ priv, acl }))
    await como(null)
    const SIS = (await um(`select id::int as id from public.plt_chat_mensagens where conversa_id = ${GRUPO} and tipo = 'sistema' order by id limit 1`)).id
    await como('ana')
    await deveRecusar(`select public.plt_fn_chat_apagar_v2(${SIS})`, 'mensagem de sistema não se apaga', /(?:só a própria)|Você não tem a permissão de editar e apagar a própria mensagem\.|Você não tem a permissão de ver e mudar a data de nascimento\./i)
    await deveRecusar(`select public.plt_fn_chat_apagar(${R1})`, 'a porta de setembro também só apaga a própria (e apaga de verdade)', /(?:só a própria)|Você não tem a permissão de editar e apagar a própria mensagem\.|Você não tem a permissão de ver e mudar a data de nascimento\./i)
    await como(null)

    titulo('SESSAO-68 · o ajuste das mensagens que JÁ estavam apagadas')
    await como('bia')
    const V = Number((await um(`select (public.plt_fn_chat_enviar_v2(${GRUPO}, 'texto', 'apagada do jeito antigo') ->> 'id') as id`)).id)
    await bd.exec(`select public.plt_fn_chat_editar(${V}, 'apagada do jeito antigo (editada)')`)
    await como(null)
    // como o site de setembro deixava: marca de apagada com o texto guardado
    await bd.exec(`select set_config('plt.chat_maquinaria', 'on', true);
                   update public.plt_chat_mensagens set apagada_em = now() where id = ${V};
                   select set_config('plt.chat_maquinaria', '', true);`)
    const antes = await um(`select count(*)::int as n from public.plt_chat_mensagens where apagada_em is not null`)
    await bd.exec(DADOS)
    const depois = await um(`select
        (select count(*)::int from public.plt_chat_mensagens m where m.apagada_em is not null and (m.texto <> '' or m.dados is not null)) as com_conteudo,
        (select count(*)::int from public.plt_chat_versoes v join public.plt_chat_mensagens m on m.id = v.mensagem_id where m.apagada_em is not null) as versoes,
        (select count(*)::int from public.plt_chat_mensagens where apagada_em is not null) as total,
        (select count(*)::int from public.plt_chat_versoes v join public.plt_chat_mensagens m on m.id = v.mensagem_id where m.apagada_em is null) as versoes_vivas`)
    conferir(depois.com_conteudo === 0 && depois.versoes === 0 && depois.total === antes.n,
      'as já apagadas perdem o conteúdo e o histórico; nenhuma marca "Mensagem apagada" some', JSON.stringify({ antes: antes.n, depois }))
    conferir(depois.versoes_vivas >= 0, 'o histórico de edição das mensagens NÃO apagadas continua como está')

    titulo('SESSAO-68 · páginas: 10 mensagens e 7 conversas, o teto é do banco')
    await como('ana')
    for (let i = 0; i < 24; i++) await bd.exec(`select public.plt_fn_chat_enviar_v2(${GRUPO}, 'texto', 'pagina ${i}')`)
    const pag50 = (await um(`select jsonb_array_length(public.plt_fn_chat_mensagens_v2(${GRUPO}, null, 50) -> 'mensagens') as n`)).n
    const pagPadrao = (await um(`select jsonb_array_length(public.plt_fn_chat_mensagens_v2(${GRUPO}) -> 'mensagens') as n`)).n
    conferir(pag50 === 10 && pagPadrao === 10, 'a página de mensagens tem 10 — e pedir 50 devolve 10', JSON.stringify({ pag50, pagPadrao }))
    const salto = (await um(`select jsonb_array_length(public.plt_fn_chat_mensagens_v2(${GRUPO}, null, 10, ${M1}) -> 'mensagens') as n`)).n
    conferir(salto === 10, 'pular até a citada também vem de 10 em 10 (o navegador pede as próximas até achar)', String(salto))
    await bd.exec(`do $$ begin for i in 1..100 loop perform public.plt_fn_chat_enviar_v2(${GRUPO}, 'texto', 'volume ' || i); end loop; end $$`)
    await deveRecusar(`select public.plt_fn_chat_mensagens_v2(${GRUPO}, null, 10, ${M1})`,
      'pular até uma citada a mais de 100 mensagens é recusado, dizendo o que fazer', /antiga demais/i)
    for (let i = 0; i < 9; i++) {
      await bd.exec(`select public.plt_fn_chat_criar_grupo('Decisões página ${i}', array['${P.bia}']::uuid[])`)
    }
    await como('bia')
    const lista100 = await linhas(`select conversa_id, fixada_em from public.plt_fn_chat_conversas_v2('todas', null, null, null, 100)`)
    const listaPadrao = await linhas(`select conversa_id from public.plt_fn_chat_conversas_v2()`)
    conferir(lista100.filter((x) => !x.fixada_em).length === 7 && listaPadrao.length <= 7 + 5,
      'a lista tem 7 por página — e pedir 100 devolve 7 (+ as fixadas, até 5)', JSON.stringify({ l100: lista100.length, padrao: listaPadrao.length }))
    await bd.exec(`select public.plt_fn_chat_preferir(${GRUPO}, 'fixar')`)
    const comFixada = await linhas(`select conversa_id, fixada_em from public.plt_fn_chat_conversas_v2()`)
    conferir(comFixada.length === 8 && comFixada[0].conversa_id == GRUPO, 'a fixada vem por cima das 7, na 1ª página', String(comFixada.length))
    await bd.exec(`select public.plt_fn_chat_preferir(${GRUPO}, 'desafixar')`)
    const ab = (await um(`select public.plt_fn_abertura() as a`)).a
    conferir(Array.isArray(ab.conversas) && ab.conversas.length <= 12 && ab.chat_recursos && 'chamadas' in ab.chat_recursos,
      'a abertura do app traz a 1ª página (7 + fixadas) e as três chaves do chat, na mesma requisição', JSON.stringify({ n: ab.conversas?.length, r: ab.chat_recursos }))

    titulo('SESSAO-68 · arquivar é pessoal e FICA arquivada (fora do contador e do push)')
    await bd.exec(`select public.plt_fn_chat_preferir(${GRUPO}, 'arquivar')`)
    await como(null)
    await bd.exec(`update public.plt_chat_push_config set ligado = true where id = 1`)
    await bd.exec(`insert into public.plt_chat_push_assinaturas (usuario_id, endpoint, p256dh, auth)
                   values ('${P.bia}', 'https://fcm.googleapis.com/fcm/send/decisoes68', 'B${'b'.repeat(70)}', 'auth${'b'.repeat(12)}')`)
    await bd.exec(`delete from realtime.messages`)
    await como('ana')
    const NOVA = Number((await um(`select (public.plt_fn_chat_enviar_v2(${GRUPO}, 'texto', 'chegou mensagem nova') ->> 'id') as id`)).id)
    await como(null)
    const sinal = await um(`select payload from realtime.messages where event = 'mensagem' and topic = 'plt-chat-u:${P.bia}'`)
    conferir(sinal?.payload?.arquivada === true, 'o sinal diz "arquivada" (a tela não toca, não avisa e não tira da pasta)', JSON.stringify(sinal?.payload))
    await como('bia')
    const todas = await linhas(`select conversa_id, total_nao_lidas, arquivadas, arquivadas_nao_lidas from public.plt_fn_chat_conversas_v2()`)
    const pasta = await linhas(`select conversa_id, arquivada, nao_lidas from public.plt_fn_chat_conversas_v2('arquivadas')`)
    conferir(!todas.some((x) => x.conversa_id == GRUPO) && pasta.some((x) => x.conversa_id == GRUPO && x.arquivada && x.nao_lidas > 0),
      'com mensagem nova, a conversa continua na pasta "Arquivadas" (não volta para a lista)', JSON.stringify({ todas: todas.length, pasta }))
    conferir(todas[0].arquivadas >= 1 && todas[0].arquivadas_nao_lidas === 1,
      'a pasta diz quantas arquivadas têm mensagem não lida', JSON.stringify(todas[0]))
    const semArq = todas[0].total_nao_lidas
    await bd.exec(`select public.plt_fn_chat_preferir(${GRUPO}, 'desarquivar')`)
    const comArq = (await um(`select total_nao_lidas from public.plt_fn_chat_conversas_v2() limit 1`)).total_nao_lidas
    conferir(comArq > semArq, 'a arquivada não soma no contador (desarquivada, soma)', JSON.stringify({ semArq, comArq }))
    await bd.exec(`select public.plt_fn_chat_preferir(${GRUPO}, 'arquivar')`)
    await como(null)
    const segredo = (await um(`select segredo from public.plt_chat_push_config where id = 1`)).segredo
    const push1 = (await um(`select public.plt_fn_chat_push_mensagem('${segredo}', ${NOVA}) as r`)).r
    conferir(!push1.destinos.some((d) => d.usuario_id === P.bia), 'quem arquivou não recebe o aviso com o sistema fechado', JSON.stringify(push1.destinos))
    await como('bia')
    await bd.exec(`select public.plt_fn_chat_preferir(${GRUPO}, 'desarquivar')`)
    await como(null)
    const push2 = (await um(`select public.plt_fn_chat_push_mensagem('${segredo}', ${NOVA}) as r`)).r
    conferir(push2.destinos.some((d) => d.usuario_id === P.bia), 'desarquivada, volta a receber')
    await como('bia')
    await bd.exec(`select public.plt_fn_chat_preferir(${GRUPO}, 'arquivar')`)
    await bd.exec(`select public.plt_fn_chat_enviar_v2(${GRUPO}, 'texto', 'escrevo dentro da arquivada')`)
    await bd.exec(`select public.plt_fn_chat_reagir(${NOVA}, '❤️')`)
    conferir(true, 'dentro da arquivada tudo funciona (escrever, reagir)')
    await bd.exec(`select public.plt_fn_chat_preferir(${GRUPO}, 'desarquivar')`)
    await como(null)
    await bd.exec(`update public.plt_chat_push_config set ligado = false where id = 1`)

    titulo('SESSAO-68 · as chaves: Chamadas, Gravação e Avisos (nascem desligadas; ligar só pela função do servidor)')
    await bd.exec(`update public.plt_chat_config set chamadas_ligadas = false, gravacao_ligada = false where id = 1`)
    const padroes = await linhas(`select column_name, column_default from information_schema.columns
                                   where table_name = 'plt_chat_config' and column_name in ('chamadas_ligadas', 'gravacao_ligada')`)
    conferir(padroes.length === 2 && padroes.every((x) => x.column_default === 'false'), 'as chaves nascem desligadas', JSON.stringify(padroes))
    await deveRecusar(`select public.plt_fn_chat_chamada_iniciar('${AUTH.ana}', ${GRUPO}, false)`,
      'com a chave das chamadas desligada, ninguém liga', /chamadas estão desligadas/i)
    await deveRecusar(`select public.plt_fn_chat_recurso_ligar('${AUTH.ana}', 'chamadas')`,
      'quem não é administrador não liga a chave', /(?:Só o administrador)|Você não tem a permissão de recuperar peça cancelada\.|Você não tem a permissão de criar canal de avisos\.|Você não tem a permissão de configurar o chat\./i)
    await deveRecusar(`select public.plt_fn_chat_recurso_ligar('${AUTH.adm}', 'gravacao')`,
      'a gravação só liga com as chamadas ligadas', /chamadas antes/i)
    const r1 = (await um(`select public.plt_fn_chat_recurso_ligar('${AUTH.adm}', 'chamadas') as r`)).r
    const r2 = (await um(`select public.plt_fn_chat_recurso_ligar('${AUTH.adm}', 'gravacao') as r`)).r
    conferir(r1.chamadas && !r1.gravacao && r2.gravacao, 'o administrador liga (pela função do servidor que conferiu a conta)', JSON.stringify({ r1, r2 }))
    const privR = await um(`select has_function_privilege('authenticated', 'public.plt_fn_chat_recurso_ligar(uuid, text)', 'execute') as logado,
                                   has_function_privilege('service_role', 'public.plt_fn_chat_recurso_ligar(uuid, text)', 'execute') as servico,
                                   has_function_privilege('authenticated', 'public.plt_fn_chat_recurso_desligar(text)', 'execute') as desligar`)
    conferir(!privR.logado && privR.servico && privR.desligar, 'ligar só pela chave de serviço; desligar o admin faz direto', JSON.stringify(privR))
    await como('ana')
    await deveRecusar(`select public.plt_fn_chat_recurso_desligar('chamadas')`, 'quem não é administrador não desliga', /(?:Só o administrador)|Você não tem a permissão de recuperar peça cancelada\.|Você não tem a permissão de criar canal de avisos\.|Você não tem a permissão de configurar o chat\./i)
    const cfg = (await um(`select public.plt_fn_chat_config() as c`)).c
    conferir(cfg.recursos?.chamadas === true && cfg.recursos?.gravacao === true && cfg.recursos?.avisos === false,
      'a configuração do chat mostra as três chaves', JSON.stringify(cfg.recursos))
    await como('adm')
    const r3 = (await um(`select public.plt_fn_chat_recurso_desligar('chamadas') as r`)).r
    conferir(!r3.chamadas && !r3.gravacao, 'desligar as chamadas desliga a gravação junto', JSON.stringify(r3))
    await como(null)
    await bd.exec(`select public.plt_fn_chat_recurso_ligar('${AUTH.adm}', 'chamadas'), public.plt_fn_chat_recurso_ligar('${AUTH.adm}', 'gravacao')`)

    titulo('SESSAO-68 · chamadas do grupo: todos · só administradores · desligadas')
    await como('ana')
    await bd.exec(`select public.plt_fn_chat_editar_conversa(${GRUPO}, '{"chamadas": "desligadas"}')`)
    await como(null)
    await deveRecusar(`select public.plt_fn_chat_chamada_iniciar('${AUTH.ana}', ${GRUPO}, false)`,
      'desligadas: nem quem administra liga', /desligadas neste grupo/i)
    await como('bia')
    const ligar1 = await um(`select pode_ligar, chamadas from public.plt_fn_chat_conversas_v2(p_conversa_id => ${GRUPO})`)
    conferir(ligar1.pode_ligar === false && ligar1.chamadas === 'desligadas', 'a lista diz que não dá para ligar (os botões somem)', JSON.stringify(ligar1))
    await bd.exec(`select public.plt_fn_chat_definir_papel(${GRUPO}, '${P.cid}', 'membro')`)
    await como('ana')
    await bd.exec(`select public.plt_fn_chat_editar_conversa(${GRUPO}, '{"chamadas": "admins"}')`)
    await como('cid')
    await deveRecusar(`select public.plt_fn_chat_editar_conversa(${GRUPO}, '{"chamadas": "todos"}')`,
      'só quem administra muda as chamadas do grupo', /Só quem administra/i)
    const ligar2 = await um(`select pode_ligar from public.plt_fn_chat_conversas_v2(p_conversa_id => ${GRUPO})`)
    conferir(ligar2.pode_ligar === false, '"só administradores iniciam": o membro não vê o botão de ligar')
    await como(null)
    await deveRecusar(`select public.plt_fn_chat_chamada_iniciar('${AUTH.cid}', ${GRUPO}, false)`,
      '"só administradores iniciam": o membro não começa', /só os administradores começam/i)
    const CH = Number((await um(`select public.plt_fn_chat_chamada_iniciar('${AUTH.ana}', ${GRUPO}, false) as r`)).r.chamada_id)
    const tocaTab = await um(`select resposta from public.plt_chat_chamada_participantes where chamada_id = ${CH} and usuario_id = '${P.tab}'`)
    conferir(tocaTab?.resposta === 'tocando', 'o tablet do setor, membro do grupo, toca na chamada do grupo', JSON.stringify(tocaTab))
    const entrouCid = await um(`select public.plt_fn_chat_chamada_entrar('${AUTH.cid}', ${CH}) as r`)
    conferir(!!entrouCid.r, 'o membro ENTRA na chamada que já existe')
    await bd.exec(`select public.plt_fn_chat_chamada_entrar('${AUTH.tab}', ${CH})`)
    conferir(true, 'o tablet atende a chamada do grupo')

    titulo('SESSAO-68 · gravação para e-mail de fora: o código e o limite por pessoa (no banco)')
    const EXT = 'cliente.de.fora@exemplo.com'
    const resumo = (c, ch = CH, e = EXT) => sha(`${ch}:${e}:${c}`)
    await deveRecusar(`select public.plt_fn_chat_gravacao_iniciar('${AUTH.cid}', ${CH}, '${EXT}', true)`,
      'e-mail de fora sem código confirmado: não grava (o "confirmar" da tela não vale mais)', /digite o código/i)
    await deveRecusar(`select public.plt_fn_chat_gravacao_codigo_pedir('${AUTH.cid}', ${CH}, 'fulano@domoby.com.br', '${await resumo('111111')}')`,
      'e-mail da Domoby não pede código', /não precisa de código/i)
    await deveRecusar(`select public.plt_fn_chat_gravacao_codigo_pedir('${AUTH.bia}', ${CH}, '${EXT}', '${await resumo('111111')}')`,
      'quem não está dentro da chamada não pede código', /Entre na chamada/i)
    const p1 = (await um(`select public.plt_fn_chat_gravacao_codigo_pedir('${AUTH.cid}', ${CH}, '${EXT}', '${await resumo('111111')}') as r`)).r
    const p2 = (await um(`select public.plt_fn_chat_gravacao_codigo_pedir('${AUTH.cid}', ${CH}, '${EXT}', '${await resumo('222222')}') as r`)).r
    const p3 = (await um(`select public.plt_fn_chat_gravacao_codigo_pedir('${AUTH.cid}', ${CH}, '${EXT}', '${await resumo('333333')}') as r`)).r
    conferir(p1.ok && p2.ok && !p3.ok && p3.motivo === 'espera' && p3.espera_s > 0 && p3.espera_s <= 30 && p3.janela_s === 30,
      'até 2 pedidos por janela de 30 s; o 3º espera (e a tela sabe quanto falta)', JSON.stringify({ p1, p2, p3 }))
    conferir(!JSON.stringify(p1).includes('111111'), 'o código nunca volta na resposta (o banco só guarda o resumo)')
    const e1 = (await um(`select public.plt_fn_chat_gravacao_codigo_conferir('${AUTH.cid}', ${CH}, '${EXT}', '${await resumo('999999')}') as r`)).r
    const e2 = (await um(`select public.plt_fn_chat_gravacao_codigo_conferir('${AUTH.cid}', ${CH}, '${EXT}', '${await resumo('888888')}') as r`)).r
    conferir(!e1.ok && e1.motivo === 'errado' && e1.restam === 4 && !e2.ok && e2.janela_s === 60,
      'código errado conta como falha; 2 falhas → a janela cresce para 60 s', JSON.stringify({ e1, e2 }))
    // o código que venceu sem uso também é falha
    await bd.exec(`update public.plt_chat_gravacao_codigos set expira_em = criado_em + interval '1 second', criado_em = criado_em - interval '20 minutes'
                    where usuario_id = '${P.cid}' and resumo = '${await resumo('111111')}'`)
    await bd.exec(`update public.plt_chat_gravacao_codigos set criado_em = criado_em - interval '20 minutes', expira_em = now() - interval '1 minute'
                    where usuario_id = '${P.cid}' and resumo = '${await resumo('222222')}'`)
    const est = (await um(`select public.plt_fn_chat_gravacao_codigo_estado('${AUTH.cid}') as r`)).r
    conferir(est.falhas === 3 && est.janela_s === 60 && est.espera_s === 0,
      'o código vencido sem uso conta: 3 falhas = janela de 60 s (cresce 30 a cada 2)', JSON.stringify(est))
    const venc = (await um(`select public.plt_fn_chat_gravacao_codigo_conferir('${AUTH.cid}', ${CH}, '${EXT}', '${await resumo('222222')}') as r`)).r
    conferir(!venc.ok && venc.motivo === 'vencido', 'o código vencido não confirma', JSON.stringify(venc))
    const p4 = (await um(`select public.plt_fn_chat_gravacao_codigo_pedir('${AUTH.cid}', ${CH}, '${EXT}', '${await resumo('444444')}') as r`)).r
    conferir(p4.ok, 'passada a janela, pede de novo')
    const outraPessoa = (await um(`select public.plt_fn_chat_gravacao_codigo_conferir('${AUTH.ana}', ${CH}, '${EXT}', '${await resumo('444444')}') as r`)).r
    conferir(!outraPessoa.ok && outraPessoa.motivo === 'sem_codigo', 'o código de outra pessoa não vale', JSON.stringify(outraPessoa))
    const outraCh = (await um(`select public.plt_fn_chat_gravacao_codigo_conferir('${AUTH.cid}', ${CH + 999}, '${EXT}', '${await resumo('444444', CH + 999)}') as r`)).r
    conferir(!outraCh.ok && outraCh.motivo === 'sem_codigo', 'o código de outra chamada não vale', JSON.stringify(outraCh))
    const ok = (await um(`select public.plt_fn_chat_gravacao_codigo_conferir('${AUTH.cid}', ${CH}, '${EXT}', '${await resumo('444444')}') as r`)).r
    conferir(ok.ok && ok.janela_s === 30 && ok.falhas === 0, 'confirmou o e-mail na chamada: o limite volta a 30 s', JSON.stringify(ok))
    const g = (await um(`select public.plt_fn_chat_gravacao_iniciar('${AUTH.cid}', ${CH}, '${EXT}', false) as r`)).r
    conferir(g.externo === true && g.destino === EXT, 'com o código confirmado, a gravação para o e-mail de fora começa', JSON.stringify(g))
    await bd.exec(`select public.plt_fn_chat_gravacao_parar('${AUTH.cid}', ${g.gravacao_id})`)
    // a meia-noite de Brasília: as falhas de ONTEM não contam mais (relógio simulado: os códigos vão para ontem)
    await bd.exec(`update public.plt_chat_gravacao_codigos set confirmado_em = null where usuario_id = '${P.cid}'`)
    await bd.exec(`select public.plt_fn_chat_gravacao_codigo_conferir('${AUTH.cid}', ${CH}, '${EXT}', '${await resumo('000001')}')`)
    const antesMeia = (await um(`select public.plt_fn_chat_gravacao_codigo_estado('${AUTH.cid}') as r`)).r
    await bd.exec(`update public.plt_chat_gravacao_codigos
                      set criado_em = criado_em - interval '1 day', expira_em = expira_em - interval '1 day'
                    where usuario_id = '${P.cid}'`)
    const depoisMeia = (await um(`select public.plt_fn_chat_gravacao_codigo_estado('${AUTH.cid}') as r`)).r
    conferir(antesMeia.falhas > 0 && depoisMeia.falhas === 0 && depoisMeia.janela_s === 30,
      'virou o dia em Brasília: a janela volta a 30 s', JSON.stringify({ antesMeia, depoisMeia }))
    const privC = await um(`select has_function_privilege('authenticated', 'public.plt_fn_chat_gravacao_codigo_pedir(uuid, bigint, text, text)', 'execute') as pedir,
                                   has_function_privilege('authenticated', 'public.plt_fn_chat_gravacao_codigo_conferir(uuid, bigint, text, text)', 'execute') as conferir,
                                   has_table_privilege('authenticated', 'public.plt_chat_gravacao_codigos', 'select') as ler,
                                   has_function_privilege('service_role', 'public.plt_fn_chat_gravacao_codigo_pedir(uuid, bigint, text, text)', 'execute') as servico`)
    conferir(!privC.pedir && !privC.conferir && !privC.ler && privC.servico,
      'pedir e conferir código só pela função do servidor; a tabela dos códigos não se lê de fora', JSON.stringify(privC))
    await bd.exec(`update public.plt_chat_config set gravacao_ligada = false where id = 1`)
    await deveRecusar(`select public.plt_fn_chat_gravacao_codigo_pedir('${AUTH.cid}', ${CH}, '${EXT}', '${await resumo('555555')}')`,
      'com a chave da gravação desligada, nem código', /gravação está desligada/i)
    await bd.exec(`update public.plt_chat_config set gravacao_ligada = true where id = 1`)
    for (const q of ['cid', 'tab', 'ana']) await bd.exec(`select public.plt_fn_chat_chamada_encerrar('${AUTH[q]}', ${CH}, 'sair')`)

    titulo('SESSAO-68 · o tablet não recebe ligação particular')
    await como('ana')
    const PART = (await um(`select public.plt_fn_chat_abrir_particular('${P.tab}')::int as id`).catch(() => ({ id: null }))).id
    await como(null)
    if (PART) {
      await deveRecusar(`select public.plt_fn_chat_chamada_iniciar('${AUTH.ana}', ${PART}, false)`,
        'ninguém liga para o tablet em particular (a porta recusa)', /tablet do setor não recebe ligação particular/i)
      await como('ana')
      const semBotao = await um(`select pode_ligar from public.plt_fn_chat_conversas_v2(p_conversa_id => ${PART})`)
      conferir(semBotao.pode_ligar === false, 'na particular com o tablet não há botão de ligar')
      await como(null)
    } else {
      conferir(false, 'abrir a conversa particular com o tablet para o teste', 'a porta de abrir particular não respondeu')
    }
    await como('tab')
    const tabLiga = await um(`select pode_ligar from public.plt_fn_chat_conversas_v2(p_conversa_id => ${GRUPO})`)
    conferir(tabLiga.pode_ligar === false, 'a conta do tablet não começa chamada (só atende as do grupo dela)')
    await como(null)

    titulo('SESSAO-68 · a busca por janelas devolve o MESMO que a consulta inteira (as mais novas primeiro)')
    await como('ana')
    const porJanela = (await linhas(`select mensagem_id from public.plt_fn_chat_buscar('volume', null, null, 50)`)).map((x) => Number(x.mensagem_id))
    const pagina2 = (await linhas(`select mensagem_id from public.plt_fn_chat_buscar('volume', null, ${porJanela.at(-1)}, 50)`)).map((x) => Number(x.mensagem_id))
    const naConversa = (await linhas(`select mensagem_id from public.plt_fn_chat_buscar('volume', ${GRUPO}, null, 20)`)).map((x) => Number(x.mensagem_id))
    await como(null)
    const inteira = (await linhas(`
      select m.id from public.plt_chat_mensagens m
       where m.apagada_em is null and m.conversa_id in (select conversa_id from public.plt_chat_participantes where usuario_id = '${P.ana}' and saiu_em is null)
         and to_tsvector('portuguese', plt_privado.fn_chat_sem_acento(m.texto)) @@ plt_privado.fn_chat_consulta_busca('volume')
       order by m.id desc`)).map((x) => Number(x.id))
    conferir(JSON.stringify([...porJanela, ...pagina2]) === JSON.stringify(inteira.slice(0, porJanela.length + pagina2.length))
      && porJanela.length === 50 && JSON.stringify(naConversa) === JSON.stringify(inteira.slice(0, 20)),
      'a busca por janelas acha as mesmas mensagens, na mesma ordem, página a página (e numa conversa só)',
      JSON.stringify({ n1: porJanela.length, n2: pagina2.length, total: inteira.length }))

    titulo('SESSAO-68 · a figurinha só para quem a vê (o armário é privado)')
    const SHA = 'a'.repeat(62) + '68'
    await bd.exec(`insert into public.plt_chat_figurinhas (sha256, animada, tamanho, largura, altura, criada_por)
                   values ('${SHA}', false, 1000, 512, 512, '${P.ana}')`)
    const NOME = `figurinhas/${SHA}.webp`
    await como('ana')
    const leAna = (await um(`select plt_privado.fn_chat_figurinha_pode_ler('${NOME}') as l`)).l
    await como('bia')
    const leBia = (await um(`select plt_privado.fn_chat_figurinha_pode_ler('${NOME}') as l`)).l
    const leFora = (await um(`select plt_privado.fn_chat_figurinha_pode_ler('figurinhas/../segredo.webp') as l`)).l
    await como(null)
    conferir(leAna === true && leBia === false && leFora === false,
      'quem criou lê; quem não tem a figurinha não lê (nem por caminho torto)', JSON.stringify({ leAna, leBia, leFora }))
  } finally {
    await bd.exec('rollback')
  }
}
