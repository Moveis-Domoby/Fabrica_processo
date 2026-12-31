/**
 * SESSAO-89 · Fábrica › Produtos: a forma 3D num arquivo próprio (etapa 1 de 6).
 *
 * Prova, num banco de teste e numa transação desfeita no fim (nada fica):
 *   1. a atualização roda duas vezes por cima da 88 (E-81); a coluna nasce vazia;
 *      as portas da carga do 3D são só da chave de serviço; a do endereço do 3D é
 *      de quem está logado (nunca do visitante); a função da regra do armário tem
 *      execute para quem está logado (E-391);
 *   2. a porta: o pacote COM forma grava o arquivo da forma à parte e a versão
 *      guarda o caminho; SEM forma, nada muda (nenhum arquivo de forma, coluna vazia);
 *   3. a guarda: o conteúdo continua imutável; a forma só entra uma vez, só na
 *      versão da carga inicial que não tinha; nunca sai nem troca;
 *   4. a carga do 3D: põe a forma nos 5 (ou no Armário Multiuso, sem os anexos);
 *      de novo não muda nada; `seco` não grava; a forma trocada de propósito é
 *      recusada pela conferência das medidas; nada aprovado, nenhuma ligação;
 *   5. a versão que vale (a aprovada; sem ela, a mais nova com 3D e a situação), o
 *      `?versao`, a lista (o selo e o filtro "Com 3D"), o detalhe e os produtos do Tiny;
 *   6. quem lê: com "ver modelos" abre; sem, a porta recusa e o armário não mostra;
 *      o visitante nunca; arquivo solto ou do espião, nunca;
 *   7. o ensaio ×100 das portas tocadas.
 */
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { ESQUEMA_STORAGE } from './sessao-69-permissoes.mjs'

const MINHA = '20261223100000_plt_89_forma3d.sql'

export default async function blocoForma3d({ bd, conferir, velocidade, titulo, MIGRATIONS }) {
  const RAIZ = path.resolve(MIGRATIONS, '../..')
  const P = await import(pathToFileURL(path.join(RAIZ, 'supabase/functions/_shared/pacote-do-movel.ts')).href)
  const F = await import(pathToFileURL(path.join(RAIZ, 'supabase/functions/_shared/forma3d.ts')).href)
  const CARGA3D = await import(pathToFileURL(path.join(RAIZ, 'scripts/produtos/carga-3d-inicial.mjs')).href)

  titulo('SESSAO-89 · a atualização reaplica por cima da 88, duas vezes (E-81)')
  await bd.exec(await readFile(path.join(MIGRATIONS, MINHA), 'utf8'))
  await bd.exec(await readFile(path.join(MIGRATIONS, MINHA), 'utf8'))
  conferir(true, 'roda duas vezes seguidas sem erro')

  const um = async (sql) => (await bd.query(sql)).rows[0]
  const linhas = async (sql) => (await bd.query(sql)).rows
  const como = (auth) => bd.exec(`select set_config('request.jwt.claim.sub', '${auth ?? ''}', false)`)
  const logado = async (auth, sql) => {
    await bd.exec('savepoint l89')
    try {
      await como(auth)
      await bd.exec('set local role authenticated')
      const r = await um(sql)
      await bd.exec('reset role')
      await bd.exec('release savepoint l89')
      return r
    } catch (e) {
      await bd.exec('rollback to savepoint l89')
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
    await bd.exec('savepoint t89')
    try {
      await bd.exec(sql)
      await bd.exec('release savepoint t89')
      return null
    } catch (e) {
      await bd.exec('rollback to savepoint t89')
      return e.message
    }
  }
  const j = (o) => `'${JSON.stringify(o).replace(/'/g, "''")}'::jsonb`
  const q = (t) => (t == null ? 'null' : `'${String(t).replace(/'/g, "''")}'`)

  titulo('SESSAO-89 · a estrutura: a coluna, as portas e a função da regra')
  const col = await um(`select count(*)::int as n from information_schema.columns
                         where table_schema = 'public' and table_name = 'plt_modelo_versoes' and column_name = 'forma3d_caminho'`)
  const ck = await um(`select convalidated from pg_constraint where conname = 'plt_modelo_versoes_forma3d_ck'`)
  conferir(col.n === 1 && ck?.convalidated === true, 'a coluna da forma 3D existe na versão, com a regra do caminho validada')
  const portas = await linhas(`
    select p.proname as nome, has_function_privilege('authenticated', p.oid, 'execute') as logado,
           has_function_privilege('anon', p.oid, 'execute') as anonimo, has_function_privilege('service_role', p.oid, 'execute') as servico
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and p.proname in ('plt_fn_modelo_carga3d_versao', 'plt_fn_modelo_carga3d_gravar', 'plt_fn_modelo_forma3d')
     order by 1`)
  const porNome = Object.fromEntries(portas.map((p) => [p.nome, p]))
  conferir(porNome.plt_fn_modelo_carga3d_versao?.servico && !porNome.plt_fn_modelo_carga3d_versao.logado && !porNome.plt_fn_modelo_carga3d_versao.anonimo
           && porNome.plt_fn_modelo_carga3d_gravar?.servico && !porNome.plt_fn_modelo_carga3d_gravar.logado && !porNome.plt_fn_modelo_carga3d_gravar.anonimo,
           'as duas portas da carga do 3D são só da chave de serviço', JSON.stringify(portas))
  conferir(porNome.plt_fn_modelo_forma3d?.logado && !porNome.plt_fn_modelo_forma3d.anonimo,
           'a porta do endereço do 3D é de quem está logado, nunca do visitante')
  const regra = await um(`select has_function_privilege('authenticated', 'plt_privado.fn_forma3d_pode_ler(text)', 'execute') as logado,
                                 has_function_privilege('anon', 'plt_privado.fn_forma3d_pode_ler(text)', 'execute') as anonimo,
                                 has_function_privilege('authenticated', 'plt_privado.fn_modelo_forma3d_vale(bigint)', 'execute') as vale`)
  conferir(regra.logado && !regra.anonimo && !regra.vale,
           'a função da regra do armário executa para quem está logado (E-391); a da versão que vale é privada')

  // a forma de cada um dos 5 (os anexos, na pasta principal) — sem eles, a do exemplo (o Armário Multiuso)
  const exemplo = JSON.parse(await readFile(path.join(RAIZ, 'scripts/produtos/exemplo-pacote-v1.json'), 'utf8'))
  let formas
  try {
    formas = await CARGA3D.lerFormas(process.env.ANEXOS_89 ?? CARGA3D.ANEXOS_PADRAO)
  } catch {
    formas = [{ codigo: '8ed8c55b', forma: exemplo.forma3d }]
  }
  const comAnexos = formas.length === 5
  console.log(`  · formas: ${formas.map((f) => f.codigo).join(', ')} (${comAnexos ? 'os anexos' : 'sem os anexos: a do exemplo'})`)

  await bd.exec('begin')
  try {
    // ------------------------------------------------------------------ o armário de teste
    const armario = new Map()
    let falharReceber = false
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
        if (falharReceber) throw new Error('o banco caiu no meio (simulado)')
        await bd.exec('savepoint r89')
        try {
          const r = (await um(`select public.plt_fn_modelo_receber(${j(linha)}) as r`)).r
          await bd.exec('release savepoint r89')
          return r
        } catch (e) {
          await bd.exec('rollback to savepoint r89')
          throw e
        }
      },
    }
    let falharPor = false
    const portaCarga = {
      versaoDaCarga: async (codigo) => (await um(`select public.plt_fn_modelo_carga3d_versao(${q(codigo)}) as r`)).r,
      subir: porta.subir,
      apagar: porta.apagar,
      async porForma(codigo, caminho) {
        if (falharPor) throw new Error('o banco caiu no meio (simulado)')
        await bd.exec('savepoint c89')
        try {
          const r = (await um(`select public.plt_fn_modelo_carga3d_gravar(${q(codigo)}, ${q(caminho)}) as r`)).r
          await bd.exec('release savepoint c89')
          return r
        } catch (e) {
          await bd.exec('rollback to savepoint c89')
          throw e
        }
      },
    }
    const enviar = (pacote, contexto = { origem: 'factory', chaveId: null }) =>
      P.receberPacote(porta, pacote, new TextEncoder().encode(JSON.stringify(pacote)).length, contexto)

    // os rascunhos da carga inicial (versão 0) dos códigos das formas + o Nicho (para a forma trocada)
    const MEDIDAS = {
      '8ed8c55b': [630, 1890, 424], b4f228fc: [1200, 852, 420], '7fb3774e': [900, 1820, 516],
      '43a814c2': [900, 1820, 516], b74ed331: [600, 621, 400],
    }
    for (const [codigo, [largura, altura, profundidade]] of Object.entries(MEDIDAS)) {
      await enviar({
        formato: 'domoby-movel', versao_formato: 1,
        origem: { programa: 'CARGA INICIAL', versao_programa: '2026.12.16', instalacao: 'carga-inicial' },
        modelo: { codigo, nome: `Rascunho ${codigo}`, linha: 'DOMOBY/Teste 89', versao: 0, alterado_em: '2026-12-16T00:00:00-03:00' },
        medidas_mm: { largura, altura, profundidade }, peso_kg: 20, pecas: [], ferragens: [],
        forma3d: null, ficha_transporte: null, foto_png_base64: null,
      }, { origem: 'carga_inicial', chaveId: null, cargaInicial: true })
    }
    const rasc = await um(`select count(*)::int as n, count(forma3d_caminho)::int as com from public.plt_modelo_versoes where versao = 0`)
    conferir(rasc.n === 5 && rasc.com === 0 && ![...armario.keys()].some((k) => k.startsWith('forma:')),
             'os 5 rascunhos da carga inicial nascem sem forma 3D (sem forma, nenhum arquivo de forma)')

    titulo('SESSAO-89 · a porta: com forma, o arquivo à parte e o caminho na versão; sem forma, nada muda')
    const formasAntes = [...armario.keys()].filter((k) => k.startsWith('forma:')).length
    const semForma = { ...exemplo, forma3d: null, modelo: { ...exemplo.modelo, codigo: 'sem-forma-89', versao: 1 } }
    const rS = await enviar(semForma)
    const vS = await um(`select forma3d_caminho from public.plt_modelo_versoes where codigo_recebido = 'sem-forma-89'`)
    conferir(rS.status === 201 && vS.forma3d_caminho === null && [...armario.keys()].filter((k) => k.startsWith('forma:')).length === formasAntes,
             'pacote sem forma: a coluna fica vazia e nenhum arquivo de forma sobe')
    // a 1ª exportação do FACTORY do Nicho (com a forma do anexo, quando houver)
    const formaNicho = formas.find((f) => f.codigo === 'b74ed331')?.forma
    const comForma = { ...exemplo, modelo: { ...exemplo.modelo, codigo: 'com-forma-89', versao: 1 } }
    const r1 = await enviar(comForma)
    const v1 = await um(`select id, forma3d_caminho, arquivo_caminho from public.plt_modelo_versoes where codigo_recebido = 'com-forma-89' and versao = 1`)
    const bytesForma = armario.get(`forma:${v1.forma3d_caminho}`)
    const lida = bytesForma ? JSON.parse(await P.gunzip(bytesForma)) : null
    conferir(r1.status === 201 && F.CAMINHO_DA_FORMA.test(v1.forma3d_caminho ?? '') && armario.has(`pacote:${v1.arquivo_caminho}`)
             && lida && P.canonico(lida) === P.canonico(exemplo.forma3d),
             `pacote com forma: o pacote inteiro continua no armário e a forma vai num arquivo próprio, compactado (${Math.round((bytesForma?.length ?? 0) / 1024)} KB), com o caminho na versão`,
             v1.forma3d_caminho)
    // a ordem: falhou a linha, o arquivo da forma que subiu agora some (nada órfão)
    const antesFalha = armario.size
    falharReceber = true
    let caiu = false
    try {
      await enviar({ ...comForma, peso_kg: 51, modelo: { ...comForma.modelo, versao: 2 } })
    } catch {
      caiu = true
    }
    falharReceber = false
    conferir(caiu && armario.size === antesFalha, 'a linha falhou no meio: o pacote e a forma que subiram agora foram apagados')
    // a forma quebrada é recusada pela porta (o mesmo validador do visualizador)
    const quebrada = JSON.parse(JSON.stringify(exemplo.forma3d))
    quebrada.itens[0][0] = 9999
    const rQ = await enviar({ ...comForma, forma3d: quebrada, modelo: { ...comForma.modelo, versao: 3 } })
    conferir(rQ.status === 422 && /forma3d\.itens\[0\]\[0\]/.test(rQ.corpo.campo ?? ''), 'a forma quebrada é recusada (422 com o campo)', JSON.stringify(rQ))

    titulo('SESSAO-89 · a guarda: o conteúdo imutável; a forma entra uma vez, só na carga inicial')
    const mexeResumo = await tentar(`update public.plt_modelo_versoes set resumo = '{}'::jsonb where id = ${v1.id}`)
    const tiraForma = await tentar(`update public.plt_modelo_versoes set forma3d_caminho = null where id = ${v1.id}`)
    const trocaForma = await tentar(`update public.plt_modelo_versoes set forma3d_caminho = 'formas/com-forma-89/v1-${'0'.repeat(16)}.json.gz' where id = ${v1.id}`)
    const v0Nicho = (await um(`select id from public.plt_modelo_versoes where codigo_recebido = 'b74ed331' and versao = 0`)).id
    const naoFactory = (await um(`select id from public.plt_modelo_versoes where codigo_recebido = 'sem-forma-89'`)).id
    const porEmFactory = await tentar(`update public.plt_modelo_versoes set forma3d_caminho = 'formas/sem-forma-89/v1-${'a'.repeat(16)}.json.gz' where id = ${naoFactory}`)
    const juntoComOutra = await tentar(`update public.plt_modelo_versoes set forma3d_caminho = 'formas/b74ed331/v0-${'b'.repeat(16)}.json.gz', nome = 'outro' where id = ${v0Nicho}`)
    const apagar = await tentar(`delete from public.plt_modelo_versoes where id = ${v1.id}`)
    conferir(/não muda/.test(mexeResumo ?? '') && /forma 3D de uma versão não muda/.test(tiraForma ?? '')
             && /forma 3D de uma versão não muda/.test(trocaForma ?? '') && /forma 3D de uma versão não muda/.test(porEmFactory ?? '')
             && /não muda/.test(juntoComOutra ?? '') && /não se apaga/.test(apagar ?? ''),
             'a guarda barra: mudar o conteúdo, tirar ou trocar a forma, pôr forma em versão do FACTORY, pôr junto com outra mudança, apagar',
             [mexeResumo, tiraForma, trocaForma, porEmFactory, juntoComOutra, apagar].join(' | '))

    titulo('SESSAO-89 · a carga do 3D: os 5, de novo nada muda, o seco e a forma trocada')
    const impressaoDasVersoes = async () =>
      (await um(`select md5(string_agg(id || ':' || situacao || ':' || coalesce(forma3d_caminho, '-') || ':' || impressao || ':' || modelo_id,
                                       ',' order by id)) as h from public.plt_modelo_versoes`)).h
    const h0 = await impressaoDasVersoes()
    const seco = await CARGA3D.rodarCarga3d(portaCarga, formas, { seco: true })
    conferir(seco.conferidas === formas.length && seco.recusadas.length === 0 && (await impressaoDasVersoes()) === h0,
             `o seco confere ${seco.conferidas} e não grava nada`, JSON.stringify(seco.recusadas))
    // a forma trocada de propósito: a do Armário Multiuso no código do Nicho
    const trocada = await CARGA3D.rodarCarga3d(portaCarga, [{ codigo: 'b74ed331', forma: exemplo.forma3d }])
    conferir(trocada.recusadas.length === 1 && /não batem/.test(trocada.recusadas[0].motivo) && (await impressaoDasVersoes()) === h0,
             'a forma trocada de propósito é recusada pela conferência das medidas (e diz qual)', trocada.recusadas[0]?.motivo)
    const semModelo = await CARGA3D.rodarCarga3d(portaCarga, [{ codigo: 'nao-existe-89', forma: exemplo.forma3d }])
    conferir(/não existe/.test(semModelo.recusadas[0]?.motivo ?? ''), 'código sem modelo é recusado')
    // o caminho falhou no meio: o arquivo que subiu agora some
    const antesC = armario.size
    falharPor = true
    const caiuC = await CARGA3D.rodarCarga3d(portaCarga, [formas[0]])
    falharPor = false
    conferir(caiuC.recusadas.length === 1 && armario.size === antesC, 'a gravação falhou no meio: o arquivo da forma foi apagado (nada órfão)')

    const ligAntes = (await um(`select count(*)::int as n from public.plt_modelo_produtos`)).n
    const c1 = await CARGA3D.rodarCarga3d(portaCarga, formas)
    const depois1 = await linhas(`select codigo_recebido as c, forma3d_caminho as f, situacao from public.plt_modelo_versoes
                                   where versao = 0 order by 1`)
    const com3d = depois1.filter((x) => x.f)
    conferir(c1.gravadas === formas.length && com3d.length === formas.length && com3d.every((x) => armario.has(`forma:${x.f}`))
             && depois1.every((x) => x.situacao === 'rascunho'),
             `a carga põe a forma ${comAnexos ? 'nos 5' : 'no Armário Multiuso'}: o arquivo no armário e o caminho na versão 0 (continuam rascunho)`,
             JSON.stringify(c1.recusadas))
    const h1 = await impressaoDasVersoes()
    const arq1 = armario.size
    const c2 = await CARGA3D.rodarCarga3d(portaCarga, formas)
    conferir(c2.gravadas === 0 && c2.ja_tinham === formas.length && (await impressaoDasVersoes()) === h1 && armario.size === arq1,
             'rodar de novo não muda nada (nem o banco, nem o armário)')
    const aprovadas = (await um(`select count(*)::int as n from public.plt_modelo_versoes where situacao = 'aprovada'`)).n
    const ligDepois = (await um(`select count(*)::int as n from public.plt_modelo_produtos`)).n
    const outras = (await um(`select count(*)::int as n from public.plt_modelo_versoes where versao > 0 and forma3d_caminho is not null
                                and codigo_recebido <> 'com-forma-89'`)).n
    conferir(aprovadas === 0 && ligAntes === ligDepois && outras === 0, 'nada aprovado, nenhuma ligação mudou, nenhuma outra versão tocada')
    const reg = (await um(`select count(*)::int as n from public.plt_logs_atividade where acao = 'modelo_forma3d_carregada'`)).n
    conferir(reg === formas.length, 'cada forma carregada vai para o registro (uma vez só)')

    titulo('SESSAO-89 · a versão que vale, o endereço, a lista, o detalhe e os produtos do Tiny')
    const ADM = '00000000-0000-0000-0000-0000000890a0'
    const VEN = '00000000-0000-0000-0000-0000000890b0'
    const cargo = async (chave) => Number((await um(`select id from public.plt_cargos where tipo = 'cargo' and chave = '${chave}'`)).id)
    const pessoa = async (auth, nome, chave, nivel, n) => {
      await bd.exec(`insert into public.plt_usuarios (nome, email, cpf, usuario, auth_user_id, cargo_id, nivel, senha_padrao)
                     values ('${nome}', '${nome.replace(/\W/g, '').toLowerCase()}@s89.teste', '8999000000${n}',
                             '${nome.replace(/\W/g, '').toLowerCase()}', '${auth}', ${await cargo(chave)}, '${nivel}', false)`)
      await bd.exec(`update public.plt_usuarios set cargo_id = ${await cargo(chave)}, nivel = '${nivel}', permissoes_extra = '{}', permissoes_tiradas = '{}' where auth_user_id = '${auth}'`)
    }
    await pessoa(ADM, 'Admin Modelos 89', 'admin', 'admin', 1)
    await pessoa(VEN, 'Vendedor Sem Modelos 89', 'vendedor', 'administrativo', 2)

    const vale = async (codigo, versao = null) => (await logado(ADM, `select public.plt_fn_modelo_forma3d(${q(codigo)}, ${versao ?? 'null'}) as r`)).r
    const armarioMult = await vale('8ed8c55b')
    conferir(armarioMult.forma3d?.versao === 0 && armarioMult.forma3d.situacao === 'rascunho' && armarioMult.modelo.nome,
             'sem aprovada: vale a mais nova com 3D, com a situação (o rascunho da carga)', JSON.stringify(armarioMult))
    // o FACTORY manda a 1 com forma: ela passa a valer (a mais nova com 3D), esperando aprovação
    await enviar({ ...exemplo, peso_kg: 45.1 })
    const comPendente = await vale('8ed8c55b')
    conferir(comPendente.forma3d?.versao === 1 && comPendente.forma3d.situacao === 'pendente',
             'a versão 1 do FACTORY com forma: vale a mais nova, "esperando aprovação"', JSON.stringify(comPendente.forma3d))
    const mod = Number((await um(`select id from public.plt_modelos where codigo = '8ed8c55b'`)).id)
    const pend = Number((await um(`select versao_pendente_id as v from public.plt_modelos where id = ${mod}`)).v)
    await logado(ADM, `select public.plt_fn_modelo_aprovar(${pend})`)
    await enviar({ ...exemplo, peso_kg: 46.2, modelo: { ...exemplo.modelo, versao: 2 } })
    const comAprovada = await vale('8ed8c55b')
    conferir(comAprovada.forma3d?.versao === 1 && comAprovada.forma3d.situacao === 'aprovada',
             'com a aprovada: vale a aprovada, mesmo com uma mais nova esperando', JSON.stringify(comAprovada.forma3d))
    const pedida = await vale('8ed8c55b', 0)
    const pedidaSem = await vale('sem-forma-89', 1)
    const semNenhuma = await vale('sem-forma-89')
    conferir(pedida.forma3d?.versao === 0 && pedidaSem.versao_existe && pedidaSem.forma3d === null && semNenhuma.forma3d === null
             && semNenhuma.modelo.nome, '?versao abre a versão pedida; sem 3D, a porta devolve o modelo (o nome e a foto) e nenhuma forma')
    const det = (await logado(ADM, `select public.plt_fn_modelo_detalhe(${mod}) as r`)).r
    conferir(det.forma3d?.versao === 1 && det.versoes.filter((v) => v.forma3d).length === 3 && det.aprovada.forma3d && det.pendente.forma3d,
             'o detalhe diz o 3D que vale e o caminho de cada versão (o botão aparece sem leitura a mais)')
    const lista = (await logado(ADM, `select public.plt_fn_modelos_lista(null, 'com_3d') as r`)).r
    const todos = (await logado(ADM, `select public.plt_fn_modelos_lista(null, null) as r`)).r
    conferir(lista.itens.length === formas.length + 1 && lista.itens.every((i) => i.tem_3d)
             && todos.itens.find((i) => i.codigo === 'sem-forma-89')?.tem_3d === false,
             `o filtro "Com 3D" traz só os que têm (${lista.itens.length}) e a lista diz quem tem o selo`)
    await bd.exec(`insert into public.produtos (tiny_id, codigo, descricao, classe, situacao, unidade, raw, tipo_estoque)
      values (8890001, 'S89A', 'Armário Multiuso 89 - Branco', 'F', 'A', 'un', '{}', 'movel'),
             (8890002, 'S89B', 'Móvel sem 3D 89 - Preto', 'F', 'A', 'un', '{}', 'movel') on conflict (tiny_id) do nothing`)
    const semId = Number((await um(`select id from public.plt_modelos where codigo = 'sem-forma-89'`)).id)
    await logado(ADM, `select public.plt_fn_modelo_ligar(${mod}, array[8890001]::bigint[])`)
    await logado(ADM, `select public.plt_fn_modelo_ligar(${semId}, array[8890002]::bigint[])`)
    const prods = (await logado(ADM, `select public.plt_fn_modelos_produtos('89', false) as r`)).r
    const pA = prods.itens.find((i) => i.tiny_id === 8890001)
    const pB = prods.itens.find((i) => i.tiny_id === 8890002)
    conferir(pA?.modelo?.tem_3d === true && pA.modelo.codigo === '8ed8c55b' && pB?.modelo?.tem_3d === false,
             'na aba Produtos do Tiny, o móvel ligado a um modelo com 3D diz que tem (o "Ver em 3D")')

    titulo('SESSAO-89 · quem lê: a permissão, o visitante, o armário e o espião')
    const semPerm = await erroDe(VEN, `select public.plt_fn_modelo_forma3d('8ed8c55b')`)
    conferir(/permissão/.test(semPerm ?? ''), 'sem "ver modelos", a porta do 3D recusa', semPerm)
    const anon = await (async () => {
      await bd.exec('savepoint an89')
      try {
        await bd.exec('set local role anon')
        await bd.exec(`select public.plt_fn_modelo_forma3d('8ed8c55b')`)
        return null
      } catch (e) {
        return e.message
      } finally {
        await bd.exec('rollback to savepoint an89')
        await bd.exec('reset role')
      }
    })()
    conferir(/permission denied|permissão/.test(anon ?? ''), 'o visitante não chama a porta do 3D', anon)

    // o armário: o esquema mínimo da Supabase e a regra desta atualização (só a dela existe neste banco)
    await bd.exec(ESQUEMA_STORAGE)
    await bd.exec(`grant select on storage.objects to anon`)
    await bd.exec(`insert into storage.buckets (id, name, public) values ('plt-modelos', 'plt-modelos', false) on conflict (id) do nothing`)
    await bd.exec(await readFile(path.join(MIGRATIONS, MINHA), 'utf8'))
    const forma1 = (await um(`select forma3d_caminho as f from public.plt_modelo_versoes where codigo_recebido = '8ed8c55b' and versao = 1`)).f
    const solto = `formas/8ed8c55b/v9-${'c'.repeat(16)}.json.gz`
    const pacoteInteiro = (await um(`select arquivo_caminho as a from public.plt_modelo_versoes where codigo_recebido = '8ed8c55b' and versao = 1`)).a
    await bd.exec(`insert into storage.objects (bucket_id, name) values ('plt-modelos', ${q(forma1)}), ('plt-modelos', ${q(solto)}),
                     ('plt-modelos', ${q(pacoteInteiro)})`)
    const lerArmario = async (auth, papel = 'authenticated') => {
      await bd.exec('savepoint s89')
      try {
        await como(auth)
        await bd.exec(`set local role ${papel}`)
        const r = (await linhas(`select name from storage.objects where bucket_id = 'plt-modelos' order by name`)).map((x) => x.name)
        return { nomes: r, erro: null }
      } catch (e) {
        return { nomes: [], erro: e.message }
      } finally {
        await bd.exec('rollback to savepoint s89')
        await bd.exec('reset role')
        await como('')
      }
    }
    const adm = await lerArmario(ADM)
    const ven = await lerArmario(VEN)
    const vis = await lerArmario(null, 'anon')
    conferir(adm.erro === null && adm.nomes.includes(forma1) && !adm.nomes.includes(solto) && !adm.nomes.includes(pacoteInteiro),
             'com "ver modelos": abre o arquivo da forma — nunca o pacote inteiro, nunca um arquivo solto', JSON.stringify(adm))
    conferir(ven.erro === null && ven.nomes.length === 0, 'sem a permissão: nenhum arquivo abre', JSON.stringify(ven))
    conferir(vis.erro === null && vis.nomes.length === 0, 'o visitante sem login nunca lê o arquivo', JSON.stringify(vis))
    // o espião: a versão marcada de um teste não aparece para quem está no real
    const espiao = '00000000-0000-0000-0000-00000089e5e5'
    await bd.exec(`set session_replication_role = replica`)
    await bd.exec(`update public.plt_modelo_versoes set espiao = '${espiao}' where codigo_recebido = '8ed8c55b' and versao = 1`)
    await bd.exec(`set session_replication_role = origin`)
    const admEsp = await lerArmario(ADM)
    const valeEsp = await vale('8ed8c55b', 1)
    const detEsp = (await logado(ADM, `select public.plt_fn_modelo_detalhe(${mod}) as r`)).r
    conferir(!admEsp.nomes.includes(forma1) && valeEsp.forma3d === null && detEsp.forma3d?.versao !== 1
             && !detEsp.versoes.some((v) => v.forma3d === forma1),
             'a forma de uma versão do modo espião não abre fora do teste (o armário, o endereço e o detalhe filtram)')

    titulo('SESSAO-89 · o ensaio ×100 (7.000 modelos, 14.000 versões; 1 em 13 com 3D)')
    await bd.exec(`
      insert into public.plt_modelos (codigo, nome, linha)
        select 'e89-' || lpad(g::text, 5, '0'), 'Modelo de ensaio ' || g, 'DOMOBY/Ensaio' from generate_series(1, 7000) g;
      insert into public.plt_modelo_versoes (modelo_id, codigo_recebido, versao, situacao, origem, nome, linha, impressao,
                                             tamanho_bytes, arquivo_caminho, forma3d_caminho, resumo, recebida_em)
        select m.id, m.codigo, v, case when v = 1 then 'substituida' when m.id % 3 = 0 then 'pendente' else 'aprovada' end,
               'factory', m.nome, m.linha, md5(m.codigo || v) || md5(v || m.codigo), 270000,
               'pacotes/' || m.codigo || '/v' || v || '.json.gz',
               case when m.id % 13 = 0 then 'formas/' || m.codigo || '/v' || v || '-' || substr(md5(m.codigo || v), 1, 16) || '.json.gz' end,
               '{"medidas_mm": {"largura": 1, "altura": 1, "profundidade": 1}}'::jsonb,
               now() - make_interval(mins => (7000 - (m.id % 7000))::int * 10 + (3 - v))
          from public.plt_modelos m cross join generate_series(1, 2) v where m.codigo like 'e89-%';
      analyze public.plt_modelos; analyze public.plt_modelo_versoes;`)
    const medir = async (rotulo, sql, teto) => {
      // SESSAO-102: pelo ajudante (mede de novo até 3 vezes antes de reprovar; o teto é o mesmo)
      await velocidade(`${rotulo} dentro do orçamento do ensaio local (p50 ≤ ${teto} ms)`, async () => {
        const tempos = []
        for (let i = 0; i < 7; i += 1) {
          const t0 = velocidade.agora()
          await logado(ADM, sql)
          tempos.push(velocidade.agora() - t0)
        }
        tempos.sort((a, b) => a - b)
        console.log(`  · ${rotulo}: p50 ${tempos[3].toFixed(1)} ms (máx ${tempos[6].toFixed(1)} ms)`)
        return tempos[3]
      }, (ms) => ms <= teto, { texto: (ms) => `p50 ${ms.toFixed(1)} ms` })
    }
    await medir('lista (1ª página, com o selo 3D)', `select public.plt_fn_modelos_lista(null, null)`, 150)
    await medir('lista (filtro "Com 3D")', `select public.plt_fn_modelos_lista(null, 'com_3d')`, 150)
    const idEnsaio = Number((await um(`select id from public.plt_modelos where codigo = 'e89-01300'`)).id)
    await medir('detalhe (com o 3D que vale)', `select public.plt_fn_modelo_detalhe(${idEnsaio})`, 100)
    await medir('endereço do 3D', `select public.plt_fn_modelo_forma3d('e89-01300')`, 50)
    const plano = (await linhas(`explain select 1 from public.plt_modelo_versoes v where v.forma3d_caminho = 'formas/e89-01300/v2-0000000000000000.json.gz'`))
      .map((r) => r['QUERY PLAN']).join(' / ')
    conferir(/Index/.test(plano), 'a regra do armário acha a versão pelo caminho no índice (sem varrer a tabela)', plano)
  } finally {
    await bd.exec('rollback')
  }
}
