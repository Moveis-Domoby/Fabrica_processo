/**
 * SESSAO-88 · Fábrica › Produtos: o pacote do móvel, a porta do FACTORY e a
 * ligação com o Tiny.
 *
 * Prova, num banco de teste e numa transação desfeita no fim (nada fica):
 *   1. a atualização roda duas vezes; o escopo `modelos` vale na chave; as três
 *      tabelas são fechadas (nenhum grant para quem está logado), estão no modo
 *      espião e as portas da API são só da chave de serviço;
 *   2. o caminho da porta (o mesmo arquivo da função, com o banco de teste): o
 *      exemplo entra 201 "pendente"; de novo 200 "repetido" sem duplicar; a mesma
 *      versão com outro conteúdo 409; a versão maior entra e a pendente antiga
 *      vira "substituida"; o arquivo vai ao armário ANTES da linha e some se a
 *      linha falhar;
 *   3. a carga inicial: 69 rascunhos; rodada de novo, continua com 69;
 *   4. a tela: aprovar (só a que espera; rascunho não), recusar (motivo
 *      obrigatório; o FACTORY lê o motivo), ligar vários, desligar, unir — e cada
 *      ação no registro; a sugestão pelo nome não liga nada;
 *   5. permissões: sem a permissão as portas recusam; nenhum cargo além do Admin
 *      completo (o "tudo") e do Super admin tem as novas;
 *   6. o limite de envios por minuto;
 *   7. o ensaio ×100 (7.000 modelos, 30.000 versões, 21.400 móveis do Tiny): o
 *      crescimento do banco e o tempo das portas da tela.
 */
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const MINHA = '20261222110000_plt_88_modelos.sql'
const CATALOGO = '20261222100000_plt_88_catalogo.sql'

export default async function blocoModelos({ bd, conferir, velocidade, titulo, MIGRATIONS }) {
  const RAIZ = path.resolve(MIGRATIONS, '../..')
  const P = await import(pathToFileURL(path.join(RAIZ, 'supabase/functions/_shared/pacote-do-movel.ts')).href)
  const CARGA = await import(pathToFileURL(path.join(RAIZ, 'scripts/produtos/carga-inicial-factory.mjs')).href)

  titulo('SESSAO-88 · a atualização reaplica por cima, duas vezes (E-81)')
  await bd.exec(await readFile(path.join(MIGRATIONS, CATALOGO), 'utf8'))
  await bd.exec(await readFile(path.join(MIGRATIONS, MINHA), 'utf8'))
  await bd.exec(await readFile(path.join(MIGRATIONS, MINHA), 'utf8'))
  conferir(true, 'roda duas vezes seguidas sem erro')

  const um = async (sql) => (await bd.query(sql)).rows[0]
  const linhas = async (sql) => (await bd.query(sql)).rows
  const como = (auth) => bd.exec(`select set_config('request.jwt.claim.sub', '${auth ?? ''}', false)`)
  const logado = async (auth, sql) => {
    await bd.exec('savepoint l88')
    try {
      await como(auth)
      await bd.exec('set local role authenticated')
      const r = await um(sql)
      await bd.exec('reset role')
      await bd.exec('release savepoint l88')
      return r
    } catch (e) {
      await bd.exec('rollback to savepoint l88')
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
  const j = (o) => `'${JSON.stringify(o).replace(/'/g, "''")}'::jsonb`
  const q = (t) => (t == null ? 'null' : `'${String(t).replace(/'/g, "''")}'`)

  titulo('SESSAO-88 · a estrutura: o escopo, as tabelas fechadas, o espião e as portas')
  const ck = await um(`select convalidated, pg_get_constraintdef(oid) as def from pg_constraint where conname = 'plt_chaves_api_escopo_ck'`)
  conferir(ck?.convalidated === true && /modelos/.test(ck.def) && /leitura/.test(ck.def) && /escrita/.test(ck.def),
           'a chave da API aceita os escopos leitura, escrita e modelos (a regra validada)', ck?.def)
  const grants = await um(`
    select bool_or(has_table_privilege('authenticated', t, 'select') or has_table_privilege('authenticated', t, 'insert')
                   or has_table_privilege('anon', t, 'select')) as algum
      from unnest(array['public.plt_modelos', 'public.plt_modelo_versoes', 'public.plt_modelo_produtos']) t`)
  conferir(!grants.algum, 'as três tabelas novas são fechadas (só as portas leem e gravam)')
  const rls = await um(`select bool_and(relrowsecurity) as ok from pg_class where relname in ('plt_modelos', 'plt_modelo_versoes', 'plt_modelo_produtos')`)
  conferir(rls.ok, 'RLS ligado nas três')
  const espiao = await linhas(`select tabela, coluna_pai from plt_privado.fn_espiao_tabelas() where tabela like 'plt_modelo%'`)
  const gatilhos = await um(`select count(*)::int as n from pg_trigger where tgname = 'plt_espiao_guarda'
                              and tgrelid in ('public.plt_modelos'::regclass, 'public.plt_modelo_versoes'::regclass, 'public.plt_modelo_produtos'::regclass)`)
  conferir(espiao.length === 3 && gatilhos.n === 3, 'as três estão no modo espião (a marca e o guarda)', JSON.stringify(espiao))
  const api = await linhas(`
    select p.proname as nome, has_function_privilege('authenticated', p.oid, 'execute') as logado,
           has_function_privilege('anon', p.oid, 'execute') as anonimo, has_function_privilege('service_role', p.oid, 'execute') as servico
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and p.proname in ('plt_fn_modelo_conferir', 'plt_fn_modelo_receber', 'plt_fn_modelo_situacao',
                                                   'plt_fn_modelo_api_registrar', 'plt_fn_modelo_api_vez', 'plt_fn_modelos_cobertura')`)
  conferir(api.length === 6 && api.every((p) => !p.logado && !p.anonimo && p.servico),
           'as portas da API e a cobertura são só da chave de serviço', JSON.stringify(api))
  const tela = await linhas(`
    select p.proname as nome, has_function_privilege('authenticated', p.oid, 'execute') as logado,
           has_function_privilege('anon', p.oid, 'execute') as anonimo
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public' and p.proname in ('plt_fn_modelos_lista', 'plt_fn_modelo_detalhe', 'plt_fn_modelo_aprovar',
       'plt_fn_modelo_recusar', 'plt_fn_modelo_ligar', 'plt_fn_modelo_desligar', 'plt_fn_modelo_unir', 'plt_fn_modelos_produtos')`)
  conferir(tela.length === 8 && tela.every((p) => p.logado && !p.anonimo), 'as 8 portas da tela são de quem está logado, nunca do visitante')
  const privadas = await um(`
    select bool_or(has_function_privilege('authenticated', p.oid, 'execute')) as algum
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'plt_privado' and p.proname like 'fn_modelo%'`)
  conferir(!privadas.algum, 'as regras de dentro (projeção, travas, nome normalizado) são privadas')
  const cat = await linhas(`select codigo, nivel, so_super, explicita from plt_privado.fn_catalogo() where codigo like 'produtos.modelos.%' order by codigo`)
  conferir(cat.length === 3 && cat.every((c) => c.nivel === 'admin' && !c.so_super && !c.explicita),
           'as três permissões novas no catálogo, nível Admin, dentro do "tudo" do Admin completo', JSON.stringify(cat))

  await bd.exec('begin')
  try {
    // ------------------------------------------------------------------ a porta do banco de teste
    const armario = new Map()
    let falharReceber = false
    const porta = {
      async conferir(codigo, versao, impressao) {
        return (await um(`select public.plt_fn_modelo_conferir(${q(codigo)}, ${versao}, ${q(impressao)}) as r`)).r
      },
      async subir(a, caminho, bytes) {
        const k = `${a}:${caminho}`
        if (armario.has(k)) return false
        armario.set(k, bytes.length)
        return true
      },
      async apagar(a, caminho) {
        armario.delete(`${a}:${caminho}`)
      },
      async receber(linha) {
        if (falharReceber) throw new Error('o banco caiu no meio (simulado)')
        await bd.exec('savepoint r88')
        try {
          const r = (await um(`select public.plt_fn_modelo_receber(${j(linha)}) as r`)).r
          await bd.exec('release savepoint r88')
          return r
        } catch (e) {
          await bd.exec('rollback to savepoint r88')
          if (/conflito/.test(e.message)) throw new P.ConflitoDeVersao(null)
          throw e
        }
      },
    }
    const enviar = (pacote) =>
      P.receberPacote(porta, pacote, new TextEncoder().encode(JSON.stringify(pacote)).length, { origem: 'factory', chaveId: null })

    const exemplo = JSON.parse(await readFile(path.join(RAIZ, 'scripts/produtos/exemplo-pacote-v1.json'), 'utf8'))
    titulo('SESSAO-88 · a carga inicial: 69 rascunhos, e rodada de novo continua com 69')
    const anexos = process.env.ANEXOS_88 ?? CARGA.ANEXOS_PADRAO
    let pacotes = null
    try {
      pacotes = await CARGA.montarPacotesDaCarga(anexos)
    } catch {
      // a bateria fora da pasta principal (outra mesa): os anexos ficam na pasta principal; sem eles, o bloco
      // usa 69 pacotes sintéticos do mesmo jeito — o PRIMEIRO com o código e o nome do Armário Multiuso do
      // exemplo (8ed8c55b), para o rascunho dele (a versão 0) existir com ou sem os anexos (review r1)
      pacotes = Array.from({ length: 69 }, (_, i) => ({
        formato: 'domoby-movel', versao_formato: 1,
        origem: { programa: 'CARGA INICIAL', versao_programa: '2026.12.16', instalacao: 'carga-inicial' },
        modelo: { codigo: i === 0 ? '8ed8c55b' : `c88${String(i).padStart(5, '0')}`,
                  nome: i === 0 ? 'Armário Multiuso 630x189x38' : `Modelo de teste ${i}`,
                  linha: i === 0 ? 'DOMOBY/Armários Altos' : 'DOMOBY/Teste', versao: 0,
                  alterado_em: '2026-12-16T00:00:00-03:00' },
        medidas_mm: { largura: 800, altura: 850, profundidade: 400 }, peso_kg: 20, pecas: [], ferragens: [],
        forma3d: null, ficha_transporte: null, foto_png_base64: null,
      }))
    }
    const c1 = await CARGA.rodarCarga(porta, pacotes)
    const nCarga = async () => (await um(`select count(*)::int as n, count(*) filter (where situacao = 'rascunho')::int as rascunhos,
                                                 count(distinct modelo_id)::int as modelos
                                            from public.plt_modelo_versoes where origem = 'carga_inicial'`))
    const k1 = await nCarga()
    const c2 = await CARGA.rodarCarga(porta, pacotes)
    const k2 = await nCarga()
    conferir(c1.novos === 69 && c1.recusados.length === 0 && k1.n === 69 && k1.rascunhos === 69 && k1.modelos === 69,
             `a carga cria 69 rascunhos (${pacotes[0].foto_png_base64 ? 'com as fotos dos anexos' : 'pacotes sintéticos — os anexos não estão nesta mesa'})`,
             JSON.stringify([c1, k1]))
    conferir(c2.repetidos === 69 && c2.novos === 0 && k2.n === 69, 'rodada de novo: 69 "repetidos", continua com 69', JSON.stringify([c2, k2]))
    const ligacoesDaCarga = await um(`select count(*)::int as n from public.plt_modelo_produtos`)
    conferir(ligacoesDaCarga.n === 0, 'a carga não liga nenhum produto e não aprova nada')

    titulo('SESSAO-88 · o caminho da porta: 201, repetido, 409, a versão maior e o arquivo antes da linha')
        const r1 = await enviar(exemplo)
    const v1 = await um(`select v.situacao, v.origem, v.arquivo_caminho, v.foto_caminho, pg_column_size(v.resumo) as resumo_bytes,
                                (v.resumo #>> '{pecas,total}')::int as pecas
                           from public.plt_modelo_versoes v where v.codigo_recebido = '8ed8c55b' and v.versao = 1`)
    conferir(r1.status === 201 && r1.corpo.situacao === 'pendente' && v1?.situacao === 'pendente' && v1.pecas === 15,
             'o exemplo (a 1ª exportação do FACTORY, por cima do rascunho da carga) entra com 201 e a versão "pendente" (15 peças no resumo)', JSON.stringify([r1, v1]))
    conferir(armario.has(`pacote:${v1.arquivo_caminho}`) && armario.has(`foto:${v1.foto_caminho}`),
             'o pacote (compactado) e a miniatura estão no armário; a linha guarda só o lugar')
    conferir(v1.resumo_bytes < 4096, `o banco guarda só o resumo (${v1.resumo_bytes} bytes; o pacote tem ${Math.round(JSON.stringify(exemplo).length / 1024)} KB)`)
    const r2 = await enviar(exemplo)
    const n2 = await um(`select count(*)::int as n from public.plt_modelo_versoes where codigo_recebido = '8ed8c55b' and versao > 0`)
    conferir(r2.status === 200 && r2.corpo.repetido === true && n2.n === 1, 'o mesmo corpo de novo: 200 "repetido", nada duplicado', JSON.stringify(r2))
    const reordenado = JSON.parse(JSON.stringify({ ...exemplo, modelo: { ...exemplo.modelo } }))
    const r2b = await enviar({ peso_kg: reordenado.peso_kg, ...reordenado })
    conferir(r2b.status === 200, 'a ordem das chaves não muda a impressão digital (ainda repetido)')
    const outro = { ...exemplo, peso_kg: 50.2 }
    const r3 = await enviar(outro)
    conferir(r3.status === 409 && r3.corpo.ultima_versao === 1, 'a mesma versão com outro conteúdo: 409 com a última versão', JSON.stringify(r3))
    const antes = armario.size
    falharReceber = true
    const v2 = { ...exemplo, peso_kg: 50.2, modelo: { ...exemplo.modelo, versao: 2 } }
    let caiu = false
    try {
      await enviar(v2)
    } catch {
      caiu = true
    }
    falharReceber = false
    conferir(caiu && armario.size === antes, 'a linha falhou no meio: o arquivo que subiu agora foi apagado (nada órfão)')
    const r4 = await enviar(v2)
    const sit = await linhas(`select versao, situacao from public.plt_modelo_versoes where codigo_recebido = '8ed8c55b' and versao > 0 order by versao`)
    conferir(r4.status === 201 && sit.map((s) => `${s.versao}:${s.situacao}`).join(' ') === '1:substituida 2:pendente',
             'a versão maior entra "pendente" e a pendente antiga vira "substituida"', JSON.stringify(sit))
    const r5 = await enviar({ ...exemplo, modelo: { ...exemplo.modelo, versao: 1 }, peso_kg: 60 })
    conferir(r5.status === 409 && r5.corpo.ultima_versao === 2, 'versão menor que a última: 409')
    const r6 = await enviar({ ...exemplo, extra: 1 })
    conferir(r6.status === 422 && r6.corpo.campo === 'extra', 'campo fora do contrato: 422 com o campo', JSON.stringify(r6))
    const r7 = await P.receberPacote(porta, exemplo, 4 * 1024 * 1024 + 1, { origem: 'factory', chaveId: null })
    conferir(r7.status === 413, 'grande demais: 413')
    const mexer = await (async () => {
      await bd.exec('savepoint m88')
      try {
        await bd.exec(`update public.plt_modelo_versoes set resumo = '{}'::jsonb where codigo_recebido = '8ed8c55b'`)
        return null
      } catch (e) {
        return e.message
      } finally {
        await bd.exec('rollback to savepoint m88')
      }
    })()
    const apagar = await (async () => {
      await bd.exec('savepoint a88')
      try {
        await bd.exec(`delete from public.plt_modelo_versoes where codigo_recebido = '8ed8c55b'`)
        return null
      } catch (e) {
        return e.message
      } finally {
        await bd.exec('rollback to savepoint a88')
      }
    })()
    conferir(/não muda/.test(mexer ?? '') && /não se apaga/.test(apagar ?? ''),
             'o conteúdo de uma versão não muda e a versão não se apaga — nem pela chave de serviço (gatilho)', `${mexer} | ${apagar}`)

    titulo('SESSAO-88 · a tela: aprovar, recusar, ligar, desligar, unir — e o registro de cada uma')
    const ADM = '00000000-0000-0000-0000-0000000880a0'
    const VEN = '00000000-0000-0000-0000-0000000880b0'
    const cargo = async (chave) => Number((await um(`select id from public.plt_cargos where tipo = 'cargo' and chave = '${chave}'`)).id)
    const pessoa = async (auth, nome, chave, nivel, n) => {
      await bd.exec(`insert into public.plt_usuarios (nome, email, cpf, usuario, auth_user_id, cargo_id, nivel, senha_padrao)
                     values ('${nome}', '${nome.replace(/\W/g, '').toLowerCase()}@s88.teste', '8899000000${n}',
                             '${nome.replace(/\W/g, '').toLowerCase()}', '${auth}', ${await cargo(chave)}, '${nivel}', false)`)
      await bd.exec(`update public.plt_usuarios set cargo_id = ${await cargo(chave)}, nivel = '${nivel}', permissoes_extra = '{}', permissoes_tiradas = '{}' where auth_user_id = '${auth}'`)
      return (await um(`select id from public.plt_usuarios where auth_user_id = '${auth}'`)).id
    }
    const idAdm = await pessoa(ADM, 'Admin Modelos 88', 'admin', 'admin', 1)
    await pessoa(VEN, 'Vendedor Sem Modelos 88', 'vendedor', 'administrativo', 2)
    await bd.exec(`insert into public.produtos (tiny_id, codigo, descricao, classe, situacao, unidade, raw, tipo_estoque)
      values (8880001, 'S88A', 'Armário Multiuso - Branco', 'F', 'A', 'un', '{}', 'movel'),
             (8880002, 'S88B', 'Armário Multiuso - Preto', 'F', 'A', 'un', '{}', 'movel'),
             (8880003, 'S88C', 'Cadeira Gamer 88 - Azul', 'F', 'A', 'un', '{}', 'movel'),
             (8880004, 'S88D', 'Parafuso 88', 'M', 'A', 'un', '{}', 'insumo')
      on conflict (tiny_id) do nothing`)

    const mod = Number((await um(`select id from public.plt_modelos where codigo = '8ed8c55b'`)).id)
    const lista = await logado(ADM, `select public.plt_fn_modelos_lista(null, 'esperando') as r`)
    conferir(lista.r.esperando >= 1 && lista.r.itens.some((i) => i.id === mod && i.esperando && i.versao === 2),
             'a lista traz o modelo esperando aprovação e, na mesma leitura, quantos esperam', JSON.stringify(lista.r).slice(0, 300))
    const busca = await logado(ADM, `select public.plt_fn_modelos_lista('multiuso', null) as r`)
    conferir(busca.r.itens.some((i) => i.id === mod), 'a busca pelo nome acha o modelo')
    const semPerm = await erroDe(VEN, `select public.plt_fn_modelos_lista(null, null)`)
    const semPerm2 = await erroDe(VEN, `select public.plt_fn_modelo_aprovar(1)`)
    const semPerm3 = await erroDe(VEN, `select public.plt_fn_modelo_ligar(${mod}, array[8880001]::bigint[])`)
    conferir(/permissão/.test(semPerm ?? '') && /permissão/.test(semPerm2 ?? '') && /permissão/.test(semPerm3 ?? ''),
             'sem a permissão, as portas recusam (ver, aprovar, ligar)', `${semPerm} | ${semPerm2} | ${semPerm3}`)
    const anon = await (async () => {
      await bd.exec('savepoint an88')
      try {
        await bd.exec('set local role anon')
        await bd.exec(`select public.plt_fn_modelos_lista(null, null)`)
        return null
      } catch (e) {
        return e.message
      } finally {
        await bd.exec('rollback to savepoint an88')
        await bd.exec('reset role')
      }
    })()
    conferir(/permission denied|permissão/.test(anon ?? ''), 'o visitante sem login não chama as portas', anon)

    const det = await logado(ADM, `select public.plt_fn_modelo_detalhe(${mod}) as r`)
    conferir(det.r.pendente?.versao === 2 && det.r.aprovada === null && det.r.versoes.length === 3,
             'o detalhe, numa leitura: o modelo, as versões, a que espera (com o resumo) e os produtos')
    const pend = det.r.pendente.id
    // aprovar a 2; mandar a 3; comparar
    await logado(ADM, `select public.plt_fn_modelo_aprovar(${pend})`)
    const v3 = { ...exemplo, peso_kg: 52.5, modelo: { ...exemplo.modelo, versao: 3 },
                 pecas: exemplo.pecas.map((p, i) => (i === 0 ? { ...p, comprimento_mm: 1900 } : p)) }
    await enviar(v3)
    const det2 = await logado(ADM, `select public.plt_fn_modelo_detalhe(${mod}) as r`)
    const dif = P.compararResumos(det2.r.aprovada.resumo, det2.r.pendente.resumo)
    conferir(det2.r.aprovada.versao === 2 && det2.r.pendente.versao === 3
             && dif.some((d) => d.campo === 'Peso') && dif.some((d) => d.campo.startsWith('Chapa BRANCO_TX')),
             'a aprovada continua valendo; a comparação da que espera com a aprovada mostra o que mudou (peso e m² de chapa)',
             JSON.stringify(dif))
    const semMotivo = await erroDe(ADM, `select public.plt_fn_modelo_recusar(${det2.r.pendente.id}, '  ')`)
    conferir(/motivo/.test(semMotivo ?? ''), 'recusar sem motivo é recusado', semMotivo)
    await logado(ADM, `select public.plt_fn_modelo_recusar(${det2.r.pendente.id}, 'A lateral está 80 mm maior que o móvel.')`)
    const situacao = (await um(`select public.plt_fn_modelo_situacao('8ed8c55b') as r`)).r
    conferir(situacao.ultima.situacao === 'recusada' && /lateral/.test(situacao.ultima.motivo) && situacao.aprovada.versao === 2,
             'depois de recusar, a consulta do FACTORY devolve o motivo e a aprovada que vale', JSON.stringify(situacao))

    const rasc = await um(`select m.id, m.ultima_versao_id as v from public.plt_modelos m where m.situacao = 'rascunho' order by m.id limit 1`)
    const aprovarRascunho = await erroDe(ADM, `select public.plt_fn_modelo_aprovar(${rasc.v})`)
    conferir(/Rascunho não pode ser aprovado/.test(aprovarRascunho ?? ''), 'rascunho não pode ser aprovado', aprovarRascunho)
    const ligouRascunho = await logado(ADM, `select public.plt_fn_modelo_ligar(${rasc.id}, array[8880003]::bigint[]) as r`)
    conferir(ligouRascunho.r.ligados === 1, 'rascunho pode ser ligado')
    await logado(ADM, `select public.plt_fn_modelo_desligar(${rasc.id}, 8880003)`)

    // a sugestão pelo nome: aparece e não liga nada
    const antesLig = (await um(`select count(*)::int as n from public.plt_modelo_produtos`)).n
    const prods = await logado(ADM, `select public.plt_fn_modelos_produtos('Armário Multiuso', false) as r`)
    const sug = prods.r.itens.find((i) => i.tiny_id === 8880001)
    const depoisLig = (await um(`select count(*)::int as n from public.plt_modelo_produtos`)).n
    conferir(sug?.sugestao?.codigo === '8ed8c55b' && sug.modelo === null && antesLig === depoisLig,
             'a sugestão pelo nome aparece ("Armário Multiuso - Branco" → o modelo) e não liga nada sozinha', JSON.stringify(sug))
    const parecidos = await logado(ADM, `select public.plt_fn_modelos_produtos(null, true, null, null, 10, ${mod}) as r`)
    conferir(parecidos.r.itens.slice(0, 2).every((i) => /Armário Multiuso/.test(i.descricao)),
             '"Ligar produtos" mostra primeiro os mais parecidos com o modelo (as cores)')
    const ligou = await logado(ADM, `select public.plt_fn_modelo_ligar(${mod}, array[8880001, 8880002]::bigint[], true) as r`)
    const deNovo = await logado(ADM, `select public.plt_fn_modelo_ligar(${mod}, array[8880001]::bigint[], true) as r`)
    const insumo = await erroDe(ADM, `select public.plt_fn_modelo_ligar(${mod}, array[8880004]::bigint[])`)
    const outroModelo = await erroDe(ADM, `select public.plt_fn_modelo_ligar(${rasc.id}, array[8880001]::bigint[])`)
    conferir(ligou.r.ligados === 2 && deNovo.r.ligados === 0 && /não é um móvel/.test(insumo ?? '') && /já está ligado/.test(outroModelo ?? ''),
             'liga as duas cores de uma vez; o toque repetido não dobra; insumo não; um produto, um modelo só',
             `${insumo} | ${outroModelo}`)
    const contas = await logado(ADM, `select public.plt_fn_modelos_produtos(null, false) as r`)
    conferir(contas.r.contas.com_modelo >= 2 && contas.r.contas.sem_modelo >= 1, 'a aba Produtos do Tiny conta quantos têm e quantos não têm modelo',
             JSON.stringify(contas.r.contas))
    await logado(ADM, `select public.plt_fn_modelo_desligar(${mod}, 8880002)`)
    const lig = await linhas(`select produto_tiny_id, desligado_em is not null as desligado, desligado_por from public.plt_modelo_produtos
                               where modelo_id = ${mod} order by produto_tiny_id`)
    const contagem = (await um(`select produtos_ligados from public.plt_modelos where id = ${mod}`)).produtos_ligados
    conferir(lig.length === 2 && lig[1].desligado && lig[1].desligado_por === idAdm && contagem === 1,
             'desligar não apaga: guarda quem desfez e quando; a contagem de ligados acompanha')
    const religa = await logado(ADM, `select public.plt_fn_modelo_ligar(${mod}, array[8880002]::bigint[]) as r`)
    conferir(religa.r.ligados === 1, 'o produto desligado pode ser ligado de novo (linha nova)')

    // unir: um código novo para o mesmo móvel
    const novoCodigo = { ...exemplo, modelo: { ...exemplo.modelo, codigo: 'multiuso-novo', versao: 1 } }
    await enviar(novoCodigo)
    const x = Number((await um(`select id from public.plt_modelos where codigo = 'multiuso-novo'`)).id)
    const detX = await logado(ADM, `select public.plt_fn_modelo_detalhe(${x}) as r`)
    const naoUneVelho = (await logado(ADM, `select public.plt_fn_modelo_detalhe(${mod}) as r`)).r.pode_unir
    conferir(detX.r.pode_unir === true && naoUneVelho === false, '"Unir" só aparece na primeira versão de um código novo')
    await logado(ADM, `select public.plt_fn_modelo_unir(${x}, ${mod})`)
    const depoisUnir = await um(`select (select unido_a_id from public.plt_modelos where id = ${x}) as unido,
                                        (select modelo_id from public.plt_modelo_versoes where codigo_recebido = 'multiuso-novo') as dono,
                                        (select situacao from public.plt_modelos where id = ${mod}) as situacao`)
    conferir(Number(depoisUnir.unido) === mod && Number(depoisUnir.dono) === mod && depoisUnir.situacao === 'pendente',
             'unir: a versão passa para o modelo que já existe e o código novo aponta para ele', JSON.stringify(depoisUnir))
    const r8 = await enviar({ ...novoCodigo, peso_kg: 49.9, modelo: { ...novoCodigo.modelo, versao: 2 } })
    const dono2 = await um(`select modelo_id from public.plt_modelo_versoes where codigo_recebido = 'multiuso-novo' and versao = 2`)
    conferir(r8.status === 201 && Number(dono2.modelo_id) === mod, 'o envio seguinte com o código novo cai no modelo unido')
    const naLista = await logado(ADM, `select public.plt_fn_modelos_lista('multiuso-novo', null) as r`)
    conferir(!naLista.r.itens.some((i) => i.id === x), 'o código unido sai da lista (o modelo de destino segue)')

    const reg = await linhas(`select acao, count(*)::int as n from public.plt_logs_atividade
                               where acao in ('modelo_aprovado', 'modelo_recusado', 'modelo_ligado', 'modelo_desligado', 'modelo_unido', 'modelo_recebido')
                               group by acao order by acao`)
    const n = Object.fromEntries(reg.map((r) => [r.acao, r.n]))
    conferir(n.modelo_aprovado >= 1 && n.modelo_recusado >= 1 && n.modelo_ligado >= 3 && n.modelo_desligado >= 2 && n.modelo_unido === 1
             && n.modelo_recebido >= 70, 'cada ação está no registro (aprovar, recusar, ligar, desligar, unir, receber)', JSON.stringify(n))

    titulo('SESSAO-88 · permissões: nenhum cargo existente mudou; só o "tudo" e o Super admin')
    const comAs = await linhas(`select chave, nivel from public.plt_cargos
                                 where tipo = 'cargo' and arquivado_em is null
                                   and (permissoes && array['produtos.modelos.ver', 'produtos.modelos.aprovar', 'produtos.modelos.ligar'])`)
    conferir(comAs.length === 0, 'nenhum cargo recebeu as permissões novas pela lista (só o "tudo" do Admin completo as alcança)', JSON.stringify(comAs))
    const efetivas = await um(`select bool_and(u.permissoes_efetivas @> array['produtos.modelos.ver']) filter (where u.auth_user_id = '${ADM}') as adm,
                                      bool_or(u.permissoes_efetivas && array['produtos.modelos.ver']) filter (where u.auth_user_id = '${VEN}') as ven
                                 from public.plt_usuarios u`)
    conferir(efetivas.adm === true && !efetivas.ven, 'o Admin completo tem as novas; o vendedor não')

    titulo('SESSAO-88 · o limite de envios por minuto e o registro da chamada')
    await bd.exec(`insert into public.plt_chaves_api (nome, hash, prefixo, escopo) values ('FACTORY teste 88', repeat('a', 64), 'pltk_teste', 'modelos')`)
    const chave = Number((await um(`select id from public.plt_chaves_api where nome = 'FACTORY teste 88'`)).id)
    for (let i = 0; i < 19; i += 1) {
      await bd.exec(`select public.plt_fn_modelo_api_registrar(${chave}, 'FACTORY teste 88', 'POST', '8ed8c55b', ${i}, 201, 'pendente')`)
    }
    const vez19 = (await um(`select public.plt_fn_modelo_api_vez(${chave}) as s`)).s
    await bd.exec(`select public.plt_fn_modelo_api_registrar(${chave}, 'FACTORY teste 88', 'POST', '8ed8c55b', 20, 201, 'pendente')`)
    const vez20 = (await um(`select public.plt_fn_modelo_api_vez(${chave}) as s`)).s
    const corpoNoRegistro = await um(`select bool_or(contexto ? 'pecas' or contexto ? 'forma3d' or length(contexto::text) > 600) as tem
                                        from public.plt_logs_atividade where acao in ('modelo_api', 'modelo_recebido')`)
    conferir(vez19 === 0 && vez20 >= 1 && vez20 <= 60 && !corpoNoRegistro.tem,
             `19 envios passam; o 20º fecha o minuto (espere ${vez20} s); o corpo do pacote nunca vai ao registro`)

    titulo('SESSAO-88 · o ensaio ×100 (7.000 modelos, 30.000 versões, 21.400 móveis do Tiny)')
    const tam0 = (await um(`select (pg_total_relation_size('public.plt_modelos') + pg_total_relation_size('public.plt_modelo_versoes')
                                    + pg_total_relation_size('public.plt_modelo_produtos'))::bigint as b`)).b
    const resumo = JSON.stringify(P.resumirPacote(exemplo)).replace(/'/g, "''")
    // os nomes do ensaio: os 69 do catálogo, cada um 100 vezes (famílias de nomes parecidos — o pior caso da sugestão)
    const nomes = pacotes.map((p) => p.modelo.nome.replace(/'/g, "''"))
    await bd.exec(`
      insert into public.plt_modelos (codigo, nome, linha)
        select 'e88-' || lpad(g::text, 5, '0'), (array['${nomes.join("','")}'])[1 + g % ${nomes.length}] || ' ' || g, 'DOMOBY/Ensaio'
          from generate_series(1, 7000) g;
      insert into public.plt_modelo_versoes (modelo_id, codigo_recebido, versao, situacao, origem, nome, linha, impressao,
                                             tamanho_bytes, arquivo_caminho, foto_caminho, resumo, recebida_em)
        select m.id, m.codigo, v, case when v < 4 then 'substituida' when m.id % 3 = 0 then 'pendente' else 'aprovada' end,
               'factory', m.nome, m.linha, md5(m.codigo || v) || md5(v || m.codigo), 270000,
               'pacotes/' || m.codigo || '/v' || v || '.json.gz', 'modelos/' || m.codigo || '/v' || v || '.png', '${resumo}'::jsonb,
               now() - make_interval(mins => (7000 - (m.id % 7000))::int * 10 + (5 - v))
          from public.plt_modelos m cross join generate_series(1, 4) v where m.codigo like 'e88-%'
          union all
        select m.id, m.codigo, 5, 'pendente', 'factory', m.nome, m.linha, md5(m.codigo || 'x') || md5('x' || m.codigo), 270000,
               'pacotes/' || m.codigo || '/v5.json.gz', null, '${resumo}'::jsonb, now()
          from public.plt_modelos m where m.codigo like 'e88-%' and m.id % 3 = 1;
      insert into public.produtos (tiny_id, codigo, descricao, classe, situacao, unidade, raw, tipo_estoque)
        select 88900000 + g, 'E88' || g, (array['${nomes.join("','")}'])[1 + g % ${nomes.length}] || ' ' || (g % 100) || ' - ' || (array['Branco', 'Preto', 'Freijó'])[1 + g % 3],
               'F', 'A', 'un', '{}', 'movel'
          from generate_series(1, 21400) g on conflict (tiny_id) do nothing;`)
    const vol = await um(`select (select count(*) from public.plt_modelos)::int as modelos, (select count(*) from public.plt_modelo_versoes)::int as versoes`)
    await bd.exec('analyze public.plt_modelos; analyze public.plt_modelo_versoes; analyze public.plt_modelo_produtos; analyze public.produtos')
    const tam1 = (await um(`select (pg_total_relation_size('public.plt_modelos') + pg_total_relation_size('public.plt_modelo_versoes')
                                    + pg_total_relation_size('public.plt_modelo_produtos'))::bigint as b`)).b
    const mb = (Number(tam1) - Number(tam0)) / 1024 / 1024
    // no banco real, o resumo de cada versão é o do pacote (~400 bytes) — o mesmo daqui
    conferir(vol.modelos >= 7000 && vol.versoes >= 30000 && mb / 100 < 5,
             `com ${vol.modelos} modelos e ${vol.versoes} versões (×100), as três tabelas crescem ${mb.toFixed(1)} MB — no tamanho real (÷100) ${(mb / 100).toFixed(2)} MB, abaixo da meta de 5 MB`)
    console.log(`  · ensaio ×100: ${mb.toFixed(2)} MB (${Math.round((Number(tam1) - Number(tam0)) / vol.versoes)} bytes por versão, com os índices)`)

    // SESSAO-102: pelo ajudante (mede de novo até 3 vezes antes de reprovar; o teto é o mesmo)
    const medir = async (rotulo, sql, teto) => {
      let melhor = Infinity
      await velocidade(`${rotulo} dentro do orçamento do ensaio local (p50 ≤ ${teto} ms)`, async () => {
        const tempos = []
        for (let i = 0; i < 7; i += 1) {
          const t0 = velocidade.agora()
          await logado(ADM, sql)
          tempos.push(velocidade.agora() - t0)
        }
        tempos.sort((a, b) => a - b)
        const p50 = tempos[3]
        console.log(`  · ${rotulo}: p50 ${p50.toFixed(1)} ms (máx ${tempos[6].toFixed(1)} ms)`)
        melhor = Math.min(melhor, p50)
        return p50
      }, (ms) => ms <= teto, { texto: (ms) => `p50 ${ms.toFixed(1)} ms` })
      return melhor
    }
    const pag1 = await logado(ADM, `select public.plt_fn_modelos_lista(null, null) as r`)
    conferir(pag1.r.itens.length === 50 && pag1.r.proximo, 'a lista vem em páginas de 50, com o cursor da próxima')
    const pag2 = await logado(ADM, `select public.plt_fn_modelos_lista(null, null, '${pag1.r.proximo.em}', ${pag1.r.proximo.id}) as r`)
    conferir(pag2.r.itens.length === 50 && !pag2.r.itens.some((i) => pag1.r.itens.some((k) => k.id === i.id)),
             '"Ver mais" traz a próxima página, sem repetir')
    await medir('lista (1ª página)', `select public.plt_fn_modelos_lista(null, null)`, 150)
    await medir('lista (esperando aprovação)', `select public.plt_fn_modelos_lista(null, 'esperando')`, 150)
    await medir('lista (busca pelo nome)', `select public.plt_fn_modelos_lista('estante 4 nichos', null)`, 150)
    await medir('lista (página seguinte)', `select public.plt_fn_modelos_lista(null, null, '${pag1.r.proximo.em}', ${pag1.r.proximo.id})`, 150)
    const idEnsaio = Number((await um(`select id from public.plt_modelos where codigo = 'e88-04000'`)).id)
    await medir('detalhe', `select public.plt_fn_modelo_detalhe(${idEnsaio})`, 100)
    await medir('produtos do Tiny (1ª página, com a sugestão e as contas)', `select public.plt_fn_modelos_produtos(null, false)`, 300)
    await medir('produtos do Tiny (sem modelo, busca)', `select public.plt_fn_modelos_produtos('balcão', true)`, 300)
    const plano = (await linhas(`explain select x.id from public.plt_modelos x where x.unido_a_id is null and x.versao_pendente_id is not null
                                   order by x.chegou_em desc, x.id desc limit 51`)).map((r) => r['QUERY PLAN']).join(' / ')
    conferir(/Index/.test(plano), 'a lista "esperando aprovação" usa o índice (sem varrer a tabela)', plano)
  } finally {
    await bd.exec('rollback')
  }
}
