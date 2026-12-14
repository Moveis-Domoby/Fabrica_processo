/**
 * SESSAO-73 · A capa do card (o dono, 08/12/2026 22:07).
 *
 * `blocoCapa` roda no banco principal, numa transação desfeita no fim, com as
 * portas chamadas COMO QUEM ESTÁ LOGADO (papel `authenticated`, ponto de volta
 * — E-161). `blocoArmarioDaCapa` roda no banco irmão da SESSAO-69, que nasce com
 * o armário (storage): a leitura da miniatura e a conferência "o arquivo chegou".
 */
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { VARREDURA } from './sessao-69-permissoes.mjs'

const MIGRATION = '20261208100000_plt_capa_dos_cards.sql'
const js = (x) => JSON.stringify(x, (_k, v) => (typeof v === 'bigint' ? Number(v) : v))

/**
 * SESSAO-81: o banco principal da bateria antiga tem as colunas antigas pela ponte (a
 * pessoa nasce pelo nível antigo); o banco irmão da SESSAO-69 não tem ponte — lá a
 * pessoa nasce pelo cargo (as colunas antigas saíram do banco).
 */
async function pessoas73(bd, AUTH) {
  const temAntigas = (await bd.query(`select count(*)::int as n from information_schema.columns where table_name = 'plt_usuarios' and column_name = 'papel'`)).rows[0].n > 0
  const gente = [['Capa Ope', 'capa.ope', '973.413.579-11', 'operador', AUTH.ope], ['Capa Col', 'capa.col', '973.852.741-22', 'operador', AUTH.col],
    ['Capa Fora', 'capa.fora', '973.246.813-33', 'operador', AUTH.fora], ['Capa Adm', 'capa.adm', '973.135.792-44', 'admin', AUTH.adm]]
  if (temAntigas)
    return `insert into public.plt_usuarios (nome, email, cpf, usuario, papel, auth_user_id, modulos) values
      ${gente.map(([n, u, c, p, a]) => `('${n}', '${u}@teste.com', '${c}', '${u}', '${p}', '${a}', array['fabrica'])`).join(',\n      ')};`
  return `insert into public.plt_usuarios (nome, email, cpf, usuario, cargo_id, auth_user_id) values
      ${gente.map(([n, u, c, p, a]) => `('${n}', '${u}@teste.com', '${c}', '${u}', (select k.id from public.plt_cargos k where k.tipo = 'cargo' and k.chave = '${p === 'admin' ? 'admin' : 'operador_producao'}'), '${a}')`).join(',\n      ')};`
}

/** Setores, pessoas e ajudantes — os mesmos nos dois bancos. */
async function preparar(bd) {
  const linhas = async (sql) => (await bd.query(sql)).rows
  const um = async (sql) => (await linhas(sql))[0]
  const AUTH = {
    ope: '00000000-0000-0000-0000-0000007307a1', // do setor (e a conta do tablet)
    col: '00000000-0000-0000-0000-0000007307a2', // colega do setor (digita o PIN)
    fora: '00000000-0000-0000-0000-0000007307a3', // de outro setor
    adm: '00000000-0000-0000-0000-0000007307a4',
  }
  await bd.exec(`
    select set_config('request.jwt.claim.sub', '', false);
    insert into public.plt_setores (codigo, nome, papel_no_fluxo, ordem) values
      ('cp73a', 'CP73 MONTAGEM', 'producao', 9731), ('cp73b', 'CP73 OUTRO', 'producao', 9732), ('cp73t', 'CP73 FIM', 'terminal', 9733);
    update public.plt_setores set qualidade_envio_tipos = '{}', qualidade_recebimento_tipos = '{}' where codigo like 'cp73%';
    insert into public.plt_etapas (setor_id, nome, ordem, eh_fila)
      select id, 'A FAZER', 10, true from public.plt_setores where codigo in ('cp73a', 'cp73b');
    ${await pessoas73(bd, AUTH)}
    insert into public.plt_usuario_setores (usuario_id, setor_id)
      select u.id, s.id from public.plt_usuarios u, public.plt_setores s
       where (u.usuario in ('capa.ope', 'capa.col') and s.codigo = 'cp73a') or (u.usuario = 'capa.fora' and s.codigo = 'cp73b');
  `)
  const P = {}
  for (const k of Object.keys(AUTH)) P[k] = (await um(`select id from public.plt_usuarios where usuario = 'capa.${k}'`)).id
  const S = {}
  for (const k of ['a', 'b', 't']) S[k] = Number((await um(`select id from public.plt_setores where codigo = 'cp73${k}'`)).id)
  const como = (quem) => bd.exec(`select set_config('request.jwt.claim.sub', '${quem ? AUTH[quem] : ''}', false)`)
  async function comoLogado(quem, sql) {
    await bd.exec('savepoint s73')
    try {
      await como(quem)
      await bd.exec('set local role authenticated')
      const r = await linhas(sql)
      await bd.exec('reset role')
      await bd.exec('release savepoint s73')
      return { linhas: r, erro: null }
    } catch (erro) {
      await bd.exec('rollback to savepoint s73')
      return { linhas: [], erro: erro.message }
    } finally {
      await como(null)
    }
  }
  const avulso = async (nome, setor) => {
    await como('adm')
    const r = await um(`select (public.plt_fn_avulso_criar('${nome}'${setor ? `, p_setor_id => ${setor}` : ''}) ->> 'card_id')::int as id`)
    await como(null)
    return r.id
  }
  return { linhas, um, P, S, como, comoLogado, avulso }
}

export async function blocoCapa({ bd, conferir, titulo, MIGRATIONS }) {
  const MINHA = await readFile(path.join(MIGRATIONS, MIGRATION), 'utf8')
  await bd.exec('begin')
  try {
    titulo('SESSAO-73 · a atualização roda duas vezes e não mexe em nenhuma linha que existe')
    const FOTO = `select (select md5(coalesce(string_agg((to_jsonb(c) - '{capa_anexo_id,capa_tirada_em}'::text[])::text, '|' order by c.id), '')) from public.plt_cards c) as cards,
                         (select md5(coalesce(string_agg((to_jsonb(a) - '{miniatura,thumbhash,largura,altura}'::text[])::text, '|' order by a.id), '')) from public.plt_anexos a) as anexos,
                         (select count(*)::int from public.plt_eventos) as eventos`
    const antes = (await bd.query(FOTO)).rows[0]
    await bd.exec(MINHA)
    await bd.exec(MINHA)
    const depois = (await bd.query(FOTO)).rows[0]
    conferir(js(antes) === js(depois), 'cards, anexos e fatos idênticos antes e depois (só estrutura)', js([antes, depois]))

    const { linhas, um, P, S, como, comoLogado, avulso } = await preparar(bd)
    const recusa = async (quem, sql, descricao, padrao) => {
      const r = await comoLogado(quem, sql)
      conferir(r.erro !== null && padrao.test(r.erro), descricao, r.erro ?? 'passou, e não devia')
    }
    const versoes = await linhas(`select proname, count(*)::int as n from pg_proc p join pg_namespace n on n.oid = p.pronamespace
      where n.nspname = 'public' and proname in ('plt_fn_anexo_registrar','plt_fn_anexos','plt_fn_anexo_remover','plt_fn_anexo_miniatura','plt_fn_card_capa','plt_fn_card_janela')
      group by 1`)
    conferir(versoes.length === 6 && versoes.every((v) => v.n === 1), 'cada porta tem UMA versão só', js(versoes))
    const priv = await um(`
      select has_function_privilege('anon', 'public.plt_fn_card_capa(bigint, bigint, uuid)', 'execute') as a1,
             has_function_privilege('anon', 'public.plt_fn_anexos(bigint, boolean)', 'execute') as a2,
             has_function_privilege('authenticated', 'plt_privado.fn_capas_dos_cards(bigint[])', 'execute') as p1,
             has_function_privilege('authenticated', 'plt_privado.fn_anexo_guardar_miniatura(bigint, text, text, integer, integer)', 'execute') as p2,
             has_function_privilege('authenticated', 'plt_privado.fn_pode_ler_anexo(text)', 'execute') as l1`)
    conferir(!priv.a1 && !priv.a2 && !priv.p1 && !priv.p2 && priv.l1, 'anônimo fora; a maquinaria fora da API; a função da regra do armário liberada', js(priv))
    conferir((await linhas(VARREDURA)).length === 0, 'a varredura das funções de regra continua em ZERO linhas')

    let n = 0
    const anexar = async (card, nome, mime, quem = 'ope', extra = '') => {
      n += 1
      const r = await comoLogado(quem, `select public.plt_fn_anexo_registrar(${card}, '${card}/${n}-${nome}', '${nome}', '${mime}', 1000${extra})::int as id`)
      if (r.erro) throw new Error(r.erro)
      // now() é o mesmo na transação inteira: a ordem de chegada se escreve aqui
      await bd.exec(`update public.plt_anexos set enviado_em = now() - interval '1 day' + make_interval(mins => ${n}) where id = ${r.linhas[0].id}`)
      return r.linhas[0].id
    }
    const capa = async (card) => (await um(`select plt_privado.fn_quadro_cards(array[${card}]::bigint[]) -> 0 as c`)).c
    const mudar = (quem, card, anexo, op) =>
      comoLogado(quem, `select public.plt_fn_card_capa(${card}, ${anexo ?? 'null'}${op ? `, '${op}'` : ''}) as r`)

    titulo('SESSAO-73 · a regra da capa: a escolhida → tirada = sem capa → o primeiro anexo que não é áudio')
    const c = await avulso('Capa — regra', S.a)
    conferir(!('capa' in (await capa(c))), 'card sem anexo: a chave nem nasce')
    const aud = await anexar(c, 'voz.webm', 'audio/webm')
    conferir(!('capa' in (await capa(c))), 'só com áudio: sem capa')
    const foto = await anexar(c, 'foto.jpg', 'image/jpeg')
    const pdf = await anexar(c, 'planta.pdf', 'application/pdf')
    const word = await anexar(c, 'lista.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document')
    let k = (await capa(c)).capa
    conferir(k.anexo_id === foto && k.previa === 'imagem' && k.caminho.endsWith('-foto.jpg') && k.nome === 'foto.jpg',
      'automática: o primeiro que não é áudio (a foto) — e anexo novo não a troca; sem miniatura, o original da imagem', js(k))
    let r = await mudar('ope', c, pdf)
    k = (await capa(c)).capa
    conferir(r.linhas[0]?.r === 'escolhida' && k.anexo_id === pdf && k.previa === 'pdf' && k.caminho === null,
      'escolher o PDF: ele vira a capa (sem miniatura, sem caminho — a tela mostra o quadro de PDF)', js([r, k]))
    r = await mudar('ope', c, pdf)
    const nFatos = (await um(`select count(*)::int as n from public.plt_eventos where card_id = ${c} and tipo = 'capa_escolhida'`)).n
    conferir(r.linhas[0]?.r === 'ja_estava' && nFatos === 1, 'o toque repetido não grava outro fato', js([r, nFatos]))
    r = await mudar('ope', c, word)
    k = (await capa(c)).capa
    conferir(r.erro === null && k.anexo_id === word && k.previa === 'arquivo' && k.caminho === null, 'o Word vira capa como "arquivo"', js(k))
    r = await mudar('ope', c, null)
    const r2 = await mudar('ope', c, null)
    await anexar(c, 'nova.png', 'image/png')
    conferir(r.linhas[0]?.r === 'tirada' && r2.linhas[0]?.r === 'ja_estava' && !('capa' in (await capa(c))),
      'tirar a capa: sem capa, e anexo novo não a traz de volta', js([r, r2]))
    r = await mudar('ope', c, foto)
    conferir(r.linhas[0]?.r === 'escolhida' && (await capa(c)).capa.anexo_id === foto, 'escolher outra traz a capa de volta')
    await mudar('ope', c, pdf)
    await comoLogado('ope', `select public.plt_fn_anexo_remover(${pdf})`)
    conferir((await capa(c)).capa.anexo_id === foto, 'o anexo escolhido foi tirado do card: volta a valer o primeiro')
    await recusa('ope', `select public.plt_fn_card_capa(${c}, ${pdf})`, 'anexo tirado não vira capa', /não está mais no card/)
    await recusa('ope', `select public.plt_fn_card_capa(${c}, ${aud})`, 'áudio não vira capa', /Áudio não vira capa/)
    const heic = await avulso('Capa — HEIC', S.a)
    await anexar(heic, 'iphone.heic', 'image/heic')
    k = (await capa(heic)).capa
    conferir(k.previa === 'arquivo' && k.caminho === null, 'HEIC (o navegador não mostra) é "arquivo"', js(k))
    const fatos = await linhas(`select tipo, usuario_id, observacao, dados from public.plt_eventos where card_id = ${c} and tipo like 'capa%' order by id`)
    conferir(fatos.length === 5 && fatos[2].tipo === 'capa_tirada' && fatos[2].dados.anexo_id === word && fatos.every((f) => f.usuario_id === P.ope && f.observacao),
      'cada gesto é um fato com quem fez e o anexo', js(fatos))

    titulo('SESSAO-73 · quem muda a capa')
    await recusa('fora', `select public.plt_fn_card_capa(${c}, ${foto})`, 'quem não vê o card não escolhe', /quem pode anexar/)
    await recusa('fora', `select public.plt_fn_card_capa(${c})`, 'nem tira', /quem pode anexar/)
    const outro = await avulso('Capa — outro', S.a)
    const deOutro = await anexar(outro, 'x.jpg', 'image/jpeg')
    await recusa('ope', `select public.plt_fn_card_capa(${c}, ${deOutro})`, 'anexo de outro card não vira capa deste', /não está mais no card/)
    await recusa('ope', `insert into public.plt_eventos (card_id, tipo, usuario_id, origem, dados) values (${c}, 'capa_escolhida', '${P.ope}', 'interface', '{"anexo_id": ${foto}}')`,
      'o fato não se grava direto', /não se grava direto|row-level security|permission denied/)
    r = await mudar('ope', outro, deOutro, P.col)
    const autor = await um(`select usuario_id from public.plt_eventos where card_id = ${outro} and tipo = 'capa_escolhida'`)
    conferir(r.erro === null && autor?.usuario_id === P.col, 'no tablet o gesto sai no nome de quem digitou o PIN', js([r, autor]))
    await recusa('ope', `select public.plt_fn_card_capa(${outro}, null, '${P.fora}')`, 'PIN de quem não é do setor: recusado', /não trabalha neste setor/)

    titulo('SESSAO-73 · ao vivo: o mesmo sinal do quadro')
    const avisos = async () => (await linhas(`select topic from realtime.messages where topic = 'plt-aviso:setor_${S.a}'`)).length
    // o aviso sai uma vez por transação: aqui a marca se zera entre os gestos
    const zerar = () => bd.exec(`delete from realtime.messages; select set_config('plt.avisado_setor_${S.a}', '', true)`)
    await zerar()
    await mudar('ope', outro, null)
    const a1 = await avisos()
    await zerar()
    await mudar('ope', outro, deOutro)
    const a2 = await avisos()
    await zerar()
    await comoLogado('ope', `select public.plt_fn_anexo_remover(${deOutro})`)
    const a3 = await avisos()
    conferir(a1 === 1 && a2 === 1 && a3 === 1, 'tirar a capa, escolher e tirar o anexo avisam o quadro do setor (1 aviso cada)', js([a1, a2, a3]))

    titulo('SESSAO-73 · nunca no PCP')
    const PCP = Number((await um(`select id from public.plt_setores where papel_no_fluxo = 'entrada'`)).id)
    const solto = await avulso('Capa — ainda não lançado', null)
    await anexar(solto, 's.jpg', 'image/jpeg', 'adm')
    conferir(!('capa' in (await capa(solto))), 'o card ainda não lançado (mora na aba do PCP) não tem capa')
    await recusa('adm', `select public.plt_fn_card_capa(${solto}, (select max(id) from public.plt_fn_anexos(${solto})))`, 'e a porta recusa', /PCP não têm capa/)
    const pcpCard = await avulso('Capa — vai ao PCP', S.a)
    const pcpAnexo = await anexar(pcpCard, 'p.jpg', 'image/jpeg', 'adm')
    const tinha = 'capa' in (await capa(pcpCard))
    await bd.exec(`update public.plt_cards set setor_atual_id = ${PCP}, etapa_atual_id = null where id = ${pcpCard}`)
    const noPcp = await capa(pcpCard)
    const jan = (await comoLogado('adm', `select public.plt_fn_card_janela(${pcpCard}) as j`)).linhas[0].j
    conferir(tinha && !('capa' in noPcp) && !('capa' in jan.card) && jan.anexos.length === 1 && jan.anexos[0].id === pcpAnexo,
      'o card no setor de entrada: sem capa no quadro e na janela (os anexos aparecem)', js([tinha, noPcp.capa, jan.anexos]))
    const ped = await um(`select id::int as id from public.plt_cards where tipo = 'pedido' order by id desc limit 1`)
    await bd.exec(`update public.plt_cards set setor_atual_id = ${S.a}, etapa_atual_id = null, arquivado_em = null where id = ${ped.id}`)
    await bd.exec(`insert into public.plt_anexos (card_id, tipo, caminho, nome_arquivo, mime, tamanho) values (${ped.id}, 'comprovante', '${ped.id}/c73.jpg', 'c.jpg', 'image/jpeg', 10)`)
    conferir(!('capa' in (await capa(ped.id))), 'card de pedido nunca tem capa, nem fora do PCP')
    await recusa('adm', `select public.plt_fn_card_capa(${ped.id}, (select max(id) from public.plt_fn_anexos(${ped.id})))`, 'e a porta recusa no card de pedido', /PCP não têm capa/)
    const fim = await avulso('Capa — fim de linha', S.a)
    await anexar(fim, 'f.jpg', 'image/jpeg')
    await bd.exec(`update public.plt_cards set setor_atual_id = ${S.t}, etapa_atual_id = null where id = ${fim}`)
    conferir((await capa(fim)).capa?.previa === 'imagem', 'no setor de fim de linha a capa aparece')

    titulo('SESSAO-73 · a miniatura: no registro e depois')
    const m = await avulso('Capa — miniatura', S.a)
    const mini = (caminho) => `${m}/mini/${caminho.split('/').slice(1).join('/')}.webp`
    n += 1
    const cam = `${m}/${n}-desenho.pdf`
    const reg = await comoLogado('ope', `select public.plt_fn_anexo_registrar(${m}, '${cam}', 'desenho.pdf', 'application/pdf', 1000, null, null, null, '${mini(cam)}', 'HBkSHYSIeHiPiHh8eJd4eTN0EEQG', 595, 842)::int as id`)
    k = (await capa(m)).capa
    conferir(reg.erro === null && k.caminho === mini(cam) && k.thumbhash === 'HBkSHYSIeHiPiHh8eJd4eTN0EEQG' && k.largura === 595 && k.altura === 842,
      'o anexo registrado com a miniatura: a capa do PDF é a página 1, com a prévia borrada e as medidas', js([reg.erro, k]))
    n += 1
    const cam2 = `${m}/${n}-b.pdf`
    const errada = await comoLogado('ope', `select public.plt_fn_anexo_registrar(${m}, '${cam2}', 'b.pdf', 'application/pdf', 1000, null, null, null, '${m}/outra.webp')::int as id`)
    const b = await um(`select miniatura from public.plt_anexos where id = ${errada.linhas[0]?.id}`)
    conferir(errada.erro === null && b.miniatura === null, 'miniatura fora da regra não impede o anexo: ele entra sem ela', js(errada))
    const idB = errada.linhas[0].id
    await recusa('ope', `select public.plt_fn_anexo_miniatura(${idB}, '${cam}')`, 'pôr depois: só no lugar dela (não aponta para outro arquivo)', /não é deste anexo/)
    await recusa('fora', `select public.plt_fn_anexo_miniatura(${idB}, '${mini(cam2)}')`, 'quem não vê o card não põe', /não vê este anexo/)
    const posta = await comoLogado('ope', `select public.plt_fn_anexo_miniatura(${idB}, '${mini(cam2)}', 'lixo com espaço', 10, 0) as r`)
    const deNovo = await comoLogado('col', `select public.plt_fn_anexo_miniatura(${idB}, '${mini(cam2)}') as r`)
    const b2 = await um(`select miniatura, thumbhash, largura from public.plt_anexos where id = ${idB}`)
    conferir(posta.linhas[0]?.r === 'posta' && deNovo.linhas[0]?.r === 'ja_tinha' && b2.miniatura === mini(cam2) && b2.thumbhash === null && b2.largura === null,
      'põe uma vez só (a segunda pessoa recebe "já tinha"); prévia borrada ou medida inválida fica vazia', js([posta, deNovo, b2]))
    await recusa('ope', `select public.plt_fn_anexo_registrar(${m}, '${mini(cam)}', 'x.webp', 'image/webp', 10)`, 'a pasta das miniaturas não registra anexo', /não é deste card/)
    const antigo = await comoLogado('ope', `select public.plt_fn_anexo_registrar(p_card_id => ${m}, p_caminho => '${m}/comp-73.jpg', p_nome_arquivo => 'c.jpg', p_mime => 'image/jpeg', p_tamanho => 10, p_tipo => 'comprovante') as id`)
    conferir(antigo.erro === null, 'o site de antes (sem a miniatura) continua anexando', antigo.erro ?? '')

    titulo('SESSAO-73 · a janela traz os anexos na mesma leitura')
    const muitos = await avulso('Capa — muitos', S.a)
    const ids = []
    for (let i = 0; i < 33; i += 1) ids.push(await anexar(muitos, `f${i}.jpg`, 'image/jpeg', i === 32 ? 'col' : 'ope'))
    await comoLogado('ope', `select public.plt_fn_anexo_remover(${ids[31]})`)
    const j = (await comoLogado('col', `select public.plt_fn_card_janela(${muitos}) as j`)).linhas[0].j
    conferir(j.anexos.length === 30 && j.anexos_total === 32 && j.anexos[0].nome_arquivo === 'f32.jpg' && j.card.capa.nome === 'f0.jpg'
        && j.anexos.every((a) => a.removido_em === null) && j.anexos[0].pode_tirar === true && j.anexos[1].pode_tirar === false && j.anexos[0].enviado_por_nome === 'Capa Col',
      'os 30 mais recentes e o total (32); o tirado fora; a capa é o primeiro; "pode tirar" só no que a pessoa enviou',
      js({ qtd: j.anexos.length, total: j.anexos_total, primeiro: j.anexos[0], capa: j.card.capa }))
    const todos = (await comoLogado('adm', `select id, removido_em is not null as tirado, pode_tirar from public.plt_fn_anexos(${muitos}, true)`)).linhas
    const foraVe = (await comoLogado('fora', `select id from public.plt_fn_anexos(${muitos})`)).linhas
    conferir(todos.length === 33 && todos.filter((x) => x.tirado && !x.pode_tirar).length === 1 && foraVe.length === 0,
      'a lista inteira no clique: o admin vê também o tirado; quem é de fora não vê nada', js([todos.length, foraVe.length]))
    await como(null)
  } finally {
    await bd.exec('rollback')
  }
  // a versão de produção fica valendo para o que vier depois (E-81)
  await bd.exec(MINHA)
}

export async function blocoArmarioDaCapa({ bd, conferir, titulo }) {
  titulo('SESSAO-73 · o armário: a miniatura vale como o anexo dela')
  await bd.exec('begin')
  try {
    const { um, S, comoLogado, avulso } = await preparar(bd)
    // a Supabase dá este grant de fábrica (as regras de envio dos outros armários leem a tabela)
    await bd.exec('grant select on public.plt_usuario_setores to authenticated')
    const c = await avulso('Armário 73', S.a)
    const cam = `${c}/aaa-planta.pdf`
    const mini = `${c}/mini/aaa-planta.pdf.webp`
    const enviar = (quem, nome) => comoLogado(quem, `insert into storage.objects (bucket_id, name) values ('plt-anexos', '${nome}')`)
    const le = async (quem) =>
      (await comoLogado(quem, `select name from storage.objects where bucket_id = 'plt-anexos' and name like '${c}/%' order by name`))
    const e1 = await enviar('ope', cam)
    const semMini = await comoLogado('ope', `select public.plt_fn_anexo_registrar(${c}, '${cam}', 'planta.pdf', 'application/pdf', 10, null, null, null, '${mini}')::int as id`)
    if (semMini.erro) return conferir(false, 'registrar o anexo no banco com armário', js([e1.erro, semMini.erro]))
    const id = semMini.linhas[0].id
    const g = await um(`select miniatura from public.plt_anexos where id = ${id}`)
    conferir(e1.erro === null && semMini.erro === null && g.miniatura === null, 'a miniatura que não chegou ao armário não é guardada (e o anexo entra)', js([e1, semMini, g]))
    const cedo = await comoLogado('ope', `select public.plt_fn_anexo_miniatura(${id}, '${mini}')`)
    conferir(/não chegou/.test(cedo.erro ?? ''), 'pôr depois sem o arquivo no armário: recusado', cedo.erro ?? '')
    const eFora = await enviar('fora', mini)
    const e2 = await enviar('ope', mini)
    const orfa = await le('ope')
    conferir(eFora.erro !== null && e2.erro === null && orfa.linhas.length === 1, 'só quem anexa no card envia a miniatura; sem registro, ninguém a lê', js([eFora.erro, e2, orfa]))
    const posta = await comoLogado('ope', `select public.plt_fn_anexo_miniatura(${id}, '${mini}') as r`)
    const [v1, v2] = [await le('col'), await le('fora')]
    conferir(posta.linhas[0]?.r === 'posta' && v1.linhas.length === 2 && v2.erro === null && v2.linhas.length === 0,
      'registrada: quem vê o card lê o original e a miniatura; quem é de fora, nenhum dos dois', js([posta, v1, v2]))
    await comoLogado('ope', `select public.plt_fn_anexo_remover(${id})`)
    const [t1, t2, t3] = [await le('ope'), await le('col'), await le('adm')]
    conferir(t1.linhas.length === 0 && t2.linhas.length === 0 && t3.linhas.length === 2,
      'anexo tirado: o original E a miniatura só o admin lê', js([t1, t2, t3]))
  } finally {
    await bd.exec('rollback')
  }
}
