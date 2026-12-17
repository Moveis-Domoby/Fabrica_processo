-- ============================================================================
-- PLATAFORMA DE PRODUÇÃO DOMOBY · SESSAO-59 · TROCAR PEÇAS ENTRE PEDIDOS (01/12/2026)
--
-- O pedido do suporte (30/11): "os pedidos poderiam ser liberados sem
-- necessariamente terem que voltar ao PCP — poderia ser trocado dentro de
-- limpeza, corte, montagem etc." O dono (01/12): troca-se o PEDIDO DONO de duas
-- peças iguais — o urgente fica com a mais adiantada, o outro com a que estava
-- com ele, exatamente onde ela está. NADA muda além do dono de cada peça.
--
-- O que entra (nenhuma tabela nova — D-47; nada da integração):
--   1 · o fato `peca_trocada` (um em CADA peça), com o validador (só nasce pela
--       porta) e a projeção irmã da do `peca_vinculada` (D-201): pedido, card do
--       pedido, item, k/n, código e descrição. Setor, etapa, fila, execução,
--       pessoa, pausa, tempos, qualidade, etiquetas, anexos, mensagens e
--       história ficam com a peça física;
--   2 · a conta do "liberado completo" (fn_recalcular_liberacao) conhece a peça
--       que chegou por troca (o instante em que passou a ser do pedido);
--   3 · a regra única (fn_troca_peca · fn_troca_par · fn_troca_avaliar): a tela
--       e o gesto usam a mesma — nunca lança erro, devolve o motivo;
--   4 · as portas: plt_fn_troca_avaliar (leitura, uma requisição por janela) e
--       plt_fn_trocar_pecas (escrita idempotente, trava em ordem fixa);
--   5 · a janela "Liberar peça" (plt_fn_liberar_peca_destino) passa a trazer a
--       oferta da troca quando o destino já tem o móvel em produção — o caminho
--       com a vaga ainda no PCP NÃO muda;
--   6 · o aviso novo no catálogo (Configurações → Avisos).
--
-- O índice único da vaga (plt_cards_unidade_vaga_uq — não adiável): a projeção
-- do 1º fato tira a OUTRA peça do caminho por um instante (k negativo, dentro da
-- mesma transação, sem fato nenhum); o 2º fato a põe na vaga nova. Nenhum fato
-- diz o que não aconteceu (nada de "a peça ficou sem pedido").
--
-- Recriadas POR EXTRAÇÃO da versão vigente nas migrations (E-24/A-97):
--   fn_recalcular_liberacao (20261111010000) · plt_fn_liberar_peca_destino
--   (20261105010000) · fn_avisos_catalogo (20261124120000). O check dos tipos de
--   plt_eventos parte da 20261116010000 (o validate muda para cá — E-19).
-- ============================================================================
set local lock_timeout = '5s';

-- ----------------------------------------------------------------------------
-- 1 · O tipo do fato (lista da 20261116010000 + 'peca_trocada'; validado AQUI)
-- ----------------------------------------------------------------------------
alter table public.plt_eventos drop constraint if exists plt_eventos_tipo_check;
alter table public.plt_eventos add constraint plt_eventos_tipo_check check (tipo = any (array[
  'card_criado', 'movimentacao_setor', 'movimentacao_etapa', 'execucao_iniciada', 'execucao_finalizada',
  'execucao_pausada', 'execucao_retomada', 'qualidade_marcada', 'qualidade_parecer', 'divergencia_registrada',
  'notificacao_enviada', 'delegacao', 'estorno', 'pedido_atualizado', 'pedido_cancelado', 'card_arquivado',
  'pedido_entregue', 'pedido_lancado_rotas', 'unidade_desvinculada', 'peca_alocada', 'peca_reservada',
  'peca_reserva_desfeita', 'estoque_reserva_avaliada', 'etiqueta_adicionada', 'etiqueta_removida',
  'card_desarquivado', 'entrega_desfeita', 'entrega_nao_realizada', 'pedido_devolvido', 'comentario_adicionado',
  'anexo_adicionado', 'devolucao_decidida', 'ajuste_aberto', 'ajuste_concluido', 'avulso_concluido',
  'card_editado', 'responsavel_adicionado', 'responsavel_removido', 'anexo_removido', 'comentario_editado',
  'comentario_apagado', 'auxilio_iniciado', 'auxilio_pausado', 'auxilio_retomado', 'auxilio_encerrado',
  'prioridade_definida', 'responsavel_setor_definido', 'pedido_standby_entrou', 'pedido_standby_saiu',
  'data_entrega_alterada', 'peca_vinculada', 'tempo_decisao', 'pedido_itens_alterados',
  'pedido_volta_pcp', 'pedido_volta_pcp_fim', 'entrega_dia_corrigido',
  'fabricacao_cancelada', 'fabricacao_retomada', 'pcp_aviso_resolvido', 'pedido_removido_pcp',
  'pedido_devolvido_pcp', 'destino_pendente', 'destino_decidido',
  'pedido_excluido_tiny', 'pedido_reencontrado_tiny', 'pedido_cancelado_plataforma', 'card_oculto',
  'endereco_entrega_alterado', 'endereco_entrega_restaurado', 'endereco_entrega_tiny_confirmado',
  'endereco_entrega_tiny_substituido',
  'peca_retirada_entrega_parcial', 'peca_volta_entrega_parcial', 'entrega_parcial_decisao_revogada',
  'card_voltou_pcp', 'peca_reaproveitada_pcp',
  -- SESSAO-59: a peça trocou de pedido com outra peça igual (um fato em cada uma)
  'peca_trocada'
]::text[])) not valid;
-- ↪️ SESSAO-73: o validate mudou para a 20261208100000 (E-19 — só a última que recria valida)

-- ----------------------------------------------------------------------------
-- 2 · O fato só nasce pela porta (a maquinaria liga a marca — o padrão da casa)
-- ----------------------------------------------------------------------------
create or replace function plt_privado.fn_validar_peca_trocada()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_tipo text;
begin
  if coalesce(current_setting('plt.troca_maquinaria', true), '') <> 'on' then
    raise exception 'A troca de peças entre pedidos é feita pela janela "Trocar com peça de outro pedido" — não se grava direto.'
      using errcode = 'check_violation';
  end if;
  select c.tipo into v_tipo from public.plt_cards c where c.id = new.card_id;
  if v_tipo is distinct from 'unidade' then
    raise exception 'Só a peça de pedido troca de pedido.' using errcode = 'check_violation';
  end if;
  if new.usuario_id is null then
    raise exception 'A troca é gesto de pessoa — é preciso dizer quem trocou.' using errcode = 'check_violation';
  end if;
  if nullif(new.dados ->> 'pedido_id', '') is null or nullif(new.dados ->> 'pedido_anterior_id', '') is null
     or nullif(new.dados ->> 'outra_peca_id', '') is null or nullif(new.dados ->> 'indice_unidade', '') is null
     or nullif(new.dados ->> 'total_unidades', '') is null then
    raise exception 'O registro da troca precisa do pedido de antes e de depois, do k/n e da outra peça.'
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;
comment on function plt_privado.fn_validar_peca_trocada() is
  'SESSAO-59: o fato peca_trocada só nasce pela porta da troca (marca plt.troca_maquinaria), na peça, com quem trocou, o pedido de antes e de depois, o k/n e a outra peça.';
revoke all on function plt_privado.fn_validar_peca_trocada() from public, anon, authenticated;

drop trigger if exists plt_eventos_validar_peca_trocada on public.plt_eventos;
create trigger plt_eventos_validar_peca_trocada
  before insert on public.plt_eventos
  for each row
  when (new.tipo = 'peca_trocada')
  execute function plt_privado.fn_validar_peca_trocada();

-- ----------------------------------------------------------------------------
-- 3 · A projeção (irmã da do peca_vinculada — D-201): só o vínculo muda
-- ----------------------------------------------------------------------------
create or replace function plt_privado.fn_projetar_peca_trocada()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_outra  bigint  := nullif(new.dados ->> 'outra_peca_id', '')::bigint;
  v_antes  bigint  := nullif(new.dados ->> 'pedido_anterior_id', '')::bigint;
  v_depois bigint  := nullif(new.dados ->> 'pedido_id', '')::bigint;
  v_seq    integer := nullif(new.dados ->> 'item_seq', '')::int;
  v_k      integer := (new.dados ->> 'indice_unidade')::int;
  v_cod    text    := new.dados ->> 'item_codigo';
  v_desc   text    := new.dados ->> 'item_descricao';
begin
  -- A vaga para onde esta peça vai ainda é da outra (o índice único da vaga não
  -- é adiável): a outra sai do caminho por um instante — k negativo, na mesma
  -- transação, sem fato nenhum. O fato dela, logo a seguir, a põe na vaga nova.
  update public.plt_cards o
     set indice_unidade = -abs(o.indice_unidade)
   where o.id = v_outra and o.tipo = 'unidade'
     and o.pedido_id = v_depois
     and o.item_seq is not distinct from v_seq
     and o.indice_unidade = v_k
     and coalesce(o.item_codigo, '') = coalesce(v_cod, '')
     and coalesce(o.item_descricao, '') = coalesce(v_desc, '');

  update public.plt_cards
     set pedido_id      = v_depois,
         card_pai_id    = coalesce(nullif(new.dados ->> 'card_pai_id', '')::bigint, card_pai_id),
         item_seq       = v_seq,
         indice_unidade = v_k,
         total_unidades = (new.dados ->> 'total_unidades')::int,
         item_codigo    = v_cod,
         item_descricao = v_desc
   where id = new.card_id and tipo = 'unidade';

  -- a conta do "liberado completo" dos dois pedidos, quando o par fechou (a
  -- outra peça já não está fora do caminho) — uma vez só, com o estado final
  if not exists (select 1 from public.plt_cards o where o.id = v_outra and o.indice_unidade < 0) then
    if v_antes is not null and v_antes is distinct from v_depois then
      perform plt_privado.fn_recalcular_liberacao(v_antes);
    end if;
    if v_depois is not null then
      perform plt_privado.fn_recalcular_liberacao(v_depois);
    end if;
  end if;
  return null;
end;
$$;
comment on function plt_privado.fn_projetar_peca_trocada() is
  'SESSAO-59: projeção do fato peca_trocada — a peça passa a ser do outro pedido (pedido, pai, item, k/n e o retrato do item vêm do fato); setor, etapa, execução, pessoa, tempos, qualidade, etiquetas e história não mudam. A outra peça sai do caminho do índice único por um instante (k negativo) até o fato dela. Recalcula o "liberado completo" dos dois pedidos quando o par fecha.';
revoke all on function plt_privado.fn_projetar_peca_trocada() from public, anon, authenticated;

drop trigger if exists plt_eventos_projetar_peca_trocada on public.plt_eventos;
create trigger plt_eventos_projetar_peca_trocada
  after insert on public.plt_eventos
  for each row
  when (new.tipo = 'peca_trocada')
  execute function plt_privado.fn_projetar_peca_trocada();

-- ----------------------------------------------------------------------------
-- 4 · A conta do "liberado completo" conhece a peça que chegou por troca
-- ----------------------------------------------------------------------------
-- (recriada da vigente em 20261111010000_plt_sessao48_base.sql — só o fato novo entra)
create or replace function plt_privado.fn_recalcular_liberacao(p_pedido_id bigint)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_total     integer;
  v_liberadas integer;
  v_quando    timestamptz;
begin
  -- SESSAO-44 (frente 3): a vaga coberta é a que tem a peça do mesmo produto —
  -- frete não é vaga (D-63) e peça de item que saiu não cobre nada.
  select count(*)::int, count(w.card_id)::int into v_total, v_liberadas
    from plt_privado.fn_vagas_pedido(p_pedido_id) w;

  if v_total > 0 and v_liberadas >= v_total then
    -- O instante da liberação da ÚLTIMA unidade (D-48: fim do tempo em PCP).
    -- D-201: a peça que veio da produção sem dono conta de quando passou a ser
    -- deste pedido. SESSAO-59: a que chegou por troca, também.
    select max(e.ocorrido_em) into v_quando
      from plt_privado.fn_vagas_pedido(p_pedido_id) w
      join public.plt_eventos e on e.card_id = w.card_id
     where e.tipo = 'card_criado'
        or (e.tipo in ('peca_vinculada', 'peca_trocada') and e.dados ->> 'pedido_id' = p_pedido_id::text);
  else
    v_quando := null;
  end if;

  update public.plt_cards
     set liberado_completo_em = v_quando,
         -- SESSAO-48: liberado por inteiro, o aviso da peça cancelada fecha
         pcp_aviso_em = case when v_quando is not null then null else pcp_aviso_em end
   where pedido_id = p_pedido_id and tipo = 'pedido'
     and liberado_completo_em is distinct from v_quando;
end;
$$;
revoke all on function plt_privado.fn_recalcular_liberacao(bigint) from public, anon, authenticated;

-- ----------------------------------------------------------------------------
-- 5 · A regra única da troca (a tela e o gesto usam a mesma; nunca lança erro)
-- ----------------------------------------------------------------------------
-- 5a · Uma peça: pode entrar numa troca? E o retrato dela para a janela.
-- "Adiantamento" (para dizer qual das duas está mais à frente): pronta (PEDIDOS
-- EM AGUARDO) > ordem do setor > ordem da etapa.
create or replace function plt_privado.fn_troca_peca(p_peca_id bigint)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_p      public.plt_cards%rowtype;
  v_s      public.plt_setores%rowtype;
  v_e      public.plt_etapas%rowtype;
  v_ped    public.pedidos%rowtype;
  v_pc     public.plt_cards%rowtype;
  v_exec   text;
  v_porque text;
  v_pronta boolean;
begin
  select * into v_p from public.plt_cards where id = p_peca_id;
  if v_p.id is null or v_p.tipo <> 'unidade' then
    return jsonb_build_object('ok', false, 'motivo', 'Peça não encontrada.');
  end if;
  select * into v_s from public.plt_setores where id = v_p.setor_atual_id;
  select * into v_e from public.plt_etapas where id = v_p.etapa_atual_id;
  select * into v_ped from public.pedidos where id = v_p.pedido_id;
  select * into v_pc from public.plt_cards where pedido_id = v_p.pedido_id and tipo = 'pedido';
  select u.nome into v_exec from public.plt_usuarios u where u.id = v_p.executor_atual_id;
  v_pronta := coalesce(v_s.codigo, '') = 'aguardo';

  v_porque := case
    when v_p.pedido_id is null
      then 'Esta peça não é de um pedido (peça de reposição de estoque entra pela liberação de unidades).'
    when v_p.arquivado_em is not null
      then 'Esta peça não está mais no quadro (entregue, usada noutro pedido ou arquivada).'
    when v_p.cancelada_em is not null or coalesce(v_e.cancela_fabricacao, false)
      then 'A fabricação desta peça foi cancelada.'
    when coalesce(v_e.eh_danificado, false) or coalesce(v_p.qualidade_atual, 'perfeito') = 'danificado'
      then 'Peça danificada não troca de pedido.'
    when v_p.retirada_parcial_em is not null
      then 'Esta peça saiu da produção numa entrega parcial.'
    when v_p.destino_pendente_em is not null
      then 'O pedido desta peça foi cancelado e ela espera a logística decidir o destino.'
    when v_p.ajuste_destino is not null
      then 'Peça de ajuste não troca de pedido — ela segue o ajuste.'
    when coalesce(v_s.codigo, '') = 'rotas'
      then 'A peça já está em ROTAS — não troca de pedido.'
    when coalesce(v_s.codigo, '') = 'estoque'
      then 'A peça está no ESTOQUE — não troca de pedido.'
    when not (coalesce(v_s.papel_no_fluxo, '') = 'producao' or v_pronta)
      then format('A peça está em %s — só troca de pedido a peça em produção ou em %s.',
                  coalesce(v_s.nome, 'outro lugar'),
                  coalesce((select s2.nome from public.plt_setores s2 where s2.codigo = 'aguardo'), 'PEDIDOS EM AGUARDO'))
    when v_pc.id is null
      then 'O pedido desta peça não está no PCP.'
    when v_pc.entrega_evento_id is not null or v_pc.arquivado_em is not null
         or plt_privado.fn_situacao_normalizada(v_ped.situacao) = 'entregue'
      then format('O pedido %s já foi entregue.', v_ped.numero)
    when plt_privado.fn_pedido_cancelado(v_p.pedido_id)
      then format('O pedido %s foi cancelado.', v_ped.numero)
  end;

  return jsonb_build_object(
    'ok', v_porque is null, 'motivo', v_porque,
    'peca_id', v_p.id, 'descricao', v_p.item_descricao,
    'indice', v_p.indice_unidade, 'total', v_p.total_unidades,
    'item_seq', v_p.item_seq, 'item_codigo', v_p.item_codigo,
    'card_pai_id', v_p.card_pai_id,
    'pai_reposicao', exists (select 1 from public.plt_cards r where r.id = v_p.card_pai_id and r.tipo = 'reposicao'),
    'chave', plt_privado.fn_chave_peca(plt_privado.fn_produto_do_item(v_p.item_codigo, v_p.item_descricao),
                                       v_p.item_codigo, v_p.item_descricao),
    'pedido_id', v_p.pedido_id, 'numero', v_ped.numero, 'card_pedido_id', v_pc.id,
    'situacao_tiny', v_ped.situacao,
    'tiny_adiantado', coalesce(plt_privado.fn_tiny_adiantou(v_ped.situacao), false),
    'entrega_prevista', case when v_ped.id is not null then plt_privado.fn_data_entrega(v_ped.id, v_ped.data_prevista) end,
    'programado_para', (select pr.data_entrega from public.plt_programacoes pr where pr.card_id = v_pc.id),
    'setor_id', v_s.id, 'setor', v_s.nome, 'etapa', v_e.nome,
    'onde', concat_ws(' · ', v_s.nome, v_e.nome),
    'executor', v_exec, 'pausado', v_p.pausado_em is not null,
    'pronta', v_pronta,
    'adiantamento', jsonb_build_array(case when v_pronta then 1 else 0 end,
                                      coalesce(v_s.ordem, 0), coalesce(v_e.ordem, 0)));
end;
$$;
comment on function plt_privado.fn_troca_peca(bigint) is
  'SESSAO-59: uma peça pode entrar numa troca de pedido? (peça de pedido vivo, em setor de produção ou em PEDIDOS EM AGUARDO; nunca ESTOQUE, ROTAS, decisão pós-devolução, cancelada, danificada, retirada por entrega parcial, de ajuste ou de pedido entregue/cancelado). Devolve {ok, motivo} e o retrato para a janela.';
revoke all on function plt_privado.fn_troca_peca(bigint) from public, anon, authenticated;

-- compara dois "adiantamentos" ([pronta, ordem do setor, ordem da etapa]): -1, 0, 1
create or replace function plt_privado.fn_troca_comparar(p_a jsonb, p_b jsonb)
returns integer
language sql
immutable
set search_path = public, pg_temp
as $$
  select case
    when (p_a ->> 0)::int <> (p_b ->> 0)::int then sign((p_a ->> 0)::int - (p_b ->> 0)::int)::int
    when (p_a ->> 1)::int <> (p_b ->> 1)::int then sign((p_a ->> 1)::int - (p_b ->> 1)::int)::int
    else sign((p_a ->> 2)::int - (p_b ->> 2)::int)::int
  end;
$$;
revoke all on function plt_privado.fn_troca_comparar(jsonb, jsonb) from public, anon, authenticated;

-- 5b · O par: estas duas peças podem trocar de pedido? (e o que a janela mostra)
create or replace function plt_privado.fn_troca_par(p_a jsonb, p_b jsonb)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_cmp    integer;
  v_menos  jsonb;    -- a peça menos adiantada (vai para o pedido da outra)
  v_quem   jsonb;    -- a peça cujo pedido ficaria com a menos adiantada
  v_tiny   jsonb := '[]'::jsonb;
begin
  if not coalesce((p_a ->> 'ok')::boolean, false) then
    return jsonb_build_object('ok', false, 'motivo', p_a ->> 'motivo');
  end if;
  if not coalesce((p_b ->> 'ok')::boolean, false) then
    return jsonb_build_object('ok', false, 'motivo', p_b ->> 'motivo');
  end if;
  if (p_a ->> 'peca_id') = (p_b ->> 'peca_id') or (p_a ->> 'pedido_id') = (p_b ->> 'pedido_id') then
    return jsonb_build_object('ok', false, 'motivo', 'As duas peças são do mesmo pedido.');
  end if;
  if (p_a ->> 'chave') is distinct from (p_b ->> 'chave') then
    return jsonb_build_object('ok', false, 'motivo', format(
      'Não é o mesmo móvel: a troca só vale entre peças do mesmo produto, cor e medidas (%s × %s).',
      coalesce(p_a ->> 'descricao', '?'), coalesce(p_b ->> 'descricao', '?')));
  end if;
  -- ⏳ provisória: duas prontas não adiantam nada a ninguém
  if (p_a ->> 'pronta')::boolean and (p_b ->> 'pronta')::boolean then
    return jsonb_build_object('ok', false, 'motivo',
      'As duas peças já estão prontas — trocar não adianta nenhum pedido. Use "Liberar peça" na Expedição se for o caso.');
  end if;
  v_cmp := plt_privado.fn_troca_comparar(p_a -> 'adiantamento', p_b -> 'adiantamento');
  if v_cmp > 0 then
    v_menos := p_b; v_quem := p_a;   -- o pedido de A ficaria com a de B (menos adiantada)
  elsif v_cmp < 0 then
    v_menos := p_a; v_quem := p_b;
  end if;
  -- ⏳ provisória: o pedido programado para a entrega não fica com a menos adiantada
  -- (a mesma régua do "Não lançar agora" da liberação de peça)
  if v_quem is not null and nullif(v_quem ->> 'programado_para', '') is not null then
    return jsonb_build_object('ok', false, 'motivo', format(
      'O pedido %s está programado para a entrega de %s: tire-o da programação antes.',
      v_quem ->> 'numero', to_char((v_quem ->> 'programado_para')::date, 'DD/MM')));
  end if;
  -- o pedido adiantado no Tiny que fica com a peça que NÃO está pronta: a janela
  -- mostra a situação real e oferece as mesmas saídas da liberação de peça
  if not (p_b ->> 'pronta')::boolean and (p_a ->> 'tiny_adiantado')::boolean then
    v_tiny := v_tiny || jsonb_build_array(jsonb_build_object('numero', (p_a ->> 'numero')::int,
                                                             'pedido_id', (p_a ->> 'pedido_id')::bigint,
                                                             'situacao', p_a ->> 'situacao_tiny'));
  end if;
  if not (p_a ->> 'pronta')::boolean and (p_b ->> 'tiny_adiantado')::boolean then
    v_tiny := v_tiny || jsonb_build_array(jsonb_build_object('numero', (p_b ->> 'numero')::int,
                                                             'pedido_id', (p_b ->> 'pedido_id')::bigint,
                                                             'situacao', p_b ->> 'situacao_tiny'));
  end if;
  return jsonb_build_object('ok', true, 'comparacao', v_cmp, 'tiny', v_tiny);
end;
$$;
comment on function plt_privado.fn_troca_par(jsonb, jsonb) is
  'SESSAO-59: a regra do par (os retratos de fn_troca_peca): pedidos diferentes, o mesmo móvel (fn_chave_peca), nunca as duas prontas, o pedido programado não fica com a menos adiantada; e quais pedidos adiantados no Tiny ficam com a peça que não está pronta.';
revoke all on function plt_privado.fn_troca_par(jsonb, jsonb) from public, anon, authenticated;

-- 5c · A janela: a peça de origem e, com o número, as peças do outro pedido que
-- podem trocar com ela (a menos adiantada primeiro — é a que mais adianta o
-- pedido de destino quando a de origem está pronta).
create or replace function plt_privado.fn_troca_avaliar(p_peca_id bigint, p_numero integer)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_a      jsonb;
  v_pb     public.pedidos%rowtype;
  v_b      public.plt_cards%rowtype;
  v_cli    text;
  v_cands  jsonb := '[]'::jsonb;
  v_motivo text;
  v_iguais integer := 0;
  r        record;
  v_pec    jsonb;
  v_par    jsonb;
begin
  v_a := plt_privado.fn_troca_peca(p_peca_id);
  if p_numero is null or not coalesce((v_a ->> 'ok')::boolean, false) then
    return jsonb_build_object('ok', coalesce((v_a ->> 'ok')::boolean, false), 'motivo', v_a ->> 'motivo',
                              'origem', v_a);
  end if;
  if p_numero = (v_a ->> 'numero')::int then
    return jsonb_build_object('ok', false, 'motivo', 'É o mesmo pedido da peça.', 'origem', v_a);
  end if;
  select p.* into v_pb
    from public.pedidos p
    join public.plt_cards c on c.pedido_id = p.id and c.tipo = 'pedido'
   where p.numero = p_numero
   order by (c.arquivado_em is null) desc, p.id desc
   limit 1;
  if v_pb.id is null then
    return jsonb_build_object('ok', false, 'origem', v_a, 'motivo',
      case when exists (select 1 from public.pedidos p where p.numero = p_numero)
           then format('O pedido %s ainda não chegou ao PCP.', p_numero)
           else format('Não achei o pedido %s.', p_numero) end);
  end if;
  select * into v_b from public.plt_cards where pedido_id = v_pb.id and tipo = 'pedido';
  if v_b.entrega_evento_id is not null or v_b.arquivado_em is not null
     or plt_privado.fn_situacao_normalizada(v_pb.situacao) = 'entregue' then
    return jsonb_build_object('ok', false, 'origem', v_a, 'motivo', format('O pedido %s já foi entregue.', p_numero));
  end if;
  if plt_privado.fn_pedido_cancelado(v_pb.id) then
    return jsonb_build_object('ok', false, 'origem', v_a, 'motivo', format('O pedido %s foi cancelado.', p_numero));
  end if;
  select coalesce(c.nome, '') into v_cli from public.clientes c where c.id = v_pb.cliente_id;

  -- as peças vivas do outro pedido com o mesmo móvel (o índice da vaga: pedido_id)
  for r in
    select u.id
      from public.plt_cards u
     where u.pedido_id = v_pb.id and u.tipo = 'unidade' and u.arquivado_em is null
       and plt_privado.fn_chave_peca(plt_privado.fn_produto_do_item(u.item_codigo, u.item_descricao),
                                     u.item_codigo, u.item_descricao) = v_a ->> 'chave'
     order by u.item_seq, u.indice_unidade, u.id
  loop
    v_iguais := v_iguais + 1;
    v_pec := plt_privado.fn_troca_peca(r.id);
    v_par := plt_privado.fn_troca_par(v_a, v_pec);
    if coalesce((v_par ->> 'ok')::boolean, false) then
      v_cands := v_cands || jsonb_build_array(v_pec || jsonb_build_object('tiny', v_par -> 'tiny',
                                                                         'comparacao', (v_par ->> 'comparacao')::int));
    elsif v_motivo is null then
      v_motivo := v_par ->> 'motivo';
    end if;
  end loop;

  -- a menos adiantada primeiro (⏳ provisória: a que vem marcada na janela de liberar peça)
  select coalesce(jsonb_agg(c order by (c -> 'adiantamento' ->> 0)::int, (c -> 'adiantamento' ->> 1)::int,
                                       (c -> 'adiantamento' ->> 2)::int, (c ->> 'peca_id')::bigint), '[]'::jsonb)
    into v_cands
    from jsonb_array_elements(v_cands) c;

  if jsonb_array_length(v_cands) = 0 then
    v_motivo := coalesce(v_motivo, case when v_iguais = 0 then format(
      'O pedido %s não tem esse móvel (o mesmo produto, cor e medidas) em produção.', p_numero) end,
      format('Nenhuma peça desse móvel no pedido %s pode trocar agora.', p_numero));
  end if;
  return jsonb_build_object(
    'ok', jsonb_array_length(v_cands) > 0,
    'motivo', case when jsonb_array_length(v_cands) = 0 then v_motivo end,
    'origem', v_a,
    'destino', jsonb_build_object('numero', v_pb.numero, 'pedido_id', v_pb.id, 'card_pedido_id', v_b.id,
                                  'cliente', coalesce(v_cli, ''), 'situacao_tiny', v_pb.situacao,
                                  'entrega_prevista', plt_privado.fn_data_entrega(v_pb.id, v_pb.data_prevista)),
    'candidatas', v_cands);
end;
$$;
comment on function plt_privado.fn_troca_avaliar(bigint, integer) is
  'SESSAO-59: a regra única da janela da troca — sem número, a peça de origem e se ela pode trocar; com o número, o outro pedido e as peças dele (mesmo móvel) que podem trocar com ela, a menos adiantada primeiro, ou o motivo em língua de gente.';
revoke all on function plt_privado.fn_troca_avaliar(bigint, integer) from public, anon, authenticated;

-- ----------------------------------------------------------------------------
-- 6 · A porta de leitura (uma requisição quando o pedido é encontrado)
-- ----------------------------------------------------------------------------
create or replace function public.plt_fn_troca_avaliar(p_peca_id bigint, p_numero integer default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
begin
  -- ⏳ provisória: a mesma régua do "Liberar peça" (logística, PCP e admin)
  if plt_privado.fn_usuario_atual() is null or not plt_privado.fn_pode_ver_expedicao() then
    raise exception 'Trocar peça entre pedidos é gesto da logística, do PCP ou de admin.'
      using errcode = 'insufficient_privilege';
  end if;
  return plt_privado.fn_troca_avaliar(p_peca_id, p_numero);
end;
$$;
comment on function public.plt_fn_troca_avaliar(bigint, integer) is
  'SESSAO-59: a janela "Trocar peça do pedido N" (só leitura) — sem número, a peça e se pode trocar; com o número, as peças do outro pedido que podem trocar com ela ou o motivo.';
revoke all on function public.plt_fn_troca_avaliar(bigint, integer) from public, anon;
grant execute on function public.plt_fn_troca_avaliar(bigint, integer) to authenticated;

-- ----------------------------------------------------------------------------
-- 7 · A porta de escrita: uma transação, idempotente, trava em ordem fixa
-- ----------------------------------------------------------------------------
create or replace function public.plt_fn_trocar_pecas(
  p_peca_a    bigint,
  p_peca_b    bigint,
  p_motivo    text default null,
  p_chave     text default null,
  p_tiny      text default null,      -- 'aberto' | 'preparando_envio' | 'deixar' (nulo = deixar)
  p_numero_a  integer default null,   -- o pedido que a tela viu em cada peça: mudou no meio → recusa
  p_numero_b  integer default null)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu     uuid := plt_privado.fn_usuario_atual();
  v_quem   text;
  v_motivo text := nullif(btrim(coalesce(p_motivo, '')), '');
  v_tiny   text := nullif(btrim(coalesce(p_tiny, '')), '');
  v_ev     bigint;
  v_a      jsonb;
  v_b      jsonb;
  v_par    jsonb;
  v_x      jsonb;
  v_y      jsonb;
  v_ev_x   bigint;
  v_ev_y   bigint;
  v_marca  text;
  v_t      jsonb;
  v_fila   text;
  v_tinys  jsonb := '[]'::jsonb;
  v_mais   jsonb;   -- a peça mais adiantada (o pedido que a recebe é o que adianta)
  v_menos  jsonb;
  v_nome   text;
  r        record;
begin
  if v_eu is null or not plt_privado.fn_pode_ver_expedicao() then
    raise exception 'Trocar peça entre pedidos é gesto da logística, do PCP ou de admin.'
      using errcode = 'insufficient_privilege';
  end if;
  if p_chave is null or length(p_chave) < 8 or length(p_chave) > 80 then
    raise exception 'Chave do gesto inválida.' using errcode = 'check_violation';
  end if;
  if length(v_motivo) > 300 then
    raise exception 'O motivo fica com até 300 letras.' using errcode = 'check_violation';
  end if;
  if v_tiny is not null and v_tiny not in ('aberto', 'preparando_envio', 'deixar') then
    raise exception 'Escolha o que fazer com a situação do pedido no Tiny: voltar para "Em aberto", voltar para "Preparando envio" ou deixar como está.'
      using errcode = 'check_violation';
  end if;
  if p_peca_a is null or p_peca_b is null or p_peca_a = p_peca_b then
    raise exception 'Escolha as duas peças da troca.' using errcode = 'check_violation';
  end if;

  -- Lei §10: o mesmo toque repetido = um efeito só
  select e.id into v_ev from public.plt_eventos e
   where e.card_id in (p_peca_a, p_peca_b) and e.tipo = 'peca_trocada' and e.dados ->> 'chave' = p_chave
   limit 1;
  if v_ev is not null then
    return jsonb_build_object('feito', false, 'repetido', true);
  end if;

  -- as duas peças e os dois cards de pedido, SEMPRE na mesma ordem (pelo id):
  -- duas trocas ao mesmo tempo esperam uma pela outra, nunca se travam
  perform 1 from public.plt_cards where id in (p_peca_a, p_peca_b) and tipo = 'unidade' order by id for update;
  for r in
    select c.id from public.plt_cards c
     where c.tipo = 'pedido'
       and c.pedido_id in (select u.pedido_id from public.plt_cards u where u.id in (p_peca_a, p_peca_b))
     order by c.id
     for update
  loop
    null;
  end loop;

  -- depois de travar: o toque repetido que chegou junto, e tudo de novo
  select e.id into v_ev from public.plt_eventos e
   where e.card_id in (p_peca_a, p_peca_b) and e.tipo = 'peca_trocada' and e.dados ->> 'chave' = p_chave
   limit 1;
  if v_ev is not null then
    return jsonb_build_object('feito', false, 'repetido', true);
  end if;
  v_a := plt_privado.fn_troca_peca(p_peca_a);
  v_b := plt_privado.fn_troca_peca(p_peca_b);
  if (p_numero_a is not null and (v_a ->> 'numero')::int is distinct from p_numero_a)
     or (p_numero_b is not null and (v_b ->> 'numero')::int is distinct from p_numero_b) then
    raise exception 'Uma das peças acabou de mudar de pedido (outra pessoa trocou agora). Confira de novo antes de trocar.'
      using errcode = 'check_violation';
  end if;
  v_par := plt_privado.fn_troca_par(v_a, v_b);
  if not coalesce((v_par ->> 'ok')::boolean, false) then
    raise exception '%', v_par ->> 'motivo' using errcode = 'check_violation';
  end if;

  -- o pedido adiantado no Tiny que fica com a peça não pronta: a escolha do
  -- mesmo gesto vai pela fila de saída para o Tiny que já existe (só a parte do
  -- Tiny — o pedido não volta ao PCP: a vaga dele continua coberta)
  if v_tiny in ('aberto', 'preparando_envio') and jsonb_array_length(v_par -> 'tiny') > 0 then
    if plt_privado.fn_tiny_entrega_desde() is null then
      raise exception 'A ida ao Tiny está desligada — por aqui não dá para mudar a situação do pedido lá. Escolha "Deixar como está" e mude no Tiny, ou peça a um administrador para ligar "Entregue vai ao Tiny" em Configurações → Caminhões.'
        using errcode = 'check_violation';
    end if;
    for v_t in select * from jsonb_array_elements(v_par -> 'tiny') loop
      v_fila := plt_privado.fn_tiny_pedido_enfileirar((v_t ->> 'pedido_id')::bigint, v_tiny, 'volta_pcp');
      if v_fila in ('desligado', 'sem_pedido') then
        raise exception 'Não deu para pedir a mudança ao Tiny (%).', v_fila using errcode = 'check_violation';
      end if;
      v_tinys := v_tinys || jsonb_build_array(v_t || jsonb_build_object('pedida', v_tiny, 'fila', v_fila));
    end loop;
  end if;

  select u.nome into v_quem from public.plt_usuarios u where u.id = v_eu;

  -- os dois fatos, um em cada peça (na ordem do id); cada um leva o pedido de
  -- antes e o de depois, o k/n de antes e o de depois e a outra peça
  v_marca := current_setting('plt.troca_maquinaria', true);
  perform set_config('plt.troca_maquinaria', 'on', true);
  for v_x, v_y in
    select x, y from (values (v_a, v_b), (v_b, v_a)) t(x, y) order by (x ->> 'peca_id')::bigint
  loop
    insert into public.plt_eventos (card_id, tipo, usuario_id, origem, setor_origem_id, observacao, dados)
      values ((v_x ->> 'peca_id')::bigint, 'peca_trocada', v_eu, 'interface', (v_x ->> 'setor_id')::bigint,
              format('Trocou de pedido com a peça do pedido %s: era do %s (%s/%s) e passou a ser do %s (%s/%s) — continua em %s.',
                     v_y ->> 'numero', v_x ->> 'numero', v_x ->> 'indice', v_x ->> 'total',
                     v_y ->> 'numero', v_y ->> 'indice', v_y ->> 'total', coalesce(v_x ->> 'onde', 'produção'))
                || coalesce(' Motivo: ' || v_motivo, ''),
              jsonb_strip_nulls(jsonb_build_object(
                'chave',                  p_chave,
                'motivo',                 v_motivo,
                'outra_peca_id',          (v_y ->> 'peca_id')::bigint,
                -- depois: a vaga da outra peça (o retrato do item do pedido novo)
                'pedido_id',              (v_y ->> 'pedido_id')::bigint,
                'numero',                 (v_y ->> 'numero')::int,
                'card_pedido_id',         (v_y ->> 'card_pedido_id')::bigint,
                -- a reposição segue como pai (a vaga dela continua ocupada — D-201)
                'card_pai_id',            case when (v_x ->> 'pai_reposicao')::boolean
                                               then (v_x ->> 'card_pai_id')::bigint
                                               else (v_y ->> 'card_pedido_id')::bigint end,
                'item_seq',               (v_y ->> 'item_seq')::int,
                'indice_unidade',         (v_y ->> 'indice')::int,
                'total_unidades',         (v_y ->> 'total')::int,
                'item_codigo',            v_y ->> 'item_codigo',
                'item_descricao',         v_y ->> 'descricao',
                -- antes
                'pedido_anterior_id',     (v_x ->> 'pedido_id')::bigint,
                'numero_anterior',        (v_x ->> 'numero')::int,
                'card_pedido_anterior_id',(v_x ->> 'card_pedido_id')::bigint,
                'item_seq_anterior',      (v_x ->> 'item_seq')::int,
                'indice_anterior',        (v_x ->> 'indice')::int,
                'total_anterior',         (v_x ->> 'total')::int,
                -- onde a peça está (não muda) e o Tiny pedido no mesmo gesto
                'setor',                  v_x ->> 'setor',
                'etapa',                  v_x ->> 'etapa',
                'pronta',                 (v_x ->> 'pronta')::boolean,
                'tiny',                   case when jsonb_array_length(v_tinys) > 0 then v_tinys end)))
      returning id into v_ev;
    if (v_x ->> 'peca_id')::bigint = p_peca_a then v_ev_x := v_ev; else v_ev_y := v_ev; end if;
  end loop;
  perform set_config('plt.troca_maquinaria', coalesce(v_marca, ''), true);

  -- o sino (logística, PCP e admin): quem trocou, o quê, e quem ficou com qual
  if plt_privado.fn_troca_comparar(v_a -> 'adiantamento', v_b -> 'adiantamento') >= 0 then
    v_mais := v_a; v_menos := v_b;
  else
    v_mais := v_b; v_menos := v_a;
  end if;
  v_nome := coalesce(nullif(btrim(v_a ->> 'descricao'), ''), 'a peça');
  perform plt_privado.fn_avisar_publico(
    'pecas_trocadas', 'pcp', v_ev_x, (v_menos ->> 'card_pedido_id')::bigint,
    format('Peças trocadas entre os pedidos %s e %s', v_a ->> 'numero', v_b ->> 'numero'),
    format('%s trocou %s entre os pedidos %s e %s: o %s ficou com a peça %s %s e o %s com a %s %s.',
           coalesce(v_quem, 'Alguém'), v_nome, v_a ->> 'numero', v_b ->> 'numero',
           v_menos ->> 'numero', case when (v_mais ->> 'pronta')::boolean then 'de' else 'do' end,
           coalesce(v_mais ->> 'onde', 'produção'),
           v_mais ->> 'numero', case when (v_menos ->> 'pronta')::boolean then 'de' else 'do' end,
           coalesce(v_menos ->> 'onde', 'produção'))
      || coalesce(' Motivo: ' || v_motivo || '.', ''));
  -- as telas abertas mudam na hora (o quadro de cada setor já é avisado pelo fato)
  perform plt_privado.fn_avisar('pcp');
  perform plt_privado.fn_avisar('aguardo');

  return jsonb_build_object(
    'feito', true,
    'numero_a', (v_a ->> 'numero')::int, 'numero_b', (v_b ->> 'numero')::int,
    'evento_a', v_ev_x, 'evento_b', v_ev_y,
    'tiny', v_tinys);
end;
$$;
comment on function public.plt_fn_trocar_pecas(bigint, bigint, text, text, text, integer, integer) is
  'SESSAO-59: troca o pedido dono de duas peças iguais (mesmo móvel), cada uma onde está — um fato peca_trocada em cada peça; nada nasce, nada é arquivado, nenhum pedido volta ao PCP. Logística, PCP e admin; idempotente pela chave do toque; trava as peças e os cards de pedido pelo id; o pedido adiantado no Tiny que fica com a peça não pronta pode ter a situação pedida ao Tiny no mesmo gesto (p_tiny).';
revoke all on function public.plt_fn_trocar_pecas(bigint, bigint, text, text, text, integer, integer) from public, anon;
grant execute on function public.plt_fn_trocar_pecas(bigint, bigint, text, text, text, integer, integer) to authenticated;

-- ----------------------------------------------------------------------------
-- 8 · A janela "Liberar peça": com o móvel do destino já em produção, a oferta
--     da troca vem junto (uma requisição). Com a vaga no PCP, tudo como antes.
-- ----------------------------------------------------------------------------
-- (recriada da vigente em 20261105010000_plt_rotas_mapa_expedicao_pcp.sql:464-482)
create or replace function public.plt_fn_liberar_peca_destino(p_peca_id bigint, p_numero integer default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_av    jsonb;
  v_troca jsonb;
begin
  if plt_privado.fn_usuario_atual() is null or not plt_privado.fn_pode_ver_expedicao() then
    raise exception 'Liberar peça para outro pedido é gesto da logística ou de admin.'
      using errcode = 'insufficient_privilege';
  end if;
  v_av := plt_privado.fn_liberar_peca_avaliar(p_peca_id, p_numero);
  -- SESSAO-59: sem vaga no PCP, mas com o mesmo móvel em produção no destino → a troca
  if p_numero is not null and not coalesce((v_av ->> 'ok')::boolean, false) then
    v_troca := plt_privado.fn_troca_avaliar(p_peca_id, p_numero);
    if coalesce((v_troca ->> 'ok')::boolean, false) then
      v_av := v_av || jsonb_build_object('troca', v_troca);
    end if;
  end if;
  return v_av;
end;
$$;
comment on function public.plt_fn_liberar_peca_destino(bigint, integer) is
  'SESSAO-45: a conferência da janela "Liberar para outro pedido" da Expedição (só leitura) — a peça e, com o número, o pedido e a vaga de destino ou o motivo de não dar. SESSAO-59: sem vaga no PCP e com o mesmo móvel em produção no destino, traz a oferta da troca (troca.candidatas, a menos adiantada primeiro).';
revoke all on function public.plt_fn_liberar_peca_destino(bigint, integer) from public, anon;
grant execute on function public.plt_fn_liberar_peca_destino(bigint, integer) to authenticated;

-- ----------------------------------------------------------------------------
-- 9 · O aviso novo no catálogo (Configurações → Avisos) — público do PCP
-- ----------------------------------------------------------------------------
-- (recriada da vigente — 20261124120000_plt_aviso_busca_fora.sql)
CREATE OR REPLACE FUNCTION plt_privado.fn_avisos_catalogo()
 RETURNS TABLE(tipo text, grupo text, grupo_nome text, ordem integer, nome text, descricao text, publico text, obrigatorio boolean, erro boolean)
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select * from (values
    ('qualidade_atencao',        'producao',  'Produção e qualidade',             10, 'Peça em atenção',                         'Alguém marcou uma peça com algo a conferir.',                                   'lideranca', false, false),
    ('qualidade_danificado',     'producao',  'Produção e qualidade',             11, 'Peça danificada',                         'Alguém marcou uma peça como danificada.',                                       'lideranca', false, false),
    ('qualidade_divergencia',    'producao',  'Produção e qualidade',             12, 'Estado da peça diferente',                'Quem entregou e quem recebeu marcaram estados diferentes.',                     'lideranca', false, false),
    ('tarefa_sistema',           'producao',  'Produção e qualidade',             13, 'Recebimento para confirmar',              'Uma peça chegou ao setor e espera a confirmação do estado.',                    'todos',     false, false),
    ('card_esquecido',           'producao',  'Produção e qualidade',             14, 'Ainda tem alguém neste card?',            'Card da montagem rodando há 2 horas sem parar.',                                'todos',     true,  false),
    ('execucao_pulada',          'producao',  'Produção e qualidade',             15, 'Móvel pulou a montagem',                  'Um móvel saiu da Montagem (ou de outro setor com o aviso ligado) sem ninguém iniciar.', 'admin',     false, false),
    ('peca_cancelada_pcp',       'producao',  'Produção e qualidade',             16, 'Peça cancelada na produção',              'A peça foi para CANCELADO ou NÃO ENCONTRADO e a vaga do pedido voltou ao PCP.',  'pcp',       false, false),
    -- SESSAO-51 (bloco B): o administrador devolveu a peça ao PCP (vaga do pedido ou reposição)
    ('card_voltou_pcp',          'producao',  'Produção e qualidade',             17, 'Peça devolvida ao PCP',                   'Um administrador tirou a peça da produção e a devolveu ao PCP (a vaga do pedido reabriu ou ela virou reposição de estoque).', 'pcp', false, false),
    -- SESSAO-59: duas peças iguais trocaram de pedido, cada uma onde estava
    ('pecas_trocadas',           'producao',  'Produção e qualidade',             18, 'Peças trocadas entre pedidos',            'Alguém trocou o pedido dono de duas peças iguais — cada uma continua onde estava.', 'pcp',      false, false),
    ('chegada_aguardo',          'expedicao', 'Expedição e estoque',              20, 'Peça pronta na Expedição',                'Cada peça de pedido que fica pronta.',                                          'admin',     false, false),
    ('chegada_estoque',          'expedicao', 'Expedição e estoque',              21, 'Peça entrou no estoque',                  'Cada peça sem dono que entra no estoque.',                                      'admin',     false, false),
    ('devolucao_decidir',        'expedicao', 'Expedição e estoque',              22, 'Pedido devolvido ou entregue em parte',   'Peças esperando a decisão da logística.',                                       'logistica', false, false),
    ('pedido_cancelado_decidir', 'expedicao', 'Expedição e estoque',              23, 'Pedido cancelado com móveis em produção', 'O Tiny cancelou o pedido: a logística decide para onde vai cada móvel que estava sendo feito.', 'logistica', false, false),
    -- SESSAO-51 (bloco A): a entrega parcial que tirou da produção o que estava na fábrica, e o revogar
    ('entrega_parcial_retirada', 'expedicao', 'Expedição e estoque',              24, 'Entrega parcial tirou peças da produção',  'Na entrega parcial, o que ainda estava na fábrica saiu da produção (dá para voltar atrás em PCP → Entregas parciais).', 'pcp', false, false),
    ('entrega_parcial_revogada', 'expedicao', 'Expedição e estoque',              25, 'Decisão da entrega parcial revogada',     'Alguém voltou atrás na decisão de uma entrega parcial: as peças voltaram para a produção ou saíram dela.', 'pcp', false, false),
    -- SESSAO-56 (ajustes): a busca de endereço recusando há 1 hora ou mais — uma vez por queda
    ('busca_endereco_fora',      'expedicao', 'Expedição e estoque',              26, 'Busca de endereço fora do ar',            'A busca de endereço está recusando há 1 hora ou mais: os pontos novos no mapa precisam ser marcados à mão.', 'logistica', false, false),
    ('pedido_cancelado',         'pedidos',   'Pedidos e Tiny',                   30, 'Pedido cancelado com produção',           'Cancelado no Tiny com peças já liberadas.',                                     'admin',     false, false),
    ('pedido_excluido_no_tiny',  'pedidos',   'Pedidos e Tiny',                   31, 'Pedido excluído no Tiny',                 'O pedido não existe mais no Tiny e saiu do PCP: segue o caminho do cancelado.',  'logistica', false, false),
    ('produto_excluido_no_tiny', 'pedidos',   'Pedidos e Tiny',                   32, 'Produto apagado no Tiny',                 'Apagado no Tiny, mas ainda com peças no quadro.',                               'admin',     false, false),
    ('pedido_itens_novos',      'pedidos',   'Pedidos e Tiny',                   33, 'Itens novos num pedido já liberado', 'O vendedor acrescentou itens no Tiny e o pedido voltou ao PCP só com o que falta.', 'pcp',       false, false),
    ('pedido_itens_sairam',     'pedidos',   'Pedidos e Tiny',                   34, 'Item saiu de um pedido com peça feita', 'O Tiny tirou ou diminuiu um item que já tem peça — nada foi arquivado.',        'pcp',       false, false),
    ('pedido_itens_rota',       'pedidos',   'Pedidos e Tiny',                   35, 'Pedido na rota ganhou itens',       'Segure a entrega: o pedido voltou ao PCP com os itens novos.',                  'logistica', false, false),
    ('tiny_saiu_de_entregue',   'pedidos',   'Pedidos e Tiny',                   36, 'Pedido voltou atrás no Tiny',       'Saiu de "Entregue" no Tiny: a entrega que veio do Tiny reabre; a feita aqui só avisa.', 'logistica', false, false),
    ('pedido_peca_liberada',    'pedidos',   'Pedidos e Tiny',                   37, 'Peça pronta liberada para outro pedido', 'A Expedição deu a peça pronta de um pedido para outro: ele voltou ao PCP para produzir de novo.', 'pcp', false, false),
    ('pedido_voltou_pcp',       'pedidos',   'Pedidos e Tiny',                   38, 'Pedido devolvido ao PCP pela logística', 'O Tiny tinha levado o pedido adiante com produto por liberar: a logística mudou a situação lá e ele voltou ao PCP.', 'pcp', false, false),
    ('pedido_adiantado_tiny',   'pedidos',   'Pedidos e Tiny',                   39, 'Pedido adiantado no Tiny ficou na Expedição', 'A peça pronta saiu do pedido, mas o Tiny já o levou adiante: ele ficou na Expedição esperando a decisão.', 'logistica', false, false),
    ('endereco_tiny_mudou',     'pedidos',   'Pedidos e Tiny',                   29, 'Endereço mudou no Tiny',             'O endereço de entrega mudou no Tiny e o endereço alterado na plataforma deixou de valer.', 'logistica', false, false),
    ('delegacao',                'cards',     'Cards e afazeres',                 40, 'Um afazer chegou para você',              'Um card foi colocado sob sua responsabilidade.',                                'todos',     false, false),
    ('card_responsavel',         'cards',     'Cards e afazeres',                 41, 'Você virou responsável por um card',      null,                                                                            'todos',     false, false),
    ('card_mencao',              'cards',     'Cards e afazeres',                 42, 'Mencionaram você',                        'Alguém escreveu o seu nome na conversa de um card.',                            'todos',     false, false),
    ('automacao',                'cards',     'Cards e afazeres',                 43, 'Aviso de uma automação',                  'As automações da plataforma que mandam aviso.',                                 'todos',     false, false),
    ('senha_pedido',             'acesso',    'Acesso',                           50, 'Pedido de troca de senha',                'Alguém pediu para trocar a senha.',                                             'admin',     true,  false),
    ('senha_sem_cadastro',       'acesso',    'Acesso',                           51, 'Troca de senha para e-mail sem cadastro', 'Pode ser alguém da equipe que digitou o e-mail errado.',                        'admin',     false, false),
    ('automacao_erro',           'erros',     'Erros de automação e integrações', 60, 'Integração com o Tiny ou o n8n parou',    'O Tiny desistiu de um item, uma automação do n8n deu erro, a conexão com o Tiny da fábrica caiu ou a lista do Tiny veio incompleta.', 'admin', false, true),
    ('tiny_pedido_parado',       'erros',     'Erros de automação e integrações', 61, 'O Tiny não aceitou a situação de um pedido', 'Depois de 8 tentativas, a situação do pedido não mudou lá.',                 'admin',     false, true),
    ('automacao_falhou',         'erros',     'Erros de automação e integrações', 62, 'Uma automação da plataforma falhou',      'Uma automação montada no Super admin parou com erro.',                          'admin',     false, true),
    ('estoque_tiny_parado',      'erros',     'Erros de automação e integrações', 63, 'O estoque parou de ir para o Tiny',       'Depois de 5 tentativas, o saldo de um móvel não foi atualizado no Tiny.',       'admin',     false, true),
    ('webhook_falhou',           'erros',     'Erros de automação e integrações', 64, 'Aviso para uma integração não entregue',  'A plataforma não conseguiu avisar uma integração depois de 5 tentativas.',     'admin',     false, true)
  ) as c(tipo, grupo, grupo_nome, ordem, nome, descricao, publico, obrigatorio, erro);
$function$;
