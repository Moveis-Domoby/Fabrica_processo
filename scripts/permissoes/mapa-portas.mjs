/**
 * SESSAO-74 · O MAPA porta → permissão (a base do inventário, do gerador e do guarda).
 *
 * Cada linha diz qual permissão a função passa a perguntar ao motor:
 *   'codigo'            troca toda regra antiga da função por fn_pode('codigo')
 *   ['a', 'b']          qualquer uma das duas (a porta que serve a mais de uma tela)
 *   { codigo, trocas }  trocas próprias [de, para] ANTES da troca geral
 * `de` é texto exato ou RegExp e TEM que casar: se o corpo vivo mudou, o gerador para.
 */

const P = 'plt_privado.'
const pode = (c) => `${P}fn_pode('${c}')`
const uPode = (u, c) => `${P}fn_usuario_pode(${u}, '${c}')`

/** Público de aviso: "administradores ativos" vira quem recebe os avisos de admin. */
const avisoAdmin = [/\bu\.papel = 'admin'/g, uPode('u.id', 'avisos.admin')]

/** Os painéis da liderança: os setores em que a pessoa é gestora para aquela tela. */
const dash = (...c) => ({ codigo: c, trocas: [[/plt_privado\.fn_setores_dashboard\(\)/g, `${P}fn_setores_que_giro(${c.map((x) => `'${x}'`).join(', ')})`]] })

/** "líder do setor do card, ou admin" lido do autor do evento. */
const gestorDoAutor = (codigo, quem = 'new.usuario_id') => [
  /select coalesce\(bool_or\(us\.lider_do_setor\), false\) into v_lider\s+from public\.plt_usuario_setores us\s+where us\.usuario_id = [\w.]+\s+and us\.setor_id = v_card\.setor_atual_id;/,
  `v_lider := ${P}fn_usuario_pode_como_gestor(${quem}, '${codigo}', v_card.setor_atual_id);`,
]

/** No Chat, "admin da plataforma" vira quem administra os grupos de que participa. */
const chatAdmin = [/u\.papel = 'admin'/g, uPode('u.id', 'chat.grupos.administrar')]

const VER_PEDIDO = ['pedidos.todos.ver', 'pcp.quadro.ver', 'logistica.expedicao.ver', 'rotas.entregas.ver', 'rotas.programacao.ver']
const VER_ROTA = ['rotas.programacao.ver', 'rotas.entregas.ver', 'rotas.entregas_do_dia.ver']

export const PORTAS = {
  // ------------------------------------------------ o quadro e o card
  fn_pode_ver_quadro: {
    codigo: ['producao.quadro.ver', 'producao.quadro.ver_todos', 'producao.quadro.espiar_pin'],
    trocas: [
      // SESSAO-76c (A-003): quem espia com o PIN abre o quadro de QUALQUER setor de produção (como a
      // linha de produção antes da 74: a tela pede o PIN do setor; o banco deixava ler)
      [/\(plt_privado\.fn_eh_admin\(\)\s+or p_setor_id in \(select plt_privado\.fn_setores_do_usuario\(\)\)\s+or plt_privado\.fn_pode_ver_expedicao\(\)\)/,
        `(${pode('producao.quadro.ver_todos')}\n          or ${P}fn_pode_no_setor('producao.quadro.ver', p_setor_id)\n          or (${pode('producao.quadro.espiar_pin')} and exists (select 1 from public.plt_setores s where s.id = p_setor_id and s.papel_no_fluxo = 'producao')))`],
    ],
  },
  fn_pode_ver_card: {
    codigo: ['producao.quadro.ver', 'producao.quadro.ver_todos'],
    trocas: [
      [/plt_privado\.fn_eh_admin\(\)\s+or c\.setor_atual_id in \(select plt_privado\.fn_setores_do_usuario\(\)\)/,
        `${pode('producao.quadro.ver_todos')}\n        or ${P}fn_pode_no_setor('producao.quadro.ver', c.setor_atual_id)`],
      [/\s+or plt_privado\.fn_pode_ver_expedicao\(\)/, ''],
    ],
  },
  plt_fn_busca_cards: {
    codigo: ['producao.quadro.ver', 'producao.quadro.ver_todos'],
    trocas: [
      ['plt_privado.fn_eh_admin() or plt_privado.fn_pode_ver_expedicao()', pode('producao.quadro.ver_todos')],
      ['array(select plt_privado.fn_setores_do_usuario())', `array(select ${P}fn_setores_do_usuario() where ${pode('producao.quadro.ver')})`],
    ],
  },
  fn_pode_criar_avulso: {
    codigo: 'producao.avulso.criar',
    trocas: [[/\(plt_privado\.fn_eh_admin\(\) or plt_privado\.fn_pode_ver_expedicao\(\) or plt_privado\.fn_eh_lider_de_algum\(\)\)/, pode('producao.avulso.criar')]],
  },
  fn_pode_priorizar: {
    codigo: 'producao.card.priorizar',
    trocas: [
      [/\(plt_privado\.fn_eh_admin\(\)\s+or plt_privado\.fn_pode_ver_expedicao\(\)\s+or plt_privado\.fn_pode_editar_card\(p_card_id\)\)/,
        `${pode('producao.card.priorizar')}\n     and (${pode('producao.card.editar_todos')} or ${P}fn_alcanca_card(p_card_id))`],
    ],
  },
  fn_pode_ler_anexo: 'producao.anexo.ver_tirado',
  fn_pode_anexar: { codigo: null, trocas: [['fn_pode_mexer_entrega', 'fn_alcanca_entrega']] },
  fn_pode_mover_para_fila: { codigo: 'producao.card.mover_para_fila', corpo: `\n  select ${uPode('p_usuario', 'producao.card.mover_para_fila')};\n` },

  fn_autor_do_gesto: {
    codigo: ['producao.card.executar', 'producao.pin.qualquer_setor', 'producao.pin.mover_logistica'],
    corpo: `
declare
  v_sessao uuid := ${P}fn_usuario_atual();
begin
  if v_sessao is null then
    raise exception 'Só usuário ativo da plataforma move cards.' using errcode = 'insufficient_privilege';
  end if;
  -- Sem PIN, quem age é a conta logada: precisa poder executar. (Quem é da
  -- logística e digita o PRÓPRIO PIN no aparelho dela age pela permissão explícita.)
  if not (${uPode('v_sessao', 'producao.card.executar')}
          or (coalesce(p_operador_id = v_sessao, false) and ${uPode('v_sessao', 'producao.pin.mover_logistica')}))
     and (p_operador_id is null or p_operador_id = v_sessao) then
    raise exception 'A logística acompanha a produção só olhando — mover e executar é gesto do pessoal da produção.'
      using errcode = 'insufficient_privilege';
  end if;
  if not ${P}fn_aparelho_no_setor(p_setor_id) then
    raise exception 'Você não trabalha no setor deste card.' using errcode = 'insufficient_privilege';
  end if;
  if p_operador_id is null or p_operador_id = v_sessao then
    return v_sessao;
  end if;
  if not exists (select 1 from public.plt_usuarios u where u.id = p_operador_id and u.ativo) then
    raise exception 'Operador não encontrado ou inativo — confira a identificação.'
      using errcode = 'check_violation';
  end if;
  -- Identificada pelo PIN, a pessoa age com as permissões DELA, no setor do aparelho.
  if not ${uPode('p_operador_id', 'producao.card.executar')} then
    raise exception 'A logística acompanha a produção só olhando — mover e executar é gesto do pessoal da produção.'
      using errcode = 'insufficient_privilege';
  end if;
  if not (${P}fn_usuario_pode_no_setor(p_operador_id, 'producao.card.executar', p_setor_id)
          or ${uPode('p_operador_id', 'producao.pin.qualquer_setor')}) then
    raise exception 'O operador identificado não trabalha neste setor e o cadastro dele não permite auxiliar em outros setores.'
      using errcode = 'insufficient_privilege';
  end if;
  return p_operador_id;
end;
`,
  },
  fn_validar_auxilio: {
    codigo: ['producao.card.executar', 'producao.auxiliar'],
    trocas: [
      ["v_pessoa.papel = 'logistica'", `not ${uPode('v_pessoa.id', 'producao.card.executar')}`],
      [/v_pessoa\.papel <> 'admin'\s+and not coalesce\(v_pessoa\.pode_auxiliar, false\)/,
        `not ${uPode('v_pessoa.id', 'producao.setor.qualquer')}\n       and not ${uPode('v_pessoa.id', 'producao.auxiliar')}`],
    ],
  },
  fn_validar_execucao: {
    codigo: ['producao.card.pausar_outros', 'producao.card.estornar'],
    trocas: [
      [/select u\.papel into v_papel/g, 'select u.nivel into v_papel'],
      gestorDoAutor('producao.card.pausar_outros'),
      [" and v_papel <> 'admin' and not v_lider and not v_auxilia", ' and not v_lider and not v_auxilia'],
      gestorDoAutor('producao.card.pausar_outros'),
      [/\s+and v_papel <> 'admin' and not v_lider then/, '\n       and not v_lider then'],
      gestorDoAutor('producao.card.estornar'),
      ["if v_papel <> 'admin' and not v_lider then", 'if not v_lider then'],
    ],
  },
  fn_validar_delegacao: {
    codigo: 'producao.card.delegar',
    trocas: [
      [/select u\.papel into v_papel from public\.plt_usuarios u\s+where u\.id = new\.usuario_id and u\.ativo;\s+/, ''],
      [/\n\s+v_papel\s+text;/, ''],
      gestorDoAutor('producao.card.delegar'),
      ["coalesce(v_papel, '') <> 'admin' and not v_lider", 'not v_lider'],
    ],
  },
  fn_validar_marcas: {
    codigo: ['producao.card.desarquivar', 'configuracoes.etiquetas.gerir'],
    trocas: [
      [/select exists \(select 1 from public\.plt_usuarios u\s+where u\.id = new\.usuario_id and u\.ativo and u\.papel = 'admin'\) into v_admin;/,
        `v_admin := ${P}fn_usuario_pode(new.usuario_id, case when new.tipo = 'card_desarquivado'\n                                                        then 'producao.card.desarquivar' else 'configuracoes.etiquetas.gerir' end);`],
    ],
  },
  fn_validar_api: {
    codigo: ['producao.card.arquivar', 'logistica.danificados.resolver', 'pcp.pedido.cancelar', 'logistica.estoque.movimentar',
      'rotas.entrega.confirmar', 'rotas.entrega.confirmar_minhas', 'rotas.rota.lancar'],
    trocas: [
      [/select u\.papel into v_papel from public\.plt_usuarios u\s+where u\.id = new\.usuario_id and u\.ativo;\s+if coalesce\(v_papel, ''\) <> 'admin' then/,
        `if not ${uPode('new.usuario_id', 'producao.card.arquivar')} then`],
      [/if not \(\(coalesce\(v_danificado, false\) or coalesce\(v_reposicao, false\)\s+or coalesce\(v_livre_no_estoque, false\)\)\s+and plt_privado\.fn_eh_logistica\(new\.usuario_id\)\) then/,
        `if not ((coalesce(v_danificado, false) and ${uPode('new.usuario_id', 'logistica.danificados.resolver')})\n                or (coalesce(v_reposicao, false) and ${uPode('new.usuario_id', 'pcp.pedido.cancelar')})\n                or (coalesce(v_livre_no_estoque, false) and ${uPode('new.usuario_id', 'logistica.estoque.movimentar')})) then`],
      [/select u\.papel into v_papel from public\.plt_usuarios u\s+where u\.id = new\.usuario_id and u\.ativo;\s+select exists \([\s\S]*?\) into v_logistica;\s+if coalesce\(v_papel, ''\) <> 'admin' and not v_logistica then/,
        `if not (${uPode('new.usuario_id', 'rotas.entrega.confirmar')}\n            or ${uPode('new.usuario_id', 'rotas.entrega.confirmar_minhas')}) then`],
      ['plt_privado.fn_eh_logistica(new.usuario_id)', uPode('new.usuario_id', 'rotas.rota.lancar')],
      [/\n\s+v_papel text;\s+v_logistica boolean;/, ''],
    ],
  },
  plt_fn_mover_card: {
    codigo: ['producao.card.mover', 'producao.pin.mover_logistica'],
    trocas: [
      [/  if not \(\s+plt_privado\.fn_eh_admin\(\)\s+or v_card\.setor_atual_id in \(select plt_privado\.fn_setores_do_usuario\(\)\)\s+or p_setor_destino_id in \(select plt_privado\.fn_setores_do_usuario\(\)\)\s+\) then/,
        `  -- A pessoa que age (a do PIN, ou a conta logada) precisa poder mover.\n  if not (${P}fn_usuario_pode(coalesce(p_operador_id, v_sessao), 'producao.card.mover')\n          or ${P}fn_usuario_pode(coalesce(p_operador_id, v_sessao), 'producao.pin.mover_logistica')) then\n    raise exception 'Você não tem a permissão de mover card.' using errcode = 'insufficient_privilege';\n  end if;\n  if not (${P}fn_aparelho_no_setor(v_card.setor_atual_id) or ${P}fn_aparelho_no_setor(p_setor_destino_id)) then`],
      [/exists \(select 1 from public\.plt_usuarios u\s+where u\.id = p_operador_id and u\.papel = 'admin'\)/, uPode('p_operador_id', 'producao.setor.qualquer')],
    ],
  },
  plt_fn_registrar_parecer: {
    codigo: 'producao.qualidade.parecer',
    trocas: [
      [/  if not \(\s+plt_privado\.fn_eh_admin\(\)\s+or v_card\.setor_atual_id in \(select plt_privado\.fn_setores_do_usuario\(\)\)\s+\) then/,
        `  if not ${P}fn_usuario_pode(coalesce(p_operador_id, v_sessao), 'producao.qualidade.parecer') then\n    raise exception 'Você não tem a permissão de dar o parecer da qualidade.' using errcode = 'insufficient_privilege';\n  end if;\n  if not ${P}fn_aparelho_no_setor(v_card.setor_atual_id) then`],
      [/exists \(select 1 from public\.plt_usuarios u\s+where u\.id = p_operador_id and u\.papel = 'admin'\)/, uPode('p_operador_id', 'producao.setor.qualquer')],
    ],
  },
  plt_fn_card_mover_para_fila: {
    codigo: 'producao.card.mover_para_fila',
    trocas: [[/\(plt_privado\.fn_eh_admin\(\)\s+or v_card\.setor_atual_id in \(select plt_privado\.fn_setores_do_usuario\(\)\)\)/, `${P}fn_aparelho_no_setor(v_card.setor_atual_id)`]],
  },
  plt_fn_montar_juntos: {
    codigo: 'producao.card.montar_juntos',
    trocas: [[/(v_quem := plt_privado\.fn_autor_do_gesto\(v_setor, p_operador_id\);)/,
      `$1\n  if not ${uPode('v_quem', 'producao.card.montar_juntos')} then\n    raise exception 'Você não tem a permissão de montar juntos.' using errcode = 'insufficient_privilege';\n  end if;`]],
  },
  plt_fn_card_esquecido_responder: {
    codigo: 'producao.card.pausar_outros',
    trocas: [
      [/select u\.papel into v_papel from public\.plt_usuarios u where u\.id = v_usuario and u\.ativo;\s+/, ''],
      gestorDoAutor('producao.card.pausar_outros', 'v_usuario'),
      ["v_papel is distinct from 'admin' and not v_lider", 'not v_lider'],
    ],
  },
  plt_fn_card_responsavel_setor: {
    codigo: 'producao.card.responsavel',
    trocas: [
      [/and \(plt_privado\.fn_eh_admin\(\)\s+or plt_privado\.fn_pode_ver_expedicao\(\)\s+or \(v_card\.setor_atual_id is not null and plt_privado\.fn_eh_lider_de\(v_card\.setor_atual_id\)\)\s+or plt_privado\.fn_eh_lider_de\(p_setor_id\)\)/,
        `and ${pode('producao.card.responsavel')}\n          and (${pode('producao.card.editar_todos')}\n               or (v_card.setor_atual_id is not null and ${P}fn_pode_como_gestor('producao.card.responsavel', v_card.setor_atual_id))\n               or ${P}fn_pode_como_gestor('producao.card.responsavel', p_setor_id))`],
      ["v_pessoa.papel = 'logistica'", `not ${uPode('v_pessoa.id', 'producao.card.executar')}`],
      ["v_pessoa.papel <> 'admin' and not coalesce(v_pessoa.pode_auxiliar, false)", `not ${uPode('v_pessoa.id', 'producao.setor.qualquer')} and not ${uPode('v_pessoa.id', 'producao.auxiliar')}`],
    ],
  },
  plt_fn_card_janela: {
    codigo: ['producao.card.editar', 'producao.card.editar_todos', 'producao.card.responsavel', 'producao.card.pausar_outros',
      'producao.avulso.concluir', 'producao.anexo.enviar', 'producao.anexo.ver_tirado'],
    trocas: [
      ['v_admin    boolean := plt_privado.fn_eh_admin();', `v_admin    boolean := ${pode('producao.card.pausar_outros')} and ${pode('producao.setor.qualquer')};`],
      ['v_pcp      boolean := plt_privado.fn_pode_ver_expedicao();', `v_pcp      boolean := ${pode('producao.card.editar_todos')};`],
      ['plt_privado.fn_pode_editar_card(p_card_id)', `${P}fn_pode_no_card('producao.card.editar', p_card_id)`],
      ['v_planeja := v_card.tipo', `v_planeja := ${pode('producao.card.responsavel')} and v_card.tipo`],
      ['(v_admin or v_pcp\n', '(v_pcp\n'],
      ['or (v_card.setor_atual_id is not null and plt_privado.fn_eh_lider_de(v_card.setor_atual_id))\n                                 or plt_privado.fn_eh_lider_de(s.id))',
        `or (v_card.setor_atual_id is not null and ${P}fn_pode_como_gestor('producao.card.responsavel', v_card.setor_atual_id))\n                                 or ${P}fn_pode_como_gestor('producao.card.responsavel', s.id))`],
      [/'concluir', v_card\.tipo = 'avulso' and v_card\.arquivado_em is null\s+and \(v_editar or v_card\.setor_atual_id in \(select plt_privado\.fn_setores_do_usuario\(\)\)\s+or v_admin\)/,
        `'concluir', v_card.tipo = 'avulso' and v_card.arquivado_em is null\n                  and ${pode('producao.avulso.concluir')}\n                  and (${P}fn_alcanca_card(p_card_id) or ${P}fn_aparelho_no_setor(v_card.setor_atual_id))`],
      ["'anexar', v_card.arquivado_em is null", `'anexar', v_card.arquivado_em is null and ${pode('producao.anexo.enviar')}`],
      ["'ver_removidos', v_admin", `'ver_removidos', ${pode('producao.anexo.ver_tirado')}`],
      [/plt_privado\.fn_eh_lider_de\(v_card\.setor_atual_id\)/g, `${P}fn_pode_como_gestor('producao.card.pausar_outros', v_card.setor_atual_id)`],
    ],
  },
  plt_fn_card_editar: { codigo: 'producao.card.editar', trocas: [['fn_pode_editar_card(', "fn_pode_no_card('producao.card.editar', "]] },
  plt_fn_card_etiqueta: { codigo: 'producao.card.etiquetar', trocas: [['fn_pode_editar_card(', "fn_pode_no_card('producao.card.etiquetar', "]] },
  plt_fn_card_responsavel: { codigo: 'producao.card.responsavel', trocas: [['fn_pode_editar_card(', "fn_pode_no_card('producao.card.responsavel', "]] },
  plt_fn_pcp_standby: {
    codigo: 'pcp.pedido.standby',
    // liberar a peça da Expedição também põe o pedido em stand-by — SÓ por dentro do
    // "Liberar peça" (a marca plt.standby_tiny_adiante); direto, só quem pode o stand-by (SESSAO-76c, A-043)
    trocas: [['not plt_privado.fn_pode_editar_card(p_card_id)', `not (${P}fn_pode_no_card('pcp.pedido.standby', p_card_id) or (coalesce(current_setting('plt.standby_tiny_adiante', true), '') = 'on' and ${pode('logistica.peca.liberar')}))`]],
  },
  plt_fn_pcp_standby_sair: { codigo: 'pcp.pedido.standby', trocas: [['fn_pode_editar_card(', "fn_pode_no_card('pcp.pedido.standby', "]] },
  plt_fn_campo_definir: {
    codigo: ['producao.card.editar', 'pedidos.campos.preencher'],
    trocas: [
      [/\(plt_privado\.fn_eh_admin\(\)\s+or \(p_card_id is not null and plt_privado\.fn_pode_editar_card\(p_card_id\)\)/, `((p_card_id is not null and ${P}fn_pode_no_card('producao.card.editar', p_card_id))`],
      ['plt_privado.fn_pode_ver_expedicao()', pode('pedidos.campos.preencher')],
    ],
  },
  plt_fn_anexo_registrar: {
    codigo: 'producao.anexo.enviar',
    trocas: [['not plt_privado.fn_pode_anexar(p_card_id)', `not ${P}fn_usuario_pode(coalesce(p_operador_id, v_usuario), 'producao.anexo.enviar') or not ${P}fn_pode_anexar(p_card_id)`]],
  },
  plt_fn_anexo_remover: {
    codigo: 'producao.anexo.tirar',
    trocas: [
      [/if v_eu is null or not \(v_anexo\.enviado_por = v_eu or plt_privado\.fn_pode_editar_card\(v_anexo\.card_id\)\s+or plt_privado\.fn_eh_admin\(\)\) then/,
        `if v_eu is null or not ${uPode('v_eu', 'producao.anexo.tirar')}\n     or not (v_anexo.enviado_por = v_eu or ${P}fn_alcanca_card(v_anexo.card_id)) then`],
    ],
  },
  plt_fn_anexos: 'producao.anexo.ver_tirado',
  // SESSAO-75 · a 73 (a capa) trouxe a lista dos anexos num lugar só e a porta da capa
  fn_anexos_do_card: {
    trocas: [
      ['plt_privado.fn_pode_editar_card(p_card_id) or plt_privado.fn_eh_admin() as edita',
        `${pode('producao.anexo.tirar')} as tira,\n           ${P}fn_alcanca_card(p_card_id) as edita`],
      ['a.removido_em is null and (eu.edita or', 'a.removido_em is null and eu.tira and (eu.edita or'],
    ],
  },
  // a capa segue a regra de anexar (o dono, 10/12): quem anexa no card escolhe a capa
  plt_fn_card_capa: {
    trocas: [
      ['  if v_eu is null or not plt_privado.fn_pode_anexar(p_card_id) then\n    raise exception \'Mudar a capa',
        `  if v_eu is null or not ${P}fn_usuario_pode(coalesce(p_operador_id, v_eu), 'producao.card.capa') or not ${P}fn_pode_anexar(p_card_id) then\n    raise exception 'Mudar a capa`],
    ],
  },
  // SESSAO-75 · a 78: o último pedido dos membros (a prévia da tela e a máquina do envio)
  plt_fn_disparo_pedidos: {
    trocas: [["perform plt_privado.fn_negar_sem_modulo('comercial');",
      `perform ${P}fn_exigir(array['comercial.listas.ver'], 'Você não tem acesso ao módulo Comercial. Peça a liberação a um administrador.');`]],
  },
  plt_fn_avulso_concluir: {
    codigo: 'producao.avulso.concluir',
    trocas: [
      ['plt_privado.fn_pode_editar_card(p_card_id)', `${P}fn_alcanca_card(p_card_id)`],
      ['  return plt_privado.fn_avulso_concluir(', `  if not ${uPode('v_usuario', 'producao.avulso.concluir')} then\n    raise exception 'Você não tem a permissão de concluir card avulso.' using errcode = 'insufficient_privilege';\n  end if;\n  return plt_privado.fn_avulso_concluir(`],
    ],
  },
  plt_fn_avulso_lancar: {
    codigo: ['producao.avulso.lancar', 'producao.avulso.lancar_todos'],
    trocas: [['(plt_privado.fn_pode_editar_card(p_card_id) or plt_privado.fn_pode_ver_expedicao())', `(${P}fn_pode_no_card('producao.avulso.lancar', p_card_id) or ${pode('producao.avulso.lancar_todos')})`]],
  },
  plt_fn_card_comentar: {
    codigo: 'producao.card.comentar',
    trocas: [['not plt_privado.fn_pode_anexar(p_card_id)', `not ${P}fn_usuario_pode(coalesce(p_operador_id, v_usuario), 'producao.card.comentar') or not ${P}fn_pode_anexar(p_card_id)`]],
  },
  plt_fn_card_mensagem_apagar: {
    codigo: 'producao.card.mensagem_propria',
    trocas: [['if v_msg.autor_id is distinct from v_eu then', `if v_msg.autor_id is distinct from v_eu or not ${pode('producao.card.mensagem_propria')} then`]],
  },
  plt_fn_card_mensagem_editar: {
    codigo: 'producao.card.mensagem_propria',
    trocas: [['if v_msg.autor_id is distinct from v_eu then', `if v_msg.autor_id is distinct from v_eu or not ${pode('producao.card.mensagem_propria')} then`]],
  },
  plt_fn_card_mensagem_versoes: 'producao.card.mensagem_historico',
  plt_fn_card_mensagens: 'producao.card.mensagem_historico',
  plt_fn_card_voltar_pcp: 'producao.card.voltar_pcp',
  plt_fn_card_voltar_pcp_previa: 'producao.card.voltar_pcp',
  plt_fn_desarquivar_card: 'producao.card.desarquivar',
  plt_fn_peca_cancelada_recuperar: 'producao.card.recuperar',
  plt_fn_trocar_pecas: 'producao.card.trocar_pecas',
  plt_fn_troca_avaliar: 'producao.card.trocar_pecas',

  // -------------------------------------------------------- PCP e pedidos
  plt_fn_pcp_quadro: {
    codigo: 'pcp.quadro.ver',
    exigir: true,
    trocas: [[/and \(\(select plt_privado\.fn_eh_admin\(\)\)\s+or c\.setor_atual_id in \(select plt_privado\.fn_setores_do_usuario\(\)\)\)/, `and (select ${pode('pcp.quadro.ver')})`]],
  },
  plt_fn_cards_pedido_pcp: {
    codigo: 'pcp.quadro.ver',
    trocas: [[/plt_privado\.fn_eh_admin\(\)\s+or c\.setor_atual_id in \(select plt_privado\.fn_setores_do_usuario\(\)\)/, `(select ${pode('pcp.quadro.ver')})`]],
  },
  plt_fn_pcp_liberacao: ['pcp.quadro.ver', 'pcp.pedido.liberar'],
  plt_fn_pcp_liberar: {
    codigo: ['pcp.pedido.liberar', 'pcp.pedido.liberar_parcial'],
    trocas: [[/(\n  return jsonb_build_object\('alocadas', v_alocadas)/,
      `\n  -- Sobrou vaga no pedido: é liberação parcial, uma permissão à parte.\n  if v_card.tipo = 'pedido' and not ${pode('pcp.pedido.liberar_parcial')}\n     and (select c.liberado_completo_em is null from public.plt_cards c where c.id = v_card.id) then\n    raise exception 'Você não tem a permissão de liberar só uma parte do pedido.' using errcode = 'insufficient_privilege';\n  end if;\n$1`]],
  },
  plt_fn_pcp_pedido_detalhe: VER_PEDIDO,
  plt_fn_pcp_todos_pedidos: 'pcp.quadro.ver',
  fn_pcp_ocultos_linhas: 'pcp.quadro.ver',
  plt_fn_pcp_ocultos: 'pcp.quadro.ver',
  plt_fn_pcp_saida_previa: ['pcp.pedido.ocultar', 'pcp.pedido.cancelar', 'pcp.pedido.remover'],
  plt_fn_pcp_ocultar: ['pcp.pedido.ocultar', 'pcp.pedido.remover'],
  plt_fn_pcp_cancelar: 'pcp.pedido.cancelar',
  plt_fn_pcp_devolver: 'pcp.pedido.devolver',
  plt_fn_pcp_incluir_lista: 'pcp.pedido.incluir',
  plt_fn_pcp_ajustar_pedidos: {
    codigo: 'pcp.pedido.ajustar',
    trocas: [
      ["'Marcado como entregue pelo super admin (ajuste da plataforma).'", "'Marcado como entregue pela administração (ajuste da plataforma).'"],
      [/'super_admin'\);/, "'ajuste_plataforma');"],
    ],
  },
  plt_fn_pcp_aviso: ['pcp.avisos.resolver', 'pcp.quadro.ver'],
  plt_fn_pcp_aviso_resolver: 'pcp.avisos.resolver',
  plt_fn_pcp_cancelados: ['pcp.quadro.ver', 'pedidos.cancelados.ver'],
  plt_fn_pcp_ocultos_dias: 'configuracoes.pcp.prazo_ocultos',
  plt_fn_ajuste_abrir: ['pcp.ajuste.abrir', 'logistica.devolucao.decidir'],
  plt_fn_definir_id_producao: 'pcp.producao.definir_id',
  plt_fn_pedidos_lista: 'pedidos.todos.ver',
  plt_fn_pedido_producao: VER_PEDIDO,
  plt_fn_pedido_unidades: VER_PEDIDO,
  plt_fn_pedidos_cancelados: 'pedidos.cancelados.ver',
  plt_fn_pedido_data_entrega: 'pedidos.entrega.mudar_data',
  fn_endereco_mudar: { codigo: ['pedidos.endereco.editar', 'pedidos.endereco.editar_entregue'], trocas: [['plt_privado.fn_eh_admin()', pode('pedidos.endereco.editar_entregue')], [/plt_privado\.fn_pode_ver_expedicao\(\)/g, pode('pedidos.endereco.editar')]] },
  plt_fn_pedido_endereco: { codigo: ['pedidos.endereco.editar', 'pedidos.endereco.editar_entregue'], trocas: [['plt_privado.fn_eh_admin()', pode('pedidos.endereco.editar_entregue')], [/plt_privado\.fn_pode_ver_expedicao\(\)/g, pode('pedidos.endereco.editar')]] },
  plt_fn_pedido_voltar_pcp: 'pedidos.pedido.voltar_pcp',
  plt_fn_pedido_devolver: 'pedidos.pedido.devolver',
  plt_fn_pedido_tiny: 'pedidos.tiny.ver',

  // ------------------------------------------------------------ logística
  plt_fn_expedicao: { codigo: 'logistica.expedicao.ver', exigir: true },
  plt_fn_expedicao_kanban: 'logistica.expedicao.ver',
  plt_fn_pedidos_aguardo: 'logistica.expedicao.ver',
  plt_fn_aguardo_contagens: 'logistica.expedicao.ver',
  plt_fn_sugestoes_alocacao: ['logistica.peca.alocar', 'pcp.quadro.ver', 'pcp.pedido.liberar'],
  plt_fn_alocar_peca: ['logistica.peca.alocar', 'pcp.pedido.liberar', 'logistica.devolucao.decidir'],
  plt_fn_liberar_peca: 'logistica.peca.liberar',
  plt_fn_liberar_peca_destino: 'logistica.peca.liberar',
  plt_fn_destino_decidir: 'logistica.destino.decidir',
  plt_fn_destino_pendentes: 'logistica.destino.decidir',
  plt_fn_estoque: { codigo: 'logistica.estoque.ver', exigir: true },
  plt_fn_estoque_config: 'logistica.estoque.ver',
  plt_fn_estoque_configuracoes: ['logistica.estoque.ver', 'configuracoes.estoque.gerir'],
  plt_fn_estoque_personalizadas: 'logistica.estoque.ver',
  plt_fn_estoque_produtos: 'logistica.estoque.ver',
  plt_fn_estoque_resumo: 'logistica.estoque.ver',
  plt_fn_estoque_reposicao_situacao: ['logistica.estoque.ver', 'configuracoes.estoque.gerir'],
  plt_fn_produtos_reservados: 'logistica.estoque.ver',
  plt_fn_reposicao_unidades: ['logistica.estoque.ver', 'pcp.quadro.ver'],
  plt_fn_reposicoes_resumo: ['logistica.estoque.ver', 'pcp.quadro.ver'],
  plt_fn_tiny_estoque_situacao: ['logistica.estoque.ver', 'configuracoes.estoque.gerir'],
  plt_fn_tiny_reservas_presas: ['logistica.estoque.ver', 'configuracoes.estoque.gerir'],
  plt_fn_estoque_movimentar: 'logistica.estoque.movimentar',
  plt_fn_estoque_baixar_personalizada: 'logistica.estoque.movimentar',
  plt_fn_estoque_lancar_reposicao: 'logistica.estoque.repor',
  plt_fn_estoque_definir_minimo: 'logistica.estoque.minimos',
  plt_fn_estoque_minimo_automatico: 'logistica.estoque.minimos',
  plt_fn_estoque_definir_top_x: 'logistica.estoque.minimos',
  plt_fn_estoque_definir_cobertura: 'logistica.estoque.cobertura',
  plt_fn_estoque_definir_imagem: 'logistica.estoque.imagem',
  plt_fn_danificados: { codigo: 'logistica.danificados.ver', exigir: true },
  plt_fn_resolver_danificado: 'logistica.danificados.resolver',
  plt_fn_devolucoes: { codigo: 'logistica.devolucao.ver', exigir: true },
  plt_fn_devolucao_detalhe: 'logistica.devolucao.ver',
  plt_fn_devolucao_realocar_opcoes: 'logistica.devolucao.decidir',
  plt_fn_devolucao_decidir: 'logistica.devolucao.decidir',

  // ---------------------------------------------------------------- rotas
  plt_fn_programacao: { codigo: 'rotas.programacao.ver', exigir: true },
  plt_fn_programacao_candidatos: 'rotas.programacao.ver',
  plt_fn_programacao_detalhe: 'rotas.programacao.ver',
  plt_fn_programadas: VER_ROTA,
  // SESSAO-80 (trazida na 76c): o "Sai às", o "Não avisar" e a rota da mensagem da véspera (antes: a logística)
  plt_fn_rota_sai_as: 'rotas.programacao.programar',
  plt_fn_programacao_nao_avisar: 'rotas.programacao.programar',
  // SESSAO-80 (trazida na 76c): Configurações › Mensagens de entrega (antes: só o admin)
  plt_fn_aviso_entrega_config: 'configuracoes.mensagens_entrega.gerir',
  plt_fn_aviso_entrega_salvar: 'configuracoes.mensagens_entrega.gerir',
  plt_fn_aviso_entrega_clientes: 'configuracoes.mensagens_entrega.gerir',
  plt_fn_rotas_calendario: 'rotas.programacao.ver',
  plt_fn_rotas_do_dia: VER_ROTA,
  plt_fn_paradas_avulsas: VER_ROTA,
  plt_fn_programar_entrega: ['rotas.programacao.programar', 'rotas.rota.montar'],
  plt_fn_desprogramar_entrega: 'rotas.programacao.desprogramar',
  plt_fn_ordenar_rota: 'rotas.rota.montar',
  plt_fn_rota_ordenar: 'rotas.rota.montar',
  plt_fn_programar_rota_paradas: 'rotas.rota.montar',
  fn_rota_aplicar_ordem: ['rotas.rota.montar', 'rotas.parada.salvar', 'rotas.programacao.programar', 'rotas.programacao.desprogramar'],
  plt_fn_entregadores: { codigo: 'rotas.rota.equipe', trocas: [["and 'entregas' = any (u.modulos)", `and ${uPode('u.id', 'rotas.entregas_do_dia.ver_minhas')}\n     and not ${P}fn_da_administracao(u.id)`]] },
  plt_fn_equipe_definir: { codigo: 'rotas.rota.equipe', trocas: [['plt_privado.fn_eh_entregador(x)', uPode('x', 'rotas.entregas_do_dia.ver_minhas')]] },
  plt_fn_lancar_rotas: ['rotas.rota.lancar', 'pcp.pedido.ajustar'],
  // SESSAO-76c (A-082 a A-084): criar, concluir e tirar parada avulsa exigem a permissão —
  // estar na equipe da rota não basta; tirar uma parada que não existe responde com erro
  plt_fn_parada_avulsa_salvar: {
    codigo: ['rotas.parada.salvar', 'rotas.rota.montar'],
    trocas: [
      ['      if not plt_privado.fn_na_equipe_da_rota(p_data, p_caminhao_id, v_rota) then\n        raise exception \'Parada avulsa é da logística ou de quem está na equipe dessa rota.\'',
        '      if true then  -- SESSAO-76c: estar na equipe da rota não basta\n        raise exception \'Parada avulsa é da logística.\''],
      ["if not v_logistica and not (v_p.criada_por = v_eu and v_p.situacao = 'pendente') then", 'if not v_logistica then'],
    ],
  },
  plt_fn_parada_avulsa_concluir: {
    codigo: 'rotas.parada.concluir',
    trocas: [['(plt_privado.fn_pode_ver_expedicao()\n                          or plt_privado.fn_na_equipe_da_rota(v_p.data_entrega, v_p.caminhao_id, v_p.rota))', 'plt_privado.fn_pode_ver_expedicao()']],
  },
  plt_fn_parada_avulsa_remover: {
    codigo: 'rotas.parada.remover',
    trocas: [
      ['  if v_p.id is null then\n    return; -- o toque repetido\n  end if;\n',
        '  -- SESSAO-76c: a permissão primeiro; a parada que não existe responde com erro (nunca "ok")\n  if v_eu is null or not plt_privado.fn_pode_ver_expedicao() then\n    raise exception \'Só a logística tira a parada da rota.\' using errcode = \'insufficient_privilege\';\n  end if;\n  if v_p.id is null then\n    raise exception \'Esta parada não existe ou já saiu da rota.\' using errcode = \'no_data_found\';\n  end if;\n'],
      [" or (v_p.criada_por = v_eu and v_p.situacao = 'pendente')", ''],
    ],
  },
  // a equipe da rota: estar nela E poder cuidar das entregas das próprias rotas
  fn_na_equipe_da_rota: { codigo: 'rotas.entrega.confirmar_minhas', trocas: [['select exists (', `select ${pode('rotas.entrega.confirmar_minhas')} and exists (`]] },
  plt_fn_geo_marcar: ['rotas.mapa.marcar', 'pedidos.endereco.editar'],
  plt_fn_rotas: { codigo: 'rotas.entregas.ver', exigir: true },
  plt_fn_entregas_do_dia: {
    codigo: ['rotas.entregas_do_dia.ver', 'rotas.entregas_do_dia.ver_minhas'],
    trocas: [['plt_privado.fn_pode_ver_expedicao()', pode('rotas.entregas_do_dia.ver')], ['plt_privado.fn_eh_entregador(v_usuario)', pode('rotas.entregas_do_dia.ver_minhas')]],
  },
  plt_fn_registrar_entrega: { codigo: ['rotas.entrega.confirmar', 'rotas.entrega.confirmar_minhas'], trocas: [['fn_pode_mexer_entrega', 'fn_alcanca_entrega']] },
  plt_fn_entrega_pecas: { codigo: ['rotas.entrega.confirmar', 'rotas.entrega.confirmar_minhas'], trocas: [['fn_pode_mexer_entrega', 'fn_alcanca_entrega']] },
  plt_fn_entrega_parcial: { codigo: 'rotas.entrega.parcial', trocas: [['fn_pode_mexer_entrega(', "fn_pode_na_entrega('rotas.entrega.parcial', "], [/plt_privado\.fn_pode_ver_expedicao\(\)/g, pode('rotas.entrega.confirmar')]] },
  plt_fn_entrega_parcial_abrir: { codigo: 'rotas.entrega.parcial', trocas: [['fn_pode_mexer_entrega(', "fn_pode_na_entrega('rotas.entrega.parcial', "], [/plt_privado\.fn_pode_ver_expedicao\(\)/g, pode('rotas.entrega.confirmar')]] },
  plt_fn_entrega_parcial_previa: 'rotas.entrega.parcial_revogar',
  plt_fn_entrega_parcial_revogar: 'rotas.entrega.parcial_revogar',
  plt_fn_entregas_parciais: 'rotas.entrega.parcial_ver',
  plt_fn_entrega_nao_realizada: { codigo: 'rotas.entrega.nao_realizada', trocas: [['fn_pode_mexer_entrega(', "fn_pode_na_entrega('rotas.entrega.nao_realizada', "]] },
  plt_fn_entrega_desfazer: {
    codigo: ['rotas.entrega.desfazer', 'rotas.entrega.desfazer_antiga'],
    trocas: [['plt_privado.fn_eh_admin()', pode('rotas.entrega.desfazer_antiga')], ['fn_pode_mexer_entrega(', "fn_pode_na_entrega('rotas.entrega.desfazer', "]],
  },
  plt_fn_entrega_corrigir_dia: 'rotas.entrega.corrigir_dia',

  // ------------------------------------------------------------ comercial
  ...Object.fromEntries(
    [
      ['fn_clientes_consolidados', ['comercial.recompra.ver', 'comercial.dashboard.ver', 'comercial.listas.criar']],
      ['fn_filter_customers', ['comercial.recompra.ver', 'comercial.listas.criar']],
      ['fn_vendas_cliente', ['comercial.recompra.ver', 'comercial.dashboard.ver', 'comercial.listas.ver']],
      ['fn_vendas_disparo_por_telefone', ['comercial.listas.ver', 'comercial.dashboard.ver', 'comercial.recompra.ver']],
      ['fn_dashboard_items', 'comercial.dashboard.ver'],
      ['fn_dashboard_purchase_frequency', 'comercial.dashboard.ver'],
      ['fn_dashboard_revenue_chart', 'comercial.dashboard.ver'],
      ['fn_dashboard_scorecards', ['comercial.dashboard.ver', 'comercial.recompra.ver']],
      ['fn_dashboard_top_items_overall', ['comercial.dashboard.ver', 'comercial.recompra.ver']],
      ['fn_dashboard_transition_clients', 'comercial.dashboard.ver'],
      ['fn_dashboard_transitions_summary', 'comercial.dashboard.ver'],
    ].map(([n, c]) => [n, { codigo: c, trocas: [[/plt_privado\.fn_negar_sem_modulo\('comercial'\)/i, `${P}fn_exigir(array[${[c].flat().map((x) => `'${x}'`).join(', ')}], 'Você não tem acesso ao Comercial. Peça a liberação a um administrador.')`]] }]),
  ),

  // ----------------------------------------------------------- dashboards
  plt_fn_dash_agora: dash('dashboards.visao_do_dia.ver'),
  plt_fn_dash_dia: dash('dashboards.visao_do_dia.ver'),
  plt_fn_dash_pcp_dia: dash('dashboards.visao_do_dia.ver'),
  plt_fn_dash_producao_hora: dash('dashboards.visao_do_dia.ver'),
  plt_fn_dash_fim_de_linha: dash('dashboards.visao_do_dia.ver'),
  plt_fn_dash_danificados_dia: dash('dashboards.visao_do_dia.ver'),
  plt_fn_dash_estoque: dash('dashboards.visao_do_dia.ver'),
  plt_fn_dash_tendencia_semanas: dash('dashboards.visao_do_dia.ver'),
  plt_fn_dash_tempos_item: dash('dashboards.visao_do_dia.ver', 'dashboards.pessoas.ver'),
  plt_fn_dash_tempos_setor: dash('dashboards.visao_do_dia.ver', 'dashboards.pessoas.ver'),
  plt_fn_dash_tempos_pessoa: dash('dashboards.pessoas.ver'),
  plt_fn_dash_execucoes: dash('dashboards.pessoas.ver'),
  plt_fn_dash_qualidade: dash('dashboards.qualidade.ver'),
  plt_fn_dash_danificados_abertos: dash('dashboards.qualidade.ver', 'dashboards.visao_do_dia.ver'),
  fn_motivos_alcance: dash('dashboards.motivos.ver'),
  fn_tempos_acesso: {
    codigo: ['dashboards.tempos_producao.ver', 'dashboards.tempos_producao.ver_setor'],
    trocas: [
      ['plt_privado.fn_eh_so_tv(v_eu)', `${P}fn_modo_da_pessoa(v_eu) = 'tv'`],
      [/plt_privado\.fn_eh_admin\(\)\s+or exists \(select 1 from plt_privado\.fn_setores_dashboard\(\) d where d = p_setor_id\)/, `${P}fn_pode_como_gestor('dashboards.tempos_producao.ver_setor', p_setor_id)`],
      ["plt_privado.fn_tem_modulo('fabrica')", pode('dashboards.tempos_producao.ver')],
    ],
  },
  plt_fn_tempos_abertura: { codigo: ['dashboards.tempos_producao.ver', 'dashboards.tempos_producao.ver_setor'], trocas: [['plt_privado.fn_eh_so_tv(v_eu)', `${P}fn_modo_da_pessoa(v_eu) = 'tv'`]] },
  fn_tempos_ve_todos: { codigo: 'dashboards.tempos_pessoas.ver_todos', corpo: `\n  select ${pode('dashboards.tempos_pessoas.ver_todos')};\n` },
  plt_fn_meu_desempenho: { codigo: 'dashboards.meu_desempenho.ver', trocas: [['select plt_privado.fn_usuario_atual() as id\n', `select ${P}fn_usuario_atual() as id where ${pode('dashboards.meu_desempenho.ver')}\n`]] },
  plt_fn_tempos_painel: 'dashboards.tempos_painel.configurar',
  plt_fn_tempos_painel_salvar: 'dashboards.tempos_painel.configurar',
  plt_fn_modo_tv: { codigo: 'modos.tv.abrir', trocas: [['(plt_privado.fn_tem_modo_tv(v_eu) or plt_privado.fn_eh_admin())', pode('modos.tv.abrir')]] },
  plt_fn_metas_painel: {
    codigo: ['dashboards.metas.ver_todas', 'dashboards.metas.gerir'],
    trocas: [['plt_privado.fn_eh_admin()', pode('dashboards.metas.ver_todas')], ['plt_privado.fn_eh_lider_de(us.setor_id)', `${P}fn_pode_como_gestor('dashboards.metas.gerir', us.setor_id)`]],
  },

  // --------------------------------------------------------------- avisos
  fn_aviso_publico_de: {
    codigo: ['avisos.admin', 'avisos.lideranca', 'avisos.logistica', 'avisos.pcp', 'avisos.sistema'],
    corpo: `
  select case p_publico
           when 'todos' then exists (select 1 from public.plt_usuarios u where u.id = p_usuario)
           when 'admin' then ${uPode('p_usuario', 'avisos.admin')}
           when 'lideranca' then ${uPode('p_usuario', 'avisos.lideranca')}
           when 'logistica' then ${uPode('p_usuario', 'avisos.logistica')}
           when 'pcp' then ${uPode('p_usuario', 'avisos.pcp')}
           -- SESSAO-76c (B-082): o que é só do dono (o erro das automações dele)
           when 'sistema' then ${uPode('p_usuario', 'avisos.sistema')}
           else false
         end;
`,
  },
  fn_aviso_pode_ouvir: {
    codigo: ['logistica.estoque.ver', 'logistica.expedicao.ver', 'pcp.quadro.ver', 'rotas.programacao.ver', 'rotas.entregas_do_dia.ver_minhas', 'logistica.danificados.ver', 'modos.tv.abrir', 'comercial.listas.ver'],
    trocas: [
      [/when p_topico in \('plt-aviso:estoque', 'plt-aviso:aguardo', 'plt-aviso:pcp'\)\s+then plt_privado\.fn_pode_ver_expedicao\(\)/,
        `when p_topico = 'plt-aviso:estoque' then ${pode('logistica.estoque.ver')}\n           when p_topico = 'plt-aviso:aguardo' then ${pode('logistica.expedicao.ver')}\n           when p_topico = 'plt-aviso:pcp' then ${pode('pcp.quadro.ver')}`],
      [/then plt_privado\.fn_pode_ver_expedicao\(\)\s+or plt_privado\.fn_eh_entregador\(plt_privado\.fn_usuario_atual\(\)\)/,
        `then ${P}fn_pode_alguma(array['rotas.programacao.ver', 'rotas.entregas.ver', 'rotas.entregas_do_dia.ver', 'rotas.entregas_do_dia.ver_minhas'])`],
      ['plt_privado.fn_tem_modo_tv()', `${P}fn_usuario_pode(${P}fn_usuario_atual(), 'modos.tv.abrir')`],
      ['plt_privado.fn_pode_ver_expedicao()', pode('logistica.danificados.ver')],
      ["plt_privado.fn_tem_modulo('comercial')", pode('comercial.listas.ver')],
    ],
  },
  fn_avisar_logistica: { codigo: 'avisos.logistica', trocas: [["(u.papel = 'admin' or plt_privado.fn_eh_logistica(u.id))", uPode('u.id', 'avisos.logistica')]] },
  fn_aviso_ligado: { codigo: 'avisos.sistema', trocas: [['coalesce(u.super_admin, false)', uPode('u.id', 'avisos.sistema')]] },
  // SESSAO-76c (B-082): o erro de uma automação (montada pelo dono) vai só para quem recebe os avisos do sistema
  fn_alertar_erro: { codigo: ['avisos.admin', 'avisos.sistema'], trocas: [["(u.papel = 'admin' or u.super_admin)", `case when p_tipo = 'automacao_falhou' then ${uPode('u.id', 'avisos.sistema')} else ${uPode('u.id', 'avisos.admin')} end`]] },
  // SESSAO-76c: a leitura principal das telas dos painéis recusa com a frase (antes voltava vazia)
  plt_fn_dash_visao_do_dia: { codigo: 'dashboards.visao_do_dia.ver', exigir: true },
  plt_fn_dash_pessoas_abertura: { codigo: 'dashboards.pessoas.ver', exigir: true },
  plt_fn_dash_qualidade_abertura: { codigo: 'dashboards.qualidade.ver', exigir: true },
  plt_fn_meu_desempenho_abertura: { codigo: 'dashboards.meu_desempenho.ver', exigir: true },
  fn_arquivar_pedido_excluido: { codigo: 'avisos.admin', trocas: [avisoAdmin] },
  fn_card_esquecido_disparar: { codigo: 'avisos.admin', trocas: [avisoAdmin] },
  fn_reagir_pedido: { codigo: 'avisos.admin', trocas: [avisoAdmin] },
  fn_reagir_qualidade: { codigo: ['avisos.admin', 'avisos.lideranca'], trocas: [avisoAdmin, ['where us.lider_do_setor\n', `where ${P}fn_usuario_pode_como_gestor(us.usuario_id, 'avisos.lideranca', us.setor_id)\n`]] },
  fn_tempo_card_refazer: { codigo: 'avisos.admin', trocas: [avisoAdmin] },
  fn_tiny_produto_excluir: { codigo: 'avisos.admin', trocas: [avisoAdmin] },
  plt_fn_tiny_pedido_resultado: { codigo: 'avisos.admin', trocas: [avisoAdmin] },
  fn_automacao_acao: { codigo: ['avisos.admin', 'avisos.lideranca'], trocas: [avisoAdmin, ["or us.lider_do_setor)", `or ${P}fn_usuario_gestor_do_setor(us.usuario_id, us.setor_id))`]] },
  plt_fn_avisos: {
    codigo: 'configuracoes.avisos.dos_outros',
    trocas: [
      ['p_usuario_id <> v_eu and not v_admin then', `p_usuario_id <> v_eu and not (v_admin and ${P}fn_eh_do_meu_time(p_usuario_id)) then`],
      [/'nome', v_alvo\.nome, 'papel', v_alvo\.papel,\s+'super_admin', coalesce\(v_alvo\.super_admin, false\)\)/, "'nome', v_alvo.nome)"],
      ['coalesce(v_alvo.super_admin, false)', uPode('v_alvo.id', 'avisos.sistema')],
      ["'nome', u.nome, 'papel', u.papel)", "'nome', u.nome)"],
      ['where u.ativo and u.arquivado_em is null and not u.conta_tablet)', `where u.ativo and u.arquivado_em is null and not u.conta_tablet\n         and (u.id = v_eu or ${P}fn_eh_do_meu_time(u.id)))`],
    ],
  },
  plt_fn_aviso_definir: {
    codigo: 'configuracoes.avisos.dos_outros',
    trocas: [
      ['not plt_privado.fn_eh_admin()', `not (${pode('configuracoes.avisos.dos_outros')} and ${P}fn_eh_do_meu_time(p_usuario_id))`],
      ['coalesce(v_alvo.super_admin, false)', uPode('v_alvo.id', 'avisos.sistema')],
    ],
  },

  // ----------------------------------------------------------------- chat
  fn_chat_administra: { codigo: 'chat.grupos.administrar', trocas: [chatAdmin] },
  fn_chat_pode_editar_dados: { codigo: 'chat.grupos.administrar', trocas: [chatAdmin] },
  fn_chat_pode_escrever: { codigo: ['chat.conversar', 'chat.grupos.administrar'], trocas: [chatAdmin, [' where p.conversa_id = p_conversa_id\n', ` where p.conversa_id = p_conversa_id\n       and ${uPode('p_usuario', 'chat.conversar')}\n`]] },
  fn_chat_pode_mencionar_todos: { codigo: 'chat.mencionar_todos', trocas: [['select case c.tipo', `select ${uPode('p_usuario', 'chat.mencionar_todos')} and case c.tipo`]] },
  fn_chat_pode_fixar_mensagem: { codigo: 'chat.mensagem.fixar', trocas: [['select case c.tipo', `select ${uPode('p_usuario', 'chat.mensagem.fixar')} and case c.tipo`]] },
  fn_chat_pode_ligar: { codigo: 'chat.ligar', trocas: [[/false\)\n\s+and exists \(/, `false)\n     and ${uPode('p_usuario', 'chat.ligar')}\n     and exists (`]] },
  fn_chat_pode_criar_grupo: {
    codigo: ['chat.grupo.criar', 'chat.grupo.criar_sempre'],
    trocas: [['plt_privado.fn_chat_eh_lider()', pode('chat.grupo.criar_sempre')], ["or coalesce((select k.criar_grupos = 'todos'", `or ${pode('chat.grupo.criar')} and coalesce((select k.criar_grupos = 'todos'`]],
  },
  fn_chat_contato_cartao: { codigo: null, trocas: [["case u.papel when 'admin' then 'Administração' when 'lider' then 'Liderança' end", "case when u.nivel in ('super_admin', 'admin') then 'Administração' when u.nivel = 'gestor' then 'Liderança' end"]], definer: true },
  fn_chat_pode_ler_arquivo: 'chat.grupos_excluidos.ver',
  fn_chat_vazia_abrir_leitura: 'chat.grupos_excluidos.ver',
  plt_fn_chat_vazia_dados: 'chat.grupos_excluidos.ver',
  plt_fn_chat_conversas_v2: 'chat.grupos_excluidos.ver',
  plt_fn_chat_gravacao_iniciar: {
    codigo: 'chat.gravar',
    trocas: [['  select * into v_chamada from public.plt_chat_chamadas where id = p_chamada_id for update;', `  if not ${uPode('v_eu', 'chat.gravar')} then\n    raise exception 'Você não tem a permissão de gravar chamadas.' using errcode = 'insufficient_privilege';\n  end if;\n  select * into v_chamada from public.plt_chat_chamadas where id = p_chamada_id for update;`]],
  },
  plt_fn_chat_config: { codigo: 'configuracoes.chat.gerir' },
  plt_fn_chat_criar_canal: 'chat.grupo.criar_sempre',
  plt_fn_chat_criar_canal_avisos: 'chat.canal_avisos.criar',
  plt_fn_chat_dados_conversa: 'chat.canal_avisos.criar',
  plt_fn_chat_editar_conversa: 'chat.canal_avisos.criar',
  plt_fn_chat_definir_escritor: 'chat.canal_avisos.criar',
  plt_fn_chat_definir_config: 'configuracoes.chat.gerir',
  // SESSAO-76c (B-028): sem a permissão de criar grupo, a frase é de permissão; com ela e a
  // criação fechada pela configuração, continua a frase da configuração
  plt_fn_chat_criar_grupo: {
    codigo: null,
    trocas: [['  if v_eu is null or not plt_privado.fn_chat_pode_criar_grupo() then\n',
      "  if v_eu is null or not plt_privado.fn_pode_alguma(array['chat.grupo.criar', 'chat.grupo.criar_sempre']) then\n    raise exception 'Você não tem a permissão de criar grupo.' using errcode = 'insufficient_privilege';\n  end if;\n  if not plt_privado.fn_chat_pode_criar_grupo() then\n"]],
  },
  plt_fn_chat_gravacao_config_salvar: 'configuracoes.chat.gerir',
  plt_fn_chat_recurso_desligar: 'configuracoes.chat.gerir',
  plt_fn_chat_recurso_ligar: { codigo: 'configuracoes.chat.gerir', trocas: [["u.papel = 'admin'", uPode('u.id', 'configuracoes.chat.gerir')]] },
  plt_fn_chat_espaco: 'configuracoes.espaco.ver',
  plt_fn_chat_figurinha_acao: 'chat.figurinhas.empresa',
  plt_fn_chat_figurinha_pacote: 'chat.figurinhas.empresa',
  plt_fn_chat_figurinhas_abrir: 'chat.figurinhas.empresa',
  plt_fn_chat_mensagens: 'chat.mensagem.historico',
  plt_fn_chat_versoes: 'chat.mensagem.historico',

  // --------------------------------------------------- afazeres e sugestões
  fn_validar_tarefa: 'inicio.afazeres.todos',
  plt_fn_tarefa_pausar: 'inicio.afazeres.todos',
  plt_fn_sugestao_criar: {
    codigo: 'inicio.sugestoes.enviar',
    trocas: [[/\nbegin\n/, `\nbegin\n  if not ${pode('inicio.sugestoes.enviar')} then\n    raise exception 'Você não tem a permissão de enviar sugestão.' using errcode = 'insufficient_privilege';\n  end if;\n`]],
  },
  plt_fn_sugestao_detalhe: 'inicio.sugestoes.mover',
  plt_fn_sugestao_mover: 'inicio.sugestoes.mover',
  plt_fn_sugestoes_quadro: 'inicio.sugestoes.mover',

  // -------------------------------------------------------- configurações
  plt_fn_definir_limite_execucoes: { codigo: 'configuracoes.setores.limite', trocas: [['(plt_privado.fn_eh_admin() or plt_privado.fn_eh_lider_de(p_setor_id))', `${P}fn_pode_como_gestor('configuracoes.setores.limite', p_setor_id)`]] },
  plt_fn_setor_qualidade_definir: 'configuracoes.setores.qualidade',
  // SESSAO-100: a cor de referência do setor — a permissão que já existe (criar e editar setores)
  plt_fn_setor_cor_definir: 'configuracoes.setores.editar',
  fn_tempo_setores_hora_extra: { codigo: 'configuracoes.tempo.hora_extra', trocas: [[/\(plt_privado\.fn_eh_admin\(\)\s+or s\.id in \(select plt_privado\.fn_setores_que_lidero\(\)\)\)/, `s.id in (select ${P}fn_setores_que_giro('configuracoes.tempo.hora_extra'))`]] },
  plt_fn_tempo_horas_extras: 'configuracoes.tempo.regras',
  plt_fn_tempo_decidir: { codigo: 'configuracoes.tempo.decidir', trocas: [['(plt_privado.fn_eh_admin() or plt_privado.fn_eh_lider_de(p.setor_id))', `${P}fn_pode_como_gestor('configuracoes.tempo.decidir', p.setor_id)`]] },
  plt_fn_tempo_trello_decidir: { codigo: 'configuracoes.tempo.decidir', trocas: [['(plt_privado.fn_eh_admin() or plt_privado.fn_eh_lider_de(t.setor_id))', `${P}fn_pode_como_gestor('configuracoes.tempo.decidir', t.setor_id)`]] },
  ...Object.fromEntries(
    ['calendario', 'config_salvar', 'equipe_salvar', 'excecao_remover', 'excecao_salvar', 'expediente', 'expediente_salvar', 'modelo_confirmar',
      'modelo_juntar', 'modelo_separar', 'modelos', 'recalcular', 'recalculos', 'regras', 'regras_salvar', 'trello_ligar', 'trello_sem_modelo',
    ].map((n) => [`plt_fn_tempo_${n}`, 'configuracoes.tempo.regras']),
  ),
  plt_fn_tempo_equipe: {
    codigo: 'configuracoes.tempo.regras',
    trocas: [["u.papel <> 'logistica'", `(${uPode('u.id', 'producao.card.executar')} or e.usuario_id is not null)`], ["u.papel = 'admin' or u.pode_auxiliar", uPode('u.id', 'producao.auxiliar')]],
  },
  fn_tempo_passagens_medir: { codigo: null, trocas: [["u.papel = 'admin'", `${P}fn_da_administracao(u.id)`]] },
  plt_fn_estoque_definir_corte: 'configuracoes.estoque.gerir',
  plt_fn_estoque_reposicao_ligar: 'configuracoes.estoque.gerir',
  plt_fn_estoque_reposicao_desligar: 'configuracoes.estoque.gerir',
  plt_fn_tiny_estoque_ligar: 'configuracoes.estoque.gerir',
  plt_fn_tiny_estoque_desligar: 'configuracoes.estoque.gerir',
  plt_fn_produto_definir_tipo: 'configuracoes.produtos.gerir',
  plt_fn_produto_estrutura: 'configuracoes.produtos.gerir',
  plt_fn_produtos_classificacao: 'configuracoes.produtos.gerir',
  plt_fn_produtos_unidades: 'configuracoes.produtos.gerir',
  plt_fn_tiny_entrega_situacao: ['configuracoes.caminhoes.gerir', 'super.tiny'],
  plt_fn_motivo_salvar: 'configuracoes.motivos.gerir',
  plt_fn_motivos: 'configuracoes.motivos.gerir',
  plt_fn_motivos_config: 'configuracoes.motivos.gerir',
  plt_fn_etiqueta_salvar: {
    codigo: ['configuracoes.etiquetas.criar', 'configuracoes.etiquetas.gerir'],
    trocas: [['(plt_privado.fn_eh_admin() or plt_privado.fn_eh_lider_de_algum())', pode('configuracoes.etiquetas.criar')], ['plt_privado.fn_eh_admin()', pode('configuracoes.etiquetas.gerir')]],
  },
  plt_fn_etiqueta_arquivar: 'configuracoes.etiquetas.gerir',
  plt_fn_etiqueta_excluir: 'configuracoes.etiquetas.gerir',
  plt_fn_campo_salvar: 'configuracoes.campos.gerir',
  plt_fn_campo_arquivar: 'configuracoes.campos.gerir',
  plt_fn_campo_excluir: 'configuracoes.campos.gerir',

  // ------------------------------------------------------- equipe (pessoas)
  plt_fn_arquivar_usuario: {
    codigo: 'configuracoes.equipe.arquivar',
    trocas: [
      [/(  if v_alvo\.arquivado_em is not null then\s+raise exception 'Este usuário já está arquivado)/, `  if not ${P}fn_eh_do_meu_time(v_alvo.id) then\n    raise exception 'Você só arquiva quem está abaixo do seu nível.' using errcode = 'insufficient_privilege';\n  end if;\n$1`],
      [/if v_alvo\.papel = 'admin' and not exists \(\s+select 1 from public\.plt_usuarios u\s+where u\.papel = 'admin' and u\.ativo and u\.id <> v_alvo\.id\s+\) then/, `if ${P}fn_ultimo_que_administra(v_alvo.id) then`],
    ],
  },
  plt_fn_desarquivar_usuario: { codigo: 'configuracoes.equipe.arquivar', trocas: [[/(  if v_alvo\.arquivado_em is null then)/, `  if not ${P}fn_eh_do_meu_time(v_alvo.id) then\n    raise exception 'Você só reativa quem está abaixo do seu nível.' using errcode = 'insufficient_privilege';\n  end if;\n$1`]] },
  plt_fn_excluir_usuario: { codigo: 'configuracoes.equipe.excluir', trocas: [[/(  if v_alvo\.id = v_autor then)/, `  if v_alvo.id <> v_autor and not ${P}fn_eh_do_meu_time(v_alvo.id) then\n    raise exception 'Você só exclui quem está abaixo do seu nível.' using errcode = 'insufficient_privilege';\n  end if;\n$1`]] },
  plt_fn_definir_nascimento: { codigo: 'configuracoes.equipe.nascimento', trocas: [['not plt_privado.fn_eh_admin()', `not (${pode('configuracoes.equipe.nascimento')} and ${P}fn_eh_do_meu_time(v_alvo))`]] },
  plt_fn_ler_nascimento: { codigo: 'configuracoes.equipe.nascimento', trocas: [['not plt_privado.fn_eh_admin()', `not (${pode('configuracoes.equipe.nascimento')} and ${P}fn_eh_do_meu_time(v_alvo))`]] },
  plt_fn_senha_decidir: {
    codigo: ['configuracoes.equipe.resetar_senha', 'avisos.admin'],
    trocas: [
      [/(  if v_pedido\.situacao <> 'pendente' or)/, `  if v_pedido.usuario_id is not null and not ${P}fn_eh_do_meu_time(v_pedido.usuario_id) then\n    raise exception 'A troca de senha desta pessoa é decidida por alguém acima dela.' using errcode = 'insufficient_privilege';\n  end if;\n$1`],
      avisoAdmin,
    ],
  },
  plt_fn_senha_pedidos: { codigo: 'configuracoes.equipe.resetar_senha', trocas: [[/,\s*'papel', u\.papel/, '']] },
  plt_fn_senha_solicitar: { codigo: 'avisos.admin', trocas: [avisoAdmin] },
  fn_logar_usuario: { codigo: null, trocas: [[/\n\s+if new\.papel\s+is distinct from old\.papel\s+then[^\n]+/, '']] },

  // ------------------------------------------- a abertura e o nível visível
  plt_fn_abertura: {
    codigo: null,
    trocas: [
      [/select u\.id,\s+jsonb_build_object\([\s\S]*?'pode_auxiliar', u\.pode_auxiliar\)\s+into v_id, v_perfil\s+from public\.plt_usuarios u\s+where u\.auth_user_id = auth\.uid\(\) and u\.ativo\s+limit 1;/,
        `-- SESSAO-74: o perfil com o nível, as áreas, o cargo e as permissões, numa leitura só
  v_perfil := ${P}fn_meu_perfil();
  v_id := (v_perfil ->> 'id')::uuid;`],
      [/'vinculos', coalesce\(\(\s+select jsonb_agg\([\s\S]*?where us\.usuario_id = v_id\), '\[\]'::jsonb\)/, `'vinculos', ${P}fn_meus_vinculos()`],
    ],
  },
  plt_fn_tempos_pessoas: { codigo: ['dashboards.tempos_pessoas.ver', 'dashboards.tempos_pessoas.ver_todos'], trocas: [['v_todos := plt_privado.fn_tempos_ve_todos();', `v_todos := ${P}fn_tempos_ve_todos();\n  if not v_todos and not ${pode('dashboards.tempos_pessoas.ver')} then\n    raise exception 'Você não tem acesso aos tempos por pessoa.' using errcode = 'insufficient_privilege';\n  end if;`], ['u.foto_caminho, u.papel,', `u.foto_caminho, ${P}fn_nivel_visivel(u.id) as papel,`]] },
  plt_fn_tempos_pessoa_detalhe: { codigo: ['dashboards.tempos_pessoas.ver', 'dashboards.tempos_pessoas.ver_todos'], trocas: [['v_todos := plt_privado.fn_tempos_ve_todos();', `v_todos := ${P}fn_tempos_ve_todos();\n  if not v_todos and not ${pode('dashboards.tempos_pessoas.ver')} then\n    raise exception 'Você não tem acesso aos tempos por pessoa.' using errcode = 'insufficient_privilege';\n  end if;`], ["'papel', u.papel)", `'papel', ${P}fn_nivel_visivel(u.id))`]] },

  // ----------------------------------------------------------- só o dono
  ...Object.fromEntries(['automacao', 'automacao_arquivar', 'automacao_excluir', 'automacao_execucoes', 'automacao_ligar', 'automacao_salvar', 'automacoes'].map((n) => [`plt_fn_${n}`, 'super.automacoes'])),
  plt_fn_auditoria: 'super.auditoria',
  plt_fn_auditoria_conferencias: 'super.auditoria',
  plt_fn_tiny_carga: 'super.tiny',
  plt_fn_tiny_carga_painel: 'super.tiny',
  plt_fn_tiny_entrega_ligar: 'super.tiny',
  plt_fn_tiny_entrega_reenviar: 'super.tiny',
  plt_fn_tiny_fabrica_autorizar_preparar: 'super.tiny',
  plt_fn_tiny_mudancas_ligar: 'super.tiny',
}

/** Mensagens que diziam "super admin": quem está abaixo nem sabe que o nível existe. */
export const FRASES = [
  [/A auditoria é só do super admin\./g, 'Você não tem acesso à auditoria.'],
  [/As automações são só do super admin\./g, 'Você não tem acesso às automações.'],
  [/Só o super administrador vê os grupos excluídos\./g, 'Você não tem acesso aos grupos excluídos.'],
  [/Mudar a situação e arquivar pedidos em massa é só do super admin\./g, 'Você não tem a permissão de ajustar pedidos em massa.'],
  [/A carga do Tiny é do super admin\./g, 'Você não tem acesso à carga do Tiny.'],
  [/Ligar o "Entregue vai ao Tiny" é gesto do super admin\./g, 'Você não tem a permissão de ligar o "Entregue vai ao Tiny".'],
  [/Mandar de novo ao Tiny é gesto do super admin\./g, 'Você não tem a permissão de mandar de novo ao Tiny.'],
]

/** Os ajudantes antigos: viram casca do motor (obsoletos; o guarda reprova quem os chamar). */
export const CASCAS = {
  fn_eh_admin: `\n  select coalesce((select u.nivel in ('super_admin', 'admin') from public.plt_usuarios u where u.id = ${P}fn_usuario_atual()), false);\n`,
  fn_eh_super_admin: `\n  select coalesce((select u.nivel = 'super_admin' from public.plt_usuarios u where u.id = ${P}fn_usuario_atual()), false);\n`,
  fn_eh_lider_de: `\n  select ${P}fn_usuario_gestor_do_setor(${P}fn_usuario_atual(), p_setor_id);\n`,
  fn_eh_lider_de_algum: `\n  select ${P}fn_usuario_pode(${P}fn_usuario_atual(), 'configuracoes.equipe.ver');\n`,
  fn_eh_logistica: `\n  select ${uPode('p_usuario', 'avisos.logistica')};\n`,
  fn_eh_entregador: `\n  select ${uPode('p_usuario', 'rotas.entregas_do_dia.ver_minhas')};\n`,
  fn_eh_so_tv: `\n  select coalesce(${P}fn_modo_da_pessoa(coalesce(p_usuario, ${P}fn_usuario_atual())) = 'tv', false);\n`,
  fn_tem_modo_tv: `\n  select ${P}fn_usuario_pode(coalesce(p_usuario, ${P}fn_usuario_atual()), 'modos.tv.botao');\n`,
  fn_tem_modulo: `\n  select case p_modulo\n           when 'fabrica' then ${pode('dashboards.tempos_producao.ver')}\n           when 'comercial' then ${pode('comercial.recompra.ver')}\n           when 'entregas' then ${P}fn_pode_alguma(array['rotas.entregas_do_dia.ver', 'rotas.entregas_do_dia.ver_minhas'])\n           when 'tv' then ${pode('modos.tv.botao')}\n           else false end;\n`,
  fn_pode_ver_expedicao: `\n  select ${pode('logistica.expedicao.ver')};\n`,
  fn_pode_editar_card: `\n  select ${P}fn_pode_no_card('producao.card.editar', p_card_id);\n`,
  fn_pode_mexer_entrega: `\n  select ${P}fn_alcanca_entrega(p_card_id);\n`,
  fn_chat_eh_lider: `\n  select ${pode('chat.grupo.criar_sempre')};\n`,
  fn_setores_dashboard: `\n  select ${P}fn_setores_que_giro('dashboards.visao_do_dia.ver');\n`,
  fn_setores_que_lidero: `\n  select ${P}fn_setores_que_giro('configuracoes.equipe.ver');\n`,
  fn_tempo_so_admin: `\nbegin\n  perform ${P}fn_exigir(array['configuracoes.tempo.regras'], 'Só um administrador mexe nas regras de tempo.');\nend;\n`,
  fn_negar_sem_modulo: `\nbegin\n  perform ${P}fn_exigir(array[case p_modulo when 'comercial' then 'comercial.recompra.ver' else 'dashboards.tempos_producao.ver' end],\n    'Você não tem acesso a esta parte da plataforma. Peça a liberação a um administrador.');\nend;\n`,
}

/** Saíram: o que faziam agora é trocar o cargo ou ajustar a pessoa, na Equipe. */
export const APAGADAS = ['public.plt_fn_usuario_entregador(uuid, boolean)', 'public.plt_fn_usuario_modo_tv(uuid, boolean, boolean)', 'public.plt_fn_usuario_pode_auxiliar(uuid, boolean)']

/**
 * Onde a palavra `papel` continua e NÃO é o nível da pessoa. O número é a
 * quantidade exata de usos: um uso novo numa função destas reprova o guarda.
 * (O gerador escreve a contagem em supabase/testes/permissoes/excecoes.json.)
 */
export const PAPEL_DE_OUTRA_COISA = {
  chat: 'papel NA CONVERSA (plt_chat_participantes.papel): administrador, escritor, membro',
  tempo: 'papel NO TRECHO ou na equipe do painel (execução/auxílio, titular/apoio, montador/ajudante)',
  fluxo: 'papel do SETOR no fluxo (apelido de papel_no_fluxo)',
}
