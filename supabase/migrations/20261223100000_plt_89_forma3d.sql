-- ============================================================================
-- SESSAO-89 · FÁBRICA › PRODUTOS — O VISUALIZADOR 3D (etapa 1 de 6): A FORMA 3D
-- NUM ARQUIVO PRÓPRIO. Vem depois da 88 (20261222110000).
--
-- Só ESTRUTURA (nenhuma linha que já existe muda; o caminho da forma 3D das
-- versões 0 dos 5 modelos dos anexos entra pelo roteiro
-- scripts/produtos/carga-3d-inicial.mjs, que o publicador roda depois — dado
-- autorizado pelo dono em 23/12, 10:50, "Carregar os 5 já"):
--   1 · a coluna `forma3d_caminho` na versão (onde está o arquivo da forma 3D,
--       compactado, no armário privado `plt-modelos`; vazia quando não há);
--   2 · a exceção MÍNIMA na guarda da versão: pôr a forma onde não havia, uma vez,
--       só em versão da carga inicial. Todo o resto continua imutável;
--   3 · a porta recebe (`plt_fn_modelo_receber`) grava também o caminho da forma;
--   4 · as duas portas da carga do 3D (só a chave de serviço);
--   5 · a regra de leitura do arquivo da forma no armário: só quem tem "ver
--       modelos" (a permissão da 88 — nenhuma nova), nunca o visitante, só o
--       arquivo de uma versão que a pessoa enxerga (o espião filtra);
--   6 · as portas da tela dizem se há 3D (a lista com o selo e o filtro "Com 3D",
--       o detalhe por versão, os produtos do Tiny) e a porta do endereço próprio
--       do 3D (qual versão vale).
-- Recriadas a partir da versão viva (a da 88): plt_fn_modelo_receber,
-- plt_fn_modelos_lista, plt_fn_modelo_detalhe, plt_fn_modelos_produtos e a guarda.
-- ============================================================================

-- ------------------------------------------------- 1 · a coluna
alter table public.plt_modelo_versoes add column if not exists forma3d_caminho text;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'plt_modelo_versoes_forma3d_ck') then
    -- a coluna nasce vazia em todas as linhas: validar é instantâneo
    alter table public.plt_modelo_versoes add constraint plt_modelo_versoes_forma3d_ck
      check (forma3d_caminho is null
             or (char_length(forma3d_caminho) <= 300
                 and forma3d_caminho ~ '^formas/[a-z0-9-]{4,40}/v[0-9]{1,7}-[0-9a-f]{16}\.json\.gz$'));
  end if;
end;
$$;
comment on column public.plt_modelo_versoes.forma3d_caminho is
  'SESSAO-89: onde está a forma 3D desta versão (formas/<código>/v<versão>-<impressão da forma>.json.gz, compactada, no armário privado plt-modelos). Vazia = sem 3D. Só se escreve ao receber o pacote ou, uma vez, na carga do 3D da versão 0 (a guarda).';
-- um arquivo, uma versão (a regra do armário procura por ele)
create unique index if not exists plt_modelo_versoes_forma3d_uq on public.plt_modelo_versoes (forma3d_caminho)
  where forma3d_caminho is not null;
-- "tem 3D?" e "a mais nova com 3D" por modelo (a lista, o filtro e o endereço do 3D)
create index if not exists plt_modelo_versoes_com_3d_idx on public.plt_modelo_versoes (modelo_id, recebida_em desc, id desc)
  where forma3d_caminho is not null;

-- ------------------------------------------------- 2 · a guarda (a exceção mínima)
-- O conteúdo da versão nunca muda; a situação só anda para a frente. A ÚNICA
-- exceção nova: a forma 3D entra onde não havia, uma vez, na versão da carga inicial.
create or replace function plt_privado.fn_modelo_versao_guarda()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if tg_op = 'DELETE' then
    if old.espiao is not null and current_setting('plt.espiao_limpeza', true) = 'on' then
      return old;
    end if;
    raise exception 'A versão do modelo não se apaga: recuse ou deixe ser substituída.' using errcode = 'restrict_violation';
  end if;
  if (new.codigo_recebido, new.versao, new.origem, new.nome, new.linha, new.alterado_em, new.impressao,
      new.tamanho_bytes, new.arquivo_caminho, new.foto_caminho, new.resumo, new.chave_id, new.recebida_em)
     is distinct from
     (old.codigo_recebido, old.versao, old.origem, old.nome, old.linha, old.alterado_em, old.impressao,
      old.tamanho_bytes, old.arquivo_caminho, old.foto_caminho, old.resumo, old.chave_id, old.recebida_em) then
    raise exception 'O conteúdo de uma versão recebida não muda. Mande uma versão nova.' using errcode = 'restrict_violation';
  end if;
  -- SESSAO-89: só "pôr a forma onde não havia, na carga inicial" (a carga do 3D)
  if new.forma3d_caminho is distinct from old.forma3d_caminho
     and not (old.forma3d_caminho is null and new.forma3d_caminho is not null and old.origem = 'carga_inicial') then
    raise exception 'A forma 3D de uma versão não muda: só entra uma vez, na versão da carga inicial que não tinha.'
      using errcode = 'restrict_violation';
  end if;
  if new.modelo_id is distinct from old.modelo_id and coalesce(current_setting('plt.modelo_unir', true), '') <> 'on' then
    raise exception 'A versão só muda de modelo pela união.' using errcode = 'restrict_violation';
  end if;
  if new.situacao is distinct from old.situacao
     and not ((old.situacao = 'pendente' and new.situacao in ('aprovada', 'recusada', 'substituida'))
              or (old.situacao = 'aprovada' and new.situacao = 'substituida')) then
    raise exception 'A situação da versão não pode ir de % para %.', old.situacao, new.situacao using errcode = 'restrict_violation';
  end if;
  return new;
end;
$$;
revoke all on function plt_privado.fn_modelo_versao_guarda() from public, anon, authenticated;

-- ------------------------------------------------- a versão do 3D que vale
-- A aprovada, se tem forma; senão, a mais nova que tem forma (o selo da situação
-- vai junto para a tela). Nulo = o modelo ainda não tem 3D. O espião filtra.
create or replace function plt_privado.fn_modelo_forma3d_vale(p_modelo_id bigint)
returns bigint
language sql stable
security definer
set search_path = public, pg_temp
as $$
  select coalesce(
    (select v.id from public.plt_modelo_versoes v
      where v.modelo_id = p_modelo_id and v.situacao = 'aprovada' and v.forma3d_caminho is not null
        and (v.espiao is null or v.espiao = plt_privado.fn_espiao_atual())
      limit 1),
    (select v.id from public.plt_modelo_versoes v
      where v.modelo_id = p_modelo_id and v.forma3d_caminho is not null
        and (v.espiao is null or v.espiao = plt_privado.fn_espiao_atual())
      order by v.recebida_em desc, v.id desc
      limit 1))
$$;
revoke all on function plt_privado.fn_modelo_forma3d_vale(bigint) from public, anon, authenticated;

-- ------------------------------------------------- 3 · a porta recebe (da 88 + o caminho da forma)
-- p: {codigo, versao, nome, linha, alterado_em, origem, impressao, tamanho_bytes,
--     arquivo_caminho, foto_caminho, forma3d_caminho, resumo, chave_id}
create or replace function public.plt_fn_modelo_receber(p jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_codigo text := p ->> 'codigo';
  v_versao int := (p ->> 'versao')::int;
  v_origem text := p ->> 'origem';
  v_resumo jsonb := p -> 'resumo';
  v_situacao text;
  v_modelo bigint;
  v_mesma record;
  v_ultima int;
  v_id bigint;
begin
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião não se recebe modelo.' using errcode = 'insufficient_privilege';
  end if;
  if v_codigo is null or v_versao is null or v_origem is null or v_resumo is null then
    raise exception 'Pacote incompleto para gravar.' using errcode = '22023';
  end if;
  -- um envio por código de cada vez (o repetido simultâneo não duplica)
  perform pg_advisory_xact_lock(hashtextextended('plt_modelo:' || v_codigo, 0));

  select v.id, v.impressao, v.situacao into v_mesma from public.plt_modelo_versoes v
   where v.codigo_recebido = v_codigo and v.versao = v_versao;
  if v_mesma.id is not null then
    if v_mesma.impressao = p ->> 'impressao' then
      return jsonb_build_object('codigo', v_codigo, 'versao', v_versao, 'situacao', v_mesma.situacao, 'repetido', true);
    end if;
    raise exception 'conflito' using errcode = 'P0409',
      detail = (select max(v.versao) from public.plt_modelo_versoes v where v.codigo_recebido = v_codigo)::text;
  end if;
  select max(v.versao) into v_ultima from public.plt_modelo_versoes v where v.codigo_recebido = v_codigo;
  if v_ultima is not null and v_versao <= v_ultima then
    raise exception 'conflito' using errcode = 'P0409', detail = v_ultima::text;
  end if;

  v_modelo := plt_privado.fn_modelo_do_codigo(v_codigo);
  if v_modelo is null then
    insert into public.plt_modelos (codigo, nome, linha)
    values (v_codigo, p ->> 'nome', nullif(p ->> 'linha', ''))
    returning id into v_modelo;
  end if;

  -- sem peças = rascunho (não pode ser aprovado); com peças = esperando aprovação
  v_situacao := case when coalesce((v_resumo #>> '{pecas,linhas}')::int, 0) > 0 then 'pendente' else 'rascunho' end;

  if v_situacao = 'pendente' then
    update public.plt_modelo_versoes v set situacao = 'substituida'
     where v.modelo_id = v_modelo and v.situacao = 'pendente';
  end if;

  insert into public.plt_modelo_versoes (modelo_id, codigo_recebido, versao, situacao, origem, nome, linha,
                                         alterado_em, impressao, tamanho_bytes, arquivo_caminho, foto_caminho,
                                         forma3d_caminho, resumo, chave_id)
  values (v_modelo, v_codigo, v_versao, v_situacao, v_origem, p ->> 'nome', nullif(p ->> 'linha', ''),
          (p ->> 'alterado_em')::timestamptz, p ->> 'impressao', (p ->> 'tamanho_bytes')::int,
          p ->> 'arquivo_caminho', nullif(p ->> 'foto_caminho', ''), nullif(p ->> 'forma3d_caminho', ''),
          v_resumo, nullif(p ->> 'chave_id', '')::bigint)
  returning id into v_id;

  insert into public.plt_logs_atividade (usuario_id, acao, rota, contexto)
  values (null, 'modelo_recebido', '/fabrica/produtos/modelos',
          jsonb_build_object('modelo_id', v_modelo, 'versao_id', v_id, 'codigo', v_codigo, 'versao', v_versao,
                             'situacao', v_situacao, 'origem', v_origem, 'chave_id', p -> 'chave_id',
                             'tem_forma3d', nullif(p ->> 'forma3d_caminho', '') is not null));

  return jsonb_build_object('codigo', v_codigo, 'versao', v_versao, 'situacao', v_situacao, 'repetido', false);
end;
$$;
revoke all on function public.plt_fn_modelo_receber(jsonb) from public, anon, authenticated;
grant execute on function public.plt_fn_modelo_receber(jsonb) to service_role;

-- ------------------------------------------------- 4 · a carga do 3D (só a chave de serviço)
-- O estado da versão 0 de um código: existe? é da carga inicial? as medidas do
-- modelo (do resumo) e a forma que já tem. Só lê.
create or replace function public.plt_fn_modelo_carga3d_versao(p_codigo text)
returns jsonb
language sql stable
security definer
set search_path = public, pg_temp
as $$
  select coalesce(
    (select jsonb_build_object('existe', true, 'versao_id', v.id, 'nome', v.nome, 'origem', v.origem,
                               'situacao', v.situacao, 'medidas_mm', v.resumo -> 'medidas_mm',
                               'forma3d_caminho', v.forma3d_caminho)
       from public.plt_modelo_versoes v
      where v.codigo_recebido = p_codigo and v.versao = 0
        and (v.espiao is null or v.espiao = plt_privado.fn_espiao_atual())),
    jsonb_build_object('existe', false))
$$;
revoke all on function public.plt_fn_modelo_carga3d_versao(text) from public, anon, authenticated;
grant execute on function public.plt_fn_modelo_carga3d_versao(text) to service_role;

-- Põe o caminho da forma na versão 0 (DEPOIS do arquivo no armário). Idempotente:
-- o mesmo caminho de novo = "repetida", nada muda. Outro caminho = recusa (a guarda
-- também barra). Nada aprova, nada liga, nenhuma outra versão é tocada.
create or replace function public.plt_fn_modelo_carga3d_gravar(p_codigo text, p_caminho text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v record;
begin
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião não se carrega forma 3D.' using errcode = 'insufficient_privilege';
  end if;
  if p_caminho is null or p_caminho !~ ('^formas/' || p_codigo || '/v0-[0-9a-f]{16}\.json\.gz$') then
    raise exception 'O caminho da forma não é o da versão 0 deste código.' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('plt_modelo:' || p_codigo, 0));
  select x.id, x.modelo_id, x.origem, x.forma3d_caminho into v
    from public.plt_modelo_versoes x
   where x.codigo_recebido = p_codigo and x.versao = 0
     and (x.espiao is null or x.espiao = plt_privado.fn_espiao_atual());
  if v.id is null then
    raise exception 'O modelo % não tem a versão da carga inicial.', p_codigo using errcode = 'no_data_found';
  end if;
  if v.origem <> 'carga_inicial' then
    raise exception 'A versão 0 de % não é da carga inicial.', p_codigo using errcode = 'restrict_violation';
  end if;
  if v.forma3d_caminho = p_caminho then
    return jsonb_build_object('codigo', p_codigo, 'resultado', 'repetida');
  end if;
  if v.forma3d_caminho is not null then
    raise exception 'A versão 0 de % já tem outra forma 3D (ela não muda).', p_codigo using errcode = 'restrict_violation';
  end if;
  update public.plt_modelo_versoes x set forma3d_caminho = p_caminho where x.id = v.id;
  insert into public.plt_logs_atividade (usuario_id, acao, rota, contexto)
  values (null, 'modelo_forma3d_carregada', '/fabrica/produtos/modelos',
          jsonb_build_object('modelo_id', v.modelo_id, 'versao_id', v.id, 'codigo', p_codigo, 'versao', 0,
                             'forma3d_caminho', p_caminho));
  return jsonb_build_object('codigo', p_codigo, 'resultado', 'gravada');
end;
$$;
revoke all on function public.plt_fn_modelo_carga3d_gravar(text, text) from public, anon, authenticated;
grant execute on function public.plt_fn_modelo_carga3d_gravar(text, text) to service_role;

-- ------------------------------------------------- 5 · a regra de leitura do arquivo da forma
-- O arquivo só abre se for o de uma versão que a pessoa enxerga (o espião filtra) —
-- um arquivo solto no armário nunca abre. A permissão vem na regra (abaixo).
-- E-391: toda função de regra com execute para quem está logado.
create or replace function plt_privado.fn_modelo_forma3d_ler(p_nome text)
returns boolean
language sql stable
security definer
set search_path = public, pg_temp
as $$
  select exists (select 1 from public.plt_modelo_versoes v
                  where v.forma3d_caminho = p_nome
                    and (v.espiao is null or v.espiao = plt_privado.fn_espiao_atual()))
$$;
revoke all on function plt_privado.fn_modelo_forma3d_ler(text) from public, anon;
grant execute on function plt_privado.fn_modelo_forma3d_ler(text) to authenticated;   -- a regra chama (E-391)

do $$
begin
  if to_regclass('storage.objects') is not null and to_regprocedure('storage.foldername(text)') is not null then
    drop policy if exists plt_modelos_forma3d_ler on storage.objects;
    -- só a pasta das formas (o pacote inteiro continua sem regra: só a chave de serviço)
    create policy plt_modelos_forma3d_ler on storage.objects for select to authenticated
      using (bucket_id = 'plt-modelos'
             and (storage.foldername(name))[1] = 'formas'
             and (select plt_privado.fn_pode('produtos.modelos.ver'))
             and plt_privado.fn_modelo_forma3d_ler(name));
  end if;
end;
$$;

-- ------------------------------------------------- 6 · as portas da tela
-- A lista (da 88 + o selo "3D" e o filtro "Com 3D").
create or replace function public.plt_fn_modelos_lista(p_busca text default null, p_filtro text default null,
                                                       p_cursor_em timestamptz default null, p_cursor_id bigint default null,
                                                       p_limite integer default 50)
returns jsonb
language plpgsql stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_lim int := least(greatest(coalesce(p_limite, 50), 1), 100);
  v_busca text := nullif(plt_privado.fn_modelo_nome_normal(p_busca), '');
  v_codigo text := lower(btrim(coalesce(p_busca, '')));
  v_espiao uuid := plt_privado.fn_espiao_atual();
  v_itens jsonb;
  v_n int;
  v_ult_em timestamptz;
  v_ult_id bigint;
begin
  if not plt_privado.fn_pode('produtos.modelos.ver') then
    raise exception 'Você não tem a permissão de ver os modelos.' using errcode = 'insufficient_privilege';
  end if;
  if p_filtro is not null and p_filtro not in ('esperando', 'aprovados', 'recusados', 'rascunhos', 'sem_produto', 'com_3d') then
    raise exception 'Filtro desconhecido.' using errcode = '22023';
  end if;

  with pagina as (
    select x.* from public.plt_modelos x
     where x.unido_a_id is null
       and (x.espiao is null or x.espiao = v_espiao)
       and (v_busca is null or x.nome_normal like '%' || v_busca || '%' or x.codigo = v_codigo)
       and (p_filtro is null
            or (p_filtro = 'esperando' and x.versao_pendente_id is not null)
            or (p_filtro = 'aprovados' and x.versao_aprovada_id is not null)
            or (p_filtro = 'recusados' and x.situacao = 'recusada')
            or (p_filtro = 'rascunhos' and x.situacao = 'rascunho')
            or (p_filtro = 'sem_produto' and x.produtos_ligados = 0)
            or (p_filtro = 'com_3d' and exists (select 1 from public.plt_modelo_versoes f
                                                 where f.modelo_id = x.id and f.forma3d_caminho is not null
                                                   and (f.espiao is null or f.espiao = v_espiao))))
       and (p_cursor_em is null or (x.chegou_em, x.id) < (p_cursor_em, coalesce(p_cursor_id, 0)))
     order by x.chegou_em desc, x.id desc
     limit v_lim + 1)
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', m.id, 'codigo', m.codigo, 'nome', m.nome, 'linha', m.linha, 'foto', m.foto_caminho,
           'versao', u.versao, 'situacao', m.situacao, 'versao_aprovada', a.versao,
           'esperando', m.versao_pendente_id is not null,
           'produtos_ligados', m.produtos_ligados, 'chegou_em', m.chegou_em,
           'tem_3d', exists (select 1 from public.plt_modelo_versoes f
                              where f.modelo_id = m.id and f.forma3d_caminho is not null
                                and (f.espiao is null or f.espiao = v_espiao)))
           order by m.chegou_em desc, m.id desc), '[]'::jsonb),
         count(*)
    into v_itens, v_n
    from pagina m
    left join public.plt_modelo_versoes u on u.id = m.ultima_versao_id
    left join public.plt_modelo_versoes a on a.id = m.versao_aprovada_id;

  if v_n > v_lim then
    v_itens := v_itens - v_lim;
    v_ult_em := (v_itens -> (v_lim - 1) ->> 'chegou_em')::timestamptz;
    v_ult_id := (v_itens -> (v_lim - 1) ->> 'id')::bigint;
  end if;

  return jsonb_build_object(
    'itens', v_itens,
    'proximo', case when v_ult_id is not null then jsonb_build_object('em', v_ult_em, 'id', v_ult_id) end,
    'esperando', (select count(*) from public.plt_modelos x
                   where x.unido_a_id is null and x.versao_pendente_id is not null
                     and (x.espiao is null or x.espiao = v_espiao)));
end;
$$;
revoke all on function public.plt_fn_modelos_lista(text, text, timestamptz, bigint, integer) from public, anon;
grant execute on function public.plt_fn_modelos_lista(text, text, timestamptz, bigint, integer) to authenticated;

-- O detalhe (da 88 + o caminho da forma em cada versão e o 3D que vale). O detalhe
-- já diz se há 3D: nenhuma leitura a mais para o botão aparecer.
create or replace function public.plt_fn_modelo_detalhe(p_modelo_id bigint)
returns jsonb
language plpgsql stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_m record;
  v_versoes int;
  v_unidos jsonb;
  v_3d bigint;
begin
  if not plt_privado.fn_pode('produtos.modelos.ver') then
    raise exception 'Você não tem a permissão de ver os modelos.' using errcode = 'insufficient_privilege';
  end if;
  select x.* into v_m from public.plt_modelos x
   where x.id = p_modelo_id and (x.espiao is null or x.espiao = plt_privado.fn_espiao_atual());
  if v_m.id is null then
    raise exception 'Modelo não encontrado.' using errcode = 'no_data_found';
  end if;
  select count(*) into v_versoes from public.plt_modelo_versoes x where x.modelo_id = v_m.id;
  select coalesce(jsonb_agg(x.codigo order by x.unido_em), '[]'::jsonb) into v_unidos
    from public.plt_modelos x
   where x.unido_a_id = v_m.id and (x.espiao is null or x.espiao = plt_privado.fn_espiao_atual());
  v_3d := plt_privado.fn_modelo_forma3d_vale(v_m.id);

  return jsonb_build_object(
    'modelo', jsonb_build_object('id', v_m.id, 'codigo', v_m.codigo, 'nome', v_m.nome, 'linha', v_m.linha,
                                 'situacao', v_m.situacao, 'foto', v_m.foto_caminho, 'chegou_em', v_m.chegou_em,
                                 'produtos_ligados', v_m.produtos_ligados,
                                 'unido_a', (select x.codigo from public.plt_modelos x where x.id = v_m.unido_a_id)),
    'unidos', v_unidos,
    -- "Unir" só na primeira versão de um código novo: uma versão só, nenhuma
    -- aprovada, nenhum produto ligado, ninguém unido a ele
    'pode_unir', v_m.unido_a_id is null and v_versoes = 1 and v_m.versao_aprovada_id is null
                 and v_m.produtos_ligados = 0 and jsonb_array_length(v_unidos) = 0,
    'versoes', (select coalesce(jsonb_agg(jsonb_build_object(
                  'id', x.id, 'codigo', x.codigo_recebido, 'versao', x.versao, 'situacao', x.situacao,
                  'origem', x.origem, 'nome', x.nome, 'recebida_em', x.recebida_em, 'alterado_em', x.alterado_em,
                  'tamanho_bytes', x.tamanho_bytes, 'chave', c.nome, 'decidida_em', x.decidida_em,
                  'decidida_por', u.nome, 'motivo', x.motivo, 'forma3d', x.forma3d_caminho)
                  order by x.recebida_em desc, x.id desc), '[]'::jsonb)
                  from (select v.* from public.plt_modelo_versoes v
                         where v.modelo_id = v_m.id and (v.espiao is null or v.espiao = plt_privado.fn_espiao_atual())
                         order by v.recebida_em desc, v.id desc limit 50) x
                  left join public.plt_chaves_api c on c.id = x.chave_id
                  left join public.plt_usuarios u on u.id = x.decidida_por),
    'pendente', (select jsonb_build_object('id', x.id, 'versao', x.versao, 'resumo', x.resumo, 'forma3d', x.forma3d_caminho)
                   from public.plt_modelo_versoes x where x.id = v_m.versao_pendente_id),
    'aprovada', (select jsonb_build_object('id', x.id, 'versao', x.versao, 'resumo', x.resumo, 'decidida_em', x.decidida_em,
                                           'forma3d', x.forma3d_caminho)
                   from public.plt_modelo_versoes x where x.id = v_m.versao_aprovada_id),
    'ultima', (select jsonb_build_object('id', x.id, 'versao', x.versao, 'resumo', x.resumo, 'forma3d', x.forma3d_caminho)
                 from public.plt_modelo_versoes x where x.id = v_m.ultima_versao_id),
    -- o 3D que vale (a aprovada; sem ela, a mais nova com forma) — nulo = sem 3D
    'forma3d', (select jsonb_build_object('versao_id', x.id, 'versao', x.versao, 'situacao', x.situacao,
                                          'caminho', x.forma3d_caminho)
                  from public.plt_modelo_versoes x where x.id = v_3d),
    'produtos', (select coalesce(jsonb_agg(jsonb_build_object(
                   'tiny_id', l.produto_tiny_id, 'descricao', pr.descricao, 'codigo', pr.codigo,
                   'imagem', pr.imagem_caminho, 'ligado_em', l.ligado_em, 'ligado_por', u.nome,
                   'pela_sugestao', l.pela_sugestao) order by pr.descricao), '[]'::jsonb)
                   from public.plt_modelo_produtos l
                   left join public.produtos pr on pr.tiny_id = l.produto_tiny_id
                   left join public.plt_usuarios u on u.id = l.ligado_por
                  where l.modelo_id = v_m.id and l.desligado_em is null
                    and (l.espiao is null or l.espiao = plt_privado.fn_espiao_atual())));
end;
$$;
revoke all on function public.plt_fn_modelo_detalhe(bigint) from public, anon;
grant execute on function public.plt_fn_modelo_detalhe(bigint) to authenticated;

-- O endereço próprio do 3D (/fabrica/produtos/modelos/<código>/3d[?versao=n]):
-- numa leitura, o modelo (o nome e a foto para o aviso) e a forma da versão pedida
-- ou da que vale. Segue a união (o código unido abre o modelo de destino).
create or replace function public.plt_fn_modelo_forma3d(p_codigo text, p_versao integer default null)
returns jsonb
language plpgsql stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_m record;
  v_id bigint;
  v_f record;
begin
  if not plt_privado.fn_pode('produtos.modelos.ver') then
    raise exception 'Você não tem a permissão de ver os modelos.' using errcode = 'insufficient_privilege';
  end if;
  select x.id, x.codigo, x.nome, x.foto_caminho into v_m from public.plt_modelos x
   where x.id = plt_privado.fn_modelo_do_codigo(lower(btrim(coalesce(p_codigo, ''))))
     and (x.espiao is null or x.espiao = plt_privado.fn_espiao_atual());
  if v_m.id is null then
    raise exception 'Modelo não encontrado.' using errcode = 'no_data_found';
  end if;
  if p_versao is null then
    v_id := plt_privado.fn_modelo_forma3d_vale(v_m.id);
  else
    select v.id into v_id from public.plt_modelo_versoes v
     where v.modelo_id = v_m.id and v.versao = p_versao
       and (v.espiao is null or v.espiao = plt_privado.fn_espiao_atual())
     order by v.recebida_em desc, v.id desc
     limit 1;
  end if;
  select v.id, v.versao, v.situacao, v.forma3d_caminho into v_f from public.plt_modelo_versoes v where v.id = v_id;
  return jsonb_build_object(
    'modelo', jsonb_build_object('id', v_m.id, 'codigo', v_m.codigo, 'nome', v_m.nome, 'foto', v_m.foto_caminho),
    'versao_existe', v_f.id is not null,
    'forma3d', case when v_f.forma3d_caminho is not null
                    then jsonb_build_object('versao_id', v_f.id, 'versao', v_f.versao, 'situacao', v_f.situacao,
                                            'caminho', v_f.forma3d_caminho) end);
end;
$$;
revoke all on function public.plt_fn_modelo_forma3d(text, integer) from public, anon;
grant execute on function public.plt_fn_modelo_forma3d(text, integer) to authenticated;

-- A aba "Produtos do Tiny" (da 88 + o modelo ligado diz se tem 3D).
create or replace function public.plt_fn_modelos_produtos(p_busca text default null, p_sem_modelo boolean default false,
                                                          p_cursor_desc text default null, p_cursor_id bigint default null,
                                                          p_limite integer default 50, p_parecido_com bigint default null)
returns jsonb
language plpgsql stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_lim int := least(greatest(coalesce(p_limite, 50), 1), 100);
  v_busca text := nullif(btrim(coalesce(p_busca, '')), '');
  v_alvo text;
  v_itens jsonb;
  v_n int;
  v_ult_desc text;
  v_ult_id bigint;
  v_contas jsonb;
begin
  if not plt_privado.fn_pode_alguma(array['produtos.modelos.ver', 'produtos.modelos.ligar']) then
    raise exception 'Você não tem a permissão de ver os modelos.' using errcode = 'insufficient_privilege';
  end if;
  if p_parecido_com is not null and v_busca is null then
    select x.nome into v_alvo from public.plt_modelos x
     where x.id = p_parecido_com and (x.espiao is null or x.espiao = plt_privado.fn_espiao_atual());
  end if;

  -- (o nome normalizado e a sugestão só para as linhas da página: a ordem e o
  -- filtro trabalham sobre a descrição crua — E-65: nada de função cara por linha)
  with base as (
    select pr.tiny_id, pr.codigo, pr.descricao, pr.imagem_caminho, l.modelo_id
      from public.produtos pr
      left join public.plt_modelo_produtos l
        on l.produto_tiny_id = pr.tiny_id and l.desligado_em is null
       and (l.espiao is null or l.espiao = plt_privado.fn_espiao_atual())
     where pr.tipo_estoque_efetivo = 'movel' and pr.situacao = 'A'
       and not exists (select 1 from public.plt_produtos_excluidos_tiny xp where xp.tiny_id = pr.tiny_id)
       and (v_busca is null or pr.descricao ilike '%' || v_busca || '%' or pr.codigo ilike v_busca || '%')
       and (not coalesce(p_sem_modelo, false) or l.id is null)
       and (v_alvo is not null
            or p_cursor_desc is null
            or (pr.descricao, pr.tiny_id) > (p_cursor_desc, coalesce(p_cursor_id, 0)))
     order by case when v_alvo is not null then extensions.similarity(pr.descricao, v_alvo) end desc nulls last,
              pr.descricao, pr.tiny_id
     limit v_lim + 1
  ), pagina as (
    select b.*, plt_privado.fn_modelo_nome_normal(plt_privado.fn_produto_sem_cor(b.descricao)) as alvo,
           case when v_alvo is not null then extensions.similarity(b.descricao, v_alvo) end as perto
      from base b
  ), sugestoes as (
    -- a sugestão UMA vez por nome (as cores do mesmo móvel têm o mesmo nome sem a cor),
    -- só para as linhas sem modelo da página (o "mais parecido" pelo índice GiST — A-370)
    select a.alvo, y.id, y.codigo, y.nome, y.nota
      from (select distinct q.alvo from pagina q where q.modelo_id is null and q.alvo <> '') a
      cross join lateral (
        select x.id, x.codigo, x.nome, extensions.similarity(x.nome_normal, a.alvo) as nota
          from public.plt_modelos x
         where x.unido_a_id is null and (x.espiao is null or x.espiao = plt_privado.fn_espiao_atual())
         order by x.nome_normal operator(extensions.<->) a.alvo
         limit 1) y
     where y.nota >= 0.5
  )
  select coalesce(jsonb_agg(jsonb_build_object(
           'tiny_id', p.tiny_id, 'codigo', p.codigo, 'descricao', p.descricao, 'imagem', p.imagem_caminho,
           'modelo', case when m.id is not null then jsonb_build_object(
                       'id', m.id, 'codigo', m.codigo, 'nome', m.nome,
                       'tem_3d', exists (select 1 from public.plt_modelo_versoes f
                                          where f.modelo_id = m.id and f.forma3d_caminho is not null
                                            and (f.espiao is null or f.espiao = plt_privado.fn_espiao_atual()))) end,
           'sugestao', case when m.id is null and s.id is not null
                            then jsonb_build_object('id', s.id, 'codigo', s.codigo, 'nome', s.nome, 'nota', round(s.nota::numeric, 2)) end)
           order by p.perto desc nulls last, p.descricao, p.tiny_id), '[]'::jsonb),
         count(*)
    into v_itens, v_n
    from pagina p
    left join public.plt_modelos m on m.id = p.modelo_id
    left join sugestoes s on p.modelo_id is null and s.alvo = p.alvo;

  if v_n > v_lim then
    v_itens := v_itens - v_lim;
    if v_alvo is null then
      v_ult_desc := v_itens -> (v_lim - 1) ->> 'descricao';
      v_ult_id := (v_itens -> (v_lim - 1) ->> 'tiny_id')::bigint;
    end if;
  end if;

  if p_cursor_desc is null and v_alvo is null then
    select jsonb_build_object('com_modelo', count(*) filter (where l.id is not null),
                              'sem_modelo', count(*) filter (where l.id is null))
      into v_contas
      from public.produtos pr
      left join public.plt_modelo_produtos l
        on l.produto_tiny_id = pr.tiny_id and l.desligado_em is null
       and (l.espiao is null or l.espiao = plt_privado.fn_espiao_atual())
     where pr.tipo_estoque_efetivo = 'movel' and pr.situacao = 'A'
       and not exists (select 1 from public.plt_produtos_excluidos_tiny xp where xp.tiny_id = pr.tiny_id);
  end if;

  return jsonb_build_object(
    'itens', v_itens,
    'proximo', case when v_ult_id is not null then jsonb_build_object('descricao', v_ult_desc, 'id', v_ult_id) end,
    'contas', v_contas);
end;
$$;
revoke all on function public.plt_fn_modelos_produtos(text, boolean, text, bigint, integer, bigint) from public, anon;
grant execute on function public.plt_fn_modelos_produtos(text, boolean, text, bigint, integer, bigint) to authenticated;
