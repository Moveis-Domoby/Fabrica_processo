-- ============================================================================
-- SESSAO-75 (rodada 2) · NADA CONTA: o que nasce num teste do modo espião não entra
-- no tempo, na presença nem nos números do estoque
--
-- Só ESTRUTURA: nenhuma linha existente muda. Cada gatilho de conta que roda nas
-- tabelas marcadas ganha, no começo, "linha de teste: não conta". Os painéis e as
-- contagens já leem só o real (a atualização anterior). Cada função parte da
-- versão viva.
-- ============================================================================
set local lock_timeout = '5s';

-- (plt_auxilios.plt_auxilios_zz_presenca)
CREATE OR REPLACE FUNCTION plt_privado.fn_presenca_auxilios()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
begin
  -- SESSAO-75: o que nasceu num teste do modo espião não conta (tempo, presença, estoque)
  if (tg_op <> 'DELETE' and new.espiao is not null) or (tg_op = 'DELETE' and old.espiao is not null) then
    if tg_when = 'AFTER' then
      return null;
    elsif tg_op = 'DELETE' then
      return old;
    end if;
    return new;
  end if;
  perform plt_privado.fn_presenca_recalcular(new.usuario_id);
  return null;
end;
$function$;

-- (plt_cards.plt_cards_zz_presenca)
CREATE OR REPLACE FUNCTION plt_privado.fn_presenca_cards()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
begin
  -- SESSAO-75: o que nasceu num teste do modo espião não conta (tempo, presença, estoque)
  if (tg_op <> 'DELETE' and new.espiao is not null) or (tg_op = 'DELETE' and old.espiao is not null) then
    if tg_when = 'AFTER' then
      return null;
    elsif tg_op = 'DELETE' then
      return old;
    end if;
    return new;
  end if;
  if old.executor_atual_id is not null then
    perform plt_privado.fn_presenca_recalcular(old.executor_atual_id);
  end if;
  if new.executor_atual_id is not null and new.executor_atual_id is distinct from old.executor_atual_id then
    perform plt_privado.fn_presenca_recalcular(new.executor_atual_id);
  end if;
  return null;
end;
$function$;

-- (plt_eventos.plt_eventos_zz2_presenca)
CREATE OR REPLACE FUNCTION plt_privado.fn_presenca_auto_entrada()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_setor        bigint;
  v_setor_tablet bigint;
  v_eh_tablet    boolean := false;
begin
  -- SESSAO-75: o que nasceu num teste do modo espião não conta (tempo, presença, estoque)
  if (tg_op <> 'DELETE' and new.espiao is not null) or (tg_op = 'DELETE' and old.espiao is not null) then
    if tg_when = 'AFTER' then
      return null;
    elsif tg_op = 'DELETE' then
      return old;
    end if;
    return new;
  end if;
  if new.usuario_id is null then
    return null;
  end if;

  -- SESSAO-41 (D-189): a sessão é a conta de tablet de um setor e o gesto é de
  -- uma pessoa (o PIN) → a pessoa entra no setor do tablet
  select true, us.setor_id into v_eh_tablet, v_setor_tablet
    from public.plt_usuarios t
    left join public.plt_usuario_setores us on us.usuario_id = t.id
   where t.auth_user_id = (select auth.uid()) and t.conta_tablet
   limit 1;
  if coalesce(v_eh_tablet, false) then
    if v_setor_tablet is not null
       and exists (select 1 from public.plt_setores s
                    where s.id = v_setor_tablet and s.ativo and s.papel_no_fluxo = 'producao') then
      perform plt_privado.fn_presenca_entrada(new.usuario_id, v_setor_tablet, 'automacao', null);
    end if;
    return null;
  end if;

  if new.tipo not in ('execucao_iniciada', 'execucao_retomada', 'auxilio_iniciado', 'auxilio_retomado') then
    return null;
  end if;
  select c.setor_atual_id into v_setor from public.plt_cards c where c.id = new.card_id;
  if v_setor is null then
    return null;
  end if;
  if exists (select 1 from public.plt_setores s where s.id = v_setor and s.papel_no_fluxo = 'producao') then
    perform plt_privado.fn_presenca_entrada(new.usuario_id, v_setor, 'automacao', null);
  end if;
  return null;
end;
$function$;

-- (plt_eventos.plt_eventos_zzz_tempo)
CREATE OR REPLACE FUNCTION plt_privado.fn_tempo_fato()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_feitos jsonb := coalesce(nullif(current_setting('plt.tempo_cards', true), '')::jsonb, '{}'::jsonb);
  v_n      bigint;
begin
  -- SESSAO-75: o que nasceu num teste do modo espião não conta (tempo, presença, estoque)
  if (tg_op <> 'DELETE' and new.espiao is not null) or (tg_op = 'DELETE' and old.espiao is not null) then
    if tg_when = 'AFTER' then
      return null;
    elsif tg_op = 'DELETE' then
      return old;
    end if;
    return new;
  end if;
  -- já refeito nesta transação com TODOS os fatos que o card tem agora (a
  -- contagem — não o maior número: o movimento automático do iniciar nasce
  -- com número MAIOR que o próprio iniciar; E-174)
  select count(*) into v_n from public.plt_eventos e where e.card_id = new.card_id;
  if (v_feitos ->> new.card_id::text)::bigint = v_n then
    return null;
  end if;
  perform set_config('plt.tempo_cards', (v_feitos || jsonb_build_object(new.card_id::text, v_n))::text, true);
  perform plt_privado.fn_tempo_card_refazer(new.card_id);
  return null;
end;
$function$;

-- (plt_eventos.plt_eventos_zzz_tiny_estoque)
CREATE OR REPLACE FUNCTION plt_privado.fn_tiny_estoque_marcar()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_card    public.plt_cards%rowtype;
  v_estoque bigint;
  v_produto bigint;
  v_motivo  text;
  v_manda   boolean := false;
begin
  -- SESSAO-75: o que nasceu num teste do modo espião não conta (tempo, presença, estoque)
  if (tg_op <> 'DELETE' and new.espiao is not null) or (tg_op = 'DELETE' and old.espiao is not null) then
    if tg_when = 'AFTER' then
      return null;
    elsif tg_op = 'DELETE' then
      return old;
    end if;
    return new;
  end if;
  if plt_privado.fn_tiny_estoque_desde() is null then
    return null;
  end if;
  select * into v_card from public.plt_cards where id = new.card_id;
  if v_card.tipo is distinct from 'unidade' then
    return null;
  end if;
  select s.id into v_estoque from public.plt_setores s where s.codigo = 'estoque';
  v_motivo := coalesce(new.dados ->> 'motivo', '');

  if new.tipo = 'card_criado' then
    v_manda := new.setor_destino_id = v_estoque and v_card.pedido_id is null
               and v_motivo not in ('tiny', 'tiny_copia');
  elsif new.tipo = 'card_arquivado' then
    v_manda := v_card.setor_atual_id = v_estoque and v_card.pedido_id is null
               and v_motivo not in ('tiny', 'tiny_copia', 'venda');
  elsif new.tipo = 'card_desarquivado' then
    -- SESSAO-27: a peça livre que voltou ao ESTOQUE volta a contar.
    v_manda := v_card.setor_atual_id = v_estoque and v_card.pedido_id is null;
  elsif new.tipo = 'movimentacao_setor' then
    v_manda := (new.setor_destino_id = v_estoque or new.setor_origem_id = v_estoque)
               and new.setor_destino_id is distinct from new.setor_origem_id;
  elsif new.tipo = 'peca_reserva_desfeita' then
    v_manda := v_motivo = 'pcp_produzir';
  elsif new.tipo = 'peca_alocada' then
    v_manda := coalesce((new.dados ->> 'reservada')::boolean, false) = false;
  end if;

  if v_manda then
    v_produto := coalesce(v_card.produto_tiny_id,
                          plt_privado.fn_produto_do_item(v_card.item_codigo, v_card.item_descricao));
    perform plt_privado.fn_tiny_estoque_enfileirar(
      v_produto, true,
      case new.tipo
        when 'card_criado'           then coalesce(nullif(v_motivo, ''), 'entrada')
        when 'card_arquivado'        then coalesce(nullif(v_motivo, ''), 'baixa')
        when 'card_desarquivado'     then 'trazida_de_volta'
        when 'movimentacao_setor'    then 'chegada_ou_saida'
        when 'peca_reserva_desfeita' then 'pcp_produzir'
        else 'peca_usada_no_pedido'
      end);
  end if;
  return null;
end;
$function$;

-- (plt_presenca_eventos.plt_presenca_eventos_pausas_pessoa)
CREATE OR REPLACE FUNCTION plt_privado.fn_pessoa_pausas_presenca()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
begin
  -- SESSAO-75: o que nasceu num teste do modo espião não conta (tempo, presença, estoque)
  if (tg_op <> 'DELETE' and new.espiao is not null) or (tg_op = 'DELETE' and old.espiao is not null) then
    if tg_when = 'AFTER' then
      return null;
    elsif tg_op = 'DELETE' then
      return old;
    end if;
    return new;
  end if;
  update public.plt_pessoa_pausas set fim = new.ocorrido_em
   where usuario_id = new.usuario_id and fim is null;
  return null;
end;
$function$;

-- (plt_presenca_eventos.plt_presenca_eventos_saidas)
CREATE OR REPLACE FUNCTION plt_privado.fn_presenca_saida_projetar()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
begin
  -- SESSAO-75: o que nasceu num teste do modo espião não conta (tempo, presença, estoque)
  if (tg_op <> 'DELETE' and new.espiao is not null) or (tg_op = 'DELETE' and old.espiao is not null) then
    if tg_when = 'AFTER' then
      return null;
    elsif tg_op = 'DELETE' then
      return old;
    end if;
    return new;
  end if;
  -- qualquer fato novo da pessoa (entrar num setor, sair de novo) fecha a saída aberta
  update public.plt_presenca_saidas s
     set fim = new.ocorrido_em,
         segundos_uteis = extract(epoch from plt_privado.fn_tempo_util(s.inicio, new.ocorrido_em, s.setor_id, s.usuario_id))::bigint
   where s.usuario_id = new.usuario_id and s.fim is null and s.evento_id < new.id;
  if new.tipo = 'saida' then
    insert into public.plt_presenca_saidas (evento_id, usuario_id, setor_id, motivo, inicio)
      values (new.id, new.usuario_id, new.setor_id, new.motivo, new.ocorrido_em)
      on conflict (evento_id) do nothing;
  end if;
  return null;
end;
$function$;
