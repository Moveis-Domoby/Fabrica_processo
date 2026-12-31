/**
 * SESSAO-64 · Chat 2.0 — gravação das chamadas (migration 20261201150000).
 *
 * Bloco próprio (arquivo separado, como o das chamadas): o `testar-migrations.mjs`
 * só o chama, com uma linha. Pessoas próprias (gravacao.*), ids de sessão …cb0N.
 *
 * Prova: as portas da função do servidor (só a chave de serviço) — iniciar
 * confere a pessoa DENTRO da chamada em andamento, o e-mail (padrão da
 * configuração, válido, de fora da empresa só com confirmação e se o admin
 * permitir), uma gravação por vez, e avisa todos pelo canal PESSOAL ('gravacao');
 * parar/concluir/falhar idempotentes; a gravação de quem saiu sem avisar não
 * segura a vez; a guarda (nada se apaga, a situação só anda para frente); de
 * fora da conversa não grava nem lê; a configuração (só admin muda, vai para a
 * trilha); a leitura por cursor; EXPLAIN com volume ×100.
 */
import { readFile } from 'node:fs/promises'
import path from 'node:path'

export default async function blocoGravacao({ bd, conferir, velocidade, titulo, MIGRATIONS }) {
  const linhas = async (sql) => (await bd.query(sql)).rows
  const um = async (sql) => (await linhas(sql))[0]
  async function deveRecusar(sql, descricao, padrao) {
    await bd.exec('savepoint s64')
    try {
      await bd.exec(sql)
      conferir(false, descricao, 'a operação passou, e não devia')
    } catch (erro) {
      conferir(padrao.test(erro.message), descricao, erro.message)
    }
    await bd.exec('rollback to savepoint s64')
  }

  const AUTH = {
    ana: '00000000-0000-0000-0000-00000000cb01',
    bia: '00000000-0000-0000-0000-00000000cb02',
    caio: '00000000-0000-0000-0000-00000000cb03',
    fora: '00000000-0000-0000-0000-00000000cb04',
    adm: '00000000-0000-0000-0000-00000000cb05',
  }
  const como = async (quem) =>
    bd.exec(`select set_config('request.jwt.claim.sub', '${quem ? AUTH[quem] : ''}', false)`)

  await bd.exec('begin')
  try {
    titulo('SESSAO-64 · gravação: a migration roda de novo (idempotente) e as tabelas ficam fechadas')
    const SQL = await readFile(path.join(MIGRATIONS, '20261201150000_plt_chat_gravacao.sql'), 'utf8')
    await bd.exec(SQL)
    await bd.exec(SQL)
    conferir(true, 'a migration da gravação rodou mais duas vezes sem erro')
    const cfg0 = await um(`select count(*)::int as n, min(email_padrao) as email, bool_and(permitir_externo) as ext,
                                  min(dominio_empresa) as dom from public.plt_chat_gravacao_config`)
    conferir(cfg0.n === 1 && cfg0.email === 'contato@domoby.com.br' && cfg0.ext === true && cfg0.dom === 'domoby.com.br',
      'a configuração nasce com UMA linha: contato@domoby.com.br, de fora permitido (com confirmação)', JSON.stringify(cfg0))
    await deveRecusar(`insert into public.plt_chat_gravacao_config (id) values (2)`,
      'não nasce uma segunda linha de configuração', /check|violates/i)

    await bd.exec(`
      insert into public.plt_usuarios (nome, email, cpf, usuario, papel, auth_user_id) values
        ('Gravação Ana',  'gravacao.ana@teste.com',  '964.000.001-01', 'gravacao.ana',  'lider',    '${AUTH.ana}'),
        ('Gravação Bia',  'gravacao.bia@teste.com',  '964.000.002-02', 'gravacao.bia',  'operador', '${AUTH.bia}'),
        ('Gravação Caio', 'gravacao.caio@teste.com', '964.000.003-03', 'gravacao.caio', 'operador', '${AUTH.caio}'),
        ('Gravação Fora', 'gravacao.fora@teste.com', '964.000.004-04', 'gravacao.fora', 'operador', '${AUTH.fora}'),
        ('Gravação Adm',  'gravacao.adm@teste.com',  '964.000.005-05', 'gravacao.adm',  'admin',    '${AUTH.adm}')
      on conflict do nothing;
    `)
    const P = {}
    for (const k of Object.keys(AUTH)) {
      P[k] = (await um(`select id from public.plt_usuarios where usuario = 'gravacao.${k}'`)).id
    }
    await como('ana')
    const PART = (await um(`select public.plt_fn_chat_abrir_particular('${P.bia}')::int as id`)).id
    const GRUPO = (
      await um(`select public.plt_fn_chat_criar_canal('Gravação — teste', array['${P.bia}', '${P.caio}']::uuid[])::int as id`)
    ).id
    await como(null)

    const sinais = async () =>
      linhas(`select topic, payload from realtime.messages where event = 'gravacao' order by inserted_at, id`)
    const grav = async (id) => um(`select * from public.plt_chat_gravacoes where id = ${id}`)
    const iniciar = async (quem, chamada, destino = null, confirmou = false) =>
      (await um(`select public.plt_fn_chat_gravacao_iniciar('${AUTH[quem]}', ${chamada},
                   ${destino === null ? 'null' : `'${destino}'`}, ${confirmou}) as r`)).r

    // ---------------------------------------------------------------- permissões
    titulo('SESSAO-64 · só a função do servidor (chave de serviço) inicia, para, conclui e marca a falha')
    const priv = await linhas(`
      select p.proname,
             has_function_privilege('service_role', p.oid, 'execute') as servico,
             has_function_privilege('authenticated', p.oid, 'execute') as logado,
             has_function_privilege('anon', p.oid, 'execute') as anon
        from pg_proc p join pg_namespace n on n.oid = p.pronamespace
       where n.nspname = 'public' and p.proname in ('plt_fn_chat_gravacao_iniciar', 'plt_fn_chat_gravacao_parar',
             'plt_fn_chat_gravacao_dados', 'plt_fn_chat_gravacao_concluir', 'plt_fn_chat_gravacao_falhar')`)
    conferir(priv.length === 5 && priv.every((f) => f.servico && !f.logado && !f.anon),
      'as 5 portas da função do servidor: só a chave de serviço executa', JSON.stringify(priv))
    const nav = await linhas(`
      select p.proname, has_function_privilege('authenticated', p.oid, 'execute') as logado,
             has_function_privilege('anon', p.oid, 'execute') as anon
        from pg_proc p join pg_namespace n on n.oid = p.pronamespace
       where n.nspname = 'public' and p.proname in ('plt_fn_chat_gravacao_config', 'plt_fn_chat_gravacao_config_salvar',
             'plt_fn_chat_gravacoes')`)
    conferir(nav.length === 3 && nav.every((f) => f.logado && !f.anon),
      'as 3 portas do navegador: logado executa; anônimo não', JSON.stringify(nav))

    // ---------------------------------------------------------------- a chamada
    const C1 = Number((await um(`select public.plt_fn_chat_chamada_iniciar('${AUTH.ana}', ${PART}, true) as r`)).r.chamada_id)
    titulo('SESSAO-64 · só grava chamada EM ANDAMENTO e quem está DENTRO dela')
    await deveRecusar(`select public.plt_fn_chat_gravacao_iniciar('${AUTH.ana}', ${C1})`,
      'chamada ainda tocando (ninguém atendeu): não grava', /em andamento/i)
    await bd.exec(`select public.plt_fn_chat_chamada_entrar('${AUTH.bia}', ${C1})`)
    await deveRecusar(`select public.plt_fn_chat_gravacao_iniciar('${AUTH.fora}', ${C1})`,
      'quem não participa da conversa não grava', /não participa/i)
    await deveRecusar(`select public.plt_fn_chat_gravacao_iniciar('${AUTH.ana}', 999999999)`,
      'chamada que não existe: "não participa" (não revela nada)', /não participa/i)

    titulo('SESSAO-64 · iniciar: destino padrão da configuração; aviso a TODOS pelo canal pessoal; trilha')
    await bd.exec(`delete from realtime.messages`)
    const g1 = await iniciar('ana', C1)
    const G1 = Number(g1.gravacao_id)
    conferir(g1.destino === 'contato@domoby.com.br' && g1.externo === false && g1.video === true &&
        g1.titulo === 'Gravação Ana e Gravação Bia' && g1.eu_nome === 'Gravação Ana',
      'sem e-mail digitado vai para o padrão (contato@); vídeo porque a chamada é de vídeo; o título da particular',
      JSON.stringify(g1))
    let s = await sinais()
    conferir(s.length === 2 && s.every((x) => x.payload.acao === 'comecou' && x.payload.por_nome === 'Gravação Ana' &&
        Number(x.payload.gravacao_id) === G1) &&
        s.some((x) => x.topic === `plt-chat-u:${P.bia}`) && s.some((x) => x.topic === `plt-chat-u:${P.ana}`),
      '"comecou" sai no canal dos dois (todos veem "Gravando · Ana")', JSON.stringify(s))
    const log1 = await linhas(`select contexto from public.plt_logs_atividade
                                where acao = 'chat_gravacao_iniciada' and (contexto->>'gravacao_id')::bigint = ${G1}`)
    conferir(log1.length === 1 && log1[0].contexto.destino === 'contato@domoby.com.br' && log1[0].contexto.externo === false &&
        Number(log1[0].contexto.chamada_id) === C1,
      'a trilha de atividade registra quem gravou e o destino (sem conteúdo)', JSON.stringify(log1))

    titulo('SESSAO-64 · uma gravação por vez em cada chamada')
    await deveRecusar(`select public.plt_fn_chat_gravacao_iniciar('${AUTH.bia}', ${C1})`,
      'a Bia tenta gravar a mesma chamada: "Gravação Ana já está gravando"', /Gravação Ana já está gravando/)
    await deveRecusar(
      `insert into public.plt_chat_gravacoes (chamada_id, gravada_por, video, destino) values (${C1}, '${P.bia}', true, 'x@domoby.com.br')`,
      'o banco recusa uma segunda gravação "gravando" na mesma chamada (índice único)', /gravando_uq|duplicate|unique/i)

    titulo('SESSAO-64 · parar: só quem gravou; os outros veem o selo sumir; idempotente')
    await deveRecusar(`select public.plt_fn_chat_gravacao_parar('${AUTH.bia}', ${G1})`,
      'a Bia não para a gravação da Ana', /não é sua/i)
    await bd.exec(`delete from realtime.messages`)
    const p1 = (await um(`select public.plt_fn_chat_gravacao_parar('${AUTH.ana}', ${G1}) as r`)).r
    conferir(p1.situacao === 'enviando' && (await grav(G1)).parou_em !== null, 'parou: "enviando" (o arquivo termina de subir)', JSON.stringify(p1))
    s = await sinais()
    conferir(s.length === 2 && s.every((x) => x.payload.acao === 'parou'), '"parou" chega aos dois', JSON.stringify(s.map((x) => x.payload.acao)))
    await bd.exec(`delete from realtime.messages`)
    await bd.exec(`select public.plt_fn_chat_gravacao_parar('${AUTH.ana}', ${G1})`)
    conferir((await sinais()).length === 0, 'parar de novo: nada muda, nenhum aviso repetido')

    titulo('SESSAO-64 · os dados para o n8n e concluir (idempotente)')
    const d1 = (await um(`select public.plt_fn_chat_gravacao_dados('${AUTH.ana}', ${G1}) as r`)).r
    conferir(d1.destino === 'contato@domoby.com.br' && d1.email_padrao === 'contato@domoby.com.br' &&
        d1.gravada_por_nome === 'Gravação Ana' && d1.participantes.length === 2 && d1.parou_em !== null,
      'os dados: quem gravou, o destino, as horas e QUEM PARTICIPOU', JSON.stringify(d1))
    await deveRecusar(`select public.plt_fn_chat_gravacao_dados('${AUTH.bia}', ${G1})`,
      'a Bia não lê os dados da gravação da Ana pela função', /não é sua/i)
    await deveRecusar(`select public.plt_fn_chat_gravacao_concluir('${AUTH.ana}', ${G1}, 1000, null)`,
      'concluir sem o arquivo confirmado pelo Drive: recusado', /não foi confirmado/i)
    await deveRecusar(`select public.plt_fn_chat_gravacao_concluir('${AUTH.ana}', ${G1}, 1000, '../etc/passwd')`,
      'id de arquivo esquisito: recusado', /não foi confirmado/i)
    const ARQ = '1AbCdEfGhIjKlMnOpQrStUvWxYz_0123'
    const k1 = (await um(`select public.plt_fn_chat_gravacao_concluir('${AUTH.ana}', ${G1}, 52428800, '${ARQ}') as r`)).r
    conferir(k1.situacao === 'concluida' && k1.drive_arquivo_id === ARQ, 'concluída, com o id do arquivo e o tamanho', JSON.stringify(k1))
    const k1b = (await um(`select public.plt_fn_chat_gravacao_concluir('${AUTH.ana}', ${G1}, 1, 'outroArquivo1234') as r`)).r
    conferir(k1b.situacao === 'concluida' && k1b.drive_arquivo_id === ARQ, 'concluir de novo: devolve o mesmo, nada muda')
    const logs = await linhas(`select acao from public.plt_logs_atividade
                                where (contexto->>'gravacao_id')::bigint = ${G1} order by id`)
    conferir(JSON.stringify(logs.map((l) => l.acao)) === JSON.stringify(['chat_gravacao_iniciada', 'chat_gravacao_parada', 'chat_gravacao_concluida']),
      'a trilha: iniciada, parada, concluída (uma vez cada)', JSON.stringify(logs))

    titulo('SESSAO-64 · a guarda: nada se apaga; a situação só anda para frente')
    await deveRecusar(`delete from public.plt_chat_gravacoes where id = ${G1}`, 'gravação não se apaga', /não se apaga/i)
    await deveRecusar(`update public.plt_chat_gravacoes set tamanho_bytes = 1 where id = ${G1}`,
      'gravação concluída não muda mais (nem pela chave de serviço)', /não muda mais/i)
    const g2 = await iniciar('bia', C1)
    const G2 = Number(g2.gravacao_id)
    await deveRecusar(`update public.plt_chat_gravacoes set destino = 'outro@domoby.com.br' where id = ${G2}`,
      'o destino não muda depois de começar', /só a situação/i)
    await bd.exec(`select public.plt_fn_chat_gravacao_parar('${AUTH.bia}', ${G2})`)
    await deveRecusar(`update public.plt_chat_gravacoes set situacao = 'gravando', parou_em = null where id = ${G2}`,
      'gravação parada não volta a gravar', /não volta a gravar/i)
    conferir(true, 'a Bia pôde gravar depois que a Ana parou (uma de cada vez, não uma só)')

    titulo('SESSAO-64 · falhar: idempotente; gravação interrompida não conclui')
    await bd.exec(`delete from realtime.messages`)
    const f2 = (await um(`select public.plt_fn_chat_gravacao_falhar('${AUTH.bia}', ${G2}) as r`)).r
    conferir(f2.situacao === 'falhou' && (await sinais()).length === 0,
      'a Bia já tinha parado: falhou, sem aviso repetido (o "parou" já tinha saído)', JSON.stringify(f2))
    conferir((await um(`select public.plt_fn_chat_gravacao_falhar('${AUTH.bia}', ${G2}) as r`)).r.situacao === 'falhou',
      'falhar de novo: nada muda')
    await deveRecusar(`select public.plt_fn_chat_gravacao_concluir('${AUTH.bia}', ${G2}, 1, '${ARQ}')`,
      'gravação que falhou não conclui', /interrompida/i)

    // ---------------------------------------------------------------- e-mail
    titulo('SESSAO-64 · o e-mail: válido; de fora da empresa só com confirmação; e se o admin permitir')
    for (const [ruim, desc] of [
      ['nao-e-email', 'sem arroba'],
      ['a@b', 'sem domínio de verdade'],
      ['a b@domoby.com.br', 'com espaço'],
      [`${'x'.repeat(250)}@domoby.com.br`, 'comprido demais'],
      ["x'@domoby.com.br", 'com aspas'],
    ]) {
      await deveRecusar(`select public.plt_fn_chat_gravacao_iniciar('${AUTH.ana}', ${C1}, $$${ruim}$$, true)`,
        `e-mail inválido (${desc}) é recusado com mensagem humana`, /não parece um endereço válido/i)
    }
    await deveRecusar(`select public.plt_fn_chat_gravacao_iniciar('${AUTH.ana}', ${C1}, 'fulano@gmail.com', false)`,
      'e-mail de fora sem confirmar: "Este e-mail não é da Domoby. Confirme…"', /não é da Domoby/i)
    const g3 = await iniciar('ana', C1, '  Fulano@Gmail.com ', true)
    conferir(g3.destino === 'fulano@gmail.com' && g3.externo === true,
      'confirmado: grava, com o e-mail limpo (minúsculo, sem espaço) e marcado como de fora', JSON.stringify(g3))
    const log3 = await um(`select contexto from public.plt_logs_atividade where acao = 'chat_gravacao_iniciada'
                             and (contexto->>'gravacao_id')::bigint = ${g3.gravacao_id}`)
    conferir(log3.contexto.externo === true && log3.contexto.destino === 'fulano@gmail.com', 'a trilha marca o e-mail de fora')
    await bd.exec(`select public.plt_fn_chat_gravacao_falhar('${AUTH.ana}', ${g3.gravacao_id})`)
    const g4 = await iniciar('ana', C1, 'compras@domoby.com.br', false)
    conferir(g4.externo === false && g4.destino === 'compras@domoby.com.br',
      'outro e-mail da empresa: sem confirmação', JSON.stringify(g4))
    await bd.exec(`select public.plt_fn_chat_gravacao_falhar('${AUTH.ana}', ${g4.gravacao_id})`)

    // ---------------------------------------------------------------- configuração
    titulo('SESSAO-64 · a configuração: todos leem (no clique); só o admin muda — e vai para a trilha')
    try {
      await bd.exec(`set role authenticated`)
      await como('bia')
      const c = (await um(`select public.plt_fn_chat_gravacao_config() as r`)).r
      conferir(c.email_padrao === 'contato@domoby.com.br' && c.permitir_externo === true && c.dominio_empresa === 'domoby.com.br',
        'a Bia (operadora) lê a configuração', JSON.stringify(c))
      await deveRecusar(`select public.plt_fn_chat_gravacao_config_salvar('eu@gmail.com', true)`,
        'a Bia não muda a configuração', /(?:Só o administrador)|Você não tem a permissão de recuperar peça cancelada\.|Você não tem a permissão de criar canal de avisos\.|Você não tem a permissão de configurar o chat\./i)
      await deveRecusar(`select count(*) from public.plt_chat_gravacao_config`,
        'o navegador NÃO lê a tabela da configuração direto', /permission denied|permissão negada/i)
      await deveRecusar(`select count(*) from public.plt_chat_gravacoes`,
        'nem a das gravações', /permission denied|permissão negada/i)
      await deveRecusar(`select public.plt_fn_chat_gravacao_iniciar('${AUTH.bia}', ${C1})`,
        'o navegador não chama a porta de iniciar direto (passa pela função, que pede o envio ao n8n)',
        /permission denied|permissão negada/i)
      await como('adm')
      await deveRecusar(`select public.plt_fn_chat_gravacao_config_salvar('nao-e-email', true)`,
        'o admin digita um e-mail inválido: recusado', /não parece/i)
      const salvo = (await um(`select public.plt_fn_chat_gravacao_config_salvar(' Gravacoes@Domoby.com.br ', false) as r`)).r
      conferir(salvo.email_padrao === 'gravacoes@domoby.com.br' && salvo.permitir_externo === false,
        'o admin troca o e-mail padrão e proíbe e-mail de fora', JSON.stringify(salvo))
    } finally {
      await bd.exec(`reset role`)
      await como(null)
    }
    const logc = await um(`select usuario_id, contexto from public.plt_logs_atividade where acao = 'chat_gravacao_config' order by id desc limit 1`)
    conferir(logc?.usuario_id === P.adm && logc.contexto.permitir_externo === false, 'a mudança da configuração vai para a trilha', JSON.stringify(logc))
    await deveRecusar(`select public.plt_fn_chat_gravacao_iniciar('${AUTH.ana}', ${C1}, 'fulano@gmail.com', true)`,
      'com o "de fora" proibido, nem confirmando passa', /não permite enviar gravações para e-mail de fora/i)
    const g5 = await iniciar('ana', C1)
    conferir(g5.destino === 'gravacoes@domoby.com.br', 'o padrão novo vale na hora (veio da configuração, nada fixo no código)', JSON.stringify(g5))
    await bd.exec(`select public.plt_fn_chat_gravacao_falhar('${AUTH.ana}', ${g5.gravacao_id})`)
    await bd.exec(`update public.plt_chat_gravacao_config set email_padrao = 'contato@domoby.com.br', permitir_externo = true`)

    // ---------------------------------------------------------------- quem saiu sem avisar
    titulo('SESSAO-64 · a gravação de quem SAIU da chamada sem avisar não segura a vez (pelo fato)')
    const CG = Number((await um(`select public.plt_fn_chat_chamada_iniciar('${AUTH.ana}', ${GRUPO}, false) as r`)).r.chamada_id)
    await bd.exec(`select public.plt_fn_chat_chamada_entrar('${AUTH.bia}', ${CG})`)
    await bd.exec(`select public.plt_fn_chat_chamada_entrar('${AUTH.caio}', ${CG})`)
    const gg = await iniciar('caio', CG)
    conferir(gg.video === false && gg.titulo === 'Gravação — teste', 'chamada de voz: grava só o áudio (vídeo = falso); título do grupo', JSON.stringify(gg))
    await deveRecusar(`select public.plt_fn_chat_gravacao_iniciar('${AUTH.bia}', ${CG})`,
      'com o Caio dentro e gravando, a Bia não grava', /Gravação Caio já está gravando/)
    // o Caio fecha a aba à força: o LiveKit avisa que ele saiu
    await bd.exec(`select public.plt_fn_chat_chamada_aviso('plt-chamada-${CG}', 'participant_left', '${P.caio}')`)
    await bd.exec(`delete from realtime.messages`)
    const gb = await iniciar('bia', CG)
    conferir((await grav(gg.gravacao_id)).situacao === 'falhou' && Number(gb.gravacao_id) > Number(gg.gravacao_id),
      'a Bia grava: a do Caio (que saiu) virou "falhou"')
    s = await sinais()
    conferir(s.some((x) => x.payload.acao === 'parou' && Number(x.payload.gravacao_id) === Number(gg.gravacao_id)) &&
        s.some((x) => x.payload.acao === 'comecou' && Number(x.payload.gravacao_id) === Number(gb.gravacao_id)),
      'todos recebem "parou" (a do Caio) e "comecou" (a da Bia)', JSON.stringify(s.map((x) => x.payload.acao)))
    await deveRecusar(`select public.plt_fn_chat_gravacao_iniciar('${AUTH.caio}', ${CG})`,
      'quem saiu da chamada não grava (entre na chamada para gravar)', /Entre na chamada/i)
    await bd.exec(`select public.plt_fn_chat_gravacao_parar('${AUTH.bia}', ${gb.gravacao_id})`)

    // ---------------------------------------------------------------- leitura
    titulo('SESSAO-64 · as gravações da conversa: por cursor; o destino só para quem gravou; de fora não lê')
    try {
      await bd.exec(`set role authenticated`)
      await como('bia')
      const pg1 = await linhas(`select * from public.plt_fn_chat_gravacoes(${PART}, null, 3)`)
      conferir(pg1.length === 3 && pg1[0].gravacao_id > pg1[1].gravacao_id, 'a 1ª página (3), mais nova primeiro', JSON.stringify(pg1.map((x) => x.gravacao_id)))
      const daAna = pg1.find((x) => x.gravada_por === P.ana)
      conferir(!!daAna && daAna.destino === null, 'na gravação da Ana, a Bia não vê o e-mail de destino')
      const pg2 = await linhas(`select * from public.plt_fn_chat_gravacoes(${PART}, ${pg1[2].gravacao_id}, 3)`)
      const todas = [...pg1, ...pg2].map((x) => Number(x.gravacao_id))
      conferir(pg2.length === 2 && new Set(todas).size === 5, 'a 2ª página pelo cursor, sem repetir (5 gravações na particular)', JSON.stringify(todas))
      const concl = [...pg1, ...pg2].find((x) => Number(x.gravacao_id) === G1)
      conferir(concl?.link === `https://drive.google.com/file/d/${ARQ}/view` && concl.situacao === 'concluida' &&
          Number(concl.tamanho_bytes) === 52428800 && concl.duracao_s >= 0,
        'a concluída traz o link do Drive (calculado do id), o tamanho e a duração', JSON.stringify(concl))
      await como('ana')
      const minhas = await linhas(`select * from public.plt_fn_chat_gravacoes(${PART}, null, 50)`)
      conferir(minhas.filter((x) => x.gravada_por === P.ana).every((x) => x.destino),
        'a Ana vê o destino das gravações dela')
      await como('fora')
      await deveRecusar(`select * from public.plt_fn_chat_gravacoes(${PART})`,
        'quem não participa da conversa não lê as gravações', /não participa/i)
      await como('caio')
      await deveRecusar(`select * from public.plt_fn_chat_gravacoes(${PART})`,
        'o Caio (do grupo, não da particular) também não', /não participa/i)
      const tetoGrupo = await linhas(`select * from public.plt_fn_chat_gravacoes(${GRUPO}, null, 5000)`)
      conferir(tetoGrupo.length === 2, 'o Caio lê as do grupo (e o teto de 50 vale mesmo pedindo 5000)', String(tetoGrupo.length))
    } finally {
      await bd.exec(`reset role`)
      await como(null)
    }

    // ---------------------------------------------------------------- volume ×100
    titulo('SESSAO-64 · EXPLAIN com volume ×100 (≈ 73 mil gravações — 100 anos de 2 por dia)')
    // 1 ano estimado para 30 pessoas: ~730 gravações (2 por dia útil, folgado).
    // ×100 = 73 mil. Aqui: 100 mil chamadas no grupo + 73 mil gravações (uma a
    // cada chamada e pouco), o bastante para o plano escolher índice.
    const CF = Number((await um(`select coalesce(max(id), 0) as m from public.plt_chat_chamadas`)).m)
    await bd.exec(`
      -- (SESSAO-66: o aviso do push fica adiado para o fim da transação — dispara o pendente antes de mexer na tabela)
      set constraints all immediate;
      alter table public.plt_chat_chamadas disable trigger plt_chat_chamadas_guardar;
      -- SESSAO-66: o volume sintético não vira mensagem nem push (os gatilhos da junção ficam de fora só aqui)
      alter table public.plt_chat_chamadas disable trigger plt_chat_chamadas_na_conversa;
      alter table public.plt_chat_chamadas disable trigger plt_chat_chamadas_push;
      insert into public.plt_chat_chamadas (conversa_id, iniciada_por, video, situacao, criada_em, atendida_em, encerrada_em)
      select case when g % 3 = 0 then ${PART} else ${GRUPO} end, '${P.ana}', g % 2 = 0, 'encerrada',
             now() - (g || ' minutes')::interval, now() - (g || ' minutes')::interval,
             now() - (g || ' minutes')::interval + interval '5 minutes'
        from generate_series(1, 100000) g;
      alter table public.plt_chat_chamadas enable trigger plt_chat_chamadas_guardar;
      alter table public.plt_chat_chamadas enable trigger plt_chat_chamadas_na_conversa;
      alter table public.plt_chat_chamadas enable trigger plt_chat_chamadas_push;
      insert into public.plt_chat_gravacoes (chamada_id, gravada_por, video, destino, situacao, iniciada_em, parou_em,
                                             tamanho_bytes, drive_arquivo_id)
      select c.id, '${P.bia}', c.video, 'contato@domoby.com.br', 'concluida', c.atendida_em,
             c.atendida_em + interval '4 minutes', 80000000, 'arquivoDeTeste_' || c.id
        from public.plt_chat_chamadas c
       where c.id > ${CF} and c.id % 100 < 73;
      analyze public.plt_chat_chamadas;
      analyze public.plt_chat_gravacoes;
    `)
    const nG = (await um(`select count(*)::int as n from public.plt_chat_gravacoes`)).n
    console.log(`    gravações no volume: ${nG}`)
    // SESSAO-102: o índice (funcionamento) e o teto (velocidade) em conferências separadas
    async function medir(nome, sql) {
      const plano = (await linhas(`explain (analyze, buffers) ${sql}`)).map((l) => l['QUERY PLAN'])
      const tempo = velocidade.tempoDoPlano(plano)
      const seq = plano.some((l) => /Seq Scan on plt_chat_(gravacoes|chamadas)/.test(l))
      console.log(`    ${nome}: ${tempo.toFixed(2)} ms${seq ? ' (VARREDURA SEQUENCIAL)' : ''}`)
      for (const l of plano) console.log(`      ${l}`)
      conferir(!seq, `${nome}: pelo índice, sem varredura sequencial`)
      await velocidade(`${nome}: ≤ 50 ms`, async (n) => (n === 1 ? tempo
        : velocidade.tempoDoPlano(await linhas(`explain (analyze, buffers) ${sql}`))), (ms) => ms < 50)
    }
    const corpoLista = (cursor) => `
      select g.id, g.chamada_id, g.video, g.situacao, u.nome, g.iniciada_em, g.parou_em, g.tamanho_bytes, g.drive_arquivo_id
        from public.plt_chat_chamadas c
        join public.plt_chat_gravacoes g on g.chamada_id = c.id
        join public.plt_usuarios u on u.id = g.gravada_por
       where c.conversa_id = ${GRUPO} ${cursor}
       order by c.id desc, g.id desc limit 30`
    await medir('as gravações da conversa (1ª página)', corpoLista(''))
    const meio = await um(`select g.id, g.chamada_id from public.plt_chat_gravacoes g
                            join public.plt_chat_chamadas c on c.id = g.chamada_id
                           where c.conversa_id = ${GRUPO} order by g.id offset 20000 limit 1`)
    await medir('as gravações da conversa (página do meio, cursor)',
      corpoLista(`and c.id <= ${meio.chamada_id} and (g.chamada_id, g.id) < (${meio.chamada_id}, ${meio.id})`))
    await medir('quem está gravando esta chamada (ao iniciar)', `
      select g.id from public.plt_chat_gravacoes g where g.chamada_id = ${CG} and g.situacao = 'gravando'`)
    // SESSAO-102: a medida GRAVA — cada repetição volta ao ponto de antes da 1ª (chamada e
    // gravação desfeitas) e refaz tudo igual
    await bd.exec('savepoint s102_gravacao')
    await velocidade('as 4 idas da gravação, com o volume, em menos de 400 ms no total (≤ 100 ms cada)', async () => {
      const t0 = velocidade.agora()
      const CV = Number((await um(`select public.plt_fn_chat_chamada_iniciar('${AUTH.ana}', ${GRUPO}, true) as r`)).r.chamada_id)
      await bd.exec(`select public.plt_fn_chat_chamada_entrar('${AUTH.bia}', ${CV})`)
      const t1 = velocidade.agora()
      const gv = await iniciar('ana', CV)
      await bd.exec(`select public.plt_fn_chat_gravacao_parar('${AUTH.ana}', ${gv.gravacao_id})`)
      await bd.exec(`select public.plt_fn_chat_gravacao_dados('${AUTH.ana}', ${gv.gravacao_id})`)
      await bd.exec(`select public.plt_fn_chat_gravacao_concluir('${AUTH.ana}', ${gv.gravacao_id}, 1000, 'arquivoFinal_12345')`)
      const t = velocidade.agora() - t1
      console.log(`    iniciar + parar + dados + concluir a gravação, com o volume: ${t.toFixed(1)} ms no total (a chamada: ${(t1 - t0).toFixed(1)} ms)`)
      return t
    }, (t) => t < 400, { antesDeRepetir: () => bd.exec('rollback to savepoint s102_gravacao') })
    await bd.exec('release savepoint s102_gravacao')
    const tam = await um(`select pg_total_relation_size('public.plt_chat_gravacoes')::bigint as b,
                                 (select count(*) from public.plt_chat_gravacoes)::int as n`)
    const porLinha = Number(tam.b) / tam.n
    console.log(`    tamanho medido: ${porLinha.toFixed(0)} B por gravação (com os índices)`)
    console.log(`    estimativa 1 ano (730 gravações): ${((730 * porLinha) / 1024).toFixed(0)} kB — o arquivo em si fica no Google Drive`)
  } finally {
    // o bloco não deixa rastro para os blocos seguintes (o volume é grande)
    await bd.exec('rollback')
  }
}
