/**
 * SESSAO-93 · Fábrica › Produtos: as peças do modelo, a origem "puxada do FACTORY", o
 * contrato 1.1 (a colagem) e o "Aprovar os selecionados".
 *
 * Prova, num banco de teste e numa transação desfeita no fim (nada fica):
 *   1. a atualização roda duas vezes por cima da 89 (E-81); a tabela das peças é fechada
 *      (só as portas), tem o índice pela versão e está no modo espião; as portas novas são
 *      de quem está logado, nunca do visitante;
 *   2. o contrato: o pacote da 1 continua aceito; o 1.1 aceita a colagem (D/E e o par);
 *      colagem torta, colagem em tubo e mais de 5.000 peças físicas são recusadas;
 *   3. a carga dos móveis puxados (os pacotes do puxador, quando a saída existe; sem ela,
 *      um pacote montado do exemplo): o seco não grava; a carga grava as versões
 *      "Esperando aprovação", origem "puxada do FACTORY", com a forma 3D e as peças (uma
 *      linha por peça física, o número do pacote); de novo, nada muda; as versões 0 e as
 *      ligações ficam iguais; nada aprovado;
 *   4. a guarda: as peças não mudam, não se apagam e não entram depois da versão; a
 *      versão continua imutável;
 *   5. a tela: as peças por cursor, o 3D que vale (a versão nova, com a situação), a lista
 *      com o id da versão que espera, o filtro "Com 3D";
 *   6. o "Aprovar os selecionados": a mesma permissão e o mesmo registro do aprovar de um;
 *      a que não pode não segura as outras; de novo, "já aprovadas";
 *   7. o ensaio ×100 da porta das peças.
 */
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const MINHA = '20261224130000_plt_93_pecas_do_modelo.sql'

export default async function blocoPecas({ bd, conferir, velocidade, titulo, MIGRATIONS }) {
  const RAIZ = path.resolve(MIGRATIONS, '../..')
  const P = await import(pathToFileURL(path.join(RAIZ, 'supabase/functions/_shared/pacote-do-movel.ts')).href)
  const CARGA = await import(pathToFileURL(path.join(RAIZ, 'scripts/produtos/carga-puxada-factory.mjs')).href)

  titulo('SESSAO-93 · a atualização reaplica por cima da 89, duas vezes (E-81)')
  await bd.exec(await readFile(path.join(MIGRATIONS, MINHA), 'utf8'))
  await bd.exec(await readFile(path.join(MIGRATIONS, MINHA), 'utf8'))
  conferir(true, 'roda duas vezes seguidas sem erro')

  const um = async (sql) => (await bd.query(sql)).rows[0]
  const linhas = async (sql) => (await bd.query(sql)).rows
  const como = (auth) => bd.exec(`select set_config('request.jwt.claim.sub', '${auth ?? ''}', false)`)
  const logado = async (auth, sql) => {
    await bd.exec('savepoint l93')
    try {
      await como(auth)
      await bd.exec('set local role authenticated')
      const r = await um(sql)
      await bd.exec('reset role')
      await bd.exec('release savepoint l93')
      return r
    } catch (e) {
      await bd.exec('rollback to savepoint l93')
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
    await bd.exec('savepoint t93')
    try {
      await bd.exec(sql)
      await bd.exec('release savepoint t93')
      return null
    } catch (e) {
      await bd.exec('rollback to savepoint t93')
      return e.message
    }
  }
  const j = (o) => `'${JSON.stringify(o).replace(/'/g, "''")}'::jsonb`
  const q = (t) => (t == null ? 'null' : `'${String(t).replace(/'/g, "''")}'`)

  titulo('SESSAO-93 · a estrutura: a tabela das peças, a origem nova, o espião e as portas')
  const tab = await um(`select c.relrowsecurity as rls,
                               has_table_privilege('authenticated', 'public.plt_modelo_pecas', 'select') as logado,
                               has_table_privilege('anon', 'public.plt_modelo_pecas', 'select') as anonimo
                          from pg_class c where c.relname = 'plt_modelo_pecas'`)
  conferir(tab?.rls === true && !tab.logado && !tab.anonimo, 'a tabela das peças tem RLS e nenhum grant: só as portas leem')
  const idx = await um(`select indexdef from pg_indexes where indexname = 'plt_modelo_pecas_versao_numero_uq'`)
  conferir(/UNIQUE.*\(versao_id, numero, copia\)/.test(idx?.indexdef ?? ''), 'o índice pela versão (único: uma peça física, uma linha)', idx?.indexdef)
  const ori = await um(`select pg_get_constraintdef(oid) as d, convalidated from pg_constraint where conname = 'plt_modelo_versoes_origem_ck'`)
  conferir(/puxada_factory/.test(ori?.d ?? '') && ori.convalidated, 'a origem "puxada do FACTORY" entra na regra da versão (validada)')
  const esp = await um(`select count(*)::int as n from plt_privado.fn_espiao_tabelas() where tabela = 'plt_modelo_pecas' and tabela_pai = 'plt_modelo_versoes'`)
  const espCol = await um(`select count(*)::int as n from information_schema.columns where table_name = 'plt_modelo_pecas' and column_name = 'espiao'`)
  const espTrg = await um(`select count(*)::int as n from pg_trigger where tgname = 'plt_espiao_guarda' and tgrelid = 'public.plt_modelo_pecas'::regclass`)
  conferir(esp.n === 1 && espCol.n === 1 && espTrg.n === 1, 'as peças estão no modo espião (a marca herdada da versão e o guarda)')
  const portas = await linhas(`
    select p.proname as nome, has_function_privilege('authenticated', p.oid, 'execute') as logado,
           has_function_privilege('anon', p.oid, 'execute') as anonimo
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and p.proname in ('plt_fn_modelo_pecas', 'plt_fn_modelos_aprovar') order by 1`)
  conferir(portas.length === 2 && portas.every((p) => p.logado && !p.anonimo), 'as duas portas novas são de quem está logado, nunca do visitante', JSON.stringify(portas))

  titulo('SESSAO-93 · o contrato 1.1: a colagem, e o pacote da 1 continua aceito')
  const exemplo = JSON.parse(await readFile(path.join(RAIZ, 'scripts/produtos/exemplo-pacote-v1.json'), 'utf8'))
  conferir(P.validarPacote(exemplo) === null && exemplo.versao_formato === 1, 'o pacote da versão 1 (o exemplo) continua aceito')
  const v11 = JSON.parse(JSON.stringify(exemplo))
  v11.versao_formato = 1.1
  v11.pecas[0].colagem = { tipo: 'D', par: 1 }
  v11.pecas[1].colagem = { tipo: 'E', par: 2 }
  conferir(P.validarPacote(v11) === null, 'o 1.1 aceita a colagem (D duplado, E engrossado, com o par)')
  const torto = JSON.parse(JSON.stringify(v11))
  torto.pecas[0].colagem = { tipo: 'C', par: 1 }
  const semPar = JSON.parse(JSON.stringify(v11))
  semPar.pecas[0].colagem = { tipo: 'D' }
  const aMais = JSON.parse(JSON.stringify(v11))
  aMais.pecas[0].colagem = { tipo: 'D', par: 1, lado: 'x' }
  const v2 = { ...v11, versao_formato: 2 }
  const muitas = JSON.parse(JSON.stringify(v11))
  muitas.pecas[0].qtd = 5001
  const fT = P.validarPacote(torto)
  const fP = P.validarPacote(semPar)
  const fA = P.validarPacote(aMais)
  const f2 = P.validarPacote(v2)
  const fM = P.validarPacote(muitas)
  conferir(fT?.campo === 'pecas[0].colagem.tipo' && fP?.campo === 'pecas[0].colagem.par' && fA?.campo === 'pecas[0].colagem.lado'
           && f2?.campo === 'versao_formato' && fM?.campo === 'pecas',
           'recusa: colagem que não é D nem E, sem o par, com campo a mais, versão do formato desconhecida, mais de 5.000 peças físicas',
           JSON.stringify([fT, fP, fA, f2, fM]))
  const tubo = { ref: 99, nome: 'travessa', qtd: 1, tipo: 'tubo', perfil: '20x20', parede_mm: 1.2, comprimento_mm: 700, material: 'METALON', colagem: { tipo: 'D', par: 1 } }
  const fTubo = P.validarPacote({ ...v11, pecas: [...v11.pecas, tubo] })
  conferir(fTubo?.campo === `pecas[${v11.pecas.length}].colagem`, 'o tubo não tem colagem (só a chapa)', JSON.stringify(fTubo))
  const fisicas = P.pecasDaVersao({ ...exemplo, pecas: [{ ...exemplo.pecas[0], qtd: 3 }] })
  conferir(fisicas.length === 3 && fisicas.every((x) => x.numero === exemplo.pecas[0].ref) && fisicas.map((x) => x.copia).join() === '1,2,3',
           'a linha com quantidade 3 vira 3 peças físicas (o mesmo número, cópias 1, 2 e 3)')

  // os pacotes do puxador (a saída na pasta principal) — sem ela, um montado do exemplo
  let pacotes
  try {
    pacotes = await CARGA.lerPacotes(process.env.SAIDA_93 ?? CARGA.SAIDA_PADRAO)
  } catch {
    pacotes = []
  }
  const comSaida = pacotes.length > 0
  if (!comSaida) {
    const p1 = JSON.parse(JSON.stringify(v11))
    p1.origem = { programa: 'FACTORY', versao_programa: '0.1.0 · 2026-12-23', instalacao: 'puxador-domoby' }
    p1.pecas = p1.pecas.flatMap((x) => Array.from({ length: x.qtd }, () => ({ ...x, qtd: 1 }))).map((x, i) => ({ ...x, ref: i + 1 }))
    pacotes = [{ arquivo: `${p1.modelo.codigo}.json`, pacote: p1, bytes: new TextEncoder().encode(JSON.stringify(p1)).length }]
  }
  console.log(`  · pacotes: ${pacotes.length} (${comSaida ? 'a saída do puxador' : 'sem a saída do puxador: um montado do exemplo'})`)

  await bd.exec('begin')
  try {
    const armario = new Map()
    const porta = {
      async conferir(codigo, versao, impressao) {
        return (await um(`select public.plt_fn_modelo_conferir(${q(codigo)}, ${versao}, ${q(impressao)}) as r`)).r
      },
      async subir(a, caminho, bytes) {
        const k = `${a}:${caminho}`
        if (armario.has(k)) return false
        armario.set(k, bytes)
        return true
      },
      async apagar(a, caminho) {
        armario.delete(`${a}:${caminho}`)
      },
      async receber(linha) {
        await bd.exec('savepoint r93')
        try {
          const r = (await um(`select public.plt_fn_modelo_receber(${j(linha)}) as r`)).r
          await bd.exec('release savepoint r93')
          return r
        } catch (e) {
          await bd.exec('rollback to savepoint r93')
          throw e
        }
      },
    }

    // os rascunhos da carga inicial (versão 0) dos móveis — como a 88 gravou
    for (const { pacote: p } of pacotes) {
      const r = await P.receberPacote(porta, {
        formato: 'domoby-movel', versao_formato: 1,
        origem: { programa: 'CARGA INICIAL', versao_programa: '2026.12.16', instalacao: 'carga-inicial' },
        modelo: { codigo: p.modelo.codigo, nome: p.modelo.nome, linha: p.modelo.linha, versao: 0, alterado_em: '2026-12-16T00:00:00-03:00' },
        medidas_mm: p.medidas_mm, peso_kg: p.peso_kg, pecas: [], ferragens: [], forma3d: null, ficha_transporte: null, foto_png_base64: null,
      }, 1000, { origem: 'carga_inicial', chaveId: null, cargaInicial: true })
      if (r.status !== 201) throw new Error(`rascunho ${p.modelo.codigo}: ${JSON.stringify(r)}`)
    }
    // duas ligações com o Tiny (têm de ficar iguais)
    await bd.exec(`insert into public.plt_modelo_produtos (modelo_id, produto_tiny_id)
                   select id, 9930000 + row_number() over (order by id) from public.plt_modelos order by id limit 2`)
    const impV0 = async () => (await um(`select count(*)::int as n, md5(string_agg(id || ':' || situacao || ':' || impressao || ':' || coalesce(forma3d_caminho, '-'), ',' order by id)) as h
                                           from public.plt_modelo_versoes where versao = 0`))
    const impLig = async () => (await um(`select count(*)::int as n, md5(string_agg(modelo_id || ':' || produto_tiny_id, ',' order by modelo_id, produto_tiny_id)) as h
                                            from public.plt_modelo_produtos where desligado_em is null`))
    const impTudo = async () => (await um(`select (select md5(string_agg(id || ':' || situacao || ':' || impressao, ',' order by id)) from public.plt_modelo_versoes) as v,
                                                  (select count(*)::int from public.plt_modelo_pecas) as p`))
    const v0Antes = await impV0()
    const ligAntes = await impLig()

    titulo('SESSAO-93 · a carga dos móveis puxados: o seco, a carga e de novo')
    const t0 = await impTudo()
    const a0 = armario.size
    const seco = await CARGA.rodarCargaPuxada(porta, pacotes, { seco: true })
    const t1 = await impTudo()
    conferir(seco.novos === pacotes.length && seco.recusados.length === 0 && t1.v === t0.v && t1.p === 0 && armario.size === a0,
             `o seco confere ${seco.novos} novos e não grava nada (nem o banco, nem o armário)`, JSON.stringify(seco.recusados))
    const c1 = await CARGA.rodarCargaPuxada(porta, pacotes)
    const somaEsperada = pacotes.reduce((s, x) => s + P.pecasDaVersao(x.pacote).length, 0)
    const novas = await linhas(`select v.id, v.codigo_recebido as c, v.versao, v.situacao, v.origem, v.forma3d_caminho as f,
                                       (select count(*)::int from public.plt_modelo_pecas x where x.versao_id = v.id) as pecas
                                  from public.plt_modelo_versoes v where v.versao > 0 order by v.id`)
    conferir(c1.novos === pacotes.length && novas.length === pacotes.length
             && novas.every((v) => v.situacao === 'pendente' && v.origem === 'puxada_factory' && v.f && armario.has(`forma:${v.f}`))
             && novas.reduce((s, v) => s + v.pecas, 0) === somaEsperada && c1.pecas === somaEsperada,
             `a carga grava ${novas.length} versões "Esperando aprovação", origem "puxada do FACTORY", com a forma 3D e ${somaEsperada} peças (a soma do resumo)`,
             JSON.stringify({ c1: { novos: c1.novos, rec: c1.recusados, conf: c1.conflitos }, novas: novas.slice(0, 3) }))
    // o número de cada linha do banco é o do pacote (e a colagem vai junto)
    let numerosOk = true
    let coladas = 0
    for (const { pacote: p } of pacotes) {
      const doBanco = await linhas(`select x.numero, x.copia, x.nome, x.comprimento_mm::float as c, x.material, x.colagem_tipo as ct, x.colagem_par as cp,
                                           x.fita_c1, x.fita_c2, x.fita_l1, x.fita_l2
                                      from public.plt_modelo_pecas x join public.plt_modelo_versoes v on v.id = x.versao_id
                                     where v.codigo_recebido = ${q(p.modelo.codigo)} and v.versao = ${p.modelo.versao} order by x.numero, x.copia`)
      const esperadas = P.pecasDaVersao(p)
      if (doBanco.length !== esperadas.length) numerosOk = false
      doBanco.forEach((b, i) => {
        const e = esperadas[i]
        if (b.numero !== e.numero || b.nome !== e.nome || Math.abs(b.c - e.comprimento_mm) > 0.06 || b.material !== e.material
            || (b.ct ?? null) !== e.colagem_tipo || (b.cp ?? null) !== e.colagem_par || (b.fita_c1 ?? null) !== e.fita_c1 || (b.fita_l2 ?? null) !== e.fita_l2) numerosOk = false
        if (b.ct) coladas += 1
      })
    }
    conferir(numerosOk, `cada peça do banco tem o número, o nome, a medida, o material, as fitas e a colagem do pacote (${coladas} coladas)`)
    const reg = (await um(`select count(*)::int as n, sum((contexto ->> 'pecas')::int)::int as p from public.plt_logs_atividade
                            where acao = 'modelo_recebido' and contexto ->> 'origem' = 'puxada_factory'`))
    conferir(reg.n === pacotes.length && reg.p === somaEsperada, 'cada versão recebida vai para o registro, com a contagem das peças')
    const t2 = await impTudo()
    const arq2 = armario.size
    const c2 = await CARGA.rodarCargaPuxada(porta, pacotes)
    const t3 = await impTudo()
    conferir(c2.novos === 0 && c2.repetidos === pacotes.length && t3.v === t2.v && t3.p === t2.p && armario.size === arq2,
             'rodar de novo não muda nada (nem as versões, nem as peças, nem o armário)')
    const v0Depois = await impV0()
    const ligDepois = await impLig()
    const aprov = (await um(`select count(*)::int as n from public.plt_modelo_versoes where situacao = 'aprovada'`)).n
    conferir(v0Depois.h === v0Antes.h && v0Depois.n === pacotes.length && ligDepois.h === ligAntes.h && ligDepois.n === ligAntes.n && ligAntes.n === Math.min(2, pacotes.length) && aprov === 0,
             'as versões 0 e as ligações ficam iguais; nada aprovado')

    titulo('SESSAO-93 · a guarda: as peças nascem com a versão e não mudam')
    const umaPeca = await um(`select id, versao_id from public.plt_modelo_pecas order by id limit 1`)
    const mudar = await tentar(`update public.plt_modelo_pecas set nome = 'outra' where id = ${umaPeca.id}`)
    const apagar = await tentar(`delete from public.plt_modelo_pecas where id = ${umaPeca.id}`)
    const depois = await tentar(`insert into public.plt_modelo_pecas (versao_id, numero, nome, tipo, comprimento_mm, largura_mm, espessura_mm, material, veio)
                                 values (${umaPeca.versao_id}, 9999, 'intrusa', 'chapa', 100, 100, 15.5, 'BRANCO_TX', false)`)
    const outraMarca = await tentar(`select set_config('plt.modelo_pecas_versao', '${Number(umaPeca.versao_id) + 1}', true);
                                     insert into public.plt_modelo_pecas (versao_id, numero, nome, tipo, comprimento_mm, largura_mm, espessura_mm, material, veio)
                                     values (${umaPeca.versao_id}, 9998, 'intrusa', 'chapa', 100, 100, 15.5, 'BRANCO_TX', false)`)
    await bd.exec(`select set_config('plt.modelo_pecas_versao', '', true)`)
    const mexeVersao = await tentar(`update public.plt_modelo_versoes set resumo = '{}'::jsonb where id = ${umaPeca.versao_id}`)
    const tiraForma = await tentar(`update public.plt_modelo_versoes set forma3d_caminho = null where id = ${umaPeca.versao_id}`)
    conferir(/não mudam/.test(mudar ?? '') && /não mudam/.test(apagar ?? '') && /nascem com a versão/.test(depois ?? '')
             && /nascem com a versão/.test(outraMarca ?? '') && /não muda/.test(mexeVersao ?? '') && /não muda/.test(tiraForma ?? ''),
             'barrado: mudar ou apagar uma peça, pôr peça depois (sem a marca ou com a marca de outra versão); a versão continua imutável',
             [mudar, apagar, depois, outraMarca, mexeVersao, tiraForma].join(' | '))

    titulo('SESSAO-93 · a tela: as peças por cursor, o 3D que vale, a lista')
    const ADM = '00000000-0000-0000-0000-0000000930a0'
    const VEN = '00000000-0000-0000-0000-0000000930b0'
    const cargo = async (chave) => Number((await um(`select id from public.plt_cargos where tipo = 'cargo' and chave = '${chave}'`)).id)
    const pessoa = async (auth, nome, chave, nivel, n) => {
      await bd.exec(`insert into public.plt_usuarios (nome, email, cpf, usuario, auth_user_id, cargo_id, nivel, senha_padrao)
                     values ('${nome}', '${nome.replace(/\W/g, '').toLowerCase()}@s93.teste', '9399000000${n}',
                             '${nome.replace(/\W/g, '').toLowerCase()}', '${auth}', ${await cargo(chave)}, '${nivel}', false)`)
      await bd.exec(`update public.plt_usuarios set cargo_id = ${await cargo(chave)}, nivel = '${nivel}', permissoes_extra = '{}', permissoes_tiradas = '{}' where auth_user_id = '${auth}'`)
    }
    await pessoa(ADM, 'Admin Modelos 93', 'admin', 'admin', 1)
    await pessoa(VEN, 'Vendedor Sem Modelos 93', 'vendedor', 'administrativo', 2)
    const admId = (await um(`select id from public.plt_usuarios where auth_user_id = '${ADM}'`)).id

    const maior = await um(`select v.id, count(x.*)::int as n from public.plt_modelo_versoes v join public.plt_modelo_pecas x on x.versao_id = v.id
                             group by v.id order by 2 desc, 1 limit 1`)
    const pag1 = (await logado(ADM, `select public.plt_fn_modelo_pecas(${maior.id}, null, null, 10) as r`)).r
    let todas = [...pag1.itens]
    let prox = pag1.proximo
    while (prox) {
      const pg = (await logado(ADM, `select public.plt_fn_modelo_pecas(${maior.id}, ${prox.numero}, ${prox.copia}, 10) as r`)).r
      todas = todas.concat(pg.itens)
      prox = pg.proximo
    }
    const ordem = todas.every((x, i) => i === 0 || x.numero > todas[i - 1].numero || (x.numero === todas[i - 1].numero && x.copia > todas[i - 1].copia))
    conferir(pag1.itens.length === Math.min(10, maior.n) && todas.length === maior.n && ordem && todas[0].fitas && 'colagem' in todas[0],
             `as peças por cursor: 10 por página, todas (${maior.n}) em ordem de número, com as fitas e a colagem`)
    const teto = (await logado(ADM, `select public.plt_fn_modelo_pecas(${maior.id}, null, null, 1000) as r`)).r
    conferir(teto.itens.length === Math.min(100, maior.n), 'o teto da página no banco é 100')
    const semPerm = await erroDe(VEN, `select public.plt_fn_modelo_pecas(${maior.id})`)
    const semPermLote = await erroDe(VEN, `select public.plt_fn_modelos_aprovar(array[${maior.id}]::bigint[])`)
    conferir(/permissão/.test(semPerm ?? '') && /permissão/.test(semPermLote ?? ''), 'sem a permissão: nem as peças, nem o aprovar em lote', `${semPerm} | ${semPermLote}`)
    const anon = await (async () => {
      await bd.exec('savepoint an93')
      try {
        await bd.exec('set local role anon')
        await bd.exec(`select public.plt_fn_modelo_pecas(${maior.id})`)
        return null
      } catch (e) {
        return e.message
      } finally {
        await bd.exec('rollback to savepoint an93')
        await bd.exec('reset role')
      }
    })()
    conferir(/permission denied/.test(anon ?? ''), 'o visitante não chama a porta das peças', anon)

    const p0 = pacotes[0].pacote
    const vale = (await logado(ADM, `select public.plt_fn_modelo_forma3d(${q(p0.modelo.codigo)}) as r`)).r
    conferir(vale.forma3d?.versao === p0.modelo.versao && vale.forma3d.situacao === 'pendente',
             'o 3D da versão nova aparece antes de aprovada, com a situação "esperando aprovação"', JSON.stringify(vale.forma3d))
    const esperando = (await logado(ADM, `select public.plt_fn_modelos_lista(null, 'esperando', null, null, 100) as r`)).r
    const com3d = (await logado(ADM, `select public.plt_fn_modelos_lista(null, 'com_3d', null, null, 100) as r`)).r
    const ids = new Set(novas.map((v) => Number(v.id)))
    conferir(esperando.itens.length === Math.min(100, pacotes.length) && esperando.itens.every((i) => ids.has(Number(i.pendente_id)))
             && com3d.itens.length === Math.min(100, pacotes.length) && esperando.esperando === pacotes.length,
             `a lista diz a versão que espera de cada modelo; "Esperando aprovação" e "Com 3D" contam os ${pacotes.length}`)

    titulo('SESSAO-93 · "Aprovar os selecionados": a mesma porta e o mesmo registro do aprovar de um')
    const rascunho = Number((await um(`select id from public.plt_modelo_versoes where versao = 0 order by id limit 1`)).id)
    const escolhidas = novas.slice(0, Math.min(2, novas.length)).map((v) => Number(v.id))
    const lote = (await logado(ADM, `select public.plt_fn_modelos_aprovar(array[${[...escolhidas, rascunho, 987654321].join(',')}]::bigint[]) as r`)).r
    const regs = await linhas(`select usuario_id, contexto ->> 'versao_id' as v from public.plt_logs_atividade where acao = 'modelo_aprovado' order by id`)
    const decididas = await linhas(`select id, situacao, decidida_por from public.plt_modelo_versoes where id in (${escolhidas.join(',')})`)
    conferir(lote.aprovadas === escolhidas.length && lote.falhas.length === 2
             && lote.falhas.some((f) => /Rascunho/.test(f.erro)) && lote.falhas.some((f) => /não encontrada/.test(f.erro))
             && decididas.every((d) => d.situacao === 'aprovada' && d.decidida_por === admId)
             && regs.length === escolhidas.length && regs.every((r) => r.usuario_id === admId && escolhidas.includes(Number(r.v))),
             `aprova ${escolhidas.length} de uma vez, com quem aprovou em cada versão e um registro por versão (o mesmo do aprovar de um); o rascunho e a que não existe voltam com o motivo, sem segurar as outras`,
             JSON.stringify(lote))
    const lote2 = (await logado(ADM, `select public.plt_fn_modelos_aprovar(array[${escolhidas.join(',')}]::bigint[]) as r`)).r
    conferir(lote2.aprovadas === 0 && lote2.ja_aprovadas === escolhidas.length && lote2.falhas.length === 0, 'de novo: "já aprovadas", nada muda')
    const demais = await erroDe(ADM, `select public.plt_fn_modelos_aprovar((select array_agg(g)::bigint[] from generate_series(1, 101) g))`)
    conferir(/100/.test(demais ?? ''), 'no máximo 100 por vez')

    titulo('SESSAO-93 · o ensaio ×100 (7.000 versões com 25 peças cada: 175.000 peças)')
    await bd.exec(`
      insert into public.plt_modelos (codigo, nome, linha)
        select 'e93-' || lpad(g::text, 5, '0'), 'Modelo de ensaio ' || g, 'DOMOBY/Ensaio' from generate_series(1, 7000) g;
      insert into public.plt_modelo_versoes (modelo_id, codigo_recebido, versao, situacao, origem, nome, linha, impressao,
                                             tamanho_bytes, arquivo_caminho, resumo)
        select m.id, m.codigo, 1, 'pendente', 'puxada_factory', m.nome, m.linha, md5(m.codigo) || md5(m.codigo || 'x'), 200000,
               'pacotes/' || m.codigo || '/v1.json.gz', '{"pecas": {"linhas": 25}}'::jsonb
          from public.plt_modelos m where m.codigo like 'e93-%';
      alter table public.plt_modelo_pecas disable trigger plt_modelo_pecas_guarda;
      insert into public.plt_modelo_pecas (versao_id, numero, nome, tipo, comprimento_mm, largura_mm, espessura_mm, material, veio, fita_c1)
        select v.id, n, 'peça ' || n, 'chapa', 300 + n, 200, 15.5, 'BRANCO_TX', false, case when n % 2 = 0 then '19x045branco tx' end
          from public.plt_modelo_versoes v cross join generate_series(1, 25) n where v.codigo_recebido like 'e93-%';
      alter table public.plt_modelo_pecas enable trigger plt_modelo_pecas_guarda;
      analyze public.plt_modelo_pecas; analyze public.plt_modelo_versoes;`)
    const medir = async (rotulo, sql, tetoMs) => {
      // SESSAO-102: pelo ajudante (mede de novo até 3 vezes antes de reprovar; o teto é o mesmo)
      await velocidade(`${rotulo} dentro do orçamento do ensaio local (p50 ≤ ${tetoMs} ms)`, async () => {
        const tempos = []
        for (let i = 0; i < 7; i += 1) {
          const ti = velocidade.agora()
          await logado(ADM, sql)
          tempos.push(velocidade.agora() - ti)
        }
        tempos.sort((a, b) => a - b)
        console.log(`  · ${rotulo}: p50 ${tempos[3].toFixed(1)} ms (máx ${tempos[6].toFixed(1)} ms)`)
        return tempos[3]
      }, (ms) => ms <= tetoMs, { texto: (ms) => `p50 ${ms.toFixed(1)} ms` })
    }
    const vEnsaio = Number((await um(`select id from public.plt_modelo_versoes where codigo_recebido = 'e93-03500'`)).id)
    await medir('peças de uma versão (1ª página)', `select public.plt_fn_modelo_pecas(${vEnsaio})`, 50)
    await medir('peças de uma versão (página seguinte)', `select public.plt_fn_modelo_pecas(${vEnsaio}, 12, 1, 50)`, 50)
    await medir('lista com o id da versão que espera', `select public.plt_fn_modelos_lista(null, 'esperando')`, 150)
    const plano = (await linhas(`explain select * from public.plt_modelo_pecas x where x.versao_id = ${vEnsaio} order by x.numero, x.copia limit 51`))
      .map((r) => r['QUERY PLAN']).join(' / ')
    conferir(/Index/.test(plano) && !/Seq Scan/.test(plano), 'a porta das peças lê pelo índice da versão (sem varrer a tabela)', plano)
  } finally {
    await bd.exec('rollback')
  }
}
