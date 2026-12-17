/**
 * SESSAO-67 · Chat 2.0 — a auditoria final (as correções no banco).
 *
 * Bloco próprio, como os das frentes da noite: o `testar-migrations.mjs` só o
 * chama. Pessoas próprias (auditoria.*), ids …6706aN. Tudo numa transação
 * desfeita no fim.
 *
 * Prova: a leitura direta de mensagens e conversas saiu; a busca não vira
 * "frase" (o motivo dos 2,6 s); o bloqueio de arquivo pega "script.bat." e os
 * scripts que faltavam; o sinal da mensagem leva "arquivada"/"silenciada" de
 * cada pessoa e não vai para a conta de tablet; começar chamada em grupo segue
 * a regra de escrever (arquivado / só administradores) e entrar continua livre;
 * a foto atual do grupo nunca é órfã; a assinatura de push não é tomada por
 * quem só conhece o endereço; a gravação liga a sessão de envio uma vez só.
 */
import { readFile } from 'node:fs/promises'
import path from 'node:path'

export default async function blocoAuditoria({ bd, conferir, titulo, MIGRATIONS }) {
  const linhas = async (sql) => (await bd.query(sql)).rows
  const um = async (sql) => (await linhas(sql))[0]
  async function deveRecusar(sql, descricao, padrao) {
    await bd.exec('savepoint s67')
    try {
      await bd.exec(sql)
      conferir(false, descricao, 'a operação passou, e não devia')
    } catch (erro) {
      conferir(padrao.test(erro.message), descricao, erro.message)
    }
    await bd.exec('rollback to savepoint s67')
  }

  const AUTH = {
    ana: '00000000-0000-0000-0000-0000006706a1',
    bia: '00000000-0000-0000-0000-0000006706a2',
    tab: '00000000-0000-0000-0000-0000006706a3',
  }
  const como = async (quem) =>
    bd.exec(`select set_config('request.jwt.claim.sub', '${quem ? AUTH[quem] : ''}', false)`)

  await bd.exec('begin')
  try {
    titulo('SESSAO-67 · auditoria: a atualização nova roda duas vezes e tira a leitura direta')
    const SQL = await readFile(path.join(MIGRATIONS, '20261201170000_plt_chat2_auditoria.sql'), 'utf8')
    await bd.exec(SQL)
    await bd.exec(SQL)
    const priv = await linhas(`
      select t, has_table_privilege('authenticated', t, 'select') as sel
        from unnest(array['public.plt_chat_mensagens', 'public.plt_chat_conversas']) t`)
    conferir(priv.every((x) => !x.sel),
      'quem tem login não lê mais mensagens nem conversas direto pela API (o texto apagado e os dados não saem)',
      JSON.stringify(priv))

    titulo('SESSAO-67 · a busca não vira frase (o recálculo de cada mensagem achada)')
    const q = await um(`select plt_privado.fn_chat_consulta_busca('guarda-roupa "entrega rápida"')::text as q`)
    conferir(!/<->|<\d+>/.test(q.q) && /guarda-roup/.test(q.q) && /:\*/.test(q.q),
      '"guarda-roupa" e as aspas viram todas as palavras (&), por prefixo', q.q)
    const vol = await um(`select provolatile from pg_proc where proname = 'fn_chat_consulta_busca'`)
    conferir(vol.provolatile === 's', 'a consulta da busca é "stable" (não "immutable")', vol.provolatile)

    titulo('SESSAO-67 · arquivo perigoso: ponto no fim e os scripts que faltavam')
    const b = await um(`select plt_privado.fn_chat_arquivo_bloqueado('script.bat.', null) as ponto,
                               plt_privado.fn_chat_arquivo_bloqueado('ordem.HTA', null) as hta,
                               plt_privado.fn_chat_arquivo_bloqueado('atalho.pif  ', null) as pif,
                               plt_privado.fn_chat_arquivo_bloqueado('foto.jpg', 'image/jpeg') as foto,
                               plt_privado.fn_chat_arquivo_bloqueado('planilha.xlsx', null) as xlsx`)
    conferir(b.ponto && b.hta && b.pif && !b.foto && !b.xlsx,
      '"script.bat." / .hta / .pif com espaço são barrados; foto e planilha passam', JSON.stringify(b))

    await bd.exec(`
      insert into public.plt_usuarios (nome, email, cpf, usuario, papel, auth_user_id) values
        ('Auditoria Ana', 'auditoria.ana@teste.com', '967.413.579-11', 'auditoria.ana', 'lider',    '${AUTH.ana}'),
        ('Auditoria Bia', 'auditoria.bia@teste.com', '967.852.741-22', 'auditoria.bia', 'operador', '${AUTH.bia}'),
        ('Auditoria Tab', 'auditoria.tab@teste.com', '967.246.813-33', 'auditoria.tab', 'operador', '${AUTH.tab}');
    `)
    const P = {}
    for (const k of Object.keys(AUTH)) P[k] = (await um(`select id from public.plt_usuarios where usuario = 'auditoria.${k}'`)).id
    await bd.exec(`update public.plt_usuarios set conta_tablet = true where id = '${P.tab}'`)
    await como('ana')
    const GRUPO = (
      await um(`select public.plt_fn_chat_criar_canal('Auditoria — teste', array['${P.bia}', '${P.tab}']::uuid[])::int as id`)
    ).id

    titulo('SESSAO-67 · o sinal da mensagem leva a situação de cada pessoa; o tablet fica fora')
    const sinais = async () =>
      linhas(`select topic, payload from realtime.messages where event = 'mensagem' and topic like 'plt-chat-u:%'
               and (payload ->> 'conversa_id')::int = ${GRUPO} order by inserted_at, id`)
    await bd.exec(`delete from realtime.messages`)
    await bd.exec(`select public.plt_fn_chat_enviar_v2(${GRUPO}, 'texto', 'primeira')`)
    let s = await sinais()
    const daBia = s.find((x) => x.topic === `plt-chat-u:${P.bia}`)
    conferir(daBia && daBia.payload.arquivada === false && daBia.payload.silenciada === false,
      'a Bia recebe o sinal com arquivada = falso e silenciada = falso', JSON.stringify(daBia?.payload))
    conferir(!s.some((x) => x.topic === `plt-chat-u:${P.tab}`), 'a conta de tablet não recebe o sinal da mensagem',
      JSON.stringify(s.map((x) => x.topic)))
    await como(null)
    await bd.exec(`update public.plt_chat_participantes
                      set arquivada_ate = (select max(id) from public.plt_chat_mensagens where conversa_id = ${GRUPO}),
                          silenciada_ate = now() + interval '8 hours'
                    where conversa_id = ${GRUPO} and usuario_id = '${P.bia}'`)
    await bd.exec(`delete from realtime.messages`)
    await como('ana')
    await bd.exec(`select public.plt_fn_chat_enviar_v2(${GRUPO}, 'texto', 'segunda')`)
    s = await sinais()
    const arq = s.find((x) => x.topic === `plt-chat-u:${P.bia}`)
    conferir(arq && arq.payload.arquivada === true && arq.payload.silenciada === true,
      'arquivada e silenciada: o sinal diz isso (o navegador não relê a lista nem toca o som)', JSON.stringify(arq?.payload))
    await como(null)

    // ↩️ SESSAO-68 (o dono, 02/12): a regra da auditoria ("começar segue a regra
    // de escrever" e "grupo arquivado não liga") saiu — vale a configuração
    // "Chamadas" do grupo (todos · só administradores · desligadas) e o
    // "arquivar o grupo para todos" não existe mais. Aqui fica a prova de que
    // entrar continua livre; o resto está no bloco da SESSAO-68.
    titulo('SESSAO-67 → 68 · "só administradores iniciam": quem não administra não começa, mas entra')
    await bd.exec(`update public.plt_chat_conversas set chamadas = 'admins' where id = ${GRUPO}`)
    await deveRecusar(`select public.plt_fn_chat_chamada_iniciar('${AUTH.bia}', ${GRUPO}, false)`,
      '"só administradores iniciam": quem não é administrador não começa chamada', /só os administradores começam/i)
    const C = Number((await um(`select public.plt_fn_chat_chamada_iniciar('${AUTH.ana}', ${GRUPO}, false) as r`)).r.chamada_id)
    const entrou = await um(`select public.plt_fn_chat_chamada_entrar('${AUTH.bia}', ${C}) as r`)
    conferir(!!entrou.r, 'mas ENTRAR na chamada que a administradora começou continua livre')
    await bd.exec(`select public.plt_fn_chat_chamada_encerrar('${AUTH.bia}', ${C}, 'sair')`)
    await bd.exec(`select public.plt_fn_chat_chamada_encerrar('${AUTH.ana}', ${C}, 'sair')`)
    const sit = await um(`select situacao from public.plt_chat_chamadas where id = ${C}`)
    conferir(sit.situacao === 'encerrada', 'os dois saíram: a chamada acabou', sit.situacao)
    await bd.exec(`update public.plt_chat_conversas set chamadas = 'todos' where id = ${GRUPO}`)

    titulo('SESSAO-67 · a foto atual do grupo nunca é órfã')
    const temArmario = (await um(`select to_regclass('storage.objects') is not null as t`)).t
    if (!temArmario) {
      await bd.exec(`create schema if not exists storage;
        create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text,
          created_at timestamptz default now(), metadata jsonb)`)
    }
    const FOTO = `${GRUPO}/grupo/67676767-6767-4767-8767-676767676767.webp`
    const VELHA = `${GRUPO}/grupo/67676767-6767-4767-8767-000000000000.webp`
    await bd.exec(`insert into storage.objects (bucket_id, name, created_at, metadata) values
      ('plt-chat', '${FOTO}', now() - interval '3 days', '{"size": 100}'),
      ('plt-chat', '${VELHA}', now() - interval '3 days', '{"size": 90}')`)
    await bd.exec(`update public.plt_chat_conversas set foto_caminho = '${FOTO}' where id = ${GRUPO}`)
    const orf = (await linhas(`select caminho from public.plt_fn_chat_orfaos(1000)`)).map((x) => x.caminho)
    conferir(!orf.includes(FOTO) && orf.includes(VELHA),
      'a limpeza da madrugada deixa a foto atual e leva só a trocada', JSON.stringify(orf.filter((x) => x.startsWith(`${GRUPO}/`))))

    titulo('SESSAO-67 · aviso no celular: quem só conhece o endereço não toma o aparelho')
    const END = 'https://fcm.googleapis.com/fcm/send/auditoria67'
    const CHAVE_A = 'BAna' + 'a'.repeat(60)
    const AUTH_A = 'authAna' + 'a'.repeat(10)
    const CHAVE_B = 'BBia' + 'b'.repeat(60)
    const AUTH_B = 'authBia' + 'b'.repeat(10)
    await como('ana')
    await bd.exec(`select public.plt_fn_chat_push_assinar('${END}', '${CHAVE_A}', '${AUTH_A}', 'Chrome no Windows')`)
    await como('bia')
    await deveRecusar(`select public.plt_fn_chat_push_assinar('${END}', '${CHAVE_B}', '${AUTH_B}', 'Outro')`,
      'outra pessoa com o mesmo endereço e OUTRAS chaves: recusado', /(?:outra pessoa)|Você não tem a permissão de escolher os avisos dos outros\./i)
    await bd.exec(`select public.plt_fn_chat_push_assinar('${END}', '${CHAVE_A}', '${AUTH_A}', 'Chrome no Windows')`)
    await como(null)
    const dono = await um(`select usuario_id from public.plt_chat_push_assinaturas where endpoint = '${END}'`)
    conferir(dono.usuario_id === P.bia, 'o mesmo navegador (mesmas chaves) passa para quem entrou nele')

    titulo('SESSAO-67 · gravação: a sessão de envio liga uma vez só, e só a função do servidor liga')
    const g = await um(`select has_function_privilege('authenticated', 'public.plt_fn_chat_gravacao_sessao(uuid, bigint, text)', 'execute') as logado,
                               has_function_privilege('service_role', 'public.plt_fn_chat_gravacao_sessao(uuid, bigint, text)', 'execute') as servico`)
    conferir(!g.logado && g.servico, 'só a chave de serviço liga a sessão da gravação', JSON.stringify(g))
    const ck = await um(`select count(*)::int as n from pg_constraint where conname = 'plt_chat_gravacoes_sessao_ck'`)
    const guarda = await um(`select prosrc ~ 'sessao_resumo' as t from pg_proc where proname = 'fn_chat_gravacao_guardar'`)
    conferir(ck.n === 1 && guarda.t, 'o resumo só aceita 64 dígitos hexadecimais e a guarda não deixa trocar')
  } finally {
    await bd.exec('rollback')
  }
}
