-- ============================================================================
-- SESSAO-74 · 5 de 5 · A CONVERSÃO DAS PESSOAS — o ÚNICO arquivo que grava dados
--
-- AUTORIZAÇÃO DO DONO: "Pode converter cada uma, porém deixa um agente fazer uma
-- investigação gigante do que cada pessoa utiliza no dia a dia para que nenhuma
-- permissão atual seja removida afetando o trabalho. Os admins terão quase
-- permissão total, não irá mudar nada de hoje." — dono, 08/12/2026, no Cowork,
-- confirmada na SESSAO-74. Fonte: a investigação de uso de 08/12/2026.
--
-- Grava: as áreas, os cargos padrão e, em cada pessoa, o cargo, as áreas e os
-- ajustes. Não apaga nada e não mexe em papel, super_admin, modulos, setores,
-- PIN nem na conta de tablet. Só converte quem AINDA NÃO TEM cargo: rodar de
-- novo não muda nada, nem desfaz o que já foi ajustado pela tela.
-- ============================================================================

-- As regras antigas que valem para uma pessoa (lê as colunas antigas: é núcleo).
create or replace function plt_privado.fn_regras_de_hoje(p_usuario uuid) returns text[]
language sql stable security definer set search_path = '' as $$
  with u as (
    select x.*,
           exists (select 1 from public.plt_usuario_setores us where us.usuario_id = x.id and us.lider_do_setor) as lidera,
           exists (select 1 from public.plt_usuario_setores us join public.plt_setores s on s.id = us.setor_id
                    where us.usuario_id = x.id and s.papel_no_fluxo in ('entrada', 'terminal')) as tem_fim,
           exists (select 1 from public.plt_usuario_setores us join public.plt_setores s on s.id = us.setor_id
                    where us.usuario_id = x.id and s.papel_no_fluxo = 'entrada') as tem_pcp
      from public.plt_usuarios x where x.id = p_usuario
  )
  select array_remove(array[
    'todos',
    case when not u.conta_tablet then 'pessoa' end,
    case when u.papel = 'admin' then 'admin' end,
    case when u.papel = 'admin' and u.super_admin then 'super' end,
    case when u.papel = 'lider' or u.lidera then 'lider' end,
    case when u.papel = 'lider' or (u.lidera and u.papel <> 'logistica') then 'fila' end,
    case when u.papel in ('admin', 'logistica')
           or (u.tem_fim and not ('entregas' = any (u.modulos) and not 'fabrica' = any (u.modulos))) then 'logistica' end,
    case when u.papel = 'logistica' then 'nivel_logistica' end,
    case when u.papel = 'producao' then 'nivel_producao' end,
    case when u.papel <> 'logistica' and not u.conta_tablet then 'executor' end,
    -- o nível logística nunca abriu dashboards: a tela o mandava de volta; sem módulo
    -- nenhum é o cadastro que nasceu sem escolha — o padrão é a fábrica
    case when (u.papel = 'admin' or 'fabrica' = any (u.modulos) or cardinality(u.modulos) = 0) and u.papel <> 'logistica' and not u.conta_tablet then 'fabrica' end,
    case when u.papel = 'admin' or 'comercial' = any (u.modulos) then 'comercial' end,
    case when 'entregas' = any (u.modulos) then 'entregas' end,
    case when 'tv' = any (u.modulos) then 'tv' end,
    case when u.pode_auxiliar then 'auxiliar' end,
    case when u.tem_pcp then 'pcp' end,
    case when u.conta_tablet then 'tablet' end,
    case when u.papel <> 'admin' and 'tv' = any (u.modulos) and not (u.modulos && array['fabrica', 'comercial', 'entregas']::text[]) then 'so_tv' end,
    case when u.papel <> 'admin' and 'entregas' = any (u.modulos) and not 'fabrica' = any (u.modulos) then 'so_entregas' end
  ], null) from u
$$;

create or replace function plt_privado.fn_permissoes_de_hoje(p_usuario uuid) returns text[]
language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(distinct c order by c), '{}')
    from unnest(plt_privado.fn_regras_de_hoje(p_usuario)) r
    cross join lateral unnest(plt_privado.fn_permissoes_da_regra(r)) c
$$;

-- A REGRA DE RESERVA (quem não está na lista nominal): o cargo mais próximo e,
-- como ajuste, tudo o que a pessoa tem hoje e o cargo não dá. O conjunto novo
-- COBRE o de hoje. `p_exato` também tira o que sobra (a bateria usa, para os
-- testes antigos provarem a mesma regra nos dois sentidos).
create or replace function plt_privado.fn_converter_pela_reserva(p_usuario uuid, p_exato boolean default false) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_u     public.plt_usuarios%rowtype;
  v_r     text[] := plt_privado.fn_regras_de_hoje(p_usuario);
  v_hoje  text[] := plt_privado.fn_permissoes_de_hoje(p_usuario);
  v_cargo public.plt_cargos%rowtype;
  v_dele  text[];
begin
  select * into v_u from public.plt_usuarios where id = p_usuario;
  if v_u.id is null then
    return;
  end if;
  select * into v_cargo from public.plt_cargos c
   where c.id = plt_privado.fn_cargo_da_chave(plt_privado.fn_reserva_chave(
           v_u.papel, v_u.super_admin, v_u.modulos, v_u.conta_tablet, 'lider' = any (v_r), 'logistica' = any (v_r),
           exists (select 1 from public.plt_usuario_setores us where us.usuario_id = p_usuario)));
  v_dele := plt_privado.fn_permissoes_calcular(v_cargo.nivel, v_cargo.permissoes, '{}', '{}');
  update public.plt_usuarios u
     set cargo_id = v_cargo.id,
         areas = array[v_cargo.area],
         permissoes_extra = case when v_cargo.nivel = 'super_admin' then '{}' else array(
           select k.codigo from plt_privado.fn_catalogo() k
            where k.codigo = any (v_hoje) and not (k.codigo = any (v_dele)) and k.modo is null and not k.so_super order by 1) end,
         permissoes_tiradas = case when p_exato and v_cargo.nivel <> 'super_admin' then array(
           select x from unnest(v_dele) x
            where not (x = any (v_hoje))
              and exists (select 1 from plt_privado.fn_catalogo() k where k.codigo = x and k.modo is null) order by 1) else '{}' end
   where u.id = p_usuario;
end $$;
revoke all on function plt_privado.fn_regras_de_hoje(uuid), plt_privado.fn_permissoes_de_hoje(uuid),
  plt_privado.fn_converter_pela_reserva(uuid, boolean) from public, anon, authenticated;

-- -------------------------------------------------------------- as áreas
insert into public.plt_cargos (tipo, chave, nome) values
  ('area', 'producao', 'Produção'), ('area', 'pcp_pedidos', 'PCP e Pedidos'), ('area', 'logistica', 'Logística'),
  ('area', 'rotas', 'Rotas'), ('area', 'loja', 'Loja'), ('area', 'financeiro', 'Financeiro'),
  ('area', 'comercial', 'Comercial'), ('area', 'administrativo', 'Administrativo')
on conflict do nothing;

-- ------------------------------------------------------ os cargos padrão
do $cargos$
declare
  r        record;
  -- o que cada regra antiga dava (o catálogo gera), para o cargo nascer igual ao de hoje
  v_todos  text[] := array_remove(plt_privado.fn_permissoes_da_regra('todos'), 'modos.tablet.abrir');
  v_prod   text[] := v_todos || plt_privado.fn_permissoes_da_regra('executor') || plt_privado.fn_permissoes_da_regra('fabrica');
  v_log    text[] := plt_privado.fn_permissoes_da_regra('logistica');
  v_base   text[] := array(select x from unnest(v_todos) x where x like 'chat.%' or x like 'inicio.%');
  -- SESSAO-76c (B-027…B-042): as contas de modo ficam com o que a tela delas abre — na versão
  -- de antes, o entregador nunca abriu o chat e o tablet nunca abriu o chat nem as sugestões
  v_sem_chat text[] := array(select x from unnest(v_todos) x where x not like 'chat.%');
  v_tablet   text[] := array(select x from unnest(v_todos) x where x not like 'chat.%' and x not like 'inicio.sugestoes.%');
begin
  for r in
    select * from (values
      ('super_admin', 'Super admin', 'super_admin', 'administrativo', array['*'], null::text),
      ('admin', 'Admin', 'admin', 'administrativo', array['*'], null),
      ('gestor_producao', 'Gestor de Produção', 'gestor', 'producao',
        v_prod || plt_privado.fn_permissoes_da_regra('lider') || plt_privado.fn_permissoes_da_regra('fila'), null),
      ('adm_pcp_logistica', 'Administrativo de PCP e Logística', 'administrativo', 'pcp_pedidos', v_prod || v_log || array['avisos.pcp'], null),
      ('adm_logistica', 'Administrativo da Logística', 'administrativo', 'logistica', v_todos || v_log, null),
      -- SESSAO-75 (pedido do dono, 09/12): o vendedor = o que o administrativo da
      -- logística tem hoje + o Comercial inteiro com o disparo, menos Configurações › Interleads
      ('vendedor', 'Vendedor', 'administrativo', 'comercial', v_todos || v_log || plt_privado.fn_permissoes_da_regra('comercial'), null),
      ('operador_producao', 'Operador de Produção', 'operador', 'producao', v_prod, null),
      -- Rotas inteira, a Expedição e o que a entrega usa do pedido; sem PCP, Estoque, Danificados e a lista de Pedidos
      ('operador_rotas', 'Operador de Rotas', 'operador', 'rotas',
        v_prod || array(select x from unnest(v_log) x
                         where x like 'rotas.%' or x like 'logistica.expedicao.%' or x like 'logistica.peca.%' or x like 'producao.%'
                            or x in ('avisos.logistica', 'pedidos.pedido.devolver', 'pedidos.endereco.editar', 'pedidos.tiny.ver',
                                     'pedidos.campos.preencher', 'pedidos.entrega.mudar_data')), null),
      ('entregador', 'Entregador', 'operador', 'rotas',
        v_sem_chat || plt_privado.fn_permissoes_da_regra('executor') || plt_privado.fn_permissoes_da_regra('entregas'), 'entregador'),
      ('tablet', 'Tablet do setor', 'operador', 'producao', v_tablet || array['modos.tablet.abrir'], 'tablet'),
      ('tv', 'Modo TV', 'operador', 'producao', array['modos.tv.abrir'], 'tv'),
      ('operador_comercial', 'Operador do Comercial', 'operador', 'comercial', v_base || plt_privado.fn_permissoes_da_regra('comercial'), null),
      ('operador_loja', 'Operador da Loja', 'operador', 'loja', v_base, null),
      ('adm_financeiro', 'Administrativo Financeiro', 'administrativo', 'financeiro', v_base, null),
      ('adm_geral', 'Administrativo', 'administrativo', 'administrativo', v_base, null)
    ) t (chave, nome, nivel, area, permissoes, modo)
  loop
    insert into public.plt_cargos (tipo, chave, nome, nivel, area, permissoes, modo)
    select 'cargo', r.chave, r.nome, r.nivel, r.area, r.permissoes, r.modo
     where not exists (select 1 from public.plt_cargos c where c.tipo = 'cargo' and c.chave = r.chave);
  end loop;
end $cargos$;

-- ------------------------------------------------- cada pessoa, pelo id
do $pessoas$
declare
  v_motivo text := 'conversão SESSAO-74 (autorizada pelo dono em 08/12/2026)';
  v_aux    text[] := array['producao.auxiliar', 'producao.pin.qualquer_setor'];
  r        record;
begin
  perform set_config('plt.permissoes_motivo', v_motivo, true);
  for r in
    select * from (values
      -- Wallace: tudo
      ('f7b6de24-ffb5-4539-94f7-bbc42647f5d0'::uuid, 'super_admin', null::text[], '{}'::text[], false),
      -- Guilherme: o botão do Modo TV (usou 42 vezes)
      ('ac679f3b-c1c3-4be2-80be-fa8244a63fb4', 'admin', null, array['modos.tv.botao'], false),
      ('78c5576c-ee70-459a-9f8e-2eee85c180d6', 'admin', null, '{}', false),   -- Anderson
      ('73eda6b6-862d-46d3-9117-927324fe161b', 'admin', null, '{}', false),   -- Augusto
      ('8129ca4c-cb3c-4496-be46-2eb89effe5a7', 'admin', null, '{}', false),   -- Parizot
      ('fd47dd26-b50e-4e40-9bd5-d46a20c0d3de', 'admin', null, '{}', true),    -- Testes (conta de teste)
      ('65658ad4-c9be-45c3-9c8d-57dc7bc027dc', 'admin', null, '{}', false),   -- Felipe (arquivado: segue sem acesso)
      -- Daniel: gestor na SECC (a marca do setor), opera nos outros 4
      ('36017059-a6db-4e41-901e-f07302d5a51e', 'gestor_producao', null, v_aux, false),
      ('85730622-a62d-40b0-b1de-93ca5b8bce65', 'operador_producao', null, v_aux, false),   -- Alisson
      ('0476c587-ace3-48d5-b6e2-41fe3167c13b', 'operador_producao', null, v_aux, false),   -- Franklin
      ('ae4bb85a-55a6-485c-8228-39c5d672c806', 'operador_producao', null, v_aux, false),   -- Franklinildo
      -- Geovane, João Pedro e Kleber: de produção; as Entregas do dia ficam como extra
      ('fb3a5c03-1e7d-47d6-be95-5b39a877a06a', 'operador_producao', null, v_aux || array['rotas.entregas_do_dia.ver_minhas'], false),
      ('ce1a845c-4c7c-4d2a-8541-46143087a2c3', 'operador_producao', null, v_aux || array['rotas.entregas_do_dia.ver_minhas'], false),
      ('1f0ac333-01cc-4ef8-9f92-04033221203c', 'operador_producao', null, v_aux || array['rotas.entregas_do_dia.ver_minhas'], false),
      -- Vinícius: registra qualquer entrega programada. O modo tablet na conta dele
      -- não está na lista que o dono aprovou em 10/12 (D-558): fica
      ('036f5561-bfeb-4fb6-a733-965ec24c5702', 'operador_rotas', null, v_aux || array['modos.tablet.abrir'], false),
      -- João Lucas: PCP, Expedição, Estoque, Rotas e Pedidos
      ('280ab52e-aa24-4def-8f93-dee7525ab35c', 'adm_pcp_logistica', array['pcp_pedidos', 'logistica', 'rotas'], v_aux || array['modos.tablet.abrir'], false),
      -- Andson: dá saída na Limpeza e usa a conta dele como tablet
      ('30c8e29a-ebce-4103-9b4b-b17d71e5b41c', 'adm_logistica', array['logistica', 'rotas'], v_aux || array['producao.pin.mover_logistica', 'modos.tablet.abrir'], false),
      -- Gabriel Morais e Gessica: os vendedores (SESSAO-75, pedido do dono de 09/12) — o
      -- que tinham na logística, mais o Comercial; as áreas Comercial e Loja, sem perder as dela
      ('325039f2-61ac-47a6-bccc-35c1051f420f', 'vendedor', array['comercial', 'loja', 'logistica', 'rotas'], '{}', false),   -- Gabriel
      ('13b8a602-fa8a-4222-aecb-8901054f6e9a', 'vendedor', array['comercial', 'loja', 'logistica', 'rotas'], array['modos.tablet.abrir'], false),   -- Gessica
      ('dd92ea82-fb9c-4356-b334-d04fb3c2c351', 'operador_producao', null, v_aux, true)    -- teste 21 (arquivado)
    ) t (id, cargo, areas, extra, teste)
  loop
    update public.plt_usuarios u
       set cargo_id = plt_privado.fn_cargo_da_chave(r.cargo), areas = coalesce(r.areas, u.areas),
           permissoes_extra = r.extra, conta_teste = r.teste
     where u.id = r.id and u.cargo_id is null;
  end loop;
  -- os tablets e quem foi cadastrado depois de 08/12: a regra de reserva
  perform set_config('plt.permissoes_motivo', v_motivo || ' — regra de reserva', true);
  for r in select u.id from public.plt_usuarios u where u.cargo_id is null loop
    perform plt_privado.fn_converter_pela_reserva(r.id);
  end loop;
  perform set_config('plt.permissoes_motivo', '', true);
end $pessoas$;
