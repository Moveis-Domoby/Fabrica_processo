-- SESSAO-87 · Configurações › Sistema › Integrações: tudo o que se liga e desliga
-- num lugar só (decisão do dono, 17/12 17:39).
--
-- UMA porta nova, SÓ DE LEITURA, que abre a tela numa requisição (Lei §2): devolve
-- de uma vez o estado de cada linha que a pessoa pode ver — e `null` nas outras.
-- Cada linha segue a permissão de VER de hoje (a da tela de onde a chave saiu):
--
--   tiny_estoque  configuracoes.estoque.gerir                    (era Configurações › Estoque)
--   reposicao     configuracoes.estoque.gerir                    (era Configurações › Estoque)
--   tiny_entrega  configuracoes.caminhoes.gerir | super.tiny     (era Configurações › Caminhões)
--   tiny_consulta super.tiny                                     (era Auditoria › Carga do Tiny)
--   tiny_acesso   super.tiny                                     (era API e integrações)
--   interleads    configuracoes.interleads.ver | .ligar          (era Configurações › Interleads)
--   vespera       configuracoes.mensagens_entrega.gerir          (era Mensagens de entrega)
--   chat          configuracoes.chat.gerir                       (era Configurações › Chat)
--   gravacao      configuracoes.chat.gerir                       (era Configurações › Chamadas)
--   outros        configuracoes.api.gerir                        (era API e integrações)
--   espaco        configuracoes.espaco.ver                       (era Espaço dos arquivos)
--
-- As portas de GRAVAR não mudam (cada chave chama a mesma de hoje, com as
-- conferências de hoje). O que é lista ou medida fica no clique, pelas portas de
-- hoje: os produtos parados do Tiny, os pedidos parados da entrega, as listas de
-- avisos para outros programas e de chaves, a medida do espaço. A conferência da
-- chave da Interleads passa pela Interleads: vai pela função de sempre, depois.
--
-- Nenhum dado muda; nenhuma tabela do modo espião é lida (a lista em
-- plt_privado.fn_espiao_tabelas); nenhuma permissão nova. Visitante não executa.

create or replace function public.plt_fn_integracoes_abrir()
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_cron           boolean := exists (select 1 from pg_extension where extname = 'pg_cron');
  v_estoque        boolean;
  v_super_tiny     boolean;
  v_reposicao      boolean;
  v_consulta       boolean;
  v_tiny_estoque   jsonb;
  v_tiny_entrega   jsonb;
  v_tiny_consulta  jsonb;
  v_tiny_acesso    jsonb;
  v_interleads     jsonb;
  v_vespera        jsonb;
  v_chat           jsonb;
  v_gravacao       jsonb;
  v_outros         jsonb;
begin
  if plt_privado.fn_usuario_atual() is null then
    raise exception 'Entre de novo na plataforma.' using errcode = 'insufficient_privilege';
  end if;

  v_estoque    := plt_privado.fn_pode('configuracoes.estoque.gerir');
  v_super_tiny := plt_privado.fn_pode('super.tiny');

  -- Tiny · o saldo do estoque: só os números (a lista dos parados fica no clique)
  if v_estoque then
    v_tiny_estoque := jsonb_build_object(
      'ligado_desde', plt_privado.fn_tiny_estoque_desde(),
      'na_fila', (select count(*) from public.plt_tiny_estoque_fila f where f.parado_em is null),
      'parados', (select count(*) from public.plt_tiny_estoque_fila f where f.parado_em is not null),
      'ultima_leitura_em', (select max(e.recebido_em) from public.eventos e
                             where e.tipo = 'estoque_fabrica' and e.payload ->> 'origem' = 'leitura'));
    -- o sistema faz sozinho · a reposição automática (a rotina no relógio do banco)
    if v_cron then
      select exists (select 1 from cron.job where jobname = 'plt-estoque-reposicao') into v_reposicao;
    end if;
  end if;

  -- Tiny · entregue vai ao Tiny: o estado e a contagem dos parados (a lista, no clique)
  if v_super_tiny or plt_privado.fn_pode('configuracoes.caminhoes.gerir') then
    v_tiny_entrega := jsonb_build_object(
      'ligado_desde', plt_privado.fn_tiny_entrega_desde(),
      'ultimo_ok_em', (select s.tiny_entrega_ok_em from public.plt_setores s where s.codigo = 'rotas' limit 1),
      'pausado', plt_privado.fn_tiny_pedido_pausado(),
      'esperando', (select count(*) from public.plt_tiny_pedido_fila f where f.parado_em is null),
      'parados', (select count(*) from public.plt_tiny_pedido_fila f where f.parado_em is not null));
  end if;

  -- Tiny · a consulta de hora em hora e o acesso da fábrica (só o dono)
  if v_super_tiny then
    if v_cron then
      select exists (select 1 from cron.job where jobname = 'plt-tiny-mudancas') into v_consulta;
    end if;
    v_tiny_consulta := jsonb_build_object(
      'ligada', v_consulta,
      'ultima', (select max(f.processado_em) from public.tiny_fila f
                  where f.status = 'ok'
                    and (f.conta, f.recurso, f.chave) in (
                          ('loja', 'contatos_pesquisa', 'mudancas:contatos_pesquisa'),
                          ('fabrica', 'contatos_pesquisa', 'mudancas:contatos_pesquisa'),
                          ('loja', 'v3_produtos_alterados', 'mudancas:v3_produtos_alterados'),
                          ('fabrica', 'v3_produtos_alterados', 'mudancas:v3_produtos_alterados'))));
    v_tiny_acesso := jsonb_build_object(
      'ligado', plt_privado.fn_tiny_api_nova_ligada('fabrica'),
      'renovado_em', (select a.updated_at from public.tiny_auth a where a.id = 2));
  end if;

  -- WhatsApp (Interleads) · as respostas dos clientes (o segredo nunca sai daqui)
  if plt_privado.fn_pode_alguma(array['configuracoes.interleads.ver', 'configuracoes.interleads.ligar']) then
    select jsonb_build_object(
             'respostas_ligadas', coalesce(i.segredo_webhook is not null and i.webhook_id is not null, false),
             'ligado_em', i.ligado_em)
      into v_interleads
      from (select 1) x
      left join public.plt_interleads_config i on i.id = 1;
  end if;

  -- WhatsApp · a situação da mensagem da véspera (a configuração dela, no clique)
  if plt_privado.fn_pode('configuracoes.mensagens_entrega.gerir') then
    select jsonb_build_object(
             'situacao', coalesce(c.situacao, 'desligada'),
             'respostas_ligadas', exists (select 1 from public.plt_interleads_config i
                                           where i.id = 1 and i.segredo_webhook is not null and i.webhook_id is not null))
      into v_vespera
      from (select 1) x
      left join public.plt_avisos_entrega_config c on c.id = 1;
  end if;

  -- Chat e chamadas · as três chaves, quem cria grupos e a gravação
  if plt_privado.fn_pode('configuracoes.chat.gerir') then
    v_chat := jsonb_build_object(
      'criar_grupos', coalesce((select k.criar_grupos from public.plt_chat_config k where k.id = 1), 'todos'),
      'recursos', plt_privado.fn_chat_recursos());
    select jsonb_build_object('email_padrao', g.email_padrao, 'dominio_empresa', g.dominio_empresa,
                              'permitir_externo', g.permitir_externo, 'atualizado_em', g.atualizado_em)
      into v_gravacao
      from public.plt_chat_gravacao_config g where g.id = 1;
  end if;

  -- Outros programas · só as contas (as listas, no clique)
  if plt_privado.fn_pode('configuracoes.api.gerir') then
    v_outros := jsonb_build_object(
      'avisos', (select count(*) from public.plt_webhooks),
      'avisos_ligados', (select count(*) from public.plt_webhooks w where w.ativo),
      'chaves_ativas', (select count(*) from public.plt_chaves_api c where c.revogada_em is null));
  end if;

  return jsonb_build_object(
    'tiny_estoque', v_tiny_estoque,
    'reposicao', case when v_estoque then jsonb_build_object('ligada', coalesce(v_reposicao, false)) end,
    'tiny_entrega', v_tiny_entrega,
    'tiny_consulta', v_tiny_consulta,
    'tiny_acesso', v_tiny_acesso,
    'interleads', v_interleads,
    'vespera', v_vespera,
    'chat', v_chat,
    'gravacao', case when v_chat is not null then coalesce(v_gravacao, '{}'::jsonb) end,
    'outros', v_outros,
    -- a medida do espaço é feita no clique (a porta de hoje)
    'espaco', case when plt_privado.fn_pode('configuracoes.espaco.ver') then '{}'::jsonb end);
end;
$$;

comment on function public.plt_fn_integracoes_abrir() is
  'SESSAO-87: Configurações › Integrações numa leitura — o estado de cada linha que a pessoa pode ver (null nas outras). Só lê.';

revoke all on function public.plt_fn_integracoes_abrir() from public, anon;
grant execute on function public.plt_fn_integracoes_abrir() to authenticated;
