-- ============================================================================
-- SESSAO-75 (rodada 2) · OS SINAIS AO VIVO DE DENTRO DE UM TESTE NÃO SAEM
--
-- Só ESTRUTURA. Cada função que manda sinal ao vivo (o quadro, os cards, o chat,
-- as rotas, as tarefas, as pessoas) não manda nada quando quem age está num teste
-- do modo espião: quem está fora não vê nada mudar; quem está dentro vê ao abrir
-- ou atualizar a tela (provisória: D-581). Cada função parte da versão viva.
-- ============================================================================
set local lock_timeout = '5s';

CREATE OR REPLACE FUNCTION plt_privado.fn_avisar(p_area text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
begin
  -- SESSAO-75: o sinal ao vivo de quem está num teste do modo espião não sai para ninguém
  if plt_privado.fn_espiao_atual() is not null then
    return;
  end if;
  if coalesce(current_setting('plt.avisado_' || p_area, true), '') = 'on' then
    return;
  end if;
  perform set_config('plt.avisado_' || p_area, 'on', true);
  if to_regprocedure('realtime.send(jsonb,text,text,boolean)') is not null then
    perform realtime.send(jsonb_build_object('area', p_area), 'mudou', 'plt-aviso:' || p_area, true);
  end if;
end;
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_avisar_evento(p_area text, p_evento text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_marca text := 'plt.avisado_' || p_area || '_' || p_evento;
begin
  -- SESSAO-75: o sinal ao vivo de quem está num teste do modo espião não sai para ninguém
  if plt_privado.fn_espiao_atual() is not null then
    return;
  end if;
  if coalesce(current_setting(v_marca, true), '') = 'on' then
    return;
  end if;
  perform set_config(v_marca, 'on', true);
  if to_regprocedure('realtime.send(jsonb,text,text,boolean)') is not null then
    perform realtime.send(jsonb_build_object('area', p_area), p_evento, 'plt-aviso:' || p_area, true);
  end if;
end;
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_avisar_pessoa(p_usuario uuid, p_evento text DEFAULT 'meu_trabalho'::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_marca text;
begin
  -- SESSAO-75: o sinal ao vivo de quem está num teste do modo espião não sai para ninguém
  if plt_privado.fn_espiao_atual() is not null then
    return;
  end if;
  if p_usuario is null then
    return;
  end if;
  v_marca := 'plt.avisado_p_' || replace(p_usuario::text, '-', '') || '_' || p_evento;
  if coalesce(current_setting(v_marca, true), '') = 'on' then
    return;
  end if;
  perform set_config(v_marca, 'on', true);
  if to_regprocedure('realtime.send(jsonb,text,text,boolean)') is not null then
    perform realtime.send('{}'::jsonb, p_evento, 'plt-chat-u:' || p_usuario::text, true);
  end if;
end;
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_chat_sinal(p_usuario uuid, p_evento text, p_dados jsonb)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
begin
  -- SESSAO-75: o sinal ao vivo de quem está num teste do modo espião não sai para ninguém
  if plt_privado.fn_espiao_atual() is not null then
    return;
  end if;
  if to_regprocedure('realtime.send(jsonb,text,text,boolean)') is not null then
    perform realtime.send(p_dados, p_evento, 'plt-chat-u:' || p_usuario::text, true);
  end if;
end;
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_chat_sinal_conversa(p_conversa_id bigint, p_evento text, p_dados jsonb)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
begin
  -- SESSAO-75: o sinal ao vivo de quem está num teste do modo espião não sai para ninguém
  if plt_privado.fn_espiao_atual() is not null then
    return;
  end if;
  if to_regprocedure('realtime.send(jsonb,text,text,boolean)') is not null then
    perform realtime.send(p_dados, p_evento, 'plt-chat-c:' || p_conversa_id::text, true);
  end if;
end;
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_chat_transmitir_mensagem()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_tipo       text;
  v_nome       text;
  v_autor_nome text;
  v_autor_foto text;
  v_sinal      jsonb;
  v_destino    uuid;
  v_p          record;
  v_todos      boolean;
  v_resposta   jsonb;
begin
  -- SESSAO-75: o sinal ao vivo de quem está num teste do modo espião não sai para ninguém
  if plt_privado.fn_espiao_atual() is not null then
    return null;
  end if;
  if to_regprocedure('realtime.send(jsonb,text,text,boolean)') is null then
    return null;
  end if;

  select c.tipo, c.nome into v_tipo, v_nome
    from public.plt_chat_conversas c where c.id = new.conversa_id;
  select u.nome, u.foto_caminho into v_autor_nome, v_autor_foto
    from public.plt_usuarios u where u.id = new.autor_id;

  if tg_op = 'UPDATE' then
    perform realtime.send(
      jsonb_build_object(
        'id', new.id, 'conversa_id', new.conversa_id,
        'texto', case when new.apagada_em is null then new.texto end,
        'dados', case when new.apagada_em is null then new.dados end,
        'editada_em', new.editada_em, 'apagada_em', new.apagada_em),
      'mensagem_mudou', 'plt-chat-c:' || new.conversa_id, true);
    if not exists (select 1 from public.plt_chat_mensagens m
                    where m.conversa_id = new.conversa_id and m.id > new.id) then
      v_sinal := jsonb_build_object(
        'conversa_id', new.conversa_id, 'mensagem_id', new.id,
        'apagada', new.apagada_em is not null,
        'previa', case when new.apagada_em is null then left(new.texto, 80) end,
        'previa_dados', case when new.apagada_em is null then plt_privado.fn_chat_previa_dados(new.tipo, new.dados) end);
      for v_destino in
        select p.usuario_id
          from public.plt_chat_participantes p
          join public.plt_usuarios u on u.id = p.usuario_id and u.ativo
         where p.conversa_id = new.conversa_id and p.saiu_em is null
      loop
        perform realtime.send(v_sinal, 'mensagem_mudou', 'plt-chat-u:' || v_destino::text, true);
      end loop;
    end if;
    return null;
  end if;

  if new.resposta_a is not null then
    select jsonb_build_object(
             'id', r.id, 'autor_id', r.autor_id, 'autor_nome', coalesce(ru.nome, 'Sistema'),
             'tipo', r.tipo, 'texto', case when r.apagada_em is null then left(r.texto, 120) end,
             'previa_dados', case when r.apagada_em is null then plt_privado.fn_chat_previa_dados(r.tipo, r.dados) end,
             'apagada', r.apagada_em is not null)
      into v_resposta
      from public.plt_chat_mensagens r
      left join public.plt_usuarios ru on ru.id = r.autor_id
     where r.id = new.resposta_a;
  end if;

  perform realtime.send(
    jsonb_build_object(
      'id',            new.id,
      'conversa_id',   new.conversa_id,
      'autor_id',      new.autor_id,
      'autor_nome',    coalesce(v_autor_nome, 'Sistema'),
      'autor_foto',    v_autor_foto,
      'tipo',          new.tipo,
      'texto',         new.texto,
      'dados',         new.dados,
      'card_id',       new.card_id,
      'criada_em',     new.criada_em,
      'encaminhada',   new.encaminhada,
      'cliente_id',    new.cliente_id,
      'resposta',      v_resposta,
      'editada_vezes', 0,
      'reacoes',       '[]'::jsonb,
      'favorita',      false)
    -- SESSAO-70: o cartão do contato da plataforma (nome, foto, setor) e a
    -- contagem das respostas do evento vão junto — quem recebe não relê nada
    || plt_privado.fn_chat_extras_do_tipo(new.id, new.tipo, new.dados, null),
    'mensagem', 'plt-chat-c:' || new.conversa_id, true);

  v_todos := coalesce((new.dados ->> 'todos')::boolean, false);
  v_sinal := jsonb_build_object(
    'conversa_id',   new.conversa_id,
    'tipo_conversa', v_tipo,
    'nome_conversa', v_nome,
    'mensagem_id',   new.id,
    'autor_id',      new.autor_id,
    'autor_nome',    coalesce(v_autor_nome, 'Sistema'),
    'autor_foto',    v_autor_foto,
    'tipo',          new.tipo,
    'previa',        left(new.texto, 80),
    'previa_dados',  plt_privado.fn_chat_previa_dados(new.tipo, new.dados),
    'criada_em',     new.criada_em);

  for v_p in
    select p.usuario_id,
           -- SESSAO-68: arquivada é arquivada (continua na pasta, quieta)
           p.arquivada_ate is not null as arquivada,
           coalesce(p.silenciada_ate > now(), false) as silenciada
      from public.plt_chat_participantes p
      join public.plt_usuarios u on u.id = p.usuario_id and u.ativo and not u.conta_tablet
     where p.conversa_id = new.conversa_id
       and p.saiu_em is null
  loop
    perform realtime.send(
      v_sinal || jsonb_build_object(
        'menciona',
        new.autor_id is distinct from v_p.usuario_id
        and (new.tipo = 'mencao' or v_todos
             or coalesce(new.dados -> 'mencoes' ? v_p.usuario_id::text, false)),
        'arquivada', v_p.arquivada,
        'silenciada', v_p.silenciada),
      'mensagem', 'plt-chat-u:' || v_p.usuario_id::text, true);
  end loop;

  return null;
end;
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_observacao_avisar(p_pedido_id bigint)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_setor bigint;
begin
  -- SESSAO-75: o sinal ao vivo de quem está num teste do modo espião não sai para ninguém
  if plt_privado.fn_espiao_atual() is not null then
    return;
  end if;
  -- o quadro (e o tablet) de cada setor de produção com peça viva do pedido — o
  -- canal que eles já ouvem (fn_avisar_setor: um "mudou" por setor por transação)
  for v_setor in
    select distinct u.setor_atual_id
      from public.plt_cards u
     where u.pedido_id = p_pedido_id and u.tipo = 'unidade'
       and u.arquivado_em is null and u.setor_atual_id is not null
  loop
    perform plt_privado.fn_avisar_setor(v_setor);
  end loop;
  -- a janela aberta de cada peça viva: o canal do card (o mesmo da conversa —
  -- tópico estreito, payload mínimo); a janela relê ao ouvir 'card_mudou'
  if to_regprocedure('realtime.send(jsonb,text,text,boolean)') is not null then
    perform realtime.send(jsonb_build_object('card_id', u.id), 'card_mudou', 'plt-card:' || u.id, true)
       from public.plt_cards u
      where u.pedido_id = p_pedido_id and u.tipo = 'unidade' and u.arquivado_em is null;
  end if;
  -- o PCP (a linha do item e a janela de liberar mostram a observação — bloco B)
  if exists (select 1 from public.plt_cards c
              where c.pedido_id = p_pedido_id and c.tipo = 'pedido' and c.arquivado_em is null) then
    perform plt_privado.fn_avisar('pcp');
  end if;
end;
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_transmitir_mensagem_do_card()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
begin
  -- SESSAO-75: o sinal ao vivo de quem está num teste do modo espião não sai para ninguém
  if plt_privado.fn_espiao_atual() is not null then
    return null;
  end if;
  if to_regprocedure('realtime.send(jsonb,text,text,boolean)') is null then
    return null;
  end if;
  perform realtime.send(
    jsonb_build_object(
      'id', new.evento_id, 'card_id', new.card_id, 'autor_id', new.autor_id,
      'autor_nome', (select u.nome from public.plt_usuarios u where u.id = new.autor_id),
      'autor_foto', (select u.foto_caminho from public.plt_usuarios u where u.id = new.autor_id),
      'texto', case when new.apagada_em is null then new.texto end,
      'mencoes', coalesce((select jsonb_agg(jsonb_build_object('id', u.id, 'nome', u.nome))
                             from public.plt_usuarios u where u.id = any (new.mencoes)), '[]'::jsonb),
      'criada_em', new.criada_em, 'editada_em', new.editada_em, 'apagada_em', new.apagada_em),
    case when tg_op = 'INSERT' then 'mensagem' else 'mensagem_mudou' end,
    'plt-card:' || new.card_id, true);
  return null;
end;
$function$;
