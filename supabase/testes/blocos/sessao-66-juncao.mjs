/**
 * SESSAO-66 · Chat 2.0 — a junção + as notificações (migration 20261201160000).
 *
 * Bloco próprio (arquivo separado, como os das chamadas e da gravação): o
 * `testar-migrations.mjs` só o chama, com uma linha. Pessoas próprias
 * (juncao.*), ids de sessão …6606aN. Tudo dentro de uma transação desfeita no fim.
 *
 * Prova: a página de mensagens juntou as duas frentes (o "ouvido" do áudio e a
 * enquete/ciência dos grupos); a chamada vira UMA mensagem na conversa que anda
 * com ela (tocando → em andamento → encerrada com a duração; recusada;
 * perdida) e mostra a resposta de quem lê; ninguém forja mensagem de chamada;
 * a gravação concluída vira aviso de sistema; o push: as assinaturas (ligar,
 * trocar as chaves, desligar, trilha), as portas fechadas (só a chave de
 * serviço com o segredo certo), a regra de quem recebe (autor não, silenciada
 * não, menção fura, conta do tablet não), as mortas saem, a chamada tocando
 * chega só em quem está tocando; desligado ou sem pg_net não chama nada.
 */
import { readFile } from 'node:fs/promises'
import path from 'node:path'

export default async function blocoJuncao({ bd, conferir, velocidade, titulo, MIGRATIONS }) {
  const linhas = async (sql) => (await bd.query(sql)).rows
  const um = async (sql) => (await linhas(sql))[0]
  async function deveRecusar(sql, descricao, padrao) {
    await bd.exec('savepoint s66')
    try {
      await bd.exec(sql)
      conferir(false, descricao, 'a operação passou, e não devia')
    } catch (erro) {
      conferir(padrao.test(erro.message), descricao, erro.message)
    }
    await bd.exec('rollback to savepoint s66')
  }

  const AUTH = {
    ana: '00000000-0000-0000-0000-0000006606a1',
    bia: '00000000-0000-0000-0000-0000006606a2',
    caio: '00000000-0000-0000-0000-0000006606a3',
    fora: '00000000-0000-0000-0000-0000006606a4',
    tab: '00000000-0000-0000-0000-0000006606a5',
  }
  const como = async (quem) =>
    bd.exec(`select set_config('request.jwt.claim.sub', '${quem ? AUTH[quem] : ''}', false)`)

  await bd.exec('begin')
  try {
    titulo('SESSAO-66 · junção: a migration roda de novo (idempotente) e as tabelas novas ficam fechadas')
    const SQL = await readFile(path.join(MIGRATIONS, '20261201160000_plt_chat2_juncao_notificacoes.sql'), 'utf8')
    await bd.exec(SQL)
    await bd.exec(SQL)
    conferir(true, 'a migration da junção rodou mais duas vezes sem erro')
    const cfg = await um(`select count(*)::int as n, bool_or(ligado) as ligado, min(length(segredo))::int as tam
                            from public.plt_chat_push_config`)
    conferir(cfg.n === 1 && cfg.ligado === false && cfg.tam >= 64,
      'a configuração do push nasce com UMA linha, DESLIGADA, com um segredo comprido', JSON.stringify(cfg))
    const tabs = await linhas(`
      select t, has_table_privilege('authenticated', t, 'select') as sel, has_table_privilege('anon', t, 'select') as anon,
             (select relrowsecurity from pg_class where oid = t::regclass) as rls
        from unnest(array['public.plt_chat_push_assinaturas', 'public.plt_chat_push_config']) t`)
    conferir(tabs.every((x) => !x.sel && !x.anon && x.rls),
      'as duas tabelas do push: RLS ligada e nenhum select direto (logado ou anônimo)', JSON.stringify(tabs))

    // ------------------------------------------------------------- a página junta
    titulo('SESSAO-66 · a página de mensagens junta as frentes (arquivos + grupos + chamada)')
    const src = await um(`select prosrc from pg_proc where proname = 'plt_fn_chat_mensagens_v2'`)
    conferir(/plt_chat_ouvidos/.test(src.prosrc) && /fn_chat_resultado_enquete/.test(src.prosrc) &&
        /plt_chat_ciencias/.test(src.prosrc) && /minha_resposta/.test(src.prosrc),
      'a versão que vale tem o "ouvido" do áudio, a enquete, a ciência e a resposta da chamada (nenhuma frente apagou a outra)')

    await bd.exec(`
      insert into public.plt_usuarios (nome, email, cpf, usuario, papel, auth_user_id) values
        ('Junção Ana',  'juncao.ana@teste.com',  '966.413.579-21', 'juncao.ana',  'lider',    '${AUTH.ana}'),
        ('Junção Bia',  'juncao.bia@teste.com',  '966.852.741-32', 'juncao.bia',  'operador', '${AUTH.bia}'),
        ('Junção Caio', 'juncao.caio@teste.com', '966.159.357-43', 'juncao.caio', 'operador', '${AUTH.caio}'),
        ('Junção Fora', 'juncao.fora@teste.com', '966.753.951-54', 'juncao.fora', 'operador', '${AUTH.fora}'),
        ('Junção Tablet', 'juncao.tab@teste.com', '966.246.813-65', 'juncao.tab', 'operador', '${AUTH.tab}');
    `)
    const P = {}
    // (cada CPF termina diferente: o PIN de busca sai dos dígitos finais e é único)
    for (const k of Object.keys(AUTH)) {
      P[k] = (await um(`select id from public.plt_usuarios where usuario = 'juncao.${k}'`)).id
    }
    await bd.exec(`update public.plt_usuarios set conta_tablet = true where id = '${P.tab}'`)
    await como('ana')
    const PART = (await um(`select public.plt_fn_chat_abrir_particular('${P.bia}')::int as id`)).id
    const GRUPO = (
      await um(`select public.plt_fn_chat_criar_canal('Junção — teste', array['${P.bia}', '${P.caio}', '${P.tab}']::uuid[])::int as id`)
    ).id
    await como(null)

    const msgsChamada = async (conversa) =>
      linhas(`select id, autor_id, dados from public.plt_chat_mensagens where conversa_id = ${conversa} and tipo = 'chamada' order by id`)

    // ------------------------------------------------------------- chamada na conversa
    titulo('SESSAO-66 · a chamada vira UMA mensagem na conversa e anda com ela')
    const C1 = Number((await um(`select public.plt_fn_chat_chamada_iniciar('${AUTH.ana}', ${PART}, false) as r`)).r.chamada_id)
    let m = await msgsChamada(PART)
    conferir(m.length === 1 && m[0].autor_id === P.ana && Number(m[0].dados.chamada_id) === C1 &&
        m[0].dados.situacao === 'tocando' && m[0].dados.video === false,
      'ao ligar: a mensagem "chamada de voz" nasce na conversa, assinada por quem ligou, tocando', JSON.stringify(m))
    await bd.exec(`select public.plt_fn_chat_chamada_entrar('${AUTH.bia}', ${C1})`)
    m = await msgsChamada(PART)
    conferir(m.length === 1 && m[0].dados.situacao === 'em_andamento',
      'atendeu: a MESMA mensagem passa a "em andamento" (nada duplicado)', JSON.stringify(m))
    await bd.exec(`select public.plt_fn_chat_chamada_encerrar('${AUTH.ana}', ${C1}, 'sair')`)
    m = await msgsChamada(PART)
    // (o banco de teste roda numa transação só: now() não anda — a duração dá 0 s, mas vem)
    conferir(m.length === 1 && m[0].dados.situacao === 'encerrada' && typeof m[0].dados.duracao_s === 'number',
      'desligou: "encerrada" com a duração (atendida → encerrada) nos dados', JSON.stringify(m))
    await como('bia')
    const pagBia = (await um(`select public.plt_fn_chat_mensagens_v2(${PART}) as r`)).r
    const naPag = pagBia.mensagens.find((x) => x.tipo === 'chamada')
    conferir(naPag && naPag.minha_resposta === 'atendeu' && naPag.dados.situacao === 'encerrada',
      'na página da Bia: a chamada com "minha_resposta" = atendeu (a tela escreve do ponto de vista dela)', JSON.stringify(naPag))
    await como(null)

    const C2 = Number((await um(`select public.plt_fn_chat_chamada_iniciar('${AUTH.ana}', ${PART}, true) as r`)).r.chamada_id)
    await bd.exec(`select public.plt_fn_chat_chamada_recusar('${AUTH.bia}', ${C2})`)
    m = (await msgsChamada(PART)).filter((x) => Number(x.dados.chamada_id) === C2)
    conferir(m.length === 1 && m[0].dados.situacao === 'recusada' && m[0].dados.video === true && !('duracao_s' in m[0].dados),
      'chamada de vídeo recusada: "recusada", sem duração', JSON.stringify(m))

    const C3 = Number((await um(`select public.plt_fn_chat_chamada_iniciar('${AUTH.ana}', ${GRUPO}, false) as r`)).r.chamada_id)
    await bd.exec(`select public.plt_fn_chat_chamada_encerrar('${AUTH.ana}', ${C3}, 'cancelar')`)
    m = (await msgsChamada(GRUPO)).filter((x) => Number(x.dados.chamada_id) === C3)
    await como('caio')
    const pagCaio = (await um(`select public.plt_fn_chat_mensagens_v2(${GRUPO}) as r`)).r
    const doCaio = pagCaio.mensagens.find((x) => x.tipo === 'chamada')
    await como(null)
    conferir(m.length === 1 && m[0].dados.situacao === 'cancelada' && doCaio?.minha_resposta === 'perdeu',
      'grupo: quem ligou desistiu → "cancelada"; para o Caio, "perdeu" (a tela escreve "Chamada perdida")',
      JSON.stringify({ m, doCaio }))

    titulo('SESSAO-66 · ninguém forja mensagem de chamada')
    await como('ana')
    await deveRecusar(`select public.plt_fn_chat_enviar_v2(${PART}, 'chamada', '', '{"chamada_id": 1, "video": false, "situacao": "encerrada"}'::jsonb)`,
      'a porta de envio recusa o tipo chamada (só a maquinaria grava)', /não se envia por aqui/i)
    await como(null)
    await deveRecusar(`insert into public.plt_chat_mensagens (conversa_id, autor_id, tipo, texto, dados)
                         values (${PART}, '${P.ana}', 'chamada', '', '{"chamada_id": 1, "video": false, "situacao": "inventada"}')`,
      'o validador recusa situação inventada', /formato que o chat não aceita/i)
    await deveRecusar(`insert into public.plt_chat_mensagens (conversa_id, autor_id, tipo, texto, dados)
                         values (${PART}, '${P.ana}', 'chamada', '', '{"chamada_id": 1, "video": false, "situacao": "encerrada", "link": "x"}')`,
      'o validador recusa campo a mais nos dados', /formato que o chat não aceita/i)

    // ------------------------------------------------------------- gravação
    titulo('SESSAO-66 · a gravação concluída vira aviso de sistema na conversa')
    const C4 = Number((await um(`select public.plt_fn_chat_chamada_iniciar('${AUTH.ana}', ${PART}, true) as r`)).r.chamada_id)
    await bd.exec(`select public.plt_fn_chat_chamada_entrar('${AUTH.bia}', ${C4})`)
    const g = (await um(`select public.plt_fn_chat_gravacao_iniciar('${AUTH.ana}', ${C4}, null, false) as r`)).r
    await bd.exec(`select public.plt_fn_chat_gravacao_parar('${AUTH.ana}', ${g.gravacao_id})`)
    let sis = await linhas(`select dados from public.plt_chat_mensagens where conversa_id = ${PART} and tipo = 'sistema'
                              and dados->>'acao' = 'gravou_chamada'`)
    conferir(sis.length === 0, 'parar ainda não avisa (o arquivo não chegou ao Drive)')
    await bd.exec(`select public.plt_fn_chat_gravacao_concluir('${AUTH.ana}', ${g.gravacao_id}, 1000, 'arquivoJuncao_12345')`)
    await bd.exec(`select public.plt_fn_chat_gravacao_concluir('${AUTH.ana}', ${g.gravacao_id}, 1000, 'arquivoJuncao_12345')`)
    sis = await linhas(`select autor_id, dados from public.plt_chat_mensagens where conversa_id = ${PART} and tipo = 'sistema'
                          and dados->>'acao' = 'gravou_chamada'`)
    conferir(sis.length === 1 && sis[0].autor_id === P.ana && sis[0].dados.destino === 'contato@domoby.com.br' && sis[0].dados.video === true,
      'concluída: UM aviso "Ana gravou a chamada · enviada para contato@…" (concluir de novo não repete)', JSON.stringify(sis))
    // e-mail digitado (de fora do padrão): o aviso a todos NÃO mostra o endereço
    const C6 = Number((await um(`select public.plt_fn_chat_chamada_iniciar('${AUTH.ana}', ${PART}, false) as r`)).r.chamada_id)
    await bd.exec(`select public.plt_fn_chat_chamada_entrar('${AUTH.bia}', ${C6})`)
    const g2 = (await um(`select public.plt_fn_chat_gravacao_iniciar('${AUTH.ana}', ${C6}, 'fulano@domoby.com.br', false) as r`)).r
    await bd.exec(`select public.plt_fn_chat_gravacao_concluir('${AUTH.ana}', ${g2.gravacao_id}, 1000, 'arquivoJuncao_67890')`)
    const sis2 = await linhas(`select dados from public.plt_chat_mensagens where conversa_id = ${PART} and tipo = 'sistema'
                                 and dados->>'acao' = 'gravou_chamada' order by id desc limit 1`)
    conferir(sis2.length === 1 && sis2[0].dados.destino == null,
      'gravação para um e-mail digitado: o aviso a todos não mostra o endereço (só quem gravou sabe)', JSON.stringify(sis2))

    // ------------------------------------------------------------- push: portas
    titulo('SESSAO-66 · push: as portas (logado assina; só a chave de serviço envia)')
    const priv = await linhas(`
      select p.proname,
             has_function_privilege('service_role', p.oid, 'execute') as servico,
             has_function_privilege('authenticated', p.oid, 'execute') as logado,
             has_function_privilege('anon', p.oid, 'execute') as anon
        from pg_proc p join pg_namespace n on n.oid = p.pronamespace
       where n.nspname = 'public' and p.proname like 'plt_fn_chat_push_%'`)
    const servico = priv.filter((x) => ['plt_fn_chat_push_mensagem', 'plt_fn_chat_push_chamada', 'plt_fn_chat_push_resultado'].includes(x.proname))
    const nav = priv.filter((x) => ['plt_fn_chat_push_assinar', 'plt_fn_chat_push_cancelar', 'plt_fn_chat_push_meus'].includes(x.proname))
    conferir(servico.length === 3 && servico.every((x) => x.servico && !x.logado && !x.anon),
      'as 3 portas da função do servidor: só a chave de serviço', JSON.stringify(servico))
    conferir(nav.length === 3 && nav.every((x) => x.logado && !x.anon),
      'as 3 portas do navegador (ligar, desligar, meus aparelhos): logado sim, anônimo não', JSON.stringify(nav))

    const ENDP = (k) => `https://fcm.googleapis.com/fcm/send/teste-${k}-0123456789`
    const P256 = 'BOr8' + 'a'.repeat(83)
    const assinar = async (quem, k) => {
      await como(quem)
      const r = (await um(`select public.plt_fn_chat_push_assinar('${ENDP(k)}', '${P256}', 'auth-${k}-abcdef', 'Chrome no Windows') as r`)).r
      await como(null)
      return r
    }
    titulo('SESSAO-66 · push: ligar, trocar as chaves, desligar — com a trilha')
    await como(null)
    await deveRecusar(`select public.plt_fn_chat_push_assinar('${ENDP('x')}', '${P256}', 'auth-x-abcdef')`,
      'sem login não liga', /Entre na plataforma/)
    const a1 = await assinar('bia', 'bia')
    const a1b = await assinar('bia', 'bia')
    let n = await um(`select count(*)::int as n from public.plt_chat_push_assinaturas where usuario_id = '${P.bia}'`)
    conferir(Number(a1.id) === Number(a1b.id) && n.n === 1, 'o mesmo aparelho de novo troca as chaves (uma linha só)', JSON.stringify({ a1, a1b, n }))
    await como('bia')
    await deveRecusar(`select public.plt_fn_chat_push_assinar('http://inseguro.com/x/0123456789', '${P256}', 'auth-x-abcdef')`,
      'endereço que não é https é recusado', /check|endpoint/i)
    await deveRecusar(`select public.plt_fn_chat_push_assinar('https://exemplo.com/fcm/send/0123456789', '${P256}', 'auth-x-abcdef')`,
      'endereço https que não é de um serviço de push conhecido é recusado (revisão r1)', /check|endpoint/i)
    const meus = await linhas(`select * from public.plt_fn_chat_push_meus()`)
    conferir(meus.length === 1 && meus[0].aparelho === 'Chrome no Windows' && !('endpoint' in meus[0]) && !('auth' in meus[0]),
      '"meus aparelhos" mostra o nome do aparelho, nunca o endereço inteiro nem as chaves', JSON.stringify(meus))
    await como('caio')
    const alheio = (await um(`select public.plt_fn_chat_push_cancelar(null, ${a1.id}) as n`)).n
    await como(null)
    conferir(Number(alheio) === 0, 'o Caio não desliga o aparelho da Bia (0 apagadas)')
    const trilha = await linhas(`select acao from public.plt_logs_atividade where usuario_id = '${P.bia}' and acao like 'chat_push_%'`)
    conferir(trilha.length === 2 && trilha.every((x) => x.acao === 'chat_push_ligado'), 'ligar vai para a trilha de atividade', JSON.stringify(trilha))
    await assinar('caio', 'caio')
    await assinar('tab', 'tab')
    await assinar('ana', 'ana')

    // ------------------------------------------------------------- push: regra
    titulo('SESSAO-66 · push: segredo, desligado e sem pg_net')
    const seg = (await um(`select segredo from public.plt_chat_push_config`)).segredo
    await deveRecusar(`select public.plt_fn_chat_push_mensagem('errado', 1)`, 'segredo errado: recusado', /Segredo do push não confere/)
    await deveRecusar(`select public.plt_fn_chat_push_mensagem('${seg}', 1)`, 'desligado: nem o segredo certo passa', /Segredo do push não confere/)
    conferir((await um(`select plt_privado.fn_chat_push_chamar('{}'::jsonb) as r`)).r === 'desligado', 'desligado: o banco não chama a função')
    await bd.exec(`update public.plt_chat_push_config set ligado = true`)
    conferir((await um(`select plt_privado.fn_chat_push_chamar('{}'::jsonb) as r`)).r === 'sem_pg_net',
      'ligado mas sem pg_net (o banco de teste): não chama e não quebra o envio')

    titulo('SESSAO-66 · push: quem recebe a mensagem (P18)')
    await bd.exec(`update public.plt_chat_participantes set silenciada_ate = now() + interval '8 hours'
                    where conversa_id = ${GRUPO} and usuario_id = '${P.caio}'`)
    await como('ana')
    const env1 = (await um(`select public.plt_fn_chat_enviar_v2(${GRUPO}, 'texto', 'Bom dia, equipe') as r`)).r
    const env2 = (await um(`select public.plt_fn_chat_enviar_v2(${GRUPO}, 'texto', '@Caio confere a FURAÇÃO',
                     jsonb_build_object('mencoes', jsonb_build_array('${P.caio}'))) as r`)).r
    await como(null)
    const id1 = Number(env1.id ?? env1.mensagem?.id)
    const id2 = Number(env2.id ?? env2.mensagem?.id)
    const d1 = (await um(`select public.plt_fn_chat_push_mensagem('${seg}', ${id1}) as r`)).r
    const quem1 = d1.destinos.map((x) => x.usuario_id).sort()
    conferir(quem1.length === 1 && quem1[0] === P.bia && d1.autor_nome === 'Junção Ana' && d1.previa === 'Bom dia, equipe' &&
        d1.destinos[0].assinaturas.length === 1 && d1.destinos[0].nao_lidas >= 1,
      'mensagem comum: só a Bia (a Ana é a autora, o Caio silenciou, o tablet não recebe)', JSON.stringify(d1))
    const d2 = (await um(`select public.plt_fn_chat_push_mensagem('${seg}', ${id2}) as r`)).r
    const quem2 = d2.destinos.map((x) => x.usuario_id).sort()
    conferir(quem2.length === 2 && quem2.includes(P.caio) && d2.destinos.find((x) => x.usuario_id === P.caio).menciona === true,
      'menção ao Caio fura o silêncio: Bia + Caio', JSON.stringify(quem2))
    const dSis = (await um(`select public.plt_fn_chat_push_mensagem('${seg}', ${sis.length ? (await um(`select id from public.plt_chat_mensagens where dados->>'acao' = 'gravou_chamada' and conversa_id = ${PART}`)).id : 0}) as r`)).r
    conferir(dSis.destinos.length === 0, 'aviso de sistema não vira notificação')

    titulo('SESSAO-66 · push: a chamada tocando chega só em quem está tocando')
    const C5 = Number((await um(`select public.plt_fn_chat_chamada_iniciar('${AUTH.ana}', ${GRUPO}, true) as r`)).r.chamada_id)
    const t1 = (await um(`select public.plt_fn_chat_push_chamada('${seg}', ${C5}, 'tocando') as r`)).r
    conferir(t1.video === true && t1.quem_nome === 'Junção Ana' && !t1.destinos.some((x) => x.usuario_id === P.ana) &&
        t1.destinos.some((x) => x.usuario_id === P.bia),
      'tocando: quem foi chamado e tem aparelho; quem ligou, não', JSON.stringify(t1.destinos.map((x) => x.usuario_id)))
    await bd.exec(`select public.plt_fn_chat_chamada_entrar('${AUTH.bia}', ${C5})`)
    const t2 = (await um(`select public.plt_fn_chat_push_chamada('${seg}', ${C5}, 'tocando') as r`)).r
    conferir(!t2.destinos.some((x) => x.usuario_id === P.bia), 'a Bia atendeu: não toca mais para ela')
    await deveRecusar(`select public.plt_fn_chat_push_chamada('errado', ${C5}, 'tocando')`, 'chamada com segredo errado: recusado', /Segredo/)

    titulo('SESSAO-66 · push: o resultado do envio (as mortas saem)')
    const idsAna = (await um(`select array_agg(id)::bigint[] as ids from public.plt_chat_push_assinaturas where usuario_id = '${P.ana}'`)).ids
    const idsBia = (await um(`select array_agg(id)::bigint[] as ids from public.plt_chat_push_assinaturas where usuario_id = '${P.bia}'`)).ids
    await bd.exec(`select public.plt_fn_chat_push_resultado('${seg}', array[${idsBia.join(',')}]::bigint[], array[${idsAna.join(',')}]::bigint[])`)
    const depois = await um(`select (select count(*)::int from public.plt_chat_push_assinaturas where usuario_id = '${P.ana}') as ana,
                                    (select bool_and(usada_em is not null) from public.plt_chat_push_assinaturas where usuario_id = '${P.bia}') as bia`)
    conferir(depois.ana === 0 && depois.bia === true, 'a recusada (410) sai; a que deu certo ganha "usada em"', JSON.stringify(depois))
    await como('bia')
    const nCanc = (await um(`select public.plt_fn_chat_push_cancelar('${ENDP('bia')}') as n`)).n
    await como(null)
    const trilha2 = await linhas(`select acao from public.plt_logs_atividade where usuario_id = '${P.bia}' and acao = 'chat_push_desligado'`)
    conferir(Number(nCanc) === 1 && trilha2.length === 1, 'desligar apaga este aparelho e vai para a trilha')

    titulo('SESSAO-66 · tempo das portas do push (≤ 50 ms)')
    await velocidade('quem recebe o aviso: abaixo de 50 ms (média de 20 chamadas)', async () => {
      const t0 = velocidade.agora()
      for (let i = 0; i < 20; i++) await bd.query(`select public.plt_fn_chat_push_mensagem('${seg}', ${id2})`)
      const ms = (velocidade.agora() - t0) / 20
      console.log(`    quem recebe uma mensagem (grupo de 4): ${ms.toFixed(2)} ms por chamada (média de 20)`)
      return ms
    }, (ms) => ms < 50)
    const plano = (await linhas(`explain (analyze, costs off) select a.id from public.plt_chat_participantes p
                                  join public.plt_chat_push_assinaturas a on a.usuario_id = p.usuario_id
                                 where p.conversa_id = ${GRUPO} and p.saiu_em is null and p.usuario_id <> '${P.ana}'`))
      .map((r) => r['QUERY PLAN']).join('\n')
    console.log(`  --- EXPLAIN alguém da conversa tem aparelho assinado (o gatilho de cada mensagem) ---\n${plano.split('\n').map((l) => '    ' + l).join('\n')}`)
    const tam = await um(`select pg_total_relation_size('public.plt_chat_push_assinaturas')::bigint as b`)
    console.log(`    tamanho das assinaturas: ${(Number(tam.b) / 1024).toFixed(0)} kB (30 pessoas × 2 aparelhos ≈ 60 linhas de ~400 B = ~24 kB + índices)`)
  } finally {
    await bd.exec('rollback')
  }
}
