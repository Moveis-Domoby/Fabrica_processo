-- ============================================================================
-- SESSAO-79 · frente 3 — A ENTREGA REAGENDADA QUE NÃO CAI E O AVISO DO PEDIDO
-- PRONTO ESQUECIDO (pedido do dono, 10/12/2026 03:59; o caso do 14038: "não
-- entregue — Entrega reagendada — Ficou para amanhã" apagou a programação e o
-- pedido voltou para a lista sem marca nenhuma; ninguém reprogramou).
--
--   1 · plt_privado.fn_mudar_data_entrega — o miolo de "mudar a data de entrega"
--       (a MESMA regra e o MESMO fato data_entrega_alterada), sem a permissão: a
--       porta pública plt_fn_pedido_data_entrega passa a só conferir quem pode e
--       chamar o miolo (mesma assinatura, mesma resposta).
--   2 · plt_privado.fn_motivo_pede_data(texto) — a data combinada é 'obrigatoria'
--       em "Entrega reagendada", 'escondida' em "Cliente cancelou o pedido" e
--       'opcional' nos outros (provisória; o motivo se acha pelo texto sem acento,
--       como a tela — src/rotas/dataCombinada.ts).
--   3 · plt_fn_entrega_nao_realizada — + p_data_combinada e p_colocar_na_rota
--       (drop + create: dois parâmetros novos com padrão; a chamada antiga, de 3,
--       continua valendo). Com a data, no mesmo gesto: a data do pedido muda na
--       plataforma (o Tiny não muda) — quem marca "não entregue" pode dar a data
--       (provisória). Com "Já colocar na rota" (só quem programa: logística e
--       admin), o pedido volta programado para o dia combinado, no mesmo caminhão
--       e na mesma rota de onde saiu, NO FIM da ordem (provisória).
--   4 · O aviso diário "Pedidos prontos esperando programação" — tipo novo no
--       catálogo (Expedição e estoque, público logística = admin + logística;
--       dá para desligar), a regra plt_privado.fn_avisar_prontos_sem_programacao
--       e o relógio do banco (pg_cron) às 7h30 de Natal (10:30 UTC), de segunda a
--       sábado (provisória). Rodar duas vezes no mesmo dia não duplica.
--
-- Nenhuma tabela ou coluna nova. Dado existente: nenhum muda (o relógio só grava
-- avisos novos a partir do primeiro dia útil depois de ligado). Índice parcial
-- novo nos avisos deste tipo (a conferência "já avisei hoje?").
-- ============================================================================
set local lock_timeout = '5s';

-- ----------------------------------------------------------------------------
-- 1 · Mudar a data de entrega: o miolo (privado) e a porta (pública, só confere)
-- ----------------------------------------------------------------------------
create or replace function plt_privado.fn_mudar_data_entrega(
  p_pedido_id bigint,
  p_data      date,
  p_remover   boolean,
  p_usuario   uuid,
  p_dados     jsonb default '{}'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu     uuid := p_usuario;
  v_p      public.pedidos%rowtype;
  v_card   bigint;
  v_antes  date;
  v_nova   date;
  v_s      bigint;
begin
  select * into v_p from public.pedidos where id = p_pedido_id;
  if v_p.id is null then
    raise exception 'Pedido não encontrado.' using errcode = 'no_data_found';
  end if;
  if not coalesce(p_remover, false) and p_data is null then
    raise exception 'Escolha a nova data (ou remova a data).' using errcode = 'check_violation';
  end if;
  if not coalesce(p_remover, false) and (p_data < current_date - 365 or p_data > current_date + 730) then
    raise exception 'Essa data está longe demais — confira o dia, o mês e o ano.' using errcode = 'check_violation';
  end if;
  -- a linha que o Tiny já venceu (ele mudou a data depois) não vale mais: sai
  delete from public.plt_pedido_datas where pedido_id = v_p.id and tiny_data is distinct from v_p.data_prevista;
  v_antes := plt_privado.fn_data_entrega(v_p.id, v_p.data_prevista);
  v_nova := case when coalesce(p_remover, false) then null else p_data end;
  if v_nova is not distinct from v_antes then
    return jsonb_build_object('data', v_nova, 'mudou', false, 'data_tiny', v_p.data_prevista);
  end if;

  if v_nova is not distinct from v_p.data_prevista then
    -- voltou à data do Tiny: a da plataforma sai
    delete from public.plt_pedido_datas where pedido_id = v_p.id;
  else
    insert into public.plt_pedido_datas as d (pedido_id, data, tiny_data, definido_por, definido_em)
      values (v_p.id, v_nova, v_p.data_prevista, v_eu, now())
      on conflict (pedido_id) do update
        set data = excluded.data, tiny_data = excluded.tiny_data,
            definido_por = excluded.definido_por, definido_em = excluded.definido_em;
  end if;

  select pc.id into v_card from public.plt_cards pc
   where pc.pedido_id = v_p.id and pc.tipo = 'pedido'
   order by pc.arquivado_em nulls first, pc.id desc limit 1;
  if v_card is not null then
    insert into public.plt_eventos (card_id, tipo, usuario_id, origem, observacao, dados)
      values (v_card, 'data_entrega_alterada', v_eu, 'interface',
              case when v_nova is null then 'Data de entrega removida na plataforma (o Tiny não muda).'
                   else 'Data de entrega mudada na plataforma para ' || to_char(v_nova, 'DD/MM/YYYY') || ' (o Tiny não muda).' end,
              coalesce(p_dados, '{}'::jsonb)
              || jsonb_build_object('antes', v_antes, 'depois', v_nova, 'data_tiny', v_p.data_prevista,
                                    'numero', v_p.numero));
  end if;

  -- as telas ao vivo: rotas, PCP, painel e o quadro de cada setor com peça do pedido
  perform plt_privado.fn_avisar('rotas');
  perform plt_privado.fn_avisar('pcp');
  perform plt_privado.fn_avisar('painel');
  for v_s in
    select distinct u.setor_atual_id from public.plt_cards u
     where u.pedido_id = v_p.id and u.tipo = 'unidade' and u.arquivado_em is null and u.setor_atual_id is not null
  loop
    perform plt_privado.fn_avisar_setor(v_s);
  end loop;

  return jsonb_build_object('data', v_nova, 'mudou', true, 'data_tiny', v_p.data_prevista);
end;
$$;

comment on function plt_privado.fn_mudar_data_entrega(bigint, date, boolean, uuid, jsonb) is
  'SESSAO-79: o miolo de "mudar a data de entrega" (D-194) — a data só na plataforma (plt_pedido_datas), o fato data_entrega_alterada (+ p_dados) e o aviso às telas. Sem permissão: quem chama confere (plt_fn_pedido_data_entrega e plt_fn_entrega_nao_realizada).';
revoke all on function plt_privado.fn_mudar_data_entrega(bigint, date, boolean, uuid, jsonb) from public, anon, authenticated;

create or replace function public.plt_fn_pedido_data_entrega(
  p_pedido_id bigint,
  p_data      date,
  p_remover   boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu uuid := plt_privado.fn_usuario_atual();
begin
  if v_eu is null or not plt_privado.fn_pode_ver_expedicao() then
    raise exception 'Mudar a data de entrega é gesto da logística, do PCP ou de admin.' using errcode = 'insufficient_privilege';
  end if;
  -- SESSAO-79: o miolo mora em plt_privado.fn_mudar_data_entrega (o "não entregue" usa o mesmo)
  return plt_privado.fn_mudar_data_entrega(p_pedido_id, p_data, p_remover, v_eu, '{}'::jsonb);
end;
$$;

comment on function public.plt_fn_pedido_data_entrega(bigint, date, boolean) is
  'SESSAO-41 (D-194): a logística/PCP/admin muda (ou remove — p_remover) a data de entrega do pedido SÓ na plataforma; o Tiny não muda; se o Tiny mudar a data depois, vale a do Tiny. Voltar à data do Tiny apaga a da plataforma. Fica o fato data_entrega_alterada. SESSAO-79: o miolo é plt_privado.fn_mudar_data_entrega.';
revoke all on function public.plt_fn_pedido_data_entrega(bigint, date, boolean) from public, anon;
grant execute on function public.plt_fn_pedido_data_entrega(bigint, date, boolean) to authenticated;

-- ----------------------------------------------------------------------------
-- 2 · Quando o motivo pede a data combinada
-- ----------------------------------------------------------------------------
create or replace function plt_privado.fn_motivo_pede_data(p_motivo text)
returns text
language sql
immutable
set search_path = public, pg_temp
as $$
  select case plt_privado.fn_nome_comparavel(p_motivo)
           when 'entregareagendada'      then 'obrigatoria'
           when 'clientecancelouopedido' then 'escondida'
           else 'opcional'
         end;
$$;
comment on function plt_privado.fn_motivo_pede_data(text) is
  'SESSAO-79 (provisória): a data combinada no "não entregue" — obrigatoria em "Entrega reagendada", escondida em "Cliente cancelou o pedido", opcional nos outros (pelo texto do motivo sem acento e sem espaço; a tela usa a mesma regra em src/rotas/dataCombinada.ts).';
revoke all on function plt_privado.fn_motivo_pede_data(text) from public, anon, authenticated;

-- ----------------------------------------------------------------------------
-- 3 · "Não entregue" com a data combinada e o "Já colocar na rota"
--     (recriada da vigente — 20261022020000_plt_rotas_qualquer_pedido.sql)
-- ----------------------------------------------------------------------------
drop function if exists public.plt_fn_entrega_nao_realizada(bigint, bigint, text);
create or replace function public.plt_fn_entrega_nao_realizada(
  p_card_id          bigint,
  p_motivo_id        bigint,
  p_observacao       text    default null,
  p_data_combinada   date    default null,
  p_colocar_na_rota  boolean default false
)
returns bigint
language plpgsql
security definer
set search_path = public, pg_temp
as $$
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
begin
  v_usuario := plt_privado.fn_usuario_atual();
  if v_usuario is null or not plt_privado.fn_pode_mexer_entrega(p_card_id) then
    raise exception 'Marcar "não entregue" é gesto do entregador do caminhão, da logística ou de admin.'
      using errcode = 'insufficient_privilege';
  end if;
  select m.texto into v_motivo from public.plt_motivos m
   where m.id = p_motivo_id and m.tipo = 'nao_entregue' and m.ativo;
  if v_motivo is null then
    raise exception 'Escolha o motivo de não ter entregue.' using errcode = 'check_violation';
  end if;
  -- SESSAO-79 (provisória): a data combinada — obrigatória na entrega reagendada,
  -- fora no pedido cancelado, de hoje em diante
  v_regra := plt_privado.fn_motivo_pede_data(v_motivo);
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
  if v_colocar and not plt_privado.fn_pode_ver_expedicao() then
    raise exception 'Colocar o pedido na rota é gesto da logística ou de admin.' using errcode = 'insufficient_privilege';
  end if;
  select * into v_card from public.plt_cards where id = p_card_id and tipo = 'pedido' for update;
  -- SESSAO-38 (D-156): vale para o programado, lançado ou não.
  if not found or (v_card.lancado_rotas_em is null
                   and not exists (select 1 from public.plt_programacoes pr where pr.card_id = v_card.id)) then
    raise exception 'Este pedido não está programado nem na ROTAS.' using errcode = 'check_violation';
  end if;
  if v_card.entrega_evento_id is not null then
    raise exception 'Este pedido está como entregue — desfaça a entrega antes.' using errcode = 'check_violation';
  end if;
  select * into v_prog from public.plt_programacoes where card_id = v_card.id;
  if v_colocar and v_prog.card_id is null then
    raise exception 'Este pedido não estava numa rota — programe pela Programação de caminhão.' using errcode = 'check_violation';
  end if;

  insert into public.plt_eventos (card_id, tipo, usuario_id, origem, observacao, dados)
    values (v_card.id, 'entrega_nao_realizada', v_usuario, 'interface',
            v_motivo || coalesce(' — ' || nullif(btrim(p_observacao), ''), ''),
            jsonb_strip_nulls(jsonb_build_object(
              'motivo_id', p_motivo_id, 'motivo', v_motivo,
              'data_entrega', v_prog.data_entrega, 'caminhao_id', v_prog.caminhao_id,
              -- SESSAO-79: a rota de onde saiu, o detalhe solto, o dia combinado e o "já na rota"
              'rota', v_prog.rota,
              'observacao', nullif(btrim(p_observacao), ''),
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
             (select max(pr.ordem) from public.plt_programacoes pr
               where pr.data_entrega = p_data_combinada and pr.caminhao_id = v_prog.caminhao_id
                 and pr.rota = v_prog.rota and pr.card_id <> v_card.id),
             (select max(pa.ordem) from public.plt_paradas_avulsas pa
               where pa.data_entrega = p_data_combinada and pa.caminhao_id = v_prog.caminhao_id
                 and pa.rota = v_prog.rota and pa.removida_em is null))
      into v_fim;
    update public.plt_programacoes
       set ordem = coalesce(v_fim, 0) + 1
     where card_id = v_card.id;
  end if;
  return v_evento;
end;
$$;

comment on function public.plt_fn_entrega_nao_realizada(bigint, bigint, text, date, boolean) is
  'D-113/D-116 · SESSAO-79: "não entregue" com motivo — o fato entrega_nao_realizada (motivo, detalhe, dia, caminhão e rota de onde saiu, data combinada) e a programação desfeita. Com p_data_combinada (obrigatória em "Entrega reagendada", proibida em "Cliente cancelou o pedido"), a data do pedido muda na plataforma no mesmo gesto. Com p_colocar_na_rota (só logística/admin), o pedido volta programado no dia combinado, no mesmo caminhão e rota, no fim da ordem.';
revoke all on function public.plt_fn_entrega_nao_realizada(bigint, bigint, text, date, boolean) from public, anon;
grant execute on function public.plt_fn_entrega_nao_realizada(bigint, bigint, text, date, boolean) to authenticated;

-- ----------------------------------------------------------------------------
-- 4 · O aviso diário "Pedidos prontos esperando programação"
-- ----------------------------------------------------------------------------
-- (recriada da vigente — 20261201100000_plt_troca_de_pecas.sql)
CREATE OR REPLACE FUNCTION plt_privado.fn_avisos_catalogo()
 RETURNS TABLE(tipo text, grupo text, grupo_nome text, ordem integer, nome text, descricao text, publico text, obrigatorio boolean, erro boolean)
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public', 'pg_temp'
AS $function$
  select * from (values
    ('qualidade_atencao',        'producao',  'Produção e qualidade',             10, 'Peça em atenção',                         'Alguém marcou uma peça com algo a conferir.',                                   'lideranca', false, false),
    ('qualidade_danificado',     'producao',  'Produção e qualidade',             11, 'Peça danificada',                         'Alguém marcou uma peça como danificada.',                                       'lideranca', false, false),
    ('qualidade_divergencia',    'producao',  'Produção e qualidade',             12, 'Estado da peça diferente',                'Quem entregou e quem recebeu marcaram estados diferentes.',                     'lideranca', false, false),
    ('tarefa_sistema',           'producao',  'Produção e qualidade',             13, 'Recebimento para confirmar',              'Uma peça chegou ao setor e espera a confirmação do estado.',                    'todos',     false, false),
    ('card_esquecido',           'producao',  'Produção e qualidade',             14, 'Ainda tem alguém neste card?',            'Card da montagem rodando há 2 horas sem parar.',                                'todos',     true,  false),
    ('execucao_pulada',          'producao',  'Produção e qualidade',             15, 'Móvel pulou a montagem',                  'Um móvel saiu da Montagem (ou de outro setor com o aviso ligado) sem ninguém iniciar.', 'admin',     false, false),
    ('peca_cancelada_pcp',       'producao',  'Produção e qualidade',             16, 'Peça cancelada na produção',              'A peça foi para CANCELADO ou NÃO ENCONTRADO e a vaga do pedido voltou ao PCP.',  'pcp',       false, false),
    -- SESSAO-51 (bloco B): o administrador devolveu a peça ao PCP (vaga do pedido ou reposição)
    ('card_voltou_pcp',          'producao',  'Produção e qualidade',             17, 'Peça devolvida ao PCP',                   'Um administrador tirou a peça da produção e a devolveu ao PCP (a vaga do pedido reabriu ou ela virou reposição de estoque).', 'pcp', false, false),
    -- SESSAO-59: duas peças iguais trocaram de pedido, cada uma onde estava
    ('pecas_trocadas',           'producao',  'Produção e qualidade',             18, 'Peças trocadas entre pedidos',            'Alguém trocou o pedido dono de duas peças iguais — cada uma continua onde estava.', 'pcp',      false, false),
    ('chegada_aguardo',          'expedicao', 'Expedição e estoque',              20, 'Peça pronta na Expedição',                'Cada peça de pedido que fica pronta.',                                          'admin',     false, false),
    ('chegada_estoque',          'expedicao', 'Expedição e estoque',              21, 'Peça entrou no estoque',                  'Cada peça sem dono que entra no estoque.',                                      'admin',     false, false),
    ('devolucao_decidir',        'expedicao', 'Expedição e estoque',              22, 'Pedido devolvido ou entregue em parte',   'Peças esperando a decisão da logística.',                                       'logistica', false, false),
    ('pedido_cancelado_decidir', 'expedicao', 'Expedição e estoque',              23, 'Pedido cancelado com móveis em produção', 'O Tiny cancelou o pedido: a logística decide para onde vai cada móvel que estava sendo feito.', 'logistica', false, false),
    -- SESSAO-51 (bloco A): a entrega parcial que tirou da produção o que estava na fábrica, e o revogar
    ('entrega_parcial_retirada', 'expedicao', 'Expedição e estoque',              24, 'Entrega parcial tirou peças da produção',  'Na entrega parcial, o que ainda estava na fábrica saiu da produção (dá para voltar atrás em PCP → Entregas parciais).', 'pcp', false, false),
    ('entrega_parcial_revogada', 'expedicao', 'Expedição e estoque',              25, 'Decisão da entrega parcial revogada',     'Alguém voltou atrás na decisão de uma entrega parcial: as peças voltaram para a produção ou saíram dela.', 'pcp', false, false),
    -- SESSAO-56 (ajustes): a busca de endereço recusando há 1 hora ou mais — uma vez por queda
    ('busca_endereco_fora',      'expedicao', 'Expedição e estoque',              26, 'Busca de endereço fora do ar',            'A busca de endereço está recusando há 1 hora ou mais: os pontos novos no mapa precisam ser marcados à mão.', 'logistica', false, false),
    -- SESSAO-79 (frente 3): o resumo diário dos pedidos prontos esperando programação
    ('prontos_sem_programacao',  'expedicao', 'Expedição e estoque',              27, 'Pedidos prontos esperando programação',   'Um resumo por dia (7h30, de segunda a sábado) dos pedidos de entrega prontos, sem rota, com a entrega vencida ou de hoje — ou sem data e prontos há 3 dias ou mais.', 'logistica', false, false),
    ('pedido_cancelado',         'pedidos',   'Pedidos e Tiny',                   30, 'Pedido cancelado com produção',           'Cancelado no Tiny com peças já liberadas.',                                     'admin',     false, false),
    ('pedido_excluido_no_tiny',  'pedidos',   'Pedidos e Tiny',                   31, 'Pedido excluído no Tiny',                 'O pedido não existe mais no Tiny e saiu do PCP: segue o caminho do cancelado.',  'logistica', false, false),
    ('produto_excluido_no_tiny', 'pedidos',   'Pedidos e Tiny',                   32, 'Produto apagado no Tiny',                 'Apagado no Tiny, mas ainda com peças no quadro.',                               'admin',     false, false),
    ('pedido_itens_novos',      'pedidos',   'Pedidos e Tiny',                   33, 'Itens novos num pedido já liberado', 'O vendedor acrescentou itens no Tiny e o pedido voltou ao PCP só com o que falta.', 'pcp',       false, false),
    ('pedido_itens_sairam',     'pedidos',   'Pedidos e Tiny',                   34, 'Item saiu de um pedido com peça feita', 'O Tiny tirou ou diminuiu um item que já tem peça — nada foi arquivado.',        'pcp',       false, false),
    ('pedido_itens_rota',       'pedidos',   'Pedidos e Tiny',                   35, 'Pedido na rota ganhou itens',       'Segure a entrega: o pedido voltou ao PCP com os itens novos.',                  'logistica', false, false),
    ('tiny_saiu_de_entregue',   'pedidos',   'Pedidos e Tiny',                   36, 'Pedido voltou atrás no Tiny',       'Saiu de "Entregue" no Tiny: a entrega que veio do Tiny reabre; a feita aqui só avisa.', 'logistica', false, false),
    ('pedido_peca_liberada',    'pedidos',   'Pedidos e Tiny',                   37, 'Peça pronta liberada para outro pedido', 'A Expedição deu a peça pronta de um pedido para outro: ele voltou ao PCP para produzir de novo.', 'pcp', false, false),
    ('pedido_voltou_pcp',       'pedidos',   'Pedidos e Tiny',                   38, 'Pedido devolvido ao PCP pela logística', 'O Tiny tinha levado o pedido adiante com produto por liberar: a logística mudou a situação lá e ele voltou ao PCP.', 'pcp', false, false),
    ('pedido_adiantado_tiny',   'pedidos',   'Pedidos e Tiny',                   39, 'Pedido adiantado no Tiny ficou na Expedição', 'A peça pronta saiu do pedido, mas o Tiny já o levou adiante: ele ficou na Expedição esperando a decisão.', 'logistica', false, false),
    ('endereco_tiny_mudou',     'pedidos',   'Pedidos e Tiny',                   29, 'Endereço mudou no Tiny',             'O endereço de entrega mudou no Tiny e o endereço alterado na plataforma deixou de valer.', 'logistica', false, false),
    ('delegacao',                'cards',     'Cards e afazeres',                 40, 'Um afazer chegou para você',              'Um card foi colocado sob sua responsabilidade.',                                'todos',     false, false),
    ('card_responsavel',         'cards',     'Cards e afazeres',                 41, 'Você virou responsável por um card',      null,                                                                            'todos',     false, false),
    ('card_mencao',              'cards',     'Cards e afazeres',                 42, 'Mencionaram você',                        'Alguém escreveu o seu nome na conversa de um card.',                            'todos',     false, false),
    ('automacao',                'cards',     'Cards e afazeres',                 43, 'Aviso de uma automação',                  'As automações da plataforma que mandam aviso.',                                 'todos',     false, false),
    ('senha_pedido',             'acesso',    'Acesso',                           50, 'Pedido de troca de senha',                'Alguém pediu para trocar a senha.',                                             'admin',     true,  false),
    ('senha_sem_cadastro',       'acesso',    'Acesso',                           51, 'Troca de senha para e-mail sem cadastro', 'Pode ser alguém da equipe que digitou o e-mail errado.',                        'admin',     false, false),
    ('automacao_erro',           'erros',     'Erros de automação e integrações', 60, 'Integração com o Tiny ou o n8n parou',    'O Tiny desistiu de um item, uma automação do n8n deu erro, a conexão com o Tiny da fábrica caiu ou a lista do Tiny veio incompleta.', 'admin', false, true),
    ('tiny_pedido_parado',       'erros',     'Erros de automação e integrações', 61, 'O Tiny não aceitou a situação de um pedido', 'Depois de 8 tentativas, a situação do pedido não mudou lá.',                 'admin',     false, true),
    ('automacao_falhou',         'erros',     'Erros de automação e integrações', 62, 'Uma automação da plataforma falhou',      'Uma automação montada no Super admin parou com erro.',                          'admin',     false, true),
    ('estoque_tiny_parado',      'erros',     'Erros de automação e integrações', 63, 'O estoque parou de ir para o Tiny',       'Depois de 5 tentativas, o saldo de um móvel não foi atualizado no Tiny.',       'admin',     false, true),
    ('webhook_falhou',           'erros',     'Erros de automação e integrações', 64, 'Aviso para uma integração não entregue',  'A plataforma não conseguiu avisar uma integração depois de 5 tentativas.',     'admin',     false, true)
  ) as c(tipo, grupo, grupo_nome, ordem, nome, descricao, publico, obrigatorio, erro);
$function$;

-- "já avisei hoje?" — só os avisos deste tipo
create index if not exists plt_notificacoes_prontos_sem_prog_idx
  on public.plt_notificacoes (criada_em desc)
  where tipo = 'prontos_sem_programacao';

create or replace function plt_privado.fn_avisar_prontos_sem_programacao()
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_hoje    date := (now() at time zone 'America/Fortaleza')::date;
  v_inicio  timestamptz := (v_hoje::timestamp at time zone 'America/Fortaleza');
  v_total   integer;
  v_linhas  text;
  v_corpo   text;
begin
  -- duas rodadas ao mesmo tempo não avisam duas vezes; a segunda do dia não avisa
  perform pg_advisory_xact_lock(hashtext('plt_aviso_prontos_sem_programacao'));
  if exists (select 1 from public.plt_notificacoes n
              where n.tipo = 'prontos_sem_programacao' and n.criada_em >= v_inicio) then
    return 0;
  end if;

  -- os pedidos de ENTREGA (a retirada não entra), prontos e sem programação,
  -- com a data que vale (a da plataforma, se houver) vencida ou de hoje — ou sem
  -- data e prontos há 3 dias ou mais (provisória)
  with alvo as (
    select v.numero,
           coalesce(nullif(btrim(c.nome), ''), 'Sem cliente') as cliente,
           v.data_prevista,
           v_hoje - (v.ultima_pronta_em at time zone 'America/Fortaleza')::date as dias
      from plt_privado.vw_pedidos_para_rota v
      join public.pedidos p on p.id = v.pedido_id
      left join public.clientes c on c.id = v.cliente_id
     where v.programacao_data is null
       and v.estado = 'pronto'
       and not plt_privado.fn_eh_retirada(p.raw ->> 'nome_transportador')
       and ((v.data_prevista is not null and v.data_prevista <= v_hoje)
            or (v.data_prevista is null
                and v.ultima_pronta_em is not null
                and v_hoje - (v.ultima_pronta_em at time zone 'America/Fortaleza')::date >= 3))
  ), ordenado as (
    select a.*, row_number() over (order by a.data_prevista asc nulls last, a.dias desc nulls last, a.numero) as n,
           count(*) over () as total
      from alvo a
  )
  select max(o.total)::int,
         string_agg(format('Pedido %s · %s · pronto há %s · %s',
                           o.numero,
                           left(o.cliente, 40),
                           case when o.dias is null then '? dias' when o.dias = 1 then '1 dia' else o.dias || ' dias' end,
                           case when o.data_prevista is null then 'sem data combinada'
                                else 'entrega ' || to_char(o.data_prevista, 'DD/MM') end),
                    -- o sino mostra o texto numa linha só: os pedidos se separam por "; "
                    '; ' order by o.n) filter (where o.n <= 5)
    into v_total, v_linhas
    from ordenado o;

  if coalesce(v_total, 0) = 0 then
    return 0;
  end if;
  v_corpo := v_linhas || case when v_total > 5 then format('; e mais %s', v_total - 5) else '' end;

  -- o toque abre a Programação de caminhão no filtro de atrasados (destinoDoAviso,
  -- na tela); o filtro de cada pessoa vale na gravação (plt_notificacoes_filtrar)
  return plt_privado.fn_avisar_publico(
    'prontos_sem_programacao', 'logistica', null, null,
    case when v_total = 1 then '1 pedido pronto esperando programação'
         else v_total || ' pedidos prontos esperando programação' end,
    v_corpo);
end;
$$;

comment on function plt_privado.fn_avisar_prontos_sem_programacao() is
  'SESSAO-79 (provisória): o resumo do dia "Pedidos prontos esperando programação" para admin e logística (público logistica do catálogo; cada um desliga em Configurações → Avisos) — os pedidos de entrega (fn_eh_retirada fora) prontos e sem programação com a data que vale vencida ou de hoje, ou sem data e prontos há 3 dias ou mais; até 5 no texto e "e mais N". Uma vez por dia (trava + conferência do aviso de hoje). Quem chama: o relógio plt-aviso-prontos-sem-programacao.';
revoke all on function plt_privado.fn_avisar_prontos_sem_programacao() from public, anon, authenticated;

-- O relógio do banco: 7h30 de Natal (10:30 UTC — Natal não tem horário de verão),
-- de segunda a sábado. Reaplicar não duplica (o nome é a chave).
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    if not exists (select 1 from cron.job where jobname = 'plt-aviso-prontos-sem-programacao') then
      perform cron.schedule('plt-aviso-prontos-sem-programacao', '30 10 * * 1-6',
        'select plt_privado.fn_avisar_prontos_sem_programacao()');
    end if;
  end if;
end;
$$;
