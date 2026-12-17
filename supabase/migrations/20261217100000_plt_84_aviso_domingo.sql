-- ============================================================================
-- PLATAFORMA DOMOBY · SESSAO-84 — a variável "Data" (D, D+1…) e o aviso do domingo
--
-- A variável em si NÃO pede banco (o modelo é jsonb; a fonte nova é lida pelo
-- servidor). Esta atualização é só a Frente 5: quando a PRIMEIRA mensagem com a
-- data de um domingo sai de verdade para um cliente, a logística é avisada no
-- sino — uma vez por lista e por domingo (disparo do Comercial) e uma vez por
-- dia de envio (mensagem da véspera).
--
--   1 · O catálogo de avisos: + 'mensagem_domingo' (Expedição e estoque,
--       público logística). Recriado a partir do corpo VIVO (o da 82b): os 42
--       de antes + 1 (E-81 / Regras de Ouro §6.5).
--   2 · A trava no banco (a fila e o botão "Enviar" podem sair juntos): dois
--       índices únicos parciais — o "já avisou" mora no HISTÓRICO (o da lista ou
--       o do aviso da véspera), nunca nos avisos do sino (quem desligou o tipo
--       não teria nenhum, e a conta se repetiria a cada mensagem).
--       · listas_disparo_eventos: o tipo que já existe 'mensagem_definida' com a
--         etapa 'aviso_domingo' no conteúdo (o tipo é uma lista fechada no banco;
--         reaproveitar evita o valor novo na mesma transação — armadilha 6);
--       · plt_avisos_entrega_eventos: o fato 'aviso_domingo' (a projeção ignora
--         o que não conhece: só fica registrado).
--   3 · As portas do servidor (só a chave de serviço — nunca quem está logado
--       nem visitante): plt_fn_disparo_domingo_avisar e
--       plt_fn_aviso_entrega_domingo_avisar. Recebem os domingos que a mensagem
--       JÁ ENVIADA prometeu; gravam o histórico e avisam só o que é novo.
--
-- Só estrutura: nenhuma linha que já existe muda. Roda duas vezes sem erro.
-- ============================================================================

-- ---------------------------------------------------------------- 1 · o catálogo
CREATE OR REPLACE FUNCTION plt_privado.fn_avisos_catalogo()
 RETURNS TABLE(tipo text, grupo text, grupo_nome text, ordem integer, nome text, descricao text, publico text, obrigatorio boolean, erro boolean)
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public', 'pg_temp'
AS $function$
-- RECRIADA (SESSAO-84) a partir do corpo vivo da 82b: + "Mensagem com data de domingo"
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
    ('chegada_aguardo',          'expedicao', 'Expedição e estoque',              20, 'Peça pronta na Expedição',                'Cada peça de pedido que fica pronta.',                                          'peca_pronta', false, false),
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
    -- SESSAO-80: a resposta do cliente à mensagem da véspera que pede a logística
    ('cliente_aviso_entrega',    'expedicao', 'Expedição e estoque',              28, 'Cliente respondeu à mensagem da entrega', 'O cliente não confirmou a entrega de amanhã (o pedido saiu da rota) ou pediu para falar com a logística.', 'logistica', false, false),
    -- SESSAO-84: a mensagem com a variável "Data" (D+1 no sábado…) prometeu um domingo ao cliente
    ('mensagem_domingo',         'expedicao', 'Expedição e estoque',              29, 'Mensagem com data de domingo',            'Uma mensagem saiu para o cliente com uma data de domingo (D+1 no sábado, por exemplo). Domingo não costuma ter rota: confira o que foi prometido.', 'logistica', false, false),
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
    -- SESSAO-82b: os pedidos de vaga no caminhão (o vendedor pede, a logística responde)
    ('vaga_pedido',              'vagas',     'Vagas nos caminhões',              45, 'Pedido de vaga do vendedor',              'Um vendedor pediu vaga numa saída do caminhão: aprove, recuse ou sugira outra data em Rotas › Programação › Pedidos de vaga.', 'vagas_logistica', false, false),
    ('vaga_resposta',            'vagas',     'Vagas nos caminhões',              46, 'Resposta do pedido de vaga',              'A logística aprovou, recusou ou desfez o seu pedido de vaga, ou o pedido ligado à reserva foi programado em outra saída.', 'vagas_vendedor', false, false),
    ('senha_pedido',             'acesso',    'Acesso',                           50, 'Pedido de troca de senha',                'Alguém pediu para trocar a senha.',                                             'admin',     true,  false),
    ('senha_sem_cadastro',       'acesso',    'Acesso',                           51, 'Troca de senha para e-mail sem cadastro', 'Pode ser alguém da equipe que digitou o e-mail errado.',                        'admin',     false, false),
    ('automacao_erro',           'erros',     'Erros de automação e integrações', 60, 'Integração com o Tiny ou o n8n parou',    'O Tiny desistiu de um item, uma automação do n8n deu erro, a conexão com o Tiny da fábrica caiu ou a lista do Tiny veio incompleta.', 'admin', false, true),
    ('tiny_pedido_parado',       'erros',     'Erros de automação e integrações', 61, 'O Tiny não aceitou a situação de um pedido', 'Depois de 8 tentativas, a situação do pedido não mudou lá.',                 'admin',     false, true),
    ('automacao_falhou',         'erros',     'Erros de automação e integrações', 62, 'Uma automação da plataforma falhou',      'Uma automação da plataforma parou com erro.',                                    'sistema',   false, true),
    ('estoque_tiny_parado',      'erros',     'Erros de automação e integrações', 63, 'O estoque parou de ir para o Tiny',       'Depois de 5 tentativas, o saldo de um móvel não foi atualizado no Tiny.',       'admin',     false, true),
    ('webhook_falhou',           'erros',     'Erros de automação e integrações', 64, 'Aviso para uma integração não entregue',  'A plataforma não conseguiu avisar uma integração depois de 5 tentativas.',     'admin',     false, true)
  ) as c(tipo, grupo, grupo_nome, ordem, nome, descricao, publico, obrigatorio, erro);
$function$;

-- ---------------------------------------------------------------- 2 · as travas
-- (as duas tabelas são pequenas — centenas a poucos milhares de linhas: o índice
--  nasce em instantes; o publicador confere antes que nenhuma lista está disparando)
create unique index if not exists listas_disparo_eventos_domingo_uq
  on public.listas_disparo_eventos (lista_id, (payload ->> 'domingo'))
  where tipo_evento = 'mensagem_definida' and payload ->> 'etapa' = 'aviso_domingo';
comment on index public.listas_disparo_eventos_domingo_uq is
  'SESSAO-84: um aviso de domingo por lista e por domingo — a trava do "já avisou" (o histórico da lista).';

create unique index if not exists plt_avisos_entrega_eventos_domingo_uq
  on public.plt_avisos_entrega_eventos ((dados ->> 'dia_envio'))
  where tipo = 'aviso_domingo';
comment on index public.plt_avisos_entrega_eventos_domingo_uq is
  'SESSAO-84: um aviso de domingo por dia de envio da mensagem da véspera — a trava do "já avisou".';

-- ---------------------------------------------------------------- 3 · as portas
-- O disparo do Comercial. p_domingos: as datas de domingo que a mensagem que
-- ACABOU de sair prometeu (o servidor calcula com a mesma conta da tela).
-- Devolve quantos domingos foram avisados agora (0 = já tinha avisado, lista do
-- modo espião, ou nenhum domingo de verdade).
create or replace function public.plt_fn_disparo_domingo_avisar(
  p_lista_id uuid, p_domingos date[], p_modelo text, p_enviado_em timestamptz default now())
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_lista  record;
  v_dia    date;
  v_envio  date := (coalesce(p_enviado_em, now()) at time zone 'America/Fortaleza')::date;
  v_novos  date[] := '{}';
  v_n      integer;
  v_fila   integer;
  v_datas  text;
begin
  select l.id, l.nome, l.espiao into v_lista from public.listas_disparo l where l.id = p_lista_id;
  -- a lista do modo espião nunca sai do sistema: nada a avisar
  if v_lista.id is null or v_lista.espiao is not null then
    return 0;
  end if;
  for v_dia in select distinct d from unnest(coalesce(p_domingos, '{}'::date[])) d
                where d is not null and extract(isodow from d) = 7 and d > v_envio
                order by d loop
    insert into public.listas_disparo_eventos (lista_id, tipo_evento, descricao, payload)
    values (p_lista_id, 'mensagem_definida',
            format('A mensagem saiu com a data de domingo (%s). A logística foi avisada.', to_char(v_dia, 'DD/MM')),
            jsonb_build_object('etapa', 'aviso_domingo', 'domingo', v_dia::text, 'dia_envio', v_envio::text,
                               'modelo', left(coalesce(p_modelo, ''), 120)))
    on conflict (lista_id, (payload ->> 'domingo'))
      where tipo_evento = 'mensagem_definida' and payload ->> 'etapa' = 'aviso_domingo'
      do nothing;
    get diagnostics v_n = row_count;
    if v_n > 0 then
      v_novos := v_novos || v_dia;
    end if;
  end loop;
  if cardinality(v_novos) = 0 then
    return 0;
  end if;

  select count(*)::int into v_fila
    from public.listas_disparo_membros m
   where m.lista_id = p_lista_id and m.status = 'aguardando_envio';
  select string_agg(to_char(d, 'DD/MM'), ' e ' order by d) into v_datas from unnest(v_novos) d;
  perform plt_privado.fn_avisar_publico(
    'mensagem_domingo', 'logistica', null, null,
    format('Mensagem com data de domingo (%s)', v_datas),
    format('Lista %s · modelo %s · começou a sair às %s · %s. Domingo não costuma ter rota: confira o que foi prometido.',
           left(coalesce(nullif(btrim(v_lista.nome), ''), 'sem nome'), 80),
           left(coalesce(nullif(btrim(p_modelo), ''), 'sem nome'), 80),
           to_char(coalesce(p_enviado_em, now()) at time zone 'America/Fortaleza', 'FMHH24"h"MI'),
           case v_fila when 0 then 'nenhum cliente na fila' when 1 then '1 cliente na fila'
                       else v_fila || ' clientes na fila' end));
  return cardinality(v_novos);
end;
$$;
comment on function public.plt_fn_disparo_domingo_avisar(uuid, date[], text, timestamptz) is
  'SESSAO-84 (máquina): a mensagem do disparo que JÁ SAIU prometeu um domingo — grava no histórico da lista (mensagem_definida + etapa aviso_domingo; um por lista e por domingo, pelo índice único) e avisa a logística no sino (mensagem_domingo) só o que é novo. Lista do modo espião: nada.';
revoke all on function public.plt_fn_disparo_domingo_avisar(uuid, date[], text, timestamptz) from public, anon, authenticated;
grant execute on function public.plt_fn_disparo_domingo_avisar(uuid, date[], text, timestamptz) to service_role;

-- A mensagem da véspera: um aviso por DIA DE ENVIO (só a Produção: o teste e a
-- amostra nunca avisam). Devolve 1 quando avisou agora, 0 quando não.
create or replace function public.plt_fn_aviso_entrega_domingo_avisar(
  p_aviso_id bigint, p_domingos date[], p_modelo text, p_enviado_em timestamptz default now())
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_a      record;
  v_envio  date := (coalesce(p_enviado_em, now()) at time zone 'America/Fortaleza')::date;
  v_dias   date[];
  v_n      integer;
  v_qtd    integer;
begin
  select a.id, a.modo, a.dia_entrega into v_a from public.plt_avisos_entrega a where a.id = p_aviso_id;
  if v_a.id is null or v_a.modo <> 'producao' then
    return 0;
  end if;
  select coalesce(array_agg(distinct d order by d), '{}') into v_dias
    from unnest(coalesce(p_domingos, '{}'::date[])) d
   where d is not null and extract(isodow from d) = 7 and d > v_envio;
  if cardinality(v_dias) = 0 then
    return 0;
  end if;
  insert into public.plt_avisos_entrega_eventos (aviso_id, tipo, dados)
  values (p_aviso_id, 'aviso_domingo',
          jsonb_build_object('dia_envio', v_envio::text, 'domingos', to_jsonb(v_dias::text[]),
                             'modelo', left(coalesce(p_modelo, ''), 120)))
  on conflict ((dados ->> 'dia_envio')) where tipo = 'aviso_domingo' do nothing;
  get diagnostics v_n = row_count;
  if v_n = 0 then
    return 0;
  end if;
  select count(*)::int into v_qtd
    from public.plt_avisos_entrega a
   where a.dia_entrega = v_a.dia_entrega and a.modo = 'producao';
  perform plt_privado.fn_avisar_publico(
    'mensagem_domingo', 'logistica', null, null,
    format('Mensagem com data de domingo (%s)',
           (select string_agg(to_char(d, 'DD/MM'), ' e ' order by d) from unnest(v_dias) d)),
    format('Mensagem da véspera da entrega de %s · modelo %s · começou a sair às %s · %s. Domingo não costuma ter rota: confira o que foi prometido.',
           to_char(v_a.dia_entrega, 'DD/MM'),
           left(coalesce(nullif(btrim(p_modelo), ''), 'sem nome'), 80),
           to_char(coalesce(p_enviado_em, now()) at time zone 'America/Fortaleza', 'FMHH24"h"MI'),
           case v_qtd when 1 then '1 cliente' else v_qtd || ' clientes' end));
  return 1;
end;
$$;
comment on function public.plt_fn_aviso_entrega_domingo_avisar(bigint, date[], text, timestamptz) is
  'SESSAO-84 (máquina): a mensagem da véspera que JÁ SAIU (Produção) prometeu um domingo — grava o fato aviso_domingo no aviso (um por dia de envio, pelo índice único) e avisa a logística no sino (mensagem_domingo). Teste e amostra: nada.';
revoke all on function public.plt_fn_aviso_entrega_domingo_avisar(bigint, date[], text, timestamptz) from public, anon, authenticated;
grant execute on function public.plt_fn_aviso_entrega_domingo_avisar(bigint, date[], text, timestamptz) to service_role;
