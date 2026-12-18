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
import zlib from 'node:zlib'
import { AMBIENTE, ESQUEMA_STORAGE } from '../../supabase/testes/blocos/sessao-69-permissoes.mjs'

export const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
/** A senha de todas as pessoas de teste (só deste ambiente local; nunca de produção). */
export const SENHA = 'teste76'
/** A senha padrão de quem é criado pela tela (a função de verdade pede troca no 1º login). */
export const SENHA_PADRAO = 'trocar76'

/** As pessoas de teste: [chave, nome, cargo, setores [codigo, gestor], extra]. */
export const PESSOAS = [
  ['super', 'TESTE Super Admin', 'super_admin', []],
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
  // SESSAO-76c (A-003): quem espia outro setor com o PIN dele, SEM ver todos os setores
  ['espia', 'TESTE Operador Espia', 'operador_producao', [['montagem', false]], { extra: ['producao.quadro.espiar_pin'], tiradas: ['producao.quadro.ver_todos'] }],
]
/** Os PINs (pessoa: 2 a 4 dígitos; setor: 2 dígitos). SESSAO-76c: + Super (A-014), Admin (A-013) e a Espia (A-003). */
export const PINS = { operador: '7601', personalizado: '7602', gestor: '7603', super: '7604', admin: '7605', espia: '7606' }
export const PIN_SETOR = { codigo: 'montagem', pin: '76' }
/** SESSAO-76c (A-003): o PIN de um OUTRO setor, para a Espia espiar o quadro dele. */
export const PIN_SETOR_ESPIAR = { codigo: 'secc', pin: '77' }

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
    // SESSAO-81: o que a pessoa pode vem só do cargo (as colunas antigas saíram do banco)
    const r = await um(`insert into public.plt_usuarios (nome, email, cpf, usuario, auth_user_id, cargo_id, senha_padrao)
      values ($1, $2, $3, $4, $5, $6, false) returning id`,
      [nome, email, `760.000.${String(i + 1).padStart(3, '0')}-76`, `teste.${chave}`, login, cargoId])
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
  async function unidade(p, setorCodigo, etapaNome = null, produto = ['T76-GR', 'TESTE Guarda-roupa Casal'], { indice = 1, total = 1, tiny = 7601 } = {}) {
    const id = (await um(`insert into public.plt_cards (tipo, pedido_id, produto_tiny_id, card_pai_id, item_seq, item_codigo, item_descricao, indice_unidade, total_unidades)
      values ('unidade', ${p?.pedido ?? 'null'}, ${p ? 'null' : tiny}, ${p?.card ?? 'null'}, 1, '${produto[0]}', '${produto[1]}', ${indice}, ${total}) returning id::int`)).id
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

  // SESSAO-82d · o modo média (o Painel do vendedor sem caminhão liberado): as entregas que
  // SAÍRAM nas últimas semanas (a média de móveis por dia — segunda a sexta e sábado à parte)
  // e um pedido vivo, sem programação, com entrega na próxima sexta (ocupa a sexta)
  const passados = await linhas(`select d::date::text as d, extract(isodow from d)::int as dow
    from generate_series(${hoje} - 28, ${hoje} - 1, interval '1 day') d where extract(isodow from d) <> 7 order by d`)
  for (const [k, x] of passados.entries()) {
    const p = await pedido(x.dow === 6 ? 3 + (k % 3) : 12 + (k % 7))
    await bd.exec(`insert into public.plt_programacoes (card_id, data_entrega, caminhao_id, rota) values (${p.card}, '${x.d}', ${caminhoes[k % 2]}, 1)`)
  }
  const sexta = (await um(`select (${hoje} + ((5 - extract(isodow from ${hoje})::int + 7) % 7 + 7))::text as d`)).d
  const naSexta = await pedido(3)
  await bd.exec(`update public.pedidos set data_prevista = '${sexta}' where id = ${naSexta.pedido}`)
  await unidade(naSexta, 'aguardo')
  dados.sexta = { dia: sexta, numero: naSexta.numero }

  // ---------------------------------------------------------------- motivos, card avulso, lote
  for (const tipo of ['nao_entregue', 'desfazer_entrega', 'mover', 'standby', 'pausa', 'devolucao', 'entrega_parcial', 'volta_pcp']) {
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
  // SESSAO-76c (B-037): "só os administradores do grupo editam" (o padrão) — o membro comum não edita
  await bd.exec(`select public.plt_fn_chat_criar_grupo('TESTE Grupo da Fábrica', array[${membros}]::uuid[], null, 'privado', false, true)`)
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
  // SESSAO-76c: as sugestões nascem pela porta de verdade, com o arquivo no armário (nome, tipo e
  // tamanho — abrir o cartão pedia o tipo) — o arquivo de mentira vai em `arquivos` para o servidor.
  const arquivos = []
  const guardar = async (bucket, nome, dados, tipo) => {
    await bd.query(`insert into storage.objects (bucket_id, name, owner, owner_id, metadata) values ($1, $2, null, null, jsonb_build_object('mimetype', $3::text, 'size', $4::int))`, [bucket, nome, tipo, dados.length])
    arquivos.push({ bucket, nome, dados, tipo })
  }
  for (const [quem, tipo, texto, nivel, cor] of [
    ['operador', 'melhoria', 'TESTE: seria bom ver o tempo de cada card no quadro do setor', 4, [40, 120, 200]],
    ['gestor', 'bug', 'TESTE: o botão de pausar some quando a tela é pequena demais', 6, [200, 80, 40]],
  ]) {
    const png = gerarPng(160, 100, cor)
    const caminho = `${ids[quem]}/teste-76-${quem}.png`
    await guardar('plt-sugestoes', caminho, png, 'image/png')
    await como(auth[quem])
    await bd.query(`select public.plt_fn_sugestao_criar($1, $2, $3, $4::jsonb, null, $5)`,
      [tipo, texto, nivel, JSON.stringify([{ caminho, nome: `TESTE print do ${quem}.png`, mime: 'image/png', tamanho: png.length }]), `teste76-sugestao-${quem}`])
  }
  await como('')
  for (const quem of Object.keys(ids))
    await bd.query(`insert into public.plt_notificacoes (destinatario_id, tipo, titulo, corpo) values ($1, 'teste', 'TESTE Aviso de boas-vindas', 'Este é o ambiente de teste das permissões.')`, [ids[quem]])

  // ================================================================ SESSAO-76c — o que faltava para testar
  // Cada bloco diz a linha da matriz. Tudo pelas PORTAS do banco (como quem pode), salvo onde dito.
  const novos = {}
  const sql1 = async (quem, sql, p = []) => { await como(auth[quem]); try { return (await bd.query(sql, p)).rows[0] } finally { await como('') } }
  const etapa = async (codigo, nome) => (await um(`select id::int from public.plt_etapas where setor_id = $1 and nome = $2`, [setor[codigo], nome])).id
  const cardDe = async (numeroPedido) => (await um(`select c.id::int from public.plt_cards c join public.pedidos p on p.id = c.pedido_id where p.numero = $1 and c.tipo = 'pedido'`, [numeroPedido])).id
  const hojeSql = `(now() at time zone 'America/Fortaleza')::date`
  const motivo = async (tipo) => (await um(`select id::int from public.plt_motivos where tipo = $1 and ativo order by ordem, id limit 1`, [tipo])).id

  // A-067/A-068 (e o "usar?" do A-063): os produtos de teste são MÓVEIS no catálogo do estoque
  for (const tiny of [7601, 7602, 7603]) await sql1('super', `select public.plt_fn_produto_definir_tipo($1, 'movel')`, [tiny])

  // A-046 e A-058: "Entregue vai ao Tiny" LIGADO — a fila do Tiny fica no banco; nada sai
  // (o banco local não tem o pg_net e não há endereço do n8n: a fila responde "sem_pg_net")
  await sql1('super', `select public.plt_fn_tiny_entrega_ligar(true)`)

  // A-018: duas etiquetas
  for (const [nome, cor] of [['TESTE Urgente', 'rosa'], ['TESTE Conferir', 'azul']])
    await sql1('super', `select public.plt_fn_etiqueta_salvar(null, $1, $2)`, [nome, cor])

  // A-061: um campo de pedido
  novos.campo = (await sql1('super', `select public.plt_fn_campo_salvar(null, 'TESTE Andar do prédio', 'texto', '{}'::text[], false, true, false) as id`)).id

  // A-009 e A-100: a MONTAGEM pede o estado da peça ao mandar adiante E ao receber
  await sql1('super', `select public.plt_fn_setor_qualidade_definir($1, array['peca_pedido', 'peca_estoque', 'avulso'], array['peca_pedido', 'peca_estoque', 'avulso'])`, [setor.montagem])

  // A-009: uma peça CHEGANDO na MONTAGEM (vinda da FURAÇÃO pelo Operador) — espera o parecer
  {
    const p = await pedido(1)
    const u = await unidade(p, 'furacao', 'TESTE FAZENDO')
    await sql1('operador', `select public.plt_fn_mover_card($1, $2, $3)`, [u, setor.montagem, await etapa('montagem', 'TESTE FILA')])
    novos.chegandoMontagem = { numero: p.numero, card: u }
  }

  // A-100: o Operador manda uma peça da MONTAGEM adiante marcada 🟡 atenção → aviso da liderança
  // (vai para o Gestor da MONTAGEM e os administradores)
  {
    const p = await pedido(1)
    const u = await unidade(p, 'montagem', 'TESTE FAZENDO')
    await sql1('operador', `select public.plt_fn_mover_card($1, $2, $3, 'atencao', 'TESTE: um risco na lateral')`, [u, setor.limpeza_embalagem, await etapa('limpeza_embalagem', 'TESTE FILA')])
    novos.avisoLideranca = { numero: p.numero, card: u }
  }

  // B-067: um tempo duvidoso ("Rápida demais") na MONTAGEM — o Operador inicia e manda adiante na hora
  {
    const p = await pedido(1)
    const u = await unidade(p, 'montagem', 'TESTE FILA')
    await bd.query(`insert into public.plt_eventos (card_id, tipo, usuario_id, origem, setor_origem_id) values ($1, 'execucao_iniciada', $2, 'interface', $3)`, [u, ids.operador, setor.montagem])
    await sql1('operador', `select public.plt_fn_mover_card($1, $2, $3, 'perfeito')`, [u, setor.limpeza_embalagem, await etapa('limpeza_embalagem', 'TESTE FILA')])
    novos.tempoDuvidoso = { numero: p.numero, card: u }
  }

  // A-026 e A-050: a coluna "TESTE CANCELADOS" da MONTAGEM cancela a fabricação; o Gestor manda
  // duas peças para lá → as peças ficam canceladas (recuperar) e a vaga volta ao PCP (o aviso)
  await bd.exec(`insert into public.plt_etapas (setor_id, nome, ordem, cancela_fabricacao, cancela_motivo)
    values (${setor.montagem}, 'TESTE CANCELADOS', 90, true, 'cancelada') on conflict (setor_id, nome) do nothing`)
  novos.cancelados = []
  for (let k = 0; k < 2; k += 1) {
    const p = await pedido(1)
    const u = await unidade(p, 'montagem', 'TESTE FILA')
    await sql1('gestor', `select public.plt_fn_mover_card($1, $2, $3)`, [u, setor.montagem, await etapa('montagem', 'TESTE CANCELADOS')])
    novos.cancelados.push({ numero: p.numero, card: u, cardPedido: p.card })
  }

  // A-058: pedido FATURADO no Tiny que ainda está no PCP (nada liberado) — "Voltar ao PCP"
  novos.adiantado = await pedido(1, 'Faturado')

  // A-063: uma peça de Mesa de Jantar livre no ESTOQUE (o "usar?" do 976002 ao liberar no PCP;
  // o 976001 e o 976003 já têm o Guarda-roupa do estoque)
  novos.mesaEstoque = await unidade(null, 'estoque', null, ['T76-ME', 'TESTE Mesa de Jantar'], { tiny: 7602 })

  // A-065: pedido cancelado no Tiny com uma peça em produção (na CNC) esperando o destino
  {
    const p = await pedido(1)
    await unidade(p, 'cnc', 'TESTE FAZENDO')
    await bd.query(`update public.pedidos set situacao = 'Cancelado' where id = $1`, [p.pedido])
    novos.canceladoTiny = p
  }

  // A-074/A-075: pedido programado (amanhã, TESTE Baú 2) e devolvido pela logística → "decisão pós devolução"
  {
    const p = await pedido(1)
    await unidade(p, 'aguardo')
    await sql1('super', `select public.plt_fn_programar_entrega($1, ${hojeSql} + 1, $2)`, [p.card, caminhoes[1]])
    await sql1('super', `select public.plt_fn_pedido_devolver($1, $2, 'TESTE: o cliente não estava')`, [p.card, await motivo('devolucao')])
    novos.devolvido = p
  }

  // A-091: pedido com 2 peças, as 2 prontas, na rota de HOJE do TESTE Baú 1 (entrega parcial)
  {
    const p = await pedido(2)
    for (const indice of [1, 2]) await unidade(p, 'aguardo', null, undefined, { indice, total: 2 })
    await sql1('super', `select public.plt_fn_programar_entrega($1, ${hojeSql}, $2)`, [p.card, caminhoes[0]])
    novos.parcialPossivel = p
  }

  // A-093: pedido com 2 peças — 1 pronta e 1 ainda na FURAÇÃO —, na rota de hoje, com a entrega
  // parcial JÁ FEITA ("deixar em produção") → dá para revogar a decisão
  {
    const p = await pedido(2)
    const pronta = await unidade(p, 'aguardo', null, undefined, { indice: 1, total: 2 })
    await unidade(p, 'furacao', 'TESTE FILA', undefined, { indice: 2, total: 2 })
    await sql1('super', `select public.plt_fn_programar_entrega($1, ${hojeSql}, $2)`, [p.card, caminhoes[0]])
    await sql1('rotas', `select public.plt_fn_entrega_parcial($1, array[$2]::bigint[], $3, 'TESTE: a outra peça ainda está na fábrica', false, 'manter')`, [p.card, pronta, await motivo('entrega_parcial')])
    novos.parcialFeita = p
  }

  // A-096 e A-097: pedidos que chegaram há 10 dias. O primeiro foi entregue e REGISTRADO há 3 dias
  // (fora do prazo de desfazer, que é o dia do registro); o segundo foi entregue hoje (o dia
  // pode ser corrigido para antes). O "há 10 dias"/"registrado há 3 dias" é ajuste direto (os fatos
  // não aceitam data passada pela porta) — com os gatilhos desligados só nessa troca.
  for (const chave of ['entregaAntiga', 'entregaDeHoje']) {
    const p = await pedido(1)
    await unidade(p, 'aguardo')
    await bd.exec(`set session_replication_role = replica;
      update public.pedidos set data_pedido = current_date - 10 where id = ${p.pedido};
      update public.plt_cards set criado_em = now() - interval '10 days' where pedido_id = ${p.pedido};
      set session_replication_role = origin;`)
    await sql1('super', `select public.plt_fn_programar_entrega($1, ${hojeSql}, $2)`, [p.card, caminhoes[0]])
    if (chave === 'entregaAntiga') {
      const ev = (await sql1('super', `select public.plt_fn_registrar_entrega($1, 'TESTE: entregue há 3 dias', false, ${hojeSql} - 3) as id`, [p.card])).id
      await bd.exec(`set session_replication_role = replica;
        update public.plt_eventos set registrado_em = registrado_em - interval '3 days' where id = ${ev};
        set session_replication_role = origin;`)
    } else {
      await sql1('super', `select public.plt_fn_registrar_entrega($1, 'TESTE: entregue hoje')`, [p.card])
    }
    novos[chave] = p
  }

  // A-021, A-031, A-032, A-033: anexos de imagem num card da MONTAGEM (o 976012) — dois no card
  // (um vira a capa) e um terceiro JÁ TIRADO; o arquivo e a miniatura ficam no armário de mentira
  {
    const card = dados.producao.montagem[0]
    novos.anexos = { card, numero: 976012, ids: [] }
    for (const [k, [nome, cor]] of [['TESTE foto 1.png', [30, 140, 90]], ['TESTE foto 2.png', [150, 60, 170]], ['TESTE foto tirada.png', [120, 120, 120]]].entries()) {
      const png = gerarPng(320, 200, cor)
      const caminho = `${card}/7600000${k}-teste-foto-${k + 1}.png`
      const mini = `${card}/mini/7600000${k}-teste-foto-${k + 1}.png.webp`
      await guardar('plt-anexos', caminho, png, 'image/png')
      const pequena = gerarPng(160, 100, cor)
      await guardar('plt-anexos', mini, pequena, 'image/png')
      const id = (await sql1('gestor', `select public.plt_fn_anexo_registrar($1, $2, $3, 'image/png', $4, null, null, null, $5, null, 160, 100) as id`, [card, caminho, nome, png.length, mini])).id
      novos.anexos.ids.push(id)
    }
    await sql1('gestor', `select public.plt_fn_anexo_remover($1)`, [novos.anexos.ids[2]])
  }
  dados.novos = novos

  // a pessoa arquivada (por último: as gravações acima precisam dela ativa)
  await bd.query(`update public.plt_usuarios set ativo = false, arquivado_em = now() where id = $1`, [ids.arquivado]).catch(async () => {
    await bd.query(`update public.plt_usuarios set ativo = false where id = $1`, [ids.arquivado])
  })
  await como('')
  return { logins, ids, auth, setor, dados, arquivos }
}

/** Um PNG de cor lisa (w × h), para os arquivos de mentira do armário. */
export function gerarPng(w, h, [r, g, b]) {
  const pedaco = (tipo, conteudo) => {
    const tam = Buffer.alloc(4)
    tam.writeUInt32BE(conteudo.length)
    const corpo = Buffer.concat([Buffer.from(tipo), conteudo])
    const crc = Buffer.alloc(4)
    crc.writeUInt32BE(zlib.crc32(corpo) >>> 0)
    return Buffer.concat([tam, corpo, crc])
  }
  const cab = Buffer.alloc(13)
  cab.writeUInt32BE(w, 0)
  cab.writeUInt32BE(h, 4)
  cab.set([8, 2, 0, 0, 0], 8) // 8 bits, RGB
  const linha = Buffer.alloc(1 + w * 3)
  for (let x = 0; x < w; x += 1) linha.set([r, g, b], 1 + x * 3)
  const cru = Buffer.concat(Array.from({ length: h }, () => linha))
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), pedaco('IHDR', cab), pedaco('IDAT', zlib.deflateSync(cru)), pedaco('IEND', Buffer.alloc(0))])
}
