/**
 * SESSAO-94 · A etiqueta da peça: a porta das etiquetas e o 3D para quem está logado.
 *
 * Prova, num banco de teste e numa transação desfeita no fim (nada fica):
 *   1. a atualização roda duas vezes por cima da 93 (E-81); a porta nova é de quem
 *      está logado, nunca do visitante; a régua da versão é privada;
 *   2. a versão das peças: a aprovada (mesmo com uma pendente mais nova); sem ela, a
 *      mais nova com peças; o rascunho sem peças não serve;
 *   3. a porta pelos cards: a ordem pedida, cada versão uma vez só, as peças em ordem,
 *      o pedido e a reposição, e o "sem etiqueta" com o motivo (sem modelo, sem peças,
 *      não é móvel, não existe); o repetido não duplica;
 *   4. quem vê o card imprime: o operador do setor sim; o de outro setor, "você não vê";
 *   5. pelo modelo: só com "ver modelos"; o topo sem pedido; o teto de 100 cards;
 *   6. o 3D pelo endereço: qualquer pessoa logada (até sem "ver modelos") abre a porta e
 *      o arquivo da forma; o visitante continua sem nada; o pacote inteiro, nunca;
 *   4b. os cargos: todo cargo que vê o quadro ganha a chave de imprimir (o operador do
 *      galpão imprime sem ajuste nenhum); o vendedor e o tablet não; nenhuma outra
 *      permissão muda; quem teve a chave tirada à mão continua sem; a trilha do cargo;
 *      a segunda rodada não muda nada;
 *   7. o ensaio ×100: 1 card com 30 peças, 30 cards com 900 etiquetas e 100 cards, com
 *      7.000 modelos e 175.000 peças por baixo; as peças pelo índice da versão.
 */
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { ESQUEMA_STORAGE } from './sessao-69-permissoes.mjs'

const MINHA = '20261224140000_plt_94_etiquetas.sql'
// a chave de imprimir (o bloco da 88 reaplica o catálogo dela; o da 94 volta a valer aqui)
const CATALOGO = '20261224135000_plt_94_catalogo.sql'
// a chave nos cargos que veem o quadro (muda dado: autorizado pelo dono em 28/12/2026, 21:32 — D-796)
const CARGOS = '20261224150000_plt_94_cargos.sql'

export default async function blocoEtiquetas({ bd, conferir, velocidade, titulo, MIGRATIONS }) {
  titulo('SESSAO-94 · a atualização reaplica por cima da 93, duas vezes (E-81)')
  await bd.exec(await readFile(path.join(MIGRATIONS, CATALOGO), 'utf8'))
  await bd.exec(await readFile(path.join(MIGRATIONS, MINHA), 'utf8'))
  await bd.exec(await readFile(path.join(MIGRATIONS, MINHA), 'utf8'))
  conferir(true, 'roda duas vezes seguidas sem erro')

  const um = async (sql) => (await bd.query(sql)).rows[0]
  const linhas = async (sql) => (await bd.query(sql)).rows
  const como = (auth) => bd.exec(`select set_config('request.jwt.claim.sub', '${auth ?? ''}', false)`)
  const logado = async (auth, sql) => {
    await bd.exec('savepoint l94')
    try {
      await como(auth)
      await bd.exec('set local role authenticated')
      const r = await um(sql)
      await bd.exec('reset role')
      await bd.exec('release savepoint l94')
      return r
    } catch (e) {
      await bd.exec('rollback to savepoint l94')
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
  const comoVisitante = async (sql) => {
    await bd.exec('savepoint an94')
    try {
      await bd.exec('set local role anon')
      await bd.exec(sql)
      return null
    } catch (e) {
      return e.message
    } finally {
      await bd.exec('rollback to savepoint an94')
      await bd.exec('reset role')
    }
  }
  const j = (o) => `'${JSON.stringify(o).replace(/'/g, "''")}'::jsonb`

  titulo('SESSAO-94 · a estrutura: a porta das etiquetas e a régua da versão')
  const porta = await um(`select has_function_privilege('authenticated', 'public.plt_fn_etiquetas_pecas(bigint[], bigint)', 'execute') as logado,
                                 has_function_privilege('anon', 'public.plt_fn_etiquetas_pecas(bigint[], bigint)', 'execute') as anonimo,
                                 has_function_privilege('authenticated', 'plt_privado.fn_modelo_versao_das_pecas(bigint)', 'execute') as regua`)
  conferir(porta.logado && !porta.anonimo && !porta.regua, 'a porta das etiquetas é de quem está logado (nunca do visitante); a régua da versão é privada', JSON.stringify(porta))

  await bd.exec('begin')
  try {
    // ---------------------------------------------------------------- o cenário
    const ADM = '00000000-0000-0000-0000-0000000940a0'
    const OPE = '00000000-0000-0000-0000-0000000940b0'
    const OUT = '00000000-0000-0000-0000-0000000940c0'
    const VEN = '00000000-0000-0000-0000-0000000940d0'
    const cargo = async (chave) => Number((await um(`select id from public.plt_cargos where tipo = 'cargo' and chave = '${chave}'`)).id)
    const pessoa = async (auth, nome, chave, nivel, n) => {
      await bd.exec(`insert into public.plt_usuarios (nome, email, cpf, usuario, auth_user_id, cargo_id, nivel, senha_padrao)
                     values ('${nome}', '${nome.replace(/\W/g, '').toLowerCase()}@s94.teste', '9499000000${n}',
                             '${nome.replace(/\W/g, '').toLowerCase()}', '${auth}', ${await cargo(chave)}, '${nivel}', false)`)
      await bd.exec(`update public.plt_usuarios set cargo_id = ${await cargo(chave)}, nivel = '${nivel}', permissoes_extra = '{}', permissoes_tiradas = '{}' where auth_user_id = '${auth}'`)
    }
    await pessoa(ADM, 'Admin Etiquetas 94', 'admin', 'admin', 1)
    await pessoa(OPE, 'Operador SECC 94', 'operador_producao', 'operador', 2)
    await pessoa(OUT, 'Operador Montagem 94', 'operador_producao', 'operador', 3)
    await pessoa(VEN, 'Vendedor 94', 'vendedor', 'administrativo', 4)
    // a chave de imprimir: o Admin completo tem sozinho; o cargo do galpão recebe aqui (como ficaria com a opção 1 do dono —
    // pelo cargo, não pelo ajuste da pessoa: na bateria inteira uma regra antiga regrava o ajuste)
    // (na bateria inteira, a conversão antiga — só da bateria; o banco de verdade a apagou na SESSAO-81 — grava em
    //  quem nasce no meio dela o que "hoje" não tinha como TIRADO, inclusive esta chave: os ajustes dos dois
    //  operadores são zerados e a conta pronta recalculada pela conta do motor — o que se prova é a porta)
    const darAoGalpao = async (sim) => {
      await bd.exec(`update public.plt_cargos set permissoes = ${sim ? "array_append(array_remove(permissoes, 'producao.card.imprimir_etiquetas'), 'producao.card.imprimir_etiquetas')" : "array_remove(permissoes, 'producao.card.imprimir_etiquetas')"} where tipo = 'cargo' and chave = 'operador_producao'`)
      await bd.exec(`set session_replication_role = replica`)
      await bd.exec(`update public.plt_usuarios u set permissoes_extra = '{}', permissoes_tiradas = '{}', permissoes_efetivas = plt_privado.fn_permissoes_calcular(u.nivel, c.permissoes, '{}', '{}')
                       from public.plt_cargos c where c.id = u.cargo_id and u.auth_user_id in ('${OPE}', '${OUT}')`)
      await bd.exec(`set session_replication_role = origin`)
    }
    await bd.exec(`insert into public.plt_usuario_setores (usuario_id, setor_id)
                   select u.id, s.id from public.plt_usuarios u, public.plt_setores s
                    where (u.usuario, s.codigo) in (('operadorsecc94', 'secc'), ('operadormontagem94', 'montagem'))`)
    const id = async (sql) => Number((await um(sql)).id)
    const SECC = await id(`select id from public.plt_setores where codigo = 'secc'`)

    // os produtos do Tiny da fábrica (A, B, C com modelo; D sem modelo)
    await bd.exec(`insert into public.produtos (tiny_id, codigo, descricao, classe, situacao, unidade) values
                     (9940001, 'S94A', 'Balcão da pia Teste 94', 'F', 'A', 'un'),
                     (9940002, 'S94B', 'Armário Teste 94', 'F', 'A', 'un'),
                     (9940003, 'S94C', 'Nicho Teste 94', 'F', 'A', 'un'),
                     (9940004, 'S94D', 'Mesa sem modelo Teste 94', 'F', 'A', 'un')
                   on conflict (tiny_id) do nothing`)
    // os modelos: A com a 1 aprovada (3 peças) e a 2 pendente (4 peças); B só com a 1 pendente; C só com o rascunho
    const versao = async (codigo, nome, v, situacao, origem = 'puxada_factory') => {
      await bd.exec(`insert into public.plt_modelos (codigo, nome, linha) values ('${codigo}', '${nome}', 'DOMOBY/Teste')
                     on conflict (codigo) do nothing`)
      return id(`insert into public.plt_modelo_versoes (modelo_id, codigo_recebido, versao, situacao, origem, nome, linha, impressao,
                                                        tamanho_bytes, arquivo_caminho, resumo, recebida_em)
                 select m.id, m.codigo, ${v}, '${situacao}', '${origem}', m.nome, m.linha, md5(m.codigo || ${v}) || md5(m.codigo || ${v} || 'x'), 1000,
                        'pacotes/' || m.codigo || '/v${v}.json.gz', '{"pecas": {"linhas": 1}}'::jsonb, now() + make_interval(secs => ${v})
                   from public.plt_modelos m where m.codigo = '${codigo}' returning id`)
    }
    const pecas = async (versaoId, lista) => {
      await bd.exec('alter table public.plt_modelo_pecas disable trigger plt_modelo_pecas_guarda')
      for (const p of lista)
        await bd.exec(`insert into public.plt_modelo_pecas (versao_id, numero, nome, tipo, comprimento_mm, largura_mm, espessura_mm, material, veio,
                                                            fita_c1, fita_c2, fita_l1, colagem_tipo, colagem_par)
                       values (${versaoId}, ${p.n}, '${p.nome ?? `peça ${p.n}`}', 'chapa', 716, 550, 15.5, '${p.mat ?? 'BRANCO_TX'}', false,
                               ${p.fita ? "'19x045branco tx'" : 'null'}, ${p.fita ? "'19x045branco tx'" : 'null'}, null,
                               ${p.col ? `'${p.col}'` : 'null'}, ${p.col ? 1 : 'null'})`)
      await bd.exec('alter table public.plt_modelo_pecas enable trigger plt_modelo_pecas_guarda')
    }
    const vA0 = await versao('s94aaaaa', 'Balcão 2PT Teste', 0, 'rascunho', 'carga_inicial')
    const vA1 = await versao('s94aaaaa', 'Balcão 2PT Teste', 1, 'aprovada')
    const vA2 = await versao('s94aaaaa', 'Balcão 2PT Teste', 2, 'pendente')
    const vB1 = await versao('s94bbbbb', 'Armário Teste', 1, 'pendente')
    const vC0 = await versao('s94ccccc', 'Nicho Teste', 0, 'rascunho', 'carga_inicial')
    await pecas(vA1, [{ n: 3, nome: 'Fundo' }, { n: 1, nome: 'Lateral direita', fita: true, col: 'D' }, { n: 2, nome: 'Lateral esquerda', col: 'D' }])
    await pecas(vA2, [{ n: 1 }, { n: 2 }, { n: 3 }, { n: 4 }])
    await pecas(vB1, [{ n: 1, mat: 'PRETO_FLORA' }, { n: 2, mat: 'PRETO_GUARARAPES' }])
    const modelo = (c) => id(`select id from public.plt_modelos where codigo = '${c}'`)
    const mA = await modelo('s94aaaaa')
    const mB = await modelo('s94bbbbb')
    const mC = await modelo('s94ccccc')
    await bd.exec(`insert into public.plt_modelo_produtos (modelo_id, produto_tiny_id) values
                     (${mA}, 9940001), (${mB}, 9940002), (${mC}, 9940003)`)

    // os cards: um pedido com quatro móveis (A, B, C, D) na SECC, e uma reposição de A
    const pid = await id(`insert into public.pedidos (numero, situacao, data_pedido, origem) values (994001, 'aprovado', current_date, 'webhook') returning id`)
    // o card do pedido nasce sozinho com o pedido (o gatilho da entrada)
    const cardPedido = await id(`select id from public.plt_cards where pedido_id = ${pid} and tipo = 'pedido'`)
    const unidade = async (seq, sku, desc, pedido = pid, pai = cardPedido, produto = null) => {
      const c = await id(`insert into public.plt_cards (tipo, pedido_id, card_pai_id, item_seq, item_codigo, item_descricao, indice_unidade, total_unidades, produto_tiny_id)
                          values ('unidade', ${pedido ?? 'null'}, ${pai ?? 'null'}, ${seq}, '${sku}', '${desc}', 1, 1, ${produto ?? 'null'}) returning id`)
      await bd.exec(`insert into public.plt_eventos (card_id, tipo, setor_destino_id, origem) values (${c}, 'card_criado', ${SECC}, 'api')`)
      return c
    }
    const cA = await unidade(1, 'S94A', 'Balcão da pia Teste 94')
    const cB = await unidade(2, 'S94B', 'Armário Teste 94')
    const cC = await unidade(3, 'S94C', 'Nicho Teste 94')
    const cD = await unidade(4, 'S94D', 'Mesa sem modelo Teste 94')
    const cRep = await unidade(1, 'S94A', 'Balcão da pia Teste 94', null, null, 9940001)

    titulo('SESSAO-94 · a versão das peças (a mesma régua do 3D)')
    const reg = await um(`select plt_privado.fn_modelo_versao_das_pecas(${mA}) as a, plt_privado.fn_modelo_versao_das_pecas(${mB}) as b,
                                 plt_privado.fn_modelo_versao_das_pecas(${mC}) as c`)
    conferir(Number(reg.a) === vA1 && Number(reg.b) === vB1 && reg.c === null,
             'a aprovada vale mesmo com uma pendente mais nova; sem aprovada, a mais nova com peças; o rascunho sem peças não serve',
             JSON.stringify({ ...reg, vA1, vA2, vB1, vA0, vC0 }))

    titulo('SESSAO-94 · a porta pelos cards: a ordem, cada versão uma vez, o "sem etiqueta"')
    const r = (await logado(ADM, `select public.plt_fn_etiquetas_pecas(array[${cB}, ${cA}, ${cC}, ${cD}, ${cardPedido}, ${cA}, 987654321, ${cRep}]::bigint[]) as r`)).r
    const ordem = r.moveis.map((m) => m.card_id)
    conferir(JSON.stringify(ordem) === JSON.stringify([cB, cA, cRep]), 'os móveis saem na ordem pedida (o repetido não duplica)', JSON.stringify(ordem))
    conferir(r.versoes.length === 2 && r.versoes.map((v) => v.id).join() === `${vB1},${vA1}`,
             'cada versão vem uma vez só (dois cards do mesmo móvel, uma versão)', JSON.stringify(r.versoes.map((v) => v.id)))
    const va = r.versoes.find((v) => v.id === vA1)
    conferir(va.situacao === 'aprovada' && va.modelo.codigo === 's94aaaaa' && va.pecas.map((p) => p.numero).join() === '1,2,3'
             && va.pecas[0].fita_c1 === '19x045branco tx' && va.pecas[0].colagem_tipo === 'D' && va.pecas[0].colagem_par === 1,
             'as peças em ordem de número, com as fitas e a colagem', JSON.stringify(va.pecas[0]))
    const mA_ = r.moveis.find((m) => m.card_id === cA)
    const mRep = r.moveis.find((m) => m.card_id === cRep)
    conferir(mA_.pedido_numero === 994001 && !mA_.reposicao && mA_.movel === 'Balcão da pia Teste 94'
             && mRep.pedido_numero === null && mRep.reposicao === true && Number(mRep.versao_id) === vA1,
             'o pedido no card do pedido; "Reposição" no card de estoque; o nome do produto do Tiny', JSON.stringify({ mA_, mRep }))
    const motivos = Object.fromEntries(r.sem_etiqueta.map((s) => [s.card_id, s.motivo]))
    conferir(motivos[cC] === 'sem_pecas' && motivos[cD] === 'sem_modelo' && motivos[cardPedido] === 'nao_e_movel'
             && motivos[987654321] === 'nao_existe' && r.sem_etiqueta.length === 4
             && r.sem_etiqueta.find((s) => s.card_id === cC).modelo?.codigo === 's94ccccc',
             'sem etiqueta, com o motivo: sem peças (com o modelo, para o atalho), sem modelo, não é móvel, não existe', JSON.stringify(r.sem_etiqueta))

    titulo('SESSAO-94 · os cargos: quem vê o quadro dos setores ganha a chave de imprimir (o dono, 28/12, 21:32)')
    // o retrato de antes: a chave em cargo nenhum (a bateria já aplicou o arquivo lá no começo)
    await bd.exec(`update public.plt_cargos set permissoes = array_remove(permissoes, 'producao.card.imprimir_etiquetas')
                    where tipo = 'cargo' and 'producao.card.imprimir_etiquetas' = any (permissoes) and not ('*' = any (permissoes))`)
    // quem teve a chave tirada à mão (uma pessoa nova do galpão, ligada à SECC)
    const TIR = '00000000-0000-0000-0000-0000000940e0'
    await pessoa(TIR, 'Operador Tirada 94', 'operador_producao', 'operador', 5)
    await bd.exec(`insert into public.plt_usuario_setores (usuario_id, setor_id)
                   select u.id, ${SECC} from public.plt_usuarios u where u.auth_user_id = '${TIR}'`)
    // os operadores sem ajuste nenhum, e o "tirado à mão" só com a chave tirada (depois de ligar ao setor: a
    // conversão antiga — só da bateria, o banco de verdade a apagou na SESSAO-81 — roda nesse gesto)
    await bd.exec(`set session_replication_role = replica`)
    await bd.exec(`update public.plt_usuarios u
                      set permissoes_extra = '{}',
                          permissoes_tiradas = case when u.auth_user_id = '${TIR}' then array['producao.card.imprimir_etiquetas'] else '{}' end,
                          permissoes_efetivas = plt_privado.fn_permissoes_calcular(u.nivel, c.permissoes, '{}',
                            case when u.auth_user_id = '${TIR}' then array['producao.card.imprimir_etiquetas'] else '{}' end)
                     from public.plt_cargos c where c.id = u.cargo_id and u.auth_user_id in ('${OPE}', '${OUT}', '${TIR}')`)
    await bd.exec(`set session_replication_role = origin`)
    const cargosAgora = async () => linhas(`select id, chave, modo, arquivado_em is not null as arquivado, permissoes
                                              from public.plt_cargos where tipo = 'cargo' order by id`)
    const ajustesAgora = async () => JSON.stringify(await linhas(`select id, permissoes_extra, permissoes_tiradas from public.plt_usuarios order by id`))
    const logsCargo = async () => Number((await um(`select count(*)::int as n from public.plt_logs_atividade where acao = 'cargo_editado'`)).n)
    const K = 'producao.card.imprimir_etiquetas'
    const antes = await cargosAgora()
    const ajustesAntes = await ajustesAgora()
    const logsAntes = await logsCargo()
    await bd.exec(await readFile(path.join(MIGRATIONS, CARGOS), 'utf8'))
    const depois = await cargosAgora()
    const porId = Object.fromEntries(antes.map((c) => [c.id, c]))
    const veQuadro = (c) => c.permissoes.includes('producao.quadro.ver') || c.permissoes.includes('producao.quadro.ver_todos')
    const esperado = antes.filter((c) => veQuadro(c) && !c.modo && !c.arquivado && !c.permissoes.includes('*')).map((c) => c.chave).sort()
    const ganharam = depois.filter((c) => c.permissoes.includes(K) && !porId[c.id].permissoes.includes(K)).map((c) => c.chave).sort()
    conferir(esperado.length >= 3 && JSON.stringify(ganharam) === JSON.stringify(esperado) && ganharam.includes('operador_producao'),
             'todo cargo que vê o quadro dos setores ganhou a chave de imprimir (e só eles)', JSON.stringify({ esperado, ganharam }))
    const ven = depois.find((c) => c.chave === 'vendedor')
    const tab = depois.find((c) => c.chave === 'tablet')
    conferir(ven && !veQuadro(ven) && !ven.permissoes.includes(K) && tab && !tab.permissoes.includes(K),
             'o vendedor (não vê o quadro) não ganhou; o tablet (conta de uma tela só) também não', JSON.stringify({ ven: ven?.permissoes, tab: tab?.permissoes }))
    const outras = depois.filter((c) => {
      const a = [...porId[c.id].permissoes].sort()
      const d = c.permissoes.filter((x) => x !== K || porId[c.id].permissoes.includes(K)).sort()
      return JSON.stringify(a) !== JSON.stringify(d)
    }).map((c) => c.chave)
    conferir(outras.length === 0 && depois.length === antes.length, 'nenhuma outra permissão mudou em cargo nenhum (ninguém perdeu nada)', JSON.stringify(outras))
    conferir((await ajustesAgora()) === ajustesAntes, 'nenhum ajuste de pessoa (extras e tiradas) foi tocado')
    const trilha = await linhas(`select contexto from public.plt_logs_atividade where acao = 'cargo_editado' order by id desc limit ${ganharam.length}`)
    conferir((await logsCargo()) === logsAntes + ganharam.length
             && trilha.every((t) => !t.contexto.antes.permissoes.includes(K) && t.contexto.depois.permissoes.includes(K) && /28\/12\/2026/.test(t.contexto.motivo)),
             'cada cargo mudado ficou na trilha dos cargos ("cargo editado", com o antes, o depois e o motivo)', JSON.stringify(trilha.map((t) => t.contexto.nome)))
    const contas = await linhas(`select u.auth_user_id::text as a, '${K}' = any (u.permissoes_efetivas) as tem, u.permissoes_extra, u.permissoes_tiradas
                                   from public.plt_usuarios u where u.auth_user_id in ('${OPE}', '${TIR}', '${VEN}')`)
    const c_ = Object.fromEntries(contas.map((c) => [c.a, c]))
    conferir(c_[OPE].tem && c_[OPE].permissoes_extra.length === 0 && c_[OPE].permissoes_tiradas.length === 0 && !c_[TIR].tem && !c_[VEN].tem,
             'a conta pronta acompanha: o operador do galpão tem a chave sem ajuste nenhum; quem teve a chave tirada à mão e o vendedor, não', JSON.stringify(contas))
    const tirou = await erroDe(TIR, `select public.plt_fn_etiquetas_pecas(array[${cA}]::bigint[])`)
    const vendeu = await erroDe(VEN, `select public.plt_fn_etiquetas_pecas(array[${cA}]::bigint[])`)
    conferir(/permissão de imprimir as etiquetas/.test(tirou ?? '') && /permissão de imprimir as etiquetas/.test(vendeu ?? ''),
             'a porta recusa quem teve a chave tirada à mão e o vendedor', `${tirou} | ${vendeu}`)
    await bd.exec(await readFile(path.join(MIGRATIONS, CARGOS), 'utf8'))
    conferir(JSON.stringify(await cargosAgora()) === JSON.stringify(depois) && (await logsCargo()) === logsAntes + ganharam.length
             && (await ajustesAgora()) === ajustesAntes,
             'a segunda rodada não muda nada (nem cargo, nem trilha, nem ajuste)')

    titulo('SESSAO-94 · quem vê o card imprime as etiquetas dele')
    const conta = await um(`select u.nivel, u.permissoes_extra, 'producao.card.imprimir_etiquetas' = any (u.permissoes_efetivas) as tem,
                                  (select count(*)::int from plt_privado.fn_catalogo() k where k.codigo = 'producao.card.imprimir_etiquetas') as no_catalogo,
                                  u.permissoes_tiradas
                             from public.plt_usuarios u where u.auth_user_id = '${OPE}'`)
    conferir(conta.tem === true, 'o operador do galpão com a chave no cargo tem a chave na conta pronta', JSON.stringify(conta))
    const ope = (await logado(OPE, `select public.plt_fn_etiquetas_pecas(array[${cA}]::bigint[]) as r`)).r
    const out = (await logado(OUT, `select public.plt_fn_etiquetas_pecas(array[${cA}]::bigint[]) as r`)).r
    conferir(ope.moveis.length === 1 && ope.versoes[0].pecas.length === 3, 'o operador da SECC imprime o card que está na SECC')
    conferir(out.moveis.length === 0 && out.versoes.length === 0 && out.sem_etiqueta[0]?.motivo === 'nao_ve' && out.sem_etiqueta[0].pedido_numero === null,
             'o operador de outro setor: "você não vê este card" (nem o número do pedido vaza)', JSON.stringify(out))
    // sem a chave do catálogo, a porta recusa (mesmo vendo o card); com ela de volta, passa
    await darAoGalpao(false)
    const semChave = await erroDe(OPE, `select public.plt_fn_etiquetas_pecas(array[${cA}]::bigint[])`)
    await darAoGalpao(true)
    const comChave = await erroDe(OPE, `select public.plt_fn_etiquetas_pecas(array[${cA}]::bigint[])`)
    const chave = await um(`select count(*)::int as n from plt_privado.fn_catalogo() where codigo = 'producao.card.imprimir_etiquetas' and nivel = 'operador' and not explicita`)
    conferir(/permissão de imprimir as etiquetas/.test(semChave ?? '') && comChave === null && chave.n === 1,
             'a chave do catálogo: sem ela a porta recusa (mesmo vendo o card); com ela, passa', `${semChave} | ${comChave}`)
    const anon = await comoVisitante(`select public.plt_fn_etiquetas_pecas(array[${cA}]::bigint[])`)
    conferir(/permission denied/.test(anon ?? ''), 'o visitante não chama a porta das etiquetas', anon)
    const semNada = await erroDe(ADM, `select public.plt_fn_etiquetas_pecas(null, null)`)
    const osDois = await erroDe(ADM, `select public.plt_fn_etiquetas_pecas(array[${cA}]::bigint[], ${mA})`)
    const demais = await erroDe(ADM, `select public.plt_fn_etiquetas_pecas((select array_agg(g)::bigint[] from generate_series(1, 101) g))`)
    conferir(/cards ou de um modelo/.test(semNada ?? '') && /cards ou de um modelo/.test(osDois ?? '') && /100 cards/.test(demais ?? ''),
             'pede cards OU um modelo; no máximo 100 cards por vez', [semNada, osDois, demais].join(' | '))

    titulo('SESSAO-94 · pelo modelo (a tela de Modelos): só com "ver modelos", sem pedido no topo')
    const pm = (await logado(ADM, `select public.plt_fn_etiquetas_pecas(null, ${mA}) as r`)).r
    conferir(pm.moveis.length === 1 && pm.moveis[0].card_id === null && pm.moveis[0].pedido_numero === null && !pm.moveis[0].reposicao
             && Number(pm.moveis[0].versao_id) === vA1 && pm.versoes[0].pecas.length === 3,
             'o modelo sai com a versão que vale e o topo sem pedido', JSON.stringify(pm.moveis))
    const pc = (await logado(ADM, `select public.plt_fn_etiquetas_pecas(null, ${mC}) as r`)).r
    conferir(pc.moveis.length === 0 && pc.sem_etiqueta[0]?.motivo === 'sem_pecas', 'o modelo sem peças: "sem etiqueta", sem peças')
    const pv = await erroDe(VEN, `select public.plt_fn_etiquetas_pecas(null, ${mA})`)
    const po = await erroDe(OPE, `select public.plt_fn_etiquetas_pecas(null, ${mA})`)
    conferir(/permissão/.test(pv ?? '') && /permissão/.test(po ?? ''), 'sem "ver modelos", pelo modelo não sai (o operador imprime pelo card)', `${pv} | ${po}`)

    titulo('SESSAO-94 · o 3D pelo endereço: qualquer pessoa logada; o visitante, não')
    await bd.exec(`set session_replication_role = replica`)
    await bd.exec(`update public.plt_modelo_versoes set forma3d_caminho = 'formas/s94aaaaa/v1-${'a'.repeat(16)}.json.gz' where id = ${vA1}`)
    await bd.exec(`set session_replication_role = origin`)
    const f3 = (await logado(OPE, `select public.plt_fn_modelo_forma3d('s94aaaaa', 1) as r`)).r
    const fv = (await logado(VEN, `select public.plt_fn_modelo_forma3d('s94aaaaa') as r`)).r
    conferir(f3.forma3d?.versao === 1 && f3.forma3d.situacao === 'aprovada' && fv.forma3d?.versao === 1,
             'o operador do galpão e o vendedor (sem "ver modelos") abrem o 3D da versão do QR', JSON.stringify({ f3, fv }))
    const semCadastro = await erroDe('00000000-0000-0000-0000-0000000940ff', `select public.plt_fn_modelo_forma3d('s94aaaaa')`)
    const anon3d = await comoVisitante(`select public.plt_fn_modelo_forma3d('s94aaaaa')`)
    conferir(/Entre no sistema/.test(semCadastro ?? '') && /permission denied/.test(anon3d ?? ''),
             'sem cadastro ativo, a porta recusa; o visitante nem chama', `${semCadastro} | ${anon3d}`)
    const detalheVen = await erroDe(VEN, `select public.plt_fn_modelo_detalhe(${mA})`)
    const listaOpe = await erroDe(OPE, `select public.plt_fn_modelos_lista()`)
    conferir(/permissão/.test(detalheVen ?? '') && /permissão/.test(listaOpe ?? ''),
             'o resto de Produtos continua só com "ver modelos" (o detalhe, a lista)', `${detalheVen} | ${listaOpe}`)

    // o armário: o esquema mínimo da Supabase e a regra desta atualização
    await bd.exec(ESQUEMA_STORAGE)
    await bd.exec(`grant select on storage.objects to anon`)
    await bd.exec(`insert into storage.buckets (id, name, public) values ('plt-modelos', 'plt-modelos', false) on conflict (id) do nothing`)
    await bd.exec(await readFile(path.join(MIGRATIONS, MINHA), 'utf8'))
    const forma = `formas/s94aaaaa/v1-${'a'.repeat(16)}.json.gz`
    const solto = `formas/s94aaaaa/v9-${'c'.repeat(16)}.json.gz`
    const inteiro = 'pacotes/s94aaaaa/v1.json.gz'
    await bd.exec(`insert into storage.objects (bucket_id, name) values ('plt-modelos', '${forma}'), ('plt-modelos', '${solto}'), ('plt-modelos', '${inteiro}')`)
    const lerArmario = async (auth, papel = 'authenticated') => {
      await bd.exec('savepoint s94')
      try {
        await como(auth)
        await bd.exec(`set local role ${papel}`)
        return { nomes: (await linhas(`select name from storage.objects where bucket_id = 'plt-modelos' order by name`)).map((x) => x.name), erro: null }
      } catch (e) {
        return { nomes: [], erro: e.message }
      } finally {
        await bd.exec('rollback to savepoint s94')
        await bd.exec('reset role')
        await como('')
      }
    }
    const aOpe = await lerArmario(OPE)
    const aVen = await lerArmario(VEN)
    const aSem = await lerArmario('00000000-0000-0000-0000-0000000940ff')
    const aVis = await lerArmario(null, 'anon')
    conferir(aOpe.erro === null && JSON.stringify(aOpe.nomes) === JSON.stringify([forma]) && JSON.stringify(aVen.nomes) === JSON.stringify([forma]),
             'logado (operador, vendedor): abre o arquivo da forma — nunca o pacote inteiro, nunca um arquivo solto', JSON.stringify({ aOpe, aVen }))
    conferir(aSem.nomes.length === 0 && aVis.nomes.length === 0, 'sem cadastro ativo ou visitante: nenhum arquivo abre', JSON.stringify({ aSem, aVis }))

    titulo('SESSAO-94 · o ensaio ×100 (7.000 modelos, 175.000 peças; 1, 30 e 100 cards)')
    await bd.exec(`
      insert into public.plt_modelos (codigo, nome, linha)
        select 'e94-' || lpad(g::text, 5, '0'), 'Modelo de ensaio ' || g, 'DOMOBY/Ensaio' from generate_series(1, 7000) g;
      insert into public.plt_modelo_versoes (modelo_id, codigo_recebido, versao, situacao, origem, nome, linha, impressao,
                                             tamanho_bytes, arquivo_caminho, resumo)
        select m.id, m.codigo, 1, 'pendente', 'puxada_factory', m.nome, m.linha, md5(m.codigo) || md5(m.codigo || 'x'), 200000,
               'pacotes/' || m.codigo || '/v1.json.gz', '{"pecas": {"linhas": 25}}'::jsonb
          from public.plt_modelos m where m.codigo like 'e94-%';
      alter table public.plt_modelo_pecas disable trigger plt_modelo_pecas_guarda;
      insert into public.plt_modelo_pecas (versao_id, numero, nome, tipo, comprimento_mm, largura_mm, espessura_mm, material, veio, fita_c1)
        select v.id, n, 'peça ' || n, 'chapa', 300 + n, 200, 15.5, 'BRANCO_TX', false, case when n % 2 = 0 then '19x045branco tx' end
          from public.plt_modelo_versoes v cross join generate_series(1, 25) n where v.codigo_recebido like 'e94-%';
      -- os 100 móveis dos cards do ensaio têm 30 peças (5 a mais)
      insert into public.plt_modelo_pecas (versao_id, numero, nome, tipo, comprimento_mm, largura_mm, espessura_mm, material, veio)
        select v.id, n, 'peça ' || n, 'chapa', 300 + n, 200, 15.5, 'BRANCO_TX', false
          from public.plt_modelo_versoes v cross join generate_series(26, 30) n
         where v.codigo_recebido between 'e94-00001' and 'e94-00100';
      alter table public.plt_modelo_pecas enable trigger plt_modelo_pecas_guarda;
      insert into public.produtos (tiny_id, codigo, descricao, classe, situacao, unidade)
        select 9950000 + g, 'E94-' || g, 'Móvel de ensaio 94 ' || g, 'F', 'A', 'un' from generate_series(1, 100) g
        on conflict (tiny_id) do nothing;
      insert into public.plt_modelo_produtos (modelo_id, produto_tiny_id)
        select m.id, 9950000 + substr(m.codigo, 5)::int from public.plt_modelos m where m.codigo between 'e94-00001' and 'e94-00100';
      -- as ligações ×100 (87 hoje → 8.700): os outros produtos do ensaio ligados aos modelos do ensaio
      insert into public.produtos (tiny_id, codigo, descricao, classe, situacao, unidade)
        select 9960000 + g, 'E94L-' || g, 'Cor de ensaio 94 ' || g, 'F', 'A', 'un' from generate_series(1, 8600) g
        on conflict (tiny_id) do nothing;
      insert into public.plt_modelo_produtos (modelo_id, produto_tiny_id)
        select m.id, 9960000 + g from generate_series(1, 8600) g
          join public.plt_modelos m on m.codigo = 'e94-' || lpad((((g - 1) % 6900) + 101)::text, 5, '0');
      analyze public.plt_modelo_pecas; analyze public.plt_modelo_versoes; analyze public.plt_modelo_produtos;`)
    const cardsEnsaio = []
    for (let g = 1; g <= 100; g += 1) cardsEnsaio.push(await unidade(g + 10, `E94-${g}`, `Móvel de ensaio 94 ${g}`))
    const medir = async (rotulo, ids, tetoMs, etiquetas) => {
      // SESSAO-102: a contagem (funcionamento, sem segunda chance) e o tempo (velocidade, pelo ajudante) separados
      let total = -1
      const medida = async () => {
        const tempos = []
        let res
        for (let i = 0; i < 7; i += 1) {
          const ti = velocidade.agora()
          res = (await logado(ADM, `select public.plt_fn_etiquetas_pecas(array[${ids.join(',')}]::bigint[]) as r`)).r
          tempos.push(velocidade.agora() - ti)
        }
        tempos.sort((a, b) => a - b)
        const n = res.versoes.reduce((s, v) => s + v.pecas.length, 0)
        if (total < 0) total = n
        const bytes = JSON.stringify(res).length
        console.log(`  · ${rotulo}: p50 ${tempos[3].toFixed(1)} ms (máx ${tempos[6].toFixed(1)} ms) · ${n} etiquetas · ${(bytes / 1024).toFixed(0)} KB de resposta`)
        return tempos[3]
      }
      const p50 = await medida()
      conferir(total === etiquetas, `${rotulo}: ${etiquetas} etiquetas numa leitura`, `${total} etiquetas`)
      await velocidade(`${rotulo}: p50 ≤ ${tetoMs} ms no ensaio local`, async (n) => (n === 1 ? p50 : medida()), (ms) => ms <= tetoMs,
        { texto: (ms) => `p50 ${ms.toFixed(1)} ms` })
    }
    await medir('1 card com 30 peças', cardsEnsaio.slice(0, 1), 50, 30)
    await medir('30 cards com 900 etiquetas', cardsEnsaio.slice(0, 30), 150, 900)
    await medir('100 cards (o teto) com 3.000 etiquetas', cardsEnsaio, 300, 3000)
    const vEnsaio = Number((await um(`select id from public.plt_modelo_versoes where codigo_recebido = 'e94-03500'`)).id)
    const plano = (await linhas(`explain select * from public.plt_modelo_pecas p where p.versao_id = ${vEnsaio} order by p.numero, p.copia`))
      .map((x) => x['QUERY PLAN']).join(' / ')
    conferir(/Index/.test(plano) && !/Seq Scan/.test(plano), 'as peças de cada versão pelo índice da versão (sem varrer a tabela)', plano)
    const planoLig = (await linhas(`explain select modelo_id from public.plt_modelo_produtos mp where mp.produto_tiny_id = 9950050 and mp.desligado_em is null`))
      .map((x) => x['QUERY PLAN']).join(' / ')
    conferir(/Index/.test(planoLig), 'o modelo do produto pelo índice da ligação', planoLig)
    void j
  } finally {
    await bd.exec('rollback')
  }
}
