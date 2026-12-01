-- ============================================================================
-- SESSAO-62 · Chat 2.0 · Emojis e figurinhas — o banco das figurinhas
-- (branch sessao-62-chat-emojis-e-figurinhas; faixa 20261201120000–129999)
--
-- Os emojis não tocam o banco (são texto; a reação já tem a porta da
-- fundação). Aqui nascem as FIGURINHAS (P9 · guia §4.4):
--
--   1 · plt_chat_figurinhas — o arquivo, guardado UMA VEZ pelo conteúdo
--       (sha256): a mesma figurinha enviada ou salva mil vezes é uma linha e
--       um arquivo só. O caminho não se guarda: é sempre
--       `figurinhas/{sha256}.webp` no balde público plt-figurinhas.
--   2 · plt_chat_minhas_figurinhas — a coleção de cada pessoa (favorita,
--       quando adicionou, quando usou por último).
--   3 · plt_chat_figurinha_pacotes + plt_chat_figurinha_pacote_itens — os
--       pacotes (da pessoa, ou "da empresa" = dono nulo, que só o admin mexe e
--       todos veem), com a ordem das figurinhas.
--   4 · o tipo `figurinha` LIGADO: a função-filha do validador
--       (fn_chat_validar_figurinha) troca a que recusava; um gatilho antes de
--       gravar completa os `dados` a partir do banco — quem envia manda só
--       {figurinha_id} (e o pacote da empresa de onde veio, se veio de um) e o
--       banco escreve o resto (sha256, animada): ninguém mente o arquivo.
--   5 · as portas (todas por função; as tabelas ficam fora da API).
--   6 · o balde plt-figurinhas (público, nome imprevisível, só .webp ≤ 500 kB,
--       ninguém lista nem apaga) e a limpeza da madrugada: figurinha que
--       ninguém tem, que não está em pacote e que nenhuma mensagem cita sai do
--       banco e do armazenamento (01:40 de Natal, uma vez por dia).
--
-- Nada aqui grava, muda ou apaga dado que já existe: tabelas novas e vazias,
-- funções, um gatilho (só para o tipo figurinha), um índice parcial nas
-- mensagens (só as figurinhas — hoje nenhuma), o balde e o agendamento.
-- ============================================================================
set local lock_timeout = '5s';

-- ----------------------------------------------------------------------------
-- 1 · As tabelas
-- ----------------------------------------------------------------------------
create table if not exists public.plt_chat_figurinhas (
  id          bigint generated always as identity primary key,
  sha256      text     not null,
  animada     boolean  not null default false,
  tamanho     integer  not null,
  largura     smallint not null,
  altura      smallint not null,
  criada_por  uuid references public.plt_usuarios (id) on delete set null,
  criada_em   timestamptz not null default now(),
  constraint plt_chat_figurinhas_sha_ck check (sha256 ~ '^[0-9a-f]{64}$'),
  -- P9: parada até 100 kB, animada até 500 kB (o limite do WhatsApp)
  constraint plt_chat_figurinhas_tamanho_ck check (tamanho between 1 and 512000 and (animada or tamanho <= 102400)),
  constraint plt_chat_figurinhas_medidas_ck check (largura between 1 and 512 and altura between 1 and 512)
);
create unique index if not exists plt_chat_figurinhas_sha_uq on public.plt_chat_figurinhas (sha256);
create index if not exists plt_chat_figurinhas_criada_por_idx on public.plt_chat_figurinhas (criada_por);
alter table public.plt_chat_figurinhas enable row level security;
revoke all on table public.plt_chat_figurinhas from public, anon, authenticated;
comment on table public.plt_chat_figurinhas is
  'SESSAO-62 (P9): o arquivo de cada figurinha, UMA linha por conteúdo (sha256 do WebP). O arquivo mora em plt-figurinhas/figurinhas/{sha256}.webp (o caminho não se guarda: é sempre esse). Lida só pelas portas.';

create table if not exists public.plt_chat_figurinha_pacotes (
  id            bigint generated always as identity primary key,
  nome          text not null,
  -- nulo = pacote DA EMPRESA (só o admin cria e mexe; todos veem)
  dono_id       uuid references public.plt_usuarios (id) on delete cascade,
  criado_em     timestamptz not null default now(),
  constraint plt_chat_figurinha_pacotes_nome_ck check (char_length(btrim(nome)) between 1 and 40)
);
create index if not exists plt_chat_figurinha_pacotes_dono_idx on public.plt_chat_figurinha_pacotes (dono_id);
alter table public.plt_chat_figurinha_pacotes enable row level security;
revoke all on table public.plt_chat_figurinha_pacotes from public, anon, authenticated;
comment on table public.plt_chat_figurinha_pacotes is
  'SESSAO-62: os pacotes de figurinhas. Dono = a pessoa (pessoal, ninguém mais vê) ou nulo (da empresa: o admin publica, todos veem).';

create table if not exists public.plt_chat_figurinha_pacote_itens (
  pacote_id    bigint   not null references public.plt_chat_figurinha_pacotes (id) on delete cascade,
  figurinha_id bigint   not null references public.plt_chat_figurinhas (id),
  ordem        smallint not null,
  primary key (pacote_id, figurinha_id)
);
create index if not exists plt_chat_figurinha_pacote_itens_ordem_idx on public.plt_chat_figurinha_pacote_itens (pacote_id, ordem);
create index if not exists plt_chat_figurinha_pacote_itens_figurinha_idx on public.plt_chat_figurinha_pacote_itens (figurinha_id);
alter table public.plt_chat_figurinha_pacote_itens enable row level security;
revoke all on table public.plt_chat_figurinha_pacote_itens from public, anon, authenticated;
comment on table public.plt_chat_figurinha_pacote_itens is
  'SESSAO-62: as figurinhas de cada pacote, na ordem (até 120 por pacote).';

create table if not exists public.plt_chat_minhas_figurinhas (
  usuario_id    uuid    not null references public.plt_usuarios (id) on delete cascade,
  figurinha_id  bigint  not null references public.plt_chat_figurinhas (id),
  favorita      boolean not null default false,
  adicionada_em timestamptz not null default now(),
  -- "recentes de uso": nasce = adicionada_em; o envio atualiza (gatilho da mensagem)
  usada_em      timestamptz not null default now(),
  primary key (usuario_id, figurinha_id)
);
-- a lista "minhas figurinhas": favoritas primeiro, depois as usadas por último (cursor)
create index if not exists plt_chat_minhas_figurinhas_lista_idx
  on public.plt_chat_minhas_figurinhas (usuario_id, favorita desc, usada_em desc, figurinha_id desc);
create index if not exists plt_chat_minhas_figurinhas_figurinha_idx on public.plt_chat_minhas_figurinhas (figurinha_id);
alter table public.plt_chat_minhas_figurinhas enable row level security;
revoke all on table public.plt_chat_minhas_figurinhas from public, anon, authenticated;
comment on table public.plt_chat_minhas_figurinhas is
  'SESSAO-62: as figurinhas de cada pessoa (até 500): favorita, quando adicionou, quando usou por último. Pessoal — ninguém mais vê. Os pacotes pessoais apontam para as figurinhas daqui.';

-- As mensagens que citam cada figurinha (a limpeza da madrugada pergunta
-- "alguma mensagem usa?"). Parcial: só as figurinhas — hoje, nenhuma linha.
create index if not exists plt_chat_mensagens_figurinha_idx
  on public.plt_chat_mensagens (((dados ->> 'figurinha_id')::bigint))
  where tipo = 'figurinha';

-- ↪️ revisão r1 (furo de privacidade): o id da figurinha é sequencial — só
-- "existir" não basta. A pessoa VÊ a figurinha quando: foi ela que criou; já
-- está nas dela; está num pacote da empresa (ou num pacote dela); apareceu
-- numa mensagem de conversa em que ela está; ou acabou de subir o MESMO
-- conteúdo nesta transação (quem tem o arquivo tem o conteúdo — a marca
-- `plt.figurinha_importada` só a porta de importar escreve, e só vale até o
-- fim da transação). Quem não vê recebe "não existe" — igual a quem errou o
-- número. Uma regra só, usada em adicionar/favoritar/pôr/mover e no envio.
create or replace function plt_privado.fn_chat_figurinha_visivel(p_figurinha_id bigint, p_eu uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select p_eu is not null and (
       exists (select 1 from public.plt_chat_figurinhas f
                where f.id = p_figurinha_id and f.criada_por = p_eu)
    or exists (select 1 from public.plt_chat_minhas_figurinhas m
                where m.usuario_id = p_eu and m.figurinha_id = p_figurinha_id)
    or exists (select 1 from public.plt_chat_figurinha_pacote_itens i
                 join public.plt_chat_figurinha_pacotes p on p.id = i.pacote_id
                where i.figurinha_id = p_figurinha_id and (p.dono_id is null or p.dono_id = p_eu))
    or exists (select 1 from public.plt_chat_mensagens x
                 join public.plt_chat_participantes pa
                   on pa.conversa_id = x.conversa_id and pa.usuario_id = p_eu
                where x.tipo = 'figurinha' and (x.dados ->> 'figurinha_id')::bigint = p_figurinha_id)
    or coalesce(current_setting('plt.figurinha_importada', true), '') = p_figurinha_id::text);
$$;

comment on function plt_privado.fn_chat_figurinha_visivel(bigint, uuid) is
  'SESSAO-62 (revisão r1): a pessoa vê esta figurinha? (criou; já tem; pacote da empresa ou dela; mensagem numa conversa em que está; ou acabou de importar o mesmo conteúdo nesta transação). Quem não vê recebe "não existe".';

-- ----------------------------------------------------------------------------
-- 2 · O tipo `figurinha` ligado: completar os dados e validar
-- ----------------------------------------------------------------------------

-- Antes de gravar (só o tipo figurinha): os dados vêm do BANCO — quem envia
-- manda o id; o banco escreve o sha256 e se é animada (a bolha desenha sem
-- perguntar nada a ninguém). Também marca "usei agora" na coleção do autor
-- (a ordem "recentes de uso"). Nome em ordem alfabética ANTES do validador da
-- fundação (plt_chat_mensagens_validar): os gatilhos rodam por nome.
create or replace function plt_privado.fn_chat_figurinha_completar()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_id      bigint;
  v_pacote  bigint;
  v_f       public.plt_chat_figurinhas%rowtype;
begin
  if new.dados is null or jsonb_typeof(new.dados) <> 'object'
     or jsonb_typeof(new.dados -> 'figurinha_id') <> 'number' then
    return new;   -- o validador recusa com a mensagem certa
  end if;
  begin
    v_id := (new.dados ->> 'figurinha_id')::bigint;
  exception when others then
    return new;
  end;
  select * into v_f from public.plt_chat_figurinhas f where f.id = v_id;
  if not found then
    return new;
  end if;
  -- revisão r1: só envia (ou encaminha) quem VÊ a figurinha
  if tg_op = 'INSERT' and new.autor_id is not null
     and not plt_privado.fn_chat_figurinha_visivel(v_f.id, new.autor_id) then
    raise exception 'Esta figurinha não existe mais.' using errcode = 'no_data_found';
  end if;
  if jsonb_typeof(new.dados -> 'pacote_id') = 'number' then
    begin
      v_pacote := (new.dados ->> 'pacote_id')::bigint;
    exception when others then
      v_pacote := null;
    end;
    -- só fica o pacote DA EMPRESA que ainda leva a figurinha (encaminhar uma
    -- antiga não falha porque o admin tirou a figurinha do pacote)
    if v_pacote is not null and not exists (
         select 1 from public.plt_chat_figurinha_pacotes p
           join public.plt_chat_figurinha_pacote_itens i on i.pacote_id = p.id
          where p.id = v_pacote and p.dono_id is null and i.figurinha_id = v_f.id) then
      v_pacote := null;
    end if;
  end if;
  new.dados := jsonb_strip_nulls(jsonb_build_object(
    'figurinha_id', v_f.id,
    'sha256',       v_f.sha256,
    'animada',      v_f.animada,
    'pacote_id',    v_pacote));
  if tg_op = 'INSERT' and new.autor_id is not null then
    update public.plt_chat_minhas_figurinhas m
       set usada_em = now()
     where m.usuario_id = new.autor_id and m.figurinha_id = v_f.id;
  end if;
  return new;
end;
$$;

drop trigger if exists plt_chat_mensagens_figurinha_completar on public.plt_chat_mensagens;
create trigger plt_chat_mensagens_figurinha_completar
  before insert or update of dados on public.plt_chat_mensagens
  for each row
  when (new.tipo = 'figurinha')
  execute function plt_privado.fn_chat_figurinha_completar();

-- A função-filha do validador (a fundação deixou recusando; a despachante não
-- muda). Mesma assinatura. Os dados: {figurinha_id, sha256, animada} e,
-- quando a figurinha veio do pacote da empresa, pacote_id (o "Ver pacote").
create or replace function plt_privado.fn_chat_validar_figurinha(p_dados jsonb)
returns void
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_chave  text;
  v_id     bigint;
  v_pacote bigint;
  v_f      public.plt_chat_figurinhas%rowtype;
begin
  if p_dados is null or jsonb_typeof(p_dados -> 'figurinha_id') is distinct from 'number' then
    raise exception 'Escolha uma figurinha para enviar.' using errcode = 'check_violation';
  end if;
  for v_chave in select jsonb_object_keys(p_dados) loop
    if v_chave not in ('figurinha_id', 'sha256', 'animada', 'pacote_id') then
      raise exception 'A figurinha veio num formato que o chat não aceita.' using errcode = 'check_violation';
    end if;
  end loop;
  begin
    v_id := (p_dados ->> 'figurinha_id')::bigint;
  exception when others then
    raise exception 'A figurinha veio num formato que o chat não aceita.' using errcode = 'check_violation';
  end;
  select * into v_f from public.plt_chat_figurinhas f where f.id = v_id;
  if not found then
    raise exception 'Esta figurinha não existe mais.' using errcode = 'no_data_found';
  end if;
  if (p_dados ? 'sha256' and p_dados ->> 'sha256' is distinct from v_f.sha256)
     or (p_dados ? 'animada' and (jsonb_typeof(p_dados -> 'animada') <> 'boolean'
                                  or (p_dados ->> 'animada')::boolean is distinct from v_f.animada)) then
    raise exception 'A figurinha veio num formato que o chat não aceita.' using errcode = 'check_violation';
  end if;
  if p_dados ? 'pacote_id' then
    if jsonb_typeof(p_dados -> 'pacote_id') <> 'number' then
      raise exception 'A figurinha veio num formato que o chat não aceita.' using errcode = 'check_violation';
    end if;
    v_pacote := (p_dados ->> 'pacote_id')::bigint;
    -- só o pacote DA EMPRESA vai junto (o pessoal é da pessoa — ninguém mais vê)
    if not exists (select 1 from public.plt_chat_figurinha_pacotes p
                     join public.plt_chat_figurinha_pacote_itens i on i.pacote_id = p.id
                    where p.id = v_pacote and p.dono_id is null and i.figurinha_id = v_id) then
      raise exception 'A figurinha veio num formato que o chat não aceita.' using errcode = 'check_violation';
    end if;
  end if;
end;
$$;

comment on function plt_privado.fn_chat_validar_figurinha(jsonb) is
  'SESSAO-62: o tipo figurinha LIGADO — a figurinha existe; os dados são {figurinha_id, sha256, animada[, pacote_id do pacote da empresa]} (o gatilho fn_chat_figurinha_completar já os escreveu a partir do banco).';

-- ----------------------------------------------------------------------------
-- 3 · As portas
-- ----------------------------------------------------------------------------

-- Uma figurinha no formato da tela.
create or replace function plt_privado.fn_chat_figurinha_json(p_f public.plt_chat_figurinhas)
returns jsonb
language sql
immutable
as $$
  select jsonb_build_object('id', p_f.id, 'sha256', p_f.sha256, 'animada', p_f.animada);
$$;

-- O pacote pode ser visto por mim? (o meu, ou o da empresa)
create or replace function plt_privado.fn_chat_pacote_visivel(p_pacote_id bigint, p_eu uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (select 1 from public.plt_chat_figurinha_pacotes p
                  where p.id = p_pacote_id and (p.dono_id is null or p.dono_id = p_eu));
$$;

-- A página "minhas figurinhas": favoritas primeiro, depois as usadas por
-- último. Cursor (favorita, usada_em, id) — nada de deslocamento. Teto 100.
create or replace function public.plt_fn_chat_figurinhas_minhas(
  p_antes_favorita boolean     default null,
  p_antes_usada    timestamptz default null,
  p_antes_id       bigint      default null,
  p_limite         integer     default 60
)
returns table (id bigint, sha256 text, animada boolean, favorita boolean, usada_em timestamptz)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu uuid := plt_privado.fn_usuario_atual();
begin
  if v_eu is null then
    raise exception 'Entre na plataforma para ver as figurinhas.' using errcode = 'insufficient_privilege';
  end if;
  return query
    select f.id, f.sha256, f.animada, m.favorita, m.usada_em
      from public.plt_chat_minhas_figurinhas m
      join public.plt_chat_figurinhas f on f.id = m.figurinha_id
     where m.usuario_id = v_eu
       and (p_antes_id is null
            or (m.favorita, m.usada_em, m.figurinha_id) < (p_antes_favorita, p_antes_usada, p_antes_id))
     order by m.favorita desc, m.usada_em desc, m.figurinha_id desc
     limit least(greatest(coalesce(p_limite, 60), 1), 100);
end;
$$;

comment on function public.plt_fn_chat_figurinhas_minhas(boolean, timestamptz, bigint, integer) is
  'SESSAO-62: as figurinhas da pessoa por página (favoritas primeiro, depois recentes de uso), cursor (favorita, usada_em, id), teto 100.';

-- As figurinhas de um pacote (o meu ou o da empresa), na ordem. Cursor pela
-- ordem; teto 120 (o tamanho máximo do pacote).
create or replace function public.plt_fn_chat_figurinhas_do_pacote(
  p_pacote_id    bigint,
  p_depois_ordem integer default null,
  p_limite       integer default 120
)
returns table (id bigint, sha256 text, animada boolean, ordem smallint, minha boolean, favorita boolean)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu uuid := plt_privado.fn_usuario_atual();
begin
  if v_eu is null or not plt_privado.fn_chat_pacote_visivel(p_pacote_id, v_eu) then
    raise exception 'Pacote de figurinhas não encontrado.' using errcode = 'no_data_found';
  end if;
  return query
    select f.id, f.sha256, f.animada, i.ordem,
           m.usuario_id is not null, coalesce(m.favorita, false)
      from public.plt_chat_figurinha_pacote_itens i
      join public.plt_chat_figurinhas f on f.id = i.figurinha_id
      left join public.plt_chat_minhas_figurinhas m on m.usuario_id = v_eu and m.figurinha_id = f.id
     where i.pacote_id = p_pacote_id
       and (p_depois_ordem is null or i.ordem > p_depois_ordem)
     order by i.ordem
     limit least(greatest(coalesce(p_limite, 120), 1), 120);
end;
$$;

-- A abertura da aba "Figurinhas" — UMA ida: os pacotes (os meus e os da
-- empresa, com a capa e quantas têm), a 1ª página das minhas e se eu sou admin
-- (o admin mexe no pacote da empresa).
create or replace function public.plt_fn_chat_figurinhas_abrir(p_limite integer default 60)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu     uuid := plt_privado.fn_usuario_atual();
  v_limite integer := least(greatest(coalesce(p_limite, 60), 1), 100);
begin
  if v_eu is null then
    raise exception 'Entre na plataforma para ver as figurinhas.' using errcode = 'insufficient_privilege';
  end if;
  return jsonb_build_object(
    'admin', plt_privado.fn_eh_admin(),
    'pacotes', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', p.id, 'nome', p.nome, 'empresa', p.dono_id is null,
               'qtd', (select count(*)::int from public.plt_chat_figurinha_pacote_itens i where i.pacote_id = p.id),
               'capa', (select f.sha256 from public.plt_chat_figurinha_pacote_itens i
                          join public.plt_chat_figurinhas f on f.id = i.figurinha_id
                         where i.pacote_id = p.id order by i.ordem limit 1))
             order by (p.dono_id is null), p.criado_em, p.id)
        from public.plt_chat_figurinha_pacotes p
       where p.dono_id = v_eu or p.dono_id is null), '[]'::jsonb),
    'minhas', coalesce((
      select jsonb_agg(to_jsonb(x) order by x.favorita desc, x.usada_em desc, x.id desc)
        from public.plt_fn_chat_figurinhas_minhas(null, null, null, v_limite) x), '[]'::jsonb),
    'limite', v_limite);
end;
$$;

-- Subiu um arquivo novo (importar, criar de uma foto): registra a figurinha
-- (o MESMO conteúdo = a mesma linha — dedupe pelo sha256), põe nas minhas e,
-- se pediu, num pacote meu (ou no da empresa, se admin). O arquivo tem de
-- estar no balde (em produção o banco confere e usa o tamanho de lá).
create or replace function public.plt_fn_chat_figurinha_importar(
  p_sha256    text,
  p_animada   boolean,
  p_tamanho   integer,
  p_largura   integer,
  p_altura    integer,
  p_pacote_id bigint default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu      uuid := plt_privado.fn_usuario_atual();
  v_sha     text := lower(btrim(coalesce(p_sha256, '')));
  v_tamanho integer := p_tamanho;
  v_existe  boolean;
  v_f       public.plt_chat_figurinhas%rowtype;
  v_hoje    integer;
begin
  if v_eu is null then
    raise exception 'Entre na plataforma para importar figurinhas.' using errcode = 'insufficient_privilege';
  end if;
  if v_sha !~ '^[0-9a-f]{64}$' then
    raise exception 'A figurinha veio num formato que o chat não aceita.' using errcode = 'check_violation';
  end if;

  select * into v_f from public.plt_chat_figurinhas f where f.sha256 = v_sha;
  if not found then
    -- limite de proteção: até 300 figurinhas NOVAS por pessoa por dia
    select count(*)::int into v_hoje from public.plt_chat_figurinhas f
     where f.criada_por = v_eu and f.criada_em > now() - interval '1 day';
    if v_hoje >= 300 then
      raise exception 'Você já importou 300 figurinhas hoje. Continue amanhã.' using errcode = 'check_violation';
    end if;
    if to_regclass('storage.objects') is not null then
      -- dinâmico: onde não há armazenamento (o teste), a consulta nem é montada
      execute 'select true, (o.metadata ->> ''size'')::int from storage.objects o where o.bucket_id = $1 and o.name = $2'
        into v_existe, v_tamanho using 'plt-figurinhas', 'figurinhas/' || v_sha || '.webp';
      if v_existe is null then
        raise exception 'O arquivo da figurinha não chegou — tente de novo.' using errcode = 'no_data_found';
      end if;
      v_tamanho := coalesce(v_tamanho, p_tamanho);
    end if;
    if v_tamanho is null or v_tamanho < 1 or v_tamanho > 512000
       or (not coalesce(p_animada, false) and v_tamanho > 102400) then
      raise exception 'Figurinha grande demais: até 100 kB (parada) ou 500 kB (animada).' using errcode = 'check_violation';
    end if;
    if coalesce(p_largura, 0) not between 1 and 512 or coalesce(p_altura, 0) not between 1 and 512 then
      raise exception 'A figurinha tem de ter até 512 × 512 pontos.' using errcode = 'check_violation';
    end if;
    insert into public.plt_chat_figurinhas (sha256, animada, tamanho, largura, altura, criada_por)
    values (v_sha, coalesce(p_animada, false), v_tamanho, p_largura, p_altura, v_eu)
    on conflict (sha256) do nothing
    returning * into v_f;
    if v_f.id is null then
      select * into v_f from public.plt_chat_figurinhas f where f.sha256 = v_sha;
    end if;
  end if;

  -- quem subiu o MESMO conteúdo tem a figurinha: a marca vale só nesta
  -- transação (revisão r1 — a regra de quem vê está em fn_chat_figurinha_visivel)
  perform set_config('plt.figurinha_importada', v_f.id::text, true);

  if p_pacote_id is not null then
    perform public.plt_fn_chat_figurinha_acao(v_f.id, 'por_no_pacote', p_pacote_id);
    if exists (select 1 from public.plt_chat_figurinha_pacotes p where p.id = p_pacote_id and p.dono_id = v_eu) then
      return plt_privado.fn_chat_figurinha_json(v_f) || jsonb_build_object('minha', true);
    end if;
    -- pacote da empresa: não entra nas minhas sozinha
    return plt_privado.fn_chat_figurinha_json(v_f) || jsonb_build_object(
      'minha', exists (select 1 from public.plt_chat_minhas_figurinhas m where m.usuario_id = v_eu and m.figurinha_id = v_f.id));
  end if;
  perform public.plt_fn_chat_figurinha_acao(v_f.id, 'adicionar');
  return plt_privado.fn_chat_figurinha_json(v_f) || jsonb_build_object('minha', true);
end;
$$;

-- Uma figurinha minha: adicionar (a recebida), favoritar, desfavoritar,
-- remover (o arquivo fica: outros usam), pôr num pacote, tirar do pacote,
-- mover de um pacote para outro. Devolve o estado: {figurinha_id, minha,
-- favorita}. O pacote da empresa só o admin mexe (e fica na trilha).
create or replace function public.plt_fn_chat_figurinha_acao(
  p_figurinha_id bigint,
  p_acao         text,
  p_pacote_id    bigint default null,
  p_origem_id    bigint default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu      uuid := plt_privado.fn_usuario_atual();
  v_acao    text := lower(btrim(coalesce(p_acao, '')));
  v_qtd     integer;
  v_pac     public.plt_chat_figurinha_pacotes%rowtype;
  v_origem  public.plt_chat_figurinha_pacotes%rowtype;
  v_minha   boolean;
  v_fav     boolean;
begin
  if v_eu is null then
    raise exception 'Entre na plataforma para mexer nas figurinhas.' using errcode = 'insufficient_privilege';
  end if;
  if not exists (select 1 from public.plt_chat_figurinhas f where f.id = p_figurinha_id) then
    raise exception 'Esta figurinha não existe mais.' using errcode = 'no_data_found';
  end if;
  if v_acao not in ('adicionar', 'favoritar', 'desfavoritar', 'remover', 'por_no_pacote', 'tirar_do_pacote', 'mover') then
    raise exception 'Ação de figurinha desconhecida.' using errcode = 'check_violation';
  end if;
  -- revisão r1: pegar para si (adicionar, favoritar, pôr, mover) só quem VÊ a
  -- figurinha — senão o número sequencial abriria as figurinhas de todos
  if v_acao in ('adicionar', 'favoritar', 'por_no_pacote', 'mover')
     and not plt_privado.fn_chat_figurinha_visivel(p_figurinha_id, v_eu) then
    raise exception 'Esta figurinha não existe mais.' using errcode = 'no_data_found';
  end if;

  -- o pacote de destino (pôr, tirar, mover)
  if v_acao in ('por_no_pacote', 'tirar_do_pacote', 'mover') then
    select * into v_pac from public.plt_chat_figurinha_pacotes p where p.id = p_pacote_id for update;
    if not found or (v_pac.dono_id is not null and v_pac.dono_id <> v_eu) then
      raise exception 'Pacote de figurinhas não encontrado.' using errcode = 'no_data_found';
    end if;
    if v_pac.dono_id is null and not plt_privado.fn_eh_admin() then
      raise exception 'Só o admin mexe no pacote da empresa.' using errcode = 'insufficient_privilege';
    end if;
  end if;
  if v_acao = 'mover' then
    select * into v_origem from public.plt_chat_figurinha_pacotes p where p.id = p_origem_id for update;
    if not found or (v_origem.dono_id is not null and v_origem.dono_id <> v_eu)
       or (v_origem.dono_id is null and not plt_privado.fn_eh_admin()) then
      raise exception 'Pacote de figurinhas não encontrado.' using errcode = 'no_data_found';
    end if;
  end if;

  -- entrar nas minhas: adicionar, favoritar, pôr/mover num pacote PESSOAL
  if v_acao in ('adicionar', 'favoritar')
     or (v_acao in ('por_no_pacote', 'mover') and v_pac.dono_id = v_eu) then
    if not exists (select 1 from public.plt_chat_minhas_figurinhas m
                    where m.usuario_id = v_eu and m.figurinha_id = p_figurinha_id) then
      select count(*)::int into v_qtd from public.plt_chat_minhas_figurinhas m where m.usuario_id = v_eu;
      if v_qtd >= 500 then
        raise exception 'Você já tem 500 figurinhas. Remova algumas para adicionar novas.' using errcode = 'check_violation';
      end if;
      insert into public.plt_chat_minhas_figurinhas (usuario_id, figurinha_id, favorita)
      values (v_eu, p_figurinha_id, v_acao = 'favoritar')
      on conflict (usuario_id, figurinha_id) do nothing;
    end if;
  end if;

  if v_acao = 'favoritar' then
    update public.plt_chat_minhas_figurinhas m set favorita = true
     where m.usuario_id = v_eu and m.figurinha_id = p_figurinha_id;
  elsif v_acao = 'desfavoritar' then
    update public.plt_chat_minhas_figurinhas m set favorita = false
     where m.usuario_id = v_eu and m.figurinha_id = p_figurinha_id;
  elsif v_acao = 'remover' then
    -- sai das minhas e dos MEUS pacotes; o arquivo fica (outros usam; a
    -- limpeza da madrugada apaga o que ninguém mais usa)
    delete from public.plt_chat_figurinha_pacote_itens i
     using public.plt_chat_figurinha_pacotes p
     where p.id = i.pacote_id and p.dono_id = v_eu and i.figurinha_id = p_figurinha_id;
    delete from public.plt_chat_minhas_figurinhas m
     where m.usuario_id = v_eu and m.figurinha_id = p_figurinha_id;
  elsif v_acao in ('por_no_pacote', 'mover') then
    if v_acao = 'mover' and v_origem.id <> v_pac.id then
      delete from public.plt_chat_figurinha_pacote_itens i
       where i.pacote_id = v_origem.id and i.figurinha_id = p_figurinha_id;
    end if;
    if not exists (select 1 from public.plt_chat_figurinha_pacote_itens i
                    where i.pacote_id = v_pac.id and i.figurinha_id = p_figurinha_id) then
      select count(*)::int into v_qtd from public.plt_chat_figurinha_pacote_itens i where i.pacote_id = v_pac.id;
      if v_qtd >= 120 then
        raise exception 'Este pacote já tem 120 figurinhas — crie outro pacote.' using errcode = 'check_violation';
      end if;
      insert into public.plt_chat_figurinha_pacote_itens (pacote_id, figurinha_id, ordem)
      values (v_pac.id, p_figurinha_id,
              coalesce((select max(i.ordem) from public.plt_chat_figurinha_pacote_itens i where i.pacote_id = v_pac.id), 0) + 1);
    end if;
  elsif v_acao = 'tirar_do_pacote' then
    delete from public.plt_chat_figurinha_pacote_itens i
     where i.pacote_id = v_pac.id and i.figurinha_id = p_figurinha_id;
  end if;

  -- D-40: o pacote da empresa é de todos — o que o admin muda nele fica na trilha
  if v_acao in ('por_no_pacote', 'tirar_do_pacote', 'mover')
     and (v_pac.dono_id is null or (v_acao = 'mover' and v_origem.dono_id is null)) then
    insert into public.plt_logs_atividade (usuario_id, acao, contexto)
    values (v_eu, 'chat_figurinha_pacote_empresa',
            jsonb_build_object('acao', v_acao, 'pacote_id', v_pac.id, 'origem_id', v_origem.id,
                               'figurinha_id', p_figurinha_id));
  end if;

  select true, m.favorita into v_minha, v_fav
    from public.plt_chat_minhas_figurinhas m
   where m.usuario_id = v_eu and m.figurinha_id = p_figurinha_id;
  return jsonb_build_object('figurinha_id', p_figurinha_id,
                            'minha', coalesce(v_minha, false), 'favorita', coalesce(v_fav, false));
end;
$$;

-- Os pacotes: criar, renomear, apagar (as figurinhas ficam nas minhas),
-- reordenar (p_ordem = TODAS as figurinhas do pacote na ordem nova). O da
-- empresa só o admin (e fica na trilha). Até 20 pacotes por pessoa e 10 da
-- empresa. Devolve o pacote como na abertura (ou nulo, ao apagar).
create or replace function public.plt_fn_chat_figurinha_pacote(
  p_acao      text,
  p_pacote_id bigint   default null,
  p_nome      text     default null,
  p_empresa   boolean  default false,
  p_ordem     bigint[] default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu    uuid := plt_privado.fn_usuario_atual();
  v_acao  text := lower(btrim(coalesce(p_acao, '')));
  v_nome  text := btrim(regexp_replace(coalesce(p_nome, ''), '[[:cntrl:]]', '', 'g'));
  v_pac   public.plt_chat_figurinha_pacotes%rowtype;
  v_qtd   integer;
  v_atual bigint[];
begin
  if v_eu is null then
    raise exception 'Entre na plataforma para mexer nas figurinhas.' using errcode = 'insufficient_privilege';
  end if;
  if v_acao not in ('criar', 'renomear', 'apagar', 'reordenar') then
    raise exception 'Ação de pacote desconhecida.' using errcode = 'check_violation';
  end if;
  if v_acao in ('criar', 'renomear') and char_length(v_nome) not between 1 and 40 then
    raise exception 'Dê um nome de até 40 letras ao pacote.' using errcode = 'check_violation';
  end if;

  if v_acao = 'criar' then
    if coalesce(p_empresa, false) then
      if not plt_privado.fn_eh_admin() then
        raise exception 'Só o admin cria o pacote da empresa.' using errcode = 'insufficient_privilege';
      end if;
      select count(*)::int into v_qtd from public.plt_chat_figurinha_pacotes p where p.dono_id is null;
      if v_qtd >= 10 then
        raise exception 'A empresa já tem 10 pacotes de figurinhas.' using errcode = 'check_violation';
      end if;
    else
      select count(*)::int into v_qtd from public.plt_chat_figurinha_pacotes p where p.dono_id = v_eu;
      if v_qtd >= 20 then
        raise exception 'Você já tem 20 pacotes. Apague um para criar outro.' using errcode = 'check_violation';
      end if;
    end if;
    insert into public.plt_chat_figurinha_pacotes (nome, dono_id)
    values (v_nome, case when coalesce(p_empresa, false) then null else v_eu end)
    returning * into v_pac;
  else
    select * into v_pac from public.plt_chat_figurinha_pacotes p where p.id = p_pacote_id for update;
    if not found or (v_pac.dono_id is not null and v_pac.dono_id <> v_eu) then
      raise exception 'Pacote de figurinhas não encontrado.' using errcode = 'no_data_found';
    end if;
    if v_pac.dono_id is null and not plt_privado.fn_eh_admin() then
      raise exception 'Só o admin mexe no pacote da empresa.' using errcode = 'insufficient_privilege';
    end if;
    if v_acao = 'renomear' then
      update public.plt_chat_figurinha_pacotes p set nome = v_nome where p.id = v_pac.id returning * into v_pac;
    elsif v_acao = 'apagar' then
      delete from public.plt_chat_figurinha_pacotes p where p.id = v_pac.id;
    elsif v_acao = 'reordenar' then
      select coalesce(array_agg(i.figurinha_id order by i.figurinha_id), '{}') into v_atual
        from public.plt_chat_figurinha_pacote_itens i where i.pacote_id = v_pac.id;
      if p_ordem is null or cardinality(p_ordem) <> cardinality(v_atual)
         or (select array_agg(x order by x) from unnest(p_ordem) x) is distinct from v_atual then
        raise exception 'O pacote mudou enquanto você reordenava — abra de novo.' using errcode = 'check_violation';
      end if;
      update public.plt_chat_figurinha_pacote_itens i
         set ordem = o.pos
        from unnest(p_ordem) with ordinality as o(fid, pos)
       where i.pacote_id = v_pac.id and i.figurinha_id = o.fid and i.ordem <> o.pos;
    end if;
  end if;

  if v_pac.dono_id is null then
    insert into public.plt_logs_atividade (usuario_id, acao, contexto)
    values (v_eu, 'chat_figurinha_pacote_empresa',
            jsonb_build_object('acao', v_acao, 'pacote_id', v_pac.id, 'nome', v_pac.nome));
  end if;

  if v_acao = 'apagar' then
    return null;
  end if;
  return jsonb_build_object(
    'id', v_pac.id, 'nome', v_pac.nome, 'empresa', v_pac.dono_id is null,
    'qtd', (select count(*)::int from public.plt_chat_figurinha_pacote_itens i where i.pacote_id = v_pac.id),
    'capa', (select f.sha256 from public.plt_chat_figurinha_pacote_itens i
               join public.plt_chat_figurinhas f on f.id = i.figurinha_id
              where i.pacote_id = v_pac.id order by i.ordem limit 1));
end;
$$;

-- ----------------------------------------------------------------------------
-- 4 · A limpeza da madrugada (caso de calendário — P9: o arquivo é um só e
--     some quando ninguém mais usa)
-- ----------------------------------------------------------------------------

-- As órfãs: ninguém tem, nenhum pacote leva, nenhuma mensagem cita, e já
-- passou um dia (a que acabou de subir e ainda não foi enviada não some).
create or replace function plt_privado.fn_chat_figurinhas_orfas(p_limite integer)
returns setof bigint
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select f.id
    from public.plt_chat_figurinhas f
   where f.criada_em < now() - interval '1 day'
     and not exists (select 1 from public.plt_chat_minhas_figurinhas m where m.figurinha_id = f.id)
     and not exists (select 1 from public.plt_chat_figurinha_pacote_itens i where i.figurinha_id = f.id)
     and not exists (select 1 from public.plt_chat_mensagens x
                      where x.tipo = 'figurinha' and (x.dados ->> 'figurinha_id')::bigint = f.id)
   order by f.id
   limit greatest(coalesce(p_limite, 100), 1);
$$;

-- A função do servidor da limpeza (chat-figurinhas-limpar, com a chave de
-- serviço) chama esta: tira do banco até p_limite órfãs (conferindo de novo,
-- com trava) e devolve os caminhos para ela apagar do armazenamento — mais os
-- arquivos do balde sem linha há mais de um dia (subiu e não registrou).
create or replace function public.plt_fn_chat_figurinhas_orfas_tirar(p_limite integer default 100)
returns setof text
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_limite integer := least(greatest(coalesce(p_limite, 100), 1), 500);
begin
  return query
    with alvo as (
      select f.id from public.plt_chat_figurinhas f
       where f.id in (select plt_privado.fn_chat_figurinhas_orfas(v_limite))
       for update skip locked
    ), fora as (
      delete from public.plt_chat_figurinhas f
       using alvo a
       where f.id = a.id
         -- confere de novo, já com a linha travada (alguém pode ter salvo agora)
         and not exists (select 1 from public.plt_chat_minhas_figurinhas m where m.figurinha_id = f.id)
         and not exists (select 1 from public.plt_chat_figurinha_pacote_itens i where i.figurinha_id = f.id)
         and not exists (select 1 from public.plt_chat_mensagens x
                          where x.tipo = 'figurinha' and (x.dados ->> 'figurinha_id')::bigint = f.id)
      returning f.sha256
    )
    select 'figurinhas/' || fora.sha256 || '.webp' from fora;

  if to_regclass('storage.objects') is not null then
    return query execute
      'select o.name from storage.objects o
        where o.bucket_id = $1 and o.created_at < now() - interval ''1 day''
          and not exists (select 1 from public.plt_chat_figurinhas f
                           where ''figurinhas/'' || f.sha256 || ''.webp'' = o.name)
        order by o.created_at limit $2'
      using 'plt-figurinhas', v_limite;
  end if;
end;
$$;

comment on function public.plt_fn_chat_figurinhas_orfas_tirar(integer) is
  'SESSAO-62: a limpeza da madrugada (só a chave de serviço): tira do banco as figurinhas que ninguém tem, que não estão em pacote e que nenhuma mensagem cita (há mais de 1 dia) e devolve os caminhos para a função do servidor apagar do armazenamento (+ os arquivos do balde sem linha há mais de 1 dia).';

-- O relógio (pg_cron, 04:40 UTC = 01:40 de Natal): sem órfã, não chama nada;
-- com órfã, chama a função do servidor pelo webhook "figurinhas_limpar".
create or replace function plt_privado.fn_chat_figurinhas_limpeza_relogio()
returns text
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_url     text;
  v_segredo text;
begin
  if not exists (select plt_privado.fn_chat_figurinhas_orfas(1)) then
    return 'nada_a_fazer';
  end if;
  select w.url, w.segredo into v_url, v_segredo
    from public.plt_webhooks w
   where w.ativo and 'figurinhas_limpar' = any (w.eventos)
   order by w.id limit 1;
  if v_url is null or coalesce(v_segredo, '') = '' then
    return 'sem_endereco';
  end if;
  if to_regproc('net.http_post') is null then
    return 'sem_pg_net';   -- ambiente de teste
  end if;
  perform net.http_post(
    url                  := v_url,
    body                 := jsonb_build_object('motivo', 'figurinhas_limpar', 'em', now()),
    headers              := jsonb_build_object('Content-Type', 'application/json', 'X-Segredo', v_segredo),
    timeout_milliseconds := 60000);
  return 'chamado';
end;
$$;

-- (dois IFs aninhados de propósito — E-72)
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    if not exists (select 1 from cron.job where jobname = 'plt-chat-figurinhas-limpar') then
      perform cron.schedule('plt-chat-figurinhas-limpar', '40 4 * * *',
        'select plt_privado.fn_chat_figurinhas_limpeza_relogio()');
    end if;
  end if;
end;
$$;

-- ----------------------------------------------------------------------------
-- 5 · O balde: público, nome imprevisível (o sha256 do conteúdo), só WebP até
--     500 kB. Grava quem tem login, no caminho do conteúdo; ninguém lista,
--     troca nem apaga pela API (só a limpeza, com a chave de serviço).
-- ----------------------------------------------------------------------------
do $$
begin
  if to_regclass('storage.buckets') is not null then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('plt-figurinhas', 'plt-figurinhas', true, 512000, array['image/webp'])
    on conflict (id) do update
      set public = true, file_size_limit = excluded.file_size_limit,
          allowed_mime_types = excluded.allowed_mime_types;

    drop policy if exists plt_figurinhas_enviar on storage.objects;
    create policy plt_figurinhas_enviar on storage.objects
      for insert to authenticated
      with check (bucket_id = 'plt-figurinhas'
                  and name ~ '^figurinhas/[0-9a-f]{64}\.webp$'
                  and (select plt_privado.fn_usuario_atual()) is not null);
  end if;
end;
$$;

-- ----------------------------------------------------------------------------
-- 6 · Permissões: as portas para quem tem login; a limpeza só para a chave
--     de serviço; a maquinaria fora da API.
-- ----------------------------------------------------------------------------
revoke all on function plt_privado.fn_chat_figurinha_completar() from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_figurinha_visivel(bigint, uuid) from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_validar_figurinha(jsonb) from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_figurinha_json(public.plt_chat_figurinhas) from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_pacote_visivel(bigint, uuid) from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_figurinhas_orfas(integer) from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_figurinhas_limpeza_relogio() from public, anon, authenticated;

revoke all on function public.plt_fn_chat_figurinhas_minhas(boolean, timestamptz, bigint, integer) from public, anon;
revoke all on function public.plt_fn_chat_figurinhas_do_pacote(bigint, integer, integer) from public, anon;
revoke all on function public.plt_fn_chat_figurinhas_abrir(integer) from public, anon;
revoke all on function public.plt_fn_chat_figurinha_importar(text, boolean, integer, integer, integer, bigint) from public, anon;
revoke all on function public.plt_fn_chat_figurinha_acao(bigint, text, bigint, bigint) from public, anon;
revoke all on function public.plt_fn_chat_figurinha_pacote(text, bigint, text, boolean, bigint[]) from public, anon;
revoke all on function public.plt_fn_chat_figurinhas_orfas_tirar(integer) from public, anon, authenticated;

grant execute on function public.plt_fn_chat_figurinhas_minhas(boolean, timestamptz, bigint, integer) to authenticated;
grant execute on function public.plt_fn_chat_figurinhas_do_pacote(bigint, integer, integer) to authenticated;
grant execute on function public.plt_fn_chat_figurinhas_abrir(integer) to authenticated;
grant execute on function public.plt_fn_chat_figurinha_importar(text, boolean, integer, integer, integer, bigint) to authenticated;
grant execute on function public.plt_fn_chat_figurinha_acao(bigint, text, bigint, bigint) to authenticated;
grant execute on function public.plt_fn_chat_figurinha_pacote(text, bigint, text, boolean, bigint[]) to authenticated;
grant execute on function public.plt_fn_chat_figurinhas_orfas_tirar(integer) to service_role;
