-- ============================================================================
-- SESSAO-81 · 3 · "PEÇA PRONTA NA EXPEDIÇÃO" COM PÚBLICO PRÓPRIO, E O JOÃO LUCAS RECEBE
--
-- AUTORIZAÇÃO DO DONO (14/12/2026, 04:56, chat do Cowork): "3 - Confirmo, mas pode
-- colocar para joao lucas tambem essa permissao, ele nao pode perder". Revisa a D-611.
--
-- Estrutura: o aviso chegada_aguardo passa a ter o público "peca_pronta", ligado à
-- permissão avisos.peca_pronta (o catálogo dela nasce na atualização anterior). O Admin
-- continua recebendo (o "tudo" cobre). "Peça entrou no estoque" (chegada_estoque) fica
-- como está: só os administradores.
-- Dado (o único desta atualização): o João Lucas ganha a permissão como ajuste
-- individual, pelo id dele, com o motivo na trilha. Nada retroativo: ele recebe a
-- partir de agora. Idempotente: quem já tem não é gravado de novo.
-- Cada função parte da versão VIVA (a atualização das portas, de 11/12, e a da 76c).
-- ============================================================================

CREATE OR REPLACE FUNCTION plt_privado.fn_aviso_publico_de(p_publico text, p_usuario uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
-- RECRIADA DEPOIS DA TROCA (SESSAO-81): o aviso "Peça pronta na Expedição" tem público próprio
  select case p_publico
           when 'todos' then exists (select 1 from public.plt_usuarios u where u.id = p_usuario)
           when 'admin' then plt_privado.fn_usuario_pode(p_usuario, 'avisos.admin')
           when 'lideranca' then plt_privado.fn_usuario_pode(p_usuario, 'avisos.lideranca')
           when 'logistica' then plt_privado.fn_usuario_pode(p_usuario, 'avisos.logistica')
           when 'pcp' then plt_privado.fn_usuario_pode(p_usuario, 'avisos.pcp')
           -- SESSAO-81: "Peça pronta na Expedição" (o Admin tem pelo "tudo")
           when 'peca_pronta' then plt_privado.fn_usuario_pode(p_usuario, 'avisos.peca_pronta')
           -- SESSAO-76c (B-082): o que é só do dono (o erro das automações dele)
           when 'sistema' then plt_privado.fn_usuario_pode(p_usuario, 'avisos.sistema')
           else false
         end;
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_avisos_catalogo()
 RETURNS TABLE(tipo text, grupo text, grupo_nome text, ordem integer, nome text, descricao text, publico text, obrigatorio boolean, erro boolean)
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public', 'pg_temp'
AS $function$
-- RECRIADA DEPOIS DA TROCA (SESSAO-81): o aviso "Peça pronta na Expedição" tem público próprio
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
    ('automacao_falhou',         'erros',     'Erros de automação e integrações', 62, 'Uma automação da plataforma falhou',      'Uma automação da plataforma parou com erro.',                                    'sistema',   false, true),
    ('estoque_tiny_parado',      'erros',     'Erros de automação e integrações', 63, 'O estoque parou de ir para o Tiny',       'Depois de 5 tentativas, o saldo de um móvel não foi atualizado no Tiny.',       'admin',     false, true),
    ('webhook_falhou',           'erros',     'Erros de automação e integrações', 64, 'Aviso para uma integração não entregue',  'A plataforma não conseguiu avisar uma integração depois de 5 tentativas.',     'admin',     false, true)
  ) as c(tipo, grupo, grupo_nome, ordem, nome, descricao, publico, obrigatorio, erro);
$function$;

CREATE OR REPLACE FUNCTION plt_privado.fn_reagir_qualidade()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
-- RECRIADA DEPOIS DA TROCA (SESSAO-81): o aviso "Peça pronta na Expedição" tem público próprio
declare
  v_card        public.plt_cards%rowtype;
  v_marc        public.plt_eventos%rowtype;
  v_setor_origem  text;
  v_setor_destino text;
  v_destino_codigo text;
  v_destino_papel  text;
  v_autor         text;
  v_autor_marc    text;
  v_pedido_numero integer;
  v_peca          text;
  v_etapa_danificado bigint;
  v_tipo_aviso    text;
  v_titulo        text;
  v_corpo         text;
  v_destinatarios uuid[];
  v_destinatario  uuid;
  v_divergente    boolean;
begin
  if new.tipo not in ('qualidade_marcada', 'qualidade_parecer', 'movimentacao_setor') then
    return null;
  end if;

  select * into v_card from public.plt_cards where id = new.card_id;
  select p.numero into v_pedido_numero from public.pedidos p where p.id = v_card.pedido_id;
  v_peca := coalesce(v_card.item_descricao, 'Peça')
            || case when v_card.indice_unidade is not null
                    then format(' (%s/%s)', v_card.indice_unidade, v_card.total_unidades)
                    else '' end
            || coalesce(' · Pedido ' || v_pedido_numero, '');

  select s.nome into v_setor_origem  from public.plt_setores s where s.id = new.setor_origem_id;
  select s.nome, s.codigo, s.papel_no_fluxo into v_setor_destino, v_destino_codigo, v_destino_papel
    from public.plt_setores s where s.id = new.setor_destino_id;
  select u.nome into v_autor from public.plt_usuarios u where u.id = new.usuario_id;

  -- ---------- Chegada ----------
  if new.tipo = 'movimentacao_setor' then
    -- SESSAO-31 (D-126): marcada 🔴 por quem entregou e sem confirmação na
    -- chegada (o setor não pede) — a peça vai direto para o DANIFICADO do
    -- setor que recebe (D-09 item 4). O aviso já saiu na marcação.
    if new.evento_referencia_id is not null
       and v_destino_papel = 'producao'
       and v_card.parecer_pendente_id is null
       and v_card.setor_atual_id = new.setor_destino_id then
      select * into v_marc from public.plt_eventos where id = new.evento_referencia_id;
      if v_marc.tipo = 'qualidade_marcada' and v_marc.estado_qualidade = 'danificado' then
        v_etapa_danificado := plt_privado.fn_garantir_etapa_danificado(new.setor_destino_id);
        if v_card.etapa_atual_id is distinct from v_etapa_danificado then
          insert into public.plt_eventos
              (card_id, tipo, usuario_id, origem,
               setor_origem_id, etapa_origem_id, setor_destino_id, etapa_destino_id,
               observacao)
            values
              (new.card_id, 'movimentacao_etapa', new.usuario_id, 'automacao',
               v_card.setor_atual_id, v_card.etapa_atual_id,
               v_card.setor_atual_id, v_etapa_danificado,
               'Consequência automática: a peça foi entregue danificada.');
        end if;
      end if;
      return null;
    end if;

    -- Chegada ao fim de linha avisa os admins (D-25; S24)
    if v_destino_codigo = 'estoque' then
      v_tipo_aviso := 'chegada_estoque';
      if new.dados ->> 'motivo' = 'pedido_cancelado' then
        -- SESSAO-24: a peça pronta do pedido cancelado voltou ao ESTOQUE.
        v_titulo := 'Pedido ' || coalesce(new.dados ->> 'numero', '') || ' cancelado: peça voltou ao ESTOQUE';
        v_corpo  := v_peca || ' estava pronta na Expedição e voltou ao ESTOQUE, sem dono — o pedido '
                    || coalesce(new.dados ->> 'numero', '') || ' foi cancelado no Tiny.';
      else
        v_titulo := 'Peça chegou ao ESTOQUE';
        v_corpo  := v_peca || ' chegou ao ESTOQUE'
                    || coalesce(' vinda de ' || v_setor_origem, '')
                    || coalesce(' por ' || v_autor, '')
                    || case when v_card.qualidade_atual is not null
                            then ', marcada como ' || plt_privado.fn_rotulo_estado(v_card.qualidade_atual)
                            else '' end
                    || '.'
                    || case when v_card.pedido_id is not null
                                 and plt_privado.fn_pedido_cancelado(v_card.pedido_id)
                            then ' O pedido foi cancelado no Tiny: a peça fica no estoque, sem dono.'
                            else '' end;
      end if;
    elsif v_destino_codigo = 'aguardo' then
      -- SESSAO-24: a peça pronta de pedido mora em Pedidos em aguardo. Só a
      -- peça que ACABOU de ficar pronta avisa — chegar de outro fim de linha
      -- (manutenção, ajuste) não é produção nova.
      if exists (select 1 from public.plt_setores so
                  where so.id = new.setor_origem_id and so.papel_no_fluxo = 'terminal') then
        return null;
      end if;
      v_tipo_aviso := 'chegada_aguardo';
      v_titulo := 'Peça pronta na Expedição';
      v_corpo  := v_peca || ' ficou pronta e entrou na Expedição'
                  || coalesce(' vinda de ' || v_setor_origem, '')
                  || coalesce(' por ' || v_autor, '')
                  || '.';
    else
      return null;
    end if;
    -- SESSAO-81 (o dono, 14/12/2026): a peça pronta na Expedição vai para quem tem a
    -- permissão de receber esse aviso (o Admin tem pelo "tudo"); a peça no ESTOQUE
    -- continua só dos administradores
    select coalesce(array_agg(distinct u.id), '{}') into v_destinatarios
      from public.plt_usuarios u
     where u.ativo
       and plt_privado.fn_usuario_pode(u.id, case when v_tipo_aviso = 'chegada_aguardo' then 'avisos.peca_pronta' else 'avisos.admin' end)
       and u.id is distinct from new.usuario_id;

  -- ---------- Marcação 🟡/🔴 de quem entrega (Q-18) ----------
  elsif new.tipo = 'qualidade_marcada' then
    if new.estado_qualidade not in ('atencao', 'danificado') then
      return null;
    end if;
    v_tipo_aviso := 'qualidade_' || new.estado_qualidade;
    v_titulo := 'Peça marcada como ' || plt_privado.fn_rotulo_estado(new.estado_qualidade);
    v_corpo  := coalesce(v_autor, 'Alguém') || coalesce(' (' || v_setor_origem || ')', '')
                || ' marcou a peça como ' || plt_privado.fn_rotulo_estado(new.estado_qualidade)
                || coalesce(' ao mover para ' || v_setor_destino, '')
                || '. ' || v_peca || '.';

  -- ---------- Confirmação: divergência ou 🔴 (Q-18 / RF-83) ----------
  else
    select * into v_marc from public.plt_eventos where id = new.evento_referencia_id;

    -- 🔴 registrado pelo recebedor (confirmado, divergente ou sem marcação):
    -- o card vai para a etapa DANIFICADO do setor onde está (D-09 item 4).
    if new.estado_qualidade = 'danificado' and v_card.setor_atual_id is not null then
      v_etapa_danificado := plt_privado.fn_garantir_etapa_danificado(v_card.setor_atual_id);
      if v_card.etapa_atual_id is distinct from v_etapa_danificado then
        insert into public.plt_eventos
            (card_id, tipo, usuario_id, origem,
             setor_origem_id, etapa_origem_id, setor_destino_id, etapa_destino_id,
             observacao)
          values
            (new.card_id, 'movimentacao_etapa', new.usuario_id, 'automacao',
             v_card.setor_atual_id, v_card.etapa_atual_id,
             v_card.setor_atual_id, v_etapa_danificado,
             'Consequência automática do parecer 🔴 danificado.');
      end if;
    end if;

    if v_marc.tipo is distinct from 'qualidade_marcada' then
      -- SESSAO-31 (D-126): ninguém marcou na saída — o estado é o de quem
      -- recebeu. 🟡/🔴 avisam como uma marcação avisaria.
      if new.estado_qualidade not in ('atencao', 'danificado') then
        return null;
      end if;
      v_tipo_aviso := 'qualidade_' || new.estado_qualidade;
      v_titulo := 'Peça recebida como ' || plt_privado.fn_rotulo_estado(new.estado_qualidade);
      v_corpo  := coalesce(v_autor, 'Quem recebeu') || coalesce(' (' || v_setor_destino || ')', '')
                  || ' registrou ' || plt_privado.fn_rotulo_estado(new.estado_qualidade)
                  || ' ao receber a peça' || coalesce(' vinda de ' || v_setor_origem, '')
                  || '. ' || v_peca || '.'
                  || case when new.estado_qualidade = 'danificado'
                          then ' O card foi para a etapa DANIFICADO.' else '' end;
    else
      v_divergente := v_marc.estado_qualidade is distinct from new.estado_qualidade;
      if not v_divergente and new.estado_qualidade <> 'danificado' then
        -- Concordância em 🟢/🟡 não gera aviso novo: o 🟡 já avisou na marcação.
        return null;
      end if;

      select u.nome into v_autor_marc from public.plt_usuarios u where u.id = v_marc.usuario_id;
      if v_divergente then
        v_tipo_aviso := 'qualidade_divergencia';
        v_titulo := 'Divergência de qualidade entre ' || coalesce(v_setor_origem, 'setores')
                    || ' e ' || coalesce(v_setor_destino, '');
        v_corpo  := coalesce(v_autor_marc, 'Quem entregou') || coalesce(' (' || v_setor_origem || ')', '')
                    || ' marcou ' || plt_privado.fn_rotulo_estado(v_marc.estado_qualidade)
                    || '; ' || coalesce(v_autor, 'quem recebeu') || coalesce(' (' || v_setor_destino || ')', '')
                    || ' registrou ' || plt_privado.fn_rotulo_estado(new.estado_qualidade)
                    || '. ' || v_peca || '.'
                    || case when new.estado_qualidade = 'danificado'
                            then ' O card foi para a etapa DANIFICADO.' else '' end;
      else
        v_tipo_aviso := 'qualidade_danificado';
        v_titulo := 'Dano confirmado no recebimento';
        v_corpo  := coalesce(v_autor, 'Quem recebeu') || coalesce(' (' || v_setor_destino || ')', '')
                    || ' confirmou ' || plt_privado.fn_rotulo_estado('danificado')
                    || coalesce(' na entrega de ' || v_setor_origem, '')
                    || '. ' || v_peca || '. O card foi para a etapa DANIFICADO.';
      end if;
    end if;
  end if;

  -- ---------- Destinatários: líderes dos DOIS setores + admins (D-25) ----------
  if v_destinatarios is null then
    select coalesce(array_agg(distinct pessoa), '{}') into v_destinatarios
      from (
        select u.id as pessoa
          from public.plt_usuarios u
         where u.ativo and plt_privado.fn_usuario_pode(u.id, 'avisos.admin')
        union
        select us.usuario_id
          from public.plt_usuario_setores us
          join public.plt_usuarios u on u.id = us.usuario_id and u.ativo
         where plt_privado.fn_usuario_pode_como_gestor(us.usuario_id, 'avisos.lideranca', us.setor_id)
           and us.setor_id in (new.setor_origem_id, new.setor_destino_id)
      ) todos
     where pessoa is distinct from new.usuario_id;
  end if;

  if array_length(v_destinatarios, 1) is null then
    return null;
  end if;

  foreach v_destinatario in array v_destinatarios loop
    insert into public.plt_notificacoes
        (destinatario_id, evento_id, card_id, tipo, titulo, corpo)
      values
        (v_destinatario, new.id, new.card_id, v_tipo_aviso, v_titulo, v_corpo);
  end loop;

  -- O FATO de o aviso ter saído também é história do card.
  insert into public.plt_eventos
      (card_id, tipo, origem, evento_referencia_id,
       setor_origem_id, setor_destino_id, observacao, dados)
    values
      (new.card_id, 'notificacao_enviada', 'automacao', new.id,
       new.setor_origem_id, new.setor_destino_id, v_titulo,
       jsonb_build_object('tipo', v_tipo_aviso, 'destinatarios', to_jsonb(v_destinatarios)));

  return null;
end;
$function$;

do $joao$
declare
  v_n int;
begin
  perform set_config('plt.permissoes_motivo',
    'SESSAO-81: recebe o aviso "Peça pronta na Expedição" (autorizado pelo dono em 14/12/2026: "pode colocar para joao lucas tambem essa permissao, ele nao pode perder")', true);
  update public.plt_usuarios u
     set permissoes_extra = array(select distinct x from unnest(u.permissoes_extra || array['avisos.peca_pronta']) x order by x)
   where u.id = '280ab52e-aa24-4def-8f93-dee7525ab35c'
     and not ('avisos.peca_pronta' = any (u.permissoes_extra));
  get diagnostics v_n = row_count;
  raise notice 'SESSAO-81: o João Lucas % a permissão do aviso da peça pronta', case when v_n = 1 then 'ganhou' else 'já tinha (ou não existe neste banco)' end;
  perform set_config('plt.permissoes_motivo', '', true);
end $joao$;
