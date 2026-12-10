-- ============================================================================
-- SESSAO-79 · frente 2 — A ETAPA "ENTREGUE" QUE NÃO FECHA NADA
--
-- O caso (10/12/2026): a etapa "ENTREGUE" de LIMPEZA E EMBALAGEM (configuração
-- inicial de 29/08, nunca alterada) NÃO conclui a produção. Usada 8 vezes, em 6
-- peças, como "o cliente levou direto da Limpeza": a peça continua contando como
-- em produção e o pedido aparece na Programação de caminhão como "Em produção"
-- (o 14096). O dono autorizou DESATIVAR a etapa (não apagar) em 10/12/2026.
--
-- Antes de desativar, as garantias (provisória — a etapa desativada continua
-- visível com a peça dentro):
--   1 · NENHUMA porta move peça para etapa desativada — a trava mora num gatilho
--       (M-14: trava que vale para todos não mora na porta): plt_fn_mover_card,
--       as automações e a API externa gravavam o fato sem olhar a etapa. O fato
--       de chegada (card_criado, movimentacao_etapa, movimentacao_setor) com
--       etapa de destino desativada é recusado — menos quando a peça JÁ está
--       nela (nada muda de lugar).
--   2 · plt_fn_quadro_setor — a etapa desativada COM peça dentro continua no
--       quadro (coluna e lista de etapas, com ativa = false; a tela mostra o
--       aviso e não aceita soltar nela). Recriada da vigente (20261111010000).
--   3 · plt_fn_card_janela — a etapa vem com "ativa" (a janela mostra o aviso).
--       Recriada da vigente (20261208100000).
--   4 · A etapa "ENTREGUE" de LIMPEZA E EMBALAGEM é desativada (update de UMA
--       linha de configuração — autorizado pelo dono em 10/12/2026, no pedido
--       desta demanda). Nenhuma peça é movida; a história continua legível.
-- ============================================================================
set local lock_timeout = '5s';

-- ----------------------------------------------------------------------------
-- 1 · A trava: ninguém chega numa etapa desativada
-- ----------------------------------------------------------------------------
create or replace function plt_privado.fn_validar_etapa_ativa()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.etapa_destino_id is null
     or new.tipo not in ('card_criado', 'movimentacao_etapa', 'movimentacao_setor') then
    return new;
  end if;
  if exists (select 1 from public.plt_etapas e where e.id = new.etapa_destino_id and e.ativa) then
    return new;
  end if;
  -- a peça que JÁ está na etapa desativada não muda de lugar (nada a recusar)
  if exists (select 1 from public.plt_cards c
              where c.id = new.card_id and c.etapa_atual_id = new.etapa_destino_id) then
    return new;
  end if;
  raise exception 'Esta etapa foi desativada em Configurações: escolha outra etapa do setor.'
    using errcode = 'check_violation';
end;
$$;
comment on function plt_privado.fn_validar_etapa_ativa() is
  'SESSAO-79 (frente 2): a trava única — nenhum fato de chegada (card_criado, movimentacao_etapa, movimentacao_setor) leva a peça para uma etapa desativada, venha de onde vier (tela, tablet, automação, API). A peça que já está nela não muda de lugar.';
revoke all on function plt_privado.fn_validar_etapa_ativa() from public, anon, authenticated;

drop trigger if exists plt_eventos_validar_etapa_ativa on public.plt_eventos;
-- o nome vem DEPOIS de plt_eventos_resolver_etapa_fila (os BEFORE rodam em ordem
-- alfabética): a fila que o banco completa já é ativa
create trigger plt_eventos_validar_etapa_ativa
  before insert on public.plt_eventos
  for each row execute function plt_privado.fn_validar_etapa_ativa();

-- ----------------------------------------------------------------------------
-- 2 · O quadro mostra a etapa desativada que ainda tem peça
-- ----------------------------------------------------------------------------
-- (recriada da vigente em 20261111010000_plt_sessao48_base.sql)
CREATE OR REPLACE FUNCTION public.plt_fn_quadro_setor(p_setor_id bigint, p_por_coluna integer DEFAULT 10, p_ordem text DEFAULT NULL::text, p_filtro text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_n       integer := least(greatest(coalesce(p_por_coluna, 10), 1), 50);
  v_ordem   text := plt_privado.fn_ordem_do_quadro(p_ordem);
  v_colunas jsonb := '[]'::jsonb;
  v_ids     bigint[] := '{}';
  v_pagina  bigint[];
  v_total   integer;
  r         record;
  v_so      bigint[];
begin
  if not plt_privado.fn_pode_ver_quadro(p_setor_id) then
    raise exception 'Você não vê o quadro deste setor.' using errcode = 'insufficient_privilege';
  end if;
  -- SESSAO-40 (D-187): os cards do setor que batem com o filtro — UMA vez
  -- (nulo = sem filtro; vazio = nada bate)
  v_so := plt_privado.fn_quadro_filtrados(p_setor_id, p_filtro);

  for r in
    select null::bigint as etapa_id, -1 as ordem, 0::bigint as id
    union all
    select e.id, e.ordem, e.id from public.plt_etapas e where e.setor_id = p_setor_id and (e.ativa
             -- SESSAO-79: a etapa desativada com peça dentro continua no quadro (a peça não some)
             or exists (select 1 from public.plt_cards c
                         where c.setor_atual_id = p_setor_id and c.etapa_atual_id = e.id
                           and c.arquivado_em is null and c.tipo in ('unidade', 'avulso')))
    order by 2, 3
  loop
    v_pagina := plt_privado.fn_quadro_pagina(p_setor_id, r.etapa_id, null, null, v_n, v_ordem, v_so);
    v_total := plt_privado.fn_quadro_total(p_setor_id, r.etapa_id, v_so);
    v_colunas := v_colunas || jsonb_build_array(jsonb_build_object(
                   'etapa_id', r.etapa_id, 'total', v_total, 'cards', plt_privado.fn_quadro_cards(v_pagina)));
    v_ids := v_ids || v_pagina;
  end loop;

  return jsonb_build_object(
    'setor_id', p_setor_id,
    'por_coluna', v_n,
    'ordem', v_ordem,
    -- SESSAO-40 (D-187): o filtro que valeu (nulo = o quadro inteiro)
    'filtro', (select case when x.ativo then coalesce(x.numero, x.nome) end
                 from plt_privado.fn_filtro_do_quadro(p_filtro) x),
    'etapas', coalesce((
      select jsonb_agg(jsonb_build_object('id', e.id, 'setor_id', e.setor_id, 'nome', e.nome, 'ordem', e.ordem,
                                          'eh_fila', e.eh_fila, 'eh_danificado', e.eh_danificado, 'ativa', e.ativa,
                                          'setor_destino_id', e.setor_destino_id, 'conclui_producao', e.conclui_producao,
                                          'pede_motivo', e.pede_motivo)
                       -- SESSAO-48: a etapa que cancela a fabricação (só quando cancela — E-237)
                       || case when e.cancela_fabricacao
                               then jsonb_build_object('cancela_fabricacao', true, 'cancela_motivo', e.cancela_motivo,
                                                       'cancela_dias', e.cancela_dias)
                               else '{}'::jsonb end
                       order by e.ordem, e.id)
        from public.plt_etapas e where e.setor_id = p_setor_id and (e.ativa
             -- SESSAO-79: a etapa desativada com peça dentro continua no quadro (a peça não some)
             or exists (select 1 from public.plt_cards c
                         where c.setor_atual_id = p_setor_id and c.etapa_atual_id = e.id
                           and c.arquivado_em is null and c.tipo in ('unidade', 'avulso')))), '[]'::jsonb),
    'colunas', v_colunas,
    'etiquetas', coalesce((select jsonb_agg(jsonb_build_object('id', t.id, 'nome', t.nome, 'cor', t.cor,
                                                               'arquivada_em', t.arquivada_em) order by t.nome)
                             from public.plt_etiquetas t), '[]'::jsonb),
    'campos', coalesce((select jsonb_agg(jsonb_build_object('id', f.id, 'nome', f.nome, 'tipo', f.tipo, 'opcoes', f.opcoes,
                                                            'em_pecas', f.em_pecas, 'em_pedidos', f.em_pedidos,
                                                            'em_avulsos', f.em_avulsos, 'arquivado_em', f.arquivado_em)
                                         order by f.nome)
                          from public.plt_campos f), '[]'::jsonb),
    'presencas', coalesce((
      select jsonb_agg(jsonb_build_object(
               'usuario_id', u.id, 'nome', u.nome, 'foto', u.foto_caminho,
               'estado', ef.estado, 'desde', s.inicio, 'carencia', s.carencia)
             order by u.nome)
        from public.plt_presenca_segmentos s
        join public.plt_usuarios u on u.id = s.usuario_id
        cross join lateral (select plt_privado.fn_presenca_estado_efetivo(s.estado, s.carencia, s.inicio, now()) as estado) ef
       where s.fim is null and s.setor_id = p_setor_id and ef.estado is not null), '[]'::jsonb),
    -- SESSAO-41 · ajuste (D-198): os cards esquecidos do setor (a pergunta
    -- "ainda tem alguém?" no tablet) — pelo índice parcial, mesmo fora da 1ª página
    'esquecidos', coalesce((
      select jsonb_agg(jsonb_build_object(
               'card_id', c.id,
               'nome', coalesce(nullif(btrim(c.titulo), ''), nullif(btrim(c.item_descricao), ''), 'Card ' || c.id),
               'pedido', p.numero, 'aviso_em', c.esquecido_aviso_em,
               'executor_id', c.executor_atual_id, 'executor', u.nome)
             order by c.esquecido_aviso_em, c.id)
        from public.plt_cards c
        left join public.pedidos p on p.id = c.pedido_id
        left join public.plt_usuarios u on u.id = c.executor_atual_id
       where c.setor_atual_id = p_setor_id and c.esquecido_aviso_em is not null), '[]'::jsonb)
  ) || plt_privado.fn_quadro_junto(v_ids);
end;
$function$;

-- ----------------------------------------------------------------------------
-- 3 · A janela do card sabe se a etapa está ativa
-- ----------------------------------------------------------------------------
-- (recriada da vigente em 20261208100000_plt_capa_dos_cards.sql)
CREATE OR REPLACE FUNCTION public.plt_fn_card_janela(p_card_id bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_card     public.plt_cards%rowtype;
  v_editar   boolean;
  v_pessoas  uuid[];
  v_eu       uuid := plt_privado.fn_usuario_atual();
  v_admin    boolean := plt_privado.fn_eh_admin();
  v_pcp      boolean := plt_privado.fn_pode_ver_expedicao();
  v_ids      bigint[];
  v_feitos   bigint[];
  v_planeja  boolean;
  v_setores  jsonb;
  v_pedido   public.pedidos%rowtype;
  v_prio     record;
begin
  select * into v_card from public.plt_cards where id = p_card_id;
  if not found then
    raise exception 'Card % não existe.', p_card_id using errcode = 'no_data_found';
  end if;
  if not plt_privado.fn_pode_anexar(p_card_id) then
    raise exception 'Você não vê este card.' using errcode = 'insufficient_privilege';
  end if;
  v_editar := plt_privado.fn_pode_editar_card(p_card_id);
  select * into v_pedido from public.pedidos where id = v_card.pedido_id;
  select v.prioridade, v.prioridade_herdada into v_prio from plt_privado.vw_card_ordem v where v.id = p_card_id;

  -- Os cards cuja história conta: o próprio; no card do pedido, as peças dele;
  -- na reposição, as peças que ela gerou.
  v_ids := case v_card.tipo
             when 'pedido' then coalesce((select array_agg(u.id) from public.plt_cards u
                                           where u.pedido_id = v_card.pedido_id and u.tipo = 'unidade'), '{}')
             when 'reposicao' then coalesce((select array_agg(u.id) from public.plt_cards u
                                              where u.card_pai_id = v_card.id and u.tipo = 'unidade'), '{}')
             else array[v_card.id]
           end;
  v_feitos := case when v_card.tipo in ('unidade', 'avulso') then plt_privado.fn_setores_executados(p_card_id) else '{}' end;
  -- Definir o responsável dos próximos setores (D-152): admin, PCP/logística,
  -- o líder do setor do card (o líder do setor escolhido também — linha a linha).
  v_planeja := v_card.tipo in ('unidade', 'avulso') and v_card.arquivado_em is null and v_eu is not null;

  with fatos as (
    select coalesce(e.setor_origem_id, e.setor_destino_id) as setor_id, e.tipo, e.usuario_id, min(e.ocorrido_em) as primeiro
      from public.plt_eventos e
     where e.card_id = any (v_ids)
       and e.tipo in ('execucao_iniciada', 'auxilio_iniciado')
       and e.usuario_id is not null
       and not exists (select 1 from public.plt_eventos x where x.tipo = 'estorno' and x.evento_referencia_id = e.id)
     group by 1, 2, 3
  )
  select coalesce(jsonb_agg(jsonb_build_object(
           'setor_id', s.id, 'setor_nome', s.nome, 'ordem', s.ordem,
           'executaram', coalesce((select jsonb_agg(f.usuario_id order by f.primeiro)
                                     from fatos f where f.setor_id = s.id and f.tipo = 'execucao_iniciada'), '[]'::jsonb),
           'auxiliaram', coalesce((select jsonb_agg(f.usuario_id order by f.primeiro)
                                     from fatos f where f.setor_id = s.id and f.tipo = 'auxilio_iniciado'
                                      and not exists (select 1 from fatos g where g.setor_id = s.id and g.tipo = 'execucao_iniciada'
                                                       and g.usuario_id = f.usuario_id)), '[]'::jsonb),
           'planejados', coalesce(v_card.responsaveis_setor -> s.id::text, '[]'::jsonb),
           'executado', exists (select 1 from fatos f where f.setor_id = s.id),
           'atual', s.id = v_card.setor_atual_id,
           'pode_planejar', v_planeja and not (s.id = any (v_feitos))
                            and (v_admin or v_pcp
                                 or (v_card.setor_atual_id is not null and plt_privado.fn_eh_lider_de(v_card.setor_atual_id))
                                 or plt_privado.fn_eh_lider_de(s.id))
         ) order by s.ordem, s.id), '[]'::jsonb)
    into v_setores
    from public.plt_setores s
   where s.ativo and s.papel_no_fluxo = 'producao';

  v_pessoas := array_remove(v_card.responsaveis || v_card.criado_por_id || v_card.executor_atual_id, null)
               || v_card.auxiliares
               || coalesce((select array_agg(distinct x::uuid)
                              from jsonb_array_elements(v_setores) s
                              cross join lateral jsonb_array_elements_text((s -> 'executaram') || (s -> 'auxiliaram') || (s -> 'planejados')) as t(x)),
                           '{}');

  return jsonb_build_object(
    'card', plt_privado.fn_quadro_cards(array[p_card_id]) -> 0,
    'arquivado_em', v_card.arquivado_em,
    'criado_em', v_card.criado_em,
    'setor', (select jsonb_build_object('id', s.id, 'nome', s.nome, 'codigo', s.codigo, 'papel_no_fluxo', s.papel_no_fluxo)
                from public.plt_setores s where s.id = v_card.setor_atual_id),
    -- SESSAO-79: + ativa (a etapa desativada mostra o aviso "mova a peça para a etapa certa")
    'etapa', (select jsonb_build_object('id', e.id, 'nome', e.nome, 'eh_fila', e.eh_fila, 'ativa', e.ativa)
                from public.plt_etapas e where e.id = v_card.etapa_atual_id),
    'execucao', (select jsonb_build_object('usuario_id', v.usuario_inicio_id, 'iniciou_em', v.iniciou_em)
                   from public.plt_vw_execucoes v where v.card_id = p_card_id and v.em_andamento
                  order by v.iniciou_em desc limit 1),
    -- SESSAO-42: o tempo do móvel no setor pelo cálculo único
    'tempo', plt_privado.fn_tempo_card_vivo(p_card_id),
    'auxilios', coalesce((
      select jsonb_agg(jsonb_build_object('usuario_id', a.usuario_id, 'iniciado_em', a.iniciado_em,
                                          'pausado_em', a.pausado_em, 'pausa_motivo', a.pausa_motivo,
                                          'segundos', a.segundos, 'ultimo_inicio', a.ultimo_inicio)
             order by a.iniciado_em)
        from public.plt_auxilios a
       where a.card_id = p_card_id and a.encerrado_em is null), '[]'::jsonb),
    'pessoas', coalesce((select jsonb_object_agg(u.id, jsonb_build_object('nome', u.nome, 'foto', u.foto_caminho))
                           from public.plt_usuarios u where u.id = any (v_pessoas)), '{}'::jsonb),
    'pedido', case when v_pedido.id is null then null else
                jsonb_build_object('pedido_id', v_pedido.id, 'numero', v_pedido.numero,
                                   'cliente_nome', coalesce((select cl.nome from public.clientes cl where cl.id = v_pedido.cliente_id), ''),
                                   'situacao', v_pedido.situacao, 'data_prevista', plt_privado.fn_data_entrega(v_pedido.id, v_pedido.data_prevista),
                                   'data_pedido', v_pedido.data_pedido)
                -- SESSAO-38 (D-167): a entrada no PCP, a liberação e o stand-by — o
                -- "Tempo útil em PCP" do histórico
                || plt_privado.fn_pcp_tempo_do_pedido(v_pedido.id) end,
    -- SESSAO-38 (D-150): o prazo — do pedido no Tiny (início = a data do
    -- pedido, vencimento = a data de entrega do vendedor) ou, sem pedido, o
    -- digitado no card.
    'prazo', case when v_pedido.id is not null
                  then jsonb_build_object('inicio', v_pedido.data_pedido, 'vencimento', plt_privado.fn_data_entrega(v_pedido.id, v_pedido.data_prevista), 'do_pedido', true)
                  else jsonb_build_object('inicio', v_card.inicio_em, 'vencimento', v_card.vence_em, 'do_pedido', false) end,
    'prioridade', jsonb_build_object('valor', coalesce(v_prio.prioridade, 'comum'),
                                     'do_pedido', coalesce(v_prio.prioridade_herdada, false) and v_card.pedido_id is not null,
                                     'da_reposicao', coalesce(v_prio.prioridade_herdada, false) and v_card.pedido_id is null),
    'responsaveis_por_setor', v_setores,
    'campos', coalesce((
      select jsonb_agg(jsonb_build_object('id', f.id, 'nome', f.nome, 'tipo', f.tipo, 'opcoes', f.opcoes,
                                          'em_pecas', f.em_pecas, 'em_pedidos', f.em_pedidos, 'em_avulsos', f.em_avulsos,
                                          'arquivado_em', f.arquivado_em,
                                          'valor', (select vv.valor from public.plt_campos_valores vv
                                                     where vv.campo_id = f.id
                                                       and ((v_card.tipo = 'pedido' and vv.pedido_id = v_card.pedido_id)
                                                            or (v_card.tipo <> 'pedido' and vv.card_id = v_card.id))))
                       order by f.nome)
        from public.plt_campos f
       where f.arquivado_em is null
         and case v_card.tipo when 'avulso' then f.em_avulsos
                              when 'pedido' then f.em_pedidos
                              else f.em_pecas end), '[]'::jsonb),
    'etiquetas', coalesce((select jsonb_agg(jsonb_build_object('id', t.id, 'nome', t.nome, 'cor', t.cor,
                                                               'arquivada_em', t.arquivada_em) order by t.nome)
                             from public.plt_etiquetas t), '[]'::jsonb),
    -- SESSAO-73: os anexos do card já vêm na abertura (os 30 mais recentes, com
    -- as miniaturas) e o total; a capa vem dentro de 'card'
    'anexos', coalesce((select jsonb_agg(to_jsonb(a) order by a.enviado_em desc, a.id desc)
                          from plt_privado.fn_anexos_do_card(p_card_id, false, 30) a), '[]'::jsonb),
    'anexos_total', (select count(*) from public.plt_anexos a where a.card_id = p_card_id and a.removido_em is null),
    'permissoes', jsonb_build_object(
      'editar', v_editar and v_card.arquivado_em is null,
      'editar_nome', v_editar and v_card.tipo = 'avulso' and v_card.arquivado_em is null,
      'concluir', v_card.tipo = 'avulso' and v_card.arquivado_em is null
                  and (v_editar or v_card.setor_atual_id in (select plt_privado.fn_setores_do_usuario())
                       or v_admin),
      'anexar', v_card.arquivado_em is null,
      'ver_removidos', v_admin,
      'pausar', v_card.executor_atual_id is not null and v_card.pausado_em is null and v_card.arquivado_em is null
                and (v_card.executor_atual_id = v_eu or v_admin
                     or v_eu = any (v_card.auxiliares)
                     or (v_card.setor_atual_id is not null and plt_privado.fn_eh_lider_de(v_card.setor_atual_id))),
      'retomar', v_card.pausado_em is not null and v_card.arquivado_em is null
                 and (v_card.executor_atual_id = v_eu or v_admin
                      or (v_card.setor_atual_id is not null and plt_privado.fn_eh_lider_de(v_card.setor_atual_id))),
      'auxiliar', v_card.executor_atual_id is not null and v_card.arquivado_em is null
                  and v_card.concluido_em is null,
      'sair_auxilio', v_eu = any (v_card.auxiliares),
      -- SESSAO-38 (D-151): mudar a prioridade (na peça, muda a do pedido)
      'priorizar', v_card.arquivado_em is null and plt_privado.fn_pode_priorizar(p_card_id)
                   and (v_card.tipo <> 'unidade' or v_card.pedido_id is not null or v_card.card_pai_id is not null),
      -- as datas do card de pedido vêm do Tiny: não se editam aqui
      'editar_datas', v_editar and v_card.arquivado_em is null and v_pedido.id is null)
  );
end;
$function$;

-- ----------------------------------------------------------------------------
-- 4 · A etapa "ENTREGUE" de LIMPEZA E EMBALAGEM sai de uso (autorizado pelo dono
--     em 10/12/2026). Só a que NÃO conclui a produção; reaplicar não muda nada.
-- ----------------------------------------------------------------------------
update public.plt_etapas e
   set ativa = false
  from public.plt_setores s
 where s.id = e.setor_id
   and plt_privado.fn_nome_comparavel(s.nome) = 'limpezaeembalagem'
   and plt_privado.fn_nome_comparavel(e.nome) = 'entregue'
   and not e.conclui_producao
   and e.ativa;
