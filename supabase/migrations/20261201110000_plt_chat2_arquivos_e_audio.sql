-- ============================================================================
-- SESSAO-61 · Chat 2.0 · Arquivos, prints colados e áudio
-- (branch sessao-61-chat-anexos-e-audio; faixa 20261201110000–119999)
--
-- Preenche os encaixes que a fundação (SESSAO-60) deixou para esta frente:
--
--   1 · plt_chat_arquivos — UMA linha por arquivo POR CONVERSA em que ele
--       aparece (a original e cada encaminhamento). É a chave de tudo:
--       quem pode ler o arquivo (participa de alguma conversa onde ele está),
--       a aba "Mídia, links e documentos" (por conversa, por cursor) e os
--       órfãos (arquivo no armário sem linha aqui). Encaminhar NÃO copia o
--       arquivo: ganha uma linha nova aqui (o guia: "anexo encaminhado não
--       duplica o arquivo").
--   2 · plt_chat_ouvidos — quem ouviu cada áudio (uma linha por pessoa por
--       áudio, só na 1ª vez): o microfone azul e o "Ouviram" dos dados.
--   3 · os validadores dos tipos anexo e áudio (create or replace das filhas
--       que a fundação deixou recusando) — a FORMA dos dados;
--   4 · o gatilho que confere o ARMÁRIO: o arquivo existe, está na pasta da
--       conversa e de quem envia, foi enviado por essa pessoa, tamanho e
--       tipo batem — ou, no encaminhar, que quem encaminha já pode ler;
--   5 · o armário privado plt-chat (25 MB por arquivo) e as suas políticas;
--   6 · as portas: marcar ouvido, quem ouviu, mídia da conversa, espaço
--       (admin), órfãos (só a função do servidor);
--   7 · a página de mensagens da fundação ganha UM campo: `ouvido` (recriada
--       por inteiro a partir da vigente, 20261201101000 — a junção precisa
--       saber: é a única porta da fundação que esta frente toca);
--   8 · a limpeza diária dos órfãos (o relógio de madrugada chama a função
--       do servidor chat-limpar-orfaos — o banco não apaga do armário).
--
-- Aditiva: nada existente é gravado, mudado ou apagado. Tabelas novas vazias,
-- funções, índices, políticas do armário e um agendamento.
-- ============================================================================
set local lock_timeout = '5s';

-- ----------------------------------------------------------------------------
-- 1 · plt_chat_arquivos
-- ----------------------------------------------------------------------------
create table if not exists public.plt_chat_arquivos (
  caminho     text     not null,
  conversa_id bigint   not null references public.plt_chat_conversas (id),
  mensagem_id bigint   not null references public.plt_chat_mensagens (id),
  -- midia (foto/vídeo) · documento (qualquer arquivo, ou a foto "como
  -- arquivo") · audio · miniatura (a de 320 px de uma foto — não aparece na aba)
  classe      text     not null,
  ordem       smallint not null default 0,
  primary key (caminho, conversa_id),
  constraint plt_chat_arquivos_classe_ck check (classe in ('midia', 'documento', 'audio', 'miniatura')),
  constraint plt_chat_arquivos_ordem_ck check (ordem between 0 and 9)
);
-- a aba "Mídia" / "Documentos" da conversa, por cursor (mensagem, ordem)
create index if not exists plt_chat_arquivos_aba_idx
  on public.plt_chat_arquivos (conversa_id, classe, mensagem_id desc, ordem);
-- a chave estrangeira da mensagem
create index if not exists plt_chat_arquivos_mensagem_idx
  on public.plt_chat_arquivos (mensagem_id);
alter table public.plt_chat_arquivos enable row level security;
revoke all on table public.plt_chat_arquivos from public, anon, authenticated;
comment on table public.plt_chat_arquivos is
  'SESSAO-61: um arquivo do chat (armário plt-chat) em cada conversa onde ele aparece — a original e os encaminhamentos (o arquivo não se copia). Quem pode ler o arquivo = quem participa de uma conversa daqui; a aba Mídia/Documentos; os órfãos (no armário sem linha aqui). Escrita só pelo gatilho da mensagem.';

-- ----------------------------------------------------------------------------
-- 2 · plt_chat_ouvidos
-- ----------------------------------------------------------------------------
create table if not exists public.plt_chat_ouvidos (
  mensagem_id bigint      not null references public.plt_chat_mensagens (id),
  usuario_id  uuid        not null references public.plt_usuarios (id) on delete cascade,
  ouvido_em   timestamptz not null default now(),
  primary key (mensagem_id, usuario_id)
);
create index if not exists plt_chat_ouvidos_usuario_idx on public.plt_chat_ouvidos (usuario_id);
alter table public.plt_chat_ouvidos enable row level security;
revoke all on table public.plt_chat_ouvidos from public, anon, authenticated;
comment on table public.plt_chat_ouvidos is
  'SESSAO-61: quem ouviu cada áudio (só a 1ª vez; quem gravou não conta). O microfone azul da bolha e a aba "Ouviram" dos dados da mensagem. Lida só pelas portas.';

-- ----------------------------------------------------------------------------
-- 3 · Os validadores (a FORMA dos dados; o armário é o gatilho do item 4)
-- ----------------------------------------------------------------------------

-- Bloqueados (P6): pela extensão do nome e pelo tipo declarado. O conteúdo
-- (os primeiros bytes) o navegador confere antes de enviar.
create or replace function plt_privado.fn_chat_arquivo_bloqueado(p_nome text, p_mime text)
returns boolean
language sql
immutable
parallel safe
as $$
  -- SESSAO-67 (auditoria): "script.bat." (ponto ou espaço no fim, que o Windows
  -- apaga ao baixar) também conta; + os scripts e atalhos que faltavam
  select lower(coalesce(substring(rtrim(p_nome, '. ') from '\.([A-Za-z0-9]{1,8})$'), ''))
           in ('exe', 'msi', 'bat', 'cmd', 'com', 'scr', 'ps1', 'vbs', 'js', 'jar', 'apk', 'dll', 'lnk',
               'hta', 'wsf', 'vbe', 'jse', 'msc', 'reg', 'cpl', 'pif', 'scf')
      or lower(coalesce(p_mime, '')) in (
           'application/x-msdownload', 'application/x-msdos-program', 'application/x-ms-installer',
           'application/x-msi', 'application/vnd.microsoft.portable-executable', 'application/x-dosexec',
           'application/x-bat', 'application/x-ms-shortcut', 'application/java-archive',
           'application/vnd.android.package-archive', 'application/javascript', 'text/javascript',
           'application/x-javascript', 'text/vbscript');
$$;

-- Foto ou vídeo que o navegador MOSTRA (vai para o mosaico e a aba Mídia).
-- O resto — HEIC, SVG, TIFF, MKV, AVI… — é documento, com ou sem a marca
-- (revisão r1: a mesma regra de src/chat/midia/limites.ts, ehMidia).
create or replace function plt_privado.fn_chat_eh_midia(p_mime text)
returns boolean
language sql
immutable
parallel safe
as $$
  select coalesce(
    (lower(p_mime) like 'image/%'
       and lower(p_mime) not in ('image/svg+xml', 'image/heic', 'image/heif', 'image/tiff'))
    or lower(p_mime) in ('video/mp4', 'video/webm', 'video/quicktime'),
    false);
$$;

-- O caminho de um arquivo do chat: {conversa}/{autor}/{uuid}.{ext}
create or replace function plt_privado.fn_chat_caminho_valido(p_caminho text)
returns boolean
language sql
immutable
parallel safe
as $$
  select coalesce(p_caminho ~ '^[0-9]{1,18}/[0-9a-f-]{36}/[0-9a-f-]{36}\.[a-z0-9]{1,8}$', false);
$$;

-- anexo: {"arquivos":[{caminho, nome, mime, tamanho, largura?, altura?,
-- duracao_s?, miniatura?, thumbhash?, documento?}, …até 10], e o resumo que a
-- prévia da fundação lê: nome e mime do 1º, imagem (todos são foto), video
-- (todos são vídeo)} — o resumo é CONFERIDO contra a lista (não diverge).
create or replace function plt_privado.fn_chat_validar_anexo(p_dados jsonb)
returns void
language plpgsql
immutable
set search_path = public, pg_temp
as $$
declare
  v_lista   jsonb;
  v_a       jsonb;
  v_chave   text;
  v_qtd     integer;
  v_midia   boolean;
  v_imagens integer := 0;
  v_videos  integer := 0;
  v_mime    text;
begin
  if p_dados is null or jsonb_typeof(p_dados -> 'arquivos') <> 'array' then
    raise exception 'O anexo veio sem a lista de arquivos.' using errcode = 'check_violation';
  end if;
  for v_chave in select jsonb_object_keys(p_dados) loop
    if v_chave not in ('arquivos', 'nome', 'mime', 'imagem', 'video') then
      raise exception 'O anexo veio com um campo que o chat não aceita (%).', v_chave using errcode = 'check_violation';
    end if;
  end loop;
  v_lista := p_dados -> 'arquivos';
  v_qtd := jsonb_array_length(v_lista);
  if v_qtd < 1 or v_qtd > 10 then
    raise exception 'Envie de 1 a 10 arquivos por vez.' using errcode = 'check_violation';
  end if;

  for v_a in select x from jsonb_array_elements(v_lista) x loop
    if jsonb_typeof(v_a) <> 'object' then
      raise exception 'Um dos arquivos veio num formato que o chat não aceita.' using errcode = 'check_violation';
    end if;
    for v_chave in select jsonb_object_keys(v_a) loop
      if v_chave not in ('caminho', 'nome', 'mime', 'tamanho', 'largura', 'altura', 'duracao_s',
                         'miniatura', 'thumbhash', 'documento') then
        raise exception 'Um dos arquivos veio com um campo que o chat não aceita (%).', v_chave using errcode = 'check_violation';
      end if;
    end loop;
    if not plt_privado.fn_chat_caminho_valido(v_a ->> 'caminho') then
      raise exception 'O endereço de um dos arquivos não é do chat.' using errcode = 'check_violation';
    end if;
    if jsonb_typeof(v_a -> 'nome') <> 'string' or char_length(v_a ->> 'nome') not between 1 and 120
       or (v_a ->> 'nome') ~ '[\x00-\x1f\x7f/\\]' then
      raise exception 'O nome de um dos arquivos não é aceito (até 120 letras, sem barras).' using errcode = 'check_violation';
    end if;
    v_mime := v_a ->> 'mime';
    if jsonb_typeof(v_a -> 'mime') <> 'string' or v_mime !~ '^[a-z0-9.+-]{1,40}/[a-z0-9.+-]{1,80}$' then
      raise exception 'O tipo de um dos arquivos não é aceito.' using errcode = 'check_violation';
    end if;
    if plt_privado.fn_chat_arquivo_bloqueado(v_a ->> 'nome', v_mime)
       or plt_privado.fn_chat_arquivo_bloqueado(v_a ->> 'caminho', null) then
      raise exception 'Este tipo de arquivo não pode ser enviado (programas e instaladores são bloqueados por segurança).'
        using errcode = 'check_violation';
    end if;
    if jsonb_typeof(v_a -> 'tamanho') <> 'number' or (v_a ->> 'tamanho')::numeric <> trunc((v_a ->> 'tamanho')::numeric)
       or (v_a ->> 'tamanho')::numeric not between 1 and 26214400 then
      raise exception 'Cada arquivo tem no máximo 25 MB.' using errcode = 'check_violation';
    end if;
    if (v_a ? 'largura' and (jsonb_typeof(v_a -> 'largura') <> 'number' or (v_a ->> 'largura')::numeric not between 1 and 20000))
       or (v_a ? 'altura' and (jsonb_typeof(v_a -> 'altura') <> 'number' or (v_a ->> 'altura')::numeric not between 1 and 20000))
       or (v_a ? 'duracao_s' and (jsonb_typeof(v_a -> 'duracao_s') <> 'number' or (v_a ->> 'duracao_s')::numeric not between 0 and 36000)) then
      raise exception 'As medidas de um dos arquivos não são aceitas.' using errcode = 'check_violation';
    end if;
    if v_a ? 'documento' and jsonb_typeof(v_a -> 'documento') <> 'boolean' then
      raise exception 'Um dos arquivos veio num formato que o chat não aceita.' using errcode = 'check_violation';
    end if;
    v_midia := not coalesce((v_a ->> 'documento')::boolean, false)
               and plt_privado.fn_chat_eh_midia(v_mime);
    if v_a ? 'miniatura' and (not v_midia or not plt_privado.fn_chat_caminho_valido(v_a ->> 'miniatura')
                              or split_part(v_a ->> 'miniatura', '/', 1) <> split_part(v_a ->> 'caminho', '/', 1)
                              or split_part(v_a ->> 'miniatura', '/', 2) <> split_part(v_a ->> 'caminho', '/', 2)) then
      raise exception 'A miniatura de um dos arquivos não confere.' using errcode = 'check_violation';
    end if;
    if v_a ? 'thumbhash' and (jsonb_typeof(v_a -> 'thumbhash') <> 'string'
                              or (v_a ->> 'thumbhash') !~ '^[A-Za-z0-9+/]{4,64}={0,2}$') then
      raise exception 'A prévia borrada de um dos arquivos não confere.' using errcode = 'check_violation';
    end if;
    if v_midia and v_mime like 'image/%' then v_imagens := v_imagens + 1; end if;
    if v_midia and v_mime like 'video/%' then v_videos := v_videos + 1; end if;
  end loop;

  -- o resumo da prévia é o da lista (nunca diverge)
  if (p_dados ->> 'nome') is distinct from (v_lista -> 0 ->> 'nome')
     or (p_dados ->> 'mime') is distinct from (v_lista -> 0 ->> 'mime')
     or coalesce((p_dados ->> 'imagem')::boolean, false) is distinct from (v_imagens = v_qtd)
     or coalesce((p_dados ->> 'video')::boolean, false) is distinct from (v_videos = v_qtd) then
    raise exception 'O resumo do anexo não confere com os arquivos.' using errcode = 'check_violation';
  end if;
end;
$$;

-- audio: {caminho, mime, tamanho, duracao_s (1 a 900 — P7), onda (64 barras
-- de 0 a 255, em base64 = 88 letras)}; o texto é ''.
create or replace function plt_privado.fn_chat_validar_audio(p_dados jsonb)
returns void
language plpgsql
immutable
set search_path = public, pg_temp
as $$
declare
  v_chave text;
begin
  if p_dados is null then
    raise exception 'O áudio veio sem os dados.' using errcode = 'check_violation';
  end if;
  for v_chave in select jsonb_object_keys(p_dados) loop
    if v_chave not in ('caminho', 'mime', 'tamanho', 'duracao_s', 'onda') then
      raise exception 'O áudio veio com um campo que o chat não aceita (%).', v_chave using errcode = 'check_violation';
    end if;
  end loop;
  if not plt_privado.fn_chat_caminho_valido(p_dados ->> 'caminho') then
    raise exception 'O endereço do áudio não é do chat.' using errcode = 'check_violation';
  end if;
  if coalesce(p_dados ->> 'mime', '') not in ('audio/webm', 'audio/ogg', 'audio/mp4', 'audio/aac', 'audio/mpeg') then
    raise exception 'O formato do áudio não é aceito.' using errcode = 'check_violation';
  end if;
  if jsonb_typeof(p_dados -> 'tamanho') <> 'number' or (p_dados ->> 'tamanho')::numeric not between 1 and 26214400 then
    raise exception 'O áudio tem no máximo 25 MB.' using errcode = 'check_violation';
  end if;
  if jsonb_typeof(p_dados -> 'duracao_s') <> 'number' or (p_dados ->> 'duracao_s')::numeric < 1 then
    raise exception 'Áudio curto demais — segure o microfone para gravar.' using errcode = 'check_violation';
  end if;
  if (p_dados ->> 'duracao_s')::numeric > 900 then
    raise exception 'O áudio tem no máximo 15 minutos.' using errcode = 'check_violation';
  end if;
  if jsonb_typeof(p_dados -> 'onda') <> 'string' or (p_dados ->> 'onda') !~ '^[A-Za-z0-9+/]{86}==$' then
    raise exception 'A onda do áudio não confere.' using errcode = 'check_violation';
  end if;
end;
$$;

-- ----------------------------------------------------------------------------
-- 4 · O armário confere (gatilho da mensagem — vale para todos: M-14)
-- ----------------------------------------------------------------------------
-- Para cada arquivo citado por uma mensagem de anexo ou áudio:
--   · na pasta DESTA conversa e DESTE autor (a original): o objeto existe no
--     armário plt-chat, foi enviado por esta pessoa, o tamanho e o tipo batem
--     com o declarado e cabe em 25 MB (o navegador pode ser enganado; o banco
--     é a última barreira);
--   · noutra pasta: só no ENCAMINHAR, e só se quem encaminha já pode ler o
--     arquivo (participa de uma conversa onde ele está).
-- E registra o arquivo NESTA conversa (plt_chat_arquivos).
create or replace function plt_privado.fn_chat_arquivos_conferir()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_armario boolean := to_regclass('storage.objects') is not null;
  v_auth    text;
  v_item    record;
  v_dono    text;
  v_tam     bigint;
  v_tipo    text;
  v_achou   boolean;
begin
  select u.auth_user_id::text into v_auth from public.plt_usuarios u where u.id = new.autor_id;

  for v_item in
    select x.caminho, x.classe, x.ordem, x.tamanho, x.mime
      from (
        -- áudio: um arquivo
        select new.dados ->> 'caminho' as caminho, 'audio'::text as classe, 0::smallint as ordem,
               (new.dados ->> 'tamanho')::bigint as tamanho, new.dados ->> 'mime' as mime
         where new.tipo = 'audio'
        union all
        -- anexo: cada arquivo…
        select a.v ->> 'caminho',
               case when not coalesce((a.v ->> 'documento')::boolean, false)
                         and plt_privado.fn_chat_eh_midia(a.v ->> 'mime')
                    then 'midia' else 'documento' end,
               (a.n - 1)::smallint, (a.v ->> 'tamanho')::bigint, a.v ->> 'mime'
          from jsonb_array_elements(case when new.tipo = 'anexo' then new.dados -> 'arquivos' end)
               with ordinality a(v, n)
        union all
        -- … e a miniatura das fotos (sem tamanho declarado)
        select a.v ->> 'miniatura', 'miniatura', (a.n - 1)::smallint, null::bigint, null::text
          from jsonb_array_elements(case when new.tipo = 'anexo' then new.dados -> 'arquivos' end)
               with ordinality a(v, n)
         where a.v ? 'miniatura'
      ) x
  loop
    if split_part(v_item.caminho, '/', 1) = new.conversa_id::text
       and split_part(v_item.caminho, '/', 2) = new.autor_id::text then
      if v_armario then
        -- dinâmico: onde não há armário (o teste antigo), a consulta nem é montada
        execute 'select o.owner_id::text, (o.metadata ->> ''size'')::bigint,
                        lower(split_part(coalesce(o.metadata ->> ''mimetype'', ''''), '';'', 1)), true
                   from storage.objects o where o.bucket_id = $1 and o.name = $2'
          into v_dono, v_tam, v_tipo, v_achou using 'plt-chat', v_item.caminho;
        if not coalesce(v_achou, false) then
          raise exception 'Um dos arquivos não chegou ao armário — envie de novo.' using errcode = 'no_data_found';
        end if;
        if v_dono is distinct from v_auth then
          raise exception 'Este arquivo não foi enviado por você.' using errcode = 'insufficient_privilege';
        end if;
        if coalesce(v_tam, 0) > 26214400 then
          raise exception 'Cada arquivo tem no máximo 25 MB.' using errcode = 'check_violation';
        end if;
        if v_item.tamanho is not null and v_tam is distinct from v_item.tamanho then
          raise exception 'O arquivo no armário não é o que a mensagem diz (o tamanho não confere) — envie de novo.'
            using errcode = 'check_violation';
        end if;
        if v_item.mime is not null and v_tipo is distinct from lower(v_item.mime) then
          raise exception 'O arquivo no armário não é o que a mensagem diz (o tipo não confere) — envie de novo.'
            using errcode = 'check_violation';
        end if;
        v_achou := false;
      end if;
    else
      if not new.encaminhada then
        raise exception 'Um dos arquivos não é desta conversa.' using errcode = 'insufficient_privilege';
      end if;
      if not exists (
        select 1
          from public.plt_chat_arquivos a
          join public.plt_chat_participantes p
            on p.conversa_id = a.conversa_id and p.usuario_id = new.autor_id and p.saiu_em is null
         where a.caminho = v_item.caminho) then
        raise exception 'Você não tem acesso a um dos arquivos que tentou encaminhar.' using errcode = 'insufficient_privilege';
      end if;
    end if;

    insert into public.plt_chat_arquivos (caminho, conversa_id, mensagem_id, classe, ordem)
    values (v_item.caminho, new.conversa_id, new.id, v_item.classe, v_item.ordem)
    on conflict (caminho, conversa_id) do nothing;
  end loop;
  return null;
end;
$$;

comment on function plt_privado.fn_chat_arquivos_conferir() is
  'SESSAO-61: depois de gravar uma mensagem de anexo/áudio — confere cada arquivo no armário (existe, é de quem envia, na pasta da conversa, tamanho e tipo batem) ou, no encaminhar, que quem encaminha já pode ler; registra o arquivo nesta conversa. Erro desfaz a mensagem.';

drop trigger if exists plt_chat_mensagens_arquivos on public.plt_chat_mensagens;
create trigger plt_chat_mensagens_arquivos
  after insert on public.plt_chat_mensagens
  for each row when (new.tipo in ('anexo', 'audio'))
  execute function plt_privado.fn_chat_arquivos_conferir();

-- ----------------------------------------------------------------------------
-- 5 · O armário plt-chat (privado, 25 MB) e as suas regras
-- ----------------------------------------------------------------------------
-- Gravar: quem participa da conversa da pasta, pode escrever nela, e é o autor
-- da pasta; extensão bloqueada não entra (P6).
create or replace function plt_privado.fn_chat_pode_enviar_arquivo(p_caminho text)
returns boolean
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu   uuid := plt_privado.fn_usuario_atual();
  v_conv bigint;
begin
  if v_eu is null or not plt_privado.fn_chat_caminho_valido(p_caminho)
     or split_part(p_caminho, '/', 2) <> v_eu::text
     or plt_privado.fn_chat_arquivo_bloqueado(p_caminho, null) then
    return false;
  end if;
  v_conv := split_part(p_caminho, '/', 1)::bigint;
  return plt_privado.fn_chat_pode_escrever(v_conv, v_eu);
end;
$$;

-- Ler (baixar, link assinado): o próprio autor, enquanto participa da conversa
-- da pasta (o envio em andamento); ou quem participa de alguma conversa onde
-- o arquivo está (a original ou um encaminhamento).
create or replace function plt_privado.fn_chat_pode_ler_arquivo(p_caminho text)
returns boolean
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu uuid := plt_privado.fn_usuario_atual();
begin
  if v_eu is null or not plt_privado.fn_chat_caminho_valido(p_caminho) then
    return false;
  end if;
  if split_part(p_caminho, '/', 2) = v_eu::text
     and plt_privado.fn_chat_participa(split_part(p_caminho, '/', 1)::bigint) then
    return true;
  end if;
  return exists (
    select 1
      from public.plt_chat_arquivos a
      join public.plt_chat_participantes p
        on p.conversa_id = a.conversa_id and p.usuario_id = v_eu and p.saiu_em is null
     where a.caminho = p_caminho);
end;
$$;

-- Apagar: só o autor, e só o que ainda NÃO está em mensagem nenhuma (o envio
-- cancelado, a foto tirada da tela de envio). Mensagem nunca perde o arquivo.
create or replace function plt_privado.fn_chat_pode_apagar_arquivo(p_caminho text)
returns boolean
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu uuid := plt_privado.fn_usuario_atual();
begin
  return v_eu is not null
     and plt_privado.fn_chat_caminho_valido(p_caminho)
     and split_part(p_caminho, '/', 2) = v_eu::text
     and not exists (select 1 from public.plt_chat_arquivos a where a.caminho = p_caminho);
end;
$$;

do $$
begin
  if to_regclass('storage.buckets') is not null then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('plt-chat', 'plt-chat', false, 26214400, null)
    on conflict (id) do update set public = false, file_size_limit = 26214400;
  end if;
  if to_regclass('storage.objects') is not null then
    drop policy if exists plt_chat_arquivo_enviar on storage.objects;
    create policy plt_chat_arquivo_enviar on storage.objects
      for insert to authenticated
      with check (bucket_id = 'plt-chat' and (select plt_privado.fn_chat_pode_enviar_arquivo(name)));
    drop policy if exists plt_chat_arquivo_ler on storage.objects;
    create policy plt_chat_arquivo_ler on storage.objects
      for select to authenticated
      using (bucket_id = 'plt-chat' and (select plt_privado.fn_chat_pode_ler_arquivo(name)));
    drop policy if exists plt_chat_arquivo_apagar on storage.objects;
    create policy plt_chat_arquivo_apagar on storage.objects
      for delete to authenticated
      using (bucket_id = 'plt-chat' and (select plt_privado.fn_chat_pode_apagar_arquivo(name)));
  end if;
end;
$$;

-- ----------------------------------------------------------------------------
-- 6 · As portas
-- ----------------------------------------------------------------------------

-- Ouvi este áudio (a 1ª vez de cada pessoa; quem gravou não conta). Avisa a
-- conversa aberta ("ouvido": o microfone do autor fica azul, sem reler).
create or replace function public.plt_fn_chat_marcar_ouvido(p_mensagem_id bigint)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu  uuid := plt_privado.fn_usuario_atual();
  v_msg public.plt_chat_mensagens%rowtype;
  v_n   integer;
begin
  select * into v_msg from public.plt_chat_mensagens m where m.id = p_mensagem_id;
  if not found or v_eu is null or not plt_privado.fn_chat_participa(v_msg.conversa_id) then
    raise exception 'Mensagem não encontrada.' using errcode = 'no_data_found';
  end if;
  if v_msg.tipo <> 'audio' or v_msg.apagada_em is not null or v_msg.autor_id = v_eu then
    return false;
  end if;
  insert into public.plt_chat_ouvidos (mensagem_id, usuario_id) values (p_mensagem_id, v_eu)
  on conflict do nothing;
  get diagnostics v_n = row_count;
  if v_n > 0 then
    perform plt_privado.fn_chat_sinal_conversa(v_msg.conversa_id, 'ouvido',
      jsonb_build_object('conversa_id', v_msg.conversa_id, 'mensagem_id', p_mensagem_id, 'usuario_id', v_eu));
  end if;
  return v_n > 0;
end;
$$;

comment on function public.plt_fn_chat_marcar_ouvido(bigint) is
  'SESSAO-61: marca que EU ouvi este áudio (só a 1ª vez; o autor não conta) e avisa a conversa aberta pelo websocket (evento "ouvido"). Devolve se foi a 1ª vez.';

-- Quem ouviu (os dados da mensagem — só de áudio MEU): 20 por página, por nome.
create or replace function public.plt_fn_chat_ouvintes(
  p_mensagem_id bigint,
  p_depois_nome text    default null,
  p_depois_id   uuid    default null,
  p_limite      integer default 20
)
returns table (usuario_id uuid, nome text, foto_caminho text, ouvido_em timestamptz, total integer)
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
    raise exception 'Quem ouviu é dado só dos seus áudios.' using errcode = 'insufficient_privilege';
  end if;
  return query
  with gente as (
    select u.id, u.nome, u.foto_caminho, o.ouvido_em
      from public.plt_chat_ouvidos o
      join public.plt_usuarios u on u.id = o.usuario_id
     where o.mensagem_id = p_mensagem_id
  )
  select g.id, g.nome, g.foto_caminho, g.ouvido_em, (select count(*)::int from gente)
    from gente g
   where p_depois_nome is null
      or (g.nome, g.id) > (p_depois_nome, coalesce(p_depois_id, '00000000-0000-0000-0000-000000000000'::uuid))
   order by g.nome, g.id
   limit least(greatest(coalesce(p_limite, 20), 1), 50);
end;
$$;

-- "Mídia, links e documentos" da conversa — uma aba por vez, por cursor:
--   midia / documento → (mensagem, ordem) em plt_chat_arquivos (inclui os
--     encaminhados para esta conversa); devolve o arquivo (os dados dele);
--   link → as mensagens com endereço da internet (índice parcial); devolve
--     os endereços achados no texto.
-- Mensagem apagada não aparece. Teto: 60 por página.
create or replace function public.plt_fn_chat_midia(
  p_conversa_id  bigint,
  p_aba          text     default 'midia',
  p_antes_id     bigint   default null,
  p_antes_ordem  smallint default null,
  p_limite       integer  default 30
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu  uuid := plt_privado.fn_usuario_atual();
  v_lim integer := least(greatest(coalesce(p_limite, 30), 1), 60);
  v_out jsonb;
begin
  if v_eu is null or not plt_privado.fn_chat_participa(p_conversa_id) then
    raise exception 'Você não participa desta conversa.' using errcode = 'insufficient_privilege';
  end if;
  if p_aba in ('midia', 'documento') then
    select coalesce(jsonb_agg(jsonb_build_object(
             'mensagem_id', x.mensagem_id, 'ordem', x.ordem, 'autor_id', m.autor_id,
             'autor_nome', coalesce(u.nome, 'Sistema'), 'criada_em', m.criada_em,
             'arquivo', m.dados -> 'arquivos' -> x.ordem::int)
             order by x.mensagem_id desc, x.ordem), '[]'::jsonb)
      into v_out
      from (select a.mensagem_id, a.ordem
              from public.plt_chat_arquivos a
             where a.conversa_id = p_conversa_id
               and a.classe = p_aba
               and (p_antes_id is null
                    or a.mensagem_id < p_antes_id
                    or (a.mensagem_id = p_antes_id and a.ordem > coalesce(p_antes_ordem, -1)))
             order by a.mensagem_id desc, a.ordem
             limit v_lim) x
      join public.plt_chat_mensagens m on m.id = x.mensagem_id and m.apagada_em is null
      left join public.plt_usuarios u on u.id = m.autor_id;
  elsif p_aba = 'link' then
    select coalesce(jsonb_agg(jsonb_build_object(
             'mensagem_id', m.id, 'autor_id', m.autor_id, 'autor_nome', coalesce(u.nome, 'Sistema'),
             'criada_em', m.criada_em, 'texto', left(m.texto, 200),
             'links', (select coalesce(jsonb_agg(distinct left(l[1], 500)), '[]'::jsonb)
                         from regexp_matches(m.texto, '(https?://[^\s<>"]+)', 'gi') l))
             order by m.id desc), '[]'::jsonb)
      into v_out
      from (select m0.id from public.plt_chat_mensagens m0
             where m0.conversa_id = p_conversa_id
               and m0.texto ~* 'https?://'
               and m0.apagada_em is null
               and (p_antes_id is null or m0.id < p_antes_id)
             order by m0.id desc
             limit v_lim) k
      join public.plt_chat_mensagens m on m.id = k.id
      left join public.plt_usuarios u on u.id = m.autor_id;
  else
    raise exception 'Aba desconhecida.' using errcode = 'check_violation';
  end if;
  return v_out;
end;
$$;

comment on function public.plt_fn_chat_midia(bigint, text, bigint, smallint, integer) is
  'SESSAO-61: "Mídia, links e documentos" da conversa — uma aba por chamada (midia | documento | link), cursor (mensagem, ordem), até 60. Quem não participa: recusado.';

-- os links da conversa: só as mensagens com endereço (parcial — pesa só o que tem link)
create index if not exists plt_chat_mensagens_links_idx
  on public.plt_chat_mensagens (conversa_id, id desc)
  where texto ~* 'https?://' and apagada_em is null;

-- O espaço (Configurações → Espaço dos arquivos, só admin): quanto cada
-- armário usa, o total do plano (1 GB) e o banco (500 MB).
create or replace function public.plt_fn_chat_espaco()
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_baldes jsonb := '[]'::jsonb;
begin
  if not plt_privado.fn_eh_admin() then
    raise exception 'O espaço dos arquivos é só para quem administra.' using errcode = 'insufficient_privilege';
  end if;
  if to_regclass('storage.objects') is not null then
    execute $q$
      select coalesce(jsonb_agg(jsonb_build_object('balde', b.id, 'arquivos', coalesce(s.n, 0), 'bytes', coalesce(s.bytes, 0))
                                order by coalesce(s.bytes, 0) desc), '[]'::jsonb)
        from storage.buckets b
        left join (select o.bucket_id, count(*)::bigint as n,
                          sum(coalesce((o.metadata ->> 'size')::bigint, 0))::bigint as bytes
                     from storage.objects o group by o.bucket_id) s on s.bucket_id = b.id
    $q$ into v_baldes;
  end if;
  return jsonb_build_object(
    'baldes', v_baldes,
    'total_bytes', (select coalesce(sum((x ->> 'bytes')::bigint), 0) from jsonb_array_elements(v_baldes) x),
    'limite_bytes', 1073741824,
    'banco_bytes', pg_database_size(current_database()),
    'banco_limite_bytes', 524288000,
    'medido_em', now());
end;
$$;

-- Os órfãos: no armário plt-chat há mais de 24 h e em mensagem nenhuma (o
-- envio que a pessoa largou no meio). Só a função do servidor (chave de
-- serviço) lê; ela apaga pela API do armário e registra o total.
create or replace function public.plt_fn_chat_orfaos(p_limite integer default 500)
returns table (caminho text, bytes bigint)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
begin
  if to_regclass('storage.objects') is null then
    return;
  end if;
  return query execute $q$
    select o.name::text, coalesce((o.metadata ->> 'size')::bigint, 0)
      from storage.objects o
     where o.bucket_id = 'plt-chat'
       and o.created_at < now() - interval '24 hours'
       and not exists (select 1 from public.plt_chat_arquivos a where a.caminho = o.name)
       -- SESSAO-67 (auditoria): a foto do grupo mora no mesmo armário e não é
       -- anexo de mensagem — a ATUAL nunca é órfã (a trocada continua sendo)
       and not exists (select 1 from public.plt_chat_conversas c where c.foto_caminho = o.name)
     order by o.created_at
     limit $1
  $q$ using least(greatest(coalesce(p_limite, 500), 1), 1000);
end;
$$;

create or replace function public.plt_fn_chat_orfaos_registrar(p_arquivos integer, p_bytes bigint)
returns void
language sql
security definer
set search_path = public, pg_temp
as $$
  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
  select null, 'chat_orfaos_limpos', jsonb_build_object('arquivos', p_arquivos, 'bytes', p_bytes)
   where coalesce(p_arquivos, 0) > 0;
$$;

-- ----------------------------------------------------------------------------
-- 7 · A página de mensagens (recriada POR INTEIRO a partir da vigente,
--     20261201101000 — SESSAO-60): + `ouvido` nos áudios. Meu áudio: alguém
--     já ouviu (o microfone azul). Áudio dos outros: EU já ouvi.
-- ----------------------------------------------------------------------------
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
             'favorita', fv.mensagem_id is not null,
             -- SESSAO-61: o "ouvido" do áudio (nulo nos outros tipos)
             'ouvido', case when m.tipo = 'audio' then exists (
                          select 1 from public.plt_chat_ouvidos o
                           where o.mensagem_id = m.id
                             and (case when m.autor_id = v_eu then o.usuario_id <> v_eu
                                       else o.usuario_id = v_eu end)) end)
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
  'SESSAO-60 (Chat 2.0): uma página de mensagens (30, cursor por id) numa consulta — dados, citada, reações agregadas, favorita; na 1ª página a faixa das fixadas; min_lida (✓✓) e o meu ponteiro. p_ate_id traz tudo até uma mensagem (até 300). SESSAO-61: + "ouvido" nos áudios.';

-- ----------------------------------------------------------------------------
-- 8 · A limpeza diária dos órfãos (P19 · caso de calendário aceito pela Lei):
--     03:40 de Brasília (06:40 UTC), a função do servidor chat-limpar-orfaos.
--     Sem o relógio (pg_cron/pg_net — o teste local), não agenda nada.
-- ----------------------------------------------------------------------------
do $$
begin
  if to_regnamespace('cron') is not null and to_regnamespace('net') is not null then
    if not exists (select 1 from cron.job where jobname = 'plt-chat-orfaos') then
      perform cron.schedule('plt-chat-orfaos', '40 6 * * *',
        $c$select net.http_post(url := 'https://axnzldwgwsmepukdiljx.supabase.co/functions/v1/chat-limpar-orfaos', headers := '{"Content-Type": "application/json"}'::jsonb, body := '{}'::jsonb, timeout_milliseconds := 60000)$c$);
    end if;
  end if;
end;
$$;

-- ----------------------------------------------------------------------------
-- Permissões
-- ----------------------------------------------------------------------------
revoke all on function plt_privado.fn_chat_validar_anexo(jsonb) from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_validar_audio(jsonb) from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_arquivos_conferir() from public, anon, authenticated;
-- as do armário: o Storage avalia a política como o usuário logado
revoke all on function plt_privado.fn_chat_pode_enviar_arquivo(text) from public, anon;
grant execute on function plt_privado.fn_chat_pode_enviar_arquivo(text) to authenticated;
revoke all on function plt_privado.fn_chat_pode_ler_arquivo(text) from public, anon;
grant execute on function plt_privado.fn_chat_pode_ler_arquivo(text) to authenticated;
revoke all on function plt_privado.fn_chat_pode_apagar_arquivo(text) from public, anon;
grant execute on function plt_privado.fn_chat_pode_apagar_arquivo(text) to authenticated;
-- puras (sem dado)
revoke all on function plt_privado.fn_chat_arquivo_bloqueado(text, text) from public, anon;
grant execute on function plt_privado.fn_chat_arquivo_bloqueado(text, text) to authenticated;
revoke all on function plt_privado.fn_chat_eh_midia(text) from public, anon;
grant execute on function plt_privado.fn_chat_eh_midia(text) to authenticated;
revoke all on function plt_privado.fn_chat_caminho_valido(text) from public, anon;
grant execute on function plt_privado.fn_chat_caminho_valido(text) to authenticated;

revoke all on function public.plt_fn_chat_marcar_ouvido(bigint) from public, anon;
grant execute on function public.plt_fn_chat_marcar_ouvido(bigint) to authenticated;
revoke all on function public.plt_fn_chat_ouvintes(bigint, text, uuid, integer) from public, anon;
grant execute on function public.plt_fn_chat_ouvintes(bigint, text, uuid, integer) to authenticated;
revoke all on function public.plt_fn_chat_midia(bigint, text, bigint, smallint, integer) from public, anon;
grant execute on function public.plt_fn_chat_midia(bigint, text, bigint, smallint, integer) to authenticated;
revoke all on function public.plt_fn_chat_espaco() from public, anon;
grant execute on function public.plt_fn_chat_espaco() to authenticated;
revoke all on function public.plt_fn_chat_mensagens_v2(bigint, bigint, integer, bigint) from public, anon;
grant execute on function public.plt_fn_chat_mensagens_v2(bigint, bigint, integer, bigint) to authenticated;
-- os órfãos: só a chave de serviço (a função do servidor)
revoke all on function public.plt_fn_chat_orfaos(integer) from public, anon, authenticated;
revoke all on function public.plt_fn_chat_orfaos_registrar(integer, bigint) from public, anon, authenticated;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant execute on function public.plt_fn_chat_orfaos(integer) to service_role;
    grant execute on function public.plt_fn_chat_orfaos_registrar(integer, bigint) to service_role;
  end if;
end;
$$;

-- fim da SESSAO-61
