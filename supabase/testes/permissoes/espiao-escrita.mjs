/**
 * SESSAO-76 · A VARREDURA DE ESCRITA DO MODO ESPIÃO (banco local, sem tocar em Supabase nenhum)
 *
 *   node supabase/testes/permissoes/espiao-escrita.mjs              (também roda em npm run test:banco)
 *   node supabase/testes/permissoes/espiao-escrita.mjs --sem-correcao  roda SEM as atualizações da
 *        SESSAO-76 (a prova da prova: tem que FALHAR)
 *
 * Como a varredura de leitura da SESSAO-75, mas para gravar:
 *  1 · DE DENTRO, COM OS IDS REAIS: o dono, dentro de um teste, chama TODA porta que
 *      grava (as voláteis que quem está logado executa), com os ids reais da fábrica de
 *      mentira. Depois de cada chamada, a impressão de TODAS as tabelas (contagem e o
 *      conteúdo, só as linhas reais) tem que ser a mesma de antes. Nada sai (os sinais
 *      ao vivo também são contados).
 *  2 · DE FORA, COM OS IDS DO TESTE: um admin e o dono (fora do teste) chamam as mesmas
 *      portas com os ids do teste: nenhuma linha do teste muda.
 *  3 · OS NÚMEROS DO ESTOQUE: iguais com e sem um teste aberto (os três gatilhos por
 *      comando e o recontar pulam a peça do teste).
 *  4 · OS SINAIS AO VIVO, um por um: de dentro do teste nada sai; de fora, sai.
 *  5 · O GUARDA: toda porta que grava tabela sem marca diz o que faz dentro do teste
 *      (recusa, não grava, ou pode — com o motivo); a dívida do espião não volta.
 */
import { readFile, readdir } from 'node:fs/promises'
import path from 'node:path'
import { montarBanco, RAIZ, renovar } from './montar-banco.mjs'
import { RETRATO, login } from './retrato.mjs'
import { montarCenario } from './cenarios.mjs'
import { RECUSA_DENTRO, IGNORA_DENTRO, PODE_DENTRO } from '../../../scripts/permissoes/espiao-filtro.mjs'

const PRIMEIRA = '20261211100000_plt_permissoes_motor'
const DA_SESSAO_76 = ['20261211360000_plt_espiao_estoque.sql', '20261211370000_plt_espiao_portas_escrita.sql', '20261211380000_plt_espiao_so_o_real.sql']
const SEM_CORRECAO = process.argv.includes('--sem-correcao')
let falhas = 0
let provas = 0
const conferir = (ok, oque, detalhe = '') => {
  provas += 1
  if (ok) console.log(`  \x1b[32m✔\x1b[0m ${oque}`)
  else {
    falhas += 1
    console.log(`  \x1b[31m✘\x1b[0m ${oque}${detalhe ? ` — ${detalhe}` : ''}`)
  }
}
const titulo = (t) => console.log(`\n\x1b[1m== ${t} ==\x1b[0m`)

// ------------------------------------------------------------- o banco (como o espiao.mjs)
let bd = await montarBanco({ ate: PRIMEIRA })
for (const r of RETRATO) {
  const n = RETRATO.indexOf(r)
  await bd.query(
    `insert into public.plt_usuarios (id, auth_user_id, nome, email, cpf, usuario, papel, super_admin, modulos, conta_tablet, pode_auxiliar, ativo, senha_padrao)
     values ($1, $2, $12, $4, $5, $3, $6, $7, $8, $9, $10, $11, false)`,
    [r.id, login(r.usuario), r.usuario, `${r.usuario}@retrato.teste`, r.conta_tablet ? null : `760000000${String(n).padStart(2, '0')}`, r.papel, r.super_admin, r.modulos, r.conta_tablet, r.pode_auxiliar, r.ativo, r.nome ?? r.usuario])
  for (const s of r.setores)
    await bd.query(`insert into public.plt_usuario_setores (usuario_id, setor_id, lider_do_setor) select $1, id, $3 from public.plt_setores where codigo = $2`, [r.id, s.codigo, s.gestor])
}
const migr = (await readdir(path.join(RAIZ, 'supabase/migrations'))).filter((f) => f.endsWith('.sql')).sort()
for (const a of migr.filter((f) => f >= PRIMEIRA)) {
  if (SEM_CORRECAO && DA_SESSAO_76.includes(a)) continue
  await bd.exec(await readFile(path.join(RAIZ, 'supabase/migrations', a), 'utf8'))
}
if (SEM_CORRECAO) console.log('\x1b[33m(SEM as atualizações da SESSAO-76: esta rodada TEM que falhar)\x1b[0m')
bd = await renovar(bd)
const linhas = async (sql, p) => (await bd.query(sql, p)).rows
const um = async (sql, p) => (await linhas(sql, p))[0]
const como = (auth) => bd.query("select set_config('request.jwt.claim.sub', $1, false)", [auth ?? ''])

await bd.exec('begin')
const C = await montarCenario(bd, { um, linhas, como, login })
const ids = Object.fromEntries(RETRATO.map((r) => [r.usuario, r.id]))
await bd.exec(`do $g$ declare t text; begin
  for t in select tabela from plt_privado.fn_espiao_tabelas() where tabela not in ('plt_eventos', 'plt_logs_atividade') loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
  grant select, insert on public.plt_eventos, public.plt_logs_atividade to authenticated;
end $g$;
insert into public.plt_chat_participantes (conversa_id, usuario_id, papel) values (${C.conversa}, '${ids.wallace}', 'membro');`)
const DONO = login('wallace'), FORA = login('guilherme')

// mais coisa real (pelo sistema): sugestão, aviso, anexo, mensagem do card
const seguro = async (sql) => {
  await bd.exec('savepoint r')
  try {
    const r = await um(sql)
    await bd.exec('release savepoint r')
    return r
  } catch (e) {
    await bd.exec('rollback to savepoint r; release savepoint r')
    console.log(`     (montagem do real: ${e.message})`)
    return null
  }
}
const real = {}
real.sugestao = (await seguro(`insert into public.plt_sugestoes (autor_id, tipo, texto, nivel, anexos) values ('${C.id.opSecc}', 'melhoria', 'Sugestão real 76: um texto comprido o bastante para valer', 3, '[{"caminho": "x"}]') returning id::int`))?.id
real.aviso = (await seguro(`insert into public.plt_notificacoes (destinatario_id, tipo, titulo, corpo, card_id) values ('${ids.wallace}', 'teste', 'Aviso real 76', 'real', ${C.peca.montagem}) returning id::int`))?.id
real.anexo = (await seguro(`insert into public.plt_anexos (card_id, tipo, caminho, nome_arquivo, mime, tamanho, enviado_por) values (${C.peca.montagem}, 'foto', '${C.peca.montagem}/real76.jpg', 'real.jpg', 'image/jpeg', 10, '${C.id.opMontagem}') returning id::int`))?.id
await como(C.gente.opMontagem)
await seguro(`select public.plt_fn_card_comentar(${C.peca.montagem}, 'comentário real 76')`)
await como('')
real.mensagemCard = (await um(`select max(evento_id)::int as id from public.plt_card_mensagens where card_id = ${C.peca.montagem}`))?.id

async function tentar(auth, sql, papel = 'authenticated') {
  await bd.exec('savepoint t')
  try {
    await como(auth)
    if (papel) await bd.exec(`set local role ${papel}`)
    const r = await bd.query(sql)
    await bd.exec('reset role')
    await bd.exec('release savepoint t')
    return { ok: true, linhas: r.rows }
  } catch (e) {
    await bd.exec('rollback to savepoint t; release savepoint t')
    return { ok: false, message: e.message }
  } finally {
    await bd.exec('reset role')
    await como('')
  }
}

// ------------------------------------------------------------- o teste e o que nasce nele
const T = (await tentar(DONO, `select public.plt_fn_espiao_abrir() as t`)).linhas[0].t
const t = {}
const gravar = async (sql, papel) => {
  const r = await tentar(DONO, sql, papel)
  if (!r.ok) console.log(`     (montagem do teste: ${r.message})`)
  return r.linhas?.[0] ?? {}
}
await gravar(`select public.plt_fn_avulso_criar('Card do teste 76') as r`)
t.card = (await um(`select id::int from public.plt_cards where titulo = 'Card do teste 76'`))?.id
t.copia = (await gravar(`select public.plt_fn_espiao_copiar(${C.peca.montagem}) as ids`)).ids?.[0]
await gravar(`select public.plt_fn_chat_criar_grupo('Grupo do teste 76', array['${ids.augusto}']::uuid[], null, 'privado', false, false) as r`)
t.conversa = (await um(`select id::int from public.plt_chat_conversas where nome = 'Grupo do teste 76'`))?.id
await gravar(`select public.plt_fn_chat_enviar(${t.conversa}, 'oi do teste 76')`)
t.mensagem = (await um(`select max(id)::int as id from public.plt_chat_mensagens where conversa_id = ${t.conversa}`))?.id
t.meta = (await gravar(`insert into public.plt_metas (titulo, indicador, periodo, alvo, setor_id, criada_por_id) values ('Meta do teste 76', 'unidades', 'diaria', 5, ${C.setor.montagem}, '${ids.wallace}') returning id::int`)).id
t.tarefa = (await gravar(`insert into public.plt_tarefas (titulo, setor_id, responsavel_id, criada_por_id) values ('Tarefa do teste 76', ${C.setor.montagem}, '${ids.wallace}', '${ids.wallace}') returning id::int`)).id
t.lista = (await gravar(`insert into public.listas_disparo (nome) values ('Lista do teste 76') returning id`)).id
t.membro = (await gravar(`insert into public.listas_disparo_membros (lista_id, telefone, nome_cliente) values ('${t.lista}', '84999990076', 'Cliente do teste 76') returning id`)).id
t.sugestao = (await gravar(`insert into public.plt_sugestoes (autor_id, tipo, texto, nivel, anexos) values ('${ids.wallace}', 'melhoria', 'Sugestão do teste 76: um texto comprido o bastante', 3, '[{"caminho": "x"}]') returning id::int`, '')).id
await gravar(`select public.plt_fn_card_comentar(${t.card}, 'comentário do teste 76')`)
t.mensagemCard = (await um(`select max(evento_id)::int as id from public.plt_card_mensagens where card_id = ${t.card ?? 0}`))?.id
t.parada = (await gravar(`insert into public.plt_paradas_avulsas (data_entrega, caminhao_id, rota, titulo, endereco, criada_por) values ((now() at time zone 'America/Fortaleza')::date, ${C.caminhao}, 1, 'Parada do teste 76', 'Rua do Teste', '${ids.wallace}') returning id::int`, '')).id
t.aviso = (await gravar(`insert into public.plt_notificacoes (destinatario_id, tipo, titulo, corpo) values ('${ids.wallace}', 'teste', 'Aviso do teste 76', 'teste') returning id::int`, '')).id
const faltou = Object.entries(t).filter(([, v]) => v == null).map(([k]) => k)
conferir(faltou.length === 0, `o teste tem de tudo um pouco (card, cópia, grupo, mensagem, meta, tarefa, lista, cliente, sugestão, parada, aviso)`, faltou.join(', '))

// ------------------------------------------------------------- a impressão das tabelas
const MARCADAS = (await linhas(`select tabela from plt_privado.fn_espiao_tabelas()`)).map((x) => x.tabela)
const TABELAS = (await linhas(`select n.nspname as esquema, c.relname as tabela from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where c.relkind in ('r', 'p') and not c.relispartition and n.nspname in ('public', 'plt_privado', 'storage', 'realtime', 'auth') order by 1, 2`))
const impressao = (filtroMarcada, soMarcadas) => TABELAS
  .filter((x) => !soMarcadas || (x.esquema === 'public' && MARCADAS.includes(x.tabela)))
  .map((x) => {
    const marcada = x.esquema === 'public' && MARCADAS.includes(x.tabela)
    return `select '${x.esquema}.${x.tabela}' as t, count(*)::int as n, md5(coalesce(string_agg(x::text, '|' order by x::text), '')) as h
      from ${x.esquema}.${x.tabela} x${marcada ? ` where ${filtroMarcada}` : ''}`
  }).join('\nunion all\n')
const SQL_REAL = impressao('x.espiao is null', false)
const SQL_TESTE = impressao(`x.espiao = '${T}'`, true)
const tirar = async (sql) => Object.fromEntries((await linhas(sql)).map((r) => [r.t, `${r.n}:${r.h}`]))
const diferencas = (a, b) => Object.keys(a).filter((k) => a[k] !== b[k])

// ------------------------------------------------------------- as portas que gravam
const PORTAS = await linhas(`select p.proname as nome, coalesce(p.proargnames, '{}') as nomes, p.proretset as conjunto,
    array(select format_type(x, null) from unnest(p.proargtypes) with ordinality y (x, i) order by i) as tipos
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public' and p.prokind = 'f' and p.provolatile = 'v' and p.prorettype <> 'trigger'::regtype
    and has_function_privilege('authenticated', p.oid, 'execute') and p.proname not like 'plt_fn_espiao_%' order by 1`)
const lit = (v, tipo) => (v == null ? `null::${tipo}` : `'${v}'::${tipo}`)
/** O id de cada coisa, pelo nome do argumento (e, no p_id, pelo nome da porta). */
const IDS = (x) => ({
  p_card_id: x.card, p_card_pedido_id: x.card, p_peca_card_id: x.card, p_peca_id: x.card, p_peca_a: x.card, p_peca_b: x.card,
  p_conversa_id: x.conversa, p_mensagem_id: x.mensagem, p_resposta_a: x.mensagem, p_ate_id: x.mensagem,
  p_meta_id: x.meta, p_tarefa_id: x.tarefa, p_lista_id: x.lista, p_membro_id: x.membro, p_sugestao_id: x.sugestao,
  p_anexo_id: x.anexo, p_evento_id: x.mensagemCard, p_notificacao_id: x.aviso,
})
const idPorPorta = (porta, x) => (/tarefa/.test(porta) ? x.tarefa : /meta/.test(porta) ? x.meta : /sugest/.test(porta) ? x.sugestao
  : /parada/.test(porta) ? x.parada : /notifica|aviso_lido|sino/.test(porta) ? x.aviso : /anexo/.test(porta) ? x.anexo
  : /card_mensagem|mensagem_card/.test(porta) ? x.mensagemCard : /chat/.test(porta) ? x.mensagem : x.card)
const argumentos = (f, x) => f.tipos.map((tipo, i) => {
  const nome = f.nomes[i] ?? ''
  if (nome === 'p_id') return lit(idPorPorta(f.nome, x), tipo)
  if (/\[\]$/.test(tipo) && /card|peca|pecas|entregues|origens|conversas/.test(nome)) {
    const v = /conversa/.test(nome) ? x.conversa : x.card
    return v == null ? `null::${tipo}` : `array[${v}]::${tipo}`
  }
  const v = IDS(x)[nome]
  if (v != null) return lit(v, tipo)
  const comum = C.arg(f.nome, nome, tipo)
  if (comum != null) return `${comum}::${tipo}`
  // o resto com um valor que passa da primeira conferência (nome, texto, quantidade, liga/desliga)
  if (tipo === 'text' && /nome|titulo|texto|descricao|observacao|motivo/.test(nome)) return `'Varredura de escrita 76'::text`
  if (tipo === 'boolean') return 'true::boolean'
  if (/^(integer|smallint)$/.test(tipo) && /quantidade|semanas|dias|top_x|minimo|corte|limite|tamanho/.test(nome)) return `2::${tipo}`
  return `null::${tipo}`
}).join(', ')
const chamada = (f, x) => (f.conjunto ? `select count(*) from public.${f.nome}(${argumentos(f, x)})` : `select public.${f.nome}(${argumentos(f, x)}) is null`)

/** Chama cada porta como `auth`, compara a impressão `sql` antes e depois e desfaz. */
async function varrer(auth, x, sql) {
  const base = await tirar(sql)
  const mexeu = []
  let ok = 0
  for (const f of PORTAS) {
    await bd.exec('savepoint v')
    let r
    try {
      r = await tentar(auth, chamada(f, x))
      if (r.ok) ok += 1
      else if (process.argv.includes('--erros')) console.log(`       ${f.nome}: ${r.message.slice(0, 110)}`)
      const dif = diferencas(base, await tirar(sql))
      if (dif.length) mexeu.push(`${f.nome} → ${dif.join(', ')}${r.ok ? '' : ` (deu erro: ${r.message.slice(0, 60)})`}`)
    } finally {
      await bd.exec('rollback to savepoint v; release savepoint v')
    }
  }
  return { mexeu, ok }
}

const realDe = { card: C.peca.montagem, conversa: C.conversa, mensagem: C.mensagem, meta: C.meta, tarefa: C.tarefa, lista: C.lista, membro: C.membro,
  sugestao: real.sugestao, anexo: real.anexo, mensagemCard: real.mensagemCard, parada: C.parada, aviso: real.aviso }
const doTeste = { card: t.card, conversa: t.conversa, mensagem: t.mensagem, meta: t.meta, tarefa: t.tarefa, lista: t.lista, membro: t.membro,
  sugestao: t.sugestao, anexo: null, mensagemCard: t.mensagemCard, parada: t.parada, aviso: t.aviso }

titulo('1 · DE DENTRO DO TESTE, COM OS IDS REAIS: NENHUMA LINHA REAL MUDA')
console.log(`     ${PORTAS.length} portas que gravam · ${TABELAS.length} tabelas na impressão`)
const dentro = await varrer(DONO, realDe, SQL_REAL)
// a cópia do card também é do teste: as portas de card, de dentro, no card copiado (não pode mexer no real nem pela cópia)
const dentroCopia = await varrer(DONO, { ...realDe, card: t.copia }, SQL_REAL)
conferir(dentro.mexeu.length === 0, `o dono, dentro do teste, chamou as ${PORTAS.length} portas com os ids reais (${dentro.ok} responderam sem erro): nenhuma linha real mudou, em nenhuma tabela`, dentro.mexeu.slice(0, 25).join(' | '))
conferir(dentroCopia.mexeu.length === 0, `e com o card copiado para o teste (${dentroCopia.ok} sem erro): nenhuma linha real mudou`, dentroCopia.mexeu.slice(0, 25).join(' | '))
conferir(dentro.ok > 20, `a prova da prova: a varredura de dentro chegou até a gravação em muitas portas (${dentro.ok})`)

// o que o navegador grava direto (pela regra da tabela, sem porta), de dentro do teste
// (o Supabase dá ao papel logado todas as tabelas; a regra de cada uma decide — aqui, como lá)
await bd.exec(`do $g$ declare t text; begin
  for t in select distinct p.tablename from pg_policies p where p.schemaname = 'public' and p.cmd in ('INSERT', 'UPDATE', 'DELETE', 'ALL') and p.tablename <> 'plt_usuarios' loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end $g$`)
const DIRETAS = (await linhas(`select distinct p.tablename as t from pg_policies p where p.schemaname = 'public' and p.permissive = 'PERMISSIVE'
   and p.cmd in ('INSERT', 'UPDATE', 'DELETE', 'ALL') and p.tablename not in (select tabela from plt_privado.fn_espiao_tabelas()) order by 1`)).map((x) => x.t)
const baseDireta = await tirar(SQL_REAL)
const mexeuDireto = []
for (const tab of DIRETAS) {
  const col = (await um(`select a.attname as c from pg_attribute a where a.attrelid = ('public.' || $1)::regclass and a.attnum > 0 and not a.attisdropped
     and a.attidentity = '' and a.attgenerated = '' order by a.attnum limit 1`, [tab])).c
  for (const sql of [`update public.${tab} set ${col} = ${col}`, `delete from public.${tab}`]) {
    await bd.exec('savepoint d')
    const r = await tentar(DONO, sql)
    const dif = diferencas(baseDireta, await tirar(SQL_REAL))
    if (dif.length) mexeuDireto.push(`${sql.split(' set')[0]} → ${dif.join(', ')}`)
    await bd.exec('rollback to savepoint d; release savepoint d')
    void r
  }
}
conferir(mexeuDireto.length === 0, `o que o navegador grava direto (${DIRETAS.length} tabelas sem marca, mudar e apagar tudo): de dentro do teste, nada real muda`, mexeuDireto.slice(0, 15).join(' | '))
const tema = await tentar(DONO, `update public.plt_usuarios set tema = 'escuro' where id = '${ids.wallace}'`)
conferir(!tema.ok && /No modo espião só dá para mexer/.test(tema.message), 'e recusa com a frase de sempre (ex.: o Meu Perfil de dentro do teste)', tema.message)
const visto = await tentar(DONO, `insert into public.plt_presencas (usuario_id, visto_em) values ('${ids.wallace}', now()) on conflict (usuario_id) do update set visto_em = excluded.visto_em`)
conferir(visto.ok, 'o "visto agora" de dentro do teste não dá erro (e não grava)', visto.message)
await tentar(DONO, `select public.plt_fn_espiao_voltar()`)
const temaFora = await tentar(DONO, `update public.plt_usuarios set tema = tema where id = '${ids.wallace}'`)
conferir(temaFora.ok, 'fora do teste, o mesmo gesto passa (a prova da prova)', temaFora.message)
await bd.exec('grant select, insert, update, delete on public.plt_usuarios to service_role') // como na Supabase
const servico = await tentar('', `update public.plt_usuarios set nome = nome where id = '${ids.wallace}'`, 'service_role')
conferir(servico.ok, 'a chave de serviço (a função de login) grava a pessoa normalmente, mesmo com o dono num teste', servico.message)
const servicoDentro = await (async () => { await tentar(DONO, `select public.plt_fn_espiao_entrar('${T}')`); const r = await tentar(DONO, `update public.plt_usuarios set nome = nome where id = '${ids.wallace}'`, 'service_role'); await tentar(DONO, `select public.plt_fn_espiao_voltar()`); return r })()
conferir(servicoDentro.ok, 'e a chave de serviço com o login de quem está no teste também passa (o PIN, a senha)', servicoDentro.message)
await tentar(DONO, `select public.plt_fn_espiao_entrar('${T}')`)
// o fato no card do teste (trabalhar, pausar) não mexe em nada real (tempo, presença, quem está online)
await bd.exec('savepoint f')
const baseFato = await tirar(SQL_REAL)
const fato = await tentar(DONO, `insert into public.plt_eventos (card_id, tipo, usuario_id, origem) values (${t.copia}, 'execucao_iniciada', '${ids.wallace}', 'interface') returning espiao`, '')
const difFato = diferencas(baseFato, await tirar(SQL_REAL))
await bd.exec('rollback to savepoint f; release savepoint f')
conferir(fato.ok && difFato.length === 0, 'começar a trabalhar no card do teste (o fato) não muda nenhuma linha real', fato.message ?? difFato.join(', '))

titulo('2 · DE FORA, COM OS IDS DO TESTE: NADA DO TESTE MUDA')
const foraAdm = await varrer(FORA, doTeste, SQL_TESTE)
conferir(foraAdm.mexeu.length === 0, `um admin de fora chamou as ${PORTAS.length} portas com os ids do teste (${foraAdm.ok} sem erro): nenhuma linha do teste mudou`, foraAdm.mexeu.slice(0, 25).join(' | '))
await tentar(DONO, `select public.plt_fn_espiao_voltar()`)
const foraDono = await varrer(DONO, doTeste, SQL_TESTE)
conferir(foraDono.mexeu.length === 0, `o dono, de volta ao real, chamou as mesmas portas com os ids do teste (${foraDono.ok} sem erro): nenhuma linha do teste mudou`, foraDono.mexeu.slice(0, 25).join(' | '))
await tentar(DONO, `select public.plt_fn_espiao_entrar('${T}')`)

titulo('3 · OS NÚMEROS DO ESTOQUE NÃO CONTAM O TESTE')
const NUMEROS = `select coalesce(jsonb_agg(to_jsonb(n) - 'atualizado_em' order by n.produto_tiny_id), '[]')::text as j from public.plt_estoque_numeros n`
const estoqueAntes = (await um(NUMEROS)).j
// de dentro do teste: lançar peças no ESTOQUE (reposição), mover, arquivar — a peça do teste nasce com a marca
const lancou = await tentar(DONO, `select public.plt_fn_estoque_lancar_reposicao(${C.produto}, 2, null) is not null as v`)
const unidadesTeste = await um(`select count(*)::int as n from public.plt_cards where espiao = $1 and tipo = 'unidade'`, [T])
// e uma peça do teste direto na tabela (como a máquina faria), entrando, mudando e saindo
const direta = await tentar(DONO, `insert into public.plt_cards (tipo, produto_tiny_id, item_codigo, item_descricao, indice_unidade, total_unidades, setor_atual_id)
   values ('unidade', ${C.produto}, 'C74', 'Mesa 74', 1, 1, ${C.setor.estoque}) returning id::int`, '')
const idDireta = direta.linhas?.[0]?.id
const passos = [(await um(NUMEROS)).j]
if (idDireta) {
  await tentar(DONO, `update public.plt_cards set reservada_pedido_id = ${C.noPcp.pedido} where id = ${idDireta}`, '')
  passos.push((await um(NUMEROS)).j)
  await tentar(DONO, `update public.plt_cards set arquivado_em = now() where id = ${idDireta}`, '')
  passos.push((await um(NUMEROS)).j)
}
const estoqueDentro = passos.find((j) => j !== estoqueAntes) ?? estoqueAntes
conferir((lancou.ok || unidadesTeste.n > 0 || idDireta) && passos.length === 3 && estoqueDentro === estoqueAntes,
  `com peças do teste entrando, mudando e saindo do ESTOQUE (${unidadesTeste.n} da reposição${idDireta ? ' + 1 direta' : ''}), os números do estoque ficam iguais`,
  `${lancou.message ?? ''} ${estoqueAntes} → ${estoqueDentro}`.slice(0, 300))
// uma peça do teste viva no ESTOQUE, para o recontar e a contagem terem o que (não) contar
await tentar(DONO, `insert into public.plt_cards (tipo, produto_tiny_id, item_codigo, item_descricao, indice_unidade, total_unidades, setor_atual_id)
   values ('unidade', ${C.produto}, 'C74', 'Mesa 74', 1, 1, ${C.setor.estoque})`, '')
const recontou = await tentar('', `select plt_privado.fn_estoque_numeros_recontar() as n`, '')
conferir(recontou.ok && (await um(NUMEROS)).j === estoqueAntes, 'e o "recontar" de madrugada também não conta a peça do teste', recontou.message)
const contar = await tentar(DONO, `select to_jsonb(x)::text as j from plt_privado.fn_estoque_contar(${C.produto}) x`, '')
await tentar(DONO, `select public.plt_fn_espiao_voltar()`)
const contarFora = await tentar(DONO, `select to_jsonb(x)::text as j from plt_privado.fn_estoque_contar(${C.produto}) x`, '')
conferir(contar.ok && contar.linhas[0].j === contarFora.linhas?.[0]?.j, 'a contagem por produto é a mesma de dentro e de fora do teste', `${contar.linhas?.[0]?.j} × ${contarFora.linhas?.[0]?.j}`)
// a prova da prova: a mesma peça, real, mexe nos números
const realEntra = await tentar('', `insert into public.plt_cards (tipo, produto_tiny_id, item_codigo, item_descricao, indice_unidade, total_unidades, setor_atual_id)
   values ('unidade', ${C.produto}, 'C74', 'Mesa 74', 1, 1, ${C.setor.estoque}) returning id::int`, '')
conferir(realEntra.ok && (await um(NUMEROS)).j !== estoqueAntes, 'e a mesma peça, real, muda os números (a prova da prova)', realEntra.message)
await tentar(DONO, `select public.plt_fn_espiao_entrar('${T}')`)

titulo('4 · OS SINAIS AO VIVO, UM POR UM')
const SINAIS = (await linhas(`select n.nspname || '.' || p.proname as f, p.prorettype = 'trigger'::regtype as gatilho from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname in ('public', 'plt_privado') and p.prosrc ~ 'realtime\\.(send|broadcast_changes)' order by 1`))
const contaSinais = async () => (await um(`select count(*)::int as n from realtime.messages`)).n
/** Como mandar cada sinal (a função direta, ou o gesto que liga o gatilho). */
const GESTO = {
  'plt_privado.fn_avisar': `select plt_privado.fn_avisar('quadro')`,
  'plt_privado.fn_avisar_evento': `select plt_privado.fn_avisar_evento('quadro', 'prova')`,
  'plt_privado.fn_avisar_pessoa': `select plt_privado.fn_avisar_pessoa('${ids.augusto}', 'prova')`,
  'plt_privado.fn_chat_sinal': `select plt_privado.fn_chat_sinal('${ids.augusto}', 'prova', '{}'::jsonb)`,
  'plt_privado.fn_chat_sinal_conversa': `select plt_privado.fn_chat_sinal_conversa(CONVERSA, 'prova', '{}'::jsonb)`,
  'plt_privado.fn_observacao_avisar': `select plt_privado.fn_observacao_avisar((select pedido_id from public.plt_cards where id = ${C.peca.secc}))`,
  'plt_privado.fn_chat_transmitir_mensagem': `select public.plt_fn_chat_enviar(CONVERSA, 'sinal 76')`,
  'plt_privado.fn_transmitir_mensagem_do_card': `select public.plt_fn_card_comentar(CARD, 'sinal 76')`,
  // SESSAO-82: "o dia X mudou" das vagas (o gatilho da programação chama esta) e o "mudou" da capacidade (gatilho por comando)
  'plt_privado.fn_vagas_sinal_dia': `select plt_privado.fn_vagas_sinal_dia(current_date + 30)`,
  'plt_privado.fn_vagas_sinal_tudo': `update public.plt_caminhoes set atualizado_em = atualizado_em where (select set_config('plt.vagas_tudo', '', true)) = 'nunca'`,
}
const semGesto = SINAIS.filter((s) => !GESTO[s.f]).map((s) => s.f)
conferir(semGesto.length === 0, `toda função que manda sinal ao vivo tem a sua prova aqui (${SINAIS.length})`, semGesto.join(', '))
for (const s of SINAIS.filter((x) => GESTO[x.f])) {
  // dentro: no que é do teste (a conversa e o card do teste); fora: no real
  const dentroSql = GESTO[s.f].replace('CONVERSA', t.conversa).replace('CARD', t.card)
  const foraSql = GESTO[s.f].replace('CONVERSA', C.conversa).replace('CARD', C.peca.montagem)
  await bd.exec('savepoint s')
  const a = await contaSinais()
  const rd = await tentar(DONO, dentroSql, '')
  const d = await contaSinais()
  await bd.exec('rollback to savepoint s; release savepoint s')
  await bd.exec('savepoint s')
  await tentar(DONO, `select public.plt_fn_espiao_voltar()`)
  const b = await contaSinais()
  const rf = await tentar(s.f.endsWith('transmitir_mensagem') ? C.gente.opSecc : DONO, foraSql, '')
  const f = await contaSinais()
  await bd.exec('rollback to savepoint s; release savepoint s')
  conferir(rd.ok && d === a && rf.ok && f > b, `${s.f.replace('plt_privado.', '')}: de dentro do teste não sai nada (${d - a}); de fora, sai (${f - b})`, `${rd.message ?? ''} ${rf.message ?? ''}`)
}

titulo('5 · O GUARDA DAS PORTAS QUE GRAVAM')
// Toda porta que grava (direto ou pelas funções que chama) uma tabela SEM a marca
// tem que dizer o que faz dentro de um teste: recusa, não grava, ou pode (com o
// motivo conferido). Porta nova que grava o real e não está numa lista reprova.
const semComentario = (s) => s.replace(/--[^\n]*/g, '').replace(/\/\*[\s\S]*?\*\//g, '')
const TODAS = new Set((await linhas(`select relname from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname in ('public', 'plt_privado') and relkind in ('r', 'p')`)).map((x) => x.relname))
const CORPOS = {}
for (const f of await linhas(`select p.proname as nome, p.prosrc as corpo from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname in ('public', 'plt_privado') and p.prokind = 'f'`))
  CORPOS[f.nome] = `${CORPOS[f.nome] ?? ''}\n${semComentario(f.corpo)}`
const memo = {}
const gravaEm = (nome, pilha = new Set()) => {
  if (memo[nome]) return memo[nome]
  if (pilha.has(nome) || !CORPOS[nome]) return new Set()
  pilha.add(nome)
  const out = new Set()
  for (const m of CORPOS[nome].matchAll(/\b(?:insert\s+into|update|delete\s+from)\s+(?:only\s+)?(?:public\.|plt_privado\.)?([a-z_][a-z0-9_]*)/gi)) if (TODAS.has(m[1])) out.add(m[1])
  for (const m of CORPOS[nome].matchAll(/\b(?:plt_privado\.|public\.)?((?:plt_|fn_)[a-z0-9_]+)\s*\(/gi)) if (m[1] !== nome && CORPOS[m[1]]) for (const x of gravaEm(m[1], pilha)) out.add(x)
  pilha.delete(nome)
  return (memo[nome] = out)
}
const semLista = []
let gravamReal = 0
for (const f of PORTAS) {
  const real = [...gravaEm(f.nome)].filter((x) => !MARCADAS.includes(x))
  if (!real.length) continue
  gravamReal += 1
  if (!RECUSA_DENTRO[f.nome] && !IGNORA_DENTRO[f.nome] && !PODE_DENTRO[f.nome]) semLista.push(`${f.nome} (${real.join(', ')})`)
}
conferir(gravamReal > 50 && semLista.length === 0, `as ${gravamReal} portas que gravam tabela sem marca dizem o que fazem dentro do teste (${Object.keys(RECUSA_DENTRO).length} recusam, ${Object.keys(IGNORA_DENTRO).length} não gravam, ${Object.keys(PODE_DENTRO).length} podem, com o motivo)`, semLista.join(' | '))
const listasSemPorta = [...Object.keys(RECUSA_DENTRO), ...Object.keys(IGNORA_DENTRO), ...Object.keys(PODE_DENTRO)].filter((n) => !PORTAS.some((f) => f.nome === n))
conferir(listasSemPorta.length === 0, 'as listas não têm porta que não existe mais', listasSemPorta.join(', '))
const DIVIDA = JSON.parse(await readFile(path.join(RAIZ, 'supabase/testes/permissoes/espiao-divida.json'), 'utf8'))
conferir(Array.isArray(DIVIDA) && DIVIDA.length === 0, 'a lista da dívida do espião continua vazia', DIVIDA.join(', '))

titulo('6 · O QUE SAI DO SISTEMA (as funções do servidor): de dentro do teste, nada sai (SESSAO-76c, B-X13)')
// 6a · a pergunta do banco: a permissão E "não está num teste"
await tentar(DONO, `select public.plt_fn_espiao_entrar('${T}')`)
const sairDentro = await tentar('', `select public.plt_fn_servidor_pode_sair('${DONO}', array['comercial.listas.enviar_membro']) as r`, 'service_role')
conferir(sairDentro.ok && sairDentro.linhas[0].r?.no_teste === true, 'o dono DENTRO do teste: a pergunta "pode sair?" responde que ele está num teste (o envio direto ao cliente real não sai)', JSON.stringify(sairDentro.linhas?.[0] ?? sairDentro.message))
await tentar(DONO, `select public.plt_fn_espiao_voltar()`)
const sairFora = await tentar('', `select public.plt_fn_servidor_pode_sair('${DONO}', array['comercial.listas.enviar_membro']) as r`, 'service_role')
conferir(sairFora.ok && sairFora.linhas[0].r?.no_teste === false && !!sairFora.linhas[0].r?.pessoa_id, 'fora do teste, a mesma pergunta deixa sair (a prova da prova)', JSON.stringify(sairFora.linhas?.[0] ?? sairFora.message))
const sairLogado = await tentar(DONO, `select public.plt_fn_servidor_pode_sair('${DONO}', array['comercial.listas.enviar_membro'])`)
conferir(!sairLogado.ok, 'o navegador não chama a pergunta (só a chave de serviço)', sairLogado.message)
// 6b · as chamadas e a gravação de dentro do teste: nada começa, ninguém entra, nada se grava
await tentar(DONO, `select public.plt_fn_espiao_entrar('${T}')`)
const chamadaDentro = await tentar('', `insert into public.plt_chat_chamadas (conversa_id, iniciada_por, video) values (${C.conversa}, '${ids.wallace}', false)`, '')
conferir(!chamadaDentro.ok && /No teste, isto não sai do sistema/.test(chamadaDentro.message), 'de dentro do teste, nenhuma chamada começa (nem pela máquina, com o login de quem está no teste)', chamadaDentro.message)
const codigoDentro = await tentar('', `insert into public.plt_chat_gravacao_codigos (usuario_id, email, resumo) values ('${ids.wallace}', 'x@y.z', 'r')`, '')
conferir(!codigoDentro.ok && /No teste, isto não sai do sistema/.test(codigoDentro.message ?? ''), 'e nenhum código de gravação vai por e-mail', codigoDentro.message)
await tentar(DONO, `select public.plt_fn_espiao_voltar()`)
const chamadaFora = await tentar('', `insert into public.plt_chat_chamadas (conversa_id, iniciada_por, video) values (${C.conversa}, '${ids.wallace}', false)`, '')
conferir(chamadaFora.ok || !/No teste, isto não sai do sistema/.test(chamadaFora.message ?? ''), 'fora do teste, a chamada começa (a prova da prova)', chamadaFora.message)
// 6c · o guarda estático: toda função do servidor que manda algo para fora pergunta "pode sair?"
const FUNCOES_QUE_SAEM = {
  'supabase/functions/disparar-membro-individual/index.ts': /sai: true/,
  'supabase/functions/interleads/nucleo.ts': /plt_fn_servidor_pode_sair/,
  'supabase/functions/aviso-entrega/nucleo.ts': /plt_fn_servidor_pode_sair/,
}
const semPergunta = []
for (const [arq, padrao] of Object.entries(FUNCOES_QUE_SAEM)) {
  const texto = await readFile(path.join(RAIZ, arq), 'utf8').catch(() => '')
  if (!padrao.test(texto)) semPergunta.push(arq)
}
// função do servidor nova que pergunta ao motor com o login de quem chamou TEM que estar na lista acima, ou dizer que não sai
const QUE_SO_LEEM = new Set(['autenticacao', 'geocodificar', 'calcular-rota', 'fotos-tiny', 'saude', 'api', 'chat-chamada', 'chat-gravacao', 'chat-push',
  'chat-figurinhas-limpar', 'chat-limpar-orfaos', 'enviar-proximo-disparo', 'tiny-fabrica-token', 'tiny-v3', 'webhook-interleads'])
const pastas = (await readdir(path.join(RAIZ, 'supabase/functions'))).filter((n) => !n.startsWith('_') && !n.includes('.'))
const novas = pastas.filter((n) => !QUE_SO_LEEM.has(n) && !Object.keys(FUNCOES_QUE_SAEM).some((a) => a.includes(`/${n}/`)))
conferir(semPergunta.length === 0 && novas.length === 0,
  `as ${Object.keys(FUNCOES_QUE_SAEM).length} funções do servidor que mandam algo para fora (o envio ao cliente, o teste da mensagem da véspera, a ligação com a Interleads) perguntam "pode sair?"; as outras ${QUE_SO_LEEM.size} estão classificadas (as chamadas e a gravação: o gatilho do banco recusa)`,
  [...semPergunta.map((a) => `sem a pergunta: ${a}`), ...novas.map((n) => `função nova sem classificar: ${n}`)].join(' | '))

await bd.exec('rollback')
await bd.close()
console.log(`\n${falhas ? `\x1b[31m${falhas} FALHA(S)` : '\x1b[32mVARREDURA DE ESCRITA VERDE'} — ${provas} conferências.\x1b[0m`)
process.exit(falhas ? 1 : 0)
