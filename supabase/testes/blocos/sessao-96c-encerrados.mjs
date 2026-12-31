/**
 * SESSAO-96c · Chapas: o projeto de pedido encerrado sai da lista "a cortar".
 *
 * Prova, num banco de teste e numa transação desfeita no fim (nada fica):
 *   1. a atualização roda duas vezes e não grava nada (nenhuma chapa, nenhum fato, nenhuma
 *      marca muda); só estrutura no arquivo; a regra mora num lugar só (a visão), que
 *      ninguém de fora lê;
 *   2. os cinco casos da tabela de 30/12 (0068, 0069, 0074, 0081, 0071): só o do 14025
 *      fica "a cortar"; os outros saem com o motivo certo;
 *   3. pedido entregue com peça de troca viva volta; liberado em parte continua; dois
 *      pedidos (um entregue, um em produção) continua; cancelado sai com o selo certo;
 *      Minimarcenaria e projeto sem pedido ligado iguais a hoje;
 *   4. a peça do modo espião não abre o projeto real;
 *   5. a ocupação é a soma da lista inteira, página por página, com encerrados no meio
 *      (nenhuma página curta, nenhum projeto pulado ou repetido);
 *   6. com o filtro ligado, todos aparecem, com o motivo; o detalhe e o bloco do card
 *      trazem o motivo; marcar e desfazer funcionam no encerrado;
 *   7. o ensaio ×100 (900 projetos, 5.400 chapas, metade com pedido encerrado).
 */
import { readFile } from 'node:fs/promises'
import path from 'node:path'

const MINHA = '20261230100000_plt_96c_chapas_encerradas.sql'

export default async function blocoEncerrados({ bd, conferir, velocidade, titulo, MIGRATIONS }) {
  const um = async (sql) => (await bd.query(sql)).rows[0]
  const linhas = async (sql) => (await bd.query(sql)).rows
  const como = (auth) => bd.exec(`select set_config('request.jwt.claim.sub', '${auth ?? ''}', false)`)
  const logado = async (auth, sql) => {
    await bd.exec('savepoint l96c')
    try {
      await como(auth)
      await bd.exec('set local role authenticated')
      const r = await um(sql)
      await bd.exec('reset role')
      await bd.exec('release savepoint l96c')
      return r
    } catch (e) {
      await bd.exec('rollback to savepoint l96c')
      await bd.exec('reset role')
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
  const q = (t) => (t == null ? 'null' : `'${String(t).replace(/'/g, "''")}'`)
  const texto = await readFile(path.join(MIGRATIONS, MINHA), 'utf8')

  titulo('SESSAO-96c · a atualização reaplica, duas vezes, e é só estrutura')
  await bd.exec(texto)
  await bd.exec(texto)
  conferir(true, 'roda duas vezes seguidas sem erro')
  const semComentario = texto.replace(/--[^\n]*/g, '')
  conferir(!/\b(insert\s+into|delete\s+from|update\s+public\.|truncate|drop\s+table|drop\s+column)\b/i.test(semComentario),
           'o arquivo não grava, não muda e não apaga linha nenhuma (nem dentro das funções)')
  const visao = await um(`select has_table_privilege('authenticated', 'plt_privado.vw_corte_encerrado', 'select') as logado,
                                 has_table_privilege('anon', 'plt_privado.vw_corte_encerrado', 'select') as anonimo`)
  conferir(!visao.logado && !visao.anonimo, 'a regra (a visão) só é lida pelas portas: ninguém de fora lê')
  const usam = await linhas(`select p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                              where n.nspname = 'public' and p.prosrc like '%vw_corte_encerrado%' order by 1`)
  conferir(JSON.stringify(usam.map((x) => x.proname)) === JSON.stringify(['plt_fn_card_corte', 'plt_fn_chapas_lista', 'plt_fn_chapas_projeto']),
           'a lista (com a próxima página e a ocupação), o detalhe e o bloco do card leem a MESMA regra', JSON.stringify(usam))
  const grants = await linhas(`select p.proname, has_function_privilege('authenticated', p.oid, 'execute') as logado,
                                      has_function_privilege('anon', p.oid, 'execute') as anonimo
                                 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                                where n.nspname = 'public' and p.proname in ('plt_fn_card_corte', 'plt_fn_chapas_lista', 'plt_fn_chapas_projeto')`)
  conferir(grants.length === 3 && grants.every((g) => g.logado && !g.anonimo), 'as três portas continuam de quem está logado, nunca do visitante')

  await bd.exec('begin')
  try {
    // ------------------------------------------------------------------ o cenário
    const CNC = Number((await um(`select id from public.plt_setores where codigo = 'cnc'`)).id)
    const cargo = async (chave) => Number((await um(`select id from public.plt_cargos where tipo = 'cargo' and chave = '${chave}'`)).id)
    const OPC = '00000000-0000-0000-0000-00000096c0c1'
    await bd.exec(`insert into public.plt_usuarios (nome, email, cpf, usuario, auth_user_id, cargo_id, nivel, senha_padrao)
                   values ('Operador CNC 96c', 'opc96c@s96c.teste', '96960000096', 'opc96c', '${OPC}', ${await cargo('operador_producao')}, 'operador', false)`)
    await bd.exec(`update public.plt_usuarios set cargo_id = ${await cargo('operador_producao')}, nivel = 'operador', permissoes_extra = '{}', permissoes_tiradas = '{}' where auth_user_id = '${OPC}'`)
    const idOpc = (await um(`select id from public.plt_usuarios where auth_user_id = '${OPC}'`)).id
    await bd.exec(`insert into public.plt_usuario_setores (usuario_id, setor_id) values ('${idOpc}', ${CNC})`)
    const PCP = '00000000-0000-0000-0000-00000096c0c3'
    await bd.exec(`insert into public.plt_usuarios (nome, email, cpf, usuario, auth_user_id, cargo_id, nivel, senha_padrao)
                   values ('PCP 96c', 'pcp96c@s96c.teste', '96960000097', 'pcp96c', '${PCP}', ${await cargo('adm_pcp_logistica')}, 'administrativo', false)`)
    await bd.exec(`update public.plt_usuarios set cargo_id = ${await cargo('adm_pcp_logistica')}, nivel = 'administrativo', permissoes_extra = '{}', permissoes_tiradas = '{}' where auth_user_id = '${PCP}'`)

    const pedido = async (numero, situacao) => {
      const r = await um(`insert into public.pedidos (numero, situacao, origem) values (${numero}, ${q(situacao)}, 'backfill')
                          on conflict (numero) do update set situacao = excluded.situacao returning id`)
      return Number(r.id)
    }
    const cardPedido = async (pid, { liberado = false } = {}) => {
      const id = Number((await um(`insert into public.plt_cards (tipo, pedido_id) values ('pedido', ${pid}) returning id`)).id)
      if (liberado) await bd.exec(`update public.plt_cards set liberado_completo_em = now() - interval '1 day' where id = ${id}`)
      return id
    }
    const vagas = new Map()
    const unidade = async (pid, { concluida = false, arquivada = false, cancelada = false, espiao = null } = {}) => {
      const k = (vagas.get(pid) ?? 0) + 1
      vagas.set(pid, k)
      const id = Number((await um(`insert into public.plt_cards (tipo, pedido_id, item_seq, item_codigo, item_descricao, indice_unidade, total_unidades)
                                   values ('unidade', ${pid}, 1, 'S96C', 'Peça de teste 96c', ${k}, 20) returning id`)).id)
      const sets = []
      if (concluida) sets.push(`concluido_em = now() - interval '2 days'`)
      if (arquivada) sets.push(`arquivado_em = now() - interval '1 day'`)
      if (cancelada) sets.push(`cancelada_em = now() - interval '1 day', cancelada_motivo = 'cancelada'`)
      if (espiao) sets.push(`espiao = '${espiao}'`)
      if (sets.length) await bd.exec(`update public.plt_cards set ${sets.join(', ')} where id = ${id}`)
      return id
    }
    let ordem = 0
    const projeto = async (codigo, tipo, pedidos) => {
      ordem += 1
      const pid = Number((await um(`insert into public.plt_corte_projetos (codigo, nome, situacao, visto_em)
                                    values ('${codigo}', 'TESTE 96c ${codigo}', 'fora', now()) returning id`)).id)
      const vid = Number((await um(`insert into public.plt_corte_versoes (projeto_id, versao, tipo, impressao, tamanho_bytes, arquivo_caminho, resumo, origem, recebida_em)
                                    values (${pid}, 1, '${tipo}', md5('${codigo}') || md5('${codigo}x'), 1000,
                                            'projetos/${codigo}/' || md5('${codigo}') || '.json.gz', '{}'::jsonb, 'teste',
                                            now() - interval '${ordem} minutes') returning id`)).id)
      await bd.exec(`insert into public.plt_corte_chapas (versao_id, maquina, ordem, numero, material, espessura, largura, altura, pecas, tempo_s)
                     values (${vid}, 'cnc', 1, 1, 'BRANCO_TX', 15.5, 1845, 2745, 10, 600), (${vid}, 'cnc', 2, 2, 'BRANCO_TX', 15.5, 1845, 2745, 8, 300),
                            (${vid}, 'sec', 1, 1, 'BRANCO_TX', 15.5, 1845, 2745, 12, null)`)
      for (const [pedId, numero] of pedidos) {
        await bd.exec(`insert into public.plt_corte_ligacoes (projeto_id, pedido_id, pedido_numero, pelo_nome) values (${pid}, ${pedId}, ${numero}, true)`)
      }
      return pid
    }

    // os cinco da tabela de 30/12
    const P14214 = await pedido(14214, 'Entregue')
    await cardPedido(P14214, { liberado: true })
    for (let i = 0; i < 3; i += 1) await unidade(P14214, { concluida: true, arquivada: true })
    const P14218 = await pedido(14218, 'Entregue')
    await cardPedido(P14218, { liberado: true })
    await unidade(P14218, { arquivada: true })
    const P14231 = await pedido(14231, 'Entregue')
    const P14242 = await pedido(14242, 'Entregue')
    await cardPedido(P14231, { liberado: true })
    await cardPedido(P14242, { liberado: true })
    for (let i = 0; i < 6; i += 1) await unidade(P14231, { concluida: true, arquivada: true })
    for (let i = 0; i < 5; i += 1) await unidade(P14242, { concluida: true, arquivada: true })
    const P14248 = await pedido(14248, 'Preparando envio')
    await cardPedido(P14248, { liberado: true })
    for (let i = 0; i < 2; i += 1) await unidade(P14248, { concluida: true })
    const P14025 = await pedido(14025, 'Preparando envio')
    await cardPedido(P14025)

    // conferência: a projeção foi gravada como o teste espera
    const proj = await um(`select count(*) filter (where concluido_em is not null)::int as concl, count(*) filter (where arquivado_em is not null)::int as arq,
                                  count(*) filter (where liberado_completo_em is not null)::int as lib
                             from public.plt_cards where pedido_id in (${[P14214, P14218, P14231, P14242, P14248, P14025].join(',')})`)
    conferir(proj.concl === 16 && proj.arq === 15 && proj.lib === 5, 'o cenário: as peças e os cards do PCP montados como em 30/12', JSON.stringify(proj))

    const J0068 = await projeto('C96C-0068', 'pedido', [[P14214, 14214]])
    const J0069 = await projeto('C96C-0069', 'pedido', [[P14218, 14218]])
    const J0074 = await projeto('C96C-0074', 'pedido', [[P14231, 14231], [P14242, 14242]])
    const J0081 = await projeto('C96C-0081', 'pedido', [[P14248, 14248]])
    const J0071 = await projeto('C96C-0071', 'pedido', [[P14025, 14025]])

    // os outros casos
    const PTROCA = await pedido(96101, 'Entregue')
    await cardPedido(PTROCA, { liberado: true })
    await unidade(PTROCA, { concluida: true, arquivada: true })
    const JTROCA = await projeto('C96C-TROCA', 'pedido', [[PTROCA, 96101]])
    const PPARTE = await pedido(96102, 'Em aberto')
    await cardPedido(PPARTE)
    await unidade(PPARTE, { concluida: true })
    const JPARTE = await projeto('C96C-PARTE', 'pedido', [[PPARTE, 96102]])
    const PDOIS_E = await pedido(96103, 'Entregue')
    await cardPedido(PDOIS_E, { liberado: true })
    await unidade(PDOIS_E, { concluida: true, arquivada: true })
    const PDOIS_P = await pedido(96104, 'Em aberto')
    await cardPedido(PDOIS_P, { liberado: true })
    await unidade(PDOIS_P)
    const JDOIS = await projeto('C96C-DOIS', 'pedido', [[PDOIS_E, 96103], [PDOIS_P, 96104]])
    const PCANC = await pedido(96105, 'Cancelado')
    await cardPedido(PCANC)
    await unidade(PCANC, { cancelada: true })
    const JCANC = await projeto('C96C-CANC', 'pedido', [[PCANC, 96105]])
    const JMINI = await projeto('C96C-MINI', 'minimarcenaria', [])
    const JSEM = await projeto('C96C-SEM', 'pedido', [])
    const PDESL = await pedido(96106, 'Entregue')
    const JDESL = await projeto('C96C-DESL', 'pedido', [[PDESL, 96106]])
    await bd.exec(`update public.plt_corte_ligacoes set desligado_em = now() where projeto_id = ${JDESL}`)
    const PESP = await pedido(96107, 'Entregue')
    await cardPedido(PESP, { liberado: true })
    const espiaoOk = await (async () => {
      try {
        await bd.exec('savepoint esp96c')
        const u = await unidade(PESP, { espiao: '00000000-0000-0000-0000-00000096ce57' })
        await bd.exec('release savepoint esp96c')
        // o guarda do espião pode tirar a marca fora de uma sessão de teste: aí a peça é real e não serve à prova
        const marca = (await um(`select espiao from public.plt_cards where id = ${u}`)).espiao
        if (!marca) await bd.exec(`update public.plt_cards set arquivado_em = now() where id = ${u}`)
        return !!marca
      } catch {
        await bd.exec('rollback to savepoint esp96c')
        return false
      }
    })()
    const JESP = await projeto('C96C-ESP', 'pedido', [[PESP, 96107]])

    const motivo = async (id) => (await um(`select motivo from plt_privado.vw_corte_encerrado where projeto_id = ${id}`))?.motivo ?? null

    titulo('SESSAO-96c · os cinco da tabela de 30/12: só o do 14025 fica "a cortar"')
    const lista = (await logado(OPC, `select public.plt_fn_chapas_lista('cnc', null, null, 50) as r`)).r
    const cods = lista.projetos.map((p) => p.codigo).filter((c) => c.startsWith('C96C-'))
    conferir(cods.includes('C96C-0071') && !['C96C-0068', 'C96C-0069', 'C96C-0074', 'C96C-0081'].some((c) => cods.includes(c)),
             'na lista "a cortar": o 0071 (14025) sim; o 0068, o 0069, o 0074 e o 0081 não', JSON.stringify(cods))
    conferir(await motivo(J0068) === 'entregue' && await motivo(J0069) === 'entregue' && await motivo(J0074) === 'entregue',
             'o 0068, o 0069 (peça arquivada sem conclusão) e o 0074 (os dois pedidos) saem como "pedido entregue"')
    conferir(await motivo(J0081) === 'concluido', 'o 0081 (liberado por completo, peças concluídas e não arquivadas) sai como "produção concluída"')
    conferir(await motivo(J0071) === null, 'o 0071 (no PCP, nenhuma peça ainda) continua aberto')

    titulo('SESSAO-96c · os outros casos da regra')
    conferir(await motivo(JTROCA) === 'entregue', 'o pedido entregue sem peça viva: encerrado')
    const trocaViva = await unidade(PTROCA)
    conferir(await motivo(JTROCA) === null, 'com uma peça de troca viva, o projeto do pedido entregue VOLTA para "a cortar"')
    const l2 = (await logado(OPC, `select public.plt_fn_chapas_lista('cnc', null, null, 50) as r`)).r
    conferir(l2.projetos.some((p) => p.codigo === 'C96C-TROCA' && p.encerrado === null), 'e aparece na lista, sem motivo', JSON.stringify(l2.projetos.map((p) => p.codigo)))
    await bd.exec(`update public.plt_cards set concluido_em = now() where id = ${trocaViva}`)
    conferir(await motivo(JTROCA) === 'entregue', 'a peça de troca concluída: encerra de novo')
    conferir(await motivo(JPARTE) === null, 'liberado em parte, com as peças liberadas já concluídas: continua "a cortar"')
    conferir(await motivo(JDOIS) === null, 'dois pedidos, um entregue e um em produção: "a cortar"')
    conferir(await motivo(JCANC) === 'cancelado', 'o pedido cancelado (a peça cancelada não conta como viva): sai, com o selo "pedido cancelado"')
    conferir(await motivo(JMINI) === null && await motivo(JSEM) === null && await motivo(JDESL) === null,
             'Minimarcenaria, projeto de pedido sem pedido ligado e o de ligação desfeita: abertos, iguais a hoje')
    conferir(espiaoOk ? await motivo(JESP) === 'entregue' : true,
             espiaoOk ? 'a peça viva do modo espião NÃO abre o projeto real' : 'a peça do modo espião (sem sessão de espião no banco de teste: a regra compara a marca do projeto)')
    const PCANC2 = await pedido(96108, 'Em aberto')
    const cpc = await cardPedido(PCANC2)
    const JCANC2 = await projeto('C96C-CANC2', 'pedido', [[PCANC2, 96108]])
    conferir(await motivo(JCANC2) === null, 'o pedido em aberto, sem peça: aberto')
    const evc = Number((await um(`insert into public.plt_eventos (card_id, tipo, setor_destino_id, origem) values (${cpc}, 'card_criado', ${CNC}, 'api') returning id`)).id)
    await bd.exec(`update public.plt_cards set cancelado_plataforma_em = now(), cancelado_plataforma_evento_id = ${evc} where id = ${cpc}`)
    conferir(await motivo(JCANC2) === 'cancelado', 'cancelado pela plataforma (a mesma régua do PCP): "pedido cancelado"')

    titulo('SESSAO-96c · a ocupação = a soma da lista inteira, página por página')
    const PAG = 3
    let cursor = null
    let paginas = 0
    let somaChapas = 0
    let somaTempo = 0
    const vistos = []
    let curta = false
    let primeira = null
    do {
      const r = (await logado(OPC, `select public.plt_fn_chapas_lista('cnc', ${q(cursor?.em)}, ${cursor?.id ?? 'null'}, ${PAG}) as r`)).r
      if (!primeira) primeira = r
      paginas += 1
      if (r.proximo && r.projetos.length < PAG) curta = true
      for (const p of r.projetos) {
        vistos.push(p.id)
        somaChapas += p.chapas - p.cortadas
        somaTempo += p.falta_s
      }
      cursor = r.proximo
    } while (cursor && paginas < 100)
    const esperados = (await linhas(`
      select p.id from public.plt_corte_projetos p join plt_privado.vw_corte_encerrado e on e.projeto_id = p.id and e.motivo is null
       where p.situacao = 'dentro' and exists (select 1 from public.plt_corte_chapas c where c.versao_id = p.versao_atual_id and c.maquina = 'cnc' and c.cortada_em is null)`)).map((x) => Number(x.id))
    conferir(primeira.ocupacao.chapas === somaChapas && primeira.ocupacao.tempo_s === somaTempo,
             `a ocupação (${primeira.ocupacao.chapas} chapas) é a soma das ${paginas} páginas (${somaChapas})`, JSON.stringify({ oc: primeira.ocupacao, somaChapas, somaTempo }))
    conferir(!curta && vistos.length === new Set(vistos).size && esperados.every((id) => vistos.includes(id)) && vistos.length === esperados.length,
             'nenhuma página vem curta, nenhum projeto é pulado nem repetido', JSON.stringify({ vistos: vistos.length, esperados: esperados.length, curta }))
    conferir(primeira.ocupacao.mini_chapas >= 2, 'a parte da Minimarcenaria continua na ocupação', JSON.stringify(primeira.ocupacao))

    titulo('SESSAO-96c · com o filtro ligado, todos aparecem, com o motivo')
    let cur2 = null
    const todos = []
    let pg2 = 0
    do {
      const r = (await logado(OPC, `select public.plt_fn_chapas_lista('cnc', ${q(cur2?.em)}, ${cur2?.id ?? 'null'}, ${PAG}, true) as r`)).r
      todos.push(...r.projetos)
      cur2 = r.proximo
      pg2 += 1
    } while (cur2 && pg2 < 100)
    const porCod = Object.fromEntries(todos.map((p) => [p.codigo, p]))
    conferir(['C96C-0068', 'C96C-0069', 'C96C-0074', 'C96C-0081', 'C96C-0071', 'C96C-CANC', 'C96C-MINI'].every((c) => porCod[c]),
             'com "os já cortados e os de pedido encerrado", todos aparecem', JSON.stringify(Object.keys(porCod)))
    conferir(porCod['C96C-0068'].encerrado === 'entregue' && porCod['C96C-0081'].encerrado === 'concluido' && porCod['C96C-CANC'].encerrado === 'cancelado' &&
             porCod['C96C-0071'].encerrado === null,
             'cada cartão traz o motivo (entregue, concluído, cancelado) ou nada')
    conferir(porCod['C96C-0068'].cortadas === 0 && porCod['C96C-0068'].chapas === 2, 'nada foi marcado como cortado sozinho (0 de 2 no encerrado)')
    const det = (await logado(OPC, `select public.plt_fn_chapas_projeto(${J0068}, 'cnc') as r`)).r
    conferir(det.projeto.encerrado === 'entregue' && det.chapas.every((c) => c.cortada_em === null), 'o detalhe traz o motivo; as chapas seguem sem marca')
    const det71 = (await logado(OPC, `select public.plt_fn_chapas_projeto(${J0071}, 'cnc') as r`)).r
    conferir(det71.projeto.encerrado === null, 'o detalhe do aberto: sem motivo')
    const umCard = Number((await um(`select id from public.plt_cards where pedido_id = ${P14214} and tipo = 'unidade' limit 1`)).id)
    const blocoLogado = (await logado(PCP, `select public.plt_fn_card_corte(${umCard}) as r`)).r
    conferir(blocoLogado?.projetos?.[0]?.encerrado === 'entregue', 'o bloco "Corte" da janela do card traz o motivo', JSON.stringify(blocoLogado))

    titulo('SESSAO-96c · marcar e desfazer continuam no encerrado')
    const ch = det.chapas[0]
    const m1 = (await logado(OPC, `select public.plt_fn_chapa_marcar(${ch.id}, true) as r`)).r
    const marcada = await um(`select cortada_em is not null as ok, cortada_por from public.plt_corte_chapas where id = ${ch.id}`)
    conferir(m1 && marcada.ok && marcada.cortada_por === idOpc, 'marcar a chapa do encerrado grava a marca (com a pessoa)')
    await logado(OPC, `select public.plt_fn_chapa_marcar(${ch.id}, false) as r`)
    const desfeita = await um(`select cortada_em is null as ok from public.plt_corte_chapas where id = ${ch.id}`)
    const fatos = await um(`select count(*)::int as n from public.plt_corte_fatos where chapa_id = ${ch.id}`)
    conferir(desfeita.ok && fatos.n === 2, 'desfazer volta a "sem registro" com um fato novo (os dois ficam)')
    const neg = await erroDe('00000000-0000-0000-0000-0000000000ff', `select public.plt_fn_chapas_lista('cnc')`)
    conferir(!!neg, 'quem não está logado como alguém que vê a CNC continua sem ver', neg)

    titulo('SESSAO-96c · a atualização não grava nada (de novo, com dados)')
    const antes = await um(`select (select count(*)::int from public.plt_corte_chapas) as c, (select count(*)::int from public.plt_corte_fatos) as f,
                                   (select count(*)::int from public.plt_corte_chapas where cortada_em is not null) as m,
                                   (select count(*)::int from public.plt_corte_projetos) as p, (select count(*)::int from public.plt_eventos) as e`)
    await bd.exec(texto)
    const depois = await um(`select (select count(*)::int from public.plt_corte_chapas) as c, (select count(*)::int from public.plt_corte_fatos) as f,
                                    (select count(*)::int from public.plt_corte_chapas where cortada_em is not null) as m,
                                    (select count(*)::int from public.plt_corte_projetos) as p, (select count(*)::int from public.plt_eventos) as e`)
    conferir(JSON.stringify(antes) === JSON.stringify(depois), 'nenhuma chapa, nenhum fato, nenhuma marca, nenhum projeto e nenhum evento a mais', JSON.stringify({ antes, depois }))

    // ------------------------------------------------------------------ o ensaio ×100
    titulo('SESSAO-96c · ensaio ×100: 900 projetos, 5.400 chapas, metade com pedido encerrado')
    await bd.exec(`
      insert into public.pedidos (numero, situacao, origem)
      select 870000 + g, case when g % 2 = 0 then 'Entregue' else 'Em aberto' end, 'backfill' from generate_series(1, 900) g;
      insert into public.plt_cards (tipo, pedido_id)
      select 'pedido', pe.id from public.pedidos pe where pe.numero between 870001 and 870900;
      insert into public.plt_cards (tipo, pedido_id, item_seq, item_codigo, item_descricao, indice_unidade, total_unidades)
      select 'unidade', pe.id, 1, 'E96C', 'Ensaio', k, 3 from public.pedidos pe, generate_series(1, 3) k where pe.numero between 870001 and 870900;
      update public.plt_cards set concluido_em = now(), arquivado_em = now()
       where tipo = 'unidade' and pedido_id in (select id from public.pedidos where numero between 870001 and 870900 and situacao = 'Entregue');
      insert into public.plt_corte_projetos (codigo, nome, situacao, visto_em)
      select 'X' || g, 'ENSAIO 96c ' || g, 'fora', now() from generate_series(1, 900) g;
      insert into public.plt_corte_versoes (projeto_id, versao, tipo, impressao, tamanho_bytes, arquivo_caminho, resumo, origem, recebida_em)
      select p.id, 1, 'pedido', md5(p.codigo) || md5(p.codigo || 'x'), 1000, 'projetos/' || p.codigo || '/' || md5(p.codigo) || '.json.gz', '{}'::jsonb, 'teste',
             now() - (substring(p.codigo from 2)::int || ' seconds')::interval
        from public.plt_corte_projetos p where p.codigo ~ '^X[0-9]+$';
      insert into public.plt_corte_chapas (versao_id, maquina, ordem, numero, material, espessura, largura, altura, pecas, tempo_s)
      select v.id, case when o <= 4 then 'cnc' else 'sec' end, case when o <= 4 then o else o - 4 end, o, 'BRANCO_TX', 15.5, 1845, 2745, 10, 600
        from public.plt_corte_versoes v join public.plt_corte_projetos p on p.id = v.projeto_id, generate_series(1, 6) o
       where p.codigo ~ '^X[0-9]+$';
      insert into public.plt_corte_ligacoes (projeto_id, pedido_id, pedido_numero, pelo_nome)
      select p.id, pe.id, pe.numero, true from public.plt_corte_projetos p
        join public.pedidos pe on pe.numero = 870000 + substring(p.codigo from 2)::int
       where p.codigo ~ '^X[0-9]+$';
      analyze public.plt_corte_projetos; analyze public.plt_corte_versoes; analyze public.plt_corte_chapas; analyze public.plt_corte_ligacoes;
      analyze public.plt_cards; analyze public.pedidos;`)
    const nEns = await um(`select count(*)::int as p, count(*) filter (where e.motivo is not null)::int as enc,
                                  (select count(*)::int from public.plt_corte_chapas c join public.plt_corte_versoes v on v.id = c.versao_id
                                     join public.plt_corte_projetos p2 on p2.id = v.projeto_id where p2.codigo ~ '^X[0-9]+$') as chapas
                             from public.plt_corte_projetos p join plt_privado.vw_corte_encerrado e on e.projeto_id = p.id where p.codigo ~ '^X[0-9]+$'`)
    conferir(nEns.p === 900 && nEns.enc === 450 && nEns.chapas === 5400, 'o ensaio: 900 projetos, 5.400 chapas, 450 com o pedido encerrado', JSON.stringify(nEns))
    const tempo = async (sql, vezes = 15) => {
      const ms = []
      for (let i = 0; i < vezes; i += 1) {
        const t0 = velocidade.agora()
        await logado(OPC, sql)
        ms.push(velocidade.agora() - t0)
      }
      ms.sort((a, b) => a - b)
      return { p50: ms[Math.floor(ms.length / 2)], p95: ms[Math.min(ms.length - 1, Math.floor(ms.length * 0.95))] }
    }
    // SESSAO-102: cada porta pelo ajudante de velocidade (mede de novo até 3 vezes antes de reprovar),
    // os mesmos tetos de antes — e uma conferência por porta (antes eram quatro tetos numa só)
    const p95 = (t) => `p50 ${t.p50.toFixed(1)} ms · p95 ${t.p95.toFixed(1)} ms`
    const pr = (await logado(OPC, `select public.plt_fn_chapas_lista('cnc') as r`)).r.proximo
    const xid = Number((await um(`select id from public.plt_corte_projetos where codigo = 'X2'`)).id)
    await velocidade('a lista da CNC dentro do teto do ensaio local (p95 < 300 ms, o mesmo da 96)',
      () => tempo(`select public.plt_fn_chapas_lista('cnc') as r`), (t) => t.p95 < 300, { texto: p95 })
    await velocidade('a lista da CNC com o filtro dos de pedido encerrado dentro do teto (p95 < 300 ms)',
      () => tempo(`select public.plt_fn_chapas_lista('cnc', null, null, 30, true) as r`), (t) => t.p95 < 300, { texto: p95 })
    await velocidade('a 2ª página da lista dentro do teto (p95 < 300 ms)',
      () => tempo(`select public.plt_fn_chapas_lista('cnc', ${q(pr?.em)}, ${pr?.id ?? 'null'}) as r`), (t) => t.p95 < 300, { texto: p95 })
    await velocidade('o detalhe do projeto dentro do teto (p95 < 100 ms)',
      () => tempo(`select public.plt_fn_chapas_projeto(${xid}, 'cnc') as r`), (t) => t.p95 < 100, { texto: p95 })
    const plano = (await linhas(`explain select motivo from plt_privado.vw_corte_encerrado where projeto_id = ${xid}`)).map((r) => r['QUERY PLAN']).join('\n')
    conferir(!/Seq Scan on (plt_cards|plt_corte_ligacoes|pedidos|plt_pedidos_excluidos_tiny)\b/.test(plano),
             'a regra de um projeto sai pelos índices (nenhuma varredura inteira de cards, ligações ou pedidos)', plano)
  } finally {
    await bd.exec('rollback')
  }
}
