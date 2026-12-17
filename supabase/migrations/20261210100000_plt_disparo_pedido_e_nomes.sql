-- ============================================================================
-- SESSAO-78 · Disparo: as variáveis com o último pedido do cliente e a
-- correção do nome do membro da lista
--
-- Só ESTRUTURA: nenhuma linha existente é gravada, mudada ou apagada, e nenhuma
-- linha nova nasce aqui. As tabelas da integração do Tiny (pedidos, clientes)
-- não mudam: só são LIDAS.
--
--   1. tipo_evento_disparo + 'nome_corrigido' (o histórico da correção do nome)
--   2. plt_fn_disparo_pedidos(lista, membro?)  o último pedido de cada membro,
--      pelo telefone (com e sem o 9º dígito) — a prévia da tela E o envio do
--      servidor leem daqui (a regra da busca mora num lugar só)
--   3. plt_fn_disparo_corrigir_nome(membro, nome)  grava o nome NO MEMBRO DA
--      LISTA (nunca no cadastro do cliente) + o evento, só antes do envio e fora
--      do disparo
--
-- Idempotente: roda duas vezes sem erro.
-- ============================================================================
set local lock_timeout = '5s';

-- ----------------------------------------------------------------------------
-- 1 · O evento "nome corrigido" (o valor novo NÃO é usado nesta atualização:
--     a função abaixo só o usa quando roda, depois)
-- ----------------------------------------------------------------------------
alter type public.tipo_evento_disparo add value if not exists 'nome_corrigido';

-- ----------------------------------------------------------------------------
-- 2 · O último pedido de cada membro da lista
--
-- O membro não tem cliente_id: o vínculo é pelo TELEFONE. As vendas prontas do
-- Comercial (plt_comercial_vendas, uma linha por pedido, sem o pedido excluído
-- no Tiny) já guardam o telefone normalizado (só dígitos, sem o 55) com índice
-- (telefone_normalizado, data_compra). Último pedido = o mais recente pela data
-- da compra, em QUALQUER situação (inclusive Cancelado); desempate pelo número.
--
-- As formas do telefone são as de `formasDoTelefone` (interleads-puro.ts): o 9
-- só entra/sai em celular (6 a 9 depois do DDD) — num fixo ele daria o celular
-- de outra pessoa.
--
-- SECURITY DEFINER (lê as vendas prontas e os pedidos, que ninguém logado lê
-- direto) com a regra de acesso do Comercial no topo: quem não tem o módulo
-- recebe a negação; a máquina (o envio, sem pessoa) passa.
-- ----------------------------------------------------------------------------
create or replace function public.plt_fn_disparo_pedidos(p_lista_id uuid, p_membro_id uuid default null)
returns table (
  membro_id     uuid,
  numero        integer,
  situacao      text,
  data_pedido   date,
  data_prevista date,
  total_pedido  numeric,
  itens         text[]
)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
#variable_conflict use_column
begin
  perform plt_privado.fn_negar_sem_modulo('comercial');

  return query
  with membros as (
    select m.id,
           case when length(d.digitos) > 11 and d.digitos like '55%' then substring(d.digitos from 3)
                else d.digitos end as fone
      from public.listas_disparo_membros m
      cross join lateral (select regexp_replace(coalesce(m.telefone, ''), '\D', '', 'g') as digitos) d
     where m.lista_id = p_lista_id
       and (p_membro_id is null or m.id = p_membro_id)
  ),
  formas as (
    select mb.id,
           case
             when length(mb.fone) = 11 and substr(mb.fone, 3, 1) = '9'
               then array[mb.fone, left(mb.fone, 2) || substr(mb.fone, 4)]
             when length(mb.fone) = 10 and substr(mb.fone, 3, 1) in ('6', '7', '8', '9')
               then array[mb.fone, left(mb.fone, 2) || '9' || substr(mb.fone, 3)]
             when mb.fone <> '' then array[mb.fone]
             else array[]::text[]
           end as fones
      from membros mb
  )
  select f.id, u.numero, u.situacao, u.data_pedido, u.data_prevista, u.total_pedido, u.itens
    from formas f
    left join lateral (
      select p.numero, p.situacao, p.data_pedido, p.data_prevista, p.total_pedido::numeric, v.item_nomes
        from public.plt_comercial_vendas v
        join public.pedidos p on p.id = v.pedido_id
       where v.telefone_normalizado = any (f.fones)
       order by v.data_compra desc nulls last, p.numero desc
       limit 1
    ) u(numero, situacao, data_pedido, data_prevista, total_pedido, itens) on true;
end;
$$;

comment on function public.plt_fn_disparo_pedidos(uuid, uuid) is
  'SESSAO-78: o último pedido de cada membro da lista de disparo, pelo telefone (com e sem o 9º dígito): número, situação (a descrição do Tiny), data da compra, previsão, total e os nomes dos itens. Qualquer situação; desempate pelo número. Sem pedido = colunas nulas. A prévia da tela (a lista inteira, uma requisição) e o envio do servidor (p_membro_id) leem daqui. Regra de acesso do Comercial; a máquina passa.';

revoke all on function public.plt_fn_disparo_pedidos(uuid, uuid) from public, anon;
grant execute on function public.plt_fn_disparo_pedidos(uuid, uuid) to authenticated, service_role;

-- ----------------------------------------------------------------------------
-- 3 · Corrigir o nome do membro da lista (o cadastro do cliente não muda)
--
-- SECURITY INVOKER: quem chama passa pela regra de acesso das tabelas do
-- disparo (só quem tem o Comercial). Travas: só antes do envio do membro e com
-- a lista fora do disparo e não encerrada. O histórico da lista e do membro
-- ganha "Nome de 'X' corrigido para 'Y'".
-- ----------------------------------------------------------------------------
create or replace function public.plt_fn_disparo_corrigir_nome(p_membro_id uuid, p_nome text)
returns text
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_nome   text := btrim(regexp_replace(coalesce(p_nome, ''), '\s+', ' ', 'g'));
  v_antes  text;
  v_lista  uuid;
  v_status public.status_lista_disparo;
  v_membro public.status_membro_disparo;
begin
  if v_nome = '' then
    raise exception 'Escreva o nome do cliente.' using errcode = '22023';
  end if;
  if length(v_nome) > 120 then
    raise exception 'O nome pode ter até 120 letras.' using errcode = '22023';
  end if;

  select m.nome_cliente, m.lista_id, m.status, l.status
    into v_antes, v_lista, v_membro, v_status
    from public.listas_disparo_membros m
    join public.listas_disparo l on l.id = m.lista_id
   where m.id = p_membro_id
     for update of m;
  if not found then
    raise exception 'Este cliente não está mais na lista. Atualize a tela.' using errcode = 'P0002';
  end if;
  if v_status in ('disparando', 'encerrada') then
    raise exception 'A lista está disparando ou foi encerrada. Pare o disparo antes de corrigir o nome.' using errcode = '55000';
  end if;
  if v_membro <> 'aguardando_envio' then
    raise exception 'Este cliente já recebeu a mensagem: o nome dele nesta lista não muda mais.' using errcode = '55000';
  end if;
  if v_antes is not distinct from v_nome then
    return v_nome;
  end if;

  update public.listas_disparo_membros
     set nome_cliente = v_nome, atualizado_em = now()
   where id = p_membro_id;

  insert into public.listas_disparo_eventos (lista_id, membro_id, tipo_evento, descricao, payload)
  values (v_lista, p_membro_id, 'nome_corrigido',
          format('Nome de ''%s'' corrigido para ''%s''.', coalesce(nullif(btrim(v_antes), ''), 'sem nome'), v_nome),
          jsonb_build_object('antes', v_antes, 'depois', v_nome));
  return v_nome;
end;
$$;

comment on function public.plt_fn_disparo_corrigir_nome(uuid, text) is
  'SESSAO-78: corrige o nome do MEMBRO da lista de disparo (listas_disparo_membros.nome_cliente; o cadastro do cliente não muda) e registra o evento nome_corrigido. Só antes do envio do membro, com a lista fora do disparo e não encerrada. Invoker: vale a regra de acesso do Comercial.';

revoke all on function public.plt_fn_disparo_corrigir_nome(uuid, text) from public, anon;
grant execute on function public.plt_fn_disparo_corrigir_nome(uuid, text) to authenticated;
