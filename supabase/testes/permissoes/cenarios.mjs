/**
 * SESSAO-74 · A fábrica de mentira das provas: pedidos, peças em cada setor, uma
 * rota com equipe, um card avulso, o chat — o bastante para cada porta chegar até
 * a regra de acesso. Tudo num banco local que some no fim.
 */
export async function montarCenario(bd, { um, linhas, como, login }) {
  const C = { setor: {}, peca: {}, gente: {}, id: {}, motivo: {} }
  for (const s of await linhas(`select id::int, codigo from public.plt_setores`)) C.setor[s.codigo] = s.id
  for (const s of await linhas(`select tipo, min(id)::int as id from public.plt_motivos where ativo group by tipo`)) C.motivo[s.tipo] = s.id
  const cargo = async (chave) => (await um(`select id::int from public.plt_cargos where chave = $1 and tipo = 'cargo'`, [chave])).id

  // ---------------------------------------------------------------- gente
  const pessoas = [
    ['opMontagem', 'operador_producao', [['montagem', false]]],
    ['opSecc', 'operador_producao', [['secc', false]]],
    ['gestorMontagem', 'gestor_producao', [['montagem', true]]],
    ['entregador', 'entregador', [['rotas', false]]],
    ['tv', 'tv', []],
  ]
  for (const [i, [nome, ch, setores]] of pessoas.entries()) {
    const auth = `74100000-0000-4000-8000-00000000000${i}`
    const id = (await um(`insert into public.plt_usuarios (nome, email, cpf, usuario, auth_user_id, cargo_id, senha_padrao)
      values ($1, $1 || '@c.teste', $2, $1, $3, $4, false) returning id`, [`cen.${nome.toLowerCase()}`, `7420000000${i}`, auth, await cargo(ch)])).id
    for (const [s, g] of setores) await bd.query(`insert into public.plt_usuario_setores (usuario_id, setor_id, lider_do_setor) values ($1, $2, $3)`, [id, C.setor[s], g])
    C.gente[nome] = auth
    C.id[nome] = id
  }

  // ------------------------------------------------------- pedidos e peças
  const cliente = (await um(`insert into public.clientes (nome, fone, endereco, numero, bairro, cidade, uf, cep) values ('Cliente 74', '84999990000', 'Rua Um', '10', 'Centro', 'Natal', 'RN', '59000000') returning id::int`)).id
  let numero = 974000
  async function pedido(itens = 2, situacao = 'Em aberto') {
    numero += 1
    await bd.exec(`insert into public.pedidos (numero, cliente_id, situacao, origem, data_pedido) values (${numero}, ${cliente}, '${situacao}', 'webhook', current_date);
      insert into public.pedido_itens (pedido_id, seq, codigo, descricao, quantidade) values ((select id from public.pedidos where numero = ${numero}), 1, 'C74', 'Mesa 74', ${itens});`)
    const p = await um(`select p.id::int as pedido, c.id::int as card from public.pedidos p left join public.plt_cards c on c.pedido_id = p.id and c.tipo = 'pedido' where p.numero = ${numero}`)
    return { ...p, numero }
  }
  async function unidade(p, k, total, setor) {
    const id = (await um(`insert into public.plt_cards (tipo, pedido_id, produto_tiny_id, card_pai_id, item_seq, item_codigo, item_descricao, indice_unidade, total_unidades)
      values ('unidade', ${p?.pedido ?? 'null'}, ${p ? 'null' : C.produto}, ${p?.card ?? 'null'}, 1, 'C74', 'Mesa 74', ${k}, ${total}) returning id::int`)).id
    await bd.exec(`insert into public.plt_eventos (card_id, tipo, setor_destino_id, origem) values (${id}, 'card_criado', ${C.setor[setor]}, 'api')`)
    return id
  }
  await como('')
  C.produto = 974
  await bd.exec(`insert into public.produtos (tiny_id, codigo, descricao, situacao) values (974, 'C74', 'Mesa 74', 'A')`)
  C.noPcp = await pedido(2)
  for (const s of ['secc', 'cnc', 'fitamento', 'furacao', 'montagem', 'limpeza_embalagem']) C.peca[s] = await unidade(await pedido(1), 1, 1, s)
  const pronto = await pedido(1)
  await unidade(pronto, 1, 1, 'aguardo')
  C.pedidoPronto = pronto.card
  C.caminhao = (await um(`insert into public.plt_caminhoes (nome, placa) values ('Caminhão 74', 'TST7E74') returning id::int`)).id
  const outroCaminhao = (await um(`insert into public.plt_caminhoes (nome, placa) values ('Caminhão 74 B', 'TST7E75') returning id::int`)).id
  async function programado(caminhao) {
    const p = await pedido(1)
    await unidade(p, 1, 1, 'aguardo')
    await como(login('joaolucas'))
    await bd.exec(`select public.plt_fn_programar_entrega(${p.card}, (now() at time zone 'America/Fortaleza')::date, ${caminhao})`)
    await como('')
    return p
  }
  C.programado = await programado(C.caminhao)
  C.pedidoProgramado = C.programado.card
  C.pedidoDaEquipe = (await programado(outroCaminhao)).card
  await bd.exec(`insert into public.plt_programacao_equipes (data_entrega, caminhao_id, rota, usuario_id)
    values ((now() at time zone 'America/Fortaleza')::date, ${outroCaminhao}, 1, '${C.id.entregador}')`)
  const entregue = await programado(C.caminhao)
  await como(login('joaolucas'))
  await bd.exec(`select public.plt_fn_registrar_entrega(${entregue.card}, null, true)`)
  await como('')
  C.entregue = entregue
  C.livre = await unidade(null, 1, 1, 'estoque')
  C.tablet = login('tablet-s6')

  // ------------------------------------------------------------ o card avulso
  C.etiqueta = (await um(`insert into public.plt_etiquetas (nome, cor) values ('Etiqueta 74', 'azul') returning id::int`).catch(() => null))?.id
  const avulso = async (criador, setor) => {
    const id = (await um(`insert into public.plt_cards (tipo, titulo, criado_por_id) values ('avulso', 'Avulso 74', '${criador}') returning id::int`)).id
    await bd.exec(`insert into public.plt_eventos (card_id, tipo, usuario_id, setor_destino_id, origem) values (${id}, 'card_criado', '${criador}', ${C.setor[setor]}, 'api')`)
    return id
  }
  C.avulsoDoOp = await avulso(C.id.opMontagem, 'montagem')
  C.avulsoDaMatriz = (criador) => avulso(criador, 'secc')
  C.mensagem = null

  // ------------------------------------------------- os argumentos das portas
  const hoje = `(now() at time zone 'America/Fortaleza')::date`
  const PEDIDO_NO_PCP = /pcp_|pedido_data|voltar_pcp$|definir_id/
  const VALOR = {
    p_card_id: (f) => (/card_voltar_pcp|card_mover_para|card_responsavel|mover_card|card_janela|card_editar|card_etiq|anexo|comentar|mensagens|prioridade|campo_definir|avulso/.test(f) ? C.peca.montagem
      : PEDIDO_NO_PCP.test(f) ? C.noPcp.card : /entrega_desfazer|corrigir_dia/.test(f) ? C.entregue.card : /entrega|programa/.test(f) ? C.pedidoProgramado : C.peca.montagem),
    p_setor_id: () => C.setor.montagem, p_setor_destino_id: () => C.setor.limpeza_embalagem, p_caminhao_id: () => C.caminhao,
    p_pedido_id: () => C.noPcp.pedido, p_data: () => hoje, p_dia: () => hoje, p_rota: (f, t) => (t === 'integer' ? 1 : null),
    p_limite: () => 10, p_deslocamento: () => 0, p_usuario_id: () => `'${C.id.opSecc}'`, p_usuario: () => `'${C.id.opSecc}'`,
    p_etiqueta_id: () => C.etiqueta, p_todos: () => 'true', p_com_removidos: () => 'true', p_texto: () => `'texto da prova'`, p_motivo: (f) => (f === 'plt_fn_programacao_nao_avisar' ? `'outro'` : `'motivo da prova'`),
    p_filters: () => `'{}'`, p_peca_id: () => C.livre, p_numero: () => C.noPcp.numero,
    p_motivo_id: (f) => (/desfazer/.test(f) ? C.motivo.desfazer_entrega : null),
  }
  C.arg = (porta, nome, tipo) => VALOR[nome]?.(porta, tipo) ?? null
  const portas = await linhas(`select p.proname as nome, coalesce(p.proargnames, '{}') as nomes, array(select format_type(t, null) from unnest(p.proargtypes) with ordinality x (t, i) order by i) as tipos
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public'`)
  C.chamada = (sql) => sql.replace(/public\.(\w+)\(\)/, (m, nome) => {
    const f = portas.find((x) => x.nome === nome)
    return `public.${nome}(${f.tipos.map((t, i) => `${C.arg(nome, f.nomes[i], t) ?? 'null'}::${t}`).join(', ')})`
  })

  // ------------------------------------------------------- o resto da fábrica
  // As filas e o DANIFICADO (o cadastro do dono não vem nas migrations)
  for (const s of ['secc', 'montagem', 'limpeza_embalagem'])
    await bd.exec(`insert into public.plt_etapas (setor_id, nome, ordem, eh_fila) values (${C.setor[s]}, 'FILA 74', 1, true)`)
  const danificado = (await um(`select id::int from public.plt_etapas where eh_danificado limit 1`)
    ?? (await um(`insert into public.plt_etapas (setor_id, nome, ordem, eh_danificado) values (${C.setor.estoque}, 'DANIFICADO 74', 98, true) returning id::int`))).id
  for (const tipo of ['nao_entregue', 'nao_entrega', 'entrega_nao_realizada', 'desfazer_entrega', 'mover', 'standby', 'pausa']) {
    await bd.exec('savepoint m')
    try {
      if (!C.motivo[tipo]) C.motivo[tipo] = (await um(`insert into public.plt_motivos (tipo, texto, ordem) values ('${tipo}', 'Motivo 74', 99) returning id::int`)).id
      await bd.exec('release savepoint m')
    } catch { await bd.exec('rollback to savepoint m') }
  }
  C.motivoNaoEntregue = C.motivo.nao_entregue ?? C.motivo.nao_entrega ?? C.motivo.entrega_nao_realizada
  // um card em execução na Montagem, pelo operador de lá, e duas peças paradas (o lote)
  C.lote = [await unidade(await pedido(1), 1, 1, 'montagem'), await unidade(await pedido(1), 1, 1, 'montagem')]
  C.executando = await unidade(await pedido(1), 1, 1, 'montagem')
  C.inicio = (await um(`insert into public.plt_eventos (card_id, tipo, usuario_id, origem) values (${C.executando}, 'execucao_iniciada', '${C.id.opMontagem}', 'interface') returning id::int`)).id
  C.passagem = C.inicio
  await bd.exec(`insert into public.plt_tempo_passagens (id, card_id, setor_id, entrada_em) values (${C.inicio}, ${C.executando}, ${C.setor.montagem}, now() - interval '1 hour')`)
  await bd.exec(`insert into public.plt_tempo_regras (setor_id, permite_lote) values (${C.setor.montagem}, true) on conflict (setor_id) do update set permite_lote = true`)
  // a chegada que espera o parecer
  const chega = await unidade(await pedido(1), 1, 1, 'furacao')
  await como(login('anderson'))
  C.chegada = (await um(`select public.plt_fn_mover_card(${chega}, ${C.setor.montagem}, null, 'perfeito')::int as id`)).id
  C.chegada = (await um(`select evento_referencia_id::int as id from public.plt_eventos where id = ${C.chegada}`)).id ?? C.chegada
  await como('')
  if (danificado) {
    const d = await unidade(null, 1, 1, 'estoque')
    await bd.exec(`update public.plt_cards set etapa_atual_id = ${danificado} where id = ${d}`)
  }
  C.campo = (await um(`insert into public.plt_campos (nome, tipo, em_pecas, em_pedidos) values ('Campo 74', 'texto', true, true) returning id::int`)).id
  C.parada = (await um(`insert into public.plt_paradas_avulsas (data_entrega, caminhao_id, rota, titulo, endereco, criada_por) values (${hoje}, ${C.caminhao}, 1, 'Parada 74', 'Rua Dois, 2', '${C.id.opSecc}') returning id::int`)).id
  const cancelado = await pedido(1)
  await unidade(cancelado, 1, 1, 'montagem')
  await bd.exec(`update public.pedidos set situacao = 'Cancelado' where id = ${cancelado.pedido}`)
  C.lista = (await um(`insert into public.listas_disparo (nome) values ('Lista 74') returning id`)).id
  C.membro = (await um(`insert into public.listas_disparo_membros (lista_id, telefone, nome_cliente) values ('${C.lista}', '84999997400', 'Cliente da lista') returning id`)).id
  C.meta = (await um(`insert into public.plt_metas (titulo, indicador, periodo, alvo, usuario_id, criada_por_id) values ('Meta 74', 'unidades', 'diaria', 5, '${C.id.opSecc}', '${C.id.opSecc}') returning id::int`)).id
  C.tarefa = (await um(`insert into public.plt_tarefas (titulo, setor_id, responsavel_id, criada_por_id, iniciada_em) values ('Tarefa 74', ${C.setor.secc}, '${C.id.opSecc}', '${C.id.opSecc}', now()) returning id::int`)).id

  // ------------------------------------------------------------------ o chat
  await bd.exec(`update public.plt_chat_config set criar_grupos = 'todos', chamadas_ligadas = true, gravacao_ligada = true where id = 1`)
  C.conversa = (await um(`insert into public.plt_chat_conversas (tipo, nome, criada_por) values ('canal', 'Grupo 74', '${C.id.opSecc}') returning id::int`)).id
  await bd.exec(`insert into public.plt_chat_participantes (conversa_id, usuario_id, papel) values (${C.conversa}, '${C.id.opSecc}', 'administrador')`)
  await como(C.gente.opSecc)
  await bd.exec(`select public.plt_fn_chat_enviar(${C.conversa}, 'primeira versão')`)
  C.mensagem = (await um(`select max(id)::int as id from public.plt_chat_mensagens where conversa_id = ${C.conversa} and autor_id = '${C.id.opSecc}'`)).id
  await bd.exec(`select public.plt_fn_chat_editar(${C.mensagem}, 'segunda versão')`)
  await como('')

  // ---------------------------------------------- o que o Supabase traz pronto
  // Os grants de tabela do navegador (a política é quem decide) e o armário de arquivos.
  await bd.exec(`grant insert, update, delete on public.plt_setores, public.plt_etapas, public.plt_caminhoes, public.plt_webhooks, public.plt_tarefas, public.plt_metas,
      public.listas_disparo, public.listas_disparo_membros, public.listas_disparo_eventos, public.plt_usuario_setores, public.plt_usuarios to authenticated;
    grant select on public.listas_disparo, public.listas_disparo_membros, public.plt_webhooks, public.plt_setores, public.plt_etapas, public.plt_caminhoes, public.plt_metas, public.plt_tarefas, public.plt_usuario_setores to authenticated;
    revoke update on public.plt_usuarios from authenticated;
    grant update (nome, telefone, tema, foto_caminho, fila_prioridade) on public.plt_usuarios to authenticated;
    create schema if not exists storage;
    create table if not exists storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
    create or replace function storage.foldername(name text) returns text[] language sql immutable as 'select string_to_array(name, ''/'')';
    alter table storage.objects enable row level security;
    grant usage on schema storage to authenticated; grant insert, select, delete on storage.objects to authenticated;`)
  const { readFile, readdir } = await import('node:fs/promises')
  const pasta = new URL('../../migrations/', import.meta.url)
  const pol = await readFile(new URL((await readdir(pasta)).find((x) => x.includes('permissoes_politicas')), pasta), 'utf8')
  await bd.exec(pol.replace(/\r/g, '').match(/-- O armário dos arquivos[^\n]*\n(do \$\$[\s\S]*?end \$\$;)/)[1])
  return C
}

/**
 * As permissões que a chamada genérica (a porta com argumentos comuns) não prova
 * sozinha: moram num gatilho, numa política ou depois de uma busca. Cada linha é a
 * porta de verdade com o caso montado. `EU` é a pessoa da vez; `antes` monta o
 * caso dela; `grupo` são as permissões que também abririam a mesma porta.
 */
export function CENARIOS(C) {
  const eu = `plt_privado.fn_usuario_atual()`
  const S = C.setor
  const semMarca = `update public.plt_usuario_setores set lider_do_setor = false where usuario_id = 'EU'`
  const foraDoSetor = `delete from public.plt_usuario_setores where usuario_id = 'EU'`
  const naConversa = `insert into public.plt_chat_participantes (conversa_id, usuario_id, papel) values (${C.conversa}, 'EU', 'membro')`
  const minhaMensagem = `select set_config('plt.card_maquinaria', 'on', true); insert into public.plt_eventos (card_id, tipo, usuario_id, origem, observacao) values (${C.peca.montagem}, 'comentario_adicionado', 'EU', 'interface', 'oi')`
  const ultimaMensagem = `(select max(evento_id) from public.plt_card_mensagens)`
  const anexo = (dono, tirado = 'null') => `insert into public.plt_anexos (card_id, tipo, caminho, nome_arquivo, mime, tamanho, enviado_por, removido_em) values (${C.peca.montagem}, 'foto', '${C.peca.montagem}/prova74.jpg', 'prova.jpg', 'image/jpeg', 10, ${dono}, ${tirado})`
  const servidor = (acao, alvo = 'null') => ({ porta: `autenticacao (${acao})`, auth: '', papel: 'service_role', sql: `select public.plt_fn_equipe_autorizar('EU_AUTH', '${acao}', ${alvo}) as r` })
  const TIME = ['gestor', 'admin']
  const alvo = `'${C.id.opMontagem}'`
  return {
    // SESSAO-96: ligar o projeto de corte ao pedido (a lista "Fora do sistema" é da mesma regra;
    // quem libera no PCP também abre — D-807)
    'producao.chapas.ligar': { porta: 'plt_fn_cortes_fora', sql: `select public.plt_fn_cortes_fora() is not null as v`, grupo: ['pcp.pedido.liberar'] },
    'producao.quadro.ver': { porta: 'plt_fn_quadro_setor', sql: `select public.plt_fn_quadro_setor(${S.montagem}, 10) is not null as v`, grupo: ['producao.quadro.ver_todos'] },
    'producao.quadro.ver_todos': { porta: 'plt_fn_quadro_setor', antes: foraDoSetor, sql: `select public.plt_fn_quadro_setor(${S.montagem}, 10) is not null as v`, grupo: ['producao.setor.qualquer'] },
    'producao.quadro.espiar_pin': servidor('espiar_pin'),
    'producao.card.mover_para_fila': { porta: 'plt_fn_card_mover_para_fila', sql: `select public.plt_fn_card_mover_para_fila(${C.peca.montagem}, ${S.secc}, null, 'motivo') is not null as v` },
    'producao.card.montar_juntos': { porta: 'plt_fn_montar_juntos', sql: `select public.plt_fn_montar_juntos(array[${C.lote}]::bigint[]) is not null as v` },
    'producao.qualidade.parecer': { porta: 'plt_fn_registrar_parecer', sql: `select public.plt_fn_registrar_parecer(${C.chegada}, 'perfeito') is not null as v` },
    'producao.card.pausar_outros': { porta: 'plt_fn_card_pausar', sql: `select public.plt_fn_card_pausar(${C.executando}, null, 'almoço') is not null as v` },
    'producao.card.estornar': { porta: 'plt_fn_estornar_evento', sql: `select public.plt_fn_estornar_evento(${C.inicio}, 'errei') is not null as v` },
    'producao.auxiliar': { porta: 'plt_fn_card_auxiliar', antes: foraDoSetor, sql: `select public.plt_fn_card_auxiliar(${C.executando}) is not null as v`, grupo: ['producao.setor.qualquer'] },
    'producao.pin.qualquer_setor': { porta: 'fn_autor_do_gesto (PIN no tablet)', auth: C.tablet, antes: foraDoSetor, papel: '', sql: `select plt_privado.fn_autor_do_gesto(${S.montagem}, 'EU') is not null as v`, grupo: ['producao.setor.qualquer'] },
    'producao.card.executar': { porta: 'fn_autor_do_gesto (PIN no tablet)', auth: C.tablet, papel: '', sql: `select plt_privado.fn_autor_do_gesto(${S.montagem}, 'EU') is not null as v` },
    'producao.card.priorizar': { porta: 'fn_pode_priorizar', sql: `select plt_privado.fn_pode_priorizar(${C.peca.montagem}) as v`, papel: '' },
    // SESSAO-94: as etiquetas das peças (o card da Montagem; o móvel sem modelo volta em "sem etiqueta" — sem a chave, a porta recusa)
    'producao.card.imprimir_etiquetas': { porta: 'plt_fn_etiquetas_pecas', sql: `select public.plt_fn_etiquetas_pecas(array[${C.peca.montagem}]::bigint[]) is not null as v` },
    'producao.card.editar_todos': { porta: 'plt_fn_card_etiqueta', antes: semMarca, sql: `select public.plt_fn_card_etiqueta(${C.peca.montagem}, ${C.etiqueta}, true)` },
    'producao.card.delegar': { porta: 'plt_eventos (delegar)', papel: '', sql: `insert into public.plt_eventos (card_id, tipo, usuario_id, origem, setor_origem_id, dados) values (${C.peca.montagem}, 'delegacao', ${eu}, 'interface', ${S.montagem}, jsonb_build_object('responsavel_id', '${C.id.opMontagem}')) returning 1 as ok` },
    'producao.card.arquivar': { porta: 'plt_fn_arquivar_card', sql: `select public.plt_fn_arquivar_card(${C.peca.montagem}, 'prova') is not null as v` },
    'producao.card.mensagem_propria': { porta: 'plt_fn_card_mensagem_apagar', antes: minhaMensagem, papel: '', sql: `select public.plt_fn_card_mensagem_apagar(${ultimaMensagem})` },
    'producao.card.mensagem_historico': { porta: 'plt_fn_card_mensagens', papel: '',
      antes: `${minhaMensagem}; insert into public.plt_eventos (card_id, tipo, usuario_id, origem, evento_referencia_id) values (${C.peca.montagem}, 'comentario_apagado', 'EU', 'interface', ${ultimaMensagem})`,
      sql: `select (to_jsonb(x) - 'criada_em' - 'apagada_em' - 'id' - 'evento_id')::text as r from public.plt_fn_card_mensagens(${C.peca.montagem}, null, 10, true) x` },
    'producao.anexo.tirar': { porta: 'plt_fn_anexo_remover', antes: anexo(`'EU'`), papel: '', sql: `select public.plt_fn_anexo_remover((select max(id) from public.plt_anexos))` },
    'producao.anexo.ver_tirado': { porta: 'plt_fn_anexos', antes: anexo('null', 'now()'), sql: `select count(*)::int as n from public.plt_fn_anexos(${C.peca.montagem}, true)` },
    'producao.avulso.criar': { porta: 'plt_fn_avulso_criar', sql: `select plt_privado.fn_pode_criar_avulso() as v`, papel: '' },
    'producao.avulso.editar': { porta: 'plt_fn_card_etiqueta (avulso de outro)', antes: semMarca, sql: `select public.plt_fn_card_etiqueta(${C.avulsoDoOp}, ${C.etiqueta}, true)` },
    'producao.avulso.editar_meus': { porta: 'plt_fn_card_etiqueta (avulso meu)', antes: `${semMarca}; update public.plt_cards set criado_por_id = 'EU' where id = ${C.avulsoDoOp}`, sql: `select public.plt_fn_card_etiqueta(${C.avulsoDoOp}, ${C.etiqueta}, true)`, grupo: ['producao.avulso.editar'] },
    'producao.avulso.lancar': { porta: 'plt_fn_avulso_lancar', sql: `select public.plt_fn_avulso_lancar(${C.avulsoDoOp}, ${S.secc})`, grupo: ['producao.avulso.lancar_todos'] },
    'producao.avulso.lancar_todos': { porta: 'plt_fn_avulso_lancar', sql: `select public.plt_fn_avulso_lancar(${C.avulsoDoOp}, ${S.secc})`, grupo: ['producao.avulso.lancar'] },
    'pcp.pedido.standby': { porta: 'plt_fn_pcp_standby', sql: `select public.plt_fn_pcp_standby(${C.noPcp.card}, null, 'esperando o cliente') is not null as v`, grupo: ['logistica.peca.liberar'] },
    'pedidos.cancelados.ver': { porta: 'plt_fn_pedidos_cancelados', sql: `select public.plt_fn_pedidos_cancelados(null, 10, null, null)::text as v` },
    'pedidos.endereco.editar_entregue': { porta: 'plt_fn_pedido_endereco', sql: `select public.plt_fn_pedido_endereco(${C.entregue.pedido}) ->> 'pode_editar' as v` },
    'pedidos.campos.preencher': { porta: 'plt_fn_campo_definir', sql: `select public.plt_fn_campo_definir(${C.campo}, null, ${C.noPcp.pedido}, '"x"')` },
    'logistica.danificados.ver': { porta: 'plt_fn_danificados', sql: `select count(*)::int as n from public.plt_fn_danificados(false, null, 10, 0)` },
    'rotas.parada.concluir': { porta: 'plt_fn_parada_avulsa_concluir', sql: `select public.plt_fn_parada_avulsa_concluir(${C.parada}, true, null) is not null as v` },
    'rotas.parada.remover': { porta: 'plt_fn_parada_avulsa_remover', sql: `select public.plt_fn_parada_avulsa_remover(${C.parada}, null)::text is null as v` },
    'rotas.entregas_do_dia.ver_minhas': { porta: 'plt_fn_entregas_do_dia', sql: `select public.plt_fn_entregas_do_dia() is not null as v`, grupo: ['rotas.entregas_do_dia.ver'] },
    'rotas.entrega.confirmar_minhas': { porta: 'plt_fn_registrar_entrega', antes: `insert into public.plt_programacao_equipes (data_entrega, caminhao_id, rota, usuario_id) values ((now() at time zone 'America/Fortaleza')::date, ${C.caminhao}, 1, 'EU')`,
      sql: `select public.plt_fn_registrar_entrega(${C.pedidoProgramado}, null, true) is not null as v`, grupo: ['rotas.entrega.confirmar'] },
    'rotas.entrega.desfazer': { porta: 'plt_fn_entrega_desfazer', sql: `select public.plt_fn_entrega_desfazer(${C.entregue.card}, ${C.motivo.desfazer_entrega ?? 'null'}) is not null as v`, grupo: ['rotas.entrega.desfazer_antiga'] },
    'rotas.entrega.desfazer_antiga': { porta: 'plt_fn_entrega_desfazer (fora do prazo)', sql: `select public.plt_fn_entrega_desfazer(${C.entregue.card}, ${C.motivo.desfazer_entrega ?? 'null'}) is not null as v`, grupo: ['rotas.entrega.desfazer'] },
    // SESSAO-75: cada botão das listas de disparo, na tabela de verdade (a regra + o gatilho)
    'comercial.listas.criar': { porta: 'listas_disparo (criar)', sql: `insert into public.listas_disparo (nome) values ('Lista da prova')` },
    'comercial.listas.apagar': { porta: 'listas_disparo (apagar)', sql: `delete from public.listas_disparo where id = '${C.lista}'` },
    'comercial.listas.renomear': { porta: 'listas_disparo (renomear)', sql: `update public.listas_disparo set nome = 'Outro nome' where id = '${C.lista}'` },
    'comercial.listas.mensagem': { porta: 'listas_disparo (mensagem e atendimento)', sql: `update public.listas_disparo set modelo = '{"nome": "prova"}', atendimento = '{}' where id = '${C.lista}'` },
    'comercial.listas.custo': { porta: 'listas_disparo (custo por mensagem)', sql: `update public.listas_disparo set tarifa_aplicada = 0.5 where id = '${C.lista}'` },
    'comercial.listas.disparar': { porta: 'listas_disparo (começar)', sql: `update public.listas_disparo set status = 'em_andamento' where id = '${C.lista}'` },
    'comercial.listas.membros': [
      { porta: 'listas_disparo_membros (pôr)', sql: `insert into public.listas_disparo_membros (lista_id, telefone, nome_cliente) values ('${C.lista}', '84999997401', 'Prova')` },
      { porta: 'listas_disparo_membros (tirar)', sql: `delete from public.listas_disparo_membros where id = '${C.membro}'`, grupo: ['comercial.listas.apagar'] },
    ],
    'comercial.listas.corrigir_nome': { porta: 'plt_fn_disparo_corrigir_nome', sql: `select public.plt_fn_disparo_corrigir_nome('${C.membro}', 'Maria da Prova') as r` },
    'comercial.listas.enviar_membro': [
      { porta: 'disparar-membro-individual (plt_fn_servidor_pode)', auth: '', papel: 'service_role', sql: `select public.plt_fn_servidor_pode('EU_AUTH', array['comercial.listas.enviar_membro']) is not null as v` },
      { porta: 'listas_disparo_membros (enviado)', sql: `update public.listas_disparo_membros set status = 'aguardando_resposta', data_envio = now() where id = '${C.membro}'`, grupo: ['comercial.listas.disparar'] },
    ],
    'configuracoes.interleads.ver': { porta: 'interleads (estado)', auth: '', papel: 'service_role', sql: `select public.plt_fn_servidor_pode('EU_AUTH', array['configuracoes.interleads.ver']) is not null as v` },
    'configuracoes.interleads.ligar': { porta: 'interleads (ligar as respostas)', auth: '', papel: 'service_role', sql: `select public.plt_fn_servidor_pode('EU_AUTH', array['configuracoes.interleads.ligar']) is not null as v` },
    'dashboards.tempos_pessoas.ver': { porta: 'plt_fn_tempos_pessoas', sql: `select count(*)::int as n from public.plt_fn_tempos_pessoas(null, null, 10, 0)`, grupo: ['dashboards.tempos_pessoas.ver_todos'] },
    'dashboards.tempos_pessoas.ver_todos': { porta: 'plt_fn_tempos_pessoa_detalhe', sql: `select public.plt_fn_tempos_pessoa_detalhe('${C.id.opSecc}', null, null) is not null as v` },
    'dashboards.tempos_producao.ver': { porta: 'plt_fn_tempos_opcoes', sql: `select public.plt_fn_tempos_opcoes(${S.montagem}) is not null as v`, grupo: ['dashboards.tempos_producao.ver_setor'] },
    'dashboards.tempos_producao.ver_setor': { porta: 'fn_tempos_acesso', sql: `select (plt_privado.fn_tempos_acesso(${S.montagem}, null)).o_lider as v`, papel: '' },
    'dashboards.pessoas.ver': { porta: 'plt_fn_dash_execucoes', sql: `select count(*)::int as n from public.plt_fn_dash_execucoes(now() - interval '1 day', now() + interval '1 day', null, null, 10, 0)` },
    'dashboards.motivos.ver': { porta: 'fn_motivos_alcance', sql: `select * from plt_privado.fn_motivos_alcance(null)`, papel: '' },
    'dashboards.metas.gerir': { porta: 'plt_metas (criar)', sql: `insert into public.plt_metas (titulo, indicador, periodo, alvo, setor_id, criada_por_id) values ('Prova', 'unidades', 'diaria', 5, ${S.montagem}, 'EU')`, grupo: ['dashboards.metas.ver_todas'] },
    'dashboards.metas.ver_todas': { porta: 'plt_metas (editar a de outro)', sql: `update public.plt_metas set alvo = 6 where id = ${C.meta}` },
    'chat.conversar': { porta: 'plt_fn_chat_enviar', antes: naConversa, sql: `select public.plt_fn_chat_enviar(${C.conversa}, 'oi') is not null as v` },
    'chat.grupo.criar': { porta: 'plt_fn_chat_criar_grupo', sql: `select public.plt_fn_chat_criar_grupo('Grupo da prova', array['${C.id.opSecc}']::uuid[], null, 'fechado', false, false) is not null as v`, grupo: ['chat.grupo.criar_sempre'] },
    'chat.mencionar_todos': { porta: 'fn_chat_pode_mencionar_todos', antes: naConversa, papel: '', sql: `select plt_privado.fn_chat_pode_mencionar_todos(${C.conversa}, 'EU') as v` },
    'chat.ligar': { porta: 'fn_chat_pode_ligar', antes: naConversa, papel: '', sql: `select plt_privado.fn_chat_pode_ligar(${C.conversa}, 'EU') as v` },
    'chat.gravar': { porta: 'plt_fn_chat_gravacao_iniciar', auth: '', papel: 'service_role', sql: `select public.plt_fn_chat_gravacao_iniciar('EU_AUTH', 0, null, false)` },
    'chat.mensagem.fixar': { porta: 'plt_fn_chat_fixar_mensagem', antes: naConversa, sql: `select public.plt_fn_chat_fixar_mensagem(${C.mensagem}, true)::text is null as v` },
    'chat.mensagem.historico': { porta: 'plt_fn_chat_versoes', antes: naConversa, sql: `select count(*)::int as n from public.plt_fn_chat_versoes(${C.mensagem})` },
    'chat.grupos.administrar': { porta: 'plt_fn_chat_renomear_canal', antes: naConversa, sql: `select public.plt_fn_chat_renomear_canal(${C.conversa}, 'Novo nome')::text is null as v` },
    'chat.grupos_excluidos.ver': { porta: 'plt_fn_chat_vazia_dados', sql: `select public.plt_fn_chat_vazia_dados(${C.conversa}) is not null as v` },
    'inicio.afazeres.time': { porta: 'plt_tarefas (criar para o time)', sql: `insert into public.plt_tarefas (titulo, setor_id, responsavel_id, criada_por_id) values ('Prova', ${S.montagem}, '${C.id.opMontagem}', '${C.id.opMontagem}')`, grupo: ['inicio.afazeres.todos'] },
    'inicio.afazeres.todos': { porta: 'plt_fn_tarefa_pausar', sql: `select public.plt_fn_tarefa_pausar(${C.tarefa})` },
    'configuracoes.equipe.cadastrar': { ...servidor('cadastrar'), sql: `select public.plt_fn_equipe_autorizar('EU_AUTH', 'cadastrar', null, null) as r` },
    'configuracoes.equipe.editar': { ...servidor('editar', alvo), niveis: TIME },
    'configuracoes.equipe.pin': { ...servidor('pin', alvo), niveis: TIME },
    'configuracoes.setores.pin': servidor('pin_setor'),
    'configuracoes.equipe.arquivar': { porta: 'plt_fn_arquivar_usuario', niveis: TIME, sql: `select public.plt_fn_arquivar_usuario(${alvo}) is not null as v` },
    'configuracoes.equipe.excluir': { porta: 'plt_fn_excluir_usuario', niveis: TIME, sql: `select public.plt_fn_excluir_usuario(${alvo})` },
    'configuracoes.equipe.nascimento': { porta: 'plt_fn_ler_nascimento', niveis: TIME, sql: `select public.plt_fn_ler_nascimento(${alvo}) is null as v` },
    'configuracoes.equipe.resetar_senha': { porta: 'plt_fn_senha_pedidos', sql: `select public.plt_fn_senha_pedidos() is not null as v` },
    'configuracoes.permissoes.ajustar': { porta: 'plt_fn_pessoa_permissoes', niveis: TIME, sql: `select public.plt_fn_pessoa_permissoes(${alvo}) is not null as v` },
    'configuracoes.avisos.dos_outros': { porta: 'plt_fn_avisos', niveis: TIME, sql: `select public.plt_fn_avisos(${alvo}) is not null as v` },
    'configuracoes.setores.editar': { porta: 'plt_setores (editar)', sql: `update public.plt_setores set nome = nome where id = ${S.secc}` },
    'configuracoes.setores.etapas': { porta: 'plt_etapas (criar)', sql: `insert into public.plt_etapas (setor_id, nome, ordem) values (${S.montagem}, 'Etapa 74', 99)` },
    'configuracoes.imagens.enviar': { porta: 'armário de imagens (enviar)', sql: `insert into storage.objects (bucket_id, name) values ('plt-imagens', 'setores/x.png')` },
    'logistica.estoque.imagem': { porta: 'armário de imagens (produtos)', sql: `insert into storage.objects (bucket_id, name) values ('plt-imagens', 'produtos/x.png')`, grupo: ['configuracoes.imagens.enviar'] },
    'configuracoes.tempo.hora_extra': { porta: 'fn_tempo_setores_hora_extra', sql: `select plt_privado.fn_tempo_setores_hora_extra() as v`, papel: '' },
    // a passagem é refeita pelo cálculo do tempo: pega a que existir agora (como quem olha a tela)
    'configuracoes.tempo.decidir': { porta: 'plt_fn_tempo_decidir', papel: '', sql: `select public.plt_fn_tempo_decidir((select max(id) from public.plt_tempo_passagens where setor_id = ${S.montagem}), 'considerar', 'conferido')` },
    'configuracoes.api.gerir': { porta: 'plt_webhooks (criar)', sql: `insert into public.plt_webhooks (nome, url) values ('Prova', 'https://exemplo.teste/aviso')` },
    'configuracoes.caminhoes.gerir': { porta: 'plt_caminhoes (editar)', sql: `update public.plt_caminhoes set nome = nome where id = ${C.caminhao}` },
    'avisos.admin': { porta: 'fn_aviso_publico_de', sql: `select plt_privado.fn_aviso_publico_de('admin', 'EU') as v`, papel: '' },
    'avisos.lideranca': { porta: 'fn_aviso_publico_de', sql: `select plt_privado.fn_aviso_publico_de('lideranca', 'EU') as v`, papel: '' },
    'avisos.logistica': { porta: 'fn_aviso_publico_de', sql: `select plt_privado.fn_aviso_publico_de('logistica', 'EU') as v`, papel: '' },
    'avisos.pcp': { porta: 'fn_aviso_publico_de', sql: `select plt_privado.fn_aviso_publico_de('pcp', 'EU') as v`, papel: '' },
    // SESSAO-81: a peça pronta na Expedição tem público próprio
    'avisos.peca_pronta': { porta: 'fn_aviso_publico_de', sql: `select plt_privado.fn_aviso_publico_de('peca_pronta', 'EU') as v`, papel: '' },
    // SESSAO-86: quem remarca a entrega recebe o aviso urgente (a porta de programar só aceita o pedido do cliente: bloco 86)
    'rotas.programacao.remarcar': { porta: 'fn_aviso_publico_de', sql: `select plt_privado.fn_aviso_publico_de('remarcar_entrega', 'EU') as v`, papel: '' },
    'super.cargos_admin': { porta: 'plt_fn_cargo_salvar', sql: `select public.plt_fn_cargo_salvar(null, 'Admin da prova', 'admin', 'loja', array['chat.conversar']) is not null as v` },
  }
}
