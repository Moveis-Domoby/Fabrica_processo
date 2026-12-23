-- ============================================================================
-- PLATAFORMA DOMOBY · SESSAO-86 — o aviso URGENTE para quem remarca a entrega
-- (pedido do dono, 17/12/2026 03:07, e as respostas dele logo depois)
--
-- Quando o cliente responde à mensagem da véspera pedindo a logística ("Preciso
-- remarcar", "Falar com logística" ou o texto depois do lembrete), o aviso vai
-- com URGÊNCIA para quem tem a permissão nova "Recebe e pode remarcar rota de um
-- pedido com entrega reagendada" (o catálogo dela nasce na atualização anterior,
-- 20261218110000). O cartão fica no canto da tela até a pessoa tocar em "Li".
--
--   1 · plt_notificacoes + urgente (copiado do tipo na gravação) e fechada_em (o
--       "X" do super admin: fecha só para ele, não conta como "Li"); índice
--       parcial dos urgentes em aberto de cada pessoa.
--   2 · A urgência do TIPO: plt_privado.fn_aviso_urgente(tipo) — ao lado do
--       catálogo (o catálogo não muda de forma: as atualizações antigas o
--       recriam na bateria e a forma nova as quebraria). Só
--       'cliente_aviso_entrega' nasce urgente.
--   3 · O catálogo de avisos (do corpo vivo da 84; os 43 de antes, nenhum some):
--       'cliente_aviso_entrega' passa ao público 'remarcar_entrega' e fica
--       sempre ligado. fn_aviso_publico_de (do corpo vivo da 82b) + o público.
--   4 · A trava do banco (gatilho — vale para todos, a chave de serviço
--       também): ninguém marca como lido, fecha ou apaga um urgente fora das
--       duas portas; "Marcar todas como lidas" e "Apagar lidas" pulam o urgente
--       (calado: os outros seguem). Só o teste do modo espião (que some
--       inteiro) e a pessoa apagada (cascata) levam o urgente embora.
--   5 · As portas: plt_fn_meus_avisos (a MESMA leitura do sino: os 20 mais
--       novos + todos os urgentes em aberto, com o que o cartão mostra),
--       plt_fn_aviso_urgente_li ("Li") e plt_fn_aviso_urgente_fechar (o "X",
--       só o super admin). Registro na Auditoria; sinal ao vivo para os
--       aparelhos da pessoa.
--   6 · Ao vivo: o aviso novo leva a urgência e o cartão; a remarcação avisa,
--       ao vivo, o cartão de quem ainda não leu ("Remarcado para dd/mm por …").
--   7 · plt_fn_programar_entrega (do corpo vivo, 20261211370000): quem tem a
--       permissão nova programa SÓ o pedido que saiu da rota pela resposta do
--       cliente (o critério do selo da lista); as outras regras valem igual.
--   8 · plt_fn_aviso_entrega_responder (do corpo vivo da 80): os três casos vão
--       para o público novo.
--   9 · O ÚNICO DADO: a permissão nova para João Lucas e Guilherme, por ajuste
--       de pessoa (o dono, 17/12/2026: "por enquanto deixe a permissao ativa
--       apenas para joao lucas e guilherme e para mim sempre terá essa"). Os
--       avisos já gravados NÃO mudam (nascem comuns: urgente = false).
--
-- Roda duas vezes sem erro.
-- ============================================================================
set local lock_timeout = '5s';

-- ---------------------------------------------------------------- 1 · as colunas
alter table public.plt_notificacoes add column if not exists urgente boolean not null default false;
alter table public.plt_notificacoes add column if not exists fechada_em timestamptz;
comment on column public.plt_notificacoes.urgente is
  'SESSAO-86: o aviso é urgente (copiado de plt_privado.fn_aviso_urgente(tipo) ao gravar): fica no canto da tela até o "Li". Só as portas plt_fn_aviso_urgente_li/_fechar o leem ou fecham; nada o apaga (gatilho plt_notificacoes_urgente_trava).';
comment on column public.plt_notificacoes.fechada_em is
  'SESSAO-86: o super admin fechou o cartão urgente no "X" (fecha só para ele, não conta como "Li").';
create index if not exists plt_notificacoes_urgentes_idx
  on public.plt_notificacoes (destinatario_id, criada_em desc)
  where urgente and lida_em is null and fechada_em is null;

-- ---------------------------------------------------------------- 2 · a urgência do tipo
create or replace function plt_privado.fn_aviso_urgente(p_tipo text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  -- SESSAO-86: os tipos de aviso URGENTES (o cartão no canto da tela até o "Li").
  -- Pronta para outros tipos: acrescente aqui. O card esquecido e a troca de senha têm a janela deles.
  select p_tipo = any (array['cliente_aviso_entrega']);
$$;
comment on function plt_privado.fn_aviso_urgente(text) is
  'SESSAO-86: a urgência do tipo de aviso (ao lado de fn_avisos_catalogo). Urgente = cartão fixo no canto da tela até o "Li"; não se desliga em Configurações › Avisos (o catálogo o marca obrigatório).';
revoke all on function plt_privado.fn_aviso_urgente(text) from public, anon, authenticated;

-- ---------------------------------------------------------------- 3 · o catálogo e o público
CREATE OR REPLACE FUNCTION plt_privado.fn_avisos_catalogo()
 RETURNS TABLE(tipo text, grupo text, grupo_nome text, ordem integer, nome text, descricao text, publico text, obrigatorio boolean, erro boolean)
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public', 'pg_temp'
AS $function$
-- RECRIADA (SESSAO-86) a partir do corpo vivo da 84: "Cliente respondeu à mensagem da entrega" vai para quem
-- remarca (público próprio) e fica sempre ligado — é urgente (a urgência mora em fn_aviso_urgente, ao lado)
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
    ('cliente_aviso_entrega',    'expedicao', 'Expedição e estoque',              28, 'Cliente respondeu à mensagem da entrega', 'Urgente: o cliente pediu para remarcar a entrega (o pedido saiu da rota) ou quer falar com a logística. Fica no canto da tela até você tocar em "Li", por isso não dá para desligar.', 'remarcar_entrega', true, false),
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
revoke all on function plt_privado.fn_avisos_catalogo() from public, anon, authenticated;

CREATE OR REPLACE FUNCTION plt_privado.fn_aviso_publico_de(p_publico text, p_usuario uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
-- RECRIADA DEPOIS DA TROCA (SESSAO-86): + o público de quem remarca a entrega (a partir do corpo vivo da 82b)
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
           -- SESSAO-82b: o pedido de vaga vai para quem responde; a resposta, para quem pede
           when 'vagas_logistica' then plt_privado.fn_usuario_pode(p_usuario, 'rotas.vagas.responder')
           when 'vagas_vendedor' then plt_privado.fn_usuario_pode(p_usuario, 'comercial.painel_vendedor.pedir_vaga')
           -- SESSAO-86: o cliente que respondeu à mensagem da entrega vai, com urgência, para quem remarca
           when 'remarcar_entrega' then plt_privado.fn_usuario_pode(p_usuario, 'rotas.programacao.remarcar')
           else false
         end;
$function$;
revoke all on function plt_privado.fn_aviso_publico_de(text, uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------- 4 · a marca e a trava
-- A marca: o aviso nasce urgente se o TIPO é urgente (ninguém escolhe na gravação).
create or replace function plt_privado.fn_aviso_urgente_marcar()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  new.urgente := plt_privado.fn_aviso_urgente(new.tipo);
  new.fechada_em := null;
  return new;
end;
$$;
revoke all on function plt_privado.fn_aviso_urgente_marcar() from public, anon, authenticated;
drop trigger if exists plt_notificacoes_urgente_marca on public.plt_notificacoes;
create trigger plt_notificacoes_urgente_marca
  before insert on public.plt_notificacoes
  for each row execute function plt_privado.fn_aviso_urgente_marcar();

-- A trava: o urgente só se lê ("Li") ou se fecha ("X") pelas portas — que ligam a
-- marca plt.aviso_urgente_porta na transação. Fora delas, a gravação PULA a linha,
-- calada (o "Marcar todas como lidas" e o "Apagar lidas" seguem com os outros).
create or replace function plt_privado.fn_aviso_urgente_trava()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if coalesce(current_setting('plt.aviso_urgente_porta', true), '') = 'on' then
    return case when tg_op = 'DELETE' then old else new end;
  end if;
  if tg_op = 'DELETE' then
    -- o teste do modo espião some inteiro; a pessoa apagada leva os avisos dela (cascata, por baixo)
    if old.urgente and old.espiao is null and pg_trigger_depth() <= 1 then
      return null;
    end if;
    return old;
  end if;
  if old.urgente then
    if new.lida_em is distinct from old.lida_em or new.fechada_em is distinct from old.fechada_em
       or new.urgente is distinct from old.urgente then
      return null;
    end if;
  elsif new.urgente or new.fechada_em is not null then
    return null; -- um aviso comum não vira urgente nem "fechado"
  end if;
  return new;
end;
$$;
revoke all on function plt_privado.fn_aviso_urgente_trava() from public, anon, authenticated;
drop trigger if exists plt_notificacoes_urgente_trava on public.plt_notificacoes;
create trigger plt_notificacoes_urgente_trava
  before update or delete on public.plt_notificacoes
  for each row execute function plt_privado.fn_aviso_urgente_trava();

-- ---------------------------------------------------------------- 5 · o que o cartão mostra
-- O pedido, a conversa da Interleads e, no "Preciso remarcar", se ainda está fora
-- da rota ou quem o remarcou e para que dia. O "Preciso remarcar" é o aviso que
-- nasceu na MESMA transação do fato 'tirado_da_rota' do card (o mesmo instante).
create or replace function plt_privado.fn_aviso_urgente_extra(
  p_tipo text, p_card_id bigint, p_criada_em timestamptz, p_destinatario uuid)
returns jsonb
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select jsonb_strip_nulls(jsonb_build_object(
           'pedido', (select p.numero from public.plt_cards c join public.pedidos p on p.id = c.pedido_id
                       where c.id = p_card_id and (c.espiao is null or c.espiao = plt_privado.fn_espiao_atual())),
           -- o "X" é só do super admin (a porta confere de novo)
           'pode_fechar', (select u.nivel = 'super_admin' from public.plt_usuarios u where u.id = p_destinatario)))
         || coalesce(case when p_tipo = 'cliente_aviso_entrega' and p_card_id is not null then (
              select jsonb_strip_nulls(jsonb_build_object(
                       'conversa_id', a.conversa_id,
                       'remarcar', t.id is not null,
                       'fora_da_rota', t.id is not null and r.id is null
                                       and not exists (select 1 from public.plt_programacoes pr
                                                        where pr.card_id = p_card_id
                                                          and (pr.espiao is null or pr.espiao = plt_privado.fn_espiao_atual()))
                                       and not plt_privado.fn_entregue(p_card_id),
                       'remarcado', case when r.id is not null then jsonb_build_object(
                                      'dia', r.dados ->> 'data',
                                      'por', (select u.nome from public.plt_usuarios u
                                               where u.id = coalesce((r.dados ->> 'por')::uuid,
                                                                     (select pr.criado_por_id from public.plt_programacoes pr
                                                                       where pr.card_id = p_card_id)))) end))
                from (select a.id, a.conversa_id from public.plt_avisos_entrega a
                       where a.card_ids @> array[p_card_id] and a.criado_em <= p_criada_em and a.modo <> 'amostra'
                       order by a.criado_em desc, a.id desc limit 1) a
                left join lateral (select e.id from public.plt_avisos_entrega_eventos e
                                    where e.aviso_id = a.id and e.tipo = 'tirado_da_rota' and e.criado_em = p_criada_em
                                      and (e.dados ->> 'card_id')::bigint = p_card_id
                                    limit 1) t on true
                left join lateral (select e.id, e.dados from public.plt_avisos_entrega_eventos e
                                    where t.id is not null and e.aviso_id = a.id and e.tipo = 'reprogramado'
                                      and e.id > t.id and (e.dados ->> 'card_id')::bigint = p_card_id
                                    order by e.id limit 1) r on true)
            end, '{}'::jsonb);
$$;
revoke all on function plt_privado.fn_aviso_urgente_extra(text, bigint, timestamptz, uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------- 6 · ao vivo
-- O aviso novo sai pelo canal da pessoa com a urgência e o cartão (recriada da 20261014180000).
create or replace function plt_privado.fn_aviso_transmitir()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  perform plt_privado.fn_chat_sinal(new.destinatario_id, 'aviso',
    jsonb_build_object('id', new.id, 'tipo', new.tipo, 'titulo', new.titulo, 'corpo', new.corpo,
                       'card_id', new.card_id, 'lida_em', new.lida_em, 'criada_em', new.criada_em,
                       -- SESSAO-86: o urgente chega já com o que o cartão mostra
                       'urgente', new.urgente, 'fechada_em', new.fechada_em)
    || case when new.urgente
            then jsonb_build_object('extra', plt_privado.fn_aviso_urgente_extra(new.tipo, new.card_id, new.criada_em, new.destinatario_id))
            else '{}'::jsonb end);
  return null;
end;
$$;
revoke all on function plt_privado.fn_aviso_transmitir() from public, anon, authenticated;

-- A remarcação: o fato 'reprogramado' (recriado da 80) leva QUEM remarcou; o cartão de
-- quem ainda não leu muda ao vivo. A remarcação feita dentro de um teste do modo
-- espião não mexe no aviso real.
create or replace function plt_privado.fn_aviso_entrega_reprogramado()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_n record;
begin
  if new.espiao is not null then
    return null;
  end if;
  insert into public.plt_avisos_entrega_eventos (aviso_id, tipo, dados)
  select a.id, 'reprogramado', jsonb_strip_nulls(jsonb_build_object('card_id', new.card_id, 'data', new.data_entrega,
                                                                    'por', new.criado_por_id))
    from public.plt_avisos_entrega a
   where a.card_ids @> array[new.card_id]
     and a.removido_da_rota_em is not null and a.reprogramado_em is null;
  if found then
    for v_n in
      select n.id, n.destinatario_id, n.tipo, n.card_id, n.criada_em
        from public.plt_notificacoes n
       where n.card_id = new.card_id and n.urgente and n.lida_em is null and n.fechada_em is null and n.espiao is null
    loop
      perform plt_privado.fn_chat_sinal(v_n.destinatario_id, 'aviso_mudou',
        jsonb_build_object('id', v_n.id, 'extra', plt_privado.fn_aviso_urgente_extra(v_n.tipo, v_n.card_id, v_n.criada_em, v_n.destinatario_id)));
    end loop;
  end if;
  return null;
end;
$$;
revoke all on function plt_privado.fn_aviso_entrega_reprogramado() from public, anon, authenticated;

-- ---------------------------------------------------------------- 7 · as portas
-- A leitura do sino (UMA requisição, no lugar da leitura direta): os mais novos +
-- TODOS os urgentes em aberto (por mais antigos que sejam), com o cartão.
create or replace function public.plt_fn_meus_avisos(p_limite integer default 20)
returns table (id bigint, tipo text, titulo text, corpo text, card_id bigint, lida_em timestamptz,
               criada_em timestamptz, urgente boolean, fechada_em timestamptz, extra jsonb)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  -- cada ramo desce pelo seu índice e para no limite (nada de ler todos os avisos da pessoa)
  with escolhidos as (
    (select n.id from public.plt_notificacoes n
      where n.destinatario_id = (select plt_privado.fn_usuario_atual())
        and (n.espiao is null or n.espiao = (select plt_privado.fn_espiao_atual()))
      order by n.criada_em desc limit least(greatest(coalesce(p_limite, 20), 1), 50))
    union
    (select n.id from public.plt_notificacoes n
      where n.destinatario_id = (select plt_privado.fn_usuario_atual())
        and (n.espiao is null or n.espiao = (select plt_privado.fn_espiao_atual()))
        and n.urgente and n.lida_em is null and n.fechada_em is null
      order by n.criada_em desc limit 50)
  )
  select m.id, m.tipo, m.titulo, m.corpo, m.card_id, m.lida_em, m.criada_em, m.urgente, m.fechada_em,
         case when m.urgente and m.lida_em is null and m.fechada_em is null
              then plt_privado.fn_aviso_urgente_extra(m.tipo, m.card_id, m.criada_em, m.destinatario_id) end
    from public.plt_notificacoes m
    join escolhidos e on e.id = m.id
   order by m.criada_em desc, m.id desc;
$$;
comment on function public.plt_fn_meus_avisos(integer) is
  'SESSAO-86: a leitura do sino e dos cartões urgentes numa requisição só — os p_limite mais novos (até 50) e todos os urgentes em aberto (até 50), com o que o cartão mostra (extra). Só os da pessoa logada.';
revoke all on function public.plt_fn_meus_avisos(integer) from public, anon, authenticated;
grant execute on function public.plt_fn_meus_avisos(integer) to authenticated;

-- "Li": confirma a leitura do urgente (o cartão sai de todos os aparelhos dela, ao vivo).
create or replace function public.plt_fn_aviso_urgente_li(p_id bigint)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu uuid := plt_privado.fn_usuario_atual();
  v_n  public.plt_notificacoes%rowtype;
begin
  if v_eu is null then
    raise exception 'Entre na plataforma para confirmar o aviso.' using errcode = 'insufficient_privilege';
  end if;
  select * into v_n from public.plt_notificacoes n
   where n.id = p_id and n.destinatario_id = v_eu
     and (n.espiao is null or n.espiao = plt_privado.fn_espiao_atual())
   for update;
  if v_n.id is null then
    raise exception 'Aviso não encontrado.' using errcode = 'no_data_found';
  end if;
  if not v_n.urgente then
    raise exception 'Este aviso não é urgente: marque como lido no sino.' using errcode = 'check_violation';
  end if;
  if v_n.lida_em is not null then
    return jsonb_build_object('id', v_n.id, 'lida_em', v_n.lida_em, 'ja_estava', true);
  end if;
  -- de dentro de um teste do modo espião, o aviso real é só para olhar (não grava, sem erro)
  if v_n.espiao is null and plt_privado.fn_espiao_atual() is not null then
    return jsonb_build_object('id', v_n.id, 'lida_em', null, 'no_teste', true);
  end if;
  perform set_config('plt.aviso_urgente_porta', 'on', true);
  update public.plt_notificacoes set lida_em = now() where id = v_n.id;
  perform set_config('plt.aviso_urgente_porta', '', true);
  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
    values (v_eu, 'aviso_urgente_lido',
            jsonb_build_object('notificacao_id', v_n.id, 'tipo', v_n.tipo, 'card_id', v_n.card_id, 'titulo', v_n.titulo));
  perform plt_privado.fn_chat_sinal(v_eu, 'aviso_lido', jsonb_build_object('id', v_n.id, 'lida_em', now()));
  return jsonb_build_object('id', v_n.id, 'lida_em', now(), 'ja_estava', false);
end;
$$;
comment on function public.plt_fn_aviso_urgente_li(bigint) is
  'SESSAO-86: o "Li" do cartão urgente — a pessoa confirma que leu o aviso dela; grava a leitura (a única porta), o registro na Auditoria e o sinal para os aparelhos dela. Repetir não muda nada.';
revoke all on function public.plt_fn_aviso_urgente_li(bigint) from public, anon, authenticated;
grant execute on function public.plt_fn_aviso_urgente_li(bigint) to authenticated;

-- "X": só o super admin fecha o cartão dele — não conta como "Li".
create or replace function public.plt_fn_aviso_urgente_fechar(p_id bigint)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu uuid := plt_privado.fn_usuario_atual();
  v_n  public.plt_notificacoes%rowtype;
begin
  if v_eu is null
     or not exists (select 1 from public.plt_usuarios u where u.id = v_eu and u.nivel = 'super_admin') then
    raise exception 'Só confirmando que leu: toque em "Li".' using errcode = 'insufficient_privilege';
  end if;
  select * into v_n from public.plt_notificacoes n
   where n.id = p_id and n.destinatario_id = v_eu
     and (n.espiao is null or n.espiao = plt_privado.fn_espiao_atual())
   for update;
  if v_n.id is null then
    raise exception 'Aviso não encontrado.' using errcode = 'no_data_found';
  end if;
  if not v_n.urgente then
    raise exception 'Este aviso não é urgente.' using errcode = 'check_violation';
  end if;
  if v_n.fechada_em is not null or v_n.lida_em is not null then
    return jsonb_build_object('id', v_n.id, 'fechada_em', v_n.fechada_em, 'ja_estava', true);
  end if;
  if v_n.espiao is null and plt_privado.fn_espiao_atual() is not null then
    return jsonb_build_object('id', v_n.id, 'fechada_em', null, 'no_teste', true);
  end if;
  perform set_config('plt.aviso_urgente_porta', 'on', true);
  update public.plt_notificacoes set fechada_em = now() where id = v_n.id;
  perform set_config('plt.aviso_urgente_porta', '', true);
  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
    values (v_eu, 'aviso_urgente_fechado',
            jsonb_build_object('notificacao_id', v_n.id, 'tipo', v_n.tipo, 'card_id', v_n.card_id, 'titulo', v_n.titulo));
  perform plt_privado.fn_chat_sinal(v_eu, 'aviso_lido', jsonb_build_object('id', v_n.id, 'fechada_em', now()));
  return jsonb_build_object('id', v_n.id, 'fechada_em', now(), 'ja_estava', false);
end;
$$;
comment on function public.plt_fn_aviso_urgente_fechar(bigint) is
  'SESSAO-86: o "X" do cartão urgente — só o super admin, só o dele; não conta como "Li" (fechada_em). Registro na Auditoria e sinal para os aparelhos dele.';
revoke all on function public.plt_fn_aviso_urgente_fechar(bigint) from public, anon, authenticated;
grant execute on function public.plt_fn_aviso_urgente_fechar(bigint) to authenticated;

-- ---------------------------------------------------------------- 8 · remarcar
-- O critério do selo "o cliente saiu da rota" da lista sem programação (aviso_cliente
-- em plt_fn_programacao_candidatos): saiu pela resposta e ainda não voltou.
create or replace function plt_privado.fn_pedido_saiu_pelo_cliente(p_card_id bigint)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (select 1 from public.plt_avisos_entrega a
                  where a.card_ids @> array[p_card_id] and a.removido_da_rota_em is not null
                    and a.reprogramado_em is null and a.modo <> 'amostra');
$$;
revoke all on function plt_privado.fn_pedido_saiu_pelo_cliente(bigint) from public, anon, authenticated;

CREATE OR REPLACE FUNCTION public.plt_fn_programar_entrega(p_card_id bigint, p_data date, p_caminhao_id bigint, p_rota integer DEFAULT NULL::integer, p_ordem_origem jsonb DEFAULT NULL::jsonb)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
-- RECRIADA DEPOIS DA TROCA (SESSAO-86): quem remarca a entrega programa SÓ o pedido que saiu da rota pela resposta do cliente
declare
  v_usuario uuid;
  v_card    public.plt_cards%rowtype;
  v_atual   public.plt_programacoes%rowtype;
  v_rota    integer;
  v_nova    boolean;
  v_id      bigint;
  v_muda    boolean;
  v_entrou  boolean;
begin
  v_usuario := plt_privado.fn_usuario_atual();
  if v_usuario is null then
    raise exception 'Só usuário ativo da plataforma programa entregas.' using errcode = 'insufficient_privilege';
  end if;
  if not plt_privado.fn_pode_alguma(array['rotas.programacao.programar', 'rotas.rota.montar']) then
    -- SESSAO-86: quem remarca a entrega põe de volta na rota só o pedido que o cliente pediu para remarcar
    -- (o mesmo critério do selo da lista); as outras regras de programar valem igual, logo abaixo
    if not plt_privado.fn_pode('rotas.programacao.remarcar') then
      raise exception 'Você não tem a permissão de programar um pedido.'
        using errcode = 'insufficient_privilege';
    end if;
    if not plt_privado.fn_pedido_saiu_pelo_cliente(p_card_id) then
      raise exception 'Você só pode remarcar o pedido que saiu da rota a pedido do cliente.'
        using errcode = 'insufficient_privilege';
    end if;
  end if;
  if p_data is null then
    raise exception 'Escolha o dia da entrega.' using errcode = 'check_violation';
  end if;

  select * into v_card from (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) plt_cards
   where id = p_card_id and tipo = 'pedido' and arquivado_em is null;
  if not found then
    raise exception 'Card de pedido % não existe.', p_card_id using errcode = 'no_data_found';
  end if;
  -- D-45: reprograma a qualquer instante, nunca depois de entregue.
  if plt_privado.fn_entregue(p_card_id) then
    raise exception 'Este pedido já foi entregue — a programação não muda mais.' using errcode = 'check_violation';
  end if;
  -- SESSAO-38 (D-156): o "lançado para ROTAS" deixou de ser exigência — todo
  -- pedido VIVO se programa (pronto, em produção ou ainda no PCP). A regra dos
  -- candidatos é uma só: plt_privado.vw_pedidos_para_rota.
  if not exists (select 1 from plt_privado.vw_pedidos_para_rota v where v.card_id = p_card_id) then
    if plt_privado.fn_pedido_cancelado(v_card.pedido_id) then
      raise exception 'Este pedido foi cancelado no Tiny — não vai para a rota.' using errcode = 'check_violation';
    elsif v_card.devolucao_evento_id is not null then
      raise exception 'Este pedido está em decisão pós devolução — decida a situação das peças antes de programar.'
        using errcode = 'check_violation';
    end if;
    raise exception 'Este pedido não está mais em andamento (encerrado no Tiny ou sem peça na fábrica) — não vai para a rota.'
      using errcode = 'check_violation';
  end if;
  if not exists (select 1 from public.plt_caminhoes cm
                  where cm.id = p_caminhao_id and cm.arquivado_em is null) then
    raise exception 'Caminhão não encontrado ou arquivado — escolha outro.' using errcode = 'no_data_found';
  end if;

  -- SESSAO-31 (D-128): sem rota dita, o pedido fica na rota em que já está
  -- (mesmo dia e caminhão) ou entra na última rota do caminhão no dia.
  select * into v_atual from (select * from public.plt_programacoes where (plt_programacoes.espiao is null or plt_programacoes.espiao = plt_privado.fn_espiao_atual())) plt_programacoes where card_id = p_card_id;
  v_rota := coalesce(p_rota,
                     case when v_atual.card_id is not null and v_atual.data_entrega = p_data
                               and v_atual.caminhao_id = p_caminhao_id then v_atual.rota::int end,
                     plt_privado.fn_rota_padrao(p_data, p_caminhao_id));
  if v_rota < 1 or v_rota > 20 then
    raise exception 'A rota vai de 1 a 20 no mesmo dia e caminhão.' using errcode = 'check_violation';
  end if;
  v_nova := not exists (select 1 from (select * from public.plt_programacoes where (plt_programacoes.espiao is null or plt_programacoes.espiao = plt_privado.fn_espiao_atual())) pr
                         where pr.data_entrega = p_data and pr.caminhao_id = p_caminhao_id
                           and pr.rota = v_rota and pr.card_id <> p_card_id);

  -- SESSAO-56 (bloco B): o pedido está SAINDO de uma rota (outro dia, caminhão ou rota)?
  v_muda := v_atual.card_id is not null
            and (v_atual.data_entrega is distinct from p_data
                 or v_atual.caminhao_id is distinct from p_caminhao_id
                 or v_atual.rota        is distinct from v_rota);

  -- SESSAO-56 (ajustes): o pedido está ENTRANDO numa rota (não estava em
  -- nenhuma, ou veio de outra) → ganha o lugar mais perto lá (fn_rota_inserir)
  v_entrou := v_atual.card_id is null or v_muda;

  insert into public.plt_programacoes as pr
         (card_id, data_entrega, caminhao_id, rota, criado_por_id, atualizado_por_id)
       values (p_card_id, p_data, p_caminhao_id, v_rota, v_usuario, v_usuario)
  on conflict (card_id) do update
     set data_entrega = excluded.data_entrega,
         caminhao_id  = excluded.caminhao_id,
         rota         = excluded.rota,
         atualizado_por_id = excluded.atualizado_por_id,
         -- SESSAO-28 (D-109): noutro dia/caminhão (ou noutra rota — D-128) a
         -- ordem antiga não vale. ↪️ SESSAO-56 (ajustes): logo abaixo o pedido
         -- ganha o lugar mais perto na rota nova (fn_rota_inserir).
         ordem = case when pr.data_entrega is distinct from excluded.data_entrega
                        or pr.caminhao_id  is distinct from excluded.caminhao_id
                        or pr.rota         is distinct from excluded.rota
                      then null else pr.ordem end
  returning id into v_id;

  if v_nova then
    perform plt_privado.fn_equipe_herdar(p_data, p_caminhao_id, v_rota, v_usuario);
  end if;
  -- SESSAO-56 (bloco B): o pedido SAIU de uma rota → os que ficaram nela
  -- mantêm a ordem que a tela mostrava (sem a lista — o site de antes — nada muda)
  if v_muda then
    perform plt_privado.fn_rota_ordem_que_fica(v_atual.data_entrega, v_atual.caminhao_id, v_atual.rota::int, p_ordem_origem);
  end if;
  -- SESSAO-56 (ajustes — resposta do dono, 23/11): quem entra numa rota vai para
  -- o lugar mais perto na sequência (rota vazia = 1ª parada; sem ponto = fim).
  -- Na MONTAGEM (marca plt.rota_montagem) não: o bloco novo vai no fim, na ordem dela.
  if v_entrou and coalesce(current_setting('plt.rota_montagem', true), '') <> 'on' then
    perform plt_privado.fn_rota_inserir(p_data, p_caminhao_id, v_rota, 'p', p_card_id);
  end if;
  return v_id;
end;
$function$;
revoke all on function public.plt_fn_programar_entrega(bigint, date, bigint, integer, jsonb) from public, anon;
grant execute on function public.plt_fn_programar_entrega(bigint, date, bigint, integer, jsonb) to authenticated;

-- ---------------------------------------------------------------- 9 · a resposta do cliente
create or replace function public.plt_fn_aviso_entrega_responder(
  p_aviso_id bigint, p_acao text, p_mensagem_id bigint, p_texto text default null)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
-- RECRIADA (SESSAO-86) a partir do corpo vivo da 80: os três casos (não confirma, logística e o texto depois
-- do lembrete) vão, com urgência, para quem remarca a entrega (público remarcar_entrega)
declare
  v_a         public.plt_avisos_entrega%rowtype;
  v_hoje      date := (now() at time zone 'America/Fortaleza')::date;
  v_amostra   boolean;
  v_atrasada  boolean;
  v_resposta  text;
  v_removidos integer[] := '{}';
  v_prog      public.plt_programacoes%rowtype;
  v_card      bigint;
  v_cliente   text;
  v_hora      text := to_char(now() at time zone 'America/Fortaleza', 'HH24:MI');
  v_quem      text;
begin
  if p_acao not in ('confirma', 'nao_confirma', 'outro_assunto', 'loja', 'logistica', 'texto') then
    raise exception 'Resposta desconhecida.' using errcode = 'check_violation';
  end if;
  select * into v_a from public.plt_avisos_entrega where id = p_aviso_id for update;
  if v_a.id is null then
    return jsonb_build_object('ignorado', 'sem_aviso');
  end if;
  if p_mensagem_id is not null
     and exists (select 1 from public.plt_avisos_entrega_eventos e where e.mensagem_entrada_id = p_mensagem_id) then
    return jsonb_build_object('repetido', true);
  end if;
  v_amostra := v_a.modo = 'amostra';
  -- atrasada: o dia já passou, ou nenhum pedido do aviso segue programado para o
  -- dia avisado sem ter sido entregue (já saiu, foi reprogramado ou entregue)
  v_atrasada := not v_amostra and (
    v_hoje > v_a.dia_entrega
    or not exists (select 1 from public.plt_programacoes pr
                     join public.plt_cards pc on pc.id = pr.card_id
                    where pr.card_id = any (v_a.card_ids) and pr.data_entrega = v_a.dia_entrega
                      and pc.entrega_evento_id is null));
  -- texto: o primeiro recebe o lembrete; depois dele, vai para a logística (uma vez).
  -- Revisão r1: o lembrete é para quem escreve EM VEZ de tocar — depois de um botão que
  -- fechou a conversa (confirmou, não confirmou, logística) ou do texto que já foi para a
  -- logística, texto digitado SÓ REGISTRA (nada automático, o selo não muda, a IA segue fora).
  v_resposta := case p_acao
                  when 'confirma' then 'confirmou'
                  when 'nao_confirma' then 'nao_confirmou'
                  when 'texto' then case
                                      when v_a.resposta in ('confirmou', 'nao_confirmou', 'logistica', 'texto_depois_lembrete')
                                        then 'so_registro'
                                      when v_a.lembrete_em is null then 'texto'
                                      else 'texto_depois_lembrete' end
                  else p_acao end;

  -- revisão r2: botão nosso tocado depois do fim do fluxo (ex.: "Confirmo" depois de
  -- "Falar com a loja") reabre o fluxo — senão a etiqueta reposta nunca mais sairia
  if v_a.fim_fluxo_em is not null and p_acao <> 'texto' and not v_atrasada then
    insert into public.plt_avisos_entrega_eventos (aviso_id, tipo, dados)
    values (v_a.id, 'fluxo_reaberto', jsonb_build_object('acao', p_acao));
  end if;

  insert into public.plt_avisos_entrega_eventos (aviso_id, tipo, mensagem_entrada_id, dados)
  values (v_a.id, 'resposta', p_mensagem_id,
          jsonb_strip_nulls(jsonb_build_object('acao', p_acao, 'resposta', v_resposta, 'texto', left(p_texto, 500),
                                               'atrasada', v_atrasada, 'amostra', v_amostra)));

  if not v_amostra and not v_atrasada then
    v_cliente := coalesce(nullif(btrim(v_a.cliente_nome), ''), 'Cliente');
    if p_acao = 'nao_confirma' then
      -- sai da rota pelo mesmo caminho do "tirar da rota" (só a linha dele; os
      -- outros mantêm a ordem salva; o entregador vê ao vivo pelo canal "rotas")
      foreach v_card in array v_a.card_ids loop
        delete from public.plt_programacoes pr
         using public.plt_cards pc
         where pr.card_id = v_card and pc.id = pr.card_id
           and pr.data_entrega = v_a.dia_entrega and pc.entrega_evento_id is null
        returning pr.* into v_prog;
        if v_prog.card_id is not null then
          v_removidos := v_removidos || (select p.numero from public.pedidos p
                                           join public.plt_cards pc on pc.pedido_id = p.id where pc.id = v_card);
          perform plt_privado.fn_rota_ordem_que_fica(v_prog.data_entrega, v_prog.caminhao_id, v_prog.rota::int, null);
          insert into public.plt_avisos_entrega_eventos (aviso_id, tipo, dados)
          values (v_a.id, 'tirado_da_rota', jsonb_build_object('card_id', v_card, 'caminhao_id', v_prog.caminhao_id,
                                                               'rota', v_prog.rota, 'data', v_prog.data_entrega));
          perform plt_privado.fn_avisar_publico(
            'cliente_aviso_entrega', 'remarcar_entrega', null, v_card,
            format('Cliente tirado da rota de %s: não confirmou', to_char(v_a.dia_entrega, 'DD/MM')),
            format('Pedido %s · %s · respondeu às %s. Entenda com ele o motivo.',
                   (select p.numero from public.pedidos p join public.plt_cards pc on pc.pedido_id = p.id where pc.id = v_card),
                   left(v_cliente, 60), v_hora));
        end if;
        v_prog := null;
      end loop;
    elsif p_acao = 'logistica' or v_resposta = 'texto_depois_lembrete' then
      v_quem := case when p_acao = 'logistica' then 'quer falar com a logística' else 'respondeu por mensagem' end;
      perform plt_privado.fn_avisar_publico(
        'cliente_aviso_entrega', 'remarcar_entrega', null, v_a.card_ids[1],
        format('Cliente %s (entrega de %s)', v_quem, to_char(v_a.dia_entrega, 'DD/MM')),
        format('Pedido %s · %s · %s às %s.', array_to_string(v_a.numeros, ', '), left(v_cliente, 60), v_quem, v_hora));
    end if;
  end if;

  -- Revisão r1: "Falar com a loja" ENCERRA o fluxo deste aviso — a conversa segue o
  -- atendimento normal da loja (a IA volta) e as mensagens seguintes não são mais do aviso
  if p_acao = 'loja' and not v_atrasada then
    insert into public.plt_avisos_entrega_eventos (aviso_id, tipo, dados)
    values (v_a.id, 'fim_do_fluxo', jsonb_build_object('porque', 'loja'));
  end if;

  return jsonb_build_object(
    'repetido', false, 'atrasada', v_atrasada, 'amostra', v_amostra, 'resposta', v_resposta,
    'removidos', to_jsonb(v_removidos),
    -- revisão r2: quem é dona da etiqueta AGORA (depois de reabrir) — o servidor decide por aqui
    'agente_off_posta', (select a.agente_off_posta from public.plt_avisos_entrega a where a.id = v_a.id),
    'agente_off_tirada_em', (select a.agente_off_tirada_em from public.plt_avisos_entrega a where a.id = v_a.id));
end;
$$;
revoke all on function public.plt_fn_aviso_entrega_responder(bigint, text, bigint, text) from public, anon, authenticated;
grant execute on function public.plt_fn_aviso_entrega_responder(bigint, text, bigint, text) to service_role;

-- ---------------------------------------------------------------- 10 · o único dado
do $remarcar$
declare
  v_n int;
begin
  perform set_config('plt.permissoes_motivo',
    'SESSAO-86: recebe com urgência e remarca o pedido que o cliente pediu para remarcar (autorizado pelo dono em 17/12/2026: "por enquanto deixe a permissao ativa apenas para joao lucas e guilherme e para mim sempre terá essa")', true);
  update public.plt_usuarios u
     set permissoes_extra = array(select distinct x from unnest(u.permissoes_extra || array['rotas.programacao.remarcar']) x order by x)
   where u.id in ('280ab52e-aa24-4def-8f93-dee7525ab35c',   -- João Lucas
                  'ac679f3b-c1c3-4be2-80be-fa8244a63fb4')   -- Guilherme
     and not ('rotas.programacao.remarcar' = any (u.permissoes_extra));
  get diagnostics v_n = row_count;
  raise notice 'SESSAO-86: % pessoa(s) ganharam a permissão de remarcar (as outras já tinham, ou não existem neste banco)', v_n;
  perform set_config('plt.permissoes_motivo', '', true);
end $remarcar$;
