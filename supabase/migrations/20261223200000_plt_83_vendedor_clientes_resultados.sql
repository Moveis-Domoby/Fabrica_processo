-- ============================================================================
-- SESSAO-83 · Painel do vendedor — Meus clientes e Meus resultados
-- (pedido do dono de 14/12/2026, 04:52; design aprovado em 23/12/2026, 07:03)
--
-- O QUE ESTA ATUALIZAÇÃO FAZ (só acrescenta — nada que existe muda):
--   1 · as regras pequenas (privadas): o telefone só com dígitos e sem o 55, a
--       chave da PESSOA (CPF/CNPJ → telefone → cadastro), o texto da busca;
--   2 · o DADO DERIVADO, em tabelas da plataforma (as da integração do Tiny —
--       pedidos, clientes, pedido_itens — NÃO se alteram):
--         plt_vendedor_vendas    — um por pedido (o vendedor do Tiny, a pessoa,
--                                  venda/cancelado/devolvido, os itens sem frete,
--                                  o dia da entrega, a 1ª venda da pessoa);
--         plt_vendedor_clientes  — um por vendedor × pessoa com venda (pedidos e
--                                  total com ele, a última compra na LOJA, o texto
--                                  da busca);
--         plt_vendedor_dia       — um por vendedor × dia (vendas, faturamento,
--                                  cancelados e devolvidos, em número e valor);
--         plt_vendedor_pendentes — o pedido que não deu para refazer na hora;
--   3 · a maquinaria (privada) que refaz só o que mudou, e os GATILHOS: o pedido
--       (gravado, apagado, número, cliente, data, total, situação, marcadores,
--       vendedor, itens), o cliente (documento, telefone, nome, bairro, cidade), o
--       pedido excluído no Tiny e a entrega no card do pedido. À prova de falha:
--       nada aqui derruba a gravação do Tiny;
--   4 · as três PORTAS novas (só de quem está logado, com a permissão do painel):
--         plt_fn_vendedor_clientes   — Meus clientes (contagens + a lista, por cursor)
--         plt_fn_vendedor_cliente    — a janela do cliente (os pedidos feitos COM ELE)
--         plt_fn_vendedor_resultados — Meus resultados (o mês inteiro, pronto)
--   5 · a CARGA (o preenchimento do dado derivado — autorizado no pedido, "Para o
--       publicador": "Dado: só o preenchimento do dado derivado novo desta sessão").
--
-- AS REGRAS DO DONO (o pedido da SESSAO-83):
--   · venda = tudo o que não foi cancelado nem devolvido; o excluído no Tiny não é
--     venda (nem entra aqui). Cancelado E devolvido conta uma vez, como cancelado;
--   · recompra = compra com 7 dias ou mais depois da primeira;
--   · a pessoa: CPF/CNPJ; sem documento, o telefone só com dígitos (sem o 55); sem
--     os dois, o cadastro;
--   · o vendedor = o código do Tiny do pedido (id_vendedor); 0 ou vazio = sem
--     vendedor / fábrica → não entra em vendedor nenhum (fn_vendedor_do_pedido);
--   · as telas atuais do Comercial ainda contam os cancelados: NÃO são tocadas.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1 · As regras pequenas
-- ----------------------------------------------------------------------------
create or replace function plt_privado.fn_vv_digitos(p text)
returns text
language sql
immutable
parallel safe
set search_path = ''
as $$ select regexp_replace(coalesce(p, ''), '\D', '', 'g') $$;

-- o telefone só com dígitos, sem o 55 do país (a mesma regra de plt_comercial_vendas.telefone_normalizado)
create or replace function plt_privado.fn_vv_telefone(p text)
returns text
language sql
immutable
parallel safe
set search_path = ''
as $$
  select case when length(d) > 11 and d like '55%' then substring(d from 3) else d end
    from (select regexp_replace(coalesce(p, ''), '\D', '', 'g') as d) x
$$;

-- o texto da busca: minúsculo, sem acento, espaços juntados
create or replace function plt_privado.fn_vv_texto(p text)
returns text
language sql
immutable
parallel safe
set search_path = ''
as $$
  select regexp_replace(btrim(lower(translate(coalesce(p, ''),
           'ÁÀÂÃÄÅáàâãäåÉÈÊËéèêëÍÌÎÏíìîïÓÒÔÕÖóòôõöÚÙÛÜúùûüÇçÑñ',
           'AAAAAAaaaaaaEEEEeeeeIIIIiiiiOOOOOoooooUUUUuuuuCcNn'))), '\s+', ' ', 'g')
$$;

-- A CHAVE DA PESSOA (opaca: nada de documento ou telefone na chave que vai à tela)
create or replace function plt_privado.fn_vv_pessoa(p_cpf_cnpj text, p_telefone text, p_cliente_id bigint, p_pedido_id bigint)
returns uuid
language sql
immutable
parallel safe
set search_path = ''
as $$
  select md5(case
               when length(plt_privado.fn_vv_digitos(p_cpf_cnpj)) >= 11 then 'd:' || plt_privado.fn_vv_digitos(p_cpf_cnpj)
               when length(plt_privado.fn_vv_telefone(p_telefone)) >= 8 then 't:' || plt_privado.fn_vv_telefone(p_telefone)
               when p_cliente_id is not null then 'c:' || p_cliente_id
               else 'p:' || p_pedido_id
             end)::uuid
$$;

create or replace function plt_privado.fn_vv_hoje()
returns date
language sql
stable
set search_path = ''
as $$ select (now() at time zone 'America/Fortaleza')::date $$;

comment on function plt_privado.fn_vv_pessoa(text, text, bigint, bigint) is
  'SESSAO-83: a PESSOA do Painel do vendedor — pelo CPF/CNPJ (só dígitos, 11 ou mais); sem documento, pelo telefone só com dígitos e sem o 55 (8 ou mais); sem os dois, pelo cadastro (cliente); sem cadastro, o próprio pedido. Opaca (md5): a chave que vai à tela não carrega documento nem telefone.';

revoke all on function plt_privado.fn_vv_digitos(text), plt_privado.fn_vv_telefone(text), plt_privado.fn_vv_texto(text),
  plt_privado.fn_vv_pessoa(text, text, bigint, bigint), plt_privado.fn_vv_hoje() from public, anon, authenticated;

-- ----------------------------------------------------------------------------
-- 2 · O dado derivado (tabelas da plataforma; só a maquinaria escreve, só as
--     portas DEFINER leem — RLS ligado sem regra, acesso revogado)
-- ----------------------------------------------------------------------------
create table if not exists public.plt_vendedor_vendas (
  pedido_id     bigint primary key,           -- = pedidos.id
  numero        integer not null,
  vendedor      text,                         -- o código do Tiny; nulo = sem vendedor / fábrica
  pessoa        uuid not null,                -- plt_privado.fn_vv_pessoa
  cliente_id    bigint,
  data          date,                         -- a data do pedido
  valor         numeric(12,2) not null default 0,
  estado        text not null,                -- venda | cancelado | devolvido
  primeira      date,                         -- a 1ª VENDA da pessoa na loja inteira (projeção)
  itens         jsonb not null default '[]'::jsonb,  -- sem o frete: [{p: produto do Tiny, d: descrição, q: unidades, v: valor}]
  entregue_dia  date,                         -- o dia da entrega vigente (plt_cards.entrega_em, no fuso da fábrica)
  atualizado_em timestamptz not null default now(),
  constraint plt_vendedor_vendas_estado_ck check (estado in ('venda', 'cancelado', 'devolvido'))
);
comment on table public.plt_vendedor_vendas is
  'SESSAO-83: o pedido para o Painel do vendedor (Meus clientes e Meus resultados) — um por pedido que existe no Tiny. Projeção dos pedidos e clientes da integração (nunca escrita à mão): refeita pelos gatilhos de pedidos, clientes, plt_pedidos_excluidos_tiny e plt_cards (a entrega).';
create index if not exists plt_vendedor_vendas_vendedor_data_idx on public.plt_vendedor_vendas (vendedor, data) where vendedor is not null;
create index if not exists plt_vendedor_vendas_vendedor_pessoa_idx on public.plt_vendedor_vendas (vendedor, pessoa, data desc, numero desc) where vendedor is not null;
create index if not exists plt_vendedor_vendas_pessoa_idx on public.plt_vendedor_vendas (pessoa, data);
create index if not exists plt_vendedor_vendas_vendedor_numero_idx on public.plt_vendedor_vendas (vendedor, numero) where vendedor is not null;
create index if not exists plt_vendedor_vendas_entregue_idx on public.plt_vendedor_vendas (vendedor, entregue_dia) where vendedor is not null and entregue_dia is not null;
create index if not exists plt_vendedor_vendas_cliente_idx on public.plt_vendedor_vendas (cliente_id) where cliente_id is not null;

create table if not exists public.plt_vendedor_clientes (
  vendedor       text not null,
  pessoa         uuid not null,
  pedidos        integer not null,            -- as VENDAS com ele
  total          numeric(14,2) not null,      -- o total das vendas com ele
  ultima_com_ele date,
  ultima_loja    date,                        -- a última venda da pessoa na LOJA inteira
  nome           text not null default '',
  telefone       text not null default '',    -- só dígitos, sem o 55
  bairro         text,
  cidade         text,
  busca          text not null default '',    -- nome sem acento + telefone + documento (só dígitos)
  atualizado_em  timestamptz not null default now(),
  primary key (vendedor, pessoa)
);
comment on table public.plt_vendedor_clientes is
  'SESSAO-83: a pessoa de cada vendedor (com pelo menos uma venda com ele) — pedidos e total com ele, a última compra com ele e na loja inteira, o nome, o telefone e o lugar do pedido mais recente com ele, o texto da busca. Projeção de plt_vendedor_vendas.';
create index if not exists plt_vendedor_clientes_total_idx on public.plt_vendedor_clientes (vendedor, total desc, pessoa);
-- o filtro "Todos" ordena pela última compra COM ESTE vendedor (a da loja inteira insinuaria a venda do outro)
create index if not exists plt_vendedor_clientes_ultima_idx on public.plt_vendedor_clientes (vendedor, (coalesce(ultima_com_ele, date '1900-01-01')) desc, pessoa);
create index if not exists plt_vendedor_clientes_parado_idx on public.plt_vendedor_clientes (vendedor, ultima_loja);
create index if not exists plt_vendedor_clientes_pessoa_idx on public.plt_vendedor_clientes (pessoa);
create index if not exists plt_vendedor_clientes_busca_idx on public.plt_vendedor_clientes using gin (busca extensions.gin_trgm_ops);

create table if not exists public.plt_vendedor_dia (
  vendedor         text not null,
  dia              date not null,
  vendas           integer not null default 0,
  valor            numeric(14,2) not null default 0,
  cancelados       integer not null default 0,
  valor_cancelados numeric(14,2) not null default 0,
  devolvidos       integer not null default 0,
  valor_devolvidos numeric(14,2) not null default 0,
  primary key (vendedor, dia)
);
comment on table public.plt_vendedor_dia is
  'SESSAO-83: o dia de cada vendedor (pela data do pedido) — vendas e faturamento, cancelados e devolvidos. Projeção de plt_vendedor_vendas; o gráfico de seis meses lê ~180 linhas, qualquer que seja o volume.';

create table if not exists public.plt_vendedor_pendentes (
  pedido_id  bigint primary key,
  erro       text,
  tentativas integer not null default 1,
  em         timestamptz not null default now()
);
comment on table public.plt_vendedor_pendentes is
  'SESSAO-83: o pedido que não deu para refazer no Painel do vendedor na hora (o gatilho nunca derruba a gravação do Tiny) — a próxima gravação tenta de novo, até 5 vezes.';

alter table public.plt_vendedor_vendas enable row level security;
alter table public.plt_vendedor_clientes enable row level security;
alter table public.plt_vendedor_dia enable row level security;
alter table public.plt_vendedor_pendentes enable row level security;
revoke all on public.plt_vendedor_vendas, public.plt_vendedor_clientes, public.plt_vendedor_dia, public.plt_vendedor_pendentes
  from public, anon, authenticated;

-- ----------------------------------------------------------------------------
-- 3 · A maquinaria
-- ----------------------------------------------------------------------------

-- O pedido como o Painel do vendedor o vê (só os que existem no Tiny)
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
         case
           when plt_privado.fn_situacao_normalizada(p.situacao) = 'cancelado' then 'cancelado'
           when exists (select 1 from unnest(coalesce(p.marcadores, '{}'::text[])) m
                         where plt_privado.fn_situacao_normalizada(btrim(m)) = 'devolvido') then 'devolvido'
           else 'venda'
         end,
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

-- As pessoas: a 1ª venda (nas linhas de pedido) e a última venda na loja (nas linhas de vendedor)
create or replace function plt_privado.fn_vv_pessoas_refazer(p_pessoas uuid[])
returns void
language sql
volatile
security definer
set search_path = public, pg_temp
as $$
  with vida as (
    select x.pessoa, min(v.data) filter (where v.estado = 'venda') as primeira,
           max(v.data) filter (where v.estado = 'venda') as ultima
      from unnest(p_pessoas) as x(pessoa)
      left join public.plt_vendedor_vendas v on v.pessoa = x.pessoa
     group by x.pessoa
  ), um as (
    update public.plt_vendedor_vendas v set primeira = vida.primeira
      from vida
     where v.pessoa = vida.pessoa and v.primeira is distinct from vida.primeira
    returning 1
  )
  update public.plt_vendedor_clientes c set ultima_loja = vida.ultima, atualizado_em = now()
    from vida
   where c.pessoa = vida.pessoa and c.ultima_loja is distinct from vida.ultima;
$$;

-- Um vendedor × pessoa: refeito do zero (some quando não sobra venda com ele)
create or replace function plt_privado.fn_vv_pares_refazer(p_vendedores text[], p_pessoas uuid[])
returns void
language plpgsql
volatile
security definer
set search_path = public, pg_temp
as $$
begin
  delete from public.plt_vendedor_clientes c
   using unnest(p_vendedores, p_pessoas) as x(vendedor, pessoa)
   where c.vendedor = x.vendedor and c.pessoa = x.pessoa;
  insert into public.plt_vendedor_clientes (vendedor, pessoa, pedidos, total, ultima_com_ele, ultima_loja,
                                            nome, telefone, bairro, cidade, busca)
  select a.vendedor, a.pessoa, a.pedidos, a.total, a.ultima,
         (select max(t.data) from public.plt_vendedor_vendas t where t.pessoa = a.pessoa and t.estado = 'venda'),
         coalesce(nullif(btrim(c.nome), ''), 'Cliente sem nome'),
         plt_privado.fn_vv_telefone(coalesce(nullif(trim(c.fone), ''), nullif(trim(c.raw ->> 'celular'), ''))),
         nullif(btrim(c.bairro), ''), nullif(btrim(c.cidade), ''),
         btrim(concat_ws(' ', plt_privado.fn_vv_texto(c.nome),
                         nullif(plt_privado.fn_vv_telefone(coalesce(nullif(trim(c.fone), ''), nullif(trim(c.raw ->> 'celular'), ''))), ''),
                         nullif(plt_privado.fn_vv_digitos(c.cpf_cnpj), '')))
    from (select v.vendedor, v.pessoa, count(*)::int as pedidos, sum(v.valor) as total, max(v.data) as ultima,
                 (array_agg(v.cliente_id order by v.data desc nulls last, v.numero desc))[1] as cliente_id
            from (select distinct x.vendedor, x.pessoa from unnest(p_vendedores, p_pessoas) as x(vendedor, pessoa)
                   where x.vendedor is not null) k
            join public.plt_vendedor_vendas v on v.vendedor = k.vendedor and v.pessoa = k.pessoa and v.estado = 'venda'
           group by v.vendedor, v.pessoa) a
    left join public.clientes c on c.id = a.cliente_id;
end;
$$;

-- Um vendedor × dia: refeito do zero
create or replace function plt_privado.fn_vv_dias_refazer(p_vendedores text[], p_dias date[])
returns void
language plpgsql
volatile
security definer
set search_path = public, pg_temp
as $$
begin
  delete from public.plt_vendedor_dia d
   using unnest(p_vendedores, p_dias) as x(vendedor, dia)
   where d.vendedor = x.vendedor and d.dia = x.dia;
  insert into public.plt_vendedor_dia (vendedor, dia, vendas, valor, cancelados, valor_cancelados, devolvidos, valor_devolvidos)
  select v.vendedor, v.data,
         count(*) filter (where v.estado = 'venda'), coalesce(sum(v.valor) filter (where v.estado = 'venda'), 0),
         count(*) filter (where v.estado = 'cancelado'), coalesce(sum(v.valor) filter (where v.estado = 'cancelado'), 0),
         count(*) filter (where v.estado = 'devolvido'), coalesce(sum(v.valor) filter (where v.estado = 'devolvido'), 0)
    from (select distinct x.vendedor, x.dia from unnest(p_vendedores, p_dias) as x(vendedor, dia)
           where x.vendedor is not null and x.dia is not null) k
    join public.plt_vendedor_vendas v on v.vendedor = k.vendedor and v.data = k.dia
   group by v.vendedor, v.data;
end;
$$;

-- REFAZER pedidos: o antes e o depois de cada um, e só as contas que eles tocam
create or replace function plt_privado.fn_vv_refazer(p_ids bigint[])
returns void
language plpgsql
volatile
security definer
set search_path = public, pg_temp
as $$
declare
  v_kp uuid[];      -- as chaves que os pedidos ocupavam (o antes) e vão ocupar (o depois)
  v_kv text[];
  v_kd date[];
  v_pessoas uuid[];
  v_pv text[];
  v_pp uuid[];
  v_dv text[];
  v_dd date[];
begin
  if p_ids is null or cardinality(p_ids) = 0 then
    return;
  end if;
  select array_agg(k.pessoa), array_agg(k.vendedor), array_agg(k.data)
    into v_kp, v_kv, v_kd
    from (select v.pessoa, v.vendedor, v.data from public.plt_vendedor_vendas v where v.pedido_id = any(p_ids)
          union all
          select n.pessoa, n.vendedor, n.data from plt_privado.fn_vv_de(p_ids) n) k;
  -- uma pessoa por vez (duas gravações da mesma pessoa não se atropelam), sempre na mesma ordem
  select array_agg(distinct x order by x) into v_pessoas from unnest(coalesce(v_kp, '{}'::uuid[])) x;
  perform pg_advisory_xact_lock(hashtextextended('plt_vv:' || x::text, 0)) from unnest(coalesce(v_pessoas, '{}'::uuid[])) x order by x;

  delete from public.plt_vendedor_vendas v where v.pedido_id = any(p_ids);
  insert into public.plt_vendedor_vendas (pedido_id, numero, vendedor, pessoa, cliente_id, data, valor, estado, itens, entregue_dia)
  select n.pedido_id, n.numero, n.vendedor, n.pessoa, n.cliente_id, n.data, n.valor, n.estado, n.itens, n.entregue_dia
    from plt_privado.fn_vv_de(p_ids) n;

  select array_agg(k.vendedor), array_agg(k.pessoa) into v_pv, v_pp
    from (select distinct c.vendedor, c.pessoa from unnest(v_kv, v_kp) as c(vendedor, pessoa) where c.vendedor is not null) k;
  select array_agg(k.vendedor), array_agg(k.dia) into v_dv, v_dd
    from (select distinct c.vendedor, c.dia from unnest(v_kv, v_kd) as c(vendedor, dia) where c.vendedor is not null and c.dia is not null) k;

  perform plt_privado.fn_vv_pares_refazer(coalesce(v_pv, '{}'), coalesce(v_pp, '{}'));
  perform plt_privado.fn_vv_dias_refazer(coalesce(v_dv, '{}'), coalesce(v_dd, '{}'));
  perform plt_privado.fn_vv_pessoas_refazer(coalesce(v_pessoas, '{}'));
  delete from public.plt_vendedor_pendentes x where x.pedido_id = any(p_ids);
end;
$$;

create or replace function plt_privado.fn_vv_anotar_pendente(p_pedido_id bigint, p_erro text)
returns void
language plpgsql
volatile
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.plt_vendedor_pendentes (pedido_id, erro) values (p_pedido_id, left(p_erro, 500))
  on conflict (pedido_id) do update set erro = excluded.erro, tentativas = plt_vendedor_pendentes.tentativas + 1, em = now();
exception when others then
  raise warning 'Painel do vendedor: o pedido % não ficou anotado para refazer: %', p_pedido_id, sqlerrm;
end;
$$;

-- refaz um pedido sem nunca derrubar quem chamou; de carona, até 3 pendentes antigos
create or replace function plt_privado.fn_vv_refazer_seguro(p_ids bigint[])
returns void
language plpgsql
volatile
security definer
set search_path = public, pg_temp
as $$
declare
  v_id bigint;
begin
  begin
    perform plt_privado.fn_vv_refazer(p_ids);
  exception when others then
    foreach v_id in array p_ids loop
      perform plt_privado.fn_vv_anotar_pendente(v_id, sqlerrm);
    end loop;
  end;
  for v_id in select x.pedido_id from public.plt_vendedor_pendentes x
               where x.tentativas < 5 and x.pedido_id <> all(p_ids) order by x.em limit 3 loop
    begin
      perform plt_privado.fn_vv_refazer(array[v_id]);
    exception when others then
      perform plt_privado.fn_vv_anotar_pendente(v_id, sqlerrm);
    end;
  end loop;
exception when others then
  raise warning 'Painel do vendedor: não refeito agora: %', sqlerrm;
end;
$$;

-- os gatilhos (o FATO): cada um refaz só o pedido tocado
create or replace function plt_privado.fn_vv_pedido_mudou()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  perform plt_privado.fn_vv_refazer_seguro(array[case when tg_op = 'DELETE' then old.id else new.id end]);
  return null;
end;
$$;

create or replace function plt_privado.fn_vv_cliente_mudou()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_ids bigint[];
begin
  select array_agg(p.id) into v_ids from public.pedidos p where p.cliente_id = new.id;
  if v_ids is not null then
    perform plt_privado.fn_vv_refazer_seguro(v_ids);
  end if;
  return null;
exception when others then
  raise warning 'Painel do vendedor: cliente % não refeito agora: %', new.id, sqlerrm;
  return null;
end;
$$;

create or replace function plt_privado.fn_vv_excluido_mudou()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  perform plt_privado.fn_vv_refazer_seguro(array[case when tg_op = 'DELETE' then old.pedido_id else new.pedido_id end]);
  return null;
end;
$$;

-- a entrega no card do pedido (o real; o card do teste do modo espião não conta)
create or replace function plt_privado.fn_vv_entrega_mudou()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.tipo = 'pedido' and new.pedido_id is not null and new.espiao is null then
    update public.plt_vendedor_vendas v
       set entregue_dia = (select max(plt_privado.fn_dia_da_entrega(pc.entrega_em))
                             from public.plt_cards pc
                            where pc.pedido_id = new.pedido_id and pc.tipo = 'pedido' and pc.espiao is null and pc.entrega_em is not null),
           atualizado_em = now()
     where v.pedido_id = new.pedido_id;
  end if;
  return null;
exception when others then
  raise warning 'Painel do vendedor: a entrega do pedido % não foi anotada agora: %', new.pedido_id, sqlerrm;
  return null;
end;
$$;

-- refazer TUDO (a carga) — reaplicável
create or replace function plt_privado.fn_vv_reconstruir()
returns jsonb
language plpgsql
volatile
security definer
set search_path = public, pg_temp
as $$
begin
  lock table public.plt_vendedor_vendas in exclusive mode;
  truncate public.plt_vendedor_vendas, public.plt_vendedor_clientes, public.plt_vendedor_dia, public.plt_vendedor_pendentes;
  insert into public.plt_vendedor_vendas (pedido_id, numero, vendedor, pessoa, cliente_id, data, valor, estado, itens, entregue_dia)
  select n.pedido_id, n.numero, n.vendedor, n.pessoa, n.cliente_id, n.data, n.valor, n.estado, n.itens, n.entregue_dia
    from plt_privado.fn_vv_de((select array_agg(p.id) from public.pedidos p)) n;
  update public.plt_vendedor_vendas v set primeira = f.primeira
    from (select pessoa, min(data) as primeira from public.plt_vendedor_vendas where estado = 'venda' group by pessoa) f
   where v.pessoa = f.pessoa;
  perform plt_privado.fn_vv_pares_refazer(
    coalesce((select array_agg(vendedor) from (select distinct vendedor, pessoa from public.plt_vendedor_vendas where vendedor is not null) k), '{}'),
    coalesce((select array_agg(pessoa)   from (select distinct vendedor, pessoa from public.plt_vendedor_vendas where vendedor is not null) k), '{}'));
  insert into public.plt_vendedor_dia (vendedor, dia, vendas, valor, cancelados, valor_cancelados, devolvidos, valor_devolvidos)
  select v.vendedor, v.data,
         count(*) filter (where v.estado = 'venda'), coalesce(sum(v.valor) filter (where v.estado = 'venda'), 0),
         count(*) filter (where v.estado = 'cancelado'), coalesce(sum(v.valor) filter (where v.estado = 'cancelado'), 0),
         count(*) filter (where v.estado = 'devolvido'), coalesce(sum(v.valor) filter (where v.estado = 'devolvido'), 0)
    from public.plt_vendedor_vendas v
   where v.vendedor is not null and v.data is not null
   group by v.vendedor, v.data;
  return jsonb_build_object('pedidos', (select count(*) from public.plt_vendedor_vendas),
                            'pares', (select count(*) from public.plt_vendedor_clientes),
                            'dias', (select count(*) from public.plt_vendedor_dia));
end;
$$;

-- conferir (para o publicador): o derivado × o recontado do zero — 0 = idêntico
create or replace function plt_privado.fn_vv_conferir()
returns jsonb
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  with novo as (select * from plt_privado.fn_vv_de((select array_agg(p.id) from public.pedidos p)))
  select jsonb_build_object(
    'pedidos_diferentes', (select count(*) from (
        (select pedido_id, numero, vendedor, pessoa, cliente_id, data, valor, estado, itens, entregue_dia from novo
         except select pedido_id, numero, vendedor, pessoa, cliente_id, data, valor, estado, itens, entregue_dia from public.plt_vendedor_vendas)
        union all
        (select pedido_id, numero, vendedor, pessoa, cliente_id, data, valor, estado, itens, entregue_dia from public.plt_vendedor_vendas
         except select pedido_id, numero, vendedor, pessoa, cliente_id, data, valor, estado, itens, entregue_dia from novo)) d),
    'pares_diferentes', (select count(*) from (
        (select vendedor, pessoa, count(*)::int, sum(valor) from public.plt_vendedor_vendas
          where vendedor is not null and estado = 'venda' group by 1, 2
         except select vendedor, pessoa, pedidos, total from public.plt_vendedor_clientes)
        union all
        (select vendedor, pessoa, pedidos, total from public.plt_vendedor_clientes
         except select vendedor, pessoa, count(*)::int, sum(valor) from public.plt_vendedor_vendas
          where vendedor is not null and estado = 'venda' group by 1, 2)) d),
    'pendentes', (select count(*) from public.plt_vendedor_pendentes));
$$;

revoke all on function plt_privado.fn_vv_de(bigint[]), plt_privado.fn_vv_pessoas_refazer(uuid[]),
  plt_privado.fn_vv_pares_refazer(text[], uuid[]), plt_privado.fn_vv_dias_refazer(text[], date[]),
  plt_privado.fn_vv_refazer(bigint[]), plt_privado.fn_vv_anotar_pendente(bigint, text), plt_privado.fn_vv_refazer_seguro(bigint[]),
  plt_privado.fn_vv_pedido_mudou(), plt_privado.fn_vv_cliente_mudou(), plt_privado.fn_vv_excluido_mudou(), plt_privado.fn_vv_entrega_mudou(),
  plt_privado.fn_vv_reconstruir(), plt_privado.fn_vv_conferir() from public, anon, authenticated;

-- ----------------------------------------------------------------------------
-- 4 · A situação de um pedido vivo, como o vendedor lê (uma regra, duas telas:
--     a lista "Pedido em aberto" e a janela do cliente)
--     grupo: 1 atrasado · 2 sai hoje · 3 previsto para hoje sem caminhão ·
--            4 próximos dias · 5 pronto esperando retirada · 6 sem data
--     (testados nesta ordem: 5, 2, 1, 3, 4, 6 — a retirada pronta nunca é atraso)
-- ----------------------------------------------------------------------------
create or replace function plt_privado.fn_vv_grupo(p_retirada boolean, p_pronto boolean, p_prevista date,
                                                   p_programado date, p_hoje date)
returns smallint
language sql
immutable
set search_path = ''
as $$
  select (case
            when p_retirada and p_pronto then 5
            when p_programado = p_hoje then 2
            when p_prevista < p_hoje or p_programado < p_hoje then 1
            when p_prevista = p_hoje and p_programado is null then 3
            when p_prevista >= p_hoje or p_programado > p_hoje then 4
            else 6
          end)::smallint
$$;

create or replace function plt_privado.fn_vv_hora(p time)
returns text
language sql
immutable
set search_path = ''
as $$
  select case when p is null then null
              when extract(minute from p) = 0 then extract(hour from p)::int || 'h'
              else extract(hour from p)::int || 'h' || to_char(p, 'MI') end
$$;

-- o vivo (já sabido vivo, card do pedido do real) → { estado, prontas, total, nota, destaque }
--   p_prevista: a data prevista que o vendedor vê (fn_data_entrega) — o caminhão
--   programado para DEPOIS dela é o aviso "Previsto para hoje, sai em 24/12"
create or replace function plt_privado.fn_vv_situacao(p_card_id bigint, p_hoje date, p_prevista date)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v       record;
  v_ret   boolean;
  v_sai   time;
  v_res   date;
  v_ne    record;
  v_par   jsonb;
  v_pront text;
  v_nota  text;
  v_dest  boolean := false;
begin
  select pv.pedido_id, pv.estado, pv.pronto, pv.a_entregar, pv.unidades_prontas, pv.total_unidades,
         pv.programacao_data, pv.caminhao_id, pv.rota, p.raw ->> 'nome_transportador' as transp
    into v
    from plt_privado.vw_pedidos_vivos pv
    join public.pedidos p on p.id = pv.pedido_id
   where pv.card_id = p_card_id;
  if not found then
    return null;
  end if;
  v_ret := plt_privado.fn_eh_retirada(v.transp);
  v_pront := case when greatest(v.a_entregar, 0) > 1 then least(v.unidades_prontas, v.a_entregar) || ' de ' || v.a_entregar || ' peças prontas'
                  when v.estado = 'pronto' then null
                  else 'Peça ainda não ficou pronta' end;

  if v.programacao_data = p_hoje then
    select rs.sai_as into v_sai from public.plt_rotas_saida rs
     where rs.data_entrega = v.programacao_data and rs.caminhao_id = v.caminhao_id and rs.rota = v.rota;
    if v.estado = 'pronto' then
      v_nota := coalesce(v.rota, 1) || 'ª saída' || coalesce(', às ' || plt_privado.fn_vv_hora(v_sai), '');
    else
      v_dest := true;
      v_nota := coalesce('Sai às ' || plt_privado.fn_vv_hora(v_sai), 'Sai hoje') || ' e '
                || case when v.a_entregar > 1 then 'só ' || least(v.unidades_prontas, v.a_entregar) || ' de ' || v.a_entregar
                                                   || case when least(v.unidades_prontas, v.a_entregar) = 1 then ' está pronta' else ' estão prontas' end
                        else 'ainda não ficou pronto' end;
    end if;
  elsif v.programacao_data < p_hoje then
    v_dest := true;
    v_nota := 'Estava na rota de ' || to_char(v.programacao_data, 'DD/MM') || ', sem baixa';
  elsif v.programacao_data > p_hoje and p_prevista >= p_hoje and v.programacao_data > p_prevista then
    -- previsto para hoje (ou um dia futuro) e o caminhão só sai depois: o cliente espera numa data em que não recebe
    v_dest := true;
    v_nota := 'Previsto para ' || case when p_prevista = p_hoje then 'hoje' else to_char(p_prevista, 'DD/MM') end
              || ', sai em ' || to_char(v.programacao_data, 'DD/MM');
  elsif v.programacao_data > p_hoje then
    v_nota := 'Programado para ' || to_char(v.programacao_data, 'DD/MM') || ', ' || coalesce(v.rota, 1) || 'ª saída';
  else
    -- a reserva da logística que ainda vale (o pedido de vaga do vendedor, ligado ao pedido)
    select min(vg.dia) into v_res
      from public.plt_vagas vg
     where vg.pedido_id = v.pedido_id and vg.espiao is null and vg.estado = 'aprovada'
       and plt_privado.fn_vaga_ativa(vg.estado, vg.dia, vg.pedido_id, vg.validade_ate);
    if v_res is not null then
      v_nota := 'Reservado para ' || to_char(v_res, 'DD/MM');
    else
      -- a última resposta foi "não entregue"
      select e.dados ->> 'motivo' as motivo, nullif(e.dados ->> 'data_combinada', '')::date as combinada
        into v_ne
        from public.plt_eventos e
       where e.card_id = p_card_id and e.tipo = 'entrega_nao_realizada' and e.espiao is null
       order by e.ocorrido_em desc, e.id desc
       limit 1;
      if found then
        v_nota := 'Não entregue: ' || coalesce(nullif(btrim(v_ne.motivo), ''), 'sem motivo')
                  || coalesce(', combinado para ' || to_char(v_ne.combinada, 'DD/MM'), '');
      else
        select ep.selo into v_par from plt_privado.vw_entregue_em_parte ep where ep.card_id = p_card_id;
        if v_par is not null then
          v_nota := 'Entregue em parte, ' || (v_par ->> 'entregues') || ' de ' || (v_par ->> 'total');
        elsif v_ret then
          v_nota := case when v.estado = 'pronto' then 'Esperando o cliente retirar'
                         else 'Retirada na loja · ' || lower(coalesce(v_pront, 'peça ainda não ficou pronta')) end;
        elsif v.estado = 'pronto' then
          v_nota := 'Sem caminhão marcado';
        else
          v_nota := v_pront;
        end if;
      end if;
    end if;
  end if;
  return jsonb_build_object('estado', v.estado, 'prontas', least(v.unidades_prontas, v.a_entregar), 'pecas', v.a_entregar,
                            'nota', v_nota, 'destaque', v_dest, 'retirada', v_ret);
end;
$$;

-- os pedidos vivos de um vendedor (só o real; só venda dele), com o grupo e a chave da ordem
create or replace function plt_privado.fn_vv_abertos(p_codigo text, p_hoje date)
returns table (card_id bigint, pedido_id bigint, numero integer, pessoa uuid, cliente_id bigint, data date, valor numeric,
               prevista date, programado date, retirada boolean, grupo smallint, chave text)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select b.card_id, b.pedido_id, b.numero, b.pessoa, b.cliente_id, b.data, b.valor, b.prevista, b.programado, b.retirada, g.grupo,
         -- depois do grupo, 0 = programado para depois do previsto (vem primeiro em "Próximos dias"), 1 = o resto
         g.grupo::text || case when g.grupo = 4 and b.programado > b.prevista then '0' else '1' end
           || coalesce(to_char(b.prevista, 'YYYYMMDD'), '99999999')
           || coalesce(to_char(b.data, 'YYYYMMDD'), '00000000') || lpad(b.numero::text, 10, '0')
    from (select r.card_id, r.pedido_id, r.numero, vv.pessoa, vv.cliente_id, vv.data, vv.valor,
                 plt_privado.fn_data_entrega(r.pedido_id, r.data_prevista) as prevista,
                 r.programacao_data as programado,
                 plt_privado.fn_eh_retirada(p.raw ->> 'nome_transportador') as retirada
            from plt_privado.vw_pedidos_vivos_regra r
            join public.plt_vendedor_vendas vv on vv.pedido_id = r.pedido_id and vv.vendedor = p_codigo and vv.estado = 'venda'
            join public.pedidos p on p.id = r.pedido_id
           where p_codigo is not null
             and exists (select 1 from public.plt_cards pc where pc.id = r.card_id and pc.espiao is null)) b
   cross join lateral (
     select plt_privado.fn_vv_grupo(b.retirada,
              -- a prontidão só conta para a retirada (a conta cara só onde decide o grupo)
              case when b.retirada then (select pp.pronto from plt_privado.vw_pedido_prontidao pp where pp.card_id = b.card_id) else false end,
              b.prevista, b.programado, p_hoje) as grupo) g
$$;

revoke all on function plt_privado.fn_vv_grupo(boolean, boolean, date, date, date), plt_privado.fn_vv_hora(time),
  plt_privado.fn_vv_situacao(bigint, date, date), plt_privado.fn_vv_abertos(text, date) from public, anon, authenticated;

-- ----------------------------------------------------------------------------
-- 5 · Quem pergunta e de quem: a mesma regra das portas do painel
--     (fn_vagas_quem) — nestas duas abas não existe "Todos": sem escolha, quem vê
--     qualquer vendedor abre no primeiro ligado (pelo nome); o vendedor comum vê
--     só o próprio, decidido aqui.
-- ----------------------------------------------------------------------------
create or replace function plt_privado.fn_vv_quem(p_vendedor uuid,
  out alvo uuid, out codigo text, out ver_todos boolean, out vendedores jsonb)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_q record;
begin
  -- a permissão (e "pode ver outro?") é a da regra do painel
  select * into v_q from plt_privado.fn_vagas_quem(p_vendedor);
  ver_todos := v_q.ver_todos;
  if ver_todos then
    select coalesce(jsonb_agg(jsonb_build_object('id', u.id, 'nome', u.nome) order by u.nome, u.id), '[]'::jsonb)
      into vendedores
      from public.plt_usuarios u
     where u.ativo and u.vendedor_tiny_id is not null;
    alvo := coalesce(p_vendedor,
                     (select u.id from public.plt_usuarios u where u.ativo and u.vendedor_tiny_id is not null order by u.nome, u.id limit 1),
                     v_q.eu);
  else
    vendedores := '[]'::jsonb;
    alvo := v_q.eu;
  end if;
  select nullif(btrim(u.vendedor_tiny_id), '') into codigo from public.plt_usuarios u where u.id = alvo;
end;
$$;
revoke all on function plt_privado.fn_vv_quem(uuid) from public, anon, authenticated;

-- ----------------------------------------------------------------------------
-- 6 · As portas
-- ----------------------------------------------------------------------------

-- MEUS CLIENTES — uma requisição: as contagens dos filtros + a página da lista
--   p_filtro: aberto | 60 | 90 | 180 | todos · p_busca: nome, telefone, CPF/CNPJ ou nº do pedido
--   p_depois: o cursor que a página anterior devolveu · p_limite: 50 (teto 100)
create or replace function public.plt_fn_vendedor_clientes(
  p_vendedor uuid default null,
  p_filtro   text default 'aberto',
  p_busca    text default null,
  p_depois   text default null,
  p_limite   integer default 50
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_q       record;
  v_hoje    date := plt_privado.fn_vv_hoje();
  v_filtro  text := case when p_filtro in ('aberto', '60', '90', '180', 'todos') then p_filtro else 'aberto' end;
  v_lim     integer := least(greatest(coalesce(p_limite, 50), 1), 100);
  v_busca   text := nullif(plt_privado.fn_vv_texto(p_busca), '');
  v_dig     text := nullif(plt_privado.fn_vv_digitos(p_busca), '');
  v_num     integer;
  v_cont    jsonb;
  v_abertos integer;
  v_grupos  jsonb := '{}'::jsonb;
  v_linhas  jsonb := '[]'::jsonb;
  v_mais    boolean := false;
  v_dias    integer;
  v_corte   date;
  v_ct      numeric;   -- o cursor: o total (60/90/180) ou a última compra (todos) e a pessoa
  v_cu      date;
  v_cp      uuid;
begin
  if not plt_privado.fn_pode_alguma(array['comercial.painel_vendedor.ver', 'comercial.painel_vendedor.ver_todos']) then
    raise exception 'Você não tem a permissão de ver o painel do vendedor.' using errcode = 'insufficient_privilege';
  end if;
  select * into v_q from plt_privado.fn_vv_quem(p_vendedor);
  -- o número do pedido: só dígitos, até 9
  if v_busca is not null and v_busca ~ '^[0-9]{1,9}$' then
    v_num := v_busca::integer;
  end if;
  -- telefone e documento: só com 4 dígitos ou mais (menos que isso é número de pedido)
  if length(coalesce(v_dig, '')) < 4 then
    v_dig := null;
  end if;

  if v_q.codigo is null then
    return jsonb_build_object('hoje', v_hoje, 'vendedor_id', v_q.alvo, 'vendedor_ligado', false, 'ver_todos', v_q.ver_todos,
                              'vendedores', v_q.vendedores, 'filtro', v_filtro,
                              'contagens', jsonb_build_object('aberto', 0, '60', 0, '90', 0, '180', 0, 'todos', 0),
                              'grupos', '{}'::jsonb, 'linhas', '[]'::jsonb, 'tem_mais', false, 'depois', null);
  end if;

  -- as contagens dos filtros (sem a busca)
  select jsonb_build_object(
           '60',  count(*) filter (where c.ultima_loja <= v_hoje - 60),
           '90',  count(*) filter (where c.ultima_loja <= v_hoje - 90),
           '180', count(*) filter (where c.ultima_loja <= v_hoje - 180),
           'todos', count(*))
    into v_cont
    from public.plt_vendedor_clientes c
   where c.vendedor = v_q.codigo;

  if v_filtro = 'aberto' then
    -- um pedido por linha, em grupos; a página pela chave da ordem (grupo, programado depois do previsto, previsto, data, número)
    with ab as materialized (select * from plt_privado.fn_vv_abertos(v_q.codigo, v_hoje)),
    achados as materialized (
      select a.* from ab a
        left join public.clientes cl on cl.id = a.cliente_id
       where v_busca is null
          or (v_num is not null and a.numero = v_num)
          or plt_privado.fn_vv_texto(cl.nome) like '%' || v_busca || '%'
          or (v_dig is not null and (plt_privado.fn_vv_telefone(coalesce(nullif(trim(cl.fone), ''), nullif(trim(cl.raw ->> 'celular'), ''))) like '%' || v_dig || '%'
                                     or plt_privado.fn_vv_digitos(cl.cpf_cnpj) like '%' || v_dig || '%'))
    ),
    pagina as (
      select * from achados where p_depois is null or chave > p_depois order by chave limit v_lim + 1
    )
    select (select count(*)::int from ab),
           coalesce((select jsonb_object_agg(g.grupo::text, g.n) from (select a.grupo, count(*) as n from achados a group by a.grupo) g), '{}'::jsonb),
           coalesce((select jsonb_agg(jsonb_build_object(
                      'chave', pg.chave, 'grupo', pg.grupo, 'pessoa', pg.pessoa, 'numero', pg.numero, 'valor', pg.valor,
                      'data', pg.data, 'prevista', pg.prevista, 'retirada', pg.retirada,
                      'cliente', coalesce(nullif(btrim(cl.nome), ''), 'Cliente sem nome'),
                      'telefone', plt_privado.fn_vv_telefone(coalesce(nullif(trim(cl.fone), ''), nullif(trim(cl.raw ->> 'celular'), ''))),
                      'bairro', coalesce(nullif(btrim(ee.bairro), ''), nullif(btrim(cl.bairro), '')),
                      'cidade', coalesce(nullif(btrim(ee.cidade), ''), nullif(btrim(cl.cidade), '')),
                      'itens', it.itens, 'item', it.item,
                      'situacao', plt_privado.fn_vv_situacao(pg.card_id, v_hoje, pg.prevista)) order by pg.chave)
                       from (select * from pagina order by chave limit v_lim) pg
                       left join public.clientes cl on cl.id = pg.cliente_id
                       left join plt_privado.vw_endereco_entrega ee on ee.pedido_id = pg.pedido_id
                       left join lateral (
                         select coalesce(sum(i.unidades), 0)::int as itens,
                                (array_agg(coalesce(nullif(btrim(i.descricao), ''), 'Item sem descrição') order by i.seq))[1] as item
                           from plt_privado.vw_itens_producao i
                          where i.pedido_id = pg.pedido_id and not i.eh_frete and i.unidades > 0) it on true), '[]'::jsonb),
           (select count(*) > v_lim from pagina)
      into v_abertos, v_grupos, v_linhas, v_mais;
  else
    select count(*)::int into v_abertos from plt_privado.fn_vv_abertos(v_q.codigo, v_hoje);
    v_dias := case v_filtro when '60' then 60 when '90' then 90 when '180' then 180 end;
    v_corte := v_hoje - coalesce(v_dias, 0);
    -- o cursor: "<total ou dia>|<pessoa>"
    if p_depois is not null and p_depois ~ '^[^|]*\|[0-9a-f-]{36}$' then
      v_cp := split_part(p_depois, '|', 2)::uuid;
      if v_dias is not null then
        v_ct := nullif(split_part(p_depois, '|', 1), '')::numeric;
      else
        v_cu := coalesce(nullif(split_part(p_depois, '|', 1), '')::date, date '1900-01-01');
      end if;
    end if;
    if v_dias is not null then
    with pagina as (
      select c.*
        from public.plt_vendedor_clientes c
       where c.vendedor = v_q.codigo
         and (v_busca is null
              or c.busca like '%' || v_busca || '%'
              or (v_dig is not null and c.busca like '%' || v_dig || '%')
              or (v_num is not null and exists (select 1 from public.plt_vendedor_vendas vv
                                                 where vv.vendedor = v_q.codigo and vv.numero = v_num and vv.pessoa = c.pessoa)))
         -- sem comprar há N dias: a última compra NA LOJA INTEIRA (quem voltou com outro vendedor sai)
         and c.ultima_loja <= v_corte
         and (v_cp is null or (c.total <= v_ct and (c.total < v_ct or c.pessoa > v_cp)))
       order by c.total desc, c.pessoa
       limit v_lim + 1
    ), numerada as (
      select p.*, row_number() over (order by p.total desc, p.pessoa) as n from pagina p
    )
    select coalesce(jsonb_agg(jsonb_build_object(
             'chave', x.total::text || '|' || x.pessoa::text,
             'pessoa', x.pessoa, 'cliente', x.nome, 'telefone', x.telefone,
             'bairro', x.bairro, 'cidade', x.cidade, 'pedidos', x.pedidos, 'total', x.total,
             'ultima', x.ultima_loja, 'dias', v_hoje - x.ultima_loja) order by x.n) filter (where x.n <= v_lim), '[]'::jsonb),
           count(*) > v_lim
      into v_linhas, v_mais
      from numerada x;
    else
    with pagina as (
      select c.*
        from public.plt_vendedor_clientes c
       where c.vendedor = v_q.codigo
         and (v_busca is null
              or c.busca like '%' || v_busca || '%'
              or (v_dig is not null and c.busca like '%' || v_dig || '%')
              or (v_num is not null and exists (select 1 from public.plt_vendedor_vendas vv
                                                 where vv.vendedor = v_q.codigo and vv.numero = v_num and vv.pessoa = c.pessoa)))
         -- todos: a compra mais recente COM ESTE vendedor primeiro (a da loja inteira insinuaria a venda do outro)
         and (v_cp is null or (coalesce(c.ultima_com_ele, date '1900-01-01') <= v_cu
                               and (coalesce(c.ultima_com_ele, date '1900-01-01') < v_cu or c.pessoa > v_cp)))
       order by coalesce(c.ultima_com_ele, date '1900-01-01') desc, c.pessoa
       limit v_lim + 1
    ), numerada as (
      select p.*, row_number() over (order by coalesce(p.ultima_com_ele, date '1900-01-01') desc, p.pessoa) as n from pagina p
    )
    select coalesce(jsonb_agg(jsonb_build_object(
             'chave', coalesce(x.ultima_com_ele::text, '') || '|' || x.pessoa::text,
             'pessoa', x.pessoa, 'cliente', x.nome, 'telefone', x.telefone,
             'bairro', x.bairro, 'cidade', x.cidade, 'pedidos', x.pedidos, 'total', x.total,
             'ultima', x.ultima_com_ele, 'dias', v_hoje - x.ultima_com_ele) order by x.n) filter (where x.n <= v_lim), '[]'::jsonb),
           count(*) > v_lim
      into v_linhas, v_mais
      from numerada x;
    end if;
  end if;

  return jsonb_build_object('hoje', v_hoje, 'vendedor_id', v_q.alvo, 'vendedor_ligado', true, 'ver_todos', v_q.ver_todos,
                            'vendedores', v_q.vendedores, 'filtro', v_filtro,
                            'contagens', v_cont || jsonb_build_object('aberto', v_abertos),
                            'grupos', v_grupos, 'linhas', v_linhas, 'tem_mais', v_mais,
                            'depois', case when v_mais then v_linhas -> -1 ->> 'chave' end);
end;
$$;

-- A JANELA DO CLIENTE — um toque: a pessoa e os pedidos feitos COM ESTE vendedor
-- (o que ela comprou com outro vendedor não aparece nem se insinua)
create or replace function public.plt_fn_vendedor_cliente(
  p_pessoa   uuid,
  p_vendedor uuid default null,
  p_antes    text default null,
  p_limite   integer default 20
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_q     record;
  v_hoje  date := plt_privado.fn_vv_hoje();
  v_lim   integer := least(greatest(coalesce(p_limite, 20), 1), 50);
  v_c     public.plt_vendedor_clientes%rowtype;
  v_peds  jsonb;
  v_mais  boolean;
begin
  if not plt_privado.fn_pode_alguma(array['comercial.painel_vendedor.ver', 'comercial.painel_vendedor.ver_todos']) then
    raise exception 'Você não tem a permissão de ver o painel do vendedor.' using errcode = 'insufficient_privilege';
  end if;
  select * into v_q from plt_privado.fn_vv_quem(p_vendedor);
  select * into v_c from public.plt_vendedor_clientes c where c.vendedor = v_q.codigo and c.pessoa = p_pessoa;
  if v_q.codigo is null or not found then
    raise exception 'Este cliente não está entre os seus.' using errcode = 'no_data_found';
  end if;

  with pagina as (
    select v.*, to_char(coalesce(v.data, date '1900-01-01'), 'YYYYMMDD') || lpad(v.numero::text, 10, '0') as chave
      from public.plt_vendedor_vendas v
     where v.vendedor = v_q.codigo and v.pessoa = p_pessoa
       and (p_antes is null or to_char(coalesce(v.data, date '1900-01-01'), 'YYYYMMDD') || lpad(v.numero::text, 10, '0') < p_antes)
     order by v.data desc nulls last, v.numero desc
     limit v_lim + 1
  ), numerada as (
    select pg.*, row_number() over (order by pg.data desc nulls last, pg.numero desc) as n from pagina pg
  )
  select coalesce(jsonb_agg(jsonb_build_object(
           'chave', x.chave, 'numero', x.numero, 'data', x.data, 'valor', x.valor, 'estado', x.estado,
           'entregue_dia', x.entregue_dia,
           'situacao', case when x.estado = 'venda' and vivo.card_id is not null
                            then plt_privado.fn_vv_situacao(vivo.card_id, v_hoje, vivo.prevista) end,
           'grupo', case when x.estado = 'venda' and vivo.card_id is not null
                         then plt_privado.fn_vv_grupo(vivo.retirada, vivo.pronto, vivo.prevista, vivo.programado, v_hoje) end,
           'prevista', vivo.prevista,
           'itens', coalesce((select jsonb_agg(i.unidades || 'x ' || coalesce(nullif(btrim(i.descricao), ''), 'Item sem descrição') order by i.seq)
                                from plt_privado.vw_itens_producao i
                               where i.pedido_id = x.pedido_id and not i.eh_frete and i.unidades > 0), '[]'::jsonb))
           order by x.data desc nulls last, x.numero desc) filter (where x.n <= v_lim), '[]'::jsonb),
         count(*) > v_lim
    into v_peds, v_mais
    from numerada x
    left join lateral (
      select r.card_id, plt_privado.fn_data_entrega(r.pedido_id, r.data_prevista) as prevista, r.programacao_data as programado,
             plt_privado.fn_eh_retirada(p.raw ->> 'nome_transportador') as retirada,
             (select pp.pronto from plt_privado.vw_pedido_prontidao pp where pp.card_id = r.card_id) as pronto
        from plt_privado.vw_pedidos_vivos_regra r
        join public.pedidos p on p.id = r.pedido_id
       where r.pedido_id = x.pedido_id
         and exists (select 1 from public.plt_cards pc where pc.id = r.card_id and pc.espiao is null)
       limit 1
    ) vivo on true;

  return jsonb_build_object('hoje', v_hoje, 'pessoa', v_c.pessoa, 'cliente', v_c.nome, 'telefone', v_c.telefone,
                            'bairro', v_c.bairro, 'cidade', v_c.cidade, 'pedidos', v_c.pedidos, 'total', v_c.total,
                            'lista', v_peds, 'tem_mais', v_mais,
                            'antes', case when v_mais then v_peds -> -1 ->> 'chave' end);
end;
$$;

-- MEUS RESULTADOS — uma requisição por mês, tudo pronto do banco
--   o mês atual: do dia 1 até ONTEM, contra os mesmos dias do mês anterior (mês
--   anterior mais curto: até o último dia dele); mês fechado: inteiro × inteiro
create or replace function public.plt_fn_vendedor_resultados(
  p_vendedor uuid default null,
  p_mes      date default null
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_q        record;
  v_hoje     date := plt_privado.fn_vv_hoje();
  v_atual    date := date_trunc('month', plt_privado.fn_vv_hoje())::date;
  v_primeiro date;
  v_mes      date;
  v_de       date;
  v_ate      date;
  v_de_a     date;
  v_ate_a    date;
  v_aberto   boolean;
  v_corte    integer;
  v_reg      constant date := date '2026-10-19';   -- o registro das entregas começa aqui
  v_num      record;
  v_ant      record;
  v_quem     record;
  v_quem_a   record;
  v_pr       record;
  v_pr_a     record;
  v_fora     record;
  v_meses    jsonb;
  v_graf     jsonb;
  v_moveis   jsonb;
begin
  if not plt_privado.fn_pode_alguma(array['comercial.painel_vendedor.ver', 'comercial.painel_vendedor.ver_todos']) then
    raise exception 'Você não tem a permissão de ver o painel do vendedor.' using errcode = 'insufficient_privilege';
  end if;
  select * into v_q from plt_privado.fn_vv_quem(p_vendedor);
  if v_q.codigo is null then
    return jsonb_build_object('hoje', v_hoje, 'vendedor_id', v_q.alvo, 'vendedor_ligado', false, 'ver_todos', v_q.ver_todos,
                              'vendedores', v_q.vendedores, 'meses', '[]'::jsonb);
  end if;

  -- os meses que dá para escolher: do primeiro com venda dele até o atual
  select date_trunc('month', min(d.dia))::date into v_primeiro
    from public.plt_vendedor_dia d where d.vendedor = v_q.codigo and d.vendas > 0;
  v_primeiro := least(coalesce(v_primeiro, v_atual), v_atual);
  select coalesce(jsonb_agg(to_char(m, 'YYYY-MM') order by m desc), '[]'::jsonb) into v_meses
    from generate_series(v_primeiro, v_atual, interval '1 month') m;
  v_mes := date_trunc('month', coalesce(p_mes, v_atual))::date;
  if v_mes > v_atual or v_mes < v_primeiro then
    v_mes := v_atual;
  end if;

  -- o período e a comparação
  v_aberto := v_mes = v_atual;
  v_de := v_mes;
  v_ate := case when v_aberto then v_hoje - 1 else (v_mes + interval '1 month' - interval '1 day')::date end;
  v_de_a := (v_mes - interval '1 month')::date;
  -- o mês aberto: os mesmos dias do anterior (mais curto: até o último dia dele);
  -- o mês fechado: o anterior INTEIRO (novembro × 1 a 31 de outubro — revisão r1)
  v_ate_a := case when v_aberto then least(v_de_a + (v_ate - v_de), (v_mes - interval '1 day')::date)
                  else (v_mes - interval '1 day')::date end;
  v_corte := case when v_aberto and v_ate >= v_de then extract(day from v_ate)::int end;

  -- os quatro números
  select coalesce(sum(d.vendas), 0)::int as vendas, coalesce(sum(d.valor), 0) as valor,
         coalesce(sum(d.cancelados), 0)::int as cancelados, coalesce(sum(d.valor_cancelados), 0) as valor_cancelados,
         coalesce(sum(d.devolvidos), 0)::int as devolvidos, coalesce(sum(d.valor_devolvidos), 0) as valor_devolvidos
    into v_num
    from public.plt_vendedor_dia d where d.vendedor = v_q.codigo and d.dia between v_de and v_ate;
  select coalesce(sum(d.vendas), 0)::int as vendas, coalesce(sum(d.valor), 0) as valor
    into v_ant
    from public.plt_vendedor_dia d where d.vendedor = v_q.codigo and d.dia between v_de_a and v_ate_a;

  -- quem comprou (clientes, novos e os que voltaram), no período e no de antes
  select count(distinct v.pessoa)::int as clientes,
         count(distinct v.pessoa) filter (where v.primeira between v_de and v_ate)::int as novos,
         count(distinct v.pessoa) filter (where v.data >= v.primeira + 7)::int as voltaram
    into v_quem
    from public.plt_vendedor_vendas v
   where v.vendedor = v_q.codigo and v.estado = 'venda' and v.data between v_de and v_ate;
  select count(distinct v.pessoa)::int as clientes,
         count(distinct v.pessoa) filter (where v.primeira between v_de_a and v_ate_a)::int as novos,
         count(distinct v.pessoa) filter (where v.data >= v.primeira + 7)::int as voltaram
    into v_quem_a
    from public.plt_vendedor_vendas v
   where v.vendedor = v_q.codigo and v.estado = 'venda' and v.data between v_de_a and v_ate_a;

  -- entregas no prazo (o registro começa em 19/10/2026)
  select count(*)::int as entregues,
         count(*) filter (where v.entregue_dia <= plt_privado.fn_data_entrega(v.pedido_id, p.data_prevista))::int as no_prazo
    into v_pr
    from public.plt_vendedor_vendas v
    join public.pedidos p on p.id = v.pedido_id
   where v.vendedor = v_q.codigo and v.estado = 'venda' and v.entregue_dia is not null
     and v.entregue_dia between greatest(v_de, v_reg) and v_ate;
  select count(*)::int as entregues,
         count(*) filter (where v.entregue_dia <= plt_privado.fn_data_entrega(v.pedido_id, p.data_prevista))::int as no_prazo
    into v_pr_a
    from public.plt_vendedor_vendas v
    join public.pedidos p on p.id = v.pedido_id
   where v.vendedor = v_q.codigo and v.estado = 'venda' and v.entregue_dia is not null
     and v.entregue_dia between greatest(v_de_a, v_reg) and v_ate_a;

  -- faturamento por mês: seis meses até o escolhido, cada um em duas partes (até o dia do corte; o resto)
  select coalesce(jsonb_agg(jsonb_build_object(
           'mes', to_char(m.mes, 'YYYY-MM'),
           'ate', coalesce(s.ate, 0), 'resto', coalesce(s.resto, 0), 'vendas', coalesce(s.vendas, 0)) order by m.mes), '[]'::jsonb)
    into v_graf
    from generate_series(v_mes - interval '5 months', v_mes, interval '1 month') m(mes)
    left join lateral (
      select sum(d.valor) filter (where v_corte is null or extract(day from d.dia) <= v_corte) as ate,
             sum(d.valor) filter (where v_corte is not null and extract(day from d.dia) > v_corte) as resto,
             sum(d.vendas)::int as vendas
        from public.plt_vendedor_dia d
       where d.vendedor = v_q.codigo
         and d.dia between m.mes::date and least((m.mes + interval '1 month' - interval '1 day')::date,
                                                 case when v_aberto then v_ate else date '9999-12-31' end)
    ) s on true;

  -- os móveis que mais vendeu (em unidades; empate, pelo valor) — só móvel, pela classificação de produto
  select coalesce(jsonb_agg(jsonb_build_object('descricao', t.d, 'unidades', t.q, 'valor', t.v) order by t.q desc, t.v desc, t.d), '[]'::jsonb)
    into v_moveis
    from (select i ->> 'd' as d, sum((i ->> 'q')::int)::int as q, sum((i ->> 'v')::numeric) as v
            from public.plt_vendedor_vendas v
           cross join lateral jsonb_array_elements(v.itens) i
            join public.produtos pr on pr.tiny_id = (i ->> 'p')::bigint and pr.tipo_estoque_efetivo = 'movel'
           where v.vendedor = v_q.codigo and v.estado = 'venda' and v.data between v_de and v_ate
             and jsonb_typeof(i -> 'p') = 'number'
           group by i ->> 'd'
           order by 2 desc, 3 desc, 1
           limit 5) t;

  return jsonb_build_object(
    'hoje', v_hoje, 'vendedor_id', v_q.alvo, 'vendedor_ligado', true, 'ver_todos', v_q.ver_todos, 'vendedores', v_q.vendedores,
    'meses', v_meses, 'mes', to_char(v_mes, 'YYYY-MM'), 'mes_aberto', v_aberto,
    'sem_dias_fechados', v_ate < v_de,
    'periodo', jsonb_build_object('de', v_de, 'ate', v_ate, 'de_antes', v_de_a, 'ate_antes', v_ate_a),
    'corte', v_corte,
    'numeros', jsonb_build_object(
      'faturamento', v_num.valor, 'vendas', v_num.vendas, 'clientes', coalesce(v_quem.clientes, 0),
      'faturamento_antes', v_ant.valor, 'vendas_antes', v_ant.vendas, 'clientes_antes', coalesce(v_quem_a.clientes, 0)),
    'quem', jsonb_build_object('novos', coalesce(v_quem.novos, 0), 'voltaram', coalesce(v_quem.voltaram, 0),
                               'novos_antes', coalesce(v_quem_a.novos, 0), 'voltaram_antes', coalesce(v_quem_a.voltaram, 0)),
    'prazo', jsonb_build_object(
      'sem_registro', v_ate < v_reg, 'entregues', v_pr.entregues, 'no_prazo', v_pr.no_prazo,
      'sem_registro_antes', v_ate_a < v_reg, 'entregues_antes', v_pr_a.entregues, 'no_prazo_antes', v_pr_a.no_prazo),
    'grafico', v_graf,
    'moveis', v_moveis,
    'fora', jsonb_build_object('cancelados', v_num.cancelados, 'valor_cancelados', v_num.valor_cancelados,
                               'devolvidos', v_num.devolvidos, 'valor_devolvidos', v_num.valor_devolvidos));
end;
$$;

revoke all on function public.plt_fn_vendedor_clientes(uuid, text, text, text, integer),
  public.plt_fn_vendedor_cliente(uuid, uuid, text, integer),
  public.plt_fn_vendedor_resultados(uuid, date) from public, anon;
grant execute on function public.plt_fn_vendedor_clientes(uuid, text, text, text, integer),
  public.plt_fn_vendedor_cliente(uuid, uuid, text, integer),
  public.plt_fn_vendedor_resultados(uuid, date) to authenticated;

comment on function public.plt_fn_vendedor_clientes(uuid, text, text, text, integer) is
  'SESSAO-83: Meus clientes (Painel do vendedor) — as contagens dos filtros e a página da lista (pedidos em aberto em grupos, sem comprar há 60/90/180 dias, todos), a busca no servidor. O vendedor comum vê só o próprio; quem vê todos escolhe (sem escolha, o primeiro ligado).';
comment on function public.plt_fn_vendedor_cliente(uuid, uuid, text, integer) is
  'SESSAO-83: a janela do cliente no Painel do vendedor — a pessoa e só os pedidos feitos com este vendedor (20 por vez).';
comment on function public.plt_fn_vendedor_resultados(uuid, date) is
  'SESSAO-83: Meus resultados (Painel do vendedor) — o mês até ontem contra os mesmos dias do mês anterior (mês fechado: inteiro × inteiro); seis meses de faturamento; novos e quem voltou; entregas no prazo; os móveis que mais vendeu; cancelados e devolvidos à parte.';

-- ----------------------------------------------------------------------------
-- 7 · Os gatilhos (criados ANTES da carga: a gravação que chegar durante a carga
--     espera por ela) — reaplicável
-- ----------------------------------------------------------------------------
drop trigger if exists plt_pedidos_vendedor_ins_del on public.pedidos;
create trigger plt_pedidos_vendedor_ins_del
  after insert or delete on public.pedidos
  for each row execute function plt_privado.fn_vv_pedido_mudou();

drop trigger if exists plt_pedidos_vendedor_upd on public.pedidos;
create trigger plt_pedidos_vendedor_upd
  after update on public.pedidos
  for each row
  when (old.numero is distinct from new.numero
        or old.cliente_id is distinct from new.cliente_id
        or old.data_pedido is distinct from new.data_pedido
        or old.total_pedido is distinct from new.total_pedido
        or old.situacao is distinct from new.situacao
        or old.marcadores is distinct from new.marcadores
        or (old.raw ->> 'id_vendedor') is distinct from (new.raw ->> 'id_vendedor')
        or (old.raw -> 'itens') is distinct from (new.raw -> 'itens'))
  execute function plt_privado.fn_vv_pedido_mudou();

drop trigger if exists plt_clientes_vendedor on public.clientes;
create trigger plt_clientes_vendedor
  after update on public.clientes
  for each row
  when (old.cpf_cnpj is distinct from new.cpf_cnpj
        or old.nome is distinct from new.nome
        or old.bairro is distinct from new.bairro
        or old.cidade is distinct from new.cidade
        or coalesce(nullif(trim(old.fone), ''), nullif(trim(old.raw ->> 'celular'), ''))
           is distinct from coalesce(nullif(trim(new.fone), ''), nullif(trim(new.raw ->> 'celular'), '')))
  execute function plt_privado.fn_vv_cliente_mudou();

drop trigger if exists plt_pedidos_excluidos_vendedor on public.plt_pedidos_excluidos_tiny;
create trigger plt_pedidos_excluidos_vendedor
  after insert or delete on public.plt_pedidos_excluidos_tiny
  for each row execute function plt_privado.fn_vv_excluido_mudou();

drop trigger if exists plt_cards_vendedor_entrega on public.plt_cards;
create trigger plt_cards_vendedor_entrega
  after update of entrega_em on public.plt_cards
  for each row
  when (old.entrega_em is distinct from new.entrega_em and new.tipo = 'pedido')
  execute function plt_privado.fn_vv_entrega_mudou();

-- ----------------------------------------------------------------------------
-- 8 · A carga (o dado derivado nasce de todos os pedidos de hoje) — reaplicável
-- ----------------------------------------------------------------------------
do $$
begin
  perform plt_privado.fn_vv_reconstruir();
end;
$$;
