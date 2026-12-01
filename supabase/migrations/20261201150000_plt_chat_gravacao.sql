-- ============================================================================
-- SESSAO-64 · Chat 2.0 — gravação das chamadas (voz e vídeo) para o Google Drive
--
-- A gravação acontece NO NAVEGADOR de quem apertou "Gravar" e vai, em partes,
-- direto para o Google Drive da conta da empresa (decisão P17 do guia da noite
-- de 01/12). NENHUM byte de áudio ou vídeo passa pelo banco nem pelo
-- armazenamento da Supabase. O banco guarda só o FATO: quem gravou qual
-- chamada, para que e-mail, a situação, as horas, o tamanho e o id do arquivo
-- no Drive (o link é calculado dele).
--
--   1 · a configuração do admin (uma linha): o e-mail padrão e se pode enviar
--       para e-mail de fora da empresa (padrão: pode, com confirmação)
--   2 · a tabela das gravações — guarda por gatilho: nada se apaga; a situação
--       só anda para frente (gravando → enviando → concluida | falhou)
--   3 · o aviso pelo websocket: evento 'gravacao' (acao comecou | parou) no
--       canal PESSOAL de cada participante da chamada (o mesmo das chamadas —
--       zero canal novo)
--   4 · as portas da função do servidor `chat-gravacao` (só a chave de
--       serviço): iniciar, parar, dados, concluir, falhar — a pessoa chega
--       conferida pelo token (o `sub`); a participação, aqui
--   5 · as portas do navegador: a configuração (ler; salvar só admin) e as
--       gravações de uma conversa por cursor (30 por página, teto 50)
--
-- Uma gravação por vez em cada chamada: índice único parcial. A gravação de
-- quem SAIU da chamada sem avisar (aba fechada à força) não segura a vez dos
-- outros: o próximo "iniciar" encerra como "falhou" (pelo FATO — nada de
-- relógio no banco).
--
-- Não toca plt_chat_mensagens nem as funções da fundação (SESSAO-60), nem as
-- tabelas e funções das chamadas (SESSAO-63): só LÊ as duas tabelas delas. O
-- aviso "Fulano gravou a chamada" na linha do tempo é da junção (SESSAO-66).
-- Idempotente: roda duas vezes sem erro. Só estrutura: a única linha gravada
-- é a da configuração (semente, `on conflict do nothing`).
-- ============================================================================
set local lock_timeout = '5s';

-- ----------------------------------------------------------------------------
-- 1 · A configuração do admin (uma linha só — o mesmo molde de plt_tempo_config)
-- ----------------------------------------------------------------------------
create table if not exists public.plt_chat_gravacao_config (
  id               smallint    primary key default 1 check (id = 1),
  email_padrao     text        not null default 'contato@domoby.com.br',
  dominio_empresa  text        not null default 'domoby.com.br',
  permitir_externo boolean     not null default true,
  atualizado_em    timestamptz not null default now(),
  atualizado_por   uuid        references public.plt_usuarios(id) on delete set null,
  constraint plt_chat_gravacao_config_email_ck check (
    length(email_padrao) <= 254 and email_padrao = lower(email_padrao)
    and email_padrao ~ '^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$'),
  constraint plt_chat_gravacao_config_dominio_ck check (
    length(dominio_empresa) <= 120 and dominio_empresa = lower(dominio_empresa)
    and dominio_empresa ~ '^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$')
);
insert into public.plt_chat_gravacao_config (id) values (1) on conflict (id) do nothing;

comment on table public.plt_chat_gravacao_config is
  'SESSAO-64: a configuração da gravação das chamadas (uma linha). email_padrao = para onde a gravação vai se a pessoa não trocar (o arquivo mora sempre no Drive dessa conta); dominio_empresa = o que é "e-mail da empresa"; permitir_externo = se pode enviar para e-mail de fora (padrão: pode, com confirmação). Só admin muda, pela porta.';

-- a chave estrangeira de quem mudou (a exclusão de cadastro confere por ela)
create index if not exists plt_chat_gravacao_config_atualizado_por_idx
  on public.plt_chat_gravacao_config (atualizado_por);

alter table public.plt_chat_gravacao_config enable row level security;
revoke all on public.plt_chat_gravacao_config from anon, authenticated;

-- ----------------------------------------------------------------------------
-- 2 · As gravações
-- ----------------------------------------------------------------------------
create table if not exists public.plt_chat_gravacoes (
  id               bigint generated always as identity primary key,
  chamada_id       bigint      not null references public.plt_chat_chamadas(id),
  gravada_por      uuid        not null references public.plt_usuarios(id),
  video            boolean     not null,
  destino          text        not null,
  situacao         text        not null default 'gravando',
  iniciada_em      timestamptz not null default now(),
  parou_em         timestamptz,
  tamanho_bytes    bigint,
  drive_arquivo_id text,
  -- SESSAO-67 (auditoria): o resumo (sha-256) da sessão de envio que o n8n
  -- abriu para ESTA gravação — concluir, interromper e cada parte só aceitam a
  -- mesma sessão (nada de usar a sessão ou o arquivo de outra pessoa)
  sessao_resumo    text,
  constraint plt_chat_gravacoes_sessao_ck check (sessao_resumo is null or sessao_resumo ~ '^[0-9a-f]{64}$'),
  constraint plt_chat_gravacoes_situacao_ck check (
    situacao in ('gravando', 'enviando', 'concluida', 'falhou')),
  constraint plt_chat_gravacoes_destino_ck check (
    length(destino) <= 254 and destino = lower(destino)
    and destino ~ '^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$'),
  constraint plt_chat_gravacoes_horas_ck check (
    (situacao = 'gravando') = (parou_em is null)
    and (parou_em is null or parou_em >= iniciada_em)),
  constraint plt_chat_gravacoes_concluida_ck check (
    situacao <> 'concluida' or (drive_arquivo_id is not null and tamanho_bytes is not null)),
  constraint plt_chat_gravacoes_tamanho_ck check (tamanho_bytes is null or tamanho_bytes >= 0),
  constraint plt_chat_gravacoes_arquivo_ck check (
    drive_arquivo_id is null or drive_arquivo_id ~ '^[A-Za-z0-9_-]{10,200}$')
);

comment on table public.plt_chat_gravacoes is
  'Gravações das chamadas do chat (SESSAO-64). O arquivo vai do navegador de quem gravou direto para o Google Drive da conta da empresa (nada passa pela Supabase). Aqui: a chamada, quem gravou, se é vídeo (= a chamada é de vídeo), o e-mail de destino, a situação, as horas, o tamanho e o id do arquivo no Drive. A duração é parou_em − iniciada_em e o link é https://drive.google.com/file/d/{id}/view (calculados, sem coluna). Nada se apaga; a situação só anda para frente (gatilho).';
comment on column public.plt_chat_gravacoes.destino is
  'O e-mail que recebe o link (o padrão da configuração ou o que a pessoa digitou). O arquivo continua no Drive da empresa; e-mail diferente do padrão recebe o arquivo compartilhado.';

-- uma gravação por vez em cada chamada
create unique index if not exists plt_chat_gravacoes_gravando_uq
  on public.plt_chat_gravacoes (chamada_id) where situacao = 'gravando';
-- as gravações de uma chamada (cursor) — cobre também a chave estrangeira
create index if not exists plt_chat_gravacoes_chamada_idx
  on public.plt_chat_gravacoes (chamada_id, id desc);
-- chave estrangeira de quem gravou (a exclusão de cadastro confere por ela)
create index if not exists plt_chat_gravacoes_gravada_por_idx
  on public.plt_chat_gravacoes (gravada_por);

-- Guarda (M-14: vale até para a chave de serviço)
create or replace function plt_privado.fn_chat_gravacao_guardar()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if tg_op = 'DELETE' then
    raise exception 'Gravação não se apaga — o histórico fica.';
  end if;
  if new.chamada_id is distinct from old.chamada_id
     or new.gravada_por is distinct from old.gravada_por
     or new.video is distinct from old.video
     or new.destino is distinct from old.destino
     or new.iniciada_em is distinct from old.iniciada_em then
    raise exception 'Numa gravação, só a situação, o fim, o tamanho e o arquivo mudam.';
  end if;
  if old.situacao in ('concluida', 'falhou') and new is distinct from old then
    raise exception 'Gravação terminada não muda mais.';
  end if;
  if old.situacao = 'enviando' and new.situacao = 'gravando' then
    raise exception 'A gravação parada não volta a gravar.';
  end if;
  if old.parou_em is not null and new.parou_em is distinct from old.parou_em then
    raise exception 'A hora em que a gravação parou não muda.';
  end if;
  -- SESSAO-67 (auditoria): a sessão de envio se liga UMA vez e não troca
  if old.sessao_resumo is not null and new.sessao_resumo is distinct from old.sessao_resumo then
    raise exception 'A sessão de envio da gravação não muda.';
  end if;
  return new;
end;
$$;

drop trigger if exists plt_chat_gravacoes_guardar on public.plt_chat_gravacoes;
create trigger plt_chat_gravacoes_guardar
  before update or delete on public.plt_chat_gravacoes
  for each row execute function plt_privado.fn_chat_gravacao_guardar();

-- RLS ligada e NENHUMA política: o navegador não lê a tabela — só as portas.
alter table public.plt_chat_gravacoes enable row level security;
revoke all on public.plt_chat_gravacoes from anon, authenticated;

-- ----------------------------------------------------------------------------
-- 3 · O aviso pelo websocket: evento 'gravacao' no canal de cada participante
--     da chamada (quem ainda vai entrar também recebe: a tela já sabe ao entrar)
-- ----------------------------------------------------------------------------
create or replace function plt_privado.fn_chat_gravacao_avisar(p_gravacao_id bigint, p_acao text)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_destino uuid;
  v_carga   jsonb;
begin
  select jsonb_build_object(
           'acao',         p_acao,
           'gravacao_id',  g.id,
           'chamada_id',   g.chamada_id,
           'conversa_id',  c.conversa_id,
           'por',          g.gravada_por,
           'por_nome',     u.nome,
           'video',        g.video,
           'situacao',     g.situacao)
    into v_carga
    from public.plt_chat_gravacoes g
    join public.plt_chat_chamadas c on c.id = g.chamada_id
    join public.plt_usuarios u on u.id = g.gravada_por
   where g.id = p_gravacao_id;
  if v_carga is null then
    return;
  end if;
  for v_destino in
    select p.usuario_id from public.plt_chat_chamada_participantes p
     where p.chamada_id = (v_carga->>'chamada_id')::bigint
  loop
    perform plt_privado.fn_chat_sinal(v_destino, 'gravacao', v_carga);
  end loop;
end;
$$;

-- O título da conversa visto por quem grava (vai no nome do arquivo e no
-- e-mail): o nome do grupo, ou "Fulano e Beltrano" na particular.
create or replace function plt_privado.fn_chat_gravacao_titulo(p_conversa_id bigint)
returns text
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select case when c.tipo = 'particular'
              then (select string_agg(u.nome, ' e ' order by u.nome)
                      from public.plt_chat_participantes p
                      join public.plt_usuarios u on u.id = p.usuario_id
                     where p.conversa_id = c.id)
              else coalesce(c.nome, 'Conversa') end
    from public.plt_chat_conversas c where c.id = p_conversa_id;
$$;

-- Uma gravação da pessoa (conferida). Devolve a linha ou erro humano.
create or replace function plt_privado.fn_chat_gravacao_minha(p_auth uuid, p_gravacao_id bigint)
returns public.plt_chat_gravacoes
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu  uuid := plt_privado.fn_chat_chamada_pessoa(p_auth);
  v_g   public.plt_chat_gravacoes%rowtype;
begin
  if v_eu is null then
    raise exception 'Entre de novo na plataforma para gravar.' using errcode = 'insufficient_privilege';
  end if;
  select * into v_g from public.plt_chat_gravacoes where id = p_gravacao_id for update;
  if v_g.id is null or v_g.gravada_por <> v_eu then
    raise exception 'Esta gravação não é sua.' using errcode = 'insufficient_privilege';
  end if;
  return v_g;
end;
$$;

-- ----------------------------------------------------------------------------
-- 4 · As portas da função do servidor `chat-gravacao` (só a chave de serviço).
--     p_auth = o `sub` do token, já conferido (localmente) pela função.
-- ----------------------------------------------------------------------------

-- 4.1 · Iniciar: confere a pessoa, que ela ESTÁ na chamada, a chamada em
-- andamento, o e-mail (e a regra de fora da empresa) e se ninguém mais grava.
create or replace function public.plt_fn_chat_gravacao_iniciar(
  p_auth uuid, p_chamada_id bigint, p_destino text default null, p_confirmou_externo boolean default false)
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
begin
  if v_eu is null then
    raise exception 'Entre de novo na plataforma para gravar.' using errcode = 'insufficient_privilege';
  end if;
  select * into v_chamada from public.plt_chat_chamadas where id = p_chamada_id for update;
  if v_chamada.id is null or not exists (
       select 1 from public.plt_chat_participantes p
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
  if v_externo and not coalesce(p_confirmou_externo, false) then
    raise exception 'Este e-mail não é da Domoby. Confirme para enviar mesmo assim.' using errcode = 'check_violation';
  end if;

  -- a gravação de quem já SAIU da chamada (aba fechada à força) não segura a vez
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
    values (p_chamada_id, v_eu, v_chamada.video, v_destino)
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
                             'externo', v_externo, 'video', v_chamada.video));

  return jsonb_build_object(
    'gravacao_id',  v_id,
    'chamada_id',   p_chamada_id,
    'conversa_id',  v_chamada.conversa_id,
    'video',        v_chamada.video,
    'destino',      v_destino,
    'externo',      v_externo,
    'email_padrao', v_cfg.email_padrao,
    'iniciada_em',  (select g.iniciada_em from public.plt_chat_gravacoes g where g.id = v_id),
    'titulo',       plt_privado.fn_chat_gravacao_titulo(v_chamada.conversa_id),
    'eu_nome',      (select u.nome from public.plt_usuarios u where u.id = v_eu));
end;
$$;

-- 4.2 · Parar: a pessoa tocou "Parar" (ou saiu da chamada) — os outros veem o
-- selo sumir na hora; o arquivo ainda termina de subir ("enviando").
create or replace function public.plt_fn_chat_gravacao_parar(p_auth uuid, p_gravacao_id bigint)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_g public.plt_chat_gravacoes%rowtype := plt_privado.fn_chat_gravacao_minha(p_auth, p_gravacao_id);
begin
  if v_g.situacao = 'gravando' then
    update public.plt_chat_gravacoes set situacao = 'enviando', parou_em = now() where id = p_gravacao_id;
    perform plt_privado.fn_chat_gravacao_avisar(p_gravacao_id, 'parou');
    insert into public.plt_logs_atividade (usuario_id, acao, contexto)
    values (v_g.gravada_por, 'chat_gravacao_parada',
            jsonb_build_object('gravacao_id', p_gravacao_id, 'chamada_id', v_g.chamada_id));
  end if;
  return jsonb_build_object('gravacao_id', p_gravacao_id,
    'situacao', (select g.situacao from public.plt_chat_gravacoes g where g.id = p_gravacao_id));
end;
$$;

-- 4.3 · Os dados para o n8n terminar (pasta, compartilhar, e-mail): quem
-- gravou, o destino, as horas, o título e QUEM PARTICIPOU (entrou na chamada).
create or replace function public.plt_fn_chat_gravacao_dados(p_auth uuid, p_gravacao_id bigint)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_g        public.plt_chat_gravacoes%rowtype := plt_privado.fn_chat_gravacao_minha(p_auth, p_gravacao_id);
  v_conversa bigint;
begin
  select c.conversa_id into v_conversa from public.plt_chat_chamadas c where c.id = v_g.chamada_id;
  return jsonb_build_object(
    'gravacao_id',      v_g.id,
    'chamada_id',       v_g.chamada_id,
    'conversa_id',      v_conversa,
    'video',            v_g.video,
    'destino',          v_g.destino,
    'situacao',         v_g.situacao,
    'iniciada_em',      v_g.iniciada_em,
    'parou_em',         v_g.parou_em,
    'drive_arquivo_id', v_g.drive_arquivo_id,
    'sessao_resumo',    v_g.sessao_resumo,
    'email_padrao',     (select c.email_padrao from public.plt_chat_gravacao_config c where c.id = 1),
    'titulo',           plt_privado.fn_chat_gravacao_titulo(v_conversa),
    'gravada_por_nome', (select u.nome from public.plt_usuarios u where u.id = v_g.gravada_por),
    'participantes',    coalesce((
      select jsonb_agg(u.nome order by p.entrou_em, u.nome)
        from public.plt_chat_chamada_participantes p
        join public.plt_usuarios u on u.id = p.usuario_id
       where p.chamada_id = v_g.chamada_id and p.entrou_em is not null), '[]'::jsonb));
end;
$$;

-- 4.3b · SESSAO-67 (auditoria): liga a sessão de envio (o resumo sha-256 do
-- endereço que o n8n devolveu) à gravação — só a função chat-gravacao, só
-- enquanto grava e só uma vez.
create or replace function public.plt_fn_chat_gravacao_sessao(p_auth uuid, p_gravacao_id bigint, p_resumo text)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_g public.plt_chat_gravacoes%rowtype := plt_privado.fn_chat_gravacao_minha(p_auth, p_gravacao_id);
begin
  if p_resumo is null or p_resumo !~ '^[0-9a-f]{64}$' then
    raise exception 'Sessão de envio inválida.' using errcode = 'check_violation';
  end if;
  if v_g.situacao <> 'gravando' or v_g.sessao_resumo is not null then
    raise exception 'Esta gravação já tem a sessão de envio.' using errcode = 'check_violation';
  end if;
  update public.plt_chat_gravacoes set sessao_resumo = p_resumo where id = p_gravacao_id;
end;
$$;

-- 4.4 · Concluir: o arquivo terminou de subir e o n8n o arrumou (pasta, nome,
-- compartilhado, e-mail). Idempotente: concluir de novo devolve o mesmo.
create or replace function public.plt_fn_chat_gravacao_concluir(
  p_auth uuid, p_gravacao_id bigint, p_tamanho_bytes bigint, p_drive_arquivo_id text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_g public.plt_chat_gravacoes%rowtype := plt_privado.fn_chat_gravacao_minha(p_auth, p_gravacao_id);
begin
  if v_g.situacao = 'falhou' then
    raise exception 'Esta gravação foi interrompida.' using errcode = 'check_violation';
  end if;
  if v_g.situacao in ('gravando', 'enviando') then
    if p_drive_arquivo_id is null or p_drive_arquivo_id !~ '^[A-Za-z0-9_-]{10,200}$'
       or p_tamanho_bytes is null or p_tamanho_bytes < 0 then
      raise exception 'O arquivo da gravação não foi confirmado pelo Drive.' using errcode = 'check_violation';
    end if;
    update public.plt_chat_gravacoes
       set situacao = 'concluida', parou_em = coalesce(parou_em, now()),
           tamanho_bytes = p_tamanho_bytes, drive_arquivo_id = p_drive_arquivo_id
     where id = p_gravacao_id;
    if v_g.situacao = 'gravando' then
      perform plt_privado.fn_chat_gravacao_avisar(p_gravacao_id, 'parou');
    end if;
    insert into public.plt_logs_atividade (usuario_id, acao, contexto)
    values (v_g.gravada_por, 'chat_gravacao_concluida',
            jsonb_build_object('gravacao_id', p_gravacao_id, 'chamada_id', v_g.chamada_id,
                               'tamanho_bytes', p_tamanho_bytes, 'destino', v_g.destino));
  end if;
  return (select jsonb_build_object('gravacao_id', g.id, 'situacao', g.situacao,
                                    'drive_arquivo_id', g.drive_arquivo_id, 'destino', g.destino)
            from public.plt_chat_gravacoes g where g.id = p_gravacao_id);
end;
$$;

-- 4.5 · Falhar: não deu para gravar/enviar (o n8n não abriu o envio, a aba
-- fechou no meio, o Drive recusou). Idempotente.
create or replace function public.plt_fn_chat_gravacao_falhar(p_auth uuid, p_gravacao_id bigint)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_g public.plt_chat_gravacoes%rowtype := plt_privado.fn_chat_gravacao_minha(p_auth, p_gravacao_id);
begin
  if v_g.situacao in ('gravando', 'enviando') then
    update public.plt_chat_gravacoes set situacao = 'falhou', parou_em = coalesce(parou_em, now())
     where id = p_gravacao_id;
    if v_g.situacao = 'gravando' then
      perform plt_privado.fn_chat_gravacao_avisar(p_gravacao_id, 'parou');
    end if;
    insert into public.plt_logs_atividade (usuario_id, acao, contexto)
    values (v_g.gravada_por, 'chat_gravacao_falhou',
            jsonb_build_object('gravacao_id', p_gravacao_id, 'chamada_id', v_g.chamada_id));
  end if;
  return jsonb_build_object('gravacao_id', p_gravacao_id,
    'situacao', (select g.situacao from public.plt_chat_gravacoes g where g.id = p_gravacao_id));
end;
$$;

-- ----------------------------------------------------------------------------
-- 5 · As portas do navegador
-- ----------------------------------------------------------------------------

-- 5.1 · A configuração (a janela "Gravar esta chamada?" pede no clique).
create or replace function public.plt_fn_chat_gravacao_config()
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
begin
  if plt_privado.fn_usuario_atual() is null then
    raise exception 'Entre de novo na plataforma.' using errcode = 'insufficient_privilege';
  end if;
  return (select jsonb_build_object('email_padrao', c.email_padrao, 'dominio_empresa', c.dominio_empresa,
                                    'permitir_externo', c.permitir_externo, 'atualizado_em', c.atualizado_em)
            from public.plt_chat_gravacao_config c where c.id = 1);
end;
$$;

-- 5.2 · Salvar a configuração (só admin; vai para a trilha de atividade).
create or replace function public.plt_fn_chat_gravacao_config_salvar(
  p_email_padrao text, p_permitir_externo boolean)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu    uuid := plt_privado.fn_usuario_atual();
  v_email text := lower(btrim(coalesce(p_email_padrao, '')));
begin
  if v_eu is null or not plt_privado.fn_eh_admin() then
    raise exception 'Só o administrador muda a gravação das chamadas.' using errcode = 'insufficient_privilege';
  end if;
  if p_permitir_externo is null then
    raise exception 'Diga se pode enviar para e-mail de fora da empresa.' using errcode = 'check_violation';
  end if;
  if length(v_email) > 254 or v_email !~ '^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$' then
    raise exception 'Confira o e-mail: ele não parece um endereço válido.' using errcode = 'check_violation';
  end if;
  update public.plt_chat_gravacao_config
     set email_padrao = v_email, permitir_externo = p_permitir_externo,
         atualizado_em = now(), atualizado_por = v_eu
   where id = 1;
  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
  values (v_eu, 'chat_gravacao_config',
          jsonb_build_object('email_padrao', v_email, 'permitir_externo', p_permitir_externo));
  return public.plt_fn_chat_gravacao_config();
end;
$$;

-- 5.3 · As gravações de UMA conversa (a junção mostra no histórico): por
-- cursor (a gravação mais antiga da página anterior), 30 por página, teto 50.
-- O e-mail de destino só aparece para quem gravou.
create or replace function public.plt_fn_chat_gravacoes(
  p_conversa_id bigint, p_antes_id bigint default null, p_limite integer default 30)
returns table (
  gravacao_id      bigint,
  chamada_id       bigint,
  video            boolean,
  situacao         text,
  gravada_por      uuid,
  gravada_nome     text,
  iniciada_em      timestamptz,
  parou_em         timestamptz,
  duracao_s        integer,
  tamanho_bytes    bigint,
  link             text,
  destino          text
)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu      uuid := plt_privado.fn_usuario_atual();
  v_cursor  bigint;
begin
  if v_eu is null or not plt_privado.fn_chat_participa(p_conversa_id) then
    raise exception 'Você não participa desta conversa.' using errcode = 'insufficient_privilege';
  end if;
  if p_antes_id is not null then
    select g.chamada_id into v_cursor from public.plt_chat_gravacoes g where g.id = p_antes_id;
  end if;
  return query
    select g.id, g.chamada_id, g.video, g.situacao, g.gravada_por, u.nome, g.iniciada_em, g.parou_em,
           case when g.parou_em is not null then extract(epoch from g.parou_em - g.iniciada_em)::int end,
           g.tamanho_bytes,
           case when g.drive_arquivo_id is not null
                then 'https://drive.google.com/file/d/' || g.drive_arquivo_id || '/view' end,
           case when g.gravada_por = v_eu then g.destino end
      from public.plt_chat_chamadas c
      join public.plt_chat_gravacoes g on g.chamada_id = c.id
      join public.plt_usuarios u on u.id = g.gravada_por
     where c.conversa_id = p_conversa_id
       -- o cursor nos DOIS lados: o índice da conversa começa no lugar certo
       and (p_antes_id is null or (c.id <= v_cursor and (g.chamada_id, g.id) < (v_cursor, p_antes_id)))
     order by c.id desc, g.id desc
     limit least(greatest(coalesce(p_limite, 30), 1), 50);
end;
$$;

-- ----------------------------------------------------------------------------
-- Permissões (E-11): as portas da função do servidor, só a chave de serviço;
-- as do navegador, quem está logado; as internas, ninguém de fora.
-- ----------------------------------------------------------------------------
revoke all on function public.plt_fn_chat_gravacao_iniciar(uuid, bigint, text, boolean) from public, anon, authenticated;
revoke all on function public.plt_fn_chat_gravacao_parar(uuid, bigint)                  from public, anon, authenticated;
revoke all on function public.plt_fn_chat_gravacao_dados(uuid, bigint)                  from public, anon, authenticated;
revoke all on function public.plt_fn_chat_gravacao_sessao(uuid, bigint, text)           from public, anon, authenticated;
revoke all on function public.plt_fn_chat_gravacao_concluir(uuid, bigint, bigint, text) from public, anon, authenticated;
revoke all on function public.plt_fn_chat_gravacao_falhar(uuid, bigint)                 from public, anon, authenticated;
grant execute on function public.plt_fn_chat_gravacao_iniciar(uuid, bigint, text, boolean) to service_role;
grant execute on function public.plt_fn_chat_gravacao_parar(uuid, bigint)                  to service_role;
grant execute on function public.plt_fn_chat_gravacao_dados(uuid, bigint)                  to service_role;
grant execute on function public.plt_fn_chat_gravacao_sessao(uuid, bigint, text)           to service_role;
grant execute on function public.plt_fn_chat_gravacao_concluir(uuid, bigint, bigint, text) to service_role;
grant execute on function public.plt_fn_chat_gravacao_falhar(uuid, bigint)                 to service_role;

revoke all on function public.plt_fn_chat_gravacao_config()                       from public, anon;
revoke all on function public.plt_fn_chat_gravacao_config_salvar(text, boolean)   from public, anon;
revoke all on function public.plt_fn_chat_gravacoes(bigint, bigint, integer)      from public, anon;
grant execute on function public.plt_fn_chat_gravacao_config()                     to authenticated;
grant execute on function public.plt_fn_chat_gravacao_config_salvar(text, boolean) to authenticated;
grant execute on function public.plt_fn_chat_gravacoes(bigint, bigint, integer)    to authenticated;

revoke all on function plt_privado.fn_chat_gravacao_guardar()              from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_gravacao_avisar(bigint, text)   from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_gravacao_titulo(bigint)         from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_gravacao_minha(uuid, bigint)    from public, anon, authenticated;
