-- ============================================================================
-- SESSAO-94 · A ETIQUETA DA PEÇA (o desenho do Parizot, com o QR abrindo o 3D).
-- Vem depois da 93 (20261224130000 — a tabela das peças `plt_modelo_pecas`) e do
-- catálogo da 94 (20261224135000 — a chave de imprimir, que vem antes; a porta só pergunta ao motor
-- na hora da chamada, então a ordem entre os dois arquivos não quebra nada).
--
-- Só ESTRUTURA (nenhuma linha que já existe muda; o registro de cada impressão
-- nasce do uso, pela porta de registro que já existe):
--   1 · `plt_privado.fn_modelo_versao_das_pecas(modelo)` — a versão cujas peças
--       vão na etiqueta: a APROVADA (com peças); sem ela, a mais nova que tem
--       peças (a tela avisa "ainda não foi aprovado"). A mesma régua da D-722;
--   2 · a porta das etiquetas `plt_fn_etiquetas_pecas(cards[], modelo)` — UMA
--       leitura por impressão: de todos os cards marcados (até 100), o pedido, o
--       móvel, o modelo, a versão e as peças (cada versão uma vez só, mesmo com
--       vários cards do mesmo móvel) e a lista "sem etiqueta" com o motivo. Pelos
--       cards: a chave producao.card.imprimir_etiquetas (o catálogo, 20261224135000)
--       e, card a card, quem vê o card (a régua da janela do card); pelo modelo,
--       quem tem "ver modelos";
--   3 · o 3D pelo endereço abre para QUALQUER PESSOA LOGADA (o QR da etiqueta no
--       galpão): `plt_fn_modelo_forma3d` (recriada da 89 — a versão viva) e a
--       regra do armário das formas deixam de pedir "ver modelos". O detalhe do
--       modelo, as versões, aprovar e ligar continuam só com "ver modelos". O
--       visitante sem login continua sem nada (nenhuma regra para `anon`).
-- ============================================================================

-- ------------------------------------------------- 1 · a versão das peças
create or replace function plt_privado.fn_modelo_versao_das_pecas(p_modelo_id bigint)
returns bigint
language sql stable
security definer
set search_path = public, pg_temp
as $$
  select coalesce(
    (select v.id from public.plt_modelo_versoes v
      where v.modelo_id = p_modelo_id and v.situacao = 'aprovada'
        and (v.espiao is null or v.espiao = plt_privado.fn_espiao_atual())
        and exists (select 1 from public.plt_modelo_pecas p where p.versao_id = v.id
                     and (p.espiao is null or p.espiao = plt_privado.fn_espiao_atual()))
      limit 1),
    (select v.id from public.plt_modelo_versoes v
      where v.modelo_id = p_modelo_id
        and (v.espiao is null or v.espiao = plt_privado.fn_espiao_atual())
        and exists (select 1 from public.plt_modelo_pecas p where p.versao_id = v.id
                     and (p.espiao is null or p.espiao = plt_privado.fn_espiao_atual()))
      order by v.recebida_em desc, v.id desc
      limit 1))
$$;
revoke all on function plt_privado.fn_modelo_versao_das_pecas(bigint) from public, anon, authenticated;
comment on function plt_privado.fn_modelo_versao_das_pecas(bigint) is
  'SESSAO-94: a versão cujas peças vão na etiqueta — a aprovada (com peças); sem ela, a mais nova com peças. O espião filtra.';

-- ------------------------------------------------- 2 · a porta das etiquetas
-- p_card_ids: os cards, NA ORDEM em que as etiquetas saem (a ordem do quadro);
-- p_modelo_id: um modelo só (a tela de Modelos — conferir o desenho, reposição).
-- Devolve {moveis: [{card_id, pedido_numero, reposicao, movel, versao_id}],
--          versoes: [{id, versao, situacao, modelo {id, codigo, nome}, pecas: [...]}],
--          sem_etiqueta: [{card_id, pedido_numero, movel, motivo, modelo}]}
-- motivo: sem_modelo · sem_pecas · nao_e_movel · nao_ve · nao_existe
create or replace function public.plt_fn_etiquetas_pecas(p_card_ids bigint[] default null, p_modelo_id bigint default null)
returns json
language plpgsql stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu      uuid := plt_privado.fn_usuario_atual();
  v_espiao  uuid := plt_privado.fn_espiao_atual();
  v_moveis  jsonb := '[]'::jsonb;
  v_sem     jsonb := '[]'::jsonb;
  v_versoes bigint[] := '{}';
  v_vistos  bigint[] := '{}';
  v_c       record;
  v_m       record;
  v_produto bigint;
  v_modelo  bigint;
  v_versao  bigint;
  v_movel   text;
  v_numero  integer;
  v_id      bigint;
begin
  if v_eu is null then
    raise exception 'Entre no sistema para imprimir as etiquetas.' using errcode = 'insufficient_privilege';
  end if;
  if (p_card_ids is null) = (p_modelo_id is null) then
    raise exception 'Peça as etiquetas de cards ou de um modelo.' using errcode = '22023';
  end if;

  if p_modelo_id is not null then
    -- a tela de Modelos: quem tem "ver modelos"; o topo sai sem pedido
    if not plt_privado.fn_pode('produtos.modelos.ver') then
      raise exception 'Você não tem a permissão de ver os modelos.' using errcode = 'insufficient_privilege';
    end if;
    select x.id, x.codigo, x.nome into v_m from public.plt_modelos x
     where x.id = (select plt_privado.fn_modelo_do_codigo(y.codigo) from public.plt_modelos y
                    where y.id = p_modelo_id and (y.espiao is null or y.espiao = v_espiao));
    if v_m.id is null then
      raise exception 'Modelo não encontrado.' using errcode = 'no_data_found';
    end if;
    v_versao := plt_privado.fn_modelo_versao_das_pecas(v_m.id);
    if v_versao is null then
      v_sem := jsonb_build_array(jsonb_build_object('card_id', null, 'pedido_numero', null, 'movel', v_m.nome,
                 'motivo', 'sem_pecas', 'modelo', jsonb_build_object('id', v_m.id, 'codigo', v_m.codigo, 'nome', v_m.nome)));
    else
      v_versoes := array[v_versao];
      v_moveis := jsonb_build_array(jsonb_build_object('card_id', null, 'pedido_numero', null, 'reposicao', false,
                    'movel', null, 'versao_id', v_versao));
    end if;
  else
    -- pelos cards: a chave do catálogo (nasce no Admin completo e no dono; o dono liga e desliga
    -- por cargo) e, card a card, a régua da janela do card (quem vê o card)
    if not plt_privado.fn_pode('producao.card.imprimir_etiquetas') then
      raise exception 'Você não tem a permissão de imprimir as etiquetas das peças.' using errcode = 'insufficient_privilege';
    end if;
    if coalesce(array_length(p_card_ids, 1), 0) = 0 then
      raise exception 'Marque ao menos um card.' using errcode = '22023';
    end if;
    if array_length(p_card_ids, 1) > 100 then
      raise exception 'No máximo 100 cards por vez. Imprima em partes.' using errcode = '22023';
    end if;
    foreach v_id in array p_card_ids loop
      continue when v_id is null or v_id = any (v_vistos);
      v_vistos := v_vistos || v_id;
      select c.id, c.tipo, c.pedido_id, c.produto_tiny_id, c.item_codigo, c.item_descricao, pe.numero as pedido_numero
        into v_c
        from public.plt_cards c
        left join public.pedidos pe on pe.id = c.pedido_id
       where c.id = v_id and (c.espiao is null or c.espiao = v_espiao);
      if v_c.id is null then
        v_sem := v_sem || jsonb_build_object('card_id', v_id, 'pedido_numero', null, 'movel', null, 'motivo', 'nao_existe', 'modelo', null);
        continue;
      end if;
      v_numero := v_c.pedido_numero;
      if not plt_privado.fn_pode_ver_card(v_c.id) then
        v_sem := v_sem || jsonb_build_object('card_id', v_c.id, 'pedido_numero', null, 'movel', null, 'motivo', 'nao_ve', 'modelo', null);
        continue;
      end if;
      if v_c.tipo <> 'unidade' then
        v_sem := v_sem || jsonb_build_object('card_id', v_c.id, 'pedido_numero', v_numero, 'movel', v_c.item_descricao,
                   'motivo', 'nao_e_movel', 'modelo', null);
        continue;
      end if;
      -- o produto do catálogo da fábrica: o do card (reposição) ou o do SKU do item (a régua do estoque)
      v_produto := coalesce(v_c.produto_tiny_id, plt_privado.fn_produto_do_item(v_c.item_codigo, v_c.item_descricao));
      v_movel := coalesce(v_c.item_descricao, (select pr.descricao from public.produtos pr where pr.tiny_id = v_produto));
      v_modelo := null;
      if v_produto is not null then
        select plt_privado.fn_modelo_do_codigo(m.codigo) into v_modelo
          from public.plt_modelo_produtos mp
          join public.plt_modelos m on m.id = mp.modelo_id
         where mp.produto_tiny_id = v_produto and mp.desligado_em is null
           and (mp.espiao is null or mp.espiao = v_espiao);
      end if;
      if v_modelo is null then
        v_sem := v_sem || jsonb_build_object('card_id', v_c.id, 'pedido_numero', v_numero, 'movel', v_movel,
                   'motivo', 'sem_modelo', 'modelo', null);
        continue;
      end if;
      v_versao := plt_privado.fn_modelo_versao_das_pecas(v_modelo);
      if v_versao is null then
        v_sem := v_sem || (select jsonb_build_object('card_id', v_c.id, 'pedido_numero', v_numero, 'movel', v_movel,
                   'motivo', 'sem_pecas', 'modelo', jsonb_build_object('id', m.id, 'codigo', m.codigo, 'nome', m.nome))
                             from public.plt_modelos m where m.id = v_modelo);
        continue;
      end if;
      if not v_versao = any (v_versoes) then
        v_versoes := v_versoes || v_versao;
      end if;
      v_moveis := v_moveis || jsonb_build_object('card_id', v_c.id, 'pedido_numero', v_numero,
                    'reposicao', v_c.pedido_id is null, 'movel', v_movel, 'versao_id', v_versao);
    end loop;
  end if;

  -- a resposta em json (não jsonb): com 3.000 peças, montar json é várias vezes mais barato
  -- (o jsonb ordena e confere as chaves de cada objeto); a tela só lê
  return json_build_object(
    'moveis', v_moveis,
    'versoes', coalesce((
      select json_agg(json_build_object(
               'id', v.id, 'versao', v.versao, 'situacao', v.situacao,
               'modelo', json_build_object('id', m.id, 'codigo', m.codigo, 'nome', m.nome),
               'pecas', coalesce((
                 select json_agg(json_build_object(
                          'numero', p.numero, 'copia', p.copia, 'nome', p.nome, 'tipo', p.tipo,
                          'comprimento_mm', p.comprimento_mm, 'largura_mm', p.largura_mm, 'espessura_mm', p.espessura_mm,
                          'perfil', p.perfil, 'parede_mm', p.parede_mm, 'material', p.material, 'veio', p.veio,
                          'fita_c1', p.fita_c1, 'fita_c2', p.fita_c2, 'fita_l1', p.fita_l1, 'fita_l2', p.fita_l2,
                          'colagem_tipo', p.colagem_tipo, 'colagem_par', p.colagem_par)
                          order by p.numero, p.copia)
                   from public.plt_modelo_pecas p
                  where p.versao_id = v.id and (p.espiao is null or p.espiao = v_espiao)), '[]'::json))
             order by array_position(v_versoes, v.id))
        from public.plt_modelo_versoes v
        join public.plt_modelos m on m.id = v.modelo_id
       where v.id = any (v_versoes)), '[]'::json),
    'sem_etiqueta', v_sem);
end;
$$;
revoke all on function public.plt_fn_etiquetas_pecas(bigint[], bigint) from public, anon;
grant execute on function public.plt_fn_etiquetas_pecas(bigint[], bigint) to authenticated;
comment on function public.plt_fn_etiquetas_pecas(bigint[], bigint) is
  'SESSAO-94: as etiquetas das peças numa leitura — dos cards marcados (até 100, na ordem pedida; quem vê o card) ou de um modelo (ver modelos): o pedido, o móvel, a versão (a aprovada; sem ela a mais nova com peças) e as peças de cada versão uma vez; e o que ficou sem etiqueta, com o motivo.';

-- ------------------------------------------------- 3 · o 3D pelo endereço, para quem está logado
-- Recriada da versão viva (20261223100000, a da 89): só a primeira verificação muda
-- (antes, "ver modelos"; agora, ter cadastro ativo — o visitante nunca chega aqui).
create or replace function public.plt_fn_modelo_forma3d(p_codigo text, p_versao integer default null)
returns jsonb
language plpgsql stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_m record;
  v_id bigint;
  v_f record;
begin
  -- SESSAO-94: o QR da etiqueta abre o 3D para qualquer pessoa logada (só o 3D)
  if plt_privado.fn_usuario_atual() is null then
    raise exception 'Entre no sistema para ver o 3D.' using errcode = 'insufficient_privilege';
  end if;
  select x.id, x.codigo, x.nome, x.foto_caminho into v_m from public.plt_modelos x
   where x.id = plt_privado.fn_modelo_do_codigo(lower(btrim(coalesce(p_codigo, ''))))
     and (x.espiao is null or x.espiao = plt_privado.fn_espiao_atual());
  if v_m.id is null then
    raise exception 'Modelo não encontrado.' using errcode = 'no_data_found';
  end if;
  if p_versao is null then
    v_id := plt_privado.fn_modelo_forma3d_vale(v_m.id);
  else
    select v.id into v_id from public.plt_modelo_versoes v
     where v.modelo_id = v_m.id and v.versao = p_versao
       and (v.espiao is null or v.espiao = plt_privado.fn_espiao_atual())
     order by v.recebida_em desc, v.id desc
     limit 1;
  end if;
  select v.id, v.versao, v.situacao, v.forma3d_caminho into v_f from public.plt_modelo_versoes v where v.id = v_id;
  return jsonb_build_object(
    'modelo', jsonb_build_object('id', v_m.id, 'codigo', v_m.codigo, 'nome', v_m.nome, 'foto', v_m.foto_caminho),
    'versao_existe', v_f.id is not null,
    'forma3d', case when v_f.forma3d_caminho is not null
                    then jsonb_build_object('versao_id', v_f.id, 'versao', v_f.versao, 'situacao', v_f.situacao,
                                            'caminho', v_f.forma3d_caminho) end);
end;
$$;
revoke all on function public.plt_fn_modelo_forma3d(text, integer) from public, anon;
grant execute on function public.plt_fn_modelo_forma3d(text, integer) to authenticated;

-- A regra do armário das formas (recriada da 89): sai o "ver modelos"; fica o resto —
-- só a pasta das formas, só o arquivo de uma versão que a pessoa enxerga, só logado.
-- E-391: a função da regra já tem execute para `authenticated` (89).
do $$
begin
  if to_regclass('storage.objects') is not null and to_regprocedure('storage.foldername(text)') is not null then
    drop policy if exists plt_modelos_forma3d_ler on storage.objects;
    create policy plt_modelos_forma3d_ler on storage.objects for select to authenticated
      using (bucket_id = 'plt-modelos'
             and (storage.foldername(name))[1] = 'formas'
             and (select plt_privado.fn_usuario_atual()) is not null
             and plt_privado.fn_forma3d_pode_ler(name));
  end if;
end;
$$;
