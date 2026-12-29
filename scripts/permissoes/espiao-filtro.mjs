/**
 * SESSAO-75 (rodada 2) · O FILTRO DO MODO ESPIÃO NAS PORTAS QUE JÁ EXISTIAM
 *
 *   node scripts/permissoes/espiao-filtro.mjs            reescreve a atualização gerada
 *   node scripts/permissoes/espiao-filtro.mjs --conferir só confere (sai com erro se divergir)
 *
 * Para cada porta de LEITURA (as estáveis, mais a abertura) que lê uma tabela
 * marcada sem o filtro, troca cada leitura `from/join public.<tabela marcada> x`
 * por `from/join (select * from public.<tabela> where <filtro>) x`. O banco
 * "achata" a subconsulta: o plano e os índices são os mesmos, com o filtro a mais.
 *
 *  · porta comum: vê o real e o teste de quem pergunta
 *      (espiao is null or espiao = plt_privado.fn_espiao_atual())
 *  · painel e contagem (dashboards, tempos, metas, resumos): só o real, nem dentro
 *    do teste — "os dashboards nunca contam o marcado" — (espiao is null)
 *
 * Grava supabase/migrations/20261211320000_plt_espiao_portas.sql, com a trava de
 * impressão digital (como a das portas da SESSAO-74): se a função no banco não for
 * a versão de onde partiu (nem a nova), para e pede para gerar de novo.
 */
import { createHash } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const { montarBanco } = await import(pathToFileURL(path.join(RAIZ, 'supabase/testes/permissoes/montar-banco.mjs')).href)
const ARQ = 'supabase/migrations/20261211320000_plt_espiao_portas.sql'
const ANTES_DE = '20261211320000'
const md5 = (t) => createHash('md5').update(t.replace(/\r/g, '')).digest('hex')
const q = (t) => `'${String(t).replace(/'/g, "''")}'`

/** As portas de painel e contagem: só o real, sempre. */
export const SO_O_REAL = /^(plt_fn_dash_|plt_fn_tempos|plt_fn_tempo_|plt_fn_metas|plt_fn_meu_desempenho|plt_fn_modo_tv|plt_fn_resumo|plt_fn_painel|plt_fn_visao|plt_fn_motivos|fn_tempo|fn_tempos|fn_dash|fn_metas|fn_motivos|fn_resumo|fn_estoque_contar$|fn_estoque_por_produto$)/
/** As portas de escrita (voláteis) que também são leitura de tela. */
const LEITURA_VOLATIL = new Set(['plt_fn_abertura'])
/** Nunca: as do próprio espião, o motor e os gatilhos (a máquina enxerga tudo). */
const FORA = /^(fn_espiao_|plt_fn_espiao_|plt_espiao_|fn_pode|fn_usuario|fn_eh_|fn_catalogo|fn_permissoes|fn_aviso_publico_de|fn_alcanca)/

/**
 * As trocas a mais, por porta (texto exato que TEM que casar com a versão viva):
 * o card leva a marca do teste para a tela (o botão "Copiar para o teste" se
 * esconde pela marca, não pelo título).
 */
const TROCAS_A_MAIS = {
  fn_quadro_cards: [["'id', c.id, 'tipo', c.tipo,", "'id', c.id, 'espiao', c.espiao is not null, 'tipo', c.tipo,"]],
}

const NAO_E_ALIAS = new Set(['on', 'where', 'join', 'left', 'right', 'inner', 'outer', 'cross', 'full', 'natural', 'group', 'order', 'limit', 'offset',
  'for', 'union', 'except', 'intersect', 'using', 'lateral', 'window', 'having', 'returning', 'set', 'values', 'into', 'then', 'else', 'end', 'and', 'or', 'loop', 'when'])

export function filtrar(corpo, tabelas, soReal) {
  let trocas = 0
  const alvo = new RegExp(`\\b(from|join)(\\s+)public\\.(${tabelas.join('|')})\\b(\\s+(?:as\\s+)?([a-z_][a-z0-9_]*))?`, 'gi')
  const novo = corpo.replace(alvo, (tudo, palavra, espaco, tabela, resto, alias, pos, texto) => {
    // "delete from public.x" grava, não lê
    if (palavra.toLowerCase() === 'from' && /\bdelete\s+$/i.test(texto.slice(Math.max(0, pos - 12), pos))) return tudo
    const temAlias = alias && !NAO_E_ALIAS.has(alias.toLowerCase())
    const nome = temAlias ? alias : tabela
    const filtro = soReal ? `${tabela}.espiao is null` : `(${tabela}.espiao is null or ${tabela}.espiao = plt_privado.fn_espiao_atual())`
    trocas += 1
    return `${palavra}${espaco}(select * from public.${tabela} where ${filtro}) ${nome}${temAlias ? '' : resto ?? ''}`
  })
  return { novo, trocas }
}

async function gerar() {
  const bd = await montarBanco({ ate: ANTES_DE })
  const tabelas = (await bd.query(`select tabela from plt_privado.fn_espiao_tabelas()`)).rows.map((r) => r.tabela)
  const { rows } = await bd.query(`
    select n.nspname as esquema, p.proname as nome, p.oid::regprocedure::text as assinatura, p.prosrc as corpo,
           pg_get_functiondef(p.oid) as def, p.provolatile as vol
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname in ('public', 'plt_privado') and p.prokind = 'f' and p.prorettype <> 'trigger'::regtype
       and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e')
     order by 1, 2, 3`)
  await bd.close()
  const saida = []
  const impressoes = []
  for (const f of rows) {
    if (FORA.test(f.nome)) continue
    if (f.vol === 'v' && !LEITURA_VOLATIL.has(f.nome)) continue
    if (/fn_espiao_atual/.test(f.corpo)) continue
    const corpo = f.corpo.replace(/\r/g, '')
    let { novo, trocas } = filtrar(corpo, tabelas, SO_O_REAL.test(f.nome))
    for (const [de, para] of TROCAS_A_MAIS[f.nome] ?? []) {
      if (!novo.includes(de)) throw new Error(`${f.nome}: a troca a mais não casou com a versão viva → ${de}`)
      novo = novo.replace(de, () => para)
      trocas += 1
    }
    if (!trocas) continue
    const def = f.def.replace(/\r/g, '').replace(corpo, () => novo)
    saida.push(`${def.trim()};`)
    impressoes.push([f.assinatura, md5(corpo), md5(novo)])
  }
  return `-- ============================================================================
-- SESSAO-75 (rodada 2) · O FILTRO DO MODO ESPIÃO NAS PORTAS DE LEITURA
-- GERADO por scripts/permissoes/espiao-filtro.mjs. NÃO EDITE À MÃO.
-- Só o corpo muda: cada leitura de tabela marcada passa a ver o real e o teste de
-- quem pergunta (nos painéis e contagens, só o real). Assinatura, dono e quem
-- executa ficam como estão. ${saida.length} funções.
-- ============================================================================

do $trava$
declare
  v_f record;
  v_hoje text;
begin
  for v_f in select * from (values
${impressoes.map(([a, v, n]) => `    (${q(a)}, '${v}', '${n}')`).join(',\n')}
  ) as t (assinatura, antes, depois) loop
    select md5(replace(p.prosrc, chr(13), '')) into v_hoje from pg_proc p where p.oid = to_regprocedure(v_f.assinatura);
    -- (SESSAO-82b: e a versão que uma atualização LIGADA DEPOIS desta recriou, marcada no corpo
    -- "RECRIADA DEPOIS DA TROCA" — A-326; só pesa ao rodar tudo de novo, na bateria)
    if v_hoje is null or (v_hoje not in (v_f.antes, v_f.depois)
        and not exists (select 1 from pg_proc p where p.oid = to_regprocedure(v_f.assinatura)
                         and p.prosrc ~ 'RECRIADA DEPOIS DA TROCA')) then
      raise exception 'A função % mudou depois que esta atualização foi gerada. Rode scripts/permissoes/espiao-filtro.mjs de novo.', v_f.assinatura;
    end if;
  end loop;
end $trava$;

${saida.join('\n\n')}
`
}

// ============================================================================
// SESSAO-76 · AS PORTAS QUE GRAVAM (a dívida do espião zerada)
//
// Cada porta de ESCRITA (executável por quem está logado) que lê uma tabela
// marcada sem o filtro recebe o mesmo filtro das de leitura — e, conforme o caso:
//  · TRABALHA SÓ NO QUE É DO TESTE (o padrão): de fora, a linha do teste não
//    existe para a porta (o filtro a esconde); de dentro, o real é visível e
//    toda gravação passa pelo guarda de cada tabela marcada, que recusa mexer
//    no real com a frase de sempre;
//  · RECUSA DENTRO DO TESTE: a porta mexe em algo que não tem marca (cadastro,
//    configuração, a pessoa real): de dentro de um teste, recusa logo no começo
//    com a frase de sempre (RECUSA_DENTRO, abaixo, cada uma com o motivo);
//  · IGNORA SEM GRAVAR: como o "visto" da SESSAO-75 — o guarda devolve nada
//    (marcar como lida, ouvir, dar ciência no real).
// A varredura de escrita (supabase/testes/permissoes/espiao-escrita.mjs) prova.
// ============================================================================
const ARQ_ESCRITA = 'supabase/migrations/20261211370000_plt_espiao_portas_escrita.sql'
const ANTES_DE_ESCRITA = '20261211370000'
export const FRASE_ESPIAO = "No modo espião só dá para mexer no que nasceu no teste. Use 'Copiar para o teste'."

/** As portas que gravam o que não tem marca: dentro de um teste, recusam (o motivo de cada uma). */
const CONFIG = 'muda a configuração da fábrica'
const CADASTRO = 'mexe no cadastro de uma pessoa real'
const PRESENCA = 'mexe na presença e no tempo da pessoa real'
const TEMPO = 'muda as regras e os números do tempo de produção'
const ESTOQUE = 'muda o cadastro e os números do estoque real'
const TINY = 'liga, desliga ou reenvia o que vai para o Tiny'
export const RECUSA_DENTRO = {
  plt_fn_area_salvar: CONFIG, plt_fn_cargo_salvar: CONFIG, plt_fn_cargo_arquivar: CONFIG,
  plt_fn_automacao_salvar: CONFIG, plt_fn_automacao_ligar: CONFIG, plt_fn_automacao_arquivar: CONFIG, plt_fn_automacao_excluir: CONFIG,
  plt_fn_campo_salvar: CONFIG, plt_fn_campo_arquivar: CONFIG, plt_fn_campo_excluir: CONFIG,
  plt_fn_etiqueta_salvar: CONFIG, plt_fn_etiqueta_arquivar: CONFIG, plt_fn_etiqueta_excluir: CONFIG,
  plt_fn_motivo_salvar: CONFIG, plt_fn_pcp_ocultos_dias: CONFIG, plt_fn_setor_qualidade_definir: CONFIG, plt_fn_setor_cor_definir: CONFIG,
  plt_fn_definir_limite_execucoes: CONFIG, plt_fn_setor_auxiliar_todos: CONFIG,
  plt_fn_chat_definir_config: CONFIG, plt_fn_chat_gravacao_config_salvar: CONFIG, plt_fn_chat_recurso_desligar: CONFIG,
  plt_fn_chat_figurinha_acao: 'mexe nas figurinhas guardadas (a coleção real)', plt_fn_chat_figurinha_importar: 'mexe nas figurinhas guardadas (a coleção real)',
  plt_fn_chat_figurinha_pacote: 'mexe nos pacotes de figurinhas (a coleção real)',
  plt_fn_arquivar_usuario: CADASTRO, plt_fn_desarquivar_usuario: CADASTRO, plt_fn_excluir_usuario: CADASTRO, plt_fn_definir_nascimento: CADASTRO,
  plt_fn_pessoa_ajustar: CADASTRO, plt_fn_pessoa_cargo: CADASTRO, plt_fn_aviso_definir: 'muda os avisos que a pessoa real recebe',
  plt_fn_senha_decidir: 'decide o pedido de senha de uma pessoa real',
  plt_fn_pessoa_entrar: PRESENCA, plt_fn_pessoa_pausar: PRESENCA, plt_fn_pessoa_sair: PRESENCA, plt_fn_card_esquecido_responder: PRESENCA,
  plt_fn_tempo_config_salvar: TEMPO, plt_fn_tempo_decidir: TEMPO, plt_fn_tempo_equipe_salvar: TEMPO, plt_fn_tempo_excecao_salvar: TEMPO,
  plt_fn_tempo_excecao_remover: TEMPO, plt_fn_tempo_expediente_salvar: TEMPO, plt_fn_tempo_hora_extra_salvar: TEMPO,
  plt_fn_tempo_hora_extra_cancelar: TEMPO, plt_fn_tempo_modelo_confirmar: TEMPO, plt_fn_tempo_modelo_juntar: TEMPO,
  plt_fn_tempo_modelo_separar: TEMPO, plt_fn_tempo_recalcular: TEMPO, plt_fn_tempo_regras_salvar: TEMPO,
  plt_fn_tempo_trello_decidir: TEMPO, plt_fn_tempo_trello_ligar: TEMPO, plt_fn_tempos_painel_salvar: TEMPO, plt_fn_montar_juntos: TEMPO,
  plt_fn_estoque_definir_cobertura: ESTOQUE, plt_fn_estoque_definir_corte: ESTOQUE, plt_fn_estoque_definir_imagem: ESTOQUE,
  plt_fn_estoque_definir_minimo: ESTOQUE, plt_fn_estoque_definir_top_x: ESTOQUE, plt_fn_estoque_minimo_automatico: ESTOQUE,
  plt_fn_estoque_movimentar: ESTOQUE, plt_fn_produto_definir_tipo: ESTOQUE,
  plt_fn_tiny_carga: TINY, plt_fn_tiny_entrega_ligar: TINY, plt_fn_tiny_entrega_reenviar: TINY, plt_fn_tiny_estoque_ligar: TINY,
  plt_fn_tiny_estoque_desligar: TINY, plt_fn_tiny_mudancas_ligar: TINY,
  plt_fn_pedido_endereco_salvar: 'muda o endereço do pedido real', plt_fn_pedido_endereco_restaurar: 'muda o endereço do pedido real',
  plt_fn_geo_marcar: 'marca no mapa o endereço do pedido real', plt_fn_pedido_data_entrega: 'muda a data de entrega do pedido real',
  plt_fn_entrega_nao_realizada: 'muda a data combinada do pedido real (a entrega do teste não existe: a cópia é card avulso)',
  plt_fn_definir_id_producao: 'muda o número de produção do pedido real',
  // SESSAO-80 (trazida na 76c): a mensagem da véspera — a configuração e a saída da rota real
  plt_fn_aviso_entrega_salvar: CONFIG,
  plt_fn_rota_sai_as: 'muda o horário de saída da rota real (e o que a mensagem da véspera diz ao cliente)',
}

/** As que, de dentro de um teste, não gravam nada e não dão erro (o que devolvem). */
export const IGNORA_DENTRO = {
  plt_fn_chat_push_assinar: ["'{}'::jsonb", 'o aviso no celular de dentro do teste não sai (o aparelho não se cadastra)'],
  plt_fn_chat_push_cancelar: ['0', 'o aviso no celular de dentro do teste não sai (o aparelho não se descadastra)'],
  plt_fn_medir_tela: ['', 'a medição da tela de dentro do teste não conta'],
}

/** As trocas exatas nas portas que gravam (texto que TEM que casar com a versão viva). */
const TROCAS_ESCRITA = {
  plt_fn_registrar_log: [[
    `  insert into public.plt_presencas (usuario_id, visto_em) values (v_usuario, now())
    on conflict (usuario_id) do update set visto_em = excluded.visto_em;`,
    `  -- SESSAO-76: de dentro de um teste do modo espião, o "visto agora" real não muda
  if plt_privado.fn_espiao_atual() is null then
    insert into public.plt_presencas (usuario_id, visto_em) values (v_usuario, now())
      on conflict (usuario_id) do update set visto_em = excluded.visto_em;
  end if;`]],
}

/**
 * As que gravam tabela sem marca e PODEM rodar dentro do teste como estão (o
 * motivo, conferido). O guarda da varredura de escrita exige que toda porta que
 * grava tabela sem marca esteja numa das quatro listas.
 */
export const PODE_DENTRO = {
  plt_fn_abertura: 'o "visto agora" vem da porta de registro, que de dentro do teste não grava',
  plt_fn_registrar_log: 'o "visto agora" só grava fora do teste (a troca acima)',
  plt_fn_chat_excluir_grupo: 'apaga só as chamadas do grupo excluído, e o guarda exige que o grupo seja do teste',
  plt_fn_concluir_producao: 'só lê as etapas; grava fatos no card, e o guarda exige que o card seja do teste',
  plt_fn_devolucao_decidir: 'só lê as etapas; grava fatos no card, e o guarda exige que o card seja do teste',
  plt_fn_lote_soltar: 'só lê as etapas; grava fatos no card, e o guarda exige que o card seja do teste',
  plt_fn_soltar_card: 'só lê as etapas; grava fatos no card, e o guarda exige que o card seja do teste',
  plt_fn_entrega_desfazer: 'a fila do Tiny pula o que é do teste (nada sai); o fato vai no card, que o guarda exige ser do teste',
  plt_fn_liberar_peca: 'a fila do Tiny pula o que é do teste (nada sai); o fato vai no card, que o guarda exige ser do teste',
  plt_fn_pcp_cancelar: 'a fila do Tiny pula o que é do teste (nada sai); o fato vai no card, que o guarda exige ser do teste',
  plt_fn_pedido_voltar_pcp: 'a fila do Tiny pula o que é do teste (nada sai); o fato vai no card, que o guarda exige ser do teste',
  plt_fn_registrar_entrega: 'a fila do Tiny pula o que é do teste (nada sai); o fato vai no card, que o guarda exige ser do teste',
  plt_fn_trocar_pecas: 'a fila do Tiny pula o que é do teste (nada sai); o fato vai no card, que o guarda exige ser do teste',
  // SESSAO-82: portas novas (depois do gerador) que gravam o que não tem marca — a recusa de dentro
  // do teste está escrita à mão no começo de cada uma (a frase de sempre)
  plt_fn_caminhao_capacidade_salvar: 'recusa de dentro do teste no começo (muda a configuração da fábrica)',
  plt_fn_saida_fechar: 'recusa de dentro do teste no começo (muda a configuração da fábrica)',
  plt_fn_saida_reabrir: 'recusa de dentro do teste no começo (muda a configuração da fábrica)',
  plt_fn_pessoa_vendedor_tiny_definir: 'recusa de dentro do teste no começo (mexe no cadastro de uma pessoa real)',
  // SESSAO-82b
  plt_fn_vagas_validade_salvar: 'recusa de dentro do teste no começo (muda a validade da reserva, configuração da fábrica)',
}

/** A recusa no começo do corpo (depois do primeiro begin). */
export function recusarDentro(corpo, nome) {
  const m = /\bbegin\b/i.exec(corpo)
  if (!m) throw new Error(`${nome}: sem begin (a recusa precisa de corpo plpgsql)`)
  const fim = m.index + m[0].length
  const ignora = IGNORA_DENTRO[nome]
  const trecho = ignora
    ? `
  -- SESSAO-76: ${ignora[1]} — de dentro de um teste do modo espião, não grava nada
  if plt_privado.fn_espiao_atual() is not null then
    return${ignora[0] ? ` ${ignora[0]}` : ''};
  end if;`
    : `
  -- SESSAO-76: ${RECUSA_DENTRO[nome]} — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception '${FRASE_ESPIAO.replace(/'/g, "''")}' using errcode = 'insufficient_privilege';
  end if;`
  return corpo.slice(0, fim) + trecho + corpo.slice(fim)
}

/** O mesmo critério do guarda (espiao.mjs, bloco 8): lê tabela marcada e não filtra. */
export const leTabelaMarcada = (corpo, tabelas) => {
  const c = corpo.replace(/--[^\n]*/g, '').replace(/\/\*[\s\S]*?\*\//g, '')
  // "delete from" grava (o guarda da tabela cuida), não lê
  return tabelas.some((t) => new RegExp(`(?<!delete\\s+)\\b(from|join)\\s+(public\\.)?${t}\\b`, 'i').test(c))
}
export const temFiltro = (corpo) => /fn_espiao_atual|plt_espiao_marca|.espiao is null/.test(corpo)

async function gerarEscrita() {
  const bd = await montarBanco({ ate: ANTES_DE_ESCRITA })
  const tabelas = (await bd.query(`select tabela from plt_privado.fn_espiao_tabelas()`)).rows.map((r) => r.tabela)
  const { rows } = await bd.query(`
    select p.proname as nome, p.oid::regprocedure::text as assinatura, p.prosrc as corpo, pg_get_functiondef(p.oid) as def, l.lanname as lingua
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace join pg_language l on l.oid = p.prolang
     where n.nspname = 'public' and p.prokind = 'f' and p.prorettype <> 'trigger'::regtype
       and has_function_privilege('authenticated', p.oid, 'execute')
     order by 1, 2`)
  await bd.close()
  const saida = []
  const impressoes = []
  const recusadas = new Set()
  for (const f of rows) {
    if (FORA.test(f.nome)) continue
    const corpo = f.corpo.replace(/\r/g, '')
    const devendo = leTabelaMarcada(corpo, tabelas) && !temFiltro(corpo)
    const porNome = RECUSA_DENTRO[f.nome] || IGNORA_DENTRO[f.nome] || TROCAS_ESCRITA[f.nome]
    if (!devendo && !porNome) continue
    let { novo, trocas } = devendo ? filtrar(corpo, tabelas, false) : { novo: corpo, trocas: 0 }
    if (RECUSA_DENTRO[f.nome] || IGNORA_DENTRO[f.nome]) {
      if (f.lingua !== 'plpgsql') throw new Error(`${f.nome}: a recusa precisa de plpgsql (é ${f.lingua})`)
      novo = recusarDentro(novo, f.nome)
      recusadas.add(f.nome)
      trocas += 1
    }
    for (const [de, para] of TROCAS_ESCRITA[f.nome] ?? []) {
      if (!novo.includes(de)) throw new Error(`${f.nome}: a troca não casou com a versão viva → ${de}`)
      novo = novo.replace(de, () => para)
      recusadas.add(f.nome)
      trocas += 1
    }
    if (!trocas) continue
    const def = f.def.replace(/\r/g, '').replace(corpo, () => novo)
    saida.push(`${def.trim()};`)
    impressoes.push([f.assinatura, md5(corpo), md5(novo)])
  }
  // a recusa que não achou a porta (renomeada, apagada) é erro: a lista não pode mentir
  const sobrou = [...Object.keys(RECUSA_DENTRO), ...Object.keys(IGNORA_DENTRO), ...Object.keys(TROCAS_ESCRITA)].filter((n) => !recusadas.has(n))
  if (sobrou.length) throw new Error(`RECUSA_DENTRO com porta que não existe (ou não é de quem está logado): ${sobrou.join(', ')}`)
  return `-- ============================================================================
-- SESSAO-76 · A DÍVIDA DO ESPIÃO ZERADA: O FILTRO E A RECUSA NAS PORTAS QUE GRAVAM
-- GERADO por scripts/permissoes/espiao-filtro.mjs. NÃO EDITE À MÃO.
-- Só o corpo muda: cada leitura de tabela marcada passa a ver o real e o teste de
-- quem pergunta (de fora, a linha do teste não existe para a porta); as portas
-- que mexem no que não tem marca (cadastro, configuração, a pessoa real) recusam
-- de dentro de um teste, com a frase de sempre. Assinatura, dono e quem executa
-- ficam como estão. ${saida.length} funções (${recusadas.size} com a recusa, o "não grava" ou a troca).
-- ============================================================================

do $trava$
declare
  v_f record;
  v_hoje text;
begin
  for v_f in select * from (values
${impressoes.map(([a, v, n]) => `    (${q(a)}, '${v}', '${n}')`).join(',\n')}
  ) as t (assinatura, antes, depois) loop
    select md5(replace(p.prosrc, chr(13), '')) into v_hoje from pg_proc p where p.oid = to_regprocedure(v_f.assinatura);
    -- (SESSAO-82b: e a versão que uma atualização LIGADA DEPOIS desta recriou, marcada no corpo
    -- "RECRIADA DEPOIS DA TROCA" — A-326; só pesa ao rodar tudo de novo, na bateria)
    if v_hoje is null or (v_hoje not in (v_f.antes, v_f.depois)
        and not exists (select 1 from pg_proc p where p.oid = to_regprocedure(v_f.assinatura)
                         and p.prosrc ~ 'RECRIADA DEPOIS DA TROCA')) then
      raise exception 'A função % mudou depois que esta atualização foi gerada. Rode scripts/permissoes/espiao-filtro.mjs de novo.', v_f.assinatura;
    end if;
  end loop;
end $trava$;

${saida.join('\n\n')}
`
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  let divergiu = false
  for (const [arq, gerador] of [[ARQ, gerar], [ARQ_ESCRITA, gerarEscrita]]) {
    const novo = await gerador()
    const atual = await readFile(path.join(RAIZ, arq), 'utf8').catch(() => '')
    if (atual.replace(/\r/g, '') === novo) console.log(`igual     ${arq}`)
    else if (process.argv.includes('--conferir')) {
      console.error(`DIVERGIU  ${arq} — rode node scripts/permissoes/espiao-filtro.mjs`)
      divergiu = true
    } else {
      await writeFile(path.join(RAIZ, arq), novo)
      console.log(`gravado   ${arq} (${Math.round(novo.length / 1024)} KB)`)
    }
  }
  if (divergiu) process.exit(1)
}
