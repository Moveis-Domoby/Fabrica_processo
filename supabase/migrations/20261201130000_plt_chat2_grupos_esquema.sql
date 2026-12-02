-- ============================================================================
-- SESSAO-65 · Chat 2.0 · Grupos, canais de avisos e enquetes — 1/2: o esquema
-- e as regras (branch sessao-65-chat-grupos-e-canais; faixa 20261201130000–139999)
--
-- Nasce da fundação (SESSAO-60, 20261201100500 · 101000 · 102000). Na TELA,
-- a conversa de várias pessoas é "Grupo" e a de comunicar é "Canal de
-- avisos"; no BANCO o código continua `canal` (grupo) e `avisos` (canal de
-- avisos) — trocar o código reescreveria todas as conversas que já existem e
-- quebraria o site de hoje. Nenhuma linha que já existe é gravada, mudada ou
-- apagada nesta migration: colunas novas com padrão, regras, tabelas novas
-- (vazias, menos a linha única da configuração nova), índices, funções,
-- gatilhos e permissões. O ÚNICO ajuste de dados existentes fica na
-- 20261201139000 (separada, precisa da autorização do dono).
--
--   1 · plt_chat_conversas: descrição, foto, "só admins enviam", "só admins
--       editam", aberto/privado, arquivada (grupo) · público por setor e
--       obrigatório (canal de avisos). Vários canais de avisos: o índice que
--       deixava UM só sai; o canal padrão é o MAIS ANTIGO (os Avisos gerais) —
--       sem marcar nada nos dados
--   2 · a configuração do chat (quem cria grupos — P2)
--   3 · votos das enquetes e as ciências dos avisos (tabelas novas)
--   4 · o armário da foto do grupo (balde plt-chat, pasta {conversa}/grupo/)
--   5 · as regras (quem escreve, administra, edita, menciona todos, fixa),
--       a mensagem de sistema (sem frase pronta: a tela monta), o "ninguém
--       fica sem admin" e o público dos canais pelo FATO (cadastro, setor)
--   6 · os validadores da enquete e do texto (pedir ciência)
-- ============================================================================
set local lock_timeout = '5s';

-- ----------------------------------------------------------------------------
-- 1 · plt_chat_conversas: as colunas novas (todas com padrão ou nulas)
-- ----------------------------------------------------------------------------
alter table public.plt_chat_conversas add column if not exists descricao        text;
alter table public.plt_chat_conversas add column if not exists foto_caminho     text;
alter table public.plt_chat_conversas add column if not exists so_admins_enviam boolean not null default false;
alter table public.plt_chat_conversas add column if not exists so_admins_editam boolean not null default true;
alter table public.plt_chat_conversas add column if not exists visibilidade     text    not null default 'privado';
alter table public.plt_chat_conversas add column if not exists obrigatorio      boolean not null default false;
alter table public.plt_chat_conversas add column if not exists publico_setores  bigint[];
alter table public.plt_chat_conversas add column if not exists arquivada_em     timestamptz;

comment on column public.plt_chat_conversas.descricao is
  'SESSAO-65: a descrição do grupo/canal (até 500 caracteres).';
comment on column public.plt_chat_conversas.foto_caminho is
  'SESSAO-65: a foto do grupo/canal no balde privado plt-chat ({conversa}/grupo/{uuid}.webp — ou .jpg no navegador que não gera WebP —, 512 px, comprimida no navegador).';
comment on column public.plt_chat_conversas.so_admins_enviam is
  'SESSAO-65: grupo em que só quem administra envia mensagens.';
comment on column public.plt_chat_conversas.so_admins_editam is
  'SESSAO-65: só quem administra muda nome, descrição, foto e regras (padrão: sim). Desligado, qualquer membro edita os dados.';
comment on column public.plt_chat_conversas.visibilidade is
  'SESSAO-65 (P10): grupo privado (só admin adiciona) ou aberto (aparece em "Explorar grupos"; qualquer pessoa entra sozinha).';
comment on column public.plt_chat_conversas.obrigatorio is
  'SESSAO-65 (P11): canal de avisos obrigatório — não dá para sair nem silenciar por mais de 8 h. O canal padrão (Avisos gerais) é sempre obrigatório (regra fn_chat_obrigatorio, sem marcar o dado).';
comment on column public.plt_chat_conversas.publico_setores is
  'SESSAO-65 (P11): canal de avisos — os setores do público (nulo = a empresa toda). Lista curta, lida só por gatilho/porta: um array evita a tabela a mais (D-47).';
comment on column public.plt_chat_conversas.arquivada_em is
  'SESSAO-65: grupo arquivado pelo admin — ninguém escreve mais, o histórico fica (regra de guardar para sempre).';

alter table public.plt_chat_conversas drop constraint if exists plt_chat_conversas_descricao_ck;
alter table public.plt_chat_conversas add constraint plt_chat_conversas_descricao_ck
  check (descricao is null or char_length(descricao) <= 500) not valid;
alter table public.plt_chat_conversas validate constraint plt_chat_conversas_descricao_ck;

alter table public.plt_chat_conversas drop constraint if exists plt_chat_conversas_foto_ck;
alter table public.plt_chat_conversas add constraint plt_chat_conversas_foto_ck
  check (foto_caminho is null
         or foto_caminho ~ '^[0-9]{1,18}/grupo/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(webp|jpg)$') not valid;
alter table public.plt_chat_conversas validate constraint plt_chat_conversas_foto_ck;

-- aberto só existe para grupo; público e obrigatório só para canal de avisos
alter table public.plt_chat_conversas drop constraint if exists plt_chat_conversas_grupo_ck;
alter table public.plt_chat_conversas add constraint plt_chat_conversas_grupo_ck check (
  visibilidade in ('privado', 'aberto')
  and (tipo = 'canal' or visibilidade = 'privado')
  and (tipo = 'avisos' or (publico_setores is null and not obrigatorio))
  and (publico_setores is null or cardinality(publico_setores) between 1 and 50)
) not valid;
alter table public.plt_chat_conversas validate constraint plt_chat_conversas_grupo_ck;

-- Vários canais de avisos: sai o índice único de setembro (um só "avisos").
-- O canal padrão passa a ser o MAIS ANTIGO — o Avisos gerais de setembro —
-- sem gravar nada nos dados.
drop index if exists public.plt_chat_conversas_avisos_uq;
create index if not exists plt_chat_conversas_avisos_idx
  on public.plt_chat_conversas (id) where tipo = 'avisos';
-- "Explorar grupos": os abertos e vivos, por nome (cursor nome+id)
create index if not exists plt_chat_conversas_abertas_idx
  on public.plt_chat_conversas (nome, id)
  where tipo = 'canal' and visibilidade = 'aberto' and arquivada_em is null;

-- Recriada a partir da vigente (20260927180000): o padrão é o mais antigo.
create or replace function plt_privado.fn_chat_avisos_id()
returns bigint
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select c.id from public.plt_chat_conversas c where c.tipo = 'avisos' order by c.id limit 1;
$$;

-- ----------------------------------------------------------------------------
-- 2 · A configuração do chat (P2: quem cria grupos). Não existe tabela de
--     configuração geral (plt_tempo_config é do tempo) — uma linha só.
-- ----------------------------------------------------------------------------
create table if not exists public.plt_chat_config (
  id             smallint primary key default 1 check (id = 1),
  -- ↩️ SESSAO-68 (o dono, 02/12: "funcionários também podem criar grupos"): nasce 'todos'
  criar_grupos   text not null default 'todos' check (criar_grupos in ('lideres', 'todos')),
  atualizado_em  timestamptz not null default now(),
  atualizado_por uuid references public.plt_usuarios (id) on delete set null
);
insert into public.plt_chat_config (id) values (1) on conflict (id) do nothing;
create index if not exists plt_chat_config_por_idx on public.plt_chat_config (atualizado_por);
alter table public.plt_chat_config enable row level security;
revoke all on table public.plt_chat_config from public, anon, authenticated;
comment on table public.plt_chat_config is
  'SESSAO-65 (P2): a configuração do chat — quem cria grupos (líderes e admins, ou todos). Lida e gravada só pelas portas.';

-- ----------------------------------------------------------------------------
-- 3 · Enquetes e ciências
-- ----------------------------------------------------------------------------
-- A pergunta da enquete: até 300 (o texto da mensagem é a pergunta)
alter table public.plt_chat_mensagens drop constraint if exists plt_chat_mensagens_enquete_ck;
alter table public.plt_chat_mensagens add constraint plt_chat_mensagens_enquete_ck
  -- ↩️ SESSAO-68: a enquete apagada fica sem texto (apagar é apagar de verdade)
  check (tipo <> 'enquete' or apagada_em is not null or char_length(btrim(texto)) between 1 and 300) not valid;
alter table public.plt_chat_mensagens validate constraint plt_chat_mensagens_enquete_ck;

-- Votos (P13): ESTADO, como as reações — muda até quem criou encerrar.
create table if not exists public.plt_chat_votos (
  mensagem_id bigint   not null references public.plt_chat_mensagens (id),
  usuario_id  uuid     not null references public.plt_usuarios (id) on delete cascade,
  opcao       smallint not null check (opcao between 0 and 11),
  votado_em   timestamptz not null default now(),
  primary key (mensagem_id, usuario_id, opcao)
);
create index if not exists plt_chat_votos_usuario_idx on public.plt_chat_votos (usuario_id);
create index if not exists plt_chat_votos_opcao_idx on public.plt_chat_votos (mensagem_id, opcao);
alter table public.plt_chat_votos enable row level security;
revoke all on table public.plt_chat_votos from public, anon, authenticated;
comment on table public.plt_chat_votos is
  'SESSAO-65 (P13): os votos das enquetes — uma linha por pessoa por opção escolhida (escolha única = 1 linha). Muda até quem criou encerrar. Lida só pelas portas (resultado agregado na página; quem votou em quê, paginado).';

-- "Li e estou ciente" (P11): FATO — uma vez por pessoa por aviso, nunca muda.
create table if not exists public.plt_chat_ciencias (
  mensagem_id bigint not null references public.plt_chat_mensagens (id),
  usuario_id  uuid   not null references public.plt_usuarios (id),
  ciente_em   timestamptz not null default now(),
  primary key (mensagem_id, usuario_id)
);
create index if not exists plt_chat_ciencias_usuario_idx on public.plt_chat_ciencias (usuario_id);
alter table public.plt_chat_ciencias enable row level security;
revoke all on table public.plt_chat_ciencias from public, anon, authenticated;
comment on table public.plt_chat_ciencias is
  'SESSAO-65 (P11): "Li e estou ciente" num aviso com pedir_ciencia — uma linha por pessoa por aviso, só inserção (gatilho recusa mudar e apagar). Sem on delete cascade de propósito: é registro.';

create or replace function plt_privado.fn_chat_ciencia_imutavel()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  raise exception 'A ciência de um aviso é registro: não se muda nem se apaga.';
end;
$$;
drop trigger if exists plt_chat_ciencias_imutavel on public.plt_chat_ciencias;
create trigger plt_chat_ciencias_imutavel
  before update or delete on public.plt_chat_ciencias
  for each row execute function plt_privado.fn_chat_ciencia_imutavel();

-- ----------------------------------------------------------------------------
-- 5 · As regras
-- ----------------------------------------------------------------------------

-- O canal de avisos é obrigatório? O padrão (Avisos gerais) sempre é.
create or replace function plt_privado.fn_chat_obrigatorio(p_conversa_id bigint)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select coalesce((
    select c.tipo = 'avisos' and (c.obrigatorio or c.id = plt_privado.fn_chat_avisos_id())
      from public.plt_chat_conversas c where c.id = p_conversa_id), false);
$$;

-- A pessoa está no público do canal de avisos? (empresa toda = qualquer
-- cadastro ativo; setores = vínculo em algum deles)
create or replace function plt_privado.fn_chat_no_publico(p_conversa_id bigint, p_usuario uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
      from public.plt_chat_conversas c
      join public.plt_usuarios u on u.id = p_usuario and u.ativo
     where c.id = p_conversa_id and c.tipo = 'avisos'
       and (c.publico_setores is null
            or exists (select 1 from public.plt_usuario_setores us
                        where us.usuario_id = p_usuario and us.setor_id = any (c.publico_setores))));
$$;

-- Pode escrever? (recriada da vigente, 20260927180000) + o grupo arquivado
-- não aceita mensagem; "só admins enviam"; nos canais de avisos publica o
-- escritor, quem administra o canal e o admin da plataforma.
create or replace function plt_privado.fn_chat_pode_escrever(p_conversa_id bigint, p_usuario uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
      from public.plt_chat_participantes p
      join public.plt_chat_conversas c on c.id = p.conversa_id
      join public.plt_usuarios u on u.id = p.usuario_id and u.ativo
     where p.conversa_id = p_conversa_id
       and p.usuario_id = p_usuario
       and p.saiu_em is null
       and c.arquivada_em is null
       and case c.tipo
             when 'avisos' then p.papel in ('escritor', 'administrador') or u.papel = 'admin'
             when 'particular' then exists (
               select 1
                 from public.plt_chat_participantes o
                 join public.plt_usuarios ou on ou.id = o.usuario_id and ou.ativo
                where o.conversa_id = c.id and o.usuario_id <> p_usuario and o.saiu_em is null)
             else not c.so_admins_enviam or p.papel = 'administrador' or u.papel = 'admin'
           end
  );
$$;

-- Administra? (recriada da vigente) + vale também para os canais de avisos
-- (quem criou e o admin da plataforma que está nele).
create or replace function plt_privado.fn_chat_administra(p_conversa_id bigint, p_usuario uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
      from public.plt_chat_participantes p
      join public.plt_chat_conversas c on c.id = p.conversa_id and c.tipo in ('canal', 'avisos')
      join public.plt_usuarios u on u.id = p.usuario_id and u.ativo
     where p.conversa_id = p_conversa_id
       and p.usuario_id = p_usuario
       and p.saiu_em is null
       and (p.papel = 'administrador' or u.papel = 'admin')
  );
$$;

-- Pode mudar os dados (nome, descrição, foto, regras)? Grupo: quem
-- administra ou, com "só admins editam" desligado, qualquer membro. Canal de
-- avisos: só quem administra. Grupo arquivado: ninguém.
create or replace function plt_privado.fn_chat_pode_editar_dados(p_conversa_id bigint, p_usuario uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
      from public.plt_chat_conversas c
      join public.plt_chat_participantes p on p.conversa_id = c.id and p.usuario_id = p_usuario and p.saiu_em is null
      join public.plt_usuarios u on u.id = p.usuario_id and u.ativo
     where c.id = p_conversa_id
       and c.tipo in ('canal', 'avisos')
       and c.arquivada_em is null
       and (p.papel = 'administrador' or u.papel = 'admin'
            or (c.tipo = 'canal' and not c.so_admins_editam))
  );
$$;

-- @todos (P12): grupo com até 10 pessoas, qualquer um; com mais de 10, só
-- quem administra; canal de avisos, só quem publica; particular: não.
create or replace function plt_privado.fn_chat_pode_mencionar_todos(p_conversa_id bigint, p_usuario uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select case c.tipo
           when 'canal' then plt_privado.fn_chat_pode_escrever(c.id, p_usuario)
                             and ((select count(*) from public.plt_chat_participantes x
                                    where x.conversa_id = c.id and x.saiu_em is null) <= 10
                                  or plt_privado.fn_chat_administra(c.id, p_usuario))
           when 'avisos' then plt_privado.fn_chat_pode_escrever(c.id, p_usuario)
           else false
         end
    from public.plt_chat_conversas c
   where c.id = p_conversa_id;
$$;

-- Fixar mensagem (P4): particular, os dois; grupo, quem pode editar os dados
-- (padrão: quem administra); canal de avisos, quem publica.
create or replace function plt_privado.fn_chat_pode_fixar_mensagem(p_conversa_id bigint, p_usuario uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select case c.tipo
           when 'particular' then exists (
             select 1 from public.plt_chat_participantes p
              where p.conversa_id = c.id and p.usuario_id = p_usuario and p.saiu_em is null)
           when 'avisos' then plt_privado.fn_chat_pode_escrever(c.id, p_usuario)
           else plt_privado.fn_chat_pode_editar_dados(c.id, p_usuario)
         end
    from public.plt_chat_conversas c
   where c.id = p_conversa_id;
$$;

-- Quem pode criar grupo (P2): líderes e admins, ou todos (Configurações).
create or replace function plt_privado.fn_chat_pode_criar_grupo()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select plt_privado.fn_usuario_atual() is not null
     and (plt_privado.fn_chat_eh_lider()
          or coalesce((select k.criar_grupos = 'todos' from public.plt_chat_config k where k.id = 1), false));
$$;

-- A MENSAGEM DE SISTEMA (sem frase pronta: o texto da tela sai de `dados`,
-- e muda sem mexer no histórico). texto = um marcador neutro para as telas
-- antigas. dados: {acao, alvos:[{id,nome}] (até 5), qtd, ...}. O autor é
-- quem fez (nulo = o próprio sistema).
create or replace function plt_privado.fn_chat_sistema(
  p_conversa_id bigint,
  p_autor       uuid,
  p_acao        text,
  p_extra       jsonb default '{}'::jsonb
)
returns bigint
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_tipo text;
  v_r    record;
begin
  select c.tipo into v_tipo from public.plt_chat_conversas c where c.id = p_conversa_id;
  select * into v_r
    from plt_privado.fn_chat_inserir(
           p_conversa_id, p_autor, 'sistema',
           case when v_tipo = 'avisos' then 'Atualização do canal' else 'Atualização do grupo' end,
           jsonb_build_object('acao', p_acao) || coalesce(p_extra, '{}'::jsonb));
  return (v_r.mensagem).id;
end;
$$;

-- Os alvos de uma ação (até 5 com o nome, para a frase da tela) + quantos.
create or replace function plt_privado.fn_chat_alvos(p_usuarios uuid[])
returns jsonb
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select jsonb_build_object(
    'alvos', coalesce((select jsonb_agg(jsonb_build_object('id', u.id, 'nome', u.nome) order by x.ord)
                         from unnest(p_usuarios) with ordinality as x(id, ord)
                         join public.plt_usuarios u on u.id = x.id
                        where x.ord <= 5), '[]'::jsonb),
    'qtd', coalesce(cardinality(p_usuarios), 0));
$$;

-- Ninguém fica preso num grupo sem admin: sem administrador ativo, o membro
-- mais antigo (ativo, não conta de tablet) vira administrador — com a
-- mensagem de sistema. Devolve quem virou (nulo = nada a fazer).
create or replace function plt_privado.fn_chat_garantir_admin(p_conversa_id bigint)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_novo uuid;
begin
  if not exists (select 1 from public.plt_chat_conversas c where c.id = p_conversa_id and c.tipo = 'canal') then
    return null;
  end if;
  if exists (select 1 from public.plt_chat_participantes p
               join public.plt_usuarios u on u.id = p.usuario_id and u.ativo
              where p.conversa_id = p_conversa_id and p.saiu_em is null and p.papel = 'administrador') then
    return null;
  end if;
  select p.usuario_id into v_novo
    from public.plt_chat_participantes p
    join public.plt_usuarios u on u.id = p.usuario_id and u.ativo and not u.conta_tablet
   where p.conversa_id = p_conversa_id and p.saiu_em is null
   order by p.entrou_em, p.usuario_id
   limit 1;
  if v_novo is null then
    return null;
  end if;
  update public.plt_chat_participantes p set papel = 'administrador'
   where p.conversa_id = p_conversa_id and p.usuario_id = v_novo;
  perform plt_privado.fn_chat_sistema(p_conversa_id, null, 'admin_automatico',
    plt_privado.fn_chat_alvos(array[v_novo]));
  perform plt_privado.fn_chat_sinal_conversa(p_conversa_id, 'membros',
    jsonb_build_object('conversa_id', p_conversa_id, 'usuario_id', v_novo, 'papel', 'administrador'));
  return v_novo;
end;
$$;

-- O sinal "membros" na conversa + a contagem nova (a tela atualiza o
-- cabeçalho sem reler).
create or replace function plt_privado.fn_chat_avisar_membros(p_conversa_id bigint)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  perform plt_privado.fn_chat_sinal_conversa(p_conversa_id, 'membros',
    jsonb_build_object('conversa_id', p_conversa_id,
                       'membros', (select count(*)::int from public.plt_chat_participantes x
                                    where x.conversa_id = p_conversa_id and x.saiu_em is null)));
end;
$$;

-- Põe (ou devolve) uma pessoa numa conversa. Quem volta ao grupo começa
-- lida (não herda "não lidas" de quando estava fora). Devolve se entrou.
create or replace function plt_privado.fn_chat_por_na_conversa(
  p_conversa_id bigint,
  p_usuario     uuid,
  p_papel       text default 'membro'
)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_ult bigint;
begin
  if exists (select 1 from public.plt_chat_participantes x
              where x.conversa_id = p_conversa_id and x.usuario_id = p_usuario and x.saiu_em is null) then
    return false;
  end if;
  select coalesce(max(m.id), 0) into v_ult from public.plt_chat_mensagens m where m.conversa_id = p_conversa_id;
  perform set_config('plt.chat_publico', 'on', true);
  insert into public.plt_chat_participantes (conversa_id, usuario_id, papel, ultima_lida_id)
  values (p_conversa_id, p_usuario, p_papel, v_ult)
  on conflict (conversa_id, usuario_id)
  do update set saiu_em = null, entrou_em = now(), papel = excluded.papel,
                ultima_lida_id = greatest(public.plt_chat_participantes.ultima_lida_id, excluded.ultima_lida_id),
                arquivada_ate = null, fixada_em = null, silenciada_ate = null, marcada_nao_lida = false;
  perform set_config('plt.chat_publico', '', true);
  perform plt_privado.fn_chat_sinal(p_usuario, 'entrou', jsonb_build_object('conversa_id', p_conversa_id));
  return true;
end;
$$;

-- Tira uma pessoa (marca a saída, nunca apaga). Devolve se saiu.
create or replace function plt_privado.fn_chat_tirar_da_conversa(p_conversa_id bigint, p_usuario uuid)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_n integer;
begin
  perform set_config('plt.chat_publico', 'on', true);
  update public.plt_chat_participantes x
     set saiu_em = now(), fixada_em = null
   where x.conversa_id = p_conversa_id and x.usuario_id = p_usuario and x.saiu_em is null;
  -- revisão r1: o resultado do update ANTES do perform (o perform liga o FOUND)
  get diagnostics v_n = row_count;
  perform set_config('plt.chat_publico', '', true);
  if v_n = 0 then
    return false;
  end if;
  perform plt_privado.fn_chat_sinal(p_usuario, 'saiu', jsonb_build_object('conversa_id', p_conversa_id));
  return true;
end;
$$;

-- O canal obrigatório (P11): não se silencia por mais de 8 h, não se
-- arquiva, e ninguém sai dele (só o gatilho do público, pela mudança de
-- setor). Gatilho com WHEN: o "lida" de todo dia nem chama a função.
create or replace function plt_privado.fn_chat_guardar_obrigatorio()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if not plt_privado.fn_chat_obrigatorio(new.conversa_id) then
    return new;
  end if;
  if new.silenciada_ate is not null and new.silenciada_ate is distinct from old.silenciada_ate
     and new.silenciada_ate > now() + interval '8 hours 1 minute' then
    raise exception 'Este canal é obrigatório: dá para silenciar por no máximo 8 horas.' using errcode = 'check_violation';
  end if;
  if new.arquivada_ate is not null and old.arquivada_ate is null then
    raise exception 'Este canal é obrigatório: ele não se arquiva.' using errcode = 'check_violation';
  end if;
  if new.saiu_em is not null and old.saiu_em is null
     and coalesce(current_setting('plt.chat_publico', true), '') <> 'on' then
    raise exception 'Ninguém sai de um canal obrigatório.' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;
drop trigger if exists plt_chat_participantes_obrigatorio on public.plt_chat_participantes;
create trigger plt_chat_participantes_obrigatorio
  before update on public.plt_chat_participantes
  for each row
  when (new.silenciada_ate is distinct from old.silenciada_ate
        or new.arquivada_ate is distinct from old.arquivada_ate
        or new.saiu_em is distinct from old.saiu_em)
  execute function plt_privado.fn_chat_guardar_obrigatorio();

-- O público dos canais de avisos, pelo FATO (não por relógio):
--   · cadastro novo → entra nos canais da empresa toda (recriada da vigente,
--     20260927180000: era só o Avisos gerais)
--   · ganhou um setor → entra nos canais daquele setor (opcional de que saiu
--     por vontade não volta sozinho; obrigatório volta)
--   · perdeu o setor → sai dos canais em que não está mais no público
create or replace function plt_privado.fn_chat_entrar_nos_avisos()
returns trigger
security definer
language plpgsql
set search_path = public, pg_temp
as $$
declare
  v_c bigint;
begin
  for v_c in
    select c.id from public.plt_chat_conversas c
     where c.tipo = 'avisos' and c.publico_setores is null and c.arquivada_em is null
     order by c.id
  loop
    perform plt_privado.fn_chat_por_na_conversa(v_c, new.id, 'membro');
  end loop;
  return null;
end;
$$;

create or replace function plt_privado.fn_chat_publico_do_setor()
returns trigger
security definer
language plpgsql
set search_path = public, pg_temp
as $$
declare
  v_usuario uuid := coalesce(new.usuario_id, old.usuario_id);
  v_c       record;
begin
  if not exists (select 1 from public.plt_usuarios u where u.id = v_usuario and u.ativo) then
    return null;
  end if;
  for v_c in
    select c.id, plt_privado.fn_chat_obrigatorio(c.id) as obrig,
           p.usuario_id is not null as ja_esteve, p.saiu_em is null and p.usuario_id is not null as esta
      from public.plt_chat_conversas c
      left join public.plt_chat_participantes p on p.conversa_id = c.id and p.usuario_id = v_usuario
     where c.tipo = 'avisos' and c.publico_setores is not null and c.arquivada_em is null
  loop
    if plt_privado.fn_chat_no_publico(v_c.id, v_usuario) then
      if not v_c.esta and (v_c.obrig or not v_c.ja_esteve) then
        perform plt_privado.fn_chat_por_na_conversa(v_c.id, v_usuario, 'membro');
      end if;
    elsif v_c.esta then
      perform plt_privado.fn_chat_tirar_da_conversa(v_c.id, v_usuario);
    end if;
  end loop;
  return null;
end;
$$;

drop trigger if exists plt_usuario_setores_chat_publico on public.plt_usuario_setores;
create trigger plt_usuario_setores_chat_publico
  after insert or delete on public.plt_usuario_setores
  for each row execute function plt_privado.fn_chat_publico_do_setor();

-- Cadastro arquivado: os grupos em que era o único admin ganham outro.
create or replace function plt_privado.fn_chat_usuario_arquivado()
returns trigger
security definer
language plpgsql
set search_path = public, pg_temp
as $$
declare
  v_c bigint;
begin
  for v_c in
    select p.conversa_id
      from public.plt_chat_participantes p
      join public.plt_chat_conversas c on c.id = p.conversa_id and c.tipo = 'canal' and c.arquivada_em is null
     where p.usuario_id = new.id and p.saiu_em is null and p.papel = 'administrador'
  loop
    perform plt_privado.fn_chat_garantir_admin(v_c);
  end loop;
  return null;
end;
$$;

drop trigger if exists plt_usuarios_chat_arquivado on public.plt_usuarios;
create trigger plt_usuarios_chat_arquivado
  after update of ativo on public.plt_usuarios
  for each row when (old.ativo and not new.ativo)
  execute function plt_privado.fn_chat_usuario_arquivado();

-- ----------------------------------------------------------------------------
-- 6 · Os validadores (cada frente troca SÓ o seu — contrato da fundação)
-- ----------------------------------------------------------------------------

-- enquete: {"opcoes": ["Sim","Não"], "multipla": false} (+ "encerrada": true
-- quando quem criou encerra). 2 a 12 opções, cada uma de 1 a 100, sem repetir.
create or replace function plt_privado.fn_chat_validar_enquete(p_dados jsonb)
returns void
language plpgsql
immutable
set search_path = public, pg_temp
as $$
declare
  v_chave text;
  v_item  jsonb;
  v_qtd   integer;
  v_vistos text[] := '{}';
  v_op    text;
begin
  if p_dados is null or jsonb_typeof(p_dados -> 'opcoes') is distinct from 'array' then
    raise exception 'A enquete precisa das opções.' using errcode = 'check_violation';
  end if;
  for v_chave in select jsonb_object_keys(p_dados) loop
    if v_chave not in ('opcoes', 'multipla', 'encerrada') then
      raise exception 'A enquete veio num formato que o chat não aceita.' using errcode = 'check_violation';
    end if;
  end loop;
  if jsonb_typeof(p_dados -> 'multipla') is distinct from 'boolean' then
    raise exception 'Diga se a enquete aceita mais de uma resposta.' using errcode = 'check_violation';
  end if;
  if p_dados ? 'encerrada' and jsonb_typeof(p_dados -> 'encerrada') <> 'boolean' then
    raise exception 'A enquete veio num formato que o chat não aceita.' using errcode = 'check_violation';
  end if;
  v_qtd := jsonb_array_length(p_dados -> 'opcoes');
  if v_qtd not between 2 and 12 then
    raise exception 'A enquete tem de 2 a 12 opções.' using errcode = 'check_violation';
  end if;
  for v_item in select jsonb_array_elements(p_dados -> 'opcoes') loop
    if jsonb_typeof(v_item) <> 'string' or char_length(btrim(v_item #>> '{}')) not between 1 and 100 then
      raise exception 'Cada opção da enquete tem de 1 a 100 caracteres.' using errcode = 'check_violation';
    end if;
    v_op := lower(btrim(v_item #>> '{}'));
    if v_op = any (v_vistos) then
      raise exception 'Duas opções iguais na enquete — troque uma delas.' using errcode = 'check_violation';
    end if;
    v_vistos := v_vistos || v_op;
  end loop;
end;
$$;

-- texto (recriada da vigente, 20261201100500): + "pedir_ciencia" (só nos
-- canais de avisos — a porta de envio confere quem e onde).
create or replace function plt_privado.fn_chat_validar_texto(p_dados jsonb)
returns void
language plpgsql
immutable
set search_path = public, pg_temp
as $$
declare
  v_chave text;
  v_item  jsonb;
begin
  if p_dados is null then
    return;
  end if;
  for v_chave in select jsonb_object_keys(p_dados) loop
    if v_chave not in ('mencoes', 'todos', 'pedir_ciencia') then
      raise exception 'A mensagem de texto só leva menções.' using errcode = 'check_violation';
    end if;
  end loop;
  if p_dados ? 'todos' and jsonb_typeof(p_dados -> 'todos') <> 'boolean' then
    raise exception 'A menção a todos veio num formato que o chat não aceita.' using errcode = 'check_violation';
  end if;
  if p_dados ? 'pedir_ciencia' and jsonb_typeof(p_dados -> 'pedir_ciencia') <> 'boolean' then
    raise exception 'O pedido de ciência veio num formato que o chat não aceita.' using errcode = 'check_violation';
  end if;
  if p_dados ? 'mencoes' then
    if jsonb_typeof(p_dados -> 'mencoes') <> 'array' or jsonb_array_length(p_dados -> 'mencoes') > 50 then
      raise exception 'As menções vieram num formato que o chat não aceita (no máximo 50 pessoas).' using errcode = 'check_violation';
    end if;
    for v_item in select jsonb_array_elements(p_dados -> 'mencoes') loop
      if jsonb_typeof(v_item) <> 'string'
         or (v_item #>> '{}') !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
        raise exception 'Menção a uma pessoa que o chat não reconhece.' using errcode = 'check_violation';
      end if;
    end loop;
  end if;
end;
$$;

-- ----------------------------------------------------------------------------
-- 4 · O armário da foto do grupo: o balde privado plt-chat (o mesmo dos
--     anexos — a frente de arquivos cria com as regras dela; aqui só nasce se
--     ainda não existir, sem mudar nada dele). Pasta própria {conversa}/grupo/:
--     grava quem pode editar os dados; lê quem participa e, no grupo ABERTO,
--     qualquer pessoa ativa (a foto aparece em "Explorar grupos").
-- ----------------------------------------------------------------------------
create or replace function plt_privado.fn_chat_foto_pode_ler(p_nome text)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select p_nome ~ '^[0-9]{1,18}/grupo/'
     and plt_privado.fn_usuario_atual() is not null
     and (plt_privado.fn_chat_participa(split_part(p_nome, '/', 1)::bigint)
          or exists (select 1 from public.plt_chat_conversas c
                      where c.id = split_part(p_nome, '/', 1)::bigint
                        and c.tipo = 'canal' and c.visibilidade = 'aberto' and c.arquivada_em is null));
$$;

create or replace function plt_privado.fn_chat_foto_pode_gravar(p_nome text)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select p_nome ~ '^[0-9]{1,18}/grupo/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(webp|jpg)$'
     and plt_privado.fn_chat_pode_editar_dados(split_part(p_nome, '/', 1)::bigint, plt_privado.fn_usuario_atual());
$$;

revoke all on function plt_privado.fn_chat_foto_pode_ler(text) from public, anon;
revoke all on function plt_privado.fn_chat_foto_pode_gravar(text) from public, anon;
grant execute on function plt_privado.fn_chat_foto_pode_ler(text) to authenticated;
grant execute on function plt_privado.fn_chat_foto_pode_gravar(text) to authenticated;

do $$
begin
  if to_regclass('storage.buckets') is not null then
    insert into storage.buckets (id, name, public, file_size_limit)
    values ('plt-chat', 'plt-chat', false, 26214400)
    on conflict (id) do nothing;

    drop policy if exists plt_chat_grupo_foto_gravar on storage.objects;
    create policy plt_chat_grupo_foto_gravar on storage.objects
      for insert to authenticated
      with check (bucket_id = 'plt-chat' and (select plt_privado.fn_chat_foto_pode_gravar(name)));
    drop policy if exists plt_chat_grupo_foto_ler on storage.objects;
    create policy plt_chat_grupo_foto_ler on storage.objects
      for select to authenticated
      using (bucket_id = 'plt-chat' and (storage.foldername(name))[2] = 'grupo'
             and (select plt_privado.fn_chat_foto_pode_ler(name)));
  end if;
end;
$$;

-- ----------------------------------------------------------------------------
-- Permissões das funções internas (E-11)
-- ----------------------------------------------------------------------------
revoke all on function plt_privado.fn_chat_avisos_id() from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_obrigatorio(bigint) from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_no_publico(bigint, uuid) from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_pode_escrever(bigint, uuid) from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_administra(bigint, uuid) from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_pode_editar_dados(bigint, uuid) from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_pode_mencionar_todos(bigint, uuid) from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_pode_fixar_mensagem(bigint, uuid) from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_pode_criar_grupo() from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_sistema(bigint, uuid, text, jsonb) from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_alvos(uuid[]) from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_garantir_admin(bigint) from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_avisar_membros(bigint) from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_por_na_conversa(bigint, uuid, text) from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_tirar_da_conversa(bigint, uuid) from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_guardar_obrigatorio() from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_entrar_nos_avisos() from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_publico_do_setor() from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_usuario_arquivado() from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_ciencia_imutavel() from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_validar_enquete(jsonb) from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_validar_texto(jsonb) from public, anon, authenticated;

-- fim da 1/2 da SESSAO-65
