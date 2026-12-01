-- ============================================================================
-- SESSAO-63 · Chat 2.0 — chamadas de voz e vídeo (particular e em grupo)
--
-- O servidor de mídia é o LiveKit (P16 do guia da noite de 01/12): NADA de
-- áudio ou vídeo passa pela Supabase. O banco só guarda quem ligou para quem,
-- toca o telefone pelo websocket que já existe (o canal pessoal
-- plt-chat-u:{pessoa}, pelo ajudante fn_chat_sinal) e a função do servidor
-- `chat-chamada` emite a credencial da sala.
--
--   1 · duas tabelas: a chamada e os participantes dela (situação e horários)
--       — guarda por gatilho: nada se apaga; a situação só anda para frente
--   2 · as regras num lugar só (quem pode ligar onde; o nome da sala)
--   3 · o aviso pelo websocket: evento 'chamada' (acao tocar | atendida |
--       recusou | saiu | encerrar) no canal de cada participante
--   4 · as portas da função do servidor (só a chave de serviço): iniciar,
--       entrar, recusar, encerrar e o aviso do LiveKit — a pessoa chega
--       conferida pelo token (o `sub`), a participação é conferida aqui
--   5 · as portas de leitura (logado): as chamadas de uma conversa e "minhas
--       chamadas", por cursor, 30 por página (teto 50)
--
-- "Perdida" nasce do FATO, nunca de relógio no banco: o navegador de quem
-- liga esgota os 45 s e pede o fim (motivo sem_resposta), ou o LiveKit avisa
-- que a sala esvaziou/acabou — o que vier primeiro; o segundo não faz nada.
--
-- Uma chamada viva por conversa: índice único parcial. Quem aperta "ligar"
-- num grupo com chamada viva ENTRA na que existe.
--
-- Não toca plt_chat_mensagens nem nenhuma função existente do chat (a
-- fundação, SESSAO-60, corre em paralelo). A mensagem da chamada na linha do
-- tempo é da junção (SESSAO-66). Idempotente: roda duas vezes sem erro.
-- ============================================================================

-- SESSAO-67 (auditoria): como as outras nove da noite — nada espera trava
-- por mais de 5 s numa tabela em uso (desiste e avisa, em vez de travar o chat).
set local lock_timeout = '5s';

-- ----------------------------------------------------------------------------
-- 1 · As tabelas
-- ----------------------------------------------------------------------------
create table if not exists public.plt_chat_chamadas (
  id            bigint generated always as identity primary key,
  conversa_id   bigint      not null references public.plt_chat_conversas(id),
  iniciada_por  uuid        not null references public.plt_usuarios(id),
  video         boolean     not null,
  situacao      text        not null default 'tocando',
  criada_em     timestamptz not null default now(),
  atendida_em   timestamptz,
  encerrada_em  timestamptz,
  constraint plt_chat_chamadas_situacao_ck check (
    situacao in ('tocando', 'em_andamento', 'encerrada', 'perdida', 'recusada', 'cancelada')),
  constraint plt_chat_chamadas_horas_ck check (
    (situacao in ('tocando', 'em_andamento')) = (encerrada_em is null)
    and (atendida_em is null or atendida_em >= criada_em)
    and (encerrada_em is null or encerrada_em >= criada_em))
);

comment on table public.plt_chat_chamadas is
  'Chamadas de voz e vídeo do chat (SESSAO-63). A mídia vai pelo LiveKit; aqui só quem ligou, a conversa, a situação e as horas. A sala do LiveKit é "plt-chamada-{id}" (calculada, sem coluna). A duração é encerrada_em − atendida_em (calculada). Nada se apaga; a situação só anda para frente (gatilho).';
comment on column public.plt_chat_chamadas.video is 'true = chamada de vídeo; false = só voz.';

-- uma chamada viva por conversa (a 2ª pessoa que liga entra na que existe)
create unique index if not exists plt_chat_chamadas_viva_uq
  on public.plt_chat_chamadas (conversa_id) where situacao in ('tocando', 'em_andamento');
-- o histórico da conversa (cursor por id) — cobre também a chave estrangeira
create index if not exists plt_chat_chamadas_conversa_idx
  on public.plt_chat_chamadas (conversa_id, id desc);
-- chave estrangeira de quem ligou (a exclusão de cadastro confere por ele)
create index if not exists plt_chat_chamadas_iniciada_por_idx
  on public.plt_chat_chamadas (iniciada_por);

create table if not exists public.plt_chat_chamada_participantes (
  chamada_id  bigint      not null references public.plt_chat_chamadas(id),
  usuario_id  uuid        not null references public.plt_usuarios(id) on delete cascade,
  resposta    text        not null default 'tocando',
  entrou_em   timestamptz,
  saiu_em     timestamptz,
  primary key (chamada_id, usuario_id),
  constraint plt_chat_chamada_participantes_resposta_ck check (
    resposta in ('ligou', 'tocando', 'atendeu', 'recusou', 'perdeu')),
  constraint plt_chat_chamada_participantes_horas_ck check (
    saiu_em is null or (entrou_em is not null and saiu_em >= entrou_em))
);

comment on table public.plt_chat_chamada_participantes is
  'Quem foi chamado em cada chamada (SESSAO-63) e o que fez: ligou (quem iniciou), tocando, atendeu, recusou, perdeu (não atendeu). entrou_em = a primeira entrada; saiu_em = a última saída (nulo = está na chamada). Nada se apaga.';

-- "minhas chamadas" (cursor por chamada) — cobre também a chave estrangeira
create index if not exists plt_chat_chamada_participantes_usuario_idx
  on public.plt_chat_chamada_participantes (usuario_id, chamada_id desc);

-- Guarda (M-14: vale até para a chave de serviço): nada se apaga; o que
-- nasceu não muda; a situação só anda para frente.
create or replace function plt_privado.fn_chat_chamada_guardar()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if tg_op = 'DELETE' then
    raise exception 'Chamada não se apaga — o histórico fica.';
  end if;
  if new.conversa_id is distinct from old.conversa_id
     or new.iniciada_por is distinct from old.iniciada_por
     or new.video is distinct from old.video
     or new.criada_em is distinct from old.criada_em then
    raise exception 'Numa chamada, só a situação e as horas mudam.';
  end if;
  if old.situacao in ('encerrada', 'perdida', 'recusada', 'cancelada')
     and (new.situacao is distinct from old.situacao
          or new.encerrada_em is distinct from old.encerrada_em
          or new.atendida_em is distinct from old.atendida_em) then
    raise exception 'Chamada terminada não muda mais.';
  end if;
  if old.situacao = 'em_andamento' and new.situacao not in ('em_andamento', 'encerrada') then
    raise exception 'Chamada atendida só pode terminar como encerrada.';
  end if;
  if old.atendida_em is not null and new.atendida_em is distinct from old.atendida_em then
    raise exception 'A hora do atendimento não muda.';
  end if;
  return new;
end;
$$;

drop trigger if exists plt_chat_chamadas_guardar on public.plt_chat_chamadas;
create trigger plt_chat_chamadas_guardar
  before update or delete on public.plt_chat_chamadas
  for each row execute function plt_privado.fn_chat_chamada_guardar();

create or replace function plt_privado.fn_chat_chamada_participante_guardar()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if tg_op = 'DELETE' then
    -- a exclusão de um cadastro sem história (D-49) leva os vínculos junto
    if not exists (select 1 from public.plt_usuarios u where u.id = old.usuario_id) then
      return old;
    end if;
    raise exception 'Participante de chamada não se apaga — o histórico fica.';
  end if;
  if new.chamada_id is distinct from old.chamada_id or new.usuario_id is distinct from old.usuario_id then
    raise exception 'Numa chamada, a pessoa não troca.';
  end if;
  if old.entrou_em is not null and new.entrou_em is distinct from old.entrou_em then
    raise exception 'A hora da primeira entrada não muda.';
  end if;
  return new;
end;
$$;

drop trigger if exists plt_chat_chamada_participantes_guardar on public.plt_chat_chamada_participantes;
create trigger plt_chat_chamada_participantes_guardar
  before update or delete on public.plt_chat_chamada_participantes
  for each row execute function plt_privado.fn_chat_chamada_participante_guardar();

-- RLS ligada e NENHUMA política: o navegador não lê as tabelas — só as portas
-- (leitura paginada) e a função do servidor (escrita).
alter table public.plt_chat_chamadas              enable row level security;
alter table public.plt_chat_chamada_participantes enable row level security;
revoke all on public.plt_chat_chamadas, public.plt_chat_chamada_participantes from anon, authenticated;

-- ----------------------------------------------------------------------------
-- 2 · As regras, num lugar só
-- ----------------------------------------------------------------------------

-- Em que tipo de conversa se liga? Particular e grupo. Os Avisos gerais e os
-- canais de avisos (a SESSAO-65 cria o tipo) NÃO têm chamada. A junção liga
-- um tipo novo trocando SÓ esta função (o espelho no navegador é
-- `podeLigarNaConversa`, em src/chat/chamadas/regras.ts).
create or replace function plt_privado.fn_chat_chamada_permitida(p_tipo_conversa text)
returns boolean
language sql
immutable
set search_path = public, pg_temp
as $$
  select p_tipo_conversa in ('particular', 'canal', 'grupo');
$$;

-- O nome da sala no LiveKit (a função do servidor usa o mesmo formato).
create or replace function plt_privado.fn_chat_chamada_sala(p_chamada_id bigint)
returns text
language sql
immutable
set search_path = public, pg_temp
as $$
  select 'plt-chamada-' || p_chamada_id::text;
$$;

-- A pessoa da plataforma de um login conferido pela função do servidor (o
-- `sub` do token). Só cadastro ativo.
create or replace function plt_privado.fn_chat_chamada_pessoa(p_auth uuid)
returns uuid
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select u.id from public.plt_usuarios u where u.auth_user_id = p_auth and u.ativo limit 1;
$$;

-- Quem está DENTRO da chamada agora (entrou e não saiu).
create or replace function plt_privado.fn_chat_chamada_dentro(p_chamada_id bigint)
returns integer
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select count(*)::int from public.plt_chat_chamada_participantes p
   where p.chamada_id = p_chamada_id and p.entrou_em is not null and p.saiu_em is null;
$$;

-- ----------------------------------------------------------------------------
-- 3 · O aviso pelo websocket: evento 'chamada' no canal de cada participante
-- ----------------------------------------------------------------------------
create or replace function plt_privado.fn_chat_chamada_avisar(
  p_chamada_id bigint, p_dados jsonb, p_so_tocando boolean default false)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_destino uuid;
  v_carga   jsonb;
begin
  select p_dados || jsonb_build_object('chamada_id', c.id, 'conversa_id', c.conversa_id,
                                       'video', c.video, 'situacao', c.situacao)
    into v_carga
    from public.plt_chat_chamadas c where c.id = p_chamada_id;
  for v_destino in
    select p.usuario_id from public.plt_chat_chamada_participantes p
     where p.chamada_id = p_chamada_id
       and (not p_so_tocando or p.resposta = 'tocando')
  loop
    perform plt_privado.fn_chat_sinal(v_destino, 'chamada', v_carga);
  end loop;
end;
$$;

-- Fecha a chamada (situação final), uma vez só: quem ainda tocava "perdeu";
-- quem estava dentro "saiu". Já fechada: não faz nada (o segundo aviso —
-- navegador ou LiveKit — chega e some). Devolve se fechou agora.
create or replace function plt_privado.fn_chat_chamada_fechar(p_chamada_id bigint, p_situacao text)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_atual text;
begin
  select c.situacao into v_atual from public.plt_chat_chamadas c where c.id = p_chamada_id for update;
  if v_atual is null or v_atual not in ('tocando', 'em_andamento') then
    return false;
  end if;
  if v_atual = 'em_andamento' then
    p_situacao := 'encerrada';
  end if;
  update public.plt_chat_chamadas
     set situacao = p_situacao, encerrada_em = now()
   where id = p_chamada_id;
  update public.plt_chat_chamada_participantes
     set resposta = 'perdeu'
   where chamada_id = p_chamada_id and resposta = 'tocando';
  update public.plt_chat_chamada_participantes
     set saiu_em = now()
   where chamada_id = p_chamada_id and entrou_em is not null and saiu_em is null;
  perform plt_privado.fn_chat_chamada_avisar(p_chamada_id, jsonb_build_object('acao', 'encerrar'));
  return true;
end;
$$;

-- Alguém saiu (pelo botão ou pelo aviso do LiveKit): marca a saída e decide se
-- a chamada acaba. Particular: um sai, acaba para os dois (como no WhatsApp).
-- Grupo: acaba quando ninguém mais está dentro. Quem LIGOU e saiu antes de
-- alguém atender: ninguém atendeu → perdida para quem foi chamado.
create or replace function plt_privado.fn_chat_chamada_saida(p_chamada_id bigint, p_pessoa uuid)
returns text
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_chamada public.plt_chat_chamadas%rowtype;
  v_tipo    text;
begin
  select * into v_chamada from public.plt_chat_chamadas where id = p_chamada_id for update;
  if v_chamada.id is null or v_chamada.situacao not in ('tocando', 'em_andamento') then
    return coalesce(v_chamada.situacao, 'inexistente');
  end if;
  update public.plt_chat_chamada_participantes
     set saiu_em = now()
   where chamada_id = p_chamada_id and usuario_id = p_pessoa
     and entrou_em is not null and saiu_em is null;
  if not found then
    return v_chamada.situacao; -- não estava dentro: nada muda
  end if;
  perform plt_privado.fn_chat_chamada_avisar(p_chamada_id,
    jsonb_build_object('acao', 'saiu', 'por', p_pessoa));

  select c.tipo into v_tipo from public.plt_chat_conversas c where c.id = v_chamada.conversa_id;
  if v_chamada.situacao = 'tocando' then
    if p_pessoa = v_chamada.iniciada_por then
      perform plt_privado.fn_chat_chamada_fechar(p_chamada_id, 'perdida');
    end if;
  elsif v_tipo = 'particular' or plt_privado.fn_chat_chamada_dentro(p_chamada_id) = 0 then
    perform plt_privado.fn_chat_chamada_fechar(p_chamada_id, 'encerrada');
  end if;
  return (select c.situacao from public.plt_chat_chamadas c where c.id = p_chamada_id);
end;
$$;

-- ----------------------------------------------------------------------------
-- 4 · As portas da função do servidor `chat-chamada` (só a chave de serviço).
--     p_auth = o `sub` do token, já conferido (localmente) pela função.
-- ----------------------------------------------------------------------------

-- O que a função precisa para assinar a credencial (uma resposta só).
create or replace function plt_privado.fn_chat_chamada_resposta(p_chamada_id bigint, p_eu uuid, p_nova boolean)
returns jsonb
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select jsonb_build_object(
    'chamada_id',  c.id,
    'conversa_id', c.conversa_id,
    'sala',        plt_privado.fn_chat_chamada_sala(c.id),
    'video',       c.video,
    'situacao',    c.situacao,
    'nova',        p_nova,
    'iniciada_por', c.iniciada_por,
    'criada_em',   c.criada_em,
    'atendida_em', c.atendida_em,
    'eu_id',       u.id,
    'eu_nome',     u.nome)
    from public.plt_chat_chamadas c, public.plt_usuarios u
   where c.id = p_chamada_id and u.id = p_eu;
$$;

-- 4.1 · Entrar (atender, ou entrar depois numa chamada em andamento).
create or replace function public.plt_fn_chat_chamada_entrar(
  p_auth uuid, p_chamada_id bigint, p_aparelho text default null)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu      uuid := plt_privado.fn_chat_chamada_pessoa(p_auth);
  v_chamada public.plt_chat_chamadas%rowtype;
begin
  if v_eu is null then
    raise exception 'Entre de novo na plataforma para usar as chamadas.' using errcode = 'insufficient_privilege';
  end if;
  select * into v_chamada from public.plt_chat_chamadas where id = p_chamada_id for update;
  if v_chamada.id is null or not exists (
       select 1 from public.plt_chat_participantes p
        where p.conversa_id = v_chamada.conversa_id and p.usuario_id = v_eu and p.saiu_em is null) then
    raise exception 'Você não participa desta conversa.' using errcode = 'insufficient_privilege';
  end if;
  if v_chamada.situacao not in ('tocando', 'em_andamento') then
    raise exception 'Esta chamada já terminou.' using errcode = 'check_violation';
  end if;
  if plt_privado.fn_chat_chamada_dentro(p_chamada_id) >= 50 and not exists (
       select 1 from public.plt_chat_chamada_participantes p
        where p.chamada_id = p_chamada_id and p.usuario_id = v_eu
          and p.entrou_em is not null and p.saiu_em is null) then
    raise exception 'A chamada está cheia (até 50 pessoas).' using errcode = 'check_violation';
  end if;

  -- quem entrou no grupo depois que a chamada começou também pode entrar
  insert into public.plt_chat_chamada_participantes (chamada_id, usuario_id, resposta, entrou_em)
  values (p_chamada_id, v_eu, 'atendeu', now())
  on conflict (chamada_id, usuario_id) do update
     set resposta  = case when plt_chat_chamada_participantes.resposta = 'ligou' then 'ligou' else 'atendeu' end,
         entrou_em = coalesce(plt_chat_chamada_participantes.entrou_em, now()),
         saiu_em   = null;

  if v_chamada.situacao = 'tocando' and v_eu <> v_chamada.iniciada_por then
    update public.plt_chat_chamadas
       set situacao = 'em_andamento', atendida_em = now()
     where id = p_chamada_id;
  end if;

  perform plt_privado.fn_chat_chamada_avisar(p_chamada_id,
    jsonb_build_object('acao', 'atendida', 'por', v_eu, 'aparelho', left(p_aparelho, 40)));

  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
  values (v_eu, 'chat_chamada_entrou', jsonb_build_object('chamada_id', p_chamada_id));

  return plt_privado.fn_chat_chamada_resposta(p_chamada_id, v_eu, false);
end;
$$;

-- 4.2 · Iniciar: cria a chamada e toca para os outros participantes; se a
-- conversa já tem chamada viva, ENTRA nela.
create or replace function public.plt_fn_chat_chamada_iniciar(
  p_auth uuid, p_conversa_id bigint, p_video boolean, p_aparelho text default null)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu       uuid := plt_privado.fn_chat_chamada_pessoa(p_auth);
  v_tipo     text;
  v_nome     text;
  v_viva     bigint;
  v_id       bigint;
  v_eu_nome  text;
  v_eu_foto  text;
  v_qtd      integer;
begin
  if v_eu is null then
    raise exception 'Entre de novo na plataforma para usar as chamadas.' using errcode = 'insufficient_privilege';
  end if;
  if p_video is null then
    raise exception 'Diga se a chamada é de voz ou de vídeo.' using errcode = 'check_violation';
  end if;
  select c.tipo, c.nome into v_tipo, v_nome
    from public.plt_chat_conversas c
    join public.plt_chat_participantes p on p.conversa_id = c.id
   where c.id = p_conversa_id and p.usuario_id = v_eu and p.saiu_em is null;
  if v_tipo is null then
    raise exception 'Você não participa desta conversa.' using errcode = 'insufficient_privilege';
  end if;
  if not plt_privado.fn_chat_chamada_permitida(v_tipo) then
    raise exception 'Esta conversa não tem chamadas.' using errcode = 'check_violation';
  end if;
  if v_tipo = 'particular' and not plt_privado.fn_chat_pode_escrever(p_conversa_id, v_eu) then
    raise exception 'A outra pessoa não está ativa na plataforma.' using errcode = 'check_violation';
  end if;

  select c.id into v_viva from public.plt_chat_chamadas c
   where c.conversa_id = p_conversa_id and c.situacao in ('tocando', 'em_andamento');
  if v_viva is not null then
    return public.plt_fn_chat_chamada_entrar(p_auth, v_viva, p_aparelho);
  end if;

  -- SESSAO-67 (auditoria): COMEÇAR chamada em grupo segue a regra de escrever
  -- (a chamada vira mensagem na conversa): grupo arquivado ou "só
  -- administradores enviam" não deixa quem não pode escrever começar uma —
  -- mas entrar na que um administrador começou continua livre (acima).
  if v_tipo <> 'particular' and not plt_privado.fn_chat_pode_escrever(p_conversa_id, v_eu) then
    raise exception 'Você não pode começar chamada neste grupo (grupo arquivado ou só os administradores enviam).'
      using errcode = 'check_violation';
  end if;

  begin
    insert into public.plt_chat_chamadas (conversa_id, iniciada_por, video)
    values (p_conversa_id, v_eu, p_video)
    returning id into v_id;
  exception when unique_violation then
    -- duas pessoas apertaram "ligar" ao mesmo tempo: a segunda entra na da primeira
    select c.id into v_viva from public.plt_chat_chamadas c
     where c.conversa_id = p_conversa_id and c.situacao in ('tocando', 'em_andamento');
    return public.plt_fn_chat_chamada_entrar(p_auth, v_viva, p_aparelho);
  end;

  insert into public.plt_chat_chamada_participantes (chamada_id, usuario_id, resposta, entrou_em)
  values (v_id, v_eu, 'ligou', now());
  insert into public.plt_chat_chamada_participantes (chamada_id, usuario_id, resposta)
  select v_id, p.usuario_id, 'tocando'
    from public.plt_chat_participantes p
    join public.plt_usuarios u on u.id = p.usuario_id and u.ativo
   where p.conversa_id = p_conversa_id and p.saiu_em is null and p.usuario_id <> v_eu;
  get diagnostics v_qtd = row_count;

  select u.nome, u.foto_caminho into v_eu_nome, v_eu_foto from public.plt_usuarios u where u.id = v_eu;
  perform plt_privado.fn_chat_chamada_avisar(v_id,
    jsonb_build_object('acao', 'tocar', 'de_id', v_eu, 'de_nome', v_eu_nome, 'de_foto', v_eu_foto,
                       'tipo_conversa', v_tipo, 'nome_conversa', v_nome),
    true);

  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
  values (v_eu, 'chat_chamada_iniciada',
          jsonb_build_object('chamada_id', v_id, 'conversa_id', p_conversa_id,
                             'video', p_video, 'chamados', v_qtd));

  return plt_privado.fn_chat_chamada_resposta(v_id, v_eu, true);
end;
$$;

-- 4.3 · Recusar: a pessoa recusou (o toque para em todos os aparelhos dela).
-- Particular → a chamada termina recusada. Grupo → termina só se ninguém mais
-- está tocando e ninguém atendeu.
create or replace function public.plt_fn_chat_chamada_recusar(p_auth uuid, p_chamada_id bigint)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu       uuid := plt_privado.fn_chat_chamada_pessoa(p_auth);
  v_situacao text;
begin
  if v_eu is null then
    raise exception 'Entre de novo na plataforma para usar as chamadas.' using errcode = 'insufficient_privilege';
  end if;
  select c.situacao into v_situacao from public.plt_chat_chamadas c where c.id = p_chamada_id for update;
  if v_situacao is null or not exists (
       select 1 from public.plt_chat_chamada_participantes p
        where p.chamada_id = p_chamada_id and p.usuario_id = v_eu) then
    raise exception 'Você não participa desta chamada.' using errcode = 'insufficient_privilege';
  end if;

  update public.plt_chat_chamada_participantes
     set resposta = 'recusou'
   where chamada_id = p_chamada_id and usuario_id = v_eu and resposta = 'tocando';
  if found then
    perform plt_privado.fn_chat_chamada_avisar(p_chamada_id,
      jsonb_build_object('acao', 'recusou', 'por', v_eu));
    insert into public.plt_logs_atividade (usuario_id, acao, contexto)
    values (v_eu, 'chat_chamada_recusada', jsonb_build_object('chamada_id', p_chamada_id));
    if v_situacao = 'tocando' and not exists (
         select 1 from public.plt_chat_chamada_participantes p
          where p.chamada_id = p_chamada_id and p.resposta = 'tocando') then
      perform plt_privado.fn_chat_chamada_fechar(p_chamada_id, 'recusada');
    end if;
  end if;
  return jsonb_build_object('chamada_id', p_chamada_id,
    'situacao', (select c.situacao from public.plt_chat_chamadas c where c.id = p_chamada_id));
end;
$$;

-- 4.4 · Encerrar: motivo 'sair' (o botão vermelho), 'cancelar' (quem ligou
-- desistiu antes de atenderem) ou 'sem_resposta' (os 45 s de quem ligou
-- esgotaram — "perdida").
create or replace function public.plt_fn_chat_chamada_encerrar(
  p_auth uuid, p_chamada_id bigint, p_motivo text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu      uuid := plt_privado.fn_chat_chamada_pessoa(p_auth);
  v_chamada public.plt_chat_chamadas%rowtype;
begin
  if v_eu is null then
    raise exception 'Entre de novo na plataforma para usar as chamadas.' using errcode = 'insufficient_privilege';
  end if;
  if p_motivo is null or p_motivo not in ('sair', 'cancelar', 'sem_resposta') then
    raise exception 'Motivo de encerrar desconhecido.' using errcode = 'check_violation';
  end if;
  select * into v_chamada from public.plt_chat_chamadas where id = p_chamada_id for update;
  if v_chamada.id is null or not exists (
       select 1 from public.plt_chat_chamada_participantes p
        where p.chamada_id = p_chamada_id and p.usuario_id = v_eu) then
    raise exception 'Você não participa desta chamada.' using errcode = 'insufficient_privilege';
  end if;

  if p_motivo = 'sair' then
    perform plt_privado.fn_chat_chamada_saida(p_chamada_id, v_eu);
  elsif v_chamada.situacao = 'tocando' then
    if v_eu <> v_chamada.iniciada_por then
      raise exception 'Só quem ligou cancela a chamada.' using errcode = 'insufficient_privilege';
    end if;
    if p_motivo = 'sem_resposta' and now() - v_chamada.criada_em < interval '40 seconds' then
      raise exception 'A chamada ainda está tocando.' using errcode = 'check_violation';
    end if;
    perform plt_privado.fn_chat_chamada_fechar(p_chamada_id,
      case p_motivo when 'cancelar' then 'cancelada' else 'perdida' end);
  end if;

  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
  values (v_eu, 'chat_chamada_encerrada', jsonb_build_object('chamada_id', p_chamada_id, 'motivo', p_motivo));

  return jsonb_build_object('chamada_id', p_chamada_id,
    'situacao', (select c.situacao from public.plt_chat_chamadas c where c.id = p_chamada_id));
end;
$$;

-- 4.5 · O aviso do LiveKit (webhook, assinatura conferida pela função):
-- room_finished → a sala acabou; participant_left / participant_joined.
-- Sala que não é de chamada da plataforma: ignorada. Idempotente.
create or replace function public.plt_fn_chat_chamada_aviso(
  p_sala text, p_evento text, p_identidade text default null)
returns text
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_id     bigint;
  v_pessoa uuid;
begin
  if p_sala is null or p_sala !~ '^plt-chamada-[0-9]{1,18}$' then
    return 'ignorado';
  end if;
  v_id := substring(p_sala from 13)::bigint;
  if not exists (select 1 from public.plt_chat_chamadas c where c.id = v_id) then
    return 'ignorado';
  end if;
  if p_identidade ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    v_pessoa := p_identidade::uuid;
  end if;

  if p_evento = 'room_finished' then
    perform plt_privado.fn_chat_chamada_fechar(v_id, 'perdida'); -- atendida vira 'encerrada'
  elsif p_evento = 'participant_left' and v_pessoa is not null then
    perform plt_privado.fn_chat_chamada_saida(v_id, v_pessoa);
  elsif p_evento = 'participant_joined' and v_pessoa is not null then
    update public.plt_chat_chamada_participantes p
       set entrou_em = coalesce(p.entrou_em, now()), saiu_em = null
      from public.plt_chat_chamadas c
     where c.id = v_id and c.situacao in ('tocando', 'em_andamento')
       and p.chamada_id = v_id and p.usuario_id = v_pessoa
       and (p.entrou_em is null or p.saiu_em is not null);
  else
    return 'ignorado';
  end if;
  return (select c.situacao from public.plt_chat_chamadas c where c.id = v_id);
end;
$$;

-- ----------------------------------------------------------------------------
-- 5 · As portas de leitura (logado): por cursor, 30 por página (teto 50).
-- ----------------------------------------------------------------------------

-- 5.1 · As chamadas de UMA conversa (a junção mostra no histórico).
create or replace function public.plt_fn_chat_chamadas(
  p_conversa_id bigint, p_antes_id bigint default null, p_limite integer default 30)
returns table (
  chamada_id      bigint,
  video           boolean,
  situacao        text,
  iniciada_por    uuid,
  iniciada_nome   text,
  criada_em       timestamptz,
  atendida_em     timestamptz,
  encerrada_em    timestamptz,
  duracao_s       integer,
  participantes   integer,
  minha_resposta  text
)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu uuid := plt_privado.fn_usuario_atual();
begin
  if v_eu is null or not plt_privado.fn_chat_participa(p_conversa_id) then
    raise exception 'Você não participa desta conversa.' using errcode = 'insufficient_privilege';
  end if;
  return query
    select c.id, c.video, c.situacao, c.iniciada_por, u.nome, c.criada_em, c.atendida_em, c.encerrada_em,
           case when c.atendida_em is not null and c.encerrada_em is not null
                then extract(epoch from c.encerrada_em - c.atendida_em)::int end,
           (select count(*)::int from public.plt_chat_chamada_participantes p where p.chamada_id = c.id),
           (select p.resposta from public.plt_chat_chamada_participantes p
             where p.chamada_id = c.id and p.usuario_id = v_eu)
      from public.plt_chat_chamadas c
      join public.plt_usuarios u on u.id = c.iniciada_por
     where c.conversa_id = p_conversa_id
       and (p_antes_id is null or c.id < p_antes_id)
     order by c.id desc
     limit least(greatest(coalesce(p_limite, 30), 1), 50);
end;
$$;

-- 5.2 · "Minhas chamadas": as chamadas em que a pessoa foi chamada ou ligou.
create or replace function public.plt_fn_chat_minhas_chamadas(
  p_antes_id bigint default null, p_limite integer default 30)
returns table (
  chamada_id      bigint,
  conversa_id     bigint,
  tipo_conversa   text,
  titulo          text,
  video           boolean,
  situacao        text,
  iniciada_por    uuid,
  iniciada_nome   text,
  criada_em       timestamptz,
  atendida_em     timestamptz,
  encerrada_em    timestamptz,
  duracao_s       integer,
  minha_resposta  text
)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu uuid := plt_privado.fn_usuario_atual();
begin
  if v_eu is null then
    raise exception 'Entre de novo na plataforma.' using errcode = 'insufficient_privilege';
  end if;
  return query
    select c.id, c.conversa_id, cv.tipo,
           case when cv.tipo = 'particular'
                then (select ou.nome from public.plt_chat_participantes o
                        join public.plt_usuarios ou on ou.id = o.usuario_id
                       where o.conversa_id = cv.id and o.usuario_id <> v_eu limit 1)
                else cv.nome end,
           c.video, c.situacao, c.iniciada_por, u.nome, c.criada_em, c.atendida_em, c.encerrada_em,
           case when c.atendida_em is not null and c.encerrada_em is not null
                then extract(epoch from c.encerrada_em - c.atendida_em)::int end,
           m.resposta
      from (select p.chamada_id, p.resposta from public.plt_chat_chamada_participantes p
             where p.usuario_id = v_eu and (p_antes_id is null or p.chamada_id < p_antes_id)
             order by p.chamada_id desc
             limit least(greatest(coalesce(p_limite, 30), 1), 50)) m
      join public.plt_chat_chamadas c on c.id = m.chamada_id
      join public.plt_chat_conversas cv on cv.id = c.conversa_id
      join public.plt_usuarios u on u.id = c.iniciada_por
     order by c.id desc;
end;
$$;

-- ----------------------------------------------------------------------------
-- Permissões (E-11): as portas da função do servidor, só a chave de serviço;
-- as de leitura, quem está logado; as internas, ninguém de fora.
-- ----------------------------------------------------------------------------
revoke all on function public.plt_fn_chat_chamada_iniciar(uuid, bigint, boolean, text) from public, anon, authenticated;
revoke all on function public.plt_fn_chat_chamada_entrar(uuid, bigint, text)            from public, anon, authenticated;
revoke all on function public.plt_fn_chat_chamada_recusar(uuid, bigint)                 from public, anon, authenticated;
revoke all on function public.plt_fn_chat_chamada_encerrar(uuid, bigint, text)          from public, anon, authenticated;
revoke all on function public.plt_fn_chat_chamada_aviso(text, text, text)               from public, anon, authenticated;
grant execute on function public.plt_fn_chat_chamada_iniciar(uuid, bigint, boolean, text) to service_role;
grant execute on function public.plt_fn_chat_chamada_entrar(uuid, bigint, text)            to service_role;
grant execute on function public.plt_fn_chat_chamada_recusar(uuid, bigint)                 to service_role;
grant execute on function public.plt_fn_chat_chamada_encerrar(uuid, bigint, text)          to service_role;
grant execute on function public.plt_fn_chat_chamada_aviso(text, text, text)               to service_role;

revoke all on function public.plt_fn_chat_chamadas(bigint, bigint, integer) from public, anon;
revoke all on function public.plt_fn_chat_minhas_chamadas(bigint, integer)  from public, anon;
grant execute on function public.plt_fn_chat_chamadas(bigint, bigint, integer) to authenticated;
grant execute on function public.plt_fn_chat_minhas_chamadas(bigint, integer)  to authenticated;

revoke all on function plt_privado.fn_chat_chamada_guardar()                     from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_chamada_participante_guardar()        from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_chamada_permitida(text)               from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_chamada_sala(bigint)                  from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_chamada_pessoa(uuid)                  from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_chamada_dentro(bigint)                from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_chamada_avisar(bigint, jsonb, boolean) from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_chamada_fechar(bigint, text)          from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_chamada_saida(bigint, uuid)           from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_chamada_resposta(bigint, uuid, boolean) from public, anon, authenticated;
