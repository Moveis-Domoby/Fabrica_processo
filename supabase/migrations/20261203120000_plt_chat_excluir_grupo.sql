-- ============================================================================
-- SESSAO-71 · Chat 2.0 — excluir grupo (só quem criou) e a pasta "Grupos
-- excluídos" do super admin (o dono, 03/12/2026 04:22)
--
-- O pedido: "Opção de excluir grupo para quem criou. A exclusão remove todo
-- mundo do mesmo também. O grupo continua existindo até que todos apaguem
-- ele, porém quando excluído, ninguém mais consegue interagir e nem ter acesso
-- a quem ainda tem ele vinculado. Grupos vazios devem ficar visíveis apenas
-- para o super admin, num filtro à parte."
--
-- Só ESTRUTURA e FUNÇÕES: nenhuma linha que já existe é gravada, mudada ou
-- apagada por esta atualização (duas colunas novas nascem nulas/falsas, sem
-- reescrever a tabela). Cada função recriada parte da versão VIVA (anotada
-- no bloco) — e nenhuma delas é recriada pela 20261203110000 (contato e
-- evento), que vem antes desta: nada dela é desfeito aqui.
--
--   · A marca: plt_chat_conversas.arquivada_em (SEM USO desde a SESSAO-68 —
--     o "arquivar o grupo para todos" saiu antes de ir ao ar; as regras que
--     ainda a leem já tratam o grupo marcado como "fechado": explorar, entrar,
--     o público dos canais de avisos) passa a ser "excluída em"; + excluida_por.
--   · A saída: todos saem na mesma transação (saiu_em), e cada um fica com o
--     grupo na lista (plt_chat_participantes.excluida_na_lista) até apagar.
--   · Ninguém interage: quem saiu não participa — todas as portas e regras
--     de leitura/escrita já exigem participação; e nenhuma mensagem nova
--     entra numa conversa excluída (gatilho), nem gente nova (a guarda de
--     "pôr na conversa").
--   · Vazio = ninguém participa E ninguém tem na lista (excluído ou não):
--     some para todos, menos para o super admin, numa pasta à parte, só para
--     leitura (cada abertura fica na trilha, sem conteúdo).
--
-- ⚠️ "Nem ter acesso" (leitura provisória do orquestrador): quem ainda tem o
-- grupo na lista vê só o nome, "Grupo excluído por X em data" e o botão de
-- apagar — nada de mensagens, mídia nem membros. Se o dono preferir o
-- histórico SÓ PARA LEITURA (como no WhatsApp), a troca é pequena e mora em
-- dois lugares: fn_chat_participa (aceitar quem tem excluida_na_lista para
-- LER — as portas de escrita exigem saiu_em nulo por conta própria) e a tela
-- (PainelGrupoExcluido → o painel normal em modo só leitura).
-- ============================================================================

set local lock_timeout = '5s';

-- ----------------------------------------------------------------------------
-- 1 · As colunas (pequenas; nascem nulas/falsas — nenhuma linha é reescrita)
-- ----------------------------------------------------------------------------
alter table public.plt_chat_conversas
  add column if not exists excluida_por uuid references public.plt_usuarios (id) on delete set null;
create index if not exists plt_chat_conversas_excluida_por_idx
  on public.plt_chat_conversas (excluida_por) where excluida_por is not null;

comment on column public.plt_chat_conversas.arquivada_em is
  'SESSAO-65 · ↩️ SESSAO-68 (sem uso) · ↩️ SESSAO-71: quando o grupo/canal foi EXCLUÍDO por quem criou. Marcado: ninguém participa, ninguém entra, nenhuma mensagem nova; cada um que estava vê "Grupo excluído" até apagar da lista.';
comment on column public.plt_chat_conversas.excluida_por is
  'SESSAO-71: quem excluiu o grupo/canal (só quem criou exclui).';

alter table public.plt_chat_participantes
  add column if not exists excluida_na_lista boolean not null default false;
comment on column public.plt_chat_participantes.excluida_na_lista is
  'SESSAO-71: a pessoa estava no grupo quando ele foi excluído e ainda o tem na lista (vê "Grupo excluído"). Vira falso quando ela apaga da lista. Fora da API (só pelas portas).';
-- a lista de cada um procura os excluídos que ainda tem (poucos, parcial)
create index if not exists plt_chat_participantes_excluida_na_lista_idx
  on public.plt_chat_participantes (usuario_id, conversa_id) where excluida_na_lista;
-- o "vazio" procura, por conversa, quem ainda participa ou tem na lista: a chave
-- (conversa, pessoa) já serve — grupo tem poucas pessoas (sem índice a mais)

-- ----------------------------------------------------------------------------
-- 2 · As regras
-- ----------------------------------------------------------------------------

-- Participa? (recriada da vigente, 20260927180000) — + a leitura do grupo
-- vazio pelo super admin, que só vale DENTRO das portas de leitura dele (a
-- marca de transação plt.chat_vazia_leitura só é ligada por elas, depois de
-- conferir quem é e que o grupo está vazio; o navegador não liga marca).
create or replace function plt_privado.fn_chat_participa(p_conversa_id bigint)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
      from public.plt_chat_participantes p
     where p.conversa_id = p_conversa_id
       and p.usuario_id = plt_privado.fn_usuario_atual()
       and p.saiu_em is null
  ) or coalesce(current_setting('plt.chat_vazia_leitura', true), '') = p_conversa_id::text;
$$;

-- O grupo/canal está VAZIO? Ninguém participa e ninguém o tem na lista.
-- O "Avisos gerais" (o canal padrão) nunca conta.
create or replace function plt_privado.fn_chat_vazia(p_conversa_id bigint)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select coalesce((
    select c.tipo in ('canal', 'avisos')
           and c.id is distinct from plt_privado.fn_chat_avisos_id()
           and not exists (select 1 from public.plt_chat_participantes x
                            where x.conversa_id = c.id and (x.saiu_em is null or x.excluida_na_lista))
      from public.plt_chat_conversas c where c.id = p_conversa_id), false);
$$;

-- Pode excluir? Só quem criou, grupo ou canal de avisos ainda não excluído,
-- participando, e nunca o canal obrigatório (nem o Avisos gerais).
create or replace function plt_privado.fn_chat_pode_excluir(p_conversa_id bigint, p_usuario uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select coalesce((
    select c.tipo in ('canal', 'avisos')
           and c.criada_por = p_usuario
           and c.arquivada_em is null
           and not plt_privado.fn_chat_obrigatorio(c.id)
           and exists (select 1 from public.plt_chat_participantes p
                        where p.conversa_id = c.id and p.usuario_id = p_usuario and p.saiu_em is null)
      from public.plt_chat_conversas c where c.id = p_conversa_id), false);
$$;

-- Nenhuma mensagem nova entra numa conversa excluída (vale para qualquer
-- caminho: porta, maquinaria, chave de serviço — M-14).
create or replace function plt_privado.fn_chat_mensagem_em_excluida()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if exists (select 1 from public.plt_chat_conversas c where c.id = new.conversa_id and c.arquivada_em is not null) then
    raise exception 'Este grupo foi excluído — ninguém mais manda mensagens nele.' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;
drop trigger if exists plt_chat_mensagens_em_excluida on public.plt_chat_mensagens;
create trigger plt_chat_mensagens_em_excluida
  before insert on public.plt_chat_mensagens
  for each row execute function plt_privado.fn_chat_mensagem_em_excluida();

-- Põe (ou devolve) uma pessoa numa conversa (recriada da vigente,
-- 20261202100000): + grupo excluído não recebe ninguém.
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
  v_ult   bigint;
  v_papel text := p_papel;
begin
  -- SESSAO-71: grupo excluído não recebe ninguém (nem pelo explorar, nem pelo
  -- público do canal, nem por quem administra) — a guarda única de "entrar"
  if exists (select 1 from public.plt_chat_conversas c where c.id = p_conversa_id and c.arquivada_em is not null) then
    return false;
  end if;
  if exists (select 1 from public.plt_chat_participantes x
              where x.conversa_id = p_conversa_id and x.usuario_id = p_usuario and x.saiu_em is null) then
    return false;
  end if;
  if exists (select 1 from public.plt_chat_conversas c
              where c.id = p_conversa_id and c.tipo = 'canal' and c.criada_por = p_usuario) then
    v_papel := 'administrador';
  end if;
  select coalesce(max(m.id), 0) into v_ult from public.plt_chat_mensagens m where m.conversa_id = p_conversa_id;
  perform set_config('plt.chat_publico', 'on', true);
  insert into public.plt_chat_participantes (conversa_id, usuario_id, papel, ultima_lida_id)
  values (p_conversa_id, p_usuario, v_papel, v_ult)
  on conflict (conversa_id, usuario_id)
  do update set saiu_em = null, entrou_em = now(), papel = excluded.papel,
                ultima_lida_id = greatest(public.plt_chat_participantes.ultima_lida_id, excluded.ultima_lida_id),
                arquivada_ate = null, fixada_em = null, silenciada_ate = null, marcada_nao_lida = false;
  perform set_config('plt.chat_publico', '', true);
  perform plt_privado.fn_chat_sinal(p_usuario, 'entrou', jsonb_build_object('conversa_id', p_conversa_id));
  return true;
end;
$$;

-- Criar canal de avisos (recriada da vigente, 20261201131000): + criada_por.
create or replace function public.plt_fn_chat_criar_canal_avisos(
  p_nome        text,
  p_descricao   text     default null,
  p_setores     bigint[] default null,
  p_obrigatorio boolean  default false,
  p_escritores  uuid[]   default '{}'
)
returns bigint
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu      uuid := plt_privado.fn_usuario_atual();
  v_nome    text := btrim(coalesce(p_nome, ''));
  v_desc    text := nullif(btrim(coalesce(p_descricao, '')), '');
  v_setores bigint[];
  v_id      bigint;
  v_u       uuid;
begin
  if v_eu is null or not plt_privado.fn_eh_admin() then
    raise exception 'Canal de avisos é criado só pelo administrador.' using errcode = 'insufficient_privilege';
  end if;
  if char_length(v_nome) not between 1 and 60 then
    raise exception 'Dê um nome ao canal (até 60 caracteres).' using errcode = 'check_violation';
  end if;
  if char_length(coalesce(v_desc, '')) > 500 then
    raise exception 'A descrição tem no máximo 500 caracteres.' using errcode = 'check_violation';
  end if;
  if p_setores is not null then
    select array_agg(distinct s.id order by s.id) into v_setores
      from unnest(p_setores) x(id) join public.plt_setores s on s.id = x.id and s.ativo;
    if coalesce(cardinality(v_setores), 0) = 0 then
      raise exception 'Escolha pelo menos um setor (ou a empresa toda).' using errcode = 'check_violation';
    end if;
  end if;
  if coalesce(array_length(p_escritores, 1), 0) > 50 then
    raise exception 'Escolha no máximo 50 pessoas para publicar.' using errcode = 'check_violation';
  end if;

  -- SESSAO-71: quem criou o canal fica guardado (é quem pode excluí-lo)
  insert into public.plt_chat_conversas (tipo, nome, descricao, publico_setores, obrigatorio, criada_por)
  values ('avisos', v_nome, v_desc, v_setores, coalesce(p_obrigatorio, false), v_eu)
  returning id into v_id;

  insert into public.plt_chat_participantes (conversa_id, usuario_id, papel)
  values (v_id, v_eu, 'administrador');
  perform plt_privado.fn_chat_sinal(v_eu, 'entrou', jsonb_build_object('conversa_id', v_id));

  for v_u in select u.id from public.plt_usuarios u where u.ativo and u.id <> v_eu loop
    if plt_privado.fn_chat_no_publico(v_id, v_u) then
      perform plt_privado.fn_chat_por_na_conversa(v_id, v_u, 'membro');
    end if;
  end loop;
  for v_u in
    select distinct u.id from unnest(coalesce(p_escritores, '{}'::uuid[])) x(id)
      join public.plt_usuarios u on u.id = x.id and u.ativo
     where u.id <> v_eu
  loop
    perform plt_privado.fn_chat_por_na_conversa(v_id, v_u, 'escritor');
    update public.plt_chat_participantes p set papel = 'escritor'
     where p.conversa_id = v_id and p.usuario_id = v_u;
  end loop;

  perform plt_privado.fn_chat_sistema(v_id, v_eu, 'criou', jsonb_build_object('nome', v_nome));
  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
  values (v_eu, 'chat_canal_avisos_criado',
          jsonb_build_object('conversa_id', v_id, 'setores', to_jsonb(v_setores), 'obrigatorio', coalesce(p_obrigatorio, false)));
  return v_id;
end;
$$;

-- ----------------------------------------------------------------------------
-- 3 · As portas
-- ----------------------------------------------------------------------------

-- Excluir o grupo/canal (só quem criou — conferido AQUI, não só na tela).
-- Na mesma transação: a chamada aberta encerra; a marca; todos saem e ficam
-- com o grupo na lista; os avisos ao vivo (cada pessoa e a conversa aberta);
-- a trilha (sem conteúdo de mensagem).
create or replace function public.plt_fn_chat_excluir_grupo(p_conversa_id bigint)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu      uuid := plt_privado.fn_usuario_atual();
  v_c       public.plt_chat_conversas%rowtype;
  v_agora   timestamptz := now();
  v_pessoas uuid[];
  v_chamada bigint;
  v_nome    text;
  v_u       uuid;
begin
  if v_eu is null then
    raise exception 'Sessão sem cadastro ativo na plataforma.' using errcode = 'insufficient_privilege';
  end if;
  select * into v_c from public.plt_chat_conversas c where c.id = p_conversa_id for update;
  if v_c.id is null or not plt_privado.fn_chat_participa(p_conversa_id) then
    raise exception 'Você não participa desta conversa.' using errcode = 'insufficient_privilege';
  end if;
  if v_c.arquivada_em is not null then
    raise exception 'Este grupo já foi excluído.' using errcode = 'check_violation';
  end if;
  if v_c.tipo not in ('canal', 'avisos') then
    raise exception 'Conversa particular não se exclui — dá para arquivar.' using errcode = 'check_violation';
  end if;
  if plt_privado.fn_chat_obrigatorio(p_conversa_id) then
    raise exception 'Este canal é obrigatório da empresa: ele não se exclui.' using errcode = 'check_violation';
  end if;
  if v_c.criada_por is distinct from v_eu then
    raise exception 'Só quem criou o grupo pode excluí-lo.' using errcode = 'insufficient_privilege';
  end if;

  -- a chamada aberta no grupo acaba (quem tocava perdeu; quem estava, saiu)
  for v_chamada in
    select ch.id from public.plt_chat_chamadas ch
     where ch.conversa_id = p_conversa_id and ch.situacao in ('tocando', 'em_andamento')
  loop
    perform plt_privado.fn_chat_chamada_fechar(v_chamada, 'cancelada');
  end loop;

  update public.plt_chat_conversas c
     set arquivada_em = v_agora, excluida_por = v_eu
   where c.id = p_conversa_id;

  perform set_config('plt.chat_publico', 'on', true);
  with sairam as (
    update public.plt_chat_participantes x
       set saiu_em = v_agora, fixada_em = null, excluida_na_lista = true
     where x.conversa_id = p_conversa_id and x.saiu_em is null
    returning x.usuario_id
  )
  select coalesce(array_agg(s.usuario_id), '{}') into v_pessoas from sairam s;
  perform set_config('plt.chat_publico', '', true);

  -- ao vivo, carga mínima: cada pessoa troca a linha da lista na hora; quem
  -- está com a conversa aberta vê a contagem zerar
  select u.nome into v_nome from public.plt_usuarios u where u.id = v_eu;
  foreach v_u in array v_pessoas loop
    perform plt_privado.fn_chat_sinal(v_u, 'conversa_alterada',
      jsonb_build_object('conversa_id', p_conversa_id, 'excluida_em', v_agora, 'excluida_por_nome', v_nome));
  end loop;
  perform plt_privado.fn_chat_sinal_conversa(p_conversa_id, 'membros',
    jsonb_build_object('conversa_id', p_conversa_id, 'membros', 0));

  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
  values (v_eu, 'chat_grupo_excluido',
          jsonb_build_object('conversa_id', p_conversa_id, 'tipo', v_c.tipo, 'pessoas', cardinality(v_pessoas)));

  return jsonb_build_object('conversa_id', p_conversa_id, 'excluida_em', v_agora, 'excluida_por_nome', v_nome,
                            'pessoas', cardinality(v_pessoas));
end;
$$;

comment on function public.plt_fn_chat_excluir_grupo(bigint) is
  'SESSAO-71 (o dono, 03/12): exclui o grupo/canal — só quem criou, nunca o canal obrigatório. Encerra a chamada aberta, marca (arquivada_em = excluída em, excluida_por), tira todos (cada um fica com o grupo na lista), avisa ao vivo e grava a trilha chat_grupo_excluido (sem conteúdo).';

-- Apagar o grupo excluído da MINHA lista (sem volta pela tela). O último a
-- apagar deixa o grupo vazio (só o super admin o vê, na pasta à parte).
create or replace function public.plt_fn_chat_apagar_da_lista(p_conversa_id bigint)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu uuid := plt_privado.fn_usuario_atual();
  v_n  integer;
begin
  if v_eu is null then
    raise exception 'Sessão sem cadastro ativo na plataforma.' using errcode = 'insufficient_privilege';
  end if;
  update public.plt_chat_participantes x
     set excluida_na_lista = false
   where x.conversa_id = p_conversa_id and x.usuario_id = v_eu and x.excluida_na_lista;
  get diagnostics v_n = row_count;
  if v_n = 0 then
    raise exception 'Este grupo não está mais na sua lista.' using errcode = 'no_data_found';
  end if;
  -- as outras abas da pessoa tiram a linha (o mesmo sinal de "saiu")
  perform plt_privado.fn_chat_sinal(v_eu, 'saiu', jsonb_build_object('conversa_id', p_conversa_id));
  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
  values (v_eu, 'chat_grupo_apagado_da_lista',
          jsonb_build_object('conversa_id', p_conversa_id, 'vazio', plt_privado.fn_chat_vazia(p_conversa_id)));
end;
$$;

comment on function public.plt_fn_chat_apagar_da_lista(bigint) is
  'SESSAO-71: a pessoa apaga o grupo EXCLUÍDO da própria lista (só o que ela tinha). Trilha chat_grupo_apagado_da_lista (diz se o grupo ficou vazio).';

-- Dados do grupo/canal (recriada da vigente, 20261202100000): + pode_excluir;
-- "criador" vale também para o canal de avisos.
create or replace function public.plt_fn_chat_dados_conversa(p_conversa_id bigint)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu uuid := plt_privado.fn_usuario_atual();
  v_c  public.plt_chat_conversas%rowtype;
  v_p  public.plt_chat_participantes%rowtype;
begin
  if v_eu is null or not plt_privado.fn_chat_participa(p_conversa_id) then
    raise exception 'Você não participa desta conversa.' using errcode = 'insufficient_privilege';
  end if;
  select * into v_c from public.plt_chat_conversas c where c.id = p_conversa_id;
  select * into v_p from public.plt_chat_participantes p where p.conversa_id = p_conversa_id and p.usuario_id = v_eu;
  return jsonb_build_object(
    'conversa_id', v_c.id, 'tipo', v_c.tipo, 'nome', v_c.nome, 'descricao', v_c.descricao,
    'foto_caminho', v_c.foto_caminho, 'visibilidade', v_c.visibilidade,
    'so_admins_enviam', v_c.so_admins_enviam, 'so_admins_editam', v_c.so_admins_editam,
    'chamadas', v_c.chamadas,
    'criada_por', case when v_c.tipo = 'canal' then v_c.criada_por end,
    'obrigatorio', plt_privado.fn_chat_obrigatorio(v_c.id),
    'padrao', v_c.tipo = 'avisos' and v_c.id = plt_privado.fn_chat_avisos_id(),
    'criada_em', v_c.criada_em,
    'membros', (select count(*)::int from public.plt_chat_participantes x
                 where x.conversa_id = v_c.id and x.saiu_em is null),
    'administradores', (select count(*)::int from public.plt_chat_participantes x
                         where x.conversa_id = v_c.id and x.saiu_em is null and x.papel = 'administrador'),
    'membros_pagina', coalesce((select jsonb_agg(to_jsonb(x) order by x.ordem, x.nome, x.usuario_id)
                                  from public.plt_fn_chat_membros_v2(p_conversa_id) x), '[]'::jsonb),
    'publico_setores', case when v_c.tipo = 'avisos' then coalesce((
        select jsonb_agg(jsonb_build_object('id', s.id, 'nome', s.nome) order by s.ordem, s.nome)
          from public.plt_setores s where s.id = any (v_c.publico_setores)), '[]'::jsonb) end,
    'eu', jsonb_build_object(
      'papel', v_p.papel,
      'criador', v_c.tipo in ('canal', 'avisos') and v_c.criada_por = v_eu,
      -- SESSAO-71: excluir o grupo/canal — só quem criou; nunca o canal obrigatório
      'pode_excluir', plt_privado.fn_chat_pode_excluir(v_c.id, v_eu),
      'administra', plt_privado.fn_chat_administra(v_c.id, v_eu),
      'pode_editar', plt_privado.fn_chat_pode_editar_dados(v_c.id, v_eu),
      'pode_escrever', plt_privado.fn_chat_pode_escrever(v_c.id, v_eu),
      'pode_ligar', plt_privado.fn_chat_pode_ligar(v_c.id, v_eu),
      'pode_sair', v_c.tipo = 'canal' or (v_c.tipo = 'avisos' and not plt_privado.fn_chat_obrigatorio(v_c.id)),
      'admin_plataforma', plt_privado.fn_eh_admin()));
end;
$$;

-- A lista de conversas (recriada da vigente, 20261202100000 — forma nova:
-- + excluida_em, excluida_por_nome, so_leitura; + o filtro "excluidos").
drop function if exists public.plt_fn_chat_conversas_v2(text, text, timestamptz, bigint, integer, bigint);
create function public.plt_fn_chat_conversas_v2(
  p_filtro      text        default 'todas',
  p_busca       text        default null,
  p_antes_em    timestamptz default null,
  p_antes_id    bigint      default null,
  p_limite      integer     default 7,
  p_conversa_id bigint      default null
)
returns table (
  conversa_id          bigint,
  tipo                 text,
  titulo               text,
  foto_caminho         text,
  outro_id             uuid,
  outro_ativo          boolean,
  papel                text,
  pode_escrever        boolean,
  administra           boolean,
  membros              integer,
  atividade_em         timestamptz,
  ultima_id            bigint,
  ultima_previa        text,
  ultima_autor_id      uuid,
  ultima_autor_nome    text,
  ultima_tipo          text,
  ultima_previa_dados  jsonb,
  ultima_apagada       boolean,
  ultima_lida_id       bigint,
  nao_lidas            integer,
  mencoes_nao_lidas    integer,
  fixada_em            timestamptz,
  arquivada            boolean,
  silenciada_ate       timestamptz,
  marcada_nao_lida     boolean,
  total_nao_lidas      integer,
  arquivadas           integer,
  so_admins_enviam     boolean,
  obrigatorio          boolean,
  arquivadas_nao_lidas integer,
  chamadas             text,
  pode_ligar           boolean,
  excluida_em          timestamptz,
  excluida_por_nome    text,
  so_leitura           boolean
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
  v_lim      integer := least(greatest(coalesce(p_limite, 7), 1), 7);
  v_primeira boolean := p_antes_em is null and p_conversa_id is null;
  v_padrao   bigint := plt_privado.fn_chat_avisos_id();
  -- SESSAO-71: a pasta "Grupos excluídos" (os vazios) é só do super admin
  v_super    boolean := plt_privado.fn_eh_super_admin();
begin
  if v_eu is null then
    raise exception 'Sessão sem cadastro ativo na plataforma.' using errcode = 'insufficient_privilege';
  end if;
  if v_filtro not in ('todas', 'nao_lidas', 'grupos', 'canais', 'particulares', 'mencoes', 'arquivadas', 'excluidos') then
    raise exception 'Filtro desconhecido.' using errcode = 'check_violation';
  end if;
  if v_filtro = 'excluidos' and not v_super then
    raise exception 'Só o super administrador vê os grupos excluídos.' using errcode = 'insufficient_privilege';
  end if;

  return query
  with minhas as (
    -- SESSAO-71: + o grupo EXCLUÍDO que a pessoa ainda tem na lista (saiu na
    -- exclusão e não apagou): sem mensagem, sem contagem, sem foto
    select c.id, c.tipo, c.nome, c.criada_em, p.papel,
           case when c.arquivada_em is null then p.ultima_lida_id else 9223372036854775807 end as ultima_lida_id,
           p.fixada_em, p.arquivada_ate, p.silenciada_ate, p.marcada_nao_lida and c.arquivada_em is null as marcada_nao_lida,
           case when c.arquivada_em is null then c.foto_caminho end as c_foto, c.so_admins_enviam as c_so_admins,
           c.obrigatorio as c_obrig, c.chamadas as c_chamadas,
           c.arquivada_em as c_excluida, c.excluida_por as c_excluida_por, false as vazia,
           null::timestamptz as v_quando
      from public.plt_chat_participantes p
      join public.plt_chat_conversas c on c.id = p.conversa_id
     where p.usuario_id = v_eu
       and (p.saiu_em is null or p.excluida_na_lista)
       and v_filtro <> 'excluidos'
       and (p_conversa_id is null or c.id = p_conversa_id)
    union all
    -- SESSAO-71: os grupos VAZIOS (ninguém participa e ninguém tem na lista) —
    -- só o super admin, só na pasta "Grupos excluídos" (ou abrindo um deles)
    -- A ordem da pasta é QUANDO ficou vazio (a exclusão ou a última saída) e a
    -- página (7, cursor) é cortada AQUI, antes de ler a última mensagem de cada um.
    (select c.id, c.tipo, c.nome, c.criada_em, null::text, 9223372036854775807::bigint,
            null::timestamptz, null::bigint, null::timestamptz, false,
            null::text, c.so_admins_enviam, c.obrigatorio, c.chamadas,
            c.arquivada_em, c.excluida_por, true,
            coalesce(c.arquivada_em, z.ultima_saida, c.criada_em)
       from public.plt_chat_conversas c
       cross join lateral (
         select bool_or(x.saiu_em is null or x.excluida_na_lista) as alguem, max(x.saiu_em) as ultima_saida
           from public.plt_chat_participantes x
          where x.conversa_id = c.id
       ) z
      where v_super
        and (v_filtro = 'excluidos' or p_conversa_id is not null)
        and (p_conversa_id is null or c.id = p_conversa_id)
        and c.tipo in ('canal', 'avisos')
        and c.id is distinct from v_padrao
        and not coalesce(z.alguem, false)
        and (p_antes_em is null
             or (coalesce(c.arquivada_em, z.ultima_saida, c.criada_em), c.id) < (p_antes_em, coalesce(p_antes_id, 0)))
      order by coalesce(c.arquivada_em, z.ultima_saida, c.criada_em) desc, c.id desc
      limit v_lim)
  ), base as (
    select mi.*, u.id as u_id, u.texto as u_texto, u.autor_id as u_autor, u.tipo as u_tipo,
           u.dados as u_dados, u.apagada_em as u_apagada,
           -- SESSAO-71: o excluído (na lista de quem participava) fica na hora da exclusão
           case when mi.vazia then mi.v_quando
                when mi.c_excluida is not null then mi.c_excluida
                else coalesce(u.criada_em, mi.criada_em) end as atividade,
           o.id as o_id, o.nome as o_nome, o.foto_caminho as o_foto, o.ativo as o_ativo,
           coalesce(mi.silenciada_ate > now(), false) as silenciada,
           -- SESSAO-68: arquivada é arquivada (a mensagem nova não tira da pasta)
           (mi.arquivada_ate is not null) as arquivada_ef
      from minhas mi
      left join lateral (
        select m.id, m.texto, m.autor_id, m.tipo, m.dados, m.apagada_em, m.criada_em
          from public.plt_chat_mensagens m
         where m.conversa_id = mi.id
           and (mi.c_excluida is null or mi.vazia)
         order by m.id desc
         limit 1
      ) u on true
      left join lateral (
        select x.id, x.nome, x.foto_caminho, x.ativo
          from public.plt_chat_participantes y
          join public.plt_usuarios x on x.id = y.usuario_id
         where mi.tipo = 'particular'
           and v_busca is not null
           and y.conversa_id = mi.id
           and y.usuario_id <> v_eu
         limit 1
      ) o on true
     where mi.tipo <> 'particular' or u.id is not null or p_conversa_id is not null or mi.fixada_em is not null
  ), contadas as (
    select b.*,
           case when b.tipo = 'particular' then b.o_nome else b.nome end as tit,
           n.qtd as nl,
           mm.qtd as mn,
           ((b.silenciada or v_filtro = 'mencoes') and n.qtd > 0) as mn_contado
      from base b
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
    -- o contador (badge) não soma as arquivadas; a pasta diz quantas têm não lida
    select coalesce(sum(case when k.arquivada_ef then 0
                             when k.silenciada then coalesce(k.mn, 0) else k.nl end), 0)::int
             + count(*) filter (where k.marcada_nao_lida and k.nl = 0 and not k.silenciada and not k.arquivada_ef)::int as total,
           count(*) filter (where k.arquivada_ef)::int as arq,
           count(*) filter (where k.arquivada_ef and (k.nl > 0 or k.marcada_nao_lida))::int as arq_nl
      from contadas k
     where v_primeira
  ), filtradas as (
    select k.*,
           row_number() over (partition by k.fixada_em is null order by k.atividade desc, k.id desc) as rn
      from contadas k
     where (p_conversa_id is not null
            or case
                 when v_filtro = 'excluidos' then k.vazia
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
         case when f.tipo = 'particular' then op.foto_caminho else f.c_foto end,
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
         case when v_primeira then (select t.arq from totais t) end,
         f.c_so_admins,
         f.tipo = 'avisos' and (f.c_obrig or f.id = v_padrao),
         case when v_primeira then (select t.arq_nl from totais t) end,
         f.c_chamadas,
         plt_privado.fn_chat_pode_ligar(f.id, v_eu),
         f.c_excluida,
         case when f.c_excluida is not null then coalesce(ux.nome, 'Conta excluída') end,
         f.vazia
    from filtradas f
    left join public.plt_usuarios ux on ux.id = f.c_excluida_por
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
  'Chat 2.0: a lista de conversas — as fixadas (até 5, ordem de fixação) na 1ª página + a página (cursor atividade+id), filtros, busca pelo nome; a 1ª página traz o total do badge e as arquivadas. ↩️ SESSAO-68 (o dono, 02/12): 7 por página e nunca mais que 7; arquivada é arquivada (fica na pasta, fora do contador; arquivadas_nao_lidas para a pasta); + chamadas do grupo e pode_ligar. ↩️ SESSAO-71 (o dono, 03/12): o grupo excluído fica na lista de quem participava (sem mensagem nem contagem: excluida_em, excluida_por_nome) até a pessoa apagar; filtro "excluidos" = os grupos vazios, só do super admin (so_leitura).';
revoke all on function public.plt_fn_chat_conversas_v2(text, text, timestamptz, bigint, integer, bigint) from public, anon;
grant execute on function public.plt_fn_chat_conversas_v2(text, text, timestamptz, bigint, integer, bigint) to authenticated;


-- O armário (recriada da vigente, 20261201110000): + o super admin lê os
-- arquivos de um grupo vazio. Usada na regra de storage.objects — o grant
-- para authenticated continua (E-391: a varredura confere).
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
  if exists (
    select 1
      from public.plt_chat_arquivos a
      join public.plt_chat_participantes p
        on p.conversa_id = a.conversa_id and p.usuario_id = v_eu and p.saiu_em is null
     where a.caminho = p_caminho) then
    return true;
  end if;
  -- SESSAO-71: o super admin lê (só lê) os arquivos de um grupo VAZIO
  return plt_privado.fn_eh_super_admin()
     and exists (select 1 from public.plt_chat_arquivos a
                  where a.caminho = p_caminho and plt_privado.fn_chat_vazia(a.conversa_id));
end;
$$;

-- ----------------------------------------------------------------------------
-- 4 · A leitura do super admin (só os vazios; cada abertura na trilha)
-- ----------------------------------------------------------------------------

-- Confere e liga a leitura de UM grupo vazio até o fim da transação.
create or replace function plt_privado.fn_chat_vazia_abrir_leitura(p_conversa_id bigint)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if plt_privado.fn_usuario_atual() is null or not plt_privado.fn_eh_super_admin() then
    raise exception 'Só o super administrador vê os grupos excluídos.' using errcode = 'insufficient_privilege';
  end if;
  if not plt_privado.fn_chat_vazia(p_conversa_id) then
    raise exception 'Este grupo não está vazio — só quem participa o vê.' using errcode = 'insufficient_privilege';
  end if;
  perform set_config('plt.chat_vazia_leitura', p_conversa_id::text, true);
end;
$$;

-- As mensagens do grupo vazio, 10 por vez (a mesma porta de sempre por
-- baixo — a versão viva, seja qual for). A 1ª página grava a abertura na
-- trilha (sem conteúdo).
create or replace function public.plt_fn_chat_vazia_mensagens(
  p_conversa_id bigint,
  p_antes_id    bigint  default null,
  p_limite      integer default 10
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_out jsonb;
begin
  perform plt_privado.fn_chat_vazia_abrir_leitura(p_conversa_id);
  v_out := public.plt_fn_chat_mensagens_v2(p_conversa_id, p_antes_id, p_limite, null);
  perform set_config('plt.chat_vazia_leitura', '', true);
  if p_antes_id is null then
    insert into public.plt_logs_atividade (usuario_id, acao, contexto)
    values (plt_privado.fn_usuario_atual(), 'chat_grupo_vazio_aberto', jsonb_build_object('conversa_id', p_conversa_id));
  end if;
  return v_out;
end;
$$;

-- A mídia, os documentos e os links do grupo vazio (a porta de sempre por baixo).
create or replace function public.plt_fn_chat_vazia_midia(
  p_conversa_id  bigint,
  p_aba          text     default 'midia',
  p_antes_id     bigint   default null,
  p_antes_ordem  smallint default null,
  p_limite       integer  default 30
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_out jsonb;
begin
  perform plt_privado.fn_chat_vazia_abrir_leitura(p_conversa_id);
  v_out := public.plt_fn_chat_midia(p_conversa_id, p_aba, p_antes_id, p_antes_ordem, p_limite);
  perform set_config('plt.chat_vazia_leitura', '', true);
  return v_out;
end;
$$;

-- Quem excluiu e quando, quem criou e quem eram os membros (os que estavam
-- na exclusão; num grupo em que todos saíram, os últimos a sair) — até 50.
create or replace function public.plt_fn_chat_vazia_dados(p_conversa_id bigint)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_c public.plt_chat_conversas%rowtype;
begin
  if plt_privado.fn_usuario_atual() is null or not plt_privado.fn_eh_super_admin() then
    raise exception 'Só o super administrador vê os grupos excluídos.' using errcode = 'insufficient_privilege';
  end if;
  if not plt_privado.fn_chat_vazia(p_conversa_id) then
    raise exception 'Este grupo não está vazio — só quem participa o vê.' using errcode = 'insufficient_privilege';
  end if;
  select * into v_c from public.plt_chat_conversas c where c.id = p_conversa_id;
  return jsonb_build_object(
    'conversa_id', v_c.id, 'tipo', v_c.tipo, 'nome', v_c.nome, 'descricao', v_c.descricao,
    'criada_em', v_c.criada_em,
    'criada_por_nome', (select u.nome from public.plt_usuarios u where u.id = v_c.criada_por),
    'excluida_em', v_c.arquivada_em,
    'excluida_por_nome', (select u.nome from public.plt_usuarios u where u.id = v_c.excluida_por),
    'membros_total', (select count(*)::int from public.plt_chat_participantes x
                       where x.conversa_id = v_c.id
                         and (v_c.arquivada_em is null or x.saiu_em = v_c.arquivada_em)),
    'membros', coalesce((
      select jsonb_agg(jsonb_build_object('usuario_id', m.usuario_id, 'nome', m.nome, 'papel', m.papel,
                                          'saiu_em', m.saiu_em) order by m.saiu_em desc, m.nome)
        from (select x.usuario_id, coalesce(u.nome, 'Conta excluída') as nome, x.papel, x.saiu_em
                from public.plt_chat_participantes x
                left join public.plt_usuarios u on u.id = x.usuario_id
               where x.conversa_id = v_c.id
                 and (v_c.arquivada_em is null or x.saiu_em = v_c.arquivada_em)
               order by x.saiu_em desc, u.nome
               limit 50) m), '[]'::jsonb));
end;
$$;

comment on function public.plt_fn_chat_vazia_mensagens(bigint, bigint, integer) is
  'SESSAO-71: o super admin lê (só lê) as mensagens de um grupo VAZIO, 10 por vez; a 1ª página grava chat_grupo_vazio_aberto na trilha (sem conteúdo).';
comment on function public.plt_fn_chat_vazia_midia(bigint, text, bigint, smallint, integer) is
  'SESSAO-71: o super admin vê (só vê) a mídia, os documentos e os links de um grupo VAZIO.';
comment on function public.plt_fn_chat_vazia_dados(bigint) is
  'SESSAO-71: num grupo VAZIO, para o super admin: quem criou, quem excluiu e quando, e quem eram os membros (até 50).';

-- ----------------------------------------------------------------------------
-- 5 · Permissões (E-391: toda função de regra com execute para authenticated)
-- ----------------------------------------------------------------------------
revoke all on function plt_privado.fn_chat_participa(bigint) from public, anon;
grant execute on function plt_privado.fn_chat_participa(bigint) to authenticated;
revoke all on function plt_privado.fn_chat_vazia(bigint) from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_pode_excluir(bigint, uuid) from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_mensagem_em_excluida() from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_vazia_abrir_leitura(bigint) from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_por_na_conversa(bigint, uuid, text) from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_pode_ler_arquivo(text) from public, anon;
grant execute on function plt_privado.fn_chat_pode_ler_arquivo(text) to authenticated;

revoke all on function public.plt_fn_chat_excluir_grupo(bigint) from public, anon;
grant execute on function public.plt_fn_chat_excluir_grupo(bigint) to authenticated;
revoke all on function public.plt_fn_chat_apagar_da_lista(bigint) from public, anon;
grant execute on function public.plt_fn_chat_apagar_da_lista(bigint) to authenticated;
revoke all on function public.plt_fn_chat_vazia_mensagens(bigint, bigint, integer) from public, anon;
grant execute on function public.plt_fn_chat_vazia_mensagens(bigint, bigint, integer) to authenticated;
revoke all on function public.plt_fn_chat_vazia_midia(bigint, text, bigint, smallint, integer) from public, anon;
grant execute on function public.plt_fn_chat_vazia_midia(bigint, text, bigint, smallint, integer) to authenticated;
revoke all on function public.plt_fn_chat_vazia_dados(bigint) from public, anon;
grant execute on function public.plt_fn_chat_vazia_dados(bigint) to authenticated;
revoke all on function public.plt_fn_chat_criar_canal_avisos(text, text, bigint[], boolean, uuid[]) from public, anon;
grant execute on function public.plt_fn_chat_criar_canal_avisos(text, text, bigint[], boolean, uuid[]) to authenticated;
revoke all on function public.plt_fn_chat_dados_conversa(bigint) from public, anon;
grant execute on function public.plt_fn_chat_dados_conversa(bigint) to authenticated;

notify pgrst, 'reload schema';

-- fim da SESSAO-71
