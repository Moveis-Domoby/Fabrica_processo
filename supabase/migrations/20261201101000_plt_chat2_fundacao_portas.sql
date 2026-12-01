-- ============================================================================
-- SESSAO-60 · Chat 2.0 · Fundação — 2/3: as portas
--
--   escrever: plt_fn_chat_enviar_v2 (a porta única; a antiga passa a chamá-la
--             por dentro), plt_fn_chat_encaminhar, plt_fn_chat_reagir,
--             plt_fn_chat_favoritar, plt_fn_chat_fixar_mensagem,
--             plt_fn_chat_preferir (fixar/arquivar/silenciar/não lida),
--             plt_fn_chat_marcar_lida (recriada: desmarca a "não lida" e avisa
--             o ✓✓)
--   ler:      plt_fn_chat_conversas_v2 (fixadas + 15, filtros, busca),
--             plt_fn_chat_mensagens_v2 (30, uma consulta), plt_fn_chat_reacoes
--             (quem reagiu), plt_fn_chat_favoritas, plt_fn_chat_leitores
--             (dados da mensagem), plt_fn_chat_buscar
--
-- As portas de hoje (plt_fn_chat_conversas, plt_fn_chat_mensagens,
-- plt_fn_chat_enviar) continuam com a MESMA forma: o site de hoje funciona
-- com este banco (P1 só vale para as portas novas).
-- Toda leitura confere participação: quem não participa não lê nada.
-- ============================================================================
set local lock_timeout = '5s';

-- ----------------------------------------------------------------------------
-- Escrever
-- ----------------------------------------------------------------------------

-- A porta única de envio (guia §4.2). Devolve a mensagem pronta para a tela —
-- quem envia não relê nada. O mesmo p_cliente_id duas vezes = a mesma mensagem.
create or replace function public.plt_fn_chat_enviar_v2(
  p_conversa_id bigint,
  p_tipo        text    default 'texto',
  p_texto       text    default null,
  p_dados       jsonb   default null,
  p_resposta_a  bigint  default null,
  p_cliente_id  uuid    default null,
  p_encaminhada boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu      uuid := plt_privado.fn_usuario_atual();
  v_tipo    text := coalesce(nullif(btrim(p_tipo), ''), 'texto');
  v_texto   text := btrim(coalesce(p_texto, ''));
  v_dados   jsonb := p_dados;
  v_conv    text;
  v_mencoes jsonb;
  v_r       record;
begin
  if v_eu is null or not plt_privado.fn_chat_participa(p_conversa_id) then
    raise exception 'Você não participa desta conversa.' using errcode = 'insufficient_privilege';
  end if;

  select c.tipo into v_conv from public.plt_chat_conversas c where c.id = p_conversa_id;

  if not plt_privado.fn_chat_pode_escrever(p_conversa_id, v_eu) then
    if v_conv = 'avisos' then
      raise exception 'Nos Avisos gerais só escreve quem o admin liberou.'
        using errcode = 'insufficient_privilege';
    end if;
    if v_conv = 'particular' then
      raise exception 'Esta conversa ficou só de leitura: a outra pessoa não está mais ativa na plataforma.'
        using errcode = 'insufficient_privilege';
    end if;
    raise exception 'Nesta conversa você não pode enviar mensagens.' using errcode = 'insufficient_privilege';
  end if;

  -- O que a pessoa envia; sistema, chamada, aniversário e menção do card são
  -- gravados pela maquinaria de cada frente, nunca por esta porta.
  if v_tipo not in ('texto', 'anexo', 'audio', 'figurinha', 'enquete') then
    raise exception 'Este tipo de mensagem não se envia por aqui.' using errcode = 'check_violation';
  end if;
  if v_tipo in ('texto', 'enquete') and v_texto = '' then
    raise exception 'Escreva a mensagem antes de enviar.' using errcode = 'check_violation';
  end if;
  if char_length(v_texto) > 2000 then
    raise exception 'Mensagem longa demais — o limite é de 2.000 caracteres.' using errcode = 'check_violation';
  end if;

  -- Menções: só de quem participa (o resto cai calado); @todos só para quem pode.
  if v_tipo = 'texto' and v_dados is not null then
    perform plt_privado.fn_chat_validar_texto(v_dados);
    if coalesce((v_dados ->> 'todos')::boolean, false)
       and not plt_privado.fn_chat_pode_mencionar_todos(p_conversa_id, v_eu) then
      raise exception 'Nesta conversa você não pode mencionar todos.' using errcode = 'insufficient_privilege';
    end if;
    select coalesce(jsonb_agg(distinct to_jsonb(p.usuario_id::text)), '[]'::jsonb) into v_mencoes
      from public.plt_chat_participantes p
     where p.conversa_id = p_conversa_id and p.saiu_em is null and p.usuario_id <> v_eu
       and p.usuario_id::text in (select jsonb_array_elements_text(coalesce(v_dados -> 'mencoes', '[]'::jsonb)));
    v_dados := jsonb_strip_nulls(jsonb_build_object(
      'mencoes', case when jsonb_array_length(v_mencoes) > 0 then v_mencoes end,
      'todos',   case when coalesce((v_dados ->> 'todos')::boolean, false) then true end));
    if v_dados = '{}'::jsonb then
      v_dados := null;
    end if;
  end if;

  select * into v_r
    from plt_privado.fn_chat_inserir(p_conversa_id, v_eu, v_tipo, v_texto, v_dados,
                                     p_resposta_a, p_cliente_id, coalesce(p_encaminhada, false));

  -- D-40: aviso geral publicado vai para a trilha — sem o conteúdo (uma vez só,
  -- mesmo com o envio repetido).
  if v_r.nova and v_conv = 'avisos' then
    insert into public.plt_logs_atividade (usuario_id, acao, contexto)
    values (v_eu, 'chat_aviso_publicado',
            jsonb_build_object('conversa_id', p_conversa_id, 'mensagem_id', (v_r.mensagem).id));
  end if;

  return plt_privado.fn_chat_mensagem_json(v_r.mensagem, v_eu);
end;
$$;

comment on function public.plt_fn_chat_enviar_v2(bigint, text, text, jsonb, bigint, uuid, boolean) is
  'SESSAO-60 (Chat 2.0): a porta ÚNICA de envio — confere participação, permissão, tipo e dados (validador por tipo), citada da mesma conversa, envio idempotente pelo cliente_id; devolve a mensagem pronta (o formato da página).';

-- A porta de antes (recriada a partir da vigente, 20260927180000 — mesma
-- forma): agora chama a nova por dentro (uma regra só).
create or replace function public.plt_fn_chat_enviar(p_conversa_id bigint, p_texto text)
returns table (
  id          bigint,
  conversa_id bigint,
  autor_id    uuid,
  autor_nome  text,
  autor_foto  text,
  tipo        text,
  texto       text,
  criada_em   timestamptz
)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
#variable_conflict use_column
declare
  v_m jsonb;
begin
  v_m := public.plt_fn_chat_enviar_v2(p_conversa_id, 'texto', p_texto);
  return query
  select (v_m ->> 'id')::bigint, (v_m ->> 'conversa_id')::bigint, (v_m ->> 'autor_id')::uuid,
         v_m ->> 'autor_nome', v_m ->> 'autor_foto', v_m ->> 'tipo', v_m ->> 'texto',
         (v_m ->> 'criada_em')::timestamptz;
end;
$$;

-- Encaminhar para até 5 conversas de uma vez: o servidor copia a original
-- (o anexo não se duplica — os dados apontam o mesmo arquivo; a frente de
-- arquivos garante a leitura). Idempotente por destino (o cliente_id de cada
-- um sai do cliente_id do gesto + a conversa).
create or replace function public.plt_fn_chat_encaminhar(
  p_mensagem_id bigint,
  p_conversas   bigint[],
  p_cliente_id  uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu      uuid := plt_privado.fn_usuario_atual();
  v_orig    public.plt_chat_mensagens%rowtype;
  v_destino bigint;
  v_dados   jsonb;
  v_r       record;
  v_saida   jsonb := '[]'::jsonb;
  v_lista   bigint[];
begin
  select * into v_orig from public.plt_chat_mensagens m where m.id = p_mensagem_id;
  if not found or v_eu is null or not plt_privado.fn_chat_participa(v_orig.conversa_id) then
    raise exception 'Mensagem não encontrada.' using errcode = 'no_data_found';
  end if;
  if v_orig.apagada_em is not null then
    raise exception 'Mensagem apagada não se encaminha.' using errcode = 'check_violation';
  end if;
  if v_orig.tipo not in ('texto', 'anexo', 'audio', 'figurinha') then
    raise exception 'Este tipo de mensagem não se encaminha.' using errcode = 'check_violation';
  end if;
  select array_agg(distinct d) into v_lista from unnest(coalesce(p_conversas, '{}'::bigint[])) as d where d is not null;
  if coalesce(cardinality(v_lista), 0) = 0 then
    raise exception 'Escolha para onde encaminhar.' using errcode = 'check_violation';
  end if;
  if cardinality(v_lista) > 5 then
    raise exception 'Encaminhe para no máximo 5 conversas de uma vez.' using errcode = 'check_violation';
  end if;
  -- as menções não viajam (seriam de outra conversa)
  v_dados := case when v_orig.tipo = 'texto' then null else v_orig.dados end;

  foreach v_destino in array v_lista loop
    if not plt_privado.fn_chat_participa(v_destino)
       or not plt_privado.fn_chat_pode_escrever(v_destino, v_eu) then
      raise exception 'Você não pode enviar mensagens numa das conversas escolhidas.'
        using errcode = 'insufficient_privilege';
    end if;
    select * into v_r
      from plt_privado.fn_chat_inserir(
             v_destino, v_eu, v_orig.tipo, v_orig.texto, v_dados, null,
             case when p_cliente_id is null then null
                  else md5(p_cliente_id::text || ':' || v_destino::text)::uuid end,
             true);
    -- D-40: aviso encaminhado para os Avisos gerais também vai para a trilha —
    -- sem o conteúdo, uma vez só (o mesmo registro da porta de envio)
    if v_r.nova and exists (select 1 from public.plt_chat_conversas c where c.id = v_destino and c.tipo = 'avisos') then
      insert into public.plt_logs_atividade (usuario_id, acao, contexto)
      values (v_eu, 'chat_aviso_publicado',
              jsonb_build_object('conversa_id', v_destino, 'mensagem_id', (v_r.mensagem).id, 'encaminhada', true));
    end if;
    v_saida := v_saida || jsonb_build_object('conversa_id', v_destino, 'mensagem_id', (v_r.mensagem).id);
  end loop;
  return v_saida;
end;
$$;

-- Reagir (P5): 1 por pessoa por mensagem; o mesmo emoji de novo TIRA; outro TROCA;
-- vazio tira. Devolve a reação que ficou (nula = nenhuma).
create or replace function public.plt_fn_chat_reagir(p_mensagem_id bigint, p_emoji text)
returns text
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu    uuid := plt_privado.fn_usuario_atual();
  v_msg   public.plt_chat_mensagens%rowtype;
  v_emoji text := nullif(btrim(coalesce(p_emoji, '')), '');
  v_antes text;
  v_novo  text;
  v_nome  text;
begin
  select * into v_msg from public.plt_chat_mensagens m where m.id = p_mensagem_id;
  if not found or v_eu is null or not plt_privado.fn_chat_participa(v_msg.conversa_id) then
    raise exception 'Mensagem não encontrada.' using errcode = 'no_data_found';
  end if;
  if v_msg.apagada_em is not null or v_msg.tipo = 'sistema' then
    raise exception 'Nesta mensagem não dá para reagir.' using errcode = 'check_violation';
  end if;
  if v_emoji is not null and (octet_length(v_emoji) > 64 or char_length(v_emoji) > 16
                               or v_emoji ~ '[A-Za-z<>&"''`\\[:space:]]') then
    raise exception 'Reaja com um emoji.' using errcode = 'check_violation';
  end if;

  select r.emoji into v_antes from public.plt_chat_reacoes r
   where r.mensagem_id = p_mensagem_id and r.usuario_id = v_eu
   for update;

  if v_emoji is null or v_emoji = v_antes then
    delete from public.plt_chat_reacoes r where r.mensagem_id = p_mensagem_id and r.usuario_id = v_eu;
    v_novo := null;
  else
    insert into public.plt_chat_reacoes (mensagem_id, usuario_id, emoji)
    values (p_mensagem_id, v_eu, v_emoji)
    on conflict (mensagem_id, usuario_id) do update set emoji = excluded.emoji, criada_em = now();
    v_novo := v_emoji;
  end if;

  if v_novo is distinct from v_antes then
    perform plt_privado.fn_chat_sinal_conversa(v_msg.conversa_id, 'reacao',
      jsonb_build_object('conversa_id', v_msg.conversa_id, 'mensagem_id', p_mensagem_id,
                         'usuario_id', v_eu, 'emoji', v_novo, 'anterior', v_antes));
    -- o autor fica sabendo (a frente de notificações decide se avisa)
    if v_novo is not null and v_msg.autor_id is not null and v_msg.autor_id <> v_eu then
      select u.nome into v_nome from public.plt_usuarios u where u.id = v_eu;
      perform plt_privado.fn_chat_sinal(v_msg.autor_id, 'reacao',
        jsonb_build_object('conversa_id', v_msg.conversa_id, 'mensagem_id', p_mensagem_id,
                           'usuario_id', v_eu, 'usuario_nome', v_nome, 'emoji', v_novo));
    end if;
  end if;
  return v_novo;
end;
$$;

-- Favoritar (pessoal). Devolve se ficou favorita. As outras abas da pessoa
-- ficam sabendo pelo canal dela.
create or replace function public.plt_fn_chat_favoritar(p_mensagem_id bigint, p_favorita boolean)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu  uuid := plt_privado.fn_usuario_atual();
  v_msg public.plt_chat_mensagens%rowtype;
begin
  select * into v_msg from public.plt_chat_mensagens m where m.id = p_mensagem_id;
  if not found or v_eu is null or not plt_privado.fn_chat_participa(v_msg.conversa_id) then
    raise exception 'Mensagem não encontrada.' using errcode = 'no_data_found';
  end if;
  if coalesce(p_favorita, false) then
    if v_msg.apagada_em is not null or v_msg.tipo = 'sistema' then
      raise exception 'Esta mensagem não pode ser favoritada.' using errcode = 'check_violation';
    end if;
    insert into public.plt_chat_favoritas (usuario_id, mensagem_id) values (v_eu, p_mensagem_id)
    on conflict do nothing;
  else
    delete from public.plt_chat_favoritas f where f.usuario_id = v_eu and f.mensagem_id = p_mensagem_id;
  end if;
  perform plt_privado.fn_chat_sinal(v_eu, 'favorita',
    jsonb_build_object('conversa_id', v_msg.conversa_id, 'mensagem_id', p_mensagem_id,
                       'favorita', coalesce(p_favorita, false)));
  return coalesce(p_favorita, false);
end;
$$;

-- Fixar/desafixar mensagem (P4): até 3 por conversa; quem pode, pela regra
-- da conversa. A faixa do topo muda ao vivo para quem está com ela aberta.
create or replace function public.plt_fn_chat_fixar_mensagem(p_mensagem_id bigint, p_fixar boolean)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu   uuid := plt_privado.fn_usuario_atual();
  v_msg  public.plt_chat_mensagens%rowtype;
  v_qtd  integer;
  v_nome text;
begin
  select * into v_msg from public.plt_chat_mensagens m where m.id = p_mensagem_id;
  if not found or v_eu is null or not plt_privado.fn_chat_participa(v_msg.conversa_id) then
    raise exception 'Mensagem não encontrada.' using errcode = 'no_data_found';
  end if;
  if not plt_privado.fn_chat_pode_fixar_mensagem(v_msg.conversa_id, v_eu) then
    raise exception 'Nesta conversa, só quem administra fixa mensagens.' using errcode = 'insufficient_privilege';
  end if;
  -- uma fixação por vez na conversa (a conta do limite não escapa)
  perform 1 from public.plt_chat_conversas c where c.id = v_msg.conversa_id for update;

  if coalesce(p_fixar, false) then
    if v_msg.apagada_em is not null then
      raise exception 'Mensagem apagada não se fixa.' using errcode = 'check_violation';
    end if;
    if exists (select 1 from public.plt_chat_fixadas f where f.mensagem_id = p_mensagem_id) then
      return;
    end if;
    select count(*)::int into v_qtd from public.plt_chat_fixadas f where f.conversa_id = v_msg.conversa_id;
    if v_qtd >= 3 then
      raise exception 'Esta conversa já tem 3 mensagens fixadas. Desafixe uma para fixar esta.'
        using errcode = 'check_violation';
    end if;
    insert into public.plt_chat_fixadas (mensagem_id, conversa_id, fixada_por)
    values (p_mensagem_id, v_msg.conversa_id, v_eu);
  else
    delete from public.plt_chat_fixadas f where f.mensagem_id = p_mensagem_id;
    if not found then
      return;
    end if;
  end if;

  select u.nome into v_nome from public.plt_usuarios u where u.id = v_eu;
  perform plt_privado.fn_chat_sinal_conversa(v_msg.conversa_id, 'fixada',
    jsonb_build_object(
      'conversa_id', v_msg.conversa_id, 'mensagem_id', p_mensagem_id,
      'fixada', coalesce(p_fixar, false), 'fixada_por_nome', v_nome, 'fixada_em', now(),
      'autor_nome', (select coalesce(u.nome, 'Sistema') from (select 1) um
                       left join public.plt_usuarios u on u.id = v_msg.autor_id),
      'tipo', v_msg.tipo, 'texto', left(v_msg.texto, 120),
      'previa_dados', plt_privado.fn_chat_previa_dados(v_msg.tipo, v_msg.dados)));
end;
$$;

-- As preferências da pessoa na conversa (só dela). Devolve o estado novo; as
-- outras abas dela ficam sabendo (conversa_alterada).
--   fixar (P3: até 5, a ordem de fixação) · desafixar · arquivar (desafixa;
--   os Avisos gerais não arquivam) · desarquivar · silenciar (p_ate: até
--   quando; 'infinity' = sempre) · dessilenciar · nao_lida · lida
create or replace function public.plt_fn_chat_preferir(
  p_conversa_id bigint,
  p_acao        text,
  p_ate         timestamptz default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu    uuid := plt_privado.fn_usuario_atual();
  v_tipo  text;
  v_qtd   integer;
  v_p     public.plt_chat_participantes%rowtype;
  v_ult   bigint;
  v_saida jsonb;
begin
  if v_eu is null or not plt_privado.fn_chat_participa(p_conversa_id) then
    raise exception 'Você não participa desta conversa.' using errcode = 'insufficient_privilege';
  end if;
  select c.tipo into v_tipo from public.plt_chat_conversas c where c.id = p_conversa_id;
  -- as fixações da pessoa, uma por vez (duas abas não passam de 5)
  perform pg_advisory_xact_lock(hashtextextended('plt_chat_fixar:' || v_eu::text, 0));

  case p_acao
    when 'fixar' then
      if exists (select 1 from public.plt_chat_participantes p
                  where p.conversa_id = p_conversa_id and p.usuario_id = v_eu and p.fixada_em is not null) then
        null;                                   -- já fixada: nada muda
      else
        select count(*)::int into v_qtd from public.plt_chat_participantes p
         where p.usuario_id = v_eu and p.saiu_em is null and p.fixada_em is not null;
        if v_qtd >= 5 then
          raise exception 'Você já tem 5 conversas fixadas. Desafixe uma para fixar esta.'
            using errcode = 'check_violation';
        end if;
        update public.plt_chat_participantes p
           set fixada_em = clock_timestamp(), arquivada_ate = null
         where p.conversa_id = p_conversa_id and p.usuario_id = v_eu;
      end if;
    when 'desafixar' then
      update public.plt_chat_participantes p set fixada_em = null
       where p.conversa_id = p_conversa_id and p.usuario_id = v_eu;
    when 'arquivar' then
      if v_tipo = 'avisos' then
        raise exception 'Os Avisos gerais não se arquivam.' using errcode = 'check_violation';
      end if;
      select coalesce(max(m.id), 0) into v_ult from public.plt_chat_mensagens m where m.conversa_id = p_conversa_id;
      update public.plt_chat_participantes p set arquivada_ate = v_ult, fixada_em = null
       where p.conversa_id = p_conversa_id and p.usuario_id = v_eu;
    when 'desarquivar' then
      update public.plt_chat_participantes p set arquivada_ate = null
       where p.conversa_id = p_conversa_id and p.usuario_id = v_eu;
    when 'silenciar' then
      if p_ate is null or p_ate <= now() or (p_ate <> 'infinity' and p_ate > now() + interval '1 year') then
        raise exception 'Escolha por quanto tempo silenciar.' using errcode = 'check_violation';
      end if;
      update public.plt_chat_participantes p set silenciada_ate = p_ate
       where p.conversa_id = p_conversa_id and p.usuario_id = v_eu;
    when 'dessilenciar' then
      update public.plt_chat_participantes p set silenciada_ate = null
       where p.conversa_id = p_conversa_id and p.usuario_id = v_eu;
    when 'nao_lida' then
      update public.plt_chat_participantes p set marcada_nao_lida = true
       where p.conversa_id = p_conversa_id and p.usuario_id = v_eu;
    when 'lida' then
      update public.plt_chat_participantes p set marcada_nao_lida = false
       where p.conversa_id = p_conversa_id and p.usuario_id = v_eu and p.marcada_nao_lida;
    else
      raise exception 'Ação desconhecida.' using errcode = 'check_violation';
  end case;

  select * into v_p from public.plt_chat_participantes p
   where p.conversa_id = p_conversa_id and p.usuario_id = v_eu;
  select max(m.id) into v_ult from public.plt_chat_mensagens m where m.conversa_id = p_conversa_id;
  v_saida := jsonb_build_object(
    'conversa_id', p_conversa_id,
    'fixada_em', v_p.fixada_em,
    'arquivada', v_p.arquivada_ate is not null
                 and (coalesce(v_ult, 0) <= v_p.arquivada_ate or coalesce(v_p.silenciada_ate > now(), false)),
    'silenciada_ate', v_p.silenciada_ate,
    'marcada_nao_lida', v_p.marcada_nao_lida);
  perform plt_privado.fn_chat_sinal(v_eu, 'conversa_alterada', v_saida);
  return v_saida;
end;
$$;

-- Marcar como lida (recriada a partir da vigente, 20260927180000 — mesma
-- forma): + desmarca a "não lida" e, se o ponteiro mais atrasado andou,
-- avisa a conversa (✓✓).
create or replace function public.plt_fn_chat_marcar_lida(p_conversa_id bigint, p_ate_id bigint)
returns bigint
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu     uuid := plt_privado.fn_usuario_atual();
  v_antes  bigint;
  v_ate    bigint;
  v_novo   bigint;
  v_marca  boolean;
  v_min    bigint;
begin
  if v_eu is null or not plt_privado.fn_chat_participa(p_conversa_id) then
    raise exception 'Você não participa desta conversa.' using errcode = 'insufficient_privilege';
  end if;

  select x.ultima_lida_id, x.marcada_nao_lida into v_antes, v_marca
    from public.plt_chat_participantes x
   where x.conversa_id = p_conversa_id and x.usuario_id = v_eu;

  select max(m.id) into v_ate
    from public.plt_chat_mensagens m
   where m.conversa_id = p_conversa_id
     and m.id <= coalesce(p_ate_id, 0);

  v_novo := greatest(v_antes, coalesce(v_ate, 0));
  if v_novo > v_antes or v_marca then
    v_min := plt_privado.fn_chat_min_lida(p_conversa_id);
    update public.plt_chat_participantes x
       set ultima_lida_id = v_novo, marcada_nao_lida = false
     where x.conversa_id = p_conversa_id
       and x.usuario_id = v_eu;
    perform plt_privado.fn_chat_sinal(v_eu, 'lida',
      jsonb_build_object('conversa_id', p_conversa_id, 'ultima_lida_id', v_novo));
    if v_novo > v_antes then
      perform plt_privado.fn_chat_avisar_min_lida(p_conversa_id, v_min);
    end if;
  end if;

  return v_novo;
end;
$$;

-- ----------------------------------------------------------------------------
-- Ler
-- ----------------------------------------------------------------------------

-- A lista de conversas 2.0 (P1: 15 por página; P3: as fixadas, até 5, vêm
-- na 1ª página, na ordem de fixação, ANTES da página normal). Filtros:
-- todas | nao_lidas | grupos | canais | particulares | mencoes | arquivadas.
-- Busca pelo nome da conversa ou da pessoa. A arquivada volta para a lista
-- quando chega mensagem nova (salvo silenciada). Silenciada não soma no badge
-- — menos as menções a você. A 1ª página traz o total (o badge) e quantas
-- estão arquivadas (a linha "Arquivadas" no fim da lista).
-- ↪️ SESSAO-65: a frente de grupos acrescenta colunas no fim desta porta
-- (20261201131000) — o drop deixa esta migration rodar de novo depois dela.
drop function if exists public.plt_fn_chat_conversas_v2(text, text, timestamptz, bigint, integer, bigint);
create or replace function public.plt_fn_chat_conversas_v2(
  p_filtro      text        default 'todas',
  p_busca       text        default null,
  p_antes_em    timestamptz default null,
  p_antes_id    bigint      default null,
  p_limite      integer     default 15,
  p_conversa_id bigint      default null
)
returns table (
  conversa_id         bigint,
  tipo                text,
  titulo              text,
  foto_caminho        text,
  outro_id            uuid,
  outro_ativo         boolean,
  papel               text,
  pode_escrever       boolean,
  administra          boolean,
  membros             integer,
  atividade_em        timestamptz,
  ultima_id           bigint,
  ultima_previa       text,
  ultima_autor_id     uuid,
  ultima_autor_nome   text,
  ultima_tipo         text,
  ultima_previa_dados jsonb,
  ultima_apagada      boolean,
  ultima_lida_id      bigint,
  nao_lidas           integer,
  mencoes_nao_lidas   integer,
  fixada_em           timestamptz,
  arquivada           boolean,
  silenciada_ate      timestamptz,
  marcada_nao_lida    boolean,
  total_nao_lidas     integer,
  arquivadas          integer
)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
#variable_conflict use_column
declare
  v_eu       uuid := plt_privado.fn_usuario_atual();
  v_filtro   text := coalesce(nullif(btrim(p_filtro), ''), 'todas');
  v_busca    text := nullif(replace(replace(plt_privado.fn_chat_sem_acento(btrim(coalesce(p_busca, ''))), '%', ''), '_', ''), '');
  v_lim      integer := least(greatest(coalesce(p_limite, 15), 1), 30);
  v_primeira boolean := p_antes_em is null and p_conversa_id is null;
begin
  if v_eu is null then
    raise exception 'Sessão sem cadastro ativo na plataforma.' using errcode = 'insufficient_privilege';
  end if;
  if v_filtro not in ('todas', 'nao_lidas', 'grupos', 'canais', 'particulares', 'mencoes', 'arquivadas') then
    raise exception 'Filtro desconhecido.' using errcode = 'check_violation';
  end if;

  return query
  with minhas as (
    select c.id, c.tipo, c.nome, c.criada_em, p.papel, p.ultima_lida_id,
           p.fixada_em, p.arquivada_ate, p.silenciada_ate, p.marcada_nao_lida
      from public.plt_chat_participantes p
      join public.plt_chat_conversas c on c.id = p.conversa_id
     where p.usuario_id = v_eu
       and p.saiu_em is null
       and (p_conversa_id is null or c.id = p_conversa_id)
  ), base as (
    select mi.*, u.id as u_id, u.texto as u_texto, u.autor_id as u_autor, u.tipo as u_tipo,
           u.dados as u_dados, u.apagada_em as u_apagada,
           coalesce(u.criada_em, mi.criada_em) as atividade,
           o.id as o_id, o.nome as o_nome, o.foto_caminho as o_foto, o.ativo as o_ativo,
           coalesce(mi.silenciada_ate > now(), false) as silenciada,
           (mi.arquivada_ate is not null
            and (coalesce(u.id, 0) <= mi.arquivada_ate or coalesce(mi.silenciada_ate > now(), false))) as arquivada_ef
      from minhas mi
      left join lateral (
        select m.id, m.texto, m.autor_id, m.tipo, m.dados, m.apagada_em, m.criada_em
          from public.plt_chat_mensagens m
         where m.conversa_id = mi.id
         order by m.id desc
         limit 1
      ) u on true
      left join lateral (
        select x.id, x.nome, x.foto_caminho, x.ativo
          from public.plt_chat_participantes y
          join public.plt_usuarios x on x.id = y.usuario_id
         where mi.tipo = 'particular'
           and v_busca is not null      -- revisão r1: sem busca, só as linhas da página procuram (no fim)
           and y.conversa_id = mi.id
           and y.usuario_id <> v_eu
         limit 1
      ) o on true
     -- particular sem mensagem nenhuma não aparece (salvo fixada ou aberta por link)
     where mi.tipo <> 'particular' or u.id is not null or p_conversa_id is not null or mi.fixada_em is not null
  ), contadas as (
    select b.*,
           case when b.tipo = 'particular' then b.o_nome else b.nome end as tit,
           n.qtd as nl,
           -- as menções só se contam onde fazem falta já aqui: a silenciada (o
           -- badge) e o filtro "Menções"; as linhas da página contam no fim
           mm.qtd as mn,
           ((b.silenciada or v_filtro = 'mencoes') and n.qtd > 0) as mn_contado
      from base b
      -- revisão r1: as não lidas saem SÓ do índice (conversa, id) com o autor
      -- incluído — sem ler a mensagem (Index Only Scan)
      cross join lateral (
        select count(*)::int as qtd
          from (select 1
                  from public.plt_chat_mensagens m
                 where m.conversa_id = b.id
                   and m.id > b.ultima_lida_id
                   and m.autor_id is distinct from v_eu
                 limit 100) x
      ) n
      cross join lateral (
        select count(*)::int as qtd
          from (select 1
                  from public.plt_chat_mensagens m
                 where (b.silenciada or v_filtro = 'mencoes')
                   and n.qtd > 0
                   and m.conversa_id = b.id
                   and m.id > b.ultima_lida_id
                   and m.autor_id is distinct from v_eu
                   and (m.tipo = 'mencao'
                     or coalesce((m.dados ->> 'todos')::boolean, false)
                     or coalesce(m.dados -> 'mencoes' ? v_eu::text, false))
                 limit 100) y
      ) mm
  ), totais as (
    select coalesce(sum(case when k.silenciada then coalesce(k.mn, 0) else k.nl end), 0)::int
             + count(*) filter (where k.marcada_nao_lida and k.nl = 0 and not k.silenciada)::int as total,
           count(*) filter (where k.arquivada_ef)::int as arq
      from contadas k
     where v_primeira
  ), filtradas as (
    select k.*,
           row_number() over (partition by k.fixada_em is null order by k.atividade desc, k.id desc) as rn
      from contadas k
     where (p_conversa_id is not null
            or case
                 when v_filtro = 'arquivadas' then k.arquivada_ef
                 else not k.arquivada_ef and case v_filtro
                   when 'todas'        then true
                   when 'nao_lidas'    then k.nl > 0 or k.marcada_nao_lida
                   when 'grupos'       then k.tipo = 'canal'
                   when 'canais'       then k.tipo = 'avisos'
                   when 'particulares' then k.tipo = 'particular'
                   when 'mencoes'      then k.mn > 0
                 end
               end)
       and (v_busca is null or plt_privado.fn_chat_sem_acento(coalesce(k.tit, '')) like '%' || v_busca || '%')
       and (p_conversa_id is not null
            or (v_primeira and k.fixada_em is not null and v_filtro <> 'arquivadas')
            or (k.fixada_em is null
                and (p_antes_em is null or (k.atividade, k.id) < (p_antes_em, coalesce(p_antes_id, 0)))))
  )
  select f.id,
         f.tipo,
         case when f.tipo = 'particular' then op.nome else f.nome end,
         case when f.tipo = 'particular' then op.foto_caminho end,
         op.id,
         op.ativo,
         f.papel,
         plt_privado.fn_chat_pode_escrever(f.id, v_eu),
         plt_privado.fn_chat_administra(f.id, v_eu),
         (select count(*)::int from public.plt_chat_participantes x
           where x.conversa_id = f.id and x.saiu_em is null),
         f.atividade,
         f.u_id,
         case when f.u_apagada is null then left(f.u_texto, 80) end,
         f.u_autor,
         case when f.u_id is not null then coalesce(ua.nome, 'Sistema') end,
         f.u_tipo,
         case when f.u_apagada is null then plt_privado.fn_chat_previa_dados(f.u_tipo, f.u_dados) end,
         f.u_apagada is not null,
         f.ultima_lida_id,
         f.nl,
         case when f.mn_contado or f.nl = 0 then coalesce(f.mn, 0)
              else (select count(*)::int
                      from (select 1
                              from public.plt_chat_mensagens m
                             where m.conversa_id = f.id
                               and m.id > f.ultima_lida_id
                               and m.autor_id is distinct from v_eu
                               and (m.tipo = 'mencao'
                     or coalesce((m.dados ->> 'todos')::boolean, false)
                     or coalesce(m.dados -> 'mencoes' ? v_eu::text, false))
                             limit 100) z)
         end,
         f.fixada_em,
         f.arquivada_ef,
         f.silenciada_ate,
         f.marcada_nao_lida,
         case when v_primeira then (select t.total from totais t) end,
         case when v_primeira then (select t.arq from totais t) end
    from filtradas f
    left join public.plt_usuarios ua on ua.id = f.u_autor
    left join lateral (
      select x.id, x.nome, x.foto_caminho, x.ativo
        from public.plt_chat_participantes y
        join public.plt_usuarios x on x.id = y.usuario_id
       where f.tipo = 'particular'
         and y.conversa_id = f.id
         and y.usuario_id <> v_eu
       limit 1
    ) op on true
   where f.fixada_em is not null and p_conversa_id is null and v_primeira
      or f.rn <= v_lim
      or p_conversa_id is not null
   order by (f.fixada_em is null), f.fixada_em, f.atividade desc, f.id desc;
end;
$$;

comment on function public.plt_fn_chat_conversas_v2(text, text, timestamptz, bigint, integer, bigint) is
  'SESSAO-60 (Chat 2.0): a lista de conversas — as fixadas (até 5, ordem de fixação) na 1ª página + 15 por página (cursor atividade+id), filtros, busca pelo nome; a 1ª página traz o total do badge (silenciada só conta menção) e quantas estão arquivadas. Só as conversas de que a pessoa participa.';

-- A página de mensagens 2.0 (P1: 30), numa consulta: os dados, a prévia da
-- citada, as reações AGREGADAS, a minha favorita e, na 1ª página, a faixa das
-- fixadas. Para o ✓✓: min_lida (mensagem MINHA com id <= min_lida = lida por
-- todos). Para a divisória "N não lidas": o meu ponteiro.
-- p_ate_id: "ir até a mensagem" (a citada, a favorita, a busca) — traz de uma
-- vez tudo entre a página carregada e ela (até 300), sem buraco no meio.
create or replace function public.plt_fn_chat_mensagens_v2(
  p_conversa_id bigint,
  p_antes_id    bigint  default null,
  p_limite      integer default 30,
  p_ate_id      bigint  default null
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu    uuid := plt_privado.fn_usuario_atual();
  v_admin boolean := plt_privado.fn_eh_admin();
  v_lim   integer := least(greatest(coalesce(p_limite, 30), 1), 50);
  v_qtd   integer;
  v_msgs  jsonb;
  v_fix   jsonb;
  v_meu   public.plt_chat_participantes%rowtype;
begin
  if v_eu is null or not plt_privado.fn_chat_participa(p_conversa_id) then
    raise exception 'Você não participa desta conversa.' using errcode = 'insufficient_privilege';
  end if;

  if p_ate_id is not null then
    if not exists (select 1 from public.plt_chat_mensagens m
                    where m.id = p_ate_id and m.conversa_id = p_conversa_id) then
      raise exception 'Mensagem não encontrada nesta conversa.' using errcode = 'no_data_found';
    end if;
    select count(*)::int into v_qtd
      from (select 1 from public.plt_chat_mensagens m
             where m.conversa_id = p_conversa_id and m.id >= p_ate_id
               and (p_antes_id is null or m.id < p_antes_id)
             limit 301) x;
    if v_qtd > 300 then
      raise exception 'Essa mensagem é antiga demais para pular até ela. Use a busca da conversa para achar o trecho.'
        using errcode = 'program_limit_exceeded';
    end if;
    v_lim := greatest(v_qtd, 1);
  end if;

  select coalesce(jsonb_agg(
           jsonb_build_object(
             'id', m.id, 'conversa_id', m.conversa_id, 'autor_id', m.autor_id,
             'autor_nome', coalesce(u.nome, 'Sistema'), 'autor_foto', u.foto_caminho,
             'tipo', m.tipo,
             'texto', case when m.apagada_em is null or v_admin then m.texto end,
             'dados', case when m.apagada_em is null then m.dados end,
             'criada_em', m.criada_em, 'card_id', m.card_id,
             'editada_em', m.editada_em, 'apagada_em', m.apagada_em,
             'editada_vezes', coalesce(ed.n, 0),
             'encaminhada', m.encaminhada,
             'cliente_id', case when m.autor_id = v_eu then m.cliente_id end,
             'resposta', case when r.id is not null then jsonb_build_object(
                           'id', r.id, 'autor_id', r.autor_id, 'autor_nome', coalesce(ru.nome, 'Sistema'),
                           'tipo', r.tipo,
                           'texto', case when r.apagada_em is null then left(r.texto, 120) end,
                           'previa_dados', case when r.apagada_em is null then plt_privado.fn_chat_previa_dados(r.tipo, r.dados) end,
                           'apagada', r.apagada_em is not null) end,
             'reacoes', coalesce(re.lista, '[]'::jsonb),
             'favorita', fv.mensagem_id is not null)
           order by m.id desc), '[]'::jsonb)
    into v_msgs
    from (select * from public.plt_chat_mensagens m0
           where m0.conversa_id = p_conversa_id
             and (p_antes_id is null or m0.id < p_antes_id)
           order by m0.id desc
           limit v_lim) m
    left join public.plt_usuarios u on u.id = m.autor_id
    left join public.plt_chat_mensagens r on r.id = m.resposta_a
    left join public.plt_usuarios ru on ru.id = r.autor_id
    left join public.plt_chat_favoritas fv on fv.usuario_id = v_eu and fv.mensagem_id = m.id
    left join lateral (select count(*)::int as n from public.plt_chat_versoes v where v.mensagem_id = m.id) ed on true
    left join lateral (
      select jsonb_agg(jsonb_build_object('emoji', g.emoji, 'qtd', g.qtd, 'minha', g.minha)
                       order by g.qtd desc, g.primeira) as lista
        from (select x.emoji, count(*)::int as qtd, bool_or(x.usuario_id = v_eu) as minha,
                     min(x.criada_em) as primeira
                from public.plt_chat_reacoes x
               where x.mensagem_id = m.id
               group by x.emoji) g
    ) re on true;

  if p_antes_id is null then
    select coalesce(jsonb_agg(jsonb_build_object(
             'mensagem_id', fm.id, 'autor_nome', coalesce(fu.nome, 'Sistema'), 'tipo', fm.tipo,
             'texto', left(fm.texto, 120), 'previa_dados', plt_privado.fn_chat_previa_dados(fm.tipo, fm.dados),
             'fixada_por_nome', fp.nome, 'fixada_em', f.fixada_em)
             order by f.fixada_em), '[]'::jsonb)
      into v_fix
      from public.plt_chat_fixadas f
      join public.plt_chat_mensagens fm on fm.id = f.mensagem_id and fm.apagada_em is null
      left join public.plt_usuarios fu on fu.id = fm.autor_id
      left join public.plt_usuarios fp on fp.id = f.fixada_por
     where f.conversa_id = p_conversa_id;
  end if;

  select * into v_meu from public.plt_chat_participantes p
   where p.conversa_id = p_conversa_id and p.usuario_id = v_eu;

  return jsonb_build_object(
    'mensagens', v_msgs,
    'fixadas', v_fix,
    'min_lida', plt_privado.fn_chat_min_lida(p_conversa_id),
    'ponteiro', v_meu.ultima_lida_id,
    'marcada_nao_lida', v_meu.marcada_nao_lida);
end;
$$;

comment on function public.plt_fn_chat_mensagens_v2(bigint, bigint, integer, bigint) is
  'SESSAO-60 (Chat 2.0): uma página de mensagens (30, cursor por id) numa consulta — dados, citada, reações agregadas, favorita; na 1ª página a faixa das fixadas; min_lida (✓✓) e o meu ponteiro. p_ate_id traz tudo até uma mensagem (até 300).';

-- Quem reagiu (o toque no chip): 30 por página, por nome; p_emoji filtra.
create or replace function public.plt_fn_chat_reacoes(
  p_mensagem_id bigint,
  p_emoji       text    default null,
  p_depois_nome text    default null,
  p_depois_id   uuid    default null,
  p_limite      integer default 30
)
returns table (usuario_id uuid, nome text, foto_caminho text, emoji text, total integer)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
#variable_conflict use_column
declare
  v_conversa bigint;
begin
  select m.conversa_id into v_conversa from public.plt_chat_mensagens m where m.id = p_mensagem_id;
  if v_conversa is null or not plt_privado.fn_chat_participa(v_conversa) then
    raise exception 'Mensagem não encontrada.' using errcode = 'no_data_found';
  end if;
  return query
  select u.id, u.nome, u.foto_caminho, r.emoji,
         (select count(*)::int from public.plt_chat_reacoes z
           where z.mensagem_id = p_mensagem_id and (p_emoji is null or z.emoji = p_emoji))
    from public.plt_chat_reacoes r
    join public.plt_usuarios u on u.id = r.usuario_id
   where r.mensagem_id = p_mensagem_id
     and (p_emoji is null or r.emoji = p_emoji)
     and (p_depois_nome is null or (u.nome, u.id) > (p_depois_nome, coalesce(p_depois_id, '00000000-0000-0000-0000-000000000000'::uuid)))
   order by u.nome, u.id
   limit least(greatest(coalesce(p_limite, 30), 1), 50);
end;
$$;

-- As minhas mensagens favoritas, de todas as conversas de que ainda
-- participo, a mais nova primeiro (cursor = id da mensagem).
create or replace function public.plt_fn_chat_favoritas(
  p_antes_id bigint  default null,
  p_limite   integer default 30
)
returns table (
  mensagem_id     bigint,
  conversa_id     bigint,
  conversa_tipo   text,
  conversa_titulo text,
  autor_id        uuid,
  autor_nome      text,
  autor_foto      text,
  tipo            text,
  texto           text,
  previa_dados    jsonb,
  apagada         boolean,
  criada_em       timestamptz
)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
#variable_conflict use_column
declare
  v_eu uuid := plt_privado.fn_usuario_atual();
begin
  if v_eu is null then
    raise exception 'Sessão sem cadastro ativo na plataforma.' using errcode = 'insufficient_privilege';
  end if;
  return query
  select m.id, m.conversa_id, c.tipo,
         case when c.tipo = 'particular' then o.nome else c.nome end,
         m.autor_id, coalesce(u.nome, 'Sistema'), u.foto_caminho, m.tipo,
         case when m.apagada_em is null then left(m.texto, 300) end,
         case when m.apagada_em is null then plt_privado.fn_chat_previa_dados(m.tipo, m.dados) end,
         m.apagada_em is not null, m.criada_em
    from public.plt_chat_favoritas f
    join public.plt_chat_mensagens m on m.id = f.mensagem_id
    join public.plt_chat_conversas c on c.id = m.conversa_id
    left join public.plt_usuarios u on u.id = m.autor_id
    left join lateral (
      select x.nome from public.plt_chat_participantes y
        join public.plt_usuarios x on x.id = y.usuario_id
       where c.tipo = 'particular' and y.conversa_id = c.id and y.usuario_id <> v_eu
       limit 1) o on true
   where f.usuario_id = v_eu
     and (p_antes_id is null or f.mensagem_id < p_antes_id)
     and m.conversa_id = any (array(select plt_privado.fn_chat_minhas_conversas()))
   order by f.mensagem_id desc
   limit least(greatest(coalesce(p_limite, 30), 1), 50);
end;
$$;

-- "Dados da mensagem" (só nas minhas): quem já leu e quem ainda não leu
-- (pelo ponteiro de cada um — nenhuma linha por leitura). 20 por página.
create or replace function public.plt_fn_chat_leitores(
  p_mensagem_id bigint,
  p_lida        boolean default true,
  p_depois_nome text    default null,
  p_depois_id   uuid    default null,
  p_limite      integer default 20
)
returns table (usuario_id uuid, nome text, foto_caminho text, total integer)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
#variable_conflict use_column
declare
  v_eu  uuid := plt_privado.fn_usuario_atual();
  v_msg public.plt_chat_mensagens%rowtype;
begin
  select * into v_msg from public.plt_chat_mensagens m where m.id = p_mensagem_id;
  if not found or v_eu is null or not plt_privado.fn_chat_participa(v_msg.conversa_id) then
    raise exception 'Mensagem não encontrada.' using errcode = 'no_data_found';
  end if;
  if v_msg.autor_id is distinct from v_eu then
    raise exception 'Os dados de leitura são só das suas mensagens.' using errcode = 'insufficient_privilege';
  end if;
  return query
  with gente as (
    select u.id, u.nome, u.foto_caminho
      from public.plt_chat_participantes p
      join public.plt_usuarios u on u.id = p.usuario_id and u.ativo and not u.conta_tablet
     where p.conversa_id = v_msg.conversa_id
       and p.saiu_em is null
       and p.usuario_id <> v_eu
       and (p.ultima_lida_id >= p_mensagem_id) = coalesce(p_lida, true)
  )
  select g.id, g.nome, g.foto_caminho, (select count(*)::int from gente)
    from gente g
   where p_depois_nome is null
      or (g.nome, g.id) > (p_depois_nome, coalesce(p_depois_id, '00000000-0000-0000-0000-000000000000'::uuid))
   order by g.nome, g.id
   limit least(greatest(coalesce(p_limite, 20), 1), 50);
end;
$$;

-- A busca de mensagens em português: dentro de uma conversa (p_conversa_id)
-- ou em todas de que participo; a mais nova primeiro (cursor = id). Apagada
-- não aparece. Índice GIN (plt_chat_mensagens_busca_idx).
create or replace function public.plt_fn_chat_buscar(
  p_termo       text,
  p_conversa_id bigint  default null,
  p_antes_id    bigint  default null,
  p_limite      integer default 20
)
returns table (
  mensagem_id     bigint,
  conversa_id     bigint,
  conversa_tipo   text,
  conversa_titulo text,
  autor_id        uuid,
  autor_nome      text,
  tipo            text,
  texto           text,
  criada_em       timestamptz
)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
#variable_conflict use_column
declare
  v_eu      uuid := plt_privado.fn_usuario_atual();
  v_q       tsquery := plt_privado.fn_chat_consulta_busca(p_termo);
  v_minhas  bigint[];
begin
  if v_eu is null then
    raise exception 'Sessão sem cadastro ativo na plataforma.' using errcode = 'insufficient_privilege';
  end if;
  if v_q is null then
    raise exception 'Digite pelo menos 2 letras de uma palavra para buscar.' using errcode = 'check_violation';
  end if;
  if p_conversa_id is not null then
    if not plt_privado.fn_chat_participa(p_conversa_id) then
      raise exception 'Você não participa desta conversa.' using errcode = 'insufficient_privilege';
    end if;
    v_minhas := array[p_conversa_id];
  else
    v_minhas := array(select plt_privado.fn_chat_minhas_conversas());
  end if;

  return query
  select m.id, m.conversa_id, c.tipo,
         case when c.tipo = 'particular' then o.nome else c.nome end,
         m.autor_id, coalesce(u.nome, 'Sistema'), m.tipo, left(m.texto, 200), m.criada_em
    from public.plt_chat_mensagens m
    join public.plt_chat_conversas c on c.id = m.conversa_id
    left join public.plt_usuarios u on u.id = m.autor_id
    left join lateral (
      select x.nome from public.plt_chat_participantes y
        join public.plt_usuarios x on x.id = y.usuario_id
       where c.tipo = 'particular' and y.conversa_id = c.id and y.usuario_id <> v_eu
       limit 1) o on true
   where m.apagada_em is null
     and to_tsvector('portuguese', plt_privado.fn_chat_sem_acento(m.texto)) @@ v_q
     and m.conversa_id = any (v_minhas)
     and (p_antes_id is null or m.id < p_antes_id)
   order by m.id desc
   limit least(greatest(coalesce(p_limite, 20), 1), 50);
end;
$$;

-- ----------------------------------------------------------------------------
-- Permissões (E-11): as portas são de quem tem login; nada para anon
-- ----------------------------------------------------------------------------
revoke all on function public.plt_fn_chat_enviar_v2(bigint, text, text, jsonb, bigint, uuid, boolean) from public, anon;
revoke all on function public.plt_fn_chat_enviar(bigint, text) from public, anon;
revoke all on function public.plt_fn_chat_encaminhar(bigint, bigint[], uuid) from public, anon;
revoke all on function public.plt_fn_chat_reagir(bigint, text) from public, anon;
revoke all on function public.plt_fn_chat_favoritar(bigint, boolean) from public, anon;
revoke all on function public.plt_fn_chat_fixar_mensagem(bigint, boolean) from public, anon;
revoke all on function public.plt_fn_chat_preferir(bigint, text, timestamptz) from public, anon;
revoke all on function public.plt_fn_chat_marcar_lida(bigint, bigint) from public, anon;
revoke all on function public.plt_fn_chat_conversas_v2(text, text, timestamptz, bigint, integer, bigint) from public, anon;
revoke all on function public.plt_fn_chat_mensagens_v2(bigint, bigint, integer, bigint) from public, anon;
revoke all on function public.plt_fn_chat_reacoes(bigint, text, text, uuid, integer) from public, anon;
revoke all on function public.plt_fn_chat_favoritas(bigint, integer) from public, anon;
revoke all on function public.plt_fn_chat_leitores(bigint, boolean, text, uuid, integer) from public, anon;
revoke all on function public.plt_fn_chat_buscar(text, bigint, bigint, integer) from public, anon;

grant execute on function public.plt_fn_chat_enviar_v2(bigint, text, text, jsonb, bigint, uuid, boolean) to authenticated;
grant execute on function public.plt_fn_chat_enviar(bigint, text) to authenticated;
grant execute on function public.plt_fn_chat_encaminhar(bigint, bigint[], uuid) to authenticated;
grant execute on function public.plt_fn_chat_reagir(bigint, text) to authenticated;
grant execute on function public.plt_fn_chat_favoritar(bigint, boolean) to authenticated;
grant execute on function public.plt_fn_chat_fixar_mensagem(bigint, boolean) to authenticated;
grant execute on function public.plt_fn_chat_preferir(bigint, text, timestamptz) to authenticated;
grant execute on function public.plt_fn_chat_marcar_lida(bigint, bigint) to authenticated;
grant execute on function public.plt_fn_chat_conversas_v2(text, text, timestamptz, bigint, integer, bigint) to authenticated;
grant execute on function public.plt_fn_chat_mensagens_v2(bigint, bigint, integer, bigint) to authenticated;
grant execute on function public.plt_fn_chat_reacoes(bigint, text, text, uuid, integer) to authenticated;
grant execute on function public.plt_fn_chat_favoritas(bigint, integer) to authenticated;
grant execute on function public.plt_fn_chat_leitores(bigint, boolean, text, uuid, integer) to authenticated;
grant execute on function public.plt_fn_chat_buscar(text, bigint, bigint, integer) to authenticated;

-- fim da 2/3 da SESSAO-60
