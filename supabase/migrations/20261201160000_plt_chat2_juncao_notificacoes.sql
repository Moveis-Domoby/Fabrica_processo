-- ============================================================================
-- SESSAO-66 · Chat 2.0 — a junção das frentes + as notificações (P18)
--
--   1 · a página de mensagens JUNTA: a frente de arquivos recriou (+ "ouvido")
--       e a de grupos recriou (+ enquete, ciência, "visto por N") — as duas a
--       partir da fundação, então a de grupos (que roda depois) apagava o
--       "ouvido". Aqui as duas mudanças juntas + o que a chamada precisa
--       ("minha_resposta").
--   2 · a chamada na linha do tempo: o tipo `chamada` ligado (o validador é
--       desta frente) e o gatilho que grava a mensagem quando a chamada nasce
--       e a atualiza quando ela anda (tocando → em andamento → encerrada /
--       perdida / recusada / cancelada). A mensagem é o FATO "houve uma
--       chamada"; a situação e a duração vão nos dados (como a enquete
--       encerrada), pela maquinaria do chat.
--   3 · a gravação concluída vira um aviso de sistema na conversa
--       ("Ana gravou a chamada · enviada para contato@…" — o e-mail só
--       quando é o padrão da empresa; o digitado fica só para quem gravou).
--   4 · as notificações com o sistema fechado (Web Push): as assinaturas por
--       aparelho, a configuração (endereço + segredo da função `chat-push`) e
--       os gatilhos que chamam a função PELO FATO (mensagem nova, chamada
--       tocando / acabou) — pela fila do pg_net, sem relógio. Só chama se
--       algum destinatário tem aparelho assinado.
--   5 · as portas: assinar/cancelar/listar (logado) e as da função do
--       servidor (só a chave de serviço, conferindo o segredo).
--
-- Não grava, não muda e não apaga dado que já existe. A única linha nova é a
-- configuração do push, numa tabela nova, DESLIGADA (ligar é passo separado,
-- com o OK do dono — ver o handoff). Idempotente: roda duas vezes sem erro.
-- ============================================================================

-- SESSAO-67 (auditoria): como as outras nove da noite — nada espera trava
-- por mais de 5 s numa tabela em uso (desiste e avisa, em vez de travar o chat).
set local lock_timeout = '5s';

-- ----------------------------------------------------------------------------
-- 1 · A página de mensagens (fundação + arquivos + grupos + chamada)
-- ----------------------------------------------------------------------------
create or replace function public.plt_fn_chat_mensagens_v2(
  p_conversa_id bigint,
  p_antes_id    bigint  default null,
  p_limite      integer default 30,
  p_ate_id      bigint  default null
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu     uuid := plt_privado.fn_usuario_atual();
  v_admin  boolean := plt_privado.fn_eh_admin();
  v_lim    integer := least(greatest(coalesce(p_limite, 30), 1), 50);
  v_qtd    integer;
  v_msgs   jsonb;
  v_fix    jsonb;
  v_meu    public.plt_chat_participantes%rowtype;
  v_avisos boolean;
  v_ponto  bigint[];
begin
  if v_eu is null or not plt_privado.fn_chat_participa(p_conversa_id) then
    raise exception 'Você não participa desta conversa.' using errcode = 'insufficient_privilege';
  end if;

  if p_ate_id is not null then
    if not exists (select 1 from public.plt_chat_mensagens m
                    where m.id = p_ate_id and m.conversa_id = p_conversa_id) then
      raise exception 'Mensagem não encontrada nesta conversa.' using errcode = 'no_data_found';
    end if;
    select count(*)::int into v_qtd
      from (select 1 from public.plt_chat_mensagens m
             where m.conversa_id = p_conversa_id and m.id >= p_ate_id
               and (p_antes_id is null or m.id < p_antes_id)
             limit 301) x;
    if v_qtd > 300 then
      raise exception 'Essa mensagem é antiga demais para pular até ela. Use a busca da conversa para achar o trecho.'
        using errcode = 'program_limit_exceeded';
    end if;
    v_lim := greatest(v_qtd, 1);
  end if;

  -- SESSAO-65: nos canais de avisos, os ponteiros de quem lê (uma leitura só)
  select c.tipo = 'avisos' into v_avisos from public.plt_chat_conversas c where c.id = p_conversa_id;
  if v_avisos then
    -- os ponteiros EM ORDEM: "visto por N" vira uma busca binária (width_bucket)
    select array_agg(p.ultima_lida_id order by p.ultima_lida_id) into v_ponto
      from public.plt_chat_participantes p
      join public.plt_usuarios u on u.id = p.usuario_id and u.ativo and not u.conta_tablet
     where p.conversa_id = p_conversa_id and p.saiu_em is null;
  end if;

  select coalesce(jsonb_agg(
           jsonb_build_object(
             'id', m.id, 'conversa_id', m.conversa_id, 'autor_id', m.autor_id,
             'autor_nome', coalesce(u.nome, 'Sistema'), 'autor_foto', u.foto_caminho,
             'tipo', m.tipo,
             'texto', case when m.apagada_em is null or v_admin then m.texto end,
             'dados', case when m.apagada_em is null then m.dados end,
             'criada_em', m.criada_em, 'card_id', m.card_id,
             'editada_em', m.editada_em, 'apagada_em', m.apagada_em,
             'editada_vezes', coalesce(ed.n, 0),
             'encaminhada', m.encaminhada,
             'cliente_id', case when m.autor_id = v_eu then m.cliente_id end,
             'resposta', case when r.id is not null then jsonb_build_object(
                           'id', r.id, 'autor_id', r.autor_id, 'autor_nome', coalesce(ru.nome, 'Sistema'),
                           'tipo', r.tipo,
                           'texto', case when r.apagada_em is null then left(r.texto, 120) end,
                           'previa_dados', case when r.apagada_em is null then plt_privado.fn_chat_previa_dados(r.tipo, r.dados) end,
                           'apagada', r.apagada_em is not null) end,
             'reacoes', coalesce(re.lista, '[]'::jsonb),
             'favorita', fv.mensagem_id is not null)
           -- SESSAO-61: o "ouvido" do áudio (só no áudio; o resto não paga nada)
           || case when m.tipo = 'audio'
                   then jsonb_build_object('ouvido', exists (
                          select 1 from public.plt_chat_ouvidos o
                           where o.mensagem_id = m.id
                             and (case when m.autor_id = v_eu then o.usuario_id <> v_eu
                                       else o.usuario_id = v_eu end)))
                   else '{}'::jsonb end
           -- SESSAO-66: a chamada vista por quem lê (eu atendi, recusei, perdi?)
           || case when m.tipo = 'chamada'
                   then jsonb_build_object('minha_resposta', (
                          select cp.resposta from public.plt_chat_chamada_participantes cp
                           where cp.chamada_id = (m.dados ->> 'chamada_id')::bigint and cp.usuario_id = v_eu))
                   else '{}'::jsonb end
           -- SESSAO-65: só nas mensagens que precisam (o resto não paga nada)
           || case when m.tipo = 'enquete' and m.apagada_em is null
                   then jsonb_build_object('enquete', plt_privado.fn_chat_resultado_enquete(
                          m.id, jsonb_array_length(m.dados -> 'opcoes'), v_eu))
                   else '{}'::jsonb end
           || case when m.apagada_em is null and m.dados ->> 'pedir_ciencia' = 'true'
                   then jsonb_build_object('ciencia', jsonb_build_object(
                          'qtd', (select count(*)::int from public.plt_chat_ciencias ci where ci.mensagem_id = m.id),
                          'minha', exists (select 1 from public.plt_chat_ciencias ci
                                            where ci.mensagem_id = m.id and ci.usuario_id = v_eu)))
                   else '{}'::jsonb end
           || case when v_avisos and m.tipo <> 'sistema'
                   -- quantos ponteiros >= a mensagem (busca binária no vetor em ordem),
                   -- menos o autor (o ponteiro dele sempre passou da própria mensagem)
                   then jsonb_build_object('vistos', greatest(0,
                          coalesce(cardinality(v_ponto), 0) - coalesce(width_bucket(m.id - 1, v_ponto), 0)
                          - case when exists (select 1 from public.plt_chat_participantes pa
                                                join public.plt_usuarios ua on ua.id = pa.usuario_id and ua.ativo and not ua.conta_tablet
                                               where pa.conversa_id = p_conversa_id and pa.usuario_id = m.autor_id
                                                 and pa.saiu_em is null) then 1 else 0 end))
                   else '{}'::jsonb end
           order by m.id desc), '[]'::jsonb)
    into v_msgs
    from (select * from public.plt_chat_mensagens m0
           where m0.conversa_id = p_conversa_id
             and (p_antes_id is null or m0.id < p_antes_id)
           order by m0.id desc
           limit v_lim) m
    left join public.plt_usuarios u on u.id = m.autor_id
    left join public.plt_chat_mensagens r on r.id = m.resposta_a
    left join public.plt_usuarios ru on ru.id = r.autor_id
    left join public.plt_chat_favoritas fv on fv.usuario_id = v_eu and fv.mensagem_id = m.id
    left join lateral (select count(*)::int as n from public.plt_chat_versoes v where v.mensagem_id = m.id) ed on true
    left join lateral (
      select jsonb_agg(jsonb_build_object('emoji', g.emoji, 'qtd', g.qtd, 'minha', g.minha)
                       order by g.qtd desc, g.primeira) as lista
        from (select x.emoji, count(*)::int as qtd, bool_or(x.usuario_id = v_eu) as minha,
                     min(x.criada_em) as primeira
                from public.plt_chat_reacoes x
               where x.mensagem_id = m.id
               group by x.emoji) g
    ) re on true;

  if p_antes_id is null then
    select coalesce(jsonb_agg(jsonb_build_object(
             'mensagem_id', fm.id, 'autor_nome', coalesce(fu.nome, 'Sistema'), 'tipo', fm.tipo,
             'texto', left(fm.texto, 120), 'previa_dados', plt_privado.fn_chat_previa_dados(fm.tipo, fm.dados),
             'fixada_por_nome', fp.nome, 'fixada_em', f.fixada_em)
             order by f.fixada_em), '[]'::jsonb)
      into v_fix
      from public.plt_chat_fixadas f
      join public.plt_chat_mensagens fm on fm.id = f.mensagem_id and fm.apagada_em is null
      left join public.plt_usuarios fu on fu.id = fm.autor_id
      left join public.plt_usuarios fp on fp.id = f.fixada_por
     where f.conversa_id = p_conversa_id;
  end if;

  select * into v_meu from public.plt_chat_participantes p
   where p.conversa_id = p_conversa_id and p.usuario_id = v_eu;

  return jsonb_build_object(
    'mensagens', v_msgs,
    'fixadas', v_fix,
    'min_lida', plt_privado.fn_chat_min_lida(p_conversa_id),
    'ponteiro', v_meu.ultima_lida_id,
    'marcada_nao_lida', v_meu.marcada_nao_lida);
end;
$$;

comment on function public.plt_fn_chat_mensagens_v2(bigint, bigint, integer, bigint) is
  'Chat 2.0: uma página de mensagens (cursor por id, 30 por página, teto 50) com citação, reações, favorita, fixadas e ponteiros. SESSAO-61: "ouvido" no áudio. SESSAO-65: enquete, ciência e "visto por N" nos avisos. SESSAO-66: a junção das duas + "minha_resposta" na chamada.';
revoke all on function public.plt_fn_chat_mensagens_v2(bigint, bigint, integer, bigint) from public, anon;
grant execute on function public.plt_fn_chat_mensagens_v2(bigint, bigint, integer, bigint) to authenticated;

-- ----------------------------------------------------------------------------
-- 2 · A chamada na linha do tempo
-- ----------------------------------------------------------------------------

-- O validador do tipo `chamada` (o contrato da fundação: cada frente troca só
-- o seu). dados = {chamada_id, video, situacao, duracao_s?} — nada além.
create or replace function plt_privado.fn_chat_validar_chamada(p_dados jsonb)
returns void
language plpgsql
immutable
set search_path = public, pg_temp
as $$
begin
  if p_dados is null
     or jsonb_typeof(p_dados -> 'chamada_id') is distinct from 'number'
     or (p_dados ->> 'chamada_id')::numeric <= 0
     or jsonb_typeof(p_dados -> 'video') is distinct from 'boolean'
     or coalesce(p_dados ->> 'situacao', '') not in
          ('tocando', 'em_andamento', 'encerrada', 'perdida', 'recusada', 'cancelada')
     or (p_dados ? 'duracao_s' and (jsonb_typeof(p_dados -> 'duracao_s') is distinct from 'number'
                                    or (p_dados ->> 'duracao_s')::numeric < 0))
     or exists (select 1 from jsonb_object_keys(p_dados) k
                 where k not in ('chamada_id', 'video', 'situacao', 'duracao_s')) then
    raise exception 'Os dados da chamada vieram num formato que o chat não aceita.' using errcode = 'check_violation';
  end if;
end;
$$;

-- achar a mensagem de uma chamada (o gatilho de "a chamada andou") sem varrer
-- as mensagens: índice parcial, só nas mensagens de chamada
create index if not exists plt_chat_mensagens_chamada_idx
  on public.plt_chat_mensagens (((dados ->> 'chamada_id')::bigint))
  where tipo = 'chamada';

create or replace function plt_privado.fn_chat_chamada_na_conversa()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_dados jsonb;
  v_msg   bigint;
begin
  v_dados := jsonb_build_object('chamada_id', new.id, 'video', new.video, 'situacao', new.situacao)
    || case when new.situacao = 'encerrada' and new.atendida_em is not null and new.encerrada_em is not null
            then jsonb_build_object('duracao_s',
                   round(extract(epoch from (new.encerrada_em - new.atendida_em)))::int)
            else '{}'::jsonb end;
  if tg_op = 'INSERT' then
    perform plt_privado.fn_chat_inserir(new.conversa_id, new.iniciada_por, 'chamada', '', v_dados);
    return null;
  end if;
  if new.situacao is not distinct from old.situacao then
    return null;
  end if;
  select m.id into v_msg from public.plt_chat_mensagens m
   where m.tipo = 'chamada' and (m.dados ->> 'chamada_id')::bigint = new.id
     and m.conversa_id = new.conversa_id
   limit 1;
  if v_msg is null then
    return null;   -- chamada de antes da junção: não tem mensagem, não inventa
  end if;
  perform set_config('plt.chat_maquinaria', 'on', true);
  update public.plt_chat_mensagens m set dados = v_dados where m.id = v_msg;
  perform set_config('plt.chat_maquinaria', '', true);
  return null;
end;
$$;

drop trigger if exists plt_chat_chamadas_na_conversa on public.plt_chat_chamadas;
create trigger plt_chat_chamadas_na_conversa
  after insert or update of situacao on public.plt_chat_chamadas
  for each row execute function plt_privado.fn_chat_chamada_na_conversa();

-- ----------------------------------------------------------------------------
-- 3 · A gravação concluída vira aviso de sistema na conversa
-- ----------------------------------------------------------------------------
create or replace function plt_privado.fn_chat_gravacao_na_conversa()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_conversa bigint;
begin
  if new.situacao <> 'concluida' or old.situacao = 'concluida' then
    return null;
  end if;
  select c.conversa_id into v_conversa from public.plt_chat_chamadas c where c.id = new.chamada_id;
  if v_conversa is null then
    return null;
  end if;
  -- o texto guardado é a frase de reserva (a tela monta a frase pelos dados)
  perform plt_privado.fn_chat_inserir(v_conversa, new.gravada_por, 'sistema', 'gravou a chamada',
    -- o e-mail só vai no aviso quando é o PADRÃO da empresa (decisão da frente
    -- da gravação: o e-mail digitado só aparece para quem gravou)
    jsonb_build_object('acao', 'gravou_chamada', 'video', new.video,
                       'destino', (select c.email_padrao from public.plt_chat_gravacao_config c
                                    where c.email_padrao = new.destino limit 1),
                       'duracao_s', round(extract(epoch from (coalesce(new.parou_em, now()) - new.iniciada_em)))::int));
  return null;
end;
$$;

drop trigger if exists plt_chat_gravacoes_na_conversa on public.plt_chat_gravacoes;
create trigger plt_chat_gravacoes_na_conversa
  after update of situacao on public.plt_chat_gravacoes
  for each row execute function plt_privado.fn_chat_gravacao_na_conversa();

-- ----------------------------------------------------------------------------
-- 4 · Notificações com o sistema fechado (Web Push)
-- ----------------------------------------------------------------------------
create table if not exists public.plt_chat_push_assinaturas (
  id         bigint generated always as identity primary key,
  usuario_id uuid        not null references public.plt_usuarios(id) on delete cascade,
  endpoint   text        not null,
  p256dh     text        not null,
  auth       text        not null,
  aparelho   text,
  criada_em  timestamptz not null default now(),
  usada_em   timestamptz,
  -- revisão r1: só os serviços de push dos navegadores (Google, Mozilla,
  -- Apple, Microsoft) — a função nunca faz POST para um endereço qualquer
  constraint plt_chat_push_assinaturas_endpoint_ck check (
    char_length(endpoint) between 20 and 1000
    and endpoint ~ '^https://(fcm\.googleapis\.com|([a-z0-9-]+\.)*push\.services\.mozilla\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)*notify\.windows\.com)/'),
  constraint plt_chat_push_assinaturas_chaves_ck check (
    char_length(p256dh) between 40 and 200 and p256dh ~ '^[A-Za-z0-9_=-]+$'
    and char_length(auth) between 10 and 100 and auth ~ '^[A-Za-z0-9_=-]+$'),
  constraint plt_chat_push_assinaturas_aparelho_ck check (aparelho is null or char_length(aparelho) <= 80)
);
comment on table public.plt_chat_push_assinaturas is
  'SESSAO-66 (P18): os aparelhos que recebem notificação do chat com o sistema fechado (Web Push). Uma linha por navegador assinado: o endereço do serviço de push do navegador e as duas chaves públicas dele (não são segredo da empresa). Sai quando a pessoa desliga ou quando o serviço de push responde que a assinatura morreu (404/410). usada_em = o último envio que deu certo.';
create unique index if not exists plt_chat_push_assinaturas_endpoint_uq
  on public.plt_chat_push_assinaturas (endpoint);
create index if not exists plt_chat_push_assinaturas_usuario_idx
  on public.plt_chat_push_assinaturas (usuario_id);
alter table public.plt_chat_push_assinaturas enable row level security;
revoke all on public.plt_chat_push_assinaturas from public, anon, authenticated;

-- A configuração (uma linha): para onde o banco chama e o segredo que a
-- função confere. Nasce DESLIGADA: ligar é o último passo do "Para ligar".
create table if not exists public.plt_chat_push_config (
  id            smallint    primary key default 1,
  url           text        not null,
  segredo       text        not null,
  ligado        boolean     not null default false,
  atualizado_em timestamptz not null default now(),
  constraint plt_chat_push_config_um_ck check (id = 1),
  constraint plt_chat_push_config_url_ck check (url ~ '^https://')
);
comment on table public.plt_chat_push_config is
  'SESSAO-66: a chamada da função chat-push pelo banco (uma linha). segredo = o que o banco manda no cabeçalho X-Segredo e a função confere (nasce aqui, nunca sai do banco). ligado = false até a função estar publicada com as chaves do push.';
alter table public.plt_chat_push_config enable row level security;
revoke all on public.plt_chat_push_config from public, anon, authenticated;

insert into public.plt_chat_push_config (id, url, segredo, ligado)
select 1, 'https://axnzldwgwsmepukdiljx.supabase.co/functions/v1/chat-push',
       replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''), false
 where not exists (select 1 from public.plt_chat_push_config);

-- Chama a função (pela fila do pg_net — assíncrono, sai depois do commit).
-- Sem pg_net (o banco de teste) ou desligado: não faz nada.
create or replace function plt_privado.fn_chat_push_chamar(p_corpo jsonb)
returns text
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_cfg public.plt_chat_push_config%rowtype;
begin
  select * into v_cfg from public.plt_chat_push_config where id = 1;
  if v_cfg.id is null or not v_cfg.ligado then
    return 'desligado';
  end if;
  if to_regproc('net.http_post') is null then
    return 'sem_pg_net';
  end if;
  execute 'select net.http_post(url := $1, body := $2, headers := $3, timeout_milliseconds := 10000)'
    using v_cfg.url, p_corpo,
          jsonb_build_object('Content-Type', 'application/json', 'X-Segredo', v_cfg.segredo);
  return 'chamado';
end;
$$;

-- Mensagem nova: chama se ALGUÉM da conversa (fora o autor) tem aparelho
-- assinado. Sistema, chamada (tem o próprio aviso) e aniversário não avisam.
create or replace function plt_privado.fn_chat_push_mensagem()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.autor_id is null or new.tipo in ('sistema', 'chamada', 'aniversario') then
    return null;
  end if;
  if not exists (select 1 from public.plt_chat_push_config c where c.id = 1 and c.ligado) then
    return null;
  end if;
  if exists (select 1 from public.plt_chat_participantes p
               join public.plt_chat_push_assinaturas a on a.usuario_id = p.usuario_id
              where p.conversa_id = new.conversa_id and p.saiu_em is null
                and p.usuario_id <> new.autor_id) then
    perform plt_privado.fn_chat_push_chamar(jsonb_build_object('mensagem_id', new.id));
  end if;
  return null;
end;
$$;

drop trigger if exists plt_chat_mensagens_push on public.plt_chat_mensagens;
create trigger plt_chat_mensagens_push
  after insert on public.plt_chat_mensagens
  -- SESSAO-67 (auditoria): o filtro barato no próprio gatilho (nem chama a função)
  for each row when (new.autor_id is not null and new.tipo not in ('sistema', 'chamada', 'aniversario'))
  execute function plt_privado.fn_chat_push_mensagem();

-- Chamada tocando (prioridade alta) e chamada que acabou (fecha o "tocando"
-- no aparelho; quem não atendeu vê "Chamada perdida").
create or replace function plt_privado.fn_chat_push_chamada()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if not exists (select 1 from public.plt_chat_push_config c where c.id = 1 and c.ligado) then
    return null;
  end if;
  if tg_op = 'INSERT' or new.situacao is distinct from old.situacao then
    if exists (select 1 from public.plt_chat_chamada_participantes p
                 join public.plt_chat_push_assinaturas a on a.usuario_id = p.usuario_id
                where p.chamada_id = new.id and p.usuario_id <> new.iniciada_por) then
      perform plt_privado.fn_chat_push_chamar(jsonb_build_object(
        'chamada_id', new.id,
        'evento', case when new.situacao = 'tocando' then 'tocando' else 'fim' end));
    end if;
  end if;
  return null;
end;
$$;

-- Os participantes da chamada são gravados DEPOIS da chamada (na mesma
-- transação): o gatilho fica adiado para o fim dela (constraint trigger).
drop trigger if exists plt_chat_chamadas_push on public.plt_chat_chamadas;
create constraint trigger plt_chat_chamadas_push
  after insert or update of situacao on public.plt_chat_chamadas
  deferrable initially deferred
  for each row execute function plt_privado.fn_chat_push_chamada();

-- ----------------------------------------------------------------------------
-- 5 · As portas
-- ----------------------------------------------------------------------------

-- 5.1 · Ligar as notificações neste aparelho (logado). O mesmo endereço de
-- novo = troca as chaves (o navegador renovou). Endereço que era de outra
-- pessoa (aparelho emprestado): passa a ser de quem assinou agora.
create or replace function public.plt_fn_chat_push_assinar(
  p_endpoint text, p_p256dh text, p_auth text, p_aparelho text default null)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu uuid := plt_privado.fn_usuario_atual();
  v_id bigint;
begin
  if v_eu is null then
    raise exception 'Entre na plataforma para ligar os avisos.' using errcode = 'insufficient_privilege';
  end if;
  if (select count(*) from public.plt_chat_push_assinaturas a
       where a.usuario_id = v_eu and a.endpoint <> p_endpoint) >= 10 then
    raise exception 'Você já ligou os avisos em 10 aparelhos. Desligue um em Meu Perfil para ligar neste.'
      using errcode = 'program_limit_exceeded';
  end if;
  insert into public.plt_chat_push_assinaturas (usuario_id, endpoint, p256dh, auth, aparelho)
  values (v_eu, p_endpoint, p_p256dh, p_auth, left(nullif(btrim(p_aparelho), ''), 80))
  -- SESSAO-67 (auditoria): o mesmo navegador (mesmo endereço E mesmas chaves)
  -- passa a quem entrou nele; quem só conhece o endereço não toma o aparelho
  on conflict (endpoint) do update
     set usuario_id = excluded.usuario_id, p256dh = excluded.p256dh, auth = excluded.auth,
         aparelho = excluded.aparelho
   where plt_chat_push_assinaturas.usuario_id = excluded.usuario_id
      or (plt_chat_push_assinaturas.p256dh = excluded.p256dh and plt_chat_push_assinaturas.auth = excluded.auth)
  returning id into v_id;
  if v_id is null then
    raise exception 'Este aparelho já recebe os avisos de outra pessoa. Desligue lá primeiro.' using errcode = 'check_violation';
  end if;
  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
  values (v_eu, 'chat_push_ligado', jsonb_build_object('assinatura_id', v_id, 'aparelho', left(p_aparelho, 80)));
  return jsonb_build_object('id', v_id);
end;
$$;

-- 5.2 · Desligar: este aparelho (pelo endereço) ou um da lista (pelo id).
create or replace function public.plt_fn_chat_push_cancelar(p_endpoint text default null, p_id bigint default null)
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu uuid := plt_privado.fn_usuario_atual();
  v_n  integer;
begin
  if v_eu is null then
    raise exception 'Entre na plataforma.' using errcode = 'insufficient_privilege';
  end if;
  delete from public.plt_chat_push_assinaturas a
   where a.usuario_id = v_eu
     and ((p_endpoint is not null and a.endpoint = p_endpoint) or (p_id is not null and a.id = p_id));
  get diagnostics v_n = row_count;
  if v_n > 0 then
    insert into public.plt_logs_atividade (usuario_id, acao, contexto)
    values (v_eu, 'chat_push_desligado', jsonb_build_object('quantos', v_n));
  end if;
  return v_n;
end;
$$;

-- 5.3 · Os meus aparelhos (Meu Perfil). No máximo 10 por pessoa (5.1).
create or replace function public.plt_fn_chat_push_meus()
returns table (id bigint, aparelho text, criada_em timestamptz, usada_em timestamptz, endpoint_fim text)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select a.id, a.aparelho, a.criada_em, a.usada_em, right(a.endpoint, 24)
    from public.plt_chat_push_assinaturas a
   where a.usuario_id = plt_privado.fn_usuario_atual()
   order by a.id desc
   limit 10;
$$;

-- 5.4 · Para a função do servidor (só a chave de serviço): confere o segredo.
create or replace function plt_privado.fn_chat_push_segredo_ok(p_segredo text)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (select 1 from public.plt_chat_push_config c
                  where c.id = 1 and c.ligado and p_segredo is not null and c.segredo = p_segredo);
$$;

-- Quem recebe o aviso de uma mensagem e o que ele diz. A regra (P18): quem
-- participa da conversa, menos o autor, menos quem silenciou (a menção a
-- você fura o silêncio), menos a conta do tablet. Agrupar: o aparelho troca o
-- aviso anterior da mesma conversa (mesma etiqueta) e o texto leva quantas
-- não lidas a pessoa tem nela (contadas até 100, pelo índice).
create or replace function public.plt_fn_chat_push_mensagem(p_segredo text, p_mensagem_id bigint)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_m     public.plt_chat_mensagens%rowtype;
  v_c     public.plt_chat_conversas%rowtype;
  v_autor public.plt_usuarios%rowtype;
  v_todos boolean;
  v_dest  jsonb;
begin
  if not plt_privado.fn_chat_push_segredo_ok(p_segredo) then
    raise exception 'Segredo do push não confere.' using errcode = 'insufficient_privilege';
  end if;
  select * into v_m from public.plt_chat_mensagens m where m.id = p_mensagem_id;
  if v_m.id is null or v_m.apagada_em is not null or v_m.autor_id is null
     or v_m.tipo in ('sistema', 'chamada', 'aniversario') then
    return jsonb_build_object('destinos', '[]'::jsonb);
  end if;
  select * into v_c from public.plt_chat_conversas c where c.id = v_m.conversa_id;
  select * into v_autor from public.plt_usuarios u where u.id = v_m.autor_id;
  v_todos := coalesce((v_m.dados ->> 'todos')::boolean, false);

  select coalesce(jsonb_agg(jsonb_build_object(
           'usuario_id', p.usuario_id,
           'menciona', x.menciona,
           'nao_lidas', (select count(*)::int from (
                           select 1 from public.plt_chat_mensagens n
                            where n.conversa_id = v_m.conversa_id and n.id > p.ultima_lida_id
                              and n.autor_id is distinct from p.usuario_id
                            limit 100) q),
           'assinaturas', (select jsonb_agg(jsonb_build_object('id', a.id, 'endpoint', a.endpoint,
                                                               'p256dh', a.p256dh, 'auth', a.auth))
                             from public.plt_chat_push_assinaturas a where a.usuario_id = p.usuario_id))), '[]'::jsonb)
    into v_dest
    from public.plt_chat_participantes p
    join public.plt_usuarios u on u.id = p.usuario_id and u.ativo and not u.conta_tablet
    cross join lateral (select (v_m.tipo = 'mencao' or v_todos
                                or coalesce(v_m.dados -> 'mencoes' ? p.usuario_id::text, false)) as menciona) x
   where p.conversa_id = v_m.conversa_id
     and p.saiu_em is null
     and p.usuario_id <> v_m.autor_id
     and (p.silenciada_ate is null or p.silenciada_ate <= now() or x.menciona)
     and exists (select 1 from public.plt_chat_push_assinaturas a where a.usuario_id = p.usuario_id);

  return jsonb_build_object(
    'conversa_id', v_c.id,
    'tipo_conversa', v_c.tipo,
    'nome_conversa', v_c.nome,
    'mensagem_id', v_m.id,
    'autor_nome', v_autor.nome,
    'autor_foto', v_autor.foto_caminho,
    'tipo', v_m.tipo,
    'previa', left(v_m.texto, 120),
    'previa_dados', plt_privado.fn_chat_previa_dados(v_m.tipo, v_m.dados),
    'destinos', v_dest);
end;
$$;

-- Quem recebe o aviso da chamada: tocando = quem ainda está tocando; fim =
-- quem foi chamado (fecha o aviso; quem perdeu vê "Chamada perdida").
create or replace function public.plt_fn_chat_push_chamada(p_segredo text, p_chamada_id bigint, p_evento text)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_ch   public.plt_chat_chamadas%rowtype;
  v_c    public.plt_chat_conversas%rowtype;
  v_quem public.plt_usuarios%rowtype;
  v_dest jsonb;
begin
  if not plt_privado.fn_chat_push_segredo_ok(p_segredo) then
    raise exception 'Segredo do push não confere.' using errcode = 'insufficient_privilege';
  end if;
  select * into v_ch from public.plt_chat_chamadas c where c.id = p_chamada_id;
  if v_ch.id is null or p_evento is null or p_evento not in ('tocando', 'fim') then
    return jsonb_build_object('destinos', '[]'::jsonb);
  end if;
  select * into v_c from public.plt_chat_conversas c where c.id = v_ch.conversa_id;
  select * into v_quem from public.plt_usuarios u where u.id = v_ch.iniciada_por;
  select coalesce(jsonb_agg(jsonb_build_object(
           'usuario_id', p.usuario_id,
           'resposta', p.resposta,
           'assinaturas', (select jsonb_agg(jsonb_build_object('id', a.id, 'endpoint', a.endpoint,
                                                               'p256dh', a.p256dh, 'auth', a.auth))
                             from public.plt_chat_push_assinaturas a where a.usuario_id = p.usuario_id))), '[]'::jsonb)
    into v_dest
    from public.plt_chat_chamada_participantes p
    join public.plt_usuarios u on u.id = p.usuario_id and u.ativo
   where p.chamada_id = p_chamada_id
     and p.usuario_id <> v_ch.iniciada_por
     and ((p_evento = 'tocando' and p.resposta = 'tocando')
          or (p_evento = 'fim' and p.resposta in ('tocando', 'perdeu', 'recusou', 'atendeu')))
     and exists (select 1 from public.plt_chat_push_assinaturas a where a.usuario_id = p.usuario_id);
  return jsonb_build_object(
    'chamada_id', v_ch.id,
    'conversa_id', v_ch.conversa_id,
    'tipo_conversa', v_c.tipo,
    'nome_conversa', v_c.nome,
    'video', v_ch.video,
    'situacao', v_ch.situacao,
    'quem_nome', v_quem.nome,
    'quem_foto', v_quem.foto_caminho,
    'destinos', v_dest);
end;
$$;

-- O resultado do envio: as que deram certo ganham "usada_em"; as mortas
-- (404/410: o navegador desinstalou ou a pessoa bloqueou) saem.
create or replace function public.plt_fn_chat_push_resultado(p_segredo text, p_ok bigint[], p_mortas bigint[])
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if not plt_privado.fn_chat_push_segredo_ok(p_segredo) then
    raise exception 'Segredo do push não confere.' using errcode = 'insufficient_privilege';
  end if;
  if coalesce(cardinality(p_ok), 0) > 0 then
    update public.plt_chat_push_assinaturas set usada_em = now() where id = any (p_ok);
  end if;
  if coalesce(cardinality(p_mortas), 0) > 0 then
    delete from public.plt_chat_push_assinaturas where id = any (p_mortas);
  end if;
end;
$$;

-- Permissões (E-11): a maquinaria não se executa de fora
revoke all on function plt_privado.fn_chat_validar_chamada(jsonb) from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_chamada_na_conversa() from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_gravacao_na_conversa() from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_push_chamar(jsonb) from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_push_mensagem() from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_push_chamada() from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_push_segredo_ok(text) from public, anon, authenticated;
revoke all on function public.plt_fn_chat_push_assinar(text, text, text, text) from public, anon;
revoke all on function public.plt_fn_chat_push_cancelar(text, bigint) from public, anon;
revoke all on function public.plt_fn_chat_push_meus() from public, anon;
grant execute on function public.plt_fn_chat_push_assinar(text, text, text, text) to authenticated;
grant execute on function public.plt_fn_chat_push_cancelar(text, bigint) to authenticated;
grant execute on function public.plt_fn_chat_push_meus() to authenticated;
revoke all on function public.plt_fn_chat_push_mensagem(text, bigint) from public, anon, authenticated;
revoke all on function public.plt_fn_chat_push_chamada(text, bigint, text) from public, anon, authenticated;
revoke all on function public.plt_fn_chat_push_resultado(text, bigint[], bigint[]) from public, anon, authenticated;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    execute 'grant execute on function public.plt_fn_chat_push_mensagem(text, bigint) to service_role';
    execute 'grant execute on function public.plt_fn_chat_push_chamada(text, bigint, text) to service_role';
    execute 'grant execute on function public.plt_fn_chat_push_resultado(text, bigint[], bigint[]) to service_role';
  end if;
end;
$$;
