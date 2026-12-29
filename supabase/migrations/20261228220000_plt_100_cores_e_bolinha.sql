-- ============================================================================
-- SESSAO-100 · frentes 1 e 2 — a cor de referência de cada setor e a bolinha nos
-- cards de entrega
--
-- frente 1 (cada setor com a sua cor):
--   1 · a coluna plt_setores.cor (já existia, vazia) ganha a trava dos 12 nomes
--       permitidos (o token --dm-setor-<cor> do design; nunca o hexadecimal);
--   2 · O ÚNICO DADO EXISTENTE GRAVADO: a cor dos 11 setores, SÓ onde estiver vazia
--       (autorizado pelo dono em 28/12/2026, 21:32 — "Mande novamente, precisamos subir hj");
--   3 · setor novo nasce com a primeira cor livre (sem cor livre, fica sem cor);
--   4 · a troca passa SÓ pela porta plt_fn_setor_cor_definir (permissão de criar e
--       editar setores, conferida no banco; recusa no modo espião; registro na
--       Auditoria: quem, de que cor, para que cor). Escolher a cor de outro setor
--       troca as duas no mesmo gesto. A gravação direta da cor é recusada.
-- frente 2 (a bolinha):
--   5 · plt_privado.fn_pedido_setores — a regra escrita UMA vez: uma entrada por
--       setor em que o pedido ainda tem peça a entregar, na ordem do galpão; a peça
--       não liberada conta no PCP; a soma é o que falta entregar (a_entregar);
--   6 · as quatro portas das telas de entrega trazem as bolinhas na mesma resposta,
--       só para as linhas da página (nas jsonb, a chave "setores" só nasce quando
--       há; nas de tabela, a coluna nova "setores" no fim — o site de hoje não muda);
--   7 · o sinal ao vivo próprio "setores" no canal rotas quando a peça de pedido anda.
-- Nenhuma permissão nova; a conta das permissões das pessoas não é refeita.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1 · a trava dos nomes permitidos
-- ---------------------------------------------------------------------------
alter table public.plt_setores drop constraint if exists plt_setores_cor_ck;
alter table public.plt_setores add constraint plt_setores_cor_ck
  check (cor is null or cor in ('cinza', 'marinho', 'roxo', 'rosa', 'ciano', 'marrom', 'azul', 'verde', 'petroleo', 'grafite', 'laranja', 'oliva')) not valid;
comment on column public.plt_setores.cor is
  'SESSAO-100: a cor de referência do setor — o nome do token do design (--dm-setor-<cor>), um de: cinza, marinho, roxo, rosa, ciano, marrom, azul, verde, petroleo, grafite, laranja, oliva. Nula = sem cor (a bolinha vazada). Só a porta plt_fn_setor_cor_definir troca.';

-- ---------------------------------------------------------------------------
-- 3 · a primeira cor livre (e a regra das cores, num lugar só)
-- ---------------------------------------------------------------------------
create or replace function plt_privado.fn_setor_cores()
returns text[]
language sql
immutable
set search_path = ''
as $$ select array['cinza', 'marinho', 'roxo', 'rosa', 'ciano', 'marrom', 'azul', 'verde', 'petroleo', 'grafite', 'laranja', 'oliva']::text[] $$;
revoke all on function plt_privado.fn_setor_cores() from public, anon, authenticated;

create or replace function plt_privado.fn_setor_cor_livre()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.cor is null then
    select c into new.cor
      from unnest(plt_privado.fn_setor_cores()) with ordinality as t(c, i)
     where not exists (select 1 from public.plt_setores s where s.cor = t.c)
     order by t.i
     limit 1;
  end if;
  return new;
end;
$$;
revoke all on function plt_privado.fn_setor_cor_livre() from public, anon, authenticated;
drop trigger if exists plt_setores_cor_livre on public.plt_setores;
create trigger plt_setores_cor_livre before insert on public.plt_setores
  for each row execute function plt_privado.fn_setor_cor_livre();

-- ---------------------------------------------------------------------------
-- 4a · a gravação direta da cor é recusada (só a porta troca — e registra)
-- ---------------------------------------------------------------------------
create or replace function plt_privado.fn_setor_cor_guarda()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.cor is distinct from old.cor
     and coalesce(current_setting('plt.setor_cor_porta', true), '') <> 'on'
     and plt_privado.fn_usuario_atual() is not null then
    raise exception 'A cor do setor se troca em Configurações › Setores e etapas (Cor de referência).'
      using errcode = 'insufficient_privilege';
  end if;
  return new;
end;
$$;
revoke all on function plt_privado.fn_setor_cor_guarda() from public, anon, authenticated;
drop trigger if exists plt_setores_cor_guarda on public.plt_setores;
create trigger plt_setores_cor_guarda before update of cor on public.plt_setores
  for each row execute function plt_privado.fn_setor_cor_guarda();

-- ---------------------------------------------------------------------------
-- 2 · a cor dos 11 setores — SÓ onde estiver vazia (nunca troca a que alguém pôs;
--     nunca repete uma cor que já esteja em uso)
-- ---------------------------------------------------------------------------
update public.plt_setores s
   set cor = x.cor
  from (values ('pcp', 'cinza'), ('secc', 'marinho'), ('cnc', 'roxo'), ('fitamento', 'rosa'),
               ('furacao', 'ciano'), ('montagem', 'marrom'), ('limpeza_embalagem', 'azul'),
               ('aguardo', 'verde'), ('rotas', 'petroleo'), ('estoque', 'grafite'),
               ('devolucao', 'laranja')) as x (codigo, cor)
 where s.codigo = x.codigo
   and s.cor is null
   and not exists (select 1 from public.plt_setores o where o.cor = x.cor);

do $validar$
begin
  if not exists (select 1 from public.plt_setores where cor is not null and cor <> all (plt_privado.fn_setor_cores())) then
    alter table public.plt_setores validate constraint plt_setores_cor_ck;
  end if;
end $validar$;

-- ---------------------------------------------------------------------------
-- 4b · a porta da cor (o modelo: plt_fn_setor_qualidade_definir)
-- ---------------------------------------------------------------------------
create or replace function public.plt_fn_setor_cor_definir(p_setor_id bigint, p_cor text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_usuario uuid;
  v_setor   public.plt_setores%rowtype;
  v_outro   public.plt_setores%rowtype;
  v_cor     text := nullif(btrim(coalesce(p_cor, '')), '');
begin
  -- muda a configuração da fábrica — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  v_usuario := plt_privado.fn_usuario_atual();
  if v_usuario is null or not plt_privado.fn_pode('configuracoes.setores.editar') then
    raise exception 'Você não tem a permissão de criar e editar setores.' using errcode = 'insufficient_privilege';
  end if;
  if v_cor is null or v_cor <> all (plt_privado.fn_setor_cores()) then
    raise exception 'Escolha uma das cores da lista.' using errcode = 'check_violation';
  end if;
  select * into v_setor from public.plt_setores where id = p_setor_id for update;
  if not found then
    raise exception 'Este setor não existe.' using errcode = 'no_data_found';
  end if;
  if v_setor.cor is not distinct from v_cor then
    return jsonb_build_object('setor_id', v_setor.id, 'cor', v_cor);
  end if;
  select * into v_outro from public.plt_setores where cor = v_cor and id <> p_setor_id order by id limit 1 for update;

  perform set_config('plt.setor_cor_porta', 'on', true);
  -- a cor em uso: troca as duas no mesmo gesto (o outro fica com a cor de antes deste)
  if v_outro.id is not null then
    update public.plt_setores set cor = v_setor.cor where id = v_outro.id;
  end if;
  update public.plt_setores set cor = v_cor where id = p_setor_id;
  perform set_config('plt.setor_cor_porta', '', true);

  -- D-40: toda atividade gera registro (quem, de que cor, para que cor)
  insert into public.plt_logs_atividade (usuario_id, acao, rota, contexto)
    values (v_usuario, 'setor_cor_alterada', '/configuracoes/setores',
            jsonb_strip_nulls(jsonb_build_object(
              'setor_id', v_setor.id, 'setor', v_setor.nome, 'cor_antes', v_setor.cor, 'cor', v_cor,
              'trocou_com_setor_id', v_outro.id, 'trocou_com_setor', v_outro.nome)));
  return jsonb_strip_nulls(jsonb_build_object('setor_id', v_setor.id, 'cor', v_cor,
                                              'trocou_com_setor_id', v_outro.id, 'cor_do_outro', v_setor.cor));
end;
$$;
comment on function public.plt_fn_setor_cor_definir(bigint, text) is
  'SESSAO-100: troca a cor de referência do setor (um dos 12 nomes de plt_privado.fn_setor_cores). Cor em uso por outro setor: troca as duas. Quem pode criar e editar setores (configuracoes.setores.editar); recusa no modo espião; registra na Auditoria (setor_cor_alterada: de que cor, para que cor, com quem trocou).';
revoke all on function public.plt_fn_setor_cor_definir(bigint, text) from public, anon;
grant execute on function public.plt_fn_setor_cor_definir(bigint, text) to authenticated;

-- ---------------------------------------------------------------------------
-- 5 · a regra das bolinhas, escrita uma vez
-- ---------------------------------------------------------------------------
create or replace function plt_privado.fn_pedido_setores(p_pedido_id bigint, p_a_entregar integer)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  -- SESSAO-100: onde estão as peças do pedido que faltam entregar. Uma entrada por
  -- setor, na ordem do galpão; dentro dela, as etapas com quantas peças. A peça
  -- viva (não arquivada) conta onde está; a que falta liberar (o que falta entregar
  -- menos as vivas) conta no PCP, como "sem_liberar". Nulo = nenhuma (só frete ou
  -- serviço, ou tudo entregue). "pronta" = setor de fim que não é a devolução (a
  -- mesma regra do selo, vw_pedido_prontidao). Filtro do modo espião nas peças.
  with u as (
    select cu.setor_atual_id as setor_id, cu.etapa_atual_id as etapa_id, count(*)::int as n
      from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) cu
     where cu.pedido_id = p_pedido_id and cu.tipo = 'unidade' and cu.arquivado_em is null
     group by 1, 2
  ),
  linhas as (
    select u.setor_id, u.etapa_id, u.n, false as sem_liberar from u
    union all
    select s.id, null::bigint, f.n, true
      from (select greatest(coalesce(p_a_entregar, 0) - coalesce((select sum(u.n) from u), 0), 0)::int as n) f
      join public.plt_setores s on s.codigo = 'pcp'
     where f.n > 0
  ),
  por_setor as (
    select s.id, s.nome, s.cor, s.ordem,
           (s.papel_no_fluxo = 'terminal' and s.codigo <> 'devolucao') as pronta,
           sum(l.n)::int as n,
           jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
                       'etapa', e.nome, 'n', l.n, 'sem_liberar', case when l.sem_liberar then true end))
                     order by l.sem_liberar desc, e.ordem nulls first, e.id) as etapas
      from linhas l
      join public.plt_setores s on s.id = l.setor_id
      left join public.plt_etapas e on e.id = l.etapa_id
     group by s.id
  )
  select jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
                     'setor_id', ps.id, 'nome', ps.nome, 'cor', ps.cor, 'n', ps.n,
                     'pronta', case when ps.pronta then true end, 'etapas', ps.etapas))
                   order by ps.ordem, ps.id)
    from por_setor ps
   where ps.n > 0
$$;
comment on function plt_privado.fn_pedido_setores(bigint, integer) is
  'SESSAO-100: as bolinhas do setor de um pedido — [{setor_id, nome, cor, n, pronta?, etapas:[{etapa?, n, sem_liberar?}]}] na ordem do galpão; a soma de n é o que falta entregar. Nulo = nenhuma. Lida pelas quatro portas das telas de entrega, só para as linhas da página.';
revoke all on function plt_privado.fn_pedido_setores(bigint, integer) from public, anon, authenticated;

-- (a leitura usa o índice que já existe das peças por pedido — plt_cards_pedido_idx; nenhum índice novo)

-- ---------------------------------------------------------------------------
-- 6 · as quatro portas das telas de entrega
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.plt_fn_programacao_candidatos(p_busca text DEFAULT NULL::text, p_estado text DEFAULT NULL::text, p_cidade text DEFAULT NULL::text, p_bairro text DEFAULT NULL::text, p_previsao text DEFAULT NULL::text, p_ordem text DEFAULT NULL::text, p_limite integer DEFAULT 200)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  -- RECRIADA DEPOIS DA TROCA (SESSAO-82b): o selo "Reservado" do pedido ligado a uma reserva
  -- RECRIADA DEPOIS DA TROCA (SESSAO-100): as bolinhas do setor (a chave "setores" só nasce quando há peça)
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
           -- SESSAO-100: o que falta entregar (a soma das bolinhas)
           v.a_entregar,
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
       and plt_privado.fn_pode('rotas.programacao.ver')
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
             -- SESSAO-80: o cliente que saiu da rota por não confirmar a mensagem da véspera — até ser
             -- programado de novo ou entregue (a chave só nasce quando há — E-237)
             || coalesce((select jsonb_build_object('aviso_cliente', jsonb_strip_nulls(jsonb_build_object(
                                   'dia', a.dia_entrega, 'respondido_em', a.removido_da_rota_em,
                                   'conversa_id', a.conversa_id)))
                            from public.plt_avisos_entrega a
                           where a.card_ids @> array[pg.card_id] and a.removido_da_rota_em is not null
                             and a.reprogramado_em is null and a.modo <> 'amostra'
                           order by a.removido_da_rota_em desc limit 1), '{}'::jsonb)
             -- SESSAO-82b: o pedido ligado a uma reserva que vale — o selo "Reservado: dia · caminhão · saída"
             -- e o "Programar na reserva" (a chave só nasce quando há — E-237)
             || coalesce((select jsonb_build_object('reserva', jsonb_build_object(
                                   'id', rv.id, 'dia', rv.dia, 'caminhao_id', rv.caminhao_id, 'rota', rv.rota,
                                   'caminhao_nome', (select cm.nome from public.plt_caminhoes cm where cm.id = rv.caminhao_id),
                                   'vendedor', (select u.nome from public.plt_usuarios u where u.id = rv.vendedor_id)))
                            from (select * from public.plt_vagas where (plt_vagas.espiao is null or plt_vagas.espiao = plt_privado.fn_espiao_atual())) rv
                           where rv.pedido_id = pg.pedido_id and rv.estado = 'aprovada'
                             and plt_privado.fn_vaga_ativa(rv.estado, rv.dia, rv.pedido_id, rv.validade_ate)
                           order by rv.id desc limit 1), '{}'::jsonb)
             -- SESSAO-100: as bolinhas do setor — onde estão as peças que faltam entregar
             -- (a chave só nasce quando há — E-237; só as linhas da página)
             || case when bo.setores is null then '{}'::jsonb
                     else jsonb_build_object('setores', bo.setores) end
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
            from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) e
           where e.card_id = pg.card_id and e.tipo = 'entrega_nao_realizada'
           order by e.ocorrido_em desc, e.id desc
           limit 1
        ) ne on true
        -- SESSAO-100: a regra das bolinhas, escrita uma vez (só as linhas da página)
        left join lateral (select plt_privado.fn_pedido_setores(pg.pedido_id, pg.a_entregar) as setores) bo on true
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
$function$
;
comment on function public.plt_fn_programacao_candidatos(text, text, text, text, text, text, integer) is
  'SESSAO-41 (D-199) · 50 · 53 · 79 · 80 · 100: a aba "Programar" — os pedidos vivos sem programação, filtrados e ordenados no servidor, com as contagens, cidades e bairros. SESSAO-79: sem a retirada (fn_eh_retirada) e com os selos transporte, pronto_ha_dias e nao_entregue. SESSAO-80: + aviso_cliente. SESSAO-100: + setores (as bolinhas do setor). As chaves só nascem quando há.';
revoke all on function public.plt_fn_programacao_candidatos(text, text, text, text, text, text, integer) from public, anon;
grant execute on function public.plt_fn_programacao_candidatos(text, text, text, text, text, text, integer) to authenticated;

CREATE OR REPLACE FUNCTION public.plt_fn_entregas_do_dia(p_data date DEFAULT NULL::date, p_caminhao_id bigint DEFAULT NULL::bigint, p_rota integer DEFAULT NULL::integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
-- RECRIADA DEPOIS DA TROCA (SESSAO-100): as bolinhas do setor, só para quem vê como logística (o entregador não)
declare
  v_usuario   uuid;
  v_logistica boolean;
  v_data      date;
  v_caminhoes jsonb;
  v_caminhao  bigint;
  v_rota      integer;
  v_entregas  jsonb;
  v_paradas   jsonb;
  -- SESSAO-47: o que foi entregue NESTE dia de fato, programado para outro
  v_outro_dia jsonb;
  v_ini       timestamptz;
  v_fim       timestamptz;
begin
  v_usuario := plt_privado.fn_usuario_atual();
  if v_usuario is null then
    raise exception 'Entre na plataforma para ver as entregas.' using errcode = 'insufficient_privilege';
  end if;
  v_logistica := plt_privado.fn_pode('rotas.entregas_do_dia.ver');
  if not v_logistica and not plt_privado.fn_pode('rotas.entregas_do_dia.ver_minhas') then
    raise exception 'Você não tem a permissão de ver as entregas do dia (todas).' using errcode = 'insufficient_privilege';
  end if;
  v_data := coalesce(p_data, (now() at time zone 'America/Fortaleza')::date);

  -- As rotas do dia: a logística vê todas as programadas; o entregador, as da
  -- equipe dele (SESSAO-31 · D-128: a equipe é de cada rota).
  select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'rota', x.rota, 'nome', x.nome, 'placa', x.placa,
                                               'foto', x.foto_caminho, 'equipe', x.equipe, 'entregas', x.n)
                            order by x.nome, x.id, x.rota), '[]'::jsonb)
    into v_caminhoes
    from (
      select cam.id, cam.nome, cam.placa, cam.foto_caminho, pr.rota::int as rota, count(pr.id)::int as n,
             coalesce((select jsonb_agg(u.nome order by u.nome)
                         from (select * from public.plt_programacao_equipes where (plt_programacao_equipes.espiao is null or plt_programacao_equipes.espiao = plt_privado.fn_espiao_atual())) eq join public.plt_usuarios u on u.id = eq.usuario_id
                        where eq.data_entrega = v_data and eq.caminhao_id = cam.id and eq.rota = pr.rota), '[]'::jsonb) as equipe
        from public.plt_caminhoes cam
        join (select * from public.plt_programacoes where (plt_programacoes.espiao is null or plt_programacoes.espiao = plt_privado.fn_espiao_atual())) pr on pr.caminhao_id = cam.id and pr.data_entrega = v_data
       where v_logistica
          or exists (select 1 from (select * from public.plt_programacao_equipes where (plt_programacao_equipes.espiao is null or plt_programacao_equipes.espiao = plt_privado.fn_espiao_atual())) eq
                      where eq.data_entrega = v_data and eq.caminhao_id = cam.id and eq.rota = pr.rota
                        and eq.usuario_id = v_usuario)
       group by cam.id, pr.rota
    ) x;

  select (t.c ->> 'id')::bigint, (t.c ->> 'rota')::int into v_caminhao, v_rota
    from jsonb_array_elements(v_caminhoes) with ordinality as t(c, i)
   where (p_caminhao_id is null or (t.c ->> 'id')::bigint = p_caminhao_id)
     and (p_rota is null or (t.c ->> 'rota')::int = p_rota)
   order by t.i
   limit 1;

  select coalesce(jsonb_agg(e order by (e ->> 'posicao')::int), '[]'::jsonb) into v_entregas
    from (
      select jsonb_build_object(
               'posicao', row_number() over (order by pr.ordem nulls last, p.numero),
               -- SESSAO-39 (D-174): a ordem salva — a tela numera como "Já programadas"
               'ordem', pr.ordem,
               'card_id', pc.id, 'pedido_id', p.id, 'numero', p.numero,
               'cliente_nome', coalesce(c.nome, ''), 'telefone', c.fone,
               'endereco', ee.endereco, 'numero_endereco', ee.numero, 'complemento', ee.complemento,
               'bairro', ee.bairro, 'cidade', ee.cidade, 'uf', ee.uf,
               'latitude', g.latitude, 'longitude', g.longitude,
               -- SESSAO-45: o CEP vai ao Google Maps/Waze; o ponto marcado à mão manda na navegação
               'cep', ee.cep, 'geo_manual', coalesce(g.fonte = 'manual', false),
               'obs', p.obs, 'detalhe', pr.detalhe, 'data_prevista', plt_privado.fn_data_entrega(p.id, p.data_prevista),
               'itens', coalesce(i.itens, '[]'::jsonb), 'unidades', coalesce(i.unidades, 0),
               'volumes', coalesce(i.volumes, 0),
               -- SESSAO-38 (D-156): o programado pode ainda estar em produção.
               'estado', pp.estado, 'pronto', coalesce(pp.pronto, true),
               'prontas', coalesce(pp.unidades_prontas, 0), 'a_entregar', coalesce(pp.a_entregar, 0),
               -- SESSAO-47: o dia REAL da entrega (a projeção do card), quando ela
               -- foi REGISTRADA (o "desfazer do dia" conta por aqui) e quando o
               -- pedido chegou à plataforma (o limite do "entregue no dia...")
               'entregue_em', pc.entrega_em, 'entregue_por', ue.nome,
               'entregue_no_dia', plt_privado.fn_dia_da_entrega(pc.entrega_em),
               'entrega_registrada_em', ent.registrado_em,
               'chegou_em', pc.criado_em,
               -- SESSAO-41 (D-195): a entrega foi PARCIAL
               'entrega_parcial', coalesce((ent.dados ->> 'parcial')::boolean, false),
               'entregue_por_gente', ent.usuario_id is not null,
               'comprovantes', (select count(*) from (select * from public.plt_anexos where (plt_anexos.espiao is null or plt_anexos.espiao = plt_privado.fn_espiao_atual())) a where a.card_id = pc.id and a.removido_em is null),
               'comentarios', coalesce((select jsonb_agg(jsonb_build_object('texto', cm.observacao, 'por', uc.nome, 'em', cm.ocorrido_em)
                                                         order by cm.id desc)
                                          from (select * from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) ev
                                                 where ev.card_id = pc.id and ev.tipo = 'comentario_adicionado'
                                                 order by ev.id desc limit 5) cm
                                          left join public.plt_usuarios uc on uc.id = cm.usuario_id), '[]'::jsonb)
             )
             -- SESSAO-53: o pedido entregue em parte — "Entregue em parte (N de M)" e quantos seguem na
             -- fábrica (a chave só nasce quando há — E-237)
             || case when ep.card_id is null then '{}'::jsonb
                     else jsonb_build_object('entregue_em_parte', ep.selo) end
             -- SESSAO-100: as bolinhas do setor (só a logística; a chave só nasce quando há)
             || case when bo.setores is null then '{}'::jsonb
                     else jsonb_build_object('setores', bo.setores) end
             as e
        from (select * from public.plt_programacoes where (plt_programacoes.espiao is null or plt_programacoes.espiao = plt_privado.fn_espiao_atual())) pr
        join (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) pc on pc.id = pr.card_id and pc.tipo = 'pedido'
        join public.pedidos p on p.id = pc.pedido_id
        left join public.clientes c on c.id = p.cliente_id
      left join plt_privado.vw_endereco_entrega ee on ee.pedido_id = p.id
        left join public.plt_geocache g
               on g.chave = md5(lower(plt_privado.fn_endereco_geocodificavel(ee.endereco, ee.numero, ee.bairro, ee.cidade, ee.uf, ee.cep)))
        left join (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) ent on ent.id = pc.entrega_evento_id
        left join public.plt_usuarios ue on ue.id = ent.usuario_id
        left join plt_privado.vw_pedido_prontidao pp on pp.card_id = pc.id
        -- SESSAO-53: a regra do selo, pela chave primária do card do pedido (só as linhas da página)
        left join plt_privado.vw_entregue_em_parte ep on ep.card_id = pc.id
        -- SESSAO-100: a regra das bolinhas, escrita uma vez (só a logística; o que ainda não foi entregue)
        left join lateral (select case when v_logistica and pc.entrega_evento_id is null
                                       then plt_privado.fn_pedido_setores(p.id, pp.a_entregar) end as setores) bo on true
        left join lateral (
          -- D-63: o frete não aparece; os volumes vêm do cadastro do Tiny (vazio ou 0 = 1 por móvel).
          select jsonb_agg(jsonb_build_object('descricao', coalesce(nullif(btrim(v.descricao), ''), 'Item sem descrição'),
                                              'quantidade', v.unidades,
                                              'volumes', v.unidades * x.vol) order by v.seq) as itens,
                 sum(v.unidades)::int as unidades,
                 sum(v.unidades * x.vol)::int as volumes
            from plt_privado.vw_itens_producao v
            cross join lateral (
              select greatest(coalesce(nullif(regexp_replace(coalesce(pr2.raw ->> 'qtd_volumes', ''), '[^0-9]', '', 'g'), '')::int, 1), 1) as vol
                from (select plt_privado.fn_produto_do_item(v.codigo, v.descricao) as tiny_id) t
                left join public.produtos pr2 on pr2.tiny_id = t.tiny_id
            ) x
           where v.pedido_id = p.id and not v.eh_frete and v.unidades > 0
        ) i on true
       where pr.data_entrega = v_data and pr.caminhao_id = v_caminhao and pr.rota = v_rota
         -- SESSAO-38 (ajuste): a entrega do dia aparece mesmo quando o card saiu com ela
         and (pc.arquivado_em is null or pc.entrega_evento_id is not null)
    ) s;

  -- SESSAO-41 (D-196): as paradas avulsas da rota, na mesma ordem dos pedidos
  select coalesce(jsonb_agg(plt_privado.fn_parada_json(pa)
                            -- SESSAO-50 (bloco C): quem pode editar — a logística, ou quem pôs a
                            -- parada; só a pendente (a regra da porta de salvar) — o "Editar" da tela
                            || jsonb_build_object('pode_editar', pa.situacao = 'pendente'
                                                  and (v_logistica or pa.criada_por = v_usuario))
                            order by pa.ordem nulls last, pa.id), '[]'::jsonb)
    into v_paradas
    from (select * from public.plt_paradas_avulsas where (plt_paradas_avulsas.espiao is null or plt_paradas_avulsas.espiao = plt_privado.fn_espiao_atual())) pa
   where pa.data_entrega = v_data and pa.caminhao_id = v_caminhao and pa.rota = v_rota and pa.removida_em is null;

  -- SESSAO-47: os pedidos cujo dia REAL de entrega é este, programados para
  -- OUTRO dia (a logística vê todos; o entregador, os das rotas da equipe
  -- dele). A parada continua também na rota em que estava programada — é lá
  -- que quem registrou desfaz. Pelo índice do dia da entrega; teto de 100.
  v_ini := v_data::timestamp at time zone 'America/Fortaleza';
  v_fim := (v_data + 1)::timestamp at time zone 'America/Fortaleza';
  select coalesce(jsonb_agg(x.e order by x.em, x.numero), '[]'::jsonb) into v_outro_dia
    from (
      select pc.entrega_em as em, p.numero,
             jsonb_build_object(
               'card_id', pc.id, 'pedido_id', p.id, 'numero', p.numero,
               'cliente_nome', coalesce(c.nome, ''),
               'entregue_em', pc.entrega_em, 'entrega_registrada_em', ent.registrado_em,
               'entregue_por', ue.nome, 'entregue_por_gente', ent.usuario_id is not null,
               'entrega_parcial', coalesce((ent.dados ->> 'parcial')::boolean, false),
               'programado_para', pr.data_entrega, 'caminhao_nome', cam.nome, 'rota', pr.rota::int) as e
        from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) pc
        join (select * from public.plt_programacoes where (plt_programacoes.espiao is null or plt_programacoes.espiao = plt_privado.fn_espiao_atual())) pr on pr.card_id = pc.id
        join public.pedidos p on p.id = pc.pedido_id
        left join public.clientes c on c.id = p.cliente_id
        left join public.plt_caminhoes cam on cam.id = pr.caminhao_id
        left join (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) ent on ent.id = pc.entrega_evento_id
        left join public.plt_usuarios ue on ue.id = ent.usuario_id
       where pc.tipo = 'pedido'
         and pc.entrega_em >= v_ini and pc.entrega_em < v_fim
         and pr.data_entrega <> v_data
         and (v_logistica
              or exists (select 1 from (select * from public.plt_programacao_equipes where (plt_programacao_equipes.espiao is null or plt_programacao_equipes.espiao = plt_privado.fn_espiao_atual())) eq
                          where eq.data_entrega = pr.data_entrega and eq.caminhao_id = pr.caminhao_id
                            and eq.rota = pr.rota and eq.usuario_id = v_usuario))
       order by pc.entrega_em, p.numero
       limit 100
    ) x;

  return jsonb_build_object('data', v_data, 'caminhao_id', v_caminhao, 'rota', v_rota, 'caminhoes', v_caminhoes,
                            'entregas', v_entregas, 'paradas_avulsas', v_paradas, 'sou_logistica', v_logistica,
                            'entregues_de_outro_dia', v_outro_dia);
end;
$function$
;
comment on function public.plt_fn_entregas_do_dia(date, bigint, integer) is
  'SESSAO-30/31/38: as entregas do dia de uma rota (o entregador vê as da equipe dele; a logística escolhe). SESSAO-39 (D-174): + a ordem salva de cada parada. SESSAO-100: + setores (as bolinhas do setor), só para quem vê como logística; a chave só nasce quando há.';
revoke all on function public.plt_fn_entregas_do_dia(date, bigint, integer) from public, anon;
grant execute on function public.plt_fn_entregas_do_dia(date, bigint, integer) to authenticated;

-- as de tabela: coluna nova = apagar e criar (E-17), com quem executa igual a antes
drop function if exists public.plt_fn_programadas(boolean, date, bigint, integer, integer, text);
CREATE FUNCTION public.plt_fn_programadas(p_entregues boolean DEFAULT false, p_data date DEFAULT NULL::date, p_caminhao_id bigint DEFAULT NULL::bigint, p_limite integer DEFAULT 50, p_deslocamento integer DEFAULT 0, p_busca text DEFAULT NULL::text)
 RETURNS TABLE(card_id bigint, pedido_id bigint, numero integer, cliente_nome text, endereco text, numero_endereco text, complemento text, bairro text, cidade text, uf text, geo_chave text, latitude double precision, longitude double precision, geo_resolvido boolean, endereco_geocodificavel text, geo_consultado_em timestamp with time zone, cep text, geo_manual boolean, geo_aproximado text, total_unidades integer, itens jsonb, data_prevista date, programacao_data date, caminhao_id bigint, caminhao_nome text, caminhao_placa text, rota integer, ordem integer, entregue_em timestamp with time zone, detalhe text, equipe text[], estado text, unidades_prontas integer, unidades_liberadas integer, contagem_total bigint, entregue_em_parte jsonb, nao_avisar boolean, aviso jsonb, rota_aviso jsonb, setores jsonb)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  -- RECRIADA DEPOIS DA TROCA (SESSAO-100): a coluna setores (as bolinhas do setor; nulo nas entregues e no pedido só de frete)
  with base as (
    select pc.id                         as card_id,
           p.id                          as pedido_id,
           p.numero,
           coalesce(c.nome, '')          as cliente_nome,
           ee.endereco,
           ee.numero                      as numero_endereco,
           ee.complemento,
           ee.bairro,
           ee.cidade,
           ee.uf,
           ee.cep,
           plt_privado.fn_endereco_geocodificavel(
             ee.endereco, ee.numero, ee.bairro, ee.cidade, ee.uf, ee.cep) as endereco_geocodificavel,
           coalesce(i.total_unidades, 0) as total_unidades,
           coalesce(i.itens, '[]'::jsonb) as itens,
           plt_privado.fn_data_entrega(p.id, p.data_prevista) as data_prevista,
           pr.data_entrega               as programacao_data,
           cam.id                        as caminhao_id,
           cam.nome                      as caminhao_nome,
           cam.placa                     as caminhao_placa,
           pr.rota::int                  as rota,
           pr.ordem,
           -- SESSAO-47: o dia REAL da entrega (a projeção do card)
           pc.entrega_em                 as entregue_em,
           pr.detalhe,
           eq.nomes                      as equipe,
           pp.estado,
           pp.unidades_prontas,
           pp.unidades_liberadas,
           -- SESSAO-100: o que falta entregar (a soma das bolinhas)
           pp.a_entregar,
           -- SESSAO-53: a marca da entrega parcial (a conta só é feita para quem tem)
           pc.parcial_evento_id,
           -- SESSAO-80: o "Não avisar" do pedido
           pr.nao_avisar
      from (select * from public.plt_programacoes where (plt_programacoes.espiao is null or plt_programacoes.espiao = plt_privado.fn_espiao_atual())) pr
      join (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) pc on pc.id = pr.card_id
      join public.pedidos p on p.id = pc.pedido_id
      left join public.clientes c on c.id = p.cliente_id
      left join plt_privado.vw_endereco_entrega ee on ee.pedido_id = p.id
      left join public.plt_caminhoes cam on cam.id = pr.caminhao_id
      left join plt_privado.vw_pedido_prontidao pp on pp.card_id = pc.id
      left join lateral (
        select coalesce(sum(v.unidades), 0)::int as total_unidades,
               jsonb_agg(jsonb_build_object('descricao', coalesce(nullif(btrim(v.descricao), ''), 'Item sem descrição'),
                                            'quantidade', v.unidades) order by v.seq)
                 filter (where not v.eh_frete and v.unidades > 0) as itens
          from plt_privado.vw_itens_producao v where v.pedido_id = p.id
      ) i on true
      -- SESSAO-37 (pedido do dono, 19/10): a equipe da rota aparece no card
      left join lateral (
        select array_agg(u.nome order by u.nome) as nomes
          from (select * from public.plt_programacao_equipes where (plt_programacao_equipes.espiao is null or plt_programacao_equipes.espiao = plt_privado.fn_espiao_atual())) pe
          join public.plt_usuarios u on u.id = pe.usuario_id
         where pe.data_entrega = pr.data_entrega
           and pe.caminhao_id = pr.caminhao_id
           and pe.rota = pr.rota
      ) eq on true
     where pc.tipo = 'pedido'
       -- SESSAO-38: o card que saiu com a entrega (pedido nunca lançado) ainda
       -- conta no histórico das entregues
       and (pc.arquivado_em is null
            or (coalesce(p_entregues, false) and pc.entrega_evento_id is not null))
       and (p_data is null or pr.data_entrega = p_data)
       and (p_caminhao_id is null or pr.caminhao_id = p_caminhao_id)
       -- SESSAO-47: entregue = tem entrega vigente (a projeção do card)
       and (case when coalesce(p_entregues, false) then pc.entrega_evento_id is not null
                 else pc.entrega_evento_id is null end)
  ),
  -- SESSAO-41 · D-199: a busca (como nos quadros — nº do pedido que começa com,
  -- ou o nome que contém, sem acento) acha a ROTA: o pedido que bate (cliente,
  -- endereço, bairro, cidade, móvel) ou a parada avulsa dela (título, endereço,
  -- observação) — e a rota aparece INTEIRA (mapa e ordem não se quebram).
  f as (select * from plt_privado.fn_filtro_do_quadro(p_busca)),
  rotas_que_batem as (
    select b.programacao_data, b.caminhao_id, b.rota
      from base b, f
     where f.ativo
       and ((f.numero is not null and b.numero::text like f.numero || '%')
            or (f.nome is not null
                and plt_privado.fn_nome_comparavel(concat_ws('|',
                      b.cliente_nome, b.endereco, b.bairro, b.cidade,
                      (select string_agg(x.item->>'descricao', '|')
                         from jsonb_array_elements(b.itens) as x(item))))
                    like '%' || f.nome || '%'))
    union
    select pa.data_entrega, pa.caminhao_id, pa.rota::int
      from (select * from public.plt_paradas_avulsas where (plt_paradas_avulsas.espiao is null or plt_paradas_avulsas.espiao = plt_privado.fn_espiao_atual())) pa, f
     where f.nome is not null
       and pa.removida_em is null
       and (p_data is null or pa.data_entrega = p_data)
       and (p_caminhao_id is null or pa.caminhao_id = p_caminhao_id)
       and plt_privado.fn_nome_comparavel(concat_ws('|', pa.titulo, pa.endereco, pa.observacao))
           like '%' || f.nome || '%'
  )
  select b.card_id, b.pedido_id, b.numero, b.cliente_nome,
         b.endereco, b.numero_endereco, b.complemento, b.bairro, b.cidade, b.uf,
         case when b.endereco_geocodificavel is null then null
              else md5(lower(b.endereco_geocodificavel)) end as geo_chave,
         g.latitude, g.longitude, g.resolvido as geo_resolvido,
         b.endereco_geocodificavel, g.consultado_em as geo_consultado_em,
         -- SESSAO-45: o CEP vai junto ao Google Maps (a navegação é SEMPRE pelo endereço);
         -- o ponto marcado à mão e o ponto APROXIMADO (pelo CEP, bairro ou cidade) aparecem no cartão
         b.cep, coalesce(g.fonte = 'manual', false) as geo_manual,
         case when left(g.fonte, 6) = 'aprox_' then substr(g.fonte, 7) end as geo_aproximado,
         b.total_unidades, b.itens, b.data_prevista,
         b.programacao_data, b.caminhao_id, b.caminhao_nome, b.caminhao_placa,
         b.rota, b.ordem, b.entregue_em, b.detalhe,
         coalesce(b.equipe, '{}'::text[]) as equipe,
         b.estado, b.unidades_prontas, b.unidades_liberadas,
         count(*) over () as contagem_total,
         -- SESSAO-53: "Entregue em parte (N de M)" e quantos seguem na fábrica (nulo = não há).
         -- Subconsulta na lista de saída: o banco só a calcula para as linhas que SAEM (depois
         -- da ordem e do limite), e só para o pedido que tem entrega parcial.
         case when b.parcial_evento_id is not null
              then (select ep.selo from plt_privado.vw_entregue_em_parte ep where ep.card_id = b.card_id) end as entregue_em_parte,
         -- SESSAO-80: o "Não avisar", o selo da mensagem da véspera e a rota (o "Sai às",
         -- a janela, os removidos) — só para as linhas que SAEM, pelos índices novos
         b.nao_avisar,
         case when not coalesce(p_entregues, false)
              then plt_privado.fn_aviso_selo(b.card_id, b.programacao_data, b.nao_avisar) end as aviso,
         case when not coalesce(p_entregues, false)
              then plt_privado.fn_aviso_rota(b.programacao_data, b.caminhao_id, b.rota) end as rota_aviso,
         -- SESSAO-100: as bolinhas do setor — só para as linhas que SAEM
         case when not coalesce(p_entregues, false)
              then plt_privado.fn_pedido_setores(b.pedido_id, b.a_entregar) end as setores
    from base b
    left join public.plt_geocache g
           on b.endereco_geocodificavel is not null
          and g.chave = md5(lower(b.endereco_geocodificavel))
   where plt_privado.fn_pode_alguma(array['rotas.programacao.ver', 'rotas.entregas.ver', 'rotas.entregas_do_dia.ver'])
     and (not (select f.ativo from f)
          or (b.programacao_data, b.caminhao_id, b.rota) in (select * from rotas_que_batem))
   order by case when coalesce(p_entregues, false) then null else b.programacao_data end asc,
            case when coalesce(p_entregues, false) then b.programacao_data end desc,
            b.caminhao_nome, b.caminhao_id, b.rota, b.ordem nulls last, b.numero
   limit least(greatest(coalesce(p_limite, 50), 1), 200)
  offset greatest(coalesce(p_deslocamento, 0), 0);
$function$
;
comment on function public.plt_fn_programadas(boolean, date, bigint, integer, integer, text) is
  'As programações (D-111), paginadas: as não entregues (dia mais perto primeiro) ou, com p_entregues, o histórico; por dia, caminhão e rota (D-128), com a equipe, o estado do pedido (D-156), o CEP e o ponto (D-221), o dia real da entrega (SESSAO-47) e a busca que acha a rota inteira (D-199). SESSAO-53: + entregue_em_parte (jsonb; nulo = não há). SESSAO-80: + nao_avisar, aviso (o selo da mensagem da véspera) e rota_aviso (o "Sai às", a janela e os clientes removidos por não confirmar). SESSAO-100: + setores (as bolinhas do setor; nulo nas entregues).';
revoke all on function public.plt_fn_programadas(boolean, date, bigint, integer, integer, text) from public, anon;
grant execute on function public.plt_fn_programadas(boolean, date, bigint, integer, integer, text) to authenticated, service_role;

drop function if exists public.plt_fn_rotas(text, text, integer, integer);
CREATE FUNCTION public.plt_fn_rotas(p_situacao text DEFAULT NULL::text, p_busca text DEFAULT NULL::text, p_limite integer DEFAULT 20, p_deslocamento integer DEFAULT 0)
 RETURNS TABLE(card_id bigint, pedido_id bigint, numero integer, cliente_nome text, telefone text, endereco text, numero_endereco text, complemento text, bairro text, cidade text, uf text, obs text, data_prevista date, total_unidades integer, unidades_em_rotas integer, situacao_entrega text, entregue_em timestamp with time zone, entregue_por text, lancado_em timestamp with time zone, programacao_data date, caminhao_id bigint, caminhao_nome text, caminhao_placa text, caminhao_foto text, estado text, unidades_prontas integer, unidades_liberadas integer, contagem_total bigint, setores jsonb)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  -- RECRIADA DEPOIS DA TROCA (SESSAO-100): a coluna setores (as bolinhas do setor; nulo na entregue e no pedido só de frete)
  -- SESSAO-76c: a leitura principal da tela recusa com a frase
  select plt_privado.fn_exigir(array['rotas.entregas.ver'], 'Você não tem a permissão de ver as entregas.');
  with rotas as (
    select s.id from public.plt_setores s where s.codigo = 'rotas'
  ),
  base as (
    select pc.id                        as card_id,
           p.id                         as pedido_id,
           p.numero,
           coalesce(c.nome, '')         as cliente_nome,
           c.fone                       as telefone,
           ee.endereco,
           ee.numero                     as numero_endereco,
           ee.complemento,
           ee.bairro,
           ee.cidade,
           ee.uf,
           p.obs,
           plt_privado.fn_data_entrega(p.id, p.data_prevista) as data_prevista,
           coalesce(pp.total_unidades, 0) as total_unidades,
           coalesce(u.em_rotas, 0)       as unidades_em_rotas,
           -- SESSAO-47: o dia REAL da entrega (a projeção do card)
           pc.entrega_em                 as entregue_em,
           ent_nome.nome                 as entregue_por,
           pc.lancado_rotas_em           as lancado_em,
           pr.data_entrega               as programacao_data,
           cam.id                        as caminhao_id,
           cam.nome                      as caminhao_nome,
           cam.placa                     as caminhao_placa,
           cam.foto_caminho              as caminhao_foto,
           pp.estado,
           coalesce(pp.unidades_prontas, 0)   as unidades_prontas,
           coalesce(pp.unidades_liberadas, 0) as unidades_liberadas,
           -- SESSAO-100: o que falta entregar (a soma das bolinhas)
           coalesce(pp.a_entregar, 0)    as a_entregar
      from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) pc
      join public.pedidos p on p.id = pc.pedido_id
      left join public.clientes c on c.id = p.cliente_id
      left join plt_privado.vw_endereco_entrega ee on ee.pedido_id = p.id
      left join plt_privado.vw_pedido_prontidao pp on pp.card_id = pc.id
      left join plt_privado.vw_pedidos_para_rota cand on cand.card_id = pc.id
      left join lateral (
        select count(*)::int as em_rotas
          from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) cu
         where cu.pedido_id = p.id and cu.tipo = 'unidade'
           and cu.arquivado_em is null
           and cu.setor_atual_id in (select id from rotas)
      ) u on true
      left join lateral (
        select e.ocorrido_em, e.usuario_id
          from (select * from public.plt_eventos where (plt_eventos.espiao is null or plt_eventos.espiao = plt_privado.fn_espiao_atual())) e
         where e.id = pc.entrega_evento_id
         order by e.ocorrido_em desc limit 1
      ) ent on true
      left join public.plt_usuarios ent_nome on ent_nome.id = ent.usuario_id
      left join (select * from public.plt_programacoes where (plt_programacoes.espiao is null or plt_programacoes.espiao = plt_privado.fn_espiao_atual())) pr on pr.card_id = pc.id
      left join public.plt_caminhoes cam on cam.id = pr.caminhao_id
     where pc.tipo = 'pedido' and pc.arquivado_em is null
       -- só a situação pedida (o entregue não varre o "a entregar" e vice-versa)
       and (p_situacao is null
            or (p_situacao = 'entregue') = (pc.entrega_evento_id is not null))
       -- D-45 (o lançado) + SESSAO-38 (D-156): o programado e o candidato pronto
       and (pc.lancado_rotas_em is not null
            or pr.card_id is not null
            or (cand.card_id is not null and cand.pronto))
       -- ↪️ 06/11/2026 (D-267): o "a entregar" é de pedido que ainda existe no
       -- Tiny — o cancelado (ou excluído) lá sai daqui na hora, mesmo lançado ou
       -- programado (a entrega dele é recusada; a Programação e a Expedição já
       -- o tiram pela regra do vivo). O que já foi entregue fica no histórico.
       -- (o "começa com canc" na frente poupa a função por linha — E-166)
       and (pc.entrega_evento_id is not null
            or (not (lower(coalesce(p.situacao, '')) like 'canc%'
                     and plt_privado.fn_situacao_normalizada(p.situacao) = 'cancelado')
                and not exists (select 1 from public.plt_pedidos_excluidos_tiny x
                                 where x.pedido_id = p.id)
                -- SESSAO-50: o cancelado pela plataforma sai na hora (o Tiny confirma depois)
                and pc.cancelado_plataforma_em is null))
  )
  select b.card_id, b.pedido_id, b.numero, b.cliente_nome, b.telefone,
         b.endereco, b.numero_endereco, b.complemento, b.bairro, b.cidade, b.uf,
         b.obs, b.data_prevista, b.total_unidades, b.unidades_em_rotas,
         case when b.entregue_em is not null then 'entregue' else 'pronta' end as situacao_entrega,
         b.entregue_em, b.entregue_por, b.lancado_em,
         b.programacao_data, b.caminhao_id, b.caminhao_nome, b.caminhao_placa, b.caminhao_foto,
         case when b.entregue_em is not null then 'entregue' else b.estado end as estado,
         b.unidades_prontas, b.unidades_liberadas,
         count(*) over () as contagem_total,
         -- SESSAO-100: as bolinhas do setor — só para as linhas que SAEM
         case when b.entregue_em is null then plt_privado.fn_pedido_setores(b.pedido_id, b.a_entregar) end as setores
    from base b
   where plt_privado.fn_pode('rotas.entregas.ver')
     and (p_situacao is null
          or (case when b.entregue_em is not null then 'entregue' else 'pronta' end) = p_situacao)
     and (p_busca is null or btrim(p_busca) = ''
          or b.numero::text like btrim(p_busca) || '%'
          or b.cliente_nome ilike '%' || btrim(p_busca) || '%')
   order by (b.entregue_em is not null),
            coalesce(b.programacao_data, b.data_prevista) asc nulls last,
            b.numero
   limit least(greatest(coalesce(p_limite, 20), 1), 100)
  offset greatest(coalesce(p_deslocamento, 0), 0);
$function$
;
comment on function public.plt_fn_rotas(text, text, integer, integer) is
  'SESSAO-11/15/30/38: ROTAS → Entregas. SESSAO-38 (D-156): "a entregar" = o lançado + o programado (pronto ou não) + o candidato pronto ainda sem programação; com estado/prontas/liberadas. SESSAO-100: + setores (as bolinhas do setor; nulo na entregue).';
revoke all on function public.plt_fn_rotas(text, text, integer, integer) from public, anon;
grant execute on function public.plt_fn_rotas(text, text, integer, integer) to authenticated;

-- ---------------------------------------------------------------------------
-- 7 · o sinal ao vivo
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION plt_privado.fn_avisar_eventos()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
-- RECRIADA DEPOIS DA TROCA (SESSAO-100): o sinal próprio "setores" no canal rotas quando a peça de pedido anda
declare
  v_areas   text[];
  v_area    text;
  v_setores bigint[];
  v_setor   bigint;
begin
  select array_agg(distinct a) into v_areas
    from (
      select case s.codigo
               when 'aguardo' then 'aguardo'
               when 'rotas'   then 'rotas'
               when 'pcp'     then 'pcp'
             end as a
        from novos n
        left join public.plt_cards c on c.id = n.card_id
        join public.plt_setores s on s.id in (n.setor_origem_id, n.setor_destino_id, c.setor_atual_id)
      union all
      select 'pcp' from novos n join public.plt_cards c on c.id = n.card_id where c.tipo in ('pedido', 'reposicao')
      union all
      select 'aguardo' from novos n where n.tipo in ('pedido_lancado_rotas', 'peca_alocada', 'unidade_desvinculada')
      union all
      select 'rotas' from novos n
       where n.tipo in ('pedido_lancado_rotas', 'pedido_entregue', 'entrega_desfeita', 'entrega_nao_realizada',
                        'pedido_devolvido', 'comentario_adicionado', 'anexo_adicionado', 'pedido_cancelado')
      -- SESSAO-31: o avulso mexe no PCP (a aba Lançamento manual).
      union all
      select 'pcp' from novos n join public.plt_cards c on c.id = n.card_id where c.tipo = 'avulso'
      -- SESSAO-32: a peça foi para / saiu de DANIFICADO (ou mexeram nela lá).
      union all
      select 'danificados' from novos n
        left join public.plt_cards c on c.id = n.card_id
        join public.plt_etapas et on et.id in (n.etapa_origem_id, n.etapa_destino_id, c.etapa_atual_id)
       where et.eh_danificado
      -- SESSAO-32: todo fato de card mexe nos painéis (Visão do dia, metas).
      union all
      select 'painel' from novos n where n.card_id is not null
    ) x
   where a is not null;
  if v_areas is not null then
    foreach v_area in array v_areas loop
      perform plt_privado.fn_avisar(v_area);
    end loop;
  end if;

  -- SESSAO-100: a peça de PEDIDO mudou de setor ou de etapa, foi liberada, voltou ao PCP,
  -- foi cancelada, alocada ou trocada — o sinal PRÓPRIO "setores" no canal rotas: só as
  -- telas que mostram a bolinha ouvem (o celular do entregador não relê por isso).
  if exists (select 1 from novos n join public.plt_cards c on c.id = n.card_id
              where c.tipo = 'unidade'
                and (c.pedido_id is not null or n.tipo in ('card_voltou_pcp', 'unidade_desvinculada', 'peca_reaproveitada_pcp'))
                and n.tipo in ('card_criado', 'movimentacao_setor', 'movimentacao_etapa', 'card_arquivado', 'card_desarquivado',
                               'card_voltou_pcp', 'peca_reaproveitada_pcp', 'fabricacao_cancelada', 'fabricacao_retomada',
                               'peca_alocada', 'unidade_desvinculada', 'peca_vinculada', 'peca_trocada')) then
    perform plt_privado.fn_avisar_evento('rotas', 'setores');
  end if;

  -- SESSAO-31 (Lei §4): o quadro de cada setor de produção tocado.
  select array_agg(distinct s.id) into v_setores
    from novos n
    left join public.plt_cards c on c.id = n.card_id
    join public.plt_setores s on s.id in (n.setor_origem_id, n.setor_destino_id, c.setor_atual_id)
                              and s.papel_no_fluxo = 'producao';
  if v_setores is not null then
    foreach v_setor in array v_setores loop
      perform plt_privado.fn_avisar('setor_' || v_setor);
    end loop;
  end if;

  -- SESSAO-32 (Lei §4): a presença pelo gesto — quem fez o fato foi visto agora.
  insert into public.plt_presencas (usuario_id, visto_em)
    select distinct n.usuario_id, now() from novos n
     where n.usuario_id is not null
       and exists (select 1 from public.plt_usuarios u where u.id = n.usuario_id)
  on conflict (usuario_id) do update set visto_em = excluded.visto_em;
  return null;
end;
$function$
;
