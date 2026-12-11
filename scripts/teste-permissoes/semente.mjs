/**
 * SESSAO-76 · O AMBIENTE DE TESTE DAS PERMISSÕES — o banco local e a fábrica de
 * mentira: as pessoas de teste (todos os cargos e modos) e os dados (PCP, cards
 * em todos os setores, estoque, aguardo, danificados, devolução, rotas de hoje e
 * de amanhã com equipe, listas de disparo, chat, afazeres, metas, sugestões e
 * avisos). Tudo começa com "TESTE". Login e senha valem SÓ neste computador.
 */
import { PGlite } from '@electric-sql/pglite'
import { pg_trgm } from '@electric-sql/pglite/contrib/pg_trgm'
import { readFile, readdir } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { AMBIENTE, ESQUEMA_STORAGE } from '../../supabase/testes/blocos/sessao-69-permissoes.mjs'

export const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
/** A senha de todas as pessoas de teste (só deste ambiente local; nunca de produção). */
export const SENHA = 'teste76'
/** A senha padrão de quem é criado pela tela (a função de verdade pede troca no 1º login). */
export const SENHA_PADRAO = 'trocar76'

/** As pessoas de teste: [chave, nome, cargo, setores [codigo, gestor], extra]. */
export const PESSOAS = [
  ['super', 'TESTE Super Admin', 'super_admin', [], { super: true }],
  ['admin', 'TESTE Admin Completo', 'admin', []],
  ['adminfin', 'TESTE Admin Financeiro', 'teste_admin_financeiro', []],
  ['gestor', 'TESTE Gestor Montagem', 'gestor_producao', [['montagem', true]]],
  ['pcp', 'TESTE Adm PCP e Logística', 'adm_pcp_logistica', [['pcp', false]]],
  ['logistica', 'TESTE Adm Logística', 'adm_logistica', [['aguardo', false]]],
  ['vendedor', 'TESTE Vendedor', 'vendedor', []],
  ['operador', 'TESTE Operador 2 Setores', 'operador_producao', [['montagem', false], ['fitamento', false]]],
  ['personalizado', 'TESTE Operador Personalizado', 'operador_producao', [['montagem', false]], { extra: ['producao.avulso.criar'], tiradas: ['producao.card.comentar'] }],
  ['rotas', 'TESTE Operador Rotas', 'operador_rotas', [['rotas', false]]],
  ['entregador', 'TESTE Entregador', 'entregador', [['rotas', false]]],
  ['tv', 'TESTE Modo TV', 'tv', []],
  ['arquivado', 'TESTE Pessoa Arquivada', 'operador_producao', [['montagem', false]], { arquivado: true }],
]
/** Os PINs (pessoa: 2 a 4 dígitos; setor: 2 dígitos). */
export const PINS = { operador: '7601', personalizado: '7602', gestor: '7603' }
export const PIN_SETOR = { codigo: 'montagem', pin: '76' }

export async function montarBancoLocal() {
  const bd = new PGlite({ extensions: { pg_trgm } })
  await bd.exec(AMBIENTE)
  await bd.exec(ESQUEMA_STORAGE)
  // como a Supabase: o papel logado recebe as tabelas novas (as atualizações tiram o que não pode)
  await bd.exec(`
    grant usage on schema public, auth to anon, authenticated, service_role;
    alter default privileges in schema public grant select, insert, update, delete on tables to anon, authenticated, service_role;
    alter default privileges in schema public grant usage, select on sequences to anon, authenticated, service_role;
    create or replace function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
    create or replace function auth.role() returns text language sql stable as $$ select nullif(current_setting('request.jwt.claim.role', true), '') $$;
  `)
  await bd.exec(await readFile(path.join(RAIZ, '_docs/Supabase-fabrica/supabase-fabrica-schema.sql'), 'utf8'))
  const pasta = path.join(RAIZ, 'supabase/migrations')
  for (const f of (await readdir(pasta)).filter((x) => x.endsWith('.sql')).sort()) {
    try {
      await bd.exec(await readFile(path.join(pasta, f), 'utf8'))
    } catch (e) {
      throw new Error(`${f}: ${e.message}`)
    }
  }
  await bd.exec(`insert into storage.buckets (id, name, public) values
    ('plt-anexos', 'plt-anexos', false), ('plt-chat', 'plt-chat', false), ('plt-sugestoes', 'plt-sugestoes', false),
    ('plt-figurinhas', 'plt-figurinhas', false), ('plt-gravacao', 'plt-gravacao', false), ('plt-imagens', 'plt-imagens', true)
    on conflict (id) do nothing`)
  return bd
}

const uuidDe = (n) => `76000000-0000-4000-8000-${String(n).padStart(12, '0')}`

/**
 * Semeia as pessoas e a fábrica de mentira. Devolve { logins, ids, setores }.
 * `logins`: e-mail → { id (login), senha }.
 */
export async function semear(bd) {
  const um = async (sql, p) => (await bd.query(sql, p)).rows[0]
  const linhas = async (sql, p) => (await bd.query(sql, p)).rows
  const como = (auth) => bd.query("select set_config('request.jwt.claim.sub', $1, false)", [auth ?? ''])
  const setor = Object.fromEntries((await linhas(`select codigo, id::int from public.plt_setores`)).map((s) => [s.codigo, s.id]))

  // ---------------------------------------------------------------- o cargo a mais
  await bd.exec(`insert into public.plt_cargos (tipo, chave, nome, nivel, area, permissoes)
    select 'cargo', 'teste_admin_financeiro', 'TESTE Admin Financeiro', 'admin', 'financeiro',
           array(select c.codigo from plt_privado.fn_catalogo() c where not c.so_super and c.modo is null
                   and (c.codigo like 'dashboards.%' or c.codigo like 'inicio.%' or c.codigo like 'chat.%' or c.codigo like 'configuracoes.equipe.%'))
     where not exists (select 1 from public.plt_cargos where chave = 'teste_admin_financeiro')`)

  // ---------------------------------------------------------------- as pessoas
  const logins = new Map()
  const ids = {}
  const auth = {}
  for (const [i, [chave, nome, cargo, setores, extra = {}]] of PESSOAS.entries()) {
    const login = uuidDe(i + 1)
    const email = `teste.${chave}@teste.local`
    const cargoId = (await um(`select id::int from public.plt_cargos where chave = $1 and tipo = 'cargo'`, [cargo]))?.id
    if (!cargoId) throw new Error(`o cargo ${cargo} não existe no banco local`)
    const r = await um(`insert into public.plt_usuarios (nome, email, cpf, usuario, auth_user_id, cargo_id, senha_padrao, super_admin, papel)
      values ($1, $2, $3, $4, $5, $6, false, $7, $8) returning id`,
      [nome, email, `760.000.${String(i + 1).padStart(3, '0')}-76`, `teste.${chave}`, login, cargoId, !!extra.super, extra.super ? 'admin' : 'operador'])
    ids[chave] = r.id
    auth[chave] = login
    logins.set(email, { id: login, senha: SENHA })
    for (const [s, gestor] of setores) {
      if (!setor[s]) continue
      await bd.query(`insert into public.plt_usuario_setores (usuario_id, setor_id, lider_do_setor) values ($1, $2, $3)`, [r.id, setor[s], gestor])
    }
    if (extra.extra || extra.tiradas)
      await bd.query(`update public.plt_usuarios set permissoes_extra = $2, permissoes_tiradas = $3 where id = $1`, [r.id, extra.extra ?? [], extra.tiradas ?? []])
  }

  // ---------------------------------------------------------------- etapas de cada setor de produção
  const producao = await linhas(`select id::int, codigo from public.plt_setores where papel_no_fluxo = 'producao' order by ordem`)
  for (const s of producao) {
    if ((await um(`select count(*)::int as n from public.plt_etapas where setor_id = $1`, [s.id])).n) continue
    await bd.exec(`insert into public.plt_etapas (setor_id, nome, ordem, eh_fila) values
      (${s.id}, 'TESTE FILA', 10, true), (${s.id}, 'TESTE FAZENDO', 20, false), (${s.id}, 'TESTE PRONTO', 30, false)`)
  }
  if (setor.estoque && !(await um(`select count(*)::int as n from public.plt_etapas where eh_danificado`)).n)
    await bd.exec(`insert into public.plt_etapas (setor_id, nome, ordem, eh_danificado) values (${setor.estoque}, 'DANIFICADO', 98, true)`)
  await bd.exec(`update public.plt_setores set qualidade_envio_tipos = '{}', qualidade_recebimento_tipos = '{}'`).catch(() => null)

  // ---------------------------------------------------------------- clientes, produtos e pedidos
  await como('')
  await bd.exec(`insert into public.produtos (tiny_id, codigo, descricao, situacao) values
    (7601, 'T76-GR', 'TESTE Guarda-roupa Casal', 'A'), (7602, 'T76-ME', 'TESTE Mesa de Jantar', 'A'), (7603, 'T76-CO', 'TESTE Cômoda 4 Gavetas', 'A')
    on conflict (tiny_id) do nothing`)
  const clientes = []
  for (const [n, bairro] of [['TESTE Cliente Maria', 'Ponta Negra'], ['TESTE Cliente João', 'Capim Macio'], ['TESTE Cliente Ana', 'Lagoa Nova']])
    clientes.push((await um(`insert into public.clientes (nome, fone, endereco, numero, bairro, cidade, uf, cep) values ($1, '84999997600', 'Rua do Teste', '76', $2, 'Natal', 'RN', '59000000') returning id::int`, [n, bairro])).id)
  let numero = 976000
  async function pedido(itens = 1, situacao = 'Em aberto', produto = ['T76-GR', 'TESTE Guarda-roupa Casal']) {
    numero += 1
    await bd.exec(`insert into public.pedidos (numero, cliente_id, situacao, origem, data_pedido) values (${numero}, ${clientes[numero % 3]}, '${situacao}', 'webhook', current_date);
      insert into public.pedido_itens (pedido_id, seq, codigo, descricao, quantidade) values ((select id from public.pedidos where numero = ${numero}), 1, '${produto[0]}', '${produto[1]}', ${itens});`)
    return { ...(await um(`select p.id::int as pedido, c.id::int as card from public.pedidos p left join public.plt_cards c on c.pedido_id = p.id and c.tipo = 'pedido' where p.numero = ${numero}`)), numero }
  }
  async function unidade(p, setorCodigo, etapaNome = null, produto = ['T76-GR', 'TESTE Guarda-roupa Casal']) {
    const id = (await um(`insert into public.plt_cards (tipo, pedido_id, produto_tiny_id, card_pai_id, item_seq, item_codigo, item_descricao, indice_unidade, total_unidades)
      values ('unidade', ${p?.pedido ?? 'null'}, ${p ? 'null' : 7601}, ${p?.card ?? 'null'}, 1, '${produto[0]}', '${produto[1]}', 1, 1) returning id::int`)).id
    const etapa = etapaNome ? `(select id from public.plt_etapas where setor_id = ${setor[setorCodigo]} and nome = '${etapaNome}' limit 1)` : 'null'
    await bd.exec(`insert into public.plt_eventos (card_id, tipo, setor_destino_id, etapa_destino_id, origem) values (${id}, 'card_criado', ${setor[setorCodigo]}, ${etapa}, 'api')`)
    return id
  }
  const dados = { pcp: [], producao: {}, aguardo: [], rotas: {} }
  // o PCP: pedidos aguardando liberação
  for (let k = 0; k < 3; k += 1) dados.pcp.push(await pedido(2, 'Em aberto', k === 1 ? ['T76-ME', 'TESTE Mesa de Jantar'] : ['T76-GR', 'TESTE Guarda-roupa Casal']))
  // cards em todos os setores de produção (na fila e trabalhando)
  for (const s of producao) {
    dados.producao[s.codigo] = [await unidade(await pedido(1), s.codigo, 'TESTE FILA'), await unidade(await pedido(1), s.codigo, 'TESTE FAZENDO')]
  }
  // estoque livre, danificado e devolução
  if (setor.estoque) {
    dados.estoque = [await unidade(null, 'estoque'), await unidade(null, 'estoque')]
    dados.danificado = await unidade(null, 'estoque', 'DANIFICADO')
  }
  if (setor.devolucao) dados.devolucao = await unidade(await pedido(1), 'devolucao')
  // prontos no aguardo (esperando programação) e as rotas de hoje e de amanhã
  for (let k = 0; k < 5; k += 1) {
    const p = await pedido(1)
    await unidade(p, 'aguardo')
    dados.aguardo.push(p)
  }
  const caminhoes = []
  for (const [nome, placa] of [['TESTE Baú 1', 'TST7A60'], ['TESTE Baú 2', 'TST7B60']])
    caminhoes.push((await um(`insert into public.plt_caminhoes (nome, placa) values ($1, $2) returning id::int`, [nome, placa])).id)
  await como(auth.super)
  const hoje = `(now() at time zone 'America/Fortaleza')::date`
  for (const [i, p] of dados.aguardo.slice(0, 3).entries()) await bd.exec(`select public.plt_fn_programar_entrega(${p.card}, ${hoje} + ${i === 2 ? 1 : 0}, ${caminhoes[0]})`)
  await como('')
  for (const d of [0, 1]) for (const quem of ['entregador', 'rotas'])
    await bd.exec(`insert into public.plt_programacao_equipes (data_entrega, caminhao_id, rota, usuario_id) values (${hoje} + ${d}, ${caminhoes[0]}, 1, '${ids[quem]}') on conflict do nothing`)
  dados.rotas = { caminhoes, hoje: dados.aguardo.slice(0, 2).map((p) => p.numero), amanha: [dados.aguardo[2].numero] }

  // ---------------------------------------------------------------- motivos, card avulso, lote
  for (const tipo of ['nao_entregue', 'desfazer_entrega', 'mover', 'standby', 'pausa']) {
    await bd.exec(`insert into public.plt_motivos (tipo, texto, ordem) select '${tipo}', 'TESTE Motivo', 99 where not exists (select 1 from public.plt_motivos where tipo = '${tipo}')`).catch(() => null)
  }
  await como(auth.gestor)
  await bd.exec(`select public.plt_fn_avulso_criar('TESTE Card avulso da Montagem', 'um trabalho que não vem de pedido', null, null, null, null, null, null, ${setor.montagem})`).catch(() => null)
  await como('')

  // ---------------------------------------------------------------- listas de disparo (a Interleads é falsa)
  dados.listas = []
  for (const nome of ['TESTE Lista Recompra', 'TESTE Lista Pós-venda']) {
    const lista = (await um(`insert into public.listas_disparo (nome, modelo) values ($1, '{"nome": "teste_modelo_76"}'::jsonb) returning id`, [nome])).id
    for (const [k, cliente] of ['TESTE Cliente Maria', 'TESTE Cliente João', 'TESTE Cliente Ana'].entries())
      await bd.query(`insert into public.listas_disparo_membros (lista_id, telefone, nome_cliente) values ($1, $2, $3)`, [lista, `8499999${7610 + k}`, cliente])
    dados.listas.push(lista)
  }

  // ---------------------------------------------------------------- o chat
  await bd.exec(`update public.plt_chat_config set criar_grupos = 'todos' where id = 1`).catch(() => null)
  await como(auth.super)
  const membros = ['admin', 'gestor', 'operador', 'pcp', 'vendedor'].map((k) => `'${ids[k]}'`).join(', ')
  await bd.exec(`select public.plt_fn_chat_criar_grupo('TESTE Grupo da Fábrica', array[${membros}]::uuid[], null, 'privado', false, false)`)
  const grupo = (await um(`select id::int from public.plt_chat_conversas where nome = 'TESTE Grupo da Fábrica'`)).id
  await bd.exec(`select public.plt_fn_chat_enviar(${grupo}, 'TESTE: bom dia, pessoal!')`)
  await como(auth.gestor)
  await bd.exec(`select public.plt_fn_chat_enviar(${grupo}, 'TESTE: a Montagem está em dia.')`)
  await bd.exec(`select public.plt_fn_chat_abrir_particular('${ids.operador}')`).catch(() => null)
  await como('')
  dados.grupo = grupo

  // ---------------------------------------------------------------- afazeres, metas, sugestões e avisos
  for (const [titulo, quem, criou] of [['TESTE Afazer do operador', 'operador', 'gestor'], ['TESTE Afazer do gestor', 'gestor', 'admin'], ['TESTE Afazer da logística', 'logistica', 'admin']])
    await bd.query(`insert into public.plt_tarefas (titulo, setor_id, responsavel_id, criada_por_id) values ($1, $2, $3, $4)`, [titulo, setor.montagem, ids[quem], ids[criou]])
  await bd.query(`insert into public.plt_metas (titulo, indicador, periodo, alvo, setor_id, criada_por_id) values ('TESTE Meta da Montagem', 'unidades', 'diaria', 10, $1, $2)`, [setor.montagem, ids.admin])
  await bd.query(`insert into public.plt_metas (titulo, indicador, periodo, alvo, usuario_id, criada_por_id) values ('TESTE Meta do operador', 'unidades', 'diaria', 4, $1, $2)`, [ids.operador, ids.gestor])
  await bd.query(`insert into public.plt_sugestoes (autor_id, tipo, texto, nivel, anexos) values ($1, 'melhoria', 'TESTE: seria bom ver o tempo de cada card no quadro do setor', 4, '[{"caminho": "teste/76.png"}]')`, [ids.operador])
  await bd.query(`insert into public.plt_sugestoes (autor_id, tipo, texto, nivel, anexos) values ($1, 'bug', 'TESTE: o botão de pausar some quando a tela é pequena demais', 6, '[{"caminho": "teste/76b.png"}]')`, [ids.gestor])
  for (const quem of Object.keys(ids))
    await bd.query(`insert into public.plt_notificacoes (destinatario_id, tipo, titulo, corpo) values ($1, 'teste', 'TESTE Aviso de boas-vindas', 'Este é o ambiente de teste das permissões.')`, [ids[quem]])

  // a pessoa arquivada (por último: as gravações acima precisam dela ativa)
  await bd.query(`update public.plt_usuarios set ativo = false, arquivado_em = now() where id = $1`, [ids.arquivado]).catch(async () => {
    await bd.query(`update public.plt_usuarios set ativo = false where id = $1`, [ids.arquivado])
  })
  await como('')
  return { logins, ids, auth, setor, dados }
}
