-- ============================================================================
-- SESSAO-80 · A MENSAGEM DA VÉSPERA (pedido do dono, 11/12/2026 04:25–05:02)
--
-- Às 18h15 (o horário é da tela), o cliente da rota de amanhã recebe pelo
-- WhatsApp oficial (Interleads) a janela de chegada da rota dele e responde
-- tocando num botão. A resposta volta para a rota programada. Nasce DESLIGADA.
--
--   1 · plt_avisos_entrega_config (uma linha, só o servidor e as portas do
--       admin): situação (desligada · teste · produção), horário, modelo e os
--       botões com a ação de cada um, as mensagens do fluxo, a janela por rota,
--       a conversa na Interleads (etiquetas, times) e os contatos de teste.
--   2 · plt_rotas_saida — o "Sai às" de cada rota (dia + caminhão + rota).
--   3 · plt_programacoes.nao_avisar — o "Não avisar" por pedido (quem programa).
--   4 · plt_avisos_entrega (um aviso por cliente por dia) e
--       plt_avisos_entrega_eventos (os fatos, só acrescentados; o aviso é a
--       projeção deles, escrita por gatilho — M-13).
--   5 · As portas da tela (admin: configuração, busca de clientes; quem programa:
--       "Sai às" e "Não avisar") e as da máquina (só a chave de serviço: preparar
--       a rodada, marcar o envio, achar e tratar a resposta, encerrar o fluxo).
--   6 · O relógio: pg_cron no horário da tela (o salvar reagenda), o de tentar de
--       novo que só existe enquanto há falha passageira (até 20h), e o fim do fluxo
--       (23h55 de Natal + o fato "entregue"/"cancelado" do pedido).
--   7 · O sino: tipo novo 'cliente_aviso_entrega' (Expedição e estoque, logística).
--   8 · plt_fn_programadas (drop + create: + aviso, + rota_aviso) e
--       plt_fn_programacao_candidatos (+ a chave aviso_cliente) — os selos na
--       MESMA leitura da rota.
--   9 · fn_logar_programacao: mudar só o "Não avisar" não vira "reprogramada".
--
-- Dado existente: NENHUM muda. Tabelas novas nascem vazias (a configuração nasce
-- com UMA linha, desligada); a coluna nova nasce false.
-- ============================================================================
set local lock_timeout = '5s';

-- ----------------------------------------------------------------------------
-- 1 · A configuração (uma linha)
-- ----------------------------------------------------------------------------
create table if not exists public.plt_avisos_entrega_config (
  id             smallint    primary key default 1,
  situacao       text        not null default 'desligada',
  horario        time        not null default '18:15',
  modelo         jsonb,
  mensagens      jsonb       not null default '{}'::jsonb,
  janelas        jsonb       not null default '{"1": {"inicio": "08:30", "duracao_min": 240}, "2": {"inicio": "14:30", "duracao_min": 240}}'::jsonb,
  conversa       jsonb       not null default '{"etiquetas_envio": ["agente-off"]}'::jsonb,
  contatos_teste jsonb       not null default '[]'::jsonb,
  ultima_rodada  jsonb,
  url            text        not null,
  segredo        text        not null,
  atualizado_em  timestamptz not null default now(),
  atualizado_por uuid        references public.plt_usuarios(id) on delete set null,
  constraint plt_avisos_entrega_config_um_ck check (id = 1),
  constraint plt_avisos_entrega_config_situacao_ck check (situacao in ('desligada', 'teste', 'producao')),
  constraint plt_avisos_entrega_config_url_ck check (url ~ '^https://')
);
comment on table public.plt_avisos_entrega_config is
  'SESSAO-80: a mensagem da véspera (uma linha). situacao desligada|teste|producao (nasce desligada); horario (Natal); modelo {nome, idioma, categoria, texto, variaveis, botoes:[{titulo, acao}]}; mensagens (os textos do fluxo; vazio = os padrões da tela); janelas {"1": {inicio, duracao_min}, "2": …} (rota 3 em diante = a 2); conversa {etiquetas_envio, logistica_time_id/_nome, loja_time_id/_nome}; contatos_teste [{telefone, nome}] (até 3). url + segredo = a chamada da função aviso-entrega pelo banco (X-Segredo; nunca sai do banco). Só as portas leem.';
create index if not exists plt_avisos_entrega_config_atualizado_por_idx
  on public.plt_avisos_entrega_config (atualizado_por);
alter table public.plt_avisos_entrega_config enable row level security;
revoke all on public.plt_avisos_entrega_config from public, anon, authenticated;

insert into public.plt_avisos_entrega_config (id, url, segredo)
select 1, 'https://axnzldwgwsmepukdiljx.supabase.co/functions/v1/aviso-entrega',
       replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')
 where not exists (select 1 from public.plt_avisos_entrega_config);

-- ----------------------------------------------------------------------------
-- 2 · O "Sai às" de cada rota
-- ----------------------------------------------------------------------------
create table if not exists public.plt_rotas_saida (
  data_entrega date        not null,
  caminhao_id  bigint      not null references public.plt_caminhoes(id),
  rota         smallint    not null,
  sai_as       time        not null,
  definido_por uuid        references public.plt_usuarios(id) on delete set null,
  definido_em  timestamptz not null default now(),
  primary key (data_entrega, caminhao_id, rota),
  constraint plt_rotas_saida_rota_ck check (rota between 1 and 20)
);
comment on table public.plt_rotas_saida is
  'SESSAO-80: o "Sai às" que quem programa ajustou numa rota (dia + caminhão + rota). Sem linha = o início da janela da Configuração para aquela rota. Muda a janela da mensagem da véspera; depois do envio, só avisa.';
create index if not exists plt_rotas_saida_caminhao_idx on public.plt_rotas_saida (caminhao_id);
create index if not exists plt_rotas_saida_definido_por_idx on public.plt_rotas_saida (definido_por);
alter table public.plt_rotas_saida enable row level security;
revoke all on public.plt_rotas_saida from public, anon, authenticated;

-- ----------------------------------------------------------------------------
-- 3 · "Não avisar" por pedido
-- ----------------------------------------------------------------------------
alter table public.plt_programacoes add column if not exists nao_avisar boolean not null default false;
comment on column public.plt_programacoes.nao_avisar is
  'SESSAO-80: quem programa marcou "Não avisar" (ex.: o cliente com quem a logística já falou): a mensagem da véspera não sai para este pedido. Vale enquanto ele estiver nesta programação.';

-- ----------------------------------------------------------------------------
-- 4 · Os avisos e os fatos deles
-- ----------------------------------------------------------------------------
create table if not exists public.plt_avisos_entrega (
  id                    bigint      generated always as identity primary key,
  dia_entrega           date        not null,
  caminhao_id           bigint      references public.plt_caminhoes(id),
  rota                  smallint,
  card_ids              bigint[]    not null,
  pedido_ids            bigint[]    not null,
  numeros               integer[]   not null,
  telefone_chave        text        not null,
  cliente_nome          text        not null default '',
  endereco_curto        text,
  janela_inicio         time,
  janela_fim            time,
  modo                  text        not null,
  rodada                text        not null default 'auto',
  situacao              text        not null default 'pendente',
  motivo                text,
  tentativas            integer     not null default 0,
  proxima_tentativa_em  timestamptz,
  enviando_em           timestamptz,
  contato_id            bigint,
  conversa_id           bigint,
  mensagem_id           bigint,
  mensagens_com_botoes  bigint[]    not null default '{}',
  botoes                jsonb,
  texto_enviado         text,
  agente_off_ja_estava  boolean,
  agente_off_posta      boolean     not null default false,
  agente_off_tirada_em  timestamptz,
  resposta              text,
  respondido_em         timestamptz,
  lembrete_em           timestamptz,
  removido_da_rota_em   timestamptz,
  reprogramado_em       timestamptz,
  fim_fluxo_em          timestamptz,
  criado_em             timestamptz not null default now(),
  enviado_em            timestamptz,
  constraint plt_avisos_entrega_modo_ck check (modo in ('producao', 'teste', 'amostra')),
  constraint plt_avisos_entrega_situacao_ck
    check (situacao in ('pendente', 'enviando', 'tentar', 'enviado', 'falhou', 'nao_avisado')),
  constraint plt_avisos_entrega_resposta_ck
    check (resposta is null or resposta in ('confirmou', 'nao_confirmou', 'outro_assunto', 'loja', 'logistica',
                                            'texto', 'texto_depois_lembrete')),
  constraint plt_avisos_entrega_rota_ck check (rota is null or rota between 1 and 20)
);
comment on table public.plt_avisos_entrega is
  'SESSAO-80: a mensagem da véspera — um aviso por cliente (telefone) por dia de entrega (os pedidos dele juntos). modo producao|teste (o contato de teste com pedido: vale de verdade)|amostra (o contato de teste sem pedido: não mexe em nada). rodada auto (o relógio) ou manual-… ("Enviar teste agora"). PROJEÇÃO dos fatos de plt_avisos_entrega_eventos (gatilho fn_aviso_entrega_projetar); só o insert nasce na preparação da rodada.';
create unique index if not exists plt_avisos_entrega_um_por_dia_uq
  on public.plt_avisos_entrega (dia_entrega, telefone_chave, modo, rodada);
create index if not exists plt_avisos_entrega_cards_idx on public.plt_avisos_entrega using gin (card_ids);
create index if not exists plt_avisos_entrega_botoes_idx on public.plt_avisos_entrega using gin (mensagens_com_botoes);
create index if not exists plt_avisos_entrega_conversa_idx
  on public.plt_avisos_entrega (conversa_id, enviado_em desc) where situacao = 'enviado';
create index if not exists plt_avisos_entrega_telefone_idx
  on public.plt_avisos_entrega (telefone_chave, enviado_em desc) where situacao = 'enviado';
create index if not exists plt_avisos_entrega_mensagem_idx
  on public.plt_avisos_entrega (mensagem_id) where mensagem_id is not null;
create index if not exists plt_avisos_entrega_rota_idx
  on public.plt_avisos_entrega (dia_entrega, caminhao_id, rota);
create index if not exists plt_avisos_entrega_caminhao_idx on public.plt_avisos_entrega (caminhao_id);
create index if not exists plt_avisos_entrega_a_enviar_idx
  on public.plt_avisos_entrega (dia_entrega) where situacao in ('pendente', 'enviando', 'tentar');
create index if not exists plt_avisos_entrega_abertos_idx
  on public.plt_avisos_entrega (dia_entrega) where situacao = 'enviado' and fim_fluxo_em is null;
create index if not exists plt_avisos_entrega_testes_idx
  on public.plt_avisos_entrega (criado_em desc) where modo in ('teste', 'amostra');
alter table public.plt_avisos_entrega enable row level security;
revoke all on public.plt_avisos_entrega from public, anon, authenticated;

create table if not exists public.plt_avisos_entrega_eventos (
  id                  bigint      generated always as identity primary key,
  aviso_id            bigint      not null references public.plt_avisos_entrega(id),
  tipo                text        not null,
  mensagem_entrada_id bigint,
  dados               jsonb       not null default '{}'::jsonb,
  criado_em           timestamptz not null default now()
);
comment on table public.plt_avisos_entrega_eventos is
  'SESSAO-80: os fatos da mensagem da véspera (só acrescentados): enviando, enviado, tentar_depois, falhou, nao_avisado, resposta (mensagem_entrada_id = a mensagem do cliente; o mesmo evento duas vezes não grava de novo), tirado_da_rota, mensagem_com_botoes, mensagem_enviada, etiqueta_reposta, conversa_passada, ia_devolvida, fim_do_fluxo, reprogramado, nao_entregue_whatsapp, falha_interleads, nome_interleads_reserva.';
create unique index if not exists plt_avisos_entrega_eventos_entrada_uq
  on public.plt_avisos_entrega_eventos (mensagem_entrada_id) where mensagem_entrada_id is not null;
create index if not exists plt_avisos_entrega_eventos_aviso_idx
  on public.plt_avisos_entrega_eventos (aviso_id, criado_em);
alter table public.plt_avisos_entrega_eventos enable row level security;
revoke all on public.plt_avisos_entrega_eventos from public, anon, authenticated;

-- os fatos não se editam nem se apagam
create or replace function plt_privado.fn_aviso_entrega_eventos_imutaveis()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  raise exception 'Os fatos da mensagem da véspera não se editam nem se apagam: correção é um fato novo.'
    using errcode = 'insufficient_privilege';
end;
$$;
drop trigger if exists plt_avisos_entrega_eventos_imutaveis on public.plt_avisos_entrega_eventos;
create trigger plt_avisos_entrega_eventos_imutaveis
  before update or delete on public.plt_avisos_entrega_eventos
  for each row execute function plt_privado.fn_aviso_entrega_eventos_imutaveis();

-- O aviso é a projeção dos fatos (M-13): cada tipo mexe só no que é dele.
create or replace function plt_privado.fn_aviso_entrega_projetar()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  d jsonb := new.dados;
begin
  case new.tipo
    when 'enviando' then
      update public.plt_avisos_entrega
         set situacao = 'enviando', enviando_em = new.criado_em, tentativas = tentativas + 1
       where id = new.aviso_id;
    when 'enviado' then
      update public.plt_avisos_entrega
         set situacao = 'enviado', enviado_em = new.criado_em, motivo = null, proxima_tentativa_em = null,
             contato_id = (d ->> 'contato_id')::bigint,
             conversa_id = (d ->> 'conversa_id')::bigint,
             mensagem_id = (d ->> 'mensagem_id')::bigint,
             mensagens_com_botoes = case when d ->> 'mensagem_id' is null then mensagens_com_botoes
                                         else array_append(mensagens_com_botoes, (d ->> 'mensagem_id')::bigint) end,
             botoes = coalesce(d -> 'botoes', botoes),
             texto_enviado = d ->> 'texto',
             agente_off_ja_estava = (d ->> 'agente_off_ja_estava')::boolean,
             agente_off_posta = coalesce((d ->> 'agente_off_posta')::boolean, false)
       where id = new.aviso_id;
    when 'tentar_depois' then
      update public.plt_avisos_entrega
         set situacao = 'tentar', motivo = d ->> 'motivo',
             proxima_tentativa_em = new.criado_em + make_interval(mins => coalesce((d ->> 'minutos')::int, 10)),
             contato_id = coalesce((d ->> 'contato_id')::bigint, contato_id)
       where id = new.aviso_id;
    when 'falhou' then
      update public.plt_avisos_entrega set situacao = 'falhou', motivo = d ->> 'motivo' where id = new.aviso_id;
    when 'nao_avisado' then
      update public.plt_avisos_entrega set situacao = 'nao_avisado', motivo = d ->> 'motivo' where id = new.aviso_id;
    when 'nao_entregue_whatsapp' then
      update public.plt_avisos_entrega set situacao = 'falhou', motivo = d ->> 'motivo' where id = new.aviso_id;
    when 'resposta' then
      -- atrasada, ou texto depois de um botão (só registra): o selo fica como estava
      if not coalesce((d ->> 'atrasada')::boolean, false) and d ->> 'resposta' <> 'so_registro' then
        update public.plt_avisos_entrega
           set resposta = d ->> 'resposta', respondido_em = new.criado_em,
               lembrete_em = case when d ->> 'resposta' = 'texto' then coalesce(lembrete_em, new.criado_em)
                                  else lembrete_em end
         where id = new.aviso_id;
      end if;
    when 'tirado_da_rota' then
      update public.plt_avisos_entrega
         set removido_da_rota_em = new.criado_em, reprogramado_em = null,
             caminhao_id = coalesce((d ->> 'caminhao_id')::bigint, caminhao_id),
             rota = coalesce((d ->> 'rota')::smallint, rota)
       where id = new.aviso_id;
    when 'mensagem_com_botoes' then
      update public.plt_avisos_entrega
         set mensagens_com_botoes = array_append(mensagens_com_botoes, (d ->> 'mensagem_id')::bigint)
       where id = new.aviso_id and d ->> 'mensagem_id' is not null;
    when 'ia_devolvida' then
      update public.plt_avisos_entrega set agente_off_tirada_em = new.criado_em where id = new.aviso_id;
    when 'fim_do_fluxo' then
      update public.plt_avisos_entrega set fim_fluxo_em = coalesce(fim_fluxo_em, new.criado_em) where id = new.aviso_id;
    when 'reprogramado' then
      update public.plt_avisos_entrega set reprogramado_em = new.criado_em where id = new.aviso_id;
    -- revisão r2: o toque num botão NOSSO depois do fim do fluxo reabre o fluxo (o fim
    -- do fluxo volta a valer: entregue, cancelado ou o fim do dia seguinte)
    when 'fluxo_reaberto' then
      update public.plt_avisos_entrega set fim_fluxo_em = null, agente_off_tirada_em = null where id = new.aviso_id;
    -- revisão r2: a etiqueta que a plataforma repõe é DELA — o fim do fluxo tira de novo
    when 'etiqueta_reposta' then
      update public.plt_avisos_entrega set agente_off_posta = true, agente_off_tirada_em = null where id = new.aviso_id;
    else
      null; -- os outros fatos só ficam registrados
  end case;
  return null;
end;
$$;
drop trigger if exists plt_avisos_entrega_eventos_projetar on public.plt_avisos_entrega_eventos;
create trigger plt_avisos_entrega_eventos_projetar
  after insert on public.plt_avisos_entrega_eventos
  for each row execute function plt_privado.fn_aviso_entrega_projetar();

-- as telas da rota ouvem o canal "rotas" (sem relógio)
drop trigger if exists plt_avisos_entrega_avisar on public.plt_avisos_entrega;
create trigger plt_avisos_entrega_avisar
  after insert or update on public.plt_avisos_entrega
  for each statement execute function plt_privado.fn_avisar_rotas();
drop trigger if exists plt_rotas_saida_avisar on public.plt_rotas_saida;
create trigger plt_rotas_saida_avisar
  after insert or update or delete on public.plt_rotas_saida
  for each statement execute function plt_privado.fn_avisar_rotas();

-- ----------------------------------------------------------------------------
-- 5 · As regras pequenas
-- ----------------------------------------------------------------------------
-- O celular (só dígitos, sem o 55) ou nulo: 11 dígitos com o 9, ou 10 dígitos de
-- celular antigo (6 a 9 depois do DDD). Fixo não recebe WhatsApp.
create or replace function plt_privado.fn_celular_valido(p_telefone text)
returns text
language sql
immutable
set search_path = public, pg_temp
as $$
  select case when d ~ '^[1-9][0-9]9[0-9]{8}$' then d
              when d ~ '^[1-9][0-9][6-9][0-9]{7}$' then d
         end
    from (select case when length(x) > 11 and left(x, 2) = '55' then substr(x, 3) else x end as d
            from (select regexp_replace(coalesce(p_telefone, ''), '\D', '', 'g') as x) a) b;
$$;

-- A chave do cliente: o celular com o 9 (as duas formas do mesmo número viram uma).
create or replace function plt_privado.fn_celular_chave(p_telefone text)
returns text
language sql
immutable
set search_path = public, pg_temp
as $$
  select case when length(c) = 10 then left(c, 2) || '9' || substr(c, 3) else c end
    from (select plt_privado.fn_celular_valido(p_telefone) as c) x;
$$;

-- A janela da rota: começa no "Sai às" (ou no início da Configuração para a
-- rota; da 3 em diante, igual à 2) e dura o que a Configuração diz.
create or replace function plt_privado.fn_aviso_janela(p_rota integer, p_sai_as time)
returns table(inicio time, fim time)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select i.inicio,
         (i.inicio + make_interval(mins => coalesce((j ->> 'duracao_min')::int, 240)))::time
    from (select coalesce(c.janelas -> (case when coalesce(p_rota, 1) = 1 then '1' else '2' end),
                          case when coalesce(p_rota, 1) = 1 then '{"inicio": "08:30", "duracao_min": 240}'::jsonb
                               else '{"inicio": "14:30", "duracao_min": 240}'::jsonb end) as j
            from (select 1) um
            left join public.plt_avisos_entrega_config c on c.id = 1) x
   cross join lateral (select coalesce(p_sai_as, (x.j ->> 'inicio')::time, '08:30'::time) as inicio) i;
$$;

-- Quem está na rota de um dia: os pedidos vivos programados (fora do stand-by e
-- da devolução — vw_pedidos_para_rota), com o celular do cadastro do cliente.
-- A parada avulsa não é pedido: não entra.
create or replace function plt_privado.fn_aviso_entrega_alvos(p_dia date)
returns table(card_id bigint, pedido_id bigint, numero integer, cliente_nome text, celular text, chave text,
              caminhao_id bigint, caminhao_nome text, rota integer, ordem integer, nao_avisar boolean,
              endereco_curto text, inicio time, fim time, sai_as time)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select v.card_id, v.pedido_id, v.numero, coalesce(nullif(btrim(c.nome), ''), ''),
         cel.celular, plt_privado.fn_celular_chave(cel.celular),
         v.caminhao_id, cam.nome, v.rota, v.ordem, pr.nao_avisar,
         nullif(btrim(concat_ws(', ', nullif(btrim(ee.endereco), ''), nullif(btrim(ee.numero), ''))
                      || coalesce(' · ' || nullif(btrim(ee.bairro), ''), '')), ''),
         j.inicio, j.fim, rs.sai_as
    from plt_privado.vw_pedidos_para_rota v
    join public.plt_programacoes pr on pr.card_id = v.card_id
    left join public.clientes c on c.id = v.cliente_id
    left join public.plt_caminhoes cam on cam.id = v.caminhao_id
    left join plt_privado.vw_endereco_entrega ee on ee.pedido_id = v.pedido_id
    left join public.plt_rotas_saida rs
           on rs.data_entrega = p_dia and rs.caminhao_id = v.caminhao_id and rs.rota = v.rota
   cross join lateral (select coalesce(plt_privado.fn_celular_valido(c.raw ->> 'celular'),
                                       plt_privado.fn_celular_valido(c.fone)) as celular) cel
   cross join lateral plt_privado.fn_aviso_janela(v.rota, rs.sai_as) j
   where v.programacao_data = p_dia;
$$;

revoke all on function plt_privado.fn_celular_valido(text) from public, anon, authenticated;
revoke all on function plt_privado.fn_celular_chave(text) from public, anon, authenticated;
revoke all on function plt_privado.fn_aviso_janela(integer, time) from public, anon, authenticated;
revoke all on function plt_privado.fn_aviso_entrega_alvos(date) from public, anon, authenticated;
revoke all on function plt_privado.fn_aviso_entrega_eventos_imutaveis() from public, anon, authenticated;
revoke all on function plt_privado.fn_aviso_entrega_projetar() from public, anon, authenticated;

-- ----------------------------------------------------------------------------
-- 6 · O relógio
-- ----------------------------------------------------------------------------
-- Chama a função aviso-entrega (fila do pg_net: sai depois do commit). Desligada:
-- a rodada não chama nada (nada é criado). O fim do fluxo chama só se houver
-- conversa com a etiqueta que a plataforma pôs.
create or replace function plt_privado.fn_aviso_entrega_chamar(p_acao text)
returns text
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_cfg public.plt_avisos_entrega_config%rowtype;
begin
  select * into v_cfg from public.plt_avisos_entrega_config where id = 1;
  if v_cfg.id is null then
    return 'sem_configuracao';
  end if;
  if p_acao in ('rodada', 'retentar') and v_cfg.situacao = 'desligada' then
    return 'desligada';
  end if;
  if p_acao = 'encerrar' and not exists (
       select 1 from public.plt_avisos_entrega a
        where a.situacao = 'enviado' and a.fim_fluxo_em is null) then
    return 'nada';
  end if;
  if to_regproc('net.http_post') is null then
    return 'sem_pg_net';
  end if;
  execute 'select net.http_post(url := $1, body := $2, headers := $3, timeout_milliseconds := 300000)'
    using v_cfg.url,
          jsonb_build_object('acao', case when p_acao = 'encerrar' then 'encerrar' else 'rodada' end,
                             'criar', p_acao = 'rodada'),
          jsonb_build_object('Content-Type', 'application/json', 'X-Segredo', v_cfg.segredo);
  return 'chamado';
end;
$$;
comment on function plt_privado.fn_aviso_entrega_chamar(text) is
  'SESSAO-80: o relógio da mensagem da véspera chama a função aviso-entrega (rodada = cria e envia; retentar = só reenvia a falha passageira; encerrar = devolve a IA no fim do fluxo). Desligada: a rodada não chama nada.';
revoke all on function plt_privado.fn_aviso_entrega_chamar(text) from public, anon, authenticated;

-- (Re)agenda o relógio no horário da Configuração (Natal = UTC−3, sem horário de
-- verão). O nome é a chave: reagendar troca o horário, não duplica.
create or replace function plt_privado.fn_aviso_entrega_agendar()
returns text
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_utc time;
begin
  if not exists (select 1 from pg_extension where extname = 'pg_cron') then
    return 'sem_pg_cron';
  end if;
  select (c.horario + interval '3 hours')::time into v_utc from public.plt_avisos_entrega_config c where c.id = 1;
  execute format('select cron.schedule(%L, %L, %L)', 'plt-aviso-entrega',
                 format('%s %s * * *', extract(minute from v_utc)::int, extract(hour from v_utc)::int),
                 'select plt_privado.fn_aviso_entrega_chamar(''rodada'')');
  return 'agendado';
end;
$$;
revoke all on function plt_privado.fn_aviso_entrega_agendar() from public, anon, authenticated;

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    if not exists (select 1 from cron.job where jobname = 'plt-aviso-entrega') then
      perform plt_privado.fn_aviso_entrega_agendar();
    end if;
    -- o fim do fluxo: 23h55 de Natal (02:55 UTC), todo dia
    if not exists (select 1 from cron.job where jobname = 'plt-aviso-entrega-encerrar') then
      perform cron.schedule('plt-aviso-entrega-encerrar', '55 2 * * *',
                            'select plt_privado.fn_aviso_entrega_chamar(''encerrar'')');
    end if;
  end if;
end;
$$;

-- O pedido entregue ou cancelado encerra o fluxo (a IA volta) — o fato chama.
create or replace function plt_privado.fn_aviso_entrega_fim_por_evento()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if exists (select 1 from public.plt_avisos_entrega a
              where a.card_ids @> array[new.card_id]
                and a.situacao = 'enviado' and a.fim_fluxo_em is null) then
    perform plt_privado.fn_aviso_entrega_chamar('encerrar');
  end if;
  return null;
end;
$$;
revoke all on function plt_privado.fn_aviso_entrega_fim_por_evento() from public, anon, authenticated;
drop trigger if exists plt_eventos_aviso_entrega_fim on public.plt_eventos;
create trigger plt_eventos_aviso_entrega_fim
  after insert on public.plt_eventos
  for each row when (new.tipo in ('pedido_entregue', 'pedido_cancelado'))
  execute function plt_privado.fn_aviso_entrega_fim_por_evento();

-- Programado de novo depois de "não confirmo": o aviso sai do cartão de "Programar".
create or replace function plt_privado.fn_aviso_entrega_reprogramado()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.plt_avisos_entrega_eventos (aviso_id, tipo, dados)
  select a.id, 'reprogramado', jsonb_build_object('card_id', new.card_id, 'data', new.data_entrega)
    from public.plt_avisos_entrega a
   where a.card_ids @> array[new.card_id]
     and a.removido_da_rota_em is not null and a.reprogramado_em is null;
  return null;
end;
$$;
revoke all on function plt_privado.fn_aviso_entrega_reprogramado() from public, anon, authenticated;
drop trigger if exists plt_programacoes_aviso_reprogramado on public.plt_programacoes;
create trigger plt_programacoes_aviso_reprogramado
  after insert on public.plt_programacoes
  for each row execute function plt_privado.fn_aviso_entrega_reprogramado();

-- ----------------------------------------------------------------------------
-- 7 · O sino: o tipo novo (recriado da vigente — 20261210130000)
-- ----------------------------------------------------------------------------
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
    ('automacao_falhou',         'erros',     'Erros de automação e integrações', 62, 'Uma automação da plataforma falhou',      'Uma automação montada no Super admin parou com erro.',                          'admin',     false, true),
    ('estoque_tiny_parado',      'erros',     'Erros de automação e integrações', 63, 'O estoque parou de ir para o Tiny',       'Depois de 5 tentativas, o saldo de um móvel não foi atualizado no Tiny.',       'admin',     false, true),
    ('webhook_falhou',           'erros',     'Erros de automação e integrações', 64, 'Aviso para uma integração não entregue',  'A plataforma não conseguiu avisar uma integração depois de 5 tentativas.',     'admin',     false, true)
  ) as c(tipo, grupo, grupo_nome, ordem, nome, descricao, publico, obrigatorio, erro);
$function$;

-- ----------------------------------------------------------------------------
-- 8 · As portas da tela — Configurações › Mensagens de entrega (só admin)
-- ----------------------------------------------------------------------------
-- A próxima rota (o primeiro dia de amanhã em diante com programação): quantos
-- receberiam e o pedido da prévia. Lê a regra única dos pedidos da rota.
create or replace function plt_privado.fn_aviso_entrega_proxima_rota()
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_amanha date := (now() at time zone 'America/Fortaleza')::date + 1;
  v_dia    date;
  v_saida  jsonb;
begin
  select min(pr.data_entrega) into v_dia from public.plt_programacoes pr where pr.data_entrega >= v_amanha;
  if v_dia is null then
    return null;
  end if;
  select jsonb_build_object(
           'dia', v_dia,
           'amanha', v_dia = v_amanha,
           'pedidos', count(*),
           'clientes', count(distinct a.chave) filter (where a.chave is not null and not a.nao_avisar),
           'sem_celular', count(*) filter (where a.chave is null and not a.nao_avisar),
           'nao_avisar', count(*) filter (where a.nao_avisar),
           'exemplo', (select jsonb_build_object('numero', e.numero, 'cliente_nome', e.cliente_nome,
                                                 'telefone', e.celular, 'endereco_curto', e.endereco_curto,
                                                 'rota', e.rota, 'janela_inicio', to_char(e.inicio, 'HH24:MI'),
                                                 'janela_fim', to_char(e.fim, 'HH24:MI'))
                         from plt_privado.fn_aviso_entrega_alvos(v_dia) e
                        order by e.caminhao_nome, e.caminhao_id, e.rota, e.ordem nulls last, e.numero
                        limit 1))
    into v_saida
    from plt_privado.fn_aviso_entrega_alvos(v_dia) a;
  return v_saida;
end;
$$;
revoke all on function plt_privado.fn_aviso_entrega_proxima_rota() from public, anon, authenticated;

create or replace function public.plt_fn_aviso_entrega_config()
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_cfg public.plt_avisos_entrega_config%rowtype;
begin
  if plt_privado.fn_usuario_atual() is null or not plt_privado.fn_eh_admin() then
    raise exception 'Só um administrador mexe nas mensagens de entrega.' using errcode = 'insufficient_privilege';
  end if;
  select * into v_cfg from public.plt_avisos_entrega_config where id = 1;
  return jsonb_build_object(
    'config', jsonb_build_object(
      'situacao', v_cfg.situacao,
      'horario', to_char(v_cfg.horario, 'HH24:MI'),
      'modelo', v_cfg.modelo,
      'mensagens', v_cfg.mensagens,
      'janelas', v_cfg.janelas,
      'conversa', v_cfg.conversa,
      'contatos_teste', v_cfg.contatos_teste,
      'atualizado_em', v_cfg.atualizado_em,
      'atualizado_por', (select u.nome from public.plt_usuarios u where u.id = v_cfg.atualizado_por)),
    'ultima_rodada', v_cfg.ultima_rodada,
    -- os botões só funcionam com as respostas da Interleads ligadas
    'respostas_ligadas', exists (select 1 from public.plt_interleads_config i
                                  where i.id = 1 and i.segredo_webhook is not null and i.webhook_id is not null),
    'proxima_rota', plt_privado.fn_aviso_entrega_proxima_rota(),
    -- o último teste: os avisos da rodada de teste mais recente e o que o contato respondeu
    'ultimo_teste', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', a.id, 'modo', a.modo, 'telefone', a.telefone_chave, 'cliente_nome', a.cliente_nome,
               'numeros', a.numeros, 'dia_entrega', a.dia_entrega, 'situacao', a.situacao, 'motivo', a.motivo,
               'criado_em', a.criado_em, 'enviado_em', a.enviado_em, 'resposta', a.resposta,
               'respondido_em', a.respondido_em, 'conversa_id', a.conversa_id)
             order by a.id)
        from public.plt_avisos_entrega a
       where a.modo in ('teste', 'amostra')
         and (a.dia_entrega, a.rodada) = (select t.dia_entrega, t.rodada from public.plt_avisos_entrega t
                                           where t.modo in ('teste', 'amostra') order by t.criado_em desc, t.id desc limit 1)),
      '[]'::jsonb));
end;
$$;
comment on function public.plt_fn_aviso_entrega_config() is
  'SESSAO-80: Configurações › Mensagens de entrega numa leitura (só admin): a configuração (sem o segredo), se as respostas da Interleads estão ligadas, a próxima rota (quantos receberiam + o pedido da prévia) e o último teste.';
revoke all on function public.plt_fn_aviso_entrega_config() from public, anon;
grant execute on function public.plt_fn_aviso_entrega_config() to authenticated;

create or replace function public.plt_fn_aviso_entrega_salvar(p_config jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu        uuid := plt_privado.fn_usuario_atual();
  v_antes     public.plt_avisos_entrega_config%rowtype;
  v_situacao  text := coalesce(p_config ->> 'situacao', 'desligada');
  v_horario   time;
  v_modelo    jsonb := p_config -> 'modelo';
  v_contatos  jsonb := coalesce(p_config -> 'contatos_teste', '[]'::jsonb);
  v_mudou     text[] := '{}';
  v_botao     jsonb;
  v_contato   jsonb;
begin
  if v_eu is null or not plt_privado.fn_eh_admin() then
    raise exception 'Só um administrador mexe nas mensagens de entrega.' using errcode = 'insufficient_privilege';
  end if;
  if v_situacao not in ('desligada', 'teste', 'producao') then
    raise exception 'Situação desconhecida.' using errcode = 'check_violation';
  end if;
  begin
    v_horario := (p_config ->> 'horario')::time;
  exception when others then
    raise exception 'O horário do envio precisa ser como 18:15.' using errcode = 'check_violation';
  end;
  if v_horario is null then
    raise exception 'Diga o horário do envio.' using errcode = 'check_violation';
  end if;
  if jsonb_typeof(v_contatos) <> 'array' or jsonb_array_length(v_contatos) > 3 then
    raise exception 'O teste aceita até 3 contatos.' using errcode = 'check_violation';
  end if;
  for v_contato in select * from jsonb_array_elements(v_contatos) loop
    if plt_privado.fn_celular_valido(v_contato ->> 'telefone') is null then
      raise exception 'O número % não é de celular (DDD + número).', coalesce(v_contato ->> 'telefone', '')
        using errcode = 'check_violation';
    end if;
  end loop;
  -- o WhatsApp corta botão de conversa em 20 letras (o lembrete repete os botões do modelo)
  if v_modelo is not null and jsonb_typeof(v_modelo) = 'object' then
    for v_botao in select * from jsonb_array_elements(coalesce(v_modelo -> 'botoes', '[]'::jsonb)) loop
      if char_length(coalesce(v_botao ->> 'titulo', '')) > 20 then
        raise exception 'O botão "%" passa de 20 letras: o WhatsApp não aceita.', v_botao ->> 'titulo'
          using errcode = 'check_violation';
      end if;
    end loop;
  end if;
  if char_length(coalesce(p_config #>> '{mensagens,outro_assunto,botao_loja}', '')) > 20
     or char_length(coalesce(p_config #>> '{mensagens,outro_assunto,botao_logistica}', '')) > 20 then
    raise exception 'O nome de cada botão tem no máximo 20 letras.' using errcode = 'check_violation';
  end if;
  if v_situacao <> 'desligada' then
    if v_modelo is null or jsonb_typeof(v_modelo) <> 'object' or coalesce(v_modelo ->> 'nome', '') = '' then
      raise exception 'Escolha o modelo antes de ligar.' using errcode = 'check_violation';
    end if;
    if not exists (select 1 from jsonb_array_elements(coalesce(v_modelo -> 'botoes', '[]'::jsonb)) b
                    where b ->> 'acao' in ('confirma', 'nao_confirma', 'outro_assunto')) then
      raise exception 'O modelo precisa de um botão de resposta rápida com uma ação.' using errcode = 'check_violation';
    end if;
    if not exists (select 1 from public.plt_interleads_config i
                    where i.id = 1 and i.segredo_webhook is not null and i.webhook_id is not null) then
      raise exception 'Ligue as respostas da Interleads (Configurações › Interleads) antes: sem elas os botões não funcionam.'
        using errcode = 'check_violation';
    end if;
  end if;
  if v_situacao = 'teste' and jsonb_array_length(v_contatos) = 0 then
    raise exception 'Escolha pelo menos um contato para o teste.' using errcode = 'check_violation';
  end if;

  select * into v_antes from public.plt_avisos_entrega_config where id = 1 for update;
  if v_antes.situacao is distinct from v_situacao then v_mudou := array_append(v_mudou, 'situacao'); end if;
  if v_antes.horario is distinct from v_horario then v_mudou := array_append(v_mudou, 'horario'); end if;
  if v_antes.modelo is distinct from v_modelo then v_mudou := array_append(v_mudou, 'modelo'); end if;
  if v_antes.mensagens is distinct from coalesce(p_config -> 'mensagens', '{}'::jsonb) then v_mudou := array_append(v_mudou, 'mensagens'); end if;
  if v_antes.janelas is distinct from coalesce(p_config -> 'janelas', v_antes.janelas) then v_mudou := array_append(v_mudou, 'janelas'); end if;
  if v_antes.conversa is distinct from coalesce(p_config -> 'conversa', v_antes.conversa) then v_mudou := array_append(v_mudou, 'conversa'); end if;
  if v_antes.contatos_teste is distinct from v_contatos then v_mudou := array_append(v_mudou, 'contatos_teste'); end if;

  update public.plt_avisos_entrega_config
     set situacao = v_situacao,
         horario = v_horario,
         modelo = v_modelo,
         mensagens = coalesce(p_config -> 'mensagens', '{}'::jsonb),
         janelas = coalesce(p_config -> 'janelas', janelas),
         conversa = coalesce(p_config -> 'conversa', conversa),
         contatos_teste = v_contatos,
         atualizado_em = now(),
         atualizado_por = v_eu
   where id = 1;

  if 'horario' = any(v_mudou) then
    perform plt_privado.fn_aviso_entrega_agendar();
  end if;
  if cardinality(v_mudou) > 0 then
    insert into public.plt_logs_atividade (usuario_id, acao, rota, contexto)
    values (v_eu, 'mensagens_entrega_configuradas', '/configuracoes/mensagens-entrega',
            jsonb_build_object('mudou', to_jsonb(v_mudou), 'situacao_antes', v_antes.situacao,
                               'situacao', v_situacao, 'horario', to_char(v_horario, 'HH24:MI')));
  end if;
  return public.plt_fn_aviso_entrega_config();
end;
$$;
comment on function public.plt_fn_aviso_entrega_salvar(jsonb) is
  'SESSAO-80: grava Configurações › Mensagens de entrega (só admin), confere o essencial (situação, horário, até 3 contatos de celular, botões até 20 letras, modelo com botão e as respostas da Interleads ligadas para Teste/Produção), reagenda o relógio se o horário mudou e registra na trilha o que mudou.';
revoke all on function public.plt_fn_aviso_entrega_salvar(jsonb) from public, anon;
grant execute on function public.plt_fn_aviso_entrega_salvar(jsonb) to authenticated;

-- A busca de um cliente da base para o teste (por nome ou telefone; no servidor,
-- paginada). Só quem tem celular aparece.
create or replace function public.plt_fn_aviso_entrega_clientes(
  p_busca text, p_limite integer default 10, p_deslocamento integer default 0)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_busca   text := nullif(btrim(coalesce(p_busca, '')), '');
  v_digitos text := regexp_replace(coalesce(p_busca, ''), '\D', '', 'g');
  v_limite  integer := least(greatest(coalesce(p_limite, 10), 1), 50);
  v_desloc  integer := greatest(coalesce(p_deslocamento, 0), 0);
begin
  if plt_privado.fn_usuario_atual() is null or not plt_privado.fn_eh_admin() then
    raise exception 'Só um administrador mexe nas mensagens de entrega.' using errcode = 'insufficient_privilege';
  end if;
  if v_busca is null or char_length(v_busca) < 2 then
    return jsonb_build_object('itens', '[]'::jsonb, 'mais', false);
  end if;
  return (
    with achados as (
      select c.id, c.nome, x.celular
        from public.clientes c
       cross join lateral (select coalesce(plt_privado.fn_celular_valido(c.raw ->> 'celular'),
                                           plt_privado.fn_celular_valido(c.fone)) as celular) x
       where x.celular is not null
         and (case when char_length(v_digitos) >= 4
                   then regexp_replace(coalesce(c.raw ->> 'celular', '') || ' ' || coalesce(c.fone, ''), '\D', '', 'g')
                        like '%' || v_digitos || '%'
                   else plt_privado.fn_nome_comparavel(c.nome) like '%' || plt_privado.fn_nome_comparavel(v_busca) || '%'
              end)
       order by c.nome, c.id
       limit v_limite + 1 offset v_desloc
    )
    select jsonb_build_object(
             'itens', coalesce((select jsonb_agg(jsonb_build_object('id', a.id, 'nome', a.nome, 'telefone', a.celular)
                                                 order by a.nome, a.id)
                                  from (select * from achados order by nome, id limit v_limite) a), '[]'::jsonb),
             'mais', (select count(*) from achados) > v_limite));
end;
$$;
comment on function public.plt_fn_aviso_entrega_clientes(text, integer, integer) is
  'SESSAO-80: a busca de cliente (nome ou 4+ dígitos do telefone) para o teste da mensagem da véspera — só admin, página de até 50, só quem tem celular.';
revoke all on function public.plt_fn_aviso_entrega_clientes(text, integer, integer) from public, anon;
grant execute on function public.plt_fn_aviso_entrega_clientes(text, integer, integer) to authenticated;

-- ----------------------------------------------------------------------------
-- 9 · As portas de quem programa: "Sai às" e "Não avisar"
-- ----------------------------------------------------------------------------
create or replace function public.plt_fn_rota_sai_as(
  p_data date, p_caminhao_id bigint, p_rota integer, p_sai_as time)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu    uuid := plt_privado.fn_usuario_atual();
  v_antes time;
begin
  if v_eu is null or not plt_privado.fn_pode_ver_expedicao() then
    raise exception 'O horário de saída da rota é de quem programa (logística ou admin).' using errcode = 'insufficient_privilege';
  end if;
  if p_data is null or p_caminhao_id is null or coalesce(p_rota, 0) not between 1 and 20 then
    raise exception 'Diga o dia, o caminhão e a rota.' using errcode = 'check_violation';
  end if;
  select sai_as into v_antes from public.plt_rotas_saida
   where data_entrega = p_data and caminhao_id = p_caminhao_id and rota = p_rota;
  if p_sai_as is null then
    delete from public.plt_rotas_saida where data_entrega = p_data and caminhao_id = p_caminhao_id and rota = p_rota;
  else
    insert into public.plt_rotas_saida (data_entrega, caminhao_id, rota, sai_as, definido_por, definido_em)
    values (p_data, p_caminhao_id, p_rota, p_sai_as, v_eu, now())
    on conflict (data_entrega, caminhao_id, rota)
      do update set sai_as = excluded.sai_as, definido_por = excluded.definido_por, definido_em = excluded.definido_em;
  end if;
  if v_antes is distinct from p_sai_as then
    insert into public.plt_logs_atividade (usuario_id, acao, rota, contexto)
    values (v_eu, 'rota_sai_as', '/fabrica/rotas/programacao',
            jsonb_build_object('data', p_data, 'caminhao_id', p_caminhao_id, 'rota', p_rota,
                               'antes', to_char(v_antes, 'HH24:MI'), 'depois', to_char(p_sai_as, 'HH24:MI')));
  end if;
end;
$$;
comment on function public.plt_fn_rota_sai_as(date, bigint, integer, time) is
  'SESSAO-80: o "Sai às" de uma rota (quem programa). Nulo = volta ao padrão da Configuração. Depois do envio da véspera, só a tela avisa (nada é reenviado).';
revoke all on function public.plt_fn_rota_sai_as(date, bigint, integer, time) from public, anon;
grant execute on function public.plt_fn_rota_sai_as(date, bigint, integer, time) to authenticated;

create or replace function public.plt_fn_programacao_nao_avisar(p_card_id bigint, p_nao_avisar boolean)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu   uuid := plt_privado.fn_usuario_atual();
  v_prog public.plt_programacoes%rowtype;
begin
  if v_eu is null or not plt_privado.fn_pode_ver_expedicao() then
    raise exception 'O "Não avisar" é de quem programa (logística ou admin).' using errcode = 'insufficient_privilege';
  end if;
  select * into v_prog from public.plt_programacoes where card_id = p_card_id for update;
  if v_prog.card_id is null then
    raise exception 'Este pedido não está programado.' using errcode = 'no_data_found';
  end if;
  if v_prog.nao_avisar is distinct from coalesce(p_nao_avisar, false) then
    update public.plt_programacoes set nao_avisar = coalesce(p_nao_avisar, false) where card_id = p_card_id;
    insert into public.plt_logs_atividade (usuario_id, acao, rota, contexto)
    values (v_eu, case when coalesce(p_nao_avisar, false) then 'aviso_entrega_nao_avisar' else 'aviso_entrega_avisar' end,
            '/fabrica/rotas/programacao',
            jsonb_build_object('card_id', p_card_id, 'data', v_prog.data_entrega));
  end if;
end;
$$;
comment on function public.plt_fn_programacao_nao_avisar(bigint, boolean) is
  'SESSAO-80: marca ou desmarca "Não avisar" num pedido programado (quem programa): a mensagem da véspera não sai para ele.';
revoke all on function public.plt_fn_programacao_nao_avisar(bigint, boolean) from public, anon;
grant execute on function public.plt_fn_programacao_nao_avisar(bigint, boolean) to authenticated;

-- (recriada da vigente — 20261014140000_plt_varias_rotas_por_dia.sql): mudar só o
-- "Não avisar" não é reprogramar (a porta dele já registra)
create or replace function plt_privado.fn_logar_programacao()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_acao text;
  v_ctx  jsonb;
begin
  if tg_op = 'INSERT' then
    v_acao := 'entrega_programada';
    v_ctx := jsonb_build_object('card_id', new.card_id, 'data', new.data_entrega,
                                'caminhao_id', new.caminhao_id, 'rota', new.rota);
  elsif tg_op = 'DELETE' then
    v_acao := 'programacao_removida';
    v_ctx := jsonb_build_object('card_id', old.card_id, 'data', old.data_entrega,
                                'caminhao_id', old.caminhao_id, 'rota', old.rota);
  else
    -- SESSAO-28 (D-109): só a ordem mudou → quem registra é o gesto
    -- "Salvar ordem" (plt_fn_ordenar_rota), uma linha para a rota inteira.
    if new.data_entrega is not distinct from old.data_entrega
       and new.caminhao_id is not distinct from old.caminhao_id
       and new.rota is not distinct from old.rota
       and new.ordem is distinct from old.ordem then
      return null;
    end if;
    -- SESSAO-80: só o "Não avisar" mudou → quem registra é a porta dele
    if new.data_entrega is not distinct from old.data_entrega
       and new.caminhao_id is not distinct from old.caminhao_id
       and new.rota is not distinct from old.rota
       and new.ordem is not distinct from old.ordem
       and new.nao_avisar is distinct from old.nao_avisar then
      return null;
    end if;
    v_acao := 'entrega_reprogramada';
    v_ctx := jsonb_strip_nulls(jsonb_build_object(
      'card_id', new.card_id,
      'data_antes',     case when new.data_entrega is distinct from old.data_entrega then old.data_entrega end,
      'data_depois',    case when new.data_entrega is distinct from old.data_entrega then new.data_entrega end,
      'caminhao_antes', case when new.caminhao_id  is distinct from old.caminhao_id  then old.caminhao_id  end,
      'caminhao_depois',case when new.caminhao_id  is distinct from old.caminhao_id  then new.caminhao_id  end,
      -- SESSAO-31 (D-128)
      'rota_antes',     case when new.rota is distinct from old.rota then old.rota end,
      'rota_depois',    case when new.rota is distinct from old.rota then new.rota end));
  end if;

  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
  values (plt_privado.fn_usuario_atual(), v_acao, v_ctx);
  return null;
end;
$$;

-- ----------------------------------------------------------------------------
-- 10 · As portas da máquina (só a chave de serviço: a função aviso-entrega e a
--      webhook-interleads). Nenhuma é da tela.
-- ----------------------------------------------------------------------------
-- A rodada: cria os avisos da rota de amanhã (com p_criar; rodar de novo não
-- duplica) e devolve os que falta mandar. p_manual = "Enviar teste agora" (só em
-- Teste: uma rodada própria, só os contatos de teste).
create or replace function public.plt_fn_aviso_entrega_preparar(p_criar boolean, p_manual boolean default false)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_cfg     public.plt_avisos_entrega_config%rowtype;
  v_amanha  date := (now() at time zone 'America/Fortaleza')::date + 1;
  v_rodada  text := case when p_manual then 'manual-' || to_char(clock_timestamp(), 'YYYYMMDDHH24MISSMS') else 'auto' end;
  v_contato jsonb;
  v_chave   text;
  v_alvos   integer;
  v_criados integer := 0;
  v_n       integer;
begin
  select * into v_cfg from public.plt_avisos_entrega_config where id = 1;
  if v_cfg.situacao = 'desligada' then
    return jsonb_build_object('situacao', 'desligada', 'avisos', '[]'::jsonb);
  end if;
  if p_manual and v_cfg.situacao <> 'teste' then
    raise exception 'O "Enviar teste agora" só vale com a situação em Teste.' using errcode = 'check_violation';
  end if;
  perform pg_advisory_xact_lock(hashtext('plt_aviso_entrega_preparar'));

  if coalesce(p_criar, false) or p_manual then
    create temporary table if not exists tmp_aviso_alvos on commit drop as
      select * from plt_privado.fn_aviso_entrega_alvos(v_amanha) with no data;
    truncate tmp_aviso_alvos;
    insert into tmp_aviso_alvos select * from plt_privado.fn_aviso_entrega_alvos(v_amanha);
    select count(*) into v_alvos from tmp_aviso_alvos;

    if v_cfg.situacao = 'producao' and not p_manual then
      -- um aviso por cliente (os pedidos dele juntos), a janela da rota que começa mais cedo
      insert into public.plt_avisos_entrega (dia_entrega, caminhao_id, rota, card_ids, pedido_ids, numeros,
                                             telefone_chave, cliente_nome, endereco_curto, janela_inicio, janela_fim,
                                             modo, rodada)
      select v_amanha,
             (array_agg(a.caminhao_id order by a.inicio, a.ordem nulls last, a.numero))[1],
             (array_agg(a.rota order by a.inicio, a.ordem nulls last, a.numero))[1],
             array_agg(a.card_id order by a.numero), array_agg(a.pedido_id order by a.numero), array_agg(a.numero order by a.numero),
             a.chave,
             (array_agg(a.cliente_nome order by a.numero))[1],
             (array_agg(a.endereco_curto order by a.numero))[1],
             min(a.inicio), (array_agg(a.fim order by a.inicio))[1],
             'producao', 'auto'
        from tmp_aviso_alvos a
       where a.chave is not null and not a.nao_avisar
       group by a.chave
      on conflict (dia_entrega, telefone_chave, modo, rodada) do nothing;
      get diagnostics v_n = row_count;
      v_criados := v_criados + v_n;
      -- sem celular ou "Não avisar": fica registrado, um por pedido ("Não avisado")
      with novos as (
        insert into public.plt_avisos_entrega (dia_entrega, caminhao_id, rota, card_ids, pedido_ids, numeros,
                                               telefone_chave, cliente_nome, endereco_curto, janela_inicio, janela_fim,
                                               modo, rodada, situacao, motivo)
        select v_amanha, a.caminhao_id, a.rota, array[a.card_id], array[a.pedido_id], array[a.numero],
               'pedido:' || a.card_id, a.cliente_nome, a.endereco_curto, a.inicio, a.fim, 'producao', 'auto',
               'nao_avisado', case when a.nao_avisar then 'nao_avisar' else 'sem_celular' end
          from tmp_aviso_alvos a
         where a.chave is null or a.nao_avisar
        on conflict (dia_entrega, telefone_chave, modo, rodada) do nothing
        returning id, motivo
      )
      insert into public.plt_avisos_entrega_eventos (aviso_id, tipo, dados)
      select n.id, 'nao_avisado', jsonb_build_object('motivo', n.motivo) from novos n;
    elsif v_cfg.situacao = 'teste' then
      for v_contato in select * from jsonb_array_elements(v_cfg.contatos_teste) loop
        v_chave := plt_privado.fn_celular_chave(v_contato ->> 'telefone');
        continue when v_chave is null;
        if exists (select 1 from tmp_aviso_alvos a where a.chave = v_chave and not a.nao_avisar) then
          -- o contato de teste com pedido na rota de amanhã: o próprio pedido, de verdade
          insert into public.plt_avisos_entrega (dia_entrega, caminhao_id, rota, card_ids, pedido_ids, numeros,
                                                 telefone_chave, cliente_nome, endereco_curto, janela_inicio, janela_fim,
                                                 modo, rodada)
          select v_amanha,
                 (array_agg(a.caminhao_id order by a.inicio, a.ordem nulls last, a.numero))[1],
                 (array_agg(a.rota order by a.inicio, a.ordem nulls last, a.numero))[1],
                 array_agg(a.card_id order by a.numero), array_agg(a.pedido_id order by a.numero),
                 array_agg(a.numero order by a.numero), v_chave,
                 (array_agg(a.cliente_nome order by a.numero))[1], (array_agg(a.endereco_curto order by a.numero))[1],
                 min(a.inicio), (array_agg(a.fim order by a.inicio))[1], 'teste', v_rodada
            from tmp_aviso_alvos a
           where a.chave = v_chave and not a.nao_avisar
          on conflict (dia_entrega, telefone_chave, modo, rodada) do nothing;
        else
          -- sem pedido: uma AMOSTRA (o primeiro pedido da rota, com o nome do contato) que não mexe em nada
          insert into public.plt_avisos_entrega (dia_entrega, caminhao_id, rota, card_ids, pedido_ids, numeros,
                                                 telefone_chave, cliente_nome, endereco_curto, janela_inicio, janela_fim,
                                                 modo, rodada)
          select v_amanha, a.caminhao_id, a.rota, array[a.card_id], array[a.pedido_id], array[a.numero], v_chave,
                 coalesce(nullif(btrim(v_contato ->> 'nome'), ''), a.cliente_nome), a.endereco_curto, a.inicio, a.fim,
                 'amostra', v_rodada
            from tmp_aviso_alvos a
           order by a.caminhao_nome, a.caminhao_id, a.rota, a.ordem nulls last, a.numero
           limit 1
          on conflict (dia_entrega, telefone_chave, modo, rodada) do nothing;
        end if;
        get diagnostics v_n = row_count;
        v_criados := v_criados + v_n;
      end loop;
    end if;

    update public.plt_avisos_entrega_config
       set ultima_rodada = jsonb_build_object('em', now(), 'dia', v_amanha, 'situacao', v_cfg.situacao,
                                              'manual', p_manual, 'pedidos_na_rota', v_alvos, 'criados', v_criados,
                                              'resultado', case when v_alvos = 0 then 'sem_rota' else 'ok' end)
     where id = 1;
  end if;

  return jsonb_build_object(
    'situacao', v_cfg.situacao,
    'modelo', v_cfg.modelo,
    'mensagens', v_cfg.mensagens,
    'conversa', v_cfg.conversa,
    'avisos', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', a.id, 'modo', a.modo, 'dia_entrega', a.dia_entrega, 'rota', a.rota,
               'telefone', a.telefone_chave, 'cliente_nome', a.cliente_nome, 'numeros', a.numeros,
               'endereco_curto', a.endereco_curto,
               'janela_inicio', to_char(a.janela_inicio, 'HH24:MI'), 'janela_fim', to_char(a.janela_fim, 'HH24:MI'),
               'contato_id', a.contato_id,
               -- caiu no meio de uma tentativa: a próxima confere se a mensagem já saiu
               'incerto', a.situacao = 'enviando' or a.contato_id is not null)
             order by a.id)
        from public.plt_avisos_entrega a
       where a.dia_entrega = v_amanha
         and a.modo = any (case when v_cfg.situacao = 'producao' then array['producao'] else array['teste', 'amostra'] end)
         and (not p_manual or a.rodada = v_rodada)
         and (p_manual or a.rodada = 'auto')
         and (a.situacao = 'pendente'
              or (a.situacao = 'tentar' and coalesce(a.proxima_tentativa_em, now()) <= now())
              or (a.situacao = 'enviando' and a.enviando_em < now() - interval '10 minutes'))),
      '[]'::jsonb));
end;
$$;
comment on function public.plt_fn_aviso_entrega_preparar(boolean, boolean) is
  'SESSAO-80 (máquina): a rodada da mensagem da véspera — com p_criar, cria os avisos da rota de amanhã (Produção: um por cliente; sem celular / "Não avisar": registrado; Teste: só os contatos de teste — o próprio pedido ou uma amostra) e devolve os que falta mandar. Desligada: nada.';
revoke all on function public.plt_fn_aviso_entrega_preparar(boolean, boolean) from public, anon, authenticated;
grant execute on function public.plt_fn_aviso_entrega_preparar(boolean, boolean) to service_role;

-- Um fato do aviso (o servidor anota o que fez). p_reivindicar: só passa a
-- "enviando" quem ainda está para mandar (duas rodadas juntas não mandam duas vezes).
create or replace function public.plt_fn_aviso_entrega_anotar(
  p_aviso_id bigint, p_tipo text, p_dados jsonb default '{}'::jsonb)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_aviso public.plt_avisos_entrega%rowtype;
begin
  select * into v_aviso from public.plt_avisos_entrega where id = p_aviso_id for update;
  if v_aviso.id is null then
    return false;
  end if;
  if p_tipo = 'enviando' and not (v_aviso.situacao in ('pendente', 'tentar')
                                  or (v_aviso.situacao = 'enviando' and v_aviso.enviando_em < now() - interval '10 minutes')) then
    return false;
  end if;
  if p_tipo in ('enviado', 'tentar_depois', 'falhou') and v_aviso.situacao <> 'enviando' then
    return false;
  end if;
  insert into public.plt_avisos_entrega_eventos (aviso_id, tipo, dados)
  values (p_aviso_id, p_tipo, coalesce(p_dados, '{}'::jsonb));
  return true;
end;
$$;
comment on function public.plt_fn_aviso_entrega_anotar(bigint, text, jsonb) is
  'SESSAO-80 (máquina): grava um fato do aviso (a projeção vem pelo gatilho). "enviando" reivindica (só de pendente/tentar); "enviado"/"tentar_depois"/"falhou" só valem para quem está enviando.';
revoke all on function public.plt_fn_aviso_entrega_anotar(bigint, text, jsonb) from public, anon, authenticated;
grant execute on function public.plt_fn_aviso_entrega_anotar(bigint, text, jsonb) to service_role;

-- O fim da rodada: falha passageira tenta de novo a cada 10 min até as 20h (o
-- relógio de tentar só existe enquanto há o que tentar); depois, vira falha.
create or replace function public.plt_fn_aviso_entrega_fim_rodada()
returns text
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_agora   timestamp := now() at time zone 'America/Fortaleza';
  v_amanha  date := (now() at time zone 'America/Fortaleza')::date + 1;
  v_tentar  boolean;
begin
  if v_agora::time >= time '20:00' then
    insert into public.plt_avisos_entrega_eventos (aviso_id, tipo, dados)
    select a.id, 'nao_avisado', jsonb_build_object('motivo', coalesce(a.motivo, 'A Interleads não respondeu até as 20h.'))
      from public.plt_avisos_entrega a
     where a.situacao in ('tentar', 'pendente') and a.dia_entrega <= v_amanha;
  end if;
  v_tentar := exists (select 1 from public.plt_avisos_entrega a
                       where a.situacao in ('tentar', 'enviando') and a.dia_entrega = v_amanha)
              and v_agora::time < time '20:00';
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    if v_tentar then
      execute format('select cron.schedule(%L, %L, %L)', 'plt-aviso-entrega-retentar', '*/10 * * * *',
                     'select plt_privado.fn_aviso_entrega_chamar(''retentar'')');
    else
      begin
        execute format('select cron.unschedule(%L)', 'plt-aviso-entrega-retentar');
      exception when others then
        null; -- não existia
      end;
    end if;
  end if;
  return case when v_tentar then 'tentar_de_novo' else 'fim' end;
end;
$$;
comment on function public.plt_fn_aviso_entrega_fim_rodada() is
  'SESSAO-80 (máquina): agenda o relógio de tentar de novo (10 em 10 min) só enquanto há falha passageira e antes das 20h; às 20h o que não saiu vira "Não avisado" com o motivo, e o relógio sai.';
revoke all on function public.plt_fn_aviso_entrega_fim_rodada() from public, anon, authenticated;
grant execute on function public.plt_fn_aviso_entrega_fim_rodada() to service_role;

-- Achar o aviso de uma mensagem do cliente: pela mensagem respondida (se vier),
-- senão o mais recente da conversa, senão o do telefone (as duas formas). Só o
-- enviado nas últimas 48 horas e com o fluxo aberto.
create or replace function public.plt_fn_aviso_entrega_achar(
  p_conversa_id bigint, p_telefone text, p_respondida bigint default null)
returns jsonb
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  with candidato as (
    -- o toque num botão NOSSO (a mensagem respondida) vale mesmo depois do fim do fluxo
    -- (ex.: "Falar com a loja" e, de propósito, outro botão depois); o texto, não
    (select a.*, 1 as prio from public.plt_avisos_entrega a
      where p_respondida is not null and a.mensagens_com_botoes @> array[p_respondida]
        and a.situacao = 'enviado' and a.enviado_em > now() - interval '48 hours'
      order by a.enviado_em desc limit 1)
    union all
    (select a.*, 2 from public.plt_avisos_entrega a
      where p_conversa_id is not null and a.conversa_id = p_conversa_id
        and a.situacao = 'enviado' and a.enviado_em > now() - interval '48 hours' and a.fim_fluxo_em is null
      order by a.enviado_em desc limit 1)
    union all
    (select a.*, 3 from public.plt_avisos_entrega a
      where plt_privado.fn_celular_chave(p_telefone) is not null
        and a.telefone_chave = plt_privado.fn_celular_chave(p_telefone)
        and a.situacao = 'enviado' and a.enviado_em > now() - interval '48 hours' and a.fim_fluxo_em is null
      order by a.enviado_em desc limit 1)
  )
  select jsonb_build_object(
           'id', c.id, 'modo', c.modo, 'dia_entrega', c.dia_entrega, 'numeros', c.numeros,
           'cliente_nome', c.cliente_nome, 'janela_inicio', to_char(c.janela_inicio, 'HH24:MI'),
           'janela_fim', to_char(c.janela_fim, 'HH24:MI'), 'conversa_id', c.conversa_id, 'contato_id', c.contato_id,
           'botoes', c.botoes, 'enviado_em', c.enviado_em, 'resposta', c.resposta, 'lembrete_em', c.lembrete_em,
           'agente_off_posta', c.agente_off_posta, 'agente_off_tirada_em', c.agente_off_tirada_em,
           -- o que o servidor precisa para responder (os textos e a conversa da Configuração)
           'config', (select jsonb_build_object('mensagens', k.mensagens, 'conversa', k.conversa)
                        from public.plt_avisos_entrega_config k where k.id = 1))
    from candidato c
   order by c.prio
   limit 1;
$$;
comment on function public.plt_fn_aviso_entrega_achar(bigint, text, bigint) is
  'SESSAO-80 (máquina): o aviso de uma mensagem do cliente — pela mensagem com botões respondida, senão o mais recente da conversa, senão o do telefone; só os enviados há até 48 h com o fluxo aberto. Nulo = não é da véspera.';
revoke all on function public.plt_fn_aviso_entrega_achar(bigint, text, bigint) from public, anon, authenticated;
grant execute on function public.plt_fn_aviso_entrega_achar(bigint, text, bigint) to service_role;

-- A resposta do cliente: tudo o que é da plataforma, numa transação. O mesmo
-- evento duas vezes não muda nada (a mensagem do cliente é a chave do fato).
--   p_acao: confirma · nao_confirma · outro_assunto · loja · logistica · texto
create or replace function public.plt_fn_aviso_entrega_responder(
  p_aviso_id bigint, p_acao text, p_mensagem_id bigint, p_texto text default null)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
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
            'cliente_aviso_entrega', 'logistica', null, v_card,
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
        'cliente_aviso_entrega', 'logistica', null, v_a.card_ids[1],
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
comment on function public.plt_fn_aviso_entrega_responder(bigint, text, bigint, text) is
  'SESSAO-80 (máquina): a resposta do cliente à mensagem da véspera — grava o fato (o mesmo evento duas vezes: nada), e, se não for amostra nem atrasada: "não confirma" tira o pedido da rota do dia avisado (os outros mantêm a ordem) e avisa o sino; "logística" e o texto depois do lembrete avisam o sino; "loja" encerra o fluxo do aviso; texto depois de um botão que fechou a conversa só registra. A conversa (mensagens, etiquetas, time) é do servidor.';
revoke all on function public.plt_fn_aviso_entrega_responder(bigint, text, bigint, text) from public, anon, authenticated;
grant execute on function public.plt_fn_aviso_entrega_responder(bigint, text, bigint, text) to service_role;

-- A mensagem da véspera que o WhatsApp não entregou (o aviso da Interleads).
create or replace function public.plt_fn_aviso_entrega_falha_whatsapp(p_mensagem_id bigint, p_motivo text)
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_n integer;
begin
  insert into public.plt_avisos_entrega_eventos (aviso_id, tipo, dados)
  select a.id, 'nao_entregue_whatsapp',
         jsonb_build_object('motivo', 'O WhatsApp não entregou a mensagem' || coalesce(': ' || p_motivo, '.'),
                            'mensagem_id', p_mensagem_id)
    from public.plt_avisos_entrega a
   where a.mensagem_id = p_mensagem_id and a.situacao = 'enviado';
  get diagnostics v_n = row_count;
  return v_n;
end;
$$;
revoke all on function public.plt_fn_aviso_entrega_falha_whatsapp(bigint, text) from public, anon, authenticated;
grant execute on function public.plt_fn_aviso_entrega_falha_whatsapp(bigint, text) to service_role;

-- O fim do fluxo: pedido entregue ou cancelado, ou o fim do dia seguinte ao da
-- entrega avisada (23h50 de Natal). O que não tem etiqueta da plataforma para
-- tirar fecha aqui; os que têm voltam para o servidor tirar e devolver a IA.
create or replace function public.plt_fn_aviso_entrega_para_encerrar()
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_agora timestamp := now() at time zone 'America/Fortaleza';
begin
  create temporary table if not exists tmp_aviso_fim (id bigint, conversa_id bigint, tirar boolean) on commit drop;
  truncate tmp_aviso_fim;
  insert into tmp_aviso_fim
  select a.id, a.conversa_id, a.agente_off_posta and a.agente_off_tirada_em is null
    from public.plt_avisos_entrega a
   where a.situacao = 'enviado' and a.fim_fluxo_em is null
     and (v_agora >= (a.dia_entrega + 1)::timestamp + interval '23 hours 50 minutes'
          or (a.modo <> 'amostra'
              and not exists (select 1 from unnest(a.card_ids) cid
                                join public.plt_cards pc on pc.id = cid
                                join public.pedidos p on p.id = pc.pedido_id
                               where pc.entrega_evento_id is null and pc.cancelado_plataforma_em is null
                                 and plt_privado.fn_situacao_normalizada(p.situacao) not in ('entregue', 'cancelado'))));
  insert into public.plt_avisos_entrega_eventos (aviso_id, tipo, dados)
  select f.id, 'fim_do_fluxo', '{}'::jsonb from tmp_aviso_fim f where not f.tirar;
  return coalesce((select jsonb_agg(jsonb_build_object('id', f.id, 'conversa_id', f.conversa_id) order by f.id)
                     from tmp_aviso_fim f where f.tirar), '[]'::jsonb);
end;
$$;
comment on function public.plt_fn_aviso_entrega_para_encerrar() is
  'SESSAO-80 (máquina): fecha o fluxo dos avisos que acabaram (pedido entregue/cancelado ou o fim do dia seguinte) e devolve os que ainda têm a etiqueta que a plataforma pôs (o servidor tira, devolvendo a IA, e anota ia_devolvida + fim_do_fluxo). A etiqueta que já estava antes nunca é tirada.';
revoke all on function public.plt_fn_aviso_entrega_para_encerrar() from public, anon, authenticated;
grant execute on function public.plt_fn_aviso_entrega_para_encerrar() to service_role;

-- ----------------------------------------------------------------------------
-- 11 · Os selos na mesma leitura da rota
-- ----------------------------------------------------------------------------
-- O selo do pedido (nulo = nenhum). Só com a situação em Teste ou Produção.
create or replace function plt_privado.fn_aviso_selo(p_card_id bigint, p_dia date, p_nao_avisar boolean)
returns jsonb
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select case
           when c.situacao is null or c.situacao = 'desligada' then null
           when a.id is not null then jsonb_strip_nulls(jsonb_build_object(
             'situacao', a.situacao, 'motivo', a.motivo, 'resposta', a.resposta, 'modo', a.modo,
             'enviado_em', a.enviado_em, 'respondido_em', a.respondido_em, 'conversa_id', a.conversa_id,
             'janela_inicio', to_char(a.janela_inicio, 'HH24:MI'), 'janela_fim', to_char(a.janela_fim, 'HH24:MI'),
             'horario', to_char(c.horario, 'HH24:MI'), 'nao_avisar', p_nao_avisar))
           when p_nao_avisar then jsonb_build_object('situacao', 'agendado', 'nao_avisar', true,
                                                     'horario', to_char(c.horario, 'HH24:MI'))
           when c.situacao = 'producao' and p_dia > (now() at time zone 'America/Fortaleza')::date
             then jsonb_build_object('situacao', 'agendado', 'horario', to_char(c.horario, 'HH24:MI'),
                                     'vespera', p_dia - 1)
         end
    from (select 1) um
    left join public.plt_avisos_entrega_config c on c.id = 1
    left join lateral (
      select x.* from public.plt_avisos_entrega x
       where x.card_ids @> array[p_card_id] and x.dia_entrega = p_dia and x.modo <> 'amostra'
       order by x.criado_em desc limit 1) a on true;
$$;
revoke all on function plt_privado.fn_aviso_selo(bigint, date, boolean) from public, anon, authenticated;

-- A rota: o "Sai às" (o definido ou o padrão), a janela de agora, a janela que
-- já foi enviada (se o "Sai às" mudou depois) e os clientes que saíram dela por
-- não confirmar.
create or replace function plt_privado.fn_aviso_rota(p_dia date, p_caminhao_id bigint, p_rota integer)
returns jsonb
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select jsonb_strip_nulls(jsonb_build_object(
           'sai_as', to_char(j.inicio, 'HH24:MI'),
           'sai_as_definido', rs.sai_as is not null,
           'janela_inicio', to_char(j.inicio, 'HH24:MI'),
           'janela_fim', to_char(j.fim, 'HH24:MI'),
           'situacao', c.situacao,
           'enviada', case when env.n > 0 then jsonb_build_object('em', env.em, 'inicio', to_char(env.inicio, 'HH24:MI'),
                                                                  'fim', to_char(env.fim, 'HH24:MI')) end,
           'removidos', case when c.situacao <> 'desligada' then (
             select jsonb_agg(jsonb_build_object('numeros', r.numeros, 'cliente_nome', r.cliente_nome,
                                                 'respondido_em', r.removido_da_rota_em, 'conversa_id', r.conversa_id)
                              order by r.removido_da_rota_em)
               from public.plt_avisos_entrega r
              where r.dia_entrega = p_dia and r.caminhao_id = p_caminhao_id and r.rota = p_rota
                and r.removido_da_rota_em is not null and r.modo <> 'amostra') end))
    from (select 1) um
    left join public.plt_avisos_entrega_config c on c.id = 1
    left join public.plt_rotas_saida rs
           on rs.data_entrega = p_dia and rs.caminhao_id = p_caminhao_id and rs.rota = p_rota
   cross join lateral plt_privado.fn_aviso_janela(p_rota, rs.sai_as) j
   cross join lateral (
     select count(*) as n, min(e.enviado_em) as em, min(e.janela_inicio) as inicio, max(e.janela_fim) as fim
       from public.plt_avisos_entrega e
      where e.dia_entrega = p_dia and e.caminhao_id = p_caminhao_id and e.rota = p_rota
        and e.situacao = 'enviado' and e.modo <> 'amostra') env;
$$;
revoke all on function plt_privado.fn_aviso_rota(date, bigint, integer) from public, anon, authenticated;

-- plt_fn_programadas (recriada da vigente — 20261118110000_plt_entregue_em_parte_nas_telas.sql):
-- + nao_avisar, + aviso (o selo do pedido), + rota_aviso (o "Sai às", a janela e os removidos)
drop function if exists public.plt_fn_programadas(boolean, date, bigint, integer, integer, text);
CREATE FUNCTION public.plt_fn_programadas(p_entregues boolean DEFAULT false, p_data date DEFAULT NULL::date, p_caminhao_id bigint DEFAULT NULL::bigint, p_limite integer DEFAULT 50, p_deslocamento integer DEFAULT 0, p_busca text DEFAULT NULL::text)
 RETURNS TABLE(card_id bigint, pedido_id bigint, numero integer, cliente_nome text, endereco text, numero_endereco text, complemento text, bairro text, cidade text, uf text, geo_chave text, latitude double precision, longitude double precision, geo_resolvido boolean, endereco_geocodificavel text, geo_consultado_em timestamp with time zone, cep text, geo_manual boolean, geo_aproximado text, total_unidades integer, itens jsonb, data_prevista date, programacao_data date, caminhao_id bigint, caminhao_nome text, caminhao_placa text, rota integer, ordem integer, entregue_em timestamp with time zone, detalhe text, equipe text[], estado text, unidades_prontas integer, unidades_liberadas integer, contagem_total bigint, entregue_em_parte jsonb, nao_avisar boolean, aviso jsonb, rota_aviso jsonb)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
  with base as (
    select pc.id                         as card_id,
           p.id                          as pedido_id,
           p.numero,
           coalesce(c.nome, '')          as cliente_nome,
           ee.endereco,
           ee.numero                      as numero_endereco,
           ee.complemento,
           ee.bairro,
           ee.cidade,
           ee.uf,
           ee.cep,
           plt_privado.fn_endereco_geocodificavel(
             ee.endereco, ee.numero, ee.bairro, ee.cidade, ee.uf, ee.cep) as endereco_geocodificavel,
           coalesce(i.total_unidades, 0) as total_unidades,
           coalesce(i.itens, '[]'::jsonb) as itens,
           plt_privado.fn_data_entrega(p.id, p.data_prevista) as data_prevista,
           pr.data_entrega               as programacao_data,
           cam.id                        as caminhao_id,
           cam.nome                      as caminhao_nome,
           cam.placa                     as caminhao_placa,
           pr.rota::int                  as rota,
           pr.ordem,
           -- SESSAO-47: o dia REAL da entrega (a projeção do card)
           pc.entrega_em                 as entregue_em,
           pr.detalhe,
           eq.nomes                      as equipe,
           pp.estado,
           pp.unidades_prontas,
           pp.unidades_liberadas,
           -- SESSAO-53: a marca da entrega parcial (a conta só é feita para quem tem)
           pc.parcial_evento_id,
           -- SESSAO-80: o "Não avisar" do pedido
           pr.nao_avisar
      from public.plt_programacoes pr
      join public.plt_cards pc on pc.id = pr.card_id
      join public.pedidos p on p.id = pc.pedido_id
      left join public.clientes c on c.id = p.cliente_id
      left join plt_privado.vw_endereco_entrega ee on ee.pedido_id = p.id
      left join public.plt_caminhoes cam on cam.id = pr.caminhao_id
      left join plt_privado.vw_pedido_prontidao pp on pp.card_id = pc.id
      left join lateral (
        select coalesce(sum(v.unidades), 0)::int as total_unidades,
               jsonb_agg(jsonb_build_object('descricao', coalesce(nullif(btrim(v.descricao), ''), 'Item sem descrição'),
                                            'quantidade', v.unidades) order by v.seq)
                 filter (where not v.eh_frete and v.unidades > 0) as itens
          from plt_privado.vw_itens_producao v where v.pedido_id = p.id
      ) i on true
      -- SESSAO-37 (pedido do dono, 19/10): a equipe da rota aparece no card
      left join lateral (
        select array_agg(u.nome order by u.nome) as nomes
          from public.plt_programacao_equipes pe
          join public.plt_usuarios u on u.id = pe.usuario_id
         where pe.data_entrega = pr.data_entrega
           and pe.caminhao_id = pr.caminhao_id
           and pe.rota = pr.rota
      ) eq on true
     where pc.tipo = 'pedido'
       -- SESSAO-38: o card que saiu com a entrega (pedido nunca lançado) ainda
       -- conta no histórico das entregues
       and (pc.arquivado_em is null
            or (coalesce(p_entregues, false) and pc.entrega_evento_id is not null))
       and (p_data is null or pr.data_entrega = p_data)
       and (p_caminhao_id is null or pr.caminhao_id = p_caminhao_id)
       -- SESSAO-47: entregue = tem entrega vigente (a projeção do card)
       and (case when coalesce(p_entregues, false) then pc.entrega_evento_id is not null
                 else pc.entrega_evento_id is null end)
  ),
  -- SESSAO-41 · D-199: a busca (como nos quadros — nº do pedido que começa com,
  -- ou o nome que contém, sem acento) acha a ROTA: o pedido que bate (cliente,
  -- endereço, bairro, cidade, móvel) ou a parada avulsa dela (título, endereço,
  -- observação) — e a rota aparece INTEIRA (mapa e ordem não se quebram).
  f as (select * from plt_privado.fn_filtro_do_quadro(p_busca)),
  rotas_que_batem as (
    select b.programacao_data, b.caminhao_id, b.rota
      from base b, f
     where f.ativo
       and ((f.numero is not null and b.numero::text like f.numero || '%')
            or (f.nome is not null
                and plt_privado.fn_nome_comparavel(concat_ws('|',
                      b.cliente_nome, b.endereco, b.bairro, b.cidade,
                      (select string_agg(x.item->>'descricao', '|')
                         from jsonb_array_elements(b.itens) as x(item))))
                    like '%' || f.nome || '%'))
    union
    select pa.data_entrega, pa.caminhao_id, pa.rota::int
      from public.plt_paradas_avulsas pa, f
     where f.nome is not null
       and pa.removida_em is null
       and (p_data is null or pa.data_entrega = p_data)
       and (p_caminhao_id is null or pa.caminhao_id = p_caminhao_id)
       and plt_privado.fn_nome_comparavel(concat_ws('|', pa.titulo, pa.endereco, pa.observacao))
           like '%' || f.nome || '%'
  )
  select b.card_id, b.pedido_id, b.numero, b.cliente_nome,
         b.endereco, b.numero_endereco, b.complemento, b.bairro, b.cidade, b.uf,
         case when b.endereco_geocodificavel is null then null
              else md5(lower(b.endereco_geocodificavel)) end as geo_chave,
         g.latitude, g.longitude, g.resolvido as geo_resolvido,
         b.endereco_geocodificavel, g.consultado_em as geo_consultado_em,
         -- SESSAO-45: o CEP vai junto ao Google Maps (a navegação é SEMPRE pelo endereço);
         -- o ponto marcado à mão e o ponto APROXIMADO (pelo CEP, bairro ou cidade) aparecem no cartão
         b.cep, coalesce(g.fonte = 'manual', false) as geo_manual,
         case when left(g.fonte, 6) = 'aprox_' then substr(g.fonte, 7) end as geo_aproximado,
         b.total_unidades, b.itens, b.data_prevista,
         b.programacao_data, b.caminhao_id, b.caminhao_nome, b.caminhao_placa,
         b.rota, b.ordem, b.entregue_em, b.detalhe,
         coalesce(b.equipe, '{}'::text[]) as equipe,
         b.estado, b.unidades_prontas, b.unidades_liberadas,
         count(*) over () as contagem_total,
         -- SESSAO-53: "Entregue em parte (N de M)" e quantos seguem na fábrica (nulo = não há).
         -- Subconsulta na lista de saída: o banco só a calcula para as linhas que SAEM (depois
         -- da ordem e do limite), e só para o pedido que tem entrega parcial.
         case when b.parcial_evento_id is not null
              then (select ep.selo from plt_privado.vw_entregue_em_parte ep where ep.card_id = b.card_id) end as entregue_em_parte,
         -- SESSAO-80: o "Não avisar", o selo da mensagem da véspera e a rota (o "Sai às",
         -- a janela, os removidos) — só para as linhas que SAEM, pelos índices novos
         b.nao_avisar,
         case when not coalesce(p_entregues, false)
              then plt_privado.fn_aviso_selo(b.card_id, b.programacao_data, b.nao_avisar) end as aviso,
         case when not coalesce(p_entregues, false)
              then plt_privado.fn_aviso_rota(b.programacao_data, b.caminhao_id, b.rota) end as rota_aviso
    from base b
    left join public.plt_geocache g
           on b.endereco_geocodificavel is not null
          and g.chave = md5(lower(b.endereco_geocodificavel))
   where plt_privado.fn_pode_ver_expedicao()
     and (not (select f.ativo from f)
          or (b.programacao_data, b.caminhao_id, b.rota) in (select * from rotas_que_batem))
   order by case when coalesce(p_entregues, false) then null else b.programacao_data end asc,
            case when coalesce(p_entregues, false) then b.programacao_data end desc,
            b.caminhao_nome, b.caminhao_id, b.rota, b.ordem nulls last, b.numero
   limit least(greatest(coalesce(p_limite, 50), 1), 200)
  offset greatest(coalesce(p_deslocamento, 0), 0);
$function$;

comment on function public.plt_fn_programadas(boolean, date, bigint, integer, integer, text) is
  'As programações (D-111), paginadas: as não entregues (dia mais perto primeiro) ou, com p_entregues, o histórico; por dia, caminhão e rota (D-128), com a equipe, o estado do pedido (D-156), o CEP e o ponto (D-221), o dia real da entrega (SESSAO-47) e a busca que acha a rota inteira (D-199). SESSAO-53: + entregue_em_parte (jsonb; nulo = não há). SESSAO-80: + nao_avisar, aviso (o selo da mensagem da véspera) e rota_aviso (o "Sai às", a janela e os clientes removidos por não confirmar).';
revoke all on function public.plt_fn_programadas(boolean, date, bigint, integer, integer, text) from public, anon;
grant execute on function public.plt_fn_programadas(boolean, date, bigint, integer, integer, text) to authenticated, service_role;

-- ----------------------------------------------------------------------------
-- 12 · A lista "Programar" (recriada da vigente — 20261210110000_plt_programacao_sem_retirada.sql):
--      + a chave aviso_cliente
-- ----------------------------------------------------------------------------
create or replace function public.plt_fn_programacao_candidatos(
  p_busca text default null,
  p_estado text default null,
  p_cidade text default null,
  p_bairro text default null,
  p_previsao text default null,
  p_ordem text default null,
  p_limite integer default 200
)
returns jsonb
language sql
stable
security definer
set search_path to 'public', 'pg_temp'
as $function$
  with base as (
    -- o MESMO conjunto de plt_fn_programacao(…, p_so_sem_programacao => true)
    select v.card_id,
           v.pedido_id,
           v.numero,
           coalesce(c.nome, '')         as cliente_nome,
           ee.endereco,
           ee.numero                     as numero_endereco,
           ee.complemento,
           ee.bairro,
           ee.cidade,
           ee.uf,
           ee.cep,
           plt_privado.fn_endereco_geocodificavel(
             ee.endereco, ee.numero, ee.bairro, ee.cidade, ee.uf, ee.cep) as endereco_geocodificavel,
           v.total_unidades,
           coalesce(i.itens, '[]'::jsonb) as itens,
           i.descricoes,
           v.data_prevista,
           p.data_pedido,
           v.lancado_rotas_em            as lancado_em,
           v.estado,
           v.unidades_prontas,
           v.unidades_liberadas,
           -- SESSAO-79: o transportador do Tiny (o selo quando não é entrega própria)
           -- e quando a última peça ficou pronta (o selo "Pronto há N dias")
           plt_privado.fn_transporte_selo(p.raw ->> 'nome_transportador') as transporte,
           v.ultima_pronta_em,
           -- as chaves dos filtros e da ordem (sem acento, minúscula)
           plt_privado.fn_nome_comparavel(ee.cidade) as cidade_chave,
           plt_privado.fn_nome_comparavel(ee.bairro) as bairro_chave,
           lower(translate(coalesce(c.nome, ''),
                           'ÁÀÂÃÄÅáàâãäåÉÈÊËéèêëÍÌÎÏíìîïÓÒÔÕÖóòôõöÚÙÛÜúùûüÇçÑñ',
                           'AAAAAAaaaaaaEEEEeeeeIIIIiiiiOOOOOoooooUUUUuuuuCcNn')) as cliente_ordem
      from plt_privado.vw_pedidos_para_rota v
      join public.pedidos p on p.id = v.pedido_id
      left join public.clientes c on c.id = v.cliente_id
      left join plt_privado.vw_endereco_entrega ee on ee.pedido_id = v.pedido_id
      left join lateral (
        -- D-63: frete não conta nem aparece; os móveis com a quantidade.
        select jsonb_agg(jsonb_build_object('descricao', coalesce(nullif(btrim(it.descricao), ''), 'Item sem descrição'),
                                            'quantidade', it.unidades) order by it.seq)
                 filter (where not it.eh_frete and it.unidades > 0) as itens,
               string_agg(it.descricao, '|') filter (where not it.eh_frete and it.unidades > 0) as descricoes
          from plt_privado.vw_itens_producao it where it.pedido_id = v.pedido_id
      ) i on true
     where v.programacao_data is null
       -- SESSAO-79 (frente 1): o pedido que o cliente RETIRA não espera caminhão —
       -- fora desta lista, das contagens, das cidades e dos bairros (a regra única:
       -- fn_eh_retirada, lida do pedido a cada chamada — trocou no Tiny, entra/sai)
       and not plt_privado.fn_eh_retirada(p.raw ->> 'nome_transportador')
       and plt_privado.fn_pode_ver_expedicao()
  ),
  -- o dia de hoje na fábrica (Natal, sem horário de verão); a semana é a do
  -- calendário da Programação: domingo a sábado
  dia as (
    select d.hoje,
           d.hoje - extract(dow from d.hoje)::int as domingo
      from (select (now() at time zone 'America/Fortaleza')::date as hoje) d
  ),
  -- o texto da busca como nos quadros (SESSAO-40): só dígitos (ou "pedido N",
  -- "#N") = o número que começa com; senão o nome que contém, sem acento
  f as (select * from plt_privado.fn_filtro_do_quadro(p_busca)),
  filtro as (
    select nullif(plt_privado.fn_nome_comparavel(p_cidade), '') as cidade,
           nullif(plt_privado.fn_nome_comparavel(p_bairro), '') as bairro
  ),
  filtrados as (
    select b.*
      from base b, dia, f, filtro fl
     where (p_estado is null or b.estado = p_estado)
       and (fl.cidade is null or b.cidade_chave = fl.cidade)
       and (fl.bairro is null or b.bairro_chave = fl.bairro)
       and (case p_previsao
              when 'atrasados' then b.data_prevista < dia.hoje
              when 'hoje'      then b.data_prevista = dia.hoje
              when 'semana'    then b.data_prevista between dia.domingo and dia.domingo + 6
              when 'quinze'    then b.data_prevista between dia.hoje and dia.hoje + 14
              when 'sem'       then b.data_prevista is null
              else true
            end)
       and (not f.ativo
            or (f.numero is not null and b.numero::text like f.numero || '%')
            or (f.nome is not null
                and plt_privado.fn_nome_comparavel(
                      concat_ws('|', b.cliente_nome, b.endereco, b.bairro, b.cidade, b.descricoes))
                    like '%' || f.nome || '%'))
  ),
  pagina as (
    select x.*, row_number() over (order by
             -- cliente de A a Z / de Z a A (o pedido sem cliente vai para o fim)
             case when p_ordem in ('cliente_az', 'cliente_za') then x.cliente_ordem = '' end,
             case when p_ordem = 'cliente_az' then x.cliente_ordem end asc,
             case when p_ordem = 'cliente_za' then x.cliente_ordem end desc,
             -- mais peças primeiro
             case when p_ordem = 'pecas' then x.total_unidades end desc,
             -- pela data do pedido (sem data, no fim)
             case when p_ordem = 'mais_novo' then x.data_pedido end desc nulls last,
             case when p_ordem = 'mais_novo' then x.numero end desc,
             case when p_ordem = 'mais_antigo' then x.data_pedido end asc nulls last,
             case when p_ordem = 'numero' then x.numero end asc,
             -- o de sempre (e o desempate): o dia de entrega mais perto
             x.data_prevista asc nulls last,
             x.numero) as posicao
      from filtrados x
     order by posicao
     limit least(greatest(coalesce(p_limite, 200), 1), 200)
  )
  select jsonb_build_object(
    'itens', coalesce((
      select jsonb_agg(jsonb_build_object(
               'card_id', pg.card_id,
               'pedido_id', pg.pedido_id,
               'numero', pg.numero,
               'cliente_nome', pg.cliente_nome,
               'endereco', pg.endereco,
               'numero_endereco', pg.numero_endereco,
               'complemento', pg.complemento,
               'bairro', pg.bairro,
               'cidade', pg.cidade,
               'uf', pg.uf,
               'endereco_geocodificavel', pg.endereco_geocodificavel,
               'geo_chave', case when pg.endereco_geocodificavel is null then null
                                 else md5(lower(pg.endereco_geocodificavel)) end,
               'latitude', g.latitude,
               'longitude', g.longitude,
               'geo_resolvido', g.resolvido,
               'geo_consultado_em', g.consultado_em,
               -- ajuste 24/11: o CEP, o ponto marcado à mão e o ponto aproximado
               -- (pelo bairro ou pela cidade) — a mesma regra de "Já programadas"
               'cep', pg.cep,
               'geo_manual', coalesce(g.fonte = 'manual', false),
               'geo_aproximado', case when left(g.fonte, 6) = 'aprox_' then substr(g.fonte, 7) end,
               'total_unidades', pg.total_unidades,
               'itens', pg.itens,
               'data_prevista', pg.data_prevista,
               'data_pedido', pg.data_pedido,
               'lancado_em', pg.lancado_em,
               'programacao_data', null,
               'caminhao_id', null,
               'caminhao_nome', null,
               'ordem', null,
               'estado', pg.estado,
               'unidades_prontas', pg.unidades_prontas,
               'unidades_liberadas', pg.unidades_liberadas
             )
             -- SESSAO-50 (bloco C): o endereço alterado na plataforma — o selo do cartão,
             -- com o original do Tiny ao lado (a chave só nasce quando há — E-237)
             || case when pe.pedido_id is null then '{}'::jsonb
                     else jsonb_build_object('endereco_plataforma', jsonb_build_object(
                            'original', pe.tiny_original, 'tiny_confirmado_em', pe.tiny_confirmado_em)) end
             -- SESSAO-53: o pedido entregue em parte — "Entregue em parte (N de M)" e quantos seguem na
             -- fábrica (a chave só nasce quando há — E-237)
             || case when ep.card_id is null then '{}'::jsonb
                     else jsonb_build_object('entregue_em_parte', ep.selo) end
             -- SESSAO-79: o transporte que não é entrega própria (a chave só nasce quando há — E-237)
             || case when pg.transporte is null then '{}'::jsonb
                     else jsonb_build_object('transporte', pg.transporte) end
             -- SESSAO-79: "Pronto há N dias" (só o pronto; os dias contam pelo calendário de Natal)
             || case when pg.estado = 'pronto' and pg.ultima_pronta_em is not null
                     then jsonb_build_object('pronto_ha_dias',
                            (now() at time zone 'America/Fortaleza')::date
                            - (pg.ultima_pronta_em at time zone 'America/Fortaleza')::date)
                     else '{}'::jsonb end
             -- SESSAO-79 (frente 3): a última volta de rota ("Não entregue em …"), enquanto
             -- o pedido está fora da rota e não foi entregue (é o que esta lista é)
             || case when ne.id is null then '{}'::jsonb
                     else jsonb_build_object('nao_entregue', jsonb_strip_nulls(jsonb_build_object(
                            'dia', coalesce((ne.dados ->> 'data_entrega')::date,
                                            (ne.ocorrido_em at time zone 'America/Fortaleza')::date),
                            'motivo', coalesce(ne.dados ->> 'motivo', ne.observacao),
                            'observacao', coalesce(
                              nullif(btrim(ne.dados ->> 'observacao'), ''),
                              case when ne.dados ->> 'motivo' is not null
                                    and ne.observacao like (ne.dados ->> 'motivo') || ' — %'
                                   then nullif(btrim(substr(ne.observacao, length(ne.dados ->> 'motivo') + 4)), '') end),
                            'combinado', (ne.dados ->> 'data_combinada')::date))) end
             -- SESSAO-80: o cliente que saiu da rota por não confirmar a mensagem da véspera — até ser
             -- programado de novo ou entregue (a chave só nasce quando há — E-237)
             || coalesce((select jsonb_build_object('aviso_cliente', jsonb_strip_nulls(jsonb_build_object(
                                   'dia', a.dia_entrega, 'respondido_em', a.removido_da_rota_em,
                                   'conversa_id', a.conversa_id)))
                            from public.plt_avisos_entrega a
                           where a.card_ids @> array[pg.card_id] and a.removido_da_rota_em is not null
                             and a.reprogramado_em is null and a.modo <> 'amostra'
                           order by a.removido_da_rota_em desc limit 1), '{}'::jsonb)
             order by pg.posicao)
        from pagina pg
        left join public.plt_geocache g
               on pg.endereco_geocodificavel is not null
              and g.chave = md5(lower(pg.endereco_geocodificavel))
        -- SESSAO-50 (bloco C): só as linhas da página (até 200), pela chave
        left join public.plt_pedido_enderecos pe on pe.pedido_id = pg.pedido_id
        -- SESSAO-53: a regra do selo, pela chave primária do card do pedido (só as linhas da página)
        left join plt_privado.vw_entregue_em_parte ep on ep.card_id = pg.card_id
        -- SESSAO-79: o último "não entregue" do pedido (índice parcial por card — só as linhas da página)
        left join lateral (
          select e.id, e.dados, e.observacao, e.ocorrido_em
            from public.plt_eventos e
           where e.card_id = pg.card_id and e.tipo = 'entrega_nao_realizada'
           order by e.ocorrido_em desc, e.id desc
           limit 1
        ) ne on true
    ), '[]'::jsonb),
    'total', (select count(*) from filtrados),
    'total_geral', (select count(*) from base),
    -- quantos há de cada (sobre TODOS os sem programação — as opções não somem)
    'contagens', (
      select jsonb_build_object(
               'pronto',      count(*) filter (where b.estado = 'pronto'),
               'em_producao', count(*) filter (where b.estado = 'em_producao'),
               'no_pcp',      count(*) filter (where b.estado = 'no_pcp'),
               'atrasados',   count(*) filter (where b.data_prevista < dia.hoje),
               'hoje',        count(*) filter (where b.data_prevista = dia.hoje),
               'semana',      count(*) filter (where b.data_prevista between dia.domingo and dia.domingo + 6),
               'quinze',      count(*) filter (where b.data_prevista between dia.hoje and dia.hoje + 14),
               'sem',         count(*) filter (where b.data_prevista is null))
        from base b, dia
    ),
    -- as cidades dos pedidos (a grafia mais comum de cada uma)
    'cidades', coalesce((
      select jsonb_agg(jsonb_build_object('cidade', c.cidade, 'uf', c.uf, 'n', c.n)
                       order by c.n desc, c.cidade)
        from (select mode() within group (order by b.cidade) as cidade,
                     mode() within group (order by b.uf) as uf,
                     count(*) as n
                from base b
               where b.cidade_chave <> ''
               group by b.cidade_chave) c
    ), '[]'::jsonb),
    -- os bairros (da cidade escolhida, ou de todas — cada um com a sua cidade)
    'bairros', coalesce((
      select jsonb_agg(jsonb_build_object('bairro', x.bairro, 'cidade', x.cidade, 'n', x.n)
                       order by x.bairro_ordem, x.cidade)
        from (select mode() within group (order by b.bairro) as bairro,
                     mode() within group (order by b.cidade) as cidade,
                     min(b.bairro_chave) as bairro_ordem,
                     count(*) as n
                from base b, filtro fl
               where b.bairro_chave <> ''
                 and (fl.cidade is null or b.cidade_chave = fl.cidade)
               group by b.cidade_chave, b.bairro_chave
               order by min(b.bairro_chave)
               limit 300) x
    ), '[]'::jsonb)
  );
$function$;

comment on function public.plt_fn_programacao_candidatos(text, text, text, text, text, text, integer) is
  'SESSAO-41 (D-199) · 50 · 53 · 79 · 80: a aba "Programar" — os pedidos vivos sem programação, filtrados e ordenados no servidor, com as contagens, cidades e bairros. SESSAO-79: sem a retirada (fn_eh_retirada) e com os selos transporte, pronto_ha_dias e nao_entregue. SESSAO-80: + aviso_cliente (saiu da rota por não confirmar a mensagem da véspera). As chaves só nascem quando há.';
