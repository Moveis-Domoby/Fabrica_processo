-- ============================================================================
-- SESSAO-75 · O MODO ESPIÃO — o "mundo à parte" dentro da produção, SEM TABELA NOVA
--
-- O dono (08/12/2026): "É para apagar de fato, será utilizado apenas para testes
-- rápidos em produção sem afetar o que o pessoal está fazendo, não precisa contar
-- tempo nisso e nem afetar na tela de quem não foi convidado para o teste, vira
-- praticamente um mundo à parte mesmo que em produção, porém sem adicionar novas
-- tabelas no banco e completamente otimizado."
--
-- Só ESTRUTURA: nenhuma linha existente é gravada, mudada ou apagada (as colunas
-- novas nascem vazias = o real).
--
--   1. plt_usuarios.espiao_sessao  o teste em que a pessoa está agora (nulo = o real)
--      plt_usuarios.espiao         a conta temporária nasce marcada com o teste dela
--   2. plt_privado.fn_espiao_atual()  O PONTO ÚNICO: o teste da pessoa logada
--   3. A MARCA `espiao uuid` nas tabelas que recebem gravação de gente, vazia por
--      padrão, com índice parcial (where espiao is not null)
--   4. O GUARDA de cada tabela marcada (um gatilho só para todas):
--      · dentro do teste, toda gravação ganha a marca sozinha (porta nova não esquece);
--      · dentro do teste, o real é só para olhar: mexer em linha sem a marca, ou
--        pendurar algo num pai real (mensagem numa conversa real), é recusado;
--      · fora do teste, ninguém mexe em linha marcada.
--   5. A LEITURA: uma regra restritiva por tabela marcada, um predicado só —
--      (espiao is null or espiao = (select plt_privado.fn_espiao_atual()))
--   6. "Eventos e logs nunca se apagam" abre exceção SÓ para linha marcada e SÓ
--      dentro da porta de limpeza (plt.espiao_limpeza = on, que só ela liga).
--   7. As portas: abrir, entrar, voltar ao real, convidar, a lista dos testes, a
--      conta temporária e "encerrar e apagar tudo" (idempotente).
-- ============================================================================
set local lock_timeout = '5s';

-- ------------------------------------------------------------------ 1 · quem está onde
alter table public.plt_usuarios
  add column if not exists espiao_sessao uuid,
  add column if not exists espiao        uuid;
create index if not exists plt_usuarios_espiao_sessao_idx on public.plt_usuarios (espiao_sessao) where espiao_sessao is not null;
create index if not exists plt_usuarios_espiao_idx on public.plt_usuarios (espiao) where espiao is not null;
comment on column public.plt_usuarios.espiao_sessao is
  'SESSAO-75: o teste do modo espião em que a pessoa está agora (nulo = o real). Quem tem o mesmo id está no mesmo teste.';
comment on column public.plt_usuarios.espiao is
  'SESSAO-75: a conta temporária de teste nasce marcada com o teste dela e some quando ele é encerrado.';
-- ninguém lê nem escreve essas colunas pelo navegador: só as portas
revoke update (espiao_sessao, espiao) on public.plt_usuarios from authenticated, anon;

-- ------------------------------------------------------------------ 2 · o ponto único
create or replace function plt_privado.fn_espiao_atual() returns uuid
language sql stable security definer set search_path = '' as $$
  select u.espiao_sessao from public.plt_usuarios u
   where u.auth_user_id = (select auth.uid()) and u.ativo and u.espiao_sessao is not null
$$;
comment on function plt_privado.fn_espiao_atual() is
  'SESSAO-75: o teste do modo espião em que a pessoa logada está agora (nulo = o real). Toda porta que lê tabela marcada filtra por ele; toda gravação dentro do teste ganha a marca sozinha.';
revoke all on function plt_privado.fn_espiao_atual() from public, anon;
grant execute on function plt_privado.fn_espiao_atual() to authenticated;   -- as regras chamam (E-391)

-- O valor padrão da marca (em public, porque qualquer papel que grava precisa
-- executar o padrão: o navegador, a chave de serviço, o n8n). Só devolve o teste
-- de QUEM ESTÁ GRAVANDO — nada de ninguém mais.
create or replace function public.plt_espiao_marca() returns uuid
language sql stable security definer set search_path = '' as $$
  select plt_privado.fn_espiao_atual()
$$;
grant execute on function public.plt_espiao_marca() to public;

-- ----------------------------------------------------------- 4 · o guarda (um para todas)
-- TG_ARGV: [coluna do pai, tabela do pai] quando a tabela pendura em outra.
create or replace function plt_privado.fn_espiao_guarda() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_teste uuid;
  v_pai   uuid;
  v_tem_pai boolean;
begin
  -- a porta de limpeza (só ela liga esta chave, dentro da própria transação)
  if current_setting('plt.espiao_limpeza', true) = 'on' then
    return case when tg_op = 'DELETE' then old else new end;
  end if;
  v_teste := plt_privado.fn_espiao_atual();

  if tg_op = 'INSERT' then
    -- o pai: herda a marca dele (o filho de coisa de teste é de teste)
    if tg_nargs >= 2 then
      execute format('select true, p.espiao from public.%I p where p.id = ($1).%I', tg_argv[1], tg_argv[0])
        into v_tem_pai, v_pai using new;
    end if;
    if v_teste is null then
      -- fora do teste: o real nasce real; o filho de coisa de teste é de teste (a máquina)
      new.espiao := case when coalesce(v_tem_pai, false) then v_pai end;
      if new.espiao is not null and not plt_privado.fn_chamada_do_sistema() then
        raise exception 'Este registro é de um teste do modo espião.' using errcode = 'insufficient_privilege';
      end if;
      return new;
    end if;
    -- dentro do teste: a marca sozinha, e nada pendurado no real
    -- (a porta de convite grava o aviso no sino de quem está FORA, sem a marca)
    if current_setting('plt.espiao_fora', true) = 'on' then
      new.espiao := null;
      return new;
    end if;
    if coalesce(v_tem_pai, false) and v_pai is distinct from v_teste then
      -- ouvir um áudio ou dar ciência no real (é leitura): dentro do teste, não grava nada e não dá erro
      if tg_table_name in ('plt_chat_ouvidos', 'plt_chat_ciencias') then
        return null;
      end if;
      raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.'
        using errcode = 'insufficient_privilege';
    end if;
    new.espiao := v_teste;
    return new;
  end if;

  if v_teste is null then
    -- fora do teste, gente não mexe em linha marcada (a máquina passa: ela só
    -- acompanha o que já existe, e a limpeza apaga tudo no fim)
    if old.espiao is not null and not plt_privado.fn_chamada_do_sistema() then
      raise exception 'Este registro é de um teste do modo espião.' using errcode = 'insufficient_privilege';
    end if;
    if tg_op = 'UPDATE' then
      new.espiao := old.espiao;
      return new;
    end if;
    return old;
  end if;

  -- dentro do teste: o real é só para olhar
  if old.espiao is distinct from v_teste then
    -- marcar como lida uma conversa ou um aviso real (é leitura): não grava nada e não dá erro
    -- (quem está fora também não vê o "visto" de quem está no teste)
    if tg_op = 'UPDATE' and tg_table_name in ('plt_chat_participantes', 'plt_notificacoes') then
      return null;
    end if;
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.'
      using errcode = 'insufficient_privilege';
  end if;
  if tg_op = 'UPDATE' then
    new.espiao := v_teste;
    return new;
  end if;
  return old;
end $$;
revoke all on function plt_privado.fn_espiao_guarda() from public, anon, authenticated;

-- ------------------------------------------------ 3 e 5 · a marca, o índice, o guarda e a regra
-- A lista das tabelas marcadas (e o pai de cada uma) mora num lugar só: a função
-- abaixo. A porta de limpeza, a de contagem e o guarda do teste leem daqui.
create or replace function plt_privado.fn_espiao_tabelas()
returns table (tabela text, coluna_pai text, tabela_pai text)
language sql immutable set search_path = '' as $$
  values
    ('plt_cards', null, null),
    ('plt_eventos', 'card_id', 'plt_cards'),
    ('plt_anexos', 'card_id', 'plt_cards'),
    ('plt_card_mensagens', 'card_id', 'plt_cards'),
    ('plt_auxilios', 'card_id', 'plt_cards'),
    ('plt_campos_valores', 'card_id', 'plt_cards'),
    ('plt_programacoes', 'card_id', 'plt_cards'),
    ('plt_tarefas', 'card_id', 'plt_cards'),
    ('plt_notificacoes', 'card_id', 'plt_cards'),
    ('plt_logs_atividade', null, null),
    ('plt_programacao_equipes', null, null),
    ('plt_paradas_avulsas', null, null),
    ('plt_chat_conversas', null, null),
    ('plt_chat_participantes', 'conversa_id', 'plt_chat_conversas'),
    ('plt_chat_mensagens', 'conversa_id', 'plt_chat_conversas'),
    ('plt_chat_arquivos', 'conversa_id', 'plt_chat_conversas'),
    ('plt_chat_fixadas', 'conversa_id', 'plt_chat_conversas'),
    ('plt_chat_reacoes', 'mensagem_id', 'plt_chat_mensagens'),
    ('plt_chat_votos', 'mensagem_id', 'plt_chat_mensagens'),
    ('plt_chat_versoes', 'mensagem_id', 'plt_chat_mensagens'),
    ('plt_chat_ciencias', 'mensagem_id', 'plt_chat_mensagens'),
    ('plt_chat_favoritas', 'mensagem_id', 'plt_chat_mensagens'),
    ('plt_chat_ouvidos', 'mensagem_id', 'plt_chat_mensagens'),
    ('listas_disparo', null, null),
    ('listas_disparo_membros', 'lista_id', 'listas_disparo'),
    ('listas_disparo_eventos', 'lista_id', 'listas_disparo'),
    ('plt_metas', null, null),
    ('plt_metas_eventos', 'meta_id', 'plt_metas'),
    ('plt_sugestoes', null, null),
    ('plt_sugestao_fatos', 'sugestao_id', 'plt_sugestoes'),
    ('plt_presenca_eventos', null, null)
$$;
revoke all on function plt_privado.fn_espiao_tabelas() from public, anon, authenticated;

do $$
declare
  r record;
begin
  for r in select * from plt_privado.fn_espiao_tabelas() loop
    if to_regclass('public.' || r.tabela) is null then
      raise exception 'A tabela % não existe (a lista do espião está errada).', r.tabela;
    end if;
    if r.coluna_pai is not null and not exists (select 1 from information_schema.columns c
         where c.table_schema = 'public' and c.table_name = r.tabela and c.column_name = r.coluna_pai) then
      raise exception 'A coluna %.% não existe (a lista do espião está errada).', r.tabela, r.coluna_pai;
    end if;
    -- a coluna nasce sem valor padrão (nenhuma reescrita da tabela) e ganha o padrão depois
    execute format('alter table public.%I add column if not exists espiao uuid', r.tabela);
    execute format('alter table public.%I alter column espiao set default public.plt_espiao_marca()', r.tabela);
    execute format('create index if not exists %I on public.%I (espiao) where espiao is not null', r.tabela || '_espiao_idx', r.tabela);
    execute format('comment on column public.%I.espiao is %L', r.tabela,
      'SESSAO-75: o teste do modo espião que gravou esta linha (nulo = o real). Ganha sozinha dentro do teste; some ao encerrar.');
    execute format('drop trigger if exists plt_espiao_guarda on public.%I', r.tabela);
    if r.coluna_pai is null then
      execute format('create trigger plt_espiao_guarda before insert or update or delete on public.%I
                        for each row execute function plt_privado.fn_espiao_guarda()', r.tabela);
    else
      execute format('create trigger plt_espiao_guarda before insert or update or delete on public.%I
                        for each row execute function plt_privado.fn_espiao_guarda(%L, %L)', r.tabela, r.coluna_pai, r.tabela_pai);
    end if;
    -- a leitura (e a escrita) pelo navegador: um predicado só, restritivo, por cima das regras de hoje
    -- (tabela fechada — RLS sem regra nenhuma, só as portas — continua fechada: nada a filtrar)
    execute format('drop policy if exists plt_espiao_mundo on public.%I', r.tabela);
    if exists (select 1 from pg_policies p where p.schemaname = 'public' and p.tablename = r.tabela and p.permissive = 'PERMISSIVE') then
    execute format($p$create policy plt_espiao_mundo on public.%I as restrictive for all to authenticated
                      using (espiao is null or espiao = (select plt_privado.fn_espiao_atual()))
                      with check (espiao is null or espiao = (select plt_privado.fn_espiao_atual()))$p$, r.tabela);
    end if;
  end loop;
end $$;

-- ---------------------------------------- 6 · a trava dos eventos e logs: a exceção da limpeza
create or replace function plt_privado.fn_evento_imutavel()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  -- SESSAO-75: só a linha de teste, só dentro da porta de limpeza do modo espião
  if tg_op = 'DELETE' and old.espiao is not null and current_setting('plt.espiao_limpeza', true) = 'on' then
    return old;
  end if;
  raise exception
    'plt_eventos é append-only (RNF-05): % não é permitido. Correção se faz com um evento novo.',
    tg_op
    using errcode = 'restrict_violation';
end;
$$;

create or replace function plt_privado.fn_log_imutavel()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if tg_op = 'DELETE' and old.espiao is not null and current_setting('plt.espiao_limpeza', true) = 'on' then
    return old;
  end if;
  raise exception 'O registro de atividade não pode ser alterado nem apagado — ele é a trilha de auditoria. Correção é um registro novo.';
end;
$$;

create or replace function plt_privado.fn_meta_evento_imutavel()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if tg_op = 'DELETE' and old.espiao is not null and current_setting('plt.espiao_limpeza', true) = 'on' then
    return old;
  end if;
  raise exception 'O histórico de metas não pode ser alterado nem apagado — correção é um registro novo.';
end;
$$;

create or replace function plt_privado.fn_presenca_evento_imutavel()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if tg_op = 'DELETE' and old.espiao is not null and current_setting('plt.espiao_limpeza', true) = 'on' then
    return old;
  end if;
  raise exception 'Fato de presença não se edita nem se apaga — correção é um fato novo.'
    using errcode = 'check_violation';
end;
$$;

-- ---------------------------------------------------------------- 7 · as portas
-- Um teste existe do "abrir" até o "encerrar" (os dois ficam no registro de
-- atividade, que só o dono lê na Auditoria) — sem tabela.
create or replace function plt_privado.fn_espiao_aberto(p_teste uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.plt_logs_atividade l
                  where l.acao = 'espiao_aberto' and l.contexto ->> 'teste' = p_teste::text and l.espiao is null)
     and not exists (select 1 from public.plt_logs_atividade l
                      where l.acao = 'espiao_encerrado' and l.contexto ->> 'teste' = p_teste::text and l.espiao is null)
$$;
revoke all on function plt_privado.fn_espiao_aberto(uuid) from public, anon, authenticated;

-- As outras travas de "não se apaga" das tabelas marcadas (o chat e as sugestões):
-- a mesma exceção, só para a limpeza.
-- (parte da versão viva: 20261202100000_plt_chat2_decisoes_do_dono.sql)
create or replace function plt_privado.fn_chat_ciencia_imutavel()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  -- SESSAO-75: só a linha de teste, só dentro da porta de limpeza do modo espião
  if tg_op = 'DELETE' and old.espiao is not null and current_setting('plt.espiao_limpeza', true) = 'on' then
    return old;
  end if;
  if tg_op = 'DELETE'
     and coalesce(current_setting('plt.chat_apagando', true), '') = old.mensagem_id::text then
    return old;
  end if;
  raise exception 'A ciência de um aviso é registro: não se muda nem se apaga.';
end;
$$;

-- (parte da versão viva: 20260927180000_plt_chat_interno.sql)
create or replace function plt_privado.fn_chat_conversa_guardar()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  -- SESSAO-75: só a linha de teste, só dentro da porta de limpeza do modo espião
  if tg_op = 'DELETE' and old.espiao is not null and current_setting('plt.espiao_limpeza', true) = 'on' then
    return old;
  end if;
  if tg_op = 'DELETE' then
    raise exception 'Conversa do chat não se apaga — o histórico fica.';
  end if;
  if new.tipo is distinct from old.tipo
     or new.chave_particular is distinct from old.chave_particular
     or new.criada_em is distinct from old.criada_em then
    raise exception 'Numa conversa do chat, só o nome muda.';
  end if;
  return new;
end;
$$;

-- (parte da versão viva: 20261201100500_plt_chat2_fundacao_esquema.sql)
create or replace function plt_privado.fn_chat_mensagem_imutavel()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  -- SESSAO-75: só a linha de teste, só dentro da porta de limpeza do modo espião
  if tg_op = 'DELETE' and old.espiao is not null and current_setting('plt.espiao_limpeza', true) = 'on' then
    return old;
  end if;
  if tg_op = 'UPDATE'
     and coalesce(current_setting('plt.chat_maquinaria', true), '') = 'on'
     and new.id = old.id and new.conversa_id = old.conversa_id
     and new.autor_id is not distinct from old.autor_id and new.tipo = old.tipo
     and new.criada_em = old.criada_em and new.card_id is not distinct from old.card_id
     and new.sobre_usuario_id is not distinct from old.sobre_usuario_id
     -- SESSAO-60: a citada, a marca de encaminhada e o id do aparelho também não mudam
     and new.resposta_a is not distinct from old.resposta_a
     and new.encaminhada = old.encaminhada
     and new.cliente_id is not distinct from old.cliente_id then
    return new;
  end if;
  raise exception 'Mensagem do chat só muda pela porta de editar/apagar — e nunca se apaga de verdade.';
end;
$$;

-- (parte da versão viva: 20261105230000_plt_sugestoes_melhoria.sql)
create or replace function plt_privado.fn_sugestao_fato_imutavel()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  -- SESSAO-75: só a linha de teste, só dentro da porta de limpeza do modo espião
  if tg_op = 'DELETE' and old.espiao is not null and current_setting('plt.espiao_limpeza', true) = 'on' then
    return old;
  end if;
  raise exception 'A história da sugestão não se edita nem se apaga — o que mudou vira um fato novo.'
    using errcode = 'check_violation';
end;
$$;

-- ------------------------------------------------------------ o perfil sabe do teste
create or replace function plt_privado.fn_meu_perfil() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
           'id', u.id, 'nome', u.nome, 'usuario', u.usuario, 'email', u.email, 'telefone', u.telefone,
           'matricula', u.matricula, 'senha_padrao', u.senha_padrao, 'ativo', u.ativo,
           'arquivado_em', u.arquivado_em, 'tema', u.tema, 'foto_caminho', u.foto_caminho,
           'conta_tablet', u.conta_tablet,
           'nivel', u.nivel, 'areas', to_jsonb(u.areas), 'cargo', c.nome,
           'modo', plt_privado.fn_modo_da_pessoa(u.id), 'permissoes', to_jsonb(u.permissoes_efetivas),
           -- SESSAO-75: o teste em que ela está (a faixa) e os convites que ela tem
           'espiao', u.espiao_sessao,
           'espiao_temporaria', u.espiao is not null,
           'espiao_convites', coalesce((
             select jsonb_agg(distinct (l.contexto ->> 'teste'))
               from public.plt_logs_atividade l
              where l.acao = 'espiao_convite' and l.contexto ->> 'pessoa' = u.id::text and l.espiao is null
                and plt_privado.fn_espiao_aberto((l.contexto ->> 'teste')::uuid)
                and (l.contexto ->> 'teste')::uuid is distinct from u.espiao_sessao), '[]'::jsonb))
    from public.plt_usuarios u left join public.plt_cargos c on c.id = u.cargo_id
   where u.id = plt_privado.fn_usuario_atual()
$$;

-- Quanto cada teste ocupa: as linhas marcadas, tabela a tabela.
create or replace function plt_privado.fn_espiao_contagem(p_teste uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  r record;
  v_n bigint;
  v jsonb := '{}';
begin
  for r in select * from plt_privado.fn_espiao_tabelas() loop
    execute format('select count(*) from public.%I where espiao = $1', r.tabela) into v_n using p_teste;
    if v_n > 0 then
      v := v || jsonb_build_object(r.tabela, v_n);
    end if;
  end loop;
  select count(*) into v_n from public.plt_usuarios where espiao = p_teste;
  if v_n > 0 then
    v := v || jsonb_build_object('plt_usuarios', v_n);
  end if;
  return v;
end $$;
revoke all on function plt_privado.fn_espiao_contagem(uuid) from public, anon, authenticated;

create or replace function public.plt_fn_espiao_abrir() returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_eu    uuid := plt_privado.fn_usuario_atual();
  v_teste uuid := gen_random_uuid();
begin
  perform plt_privado.fn_exigir(array['super.espiao'], 'Só o dono abre um teste.');
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'Volte ao real antes de abrir outro teste.' using errcode = 'check_violation';
  end if;
  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
  values (v_eu, 'espiao_aberto', jsonb_build_object('teste', v_teste));
  update public.plt_usuarios set espiao_sessao = v_teste where id = v_eu;
  return v_teste;
end $$;

create or replace function public.plt_fn_espiao_entrar(p_teste uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_eu uuid := plt_privado.fn_usuario_atual();
begin
  if v_eu is null or not plt_privado.fn_espiao_aberto(p_teste) then
    raise exception 'Este teste não está mais aberto.' using errcode = 'check_violation';
  end if;
  -- entra o dono, ou quem ele convidou
  if not plt_privado.fn_pode('super.espiao') and not exists (
       select 1 from public.plt_logs_atividade l
        where l.acao = 'espiao_convite' and l.espiao is null
          and l.contexto ->> 'teste' = p_teste::text and l.contexto ->> 'pessoa' = v_eu::text) then
    raise exception 'Você não foi convidado para este teste.' using errcode = 'insufficient_privilege';
  end if;
  update public.plt_usuarios set espiao_sessao = p_teste where id = v_eu;
end $$;

create or replace function public.plt_fn_espiao_voltar() returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_eu uuid := plt_privado.fn_usuario_atual();
begin
  -- a conta temporária não tem real para onde voltar
  if exists (select 1 from public.plt_usuarios u where u.id = v_eu and u.espiao is not null) then
    raise exception 'Esta conta é só do teste.' using errcode = 'check_violation';
  end if;
  update public.plt_usuarios set espiao_sessao = null where id = v_eu and espiao_sessao is not null;
end $$;

-- O convite chega SÓ pelo sino da pessoa (provisória 5).
create or replace function public.plt_fn_espiao_convidar(p_teste uuid, p_pessoa uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_eu uuid := plt_privado.fn_usuario_atual();
begin
  perform plt_privado.fn_exigir(array['super.convidados'], 'Só o dono convida para um teste.');
  if not plt_privado.fn_espiao_aberto(p_teste) then
    raise exception 'Este teste não está mais aberto.' using errcode = 'check_violation';
  end if;
  if not exists (select 1 from public.plt_usuarios u where u.id = p_pessoa and u.ativo and u.espiao is null) then
    raise exception 'Escolha uma pessoa ativa da equipe.' using errcode = 'check_violation';
  end if;
  perform set_config('plt.espiao_fora', 'on', true);
  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
  values (v_eu, 'espiao_convite', jsonb_build_object('teste', p_teste, 'pessoa', p_pessoa));
  insert into public.plt_notificacoes (destinatario_id, tipo, titulo, corpo)
  values (p_pessoa, 'espiao_convite', 'Convite para um teste',
          'Você foi chamado para um teste rápido. Use "Entrar no teste" no topo da tela; o que acontece lá não afeta o trabalho de ninguém.');
  perform set_config('plt.espiao_fora', '', true);
end $$;

-- A lista dos testes abertos (só o dono): quem está dentro, desde quando, quanto
-- ocupa e se está esquecido (24 h sem nenhuma gravação — provisória 2: a tela
-- encerra sozinha os esquecidos quando o dono abre o modo espião).
create or replace function public.plt_fn_espiao_testes() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v jsonb;
begin
  perform plt_privado.fn_exigir(array['super.espiao'], 'Só o dono vê os testes.');
  select coalesce(jsonb_agg(t order by t.desde desc), '[]') into v
    from (
      select a.contexto ->> 'teste' as id, a.criado_em as desde,
             (select coalesce(jsonb_agg(jsonb_build_object('id', u.id, 'nome', u.nome, 'temporaria', u.espiao is not null) order by u.nome), '[]')
                from public.plt_usuarios u where u.espiao_sessao = (a.contexto ->> 'teste')::uuid) as dentro,
             (select coalesce(jsonb_agg(distinct c.contexto ->> 'pessoa'), '[]')
                from public.plt_logs_atividade c
               where c.acao = 'espiao_convite' and c.espiao is null and c.contexto ->> 'teste' = a.contexto ->> 'teste') as convidados,
             plt_privado.fn_espiao_contagem((a.contexto ->> 'teste')::uuid) as ocupa,
             coalesce((select max(l.criado_em) from public.plt_logs_atividade l where l.espiao = (a.contexto ->> 'teste')::uuid), a.criado_em)
               < now() - interval '24 hours' as esquecido
        from public.plt_logs_atividade a
       where a.acao = 'espiao_aberto' and a.espiao is null
         and plt_privado.fn_espiao_aberto((a.contexto ->> 'teste')::uuid)
    ) t;
  return v;
end $$;

-- A conta temporária: a função do servidor cria o login e chama esta porta (só a
-- chave de serviço). Nasce dentro do teste, marcada; não aparece para quem está fora.
create or replace function public.plt_fn_espiao_conta_registrar(
  p_auth uuid, p_teste uuid, p_nome text, p_usuario text, p_cargo_id bigint, p_setores bigint[] default '{}')
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
begin
  if not plt_privado.fn_espiao_aberto(p_teste) then
    raise exception 'Este teste não está mais aberto.' using errcode = 'check_violation';
  end if;
  if (select c.nivel from public.plt_cargos c where c.id = p_cargo_id and c.tipo = 'cargo') in ('super_admin') or p_cargo_id is null then
    raise exception 'Escolha um cargo para a conta de teste.' using errcode = 'check_violation';
  end if;
  insert into public.plt_usuarios (auth_user_id, nome, email, cpf, usuario, cargo_id, senha_padrao, espiao, espiao_sessao)
  values (p_auth, p_nome, p_usuario || '@teste.espiao', '9' || lpad((floor(random() * 1e10))::bigint::text, 10, '0'),
          p_usuario, p_cargo_id, false, p_teste, p_teste)
  returning id into v_id;
  insert into public.plt_usuario_setores (usuario_id, setor_id)
  select v_id, s from unnest(coalesce(p_setores, '{}')) s;
  return v_id;
end $$;

-- ENCERRAR E APAGAR DE VERDADE (só a chave de serviço, pela função do servidor,
-- que ainda apaga os logins e os arquivos). Idempotente: rodar de novo termina.
-- Devolve a contagem antes e depois, os logins e os arquivos a apagar.
create or replace function public.plt_fn_espiao_encerrar(p_teste uuid, p_quem uuid default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  r       record;
  k       record;
  v_antes jsonb := plt_privado.fn_espiao_contagem(p_teste);
  v_logins uuid[];
  v_arquivos text[];
  v_das_contas text[] := '{}';
  v_temp  uuid[];
  v_n     bigint;
  v_volta integer := 0;
  v_volta2 integer;
  v_falhou boolean;
begin
  if p_teste is null then
    raise exception 'Diga qual teste.' using errcode = 'check_violation';
  end if;
  select coalesce(array_agg(u.auth_user_id) filter (where u.auth_user_id is not null), '{}'), coalesce(array_agg(u.id), '{}')
    into v_logins, v_temp from public.plt_usuarios u where u.espiao = p_teste;
  select coalesce(array_agg(x), '{}') into v_arquivos from (
    -- (a cópia do "Copiar para o teste" aponta para o arquivo do real: esse fica)
    select a.caminho as x from public.plt_anexos a where a.espiao = p_teste
       and not exists (select 1 from public.plt_anexos ar where ar.caminho = a.caminho and ar.espiao is null)
    union all select a.miniatura from public.plt_anexos a where a.espiao = p_teste and a.miniatura is not null
       and not exists (select 1 from public.plt_anexos ar where ar.miniatura = a.miniatura and ar.espiao is null)
    union all select c.caminho from public.plt_chat_arquivos c where c.espiao = p_teste
    union all select 'espiao/' || p_teste::text || '/') z;

  -- os arquivos que as contas temporárias mandaram (qualquer armário, registrados ou não)
  if cardinality(v_logins) > 0 and exists (select 1 from information_schema.columns c
       where c.table_schema = 'storage' and c.table_name = 'objects' and c.column_name = 'owner') then
    execute 'select coalesce(array_agg(o.bucket_id || '':'' || o.name), ''{}'') from storage.objects o where o.owner = any ($1)'
      into v_das_contas using v_logins;
  end if;

  perform set_config('plt.espiao_limpeza', 'on', true);
  -- 1 · tira os convidados de dentro (voltam ao real sozinhos)
  update public.plt_usuarios set espiao_sessao = null where espiao_sessao = p_teste and espiao is null;
  -- 2 · o que está FORA da lista mas pendurado no que vai sumir (a máquina gravou
  --     sem a marca — o cálculo do tempo, por exemplo): sai junto, em ordem
  for k in
    select distinct cl.relname as filho, a.attname as coluna, pcl.relname as pai
      from pg_constraint c
      join pg_class cl on cl.oid = c.conrelid join pg_namespace n on n.oid = cl.relnamespace
      join pg_class pcl on pcl.oid = c.confrelid
      join pg_attribute a on a.attrelid = c.conrelid and a.attnum = c.conkey[1]
     where c.contype = 'f' and n.nspname = 'public' and cardinality(c.conkey) = 1
       and (pcl.relname in (select t.tabela from plt_privado.fn_espiao_tabelas() t) or pcl.relname = 'plt_usuarios')
       and cl.relname not in (select t.tabela from plt_privado.fn_espiao_tabelas() t)
       and cl.relname <> 'plt_usuarios'
  loop
    if k.pai = 'plt_usuarios' then
      if cardinality(v_temp) > 0 then
        execute format('delete from public.%I where %I = any ($1)', k.filho, k.coluna) using v_temp;
      end if;
    else
      execute format('delete from public.%I x where x.%I in (select p.id from public.%I p where p.espiao = $1)', k.filho, k.coluna, k.pai)
        using p_teste;
    end if;
  end loop;
  -- 3 · as linhas marcadas de todas as tabelas, num comando por volta; as chaves
  --     entre elas (card ↔ evento, mensagem ↔ resposta) se resolvem nas voltas
  loop
    v_n := 0;
    for r in select * from plt_privado.fn_espiao_tabelas() loop
      begin
        execute format('with d as (delete from public.%I where espiao = $1 returning 1) select count(*) from d', r.tabela)
          into strict v_n using p_teste;
      exception when foreign_key_violation then
        v_n := -1;   -- outra tabela ainda aponta para esta: a próxima volta resolve
      end;
    end loop;
    v_volta := v_volta + 1;
    exit when (select count(*) from jsonb_object_keys(plt_privado.fn_espiao_contagem(p_teste)) k2 where k2 <> 'plt_usuarios') = 0
           or v_volta >= 6;
  end loop;
  -- 4 · as contas temporárias
  if cardinality(v_temp) > 0 then
    -- SESSAO-76c (B-X16): o que aponta para a conta temporária e ficou SEM a marca (o
    -- registro do login dela, gravado pela função do servidor; o aviso que a máquina
    -- mandou para ela) é do teste — a conta só existe dentro dele. Sai junto, em
    -- qualquer tabela, marcada ou não. Registro real não aponta para conta temporária.
    for v_volta2 in 1 .. 4 loop
      v_falhou := false;
      for k in
        select distinct cl.relname as filho, a.attname as coluna
          from pg_constraint c
          join pg_class cl on cl.oid = c.conrelid join pg_namespace n on n.oid = cl.relnamespace
          join pg_attribute a on a.attrelid = c.conrelid and a.attnum = c.conkey[1]
         where c.contype = 'f' and n.nspname = 'public' and cardinality(c.conkey) = 1
           and c.confrelid = 'public.plt_usuarios'::regclass
           and cl.relname <> 'plt_usuarios'
      loop
        begin
          execute format('delete from public.%I where %I = any ($1)', k.filho, k.coluna) using v_temp;
        exception when foreign_key_violation then
          v_falhou := true;   -- outra linha ainda aponta para esta: a próxima volta resolve
        end;
      end loop;
      exit when not v_falhou;
    end loop;
    delete from public.plt_usuario_setores where usuario_id = any (v_temp);
    -- a própria pessoa temporária que outra conta temporária referencie (criada_por etc.)
    update public.plt_usuarios set espiao_sessao = null where id = any (v_temp);
    delete from public.plt_usuarios where id = any (v_temp);
  end if;
  perform set_config('plt.espiao_limpeza', '', true);

  -- o registro só para o dono: a contagem, nunca o conteúdo
  if plt_privado.fn_espiao_aberto(p_teste) then
    insert into public.plt_logs_atividade (usuario_id, acao, contexto)
    values (coalesce(p_quem, plt_privado.fn_usuario_atual()), 'espiao_encerrado',
            jsonb_build_object('teste', p_teste, 'antes', v_antes, 'depois', plt_privado.fn_espiao_contagem(p_teste)));
  end if;
  return jsonb_build_object('antes', v_antes, 'depois', plt_privado.fn_espiao_contagem(p_teste),
                            'logins', to_jsonb(v_logins), 'arquivos', to_jsonb(v_arquivos),
                            'arquivos_das_contas', to_jsonb(v_das_contas), 'voltas', v_volta);
end $$;

-- A Equipe: a conta temporária não aparece para quem está fora; a "última atividade"
-- não conta o que se fez dentro de um teste (partiu da versão da SESSAO-74).
create or replace function public.plt_fn_equipe_abertura() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_eu    uuid := plt_privado.fn_usuario_atual();
  v_teste uuid := plt_privado.fn_espiao_atual();
  v_super boolean := plt_privado.fn_sou_super();
  v_todos boolean;
begin
  if v_eu is null or not plt_privado.fn_pode('configuracoes.equipe.ver') then
    raise exception 'Você não tem acesso à equipe.' using errcode = 'insufficient_privilege';
  end if;
  -- o admin vê todo mundo (só mexe em quem está abaixo); o gestor, só o time dele
  select u.nivel in ('super_admin', 'admin') into v_todos from public.plt_usuarios u where u.id = v_eu;
  return jsonb_build_object(
    'areas', plt_privado.fn_areas_lista(),
    'niveis', plt_privado.fn_niveis_que_posso(),
    'posso_dar', to_jsonb(plt_privado.fn_permissoes_que_posso_dar(v_eu)),
    'cargos', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'nome', c.nome, 'nivel', c.nivel, 'area', c.area, 'modo', c.modo)
                                         order by plt_privado.fn_nivel_ordem(c.nivel) desc, c.nome)
                          from plt_privado.fn_cargos_visiveis() c
                         where c.arquivado_em is null and plt_privado.fn_posso_dar_cargo(c.id)), '[]'::jsonb),
    'setores_que_giro', to_jsonb(array(select plt_privado.fn_setores_que_giro('configuracoes.equipe.cadastrar', 'configuracoes.equipe.vinculos'))),
    -- a conta do tablet de cada setor é do APARELHO, não de uma pessoa (E-114)
    'pessoas', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', u.id, 'nome', u.nome, 'usuario', u.usuario, 'email', u.email, 'telefone', u.telefone,
               'matricula', u.matricula, 'senha_padrao', u.senha_padrao, 'ativo', u.ativo, 'arquivado_em', u.arquivado_em,
               'foto_caminho', u.foto_caminho, 'conta_teste', u.conta_teste,
               'nivel', case when escondido then 'admin' else u.nivel end,
               'areas', case when escondido then (select to_jsonb(array[a.area]) from public.plt_cargos a where a.chave = 'admin' and a.tipo = 'cargo') else to_jsonb(u.areas) end,
               'cargo_id', case when escondido then plt_privado.fn_cargo_da_chave('admin') else u.cargo_id end,
               'cargo', case when escondido then (select a.nome from public.plt_cargos a where a.chave = 'admin' and a.tipo = 'cargo') else c.nome end,
               'personalizado', not escondido and (cardinality(u.permissoes_extra) + cardinality(u.permissoes_tiradas) > 0),
               'ultima_atividade', (select max(l.criado_em) from public.plt_logs_atividade l where l.usuario_id = u.id and (l.espiao is null or l.espiao = v_teste)),
               'pode_mexer', u.id <> v_eu and plt_privado.fn_usuario_alcanca(v_eu, u.id),
               'setores', coalesce((select jsonb_agg(jsonb_build_object('setor_id', us.setor_id, 'nome', s.nome, 'gestor', us.lider_do_setor) order by s.ordem, s.id)
                                      from public.plt_usuario_setores us join public.plt_setores s on s.id = us.setor_id
                                     where us.usuario_id = u.id), '[]'::jsonb))
             order by u.nome, u.id)
        from public.plt_usuarios u
        left join public.plt_cargos c on c.id = u.cargo_id
        cross join lateral (select u.nivel = 'super_admin' and not v_super as escondido) e
       where not u.conta_tablet
         -- SESSAO-75: a conta temporária do modo espião só existe dentro do teste dela
         and (u.espiao is null or u.espiao = v_teste)
         and (v_todos or u.id = v_eu or plt_privado.fn_usuario_alcanca(v_eu, u.id))), '[]'::jsonb));
end $$;

revoke all on function public.plt_fn_espiao_abrir(), public.plt_fn_espiao_entrar(uuid), public.plt_fn_espiao_voltar(),
  public.plt_fn_espiao_convidar(uuid, uuid), public.plt_fn_espiao_testes(),
  public.plt_fn_espiao_conta_registrar(uuid, uuid, text, text, bigint, bigint[]), public.plt_fn_espiao_encerrar(uuid, uuid)
from public, anon, authenticated;
grant execute on function public.plt_fn_espiao_abrir(), public.plt_fn_espiao_entrar(uuid), public.plt_fn_espiao_voltar(),
  public.plt_fn_espiao_convidar(uuid, uuid), public.plt_fn_espiao_testes() to authenticated;
grant execute on function public.plt_fn_espiao_conta_registrar(uuid, uuid, text, text, bigint, bigint[]),
  public.plt_fn_espiao_encerrar(uuid, uuid) to service_role;
