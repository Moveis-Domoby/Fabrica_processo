/**
 * SESSAO-96 · O corte no card: as chapas do FACTORY na SECC e na CNC, e a "chapa cortada".
 *
 * Prova, num banco de teste e numa transação desfeita no fim (nada fica):
 *   1. a atualização roda duas vezes; as portas da API são só da chave de serviço; as da
 *      tela, de quem está logado (nunca do visitante); a regra do armário executa para
 *      quem está logado (E-391); o escopo `cortes` existe na chave;
 *   2. a porta (o MESMO caminho da função e do roteiro do PC): o 14218 e o 14214 dos
 *      anexos entram com as chapas e as peças do LEIA.md; de novo, nada muda; o projeto
 *      fora da regra guarda só o código e o nome (nenhuma versão, nenhuma chapa, nada no
 *      armário); a Minimarcenaria entra pela pasta e pelo nome; o "JP" fica fora com a
 *      sugestão; liga sozinho pelo número do nome;
 *   3. as travas: versão, chapa e fato não mudam nem se apagam (nem pela chave de serviço);
 *   4. a tela: a lista da máquina (os nossos e a Minimarcenaria, a ocupação), o detalhe,
 *      marcar com nome e hora (a pessoa do PIN), desfazer (fato novo), quem é de outro
 *      setor não marca, a última chapa não move o card;
 *   5. versão nova: as marcas ficam na versão delas, o aviso "o plano mudou depois de N
 *      chapas cortadas", ninguém herda marca, "conferi" tira o aviso;
 *   6. o quadro: o resumo do corte vem NA MESMA leitura (fn_quadro_cards), só com projeto;
 *      qual móvel é qual card (só as chapas dele); o "+1 móvel de fora do pedido";
 *   7. ligar, desligar (a desfeita à mão não volta sozinha), a lista "Fora do sistema" e o
 *      aceitar (o JP como Minimarcenaria); quem pode e quem não pode;
 *   8. o armário: quem vê as chapas abre o desenho; arquivo solto ou de projeto de fora, nunca;
 *   9. o sinal ao vivo sai para o setor da máquina; o registro nunca leva o nome do projeto;
 *  10. o ensaio ×100 das portas novas e do quadro.
 */
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { ESQUEMA_STORAGE } from './sessao-69-permissoes.mjs'

const MINHA = '20261224170000_plt_96_cortes.sql'

export default async function blocoCortes({ bd, conferir, velocidade, titulo, MIGRATIONS }) {
  const RAIZ = path.resolve(MIGRATIONS, '../..')
  const PF = await import(pathToFileURL(path.join(RAIZ, 'supabase/functions/_shared/projeto-factory.ts')).href)
  const EX = path.join(RAIZ, 'scripts/factory/cortes/exemplos')
  const P14218 = JSON.parse(await readFile(path.join(EX, '0069-14218.factorypcp.json'), 'utf8'))
  const P14214 = JSON.parse(await readFile(path.join(EX, '0068-14214-e-nicho-duplo.factorypcp.json'), 'utf8'))

  titulo('SESSAO-96 · a atualização reaplica, duas vezes (E-81)')
  await bd.exec(await readFile(path.join(MIGRATIONS, MINHA), 'utf8'))
  await bd.exec(await readFile(path.join(MIGRATIONS, MINHA), 'utf8'))
  conferir(true, 'roda duas vezes seguidas sem erro')

  const um = async (sql) => (await bd.query(sql)).rows[0]
  const linhas = async (sql) => (await bd.query(sql)).rows
  const como = (auth) => bd.exec(`select set_config('request.jwt.claim.sub', '${auth ?? ''}', false)`)
  const logado = async (auth, sql) => {
    await bd.exec('savepoint l96')
    try {
      await como(auth)
      await bd.exec('set local role authenticated')
      const r = await um(sql)
      await bd.exec('reset role')
      await bd.exec('release savepoint l96')
      return r
    } catch (e) {
      await bd.exec('rollback to savepoint l96')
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
  const tentar = async (sql) => {
    await bd.exec('savepoint t96')
    try {
      await bd.exec(sql)
      await bd.exec('release savepoint t96')
      return null
    } catch (e) {
      await bd.exec('rollback to savepoint t96')
      return e.message
    }
  }
  const q = (t) => (t == null ? 'null' : `'${String(t).replace(/'/g, "''")}'`)
  const j = (o) => `'${JSON.stringify(o).replace(/'/g, "''")}'::jsonb`

  titulo('SESSAO-96 · a estrutura: o escopo, as portas e a função da regra')
  const ck = await um(`select pg_get_constraintdef(oid) as d, convalidated from pg_constraint where conname = 'plt_chaves_api_escopo_ck'`)
  conferir(/cortes/.test(ck?.d ?? '') && ck.convalidated, 'o escopo "cortes" existe na chave (a regra validada)')
  const portas = await linhas(`
    select p.proname as nome, has_function_privilege('authenticated', p.oid, 'execute') as logado,
           has_function_privilege('anon', p.oid, 'execute') as anonimo, has_function_privilege('service_role', p.oid, 'execute') as servico
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and (p.proname like 'plt_fn_corte%' or p.proname like 'plt_fn_chapa%' or p.proname = 'plt_fn_card_corte')`)
  const api = ['plt_fn_corte_api_vez', 'plt_fn_corte_api_registrar', 'plt_fn_corte_conferir', 'plt_fn_corte_receber', 'plt_fn_cortes_conferencia']
  const tela = ['plt_fn_chapas_lista', 'plt_fn_chapas_projeto', 'plt_fn_chapa_marcar', 'plt_fn_corte_plano_conferido', 'plt_fn_corte_ligar',
                'plt_fn_corte_desligar', 'plt_fn_corte_movel_card', 'plt_fn_cortes_fora', 'plt_fn_corte_aceitar', 'plt_fn_card_corte']
  const pn = Object.fromEntries(portas.map((p) => [p.nome, p]))
  conferir(api.every((n) => pn[n]?.servico && !pn[n].logado && !pn[n].anonimo), 'as portas da API são só da chave de serviço', JSON.stringify(api.map((n) => pn[n])))
  conferir(tela.every((n) => pn[n]?.logado && !pn[n].anonimo), 'as portas da tela são de quem está logado, nunca do visitante', JSON.stringify(tela.map((n) => [n, pn[n]])))
  const regra = await um(`select has_function_privilege('authenticated', 'plt_privado.fn_corte_pode_ler(text)', 'execute') as logado,
                                 has_function_privilege('anon', 'plt_privado.fn_corte_pode_ler(text)', 'execute') as anonimo`)
  conferir(regra.logado && !regra.anonimo, 'a função da regra do armário executa para quem está logado (E-391), nunca para o visitante')
  const espiao = (await linhas(`select tabela from plt_privado.fn_espiao_tabelas() where tabela like 'plt_corte_%'`)).length
  const marcas = (await linhas(`select table_name from information_schema.columns where table_schema = 'public' and table_name like 'plt_corte_%' and column_name = 'espiao'`)).length
  conferir(espiao === 6 && marcas === 6, 'as seis tabelas estão no modo espião, com a marca')
  const rls = await um(`select bool_and(c.relrowsecurity) as rls, bool_or(has_table_privilege('authenticated', c.oid, 'select')) as le
                          from pg_class c join pg_namespace n on n.oid = c.relnamespace
                         where n.nspname = 'public' and c.relname like 'plt_corte_%' and c.relkind = 'r'`)
  conferir(rls.rls && !rls.le, 'as seis com RLS ligada e nenhum grant de leitura: só as portas leem')

  await bd.exec('begin')
  try {
    // ------------------------------------------------------------------ o cenário
    const CNC = Number((await um(`select id from public.plt_setores where codigo = 'cnc'`)).id)
    const SEC = Number((await um(`select id from public.plt_setores where codigo = 'secc'`)).id)
    const MON = Number((await um(`select id from public.plt_setores where codigo = 'montagem'`)).id)
    const cargo = async (chave) => Number((await um(`select id from public.plt_cargos where tipo = 'cargo' and chave = '${chave}'`)).id)
    const pessoa = async (auth, nome, chave, nivel, n, setor = null, tablet = false) => {
      await bd.exec(`insert into public.plt_usuarios (nome, email, cpf, usuario, auth_user_id, cargo_id, nivel, senha_padrao, conta_tablet)
                     values ('${nome}', '${nome.replace(/\W/g, '').toLowerCase()}@s96.teste', ${tablet ? 'null' : `'9696000000${n}'`},
                             '${nome.replace(/\W/g, '').toLowerCase()}', '${auth}', ${await cargo(chave)}, '${nivel}', false, ${tablet})`)
      await bd.exec(`update public.plt_usuarios set cargo_id = ${await cargo(chave)}, nivel = '${nivel}', permissoes_extra = '{}', permissoes_tiradas = '{}' where auth_user_id = '${auth}'`)
      const id = (await um(`select id from public.plt_usuarios where auth_user_id = '${auth}'`)).id
      if (setor) await bd.exec(`insert into public.plt_usuario_setores (usuario_id, setor_id) values ('${id}', ${setor})`)
      return id
    }
    const OPC = '00000000-0000-0000-0000-0000000960c1' // operador da CNC
    const OPS = '00000000-0000-0000-0000-0000000960c2' // operador da SECC
    const PCP = '00000000-0000-0000-0000-0000000960c3' // quem libera no PCP
    const VEN = '00000000-0000-0000-0000-0000000960c4' // vendedor
    const TAB = '00000000-0000-0000-0000-0000000960c5' // o tablet da CNC
    const idOpc = await pessoa(OPC, 'Operador CNC 96', 'operador_producao', 'operador', 1, CNC)
    const idOps = await pessoa(OPS, 'Operador SECC 96', 'operador_producao', 'operador', 2, SEC)
    await pessoa(PCP, 'PCP 96', 'adm_pcp_logistica', 'administrativo', 3)
    await pessoa(VEN, 'Vendedor 96', 'vendedor', 'administrativo', 4)
    await pessoa(TAB, 'Tablet CNC 96', 'tablet', 'operador', 5, CNC, true)

    await bd.exec(`insert into public.pedidos (numero, situacao, origem) values (14218, 'aprovado', 'webhook'), (14214, 'aprovado', 'webhook')
                   on conflict (numero) do nothing`)
    const ped = async (n) => Number((await um(`select id from public.pedidos where numero = ${n}`)).id)
    const PED18 = await ped(14218)
    const PED14 = await ped(14214)
    const unidade = async (pid, desc, i, total, setor) => {
      const id = Number((await um(`insert into public.plt_cards (tipo, pedido_id, item_seq, item_codigo, item_descricao, indice_unidade, total_unidades)
                                   values ('unidade', ${pid}, 1, 'S96', ${q(desc)}, ${i}, ${total}) returning id`)).id)
      await bd.exec(`insert into public.plt_eventos (card_id, tipo, setor_destino_id, origem) values (${id}, 'card_criado', ${setor}, 'api')`)
      return id
    }
    const C18 = await unidade(PED18, 'Closet Open 5N Freijó', 1, 1, CNC)
    const C14a = await unidade(PED14, 'Closet Open módulo', 1, 3, CNC)
    const C14b = await unidade(PED14, 'Closet Open módulo', 2, 3, SEC)
    const C14c = await unidade(PED14, 'Closet Open módulo', 3, 3, MON)

    // ------------------------------------------------------------------ o armário de teste e a porta
    const armario = new Map()
    let quebrarLinha = false
    const porta = {
      async conferir(d) {
        return (await um(`select public.plt_fn_corte_conferir(${j(d)}) as r`)).r
      },
      async subir(caminho, bytes) {
        if (armario.has(caminho)) return false
        armario.set(caminho, bytes)
        return true
      },
      async apagar(caminho) {
        armario.delete(caminho)
      },
      async receber(linha) {
        if (quebrarLinha) throw new Error('o banco caiu (de propósito)')
        return (await um(`select public.plt_fn_corte_receber(${j(linha)}) as r`)).r
      },
    }
    const mandar = (arquivo, pasta = null, tam = 1000) =>
      PF.receberProjeto(porta, arquivo, tam, { pasta, arquivoHora: '2026-12-23T19:51:00Z' }, { chaveId: null, origem: 'teste' })
    const clone = (o) => JSON.parse(JSON.stringify(o))
    const contar = async () => um(`select (select count(*)::int from public.plt_corte_projetos) as p, (select count(*)::int from public.plt_corte_versoes) as v,
                                         (select count(*)::int from public.plt_corte_chapas) as c, (select count(*)::int from public.plt_corte_ligacoes) as l`)

    titulo('SESSAO-96 · a porta: os dois projetos dos anexos entram; de novo, nada muda')
    const r18 = await mandar(P14218, null, 50222)
    const r14 = await mandar(P14214, null, 211818)
    conferir(r18.status === 201 && r18.corpo.chapas === 2 && r18.corpo.pecas === 11 && JSON.stringify(r18.corpo.ligados) === '[14218]',
             '14218: versão nova com 2 chapas (1 CNC + 1 seccionadora) e 11 peças, ligado sozinho ao pedido', JSON.stringify(r18))
    conferir(r14.status === 201 && r14.corpo.chapas === 5 && r14.corpo.pecas === 56 && JSON.stringify(r14.corpo.ligados) === '[14214]',
             '14214: versão nova com 5 chapas (4 CNC + 1 seccionadora) e 56 peças, ligado sozinho ao pedido', JSON.stringify(r14))
    const ch14 = await linhas(`select c.maquina, count(*)::int as n, sum(c.pecas)::int as pecas, count(*) filter (where c.sobra)::int as sobras, round(sum(c.tempo_s))::int as t
                                 from public.plt_corte_chapas c join public.plt_corte_projetos p on p.versao_atual_id = c.versao_id
                                where p.codigo = '0068' group by c.maquina order by 1`)
    conferir(JSON.stringify(ch14) === JSON.stringify([{ maquina: 'cnc', n: 4, pecas: 49, sobras: 1, t: 3451 }, { maquina: 'sec', n: 1, pecas: 7, sobras: 0, t: null }]),
             'no banco, o 14214 tem 4 chapas da CNC (uma sobra, 49 peças, 58 min previstos) e 1 da seccionadora (7 peças)', JSON.stringify(ch14))
    const antes = await contar()
    const de1 = await mandar(P14218, null, 50222)
    const de2 = await mandar(clone(P14214), null, 211818)
    const depois = await contar()
    conferir(de1.corpo.situacao === 'repetido' && de2.corpo.situacao === 'repetido' && JSON.stringify(antes) === JSON.stringify(depois) && armario.size === 2,
             'mandar de novo não muda nada (nenhuma versão, chapa ou ligação; o mesmo arquivo)', `${JSON.stringify(antes)} → ${JSON.stringify(depois)}`)
    const marcadasNaCarga = (await um(`select count(*)::int as n from public.plt_corte_chapas where cortada_em is not null`)).n
    conferir(marcadasNaCarga === 0, 'a carga não traz nenhuma chapa marcada como cortada')

    titulo('SESSAO-96 · o que não entra guarda só o código e o nome')
    const fora = clone(P14218)
    fora.projeto.cod = '0061'
    fora.projeto.nome = '0061 - Bruno FINAL'
    const rf = await mandar(fora)
    const jp = clone(P14218)
    jp.projeto.cod = '0058'
    jp.projeto.nome = '0058 JP 28-12 R3 UpMobb v2-parte02'
    const rj = await mandar(jp)
    const linhaFora = await um(`select p.situacao, p.nome, p.sugestao, p.versao_atual_id,
                                       (select count(*)::int from public.plt_corte_versoes v where v.projeto_id = p.id) as versoes
                                  from public.plt_corte_projetos p where p.codigo = '0061'`)
    const linhaJp = await um(`select p.situacao, p.sugestao from public.plt_corte_projetos p where p.codigo = '0058'`)
    conferir(rf.corpo.situacao === 'fora_do_sistema' && linhaFora.situacao === 'fora' && linhaFora.versoes === 0 && linhaFora.versao_atual_id === null
             && armario.size === 2, 'projeto fora da regra: só o código e o nome (nenhuma versão, nenhuma chapa, nada no armário)', JSON.stringify(linhaFora))
    conferir(rj.corpo.situacao === 'fora_do_sistema' && linhaJp.situacao === 'fora' && linhaJp.sugestao === 'minimarcenaria',
             'o "JP" fica fora, com a sugestão "parece ser da Minimarcenaria"')
    const mini = clone(P14214)
    mini.projeto.cod = '0038'
    mini.projeto.nome = '0038 Minimarcenaria 16 12 FINAL'
    const rm = await mandar(mini, null, 900000)
    const mini2 = clone(P14218)
    mini2.projeto.cod = '0099'
    mini2.projeto.nome = '0099 Cozinha X'
    const rm2 = await mandar(mini2, 'Minimarcenaria')
    conferir(rm.status === 201 && rm.corpo.tipo === 'minimarcenaria' && rm2.status === 201 && rm2.corpo.tipo === 'minimarcenaria',
             'a Minimarcenaria entra pelo nome e pela pasta da tela do FACTORY', JSON.stringify([rm.corpo, rm2.corpo]))
    const nomesMini = await um(`select bool_or(m ->> 'nome' is not null) as tem from public.plt_corte_versoes v
                                  join public.plt_corte_projetos p on p.id = v.projeto_id, jsonb_array_elements(v.resumo -> 'moveis') m
                                 where p.tipo = 'minimarcenaria'`)
    conferir(!nomesMini.tem, 'o resumo da Minimarcenaria no banco não leva o nome dos móveis (pode ter nome de cliente)')
    const semLigacaoMini = (await um(`select count(*)::int as n from public.plt_corte_ligacoes l join public.plt_corte_projetos p on p.id = l.projeto_id where p.tipo = 'minimarcenaria'`)).n
    conferir(semLigacaoMini === 0, 'a Minimarcenaria não vira pedido (nenhuma ligação)')

    titulo('SESSAO-96 · a linha falhou: o que subiu agora sai do armário')
    const novo = clone(P14218)
    novo.projeto.estado.planos.cnc.grupos[0].chapas[0].pecas[0].dx += 3
    const noArmario = armario.size
    quebrarLinha = true
    let caiu = false
    try {
      await mandar(novo)
    } catch {
      caiu = true
    }
    quebrarLinha = false
    conferir(caiu && armario.size === noArmario, 'a gravação caiu e o arquivo novo foi apagado (só ficam os das versões gravadas)')

    titulo('SESSAO-96 · as travas (gatilho: valem até para a chave de serviço)')
    const mexerV = await tentar(`update public.plt_corte_versoes set tamanho_bytes = 1 where versao = 1`)
    const apagarV = await tentar(`delete from public.plt_corte_versoes`)
    const mexerC = await tentar(`update public.plt_corte_chapas set pecas = 99`)
    const marcarDireto = await tentar(`update public.plt_corte_chapas set cortada_em = now()`)
    const apagarC = await tentar(`delete from public.plt_corte_chapas`)
    conferir([mexerV, apagarV, mexerC, marcarDireto, apagarC].every((e) => /não muda|não se apaga/.test(e ?? '')),
             'a versão e a chapa não mudam nem se apagam; marcar direto na chapa é barrado (só pelo fato)', JSON.stringify([mexerV, apagarV, mexerC, marcarDireto, apagarC]))

    // ------------------------------------------------------------------ a tela
    titulo('SESSAO-96 · a tela "Chapas": a lista da máquina e a ocupação')
    const listaCnc = (await logado(OPC, `select public.plt_fn_chapas_lista('cnc') as r`)).r
    const cods = listaCnc.projetos.map((p) => p.codigo)
    conferir(['0068', '0069', '0038', '0099'].every((c) => cods.includes(c)) && !cods.includes('0061') && !cods.includes('0058'),
             'a lista da CNC traz os nossos e os da Minimarcenaria; os de fora, nunca', JSON.stringify(cods))
    const l68 = listaCnc.projetos.find((p) => p.codigo === '0068')
    conferir(l68.chapas === 4 && l68.cortadas === 0 && l68.tempo_s === 3451 && JSON.stringify(l68.pedidos) === '[14214]' && l68.tipo === 'pedido',
             'o 14214 na lista: 4 chapas, nenhuma cortada, 58 min previstos, o pedido ligado', JSON.stringify(l68))
    conferir(listaCnc.ocupacao.chapas === 4 + 1 + 4 + 1 && listaCnc.ocupacao.mini_chapas === 5,
             'a ocupação da CNC soma tudo o que falta, com a parte da Minimarcenaria', JSON.stringify(listaCnc.ocupacao))
    const negVen = await erroDe(VEN, `select public.plt_fn_chapas_lista('cnc')`)
    conferir(/não vê/.test(negVen ?? ''), 'quem não vê o quadro da CNC não vê as chapas dela', negVen)
    const pag = (await logado(OPC, `select public.plt_fn_chapas_lista('cnc', null, null, 2) as r`)).r
    const pag2 = (await logado(OPC, `select public.plt_fn_chapas_lista('cnc', ${q(pag.proximo?.em)}, ${pag.proximo?.id ?? 'null'}, 2) as r`)).r
    conferir(pag.projetos.length === 2 && pag.proximo && pag2.projetos.length === 2 && !pag2.projetos.some((x) => pag.projetos.some((y) => y.id === x.id)),
             'a lista pagina por cursor (sem repetir)')

    titulo('SESSAO-96 · marcar e desfazer: com nome e hora; desfazer não apaga')
    const p68 = Number((await um(`select id from public.plt_corte_projetos where codigo = '0068'`)).id)
    const det = (await logado(OPC, `select public.plt_fn_chapas_projeto(${p68}, 'cnc') as r`)).r
    conferir(det.chapas.length === 4 && det.versao.arquivo?.startsWith('projetos/0068/') && det.moveis.length === 4 && det.moveis_a_mais === 1,
             'o detalhe: as 4 chapas da CNC, o arquivo do desenho, os 4 móveis e "+1 móvel de fora do pedido"', JSON.stringify({ n: det.chapas.length, a: det.moveis_a_mais }))
    const [ch1, ch2, ch3, ch4] = det.chapas.map((c) => c.id)
    // no tablet: a conta do tablet, a pessoa do PIN
    const m1 = (await logado(TAB, `select public.plt_fn_chapa_marcar(${ch1}, true, '${idOpc}') as r`)).r
    const m1b = (await logado(TAB, `select public.plt_fn_chapa_marcar(${ch1}, true, '${idOpc}') as r`)).r
    const marca = await um(`select c.cortada_por, c.cortada_em is not null as tem from public.plt_corte_chapas c where c.id = ${ch1}`)
    const fato = await um(`select usuario_id, sessao_id, setor_id from public.plt_corte_fatos where chapa_id = ${ch1} order by id desc limit 1`)
    conferir(m1.feito && !m1.repetido && m1b.repetido && marca.tem && marca.cortada_por === idOpc && fato.usuario_id === idOpc && fato.setor_id === CNC,
             'no tablet, a chapa sai marcada com o nome da pessoa do PIN e a hora; marcar de novo não duplica', JSON.stringify({ m1, marca, fato }))
    const d1 = (await logado(OPC, `select public.plt_fn_chapa_marcar(${ch1}, false) as r`)).r
    const fatos1 = (await linhas(`select tipo from public.plt_corte_fatos where chapa_id = ${ch1} order by id`)).map((x) => x.tipo)
    const sem = await um(`select cortada_em is null as livre from public.plt_corte_chapas where id = ${ch1}`)
    conferir(d1.feito && sem.livre && JSON.stringify(fatos1) === '["chapa_cortada","chapa_desfeita"]',
             '"Desfazer" é um fato novo: a chapa volta a faltar e os dois fatos ficam', JSON.stringify(fatos1))
    const apagarFato = await tentar(`delete from public.plt_corte_fatos`)
    const mexerFato = await tentar(`update public.plt_corte_fatos set tipo = 'chapa_cortada'`)
    conferir(/não se editam/.test(apagarFato ?? '') && /não se editam/.test(mexerFato ?? ''), 'os fatos não se editam nem se apagam')
    const outroSetor = await erroDe(OPS, `select public.plt_fn_chapa_marcar(${ch2}, true)`)
    conferir(/não vê|trabalha no setor/.test(outroSetor ?? ''), 'quem é da SECC não marca chapa da CNC', outroSetor)
    const pinDeFora = await erroDe(TAB, `select public.plt_fn_chapa_marcar(${ch2}, true, '${idOps}')`)
    conferir(/trabalha no setor/.test(pinDeFora ?? ''), 'no tablet da CNC, o PIN de quem é da SECC não marca', pinDeFora)
    // (o sinal sai uma vez por transação e setor; o teste roda numa só: zera a marca)
    await bd.exec(`select set_config('plt.avisado_setor_${CNC}', '', true)`)
    const doSetor = `select count(*)::int as n from realtime.messages where topic = 'plt-aviso:setor_${CNC}'`
    const desde = (await um(doSetor)).n
    for (const c of [ch1, ch2, ch3, ch4]) await logado(OPC, `select public.plt_fn_chapa_marcar(${c}, true)`)
    const depoisSinal = (await um(doSetor)).n
    const espiaoDele = (await um(`select espiao_sessao is not null as e from public.plt_usuarios where id = '${idOpc}'`)).e
    conferir(depoisSinal > desde || espiaoDele,
             'cada marca manda o sinal ao vivo para o setor da máquina (as telas abertas relêem)', JSON.stringify({ desde, depoisSinal, espiaoDele }))
    const cardDepois = await um(`select setor_atual_id from public.plt_cards where id = ${C14a}`)
    conferir(Number(cardDepois.setor_atual_id) === CNC, 'a última chapa saiu e o card NÃO se moveu sozinho')
    const naLista = (await logado(OPC, `select public.plt_fn_chapas_lista('cnc') as r`)).r.projetos.map((p) => p.codigo)
    const comCortados = (await logado(OPC, `select public.plt_fn_chapas_lista('cnc', null, null, 30, true) as r`)).r.projetos.map((p) => p.codigo)
    conferir(!naLista.includes('0068') && comCortados.includes('0068'), 'o projeto com tudo cortado sai da lista (e volta com "mostrar os já cortados")')

    titulo('SESSAO-96 · o quadro: o resumo do corte vem na MESMA leitura')
    const cardsQ = (await um(`select plt_privado.fn_quadro_cards(array[${C18}, ${C14a}, ${C14b}]::bigint[]) as r`)).r
    const porId = Object.fromEntries(cardsQ.map((c) => [c.id, c]))
    conferir(JSON.stringify(porId[C14a].corte?.cnc) === '[4,4,3451]' && JSON.stringify(porId[C14a].corte?.sec) === '[1,0,0]'
             && JSON.stringify(porId[C18].corte?.cnc) === '[1,0,833]',
             'cada card traz as chapas por máquina [total, cortadas, segundos previstos]', JSON.stringify([porId[C14a].corte, porId[C18].corte]))
    const semProjeto = await unidade(PED18, 'Peça sem projeto 96', 1, 1, CNC)
    await bd.exec(`insert into public.pedidos (numero, situacao, origem) values (969696, 'aprovado', 'webhook')`)
    const P96 = await ped(969696)
    const C96 = await unidade(P96, 'Sem corte', 1, 1, CNC)
    const semCorte = (await um(`select plt_privado.fn_quadro_cards(array[${C96}]::bigint[]) as r`)).r[0]
    conferir(!('corte' in semCorte), 'card sem projeto: a chave do corte nem nasce (nada aparece)')
    void semProjeto
    const quadro = (await logado(OPC, `select public.plt_fn_quadro_setor(${CNC}, 10) as r`)).r
    const noQuadro = quadro.colunas.flatMap((c) => c.cards).find((c) => c.id === C14a)
    conferir(noQuadro?.corte?.cnc?.[0] === 4, 'o quadro do setor (uma requisição) já traz o corte do card')

    titulo('SESSAO-96 · qual móvel é qual card (uma pessoa confirma)')
    const moveis14 = det.moveis.map((m) => m.chave)
    const chaveB = 'p48xs1os89'
    const negMovel = await erroDe(OPC, `select public.plt_fn_corte_movel_card(${p68}, '${chaveB}', ${C14b})`)
    conferir(/permissão/.test(negMovel ?? ''), 'o operador não diz qual móvel é qual card', negMovel)
    await logado(PCP, `select public.plt_fn_corte_movel_card(${p68}, '${chaveB}', ${C14b})`)
    const soDele = (await um(`select plt_privado.fn_quadro_cards(array[${C14b}]::bigint[]) as r`)).r[0].corte
    const chapasDele = (await um(`select count(*) filter (where c.maquina = 'cnc')::int as cnc, count(*) filter (where c.maquina = 'sec')::int as sec
                                    from public.plt_corte_chapas c join public.plt_corte_projetos p on p.versao_atual_id = c.versao_id
                                   where p.id = ${p68} and c.moveis @> array['${chaveB}']`))
    conferir(moveis14.includes(chaveB) && soDele.so_dele && soDele.cnc[0] === chapasDele.cnc && soDele.cnc[0] < 4,
             'confirmado o móvel, o card mostra só as chapas dele; os outros continuam com o projeto inteiro', JSON.stringify({ soDele, chapasDele }))
    const outroCard = await erroDe(PCP, `select public.plt_fn_corte_movel_card(${p68}, '${chaveB}', ${C18})`)
    conferir(/não é de um pedido ligado/.test(outroCard ?? ''), 'não dá para pôr o móvel num card de pedido que não está ligado ao projeto')

    titulo('SESSAO-96 · versão nova: as marcas não passam sozinhas; o aviso; "conferi"')
    const v2 = clone(P14214)
    v2.projeto.estado.planos.cnc.grupos[0].chapas[2].pecas[0].dx += 5
    const r2 = await mandar(v2, null, 211818)
    const p68b = await um(`select v.versao, (select count(*)::int from public.plt_corte_chapas c where c.versao_id = v.id and c.cortada_em is not null) as marcadas
                             from public.plt_corte_projetos p join public.plt_corte_versoes v on v.id = p.versao_atual_id where p.id = ${p68}`)
    const antigas = (await um(`select count(*)::int as n from public.plt_corte_chapas c join public.plt_corte_versoes v on v.id = c.versao_id
                                where v.projeto_id = ${p68} and v.versao = 1 and c.cortada_em is not null`)).n
    const det2 = (await logado(OPC, `select public.plt_fn_chapas_projeto(${p68}, 'cnc') as r`)).r
    conferir(r2.status === 201 && p68b.versao === 2 && p68b.marcadas === 0 && antigas === 4 && det2.plano_mudou === 4,
             'a versão 2 nasce sem marca; as 4 marcas ficam na versão 1; a tela avisa "o plano mudou depois de 4 chapas cortadas"', JSON.stringify({ p68b, antigas, aviso: det2.plano_mudou }))
    const velha = (await um(`select c.id from public.plt_corte_chapas c join public.plt_corte_versoes v on v.id = c.versao_id where v.projeto_id = ${p68} and v.versao = 1 limit 1`)).id
    const naVelha = await erroDe(OPC, `select public.plt_fn_chapa_marcar(${velha}, false)`)
    conferir(/plano deste projeto mudou/.test(naVelha ?? ''), 'não se marca nem desmarca na versão antiga (a marca fica onde foi feita)')
    const ligDepois = (await um(`select count(*)::int as n from public.plt_corte_ligacoes where projeto_id = ${p68} and desligado_em is null`)).n
    const movelDepois = (await um(`select count(*)::int as n from public.plt_corte_moveis where projeto_id = ${p68} and desfeito_em is null`)).n
    conferir(ligDepois === 1 && movelDepois === 1, 'a versão nova mantém o pedido ligado e o móvel confirmado (é do projeto)')
    const quadroAviso = (await um(`select plt_privado.fn_quadro_cards(array[${C14a}]::bigint[]) as r`)).r[0].corte
    conferir(quadroAviso.mudou === true, 'o card também sabe que o plano mudou')
    await logado(TAB, `select public.plt_fn_corte_plano_conferido(${p68}, '${idOpc}')`)
    const det3 = (await logado(OPC, `select public.plt_fn_chapas_projeto(${p68}, 'cnc') as r`)).r
    conferir(det3.plano_mudou === 0, '"Conferi o que falta" tira o aviso (as marcas antigas ficam na versão delas)')

    titulo('SESSAO-96 · ligar, desligar, "Fora do sistema" e aceitar')
    const lig = det3.pedidos[0]
    conferir(lig.pelo_nome === true, 'o pedido ligado pelo nome aparece como "ligado pelo nome"')
    const negLig = await erroDe(OPC, `select public.plt_fn_corte_desligar(${lig.ligacao_id})`)
    const negLigVen = await erroDe(VEN, `select public.plt_fn_corte_ligar(${p68}, 14218)`)
    conferir(/permissão/.test(negLig ?? '') && /permissão/.test(negLigVen ?? ''), 'operador e vendedor não ligam nem desligam')
    await logado(PCP, `select public.plt_fn_corte_desligar(${lig.ligacao_id})`)
    const v3 = clone(v2)
    v3.projeto.estado.planos.cnc.grupos[0].chapas[2].pecas[0].dx += 5
    await mandar(v3, null, 211818)
    const naoVoltou = (await um(`select count(*)::int as n from public.plt_corte_ligacoes where projeto_id = ${p68} and desligado_em is null`)).n
    conferir(naoVoltou === 0, 'a ligação desfeita à mão não volta sozinha na versão seguinte')
    const religa = (await logado(PCP, `select public.plt_fn_corte_ligar(${p68}, 14214) as r`)).r
    const inexistente = await erroDe(PCP, `select public.plt_fn_corte_ligar(${p68}, 2147480001)`)
    conferir(religa.feito && /não existe/.test(inexistente ?? ''), 'ligar à mão funciona; pedido que não existe é recusado com o que fazer', JSON.stringify({ religa, inexistente }))
    const foraLista = (await logado(PCP, `select public.plt_fn_cortes_fora() as r`)).r
    const fl = foraLista.projetos.map((p) => p.codigo)
    conferir(fl.includes('0061') && fl.includes('0058') && foraLista.projetos.find((p) => p.codigo === '0058').sugestao === 'minimarcenaria',
             'a lista "Fora do sistema" traz o código e o nome, com a sugestão do JP', JSON.stringify(foraLista.projetos))
    conferir(/permissão/.test((await erroDe(OPC, `select public.plt_fn_cortes_fora()`)) ?? ''), 'o operador não vê a lista "Fora do sistema"')
    const idJp = foraLista.projetos.find((p) => p.codigo === '0058').id
    await logado(PCP, `select public.plt_fn_corte_aceitar(${idJp}, 'minimarcenaria')`)
    const rjp = await mandar(jp)
    conferir(rjp.status === 201 && rjp.corpo.tipo === 'minimarcenaria', 'depois de alguém confirmar, o JP entra como Minimarcenaria no próximo envio', JSON.stringify(rjp.corpo))

    titulo('SESSAO-96 · o bloco "Corte" da janela do card (o clique)')
    const bloco = (await logado(OPC, `select public.plt_fn_card_corte(${C14a}) as r`)).r
    conferir(bloco.projetos.length === 1 && bloco.projetos[0].chapas.length === 5 && bloco.projetos[0].moveis_a_mais === 1,
             'o card mostra as chapas do projeto (por máquina e material), quem cortou, e "+1 móvel de fora do pedido"', JSON.stringify(bloco.projetos.map((p) => [p.codigo, p.chapas.length, p.moveis_a_mais])))
    const blocoDele = (await logado(PCP, `select public.plt_fn_card_corte(${C14b}) as r`)).r
    conferir(blocoDele.projetos[0].so_dele && blocoDele.projetos[0].chapas.length < 5, 'no card com o móvel confirmado, só as chapas dele')

    titulo('SESSAO-96 · o armário: quem vê as chapas abre o desenho; o resto, nunca')
    await bd.exec(ESQUEMA_STORAGE)
    await bd.exec(`grant select on storage.objects to anon`)
    await bd.exec(await readFile(path.join(MIGRATIONS, MINHA), 'utf8'))
    const arq68 = det3.versao.arquivo
    const solto = `projetos/0068/${'d'.repeat(32)}.json.gz`
    await bd.exec(`insert into storage.objects (bucket_id, name) values ('plt-cortes', ${q(arq68)}), ('plt-cortes', ${q(solto)})`)
    const lerArmario = async (auth, papel = 'authenticated') => {
      await bd.exec('savepoint s96')
      try {
        await como(auth)
        await bd.exec(`set local role ${papel}`)
        return (await linhas(`select name from storage.objects where bucket_id = 'plt-cortes' order by name`)).map((x) => x.name)
      } catch (e) {
        return [`erro: ${e.message}`]
      } finally {
        await bd.exec('rollback to savepoint s96')
        await bd.exec('reset role')
        await como('')
      }
    }
    const opcLe = await lerArmario(OPC)
    const venLe = await lerArmario(VEN)
    const visLe = await lerArmario(null, 'anon')
    conferir(opcLe.includes(arq68) && !opcLe.includes(solto), 'o operador da CNC abre o desenho do projeto — arquivo solto, nunca', JSON.stringify(opcLe))
    conferir(!venLe.includes(arq68) && !visLe.includes(arq68), 'quem não vê as chapas e o visitante não abrem nada', JSON.stringify([venLe, visLe]))

    titulo('SESSAO-96 · o registro: cada gesto, e nunca o nome do projeto')
    await bd.exec(`select public.plt_fn_corte_api_registrar(null, 'n8n cortes', 'POST', '0038', 201, 'nova_versao v1')`)
    const reg = await linhas(`select acao, count(*)::int as n from public.plt_logs_atividade
                               where acao in ('corte_recebido', 'chapa_cortada', 'chapa_desfeita', 'corte_plano_conferido', 'corte_ligado', 'corte_desligado',
                                              'corte_movel_card', 'corte_aceito', 'corte_api') group by acao order by acao`)
    const n = Object.fromEntries(reg.map((r) => [r.acao, r.n]))
    conferir(n.corte_recebido >= 5 && n.chapa_cortada >= 5 && n.chapa_desfeita >= 1 && n.corte_plano_conferido === 1 && n.corte_ligado >= 1
             && n.corte_desligado === 1 && n.corte_movel_card >= 1 && n.corte_aceito === 1 && n.corte_api >= 1, 'cada gesto está no registro', JSON.stringify(n))
    const nomeNoReg = await um(`select bool_or(l.contexto::text ilike '%minimarcenaria 16%' or l.contexto::text ilike '%Bruno%' or l.contexto::text ilike '%nicho%'
                                               or l.contexto ? 'nome' or l.contexto ? 'chapas_detalhe') as tem
                                  from public.plt_logs_atividade l where l.acao like 'corte%' or l.acao like 'chapa%'`)
    conferir(!nomeNoReg.tem, 'o registro nunca leva o nome do projeto (o da Minimarcenaria pode ter nome de cliente)')
    for (let i = 0; i < 59; i += 1) await bd.exec(`select public.plt_fn_corte_api_registrar(4242, 'n8n', 'POST', '0001', 201, 'ok')`)
    const vez59 = (await um(`select public.plt_fn_corte_api_vez(4242) as s`)).s
    await bd.exec(`select public.plt_fn_corte_api_registrar(4242, 'n8n', 'POST', '0001', 201, 'ok')`)
    const vez60 = (await um(`select public.plt_fn_corte_api_vez(4242) as s`)).s
    conferir(vez59 === 0 && vez60 >= 1, `59 envios passam; o 60º fecha o minuto (espere ${vez60} s)`)
    const conf = (await um(`select public.plt_fn_cortes_conferencia() as r`)).r
    conferir(conf.dentro >= 4 && conf.projetos.some((p) => p.codigo === '0069' && p.chapas === 2 && p.pecas === 11), 'a conferência da carga (publicador) conta projetos, chapas e peças', JSON.stringify(conf.projetos.slice(0, 3)))

    // ------------------------------------------------------------------ o ensaio ×100
    titulo('SESSAO-96 · ensaio ×100: as portas novas e o quadro dentro do orçamento')
    await bd.exec(`
      insert into public.plt_corte_projetos (codigo, nome, situacao, visto_em)
      select 'E' || g, 'ENSAIO ' || g, 'fora', now() - (g || ' minutes')::interval from generate_series(1, 900) g;
      insert into public.plt_corte_versoes (projeto_id, versao, tipo, impressao, tamanho_bytes, arquivo_caminho, resumo, origem)
      select p.id, 1, case when p.id % 3 = 0 then 'minimarcenaria' else 'pedido' end, md5(p.codigo) || md5(p.codigo || 'x'), 1000,
             'projetos/' || p.codigo || '/' || md5(p.codigo) || '.json.gz', '{}'::jsonb, 'teste'
        from public.plt_corte_projetos p where p.codigo like 'E%';
      insert into public.plt_corte_chapas (versao_id, maquina, ordem, numero, material, espessura, largura, altura, pecas, tempo_s, moveis)
      select v.id, case when o <= 4 then 'cnc' else 'sec' end, case when o <= 4 then o else o - 4 end, o, 'BRANCO_TX', 15.5, 1845, 2745, 10, 600,
             array['m' || (o % 3)]
        from public.plt_corte_versoes v join public.plt_corte_projetos p on p.id = v.projeto_id, generate_series(1, 6) o
       where p.codigo like 'E%';`)
    const ehPrim = 900
    void ehPrim
    // os pedidos e cards de ensaio, ligados
    await bd.exec(`
      insert into public.pedidos (numero, situacao, origem) select 800000 + g, 'aprovado', 'webhook' from generate_series(1, 900) g;
      insert into public.plt_corte_ligacoes (projeto_id, pedido_id, pedido_numero, pelo_nome)
      select p.id, pe.id, pe.numero, true from public.plt_corte_projetos p
        join public.pedidos pe on pe.numero = 800000 + substring(p.codigo from 2)::int
       where p.codigo like 'E%' and (substring(p.codigo from 2)::int) % 3 <> 0;`)
    const cardsEnsaio = (await linhas(`
      insert into public.plt_cards (tipo, pedido_id, item_seq, item_codigo, item_descricao, indice_unidade, total_unidades)
      select 'unidade', pe.id, 1, 'E96', 'Ensaio', 1, 1 from public.pedidos pe where pe.numero between 800001 and 800030 returning id`)).map((x) => Number(x.id))
    const tempo = async (auth, sql, vezes = 15) => {
      const ms = []
      for (let i = 0; i < vezes; i += 1) {
        const t0 = velocidade.agora()
        if (auth) await logado(auth, sql)
        else await um(sql)
        ms.push(velocidade.agora() - t0)
      }
      ms.sort((a, b) => a - b)
      return { p50: ms[Math.floor(ms.length / 2)], p95: ms[Math.min(ms.length - 1, Math.floor(ms.length * 0.95))] }
    }
    await bd.exec(`analyze public.plt_corte_projetos; analyze public.plt_corte_versoes; analyze public.plt_corte_chapas; analyze public.plt_corte_ligacoes;`)
    // SESSAO-102: as cinco medidas numa função, para o ajudante repetir só elas (todas só leem)
    const medir96 = async () => {
      const tLista = await tempo(OPC, `select public.plt_fn_chapas_lista('cnc') as r`)
      const tDet = await tempo(OPC, `select public.plt_fn_chapas_projeto(${p68}, 'cnc') as r`)
      const tCards = await tempo(null, `select plt_privado.fn_quadro_cards(array[${cardsEnsaio.slice(0, 10).join(',')}]::bigint[]) as r`)
      const tCardsAntes = await tempo(null, `select plt_privado.fn_quadro_cards(array[${C96}]::bigint[]) as r`)
      const tFora = await tempo(PCP, `select public.plt_fn_cortes_fora() as r`)
      console.log(`  ⏱ lista da CNC (900 projetos, 5.400 chapas): p50 ${tLista.p50.toFixed(1)} ms · p95 ${tLista.p95.toFixed(1)} ms`)
      console.log(`  ⏱ detalhe: p50 ${tDet.p50.toFixed(1)} ms · cards do quadro (10 com corte): p50 ${tCards.p50.toFixed(1)} ms (1 sem corte: ${tCardsAntes.p50.toFixed(1)} ms) · fora: p50 ${tFora.p50.toFixed(1)} ms`)
      return { lista: tLista.p95, detalhe: tDet.p95, cards: tCards.p95, fora: tFora.p95 }
    }
    await velocidade('dentro do teto do ensaio local (lista ≤ 300 ms; detalhe, fora ≤ 100 ms; a página do quadro ≤ 150 ms — p95)',
      () => medir96(), (m) => m.lista < 300 && m.detalhe < 100 && m.cards < 150 && m.fora < 100)
    const plano = (await linhas(`explain select x.id from public.plt_corte_chapas x where x.versao_id = (select versao_atual_id from public.plt_corte_projetos where codigo = 'E5')`))
      .map((r) => r['QUERY PLAN']).join('\n')
    conferir(!/Seq Scan on plt_corte_chapas/.test(plano), 'as chapas da versão saem pelo índice (sem varredura sequencial)', plano)
    const planoLig = (await linhas(`explain select 1 from public.plt_corte_ligacoes l where l.pedido_id = 12345 and l.desligado_em is null`)).map((r) => r['QUERY PLAN']).join('\n')
    conferir(!/Seq Scan on plt_corte_ligacoes/.test(planoLig), 'o projeto do pedido do card sai pelo índice', planoLig)
  } finally {
    await bd.exec('rollback')
  }
}
