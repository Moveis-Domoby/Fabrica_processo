-- ============================================================================
-- SESSAO-75 (rodada 2) · "COPIAR PARA O TESTE"
--
-- Só ESTRUTURA (uma porta nova e a limpeza recriada). Dentro de um teste do modo
-- espião, a pessoa copia um card real (ou o card do pedido, que copia todas as
-- unidades dele): cada cópia nasce MARCADA, como card avulso ligado à peça real
-- (o vínculo "peça": a janela da cópia aponta para o card real, com os anexos
-- dele — só para ler; nenhum arquivo nem anexo é copiado — D-564), no mesmo
-- setor do original; o número do pedido vai na descrição.
-- A cópia nunca vai ao Tiny (ela é avulsa, e a fila do Tiny não aceita nada de
-- dentro de um teste). Por que avulso e não "unidade de pedido": a tabela do
-- pedido é da integração (não muda) e um pedido só tem um card — a cópia não
-- pode ser outro card do mesmo pedido (D-571).
-- ============================================================================
set local lock_timeout = '5s';

create or replace function public.plt_fn_espiao_copiar(p_card_id bigint) returns bigint[]
language plpgsql security definer set search_path = '' as $$
declare
  v_teste uuid := plt_privado.fn_espiao_atual();
  v_eu    uuid := plt_privado.fn_usuario_atual();
  v_orig  public.plt_cards%rowtype;
  v_fonte record;
  v_pcp   bigint;
  v_setor_tipo text;
  v_card  bigint;
  v_num   integer;
  v_copias bigint[] := '{}';
begin
  if v_teste is null then
    raise exception 'Copiar para o teste só existe dentro do modo espião.' using errcode = 'check_violation';
  end if;
  select * into v_orig from public.plt_cards c where c.id = p_card_id;
  if v_orig.id is null then
    raise exception 'Este card não existe mais.' using errcode = 'no_data_found';
  end if;
  if v_orig.espiao is not null then
    raise exception 'Este card já é do teste.' using errcode = 'check_violation';
  end if;
  -- a mesma regra que abre a janela do card: só copia quem vê o card (o setor dele,
  -- os responsáveis, a logística), e com a permissão de ver o quadro (o motor)
  if not plt_privado.fn_pode_alguma(array['producao.quadro.ver', 'producao.quadro.ver_todos'])
     or not plt_privado.fn_pode_anexar(p_card_id) then
    raise exception 'Você não vê este card.' using errcode = 'insufficient_privilege';
  end if;
  select s.id into v_pcp from public.plt_setores s where s.papel_no_fluxo = 'entrada' and s.ativo order by s.ordem, s.id limit 1;
  select p.numero into v_num from public.pedidos p where p.id = v_orig.pedido_id;

  -- o card do pedido copia as unidades dele; os outros, só ele
  for v_fonte in
    select c.* from public.plt_cards c
     where (v_orig.tipo = 'pedido' and c.card_pai_id = v_orig.id and c.tipo = 'unidade' and c.arquivado_em is null and c.espiao is null)
        or (v_orig.tipo <> 'pedido' and c.id = v_orig.id)
     order by c.item_seq nulls last, c.indice_unidade nulls last, c.id
  loop
    insert into public.plt_cards (tipo, titulo, descricao, vinculo_tipo, vinculo_id, criado_por_id)
    values ('avulso',
            left('Cópia do teste · ' || coalesce(nullif(btrim(v_fonte.titulo), ''), v_fonte.item_descricao, 'card ' || v_fonte.id)
                 || case when v_fonte.indice_unidade is not null then ' (' || v_fonte.indice_unidade || '/' || v_fonte.total_unidades || ')' else '' end, 200),
            left(concat_ws(E'\n',
                   case when v_num is not null then 'Pedido ' || v_num end,
                   'Copiado do card real ' || v_fonte.id || ' para o teste: mexer aqui não muda o real.',
                   v_fonte.descricao), 5000),
            case when v_fonte.tipo = 'unidade' then 'peca' else v_fonte.vinculo_tipo end,
            case when v_fonte.tipo = 'unidade' then v_fonte.id else v_fonte.vinculo_id end, v_eu)
    returning id into v_card;
    insert into public.plt_eventos (card_id, tipo, usuario_id, origem, setor_destino_id, observacao, dados)
    values (v_card, 'card_criado', v_eu, 'interface', v_pcp, 'Cópia de um card real para o teste do modo espião.',
            jsonb_build_object('avulso', true, 'copia_de', v_fonte.id));
    -- no mesmo setor do original (quando é um setor de produção)
    select s.papel_no_fluxo into v_setor_tipo from public.plt_setores s where s.id = v_fonte.setor_atual_id;
    if v_fonte.setor_atual_id is not null and v_setor_tipo = 'producao' then
      perform plt_privado.fn_avulso_lancar(v_card, v_fonte.setor_atual_id, v_eu);
    end if;
    v_copias := v_copias || v_card;
  end loop;
  if cardinality(v_copias) = 0 then
    raise exception 'Este pedido não tem unidades para copiar.' using errcode = 'check_violation';
  end if;
  return v_copias;
end $$;
revoke all on function public.plt_fn_espiao_copiar(bigint) from public, anon;
grant execute on function public.plt_fn_espiao_copiar(bigint) to authenticated;
comment on function public.plt_fn_espiao_copiar(bigint) is
  'SESSAO-75: "Copiar para o teste" — dentro do modo espião, copia um card real (ou as unidades de um pedido) como cards avulsos marcados, no mesmo setor, com os anexos apontando para os do real. Nunca vai ao Tiny.';
