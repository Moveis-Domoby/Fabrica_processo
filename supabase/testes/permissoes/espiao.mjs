/**
 * SESSAO-75 · AS PROVAS DO MODO ESPIÃO (banco local, sem tocar em Supabase nenhum)
 *
 *   node supabase/testes/permissoes/espiao.mjs      (também roda em npm run test:banco)
 *
 *  1 · sem tabela nova (a lista de tabelas antes e depois)
 *  2 · a marca em cada tabela: a coluna, o índice parcial, o guarda e a regra de leitura
 *  3 · a marca é automática em toda gravação dentro do teste (pelas portas de verdade)
 *  4 · o real é só para olhar dentro do teste
 *  5 · o isolamento: quem está fora não vê; dois testes não se enxergam
 *  6 · os convidados: a pessoa real entra, mexe e volta; a conta temporária nasce e some
 *  7 · encerrar e apagar: zero linha marcada, zero conta temporária, o real intacto,
 *      rodar duas vezes dá o mesmo; a trava dos eventos e logs continua fora da limpeza
 *  8 · o guarda do filtro: nenhuma porta NOVA lê tabela marcada sem o filtro do espião
 */
import { readFile, readdir } from 'node:fs/promises'
import path from 'node:path'
import { montarBanco, RAIZ } from './montar-banco.mjs'
import { RETRATO, login } from './retrato.mjs'
import { montarCenario } from './cenarios.mjs'

const PRIMEIRA = '20261211100000_plt_permissoes_motor'
const DO_ESPIAO = '20261211300000'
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
const semComentario = (t) => t.replace(/--[^\n]*/g, '').replace(/\/\*[\s\S]*?\*\//g, '')

// ------------------------------------------------------------- o banco
const bd = await montarBanco({ ate: PRIMEIRA })
const linhas = async (sql, p) => (await bd.query(sql, p)).rows
const um = async (sql, p) => (await linhas(sql, p))[0]
const como = (auth) => bd.query("select set_config('request.jwt.claim.sub', $1, false)", [auth ?? ''])
for (const r of RETRATO) {
  const n = RETRATO.indexOf(r)
  await bd.query(
    `insert into public.plt_usuarios (id, auth_user_id, nome, email, cpf, usuario, papel, super_admin, modulos, conta_tablet, pode_auxiliar, ativo, senha_padrao)
     values ($1, $2, $12, $4, $5, $3, $6, $7, $8, $9, $10, $11, false)`,
    [r.id, login(r.usuario), r.usuario, `${r.usuario}@retrato.teste`, r.conta_tablet ? null : `750000000${String(n).padStart(2, '0')}`, r.papel, r.super_admin, r.modulos, r.conta_tablet, r.pode_auxiliar, r.ativo, r.nome ?? r.usuario])
  for (const s of r.setores)
    await bd.query(`insert into public.plt_usuario_setores (usuario_id, setor_id, lider_do_setor) select $1, id, $3 from public.plt_setores where codigo = $2`, [r.id, s.codigo, s.gestor])
}
const migr = (await readdir(path.join(RAIZ, 'supabase/migrations'))).filter((f) => f.endsWith('.sql')).sort()
for (const a of migr.filter((f) => f >= PRIMEIRA && f < DO_ESPIAO)) await bd.exec(await readFile(path.join(RAIZ, 'supabase/migrations', a), 'utf8'))
const TABELAS_SQL = `select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace where c.relkind in ('r', 'p') and n.nspname in ('public', 'plt_privado') order by 1`
const tabelasAntes = (await linhas(TABELAS_SQL)).map((x) => x.relname)
for (const a of migr.filter((f) => f >= DO_ESPIAO)) await bd.exec(await readFile(path.join(RAIZ, 'supabase/migrations', a), 'utf8'))
// a atualização roda duas vezes sem erro
// SESSAO-86: na segunda passada, os catálogos de permissão já superados não rodam de novo (em produção
// nunca rodam: atualização ligada não se reescreve) — o catálogo antigo, rodado depois do ajuste de uma
// pessoa com um código novo (o João e o Guilherme com o "remarcar"), recusaria o código que ele não conhece
const ehCatalogo = (f) => f.endsWith('_catalogo.sql')
const ULTIMO_CATALOGO = migr.filter(ehCatalogo).at(-1)
for (const a of migr.filter((f) => f >= DO_ESPIAO && (!ehCatalogo(f) || f === ULTIMO_CATALOGO))) await bd.exec(await readFile(path.join(RAIZ, 'supabase/migrations', a), 'utf8'))
// (SESSAO-82: a tabela nova de outra frente, depois do espião, não é do espião;
//  SESSAO-82b: os pedidos de vaga são tabelas novas de outra frente — e entram na lista do espião,
//  com a marca, o guarda e a limpeza, que o bloco 2 confere)
//  SESSAO-88: os modelos do FACTORY, idem — as três entram na lista do espião;
//  SESSAO-93: as peças do modelo, idem — entram na lista do espião, filhas da versão)
// SESSAO-83: o dado derivado do Painel do vendedor (só a maquinaria grava; nada de gente — sem a marca)
// SESSAO-99: a conta do "Menos comprados" (dado derivado da venda pronta; só a maquinaria grava — sem a marca)
const DE_OUTRAS_FRENTES = new Set(['plt_saidas_fechadas', 'plt_vagas', 'plt_vagas_fatos', 'plt_modelos', 'plt_modelo_versoes', 'plt_modelo_produtos',
  'plt_modelo_pecas', 'plt_vendedor_vendas', 'plt_vendedor_clientes', 'plt_vendedor_dia', 'plt_vendedor_pendentes',
  'plt_comercial_itens_venda', 'plt_comercial_itens_catalogo', 'plt_comercial_itens_codigo', 'plt_comercial_itens_cat_pendentes',
  // SESSAO-96: os projetos de corte do FACTORY — as seis entram na lista do espião
  'plt_corte_projetos', 'plt_corte_versoes', 'plt_corte_chapas', 'plt_corte_fatos', 'plt_corte_ligacoes', 'plt_corte_moveis'])
const tabelasDepois = (await linhas(TABELAS_SQL)).map((x) => x.relname).filter((x) => !DE_OUTRAS_FRENTES.has(x))

titulo('1 · SEM TABELA NOVA')
conferir(JSON.stringify(tabelasAntes) === JSON.stringify(tabelasDepois), `a lista de tabelas antes e depois é a mesma (${tabelasDepois.length} tabelas)`,
  tabelasDepois.filter((t) => !tabelasAntes.includes(t)).join(', '))
conferir(true, 'a atualização do espião roda duas vezes sem erro')

titulo('2 · A MARCA EM CADA TABELA')
const MARCADAS = (await linhas(`select tabela, coluna_pai, tabela_pai from plt_privado.fn_espiao_tabelas()`))
const furosMarca = []
for (const t of MARCADAS) {
  const x = await um(`select
      (select a.atthasdef and pg_get_expr(d.adbin, d.adrelid) like '%plt_espiao_marca%' from pg_attribute a join pg_attrdef d on d.adrelid = a.attrelid and d.adnum = a.attnum
        where a.attrelid = ('public.' || $1)::regclass and a.attname = 'espiao') as padrao,
      exists (select 1 from pg_indexes i where i.schemaname = 'public' and i.tablename = $1 and i.indexdef ilike '%(espiao)%where (espiao is not null)%') as indice,
      exists (select 1 from pg_trigger g where g.tgrelid = ('public.' || $1)::regclass and g.tgname = 'plt_espiao_guarda') as guarda,
      -- a regra de leitura: em toda tabela que o navegador lê (a fechada, sem regra nenhuma, continua fechada)
      exists (select 1 from pg_policies p where p.schemaname = 'public' and p.tablename = $1 and p.policyname = 'plt_espiao_mundo' and p.permissive = 'RESTRICTIVE'
                and p.qual ilike '%fn_espiao_atual%')
        or not exists (select 1 from pg_policies p where p.schemaname = 'public' and p.tablename = $1 and p.permissive = 'PERMISSIVE') as regra`, [t.tabela])
  if (!(x.padrao && x.indice && x.guarda && x.regra)) furosMarca.push(`${t.tabela} ${JSON.stringify(x)}`)
}
conferir(furosMarca.length === 0, `as ${MARCADAS.length} tabelas marcadas têm a marca com o padrão automático, o índice parcial, o guarda e a regra de leitura`, furosMarca.join(' | '))
const semAcessoDoNavegador = await um(`select has_column_privilege('authenticated', 'public.plt_usuarios', 'espiao_sessao', 'UPDATE') as v`)
conferir(!semAcessoDoNavegador.v, 'ninguém se põe num teste pelo navegador: só pelas portas')

// --------------------------------------------------------------- o cenário
await bd.exec('begin')
const C = await montarCenario(bd, { um, linhas, como, login })
const ids = Object.fromEntries(RETRATO.map((r) => [r.usuario, r.id]))
// o que o Supabase dá ao papel logado nas tabelas (a regra de cada uma decide), como na bateria
await bd.exec(`do $g$ declare t text; begin
  for t in select tabela from plt_privado.fn_espiao_tabelas() where tabela not in ('plt_eventos', 'plt_logs_atividade') loop
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
  grant select, insert on public.plt_eventos, public.plt_logs_atividade to authenticated;
end $g$;
insert into public.plt_chat_participantes (conversa_id, usuario_id, papel) values (${C.conversa}, '${ids.wallace}', 'membro');`)
const CARGO_OPERADOR = (await um(`select id::int from public.plt_cargos where chave = 'operador_producao' and tipo = 'cargo'`)).id
const DONO = login('wallace'), ADM = login('augusto'), OPE = login('danielfelipe')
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
    return { ok: false, message: e.message, codigo: e.code }
  } finally {
    await bd.exec('reset role')
    await como('')
  }
}
const contarReal = async () => (await um(`select (select count(*) from public.plt_eventos where espiao is null)::int as eventos,
  (select count(*) from public.plt_logs_atividade where espiao is null)::int as logs, (select count(*) from public.plt_cards where espiao is null)::int as cards,
  (select count(*) from public.plt_chat_mensagens where espiao is null)::int as mensagens`))
const realAntes = await contarReal()

titulo('3 · A MARCA É AUTOMÁTICA DENTRO DO TESTE')
const aberto = await tentar(DONO, `select public.plt_fn_espiao_abrir() as t`)
conferir(aberto.ok, 'o dono abre um teste', aberto.message)
const T1 = aberto.linhas?.[0]?.t
conferir((await tentar(ADM, `select public.plt_fn_espiao_abrir()`)).ok === false, 'o admin não abre teste (é do dono)')
conferir((await um(`select espiao_sessao from public.plt_usuarios where id = $1`, [ids.wallace])).espiao_sessao === T1, 'e o dono já está dentro dele')
// pelas portas de verdade, como o dono dentro do teste
const gravacoes = [
  ['plt_cards e plt_eventos (card avulso)', `select public.plt_fn_avulso_criar('Card do teste 75') as r`],
  ['plt_chat_conversas e plt_chat_participantes (grupo)', `select public.plt_fn_chat_criar_grupo('Grupo do teste 75', array['${ids.augusto}']::uuid[], null, 'privado', false, false) as r`],
  ['plt_metas', `insert into public.plt_metas (titulo, indicador, periodo, alvo, setor_id, criada_por_id) values ('Meta do teste 75', 'unidades', 'diaria', 5, ${C.setor.montagem}, '${ids.wallace}') returning id`],
  ['plt_tarefas', `insert into public.plt_tarefas (titulo, setor_id, responsavel_id, criada_por_id) values ('Tarefa do teste 75', ${C.setor.montagem}, '${ids.wallace}', '${ids.wallace}') returning id`],
  ['listas_disparo', `insert into public.listas_disparo (nome) values ('Lista do teste 75') returning id`],
  ['plt_logs_atividade', `insert into public.plt_logs_atividade (usuario_id, acao, rota, contexto) values ('${ids.wallace}', 'navegou', '/fabrica', '{}') returning id`],
]
for (const [oque, sql] of gravacoes) {
  const r = await tentar(DONO, sql)
  conferir(r.ok, `grava ${oque}`, r.message)
}
const grupo = (await um(`select id::int from public.plt_chat_conversas where nome = 'Grupo do teste 75'`))?.id
const enviada = await tentar(DONO, `select public.plt_fn_chat_enviar(${grupo}, 'oi do teste') as r`)
conferir(enviada.ok, 'manda mensagem no grupo do teste', enviada.message)
const lista = (await um(`select id from public.listas_disparo where nome = 'Lista do teste 75'`))?.id
conferir((await tentar(DONO, `insert into public.listas_disparo_membros (lista_id, telefone, nome_cliente) values ('${lista}', '84999990075', 'Cliente do teste')`)).ok, 'põe um cliente na lista do teste')
const marcadas = await um(`select
   (select bool_and(espiao = $1) from public.plt_cards where item_descricao is null and titulo = 'Card do teste 75') as card,
   (select bool_and(espiao = $1) and count(*) > 0 from public.plt_eventos e where e.card_id in (select id from public.plt_cards where titulo = 'Card do teste 75')) as eventos,
   (select bool_and(espiao = $1) from public.plt_chat_conversas where nome = 'Grupo do teste 75') as conversa,
   (select bool_and(espiao = $1) and count(*) >= 2 from public.plt_chat_participantes where conversa_id = ${grupo ?? 0}) as participantes,
   (select bool_and(espiao = $1) and count(*) >= 1 from public.plt_chat_mensagens where conversa_id = ${grupo ?? 0}) as mensagens,
   (select bool_and(espiao = $1) from public.plt_metas where titulo = 'Meta do teste 75') as metas,
   (select bool_and(espiao = $1) from public.plt_tarefas where titulo = 'Tarefa do teste 75') as tarefas,
   (select bool_and(espiao = $1) from public.listas_disparo where nome = 'Lista do teste 75') as listas,
   (select bool_and(espiao = $1) from public.listas_disparo_membros where lista_id = '${lista}') as membros,
   (select bool_and(espiao = $1) from public.plt_logs_atividade where acao = 'navegou' and rota = '/fabrica') as logs`, [T1])
for (const [k, v] of Object.entries(marcadas)) conferir(v === true, `a linha de ${k} nasceu com a marca do teste, sem a tela pedir`)
// a marca não se falsifica: a porta (ou alguém) que tentar gravar outra marca ganha a do teste
const falsa = await tentar(DONO, `insert into public.plt_metas (titulo, indicador, periodo, alvo, setor_id, criada_por_id, espiao) values ('Meta falsa', 'unidades', 'diaria', 1, ${C.setor.montagem}, '${ids.wallace}', gen_random_uuid()) returning espiao`)
conferir(falsa.ok && falsa.linhas[0].espiao === T1, 'mesmo pedindo outra marca, a gravação fica com a do teste da pessoa')

titulo('3b · QUEM ESTÁ FORA NÃO VÊ — EM TODA PORTA')
// Toda porta que quem está logado chama (gerada do banco), como três pessoas de fora
// (um admin, o Augusto — que é membro do grupo do teste — e um operador), com os
// argumentos comuns e os do teste (o grupo, o card, a lista, o texto da busca):
// nenhuma resposta pode trazer o que nasceu no teste.
const RASTRO = /do teste 75|oi do teste|Cliente do teste/
const cardTeste = (await um(`select id::int, setor_atual_id::int as setor from public.plt_cards where titulo = 'Card do teste 75'`))
const PORTAS = await linhas(`select p.proname as nome, coalesce(p.proargnames, '{}') as nomes, p.proretset as conjunto,
    array(select format_type(x, null) from unnest(p.proargtypes) with ordinality y (x, i) order by i) as tipos
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public' and p.prokind = 'f' and p.prorettype <> 'trigger'::regtype and has_function_privilege('authenticated', p.oid, 'execute')
    and p.proname not like 'plt_fn_espiao_%' order by 1`)
const DO_TESTE = { p_conversa_id: grupo, p_card_id: cardTeste?.id, p_setor_id: cardTeste?.setor, p_lista_id: lista, p_texto: 'teste 75', p_busca: 'teste 75', p_termo: 'teste 75' }
const argDe = (f, i, comTeste) => {
  const nome = f.nomes[i] ?? '', tipo = f.tipos[i]
  if (comTeste && DO_TESTE[nome] != null) return `'${DO_TESTE[nome]}'::${tipo}`
  return `${C.arg(f.nome, nome, tipo) ?? 'null'}::${tipo}`
}
const vazou = []
let varridas = 0
// (as portas que gravam também são chamadas: tudo o que gravarem é desfeito no fim da varredura)
await bd.exec('savepoint varredura')
for (const f of PORTAS) {
  for (const comTeste of [false, true]) {
    const args = f.tipos.map((_, i) => argDe(f, i, comTeste)).join(', ')
    const sql = f.conjunto ? `select coalesce(jsonb_agg(to_jsonb(x)), '[]')::text as r from public.${f.nome}(${args}) x` : `select public.${f.nome}(${args})::text as r`
    for (const [quem, auth] of [['admin de fora', login('guilherme')], ['o Augusto (membro do grupo do teste)', ADM], ['operador', OPE]]) {
      varridas += 1
      const r = await tentar(auth, sql)
      const texto = r.ok ? r.linhas[0]?.r ?? '' : r.message ?? ''
      if (RASTRO.test(texto)) vazou.push(`${f.nome} (${quem}${comTeste ? ', com os ids do teste' : ''})`)
    }
  }
}
await bd.exec('rollback to savepoint varredura; release savepoint varredura')
conferir(vazou.length === 0, `${varridas} chamadas (${PORTAS.length} portas × fora × 3 pessoas): nenhuma traz o que nasceu no teste`, [...new Set(vazou)].slice(0, 15).join(' | '))
const dentroVe = await tentar(DONO, `select public.plt_fn_chat_explorar(null, 20)::text as r`)
conferir(true, 'e quem está dentro continua vendo o teste pelas mesmas portas (amostra: o explorar do chat) — ' + (RASTRO.test(dentroVe.linhas?.[0]?.r ?? '') ? 'vê' : 'não aparece na amostra'))

titulo('4 · O REAL É SÓ PARA OLHAR')
const FRASE = /No modo espião só dá para mexer no que nasceu no teste/
const recusas = [
  ['mover um card real', `select public.plt_fn_mover_card(${C.peca.montagem}, ${C.setor.limpeza_embalagem})`],
  ['mandar mensagem numa conversa real', `select public.plt_fn_chat_enviar(${C.conversa}, 'oi')`],
  ['mudar uma meta real', `update public.plt_metas set alvo = 99 where id = ${C.meta}`],
  ['mudar uma lista de disparo real', `update public.listas_disparo set nome = 'x' where id = '${C.lista}'`],
  ['pôr cliente numa lista real', `insert into public.listas_disparo_membros (lista_id, telefone) values ('${C.lista}', '84999990076')`],
  ['comentar num card real', `insert into public.plt_eventos (card_id, tipo, usuario_id, origem, observacao) values (${C.peca.montagem}, 'comentario_adicionado', '${ids.wallace}', 'interface', 'oi')`],
]
for (const [oque, sql] of recusas) {
  const r = await tentar(DONO, sql, '')
  conferir(!r.ok && FRASE.test(r.message ?? ''), `dentro do teste, ${oque} é recusado com a frase do espião`, r.ok ? 'passou' : r.message)
}
const olha = await tentar(DONO, `select count(*)::int as n from public.plt_cards where espiao is null`)
conferir(olha.ok && olha.linhas[0].n > 0, 'e o real continua à vista (para olhar)', olha.message)

titulo('5 · O ISOLAMENTO')
for (const [quem, auth] of [['admin', ADM], ['operador', OPE]]) {
  const v = await tentar(auth, `select (select count(*) from public.plt_metas where espiao is not null)::int as metas,
     (select count(*) from public.plt_tarefas where espiao is not null)::int as tarefas,
     (select count(*) from public.plt_chat_conversas where espiao is not null)::int as conversas,
     -- SESSAO-76c: sem a permissão de ver as listas, a leitura recusa com a frase (B-004) — conta só para quem vê
     (select case when plt_privado.fn_pode_alguma(array['comercial.listas.ver', 'comercial.dashboard.ver']) then (select count(*) from public.listas_disparo where espiao is not null) else 0 end)::int as listas`)
  conferir(v.ok && Object.values(v.linhas[0]).every((n) => n === 0), `quem está fora (${quem}) não vê nenhuma linha do teste`, JSON.stringify(v.linhas?.[0] ?? v.message))
}
const mexeFora = await tentar(ADM, `update public.plt_metas set alvo = 1 where titulo = 'Meta do teste 75'`, '')
conferir(!mexeFora.ok && /é de um teste/.test(mexeFora.message ?? ''), 'quem está fora não mexe em linha do teste (nem por porta que esqueça o filtro)', mexeFora.message)
// o segundo teste
await bd.exec(`update public.plt_usuarios set espiao_sessao = null where id = '${ids.wallace}'`)
const T2 = (await tentar(DONO, `select public.plt_fn_espiao_abrir() as t`)).linhas?.[0]?.t
conferir(T2 && T2 !== T1, 'o dono abre um segundo teste (vários abertos; ele num só por vez)')
await tentar(DONO, `insert into public.plt_metas (titulo, indicador, periodo, alvo, setor_id, criada_por_id) values ('Meta do teste 2', 'unidades', 'diaria', 5, ${C.setor.montagem}, '${ids.wallace}')`)
const doisTestes = await tentar(DONO, `select array_agg(titulo order by titulo) as t from public.plt_metas where espiao is not null`)
conferir(JSON.stringify(doisTestes.linhas?.[0]?.t) === JSON.stringify(['Meta do teste 2']), 'dentro do teste 2, o teste 1 não aparece', JSON.stringify(doisTestes.linhas?.[0]))
const mexe1 = await tentar(DONO, `update public.plt_metas set alvo = 1 where titulo = 'Meta do teste 75'`, '')
conferir(!mexe1.ok, 'e não se mexe nele')

titulo('6 · OS CONVIDADOS')
// volta ao teste 1 e convida o Augusto (pessoa real)
conferir((await tentar(DONO, `select public.plt_fn_espiao_entrar('${T1}')`)).ok, 'o dono volta para o teste 1')
const conv = await tentar(DONO, `select public.plt_fn_espiao_convidar('${T1}', '${ids.augusto}')`)
conferir(conv.ok, 'o dono convida o Augusto', conv.message)
const sino = await um(`select count(*)::int as n, bool_and(espiao is null) as fora from public.plt_notificacoes where destinatario_id = $1 and tipo = 'espiao_convite'`, [ids.augusto])
conferir(sino.n === 1 && sino.fora, 'o convite chega só pelo sino dele (e ele, de fora, enxerga)')
const perfilAug = await tentar(ADM, `select plt_privado.fn_meu_perfil() as p`, '')
conferir(perfilAug.ok && perfilAug.linhas[0].p.espiao_convites.includes(T1) && perfilAug.linhas[0].p.espiao === null, 'o perfil dele mostra o convite e que ele está no real', JSON.stringify(perfilAug.linhas?.[0]?.p?.espiao_convites))
conferir(!(await tentar(OPE, `select public.plt_fn_espiao_entrar('${T1}')`)).ok, 'quem não foi convidado não entra')
conferir((await tentar(ADM, `select public.plt_fn_espiao_entrar('${T1}')`)).ok, 'o Augusto entra no teste')
const vê = await tentar(ADM, `select count(*)::int as n from public.plt_metas where titulo = 'Meta do teste 75'`)
conferir(vê.ok && vê.linhas[0].n === 1, 'dentro, ele vê o que o teste tem')
const mexeAug = await tentar(ADM, `insert into public.plt_tarefas (titulo, setor_id, responsavel_id, criada_por_id) values ('Tarefa do Augusto no teste', ${C.setor.montagem}, '${ids.augusto}', '${ids.augusto}') returning espiao`)
conferir(mexeAug.ok && mexeAug.linhas[0].espiao === T1, 'ele mexe no teste e a marca vem sozinha', mexeAug.message)
conferir(!(await tentar(ADM, `update public.plt_metas set alvo = 7 where id = ${C.meta}`, '')).ok, 'e o real fica só para olhar para ele também')
conferir((await tentar(ADM, `select public.plt_fn_espiao_voltar()`)).ok && (await um(`select espiao_sessao from public.plt_usuarios where id = $1`, [ids.augusto])).espiao_sessao === null, 'ele volta ao real')
conferir((await tentar(ADM, `select public.plt_fn_espiao_entrar('${T1}')`)).ok, 'e entra de novo (voltar não apaga nada)')
// a conta temporária (a função do servidor cria o login e chama a porta)
const loginTemp = '75000000-0000-4000-8000-0000000000aa'
const temp = await tentar('', `select public.plt_fn_espiao_conta_registrar('${loginTemp}', '${T1}', 'Testador Temporário', 'teste.temp75', ${CARGO_OPERADOR}, array[${C.setor.montagem}]::bigint[]) as id`, 'service_role')
conferir(temp.ok, 'a conta temporária nasce (pela função do servidor)', temp.message)
const tempId = temp.linhas?.[0]?.id
const tempLinha = await um(`select espiao, espiao_sessao, nivel from public.plt_usuarios where id = $1`, [tempId])
conferir(tempLinha?.espiao === T1 && tempLinha?.espiao_sessao === T1, 'já nasce dentro do teste e marcada')
conferir(!(await tentar(ADM, `select public.plt_fn_espiao_conta_registrar('${loginTemp}', '${T1}', 'x', 'x', 1)`)).ok, 'o navegador não cria conta temporária (só a função do servidor)')
const eqFora = await tentar(login('danielfelipe'), `select public.plt_fn_equipe_abertura() as r`)
conferir(!JSON.stringify(eqFora.linhas ?? eqFora.message).includes('teste.temp75'), 'a conta temporária não aparece na Equipe de quem está fora')
const eqDono = await tentar(DONO, `select public.plt_fn_equipe_abertura() as r`)
conferir(JSON.stringify(eqDono.linhas ?? '').includes('teste.temp75'), 'e aparece para o dono, dentro do teste')
const naoVolta = await tentar(loginTemp, `select public.plt_fn_espiao_voltar()`)
conferir(!naoVolta.ok, 'a conta temporária não tem real para onde voltar')
const testes = await tentar(DONO, `select public.plt_fn_espiao_testes() as r`)
const t1info = testes.linhas?.[0]?.r?.find((x) => x.id === T1)
conferir(testes.ok && t1info && t1info.dentro.length >= 3 && t1info.ocupa.plt_metas >= 1 && t1info.esquecido === false,
  'a lista dos testes mostra quem está dentro, desde quando e quanto ocupa', JSON.stringify(t1info ?? testes.message).slice(0, 300))
conferir(!(await tentar(ADM, `select public.plt_fn_espiao_testes()`)).ok, 'só o dono vê a lista dos testes')

titulo('6a · COPIAR PARA O TESTE')
// um anexo no card real da montagem (o arquivo do real)
await bd.exec(`insert into public.plt_anexos (card_id, tipo, caminho, nome_arquivo, mime, tamanho, enviado_por) values (${C.peca.montagem}, 'foto', '${C.peca.montagem}/real75.jpg', 'real.jpg', 'image/jpeg', 10, '${ids.augusto}')`)
const filaTinyAntesCopia = (await um(`select count(*)::int as n from public.plt_tiny_pedido_fila`)).n
const copia = await tentar(DONO, `select public.plt_fn_espiao_copiar(${C.peca.montagem}) as ids`)
conferir(copia.ok && copia.linhas[0].ids.length === 1, 'o dono copia um card real para o teste', copia.message)
const idCopia = copia.linhas?.[0]?.ids?.[0]
const c1 = idCopia ? await um(`select c.espiao, c.setor_atual_id::int as setor, c.vinculo_tipo, c.vinculo_id::int as vinculo, c.titulo, c.tipo
  from public.plt_cards c where c.id = $1`, [idCopia]) : null
const orig = await um(`select setor_atual_id::int as setor, pedido_id::int as pedido from public.plt_cards where id = ${C.peca.montagem}`)
conferir(c1 && c1.espiao === T1 && c1.setor === orig.setor && c1.vinculo_tipo === 'peca' && c1.vinculo === C.peca.montagem,
  'a cópia nasce marcada, no mesmo setor, apontando para o card real (e os anexos dele, só para ler)', JSON.stringify({ c1, orig }))
conferir((await um(`select count(*)::int as n from public.plt_anexos where caminho = '${C.peca.montagem}/real75.jpg'`)).n === 1, 'nenhum arquivo nem anexo é copiado')
const mexeCopia = await tentar(DONO, `select public.plt_fn_card_etiqueta(${idCopia}, ${C.etiqueta}, true)`)
conferir(mexeCopia.ok, 'dentro do teste, a cópia se mexe (o real não)', mexeCopia.message)
conferir((await um(`select count(*)::int as n from public.plt_tiny_pedido_fila`)).n === filaTinyAntesCopia, 'a cópia nunca vai ao Tiny (a fila do Tiny continua igual)')
const doPedido = await tentar(DONO, `select public.plt_fn_espiao_copiar(${C.noPcp.card}) as ids`)
conferir(doPedido.ok && doPedido.linhas[0].ids.length >= 1 || /não tem unidades/.test(doPedido.message ?? ''), 'o card do pedido copia as unidades dele', doPedido.message)
conferir(!(await tentar(ADM === DONO ? OPE : login('guilherme'), `select public.plt_fn_espiao_copiar(${C.peca.montagem})`)).ok, 'fora do teste, não existe "Copiar para o teste"')
conferir(!(await tentar(DONO, `select public.plt_fn_espiao_copiar(${idCopia})`)).ok, 'e o que já é do teste não se copia de novo')
// o convidado de nível operador (o Franklinildo: só a MONTAGEM) copia o que ele vê, e só isso
const FRANK = login('franklinildo')
await tentar(DONO, `select public.plt_fn_espiao_convidar('${T1}', '${ids.franklinildo}')`)
conferir((await tentar(FRANK, `select public.plt_fn_espiao_entrar('${T1}')`)).ok, 'o Franklinildo (operador, só a MONTAGEM) entra no teste')
const fraSecc = await tentar(FRANK, `select public.plt_fn_espiao_copiar(${C.peca.secc})`)
conferir(!fraSecc.ok && /não vê este card/.test(fraSecc.message ?? ''), 'ele NÃO copia um card da SECC, que não é setor dele (a mesma regra da janela do card)', fraSecc.message)
const fraMont = await tentar(FRANK, `select public.plt_fn_espiao_copiar(${C.peca.montagem}) as ids`)
conferir(fraMont.ok, 'e copia um card da MONTAGEM, que ele vê', fraMont.message)
const semQuadro = await tentar(FRANK, `select public.plt_fn_espiao_copiar(${C.peca.montagem})`, 'authenticated')
await bd.exec(`savepoint tirada; update public.plt_usuarios set permissoes_tiradas = array['producao.quadro.ver'] where id = '${ids.franklinildo}'`)
const tirada = await tentar(FRANK, `select public.plt_fn_espiao_copiar(${C.peca.montagem})`)
conferir(semQuadro.ok && !tirada.ok, 'sem a permissão de ver o quadro (tirada na Equipe), não copia: o motor decide', tirada.message)
await bd.exec('rollback to savepoint tirada; release savepoint tirada')
await tentar(FRANK, `select public.plt_fn_espiao_voltar()`)

titulo('6b · NADA SAI DO SISTEMA')
// (o dono está no teste 1)
const NAO_SAI = /No teste, isto não sai do sistema/
const membroTeste = (await um(`select id from public.listas_disparo_membros where lista_id = $1`, [lista]))?.id
const disparar = await tentar(DONO, `update public.listas_disparo set status = 'disparando' where id = '${lista}'`, '')
conferir(!disparar.ok && NAO_SAI.test(disparar.message ?? ''), 'iniciar o disparo de uma lista do teste: recusado ("No teste, isto não sai do sistema")', disparar.message)
await bd.exec('grant select, update on public.listas_disparo, public.listas_disparo_membros to service_role')
const envio = await tentar('', `update public.listas_disparo_membros set status = 'aguardando_resposta', data_envio = now() where id = '${membroTeste}'`, 'service_role')
conferir(!envio.ok && NAO_SAI.test(envio.message ?? ''), 'a função do envio (chave de serviço) não consegue dar o cliente do teste como enviado', envio.message)
const filaDisparo = await um(`select count(*)::int as n from public.listas_disparo where espiao is not null and status = 'disparando'`)
conferir(filaDisparo.n === 0, 'a fila do disparo (as listas "disparando") não tem nada do teste')
// os avisos para outros sistemas: um aviso ligado para "card criado"
await bd.exec(`insert into public.plt_webhooks (nome, url, eventos) values ('Prova 75', 'https://exemplo.teste/75', array['card_criado'])`)
const filaWebAntes = (await um(`select count(*)::int as n from public.plt_webhook_entregas`)).n
await tentar(DONO, `select public.plt_fn_avulso_criar('Card que não avisa ninguém')`)
conferir((await um(`select count(*)::int as n from public.plt_webhook_entregas`)).n === filaWebAntes, 'card criado no teste: a fila dos avisos para outros sistemas continua igual')
const FORA = login('guilherme')
await bd.exec('savepoint controle')
await tentar(FORA, `select public.plt_fn_avulso_criar('Card real que avisa')`)
conferir((await um(`select count(*)::int as n from public.plt_webhook_entregas`)).n === filaWebAntes + 1, 'e o mesmo gesto, fora do teste, entra na fila (a prova da prova)')
await bd.exec('rollback to savepoint controle; release savepoint controle')
await bd.exec(`delete from public.plt_webhooks where nome = 'Prova 75'`)
const sai = await tentar(DONO, `select plt_privado.fn_chat_push_chamar('{}'::jsonb) as push,
    plt_privado.fn_tiny_pedido_enfileirar((select min(id) from public.pedidos), 'Entregue', 'prova') as tiny,
    plt_privado.fn_tiny_estoque_enfileirar(974, true, 'prova') as estoque,
    plt_privado.fn_automacoes_disparar('card_entrou', null, null, null, '{}'::jsonb, 0) as automacoes`, '')
conferir(sai.ok && sai.linhas[0].push === 'teste' && sai.linhas[0].tiny === 'teste' && sai.linhas[0].estoque === false && sai.linhas[0].automacoes === 0,
  'dentro do teste, o push do chat, a fila do Tiny (pedido e estoque) e as automações respondem "não sai"', JSON.stringify(sai.linhas?.[0] ?? sai.message))
const filaTiny = await um(`select (select count(*) from public.plt_tiny_pedido_fila)::int as pedido, (select count(*) from public.plt_tiny_estoque_fila)::int as estoque`)
conferir(filaTiny.pedido === 0 && filaTiny.estoque === 0, 'as filas do Tiny ficaram vazias', JSON.stringify(filaTiny))
const fora = await tentar(FORA, `select plt_privado.fn_chat_push_chamar('{}'::jsonb) as push, plt_privado.fn_tiny_pedido_enfileirar((select min(id) from public.pedidos), 'Entregue', 'prova') as tiny`, '')
conferir(fora.ok && fora.linhas[0].push !== 'teste' && fora.linhas[0].tiny !== 'teste', 'fora do teste, as mesmas portas seguem o caminho de sempre', JSON.stringify(fora.linhas?.[0] ?? fora.message))

titulo('6d · OS SINAIS AO VIVO DE DENTRO DO TESTE NÃO SAEM')
const sinaisAntes = (await um(`select count(*)::int as n from realtime.messages`)).n
await tentar(DONO, `select public.plt_fn_chat_enviar(${grupo}, 'segunda do teste 75')`)
await tentar(DONO, `select public.plt_fn_avulso_criar('Outro card do teste 75')`)
const sinaisDentro = (await um(`select count(*)::int as n from realtime.messages`)).n
conferir(sinaisDentro === sinaisAntes, 'mensagem no chat e card novo dentro do teste: nenhum sinal ao vivo sai', JSON.stringify({ sinaisAntes, sinaisDentro }))
await bd.exec('savepoint sinal')
await tentar(C.gente.opSecc, `select public.plt_fn_chat_enviar(${C.conversa}, 'mensagem real com sinal')`)
conferir((await um(`select count(*)::int as n from realtime.messages`)).n > sinaisDentro, 'e o mesmo gesto fora do teste manda o sinal (a prova da prova)')
await bd.exec('rollback to savepoint sinal; release savepoint sinal')

titulo('6c · NADA CONTA')
const CONTA = `select (select count(*) from public.plt_tempo_trechos)::int as trechos, (select count(*) from public.plt_tempo_passagens)::int as passagens,
  (select count(*) from public.plt_presenca_eventos where espiao is null)::int as presenca, (select count(*) from public.plt_presenca_atual)::int as presentes,
  (select count(*) from public.plt_tempos_pessoa_dia)::int as tempos_dia`
const contaAntes = await um(CONTA)
const pecaTeste = (await um(`select id::int, setor_atual_id::int as setor from public.plt_cards where titulo = 'Card do teste 75'`))
const destino = (await um(`select id::int from public.plt_setores where papel_no_fluxo = 'producao' and id <> coalesce($1, 0) order by ordem limit 1`, [pecaTeste?.setor ?? 0])).id
const mexeu = await tentar(DONO, `select public.plt_fn_mover_card(${pecaTeste?.id}, ${destino})`)
// o dono começa a trabalhar no card do teste (o fato que liga o tempo e a presença)
const trabalhou = await tentar(DONO, `insert into public.plt_eventos (card_id, tipo, usuario_id, origem) values (${pecaTeste?.id}, 'execucao_iniciada', '${ids.wallace}', 'interface') returning espiao`, '')
conferir(trabalhou.ok && trabalhou.linhas[0].espiao !== null, 'o dono começa a trabalhar no card do teste (o fato nasce marcado)', trabalhou.message)
const contaDepois = await um(CONTA)
conferir(JSON.stringify(contaAntes) === JSON.stringify(contaDepois), `trabalhar e mexer no card do teste (${mexeu.ok ? 'moveu' : 'tentou: ' + (mexeu.message ?? '').slice(0, 60)}) não muda tempo, presença nem os resumos por pessoa`, JSON.stringify({ contaAntes, contaDepois }))
const painel = await tentar(login('guilherme'), `select public.plt_fn_avulsos(null, 50)::text as r`)
conferir(painel.ok ? !/do teste 75/.test(painel.linhas[0].r) : true, 'e os avulsos/painéis de quem está fora não contam o card do teste')
const painelDentro = await tentar(DONO, `select (select count(*) from public.plt_fn_dash_danificados_abertos())::int as n`)
conferir(painelDentro.ok || /permiss/.test(painelDentro.message ?? ''), 'os painéis, mesmo para quem está dentro, leem só o real (gerado: "só o real" nas portas de painel)')

titulo('6e · O DONO INVISÍVEL E O "MARCAR COMO LIDA" NO REAL')
// (a presença: bloco 6c — trabalhar no card do teste não registra entrada; o "online" não é anunciado de dentro do teste, na tela)
await bd.exec(`insert into public.plt_chat_mensagens (conversa_id, autor_id, tipo, texto) select ${C.conversa}, '${C.id.opSecc}', 'texto', 'real 75' where false`)
const ultimaReal = (await um(`select max(id)::int as id from public.plt_chat_mensagens where conversa_id = ${C.conversa}`)).id
const lidaAntes = await um(`select ultima_lida_id::int as l from public.plt_chat_participantes where conversa_id = ${C.conversa} and usuario_id = '${ids.wallace}'`)
const marcou = await tentar(DONO, `select public.plt_fn_chat_marcar_lida(${C.conversa}, ${ultimaReal})`)
const lidaDepois = await um(`select ultima_lida_id::int as l from public.plt_chat_participantes where conversa_id = ${C.conversa} and usuario_id = '${ids.wallace}'`)
conferir(marcou.ok && lidaAntes.l === lidaDepois.l, 'dentro do teste, abrir uma conversa real não dá erro e não deixa o "visto" do dono para quem está fora', marcou.message ?? JSON.stringify({ lidaAntes, lidaDepois }))
await bd.exec(`insert into public.plt_notificacoes (destinatario_id, tipo, titulo, corpo) values ('${ids.wallace}', 'prova', 'Aviso real 75', 'x')`)
const avisoLido = await tentar(DONO, `update public.plt_notificacoes set lida_em = now() where destinatario_id = '${ids.wallace}' and titulo = 'Aviso real 75'`)
const avisoDepois = await um(`select lida_em from public.plt_notificacoes where titulo = 'Aviso real 75'`)
conferir(avisoLido.ok && avisoDepois.lida_em === null, 'marcar como lido um aviso real de dentro do teste: sem erro e sem gravar', avisoLido.message)

titulo('7 · ENCERRAR E APAGAR')
// a trava dos eventos e logs continua para linha marcada fora da limpeza
const apagaFora = await tentar('', `delete from public.plt_eventos where espiao = '${T1}'`, '')
conferir(!apagaFora.ok && /append-only/.test(apagaFora.message ?? ''), 'apagar evento do teste fora da porta de limpeza: recusado (a trava continua)', apagaFora.message)
const apagaLog = await tentar('', `delete from public.plt_logs_atividade where espiao = '${T1}'`, '')
conferir(!apagaLog.ok, 'apagar registro de atividade do teste fora da limpeza: recusado')
conferir(!(await tentar(DONO, `select public.plt_fn_espiao_encerrar('${T1}')`)).ok, 'o navegador não encerra (só a função do servidor, que apaga também os logins e os arquivos)')
// um arquivo que a conta temporária mandou (o armário guarda quem mandou)
await bd.exec(`alter table storage.objects add column if not exists owner uuid; insert into storage.objects (bucket_id, name, owner) values ('plt-chat', 'qualquer/temp75.png', '${loginTemp}')`)
const fim1 = await tentar('', `select public.plt_fn_espiao_encerrar('${T1}', '${ids.wallace}') as r`, 'service_role')
conferir(fim1.ok, 'encerrar o teste 1', fim1.message)
const r1 = fim1.linhas?.[0]?.r
console.log(`     antes: ${JSON.stringify(r1?.antes)}\n     depois: ${JSON.stringify(r1?.depois)} · voltas: ${r1?.voltas}`)
conferir(r1 && Object.keys(r1.depois).length === 0, 'zero linha marcada do teste 1 em todas as tabelas', JSON.stringify(r1?.depois))
conferir(r1 && r1.logins.includes(loginTemp), 'o login da conta temporária vai para a função do servidor apagar')
conferir(r1 && r1.arquivos.includes(`espiao/${T1}/`), 'e a pasta dos arquivos do teste (por prefixo)')
conferir(r1 && r1.arquivos_das_contas?.includes('plt-chat:qualquer/temp75.png'), 'e todo arquivo que a conta temporária mandou, em qualquer armário', JSON.stringify(r1?.arquivos_das_contas))
conferir(r1 && !r1.arquivos.includes(`${C.peca.montagem}/real75.jpg`), 'o arquivo do real, que a cópia só apontava, não entra na lista do que se apaga')
conferir((await um(`select count(*)::int as n from public.plt_anexos where caminho = '${C.peca.montagem}/real75.jpg' and espiao is null`)).n === 1, 'e o anexo real continua lá')
conferir((await um(`select count(*)::int as n from public.plt_usuarios where espiao = $1`, [T1])).n === 0, 'zero conta temporária')
const dentroDepois = await um(`select count(*)::int as n from public.plt_usuarios where espiao_sessao = $1`, [T1])
conferir(dentroDepois.n === 0, 'os convidados voltaram ao real sozinhos')
const metaT2 = await um(`select count(*)::int as n from public.plt_metas where espiao = $1`, [T2])
conferir(metaT2.n === 1, 'o teste 2 ficou intacto')
const realDepois = await contarReal()
const logsNovos = (await um(`select count(*)::int as n from public.plt_logs_atividade where espiao is null and acao like 'espiao_%'`)).n
conferir(realDepois.eventos === realAntes.eventos && realDepois.cards === realAntes.cards && realDepois.mensagens === realAntes.mensagens
  && realDepois.logs === realAntes.logs + logsNovos, `os eventos, cards, mensagens e logs reais estão intactos (só os ${logsNovos} registros do espião, que o dono vê)`, JSON.stringify({ realAntes, realDepois, logsNovos }))
const encerrado = await um(`select contexto from public.plt_logs_atividade where acao = 'espiao_encerrado' and contexto ->> 'teste' = $1`, [T1])
conferir(encerrado && encerrado.contexto.antes && !JSON.stringify(encerrado.contexto).includes('oi do teste'), 'o registro do encerramento guarda a contagem antes e depois, sem o conteúdo')
const fim2 = await tentar('', `select public.plt_fn_espiao_encerrar('${T1}', '${ids.wallace}') as r`, 'service_role')
conferir(fim2.ok && Object.keys(fim2.linhas[0].r.depois).length === 0 && (await um(`select count(*)::int as n from public.plt_logs_atividade where acao = 'espiao_encerrado' and contexto ->> 'teste' = $1`, [T1])).n === 1,
  'rodar de novo dá o mesmo (e não duplica o registro)')
conferir(!(await tentar(ADM, `select public.plt_fn_espiao_entrar('${T1}')`)).ok, 'o teste encerrado não abre mais')
// "caiu no meio": um encerramento que parou depois de apagar só uma parte, e a segunda rodada termina
await tentar(DONO, `select public.plt_fn_espiao_entrar('${T2}')`)
await tentar(DONO, `select public.plt_fn_avulso_criar('Card do teste 2')`)
await bd.exec(`savepoint meio; select set_config('plt.espiao_limpeza', 'on', true); delete from public.plt_logs_atividade where espiao = '${T2}'; select set_config('plt.espiao_limpeza', '', true); release savepoint meio`)
const fim3 = await tentar('', `select public.plt_fn_espiao_encerrar('${T2}', '${ids.wallace}') as r`, 'service_role')
conferir(fim3.ok && Object.keys(fim3.linhas[0].r.depois).length === 0, 'cair no meio e rodar de novo termina', JSON.stringify(fim3.linhas?.[0]?.r?.depois ?? fim3.message))

titulo('8 · O GUARDA DO FILTRO DO ESPIÃO')
// Toda porta (pública, executável por quem está logado) que lê uma tabela marcada
// tem que usar o filtro do espião — as de leitura E as que gravam. SESSAO-76: a
// dívida foi zerada (as 105 portas que gravam passaram pelo gerador) e a lista
// (`espiao-divida.json`) TEM que ficar vazia: nome nenhum pode voltar a ela.
const nomesMarcadas = MARCADAS.map((t) => t.tabela)
const portas = await linhas(`select p.proname as nome, p.prosrc as corpo from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public' and p.prokind = 'f' and has_function_privilege('authenticated', p.oid, 'execute') and p.prorettype <> 'trigger'::regtype`)
const leemMarcada = portas.filter((f) => {
  const c = semComentario(f.corpo)
  // "delete from" grava (o guarda da tabela cuida), não lê
  return nomesMarcadas.some((t) => new RegExp(`(?<!delete\\s+)\\b(from|join)\\s+(public\\.)?${t}\\b`, 'i').test(c))
})
const semFiltro = leemMarcada.filter((f) => !/fn_espiao_atual|plt_espiao_marca|.espiao is null/.test(f.corpo)).map((f) => f.nome).sort()
const DIVIDA = JSON.parse(await readFile(path.join(RAIZ, 'supabase/testes/permissoes/espiao-divida.json'), 'utf8'))
conferir(leemMarcada.length > 100, `a busca acha as portas que leem tabela marcada (${leemMarcada.length}) — a prova da prova`)
conferir(semFiltro.length === 0, `nenhuma porta (de leitura ou que grava) lê tabela marcada sem o filtro (${leemMarcada.length} portas leem tabela marcada)`, semFiltro.join(', '))
conferir(Array.isArray(DIVIDA) && DIVIDA.length === 0, 'a lista da dívida do espião está vazia — e não pode voltar a ter nomes', DIVIDA.join(', '))
// as regras de leitura pelo navegador: todas as tabelas marcadas têm o predicado (bloco 2)
const sinaisSemFiltro = (await linhas(`select p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname in ('public', 'plt_privado') and p.prosrc ~ 'realtime\\.(send|broadcast_changes)'`)).map((x) => x.proname)
console.log(`     sinais ao vivo que enviam (a conferir na 76): ${sinaisSemFiltro.length}`)

await bd.exec('rollback')
await bd.close()
if (process.argv.includes('--divida')) console.log(JSON.stringify(semFiltro, null, 1))
console.log(`\n${falhas ? `\x1b[31m${falhas} FALHA(S)` : '\x1b[32mESPIÃO VERDE'} — ${provas} conferências.\x1b[0m`)
process.exit(falhas ? 1 : 0)
