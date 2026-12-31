/**
 * SESSAO-63 · Chat 2.0 — chamadas de voz e vídeo (migration 20261201140000).
 *
 * Bloco próprio (arquivo separado) para não brigar com as frentes paralelas da
 * noite de 01/12 no arquivo grande da bateria: o `testar-migrations.mjs` só o
 * chama, com uma linha. Pessoas próprias (chamada.*), ids de sessão …ca0N.
 *
 * Prova: as portas da função do servidor (só a chave de serviço) — iniciar
 * toca cada participante pelo canal PESSOAL; uma chamada viva por conversa (a
 * 2ª pessoa entra na que existe); atender, recusar, cancelar, perdida (pelo
 * fato: os 45 s de quem liga OU a sala vazia do LiveKit — o segundo some);
 * entrar depois; sair; a guarda (nada se apaga, situação só anda para frente);
 * de fora da conversa não vê, não toca, não entra; as tabelas fechadas para o
 * navegador; a leitura por cursor; EXPLAIN com volume ×100.
 */
import { readFile } from 'node:fs/promises'
import path from 'node:path'

export default async function blocoChamadas({ bd, conferir, velocidade, titulo, MIGRATIONS }) {
  const linhas = async (sql) => (await bd.query(sql)).rows
  const um = async (sql) => (await linhas(sql))[0]
  async function deveRecusar(sql, descricao, padrao) {
    try {
      await bd.exec(sql)
      conferir(false, descricao, 'a operação passou, e não devia')
    } catch (erro) {
      conferir(padrao.test(erro.message), descricao, erro.message)
    }
  }

  const AUTH = {
    ana: '00000000-0000-0000-0000-00000000ca01',
    bia: '00000000-0000-0000-0000-00000000ca02',
    caio: '00000000-0000-0000-0000-00000000ca03',
    davi: '00000000-0000-0000-0000-00000000ca04',
    fora: '00000000-0000-0000-0000-00000000ca05',
    arq: '00000000-0000-0000-0000-00000000ca06',
  }
  const como = async (quem) =>
    bd.exec(`select set_config('request.jwt.claim.sub', '${quem ? AUTH[quem] : ''}', false)`)

  titulo('SESSAO-63 · chamadas: a migration roda de novo (idempotente) e as tabelas ficam fechadas')
  const SQL = await readFile(path.join(MIGRATIONS, '20261201140000_plt_chat_chamadas.sql'), 'utf8')
  await bd.exec(SQL)
  await bd.exec(SQL)
  conferir(true, 'a migration das chamadas rodou mais duas vezes sem erro')

  await bd.exec(`
    insert into public.plt_usuarios (nome, email, cpf, usuario, papel, auth_user_id) values
      ('Chamada Ana',  'chamada.ana@teste.com',  '963.000.001-01', 'chamada.ana',  'lider',    '${AUTH.ana}'),
      ('Chamada Bia',  'chamada.bia@teste.com',  '963.000.002-02', 'chamada.bia',  'operador', '${AUTH.bia}'),
      ('Chamada Caio', 'chamada.caio@teste.com', '963.000.003-03', 'chamada.caio', 'operador', '${AUTH.caio}'),
      ('Chamada Davi', 'chamada.davi@teste.com', '963.000.004-04', 'chamada.davi', 'operador', '${AUTH.davi}'),
      ('Chamada Fora', 'chamada.fora@teste.com', '963.000.005-05', 'chamada.fora', 'operador', '${AUTH.fora}'),
      ('Chamada Arq',  'chamada.arq@teste.com',  '963.000.006-06', 'chamada.arq',  'operador', '${AUTH.arq}')
    on conflict do nothing;
  `)
  const P = {}
  for (const k of Object.keys(AUTH)) {
    P[k] = (await um(`select id from public.plt_usuarios where usuario = 'chamada.${k}'`)).id
  }

  await como('ana')
  const PART = (await um(`select public.plt_fn_chat_abrir_particular('${P.bia}')::int as id`)).id
  const PART_ARQ = (await um(`select public.plt_fn_chat_abrir_particular('${P.arq}')::int as id`)).id
  const GRUPO = (
    await um(`select public.plt_fn_chat_criar_canal('Chamadas — teste',
                array['${P.bia}', '${P.caio}', '${P.davi}']::uuid[])::int as id`)
  ).id
  const AVISOS = (await um(`select id::int as id from public.plt_chat_conversas where tipo = 'avisos'`)).id
  await como(null)
  await bd.exec(`update public.plt_usuarios set ativo = false, arquivado_em = now() where id = '${P.arq}'`)

  const sinais = async () =>
    linhas(`select topic, payload from realtime.messages where event = 'chamada' order by inserted_at, id`)
  const chamada = async (id) =>
    um(`select situacao, atendida_em, encerrada_em from public.plt_chat_chamadas where id = ${id}`)
  const resposta = async (id, quem) =>
    (await um(`select resposta, entrou_em, saiu_em from public.plt_chat_chamada_participantes
                where chamada_id = ${id} and usuario_id = '${P[quem]}'`))

  // ---------------------------------------------------------------- permissões
  titulo('SESSAO-63 · só a função do servidor (chave de serviço) liga, atende, recusa e encerra')
  const priv = await linhas(`
    select p.proname,
           has_function_privilege('service_role', p.oid, 'execute') as servico,
           has_function_privilege('authenticated', p.oid, 'execute') as logado,
           has_function_privilege('anon', p.oid, 'execute') as anon
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and p.proname like 'plt\\_fn\\_chat\\_chamada\\_%'
       -- SESSAO-72: a porta de moderar (também só da chave de serviço) é provada no bloco dela
       and p.proname <> 'plt_fn_chat_chamada_moderar'`)
  conferir(
    priv.length === 5 && priv.every((f) => f.servico && !f.logado && !f.anon),
    'as 5 portas da função do servidor: só a chave de serviço executa (logado e anônimo, não)',
    JSON.stringify(priv),
  )
  const leitura = await linhas(`
    select p.proname, has_function_privilege('authenticated', p.oid, 'execute') as logado,
           has_function_privilege('anon', p.oid, 'execute') as anon
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and p.proname in ('plt_fn_chat_chamadas', 'plt_fn_chat_minhas_chamadas')`)
  conferir(
    leitura.length === 2 && leitura.every((f) => f.logado && !f.anon),
    'as 2 portas de leitura: logado executa; anônimo não',
    JSON.stringify(leitura),
  )
  try {
    await bd.exec(`set role authenticated`)
    await como('ana')
    await deveRecusar(
      `select count(*) from public.plt_chat_chamadas`,
      'o navegador NÃO lê a tabela das chamadas (só pelas portas)',
      /permission denied|permissão negada/i,
    )
    await deveRecusar(
      `select count(*) from public.plt_chat_chamada_participantes`,
      'nem a dos participantes',
      /permission denied|permissão negada/i,
    )
    await deveRecusar(
      `select public.plt_fn_chat_chamada_iniciar('${AUTH.ana}', ${PART}, false)`,
      'o navegador não chama a porta de iniciar direto (passa pela função, que emite a credencial)',
      /permission denied|permissão negada/i,
    )
  } finally {
    await bd.exec(`reset role`)
    await como(null)
  }

  // ---------------------------------------------------------------- 1:1
  titulo('SESSAO-63 · particular: ligar toca a outra pessoa pelo canal PESSOAL dela')
  await bd.exec(`delete from realtime.messages`)
  const r1 = (await um(`select public.plt_fn_chat_chamada_iniciar('${AUTH.ana}', ${PART}, true, 'aba-a1') as r`)).r
  const C1 = Number(r1.chamada_id)
  conferir(
    r1.nova === true && r1.sala === `plt-chamada-${C1}` && r1.video === true &&
      r1.situacao === 'tocando' && r1.eu_id === P.ana && r1.eu_nome === 'Chamada Ana',
    'iniciar devolve numa resposta só o que a função precisa para a credencial (sala, quem sou, vídeo)',
    JSON.stringify(r1),
  )
  let s = await sinais()
  conferir(
    s.length === 1 && s[0].topic === `plt-chat-u:${P.bia}` && s[0].payload.acao === 'tocar' &&
      s[0].payload.de_nome === 'Chamada Ana' && s[0].payload.video === true &&
      Number(s[0].payload.chamada_id) === C1,
    'UM sinal "tocar", só no canal da Bia, com quem liga e se é vídeo',
    JSON.stringify(s),
  )
  conferir((await resposta(C1, 'ana')).resposta === 'ligou' && (await resposta(C1, 'bia')).resposta === 'tocando',
    'a Ana "ligou" (já dentro) e a Bia está "tocando"')
  const log1 = await linhas(`select contexto from public.plt_logs_atividade
                              where acao = 'chat_chamada_iniciada' and (contexto->>'chamada_id')::bigint = ${C1}`)
  conferir(log1.length === 1 && log1[0].contexto.chamados === 1, 'a chamada foi para a trilha de atividade (sem conteúdo)', JSON.stringify(log1))

  titulo('SESSAO-63 · uma chamada viva por conversa: quem liga de novo ENTRA na que existe')
  await bd.exec(`delete from realtime.messages`)
  const r1b = (await um(`select public.plt_fn_chat_chamada_iniciar('${AUTH.bia}', ${PART}, false, 'aba-b1') as r`)).r
  conferir(Number(r1b.chamada_id) === C1 && r1b.nova === false && r1b.situacao === 'em_andamento',
    'a Bia apertou "ligar" na mesma conversa: entrou na chamada da Ana (atendeu), não nasceu outra',
    JSON.stringify(r1b))
  conferir(
    (await um(`select count(*)::int as n from public.plt_chat_chamadas where conversa_id = ${PART}`)).n === 1,
    'continua UMA chamada nessa conversa',
  )
  s = await sinais()
  conferir(
    s.length === 2 && s.every((x) => x.payload.acao === 'atendida' && x.payload.por === P.bia && x.payload.aparelho === 'aba-b1'),
    '"atendida" sai para os dois (com o aparelho que atendeu: as outras abas da Bia param de tocar)',
    JSON.stringify(s),
  )
  await deveRecusar(
    `insert into public.plt_chat_chamadas (conversa_id, iniciada_por, video) values (${PART}, '${P.ana}', false)`,
    'o banco recusa uma segunda chamada viva na mesma conversa (índice único)',
    /plt_chat_chamadas_viva_uq|duplicate|unique/i,
  )

  titulo('SESSAO-63 · particular: um sai, acaba para os dois; o aviso do LiveKit depois não faz nada')
  await bd.exec(`delete from realtime.messages`)
  const e1 = (await um(`select public.plt_fn_chat_chamada_encerrar('${AUTH.bia}', ${C1}, 'sair') as r`)).r
  const c1 = await chamada(C1)
  conferir(e1.situacao === 'encerrada' && c1.encerrada_em !== null && c1.atendida_em !== null,
    'a Bia saiu: chamada encerrada, com as horas', JSON.stringify(c1))
  conferir((await resposta(C1, 'ana')).saiu_em !== null, 'a Ana também foi marcada como saída')
  s = await sinais()
  conferir(s.some((x) => x.payload.acao === 'saiu') && s.filter((x) => x.payload.acao === 'encerrar').length === 2,
    '"saiu" e "encerrar" chegam aos dois', JSON.stringify(s.map((x) => x.payload.acao)))
  await bd.exec(`delete from realtime.messages`)
  const av = (await um(`select public.plt_fn_chat_chamada_aviso('plt-chamada-${C1}', 'room_finished') as r`)).r
  conferir(av === 'encerrada' && (await sinais()).length === 0,
    'o aviso "sala acabou" do LiveKit chegou depois: nada muda, nenhum sinal repetido')

  titulo('SESSAO-63 · recusar (particular): o toque para e a chamada termina recusada')
  await bd.exec(`delete from realtime.messages`)
  const C2 = Number((await um(`select public.plt_fn_chat_chamada_iniciar('${AUTH.ana}', ${PART}, false) as r`)).r.chamada_id)
  const rr = (await um(`select public.plt_fn_chat_chamada_recusar('${AUTH.bia}', ${C2}) as r`)).r
  conferir(rr.situacao === 'recusada' && (await resposta(C2, 'bia')).resposta === 'recusou',
    'a Bia recusou: chamada "recusada"', JSON.stringify(rr))
  s = await sinais()
  conferir(s.some((x) => x.payload.acao === 'recusou' && x.topic === `plt-chat-u:${P.ana}`),
    'a Ana recebe "recusou" (a tela dela mostra que a pessoa recusou)')
  await deveRecusar(
    `select public.plt_fn_chat_chamada_entrar('${AUTH.bia}', ${C2})`,
    'atender uma chamada que já terminou é recusado com mensagem humana',
    /já terminou/i,
  )

  titulo('SESSAO-63 · cancelar: só quem ligou, e só enquanto toca; quem foi chamado fica com "perdeu"')
  const C3 = Number((await um(`select public.plt_fn_chat_chamada_iniciar('${AUTH.ana}', ${PART}, false) as r`)).r.chamada_id)
  await deveRecusar(
    `select public.plt_fn_chat_chamada_encerrar('${AUTH.bia}', ${C3}, 'cancelar')`,
    'quem foi chamado não "cancela" (recusa)',
    /Só quem ligou/i,
  )
  await deveRecusar(
    `select public.plt_fn_chat_chamada_encerrar('${AUTH.ana}', ${C3}, 'sem_resposta')`,
    '"sem resposta" antes dos 40 s é recusado (o banco não acredita num relógio adiantado)',
    /ainda está tocando/i,
  )
  const ec = (await um(`select public.plt_fn_chat_chamada_encerrar('${AUTH.ana}', ${C3}, 'cancelar') as r`)).r
  conferir(ec.situacao === 'cancelada' && (await resposta(C3, 'bia')).resposta === 'perdeu',
    'a Ana cancelou: "cancelada", e a Bia fica com a chamada perdida', JSON.stringify(ec))

  titulo('SESSAO-63 · perdida pelo FATO: os 45 s de quem liga OU a sala vazia do LiveKit — o que vier primeiro')
  const C4 = Number((await um(`select public.plt_fn_chat_chamada_iniciar('${AUTH.ana}', ${PART}, true) as r`)).r.chamada_id)
  // o tempo passa (a guarda deixa mexer nas horas enquanto toca: simula 46 s)
  await bd.exec(`alter table public.plt_chat_chamadas disable trigger plt_chat_chamadas_guardar;
                 update public.plt_chat_chamadas set criada_em = now() - interval '46 seconds' where id = ${C4};
                 alter table public.plt_chat_chamadas enable trigger plt_chat_chamadas_guardar;`)
  const ep = (await um(`select public.plt_fn_chat_chamada_encerrar('${AUTH.ana}', ${C4}, 'sem_resposta') as r`)).r
  conferir(ep.situacao === 'perdida' && (await resposta(C4, 'bia')).resposta === 'perdeu',
    '45 s sem atender (o navegador de quem liga avisa): "perdida"', JSON.stringify(ep))
  await bd.exec(`delete from realtime.messages`)
  const av4 = (await um(`select public.plt_fn_chat_chamada_aviso('plt-chamada-${C4}', 'room_finished') as r`)).r
  conferir(av4 === 'perdida' && (await sinais()).length === 0, 'o aviso do LiveKit que chega depois some (nada repetido)')

  const C5 = Number((await um(`select public.plt_fn_chat_chamada_iniciar('${AUTH.ana}', ${PART}, false) as r`)).r.chamada_id)
  const av5 = (await um(`select public.plt_fn_chat_chamada_aviso('plt-chamada-${C5}', 'participant_left', '${P.ana}') as r`)).r
  conferir(av5 === 'perdida' && (await resposta(C5, 'bia')).resposta === 'perdeu',
    'quem ligou fechou a aba antes de atenderem (o LiveKit avisa que saiu): "perdida" para quem foi chamado', av5)
  const C6 = Number((await um(`select public.plt_fn_chat_chamada_iniciar('${AUTH.ana}', ${PART}, false) as r`)).r.chamada_id)
  const av6 = (await um(`select public.plt_fn_chat_chamada_aviso('plt-chamada-${C6}', 'room_finished') as r`)).r
  conferir(av6 === 'perdida', 'a sala acabou (vazia) antes de alguém atender: "perdida"', av6)
  conferir(
    (await um(`select public.plt_fn_chat_chamada_aviso('outra-sala', 'room_finished') as r`)).r === 'ignorado' &&
      (await um(`select public.plt_fn_chat_chamada_aviso('plt-chamada-999999999', 'room_finished') as r`)).r === 'ignorado',
    'sala que não é chamada da plataforma: ignorada',
  )

  // ---------------------------------------------------------------- grupo
  titulo('SESSAO-63 · grupo: toca todos; um atende; outro entra depois; recusar não derruba; acaba quando todos saem')
  await bd.exec(`delete from realtime.messages`)
  const G = (await um(`select public.plt_fn_chat_chamada_iniciar('${AUTH.ana}', ${GRUPO}, false) as r`)).r
  const CG = Number(G.chamada_id)
  s = await sinais()
  conferir(s.length === 3 && s.every((x) => x.payload.acao === 'tocar' && x.payload.tipo_conversa === 'canal' &&
      x.payload.nome_conversa === 'Chamadas — teste'),
    'toca para os 3 do grupo (com o nome do grupo), não para quem ligou', JSON.stringify(s.map((x) => x.topic)))
  await bd.exec(`select public.plt_fn_chat_chamada_entrar('${AUTH.bia}', ${CG}, 'aba-b')`)
  await bd.exec(`select public.plt_fn_chat_chamada_recusar('${AUTH.caio}', ${CG})`)
  conferir((await chamada(CG)).situacao === 'em_andamento' && (await resposta(CG, 'caio')).resposta === 'recusou',
    'a Bia atendeu (em andamento) e o Caio recusou — a chamada segue')
  await bd.exec(`select public.plt_fn_chat_chamada_encerrar('${AUTH.bia}', ${CG}, 'sair')`)
  conferir((await chamada(CG)).situacao === 'em_andamento', 'a Bia saiu, a Ana continua: a chamada do grupo segue')
  const dv = (await um(`select public.plt_fn_chat_chamada_iniciar('${AUTH.davi}', ${GRUPO}, true, 'aba-d') as r`)).r
  conferir(Number(dv.chamada_id) === CG && dv.nova === false && (await resposta(CG, 'davi')).resposta === 'atendeu',
    'o Davi apertou "ligar" depois: ENTROU na chamada que já estava em andamento')
  await bd.exec(`select public.plt_fn_chat_chamada_entrar('${AUTH.bia}', ${CG}, 'aba-b2')`)
  const rb = await resposta(CG, 'bia')
  conferir(rb.saiu_em === null && rb.entrou_em !== null, 'a Bia voltou (entrar de novo): está dentro outra vez, a primeira entrada não muda')
  await bd.exec(`select public.plt_fn_chat_chamada_encerrar('${AUTH.ana}', ${CG}, 'sair')`)
  await bd.exec(`select public.plt_fn_chat_chamada_aviso('plt-chamada-${CG}', 'participant_left', '${P.bia}')`)
  conferir((await chamada(CG)).situacao === 'em_andamento', 'ainda tem o Davi: segue')
  await bd.exec(`select public.plt_fn_chat_chamada_encerrar('${AUTH.davi}', ${CG}, 'sair')`)
  conferir((await chamada(CG)).situacao === 'encerrada', 'o último saiu: encerrada')

  titulo('SESSAO-63 · grupo: todos recusam → "recusada"')
  const CR = Number((await um(`select public.plt_fn_chat_chamada_iniciar('${AUTH.ana}', ${GRUPO}, false) as r`)).r.chamada_id)
  await bd.exec(`select public.plt_fn_chat_chamada_recusar('${AUTH.bia}', ${CR})`)
  await bd.exec(`select public.plt_fn_chat_chamada_recusar('${AUTH.caio}', ${CR})`)
  conferir((await chamada(CR)).situacao === 'tocando', 'dois recusaram, um ainda toca: segue tocando')
  await bd.exec(`select public.plt_fn_chat_chamada_recusar('${AUTH.davi}', ${CR})`)
  conferir((await chamada(CR)).situacao === 'recusada', 'o último recusou: "recusada"')

  // ---------------------------------------------------------------- de fora
  titulo('SESSAO-63 · de fora da conversa: não liga, não toca, não entra, não recusa, não lê')
  const CF = Number((await um(`select public.plt_fn_chat_chamada_iniciar('${AUTH.ana}', ${GRUPO}, false) as r`)).r.chamada_id)
  conferir(
    (await um(`select count(*)::int as n from realtime.messages where topic = 'plt-chat-u:${P.fora}'`)).n === 0,
    'quem não participa NÃO recebe o toque',
  )
  await deveRecusar(`select public.plt_fn_chat_chamada_iniciar('${AUTH.fora}', ${GRUPO}, false)`,
    'não liga numa conversa de que não participa', /não participa desta conversa/i)
  await deveRecusar(`select public.plt_fn_chat_chamada_entrar('${AUTH.fora}', ${CF})`,
    'não entra na chamada (a função não emite a credencial)', /não participa desta conversa/i)
  await deveRecusar(`select public.plt_fn_chat_chamada_recusar('${AUTH.fora}', ${CF})`,
    'não recusa', /não participa desta chamada/i)
  await deveRecusar(`select public.plt_fn_chat_chamada_encerrar('${AUTH.fora}', ${CF}, 'sair')`,
    'não encerra', /não participa desta chamada/i)
  await deveRecusar(`select public.plt_fn_chat_chamada_entrar('00000000-0000-0000-0000-0000000000ff', ${CF})`,
    'login sem cadastro ativo: recusado', /Entre de novo/i)
  await deveRecusar(`select public.plt_fn_chat_chamada_iniciar('${AUTH.ana}', ${AVISOS}, false)`,
    'os Avisos gerais não têm chamada', /não tem chamadas/i)
  await deveRecusar(`select public.plt_fn_chat_chamada_iniciar('${AUTH.ana}', ${PART_ARQ}, false)`,
    'particular com pessoa arquivada: não liga', /não está ativa/i)
  try {
    await bd.exec(`set role authenticated`)
    await como('fora')
    await deveRecusar(`select * from public.plt_fn_chat_chamadas(${GRUPO})`,
      'a porta de leitura recusa quem não participa', /não participa/i)
    await como('fora')
    const minhas = await linhas(`select * from public.plt_fn_chat_minhas_chamadas()`)
    conferir(minhas.length === 0, '"minhas chamadas" de quem nunca foi chamado: vazio')
  } finally {
    await bd.exec(`reset role`)
    await como(null)
  }
  await bd.exec(`select public.plt_fn_chat_chamada_encerrar('${AUTH.ana}', ${CF}, 'cancelar')`)

  titulo('SESSAO-63 · a guarda: nada se apaga; a situação só anda para frente')
  await deveRecusar(`delete from public.plt_chat_chamadas where id = ${C1}`, 'chamada não se apaga', /não se apaga/i)
  await deveRecusar(`delete from public.plt_chat_chamada_participantes where chamada_id = ${C1}`,
    'participante de chamada não se apaga', /não se apaga/i)
  await deveRecusar(`update public.plt_chat_chamadas set situacao = 'tocando', encerrada_em = null where id = ${C1}`,
    'chamada terminada não volta a tocar', /terminada não muda/i)
  await deveRecusar(`update public.plt_chat_chamadas set video = false where id = ${C1}`,
    'voz/vídeo, conversa e quem ligou não mudam', /só a situação e as horas/i)

  // ---------------------------------------------------------------- leitura
  titulo('SESSAO-63 · leitura por cursor: as chamadas da conversa e "minhas chamadas"')
  try {
    await bd.exec(`set role authenticated`)
    await como('bia')
    const pag1 = await linhas(`select * from public.plt_fn_chat_chamadas(${PART}, null, 3)`)
    const pag2 = await linhas(`select * from public.plt_fn_chat_chamadas(${PART}, ${pag1[2]?.chamada_id ?? 0}, 3)`)
    const todas = [...pag1, ...pag2].map((x) => Number(x.chamada_id))
    conferir(pag1.length === 3 && pag2.length === 3 && new Set(todas).size === 6 &&
        todas.every((v, i, a) => i === 0 || v < a[i - 1]),
      'duas páginas de 3, sem repetir, da mais nova para a mais antiga', JSON.stringify(todas))
    const umaC1 = [...pag1, ...pag2].find((x) => Number(x.chamada_id) === C1)
    conferir(umaC1 && umaC1.duracao_s !== null && umaC1.duracao_s >= 0 && umaC1.participantes === 2 &&
        umaC1.minha_resposta === 'atendeu' && umaC1.iniciada_nome === 'Chamada Ana',
      'cada linha traz a duração calculada, quantos participaram e a minha resposta', JSON.stringify(umaC1))
    const teto = await linhas(`select * from public.plt_fn_chat_chamadas(${PART}, null, 999)`)
    conferir(teto.length <= 50, 'o teto da página é do banco (50)')
    const minhas = await linhas(`select * from public.plt_fn_chat_minhas_chamadas(null, 30)`)
    conferir(minhas.length >= 8 && minhas.some((x) => x.tipo_conversa === 'particular' && x.titulo === 'Chamada Ana') &&
        minhas.some((x) => x.tipo_conversa === 'canal' && x.titulo === 'Chamadas — teste'),
      '"minhas chamadas" da Bia: as particulares (com o nome da outra pessoa) e as do grupo', String(minhas.length))
  } finally {
    await bd.exec(`reset role`)
    await como(null)
  }

  // ---------------------------------------------------------------- volume ×100
  titulo('SESSAO-63 · EXPLAIN com volume ×100 (≈ 730 mil chamadas — 100 anos de 20 por dia)')
  // 1 ano estimado para 30 pessoas: ~7.300 chamadas (20 por dia) e ~22 mil
  // participantes. ×100 = 730 mil chamadas e ~2,2 milhões de participantes —
  // aqui, 200 mil chamadas na conversa de teste + participantes, o bastante
  // para o plano escolher índice e a medida valer.
  await bd.exec(`
    -- (SESSAO-66: o aviso do push fica adiado para o fim da transação — dispara o pendente antes de mexer na tabela)
    set constraints all immediate;
    alter table public.plt_chat_chamadas disable trigger plt_chat_chamadas_guardar;
      -- SESSAO-66: o volume sintético não vira mensagem nem push (os gatilhos da junção ficam de fora só aqui)
      alter table public.plt_chat_chamadas disable trigger plt_chat_chamadas_na_conversa;
      alter table public.plt_chat_chamadas disable trigger plt_chat_chamadas_push;
    insert into public.plt_chat_chamadas (conversa_id, iniciada_por, video, situacao, criada_em, atendida_em, encerrada_em)
    select case when g % 4 = 0 then ${PART} else ${GRUPO} end, '${P.ana}', g % 2 = 0, 'encerrada',
           now() - (g || ' minutes')::interval, now() - (g || ' minutes')::interval,
           now() - (g || ' minutes')::interval + interval '3 minutes'
      from generate_series(1, 200000) g;
    insert into public.plt_chat_chamada_participantes (chamada_id, usuario_id, resposta, entrou_em, saiu_em)
    select c.id, x.u, 'atendeu', c.criada_em, c.encerrada_em
      from public.plt_chat_chamadas c
      cross join (values ('${P.bia}'::uuid), ('${P.caio}'::uuid)) x(u)
     where c.id > ${CF}
    on conflict do nothing;
    alter table public.plt_chat_chamadas enable trigger plt_chat_chamadas_guardar;
      alter table public.plt_chat_chamadas enable trigger plt_chat_chamadas_na_conversa;
      alter table public.plt_chat_chamadas enable trigger plt_chat_chamadas_push;
    analyze public.plt_chat_chamadas;
    analyze public.plt_chat_chamada_participantes;
  `)
  // SESSAO-102: o índice (funcionamento) e o teto (velocidade) em conferências separadas;
  // a 1ª medida é o plano mostrado, a repetição lê o plano de novo
  async function medir(nome, sql) {
    const plano = (await linhas(`explain (analyze, buffers) ${sql}`)).map((l) => l['QUERY PLAN'])
    const tempo = velocidade.tempoDoPlano(plano)
    const seq = plano.some((l) => /Seq Scan on plt_chat_chamada/.test(l))
    console.log(`    ${nome}: ${tempo.toFixed(2)} ms${seq ? ' (VARREDURA SEQUENCIAL)' : ''}`)
    for (const l of plano) console.log(`      ${l}`)
    conferir(!seq, `${nome}: pelo índice, sem varredura sequencial`)
    await velocidade(`${nome}: ≤ 50 ms`, async (n) => (n === 1 ? tempo
      : velocidade.tempoDoPlano(await linhas(`explain (analyze, buffers) ${sql}`))), (ms) => ms < 50)
  }
  await medir('as chamadas da conversa (1ª página)', `
    select c.id, c.video, c.situacao, u.nome,
           (select count(*) from public.plt_chat_chamada_participantes p where p.chamada_id = c.id),
           (select p.resposta from public.plt_chat_chamada_participantes p where p.chamada_id = c.id and p.usuario_id = '${P.bia}')
      from public.plt_chat_chamadas c join public.plt_usuarios u on u.id = c.iniciada_por
     where c.conversa_id = ${GRUPO} order by c.id desc limit 30`)
  await medir('as chamadas da conversa (página do meio, cursor)', `
    select c.id from public.plt_chat_chamadas c
     where c.conversa_id = ${GRUPO} and c.id < ${CF + 100000} order by c.id desc limit 30`)
  await medir('minhas chamadas (1ª página)', `
    select c.id, cv.tipo, m.resposta
      from (select p.chamada_id, p.resposta from public.plt_chat_chamada_participantes p
             where p.usuario_id = '${P.bia}' order by p.chamada_id desc limit 30) m
      join public.plt_chat_chamadas c on c.id = m.chamada_id
      join public.plt_chat_conversas cv on cv.id = c.conversa_id
     order by c.id desc`)
  await medir('a chamada viva da conversa (ao ligar)', `
    select c.id from public.plt_chat_chamadas c
     where c.conversa_id = ${GRUPO} and c.situacao in ('tocando', 'em_andamento')`)
  // SESSAO-102: a medida GRAVA. Cada repetição é OUTRA chamada igual (iniciar, atender, as 2
  // saídas): a anterior já terminou, e nada depois daqui conta as chamadas do grupo
  await velocidade('as 4 escritas, com o volume, em menos de 400 ms no total (≤ 100 ms cada)', async () => {
    const t0 = velocidade.agora()
    const D = (await um(`select public.plt_fn_chat_chamada_iniciar('${AUTH.ana}', ${GRUPO}, true) as r`)).r
    await bd.exec(`select public.plt_fn_chat_chamada_entrar('${AUTH.bia}', ${D.chamada_id})`)
    await bd.exec(`select public.plt_fn_chat_chamada_encerrar('${AUTH.ana}', ${D.chamada_id}, 'sair')`)
    await bd.exec(`select public.plt_fn_chat_chamada_encerrar('${AUTH.bia}', ${D.chamada_id}, 'sair')`)
    const t = velocidade.agora() - t0
    console.log(`    iniciar + atender + 2 saídas com o volume: ${t.toFixed(1)} ms no total`)
    return t
  }, (t) => t < 400)
  const tam = await um(`select pg_total_relation_size('public.plt_chat_chamadas')::bigint as c,
                               pg_total_relation_size('public.plt_chat_chamada_participantes')::bigint as p,
                               (select count(*) from public.plt_chat_chamadas)::int as nc,
                               (select count(*) from public.plt_chat_chamada_participantes)::int as np`)
  const porChamada = Number(tam.c) / tam.nc
  const porPart = Number(tam.p) / tam.np
  console.log(`    tamanho medido: ${(porChamada).toFixed(0)} B por chamada e ${(porPart).toFixed(0)} B por participante (com os índices)`)
  console.log(`    estimativa 1 ano (7.300 chamadas, 3 pessoas cada): ${((7300 * porChamada + 21900 * porPart) / 1048576).toFixed(1)} MB`)
}
