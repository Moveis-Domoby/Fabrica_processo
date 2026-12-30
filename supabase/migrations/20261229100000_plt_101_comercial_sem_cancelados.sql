-- ============================================================================
-- PLATAFORMA DE PRODUÇÃO DOMOBY · SESSAO-101 — O COMERCIAL SEM CANCELADOS NEM
-- DEVOLVIDOS (regra do dono de 09/12/2026; "sim" em 28/12 23:46; "Sim, mande"
-- em 29/12 18:41, com a autorização de recalcular os totais)
--
-- "venda é tudo o que não foi cancelado nem devolvido; cancelados e devolvidos
-- vão para um filtro à parte, e a visão padrão do Comercial fica sem eles."
--
-- O que esta atualização faz:
--   · A REGRA, escrita uma vez só: plt_privado.fn_estado_da_venda(situação,
--     marcadores) → venda | cancelado | devolvido (cancelado vence). O Painel do
--     vendedor (fn_vv_de) passa a usar a mesma — o resultado dele não muda.
--   · A venda pronta (plt_comercial_vendas) ganha a coluna `estado`. NENHUMA
--     linha sai dela (o disparo continua vendo todos os pedidos); as contas
--     prontas passam a somar só `venda`: o mês e os itens do mês, a vida do
--     cliente (cliente sem nenhuma venda sai da conta de clientes), a ordem da
--     compra e a compra anterior, e a conta do "Menos comprados" (SESSAO-99).
--   · O gatilho dos pedidos passa a ouvir a situação e os marcadores: cancelou
--     ou devolveu, sai da conta na hora; voltou atrás, entra de novo. Continua à
--     prova de falha (nunca derruba a gravação do Tiny).
--   · As portas do Dashboard e do Painel de recompra (mesma forma de sempre)
--     contam só venda, no caminho pronto e no que lê venda a venda. O Painel de
--     recompra aceita, dentro dos filtros, "situacao": "fora" — os clientes com
--     cancelados e devolvidos no período, inclusive quem nunca teve venda; nesse
--     modo os filtros da vida do cliente não valem.
--   · DUAS PORTAS NOVAS (forma nova = nome novo, E-387 / A-360 — as atualizações
--     antigas recriam as de hoje com a forma de hoje):
--       public.plt_fn_comercial_numeros(p_filters)   — os números do topo + a
--         linha "Fora da conta" (cancelados e devolvidos do período), numa leitura;
--       public.plt_fn_comercial_vendas_cliente(...)  — o histórico do cliente com
--         o estado de cada pedido (as janelas mostram o selo).
--   · Índice para achar os de fora por data sem varrer a tabela.
--
-- NÃO TOCA: fn_vendas_disparo_por_telefone e plt_fn_disparo_pedidos (o disparo
-- continua vendo todos os pedidos), fn_vendas_cliente, a view vendas_marketing,
-- as tabelas da integração (pedidos, clientes, pedido_itens), as listas de
-- disparo e as contas do Painel do vendedor.
--
-- DADO (autorizado pelo dono em 29/12/2026 18:41 — "Sim, mande", à pergunta
-- "posso mandar para a fila o Comercial sem cancelados nem devolvidos,
-- recalculando os totais do Dashboard comercial e do Painel de recompra?"):
-- marca o estado em cada venda pronta e recalcula as contas prontas do
-- Comercial (mês, itens do mês, clientes, ordem da compra e a conta da 99) — o
-- bloco 8, no fim. Nada mais muda.
-- Reaplicável (roda duas vezes seguidas sem erro e sem mudar o resultado).
-- ============================================================================

set local lock_timeout = '5s';

-- ----------------------------------------------------------------------------
-- 1 · A regra, uma vez só (dividida com o Painel do vendedor)
-- ----------------------------------------------------------------------------
create or replace function plt_privado.fn_estado_da_venda(p_situacao text, p_marcadores text[])
returns text
language sql
immutable
set search_path = public, pg_temp
as $$
  select case
           when plt_privado.fn_situacao_normalizada(p_situacao) = 'cancelado' then 'cancelado'
           when exists (select 1 from unnest(coalesce(p_marcadores, '{}'::text[])) m
                         where plt_privado.fn_situacao_normalizada(btrim(m)) = 'devolvido') then 'devolvido'
           else 'venda'
         end;
$$;

comment on function plt_privado.fn_estado_da_venda(text, text[]) is
  'SESSAO-101: a regra do dono (09/12/2026) — venda é o que não foi cancelado (a situação do Tiny) nem devolvido (o marcador "Devolvido"); cancelado E devolvido conta uma vez, como cancelado. Usada pelo Comercial (plt_comercial_vendas.estado) e pelo Painel do vendedor (fn_vv_de).';

revoke all on function plt_privado.fn_estado_da_venda(text, text[]) from public, anon, authenticated;

-- O Painel do vendedor passa a ler a regra daqui (o corpo vivo da SESSAO-83,
-- só a expressão do estado trocada pela chamada — o resultado é o mesmo).
create or replace function plt_privado.fn_vv_de(p_ids bigint[])
returns table (pedido_id bigint, numero integer, vendedor text, pessoa uuid, cliente_id bigint, data date,
               valor numeric, estado text, itens jsonb, entregue_dia date)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select p.id, p.numero, plt_privado.fn_vendedor_do_pedido(p.raw),
         plt_privado.fn_vv_pessoa(c.cpf_cnpj, coalesce(nullif(trim(c.fone), ''), nullif(trim(c.raw ->> 'celular'), '')), p.cliente_id, p.id),
         p.cliente_id, p.data_pedido, coalesce(p.total_pedido, 0),
         plt_privado.fn_estado_da_venda(p.situacao, p.marcadores),
         coalesce((select jsonb_agg(jsonb_build_object(
                            'p', plt_privado.fn_produto_do_item(e -> 'item' ->> 'codigo', e -> 'item' ->> 'descricao'),
                            'd', btrim(e -> 'item' ->> 'descricao'),
                            'q', round((e -> 'item' ->> 'quantidade')::numeric)::int,
                            'v', round(coalesce((e -> 'item' ->> 'quantidade')::numeric, 0)
                                       * coalesce((e -> 'item' ->> 'valor_unitario')::numeric, 0), 2)) order by o)
                     from jsonb_array_elements(case when jsonb_typeof(p.raw -> 'itens') = 'array' then p.raw -> 'itens' else '[]'::jsonb end)
                          with ordinality as x(e, o)
                    where not plt_privado.fn_eh_frete(e -> 'item' ->> 'descricao')
                      and coalesce(round((e -> 'item' ->> 'quantidade')::numeric), 0) >= 1), '[]'::jsonb),
         (select max(plt_privado.fn_dia_da_entrega(pc.entrega_em))
            from public.plt_cards pc
           where pc.pedido_id = p.id and pc.tipo = 'pedido' and pc.espiao is null and pc.entrega_em is not null)
    from public.pedidos p
    left join public.clientes c on c.id = p.cliente_id
   where p.id = any(p_ids)
     and not exists (select 1 from public.plt_pedidos_excluidos_tiny x where x.pedido_id = p.id)
$$;

-- ----------------------------------------------------------------------------
-- 2 · A venda pronta sabe se vale (nenhuma linha sai dela)
-- ----------------------------------------------------------------------------
alter table public.plt_comercial_vendas add column if not exists estado text not null default 'venda';

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'plt_comercial_vendas_estado_ck') then
    alter table public.plt_comercial_vendas
      add constraint plt_comercial_vendas_estado_ck check (estado in ('venda', 'cancelado', 'devolvido'));
  end if;
end;
$$;

comment on column public.plt_comercial_vendas.estado is
  'SESSAO-101: venda | cancelado | devolvido (plt_privado.fn_estado_da_venda). As contas e as portas do Dashboard e do Painel de recompra somam só venda; o disparo continua vendo todas as linhas.';

-- os de fora por data, sem varrer a tabela (a linha "Fora da conta" e o filtro "Cancelados e devolvidos")
create index if not exists plt_comercial_vendas_fora_idx
  on public.plt_comercial_vendas (data_compra) where estado <> 'venda';

-- ----------------------------------------------------------------------------
-- 3 · A maquinaria da tela pronta (corpos vivos das migrations 86/87, com o estado)
-- ----------------------------------------------------------------------------

-- A linha da venda + o estado (função irmã: fn_comercial_vendas_de fica com a
-- forma de sempre — as atualizações antigas a recriam).
create or replace function plt_privado.fn_comercial_vendas_com_estado(p_ids bigint[])
returns table (
  pedido_id bigint, id uuid, numero_pedido varchar, nome_cliente varchar, telefone_cliente varchar,
  cid text, telefone_digitos text, telefone_normalizado text, data_compra timestamptz, mes text,
  valor_pedido numeric(10,2), numero_itens integer, itens_comprados jsonb, item_nomes text[], created_at timestamptz,
  estado text
)
language sql
stable
set search_path = public, pg_temp
as $$
  select b.pedido_id, b.id, b.numero_pedido, b.nome_cliente, b.telefone_cliente, b.cid, b.telefone_digitos,
         b.telefone_normalizado, b.data_compra, b.mes, b.valor_pedido, b.numero_itens, b.itens_comprados,
         b.item_nomes, b.created_at, plt_privado.fn_estado_da_venda(p.situacao, p.marcadores)
    from plt_privado.fn_comercial_vendas_de(p_ids) b
    join public.pedidos p on p.id = b.pedido_id;
$$;

-- A ordem de cada compra na vida do cliente e a data da anterior: SÓ entre as
-- vendas (o cancelado e o devolvido ficam sem ordem e sem anterior).
create or replace function plt_privado.fn_comercial_sequencia(p_cids text[], p_nulo boolean)
returns void
language sql
set search_path = public, pg_temp
as $$
  with s as (
    select v.pedido_id,
           case when v.estado = 'venda' then row_number() over w end      as ordem,
           case when v.estado = 'venda' then lag(v.data_compra) over w end as anterior
      from public.plt_comercial_vendas v
     where v.cid = any(p_cids) or (p_nulo and v.cid is null)
    window w as (partition by v.cid, (v.estado = 'venda') order by v.data_compra, v.pedido_id)
  )
  update public.plt_comercial_vendas v
     set ordem_cliente = s.ordem, data_anterior = s.anterior
    from s
   where v.pedido_id = s.pedido_id
     and (v.ordem_cliente is distinct from s.ordem::int or v.data_anterior is distinct from s.anterior);
$$;

-- A vida dos clientes indicados, só com as vendas (some quem ficou sem venda).
create or replace function plt_privado.fn_comercial_clientes_refazer(p_cids text[])
returns void
language sql
set search_path = public, pg_temp
as $$
  delete from public.plt_comercial_clientes c
   where c.cid = any(p_cids)
     and not exists (select 1 from public.plt_comercial_vendas v where v.cid = c.cid and v.estado = 'venda');
  insert into public.plt_comercial_clientes as c
         (cid, nome_max, telefone_max, pedidos_vida, faturamento_vida, itens_vida, primeira_compra, ultima_compra, gap_dias)
  select v.cid, max(v.nome_cliente::text), max(v.telefone_cliente::text), count(*), sum(v.valor_pedido),
         coalesce(sum(v.numero_itens), 0), min(v.data_compra), max(v.data_compra),
         max(extract(day from (v.data_compra - v.data_anterior))) filter (where v.ordem_cliente = 2)
    from public.plt_comercial_vendas v
   where v.cid = any(p_cids) and v.estado = 'venda'
   group by v.cid
  on conflict (cid) do update
     set nome_max = excluded.nome_max, telefone_max = excluded.telefone_max,
         pedidos_vida = excluded.pedidos_vida, faturamento_vida = excluded.faturamento_vida,
         itens_vida = excluded.itens_vida, primeira_compra = excluded.primeira_compra,
         ultima_compra = excluded.ultima_compra, gap_dias = excluded.gap_dias;
$$;

-- Refaz a tela pronta de UM pedido (inserido, mudado ou apagado). O mês só
-- desfaz o que a linha antiga somou (se ela não era venda, não há o que
-- desfazer) e só soma a nova se ela for venda.
create or replace function plt_privado.fn_comercial_refazer_pedido(p_pedido_id bigint)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_antes  public.plt_comercial_vendas%rowtype;
  v_novo   record;
  v_cids   text[] := '{}';
  v_nulo   boolean := false;
begin
  select * into v_antes from public.plt_comercial_vendas where pedido_id = p_pedido_id;
  if found then
    if v_antes.estado = 'venda' then
      perform plt_privado.fn_comercial_mes_aplicar(v_antes.mes, v_antes.valor_pedido, v_antes.item_nomes, -1);
    end if;
    if v_antes.cid is null then v_nulo := true; else v_cids := v_cids || v_antes.cid; end if;
    delete from public.plt_comercial_vendas where pedido_id = p_pedido_id;
  end if;

  select * into v_novo from plt_privado.fn_comercial_vendas_com_estado(array[p_pedido_id]);
  if found then
    insert into public.plt_comercial_vendas
           (pedido_id, id, numero_pedido, nome_cliente, telefone_cliente, cid, telefone_digitos, telefone_normalizado,
            data_compra, mes, valor_pedido, numero_itens, itens_comprados, item_nomes, created_at, estado)
    values (v_novo.pedido_id, v_novo.id, v_novo.numero_pedido, v_novo.nome_cliente, v_novo.telefone_cliente,
            v_novo.cid, v_novo.telefone_digitos, v_novo.telefone_normalizado, v_novo.data_compra, v_novo.mes,
            v_novo.valor_pedido, v_novo.numero_itens, v_novo.itens_comprados, v_novo.item_nomes, v_novo.created_at,
            v_novo.estado);
    if v_novo.estado = 'venda' then
      perform plt_privado.fn_comercial_mes_aplicar(v_novo.mes, v_novo.valor_pedido, v_novo.item_nomes, 1);
    end if;
    if v_novo.cid is null then v_nulo := true; elsif not (v_novo.cid = any(v_cids)) then v_cids := v_cids || v_novo.cid; end if;
  end if;

  if coalesce(array_length(v_cids, 1), 0) > 0 or v_nulo then
    perform plt_privado.fn_comercial_sequencia(v_cids, v_nulo);
    perform plt_privado.fn_comercial_clientes_refazer(v_cids);
  end if;
  -- refeito: se estava anotado como pendente, deixa de estar
  delete from public.plt_comercial_pendentes where pedido_id = p_pedido_id;
end;
$$;

-- Refaz TUDO a partir dos pedidos (a carga e o conserto geral). ↪️ SESSAO-101:
-- a venda pronta é acertada SÓ onde difere (a conta do "Menos comprados" refaz
-- só o pedido que mudou, pelo gatilho dela); as contas são refeitas inteiras.
create or replace function plt_privado.fn_comercial_reconstruir()
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_n integer;
begin
  with b as materialized (
    select * from plt_privado.fn_comercial_vendas_com_estado(null)
  ),
  saiu as (
    delete from public.plt_comercial_vendas v
     where not exists (select 1 from b where b.pedido_id = v.pedido_id)
    returning 1
  )
  insert into public.plt_comercial_vendas as v
         (pedido_id, id, numero_pedido, nome_cliente, telefone_cliente, cid, telefone_digitos, telefone_normalizado,
          data_compra, mes, valor_pedido, numero_itens, itens_comprados, item_nomes, created_at, estado)
  select b.pedido_id, b.id, b.numero_pedido, b.nome_cliente, b.telefone_cliente, b.cid, b.telefone_digitos,
         b.telefone_normalizado, b.data_compra, b.mes, b.valor_pedido, b.numero_itens, b.itens_comprados,
         b.item_nomes, b.created_at, b.estado
    from b
  on conflict (pedido_id) do update
     set id = excluded.id, numero_pedido = excluded.numero_pedido, nome_cliente = excluded.nome_cliente,
         telefone_cliente = excluded.telefone_cliente, cid = excluded.cid, telefone_digitos = excluded.telefone_digitos,
         telefone_normalizado = excluded.telefone_normalizado, data_compra = excluded.data_compra, mes = excluded.mes,
         valor_pedido = excluded.valor_pedido, numero_itens = excluded.numero_itens,
         itens_comprados = excluded.itens_comprados, item_nomes = excluded.item_nomes,
         created_at = excluded.created_at, estado = excluded.estado
   where (v.id, v.numero_pedido, v.nome_cliente, v.telefone_cliente, v.cid, v.telefone_digitos, v.telefone_normalizado,
          v.data_compra, v.mes, v.valor_pedido, v.numero_itens, v.itens_comprados, v.item_nomes, v.created_at, v.estado)
         is distinct from
         (excluded.id, excluded.numero_pedido, excluded.nome_cliente, excluded.telefone_cliente, excluded.cid,
          excluded.telefone_digitos, excluded.telefone_normalizado, excluded.data_compra, excluded.mes,
          excluded.valor_pedido, excluded.numero_itens, excluded.itens_comprados, excluded.item_nomes,
          excluded.created_at, excluded.estado);

  with s as (
    select v.pedido_id,
           case when v.estado = 'venda' then row_number() over w end      as ordem,
           case when v.estado = 'venda' then lag(v.data_compra) over w end as anterior
      from public.plt_comercial_vendas v
    window w as (partition by v.cid, (v.estado = 'venda') order by v.data_compra, v.pedido_id)
  )
  update public.plt_comercial_vendas v
     set ordem_cliente = s.ordem, data_anterior = s.anterior
    from s
   where v.pedido_id = s.pedido_id
     and (v.ordem_cliente is distinct from s.ordem::int or v.data_anterior is distinct from s.anterior);

  delete from public.plt_comercial_itens_mes;
  delete from public.plt_comercial_mes;
  delete from public.plt_comercial_clientes;

  insert into public.plt_comercial_clientes
         (cid, nome_max, telefone_max, pedidos_vida, faturamento_vida, itens_vida, primeira_compra, ultima_compra, gap_dias)
  select v.cid, max(v.nome_cliente::text), max(v.telefone_cliente::text), count(*), sum(v.valor_pedido),
         coalesce(sum(v.numero_itens), 0), min(v.data_compra), max(v.data_compra),
         max(extract(day from (v.data_compra - v.data_anterior))) filter (where v.ordem_cliente = 2)
    from public.plt_comercial_vendas v
   where v.cid is not null and v.estado = 'venda'
   group by v.cid;

  insert into public.plt_comercial_mes (mes, receita, pedidos)
  select v.mes, coalesce(sum(v.valor_pedido), 0), count(*)
    from public.plt_comercial_vendas v
   where v.mes is not null and v.estado = 'venda'
   group by v.mes;

  insert into public.plt_comercial_itens_mes (mes, item_nome, quantidade)
  select v.mes, n, count(*)
    from public.plt_comercial_vendas v
   cross join lateral unnest(v.item_nomes) as n
   where v.mes is not null and v.estado = 'venda'
   group by v.mes, n;

  delete from public.plt_comercial_pendentes;
  select count(*)::integer into v_n from public.plt_comercial_vendas;
  return v_n;
end;
$$;

-- Confere a tela pronta contra os pedidos (0 = idêntica), com a regra nova.
create or replace function plt_privado.fn_comercial_conferir()
returns table (parte text, diferencas bigint)
language sql
stable
set search_path = public, pg_temp
as $$
  with base as (
    select b.*,
           case when b.estado = 'venda' then row_number() over w end      as ordem,
           case when b.estado = 'venda' then lag(b.data_compra) over w end as anterior
      from plt_privado.fn_comercial_vendas_com_estado(null) b
    window w as (partition by b.cid, (b.estado = 'venda') order by b.data_compra, b.pedido_id)
  ),
  cli as (
    select b.cid, max(b.nome_cliente::text) as nome_max, max(b.telefone_cliente::text) as telefone_max,
           count(*)::int as pedidos_vida, sum(b.valor_pedido) as faturamento_vida,
           coalesce(sum(b.numero_itens), 0)::bigint as itens_vida, min(b.data_compra) as primeira_compra,
           max(b.data_compra) as ultima_compra,
           max(extract(day from (b.data_compra - b.anterior))) filter (where b.ordem = 2) as gap_dias
      from base b where b.cid is not null and b.estado = 'venda' group by b.cid
  ),
  mes as (
    select b.mes, coalesce(sum(b.valor_pedido), 0) as receita, count(*)::int as pedidos
      from base b where b.mes is not null and b.estado = 'venda' group by b.mes
  ),
  itm as (
    select b.mes, n as item_nome, count(*)::int as quantidade
      from base b cross join lateral unnest(b.item_nomes) as n
     where b.mes is not null and b.estado = 'venda' group by b.mes, n
  )
  select 'vendas', count(*)
    from base b full join public.plt_comercial_vendas v on v.pedido_id = b.pedido_id
   where b.pedido_id is null or v.pedido_id is null
      or (b.id, b.numero_pedido, b.nome_cliente, b.telefone_cliente, b.cid, b.telefone_digitos, b.telefone_normalizado,
          b.data_compra, b.mes, b.valor_pedido, b.numero_itens, b.itens_comprados, b.item_nomes, b.ordem::int,
          b.anterior, b.created_at, b.estado)
         is distinct from
         (v.id, v.numero_pedido, v.nome_cliente, v.telefone_cliente, v.cid, v.telefone_digitos, v.telefone_normalizado,
          v.data_compra, v.mes, v.valor_pedido, v.numero_itens, v.itens_comprados, v.item_nomes, v.ordem_cliente,
          v.data_anterior, v.created_at, v.estado)
  union all
  select 'clientes', count(*)
    from cli f full join public.plt_comercial_clientes c on c.cid = f.cid
   where f.cid is null or c.cid is null
      or (f.nome_max, f.telefone_max, f.pedidos_vida, f.faturamento_vida, f.itens_vida, f.primeira_compra,
          f.ultima_compra, f.gap_dias)
         is distinct from
         (c.nome_max, c.telefone_max, c.pedidos_vida, c.faturamento_vida, c.itens_vida, c.primeira_compra,
          c.ultima_compra, c.gap_dias)
  union all
  select 'meses', count(*)
    from mes f full join public.plt_comercial_mes m on m.mes = f.mes
   where f.mes is null or m.mes is null or (f.receita, f.pedidos) is distinct from (m.receita, m.pedidos)
  union all
  select 'itens_por_mes', count(*)
    from itm f full join public.plt_comercial_itens_mes i on i.mes = f.mes and i.item_nome = f.item_nome
   where f.mes is null or i.mes is null or f.quantidade is distinct from i.quantidade
  union all
  select 'pendentes', count(*) from public.plt_comercial_pendentes;
$$;

-- O período dos filtros do Comercial (o MESMO recorte das portas: "todo o
-- período" = sem limite) — para as portas novas não repetirem a conta.
create or replace function plt_privado.fn_comercial_periodo(p_filters jsonb)
returns table (ini timestamptz, fim timestamptz)
language plpgsql
stable
set search_path = public, pg_temp
as $$
declare
  v_date_filter text := p_filters->>'dateFilter';
  v_custom_start timestamp with time zone;
  v_custom_end timestamp with time zone;
begin
  if p_filters->>'customDateStart' is not null and p_filters->>'customDateStart' <> '' then
    v_custom_start := (p_filters->>'customDateStart')::timestamp with time zone;
  end if;
  if p_filters->>'customDateEnd' is not null and p_filters->>'customDateEnd' <> '' then
    v_custom_end := (p_filters->>'customDateEnd')::timestamp with time zone;
  end if;
  if v_date_filter = 'specificYear' then
    v_custom_start := date_trunc('year', to_date(p_filters->>'specificYear', 'YYYY'));
    v_custom_end := v_custom_start + interval '1 year' - interval '1 microsecond';
  elsif v_date_filter = 'specificMonth' then
    v_custom_start := date_trunc('month', to_date(p_filters->>'specificMonth', 'YYYY-MM'));
    v_custom_end := v_custom_start + interval '1 month' - interval '1 microsecond';
  elsif v_date_filter = 'specificDay' then
    v_custom_start := date_trunc('day', to_date(p_filters->>'specificDay', 'YYYY-MM-DD'));
    v_custom_end := v_custom_start + interval '1 day' - interval '1 microsecond';
  end if;
  if v_date_filter = 'all' or v_date_filter is null then
    return query select null::timestamptz, null::timestamptz;
  else
    return query select v_custom_start, v_custom_end;
  end if;
end;
$$;

revoke all on function plt_privado.fn_comercial_vendas_com_estado(bigint[]) from public, anon, authenticated;
revoke all on function plt_privado.fn_comercial_sequencia(text[], boolean)   from public, anon, authenticated;
revoke all on function plt_privado.fn_comercial_clientes_refazer(text[])     from public, anon, authenticated;
revoke all on function plt_privado.fn_comercial_refazer_pedido(bigint)       from public, anon, authenticated;
revoke all on function plt_privado.fn_comercial_reconstruir()                from public, anon, authenticated;
revoke all on function plt_privado.fn_comercial_conferir()                   from public, anon, authenticated;
revoke all on function plt_privado.fn_comercial_periodo(jsonb)               from public, anon, authenticated;

-- ----------------------------------------------------------------------------
-- 4 · A conta do "Menos comprados" (SESSAO-99) só com as vendas: os itens de
--     uma venda pronta que não é venda não entram (corpos vivos da 99 + o filtro)
-- ----------------------------------------------------------------------------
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
         and v.estado = 'venda'   -- SESSAO-101: cancelado e devolvido não entram na conta
    ) x
   where x.nome is not null;
$$;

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
       where v.estado = 'venda'   -- SESSAO-101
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

create or replace function plt_privado.fn_comercial_cat_conferir()
returns table (parte text, diferencas bigint)
language sql
stable
set search_path = public, pg_temp
as $$
  with itens_base as (   -- o que a porta antiga conta: um por nome de item de cada venda
    select v.pedido_id, count(*) as n
      from public.plt_comercial_vendas v cross join lateral unnest(v.item_nomes) as n
     where v.estado = 'venda'   -- SESSAO-101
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

revoke all on function plt_privado.fn_comercial_cat_itens_de(bigint)   from public, anon, authenticated;
revoke all on function plt_privado.fn_comercial_cat_reconstruir()      from public, anon, authenticated;
revoke all on function plt_privado.fn_comercial_cat_conferir()         from public, anon, authenticated;

-- ----------------------------------------------------------------------------
-- 5 · A view dos clientes consolidados (mesmas colunas): o "cliente sem chave"
--     também só com as vendas
-- ----------------------------------------------------------------------------
create or replace view public.vw_clientes_consolidados
with (security_invoker = on) as
select c.cid                    as id_cliente,
       c.nome_max               as nome_cliente,
       c.telefone_max           as telefone_cliente,
       c.pedidos_vida::bigint   as total_pedidos,
       c.faturamento_vida       as faturamento_total,
       c.itens_vida             as total_itens,
       c.primeira_compra,
       c.ultima_compra
  from public.plt_comercial_clientes c
 where (select plt_privado.fn_tem_modulo('comercial'))
union all
-- pedidos sem telefone nem nome viram um "cliente" sem chave, como sempre foi
select null::text, max(v.nome_cliente::text), max(v.telefone_cliente::text), count(*), sum(v.valor_pedido),
       sum(v.numero_itens), min(v.data_compra), max(v.data_compra)
  from public.plt_comercial_vendas v
 where v.cid is null and v.estado = 'venda' and (select plt_privado.fn_tem_modulo('comercial'))
having count(*) > 0;

-- ----------------------------------------------------------------------------
-- 6 · As portas do Dashboard e do Painel de recompra (corpos vivos da troca das
--     permissões, 20261211120000; mesma assinatura e mesma forma): só venda
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.fn_filter_customers(p_filters jsonb, p_limit integer DEFAULT 20, p_offset integer DEFAULT 0)
 RETURNS TABLE(nome_cliente text, telefone_cliente text, quantidade_pedidos integer, faturamento_total numeric, total_itens integer, data_primeira_compra timestamp with time zone, ultima_compra timestamp with time zone, pedidos_vida integer, is_recorrente boolean, total_count bigint)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
    v_search_query text;
    v_date_filter text;
    v_custom_start timestamp with time zone;
    v_custom_end timestamp with time zone;
    v_selected_items text[];
    v_purchase_count text[];
    v_inactive_before timestamp with time zone;
    v_recompra_min integer;
    v_recompra_max integer;
    v_spend_amount numeric;
    v_spend_type text;
    v_spend_mode text;
    v_digitos text;
    v_ini timestamp with time zone;
    v_fim timestamp with time zone;
    v_asc boolean;
    v_fora boolean;
begin
    perform plt_privado.fn_exigir(array['comercial.recompra.ver', 'comercial.listas.criar'], 'Você não tem acesso ao Comercial. Peça a liberação a um administrador.');
    -- RECRIADA DEPOIS DA TROCA (SESSAO-101): só venda conta (cancelado e devolvido ficam fora)
    v_search_query := p_filters->>'searchQuery';
    v_date_filter := p_filters->>'dateFilter';
    if p_filters->>'customDateStart' is not null and p_filters->>'customDateStart' <> '' then
        v_custom_start := (p_filters->>'customDateStart')::timestamp with time zone;
    end if;
    if p_filters->>'customDateEnd' is not null and p_filters->>'customDateEnd' <> '' then
        v_custom_end := (p_filters->>'customDateEnd')::timestamp with time zone;
    end if;
    if v_date_filter = 'specificYear' then
        v_custom_start := date_trunc('year', to_date(p_filters->>'specificYear', 'YYYY'));
        v_custom_end := v_custom_start + interval '1 year' - interval '1 microsecond';
    elsif v_date_filter = 'specificMonth' then
        v_custom_start := date_trunc('month', to_date(p_filters->>'specificMonth', 'YYYY-MM'));
        v_custom_end := v_custom_start + interval '1 month' - interval '1 microsecond';
    elsif v_date_filter = 'specificDay' then
        v_custom_start := date_trunc('day', to_date(p_filters->>'specificDay', 'YYYY-MM-DD'));
        v_custom_end := v_custom_start + interval '1 day' - interval '1 microsecond';
    end if;
    if p_filters ? 'selectedItems' and jsonb_array_length(p_filters->'selectedItems') > 0 and not (p_filters->'selectedItems') @> '["all"]' then
        select array_agg(value) into v_selected_items from jsonb_array_elements_text(p_filters->'selectedItems');
    end if;
    if p_filters ? 'purchaseCount' and jsonb_array_length(p_filters->'purchaseCount') > 0 and not (p_filters->'purchaseCount') @> '["all"]' then
        select array_agg(value) into v_purchase_count from jsonb_array_elements_text(p_filters->'purchaseCount');
    end if;
    if p_filters->>'inactiveBeforeDate' is not null and p_filters->>'inactiveBeforeDate' <> '' then
        v_inactive_before := (p_filters->>'inactiveBeforeDate')::timestamp with time zone;
    end if;
    if p_filters->>'recompraMinDays' is not null and p_filters->>'recompraMinDays' <> '' then
        v_recompra_min := (p_filters->>'recompraMinDays')::integer;
    end if;
    if p_filters->>'recompraMaxDays' is not null and p_filters->>'recompraMaxDays' <> '' then
        v_recompra_max := (p_filters->>'recompraMaxDays')::integer;
    end if;
    if p_filters->>'spendAmount' is not null and p_filters->>'spendAmount' <> '' then
        v_spend_amount := (p_filters->>'spendAmount')::numeric;
    end if;
    v_spend_type := p_filters->>'spendType';
    v_spend_mode := p_filters->>'spendMode';
    -- SESSAO-101: "Cancelados e devolvidos" — os filtros da vida do cliente não valem
    -- (a tela os desliga, com a explicação); o padrão ("Vendas") segue igual
    v_fora := lower(coalesce(p_filters->>'situacao', 'vendas')) = 'fora';
    if v_fora then
        v_purchase_count := null;
        v_inactive_before := null;
        v_recompra_min := null;
        v_recompra_max := null;
        v_spend_amount := null;
    end if;
    -- SESSAO-54 (DT-G16): a ordem pedida pela tabela — 'asc' = a compra mais
    -- antiga primeiro, no resultado INTEIRO; sem a chave (ou qualquer outro
    -- valor), a ordem de sempre (a mais recente primeiro).
    v_asc := lower(coalesce(p_filters->>'sortOrder', 'desc')) = 'asc';
    v_digitos := regexp_replace(coalesce(v_search_query, ''), '\D', '', 'g');
    -- os limites de data resolvidos uma vez: o MESMO recorte do "ou" de 5 ramos de
    -- sempre, escrito de um jeito que o índice da data enxerga ("todo o período" = sem limite)
    if not (v_date_filter = 'all' or v_date_filter is null) then
        v_ini := v_custom_start;
        v_fim := v_custom_end;
    end if;

    -- O período inteiro sem busca nem produto: a tela já está pronta — a vida
    -- de cada cliente É o recorte (mesmos números de sempre, sem somar nada).
    if ((v_date_filter = 'all' or v_date_filter is null) or (v_custom_start is null and v_custom_end is null))
       and coalesce(v_search_query, '') = '' and v_selected_items is null and not v_fora then
        return query
        with f as (
            select c.* from public.plt_comercial_clientes c
             where (v_inactive_before is null or c.ultima_compra <= v_inactive_before)
               and (v_purchase_count is null or (
                    case when '10+' = any(v_purchase_count) and c.pedidos_vida >= 10 then true
                         else c.pedidos_vida::text = any(v_purchase_count)
                    end))
               and (v_recompra_min is null or c.gap_dias >= v_recompra_min)
               and (v_recompra_max is null or c.gap_dias <= v_recompra_max)
               and (v_spend_amount is null or (
                    case when v_spend_type = 'total' then
                        case when v_spend_mode = 'above' then c.faturamento_vida >= v_spend_amount
                             when v_spend_mode = 'below' then c.faturamento_vida <= v_spend_amount
                             else c.faturamento_vida between (v_spend_amount * 0.9) and (v_spend_amount * 1.1)
                        end
                    else
                        case when v_spend_mode = 'above' then (c.faturamento_vida / nullif(c.pedidos_vida, 0)) >= v_spend_amount
                             when v_spend_mode = 'below' then (c.faturamento_vida / nullif(c.pedidos_vida, 0)) <= v_spend_amount
                             else (c.faturamento_vida / nullif(c.pedidos_vida, 0)) between (v_spend_amount * 0.9) and (v_spend_amount * 1.1)
                        end
                    end))
        )
        select f.nome_max, f.telefone_max, f.pedidos_vida, f.faturamento_vida, f.itens_vida::integer,
               f.primeira_compra, f.ultima_compra, f.pedidos_vida, f.pedidos_vida >= 2,
               (select count(*) from f)
          from f
         order by case when v_asc then f.ultima_compra end asc,
                  case when not v_asc then f.ultima_compra end desc,
                  f.cid
         limit p_limit offset p_offset;
        return;
    end if;

    -- SESSAO-101: "Cancelados e devolvidos" — os clientes com esses pedidos no período,
    -- inclusive quem nunca teve venda ("pedidos na vida" conta só venda e pode ser 0)
    if v_fora then
        return query
        with period_records as (
            select v.cid, v.nome_cliente, v.telefone_cliente, v.valor_pedido, v.numero_itens, v.data_compra
              from public.plt_comercial_vendas v
             where v.estado <> 'venda' and v.cid is not null
               and ((v.data_compra >= coalesce(v_ini, '-infinity'::timestamptz) and v.data_compra <= coalesce(v_fim, 'infinity'::timestamptz))
                or (v_ini is null and v_fim is null and v.data_compra is null))
               and (v_search_query is null or v_search_query = '' or
                    v.nome_cliente ilike '%' || v_search_query || '%' or
                    (v_digitos <> '' and v.telefone_digitos ilike '%' || v_digitos || '%'))
               and (v_selected_items is null or v.item_nomes && v_selected_items)
        ),
        filtered_clients as (
            select pr.cid,
                   max(pr.nome_cliente) as max_nome,
                   max(pr.telefone_cliente) as max_telefone,
                   count(*) as q_pedidos,
                   sum(pr.valor_pedido) as f_total,
                   sum(pr.numero_itens) as t_itens,
                   max(pr.data_compra) as u_compra_periodo,
                   coalesce(max(ls.pedidos_vida), 0) as p_vida,
                   max(ls.primeira_compra) as data_p_compra,
                   coalesce(max(ls.pedidos_vida), 0) >= 2 as is_rec
              from period_records pr
              left join public.plt_comercial_clientes ls on ls.cid = pr.cid
             group by pr.cid
        )
        select max_nome::text, max_telefone::text, q_pedidos::integer, f_total, t_itens::integer, data_p_compra,
               u_compra_periodo, p_vida::integer, is_rec, (select count(*) from filtered_clients)
          from filtered_clients
         order by case when v_asc then u_compra_periodo end asc,
                  case when not v_asc then u_compra_periodo end desc,
                  cid
         limit p_limit offset p_offset;
        return;
    end if;

    return query
    with period_records as (
        select v.cid, v.nome_cliente, v.telefone_cliente, v.valor_pedido, v.numero_itens, v.data_compra
          from public.plt_comercial_vendas v
         where ((v.data_compra >= coalesce(v_ini, '-infinity'::timestamptz) and v.data_compra <= coalesce(v_fim, 'infinity'::timestamptz))
                or (v_ini is null and v_fim is null and v.data_compra is null))
           and (v_search_query is null or v_search_query = '' or
                v.nome_cliente ilike '%' || v_search_query || '%' or
                (v_digitos <> '' and v.telefone_digitos ilike '%' || v_digitos || '%'))
           and (v_selected_items is null or v.item_nomes && v_selected_items)
           and v.estado = 'venda'
    ),
    filtered_clients as (
        select pr.cid,
               max(pr.nome_cliente) as max_nome,
               max(pr.telefone_cliente) as max_telefone,
               count(*) as q_pedidos,
               sum(pr.valor_pedido) as f_total,
               sum(pr.numero_itens) as t_itens,
               max(pr.data_compra) as u_compra_periodo,
               max(ls.pedidos_vida) as p_vida,
               max(ls.primeira_compra) as data_p_compra,
               max(ls.pedidos_vida) >= 2 as is_rec
          from period_records pr
          join public.plt_comercial_clientes ls on ls.cid = pr.cid
         where (v_inactive_before is null or ls.ultima_compra <= v_inactive_before)
           and (v_purchase_count is null or (
                case when '10+' = any(v_purchase_count) and ls.pedidos_vida >= 10 then true
                     else ls.pedidos_vida::text = any(v_purchase_count)
                end))
           and (v_recompra_min is null or ls.gap_dias >= v_recompra_min)
           and (v_recompra_max is null or ls.gap_dias <= v_recompra_max)
           and (v_spend_amount is null or (
                case when v_spend_type = 'total' then
                    case when v_spend_mode = 'above' then ls.faturamento_vida >= v_spend_amount
                         when v_spend_mode = 'below' then ls.faturamento_vida <= v_spend_amount
                         else ls.faturamento_vida between (v_spend_amount * 0.9) and (v_spend_amount * 1.1)
                    end
                else
                    case when v_spend_mode = 'above' then (ls.faturamento_vida / nullif(ls.pedidos_vida, 0)) >= v_spend_amount
                         when v_spend_mode = 'below' then (ls.faturamento_vida / nullif(ls.pedidos_vida, 0)) <= v_spend_amount
                         else (ls.faturamento_vida / nullif(ls.pedidos_vida, 0)) between (v_spend_amount * 0.9) and (v_spend_amount * 1.1)
                    end
                end))
         group by pr.cid
    )
    select max_nome::text, max_telefone::text, q_pedidos::integer, f_total, t_itens::integer, data_p_compra,
           u_compra_periodo, p_vida::integer, is_rec, (select count(*) from filtered_clients)
      from filtered_clients
     order by case when v_asc then u_compra_periodo end asc,
              case when not v_asc then u_compra_periodo end desc,
              cid
     limit p_limit offset p_offset;
end;
$function$;

CREATE OR REPLACE FUNCTION public.fn_dashboard_scorecards(p_filters jsonb DEFAULT '{}'::jsonb)
 RETURNS TABLE(total_revenue numeric, total_orders integer, total_clients integer, recurrents integer, recurrence_rate numeric, avg_ticket numeric)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
    v_search_query text;
    v_date_filter text;
    v_custom_start timestamp with time zone;
    v_custom_end timestamp with time zone;
    v_selected_items text[];
    v_purchase_count text[];
    v_inactive_before timestamp with time zone;
    v_recompra_min integer;
    v_recompra_max integer;
    v_spend_amount numeric;
    v_spend_type text;
    v_spend_mode text;
    v_digitos text;
    v_ini timestamp with time zone;
    v_fim timestamp with time zone;
    v_total_revenue numeric;
    v_total_orders integer;
    v_total_clients integer;
    v_recurrents integer;
    v_recurrence_rate numeric;
    v_avg_ticket numeric;
    v_fora boolean;
begin
    perform plt_privado.fn_exigir(array['comercial.dashboard.ver', 'comercial.recompra.ver'], 'Você não tem acesso ao Comercial. Peça a liberação a um administrador.');
    -- RECRIADA DEPOIS DA TROCA (SESSAO-101): só venda conta (cancelado e devolvido ficam fora)
    v_search_query := p_filters->>'searchQuery';
    v_date_filter := p_filters->>'dateFilter';
    if p_filters->>'customDateStart' is not null and p_filters->>'customDateStart' <> '' then
        v_custom_start := (p_filters->>'customDateStart')::timestamp with time zone;
    end if;
    if p_filters->>'customDateEnd' is not null and p_filters->>'customDateEnd' <> '' then
        v_custom_end := (p_filters->>'customDateEnd')::timestamp with time zone;
    end if;
    if v_date_filter = 'specificYear' then
        v_custom_start := date_trunc('year', to_date(p_filters->>'specificYear', 'YYYY'));
        v_custom_end := v_custom_start + interval '1 year' - interval '1 microsecond';
    elsif v_date_filter = 'specificMonth' then
        v_custom_start := date_trunc('month', to_date(p_filters->>'specificMonth', 'YYYY-MM'));
        v_custom_end := v_custom_start + interval '1 month' - interval '1 microsecond';
    elsif v_date_filter = 'specificDay' then
        v_custom_start := date_trunc('day', to_date(p_filters->>'specificDay', 'YYYY-MM-DD'));
        v_custom_end := v_custom_start + interval '1 day' - interval '1 microsecond';
    end if;
    if p_filters ? 'selectedItems' and jsonb_array_length(p_filters->'selectedItems') > 0 and not (p_filters->'selectedItems') @> '["all"]' then
        select array_agg(value) into v_selected_items from jsonb_array_elements_text(p_filters->'selectedItems');
    end if;
    if p_filters ? 'purchaseCount' and jsonb_array_length(p_filters->'purchaseCount') > 0 and not (p_filters->'purchaseCount') @> '["all"]' then
        select array_agg(value) into v_purchase_count from jsonb_array_elements_text(p_filters->'purchaseCount');
    end if;
    if p_filters->>'inactiveBeforeDate' is not null and p_filters->>'inactiveBeforeDate' <> '' then
        v_inactive_before := (p_filters->>'inactiveBeforeDate')::timestamp with time zone;
    end if;
    if p_filters->>'recompraMinDays' is not null and p_filters->>'recompraMinDays' <> '' then
        v_recompra_min := (p_filters->>'recompraMinDays')::integer;
    end if;
    if p_filters->>'recompraMaxDays' is not null and p_filters->>'recompraMaxDays' <> '' then
        v_recompra_max := (p_filters->>'recompraMaxDays')::integer;
    end if;
    if p_filters->>'spendAmount' is not null and p_filters->>'spendAmount' <> '' then
        v_spend_amount := (p_filters->>'spendAmount')::numeric;
    end if;
    v_spend_type := p_filters->>'spendType';
    v_spend_mode := p_filters->>'spendMode';
    -- SESSAO-101: "Cancelados e devolvidos" — os filtros da vida do cliente não valem
    -- (a tela os desliga, com a explicação); o padrão ("Vendas") segue igual
    v_fora := lower(coalesce(p_filters->>'situacao', 'vendas')) = 'fora';
    if v_fora then
        v_purchase_count := null;
        v_inactive_before := null;
        v_recompra_min := null;
        v_recompra_max := null;
        v_spend_amount := null;
    end if;
    v_digitos := regexp_replace(coalesce(v_search_query, ''), '\D', '', 'g');
    -- os limites de data resolvidos uma vez: o MESMO recorte do "ou" de 5 ramos de
    -- sempre, escrito de um jeito que o índice da data enxerga ("todo o período" = sem limite)
    if not (v_date_filter = 'all' or v_date_filter is null) then
        v_ini := v_custom_start;
        v_fim := v_custom_end;
    end if;

    if v_fora then
        -- SESSAO-101: os clientes com cancelado ou devolvido no período (inclusive quem nunca
        -- teve venda); "recorrente" continua sendo 2 vendas ou mais na vida
        with period_records as (
            select v.cid, v.valor_pedido
              from public.plt_comercial_vendas v
             where v.estado <> 'venda' and v.cid is not null
               and ((v.data_compra >= coalesce(v_ini, '-infinity'::timestamptz) and v.data_compra <= coalesce(v_fim, 'infinity'::timestamptz))
                or (v_ini is null and v_fim is null and v.data_compra is null))
               and (v_search_query is null or v_search_query = '' or
                    v.nome_cliente ilike '%' || v_search_query || '%' or
                    (v_digitos <> '' and v.telefone_digitos ilike '%' || v_digitos || '%'))
               and (v_selected_items is null or v.item_nomes && v_selected_items)
        ),
        filtered_clients as (
            select pr.cid, count(*) as q_pedidos, sum(pr.valor_pedido) as f_total, coalesce(max(ls.pedidos_vida), 0) as p_vida
              from period_records pr
              left join public.plt_comercial_clientes ls on ls.cid = pr.cid
             group by pr.cid
        )
        select coalesce(sum(f_total), 0), coalesce(sum(q_pedidos), 0)::integer, count(*)::integer,
               count(*) filter (where p_vida >= 2)::integer
          into v_total_revenue, v_total_orders, v_total_clients, v_recurrents
          from filtered_clients;
    elsif ((v_date_filter = 'all' or v_date_filter is null) or (v_custom_start is null and v_custom_end is null))
       and coalesce(v_search_query, '') = '' and v_selected_items is null then
        -- o período inteiro: os totais saem da vida de cada cliente, já pronta
        select coalesce(sum(c.faturamento_vida), 0),
               coalesce(sum(c.pedidos_vida), 0)::integer,
               count(*)::integer,
               count(*) filter (where c.pedidos_vida >= 2)::integer
          into v_total_revenue, v_total_orders, v_total_clients, v_recurrents
          from public.plt_comercial_clientes c
         where (v_inactive_before is null or c.ultima_compra <= v_inactive_before)
           and (v_purchase_count is null or (
                case when '10+' = any(v_purchase_count) and c.pedidos_vida >= 10 then true
                     else c.pedidos_vida::text = any(v_purchase_count)
                end))
           and (v_recompra_min is null or c.gap_dias >= v_recompra_min)
           and (v_recompra_max is null or c.gap_dias <= v_recompra_max)
           and (v_spend_amount is null or (
                case when v_spend_type = 'total' then
                    case when v_spend_mode = 'above' then c.faturamento_vida >= v_spend_amount
                         when v_spend_mode = 'below' then c.faturamento_vida <= v_spend_amount
                         else c.faturamento_vida between (v_spend_amount * 0.9) and (v_spend_amount * 1.1)
                    end
                else
                    case when v_spend_mode = 'above' then (c.faturamento_vida / nullif(c.pedidos_vida, 0)) >= v_spend_amount
                         when v_spend_mode = 'below' then (c.faturamento_vida / nullif(c.pedidos_vida, 0)) <= v_spend_amount
                         else (c.faturamento_vida / nullif(c.pedidos_vida, 0)) between (v_spend_amount * 0.9) and (v_spend_amount * 1.1)
                    end
                end));
    else
        with period_records as (
            select v.cid, v.valor_pedido
              from public.plt_comercial_vendas v
             where ((v.data_compra >= coalesce(v_ini, '-infinity'::timestamptz) and v.data_compra <= coalesce(v_fim, 'infinity'::timestamptz))
                or (v_ini is null and v_fim is null and v.data_compra is null))
               and (v_search_query is null or v_search_query = '' or
                    v.nome_cliente ilike '%' || v_search_query || '%' or
                    (v_digitos <> '' and v.telefone_digitos ilike '%' || v_digitos || '%'))
               and (v_selected_items is null or v.item_nomes && v_selected_items)
               and v.estado = 'venda'
        ),
        filtered_clients as (
            select pr.cid, count(*) as q_pedidos, sum(pr.valor_pedido) as f_total, max(ls.pedidos_vida) as p_vida
              from period_records pr
              join public.plt_comercial_clientes ls on ls.cid = pr.cid
             where (v_inactive_before is null or ls.ultima_compra <= v_inactive_before)
               and (v_purchase_count is null or (
                    case when '10+' = any(v_purchase_count) and ls.pedidos_vida >= 10 then true
                         else ls.pedidos_vida::text = any(v_purchase_count)
                    end))
               and (v_recompra_min is null or ls.gap_dias >= v_recompra_min)
               and (v_recompra_max is null or ls.gap_dias <= v_recompra_max)
               and (v_spend_amount is null or (
                    case when v_spend_type = 'total' then
                        case when v_spend_mode = 'above' then ls.faturamento_vida >= v_spend_amount
                             when v_spend_mode = 'below' then ls.faturamento_vida <= v_spend_amount
                             else ls.faturamento_vida between (v_spend_amount * 0.9) and (v_spend_amount * 1.1)
                        end
                    else
                        case when v_spend_mode = 'above' then (ls.faturamento_vida / nullif(ls.pedidos_vida, 0)) >= v_spend_amount
                             when v_spend_mode = 'below' then (ls.faturamento_vida / nullif(ls.pedidos_vida, 0)) <= v_spend_amount
                             else (ls.faturamento_vida / nullif(ls.pedidos_vida, 0)) between (v_spend_amount * 0.9) and (v_spend_amount * 1.1)
                        end
                    end))
             group by pr.cid
        )
        select coalesce(sum(f_total), 0), coalesce(sum(q_pedidos), 0)::integer, count(*)::integer,
               count(*) filter (where p_vida >= 2)::integer
          into v_total_revenue, v_total_orders, v_total_clients, v_recurrents
          from filtered_clients;
    end if;

    if v_total_clients > 0 then
        v_recurrence_rate := (v_recurrents::numeric / v_total_clients::numeric) * 100.0;
    else
        v_recurrence_rate := 0;
    end if;
    if v_total_orders > 0 then
        v_avg_ticket := v_total_revenue / v_total_orders::numeric;
    else
        v_avg_ticket := 0;
    end if;

    return query select v_total_revenue, v_total_orders, v_total_clients, v_recurrents, v_recurrence_rate, v_avg_ticket;
end;
$function$;

CREATE OR REPLACE FUNCTION public.fn_dashboard_revenue_chart(p_start timestamp with time zone DEFAULT NULL::timestamp with time zone, p_end timestamp with time zone DEFAULT NULL::timestamp with time zone)
 RETURNS TABLE(month_str text, revenue numeric, orders integer)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
    v_mes_ini text;
    v_mes_fim text;
begin
    perform plt_privado.fn_exigir(array['comercial.dashboard.ver'], 'Você não tem acesso ao Comercial. Peça a liberação a um administrador.');
    -- RECRIADA DEPOIS DA TROCA (SESSAO-101): só venda conta (cancelado e devolvido ficam fora)
    select m.mes_ini, m.mes_fim into v_mes_ini, v_mes_fim from plt_privado.fn_comercial_meses_inteiros(p_start, p_end) m;
    if found then
        -- meses inteiros (o período todo, 1/3/6/12 meses): a conta do mês já está pronta
        return query
        select x.mes, x.receita, x.pedidos
          from (
            select m.mes, m.receita, m.pedidos
              from public.plt_comercial_mes m
             where (v_mes_ini is null or m.mes >= v_mes_ini)
               and (v_mes_fim is null or m.mes <= v_mes_fim)
               and m.pedidos > 0
            union all
            -- o período inteiro inclui os pedidos sem data (o "mês" vazio de sempre)
            select null::text, sum(v.valor_pedido), count(*)::integer
              from public.plt_comercial_vendas v
             where p_start is null and p_end is null and v.mes is null and v.estado = 'venda'
            having count(*) > 0
          ) x
         order by x.mes;
        return;
    end if;
    return query
    select v.mes, sum(v.valor_pedido), count(*)::integer
      from public.plt_comercial_vendas v
     where v.estado = 'venda'
       and (v.data_compra >= coalesce(p_start, '-infinity'::timestamptz) and v.data_compra <= coalesce(p_end, 'infinity'::timestamptz)
            or (p_start is null and p_end is null and v.data_compra is null))
     group by v.mes
     order by v.mes asc;
end;
$function$;

CREATE OR REPLACE FUNCTION public.fn_dashboard_top_items_overall(p_start timestamp with time zone DEFAULT NULL::timestamp with time zone, p_end timestamp with time zone DEFAULT NULL::timestamp with time zone)
 RETURNS TABLE(item_name text, quantidade integer)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
    v_mes_ini text;
    v_mes_fim text;
begin
    perform plt_privado.fn_exigir(array['comercial.dashboard.ver', 'comercial.recompra.ver'], 'Você não tem acesso ao Comercial. Peça a liberação a um administrador.');
    -- RECRIADA DEPOIS DA TROCA (SESSAO-101): só venda conta (cancelado e devolvido ficam fora)
    select m.mes_ini, m.mes_fim into v_mes_ini, v_mes_fim from plt_privado.fn_comercial_meses_inteiros(p_start, p_end) m;
    if found then
        return query
        select x.item_nome, sum(x.q)::integer as total
          from (
            select i.item_nome, i.quantidade as q
              from public.plt_comercial_itens_mes i
             where (v_mes_ini is null or i.mes >= v_mes_ini)
               and (v_mes_fim is null or i.mes <= v_mes_fim)
            union all
            select n, 1
              from public.plt_comercial_vendas v
             cross join lateral unnest(v.item_nomes) as n
             where p_start is null and p_end is null and v.mes is null and v.estado = 'venda'
          ) x
         group by x.item_nome
        having sum(x.q) > 0
         order by total desc, x.item_nome;
        return;
    end if;
    return query
    select n, count(*)::integer as q
      from public.plt_comercial_vendas v
     cross join lateral unnest(v.item_nomes) as n
     where v.estado = 'venda'
       and (v.data_compra >= coalesce(p_start, '-infinity'::timestamptz) and v.data_compra <= coalesce(p_end, 'infinity'::timestamptz)
            or (p_start is null and p_end is null and v.data_compra is null))
     group by n
     order by q desc, n;
end;
$function$;

CREATE OR REPLACE FUNCTION public.fn_dashboard_items(p_start timestamp with time zone DEFAULT NULL::timestamp with time zone, p_end timestamp with time zone DEFAULT NULL::timestamp with time zone)
 RETURNS TABLE(month_str text, item_name text, quantidade integer)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
    v_mes_ini text;
    v_mes_fim text;
begin
    perform plt_privado.fn_exigir(array['comercial.dashboard.ver'], 'Você não tem acesso ao Comercial. Peça a liberação a um administrador.');
    -- RECRIADA DEPOIS DA TROCA (SESSAO-101): só venda conta (cancelado e devolvido ficam fora)
    select m.mes_ini, m.mes_fim into v_mes_ini, v_mes_fim from plt_privado.fn_comercial_meses_inteiros(p_start, p_end) m;
    if found then
        return query
        select x.mes, x.item_nome, x.q
          from (
            select i.mes, i.item_nome, i.quantidade as q
              from public.plt_comercial_itens_mes i
             where (v_mes_ini is null or i.mes >= v_mes_ini)
               and (v_mes_fim is null or i.mes <= v_mes_fim)
               and i.quantidade > 0
            union all
            select null::text, n, count(*)::integer
              from public.plt_comercial_vendas v
             cross join lateral unnest(v.item_nomes) as n
             where p_start is null and p_end is null and v.mes is null and v.estado = 'venda'
             group by n
          ) x
         order by x.mes asc, x.q desc, x.item_nome;
        return;
    end if;
    return query
    select v.mes, n, count(*)::integer as q
      from public.plt_comercial_vendas v
     cross join lateral unnest(v.item_nomes) as n
     where v.estado = 'venda'
       and (v.data_compra >= coalesce(p_start, '-infinity'::timestamptz) and v.data_compra <= coalesce(p_end, 'infinity'::timestamptz)
            or (p_start is null and p_end is null and v.data_compra is null))
     group by v.mes, n
     order by v.mes asc, q desc, n;
end;
$function$;

CREATE OR REPLACE FUNCTION public.fn_dashboard_purchase_frequency(p_start timestamp with time zone DEFAULT NULL::timestamp with time zone, p_end timestamp with time zone DEFAULT NULL::timestamp with time zone)
 RETURNS TABLE(pedidos_count integer, faturamento_total numeric, clientes_count integer)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
begin
    perform plt_privado.fn_exigir(array['comercial.dashboard.ver'], 'Você não tem acesso ao Comercial. Peça a liberação a um administrador.');
    -- RECRIADA DEPOIS DA TROCA (SESSAO-101): só venda conta (cancelado e devolvido ficam fora)
    if p_start is null and p_end is null then
        -- o período inteiro: a vida de cada cliente já está pronta
        return query
        with por_cliente as (
            select c.pedidos_vida::bigint as qtd, c.faturamento_vida as fat, 1 as conta
              from public.plt_comercial_clientes c
            union all
            select count(*), sum(v.valor_pedido), 0
              from public.plt_comercial_vendas v
             where v.cid is null and v.estado = 'venda'
            having count(*) > 0
        )
        select p.qtd::integer, sum(p.fat), sum(p.conta)::integer
          from por_cliente p
         group by p.qtd
         order by p.qtd asc
         limit 15;
        return;
    end if;
    return query
    with client_period_stats as (
        select v.cid as client_id, count(*) as qtd_pedidos, sum(v.valor_pedido) as faturamento
          from public.plt_comercial_vendas v
         where v.estado = 'venda'
           and (v.data_compra >= coalesce(p_start, '-infinity'::timestamptz) and v.data_compra <= coalesce(p_end, 'infinity'::timestamptz)
            or (p_start is null and p_end is null and v.data_compra is null))
         group by v.cid
    )
    select qtd_pedidos::integer, sum(faturamento), count(client_id)::integer
      from client_period_stats
     group by qtd_pedidos
     order by qtd_pedidos asc
     limit 15;
end;
$function$;

CREATE OR REPLACE FUNCTION public.fn_dashboard_transitions_summary(p_start timestamp with time zone DEFAULT NULL::timestamp with time zone, p_end timestamp with time zone DEFAULT NULL::timestamp with time zone)
 RETURNS TABLE(purchase_number integer, avg_days numeric, client_count integer)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
begin
    perform plt_privado.fn_exigir(array['comercial.dashboard.ver'], 'Você não tem acesso ao Comercial. Peça a liberação a um administrador.');
    -- RECRIADA DEPOIS DA TROCA (SESSAO-101): só venda conta (cancelado e devolvido ficam fora)
    return query
    select v.ordem_cliente,
           avg(extract(day from (v.data_compra - v.data_anterior)))::numeric,
           count(distinct v.cid)::integer
      from public.plt_comercial_vendas v
     where v.ordem_cliente > 1
       and v.estado = 'venda'
       and (v.data_compra >= coalesce(p_start, '-infinity'::timestamptz) and v.data_compra <= coalesce(p_end, 'infinity'::timestamptz)
            or (p_start is null and p_end is null and v.data_compra is null))
     group by v.ordem_cliente
     order by v.ordem_cliente asc;
end;
$function$;

CREATE OR REPLACE FUNCTION public.fn_dashboard_transition_clients(p_purchase_number integer, p_start timestamp with time zone DEFAULT NULL::timestamp with time zone, p_end timestamp with time zone DEFAULT NULL::timestamp with time zone, p_limit integer DEFAULT 20, p_offset integer DEFAULT 0)
 RETURNS TABLE(client_id text, days_since_last integer, prev_date timestamp with time zone, curr_date timestamp with time zone)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
begin
    perform plt_privado.fn_exigir(array['comercial.dashboard.ver'], 'Você não tem acesso ao Comercial. Peça a liberação a um administrador.');
    -- RECRIADA DEPOIS DA TROCA (SESSAO-101): só venda conta (cancelado e devolvido ficam fora)
    return query
    select coalesce(nullif(trim(v.nome_cliente), ''), v.telefone_cliente::text),
           extract(day from (v.data_compra - v.data_anterior))::integer as dias,
           v.data_anterior,
           v.data_compra
      from public.plt_comercial_vendas v
     where v.ordem_cliente = p_purchase_number
       and v.estado = 'venda'
       and (v.data_compra >= coalesce(p_start, '-infinity'::timestamptz) and v.data_compra <= coalesce(p_end, 'infinity'::timestamptz)
            or (p_start is null and p_end is null and v.data_compra is null))
     order by dias asc, v.data_compra, v.pedido_id
     limit p_limit offset p_offset;
end;
$function$;

CREATE OR REPLACE FUNCTION public.fn_clientes_consolidados(p_min_pedidos integer DEFAULT NULL::integer, p_ordem text DEFAULT 'pedidos'::text, p_limit integer DEFAULT 50)
 RETURNS TABLE(id_cliente text, nome_cliente text, telefone_cliente text, total_pedidos bigint, faturamento_total numeric, total_itens bigint, primeira_compra timestamp with time zone, ultima_compra timestamp with time zone)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
    v_lim integer := least(coalesce(p_limit, 50), 1000);
begin
    perform plt_privado.fn_exigir(array['comercial.recompra.ver', 'comercial.dashboard.ver', 'comercial.listas.criar'], 'Você não tem acesso ao Comercial. Peça a liberação a um administrador.');
    -- RECRIADA DEPOIS DA TROCA (SESSAO-101): só venda conta (cancelado e devolvido ficam fora)
    -- a vida de cada cliente já está pronta: o topo sai pelo índice da ordem
    -- pedida (+ o "cliente sem chave", se existir) e a ordem final é a de sempre
    if p_ordem = 'faturamento' then
        return query
        with topo as (
            (select c.cid, c.nome_max, c.telefone_max, c.pedidos_vida::bigint as tp, c.faturamento_vida as fat,
                    c.itens_vida, c.primeira_compra, c.ultima_compra
               from public.plt_comercial_clientes c
              where p_min_pedidos is null or c.pedidos_vida >= p_min_pedidos
              order by c.faturamento_vida desc nulls last, c.pedidos_vida desc, c.cid
              limit v_lim)
            union all
            (select null::text, max(v.nome_cliente::text), max(v.telefone_cliente::text), count(*), sum(v.valor_pedido),
                    sum(v.numero_itens), min(v.data_compra), max(v.data_compra)
               from public.plt_comercial_vendas v
              where v.cid is null and v.estado = 'venda'
             having count(*) > 0 and (p_min_pedidos is null or count(*) >= p_min_pedidos))
        )
        select * from topo
         order by topo.fat desc nulls last, topo.tp desc, topo.fat desc, topo.cid
         limit v_lim;
    else
        return query
        with topo as (
            (select c.cid, c.nome_max, c.telefone_max, c.pedidos_vida::bigint as tp, c.faturamento_vida as fat,
                    c.itens_vida, c.primeira_compra, c.ultima_compra
               from public.plt_comercial_clientes c
              where p_min_pedidos is null or c.pedidos_vida >= p_min_pedidos
              order by c.pedidos_vida desc, c.faturamento_vida desc, c.cid
              limit v_lim)
            union all
            (select null::text, max(v.nome_cliente::text), max(v.telefone_cliente::text), count(*), sum(v.valor_pedido),
                    sum(v.numero_itens), min(v.data_compra), max(v.data_compra)
               from public.plt_comercial_vendas v
              where v.cid is null and v.estado = 'venda'
             having count(*) > 0 and (p_min_pedidos is null or count(*) >= p_min_pedidos))
        )
        select * from topo
         order by topo.tp desc, topo.fat desc, topo.cid
         limit v_lim;
    end if;
end;
$function$;

-- ----------------------------------------------------------------------------
-- 7 · As duas portas novas (forma nova = nome novo)
-- ----------------------------------------------------------------------------

-- Os números do topo (os mesmos de fn_dashboard_scorecards, com os mesmos
-- filtros) + a linha "Fora da conta": os cancelados e os devolvidos do mesmo
-- período (e da mesma busca e itens), em número e valor — numa leitura só.
create or replace function public.plt_fn_comercial_numeros(p_filters jsonb default '{}'::jsonb)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_f       jsonb := coalesce(p_filters, '{}'::jsonb);
  r         record;
  v_ini     timestamptz;
  v_fim     timestamptz;
  v_busca   text := v_f->>'searchQuery';
  v_digitos text := regexp_replace(coalesce(v_f->>'searchQuery', ''), '\D', '', 'g');
  v_itens   text[];
  v_fora    record;
begin
  perform plt_privado.fn_exigir(array['comercial.dashboard.ver', 'comercial.recompra.ver'], 'Você não tem acesso ao Comercial. Peça a liberação a um administrador.');
  select * into r from public.fn_dashboard_scorecards(v_f);
  select p.ini, p.fim into v_ini, v_fim from plt_privado.fn_comercial_periodo(v_f) p;
  if jsonb_typeof(v_f->'selectedItems') = 'array' and jsonb_array_length(v_f->'selectedItems') > 0
     and not (v_f->'selectedItems') @> '["all"]' then
    select array_agg(value) into v_itens from jsonb_array_elements_text(v_f->'selectedItems');
  end if;

  select count(*) filter (where v.estado = 'cancelado')::integer                    as cancelados,
         coalesce(sum(v.valor_pedido) filter (where v.estado = 'cancelado'), 0)      as valor_cancelados,
         count(*) filter (where v.estado = 'devolvido')::integer                    as devolvidos,
         coalesce(sum(v.valor_pedido) filter (where v.estado = 'devolvido'), 0)      as valor_devolvidos
    into v_fora
    from public.plt_comercial_vendas v
   where v.estado <> 'venda'
     and ((v.data_compra >= coalesce(v_ini, '-infinity'::timestamptz) and v.data_compra <= coalesce(v_fim, 'infinity'::timestamptz))
          or (v_ini is null and v_fim is null and v.data_compra is null))
     and (coalesce(v_busca, '') = '' or v.nome_cliente ilike '%' || v_busca || '%'
          or (v_digitos <> '' and v.telefone_digitos ilike '%' || v_digitos || '%'))
     and (v_itens is null or v.item_nomes && v_itens);

  return jsonb_build_object(
    'total_revenue',   r.total_revenue,
    'total_orders',    r.total_orders,
    'total_clients',   r.total_clients,
    'recurrents',      r.recurrents,
    'recurrence_rate', r.recurrence_rate,
    'avg_ticket',      r.avg_ticket,
    'fora', jsonb_build_object(
      'cancelados',       v_fora.cancelados,
      'valor_cancelados', v_fora.valor_cancelados,
      'devolvidos',       v_fora.devolvidos,
      'valor_devolvidos', v_fora.valor_devolvidos));
end;
$$;

revoke all on function public.plt_fn_comercial_numeros(jsonb) from public, anon;
grant execute on function public.plt_fn_comercial_numeros(jsonb) to authenticated, service_role;

comment on function public.plt_fn_comercial_numeros(jsonb) is
  'SESSAO-101: os números do topo do Dashboard comercial e do Painel de recompra (os de fn_dashboard_scorecards, com os mesmos filtros; só venda no padrão, "situacao": "fora" = os cancelados e devolvidos) + "fora": cancelados e devolvidos do período, em número e valor. Permissão comercial.dashboard.ver ou comercial.recompra.ver.';

-- O histórico do cliente com o estado de cada pedido (as janelas de histórico e
-- de itens mostram o selo "Cancelado" / "Devolvido" e não somam esses pedidos).
-- O mesmo recorte de fn_vendas_cliente (que fica como está, para o site de hoje).
create or replace function public.plt_fn_comercial_vendas_cliente(p_telefones text[] default null::text[],
                                                                  p_nome_exato text default null::text,
                                                                  p_nome_parcial text default null::text)
returns table(id uuid, numero_pedido character varying, nome_cliente character varying, telefone_cliente character varying,
              data_compra timestamp with time zone, valor_pedido numeric, numero_itens integer, itens_comprados jsonb,
              created_at timestamp with time zone, estado text)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
begin
  perform plt_privado.fn_exigir(array['comercial.recompra.ver', 'comercial.dashboard.ver', 'comercial.listas.ver'], 'Você não tem acesso ao Comercial. Peça a liberação a um administrador.');
  if (p_telefones is null or coalesce(array_length(p_telefones, 1), 0) = 0)
     and nullif(trim(coalesce(p_nome_exato, '')), '') is null
     and nullif(trim(coalesce(p_nome_parcial, '')), '') is null then
    return;
  end if;
  return query
  select v.id, v.numero_pedido, v.nome_cliente, v.telefone_cliente,
         v.data_compra, v.valor_pedido, v.numero_itens, v.itens_comprados, v.created_at, v.estado
    from public.plt_comercial_vendas v
   where (select plt_privado.fn_pode('comercial.recompra.ver'))   -- o mesmo portão da view vendas_marketing (o que fn_tem_modulo('comercial') pergunta ao motor)
     and ((p_telefones is not null and v.telefone_cliente = any(p_telefones))
          or (nullif(trim(coalesce(p_nome_exato, '')), '') is not null and v.nome_cliente = p_nome_exato)
          or (nullif(trim(coalesce(p_nome_parcial, '')), '') is not null and v.nome_cliente ilike '%' || p_nome_parcial || '%'))
   order by v.data_compra asc, v.pedido_id;
end;
$$;

revoke all on function public.plt_fn_comercial_vendas_cliente(text[], text, text) from public, anon;
grant execute on function public.plt_fn_comercial_vendas_cliente(text[], text, text) to authenticated, service_role;

comment on function public.plt_fn_comercial_vendas_cliente(text[], text, text) is
  'SESSAO-101: o histórico do cliente (o recorte de fn_vendas_cliente) com o estado de cada pedido — venda | cancelado | devolvido. Permissão comercial.recompra.ver, comercial.dashboard.ver ou comercial.listas.ver.';

-- ----------------------------------------------------------------------------
-- 8 · Os gatilhos: o dos pedidos passa a ouvir a situação e os marcadores; o da
--     conta do "Menos comprados", o estado da venda pronta
-- ----------------------------------------------------------------------------
drop trigger if exists plt_pedidos_comercial_upd on public.pedidos;
create trigger plt_pedidos_comercial_upd
  after update on public.pedidos
  for each row
  when (old.numero is distinct from new.numero
        or old.cliente_id is distinct from new.cliente_id
        or old.data_pedido is distinct from new.data_pedido
        or old.total_pedido is distinct from new.total_pedido
        or old.criado_em is distinct from new.criado_em
        or old.situacao is distinct from new.situacao
        or old.marcadores is distinct from new.marcadores
        or (old.raw -> 'cliente' ->> 'nome') is distinct from (new.raw -> 'cliente' ->> 'nome')
        or (old.raw -> 'itens') is distinct from (new.raw -> 'itens'))
  execute function plt_privado.fn_comercial_pedido_mudou();

drop trigger if exists plt_comercial_vendas_catalogo on public.plt_comercial_vendas;
create trigger plt_comercial_vendas_catalogo
  after insert or delete or update of mes, data_compra, itens_comprados, estado on public.plt_comercial_vendas
  for each row execute function plt_privado.fn_comercial_cat_venda_mudou();

-- ----------------------------------------------------------------------------
-- 9 · O DADO (autorizado pelo dono em 29/12/2026 18:41): o estado de cada venda
--     pronta e as contas prontas do Comercial refeitas com a regra nova. Só o
--     dado derivado do Comercial; nenhuma tabela da integração muda.
-- ----------------------------------------------------------------------------
do $$
begin
  perform plt_privado.fn_comercial_reconstruir();
  perform plt_privado.fn_comercial_cat_reconstruir();
end;
$$;

analyze public.plt_comercial_vendas;
analyze public.plt_comercial_clientes;
analyze public.plt_comercial_mes;
analyze public.plt_comercial_itens_mes;
analyze public.plt_comercial_itens_venda;
analyze public.plt_comercial_itens_catalogo;
analyze public.plt_comercial_itens_codigo;
