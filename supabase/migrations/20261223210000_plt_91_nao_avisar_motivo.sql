-- ============================================================================
-- PLATAFORMA DOMOBY · SESSAO-91 — "Não avisar" só com motivo
-- (pedido do dono, 23/12/2026 21:58: "Preciso de uma opção que quando seja
-- marcado nao avisar, seja informado o motivo de forma obrigatoria"; o formato
-- "Lista + Outro", na resposta logo depois)
--
-- Marcar "Não avisar" (Rotas › Programação › Já programadas) passa a exigir o
-- motivo, escolhido numa lista com "Outro" (texto de 5 a 300 letras). O motivo
-- aparece no selo do pedido, vai junto para o "Não avisado" da mensagem da
-- véspera (fica guardado depois que o pedido sai da rota) e fica na Auditoria.
--
--   1 · plt_programacoes + nao_avisar_motivo (o código: cliente_pediu,
--       ja_combinado, sem_whatsapp, outro), nao_avisar_texto (só no "Outro"),
--       nao_avisar_por e nao_avisar_em (quem marcou ou trocou o motivo, e
--       quando). Os já marcados ficam como estão: marcados, sem motivo
--       ("motivo não informado") — a regra aceita a marca antiga sem motivo,
--       mas a porta não marca mais sem ele.
--   2 · plt_avisos_entrega + nao_avisar_motivo e nao_avisar_texto: o motivo que
--       foi junto no "Não avisado".
--   3 · plt_privado.fn_nao_avisar_rotulo(código, texto): o motivo em língua de
--       gente (para a Auditoria).
--   4 · plt_privado.fn_logar_programacao (do corpo vivo, 20261211100000):
--       trocar o motivo não vira "entrega reprogramada" (a porta registra).
--   5 · A porta nova plt_fn_programacao_nao_avisar(card, marcar, motivo, texto):
--       a mesma permissão e o mesmo filtro do modo espião de hoje (do corpo
--       vivo, 20261211370000); marcar exige um dos quatro códigos (e o texto no
--       "Outro"); desmarcar não pede motivo e limpa o motivo; marcado de novo
--       com outro motivo = trocar o motivo. Cada gesto vai para a Auditoria com
--       o motivo. A porta antiga, de dois parâmetros, fica só para desmarcar
--       (marcar por ela é recusado): o site antigo continua desmarcando até o
--       novo subir.
--   6 · plt_fn_aviso_entrega_preparar (do corpo vivo, 20261211100000): o "Não
--       avisado" do pedido marcado leva o motivo (no aviso e no fato).
--   7 · plt_privado.fn_aviso_selo (do corpo vivo, 20261211100000): o selo traz
--       o motivo, o texto, quem marcou e quando. A lista de "Já programadas"
--       (plt_fn_programadas) NÃO muda: o selo já vinha nela.
--
-- DADOS: nenhum dado existente muda. As colunas novas nascem vazias; os pedidos
-- já marcados continuam marcados, sem motivo. Nada roda na hora.
-- Rodar duas vezes dá o mesmo.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1 · O motivo na programação
-- ----------------------------------------------------------------------------
alter table public.plt_programacoes add column if not exists nao_avisar_motivo text;
alter table public.plt_programacoes add column if not exists nao_avisar_texto  text;
alter table public.plt_programacoes add column if not exists nao_avisar_por    uuid references public.plt_usuarios(id);
alter table public.plt_programacoes add column if not exists nao_avisar_em     timestamptz;

alter table public.plt_programacoes drop constraint if exists plt_programacoes_nao_avisar_motivo_ck;
alter table public.plt_programacoes add constraint plt_programacoes_nao_avisar_motivo_ck check (
  (nao_avisar_motivo is null or nao_avisar_motivo in ('cliente_pediu', 'ja_combinado', 'sem_whatsapp', 'outro'))
  -- sem a marca, sem motivo (desmarcar limpa)
  and (nao_avisar or (nao_avisar_motivo is null and nao_avisar_texto is null and nao_avisar_por is null and nao_avisar_em is null))
  -- o texto é só do "Outro", e o "Outro" sempre tem texto (5 a 300 letras)
  and (nao_avisar_texto is null or (nao_avisar_motivo = 'outro' and char_length(btrim(nao_avisar_texto)) between 5 and 300))
  and (nao_avisar_motivo is distinct from 'outro' or nao_avisar_texto is not null)
);
create index if not exists plt_programacoes_nao_avisar_por_idx on public.plt_programacoes (nao_avisar_por);

comment on column public.plt_programacoes.nao_avisar_motivo is
  'SESSAO-91: por que não avisar (código): cliente_pediu, ja_combinado, sem_whatsapp, outro. Nulo com nao_avisar = marcado antes da SESSAO-91 ("motivo não informado"). Só a porta plt_fn_programacao_nao_avisar grava.';
comment on column public.plt_programacoes.nao_avisar_texto is
  'SESSAO-91: o texto do motivo "Outro" (5 a 300 letras). Nos outros motivos, nulo.';
comment on column public.plt_programacoes.nao_avisar_por is
  'SESSAO-91: quem marcou "Não avisar" (ou trocou o motivo por último).';
comment on column public.plt_programacoes.nao_avisar_em is
  'SESSAO-91: quando marcou "Não avisar" (ou trocou o motivo por último).';

-- ----------------------------------------------------------------------------
-- 2 · O motivo que vai junto no "Não avisado"
-- ----------------------------------------------------------------------------
alter table public.plt_avisos_entrega add column if not exists nao_avisar_motivo text;
alter table public.plt_avisos_entrega add column if not exists nao_avisar_texto  text;
alter table public.plt_avisos_entrega drop constraint if exists plt_avisos_entrega_nao_avisar_motivo_ck;
alter table public.plt_avisos_entrega add constraint plt_avisos_entrega_nao_avisar_motivo_ck check (
  nao_avisar_motivo is null or nao_avisar_motivo in ('cliente_pediu', 'ja_combinado', 'sem_whatsapp', 'outro'));
comment on column public.plt_avisos_entrega.nao_avisar_motivo is
  'SESSAO-91: no "Não avisado" de um pedido marcado "Não avisar", o motivo (código) daquele momento. Nulo = sem motivo informado (ou outro motivo do não avisado).';
comment on column public.plt_avisos_entrega.nao_avisar_texto is
  'SESSAO-91: o texto do motivo "Outro", junto com o código.';

-- ----------------------------------------------------------------------------
-- 3 · O motivo em língua de gente (Auditoria)
-- ----------------------------------------------------------------------------
create or replace function plt_privado.fn_nao_avisar_rotulo(p_motivo text, p_texto text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case p_motivo
           when 'cliente_pediu' then 'Cliente pediu para não receber mensagem'
           when 'ja_combinado'  then 'Entrega já combinada direto com o cliente'
           when 'sem_whatsapp'  then 'Número sem WhatsApp ou errado'
           when 'outro'         then 'Outro: ' || coalesce(btrim(p_texto), '')
           else 'motivo não informado'
         end;
$$;
revoke all on function plt_privado.fn_nao_avisar_rotulo(text, text) from public, anon, authenticated;

-- ----------------------------------------------------------------------------
-- 4 · A trilha da programação (recriada da vigente — 20261211100000_plt_aviso_da_vespera.sql)
-- ----------------------------------------------------------------------------
create or replace function plt_privado.fn_logar_programacao()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_acao text;
  v_ctx  jsonb;
begin
  if tg_op = 'INSERT' then
    v_acao := 'entrega_programada';
    v_ctx := jsonb_build_object('card_id', new.card_id, 'data', new.data_entrega,
                                'caminhao_id', new.caminhao_id, 'rota', new.rota);
  elsif tg_op = 'DELETE' then
    v_acao := 'programacao_removida';
    v_ctx := jsonb_build_object('card_id', old.card_id, 'data', old.data_entrega,
                                'caminhao_id', old.caminhao_id, 'rota', old.rota);
  else
    -- SESSAO-28 (D-109): só a ordem mudou → quem registra é o gesto
    -- "Salvar ordem" (plt_fn_ordenar_rota), uma linha para a rota inteira.
    if new.data_entrega is not distinct from old.data_entrega
       and new.caminhao_id is not distinct from old.caminhao_id
       and new.rota is not distinct from old.rota
       and new.ordem is distinct from old.ordem then
      return null;
    end if;
    -- SESSAO-80: só o "Não avisar" mudou → quem registra é a porta dele
    -- SESSAO-91: o motivo dele (trocar o motivo) também é da porta
    if new.data_entrega is not distinct from old.data_entrega
       and new.caminhao_id is not distinct from old.caminhao_id
       and new.rota is not distinct from old.rota
       and new.ordem is not distinct from old.ordem
       and (new.nao_avisar is distinct from old.nao_avisar
            or new.nao_avisar_motivo is distinct from old.nao_avisar_motivo
            or new.nao_avisar_texto is distinct from old.nao_avisar_texto
            or new.nao_avisar_por is distinct from old.nao_avisar_por
            or new.nao_avisar_em is distinct from old.nao_avisar_em) then
      return null;
    end if;
    v_acao := 'entrega_reprogramada';
    v_ctx := jsonb_strip_nulls(jsonb_build_object(
      'card_id', new.card_id,
      'data_antes',     case when new.data_entrega is distinct from old.data_entrega then old.data_entrega end,
      'data_depois',    case when new.data_entrega is distinct from old.data_entrega then new.data_entrega end,
      'caminhao_antes', case when new.caminhao_id  is distinct from old.caminhao_id  then old.caminhao_id  end,
      'caminhao_depois',case when new.caminhao_id  is distinct from old.caminhao_id  then new.caminhao_id  end,
      -- SESSAO-31 (D-128)
      'rota_antes',     case when new.rota is distinct from old.rota then old.rota end,
      'rota_depois',    case when new.rota is distinct from old.rota then new.rota end));
  end if;

  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
  values (plt_privado.fn_usuario_atual(), v_acao, v_ctx);
  return null;
end;
$$;

-- ----------------------------------------------------------------------------
-- 5 · A porta: marcar exige o motivo
-- ----------------------------------------------------------------------------
create or replace function public.plt_fn_programacao_nao_avisar(p_card_id bigint, p_nao_avisar boolean, p_motivo text, p_texto text)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu     uuid := plt_privado.fn_usuario_atual();
  v_prog   public.plt_programacoes%rowtype;
  v_marcar boolean := coalesce(p_nao_avisar, false);
  v_motivo text := nullif(btrim(coalesce(p_motivo, '')), '');
  v_texto  text := nullif(btrim(coalesce(p_texto, '')), '');
begin
  if v_eu is null or not plt_privado.fn_pode('rotas.programacao.programar') then
    raise exception 'Você não tem a permissão de programar um pedido.' using errcode = 'insufficient_privilege';
  end if;
  if v_marcar then
    if v_motivo is null or v_motivo not in ('cliente_pediu', 'ja_combinado', 'sem_whatsapp', 'outro') then
      raise exception 'Escolha o motivo de não avisar o cliente.' using errcode = 'check_violation';
    end if;
    if v_motivo = 'outro' then
      if v_texto is null or char_length(v_texto) < 5 then
        raise exception 'Escreva o motivo de não avisar o cliente (pelo menos 5 letras).' using errcode = 'check_violation';
      end if;
      if char_length(v_texto) > 300 then
        raise exception 'O motivo pode ter até 300 letras.' using errcode = 'check_violation';
      end if;
    else
      v_texto := null;
    end if;
  else
    v_motivo := null;
    v_texto := null;
  end if;
  select * into v_prog from (select * from public.plt_programacoes where (plt_programacoes.espiao is null or plt_programacoes.espiao = plt_privado.fn_espiao_atual())) plt_programacoes where card_id = p_card_id for update;
  if v_prog.card_id is null then
    raise exception 'Este pedido não está programado.' using errcode = 'no_data_found';
  end if;

  if not v_marcar then
    -- desmarcar: sem motivo; a marca e o motivo saem juntos
    if v_prog.nao_avisar then
      update public.plt_programacoes
         set nao_avisar = false, nao_avisar_motivo = null, nao_avisar_texto = null, nao_avisar_por = null, nao_avisar_em = null
       where card_id = p_card_id;
      insert into public.plt_logs_atividade (usuario_id, acao, rota, contexto)
      values (v_eu, 'aviso_entrega_avisar', '/fabrica/rotas/programacao',
              jsonb_build_object('card_id', p_card_id, 'data', v_prog.data_entrega,
                                 'motivo_antes', plt_privado.fn_nao_avisar_rotulo(v_prog.nao_avisar_motivo, v_prog.nao_avisar_texto)));
    end if;
  elsif not v_prog.nao_avisar then
    -- marcar, com o motivo
    update public.plt_programacoes
       set nao_avisar = true, nao_avisar_motivo = v_motivo, nao_avisar_texto = v_texto, nao_avisar_por = v_eu, nao_avisar_em = now()
     where card_id = p_card_id;
    insert into public.plt_logs_atividade (usuario_id, acao, rota, contexto)
    values (v_eu, 'aviso_entrega_nao_avisar', '/fabrica/rotas/programacao',
            jsonb_build_object('card_id', p_card_id, 'data', v_prog.data_entrega, 'nao_avisar_motivo', v_motivo,
                               'motivo_texto', plt_privado.fn_nao_avisar_rotulo(v_motivo, v_texto)));
  elsif v_prog.nao_avisar_motivo is distinct from v_motivo or v_prog.nao_avisar_texto is distinct from v_texto then
    -- já marcado: trocar (ou informar, nos marcados sem motivo) o motivo
    update public.plt_programacoes
       set nao_avisar_motivo = v_motivo, nao_avisar_texto = v_texto, nao_avisar_por = v_eu, nao_avisar_em = now()
     where card_id = p_card_id;
    insert into public.plt_logs_atividade (usuario_id, acao, rota, contexto)
    values (v_eu, 'aviso_entrega_nao_avisar_motivo', '/fabrica/rotas/programacao',
            jsonb_build_object('card_id', p_card_id, 'data', v_prog.data_entrega, 'nao_avisar_motivo', v_motivo,
                               'motivo_texto', plt_privado.fn_nao_avisar_rotulo(v_motivo, v_texto),
                               'motivo_antes', plt_privado.fn_nao_avisar_rotulo(v_prog.nao_avisar_motivo, v_prog.nao_avisar_texto)));
  end if;
end;
$$;
comment on function public.plt_fn_programacao_nao_avisar(bigint, boolean, text, text) is
  'SESSAO-91 (D-736/D-737): "Não avisar" com motivo obrigatório (cliente_pediu, ja_combinado, sem_whatsapp, outro + texto de 5 a 300). Desmarcar não pede motivo e limpa; marcado de novo com outro motivo = trocar o motivo. Quem programa (rotas.programacao.programar); filtro do modo espião. Registra na Auditoria com o motivo.';
revoke all on function public.plt_fn_programacao_nao_avisar(bigint, boolean, text, text) from public, anon;
grant execute on function public.plt_fn_programacao_nao_avisar(bigint, boolean, text, text) to authenticated;

-- A porta antiga (o site de antes da SESSAO-91): só desmarca.
create or replace function public.plt_fn_programacao_nao_avisar(p_card_id bigint, p_nao_avisar boolean)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
-- RECRIADA DEPOIS DA TROCA (SESSAO-91): só desmarca; marcar exige o motivo, pela porta de quatro parâmetros (a mesma permissão)
begin
  if plt_privado.fn_usuario_atual() is null or not plt_privado.fn_pode('rotas.programacao.programar') then
    raise exception 'Você não tem a permissão de programar um pedido.' using errcode = 'insufficient_privilege';
  end if;
  if coalesce(p_nao_avisar, false) then
    raise exception 'Escolha o motivo de não avisar o cliente (atualize a página para ver a lista de motivos).' using errcode = 'check_violation';
  end if;
  perform public.plt_fn_programacao_nao_avisar(p_card_id, false, null::text, null::text);
end;
$$;
comment on function public.plt_fn_programacao_nao_avisar(bigint, boolean) is
  'SESSAO-80, revista na SESSAO-91: a porta antiga só desmarca ("Avisar o cliente"); marcar exige o motivo, pela porta de quatro parâmetros.';
revoke all on function public.plt_fn_programacao_nao_avisar(bigint, boolean) from public, anon;
grant execute on function public.plt_fn_programacao_nao_avisar(bigint, boolean) to authenticated;

-- ----------------------------------------------------------------------------
-- 6 · A rodada leva o motivo para o "Não avisado" (recriada da vigente — 20261211100000)
-- ----------------------------------------------------------------------------
create or replace function public.plt_fn_aviso_entrega_preparar(p_criar boolean, p_manual boolean default false)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_cfg     public.plt_avisos_entrega_config%rowtype;
  v_amanha  date := (now() at time zone 'America/Fortaleza')::date + 1;
  v_rodada  text := case when p_manual then 'manual-' || to_char(clock_timestamp(), 'YYYYMMDDHH24MISSMS') else 'auto' end;
  v_contato jsonb;
  v_chave   text;
  v_alvos   integer;
  v_criados integer := 0;
  v_n       integer;
begin
  select * into v_cfg from public.plt_avisos_entrega_config where id = 1;
  if v_cfg.situacao = 'desligada' then
    return jsonb_build_object('situacao', 'desligada', 'avisos', '[]'::jsonb);
  end if;
  if p_manual and v_cfg.situacao <> 'teste' then
    raise exception 'O "Enviar teste agora" só vale com a situação em Teste.' using errcode = 'check_violation';
  end if;
  perform pg_advisory_xact_lock(hashtext('plt_aviso_entrega_preparar'));

  if coalesce(p_criar, false) or p_manual then
    create temporary table if not exists tmp_aviso_alvos on commit drop as
      select * from plt_privado.fn_aviso_entrega_alvos(v_amanha) with no data;
    truncate tmp_aviso_alvos;
    insert into tmp_aviso_alvos select * from plt_privado.fn_aviso_entrega_alvos(v_amanha);
    select count(*) into v_alvos from tmp_aviso_alvos;

    if v_cfg.situacao = 'producao' and not p_manual then
      -- um aviso por cliente (os pedidos dele juntos), a janela da rota que começa mais cedo
      insert into public.plt_avisos_entrega (dia_entrega, caminhao_id, rota, card_ids, pedido_ids, numeros,
                                             telefone_chave, cliente_nome, endereco_curto, janela_inicio, janela_fim,
                                             modo, rodada)
      select v_amanha,
             (array_agg(a.caminhao_id order by a.inicio, a.ordem nulls last, a.numero))[1],
             (array_agg(a.rota order by a.inicio, a.ordem nulls last, a.numero))[1],
             array_agg(a.card_id order by a.numero), array_agg(a.pedido_id order by a.numero), array_agg(a.numero order by a.numero),
             a.chave,
             (array_agg(a.cliente_nome order by a.numero))[1],
             (array_agg(a.endereco_curto order by a.numero))[1],
             min(a.inicio), (array_agg(a.fim order by a.inicio))[1],
             'producao', 'auto'
        from tmp_aviso_alvos a
       where a.chave is not null and not a.nao_avisar
       group by a.chave
      on conflict (dia_entrega, telefone_chave, modo, rodada) do nothing;
      get diagnostics v_n = row_count;
      v_criados := v_criados + v_n;
      -- sem celular ou "Não avisar": fica registrado, um por pedido ("Não avisado")
      -- SESSAO-91: o motivo do "Não avisar" vai junto (no aviso e no fato), para
      -- ficar guardado depois que o pedido sai da rota
      with novos as (
        insert into public.plt_avisos_entrega (dia_entrega, caminhao_id, rota, card_ids, pedido_ids, numeros,
                                               telefone_chave, cliente_nome, endereco_curto, janela_inicio, janela_fim,
                                               modo, rodada, situacao, motivo, nao_avisar_motivo, nao_avisar_texto)
        select v_amanha, a.caminhao_id, a.rota, array[a.card_id], array[a.pedido_id], array[a.numero],
               'pedido:' || a.card_id, a.cliente_nome, a.endereco_curto, a.inicio, a.fim, 'producao', 'auto',
               'nao_avisado', case when a.nao_avisar then 'nao_avisar' else 'sem_celular' end,
               case when a.nao_avisar then pr.nao_avisar_motivo end,
               case when a.nao_avisar then pr.nao_avisar_texto end
          from tmp_aviso_alvos a
          left join (select * from public.plt_programacoes
                      where (plt_programacoes.espiao is null or plt_programacoes.espiao = plt_privado.fn_espiao_atual())) pr
                 on pr.card_id = a.card_id
         where a.chave is null or a.nao_avisar
        on conflict (dia_entrega, telefone_chave, modo, rodada) do nothing
        returning id, motivo, nao_avisar_motivo, nao_avisar_texto
      )
      insert into public.plt_avisos_entrega_eventos (aviso_id, tipo, dados)
      select n.id, 'nao_avisado', jsonb_strip_nulls(jsonb_build_object('motivo', n.motivo,
                                                                         'nao_avisar_motivo', n.nao_avisar_motivo,
                                                                         'nao_avisar_texto', n.nao_avisar_texto))
        from novos n;
    elsif v_cfg.situacao = 'teste' then
      for v_contato in select * from jsonb_array_elements(v_cfg.contatos_teste) loop
        v_chave := plt_privado.fn_celular_chave(v_contato ->> 'telefone');
        continue when v_chave is null;
        if exists (select 1 from tmp_aviso_alvos a where a.chave = v_chave and not a.nao_avisar) then
          -- o contato de teste com pedido na rota de amanhã: o próprio pedido, de verdade
          insert into public.plt_avisos_entrega (dia_entrega, caminhao_id, rota, card_ids, pedido_ids, numeros,
                                                 telefone_chave, cliente_nome, endereco_curto, janela_inicio, janela_fim,
                                                 modo, rodada)
          select v_amanha,
                 (array_agg(a.caminhao_id order by a.inicio, a.ordem nulls last, a.numero))[1],
                 (array_agg(a.rota order by a.inicio, a.ordem nulls last, a.numero))[1],
                 array_agg(a.card_id order by a.numero), array_agg(a.pedido_id order by a.numero),
                 array_agg(a.numero order by a.numero), v_chave,
                 (array_agg(a.cliente_nome order by a.numero))[1], (array_agg(a.endereco_curto order by a.numero))[1],
                 min(a.inicio), (array_agg(a.fim order by a.inicio))[1], 'teste', v_rodada
            from tmp_aviso_alvos a
           where a.chave = v_chave and not a.nao_avisar
          on conflict (dia_entrega, telefone_chave, modo, rodada) do nothing;
        else
          -- sem pedido: uma AMOSTRA (o primeiro pedido da rota, com o nome do contato) que não mexe em nada
          insert into public.plt_avisos_entrega (dia_entrega, caminhao_id, rota, card_ids, pedido_ids, numeros,
                                                 telefone_chave, cliente_nome, endereco_curto, janela_inicio, janela_fim,
                                                 modo, rodada)
          select v_amanha, a.caminhao_id, a.rota, array[a.card_id], array[a.pedido_id], array[a.numero], v_chave,
                 coalesce(nullif(btrim(v_contato ->> 'nome'), ''), a.cliente_nome), a.endereco_curto, a.inicio, a.fim,
                 'amostra', v_rodada
            from tmp_aviso_alvos a
           order by a.caminhao_nome, a.caminhao_id, a.rota, a.ordem nulls last, a.numero
           limit 1
          on conflict (dia_entrega, telefone_chave, modo, rodada) do nothing;
        end if;
        get diagnostics v_n = row_count;
        v_criados := v_criados + v_n;
      end loop;
    end if;

    update public.plt_avisos_entrega_config
       set ultima_rodada = jsonb_build_object('em', now(), 'dia', v_amanha, 'situacao', v_cfg.situacao,
                                              'manual', p_manual, 'pedidos_na_rota', v_alvos, 'criados', v_criados,
                                              'resultado', case when v_alvos = 0 then 'sem_rota' else 'ok' end)
     where id = 1;
  end if;

  return jsonb_build_object(
    'situacao', v_cfg.situacao,
    'modelo', v_cfg.modelo,
    'mensagens', v_cfg.mensagens,
    'conversa', v_cfg.conversa,
    'avisos', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', a.id, 'modo', a.modo, 'dia_entrega', a.dia_entrega, 'rota', a.rota,
               'telefone', a.telefone_chave, 'cliente_nome', a.cliente_nome, 'numeros', a.numeros,
               'endereco_curto', a.endereco_curto,
               'janela_inicio', to_char(a.janela_inicio, 'HH24:MI'), 'janela_fim', to_char(a.janela_fim, 'HH24:MI'),
               'contato_id', a.contato_id,
               -- caiu no meio de uma tentativa: a próxima confere se a mensagem já saiu
               'incerto', a.situacao = 'enviando' or a.contato_id is not null)
             order by a.id)
        from public.plt_avisos_entrega a
       where a.dia_entrega = v_amanha
         and a.modo = any (case when v_cfg.situacao = 'producao' then array['producao'] else array['teste', 'amostra'] end)
         and (not p_manual or a.rodada = v_rodada)
         and (p_manual or a.rodada = 'auto')
         and (a.situacao = 'pendente'
              or (a.situacao = 'tentar' and coalesce(a.proxima_tentativa_em, now()) <= now())
              or (a.situacao = 'enviando' and a.enviando_em < now() - interval '10 minutes'))),
      '[]'::jsonb));
end;
$$;
comment on function public.plt_fn_aviso_entrega_preparar(boolean, boolean) is
  'SESSAO-80 (máquina): a rodada da mensagem da véspera — com p_criar, cria os avisos da rota de amanhã (Produção: um por cliente; sem celular / "Não avisar": registrado; Teste: só os contatos de teste — o próprio pedido ou uma amostra) e devolve os que falta mandar. Desligada: nada.';
revoke all on function public.plt_fn_aviso_entrega_preparar(boolean, boolean) from public, anon, authenticated;
grant execute on function public.plt_fn_aviso_entrega_preparar(boolean, boolean) to service_role;

-- ----------------------------------------------------------------------------
-- 7 · O selo com o motivo (recriado do vigente — 20261211100000)
-- ----------------------------------------------------------------------------
create or replace function plt_privado.fn_aviso_selo(p_card_id bigint, p_dia date, p_nao_avisar boolean)
returns jsonb
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select case
           when c.situacao is null or c.situacao = 'desligada' then null
           when a.id is not null then jsonb_strip_nulls(jsonb_build_object(
             'situacao', a.situacao, 'motivo', a.motivo, 'resposta', a.resposta, 'modo', a.modo,
             'enviado_em', a.enviado_em, 'respondido_em', a.respondido_em, 'conversa_id', a.conversa_id,
             'janela_inicio', to_char(a.janela_inicio, 'HH24:MI'), 'janela_fim', to_char(a.janela_fim, 'HH24:MI'),
             'horario', to_char(c.horario, 'HH24:MI'), 'nao_avisar', p_nao_avisar,
             -- SESSAO-91: o motivo — o que foi junto no "Não avisado"; antes da rodada, o da programação
             'nao_avisar_motivo', case when a.situacao = 'nao_avisado' and a.motivo = 'nao_avisar' then a.nao_avisar_motivo
                                       when p_nao_avisar then m.motivo end,
             'nao_avisar_texto', case when a.situacao = 'nao_avisado' and a.motivo = 'nao_avisar' then a.nao_avisar_texto
                                      when p_nao_avisar then m.texto end,
             'nao_avisar_por', m.por, 'nao_avisar_em', m.em))
           when p_nao_avisar then jsonb_strip_nulls(jsonb_build_object('situacao', 'agendado', 'nao_avisar', true,
                                                     'horario', to_char(c.horario, 'HH24:MI'),
                                                     'nao_avisar_motivo', m.motivo, 'nao_avisar_texto', m.texto,
                                                     'nao_avisar_por', m.por, 'nao_avisar_em', m.em))
           when c.situacao = 'producao' and p_dia > (now() at time zone 'America/Fortaleza')::date
             then jsonb_build_object('situacao', 'agendado', 'horario', to_char(c.horario, 'HH24:MI'),
                                     'vespera', p_dia - 1)
         end
    from (select 1) um
    left join public.plt_avisos_entrega_config c on c.id = 1
    left join lateral (
      select x.* from public.plt_avisos_entrega x
       where x.card_ids @> array[p_card_id] and x.dia_entrega = p_dia and x.modo <> 'amostra'
       order by x.criado_em desc limit 1) a on true
    -- SESSAO-91: quem marcou, quando e o motivo (só para o pedido marcado)
    left join lateral (
      select pr.nao_avisar_motivo as motivo, pr.nao_avisar_texto as texto, u.nome as por, pr.nao_avisar_em as em
        from (select * from public.plt_programacoes
               where (plt_programacoes.espiao is null or plt_programacoes.espiao = plt_privado.fn_espiao_atual())) pr
        left join public.plt_usuarios u on u.id = pr.nao_avisar_por
       where p_nao_avisar and pr.card_id = p_card_id) m on true;
$$;
revoke all on function plt_privado.fn_aviso_selo(bigint, date, boolean) from public, anon, authenticated;
revoke all on function plt_privado.fn_aviso_selo(bigint, date, boolean) from public, anon, authenticated;
