-- ============================================================================
-- SESSAO-100 · frente 3 — "Outra opção" no "Não entregue"
--
-- A porta do "não entregue", com a MESMA assinatura (o site de hoje continua
-- funcionando), passa a aceitar o motivo da lista vazio SÓ com o texto escrito:
--   · sem motivo da lista e sem texto válido (pelo menos 3 letras ou números;
--     espaço, ponto e traço não contam) recusa: "Escreva o motivo de não ter entregue.";
--   · até 200 letras;
--   · o texto É o motivo do fato (dados.motivo e a observação do evento), sem
--     motivo_id e sem repetir em dados.observacao — como a pausa e o Mover gravam;
--   · a regra da data combinada olha o botão, não o texto: na "Outra opção" a
--     data é sempre opcional (escrever "Entrega reagendada" não a torna obrigatória,
--     escrever "Cliente cancelou o pedido" não a esconde).
-- Nada mais muda: quem pode, o modo espião, a data, o "Já colocar na rota".
-- Só estrutura (a função); nenhum dado existente é gravado.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.plt_fn_entrega_nao_realizada(p_card_id bigint, p_motivo_id bigint, p_observacao text DEFAULT NULL::text, p_data_combinada date DEFAULT NULL::date, p_colocar_na_rota boolean DEFAULT false)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
-- RECRIADA DEPOIS DA TROCA (SESSAO-100): "Outra opção" — sem motivo da lista, o texto escrito é o motivo (3 a 200, com pelo menos 3 letras ou números)
declare
  v_usuario  uuid;
  v_card     public.plt_cards%rowtype;
  v_motivo   text;
  v_regra    text;
  v_prog     public.plt_programacoes%rowtype;
  v_evento   bigint;
  v_hoje     date := (now() at time zone 'America/Fortaleza')::date;
  v_colocar  boolean := coalesce(p_colocar_na_rota, false);
  v_marca    text;
  v_fim      integer;
  v_outro    text;
begin
  -- SESSAO-76: muda a data combinada do pedido real (a entrega do teste não existe: a cópia é card avulso) — de dentro de um teste do modo espião, recusa
  if plt_privado.fn_espiao_atual() is not null then
    raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.' using errcode = 'insufficient_privilege';
  end if;
  v_usuario := plt_privado.fn_usuario_atual();
  if v_usuario is null or not plt_privado.fn_pode_na_entrega('rotas.entrega.nao_realizada', p_card_id) then
    raise exception 'Você não tem a permissão de marcar entrega não realizada.'
      using errcode = 'insufficient_privilege';
  end if;
  if p_motivo_id is null then
    -- SESSAO-100 ("Outra opção"): o motivo é o texto escrito na hora. A regra da data
    -- olha o BOTÃO, não o texto: escrito igual a um motivo da lista, a data segue opcional.
    v_outro := nullif(btrim(coalesce(p_observacao, '')), '');
    if v_outro is null or char_length(regexp_replace(v_outro, '[^[:alnum:]]', '', 'g')) < 3 then
      raise exception 'Escreva o motivo de não ter entregue.' using errcode = 'check_violation';
    end if;
    if char_length(v_outro) > 200 then
      raise exception 'O motivo pode ter até 200 letras.' using errcode = 'check_violation';
    end if;
    v_motivo := v_outro;
    v_regra := null;
  else
    select m.texto into v_motivo from public.plt_motivos m
     where m.id = p_motivo_id and m.tipo = 'nao_entregue' and m.ativo;
    if v_motivo is null then
      raise exception 'Escolha o motivo de não ter entregue.' using errcode = 'check_violation';
    end if;
    -- SESSAO-79 (provisória): a data combinada — obrigatória na entrega reagendada,
    -- fora no pedido cancelado, de hoje em diante
    v_regra := plt_privado.fn_motivo_pede_data(v_motivo);
  end if;
  if v_regra = 'obrigatoria' and p_data_combinada is null then
    raise exception 'Diga para quando ficou combinada a entrega.' using errcode = 'check_violation';
  end if;
  if v_regra = 'escondida' and p_data_combinada is not null then
    raise exception 'O pedido cancelado não tem data combinada — tire a data.' using errcode = 'check_violation';
  end if;
  if p_data_combinada is not null and p_data_combinada < v_hoje then
    raise exception 'A data combinada é de hoje em diante.' using errcode = 'check_violation';
  end if;
  if p_data_combinada is not null and p_data_combinada > v_hoje + 730 then
    raise exception 'Essa data está longe demais — confira o dia, o mês e o ano.' using errcode = 'check_violation';
  end if;
  if v_colocar and p_data_combinada is null then
    raise exception 'Para já colocar na rota, diga para quando ficou combinado.' using errcode = 'check_violation';
  end if;
  -- SESSAO-79 (provisória): "Já colocar na rota" é de quem programa (logística e admin)
  if v_colocar and not plt_privado.fn_pode('rotas.entrega.nao_realizada') then
    raise exception 'Você não tem a permissão de marcar entrega não realizada.' using errcode = 'insufficient_privilege';
  end if;
  select * into v_card from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards where id = p_card_id and tipo = 'pedido' for update;
  -- SESSAO-38 (D-156): vale para o programado, lançado ou não.
  if not found or (v_card.lancado_rotas_em is null
                   and not exists (select 1 from (select * from public.plt_programacoes where (plt_programacoes.espiao is null or plt_programacoes.espiao = plt_privado.fn_espiao_atual())) pr where pr.card_id = v_card.id)) then
    raise exception 'Este pedido não está programado nem na ROTAS.' using errcode = 'check_violation';
  end if;
  if v_card.entrega_evento_id is not null then
    raise exception 'Este pedido está como entregue — desfaça a entrega antes.' using errcode = 'check_violation';
  end if;
  select * into v_prog from (select * from public.plt_programacoes where (plt_programacoes.espiao is null or plt_programacoes.espiao = plt_privado.fn_espiao_atual())) plt_programacoes where card_id = v_card.id;
  if v_colocar and v_prog.card_id is null then
    raise exception 'Este pedido não estava numa rota — programe pela Programação de caminhão.' using errcode = 'check_violation';
  end if;

  insert into public.plt_eventos (card_id, tipo, usuario_id, origem, observacao, dados)
    values (v_card.id, 'entrega_nao_realizada', v_usuario, 'interface',
            case when v_outro is not null then v_outro
                 else v_motivo || coalesce(' — ' || nullif(btrim(p_observacao), ''), '') end,
            jsonb_strip_nulls(jsonb_build_object(
              'motivo_id', p_motivo_id, 'motivo', v_motivo,
              'data_entrega', v_prog.data_entrega, 'caminhao_id', v_prog.caminhao_id,
              -- SESSAO-79: a rota de onde saiu, o detalhe solto, o dia combinado e o "já na rota"
              'rota', v_prog.rota,
              -- SESSAO-100: na "Outra opção" o texto É o motivo (não se repete aqui)
              'observacao', case when v_outro is null then nullif(btrim(p_observacao), '') end,
              'data_combinada', p_data_combinada,
              'colocado_na_rota', case when v_colocar then true end)))
    returning id into v_evento;
  -- Volta para "Programar" (a remoção vai à trilha pelo gatilho da programação).
  delete from public.plt_programacoes where card_id = v_card.id;

  -- SESSAO-79: a data combinada vira a data de entrega do pedido na plataforma
  -- (a MESMA regra e o MESMO fato de "mudar a data de entrega"; o Tiny não muda)
  if p_data_combinada is not null then
    perform plt_privado.fn_mudar_data_entrega(v_card.pedido_id, p_data_combinada, false, v_usuario,
                                              jsonb_build_object('nao_entregue_evento_id', v_evento));
  end if;

  -- SESSAO-79: "Já colocar na rota de dd/mm" — o mesmo caminhão e a mesma rota,
  -- no dia combinado, no FIM da ordem (a montagem desliga o "lugar mais perto")
  if v_colocar then
    v_marca := coalesce(current_setting('plt.rota_montagem', true), '');
    perform set_config('plt.rota_montagem', 'on', true);
    perform public.plt_fn_programar_entrega(v_card.id, p_data_combinada, v_prog.caminhao_id, v_prog.rota::int, null);
    perform set_config('plt.rota_montagem', v_marca, true);
    select greatest(
             (select max(pr.ordem) from (select * from public.plt_programacoes where (plt_programacoes.espiao is null or plt_programacoes.espiao = plt_privado.fn_espiao_atual())) pr
               where pr.data_entrega = p_data_combinada and pr.caminhao_id = v_prog.caminhao_id
                 and pr.rota = v_prog.rota and pr.card_id <> v_card.id),
             (select max(pa.ordem) from (select * from public.plt_paradas_avulsas where (plt_paradas_avulsas.espiao is null or plt_paradas_avulsas.espiao = plt_privado.fn_espiao_atual())) pa
               where pa.data_entrega = p_data_combinada and pa.caminhao_id = v_prog.caminhao_id
                 and pa.rota = v_prog.rota and pa.removida_em is null))
      into v_fim;
    update public.plt_programacoes
       set ordem = coalesce(v_fim, 0) + 1
     where card_id = v_card.id;
  end if;
  return v_evento;
end;
$function$
;
comment on function public.plt_fn_entrega_nao_realizada(bigint, bigint, text, date, boolean) is
  'D-116 + SESSAO-79 + SESSAO-100: "não entregue" com motivo da lista OU, sem motivo da lista (p_motivo_id nulo), com o motivo escrito em p_observacao (3 a 200, pelo menos 3 letras ou números) — "Outra opção". A data combinada segue a regra do motivo da lista; na "Outra opção" é opcional.';
revoke all on function public.plt_fn_entrega_nao_realizada(bigint, bigint, text, date, boolean) from public, anon;
grant execute on function public.plt_fn_entrega_nao_realizada(bigint, bigint, text, date, boolean) to authenticated;
