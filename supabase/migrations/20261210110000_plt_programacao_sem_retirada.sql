-- ============================================================================
-- SESSAO-79 · frente 1 (e os selos da frente 3) — A PROGRAMAÇÃO DE CAMINHÃO SEM
-- PEDIDO ESQUECIDO: a retirada fora da lista "sem programação" e o cartão que
-- diz o transporte, há quanto tempo o pedido está pronto e a última volta de rota.
--
-- Pedido do dono (10/12/2026, 03:59 — "Mande as correções para a fila"), a partir
-- dos pedidos 13978, 13982, 14038 e 14096.
--
--   1 · plt_privado.fn_eh_retirada(transportador) — a REGRA ÚNICA de "o cliente
--       retira" (provisória): o nome do transportador do Tiny, sem acento, sem
--       maiúscula e sem espaço sobrando, é "retirada" ou começa com "retirada na "
--       (fábrica, loja). "Retirada - SHAOLIM TRANSPORTES" (a parceira buscando na
--       fábrica) é ENTREGA.
--   2 · plt_privado.fn_transporte_selo(transportador) — o nome que vai no selo do
--       cartão: nulo para entrega própria (com ou sem " - PA") e vazio.
--   3 · plt_fn_programacao_candidatos — sem a retirada (lista, contagens, cidades,
--       bairros) + as chaves novas, que só nascem quando há (E-237): transporte,
--       pronto_ha_dias e nao_entregue {dia, motivo, observacao, combinado}.
--       Recriada por EXTRAÇÃO da vigente (20261125100000).
--   4 · plt_fn_programacao — o mesmo conjunto (o "sem programação" sem a retirada;
--       a programada continua). Recriada da vigente (20261105020000), mesma forma.
--   5 · plt_fn_rotas_calendario — o "sem rota" e o "fora do calendário" contam o
--       mesmo conjunto (sem a retirada). Recriada da vigente (20261109050000).
--   6 · plt_fn_dash_dia — "prontos esperando rota" (D-268: a mesma regra dos
--       candidatos) sem a retirada. Recriada da vigente (20261106030000).
--   7 · índice parcial do último "não entregue" de cada card (o selo da lista).
--
-- NÃO muda: a visão vw_pedidos_para_rota (alimenta Rotas, PCP, Expedição e
-- PEDIDOS EM AGUARDO — a retirada continua neles), programar (a retirada se
-- programa se alguém quiser), nada da integração. Nenhuma tabela ou coluna nova;
-- nenhum dado existente muda. create or replace mantém os grants.
-- ============================================================================
set local lock_timeout = '5s';

-- ----------------------------------------------------------------------------
-- 1 · A regra única de "o cliente retira"
-- ----------------------------------------------------------------------------
create or replace function plt_privado.fn_transportador_comparavel(p_transportador text)
returns text
language sql
immutable
parallel safe
set search_path = pg_catalog, pg_temp
as $$
  select regexp_replace(btrim(lower(translate(coalesce(p_transportador, ''),
           'ÁÀÂÃÄÅáàâãäåÉÈÊËéèêëÍÌÎÏíìîïÓÒÔÕÖóòôõöÚÙÛÜúùûüÇçÑñ',
           'AAAAAAaaaaaaEEEEeeeeIIIIiiiiOOOOOoooooUUUUuuuuCcNn'))), '\s+', ' ', 'g');
$$;
comment on function plt_privado.fn_transportador_comparavel(text) is
  'SESSAO-79: o nome do transportador do Tiny sem acento, minúsculo, sem espaço nas pontas e com os espaços do meio juntados (a base das duas regras do transporte).';

create or replace function plt_privado.fn_eh_retirada(p_transportador text)
returns boolean
language sql
immutable
parallel safe
set search_path = pg_catalog, pg_temp
as $$
  select t = 'retirada' or t like 'retirada na %'
    from (select plt_privado.fn_transportador_comparavel(p_transportador) as t) x;
$$;
comment on function plt_privado.fn_eh_retirada(text) is
  'SESSAO-79 (provisória): a REGRA ÚNICA de "o cliente retira" — o transportador do Tiny (pedidos.raw->>nome_transportador) é "retirada" ou começa com "retirada na " (fábrica, loja). Qualquer outro é entrega, inclusive "Retirada - SHAOLIM TRANSPORTES" (a parceira buscando na fábrica). A retirada sai da lista "sem programação" e do que a conta; continua em Rotas, PCP, Expedição e PEDIDOS EM AGUARDO.';

create or replace function plt_privado.fn_transporte_selo(p_transportador text)
returns text
language sql
immutable
parallel safe
set search_path = pg_catalog, pg_temp
as $$
  select case when t = '' or t like 'entrega propria%' then null
              else regexp_replace(btrim(p_transportador), '\s+', ' ', 'g') end
    from (select plt_privado.fn_transportador_comparavel(p_transportador) as t) x;
$$;
comment on function plt_privado.fn_transporte_selo(text) is
  'SESSAO-79 (provisória): o nome do transportador que vai no selo do cartão da Programação — nulo para "Entrega própria" (com ou sem " - PA") e para vazio; o resto, como o Tiny escreveu (espaços juntados).';

revoke all on function plt_privado.fn_transportador_comparavel(text) from public, anon, authenticated;
revoke all on function plt_privado.fn_eh_retirada(text) from public, anon, authenticated;
revoke all on function plt_privado.fn_transporte_selo(text) from public, anon, authenticated;

-- ----------------------------------------------------------------------------
-- 7 · O último "não entregue" de cada card (o selo da lista — só as linhas da página)
-- ----------------------------------------------------------------------------
create index if not exists plt_eventos_nao_entregue_card_idx
  on public.plt_eventos (card_id, ocorrido_em desc, id desc)
  where tipo = 'entrega_nao_realizada';

-- ----------------------------------------------------------------------------
-- 3 · A lista "sem programação" (recriada da vigente — 20261125100000)
-- ----------------------------------------------------------------------------
create or replace function public.plt_fn_programacao_candidatos(
  p_busca text default null,
  p_estado text default null,
  p_cidade text default null,
  p_bairro text default null,
  p_previsao text default null,
  p_ordem text default null,
  p_limite integer default 200
)
returns jsonb
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $function$
  with base as (
    -- o MESMO conjunto de plt_fn_programacao(…, p_so_sem_programacao => true)
    select v.card_id,
           v.pedido_id,
           v.numero,
           coalesce(c.nome, '')         as cliente_nome,
           ee.endereco,
           ee.numero                     as numero_endereco,
           ee.complemento,
           ee.bairro,
           ee.cidade,
           ee.uf,
           ee.cep,
           plt_privado.fn_endereco_geocodificavel(
             ee.endereco, ee.numero, ee.bairro, ee.cidade, ee.uf, ee.cep) as endereco_geocodificavel,
           v.total_unidades,
           coalesce(i.itens, '[]'::jsonb) as itens,
           i.descricoes,
           v.data_prevista,
           p.data_pedido,
           v.lancado_rotas_em            as lancado_em,
           v.estado,
           v.unidades_prontas,
           v.unidades_liberadas,
           -- SESSAO-79: o transportador do Tiny (o selo quando não é entrega própria)
           -- e quando a última peça ficou pronta (o selo "Pronto há N dias")
           plt_privado.fn_transporte_selo(p.raw ->> 'nome_transportador') as transporte,
           v.ultima_pronta_em,
           -- as chaves dos filtros e da ordem (sem acento, minúscula)
           plt_privado.fn_nome_comparavel(ee.cidade) as cidade_chave,
           plt_privado.fn_nome_comparavel(ee.bairro) as bairro_chave,
           lower(translate(coalesce(c.nome, ''),
                           'ÁÀÂÃÄÅáàâãäåÉÈÊËéèêëÍÌÎÏíìîïÓÒÔÕÖóòôõöÚÙÛÜúùûüÇçÑñ',
                           'AAAAAAaaaaaaEEEEeeeeIIIIiiiiOOOOOoooooUUUUuuuuCcNn')) as cliente_ordem
      from plt_privado.vw_pedidos_para_rota v
      join public.pedidos p on p.id = v.pedido_id
      left join public.clientes c on c.id = v.cliente_id
      left join plt_privado.vw_endereco_entrega ee on ee.pedido_id = v.pedido_id
      left join lateral (
        -- D-63: frete não conta nem aparece; os móveis com a quantidade.
        select jsonb_agg(jsonb_build_object('descricao', coalesce(nullif(btrim(it.descricao), ''), 'Item sem descrição'),
                                            'quantidade', it.unidades) order by it.seq)
                 filter (where not it.eh_frete and it.unidades > 0) as itens,
               string_agg(it.descricao, '|') filter (where not it.eh_frete and it.unidades > 0) as descricoes
          from plt_privado.vw_itens_producao it where it.pedido_id = v.pedido_id
      ) i on true
     where v.programacao_data is null
       -- SESSAO-79 (frente 1): o pedido que o cliente RETIRA não espera caminhão —
       -- fora desta lista, das contagens, das cidades e dos bairros (a regra única:
       -- fn_eh_retirada, lida do pedido a cada chamada — trocou no Tiny, entra/sai)
       and not plt_privado.fn_eh_retirada(p.raw ->> 'nome_transportador')
       and plt_privado.fn_pode_ver_expedicao()
  ),
  -- o dia de hoje na fábrica (Natal, sem horário de verão); a semana é a do
  -- calendário da Programação: domingo a sábado
  dia as (
    select d.hoje,
           d.hoje - extract(dow from d.hoje)::int as domingo
      from (select (now() at time zone 'America/Fortaleza')::date as hoje) d
  ),
  -- o texto da busca como nos quadros (SESSAO-40): só dígitos (ou "pedido N",
  -- "#N") = o número que começa com; senão o nome que contém, sem acento
  f as (select * from plt_privado.fn_filtro_do_quadro(p_busca)),
  filtro as (
    select nullif(plt_privado.fn_nome_comparavel(p_cidade), '') as cidade,
           nullif(plt_privado.fn_nome_comparavel(p_bairro), '') as bairro
  ),
  filtrados as (
    select b.*
      from base b, dia, f, filtro fl
     where (p_estado is null or b.estado = p_estado)
       and (fl.cidade is null or b.cidade_chave = fl.cidade)
       and (fl.bairro is null or b.bairro_chave = fl.bairro)
       and (case p_previsao
              when 'atrasados' then b.data_prevista < dia.hoje
              when 'hoje'      then b.data_prevista = dia.hoje
              when 'semana'    then b.data_prevista between dia.domingo and dia.domingo + 6
              when 'quinze'    then b.data_prevista between dia.hoje and dia.hoje + 14
              when 'sem'       then b.data_prevista is null
              else true
            end)
       and (not f.ativo
            or (f.numero is not null and b.numero::text like f.numero || '%')
            or (f.nome is not null
                and plt_privado.fn_nome_comparavel(
                      concat_ws('|', b.cliente_nome, b.endereco, b.bairro, b.cidade, b.descricoes))
                    like '%' || f.nome || '%'))
  ),
  pagina as (
    select x.*, row_number() over (order by
             -- cliente de A a Z / de Z a A (o pedido sem cliente vai para o fim)
             case when p_ordem in ('cliente_az', 'cliente_za') then x.cliente_ordem = '' end,
             case when p_ordem = 'cliente_az' then x.cliente_ordem end asc,
             case when p_ordem = 'cliente_za' then x.cliente_ordem end desc,
             -- mais peças primeiro
             case when p_ordem = 'pecas' then x.total_unidades end desc,
             -- pela data do pedido (sem data, no fim)
             case when p_ordem = 'mais_novo' then x.data_pedido end desc nulls last,
             case when p_ordem = 'mais_novo' then x.numero end desc,
             case when p_ordem = 'mais_antigo' then x.data_pedido end asc nulls last,
             case when p_ordem = 'numero' then x.numero end asc,
             -- o de sempre (e o desempate): o dia de entrega mais perto
             x.data_prevista asc nulls last,
             x.numero) as posicao
      from filtrados x
     order by posicao
     limit least(greatest(coalesce(p_limite, 200), 1), 200)
  )
  select jsonb_build_object(
    'itens', coalesce((
      select jsonb_agg(jsonb_build_object(
               'card_id', pg.card_id,
               'pedido_id', pg.pedido_id,
               'numero', pg.numero,
               'cliente_nome', pg.cliente_nome,
               'endereco', pg.endereco,
               'numero_endereco', pg.numero_endereco,
               'complemento', pg.complemento,
               'bairro', pg.bairro,
               'cidade', pg.cidade,
               'uf', pg.uf,
               'endereco_geocodificavel', pg.endereco_geocodificavel,
               'geo_chave', case when pg.endereco_geocodificavel is null then null
                                 else md5(lower(pg.endereco_geocodificavel)) end,
               'latitude', g.latitude,
               'longitude', g.longitude,
               'geo_resolvido', g.resolvido,
               'geo_consultado_em', g.consultado_em,
               -- ajuste 24/11: o CEP, o ponto marcado à mão e o ponto aproximado
               -- (pelo bairro ou pela cidade) — a mesma regra de "Já programadas"
               'cep', pg.cep,
               'geo_manual', coalesce(g.fonte = 'manual', false),
               'geo_aproximado', case when left(g.fonte, 6) = 'aprox_' then substr(g.fonte, 7) end,
               'total_unidades', pg.total_unidades,
               'itens', pg.itens,
               'data_prevista', pg.data_prevista,
               'data_pedido', pg.data_pedido,
               'lancado_em', pg.lancado_em,
               'programacao_data', null,
               'caminhao_id', null,
               'caminhao_nome', null,
               'ordem', null,
               'estado', pg.estado,
               'unidades_prontas', pg.unidades_prontas,
               'unidades_liberadas', pg.unidades_liberadas
             )
             -- SESSAO-50 (bloco C): o endereço alterado na plataforma — o selo do cartão,
             -- com o original do Tiny ao lado (a chave só nasce quando há — E-237)
             || case when pe.pedido_id is null then '{}'::jsonb
                     else jsonb_build_object('endereco_plataforma', jsonb_build_object(
                            'original', pe.tiny_original, 'tiny_confirmado_em', pe.tiny_confirmado_em)) end
             -- SESSAO-53: o pedido entregue em parte — "Entregue em parte (N de M)" e quantos seguem na
             -- fábrica (a chave só nasce quando há — E-237)
             || case when ep.card_id is null then '{}'::jsonb
                     else jsonb_build_object('entregue_em_parte', ep.selo) end
             -- SESSAO-79: o transporte que não é entrega própria (a chave só nasce quando há — E-237)
             || case when pg.transporte is null then '{}'::jsonb
                     else jsonb_build_object('transporte', pg.transporte) end
             -- SESSAO-79: "Pronto há N dias" (só o pronto; os dias contam pelo calendário de Natal)
             || case when pg.estado = 'pronto' and pg.ultima_pronta_em is not null
                     then jsonb_build_object('pronto_ha_dias',
                            (now() at time zone 'America/Fortaleza')::date
                            - (pg.ultima_pronta_em at time zone 'America/Fortaleza')::date)
                     else '{}'::jsonb end
             -- SESSAO-79 (frente 3): a última volta de rota ("Não entregue em …"), enquanto
             -- o pedido está fora da rota e não foi entregue (é o que esta lista é)
             || case when ne.id is null then '{}'::jsonb
                     else jsonb_build_object('nao_entregue', jsonb_strip_nulls(jsonb_build_object(
                            'dia', coalesce((ne.dados ->> 'data_entrega')::date,
                                            (ne.ocorrido_em at time zone 'America/Fortaleza')::date),
                            'motivo', coalesce(ne.dados ->> 'motivo', ne.observacao),
                            'observacao', coalesce(
                              nullif(btrim(ne.dados ->> 'observacao'), ''),
                              case when ne.dados ->> 'motivo' is not null
                                    and ne.observacao like (ne.dados ->> 'motivo') || ' — %'
                                   then nullif(btrim(substr(ne.observacao, length(ne.dados ->> 'motivo') + 4)), '') end),
                            'combinado', (ne.dados ->> 'data_combinada')::date))) end
             order by pg.posicao)
        from pagina pg
        left join public.plt_geocache g
               on pg.endereco_geocodificavel is not null
              and g.chave = md5(lower(pg.endereco_geocodificavel))
        -- SESSAO-50 (bloco C): só as linhas da página (até 200), pela chave
        left join public.plt_pedido_enderecos pe on pe.pedido_id = pg.pedido_id
        -- SESSAO-53: a regra do selo, pela chave primária do card do pedido (só as linhas da página)
        left join plt_privado.vw_entregue_em_parte ep on ep.card_id = pg.card_id
        -- SESSAO-79: o último "não entregue" do pedido (índice parcial por card — só as linhas da página)
        left join lateral (
          select e.id, e.dados, e.observacao, e.ocorrido_em
            from public.plt_eventos e
           where e.card_id = pg.card_id and e.tipo = 'entrega_nao_realizada'
           order by e.ocorrido_em desc, e.id desc
           limit 1
        ) ne on true
    ), '[]'::jsonb),
    'total', (select count(*) from filtrados),
    'total_geral', (select count(*) from base),
    -- quantos há de cada (sobre TODOS os sem programação — as opções não somem)
    'contagens', (
      select jsonb_build_object(
               'pronto',      count(*) filter (where b.estado = 'pronto'),
               'em_producao', count(*) filter (where b.estado = 'em_producao'),
               'no_pcp',      count(*) filter (where b.estado = 'no_pcp'),
               'atrasados',   count(*) filter (where b.data_prevista < dia.hoje),
               'hoje',        count(*) filter (where b.data_prevista = dia.hoje),
               'semana',      count(*) filter (where b.data_prevista between dia.domingo and dia.domingo + 6),
               'quinze',      count(*) filter (where b.data_prevista between dia.hoje and dia.hoje + 14),
               'sem',         count(*) filter (where b.data_prevista is null))
        from base b, dia
    ),
    -- as cidades dos pedidos (a grafia mais comum de cada uma)
    'cidades', coalesce((
      select jsonb_agg(jsonb_build_object('cidade', c.cidade, 'uf', c.uf, 'n', c.n)
                       order by c.n desc, c.cidade)
        from (select mode() within group (order by b.cidade) as cidade,
                     mode() within group (order by b.uf) as uf,
                     count(*) as n
                from base b
               where b.cidade_chave <> ''
               group by b.cidade_chave) c
    ), '[]'::jsonb),
    -- os bairros (da cidade escolhida, ou de todas — cada um com a sua cidade)
    'bairros', coalesce((
      select jsonb_agg(jsonb_build_object('bairro', x.bairro, 'cidade', x.cidade, 'n', x.n)
                       order by x.bairro_ordem, x.cidade)
        from (select mode() within group (order by b.bairro) as bairro,
                     mode() within group (order by b.cidade) as cidade,
                     min(b.bairro_chave) as bairro_ordem,
                     count(*) as n
                from base b, filtro fl
               where b.bairro_chave <> ''
                 and (fl.cidade is null or b.cidade_chave = fl.cidade)
               group by b.cidade_chave, b.bairro_chave
               order by min(b.bairro_chave)
               limit 300) x
    ), '[]'::jsonb)
  );
$function$;

comment on function public.plt_fn_programacao_candidatos(text, text, text, text, text, text, integer) is
  'SESSAO-41 (D-199) · 50 · 53 · 79: a aba "Programar" — os pedidos vivos sem programação, filtrados e ordenados no servidor, com as contagens, cidades e bairros. SESSAO-79: sem a retirada (fn_eh_retirada) e com os selos transporte, pronto_ha_dias e nao_entregue (as chaves só nascem quando há).';

-- ----------------------------------------------------------------------------
-- 4 · plt_fn_programacao (recriada da vigente — 20261105020000)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.plt_fn_programacao(p_data date DEFAULT NULL::date, p_limite integer DEFAULT 100, p_deslocamento integer DEFAULT 0, p_so_sem_programacao boolean DEFAULT false)
 RETURNS TABLE(card_id bigint, pedido_id bigint, numero integer, cliente_nome text, endereco text, numero_endereco text, complemento text, bairro text, cidade text, uf text, endereco_geocodificavel text, geo_chave text, latitude double precision, longitude double precision, geo_resolvido boolean, geo_consultado_em timestamp with time zone, cep text, geo_manual boolean, geo_aproximado text, total_unidades integer, itens jsonb, data_prevista date, lancado_em timestamp with time zone, programacao_data date, caminhao_id bigint, caminhao_nome text, ordem integer, estado text, unidades_prontas integer, unidades_liberadas integer, contagem_total bigint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  with base as (
    select v.card_id,
           v.pedido_id,
           v.numero,
           coalesce(c.nome, '')         as cliente_nome,
           ee.endereco,
           ee.numero                     as numero_endereco,
           ee.complemento,
           ee.bairro,
           ee.cidade,
           ee.uf,
           ee.cep,
           plt_privado.fn_endereco_geocodificavel(
             ee.endereco, ee.numero, ee.bairro, ee.cidade, ee.uf, ee.cep) as endereco_geocodificavel,
           v.total_unidades,
           coalesce(i.itens, '[]'::jsonb) as itens,
           v.data_prevista,
           v.lancado_rotas_em            as lancado_em,
           v.programacao_data,
           cam.id                        as caminhao_id,
           cam.nome                      as caminhao_nome,
           v.ordem,
           v.estado,
           v.unidades_prontas,
           v.unidades_liberadas
      from plt_privado.vw_pedidos_para_rota v
      left join public.clientes c on c.id = v.cliente_id
      left join plt_privado.vw_endereco_entrega ee on ee.pedido_id = v.pedido_id
      left join lateral (
        -- D-63: frete não conta nem aparece; os móveis com a quantidade.
        select jsonb_agg(jsonb_build_object('descricao', coalesce(nullif(btrim(it.descricao), ''), 'Item sem descrição'),
                                            'quantidade', it.unidades) order by it.seq)
                 filter (where not it.eh_frete and it.unidades > 0) as itens
          from plt_privado.vw_itens_producao it where it.pedido_id = v.pedido_id
      ) i on true
      left join public.plt_caminhoes cam on cam.id = v.caminhao_id
      join public.pedidos p on p.id = v.pedido_id
     -- SESSAO-79 (frente 1): sem programação, a retirada não entra; a já programada fica
     where (v.programacao_data is null
            and not plt_privado.fn_eh_retirada(p.raw ->> 'nome_transportador'))
        or (v.programacao_data is not null and not coalesce(p_so_sem_programacao, false)
            and (p_data is null or v.programacao_data = p_data))
  )
  select b.card_id, b.pedido_id, b.numero, b.cliente_nome,
         b.endereco, b.numero_endereco, b.complemento, b.bairro, b.cidade, b.uf,
         b.endereco_geocodificavel,
         case when b.endereco_geocodificavel is null then null
              else md5(lower(b.endereco_geocodificavel)) end as geo_chave,
         g.latitude, g.longitude,
         g.resolvido       as geo_resolvido,
         g.consultado_em   as geo_consultado_em,
         -- SESSAO-45 · ajuste: o CEP vai junto ao Google Maps; o ponto marcado à
         -- mão e o ponto APROXIMADO (pelo CEP, bairro ou cidade) aparecem no cartão
         b.cep,
         coalesce(g.fonte = 'manual', false) as geo_manual,
         case when left(g.fonte, 6) = 'aprox_' then substr(g.fonte, 7) end as geo_aproximado,
         b.total_unidades, b.itens, b.data_prevista, b.lancado_em,
         b.programacao_data, b.caminhao_id, b.caminhao_nome,
         b.ordem,
         b.estado, b.unidades_prontas, b.unidades_liberadas,
         count(*) over () as contagem_total
    from base b
    left join public.plt_geocache g
           on b.endereco_geocodificavel is not null
          and g.chave = md5(lower(b.endereco_geocodificavel))
   where plt_privado.fn_pode_ver_expedicao()
   order by (b.programacao_data is not null), b.data_prevista asc nulls last, b.numero
   limit least(greatest(coalesce(p_limite, 100), 1), 200)
  offset greatest(coalesce(p_deslocamento, 0), 0);
$function$;

-- ----------------------------------------------------------------------------
-- 5 · O calendário das rotas (recriada da vigente — 20261109050000)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.plt_fn_rotas_calendario(p_de date, p_ate date, p_por_dia integer DEFAULT 30, p_deslocamento integer DEFAULT 0)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
 -- ↪️ SESSAO-47 (fecho): SEM a guarda do plano sob medida que a 20261109030000 tinha posto
 -- aqui. Quem fazia o plano genérico desandar era o pré-filtro (ver a parte 3) — ele saiu, e
 -- sem ele 8 chamadas seguidas na mesma conexão respondem no mesmo tempo, em qualquer ordem
 -- de período. A guarda, por sua vez, valia também para as funções chamadas por dentro (cada
 -- uma replanejava a cada linha): com 100 vezes o movimento, 6 semanas levavam 3,0 s com ela
 -- e 1,2 s sem.
AS $function$
declare
  v_por_dia integer := least(greatest(coalesce(p_por_dia, 30), 1), 100);
  v_desloc  integer := greatest(coalesce(p_deslocamento, 0), 0);
  v_hoje    date := (now() at time zone 'America/Fortaleza')::date;
  v_dias    jsonb;
  v_resumo  jsonb;
begin
  if not plt_privado.fn_pode_ver_expedicao() then
    raise exception 'O calendário das rotas é da logística.' using errcode = 'insufficient_privilege';
  end if;
  if p_de is null or p_ate is null or p_ate < p_de then
    raise exception 'Diga o período do calendário (do dia … ao dia …).' using errcode = 'check_violation';
  end if;
  if p_ate - p_de > 41 then
    raise exception 'O calendário mostra no máximo 6 semanas por vez.' using errcode = 'check_violation';
  end if;

  with itens as (
    -- 1) programados que ainda estão NA ROTA: no dia programado
    --    (↪️ SESSAO-47: o entregue saiu daqui — mora no dia REAL, na parte 1b)
    select pr.data_entrega                                   as dia,
           'na_rota'::text                                   as situacao,
           pc.id                                             as card_id,
           p.id                                              as pedido_id,
           p.numero,
           coalesce(nullif(btrim(ee.bairro), ''), nullif(btrim(ee.cidade), '')) as bairro,
           plt_privado.fn_data_entrega(p.id, p.data_prevista) as data_prevista,
           pr.detalhe,
           pr.caminhao_id,
           cam.nome                                          as caminhao_nome,
           pr.rota::int                                      as rota,
           pr.ordem,
           null::text                                        as motivo,
           null::date                                        as programado_para
      from public.plt_programacoes pr
      join public.plt_cards pc on pc.id = pr.card_id and pc.tipo = 'pedido'
      join public.pedidos p on p.id = pc.pedido_id
      left join public.clientes c on c.id = p.cliente_id
      left join plt_privado.vw_endereco_entrega ee on ee.pedido_id = p.id
      left join public.plt_caminhoes cam on cam.id = pr.caminhao_id
     where pr.data_entrega between p_de and p_ate
       and pc.entrega_evento_id is null and pc.arquivado_em is null
    union all
    -- 1b) SESSAO-47: o ENTREGUE (e programado) no dia em que a entrega aconteceu
    --     de fato — pelo índice do dia da entrega. O dia programado vai junto
    --     (a tela escreve "programado para dd/mm" quando difere). O entregue
    --     sem programação continua fora do calendário, como antes.
    select plt_privado.fn_dia_da_entrega(pc.entrega_em),
           'entregue',
           pc.id,
           p.id,
           p.numero,
           coalesce(nullif(btrim(ee.bairro), ''), nullif(btrim(ee.cidade), '')),
           plt_privado.fn_data_entrega(p.id, p.data_prevista),
           pr.detalhe,
           pr.caminhao_id,
           cam.nome,
           pr.rota::int,
           pr.ordem,
           null,
           pr.data_entrega
      from public.plt_cards pc
      join public.plt_programacoes pr on pr.card_id = pc.id
      join public.pedidos p on p.id = pc.pedido_id
      left join plt_privado.vw_endereco_entrega ee on ee.pedido_id = p.id
      left join public.plt_caminhoes cam on cam.id = pr.caminhao_id
     where pc.tipo = 'pedido'
       and pc.entrega_em >= (p_de::timestamp at time zone 'America/Fortaleza')
       and pc.entrega_em <  ((p_ate + 1)::timestamp at time zone 'America/Fortaleza')
    union all
    -- 2) não entregue: o fato do dia da rota (índice próprio pelo dia — a
    --    marcação pode acontecer antes ou depois do dia programado)
    select (e.dados ->> 'data_entrega')::date,
           'nao_entregue',
           e.card_id,
           p.id,
           p.numero,
           coalesce(nullif(btrim(ee.bairro), ''), nullif(btrim(ee.cidade), '')),
           plt_privado.fn_data_entrega(p.id, p.data_prevista) as data_prevista,
           null,
           (e.dados ->> 'caminhao_id')::bigint,
           cam.nome,
           null,
           null,
           coalesce(e.dados ->> 'motivo', e.observacao),
           null
      from public.plt_eventos e
      join public.plt_cards pc on pc.id = e.card_id
      join public.pedidos p on p.id = pc.pedido_id
      left join public.clientes c on c.id = p.cliente_id
      left join plt_privado.vw_endereco_entrega ee on ee.pedido_id = p.id
      left join public.plt_caminhoes cam on cam.id = (e.dados ->> 'caminhao_id')::bigint
     where e.tipo = 'entrega_nao_realizada'
       and e.dados ->> 'data_entrega' between p_de::text and p_ate::text
    union all
    -- 3) sem rota e stand-by: os vivos sem programação, no dia da previsão
    select v.data_prevista,
           case when pc.standby_desde is not null then 'standby' else 'sem_rota' end,
           v.card_id,
           v.pedido_id,
           v.numero,
           coalesce(nullif(btrim(ee.bairro), ''), nullif(btrim(ee.cidade), '')),
           v.data_prevista,
           null,
           null,
           null,
           null,
           null,
           pc.standby_motivo,
           null
      -- a REGRA do vivo, sem a prontidão (o calendário não mostra peça pronta — 1b)
      from plt_privado.vw_pedidos_vivos_regra v
      join public.plt_cards pc on pc.id = v.card_id
      left join public.clientes c on c.id = v.cliente_id
      left join plt_privado.vw_endereco_entrega ee on ee.pedido_id = v.pedido_id
     where v.programacao_data is null
       and v.devolucao_evento_id is null
       -- SESSAO-79 (frente 1): a retirada sem programação não espera caminhão
       and not plt_privado.fn_eh_retirada((select px.raw ->> 'nome_transportador'
                                             from public.pedidos px where px.id = v.pedido_id))
       -- ↪️ SESSAO-47 (ensaio ×100): saiu daqui o pré-filtro "o pedido está entre os do período
       -- ou entre os de data mudada na plataforma" (`v.pedido_id in (...)`). Ele não tirava
       -- linha nenhuma — quem passa na data que vale, logo abaixo, já está num dos dois —
       -- e era dele o plano ruim: com o período maior que a semana (o mês), ou no plano
       -- genérico da 6ª chamada, o banco relia a lista dos pedidos do período para CADA
       -- pedido vivo. No volume ×100 (a mesma resposta, letra por letra): três semanas de
       -- mais de 5 minutos → ~1,0 s; seis semanas → ~1,2 s; a semana ~0,75 s.
       and v.data_prevista between p_de and p_ate
  ), numerados as (
    select i.*,
           row_number() over (
             partition by i.dia
             order by case i.situacao when 'na_rota' then 1 when 'entregue' then 1
                                      when 'nao_entregue' then 2 when 'sem_rota' then 3 else 4 end,
                      i.caminhao_nome nulls last, i.caminhao_id, i.rota, i.ordem nulls last, i.numero
           ) as n
      from itens i
  ), por_dia as (
    select n.dia,
           count(*)::int as total,
           jsonb_build_object(
             'na_rota',      count(*) filter (where n.situacao = 'na_rota'),
             'entregue',     count(*) filter (where n.situacao = 'entregue'),
             'nao_entregue', count(*) filter (where n.situacao = 'nao_entregue'),
             'sem_rota',     count(*) filter (where n.situacao = 'sem_rota'),
             'standby',      count(*) filter (where n.situacao = 'standby')
           ) as contagem,
           coalesce(jsonb_agg(jsonb_build_object(
                      'situacao', n.situacao, 'card_id', n.card_id, 'pedido_id', n.pedido_id,
                      'numero', n.numero,
                      'bairro', n.bairro, 'previsao', n.data_prevista, 'detalhe', n.detalhe,
                      'caminhao_id', n.caminhao_id, 'caminhao_nome', n.caminhao_nome,
                      'rota', n.rota, 'ordem', n.ordem, 'motivo', n.motivo,
                      -- SESSAO-47: só no entregue — o dia para o qual estava programado
                      'programado_para', n.programado_para)
                    order by n.n)
                    filter (where n.n > v_desloc and n.n <= v_desloc + v_por_dia), '[]'::jsonb) as itens
      from numerados n
     group by n.dia
  )
  select coalesce(jsonb_agg(jsonb_build_object('dia', d.dia, 'total', d.total,
                                               'contagem', d.contagem, 'itens', d.itens)
                            order by d.dia), '[]'::jsonb)
    into v_dias
    from por_dia d;

  -- O que não cabe em dia nenhum da tela: sem rota com a previsão vencida e sem
  -- previsão. O "+N" de um dia (deslocamento > 0) não mostra o aviso — não conta.
  -- ↪️ 06/11/2026 (D-270): a previsão vencida que cai DENTRO do período mostrado
  -- já está na grade (a parte 3 dos itens, com a mesma regra) — não é "fora".
  if v_desloc > 0 then
    v_resumo := jsonb_build_object('atrasados_sem_rota', 0, 'sem_previsao', 0);
  else
    select jsonb_build_object(
             'atrasados_sem_rota', count(*) filter (where v.data_prevista < v_hoje
                                                      and not (v.data_prevista between p_de and p_ate)),
             'sem_previsao',       count(*) filter (where v.data_prevista is null))
      into v_resumo
      from plt_privado.vw_pedidos_vivos_regra v
      join public.plt_cards pc on pc.id = v.card_id
     where v.programacao_data is null
       and v.devolucao_evento_id is null
       and pc.standby_desde is null
       -- SESSAO-79 (frente 1): a retirada sem programação não espera caminhão
       and not plt_privado.fn_eh_retirada((select px.raw ->> 'nome_transportador'
                                             from public.pedidos px where px.id = v.pedido_id))
       -- só os que contam (o filtro desce até os pedidos)
       and v.pedido_id in (select px.id from public.pedidos px where px.data_prevista < v_hoje or px.data_prevista is null
                           union all select d.pedido_id from public.plt_pedido_datas d)
       and (v.data_prevista < v_hoje or v.data_prevista is null);
  end if;

  return jsonb_build_object('de', p_de, 'ate', p_ate, 'hoje', v_hoje,
                            'por_dia', v_por_dia, 'dias', v_dias, 'fora', v_resumo);
end;
$function$;

-- ----------------------------------------------------------------------------
-- 6 · O painel do dia (recriada da vigente — 20261106030000)
-- ----------------------------------------------------------------------------
create or replace function public.plt_fn_dash_dia(
  p_dia date default null
)
returns table (
  concluidas_dia          integer,
  media_concluidas_4sem   numeric,
  danificados_dia         integer,
  aguardando_lancamento   integer
)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  with setores_ok as (
    select sd as id from plt_privado.fn_setores_dashboard() sd
  ),
  terminais_ok as (
    select s.id from public.plt_setores s
     where s.papel_no_fluxo = 'terminal'
       and s.id in (select id from setores_ok)
  ),
  dia as (
    select (coalesce(p_dia, (now() at time zone 'America/Fortaleza')::date)::timestamp
            at time zone 'America/Fortaleza') as ini
  ),
  chegadas as (
    -- chegada de unidade a um terminal que este usuário mede, vinda de FORA
    -- dos terminais (S24: terminal → terminal é lançar ou devolver, não produzir)
    select distinct on (e.card_id, ((e.ocorrido_em at time zone 'America/Fortaleza')::date))
           e.card_id,
           (e.ocorrido_em at time zone 'America/Fortaleza')::date as dia_local
      from public.plt_eventos e
      join public.plt_cards c on c.id = e.card_id and c.tipo = 'unidade'
      left join public.plt_setores so on so.id = e.setor_origem_id
     where e.tipo = 'movimentacao_setor'
       and e.setor_destino_id in (select id from terminais_ok)
       and coalesce(so.papel_no_fluxo, '') <> 'terminal'
  )
  select
    (select count(*)::int from chegadas ch
      where ch.dia_local = (coalesce(p_dia, (now() at time zone 'America/Fortaleza')::date)))
                                                   as concluidas_dia,
    (select round(count(*)::numeric / 4, 1) from chegadas ch
      where ch.dia_local in (
        coalesce(p_dia, (now() at time zone 'America/Fortaleza')::date) - 7,
        coalesce(p_dia, (now() at time zone 'America/Fortaleza')::date) - 14,
        coalesce(p_dia, (now() at time zone 'America/Fortaleza')::date) - 21,
        coalesce(p_dia, (now() at time zone 'America/Fortaleza')::date) - 28))
                                                   as media_concluidas_4sem,
    (select count(distinct e.card_id)::int
       from public.plt_eventos e
       join public.plt_etapas et on et.id = e.etapa_destino_id and et.eh_danificado
      where e.tipo in ('movimentacao_etapa', 'movimentacao_setor')
        and e.setor_destino_id in (select id from setores_ok)
        and e.ocorrido_em >= (select ini from dia)
        and e.ocorrido_em <  (select ini from dia) + interval '1 day')
                                                   as danificados_dia,
    -- ↪️ 06/11/2026 (D-268): "prontos esperando rota" (a coluna mantém o nome)
    -- = a MESMA regra dos candidatos da Programação — o pedido vivo, fora do
    -- stand-by e da decisão pós devolução, PRONTO (só frete = pronto, D-63) e
    -- ainda SEM programação. Desde a D-156 lançar não é passo: o programado já
    -- tem rota, e o cancelado/entregue no Tiny não é vivo.
    (select count(*)::int
       from plt_privado.vw_pedidos_para_rota v
      where v.pronto
        and v.programacao_data is null
        -- SESSAO-79: a mesma regra da lista "sem programação" — a retirada não espera rota
        and not plt_privado.fn_eh_retirada((select px.raw ->> 'nome_transportador'
                                              from public.pedidos px where px.id = v.pedido_id)))
                                                   as aguardando_lancamento
   where exists (select 1 from terminais_ok);
$$;
