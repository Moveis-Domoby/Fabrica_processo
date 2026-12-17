-- ============================================================================
-- SESSAO-76 · OS NÚMEROS DO ESTOQUE NÃO CONTAM O TESTE DO MODO ESPIÃO
--
-- Só ESTRUTURA: nenhuma linha existente é gravada, mudada ou apagada.
-- Os três gatilhos por comando que mantêm os números do estoque (a peça que
-- entra, muda ou sai) e o "recontar" pulam a peça que nasceu num teste do modo
-- espião (a marca da linha). Prova: os números ficam iguais com e sem um teste
-- aberto (supabase/testes/permissoes/espiao-escrita.mjs). A contagem por produto
-- (fn_estoque_contar) passa a ler só o real pelo gerador do filtro (painel).
-- Cada função parte da versão viva (SESSAO-48).
-- ============================================================================
set local lock_timeout = '5s';

-- (recriada da vigente em 20261111010000_plt_sessao48_base.sql)
create or replace function plt_privado.fn_estoque_numeros_cards()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.plt_estoque_numeros as n
      (produto_tiny_id, livres, reservadas_estoque, prontas_pedido, producao_sem_dono,
       producao_de_pedido, em_devolucao, atualizado_em)
  select x.produto,
         coalesce(sum(x.d) filter (where x.categoria = 'livre'), 0),
         coalesce(sum(x.d) filter (where x.categoria = 'reservada_estoque'), 0),
         coalesce(sum(x.d) filter (where x.categoria = 'pronta_pedido'), 0),
         coalesce(sum(x.d) filter (where x.categoria = 'producao_sem_dono'), 0),
         coalesce(sum(x.d) filter (where x.categoria = 'producao_de_pedido'), 0),
         coalesce(sum(x.d) filter (where x.categoria = 'devolucao'), 0),
         now()
    from (
      -- INSERT e UPDATE: as linhas novas entram (+1)
      select plt_privado.fn_estoque_produto_da_peca(c.pedido_id, c.produto_tiny_id, c.item_codigo, c.item_descricao) as produto,
             plt_privado.fn_estoque_categoria(c.pedido_id, c.reservada_pedido_id, c.concluido_em, c.arquivado_em,
                                              s.codigo, s.papel_no_fluxo, c.cancelada_em, c.destino_pendente_em) as categoria,
             1 as d
        from novos c left join public.plt_setores s on s.id = c.setor_atual_id
       where tg_op in ('INSERT', 'UPDATE') and c.tipo = 'unidade' and c.espiao is null /* SESSAO-76: a peça do teste não conta */
      union all
      -- UPDATE e DELETE: as linhas velhas saem (-1)
      select plt_privado.fn_estoque_produto_da_peca(c.pedido_id, c.produto_tiny_id, c.item_codigo, c.item_descricao),
             plt_privado.fn_estoque_categoria(c.pedido_id, c.reservada_pedido_id, c.concluido_em, c.arquivado_em,
                                              s.codigo, s.papel_no_fluxo, c.cancelada_em, c.destino_pendente_em),
             -1
        from velhos c left join public.plt_setores s on s.id = c.setor_atual_id
       where tg_op in ('UPDATE', 'DELETE') and c.tipo = 'unidade' and c.espiao is null /* SESSAO-76: a peça do teste não conta */
    ) x
   where x.produto is not null and x.categoria is not null
   group by x.produto
  having coalesce(sum(x.d) filter (where x.categoria = 'livre'), 0) <> 0
      or coalesce(sum(x.d) filter (where x.categoria = 'reservada_estoque'), 0) <> 0
      or coalesce(sum(x.d) filter (where x.categoria = 'pronta_pedido'), 0) <> 0
      or coalesce(sum(x.d) filter (where x.categoria = 'producao_sem_dono'), 0) <> 0
      or coalesce(sum(x.d) filter (where x.categoria = 'producao_de_pedido'), 0) <> 0
      or coalesce(sum(x.d) filter (where x.categoria = 'devolucao'), 0) <> 0
   order by x.produto
  on conflict (produto_tiny_id) do update
     set livres             = n.livres             + excluded.livres,
         reservadas_estoque = n.reservadas_estoque + excluded.reservadas_estoque,
         prontas_pedido     = n.prontas_pedido     + excluded.prontas_pedido,
         producao_sem_dono  = n.producao_sem_dono  + excluded.producao_sem_dono,
         producao_de_pedido = n.producao_de_pedido + excluded.producao_de_pedido,
         em_devolucao       = n.em_devolucao       + excluded.em_devolucao,
         atualizado_em      = now();
  return null;
end;
$$;

-- (recriada da vigente em 20261111010000_plt_sessao48_base.sql)
create or replace function plt_privado.fn_estoque_numeros_cards_ins()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.plt_estoque_numeros as n
      (produto_tiny_id, livres, reservadas_estoque, prontas_pedido, producao_sem_dono,
       producao_de_pedido, em_devolucao, atualizado_em)
  select x.produto,
         count(*) filter (where x.categoria = 'livre'),
         count(*) filter (where x.categoria = 'reservada_estoque'),
         count(*) filter (where x.categoria = 'pronta_pedido'),
         count(*) filter (where x.categoria = 'producao_sem_dono'),
         count(*) filter (where x.categoria = 'producao_de_pedido'),
         count(*) filter (where x.categoria = 'devolucao'),
         now()
    from (select plt_privado.fn_estoque_produto_da_peca(c.pedido_id, c.produto_tiny_id, c.item_codigo, c.item_descricao) as produto,
                 plt_privado.fn_estoque_categoria(c.pedido_id, c.reservada_pedido_id, c.concluido_em, c.arquivado_em,
                                                  s.codigo, s.papel_no_fluxo, c.cancelada_em, c.destino_pendente_em) as categoria
            from novos c left join public.plt_setores s on s.id = c.setor_atual_id
           where c.tipo = 'unidade' and c.espiao is null /* SESSAO-76: a peça do teste não conta */) x
   where x.produto is not null and x.categoria is not null
   group by x.produto
   order by x.produto
  on conflict (produto_tiny_id) do update
     set livres             = n.livres             + excluded.livres,
         reservadas_estoque = n.reservadas_estoque + excluded.reservadas_estoque,
         prontas_pedido     = n.prontas_pedido     + excluded.prontas_pedido,
         producao_sem_dono  = n.producao_sem_dono  + excluded.producao_sem_dono,
         producao_de_pedido = n.producao_de_pedido + excluded.producao_de_pedido,
         em_devolucao       = n.em_devolucao       + excluded.em_devolucao,
         atualizado_em      = now();
  return null;
end;
$$;

-- (recriada da vigente em 20261111010000_plt_sessao48_base.sql)
create or replace function plt_privado.fn_estoque_numeros_cards_del()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.plt_estoque_numeros as n
      (produto_tiny_id, livres, reservadas_estoque, prontas_pedido, producao_sem_dono,
       producao_de_pedido, em_devolucao, atualizado_em)
  select x.produto,
         -count(*) filter (where x.categoria = 'livre'),
         -count(*) filter (where x.categoria = 'reservada_estoque'),
         -count(*) filter (where x.categoria = 'pronta_pedido'),
         -count(*) filter (where x.categoria = 'producao_sem_dono'),
         -count(*) filter (where x.categoria = 'producao_de_pedido'),
         -count(*) filter (where x.categoria = 'devolucao'),
         now()
    from (select plt_privado.fn_estoque_produto_da_peca(c.pedido_id, c.produto_tiny_id, c.item_codigo, c.item_descricao) as produto,
                 plt_privado.fn_estoque_categoria(c.pedido_id, c.reservada_pedido_id, c.concluido_em, c.arquivado_em,
                                                  s.codigo, s.papel_no_fluxo, c.cancelada_em, c.destino_pendente_em) as categoria
            from velhos c left join public.plt_setores s on s.id = c.setor_atual_id
           where c.tipo = 'unidade' and c.espiao is null /* SESSAO-76: a peça do teste não conta */) x
   where x.produto is not null and x.categoria is not null
   group by x.produto
   order by x.produto
  on conflict (produto_tiny_id) do update
     set livres             = n.livres             + excluded.livres,
         reservadas_estoque = n.reservadas_estoque + excluded.reservadas_estoque,
         prontas_pedido     = n.prontas_pedido     + excluded.prontas_pedido,
         producao_sem_dono  = n.producao_sem_dono  + excluded.producao_sem_dono,
         producao_de_pedido = n.producao_de_pedido + excluded.producao_de_pedido,
         em_devolucao       = n.em_devolucao       + excluded.em_devolucao,
         atualizado_em      = now();
  return null;
end;
$$;

-- (recriada da vigente em 20261111010000_plt_sessao48_base.sql)
create or replace function plt_privado.fn_estoque_numeros_recontar()
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_n integer;
begin
  lock table public.plt_estoque_numeros in exclusive mode;
  insert into public.plt_estoque_numeros (produto_tiny_id)
  select pr.tiny_id from public.produtos pr
  on conflict (produto_tiny_id) do nothing;

  with contagem as (
    select x.produto,
           count(*) filter (where x.categoria = 'livre')::int              as livres,
           count(*) filter (where x.categoria = 'reservada_estoque')::int  as reservadas_estoque,
           count(*) filter (where x.categoria = 'pronta_pedido')::int      as prontas_pedido,
           count(*) filter (where x.categoria = 'producao_sem_dono')::int  as producao_sem_dono,
           count(*) filter (where x.categoria = 'producao_de_pedido')::int as producao_de_pedido,
           count(*) filter (where x.categoria = 'devolucao')::int          as em_devolucao
      from (select plt_privado.fn_estoque_produto_da_peca(c.pedido_id, c.produto_tiny_id, c.item_codigo, c.item_descricao) as produto,
                   plt_privado.fn_estoque_categoria(c.pedido_id, c.reservada_pedido_id, c.concluido_em, c.arquivado_em,
                                                    s.codigo, s.papel_no_fluxo, c.cancelada_em, c.destino_pendente_em) as categoria
              from public.plt_cards c
              left join public.plt_setores s on s.id = c.setor_atual_id
             where c.tipo = 'unidade' and c.espiao is null /* SESSAO-76: a peça do teste não conta */ and c.arquivado_em is null) x
     where x.produto is not null and x.categoria is not null
     group by x.produto
  ),
  alvo as (
    select n.produto_tiny_id,
           coalesce(c.livres, 0) as livres, coalesce(c.reservadas_estoque, 0) as reservadas_estoque,
           coalesce(c.prontas_pedido, 0) as prontas_pedido, coalesce(c.producao_sem_dono, 0) as producao_sem_dono,
           coalesce(c.producao_de_pedido, 0) as producao_de_pedido, coalesce(c.em_devolucao, 0) as em_devolucao
      from public.plt_estoque_numeros n
      left join contagem c on c.produto = n.produto_tiny_id
  )
  update public.plt_estoque_numeros n
     set livres = a.livres, reservadas_estoque = a.reservadas_estoque, prontas_pedido = a.prontas_pedido,
         producao_sem_dono = a.producao_sem_dono, producao_de_pedido = a.producao_de_pedido,
         em_devolucao = a.em_devolucao, atualizado_em = now()
    from alvo a
   where n.produto_tiny_id = a.produto_tiny_id
     and (n.livres, n.reservadas_estoque, n.prontas_pedido, n.producao_sem_dono, n.producao_de_pedido, n.em_devolucao)
         is distinct from (a.livres, a.reservadas_estoque, a.prontas_pedido, a.producao_sem_dono, a.producao_de_pedido, a.em_devolucao);
  get diagnostics v_n = row_count;
  return v_n;
end;
$$;
