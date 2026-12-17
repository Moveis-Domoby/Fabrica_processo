/**
 * SESSAO-74 · O motor pesa? As portas mais quentes, ANTES e DEPOIS da troca, no
 * mesmo banco local com volume ×100 (5.000 peças no quadro, 600 pedidos no PCP, 300
 * na programação, 100 pessoas, 200 conversas). Mediana de 15 chamadas, como admin
 * e como operador. E o plano da leitura do quadro com a regra (o motor uma vez só).
 *   node supabase/testes/permissoes/desempenho.mjs
 */
import { readFile, readdir } from 'node:fs/promises'
import path from 'node:path'
import { montarBanco, RAIZ } from './montar-banco.mjs'

// SESSAO-81: antes da troca a pessoa nasce pelo nível antigo (a coluna da época); depois, pelo cargo
const PESSOAS_ANTES = `
  insert into public.plt_usuarios (nome, email, cpf, usuario, papel, modulos, senha_padrao, auth_user_id)
    select 'Pessoa x100 ' || g, 'x100.' || g || '@t', lpad((77000000000 + g)::text, 11, '0'), 'x100.' || g, case when g = 1 then 'admin' else 'operador' end, '{fabrica}', false,
           ('00000000-0000-4000-8000-' || lpad(g::text, 12, '0'))::uuid from generate_series(1, 100) g;`
const PESSOAS_DEPOIS = `
  insert into public.plt_usuarios (nome, email, cpf, usuario, cargo_id, senha_padrao, auth_user_id)
    select 'Pessoa x100 ' || g, 'x100.' || g || '@t', lpad((77000000000 + g)::text, 11, '0'), 'x100.' || g,
           (select c.id from public.plt_cargos c where c.tipo = 'cargo' and c.chave = case when g = 1 then 'admin' else 'operador_producao' end), false,
           ('00000000-0000-4000-8000-' || lpad(g::text, 12, '0'))::uuid from generate_series(1, 100) g;`
const VOLUME = (pessoas) => `
  insert into public.clientes (nome, fone, endereco, numero, bairro, cidade, uf, cep)
    select 'Cliente x100 ' || g, '8499' || lpad(g::text, 7, '0'), 'Rua ' || g, '1', 'Centro', 'Natal', 'RN', '59000000' from generate_series(1, 600) g;
  insert into public.pedidos (numero, cliente_id, situacao, origem, data_pedido)
    select 880000 + g, (select min(id) from public.clientes) + g - 1, 'Em aberto', 'webhook', current_date - (g % 30) from generate_series(1, 600) g;
  insert into public.pedido_itens (pedido_id, seq, codigo, descricao, quantidade)
    select p.id, 1, 'X' || (p.numero % 40), 'Móvel x100 ' || (p.numero % 40), 2 from public.pedidos p where p.numero > 880000;
  ${pessoas}
  insert into public.plt_usuario_setores (usuario_id, setor_id)
    select u.id, s.id from public.plt_usuarios u, public.plt_setores s where u.usuario like 'x100.%' and s.codigo in ('montagem', 'secc');
  do $$
  declare v_m bigint := (select id from public.plt_setores where codigo = 'montagem'); v_c bigint;
  begin
    for i in 1..5000 loop
      insert into public.plt_cards (tipo, pedido_id, card_pai_id, item_seq, item_codigo, item_descricao, indice_unidade, total_unidades)
        select 'unidade', p.id, pc.id, 1, 'X1', 'Móvel x100 ' || i, 1, 1
          from public.pedidos p join public.plt_cards pc on pc.pedido_id = p.id and pc.tipo = 'pedido'
         where p.numero = 880000 + 1 + (i % 600) returning id into v_c;
      insert into public.plt_eventos (card_id, tipo, setor_destino_id, origem) values (v_c, 'card_criado', v_m, 'api');
    end loop;
  end $$;
  do $$
  declare v_c bigint; v_u uuid := (select id from public.plt_usuarios where usuario = 'x100.2');
  begin
    for i in 1..200 loop
      insert into public.plt_chat_conversas (tipo, nome, criada_por) values ('canal', 'Grupo x100 ' || i, v_u) returning id into v_c;
      insert into public.plt_chat_participantes (conversa_id, usuario_id, papel)
        select v_c, u.id, case when u.id = v_u then 'administrador' else 'membro' end from public.plt_usuarios u where u.usuario in ('x100.1', 'x100.2', 'x100.3');
    end loop;
  end $$;
  -- o que o Supabase dá ao papel por padrão e o PGlite não dá (igual à bateria
  -- antiga): o esquema auth e a leitura de public, menos plt_usuarios (por coluna)
  grant usage on schema auth to authenticated;
  grant execute on all functions in schema auth to authenticated;
  do $g$ declare t text; begin
    for t in select table_name from information_schema.tables
              where table_schema = 'public' and table_name <> 'plt_usuarios' loop
      execute format('grant select on public.%I to authenticated', t);
    end loop;
  end $g$;
  analyze;
`
const PORTAS = [
  ['o quadro do setor', `select public.plt_fn_quadro_setor((select id from public.plt_setores where codigo = 'montagem'), 50)`],
  ['o PCP', `select public.plt_fn_pcp_quadro()`],
  ['a programação', `select public.plt_fn_programacao_candidatos()`],
  ['o chat (a lista)', `select count(*) from public.plt_fn_chat_conversas_v2('todas', null, null, null, 20, null)`],
  ['a abertura', `select public.plt_fn_abertura(null, true, null)`],
]
const QUEM = { admin: '00000000-0000-4000-8000-000000000001', operador: '00000000-0000-4000-8000-000000000002' }

async function medir(ate, dentro = false) {
  const bd = await montarBanco(ate ? { ate } : {})
  if (ate) {
    // o mesmo volume ANTES da troca (a conversão roda depois, no outro banco)
  }
  await bd.exec(VOLUME(ate ? PESSOAS_ANTES : PESSOAS_DEPOIS))
  // SESSAO-75: as duas pessoas medidas DENTRO de um teste do modo espião (e o teste com
  // gravação própria), para comparar com quem está fora
  if (dentro) await bd.exec(`update public.plt_usuarios set espiao_sessao = '75000000-0000-4000-8000-00000000e5e5' where usuario in ('x100.1', 'x100.2')`)
  const r = {}
  for (const [nome, sql] of PORTAS) {
    for (const [papel, auth] of Object.entries(QUEM)) {
      const portas = (await bd.query(`select p.proname, pg_get_function_arguments(p.oid) as a from pg_proc p where p.proname = $1`, [sql.match(/public\.(\w+)/)[1]])).rows[0]
      const chamada = sql.replace(/public\.(\w+)\(\)/, (m, n) => `public.${n}(${portas.a.split(',').filter(Boolean).map(() => 'default').join(', ')})`).replace(/\(default(, default)*\)/, '()')
      const t = []
      for (let i = 0; i < 16; i += 1) {
        await bd.exec('begin')
        await bd.query("select set_config('request.jwt.claim.sub', $1, true)", [auth])
        await bd.exec('set local role authenticated')
        const ini = performance.now()
        try { await bd.query(chamada) } catch (e) { r[`${nome} · ${papel}`] = `erro: ${e.message}`; await bd.exec('rollback'); break }
        t.push(performance.now() - ini)
        await bd.exec('rollback')
      }
      if (t.length) r[`${nome} · ${papel}`] = t.slice(1).sort((a, b) => a - b)[7]
    }
  }
  let plano = null
  if (!ate) {
    await bd.exec('begin')
    await bd.query("select set_config('request.jwt.claim.sub', $1, true)", [QUEM.operador])
    await bd.exec('set local role authenticated')
    try {
      plano = (await bd.query(`explain (analyze, costs off, timing off) select count(*) from public.plt_cards where setor_atual_id = (select id from public.plt_setores where codigo = 'montagem')`)).rows.map((x) => x['QUERY PLAN']).join('\n')
    } catch (e) {
      // a tabela não abre direto para o navegador: só pelas portas (isso já é a prova)
      plano = `leitura direta recusada (${e.message}): o operador só lê pelas portas`
    }
    await bd.exec('rollback')
  }
  await bd.close()
  return { r, plano }
}
// SESSAO-75: --espiao compara antes e depois do modo espião (fora e dentro de um teste)
const espiao = process.argv.includes('--espiao')
// SESSAO-81: --corte <arquivo> mede o antes de uma atualização qualquer (A/B no mesmo banco)
const corteArg = process.argv.includes('--corte') ? process.argv[process.argv.indexOf('--corte') + 1] : null
const CORTE = corteArg ?? (espiao ? '20261211300000' : '20261211100000_plt_permissoes_motor')
const antes = await medir(CORTE)
console.error('antes:', JSON.stringify(antes.r))
const depois = await medir(null)
const dentro = espiao ? await medir(null, true) : null
console.log(`| Porta · quem chama | Antes (ms) | Depois (ms) | Diferença |${espiao ? ' Dentro de um teste (ms) |' : ''}
|---|---|---|---|${espiao ? '---|' : ''}`)
for (const k of Object.keys(depois.r)) {
  const a = antes.r[k], d = depois.r[k]
  const fmt = (x) => (typeof x === 'number' ? x.toFixed(1) : x)
  console.log(`| ${k} | ${fmt(a)} | ${fmt(d)} | ${typeof a === 'number' && typeof d === 'number' ? `${(((d - a) / a) * 100).toFixed(0)}%` : '—'} |${dentro ? ` ${fmt(dentro.r[k])} |` : ''}`)
}
console.log(`\nO plano da leitura do quadro com a regra (operador, 5.000 peças):\n${depois.plano}`)
process.exit(0)
