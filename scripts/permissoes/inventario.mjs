/**
 * SESSAO-74 · Frente 0 — o INVENTÁRIO porta → regra de antes → permissão nova.
 *   node scripts/permissoes/inventario.mjs   (grava _docs/Plataforma/Execucao/dados/SESSAO-74-inventario.md)
 * A regra de antes é lida da versão viva de cada função (o banco local montado com
 * as migrations anteriores à troca); a nova, do banco depois da troca.
 */
import { readFile, readdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { montarBanco, RAIZ } from '../../supabase/testes/permissoes/montar-banco.mjs'

// a lista de telas, lida do texto (o .ts importa o resto do front)
const TELAS = [...(await readFile(path.join(RAIZ, 'src/permissoes/telas.ts'), 'utf8')).matchAll(/^ {2}\{ rota: '([^']+)', (?:permissao: \[([^\]]*)\]|livre: '([^']*)')(?:, menu: \{ grupo: '[^']+', (?:secao: '([^']+)', )?rotulo: '([^']+)' \})? \},$/gm)]
  .map((m) => ({ rota: m[1], permissao: m[2] ? [...m[2].matchAll(/'([^']+)'/g)].map((x) => x[1]) : undefined, livre: m[3], menu: m[5] ? { secao: m[4], rotulo: m[5] } : undefined }))
const semComentario = (t) => t.replace(/--[^\n]*/g, '').replace(/\/\*[\s\S]*?\*\//g, '')
const VELHAS = {
  fn_eh_admin: 'admin', fn_eh_super_admin: 'super admin', fn_pode_ver_expedicao: 'logística (admin, nível logística ou setor de entrada/fim de linha)',
  fn_eh_lider_de: 'líder do setor', fn_eh_lider_de_algum: 'líder de algum setor', fn_tem_modulo: 'módulo', fn_negar_sem_modulo: 'módulo',
  fn_eh_logistica: 'logística da pessoa', fn_eh_entregador: 'entregador', fn_eh_so_tv: 'conta só da TV', fn_tem_modo_tv: 'Modo TV',
  fn_pode_editar_card: 'quem edita o card (admin, logística, líder do setor; no avulso, criador e responsáveis)',
  fn_pode_mexer_entrega: 'logística ou equipe da rota', fn_pode_anexar: 'quem vê o card ou a equipe da rota', fn_pode_criar_avulso: 'admin, logística ou líder',
  fn_pode_priorizar: 'admin, logística ou quem edita', fn_pode_mover_para_fila: 'admin ou líder (fora da logística)', fn_tempo_so_admin: 'admin',
  fn_autor_do_gesto: 'setor da pessoa (ou admin); pelo PIN, setor ou "pode ajudar"; logística só olha', fn_setores_dashboard: 'setores em que é líder (admin: todos)',
  fn_chat_eh_lider: 'admin ou líder', fn_setores_do_usuario: 'setores da pessoa', fn_pode_ver_quadro: 'setor da pessoa, logística ou admin',
  fn_pode_ver_card: 'setor, executor, participante, logística ou admin', fn_tempos_acesso: 'líder do setor/admin; senão a própria pessoa (com o módulo)',
  fn_tempos_ve_todos: 'admin ou líder', fn_aviso_publico_de: 'público do aviso (admin, liderança, logística, PCP)', fn_validar_execucao: 'admin ou líder do setor',
  fn_validar_auxilio: 'setor, "pode ajudar" ou admin; logística não', fn_validar_api: 'admin; logística em danificado, reposição e estoque livre; entrega pela logística',
  fn_validar_delegacao: 'admin ou líder do setor', fn_validar_marcas: 'admin', fn_chat_administra: 'administrador do grupo ou admin',
}
const COLUNAS = { papel: 'nível', super_admin: 'super admin', modulos: 'módulos', lider_do_setor: 'marca de líder', pode_auxiliar: '"pode ajudar"' }
function regraDe(corpo) {
  const c = semComentario(corpo)
  const r = new Set()
  for (const [f, d] of Object.entries(VELHAS)) if (new RegExp(`\\b${f}\\s*\\(`).test(c)) r.add(d)
  for (const [col, d] of Object.entries(COLUNAS)) if (new RegExp(`\\b${col}\\b`).test(c.replace(/'super_admin'/g, '').replace(/papel_no_fluxo/g, ''))) r.add(d)
  return [...r]
}
const codigosDe = (corpo) => [...new Set([...semComentario(corpo).matchAll(/'((?:producao|pcp|pedidos|logistica|rotas|comercial|dashboards|chat|inicio|configuracoes|avisos|modos|super|produtos)\.[a-z_.]+[a-z])'/g)].map((m) => m[1]))]
const ALCANCE = (corpo) => {
  const c = semComentario(corpo)
  return [c.includes('fn_pode_no_setor') || c.includes('fn_aparelho_no_setor') || c.includes('pode_no_setor') ? 'setores da pessoa' : '',
    c.includes('como_gestor') || c.includes('fn_setores_que_giro') ? 'onde é gestor' : '', c.includes('fn_alcanca_card') || c.includes('fn_pode_no_card') ? 'card que alcança' : '',
    c.includes('fn_alcanca_entrega') || c.includes('fn_pode_na_entrega') || c.includes('fn_na_equipe_da_rota') ? 'entrega que alcança' : '', c.includes('fn_eh_do_meu_time') || c.includes('fn_usuario_alcanca') ? 'time (abaixo)' : '',
    /fn_usuario_pode\(/.test(c) ? 'a pessoa do PIN / do aviso' : ''].filter(Boolean).join(', ')
}
const QUERY = `select n.nspname as esquema, p.proname as nome, p.oid::regprocedure::text as assinatura, p.prosrc as corpo,
  has_function_privilege('authenticated', p.oid, 'execute') as logado, p.prorettype = 'trigger'::regtype as gatilho
  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
 where n.nspname in ('public', 'plt_privado') and p.prokind = 'f' and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e')`
const antes = await montarBanco({ ate: '20261211100000_plt_permissoes_motor' })
const A = new Map((await antes.query(QUERY)).rows.map((r) => [r.assinatura, r]))
const polA = new Map((await antes.query(`select schemaname||'.'||tablename||' · '||policyname as nome, cmd, coalesce(qual,'')||' '||coalesce(with_check,'') as corpo from pg_policies`)).rows.map((r) => [r.nome, r]))
await antes.close()
const depois = await montarBanco()
const D = (await depois.query(QUERY)).rows
const polD = (await depois.query(`select schemaname||'.'||tablename||' · '||policyname as nome, cmd, coalesce(qual,'')||' '||coalesce(with_check,'') as corpo from pg_policies`)).rows
await depois.close()

const linhas = []
let portas = 0, privadas = 0, gatilhos = 0
for (const f of D.sort((a, b) => a.esquema.localeCompare(b.esquema) || a.nome.localeCompare(b.nome))) {
  const velha = A.get(f.assinatura)
  const regra = velha ? regraDe(velha.corpo) : []
  const codigos = codigosDe(f.corpo)
  if (!regra.length && !codigos.length && !(f.esquema === 'public' && f.nome.startsWith('plt_fn_'))) continue
  if (f.esquema === 'public') portas += 1
  else if (f.gatilho) gatilhos += 1
  else privadas += 1
  linhas.push(`| ${f.esquema === 'public' ? '' : 'privada · '}${f.gatilho ? 'gatilho · ' : ''}\`${f.nome}\` | ${velha ? regra.join('; ') || 'só "pessoa ativa logada" (ou nenhuma)' : '*nova*'} | ${codigos.map((c) => `\`${c}\``).join(' ou ') || '—'} | ${ALCANCE(f.corpo) || (codigos.length ? 'livre' : '')} |`)
}
const pol = polD.map((p) => `| ${p.nome} (${p.cmd}) | ${polA.has(p.nome) ? regraDe(polA.get(p.nome).corpo).join('; ') || '—' : '*nova*'} | ${codigosDe(p.corpo).map((c) => `\`${c}\``).join(' ou ') || '—'} |`)
// o armário (só em produção): as regras vivas que as migrations criaram
const migr = (await readdir(path.join(RAIZ, 'supabase/migrations'))).sort()
const armario = new Map()
for (const a of migr) {
  const t = semComentario(await readFile(path.join(RAIZ, 'supabase/migrations', a), 'utf8'))
  for (const m of t.matchAll(/create policy (\w+) on storage\.objects([\s\S]*?);/g)) armario.set(m[1], { corpo: m[2], a })
}
const arm = [...armario].map(([n, { corpo, a }]) => `| ${n} | ${a < '20261211' ? 'antes' : 'troca'} | ${codigosDe(corpo).map((c) => `\`${c}\``).join(' ou ') || (/fn_usuario_atual|fn_chat/.test(corpo) ? 'dono do arquivo / quem está na conversa' : '—')} |`)
const sinais = ['fn_card_pode_ouvir', 'fn_chat_pode_ouvir', 'fn_aviso_pode_ouvir', 'fn_chat_pode_transmitir']
const telas = TELAS.map((t) => `| \`${t.rota}\` | ${t.permissao ? t.permissao.map((c) => `\`${c}\``).join(' ou ') : `livre — ${t.livre}`} | ${t.menu ? `${t.menu.secao ? `${t.menu.secao} › ` : ''}${t.menu.rotulo}` : '—'} |`)
const funcoesServidor = [
  ['autenticacao · criar-usuario', 'admin ou líder (papel)', '`configuracoes.equipe.cadastrar` + cargo que pode dar + setor que gere'],
  ['autenticacao · editar-usuario', 'admin', '`configuracoes.equipe.editar` + time + cargo que pode dar'],
  ['autenticacao · pin-definir', 'admin ou líder (papel) nos setores dele', '`configuracoes.equipe.pin` + time'],
  ['autenticacao · setor-pin-definir', 'admin', '`configuracoes.setores.pin`'],
  ['autenticacao · setor-pin-conferir', 'qualquer logado (a tela: nível linha de produção)', '`producao.quadro.espiar_pin`'],
  ['chat-chamada · chat-gravacao · chat-push (ligar as chaves)', 'admin (pela porta do banco)', '`configuracoes.chat.gerir` (pela porta)'],
  ['chat-gravacao · iniciar', 'quem está na chamada', '`chat.gravar` (pela porta)'],
  ['api · calcular-rota · geocodificar · fotos-tiny · saude · tiny-*', 'chave de serviço ou pessoa ativa (sem nível)', 'sem mudança (chamada do sistema)'],
]
const texto = `---
titulo: "SESSAO-74 — o inventário das portas (Frente 0)"
tipo: dados
data: 2026-12-09
tags: [dados, sessao-74, permissoes]
---
# SESSAO-74 · O inventário: porta → regra de antes → permissão nova

> GERADO por \`node scripts/permissoes/inventario.mjs\`. A regra de antes é a da versão viva de cada função antes da troca; a permissão nova é a que a função pergunta ao motor depois dela ("ou" = basta uma). Base do guarda e da prova "ninguém perdeu nada". Diário: [[SESSAO-74]].

**Contagem:** ${portas} portas públicas · ${privadas} funções privadas · ${gatilhos} gatilhos · ${polD.length} políticas do banco · ${armario.size} regras do armário de arquivos · ${sinais.length} sinais ao vivo · ${funcoesServidor.length} linhas de funções do servidor · ${TELAS.length} telas.

## Telas (rota → permissão → menu)
| Rota | Permissão | Menu |
|---|---|---|
${telas.join('\n')}

## Funções do servidor
| Função | Regra de antes | Agora |
|---|---|---|
${funcoesServidor.map((l) => `| ${l.join(' | ')} |`).join('\n')}

## Sinais ao vivo
${sinais.map((s) => `- \`${s}\``).join('\n')} — a linha de cada um está na tabela das funções.

## Regras do armário de arquivos (produção)
| Regra | De quando | Pergunta |
|---|---|---|
${arm.join('\n')}

## Políticas do banco
| Política | Regra de antes | Agora |
|---|---|---|
${pol.join('\n')}

## Funções
| Função | Regra de antes | Permissão nova | Alcance |
|---|---|---|---|
${linhas.join('\n')}
`
await writeFile(path.join(RAIZ, '_docs/Plataforma/Execucao/dados/SESSAO-74-inventario.md'), texto)
console.log(`${portas} portas · ${privadas} privadas · ${gatilhos} gatilhos · ${polD.length} políticas · ${armario.size} armário · ${TELAS.length} telas · ${Math.round(texto.length / 1024)} KB`)
process.exit(0)
