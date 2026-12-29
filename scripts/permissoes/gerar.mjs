/**
 * SESSAO-74 · O gerador das permissões.
 *
 *   node scripts/permissoes/gerar.mjs            reescreve os arquivos gerados
 *   node scripts/permissoes/gerar.mjs --conferir  só confere (sai com erro se divergir)
 *
 * 1. src/permissoes/catalogo.ts → ARQ_CATALOGO (o espelho no banco; ver a nota no nome)
 * 2. scripts/permissoes/mapa-portas.mjs + a versão mais nova de cada função
 *    (o banco local montado com todas as migrations ANTERIORES à troca)
 *    → supabase/migrations/20261211120000 (as portas perguntando ao motor)
 *
 * Quando a main trouxer portas novas (a capa, as chamadas), rode de novo: cada
 * função é recriada a partir da versão mais nova, nunca de uma cópia antiga.
 */
import { createHash } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import { pathToFileURL, fileURLToPath } from 'node:url'
import path from 'node:path'
import { APAGADAS, CASCAS, FRASES, PORTAS } from './mapa-portas.mjs'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const importar = (p) => import(pathToFileURL(path.join(RAIZ, p)).href)
const { CATALOGO } = await importar('src/permissoes/catalogo.ts')
const { montarBanco } = await importar('supabase/testes/permissoes/montar-banco.mjs')

// Os arquivos de 20261211110000 e 20261214110000 são história (o de 14/12 é da SESSAO-81). Depois que este for
// LIGADO, a próxima mudança do catálogo troca o nome aqui por um arquivo novo: atualização
// ligada não se reescreve (SESSAO-81). SESSAO-82b: o da 82 (20261214160000) vai ao ar antes
// deste e não se reescreve — a 82b grava num arquivo seu. SESSAO-88: o da 82b já está ligado — a 88
// grava no dela (20261222100000), gerado de novo na junção com a 86 (que já está no ar). SESSAO-94: o da 88
// já está ligado — a 94 grava no dela (20261224135000, a chave de imprimir as etiquetas das peças).
// SESSAO-96 (mais-1): a 96 sobe depois da 94 e grava no dela (20261224160000), gerado de novo por cima
// da 94 — com a chave de imprimir as etiquetas E a de ligar o projeto de corte ao pedido.
const ARQ_CATALOGO = 'supabase/migrations/20261224160000_plt_96_catalogo.sql'
const ARQ_PORTAS = 'supabase/migrations/20261211120000_plt_permissoes_portas.sql'
const PRIMEIRA_DA_TROCA = '20261211100000_plt_permissoes_motor'

const q = (t) => (t == null ? 'null' : `'${String(t).replace(/'/g, "''")}'`)
const b = (v) => (v ? 'true' : 'false')

// ------------------------------------------------------------ 1 · o catálogo
function sqlDoCatalogo() {
  const linhas = CATALOGO.map(
    (p) =>
      `    (${[p.codigo, p.grupo, p.area, p.tela, p.acao, p.nivel].map(q).join(', ')}, ${b(p.soSuper)}, ${b(p.explicita)}, ${q(p.modo)}${p.modo ? '' : '::text'}, ${b(p.reservada)})`,
  )
  return `-- ============================================================================
-- O CATÁLOGO NO BANCO (SESSAO-74; desde a SESSAO-81, neste arquivo)
-- GERADO por scripts/permissoes/gerar.mjs a partir de src/permissoes/catalogo.ts.
-- NÃO EDITE À MÃO: mude o .ts e gere de novo (um teste reprova se divergirem).
-- ============================================================================
create or replace function plt_privado.fn_catalogo()
returns table (codigo text, grupo text, area text, tela text, acao text, nivel text,
               so_super boolean, explicita boolean, modo text, reservada boolean)
language sql immutable set search_path = '' as $catalogo$
  values
${linhas.join(',\n')}
$catalogo$;

revoke all on function plt_privado.fn_catalogo() from public, anon, authenticated;
-- (SESSAO-81: "quem tinha o quê antes da troca" servia só à conversão e não se gera
-- mais; a atualização da limpeza apaga a função que guardava esse retrato)

-- O catálogo mudou: a conta pronta de quem já tem cargo acompanha (o Admin
-- completo e o dono ganham sozinhos a permissão nova).
update public.plt_usuarios u
   set permissoes_efetivas = plt_privado.fn_permissoes_calcular(u.nivel, c.permissoes, u.permissoes_extra, u.permissoes_tiradas)
  from public.plt_cargos c
 where c.id = u.cargo_id
   and u.permissoes_efetivas is distinct from
       plt_privado.fn_permissoes_calcular(u.nivel, c.permissoes, u.permissoes_extra, u.permissoes_tiradas);
`
}

// --------------------------------------------------------------- 2 · as portas
const REGRAS_ANTIGAS =
  /\b(fn_eh_admin|fn_eh_super_admin|fn_eh_lider\w*|fn_tem_modulo|fn_negar_sem_modulo|fn_eh_logistica|fn_eh_entregador|fn_eh_so_tv|fn_tem_modo_tv|fn_pode_ver_expedicao|fn_pode_editar_card|fn_pode_mexer_entrega|fn_chat_eh_lider|fn_setores_dashboard|fn_setores_que_lidero)\b|\b(super_admin|modulos|lider_do_setor|pode_auxiliar)\b/
export const semComentario = (t) => t.replace(/--[^\n]*/g, '').replace(/\/\*[\s\S]*?\*\//g, '')
const md5 = (t) => createHash('md5').update(t.replace(/\r/g, '')).digest('hex')

// SESSAO-76c: a recusa por falta de permissão fala de PERMISSÃO, não do papel antigo
// ("é gesto da logística…", "é de quem vê o card…"): cada raise com o código
// insufficient_privilege cuja frase cita um papel vira "Você não tem a permissão de …",
// a partir da ação do catálogo. Frases com % (argumentos) ficam como estão.
const POR_CODIGO = new Map(CATALOGO.map((p) => [p.codigo, p]))
const FALA_DE_PAPEL = /(gesto d|é d[aoe]s? |é de quem|são d[aoe]s? |só (o|a|do|da) |somente |administrador|\badmin\b|log[ií]stica|l[ií]der|lideran[cç]a|PCP\/|super admin|entregador|equipe d|quem v[eê] o card|pessoal da produ|só olhando)/i
export function frasePermissao(codigo) {
  const p = POR_CODIGO.get(codigo)
  if (!p) throw new Error(`frase: ${codigo} não está no catálogo`)
  const a = p.acao.replace(/\s*_?\(reservada.*$/, '').trim()
  return /^Pode /.test(a)
    ? `Você não tem a permissão de ${a.slice(5).replace(/^./, (c) => c.toLowerCase())}.`
    : `Você não tem a permissão: ${a.replace(/^./, (c) => c.toLowerCase())}.`
}
/** Na porta de várias permissões, a da frase é a que a frase antiga citava (o verbo da ação). */
function codigoDaFrase(msg, codigos) {
  const m = msg.toLowerCase()
  const achou = codigos.find((c) => {
    const verbo = (POR_CODIGO.get(c)?.acao ?? '').replace(/^Pode /, '').split(/[\s,]/)[0].toLowerCase()
    return verbo.length >= 4 && m.includes(verbo.slice(0, 5))
  })
  return achou ?? codigos[0]
}
/** As frases trocadas (antiga → nova): `--frases <arquivo>` grava (a bateria antiga confere as frases). */
export const TROCAS_DE_FRASE = new Map()
export function frasesDePermissao(corpo, codigos) {
  const lista = [codigos].flat()
  return corpo.replace(/raise exception(\s+)'((?:[^']|'')*)'([^;]*?insufficient_privilege[^;]*;)/g, (tudo, esp, msg, resto) => {
    if (msg.includes('%') || !FALA_DE_PAPEL.test(msg)) return tudo
    const nova = frasePermissao(codigoDaFrase(msg, lista))
    TROCAS_DE_FRASE.set(msg.replace(/''/g, "'"), nova)
    return `raise exception${esp}'${nova.replace(/'/g, "''")}'${resto}`
  })
}

/** A recusa com a frase no começo do corpo: plpgsql depois do 1º begin; sql, um select antes. */
function exigirNoComeco(corpo, f, codigos) {
  const chamada = `plt_privado.fn_exigir(array[${codigos.map((c) => `'${c}'`).join(', ')}], '${frasePermissao(codigos[0]).replace(/'/g, "''")}')`
  const marca = '-- SESSAO-76c: a leitura principal da tela recusa com a frase'
  if (f.lingua === 'sql') return `
  ${marca}
  select ${chamada};${corpo}`
  const m = /\bbegin\b/i.exec(corpo)
  if (!m) throw new Error(`${f.nome}: exigir sem begin`)
  const fim = m.index + m[0].length
  return `${corpo.slice(0, fim)}
  ${marca}
  perform ${chamada};${corpo.slice(fim)}`
}

function corpoNovo(f, regra) {
  const { codigo, trocas = [], corpo, exigir } = typeof regra === 'object' && !Array.isArray(regra) ? regra : { codigo: regra }
  let novo = corpo ?? f.corpo.replace(/\r/g, '')
  for (const [de, para] of trocas) {
    const antes = novo
    novo = novo.replace(de, typeof para === 'string' && typeof de === 'string' ? () => para : para)
    if (novo === antes) throw new Error(`${f.nome}: a troca não casou com a versão viva → ${de}`)
  }
  if (codigo) {
    const codigos = [codigo].flat()
    const expr = codigos.length === 1 ? `plt_privado.fn_pode('${codigos[0]}')` : `plt_privado.fn_pode_alguma(array[${codigos.map((c) => `'${c}'`).join(', ')}])`
    novo = novo
      .replace(/perform plt_privado\.fn_tempo_so_admin\(\)/g, `perform plt_privado.fn_exigir(array[${codigos.map((c) => `'${c}'`).join(', ')}], 'Só um administrador mexe nas regras de tempo.')`)
      .replace(/plt_privado\.(fn_pode_ver_expedicao|fn_eh_admin|fn_eh_super_admin|fn_chat_eh_lider)\(\)/g, expr)
  }
  for (const [de, para] of FRASES) novo = novo.replace(de, para)
  if (codigo) novo = frasesDePermissao(novo, [codigo].flat())
  // SESSAO-76c: a LEITURA PRINCIPAL da tela recusa com a frase (e não volta vazia, calada)
  if (exigir) novo = exigirNoComeco(novo, f, [codigo].flat())
  // u.nivel = 'super_admin' é linguagem do motor, não a coluna antiga
  const sobra = semComentario(novo).replace(/'super_admin'/g, '').match(REGRAS_ANTIGAS)
  if (sobra) throw new Error(`${f.nome}: sobrou regra antiga → ${sobra[0]}`)
  return novo
}

async function sqlDasPortas() {
  const bd = await montarBanco({ ate: PRIMEIRA_DA_TROCA })
  const { rows } = await bd.query(`
    select n.nspname as esquema, p.proname as nome, p.oid::regprocedure::text as assinatura,
           p.prosrc as corpo, pg_get_functiondef(p.oid) as def, (select l.lanname from pg_language l where l.oid = p.prolang) as lingua
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname in ('public', 'plt_privado') and p.prokind = 'f'
     order by n.nspname, p.proname, 3`)
  const regras = { ...PORTAS, ...Object.fromEntries(Object.entries(CASCAS).map(([n, corpo]) => [n, { codigo: null, corpo, casca: true }])) }
  const erros = []
  const saida = []
  const impressoes = []
  for (const [nome, regra] of Object.entries(regras)) {
    const alvos = rows.filter((r) => r.nome === nome)
    if (alvos.length === 0) erros.push(`${nome}: não existe no banco`)
    for (const f of alvos) {
      try {
        const novo = corpoNovo(f, regra)
        if (novo === f.corpo.replace(/\r/g, '')) throw new Error(`${nome}: nada mudou`)
        const def = f.def.replace(/\r/g, '').replace(f.corpo.replace(/\r/g, ''), () => novo)
        saida.push(`${def.trim()};${regra.casca ? `\ncomment on function ${f.assinatura} is 'OBSOLETA (SESSAO-74): casca do motor, só para porta antiga que ainda não foi trocada. Porta nova chama plt_privado.fn_pode.';` : ''}`)
        impressoes.push([f.assinatura, md5(f.corpo), md5(novo)])
      } catch (e) {
        erros.push(e.message)
      }
    }
  }
  await bd.close()
  if (erros.length) throw new Error(`O gerador parou:\n  ${erros.join('\n  ')}`)
  return `-- ============================================================================
-- SESSAO-74 · 3 de 5 · AS PORTAS PERGUNTAM AO MOTOR
-- GERADO por scripts/permissoes/gerar.mjs a partir de scripts/permissoes/mapa-portas.mjs
-- e da versão mais nova de cada função. NÃO EDITE À MÃO.
-- Só o corpo muda: a assinatura, o dono e quem pode executar ficam como estão.
-- ============================================================================

-- A trava: cada função do banco tem que ser a versão de onde esta partiu (ou já
-- a nova, quando se aplica de novo). Se alguém mexeu nela depois, para aqui — é
-- rodar o gerador outra vez, não passar por cima.
do $trava$
declare
  v_f record;
  v_hoje text;
begin
  for v_f in select * from (values
${impressoes.map(([a, v, n]) => `    (${q(a)}, '${v}', '${n}')`).join(',\n')}
  ) as t (assinatura, antes, depois) loop
    select md5(replace(p.prosrc, chr(13), '')) into v_hoje from pg_proc p where p.oid = to_regprocedure(v_f.assinatura);
    -- (SESSAO-75: a versão que o modo espião recriou depois — o filtro do espião — também
    -- vale: rodar tudo de novo, na ordem, devolve a dela logo em seguida)
    -- (14/12/2026 03:22, OK do dono: programar entrega e programar a rota com paradas
    -- estão no banco real sem os comentários da versão de 24/11 — o mesmo corpo, sem
    -- comentário; a trava aceita as duas versões. Nenhuma outra diferença passa.)
    if (v_f.assinatura, v_hoje) in (
        ('plt_fn_programar_entrega(bigint,date,bigint,integer,jsonb)', '9e86587bba2802ac7bbac72473c93802'),
        ('plt_fn_programar_rota_paradas(date,bigint,integer,bigint[],jsonb,jsonb)', 'a145e74d8522a8b8e4e9dd8d4631bea6')) then
      continue;
    end if;
    if v_hoje is null or (v_hoje not in (v_f.antes, v_f.depois)
        and not exists (select 1 from pg_proc p where p.oid = to_regprocedure(v_f.assinatura)
                         -- (SESSAO-81: e a versão que uma atualização LIGADA DEPOIS desta recriou,
                         -- marcada no corpo; só pesa ao rodar tudo de novo, na bateria — no banco
                         -- real esta atualização já está ligada e não roda outra vez)
                         and p.prosrc ~ '(fn_espiao_atual|\.espiao is null|SESSAO-75: |RECRIADA DEPOIS DA TROCA)')) then
      raise exception 'A função % mudou depois que esta atualização foi gerada. Rode scripts/permissoes/gerar.mjs de novo.', v_f.assinatura;
    end if;
  end loop;
end $trava$;

${saida.join('\n\n')}

-- Viraram "trocar o cargo" e "ajustar por pessoa", na Equipe.
${APAGADAS.map((f) => `drop function if exists ${f};`).join('\n')}
`
}

const conferir = process.argv.includes('--conferir')
const arqFrases = process.argv.includes('--frases') ? process.argv[process.argv.indexOf('--frases') + 1] : null
let divergiu = false
for (const [arq, gerar] of [[ARQ_CATALOGO, sqlDoCatalogo], [ARQ_PORTAS, sqlDasPortas]]) {
  const novo = await gerar()
  const atual = await readFile(path.join(RAIZ, arq), 'utf8').catch(() => '')
  if (atual.replace(/\r/g, '') === novo) console.log(`igual     ${arq}`)
  else if (conferir) {
    divergiu = true
    console.error(`DIVERGIU  ${arq} — rode node scripts/permissoes/gerar.mjs`)
  } else {
    await writeFile(path.join(RAIZ, arq), novo)
    console.log(`gravado   ${arq} (${Math.round(novo.length / 1024)} KB)`)
  }
}
if (arqFrases) await writeFile(arqFrases, JSON.stringify([...TROCAS_DE_FRASE], null, 1))
process.exit(divergiu ? 1 : 0)
