-- ============================================================================
-- SESSAO-60 · Chat 2.0 · Fundação — 1/3: o esquema, o validador por tipo e a
-- maquinaria de gravar mensagem (branch sessao-59-chat-base; faixa 20261201100000–109999)
-- ↪️ renumerada de 20261201100000 para 20261201100500: a troca de peças
-- (SESSAO-59, já no ar) ocupou a 20261201100000 — duas com a mesma versão
-- confundem o registro do aplicador.
--
-- O vocabulário inteiro do chat novo nasce aqui; as frentes de arquivos,
-- emojis e grupos só PREENCHEM os encaixes (guia comum §4.2):
--
--   1 · plt_chat_mensagens: tipos novos (sistema, anexo, audio, figurinha,
--       enquete, chamada), `dados jsonb` (o que varia por tipo), `resposta_a`
--       (a citada), `encaminhada`, `cliente_id` (envio idempotente: o mesmo
--       id do aparelho duas vezes = uma mensagem só)
--   2 · o validador por tipo: plt_privado.fn_chat_validar_dados despacha para
--       uma função por tipo; as dos tipos ainda não ligados RECUSAM. Cada
--       frente troca SÓ a sua (create or replace na própria migration);
--       ninguém mexe na despachante depois desta.
--   3 · as preferências da pessoa na conversa (plt_chat_participantes):
--       fixada, arquivada, silenciada até, marcada como não lida
--   4 · reações, favoritas e mensagens fixadas — três tabelas pequenas de
--       ESTADO (como o ponteiro de leitura), lidas só pelas portas
--   5 · a busca em português (índice GIN sobre o texto sem acento)
--   6 · a maquinaria única de gravar mensagem (plt_privado.fn_chat_inserir) e
--       o gatilho que empurra pelo websocket (recriado POR INTEIRO a partir da
--       vigente, 20261014180000_plt_conversa_do_card.sql)
--   7 · websocket: o tópico dos efêmeros (digitando / gravando áudio), em que
--       o PARTICIPANTE escreve, e o canal de presença "online agora"
--
-- Aditiva para o site de hoje: nenhuma porta antiga muda de forma; as colunas
-- novas têm padrão; a leitura direta de plt_chat_participantes continua nas
-- mesmas colunas (as preferências novas ficam fora da API — são da pessoa).
-- Nada aqui toca as tabelas da integração.
-- ============================================================================
set local lock_timeout = '5s';

-- ----------------------------------------------------------------------------
-- 1 · plt_chat_mensagens: as colunas novas
-- ----------------------------------------------------------------------------
alter table public.plt_chat_mensagens add column if not exists dados       jsonb;
alter table public.plt_chat_mensagens add column if not exists resposta_a  bigint references public.plt_chat_mensagens (id);
alter table public.plt_chat_mensagens add column if not exists encaminhada boolean not null default false;
alter table public.plt_chat_mensagens add column if not exists cliente_id  uuid;

comment on column public.plt_chat_mensagens.dados is
  'SESSAO-60 (Chat 2.0): o que varia por tipo (formato no handoff da fundação). Nulo no texto simples. Validado por plt_privado.fn_chat_validar_dados (gatilho), nunca guarda o que já está noutra tabela.';
comment on column public.plt_chat_mensagens.resposta_a is
  'SESSAO-60: a mensagem citada (responder). Sempre da mesma conversa (a porta confere).';
comment on column public.plt_chat_mensagens.encaminhada is
  'SESSAO-60: veio de "Encaminhar" — a bolha mostra "Encaminhada".';
comment on column public.plt_chat_mensagens.cliente_id is
  'SESSAO-60: o id que o aparelho gerou para o envio — reenviar depois de cair a rede devolve a mesma mensagem (único por autor).';

-- Os tipos: os de hoje + os do Chat 2.0. `not valid` + validate (E-19).
-- SESSAO-67 (auditoria): dentro da MESMA transação o `add constraint` já
-- segura a trava da tabela até o fim (o validate não alivia nada aqui) — com
-- o volume de hoje é rápido; por isso a ligação é fora do expediente.
alter table public.plt_chat_mensagens drop constraint if exists plt_chat_mensagens_tipo_ck;
alter table public.plt_chat_mensagens add constraint plt_chat_mensagens_tipo_ck check (
  tipo in ('texto', 'aniversario', 'mencao', 'sistema', 'anexo', 'audio', 'figurinha', 'enquete', 'chamada')
) not valid;
alter table public.plt_chat_mensagens validate constraint plt_chat_mensagens_tipo_ck;

-- Quem assina cada tipo: sistema pode não ter autor ("Fulano adicionou
-- Beltrano" tem; o aviso automático não); os tipos novos sempre têm.
alter table public.plt_chat_mensagens drop constraint if exists plt_chat_mensagens_autor_ck;
alter table public.plt_chat_mensagens add constraint plt_chat_mensagens_autor_ck check (
  (tipo = 'texto' and autor_id is not null and sobre_usuario_id is null)
  or (tipo = 'aniversario' and autor_id is null and sobre_usuario_id is not null)
  or (tipo = 'mencao' and autor_id is not null and card_id is not null)
  or (tipo = 'sistema' and sobre_usuario_id is null)
  or (tipo in ('anexo', 'audio', 'figurinha', 'enquete', 'chamada') and autor_id is not null and sobre_usuario_id is null)
) not valid;
alter table public.plt_chat_mensagens validate constraint plt_chat_mensagens_autor_ck;

-- O texto: até 2.000 sempre; vazio só onde ele é legenda opcional (anexo,
-- áudio, figurinha, chamada). Na enquete o texto é a pergunta.
alter table public.plt_chat_mensagens drop constraint if exists plt_chat_mensagens_texto_ck;
alter table public.plt_chat_mensagens add constraint plt_chat_mensagens_texto_ck check (
  char_length(texto) <= 2000
  and (char_length(texto) >= 1 or tipo in ('anexo', 'audio', 'figurinha', 'chamada')
       -- ↩️ SESSAO-68: a apagada fica sem texto (apagar é apagar de verdade)
       or apagada_em is not null)
) not valid;
alter table public.plt_chat_mensagens validate constraint plt_chat_mensagens_texto_ck;

-- envio idempotente: um cliente_id por autor
create unique index if not exists plt_chat_mensagens_cliente_uq
  on public.plt_chat_mensagens (autor_id, cliente_id) where cliente_id is not null;
-- revisão r1: o índice da página e da última mensagem — (conversa, id) — passa
-- a levar o autor junto (INCLUDE): a contagem das não lidas da lista e da
-- abertura lê só o índice, sem tocar na mensagem. Recriado só se ainda não
-- tem o autor (rodar de novo não refaz). É a MESMA chave de setembro (o nome
-- também): nenhum índice a mais.
do $$
begin
  if not exists (
    select 1 from pg_indexes
     where schemaname = 'public' and indexname = 'plt_chat_mensagens_conversa_idx'
       and indexdef ilike '%include%autor_id%') then
    drop index if exists public.plt_chat_mensagens_conversa_idx;
    create index plt_chat_mensagens_conversa_idx
      on public.plt_chat_mensagens (conversa_id, id desc) include (autor_id);
  end if;
end;
$$;

-- a chave estrangeira da citada (parcial: só as respostas)
create index if not exists plt_chat_mensagens_resposta_idx
  on public.plt_chat_mensagens (resposta_a) where resposta_a is not null;

-- ----------------------------------------------------------------------------
-- 2 · O validador por tipo (o contrato das frentes)
-- ----------------------------------------------------------------------------

-- texto: dados nulo, ou só as menções {"mencoes": [uuid…], "todos": bool}
create or replace function plt_privado.fn_chat_validar_texto(p_dados jsonb)
returns void
language plpgsql
immutable
set search_path = public, pg_temp
as $$
declare
  v_chave text;
  v_item  jsonb;
begin
  if p_dados is null then
    return;
  end if;
  for v_chave in select jsonb_object_keys(p_dados) loop
    if v_chave not in ('mencoes', 'todos') then
      raise exception 'A mensagem de texto só leva menções.' using errcode = 'check_violation';
    end if;
  end loop;
  if p_dados ? 'todos' and jsonb_typeof(p_dados -> 'todos') <> 'boolean' then
    raise exception 'A menção a todos veio num formato que o chat não aceita.' using errcode = 'check_violation';
  end if;
  if p_dados ? 'mencoes' then
    if jsonb_typeof(p_dados -> 'mencoes') <> 'array' or jsonb_array_length(p_dados -> 'mencoes') > 50 then
      raise exception 'As menções vieram num formato que o chat não aceita (no máximo 50 pessoas).' using errcode = 'check_violation';
    end if;
    for v_item in select jsonb_array_elements(p_dados -> 'mencoes') loop
      if jsonb_typeof(v_item) <> 'string'
         or (v_item #>> '{}') !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
        raise exception 'Menção a uma pessoa que o chat não reconhece.' using errcode = 'check_violation';
      end if;
    end loop;
  end if;
end;
$$;

-- sistema: {"acao": "…", …} — o texto da mensagem já é a frase pronta
-- ("Fulano adicionou Beltrano"); dados só diz o que aconteceu.
create or replace function plt_privado.fn_chat_validar_sistema(p_dados jsonb)
returns void
language plpgsql
immutable
set search_path = public, pg_temp
as $$
begin
  if p_dados is null or coalesce(jsonb_typeof(p_dados -> 'acao'), '') <> 'string'
     or char_length(p_dados ->> 'acao') not between 1 and 40 then
    raise exception 'Mensagem do sistema sem a ação que aconteceu.' using errcode = 'check_violation';
  end if;
end;
$$;

-- Os tipos que ainda não estão ligados: RECUSAM. A frente dona troca a sua
-- por create or replace (mesma assinatura: (jsonb) returns void).
--   anexo → frente de arquivos · audio → frente de arquivos
--   figurinha → frente de emojis e figurinhas · enquete → frente de grupos
--   chamada → frente de chamadas
create or replace function plt_privado.fn_chat_validar_anexo(p_dados jsonb)
returns void language plpgsql immutable set search_path = public, pg_temp as $$
begin
  raise exception 'Este tipo de mensagem ainda não está ligado nesta versão do chat.' using errcode = 'feature_not_supported';
end;
$$;
create or replace function plt_privado.fn_chat_validar_audio(p_dados jsonb)
returns void language plpgsql immutable set search_path = public, pg_temp as $$
begin
  raise exception 'Este tipo de mensagem ainda não está ligado nesta versão do chat.' using errcode = 'feature_not_supported';
end;
$$;
create or replace function plt_privado.fn_chat_validar_figurinha(p_dados jsonb)
returns void language plpgsql immutable set search_path = public, pg_temp as $$
begin
  raise exception 'Este tipo de mensagem ainda não está ligado nesta versão do chat.' using errcode = 'feature_not_supported';
end;
$$;
create or replace function plt_privado.fn_chat_validar_enquete(p_dados jsonb)
returns void language plpgsql immutable set search_path = public, pg_temp as $$
begin
  raise exception 'Este tipo de mensagem ainda não está ligado nesta versão do chat.' using errcode = 'feature_not_supported';
end;
$$;
create or replace function plt_privado.fn_chat_validar_chamada(p_dados jsonb)
returns void language plpgsql immutable set search_path = public, pg_temp as $$
begin
  raise exception 'Este tipo de mensagem ainda não está ligado nesta versão do chat.' using errcode = 'feature_not_supported';
end;
$$;

-- A DESPACHANTE (não se edita depois desta migration): forma geral (objeto,
-- até 8 kB) e a função do tipo.
create or replace function plt_privado.fn_chat_validar_dados(p_tipo text, p_dados jsonb)
returns void
language plpgsql
-- SESSAO-67 (auditoria): stable, não immutable — o validador da figurinha lê tabela
stable
set search_path = public, pg_temp
as $$
begin
  if p_dados is not null and (jsonb_typeof(p_dados) <> 'object' or octet_length(p_dados::text) > 8000) then
    raise exception 'Os dados da mensagem vieram num formato que o chat não aceita.' using errcode = 'check_violation';
  end if;
  case p_tipo
    when 'texto'       then perform plt_privado.fn_chat_validar_texto(p_dados);
    when 'sistema'     then perform plt_privado.fn_chat_validar_sistema(p_dados);
    when 'anexo'       then perform plt_privado.fn_chat_validar_anexo(p_dados);
    when 'audio'       then perform plt_privado.fn_chat_validar_audio(p_dados);
    when 'figurinha'   then perform plt_privado.fn_chat_validar_figurinha(p_dados);
    when 'enquete'     then perform plt_privado.fn_chat_validar_enquete(p_dados);
    when 'chamada'     then perform plt_privado.fn_chat_validar_chamada(p_dados);
    when 'aniversario', 'mencao' then
      if p_dados is not null then
        raise exception 'Esta mensagem não leva dados.' using errcode = 'check_violation';
      end if;
    else
      raise exception 'Tipo de mensagem desconhecido.' using errcode = 'check_violation';
  end case;
end;
$$;

comment on function plt_privado.fn_chat_validar_dados(text, jsonb) is
  'SESSAO-60 (Chat 2.0): a despachante do validador por tipo — chamada pelo gatilho antes de gravar (vale para todos, até a chave de serviço: M-14). Cada frente troca só a função do SEU tipo (fn_chat_validar_<tipo>); esta não se edita.';

-- security definer (E-14): a chave de serviço (as funções do servidor das
-- frentes) também grava, e ela não executa as validadoras.
create or replace function plt_privado.fn_chat_validar_mensagem()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  perform plt_privado.fn_chat_validar_dados(new.tipo, new.dados);
  return new;
end;
$$;

drop trigger if exists plt_chat_mensagens_validar on public.plt_chat_mensagens;
create trigger plt_chat_mensagens_validar
  before insert or update of dados on public.plt_chat_mensagens
  for each row execute function plt_privado.fn_chat_validar_mensagem();

-- A prévia que a lista e os sinais levam: SÓ os campos que a interface usa
-- para escrever "🎤 Áudio 0:42", "📄 relatorio.pdf", "📊 Enquete: …" — nunca
-- o caminho do arquivo nem o resto dos dados.
create or replace function plt_privado.fn_chat_previa_dados(p_tipo text, p_dados jsonb)
returns jsonb
language sql
immutable
parallel safe
as $$
  select case
    when p_dados is null or p_tipo in ('texto', 'aniversario', 'mencao') then null
    else nullif(jsonb_strip_nulls(jsonb_build_object(
      'nome',       left(p_dados ->> 'nome', 80),
      'mime',       left(p_dados ->> 'mime', 80),
      'duracao_s',  case when jsonb_typeof(p_dados -> 'duracao_s') = 'number' then p_dados -> 'duracao_s' end,
      'imagem',     case when jsonb_typeof(p_dados -> 'imagem') = 'boolean' then p_dados -> 'imagem' end,
      'video',      case when jsonb_typeof(p_dados -> 'video') = 'boolean' then p_dados -> 'video' end,
      'situacao',   left(p_dados ->> 'situacao', 20),
      'acao',       left(p_dados ->> 'acao', 40))), '{}'::jsonb)
  end;
$$;

-- ----------------------------------------------------------------------------
-- 3 · As preferências da pessoa na conversa (P3: até 5 fixadas)
-- ----------------------------------------------------------------------------
alter table public.plt_chat_participantes add column if not exists fixada_em        timestamptz;
alter table public.plt_chat_participantes add column if not exists arquivada_ate    bigint;
alter table public.plt_chat_participantes add column if not exists silenciada_ate   timestamptz;
alter table public.plt_chat_participantes add column if not exists marcada_nao_lida boolean not null default false;

comment on column public.plt_chat_participantes.fixada_em is
  'SESSAO-60 (P3): fixada no topo da lista desta pessoa — a ordem de fixação é a ordem no topo (até 5).';
comment on column public.plt_chat_participantes.arquivada_ate is
  'SESSAO-60: arquivada — o id da última mensagem na hora de arquivar. Mensagem mais nova que isso traz a conversa de volta à lista (salvo silenciada), SEM gravar nada no caminho quente do envio.';
comment on column public.plt_chat_participantes.silenciada_ate is
  'SESSAO-60: silenciada até (8 h, 1 semana ou infinity = sempre). Silenciada não soma no badge — menos menção a você.';
comment on column public.plt_chat_participantes.marcada_nao_lida is
  'SESSAO-60: "marcar como não lida" (a bolinha). Abrir a conversa desmarca.';

-- As preferências são da pessoa: os outros participantes não as leem pela
-- API (E-50: leitura de usuário por coluna, com grant explícito). A lista lê
-- tudo pela porta.
revoke select on public.plt_chat_participantes from authenticated;
grant select (conversa_id, usuario_id, papel, ultima_lida_id, entrou_em, saiu_em)
  on public.plt_chat_participantes to authenticated;

-- ----------------------------------------------------------------------------
-- 4 · Reações, favoritas e mensagens fixadas (estado, como o ponteiro de
--     leitura — guardam o agora; não são fatos da história)
-- ----------------------------------------------------------------------------
create table if not exists public.plt_chat_reacoes (
  mensagem_id bigint not null references public.plt_chat_mensagens (id),
  usuario_id  uuid   not null references public.plt_usuarios (id) on delete cascade,
  emoji       text   not null,
  criada_em   timestamptz not null default now(),
  primary key (mensagem_id, usuario_id),
  constraint plt_chat_reacoes_emoji_ck check (octet_length(emoji) between 1 and 64)
);
create index if not exists plt_chat_reacoes_usuario_idx on public.plt_chat_reacoes (usuario_id);
alter table public.plt_chat_reacoes enable row level security;
revoke all on table public.plt_chat_reacoes from public, anon, authenticated;
comment on table public.plt_chat_reacoes is
  'SESSAO-60 (P5): uma reação por pessoa por mensagem (tocar de novo tira; outra troca). Lida só pelas portas — a página de mensagens traz as reações AGREGADAS (emoji, quantidade, se eu reagi).';

create table if not exists public.plt_chat_favoritas (
  usuario_id  uuid   not null references public.plt_usuarios (id) on delete cascade,
  mensagem_id bigint not null references public.plt_chat_mensagens (id),
  criada_em   timestamptz not null default now(),
  primary key (usuario_id, mensagem_id)
);
create index if not exists plt_chat_favoritas_mensagem_idx on public.plt_chat_favoritas (mensagem_id);
alter table public.plt_chat_favoritas enable row level security;
revoke all on table public.plt_chat_favoritas from public, anon, authenticated;
comment on table public.plt_chat_favoritas is
  'SESSAO-60: as mensagens favoritas de cada pessoa (pessoal — ninguém mais vê). A chave (pessoa, mensagem) serve a lista "Mensagens favoritas" por cursor (a mensagem mais nova primeiro).';

create table if not exists public.plt_chat_fixadas (
  mensagem_id bigint primary key references public.plt_chat_mensagens (id),
  conversa_id bigint not null references public.plt_chat_conversas (id),
  fixada_por  uuid references public.plt_usuarios (id) on delete set null,
  fixada_em   timestamptz not null default now()
);
create index if not exists plt_chat_fixadas_conversa_idx on public.plt_chat_fixadas (conversa_id, fixada_em);
create index if not exists plt_chat_fixadas_por_idx on public.plt_chat_fixadas (fixada_por);
alter table public.plt_chat_fixadas enable row level security;
revoke all on table public.plt_chat_fixadas from public, anon, authenticated;
comment on table public.plt_chat_fixadas is
  'SESSAO-60 (P4): até 3 mensagens fixadas por conversa (a faixa do topo), com quem fixou e quando.';

-- ----------------------------------------------------------------------------
-- 5 · A busca em português — sem acento ("voce" acha "você") e por prefixo
--     ("mensagem" acha "mensagens"). Índice parcial: só o que se pode achar.
-- ----------------------------------------------------------------------------
create or replace function plt_privado.fn_chat_sem_acento(p_texto text)
returns text
language sql
immutable
parallel safe
as $$
  select translate(lower(p_texto),
                   'áàâãäåéèêëíìîïóòôõöúùûüçñ',
                   'aaaaaaeeeeiiiiooooouuuucn');
$$;

create index if not exists plt_chat_mensagens_busca_idx
  on public.plt_chat_mensagens
  using gin (to_tsvector('portuguese', plt_privado.fn_chat_sem_acento(texto)))
  where apagada_em is null;

-- O termo digitado vira consulta por prefixo; nulo = nada que buscar.
create or replace function plt_privado.fn_chat_consulta_busca(p_termo text)
returns tsquery
language plpgsql
-- SESSAO-67 (auditoria): stable (websearch_to_tsquery com idioma não é imutável)
stable
set search_path = public, pg_temp
as $$
declare
  v_texto text := btrim(coalesce(p_termo, ''));
  v_q     tsquery;
begin
  if char_length(v_texto) < 2 then
    return null;
  end if;
  v_q := websearch_to_tsquery('portuguese', plt_privado.fn_chat_sem_acento(left(v_texto, 100)));
  if numnode(v_q) = 0 then
    return null;
  end if;
  -- SESSAO-67 (auditoria): "guarda-roupa" e as aspas viravam FRASE (<->), e a
  -- frase obriga o banco a recalcular o texto de CADA mensagem achada pelo
  -- índice (2,6 s com 36 mil mensagens). Todas as palavras (&) vem do índice.
  return regexp_replace(
           regexp_replace(v_q::text, '<(-|[0-9]+)>', '&', 'g'),
           '''([^'']+)''', '''\1'':*', 'g')::tsquery;
end;
$$;

-- ----------------------------------------------------------------------------
-- 6 · Regras e maquinaria
-- ----------------------------------------------------------------------------

-- A mensagem continua só-inserção (recriada da vigente, 20261014180000): a
-- única mudança aceita é a das portas (texto, editada, apagada e — para a
-- frente de chamadas encerrar a sua — os dados); o resto nunca muda.
create or replace function plt_privado.fn_chat_mensagem_imutavel()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if tg_op = 'UPDATE'
     and coalesce(current_setting('plt.chat_maquinaria', true), '') = 'on'
     and new.id = old.id and new.conversa_id = old.conversa_id
     and new.autor_id is not distinct from old.autor_id and new.tipo = old.tipo
     and new.criada_em = old.criada_em and new.card_id is not distinct from old.card_id
     and new.sobre_usuario_id is not distinct from old.sobre_usuario_id
     -- SESSAO-60: a citada, a marca de encaminhada e o id do aparelho também não mudam
     and new.resposta_a is not distinct from old.resposta_a
     and new.encaminhada = old.encaminhada
     and new.cliente_id is not distinct from old.cliente_id then
    return new;
  end if;
  raise exception 'Mensagem do chat só muda pela porta de editar/apagar — e nunca se apaga de verdade.';
end;
$$;

-- O ponteiro mais atrasado da conversa (só gente ativa, sem a conta do
-- tablet). Uma mensagem MINHA está "lida por todos" quando id <= este valor
-- (o meu ponteiro já passou dela ao enviar) — vale para a particular (✓✓) e
-- para o grupo, para qualquer pessoa que olhe.
create or replace function plt_privado.fn_chat_min_lida(p_conversa_id bigint)
returns bigint
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select coalesce(min(p.ultima_lida_id), 0)
    from public.plt_chat_participantes p
    join public.plt_usuarios u on u.id = p.usuario_id and u.ativo and not u.conta_tablet
   where p.conversa_id = p_conversa_id
     and p.saiu_em is null;
$$;

-- Empurra um evento no canal da CONVERSA (o par do fn_chat_sinal, que é o da
-- pessoa). Sem Realtime (teste local antigo), não faz nada.
create or replace function plt_privado.fn_chat_sinal_conversa(p_conversa_id bigint, p_evento text, p_dados jsonb)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if to_regprocedure('realtime.send(jsonb,text,text,boolean)') is not null then
    perform realtime.send(p_dados, p_evento, 'plt-chat-c:' || p_conversa_id::text, true);
  end if;
end;
$$;

-- O "lida" da conversa: quando o ponteiro mais atrasado anda, quem está com a
-- conversa aberta pinta ✓✓ nas suas mensagens (sem reler).
create or replace function plt_privado.fn_chat_avisar_min_lida(p_conversa_id bigint, p_antes bigint)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_depois bigint := plt_privado.fn_chat_min_lida(p_conversa_id);
begin
  if v_depois is distinct from p_antes then
    perform plt_privado.fn_chat_sinal_conversa(p_conversa_id, 'lida',
      jsonb_build_object('conversa_id', p_conversa_id, 'min_lida', v_depois));
  end if;
end;
$$;

-- Quem pode mencionar todos (@todos): a frente de grupos troca pela regra P12
-- (grupo com mais de 10 pessoas: só admins; canal: só quem publica).
create or replace function plt_privado.fn_chat_pode_mencionar_todos(p_conversa_id bigint, p_usuario uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select plt_privado.fn_chat_administra(p_conversa_id, p_usuario)
      or exists (select 1 from public.plt_chat_conversas c
                  where c.id = p_conversa_id and c.tipo = 'avisos'
                    and plt_privado.fn_chat_pode_escrever(p_conversa_id, p_usuario));
$$;

-- Quem pode fixar mensagem (P4): na particular os dois; no grupo quem
-- administra; nos avisos quem publica. A frente de grupos troca esta.
create or replace function plt_privado.fn_chat_pode_fixar_mensagem(p_conversa_id bigint, p_usuario uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select case c.tipo
           when 'particular' then exists (
             select 1 from public.plt_chat_participantes p
              where p.conversa_id = c.id and p.usuario_id = p_usuario and p.saiu_em is null)
           when 'avisos' then plt_privado.fn_chat_pode_escrever(c.id, p_usuario)
           else plt_privado.fn_chat_administra(c.id, p_usuario)
         end
    from public.plt_chat_conversas c
   where c.id = p_conversa_id;
$$;

-- A MAQUINARIA ÚNICA de gravar mensagem: a porta de envio, o encaminhar e as
-- frentes (mensagem de sistema dos grupos, a de chamada) gravam por aqui.
-- Idempotente pelo cliente_id; a citada tem de ser da mesma conversa e não
-- apagada; a própria mensagem já conta como lida para quem escreveu.
-- NÃO confere participação nem permissão — isso é de quem chama.
create or replace function plt_privado.fn_chat_inserir(
  p_conversa_id bigint,
  p_autor       uuid,
  p_tipo        text,
  p_texto       text,
  p_dados       jsonb   default null,
  p_resposta_a  bigint  default null,
  p_cliente_id  uuid    default null,
  p_encaminhada boolean default false,
  out mensagem  public.plt_chat_mensagens,
  out nova      boolean
)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_min bigint;
begin
  nova := false;
  if p_cliente_id is not null and p_autor is not null then
    select * into mensagem from public.plt_chat_mensagens m
     where m.autor_id = p_autor and m.cliente_id = p_cliente_id;
    if found then
      if mensagem.conversa_id <> p_conversa_id then
        raise exception 'Este envio já foi usado noutra conversa.' using errcode = 'check_violation';
      end if;
      return;                                   -- o mesmo envio de novo: a mesma mensagem
    end if;
  end if;

  if p_resposta_a is not null and not exists (
       select 1 from public.plt_chat_mensagens r
        where r.id = p_resposta_a and r.conversa_id = p_conversa_id and r.apagada_em is null) then
    raise exception 'A mensagem que você respondeu não está mais disponível nesta conversa.'
      using errcode = 'check_violation';
  end if;

  begin
    insert into public.plt_chat_mensagens
      (conversa_id, autor_id, tipo, texto, dados, resposta_a, encaminhada, cliente_id)
    values
      (p_conversa_id, p_autor, p_tipo, coalesce(p_texto, ''), p_dados, p_resposta_a,
       coalesce(p_encaminhada, false), p_cliente_id)
    returning * into mensagem;
  exception when unique_violation then
    -- dois envios iguais ao mesmo tempo (duas abas, rede que repete): fica um
    select * into mensagem from public.plt_chat_mensagens m
     where m.autor_id = p_autor and m.cliente_id = p_cliente_id;
    if not found then
      raise;
    end if;
    return;
  end;
  nova := true;

  if p_autor is not null then
    v_min := plt_privado.fn_chat_min_lida(p_conversa_id);
    update public.plt_chat_participantes x
       set ultima_lida_id = greatest(x.ultima_lida_id, mensagem.id),
           marcada_nao_lida = false
     where x.conversa_id = p_conversa_id
       and x.usuario_id = p_autor;
    perform plt_privado.fn_chat_avisar_min_lida(p_conversa_id, v_min);
  end if;
end;
$$;

comment on function plt_privado.fn_chat_inserir(bigint, uuid, text, text, jsonb, bigint, uuid, boolean) is
  'SESSAO-60 (Chat 2.0): o ÚNICO caminho para gravar mensagem nova — porta de envio, encaminhar, e as frentes (sistema dos grupos, chamada). Idempotente pelo cliente_id; não confere permissão (é de quem chama). Devolve a mensagem e se ela é nova.';

-- A mensagem pronta para a tela (o mesmo formato da página de mensagens) —
-- usada pelas portas de escrita (quem envia não relê nada).
create or replace function plt_privado.fn_chat_mensagem_json(p_msg public.plt_chat_mensagens, p_eu uuid)
returns jsonb
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select jsonb_build_object(
    'id', p_msg.id, 'conversa_id', p_msg.conversa_id, 'autor_id', p_msg.autor_id,
    'autor_nome', coalesce(u.nome, 'Sistema'), 'autor_foto', u.foto_caminho,
    'tipo', p_msg.tipo,
    'texto', case when p_msg.apagada_em is null then p_msg.texto end,
    'dados', case when p_msg.apagada_em is null then p_msg.dados end,
    'criada_em', p_msg.criada_em, 'card_id', p_msg.card_id,
    'editada_em', p_msg.editada_em, 'apagada_em', p_msg.apagada_em,
    'editada_vezes', (select count(*)::int from public.plt_chat_versoes v where v.mensagem_id = p_msg.id),
    'encaminhada', p_msg.encaminhada,
    'cliente_id', case when p_msg.autor_id = p_eu then p_msg.cliente_id end,
    'resposta', (
      select jsonb_build_object(
               'id', r.id, 'autor_id', r.autor_id, 'autor_nome', coalesce(ru.nome, 'Sistema'),
               'tipo', r.tipo,
               'texto', case when r.apagada_em is null then left(r.texto, 120) end,
               'previa_dados', case when r.apagada_em is null then plt_privado.fn_chat_previa_dados(r.tipo, r.dados) end,
               'apagada', r.apagada_em is not null)
        from public.plt_chat_mensagens r
        left join public.plt_usuarios ru on ru.id = r.autor_id
       where r.id = p_msg.resposta_a),
    'reacoes', coalesce((
      select jsonb_agg(jsonb_build_object('emoji', g.emoji, 'qtd', g.qtd, 'minha', g.minha)
                       order by g.qtd desc, g.primeira)
        from (select x.emoji, count(*)::int as qtd, bool_or(x.usuario_id = p_eu) as minha,
                     min(x.criada_em) as primeira
                from public.plt_chat_reacoes x
               where x.mensagem_id = p_msg.id
               group by x.emoji) g), '[]'::jsonb),
    'favorita', exists (select 1 from public.plt_chat_favoritas f
                         where f.usuario_id = p_eu and f.mensagem_id = p_msg.id))
    from (select 1) um
    left join public.plt_usuarios u on u.id = p_msg.autor_id;
$$;

-- O que vai ao vivo (recriada POR INTEIRO a partir da vigente,
-- 20261014180000): + o tipo, os dados, a citada e a marca de encaminhada na
-- conversa aberta; no sinal da pessoa, + o tipo, a prévia dos dados e se a
-- mensagem menciona ESTA pessoa (o badge da conversa silenciada).
create or replace function plt_privado.fn_chat_transmitir_mensagem()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_tipo       text;
  v_nome       text;
  v_autor_nome text;
  v_autor_foto text;
  v_sinal      jsonb;
  v_destino    uuid;
  v_p          record;
  v_todos      boolean;
  v_resposta   jsonb;
begin
  if to_regprocedure('realtime.send(jsonb,text,text,boolean)') is null then
    return null;
  end if;

  select c.tipo, c.nome into v_tipo, v_nome
    from public.plt_chat_conversas c where c.id = new.conversa_id;
  select u.nome, u.foto_caminho into v_autor_nome, v_autor_foto
    from public.plt_usuarios u where u.id = new.autor_id;

  if tg_op = 'UPDATE' then
    perform realtime.send(
      jsonb_build_object(
        'id', new.id, 'conversa_id', new.conversa_id,
        'texto', case when new.apagada_em is null then new.texto end,
        'dados', case when new.apagada_em is null then new.dados end,
        'editada_em', new.editada_em, 'apagada_em', new.apagada_em),
      'mensagem_mudou', 'plt-chat-c:' || new.conversa_id, true);
    -- SESSAO-60: a última mensagem da conversa mudou → a prévia da lista também
    if not exists (select 1 from public.plt_chat_mensagens m
                    where m.conversa_id = new.conversa_id and m.id > new.id) then
      v_sinal := jsonb_build_object(
        'conversa_id', new.conversa_id, 'mensagem_id', new.id,
        'apagada', new.apagada_em is not null,
        'previa', case when new.apagada_em is null then left(new.texto, 80) end,
        'previa_dados', case when new.apagada_em is null then plt_privado.fn_chat_previa_dados(new.tipo, new.dados) end);
      for v_destino in
        select p.usuario_id
          from public.plt_chat_participantes p
          join public.plt_usuarios u on u.id = p.usuario_id and u.ativo
         where p.conversa_id = new.conversa_id and p.saiu_em is null
      loop
        perform realtime.send(v_sinal, 'mensagem_mudou', 'plt-chat-u:' || v_destino::text, true);
      end loop;
    end if;
    return null;
  end if;

  if new.resposta_a is not null then
    select jsonb_build_object(
             'id', r.id, 'autor_id', r.autor_id, 'autor_nome', coalesce(ru.nome, 'Sistema'),
             'tipo', r.tipo, 'texto', case when r.apagada_em is null then left(r.texto, 120) end,
             'previa_dados', case when r.apagada_em is null then plt_privado.fn_chat_previa_dados(r.tipo, r.dados) end,
             'apagada', r.apagada_em is not null)
      into v_resposta
      from public.plt_chat_mensagens r
      left join public.plt_usuarios ru on ru.id = r.autor_id
     where r.id = new.resposta_a;
  end if;

  perform realtime.send(
    jsonb_build_object(
      'id',            new.id,
      'conversa_id',   new.conversa_id,
      'autor_id',      new.autor_id,
      'autor_nome',    coalesce(v_autor_nome, 'Sistema'),
      'autor_foto',    v_autor_foto,
      'tipo',          new.tipo,
      'texto',         new.texto,
      'dados',         new.dados,
      'card_id',       new.card_id,
      'criada_em',     new.criada_em,
      'encaminhada',   new.encaminhada,
      -- o id do aparelho: a aba de quem enviou troca a bolha local pela gravada
      -- mesmo quando o websocket chega antes da volta do envio (é um número ao
      -- acaso, não diz nada a quem não enviou)
      'cliente_id',    new.cliente_id,
      'resposta',      v_resposta,
      'editada_vezes', 0,
      'reacoes',       '[]'::jsonb,
      'favorita',      false),
    'mensagem', 'plt-chat-c:' || new.conversa_id, true);

  v_todos := coalesce((new.dados ->> 'todos')::boolean, false);
  v_sinal := jsonb_build_object(
    'conversa_id',   new.conversa_id,
    'tipo_conversa', v_tipo,
    'nome_conversa', v_nome,
    'mensagem_id',   new.id,
    'autor_id',      new.autor_id,
    'autor_nome',    coalesce(v_autor_nome, 'Sistema'),
    'autor_foto',    v_autor_foto,
    'tipo',          new.tipo,
    'previa',        left(new.texto, 80),
    'previa_dados',  plt_privado.fn_chat_previa_dados(new.tipo, new.dados),
    'criada_em',     new.criada_em);

  -- SESSAO-67 (auditoria): o sinal leva a situação de CADA pessoa (arquivada,
  -- silenciada) — o navegador decide o som e a lista sem reler nada; a conta
  -- de tablet do setor não mostra o chat e fica fora (como no fn_chat_min_lida).
  for v_p in
    select p.usuario_id,
           (p.arquivada_ate is not null and coalesce(p.silenciada_ate > now(), false)) as arquivada,
           coalesce(p.silenciada_ate > now(), false) as silenciada
      from public.plt_chat_participantes p
      join public.plt_usuarios u on u.id = p.usuario_id and u.ativo and not u.conta_tablet
     where p.conversa_id = new.conversa_id
       and p.saiu_em is null
  loop
    perform realtime.send(
      v_sinal || jsonb_build_object(
        'menciona',
        new.autor_id is distinct from v_p.usuario_id
        and (new.tipo = 'mencao' or v_todos
             or coalesce(new.dados -> 'mencoes' ? v_p.usuario_id::text, false)),
        'arquivada', v_p.arquivada,
        'silenciada', v_p.silenciada),
      'mensagem', 'plt-chat-u:' || v_p.usuario_id::text, true);
  end loop;

  return null;
end;
$$;

drop trigger if exists plt_chat_mensagens_transmitir on public.plt_chat_mensagens;
create trigger plt_chat_mensagens_transmitir
  after insert or update on public.plt_chat_mensagens
  for each row execute function plt_privado.fn_chat_transmitir_mensagem();

-- ----------------------------------------------------------------------------
-- 7 · Websocket: os efêmeros e a presença
-- ----------------------------------------------------------------------------
-- plt-chat-e:{conversa} — "digitando…" e "gravando áudio…": o PARTICIPANTE
-- ouve e ESCREVE (nada se grava no banco: o navegador transmite direto). É
-- um tópico separado do plt-chat-c de propósito: o Realtime confere a escrita
-- na ENTRADA do canal, sem olhar o nome do evento — se o participante pudesse
-- escrever no tópico dos dados, poderia forjar uma "mensagem". No tópico dos
-- efêmeros, o pior que alguém forja é um "digitando…".
-- plt-chat-online — a presença "online agora" (P14): toda pessoa ativa entra.

-- Pode ouvir? (recriada da vigente, 20260927180000) + os dois tópicos novos.
create or replace function plt_privado.fn_chat_pode_ouvir(p_topico text)
returns boolean
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu uuid := plt_privado.fn_usuario_atual();
begin
  if v_eu is null or p_topico is null then
    return false;
  end if;
  if p_topico = 'plt-chat-u:' || v_eu::text then
    return true;
  end if;
  if p_topico ~ '^plt-chat-c:[0-9]{1,18}$' then
    return plt_privado.fn_chat_participa(substring(p_topico from 12)::bigint);
  end if;
  -- SESSAO-60: os efêmeros da conversa (só quem participa)
  if p_topico ~ '^plt-chat-e:[0-9]{1,18}$' then
    return plt_privado.fn_chat_participa(substring(p_topico from 12)::bigint);
  end if;
  return false;
end;
$$;

-- Pode ESCREVER (transmitir do navegador)? Só nos efêmeros das próprias conversas.
create or replace function plt_privado.fn_chat_pode_transmitir(p_topico text)
returns boolean
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
begin
  if p_topico is null or plt_privado.fn_usuario_atual() is null then
    return false;
  end if;
  if p_topico ~ '^plt-chat-e:[0-9]{1,18}$' then
    return plt_privado.fn_chat_participa(substring(p_topico from 12)::bigint);
  end if;
  return false;
end;
$$;

revoke all on function plt_privado.fn_chat_pode_transmitir(text) from public, anon;
grant execute on function plt_privado.fn_chat_pode_transmitir(text) to authenticated;

do $$
begin
  if to_regclass('realtime.messages') is not null
     and to_regprocedure('realtime.topic()') is not null then
    -- escrever: só broadcast nos efêmeros da conversa, ou a presença da empresa
    execute 'drop policy if exists plt_chat_transmitir on realtime.messages';
    execute $sql$
      create policy plt_chat_transmitir on realtime.messages
        for insert to authenticated
        with check (
          (realtime.messages.extension = 'broadcast'
           and (select plt_privado.fn_chat_pode_transmitir(realtime.topic())))
          or (realtime.messages.extension = 'presence'
              and realtime.topic() = 'plt-chat-online'
              and (select plt_privado.fn_usuario_atual()) is not null))
    $sql$;
    -- ouvir a presença (o broadcast segue na plt_chat_ouvir, que usa fn_chat_pode_ouvir)
    execute 'drop policy if exists plt_chat_online_ouvir on realtime.messages';
    execute $sql$
      create policy plt_chat_online_ouvir on realtime.messages
        for select to authenticated
        using (realtime.messages.extension = 'presence'
               and realtime.topic() = 'plt-chat-online'
               and (select plt_privado.fn_usuario_atual()) is not null)
    $sql$;
  end if;
end;
$$;

-- ----------------------------------------------------------------------------
-- Permissões das funções internas (E-11): nada de fora executa a maquinaria
-- ----------------------------------------------------------------------------
revoke all on function plt_privado.fn_chat_inserir(bigint, uuid, text, text, jsonb, bigint, uuid, boolean) from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_mensagem_json(public.plt_chat_mensagens, uuid) from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_sinal_conversa(bigint, text, jsonb) from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_avisar_min_lida(bigint, bigint) from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_min_lida(bigint) from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_validar_dados(text, jsonb) from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_validar_texto(jsonb) from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_validar_sistema(jsonb) from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_validar_anexo(jsonb) from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_validar_audio(jsonb) from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_validar_figurinha(jsonb) from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_validar_enquete(jsonb) from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_validar_chamada(jsonb) from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_pode_mencionar_todos(bigint, uuid) from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_pode_fixar_mensagem(bigint, uuid) from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_consulta_busca(text) from public, anon, authenticated;
-- a do índice e a da prévia são puras (sem dado): quem consulta pode usar
revoke all on function plt_privado.fn_chat_sem_acento(text) from public, anon;
grant execute on function plt_privado.fn_chat_sem_acento(text) to authenticated;
revoke all on function plt_privado.fn_chat_previa_dados(text, jsonb) from public, anon;
grant execute on function plt_privado.fn_chat_previa_dados(text, jsonb) to authenticated;

-- fim da 1/3 da SESSAO-60
