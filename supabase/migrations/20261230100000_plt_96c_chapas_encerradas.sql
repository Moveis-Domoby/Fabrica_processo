-- ============================================================================
-- SESSAO-96c · CHAPAS: O PROJETO DE PEDIDO ENCERRADO SAI DA LISTA "A CORTAR".
-- Vem depois da 96 (20261224170000), da 97 (20261228100000), da 99 (20261228200000),
-- da 100 (20261228210000 / 20261228220000) e da 101 (20261229100000). Nenhuma delas
-- recria as três portas daqui.
--
-- A falha (30/12): a tela "Chapas" chamava de "a cortar" toda chapa sem marca, SEM
-- OLHAR O PEDIDO. Na primeira carga do Drive, a maioria dos projetos já foi produzida.
--
-- Só ESTRUTURA (nenhuma linha que já existe muda; nenhuma chapa, nenhum fato gravado):
--   1 · a regra única, numa visão: plt_privado.vw_corte_encerrado (o projeto e o motivo;
--       nulo = aberto) — D-890 ⏳;
--   2 · plt_fn_chapas_lista (a lista, a próxima página e a ocupação) recriada da versão
--       viva (20261224170000) — o encerrado sai da lista "a cortar" e da ocupação; com o
--       filtro ligado ("os já cortados e os de pedido encerrado") aparece, com o motivo;
--   3 · plt_fn_chapas_projeto e plt_fn_card_corte (o detalhe e o bloco da janela do card)
--       recriadas da versão viva com a chave `encerrado` (o motivo, ou nulo).
--
-- A REGRA (D-890 ⏳). Um pedido ligado está ENCERRADO, nesta ordem:
--   1. tem peça viva (card de unidade não concluído, não cancelado e não arquivado) → ABERTO,
--      mesmo entregue (a troca e a reposição: a peça nova precisa de corte);
--   2. Entregue (no Tiny ou a entrega registrada aqui) → encerrado, "entregue";
--      Cancelado (no Tiny, excluído no Tiny ou cancelado pela plataforma) → "cancelado";
--   3. liberado por completo no PCP (sem peça viva) → encerrado, "concluido";
--   4. qualquer outro caso → ABERTO (no PCP, liberado em parte…).
-- O projeto de pedido está encerrado quando TODOS os pedidos ligados estão. Sem pedido
-- ligado: aberto. Minimarcenaria: nunca encerra sozinha. As peças contam só do mesmo
-- mundo do projeto (a do modo espião não abre nem fecha o real, e o contrário também).
-- O motivo do projeto: "entregue" se algum pedido foi entregue; senão "concluido" se
-- algum teve a produção concluída; senão "cancelado".
-- ============================================================================
set local lock_timeout = '5s';

-- ------------------------------------------------- 1 · a regra única
create or replace view plt_privado.vw_corte_encerrado as
select p.id as projeto_id,
       case when s.n > 0 and not s.algum_aberto then s.motivo end as motivo
  from public.plt_corte_projetos p
  cross join lateral (
    select count(*) as n,
           coalesce(bool_or(e.motivo is null), false) as algum_aberto,
           case when bool_or(e.motivo = 'entregue') then 'entregue'
                when bool_or(e.motivo = 'concluido') then 'concluido'
                else 'cancelado' end as motivo
      from public.plt_corte_ligacoes l
      cross join lateral (
        select case
                 -- 1 · peça viva: o pedido continua aberto (mesmo entregue)
                 when exists (select 1 from public.plt_cards u
                               where u.pedido_id = l.pedido_id and u.tipo = 'unidade'
                                 and u.concluido_em is null and u.cancelada_em is null and u.arquivado_em is null
                                 and u.espiao is not distinct from p.espiao) then null
                 -- 2 · entregue (no Tiny, ou a entrega registrada aqui — D-113)
                 when exists (select 1 from public.pedidos pe
                               where pe.id = l.pedido_id and plt_privado.fn_situacao_normalizada(pe.situacao) = 'entregue')
                   or exists (select 1 from public.plt_cards c
                               where c.pedido_id = l.pedido_id and c.tipo = 'pedido' and c.entrega_evento_id is not null
                                 and c.espiao is not distinct from p.espiao) then 'entregue'
                 -- 2 · cancelado (a mesma régua de fn_pedido_cancelado, com o mundo do projeto)
                 when exists (select 1 from public.pedidos pe
                               where pe.id = l.pedido_id and plt_privado.fn_situacao_normalizada(pe.situacao) = 'cancelado')
                   or exists (select 1 from public.plt_pedidos_excluidos_tiny x where x.pedido_id = l.pedido_id)
                   or exists (select 1 from public.plt_cards c
                               where c.pedido_id = l.pedido_id and c.tipo = 'pedido' and c.cancelado_plataforma_em is not null
                                 and c.espiao is not distinct from p.espiao) then 'cancelado'
                 -- 3 · liberado por completo, sem peça viva: a produção acabou
                 when exists (select 1 from public.plt_cards c
                               where c.pedido_id = l.pedido_id and c.tipo = 'pedido' and c.liberado_completo_em is not null
                                 and c.espiao is not distinct from p.espiao) then 'concluido'
                 -- 4 · o resto (no PCP, liberado em parte…): aberto
               end as motivo
        offset 0  -- calcula UMA vez por pedido (sem isto o planejador repete o CASE em cada bool_or)
      ) e
     where p.tipo = 'pedido'
       and l.projeto_id = p.id and l.desligado_em is null
       and (l.espiao is null or l.espiao = plt_privado.fn_espiao_atual())
  ) s;
revoke all on plt_privado.vw_corte_encerrado from public, anon, authenticated;
comment on view plt_privado.vw_corte_encerrado is
  'SESSAO-96c (D-890 ⏳): a regra ÚNICA de quando o projeto de corte se encerra. motivo = entregue | cancelado | concluido; nulo = aberto (a chapa sem marca está "a cortar"). Lida pela lista, a próxima página, a ocupação, o detalhe e o bloco do card. Nada é marcado como cortado: a chapa sem marca do encerrado é "sem registro de corte".';

-- ------------------------------------------------- 2 · a lista (recriada da 20261224170000)
-- A lista da tela "Chapas" de uma máquina: os projetos com chapa a cortar (os nossos e os
-- da Minimarcenaria), por cursor, e a ocupação da máquina (o que falta, com a parte da
-- Minimarcenaria). Com p_incluir_cortados, também os que já saíram todos E os de pedido
-- encerrado (SESSAO-96c), cada um com o motivo. O encerrado nunca conta na ocupação.
create or replace function public.plt_fn_chapas_lista(p_maquina text, p_cursor_em timestamptz default null,
                                                      p_cursor_id bigint default null, p_limite integer default 30,
                                                      p_incluir_cortados boolean default false)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_n      int := least(greatest(coalesce(p_limite, 30), 1), 50);
  v_linhas jsonb;
  v_ult    record;
  v_ocup   jsonb;
  v_fechados bigint[];
begin
  if p_maquina not in ('cnc', 'sec') then
    raise exception 'Máquina desconhecida.' using errcode = 'check_violation';
  end if;
  if not plt_privado.fn_corte_pode_ver(p_maquina) then
    raise exception 'Você não vê as chapas desta máquina.' using errcode = 'insufficient_privilege';
  end if;
  -- a regra (a visão) UMA vez por chamada: os projetos de pedido encerrados
  v_fechados := array(select e.projeto_id from plt_privado.vw_corte_encerrado e
                       join public.plt_corte_projetos p on p.id = e.projeto_id
                      where e.motivo is not null and p.situacao = 'dentro' and p.tipo = 'pedido'
                        and (p.espiao is null or p.espiao = plt_privado.fn_espiao_atual()));
  with base as (
    select p.id, p.codigo, p.nome, p.tipo, p.recebido_em, p.versao_atual_id,
           count(c.id) as total, count(c.id) filter (where c.cortada_em is not null) as cortadas,
           coalesce(sum(c.tempo_s) filter (where c.cortada_em is null), 0) as falta_s,
           coalesce(sum(c.tempo_s), 0) as tempo_s,
           array_agg(distinct c.material) as materiais
      from public.plt_corte_projetos p
      join public.plt_corte_chapas c on c.versao_id = p.versao_atual_id and c.maquina = p_maquina
                                    and (c.espiao is null or c.espiao = plt_privado.fn_espiao_atual())
     where p.situacao = 'dentro' and (p.espiao is null or p.espiao = plt_privado.fn_espiao_atual())
       and (p_incluir_cortados or p.id <> all (v_fechados))
       and (p_cursor_em is null or (p.recebido_em, p.id) < (p_cursor_em, p_cursor_id))
     group by p.id
    having p_incluir_cortados or count(c.id) filter (where c.cortada_em is null) > 0
     order by p.recebido_em desc, p.id desc
     limit v_n + 1
  )
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', b.id, 'codigo', b.codigo, 'nome', b.nome, 'tipo', b.tipo, 'recebido_em', b.recebido_em,
           'versao', (select v.versao from public.plt_corte_versoes v where v.id = b.versao_atual_id),
           'chapas', b.total, 'cortadas', b.cortadas, 'tempo_s', round(b.tempo_s), 'falta_s', round(b.falta_s),
           'materiais', to_jsonb(b.materiais),
           'pedidos', (select coalesce(jsonb_agg(l.pedido_numero order by l.pedido_numero), '[]'::jsonb)
                         from public.plt_corte_ligacoes l
                        where l.projeto_id = b.id and l.desligado_em is null
                          and (l.espiao is null or l.espiao = plt_privado.fn_espiao_atual())),
           'plano_mudou', plt_privado.fn_corte_plano_mudou(b.id),
           'encerrado', case when b.id = any (v_fechados)
                             then (select e.motivo from plt_privado.vw_corte_encerrado e where e.projeto_id = b.id) end)
           order by b.recebido_em desc, b.id desc), '[]'::jsonb)
    into v_linhas
    from (select * from base order by recebido_em desc, id desc limit v_n) b;

  select x.recebido_em, x.id into v_ult
    from (select p.id, p.recebido_em
            from public.plt_corte_projetos p
            join public.plt_corte_chapas c on c.versao_id = p.versao_atual_id and c.maquina = p_maquina
                                          and (c.espiao is null or c.espiao = plt_privado.fn_espiao_atual())
           where p.situacao = 'dentro' and (p.espiao is null or p.espiao = plt_privado.fn_espiao_atual())
             and (p_incluir_cortados or p.id <> all (v_fechados))
             and (p_cursor_em is null or (p.recebido_em, p.id) < (p_cursor_em, p_cursor_id))
           group by p.id
          having p_incluir_cortados or count(c.id) filter (where c.cortada_em is null) > 0
           order by p.recebido_em desc, p.id desc
           offset v_n limit 1) x;

  -- a ocupação: o que falta cortar na máquina (a soma inclui a Minimarcenaria — D-805 ⏳;
  -- o projeto de pedido encerrado fica de fora — D-890 ⏳)
  if p_cursor_em is null then
    select jsonb_build_object(
             'chapas', count(*), 'tempo_s', round(coalesce(sum(c.tempo_s), 0)),
             'mini_chapas', count(*) filter (where p.tipo = 'minimarcenaria'),
             'mini_tempo_s', round(coalesce(sum(c.tempo_s) filter (where p.tipo = 'minimarcenaria'), 0)))
      into v_ocup
      from public.plt_corte_projetos p
      join public.plt_corte_chapas c on c.versao_id = p.versao_atual_id and c.maquina = p_maquina and c.cortada_em is null
                                    and (c.espiao is null or c.espiao = plt_privado.fn_espiao_atual())
     where p.situacao = 'dentro' and (p.espiao is null or p.espiao = plt_privado.fn_espiao_atual())
       and p.id <> all (v_fechados);
  end if;

  return jsonb_build_object(
    'maquina', p_maquina,
    'setor_id', plt_privado.fn_corte_setor_da_maquina(p_maquina),
    'ocupacao', v_ocup,
    'projetos', v_linhas,
    'proximo', case when v_ult.id is null then null
                    else (select jsonb_build_object('em', b.recebido_em, 'id', b.id)
                            from jsonb_to_recordset(v_linhas) as b(id bigint, recebido_em timestamptz)
                           order by b.recebido_em asc, b.id asc limit 1) end,
    'pode_ligar', plt_privado.fn_corte_pode_ligar());
end;
$$;
revoke all on function public.plt_fn_chapas_lista(text, timestamptz, bigint, integer, boolean) from public, anon;
grant execute on function public.plt_fn_chapas_lista(text, timestamptz, bigint, integer, boolean) to authenticated;

-- ------------------------------------------------- 3 · o detalhe (recriada da 20261224170000)
-- O detalhe de um projeto numa máquina (o clique): as chapas com a marca (quem e quando),
-- o aviso do plano que mudou, os pedidos ligados, os móveis (do projeto de pedido) e
-- quem é qual card. p_maquina nulo = as duas. SESSAO-96c: + projeto.encerrado (o motivo).
create or replace function public.plt_fn_chapas_projeto(p_projeto_id bigint, p_maquina text default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_p      public.plt_corte_projetos%rowtype;
  v_v      public.plt_corte_versoes%rowtype;
  v_ligar  boolean := plt_privado.fn_corte_pode_ligar();
  v_unid   int;
begin
  if p_maquina is not null and p_maquina not in ('cnc', 'sec') then
    raise exception 'Máquina desconhecida.' using errcode = 'check_violation';
  end if;
  if not (case when p_maquina is null then plt_privado.fn_corte_pode_algum() else plt_privado.fn_corte_pode_ver(p_maquina) or v_ligar end) then
    raise exception 'Você não vê as chapas desta máquina.' using errcode = 'insufficient_privilege';
  end if;
  select * into v_p from public.plt_corte_projetos x
   where x.id = p_projeto_id and x.situacao = 'dentro' and (x.espiao is null or x.espiao = plt_privado.fn_espiao_atual());
  if v_p.id is null then
    raise exception 'Projeto não encontrado.' using errcode = 'no_data_found';
  end if;
  select * into v_v from public.plt_corte_versoes v where v.id = v_p.versao_atual_id;
  select count(*)::int into v_unid
    from public.plt_corte_ligacoes l
    join public.plt_cards c on c.pedido_id = l.pedido_id and c.tipo = 'unidade' and c.arquivado_em is null
                           and (c.espiao is null or c.espiao = plt_privado.fn_espiao_atual())
   where l.projeto_id = v_p.id and l.desligado_em is null
     and (l.espiao is null or l.espiao = plt_privado.fn_espiao_atual());
  return jsonb_build_object(
    'projeto', jsonb_build_object('id', v_p.id, 'codigo', v_p.codigo, 'nome', v_p.nome, 'tipo', v_p.tipo,
                                  'pasta', v_p.pasta, 'recebido_em', v_p.recebido_em,
                                  'encerrado', (select e.motivo from plt_privado.vw_corte_encerrado e where e.projeto_id = v_p.id)),
    'versao', jsonb_build_object('id', v_v.id, 'versao', v_v.versao, 'recebida_em', v_v.recebida_em,
                                 'arquivo_hora', v_v.arquivo_hora, 'arquivo', v_v.arquivo_caminho,
                                 'tempo_total_s', v_v.resumo -> 'tempo_total_s', 'aferido', v_v.resumo -> 'aferido'),
    'chapas', (select coalesce(jsonb_agg(jsonb_build_object(
                 'id', c.id, 'maquina', c.maquina, 'ordem', c.ordem, 'numero', c.numero, 'material', c.material,
                 'espessura', c.espessura, 'largura', c.largura, 'altura', c.altura, 'sobra', c.sobra,
                 'pecas', c.pecas, 'tempo_s', c.tempo_s, 'moveis', to_jsonb(c.moveis), 'sobra_texto', c.sobra_texto,
                 'cortada_em', c.cortada_em, 'cortada_por', u.nome)
                 order by c.maquina, c.ordem), '[]'::jsonb)
                 from public.plt_corte_chapas c
                 left join public.plt_usuarios u on u.id = c.cortada_por
                where c.versao_id = v_v.id and (p_maquina is null or c.maquina = p_maquina)
                  and (c.espiao is null or c.espiao = plt_privado.fn_espiao_atual())),
    'plano_mudou', plt_privado.fn_corte_plano_mudou(v_p.id),
    'pedidos', (select coalesce(jsonb_agg(jsonb_build_object('ligacao_id', l.id, 'numero', l.pedido_numero,
                  'pelo_nome', l.pelo_nome, 'ligado_em', l.ligado_em, 'ligado_por', u.nome) order by l.pedido_numero), '[]'::jsonb)
                  from public.plt_corte_ligacoes l
                  left join public.plt_usuarios u on u.id = l.ligado_por
                 where l.projeto_id = v_p.id and l.desligado_em is null
                   and (l.espiao is null or l.espiao = plt_privado.fn_espiao_atual())),
    -- os móveis só do projeto de pedido nosso (o nome da Minimarcenaria vem do desenho, na tela de chapas)
    'moveis', case when v_p.tipo = 'pedido' then coalesce(v_v.resumo -> 'moveis', '[]'::jsonb) else '[]'::jsonb end,
    'moveis_a_mais', case when v_p.tipo = 'pedido' and v_unid > 0
                          then greatest(jsonb_array_length(coalesce(v_v.resumo -> 'moveis', '[]'::jsonb)) - v_unid, 0) else 0 end,
    'cards', (select coalesce(jsonb_agg(jsonb_build_object('movel', m.movel_chave, 'card_id', m.card_id,
                'rotulo', concat_ws(' ', c.item_descricao, case when c.total_unidades > 1 then c.indice_unidade || '/' || c.total_unidades end),
                'confirmado_por', u.nome, 'confirmado_em', m.confirmado_em) order by m.movel_chave), '[]'::jsonb)
                from public.plt_corte_moveis m
                join public.plt_cards c on c.id = m.card_id
                left join public.plt_usuarios u on u.id = m.confirmado_por
               where m.projeto_id = v_p.id and m.desfeito_em is null
                 and (m.espiao is null or m.espiao = plt_privado.fn_espiao_atual())
                 and (c.espiao is null or c.espiao = plt_privado.fn_espiao_atual())),
    -- os cards dos pedidos ligados (só para quem liga: escolher qual móvel é qual card)
    'cards_dos_pedidos', case when not v_ligar then '[]'::jsonb else
               (select coalesce(jsonb_agg(jsonb_build_object('card_id', c.id, 'pedido', l.pedido_numero,
                  'rotulo', concat_ws(' ', c.item_descricao, case when c.total_unidades > 1 then c.indice_unidade || '/' || c.total_unidades end))
                  order by l.pedido_numero, c.item_seq, c.indice_unidade, c.id), '[]'::jsonb)
                  from public.plt_corte_ligacoes l
                  join public.plt_cards c on c.pedido_id = l.pedido_id and c.tipo = 'unidade' and c.arquivado_em is null
                                         and (c.espiao is null or c.espiao = plt_privado.fn_espiao_atual())
                 where l.projeto_id = v_p.id and l.desligado_em is null
                   and (l.espiao is null or l.espiao = plt_privado.fn_espiao_atual())) end,
    'pode_ligar', v_ligar);
end;
$$;
revoke all on function public.plt_fn_chapas_projeto(bigint, text) from public, anon;
grant execute on function public.plt_fn_chapas_projeto(bigint, text) to authenticated;

-- ------------------------------------------------- 3 · o bloco da janela (recriada da 20261224170000)
-- O bloco "Corte" da janela do card (o clique): os projetos do pedido do card, as chapas
-- por máquina e material, o tempo previsto e quem cortou cada uma. SESSAO-96c: + encerrado.
create or replace function public.plt_fn_card_corte(p_card_id bigint)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_card public.plt_cards%rowtype;
begin
  select * into v_card from public.plt_cards c
   where c.id = p_card_id and (c.espiao is null or c.espiao = plt_privado.fn_espiao_atual());
  if v_card.id is null then
    raise exception 'Card % não existe.', p_card_id using errcode = 'no_data_found';
  end if;
  if not plt_privado.fn_pode_anexar(p_card_id) then
    raise exception 'Você não vê este card.' using errcode = 'insufficient_privilege';
  end if;
  return jsonb_build_object('projetos', (
    select coalesce(jsonb_agg(jsonb_build_object(
             'id', p.id, 'codigo', p.codigo, 'nome', p.nome, 'versao', v.versao, 'recebida_em', v.recebida_em,
             'pelo_nome', l.pelo_nome,
             'so_dele', meus.chaves is not null,
             'plano_mudou', plt_privado.fn_corte_plano_mudou(p.id),
             'encerrado', e.motivo,
             'moveis_a_mais', greatest(jsonb_array_length(coalesce(v.resumo -> 'moveis', '[]'::jsonb))
                                       - (select count(*) from public.plt_cards c2
                                           where c2.pedido_id = v_card.pedido_id and c2.tipo = 'unidade' and c2.arquivado_em is null
                                             and (c2.espiao is null or c2.espiao = plt_privado.fn_espiao_atual())), 0),
             'chapas', (select coalesce(jsonb_agg(jsonb_build_object(
                           'id', c.id, 'maquina', c.maquina, 'ordem', c.ordem, 'numero', c.numero, 'material', c.material,
                           'espessura', c.espessura, 'sobra', c.sobra, 'pecas', c.pecas, 'tempo_s', c.tempo_s,
                           'cortada_em', c.cortada_em, 'cortada_por', u.nome) order by c.maquina, c.ordem), '[]'::jsonb)
                          from public.plt_corte_chapas c
                          left join public.plt_usuarios u on u.id = c.cortada_por
                         where c.versao_id = p.versao_atual_id
                           and (meus.chaves is null or c.moveis && meus.chaves)
                           and (c.espiao is null or c.espiao = plt_privado.fn_espiao_atual())))
             order by p.recebido_em desc), '[]'::jsonb)
      from public.plt_corte_ligacoes l
      join public.plt_corte_projetos p on p.id = l.projeto_id and p.situacao = 'dentro'
                                      and (p.espiao is null or p.espiao = plt_privado.fn_espiao_atual())
      join public.plt_corte_versoes v on v.id = p.versao_atual_id
      join plt_privado.vw_corte_encerrado e on e.projeto_id = p.id
      left join lateral (select array_agg(m.movel_chave) as chaves from public.plt_corte_moveis m
                          where m.card_id = v_card.id and m.projeto_id = p.id and m.desfeito_em is null
                            and (m.espiao is null or m.espiao = plt_privado.fn_espiao_atual())) meus on true
     where v_card.pedido_id is not null and l.pedido_id = v_card.pedido_id and l.desligado_em is null
       and (l.espiao is null or l.espiao = plt_privado.fn_espiao_atual())));
end;
$$;
revoke all on function public.plt_fn_card_corte(bigint) from public, anon;
grant execute on function public.plt_fn_card_corte(bigint) to authenticated;
