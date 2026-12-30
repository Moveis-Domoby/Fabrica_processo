-- ============================================================================
-- PLATAFORMA DE PRODUÇÃO DOMOBY · SESSAO-99 — DASHBOARD COMERCIAL: "MENOS
-- COMPRADOS" SÓ COM O QUE É DO CATÁLOGO (pedido do dono em 28/12/2026)
--
-- "Precisamos ver quais sao os menos vendidos sem a lista dos personalizados
-- (…) deixar apenas o que realmente vendemos do catalogo".
--
-- O que esta atualização faz (só ACRESCENTA — nada que existe é recriado):
--   · plt_comercial_itens_venda — um item de venda por linha (o mesmo item que
--     a porta antiga conta, na mesma ordem), com o CÓDIGO do produto que só o
--     pedido do Tiny tem e a marca de personalizado. Nasce e morre junto com a
--     linha da venda pronta (plt_comercial_vendas): o gatilho novo fica NELA,
--     então a base é a mesma do quadro de hoje por construção — os mesmos
--     pedidos (sem o excluído no Tiny), a mesma data, a mesma contagem por vezes.
--   · plt_comercial_itens_catalogo — a conta pronta por (mês, código, nome):
--     vezes e última venda; mais a linha 'tudo' (o período inteiro), para o
--     "Todo o período" e a "última venda" de sempre não varrerem o histórico.
--   · plt_comercial_itens_cat_pendentes — o pedido cuja conta não deu para
--     refazer agora (à prova de falha: um erro aqui nunca derruba a gravação
--     do pedido nem a venda pronta; a próxima gravação refaz).
--   · A REGRA DO CATÁLOGO é aplicada NA LEITURA, com o cadastro de hoje
--     (mudar o tipo do produto muda a lista na próxima leitura, sem refazer nada).
--   · A porta nova public.plt_fn_comercial_menos_comprados — 30 por vez, com a
--     permissão de sempre do Dashboard comercial.
--
-- NÃO TOCA: fn_dashboard_top_items_overall, fn_dashboard_items,
-- plt_comercial_itens_mes, plt_comercial_vendas (só ganha um gatilho), as
-- funções da tela pronta (migration 86) e as tabelas da integração.
-- DADO: só o preenchimento das tabelas NOVAS (a carga no fim). Nenhum dado
-- existente muda.
-- Reaplicável (roda duas vezes seguidas sem erro e sem mudar o resultado).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1 · As tabelas novas (só a plataforma escreve; ninguém lê direto)
-- ----------------------------------------------------------------------------
create table if not exists public.plt_comercial_itens_venda (
  pedido_id     bigint  not null,          -- plt_comercial_vendas.pedido_id (= pedidos.id)
  ord           integer not null,          -- a posição do item no pedido (1, 2, 3…)
  mes           text,                      -- 'YYYY-MM' da venda (nulo = pedido sem data, como na venda pronta)
  data_compra   timestamptz,
  nome          text    not null,          -- o nome como a porta antiga conta (o digitado no pedido)
  codigo        text,                      -- o código do produto no pedido (sem espaços; nulo = sem código)
  personalizado boolean not null,          -- plt_privado.fn_eh_personalizado(nome)
  primary key (pedido_id, ord)
);

comment on table public.plt_comercial_itens_venda is
  'SESSAO-99: um item de venda do Comercial por linha, com o código do produto do pedido — nasce e morre com a linha de plt_comercial_vendas (gatilho nela). Base do "Menos comprados" só com o catálogo. Só a plataforma escreve; ninguém lê direto.';

create index if not exists plt_comercial_itens_venda_chave_idx
  on public.plt_comercial_itens_venda (mes, codigo, nome, data_compra);
create index if not exists plt_comercial_itens_venda_tudo_idx
  on public.plt_comercial_itens_venda (codigo, nome, data_compra);
create index if not exists plt_comercial_itens_venda_data_idx
  on public.plt_comercial_itens_venda (data_compra);

create table if not exists public.plt_comercial_itens_catalogo (
  mes           text    not null,          -- 'YYYY-MM', ou 'tudo' (o período inteiro, inclusive o pedido sem data)
  codigo        text    not null default '', -- '' = sem código
  nome          text    not null,
  nome_norm     text    not null,          -- plt_privado.fn_comercial_nome_norm(nome)
  personalizado boolean not null,
  vezes         integer not null default 0,
  ultima_venda  timestamptz,
  primary key (mes, codigo, nome)
);

comment on table public.plt_comercial_itens_catalogo is
  'SESSAO-99: a conta pronta do "Menos comprados" — vezes e última venda por (mês, código, nome); a linha mes = ''tudo'' é o período inteiro. Refeita no fato (gatilho em plt_comercial_vendas); a regra do catálogo é aplicada na leitura, com o cadastro de hoje.';

create index if not exists plt_comercial_itens_catalogo_codigo_idx
  on public.plt_comercial_itens_catalogo (codigo, mes) where codigo <> '';
create index if not exists plt_comercial_itens_catalogo_norm_idx
  on public.plt_comercial_itens_catalogo (nome_norm, mes);

-- A conta por CÓDIGO (só o que não é personalizado): o catálogo não cresce com
-- os pedidos, então "Só catálogo" e "Não vendeu nada" leem poucas linhas mesmo
-- com o rabo de nomes únicos crescendo.
create table if not exists public.plt_comercial_itens_codigo (
  mes           text    not null,          -- 'YYYY-MM', ou 'tudo'
  codigo        text    not null,
  vezes         integer not null default 0,
  ultima_venda  timestamptz,
  primary key (mes, codigo)
);

comment on table public.plt_comercial_itens_codigo is
  'SESSAO-99: a conta pronta por código do "Menos comprados" (só itens com código e sem personalizado) — vezes e última venda por (mês, código), mais a linha ''tudo''. Refeita no fato junto com plt_comercial_itens_catalogo.';

create index if not exists plt_comercial_itens_codigo_codigo_idx
  on public.plt_comercial_itens_codigo (codigo, mes);
create index if not exists plt_comercial_itens_venda_codigo_idx
  on public.plt_comercial_itens_venda (codigo, data_compra) where not personalizado and codigo is not null;

create table if not exists public.plt_comercial_itens_cat_pendentes (
  pedido_id   bigint primary key,
  erro        text,
  tentativas  integer not null default 0,
  em          timestamptz not null default now()
);

comment on table public.plt_comercial_itens_cat_pendentes is
  'SESSAO-99: pedido cuja conta do "Menos comprados" não deu para refazer na gravação (nunca derruba nada). A próxima gravação de venda refaz (até 5 tentativas); plt_privado.fn_comercial_cat_reconstruir refaz tudo.';

alter table public.plt_comercial_itens_venda         enable row level security;
alter table public.plt_comercial_itens_catalogo      enable row level security;
alter table public.plt_comercial_itens_codigo        enable row level security;
alter table public.plt_comercial_itens_cat_pendentes enable row level security;
revoke all on public.plt_comercial_itens_venda, public.plt_comercial_itens_catalogo, public.plt_comercial_itens_codigo,
              public.plt_comercial_itens_cat_pendentes from public, anon, authenticated;

-- ----------------------------------------------------------------------------
-- 2 · A maquinaria (plt_privado — ninguém de fora executa)
-- ----------------------------------------------------------------------------

-- O nome normalizado: minúsculas, sem acento e só letras e números ("Balcão
-- 120 x 110" = "balcao120x110"). A regra 4 compara o nome assim.
create or replace function plt_privado.fn_comercial_nome_norm(p text)
returns text
language sql
immutable
parallel safe
set search_path = public, pg_temp
as $$
  select regexp_replace(
           translate(lower(coalesce(p, '')),
                     'áàâãäåéèêëíìîïóòôõöúùûüçñýÿ',
                     'aaaaaaeeeeiiiiooooouuuucnyy'),
           '[^a-z0-9]', '', 'g');
$$;

-- Os itens de UMA venda pronta, com o código: o nome sai de itens_comprados
-- pela MESMA regra da porta antiga (fn_comercial_itens_nomes, item a item) e o
-- código, do item na mesma posição do pedido do Tiny.
create or replace function plt_privado.fn_comercial_cat_itens_de(p_pedido_id bigint)
returns table (ord integer, mes text, data_compra timestamptz, nome text, codigo text, personalizado boolean)
language sql
stable
set search_path = public, pg_temp
as $$
  select x.ord, x.mes, x.data_compra, x.nome, x.codigo, plt_privado.fn_eh_personalizado(x.nome)
    from (
      select e.ord::integer as ord, v.mes, v.data_compra,
             (plt_privado.fn_comercial_itens_nomes(jsonb_build_array(e.item)))[1] as nome,
             nullif(btrim(p.raw -> 'itens' -> (e.ord::integer - 1) -> 'item' ->> 'codigo'), '') as codigo
        from public.plt_comercial_vendas v
        left join public.pedidos p on p.id = v.pedido_id
       cross join lateral jsonb_array_elements(
               case when jsonb_typeof(v.itens_comprados) = 'array' then v.itens_comprados else '[]'::jsonb end
             ) with ordinality as e(item, ord)
       where v.pedido_id = p_pedido_id
    ) x
   where x.nome is not null;
$$;

-- Os itens [{mes, codigo, nome, personalizado, data}] agrupados por chave da
-- conta: cada item soma no mês dele e em 'tudo'.
create or replace function plt_privado.fn_comercial_cat_delta(p_itens jsonb)
returns table (mes text, codigo text, nome text, personalizado boolean, n integer, ultima timestamptz)
language sql
immutable
set search_path = public, pg_temp
as $fn$
  select k.mes, coalesce(i.codigo, ''), i.nome, bool_or(i.personalizado), count(*)::integer, max(i.data)
    from jsonb_to_recordset(p_itens) as i(mes text, codigo text, nome text, personalizado boolean, data timestamptz)
   cross join lateral (select i.mes where i.mes is not null union all select 'tudo') k(mes)
   group by k.mes, coalesce(i.codigo, ''), i.nome;
$fn$;

-- Soma (p_sinal = 1) ou tira (-1) itens das contas do mês e de 'tudo'.
-- Ao tirar, a "última venda" que saiu é recontada dos itens que ficaram.
create or replace function plt_privado.fn_comercial_cat_aplicar(p_itens jsonb, p_sinal integer)
returns void
language plpgsql
set search_path = public, pg_temp
as $fn$
begin
  if coalesce(jsonb_array_length(p_itens), 0) = 0 then
    return;
  end if;

  -- ordem fixa: duas gravações ao mesmo tempo nunca se travam em cruz
  insert into public.plt_comercial_itens_catalogo as c (mes, codigo, nome, nome_norm, personalizado, vezes, ultima_venda)
  select d.mes, d.codigo, d.nome, plt_privado.fn_comercial_nome_norm(d.nome), d.personalizado,
         d.n * p_sinal, case when p_sinal > 0 then d.ultima end
    from plt_privado.fn_comercial_cat_delta(p_itens) d
   order by d.mes, d.codigo, d.nome
  on conflict (mes, codigo, nome) do update
     set vezes = c.vezes + excluded.vezes,
         ultima_venda = case when p_sinal > 0 then greatest(c.ultima_venda, excluded.ultima_venda) else c.ultima_venda end;

  insert into public.plt_comercial_itens_codigo as c (mes, codigo, vezes, ultima_venda)
  select d.mes, d.codigo, sum(d.n)::integer * p_sinal, case when p_sinal > 0 then max(d.ultima) end
    from plt_privado.fn_comercial_cat_delta(p_itens) d
   where d.codigo <> '' and not d.personalizado
   group by d.mes, d.codigo
   order by d.mes, d.codigo
  on conflict (mes, codigo) do update
     set vezes = c.vezes + excluded.vezes,
         ultima_venda = case when p_sinal > 0 then greatest(c.ultima_venda, excluded.ultima_venda) else c.ultima_venda end;

  if p_sinal < 0 then
    with d as (select mes, codigo, max(ultima) as ultima
                 from plt_privado.fn_comercial_cat_delta(p_itens)
                where codigo <> '' and not personalizado group by mes, codigo)
    delete from public.plt_comercial_itens_codigo c
     using d where c.mes = d.mes and c.codigo = d.codigo and c.vezes <= 0;
    with d as (select mes, codigo, max(ultima) as ultima
                 from plt_privado.fn_comercial_cat_delta(p_itens)
                where codigo <> '' and not personalizado group by mes, codigo)
    update public.plt_comercial_itens_codigo c
       set ultima_venda = (
             select max(iv.data_compra)
               from public.plt_comercial_itens_venda iv
              where iv.codigo = c.codigo and not iv.personalizado
                and (c.mes = 'tudo' or iv.mes = c.mes))
      from d
     where c.mes = d.mes and c.codigo = d.codigo
       and (c.ultima_venda is null or d.ultima is null or c.ultima_venda <= d.ultima);

    delete from public.plt_comercial_itens_catalogo c
     using plt_privado.fn_comercial_cat_delta(p_itens) d
     where c.mes = d.mes and c.codigo = d.codigo and c.nome = d.nome and c.vezes <= 0;
    -- a última venda que saiu: recontada dos itens que ficaram
    update public.plt_comercial_itens_catalogo c
       set ultima_venda = (
             select max(iv.data_compra)
               from public.plt_comercial_itens_venda iv
              where coalesce(iv.codigo, '') = c.codigo and iv.nome = c.nome
                and (c.mes = 'tudo' or iv.mes = c.mes))
      from plt_privado.fn_comercial_cat_delta(p_itens) d
     where c.mes = d.mes and c.codigo = d.codigo and c.nome = d.nome
       and (c.ultima_venda is null or d.ultima is null or c.ultima_venda <= d.ultima);
  end if;
end;
$fn$;

-- Refaz a conta de UM pedido a partir da venda pronta de agora (idempotente:
-- tira o que havia, põe o que há). Venda que não existe mais = só tira.
create or replace function plt_privado.fn_comercial_cat_refazer(p_pedido_id bigint)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_antes jsonb;
  v_novo  jsonb;
begin
  with apagados as (
    delete from public.plt_comercial_itens_venda where pedido_id = p_pedido_id
    returning mes, codigo, nome, personalizado, data_compra
  )
  select coalesce(jsonb_agg(jsonb_build_object('mes', mes, 'codigo', codigo, 'nome', nome,
                                               'personalizado', personalizado, 'data', data_compra)), '[]'::jsonb)
    into v_antes from apagados;
  perform plt_privado.fn_comercial_cat_aplicar(v_antes, -1);

  insert into public.plt_comercial_itens_venda (pedido_id, ord, mes, data_compra, nome, codigo, personalizado)
  select p_pedido_id, i.ord, i.mes, i.data_compra, i.nome, i.codigo, i.personalizado
    from plt_privado.fn_comercial_cat_itens_de(p_pedido_id) i;

  select coalesce(jsonb_agg(jsonb_build_object('mes', mes, 'codigo', codigo, 'nome', nome,
                                               'personalizado', personalizado, 'data', data_compra)), '[]'::jsonb)
    into v_novo from public.plt_comercial_itens_venda where pedido_id = p_pedido_id;
  perform plt_privado.fn_comercial_cat_aplicar(v_novo, 1);

  delete from public.plt_comercial_itens_cat_pendentes where pedido_id = p_pedido_id;
end;
$$;

-- O que ficou pendente: cada um no seu bloco (um que insiste em falhar nunca
-- contamina os outros).
create or replace function plt_privado.fn_comercial_cat_refazer_pendentes(p_max integer)
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  r    record;
  v_ok integer := 0;
begin
  for r in
    select pedido_id from public.plt_comercial_itens_cat_pendentes
     where tentativas < 5
     order by em
     limit greatest(coalesce(p_max, 3), 1)
     for update skip locked
  loop
    begin
      perform plt_privado.fn_comercial_cat_refazer(r.pedido_id);
      v_ok := v_ok + 1;
    exception when others then
      update public.plt_comercial_itens_cat_pendentes
         set erro = left(sqlerrm, 500), tentativas = tentativas + 1, em = now()
       where pedido_id = r.pedido_id;
    end;
  end loop;
  return v_ok;
end;
$$;

-- O gatilho da venda pronta — À PROVA DE FALHA: nada aqui derruba a venda
-- pronta nem a gravação do pedido vindo do Tiny.
create or replace function plt_privado.fn_comercial_cat_venda_mudou()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_id bigint := case when tg_op = 'DELETE' then old.pedido_id else new.pedido_id end;
begin
  begin
    perform plt_privado.fn_comercial_cat_refazer(v_id);
  exception when others then
    begin
      insert into public.plt_comercial_itens_cat_pendentes (pedido_id, erro)
      values (v_id, left(sqlerrm, 500))
      on conflict (pedido_id) do update set erro = excluded.erro, em = now();
    exception when others then
      raise warning 'Comercial (menos comprados): pedido % não anotado para refazer: %', v_id, sqlerrm;
    end;
  end;
  begin
    if exists (select 1 from public.plt_comercial_itens_cat_pendentes where tentativas < 5 and pedido_id <> v_id) then
      perform plt_privado.fn_comercial_cat_refazer_pendentes(3);
    end if;
  exception when others then
    raise warning 'Comercial (menos comprados): pendentes não refeitos agora: %', sqlerrm;
  end;
  return null;
end;
$$;

-- Refaz TUDO a partir das vendas prontas (a carga inicial e o conserto geral).
create or replace function plt_privado.fn_comercial_cat_reconstruir()
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_n integer;
begin
  delete from public.plt_comercial_itens_codigo;
  delete from public.plt_comercial_itens_catalogo;
  delete from public.plt_comercial_itens_venda;

  insert into public.plt_comercial_itens_venda (pedido_id, ord, mes, data_compra, nome, codigo, personalizado)
  select x.pedido_id, x.ord, x.mes, x.data_compra, x.nome, x.codigo, plt_privado.fn_eh_personalizado(x.nome)
    from (
      select v.pedido_id, e.ord::integer as ord, v.mes, v.data_compra,
             (plt_privado.fn_comercial_itens_nomes(jsonb_build_array(e.item)))[1] as nome,
             nullif(btrim(p.raw -> 'itens' -> (e.ord::integer - 1) -> 'item' ->> 'codigo'), '') as codigo
        from public.plt_comercial_vendas v
        left join public.pedidos p on p.id = v.pedido_id
       cross join lateral jsonb_array_elements(
               case when jsonb_typeof(v.itens_comprados) = 'array' then v.itens_comprados else '[]'::jsonb end
             ) with ordinality as e(item, ord)
    ) x
   where x.nome is not null;
  get diagnostics v_n = row_count;

  insert into public.plt_comercial_itens_catalogo (mes, codigo, nome, nome_norm, personalizado, vezes, ultima_venda)
  select k.mes, coalesce(i.codigo, ''), i.nome, plt_privado.fn_comercial_nome_norm(i.nome),
         bool_or(i.personalizado), count(*)::integer, max(i.data_compra)
    from public.plt_comercial_itens_venda i
   cross join lateral (select i.mes where i.mes is not null union all select 'tudo') k(mes)
   group by k.mes, coalesce(i.codigo, ''), i.nome;

  insert into public.plt_comercial_itens_codigo (mes, codigo, vezes, ultima_venda)
  select k.mes, i.codigo, count(*)::integer, max(i.data_compra)
    from public.plt_comercial_itens_venda i
   cross join lateral (select i.mes where i.mes is not null union all select 'tudo') k(mes)
   where i.codigo is not null and not i.personalizado
   group by k.mes, i.codigo;

  delete from public.plt_comercial_itens_cat_pendentes;
  return v_n;
end;
$$;

-- Confere as contas contra as vendas prontas (0 = idênticas). Só leitura —
-- para a bateria, a conferência depois de ligar e a manutenção.
create or replace function plt_privado.fn_comercial_cat_conferir()
returns table (parte text, diferencas bigint)
language sql
stable
set search_path = public, pg_temp
as $$
  with itens_base as (   -- o que a porta antiga conta: um por nome de item de cada venda
    select v.pedido_id, count(*) as n
      from public.plt_comercial_vendas v cross join lateral unnest(v.item_nomes) as n
     group by v.pedido_id
  ),
  itens_aqui as (
    select pedido_id, count(*) as n from public.plt_comercial_itens_venda group by pedido_id
  ),
  conta as (
    select k.mes, coalesce(i.codigo, '') as codigo, i.nome, count(*)::integer as vezes, max(i.data_compra) as ultima
      from public.plt_comercial_itens_venda i
     cross join lateral (select i.mes where i.mes is not null union all select 'tudo') k(mes)
     group by k.mes, coalesce(i.codigo, ''), i.nome
  )
  select 'itens por venda', count(*)
    from itens_base b full join itens_aqui a on a.pedido_id = b.pedido_id
   where coalesce(a.n, 0) <> coalesce(b.n, 0)
  union all
  select 'conta pronta', count(*)
    from conta f full join public.plt_comercial_itens_catalogo c
      on c.mes = f.mes and c.codigo = f.codigo and c.nome = f.nome
   where f.vezes is distinct from c.vezes or f.ultima is distinct from c.ultima_venda
  union all
  select 'conta por código', count(*)
    from (select k.mes, i.codigo, count(*)::integer as vezes, max(i.data_compra) as ultima
            from public.plt_comercial_itens_venda i
           cross join lateral (select i.mes where i.mes is not null union all select 'tudo') k(mes)
           where i.codigo is not null and not i.personalizado
           group by k.mes, i.codigo) f
    full join public.plt_comercial_itens_codigo c on c.mes = f.mes and c.codigo = f.codigo
   where f.vezes is distinct from c.vezes or f.ultima is distinct from c.ultima_venda
  union all
  select 'pendentes', count(*) from public.plt_comercial_itens_cat_pendentes;
$$;

revoke all on function plt_privado.fn_comercial_nome_norm(text)                    from public, anon, authenticated;
revoke all on function plt_privado.fn_comercial_cat_itens_de(bigint)               from public, anon, authenticated;
revoke all on function plt_privado.fn_comercial_cat_delta(jsonb)                   from public, anon, authenticated;
revoke all on function plt_privado.fn_comercial_cat_aplicar(jsonb, integer)        from public, anon, authenticated;
revoke all on function plt_privado.fn_comercial_cat_refazer(bigint)                from public, anon, authenticated;
revoke all on function plt_privado.fn_comercial_cat_refazer_pendentes(integer)     from public, anon, authenticated;
revoke all on function plt_privado.fn_comercial_cat_venda_mudou()                  from public, anon, authenticated;
revoke all on function plt_privado.fn_comercial_cat_reconstruir()                  from public, anon, authenticated;
revoke all on function plt_privado.fn_comercial_cat_conferir()                     from public, anon, authenticated;

-- ----------------------------------------------------------------------------
-- 3 · A regra do catálogo (lida na hora, com o cadastro de hoje)
--
-- Cada linha da conta do período cai em UM grupo, de cima para baixo:
--   1. personalizado no nome (mesmo com código de móvel)  → fora, pelo nome
--   2. código de produto ativo do tipo móvel               → CATÁLOGO, pelo produto
--   3. código de produto ativo de outro tipo               → fora, pelo produto
--   4. nome normalizado igual ao de um móvel ativo (o sem código só se fabricado)
--                                                          → CATÁLOGO, pelo produto
--   5. código fora do cadastro com venda não personalizada nos últimos 90 dias
--                                                          → CATÁLOGO, pelo código
--   6. o resto                                             → fora, pelo nome
-- Ativo = situação A e fora dos apagados no Tiny. O nome mostrado é o do
-- cadastro (regra 5: o da venda mais recente).
-- ----------------------------------------------------------------------------
create or replace function plt_privado.fn_comercial_cat_classificar(p_mes_ini text, p_mes_fim text,
                                                                    p_start timestamptz, p_end timestamptz,
                                                                    p_meses boolean)
returns table (grupo text, chave text, nome text, vezes bigint, ultima_venda timestamptz, codigo text)
language sql
stable
set search_path = public, pg_temp
as $$
  with base as (
    -- meses inteiros (ou o período inteiro): a conta pronta
    select c.codigo, c.nome, c.nome_norm, c.personalizado, c.vezes::bigint as vezes, c.ultima_venda
      from public.plt_comercial_itens_catalogo c
     where p_meses
       and ((p_mes_ini is null and p_mes_fim is null and c.mes = 'tudo')
            or ((p_mes_ini is not null or p_mes_fim is not null) and c.mes <> 'tudo'
                and (p_mes_ini is null or c.mes >= p_mes_ini) and (p_mes_fim is null or c.mes <= p_mes_fim)))
    union all
    -- pedaço de mês: os itens do intervalo
    select coalesce(i.codigo, ''), i.nome, plt_privado.fn_comercial_nome_norm(i.nome), i.personalizado,
           count(*), max(i.data_compra)
      from public.plt_comercial_itens_venda i
     where not p_meses
       and i.data_compra >= coalesce(p_start, '-infinity'::timestamptz)
       and i.data_compra <= coalesce(p_end, 'infinity'::timestamptz)
     group by coalesce(i.codigo, ''), i.nome, i.personalizado
  ),
  linhas as (
    select b.codigo, b.nome, b.nome_norm, bool_or(b.personalizado) as personalizado,
           sum(b.vezes) as vezes, max(b.ultima_venda) as ultima_venda
      from base b
     group by b.codigo, b.nome, b.nome_norm
  ),
  ativos as (
    select p.tiny_id, btrim(p.codigo) as codigo, p.descricao, p.classe, p.tipo_estoque_efetivo
      from public.produtos p
     where p.situacao = 'A'
       and not exists (select 1 from public.plt_produtos_excluidos_tiny x where x.tiny_id = p.tiny_id)
  ),
  -- um produto por código (o móvel primeiro, depois o de menor número)
  por_codigo as (
    select distinct on (a.codigo) a.codigo, a.tiny_id, a.descricao, a.tipo_estoque_efetivo = 'movel' as movel
      from ativos a
     where nullif(a.codigo, '') is not null
     order by a.codigo, (a.tipo_estoque_efetivo = 'movel') desc, a.tiny_id
  ),
  -- um móvel por nome normalizado (o com código primeiro, depois o de menor número)
  por_nome as (
    select distinct on (n.nome_norm) n.nome_norm, n.tiny_id, n.codigo, n.descricao
      from (select plt_privado.fn_comercial_nome_norm(a.descricao) as nome_norm, a.tiny_id,
                   nullif(a.codigo, '') as codigo, a.descricao
              from ativos a
             where a.tipo_estoque_efetivo = 'movel'
               and (nullif(a.codigo, '') is not null or a.classe = 'F')) n
     where n.nome_norm <> ''
     order by n.nome_norm, (n.codigo is null), length(n.codigo), n.codigo, n.tiny_id
  ),
  -- os códigos fora do cadastro com venda não personalizada nos últimos 90 dias
  -- (o nome: o da venda mais recente)
  recentes as (
    select distinct on (c.codigo) c.codigo, c.nome
      from public.plt_comercial_itens_catalogo c
     where c.mes = 'tudo' and c.codigo <> '' and not c.personalizado
       and c.ultima_venda >= now() - interval '90 days'
       and not exists (select 1 from por_codigo pc where pc.codigo = c.codigo)
     order by c.codigo, c.ultima_venda desc, c.nome
  ),
  classif as (
    select l.*,
           pc.tiny_id as pc_id, pc.descricao as pc_nome, pc.movel as pc_movel,
           pn.tiny_id as pn_id, pn.codigo as pn_codigo, pn.descricao as pn_nome,
           r.nome as r_nome
      from linhas l
      left join por_codigo pc on pc.codigo = nullif(l.codigo, '')
      left join por_nome  pn on pc.codigo is null and pn.nome_norm = l.nome_norm
      left join recentes  r  on pc.codigo is null and pn.nome_norm is null and r.codigo = nullif(l.codigo, '')
  )
  select g.grupo, g.chave, max(g.nome) as nome, sum(g.vezes)::bigint, max(g.ultima_venda), max(g.codigo)
    from (
      select case when k.personalizado then 'fora'
                  when k.pc_id is not null then case when k.pc_movel then 'catalogo' else 'fora' end
                  when k.pn_id is not null then 'catalogo'
                  when k.r_nome is not null then 'catalogo'
                  else 'fora' end as grupo,
             case when k.personalizado then 'n:' || k.nome
                  when k.pc_id is not null then 'c:' || k.codigo
                  when k.pn_id is not null then coalesce('c:' || k.pn_codigo, 'p:' || k.pn_id)
                  when k.r_nome is not null then 'c:' || k.codigo
                  else 'n:' || k.nome end as chave,
             case when k.personalizado then k.nome
                  when k.pc_id is not null then k.pc_nome
                  when k.pn_id is not null then k.pn_nome
                  when k.r_nome is not null then k.r_nome
                  else k.nome end as nome,
             case when k.personalizado then null
                  when k.pc_id is not null then k.codigo
                  when k.pn_id is not null then k.pn_codigo
                  when k.r_nome is not null then k.codigo end as codigo,
             k.vezes, k.ultima_venda
        from classif k
    ) g
   group by g.grupo, g.chave;
$$;

revoke all on function plt_privado.fn_comercial_cat_classificar(text, text, timestamptz, timestamptz, boolean)
  from public, anon, authenticated;

-- O CAMINHO CURTO de "Só catálogo" (meses inteiros ou o período inteiro): a
-- mesma regra, lendo só o que pode ser catálogo — a conta por código (regra 2)
-- e, pelo índice, as linhas com o nome igual ao de um móvel (regra 4) e as dos
-- códigos fora do cadastro vendidos nos últimos 90 dias (regra 5). O rabo de
-- nomes únicos (personalizado, sob medida, avulso) nunca é lido aqui. A bateria
-- prova que dá o mesmo que fn_comercial_cat_classificar.
create or replace function plt_privado.fn_comercial_cat_catalogo(p_mes_ini text, p_mes_fim text)
returns table (chave text, nome text, vezes bigint, ultima_venda timestamptz, codigo text)
language sql
stable
set search_path = public, pg_temp
as $$
  with ativos as (
    select p.tiny_id, btrim(p.codigo) as codigo, p.descricao, p.classe, p.tipo_estoque_efetivo
      from public.produtos p
     where p.situacao = 'A'
       and not exists (select 1 from public.plt_produtos_excluidos_tiny x where x.tiny_id = p.tiny_id)
  ),
  por_codigo as (
    select distinct on (a.codigo) a.codigo, a.tiny_id, a.descricao, a.tipo_estoque_efetivo = 'movel' as movel
      from ativos a
     where nullif(a.codigo, '') is not null
     order by a.codigo, (a.tipo_estoque_efetivo = 'movel') desc, a.tiny_id
  ),
  por_nome as (
    select distinct on (n.nome_norm) n.nome_norm, n.tiny_id, n.codigo, n.descricao
      from (select plt_privado.fn_comercial_nome_norm(a.descricao) as nome_norm, a.tiny_id,
                   nullif(a.codigo, '') as codigo, a.descricao
              from ativos a
             where a.tipo_estoque_efetivo = 'movel'
               and (nullif(a.codigo, '') is not null or a.classe = 'F')) n
     where n.nome_norm <> ''
     order by n.nome_norm, (n.codigo is null), length(n.codigo), n.codigo, n.tiny_id
  ),
  -- regra 2: a conta por código, só os códigos de móvel ativo
  r2 as (
    select 'c:' || pc.codigo as chave, pc.descricao as nome, a.vezes::bigint as vezes, a.ultima_venda, pc.codigo
      from public.plt_comercial_itens_codigo a
      join por_codigo pc on pc.codigo = a.codigo and pc.movel
     where (p_mes_ini is null and p_mes_fim is null and a.mes = 'tudo')
        or ((p_mes_ini is not null or p_mes_fim is not null) and a.mes <> 'tudo'
            and (p_mes_ini is null or a.mes >= p_mes_ini) and (p_mes_fim is null or a.mes <= p_mes_fim))
  ),
  -- regra 4: o nome igual ao de um móvel, sem código ou com código fora do cadastro ativo
  r4 as (
    select coalesce('c:' || pn.codigo, 'p:' || pn.tiny_id) as chave, pn.descricao as nome,
           c.vezes::bigint as vezes, c.ultima_venda, pn.codigo
      from por_nome pn
      join public.plt_comercial_itens_catalogo c on c.nome_norm = pn.nome_norm
     where not c.personalizado
       and (c.codigo = '' or not exists (select 1 from por_codigo x where x.codigo = c.codigo))
       and ((p_mes_ini is null and p_mes_fim is null and c.mes = 'tudo')
            or ((p_mes_ini is not null or p_mes_fim is not null) and c.mes <> 'tudo'
                and (p_mes_ini is null or c.mes >= p_mes_ini) and (p_mes_fim is null or c.mes <= p_mes_fim)))
  ),
  -- regra 5: código fora do cadastro ativo com venda não personalizada nos últimos 90 dias
  recentes as materialized (
    select a.codigo,
           (select c.nome from public.plt_comercial_itens_catalogo c
             where c.mes = 'tudo' and c.codigo = a.codigo and not c.personalizado
             order by c.ultima_venda desc, c.nome limit 1) as nome
      from public.plt_comercial_itens_codigo a
     where a.mes = 'tudo' and a.ultima_venda >= now() - interval '90 days'
       and not exists (select 1 from por_codigo pc where pc.codigo = a.codigo)
  ),
  -- (lateral: um a um pelo índice do código — são poucos)
  r5 as (
    select 'c:' || r.codigo as chave, r.nome, c.vezes, c.ultima_venda, r.codigo
      from recentes r
     cross join lateral (
       select c.vezes::bigint as vezes, c.ultima_venda, c.nome_norm
         from public.plt_comercial_itens_catalogo c
        where c.codigo = r.codigo and not c.personalizado
          and ((p_mes_ini is null and p_mes_fim is null and c.mes = 'tudo')
               or ((p_mes_ini is not null or p_mes_fim is not null) and c.mes <> 'tudo'
                   and (p_mes_ini is null or c.mes >= p_mes_ini) and (p_mes_fim is null or c.mes <= p_mes_fim)))
     ) c
     where not exists (select 1 from por_nome pn where pn.nome_norm = c.nome_norm)
  )
  select u.chave, max(u.nome), sum(u.vezes)::bigint, max(u.ultima_venda), max(u.codigo)
    from (select * from r2 union all select * from r4 union all select * from r5) u
   group by u.chave;
$$;

revoke all on function plt_privado.fn_comercial_cat_catalogo(text, text) from public, anon, authenticated;

-- ----------------------------------------------------------------------------
-- 4 · A porta do quadro "Menos comprados"
--
-- p_grupo: 'catalogo' (o padrão) · 'fora' (personalizados e avulsos) ·
--          'sem_venda' (móvel ativo com código que não vendeu no período).
-- p_ocultos: as chaves que a lixeira escondeu nesta visita (saem da lista e do total).
-- Devolve: {grupo, total, soma_vezes, sem_codigo, linhas:[{chave, nome, vezes, ultima_venda}]}
-- Ordem: catálogo e fora — o que vendeu menos, depois o há mais tempo sem
-- vender, depois o nome; sem venda — primeiro o que nunca vendeu, depois o
-- parado há mais tempo. Página por deslocamento (a lista é uma agregação
-- calculada inteira a cada chamada — o cursor não economiza nada), teto 100.
-- ----------------------------------------------------------------------------
create or replace function public.plt_fn_comercial_menos_comprados(
  p_start    timestamptz default null,
  p_end      timestamptz default null,
  p_grupo    text        default 'catalogo',
  p_ocultos  text[]      default '{}',
  p_desloc   integer     default 0,
  p_limite   integer     default 30
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_grupo   text := case when p_grupo in ('catalogo', 'fora', 'sem_venda') then p_grupo else 'catalogo' end;
  v_lim     integer := least(greatest(coalesce(p_limite, 30), 1), 100);
  v_desloc  integer := greatest(coalesce(p_desloc, 0), 0);
  v_ocultos text[] := coalesce(p_ocultos, '{}');
  v_ini     text;
  v_fim     text;
  v_meses   boolean := false;
  v_res     jsonb;
  v_sem_cod integer := 0;
begin
  perform plt_privado.fn_exigir(array['comercial.dashboard.ver'], 'Você não tem acesso ao Dashboard comercial. Peça a liberação a um administrador.');

  select m.mes_ini, m.mes_fim into v_ini, v_fim from plt_privado.fn_comercial_meses_inteiros(p_start, p_end) m;
  v_meses := found;

  if v_grupo in ('catalogo', 'fora') then
    with l as (
      select c.chave, c.nome, c.vezes, c.ultima_venda
        from plt_privado.fn_comercial_cat_catalogo(v_ini, v_fim) c
       where v_meses and v_grupo = 'catalogo' and c.vezes > 0 and not (c.chave = any(v_ocultos))
      union all
      select c.chave, c.nome, c.vezes, c.ultima_venda
        from plt_privado.fn_comercial_cat_classificar(v_ini, v_fim, p_start, p_end, v_meses) c
       where not (v_meses and v_grupo = 'catalogo')
         and c.grupo = v_grupo and c.vezes > 0 and not (c.chave = any(v_ocultos))
    ),
    pag as (
      select * from l
       order by l.vezes, l.ultima_venda nulls first, l.nome, l.chave
      offset v_desloc limit v_lim
    )
    select jsonb_build_object(
             'grupo', v_grupo,
             'total', (select count(*) from l),
             'soma_vezes', (select coalesce(sum(l.vezes), 0) from l),
             'linhas', coalesce((select jsonb_agg(jsonb_build_object('chave', p.chave, 'nome', p.nome, 'vezes', p.vezes,
                                                                    'ultima_venda', p.ultima_venda)
                                                 order by p.vezes, p.ultima_venda nulls first, p.nome, p.chave)
                                  from pag p), '[]'::jsonb))
      into v_res;
  else
    -- os móveis ativos com código que NÃO venderam no período; a última venda
    -- de sempre vem da conta 'tudo' (pelo código ou pelo nome igual, sem personalizado)
    with vendidos as (
      select c.codigo
        from plt_privado.fn_comercial_cat_catalogo(v_ini, v_fim) c
       where v_meses and c.codigo is not null
      union
      select c.codigo
        from plt_privado.fn_comercial_cat_classificar(v_ini, v_fim, p_start, p_end, v_meses) c
       where not v_meses and c.grupo = 'catalogo' and c.codigo is not null
    ),
    ativos as (
      select p.tiny_id, btrim(p.codigo) as codigo, p.descricao
        from public.produtos p
       where p.situacao = 'A' and p.tipo_estoque_efetivo = 'movel'
         and coalesce(p.tipo_variacao, '') <> 'P'
         and nullif(btrim(p.codigo), '') is not null
         and not exists (select 1 from public.plt_produtos_excluidos_tiny x where x.tiny_id = p.tiny_id)
    ),
    moveis as (
      select distinct on (a.codigo) a.codigo, a.descricao, plt_privado.fn_comercial_nome_norm(a.descricao) as nome_norm
        from ativos a
       where not exists (select 1 from vendidos v where v.codigo = a.codigo)
       order by a.codigo, a.tiny_id
    ),
    codigos_ativos as (
      select distinct btrim(p.codigo) as codigo
        from public.produtos p
       where p.situacao = 'A' and nullif(btrim(p.codigo), '') is not null
         and not exists (select 1 from public.plt_produtos_excluidos_tiny x where x.tiny_id = p.tiny_id)
    ),
    l as (
      select 'c:' || m.codigo as chave, m.descricao as nome, 0::bigint as vezes,
             greatest(
               (select max(c.ultima_venda) from public.plt_comercial_itens_catalogo c
                 where c.codigo = m.codigo and c.mes = 'tudo' and not c.personalizado),
               (select max(c.ultima_venda) from public.plt_comercial_itens_catalogo c
                 where c.nome_norm = m.nome_norm and c.mes = 'tudo' and not c.personalizado
                   and (c.codigo = '' or not exists (select 1 from codigos_ativos ca where ca.codigo = c.codigo)))
             ) as ultima_venda
        from moveis m
       where not (('c:' || m.codigo) = any(v_ocultos))
    ),
    pag as (
      select * from l
       order by l.ultima_venda nulls first, l.nome, l.chave
      offset v_desloc limit v_lim
    )
    select jsonb_build_object(
             'grupo', v_grupo,
             'total', (select count(*) from l),
             'soma_vezes', 0,
             'linhas', coalesce((select jsonb_agg(jsonb_build_object('chave', p.chave, 'nome', p.nome, 'vezes', p.vezes,
                                                                    'ultima_venda', p.ultima_venda)
                                                 order by p.ultima_venda nulls first, p.nome, p.chave)
                                  from pag p), '[]'::jsonb))
      into v_res;

    select count(*)::integer into v_sem_cod
      from public.produtos p
     where p.situacao = 'A' and p.tipo_estoque_efetivo = 'movel'
       and coalesce(p.tipo_variacao, '') <> 'P'
       and nullif(btrim(p.codigo), '') is null
       and not exists (select 1 from public.plt_produtos_excluidos_tiny x where x.tiny_id = p.tiny_id);
  end if;

  return v_res || jsonb_build_object('sem_codigo', v_sem_cod, 'desloc', v_desloc, 'limite', v_lim);
end;
$$;

revoke all on function public.plt_fn_comercial_menos_comprados(timestamptz, timestamptz, text, text[], integer, integer) from public, anon;
grant execute on function public.plt_fn_comercial_menos_comprados(timestamptz, timestamptz, text, text[], integer, integer) to authenticated;

comment on function public.plt_fn_comercial_menos_comprados(timestamptz, timestamptz, text, text[], integer, integer) is
  'SESSAO-99: o quadro "Menos comprados" do Dashboard comercial — só catálogo (o padrão), personalizados e avulsos, ou os móveis do catálogo sem venda no período; a regra do catálogo aplicada na leitura com o cadastro de hoje; 30 por vez (teto 100); a lixeira manda as chaves escondidas. Permissão comercial.dashboard.ver.';

-- ----------------------------------------------------------------------------
-- 5 · O gatilho (na venda pronta: nasce e morre com ela) — reaplicável.
--     Criado ANTES da carga: a venda que chegar durante a carga espera por ela.
-- ----------------------------------------------------------------------------
drop trigger if exists plt_comercial_vendas_catalogo on public.plt_comercial_vendas;
create trigger plt_comercial_vendas_catalogo
  after insert or delete or update of mes, data_compra, itens_comprados on public.plt_comercial_vendas
  for each row execute function plt_privado.fn_comercial_cat_venda_mudou();

-- ----------------------------------------------------------------------------
-- 6 · A carga (o dado derivado nasce das vendas prontas de hoje) — reaplicável
-- ----------------------------------------------------------------------------
do $$
begin
  perform plt_privado.fn_comercial_cat_reconstruir();
end;
$$;

analyze public.plt_comercial_itens_venda;
analyze public.plt_comercial_itens_catalogo;
