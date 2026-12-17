/**
 * SESSAO-71 · Chat 2.0 — excluir grupo (só quem criou) e a pasta "Grupos
 * excluídos" do super admin (o dono, 03/12/2026 04:22).
 *
 * Bloco próprio, chamado pelo `testar-migrations.mjs`. Pessoas próprias
 * (excluir.*), ids …7107aN. Tudo numa transação desfeita no fim. As portas
 * e as regras são chamadas COMO QUEM ESTÁ LOGADO (papel `authenticated`,
 * com ponto de volta — E-161), não como o dono do banco.
 *
 * Prova: a atualização roda duas vezes; só quem criou exclui (conferido no
 * banco), nunca o canal obrigatório nem o Avisos gerais nem a particular;
 * excluir encerra a chamada aberta, marca, tira todos (cada um fica com o
 * grupo na lista), avisa ao vivo e grava a trilha sem conteúdo; depois
 * disso ninguém interage (enviar, reagir, votar, fixar, favoritar,
 * encaminhar DELE, ver membros, dados, mensagens, mídia, arquivo do armário,
 * entrar, ser adicionado, mensagem pela maquinaria); a lista mostra
 * "excluído" sem prévia nem contagem; apagar da lista; o último a apagar
 * deixa o grupo vazio; o super admin (e só ele) vê os vazios na pasta à
 * parte e lê só para leitura (cada abertura na trilha), o admin comum não;
 * o grupo em que todos saíram também vira vazio; a varredura das funções de
 * regra continua em zero.
 */
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { VARREDURA } from './sessao-69-permissoes.mjs'

export default async function blocoExcluirGrupo({ bd, conferir, titulo, MIGRATIONS }) {
  const linhas = async (sql) => (await bd.query(sql)).rows
  const um = async (sql) => (await linhas(sql))[0]
  const js = (x) => JSON.stringify(x, (_k, v) => (typeof v === 'bigint' ? Number(v) : v))

  const AUTH = {
    ana: '00000000-0000-0000-0000-0000007107a1', // cria o grupo
    bia: '00000000-0000-0000-0000-0000007107a2', // membro
    cid: '00000000-0000-0000-0000-0000007107a3', // membro
    dan: '00000000-0000-0000-0000-0000007107a4', // de fora
    sup: '00000000-0000-0000-0000-0000007107a5', // super admin (nunca participou)
    adm: '00000000-0000-0000-0000-0000007107a6', // admin comum
  }
  const como = async (quem) =>
    bd.exec(`select set_config('request.jwt.claim.sub', '${quem ? AUTH[quem] : ''}', false)`)

  /** Roda como quem está logado (papel authenticated) e volta; devolve { linhas, erro }. */
  async function comoLogado(quem, sql) {
    await bd.exec('savepoint s71')
    try {
      await como(quem)
      await bd.exec('set local role authenticated')
      const r = await linhas(sql)
      await bd.exec('reset role')
      await bd.exec('release savepoint s71')
      return { linhas: r, erro: null }
    } catch (erro) {
      await bd.exec('rollback to savepoint s71')
      return { linhas: [], erro: erro.message }
    } finally {
      await como(null)
    }
  }
  async function recusa(quem, sql, descricao, padrao) {
    const r = await comoLogado(quem, sql)
    conferir(r.erro !== null && padrao.test(r.erro), descricao, r.erro ?? 'passou, e não devia')
  }
  const fatos = async (topico, evento) =>
    linhas(`select payload from realtime.messages where topic = '${topico}' and event = '${evento}' order by inserted_at, id`)

  const MINHA = await readFile(path.join(MIGRATIONS, '20261203120000_plt_chat_excluir_grupo.sql'), 'utf8')

  await bd.exec('begin')
  try {
    titulo('SESSAO-71 · a atualização roda duas vezes seguidas sem erro (e por cima das que a bateria reaplicou)')
    await bd.exec(MINHA)
    await bd.exec(MINHA)
    conferir(true, 'a estrutura roda duas vezes (idempotente)')
    const cols = await linhas(`select table_name, column_name, data_type, is_nullable, column_default
                                 from information_schema.columns
                                where table_schema = 'public'
                                  and ((table_name = 'plt_chat_conversas' and column_name = 'excluida_por')
                                    or (table_name = 'plt_chat_participantes' and column_name = 'excluida_na_lista'))
                                order by 1`)
    conferir(cols.length === 2 && cols[0].data_type === 'uuid' && cols[1].data_type === 'boolean' && cols[1].is_nullable === 'NO',
      'as duas colunas pequenas nasceram (quem excluiu; ainda na lista de quem estava)', js(cols))
    const semApi = await um(`select has_column_privilege('authenticated', 'public.plt_chat_participantes', 'excluida_na_lista', 'select') as p`)
    conferir(!semApi.p, 'a coluna nova dos participantes fica fora da API (só pelas portas)')
    const varre = await linhas(VARREDURA)
    conferir(varre.length === 0, 'a varredura das funções de regra continua em ZERO linhas', js(varre))

    await bd.exec(`
      insert into public.plt_usuarios (nome, email, cpf, usuario, papel, auth_user_id, super_admin) values
        ('Excluir Ana', 'excluir.ana@teste.com', '971.413.579-11', 'excluir.ana', 'operador', '${AUTH.ana}', false),
        ('Excluir Bia', 'excluir.bia@teste.com', '971.852.741-22', 'excluir.bia', 'operador', '${AUTH.bia}', false),
        ('Excluir Cid', 'excluir.cid@teste.com', '971.246.813-33', 'excluir.cid', 'operador', '${AUTH.cid}', false),
        ('Excluir Dan', 'excluir.dan@teste.com', '971.135.792-44', 'excluir.dan', 'operador', '${AUTH.dan}', false),
        ('Excluir Sup', 'excluir.sup@teste.com', '971.975.310-55', 'excluir.sup', 'admin',    '${AUTH.sup}', true),
        ('Excluir Adm', 'excluir.adm@teste.com', '971.864.209-66', 'excluir.adm', 'admin',    '${AUTH.adm}', false);
      update public.plt_chat_config set criar_grupos = 'todos' where id = 1;
    `)
    const P = {}
    for (const k of Object.keys(AUTH)) P[k] = (await um(`select id from public.plt_usuarios where usuario = 'excluir.${k}'`)).id

    // o grupo da Ana, com mensagens, enquete, reação, arquivo e uma chamada tocando
    await como('ana')
    const G = Number((await um(`select public.plt_fn_chat_criar_grupo('Excluir — grupo', array['${P.bia}','${P.cid}']::uuid[]) as id`)).id)
    const M1 = Number((await um(`select (public.plt_fn_chat_enviar_v2(${G}, 'texto', 'segredo do grupo') ->> 'id') as id`)).id)
    const ENQ = Number((await um(`select (public.plt_fn_chat_enviar_v2(${G}, 'enquete', 'Pizza ou lanche?',
                                    '{"opcoes":["Pizza","Lanche"],"multipla":false}'::jsonb) ->> 'id') as id`)).id)
    await como(null)
    const ARQ = `${G}/${P.ana}/${(await um(`select gen_random_uuid()::text as u`)).u}.webp`
    await bd.exec(`insert into public.plt_chat_arquivos (caminho, conversa_id, mensagem_id, classe, ordem)
                   values ('${ARQ}', ${G}, ${M1}, 'midia', 0)`)
    await bd.exec(`insert into public.plt_chat_chamadas (conversa_id, iniciada_por, video, situacao)
                   values (${G}, '${P.ana}', false, 'tocando')`)
    // uma particular da Bia com o Dan (o destino de um encaminhar)
    await como('bia')
    const PART = Number((await um(`select public.plt_fn_chat_abrir_particular('${P.dan}') as id`)).id)
    await como(null)

    titulo('SESSAO-71 · só quem criou exclui — conferido NO BANCO, não só na tela')
    const dadosBia = await comoLogado('bia', `select public.plt_fn_chat_dados_conversa(${G}) as d`)
    const dadosAna = await comoLogado('ana', `select public.plt_fn_chat_dados_conversa(${G}) as d`)
    conferir(dadosAna.linhas[0]?.d.eu.pode_excluir === true && dadosBia.linhas[0]?.d.eu.pode_excluir === false,
      'os dados do grupo dizem que só a criadora pode excluir (o botão só aparece para ela)',
      js([dadosAna.erro, dadosBia.erro]))
    await recusa('bia', `select public.plt_fn_chat_excluir_grupo(${G})`, 'a Bia (membro, não criou) não exclui', /Só quem criou/)
    await bd.exec(`update public.plt_chat_participantes set papel = 'administrador' where conversa_id = ${G} and usuario_id = '${P.bia}'`)
    await recusa('bia', `select public.plt_fn_chat_excluir_grupo(${G})`, 'nem promovida a administradora ela exclui (só quem CRIOU)', /Só quem criou/)
    await recusa('adm', `select public.plt_fn_chat_excluir_grupo(${G})`, 'o admin da plataforma de fora do grupo não exclui', /não participa/)
    await recusa('dan', `select public.plt_fn_chat_excluir_grupo(${G})`, 'quem não participa não exclui', /não participa/)

    // canais: o obrigatório nunca; o opcional criado pelo admin, sim (por ele)
    await como('adm')
    const OBRIG = Number((await um(`select public.plt_fn_chat_criar_canal_avisos('Excluir — obrigatório', null, null, true) as id`)).id)
    const OPC = Number((await um(`select public.plt_fn_chat_criar_canal_avisos('Excluir — opcional', null, null, false) as id`)).id)
    await como(null)
    const criadaPor = await um(`select criada_por from public.plt_chat_conversas where id = ${OPC}`)
    conferir(criadaPor.criada_por === P.adm, 'o canal de avisos novo guarda quem criou')
    await recusa('adm', `select public.plt_fn_chat_excluir_grupo(${OBRIG})`, 'o canal obrigatório da empresa não se exclui (nem por quem criou)', /obrigatório/)
    const padrao = Number((await um(`select plt_privado.fn_chat_avisos_id() as id`)).id)
    await recusa('adm', `select public.plt_fn_chat_excluir_grupo(${padrao})`, 'o Avisos gerais não se exclui', /obrigatório|não participa/)
    await recusa('bia', `select public.plt_fn_chat_excluir_grupo(${PART})`, 'a conversa particular não se exclui', /particular/)
    const dadosObrig = await comoLogado('adm', `select public.plt_fn_chat_dados_conversa(${OBRIG}) as d`)
    conferir(dadosObrig.linhas[0]?.d.eu.pode_excluir === false, 'no canal obrigatório o botão não aparece nem para quem criou', js(dadosObrig))
    const opcExcl = await comoLogado('adm', `select public.plt_fn_chat_excluir_grupo(${OPC}) as r`)
    conferir(opcExcl.erro === null, 'o canal de avisos opcional se exclui por quem o criou', opcExcl.erro ?? '')

    titulo('SESSAO-71 · excluir: chamada encerrada, marca, todos saem e ficam com o grupo na lista, aviso ao vivo, trilha')
    await bd.exec(`delete from realtime.messages`)
    const ex = await comoLogado('ana', `select public.plt_fn_chat_excluir_grupo(${G}) as r`)
    conferir(ex.erro === null && ex.linhas[0].r.pessoas === 3, 'a criadora exclui — as 3 pessoas saem', ex.erro ?? js(ex.linhas))
    const c = await um(`select arquivada_em is not null as marcada, excluida_por from public.plt_chat_conversas where id = ${G}`)
    conferir(c.marcada && c.excluida_por === P.ana, 'a conversa ganha a marca de excluída, com quando e por quem')
    const parts = await linhas(`select usuario_id, saiu_em is not null as saiu, excluida_na_lista, fixada_em from public.plt_chat_participantes where conversa_id = ${G}`)
    conferir(parts.length === 3 && parts.every((p) => p.saiu && p.excluida_na_lista && p.fixada_em === null),
      'todos saíram na mesma transação e cada um mantém o grupo na lista', js(parts))
    const cham = await um(`select situacao from public.plt_chat_chamadas where conversa_id = ${G}`)
    conferir(['cancelada', 'perdida', 'encerrada'].includes(cham.situacao), 'a chamada que tocava no grupo acabou', cham.situacao)
    for (const k of ['ana', 'bia', 'cid']) {
      const s = await fatos(`plt-chat-u:${P[k]}`, 'conversa_alterada')
      conferir(s.length === 1 && s[0].payload.excluida_em && s[0].payload.excluida_por_nome === 'Excluir Ana'
        && Object.keys(s[0].payload).length === 3,
        `${k}: recebe UM aviso ao vivo, de carga mínima (conversa, quando, quem)`, js(s))
    }
    const mem = await fatos(`plt-chat-c:${G}`, 'membros')
    conferir(mem.length === 1 && mem[0].payload.membros === 0, 'quem está com a conversa aberta vê a contagem zerar', js(mem))
    const log = await um(`select contexto from public.plt_logs_atividade where acao = 'chat_grupo_excluido' and usuario_id = '${P.ana}' order by id desc limit 1`)
    conferir(log && log.contexto.conversa_id === G && !js(log.contexto).includes('segredo'),
      'a exclusão fica na trilha de atividade, sem conteúdo de mensagem', js(log))
    await recusa('ana', `select public.plt_fn_chat_excluir_grupo(${G})`, 'excluir de novo é recusado', /não participa|já foi excluído/)

    titulo('SESSAO-71 · depois de excluído NINGUÉM interage (papel simulado de ex-membro)')
    const exMembro = [
      [`select public.plt_fn_chat_mensagens_v2(${G})`, 'ler as mensagens'],
      [`select public.plt_fn_chat_enviar_v2(${G}, 'texto', 'oi')`, 'mandar mensagem'],
      [`select public.plt_fn_chat_enviar(${G}, 'oi')`, 'mandar pela porta antiga'],
      [`select public.plt_fn_chat_reagir(${M1}, '👍')`, 'reagir'],
      [`select public.plt_fn_chat_votar(${ENQ}, array[0]::smallint[])`, 'votar na enquete'],
      [`select public.plt_fn_chat_fixar_mensagem(${M1}, true)`, 'fixar'],
      [`select public.plt_fn_chat_favoritar(${M1}, true)`, 'favoritar'],
      [`select public.plt_fn_chat_encaminhar(${M1}, array[${PART}]::bigint[])`, 'encaminhar uma mensagem DELE'],
      [`select * from public.plt_fn_chat_membros_v2(${G})`, 'ver os membros'],
      [`select public.plt_fn_chat_dados_conversa(${G})`, 'abrir os dados do grupo'],
      [`select public.plt_fn_chat_midia(${G})`, 'ver a mídia'],
      [`select public.plt_fn_chat_sair(${G})`, 'sair de novo'],
      [`select public.plt_fn_chat_vazia_mensagens(${G})`, 'ler pela porta do super admin'],
    ]
    for (const [sql, oque] of exMembro) {
      await recusa('bia', sql, `ex-membro: ${oque} — recusado`, /não participa|não encontrad|não tem acesso aos grupos excluídos|permission denied/i)
    }
    // "responder ao evento" (SESSAO-70): só existe depois de juntar com ela — aí é provado aqui também
    const temEvento = (await um(`select to_regprocedure('public.plt_fn_chat_responder_evento(bigint,smallint)') is not null as t`)).t
    if (temEvento) {
      await recusa('bia', `select public.plt_fn_chat_responder_evento(${M1}, 1::smallint)`, 'ex-membro: responder a um evento — recusado', /não participa|não encontrad|evento/i)
    } else {
      conferir(true, 'responder a evento: a porta ainda não existe neste ramo (é da SESSAO-70) — a prova roda quando as duas estiverem juntas')
    }
    const arqBia = await comoLogado('bia', `select plt_privado.fn_chat_pode_ler_arquivo('${ARQ}') as pode`)
    conferir(arqBia.erro === null && arqBia.linhas[0].pode === false, 'ex-membro: baixar o arquivo do grupo — o armário recusa', js(arqBia))
    const arqAna = await comoLogado('ana', `select plt_privado.fn_chat_pode_ler_arquivo('${ARQ}') as pode`)
    conferir(arqAna.erro === null && arqAna.linhas[0].pode === false, 'nem a autora do arquivo baixa depois de excluído', js(arqAna))
    const tabela = await comoLogado('bia', `select count(*)::int as n from public.plt_chat_participantes where conversa_id = ${G}`)
    conferir(tabela.erro === null && tabela.linhas[0].n === 0, 'ex-membro: a leitura direta de quem participa volta vazia', js(tabela))
    await recusa('bia', `select public.plt_fn_chat_adicionar_membros(${G}, array['${P.dan}']::uuid[])`, 'ninguém adiciona gente ao grupo excluído', /não|administra|permiss/i)
    const porNa = await um(`select plt_privado.fn_chat_por_na_conversa(${G}, '${P.dan}', 'membro') as p`)
    conferir(porNa.p === false, 'nem a maquinaria põe alguém num grupo excluído (a guarda única de entrar)')
    await bd.exec('savepoint s71m')
    try {
      await bd.exec(`select plt_privado.fn_chat_inserir(${G}, '${P.ana}', 'texto', 'pela chave de serviço', null, null, null, false)`)
      conferir(false, 'nenhuma mensagem nova entra, nem pela chave de serviço', 'entrou')
    } catch (e) {
      conferir(/excluído/.test(e.message), 'nenhuma mensagem nova entra, nem pela chave de serviço', e.message)
    }
    await bd.exec('rollback to savepoint s71m')
    const ouvir = await comoLogado('bia', `select plt_privado.fn_chat_pode_ouvir('plt-chat-c:${G}') as p`)
    conferir(ouvir.erro === null && ouvir.linhas[0].p === false, 'ex-membro não ouve mais o canal ao vivo da conversa', js(ouvir))

    titulo('SESSAO-71 · a lista de cada um: "Grupo excluído", sem prévia, sem contagem, sem foto')
    const lista = await comoLogado('bia', `select * from public.plt_fn_chat_conversas_v2('todas') where conversa_id = ${G}`)
    const l = lista.linhas[0]
    conferir(lista.erro === null && l && l.excluida_em && l.excluida_por_nome === 'Excluir Ana' && l.so_leitura === false,
      'o grupo continua na lista da Bia, marcado como excluído pela Ana', js(lista))
    conferir(l && l.ultima_previa === null && l.ultima_id === null && l.nao_lidas === 0 && l.foto_caminho === null
      && l.pode_escrever === false && l.administra === false && l.membros === 0,
      'sem a última mensagem, sem não lidas, sem foto, sem escrever', js(l))
    const grupos = await comoLogado('bia', `select conversa_id from public.plt_fn_chat_conversas_v2('grupos') where conversa_id = ${G}`)
    conferir(grupos.linhas.length === 1, 'aparece também no filtro "Grupos"')
    const um1 = await comoLogado('bia', `select conversa_id, excluida_em from public.plt_fn_chat_conversas_v2('todas', null, null, null, 7, ${G})`)
    conferir(um1.linhas.length === 1 && um1.linhas[0].excluida_em, 'abrir só ela (a tela pede a conversa) também diz "excluída"', js(um1))
    const fora = await comoLogado('dan', `select conversa_id from public.plt_fn_chat_conversas_v2('todas', null, null, null, 7, ${G})`)
    conferir(fora.linhas.length === 0, 'quem nunca esteve no grupo não o vê')

    titulo('SESSAO-71 · enquanto alguém tem o grupo na lista, ele NÃO está vazio (o super admin não o vê)')
    const supAntes = await comoLogado('sup', `select conversa_id from public.plt_fn_chat_conversas_v2('excluidos') where conversa_id = ${G}`)
    conferir(supAntes.erro === null && supAntes.linhas.length === 0, 'o super admin ainda não vê o grupo (está na lista de alguém)', js(supAntes))
    await recusa('sup', `select public.plt_fn_chat_vazia_mensagens(${G})`, 'nem abre pela porta dele', /não está vazio/)

    titulo('SESSAO-71 · apagar da minha lista; o último a apagar deixa o grupo vazio')
    const apBia = await comoLogado('bia', `select public.plt_fn_chat_apagar_da_lista(${G})`)
    conferir(apBia.erro === null, 'a Bia apaga da lista dela', apBia.erro ?? '')
    await recusa('bia', `select public.plt_fn_chat_apagar_da_lista(${G})`, 'apagar de novo: "não está mais na sua lista" (sem volta)', /não está mais/)
    await recusa('dan', `select public.plt_fn_chat_apagar_da_lista(${G})`, 'quem nunca esteve não apaga nada', /não está mais/)
    await recusa('bia', `select public.plt_fn_chat_apagar_da_lista(${PART})`, 'apagar da lista só vale para o grupo excluído', /não está mais/)
    const semBia = await comoLogado('bia', `select conversa_id from public.plt_fn_chat_conversas_v2('todas', null, null, null, 7, ${G})`)
    conferir(semBia.linhas.length === 0, 'sumiu para a Bia')
    const comCid = await comoLogado('cid', `select conversa_id from public.plt_fn_chat_conversas_v2('todas', null, null, null, 7, ${G})`)
    conferir(comCid.linhas.length === 1, 'o Cid ainda vê (cada um apaga a sua)')
    const sinalSaiu = await fatos(`plt-chat-u:${P.bia}`, 'saiu')
    conferir(sinalSaiu.some((s) => Number(s.payload.conversa_id) === G), 'as outras abas da Bia tiram a linha ao vivo')
    await comoLogado('cid', `select public.plt_fn_chat_apagar_da_lista(${G})`)
    const vaziaAntes = await um(`select plt_privado.fn_chat_vazia(${G}) as v`)
    conferir(vaziaAntes.v === false, 'com a Ana ainda com o grupo na lista, ele não está vazio')
    await comoLogado('ana', `select public.plt_fn_chat_apagar_da_lista(${G})`)
    const vazia = await um(`select plt_privado.fn_chat_vazia(${G}) as v`)
    conferir(vazia.v === true, 'a última a apagar deixa o grupo VAZIO')
    const logAp = await um(`select contexto from public.plt_logs_atividade where acao = 'chat_grupo_apagado_da_lista' and usuario_id = '${P.ana}' order by id desc limit 1`)
    conferir(logAp?.contexto.vazio === true, 'a trilha registra que o grupo ficou vazio', js(logAp))

    titulo('SESSAO-71 · o super admin vê os vazios numa pasta à parte, só para leitura; o admin comum não')
    const supLista = await comoLogado('sup', `select conversa_id, so_leitura, excluida_em, excluida_por_nome, ultima_previa, pode_escrever
                                                from public.plt_fn_chat_conversas_v2('excluidos')`)
    const gSup = supLista.linhas.find((x) => Number(x.conversa_id) === G)
    conferir(supLista.erro === null && gSup && gSup.so_leitura && gSup.excluida_por_nome === 'Excluir Ana' && gSup.pode_escrever === false,
      'o grupo vazio aparece para o super admin (que nunca participou), marcado "só leitura"', js(supLista))
    conferir(supLista.linhas.length <= 7, 'a pasta vem de 7 em 7 (o teto da lista, no banco)', String(supLista.linhas.length))
    const supTodas = await comoLogado('sup', `select conversa_id from public.plt_fn_chat_conversas_v2('todas') where conversa_id = ${G}`)
    conferir(supTodas.linhas.length === 0, 'fora da pasta, o vazio não aparece nem para ele')
    await recusa('adm', `select * from public.plt_fn_chat_conversas_v2('excluidos')`, 'o admin comum NÃO vê a pasta', /não tem acesso aos grupos excluídos/)
    await recusa('bia', `select * from public.plt_fn_chat_conversas_v2('excluidos')`, 'o funcionário também não', /não tem acesso aos grupos excluídos/)
    const admUm = await comoLogado('adm', `select conversa_id from public.plt_fn_chat_conversas_v2('todas', null, null, null, 7, ${G})`)
    conferir(admUm.linhas.length === 0, 'o admin comum não abre o vazio nem pedindo só ele')

    await bd.exec(`delete from public.plt_logs_atividade where acao = 'chat_grupo_vazio_aberto'`)
    const lidas = await comoLogado('sup', `select public.plt_fn_chat_vazia_mensagens(${G}) as r`)
    const textos = js(lidas.linhas[0]?.r ?? {})
    conferir(lidas.erro === null && textos.includes('segredo do grupo'), 'o super admin lê as mensagens do vazio', lidas.erro ?? '')
    const logAbriu = await linhas(`select usuario_id, contexto from public.plt_logs_atividade where acao = 'chat_grupo_vazio_aberto'`)
    conferir(logAbriu.length === 1 && logAbriu[0].usuario_id === P.sup && !js(logAbriu[0].contexto).includes('segredo'),
      'a abertura fica na trilha, sem o conteúdo', js(logAbriu))
    await comoLogado('sup', `select public.plt_fn_chat_vazia_mensagens(${G}, 999999999) as r`)
    const logPag = await linhas(`select 1 from public.plt_logs_atividade where acao = 'chat_grupo_vazio_aberto'`)
    conferir(logPag.length === 1, 'a página seguinte não grava outra abertura')
    const dadosVazia = await comoLogado('sup', `select public.plt_fn_chat_vazia_dados(${G}) as d`)
    const dv = dadosVazia.linhas[0]?.d
    conferir(dadosVazia.erro === null && dv.excluida_por_nome === 'Excluir Ana' && dv.membros_total === 3 && dv.membros.length === 3
      && dv.criada_por_nome === 'Excluir Ana',
      'ele vê quem eram os membros, quem criou, quem excluiu e quando', js(dadosVazia))
    const midiaSup = await comoLogado('sup', `select public.plt_fn_chat_vazia_midia(${G}) as m`)
    conferir(midiaSup.erro === null && midiaSup.linhas[0].m.length === 1, 'e a mídia do grupo', js(midiaSup))
    const arqSup = await comoLogado('sup', `select plt_privado.fn_chat_pode_ler_arquivo('${ARQ}') as pode`)
    conferir(arqSup.erro === null && arqSup.linhas[0].pode === true, 'e o armário deixa ele baixar o arquivo do vazio', js(arqSup))
    await recusa('adm', `select public.plt_fn_chat_vazia_mensagens(${G})`, 'o admin comum não lê o vazio', /não tem acesso aos grupos excluídos/)
    await recusa('adm', `select public.plt_fn_chat_vazia_dados(${G})`, 'nem os dados dele', /não tem acesso aos grupos excluídos/)
    const arqAdm = await comoLogado('adm', `select plt_privado.fn_chat_pode_ler_arquivo('${ARQ}') as pode`)
    conferir(arqAdm.erro === null && arqAdm.linhas[0].pode === false, 'nem baixa o arquivo', js(arqAdm))

    titulo('SESSAO-71 · só leitura: o super admin não interage com o vazio (nem depois de ler, na mesma transação)')
    const supInteragir = [
      [`select public.plt_fn_chat_mensagens_v2(${G})`, 'ler pela porta comum'],
      [`select public.plt_fn_chat_enviar_v2(${G}, 'texto', 'oi')`, 'mandar mensagem'],
      [`select public.plt_fn_chat_reagir(${M1}, '👍')`, 'reagir'],
      [`select public.plt_fn_chat_votar(${ENQ}, array[0]::smallint[])`, 'votar'],
      [`select public.plt_fn_chat_fixar_mensagem(${M1}, true)`, 'fixar'],
      [`select public.plt_fn_chat_favoritar(${M1}, true)`, 'favoritar'],
      [`select public.plt_fn_chat_encaminhar(${M1}, array[${PART}]::bigint[])`, 'encaminhar'],
      [`select public.plt_fn_chat_entrar(${G})`, 'entrar no grupo'],
      [`select public.plt_fn_chat_excluir_grupo(${G})`, 'excluir de novo'],
      [`do $$ begin perform public.plt_fn_chat_vazia_mensagens(${G}); perform public.plt_fn_chat_reagir(${M1}, '👍'); end $$`, 'reagir logo depois de ler (a marca de leitura não vaza)'],
    ]
    for (const [sql, oque] of supInteragir) {
      await recusa('sup', sql, `super admin no vazio: ${oque} — recusado`, /não participa|não encontrad|excluído|não está|permission denied|Grupo/i)
    }
    const marca = await um(`select coalesce(current_setting('plt.chat_vazia_leitura', true), '') as m`)
    conferir(marca.m === '', 'a marca de leitura do vazio não fica ligada depois da porta')

    titulo('SESSAO-71 · grupo em que TODOS saíram (sem excluir) também é vazio')
    await como('ana')
    const G2 = Number((await um(`select public.plt_fn_chat_criar_grupo('Excluir — todos saem', array['${P.bia}']::uuid[]) as id`)).id)
    await como(null)
    const naoVazio = await comoLogado('sup', `select public.plt_fn_chat_vazia_dados(${G2})`)
    conferir(/não está vazio/.test(naoVazio.erro ?? ''), 'com gente dentro, o super admin não lê (nem sendo super admin)', naoVazio.erro ?? '')
    await comoLogado('ana', `select public.plt_fn_chat_sair(${G2})`)
    await comoLogado('bia', `select public.plt_fn_chat_sair(${G2})`)
    const supG2 = await comoLogado('sup', `select conversa_id, excluida_em from public.plt_fn_chat_conversas_v2('excluidos') where conversa_id = ${G2}`)
    conferir(supG2.linhas.length === 1 && supG2.linhas[0].excluida_em === null, 'o grupo em que todos saíram aparece na pasta (sem "excluído por")', js(supG2))
    const pagina = await comoLogado('sup', `select count(*)::int as n from public.plt_fn_chat_conversas_v2('excluidos', null, null, null, 100)`)
    conferir(pagina.linhas[0].n <= 7, 'mesmo pedindo 100, a pasta devolve no máximo 7', js(pagina))
    // a ordem é "quando ficou vazio" (a exclusão ou a última saída) e o cursor anda sem repetir
    const p1 = await comoLogado('sup', `select conversa_id, atividade_em from public.plt_fn_chat_conversas_v2('excluidos', null, null, null, 1)`)
    const c1 = p1.linhas[0]
    const p2 = await comoLogado('sup', `select conversa_id from public.plt_fn_chat_conversas_v2('excluidos', null, '${new Date(c1.atividade_em).toISOString()}', ${c1.conversa_id}, 1)`)
    conferir(Number(c1.conversa_id) === G2 && p2.linhas.length === 1 && Number(p2.linhas[0].conversa_id) !== G2,
      'a pasta vem pela hora em que ficou vazio (o último a ficar vazio primeiro) e o cursor traz a próxima, sem repetir', js([p1, p2]))
  } finally {
    await bd.exec('rollback')
    await como(null)
  }
}
