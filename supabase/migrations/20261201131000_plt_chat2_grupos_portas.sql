-- ============================================================================
-- SESSAO-65 · Chat 2.0 · Grupos, canais de avisos e enquetes — 2/2: as portas
--
--   grupos:  plt_fn_chat_criar_grupo, plt_fn_chat_editar_conversa,
--            plt_fn_chat_dados_conversa, plt_fn_chat_membros_v2,
--            plt_fn_chat_adicionar_membros / plt_fn_chat_remover_membro
--            (recriadas, mesma forma), plt_fn_chat_definir_papel,
--            plt_fn_chat_sair, plt_fn_chat_explorar, plt_fn_chat_entrar,
--            plt_fn_chat_arquivar_conversa, plt_fn_chat_favoritas_conversa
--   canais:  plt_fn_chat_criar_canal_avisos, plt_fn_chat_ciente,
--            plt_fn_chat_ciencias, plt_fn_chat_lembrar_ciencia
--   enquete: plt_fn_chat_votar, plt_fn_chat_encerrar_enquete, plt_fn_chat_votos
--   config:  plt_fn_chat_config, plt_fn_chat_definir_config
--   da fundação (mudança mínima, anotada no reporte):
--            plt_fn_chat_enviar_v2 (+ pedir ciência; frases de grupo/canal),
--            plt_fn_chat_mensagens_v2 (+ enquete, ciência e "visto por N"),
--            plt_fn_chat_conversas_v2 (+ foto do grupo e as regras do grupo)
--   de setembro: plt_fn_chat_criar_canal e plt_fn_chat_renomear_canal ficam
--            como estão (o site de hoje segue igual; o novo usa as portas novas)
--
-- Toda leitura confere participação. Escrita de gente vai para a trilha
-- (D-40) sem conteúdo; reagir, votar e "ciente" não (gestos pessoais, como na
-- fundação — a ciência já é registro próprio).
-- ============================================================================
set local lock_timeout = '5s';

-- ----------------------------------------------------------------------------
-- Ajudantes
-- ----------------------------------------------------------------------------

-- O resultado de uma enquete: votos por opção, quantas pessoas votaram e as
-- opções que EU escolhi.
create or replace function plt_privado.fn_chat_resultado_enquete(p_mensagem_id bigint, p_qtd integer, p_eu uuid)
returns jsonb
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select jsonb_build_object(
    'contagem', coalesce((
      select jsonb_agg(coalesce(c.n, 0) order by o.i)
        from generate_series(0, greatest(coalesce(p_qtd, 0), 1) - 1) as o(i)
        left join (select v.opcao, count(*)::int as n from public.plt_chat_votos v
                    where v.mensagem_id = p_mensagem_id group by v.opcao) c on c.opcao = o.i), '[]'::jsonb),
    'votantes', (select count(distinct v.usuario_id)::int from public.plt_chat_votos v where v.mensagem_id = p_mensagem_id),
    'minhas', coalesce((select jsonb_agg(v.opcao order by v.opcao) from public.plt_chat_votos v
                         where v.mensagem_id = p_mensagem_id and v.usuario_id = p_eu), '[]'::jsonb));
$$;

-- O público de um aviso (quem deve dar ciência): participantes ativos, sem a
-- conta do tablet e sem quem publicou.
create or replace function plt_privado.fn_chat_publico_do_aviso(p_conversa_id bigint, p_autor uuid)
returns table (usuario_id uuid, nome text, foto_caminho text)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select u.id, u.nome, u.foto_caminho
    from public.plt_chat_participantes p
    join public.plt_usuarios u on u.id = p.usuario_id and u.ativo and not u.conta_tablet
   where p.conversa_id = p_conversa_id and p.saiu_em is null
     and p.usuario_id is distinct from p_autor;
$$;

-- Avisa cada participante que a permissão de escrever mudou (só gente ativa).
create or replace function plt_privado.fn_chat_avisar_permissoes(p_conversa_id bigint)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_u uuid;
begin
  for v_u in
    select p.usuario_id from public.plt_chat_participantes p
      join public.plt_usuarios u on u.id = p.usuario_id and u.ativo
     where p.conversa_id = p_conversa_id and p.saiu_em is null
  loop
    perform plt_privado.fn_chat_sinal(v_u, 'permissao',
      jsonb_build_object('conversa_id', p_conversa_id,
                         'pode_escrever', plt_privado.fn_chat_pode_escrever(p_conversa_id, v_u)));
  end loop;
end;
$$;

-- ----------------------------------------------------------------------------
-- Grupos
-- ----------------------------------------------------------------------------

-- Criar grupo (P2: quem pode, pela configuração). Quem cria administra.
create or replace function public.plt_fn_chat_criar_grupo(
  p_nome             text,
  p_membros          uuid[]  default '{}',
  p_descricao        text    default null,
  p_visibilidade     text    default 'privado',
  p_so_admins_enviam boolean default false,
  p_so_admins_editam boolean default true
)
returns bigint
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu     uuid := plt_privado.fn_usuario_atual();
  v_nome   text := btrim(coalesce(p_nome, ''));
  v_desc   text := nullif(btrim(coalesce(p_descricao, '')), '');
  v_vis    text := coalesce(nullif(btrim(p_visibilidade), ''), 'privado');
  v_id     bigint;
  v_membro uuid;
  v_postos uuid[] := '{}';
begin
  if v_eu is null or not plt_privado.fn_chat_pode_criar_grupo() then
    raise exception 'Criar grupo está liberado só para líderes e administradores. O administrador pode liberar para todos em Configurações.'
      using errcode = 'insufficient_privilege';
  end if;
  if char_length(v_nome) not between 1 and 60 then
    raise exception 'Dê um nome ao grupo (até 60 caracteres).' using errcode = 'check_violation';
  end if;
  if char_length(coalesce(v_desc, '')) > 500 then
    raise exception 'A descrição tem no máximo 500 caracteres.' using errcode = 'check_violation';
  end if;
  if v_vis not in ('privado', 'aberto') then
    raise exception 'Escolha se o grupo é privado ou aberto.' using errcode = 'check_violation';
  end if;
  if coalesce(array_length(p_membros, 1), 0) > 200 then
    raise exception 'Muitas pessoas de uma vez — adicione no máximo 200.' using errcode = 'check_violation';
  end if;

  insert into public.plt_chat_conversas (tipo, nome, descricao, visibilidade, so_admins_enviam, so_admins_editam)
  values ('canal', v_nome, v_desc, v_vis, coalesce(p_so_admins_enviam, false), coalesce(p_so_admins_editam, true))
  returning id into v_id;

  insert into public.plt_chat_participantes (conversa_id, usuario_id, papel)
  values (v_id, v_eu, 'administrador');
  perform plt_privado.fn_chat_sinal(v_eu, 'entrou', jsonb_build_object('conversa_id', v_id));

  for v_membro in
    select distinct u.id
      from unnest(coalesce(p_membros, '{}'::uuid[])) as m(id)
      join public.plt_usuarios u on u.id = m.id and u.ativo
     where u.id <> v_eu
  loop
    if plt_privado.fn_chat_por_na_conversa(v_id, v_membro, 'membro') then
      v_postos := v_postos || v_membro;
    end if;
  end loop;

  perform plt_privado.fn_chat_sistema(v_id, v_eu, 'criou',
    jsonb_build_object('nome', v_nome) || plt_privado.fn_chat_alvos(v_postos));

  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
  values (v_eu, 'chat_canal_criado',
          jsonb_build_object('conversa_id', v_id, 'membros', cardinality(v_postos), 'visibilidade', v_vis));
  return v_id;
end;
$$;


-- Mudar os dados do grupo/canal. Campos aceitos: nome, descricao,
-- foto_caminho (quem pode editar os dados); so_admins_enviam,
-- so_admins_editam, visibilidade (só quem administra o grupo); obrigatorio e
-- publico_setores (canal de avisos: só o admin da plataforma). Cada mudança
-- vira uma mensagem de sistema. Devolve os dados novos.
create or replace function public.plt_fn_chat_editar_conversa(p_conversa_id bigint, p_campos jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu      uuid := plt_privado.fn_usuario_atual();
  v_c       public.plt_chat_conversas%rowtype;
  v_novo    public.plt_chat_conversas%rowtype;
  v_chave   text;
  v_mudou   text[] := '{}';
  v_u       uuid;
  v_setores bigint[];
begin
  select * into v_c from public.plt_chat_conversas c where c.id = p_conversa_id for update;
  if not found or v_eu is null or not plt_privado.fn_chat_participa(p_conversa_id) then
    raise exception 'Você não participa desta conversa.' using errcode = 'insufficient_privilege';
  end if;
  if v_c.tipo = 'particular' then
    raise exception 'Conversa particular não tem dados para mudar.' using errcode = 'check_violation';
  end if;
  if p_campos is null or jsonb_typeof(p_campos) <> 'object' then
    raise exception 'Nada para mudar.' using errcode = 'check_violation';
  end if;
  if not plt_privado.fn_chat_pode_editar_dados(p_conversa_id, v_eu) then
    raise exception 'Só quem administra muda os dados deste grupo.' using errcode = 'insufficient_privilege';
  end if;
  v_novo := v_c;

  for v_chave in select jsonb_object_keys(p_campos) loop
    case v_chave
      when 'nome' then
        v_novo.nome := btrim(coalesce(p_campos ->> 'nome', ''));
        if char_length(v_novo.nome) not between 1 and 60 then
          raise exception 'Dê um nome (até 60 caracteres).' using errcode = 'check_violation';
        end if;
      when 'descricao' then
        v_novo.descricao := nullif(btrim(coalesce(p_campos ->> 'descricao', '')), '');
        if char_length(coalesce(v_novo.descricao, '')) > 500 then
          raise exception 'A descrição tem no máximo 500 caracteres.' using errcode = 'check_violation';
        end if;
      when 'foto_caminho' then
        v_novo.foto_caminho := nullif(p_campos ->> 'foto_caminho', '');
        if v_novo.foto_caminho is not null and split_part(v_novo.foto_caminho, '/', 1) <> p_conversa_id::text then
          raise exception 'Esta foto não é deste grupo.' using errcode = 'check_violation';
        end if;
      when 'so_admins_enviam', 'so_admins_editam', 'visibilidade' then
        if v_c.tipo <> 'canal' then
          raise exception 'Esta regra só existe nos grupos.' using errcode = 'check_violation';
        end if;
        if not plt_privado.fn_chat_administra(p_conversa_id, v_eu) then
          raise exception 'Só quem administra o grupo muda as regras dele.' using errcode = 'insufficient_privilege';
        end if;
        if v_chave = 'visibilidade' then
          v_novo.visibilidade := p_campos ->> 'visibilidade';
          if v_novo.visibilidade not in ('privado', 'aberto') then
            raise exception 'Escolha se o grupo é privado ou aberto.' using errcode = 'check_violation';
          end if;
        elsif jsonb_typeof(p_campos -> v_chave) <> 'boolean' then
          raise exception 'Regra num formato que o chat não aceita.' using errcode = 'check_violation';
        elsif v_chave = 'so_admins_enviam' then
          v_novo.so_admins_enviam := (p_campos ->> v_chave)::boolean;
        else
          v_novo.so_admins_editam := (p_campos ->> v_chave)::boolean;
        end if;
      when 'obrigatorio', 'publico_setores' then
        if v_c.tipo <> 'avisos' then
          raise exception 'Esta regra só existe nos canais de avisos.' using errcode = 'check_violation';
        end if;
        if not plt_privado.fn_eh_admin() then
          raise exception 'Só o administrador muda o público e a obrigação de um canal de avisos.' using errcode = 'insufficient_privilege';
        end if;
        if v_c.id = plt_privado.fn_chat_avisos_id() then
          raise exception 'Os Avisos gerais são sempre da empresa toda e obrigatórios.' using errcode = 'check_violation';
        end if;
        if v_chave = 'obrigatorio' then
          if jsonb_typeof(p_campos -> 'obrigatorio') <> 'boolean' then
            raise exception 'Regra num formato que o chat não aceita.' using errcode = 'check_violation';
          end if;
          v_novo.obrigatorio := (p_campos ->> 'obrigatorio')::boolean;
        else
          if jsonb_typeof(p_campos -> 'publico_setores') = 'null' then
            v_novo.publico_setores := null;
          elsif jsonb_typeof(p_campos -> 'publico_setores') = 'array' then
            select array_agg(distinct s.id order by s.id) into v_setores
              from jsonb_array_elements_text(p_campos -> 'publico_setores') x(v)
              join public.plt_setores s on s.id = x.v::bigint and s.ativo;
            if coalesce(cardinality(v_setores), 0) = 0 then
              raise exception 'Escolha pelo menos um setor (ou a empresa toda).' using errcode = 'check_violation';
            end if;
            v_novo.publico_setores := v_setores;
          else
            raise exception 'Público num formato que o chat não aceita.' using errcode = 'check_violation';
          end if;
        end if;
      else
        raise exception 'Campo desconhecido.' using errcode = 'check_violation';
    end case;
  end loop;

  update public.plt_chat_conversas c
     set nome = v_novo.nome, descricao = v_novo.descricao, foto_caminho = v_novo.foto_caminho,
         so_admins_enviam = v_novo.so_admins_enviam, so_admins_editam = v_novo.so_admins_editam,
         visibilidade = v_novo.visibilidade, obrigatorio = v_novo.obrigatorio,
         publico_setores = v_novo.publico_setores
   where c.id = p_conversa_id;

  -- uma mensagem de sistema por mudança (a tela monta a frase)
  if v_novo.nome is distinct from v_c.nome then
    v_mudou := array_append(v_mudou, 'nome');
    perform plt_privado.fn_chat_sistema(p_conversa_id, v_eu, 'nome', jsonb_build_object('nome', v_novo.nome));
  end if;
  if v_novo.descricao is distinct from v_c.descricao then
    v_mudou := array_append(v_mudou, 'descricao');
    perform plt_privado.fn_chat_sistema(p_conversa_id, v_eu, 'descricao', jsonb_build_object('apagada', v_novo.descricao is null));
  end if;
  if v_novo.foto_caminho is distinct from v_c.foto_caminho then
    v_mudou := array_append(v_mudou, 'foto');
    -- revisão r1: a 1ª foto posta logo depois de criar (a última mensagem é o
    -- "criou" de quem criou) não vira um "mudou a foto" a mais. Revisão r2: só
    -- no instante da criação (o "criou" de até 2 minutos) — a 1ª foto posta
    -- dias depois é uma mudança de verdade e fica no histórico
    if not (v_c.foto_caminho is null and exists (
              select 1 from (select m.autor_id, m.dados ->> 'acao' as acao, m.criada_em
                               from public.plt_chat_mensagens m
                              where m.conversa_id = p_conversa_id
                              order by m.id desc limit 1) u
               where u.acao = 'criou' and u.autor_id = v_eu
                 and u.criada_em > now() - interval '2 minutes')) then
      perform plt_privado.fn_chat_sistema(p_conversa_id, v_eu, 'foto', jsonb_build_object('apagada', v_novo.foto_caminho is null));
    end if;
  end if;
  if v_novo.so_admins_enviam is distinct from v_c.so_admins_enviam then
    v_mudou := array_append(v_mudou, 'so_admins_enviam');
    perform plt_privado.fn_chat_sistema(p_conversa_id, v_eu, 'so_admins_enviam', jsonb_build_object('ligado', v_novo.so_admins_enviam));
  end if;
  if v_novo.so_admins_editam is distinct from v_c.so_admins_editam then
    v_mudou := array_append(v_mudou, 'so_admins_editam');
    perform plt_privado.fn_chat_sistema(p_conversa_id, v_eu, 'so_admins_editam', jsonb_build_object('ligado', v_novo.so_admins_editam));
  end if;
  if v_novo.visibilidade is distinct from v_c.visibilidade then
    v_mudou := array_append(v_mudou, 'visibilidade');
    perform plt_privado.fn_chat_sistema(p_conversa_id, v_eu, 'visibilidade', jsonb_build_object('valor', v_novo.visibilidade));
  end if;
  if v_novo.obrigatorio is distinct from v_c.obrigatorio then
    v_mudou := array_append(v_mudou, 'obrigatorio');
    perform plt_privado.fn_chat_sistema(p_conversa_id, v_eu, 'obrigatorio', jsonb_build_object('ligado', v_novo.obrigatorio));
  end if;
  if v_novo.publico_setores is distinct from v_c.publico_setores then
    v_mudou := array_append(v_mudou, 'publico');
    perform plt_privado.fn_chat_sistema(p_conversa_id, v_eu, 'publico', '{}'::jsonb);
    -- o público mudou: entra quem passou a estar nele; sai quem saiu dele
    -- (quem administra ou publica fica)
    for v_u in select u.id from public.plt_usuarios u where u.ativo loop
      if plt_privado.fn_chat_no_publico(p_conversa_id, v_u) then
        perform plt_privado.fn_chat_por_na_conversa(p_conversa_id, v_u, 'membro');
      elsif exists (select 1 from public.plt_chat_participantes p
                     where p.conversa_id = p_conversa_id and p.usuario_id = v_u
                       and p.saiu_em is null and p.papel = 'membro') then
        perform plt_privado.fn_chat_tirar_da_conversa(p_conversa_id, v_u);
      end if;
    end loop;
    perform plt_privado.fn_chat_avisar_membros(p_conversa_id);
  end if;

  if cardinality(v_mudou) = 0 then
    return public.plt_fn_chat_dados_conversa(p_conversa_id);
  end if;

  -- ao vivo: quem está com a conversa aberta; a lista de cada um (nome, foto)
  perform plt_privado.fn_chat_sinal_conversa(p_conversa_id, 'conversa_alterada',
    jsonb_build_object('conversa_id', p_conversa_id, 'nome', v_novo.nome, 'descricao', v_novo.descricao,
                       'foto_caminho', v_novo.foto_caminho, 'so_admins_enviam', v_novo.so_admins_enviam,
                       'so_admins_editam', v_novo.so_admins_editam, 'visibilidade', v_novo.visibilidade,
                       'obrigatorio', plt_privado.fn_chat_obrigatorio(p_conversa_id)));
  if 'nome' = any (v_mudou) or 'foto' = any (v_mudou) then
    for v_u in select p.usuario_id from public.plt_chat_participantes p
                where p.conversa_id = p_conversa_id and p.saiu_em is null loop
      perform plt_privado.fn_chat_sinal(v_u, 'renomeada',
        jsonb_build_object('conversa_id', p_conversa_id, 'nome', v_novo.nome, 'foto_caminho', v_novo.foto_caminho));
    end loop;
  end if;
  if 'so_admins_enviam' = any (v_mudou) then
    perform plt_privado.fn_chat_avisar_permissoes(p_conversa_id);
  end if;

  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
  values (v_eu, case when v_mudou = array['nome'] then 'chat_canal_renomeado' else 'chat_conversa_editada' end,
          jsonb_build_object('conversa_id', p_conversa_id, 'campos', to_jsonb(v_mudou)));

  return public.plt_fn_chat_dados_conversa(p_conversa_id);
end;
$$;


-- Os dados do grupo/canal (o painel "Dados do grupo" — só no clique).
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
    'obrigatorio', plt_privado.fn_chat_obrigatorio(v_c.id),
    'padrao', v_c.tipo = 'avisos' and v_c.id = plt_privado.fn_chat_avisos_id(),
    'arquivada_em', v_c.arquivada_em, 'criada_em', v_c.criada_em,
    'membros', (select count(*)::int from public.plt_chat_participantes x
                 where x.conversa_id = v_c.id and x.saiu_em is null),
    'administradores', (select count(*)::int from public.plt_chat_participantes x
                         where x.conversa_id = v_c.id and x.saiu_em is null and x.papel = 'administrador'),
    -- a 1ª página dos membros já vem junto (abrir o painel = UMA leitura)
    'membros_pagina', coalesce((select jsonb_agg(to_jsonb(x) order by x.ordem, x.nome, x.usuario_id)
                                  from public.plt_fn_chat_membros_v2(p_conversa_id) x), '[]'::jsonb),
    'publico_setores', case when v_c.tipo = 'avisos' then coalesce((
        select jsonb_agg(jsonb_build_object('id', s.id, 'nome', s.nome) order by s.ordem, s.nome)
          from public.plt_setores s where s.id = any (v_c.publico_setores)), '[]'::jsonb) end,
    'eu', jsonb_build_object(
      'papel', v_p.papel,
      'administra', plt_privado.fn_chat_administra(v_c.id, v_eu),
      'pode_editar', plt_privado.fn_chat_pode_editar_dados(v_c.id, v_eu),
      'pode_escrever', plt_privado.fn_chat_pode_escrever(v_c.id, v_eu),
      'pode_sair', v_c.tipo = 'canal' or (v_c.tipo = 'avisos' and not plt_privado.fn_chat_obrigatorio(v_c.id)),
      'admin_plataforma', plt_privado.fn_eh_admin()));
end;
$$;

-- Membros 2.0: busca pelo nome, cursor (ordem, nome, id) — quem administra
-- primeiro, depois quem publica, depois os demais. 20 por página (teto 50).
-- O total vem só na 1ª página.
create or replace function public.plt_fn_chat_membros_v2(
  p_conversa_id  bigint,
  p_busca        text     default null,
  p_depois_ordem smallint default null,
  p_depois_nome  text     default null,
  p_depois_id    uuid     default null,
  p_limite       integer  default 20
)
returns table (
  usuario_id   uuid,
  nome         text,
  foto_caminho text,
  papel        text,
  ativo        boolean,
  entrou_em    timestamptz,
  ordem        smallint,
  total        integer
)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
#variable_conflict use_column
declare
  v_busca text := nullif(replace(replace(plt_privado.fn_chat_sem_acento(btrim(coalesce(p_busca, ''))), '%', ''), '_', ''), '');
  v_total integer;
begin
  if not plt_privado.fn_chat_participa(p_conversa_id) then
    raise exception 'Você não participa desta conversa.' using errcode = 'insufficient_privilege';
  end if;
  if p_depois_nome is null then
    select count(*)::int into v_total
      from public.plt_chat_participantes x
      join public.plt_usuarios u on u.id = x.usuario_id
     where x.conversa_id = p_conversa_id and x.saiu_em is null
       and (v_busca is null or plt_privado.fn_chat_sem_acento(u.nome) like '%' || v_busca || '%');
  end if;
  return query
  select g.id, g.nome, g.foto_caminho, g.papel, g.ativo, g.entrou_em, g.ordem, v_total
    from (select u.id, u.nome, u.foto_caminho, x.papel, u.ativo, x.entrou_em,
                 (case x.papel when 'administrador' then 0 when 'escritor' then 1 else 2 end)::smallint as ordem
            from public.plt_chat_participantes x
            join public.plt_usuarios u on u.id = x.usuario_id
           where x.conversa_id = p_conversa_id and x.saiu_em is null
             and (v_busca is null or plt_privado.fn_chat_sem_acento(u.nome) like '%' || v_busca || '%')) g
   where p_depois_nome is null
      or (g.ordem, g.nome, g.id) > (coalesce(p_depois_ordem, 0), p_depois_nome,
                                    coalesce(p_depois_id, '00000000-0000-0000-0000-000000000000'::uuid))
   order by g.ordem, g.nome, g.id
   limit least(greatest(coalesce(p_limite, 20), 1), 50);
end;
$$;

-- Pôr pessoas (recriada da vigente, 20260927180000 — mesma forma): quem
-- administra; uma mensagem de sistema com quem entrou.
create or replace function public.plt_fn_chat_adicionar_membros(p_conversa_id bigint, p_usuarios uuid[])
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu     uuid := plt_privado.fn_usuario_atual();
  v_tipo   text;
  v_membro uuid;
  v_postos uuid[] := '{}';
begin
  if v_eu is null or not plt_privado.fn_chat_administra(p_conversa_id, v_eu) then
    raise exception 'Só quem administra o grupo põe ou tira pessoas.' using errcode = 'insufficient_privilege';
  end if;
  select c.tipo into v_tipo from public.plt_chat_conversas c where c.id = p_conversa_id;
  if exists (select 1 from public.plt_chat_conversas c where c.id = p_conversa_id and c.arquivada_em is not null) then
    raise exception 'Este grupo foi arquivado.' using errcode = 'check_violation';
  end if;
  if coalesce(array_length(p_usuarios, 1), 0) > 200 then
    raise exception 'Muitas pessoas de uma vez — adicione no máximo 200.' using errcode = 'check_violation';
  end if;

  for v_membro in
    select distinct u.id
      from unnest(coalesce(p_usuarios, '{}'::uuid[])) as m(id)
      join public.plt_usuarios u on u.id = m.id and u.ativo
  loop
    if plt_privado.fn_chat_por_na_conversa(p_conversa_id, v_membro, 'membro') then
      v_postos := v_postos || v_membro;
      insert into public.plt_logs_atividade (usuario_id, acao, contexto)
      values (v_eu, 'chat_membro_adicionado',
              jsonb_build_object('conversa_id', p_conversa_id, 'usuario_id', v_membro));
    end if;
  end loop;

  if cardinality(v_postos) > 0 then
    if v_tipo = 'canal' then
      perform plt_privado.fn_chat_sistema(p_conversa_id, v_eu, 'membro_adicionado', plt_privado.fn_chat_alvos(v_postos));
    end if;
    perform plt_privado.fn_chat_avisar_membros(p_conversa_id);
  end if;
  return cardinality(v_postos);
end;
$$;

-- Tirar alguém (recriada da vigente — mesma forma): quem administra; nunca a
-- si mesmo (para isso, "Sair"). Canal obrigatório: ninguém sai (gatilho).
create or replace function public.plt_fn_chat_remover_membro(p_conversa_id bigint, p_usuario uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu   uuid := plt_privado.fn_usuario_atual();
  v_tipo text;
begin
  if v_eu is null or not plt_privado.fn_chat_administra(p_conversa_id, v_eu) then
    raise exception 'Só quem administra o grupo põe ou tira pessoas.' using errcode = 'insufficient_privilege';
  end if;
  if p_usuario = v_eu then
    raise exception 'Para deixar o grupo, use "Sair do grupo".' using errcode = 'check_violation';
  end if;
  select c.tipo into v_tipo from public.plt_chat_conversas c where c.id = p_conversa_id;
  if v_tipo = 'avisos' and plt_privado.fn_chat_obrigatorio(p_conversa_id) then
    raise exception 'Ninguém sai de um canal obrigatório.' using errcode = 'check_violation';
  end if;
  if not plt_privado.fn_chat_tirar_da_conversa(p_conversa_id, p_usuario) then
    raise exception 'Esta pessoa não está no grupo.' using errcode = 'check_violation';
  end if;
  if v_tipo = 'canal' then
    perform plt_privado.fn_chat_sistema(p_conversa_id, v_eu, 'membro_removido', plt_privado.fn_chat_alvos(array[p_usuario]));
    -- revisão r1: o admin da plataforma (que administra sem ser administrador
    -- do grupo) tirou o único administrador → o mais antigo assume
    perform plt_privado.fn_chat_garantir_admin(p_conversa_id);
  end if;
  perform plt_privado.fn_chat_avisar_membros(p_conversa_id);
  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
  values (v_eu, 'chat_membro_removido',
          jsonb_build_object('conversa_id', p_conversa_id, 'usuario_id', p_usuario));
end;
$$;

-- Promover/rebaixar. Grupo: membro ⇄ administrador (o último admin não se
-- rebaixa). Canal de avisos: membro ⇄ escritor (quem publica).
create or replace function public.plt_fn_chat_definir_papel(p_conversa_id bigint, p_usuario uuid, p_papel text)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu    uuid := plt_privado.fn_usuario_atual();
  v_tipo  text;
  v_antes text;
  v_acao  text;
begin
  if v_eu is null or not plt_privado.fn_chat_administra(p_conversa_id, v_eu) then
    raise exception 'Só quem administra muda quem administra.' using errcode = 'insufficient_privilege';
  end if;
  select c.tipo into v_tipo from public.plt_chat_conversas c where c.id = p_conversa_id;
  if (v_tipo = 'canal' and p_papel not in ('membro', 'administrador'))
     or (v_tipo = 'avisos' and p_papel not in ('membro', 'escritor', 'administrador')) then
    raise exception 'Papel que não existe nesta conversa.' using errcode = 'check_violation';
  end if;
  select p.papel into v_antes from public.plt_chat_participantes p
   where p.conversa_id = p_conversa_id and p.usuario_id = p_usuario and p.saiu_em is null
   for update;
  if v_antes is null then
    raise exception 'Esta pessoa não está no grupo.' using errcode = 'check_violation';
  end if;
  if v_antes = p_papel then
    return;
  end if;
  if v_antes = 'administrador' and v_tipo = 'canal'
     and (select count(*) from public.plt_chat_participantes x
           join public.plt_usuarios u on u.id = x.usuario_id and u.ativo
          where x.conversa_id = p_conversa_id and x.saiu_em is null and x.papel = 'administrador') <= 1 then
    raise exception 'O grupo precisa de pelo menos um administrador. Torne outra pessoa administradora antes.'
      using errcode = 'check_violation';
  end if;

  update public.plt_chat_participantes p set papel = p_papel
   where p.conversa_id = p_conversa_id and p.usuario_id = p_usuario;

  v_acao := case
              when p_papel = 'administrador' then 'admin_promovido'
              when v_antes = 'administrador' then 'admin_rebaixado'
              when p_papel = 'escritor' then 'publicador_adicionado'
              else 'publicador_removido'
            end;
  perform plt_privado.fn_chat_sistema(p_conversa_id, v_eu, v_acao, plt_privado.fn_chat_alvos(array[p_usuario]));
  perform plt_privado.fn_chat_sinal_conversa(p_conversa_id, 'membros',
    jsonb_build_object('conversa_id', p_conversa_id, 'usuario_id', p_usuario, 'papel', p_papel));
  perform plt_privado.fn_chat_sinal(p_usuario, 'permissao',
    jsonb_build_object('conversa_id', p_conversa_id,
                       'pode_escrever', plt_privado.fn_chat_pode_escrever(p_conversa_id, p_usuario),
                       'administra', plt_privado.fn_chat_administra(p_conversa_id, p_usuario)));
  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
  values (v_eu, 'chat_papel_definido',
          jsonb_build_object('conversa_id', p_conversa_id, 'usuario_id', p_usuario, 'papel', p_papel));
end;
$$;

-- Sair (grupo; canal de avisos opcional). O último admin que sai passa a
-- vez ao membro mais antigo.
create or replace function public.plt_fn_chat_sair(p_conversa_id bigint)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu    uuid := plt_privado.fn_usuario_atual();
  v_tipo  text;
  v_papel text;
begin
  if v_eu is null or not plt_privado.fn_chat_participa(p_conversa_id) then
    raise exception 'Você não participa desta conversa.' using errcode = 'insufficient_privilege';
  end if;
  select c.tipo into v_tipo from public.plt_chat_conversas c where c.id = p_conversa_id for update;
  if v_tipo = 'particular' then
    raise exception 'Da conversa particular não se sai — dá para arquivar.' using errcode = 'check_violation';
  end if;
  if v_tipo = 'avisos' and plt_privado.fn_chat_obrigatorio(p_conversa_id) then
    raise exception 'Este canal é obrigatório: dá para silenciar por até 8 horas, mas não para sair.' using errcode = 'check_violation';
  end if;
  select p.papel into v_papel from public.plt_chat_participantes p
   where p.conversa_id = p_conversa_id and p.usuario_id = v_eu;
  perform plt_privado.fn_chat_tirar_da_conversa(p_conversa_id, v_eu);
  if v_tipo = 'canal' then
    perform plt_privado.fn_chat_sistema(p_conversa_id, v_eu, 'saiu', '{}'::jsonb);
    if v_papel = 'administrador' then
      perform plt_privado.fn_chat_garantir_admin(p_conversa_id);
    end if;
  end if;
  perform plt_privado.fn_chat_avisar_membros(p_conversa_id);
  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
  values (v_eu, 'chat_saiu', jsonb_build_object('conversa_id', p_conversa_id));
end;
$$;

-- Explorar (P10/P11): grupos ABERTOS de que não participo, ou canais de
-- avisos OPCIONAIS do meu público de que saí. Por nome, cursor nome+id.
create or replace function public.plt_fn_chat_explorar(
  p_tipo        text    default 'grupos',
  p_busca       text    default null,
  p_depois_nome text    default null,
  p_depois_id   bigint  default null,
  p_limite      integer default 20
)
returns table (
  conversa_id  bigint,
  tipo         text,
  nome         text,
  descricao    text,
  foto_caminho text,
  membros      integer
)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
#variable_conflict use_column
declare
  v_eu    uuid := plt_privado.fn_usuario_atual();
  v_busca text := nullif(replace(replace(plt_privado.fn_chat_sem_acento(btrim(coalesce(p_busca, ''))), '%', ''), '_', ''), '');
  v_lim   integer := least(greatest(coalesce(p_limite, 20), 1), 50);
begin
  if v_eu is null then
    raise exception 'Sessão sem cadastro ativo na plataforma.' using errcode = 'insufficient_privilege';
  end if;
  if p_tipo not in ('grupos', 'canais') then
    raise exception 'Escolha grupos ou canais.' using errcode = 'check_violation';
  end if;
  return query
  select c.id, c.tipo, c.nome, left(c.descricao, 200), c.foto_caminho,
         (select count(*)::int from public.plt_chat_participantes x where x.conversa_id = c.id and x.saiu_em is null)
    from public.plt_chat_conversas c
   where ((p_tipo = 'grupos' and c.tipo = 'canal' and c.visibilidade = 'aberto' and c.arquivada_em is null)
          or (p_tipo = 'canais' and c.tipo = 'avisos' and c.arquivada_em is null
              and not plt_privado.fn_chat_obrigatorio(c.id)
              and plt_privado.fn_chat_no_publico(c.id, v_eu)))
     and not exists (select 1 from public.plt_chat_participantes p
                      where p.conversa_id = c.id and p.usuario_id = v_eu and p.saiu_em is null)
     and (v_busca is null or plt_privado.fn_chat_sem_acento(c.nome) like '%' || v_busca || '%')
     and (p_depois_nome is null or (c.nome, c.id) > (p_depois_nome, coalesce(p_depois_id, 0)))
   order by c.nome, c.id
   limit v_lim;
end;
$$;

-- Entrar num grupo aberto (ou voltar a um canal de avisos opcional do meu público).
create or replace function public.plt_fn_chat_entrar(p_conversa_id bigint)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu uuid := plt_privado.fn_usuario_atual();
  v_c  public.plt_chat_conversas%rowtype;
begin
  select * into v_c from public.plt_chat_conversas c where c.id = p_conversa_id;
  if not found or v_eu is null
     or not ((v_c.tipo = 'canal' and v_c.visibilidade = 'aberto' and v_c.arquivada_em is null)
             or (v_c.tipo = 'avisos' and v_c.arquivada_em is null
                 and plt_privado.fn_chat_no_publico(v_c.id, v_eu))) then
    raise exception 'Este grupo não está aberto para entrar. Peça a quem administra para adicionar você.'
      using errcode = 'insufficient_privilege';
  end if;
  if not plt_privado.fn_chat_por_na_conversa(p_conversa_id, v_eu, 'membro') then
    return;                                     -- já estava: nada muda
  end if;
  if v_c.tipo = 'canal' then
    perform plt_privado.fn_chat_sistema(p_conversa_id, v_eu, 'entrou', '{}'::jsonb);
  end if;
  perform plt_privado.fn_chat_avisar_membros(p_conversa_id);
  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
  values (v_eu, 'chat_entrou', jsonb_build_object('conversa_id', p_conversa_id));
end;
$$;

-- Arquivar o grupo (quem administra): ninguém escreve mais, o histórico fica.
create or replace function public.plt_fn_chat_arquivar_conversa(p_conversa_id bigint)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu uuid := plt_privado.fn_usuario_atual();
  v_c  public.plt_chat_conversas%rowtype;
begin
  select * into v_c from public.plt_chat_conversas c where c.id = p_conversa_id for update;
  if not found or v_eu is null or not plt_privado.fn_chat_administra(p_conversa_id, v_eu) then
    raise exception 'Só quem administra arquiva o grupo.' using errcode = 'insufficient_privilege';
  end if;
  if v_c.tipo = 'avisos' and v_c.id = plt_privado.fn_chat_avisos_id() then
    raise exception 'Os Avisos gerais não se arquivam.' using errcode = 'check_violation';
  end if;
  if v_c.arquivada_em is not null then
    return;
  end if;
  -- a mensagem antes da marca: depois dela ninguém escreve mais
  perform plt_privado.fn_chat_sistema(p_conversa_id, v_eu, 'arquivou', '{}'::jsonb);
  update public.plt_chat_conversas c set arquivada_em = now() where c.id = p_conversa_id;
  perform plt_privado.fn_chat_sinal_conversa(p_conversa_id, 'conversa_alterada',
    jsonb_build_object('conversa_id', p_conversa_id, 'arquivada', true));
  perform plt_privado.fn_chat_avisar_permissoes(p_conversa_id);
  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
  values (v_eu, 'chat_grupo_arquivado', jsonb_build_object('conversa_id', p_conversa_id));
end;
$$;

-- As favoritas DESTA conversa (o painel "Dados do grupo").
create or replace function public.plt_fn_chat_favoritas_conversa(
  p_conversa_id bigint,
  p_antes_id    bigint  default null,
  p_limite      integer default 30
)
returns table (
  mensagem_id  bigint,
  autor_id     uuid,
  autor_nome   text,
  tipo         text,
  texto        text,
  previa_dados jsonb,
  apagada      boolean,
  criada_em    timestamptz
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
  if v_eu is null or not plt_privado.fn_chat_participa(p_conversa_id) then
    raise exception 'Você não participa desta conversa.' using errcode = 'insufficient_privilege';
  end if;
  return query
  select m.id, m.autor_id, coalesce(u.nome, 'Sistema'), m.tipo,
         case when m.apagada_em is null then left(m.texto, 300) end,
         case when m.apagada_em is null then plt_privado.fn_chat_previa_dados(m.tipo, m.dados) end,
         m.apagada_em is not null, m.criada_em
    from public.plt_chat_favoritas f
    join public.plt_chat_mensagens m on m.id = f.mensagem_id and m.conversa_id = p_conversa_id
    left join public.plt_usuarios u on u.id = m.autor_id
   where f.usuario_id = v_eu
     and (p_antes_id is null or f.mensagem_id < p_antes_id)
   order by f.mensagem_id desc
   limit least(greatest(coalesce(p_limite, 30), 1), 50);
end;
$$;

-- ----------------------------------------------------------------------------
-- Canais de avisos
-- ----------------------------------------------------------------------------

-- Novo canal de avisos (P11: só o admin da plataforma). Público: empresa toda
-- (p_setores nulo) ou os setores escolhidos — todos entram na hora; quem
-- chegar depois entra pelo gatilho. Quem publica: os escritores escolhidos +
-- quem administra.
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

  insert into public.plt_chat_conversas (tipo, nome, descricao, publico_setores, obrigatorio)
  values ('avisos', v_nome, v_desc, v_setores, coalesce(p_obrigatorio, false))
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

-- "Li e estou ciente" (uma vez por pessoa por aviso). Devolve quantos já confirmaram.
create or replace function public.plt_fn_chat_ciente(p_mensagem_id bigint)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu  uuid := plt_privado.fn_usuario_atual();
  v_msg public.plt_chat_mensagens%rowtype;
  v_qtd integer;
  v_nova integer;
begin
  select * into v_msg from public.plt_chat_mensagens m where m.id = p_mensagem_id;
  if not found or v_eu is null or not plt_privado.fn_chat_participa(v_msg.conversa_id) then
    raise exception 'Aviso não encontrado.' using errcode = 'no_data_found';
  end if;
  if not coalesce((v_msg.dados ->> 'pedir_ciencia')::boolean, false) or v_msg.apagada_em is not null then
    raise exception 'Este aviso não pede confirmação.' using errcode = 'check_violation';
  end if;
  if v_msg.autor_id = v_eu then
    raise exception 'Quem publicou não precisa confirmar.' using errcode = 'check_violation';
  end if;
  insert into public.plt_chat_ciencias (mensagem_id, usuario_id) values (p_mensagem_id, v_eu)
  on conflict do nothing;
  get diagnostics v_nova = row_count;
  select count(*)::int into v_qtd from public.plt_chat_ciencias c where c.mensagem_id = p_mensagem_id;
  if v_nova > 0 then
    perform plt_privado.fn_chat_sinal_conversa(v_msg.conversa_id, 'ciencia',
      jsonb_build_object('conversa_id', v_msg.conversa_id, 'mensagem_id', p_mensagem_id,
                         'usuario_id', v_eu, 'qtd', v_qtd));
  end if;
  return jsonb_build_object('mensagem_id', p_mensagem_id, 'qtd', v_qtd, 'minha', true);
end;
$$;

-- Quem confirmou / quem falta (quem publicou, quem publica no canal ou quem
-- administra). Por nome, cursor nome+id, 30 por página; os totais em toda linha.
create or replace function public.plt_fn_chat_ciencias(
  p_mensagem_id bigint,
  p_confirmaram boolean default true,
  p_depois_nome text    default null,
  p_depois_id   uuid    default null,
  p_limite      integer default 30
)
returns table (usuario_id uuid, nome text, foto_caminho text, ciente_em timestamptz, confirmaram integer, faltam integer)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
#variable_conflict use_column
declare
  v_eu  uuid := plt_privado.fn_usuario_atual();
  v_msg public.plt_chat_mensagens%rowtype;
  v_sim integer;
  v_nao integer;
begin
  select * into v_msg from public.plt_chat_mensagens m where m.id = p_mensagem_id;
  if not found or v_eu is null or not plt_privado.fn_chat_participa(v_msg.conversa_id) then
    raise exception 'Aviso não encontrado.' using errcode = 'no_data_found';
  end if;
  if v_msg.autor_id is distinct from v_eu
     and not plt_privado.fn_chat_pode_escrever(v_msg.conversa_id, v_eu)
     and not plt_privado.fn_chat_administra(v_msg.conversa_id, v_eu) then
    raise exception 'Só quem publica vê quem confirmou.' using errcode = 'insufficient_privilege';
  end if;
  select count(*) filter (where c.usuario_id is not null)::int, count(*) filter (where c.usuario_id is null)::int
    into v_sim, v_nao
    from plt_privado.fn_chat_publico_do_aviso(v_msg.conversa_id, v_msg.autor_id) g
    left join public.plt_chat_ciencias c on c.mensagem_id = p_mensagem_id and c.usuario_id = g.usuario_id;
  return query
  select g.usuario_id, g.nome, g.foto_caminho, c.ciente_em, v_sim, v_nao
    from plt_privado.fn_chat_publico_do_aviso(v_msg.conversa_id, v_msg.autor_id) g
    left join public.plt_chat_ciencias c on c.mensagem_id = p_mensagem_id and c.usuario_id = g.usuario_id
   where (c.usuario_id is not null) = coalesce(p_confirmaram, true)
     and (p_depois_nome is null
          or (g.nome, g.usuario_id) > (p_depois_nome, coalesce(p_depois_id, '00000000-0000-0000-0000-000000000000'::uuid)))
   order by g.nome, g.usuario_id
   limit least(greatest(coalesce(p_limite, 30), 1), 50);
end;
$$;

-- Lembrar quem falta: um sinal pelo websocket para cada pessoa que ainda não
-- confirmou (o aviso NÃO se duplica). No máximo um lembrete a cada 10 min.
create or replace function public.plt_fn_chat_lembrar_ciencia(p_mensagem_id bigint)
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu    uuid := plt_privado.fn_usuario_atual();
  v_msg   public.plt_chat_mensagens%rowtype;
  v_nome  text;
  v_autor text;
  v_u     uuid;
  v_qtd   integer := 0;
begin
  select * into v_msg from public.plt_chat_mensagens m where m.id = p_mensagem_id;
  if not found or v_eu is null or not plt_privado.fn_chat_participa(v_msg.conversa_id) then
    raise exception 'Aviso não encontrado.' using errcode = 'no_data_found';
  end if;
  if not coalesce((v_msg.dados ->> 'pedir_ciencia')::boolean, false) then
    raise exception 'Este aviso não pede confirmação.' using errcode = 'check_violation';
  end if;
  if v_msg.autor_id is distinct from v_eu
     and not plt_privado.fn_chat_pode_escrever(v_msg.conversa_id, v_eu)
     and not plt_privado.fn_chat_administra(v_msg.conversa_id, v_eu) then
    raise exception 'Só quem publica lembra quem falta.' using errcode = 'insufficient_privilege';
  end if;
  if exists (select 1 from public.plt_logs_atividade l
              where l.usuario_id = v_eu and l.acao = 'chat_ciencia_lembrada'
                and l.criado_em > now() - interval '10 minutes'
                and l.contexto ->> 'mensagem_id' = p_mensagem_id::text) then
    raise exception 'Você já lembrou há pouco. Espere alguns minutos para lembrar de novo.' using errcode = 'check_violation';
  end if;
  select c.nome into v_nome from public.plt_chat_conversas c where c.id = v_msg.conversa_id;
  select u.nome into v_autor from public.plt_usuarios u where u.id = v_eu;
  for v_u in
    select g.usuario_id from plt_privado.fn_chat_publico_do_aviso(v_msg.conversa_id, v_msg.autor_id) g
     where not exists (select 1 from public.plt_chat_ciencias c
                        where c.mensagem_id = p_mensagem_id and c.usuario_id = g.usuario_id)
  loop
    perform plt_privado.fn_chat_sinal(v_u, 'ciencia_lembrete',
      jsonb_build_object('conversa_id', v_msg.conversa_id, 'mensagem_id', p_mensagem_id,
                         'nome_conversa', v_nome, 'quem_lembrou', v_autor));
    v_qtd := v_qtd + 1;
  end loop;
  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
  values (v_eu, 'chat_ciencia_lembrada',
          jsonb_build_object('conversa_id', v_msg.conversa_id, 'mensagem_id', p_mensagem_id, 'pessoas', v_qtd));
  return v_qtd;
end;
$$;

-- ----------------------------------------------------------------------------
-- Enquetes
-- ----------------------------------------------------------------------------

-- Votar (P13): troca as minhas escolhas pelas novas (vazio = tira o voto).
-- Escolha única: no máximo 1. Encerrada: não muda mais. Devolve o resultado.
create or replace function public.plt_fn_chat_votar(p_mensagem_id bigint, p_opcoes smallint[])
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu    uuid := plt_privado.fn_usuario_atual();
  v_msg   public.plt_chat_mensagens%rowtype;
  v_qtd   integer;
  v_novas smallint[];
  v_antes smallint[];
  v_res   jsonb;
begin
  select * into v_msg from public.plt_chat_mensagens m where m.id = p_mensagem_id;
  if not found or v_eu is null or not plt_privado.fn_chat_participa(v_msg.conversa_id) then
    raise exception 'Enquete não encontrada.' using errcode = 'no_data_found';
  end if;
  if v_msg.tipo <> 'enquete' or v_msg.apagada_em is not null then
    raise exception 'Esta mensagem não é uma enquete.' using errcode = 'check_violation';
  end if;
  if coalesce((v_msg.dados ->> 'encerrada')::boolean, false) then
    raise exception 'Esta enquete foi encerrada — os votos não mudam mais.' using errcode = 'check_violation';
  end if;
  v_qtd := jsonb_array_length(v_msg.dados -> 'opcoes');
  select coalesce(array_agg(distinct o order by o), '{}') into v_novas
    from unnest(coalesce(p_opcoes, '{}'::smallint[])) o where o is not null;
  if exists (select 1 from unnest(v_novas) o where o < 0 or o >= v_qtd) then
    raise exception 'Opção que não existe nesta enquete.' using errcode = 'check_violation';
  end if;
  if not coalesce((v_msg.dados ->> 'multipla')::boolean, false) and cardinality(v_novas) > 1 then
    raise exception 'Nesta enquete vale uma resposta só.' using errcode = 'check_violation';
  end if;

  -- um voto meu por vez nesta enquete (duas abas não se atropelam)
  perform pg_advisory_xact_lock(hashtextextended('plt_chat_voto:' || p_mensagem_id::text || ':' || v_eu::text, 0));
  select coalesce(array_agg(v.opcao order by v.opcao), '{}') into v_antes
    from public.plt_chat_votos v where v.mensagem_id = p_mensagem_id and v.usuario_id = v_eu;

  if v_antes is distinct from v_novas then
    delete from public.plt_chat_votos v
     where v.mensagem_id = p_mensagem_id and v.usuario_id = v_eu and not (v.opcao = any (v_novas));
    insert into public.plt_chat_votos (mensagem_id, usuario_id, opcao)
    select p_mensagem_id, v_eu, o from unnest(v_novas) o
    on conflict do nothing;
  end if;

  v_res := plt_privado.fn_chat_resultado_enquete(p_mensagem_id, v_qtd, v_eu);
  if v_antes is distinct from v_novas then
    -- ao vivo, carga mínima: a contagem e quantos votaram (as "minhas" são de cada um)
    perform plt_privado.fn_chat_sinal_conversa(v_msg.conversa_id, 'voto',
      jsonb_build_object('conversa_id', v_msg.conversa_id, 'mensagem_id', p_mensagem_id,
                         'usuario_id', v_eu, 'opcoes', to_jsonb(v_novas),
                         'contagem', v_res -> 'contagem', 'votantes', v_res -> 'votantes'));
  end if;
  return v_res;
end;
$$;

-- Encerrar (só quem criou): os votos não mudam mais (vai ao vivo como
-- "mensagem_mudou", com os dados novos).
create or replace function public.plt_fn_chat_encerrar_enquete(p_mensagem_id bigint)
returns void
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
    raise exception 'Enquete não encontrada.' using errcode = 'no_data_found';
  end if;
  if v_msg.tipo <> 'enquete' then
    raise exception 'Esta mensagem não é uma enquete.' using errcode = 'check_violation';
  end if;
  if v_msg.autor_id is distinct from v_eu then
    raise exception 'Só quem criou a enquete encerra.' using errcode = 'insufficient_privilege';
  end if;
  if coalesce((v_msg.dados ->> 'encerrada')::boolean, false) then
    return;
  end if;
  perform set_config('plt.chat_maquinaria', 'on', true);
  update public.plt_chat_mensagens m set dados = m.dados || '{"encerrada": true}'::jsonb where m.id = p_mensagem_id;
  perform set_config('plt.chat_maquinaria', '', true);
end;
$$;

-- Quem votou em quê (P13: o voto é visível), por nome; p_opcao filtra.
create or replace function public.plt_fn_chat_votos(
  p_mensagem_id bigint,
  p_opcao       smallint default null,
  p_depois_nome text     default null,
  p_depois_id   uuid     default null,
  p_limite      integer  default 30
)
returns table (usuario_id uuid, nome text, foto_caminho text, opcao smallint, total integer)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
#variable_conflict use_column
declare
  v_msg public.plt_chat_mensagens%rowtype;
begin
  select * into v_msg from public.plt_chat_mensagens m where m.id = p_mensagem_id;
  if not found or not plt_privado.fn_chat_participa(v_msg.conversa_id) or v_msg.tipo <> 'enquete' then
    raise exception 'Enquete não encontrada.' using errcode = 'no_data_found';
  end if;
  return query
  select u.id, u.nome, u.foto_caminho, v.opcao,
         (select count(*)::int from public.plt_chat_votos z
           where z.mensagem_id = p_mensagem_id and (p_opcao is null or z.opcao = p_opcao))
    from public.plt_chat_votos v
    join public.plt_usuarios u on u.id = v.usuario_id
   where v.mensagem_id = p_mensagem_id
     and (p_opcao is null or v.opcao = p_opcao)
     and (p_depois_nome is null
          or (u.nome, u.id) > (p_depois_nome, coalesce(p_depois_id, '00000000-0000-0000-0000-000000000000'::uuid)))
   order by u.nome, u.id, v.opcao
   limit least(greatest(coalesce(p_limite, 30), 1), 50);
end;
$$;

-- ----------------------------------------------------------------------------
-- Configuração (P2)
-- ----------------------------------------------------------------------------
create or replace function public.plt_fn_chat_config()
returns jsonb
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select jsonb_build_object(
    'criar_grupos', coalesce((select k.criar_grupos from public.plt_chat_config k where k.id = 1), 'lideres'),
    'pode_criar_grupo', plt_privado.fn_chat_pode_criar_grupo(),
    'sou_admin', plt_privado.fn_eh_admin())
  where plt_privado.fn_usuario_atual() is not null;
$$;

create or replace function public.plt_fn_chat_definir_config(p_criar_grupos text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu uuid := plt_privado.fn_usuario_atual();
begin
  if v_eu is null or not plt_privado.fn_eh_admin() then
    raise exception 'Só o administrador muda as configurações do chat.' using errcode = 'insufficient_privilege';
  end if;
  if p_criar_grupos not in ('lideres', 'todos') then
    raise exception 'Escolha quem pode criar grupos.' using errcode = 'check_violation';
  end if;
  insert into public.plt_chat_config (id, criar_grupos, atualizado_em, atualizado_por)
  values (1, p_criar_grupos, now(), v_eu)
  on conflict (id) do update set criar_grupos = excluded.criar_grupos, atualizado_em = now(), atualizado_por = v_eu;
  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
  values (v_eu, 'chat_config_alterada', jsonb_build_object('criar_grupos', p_criar_grupos));
  return public.plt_fn_chat_config();
end;
$$;

-- ----------------------------------------------------------------------------
-- Da fundação — mudança mínima (recriadas POR INTEIRO a partir da vigente,
-- 20261201101000)
-- ----------------------------------------------------------------------------

-- Envio: + "pedir ciência" (só nos canais de avisos, por quem publica) e as
-- frases de grupo/canal de avisos no lugar de "canal".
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
  v_c       public.plt_chat_conversas%rowtype;
  v_mencoes jsonb;
  v_ciencia boolean;
  v_r       record;
begin
  if v_eu is null or not plt_privado.fn_chat_participa(p_conversa_id) then
    raise exception 'Você não participa desta conversa.' using errcode = 'insufficient_privilege';
  end if;

  select * into v_c from public.plt_chat_conversas c where c.id = p_conversa_id;

  if not plt_privado.fn_chat_pode_escrever(p_conversa_id, v_eu) then
    if v_c.arquivada_em is not null then
      raise exception 'Este grupo foi arquivado: ninguém envia mais mensagens.' using errcode = 'insufficient_privilege';
    end if;
    if v_c.tipo = 'avisos' then
      raise exception 'Só quem publica pode escrever neste canal de avisos.'
        using errcode = 'insufficient_privilege';
    end if;
    if v_c.tipo = 'particular' then
      raise exception 'Esta conversa ficou só de leitura: a outra pessoa não está mais ativa na plataforma.'
        using errcode = 'insufficient_privilege';
    end if;
    if v_c.so_admins_enviam then
      raise exception 'Só administradores podem enviar mensagens neste grupo.' using errcode = 'insufficient_privilege';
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
  if v_tipo = 'enquete' and char_length(v_texto) > 300 then
    raise exception 'A pergunta da enquete tem no máximo 300 caracteres.' using errcode = 'check_violation';
  end if;
  if v_tipo = 'enquete' and coalesce((v_dados ->> 'encerrada')::boolean, false) then
    raise exception 'A enquete nasce aberta.' using errcode = 'check_violation';
  end if;

  -- Menções: só de quem participa (o resto cai calado); @todos só para quem pode.
  -- SESSAO-65: + "pedir ciência" (canal de avisos).
  if v_tipo = 'texto' and v_dados is not null then
    perform plt_privado.fn_chat_validar_texto(v_dados);
    if coalesce((v_dados ->> 'todos')::boolean, false)
       and not plt_privado.fn_chat_pode_mencionar_todos(p_conversa_id, v_eu) then
      raise exception 'Nesta conversa você não pode mencionar todos.' using errcode = 'insufficient_privilege';
    end if;
    v_ciencia := coalesce((v_dados ->> 'pedir_ciencia')::boolean, false);
    if v_ciencia and v_c.tipo <> 'avisos' then
      raise exception 'Pedir ciência só existe nos canais de avisos.' using errcode = 'check_violation';
    end if;
    select coalesce(jsonb_agg(distinct to_jsonb(p.usuario_id::text)), '[]'::jsonb) into v_mencoes
      from public.plt_chat_participantes p
     where p.conversa_id = p_conversa_id and p.saiu_em is null and p.usuario_id <> v_eu
       and p.usuario_id::text in (select jsonb_array_elements_text(coalesce(v_dados -> 'mencoes', '[]'::jsonb)));
    v_dados := jsonb_strip_nulls(jsonb_build_object(
      'mencoes',       case when jsonb_array_length(v_mencoes) > 0 then v_mencoes end,
      'todos',         case when coalesce((v_dados ->> 'todos')::boolean, false) then true end,
      'pedir_ciencia', case when v_ciencia then true end));
    if v_dados = '{}'::jsonb then
      v_dados := null;
    end if;
  end if;

  select * into v_r
    from plt_privado.fn_chat_inserir(p_conversa_id, v_eu, v_tipo, v_texto, v_dados,
                                     -- SESSAO-67 (auditoria): o selo "Encaminhada" só pela porta de
                                     -- encaminhar (a tela nunca manda; aqui ele era forjável)
                                     p_resposta_a, p_cliente_id, false);

  -- D-40: aviso publicado vai para a trilha — sem o conteúdo (uma vez só,
  -- mesmo com o envio repetido).
  if v_r.nova and v_c.tipo = 'avisos' then
    insert into public.plt_logs_atividade (usuario_id, acao, contexto)
    values (v_eu, 'chat_aviso_publicado',
            jsonb_build_object('conversa_id', p_conversa_id, 'mensagem_id', (v_r.mensagem).id,
                               'pedir_ciencia', coalesce(v_ciencia, false)));
  end if;

  return plt_privado.fn_chat_mensagem_json(v_r.mensagem, v_eu)
         || case when v_tipo = 'enquete'
                 then jsonb_build_object('enquete', plt_privado.fn_chat_resultado_enquete(
                        (v_r.mensagem).id, jsonb_array_length((v_r.mensagem).dados -> 'opcoes'), v_eu))
                 else '{}'::jsonb end;
end;
$$;

-- A página de mensagens: + o resultado da enquete, a ciência do aviso (quantos
-- confirmaram e se EU confirmei) e, nos canais de avisos, "visto por N" (pelo
-- ponteiro de cada um — nenhuma linha por leitura).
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
  v_eu     uuid := plt_privado.fn_usuario_atual();
  v_admin  boolean := plt_privado.fn_eh_admin();
  v_lim    integer := least(greatest(coalesce(p_limite, 30), 1), 50);
  v_qtd    integer;
  v_msgs   jsonb;
  v_fix    jsonb;
  v_meu    public.plt_chat_participantes%rowtype;
  v_avisos boolean;
  v_ponto  bigint[];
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

  -- SESSAO-65: nos canais de avisos, os ponteiros de quem lê (uma leitura só)
  select c.tipo = 'avisos' into v_avisos from public.plt_chat_conversas c where c.id = p_conversa_id;
  if v_avisos then
    -- os ponteiros EM ORDEM: "visto por N" vira uma busca binária (width_bucket)
    select array_agg(p.ultima_lida_id order by p.ultima_lida_id) into v_ponto
      from public.plt_chat_participantes p
      join public.plt_usuarios u on u.id = p.usuario_id and u.ativo and not u.conta_tablet
     where p.conversa_id = p_conversa_id and p.saiu_em is null;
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
           -- SESSAO-65: só nas mensagens que precisam (o resto não paga nada)
           || case when m.tipo = 'enquete' and m.apagada_em is null
                   then jsonb_build_object('enquete', plt_privado.fn_chat_resultado_enquete(
                          m.id, jsonb_array_length(m.dados -> 'opcoes'), v_eu))
                   else '{}'::jsonb end
           || case when m.apagada_em is null and m.dados ->> 'pedir_ciencia' = 'true'
                   then jsonb_build_object('ciencia', jsonb_build_object(
                          'qtd', (select count(*)::int from public.plt_chat_ciencias ci where ci.mensagem_id = m.id),
                          'minha', exists (select 1 from public.plt_chat_ciencias ci
                                            where ci.mensagem_id = m.id and ci.usuario_id = v_eu)))
                   else '{}'::jsonb end
           || case when v_avisos and m.tipo <> 'sistema'
                   -- quantos ponteiros >= a mensagem (busca binária no vetor em ordem),
                   -- menos o autor (o ponteiro dele sempre passou da própria mensagem)
                   then jsonb_build_object('vistos', greatest(0,
                          coalesce(cardinality(v_ponto), 0) - coalesce(width_bucket(m.id - 1, v_ponto), 0)
                          - case when exists (select 1 from public.plt_chat_participantes pa
                                                join public.plt_usuarios ua on ua.id = pa.usuario_id and ua.ativo and not ua.conta_tablet
                                               where pa.conversa_id = p_conversa_id and pa.usuario_id = m.autor_id
                                                 and pa.saiu_em is null) then 1 else 0 end))
                   else '{}'::jsonb end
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

-- A lista 2.0: + a foto do grupo/canal e as regras que a tela usa no
-- compositor (só admins enviam, arquivado, obrigatório). A forma muda (colunas
-- novas no fim) — drop antes do create (E-17); a abertura (plpgsql) lê por nome.
drop function if exists public.plt_fn_chat_conversas_v2(text, text, timestamptz, bigint, integer, bigint);
create function public.plt_fn_chat_conversas_v2(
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
  arquivadas          integer,
  so_admins_enviam    boolean,
  conversa_arquivada  boolean,
  obrigatorio         boolean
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
  v_padrao   bigint := plt_privado.fn_chat_avisos_id();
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
           p.fixada_em, p.arquivada_ate, p.silenciada_ate, p.marcada_nao_lida,
           c.foto_caminho as c_foto, c.so_admins_enviam as c_so_admins, c.arquivada_em as c_arquivada,
           c.obrigatorio as c_obrig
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
         f.c_arquivada is not null,
         f.tipo = 'avisos' and (f.c_obrig or f.id = v_padrao)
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
  'SESSAO-60 (Chat 2.0): a lista de conversas — as fixadas (até 5, ordem de fixação) na 1ª página + 15 por página (cursor atividade+id), filtros, busca pelo nome; a 1ª página traz o total do badge (silenciada só conta menção) e quantas estão arquivadas. SESSAO-65: + a foto do grupo/canal e as regras (só admins enviam, arquivado, obrigatório).';

-- ----------------------------------------------------------------------------
-- Permissões
-- ----------------------------------------------------------------------------
revoke all on function plt_privado.fn_chat_resultado_enquete(bigint, integer, uuid) from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_publico_do_aviso(bigint, uuid) from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_avisar_permissoes(bigint) from public, anon, authenticated;

revoke all on function public.plt_fn_chat_criar_grupo(text, uuid[], text, text, boolean, boolean) from public, anon;
revoke all on function public.plt_fn_chat_editar_conversa(bigint, jsonb) from public, anon;
revoke all on function public.plt_fn_chat_dados_conversa(bigint) from public, anon;
revoke all on function public.plt_fn_chat_membros_v2(bigint, text, smallint, text, uuid, integer) from public, anon;
revoke all on function public.plt_fn_chat_adicionar_membros(bigint, uuid[]) from public, anon;
revoke all on function public.plt_fn_chat_remover_membro(bigint, uuid) from public, anon;
revoke all on function public.plt_fn_chat_definir_papel(bigint, uuid, text) from public, anon;
revoke all on function public.plt_fn_chat_sair(bigint) from public, anon;
revoke all on function public.plt_fn_chat_explorar(text, text, text, bigint, integer) from public, anon;
revoke all on function public.plt_fn_chat_entrar(bigint) from public, anon;
revoke all on function public.plt_fn_chat_arquivar_conversa(bigint) from public, anon;
revoke all on function public.plt_fn_chat_favoritas_conversa(bigint, bigint, integer) from public, anon;
revoke all on function public.plt_fn_chat_criar_canal_avisos(text, text, bigint[], boolean, uuid[]) from public, anon;
revoke all on function public.plt_fn_chat_ciente(bigint) from public, anon;
revoke all on function public.plt_fn_chat_ciencias(bigint, boolean, text, uuid, integer) from public, anon;
revoke all on function public.plt_fn_chat_lembrar_ciencia(bigint) from public, anon;
revoke all on function public.plt_fn_chat_votar(bigint, smallint[]) from public, anon;
revoke all on function public.plt_fn_chat_encerrar_enquete(bigint) from public, anon;
revoke all on function public.plt_fn_chat_votos(bigint, smallint, text, uuid, integer) from public, anon;
revoke all on function public.plt_fn_chat_config() from public, anon;
revoke all on function public.plt_fn_chat_definir_config(text) from public, anon;
revoke all on function public.plt_fn_chat_enviar_v2(bigint, text, text, jsonb, bigint, uuid, boolean) from public, anon;
revoke all on function public.plt_fn_chat_mensagens_v2(bigint, bigint, integer, bigint) from public, anon;
revoke all on function public.plt_fn_chat_conversas_v2(text, text, timestamptz, bigint, integer, bigint) from public, anon;

grant execute on function public.plt_fn_chat_criar_grupo(text, uuid[], text, text, boolean, boolean) to authenticated;
grant execute on function public.plt_fn_chat_editar_conversa(bigint, jsonb) to authenticated;
grant execute on function public.plt_fn_chat_dados_conversa(bigint) to authenticated;
grant execute on function public.plt_fn_chat_membros_v2(bigint, text, smallint, text, uuid, integer) to authenticated;
grant execute on function public.plt_fn_chat_adicionar_membros(bigint, uuid[]) to authenticated;
grant execute on function public.plt_fn_chat_remover_membro(bigint, uuid) to authenticated;
grant execute on function public.plt_fn_chat_definir_papel(bigint, uuid, text) to authenticated;
grant execute on function public.plt_fn_chat_sair(bigint) to authenticated;
grant execute on function public.plt_fn_chat_explorar(text, text, text, bigint, integer) to authenticated;
grant execute on function public.plt_fn_chat_entrar(bigint) to authenticated;
grant execute on function public.plt_fn_chat_arquivar_conversa(bigint) to authenticated;
grant execute on function public.plt_fn_chat_favoritas_conversa(bigint, bigint, integer) to authenticated;
grant execute on function public.plt_fn_chat_criar_canal_avisos(text, text, bigint[], boolean, uuid[]) to authenticated;
grant execute on function public.plt_fn_chat_ciente(bigint) to authenticated;
grant execute on function public.plt_fn_chat_ciencias(bigint, boolean, text, uuid, integer) to authenticated;
grant execute on function public.plt_fn_chat_lembrar_ciencia(bigint) to authenticated;
grant execute on function public.plt_fn_chat_votar(bigint, smallint[]) to authenticated;
grant execute on function public.plt_fn_chat_encerrar_enquete(bigint) to authenticated;
grant execute on function public.plt_fn_chat_votos(bigint, smallint, text, uuid, integer) to authenticated;
grant execute on function public.plt_fn_chat_config() to authenticated;
grant execute on function public.plt_fn_chat_definir_config(text) to authenticated;
grant execute on function public.plt_fn_chat_enviar_v2(bigint, text, text, jsonb, bigint, uuid, boolean) to authenticated;
grant execute on function public.plt_fn_chat_mensagens_v2(bigint, bigint, integer, bigint) to authenticated;
grant execute on function public.plt_fn_chat_conversas_v2(text, text, timestamptz, bigint, integer, bigint) to authenticated;

notify pgrst, 'reload schema';

-- fim da 2/2 da SESSAO-65
