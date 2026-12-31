-- ============================================================================
-- DOMOBY FÁBRICA · Supabase — esquema inicial (P15)
-- Projeto: NOVO, dedicado à fábrica (separado do painel de recompra da loja)
-- Rodar inteiro no SQL Editor do Supabase. Idempotente (create if not exists).
-- Data: 2026-08-17
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1 · CLIENTES
-- Identidade: cpf_cnpj quando existe; fallback nome+fone (resolvido na função).
-- ----------------------------------------------------------------------------
create table if not exists public.clientes (
  id             bigint generated always as identity primary key,
  cpf_cnpj       text,
  nome           text not null default '',
  fone           text,
  email          text,
  endereco       text,
  numero         text,          -- texto: preserva "1397", "S/N"
  complemento    text,
  bairro         text,
  cidade         text,
  uf             text,
  cep            text,          -- texto: o Tiny manda com e sem máscara
  rg             text,
  tiny_id_contato bigint,       -- dados.idContato do webhook (quando capturado)
  criado_em      timestamptz not null default now(),
  atualizado_em  timestamptz not null default now()
);

create unique index if not exists clientes_cpf_cnpj_uq
  on public.clientes (cpf_cnpj) where cpf_cnpj is not null and cpf_cnpj <> '';
create index if not exists clientes_fone_idx on public.clientes (fone);
create index if not exists clientes_nome_idx on public.clientes (nome);

-- ↪ Backfill histórico do Tiny (28/08/2026 — DDL completo em 22_backfill_tiny.sql,
--   nesta pasta): clientes ganhou o retorno.contato inteiro em `raw` (o celular
--   vive lá dentro — a view vendas_marketing do módulo Comercial depende dele).
--   Espelhado aqui em 15/09/2026 (SESSAO-19) porque este arquivo é o retrato da
--   integração que o harness de testes carrega.
alter table public.clientes add column if not exists raw jsonb;
alter table public.clientes add column if not exists tipo_pessoa text;
alter table public.clientes add column if not exists inscricao_estadual text;
alter table public.clientes add column if not exists fantasia text;

-- ----------------------------------------------------------------------------
-- 2 · PEDIDOS
-- Chave natural: numero (único por conta no Tiny). tiny_id fica NULL no
-- histórico do backfill (a planilha nunca guardou o id interno).
-- A coluna raw guarda o retorno.pedido INTEIRO da API — nada se perde.
-- ----------------------------------------------------------------------------
create table if not exists public.pedidos (
  id                 bigint generated always as identity primary key,
  tiny_id            bigint,
  numero             integer not null unique,
  cliente_id         bigint references public.clientes(id),
  situacao           text,               -- código v2: aberto, aprovado, ..., entregue
  data_pedido        date,
  data_prevista      date,
  total_produtos     numeric(12,2),      -- "VALOR TOTAL" da planilha (bruto)
  total_pedido       numeric(12,2),      -- "TOTAL"/"TOTAL 2" (líquido)
  valor_frete        numeric(12,2),
  forma_pagamento    text,
  meio_pagamento     text,
  forma_envio        text,
  qtd_parcelas       integer,
  parcelas           jsonb,
  marcadores         text[],
  obs                text,
  obs_interna        text,
  endereco_entrega   jsonb,              -- quase sempre vazio; jsonb evita 10 colunas mortas
  codigo_rastreamento text,
  url_rastreamento   text,
  vendedor           text,
  ecommerce          text,
  raw                jsonb,              -- retorno.pedido completo (fonte da verdade)
  origem             text not null default 'webhook',  -- webhook | backfill
  criado_em          timestamptz not null default now(),
  atualizado_em      timestamptz not null default now()
);

create unique index if not exists pedidos_tiny_id_uq
  on public.pedidos (tiny_id) where tiny_id is not null;
create index if not exists pedidos_situacao_idx    on public.pedidos (situacao);
create index if not exists pedidos_data_idx        on public.pedidos (data_pedido);
create index if not exists pedidos_cliente_idx     on public.pedidos (cliente_id);

-- ----------------------------------------------------------------------------
-- 3 · ITENS DO PEDIDO
-- Substitui as colunas concatenadas SKU / LISTA DE ITENS / QUANT. PRODUTOS /
-- RESUMO DOS ITENS / VALOR P/PRODUTO — sem corrupção de data, sem zero perdido.
-- ----------------------------------------------------------------------------
create table if not exists public.pedido_itens (
  pedido_id      bigint not null references public.pedidos(id) on delete cascade,
  seq            integer not null,
  id_produto     bigint,
  codigo         text,               -- SKU em texto: "061" continua "061"
  descricao      text,
  unidade        text,
  quantidade     numeric(10,2),
  valor_unitario numeric(12,2),
  primary key (pedido_id, seq)
);

create index if not exists pedido_itens_codigo_idx on public.pedido_itens (codigo);

-- ----------------------------------------------------------------------------
-- 4 · LOG DE EVENTOS
-- O histórico de execuções do n8n é podado em 7 dias; este log é permanente.
-- Barato, e já salvou o dia uma vez (incidente de 11/08: os pedidos perdidos
-- só existiam dentro das execuções com erro).
-- ----------------------------------------------------------------------------
create table if not exists public.eventos (
  id          bigint generated always as identity primary key,
  tipo        text,                  -- inclusao_pedido | atualizacao_pedido | backfill
  tiny_id     bigint,
  numero      integer,
  situacao    text,
  recebido_em timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 5 · RLS — tudo travado. Sem policy nenhuma: só a service_role (que ignora
-- RLS) acessa. A anon key não enxerga NADA. Se um dia existir um painel,
-- criam-se policies de leitura específicas.
-- ----------------------------------------------------------------------------
alter table public.clientes     enable row level security;
alter table public.pedidos      enable row level security;
alter table public.pedido_itens enable row level security;
alter table public.eventos      enable row level security;

-- ----------------------------------------------------------------------------
-- 6 · A FUNÇÃO DE UPSERT — o coração da integração
-- Uma chamada RPC = transação atômica: cliente + pedido + itens + log.
-- O n8n chama POST /rest/v1/rpc/fn_upsert_pedido com o retorno.pedido cru.
-- Idempotente: chamar duas vezes com o mesmo payload dá o mesmo resultado.
-- ----------------------------------------------------------------------------
create or replace function public.fn_upsert_pedido(
  p         jsonb,                 -- retorno.pedido da API v2, sem mexer
  p_tipo    text  default 'webhook',
  p_tiny_id bigint default null,   -- dados.id do webhook (id interno)
  p_origem  text  default 'webhook'
)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  v_cli        jsonb  := coalesce(p->'cliente', '{}'::jsonb);
  v_cpf        text   := nullif(trim(coalesce(v_cli->>'cpf_cnpj','')), '');
  v_nome       text   := trim(coalesce(v_cli->>'nome',''));
  v_fone       text   := nullif(trim(coalesce(v_cli->>'fone','')), '');
  v_numero     integer := nullif(trim(coalesce(p->>'numero','')), '')::integer;
  v_tiny_id    bigint := coalesce(p_tiny_id, nullif(trim(coalesce(p->>'id','')), '')::bigint);
  v_cliente_id bigint;
  v_pedido_id  bigint;
  v_item       jsonb;
  v_seq        integer := 0;

  -- helpers inline: número BR/US -> numeric; data dd/mm/yyyy -> date
  -- (o Tiny v2 manda decimais com ponto; o replace cobre vírgula por segurança)
begin
  if v_numero is null then
    raise exception 'payload sem numero de pedido';
  end if;

  -- ---------- CLIENTE: achar por cpf_cnpj, senão por nome+fone, senão criar --
  if v_cpf is not null then
    select id into v_cliente_id from clientes where cpf_cnpj = v_cpf;
  end if;
  if v_cliente_id is null and v_nome <> '' then
    select id into v_cliente_id from clientes
     where coalesce(cpf_cnpj,'') = '' and nome = v_nome
       and coalesce(fone,'') = coalesce(v_fone,'')
     limit 1;
  end if;

  if v_cliente_id is null then
    insert into clientes (cpf_cnpj, nome, fone, email, endereco, numero,
                          complemento, bairro, cidade, uf, cep, rg)
    values (v_cpf, v_nome, v_fone,
            nullif(trim(coalesce(v_cli->>'email','')),''),
            nullif(trim(coalesce(v_cli->>'endereco','')),''),
            nullif(trim(coalesce(v_cli->>'numero','')),''),
            nullif(trim(coalesce(v_cli->>'complemento','')),''),
            nullif(trim(coalesce(v_cli->>'bairro','')),''),
            nullif(trim(coalesce(v_cli->>'cidade','')),''),
            nullif(trim(coalesce(v_cli->>'uf','')),''),
            nullif(trim(coalesce(v_cli->>'cep','')),''),
            nullif(trim(coalesce(v_cli->>'rg','')),''))
    returning id into v_cliente_id;
  else
    update clientes set
      cpf_cnpj      = coalesce(v_cpf, cpf_cnpj),
      nome          = case when v_nome <> '' then v_nome else nome end,
      fone          = coalesce(v_fone, fone),
      email         = coalesce(nullif(trim(coalesce(v_cli->>'email','')),''), email),
      endereco      = coalesce(nullif(trim(coalesce(v_cli->>'endereco','')),''), endereco),
      numero        = coalesce(nullif(trim(coalesce(v_cli->>'numero','')),''), numero),
      complemento   = coalesce(nullif(trim(coalesce(v_cli->>'complemento','')),''), complemento),
      bairro        = coalesce(nullif(trim(coalesce(v_cli->>'bairro','')),''), bairro),
      cidade        = coalesce(nullif(trim(coalesce(v_cli->>'cidade','')),''), cidade),
      uf            = coalesce(nullif(trim(coalesce(v_cli->>'uf','')),''), uf),
      cep           = coalesce(nullif(trim(coalesce(v_cli->>'cep','')),''), cep),
      atualizado_em = now()
    where id = v_cliente_id;
  end if;

  -- ---------- PEDIDO: upsert por numero --------------------------------------
  insert into pedidos as pd (
    tiny_id, numero, cliente_id, situacao, data_pedido, data_prevista,
    total_produtos, total_pedido, valor_frete,
    forma_pagamento, meio_pagamento, forma_envio,
    qtd_parcelas, parcelas, marcadores, obs, obs_interna,
    endereco_entrega, codigo_rastreamento, url_rastreamento,
    vendedor, ecommerce, raw, origem)
  values (
    v_tiny_id, v_numero, v_cliente_id,
    nullif(trim(coalesce(p->>'situacao','')),''),
    to_date(nullif(trim(coalesce(p->>'data_pedido','')),''), 'DD/MM/YYYY'),
    to_date(nullif(trim(coalesce(p->>'data_prevista','')),''), 'DD/MM/YYYY'),
    nullif(replace(trim(coalesce(p->>'total_produtos','')), ',', '.'), '')::numeric,
    nullif(replace(trim(coalesce(p->>'total_pedido','')),   ',', '.'), '')::numeric,
    nullif(replace(trim(coalesce(p->>'valor_frete','')),    ',', '.'), '')::numeric,
    nullif(trim(coalesce(p->>'forma_pagamento','')),''),
    nullif(trim(coalesce(p->>'meio_pagamento','')),''),
    nullif(trim(coalesce(p->>'forma_envio','')),''),
    coalesce(jsonb_array_length(coalesce(p->'parcelas','[]'::jsonb)), 0),
    p->'parcelas',
    (select coalesce(array_agg(coalesce(m->'marcador'->>'descricao', m->>'descricao')), '{}')
       from jsonb_array_elements(coalesce(p->'marcadores','[]'::jsonb)) m),
    nullif(trim(coalesce(p->>'obs','')),''),
    nullif(trim(coalesce(p->>'obs_interna','')),''),
    p->'endereco_entrega',
    nullif(trim(coalesce(p->>'codigo_rastreamento','')),''),
    nullif(trim(coalesce(p->>'url_rastreamento','')),''),
    nullif(trim(coalesce(p->>'nome_vendedor','')),''),
    nullif(trim(coalesce(p->>'nome_ecommerce','')),''),
    p, p_origem)
  on conflict (numero) do update set
    tiny_id            = coalesce(excluded.tiny_id, pd.tiny_id),
    cliente_id         = coalesce(excluded.cliente_id, pd.cliente_id),
    situacao           = coalesce(excluded.situacao, pd.situacao),
    data_pedido        = coalesce(excluded.data_pedido, pd.data_pedido),
    data_prevista      = coalesce(excluded.data_prevista, pd.data_prevista),
    total_produtos     = coalesce(excluded.total_produtos, pd.total_produtos),
    total_pedido       = coalesce(excluded.total_pedido, pd.total_pedido),
    valor_frete        = coalesce(excluded.valor_frete, pd.valor_frete),
    forma_pagamento    = coalesce(excluded.forma_pagamento, pd.forma_pagamento),
    meio_pagamento     = coalesce(excluded.meio_pagamento, pd.meio_pagamento),
    forma_envio        = coalesce(excluded.forma_envio, pd.forma_envio),
    qtd_parcelas       = excluded.qtd_parcelas,
    parcelas           = coalesce(excluded.parcelas, pd.parcelas),
    marcadores         = excluded.marcadores,
    obs                = coalesce(excluded.obs, pd.obs),
    obs_interna        = coalesce(excluded.obs_interna, pd.obs_interna),
    endereco_entrega   = coalesce(excluded.endereco_entrega, pd.endereco_entrega),
    codigo_rastreamento = coalesce(excluded.codigo_rastreamento, pd.codigo_rastreamento),
    url_rastreamento   = coalesce(excluded.url_rastreamento, pd.url_rastreamento),
    vendedor           = coalesce(excluded.vendedor, pd.vendedor),
    ecommerce          = coalesce(excluded.ecommerce, pd.ecommerce),
    raw                = coalesce(excluded.raw, pd.raw),
    atualizado_em      = now()
  returning pd.id into v_pedido_id;

  -- ---------- ITENS: substituição total (o payload sempre traz todos) --------
  delete from pedido_itens where pedido_id = v_pedido_id;
  for v_item in
    select coalesce(x->'item', x) from jsonb_array_elements(
      case jsonb_typeof(coalesce(p->'itens','[]'::jsonb))
        when 'array' then coalesce(p->'itens','[]'::jsonb)
        else jsonb_build_array(p->'itens')     -- o Tiny devolve objeto quando é 1 só
      end) x
  loop
    v_seq := v_seq + 1;
    insert into pedido_itens (pedido_id, seq, id_produto, codigo, descricao,
                              unidade, quantidade, valor_unitario)
    values (
      v_pedido_id, v_seq,
      nullif(trim(coalesce(v_item->>'id_produto','')),'')::bigint,
      nullif(trim(coalesce(v_item->>'codigo','')),''),
      nullif(trim(coalesce(v_item->>'descricao','')),''),
      nullif(trim(coalesce(v_item->>'unidade','')),''),
      nullif(replace(trim(coalesce(v_item->>'quantidade','')),     ',', '.'), '')::numeric,
      nullif(replace(trim(coalesce(v_item->>'valor_unitario','')), ',', '.'), '')::numeric);
  end loop;

  -- ---------- LOG -------------------------------------------------------------
  insert into eventos (tipo, tiny_id, numero, situacao)
  values (p_tipo, v_tiny_id, v_numero, nullif(trim(coalesce(p->>'situacao','')),''));

  return v_pedido_id;
end;
$$;

-- Só a service_role pode chamar a função (o n8n usa a service key)
revoke execute on function public.fn_upsert_pedido(jsonb, text, bigint, text) from public, anon, authenticated;

-- ----------------------------------------------------------------------------
-- 7 · GREENPALLETS — controle do polling (adicionado em 17/08/2026)
-- A conta Tiny da GreenPallets (parceira, plano Crescer) não tem webhook;
-- um workflow agendado do n8n consulta os pedidos dela de hora em hora e usa
-- esta tabela para nunca criar card duplicado na PCP.
-- Padrão "claim-first": a linha é inserida ANTES de criar os cards (insert com
-- ignore-duplicates funciona como trava). Para reprocessar um pedido de
-- propósito: apagar a linha dele aqui e esperar o próximo ciclo.
-- ----------------------------------------------------------------------------
create table if not exists public.gp_pcp_processados (
  tiny_id       bigint primary key,   -- id interno do pedido na conta GreenPallets
  numero        integer not null,
  processado_em timestamptz not null default now()
);
alter table public.gp_pcp_processados enable row level security;

-- ============================================================================
-- CONFERÊNCIAS ÚTEIS (rodar quando quiser)
-- ============================================================================
-- Total de pedidos e clientes:
--   select (select count(*) from pedidos) pedidos, (select count(*) from clientes) clientes;
-- Últimos eventos:
--   select * from eventos order by id desc limit 20;
-- Pedido completo com itens:
--   select p.numero, p.situacao, c.nome, i.codigo, i.descricao, i.quantidade
--     from pedidos p left join clientes c on c.id = p.cliente_id
--     left join pedido_itens i on i.pedido_id = p.id
--    where p.numero = 13093 order by i.seq;


-- ============================================================================
-- 8 · PLATAFORMA DE PRODUÇÃO (prefixo plt_) — aplicada em 2026-08-26
-- ============================================================================
--
-- O DDL executável da plataforma NÃO é duplicado aqui. Ele vive, versionado e
-- testado, no repositório:
--
--     supabase/migrations/*.sql        (10 migrations, ordem alfabética)
--     supabase/testes/testar-migrations.mjs   (npm run test:banco)
--     docs/modelo-de-dados.md          (o modelo explicado em português)
--
-- Duplicar o mesmo SQL em dois lugares cria uma segunda fonte de verdade que
-- envelhece sozinha — é exatamente o M-04 ("um dono por dado") da memória de
-- aprendizado. Este bloco existe para o INVENTÁRIO: quem lê este arquivo
-- precisa saber o que mais existe no banco e onde achar a definição.
--
-- Aplicado no projeto axnzldwgwsmepukdiljx (org Tech) em 2026-08-26, com as
-- tabelas da integração conferidas antes e depois: impressão digital de
-- estrutura idêntica (9a61b60d8f5b306ea40acc1704234ea0) e contagens intactas
-- (clientes 119 · pedidos 118 · pedido_itens 191 · eventos 448 · gp 1).
--
-- TABELAS (9)
--   plt_usuarios            pessoas; auth_user_id opcional (operador de tablet
--                           pode não ter login) · pin_hash guarda HASH
--   plt_usuario_setores     vínculo pessoa ↔ setor, com lider_do_setor
--   plt_setores             setores; papel_no_fluxo = entrada|producao|terminal
--                           (índice único garante UMA entrada — D-13)
--   plt_etapas              etapas internas de cada setor; SEM SEED (D-14)
--                           eh_fila marca onde o card espera sem dono
--   plt_cards               cards pedido/unidade (D-01). FK para pedidos(id).
--                           ⚠️ SEM FK para pedido_itens — ver aviso abaixo
--   plt_eventos             APPEND-ONLY (RNF-05). Tabela-mãe do tempo
--   plt_notificacoes        avisos a líder/admin (D-09 / Q-18)
--   plt_tarefas             afazeres e delegação (RF-40 a RF-43)
--   plt_visualizacoes       painéis salvos (RF-33)
--
-- VISÕES (3) — tudo derivado de evento, nada guardado
--   plt_vw_permanencias         tempo por etapa; eh_fila separa o que é do SETOR
--   plt_vw_execucoes            do iniciar ao finalizar; o tempo que tem dono
--   plt_vw_qualidade_transicoes dupla atestação da D-09, divergência calculada
--   (as três com security_invoker = on, para respeitarem o RLS de quem lê)
--
-- SCHEMA plt_privado — 7 funções, FORA da API REST de propósito
--   fn_marcar_atualizacao · fn_evento_imutavel · fn_projetar_posicao
--   fn_usuario_atual · fn_eh_admin · fn_setores_do_usuario · fn_eh_lider_de
--   Motivo: o Supabase publica o schema public inteiro como API; função criada
--   lá vira endpoint /rest/v1/rpc sem ninguém pedir (apontado pelos advisors).
--
-- 21 POLÍTICAS DE RLS — operador vê os setores dele, líder vê o setor completo,
-- admin vê tudo. plt_eventos NÃO tem política de UPDATE nem de DELETE.
--
-- ⚠️⚠️ AVISO QUE VALE OURO ⚠️⚠️
-- plt_cards NÃO tem foreign key para pedido_itens, e isso é decisão, não
-- esquecimento: fn_upsert_pedido faz "delete from pedido_itens where
-- pedido_id = ..." e regrava tudo a CADA atualização de pedido vinda do Tiny.
-- Uma FK apontando para lá faria toda atualização de pedido FALHAR em
-- produção. O item é guardado como snapshot (item_seq, item_codigo,
-- item_descricao). NÃO "conserte" isso.
--
-- ⚠️ O append-only de plt_eventos é garantido por TRIGGER, não por RLS —
-- porque a service_role (a chave que o n8n usa) ignora RLS.
--
-- ---------------------------------------------------------------------------
-- ↪️ SESSAO-03 (aplicada em 2026-08-26) — IDENTIDADE E ACESSO (D-21)
--
-- Migration 11: supabase/migrations/20260826140000_plt_identidade.sql
-- Integração conferida antes e depois: impressão digital idêntica
-- (49028cbaab8330fe2d0678d97fe19599) e contagens intactas
-- (clientes 133 · pedidos 133 · pedido_itens 218 · eventos 535 · gp 1).
--
-- plt_usuarios GANHOU (tudo na mesma tabela, pedido do dono):
--   cpf              obrigatório, só dígitos; SELECT REVOGADO da API (dado pessoal)
--   usuario          nome de usuário de login (entra com ele OU com o e-mail)
--   matricula        MDM-XXX-NNN, gerada por trigger (fn_gerar_matricula +
--                    sequence plt_privado.matricula_seq) — nunca digitada
--   senha_padrao     true até a pessoa trocar a senha de criação (troca
--                    obrigatória no 1º login)
--   convite_token    token do link de convite (WhatsApp); SELECT REVOGADO
--   convite_usado_em quando o 1º acesso se completou
--
-- Escrita de plt_usuarios pelo navegador: SÓ update(nome, telefone).
-- Criar/excluir usuário, papel, PIN, senha → Edge Function `autenticacao`
-- (service_role), a única porta do servidor para identidade.
--
-- EDGE FUNCTION `autenticacao` (a 1ª do projeto): entrar · criar-usuario ·
-- convite-info · trocar-senha · pin-definir · pin-verificar. Código em
-- supabase/functions/autenticacao/index.ts. Segredo PLT_SENHA_PADRAO
-- obrigatório (Edge Functions → Secrets). PIN: PBKDF2-SHA256 em pin_hash.
--
-- ---------------------------------------------------------------------------
-- ↪️ SESSAO-04 (aplicada em 2026-08-27) — LEITURA DE PEDIDOS PARA O KANBAN
--
-- Migration 13: supabase/migrations/20260827120000_plt_leitura_pedidos_kanban.sql
-- Integração conferida antes e depois: impressão digital idêntica
-- (9a61b60d8f5b306ea40acc1704234ea0) e contagens intactas
-- (clientes 133 · pedidos 133 · pedido_itens 218 · eventos 535 · gp 1).
--
-- FUNÇÕES em public — endpoints /rest/v1/rpc DE PROPÓSITO (a porta de leitura
-- do kanban; os advisors emitem WARN de "security definer executável por
-- authenticated" para as quatro, e isso é o desenho intencional):
--   plt_fn_pedidos_kanban        resumo de pedidos (número, cliente_nome, datas,
--                                situação, itens/unidades, tem_card,
--                                unidades_liberadas) — paginado, máx. 100
--   plt_fn_pedido_itens_kanban   itens de UM pedido em unidades (k/n POR ITEM,
--                                como o n8n: quantidade arredondada, <1 não vira card)
--   plt_fn_expedicao_kanban      reagrupamento por pedido (D-01/D-13)
--   plt_fn_pedido_unidades       onde está cada unidade de um pedido
--
-- Salvaguardas (lição E-11): security definer + set search_path fixo · execute
-- REVOGADO de public/anon, grant só authenticated · gate DENTRO da função
-- (fn_usuario_atual() para as duas primeiras; fn_pode_ver_expedicao() — admin,
-- entrada ou terminal — para as duas últimas) · NENHUM dado pessoal/financeiro
-- do cliente sai por elas (sem endereço, CPF/CNPJ, fone, e-mail, valores, raw).
--
-- SCHEMA plt_privado ganhou: fn_pode_ver_expedicao() (maquinaria, fora da API).
-- As tabelas da integração continuam SEM policy — o navegador não as lê direto.


-- ============================================================================
-- 9 · PRODUTOS DO TINY DA FÁBRICA (migration 23) — APLICADA em 2026-09-21
-- ============================================================================
-- =============================================================================
-- DOMOBY · Tiny da FÁBRICA → catálogo de produtos  (migration 23)
-- Data: 21/09/2026 · Autor: Cowork · revisada no mesmo dia (enxuta, regra do dono:
-- antes de criar tabela, ver se uma existente pode ser remodelada)
--
-- Inventário conferido ao vivo em 21/09 (36 tabelas em public):
--   • NÃO existe catálogo de produtos. `pedido_itens` é linha de pedido (o que
--     foi vendido), não cadastro — misturar os dois quebraria o fn_upsert_pedido,
--     que apaga e regrava itens. → 1 tabela nova é inevitável: `produtos`.
--   • JÁ existe o log permanente do que chega do Tiny: `eventos`. O webhook de
--     "lançamentos de estoque" cabe nele → REMODELADA com 1 coluna (`payload`),
--     em vez de criar tabela de captura. Nenhuma função/view depende das colunas
--     atuais além do fn_upsert_pedido, que não é tocado (coluna nova é nullable).
--
-- Resultado: 1 tabela nova · 1 coluna nova · 1 função nova.
-- Conta: FábricaDomoby · CNPJ 27.556.613/0001-66. Chave = id interno do Tiny;
-- SKU pode faltar ou repetir (a loja reusa SKU em personalizado).
-- =============================================================================


-- -----------------------------------------------------------------------------
-- 1 · PRODUTOS — o catálogo (fonte: Tiny da fábrica; "o estoque é um só")
-- Só as colunas que alguém vai filtrar/mostrar. O resto do cadastro fica em `raw`.
-- -----------------------------------------------------------------------------
create table if not exists public.produtos (
  tiny_id         bigint primary key,            -- id interno no Tiny da fábrica
  codigo          text,                           -- SKU (nulo/repetido permitido)
  descricao       text not null default '',
  classe          text,                           -- F fabricado · M matéria-prima · S simples · K kit · V com variação
  tipo_variacao   text,                           -- N normal · P pai · V filho
  id_produto_pai  bigint,                         -- quando tipo_variacao = 'V'
  unidade         text,                           -- JÁ normalizada: un, pc, m, m2, cx, kg, l, par, rolo, chapa, min
  estoque_minimo  numeric(14,4),
  estoque_maximo  numeric(14,4),
  situacao        text,                           -- A ativo · I inativo
  raw             jsonb,                          -- retorno.produto inteiro (preço, NCM, GTIN, variações, kit…)
  criado_em       timestamptz not null default now(),
  atualizado_em   timestamptz not null default now()
);

create index if not exists produtos_codigo_idx on public.produtos (codigo);

comment on table public.produtos is
  'Catálogo de produtos da Domoby, espelho do Tiny da FÁBRICA (todas as classes). Escrito só pelo n8n via fn_upsert_produto.';


-- -----------------------------------------------------------------------------
-- 2 · EVENTOS — remodelada: passa a guardar o corpo cru quando for útil
-- tipos novos: 'produto_fabrica' (cada upsert de produto) ·
--              'estoque_fabrica' (webhook de lançamento de estoque, payload cru)
-- -----------------------------------------------------------------------------
alter table public.eventos add column if not exists payload jsonb;

comment on column public.eventos.payload is
  'Corpo cru recebido, quando o formato não é documentado (ex.: webhook de estoque do Tiny da fábrica). Nulo nos eventos de pedido.';


-- -----------------------------------------------------------------------------
-- 3 · A PORTA DO n8n
-- POST {URL}/rest/v1/rpc/fn_upsert_produto   body {"p": <retorno.produto>}
-- Idempotente. Registra 1 linha em `eventos` (tipo 'produto_fabrica').
-- -----------------------------------------------------------------------------
create or replace function public.fn_upsert_produto(p jsonb)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id  bigint := nullif(trim(coalesce(p->>'id','')), '')::bigint;
  v_un  text   := lower(trim(coalesce(p->>'unidade','')));
  v_num text;
begin
  if v_id is null then
    raise exception 'payload de produto sem id';
  end if;

  -- unidade: o cadastro real tem Und/Unidad/un, Pç/pç, M²/M2, Caixa/"Caixa "…
  v_un := case
    when v_un = ''                                               then null
    when v_un in ('un','und','unid','unidad','unidade','uni')    then 'un'
    when v_un in ('pç','pc','pç.','pc.','peca','peça','pcs')     then 'pc'
    when v_un in ('m²','m2','mt2')                               then 'm2'
    when v_un in ('m','mt','metro','metros','mts')               then 'm'
    when v_un in ('cx','caixa','caixas')                         then 'cx'
    when v_un in ('kg','quilog','quilo','quilograma')            then 'kg'
    when v_un in ('l','lt','litro','litros')                     then 'l'
    when v_un in ('par','pares','pr')                            then 'par'
    when v_un in ('rolo','rl')                                   then 'rolo'
    when v_un in ('chapa','ch')                                  then 'chapa'
    when v_un in ('min','minuto','minutos')                      then 'min'
    else v_un
  end;

  insert into produtos as t (
    tiny_id, codigo, descricao, classe, tipo_variacao, id_produto_pai,
    unidade, estoque_minimo, estoque_maximo, situacao, raw
  ) values (
    v_id,
    nullif(trim(coalesce(p->>'codigo','')), ''),
    trim(coalesce(p->>'nome','')),
    nullif(upper(trim(coalesce(p->>'classe_produto',''))), ''),
    nullif(upper(trim(coalesce(p->>'tipoVariacao',''))), ''),
    nullif(nullif(trim(coalesce(p->>'idProdutoPai','')), ''), '0')::bigint,
    v_un,
    nullif(replace(trim(coalesce(p->>'estoque_minimo','')), ',', '.'), '')::numeric,
    nullif(replace(trim(coalesce(p->>'estoque_maximo','')), ',', '.'), '')::numeric,
    nullif(upper(trim(coalesce(p->>'situacao',''))), ''),
    p
  )
  on conflict (tiny_id) do update set
    codigo         = excluded.codigo,
    descricao      = excluded.descricao,
    classe         = excluded.classe,
    tipo_variacao  = excluded.tipo_variacao,
    id_produto_pai = excluded.id_produto_pai,
    unidade        = excluded.unidade,
    estoque_minimo = excluded.estoque_minimo,
    estoque_maximo = excluded.estoque_maximo,
    situacao       = excluded.situacao,
    raw            = excluded.raw,
    atualizado_em  = now()
  where t.raw is distinct from excluded.raw;   -- varredura diária não "mexe" no que não mudou

  if found then
    insert into eventos (tipo, tiny_id, situacao) values ('produto_fabrica', v_id, nullif(upper(trim(coalesce(p->>'situacao',''))), ''));
  end if;

  return v_id;
end;
$$;


-- -----------------------------------------------------------------------------
-- 4 · RLS — travado como as demais tabelas da integração (só service_role)
-- -----------------------------------------------------------------------------
alter table public.produtos enable row level security;
revoke all on public.produtos from anon, authenticated;
revoke execute on function public.fn_upsert_produto(jsonb) from public, anon, authenticated;
grant  execute on function public.fn_upsert_produto(jsonb) to service_role;


-- ============================================================================
-- 10 · CARGA HISTÓRICA DO TINY (migration 22 do Cowork, 28/08/2026) — ESPELHO
--      DO BANCO VIVO, conferido em 01/10/2026 (SESSAO-29) com pg_get_functiondef
-- ============================================================================
-- A fila (`tiny_fila`), as notas e as contas a receber nasceram direto no banco
-- (arquivo `22_backfill_tiny.sql`, nesta pasta) e as funções seguiram mudando
-- lá — a `fn_backfill_falha` ganhou `p_terminal`, a nota fiscal passou a casar
-- pelo `id_venda` e a conta a receber pela `fn_backfill_conta_mapear`. Nada
-- disso estava neste retrato (pendência do E-27). Abaixo, o que está VIVO em
-- produção ANTES da migration da SESSAO-29 — a migration 49 da plataforma
-- (`20261001120000_plt_tiny_pente_fino.sql`) recria `fn_upsert_pedido` e
-- `fn_backfill_aplicar` por cima disto (o pente-fino diário).
-- ----------------------------------------------------------------------------
create table if not exists public.tiny_fila (
  id            bigint generated always as identity primary key,
  recurso       text     not null,
  chave         text     not null,
  referencia    text,
  params        jsonb    not null default '{}',
  prioridade    smallint not null default 5,
  status        text     not null default 'pendente',
  tentativas    smallint not null default 0,
  erro          text,
  criado_em     timestamptz not null default now(),
  reservado_em  timestamptz,
  processado_em timestamptz,
  constraint tiny_fila_recurso_ck check (recurso in (
    'pedidos_pesquisa','pedido','contatos_pesquisa','contato',
    'nf_pesquisa','nota_fiscal','cr_pesquisa','conta_receber')),
  constraint tiny_fila_status_ck check (status in
    ('pendente','processando','ok','erro','vazio')),
  constraint tiny_fila_chave_uq unique (recurso, chave)
);
create index if not exists tiny_fila_trabalho_idx
  on public.tiny_fila (prioridade, id) where status = 'pendente';
create index if not exists tiny_fila_status_idx on public.tiny_fila (status);
alter table public.tiny_fila enable row level security;

create table if not exists public.notas_fiscais (
  id             bigint generated always as identity primary key,
  tiny_id        bigint unique,
  tipo_nota      text,
  serie          text,
  numero         text,
  chave_acesso   text,
  data_emissao   date,
  data_saida     date,
  situacao       text,
  descricao_situacao text,
  valor_nota     numeric(14,2),
  valor_frete    numeric(14,2),
  valor_desconto numeric(14,2),
  numero_pedido  integer,
  pedido_id      bigint references public.pedidos(id)  on delete set null,
  cliente_id     bigint references public.clientes(id) on delete set null,
  raw            jsonb,
  criado_em      timestamptz not null default now(),
  atualizado_em  timestamptz not null default now()
);
create index if not exists notas_fiscais_pedido_idx  on public.notas_fiscais (numero_pedido);
create index if not exists notas_fiscais_data_idx    on public.notas_fiscais (data_emissao);
create index if not exists notas_fiscais_chave_idx   on public.notas_fiscais (chave_acesso);
alter table public.notas_fiscais enable row level security;

create table if not exists public.contas_receber (
  id                bigint generated always as identity primary key,
  tiny_id           bigint unique,
  numero_documento  text,
  numero_pedido     integer,
  pedido_id         bigint references public.pedidos(id)  on delete set null,
  cliente_id        bigint references public.clientes(id) on delete set null,
  historico         text,
  categoria         text,
  data_emissao      date,
  data_vencimento   date,
  data_liquidacao   date,
  valor             numeric(14,2),
  saldo             numeric(14,2),
  situacao          text,
  forma_recebimento text,
  meio_recebimento  text,
  raw               jsonb,
  criado_em         timestamptz not null default now(),
  atualizado_em     timestamptz not null default now()
);
create index if not exists contas_receber_pedido_idx   on public.contas_receber (numero_pedido);
create index if not exists contas_receber_venc_idx     on public.contas_receber (data_vencimento);
create index if not exists contas_receber_situacao_idx on public.contas_receber (situacao);
alter table public.contas_receber enable row level security;

-- O número do pedido e da NF dentro do histórico da conta (vivo; execute público
-- como em produção — função pura, sem acesso a dado).
create or replace function public.fn_backfill_conta_mapear(p_payload jsonb)
 returns jsonb
 language sql
 immutable
 set search_path to 'public', 'pg_temp'
as $function$
  select jsonb_build_object(
    'numero_pedido', nullif(substring(coalesce(p_payload->>'historico','')
                      from 'pedido de venda n[^0-9]*([0-9]+)'), ''),
    'numero_nf',     nullif(substring(coalesce(p_payload->>'historico','')
                      from '[Nn][Ff] n[^0-9]*([0-9]+)'), '')
  );
$function$;

create or replace function public.fn_fila_proximos(p_limite integer default 30)
 returns table(id bigint, recurso text, chave text, referencia text, params jsonb)
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
begin
  update public.tiny_fila f
     set status = 'pendente', reservado_em = null
   where f.status = 'processando'
     and f.reservado_em < now() - interval '15 minutes';

  return query
  with proximos as (
    select f.id
      from public.tiny_fila f
     where f.status = 'pendente' and f.tentativas < 4
     order by f.prioridade, f.id
     limit greatest(coalesce(p_limite, 30), 0)
       for update skip locked
  )
  update public.tiny_fila f
     set status = 'processando', reservado_em = now()
    from proximos x
   where f.id = x.id
  returning f.id, f.recurso, f.chave, f.referencia, f.params;
end;
$function$;

drop function if exists public.fn_backfill_falha(bigint, text);
create or replace function public.fn_backfill_falha(p_fila_id bigint, p_erro text, p_terminal boolean default false)
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare v_tentativas smallint;
begin
  update public.tiny_fila
     set tentativas = tentativas + 1,
         erro = left(coalesce(p_erro, 'erro sem descricao'), 500),
         status = case when p_terminal then 'vazio'
                       when tentativas + 1 >= 4 then 'erro'
                       else 'pendente' end,
         reservado_em = null,
         processado_em = now()
   where id = p_fila_id
  returning tentativas into v_tentativas;
  return jsonb_build_object('tentativas', v_tentativas);
end;
$function$;

-- A versão VIVA até a SESSAO-29 (a migration 49 a recria com o pente-fino).
create or replace function public.fn_backfill_aplicar(p_fila_id bigint, p_recurso text, p_payload jsonb)
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare
  v_n          integer := 0;
  v_cliente_id bigint;
  v_pedido_id  bigint;
  v_num_pedido integer;
  v_cpf        text;
  v_tiny_id    bigint;
  v_venda      bigint;
  v_cli        jsonb;
  v_nome       text;
  v_fone       text;
begin
  if p_recurso like '%\_pesquisa' then
    insert into public.tiny_fila (recurso, chave, referencia, prioridade, params)
    select x->>'recurso', x->>'chave', nullif(x->>'referencia',''),
           coalesce((x->>'prioridade')::smallint, 5),
           coalesce(x->'params', '{}'::jsonb)
      from jsonb_array_elements(coalesce(p_payload, '[]'::jsonb)) x
     where nullif(x->>'chave','') is not null
    on conflict (recurso, chave) do nothing;
    get diagnostics v_n = row_count;
    update public.tiny_fila set status='ok', processado_em=now(), erro=null where id=p_fila_id;
    return jsonb_build_object('enfileirados', v_n);
  end if;

  if p_recurso = 'pedido' then
    v_pedido_id := public.fn_upsert_pedido(
      p_payload, 'backfill',
      nullif(trim(coalesce(p_payload->>'id','')),'')::bigint, 'backfill');

  elsif p_recurso = 'contato' then
    v_cpf     := nullif(trim(coalesce(p_payload->>'cpf_cnpj','')), '');
    v_tiny_id := nullif(trim(coalesce(p_payload->>'id','')), '')::bigint;
    if v_cpf is not null then
      select c.id into v_cliente_id from public.clientes c where c.cpf_cnpj = v_cpf;
    end if;
    if v_cliente_id is null and v_tiny_id is not null then
      select c.id into v_cliente_id from public.clientes c where c.tiny_id_contato = v_tiny_id limit 1;
    end if;
    if v_cliente_id is null then
      select c.id into v_cliente_id from public.clientes c
       where coalesce(c.cpf_cnpj,'')='' and c.nome = trim(coalesce(p_payload->>'nome',''))
         and coalesce(c.fone,'') = coalesce(nullif(trim(coalesce(p_payload->>'fone','')),''),'') limit 1;
    end if;
    if v_cliente_id is null then
      insert into public.clientes
        (cpf_cnpj, nome, fone, email, endereco, numero, complemento, bairro, cidade, uf,
         cep, rg, tiny_id_contato, tipo_pessoa, inscricao_estadual, fantasia, raw)
      values (v_cpf, trim(coalesce(p_payload->>'nome','')),
         nullif(trim(coalesce(p_payload->>'fone','')),''),
         nullif(trim(coalesce(p_payload->>'email','')),''),
         nullif(trim(coalesce(p_payload->>'endereco','')),''),
         nullif(trim(coalesce(p_payload->>'numero','')),''),
         nullif(trim(coalesce(p_payload->>'complemento','')),''),
         nullif(trim(coalesce(p_payload->>'bairro','')),''),
         nullif(trim(coalesce(p_payload->>'cidade','')),''),
         nullif(trim(coalesce(p_payload->>'uf','')),''),
         nullif(trim(coalesce(p_payload->>'cep','')),''),
         nullif(trim(coalesce(p_payload->>'rg','')),''),
         v_tiny_id,
         nullif(trim(coalesce(p_payload->>'tipo_pessoa','')),''),
         nullif(trim(coalesce(p_payload->>'ie','')),''),
         nullif(trim(coalesce(p_payload->>'fantasia','')),''),
         p_payload)
      returning id into v_cliente_id;
    else
      update public.clientes c set
        cpf_cnpj = coalesce(v_cpf, c.cpf_cnpj),
        nome = case when trim(coalesce(p_payload->>'nome',''))<>'' then trim(p_payload->>'nome') else c.nome end,
        fone = coalesce(nullif(trim(coalesce(p_payload->>'fone','')),''), c.fone),
        email = coalesce(nullif(trim(coalesce(p_payload->>'email','')),''), c.email),
        endereco = coalesce(nullif(trim(coalesce(p_payload->>'endereco','')),''), c.endereco),
        numero = coalesce(nullif(trim(coalesce(p_payload->>'numero','')),''), c.numero),
        complemento = coalesce(nullif(trim(coalesce(p_payload->>'complemento','')),''), c.complemento),
        bairro = coalesce(nullif(trim(coalesce(p_payload->>'bairro','')),''), c.bairro),
        cidade = coalesce(nullif(trim(coalesce(p_payload->>'cidade','')),''), c.cidade),
        uf = coalesce(nullif(trim(coalesce(p_payload->>'uf','')),''), c.uf),
        cep = coalesce(nullif(trim(coalesce(p_payload->>'cep','')),''), c.cep),
        rg = coalesce(nullif(trim(coalesce(p_payload->>'rg','')),''), c.rg),
        tiny_id_contato = coalesce(v_tiny_id, c.tiny_id_contato),
        tipo_pessoa = coalesce(nullif(trim(coalesce(p_payload->>'tipo_pessoa','')),''), c.tipo_pessoa),
        inscricao_estadual = coalesce(nullif(trim(coalesce(p_payload->>'ie','')),''), c.inscricao_estadual),
        fantasia = coalesce(nullif(trim(coalesce(p_payload->>'fantasia','')),''), c.fantasia),
        raw = p_payload, atualizado_em = now()
      where c.id = v_cliente_id;
    end if;

  elsif p_recurso = 'nota_fiscal' then
    v_venda := nullif(trim(coalesce(p_payload->>'id_venda','')),'')::bigint;
    if v_venda is not null then
      select p.id, p.numero into v_pedido_id, v_num_pedido from public.pedidos p where p.tiny_id = v_venda;
    end if;
    if v_pedido_id is null then
      v_num_pedido := nullif(regexp_replace(
        coalesce(p_payload->>'numero_pedido', p_payload->>'numero_ordem_compra',''), '\D','','g'),'')::integer;
      select p.id into v_pedido_id from public.pedidos p where p.numero = v_num_pedido;
    end if;
    v_cli := coalesce(p_payload->'cliente','{}'::jsonb);
    v_cpf := nullif(trim(coalesce(v_cli->>'cpf_cnpj','')),'');
    if v_cpf is not null then
      select c.id into v_cliente_id from public.clientes c where c.cpf_cnpj = v_cpf;
    end if;

    insert into public.notas_fiscais as nf
      (tiny_id, tipo_nota, serie, numero, chave_acesso, data_emissao, data_saida,
       situacao, descricao_situacao, valor_nota, valor_frete, valor_desconto,
       numero_pedido, pedido_id, cliente_id, raw)
    values
      (nullif(trim(coalesce(p_payload->>'id','')),'')::bigint,
       nullif(trim(coalesce(p_payload->>'tipo_nota','')),''),
       nullif(trim(coalesce(p_payload->>'serie','')),''),
       nullif(trim(coalesce(p_payload->>'numero','')),''),
       nullif(trim(coalesce(p_payload->>'chave_acesso','')),''),
       to_date(nullif(trim(coalesce(p_payload->>'data_emissao','')),''),'DD/MM/YYYY'),
       to_date(nullif(trim(coalesce(p_payload->>'data_saida','')),''),'DD/MM/YYYY'),
       nullif(trim(coalesce(p_payload->>'situacao','')),''),
       nullif(trim(coalesce(p_payload->>'descricao_situacao','')),''),
       nullif(replace(trim(coalesce(p_payload->>'valor_nota','')),',','.'),'')::numeric,
       nullif(replace(trim(coalesce(p_payload->>'valor_frete','')),',','.'),'')::numeric,
       nullif(replace(trim(coalesce(p_payload->>'valor_desconto','')),',','.'),'')::numeric,
       v_num_pedido, v_pedido_id, v_cliente_id, p_payload)
    on conflict (tiny_id) do update set
      tipo_nota=coalesce(excluded.tipo_nota,nf.tipo_nota), serie=coalesce(excluded.serie,nf.serie),
      numero=coalesce(excluded.numero,nf.numero), chave_acesso=coalesce(excluded.chave_acesso,nf.chave_acesso),
      data_emissao=coalesce(excluded.data_emissao,nf.data_emissao),
      data_saida=coalesce(excluded.data_saida,nf.data_saida),
      situacao=coalesce(excluded.situacao,nf.situacao),
      descricao_situacao=coalesce(excluded.descricao_situacao,nf.descricao_situacao),
      valor_nota=coalesce(excluded.valor_nota,nf.valor_nota),
      valor_frete=coalesce(excluded.valor_frete,nf.valor_frete),
      valor_desconto=coalesce(excluded.valor_desconto,nf.valor_desconto),
      numero_pedido=excluded.numero_pedido, pedido_id=coalesce(excluded.pedido_id,nf.pedido_id),
      cliente_id=coalesce(excluded.cliente_id,nf.cliente_id),
      raw=excluded.raw, atualizado_em=now();

  elsif p_recurso = 'conta_receber' then
    -- nomes REAIS do payload (ver comentário no topo)
    v_num_pedido := nullif(public.fn_backfill_conta_mapear(p_payload)->>'numero_pedido','')::integer;
    if v_num_pedido is not null then
      select p.id into v_pedido_id from public.pedidos p where p.numero = v_num_pedido;
    end if;

    v_cli  := coalesce(p_payload->'cliente','{}'::jsonb);
    v_cpf  := nullif(trim(coalesce(v_cli->>'cpf_cnpj','')),'');
    v_nome := trim(coalesce(v_cli->>'nome',''));
    v_fone := nullif(trim(coalesce(v_cli->>'fone','')),'');
    if v_cpf is not null then
      select c.id into v_cliente_id from public.clientes c where c.cpf_cnpj = v_cpf;
    end if;
    if v_cliente_id is null and v_nome <> '' then
      select c.id into v_cliente_id from public.clientes c
       where coalesce(c.cpf_cnpj,'')='' and c.nome = v_nome
         and coalesce(c.fone,'') = coalesce(v_fone,'') limit 1;
    end if;
    if v_cliente_id is null and v_pedido_id is not null then
      select p.cliente_id into v_cliente_id from public.pedidos p where p.id = v_pedido_id;
    end if;

    insert into public.contas_receber as cr
      (tiny_id, numero_documento, numero_pedido, pedido_id, cliente_id, historico,
       categoria, data_emissao, data_vencimento, data_liquidacao, valor, saldo,
       situacao, forma_recebimento, meio_recebimento, raw)
    values
      (nullif(trim(coalesce(p_payload->>'id','')),'')::bigint,
       nullif(trim(coalesce(p_payload->>'nro_documento','')),''),
       v_num_pedido, v_pedido_id, v_cliente_id,
       nullif(trim(coalesce(p_payload->>'historico','')),''),
       nullif(trim(coalesce(p_payload->>'categoria','')),''),
       to_date(nullif(trim(coalesce(p_payload->>'data','')),''),'DD/MM/YYYY'),
       to_date(nullif(trim(coalesce(p_payload->>'vencimento','')),''),'DD/MM/YYYY'),
       to_date(nullif(trim(coalesce(p_payload->>'liquidacao','')),''),'DD/MM/YYYY'),
       nullif(replace(trim(coalesce(p_payload->>'valor','')),',','.'),'')::numeric,
       nullif(replace(trim(coalesce(p_payload->>'saldo','')),',','.'),'')::numeric,
       nullif(trim(coalesce(p_payload->>'situacao','')),''),
       nullif(trim(coalesce(p_payload->>'forma_pagamento','')),''),
       nullif(trim(coalesce(p_payload->>'portador','')),''),
       p_payload)
    on conflict (tiny_id) do update set
      numero_documento=coalesce(excluded.numero_documento,cr.numero_documento),
      numero_pedido=excluded.numero_pedido, pedido_id=coalesce(excluded.pedido_id,cr.pedido_id),
      cliente_id=coalesce(excluded.cliente_id,cr.cliente_id),
      historico=coalesce(excluded.historico,cr.historico),
      categoria=coalesce(excluded.categoria,cr.categoria),
      data_emissao=coalesce(excluded.data_emissao,cr.data_emissao),
      data_vencimento=coalesce(excluded.data_vencimento,cr.data_vencimento),
      data_liquidacao=coalesce(excluded.data_liquidacao,cr.data_liquidacao),
      valor=coalesce(excluded.valor,cr.valor), saldo=coalesce(excluded.saldo,cr.saldo),
      situacao=coalesce(excluded.situacao,cr.situacao),
      forma_recebimento=coalesce(excluded.forma_recebimento,cr.forma_recebimento),
      meio_recebimento=coalesce(excluded.meio_recebimento,cr.meio_recebimento),
      raw=excluded.raw, atualizado_em=now();

  else
    raise exception 'recurso desconhecido: %', p_recurso;
  end if;

  update public.tiny_fila set status='ok', processado_em=now(), erro=null where id=p_fila_id;
  return jsonb_build_object('ok', true, 'pedido_id', v_pedido_id, 'cliente_id', v_cliente_id);
end;
$function$;

-- Padrão da casa (como em produção): RLS ligado sem policy; as portas só para a
-- service_role (o n8n).
revoke execute on function public.fn_fila_proximos(integer)                from public, anon, authenticated;
revoke execute on function public.fn_backfill_aplicar(bigint, text, jsonb)  from public, anon, authenticated;
revoke execute on function public.fn_backfill_falha(bigint, text, boolean) from public, anon, authenticated;
grant  execute on function public.fn_fila_proximos(integer)                to service_role;
grant  execute on function public.fn_backfill_aplicar(bigint, text, jsonb)  to service_role;
grant  execute on function public.fn_backfill_falha(bigint, text, boolean) to service_role;

-- ---------------------------------------------------------------------------
-- 11 · GATILHOS DA PLATAFORMA DENTRO DE public.pedidos (tabela da integração)
--      — conferido no banco vivo em 02/10/2026 (SESSAO-27): são TRÊS; o DDL
--      completo mora nas migrations citadas. Todos à prova de falha: um erro
--      da plataforma NUNCA derruba a gravação do Tiny (fn_upsert_pedido).
-- ---------------------------------------------------------------------------
-- plt_pedidos_reagir_insercao   — nasceu como plt_pedidos_reagir em
-- plt_pedidos_reagir_atualizacao  20260828040000_plt_entrada_pedidos.sql e foi
--   separado em dois em 20260901121000_plt_gatilhos_pedidos_espelho.sql (última
--   versão da função: 20261001120000_plt_tiny_pente_fino.sql). O pedido novo
--   vira card no PCP; a atualização com produção vira evento; o cancelamento avisa.
-- plt_pedidos_zz_automacoes     — supabase/migrations/20261002120000_plt_automacoes_canvas.sql
--   constraint trigger ADIADO (deferrable initially deferred), after update
--   of situacao: dispara as automações "o pedido mudou de situação" no
--   fechamento da gravação; o "zz" o faz rodar depois do plt_pedidos_reagir.
--   Aplicada em 02/10/2026 03:13 UTC e reaplicada 04:11 UTC (o "Se… senão"),
--   impressão digital da integração idêntica: e2109f3a0ab69112b6a48baadbbba876.

-- ---------------------------------------------------------------------------
-- 12 · ÍNDICES DA PLATAFORMA NAS TABELAS DA INTEGRAÇÃO e COLUNAS DA PLATAFORMA
--      EM produtos — SESSAO-32, 16/10/2026, com o OK do dono (D-138). Só
--      índices e colunas próprias: nenhuma coluna da integração muda e o n8n
--      grava igual (impressão digital idêntica: e2109f3a0ab69112b6a48baadbbba876).
--      Em produção foram criados com CREATE INDEX CONCURRENTLY (sem travar).
-- ---------------------------------------------------------------------------
-- migration 83 (20261016080000_plt_pedidos_busca_indices.sql): a busca de
-- Pedidos por nome e vendedor por trigramas; o índice parcial dos cancelados
-- (pedidos_cancelados_numero_idx) usa plt_privado.fn_situacao_normalizada e
-- mora só na migration.
create extension if not exists pg_trgm with schema extensions;
create index if not exists clientes_nome_trgm_idx
  on public.clientes using gin (nome extensions.gin_trgm_ops);
create index if not exists pedidos_vendedor_trgm_idx
  on public.pedidos using gin (vendedor extensions.gin_trgm_ops);

-- migration 84 (20261016090000_plt_indices_copias_tiny_e_repetidos.sql): as
-- chaves das cópias do Tiny.
create index if not exists contas_receber_cliente_id_idx on public.contas_receber (cliente_id);
create index if not exists contas_receber_pedido_id_idx  on public.contas_receber (pedido_id);
create index if not exists notas_fiscais_cliente_id_idx  on public.notas_fiscais (cliente_id);
create index if not exists notas_fiscais_pedido_id_idx   on public.notas_fiscais (pedido_id);

-- migration 85 (20261016100000_plt_estoque_movel_insumo_peca.sql): o tipo de
-- cada produto no estoque — tipo_estoque (à mão, admin) e tipo_estoque_efetivo
-- (gerada e guardada: o à mão, senão o automático pelo cadastro do Tiny). O
-- DDL completo (com a função plt_privado.fn_tipo_estoque_automatico) mora na
-- migration; o fn_upsert_produto acima não muda (grava a lista dele, e a
-- coluna gerada se refaz sozinha). Como minimo_plataforma, imagem_caminho,
-- imagem_tiny e minimo_travado (migrations 40, 44 e 45), são colunas DA
-- PLATAFORMA dentro de produtos.

-- ---------------------------------------------------------------------------
-- 13 · GATILHOS DO COMERCIAL EM pedidos E clientes (tabelas da integração) —
--      SESSAO-32, 16/10/2026, migration 86 (20261016110000_plt_comercial_tela_pronta.sql),
--      com o OK do dono (D-139). A "tela pronta" do Comercial (plt_comercial_*)
--      se refaz no fato; À PROVA DE FALHA como os da seção 11: um erro aqui
--      NUNCA derruba a gravação do Tiny (o pedido fica em plt_comercial_pendentes
--      e a próxima gravação refaz). O DDL completo mora na migration.
-- ---------------------------------------------------------------------------
-- plt_pedidos_comercial_ins_del — after insert or delete on pedidos
-- plt_pedidos_comercial_upd     — after update on pedidos, só quando muda número,
--                                 cliente, data, total, criação, o nome do cliente
--                                 no pedido ou os itens
-- plt_clientes_comercial        — after update on clientes, só quando muda o
--                                 telefone (fone ou o celular do cadastro)
-- Impressão digital da integração idêntica: e2109f3a0ab69112b6a48baadbbba876.

-- ---------------------------------------------------------------------------
-- 14 · A FILA DO TINY DE TUDO, NAS DUAS CONTAS (tiny_fila), A CASCATA EM
--      pedidos E A tiny_auth COM DUAS LINHAS — SESSAO-33, migrations 89–92
--      (20261017010000…20261017040000), aplicadas em 17/10/2026 ~22:56–22:58 UTC
--      com o OK do dono (D-142/D-143). O DDL completo mora nas migrations;
--      aqui, o que mudou nas tabelas da integração.
-- ---------------------------------------------------------------------------
-- tiny_fila (seção 10) — colunas novas:
--   conta     text not null default 'loja'  -- tiny_fila_conta_ck: conta in ('loja', 'fabrica')
--   nao_antes timestamptz                   -- só volta a ser pega depois (nova tentativa / limite do Tiny)
-- tiny_fila_recurso_ck — 29 tipos (a lista está na migration 89)
-- único: tiny_fila_conta_chave_uq (conta, recurso, chave) — criado antes com
--   CONCURRENTLY; sai tiny_fila_chave_uq (recurso, chave)
-- índices: tiny_fila_trabalho_conta_idx (conta, prioridade, id) where status = 'pendente'
--   (sai tiny_fila_trabalho_idx) · tiny_fila_erro_idx · tiny_fila_espera_idx ·
--   tiny_fila_cp_carga_idx · tiny_fila_censo_idx · tiny_fila_rodada_idx (migration 90)
-- gatilhos: plt_tiny_fila_carga_novos / plt_tiny_fila_carga_mudanca /
--   plt_tiny_fila_carga_apagados (as contas prontas da carga em plt_tiny_carga_contagem)
-- pedidos — gatilho novo plt_pedidos_tiny_cascata (after insert or update of raw,
--   situacao → plt_privado.fn_tiny_cascata_pedido): a nota, as contas a receber e o
--   cliente entram na fila na hora; À PROVA DE FALHA como os da seção 11.
-- tiny_auth — até 2 linhas: tiny_auth_contas_ck check (id in (1, 2)) no lugar de
--   single_row (1 = loja, renovada SÓ pelo tiny-auth-refresh-cron; 2 = fábrica,
--   renovada SÓ pelo tiny-fabrica-token — nasce na autorização).
-- Impressão digital da integração idêntica: e2109f3a0ab69112b6a48baadbbba876.

-- ---------------------------------------------------------------------------
-- 15 · GATILHOS DA PLATAFORMA NA SITUAÇÃO DO PEDIDO (public.pedidos) —
--      SESSAO-47 (migration 20261109020000, aplicada em 09/11/2026) e
--      SESSAO-48 (migration 20261111030000, aplicada em 11/11/2026 ~05:12 de
--      Natal com o OK do dono — D-302). Nenhuma coluna da integração mudou.
-- ---------------------------------------------------------------------------
-- plt_pedidos_volta_pcp            — after update of situacao, só quando muda:
--                                    plt_privado.fn_volta_pcp_tiny() (o pedido
--                                    devolvido ao PCP fecha quando o Tiny confirma)
-- plt_pedidos_destino_descancelado — after update of situacao, só quando muda:
--                                    plt_privado.fn_destino_descancelado() (saiu de
--                                    "cancelado" → a peça que esperava o destino
--                                    volta a seguir o pedido); À PROVA DE FALHA
--                                    (erro vira aviso de automação; a gravação do
--                                    Tiny passa)
-- O aplicador conferiu a integração idêntica (estrutura e linhas) depois de cada
-- uma das 4 atualizações da SESSAO-48.

-- ---------------------------------------------------------------------------
-- 16 · SUBIDA DE 25/11/2026 (ligada pela fila em 25/11/2026 ~04:55) — nenhuma
--      tabela, coluna, índice, gatilho ou política mudou; nenhuma tabela da
--      integração foi tocada (o aplicador conferiu estrutura e linhas
--      idênticas depois de cada uma). Só funções e uma visão:
-- ---------------------------------------------------------------------------
-- 20261118100000 — plt_fn_pedidos_pagina (nova); plt_fn_busca_cards e
--                  plt_fn_devolucao_detalhe recriadas (a mesma data de entrega)
-- 20261118110000 — plt_privado.vw_entregue_em_parte (visão nova, sem leitura
--                  para authenticated/anon); plt_fn_programadas (+ a coluna
--                  entregue_em_parte), plt_fn_expedicao e plt_fn_entregas_do_dia
-- 20261118120000 — fn_dashboard_transitions(timestamptz, timestamptz) REMOVIDA
--                  (a fn_dashboard_transitions_summary segue)
-- 20261118120100 — fn_filter_customers aceita sortOrder nos filtros
-- 20261118130000 / 130100 / 130200 — 9 portas de abertura novas (só leitura)
-- 20261125100000 — plt_fn_programacao_candidatos = a de 24/11 (20261124130000,
--                  o ponto aproximado) + a chave entregue_em_parte
-- Também já no ar e ainda sem seção própria aqui: as três da SESSAO-56 e a
-- 20261124130000 (24/11) — o detalhe está nas notas do domínio.
-- ↪️ 25/11/2026 (cofre em dia): a seção própria é a 17, logo abaixo.

-- ---------------------------------------------------------------------------
-- 17 · O RETRATO DEPOIS DE 24 E 25/11/2026 — as 12 atualizações da plataforma
--      NA ORDEM EM QUE FORAM APLICADAS EM PRODUÇÃO (a de 24/11 pelo Cowork com
--      o OK do dono; a de 25/11 pelo publicador da fila — a ordem está no
--      relatório da publicação da subida de 25/11 e no handoff
--      handoff_2026_11_25_subida_atualizada). Conferido no banco vivo em
--      25/11/2026 05:10: as portas novas existem, Programar tem o ponto
--      aproximado e o selo, e a função antiga do Comercial não existe mais.
--      Como nas seções 11 a 16, o DDL completo mora nas migrations; aqui fica
--      a assinatura do que existe (este arquivo é o retrato da integração que
--      a bateria carrega — por isso a plataforma entra só em comentário).
--      NENHUMA tabela, coluna, índice, gatilho ou política mudou; nenhuma
--      tabela da integração foi tocada (impressão digital idêntica).
-- ---------------------------------------------------------------------------
--
-- ── 24/11/2026 ~00:40–00:58 · SESSAO-56 (a ordem da rota e a busca de endereço)
--  1. 20261124100000_plt_ordem_da_rota_nao_muda.sql
--       nova     plt_privado.fn_rota_ordem_que_fica(date, bigint, integer, jsonb)
--       trocada  public.plt_fn_desprogramar_entrega(bigint, jsonb)
--                  (sai a de um argumento só: (bigint))
--       trocada  public.plt_fn_parada_avulsa_remover(bigint, jsonb)
--                  (sai a (bigint))
--       trocada  public.plt_fn_programar_entrega(bigint, date, bigint, integer, jsonb)
--                  (sai a (bigint, date, bigint, integer)) — o último argumento
--                  é a ordem que a tela mostra
--  2. 20261124110000_plt_entra_no_lugar_mais_perto.sql
--       nova     plt_privado.fn_distancia_km(double precision, double precision,
--                  double precision, double precision)
--       nova     plt_privado.fn_rota_inserir(date, bigint, integer, text, bigint)
--       recriada public.plt_fn_programar_entrega(bigint, date, bigint, integer, jsonb)
--       recriada public.plt_fn_programar_rota(date, bigint, bigint[], bigint[], integer)
--       recriada public.plt_fn_programar_rota_paradas(date, bigint, integer,
--                  bigint[], jsonb, jsonb)
--       recriada public.plt_fn_parada_avulsa_salvar(bigint, date, bigint, integer,
--                  text, text, double precision, double precision, text, jsonb, uuid)
--  3. 20261124120000_plt_aviso_busca_fora.sql
--       recriada plt_privado.fn_avisos_catalogo() (+ o aviso busca_endereco_fora)
--       nova     public.plt_fn_busca_fora_avisar() — só service_role executa
--       plt_geocache: fonte nova 'geoapify' e a linha reservada
--                  'estado:busca-de-endereco' (dado, não estrutura)
--
-- ── 24/11/2026 · ajuste da SESSAO-57 (a aba Programar avisa o ponto aproximado)
--  4. 20261124130000_plt_candidatos_ponto_aproximado.sql
--       recriada public.plt_fn_programacao_candidatos(text, text, text, text,
--                  text, text, integer) — + o ponto aproximado, o ponto marcado
--                  à mão e o CEP
--
-- ── 25/11/2026 ~04:51–04:55 · SUBIDA DE 25/11 (SESSÕES 52, 53, 54 e 55)
--  5. 20261118100000_plt_datas_e_textos_certos.sql                      (52)
--       recriada public.plt_fn_busca_cards(text, bigint, integer)
--       recriada public.plt_fn_devolucao_detalhe(bigint)
--       nova     public.plt_fn_pedidos_pagina(text, integer, integer, boolean)
--  6. 20261118110000_plt_entregue_em_parte_nas_telas.sql                (53)
--       nova     plt_privado.vw_entregue_em_parte (visão; sem leitura para
--                  public, anon e authenticated)
--       trocada  public.plt_fn_programadas(boolean, date, bigint, integer,
--                  integer, text) — a mesma assinatura, + a coluna
--                  entregue_em_parte jsonb no retorno
--       recriada public.plt_fn_expedicao(text, text, integer, integer)
--       recriada public.plt_fn_entregas_do_dia(date, bigint, integer)
--  7. 20261118120000_plt_comercial_remove_funcao_antiga.sql             (54)
--       REMOVIDA public.fn_dashboard_transitions(timestamp with time zone,
--                  timestamp with time zone) — com o "Pode apagar junto" do dono
--                  (25/11 03:30). NÃO EXISTE MAIS. Segue:
--                  public.fn_dashboard_transitions_summary
--  8. 20261118120100_plt_comercial_clientes_ordem_no_banco.sql          (54)
--       recriada public.fn_filter_customers(jsonb, integer, integer) — aceita
--                  a chave sortOrder dentro dos filtros
--  9. 20261118130000_plt_meu_trabalho_numa_leitura.sql                  (55)
--       nova     public.plt_fn_meu_trabalho(text, boolean)
-- 10. 20261118130100_plt_dashboards_numa_leitura.sql                    (55)
--       nova     public.plt_fn_dash_pessoas_abertura(numeric, bigint, boolean,
--                  bigint, boolean, boolean, integer)
--       nova     public.plt_fn_dash_qualidade_abertura(numeric, bigint, boolean)
--       nova     public.plt_fn_meu_desempenho_abertura(numeric, integer)
-- 11. 20261118130200_plt_configuracoes_numa_leitura.sql                 (55)
--       nova     public.plt_fn_equipe_abertura()
--       nova     public.plt_fn_api_abertura()
--       nova     public.plt_fn_caminhoes_abertura(boolean, boolean)
--       nova     public.plt_fn_automacoes_abertura(bigint, integer, integer,
--                  boolean, boolean, boolean)
--       nova     public.plt_fn_tempo_desligar_abertura()
--     (as 9 portas de abertura da 55: só leitura, security invoker, execução
--      para authenticated; public e anon sem execução)
-- 12. 20261125100000_plt_candidatos_entregue_em_parte.sql       (subida 25/11)
--       recriada public.plt_fn_programacao_candidatos(text, text, text, text,
--                  text, text, integer) — a versão viva de 24/11 (item 4) + a
--                  chave entregue_em_parte. É A VERSÃO VIVA: a próxima que
--                  recriar esta porta parte dela.
--
-- Já estava no ar e NÃO rodou de novo em 25/11: 20261109030000_plt_entrega_dia_real.sql
-- (de 09/11; só marcada como já aplicada — os dois "update" dela não foram rodados).
-- Mudança de dados em 24 e 25/11: nenhuma.
--
-- ── 30/11/2026 · SESSAO-58 (o login honesto e o termômetro) — ✅ APLICADA pela
--    fila em 30/11/2026 01:35 (só estrutura; nenhum dado gravado, mudado ou apagado)
-- 13. 20261130100000_plt_saude_hora.sql
--       nova     public.plt_fn_saude_hora() → timestamptz (now()) — só
--                  service_role executa; a hora do banco para a função saude
--
-- ── 02/12/2026 · SESSAO-59b (a janela da troca sabe se a ida ao Tiny está ligada)
--    — ✅ APLICADA pela fila em 02/12/2026 05:08 (só estrutura; nenhum dado gravado,
--    mudado ou apagado; OK do dono no chat da sala em 02/12)
-- 14. 20261202100000_plt_troca_tiny_ligado.sql
--       recriada public.plt_fn_troca_avaliar(bigint, integer) → jsonb — a versão
--                  viva de 01/12 (20261201100000_plt_troca_de_pecas.sql, SESSAO-59)
--                  + a chave tiny_ligado (plt_privado.fn_tiny_entrega_desde() is
--                  not null). Mesma assinatura, mesma régua, security definer,
--                  stable; execução só para authenticated (public e anon sem).
--                  É A VERSÃO VIVA: a próxima que recriar esta porta parte dela.
--
-- ── 01/12/2026 · Chat 2.0 (SESSAO-60 a 68) — ✅ APLICADAS pela fila em
--    03/12/2026, 02:21–02:26 (o dono: "pode publicar", 03/12 01:24), as 14 na
--    ordem, com as conferências de antes e depois do handoff da SESSAO-68
--    (handoff_2026_12_02_sessao68_chat2_decisoes_do_dono §6). Dados: nenhuma
--    linha existente mudou (0 mensagens apagadas em produção). O detalhe de cada
--    tabela e porta: _docs/Supabase-fabrica/Banco/Banco - Chat 2.0.md
-- 14. 20261201100500_plt_chat2_fundacao_esquema.sql   (colunas novas das mensagens/participações, reações, favoritas, fixadas)
-- 15. 20261201101000_plt_chat2_fundacao_portas.sql    (enviar_v2, encaminhar, reagir, favoritar, fixar, preferir, buscar)
-- 16. 20261201102000_plt_chat2_fundacao_abertura.sql  (conversas_v2, mensagens_v2, a abertura)
-- 17. 20261201110000_plt_chat2_arquivos_e_audio.sql   (armário plt-chat, arquivos, ouvidos, espaço; agendamento dos órfãos)
-- 18. 20261201120000_plt_chat2_figurinhas.sql         (figurinhas pelo conteúdo, pacotes; limpeza da madrugada desligada)
-- 19. 20261201130000_plt_chat2_grupos_esquema.sql     (grupos e canais de avisos: colunas, votos, ciências)
-- 20. 20261201131000_plt_chat2_grupos_portas.sql      (portas dos grupos; recria mensagens_v2/conversas_v2/enviar_v2)
-- 21. 20261201139000_plt_chat2_grupos_dados_existentes.sql  ⚠️ AJUSTE DE DADOS — só com o OK do dono
-- 22. 20261201140000_plt_chat_chamadas.sql            (chamadas e participantes; portas da função chat-chamada)
-- 23. 20261201150000_plt_chat_gravacao.sql            (configuração com 1 linha nova + gravações; portas da chat-gravacao)
-- 24. 20261201160000_plt_chat2_juncao_notificacoes.sql (junção: mensagens_v2 junta tudo; chamada e gravação na
--       conversa; plt_chat_push_assinaturas + plt_chat_push_config (1 linha, DESLIGADA); portas do push)
-- 25. 20261201170000_plt_chat2_auditoria.sql          (SESSAO-67: a leitura direta de plt_chat_mensagens e
--       plt_chat_conversas sai do papel authenticated — só as portas leem)
-- 26. 20261202100000_plt_chat2_decisoes_do_dono.sql   (SESSAO-68: apagar de verdade (plt_fn_chat_apagar_v2), criador do
--       grupo, arquivar só pessoal (sai plt_fn_chat_arquivar_conversa), armário plt-figurinhas PRIVADO, limpeza das
--       figurinhas aos sábados (40 4 * * 6), páginas 10/7 no banco, chamadas do grupo e tablet, plt_chat_gravacao_codigos,
--       as chaves chamadas_ligadas/gravacao_ligada em plt_chat_config (desligadas), plt_fn_chat_recurso_ligar)
-- 27. 20261202109000_plt_chat2_apagadas_sem_conteudo.sql  (ajuste de dados autorizado pelo dono em 02/12 04:03: as
--       mensagens já apagadas perdem o conteúdo — em 03/12 eram 0, nenhuma linha mudou)
-- 28. 20261203100000_plt_chat_permissao_leitura_figurinhas.sql  (SESSAO-69: grant execute de
--       plt_privado.fn_chat_figurinha_pode_ler(text) para authenticated — sem ele NENHUMA leitura de arquivo privado
--       funcionava (o incidente de 03/12, 02:21–03:01). JÁ APLICADO à mão pelo orquestrador às ~03:01 de 03/12,
--       com o OK do dono; o arquivo só registra. Nunca reaplicar a 26 sozinha depois desta.)
-- 29. 20261203110000_plt_chat_contato_e_evento.sql  (SESSAO-70: tipos contato e evento em plt_chat_mensagens,
--       validadores e ajudantes em plt_privado, respostas do evento em plt_chat_votos, plt_fn_chat_responder_evento /
--       plt_fn_chat_editar_evento / plt_fn_chat_cancelar_evento; nenhum dado mexido. Ligada pela fila em 03/12 ~05:44.)
-- 30. 20261203120000_plt_chat_excluir_grupo.sql  (SESSAO-71: excluir grupo — só quem criou; plt_chat_conversas
--       + excluida_por (arquivada_em passa a ser "excluída em"); plt_chat_participantes + excluida_na_lista; o
--       gatilho que recusa mensagem nova em conversa excluída; a pasta "Grupos excluídos" (os vazios) só do super
--       admin, só leitura. Só estrutura e funções — nenhuma linha existente muda. Vem DEPOIS da 20261203110000
--       (contato e evento, SESSAO-70) e não recria nenhuma função dela. Ligada pela fila em 04/12 ~05:50.)
-- 31. 20261209100000_plt_disparo_interleads.sql  (SESSAO-77: listas_disparo + modelo, atendimento;
--       listas_disparo_membros + interleads_contato_id / _conversa_id / _mensagem_id e 2 índices parciais;
--       plt_interleads_config (uma linha, só o servidor, nasce vazia). Só estrutura. APLICADA pela fila em 09/12/2026 ~02:08 de Brasília.)
-- 32. 20261208100000_plt_capa_dos_cards.sql  (SESSAO-73: a capa do card — plt_cards + capa_anexo_id, capa_tirada_em;
--       plt_anexos + miniatura, thumbhash, largura, altura; fatos capa_escolhida/capa_tirada; plt_fn_card_capa e
--       plt_fn_anexo_miniatura. Só estrutura — nenhuma linha existente muda. APLICADA pela fila em 09/12/2026 ~02:56 de Brasília.)
-- 33. 20261210100000_plt_disparo_pedido_e_nomes.sql  (SESSAO-78: tipo_evento_disparo + 'nome_corrigido';
--       plt_fn_disparo_pedidos(p_lista_id uuid, p_membro_id uuid default null) — DEFINER com a regra do Comercial:
--       o último pedido de cada membro pelo telefone (com e sem o 9º dígito), lendo plt_comercial_vendas + pedidos;
--       plt_fn_disparo_corrigir_nome(p_membro_id uuid, p_nome text) — INVOKER: grava listas_disparo_membros.nome_cliente
--       + o evento. Só estrutura. ✅ NO AR — ligada pela fila em 09/12/2026.)
-- 34. 20261210110000_plt_programacao_sem_retirada.sql  (SESSAO-79: plt_privado.fn_eh_retirada / fn_transporte_selo /
--       fn_transportador_comparavel (lêem pedidos.raw->>'nome_transportador', a integração não muda); índice parcial
--       plt_eventos_nao_entregue_card_idx; plt_fn_programacao_candidatos, plt_fn_programacao, plt_fn_rotas_calendario e
--       plt_fn_dash_dia recriadas sem a retirada + os selos. Só estrutura. NÃO aplicada — espera o publicador.)
-- 35. 20261210120000_plt_etapa_desativada.sql  (SESSAO-79: gatilho plt_eventos_validar_etapa_ativa; plt_fn_quadro_setor
--       e plt_fn_card_janela recriadas; DADO: update de UMA linha de plt_etapas — a "ENTREGUE" de LIMPEZA E EMBALAGEM que não
--       conclui vira ativa = false, autorizado pelo dono em 10/12/2026. NÃO aplicada — espera o publicador.)
-- 36. 20261210130000_plt_nao_entregue_com_data_e_aviso.sql  (SESSAO-79: plt_privado.fn_mudar_data_entrega e fn_motivo_pede_data;
--       plt_fn_pedido_data_entrega vira porta fina; plt_fn_entrega_nao_realizada drop + create com p_data_combinada e
--       p_colocar_na_rota; catálogo + 'prontos_sem_programacao'; índice parcial plt_notificacoes_prontos_sem_prog_idx;
--       plt_privado.fn_avisar_prontos_sem_programacao; relógio plt-aviso-prontos-sem-programacao '30 10 * * 1-6'.
--       Só estrutura. NÃO aplicada — espera o publicador.)
-- 37. 20261211100000_plt_aviso_da_vespera.sql  (SESSAO-80: a mensagem da véspera — plt_avisos_entrega_config (1 linha,
--       DESLIGADA), plt_rotas_saida, plt_programacoes + nao_avisar, plt_avisos_entrega + plt_avisos_entrega_eventos (fatos só
--       acrescentados; o aviso é projeção por gatilho); portas da tela (config, salvar, clientes, sai às, não avisar) e da máquina
--       (preparar, anotar, fim_rodada, achar, responder, falha_whatsapp, para_encerrar); plt_fn_programadas drop + create (+ aviso,
--       rota_aviso, nao_avisar); plt_fn_programacao_candidatos (+ aviso_cliente); catálogo + 'cliente_aviso_entrega'; relógios
--       plt-aviso-entrega (horário da tela), plt-aviso-entrega-encerrar '55 2 * * *'. Só estrutura. NÃO aplicada — espera o publicador.)
--    A 21 (grupos_dados_existentes) virou só conferência de leitura na SESSAO-68: achou 1 grupo sem administrador
--    (o de teste antigo, vazio) e NÃO mexeu nele — o dono mandou deixar quieto (02/12).
--    PENDENTE (dono): a linha da limpeza das figurinhas em plt_webhooks (evento figurinhas_limpar) não está em
--    nenhuma atualização — sem ela a limpeza de sábado só não roda.
--
-- SESSAO-75 (10/12/2026 — ⏳ SÓ NO RAMO, sobe com a 74 e a 76):
-- 34. 20261211100000…190000_plt_permissoes_*  (a SESSAO-74 renumerada: motor, catálogo, portas, políticas, conversão)
-- 35. 20261211140000_plt_permissoes_dono_e_servidor.sql  (gatilho plt_usuarios_so_o_dono_mexe_em_admin;
--       public.plt_fn_servidor_pode(uuid, text[]) só para a chave de serviço)
-- 36. 20261211300000_plt_espiao.sql  (o modo espião, SEM TABELA NOVA: plt_usuarios.espiao_sessao uuid e .espiao uuid;
--       a coluna espiao uuid default public.plt_espiao_marca() + índice parcial "where espiao is not null" + o gatilho
--       plt_espiao_guarda + a regra restritiva plt_espiao_mundo em 31 tabelas (plt_privado.fn_espiao_tabelas());
--       as portas plt_fn_espiao_abrir/_entrar/_voltar/_convidar/_testes/_conta_registrar/_encerrar)
-- 37. 20261211310000…350000_plt_espiao_*  (SESSAO-75 rodada 2: nada sai, o filtro gerado nas portas de leitura,
--       nada conta, os sinais ao vivo, "Copiar para o teste" — só estrutura, nenhuma tabela nova)
-- 38. 20261211360000_plt_espiao_estoque.sql  (SESSAO-76: os 3 gatilhos por comando dos números do estoque e o recontar
--       pulam a peça do teste — c.espiao is null)
-- 39. 20261211370000_plt_espiao_portas_escrita.sql  (SESSAO-76, GERADO por scripts/permissoes/espiao-filtro.mjs: o filtro
--       do espião nas portas que gravam + a recusa de dentro do teste nas que gravam o que não tem marca; só corpo de função)
-- 40. 20261211380000_plt_espiao_so_o_real.sql  (SESSAO-76: a função de gatilho plt_privado.fn_espiao_so_o_real (não é
--       security definer) e o gatilho plt_espiao_so_o_real em 12 tabelas sem marca que o navegador grava direto:
--       de dentro de um teste, recusa — o "visto agora" (plt_presencas) ignora sem gravar)
-- 41. 20261211400000_plt_76c_juiz.sql  (SESSAO-76c: public.plt_fn_servidor_pode_sair(uuid, text[]) só para a chave de
--       serviço + plt_privado.fn_espiao_de; os gatilhos plt_espiao_chamada_nao_sai (4 tabelas do chat de chamadas),
--       plt_recusa_em_portugues (7 tabelas de configuração), plt_tarefas_para_outros (plt_tarefas) e
--       plt_espiao_marca_da_conta (plt_logs_atividade, plt_notificacoes); plt_privado.fn_ler_ou_recusar na leitura das
--       listas de disparo — só estrutura)
-- ✅ 34–41 (as permissões e o modo espião, 20261211100000…400000) LIGADAS no banco real pela fila em 14/12/2026, 03:39–03:41.
--
-- SESSAO-81 (14/12/2026 — ⏳ SÓ NO RAMO; publicação autorizada pelo dono na janela da madrugada):
-- 42. 20261214100000_plt_81_tablets_sem_chat.sql  (DADO, autorizado 14/12: tira de plt_usuarios.permissoes_extra os 7
--       códigos de chat e sugestões SÓ das contas conta_tablet com o cargo 'tablet'; idempotente)
-- 43. 20261214110000_plt_81_catalogo.sql  (GERADO: plt_privado.fn_catalogo() com avisos.peca_pronta; recalcula a conta
--       pronta de quem tem cargo — o Admin ganha a permissão nova pelo "tudo"; não gera mais fn_permissoes_da_regra)
-- 44. 20261214120000_plt_81_peca_pronta.sql  (fn_aviso_publico_de + o público 'peca_pronta'; fn_avisos_catalogo:
--       chegada_aguardo → 'peca_pronta'; fn_reagir_qualidade: a peça pronta vai a quem tem avisos.peca_pronta, a do
--       ESTOQUE continua avisos.admin; DADO autorizado: o João Lucas ganha avisos.peca_pronta como ajuste)
-- 45. 20261214130000_plt_81_espiao_marca_fechada.sql  (revoke execute de public.plt_espiao_marca() de public e anon;
--       authenticated e service_role continuam)
-- 46. 20261214140000_plt_81_limpeza_ninguem_le.sql  (o gatilho fn_usuario_permissoes sem as colunas antigas: sem cargo,
--       conta de aparelho → 'tablet', o resto recusa "Escolha o cargo da pessoa."; saem fn_converter_pela_reserva,
--       fn_permissoes_de_hoje, fn_regras_de_hoje, fn_reserva_chave, fn_permissoes_da_regra — só estrutura)
-- 47. 20261214150000_plt_81_limpeza_apaga_colunas.sql  (DADO, autorizado 14/12 — a ÚNICA que apaga: plt_privado.
--       fn_colunas_antigas_citadas() (o guarda) e, se ele vier vazio, DROP de plt_usuarios.papel, .modulos,
--       .super_admin, .pode_auxiliar + plt_usuarios_papel_idx + plt_usuarios_papel_check. Falha sem apagar se alguém
--       ainda cita. FICAM plt_usuarios.conta_tablet e plt_usuario_setores.lider_do_setor.)
-- O plano de volta de 14/12 (scripts/permissoes/plano-de-volta.mjs) DEIXA DE VALER depois da 47.
--
-- SESSAO-82 (14/12/2026 — o Painel do vendedor, parte 1; ✅ LIGADAS no banco real pela fila em 14/12/2026, 23:28–23:31):
-- 48. 20261214160000_plt_82_catalogo.sql  (GERADO: plt_privado.fn_catalogo() com comercial.painel_vendedor.ver/
--       .ver_todos/.pedir_vaga, rotas.vagas.ver/.responder (reservadas até a 82b) e rotas.capacidade.definir; recalcula
--       a conta pronta de quem tem cargo)
-- 49. 20261214170000_plt_82_painel_vendedor.sql  (plt_caminhoes.carga_limite/carga_unidade/saidas_semana/saidas_sabado/
--       visivel_vendedores; a tabela plt_saidas_fechadas (RLS, sem acesso direto); plt_usuarios.vendedor_tiny_id (único,
--       sem leitura direta — E-50); plt_privado.fn_carga_*; as portas plt_fn_vendedor_painel/_dia/_simular/_moveis,
--       plt_fn_capacidade_abertura, plt_fn_caminhao_capacidade_salvar, plt_fn_saida_fechar/_reabrir,
--       plt_fn_vendedores_tiny, plt_fn_pessoa_vendedor_tiny(_definir); plt_fn_vagas_pontos só para a chave de serviço;
--       os gatilhos do sinal 'plt-aviso:vagas'; plt_geocache e plt_caminhoes só para quem tem Rotas/entregas/endereço)
-- 50. 20261214180000_plt_82_cargos.sql  (DADO, autorizado pelo dono 14/12 04:52: o cargo vendedor só com 9 permissões
--       (o chat, as sugestões e o painel); adm_logistica, adm_pcp_logistica e operador_rotas ganham rotas.vagas.ver,
--       rotas.vagas.responder e rotas.capacidade.definir; recalcula a conta pronta dessas pessoas)
--
-- SESSAO-82b (14/12/2026 — o pedido de vaga e a reserva com prazo; ✅ LIGADAS no banco real pela fila em 15/12/2026, 00:00–00:05):
-- 51. 20261214190000_plt_82b_catalogo.sql  (GERADO: fn_catalogo() sem as reservadas — comercial.painel_vendedor.pedir_vaga,
--       rotas.vagas.ver e rotas.vagas.responder passam a valer; recalcula a conta pronta de quem tem cargo)
-- 52. 20261214195000_plt_82b_motivo_tipo.sql  (plt_motivos_tipo_ck com o tipo 'vaga_recusa', validado)
-- 53. 20261214200000_plt_82b_pedidos_de_vaga.sql  (as tabelas plt_vagas (projeção) e plt_vagas_fatos (fatos, append-only),
--       as duas do modo espião; plt_tempo_config.vaga_reserva_horas (padrão 48, 1–720); as portas plt_fn_vaga_* e
--       plt_fn_vagas_* (pedir, cancelar, minhas, ligar, aceitar a sugestão, contador, lista, detalhe, aprovar com a trava
--       da saída, recusar, desfazer, reservas, validade); o fechamento ao programar (cumprida/remarcada) por gatilho no
--       fato; os avisos vaga_pedido e vaga_resposta; as portas da 82 com as reservas)
-- 54. 20261214210000_plt_82b_motivos_recusa.sql  (DADO, autorizado nos pedidos da 82 e da 82b: os 4 motivos iniciais de
--       recusa — Saída lotada, Fora da região da rota, O móvel não fica pronto até a data, Dia sem saída)
-- (20261116010000, 20261211320000 e 20261211370000 só mudaram para rodar de novo na bateria: NÃO reaplicadas.)
--
-- SESSAO-84 (17/12/2026 — a variável "Data" e o aviso do domingo; ⏳ só no ramo, espera o publicador):
-- 55. 20261217100000_plt_84_aviso_domingo.sql  (fn_avisos_catalogo + 'mensagem_domingo' (43 avisos); índices únicos
--       parciais listas_disparo_eventos_domingo_uq e plt_avisos_entrega_eventos_domingo_uq; as portas só do servidor
--       plt_fn_disparo_domingo_avisar e plt_fn_aviso_entrega_domingo_avisar — só estrutura)
--
-- SESSAO-82d (17/12/2026 — o modo média do Painel do vendedor; ✅ LIGADA no banco real pela fila em 18/12/2026, 03:4x):
-- 56. 20261217200000_plt_82d_limite_pela_media.sql  (só estrutura e funções: plt_vagas.caminhao_id e .rota aceitam nulo
--       — o pedido só do dia — com plt_vagas_saida_ou_dia_ck (os dois ou nenhum, validado); as regras privadas
--       fn_vagas_modo_media, fn_vagas_media (segunda a sexta e sábado, 60 dias, todos os caminhões), fn_vagas_dias_media
--       e o dia inteiro fechado (fechamento sem caminhão em plt_saidas_fechadas); as portas do painel, do dia, da
--       simulação, do pedido de vaga, da aprovação (trava pelo dia), do recusar e da abertura da capacidade recriadas
--       com o ramo do modo média; nenhum dado mudou)
--
-- SESSAO-72 / 72b (17/12/2026 — moderar a chamada e gravar o tipo certo; ✅ LIGADA no banco real pela fila em 18/12/2026, 04:1x):
-- 57. 20261217210000_plt_chat_chamada_recursos.sql  (só funções: plt_fn_chat_chamada_moderar (silenciar, silenciar todos,
--       tirar — só quem administra o grupo, recusa do modo espião) e plt_fn_chat_gravacao_iniciar_v2 (pede chat.gravar);
--       as duas só da chave de serviço; nenhum dado mudou)
--
-- SESSAO-86 (18/12/2026 — o aviso urgente de quem remarca a entrega; ✅ LIGADA no banco real pela fila em 22/12/2026, 23:4x):
-- 58. 20261218110000_plt_86_catalogo.sql  (fn_catalogo + rotas.programacao.remarcar, operador, explícita; recalcula a conta pronta)
-- 59. 20261218120000_plt_86_aviso_urgente.sql  (plt_notificacoes + urgente boolean default false, fechada_em; índice
--       plt_notificacoes_urgentes_idx; fn_aviso_urgente(tipo); fn_avisos_catalogo (cliente_aviso_entrega → público
--       remarcar_entrega, obrigatório); fn_aviso_publico_de + remarcar_entrega; gatilhos plt_notificacoes_urgente_marca e
--       plt_notificacoes_urgente_trava; fn_aviso_urgente_extra; fn_aviso_transmitir; fn_aviso_entrega_reprogramado; portas
--       plt_fn_meus_avisos, plt_fn_aviso_urgente_li, plt_fn_aviso_urgente_fechar; fn_pedido_saiu_pelo_cliente;
--       plt_fn_programar_entrega; plt_fn_aviso_entrega_responder; DADO: a permissão para João Lucas e Guilherme)
-- SESSAO-87 (18/12/2026 — Configurações por área e Integrações; ✅ LIGADA no banco real pela fila em 22/12/2026, 23:3x):
-- 60. 20261218100000_plt_87_integracoes_abrir.sql  (a porta só de leitura plt_fn_integracoes_abrir(): o estado de cada
--       linha de Integrações que a pessoa pode ver, null nas outras — só estrutura, nenhum dado)
-- SESSAO-88 (22/12/2026 — Fábrica › Produtos: o pacote do móvel e a porta do FACTORY; ✅ LIGADA no banco real pela fila em 23/12/2026, ~00:2x):
-- 61. 20261222100000_plt_88_catalogo.sql  (GERADO: fn_catalogo() com as 3 permissões novas produtos.modelos.ver, .aprovar e
--       .ligar — grupo produtos, nível admin; recalcula a conta pronta de quem tem cargo: só o "tudo" do Admin completo as ganha)
-- 62. 20261222110000_plt_88_modelos.sql  (só estrutura: plt_chaves_api_escopo_ck com 'modelos' (troca a regra sem nome, validada);
--       as tabelas plt_modelos (projeção das versões por gatilho), plt_modelo_versoes e plt_modelo_produtos (a ligação, sem
--       chave estrangeira para produtos), as três no modo espião (fn_espiao_tabelas recriada da 82b + 3); as travas, a projeção,
--       o nome normalizado com índice GiST trigram; as portas da API (vez, conferir, receber, registrar, situação, cobertura —
--       só a chave de serviço) e as da tela (lista, detalhe, aprovar, recusar, ligar, desligar, unir, produtos do Tiny);
--       o armário privado plt-modelos. Nenhum dado gravado, mudado ou apagado. Os 69 rascunhos entram depois pelo roteiro
--       scripts/produtos/carga-inicial-factory.mjs, rodado pelo publicador.)
-- SESSAO-89 (23/12/2026 — Fábrica › Produtos: o visualizador 3D; ✅ ligada pela fila em 23/12/2026 16:26):
-- 63. 20261223100000_plt_89_forma3d.sql  (só estrutura: a coluna plt_modelo_versoes.forma3d_caminho (vazia) com a regra do
--       caminho e dois índices; a guarda da versão com a exceção única (pôr a forma onde não havia, só na carga inicial);
--       fn_modelo_forma3d_vale e fn_forma3d_pode_ler (a regra do armário, execute para authenticated); plt_fn_modelo_forma3d
--       (o endereço do 3D); plt_fn_modelo_carga3d_versao e _gravar (só a chave de serviço); receber, lista, detalhe e produtos
--       recriadas da 88; a regra plt_modelos_forma3d_ler em storage.objects. Nenhum dado. O caminho da forma dos 5 entra depois
--       pelo roteiro scripts/produtos/carga-3d-inicial.mjs — autorizado pelo dono em 23/12, 10:50.)
-- SESSAO-83 (23/12/2026 — Painel do vendedor: Meus clientes e Meus resultados; ⏳ só no ramo, espera o publicador):
-- 64. 20261223200000_plt_83_vendedor_clientes_resultados.sql  (o dado derivado em 4 tabelas da plataforma, RLS ligado sem
--       regra e acesso revogado: plt_vendedor_vendas (um por pedido: vendedor do Tiny, a pessoa, venda/cancelado/devolvido,
--       itens sem frete, o dia da entrega, a 1ª venda da pessoa), plt_vendedor_clientes (vendedor × pessoa), plt_vendedor_dia
--       (vendedor × dia) e plt_vendedor_pendentes; a maquinaria plt_privado.fn_vv_* (privada); GATILHOS NOVOS (nenhuma coluna
--       muda) em pedidos (plt_pedidos_vendedor_ins_del, plt_pedidos_vendedor_upd), clientes (plt_clientes_vendedor),
--       plt_pedidos_excluidos_tiny (plt_pedidos_excluidos_vendedor) e plt_cards (plt_cards_vendedor_entrega); as portas
--       plt_fn_vendedor_clientes, plt_fn_vendedor_cliente e plt_fn_vendedor_resultados (authenticated, com a permissão do
--       painel). DADO: só o preenchimento das tabelas novas (plt_privado.fn_vv_reconstruir no fim) — nada que existe muda.)
-- SESSAO-91 (23/12/2026 — "Não avisar" só com motivo; ✅ no banco real em 24/12/2026 01:43, pela fila; roda depois da 64, a da 83):
-- 65. 20261223210000_plt_91_nao_avisar_motivo.sql  (só estrutura: plt_programacoes + nao_avisar_motivo/_texto/_por/_em com o check
--       plt_programacoes_nao_avisar_motivo_ck e o índice de nao_avisar_por; plt_avisos_entrega + nao_avisar_motivo/_texto;
--       fn_nao_avisar_rotulo; a porta plt_fn_programacao_nao_avisar(card, marcar, motivo, texto) e a de dois parâmetros só
--       desmarcando; fn_logar_programacao, plt_fn_aviso_entrega_preparar e fn_aviso_selo recriadas da 80. Nenhum dado muda.)
-- SESSAO-93 (23/12/2026 — Fábrica › Produtos: o sistema puxa do FACTORY; 📦 no ramo):
-- 66. 20261224130000_plt_93_pecas_do_modelo.sql  (só estrutura: a origem puxada_factory na regra da versão (validada); a
--       tabela plt_modelo_pecas (uma linha por peça física, presa à versão, índice único versao_id+numero+copia) com a guarda
--       e o espião; receber (grava as peças) e lista (pendente_id) recriadas da 89; plt_fn_modelo_pecas (por cursor) e
--       plt_fn_modelos_aprovar (o aprovar em lote, pela porta do aprovar de um). Nenhum dado. As versões dos 68 móveis entram
--       depois pelo roteiro scripts/produtos/carga-puxada-factory.mjs — autorizado pelo dono em 23/12, 22:25 e 22:35.)
-- SESSAO-99 (28/12/2026 — Dashboard comercial: "Menos comprados" só com o catálogo; ✅ no banco real em 29/12/2026 17:33, pela fila; roda depois da 66):
-- 67. 20261228200000_plt_99_menos_comprados.sql  (o dado derivado em 4 tabelas da plataforma, RLS ligado sem regra e acesso
--       revogado: plt_comercial_itens_venda (um item de venda por linha, com o código do pedido), plt_comercial_itens_catalogo
--       (vezes e última venda por mês, código e nome; mes = 'tudo' = o período inteiro), plt_comercial_itens_codigo (por mês e
--       código, sem personalizado) e plt_comercial_itens_cat_pendentes; a maquinaria plt_privado.fn_comercial_cat_* e
--       fn_comercial_nome_norm (privada); GATILHO NOVO plt_comercial_vendas_catalogo em plt_comercial_vendas (nenhuma coluna
--       muda); a porta plt_fn_comercial_menos_comprados (authenticated, com a permissão do Dashboard comercial). DADO: só o
--       preenchimento das tabelas novas (plt_privado.fn_comercial_cat_reconstruir no fim) — nada que existe muda.)
-- SESSAO-97 (28/12/2026 — o saldo que não chegava ao Tiny, "Campo quantidade inválido"; ✅ no banco real em 29/12/2026 18:41, pela fila; roda depois da 67;
--       o carimbo é anterior ao da 99, mas foi ligada depois dela):
-- 68. 20261228100000_plt_97_saldo_tiny_entrada.sql  (plt_fn_tiny_estoque_leitura recriada da 76, mesma assinatura e permissões:
--       no ramo "a plataforma manda", alvo > 0 → balanço; alvo ≤ 0 → entrada (falta no Tiny) ou saída (sobra) da diferença —
--       nunca quantidade zero ou negativa. DADO autorizado pelo dono em 28/12: plt_webhooks.nome "Estoque de peças - teste" →
--       "Estoque de peças - troca de etapa" (só o nome). Nada mais muda.)
-- SESSAO-94 (24/12/2026 — a etiqueta da peça, com o QR abrindo o 3D; ✅ no banco real em 29/12/2026 22:14–22:18, pela fila; numerada depois da 97 e da 99, que entraram antes):
-- 70. 20261224140000_plt_94_etiquetas.sql  (só estrutura: plt_privado.fn_modelo_versao_das_pecas (a aprovada com peças;
--       sem ela, a mais nova com peças); a porta plt_fn_etiquetas_pecas(p_card_ids bigint[], p_modelo_id bigint) —
--       authenticated, uma leitura por impressão, até 100 cards, quem vê o card (fn_pode_ver_card) ou "ver modelos" pelo
--       modelo; plt_fn_modelo_forma3d recriada da 89 pedindo só cadastro ativo (não mais "ver modelos") e a regra do armário
--       plt_modelos_forma3d_ler recriada sem o "ver modelos". Nenhum dado; o registro de cada impressão
--       (pecas_etiquetas_impressas) nasce do uso, pela porta de registro que já existe.)
-- 69. 20261224135000_plt_94_catalogo.sql  (GERADO por scripts/permissoes/gerar.mjs: o catálogo com a chave nova
--       producao.card.imprimir_etiquetas (Produção › Dentro do card, nível operador) e o recálculo de
--       plt_usuarios.permissoes_efetivas (a projeção do cargo; só o Admin completo e o dono ganham a chave). Nenhum cargo muda.)
-- 71. 20261224150000_plt_94_cargos.sql  (DADO, autorizado pelo dono 28/12/2026 21:32 — "Sim, pode seguir": a chave
--       producao.card.imprimir_etiquetas em todo plt_cargos (tipo cargo, não arquivado, sem modo, sem '*') que tem
--       producao.quadro.ver ou producao.quadro.ver_todos; só acrescenta; o gatilho do cargo refaz permissoes_efetivas
--       (extras e tiradas intactos); um cargo_editado por cargo mudado em plt_logs_atividade. Idempotente.)
-- SESSAO-96 (24/12/2026 — o corte do FACTORY no card da SECC e da CNC; ✅ no ar 30/12/2026 (70 e 71 ligadas pela fila); mais-1 em 29/12: sobe DEPOIS da 93 e da 94):
-- 70. 20261224160000_plt_96_catalogo.sql  (GERADO por scripts/permissoes/gerar.mjs, por cima do da 94: o catálogo com a chave
--       nova producao.chapas.ligar (Produção › Chapas do corte, nível administrativo) e a das etiquetas da 94; o recálculo de
--       plt_usuarios.permissoes_efetivas — DADO autorizado pelo dono em 28/12/2026 21:32, "Sim, pode seguir": só os
--       administradores ganham a chave nova; nenhum cargo muda.)
-- 71. 20261224170000_plt_96_cortes.sql  (só estrutura: o escopo `cortes` em plt_chaves_api_escopo_ck; seis tabelas novas
--       plt_corte_projetos, plt_corte_versoes, plt_corte_chapas, plt_corte_fatos (nunca se apaga), plt_corte_ligacoes e
--       plt_corte_moveis, com as guardas e as projeções por gatilho; plt_privado.fn_espiao_tabelas recriada DA 93 (a das
--       peças) com as seis a mais; as portas da API (plt_fn_corte_*, só service_role) e as da tela (plt_fn_chapas_lista,
--       plt_fn_chapas_projeto, plt_fn_chapa_marcar, plt_fn_corte_ligar/desligar, plt_fn_cortes_fora, plt_fn_card_corte…);
--       plt_privado.fn_quadro_cards recriada da 20261211320000 com a chave `corte`; o armário privado plt-cortes com a regra
--       de leitura. Nenhum dado: os projetos entram depois pelo roteiro do PC — autorizado pelo dono em 23/12, 23:18.)
-- SESSAO-101 (29/12/2026 — o Comercial sem cancelados nem devolvidos; ✅ no banco real em 30/12/2026 19:44, pela fila):
-- 72. 20261229100000_plt_101_comercial_sem_cancelados.sql  (a regra única plt_privado.fn_estado_da_venda (venda / cancelado /
--       devolvido), usada também pelo Painel do vendedor (fn_vv_de); coluna nova plt_comercial_vendas.estado (com checagem e
--       índice parcial dos de fora — nenhuma linha sai da venda pronta, o disparo continua vendo tudo); as contas prontas
--       (mês, itens do mês, clientes, ordem da compra, "Menos comprados") somam só venda; o gatilho de pedidos ouve a situação
--       e os marcadores; 9 portas do Comercial recriadas com a marca RECRIADA DEPOIS DA TROCA (SESSAO-101), mesma forma;
--       duas portas novas plt_fn_comercial_numeros(jsonb) e plt_fn_comercial_vendas_cliente(text[],text,text), authenticated,
--       perguntam ao motor; vw_clientes_consolidados só com venda. DADO autorizado pelo dono em 29/12/2026 18:41 ("Sim,
--       mande"): o estado marcado em cada venda pronta e as contas prontas recalculadas (fn_comercial_reconstruir e
--       fn_comercial_cat_reconstruir no fim). Nada em pedidos, clientes, pedido_itens, listas de disparo ou Painel do vendedor.)
-- SESSAO-100 (29/12/2026 — a bolinha do setor nos cards de entrega e a "Outra opção" no "Não entregue"; ✅ no banco real em 30/12/2026 20:14, pela fila):
-- 73. 20261228210000_plt_100_outra_opcao.sql  (só estrutura: plt_fn_entrega_nao_realizada recriada da versão viva, mesma
--       assinatura e mesmos donos; p_motivo_id nulo só com o texto escrito (3 a 200), que vira o motivo do fato.)
-- 74. 20261228220000_plt_100_cores_e_bolinha.sql  (a trava plt_setores_cor_ck com os 12 nomes de plt_privado.fn_setor_cores();
--       a porta plt_fn_setor_cor_definir(bigint,text) (authenticated, nunca anon) com a Auditoria; o setor novo com a cor livre;
--       a regra plt_privado.fn_pedido_setores e a chave `setores` nas portas plt_fn_programadas, plt_fn_rotas (apagadas e
--       criadas, mesmos donos), plt_fn_programacao_candidatos e plt_fn_entregas_do_dia; o sinal ao vivo "setores".
--       DADO autorizado pelo dono em 28/12/2026 21:32 ("Mande novamente, precisamos subir hj"): a cor dos 11 setores, só
--       onde estava vazia — as outras colunas de plt_setores com a mesma impressão digital de antes.)
-- SESSAO-96c (30/12/2026 — o projeto de pedido encerrado sai da lista "a cortar"; ✅ no banco real em 30/12/2026 21:40, pela fila):
-- 75. 20261230100000_plt_96c_chapas_encerradas.sql  (só estrutura: a visão plt_privado.vw_corte_encerrado (a regra única,
--       D-890 ⏳: projeto, motivo entregue | cancelado | concluido, nulo = aberto; sem grant); plt_fn_chapas_lista,
--       plt_fn_chapas_projeto e plt_fn_card_corte recriadas da 20261224170000 (mesmas assinaturas e grants) com o
--       encerrado fora da lista e da ocupação e a chave "encerrado". Nenhum dado: nenhuma chapa, nenhum fato, nenhuma marca.)
