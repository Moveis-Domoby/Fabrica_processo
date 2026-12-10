-- ============================================================================
-- SESSAO-75 (rodada 2) · NADA SAI DO SISTEMA A PARTIR DO MODO ESPIÃO
--
-- Só ESTRUTURA: nenhuma linha existente muda. Cada porta que chama para fora
-- ganha, no começo, "se é coisa de teste (ou quem age está num teste), não sai":
--   · os avisos para outros sistemas (webhooks/n8n), ao gravar o evento;
--   · o push do chat (a mensagem e o chamado ao servidor do push);
--   · as automações (o gatilho do evento e o disparador);
--   · a fila do Tiny (a situação do pedido e o estoque).
--   · o disparo do WhatsApp: a lista marcada não começa a disparar e o cliente
--     marcado não é dado como enviado (o banco recusa, além das funções do servidor).
-- Cada função parte da versão viva (a última atualização que a recriou).
-- ============================================================================
set local lock_timeout = '5s';

CREATE OR REPLACE FUNCTION plt_privado.fn_enfileirar_webhooks()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  w record;
  v_payload jsonb;
begin
  -- SESSAO-75: nada sai do sistema a partir do modo espião
  if new.espiao is not null then
    return null;
  end if;
  for w in select * from public.plt_webhooks
            where ativo and new.tipo = any (eventos)
  loop
    if v_payload is null then
      select jsonb_build_object(
               'evento_id', new.id,
               'tipo', new.tipo,
               'ocorrido_em', new.ocorrido_em,
               'origem', new.origem,
               'card_id', new.card_id,
               'setor_origem', so.nome,
               'setor_destino', sd.nome,
               'etapa_origem', case when eo.id is not null
                                 then jsonb_build_object('id', eo.id, 'nome', eo.nome) end,
               'etapa_destino', case when ed.id is not null
                                  then jsonb_build_object('id', ed.id, 'nome', ed.nome) end,
               'estado_qualidade', new.estado_qualidade,
               'observacao', new.observacao,
               'dados', new.dados,
               'card', case when c.id is not null then jsonb_build_object(
                 'tipo', c.tipo,
                 'pedido_numero', p.numero,
                 'item_codigo', c.item_codigo,
                 'produto_tiny_id', coalesce(c.produto_tiny_id,
                                             plt_privado.fn_produto_do_item(c.item_codigo, c.item_descricao)),
                 'item_descricao', c.item_descricao,
                 'indice_unidade', c.indice_unidade,
                 'total_unidades', c.total_unidades
               ) end)
        into v_payload
        from (select 1) um
        left join public.plt_cards c on c.id = new.card_id
        left join public.pedidos p on p.id = c.pedido_id
        left join public.plt_setores so on so.id = new.setor_origem_id
        left join public.plt_setores sd on sd.id = new.setor_destino_id
        left join public.plt_etapas eo on eo.id = new.etapa_origem_id
        left join public.plt_etapas ed on ed.id = new.etapa_destino_id;
    end if;
    insert into public.plt_webhook_entregas (webhook_id, evento_id, payload)
         values (w.id, new.id, v_payload);
  end loop;
  return null;
end;
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_chat_push_mensagem()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
begin
  -- SESSAO-75: nada sai do sistema a partir do modo espião
  if new.espiao is not null then
    return null;
  end if;
  if new.autor_id is null or new.tipo in ('sistema', 'chamada', 'aniversario') then
    return null;
  end if;
  if not exists (select 1 from public.plt_chat_push_config c where c.id = 1 and c.ligado) then
    return null;
  end if;
  if exists (select 1 from public.plt_chat_participantes p
               join public.plt_chat_push_assinaturas a on a.usuario_id = p.usuario_id
              where p.conversa_id = new.conversa_id and p.saiu_em is null
                and p.usuario_id <> new.autor_id) then
    perform plt_privado.fn_chat_push_chamar(jsonb_build_object('mensagem_id', new.id));
  end if;
  return null;
end;
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_automacoes_evento()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_prof integer;
  v_card public.plt_cards%rowtype;
begin
  -- SESSAO-75: nada sai do sistema a partir do modo espião
  if new.espiao is not null then
    return null;
  end if;
  begin
    if not exists (select 1 from public.plt_automacoes where ligada and arquivada_em is null) then
      return null;
    end if;
    v_prof := coalesce(nullif(new.dados ->> 'automacao_profundidade', '')::integer, 0);
    select * into v_card from public.plt_cards where id = new.card_id;

    if new.tipo in ('card_criado', 'movimentacao_setor', 'movimentacao_etapa') then
      if new.tipo = 'card_criado' and v_card.tipo = 'pedido' then
        perform plt_privado.fn_automacoes_disparar('pedido_novo', new.card_id, v_card.pedido_id, new.id,
          jsonb_build_object('numero', new.dados ->> 'numero'), v_prof);
      end if;
      if new.setor_destino_id is not null then
        perform plt_privado.fn_automacoes_disparar('card_entrou', new.card_id, v_card.pedido_id, new.id,
          jsonb_build_object('setor_id', new.setor_destino_id, 'etapa_id', new.etapa_destino_id), v_prof);
      end if;
    elsif new.tipo = 'execucao_iniciada' then
      perform plt_privado.fn_automacoes_disparar('card_iniciado', new.card_id, v_card.pedido_id, new.id,
        jsonb_build_object('setor_id', coalesce(new.setor_origem_id, v_card.setor_atual_id),
                           'etapa_id', coalesce(new.etapa_origem_id, v_card.etapa_atual_id)), v_prof);
    elsif new.tipo in ('qualidade_marcada', 'qualidade_parecer') then
      perform plt_privado.fn_automacoes_disparar('qualidade_marcada', new.card_id, v_card.pedido_id, new.id,
        jsonb_build_object('estado', new.estado_qualidade,
                           'momento', case when new.tipo = 'qualidade_marcada' then 'entrega' else 'recebimento' end,
                           'setor_id', case when new.tipo = 'qualidade_marcada'
                                            then coalesce(new.setor_origem_id, v_card.setor_atual_id)
                                            else v_card.setor_atual_id end), v_prof);
    elsif new.tipo = 'card_arquivado' then
      perform plt_privado.fn_automacoes_disparar('card_arquivado', new.card_id, v_card.pedido_id, new.id,
        jsonb_build_object('setor_id', v_card.setor_atual_id, 'etapa_id', v_card.etapa_atual_id), v_prof);
    elsif new.tipo in ('etiqueta_adicionada', 'etiqueta_removida') then
      perform plt_privado.fn_automacoes_disparar(
        case when new.tipo = 'etiqueta_adicionada' then 'etiqueta_posta' else 'etiqueta_tirada' end,
        new.card_id, v_card.pedido_id, new.id,
        jsonb_build_object('etiqueta_id', new.dados ->> 'etiqueta_id'), v_prof);
    end if;
  exception when others then
    raise warning 'plt_automacoes: % — o gesto segue intacto', sqlerrm;
  end;
  return null;
end;
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_chat_push_chamar(p_corpo jsonb)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_cfg public.plt_chat_push_config%rowtype;
begin
  -- SESSAO-75: nada sai do sistema a partir do modo espião
  if plt_privado.fn_espiao_atual() is not null then
    return 'teste';
  end if;
  select * into v_cfg from public.plt_chat_push_config where id = 1;
  if v_cfg.id is null or not v_cfg.ligado then
    return 'desligado';
  end if;
  if to_regproc('net.http_post') is null then
    return 'sem_pg_net';
  end if;
  execute 'select net.http_post(url := $1, body := $2, headers := $3, timeout_milliseconds := 10000)'
    using v_cfg.url, p_corpo,
          jsonb_build_object('Content-Type', 'application/json', 'X-Segredo', v_cfg.segredo);
  return 'chamado';
end;
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_automacoes_disparar(p_gatilho text, p_card_id bigint, p_pedido_id bigint, p_evento_id bigint, p_ctx jsonb, p_profundidade integer, p_so_automacao bigint DEFAULT NULL::bigint, p_chave text DEFAULT NULL::text)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_auto   public.plt_automacoes%rowtype;
  v_card   public.plt_cards%rowtype;
  v_exec   bigint;
  v_aval   text;
  v_sit    text;
  v_total  integer := 0;
  v_no_gesto integer;
begin
  -- SESSAO-75: nada sai do sistema a partir do modo espião
  if plt_privado.fn_espiao_atual() is not null
     or (p_card_id is not null and exists (select 1 from public.plt_cards c where c.id = p_card_id and c.espiao is not null)) then
    return 0;
  end if;
  for v_auto in
    select * from public.plt_automacoes a
     where a.ligada and a.arquivada_em is null and a.gatilho = p_gatilho
       and (p_so_automacao is null or a.id = p_so_automacao)
     order by a.id
  loop
    if not plt_privado.fn_automacao_casa(p_gatilho, v_auto.gatilho_config, p_ctx) then
      continue;
    end if;

    v_sit := 'rodando';
    v_aval := null;
    -- Disjuntor do gesto: no máximo 50 execuções na mesma transação (pega até
    -- ciclo que passe por uma reação do próprio sistema, que não carrega a
    -- profundidade no evento).
    v_no_gesto := coalesce(nullif(current_setting('plt.automacao_execucoes_gesto', true), '')::integer, 0) + 1;
    perform set_config('plt.automacao_execucoes_gesto', v_no_gesto::text, true);
    if p_profundidade >= 5 then
      v_sit := 'barrada';
      v_aval := 'parou: limite de 5 automações em cadeia';
    elsif v_no_gesto > 50 then
      v_sit := 'barrada';
      v_aval := 'parou: limite de 50 execuções de automação no mesmo gesto';
    elsif p_gatilho = 'card_entrou' and p_card_id is not null then
      -- No fechamento do gesto, o card ainda está onde entrou?
      select * into v_card from public.plt_cards where id = p_card_id;
      if v_card.arquivado_em is not null
         or v_card.setor_atual_id is distinct from nullif(p_ctx ->> 'setor_id', '')::bigint
         or v_card.etapa_atual_id is distinct from nullif(p_ctx ->> 'etapa_id', '')::bigint then
        v_sit := 'ignorada';
        v_aval := 'o card já tinha saído da etapa quando o gesto terminou';
      else
        v_aval := 'o card entrou e continua na etapa';
      end if;
    end if;

    begin
      insert into public.plt_automacao_execucoes
          (automacao_id, automacao_nome, gatilho, card_id, pedido_id, evento_id, profundidade, chave,
           situacao, avaliacao, passos_previstos, contexto)
      values
          (v_auto.id, v_auto.nome, p_gatilho, p_card_id, p_pedido_id, p_evento_id, p_profundidade, p_chave,
           v_sit, v_aval, v_auto.passos, coalesce(p_ctx, '{}'::jsonb))
      returning id into v_exec;
    exception when unique_violation then
      continue;  -- a mesma chave já disparou (ex.: o mesmo "parado" do mesmo card)
    end;

    v_total := v_total + 1;
    if v_sit = 'rodando' then
      begin
        perform plt_privado.fn_automacao_continuar(v_exec);
      exception when others then
        -- uma automação com defeito não leva as outras junto
        update public.plt_automacao_execucoes
           set situacao = 'falhou', atualizada_em = now(),
               avaliacao = coalesce(avaliacao || ' · ', '') || 'erro: ' || sqlerrm
         where id = v_exec;
      end;
    else
      insert into public.plt_logs_atividade (usuario_id, acao, contexto)
      values (null, 'automacao_executada', jsonb_strip_nulls(jsonb_build_object(
        'automacao_id', v_auto.id, 'automacao', v_auto.nome, 'execucao_id', v_exec,
        'gatilho', p_gatilho, 'card_id', p_card_id, 'pedido_id', p_pedido_id,
        'situacao', v_sit, 'motivo', v_aval)));
    end if;
  end loop;
  return v_total;
end;
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_tiny_pedido_enfileirar(p_pedido_id bigint, p_situacao text, p_motivo text)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_numero integer;
  v_tiny   bigint;
begin
  -- SESSAO-75: nada sai do sistema a partir do modo espião
  if plt_privado.fn_espiao_atual() is not null
     or exists (select 1 from public.plt_cards c where c.pedido_id = p_pedido_id and c.espiao is not null) then
    return 'teste';
  end if;
  if plt_privado.fn_tiny_entrega_desde() is null then
    return 'desligado';
  end if;
  select p.numero, p.tiny_id into v_numero, v_tiny from public.pedidos p where p.id = p_pedido_id;
  if v_numero is null then
    return 'sem_pedido';
  end if;
  insert into public.plt_tiny_pedido_fila as f (pedido_id, numero, tiny_id, situacao, motivo)
    values (p_pedido_id, v_numero, v_tiny, p_situacao, p_motivo)
  on conflict (pedido_id) do update
    set situacao = excluded.situacao, motivo = excluded.motivo, tiny_id = excluded.tiny_id,
        versao = f.versao + 1, tentativas = 0, ultimo_erro = null, parado_em = null,
        proxima_em = now(), atualizado_em = now();
  return plt_privado.fn_tiny_pedido_chamar(p_pedido_id);
end;
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_tiny_estoque_enfileirar(p_produto_tiny_id bigint, p_enviar boolean, p_motivo text, p_copiar boolean DEFAULT false)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
begin
  -- SESSAO-75: nada sai do sistema a partir do modo espião
  if plt_privado.fn_espiao_atual() is not null then
    return false;
  end if;
  if plt_privado.fn_tiny_estoque_desde() is null
     or p_produto_tiny_id is null
     or not plt_privado.fn_eh_acabado_contado(p_produto_tiny_id) then
    return false;
  end if;

  insert into public.plt_tiny_estoque_fila as f (produto_tiny_id, enviar, copiar, motivo)
    values (p_produto_tiny_id, coalesce(p_enviar, false), coalesce(p_copiar, false), p_motivo)
  on conflict (produto_tiny_id) do update
    set enviar      = f.enviar or excluded.enviar,
        copiar      = f.copiar or excluded.copiar,
        motivo      = excluded.motivo,
        versao      = f.versao + 1,
        pedido_em   = now(),
        tentativas  = case when f.parado_em is not null then 0 else f.tentativas end,
        ultimo_erro = case when f.parado_em is not null then null else f.ultimo_erro end,
        parado_em   = null;
  return true;
end;
$function$;

create or replace function plt_privado.fn_espiao_disparo_nao_sai() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if current_setting('plt.espiao_limpeza', true) = 'on' or new.espiao is null then
    return new;
  end if;
  -- (os dois "status" são tipos diferentes: um ramo por tabela)
  if tg_table_name = 'listas_disparo' then
    if new.status::text = 'disparando' and old.status::text <> 'disparando' then
      raise exception 'No teste, isto não sai do sistema.' using errcode = 'insufficient_privilege';
    end if;
  elsif old.status::text = 'aguardando_envio' and new.status::text = 'aguardando_resposta' then
    raise exception 'No teste, isto não sai do sistema.' using errcode = 'insufficient_privilege';
  end if;
  return new;
end $$;
revoke all on function plt_privado.fn_espiao_disparo_nao_sai() from public, anon, authenticated;
drop trigger if exists plt_espiao_disparo_nao_sai on public.listas_disparo;
create trigger plt_espiao_disparo_nao_sai before update on public.listas_disparo
  for each row execute function plt_privado.fn_espiao_disparo_nao_sai();
drop trigger if exists plt_espiao_disparo_nao_sai on public.listas_disparo_membros;
create trigger plt_espiao_disparo_nao_sai before update on public.listas_disparo_membros
  for each row execute function plt_privado.fn_espiao_disparo_nao_sai();
