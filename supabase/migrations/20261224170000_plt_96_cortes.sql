-- ============================================================================
-- SESSAO-96 · O CORTE NO CARD: AS CHAPAS DO FACTORY NA SECC E NA CNC, E A
-- "CHAPA CORTADA" NO TABLET.
-- Vem depois da 89 (20261223100000), da 83 (20261223200000), da 91
-- (20261223210000), da 93 (20261224130000) e da 94 (20261224135000…150000).
-- O catálogo da 96 (20261224160000) vem antes desta. (SESSAO-96 mais-1: carimbos
-- trocados de 20261224100000/110000 para depois da 93 e da 94.)
--
-- Só ESTRUTURA (nenhuma linha que já existe muda; os projetos entram depois pela
-- porta da API ou pelo roteiro do PC — a carga autorizada pelo dono em 23/12, 23:18):
--   1 · o escopo novo `cortes` na chave da API (a regra que limita os escopos);
--   2 · seis tabelas novas (D-47: nenhuma existente serve — ver a decisão da 96):
--       plt_corte_projetos (um por código do FACTORY — o "fora do sistema" é só o
--       código e o nome), plt_corte_versoes (uma por conteúdo novo: a impressão, o
--       lugar do pesado no armário, um resumo pequeno), plt_corte_chapas (uma por
--       chapa com peça da versão: o LEVE; a marca de cortada é PROJEÇÃO dos fatos),
--       plt_corte_fatos (cortada · desfeita · plano conferido — nunca se apaga),
--       plt_corte_ligacoes (o projeto e o pedido: pelo nome ou à mão; desligar não
--       apaga) e plt_corte_moveis (qual móvel do projeto é qual card — uma pessoa
--       confirma);
--   3 · as seis no modo espião (a marca, o guarda e a limpeza);
--   4 · as portas da API (só a chave de serviço) e as da tela (quem está logado);
--   5 · o quadro ganha o resumo do corte de cada card NA MESMA leitura
--       (fn_quadro_cards recriada da versão viva, 20261211320000, com uma chave a mais);
--   6 · o armário privado `plt-cortes` (o desenho das chapas e as peças, compactado,
--       um por versão) com a regra de leitura de quem vê as chapas.
--
-- ⚠️ `plt_cards.corte_em` é o corte do TEMPO (não tem nada a ver com cortar chapa):
--    nada aqui usa esse nome. As tabelas da integração NÃO se alteram (a ligação com o
--    pedido mora em tabela própria, sem chave estrangeira para `pedidos`).
-- ============================================================================
set local lock_timeout = '5s';

-- ------------------------------------------------- 1 · o escopo `cortes`
alter table public.plt_chaves_api drop constraint if exists plt_chaves_api_escopo_ck;
alter table public.plt_chaves_api
  add constraint plt_chaves_api_escopo_ck check (escopo in ('leitura', 'escrita', 'modelos', 'cortes')) not valid;
alter table public.plt_chaves_api validate constraint plt_chaves_api_escopo_ck;
comment on column public.plt_chaves_api.escopo is
  'leitura = só GET nas rotas antigas · escrita = tudo nas rotas antigas · modelos (SESSAO-88) = SÓ as rotas /modelos · cortes (SESSAO-96) = SÓ a rota /cortes (os projetos de corte do FACTORY). Fechado nos dois sentidos na função api.';

-- ------------------------------------------------- 2 · as tabelas
create table if not exists public.plt_corte_projetos (
  id               bigint generated always as identity primary key,
  codigo           text not null,
  nome             text not null,
  pasta            text,
  situacao         text not null default 'fora',
  tipo             text,
  sugestao         text,
  aceito_tipo      text,
  aceito_por       uuid references public.plt_usuarios (id),
  aceito_em        timestamptz,
  versao_atual_id  bigint,
  recebido_em      timestamptz,
  visto_em         timestamptz not null default now(),
  criado_em        timestamptz not null default now(),
  constraint plt_corte_projetos_codigo_ck check (codigo ~ '^[0-9A-Za-z-]{1,20}$'),
  constraint plt_corte_projetos_nome_ck check (length(nome) between 1 and 200),
  constraint plt_corte_projetos_pasta_ck check (pasta is null or length(pasta) <= 120),
  constraint plt_corte_projetos_situacao_ck check (situacao in ('dentro', 'fora')),
  constraint plt_corte_projetos_tipo_ck check (tipo is null or tipo in ('pedido', 'minimarcenaria')),
  constraint plt_corte_projetos_sugestao_ck check (sugestao is null or sugestao = 'minimarcenaria'),
  constraint plt_corte_projetos_aceito_ck check (aceito_tipo is null or aceito_tipo in ('pedido', 'minimarcenaria'))
);
create unique index if not exists plt_corte_projetos_codigo_uq on public.plt_corte_projetos (codigo);
create index if not exists plt_corte_projetos_dentro_idx on public.plt_corte_projetos (recebido_em desc, id desc) where situacao = 'dentro';
create index if not exists plt_corte_projetos_fora_idx on public.plt_corte_projetos (visto_em desc, id desc) where situacao = 'fora';
create index if not exists plt_corte_projetos_versao_idx on public.plt_corte_projetos (versao_atual_id) where versao_atual_id is not null;
create index if not exists plt_corte_projetos_aceito_por_idx on public.plt_corte_projetos (aceito_por) where aceito_por is not null;
alter table public.plt_corte_projetos enable row level security;
revoke all on public.plt_corte_projetos from anon, authenticated;
comment on table public.plt_corte_projetos is
  'SESSAO-96: um projeto de corte do FACTORY por código. "fora" = só o código e o nome (nada das peças); "dentro" = pedido nosso ou Minimarcenaria. versao_atual_id, recebido_em, situacao e tipo dos de dentro são projeção das versões (gatilho).';

create table if not exists public.plt_corte_versoes (
  id               bigint generated always as identity primary key,
  projeto_id       bigint not null references public.plt_corte_projetos (id),
  versao           integer not null,
  tipo             text not null,
  impressao        text not null,
  tamanho_bytes    integer not null,
  arquivo_caminho  text not null,
  arquivo_hora     timestamptz,
  resumo           jsonb not null default '{}'::jsonb,
  origem           text not null default 'factory',
  chave_id         bigint references public.plt_chaves_api (id),
  recebida_em      timestamptz not null default now(),
  constraint plt_corte_versoes_versao_ck check (versao >= 1),
  constraint plt_corte_versoes_tipo_ck check (tipo in ('pedido', 'minimarcenaria')),
  constraint plt_corte_versoes_impressao_ck check (impressao ~ '^[0-9a-f]{64}$'),
  constraint plt_corte_versoes_tamanho_ck check (tamanho_bytes between 1 and 4194304),
  constraint plt_corte_versoes_caminho_ck check (arquivo_caminho ~ '^projetos/[0-9A-Za-z-]{1,20}/[0-9a-f]{32}\.json\.gz$'),
  constraint plt_corte_versoes_resumo_ck check (pg_column_size(resumo) <= 16384),
  constraint plt_corte_versoes_origem_ck check (origem in ('factory', 'carga', 'teste'))
);
create unique index if not exists plt_corte_versoes_projeto_versao_uq on public.plt_corte_versoes (projeto_id, versao);
create index if not exists plt_corte_versoes_caminho_idx on public.plt_corte_versoes (arquivo_caminho);
create index if not exists plt_corte_versoes_chave_idx on public.plt_corte_versoes (chave_id) where chave_id is not null;
alter table public.plt_corte_versoes enable row level security;
revoke all on public.plt_corte_versoes from anon, authenticated;
comment on table public.plt_corte_versoes is
  'SESSAO-96: uma versão por conteúdo novo do projeto (a impressão digital). O pesado (desenho das chapas e as peças) mora no armário privado plt-cortes, no arquivo_caminho. Nunca muda nem se apaga.';

create table if not exists public.plt_corte_chapas (
  id               bigint generated always as identity primary key,
  versao_id        bigint not null references public.plt_corte_versoes (id),
  maquina          text not null,
  ordem            integer not null,
  numero           integer not null,
  material         text not null,
  espessura        numeric(6, 1) not null,
  largura          numeric(8, 1) not null,
  altura           numeric(8, 1) not null,
  sobra            boolean not null default false,
  pecas            integer not null,
  tempo_s          numeric(10, 1),
  moveis           text[] not null default '{}',
  sobra_texto      text,
  cortada_em       timestamptz,
  cortada_por      uuid references public.plt_usuarios (id),
  constraint plt_corte_chapas_maquina_ck check (maquina in ('cnc', 'sec')),
  constraint plt_corte_chapas_ordem_ck check (ordem between 1 and 500),
  constraint plt_corte_chapas_pecas_ck check (pecas between 1 and 2000),
  constraint plt_corte_chapas_moveis_ck check (cardinality(moveis) <= 200),
  constraint plt_corte_chapas_texto_ck check (length(material) <= 80 and (sobra_texto is null or length(sobra_texto) <= 80))
);
create unique index if not exists plt_corte_chapas_versao_ordem_uq on public.plt_corte_chapas (versao_id, maquina, ordem);
create index if not exists plt_corte_chapas_cortada_por_idx on public.plt_corte_chapas (cortada_por) where cortada_por is not null;
create index if not exists plt_corte_chapas_moveis_idx on public.plt_corte_chapas using gin (moveis);
alter table public.plt_corte_chapas enable row level security;
revoke all on public.plt_corte_chapas from anon, authenticated;
comment on table public.plt_corte_chapas is
  'SESSAO-96: uma linha por chapa COM peça da versão (o leve). O conteúdo nunca muda; cortada_em e cortada_por são projeção dos fatos (gatilho). O tempo é PREVISTO (o FACTORY não mede).';

create table if not exists public.plt_corte_fatos (
  id           bigint generated always as identity primary key,
  versao_id    bigint not null references public.plt_corte_versoes (id),
  chapa_id     bigint references public.plt_corte_chapas (id),
  tipo         text not null,
  usuario_id   uuid references public.plt_usuarios (id),
  sessao_id    uuid references public.plt_usuarios (id),
  setor_id     bigint references public.plt_setores (id),
  ocorrido_em  timestamptz not null default now(),
  constraint plt_corte_fatos_tipo_ck check (tipo in ('chapa_cortada', 'chapa_desfeita', 'plano_conferido')),
  constraint plt_corte_fatos_chapa_ck check ((tipo = 'plano_conferido') = (chapa_id is null))
);
create index if not exists plt_corte_fatos_versao_idx on public.plt_corte_fatos (versao_id, ocorrido_em desc);
create index if not exists plt_corte_fatos_chapa_idx on public.plt_corte_fatos (chapa_id, ocorrido_em desc) where chapa_id is not null;
create index if not exists plt_corte_fatos_usuario_idx on public.plt_corte_fatos (usuario_id) where usuario_id is not null;
create index if not exists plt_corte_fatos_sessao_idx on public.plt_corte_fatos (sessao_id) where sessao_id is not null;
create index if not exists plt_corte_fatos_setor_idx on public.plt_corte_fatos (setor_id) where setor_id is not null;
alter table public.plt_corte_fatos enable row level security;
revoke all on public.plt_corte_fatos from anon, authenticated;
comment on table public.plt_corte_fatos is
  'SESSAO-96: os fatos do corte (chapa cortada, desfeita, plano conferido). Nunca se edita nem se apaga: marcou errado, "Desfazer" é um fato novo.';

create table if not exists public.plt_corte_ligacoes (
  id              bigint generated always as identity primary key,
  projeto_id      bigint not null references public.plt_corte_projetos (id),
  pedido_id       bigint not null,
  pedido_numero   integer not null,
  pelo_nome       boolean not null default false,
  ligado_por      uuid references public.plt_usuarios (id),
  ligado_em       timestamptz not null default now(),
  desligado_por   uuid references public.plt_usuarios (id),
  desligado_em    timestamptz
);
create unique index if not exists plt_corte_ligacoes_viva_uq on public.plt_corte_ligacoes (projeto_id, pedido_id) where desligado_em is null;
create index if not exists plt_corte_ligacoes_pedido_idx on public.plt_corte_ligacoes (pedido_id) where desligado_em is null;
create index if not exists plt_corte_ligacoes_projeto_idx on public.plt_corte_ligacoes (projeto_id, pedido_id);
create index if not exists plt_corte_ligacoes_ligado_por_idx on public.plt_corte_ligacoes (ligado_por) where ligado_por is not null;
create index if not exists plt_corte_ligacoes_desligado_por_idx on public.plt_corte_ligacoes (desligado_por) where desligado_por is not null;
alter table public.plt_corte_ligacoes enable row level security;
revoke all on public.plt_corte_ligacoes from anon, authenticated;
comment on table public.plt_corte_ligacoes is
  'SESSAO-96: o projeto de corte e o pedido (vários para vários). pelo_nome = ligou sozinho pelo número no nome. Desligar só grava desligado_* (a ligação desfeita à mão não volta sozinha).';

create table if not exists public.plt_corte_moveis (
  id              bigint generated always as identity primary key,
  projeto_id      bigint not null references public.plt_corte_projetos (id),
  movel_chave     text not null,
  card_id         bigint not null references public.plt_cards (id),
  confirmado_por  uuid references public.plt_usuarios (id),
  confirmado_em   timestamptz not null default now(),
  desfeito_por    uuid references public.plt_usuarios (id),
  desfeito_em     timestamptz,
  constraint plt_corte_moveis_chave_ck check (movel_chave ~ '^[0-9A-Za-z_-]{1,60}$')
);
create unique index if not exists plt_corte_moveis_movel_uq on public.plt_corte_moveis (projeto_id, movel_chave) where desfeito_em is null;
create unique index if not exists plt_corte_moveis_card_uq on public.plt_corte_moveis (card_id, projeto_id) where desfeito_em is null;
create index if not exists plt_corte_moveis_card_idx on public.plt_corte_moveis (card_id);
create index if not exists plt_corte_moveis_confirmado_idx on public.plt_corte_moveis (confirmado_por) where confirmado_por is not null;
create index if not exists plt_corte_moveis_desfeito_idx on public.plt_corte_moveis (desfeito_por) where desfeito_por is not null;
alter table public.plt_corte_moveis enable row level security;
revoke all on public.plt_corte_moveis from anon, authenticated;
comment on table public.plt_corte_moveis is
  'SESSAO-96: qual móvel do projeto (o começo do v3) é qual card. Só uma pessoa confirma; sem confirmação, o card mostra o projeto inteiro. Desfazer só grava desfeito_*.';

-- a projeção da versão atual (as duas tabelas já existem aqui)
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'plt_corte_projetos_versao_fk') then
    alter table public.plt_corte_projetos
      add constraint plt_corte_projetos_versao_fk foreign key (versao_atual_id) references public.plt_corte_versoes (id);
  end if;
end $$;

-- ------------------------------------------------- 3 · o modo espião
-- Recriada da versão da 93 (20261224130000: a da 88 + a tabela das peças) com SEIS linhas a mais.
-- (SESSAO-96 mais-1: antes partia da 88 e apagaria a linha das peças da 93.)
create or replace function plt_privado.fn_espiao_tabelas()
returns table (tabela text, coluna_pai text, tabela_pai text)
language sql immutable set search_path = '' as $$
  values
    ('plt_cards', null, null),
    ('plt_eventos', 'card_id', 'plt_cards'),
    ('plt_anexos', 'card_id', 'plt_cards'),
    ('plt_card_mensagens', 'card_id', 'plt_cards'),
    ('plt_auxilios', 'card_id', 'plt_cards'),
    ('plt_campos_valores', 'card_id', 'plt_cards'),
    ('plt_programacoes', 'card_id', 'plt_cards'),
    ('plt_tarefas', 'card_id', 'plt_cards'),
    ('plt_notificacoes', 'card_id', 'plt_cards'),
    ('plt_logs_atividade', null, null),
    ('plt_programacao_equipes', null, null),
    ('plt_paradas_avulsas', null, null),
    ('plt_chat_conversas', null, null),
    ('plt_chat_participantes', 'conversa_id', 'plt_chat_conversas'),
    ('plt_chat_mensagens', 'conversa_id', 'plt_chat_conversas'),
    ('plt_chat_arquivos', 'conversa_id', 'plt_chat_conversas'),
    ('plt_chat_fixadas', 'conversa_id', 'plt_chat_conversas'),
    ('plt_chat_reacoes', 'mensagem_id', 'plt_chat_mensagens'),
    ('plt_chat_votos', 'mensagem_id', 'plt_chat_mensagens'),
    ('plt_chat_versoes', 'mensagem_id', 'plt_chat_mensagens'),
    ('plt_chat_ciencias', 'mensagem_id', 'plt_chat_mensagens'),
    ('plt_chat_favoritas', 'mensagem_id', 'plt_chat_mensagens'),
    ('plt_chat_ouvidos', 'mensagem_id', 'plt_chat_mensagens'),
    ('listas_disparo', null, null),
    ('listas_disparo_membros', 'lista_id', 'listas_disparo'),
    ('listas_disparo_eventos', 'lista_id', 'listas_disparo'),
    ('plt_metas', null, null),
    ('plt_metas_eventos', 'meta_id', 'plt_metas'),
    ('plt_sugestoes', null, null),
    ('plt_sugestao_fatos', 'sugestao_id', 'plt_sugestoes'),
    ('plt_presenca_eventos', null, null),
    -- SESSAO-82b: o pedido de vaga e a história dele
    ('plt_vagas', null, null),
    ('plt_vagas_fatos', 'vaga_id', 'plt_vagas'),
    -- SESSAO-88: o modelo, as versões e a ligação com o produto do Tiny
    ('plt_modelos', null, null),
    ('plt_modelo_versoes', 'modelo_id', 'plt_modelos'),
    ('plt_modelo_produtos', 'modelo_id', 'plt_modelos'),
    -- SESSAO-93: as peças da versão (uma linha por peça física)
    ('plt_modelo_pecas', 'versao_id', 'plt_modelo_versoes'),
    -- SESSAO-96: os projetos de corte do FACTORY, as chapas, os fatos e as ligações
    ('plt_corte_projetos', null, null),
    ('plt_corte_versoes', 'projeto_id', 'plt_corte_projetos'),
    ('plt_corte_chapas', 'versao_id', 'plt_corte_versoes'),
    ('plt_corte_fatos', 'versao_id', 'plt_corte_versoes'),
    ('plt_corte_ligacoes', 'projeto_id', 'plt_corte_projetos'),
    ('plt_corte_moveis', 'projeto_id', 'plt_corte_projetos')
$$;
revoke all on function plt_privado.fn_espiao_tabelas() from public, anon, authenticated;

do $$
declare
  r record;
begin
  for r in select * from plt_privado.fn_espiao_tabelas()
            where tabela like 'plt_corte_%' loop
    execute format('alter table public.%I add column if not exists espiao uuid', r.tabela);
    execute format('alter table public.%I alter column espiao set default public.plt_espiao_marca()', r.tabela);
    execute format('create index if not exists %I on public.%I (espiao) where espiao is not null', r.tabela || '_espiao_idx', r.tabela);
    execute format('comment on column public.%I.espiao is %L', r.tabela,
      'SESSAO-75: o teste do modo espião que gravou esta linha (nulo = o real). Ganha sozinha dentro do teste; some ao encerrar.');
    execute format('drop trigger if exists plt_espiao_guarda on public.%I', r.tabela);
    if r.coluna_pai is null then
      execute format('create trigger plt_espiao_guarda before insert or update or delete on public.%I
                        for each row execute function plt_privado.fn_espiao_guarda()', r.tabela);
    else
      execute format('create trigger plt_espiao_guarda before insert or update or delete on public.%I
                        for each row execute function plt_privado.fn_espiao_guarda(%L, %L)', r.tabela, r.coluna_pai, r.tabela_pai);
    end if;
    -- (sem regra de leitura: as seis são fechadas — só as portas leem, e filtram)
  end loop;
end $$;

-- ------------------------------------------------- as travas (M-14: gatilho, vale até para a chave de serviço)
-- A versão nunca muda nem se apaga.
create or replace function plt_privado.fn_corte_versao_guarda()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if tg_op = 'DELETE' and old.espiao is not null and current_setting('plt.espiao_limpeza', true) = 'on' then
    return old;
  end if;
  if tg_op = 'DELETE' then
    raise exception 'A versão de um projeto de corte não se apaga.' using errcode = 'check_violation';
  end if;
  raise exception 'A versão de um projeto de corte não muda: conteúdo novo vira versão nova.' using errcode = 'check_violation';
end;
$$;
revoke all on function plt_privado.fn_corte_versao_guarda() from public, anon, authenticated;
drop trigger if exists plt_corte_versoes_guarda on public.plt_corte_versoes;
create trigger plt_corte_versoes_guarda before update or delete on public.plt_corte_versoes
  for each row execute function plt_privado.fn_corte_versao_guarda();

-- A chapa: o conteúdo nunca muda; só a projeção da marca (que só o gatilho dos fatos escreve).
create or replace function plt_privado.fn_corte_chapa_guarda()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if tg_op = 'DELETE' and old.espiao is not null and current_setting('plt.espiao_limpeza', true) = 'on' then
    return old;
  end if;
  if tg_op = 'DELETE' then
    raise exception 'A chapa de um projeto de corte não se apaga.' using errcode = 'check_violation';
  end if;
  if coalesce(current_setting('plt.corte_projetando', true), '') <> 'on'
     or (new.versao_id, new.maquina, new.ordem, new.numero, new.material, new.espessura, new.largura, new.altura,
         new.sobra, new.pecas, new.tempo_s, new.moveis, new.sobra_texto)
        is distinct from
        (old.versao_id, old.maquina, old.ordem, old.numero, old.material, old.espessura, old.largura, old.altura,
         old.sobra, old.pecas, old.tempo_s, old.moveis, old.sobra_texto) then
    raise exception 'A chapa não muda: marcar e desfazer são fatos novos.' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;
revoke all on function plt_privado.fn_corte_chapa_guarda() from public, anon, authenticated;
drop trigger if exists plt_corte_chapas_guarda on public.plt_corte_chapas;
create trigger plt_corte_chapas_guarda before update or delete on public.plt_corte_chapas
  for each row execute function plt_privado.fn_corte_chapa_guarda();

-- Os fatos: append-only (regra 5).
create or replace function plt_privado.fn_corte_fato_guarda()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if tg_op = 'DELETE' and old.espiao is not null and current_setting('plt.espiao_limpeza', true) = 'on' then
    return old;
  end if;
  raise exception 'Os fatos do corte não se editam nem se apagam: a correção é um fato novo.' using errcode = 'check_violation';
end;
$$;
revoke all on function plt_privado.fn_corte_fato_guarda() from public, anon, authenticated;
drop trigger if exists plt_corte_fatos_guarda on public.plt_corte_fatos;
create trigger plt_corte_fatos_guarda before update or delete on public.plt_corte_fatos
  for each row execute function plt_privado.fn_corte_fato_guarda();

-- A ligação e o móvel do card: só se desfazem (uma vez); nunca se apagam.
create or replace function plt_privado.fn_corte_ligacao_guarda()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if tg_op = 'DELETE' and old.espiao is not null and current_setting('plt.espiao_limpeza', true) = 'on' then
    return old;
  end if;
  if tg_op = 'DELETE' then
    raise exception 'A ligação não se apaga: desligue.' using errcode = 'check_violation';
  end if;
  if tg_table_name = 'plt_corte_ligacoes' then
    if old.desligado_em is not null
       or (new.projeto_id, new.pedido_id, new.pedido_numero, new.pelo_nome, new.ligado_por, new.ligado_em)
          is distinct from (old.projeto_id, old.pedido_id, old.pedido_numero, old.pelo_nome, old.ligado_por, old.ligado_em) then
      raise exception 'A ligação só se desliga, uma vez.' using errcode = 'check_violation';
    end if;
  else
    if old.desfeito_em is not null
       or (new.projeto_id, new.movel_chave, new.card_id, new.confirmado_por, new.confirmado_em)
          is distinct from (old.projeto_id, old.movel_chave, old.card_id, old.confirmado_por, old.confirmado_em) then
      raise exception 'A confirmação do móvel só se desfaz, uma vez.' using errcode = 'check_violation';
    end if;
  end if;
  return new;
end;
$$;
revoke all on function plt_privado.fn_corte_ligacao_guarda() from public, anon, authenticated;
drop trigger if exists plt_corte_ligacoes_guarda on public.plt_corte_ligacoes;
create trigger plt_corte_ligacoes_guarda before update or delete on public.plt_corte_ligacoes
  for each row execute function plt_privado.fn_corte_ligacao_guarda();
drop trigger if exists plt_corte_moveis_guarda on public.plt_corte_moveis;
create trigger plt_corte_moveis_guarda before update or delete on public.plt_corte_moveis
  for each row execute function plt_privado.fn_corte_ligacao_guarda();

-- O projeto não se apaga.
create or replace function plt_privado.fn_corte_projeto_guarda()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if old.espiao is not null and current_setting('plt.espiao_limpeza', true) = 'on' then
    return old;
  end if;
  raise exception 'O projeto de corte não se apaga.' using errcode = 'check_violation';
end;
$$;
revoke all on function plt_privado.fn_corte_projeto_guarda() from public, anon, authenticated;
drop trigger if exists plt_corte_projetos_guarda on public.plt_corte_projetos;
create trigger plt_corte_projetos_guarda before delete on public.plt_corte_projetos
  for each row execute function plt_privado.fn_corte_projeto_guarda();

-- ------------------------------------------------- as projeções (M-13: só por gatilho)
-- A versão nova vira a atual do projeto (e o projeto passa a "dentro").
create or replace function plt_privado.fn_corte_versao_projetar()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  update public.plt_corte_projetos p
     set versao_atual_id = new.id, recebido_em = new.recebida_em, situacao = 'dentro', tipo = new.tipo, sugestao = null
   where p.id = new.projeto_id;
  return new;
end;
$$;
revoke all on function plt_privado.fn_corte_versao_projetar() from public, anon, authenticated;
drop trigger if exists plt_corte_versoes_projetar on public.plt_corte_versoes;
create trigger plt_corte_versoes_projetar after insert on public.plt_corte_versoes
  for each row execute function plt_privado.fn_corte_versao_projetar();

-- O fato da chapa vira a marca dela.
create or replace function plt_privado.fn_corte_fato_projetar()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.chapa_id is null then
    return new;
  end if;
  perform set_config('plt.corte_projetando', 'on', true);
  if new.tipo = 'chapa_cortada' then
    update public.plt_corte_chapas c
       set cortada_em = new.ocorrido_em, cortada_por = new.usuario_id
     where c.id = new.chapa_id;
  elsif new.tipo = 'chapa_desfeita' then
    update public.plt_corte_chapas c
       set cortada_em = null, cortada_por = null
     where c.id = new.chapa_id;
  end if;
  perform set_config('plt.corte_projetando', '', true);
  return new;
end;
$$;
revoke all on function plt_privado.fn_corte_fato_projetar() from public, anon, authenticated;
drop trigger if exists plt_corte_fatos_projetar on public.plt_corte_fatos;
create trigger plt_corte_fatos_projetar after insert on public.plt_corte_fatos
  for each row execute function plt_privado.fn_corte_fato_projetar();

-- ------------------------------------------------- funções de apoio (privadas)
-- O setor de cada máquina (pelo código estável do setor: 'cnc' e 'secc').
create or replace function plt_privado.fn_corte_setor_da_maquina(p_maquina text)
returns bigint
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select s.id from public.plt_setores s
   where s.codigo = case p_maquina when 'cnc' then 'cnc' when 'sec' then 'secc' end
   limit 1;
$$;
revoke all on function plt_privado.fn_corte_setor_da_maquina(text) from public, anon, authenticated;

-- Quem vê as chapas de uma máquina: quem vê o quadro do setor dela.
create or replace function plt_privado.fn_corte_pode_ver(p_maquina text)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select coalesce(plt_privado.fn_pode_ver_quadro(plt_privado.fn_corte_setor_da_maquina(p_maquina)), false);
$$;
revoke all on function plt_privado.fn_corte_pode_ver(text) from public, anon, authenticated;

-- Quem liga o projeto ao pedido: quem libera no PCP, os admins e quem recebe a permissão (D-807 ⏳).
create or replace function plt_privado.fn_corte_pode_ligar()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select plt_privado.fn_pode_alguma(array['producao.chapas.ligar', 'pcp.pedido.liberar']);
$$;
revoke all on function plt_privado.fn_corte_pode_ligar() from public, anon, authenticated;

-- Quem vê algum corte (o armário e o bloco do card): as chapas de uma das máquinas ou o ligar.
create or replace function plt_privado.fn_corte_pode_algum()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select plt_privado.fn_corte_pode_ver('cnc') or plt_privado.fn_corte_pode_ver('sec') or plt_privado.fn_corte_pode_ligar();
$$;
revoke all on function plt_privado.fn_corte_pode_algum() from public, anon, authenticated;

-- O sinal ao vivo: as telas das chapas e os quadros das duas máquinas relêem.
create or replace function plt_privado.fn_corte_avisar(p_maquina text)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_setor bigint;
begin
  for v_setor in
    select plt_privado.fn_corte_setor_da_maquina(m)
      from unnest(case when p_maquina is null then array['cnc', 'sec'] else array[p_maquina] end) m
  loop
    if v_setor is not null then
      perform plt_privado.fn_avisar('setor_' || v_setor);
    end if;
  end loop;
end;
$$;
revoke all on function plt_privado.fn_corte_avisar(text) from public, anon, authenticated;

-- O aviso "o plano mudou depois de N chapas cortadas": as chapas marcadas nas versões
-- de antes da atual, enquanto ninguém conferiu a atual.
create or replace function plt_privado.fn_corte_plano_mudou(p_projeto_id bigint)
returns integer
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select case
           when p.versao_atual_id is null then 0
           when exists (select 1 from public.plt_corte_fatos f
                         where f.versao_id = p.versao_atual_id and f.tipo = 'plano_conferido'
                           and (f.espiao is null or f.espiao = plt_privado.fn_espiao_atual())) then 0
           else (select count(*)::int
                   from public.plt_corte_versoes v
                   join public.plt_corte_chapas c on c.versao_id = v.id
                  where v.projeto_id = p.id and v.id <> p.versao_atual_id and c.cortada_em is not null
                    and (v.espiao is null or v.espiao = plt_privado.fn_espiao_atual())
                    and (c.espiao is null or c.espiao = plt_privado.fn_espiao_atual()))
         end
    from public.plt_corte_projetos p
   where p.id = p_projeto_id and (p.espiao is null or p.espiao = plt_privado.fn_espiao_atual());
$$;
revoke all on function plt_privado.fn_corte_plano_mudou(bigint) from public, anon, authenticated;

-- O resumo do corte de cada card (o quadro, numa chamada por página): os projetos
-- ligados ao pedido do card; quando uma pessoa confirmou qual móvel é o card, só as
-- chapas que levam peça dele. Por máquina: [chapas, cortadas, tempo previsto em s].
create or replace function plt_privado.fn_corte_dos_cards(p_ids bigint[])
returns table (card_id bigint, corte jsonb)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  with cs as (
    select c.id, c.pedido_id
      from public.plt_cards c
     where c.id = any (p_ids) and c.pedido_id is not null and c.tipo = 'unidade'
       and (c.espiao is null or c.espiao = plt_privado.fn_espiao_atual())
  ),
  pj as (
    select cs.id as card_id, p.id as projeto_id, p.versao_atual_id,
           (select array_agg(m.movel_chave) from public.plt_corte_moveis m
             where m.card_id = cs.id and m.projeto_id = p.id and m.desfeito_em is null
               and (m.espiao is null or m.espiao = plt_privado.fn_espiao_atual())) as meus
      from cs
      join public.plt_corte_ligacoes l on l.pedido_id = cs.pedido_id and l.desligado_em is null
                                      and (l.espiao is null or l.espiao = plt_privado.fn_espiao_atual())
      join public.plt_corte_projetos p on p.id = l.projeto_id and p.situacao = 'dentro' and p.versao_atual_id is not null
                                      and (p.espiao is null or p.espiao = plt_privado.fn_espiao_atual())
  ),
  ch as (
    select pj.card_id, pj.projeto_id, x.maquina, x.cortada_em, x.tempo_s
      from pj
      join public.plt_corte_chapas x on x.versao_id = pj.versao_atual_id
                                    and (x.espiao is null or x.espiao = plt_privado.fn_espiao_atual())
     where pj.meus is null or x.moveis && pj.meus
  ),
  pm as (
    select ch.card_id, ch.maquina,
           jsonb_build_array(count(*), count(*) filter (where ch.cortada_em is not null),
                             round(coalesce(sum(ch.tempo_s), 0))) as v
      from ch group by ch.card_id, ch.maquina
  )
  select pm.card_id,
         jsonb_object_agg(pm.maquina, pm.v)
           || case when exists (select 1 from pj where pj.card_id = pm.card_id and plt_privado.fn_corte_plano_mudou(pj.projeto_id) > 0)
                   then '{"mudou": true}'::jsonb else '{}'::jsonb end
           || case when exists (select 1 from pj where pj.card_id = pm.card_id and pj.meus is not null)
                   then '{"so_dele": true}'::jsonb else '{}'::jsonb end
    from pm
   group by pm.card_id;
$$;
revoke all on function plt_privado.fn_corte_dos_cards(bigint[]) from public, anon, authenticated;

-- ------------------------------------------------- 4 · as portas da API (só a chave de serviço)
-- O limite de envios: 60 por minuto por chave (a primeira carga do n8n manda todos de uma vez).
create or replace function public.plt_fn_corte_api_vez(p_chave_id bigint)
returns integer
language plpgsql stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_n int;
  v_primeira timestamptz;
begin
  if p_chave_id is null then
    return 0;
  end if;
  select count(*), min(l.criado_em) into v_n, v_primeira
    from public.plt_logs_atividade l
   where l.acao = 'corte_api' and l.criado_em > now() - interval '60 seconds'
     and l.contexto ->> 'metodo' = 'POST' and l.contexto ->> 'chave_id' = p_chave_id::text
     and (l.espiao is null or l.espiao = plt_privado.fn_espiao_atual());
  if v_n < 60 then
    return 0;
  end if;
  return greatest(1, ceil(extract(epoch from (v_primeira + interval '60 seconds' - now())))::int);
end;
$$;
revoke all on function public.plt_fn_corte_api_vez(bigint) from public, anon, authenticated;
grant execute on function public.plt_fn_corte_api_vez(bigint) to service_role;

-- O registro de cada chamada (a chave, o código, o resultado — NUNCA o nome do projeto
-- nem o corpo: o nome da Minimarcenaria pode ter nome de cliente).
create or replace function public.plt_fn_corte_api_registrar(p_chave_id bigint, p_chave_nome text, p_metodo text,
                                                             p_codigo text, p_status integer, p_resultado text)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.plt_logs_atividade (usuario_id, acao, rota, contexto)
  values (null, 'corte_api', '/api/cortes',
          jsonb_build_object('chave_id', p_chave_id, 'chave', left(p_chave_nome, 80), 'metodo', left(p_metodo, 10),
                             'codigo', left(p_codigo, 30), 'status', p_status, 'resultado', left(p_resultado, 200)));
end;
$$;
revoke all on function public.plt_fn_corte_api_registrar(bigint, text, text, text, integer, text) from public, anon, authenticated;
grant execute on function public.plt_fn_corte_api_registrar(bigint, text, text, text, integer, text) to service_role;

-- Entra? É repetido? Antes de subir o arquivo. Quando NÃO entra, guarda só o código, o
-- nome e a pasta (a lista "Fora do sistema" — nada das peças) e responde 'fora'.
-- p: {codigo, nome, pasta, impressao, numeros int[], minimarcenaria bool, parece_minimarcenaria bool}
create or replace function public.plt_fn_corte_conferir(p jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_codigo text := btrim(coalesce(p ->> 'codigo', ''));
  v_nome   text := left(btrim(coalesce(p ->> 'nome', '')), 200);
  v_pasta  text := nullif(left(btrim(coalesce(p ->> 'pasta', '')), 120), '');
  v_mini   boolean := coalesce((p ->> 'minimarcenaria')::boolean, false);
  v_jp     boolean := coalesce((p ->> 'parece_minimarcenaria')::boolean, false);
  v_nums   int[] := coalesce((select array_agg(x::int) from jsonb_array_elements_text(coalesce(p -> 'numeros', '[]'::jsonb)) x), '{}');
  v_proj   public.plt_corte_projetos%rowtype;
  v_atual  public.plt_corte_versoes%rowtype;
  v_pedido boolean;
  v_tipo   text;
begin
  if v_codigo !~ '^[0-9A-Za-z-]{1,20}$' or v_nome = '' then
    raise exception 'Projeto sem código ou sem nome.' using errcode = 'check_violation';
  end if;
  select * into v_proj from public.plt_corte_projetos x
   where x.codigo = v_codigo and (x.espiao is null or x.espiao = plt_privado.fn_espiao_atual());
  v_pedido := exists (select 1 from public.pedidos pe where pe.numero = any (v_nums));
  v_tipo := case
              when v_proj.situacao = 'dentro' then v_proj.tipo
              when v_mini then 'minimarcenaria'
              when v_pedido then 'pedido'
              when v_proj.aceito_tipo is not null then v_proj.aceito_tipo
            end;
  if v_tipo is null then
    -- fora do sistema: só o código, o nome e a pasta (a sugestão do "JP")
    insert into public.plt_corte_projetos (codigo, nome, pasta, situacao, sugestao, visto_em)
    values (v_codigo, v_nome, v_pasta, 'fora', case when v_jp then 'minimarcenaria' end, now())
    on conflict (codigo) do update
      set nome = excluded.nome, pasta = excluded.pasta, sugestao = excluded.sugestao, visto_em = now()
      where plt_corte_projetos.situacao = 'fora';
    return jsonb_build_object('acao', 'fora');
  end if;
  if v_proj.versao_atual_id is not null then
    select * into v_atual from public.plt_corte_versoes v where v.id = v_proj.versao_atual_id;
    if v_atual.impressao = p ->> 'impressao' then
      update public.plt_corte_projetos x set visto_em = now() where x.id = v_proj.id;
      return jsonb_build_object('acao', 'repetido', 'versao', v_atual.versao, 'tipo', v_tipo);
    end if;
  end if;
  return jsonb_build_object('acao', 'novo', 'tipo', v_tipo);
end;
$$;
revoke all on function public.plt_fn_corte_conferir(jsonb) from public, anon, authenticated;
grant execute on function public.plt_fn_corte_conferir(jsonb) to service_role;

-- A gravação (depois do pesado no armário). Idempotente pelo conteúdo (a impressão da
-- versão atual); conteúdo novo vira versão nova e a antiga fica guardada com as marcas
-- dela (nunca passam sozinhas para a nova). Liga sozinho pelo número do nome quando o
-- pedido existe e ninguém desligou aquela ligação à mão.
-- p: {codigo, nome, pasta, tipo, impressao, tamanho_bytes, arquivo_caminho, arquivo_hora,
--     numeros int[], resumo, chapas [{maquina, ordem, numero, material, espessura, largura,
--     altura, sobra, pecas, tempo_s, moveis[], sobra_texto}], chave_id, origem}
create or replace function public.plt_fn_corte_receber(p jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_codigo  text := btrim(coalesce(p ->> 'codigo', ''));
  v_tipo    text := p ->> 'tipo';
  v_nums    int[] := coalesce((select array_agg(x::int) from jsonb_array_elements_text(coalesce(p -> 'numeros', '[]'::jsonb)) x), '{}');
  v_proj    public.plt_corte_projetos%rowtype;
  v_atual   public.plt_corte_versoes%rowtype;
  v_versao  int;
  v_vid     bigint;
  v_ligados int[] := '{}';
  v_ped     record;
begin
  if v_codigo !~ '^[0-9A-Za-z-]{1,20}$' then
    raise exception 'Projeto sem código.' using errcode = 'check_violation';
  end if;
  if jsonb_typeof(p -> 'chapas') <> 'array' or jsonb_array_length(p -> 'chapas') > 500 then
    raise exception 'As chapas do projeto não vieram.' using errcode = 'check_violation';
  end if;
  -- uma gravação por código de cada vez
  perform pg_advisory_xact_lock(hashtextextended('plt_corte:' || v_codigo, 96));
  insert into public.plt_corte_projetos (codigo, nome, pasta, situacao, visto_em)
  values (v_codigo, left(btrim(p ->> 'nome'), 200), nullif(left(btrim(coalesce(p ->> 'pasta', '')), 120), ''), 'fora', now())
  on conflict (codigo) do update set nome = excluded.nome, pasta = excluded.pasta, visto_em = now();
  select * into v_proj from public.plt_corte_projetos x
   where x.codigo = v_codigo and (x.espiao is null or x.espiao = plt_privado.fn_espiao_atual());
  if v_proj.id is null then
    raise exception 'Projeto % não encontrado.', v_codigo using errcode = 'no_data_found';
  end if;
  if v_proj.versao_atual_id is not null then
    select * into v_atual from public.plt_corte_versoes v where v.id = v_proj.versao_atual_id;
    if v_atual.impressao = p ->> 'impressao' then
      return jsonb_build_object('projeto_id', v_proj.id, 'versao', v_atual.versao, 'repetido', true,
                                'tipo', v_atual.tipo, 'ligados', '[]'::jsonb);
    end if;
  end if;
  select coalesce(max(v.versao), 0) + 1 into v_versao from public.plt_corte_versoes v where v.projeto_id = v_proj.id;
  insert into public.plt_corte_versoes (projeto_id, versao, tipo, impressao, tamanho_bytes, arquivo_caminho,
                                        arquivo_hora, resumo, origem, chave_id)
  values (v_proj.id, v_versao, v_tipo, p ->> 'impressao', (p ->> 'tamanho_bytes')::int, p ->> 'arquivo_caminho',
          nullif(p ->> 'arquivo_hora', '')::timestamptz, coalesce(p -> 'resumo', '{}'::jsonb),
          coalesce(p ->> 'origem', 'factory'), nullif(p ->> 'chave_id', '')::bigint)
  returning id into v_vid;
  insert into public.plt_corte_chapas (versao_id, maquina, ordem, numero, material, espessura, largura, altura,
                                       sobra, pecas, tempo_s, moveis, sobra_texto)
  select v_vid, c ->> 'maquina', (c ->> 'ordem')::int, (c ->> 'numero')::int, left(c ->> 'material', 80),
         (c ->> 'espessura')::numeric, (c ->> 'largura')::numeric, (c ->> 'altura')::numeric,
         coalesce((c ->> 'sobra')::boolean, false), (c ->> 'pecas')::int, nullif(c ->> 'tempo_s', '')::numeric,
         coalesce((select array_agg(m) from jsonb_array_elements_text(coalesce(c -> 'moveis', '[]'::jsonb)) m), '{}'),
         nullif(left(c ->> 'sobra_texto', 80), '')
    from jsonb_array_elements(p -> 'chapas') c;
  -- liga sozinho pelo número do nome (D-802 ⏳) — o pedido existe, a ligação nunca foi desfeita à mão
  if v_tipo = 'pedido' then
    for v_ped in
      select pe.id, pe.numero from public.pedidos pe where pe.numero = any (v_nums)
    loop
      if not exists (select 1 from public.plt_corte_ligacoes l
                      where l.projeto_id = v_proj.id and l.pedido_id = v_ped.id
                        and (l.espiao is null or l.espiao = plt_privado.fn_espiao_atual())) then
        insert into public.plt_corte_ligacoes (projeto_id, pedido_id, pedido_numero, pelo_nome)
        values (v_proj.id, v_ped.id, v_ped.numero, true);
        v_ligados := v_ligados || v_ped.numero;
      end if;
    end loop;
  end if;
  insert into public.plt_logs_atividade (usuario_id, acao, rota, contexto)
  values (null, 'corte_recebido', '/api/cortes',
          jsonb_build_object('projeto_id', v_proj.id, 'codigo', v_codigo, 'versao', v_versao, 'tipo', v_tipo,
                             'chapas', jsonb_array_length(p -> 'chapas'), 'ligados', to_jsonb(v_ligados),
                             'origem', coalesce(p ->> 'origem', 'factory')));
  perform plt_privado.fn_corte_avisar(null);
  return jsonb_build_object('projeto_id', v_proj.id, 'versao', v_versao, 'repetido', false, 'tipo', v_tipo,
                            'ligados', to_jsonb(v_ligados));
end;
$$;
revoke all on function public.plt_fn_corte_receber(jsonb) from public, anon, authenticated;
grant execute on function public.plt_fn_corte_receber(jsonb) to service_role;

-- A conferência da carga (o publicador, só a chave de serviço): quantos projetos, versões,
-- chapas e marcas há (a carga não pode trazer chapa marcada).
create or replace function public.plt_fn_cortes_conferencia()
returns jsonb
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select jsonb_build_object(
    'dentro', (select count(*) from public.plt_corte_projetos p where p.situacao = 'dentro' and p.espiao is null),
    'fora', (select count(*) from public.plt_corte_projetos p where p.situacao = 'fora' and p.espiao is null),
    'versoes', (select count(*) from public.plt_corte_versoes v where v.espiao is null),
    'chapas_atuais', (select count(*) from public.plt_corte_chapas c join public.plt_corte_projetos p on p.versao_atual_id = c.versao_id
                       where c.espiao is null and p.espiao is null),
    'pecas_atuais', (select coalesce(sum(c.pecas), 0) from public.plt_corte_chapas c join public.plt_corte_projetos p on p.versao_atual_id = c.versao_id
                       where c.espiao is null and p.espiao is null),
    'marcadas', (select count(*) from public.plt_corte_chapas c where c.cortada_em is not null and c.espiao is null),
    'ligacoes', (select count(*) from public.plt_corte_ligacoes l where l.desligado_em is null and l.espiao is null),
    'projetos', (select coalesce(jsonb_agg(jsonb_build_object('codigo', p.codigo, 'tipo', p.tipo,
                         'chapas', (select count(*) from public.plt_corte_chapas c where c.versao_id = p.versao_atual_id),
                         'pecas', (select coalesce(sum(c.pecas), 0) from public.plt_corte_chapas c where c.versao_id = p.versao_atual_id),
                         'pedidos', (select coalesce(jsonb_agg(l.pedido_numero order by l.pedido_numero), '[]'::jsonb)
                                       from public.plt_corte_ligacoes l where l.projeto_id = p.id and l.desligado_em is null))
                         order by p.codigo), '[]'::jsonb)
                   from public.plt_corte_projetos p where p.situacao = 'dentro' and p.espiao is null));
$$;
revoke all on function public.plt_fn_cortes_conferencia() from public, anon, authenticated;
grant execute on function public.plt_fn_cortes_conferencia() to service_role;

-- ------------------------------------------------- 4b · as portas da tela (quem está logado)
-- A lista da tela "Chapas" de uma máquina: os projetos com chapa a cortar (os nossos e os
-- da Minimarcenaria), por cursor, e a ocupação da máquina (o que falta, com a parte da
-- Minimarcenaria). Com p_incluir_cortados, também os que já saíram todos.
create or replace function public.plt_fn_chapas_lista(p_maquina text, p_cursor_em timestamptz default null,
                                                      p_cursor_id bigint default null, p_limite integer default 30,
                                                      p_incluir_cortados boolean default false)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_n      int := least(greatest(coalesce(p_limite, 30), 1), 50);
  v_linhas jsonb;
  v_ult    record;
  v_ocup   jsonb;
begin
  if p_maquina not in ('cnc', 'sec') then
    raise exception 'Máquina desconhecida.' using errcode = 'check_violation';
  end if;
  if not plt_privado.fn_corte_pode_ver(p_maquina) then
    raise exception 'Você não vê as chapas desta máquina.' using errcode = 'insufficient_privilege';
  end if;
  with base as (
    select p.id, p.codigo, p.nome, p.tipo, p.recebido_em, p.versao_atual_id,
           count(c.id) as total, count(c.id) filter (where c.cortada_em is not null) as cortadas,
           coalesce(sum(c.tempo_s) filter (where c.cortada_em is null), 0) as falta_s,
           coalesce(sum(c.tempo_s), 0) as tempo_s,
           array_agg(distinct c.material) as materiais
      from public.plt_corte_projetos p
      join public.plt_corte_chapas c on c.versao_id = p.versao_atual_id and c.maquina = p_maquina
                                    and (c.espiao is null or c.espiao = plt_privado.fn_espiao_atual())
     where p.situacao = 'dentro' and (p.espiao is null or p.espiao = plt_privado.fn_espiao_atual())
       and (p_cursor_em is null or (p.recebido_em, p.id) < (p_cursor_em, p_cursor_id))
     group by p.id
    having p_incluir_cortados or count(c.id) filter (where c.cortada_em is null) > 0
     order by p.recebido_em desc, p.id desc
     limit v_n + 1
  )
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', b.id, 'codigo', b.codigo, 'nome', b.nome, 'tipo', b.tipo, 'recebido_em', b.recebido_em,
           'versao', (select v.versao from public.plt_corte_versoes v where v.id = b.versao_atual_id),
           'chapas', b.total, 'cortadas', b.cortadas, 'tempo_s', round(b.tempo_s), 'falta_s', round(b.falta_s),
           'materiais', to_jsonb(b.materiais),
           'pedidos', (select coalesce(jsonb_agg(l.pedido_numero order by l.pedido_numero), '[]'::jsonb)
                         from public.plt_corte_ligacoes l
                        where l.projeto_id = b.id and l.desligado_em is null
                          and (l.espiao is null or l.espiao = plt_privado.fn_espiao_atual())),
           'plano_mudou', plt_privado.fn_corte_plano_mudou(b.id))
           order by b.recebido_em desc, b.id desc), '[]'::jsonb)
    into v_linhas
    from (select * from base order by recebido_em desc, id desc limit v_n) b;

  select x.recebido_em, x.id into v_ult
    from (select p.id, p.recebido_em
            from public.plt_corte_projetos p
            join public.plt_corte_chapas c on c.versao_id = p.versao_atual_id and c.maquina = p_maquina
                                          and (c.espiao is null or c.espiao = plt_privado.fn_espiao_atual())
           where p.situacao = 'dentro' and (p.espiao is null or p.espiao = plt_privado.fn_espiao_atual())
             and (p_cursor_em is null or (p.recebido_em, p.id) < (p_cursor_em, p_cursor_id))
           group by p.id
          having p_incluir_cortados or count(c.id) filter (where c.cortada_em is null) > 0
           order by p.recebido_em desc, p.id desc
           offset v_n limit 1) x;

  -- a ocupação: o que falta cortar na máquina (a soma inclui a Minimarcenaria — D-805 ⏳)
  if p_cursor_em is null then
    select jsonb_build_object(
             'chapas', count(*), 'tempo_s', round(coalesce(sum(c.tempo_s), 0)),
             'mini_chapas', count(*) filter (where p.tipo = 'minimarcenaria'),
             'mini_tempo_s', round(coalesce(sum(c.tempo_s) filter (where p.tipo = 'minimarcenaria'), 0)))
      into v_ocup
      from public.plt_corte_projetos p
      join public.plt_corte_chapas c on c.versao_id = p.versao_atual_id and c.maquina = p_maquina and c.cortada_em is null
                                    and (c.espiao is null or c.espiao = plt_privado.fn_espiao_atual())
     where p.situacao = 'dentro' and (p.espiao is null or p.espiao = plt_privado.fn_espiao_atual());
  end if;

  return jsonb_build_object(
    'maquina', p_maquina,
    'setor_id', plt_privado.fn_corte_setor_da_maquina(p_maquina),
    'ocupacao', v_ocup,
    'projetos', v_linhas,
    'proximo', case when v_ult.id is null then null
                    else (select jsonb_build_object('em', b.recebido_em, 'id', b.id)
                            from jsonb_to_recordset(v_linhas) as b(id bigint, recebido_em timestamptz)
                           order by b.recebido_em asc, b.id asc limit 1) end,
    'pode_ligar', plt_privado.fn_corte_pode_ligar());
end;
$$;
revoke all on function public.plt_fn_chapas_lista(text, timestamptz, bigint, integer, boolean) from public, anon;
grant execute on function public.plt_fn_chapas_lista(text, timestamptz, bigint, integer, boolean) to authenticated;

-- O detalhe de um projeto numa máquina (o clique): as chapas com a marca (quem e quando),
-- o aviso do plano que mudou, os pedidos ligados, os móveis (do projeto de pedido) e
-- quem é qual card. p_maquina nulo = as duas.
create or replace function public.plt_fn_chapas_projeto(p_projeto_id bigint, p_maquina text default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_p      public.plt_corte_projetos%rowtype;
  v_v      public.plt_corte_versoes%rowtype;
  v_ligar  boolean := plt_privado.fn_corte_pode_ligar();
  v_unid   int;
begin
  if p_maquina is not null and p_maquina not in ('cnc', 'sec') then
    raise exception 'Máquina desconhecida.' using errcode = 'check_violation';
  end if;
  if not (case when p_maquina is null then plt_privado.fn_corte_pode_algum() else plt_privado.fn_corte_pode_ver(p_maquina) or v_ligar end) then
    raise exception 'Você não vê as chapas desta máquina.' using errcode = 'insufficient_privilege';
  end if;
  select * into v_p from public.plt_corte_projetos x
   where x.id = p_projeto_id and x.situacao = 'dentro' and (x.espiao is null or x.espiao = plt_privado.fn_espiao_atual());
  if v_p.id is null then
    raise exception 'Projeto não encontrado.' using errcode = 'no_data_found';
  end if;
  select * into v_v from public.plt_corte_versoes v where v.id = v_p.versao_atual_id;
  select count(*)::int into v_unid
    from public.plt_corte_ligacoes l
    join public.plt_cards c on c.pedido_id = l.pedido_id and c.tipo = 'unidade' and c.arquivado_em is null
                           and (c.espiao is null or c.espiao = plt_privado.fn_espiao_atual())
   where l.projeto_id = v_p.id and l.desligado_em is null
     and (l.espiao is null or l.espiao = plt_privado.fn_espiao_atual());
  return jsonb_build_object(
    'projeto', jsonb_build_object('id', v_p.id, 'codigo', v_p.codigo, 'nome', v_p.nome, 'tipo', v_p.tipo,
                                  'pasta', v_p.pasta, 'recebido_em', v_p.recebido_em),
    'versao', jsonb_build_object('id', v_v.id, 'versao', v_v.versao, 'recebida_em', v_v.recebida_em,
                                 'arquivo_hora', v_v.arquivo_hora, 'arquivo', v_v.arquivo_caminho,
                                 'tempo_total_s', v_v.resumo -> 'tempo_total_s', 'aferido', v_v.resumo -> 'aferido'),
    'chapas', (select coalesce(jsonb_agg(jsonb_build_object(
                 'id', c.id, 'maquina', c.maquina, 'ordem', c.ordem, 'numero', c.numero, 'material', c.material,
                 'espessura', c.espessura, 'largura', c.largura, 'altura', c.altura, 'sobra', c.sobra,
                 'pecas', c.pecas, 'tempo_s', c.tempo_s, 'moveis', to_jsonb(c.moveis), 'sobra_texto', c.sobra_texto,
                 'cortada_em', c.cortada_em, 'cortada_por', u.nome)
                 order by c.maquina, c.ordem), '[]'::jsonb)
                 from public.plt_corte_chapas c
                 left join public.plt_usuarios u on u.id = c.cortada_por
                where c.versao_id = v_v.id and (p_maquina is null or c.maquina = p_maquina)
                  and (c.espiao is null or c.espiao = plt_privado.fn_espiao_atual())),
    'plano_mudou', plt_privado.fn_corte_plano_mudou(v_p.id),
    'pedidos', (select coalesce(jsonb_agg(jsonb_build_object('ligacao_id', l.id, 'numero', l.pedido_numero,
                  'pelo_nome', l.pelo_nome, 'ligado_em', l.ligado_em, 'ligado_por', u.nome) order by l.pedido_numero), '[]'::jsonb)
                  from public.plt_corte_ligacoes l
                  left join public.plt_usuarios u on u.id = l.ligado_por
                 where l.projeto_id = v_p.id and l.desligado_em is null
                   and (l.espiao is null or l.espiao = plt_privado.fn_espiao_atual())),
    -- os móveis só do projeto de pedido nosso (o nome da Minimarcenaria vem do desenho, na tela de chapas)
    'moveis', case when v_p.tipo = 'pedido' then coalesce(v_v.resumo -> 'moveis', '[]'::jsonb) else '[]'::jsonb end,
    'moveis_a_mais', case when v_p.tipo = 'pedido' and v_unid > 0
                          then greatest(jsonb_array_length(coalesce(v_v.resumo -> 'moveis', '[]'::jsonb)) - v_unid, 0) else 0 end,
    'cards', (select coalesce(jsonb_agg(jsonb_build_object('movel', m.movel_chave, 'card_id', m.card_id,
                'rotulo', concat_ws(' ', c.item_descricao, case when c.total_unidades > 1 then c.indice_unidade || '/' || c.total_unidades end),
                'confirmado_por', u.nome, 'confirmado_em', m.confirmado_em) order by m.movel_chave), '[]'::jsonb)
                from public.plt_corte_moveis m
                join public.plt_cards c on c.id = m.card_id
                left join public.plt_usuarios u on u.id = m.confirmado_por
               where m.projeto_id = v_p.id and m.desfeito_em is null
                 and (m.espiao is null or m.espiao = plt_privado.fn_espiao_atual())
                 and (c.espiao is null or c.espiao = plt_privado.fn_espiao_atual())),
    -- os cards dos pedidos ligados (só para quem liga: escolher qual móvel é qual card)
    'cards_dos_pedidos', case when not v_ligar then '[]'::jsonb else
               (select coalesce(jsonb_agg(jsonb_build_object('card_id', c.id, 'pedido', l.pedido_numero,
                  'rotulo', concat_ws(' ', c.item_descricao, case when c.total_unidades > 1 then c.indice_unidade || '/' || c.total_unidades end))
                  order by l.pedido_numero, c.item_seq, c.indice_unidade, c.id), '[]'::jsonb)
                  from public.plt_corte_ligacoes l
                  join public.plt_cards c on c.pedido_id = l.pedido_id and c.tipo = 'unidade' and c.arquivado_em is null
                                         and (c.espiao is null or c.espiao = plt_privado.fn_espiao_atual())
                 where l.projeto_id = v_p.id and l.desligado_em is null
                   and (l.espiao is null or l.espiao = plt_privado.fn_espiao_atual())) end,
    'pode_ligar', v_ligar);
end;
$$;
revoke all on function public.plt_fn_chapas_projeto(bigint, text) from public, anon;
grant execute on function public.plt_fn_chapas_projeto(bigint, text) to authenticated;

-- "Chapa cortada" e "Desfazer": quem está no setor da máquina (no tablet, a pessoa do PIN),
-- com nome e hora. Desfazer é um fato novo. Só na versão atual. Marcar NÃO move o card (D-804 ⏳).
create or replace function public.plt_fn_chapa_marcar(p_chapa_id bigint, p_cortada boolean, p_operador_id uuid default null)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_c      public.plt_corte_chapas%rowtype;
  v_p      public.plt_corte_projetos%rowtype;
  v_setor  bigint;
  v_pessoa uuid;
  v_sessao uuid := plt_privado.fn_usuario_atual();
  v_fato   bigint;
  v_falta  int;
begin
  select * into v_c from public.plt_corte_chapas x
   where x.id = p_chapa_id and (x.espiao is null or x.espiao = plt_privado.fn_espiao_atual())
   for update;
  if v_c.id is null then
    raise exception 'Chapa não encontrada.' using errcode = 'no_data_found';
  end if;
  if not plt_privado.fn_corte_pode_ver(v_c.maquina) then
    raise exception 'Você não vê as chapas desta máquina.' using errcode = 'insufficient_privilege';
  end if;
  select p.* into v_p from public.plt_corte_projetos p
    join public.plt_corte_versoes v on v.projeto_id = p.id
   where v.id = v_c.versao_id and (p.espiao is null or p.espiao = plt_privado.fn_espiao_atual());
  if v_p.versao_atual_id is distinct from v_c.versao_id then
    raise exception 'O plano deste projeto mudou: abra de novo e marque na versão nova.' using errcode = 'check_violation';
  end if;
  v_pessoa := plt_privado.fn_pessoa_do_gesto(p_operador_id);
  v_setor := plt_privado.fn_corte_setor_da_maquina(v_c.maquina);
  if not (plt_privado.fn_usuario_no_setor(v_pessoa, v_setor)
          or plt_privado.fn_usuario_pode(v_pessoa, 'producao.setor.qualquer')
          or plt_privado.fn_usuario_pode(v_pessoa, 'producao.pin.qualquer_setor')) then
    raise exception 'Quem marca a chapa é quem trabalha no setor da máquina.' using errcode = 'insufficient_privilege';
  end if;
  if coalesce(p_cortada, true) = (v_c.cortada_em is not null) then
    return jsonb_build_object('feito', true, 'repetido', true);
  end if;
  insert into public.plt_corte_fatos (versao_id, chapa_id, tipo, usuario_id, sessao_id, setor_id)
  values (v_c.versao_id, v_c.id, case when coalesce(p_cortada, true) then 'chapa_cortada' else 'chapa_desfeita' end,
          v_pessoa, v_sessao, v_setor)
  returning id into v_fato;
  insert into public.plt_logs_atividade (usuario_id, acao, rota, contexto)
  values (v_pessoa, case when coalesce(p_cortada, true) then 'chapa_cortada' else 'chapa_desfeita' end, '/fabrica/producao/chapas',
          jsonb_build_object('projeto_id', v_p.id, 'codigo', v_p.codigo, 'chapa_id', v_c.id, 'maquina', v_c.maquina,
                             'ordem', v_c.ordem, 'fato_id', v_fato,
                             'por', case when v_sessao is distinct from v_pessoa then v_sessao end));
  perform plt_privado.fn_corte_avisar(v_c.maquina);
  select count(*)::int into v_falta from public.plt_corte_chapas x
   where x.versao_id = v_c.versao_id and x.cortada_em is null
     and (x.espiao is null or x.espiao = plt_privado.fn_espiao_atual());
  return jsonb_build_object('feito', true, 'repetido', false, 'fato_id', v_fato, 'faltam', v_falta);
end;
$$;
revoke all on function public.plt_fn_chapa_marcar(bigint, boolean, uuid) from public, anon;
grant execute on function public.plt_fn_chapa_marcar(bigint, boolean, uuid) to authenticated;

-- "Conferi o que falta": o aviso do plano que mudou sai (as marcas antigas ficam na versão delas).
create or replace function public.plt_fn_corte_plano_conferido(p_projeto_id bigint, p_operador_id uuid default null)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_p      public.plt_corte_projetos%rowtype;
  v_pessoa uuid;
begin
  if not plt_privado.fn_corte_pode_algum() then
    raise exception 'Você não vê as chapas.' using errcode = 'insufficient_privilege';
  end if;
  select * into v_p from public.plt_corte_projetos x
   where x.id = p_projeto_id and x.situacao = 'dentro' and (x.espiao is null or x.espiao = plt_privado.fn_espiao_atual());
  if v_p.id is null then
    raise exception 'Projeto não encontrado.' using errcode = 'no_data_found';
  end if;
  if plt_privado.fn_corte_plano_mudou(v_p.id) = 0 then
    return jsonb_build_object('feito', true, 'repetido', true);
  end if;
  v_pessoa := plt_privado.fn_pessoa_do_gesto(p_operador_id);
  insert into public.plt_corte_fatos (versao_id, tipo, usuario_id, sessao_id)
  values (v_p.versao_atual_id, 'plano_conferido', v_pessoa, plt_privado.fn_usuario_atual());
  insert into public.plt_logs_atividade (usuario_id, acao, rota, contexto)
  values (v_pessoa, 'corte_plano_conferido', '/fabrica/producao/chapas',
          jsonb_build_object('projeto_id', v_p.id, 'codigo', v_p.codigo, 'versao_id', v_p.versao_atual_id));
  perform plt_privado.fn_corte_avisar(null);
  return jsonb_build_object('feito', true, 'repetido', false);
end;
$$;
revoke all on function public.plt_fn_corte_plano_conferido(bigint, uuid) from public, anon;
grant execute on function public.plt_fn_corte_plano_conferido(bigint, uuid) to authenticated;

-- Ligar o projeto a um pedido (à mão) e desligar.
create or replace function public.plt_fn_corte_ligar(p_projeto_id bigint, p_pedido_numero integer)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu  uuid := plt_privado.fn_usuario_atual();
  v_p   public.plt_corte_projetos%rowtype;
  v_ped record;
begin
  if not plt_privado.fn_corte_pode_ligar() then
    raise exception 'Você não tem a permissão de ligar o projeto de corte ao pedido.' using errcode = 'insufficient_privilege';
  end if;
  select * into v_p from public.plt_corte_projetos x
   where x.id = p_projeto_id and (x.espiao is null or x.espiao = plt_privado.fn_espiao_atual());
  if v_p.id is null then
    raise exception 'Projeto não encontrado.' using errcode = 'no_data_found';
  end if;
  select pe.id, pe.numero into v_ped from public.pedidos pe where pe.numero = p_pedido_numero;
  if v_ped.id is null then
    raise exception 'O pedido % não existe no sistema. Confira o número.', p_pedido_numero using errcode = 'no_data_found';
  end if;
  if exists (select 1 from public.plt_corte_ligacoes l where l.projeto_id = v_p.id and l.pedido_id = v_ped.id
                and l.desligado_em is null and (l.espiao is null or l.espiao = plt_privado.fn_espiao_atual())) then
    return jsonb_build_object('feito', true, 'repetido', true);
  end if;
  insert into public.plt_corte_ligacoes (projeto_id, pedido_id, pedido_numero, pelo_nome, ligado_por)
  values (v_p.id, v_ped.id, v_ped.numero, false, v_eu);
  insert into public.plt_logs_atividade (usuario_id, acao, rota, contexto)
  values (v_eu, 'corte_ligado', '/fabrica/producao/chapas',
          jsonb_build_object('projeto_id', v_p.id, 'codigo', v_p.codigo, 'pedido', v_ped.numero));
  perform plt_privado.fn_corte_avisar(null);
  return jsonb_build_object('feito', true, 'repetido', false);
end;
$$;
revoke all on function public.plt_fn_corte_ligar(bigint, integer) from public, anon;
grant execute on function public.plt_fn_corte_ligar(bigint, integer) to authenticated;

create or replace function public.plt_fn_corte_desligar(p_ligacao_id bigint)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu uuid := plt_privado.fn_usuario_atual();
  v_l  public.plt_corte_ligacoes%rowtype;
begin
  if not plt_privado.fn_corte_pode_ligar() then
    raise exception 'Você não tem a permissão de desligar o projeto de corte do pedido.' using errcode = 'insufficient_privilege';
  end if;
  select * into v_l from public.plt_corte_ligacoes x
   where x.id = p_ligacao_id and (x.espiao is null or x.espiao = plt_privado.fn_espiao_atual()) for update;
  if v_l.id is null then
    raise exception 'Ligação não encontrada.' using errcode = 'no_data_found';
  end if;
  if v_l.desligado_em is not null then
    return jsonb_build_object('feito', true, 'repetido', true);
  end if;
  update public.plt_corte_ligacoes x set desligado_por = v_eu, desligado_em = now() where x.id = v_l.id;
  insert into public.plt_logs_atividade (usuario_id, acao, rota, contexto)
  values (v_eu, 'corte_desligado', '/fabrica/producao/chapas',
          jsonb_build_object('projeto_id', v_l.projeto_id, 'pedido', v_l.pedido_numero, 'pelo_nome', v_l.pelo_nome));
  perform plt_privado.fn_corte_avisar(null);
  return jsonb_build_object('feito', true, 'repetido', false);
end;
$$;
revoke all on function public.plt_fn_corte_desligar(bigint) from public, anon;
grant execute on function public.plt_fn_corte_desligar(bigint) to authenticated;

-- Qual móvel do projeto é qual card (uma pessoa confirma). p_card_id nulo = desfaz.
create or replace function public.plt_fn_corte_movel_card(p_projeto_id bigint, p_movel_chave text, p_card_id bigint)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu   uuid := plt_privado.fn_usuario_atual();
  v_p    public.plt_corte_projetos%rowtype;
  v_card public.plt_cards%rowtype;
begin
  if not plt_privado.fn_corte_pode_ligar() then
    raise exception 'Você não tem a permissão de dizer qual móvel é qual card.' using errcode = 'insufficient_privilege';
  end if;
  select * into v_p from public.plt_corte_projetos x
   where x.id = p_projeto_id and x.situacao = 'dentro' and (x.espiao is null or x.espiao = plt_privado.fn_espiao_atual());
  if v_p.id is null then
    raise exception 'Projeto não encontrado.' using errcode = 'no_data_found';
  end if;
  if coalesce(p_movel_chave, '') !~ '^[0-9A-Za-z_-]{1,60}$' then
    raise exception 'Móvel desconhecido.' using errcode = 'check_violation';
  end if;
  -- desfaz o que valia para este móvel
  update public.plt_corte_moveis m set desfeito_por = v_eu, desfeito_em = now()
   where m.projeto_id = v_p.id and m.movel_chave = p_movel_chave and m.desfeito_em is null
     and (m.espiao is null or m.espiao = plt_privado.fn_espiao_atual());
  if p_card_id is not null then
    select * into v_card from public.plt_cards c
     where c.id = p_card_id and c.tipo = 'unidade' and (c.espiao is null or c.espiao = plt_privado.fn_espiao_atual());
    if v_card.id is null or not exists (select 1 from public.plt_corte_ligacoes l
                                         where l.projeto_id = v_p.id and l.pedido_id = v_card.pedido_id and l.desligado_em is null
                                           and (l.espiao is null or l.espiao = plt_privado.fn_espiao_atual())) then
      raise exception 'O card não é de um pedido ligado a este projeto.' using errcode = 'check_violation';
    end if;
    -- o card só tem um móvel por projeto
    update public.plt_corte_moveis m set desfeito_por = v_eu, desfeito_em = now()
     where m.projeto_id = v_p.id and m.card_id = v_card.id and m.desfeito_em is null
       and (m.espiao is null or m.espiao = plt_privado.fn_espiao_atual());
    insert into public.plt_corte_moveis (projeto_id, movel_chave, card_id, confirmado_por)
    values (v_p.id, p_movel_chave, v_card.id, v_eu);
  end if;
  insert into public.plt_logs_atividade (usuario_id, acao, rota, contexto)
  values (v_eu, 'corte_movel_card', '/fabrica/producao/chapas',
          jsonb_build_object('projeto_id', v_p.id, 'codigo', v_p.codigo, 'movel', p_movel_chave, 'card_id', p_card_id));
  perform plt_privado.fn_corte_avisar(null);
  return jsonb_build_object('feito', true);
end;
$$;
revoke all on function public.plt_fn_corte_movel_card(bigint, text, bigint) from public, anon;
grant execute on function public.plt_fn_corte_movel_card(bigint, text, bigint) to authenticated;

-- A lista "Fora do sistema" (só código, nome, pasta e a sugestão), por cursor.
create or replace function public.plt_fn_cortes_fora(p_cursor_em timestamptz default null, p_cursor_id bigint default null,
                                                     p_limite integer default 30)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_n int := least(greatest(coalesce(p_limite, 30), 1), 50);
  v_l jsonb;
  v_mais boolean;
begin
  if not plt_privado.fn_corte_pode_ligar() then
    raise exception 'Você não tem a permissão de ver o que ficou fora do sistema.' using errcode = 'insufficient_privilege';
  end if;
  with base as (
    select p.id, p.codigo, p.nome, p.pasta, p.sugestao, p.aceito_tipo, p.aceito_em, p.visto_em
      from public.plt_corte_projetos p
     where p.situacao = 'fora' and (p.espiao is null or p.espiao = plt_privado.fn_espiao_atual())
       and (p_cursor_em is null or (p.visto_em, p.id) < (p_cursor_em, p_cursor_id))
     order by p.visto_em desc, p.id desc
     limit v_n + 1
  )
  select coalesce(jsonb_agg(to_jsonb(b) order by b.visto_em desc, b.id desc) filter (where b.rn <= v_n), '[]'::jsonb),
         count(*) > v_n
    into v_l, v_mais
    from (select base.*, row_number() over (order by visto_em desc, id desc) as rn from base) b;
  return jsonb_build_object(
    'projetos', v_l,
    'proximo', case when not v_mais then null
                    else (select jsonb_build_object('em', b.visto_em, 'id', b.id)
                            from jsonb_to_recordset(v_l) as b(id bigint, visto_em timestamptz)
                           order by b.visto_em asc, b.id asc limit 1) end);
end;
$$;
revoke all on function public.plt_fn_cortes_fora(timestamptz, bigint, integer) from public, anon;
grant execute on function public.plt_fn_cortes_fora(timestamptz, bigint, integer) to authenticated;

-- Aceitar um projeto de fora: "é da Minimarcenaria" (o JP) ou "é do pedido N". Ele entra no
-- próximo envio (o FACTORY salvando de novo, o n8n ou a carga pelo PC).
create or replace function public.plt_fn_corte_aceitar(p_projeto_id bigint, p_tipo text, p_pedido_numero integer default null)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu  uuid := plt_privado.fn_usuario_atual();
  v_p   public.plt_corte_projetos%rowtype;
  v_ped record;
begin
  if not plt_privado.fn_corte_pode_ligar() then
    raise exception 'Você não tem a permissão de aceitar projeto de fora do sistema.' using errcode = 'insufficient_privilege';
  end if;
  if p_tipo not in ('pedido', 'minimarcenaria') then
    raise exception 'Escolha Minimarcenaria ou um pedido.' using errcode = 'check_violation';
  end if;
  select * into v_p from public.plt_corte_projetos x
   where x.id = p_projeto_id and (x.espiao is null or x.espiao = plt_privado.fn_espiao_atual()) for update;
  if v_p.id is null then
    raise exception 'Projeto não encontrado.' using errcode = 'no_data_found';
  end if;
  if v_p.situacao <> 'fora' then
    raise exception 'Este projeto já está no sistema.' using errcode = 'check_violation';
  end if;
  if p_tipo = 'pedido' then
    select pe.id, pe.numero into v_ped from public.pedidos pe where pe.numero = p_pedido_numero;
    if v_ped.id is null then
      raise exception 'O pedido % não existe no sistema. Confira o número.', p_pedido_numero using errcode = 'no_data_found';
    end if;
    if not exists (select 1 from public.plt_corte_ligacoes l where l.projeto_id = v_p.id and l.pedido_id = v_ped.id
                     and l.desligado_em is null and (l.espiao is null or l.espiao = plt_privado.fn_espiao_atual())) then
      insert into public.plt_corte_ligacoes (projeto_id, pedido_id, pedido_numero, pelo_nome, ligado_por)
      values (v_p.id, v_ped.id, v_ped.numero, false, v_eu);
    end if;
  end if;
  update public.plt_corte_projetos x set aceito_tipo = p_tipo, aceito_por = v_eu, aceito_em = now() where x.id = v_p.id;
  insert into public.plt_logs_atividade (usuario_id, acao, rota, contexto)
  values (v_eu, 'corte_aceito', '/fabrica/producao/chapas',
          jsonb_build_object('projeto_id', v_p.id, 'codigo', v_p.codigo, 'tipo', p_tipo, 'pedido', p_pedido_numero));
  return jsonb_build_object('feito', true);
end;
$$;
revoke all on function public.plt_fn_corte_aceitar(bigint, text, integer) from public, anon;
grant execute on function public.plt_fn_corte_aceitar(bigint, text, integer) to authenticated;

-- O bloco "Corte" da janela do card (o clique): os projetos do pedido do card, as chapas
-- por máquina e material, o tempo previsto e quem cortou cada uma.
create or replace function public.plt_fn_card_corte(p_card_id bigint)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_card public.plt_cards%rowtype;
begin
  select * into v_card from public.plt_cards c
   where c.id = p_card_id and (c.espiao is null or c.espiao = plt_privado.fn_espiao_atual());
  if v_card.id is null then
    raise exception 'Card % não existe.', p_card_id using errcode = 'no_data_found';
  end if;
  if not plt_privado.fn_pode_anexar(p_card_id) then
    raise exception 'Você não vê este card.' using errcode = 'insufficient_privilege';
  end if;
  return jsonb_build_object('projetos', (
    select coalesce(jsonb_agg(jsonb_build_object(
             'id', p.id, 'codigo', p.codigo, 'nome', p.nome, 'versao', v.versao, 'recebida_em', v.recebida_em,
             'pelo_nome', l.pelo_nome,
             'so_dele', meus.chaves is not null,
             'plano_mudou', plt_privado.fn_corte_plano_mudou(p.id),
             'moveis_a_mais', greatest(jsonb_array_length(coalesce(v.resumo -> 'moveis', '[]'::jsonb))
                                       - (select count(*) from public.plt_cards c2
                                           where c2.pedido_id = v_card.pedido_id and c2.tipo = 'unidade' and c2.arquivado_em is null
                                             and (c2.espiao is null or c2.espiao = plt_privado.fn_espiao_atual())), 0),
             'chapas', (select coalesce(jsonb_agg(jsonb_build_object(
                           'id', c.id, 'maquina', c.maquina, 'ordem', c.ordem, 'numero', c.numero, 'material', c.material,
                           'espessura', c.espessura, 'sobra', c.sobra, 'pecas', c.pecas, 'tempo_s', c.tempo_s,
                           'cortada_em', c.cortada_em, 'cortada_por', u.nome) order by c.maquina, c.ordem), '[]'::jsonb)
                          from public.plt_corte_chapas c
                          left join public.plt_usuarios u on u.id = c.cortada_por
                         where c.versao_id = p.versao_atual_id
                           and (meus.chaves is null or c.moveis && meus.chaves)
                           and (c.espiao is null or c.espiao = plt_privado.fn_espiao_atual())))
             order by p.recebido_em desc), '[]'::jsonb)
      from public.plt_corte_ligacoes l
      join public.plt_corte_projetos p on p.id = l.projeto_id and p.situacao = 'dentro'
                                      and (p.espiao is null or p.espiao = plt_privado.fn_espiao_atual())
      join public.plt_corte_versoes v on v.id = p.versao_atual_id
      left join lateral (select array_agg(m.movel_chave) as chaves from public.plt_corte_moveis m
                          where m.card_id = v_card.id and m.projeto_id = p.id and m.desfeito_em is null
                            and (m.espiao is null or m.espiao = plt_privado.fn_espiao_atual())) meus on true
     where v_card.pedido_id is not null and l.pedido_id = v_card.pedido_id and l.desligado_em is null
       and (l.espiao is null or l.espiao = plt_privado.fn_espiao_atual())));
end;
$$;
revoke all on function public.plt_fn_card_corte(bigint) from public, anon;
grant execute on function public.plt_fn_card_corte(bigint) to authenticated;

-- ------------------------------------------------- 5 · o quadro: o resumo do corte na MESMA leitura
-- Recriada da versão viva (20261211320000, a do filtro do espião) com o resumo do corte
-- (`corte`) — a chave só nasce quando o card tem projeto ligado (E-237).
CREATE OR REPLACE FUNCTION plt_privado.fn_quadro_cards(p_ids bigint[])
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  -- RECRIADA DEPOIS DA TROCA (SESSAO-96: a chave `corte`; A-326 — a trava da 75 aceita)
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', c.id, 'espiao', c.espiao is not null, 'tipo', c.tipo, 'pedido_id', c.pedido_id, 'card_pai_id', c.card_pai_id,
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
         -- SESSAO-96: o corte do FACTORY (as chapas por máquina) — só quando há projeto ligado
         || case when ct.corte is null then '{}'::jsonb
                 else jsonb_build_object('corte', ct.corte) end
         order by o.ord), '[]'::jsonb)
    from unnest(p_ids) with ordinality as o(id, ord)
    join (select * from public.plt_cards where (plt_cards.espiao is null or plt_cards.espiao = plt_privado.fn_espiao_atual())) c on c.id = o.id
    join plt_privado.vw_card_ordem v on v.id = c.id
    -- SESSAO-50 (bloco A): a regra única da observação — UMA chamada por página
    left join plt_privado.fn_observacao_das_unidades(p_ids) ob on ob.card_id = c.id
    -- SESSAO-73: as capas da página — UMA chamada por página
    left join plt_privado.fn_capas_dos_cards(p_ids) cp on cp.card_id = c.id
    -- SESSAO-96: o corte da página — UMA chamada por página
    left join plt_privado.fn_corte_dos_cards(p_ids) ct on ct.card_id = c.id;
$function$;

-- ------------------------------------------------- 6 · o armário privado (o desenho das chapas)
-- A regra do armário: o arquivo é de uma versão que a pessoa enxerga, de um projeto de
-- dentro, e a pessoa vê alguma máquina (ou liga). Execute para `authenticated` (E-391).
create or replace function plt_privado.fn_corte_pode_ler(p_nome text)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select plt_privado.fn_corte_pode_algum()
     and exists (select 1 from public.plt_corte_versoes v
                   join public.plt_corte_projetos p on p.id = v.projeto_id and p.situacao = 'dentro'
                  where v.arquivo_caminho = p_nome
                    and (v.espiao is null or v.espiao = plt_privado.fn_espiao_atual())
                    and (p.espiao is null or p.espiao = plt_privado.fn_espiao_atual()));
$$;
revoke all on function plt_privado.fn_corte_pode_ler(text) from public, anon;
grant execute on function plt_privado.fn_corte_pode_ler(text) to authenticated;
-- as que a regra chama por dentro (definer) não precisam de execute de quem lê, mas a de
-- fora sim: o schema privado precisa de usage (já dado pela 89 para a regra do 3D)

do $$
begin
  if to_regclass('storage.buckets') is not null then
    insert into storage.buckets (id, name, public, file_size_limit)
    values ('plt-cortes', 'plt-cortes', false, 4194304)
    on conflict (id) do nothing;
  end if;
  if to_regclass('storage.objects') is not null and to_regprocedure('storage.foldername(text)') is not null then
    execute 'drop policy if exists plt_cortes_ler on storage.objects';
    execute $p$create policy plt_cortes_ler on storage.objects for select to authenticated
              using (bucket_id = 'plt-cortes' and (storage.foldername(name))[1] = 'projetos'
                     and (select plt_privado.fn_corte_pode_ler(name)))$p$;
    -- gravar e apagar: só a chave de serviço (a porta da API e o roteiro do PC)
  end if;
end;
$$;
