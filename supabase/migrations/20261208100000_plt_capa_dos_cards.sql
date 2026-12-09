-- ============================================================================
-- SESSAO-73 · A CAPA DO CARD (o dono, 08/12/2026 22:07 — "assim como no Trello")
--
-- SÓ ESTRUTURA: colunas novas vazias, dois tipos de fato, índices e funções.
-- Nenhuma linha que já existe é gravada, mudada ou apagada: os cards que já têm
-- anexo ganham capa porque a regra é CALCULADA na leitura.
--
--   1 · colunas: plt_cards.capa_anexo_id / capa_tirada_em; plt_anexos.miniatura,
--       thumbhash, largura, altura
--   2 · os fatos capa_escolhida e capa_tirada (só pela porta) e a projeção
--   3 · A REGRA DA CAPA (uma só): plt_privado.fn_capas_dos_cards
--   4 · a miniatura: guardar no registro do anexo ou depois
--   5 · a leitura do armário: a miniatura vale como o anexo dela
--   6 · as portas: plt_fn_card_capa, plt_fn_anexo_miniatura; recriadas por
--       extração da versão viva (A-97): plt_fn_anexo_registrar (20261014170000),
--       plt_fn_anexos (20261014170000), fn_quadro_cards (20261112050000) e
--       plt_fn_card_janela (20261031040000)
--
-- As regras do armário (storage) NÃO mudam: só o corpo de fn_pode_ler_anexo.
-- ============================================================================
set local lock_timeout = '5s';

-- ----------------------------------------------------------------------------
-- 1 · As colunas (vazias)
-- ----------------------------------------------------------------------------
alter table public.plt_anexos add column if not exists miniatura text;
alter table public.plt_anexos add column if not exists thumbhash text;
alter table public.plt_anexos add column if not exists largura   integer;
alter table public.plt_anexos add column if not exists altura    integer;
comment on column public.plt_anexos.miniatura is 'SESSAO-73: o caminho da miniatura no mesmo armário — sempre o de fn_caminho_da_miniatura(caminho). Nulo = sem miniatura.';
comment on column public.plt_anexos.thumbhash is 'SESSAO-73: a prévia borrada (thumbhash em base64, ~25 bytes) — aparece antes de a imagem chegar.';
comment on column public.plt_anexos.largura is 'SESSAO-73: a largura do original (imagem em pixels; PDF, a da página 1).';
comment on column public.plt_anexos.altura is 'SESSAO-73: a altura do original (imagem em pixels; PDF, a da página 1).';
-- a regra de leitura do armário procura o anexo pela miniatura
create unique index if not exists plt_anexos_miniatura_uq on public.plt_anexos (miniatura) where miniatura is not null;

alter table public.plt_cards add column if not exists capa_anexo_id  bigint;
alter table public.plt_cards add column if not exists capa_tirada_em timestamptz;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'plt_cards_capa_anexo_fk') then
    alter table public.plt_cards add constraint plt_cards_capa_anexo_fk
      foreign key (capa_anexo_id) references public.plt_anexos (id) on delete set null not valid;
    alter table public.plt_cards validate constraint plt_cards_capa_anexo_fk;
  end if;
end;
$$;
create index if not exists plt_cards_capa_anexo_idx on public.plt_cards (capa_anexo_id) where capa_anexo_id is not null;
comment on column public.plt_cards.capa_anexo_id is 'SESSAO-73: o anexo ESCOLHIDO como capa (projeção de capa_escolhida). Nulo = a capa automática (o primeiro anexo que não é áudio).';
comment on column public.plt_cards.capa_tirada_em is 'SESSAO-73: alguém tirou a capa (projeção de capa_tirada) — o card fica sem capa até escolherem outra.';

-- ----------------------------------------------------------------------------
-- 2 · Os fatos (lista da 20261201100000 + os dois; o validate muda para cá — E-19)
-- ----------------------------------------------------------------------------
alter table public.plt_eventos drop constraint if exists plt_eventos_tipo_check;
alter table public.plt_eventos add constraint plt_eventos_tipo_check check (tipo = any (array[
  'card_criado', 'movimentacao_setor', 'movimentacao_etapa', 'execucao_iniciada', 'execucao_finalizada',
  'execucao_pausada', 'execucao_retomada', 'qualidade_marcada', 'qualidade_parecer', 'divergencia_registrada',
  'notificacao_enviada', 'delegacao', 'estorno', 'pedido_atualizado', 'pedido_cancelado', 'card_arquivado',
  'pedido_entregue', 'pedido_lancado_rotas', 'unidade_desvinculada', 'peca_alocada', 'peca_reservada',
  'peca_reserva_desfeita', 'estoque_reserva_avaliada', 'etiqueta_adicionada', 'etiqueta_removida',
  'card_desarquivado', 'entrega_desfeita', 'entrega_nao_realizada', 'pedido_devolvido', 'comentario_adicionado',
  'anexo_adicionado', 'devolucao_decidida', 'ajuste_aberto', 'ajuste_concluido', 'avulso_concluido',
  'card_editado', 'responsavel_adicionado', 'responsavel_removido', 'anexo_removido', 'comentario_editado',
  'comentario_apagado', 'auxilio_iniciado', 'auxilio_pausado', 'auxilio_retomado', 'auxilio_encerrado',
  'prioridade_definida', 'responsavel_setor_definido', 'pedido_standby_entrou', 'pedido_standby_saiu',
  'data_entrega_alterada', 'peca_vinculada', 'tempo_decisao', 'pedido_itens_alterados',
  'pedido_volta_pcp', 'pedido_volta_pcp_fim', 'entrega_dia_corrigido',
  'fabricacao_cancelada', 'fabricacao_retomada', 'pcp_aviso_resolvido', 'pedido_removido_pcp',
  'pedido_devolvido_pcp', 'destino_pendente', 'destino_decidido',
  'pedido_excluido_tiny', 'pedido_reencontrado_tiny', 'pedido_cancelado_plataforma', 'card_oculto',
  'endereco_entrega_alterado', 'endereco_entrega_restaurado', 'endereco_entrega_tiny_confirmado',
  'endereco_entrega_tiny_substituido',
  'peca_retirada_entrega_parcial', 'peca_volta_entrega_parcial', 'entrega_parcial_decisao_revogada',
  'card_voltou_pcp', 'peca_reaproveitada_pcp',
  -- SESSAO-59: a peça trocou de pedido com outra peça igual (um fato em cada uma)
  'peca_trocada',
  -- SESSAO-73: a capa do card (escolhida entre os anexos / tirada)
  'capa_escolhida', 'capa_tirada'
]::text[])) not valid;
alter table public.plt_eventos validate constraint plt_eventos_tipo_check;

create or replace function plt_privado.fn_validar_capa()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if coalesce(current_setting('plt.capa_maquinaria', true), '') <> 'on' then
    raise exception 'A capa do card se muda pela janela do card ou pelo anexo aberto — não se grava direto.'
      using errcode = 'insufficient_privilege';
  end if;
  if new.usuario_id is null then
    raise exception 'Mudar a capa é gesto de pessoa — é preciso dizer quem mudou.' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;
revoke all on function plt_privado.fn_validar_capa() from public, anon, authenticated;
drop trigger if exists plt_eventos_validar_capa on public.plt_eventos;
create trigger plt_eventos_validar_capa
  before insert on public.plt_eventos
  for each row
  when (new.tipo in ('capa_escolhida', 'capa_tirada'))
  execute function plt_privado.fn_validar_capa();

create or replace function plt_privado.fn_projetar_capa()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.tipo = 'capa_escolhida' then
    update public.plt_cards
       set capa_anexo_id = (new.dados ->> 'anexo_id')::bigint, capa_tirada_em = null
     where id = new.card_id;
  else
    update public.plt_cards
       set capa_anexo_id = null, capa_tirada_em = new.ocorrido_em
     where id = new.card_id;
  end if;
  return null;
end;
$$;
revoke all on function plt_privado.fn_projetar_capa() from public, anon, authenticated;
drop trigger if exists plt_eventos_projetar_capa on public.plt_eventos;
create trigger plt_eventos_projetar_capa
  after insert on public.plt_eventos
  for each row
  when (new.tipo in ('capa_escolhida', 'capa_tirada'))
  execute function plt_privado.fn_projetar_capa();

-- ----------------------------------------------------------------------------
-- 3 · A REGRA DA CAPA — uma só, aqui
--     (1) a escolhida, se não foi tirada do card; (2) capa tirada = sem capa;
--     (3) senão, o primeiro anexo ativo que não é áudio.
--     Nunca no PCP: card de pedido, card no setor de entrada ou card que ainda
--     não foi lançado em setor nenhum (ele mora na aba do PCP) não tem capa.
-- ----------------------------------------------------------------------------
create or replace function plt_privado.fn_previa_do_anexo(p_mime text)
returns text
language sql
immutable
set search_path = public, pg_temp
as $$
  select case
           when p_mime like 'audio/%' then 'audio'
           when p_mime = 'application/pdf' then 'pdf'
           -- o que o navegador mostra (a mesma regra da tela: HEIC, SVG e TIFF são arquivo)
           when p_mime like 'image/%' and p_mime not in ('image/svg+xml', 'image/heic', 'image/heif', 'image/tiff') then 'imagem'
           else 'arquivo'
         end;
$$;
revoke all on function plt_privado.fn_previa_do_anexo(text) from public, anon, authenticated;

create or replace function plt_privado.fn_card_aceita_capa(p_card_id bigint)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.plt_cards c
      join public.plt_setores s on s.id = c.setor_atual_id
     where c.id = p_card_id and c.tipo <> 'pedido' and s.papel_no_fluxo <> 'entrada');
$$;
revoke all on function plt_privado.fn_card_aceita_capa(bigint) from public, anon, authenticated;

create or replace function plt_privado.fn_capas_dos_cards(p_ids bigint[])
returns table (card_id bigint, capa jsonb)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select c.id,
         jsonb_build_object(
           'anexo_id', a.id,
           'previa', case when a.previa = 'audio' then 'arquivo' else a.previa end,
           'caminho', coalesce(a.miniatura, case when a.previa = 'imagem' then a.caminho end),
           'nome', a.nome_arquivo, 'mime', a.mime,
           'thumbhash', a.thumbhash, 'largura', a.largura, 'altura', a.altura)
    from public.plt_cards c
    join public.plt_setores s on s.id = c.setor_atual_id and s.papel_no_fluxo <> 'entrada'
    cross join lateral (
      select x.id, x.caminho, x.miniatura, x.nome_arquivo, x.mime, x.thumbhash, x.largura, x.altura,
             plt_privado.fn_previa_do_anexo(x.mime) as previa
        from public.plt_anexos x
       where x.card_id = c.id and x.removido_em is null
         and x.tipo <> 'audio' and x.mime not like 'audio/%'
       order by (x.id is not distinct from c.capa_anexo_id) desc, x.enviado_em, x.id
       limit 1
    ) a
   where c.id = any (p_ids) and c.tipo <> 'pedido' and c.capa_tirada_em is null;
$$;
comment on function plt_privado.fn_capas_dos_cards(bigint[]) is
  'SESSAO-73: A REGRA DA CAPA. Recebe a página de cards e devolve (card, capa) só dos que têm: a escolhida; senão o primeiro anexo ativo que não é áudio; capa tirada = nenhuma. Nunca no PCP (card de pedido, setor de entrada, card ainda não lançado). Uma chamada por página.';
revoke all on function plt_privado.fn_capas_dos_cards(bigint[]) from public, anon, authenticated;

-- ----------------------------------------------------------------------------
-- 4 · A miniatura
-- ----------------------------------------------------------------------------
-- O lugar dela se sabe de antemão (a partir do caminho do anexo): duas pessoas
-- gerando ao mesmo tempo caem no mesmo arquivo, e ninguém aponta a miniatura de
-- um anexo para o arquivo de outro.
create or replace function plt_privado.fn_caminho_da_miniatura(p_caminho text)
returns text
language sql
immutable
set search_path = public, pg_temp
as $$
  select split_part(p_caminho, '/', 1) || '/mini/' || substr(p_caminho, strpos(p_caminho, '/') + 1) || '.webp';
$$;
revoke all on function plt_privado.fn_caminho_da_miniatura(text) from public, anon, authenticated;

-- Guarda a miniatura no anexo que ainda não tem. Devolve false (sem erro) quando
-- algo não bate: quem chama decide se isso é erro.
create or replace function plt_privado.fn_anexo_guardar_miniatura(
  p_anexo_id bigint, p_miniatura text, p_thumbhash text, p_largura integer, p_altura integer)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_existe boolean := true;
begin
  if to_regclass('storage.objects') is not null then
    execute 'select exists (select 1 from storage.objects o where o.bucket_id = $1 and o.name = $2)'
      into v_existe using 'plt-anexos', p_miniatura;
  end if;
  if not v_existe then
    return false;
  end if;
  update public.plt_anexos a
     set miniatura = p_miniatura,
         thumbhash = case when p_thumbhash ~ '^[A-Za-z0-9+/=]{8,64}$' then p_thumbhash end,
         largura   = case when p_largura between 1 and 50000 and p_altura between 1 and 50000 then p_largura end,
         altura    = case when p_largura between 1 and 50000 and p_altura between 1 and 50000 then p_altura end
   where a.id = p_anexo_id and a.miniatura is null and a.removido_em is null
     and p_miniatura = plt_privado.fn_caminho_da_miniatura(a.caminho);
  return found;
end;
$$;
revoke all on function plt_privado.fn_anexo_guardar_miniatura(bigint, text, text, integer, integer) from public, anon, authenticated;

-- ----------------------------------------------------------------------------
-- 5 · A leitura do armário (recriada da 20261014170000): a miniatura vale como
--     o anexo dela — de anexo tirado, só o admin; sem dono registrado, ninguém.
-- ----------------------------------------------------------------------------
create or replace function plt_privado.fn_pode_ler_anexo(p_caminho text)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select case
           when split_part(p_caminho, '/', 2) = 'mini' then coalesce((
             select case when a.removido_em is not null then plt_privado.fn_eh_admin()
                         else plt_privado.fn_pode_anexar(a.card_id) end
               from public.plt_anexos a where a.miniatura = p_caminho), false)
           when exists (select 1 from public.plt_anexos a where a.caminho = p_caminho and a.removido_em is not null)
             then plt_privado.fn_eh_admin()
           else plt_privado.fn_pode_anexar(nullif(split_part(p_caminho, '/', 1), '')::bigint)
         end;
$$;
revoke all on function plt_privado.fn_pode_ler_anexo(text) from public, anon;
grant execute on function plt_privado.fn_pode_ler_anexo(text) to authenticated;   -- a regra do armário a chama (E-391)

-- ----------------------------------------------------------------------------
-- 6 · As portas
-- ----------------------------------------------------------------------------
-- Registrar o anexo (+ a miniatura). Parâmetro novo muda a assinatura: a antiga
-- sai antes, para sobrar UMA versão só.
drop function if exists public.plt_fn_anexo_registrar(bigint, text, text, text, integer, text, integer, uuid);
create or replace function public.plt_fn_anexo_registrar(
  p_card_id      bigint,
  p_caminho      text,
  p_nome_arquivo text,
  p_mime         text,
  p_tamanho      integer,
  p_tipo         text    default null,
  p_duracao_s    integer default null,
  p_operador_id  uuid    default null,
  -- SESSAO-73: a miniatura feita no aparelho (opcional — sem ela o anexo entra igual)
  p_miniatura    text    default null,
  p_thumbhash    text    default null,
  p_largura      integer default null,
  p_altura       integer default null
)
returns bigint
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_usuario uuid;
  v_id      bigint;
  v_existe  boolean;
  v_tipo    text;
  v_setor   bigint;
begin
  v_usuario := plt_privado.fn_usuario_atual();
  if v_usuario is null or not plt_privado.fn_pode_anexar(p_card_id) then
    raise exception 'Anexar neste card é de quem vê o card (o setor, os responsáveis, a logística) — ou do entregador do caminhão.'
      using errcode = 'insufficient_privilege';
  end if;
  -- Tablet (D-06): o gesto sai no nome de quem digitou o PIN.
  if p_operador_id is not null then
    select c.setor_atual_id into v_setor from public.plt_cards c where c.id = p_card_id;
    v_usuario := plt_privado.fn_autor_do_gesto(v_setor, p_operador_id);
  end if;
  -- SESSAO-73: a pasta das miniaturas não guarda anexo
  if p_caminho is null or split_part(p_caminho, '/', 1) <> p_card_id::text or split_part(p_caminho, '/', 2) = 'mini' then
    raise exception 'O arquivo não é deste card.' using errcode = 'check_violation';
  end if;
  if coalesce(p_tamanho, 0) not between 1 and 26214400 then
    raise exception 'O arquivo tem no máximo 25 MB.' using errcode = 'check_violation';
  end if;
  v_tipo := coalesce(nullif(p_tipo, ''),
                     case when p_mime like 'image/%' then 'foto'
                          when p_mime like 'audio/%' then 'audio'
                          else 'documento' end);
  if v_tipo not in ('comprovante', 'foto', 'documento', 'audio') then
    raise exception 'Tipo de anexo desconhecido.' using errcode = 'check_violation';
  end if;
  if v_tipo = 'audio' and coalesce(p_duracao_s, 0) > 300 then
    raise exception 'O áudio tem no máximo 5 minutos.' using errcode = 'check_violation';
  end if;
  if to_regclass('storage.objects') is not null then
    -- dinâmico: onde não há armário (o teste), a consulta nem é montada
    execute 'select exists (select 1 from storage.objects o where o.bucket_id = $1 and o.name = $2)'
      into v_existe using 'plt-anexos', p_caminho;
    if not v_existe then
      raise exception 'O arquivo não chegou ao armário — envie de novo.' using errcode = 'no_data_found';
    end if;
  end if;
  insert into public.plt_anexos (card_id, tipo, caminho, nome_arquivo, mime, tamanho, enviado_por, duracao_s)
    values (p_card_id, v_tipo, p_caminho, left(coalesce(nullif(btrim(p_nome_arquivo), ''), 'arquivo'), 200),
            left(coalesce(p_mime, 'application/octet-stream'), 100), p_tamanho, v_usuario,
            case when v_tipo = 'audio' then p_duracao_s end)
  on conflict (caminho) do nothing
  returning id into v_id;
  if v_id is null then
    select id into v_id from public.plt_anexos where caminho = p_caminho;   -- o toque repetido
    return v_id;
  end if;
  -- SESSAO-73: a miniatura nunca impede o anexo (fora da regra = fica sem)
  if p_miniatura is not null then
    perform plt_privado.fn_anexo_guardar_miniatura(v_id, p_miniatura, p_thumbhash, p_largura, p_altura);
  end if;
  insert into public.plt_eventos (card_id, tipo, usuario_id, origem, observacao, dados)
    values (p_card_id, 'anexo_adicionado', v_usuario, 'interface',
            left(coalesce(nullif(btrim(p_nome_arquivo), ''), 'arquivo'), 200),
            jsonb_build_object('anexo_id', v_id, 'tipo', v_tipo, 'mime', p_mime, 'tamanho', p_tamanho,
                               'duracao_s', p_duracao_s));
  return v_id;
end;
$$;
revoke all on function public.plt_fn_anexo_registrar(bigint, text, text, text, integer, text, integer, uuid, text, text, integer, integer) from public, anon;
grant execute on function public.plt_fn_anexo_registrar(bigint, text, text, text, integer, text, integer, uuid, text, text, integer, integer) to authenticated;

-- Pôr a miniatura depois (o PDF antigo, na primeira vez que alguém o abre).
create or replace function public.plt_fn_anexo_miniatura(
  p_anexo_id bigint, p_miniatura text, p_thumbhash text default null, p_largura integer default null, p_altura integer default null)
returns text
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_anexo public.plt_anexos%rowtype;
begin
  select * into v_anexo from public.plt_anexos where id = p_anexo_id for update;
  if not found or not plt_privado.fn_pode_anexar(v_anexo.card_id) then
    raise exception 'Você não vê este anexo.' using errcode = 'insufficient_privilege';
  end if;
  if v_anexo.miniatura is not null then
    return 'ja_tinha';
  end if;
  if v_anexo.removido_em is not null then
    raise exception 'Este anexo foi tirado do card.' using errcode = 'check_violation';
  end if;
  if p_miniatura is distinct from plt_privado.fn_caminho_da_miniatura(v_anexo.caminho) then
    raise exception 'A prévia não é deste anexo.' using errcode = 'check_violation';
  end if;
  if not plt_privado.fn_anexo_guardar_miniatura(p_anexo_id, p_miniatura, p_thumbhash, p_largura, p_altura) then
    raise exception 'A prévia não chegou — tente de novo.' using errcode = 'no_data_found';
  end if;
  -- quem está com o quadro aberto vê a página 1 no lugar do quadro de PDF
  perform plt_privado.fn_avisar_setor((select c.setor_atual_id from public.plt_cards c where c.id = v_anexo.card_id));
  return 'posta';
end;
$$;
comment on function public.plt_fn_anexo_miniatura(bigint, text, text, integer, integer) is
  'SESSAO-73: põe a miniatura num anexo que ainda não tem (só se vazia; o caminho é o de fn_caminho_da_miniatura; o arquivo tem de estar no armário). Quem pode anexar no card.';
revoke all on function public.plt_fn_anexo_miniatura(bigint, text, text, integer, integer) from public, anon;
grant execute on function public.plt_fn_anexo_miniatura(bigint, text, text, integer, integer) to authenticated;

-- Escolher a capa (p_anexo_id) ou tirar (nulo). Idempotente.
create or replace function public.plt_fn_card_capa(p_card_id bigint, p_anexo_id bigint default null, p_operador_id uuid default null)
returns text
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu    uuid := plt_privado.fn_usuario_atual();
  v_card  public.plt_cards%rowtype;
  v_anexo public.plt_anexos%rowtype;
begin
  if v_eu is null or not plt_privado.fn_pode_anexar(p_card_id) then
    raise exception 'Mudar a capa é de quem pode anexar no card.' using errcode = 'insufficient_privilege';
  end if;
  select * into v_card from public.plt_cards where id = p_card_id for update;
  -- Tablet (D-06): o gesto sai no nome de quem digitou o PIN, como no anexar.
  if p_operador_id is not null then
    v_eu := plt_privado.fn_autor_do_gesto(v_card.setor_atual_id, p_operador_id);
  end if;
  if v_card.arquivado_em is not null then
    raise exception 'Este card está arquivado — a capa não muda mais.' using errcode = 'check_violation';
  end if;
  if not plt_privado.fn_card_aceita_capa(p_card_id) then
    raise exception 'Os cards do PCP não têm capa.' using errcode = 'check_violation';
  end if;

  if p_anexo_id is null then
    if v_card.capa_tirada_em is not null then
      return 'ja_estava';
    end if;
    -- o anexo que era a capa (o escolhido ou o automático) vai no fato
    select a.* into v_anexo from public.plt_anexos a
     where a.id = (select (k.capa ->> 'anexo_id')::bigint from plt_privado.fn_capas_dos_cards(array[p_card_id]) k);
    if v_anexo.id is null then
      return 'ja_estava';   -- não há capa para tirar
    end if;
  else
    select * into v_anexo from public.plt_anexos where id = p_anexo_id and card_id = p_card_id;
    if not found or v_anexo.removido_em is not null then
      raise exception 'Este anexo não está mais no card.' using errcode = 'no_data_found';
    end if;
    if v_anexo.tipo = 'audio' or v_anexo.mime like 'audio/%' then
      raise exception 'Áudio não vira capa — escolha uma imagem ou um documento.' using errcode = 'check_violation';
    end if;
    if v_card.capa_anexo_id = p_anexo_id and v_card.capa_tirada_em is null then
      return 'ja_estava';
    end if;
  end if;

  perform set_config('plt.capa_maquinaria', 'on', true);
  insert into public.plt_eventos (card_id, tipo, usuario_id, origem, observacao, dados)
    values (p_card_id, case when p_anexo_id is null then 'capa_tirada' else 'capa_escolhida' end, v_eu, 'interface',
            v_anexo.nome_arquivo, jsonb_build_object('anexo_id', v_anexo.id, 'anterior_id', v_card.capa_anexo_id));
  perform set_config('plt.capa_maquinaria', '', true);
  return case when p_anexo_id is null then 'tirada' else 'escolhida' end;
end;
$$;
comment on function public.plt_fn_card_capa(bigint, bigint, uuid) is
  'SESSAO-73: escolhe o anexo como capa do card, ou tira a capa (anexo nulo). Quem pode anexar; nunca no PCP; áudio não. Idempotente (ja_estava). Fatos capa_escolhida / capa_tirada.';
revoke all on function public.plt_fn_card_capa(bigint, bigint, uuid) from public, anon;
grant execute on function public.plt_fn_card_capa(bigint, bigint, uuid) to authenticated;

-- Os anexos do card, num lugar só: a janela (30 na abertura) e a lista (no clique).
drop function if exists plt_privado.fn_anexos_do_card(bigint, boolean, integer);
create function plt_privado.fn_anexos_do_card(p_card_id bigint, p_com_removidos boolean, p_limite integer)
returns table (id bigint, tipo text, caminho text, nome_arquivo text, mime text, tamanho integer,
               duracao_s integer, enviado_por uuid, enviado_por_nome text, enviado_em timestamptz,
               removido_em timestamptz, removido_por_nome text,
               miniatura text, thumbhash text, largura integer, altura integer, pode_tirar boolean)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  with eu as materialized (
    select plt_privado.fn_usuario_atual() as id,
           plt_privado.fn_pode_editar_card(p_card_id) or plt_privado.fn_eh_admin() as edita
  )
  select a.id, a.tipo, a.caminho, a.nome_arquivo, a.mime, a.tamanho, a.duracao_s,
         a.enviado_por, u.nome, a.enviado_em, a.removido_em, ur.nome,
         a.miniatura, a.thumbhash, a.largura, a.altura,
         -- a mesma regra de plt_fn_anexo_remover
         a.removido_em is null and (eu.edita or coalesce(a.enviado_por = eu.id, false))
    from public.plt_anexos a
    cross join eu
    left join public.plt_usuarios u on u.id = a.enviado_por
    left join public.plt_usuarios ur on ur.id = a.removido_por
   where a.card_id = p_card_id and (a.removido_em is null or p_com_removidos)
   order by a.enviado_em desc, a.id desc
   limit p_limite;
$$;
revoke all on function plt_privado.fn_anexos_do_card(bigint, boolean, integer) from public, anon, authenticated;

drop function if exists public.plt_fn_anexos(bigint, boolean);
create function public.plt_fn_anexos(p_card_id bigint, p_com_removidos boolean default false)
returns table (id bigint, tipo text, caminho text, nome_arquivo text, mime text, tamanho integer,
               duracao_s integer, enviado_por uuid, enviado_por_nome text, enviado_em timestamptz,
               removido_em timestamptz, removido_por_nome text,
               miniatura text, thumbhash text, largura integer, altura integer, pode_tirar boolean)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select a.*
    from plt_privado.fn_anexos_do_card(p_card_id, coalesce(p_com_removidos, false) and plt_privado.fn_eh_admin(), 100) a
   where plt_privado.fn_pode_anexar(p_card_id)
   order by a.enviado_em desc, a.id desc;
$$;
revoke all on function public.plt_fn_anexos(bigint, boolean) from public, anon;
grant execute on function public.plt_fn_anexos(bigint, boolean) to authenticated;

-- A frente do card (recriada da vigente — 20261112050000): + 'capa', só quando há.
create or replace function plt_privado.fn_quadro_cards(p_ids bigint[])
returns jsonb
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', c.id, 'tipo', c.tipo, 'pedido_id', c.pedido_id, 'card_pai_id', c.card_pai_id,
           'item_seq', c.item_seq, 'item_codigo', c.item_codigo, 'item_descricao', c.item_descricao,
           'indice_unidade', c.indice_unidade, 'total_unidades', c.total_unidades,
           'setor_atual_id', c.setor_atual_id, 'etapa_atual_id', c.etapa_atual_id, 'desde', c.desde,
           'executor_atual_id', c.executor_atual_id, 'responsavel_id', c.responsavel_id,
           'delegado_em', c.delegado_em, 'qualidade_atual', c.qualidade_atual, 'concluido_em', c.concluido_em,
           'pausado_em', c.pausado_em, 'liberado_completo_em', c.liberado_completo_em,
           'produto_tiny_id', c.produto_tiny_id, 'etiquetas', c.etiquetas,
           'parecer_pendente_id', c.parecer_pendente_id,
           -- SESSAO-31: a frente do card (D-125 / §2)
           'titulo', c.titulo, 'descricao', left(c.descricao, 600),
           'inicio_em', c.inicio_em, 'vence_em', c.vence_em, 'responsaveis', to_jsonb(c.responsaveis),
           'anexos_qtd', c.anexos_qtd, 'mensagens_qtd', c.mensagens_qtd,
           'vinculo_tipo', c.vinculo_tipo, 'vinculo_id', c.vinculo_id,
           'vinculo_rotulo', case when c.vinculo_tipo is null then null
                                  else plt_privado.fn_vinculo_rotulo(c.vinculo_tipo, c.vinculo_id) end,
           'ajuste_destino', c.ajuste_destino, 'criado_por_id', c.criado_por_id,
           'pausa_motivo', c.pausa_motivo,
           'auxiliares', to_jsonb(c.auxiliares),
           -- SESSAO-38 (D-150): a prioridade efetiva (a peça herda a do pedido)
           -- e a data de entrega (a do pedido no Tiny, ao vivo; no avulso, o vencimento)
           'prioridade', v.prioridade,
           'prioridade_herdada', v.prioridade_herdada,
           'data_entrega', v.data_entrega
         )
         -- SESSAO-48: a peça cancelada (quando saiu, o motivo, o pedido de antes) e a que
         -- espera a decisão do destino — as chaves só nascem quando há o que dizer (E-237)
         || case when c.cancelada_em is null then '{}'::jsonb
                 else jsonb_build_object('cancelada_em', c.cancelada_em, 'cancelada_motivo', c.cancelada_motivo,
                                         'cancelada_pedido_numero',
                                         (select pp.numero from public.pedidos pp where pp.id = c.cancelada_pedido_id)) end
         || case when c.destino_pendente_em is null then '{}'::jsonb
                 else jsonb_build_object('destino_pendente_em', c.destino_pendente_em) end
         -- SESSAO-50 (bloco A): a observação do item do Tiny que a peça cobre — só quando há
         || case when ob.texto is null then '{}'::jsonb
                 else jsonb_build_object('observacao_item', ob.texto) end
         -- SESSAO-73: a capa (a regra única: fn_capas_dos_cards) — só quando há
         || case when cp.capa is null then '{}'::jsonb
                 else jsonb_build_object('capa', cp.capa) end
         order by o.ord), '[]'::jsonb)
    from unnest(p_ids) with ordinality as o(id, ord)
    join public.plt_cards c on c.id = o.id
    join plt_privado.vw_card_ordem v on v.id = c.id
    -- SESSAO-50 (bloco A): a regra única da observação — UMA chamada por página
    left join plt_privado.fn_observacao_das_unidades(p_ids) ob on ob.card_id = c.id
    -- SESSAO-73: as capas da página — UMA chamada por página
    left join plt_privado.fn_capas_dos_cards(p_ids) cp on cp.card_id = c.id;
$$;
revoke all on function plt_privado.fn_quadro_cards(bigint[]) from public, anon, authenticated;

-- A janela do card (recriada da vigente — 20261031040000): + 'anexos' e 'anexos_total'.
CREATE OR REPLACE FUNCTION public.plt_fn_card_janela(p_card_id bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare
  v_card     public.plt_cards%rowtype;
  v_editar   boolean;
  v_pessoas  uuid[];
  v_eu       uuid := plt_privado.fn_usuario_atual();
  v_admin    boolean := plt_privado.fn_eh_admin();
  v_pcp      boolean := plt_privado.fn_pode_ver_expedicao();
  v_ids      bigint[];
  v_feitos   bigint[];
  v_planeja  boolean;
  v_setores  jsonb;
  v_pedido   public.pedidos%rowtype;
  v_prio     record;
begin
  select * into v_card from public.plt_cards where id = p_card_id;
  if not found then
    raise exception 'Card % não existe.', p_card_id using errcode = 'no_data_found';
  end if;
  if not plt_privado.fn_pode_anexar(p_card_id) then
    raise exception 'Você não vê este card.' using errcode = 'insufficient_privilege';
  end if;
  v_editar := plt_privado.fn_pode_editar_card(p_card_id);
  select * into v_pedido from public.pedidos where id = v_card.pedido_id;
  select v.prioridade, v.prioridade_herdada into v_prio from plt_privado.vw_card_ordem v where v.id = p_card_id;

  -- Os cards cuja história conta: o próprio; no card do pedido, as peças dele;
  -- na reposição, as peças que ela gerou.
  v_ids := case v_card.tipo
             when 'pedido' then coalesce((select array_agg(u.id) from public.plt_cards u
                                           where u.pedido_id = v_card.pedido_id and u.tipo = 'unidade'), '{}')
             when 'reposicao' then coalesce((select array_agg(u.id) from public.plt_cards u
                                              where u.card_pai_id = v_card.id and u.tipo = 'unidade'), '{}')
             else array[v_card.id]
           end;
  v_feitos := case when v_card.tipo in ('unidade', 'avulso') then plt_privado.fn_setores_executados(p_card_id) else '{}' end;
  -- Definir o responsável dos próximos setores (D-152): admin, PCP/logística,
  -- o líder do setor do card (o líder do setor escolhido também — linha a linha).
  v_planeja := v_card.tipo in ('unidade', 'avulso') and v_card.arquivado_em is null and v_eu is not null;

  with fatos as (
    select coalesce(e.setor_origem_id, e.setor_destino_id) as setor_id, e.tipo, e.usuario_id, min(e.ocorrido_em) as primeiro
      from public.plt_eventos e
     where e.card_id = any (v_ids)
       and e.tipo in ('execucao_iniciada', 'auxilio_iniciado')
       and e.usuario_id is not null
       and not exists (select 1 from public.plt_eventos x where x.tipo = 'estorno' and x.evento_referencia_id = e.id)
     group by 1, 2, 3
  )
  select coalesce(jsonb_agg(jsonb_build_object(
           'setor_id', s.id, 'setor_nome', s.nome, 'ordem', s.ordem,
           'executaram', coalesce((select jsonb_agg(f.usuario_id order by f.primeiro)
                                     from fatos f where f.setor_id = s.id and f.tipo = 'execucao_iniciada'), '[]'::jsonb),
           'auxiliaram', coalesce((select jsonb_agg(f.usuario_id order by f.primeiro)
                                     from fatos f where f.setor_id = s.id and f.tipo = 'auxilio_iniciado'
                                      and not exists (select 1 from fatos g where g.setor_id = s.id and g.tipo = 'execucao_iniciada'
                                                       and g.usuario_id = f.usuario_id)), '[]'::jsonb),
           'planejados', coalesce(v_card.responsaveis_setor -> s.id::text, '[]'::jsonb),
           'executado', exists (select 1 from fatos f where f.setor_id = s.id),
           'atual', s.id = v_card.setor_atual_id,
           'pode_planejar', v_planeja and not (s.id = any (v_feitos))
                            and (v_admin or v_pcp
                                 or (v_card.setor_atual_id is not null and plt_privado.fn_eh_lider_de(v_card.setor_atual_id))
                                 or plt_privado.fn_eh_lider_de(s.id))
         ) order by s.ordem, s.id), '[]'::jsonb)
    into v_setores
    from public.plt_setores s
   where s.ativo and s.papel_no_fluxo = 'producao';

  v_pessoas := array_remove(v_card.responsaveis || v_card.criado_por_id || v_card.executor_atual_id, null)
               || v_card.auxiliares
               || coalesce((select array_agg(distinct x::uuid)
                              from jsonb_array_elements(v_setores) s
                              cross join lateral jsonb_array_elements_text((s -> 'executaram') || (s -> 'auxiliaram') || (s -> 'planejados')) as t(x)),
                           '{}');

  return jsonb_build_object(
    'card', plt_privado.fn_quadro_cards(array[p_card_id]) -> 0,
    'arquivado_em', v_card.arquivado_em,
    'criado_em', v_card.criado_em,
    'setor', (select jsonb_build_object('id', s.id, 'nome', s.nome, 'codigo', s.codigo, 'papel_no_fluxo', s.papel_no_fluxo)
                from public.plt_setores s where s.id = v_card.setor_atual_id),
    'etapa', (select jsonb_build_object('id', e.id, 'nome', e.nome, 'eh_fila', e.eh_fila)
                from public.plt_etapas e where e.id = v_card.etapa_atual_id),
    'execucao', (select jsonb_build_object('usuario_id', v.usuario_inicio_id, 'iniciou_em', v.iniciou_em)
                   from public.plt_vw_execucoes v where v.card_id = p_card_id and v.em_andamento
                  order by v.iniciou_em desc limit 1),
    -- SESSAO-42: o tempo do móvel no setor pelo cálculo único
    'tempo', plt_privado.fn_tempo_card_vivo(p_card_id),
    'auxilios', coalesce((
      select jsonb_agg(jsonb_build_object('usuario_id', a.usuario_id, 'iniciado_em', a.iniciado_em,
                                          'pausado_em', a.pausado_em, 'pausa_motivo', a.pausa_motivo,
                                          'segundos', a.segundos, 'ultimo_inicio', a.ultimo_inicio)
             order by a.iniciado_em)
        from public.plt_auxilios a
       where a.card_id = p_card_id and a.encerrado_em is null), '[]'::jsonb),
    'pessoas', coalesce((select jsonb_object_agg(u.id, jsonb_build_object('nome', u.nome, 'foto', u.foto_caminho))
                           from public.plt_usuarios u where u.id = any (v_pessoas)), '{}'::jsonb),
    'pedido', case when v_pedido.id is null then null else
                jsonb_build_object('pedido_id', v_pedido.id, 'numero', v_pedido.numero,
                                   'cliente_nome', coalesce((select cl.nome from public.clientes cl where cl.id = v_pedido.cliente_id), ''),
                                   'situacao', v_pedido.situacao, 'data_prevista', plt_privado.fn_data_entrega(v_pedido.id, v_pedido.data_prevista),
                                   'data_pedido', v_pedido.data_pedido)
                -- SESSAO-38 (D-167): a entrada no PCP, a liberação e o stand-by — o
                -- "Tempo útil em PCP" do histórico
                || plt_privado.fn_pcp_tempo_do_pedido(v_pedido.id) end,
    -- SESSAO-38 (D-150): o prazo — do pedido no Tiny (início = a data do
    -- pedido, vencimento = a data de entrega do vendedor) ou, sem pedido, o
    -- digitado no card.
    'prazo', case when v_pedido.id is not null
                  then jsonb_build_object('inicio', v_pedido.data_pedido, 'vencimento', plt_privado.fn_data_entrega(v_pedido.id, v_pedido.data_prevista), 'do_pedido', true)
                  else jsonb_build_object('inicio', v_card.inicio_em, 'vencimento', v_card.vence_em, 'do_pedido', false) end,
    'prioridade', jsonb_build_object('valor', coalesce(v_prio.prioridade, 'comum'),
                                     'do_pedido', coalesce(v_prio.prioridade_herdada, false) and v_card.pedido_id is not null,
                                     'da_reposicao', coalesce(v_prio.prioridade_herdada, false) and v_card.pedido_id is null),
    'responsaveis_por_setor', v_setores,
    'campos', coalesce((
      select jsonb_agg(jsonb_build_object('id', f.id, 'nome', f.nome, 'tipo', f.tipo, 'opcoes', f.opcoes,
                                          'em_pecas', f.em_pecas, 'em_pedidos', f.em_pedidos, 'em_avulsos', f.em_avulsos,
                                          'arquivado_em', f.arquivado_em,
                                          'valor', (select vv.valor from public.plt_campos_valores vv
                                                     where vv.campo_id = f.id
                                                       and ((v_card.tipo = 'pedido' and vv.pedido_id = v_card.pedido_id)
                                                            or (v_card.tipo <> 'pedido' and vv.card_id = v_card.id))))
                       order by f.nome)
        from public.plt_campos f
       where f.arquivado_em is null
         and case v_card.tipo when 'avulso' then f.em_avulsos
                              when 'pedido' then f.em_pedidos
                              else f.em_pecas end), '[]'::jsonb),
    'etiquetas', coalesce((select jsonb_agg(jsonb_build_object('id', t.id, 'nome', t.nome, 'cor', t.cor,
                                                               'arquivada_em', t.arquivada_em) order by t.nome)
                             from public.plt_etiquetas t), '[]'::jsonb),
    -- SESSAO-73: os anexos do card já vêm na abertura (os 30 mais recentes, com
    -- as miniaturas) e o total; a capa vem dentro de 'card'
    'anexos', coalesce((select jsonb_agg(to_jsonb(a) order by a.enviado_em desc, a.id desc)
                          from plt_privado.fn_anexos_do_card(p_card_id, false, 30) a), '[]'::jsonb),
    'anexos_total', (select count(*) from public.plt_anexos a where a.card_id = p_card_id and a.removido_em is null),
    'permissoes', jsonb_build_object(
      'editar', v_editar and v_card.arquivado_em is null,
      'editar_nome', v_editar and v_card.tipo = 'avulso' and v_card.arquivado_em is null,
      'concluir', v_card.tipo = 'avulso' and v_card.arquivado_em is null
                  and (v_editar or v_card.setor_atual_id in (select plt_privado.fn_setores_do_usuario())
                       or v_admin),
      'anexar', v_card.arquivado_em is null,
      'ver_removidos', v_admin,
      'pausar', v_card.executor_atual_id is not null and v_card.pausado_em is null and v_card.arquivado_em is null
                and (v_card.executor_atual_id = v_eu or v_admin
                     or v_eu = any (v_card.auxiliares)
                     or (v_card.setor_atual_id is not null and plt_privado.fn_eh_lider_de(v_card.setor_atual_id))),
      'retomar', v_card.pausado_em is not null and v_card.arquivado_em is null
                 and (v_card.executor_atual_id = v_eu or v_admin
                      or (v_card.setor_atual_id is not null and plt_privado.fn_eh_lider_de(v_card.setor_atual_id))),
      'auxiliar', v_card.executor_atual_id is not null and v_card.arquivado_em is null
                  and v_card.concluido_em is null,
      'sair_auxilio', v_eu = any (v_card.auxiliares),
      -- SESSAO-38 (D-151): mudar a prioridade (na peça, muda a do pedido)
      'priorizar', v_card.arquivado_em is null and plt_privado.fn_pode_priorizar(p_card_id)
                   and (v_card.tipo <> 'unidade' or v_card.pedido_id is not null or v_card.card_pai_id is not null),
      -- as datas do card de pedido vêm do Tiny: não se editam aqui
      'editar_datas', v_editar and v_card.arquivado_em is null and v_pedido.id is null)
  );
end;
$function$;
