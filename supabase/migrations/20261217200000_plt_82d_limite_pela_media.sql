-- ============================================================================
-- SESSAO-82d · O PAINEL DO VENDEDOR NO "MODO MÉDIA" — o limite do dia pela média
-- de móveis que sai, sem configurar caminhão (ordem do dono, 17/12/2026, 01:16).
--
-- Só ESTRUTURA e FUNÇÕES (nenhuma linha que já existe muda; nada nasce preenchido):
--   1 · o pedido de vaga pode pedir SÓ O DIA: o caminhão e a saída de plt_vagas
--       deixam de ser obrigatórios (os dois juntos, ou nenhum);
--   2 · as regras novas (privadas): o modo média vale? (nenhum caminhão liberado
--       para os vendedores com limite e saídas); a média de MÓVEIS que saiu por dia
--       nos últimos 60 dias (segunda a sexta e sábado à parte, todos os caminhões,
--       só os dias com entrega, arredondada para baixo — refeita a cada leitura,
--       sem relógio e sem tabela); os móveis de um pedido e de um pedido de vaga;
--       o dia inteiro fechado (o fechamento sem caminhão — a tabela que já existe);
--       os dias no modo média (limite, na rota em qualquer caminhão, reservas,
--       previstos sem programação na data de entrega);
--   3 · as portas recriadas DA VERSÃO VIVA (20261214200000) com o ramo do modo
--       média: o calendário, o dia, a simulação, o pedir, o aceitar a data
--       sugerida, a lista, o detalhe, o aprovar (a trava pelo dia), o recusar
--       (sugestão só do dia), a abertura da capacidade (o quadro "Modo média
--       ativo") e o fechar a reserva ao programar (a reserva do dia se cumpre no
--       dia, em qualquer caminhão);
--   4 · o texto da saída nos avisos aceita a reserva sem caminhão.
--
-- O modo configurado (o caminhão liberado com limite e saídas) continua igual:
-- basta UM caminhão liberado para ele voltar a mandar; desligar volta à média.
-- O ANONIMATO continua montado aqui (as mesmas chaves de antes: posição, bairro,
-- cidade, "volumes" — que no modo média carrega os MÓVEIS — e estado).
-- ============================================================================
set local lock_timeout = '5s';

-- ----------------------------------------------- 1 · o pedido de vaga pelo dia
alter table public.plt_vagas alter column caminhao_id drop not null;
alter table public.plt_vagas alter column rota drop not null;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'plt_vagas_saida_ou_dia_ck') then
    alter table public.plt_vagas add constraint plt_vagas_saida_ou_dia_ck
      check ((caminhao_id is null) = (rota is null)) not valid;
  end if;
end $$;
-- a mais nova valida (E-19); a tabela é pequena e todas as linhas têm os dois
alter table public.plt_vagas validate constraint plt_vagas_saida_ou_dia_ck;
comment on column public.plt_vagas.caminhao_id is
  'SESSAO-82b: o caminhão pedido (ou aprovado). SESSAO-82d: nulo = o pedido SÓ DO DIA (modo média) — a logística pode aprovar só o dia ou já escolher caminhão e saída. Com a rota: os dois, ou nenhum.';
comment on column public.plt_vagas.unidade is
  'SESSAO-82b: a unidade da carga gravada (volumes). SESSAO-82d: "moveis" no pedido feito no modo média (a carga = a soma das quantidades).';

-- ------------------------------------------------------- 2 · as regras novas
-- O modo média vale enquanto NENHUM caminhão está liberado para os vendedores
-- com limite e saídas (a mesma conta do "algum caminhão" do calendário).
create or replace function plt_privado.fn_vagas_modo_media()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select not exists (select 1 from public.plt_caminhoes c
                      where c.arquivado_em is null and c.visivel_vendedores and c.carga_limite is not null
                        and (coalesce(c.saidas_semana, 0) > 0 or coalesce(c.saidas_sabado, 0) > 0))
$$;
comment on function plt_privado.fn_vagas_modo_media() is
  'SESSAO-82d: o modo média vale? (nenhum caminhão liberado aos vendedores com limite e saídas). Provisório por ordem do dono ("momentaneamente"): liberar um caminhão volta ao modo configurado.';

-- Os móveis de um pedido: as unidades dos itens, sem o frete (a conta de
-- fn_carga_pedido, contando unidades e não volumes).
create or replace function plt_privado.fn_moveis_pedido(p_pedido_id bigint)
returns numeric
language sql
stable
set search_path = ''
as $$
  select coalesce(sum(v.unidades), 0)::numeric
    from plt_privado.vw_itens_producao v
   where v.pedido_id = p_pedido_id and not v.eh_frete and v.unidades > 0
$$;

-- Os móveis de um pedido de vaga: a soma das quantidades da lista gravada.
create or replace function plt_privado.fn_vaga_qtd_moveis(p_moveis jsonb)
returns numeric
language sql
immutable
set search_path = ''
as $$
  select coalesce(sum(greatest(coalesce(nullif(m ->> 'quantidade', '')::int, 0), 0)), 0)::numeric
    from jsonb_array_elements(case when jsonb_typeof(p_moveis) = 'array' then p_moveis else '[]'::jsonb end) m
$$;

-- "1 móvel", "3 móveis" (os textos dos avisos no modo média)
create or replace function plt_privado.fn_moveis_texto(p_n numeric)
returns text
language sql
immutable
set search_path = ''
as $$
  select trim(to_char(p_n, 'FM999999990')) || case when p_n = 1 then ' móvel' else ' móveis' end
$$;

-- A MÉDIA: os móveis que saíram por dia com entrega nos últimos 60 dias (as
-- programações com data já passada, de TODOS os caminhões; o card do pedido vivo
-- ou que saiu com a entrega — a mesma régua do "na rota"). Segunda a sexta e
-- sábado à parte; domingo não entra. Arredondada para baixo. Sem relógio e sem
-- tabela: refeita a cada leitura, pelo índice da data da programação.
create or replace function plt_privado.fn_vagas_media(out semana integer, out sabado integer,
                                                     out dias_semana integer, out dias_sabado integer,
                                                     out de date, out ate date)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  with h as (select (now() at time zone 'America/Fortaleza')::date as hoje),
  por_dia as (
    select pr.data_entrega as dia, sum(v.unidades)::numeric as moveis
      from (select * from public.plt_programacoes where (plt_programacoes.espiao is null or plt_programacoes.espiao = plt_privado.fn_espiao_atual())) pr
      join (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) pc
        on pc.id = pr.card_id and pc.tipo = 'pedido'
      join plt_privado.vw_itens_producao v on v.pedido_id = pc.pedido_id and not v.eh_frete and v.unidades > 0
     cross join h
     where pr.data_entrega between h.hoje - 60 and h.hoje - 1
       and (pc.arquivado_em is null or pc.entrega_evento_id is not null)
     group by pr.data_entrega
  )
  select coalesce(floor(avg(p.moveis) filter (where extract(isodow from p.dia) between 1 and 5)), 0)::int,
         coalesce(floor(avg(p.moveis) filter (where extract(isodow from p.dia) = 6)), 0)::int,
         (count(*) filter (where extract(isodow from p.dia) between 1 and 5))::int,
         (count(*) filter (where extract(isodow from p.dia) = 6))::int,
         (select h.hoje - 60 from h), (select h.hoje - 1 from h)
    from por_dia p
$$;
comment on function plt_privado.fn_vagas_media() is
  'SESSAO-82d: o limite do dia no modo média — a média (para baixo) de MÓVEIS programados por dia com entrega nos últimos 60 dias (de hoje-60 a ontem), todos os caminhões; semana = segunda a sexta, sábado à parte. A conferência direta está no handoff da 82d.';

-- Os dias no modo média (segunda a sábado): o limite, o dia inteiro fechado e a
-- ocupação em MÓVEIS = o programado em QUALQUER caminhão + as reservas que valem
-- (com ou sem caminhão) + os previstos sem programação na data de entrega deles
-- (fora da retirada; o ligado a uma reserva que vale sai dos previstos — conta
-- na reserva). p_sem_vaga tira uma reserva da conta (o próprio, ao aprovar).
create or replace function plt_privado.fn_vagas_dias_media(p_de date, p_ate date, p_sem_vaga bigint default null)
returns table (dia date, limite integer, fechado text, na_rota numeric, reservado numeric, previsto numeric, previstos integer)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  with m as (select * from plt_privado.fn_vagas_media()),
  dias as (
    select d::date as dia from generate_series(p_de, p_ate, interval '1 day') d where extract(isodow from d) <> 7
  ),
  na_rota as (
    select pr.data_entrega as dia, sum(v.unidades)::numeric as n
      from (select * from public.plt_programacoes where (plt_programacoes.espiao is null or plt_programacoes.espiao = plt_privado.fn_espiao_atual())) pr
      join (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) pc
        on pc.id = pr.card_id and pc.tipo = 'pedido'
      join plt_privado.vw_itens_producao v on v.pedido_id = pc.pedido_id and not v.eh_frete and v.unidades > 0
     where pr.data_entrega between p_de and p_ate
       and (pc.arquivado_em is null or pc.entrega_evento_id is not null)
     group by pr.data_entrega
  ),
  reservas as (
    select r.dia, sum(case when r.pedido_id is not null then plt_privado.fn_moveis_pedido(r.pedido_id)
                           else plt_privado.fn_vaga_qtd_moveis(r.moveis) end) as n
      from (select * from public.plt_vagas where (plt_vagas.espiao is null or plt_vagas.espiao = plt_privado.fn_espiao_atual())) r
     where r.estado = 'aprovada' and r.dia between p_de and p_ate
       and r.id is distinct from p_sem_vaga
       and plt_privado.fn_vaga_ativa(r.estado, r.dia, r.pedido_id, r.validade_ate)
     group by r.dia
  ),
  previstos as (
    select x.dia, sum(plt_privado.fn_moveis_pedido(x.pedido_id)) as n, count(*)::int as q
      from (select v.pedido_id, plt_privado.fn_data_entrega(v.pedido_id, v.data_prevista) as dia
              from plt_privado.vw_pedidos_para_rota v
              join public.pedidos p on p.id = v.pedido_id
             where v.programacao_data is null
               and not exists (select 1 from (select * from public.plt_vagas where (plt_vagas.espiao is null or plt_vagas.espiao = plt_privado.fn_espiao_atual())) rv
                                where rv.pedido_id = v.pedido_id and rv.estado = 'aprovada'
                                  and plt_privado.fn_vaga_ativa(rv.estado, rv.dia, rv.pedido_id, rv.validade_ate))
               and not plt_privado.fn_eh_retirada(p.raw ->> 'nome_transportador')) x
     where x.dia between p_de and p_ate
     group by x.dia
  ),
  fechados as (
    -- o dia inteiro fechado = o fechamento sem caminhão (e sem saída) que não foi reaberto
    select f.dia, (array_agg(f.motivo order by f.id))[1] as motivo
      from public.plt_saidas_fechadas f
     where f.dia between p_de and p_ate and f.reaberta_em is null and f.caminhao_id is null and f.rota is null
     group by f.dia
  )
  select d.dia,
         case when extract(isodow from d.dia) = 6 then m.sabado else m.semana end,
         fe.motivo,
         coalesce(nr.n, 0), coalesce(rs.n, 0), coalesce(pv.n, 0), coalesce(pv.q, 0)
    from dias d
   cross join m
    left join na_rota nr on nr.dia = d.dia
    left join reservas rs on rs.dia = d.dia
    left join previstos pv on pv.dia = d.dia
    left join fechados fe on fe.dia = d.dia
   order by d.dia
$$;
comment on function plt_privado.fn_vagas_dias_media(date, date, bigint) is
  'SESSAO-82d: os dias (segunda a sábado) no modo média: o limite (a média), o motivo do dia inteiro fechado e a ocupação em móveis (na rota em qualquer caminhão + reservas que valem + previstos sem programação na data de entrega). A régua única do calendário, do dia, da simulação, da lista e da aprovação.';

-- A trava do dia (o modo média): dois aprovados ao mesmo tempo no mesmo dia se
-- enfileiram — o segundo confere a ocupação depois que o primeiro gravou.
create or replace function plt_privado.fn_vagas_travar_dia(p_dia date)
returns void
language sql
volatile
set search_path = ''
as $$ select pg_advisory_xact_lock(hashtextextended(format('plt-vaga-dia|%s', p_dia), 82)) $$;

-- O texto da saída nos avisos: a reserva sem caminhão é "o dia" (antes, o nulo
-- apagava o texto inteiro).
create or replace function plt_privado.fn_vaga_saida_texto(p_dia date, p_caminhao_id bigint, p_rota integer)
returns text
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select case when p_caminhao_id is null
              then to_char(p_dia, 'DD/MM') || ' · o dia (caminhão a definir)'
              else to_char(p_dia, 'DD/MM') || ' · ' || coalesce((select c.nome from public.plt_caminhoes c where c.id = p_caminhao_id), 'caminhão')
                   || ' · Saída ' || coalesce(p_rota::text, '?') end
$$;

revoke all on function plt_privado.fn_vagas_modo_media(), plt_privado.fn_moveis_pedido(bigint),
  plt_privado.fn_vaga_qtd_moveis(jsonb), plt_privado.fn_moveis_texto(numeric), plt_privado.fn_vagas_media(),
  plt_privado.fn_vagas_dias_media(date, date, bigint), plt_privado.fn_vagas_travar_dia(date),
  plt_privado.fn_vaga_saida_texto(date, bigint, integer) from public, anon, authenticated;

-- ------------------------------------- 3 · as portas recriadas da versão viva

create or replace function public.plt_fn_vendedor_painel(p_vendedor uuid default null, p_de date default null, p_dias integer default 21)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_q      record;
  v_hoje   date := (now() at time zone 'America/Fortaleza')::date;
  v_de     date;
  v_ate    date;
  v_dias   jsonb;
  v_vend   jsonb := '[]'::jsonb;
  v_visivel boolean;
  v_m      record;
begin
  -- a pergunta ao motor também aqui, na porta (a matriz das permissões prova na porta pública)
  if not plt_privado.fn_pode_alguma(array['comercial.painel_vendedor.ver', 'comercial.painel_vendedor.ver_todos']) then
    raise exception 'Você não tem a permissão de ver o painel do vendedor.' using errcode = 'insufficient_privilege';
  end if;
  select * into v_q from plt_privado.fn_vagas_quem(p_vendedor);
  v_de := greatest(coalesce(p_de, v_hoje), v_hoje);
  v_ate := v_de + least(greatest(coalesce(p_dias, 21), 1), 42) - 1;

  if v_q.ver_todos then
    select coalesce(jsonb_agg(jsonb_build_object('id', u.id, 'nome', u.nome) order by u.nome), '[]'::jsonb)
      into v_vend
      from public.plt_usuarios u
     where u.ativo and u.vendedor_tiny_id is not null;
  end if;

  -- SESSAO-82d · O MODO MÉDIA: nenhum caminhão liberado → o limite do dia é a média de
  -- móveis que saiu (segunda a sexta / sábado), a ocupação em móveis, segunda a sábado
  if plt_privado.fn_vagas_modo_media() then
    select * into v_m from plt_privado.fn_vagas_media();
    select coalesce(jsonb_agg(jsonb_build_object(
             'dia', x.dia, 'saidas', 1, 'abertas', case when x.fechado is null and x.limite > 0 then 1 else 0 end,
             'fechado', x.fechado is not null or x.limite <= 0,
             'motivo', case when x.fechado is not null then x.fechado
                            when x.limite <= 0 then 'Sem entregas nos últimos 60 dias para tirar a média deste dia' end,
             'capacidade', x.limite,
             'na_rota', x.na_rota, 'reservado', x.reservado, 'previsto', x.previsto, 'previstos', x.previstos,
             'ocupado', x.na_rota + x.reservado + x.previsto,
             'livre', greatest(x.limite - x.na_rota - x.reservado - x.previsto, 0),
             'rotulo', case when x.fechado is not null or x.limite <= 0 then 'sem_saida'
                            when x.na_rota + x.reservado + x.previsto >= x.limite then 'lotado'
                            when x.na_rota + x.reservado + x.previsto >= 0.8 * x.limite then 'apertado'
                            else 'folgado' end)
           order by x.dia), '[]'::jsonb)
      into v_dias
      from plt_privado.fn_vagas_dias_media(v_de, v_ate) x;
    return jsonb_build_object(
      'hoje', v_hoje, 'de', v_de, 'ate', v_ate, 'unidade', 'moveis', 'modo', 'media',
      'media', jsonb_build_object('semana', v_m.semana, 'sabado', v_m.sabado, 'dias_semana', v_m.dias_semana,
                                  'dias_sabado', v_m.dias_sabado, 'de', v_m.de, 'ate', v_m.ate),
      'vendedor_ligado', v_q.codigo is not null, 'aberto', v_q.aberto, 'ver_todos', v_q.ver_todos,
      'vendedores', v_vend, 'algum_caminhao', false, 'dias', v_dias);
  end if;

  select exists (select 1 from public.plt_caminhoes c
                  where c.arquivado_em is null and c.visivel_vendedores and c.carga_limite is not null
                    and (coalesce(c.saidas_semana, 0) > 0 or coalesce(c.saidas_sabado, 0) > 0))
    into v_visivel;

  with saidas as (
    select * from plt_privado.fn_vagas_saidas(v_de, v_ate)
  ),
  na_rota as (
    -- o que já está programado nas saídas dos caminhões visíveis
    select pr.data_entrega as dia, sum(plt_privado.fn_carga_pedido(pc.pedido_id)) as carga
      from (select * from public.plt_programacoes where (plt_programacoes.espiao is null or plt_programacoes.espiao = plt_privado.fn_espiao_atual())) pr
      join (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) pc on pc.id = pr.card_id and pc.tipo = 'pedido'
      join public.plt_caminhoes c on c.id = pr.caminhao_id and c.visivel_vendedores and c.carga_limite is not null
     where pr.data_entrega between v_de and v_ate
       and (pc.arquivado_em is null or pc.entrega_evento_id is not null)
     group by pr.data_entrega
  ),
  reservas as (
    -- SESSAO-82b: as reservas que valem, nas saídas dos caminhões visíveis
    select r.dia, sum(case when r.pedido_id is not null then plt_privado.fn_carga_pedido(r.pedido_id) else r.carga end) as carga
      from (select * from public.plt_vagas where (plt_vagas.espiao is null or plt_vagas.espiao = plt_privado.fn_espiao_atual())) r
      join public.plt_caminhoes c on c.id = r.caminhao_id and c.visivel_vendedores and c.carga_limite is not null
     where r.estado = 'aprovada' and r.dia between v_de and v_ate
       and plt_privado.fn_vaga_ativa(r.estado, r.dia, r.pedido_id, r.validade_ate)
     group by r.dia
  ),
  previstos as (
    -- os vivos sem programação naquele dia, fora da retirada (a regra da SESSAO-79)
    select x.dia, sum(plt_privado.fn_carga_pedido(x.pedido_id)) as carga, count(*)::int as n
      from (select v.pedido_id, plt_privado.fn_data_entrega(v.pedido_id, v.data_prevista) as dia
              from plt_privado.vw_pedidos_para_rota v
              join public.pedidos p on p.id = v.pedido_id
             where v.programacao_data is null
               -- SESSAO-82b: o pedido ligado a uma reserva que vale sai dos previstos (conta na saída reservada)
               and not exists (select 1 from (select * from public.plt_vagas where (plt_vagas.espiao is null or plt_vagas.espiao = plt_privado.fn_espiao_atual())) rv
                                where rv.pedido_id = v.pedido_id and rv.estado = 'aprovada'
                                  and plt_privado.fn_vaga_ativa(rv.estado, rv.dia, rv.pedido_id, rv.validade_ate))
               and not plt_privado.fn_eh_retirada(p.raw ->> 'nome_transportador')) x
     where x.dia between v_de and v_ate
     group by x.dia
  ),
  dias as (
    select s.dia,
           count(*)::int as saidas,
           count(*) filter (where s.fechada is null)::int as abertas,
           coalesce(sum(s.limite) filter (where s.fechada is null), 0) as capacidade,
           (array_agg(s.fechada order by s.caminhao_nome, s.rota) filter (where s.fechada is not null))[1] as motivo
      from saidas s
     group by s.dia
  )
  select coalesce(jsonb_agg(jsonb_build_object(
           'dia', d.dia, 'saidas', d.saidas, 'abertas', d.abertas,
           'fechado', d.abertas = 0, 'motivo', case when d.abertas = 0 then d.motivo end,
           'capacidade', d.capacidade,
           'na_rota', coalesce(nr.carga, 0), 'reservado', coalesce(rs.carga, 0), 'previsto', coalesce(pv.carga, 0),
           'previstos', coalesce(pv.n, 0),
           'livre', greatest(d.capacidade - coalesce(nr.carga, 0) - coalesce(rs.carga, 0) - coalesce(pv.carga, 0), 0),
           'rotulo', case when d.abertas = 0 then 'sem_saida'
                          when coalesce(nr.carga, 0) + coalesce(rs.carga, 0) + coalesce(pv.carga, 0) >= d.capacidade then 'lotado'
                          when coalesce(nr.carga, 0) + coalesce(rs.carga, 0) + coalesce(pv.carga, 0) >= 0.8 * d.capacidade then 'apertado'
                          else 'folgado' end)
         order by d.dia), '[]'::jsonb)
    into v_dias
    from dias d
    left join na_rota nr on nr.dia = d.dia
    left join reservas rs on rs.dia = d.dia
    left join previstos pv on pv.dia = d.dia;

  return jsonb_build_object(
    'hoje', v_hoje, 'de', v_de, 'ate', v_ate, 'unidade', plt_privado.fn_carga_unidade(), 'modo', 'configurado',
    'vendedor_ligado', v_q.codigo is not null, 'aberto', v_q.aberto, 'ver_todos', v_q.ver_todos,
    'vendedores', v_vend, 'algum_caminhao', v_visivel, 'dias', v_dias);
end;
$$;

create or replace function public.plt_fn_vendedor_dia(p_dia date, p_vendedor uuid default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_q       record;
  v_saidas  jsonb;
  v_prev    jsonb;
  v_quem    uuid;
  -- SESSAO-82d: o modo média (o dia inteiro, em móveis, com as rotas já programadas em qualquer caminhão)
  v_media   boolean := plt_privado.fn_vagas_modo_media();
  v_dm      record;
  v_res     jsonb := '[]'::jsonb;
  v_agu     integer := 0;
  v_lim     integer;
  v_fech    text;
  v_nr      numeric := 0;
  v_rs      numeric := 0;
  v_pv      numeric := 0;
begin
  -- a pergunta ao motor também aqui, na porta (a matriz das permissões prova na porta pública)
  if not plt_privado.fn_pode_alguma(array['comercial.painel_vendedor.ver', 'comercial.painel_vendedor.ver_todos']) then
    raise exception 'Você não tem a permissão de ver o painel do vendedor.' using errcode = 'insufficient_privilege';
  end if;
  select * into v_q from plt_privado.fn_vagas_quem(p_vendedor);
  if p_dia is null then
    raise exception 'Escolha o dia.' using errcode = 'check_violation';
  end if;

  -- SESSAO-82b: de quem é a reserva "dele" (o próprio, ou o vendedor escolhido no seletor)
  v_quem := coalesce(p_vendedor, v_q.eu);
  select coalesce(jsonb_agg(jsonb_build_object(
           'caminhao_id', s.caminhao_id, 'caminhao_nome', s.caminhao_nome, 'rota', s.rota,
           'sai_as', to_char(rs.sai_as, 'HH24:MI'), 'fechada', s.fechada is not null, 'motivo', s.fechada,
           'limite', s.limite,
           -- SESSAO-82b: o ocupado = o programado + as reservas que valem; "aguardando" não segura vaga
           'ocupado', coalesce(par.carga, 0) + coalesce(res.carga, 0),
           'na_rota', coalesce(par.carga, 0), 'reservado', coalesce(res.carga, 0),
           'aguardando', coalesce(agu.n, 0),
           'reservas', coalesce(res.lista, '[]'::jsonb),
           'paradas', coalesce(par.lista, '[]'::jsonb))
         order by s.caminhao_nome, s.caminhao_id, s.rota), '[]'::jsonb)
    into v_saidas
    from (select x.dia, x.caminhao_id, x.caminhao_nome, x.rota, x.limite, x.fechada
            from plt_privado.fn_vagas_saidas(p_dia, p_dia) x
           where not v_media
          union all
          -- SESSAO-82d: no modo média, as rotas JÁ PROGRAMADAS no dia, em qualquer caminhão (sem limite por saída)
          select distinct p_dia, pr.caminhao_id, cm.nome, pr.rota::int, null::numeric, null::text
            from (select * from public.plt_programacoes where (plt_programacoes.espiao is null or plt_programacoes.espiao = plt_privado.fn_espiao_atual())) pr
            join (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) pc
              on pc.id = pr.card_id and pc.tipo = 'pedido'
            join public.plt_caminhoes cm on cm.id = pr.caminhao_id
           where v_media and pr.data_entrega = p_dia and pr.rota is not null
             and (pc.arquivado_em is null or pc.entrega_evento_id is not null)) s
    left join public.plt_rotas_saida rs on rs.data_entrega = s.dia and rs.caminhao_id = s.caminhao_id and rs.rota = s.rota
    left join lateral (
      select sum(k.cg) as carga,
             jsonb_agg(
               case
                 when pa.tipo = 'outra' then jsonb_build_object('posicao', pa.posicao, 'tipo', 'outra')
                 -- O ANONIMATO: o pedido de outro vendedor (ou sem vendedor) sai só com isto
                 -- (o pedido sem vendedor — a fábrica, o 0 do Tiny — nunca é de ninguém: coalesce)
                 when not (v_q.aberto or coalesce(pa.vendedor = v_q.codigo, false)) then
                   jsonb_build_object('posicao', pa.posicao, 'tipo', 'pedido', 'seu', false,
                                      'bairro', pa.bairro, 'cidade', pa.cidade, 'volumes', k.cg,
                                      'estado', pp.estado)
                 else
                   jsonb_build_object('posicao', pa.posicao, 'tipo', 'pedido',
                                      'seu', coalesce(pa.vendedor = v_q.codigo, false),
                                      'bairro', pa.bairro, 'cidade', pa.cidade, 'volumes', k.cg,
                                      'estado', pp.estado, 'numero', p.numero,
                                      'cliente', coalesce(c.nome, ''), 'valor', p.total_pedido,
                                      'endereco', concat_ws(', ', ee.endereco, nullif(ee.numero, ''), nullif(ee.complemento, '')),
                                      'latitude', pa.latitude, 'longitude', pa.longitude,
                                      'moveis', coalesce((select jsonb_agg(jsonb_build_object('descricao', coalesce(nullif(btrim(v.descricao), ''), 'Item sem descrição'),
                                                                                             'quantidade', v.unidades) order by v.seq)
                                                            from plt_privado.vw_itens_producao v
                                                           where v.pedido_id = p.id and not v.eh_frete and v.unidades > 0), '[]'::jsonb))
               end order by pa.posicao) as lista
        from plt_privado.fn_vagas_paradas(s.dia, s.caminhao_id, s.rota) pa
        -- SESSAO-82d: no modo média, a carga de cada parada é em MÓVEIS (a parada avulsa conta 0)
        cross join lateral (select case when v_media then plt_privado.fn_moveis_pedido(pa.pedido_id) else pa.carga end as cg) k
        left join public.pedidos p on p.id = pa.pedido_id
        left join public.clientes c on c.id = p.cliente_id
        left join plt_privado.vw_endereco_entrega ee on ee.pedido_id = pa.pedido_id
        left join plt_privado.vw_pedido_prontidao pp on pp.card_id = pa.card_id
    ) par on true
    -- SESSAO-82b: as reservas da saída — de outro vendedor, só bairro, cidade e volumes (montado aqui)
    left join lateral (
      select sum(r.carga) as carga,
             jsonb_agg(case
                         when v_q.aberto or vg.vendedor_id = v_quem then
                           jsonb_build_object('tipo', 'reserva', 'seu', vg.vendedor_id = v_quem, 'id', vg.id,
                                              'bairro', r.bairro, 'cidade', r.cidade, 'volumes', r.carga,
                                              'cliente', coalesce(vg.cliente_nome, ''), 'valor', vg.valor, 'endereco', vg.endereco,
                                              'moveis', vg.moveis, 'validade_ate', case when vg.pedido_id is null then vg.validade_ate end,
                                              'numero', (select p.numero from public.pedidos p where p.id = vg.pedido_id))
                         else jsonb_build_object('tipo', 'reserva', 'seu', false, 'bairro', r.bairro, 'cidade', r.cidade, 'volumes', r.carga)
                       end order by r.id) as lista
        from plt_privado.fn_vagas_reservas(s.dia, s.caminhao_id, s.rota) r
        join (select * from public.plt_vagas where (plt_vagas.espiao is null or plt_vagas.espiao = plt_privado.fn_espiao_atual())) vg on vg.id = r.id
       -- SESSAO-82d: no modo média as reservas são do DIA (abaixo), não da saída
       where not v_media
    ) res on true
    -- SESSAO-82b: "N pedidos de vaga aguardando" (sem dizer de quem)
    left join lateral (
      select count(*)::int as n
        from (select * from public.plt_vagas where (plt_vagas.espiao is null or plt_vagas.espiao = plt_privado.fn_espiao_atual())) ag
       where ag.dia = s.dia and ag.caminhao_id = s.caminhao_id and ag.rota = s.rota and ag.estado = 'aguardando'
         and not v_media
    ) agu on true;

  -- os previstos sem caminhão naquele dia: quantidade, carga e os bairros (os do vendedor, completos)
  with base as (
    select v.pedido_id, v.card_id, p.numero, p.total_pedido, p.cliente_id, p.raw,
           -- SESSAO-82d: no modo média, em móveis
           case when v_media then plt_privado.fn_moveis_pedido(v.pedido_id) else plt_privado.fn_carga_pedido(v.pedido_id) end as carga
      from plt_privado.vw_pedidos_para_rota v
      join public.pedidos p on p.id = v.pedido_id
     where v.programacao_data is null
       and plt_privado.fn_data_entrega(v.pedido_id, v.data_prevista) = p_dia
       -- SESSAO-82b: o pedido ligado a uma reserva que vale sai dos previstos (conta na saída reservada)
       and not exists (select 1 from (select * from public.plt_vagas where (plt_vagas.espiao is null or plt_vagas.espiao = plt_privado.fn_espiao_atual())) rv
                        where rv.pedido_id = v.pedido_id and rv.estado = 'aprovada'
                          and plt_privado.fn_vaga_ativa(rv.estado, rv.dia, rv.pedido_id, rv.validade_ate))
       and not plt_privado.fn_eh_retirada(p.raw ->> 'nome_transportador')
  ),
  marcados as (
    select b.*, ee.bairro, ee.cidade,
           (v_q.aberto or coalesce(plt_privado.fn_vendedor_do_pedido(b.raw) = v_q.codigo, false)) as ve_tudo,
           coalesce(plt_privado.fn_vendedor_do_pedido(b.raw) = v_q.codigo, false) as seu
      from base b
      left join plt_privado.vw_endereco_entrega ee on ee.pedido_id = b.pedido_id
  )
  select jsonb_build_object(
           'quantidade', (select count(*) from marcados),
           'volumes', (select coalesce(sum(carga), 0) from marcados),
           'bairros', coalesce((select jsonb_agg(jsonb_build_object('bairro', x.bairro, 'cidade', x.cidade, 'pedidos', x.n, 'volumes', x.carga)
                                                 order by x.n desc, x.bairro)
                                  from (select m.bairro, m.cidade, count(*)::int as n, sum(m.carga) as carga
                                          from marcados m where not m.ve_tudo group by m.bairro, m.cidade) x), '[]'::jsonb),
           'meus', coalesce((select jsonb_agg(jsonb_build_object('numero', m.numero, 'seu', m.seu, 'cliente', coalesce(c.nome, ''),
                                                                'valor', m.total_pedido, 'bairro', m.bairro, 'cidade', m.cidade,
                                                                'volumes', m.carga) order by m.numero)
                               from marcados m left join public.clientes c on c.id = m.cliente_id
                              where m.ve_tudo), '[]'::jsonb))
    into v_prev;

  if v_media then
    -- SESSAO-82d: o dia inteiro — o limite (a média), "X de Y móveis no dia", as reservas do dia
    -- (de outro vendedor, só bairro, cidade e móveis) e os pedidos de vaga aguardando (sem dizer de quem)
    -- a mesma conta de fn_vagas_dias_media, montada do que esta porta já leu (os previstos e as
    -- rotas não são lidos duas vezes — o orçamento de 50 ms): na rota = a soma das rotas do dia,
    -- previsto = a soma dos previstos, reservado = a soma das reservas abaixo
    select * into v_dm from plt_privado.fn_vagas_media();
    v_lim := case extract(isodow from p_dia)::int when 7 then null when 6 then v_dm.sabado else v_dm.semana end;
    select (array_agg(f.motivo order by f.id))[1] into v_fech
      from public.plt_saidas_fechadas f
     where f.dia = p_dia and f.reaberta_em is null and f.caminhao_id is null and f.rota is null;
    select coalesce(sum((s ->> 'ocupado')::numeric), 0) into v_nr from jsonb_array_elements(v_saidas) s;
    v_pv := coalesce((v_prev ->> 'volumes')::numeric, 0);
    select coalesce(sum(k.n), 0) into v_rs
      from (select * from public.plt_vagas where (plt_vagas.espiao is null or plt_vagas.espiao = plt_privado.fn_espiao_atual())) vg
     cross join lateral (select case when vg.pedido_id is not null then plt_privado.fn_moveis_pedido(vg.pedido_id)
                                     else plt_privado.fn_vaga_qtd_moveis(vg.moveis) end as n) k
     where vg.dia = p_dia and vg.estado = 'aprovada'
       and plt_privado.fn_vaga_ativa(vg.estado, vg.dia, vg.pedido_id, vg.validade_ate);
    select coalesce(jsonb_agg(case
                                when v_q.aberto or vg.vendedor_id = v_quem then
                                  jsonb_build_object('tipo', 'reserva', 'seu', vg.vendedor_id = v_quem, 'id', vg.id,
                                                     'bairro', vg.bairro, 'cidade', vg.cidade, 'volumes', k.n,
                                                     'cliente', coalesce(vg.cliente_nome, ''), 'valor', vg.valor, 'endereco', vg.endereco,
                                                     'moveis', vg.moveis, 'validade_ate', case when vg.pedido_id is null then vg.validade_ate end,
                                                     'numero', (select p.numero from public.pedidos p where p.id = vg.pedido_id))
                                else jsonb_build_object('tipo', 'reserva', 'seu', false, 'bairro', vg.bairro, 'cidade', vg.cidade, 'volumes', k.n)
                              end order by vg.id), '[]'::jsonb)
      into v_res
      from (select * from public.plt_vagas where (plt_vagas.espiao is null or plt_vagas.espiao = plt_privado.fn_espiao_atual())) vg
     cross join lateral (select case when vg.pedido_id is not null then plt_privado.fn_moveis_pedido(vg.pedido_id)
                                     else plt_privado.fn_vaga_qtd_moveis(vg.moveis) end as n) k
     where vg.dia = p_dia and vg.estado = 'aprovada'
       and plt_privado.fn_vaga_ativa(vg.estado, vg.dia, vg.pedido_id, vg.validade_ate);
    select count(*)::int into v_agu
      from (select * from public.plt_vagas where (plt_vagas.espiao is null or plt_vagas.espiao = plt_privado.fn_espiao_atual())) ag
     where ag.dia = p_dia and ag.estado = 'aguardando';
    return jsonb_build_object('dia', p_dia, 'unidade', 'moveis', 'modo', 'media',
                              'vendedor_ligado', v_q.codigo is not null, 'aberto', v_q.aberto,
                              'limite', coalesce(v_lim, 0),
                              'fechado', v_lim is null or v_fech is not null or coalesce(v_lim, 0) <= 0,
                              'motivo', case when v_lim is null then 'Domingo não tem saída'
                                             when v_fech is not null then v_fech
                                             when coalesce(v_lim, 0) <= 0 then 'Sem entregas nos últimos 60 dias para tirar a média deste dia' end,
                              'na_rota', v_nr, 'reservado', v_rs, 'previsto', v_pv,
                              'ocupado', v_nr + v_rs + v_pv,
                              'reservas', v_res, 'aguardando', v_agu,
                              'saidas', v_saidas, 'previstos', v_prev);
  end if;

  return jsonb_build_object('dia', p_dia, 'unidade', plt_privado.fn_carga_unidade(), 'modo', 'configurado',
                            'vendedor_ligado', v_q.codigo is not null, 'aberto', v_q.aberto,
                            'saidas', v_saidas, 'previstos', v_prev);
end;
$$;

create or replace function public.plt_fn_vendedor_simular(p_latitude double precision, p_longitude double precision,
                                                         p_carga numeric, p_dia date default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_q     record;
  v_hoje  date := (now() at time zone 'America/Fortaleza')::date;
  v_r     record;
  v_e     record;
  v_ocup  numeric;
  v_ops   jsonb := '[]'::jsonb;
  v_n     integer := 0;
  v_ba    text;
  v_bd    text;
  v_melhor integer;
  v_menor numeric;
  i       integer;
  v_s     record;
  v_bcam  bigint;
  v_bnome text;
  v_brota integer;
  v_bpos  integer;
  v_bant  integer;
  v_bdep  integer;
begin
  select * into v_q from plt_privado.fn_vagas_quem(null);
  if p_latitude is null or p_longitude is null or abs(p_latitude) > 90 or abs(p_longitude) > 180 then
    raise exception 'Marque o endereço do cliente no mapa para simular.' using errcode = 'check_violation';
  end if;
  if p_carga is null or p_carga <= 0 or p_carga > 1000 then
    raise exception 'Escolha os móveis (a quantidade de volumes tem que ser maior que zero).' using errcode = 'check_violation';
  end if;
  if p_dia is not null and p_dia < v_hoje then
    raise exception 'Escolha um dia de hoje em diante.' using errcode = 'check_violation';
  end if;

  -- SESSAO-82d · O MODO MÉDIA: a resposta é PELO DIA ("cabe no dia" ou "passa da média do
  -- dia em N móveis"; p_carga = os MÓVEIS). Se o dia já tem rota programada, a melhor rota
  -- existente (a posição e os km a mais, como antes); sem rota, só o cabe ou não cabe.
  -- "Melhores datas": os próximos dias com folga (até 5).
  if plt_privado.fn_vagas_modo_media() then
    for v_r in
      select x.* from plt_privado.fn_vagas_dias_media(coalesce(p_dia, v_hoje + 1), coalesce(p_dia, v_hoje + 42)) x
       where x.fechado is null and x.limite > 0
       order by x.dia
    loop
      v_ocup := v_r.na_rota + v_r.reservado + v_r.previsto;
      continue when p_dia is null and v_ocup + p_carga > v_r.limite;
      -- a melhor rota já programada no dia (o menor acréscimo em linha reta)
      v_bcam := null; v_bnome := null; v_brota := null; v_bpos := null; v_bant := null; v_bdep := null;
      v_menor := null; v_ba := null; v_bd := null;
      for v_s in
        select distinct pr.caminhao_id, cm.nome as caminhao_nome, pr.rota::int as rota
          from (select * from public.plt_programacoes where (plt_programacoes.espiao is null or plt_programacoes.espiao = plt_privado.fn_espiao_atual())) pr
          join (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) pc
            on pc.id = pr.card_id and pc.tipo = 'pedido'
          join public.plt_caminhoes cm on cm.id = pr.caminhao_id
         where pr.data_entrega = v_r.dia and pr.rota is not null
           and (pc.arquivado_em is null or pc.entrega_evento_id is not null)
         order by cm.nome, pr.caminhao_id, pr.rota::int
      loop
        select * into v_e from plt_privado.fn_vagas_encaixe(v_r.dia, v_s.caminhao_id, v_s.rota, p_latitude, p_longitude);
        if v_menor is null or v_e.km_reta < v_menor then
          v_menor := v_e.km_reta; v_bcam := v_s.caminhao_id; v_bnome := v_s.caminhao_nome; v_brota := v_s.rota;
          v_bpos := v_e.posicao; v_bant := v_e.antes; v_bdep := v_e.depois;
        end if;
      end loop;
      if v_bcam is not null then
        select p.bairro into v_ba from plt_privado.fn_vagas_paradas(v_r.dia, v_bcam, v_brota) p where p.posicao = v_bant;
        select p.bairro into v_bd from plt_privado.fn_vagas_paradas(v_r.dia, v_bcam, v_brota) p where p.posicao = v_bdep;
      end if;
      v_ops := v_ops || jsonb_build_array(jsonb_build_object(
        'modo', 'media', 'dia', v_r.dia, 'limite', v_r.limite, 'ocupado', v_ocup, 'depois', v_ocup + p_carga,
        'cabe', v_ocup + p_carga <= v_r.limite, 'passa_em', greatest(v_ocup + p_carga - v_r.limite, 0),
        'aguardando', (select count(*) from (select * from public.plt_vagas where (plt_vagas.espiao is null or plt_vagas.espiao = plt_privado.fn_espiao_atual())) ag
                        where ag.dia = v_r.dia and ag.estado = 'aguardando'),
        'caminhao_id', v_bcam, 'caminhao_nome', v_bnome, 'rota', v_brota,
        'posicao', v_bpos,
        'entre', case when v_bcam is null then null
                      else jsonb_build_array(case when v_bant is null then 'a fábrica' else coalesce(v_ba, 'outra parada') end,
                                             case when v_bdep is null then 'a volta à fábrica' else coalesce(v_bd, 'outra parada') end) end,
        'km_reta', v_menor));
      v_n := v_n + 1;
      exit when p_dia is null and v_n >= 5;
    end loop;
    -- a melhor: o primeiro dia em que cabe (o mais cedo)
    for i in 0 .. jsonb_array_length(v_ops) - 1 loop
      if (v_ops -> i ->> 'cabe')::boolean then
        v_ops := jsonb_set(v_ops, array[i::text, 'melhor'], 'true'::jsonb);
        exit;
      end if;
    end loop;
    return jsonb_build_object('unidade', 'moveis', 'modo', 'media', 'dia', p_dia, 'carga', p_carga, 'opcoes', v_ops);
  end if;

  for v_r in
    select s.* from plt_privado.fn_vagas_saidas(coalesce(p_dia, v_hoje + 1), coalesce(p_dia, v_hoje + 42)) s
     where s.fechada is null
     order by s.dia, s.caminhao_nome, s.caminhao_id, s.rota
  loop
    -- SESSAO-82b: o ocupado conta as reservas que valem (aguardando não segura vaga)
    v_ocup := plt_privado.fn_vagas_ocupacao(v_r.dia, v_r.caminhao_id, v_r.rota);
    -- "melhores datas": só as saídas com vaga
    continue when p_dia is null and v_ocup + p_carga > v_r.limite;
    select * into v_e from plt_privado.fn_vagas_encaixe(v_r.dia, v_r.caminhao_id, v_r.rota, p_latitude, p_longitude);
    select p.bairro into v_ba from plt_privado.fn_vagas_paradas(v_r.dia, v_r.caminhao_id, v_r.rota) p where p.posicao = v_e.antes;
    select p.bairro into v_bd from plt_privado.fn_vagas_paradas(v_r.dia, v_r.caminhao_id, v_r.rota) p where p.posicao = v_e.depois;
    v_ops := v_ops || jsonb_build_array(jsonb_build_object(
      'dia', v_r.dia, 'caminhao_id', v_r.caminhao_id, 'caminhao_nome', v_r.caminhao_nome, 'rota', v_r.rota,
      'limite', v_r.limite, 'ocupado', v_ocup,
      'aguardando', (select count(*) from (select * from public.plt_vagas where (plt_vagas.espiao is null or plt_vagas.espiao = plt_privado.fn_espiao_atual())) ag
                      where ag.dia = v_r.dia and ag.caminhao_id = v_r.caminhao_id and ag.rota = v_r.rota and ag.estado = 'aguardando'), 'depois', v_ocup + p_carga,
      'cabe', v_ocup + p_carga <= v_r.limite, 'passa_em', greatest(v_ocup + p_carga - v_r.limite, 0),
      'posicao', v_e.posicao,
      -- os bairros vizinhos (de qualquer vendedor: bairro e cidade são o que todos veem);
      -- sem parada antes ou depois, a fábrica
      'entre', jsonb_build_array(case when v_e.antes is null then 'a fábrica' else coalesce(v_ba, 'outra parada') end,
                                 case when v_e.depois is null then 'a volta à fábrica' else coalesce(v_bd, 'outra parada') end),
      'km_reta', v_e.km_reta));
    v_n := v_n + 1;
    exit when p_dia is null and v_n >= 5;
    exit when v_n >= 40;
  end loop;

  -- a melhor: a que cabe com o menor acréscimo (no empate, a mais cedo)
  v_menor := null;
  for i in 0 .. jsonb_array_length(v_ops) - 1 loop
    if (v_ops -> i ->> 'cabe')::boolean and (v_menor is null or (v_ops -> i ->> 'km_reta')::numeric < v_menor) then
      v_menor := (v_ops -> i ->> 'km_reta')::numeric;
      v_melhor := i;
    end if;
  end loop;
  if v_melhor is not null then
    v_ops := jsonb_set(v_ops, array[v_melhor::text, 'melhor'], 'true'::jsonb);
  end if;

  return jsonb_build_object('unidade', plt_privado.fn_carga_unidade(), 'modo', 'configurado', 'dia', p_dia, 'carga', p_carga, 'opcoes', v_ops);
end;
$$;

create or replace function public.plt_fn_vaga_pedir(
  p_chave uuid, p_dia date, p_caminhao_id bigint, p_rota integer,
  p_latitude double precision, p_longitude double precision, p_endereco text, p_bairro text, p_cidade text,
  p_moveis jsonb, p_valor numeric, p_cliente text default null, p_observacao text default null,
  p_km_mais numeric default null, p_min_mais integer default null, p_anterior_id bigint default null)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu     uuid := plt_privado.fn_usuario_atual();
  v_lim    numeric;
  v_m      record;
  v_e      record;
  v_ja     public.plt_vagas%rowtype;
  v_ant    public.plt_vagas%rowtype;
  v_id     bigint;
  v_ocup   numeric;
  v_nome   text;
  -- SESSAO-82d: no modo média o pedido é SÓ DO DIA (a logística escolhe o caminhão e a saída), em móveis
  v_media  boolean := plt_privado.fn_vagas_modo_media();
  v_dm     record;
  v_cam    bigint;
  v_rota   integer;
  v_pos    integer;
  v_carga  numeric;
  v_unid   text;
  v_txt    text;
begin
  if v_eu is null or not plt_privado.fn_pode('comercial.painel_vendedor.pedir_vaga') then
    raise exception 'Você não tem a permissão de pedir vaga no caminhão.' using errcode = 'insufficient_privilege';
  end if;
  if p_chave is null then
    raise exception 'Toque de novo em "Pedir esta vaga".' using errcode = 'check_violation';
  end if;
  -- o toque repetido devolve o mesmo pedido
  select * into v_ja from (select * from public.plt_vagas where (plt_vagas.espiao is null or plt_vagas.espiao = plt_privado.fn_espiao_atual())) x
   where x.vendedor_id = v_eu and x.chave = p_chave;
  if found then
    return jsonb_build_object('id', v_ja.id, 'repetido', true);
  end if;
  if p_dia is null or p_dia < (now() at time zone 'America/Fortaleza')::date then
    raise exception 'Escolha um dia de hoje em diante.' using errcode = 'check_violation';
  end if;
  if v_media then
    select * into v_dm from plt_privado.fn_vagas_dias_media(p_dia, p_dia);
    if v_dm.dia is null or v_dm.fechado is not null or coalesce(v_dm.limite, 0) <= 0 then
      raise exception 'Este dia não tem saída para os vendedores. Simule de novo.' using errcode = 'check_violation';
    end if;
    v_lim := v_dm.limite;
  else
    v_lim := plt_privado.fn_vaga_saida_limite(p_dia, p_caminhao_id, p_rota);
    if v_lim is null then
      raise exception 'Esta saída não está aberta aos vendedores. Simule de novo.' using errcode = 'check_violation';
    end if;
    v_cam := p_caminhao_id;
    v_rota := p_rota;
  end if;
  if p_latitude is null or p_longitude is null or abs(p_latitude) > 90 or abs(p_longitude) > 180 then
    raise exception 'Marque o endereço do cliente no mapa.' using errcode = 'check_violation';
  end if;
  if char_length(btrim(coalesce(p_endereco, ''))) not between 3 and 300 then
    raise exception 'Escreva o endereço do cliente.' using errcode = 'check_violation';
  end if;
  if char_length(btrim(coalesce(p_bairro, ''))) not between 2 and 120 or char_length(btrim(coalesce(p_cidade, ''))) not between 2 and 120 then
    raise exception 'Escreva o bairro e a cidade do cliente.' using errcode = 'check_violation';
  end if;
  if p_valor is null or p_valor <= 0 or p_valor >= 100000000 then
    raise exception 'Informe o valor da venda.' using errcode = 'check_violation';
  end if;
  if char_length(coalesce(p_cliente, '')) > 120 or char_length(coalesce(p_observacao, '')) > 500 then
    raise exception 'O nome do cliente vai até 120 letras e a observação até 500.' using errcode = 'check_violation';
  end if;
  select * into v_m from plt_privado.fn_vaga_moveis(p_moveis);
  if v_m.carga > 1000 then
    raise exception 'O pedido passa de 1000 volumes: confira as quantidades.' using errcode = 'check_violation';
  end if;
  if p_anterior_id is not null then
    select * into v_ant from (select * from public.plt_vagas where (plt_vagas.espiao is null or plt_vagas.espiao = plt_privado.fn_espiao_atual())) x
     where x.id = p_anterior_id and x.vendedor_id = v_eu;
    if not found or v_ant.estado <> 'recusada' then
      raise exception 'Só dá para pedir outra data de um pedido seu que foi recusado.' using errcode = 'check_violation';
    end if;
  end if;
  if v_cam is not null then
    select * into v_e from plt_privado.fn_vagas_encaixe(p_dia, v_cam, v_rota, p_latitude, p_longitude);
    v_pos := v_e.posicao;
  end if;
  v_carga := case when v_media then plt_privado.fn_vaga_qtd_moveis(v_m.moveis) else v_m.carga end;
  v_unid := case when v_media then 'moveis' else plt_privado.fn_carga_unidade() end;

  insert into public.plt_vagas (vendedor_id, chave, dia, caminhao_id, rota, posicao, moveis, carga, unidade, valor,
                                endereco, latitude, longitude, bairro, cidade, cliente_nome, observacao, km_mais, min_mais, anterior_id)
  values (v_eu, p_chave, p_dia, v_cam, v_rota, v_pos, v_m.moveis, v_carga, v_unid, round(p_valor, 2),
          btrim(p_endereco), p_latitude, p_longitude, btrim(p_bairro), btrim(p_cidade), nullif(btrim(coalesce(p_cliente, '')), ''),
          nullif(btrim(coalesce(p_observacao, '')), ''),
          case when p_km_mais between 0 and 1000 then round(p_km_mais, 1) end,
          case when p_min_mais between 0 and 1440 then p_min_mais end, p_anterior_id)
  returning id into v_id;
  insert into public.plt_vagas_fatos (vaga_id, tipo, usuario_id, dados)
  values (v_id, 'pedida', v_eu, jsonb_build_object('dia', p_dia, 'caminhao_id', v_cam, 'rota', v_rota,
                                                    'carga', v_carga, 'unidade', v_unid, 'anterior_id', p_anterior_id));
  insert into public.plt_logs_atividade (usuario_id, acao, rota, contexto)
  values (v_eu, 'vaga_pedida', '/comercial/painel-do-vendedor',
          jsonb_build_object('vaga_id', v_id, 'dia', p_dia, 'caminhao_id', v_cam, 'rota', v_rota, 'carga', v_carga, 'unidade', v_unid));

  if v_media then
    v_ocup := v_dm.na_rota + v_dm.reservado + v_dm.previsto;
    v_txt := plt_privado.fn_moveis_texto(v_carga) || ' · ' || btrim(p_bairro) || ', ' || btrim(p_cidade)
      || case when v_ocup + v_carga > v_lim then ' · passa da média do dia em ' || plt_privado.fn_moveis_texto(v_ocup + v_carga - v_lim) else '' end;
  else
    v_ocup := plt_privado.fn_vagas_ocupacao(p_dia, p_caminhao_id, p_rota);
    v_txt := plt_privado.fn_carga_unidade_texto(v_carga) || ' · ' || btrim(p_bairro) || ', ' || btrim(p_cidade)
      || case when v_ocup + v_carga > v_lim then ' · passa do limite em ' || plt_privado.fn_carga_unidade_texto(v_ocup + v_carga - v_lim) else '' end;
  end if;
  select u.nome into v_nome from public.plt_usuarios u where u.id = v_eu;
  -- o aviso a quem responde (de dentro de um teste, a marca do teste — só o teste vê)
  perform plt_privado.fn_avisar_publico(
    'vaga_pedido', 'vagas_logistica', null, null,
    'Pedido de vaga de ' || coalesce(v_nome, 'um vendedor'),
    plt_privado.fn_vaga_saida_texto(p_dia, v_cam, v_rota) || ' · ' || v_txt);
  return jsonb_build_object('id', v_id, 'repetido', false, 'passa_em', greatest(v_ocup + v_carga - v_lim, 0));
end;
$$;

create or replace function public.plt_fn_vaga_aceitar_sugestao(p_id bigint, p_indice integer, p_chave uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu   uuid := plt_privado.fn_usuario_atual();
  v_v    public.plt_vagas%rowtype;
  v_s    jsonb;
  v_dia  date;
  v_cam  bigint;
  v_rota integer;
  v_lim  numeric;
  v_ocup numeric;
  v_e    record;
  v_id   bigint;
  v_ja   bigint;
  v_val  timestamptz;
  v_dm   record;
  v_n    numeric;
begin
  if v_eu is null or not plt_privado.fn_pode('comercial.painel_vendedor.pedir_vaga') then
    raise exception 'Você não tem a permissão de pedir vaga no caminhão.' using errcode = 'insufficient_privilege';
  end if;
  select x.id into v_ja from (select * from public.plt_vagas where (plt_vagas.espiao is null or plt_vagas.espiao = plt_privado.fn_espiao_atual())) x
   where x.vendedor_id = v_eu and x.chave = p_chave;
  if v_ja is not null then
    return jsonb_build_object('id', v_ja, 'repetido', true);
  end if;
  select * into v_v from (select * from public.plt_vagas where (plt_vagas.espiao is null or plt_vagas.espiao = plt_privado.fn_espiao_atual())) x
   where x.id = p_id and x.vendedor_id = v_eu;
  if not found or v_v.estado <> 'recusada' then
    raise exception 'Só dá para aceitar a data sugerida de um pedido seu que foi recusado.' using errcode = 'check_violation';
  end if;
  -- uma data aceita por recusa (o pedido novo que nasceu dela ainda vale: não dobra)
  if exists (select 1 from (select * from public.plt_vagas where (plt_vagas.espiao is null or plt_vagas.espiao = plt_privado.fn_espiao_atual())) x
              where x.anterior_id = p_id and x.estado <> 'cancelada') then
    raise exception 'Você já aceitou uma data (ou pediu outra) para este pedido: veja o pedido novo.' using errcode = 'check_violation';
  end if;
  v_s := v_v.sugestoes -> p_indice;
  if v_s is null or p_chave is null then
    raise exception 'Escolha uma das datas sugeridas.' using errcode = 'check_violation';
  end if;
  v_dia := (v_s ->> 'dia')::date; v_cam := (v_s ->> 'caminhao_id')::bigint; v_rota := (v_s ->> 'rota')::int;
  if v_dia < (now() at time zone 'America/Fortaleza')::date then
    raise exception 'Esta data já passou. Peça outra data.' using errcode = 'check_violation';
  end if;

  -- SESSAO-82d · a sugestão SÓ DO DIA (o modo média): a trava e a conta são do dia, em móveis
  if v_cam is null then
    if not plt_privado.fn_vagas_modo_media() then
      raise exception 'Esta data não está mais aberta aos vendedores. Peça outra data.' using errcode = 'check_violation';
    end if;
    perform plt_privado.fn_vagas_travar_dia(v_dia);
    select * into v_dm from plt_privado.fn_vagas_dias_media(v_dia, v_dia);
    if v_dm.dia is null or v_dm.fechado is not null or coalesce(v_dm.limite, 0) <= 0 then
      raise exception 'Esta data não está mais aberta aos vendedores. Peça outra data.' using errcode = 'check_violation';
    end if;
    v_lim := v_dm.limite;
    v_ocup := v_dm.na_rota + v_dm.reservado + v_dm.previsto;
    v_n := plt_privado.fn_vaga_qtd_moveis(v_v.moveis);
    insert into public.plt_vagas (vendedor_id, chave, dia, caminhao_id, rota, posicao, moveis, carga, unidade, valor,
                                  endereco, latitude, longitude, bairro, cidade, cliente_nome, observacao, anterior_id)
    values (v_eu, p_chave, v_dia, null, null, null, v_v.moveis, v_n, 'moveis', v_v.valor,
            v_v.endereco, v_v.latitude, v_v.longitude, v_v.bairro, v_v.cidade, v_v.cliente_nome, v_v.observacao, v_v.id)
    returning id into v_id;
    insert into public.plt_vagas_fatos (vaga_id, tipo, usuario_id, dados)
    values (v_id, 'pedida', v_eu, jsonb_build_object('dia', v_dia, 'carga', v_n, 'unidade', 'moveis',
                                                      'anterior_id', v_v.id, 'sugestao_aceita', p_indice));
    insert into public.plt_logs_atividade (usuario_id, acao, rota, contexto)
    values (v_eu, 'vaga_sugestao_aceita', '/comercial/painel-do-vendedor',
            jsonb_build_object('vaga_id', v_id, 'anterior_id', v_v.id, 'dia', v_dia));
    if v_ocup + v_n <= v_lim then
      v_val := now() + make_interval(hours => plt_privado.fn_vaga_validade_horas());
      insert into public.plt_vagas_fatos (vaga_id, tipo, usuario_id, dados)
      values (v_id, 'aprovada', v_eu, jsonb_build_object('dia', v_dia, 'validade_ate', v_val, 'origem', 'sugestao_aceita', 'modo', 'media'));
      return jsonb_build_object('id', v_id, 'repetido', false, 'estado', 'aprovada', 'validade_ate', v_val);
    end if;
    perform plt_privado.fn_avisar_publico(
      'vaga_pedido', 'vagas_logistica', null, null,
      'Pedido de vaga de ' || coalesce((select u.nome from public.plt_usuarios u where u.id = v_eu), 'um vendedor'),
      plt_privado.fn_vaga_saida_texto(v_dia, null, null) || ' · ' || plt_privado.fn_moveis_texto(v_n)
        || ' · a data sugerida não cabe mais: passa da média do dia em ' || plt_privado.fn_moveis_texto(v_ocup + v_n - v_lim));
    return jsonb_build_object('id', v_id, 'repetido', false, 'estado', 'aguardando', 'passa_em', v_ocup + v_n - v_lim);
  end if;

  v_lim := plt_privado.fn_vaga_saida_limite(v_dia, v_cam, v_rota);
  if v_lim is null then
    raise exception 'Esta saída não está mais aberta aos vendedores. Peça outra data.' using errcode = 'check_violation';
  end if;
  -- a trava da saída: quem aprova ao mesmo tempo espera
  perform plt_privado.fn_vagas_travar_saida(v_dia, v_cam, v_rota);
  v_ocup := plt_privado.fn_vagas_ocupacao(v_dia, v_cam, v_rota);
  select * into v_e from plt_privado.fn_vagas_encaixe(v_dia, v_cam, v_rota, v_v.latitude, v_v.longitude);
  insert into public.plt_vagas (vendedor_id, chave, dia, caminhao_id, rota, posicao, moveis, carga, unidade, valor,
                                endereco, latitude, longitude, bairro, cidade, cliente_nome, observacao, anterior_id)
  values (v_eu, p_chave, v_dia, v_cam, v_rota, v_e.posicao, v_v.moveis, v_v.carga, v_v.unidade, v_v.valor,
          v_v.endereco, v_v.latitude, v_v.longitude, v_v.bairro, v_v.cidade, v_v.cliente_nome, v_v.observacao, v_v.id)
  returning id into v_id;
  insert into public.plt_vagas_fatos (vaga_id, tipo, usuario_id, dados)
  values (v_id, 'pedida', v_eu, jsonb_build_object('dia', v_dia, 'caminhao_id', v_cam, 'rota', v_rota, 'carga', v_v.carga,
                                                    'anterior_id', v_v.id, 'sugestao_aceita', p_indice));
  insert into public.plt_logs_atividade (usuario_id, acao, rota, contexto)
  values (v_eu, 'vaga_sugestao_aceita', '/comercial/painel-do-vendedor',
          jsonb_build_object('vaga_id', v_id, 'anterior_id', v_v.id, 'dia', v_dia, 'caminhao_id', v_cam, 'rota', v_rota));
  if v_ocup + v_v.carga <= v_lim then
    v_val := now() + make_interval(hours => plt_privado.fn_vaga_validade_horas());
    insert into public.plt_vagas_fatos (vaga_id, tipo, usuario_id, dados)
    values (v_id, 'aprovada', v_eu, jsonb_build_object('dia', v_dia, 'caminhao_id', v_cam, 'rota', v_rota, 'posicao', v_e.posicao,
                                                        'validade_ate', v_val, 'origem', 'sugestao_aceita'));
    return jsonb_build_object('id', v_id, 'repetido', false, 'estado', 'aprovada', 'validade_ate', v_val);
  end if;
  perform plt_privado.fn_avisar_publico(
    'vaga_pedido', 'vagas_logistica', null, null,
    'Pedido de vaga de ' || coalesce((select u.nome from public.plt_usuarios u where u.id = v_eu), 'um vendedor'),
    plt_privado.fn_vaga_saida_texto(v_dia, v_cam, v_rota) || ' · ' || plt_privado.fn_carga_unidade_texto(v_v.carga)
      || ' · a data sugerida não cabe mais: passa do limite em ' || plt_privado.fn_carga_unidade_texto(v_ocup + v_v.carga - v_lim));
  return jsonb_build_object('id', v_id, 'repetido', false, 'estado', 'aguardando', 'passa_em', v_ocup + v_v.carga - v_lim);
end;
$$;

create or replace function public.plt_fn_vagas_lista(p_filtro text default 'aguardando', p_antes_id bigint default null, p_limite integer default 20)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_lim   integer := least(greatest(coalesce(p_limite, 20), 1), 50);
  v_itens jsonb;
  v_n     integer;
  v_agu   integer;
  -- SESSAO-82d: no modo média, o limite e a ocupação são do DIA, em móveis
  v_media boolean := plt_privado.fn_vagas_modo_media();
begin
  if plt_privado.fn_usuario_atual() is null or not plt_privado.fn_pode('rotas.vagas.ver') then
    raise exception 'Você não tem a permissão de ver os pedidos de vaga.' using errcode = 'insufficient_privilege';
  end if;
  if coalesce(p_filtro, 'aguardando') not in ('aguardando', 'reservas', 'todas') then
    raise exception 'Filtro desconhecido.' using errcode = 'check_violation';
  end if;
  -- a linha a mais só diz se há próxima página (não é montada)
  select count(*)::int into v_n
    from (select 1 from (select * from public.plt_vagas where (plt_vagas.espiao is null or plt_vagas.espiao = plt_privado.fn_espiao_atual())) x
           where (case coalesce(p_filtro, 'aguardando')
                    when 'aguardando' then x.estado = 'aguardando'
                    when 'reservas' then x.estado = 'aprovada'
                    else true end)
             and (p_antes_id is null or x.id < p_antes_id)
           order by x.id desc
           limit v_lim + 1) z;
  with pagina as (
    select x.* from (select * from public.plt_vagas where (plt_vagas.espiao is null or plt_vagas.espiao = plt_privado.fn_espiao_atual())) x
     where (case coalesce(p_filtro, 'aguardando')
              when 'aguardando' then x.estado = 'aguardando'
              when 'reservas' then x.estado = 'aprovada'
              else true end)
       and (p_antes_id is null or x.id < p_antes_id)
     order by x.id desc
     limit v_lim
  ),
  -- R2 (o orçamento de 50 ms): a ocupação das saídas da página que têm pedido aguardando,
  -- somada POR CONJUNTO (uma leitura das programações e uma das reservas, pelo índice da
  -- saída) — a mesma conta de fn_vagas_ocupacao (a parada avulsa conta 0; a bateria prova
  -- que bate). O aguardando não segura vaga: a conta da saída é a mesma para todos os dela.
  saidas as (
    select distinct pg.dia, pg.caminhao_id, pg.rota from pagina pg where pg.estado = 'aguardando'
  ),
  na_rota as (
    select pr.data_entrega as dia, pr.caminhao_id, pr.rota, sum(plt_privado.fn_carga_pedido(pc.pedido_id)) as carga
      from (select * from public.plt_programacoes where (plt_programacoes.espiao is null or plt_programacoes.espiao = plt_privado.fn_espiao_atual())) pr
      join saidas s on s.dia = pr.data_entrega and s.caminhao_id = pr.caminhao_id and s.rota = pr.rota
      join (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) pc
        on pc.id = pr.card_id and pc.tipo = 'pedido'
     where (pc.arquivado_em is null or pc.entrega_evento_id is not null)
     group by 1, 2, 3
  ),
  reservado as (
    select r.dia, r.caminhao_id, r.rota,
           sum(case when r.pedido_id is not null then plt_privado.fn_carga_pedido(r.pedido_id) else r.carga end) as carga
      from (select * from public.plt_vagas where (plt_vagas.espiao is null or plt_vagas.espiao = plt_privado.fn_espiao_atual())) r
      join saidas s on s.dia = r.dia and s.caminhao_id = r.caminhao_id and s.rota = r.rota
     where r.estado = 'aprovada' and plt_privado.fn_vaga_ativa(r.estado, r.dia, r.pedido_id, r.validade_ate)
     group by 1, 2, 3
  ),
  -- SESSAO-82d: os dias da página no modo média (uma leitura da régua do dia para todos eles)
  dias_m as (
    select x.* from plt_privado.fn_vagas_dias_media(
             case when v_media then (select min(pg.dia) from pagina pg where pg.estado = 'aguardando') end,
             case when v_media then (select max(pg.dia) from pagina pg where pg.estado = 'aguardando') end) x
  )
  -- o item montado aqui mesmo (o mesmo desenho de fn_vaga_json, sem uma chamada por linha)
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', pg.id, 'estado', plt_privado.fn_vaga_estado(pg.estado, pg.dia, pg.pedido_id, pg.validade_ate),
           'dia', pg.dia, 'caminhao_id', pg.caminhao_id, 'caminhao_nome', c.nome,
           'rota', pg.rota, 'posicao', pg.posicao, 'moveis', pg.moveis, 'carga', pg.carga, 'unidade', pg.unidade,
           'valor', pg.valor, 'endereco', pg.endereco, 'bairro', pg.bairro, 'cidade', pg.cidade,
           'latitude', pg.latitude, 'longitude', pg.longitude,
           'cliente_nome', pg.cliente_nome, 'observacao', pg.observacao, 'km_mais', pg.km_mais, 'min_mais', pg.min_mais,
           'validade_ate', pg.validade_ate, 'motivo', pg.motivo, 'anterior_id', pg.anterior_id,
           'sugestoes', case when jsonb_array_length(coalesce(pg.sugestoes, '[]'::jsonb)) = 0 then '[]'::jsonb
                             else (select jsonb_agg(sg || jsonb_build_object('caminhao_nome', (select cs.nome from public.plt_caminhoes cs where cs.id = (sg ->> 'caminhao_id')::bigint)))
                                     from jsonb_array_elements(pg.sugestoes) sg) end,
           'pedido', case when pg.pedido_id is null then null else jsonb_build_object('id', p.id, 'numero', p.numero) end,
           'programacao', pg.programacao, 'criado_em', pg.criado_em, 'respondido_em', pg.respondido_em,
           'respondido_por', ur.nome,
           'vendedor', u.nome, 'limite', case when v_media then dm.limite else c.carga_limite end,
           'moveis_n', plt_privado.fn_vaga_qtd_moveis(pg.moveis),
           'ocupado', case when pg.estado = 'aguardando'
                           then case when v_media then dm.na_rota + dm.reservado + dm.previsto
                                     else coalesce(nr.carga, 0) + coalesce(rs.carga, 0) end end)
         order by pg.id desc), '[]'::jsonb)
    into v_itens
    from pagina pg
    left join public.plt_usuarios u on u.id = pg.vendedor_id
    left join public.plt_usuarios ur on ur.id = pg.respondido_por
    left join public.plt_caminhoes c on c.id = pg.caminhao_id
    left join public.pedidos p on p.id = pg.pedido_id
    left join na_rota nr on nr.dia = pg.dia and nr.caminhao_id = pg.caminhao_id and nr.rota = pg.rota
    left join reservado rs on rs.dia = pg.dia and rs.caminhao_id = pg.caminhao_id and rs.rota = pg.rota
    left join dias_m dm on dm.dia = pg.dia;
  select count(*)::int into v_agu from (select * from public.plt_vagas where (plt_vagas.espiao is null or plt_vagas.espiao = plt_privado.fn_espiao_atual())) x
   where x.estado = 'aguardando';
  return jsonb_build_object('itens', v_itens, 'tem_mais', v_n > v_lim, 'aguardando', v_agu,
                            'unidade', case when v_media then 'moveis' else plt_privado.fn_carga_unidade() end,
                            'modo', case when v_media then 'media' else 'configurado' end,
                            'pode_responder', plt_privado.fn_pode('rotas.vagas.responder'));
end;
$$;

create or replace function public.plt_fn_vaga_detalhe(p_id bigint, p_dia date default null, p_caminhao_id bigint default null, p_rota integer default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_v    public.plt_vagas%rowtype;
  v_dia  date;
  v_cam  bigint;
  v_rota integer;
  v_e    record;
  v_lim  numeric;
  v_ocup numeric;
  v_par  jsonb;
  v_res  jsonb;
  v_hoje date := (now() at time zone 'America/Fortaleza')::date;
  v_dm   record;
  v_n    numeric;
  v_pos  integer;
begin
  if plt_privado.fn_usuario_atual() is null or not plt_privado.fn_pode('rotas.vagas.ver') then
    raise exception 'Você não tem a permissão de ver os pedidos de vaga.' using errcode = 'insufficient_privilege';
  end if;
  select * into v_v from (select * from public.plt_vagas where (plt_vagas.espiao is null or plt_vagas.espiao = plt_privado.fn_espiao_atual())) x
   where x.id = p_id;
  if not found then
    raise exception 'Pedido de vaga não encontrado.' using errcode = 'check_violation';
  end if;

  -- SESSAO-82d · O MODO MÉDIA: a conta é do DIA, em móveis (sem este pedido); a saída
  -- (o caminhão escolhido agora, ou o do pedido) só mostra as paradas e a posição.
  -- Devolve os dias com folga (para trocar o dia ou sugerir), os caminhões e as rotas
  -- já programadas no dia (para aprovar já com caminhão e saída).
  if plt_privado.fn_vagas_modo_media() then
    v_dia := coalesce(p_dia, v_v.dia);
    v_cam := case when p_caminhao_id is not null then p_caminhao_id when p_dia is null then v_v.caminhao_id end;
    v_rota := case when p_caminhao_id is not null then p_rota when p_dia is null then v_v.rota end;
    select * into v_dm from plt_privado.fn_vagas_dias_media(v_dia, v_dia, v_v.id);
    v_n := plt_privado.fn_vaga_qtd_moveis(v_v.moveis);
    v_ocup := coalesce(v_dm.na_rota, 0) + coalesce(v_dm.reservado, 0) + coalesce(v_dm.previsto, 0);
    v_lim := coalesce(v_dm.limite, 0);
    if v_cam is not null and v_rota is not null then
      select * into v_e from plt_privado.fn_vagas_encaixe(v_dia, v_cam, v_rota, v_v.latitude, v_v.longitude);
      v_pos := v_e.posicao;
      select coalesce(jsonb_agg(jsonb_build_object(
               'posicao', pa.posicao, 'tipo', pa.tipo, 'numero', p.numero, 'cliente', coalesce(c.nome, ''),
               'bairro', pa.bairro, 'cidade', pa.cidade, 'volumes', plt_privado.fn_moveis_pedido(pa.pedido_id)) order by pa.posicao), '[]'::jsonb)
        into v_par
        from plt_privado.fn_vagas_paradas(v_dia, v_cam, v_rota) pa
        left join public.pedidos p on p.id = pa.pedido_id
        left join public.clientes c on c.id = p.cliente_id;
    end if;
    select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'vendedor', u.nome, 'bairro', r.bairro, 'cidade', r.cidade,
                                                 'volumes', case when r.pedido_id is not null then plt_privado.fn_moveis_pedido(r.pedido_id)
                                                                 else plt_privado.fn_vaga_qtd_moveis(r.moveis) end)
                              order by r.id), '[]'::jsonb)
      into v_res
      from (select * from public.plt_vagas where (plt_vagas.espiao is null or plt_vagas.espiao = plt_privado.fn_espiao_atual())) r
      left join public.plt_usuarios u on u.id = r.vendedor_id
     where r.dia = v_dia and r.estado = 'aprovada' and r.id <> v_v.id
       and plt_privado.fn_vaga_ativa(r.estado, r.dia, r.pedido_id, r.validade_ate);
    return jsonb_build_object(
      'modo', 'media',
      'vaga', plt_privado.fn_vaga_json(v_v) || jsonb_build_object('vendedor', (select u.nome from public.plt_usuarios u where u.id = v_v.vendedor_id),
                                                                  'moveis_n', v_n),
      'dia', v_dia, 'caminhao_id', v_cam, 'rota', v_rota, 'unidade', 'moveis',
      'limite', v_lim, 'ocupado', v_ocup, 'depois', v_ocup + v_n, 'passa_em', greatest(v_ocup + v_n - v_lim, 0),
      'aberta', v_dm.dia is not null and v_dm.fechado is null and v_lim > 0,
      'motivo', case when v_dm.dia is null then 'Domingo não tem saída' else v_dm.fechado end,
      'posicao', v_pos, 'paradas', coalesce(v_par, '[]'::jsonb), 'reservas', v_res,
      'saidas', '[]'::jsonb,
      -- os próximos dias abertos (segunda a sábado, não fechados), com o que sobra (sem este pedido)
      'dias', coalesce((select jsonb_agg(jsonb_build_object('dia', x.dia, 'limite', x.limite,
                                                            'livre', greatest(x.limite - x.na_rota - x.reservado - x.previsto, 0))
                                         order by x.dia)
                          from plt_privado.fn_vagas_dias_media(v_hoje, v_hoje + 20, v_v.id) x
                         where x.fechado is null and x.limite > 0), '[]'::jsonb),
      'caminhoes', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'nome', c.nome) order by c.nome, c.id)
                               from public.plt_caminhoes c where c.arquivado_em is null), '[]'::jsonb),
      'rotas_do_dia', coalesce((select jsonb_agg(distinct jsonb_build_object('caminhao_id', pr.caminhao_id, 'caminhao_nome', cm.nome, 'rota', pr.rota))
                                  from (select * from public.plt_programacoes where (plt_programacoes.espiao is null or plt_programacoes.espiao = plt_privado.fn_espiao_atual())) pr
                                  join public.plt_caminhoes cm on cm.id = pr.caminhao_id
                                 where pr.data_entrega = v_dia and pr.rota is not null), '[]'::jsonb));
  end if;
  v_dia := coalesce(p_dia, v_v.dia); v_cam := coalesce(p_caminhao_id, v_v.caminhao_id); v_rota := coalesce(p_rota, v_v.rota);
  select * into v_e from plt_privado.fn_vagas_encaixe(v_dia, v_cam, v_rota, v_v.latitude, v_v.longitude);
  select c.carga_limite into v_lim from public.plt_caminhoes c where c.id = v_cam;
  v_ocup := plt_privado.fn_vagas_ocupacao(v_dia, v_cam, v_rota, v_v.id);
  select coalesce(jsonb_agg(jsonb_build_object(
           'posicao', pa.posicao, 'tipo', pa.tipo, 'numero', p.numero, 'cliente', coalesce(c.nome, ''),
           'bairro', pa.bairro, 'cidade', pa.cidade, 'volumes', pa.carga) order by pa.posicao), '[]'::jsonb)
    into v_par
    from plt_privado.fn_vagas_paradas(v_dia, v_cam, v_rota) pa
    left join public.pedidos p on p.id = pa.pedido_id
    left join public.clientes c on c.id = p.cliente_id;
  select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'vendedor', u.nome, 'volumes', r.carga, 'bairro', r.bairro, 'cidade', r.cidade)
                            order by r.id), '[]'::jsonb)
    into v_res
    from plt_privado.fn_vagas_reservas(v_dia, v_cam, v_rota) r
    left join public.plt_usuarios u on u.id = r.vendedor_id
   where r.id <> v_v.id;
  return jsonb_build_object(
    'modo', 'configurado',
    'vaga', plt_privado.fn_vaga_json(v_v) || jsonb_build_object('vendedor', (select u.nome from public.plt_usuarios u where u.id = v_v.vendedor_id)),
    'dia', v_dia, 'caminhao_id', v_cam, 'rota', v_rota, 'unidade', plt_privado.fn_carga_unidade(),
    'limite', v_lim, 'ocupado', v_ocup, 'depois', v_ocup + v_v.carga,
    'passa_em', greatest(v_ocup + v_v.carga - coalesce(v_lim, 0), 0),
    'aberta', plt_privado.fn_vaga_saida_limite(v_dia, v_cam, v_rota) is not null,
    'posicao', v_e.posicao, 'paradas', v_par, 'reservas', v_res,
    -- as saídas abertas (os próximos 21 dias) para trocar o dia, o caminhão ou a saída, ou sugerir
    'saidas', coalesce((select jsonb_agg(jsonb_build_object('dia', s.dia, 'caminhao_id', s.caminhao_id, 'caminhao_nome', s.caminhao_nome,
                                                           'rota', s.rota, 'limite', s.limite)
                                         order by s.dia, s.caminhao_nome, s.rota)
                          from plt_privado.fn_vagas_saidas(v_hoje, v_hoje + 20) s where s.fechada is null), '[]'::jsonb));
end;
$$;

create or replace function public.plt_fn_vaga_aprovar(p_id bigint, p_dia date default null, p_caminhao_id bigint default null,
                                                     p_rota integer default null, p_confirmar boolean default false)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu   uuid := plt_privado.fn_usuario_atual();
  v_v    public.plt_vagas%rowtype;
  v_dia  date;
  v_cam  bigint;
  v_rota integer;
  v_lim  numeric;
  v_ocup numeric;
  v_e    record;
  v_val  timestamptz;
  v_mudou boolean;
  v_dm   record;
  v_n    numeric;
  v_pos  integer;
begin
  if v_eu is null or not plt_privado.fn_pode('rotas.vagas.responder') then
    raise exception 'Você não tem a permissão de responder os pedidos de vaga.' using errcode = 'insufficient_privilege';
  end if;
  select * into v_v from (select * from public.plt_vagas where (plt_vagas.espiao is null or plt_vagas.espiao = plt_privado.fn_espiao_atual())) x
   where x.id = p_id for update;
  if not found then
    raise exception 'Pedido de vaga não encontrado.' using errcode = 'check_violation';
  end if;
  if v_v.estado <> 'aguardando' then
    raise exception 'Este pedido de vaga já foi respondido (ou cancelado).' using errcode = 'check_violation';
  end if;

  -- SESSAO-82d · O MODO MÉDIA: aprovar SÓ O DIA (caminhão e saída em branco) ou já com
  -- caminhão e saída (os dois). A conta e a TRAVA são do DIA, em móveis: dois aprovados
  -- ao mesmo tempo no mesmo dia se enfileiram, e o segundo não passa da média sem a confirmação.
  if plt_privado.fn_vagas_modo_media() then
    v_dia := coalesce(p_dia, v_v.dia);
    v_cam := p_caminhao_id;
    v_rota := p_rota;
    if v_dia < (now() at time zone 'America/Fortaleza')::date then
      raise exception 'Este dia já passou. Escolha outro dia antes de aprovar.' using errcode = 'check_violation';
    end if;
    if (v_cam is null) <> (v_rota is null) or (v_rota is not null and v_rota not between 1 and 20) then
      raise exception 'Escolha o caminhão e a saída (ou deixe os dois em branco para aprovar só o dia).' using errcode = 'check_violation';
    end if;
    if v_cam is not null and not exists (select 1 from public.plt_caminhoes c where c.id = v_cam and c.arquivado_em is null) then
      raise exception 'Caminhão não encontrado.' using errcode = 'check_violation';
    end if;
    perform plt_privado.fn_vagas_travar_dia(v_dia);
    select * into v_dm from plt_privado.fn_vagas_dias_media(v_dia, v_dia, v_v.id);
    if v_dm.dia is null or v_dm.fechado is not null or coalesce(v_dm.limite, 0) <= 0 then
      raise exception 'Este dia não tem saída (domingo, dia fechado ou sem média). Escolha outro dia.' using errcode = 'check_violation';
    end if;
    v_lim := v_dm.limite;
    v_ocup := v_dm.na_rota + v_dm.reservado + v_dm.previsto;
    v_n := plt_privado.fn_vaga_qtd_moveis(v_v.moveis);
    if v_ocup + v_n > v_lim and not coalesce(p_confirmar, false) then
      return jsonb_build_object('feito', false, 'precisa_confirmar', true, 'passa_em', v_ocup + v_n - v_lim,
                                'ocupado', v_ocup, 'limite', v_lim, 'unidade', 'moveis');
    end if;
    if v_cam is not null then
      select * into v_e from plt_privado.fn_vagas_encaixe(v_dia, v_cam, v_rota, v_v.latitude, v_v.longitude);
      v_pos := v_e.posicao;
    end if;
    v_val := now() + make_interval(hours => plt_privado.fn_vaga_validade_horas());
    v_mudou := v_dia <> v_v.dia or v_cam is distinct from v_v.caminhao_id or v_rota is distinct from v_v.rota;
    insert into public.plt_vagas_fatos (vaga_id, tipo, usuario_id, dados)
    values (p_id, 'aprovada', v_eu, jsonb_build_object('dia', v_dia, 'caminhao_id', v_cam, 'rota', v_rota, 'posicao', v_pos,
                                                        'validade_ate', v_val, 'trocou', v_mudou, 'modo', 'media',
                                                        'acima_do_limite', greatest(v_ocup + v_n - v_lim, 0)));
    insert into public.plt_logs_atividade (usuario_id, acao, rota, contexto)
    values (v_eu, 'vaga_aprovada', '/fabrica/rotas/programacao',
            jsonb_build_object('vaga_id', p_id, 'dia', v_dia, 'caminhao_id', v_cam, 'rota', v_rota, 'trocou', v_mudou, 'modo', 'media',
                               'acima_do_limite', greatest(v_ocup + v_n - v_lim, 0)));
    perform plt_privado.fn_vaga_avisar_vendedor(p_id, 'Pedido de vaga aprovado: ' || plt_privado.fn_vaga_saida_texto(v_dia, v_cam, v_rota),
      'A vaga está reservada até ' || to_char(v_val at time zone 'America/Fortaleza', 'DD/MM "às" HH24:MI')
      || '. Ligue o pedido do Tiny para ela valer até o dia da entrega.'
      || case when v_dia <> v_v.dia then ' A logística trocou o dia.' else '' end);
    return jsonb_build_object('feito', true, 'validade_ate', v_val, 'acima_do_limite', greatest(v_ocup + v_n - v_lim, 0));
  end if;

  v_dia := coalesce(p_dia, v_v.dia); v_cam := coalesce(p_caminhao_id, v_v.caminhao_id); v_rota := coalesce(p_rota, v_v.rota);
  if v_dia < (now() at time zone 'America/Fortaleza')::date then
    raise exception 'Este dia já passou. Escolha outro dia antes de aprovar.' using errcode = 'check_violation';
  end if;
  v_lim := plt_privado.fn_vaga_saida_limite(v_dia, v_cam, v_rota);
  if v_lim is null then
    raise exception 'Esta saída não está aberta (caminhão sem limite, sem saídas, escondido dos vendedores ou fechado). Escolha outra.' using errcode = 'check_violation';
  end if;
  -- a trava da saída: dois aprovados ao mesmo tempo se enfileiram aqui
  perform plt_privado.fn_vagas_travar_saida(v_dia, v_cam, v_rota);
  v_ocup := plt_privado.fn_vagas_ocupacao(v_dia, v_cam, v_rota, v_v.id);
  if v_ocup + v_v.carga > v_lim and not coalesce(p_confirmar, false) then
    return jsonb_build_object('feito', false, 'precisa_confirmar', true, 'passa_em', v_ocup + v_v.carga - v_lim,
                              'ocupado', v_ocup, 'limite', v_lim, 'unidade', plt_privado.fn_carga_unidade());
  end if;
  select * into v_e from plt_privado.fn_vagas_encaixe(v_dia, v_cam, v_rota, v_v.latitude, v_v.longitude);
  v_val := now() + make_interval(hours => plt_privado.fn_vaga_validade_horas());
  v_mudou := v_dia <> v_v.dia or v_cam <> v_v.caminhao_id or v_rota <> v_v.rota;
  insert into public.plt_vagas_fatos (vaga_id, tipo, usuario_id, dados)
  values (p_id, 'aprovada', v_eu, jsonb_build_object('dia', v_dia, 'caminhao_id', v_cam, 'rota', v_rota, 'posicao', v_e.posicao,
                                                      'validade_ate', v_val, 'trocou', v_mudou,
                                                      'acima_do_limite', greatest(v_ocup + v_v.carga - v_lim, 0)));
  insert into public.plt_logs_atividade (usuario_id, acao, rota, contexto)
  values (v_eu, 'vaga_aprovada', '/fabrica/rotas/programacao',
          jsonb_build_object('vaga_id', p_id, 'dia', v_dia, 'caminhao_id', v_cam, 'rota', v_rota, 'trocou', v_mudou,
                             'acima_do_limite', greatest(v_ocup + v_v.carga - v_lim, 0)));
  perform plt_privado.fn_vaga_avisar_vendedor(p_id, 'Pedido de vaga aprovado: ' || plt_privado.fn_vaga_saida_texto(v_dia, v_cam, v_rota),
    'A vaga está reservada até ' || to_char(v_val at time zone 'America/Fortaleza', 'DD/MM "às" HH24:MI')
    || '. Ligue o pedido do Tiny para ela valer até o dia da entrega.'
    || case when v_mudou then ' A logística trocou a data, o caminhão ou a saída.' else '' end);
  return jsonb_build_object('feito', true, 'validade_ate', v_val, 'acima_do_limite', greatest(v_ocup + v_v.carga - v_lim, 0));
end;
$$;

create or replace function public.plt_fn_vaga_recusar(p_id bigint, p_motivo_id bigint, p_texto text default null, p_sugestoes jsonb default '[]'::jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu     uuid := plt_privado.fn_usuario_atual();
  v_v      public.plt_vagas%rowtype;
  v_motivo text;
  v_sug    jsonb := '[]'::jsonb;
  v_s      jsonb;
begin
  if v_eu is null or not plt_privado.fn_pode('rotas.vagas.responder') then
    raise exception 'Você não tem a permissão de responder os pedidos de vaga.' using errcode = 'insufficient_privilege';
  end if;
  select * into v_v from (select * from public.plt_vagas where (plt_vagas.espiao is null or plt_vagas.espiao = plt_privado.fn_espiao_atual())) x
   where x.id = p_id for update;
  if not found then
    raise exception 'Pedido de vaga não encontrado.' using errcode = 'check_violation';
  end if;
  if v_v.estado <> 'aguardando' then
    raise exception 'Este pedido de vaga já foi respondido (ou cancelado).' using errcode = 'check_violation';
  end if;
  v_motivo := plt_privado.fn_vaga_motivo(p_motivo_id, p_texto);
  if p_sugestoes is not null and jsonb_typeof(p_sugestoes) = 'array' then
    if jsonb_array_length(p_sugestoes) > 3 then
      raise exception 'Sugira até 3 datas.' using errcode = 'check_violation';
    end if;
    for v_s in select * from jsonb_array_elements(p_sugestoes) loop
      -- SESSAO-82d: no modo média, a sugestão é SÓ O DIA (sem caminhão): vale o dia aberto (segunda a sábado, não fechado)
      if (case when nullif(v_s ->> 'caminhao_id', '') is null
               then not (plt_privado.fn_vagas_modo_media()
                         and exists (select 1 from plt_privado.fn_vagas_dias_media((v_s ->> 'dia')::date, (v_s ->> 'dia')::date) x
                                      where x.fechado is null and x.limite > 0))
               else plt_privado.fn_vaga_saida_limite((v_s ->> 'dia')::date, (v_s ->> 'caminhao_id')::bigint, (v_s ->> 'rota')::int) is null end)
         or (v_s ->> 'dia')::date < (now() at time zone 'America/Fortaleza')::date then
        raise exception 'Uma das datas sugeridas não é uma saída aberta. Escolha da lista.' using errcode = 'check_violation';
      end if;
      v_sug := v_sug || jsonb_build_array(jsonb_build_object('dia', (v_s ->> 'dia')::date, 'caminhao_id', (v_s ->> 'caminhao_id')::bigint,
                                                             'rota', (v_s ->> 'rota')::int));
    end loop;
  end if;
  insert into public.plt_vagas_fatos (vaga_id, tipo, usuario_id, dados)
  values (p_id, 'recusada', v_eu, jsonb_build_object('motivo', v_motivo, 'motivo_id', p_motivo_id, 'sugestoes', v_sug));
  insert into public.plt_logs_atividade (usuario_id, acao, rota, contexto)
  values (v_eu, 'vaga_recusada', '/fabrica/rotas/programacao',
          jsonb_build_object('vaga_id', p_id, 'motivo', v_motivo, 'sugestoes', v_sug));
  perform plt_privado.fn_vaga_avisar_vendedor(p_id, 'Pedido de vaga recusado: ' || plt_privado.fn_vaga_saida_texto(v_v.dia, v_v.caminhao_id, v_v.rota),
    'Motivo: ' || v_motivo || case when jsonb_array_length(v_sug) > 0
                                   then '. A logística sugeriu ' || jsonb_array_length(v_sug) || case when jsonb_array_length(v_sug) = 1 then ' outra data' else ' outras datas' end
                                        || ': veja em Meus pedidos de vaga.'
                                   else '.' end);
  return jsonb_build_object('feito', true);
end;
$$;

create or replace function public.plt_fn_capacidade_abertura()
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_hoje date := (now() at time zone 'America/Fortaleza')::date;
begin
  if plt_privado.fn_usuario_atual() is null or not plt_privado.fn_pode('rotas.capacidade.definir') then
    raise exception 'Você não tem a permissão de definir a capacidade dos caminhões.' using errcode = 'insufficient_privilege';
  end if;
  return jsonb_build_object(
    'unidade', plt_privado.fn_carga_unidade(),
    -- SESSAO-82b: a validade da reserva sem pedido ligado
    'validade_horas', plt_privado.fn_vaga_validade_horas(),
    -- SESSAO-82d: o quadro "Modo média ativo" (as duas médias da hora e de quantos dias saíram)
    'media', (select jsonb_build_object('ativo', plt_privado.fn_vagas_modo_media(), 'semana', m.semana, 'sabado', m.sabado,
                                        'dias_semana', m.dias_semana, 'dias_sabado', m.dias_sabado, 'de', m.de, 'ate', m.ate)
                from plt_privado.fn_vagas_media() m),
    'caminhoes', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'nome', c.nome, 'placa', c.placa, 'foto', c.foto_caminho,
                                                               'limite', c.carga_limite, 'saidas_semana', c.saidas_semana,
                                                               'saidas_sabado', c.saidas_sabado, 'visivel', c.visivel_vendedores)
                                            order by c.nome, c.id)
                             from public.plt_caminhoes c where c.arquivado_em is null), '[]'::jsonb),
    'fechadas', coalesce((select jsonb_agg(jsonb_build_object('id', f.id, 'dia', f.dia, 'caminhao_id', f.caminhao_id,
                                                              'caminhao_nome', c.nome, 'rota', f.rota, 'motivo', f.motivo,
                                                              'por', u.nome, 'em', f.fechada_em)
                                           order by f.dia, c.nome nulls first, f.rota nulls first)
                            from public.plt_saidas_fechadas f
                            left join public.plt_caminhoes c on c.id = f.caminhao_id
                            left join public.plt_usuarios u on u.id = f.fechada_por
                           where f.reaberta_em is null and f.dia >= v_hoje), '[]'::jsonb));
end;
$$;

create or replace function plt_privado.fn_vaga_fechar_ao_programar()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_ped bigint;
  r     record;
  v_tipo text;
begin
  if tg_op = 'UPDATE' and new.data_entrega is not distinct from old.data_entrega
     and new.caminhao_id is not distinct from old.caminhao_id and new.rota is not distinct from old.rota then
    return null;
  end if;
  select pc.pedido_id into v_ped from public.plt_cards pc where pc.id = new.card_id and pc.tipo = 'pedido';
  if v_ped is null then
    return null;
  end if;
  for r in
    select v.id, v.dia, v.caminhao_id, v.rota
      from public.plt_vagas v
     where v.pedido_id = v_ped and v.estado = 'aprovada'
       -- o real fecha o real; o teste do modo espião fecha o do teste
       and v.espiao is not distinct from new.espiao
       and plt_privado.fn_vaga_ativa(v.estado, v.dia, v.pedido_id, v.validade_ate)
     order by v.id
  loop
    -- SESSAO-82d: a reserva SÓ DO DIA (sem caminhão) se cumpre no dia, em qualquer caminhão
    v_tipo := case when r.dia = new.data_entrega
                        and (r.caminhao_id is null or (r.caminhao_id = new.caminhao_id and r.rota = new.rota))
                   then 'cumprida' else 'remarcada' end;
    insert into public.plt_vagas_fatos (vaga_id, tipo, usuario_id, dados)
    values (r.id, v_tipo, plt_privado.fn_usuario_atual(),
            jsonb_build_object('dia', new.data_entrega, 'caminhao_id', new.caminhao_id, 'rota', new.rota, 'card_id', new.card_id));
    if v_tipo = 'remarcada' then
      perform plt_privado.fn_vaga_avisar_vendedor(r.id,
        'Reserva remarcada: ' || plt_privado.fn_vaga_saida_texto(new.data_entrega, new.caminhao_id, new.rota),
        'O pedido ligado à sua reserva de ' || plt_privado.fn_vaga_saida_texto(r.dia, r.caminhao_id, r.rota)
        || ' foi programado em outra saída: ' || plt_privado.fn_vaga_saida_texto(new.data_entrega, new.caminhao_id, new.rota) || '.');
    end if;
  end loop;
  return null;
end;
$$;

-- ------------------------------------------------------ quem executa cada porta
do $$
declare
  f text;
begin
  foreach f in array array[
    'public.plt_fn_vaga_pedir(uuid, date, bigint, integer, double precision, double precision, text, text, text, jsonb, numeric, text, text, numeric, integer, bigint)',
    'public.plt_fn_vaga_cancelar(bigint)',
    'public.plt_fn_vagas_minhas(uuid, bigint, integer)',
    'public.plt_fn_vaga_pedidos_para_ligar(bigint)',
    'public.plt_fn_vaga_ligar(bigint, bigint)',
    'public.plt_fn_vaga_aceitar_sugestao(bigint, integer, uuid)',
    'public.plt_fn_vagas_contador()',
    'public.plt_fn_vagas_lista(text, bigint, integer)',
    'public.plt_fn_vaga_detalhe(bigint, date, bigint, integer)',
    'public.plt_fn_vaga_aprovar(bigint, date, bigint, integer, boolean)',
    'public.plt_fn_vaga_recusar(bigint, bigint, text, jsonb)',
    'public.plt_fn_vaga_desfazer(bigint, bigint, text)',
    'public.plt_fn_vagas_reservas(date, date)',
    'public.plt_fn_vagas_validade_salvar(integer)',
    'public.plt_fn_capacidade_abertura()',
    'public.plt_fn_vendedor_painel(uuid, date, integer)',
    'public.plt_fn_vendedor_dia(date, uuid)',
    'public.plt_fn_vendedor_simular(double precision, double precision, numeric, date)']
  loop
    execute format('revoke all on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;
