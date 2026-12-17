-- ============================================================================
-- SESSAO-81 · 6 · A LIMPEZA DAS COLUNAS ANTIGAS, PARTE 2: APAGA AS QUATRO COLUNAS
--
-- AUTORIZAÇÃO DO DONO (14/12/2026, 04:56, chat do Cowork): "4 - Pode avaliar a
-- limpeza agora, nao teremos volta por enquanto, salva num backup aqui na minha
-- maquina". Fecha a D-545. É a ÚNICA atualização da SESSAO-81 que apaga dado: as
-- colunas papel, modulos, super_admin e pode_auxiliar de plt_usuarios (e o que
-- depende delas: o índice plt_usuarios_papel_idx, a restrição
-- plt_usuarios_papel_check, os valores padrão e as permissões de coluna).
--
-- NÃO sai: conta_tablet (a marca "esta conta é um aparelho") e, em
-- plt_usuario_setores, lider_do_setor (a marca "gestor deste setor" do modelo novo).
--
-- O backup (pedido do dono) é tirado pelo publicador logo antes, fora do repositório.
-- Sozinha num arquivo, a última do banco. Antes de apagar, confere que nenhuma
-- função dos esquemas public e plt_privado (nem regra de leitura) ainda cita as
-- colunas — ignorando comentário e texto entre aspas — e FALHA SEM APAGAR se achar.
-- Rodar de novo, com as colunas já apagadas, não faz nada.
-- ============================================================================

-- O guarda (fica no banco: a bateria das permissões pergunta a ele também).
-- Devolve "função: coluna" de cada citação às colunas antigas de plt_usuarios.
-- "papel" também é coluna de outras tabelas (o papel na conversa do chat, na equipe
-- do tempo): só conta quando a citação é da pessoa (o apelido de plt_usuarios, a
-- variável do tipo da linha, o new/old do gatilho da tabela, a lista de colunas do
-- insert, o set do update, ou o nome solto numa função que só lê plt_usuarios).
create or replace function plt_privado.fn_colunas_antigas_citadas() returns setof text
language plpgsql stable set search_path = '' as $$
declare
  v_f       record;
  v_corpo   text;
  v_apelido text[];
  v_achou   text;
  v_palavras constant text[] := array['where', 'set', 'on', 'join', 'left', 'right', 'inner', 'full', 'cross', 'natural',
    'using', 'order', 'group', 'limit', 'offset', 'values', 'for', 'returning', 'union', 'and', 'or', 'when', 'then',
    'else', 'end', 'having', 'window', 'lateral', 'except', 'intersect', 'into', 'select', 'from', 'as', 'with'];
begin
  for v_f in
    select p.oid::regprocedure::text as nome, p.prosrc as corpo,
           exists (select 1 from pg_trigger t where t.tgfoid = p.oid and t.tgrelid = 'public.plt_usuarios'::regclass) as gatilho_da_tabela
      from pg_proc p
      join pg_namespace n on n.oid = p.pronamespace
      join pg_language l on l.oid = p.prolang
     where n.nspname in ('public', 'plt_privado') and l.lanname in ('sql', 'plpgsql')
       and p.proname <> 'fn_colunas_antigas_citadas'
  loop
    -- sem comentário e sem texto entre aspas
    v_corpo := regexp_replace(v_f.corpo, '--[^\n]*', '', 'g');
    v_corpo := regexp_replace(v_corpo, '/\*.*?\*/', '', 'g');
    v_corpo := lower(regexp_replace(v_corpo, '''([^'']|'''')*''', '''''', 'g'));
    -- três delas não existem em outra tabela: qualquer citação conta
    for v_achou in select distinct m[1] from regexp_matches(v_corpo, '\m(modulos|super_admin|pode_auxiliar)\M', 'g') m loop
      return next v_f.nome || ': ' || v_achou;
    end loop;
    continue when v_corpo !~ '\mpapel\M' or (v_corpo !~ '\mplt_usuarios\M' and not v_f.gatilho_da_tabela);
    v_apelido := array(
      select distinct m[1] from regexp_matches(v_corpo, 'plt_usuarios\s+(?:as\s+)?([a-z_][a-z0-9_]*)', 'g') m
       where m[1] <> all (v_palavras)
      union
      select distinct m[1] from regexp_matches(v_corpo, '([a-z_][a-z0-9_]*)\s+(?:public\.)?plt_usuarios%rowtype', 'g') m
      union
      select 'plt_usuarios'
      union
      select x from unnest(array['new', 'old']) x where v_f.gatilho_da_tabela);
    if v_corpo ~ ('\m(' || array_to_string(v_apelido, '|') || ')\.papel\M')
       or v_corpo ~ 'plt_usuarios\s*\([^)]*\mpapel\M'
       or v_corpo ~ 'update\s+(public\.)?plt_usuarios\M[^;]*\mset\M[^;]*\mpapel\M'
       -- o nome solto (sem apelido), tirando o "as papel" de quem só dá nome a uma coluna calculada
       or (v_corpo !~ '\m(plt_chat_participantes|plt_tempo_equipe|plt_tempo_trechos|plt_tempo_montagem_pessoas|papel_no_fluxo)\M'
           and regexp_replace(v_corpo, '\mas\s+papel\M', '', 'g') ~ '(^|[^.a-z0-9_])papel\M') then
      return next v_f.nome || ': papel';
    end if;
  end loop;
  -- as regras de leitura e de gravação
  return query
    select 'regra ' || p.tablename || '.' || p.policyname || ': ' || m[1]
      from pg_policies p
     cross join lateral regexp_matches(lower(coalesce(p.qual, '') || ' ' || coalesce(p.with_check, '')),
                                       '\m(modulos|super_admin|pode_auxiliar)\M', 'g') m;
end $$;
revoke all on function plt_privado.fn_colunas_antigas_citadas() from public, anon, authenticated;
comment on function plt_privado.fn_colunas_antigas_citadas() is
  'SESSAO-81: o guarda da limpeza — quem ainda cita as colunas antigas de plt_usuarios (papel, modulos, super_admin, pode_auxiliar). Vazio = limpo. A bateria das permissões pergunta a ele.';

do $apaga$
declare
  v_existem text[] := array(select a.attname::text from pg_attribute a
                              where a.attrelid = 'public.plt_usuarios'::regclass and not a.attisdropped
                                and a.attname in ('papel', 'modulos', 'super_admin', 'pode_auxiliar') order by 1);
  v_citam   text[];
begin
  if cardinality(v_existem) = 0 then
    raise notice 'SESSAO-81: as colunas antigas já não existem — nada a fazer';
    return;
  end if;
  v_citam := array(select plt_privado.fn_colunas_antigas_citadas());
  if cardinality(v_citam) > 0 then
    raise exception 'A limpeza parou SEM APAGAR: ainda há quem cite as colunas antigas → %', array_to_string(v_citam, ' | ')
      using errcode = 'object_in_use';
  end if;
  drop index if exists public.plt_usuarios_papel_idx;
  alter table public.plt_usuarios drop constraint if exists plt_usuarios_papel_check;
  alter table public.plt_usuarios
    drop column if exists papel,
    drop column if exists modulos,
    drop column if exists super_admin,
    drop column if exists pode_auxiliar;
  raise notice 'SESSAO-81: colunas apagadas: %', array_to_string(v_existem, ', ');
end $apaga$;
