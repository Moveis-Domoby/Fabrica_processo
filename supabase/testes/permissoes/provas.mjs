/**
 * SESSAO-74 · AS PROVAS DAS PERMISSÕES (banco local, sem tocar em Supabase nenhum)
 *
 *   node supabase/testes/permissoes/provas.mjs      (também roda em npm run test:banco)
 *
 *  1 · o guarda: nenhuma regra fora do motor
 *  2 · o catálogo do código = o do banco; nenhuma permissão sem porta
 *  3 · ninguém perdeu nada: a regra ANTIGA de verdade × o motor novo, pessoa a pessoa
 *  4 · os 7 casos da investigação, com o nome de cada um
 *  5 · os públicos de aviso iguais
 *  6 · a matriz: cada permissão × cada nível, chamando a porta de verdade
 *  7 · o alcance: o setor dela e o dos outros, o card dela e o dos outros, a rota dela e a dos outros
 *  8 · a hierarquia e o super admin invisível
 *  9 · o sistema passa, o visitante não
 */
import { readFile, readdir, writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import path from 'node:path'
import { montarBanco, RAIZ, renovar } from './montar-banco.mjs'
import { RETRATO, login } from './retrato.mjs'
import { CENARIOS, montarCenario } from './cenarios.mjs'

const importar = (p) => import(pathToFileURL(path.join(RAIZ, p)).href)
const { CATALOGO } = await importar('src/permissoes/catalogo.ts')
const { EXCECOES } = await importar('supabase/testes/permissoes/excecoes.mjs')
const PRIMEIRA = '20261211100000_plt_permissoes_motor'
const CODIGOS = CATALOGO.map((c) => c.codigo)
const POR = new Map(CATALOGO.map((c) => [c.codigo, c]))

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

// ------------------------------------------------------------ o banco de ANTES
let bd = await montarBanco({ ate: PRIMEIRA })
const linhas = async (sql, p) => (await bd.query(sql, p)).rows
const um = async (sql, p) => (await linhas(sql, p))[0]
const como = (auth) => bd.query("select set_config('request.jwt.claim.sub', $1, false)", [auth ?? ''])

for (const r of RETRATO) {
  const n = RETRATO.indexOf(r)
  await bd.query(
    `insert into public.plt_usuarios (id, auth_user_id, nome, email, cpf, usuario, papel, super_admin, modulos, conta_tablet, pode_auxiliar, ativo, senha_padrao)
     values ($1, $2, $12, $4, $5, $3, $6, $7, $8, $9, $10, $11, false)`,
    [r.id, login(r.usuario), r.usuario, `${r.usuario}@retrato.teste`, r.conta_tablet ? null : `740000000${String(n).padStart(2, '0')}`, r.papel, r.super_admin, r.modulos, r.conta_tablet, r.pode_auxiliar, r.ativo, r.nome ?? r.usuario])
  for (const s of r.setores)
    await bd.query(`insert into public.plt_usuario_setores (usuario_id, setor_id, lider_do_setor) select $1, id, $3 from public.plt_setores where codigo = $2`, [r.id, s.codigo, s.gestor])
}

/** A regra antiga DE VERDADE: as funções velhas, respondendo como cada pessoa. */
async function regrasAntigas(r) {
  await como(login(r.usuario))
  const x = await um(`
    select plt_privado.fn_usuario_atual() is not null as vivo, plt_privado.fn_eh_admin() as admin, plt_privado.fn_eh_super_admin() as super,
           plt_privado.fn_eh_lider_de_algum() as lider, plt_privado.fn_pode_mover_para_fila('${r.id}') as fila,
           plt_privado.fn_pode_ver_expedicao() as logistica, plt_privado.fn_tem_modulo('fabrica') as mod_fabrica,
           plt_privado.fn_tem_modulo('comercial') as comercial, plt_privado.fn_eh_entregador('${r.id}') as entregas,
           plt_privado.fn_tem_modo_tv('${r.id}') as tv, plt_privado.fn_eh_so_tv('${r.id}') as so_tv,
           plt_privado.fn_aviso_publico_de('admin', '${r.id}') as p_admin, plt_privado.fn_aviso_publico_de('lideranca', '${r.id}') as p_lideranca,
           plt_privado.fn_aviso_publico_de('logistica', '${r.id}') as p_logistica, plt_privado.fn_aviso_publico_de('pcp', '${r.id}') as p_pcp`)
  await como('')
  const vivo = x.vivo
  return {
    publicos: { admin: x.p_admin, lideranca: x.p_lideranca, logistica: x.p_logistica, pcp: x.p_pcp },
    regras: {
      todos: vivo, pessoa: vivo && !r.conta_tablet, admin: x.admin, super: x.super, lider: x.lider, fila: x.fila, logistica: x.logistica,
      // a tela mandava o nível logística e o tablet de volta: dashboards nunca foram deles
      fabrica: vivo && x.mod_fabrica && r.papel !== 'logistica' && !r.conta_tablet, comercial: vivo && x.comercial, entregas: x.entregas,
      tv: x.tv, so_tv: vivo && x.so_tv, auxiliar: vivo && r.pode_auxiliar, pcp: vivo && x.p_pcp && !x.admin,
      executor: vivo && r.papel !== 'logistica' && !r.conta_tablet, nivel_logistica: vivo && r.papel === 'logistica', nivel_producao: vivo && r.papel === 'producao',
      tablet: vivo && r.conta_tablet, so_entregas: vivo && r.modulos.includes('entregas') && !r.modulos.includes('fabrica') && r.papel !== 'admin',
    },
  }
}
const ANTES = new Map()
for (const r of RETRATO) ANTES.set(r.usuario, await regrasAntigas(r))

// SESSAO-81: as funções que já existiam antes da troca (para achar as novas das sessões 74 em diante)
const FUNCOES_DE_ANTES = new Set((await linhas(`select p.oid::regprocedure::text as f from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname in ('public', 'plt_privado')`)).map((x) => x.f))

// ----------------------------------------------------------------- a troca
for (const a of (await readdir(path.join(RAIZ, 'supabase/migrations'))).filter((f) => f >= PRIMEIRA && !f.includes('plt_82c_vendedores_tiny')).sort())
  await bd.exec(await readFile(path.join(RAIZ, 'supabase/migrations', a), 'utf8'))

titulo('1 · O GUARDA: nenhuma regra fora do motor')
const NUCLEO = new Set(['fn_usuario_gestor_do_setor', 'fn_setores_que_giro', 'fn_lider_do_setor', 'fn_meus_vinculos', 'fn_usuario_alcanca',
  // (SESSAO-81: a regra de reserva e "quem tinha o quê antes" saíram com a limpeza; o gatilho do cadastro não lê mais nada antigo)
  'plt_fn_equipe_abertura',
  // SESSAO-81: o guarda da limpeza procura as colunas antigas pelo nome (é ele que as cita)
  'fn_colunas_antigas_citadas',
  // SESSAO-76c: a recusa em português da gravação direta lê a coluna "gestor do setor" DA LINHA (o vínculo
  // que se está gravando) para a mesma regra da tabela — não é a regra antiga
  'fn_recusa_em_portugues'])
const PROIBIDAS = /\b(fn_eh_admin|fn_eh_super_admin|fn_eh_lider\w*|fn_tem_modulo|fn_eh_logistica|fn_eh_so_tv|fn_eh_entregador|fn_tem_modo_tv|fn_pode_ver_expedicao|fn_pode_editar_card|fn_pode_mexer_entrega|fn_negar_sem_modulo|fn_tempo_so_admin|fn_chat_eh_lider|fn_setores_dashboard|fn_setores_que_lidero)\s*\(|\b(super_admin|modulos|lider_do_setor|pode_auxiliar|papel)\b/g
export function usosProibidos(corpo) {
  // 'super_admin' entre aspas é o NOME do nível novo (linguagem do motor), não a coluna antiga
  return [...semComentario(corpo).replace(/'super_admin'/g, '').matchAll(PROIBIDAS)].map((m) => (m[1] ?? m[2]))
}
const FUNCOES = await linhas(`select n.nspname as esquema, p.proname as nome, p.oid::regprocedure::text as assinatura, p.prosrc as corpo, p.provolatile as vol,
    p.prosecdef as definer, coalesce(p.proargnames, '{}') as nomes, coalesce(p.proargmodes::text[], '{}') as modos, p.proretset as conjunto,
    array(select format_type(t, null) from unnest(p.proargtypes) with ordinality x (t, i) order by i) as tipos,
    has_function_privilege('authenticated', p.oid, 'execute') as logado, has_function_privilege('anon', p.oid, 'execute') as visitante,
    p.prorettype = 'trigger'::regtype as gatilho
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
 where n.nspname in ('public', 'plt_privado') and p.prokind = 'f' and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e') order by 1, 2, 3`)
const POLITICAS = await linhas(`select schemaname || '.' || tablename || '.' || policyname as nome, cmd, coalesce(qual, '') || ' ' || coalesce(with_check, '') as corpo from pg_policies`)
const reprovadas = []
const vistas = new Set()
for (const f of FUNCOES) {
  if (NUCLEO.has(f.nome)) continue
  const usos = usosProibidos(f.corpo)
  if (!usos.length) continue
  const ex = EXCECOES[f.nome]
  if (ex && usos.every((u) => u === 'papel') && usos.length === ex[0]) { vistas.add(f.nome); continue }
  reprovadas.push(`${f.nome}: ${[...new Set(usos)].join(', ')} (${usos.length})`)
}
if (process.argv.includes('--contar')) console.log(reprovadas.join('\n'))
conferir(reprovadas.length === 0, `as ${FUNCOES.length} funções perguntam ao motor (${vistas.size} exceções justificadas: o "papel" delas é outra coisa)`, reprovadas.slice(0, 12).join(' | '))
conferir(Object.keys(EXCECOES).every((n) => vistas.has(n)), 'nenhuma exceção sobrando na lista', Object.keys(EXCECOES).filter((n) => !vistas.has(n)).join(', '))
// (entregar a marca da LINHA ao motor não é decidir por ela)
const polRuins = POLITICAS.filter((p) => usosProibidos(p.corpo.replace(/fn_pode_vincular\([^)]*\)/g, 'motor')).length)
conferir(polRuins.length === 0, `as ${POLITICAS.length} políticas perguntam ao motor`, polRuins.map((p) => p.nome).join(', '))
const migr = await readdir(path.join(RAIZ, 'supabase/migrations'))
const politicas74 = await readFile(path.join(RAIZ, 'supabase/migrations', migr.find((f) => f.includes('permissoes_politicas'))), 'utf8')
// SESSAO-81: as atualizações da sessão que o bloco 10 roda de novo, e o gatilho do cadastro de 11/12 (o que lia as colunas)
const migr81 = async (pedaco) => (await readFile(path.join(RAIZ, 'supabase/migrations', migr.find((f) => f.includes(pedaco))), 'utf8')).replace(/\r/g, '')
const TABLETS_SEM_CHAT = await migr81('plt_81_tablets_sem_chat')
const LIMPEZA_APAGA = await migr81('plt_81_limpeza_apaga_colunas')
// SESSAO-82c: a atualização dos vendedores roda no bloco 11 (fora da montagem, para provar o antes e o depois)
const VENDEDORES_TINY = await migr81('plt_82c_vendedores_tiny')
const MOTOR_DE_1112 = (await migr81('plt_permissoes_motor')).split('create or replace function plt_privado.fn_usuario_permissoes() returns trigger')[1].split('-- Mudou o cargo')[0]
const armarioVelho = []
for (const a of migr.filter((f) => f < PRIMEIRA).sort()) {
  const t = semComentario(await readFile(path.join(RAIZ, 'supabase/migrations', a), 'utf8'))
  for (const m of t.matchAll(/create policy (\w+) on storage\.objects([\s\S]*?);/g)) {
    const i = armarioVelho.findIndex((x) => x.nome === m[1])
    if (i >= 0) armarioVelho.splice(i, 1)
    armarioVelho.push({ nome: m[1], corpo: m[2] })
  }
}
const armarioSemTroca = armarioVelho.filter((p) => usosProibidos(p.corpo).length && !politicas74.includes(`create policy ${p.nome} on storage.objects`))
conferir(armarioVelho.length >= 15 && armarioSemTroca.length === 0, `as ${armarioVelho.length} regras do armário de arquivos: as que decidiam por papel foram trocadas`, armarioSemTroca.map((p) => p.nome).join(', '))
conferir(usosProibidos("select u.papel = 'admin' from x u where plt_privado.fn_eh_admin()").length === 2, 'o guarda reprova uma porta com a regra velha (prova do próprio guarda)')
const semExecute = await linhas(`select p.oid::regprocedure::text as f from pg_proc p join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'plt_privado' and not has_function_privilege('authenticated', p.oid, 'execute')
    and exists (select 1 from pg_policies pp where coalesce(pp.qual, '') || coalesce(pp.with_check, '') ~ ('\\m' || p.proname || '\\('))`)
conferir(semExecute.length === 0, 'toda função usada em política tem execute para quem está logado (E-391)', JSON.stringify(semExecute))
const repetidas = FUNCOES.filter((f) => f.esquema === 'public' && /^plt_fn_(cargo|area|pessoa_(cargo|ajustar|permissoes)|equipe)/.test(f.nome)).map((f) => f.nome)
conferir(new Set(repetidas).size === repetidas.length, 'cada porta nova tem uma versão só')

titulo('2 · O CATÁLOGO: o do código e o do banco são iguais; nada sem porta')
const doBanco = await linhas(`select codigo, grupo, area, tela, acao, nivel, so_super, explicita, modo, reservada from plt_privado.fn_catalogo()`)
const doCodigo = CATALOGO.map((c) => ({ codigo: c.codigo, grupo: c.grupo, area: c.area, tela: c.tela, acao: c.acao, nivel: c.nivel, so_super: !!c.soSuper, explicita: !!c.explicita, modo: c.modo ?? null, reservada: !!c.reservada }))
conferir(JSON.stringify(doBanco) === JSON.stringify(doCodigo), `as ${doCodigo.length} permissões batem, campo a campo`)
conferir(new Set(CODIGOS).size === CODIGOS.length && CODIGOS.every((c) => /^[a-z_]+(\.[a-z_]+)+$/.test(c)), 'nenhum código repetido ou torto')
const FORA_DA_CONTA = new Set(['fn_catalogo', 'fn_permissoes_da_regra'])
const textoBanco = FUNCOES.filter((f) => !FORA_DA_CONTA.has(f.nome)).map((f) => semComentario(f.corpo)).join('\n') + POLITICAS.map((p) => p.corpo).join('\n') + politicas74
const usados = new Set([...textoBanco.matchAll(/'((?:producao|pcp|pedidos|logistica|rotas|comercial|dashboards|chat|inicio|configuracoes|avisos|modos|super|produtos)\.[a-z_.]+[a-z])'/g)].map((m) => m[1]))
usados.delete('pedidos.pesquisa.php') // endereço da API do Tiny
for (const c of ['produtos.pesquisa.php', 'produtos.categorias.arvore.php']) usados.delete(c) // SESSAO-88: idem (o prefixo produtos é do catálogo agora)
const inexistentes = [...usados].filter((c) => !POR.has(c))
conferir(inexistentes.length === 0, `os ${usados.size} códigos citados no banco existem no catálogo`, inexistentes.join(', '))
async function textoDe(pasta, r) {
  for (const e of await readdir(path.join(RAIZ, pasta), { withFileTypes: true })) {
    if (e.isDirectory()) await textoDe(`${pasta}/${e.name}`, r)
    else if (/\.tsx?$/.test(e.name) && !/\.test\./.test(e.name) && !`${pasta}/${e.name}`.startsWith('src/permissoes/catalogo')) r.push(await readFile(path.join(RAIZ, pasta, e.name), 'utf8'))
  }
  return r
}
const textoTela = (await textoDe('src', [])).join('\n')
// SESSAO-75: as funções do servidor também são portas (perguntam ao motor por plt_fn_servidor_pode)
const textoServidor = (await textoDe('supabase/functions', [])).join('\n')
const usadosNoServidor = new Set([...textoServidor.matchAll(/'((?:comercial|configuracoes)\.[a-z_.]+[a-z])'/g)].map((m) => m[1]))
const semUso = CATALOGO.filter((c) => !c.reservada && !c.modo && (c.soTela ? !textoTela.includes(`'${c.codigo}'`) : !usados.has(c.codigo) && !usadosNoServidor.has(c.codigo)))
conferir(semUso.length === 0, 'toda permissão (menos as reservadas) é usada por uma porta; as "só de tela", por uma tela', semUso.map((c) => c.codigo).join(', '))
const recusaCodigo = await erroDe(`update public.plt_cargos set permissoes = permissoes || array['nao.existe'] where chave = 'operador_loja'`)
conferir(/não existe no catálogo/.test(recusaCodigo?.message ?? ''), 'o banco recusa um código fora do catálogo no cargo', recusaCodigo?.message)
const recusaExtra = await erroDe(`update public.plt_usuarios set permissoes_extra = array['nao.existe'] where usuario = 'gessica'`)
conferir(/não existe no catálogo/.test(recusaExtra?.message ?? ''), 'e no ajuste de uma pessoa', recusaExtra?.message)

// SESSAO-81: o bloco 3 ("ninguém perdeu nada": a regra antiga de verdade × o motor novo, a
// conversão rodada duas vezes e a regra de reserva em todas as misturas) cumpriu o papel dele
// na conversão de 08/12 e SAIU: a limpeza apagou a regra de reserva e as colunas de onde ele
// tirava o "antes" no banco de depois. O retrato de antes continua servindo ao bloco 5.
titulo('3 · OS ARQUIVADOS SEGUEM SEM ACESSO')
const inativos = await linhas(`select usuario from public.plt_usuarios u where not u.ativo and plt_privado.fn_usuario_pode(u.id, 'chat.conversar')`)
conferir(inativos.length === 0, 'os arquivados seguem sem acesso nenhum')

titulo('5 · OS PÚBLICOS DE AVISO de cada pessoa são os de antes')
for (const pub of ['admin', 'lideranca', 'logistica', 'pcp']) {
  const agora = new Map((await linhas(`select usuario, plt_privado.fn_aviso_publico_de($1, id) as v from public.plt_usuarios`, [pub])).map((x) => [x.usuario, x.v]))
  // o arquivado nunca recebeu (todo envio confere se está ativo): o motor já responde não
  // SESSAO-82 (D-622, o dono, 14/12): os vendedores saem dos avisos da logística — a única mudança esperada
  const SAIRAM = pub === 'logistica' ? ['gabrielmorais', 'gessica'] : []
  const mudou = RETRATO.filter((r) => r.ativo && agora.get(r.usuario) !== ANTES.get(r.usuario).publicos[pub]).map((r) => r.usuario)
  const inesperado = mudou.filter((u) => !SAIRAM.includes(u))
  const saiu = SAIRAM.every((u) => agora.get(u) === false)
  conferir(inesperado.length === 0 && saiu, `público "${pub}": ${[...agora.values()].filter(Boolean).length} pessoas, as mesmas${SAIRAM.length ? ' (menos os vendedores, que saíram — o dono, 14/12)' : ''}`, [...inesperado, ...(saiu ? [] : ['os vendedores continuam'])].join(', '))
}

// --------------------------------------------------------------- o cenário
/** Roda um comando como a pessoa, desfaz tudo e diz o que aconteceu. */
async function tentar(auth, sql, papel = 'authenticated', antes = null) {
  await bd.exec('savepoint tentativa')
  try {
    if (antes) await bd.exec(antes)
    await como(auth)
    if (papel) await bd.exec(`set local role ${papel}`)
    const r = await bd.query(sql)
    return { ok: true, linhas: r.rows, n: r.affectedRows }
  } catch (e) {
    return { ok: false, codigo: e.code, message: e.message, negado: e.code === '42501' }
  } finally {
    await bd.exec('rollback to savepoint tentativa; release savepoint tentativa; reset role')
    await como('')
  }
}
async function erroDe(sql) {
  await bd.exec('begin')
  try { await bd.exec(sql); return null } catch (e) { return e } finally { await bd.exec('rollback') }
}
await bd.exec('begin')
const C = await montarCenario(bd, { um, linhas, como, login })
const motorNovo = async () => {
  await bd.exec('commit')
  bd = await renovar(bd)
  await bd.exec('begin')
}

titulo('4 · OS 7 CASOS DA INVESTIGAÇÃO')
const L = (u) => login(u)
const pode = async (nome, quem, sql, papel) => {
  const r = await tentar(L(quem), sql, papel)
  conferir(r.ok, nome, r.message)
}
for (const [tela, sql] of [['PCP', `select public.plt_fn_pcp_quadro()`], ['Expedição', `select public.plt_fn_expedicao()`], ['Estoque', `select public.plt_fn_estoque()`],
  ['Rotas', `select public.plt_fn_rotas()`], ['Programação', `select public.plt_fn_programacao_candidatos()`], ['Pedidos', `select public.plt_fn_pedidos_lista()`]])
  await pode(`João Lucas abre ${tela}`, 'joaolucas', C.chamada(sql))
await pode('João Lucas programa um pedido', 'joaolucas', `select public.plt_fn_programar_entrega(${C.pedidoPronto}, current_date + 1, ${C.caminhao})`)
for (const [quem, setor] of [['geovanemarcos', 'fitamento'], ['joaopedro', 'limpeza_embalagem'], ['klebercosta', 'limpeza_embalagem']]) {
  const card = C.peca[setor]
  const id = RETRATO.find((r) => r.usuario === quem).id
  const tablet = setor === 'fitamento' ? 'tablet-s4' : 'tablet-s7'
  await pode(`${quem} trabalha na produção pelo PIN (${setor}): começa o card no tablet do setor`, tablet, `select plt_privado.fn_autor_do_gesto(${C.setor[setor]}, '${id}')`, '')
  await pode(`${quem} conclui a peça pelo PIN`, tablet, `select public.plt_fn_mover_card(${card}, ${C.setor.aguardo}, null, null, null, '${id}')`)
  await pode(`${quem} age fora dos setores dele pelo PIN (o auxiliar de hoje)`, 'tablet-s2', `select plt_privado.fn_autor_do_gesto(${C.setor.secc}, '${id}')`, '')
  await pode(`${quem} abre as Entregas do dia`, quem, `select public.plt_fn_entregas_do_dia()`)
}
await pode('Andson move e conclui na Limpeza', 'andsonfabio', `select public.plt_fn_concluir_producao(${C.peca.limpeza_embalagem})`)
const andson = await um(`select plt_privado.fn_usuario_pode(id, 'modos.tablet.abrir') as v from public.plt_usuarios where usuario = 'andsonfabio'`)
conferir(andson.v, 'Andson abre o modo tablet na própria conta')
await pode('na conta do Andson, o João Pedro se identifica pelo PIN e trabalha', 'andsonfabio', `select plt_privado.fn_autor_do_gesto(${C.setor.limpeza_embalagem}, '${RETRATO.find((r) => r.usuario === 'joaopedro').id}')`, '')
conferir((await tentar(L('andsonfabio'), `select plt_privado.fn_autor_do_gesto(${C.setor.limpeza_embalagem}, null)`, '')).negado, 'sem o PIN, o Andson continua só olhando (como hoje)')
for (const s of ['cnc', 'fitamento', 'furacao', 'montagem'])
  await pode(`Daniel opera na ${s}`, 'danielfelipe', `select public.plt_fn_mover_card(${C.peca[s]}, ${C.setor.limpeza_embalagem})`)
await pode('Daniel usa o "mover para a fila" na Limpeza, fora do setor que gere', 'danielfelipe', `select public.plt_fn_card_mover_para_fila(${C.peca.limpeza_embalagem}, ${C.setor.montagem}, null, 'faltou furar')`)
await pode('Vinícius registra a entrega de um pedido programado sem estar na equipe', 'viniciusmarcolino', `select public.plt_fn_registrar_entrega(${C.pedidoProgramado}, null, true)`)
await pode('Vinícius marca "não realizada"', 'viniciusmarcolino', C.chamada(`select public.plt_fn_entrega_nao_realizada(${C.pedidoProgramado}, ${C.motivoNaoEntregue ?? 'null'})`))
conferir((await um(`select 'modos.tv.botao' = any (permissoes_efetivas) as v from public.plt_usuarios where usuario = 'guilherme'`)).v
  && !(await um(`select 'modos.tv.botao' = any (permissoes_efetivas) as v from public.plt_usuarios where usuario = 'augusto'`)).v, 'Guilherme tem o botão da TV (e o Augusto não, como hoje)')
await pode('e os dois abrem a TV pelo endereço', 'augusto', `select public.plt_fn_modo_tv(${C.setor.montagem})`)

await motorNovo()
titulo('6 · A MATRIZ: cada permissão × cada nível, na porta de verdade')
// Uma pessoa por nível, com o cargo trocado a cada caso: TUDO menos a permissão × TUDO.
// A única diferença entre as duas chamadas é a permissão — o resultado tem que mudar.
const NIVEIS = ['operador', 'administrativo', 'gestor', 'admin']
const P = {}
for (const [i, nivel] of [...NIVEIS, 'super_admin'].entries()) {
  const auth = `74000000-0000-4000-8000-00000000000${i}`
  const cargo = nivel === 'super_admin' ? (await um(`select id::int from public.plt_cargos where chave = 'super_admin'`)).id
    : (await um(`insert into public.plt_cargos (nome, nivel, area, permissoes) values ($1, $2, 'producao', '{}') returning id::int`, [`Matriz ${nivel}`, nivel])).id
  const id = (await um(`insert into public.plt_usuarios (nome, email, cpf, usuario, auth_user_id, cargo_id, senha_padrao) values ($1, $1 || '@m.teste', $2, $1, $3, $4, false) returning id`,
    [`matriz.${nivel === 'super_admin' ? 'dono' : nivel}`, `7410000000${i}`, auth, cargo])).id
  // está em todos os setores, como gestor: a matriz prova a PERMISSÃO; o alcance é o bloco 7
  await bd.query(`insert into public.plt_usuario_setores (usuario_id, setor_id, lider_do_setor) select $1, id, true from public.plt_setores`, [id])
  P[nivel] = { auth, cargo, id }
}
const COMUNS = CATALOGO.filter((c) => !c.soSuper && !c.modo).map((c) => c.codigo)
const definir = async (nivel, lista) => {
  await bd.query(`update public.plt_cargos set permissoes = $1 where id = $2`, [lista, P[nivel].cargo])
}
/** A porta aceita QUALQUER uma da lista? Então o "sem" tira a lista toda e o "com" devolve só esta. */
function irmas(corpo, codigo) {
  const grupo = new Set([codigo])
  for (const m of semComentario(corpo).matchAll(/array\[([^\]]*)\]/g)) if (m[1].includes(`'${codigo}'`)) for (const c of m[1].matchAll(/'([^']+)'/g)) grupo.add(c[1])
  // SESSAO-76c (A-003): a porta do quadro aceita também quem espia com o PIN (num "or" à parte)
  if (/^producao\.quadro\.ver/.test(codigo)) grupo.add('producao.quadro.espiar_pin')
  return [...grupo].filter((c) => POR.has(c))
}
const resumo = (r) => (r.ok ? `ok:${JSON.stringify(r.linhas).replace(/"(agora|agora_ms|hoje_banco)":[^,}]+/g, '').length}:${r.n ?? ''}:${JSON.stringify(r.linhas)}` : `${r.codigo}:${r.message}`)
const porque = new Map()
const provadas = new Map()
let casos = 0
const furos = []
const muda = (a, b) => resumo(a) !== resumo(b) && !(a.ok && b.negado)
async function provar(codigo, porta, corpo, caso) {
  const c = POR.get(codigo)
  const grupo = irmas(corpo, codigo)
  // EU = a pessoa da vez; quem chama é ela, a chave de serviço em nome dela, ou um tablet com o PIN dela
  const ir = (n) => {
    const por = (x) => x?.replaceAll('EU_AUTH', P[n].auth).replaceAll('EU', P[n].id)
    return tentar(caso.auth === undefined ? P[n].auth : caso.auth, por(caso.sql), caso.papel, por(caso.antes))
  }
  const niveis = caso.niveis ?? NIVEIS
  if (c.soSuper) {
    await definir('admin', COMUNS)
    const sem = await ir('admin')
    const com = await ir('super_admin')
    casos += 2
    if (!muda(sem, com)) return false
    for (const n of ['operador', 'administrativo', 'gestor']) {
      await definir(n, COMUNS)
      casos += 1
      const r = await ir(n)
      if (r.ok && !sem.ok) furos.push(`${codigo} em ${porta}: ${n} passou`)
    }
    return true
  }
  let valeu = 0
  let ultimoSem = null
  for (const n of niveis) {
    const base = COMUNS.filter((x) => !grupo.includes(x))
    await definir(n, base)
    const sem = await ir(n)
    ultimoSem = sem
    await definir(n, [...base, codigo])
    const com = await ir(n)
    // a pessoa personalizada: a mesma permissão, agora como EXTRA e depois TIRADA
    await definir(n, base)
    await bd.query(`update public.plt_usuarios set permissoes_extra = array[$1] where id = $2`, [codigo, P[n].id])
    const extra = await ir(n)
    await definir(n, [...base, codigo])
    await bd.query(`update public.plt_usuarios set permissoes_extra = '{}', permissoes_tiradas = array[$1] where id = $2`, [codigo, P[n].id])
    const tirada = await ir(n)
    await bd.query(`update public.plt_usuarios set permissoes_tiradas = '{}' where id = $1`, [P[n].id])
    casos += 4
    if (!muda(sem, com)) { porque.set(`${codigo} @ ${porta}`, resumo(com).slice(0, 220)); return false }
    if (!muda(sem, extra) || !muda(tirada, com)) furos.push(`${codigo} em ${porta} (${n}): o ajuste por pessoa não valeu`)
    valeu += 1
  }
  // o super admin passa sempre, sem depender de lista
  const dono = await ir('super_admin')
  casos += 1
  if (dono.negado && dono.message === ultimoSem?.message) furos.push(`${codigo} em ${porta}: o super admin foi barrado (${dono.message})`)
  // permissão sobre GENTE: operador e administrativo não têm time, e nem com ela passam
  for (const n of NIVEIS.filter((x) => !niveis.includes(x))) {
    await definir(n, COMUNS)
    const r = await ir(n)
    casos += 1
    if (r.ok && !(r.linhas?.[0]?.r?.pode === false)) furos.push(`${codigo} em ${porta}: ${n} passou sem ter time`)
  }
  return valeu === niveis.length
}
const ARG = (f) => f.tipos.map((t, i) => {
  const nome = f.nomes[i] ?? ''
  const v = C.arg(f.nome, nome, t)
  return `${v ?? 'null'}::${t}`
}).join(', ')
const porPorta = []
for (const f of FUNCOES.filter((x) => x.esquema === 'public' && !x.gatilho && x.logado)) {
  const corpo = semComentario(f.corpo)
  const codigos = CODIGOS.filter((c) => corpo.includes(`'${c}'`) && !POR.get(c).modo)
  for (const codigo of codigos) porPorta.push({ f, codigo, sql: `select ${f.conjunto ? `to_jsonb(x) as r from public.${f.nome}(${ARG(f)}) x` : `public.${f.nome}(${ARG(f)}) as r`}` })
}
const faltou = new Map()
let desdeONovo = 0
for (const { f, codigo, sql } of porPorta) {
  if (casos - desdeONovo > 1500) { await motorNovo(); desdeONovo = casos }
  const ok = await provar(codigo, f.nome, f.corpo, { sql })
  if (ok) provadas.set(codigo, [...(provadas.get(codigo) ?? []), f.nome])
  else faltou.set(`${codigo} @ ${f.nome}`, sql)
}
for (const [codigo, lista] of Object.entries(CENARIOS(C)))
  for (const caso of [lista].flat()) {
    const { porta, sql, grupo } = caso
    const ok = await provar(codigo, porta, grupo ? `array[${[codigo, ...grupo].map((g) => `'${g}'`).join(', ')}]` : '', caso)
    if (ok) { provadas.set(codigo, [...(provadas.get(codigo) ?? []), porta]); faltou.delete(`${codigo} @ ${porta}`) }
    else faltou.set(`${codigo} @ ${porta}`, sql)
  }
const DE_FORA = new Set(CATALOGO.filter((c) => c.reservada || c.modo || c.soTela).map((c) => c.codigo))
const semProva = CATALOGO.filter((c) => !DE_FORA.has(c.codigo) && !provadas.has(c.codigo)).map((c) => c.codigo)
conferir(semProva.length === 0, `${provadas.size} permissões provadas na porta de verdade, em ${NIVEIS.length + 1} níveis, pelo cargo, como extra e como tirada (${casos} chamadas)`, semProva.join(', '))
conferir(furos.length === 0, 'nenhum nível passou sem a permissão, nenhum foi barrado com ela, e o super admin nunca é barrado', furos.slice(0, 8).join(' | '))
if (process.argv.includes('--faltou')) for (const [k, v] of faltou) console.log('   ·', k, '|', porque.get(k) ?? '', '|', v.slice(0, 160))
// e o motor puro, para TODAS (as reservadas também): permissão × nível × com/sem
let puro = 0
const puroRuim = []
for (const n of NIVEIS) {
  for (const com of [false, true]) {
    puro += COMUNS.length
    // a conta pronta de cada cargo possível, e o que ela responde para o catálogo inteiro
    const ruins = await linhas(`
      with casos as (select c as codigo, ${com ? 'array[c]' : "array_remove($1::text[], c)"} as lista from unnest($1::text[]) c),
      conta as (select codigo, lista, plt_privado.fn_permissoes_calcular($2, lista, '{}', '{}') as tem from casos)
      select codigo from conta where not (tem <@ lista and lista <@ tem)`, [COMUNS, n])
    puroRuim.push(...ruins.map((r) => `${n}/${com}/${r.codigo}`))
  }
}
conferir(puroRuim.length === 0, `o motor responde exatamente o cargo, permissão a permissão (${puro} cargos × ${CODIGOS.length} perguntas = ${puro * CODIGOS.length} respostas)`, puroRuim.slice(0, 4).join(', '))

await motorNovo()
titulo('7 · O ALCANCE: dela e dos outros')
for (const n of NIVEIS) await definir(n, COMUNS)
const alcance = async (nome, auth, sql, deve, papel) => {
  const r = await tentar(auth, sql, papel)
  conferir(deve ? r.ok : r.negado, nome, r.ok ? 'passou' : `${r.codigo} ${r.message}`)
}
const X = C.gente
await alcance('operador move card do setor dele', X.opMontagem, `select public.plt_fn_mover_card(${C.peca.montagem}, ${C.setor.limpeza_embalagem})`, true)
await alcance('operador não move card de outro setor', X.opMontagem, `select public.plt_fn_mover_card(${C.peca.secc}, ${C.setor.cnc})`, false)
await alcance('operador não vê o quadro de outro setor', X.opMontagem, `select public.plt_fn_quadro_setor(${C.setor.secc}, 10)`, false)
await alcance('operador vê o quadro do setor dele', X.opMontagem, `select public.plt_fn_quadro_setor(${C.setor.montagem}, 10)`, true)
await alcance('gestor da Montagem define o responsável na Montagem', X.gestorMontagem, `select public.plt_fn_card_responsavel_setor(${C.peca.montagem}, ${C.setor.montagem}, '${C.id.opMontagem}', true)`, true)
await alcance('gestor da Montagem não decide card da SECC', X.gestorMontagem, `select public.plt_fn_card_responsavel_setor(${C.peca.secc}, ${C.setor.secc}, '${C.id.opSecc}', true)`, false)
await alcance('operador não muda o limite do setor', X.opMontagem, `select public.plt_fn_definir_limite_execucoes(${C.setor.montagem}, 3)`, false)
await alcance('gestor muda o limite do setor dele', X.gestorMontagem, `select public.plt_fn_definir_limite_execucoes(${C.setor.montagem}, 3)`, true)
await alcance('gestor não muda o limite de outro setor', X.gestorMontagem, `select public.plt_fn_definir_limite_execucoes(${C.setor.secc}, 3)`, false)
await alcance('quem criou o avulso edita o dele', X.opMontagem, `select public.plt_fn_card_etiqueta(${C.avulsoDoOp}, ${C.etiqueta}, true)`, true)
await alcance('outra pessoa não edita o avulso dele', X.opSecc, `select public.plt_fn_card_etiqueta(${C.avulsoDoOp}, ${C.etiqueta}, true)`, false)
await alcance('o entregador registra a entrega da rota dele', X.entregador, `select public.plt_fn_registrar_entrega(${C.pedidoDaEquipe}, null, true)`, true)
await alcance('o entregador não registra a de outra rota', X.entregador, `select public.plt_fn_registrar_entrega(${C.pedidoProgramado}, null, true)`, false)
const doDia = await tentar(X.entregador, `select public.plt_fn_entregas_do_dia() as r`)
conferir(doDia.ok && doDia.linhas[0].r.caminhoes.length === 1, 'nas Entregas do dia, o entregador vê só a rota dele', JSON.stringify(doDia.linhas?.[0]?.r?.caminhoes ?? doDia.message))
await alcance('o gestor edita etapa do setor dele', X.gestorMontagem, `update public.plt_etapas set nome = nome where setor_id = ${C.setor.montagem}`, true)
// SESSAO-76c: a etapa de outro setor recusa com a frase em português (antes: "0 linhas", calada)
const etapaDeOutro = await tentar(X.gestorMontagem, `update public.plt_etapas set nome = nome where setor_id = ${C.setor.secc}`)
conferir(!etapaDeOutro.ok && /Você não tem a permissão de editar as etapas/.test(etapaDeOutro.message ?? ''), 'e a etapa de outro setor recusa com a frase (nunca "0 linhas" calado)', etapaDeOutro.message)
// SESSAO-76c r2 (B-040/B-041): a subtarefa não é atalho para tarefa de outra pessoa, e mudar a
// tarefa que a pessoa enxerga mas não pode mudar recusa com a frase (nunca "0 linhas" calado)
const MAE_R2 = 760761, TAREFA_R2 = 760762
const maeR2 = `insert into public.plt_tarefas (id, titulo, responsavel_id, criada_por_id, origem) overriding system value values (${MAE_R2}, 'mãe r2', '${C.id.opMontagem}', '${C.id.opMontagem}', 'pessoa')`
const subOutra = await tentar(X.opMontagem, `insert into public.plt_tarefas (titulo, tarefa_mae_id, responsavel_id, criada_por_id) values ('sub para outra', ${MAE_R2}, '${C.id.opSecc}', '${C.id.opMontagem}')`, 'authenticated', maeR2)
conferir(!subOutra.ok && /Você não tem a permissão de criar tarefa para outra pessoa/.test(subOutra.message ?? ''), 'a subtarefa com OUTRO responsável segue a régua da tarefa comum (o operador é recusado com a frase)', subOutra.message ?? 'passou')
const subHerda = await tentar(X.opMontagem, `insert into public.plt_tarefas (titulo, tarefa_mae_id, criada_por_id) values ('sub que herda', ${MAE_R2}, '${C.id.opMontagem}')`, 'authenticated', maeR2)
conferir(subHerda.ok, 'a subtarefa que herda o responsável da mãe passa (a herança normal)', subHerda.message)
const delegada = `insert into public.plt_tarefas (id, titulo, responsavel_id, criada_por_id, origem) overriding system value values (${TAREFA_R2}, 'delegada r2', '${C.id.opMontagem}', '${C.id.gestorMontagem}', 'pessoa')`
const mudaQuemCriou = await tentar(X.gestorMontagem, `update public.plt_tarefas set titulo = 'mudada' where id = ${TAREFA_R2}`, 'authenticated', delegada)
conferir(!mudaQuemCriou.ok && /Você não tem a permissão de mudar esta tarefa/.test(mudaQuemCriou.message ?? ''), 'quem criou a tarefa para outra pessoa (sem setor) e tenta mudá-la recebe a frase — nunca "0 linhas" calado', mudaQuemCriou.message ?? `passou (${mudaQuemCriou.n} linha)`)
const mudaResponsavel = await tentar(X.opMontagem, `update public.plt_tarefas set titulo = 'mudada' where id = ${TAREFA_R2}`, 'authenticated', delegada)
conferir(mudaResponsavel.ok && mudaResponsavel.n === 1, 'o responsável muda a tarefa dele (a prova da prova)', mudaResponsavel.message ?? String(mudaResponsavel.n))

titulo('6b · OS MODOS DE TELA')
const modos = Object.fromEntries((await linhas(`select usuario, plt_privado.fn_modo_da_pessoa(id) as m from public.plt_usuarios where usuario in ('tablet-s2', 'wallace', 'guilherme', 'joaopedro', 'cen.entregador', 'cen.tv')`)).map((x) => [x.usuario, x.m]))
conferir(modos['tablet-s2'] === 'tablet' && modos['cen.tv'] === 'tv' && modos['cen.entregador'] === 'entregador' && !modos.wallace && !modos.guilherme && !modos.joaopedro,
  'tablet, TV e entregador presos à tela deles; gente comum (e o dono) solta', JSON.stringify(modos))
await alcance('a conta da TV abre a TV', X.tv, `select public.plt_fn_modo_tv(${C.setor.montagem})`, true)
await alcance('a conta da TV não abre os tempos', X.tv, `select public.plt_fn_tempos_abertura()`, false)
const abreTablet = await tentar(L('tablet-s2'), `select public.plt_fn_abertura(null, false, null) as r`, '')
const perfilTablet = abreTablet.linhas?.[0]?.r
conferir(perfilTablet?.perfil?.modo === 'tablet' && perfilTablet.perfil.conta_tablet === true, 'a abertura diz à tela que a conta é de tablet', abreTablet.message ?? JSON.stringify(perfilTablet?.perfil))
await alcance('o tablet sozinho, sem PIN, não mexe em card', L('tablet-s6'), `select public.plt_fn_mover_card(${C.peca.montagem}, ${C.setor.limpeza_embalagem})`, false)
conferir(/não se dá a uma pessoa/.test((await erroNoPonto(`update public.plt_usuarios set permissoes_extra = array['modos.tv.so'] where usuario = 'gessica'`)) ?? ''), 'ninguém fica preso a uma tela por ajuste: só por cargo')
async function erroNoPonto(sql) {
  await bd.exec('savepoint p')
  try { await bd.exec(sql); return null } catch (e) { return e.message } finally { await bd.exec('rollback to savepoint p; release savepoint p') }
}

titulo('8 · A HIERARQUIA')
const cargo = async (chave) => (await um(`select id::int from public.plt_cargos where chave = $1 and tipo = 'cargo'`, [chave])).id
const ids = Object.fromEntries(RETRATO.map((r) => [r.usuario, r.id]))
const DONO = L('wallace'), ADM = L('augusto'), GES = L('danielfelipe'), OPE = L('franklinildo'), ADMINISTRATIVO = L('gessica')
const nega = (nome, auth, sql) => alcance(nome, auth, sql, false)
const deixa = (nome, auth, sql) => alcance(nome, auth, sql, true)
await nega('o admin não dá super admin a ninguém', ADM, `select public.plt_fn_pessoa_cargo('${ids.gessica}', ${await cargo('super_admin')})`)
await deixa('o admin promove a Admin (como hoje)', ADM, `select public.plt_fn_pessoa_cargo('${ids.gessica}', ${await cargo('admin')})`)
await nega('o admin não mexe em outro admin', ADM, `select public.plt_fn_pessoa_cargo('${ids.parizot}', ${await cargo('operador_producao')})`)
await nega('o admin não mexe no dono', ADM, `select public.plt_fn_pessoa_cargo('${ids.wallace}', ${await cargo('admin')})`)
await nega('o admin não vê as permissões do dono', ADM, `select public.plt_fn_pessoa_permissoes('${ids.wallace}')`)
await nega('o admin não arquiva o dono', ADM, `select public.plt_fn_arquivar_usuario('${ids.wallace}')`)
await nega('o admin não arquiva outro admin', ADM, `select public.plt_fn_arquivar_usuario('${ids.parizot}')`)
await deixa('o dono arquiva um admin', DONO, `select public.plt_fn_arquivar_usuario('${ids.parizot}')`)
await nega('o admin não cria cargo de nível Admin', ADM, `select public.plt_fn_cargo_salvar(null, 'Admin novo', 'admin', 'loja', array['chat.conversar'])`)
await nega('nem edita o cargo Admin', ADM, `select public.plt_fn_cargo_salvar(${await cargo('admin')}, 'Admin', 'admin', 'administrativo', array['chat.conversar'])`)
await deixa('o dono cria o cargo "Admin Financeiro" com menos coisa', DONO, `select public.plt_fn_cargo_salvar(null, 'Admin Financeiro', 'admin', 'financeiro', array['chat.conversar', 'comercial.dashboard.ver'])`)
await deixa('o admin cria cargo abaixo dele', ADM, `select public.plt_fn_cargo_salvar(null, 'Gestor da Loja', 'gestor', 'loja', array['chat.conversar', 'configuracoes.equipe.ver'])`)
await nega('o admin não põe num cargo o que é só do dono', ADM, `select public.plt_fn_cargo_salvar(null, 'Espertinho', 'gestor', 'loja', array['super.auditoria'])`)
await nega('o admin não dá ao outro o que é só do dono', ADM, `select public.plt_fn_pessoa_ajustar('${ids.gessica}', array['super.auditoria'], '{}')`)
await deixa('o admin liga o botão da TV de alguém (como hoje)', ADM, `select public.plt_fn_pessoa_ajustar('${ids.gessica}', array['modos.tv.botao'], '{}')`)
await nega('o admin não mexe nas áreas da empresa', ADM, `select public.plt_fn_area_salvar(null, 'Marketing')`)
await deixa('o dono cria uma área', DONO, `select public.plt_fn_area_salvar(null, 'Marketing')`)
await nega('o admin não define a área de um admin', ADM, `select public.plt_fn_pessoa_cargo('${ids.gessica}', ${await cargo('admin')}, array['loja'])`)
await deixa('o dono define: o Parizot é o admin financeiro', DONO, `select public.plt_fn_pessoa_cargo('${ids.parizot}', ${await cargo('admin')}, array['financeiro'])`)
await deixa('o gestor ajusta alguém do time, com o que ele tem', GES, `select public.plt_fn_pessoa_ajustar('${ids.alissonhanyell}', array['producao.auxiliar', 'producao.pin.qualquer_setor', 'producao.card.mover_para_fila'], '{}')`)
await nega('o gestor não dá o que não tem', GES, `select public.plt_fn_pessoa_ajustar('${ids.alissonhanyell}', array['producao.auxiliar', 'producao.pin.qualquer_setor', 'pcp.pedido.liberar'], '{}')`)
await nega('o gestor não mexe em quem está fora do time (a Montagem não é dele)', GES, `select public.plt_fn_pessoa_ajustar('${ids.franklinildo}', '{}', '{}')`)
await nega('o gestor não mexe em si mesmo', GES, `select public.plt_fn_pessoa_ajustar('${ids.danielfelipe}', '{}', '{}')`)
await nega('o gestor não entra em Cargos e permissões', GES, `select public.plt_fn_cargos()`)
await nega('o gestor não cria cargo', GES, `select public.plt_fn_cargo_salvar(null, 'Meu cargo', 'operador', 'producao', array['chat.conversar'])`)
await nega('o gestor não dá cargo de outra área', GES, `select public.plt_fn_pessoa_cargo('${ids.alissonhanyell}', ${await cargo('adm_logistica')})`)
await nega('o gestor não dá cargo do nível dele', GES, `select public.plt_fn_pessoa_cargo('${ids.alissonhanyell}', ${await cargo('gestor_producao')})`)
await deixa('o gestor dá um cargo pronto da área dele', GES, `select public.plt_fn_pessoa_cargo('${ids.alissonhanyell}', ${await cargo('operador_producao')})`)
await nega('o gestor não põe no setor dele quem está no nível dele ou acima', GES, `insert into public.plt_usuario_setores (usuario_id, setor_id, lider_do_setor) values ('${ids.wallace}', ${C.setor.secc}, false)`)
await nega('o gestor não faz outro gestor', GES, `insert into public.plt_usuario_setores (usuario_id, setor_id, lider_do_setor) values ('${ids.franklinildo}', ${C.setor.secc}, true)`)
await deixa('o gestor põe um operador no setor que gere', GES, `insert into public.plt_usuario_setores (usuario_id, setor_id, lider_do_setor) values ('${ids.franklinildo}', ${C.setor.secc}, false)`)
for (const [nome, quem] of [['operador', OPE], ['administrativo', ADMINISTRATIVO]]) {
  await nega(`${nome} não abre a Equipe`, quem, `select public.plt_fn_equipe_abertura()`)
  await nega(`${nome} não ajusta ninguém`, quem, `select public.plt_fn_pessoa_ajustar('${ids.alissonhanyell}', '{}', '{}')`)
  await nega(`${nome} não troca o cargo de ninguém`, quem, `select public.plt_fn_pessoa_cargo('${ids.alissonhanyell}', ${await cargo('operador_producao')})`)
}
for (const [nome, quem] of [['operador', OPE], ['gestor', GES], ['admin', ADM]]) {
  await nega(`${nome} não escreve o próprio cargo direto na tabela`, quem, `update public.plt_usuarios set cargo_id = ${await cargo('super_admin')} where auth_user_id = '${quem}'`)
  await nega(`${nome} não escreve as próprias permissões direto na tabela`, quem, `update public.plt_usuarios set permissoes_extra = array['pcp.quadro.ver'] where auth_user_id = '${quem}'`)
  await nega(`${nome} não lê a tabela de cargos direto`, quem, `select * from public.plt_cargos`)
}
const gente = (await tentar(GES, `select public.plt_fn_equipe_abertura() as r`)).linhas[0].r
conferir(gente.pessoas.map((x) => x.usuario).sort().join() === 'alissonhanyell,danielfelipe' || gente.pessoas.every((x) => x.id === ids.danielfelipe || x.setores.some((s) => s.setor_id === C.setor.secc)),
  'na Equipe, o gestor vê só o time dele', gente.pessoas.map((x) => x.usuario).join())
conferir(gente.cargos.every((c) => c.area === 'producao' && ['operador', 'administrativo'].includes(c.nivel)) && !gente.niveis.includes('gestor'), 'e só escolhe cargo pronto da área dele, abaixo dele', JSON.stringify(gente.cargos))
// a função do servidor pergunta ao mesmo motor
const autoriza = async (nome, auth, args, deve) => {
  const r = await tentar('', `select public.plt_fn_equipe_autorizar('${auth}', ${args}) as r`, 'service_role')
  conferir(r.ok && r.linhas[0].r.pode === deve, nome, JSON.stringify(r.linhas?.[0]?.r ?? r.message))
}
await autoriza('servidor: o gestor pela marca do setor CADASTRA no setor dele (antes não conseguia)', GES, `'cadastrar', null, ${await cargo('operador_producao')}, array[${C.setor.secc}]::bigint[]`, true)
await autoriza('servidor: o gestor não cadastra em setor que não gere', GES, `'cadastrar', null, ${await cargo('operador_producao')}, array[${C.setor.montagem}]::bigint[]`, false)
await autoriza('servidor: o gestor não cadastra com cargo de fora da área', GES, `'cadastrar', null, ${await cargo('adm_logistica')}, array[${C.setor.secc}]::bigint[]`, false)
await autoriza('servidor: o gestor define o PIN do time', GES, `'pin', '${ids.alissonhanyell}'`, true)
await autoriza('servidor: o gestor não define o PIN de fora do time', GES, `'pin', '${ids.franklinildo}'`, false)
await autoriza('servidor: o gestor não define o PIN do setor', GES, `'pin_setor'`, false)
await autoriza('servidor: o admin define o PIN do setor', ADM, `'pin_setor'`, true)
await autoriza('servidor: o admin cadastra outro admin', ADM, `'cadastrar', null, ${await cargo('admin')}`, true)
await autoriza('servidor: o admin não cadastra super admin', ADM, `'cadastrar', null, ${await cargo('super_admin')}`, false)
await autoriza('servidor: o admin não edita outro admin', ADM, `'editar', '${ids.parizot}'`, false)
await autoriza('servidor: o admin edita quem está abaixo', ADM, `'editar', '${ids.gessica}', ${await cargo('adm_logistica')}`, true)
await autoriza('servidor: o operador não cadastra ninguém', OPE, `'cadastrar', null, ${await cargo('operador_producao')}, array[${C.setor.montagem}]::bigint[]`, false)
await nega('a porta do servidor não é chamada pelo navegador', ADM, `select public.plt_fn_equipe_autorizar('${ADM}', 'pin_setor')`)

titulo('8c · SÓ O DONO MEXE NUM ADMIN (D-555, vigente — o dono, 10/12/2026)')
// o admin: não edita, não troca a senha, não muda o cargo e não arquiva outro admin; o super admin pode
await autoriza('servidor: o admin não edita os dados de outro admin', ADM, `'editar', '${ids.parizot}'`, false)
await autoriza('servidor: o dono edita os dados de um admin', DONO, `'editar', '${ids.parizot}'`, true)
await autoriza('servidor: o admin não define o PIN de outro admin', ADM, `'pin', '${ids.parizot}'`, false)
await nega('o admin não muda as permissões de outro admin', ADM, `select public.plt_fn_pessoa_ajustar('${ids.parizot}', array['modos.tv.botao'], '{}')`)
await deixa('o dono muda as permissões de um admin', DONO, `select public.plt_fn_pessoa_ajustar('${ids.parizot}', array['modos.tv.botao'], '{}')`)
{
  // a senha: o pedido de "Esqueci minha senha" de um admin só o dono decide
  await bd.exec('savepoint senha')
  await bd.exec(`set local role service_role; select public.plt_fn_senha_solicitar('parizot@retrato.teste', repeat('ab', 32)); reset role`)
  const pedidoSenha = (await um(`select max(id)::int as id from public.plt_senha_pedidos`)).id
  await nega('o admin não libera a troca de senha de outro admin', ADM, `select public.plt_fn_senha_decidir(${pedidoSenha}, true)`)
  await deixa('o dono libera a troca de senha de um admin', DONO, `select public.plt_fn_senha_decidir(${pedidoSenha}, true)`)
  await bd.exec('rollback to savepoint senha; release savepoint senha')
}
// o cinto no banco: mesmo uma porta que esquecesse de perguntar é recusada pelo gatilho
const cinto = async (nome, auth, sql, deve) => {
  const r = await tentar(auth, sql, '')
  conferir(deve ? r.ok : /Só o dono mexe no cadastro de um administrador/.test(r.message ?? ''), nome, r.message)
}
await cinto('gatilho: um admin que muda o nome de outro admin é recusado', ADM, `update public.plt_usuarios set nome = 'Outro' where id = '${ids.parizot}'`, false)
await cinto('gatilho: e o cargo, as áreas e o arquivamento também', ADM, `update public.plt_usuarios set arquivado_em = now(), areas = array['loja'] where id = '${ids.parizot}'`, false)
await cinto('gatilho: o dono muda o cadastro de um admin', DONO, `update public.plt_usuarios set nome = 'Outro' where id = '${ids.parizot}'`, true)
await cinto('gatilho: o admin muda o próprio cadastro', ADM, `update public.plt_usuarios set nome = 'Augusto' where id = '${ids.augusto}'`, true)
await cinto('gatilho: o admin muda quem está abaixo', ADM, `update public.plt_usuarios set nome = 'Gessica' where id = '${ids.gessica}'`, true)
await cinto('gatilho: a máquina (a função do servidor depois de perguntar) passa', '', `update public.plt_usuarios set nome = 'Parizot' where id = '${ids.parizot}'`, true)
// a última forma de mexer em permissões não some
await bd.exec('savepoint ultimo')
await bd.exec(`update public.plt_usuarios set ativo = false where nivel = 'admin' or usuario like 'matriz.%'`)
const ultimo = await tentar(DONO, `select public.plt_fn_pessoa_cargo('${ids.wallace}', ${await cargo('operador_producao')})`)
conferir(!ultimo.ok && /Alguém precisa continuar|pelo menos uma pessoa/.test(ultimo.message), 'a última pessoa que mexe em permissões não se rebaixa', ultimo.message)
await bd.exec('rollback to savepoint ultimo')
const arq = await tentar(ADM, `select public.plt_fn_cargo_arquivar(${await cargo('operador_producao')})`)
conferir(!arq.ok && /Escolha para qual cargo/.test(arq.message), 'cargo com gente não se arquiva sem dizer para onde elas vão', arq.message)
await deixa('com a troca na mesma janela, arquiva', ADM, `select public.plt_fn_cargo_arquivar(${await cargo('operador_rotas')}, ${await cargo('operador_producao')})`)
// mudar o cargo muda todo mundo dele, com antes e depois na Auditoria
await bd.exec('savepoint cargo')
await como(DONO)
await bd.query(`select public.plt_fn_cargo_salvar(id, nome, nivel, area, array_append(permissoes, 'pcp.quadro.ver')) from public.plt_cargos where chave = 'operador_producao'`)
await como('')
const efeito = await um(`select bool_and('pcp.quadro.ver' = any (permissoes_efetivas)) as todos, count(*)::int as n from public.plt_usuarios where cargo_id = ${await cargo('operador_producao')}`)
const logCargo = await um(`select contexto, usuario_id from public.plt_logs_atividade where acao = 'cargo_editado' order by id desc limit 1`)
conferir(efeito.todos && efeito.n >= 7 && !logCargo.contexto.antes.permissoes.includes('pcp.quadro.ver') && logCargo.contexto.depois.permissoes.includes('pcp.quadro.ver') && logCargo.usuario_id === ids.wallace,
  `a permissão nova no cargo chega às ${efeito.n} pessoas dele na hora, e a Auditoria guarda o antes, o depois e o autor`)
const sinais = await um(`select count(distinct topic)::int as n from realtime.messages where event = 'perfil'`)
conferir(sinais.n >= 7, 'e cada tela aberta é avisada pelo sinal ao vivo (sem relógio)', JSON.stringify(sinais))
await bd.exec('rollback to savepoint cargo')

titulo('8b · O SUPER ADMIN INVISÍVEL')
// (SESSAO-81: as colunas antigas papel, super_admin, modulos e pode_auxiliar não existem mais — o bloco 10 prova)
const colunas = ['nivel', 'cargo_id', 'areas', 'permissoes_extra', 'permissoes_tiradas', 'permissoes_efetivas', 'conta_teste']
for (const [nome, quem] of [['admin', ADM], ['gestor', GES], ['operador', OPE]]) {
  const abertas = []
  for (const c of colunas) if (!(await tentar(quem, `select ${c} from public.plt_usuarios limit 1`)).negado) abertas.push(c)
  conferir(abertas.length === 0, `${nome}: ler direto qualquer uma das ${colunas.length} colunas de acesso dá erro`, abertas.join())
  const ordem = await tentar(quem, `select nome from public.plt_usuarios order by nivel, permissoes_efetivas`)
  conferir(ordem.negado, `${nome}: nem para ordenar ou filtrar a lista por elas`)
}
// TODA porta que qualquer um chama, como admin, gestor e operador: a palavra "super" não aparece
const vazou = []
let chamadas = 0
await motorNovo()
for (const n of ['admin', 'gestor', 'operador']) await definir(n, COMUNS)
for (const f of FUNCOES.filter((x) => x.esquema === 'public' && !x.gatilho && x.logado)) {
  const sql = `select ${f.conjunto ? `to_jsonb(x) as r from public.${f.nome}(${ARG(f)}) x` : `public.${f.nome}(${ARG(f)}) as r`}`
  if (chamadas % 600 === 0 && chamadas) await motorNovo()
  for (const n of ['admin', 'gestor', 'operador']) {
    chamadas += 1
    const r = await tentar(P[n].auth, sql)
    const texto = r.ok ? JSON.stringify(r.linhas) : r.message
    if (/super[ _-]?admin|"super\.|super administrador/i.test(texto)) vazou.push(`${f.nome} (${n}): ${texto.match(/.{0,40}super.{0,30}/i)[0]}`)
  }
}
conferir(vazou.length === 0, `${chamadas} chamadas (todas as portas, como admin, gestor e operador): nenhuma devolve "super"`, vazou.slice(0, 6).join(' | '))
const eqAdm = (await tentar(ADM, `select public.plt_fn_equipe_abertura() as r`)).linhas[0].r
const wAdm = eqAdm.pessoas.find((x) => x.id === ids.wallace), outroAdm = eqAdm.pessoas.find((x) => x.id === ids.parizot)
conferir(wAdm.nivel === 'admin' && wAdm.cargo === 'Admin' && wAdm.cargo_id === outroAdm.cargo_id && !wAdm.pode_mexer && !outroAdm.pode_mexer && !wAdm.personalizado
  && JSON.stringify(Object.keys(wAdm)) === JSON.stringify(Object.keys(outroAdm)), 'para o admin, o dono é um Admin igual aos outros, sem botão de edição', JSON.stringify({ wAdm, outroAdm }))
conferir(!eqAdm.niveis.includes('super_admin') && eqAdm.cargos.every((c) => c.nivel !== 'super_admin'), 'o nível não entra nas opções de nível nem de cargo')
const cAdm = (await tentar(ADM, `select public.plt_fn_cargos() as r`)).linhas[0].r
const cDono = (await tentar(DONO, `select public.plt_fn_cargos() as r`)).linhas[0].r
const nAdm = cAdm.cargos.find((c) => c.nome === 'Admin'), nDono = cDono.cargos.find((c) => c.nome === 'Admin')
const ativosAdm = eqAdm.pessoas.filter((x) => x.cargo === 'Admin' && !x.arquivado_em).length
conferir(nAdm.pessoas === ativosAdm && nAdm.pessoas > nDono.pessoas, `a contagem do cargo Admin bate com a lista que o admin vê (${nAdm.pessoas}): não dá para deduzir`, JSON.stringify({ lista: ativosAdm, adm: nAdm.pessoas, dono: nDono.pessoas }))
conferir(cDono.cargos.some((c) => c.nivel === 'super_admin') && !cAdm.cargos.some((c) => c.nivel === 'super_admin'), 'o cargo do dono só existe para o dono')

titulo('10 · SESSAO-81: OS ACERTOS DEPOIS DA PUBLICAÇÃO E A LIMPEZA')
{
  // --- a limpeza: as quatro colunas saíram; a marca de aparelho e a de gestor ficam
  const colunasPessoa = (await linhas(`select column_name::text as c from information_schema.columns
    where table_schema = 'public' and table_name = 'plt_usuarios' and column_name in ('papel', 'modulos', 'super_admin', 'pode_auxiliar', 'conta_tablet') order by 1`)).map((x) => x.c)
  conferir(JSON.stringify(colunasPessoa) === '["conta_tablet"]', 'as colunas antigas da pessoa não existem mais; a marca "esta conta é um aparelho" fica', colunasPessoa.join())
  const gestor = await um(`select count(*)::int as n from information_schema.columns where table_schema = 'public' and table_name = 'plt_usuario_setores' and column_name = 'lider_do_setor'`)
  conferir(gestor.n === 1, 'a marca "gestor deste setor" fica')
  const restos = await linhas(`select x.indexname as o from pg_indexes x where x.indexname = 'plt_usuarios_papel_idx'
    union all select c.conname from pg_constraint c where c.conname = 'plt_usuarios_papel_check'`)
  conferir(restos.length === 0, 'o índice e a regra do nível antigo saíram junto', JSON.stringify(restos))
  const citam = (await linhas(`select plt_privado.fn_colunas_antigas_citadas() as c`)).map((x) => x.c)
  conferir(citam.length === 0, 'nenhuma função nem regra do banco cita as colunas antigas (o guarda da limpeza)', citam.join(' | '))
  const proibidaPessoa = FUNCOES.filter((f) => /\b(modulos|pode_auxiliar)\b/.test(semComentario(f.corpo).replace(/'(?:[^']|'')*'/g, "''")) && f.nome !== 'fn_colunas_antigas_citadas')
  conferir(proibidaPessoa.length === 0, 'e o guarda das permissões confere de novo, por fora', proibidaPessoa.map((f) => f.nome).join())
  const maquina = await linhas(`select proname from pg_proc where proname in ('fn_converter_pela_reserva', 'fn_permissoes_de_hoje', 'fn_regras_de_hoje', 'fn_reserva_chave', 'fn_permissoes_da_regra')`)
  conferir(maquina.length === 0, 'a máquina da conversão saiu do banco', JSON.stringify(maquina))
  // o guarda da limpeza pega quem ainda lê: o gatilho de 11/12 (que lia as três) reprovado
  await bd.exec('savepoint guarda81')
  await bd.exec(`alter table public.plt_usuarios add column papel text, add column modulos text[], add column super_admin boolean, add column pode_auxiliar boolean`)
  await bd.exec('create or replace function plt_privado.fn_usuario_permissoes() returns trigger' + MOTOR_DE_1112)
  const pegou = (await linhas(`select plt_privado.fn_colunas_antigas_citadas() as c`)).map((x) => x.c)
  let falhouSemApagar = null
  await bd.exec('savepoint apaga81')
  try { await bd.exec(LIMPEZA_APAGA) } catch (e) { falhouSemApagar = e.message }
  await bd.exec('rollback to savepoint apaga81; release savepoint apaga81')
  const ficaram = await um(`select count(*)::int as n from information_schema.columns where table_name = 'plt_usuarios' and column_name in ('papel', 'modulos', 'super_admin', 'pode_auxiliar')`)
  await bd.exec('rollback to savepoint guarda81; release savepoint guarda81')
  conferir(pegou.some((x) => x.startsWith('plt_privado.fn_usuario_permissoes')) && /SEM APAGAR/.test(falhouSemApagar ?? '') && ficaram.n === 4,
    'com uma função lendo as colunas, a atualização que apaga FALHA SEM APAGAR (prova do próprio guarda)', `${pegou.join(' | ')} / ${falhouSemApagar} / ${ficaram.n}`)

  // --- as contas de tablet: sem nenhum ajuste, sem chat e sem sugestões
  const tablets = await linhas(`select usuario, permissoes_extra as extra, permissoes_efetivas as ef, (select c.chave from public.plt_cargos c where c.id = u.cargo_id) as cargo
    from public.plt_usuarios u where u.conta_tablet order by 1`)
  const tabletRuim = tablets.filter((t) => t.cargo !== 'tablet' || t.extra.length || t.ef.some((c) => c.startsWith('chat.') || c.startsWith('inicio.sugestoes')))
  conferir(tablets.length === 6 && tabletRuim.length === 0, `as ${tablets.length} contas de tablet: cargo de tablet, nenhum ajuste individual, nem chat nem sugestões`, JSON.stringify(tabletRuim))
  const antesDeNovo = JSON.stringify(await linhas(`select id, permissoes_extra, permissoes_efetivas from public.plt_usuarios order by id`))
  const logsAntes = (await um(`select count(*)::int as n from public.plt_logs_atividade where acao = 'permissoes_da_pessoa'`)).n
  await bd.exec(TABLETS_SEM_CHAT)
  conferir(JSON.stringify(await linhas(`select id, permissoes_extra, permissoes_efetivas from public.plt_usuarios order by id`)) === antesDeNovo
    && (await um(`select count(*)::int as n from public.plt_logs_atividade where acao = 'permissoes_da_pessoa'`)).n === logsAntes,
    'a atualização dos tablets rodada de novo não muda nada nem grava trilha')
  const tabletS6 = (await um(`select id from public.plt_usuarios where usuario = 'tablet-s6'`)).id
  const chatTablet = await tentar(L('tablet-s6'), `select public.plt_fn_chat_enviar(${C.conversa}, 'oi do tablet')`, 'authenticated',
    `insert into public.plt_chat_participantes (conversa_id, usuario_id, papel) values (${C.conversa}, '${tabletS6}', 'membro')`)
  const chatOperador = await tentar(X.opMontagem, `select public.plt_fn_chat_enviar(${C.conversa}, 'oi do operador') is not null as v`, 'authenticated',
    `insert into public.plt_chat_participantes (conversa_id, usuario_id, papel) values (${C.conversa}, '${C.id.opMontagem}', 'membro')`)
  conferir(chatTablet.negado && /não pode enviar mensagens/.test(chatTablet.message) && chatOperador.ok,
    'como conta de tablet, a porta do chat recusa com a frase (e, na mesma conversa, quem tem o chat escreve)', `${chatTablet.message} / ${chatOperador.message ?? 'ok'}`)
  const sugTablet = await tentar(L('tablet-s6'), `select public.plt_fn_sugestao_criar('melhoria', 'ideia do tablet', 1, '[]'::jsonb)`)
  conferir(sugTablet.negado && /Você não tem a permissão de enviar sugestão/.test(sugTablet.message), 'e a das sugestões também', sugTablet.message)

  // --- quem nasce sem cargo: o tablet novo (a função de login, no 1º uso do PIN) e o resto
  const novoTablet = await tentar('', `insert into public.plt_usuarios (auth_user_id, nome, email, usuario, conta_tablet, senha_padrao)
      values ('81000000-0000-4000-8000-0000000000a1', 'Tablet · PROVA 81', 'tablet-prova81@tablet.local', 'tablet-prova81', true, false)
    returning (select c.chave from public.plt_cargos c where c.id = cargo_id) as cargo, permissoes_extra as extra, permissoes_efetivas as ef, nivel`, '')
  const nt = novoTablet.linhas?.[0]
  const doCargoTablet = (await um(`select permissoes from public.plt_cargos where tipo = 'cargo' and chave = 'tablet'`)).permissoes
  conferir(nt?.cargo === 'tablet' && nt.extra.length === 0 && nt.nivel === 'operador' && JSON.stringify([...nt.ef].sort()) === JSON.stringify([...doCargoTablet].sort()),
    'a conta de tablet que nasce agora (como a função de login grava) vem só com o cargo, sem ajuste nenhum', novoTablet.message ?? JSON.stringify(nt))
  const semCargo = await tentar('', `insert into public.plt_usuarios (auth_user_id, nome, email, usuario, cpf, senha_padrao)
      values ('81000000-0000-4000-8000-0000000000b1', 'Pessoa sem cargo', 'sem.cargo@prova81.teste', 'sem.cargo81', '81000000001', true)`, '')
  conferir(!semCargo.ok && /Escolha o cargo da pessoa\./.test(semCargo.message), 'pessoa que não é aparelho e nasce sem cargo: recusada com a frase (ninguém nasce com acesso por omissão)', semCargo.message)

  // --- "Peça pronta na Expedição": o público próprio, o João Lucas, os administradores
  const catAvisos = Object.fromEntries((await linhas(`select tipo, publico from plt_privado.fn_avisos_catalogo() where tipo in ('chegada_aguardo', 'chegada_estoque')`)).map((x) => [x.tipo, x.publico]))
  conferir(catAvisos.chegada_aguardo === 'peca_pronta' && catAvisos.chegada_estoque === 'admin', '"Peça pronta na Expedição" tem público próprio; "Peça entrou no estoque" continua dos administradores', JSON.stringify(catAvisos))
  const JOAO = '280ab52e-aa24-4def-8f93-dee7525ab35c'
  const joao = await um(`select 'avisos.peca_pronta' = any (permissoes_extra) as extra, plt_privado.fn_aviso_publico_de('peca_pronta', id) as pronta,
      plt_privado.fn_aviso_publico_de('admin', id) as admin from public.plt_usuarios where id = $1`, [JOAO])
  conferir(joao?.extra && joao.pronta && !joao.admin, 'o João Lucas tem a permissão como ajuste individual e recebe a peça pronta — e não os outros avisos de admin', JSON.stringify(joao))
  const trilhaJoao = await um(`select count(*)::int as n from public.plt_logs_atividade where acao = 'permissoes_da_pessoa' and contexto ->> 'alvo_id' = $1 and contexto ->> 'motivo' like 'SESSAO-81%'`, [JOAO])
  conferir(trilhaJoao.n === 1, 'a trilha guarda o ajuste do João Lucas, com o motivo', JSON.stringify(trilhaJoao))
  // quem recebe de verdade: a peça de pedido que chega à Expedição, e a que chega ao ESTOQUE
  await bd.exec('savepoint pronta81')
  const ADM_ID = ids.augusto, OUTRO_ADMINISTRATIVO = ids.gessica
  const semPermissao = await um(`select plt_privado.fn_usuario_pode($1, 'avisos.peca_pronta') as v`, [OUTRO_ADMINISTRATIVO])
  await bd.exec(`insert into public.plt_eventos (card_id, tipo, origem, setor_origem_id, setor_destino_id) values (${C.peca.montagem}, 'movimentacao_setor', 'api', ${C.setor.montagem}, ${C.setor.aguardo})`)
  const pronta = Object.fromEntries((await linhas(`select destinatario_id::text as d, count(*)::int as n from public.plt_notificacoes where tipo = 'chegada_aguardo' and card_id = ${C.peca.montagem} group by 1`)).map((x) => [x.d, x.n]))
  // a peça sem dono (reposição do estoque) que sai da montagem para o ESTOQUE
  const semDono = (await um(`insert into public.plt_cards (tipo, produto_tiny_id, item_seq, item_codigo, item_descricao, indice_unidade, total_unidades)
    values ('unidade', ${C.produto}, 1, 'C74', 'Mesa 74', 1, 1) returning id::int`)).id
  await bd.exec(`insert into public.plt_eventos (card_id, tipo, setor_destino_id, origem) values (${semDono}, 'card_criado', ${C.setor.montagem}, 'api')`)
  await bd.exec(`insert into public.plt_eventos (card_id, tipo, origem, setor_origem_id, setor_destino_id) values (${semDono}, 'movimentacao_setor', 'api', ${C.setor.montagem}, ${C.setor.estoque})`)
  const estoque = Object.fromEntries((await linhas(`select destinatario_id::text as d, count(*)::int as n from public.plt_notificacoes where tipo = 'chegada_estoque' and card_id = ${semDono} group by 1`)).map((x) => [x.d, x.n]))
  await bd.exec('rollback to savepoint pronta81; release savepoint pronta81')
  conferir(pronta[JOAO] === 1 && pronta[ADM_ID] === 1 && !semPermissao.v && !pronta[OUTRO_ADMINISTRATIVO],
    'a peça pronta chega ao João Lucas (Administrativo com a permissão) e ao Admin, e não a um Administrativo sem ela', JSON.stringify({ pronta, semPermissao }))
  conferir(estoque[ADM_ID] === 1 && !estoque[JOAO], 'a peça no ESTOQUE continua só dos administradores (o João Lucas não recebe)', JSON.stringify(estoque))

  // --- a marca do espião fechada; nenhuma função security definer nova executável por quem não está logado
  conferir(!(await um(`select has_function_privilege('anon', 'public.plt_espiao_marca()', 'execute') as v`)).v
    && (await um(`select has_function_privilege('authenticated', 'public.plt_espiao_marca()', 'execute') and has_function_privilege('service_role', 'public.plt_espiao_marca()', 'execute') as v`)).v,
    'a marca do modo espião: fechada para quem não está logado; aberta para quem está e para a chave de serviço')
  const novasAbertas = FUNCOES.filter((f) => f.definer && f.visitante && !FUNCOES_DE_ANTES.has(f.assinatura)).map((f) => f.assinatura)
  conferir(novasAbertas.length === 0, `nenhuma função security definer nova (das sessões 74 em diante) executável pelo visitante sem login`, novasAbertas.join(', '))
  const regraComMarca = await linhas(`select policyname from pg_policies where coalesce(qual, '') || coalesce(with_check, '') ~ 'plt_espiao_marca'`)
  conferir(regraComMarca.length === 0, 'nenhuma regra de leitura depende da marca (ela é só o valor padrão da coluna)', JSON.stringify(regraComMarca))
}

titulo('11 · SESSAO-82c: OS DOIS VENDEDORES LIGADOS AO TINY E A GÉSSICA SEM O TABLET (o dono, 14/12, 22:15)')
{
  await como('') // a atualização roda como o publicador: sem pessoa logada
  const GAB = ids.gabrielmorais, GES82 = ids.gessica
  const TODOS = `select id, nome, ativo, cargo_id, nivel, vendedor_tiny_id, permissoes_extra, permissoes_tiradas, permissoes_efetivas from public.plt_usuarios order by id`
  const fotoTodos = async () => JSON.stringify(await linhas(TODOS))
  const trilhas = async () => (await um(`select count(*)::int as n from public.plt_logs_atividade where acao in ('permissoes_da_pessoa', 'usuario_vendedor_tiny')`)).n
  const pessoa = (id) => um(`select u.vendedor_tiny_id as v, u.permissoes_extra as extra, u.permissoes_tiradas as tiradas, u.permissoes_efetivas as ef,
      (select c.chave from public.plt_cargos c where c.id = u.cargo_id) as cargo,
      plt_privado.fn_permissoes_calcular(u.nivel, c.permissoes, u.permissoes_extra, u.permissoes_tiradas) as conta
    from public.plt_usuarios u join public.plt_cargos c on c.id = u.cargo_id where u.id = $1`, [id])
  const gAntes = await pessoa(GAB), eAntes = await pessoa(GES82)
  conferir(gAntes.cargo === 'vendedor' && eAntes.cargo === 'vendedor' && !gAntes.v && !eAntes.v
    && eAntes.extra.includes('modos.tablet.abrir') && eAntes.ef.includes('modos.tablet.abrir'),
    'antes: as duas pessoas (que imitam o cadastro real) são Vendedor, sem código do Tiny, e a Géssica abre o modo tablet por ajuste pessoal', JSON.stringify({ gAntes, eAntes }))

  // os casos que falham: a frase clara e nada muda
  const falha = async (oque, preparo, frase) => {
    await bd.exec('savepoint prep82c')
    if (preparo) await bd.exec(preparo)
    const foto = await fotoTodos(), nTrilha = await trilhas()
    await bd.exec('savepoint roda82c')
    let erro = null
    try { await bd.exec(VENDEDORES_TINY) } catch (e) { erro = e.message }
    await bd.exec('rollback to savepoint roda82c; release savepoint roda82c')
    const igual = (await fotoTodos()) === foto && (await trilhas()) === nTrilha
    await bd.exec('rollback to savepoint prep82c; release savepoint prep82c')
    conferir(frase.test(erro ?? '') && igual, `${oque}: falha com a frase e não muda nada`, `${erro} / igual: ${igual}`)
  }
  const VENDEDOR_ID = `(select id from public.plt_cargos where tipo = 'cargo' and chave = 'vendedor')`
  await falha('duas pessoas com o mesmo nome (com acento e espaço a mais)',
    `insert into public.plt_usuarios (auth_user_id, nome, email, usuario, cpf, senha_padrao, cargo_id)
       values ('82c00000-0000-4000-8000-0000000000a1', 'Lisandra  Géssica', 'dupla@prova82c.teste', 'dupla82c', '82000000001', true, ${VENDEDOR_ID})`,
    /Há 2 pessoas "Lisandra Gessica" com o cargo Vendedor e ativas: não sei qual ligar\. Nada foi mudado\./)
  await falha('a pessoa não está no cadastro com esse nome',
    `update public.plt_usuarios set nome = 'Gabriel Morais' where id = '${GAB}'`,
    /Não achei "Gabriel Ferreira de Morais" com o cargo Vendedor e ativa\. Nada foi mudado\./)
  await falha('a pessoa existe mas não é Vendedor',
    `update public.plt_usuarios set cargo_id = (select id from public.plt_cargos where tipo = 'cargo' and chave = 'adm_logistica') where id = '${GES82}'`,
    /Não achei "Lisandra Gessica" com o cargo Vendedor e ativa\./)
  await falha('o código já está em outra pessoa',
    `update public.plt_usuarios set vendedor_tiny_id = '968751856' where id = '${ids.augusto}'`,
    /O vendedor do Tiny 968751856 já está ligado a augusto\. Nada foi mudado\./)

  // a de verdade
  const outrosAntes = JSON.stringify((await linhas(TODOS)).filter((x) => x.id !== GAB && x.id !== GES82))
  const nPerm = (await um(`select count(*)::int as n from public.plt_logs_atividade where acao = 'permissoes_da_pessoa'`)).n
  await bd.exec(VENDEDORES_TINY)
  const g = await pessoa(GAB), e = await pessoa(GES82)
  conferir(g.v === '968751856' && e.v === '1041888907', 'os códigos ficam ligados: o Gabriel ao "Morais", a Géssica à "Gessica"', JSON.stringify({ g: g.v, e: e.v }))
  conferir(JSON.stringify(e.extra) === JSON.stringify(eAntes.extra.filter((x) => x !== 'modos.tablet.abrir'))
    && JSON.stringify(e.tiradas) === JSON.stringify(eAntes.tiradas)
    && JSON.stringify(g.extra) === JSON.stringify(gAntes.extra) && JSON.stringify(g.tiradas) === JSON.stringify(gAntes.tiradas),
    'a Géssica perde SÓ o "abrir o modo tablet" (os outros ajustes dela e os do Gabriel ficam iguais)', JSON.stringify({ antes: eAntes.extra, depois: e.extra }))
  conferir(!e.ef.includes('modos.tablet.abrir') && JSON.stringify([...e.ef].sort()) === JSON.stringify([...e.conta].sort())
    && !(await um(`select plt_privado.fn_usuario_pode($1, 'modos.tablet.abrir') as v`, [GES82])).v,
    'a conta pronta dela é recalculada pelo gatilho (= a conta do motor) e o motor responde que ela não abre o modo tablet', JSON.stringify(e.ef))
  const trilhaGes = await linhas(`select contexto from public.plt_logs_atividade where acao = 'permissoes_da_pessoa' and contexto ->> 'alvo_id' = $1 and contexto ->> 'motivo' like 'SESSAO-82c%'`, [GES82])
  const trilhaTiny = await linhas(`select contexto ->> 'alvo_id' as alvo, contexto ->> 'depois' as depois, contexto ->> 'motivo' as motivo from public.plt_logs_atividade where acao = 'usuario_vendedor_tiny' order by 1`)
  conferir(trilhaGes.length === 1 && trilhaGes[0].contexto.antes.extra.includes('modos.tablet.abrir') && !trilhaGes[0].contexto.depois.extra.includes('modos.tablet.abrir')
    && /Pode tirar/.test(trilhaGes[0].contexto.motivo)
    && (await um(`select count(*)::int as n from public.plt_logs_atividade where acao = 'permissoes_da_pessoa'`)).n === nPerm + 1,
    'a trilha registra a tirada do tablet (o antes, o depois e a frase do dono como motivo) — uma linha, só dela', JSON.stringify(trilhaGes))
  conferir(trilhaTiny.length === 2 && trilhaTiny.every((t) => /Faz voces mesmo/.test(t.motivo))
    && trilhaTiny.some((t) => t.alvo === GAB && t.depois === '968751856') && trilhaTiny.some((t) => t.alvo === GES82 && t.depois === '1041888907'),
    'a trilha registra as duas ligações ao Tiny (como a porta da Equipe), com a frase do dono', JSON.stringify(trilhaTiny))
  conferir(JSON.stringify((await linhas(TODOS)).filter((x) => x.id !== GAB && x.id !== GES82)) === outrosAntes, 'nenhuma outra pessoa mudou')

  // de novo: nada muda, nada na trilha
  const foto = await fotoTodos(), nTrilha = await trilhas()
  await bd.exec(VENDEDORES_TINY)
  conferir((await fotoTodos()) === foto && (await trilhas()) === nTrilha, 'rodada de novo: não muda nada nem grava trilha (idempotente)')
}

titulo('9 · O SISTEMA PASSA, O VISITANTE NÃO')
conferir((await um(`select plt_privado.fn_pode('pcp.quadro.ver') and plt_privado.fn_pode_no_setor('producao.card.mover', 1) and plt_privado.fn_chamada_do_sistema() as v`)).v, 'chamada interna (gatilho, cron): passa')
for (const papel of ['service_role']) {
  await bd.exec(`grant usage on schema plt_privado to ${papel}; grant execute on function plt_privado.fn_pode(text) to ${papel}`)
  conferir((await tentar('', `select plt_privado.fn_pode('pcp.quadro.ver') as v`, papel)).linhas?.[0]?.v === true, `${papel} sem pessoa (n8n, funções do servidor): passa`)
}
await bd.exec(`grant usage on schema plt_privado to anon; grant execute on function plt_privado.fn_pode(text), plt_privado.fn_pode_alguma(text[]), plt_privado.fn_pode_no_setor(text, bigint), plt_privado.fn_eh_do_meu_time(uuid) to anon`)
const visitante = await tentar('', `select plt_privado.fn_pode('chat.conversar') or plt_privado.fn_pode_alguma(array['chat.conversar']) or plt_privado.fn_pode_no_setor('producao.quadro.ver', 1) or plt_privado.fn_eh_do_meu_time('${ids.gessica}') as v`, 'anon')
conferir(visitante.linhas?.[0]?.v === false, 'o visitante sem login (papel anon) NÃO é sistema: recusado', JSON.stringify(visitante))
const semCadastro = await tentar('74999999-0000-4000-8000-000000000000', `select plt_privado.fn_pode('chat.conversar') as v`)
conferir(semCadastro.linhas?.[0]?.v === false, 'quem tem login mas não tem cadastro ativo: recusado')
const abertasAoVisitante = FUNCOES.filter((f) => f.esquema === 'public' && f.visitante && !f.gatilho && /fn_pode|fn_exigir/.test(f.corpo)).map((f) => f.nome)
conferir(abertasAoVisitante.length === 0, 'nenhuma porta que decide acesso é executável pelo visitante', abertasAoVisitante.join())
await bd.exec('rollback')

if (process.argv.includes('--relatorio'))
  await writeFile(path.join(RAIZ, '_docs/Plataforma/Execucao/dados/SESSAO-75-conferencia.json'), `${JSON.stringify({ provadas: Object.fromEntries(provadas), casos }, null, 1)}\n`)
console.log(`\n${falhas ? `\x1b[31m${falhas} FALHA(S)` : '\x1b[32mPERMISSÕES VERDES'} — ${provas} conferências, ${casos} chamadas da matriz.\x1b[0m`)
process.exit(falhas ? 1 : 0)
