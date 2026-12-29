/**
 * SESSAO-97 · O saldo que não chegava ao Tiny ("Campo quantidade inválido").
 *
 * Prova, sem chamar o Tiny (as respostas do Tiny são montadas aqui), numa
 * transação desfeita no fim:
 *   1. a atualização roda duas vezes; a porta continua só da chave de serviço;
 *   2. os 6 casos de 28/12 (depósito "Fábrica" da loja negativo e a plataforma
 *      acima do total do Tiny) devolvem ENTRADA com a quantidade positiva certa
 *      — Estante 4 nichos → E 5; Cadeira Tiffany → E 2 (números do pedido); os
 *      outros quatro com números ilustrativos no mesmo formato (o pedido não
 *      trouxe os números deles);
 *   3. balanço normal e saída verdadeira continuam iguais à conta de antes;
 *   4. varredura de combinações (loja e fábrica, livres 0/1/3/8, depósitos de
 *      −6 a 6): nenhuma quantidade zero ou negativa sai; o total do Tiny depois
 *      do ajuste fica igual às livres; balanço com alvo positivo e saída
 *      verdadeira são os mesmos de antes; o único caso que muda de tipo além da
 *      entrada nova é o alvo zero (balanço a zero vira entrada/saída da
 *      diferença — o Tiny fica no mesmo número);
 *   5. o aviso "Estoque de peças - teste" vira "Estoque de peças - troca de
 *      etapa": o mesmo id, ligado, o mesmo endereço, eventos e segredo; outro
 *      aviso não muda.
 */
import { readFile } from 'node:fs/promises'
import path from 'node:path'

const MINHA = '20261228100000_plt_97_saldo_tiny_entrada.sql'

export default async function blocoSaldoTiny({ bd, conferir, titulo, MIGRATIONS }) {
  const sql97 = await readFile(path.join(MIGRATIONS, MINHA), 'utf8')
  titulo('SESSAO-97 · a atualização reaplica por cima (os blocos de cima reaplicaram as antigas — E-81)')
  await bd.exec(sql97)
  await bd.exec(sql97)
  conferir(true, 'a atualização roda duas vezes seguidas sem erro')

  const um = async (q) => (await bd.query(q)).rows[0]
  const j = (o) => `'${JSON.stringify(o).replace(/'/g, "''")}'::jsonb`

  const perm = await um(`
    select has_function_privilege('anon', 'public.plt_fn_tiny_estoque_leitura(bigint, integer, jsonb)', 'execute') as anonimo,
           has_function_privilege('authenticated', 'public.plt_fn_tiny_estoque_leitura(bigint, integer, jsonb)', 'execute') as logado,
           (select count(*)::int from pg_proc p join pg_namespace n on n.oid = p.pronamespace
             where n.nspname = 'public' and p.proname = 'plt_fn_tiny_estoque_leitura') as versoes,
           (select prosrc from pg_proc where oid = 'public.plt_fn_tiny_estoque_leitura(bigint, integer, jsonb)'::regprocedure) as corpo`)
  conferir(!perm.anonimo && !perm.logado && perm.versoes === 1 && /v_tipo := 'E'/.test(perm.corpo)
      && /fn_estoque_teto_pecas/.test(perm.corpo) && /fn_estoque_criar_pecas/.test(perm.corpo),
    'a leitura do saldo: uma versão só (mesma assinatura), nem visitante nem usuário logado executam; o teto e o ponto de partida seguem no corpo',
    JSON.stringify({ anonimo: perm.anonimo, logado: perm.logado, versoes: perm.versoes }))

  await bd.exec('begin')
  try {
    // ------------------------------------------------------------------------
    // Montagem: produtos de teste, o id de cada um na LOJA (pela leitura da
    // loja já guardada — A-22) e a fila marcada para ENVIAR.
    // ------------------------------------------------------------------------
    let proximo = 997000
    const montar = async (nome, livres) => {
      const id = proximo++
      const sku = 'S97-' + id
      await bd.exec(`
        insert into public.produtos (tiny_id, codigo, descricao, classe, situacao, estoque_minimo, unidade)
          values (${id}, '${sku}', '${nome.replace(/'/g, "''")}', 'F', 'A', null, 'un');
        insert into public.eventos (tipo, tiny_id, payload)
          values ('estoque_fabrica', ${id + 100000}, ${j({ cnpj: '00000000000247', tipo: 'estoque', dados: { idProduto: id + 100000, sku, saldo: 0 } })});`)
      if (livres > 0) {
        await bd.exec(`select plt_privado.fn_estoque_criar_pecas(${id}, ${livres}, null, 'api', 'TESTE SESSAO-97', '{}'::jsonb)`)
      }
      await bd.exec(`
        insert into public.plt_tiny_estoque_fila (produto_tiny_id, enviar, copiar)
          values (${id}, true, false)
        on conflict (produto_tiny_id) do update set enviar = true, copiar = false, parado_em = null, tentativas = 0`)
      return { id, sku }
    }
    const somarPecas = async (id, n) => {
      if (n > 0) await bd.exec(`select plt_privado.fn_estoque_criar_pecas(${id}, ${n}, null, 'api', 'TESTE SESSAO-97', '{}'::jsonb)`)
      await bd.exec(`update public.plt_tiny_estoque_fila set enviar = true, copiar = false, parado_em = null where produto_tiny_id = ${id}`)
    }
    const livresDe = async (id) => (await um(`select livres from plt_privado.fn_estoque_pecas(${id})`)).livres
    // A resposta falsa do Tiny (produto.obter.estoque da fábrica: saldo somado + depósitos das duas empresas).
    const resposta = (id, sku, depositos) => ({
      retorno: {
        status: 'OK',
        produto: {
          id, codigo: sku, nome: 'Produto ' + sku, unidade: 'un',
          saldo: depositos.reduce((s, d) => s + d[2], 0),
          saldoReservado: 0,
          depositos: depositos.map(([empresa, nome, saldo]) => ({ deposito: { nome, desconsiderar: 'N', saldo, empresa } })),
        },
      },
    })
    const ler = async (p, depositos) =>
      (await um(`select public.plt_fn_tiny_estoque_leitura(${p.id}, 1, ${j(resposta(p.id, p.sku, depositos))}) as r`)).r
    // A conta de ANTES (a que o Tiny recusava) — para provar que o resto não muda.
    const contaAntiga = (dep, livres, total) => {
      const alvo = dep + (livres - total)
      return alvo >= 0 ? { tipo: 'B', quantidade: alvo } : { tipo: 'S', quantidade: total - livres }
    }
    // O que o ajuste faz no total do Tiny (balanço troca o depósito; entrada soma; saída tira).
    const totalDepois = (r, dep, total) =>
      r.tipo === 'B' ? total - dep + Number(r.quantidade)
        : r.tipo === 'E' ? total + Number(r.quantidade) : total - Number(r.quantidade)

    // ------------------------------------------------------------------------
    titulo('SESSAO-97 · os 6 casos de 28/12: entrada com a quantidade positiva certa')
    const casos = [
      // nome, livres, depósito Fábrica da loja, Geral da fábrica, esperado (E n)
      ['Estante 4 nichos semi aberta branca', 0, -7, 2, 5],          // Tiny −5 · loja −7 · livres 0 (o pedido)
      ['Cadeira Tiffany Eames rosa', 8, -3, 9, 2],                   // Tiny 6 · loja −3 · livres 8 (o pedido)
      ['Estante Basic 15 nichos branca', 2, -2, 3, 1],               // ilustrativo, mesmo formato
      ['Estante Basic larga 4 nichos branca', 3, -10, 4, 9],         // ilustrativo
      ['Penteadeira camarim (até o chão) branca', 1, -2, 2, 1],      // ilustrativo
      ['Balcão / cantinho do café Ponta Negra', 4, -5, 6, 3],        // ilustrativo
    ]
    const resultados = []
    for (const [nome, livres, loja, geral, esperado] of casos) {
      const p = await montar(nome, livres)
      const r = await ler(p, [['lojadomoby', 'Fábrica', loja], ['FábricaDomoby', 'Geral', geral]])
      const antiga = contaAntiga(loja, livres, loja + geral)
      resultados.push({ nome, livres, tiny: loja + geral, loja, tipo: r.tipo, qtd: Number(r.quantidade), antes: antiga })
      conferir(
        r.acao === 'ajustar' && r.conta === 'loja' && r.deposito === 'Fábrica' && Number(r.id_produto) === p.id + 100000
          && r.tipo === 'E' && Number(r.quantidade) === esperado
          && r.estoque?.estoque?.tipo === 'E' && Number(r.estoque.estoque.quantidade) === esperado
          && r.estoque.estoque.deposito === 'Fábrica'
          && r.estoque.estoque.observacoes === `Plataforma Domoby: estoque = ${livres}`
          && antiga.tipo === 'S' && antiga.quantidade < 0,
        `${nome}: Tiny ${loja + geral} · depósito Fábrica da loja ${loja} · livres ${livres} → entrada de ${esperado} no depósito Fábrica da loja (antes: saída de ${antiga.quantidade}, recusada pelo Tiny)`,
        JSON.stringify(r),
      )
    }

    // ------------------------------------------------------------------------
    titulo('SESSAO-97 · balanço normal e saída verdadeira: iguais a antes')
    const normal = await montar('TESTE AGENTE balanço normal', 5)
    const rB = await ler(normal, [['lojadomoby', 'Fábrica', 3], ['FábricaDomoby', 'Geral', 0]])
    conferir(rB.tipo === 'B' && Number(rB.quantidade) === 5 && rB.conta === 'loja',
      'balanço normal: depósito Fábrica da loja com 3, livres 5 → balanço de 5 (como antes)', JSON.stringify(rB))
    const saidaFab = await montar('TESTE AGENTE saída na fábrica', 0)
    // sem o depósito da loja → o Geral da fábrica (o mesmo caso da bateria de 30/09)
    const rS1 = await ler(saidaFab, [['FábricaDomoby', 'Geral', -2], ['FábricaDomoby', 'Mostruário', 4]])
    conferir(rS1.tipo === 'S' && Number(rS1.quantidade) === 2 && rS1.deposito === 'Geral',
      'saída verdadeira (Geral −2, Mostruário 4, livres 0): saída de 2 (como antes)', JSON.stringify(rS1))
    const saidaLoja = await montar('TESTE AGENTE saída na loja', 2)
    const rS2 = await ler(saidaLoja, [['lojadomoby', 'Fábrica', 1], ['FábricaDomoby', 'Geral', 4]])
    conferir(rS2.tipo === 'S' && Number(rS2.quantidade) === 3 && rS2.conta === 'loja',
      'saída verdadeira na loja (loja 1, Geral 4, livres 2): saída de 3 (como antes)', JSON.stringify(rS2))
    const fracao = await montar('TESTE AGENTE saldo com fração', 1)
    const rF = await ler(fracao, [['lojadomoby', 'Fábrica', -0.5], ['FábricaDomoby', 'Geral', 1]])
    conferir(rF.tipo === 'E' && Number(rF.quantidade) === 0.5,
      'saldo com fração (loja −0,5, Geral 1, livres 1): entrada de 0,5 — positiva', JSON.stringify(rF))

    // ------------------------------------------------------------------------
    titulo('SESSAO-97 · varredura de combinações: nenhuma quantidade zero ou negativa')
    const vLoja = await montar('TESTE AGENTE varredura loja', 0)
    const vFab = await montar('TESTE AGENTE varredura fábrica', 0)
    let n = 0
    let iguais = 0
    let entradas = 0
    let alvoZero = 0
    const ruins = []
    let livresAtual = 0
    for (const livres of [0, 1, 3, 8]) {
      await somarPecas(vLoja.id, livres - livresAtual)
      await somarPecas(vFab.id, livres - livresAtual)
      livresAtual = livres
      const conferidas = [await livresDe(vLoja.id), await livresDe(vFab.id)]
      if (conferidas.some((x) => x !== livres)) ruins.push({ livres, conferidas })
      const combos = []
      for (let a = -6; a <= 6; a++) for (let b = -6; b <= 6; b++) {
        combos.push({ p: vLoja, deps: [['lojadomoby', 'Fábrica', a], ['FábricaDomoby', 'Geral', b]], dep: a })
        if (b >= -3 && b <= 3) combos.push({ p: vFab, deps: [['FábricaDomoby', 'Geral', a], ['FábricaDomoby', 'Mostruário', b]], dep: a })
      }
      for (const c of combos) {
        const total = c.deps.reduce((s, d) => s + d[2], 0)
        // o "já igual" conclui e tira o produto da fila: volta a pôr antes de cada leitura
        await bd.exec(`insert into public.plt_tiny_estoque_fila (produto_tiny_id, enviar, copiar) values (${c.p.id}, true, false)
                         on conflict (produto_tiny_id) do update set enviar = true, copiar = false, parado_em = null`)
        const r = await ler(c.p, c.deps)
        n++
        if (total === livres) {
          if (!(r.acao === 'nada' && r.motivo === 'ja_igual')) ruins.push({ livres, deps: c.deps, r })
          continue
        }
        const q = Number(r.quantidade)
        const antiga = contaAntiga(c.dep, livres, total)
        const alvo = c.dep + (livres - total)
        const ok = r.acao === 'ajustar' && ['B', 'E', 'S'].includes(r.tipo) && q > 0
          && Number(r.estoque?.estoque?.quantidade) === q && r.estoque.estoque.tipo === r.tipo
          && totalDepois(r, c.dep, total) === livres
        if (!ok) ruins.push({ livres, deps: c.deps, r })
        if (alvo > 0 || (antiga.tipo === 'S' && antiga.quantidade > 0)) {
          if (r.tipo === antiga.tipo && q === antiga.quantidade) iguais++
          else if (alvo !== 0) ruins.push({ mudou: true, livres, deps: c.deps, r, antiga })
          else alvoZero++
        } else if (alvo === 0) {
          alvoZero++
        } else {
          entradas++
          if (r.tipo !== 'E') ruins.push({ esperavaE: true, livres, deps: c.deps, r })
        }
      }
    }
    conferir(ruins.length === 0 && n > 900 && iguais > 0 && entradas > 0,
      `${n} combinações: toda quantidade positiva, o total do Tiny fica igual às livres; ${iguais} iguais à conta de antes, ${entradas} viram entrada (eram saída negativa), ${alvoZero} com alvo zero vão por entrada/saída`,
      JSON.stringify(ruins.slice(0, 5)))

    // ------------------------------------------------------------------------
    titulo('SESSAO-97 · o aviso "Estoque de peças - teste" ganha o nome certo, e só isso muda')
    const aviso = await um(`
      insert into public.plt_webhooks (nome, url, eventos, segredo, ativo)
        values ('Estoque de peças - teste', 'https://exemplo.invalid/estoque-pecas', '{movimentacao_etapa}', 'segredo-de-teste', true)
      returning id, url, eventos, segredo, ativo`)
    const outro = await um(`
      insert into public.plt_webhooks (nome, url, eventos, segredo, ativo)
        values ('Estoque de peças - troca de setor', 'https://exemplo.invalid/estoque-setor', '{movimentacao_setor}', 'outro', true)
      returning id`)
    await bd.exec(sql97)
    await bd.exec(sql97)
    const depois = await um(`select id, nome, url, eventos, segredo, ativo from public.plt_webhooks where id = ${aviso.id}`)
    const outroDepois = await um(`select nome from public.plt_webhooks where id = ${outro.id}`)
    conferir(depois.nome === 'Estoque de peças - troca de etapa' && depois.ativo === true
        && depois.url === aviso.url && JSON.stringify(depois.eventos) === JSON.stringify(aviso.eventos)
        && depois.segredo === aviso.segredo && outroDepois.nome === 'Estoque de peças - troca de setor'
        && (await um(`select count(*)::int as n from public.plt_webhooks where nome = 'Estoque de peças - teste'`)).n === 0,
      'o aviso renomeado: o mesmo id, ligado, o mesmo endereço, eventos e segredo; o "troca de setor" não muda; rodar de novo não faz nada',
      JSON.stringify({ depois: { ...depois, segredo: '(oculto)' }, outroDepois }))
    console.log('  os 6 casos:', JSON.stringify(resultados))
  } finally {
    await bd.exec('rollback')
  }
}
