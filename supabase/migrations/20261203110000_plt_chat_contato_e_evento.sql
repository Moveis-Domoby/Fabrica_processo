-- ============================================================================
-- SESSAO-70 · Chat 2.0 — Contato e Evento no botão do clipe (o dono, 03/12/2026
-- 02:56: "Veja o botão de clip do WhatsApp, vamos colocar o botão de contato e
-- evento lá também.")
--
-- A 15ª atualização do chat novo (a 14ª é a 20261203100000, da SESSAO-69 —
-- só a permissão da leitura das figurinhas). Cada função recriada parte da
-- versão VIVA (anotada em cada bloco) e muda só o que está marcado
-- "SESSAO-70". NÃO grava, NÃO muda e NÃO apaga dado que já existe: regras
-- (check), funções e permissões. Nenhuma tabela nova, nenhuma coluna nova.
--
--   1 · Dois tipos novos de mensagem: `contato` e `evento`.
--       contato da plataforma → texto '' · dados {usuario_id} (o nome, a foto e
--         o setor saem do cadastro na MESMA leitura da página — nada guardado
--         duas vezes; a pessoa tem de estar ativa ao enviar).
--       contato de fora → texto = o nome (≤ 80; entra na busca sem índice
--         novo) · dados {telefone?, email?, empresa?} (pelo menos telefone ou
--         e-mail; telefone só com números, com o código do país).
--       evento → texto = o nome (≤ 80) · dados {inicio, fim?, dia_inteiro,
--         local? | link? (só https://), descricao? (≤ 1.000), cancelado?}.
--         Horas em ISO com fuso (timestamptz); a tela mostra Brasília.
--       Nenhum dos dois deixa passar marcação de página (< >).
--   2 · As respostas do evento (Vou · Talvez · Não vou) moram na tabela dos
--       votos (plt_chat_votos: opção 0, 1 ou 2; uma por pessoa) — nenhuma
--       tabela nova (D-47); o resultado é o mesmo da enquete e vai ao vivo no
--       mesmo evento "voto" (a tela não relê nada).
--   3 · Portas novas: responder ao evento, editar o evento e cancelar o
--       evento (quem criou e os administradores do grupo). Depois do horário,
--       e no cancelado, as respostas congelam.
--   4 · A prévia (lista, sinal ao vivo, aviso com o sistema fechado) sabe
--       dizer "Contato" (com o nome) e "Evento" (com o nome / cancelado).
--
-- O lembrete automático pelo sistema fica FORA: não há agendador que sirva
-- sem rodar algo novo a cada minuto; o "Adicionar à agenda" (.ics) cobre.
--
-- Idempotente: roda duas vezes sem erro.
-- ============================================================================
set local lock_timeout = '5s';

-- ============================================================================
-- 1 · AS REGRAS DA TABELA (exceção autorizada pelo orquestrador: o tipo no check)
-- ============================================================================

-- Os tipos (vigente: 20261201100500) + contato e evento. `not valid` + validate (E-19).
alter table public.plt_chat_mensagens drop constraint if exists plt_chat_mensagens_tipo_ck;
alter table public.plt_chat_mensagens add constraint plt_chat_mensagens_tipo_ck check (
  tipo in ('texto', 'aniversario', 'mencao', 'sistema', 'anexo', 'audio', 'figurinha', 'enquete', 'chamada',
           'contato', 'evento')
) not valid;
alter table public.plt_chat_mensagens validate constraint plt_chat_mensagens_tipo_ck;

-- Quem assina (vigente: 20261201100500): os dois novos sempre têm autor.
alter table public.plt_chat_mensagens drop constraint if exists plt_chat_mensagens_autor_ck;
alter table public.plt_chat_mensagens add constraint plt_chat_mensagens_autor_ck check (
  (tipo = 'texto' and autor_id is not null and sobre_usuario_id is null)
  or (tipo = 'aniversario' and autor_id is null and sobre_usuario_id is not null)
  or (tipo = 'mencao' and autor_id is not null and card_id is not null)
  or (tipo = 'sistema' and sobre_usuario_id is null)
  or (tipo in ('anexo', 'audio', 'figurinha', 'enquete', 'chamada', 'contato', 'evento')
      and autor_id is not null and sobre_usuario_id is null)
) not valid;
alter table public.plt_chat_mensagens validate constraint plt_chat_mensagens_autor_ck;

-- O texto (vigente: 20261202100000): o contato da plataforma não leva texto.
alter table public.plt_chat_mensagens drop constraint if exists plt_chat_mensagens_texto_ck;
alter table public.plt_chat_mensagens add constraint plt_chat_mensagens_texto_ck check (
  char_length(texto) <= 2000
  and (char_length(texto) >= 1 or tipo in ('anexo', 'audio', 'figurinha', 'chamada', 'contato')
       or apagada_em is not null)
) not valid;
alter table public.plt_chat_mensagens validate constraint plt_chat_mensagens_texto_ck;

-- SESSAO-70: o nome do evento (1 a 80) e o do contato (o da plataforma sem
-- texto; o de fora com o nome, até 80). A apagada fica sem nada.
alter table public.plt_chat_mensagens drop constraint if exists plt_chat_mensagens_contato_evento_ck;
alter table public.plt_chat_mensagens add constraint plt_chat_mensagens_contato_evento_ck check (
  apagada_em is not null
  or tipo not in ('contato', 'evento')
  or (tipo = 'evento' and char_length(btrim(texto)) between 1 and 80)
  or (tipo = 'contato' and char_length(texto) <= 80
      and coalesce(dados ? 'usuario_id', false) = (texto = ''))
) not valid;
alter table public.plt_chat_mensagens validate constraint plt_chat_mensagens_contato_evento_ck;

-- ============================================================================
-- 2 · OS VALIDADORES (o contrato da fundação: um por tipo, chamado pela despachante)
-- ============================================================================

-- Texto livre que a tela mostra: nada de marcação de página (a tela já
-- escapa; o banco não guarda nem a tentativa).
create or replace function plt_privado.fn_chat_sem_marcacao(p_texto text)
returns boolean
language sql
immutable
parallel safe
as $$
  select p_texto is null or p_texto !~ '<\s*[a-zA-Z!/?]';
$$;

-- contato: {"usuario_id": "…"} (da plataforma) ou {"telefone"?, "email"?, "empresa"?} (de fora)
create or replace function plt_privado.fn_chat_validar_contato(p_dados jsonb)
returns void
language plpgsql
stable
set search_path = public, pg_temp
as $$
declare
  v_chave text;
  v_tel   text;
  v_email text;
  v_emp   text;
begin
  if p_dados is null then
    raise exception 'O contato veio sem os dados.' using errcode = 'check_violation';
  end if;

  if p_dados ? 'usuario_id' then
    for v_chave in select jsonb_object_keys(p_dados) loop
      if v_chave <> 'usuario_id' then
        raise exception 'O contato da plataforma leva só a pessoa (o nome e a foto vêm do cadastro).'
          using errcode = 'check_violation';
      end if;
    end loop;
    if jsonb_typeof(p_dados -> 'usuario_id') <> 'string'
       or (p_dados ->> 'usuario_id') !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      raise exception 'Contato de uma pessoa que o chat não reconhece.' using errcode = 'check_violation';
    end if;
    if not exists (select 1 from public.plt_usuarios u
                    where u.id = (p_dados ->> 'usuario_id')::uuid and u.ativo and not u.conta_tablet) then
      raise exception 'Essa pessoa não está ativa na plataforma.' using errcode = 'check_violation';
    end if;
    return;
  end if;

  for v_chave in select jsonb_object_keys(p_dados) loop
    if v_chave not in ('telefone', 'email', 'empresa') then
      raise exception 'O contato veio num formato que o chat não aceita.' using errcode = 'check_violation';
    end if;
  end loop;
  if exists (select 1 from jsonb_each(p_dados) e where jsonb_typeof(e.value) <> 'string') then
    raise exception 'O contato veio num formato que o chat não aceita.' using errcode = 'check_violation';
  end if;
  v_tel := p_dados ->> 'telefone';
  v_email := p_dados ->> 'email';
  v_emp := p_dados ->> 'empresa';
  if v_tel is null and v_email is null then
    raise exception 'Informe o telefone ou o e-mail do contato.' using errcode = 'check_violation';
  end if;
  -- guardado só com números, com o código do país (55 no Brasil) — como o wa.me pede
  if v_tel is not null and v_tel !~ '^[1-9][0-9]{7,14}$' then
    raise exception 'Telefone inválido: só números, com o DDD (e o código do país, se for de fora).'
      using errcode = 'check_violation';
  end if;
  if v_email is not null and (char_length(v_email) > 254
       or v_email !~ '^[^@\s<>"]{1,64}@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$') then
    raise exception 'E-mail inválido.' using errcode = 'check_violation';
  end if;
  if v_emp is not null and (char_length(btrim(v_emp)) not between 1 and 80
       or char_length(v_emp) > 80 or not plt_privado.fn_chat_sem_marcacao(v_emp)) then
    raise exception 'A empresa tem de 1 a 80 caracteres, sem marcação de página.' using errcode = 'check_violation';
  end if;
end;
$$;

-- evento: {"inicio": ISO, "fim"?: ISO, "dia_inteiro": bool, "local"? | "link"?,
-- "descricao"?, "cancelado"?: true}. As horas vêm com o fuso (a tela manda Brasília).
create or replace function plt_privado.fn_chat_validar_evento(p_dados jsonb)
returns void
language plpgsql
stable
set search_path = public, pg_temp
as $$
declare
  v_chave text;
  v_ini   timestamptz;
  v_fim   timestamptz;
  c_iso   constant text := '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}(:[0-9]{2}(\.[0-9]{1,6})?)?(Z|[+-][0-9]{2}:[0-9]{2})$';
begin
  if p_dados is null then
    raise exception 'O evento veio sem os dados.' using errcode = 'check_violation';
  end if;
  for v_chave in select jsonb_object_keys(p_dados) loop
    if v_chave not in ('inicio', 'fim', 'dia_inteiro', 'local', 'link', 'descricao', 'cancelado') then
      raise exception 'O evento veio num formato que o chat não aceita.' using errcode = 'check_violation';
    end if;
  end loop;
  if jsonb_typeof(p_dados -> 'dia_inteiro') is distinct from 'boolean' then
    raise exception 'Diga se o evento é o dia inteiro.' using errcode = 'check_violation';
  end if;
  if jsonb_typeof(p_dados -> 'inicio') is distinct from 'string' or (p_dados ->> 'inicio') !~ c_iso then
    raise exception 'Diga quando o evento começa.' using errcode = 'check_violation';
  end if;
  if p_dados ? 'fim' and (jsonb_typeof(p_dados -> 'fim') <> 'string' or (p_dados ->> 'fim') !~ c_iso) then
    raise exception 'O fim do evento veio num formato que o chat não aceita.' using errcode = 'check_violation';
  end if;
  begin
    v_ini := (p_dados ->> 'inicio')::timestamptz;
    v_fim := (p_dados ->> 'fim')::timestamptz;
  exception when others then
    raise exception 'A data do evento não existe no calendário.' using errcode = 'check_violation';
  end;
  if v_ini < '2020-01-01T00:00:00Z'::timestamptz or v_ini > '2100-01-01T00:00:00Z'::timestamptz then
    raise exception 'A data do evento está fora do calendário aceito.' using errcode = 'check_violation';
  end if;
  if v_fim is not null and v_fim <= v_ini then
    raise exception 'O fim do evento tem de ser depois do começo.' using errcode = 'check_violation';
  end if;
  if v_fim is not null and v_fim - v_ini > interval '366 days' then
    raise exception 'O evento pode durar até um ano.' using errcode = 'check_violation';
  end if;
  if p_dados ? 'local' and p_dados ? 'link' then
    raise exception 'Escolha um local OU um link.' using errcode = 'check_violation';
  end if;
  if p_dados ? 'local' and (jsonb_typeof(p_dados -> 'local') <> 'string'
       or char_length(btrim(p_dados ->> 'local')) not between 1 and 120
       or char_length(p_dados ->> 'local') > 120
       or not plt_privado.fn_chat_sem_marcacao(p_dados ->> 'local')) then
    raise exception 'O local tem de 1 a 120 caracteres, sem marcação de página.' using errcode = 'check_violation';
  end if;
  if p_dados ? 'link' and (jsonb_typeof(p_dados -> 'link') <> 'string'
       or char_length(p_dados ->> 'link') > 500
       or (p_dados ->> 'link') !~ '^https://[^\s<>"'']+$') then
    raise exception 'O link do evento tem de começar com https://.' using errcode = 'check_violation';
  end if;
  if p_dados ? 'descricao' and (jsonb_typeof(p_dados -> 'descricao') <> 'string'
       or char_length(btrim(p_dados ->> 'descricao')) not between 1 and 1000
       or char_length(p_dados ->> 'descricao') > 1000
       or not plt_privado.fn_chat_sem_marcacao(p_dados ->> 'descricao')) then
    raise exception 'A descrição tem até 1.000 caracteres, sem marcação de página.' using errcode = 'check_violation';
  end if;
  if p_dados ? 'cancelado' and (p_dados -> 'cancelado') is distinct from 'true'::jsonb then
    raise exception 'O evento veio num formato que o chat não aceita.' using errcode = 'check_violation';
  end if;
end;
$$;

-- A DESPACHANTE (vigente: 20261201100500 — recriada por inteiro, só com os
-- dois ramos novos; exceção autorizada pelo orquestrador nesta sessão)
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
    -- SESSAO-70: contato e evento (exceção autorizada pelo orquestrador: os dois ramos)
    when 'contato'     then perform plt_privado.fn_chat_validar_contato(p_dados);
    when 'evento'      then perform plt_privado.fn_chat_validar_evento(p_dados);
    when 'aniversario', 'mencao' then
      if p_dados is not null then
        raise exception 'Esta mensagem não leva dados.' using errcode = 'check_violation';
      end if;
    else
      raise exception 'Tipo de mensagem desconhecido.' using errcode = 'check_violation';
  end case;
end;
$$;

-- ============================================================================
-- 3 · AJUDANTES DO EVENTO E DO CONTATO
-- ============================================================================

-- Quando o evento termina (depois disso: "Encerrado", as respostas congelam).
-- Com o fim: o fim. Sem o fim: o começo. Dia inteiro: a meia-noite (Brasília)
-- depois do último dia.
create or replace function plt_privado.fn_chat_evento_termina(p_dados jsonb)
returns timestamptz
language sql
stable
set search_path = public, pg_temp
as $$
  select case
    when coalesce((p_dados ->> 'dia_inteiro')::boolean, false)
      then ((((coalesce(p_dados ->> 'fim', p_dados ->> 'inicio'))::timestamptz
              at time zone 'America/Sao_Paulo')::date + 1)::timestamp at time zone 'America/Sao_Paulo')
    else coalesce((p_dados ->> 'fim')::timestamptz, (p_dados ->> 'inicio')::timestamptz)
  end;
$$;

-- O nome do evento: sem espaço nas pontas, de 1 a 80, sem marcação de página.
create or replace function plt_privado.fn_chat_evento_nome(p_texto text)
returns text
language plpgsql
immutable
set search_path = public, pg_temp
as $$
declare
  v text := btrim(coalesce(p_texto, ''));
begin
  if v = '' or char_length(v) > 80 then
    raise exception 'Dê um nome ao evento (até 80 caracteres).' using errcode = 'check_violation';
  end if;
  if not plt_privado.fn_chat_sem_marcacao(v) then
    raise exception 'O nome não pode ter marcação de página (< >).' using errcode = 'check_violation';
  end if;
  return v;
end;
$$;

-- O evento como texto legível (a versão de antes de cada edição, no histórico
-- que o admin lê — D-131: a história fica).
create or replace function plt_privado.fn_chat_evento_resumo(p_texto text, p_dados jsonb)
returns text
language sql
stable
set search_path = public, pg_temp
as $$
  select left(concat_ws(' · ',
    p_texto,
    case when coalesce((p_dados ->> 'dia_inteiro')::boolean, false)
         then to_char((p_dados ->> 'inicio')::timestamptz at time zone 'America/Sao_Paulo', 'DD/MM/YYYY') || ' (dia inteiro)'
         else to_char((p_dados ->> 'inicio')::timestamptz at time zone 'America/Sao_Paulo', 'DD/MM/YYYY HH24:MI') end,
    case when p_dados ? 'fim'
         then 'até ' || to_char((p_dados ->> 'fim')::timestamptz at time zone 'America/Sao_Paulo', 'DD/MM/YYYY HH24:MI') end,
    p_dados ->> 'local',
    p_dados ->> 'link',
    p_dados ->> 'descricao'), 2000);
$$;

-- Quem mexe no evento (editar, cancelar): quem criou e, no grupo e no canal,
-- quem administra.
create or replace function plt_privado.fn_chat_pode_mexer_evento(p_conversa_id bigint, p_autor uuid, p_eu uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select p_eu is not null and (
    p_autor = p_eu
    or exists (select 1 from public.plt_chat_conversas c
                where c.id = p_conversa_id and c.tipo <> 'particular'
                  and plt_privado.fn_chat_administra(c.id, p_eu)));
$$;

-- O cartão do contato da plataforma: o nome, a foto, o setor (ou o papel) e se
-- a pessoa ainda está ativa — lido do cadastro na mesma leitura da página.
create or replace function plt_privado.fn_chat_contato_cartao(p_usuario uuid)
returns jsonb
language sql
stable
set search_path = public, pg_temp
as $$
  select jsonb_build_object(
    'usuario_id', u.id,
    'nome', u.nome,
    'foto_caminho', u.foto_caminho,
    'ativo', u.ativo and not u.conta_tablet,
    'funcao', coalesce(
      (select string_agg(x.nome, ' · ') from (
         select s.nome from public.plt_usuario_setores us
           join public.plt_setores s on s.id = us.setor_id
          where us.usuario_id = u.id
          order by s.ordem, s.nome
          limit 2) x),
      case u.papel when 'admin' then 'Administração' when 'lider' then 'Liderança' end))
    from public.plt_usuarios u
   where u.id = p_usuario;
$$;

-- O que cada tipo novo leva a mais na mensagem: o evento, o resultado das
-- respostas (contagem [Vou, Talvez, Não vou], quantos responderam e a MINHA);
-- o contato da plataforma, o cartão. A página, o envio, o ao vivo e a edição
-- usam esta — um lugar só.
create or replace function plt_privado.fn_chat_extras_do_tipo(p_id bigint, p_tipo text, p_dados jsonb, p_eu uuid)
returns jsonb
language sql
stable
set search_path = public, pg_temp
as $$
  select case
    when p_dados is null then '{}'::jsonb
    when p_tipo = 'evento'
      then jsonb_build_object('enquete', plt_privado.fn_chat_resultado_enquete(p_id, 3, p_eu))
    when p_tipo = 'contato' and p_dados ? 'usuario_id'
      then jsonb_build_object('contato', plt_privado.fn_chat_contato_cartao((p_dados ->> 'usuario_id')::uuid))
    else '{}'::jsonb
  end;
$$;

-- A prévia (vigente: 20261201100500 — recriada por inteiro): + o contato
-- (o nome; o da plataforma sai do cadastro — por isso `stable`) e o evento
-- (cancelado). O nome do contato de fora e o do evento são o próprio texto.
create or replace function plt_privado.fn_chat_previa_dados(p_tipo text, p_dados jsonb)
returns jsonb
language sql
stable
parallel safe
set search_path = public, pg_temp
as $$
  select case
    when p_dados is null or p_tipo in ('texto', 'aniversario', 'mencao') then null
    -- SESSAO-70
    when p_tipo = 'contato' then
      case when p_dados ? 'usuario_id'
           then (select jsonb_build_object('nome', left(u.nome, 80)) from public.plt_usuarios u
                  where u.id = (p_dados ->> 'usuario_id')::uuid)
      end
    when p_tipo = 'evento' then
      case when p_dados ? 'cancelado' then '{"situacao": "cancelado"}'::jsonb end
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

-- ============================================================================
-- 4 · AS PORTAS DO EVENTO
-- ============================================================================

-- Responder (Vou = 0 · Talvez = 1 · Não vou = 2; nulo = tirar a resposta).
-- Uma resposta por pessoa; troca quando quiser, até o evento terminar ou ser
-- cancelado. Mora na tabela dos votos; vai ao vivo no evento "voto" (o mesmo
-- da enquete: a contagem nova, sem reler a conversa). Devolve o resultado.
create or replace function public.plt_fn_chat_responder_evento(p_mensagem_id bigint, p_resposta smallint)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu    uuid := plt_privado.fn_usuario_atual();
  v_msg   public.plt_chat_mensagens%rowtype;
  v_novas smallint[];
  v_antes smallint[];
  v_res   jsonb;
begin
  select * into v_msg from public.plt_chat_mensagens m where m.id = p_mensagem_id;
  if not found or v_eu is null or not plt_privado.fn_chat_participa(v_msg.conversa_id) then
    raise exception 'Evento não encontrado.' using errcode = 'no_data_found';
  end if;
  if v_msg.tipo <> 'evento' or v_msg.apagada_em is not null then
    raise exception 'Esta mensagem não é um evento.' using errcode = 'check_violation';
  end if;
  if v_msg.dados ? 'cancelado' then
    raise exception 'Este evento foi cancelado: as respostas não mudam mais.' using errcode = 'check_violation';
  end if;
  if plt_privado.fn_chat_evento_termina(v_msg.dados) <= now() then
    raise exception 'Este evento já terminou: as respostas não mudam mais.' using errcode = 'check_violation';
  end if;
  if p_resposta is not null and p_resposta not between 0 and 2 then
    raise exception 'Responda Vou, Talvez ou Não vou.' using errcode = 'check_violation';
  end if;
  v_novas := case when p_resposta is null then '{}'::smallint[] else array[p_resposta] end;

  -- uma resposta minha por vez neste evento (duas abas não se atropelam)
  perform pg_advisory_xact_lock(hashtextextended('plt_chat_voto:' || p_mensagem_id::text || ':' || v_eu::text, 0));
  select coalesce(array_agg(v.opcao order by v.opcao), '{}') into v_antes
    from public.plt_chat_votos v where v.mensagem_id = p_mensagem_id and v.usuario_id = v_eu;

  if v_antes is distinct from v_novas then
    delete from public.plt_chat_votos v
     where v.mensagem_id = p_mensagem_id and v.usuario_id = v_eu and not (v.opcao = any (v_novas));
    insert into public.plt_chat_votos (mensagem_id, usuario_id, opcao)
    select p_mensagem_id, v_eu, o from unnest(v_novas) o
    on conflict do nothing;
  end if;

  v_res := plt_privado.fn_chat_resultado_enquete(p_mensagem_id, 3, v_eu);
  if v_antes is distinct from v_novas then
    perform plt_privado.fn_chat_sinal_conversa(v_msg.conversa_id, 'voto',
      jsonb_build_object('conversa_id', v_msg.conversa_id, 'mensagem_id', p_mensagem_id,
                         'usuario_id', v_eu, 'opcoes', to_jsonb(v_novas),
                         'contagem', v_res -> 'contagem', 'votantes', v_res -> 'votantes'));
  end if;
  return v_res;
end;
$$;

-- Editar o evento (quem criou e os administradores do grupo): o cartão muda no
-- lugar para todos (o gatilho manda "mensagem_mudou" com o texto e os dados
-- novos) e ganha "editado"; a versão de antes fica no histórico (D-131).
-- As respostas continuam. Devolve a mensagem pronta (quem edita não relê).
create or replace function public.plt_fn_chat_editar_evento(p_mensagem_id bigint, p_nome text, p_dados jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu    uuid := plt_privado.fn_usuario_atual();
  v_msg   public.plt_chat_mensagens%rowtype;
  v_nome  text;
  v_marca text;
begin
  select * into v_msg from public.plt_chat_mensagens m where m.id = p_mensagem_id for update;
  if not found or v_eu is null or not plt_privado.fn_chat_participa(v_msg.conversa_id) then
    raise exception 'Evento não encontrado.' using errcode = 'no_data_found';
  end if;
  if v_msg.tipo <> 'evento' or v_msg.apagada_em is not null then
    raise exception 'Esta mensagem não é um evento.' using errcode = 'check_violation';
  end if;
  if not plt_privado.fn_chat_pode_mexer_evento(v_msg.conversa_id, v_msg.autor_id, v_eu) then
    raise exception 'Só quem criou o evento e os administradores do grupo mudam o evento.'
      using errcode = 'insufficient_privilege';
  end if;
  if v_msg.dados ? 'cancelado' then
    raise exception 'Evento cancelado não se edita.' using errcode = 'check_violation';
  end if;
  if plt_privado.fn_chat_evento_termina(v_msg.dados) <= now() then
    raise exception 'Este evento já terminou: não se edita mais.' using errcode = 'check_violation';
  end if;
  v_nome := plt_privado.fn_chat_evento_nome(p_nome);
  if p_dados ? 'cancelado' then
    raise exception 'Para cancelar, use "Cancelar evento".' using errcode = 'check_violation';
  end if;
  perform plt_privado.fn_chat_validar_evento(p_dados);
  if plt_privado.fn_chat_evento_termina(p_dados) <= now() then
    raise exception 'Esse horário já passou. Escolha um horário que ainda vai acontecer.' using errcode = 'check_violation';
  end if;

  if v_nome is distinct from v_msg.texto or p_dados is distinct from v_msg.dados then
    insert into public.plt_chat_versoes (mensagem_id, texto, trocada_por)
    values (p_mensagem_id, plt_privado.fn_chat_evento_resumo(v_msg.texto, v_msg.dados), v_eu);
    v_marca := current_setting('plt.chat_maquinaria', true);
    perform set_config('plt.chat_maquinaria', 'on', true);
    update public.plt_chat_mensagens m
       set texto = v_nome, dados = p_dados, editada_em = now()
     where m.id = p_mensagem_id
    returning * into v_msg;
    perform set_config('plt.chat_maquinaria', coalesce(v_marca, ''), true);
    insert into public.plt_logs_atividade (usuario_id, acao, contexto)
    values (v_eu, 'chat_evento_editado',
            jsonb_build_object('conversa_id', v_msg.conversa_id, 'mensagem_id', p_mensagem_id));
  end if;

  return plt_privado.fn_chat_mensagem_json(v_msg, v_eu)
         || plt_privado.fn_chat_extras_do_tipo(v_msg.id, v_msg.tipo, v_msg.dados, v_eu);
end;
$$;

-- Cancelar o evento (quem criou e os administradores do grupo): fica
-- "Cancelado", riscado, e as respostas congelam. Repetir não faz nada.
create or replace function public.plt_fn_chat_cancelar_evento(p_mensagem_id bigint)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu    uuid := plt_privado.fn_usuario_atual();
  v_msg   public.plt_chat_mensagens%rowtype;
  v_marca text;
begin
  select * into v_msg from public.plt_chat_mensagens m where m.id = p_mensagem_id for update;
  if not found or v_eu is null or not plt_privado.fn_chat_participa(v_msg.conversa_id) then
    raise exception 'Evento não encontrado.' using errcode = 'no_data_found';
  end if;
  if v_msg.tipo <> 'evento' or v_msg.apagada_em is not null then
    raise exception 'Esta mensagem não é um evento.' using errcode = 'check_violation';
  end if;
  if not plt_privado.fn_chat_pode_mexer_evento(v_msg.conversa_id, v_msg.autor_id, v_eu) then
    raise exception 'Só quem criou o evento e os administradores do grupo cancelam o evento.'
      using errcode = 'insufficient_privilege';
  end if;
  if not (v_msg.dados ? 'cancelado') then
    if plt_privado.fn_chat_evento_termina(v_msg.dados) <= now() then
      raise exception 'Este evento já terminou.' using errcode = 'check_violation';
    end if;
    v_marca := current_setting('plt.chat_maquinaria', true);
    perform set_config('plt.chat_maquinaria', 'on', true);
    update public.plt_chat_mensagens m
       set dados = m.dados || '{"cancelado": true}'::jsonb
     where m.id = p_mensagem_id
    returning * into v_msg;
    perform set_config('plt.chat_maquinaria', coalesce(v_marca, ''), true);
    insert into public.plt_logs_atividade (usuario_id, acao, contexto)
    values (v_eu, 'chat_evento_cancelado',
            jsonb_build_object('conversa_id', v_msg.conversa_id, 'mensagem_id', p_mensagem_id));
  end if;
  return plt_privado.fn_chat_mensagem_json(v_msg, v_eu)
         || plt_privado.fn_chat_extras_do_tipo(v_msg.id, v_msg.tipo, v_msg.dados, v_eu);
end;
$$;

-- Quem respondeu o quê (vigente: 20261201131000 — recriada por inteiro): + o
-- evento ("quem vai" abre no clique, 30 por vez).
create or replace function public.plt_fn_chat_votos(
  p_mensagem_id bigint,
  p_opcao       smallint default null,
  p_depois_nome text     default null,
  p_depois_id   uuid     default null,
  p_limite      integer  default 30
)
returns table (usuario_id uuid, nome text, foto_caminho text, opcao smallint, total integer)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
#variable_conflict use_column
declare
  v_msg public.plt_chat_mensagens%rowtype;
begin
  select * into v_msg from public.plt_chat_mensagens m where m.id = p_mensagem_id;
  -- SESSAO-70: + as respostas do evento (0 Vou · 1 Talvez · 2 Não vou)
  if not found or not plt_privado.fn_chat_participa(v_msg.conversa_id) or v_msg.tipo not in ('enquete', 'evento') then
    raise exception 'Enquete não encontrada.' using errcode = 'no_data_found';
  end if;
  return query
  select u.id, u.nome, u.foto_caminho, v.opcao,
         (select count(*)::int from public.plt_chat_votos z
           where z.mensagem_id = p_mensagem_id and (p_opcao is null or z.opcao = p_opcao))
    from public.plt_chat_votos v
    join public.plt_usuarios u on u.id = v.usuario_id
   where v.mensagem_id = p_mensagem_id
     and (p_opcao is null or v.opcao = p_opcao)
     and (p_depois_nome is null
          or (u.nome, u.id) > (p_depois_nome, coalesce(p_depois_id, '00000000-0000-0000-0000-000000000000'::uuid)))
   order by u.nome, u.id, v.opcao
   limit least(greatest(coalesce(p_limite, 30), 1), 50);
end;
$$;

-- ============================================================================
-- 5 · AS PORTAS DO CHAT QUE CONHECEM OS TIPOS (recriadas por inteiro)
-- ============================================================================

-- Envio (vigente: 20261201131000): + contato e evento.
create or replace function public.plt_fn_chat_enviar_v2(
  p_conversa_id bigint,
  p_tipo        text    default 'texto',
  p_texto       text    default null,
  p_dados       jsonb   default null,
  p_resposta_a  bigint  default null,
  p_cliente_id  uuid    default null,
  p_encaminhada boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu      uuid := plt_privado.fn_usuario_atual();
  v_tipo    text := coalesce(nullif(btrim(p_tipo), ''), 'texto');
  v_texto   text := btrim(coalesce(p_texto, ''));
  v_dados   jsonb := p_dados;
  v_c       public.plt_chat_conversas%rowtype;
  v_mencoes jsonb;
  v_ciencia boolean;
  v_r       record;
begin
  if v_eu is null or not plt_privado.fn_chat_participa(p_conversa_id) then
    raise exception 'Você não participa desta conversa.' using errcode = 'insufficient_privilege';
  end if;

  select * into v_c from public.plt_chat_conversas c where c.id = p_conversa_id;

  if not plt_privado.fn_chat_pode_escrever(p_conversa_id, v_eu) then
    if v_c.arquivada_em is not null then
      raise exception 'Este grupo foi arquivado: ninguém envia mais mensagens.' using errcode = 'insufficient_privilege';
    end if;
    if v_c.tipo = 'avisos' then
      raise exception 'Só quem publica pode escrever neste canal de avisos.'
        using errcode = 'insufficient_privilege';
    end if;
    if v_c.tipo = 'particular' then
      raise exception 'Esta conversa ficou só de leitura: a outra pessoa não está mais ativa na plataforma.'
        using errcode = 'insufficient_privilege';
    end if;
    if v_c.so_admins_enviam then
      raise exception 'Só administradores podem enviar mensagens neste grupo.' using errcode = 'insufficient_privilege';
    end if;
    raise exception 'Nesta conversa você não pode enviar mensagens.' using errcode = 'insufficient_privilege';
  end if;

  -- O que a pessoa envia; sistema, chamada, aniversário e menção do card são
  -- gravados pela maquinaria de cada frente, nunca por esta porta.
  -- SESSAO-70: + contato e evento
  if v_tipo not in ('texto', 'anexo', 'audio', 'figurinha', 'enquete', 'contato', 'evento') then
    raise exception 'Este tipo de mensagem não se envia por aqui.' using errcode = 'check_violation';
  end if;
  if v_tipo in ('texto', 'enquete') and v_texto = '' then
    raise exception 'Escreva a mensagem antes de enviar.' using errcode = 'check_violation';
  end if;
  if char_length(v_texto) > 2000 then
    raise exception 'Mensagem longa demais — o limite é de 2.000 caracteres.' using errcode = 'check_violation';
  end if;
  if v_tipo = 'enquete' and char_length(v_texto) > 300 then
    raise exception 'A pergunta da enquete tem no máximo 300 caracteres.' using errcode = 'check_violation';
  end if;
  if v_tipo = 'enquete' and coalesce((v_dados ->> 'encerrada')::boolean, false) then
    raise exception 'A enquete nasce aberta.' using errcode = 'check_violation';
  end if;
  -- SESSAO-70: o contato da plataforma não leva texto (o nome vem do cadastro);
  -- o de fora e o evento levam o nome no texto (entra na busca sem índice novo)
  if v_tipo = 'contato' then
    if v_dados ? 'usuario_id' then
      v_texto := '';
    elsif v_texto = '' or char_length(v_texto) > 80 then
      raise exception 'Escreva o nome do contato (até 80 caracteres).' using errcode = 'check_violation';
    end if;
  end if;
  if v_tipo = 'evento' then
    v_texto := plt_privado.fn_chat_evento_nome(v_texto);
    if v_dados ? 'cancelado' then
      raise exception 'O evento nasce de pé.' using errcode = 'check_violation';
    end if;
    perform plt_privado.fn_chat_validar_evento(v_dados);
    if plt_privado.fn_chat_evento_termina(v_dados) <= now() then
      raise exception 'Esse horário já passou. Escolha um horário que ainda vai acontecer.' using errcode = 'check_violation';
    end if;
  end if;
  if v_tipo = 'contato' and v_texto ~ '<\s*[a-zA-Z!/?]' then
    raise exception 'O nome não pode ter marcação de página (< >).' using errcode = 'check_violation';
  end if;

  -- Menções: só de quem participa (o resto cai calado); @todos só para quem pode.
  -- SESSAO-65: + "pedir ciência" (canal de avisos).
  if v_tipo = 'texto' and v_dados is not null then
    perform plt_privado.fn_chat_validar_texto(v_dados);
    if coalesce((v_dados ->> 'todos')::boolean, false)
       and not plt_privado.fn_chat_pode_mencionar_todos(p_conversa_id, v_eu) then
      raise exception 'Nesta conversa você não pode mencionar todos.' using errcode = 'insufficient_privilege';
    end if;
    v_ciencia := coalesce((v_dados ->> 'pedir_ciencia')::boolean, false);
    if v_ciencia and v_c.tipo <> 'avisos' then
      raise exception 'Pedir ciência só existe nos canais de avisos.' using errcode = 'check_violation';
    end if;
    select coalesce(jsonb_agg(distinct to_jsonb(p.usuario_id::text)), '[]'::jsonb) into v_mencoes
      from public.plt_chat_participantes p
     where p.conversa_id = p_conversa_id and p.saiu_em is null and p.usuario_id <> v_eu
       and p.usuario_id::text in (select jsonb_array_elements_text(coalesce(v_dados -> 'mencoes', '[]'::jsonb)));
    v_dados := jsonb_strip_nulls(jsonb_build_object(
      'mencoes',       case when jsonb_array_length(v_mencoes) > 0 then v_mencoes end,
      'todos',         case when coalesce((v_dados ->> 'todos')::boolean, false) then true end,
      'pedir_ciencia', case when v_ciencia then true end));
    if v_dados = '{}'::jsonb then
      v_dados := null;
    end if;
  end if;

  select * into v_r
    from plt_privado.fn_chat_inserir(p_conversa_id, v_eu, v_tipo, v_texto, v_dados,
                                     -- SESSAO-67 (auditoria): o selo "Encaminhada" só pela porta de
                                     -- encaminhar (a tela nunca manda; aqui ele era forjável)
                                     p_resposta_a, p_cliente_id, false);

  -- D-40: aviso publicado vai para a trilha — sem o conteúdo (uma vez só,
  -- mesmo com o envio repetido).
  if v_r.nova and v_c.tipo = 'avisos' then
    insert into public.plt_logs_atividade (usuario_id, acao, contexto)
    values (v_eu, 'chat_aviso_publicado',
            jsonb_build_object('conversa_id', p_conversa_id, 'mensagem_id', (v_r.mensagem).id,
                               'pedir_ciencia', coalesce(v_ciencia, false)));
  end if;

  return plt_privado.fn_chat_mensagem_json(v_r.mensagem, v_eu)
         || case when v_tipo = 'enquete'
                 then jsonb_build_object('enquete', plt_privado.fn_chat_resultado_enquete(
                        (v_r.mensagem).id, jsonb_array_length((v_r.mensagem).dados -> 'opcoes'), v_eu))
                 -- SESSAO-70: o evento e o contato voltam prontos (quem envia não relê)
                 when v_tipo in ('evento', 'contato')
                 then plt_privado.fn_chat_extras_do_tipo((v_r.mensagem).id, v_tipo, (v_r.mensagem).dados, v_eu)
                 else '{}'::jsonb end;
end;
$$;

-- Encaminhar (vigente: 20261201101000): + contato (o evento não se encaminha).
create or replace function public.plt_fn_chat_encaminhar(
  p_mensagem_id bigint,
  p_conversas   bigint[],
  p_cliente_id  uuid default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu      uuid := plt_privado.fn_usuario_atual();
  v_orig    public.plt_chat_mensagens%rowtype;
  v_destino bigint;
  v_dados   jsonb;
  v_r       record;
  v_saida   jsonb := '[]'::jsonb;
  v_lista   bigint[];
begin
  select * into v_orig from public.plt_chat_mensagens m where m.id = p_mensagem_id;
  if not found or v_eu is null or not plt_privado.fn_chat_participa(v_orig.conversa_id) then
    raise exception 'Mensagem não encontrada.' using errcode = 'no_data_found';
  end if;
  if v_orig.apagada_em is not null then
    raise exception 'Mensagem apagada não se encaminha.' using errcode = 'check_violation';
  end if;
  -- SESSAO-70: o contato se encaminha; o evento NÃO (as respostas são da
  -- conversa de origem — decisão provisória)
  if v_orig.tipo not in ('texto', 'anexo', 'audio', 'figurinha', 'contato') then
    raise exception 'Este tipo de mensagem não se encaminha.' using errcode = 'check_violation';
  end if;
  select array_agg(distinct d) into v_lista from unnest(coalesce(p_conversas, '{}'::bigint[])) as d where d is not null;
  if coalesce(cardinality(v_lista), 0) = 0 then
    raise exception 'Escolha para onde encaminhar.' using errcode = 'check_violation';
  end if;
  if cardinality(v_lista) > 5 then
    raise exception 'Encaminhe para no máximo 5 conversas de uma vez.' using errcode = 'check_violation';
  end if;
  -- as menções não viajam (seriam de outra conversa)
  v_dados := case when v_orig.tipo = 'texto' then null else v_orig.dados end;

  foreach v_destino in array v_lista loop
    if not plt_privado.fn_chat_participa(v_destino)
       or not plt_privado.fn_chat_pode_escrever(v_destino, v_eu) then
      raise exception 'Você não pode enviar mensagens numa das conversas escolhidas.'
        using errcode = 'insufficient_privilege';
    end if;
    select * into v_r
      from plt_privado.fn_chat_inserir(
             v_destino, v_eu, v_orig.tipo, v_orig.texto, v_dados, null,
             case when p_cliente_id is null then null
                  else md5(p_cliente_id::text || ':' || v_destino::text)::uuid end,
             true);
    -- D-40: aviso encaminhado para os Avisos gerais também vai para a trilha —
    -- sem o conteúdo, uma vez só (o mesmo registro da porta de envio)
    if v_r.nova and exists (select 1 from public.plt_chat_conversas c where c.id = v_destino and c.tipo = 'avisos') then
      insert into public.plt_logs_atividade (usuario_id, acao, contexto)
      values (v_eu, 'chat_aviso_publicado',
              jsonb_build_object('conversa_id', v_destino, 'mensagem_id', (v_r.mensagem).id, 'encaminhada', true));
    end if;
    v_saida := v_saida || jsonb_build_object('conversa_id', v_destino, 'mensagem_id', (v_r.mensagem).id);
  end loop;
  return v_saida;
end;
$$;

-- Apagar (vigente: 20261202100000): + contato e evento (apagar o evento leva
-- as respostas junto — a maquinaria de apagar já tira os votos).
create or replace function public.plt_fn_chat_apagar_v2(p_mensagem_id bigint)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu       uuid := plt_privado.fn_usuario_atual();
  v_msg      public.plt_chat_mensagens%rowtype;
  v_caminhos text[];
begin
  select * into v_msg from public.plt_chat_mensagens where id = p_mensagem_id for update;
  if not found or not plt_privado.fn_chat_participa(v_msg.conversa_id) then
    raise exception 'Mensagem não encontrada.' using errcode = 'no_data_found';
  end if;
  if v_msg.autor_id is distinct from v_eu
     -- SESSAO-70: + contato e evento
     or v_msg.tipo not in ('texto', 'mencao', 'anexo', 'audio', 'figurinha', 'enquete', 'contato', 'evento') then
    raise exception 'Cada um apaga só a própria mensagem.' using errcode = 'insufficient_privilege';
  end if;
  if v_msg.apagada_em is not null and v_msg.texto = '' and v_msg.dados is null then
    return jsonb_build_object('mensagem_id', p_mensagem_id, 'caminhos', '[]'::jsonb);
  end if;
  v_caminhos := plt_privado.fn_chat_apagar_conteudo(p_mensagem_id);
  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
  values (v_eu, 'chat_mensagem_apagada',
          jsonb_build_object('conversa_id', v_msg.conversa_id, 'mensagem_id', p_mensagem_id, 'tipo', v_msg.tipo));
  return jsonb_build_object('mensagem_id', p_mensagem_id, 'caminhos', to_jsonb(v_caminhos));
end;
$$;

-- A página de mensagens (vigente: 20261202100000): + o evento e o cartão do contato.
create or replace function public.plt_fn_chat_mensagens_v2(
  p_conversa_id bigint,
  p_antes_id    bigint  default null,
  p_limite      integer default 10,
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
  v_lim    integer := least(greatest(coalesce(p_limite, 10), 1), 10);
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
             limit 101) x;
    if v_qtd > 100 then
      raise exception 'Essa mensagem é antiga demais para pular até ela. Use a busca da conversa para achar o trecho.'
        using errcode = 'program_limit_exceeded';
    end if;
  end if;

  select c.tipo = 'avisos' into v_avisos from public.plt_chat_conversas c where c.id = p_conversa_id;
  if v_avisos then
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
             'texto', case when m.apagada_em is null then m.texto end,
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
           || case when m.tipo = 'audio' and m.apagada_em is null
                   then jsonb_build_object('ouvido', exists (
                          select 1 from public.plt_chat_ouvidos o
                           where o.mensagem_id = m.id
                             and (case when m.autor_id = v_eu then o.usuario_id <> v_eu
                                       else o.usuario_id = v_eu end)))
                   else '{}'::jsonb end
           || case when m.tipo = 'chamada'
                   then jsonb_build_object('minha_resposta', (
                          select cp.resposta from public.plt_chat_chamada_participantes cp
                           where cp.chamada_id = (m.dados ->> 'chamada_id')::bigint and cp.usuario_id = v_eu))
                   else '{}'::jsonb end
           || case when m.tipo = 'enquete' and m.apagada_em is null
                   then jsonb_build_object('enquete', plt_privado.fn_chat_resultado_enquete(
                          m.id, jsonb_array_length(m.dados -> 'opcoes'), v_eu))
                   else '{}'::jsonb end
           -- SESSAO-70: o evento (as respostas: Vou · Talvez · Não vou) e o cartão do contato
           || case when m.tipo in ('evento', 'contato') and m.apagada_em is null
                   then plt_privado.fn_chat_extras_do_tipo(m.id, m.tipo, m.dados, v_eu)
                   else '{}'::jsonb end
           || case when m.apagada_em is null and m.dados ->> 'pedir_ciencia' = 'true'
                   then jsonb_build_object('ciencia', jsonb_build_object(
                          'qtd', (select count(*)::int from public.plt_chat_ciencias ci where ci.mensagem_id = m.id),
                          'minha', exists (select 1 from public.plt_chat_ciencias ci
                                            where ci.mensagem_id = m.id and ci.usuario_id = v_eu)))
                   else '{}'::jsonb end
           || case when v_avisos and m.tipo <> 'sistema'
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

-- O ao vivo (vigente: 20261202100000): a mensagem nova leva o cartão do
-- contato e a contagem do evento.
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
      'cliente_id',    new.cliente_id,
      'resposta',      v_resposta,
      'editada_vezes', 0,
      'reacoes',       '[]'::jsonb,
      'favorita',      false)
    -- SESSAO-70: o cartão do contato da plataforma (nome, foto, setor) e a
    -- contagem das respostas do evento vão junto — quem recebe não relê nada
    || plt_privado.fn_chat_extras_do_tipo(new.id, new.tipo, new.dados, null),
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

  for v_p in
    select p.usuario_id,
           -- SESSAO-68: arquivada é arquivada (continua na pasta, quieta)
           p.arquivada_ate is not null as arquivada,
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

-- ============================================================================
-- 6 · PERMISSÕES (nenhuma função nova entra em regra de leitura — RLS)
-- ============================================================================
revoke all on function plt_privado.fn_chat_sem_marcacao(text) from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_validar_contato(jsonb) from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_validar_evento(jsonb) from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_validar_dados(text, jsonb) from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_evento_termina(jsonb) from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_evento_nome(text) from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_evento_resumo(text, jsonb) from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_pode_mexer_evento(bigint, uuid, uuid) from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_contato_cartao(uuid) from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_extras_do_tipo(bigint, text, jsonb, uuid) from public, anon, authenticated;
-- a prévia continua como era (a fundação dava para quem tem login)
revoke all on function plt_privado.fn_chat_previa_dados(text, jsonb) from public, anon;
grant execute on function plt_privado.fn_chat_previa_dados(text, jsonb) to authenticated;

revoke all on function public.plt_fn_chat_responder_evento(bigint, smallint) from public, anon;
revoke all on function public.plt_fn_chat_editar_evento(bigint, text, jsonb) from public, anon;
revoke all on function public.plt_fn_chat_cancelar_evento(bigint) from public, anon;
revoke all on function public.plt_fn_chat_votos(bigint, smallint, text, uuid, integer) from public, anon;
revoke all on function public.plt_fn_chat_enviar_v2(bigint, text, text, jsonb, bigint, uuid, boolean) from public, anon;
revoke all on function public.plt_fn_chat_encaminhar(bigint, bigint[], uuid) from public, anon;
revoke all on function public.plt_fn_chat_apagar_v2(bigint) from public, anon;
revoke all on function public.plt_fn_chat_mensagens_v2(bigint, bigint, integer, bigint) from public, anon;
grant execute on function public.plt_fn_chat_responder_evento(bigint, smallint) to authenticated;
grant execute on function public.plt_fn_chat_editar_evento(bigint, text, jsonb) to authenticated;
grant execute on function public.plt_fn_chat_cancelar_evento(bigint) to authenticated;
grant execute on function public.plt_fn_chat_votos(bigint, smallint, text, uuid, integer) to authenticated;
grant execute on function public.plt_fn_chat_enviar_v2(bigint, text, text, jsonb, bigint, uuid, boolean) to authenticated;
grant execute on function public.plt_fn_chat_encaminhar(bigint, bigint[], uuid) to authenticated;
grant execute on function public.plt_fn_chat_apagar_v2(bigint) to authenticated;
grant execute on function public.plt_fn_chat_mensagens_v2(bigint, bigint, integer, bigint) to authenticated;

comment on function public.plt_fn_chat_responder_evento(bigint, smallint) is
  'SESSAO-70: responder ao evento — 0 Vou · 1 Talvez · 2 Não vou · nulo tira. Uma por pessoa (mora em plt_chat_votos); congela no cancelado e depois do horário. Vai ao vivo no evento "voto". Devolve {contagem, votantes, minhas}.';
comment on function public.plt_fn_chat_editar_evento(bigint, text, jsonb) is
  'SESSAO-70: editar o evento (quem criou e os administradores do grupo) — muda no lugar para todos ("mensagem_mudou"), marca "editado", a versão de antes fica em plt_chat_versoes. Devolve a mensagem pronta.';
comment on function public.plt_fn_chat_cancelar_evento(bigint) is
  'SESSAO-70: cancelar o evento (quem criou e os administradores do grupo) — "Cancelado", respostas congeladas. Idempotente. Devolve a mensagem pronta.';
comment on function plt_privado.fn_chat_extras_do_tipo(bigint, text, jsonb, uuid) is
  'SESSAO-70: o que contato e evento levam a mais na mensagem (o cartão do cadastro; o resultado das respostas) — um lugar só para a página, o envio, o ao vivo e a edição.';
