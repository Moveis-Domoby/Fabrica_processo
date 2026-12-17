-- ============================================================================
-- SESSAO-77 · O disparo sai direto pela Interleads
--
-- Só ESTRUTURA: nenhuma linha existente é gravada, mudada ou apagada, e nenhuma
-- linha nova nasce aqui. As listas de hoje ficam com modelo e atendimento nulos
-- (= sem modelo: se disparassem, sairiam pelo caminho antigo).
--
--   1. listas_disparo          + modelo, atendimento (o que a tela escolhe)
--   2. listas_disparo_membros  + os 3 números da Interleads (contato, conversa, mensagem)
--   3. plt_interleads_config   o segredo do endereço que recebe as respostas
--
-- Nenhum tipo de evento novo. Idempotente: roda duas vezes sem erro.
-- ============================================================================
set local lock_timeout = '5s';

-- ----------------------------------------------------------------------------
-- 1 · A lista: o modelo aprovado e quem atende
-- ----------------------------------------------------------------------------
alter table public.listas_disparo
  add column if not exists modelo      jsonb,
  add column if not exists atendimento jsonb;

alter table public.listas_disparo drop constraint if exists listas_disparo_modelo_ck;
alter table public.listas_disparo add  constraint listas_disparo_modelo_ck
  check (modelo is null or jsonb_typeof(modelo) = 'object');
alter table public.listas_disparo drop constraint if exists listas_disparo_atendimento_ck;
alter table public.listas_disparo add  constraint listas_disparo_atendimento_ck
  check (atendimento is null or jsonb_typeof(atendimento) = 'object');

comment on column public.listas_disparo.modelo is
  'SESSAO-77: o modelo aprovado pela Meta que esta lista dispara pela Interleads: { nome, idioma, categoria, texto, variaveis: { "<var>": { fonte: primeiro_nome | nome_completo | texto, valor? } } }. Nulo = sem modelo (o servidor usa o caminho antigo, DataCrazy; a tela não dispara).';
comment on column public.listas_disparo.atendimento is
  'SESSAO-77: { etiquetas_envio: [], resposta: { quem: vendedor | pessoa | time | ninguem, pessoa_id?, time_id?, reserva_time_id?, etiquetas: [] } } + os nomes do momento da escolha (pessoa_nome, time_nome, reserva_time_nome), só para mostrar. Nulo = ninguém e sem etiquetas. Aplicado quando o cliente RESPONDE (as etiquetas_envio, no envio).';

-- ----------------------------------------------------------------------------
-- 2 · O membro: os números dele na Interleads
-- ----------------------------------------------------------------------------
alter table public.listas_disparo_membros
  add column if not exists interleads_contato_id  bigint,
  add column if not exists interleads_conversa_id bigint,
  add column if not exists interleads_mensagem_id bigint;

comment on column public.listas_disparo_membros.interleads_contato_id is
  'SESSAO-77: o contato na Interleads. Num membro que AGUARDA ENVIO: a tentativa anterior caiu no meio — a próxima confere se a mensagem já saiu antes de mandar.';
comment on column public.listas_disparo_membros.interleads_conversa_id is
  'SESSAO-77: a conversa na Interleads (casa a resposta do cliente e abre pelo histórico).';
comment on column public.listas_disparo_membros.interleads_mensagem_id is
  'SESSAO-77: a mensagem enviada na Interleads (casa o aviso de "não entregue").';

create index if not exists listas_disparo_membros_conversa_idx
  on public.listas_disparo_membros (interleads_conversa_id) where interleads_conversa_id is not null;
create index if not exists listas_disparo_membros_mensagem_idx
  on public.listas_disparo_membros (interleads_mensagem_id) where interleads_mensagem_id is not null;

-- ----------------------------------------------------------------------------
-- 3 · O segredo do endereço das respostas (uma linha, só o servidor)
--
-- Nenhuma tabela existente serve: tiny_auth é o cofre do token do Tiny e as
-- plt_*_config são de outro assunto (a do push tem o mesmo molde). RLS ligado SEM
-- regra e sem acesso para quem está logado: nem o admin lê pelo navegador. A linha
-- nasce quando o administrador liga as respostas.
-- ----------------------------------------------------------------------------
create table if not exists public.plt_interleads_config (
  id              smallint    primary key default 1,
  segredo_webhook text,
  webhook_id      bigint,
  ligado_em       timestamptz,
  ligado_por      uuid        references public.plt_usuarios(id) on delete set null,
  constraint plt_interleads_config_um_ck check (id = 1)
);
comment on table public.plt_interleads_config is
  'SESSAO-77: as respostas da Interleads (uma linha). segredo_webhook = o ?k= do endereço que a Interleads chama; webhook_id = o número do NOSSO webhook lá. Tudo nulo ou sem linha = respostas desligadas. RLS ligado SEM regra, de propósito: só o servidor lê e grava.';

create index if not exists plt_interleads_config_ligado_por_idx
  on public.plt_interleads_config (ligado_por);

alter table public.plt_interleads_config enable row level security;
revoke all on public.plt_interleads_config from public, anon, authenticated;
