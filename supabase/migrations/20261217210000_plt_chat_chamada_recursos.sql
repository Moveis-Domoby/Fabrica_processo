-- ============================================================================
-- SESSAO-72 / 72b · Chat 2.0 — chamadas: os recursos dentro da chamada
-- (o dono, 04/12/2026 04:48; retomada em 17/12/2026 — a 72b).
--
-- (72b) Carimbo novo: a primeira versão (20261204100000) nunca foi ligada; esta
-- vem DEPOIS da última da main (20261217100000, a 84) e da 82d (20261217200000).
-- Os corpos partem da versão VIVA de hoje (depois das permissões e do modo
-- espião): a de iniciar a gravação parte de 20261211120000 (as permissões —
-- confere `chat.gravar`); o "administra o grupo" é o de 20261211320000.
--
-- Quase tudo desta sessão mora no NAVEGADOR (o canal de dados do LiveKit:
-- reações, mão levantada, rabiscos, fixar — nada disso passa pelo banco nem
-- pelo tempo real da Supabase). O chat da chamada usa as MENSAGENS DA PRÓPRIA
-- CONVERSA, pela mesma porta de envio. O banco ganha só DUAS portas, as duas
-- só da chave de serviço (as funções do servidor `chat-chamada` e
-- `chat-gravacao` chamam com o login conferido; quem está logado não executa):
--
--   1 · plt_fn_chat_chamada_moderar — quem ADMINISTRA o grupo silencia alguém,
--       silencia todos ou tira alguém da chamada (isso não tira da conversa).
--       Quem age = a pessoa do login conferido pela função do servidor
--       (fn_chat_chamada_pessoa), nunca auth.uid(). Confere: a pessoa NÃO
--       está num teste do modo espião (moderar fala com o LiveKit: nada sai de
--       dentro de um teste); está DENTRO da chamada viva; administra o grupo
--       pela MESMA regra da main (fn_chat_administra: o papel de administrador
--       ou a permissão `chat.grupos.administrar`; só grupo e canal — a
--       particular não tem quem administre); o alvo está dentro e não é ela;
--       quem criou o grupo não é tirado. Devolve o nome da sala e os alvos.
--       Vai para o registro de atividade (sem conteúdo).
--   2 · plt_fn_chat_gravacao_iniciar_v2 — a mesma porta de iniciar a gravação
--       (recriada da VIVA, 20261211120000), + p_video: a gravação é de VÍDEO
--       quando o navegador diz que há câmera ligada, mesmo numa chamada que
--       começou de voz. Confere `chat.gravar` como a viva, e recusa de dentro
--       de um teste do modo espião (a gravação vai para o Drive e por e-mail;
--       o gatilho das gravações também recusa — aqui a recusa vem antes).
--       Nome novo (e não um parâmetro a mais na antiga) para não criar duas
--       funções com o mesmo nome que o banco não sabe escolher (E-398); a
--       antiga fica como está e sai numa limpeza futura.
--
-- As leituras de tabela marcada pelo modo espião (conversas e participantes)
-- levam o filtro de sempre.
--
-- Só ESTRUTURA e FUNÇÕES: nenhuma linha que já existe é gravada, mudada ou
-- apagada. Nenhuma tabela, coluna ou índice novo (as consultas usam as chaves
-- que já existem: plt_chat_chamada_participantes (chamada_id, usuario_id)).
-- Nenhuma das duas é usada em política (a varredura de permissão continua
-- zero). Idempotente: roda duas vezes sem erro.
-- ============================================================================

set local lock_timeout = '5s';

-- ----------------------------------------------------------------------------
-- 1 · Moderar a chamada (administrador do grupo)
-- ----------------------------------------------------------------------------
create or replace function public.plt_fn_chat_chamada_moderar(
  p_auth uuid, p_chamada_id bigint, p_acao text, p_alvo uuid default null)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu      uuid := plt_privado.fn_chat_chamada_pessoa(p_auth);
  v_chamada public.plt_chat_chamadas%rowtype;
  v_criador uuid;
  v_alvos   uuid[];
begin
  if v_eu is null then
    raise exception 'Entre de novo na plataforma para usar as chamadas.' using errcode = 'insufficient_privilege';
  end if;
  -- (72b) o modo espião: moderar fala com o servidor de chamadas — nada sai de um teste
  if plt_privado.fn_espiao_de(p_auth) is not null then
    raise exception 'No teste, isto não sai do sistema.' using errcode = 'insufficient_privilege';
  end if;
  if p_acao is null or p_acao not in ('silenciar', 'silenciar_todos', 'remover') then
    raise exception 'Ação desconhecida.' using errcode = 'check_violation';
  end if;
  select * into v_chamada from public.plt_chat_chamadas where id = p_chamada_id;
  if v_chamada.id is null or not exists (
       select 1 from public.plt_chat_chamada_participantes p
        where p.chamada_id = p_chamada_id and p.usuario_id = v_eu
          and p.entrou_em is not null and p.saiu_em is null) then
    raise exception 'Você não está nesta chamada.' using errcode = 'insufficient_privilege';
  end if;
  if v_chamada.situacao not in ('tocando', 'em_andamento') then
    raise exception 'Esta chamada já terminou.' using errcode = 'check_violation';
  end if;
  -- a MESMA regra da main (papel de administrador ou `chat.grupos.administrar`)
  if not plt_privado.fn_chat_administra(v_chamada.conversa_id, v_eu) then
    raise exception 'Só quem administra o grupo pode fazer isso.' using errcode = 'insufficient_privilege';
  end if;

  if p_acao = 'silenciar_todos' then
    select coalesce(array_agg(p.usuario_id order by p.entrou_em), '{}') into v_alvos
      from public.plt_chat_chamada_participantes p
     where p.chamada_id = p_chamada_id and p.usuario_id <> v_eu
       and p.entrou_em is not null and p.saiu_em is null;
  else
    if p_alvo is null or p_alvo = v_eu then
      raise exception 'Escolha outra pessoa da chamada.' using errcode = 'check_violation';
    end if;
    if not exists (
         select 1 from public.plt_chat_chamada_participantes p
          where p.chamada_id = p_chamada_id and p.usuario_id = p_alvo
            and p.entrou_em is not null and p.saiu_em is null) then
      raise exception 'Esta pessoa não está mais na chamada.' using errcode = 'check_violation';
    end if;
    if p_acao = 'remover' then
      select c.criada_por into v_criador
        from (select * from public.plt_chat_conversas where (plt_chat_conversas.espiao is null or plt_chat_conversas.espiao = plt_privado.fn_espiao_atual())) c
       where c.id = v_chamada.conversa_id;
      if v_criador = p_alvo then
        raise exception 'Quem criou o grupo não pode ser tirado da chamada.' using errcode = 'insufficient_privilege';
      end if;
    end if;
    v_alvos := array[p_alvo];
  end if;

  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
  values (v_eu, 'chat_chamada_' || p_acao,
          jsonb_build_object('chamada_id', p_chamada_id, 'conversa_id', v_chamada.conversa_id,
                             'alvos', to_jsonb(v_alvos)));

  return jsonb_build_object('sala', 'plt-chamada-' || p_chamada_id, 'alvos', to_jsonb(v_alvos));
end;
$$;

revoke all on function public.plt_fn_chat_chamada_moderar(uuid, bigint, text, uuid) from public, anon, authenticated;
grant execute on function public.plt_fn_chat_chamada_moderar(uuid, bigint, text, uuid) to service_role;

-- ----------------------------------------------------------------------------
-- 2 · Iniciar a gravação, com o tipo que o navegador grava de verdade
--     (recriada da VIVA: 20261211120000 — só o p_video e a recusa do teste são novos)
-- ----------------------------------------------------------------------------
create or replace function public.plt_fn_chat_gravacao_iniciar_v2(
  p_auth uuid, p_chamada_id bigint, p_destino text default null, p_video boolean default null)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu       uuid := plt_privado.fn_chat_chamada_pessoa(p_auth);
  v_chamada  public.plt_chat_chamadas%rowtype;
  v_cfg      public.plt_chat_gravacao_config%rowtype;
  v_destino  text;
  v_externo  boolean;
  v_velha    bigint;
  v_id       bigint;
  v_nome     text;
  -- SESSAO-72: vídeo quando o navegador diz que há câmera ligada (a chamada de
  -- voz em que alguém ligou a câmera); sem dizer, o tipo da chamada
  v_video    boolean;
begin
  if v_eu is null then
    raise exception 'Entre de novo na plataforma para gravar.' using errcode = 'insufficient_privilege';
  end if;
  if not coalesce((select plt_privado.fn_chat_recursos() ->> 'gravacao')::boolean, false) then
    raise exception 'A gravação está desligada. O administrador liga em Configurações → Chat.' using errcode = 'check_violation';
  end if;
  if not plt_privado.fn_usuario_pode(v_eu, 'chat.gravar') then
    raise exception 'Você não tem a permissão de gravar a chamada.' using errcode = 'insufficient_privilege';
  end if;
  -- (72b) o modo espião: a gravação vai para o Drive e por e-mail — nada sai de um teste
  if plt_privado.fn_espiao_de(p_auth) is not null then
    raise exception 'No teste, isto não sai do sistema.' using errcode = 'insufficient_privilege';
  end if;
  select * into v_chamada from public.plt_chat_chamadas where id = p_chamada_id for update;
  if v_chamada.id is null or not exists (
       select 1 from (select * from public.plt_chat_participantes where (plt_chat_participantes.espiao is null or plt_chat_participantes.espiao = plt_privado.fn_espiao_atual())) p
        where p.conversa_id = v_chamada.conversa_id and p.usuario_id = v_eu and p.saiu_em is null) then
    raise exception 'Você não participa desta conversa.' using errcode = 'insufficient_privilege';
  end if;
  if v_chamada.situacao <> 'em_andamento' then
    raise exception 'Só dá para gravar uma chamada em andamento.' using errcode = 'check_violation';
  end if;
  if not exists (
       select 1 from public.plt_chat_chamada_participantes p
        where p.chamada_id = p_chamada_id and p.usuario_id = v_eu
          and p.entrou_em is not null and p.saiu_em is null) then
    raise exception 'Entre na chamada para gravar.' using errcode = 'check_violation';
  end if;

  v_video := coalesce(p_video, v_chamada.video);

  select * into v_cfg from public.plt_chat_gravacao_config where id = 1;
  v_destino := lower(btrim(coalesce(nullif(btrim(p_destino), ''), v_cfg.email_padrao)));
  if length(v_destino) > 254
     or v_destino !~ '^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$' then
    raise exception 'Confira o e-mail: ele não parece um endereço válido.' using errcode = 'check_violation';
  end if;
  v_externo := split_part(v_destino, '@', 2) <> v_cfg.dominio_empresa;
  if v_externo and not v_cfg.permitir_externo then
    raise exception 'O administrador não permite enviar gravações para e-mail de fora da empresa.'
      using errcode = 'check_violation';
  end if;
  if v_externo and not exists (
       select 1 from public.plt_chat_gravacao_codigos k
        where k.usuario_id = v_eu and k.chamada_id = p_chamada_id and k.email = v_destino
          and k.confirmado_em is not null) then
    raise exception 'Este e-mail não é da Domoby: digite o código que mandamos para ele.' using errcode = 'check_violation';
  end if;

  select g.id into v_velha
    from public.plt_chat_gravacoes g
   where g.chamada_id = p_chamada_id and g.situacao = 'gravando'
     and not exists (
       select 1 from public.plt_chat_chamada_participantes p
        where p.chamada_id = p_chamada_id and p.usuario_id = g.gravada_por
          and p.entrou_em is not null and p.saiu_em is null);
  if v_velha is not null then
    update public.plt_chat_gravacoes set situacao = 'falhou', parou_em = now() where id = v_velha;
    perform plt_privado.fn_chat_gravacao_avisar(v_velha, 'parou');
  end if;

  begin
    insert into public.plt_chat_gravacoes (chamada_id, gravada_por, video, destino)
    values (p_chamada_id, v_eu, v_video, v_destino)
    returning id into v_id;
  exception when unique_violation then
    select u.nome into v_nome
      from public.plt_chat_gravacoes g join public.plt_usuarios u on u.id = g.gravada_por
     where g.chamada_id = p_chamada_id and g.situacao = 'gravando';
    raise exception '% já está gravando esta chamada.', coalesce(v_nome, 'Alguém') using errcode = 'check_violation';
  end;

  perform plt_privado.fn_chat_gravacao_avisar(v_id, 'comecou');

  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
  values (v_eu, 'chat_gravacao_iniciada',
          jsonb_build_object('gravacao_id', v_id, 'chamada_id', p_chamada_id,
                             'conversa_id', v_chamada.conversa_id, 'destino', v_destino,
                             'externo', v_externo, 'video', v_video));

  return jsonb_build_object(
    'gravacao_id',  v_id,
    'chamada_id',   p_chamada_id,
    'conversa_id',  v_chamada.conversa_id,
    'video',        v_video,
    'destino',      v_destino,
    'externo',      v_externo,
    'email_padrao', v_cfg.email_padrao,
    'iniciada_em',  (select g.iniciada_em from public.plt_chat_gravacoes g where g.id = v_id),
    'titulo',       plt_privado.fn_chat_gravacao_titulo(v_chamada.conversa_id),
    'eu_nome',      (select u.nome from public.plt_usuarios u where u.id = v_eu));
end;
$$;
revoke all on function public.plt_fn_chat_gravacao_iniciar_v2(uuid, bigint, text, boolean) from public, anon, authenticated;
grant execute on function public.plt_fn_chat_gravacao_iniciar_v2(uuid, bigint, text, boolean) to service_role;
