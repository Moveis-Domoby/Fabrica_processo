-- ============================================================================
-- SESSAO-68 · Chat 2.0 — as decisões do dono (02/12/2026, 04:03–04:04)
--
-- A 13ª atualização do chat novo (depois das 12 das sessões 60 a 67). Cada
-- função recriada aqui parte da versão VIVA (a última que a recriou — anotada
-- em cada bloco). Não grava, não muda e não apaga dado que já existe: colunas
-- novas com padrão, uma tabela nova (vazia), regras, funções, permissões, a
-- regra de leitura do armário das figurinhas e o relógio da limpeza delas.
-- O ÚNICO ajuste de dados (o conteúdo das mensagens que JÁ estão apagadas)
-- mora na 20261202109000, separada (autorizada pelo dono, 02/12 04:03).
--
--   1 · Apagar é apagar de verdade (o dono: "apagar uma mensagem de fato
--       delete ela da existência"): texto, dados, histórico de edições,
--       reações, favoritas, fixação, votos, ciências e "ouvido" somem; os
--       arquivos saem do registro e a porta devolve os caminhos para o
--       navegador de quem apagou tirar do armário (pela API do armazenamento).
--       Fica só a marca "Mensagem apagada" (quem e quando).
--   2 · Grupos: quem criou é administrador para sempre (ninguém rebaixa nem
--       tira); funcionários também criam grupos (o padrão vira "todos");
--       o "arquivar o grupo para todos" sai — arquivar é só pessoal.
--   3 · Arquivar (pessoal, como no WhatsApp): a conversa CONTINUA arquivada
--       quando chega mensagem; não toca, não avisa, não manda push, não soma
--       no contador; a pasta "Arquivadas" diz quantas têm mensagem não lida.
--   4 · Figurinhas só dentro da plataforma: o armário vira privado (lê só
--       quem vê a figurinha, por link assinado); a limpeza das sem dono passa
--       a ser uma vez por semana, aos sábados de madrugada.
--   5 · Páginas menores com o teto NO BANCO: 10 mensagens e 7 conversas (as
--       fixadas, até 5, continuam vindo junto na 1ª página).
--   6 · Chamadas: a configuração do grupo (todos iniciam · só administradores
--       · desligadas); o tablet do setor só toca em chamada de GRUPO de que a
--       conta dele é membro (ninguém liga para o tablet em particular).
--   7 · Gravação para e-mail de fora: código de 6 dígitos mandado para o
--       próprio e-mail, com limite por pessoa NO BANCO (2 pedidos por janela;
--       a janela começa em 30 s e cresce 30 s a cada 2 falhas; volta a 30 s à
--       meia-noite de Brasília ou ao confirmar o e-mail na chamada).
--   8 · As chaves de Configurações → Chat (Chamadas, Gravação, Avisos com o
--       sistema fechado): nascem desligadas; ligar só pela função do servidor
--       que confere o segredo; a abertura do app já traz as três.
--
-- Idempotente: roda duas vezes sem erro.
-- ============================================================================
set local lock_timeout = '5s';

-- ============================================================================
-- 1 · APAGAR DE VERDADE
-- ============================================================================

-- O texto da mensagem apagada vira vazio (a coluna é "not null" desde
-- setembro; vazio = nada guardado). As duas regras do texto passam a aceitar a
-- apagada. `not valid` + validate (E-19).
alter table public.plt_chat_mensagens drop constraint if exists plt_chat_mensagens_texto_ck;
alter table public.plt_chat_mensagens add constraint plt_chat_mensagens_texto_ck check (
  char_length(texto) <= 2000
  and (char_length(texto) >= 1 or tipo in ('anexo', 'audio', 'figurinha', 'chamada') or apagada_em is not null)
) not valid;
alter table public.plt_chat_mensagens validate constraint plt_chat_mensagens_texto_ck;

alter table public.plt_chat_mensagens drop constraint if exists plt_chat_mensagens_enquete_ck;
alter table public.plt_chat_mensagens add constraint plt_chat_mensagens_enquete_ck
  check (tipo <> 'enquete' or apagada_em is not null or char_length(btrim(texto)) between 1 and 300) not valid;
alter table public.plt_chat_mensagens validate constraint plt_chat_mensagens_enquete_ck;

-- A apagada não tem dados: o validador por tipo deixa passar o "nada"
-- (recriada da vigente, 20261201100500).
create or replace function plt_privado.fn_chat_validar_mensagem()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  -- SESSAO-68: a mensagem apagada fica sem conteúdo nenhum
  if new.apagada_em is not null and new.dados is null then
    return new;
  end if;
  perform plt_privado.fn_chat_validar_dados(new.tipo, new.dados);
  return new;
end;
$$;

-- A ciência continua registro (ninguém muda nem apaga) — MENOS quando a
-- própria mensagem é apagada de verdade (a marca só a maquinaria de apagar
-- escreve, e só vale até o fim da transação). Recriada da vigente (20261201130000).
create or replace function plt_privado.fn_chat_ciencia_imutavel()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if tg_op = 'DELETE'
     and coalesce(current_setting('plt.chat_apagando', true), '') = old.mensagem_id::text then
    return old;
  end if;
  raise exception 'A ciência de um aviso é registro: não se muda nem se apaga.';
end;
$$;

-- A maquinaria de apagar (a ÚNICA que tira conteúdo de mensagem): tira tudo o
-- que a mensagem tinha e devolve os caminhos de armário que ficaram SEM uso
-- (um encaminhamento é outra mensagem e continua com o arquivo dele; a foto
-- atual de um grupo nunca sai). Quem chama é a porta de apagar e o ajuste das
-- já apagadas (20261202109000).
create or replace function plt_privado.fn_chat_apagar_conteudo(p_mensagem_id bigint)
returns text[]
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_todos    text[];
  v_livres   text[];
  v_marca    text;
begin
  select coalesce(array_agg(distinct a.caminho), '{}') into v_todos
    from public.plt_chat_arquivos a where a.mensagem_id = p_mensagem_id;
  delete from public.plt_chat_arquivos a where a.mensagem_id = p_mensagem_id;
  select coalesce(array_agg(c), '{}') into v_livres
    from unnest(v_todos) as c
   where not exists (select 1 from public.plt_chat_arquivos o where o.caminho = c)
     and not exists (select 1 from public.plt_chat_conversas cv where cv.foto_caminho = c);

  delete from public.plt_chat_reacoes   x where x.mensagem_id = p_mensagem_id;
  delete from public.plt_chat_favoritas x where x.mensagem_id = p_mensagem_id;
  delete from public.plt_chat_fixadas   x where x.mensagem_id = p_mensagem_id;
  delete from public.plt_chat_votos     x where x.mensagem_id = p_mensagem_id;
  delete from public.plt_chat_ouvidos   x where x.mensagem_id = p_mensagem_id;
  delete from public.plt_chat_versoes   x where x.mensagem_id = p_mensagem_id;
  perform set_config('plt.chat_apagando', p_mensagem_id::text, true);
  delete from public.plt_chat_ciencias  x where x.mensagem_id = p_mensagem_id;
  perform set_config('plt.chat_apagando', '', true);

  v_marca := current_setting('plt.chat_maquinaria', true);
  perform set_config('plt.chat_maquinaria', 'on', true);
  update public.plt_chat_mensagens m
     set texto = '', dados = null, apagada_em = coalesce(m.apagada_em, now())
   where m.id = p_mensagem_id
     and (m.texto <> '' or m.dados is not null or m.apagada_em is null);
  perform set_config('plt.chat_maquinaria', coalesce(v_marca, ''), true);
  return v_livres;
end;
$$;

comment on function plt_privado.fn_chat_apagar_conteudo(bigint) is
  'SESSAO-68 (o dono, 02/12: "apagar uma mensagem de fato delete ela da existência"): tira o conteúdo inteiro da mensagem (texto, dados, histórico de edições, reações, favoritas, fixação, votos, ciências, "ouvido", o registro dos arquivos) e devolve os caminhos do armário que ficaram sem uso. Fica só a marca: quem (autor) e quando (apagada_em).';

-- Apagar a própria mensagem — a porta nova (o site novo): devolve os caminhos
-- do armário que o navegador de quem apagou tira. Quem apaga: o autor (a
-- regra de setembro), agora também nos tipos novos que ele escreveu
-- (arquivo, áudio, figurinha, enquete). Sistema, chamada e aniversário não
-- se apagam.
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
     or v_msg.tipo not in ('texto', 'mencao', 'anexo', 'audio', 'figurinha', 'enquete') then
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
comment on function public.plt_fn_chat_apagar_v2(bigint) is
  'SESSAO-68 (o dono, 02/12): apagar a própria mensagem apaga DE VERDADE (fn_chat_apagar_conteudo) — fica "Mensagem apagada" com quem e quando. Devolve {mensagem_id, caminhos}: os arquivos que ficaram sem uso, que o navegador de quem apagou tira do armário (a limpeza diária dos órfãos pega o que escapar).';
revoke all on function public.plt_fn_chat_apagar_v2(bigint) from public, anon;
grant execute on function public.plt_fn_chat_apagar_v2(bigint) to authenticated;

-- A porta de setembro (recriada da vigente, 20261014180000 — mesma forma, o
-- site de hoje continua funcionando): também apaga de verdade, pela porta nova.
create or replace function public.plt_fn_chat_apagar(p_mensagem_id bigint)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  perform public.plt_fn_chat_apagar_v2(p_mensagem_id);
end;
$$;
revoke all on function public.plt_fn_chat_apagar(bigint) from public, anon;
grant execute on function public.plt_fn_chat_apagar(bigint) to authenticated;

-- ============================================================================
-- 2 · GRUPOS: o criador, os administradores e o fim do "arquivar para todos"
-- ============================================================================
alter table public.plt_chat_conversas add column if not exists criada_por uuid references public.plt_usuarios (id) on delete set null;
create index if not exists plt_chat_conversas_criada_por_idx on public.plt_chat_conversas (criada_por) where criada_por is not null;
comment on column public.plt_chat_conversas.criada_por is
  'SESSAO-68 (o dono, 02/12): quem criou o grupo — administrador para sempre: ninguém o rebaixa nem o tira do grupo (ele pode sair). Nulo nos grupos de antes (o dono confirmou que não há grupos criados).';
comment on column public.plt_chat_conversas.arquivada_em is
  'SESSAO-65 · ↩️ SESSAO-68: SEM USO — o "arquivar o grupo para todos" saiu (o dono: arquivar é só para quem arquivou). A coluna fica nula; nenhuma regra a lê.';

-- Funcionários também criam grupos (o dono, 02/12): o padrão vira "todos" (o
-- admin ainda restringe em Configurações). A linha que existe é a semente da
-- 20261201130000, que já nasce "todos" (o mesmo pacote de subida).
alter table public.plt_chat_config alter column criar_grupos set default 'todos';

-- Pode escrever? (recriada da vigente, 20261201130000) — sem o "grupo arquivado".
create or replace function plt_privado.fn_chat_pode_escrever(p_conversa_id bigint, p_usuario uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
      from public.plt_chat_participantes p
      join public.plt_chat_conversas c on c.id = p.conversa_id
      join public.plt_usuarios u on u.id = p.usuario_id and u.ativo
     where p.conversa_id = p_conversa_id
       and p.usuario_id = p_usuario
       and p.saiu_em is null
       and case c.tipo
             when 'avisos' then p.papel in ('escritor', 'administrador') or u.papel = 'admin'
             when 'particular' then exists (
               select 1
                 from public.plt_chat_participantes o
                 join public.plt_usuarios ou on ou.id = o.usuario_id and ou.ativo
                where o.conversa_id = c.id and o.usuario_id <> p_usuario and o.saiu_em is null)
             else not c.so_admins_enviam or p.papel = 'administrador' or u.papel = 'admin'
           end
  );
$$;

-- Pode mudar os dados? (recriada da vigente, 20261201130000) — sem o "grupo arquivado".
create or replace function plt_privado.fn_chat_pode_editar_dados(p_conversa_id bigint, p_usuario uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
      from public.plt_chat_conversas c
      join public.plt_chat_participantes p on p.conversa_id = c.id and p.usuario_id = p_usuario and p.saiu_em is null
      join public.plt_usuarios u on u.id = p.usuario_id and u.ativo
     where c.id = p_conversa_id
       and c.tipo in ('canal', 'avisos')
       and (p.papel = 'administrador' or u.papel = 'admin'
            or (c.tipo = 'canal' and not c.so_admins_editam))
  );
$$;

-- Põe (ou devolve) uma pessoa numa conversa (recriada da vigente,
-- 20261201130000): quem CRIOU o grupo volta sempre como administrador.
create or replace function plt_privado.fn_chat_por_na_conversa(
  p_conversa_id bigint,
  p_usuario     uuid,
  p_papel       text default 'membro'
)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_ult   bigint;
  v_papel text := p_papel;
begin
  if exists (select 1 from public.plt_chat_participantes x
              where x.conversa_id = p_conversa_id and x.usuario_id = p_usuario and x.saiu_em is null) then
    return false;
  end if;
  if exists (select 1 from public.plt_chat_conversas c
              where c.id = p_conversa_id and c.tipo = 'canal' and c.criada_por = p_usuario) then
    v_papel := 'administrador';
  end if;
  select coalesce(max(m.id), 0) into v_ult from public.plt_chat_mensagens m where m.conversa_id = p_conversa_id;
  perform set_config('plt.chat_publico', 'on', true);
  insert into public.plt_chat_participantes (conversa_id, usuario_id, papel, ultima_lida_id)
  values (p_conversa_id, p_usuario, v_papel, v_ult)
  on conflict (conversa_id, usuario_id)
  do update set saiu_em = null, entrou_em = now(), papel = excluded.papel,
                ultima_lida_id = greatest(public.plt_chat_participantes.ultima_lida_id, excluded.ultima_lida_id),
                arquivada_ate = null, fixada_em = null, silenciada_ate = null, marcada_nao_lida = false;
  perform set_config('plt.chat_publico', '', true);
  perform plt_privado.fn_chat_sinal(p_usuario, 'entrou', jsonb_build_object('conversa_id', p_conversa_id));
  return true;
end;
$$;

-- Criar grupo (recriada da vigente, 20261201131000): + quem criou fica
-- guardado (administrador para sempre).
create or replace function public.plt_fn_chat_criar_grupo(
  p_nome             text,
  p_membros          uuid[]  default '{}',
  p_descricao        text    default null,
  p_visibilidade     text    default 'privado',
  p_so_admins_enviam boolean default false,
  p_so_admins_editam boolean default true
)
returns bigint
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu     uuid := plt_privado.fn_usuario_atual();
  v_nome   text := btrim(coalesce(p_nome, ''));
  v_desc   text := nullif(btrim(coalesce(p_descricao, '')), '');
  v_vis    text := coalesce(nullif(btrim(p_visibilidade), ''), 'privado');
  v_id     bigint;
  v_membro uuid;
  v_postos uuid[] := '{}';
begin
  if v_eu is null or not plt_privado.fn_chat_pode_criar_grupo() then
    raise exception 'O administrador deixou a criação de grupos só para líderes e administradores (Configurações → Chat).'
      using errcode = 'insufficient_privilege';
  end if;
  if char_length(v_nome) not between 1 and 60 then
    raise exception 'Dê um nome ao grupo (até 60 caracteres).' using errcode = 'check_violation';
  end if;
  if char_length(coalesce(v_desc, '')) > 500 then
    raise exception 'A descrição tem no máximo 500 caracteres.' using errcode = 'check_violation';
  end if;
  if v_vis not in ('privado', 'aberto') then
    raise exception 'Escolha se o grupo é privado ou aberto.' using errcode = 'check_violation';
  end if;
  if coalesce(array_length(p_membros, 1), 0) > 200 then
    raise exception 'Muitas pessoas de uma vez — adicione no máximo 200.' using errcode = 'check_violation';
  end if;

  insert into public.plt_chat_conversas (tipo, nome, descricao, visibilidade, so_admins_enviam, so_admins_editam, criada_por)
  values ('canal', v_nome, v_desc, v_vis, coalesce(p_so_admins_enviam, false), coalesce(p_so_admins_editam, true), v_eu)
  returning id into v_id;

  insert into public.plt_chat_participantes (conversa_id, usuario_id, papel)
  values (v_id, v_eu, 'administrador');
  perform plt_privado.fn_chat_sinal(v_eu, 'entrou', jsonb_build_object('conversa_id', v_id));

  for v_membro in
    select distinct u.id
      from unnest(coalesce(p_membros, '{}'::uuid[])) as m(id)
      join public.plt_usuarios u on u.id = m.id and u.ativo
     where u.id <> v_eu
  loop
    if plt_privado.fn_chat_por_na_conversa(v_id, v_membro, 'membro') then
      v_postos := v_postos || v_membro;
    end if;
  end loop;

  perform plt_privado.fn_chat_sistema(v_id, v_eu, 'criou',
    jsonb_build_object('nome', v_nome) || plt_privado.fn_chat_alvos(v_postos));

  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
  values (v_eu, 'chat_canal_criado',
          jsonb_build_object('conversa_id', v_id, 'membros', cardinality(v_postos), 'visibilidade', v_vis));
  return v_id;
end;
$$;

-- Pôr pessoas (recriada da vigente, 20261201131000) — sem o "grupo arquivado".
create or replace function public.plt_fn_chat_adicionar_membros(p_conversa_id bigint, p_usuarios uuid[])
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu     uuid := plt_privado.fn_usuario_atual();
  v_tipo   text;
  v_membro uuid;
  v_postos uuid[] := '{}';
begin
  if v_eu is null or not plt_privado.fn_chat_administra(p_conversa_id, v_eu) then
    raise exception 'Só quem administra o grupo põe ou tira pessoas.' using errcode = 'insufficient_privilege';
  end if;
  select c.tipo into v_tipo from public.plt_chat_conversas c where c.id = p_conversa_id;
  if coalesce(array_length(p_usuarios, 1), 0) > 200 then
    raise exception 'Muitas pessoas de uma vez — adicione no máximo 200.' using errcode = 'check_violation';
  end if;

  for v_membro in
    select distinct u.id
      from unnest(coalesce(p_usuarios, '{}'::uuid[])) as m(id)
      join public.plt_usuarios u on u.id = m.id and u.ativo
  loop
    if plt_privado.fn_chat_por_na_conversa(p_conversa_id, v_membro, 'membro') then
      v_postos := v_postos || v_membro;
      insert into public.plt_logs_atividade (usuario_id, acao, contexto)
      values (v_eu, 'chat_membro_adicionado',
              jsonb_build_object('conversa_id', p_conversa_id, 'usuario_id', v_membro));
    end if;
  end loop;

  if cardinality(v_postos) > 0 then
    if v_tipo = 'canal' then
      perform plt_privado.fn_chat_sistema(p_conversa_id, v_eu, 'membro_adicionado', plt_privado.fn_chat_alvos(v_postos));
    end if;
    perform plt_privado.fn_chat_avisar_membros(p_conversa_id);
  end if;
  return cardinality(v_postos);
end;
$$;

-- Tirar alguém (recriada da vigente, 20261201131000): + quem criou o grupo
-- ninguém tira.
create or replace function public.plt_fn_chat_remover_membro(p_conversa_id bigint, p_usuario uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu   uuid := plt_privado.fn_usuario_atual();
  v_tipo text;
  v_cria uuid;
begin
  if v_eu is null or not plt_privado.fn_chat_administra(p_conversa_id, v_eu) then
    raise exception 'Só quem administra o grupo põe ou tira pessoas.' using errcode = 'insufficient_privilege';
  end if;
  if p_usuario = v_eu then
    raise exception 'Para deixar o grupo, use "Sair do grupo".' using errcode = 'check_violation';
  end if;
  select c.tipo, c.criada_por into v_tipo, v_cria from public.plt_chat_conversas c where c.id = p_conversa_id;
  if v_tipo = 'canal' and v_cria = p_usuario then
    raise exception 'Quem criou o grupo não pode ser tirado dele.' using errcode = 'check_violation';
  end if;
  if v_tipo = 'avisos' and plt_privado.fn_chat_obrigatorio(p_conversa_id) then
    raise exception 'Ninguém sai de um canal obrigatório.' using errcode = 'check_violation';
  end if;
  if not plt_privado.fn_chat_tirar_da_conversa(p_conversa_id, p_usuario) then
    raise exception 'Esta pessoa não está no grupo.' using errcode = 'check_violation';
  end if;
  if v_tipo = 'canal' then
    perform plt_privado.fn_chat_sistema(p_conversa_id, v_eu, 'membro_removido', plt_privado.fn_chat_alvos(array[p_usuario]));
    perform plt_privado.fn_chat_garantir_admin(p_conversa_id);
  end if;
  perform plt_privado.fn_chat_avisar_membros(p_conversa_id);
  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
  values (v_eu, 'chat_membro_removido',
          jsonb_build_object('conversa_id', p_conversa_id, 'usuario_id', p_usuario));
end;
$$;

-- Promover/rebaixar (recriada da vigente, 20261201131000): qualquer
-- administrador promove e rebaixa os outros — MENOS quem criou o grupo, que
-- ninguém rebaixa (nem o admin da plataforma).
create or replace function public.plt_fn_chat_definir_papel(p_conversa_id bigint, p_usuario uuid, p_papel text)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu    uuid := plt_privado.fn_usuario_atual();
  v_tipo  text;
  v_cria  uuid;
  v_antes text;
  v_acao  text;
begin
  if v_eu is null or not plt_privado.fn_chat_administra(p_conversa_id, v_eu) then
    raise exception 'Só quem administra muda quem administra.' using errcode = 'insufficient_privilege';
  end if;
  select c.tipo, c.criada_por into v_tipo, v_cria from public.plt_chat_conversas c where c.id = p_conversa_id;
  if (v_tipo = 'canal' and p_papel not in ('membro', 'administrador'))
     or (v_tipo = 'avisos' and p_papel not in ('membro', 'escritor', 'administrador')) then
    raise exception 'Papel que não existe nesta conversa.' using errcode = 'check_violation';
  end if;
  select p.papel into v_antes from public.plt_chat_participantes p
   where p.conversa_id = p_conversa_id and p.usuario_id = p_usuario and p.saiu_em is null
   for update;
  if v_antes is null then
    raise exception 'Esta pessoa não está no grupo.' using errcode = 'check_violation';
  end if;
  if v_antes = p_papel then
    return;
  end if;
  if v_tipo = 'canal' and v_cria = p_usuario and p_papel <> 'administrador' then
    raise exception 'Quem criou o grupo é administrador para sempre.' using errcode = 'check_violation';
  end if;
  if v_antes = 'administrador' and v_tipo = 'canal'
     and (select count(*) from public.plt_chat_participantes x
           join public.plt_usuarios u on u.id = x.usuario_id and u.ativo
          where x.conversa_id = p_conversa_id and x.saiu_em is null and x.papel = 'administrador') <= 1 then
    raise exception 'O grupo precisa de pelo menos um administrador. Torne outra pessoa administradora antes.'
      using errcode = 'check_violation';
  end if;

  update public.plt_chat_participantes p set papel = p_papel
   where p.conversa_id = p_conversa_id and p.usuario_id = p_usuario;

  v_acao := case
              when p_papel = 'administrador' then 'admin_promovido'
              when v_antes = 'administrador' then 'admin_rebaixado'
              when p_papel = 'escritor' then 'publicador_adicionado'
              else 'publicador_removido'
            end;
  perform plt_privado.fn_chat_sistema(p_conversa_id, v_eu, v_acao, plt_privado.fn_chat_alvos(array[p_usuario]));
  perform plt_privado.fn_chat_sinal_conversa(p_conversa_id, 'membros',
    jsonb_build_object('conversa_id', p_conversa_id, 'usuario_id', p_usuario, 'papel', p_papel));
  perform plt_privado.fn_chat_sinal(p_usuario, 'permissao',
    jsonb_build_object('conversa_id', p_conversa_id,
                       'pode_escrever', plt_privado.fn_chat_pode_escrever(p_conversa_id, p_usuario),
                       'administra', plt_privado.fn_chat_administra(p_conversa_id, p_usuario),
                       'pode_ligar', plt_privado.fn_chat_pode_ligar(p_conversa_id, p_usuario)));
  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
  values (v_eu, 'chat_papel_definido',
          jsonb_build_object('conversa_id', p_conversa_id, 'usuario_id', p_usuario, 'papel', p_papel));
end;
$$;

-- O "arquivar o grupo para todos" sai (o dono: arquivar é só para quem arquivou).
drop function if exists public.plt_fn_chat_arquivar_conversa(bigint);

-- ============================================================================
-- 6 · CHAMADAS (antes das portas que usam as regras novas)
-- ============================================================================
alter table public.plt_chat_conversas add column if not exists chamadas text not null default 'todos';
alter table public.plt_chat_conversas drop constraint if exists plt_chat_conversas_chamadas_ck;
alter table public.plt_chat_conversas add constraint plt_chat_conversas_chamadas_ck
  check (chamadas in ('todos', 'admins', 'desligadas')) not valid;
alter table public.plt_chat_conversas validate constraint plt_chat_conversas_chamadas_ck;
comment on column public.plt_chat_conversas.chamadas is
  'SESSAO-68 (o dono, 02/12): quem inicia chamada no grupo — todos (padrão) · admins (só administradores iniciam; os outros ainda entram na que existe) · desligadas (ninguém liga nem entra; os botões somem).';

-- As chaves de Configurações → Chat (8): chamadas e gravação moram na
-- configuração do chat; os avisos com o sistema fechado são o "ligado" da
-- configuração do push (que já existe — D-47).
alter table public.plt_chat_config add column if not exists chamadas_ligadas boolean not null default false;
alter table public.plt_chat_config add column if not exists gravacao_ligada  boolean not null default false;
comment on column public.plt_chat_config.chamadas_ligadas is
  'SESSAO-68: a chave "Chamadas" de Configurações → Chat. Nasce desligada; só liga pela função do servidor que confere a conta das chamadas (plt_fn_chat_recurso_ligar).';
comment on column public.plt_chat_config.gravacao_ligada is
  'SESSAO-68: a chave "Gravação" de Configurações → Chat. Nasce desligada; só liga pela função do servidor que confere a automação da gravação.';

-- As três chaves numa leitura (a abertura e a configuração usam).
create or replace function plt_privado.fn_chat_recursos()
returns jsonb
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select jsonb_build_object(
    'chamadas', coalesce((select k.chamadas_ligadas from public.plt_chat_config k where k.id = 1), false),
    'gravacao', coalesce((select k.gravacao_ligada from public.plt_chat_config k where k.id = 1), false)
                and coalesce((select k.chamadas_ligadas from public.plt_chat_config k where k.id = 1), false),
    'avisos',   coalesce((select p.ligado from public.plt_chat_push_config p where p.id = 1), false));
$$;

-- Pode LIGAR (começar uma chamada) nesta conversa? Chamadas ligadas na
-- empresa; tipo que tem chamada (particular e grupo); particular: os dois
-- ativos e nenhum é a conta do tablet do setor; grupo: a configuração dele
-- (todos · só administradores · desligadas). A conta do tablet não começa
-- chamada (ela só atende as do grupo dela).
create or replace function plt_privado.fn_chat_pode_ligar(p_conversa_id bigint, p_usuario uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select coalesce((select k.chamadas_ligadas from public.plt_chat_config k where k.id = 1), false)
     and exists (
       select 1
         from public.plt_chat_conversas c
         join public.plt_chat_participantes p on p.conversa_id = c.id and p.usuario_id = p_usuario and p.saiu_em is null
         join public.plt_usuarios u on u.id = p.usuario_id and u.ativo and not u.conta_tablet
        where c.id = p_conversa_id
          and plt_privado.fn_chat_chamada_permitida(c.tipo)
          and case when c.tipo = 'particular' then exists (
                     select 1 from public.plt_chat_participantes o
                       join public.plt_usuarios ou on ou.id = o.usuario_id and ou.ativo and not ou.conta_tablet
                      where o.conversa_id = c.id and o.usuario_id <> p_usuario and o.saiu_em is null)
                   else c.chamadas = 'todos'
                        or (c.chamadas = 'admins' and plt_privado.fn_chat_administra(c.id, p_usuario))
              end);
$$;

-- Pode ENTRAR numa chamada que já existe nesta conversa? (quem não pode
-- começar ainda entra — menos com as chamadas desligadas; particular com a
-- conta do tablet: nunca)
create or replace function plt_privado.fn_chat_pode_entrar_chamada(p_conversa_id bigint, p_usuario uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select coalesce((select k.chamadas_ligadas from public.plt_chat_config k where k.id = 1), false)
     and exists (
       select 1
         from public.plt_chat_conversas c
         join public.plt_chat_participantes p on p.conversa_id = c.id and p.usuario_id = p_usuario and p.saiu_em is null
         join public.plt_usuarios u on u.id = p.usuario_id and u.ativo
        where c.id = p_conversa_id
          and plt_privado.fn_chat_chamada_permitida(c.tipo)
          and case when c.tipo = 'particular' then not u.conta_tablet and not exists (
                     select 1 from public.plt_chat_participantes o
                       join public.plt_usuarios ou on ou.id = o.usuario_id
                      where o.conversa_id = c.id and o.usuario_id <> p_usuario and ou.conta_tablet)
                   else c.chamadas <> 'desligadas'
              end);
$$;

-- 6.1 · Entrar (recriada da vigente, 20261201140000): + as chaves (empresa,
-- grupo, tablet).
create or replace function public.plt_fn_chat_chamada_entrar(
  p_auth uuid, p_chamada_id bigint, p_aparelho text default null)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu      uuid := plt_privado.fn_chat_chamada_pessoa(p_auth);
  v_chamada public.plt_chat_chamadas%rowtype;
begin
  if v_eu is null then
    raise exception 'Entre de novo na plataforma para usar as chamadas.' using errcode = 'insufficient_privilege';
  end if;
  select * into v_chamada from public.plt_chat_chamadas where id = p_chamada_id for update;
  if v_chamada.id is null or not exists (
       select 1 from public.plt_chat_participantes p
        where p.conversa_id = v_chamada.conversa_id and p.usuario_id = v_eu and p.saiu_em is null) then
    raise exception 'Você não participa desta conversa.' using errcode = 'insufficient_privilege';
  end if;
  if not coalesce((select k.chamadas_ligadas from public.plt_chat_config k where k.id = 1), false) then
    raise exception 'As chamadas estão desligadas. O administrador liga em Configurações → Chat.' using errcode = 'check_violation';
  end if;
  if not plt_privado.fn_chat_pode_entrar_chamada(v_chamada.conversa_id, v_eu) then
    raise exception 'As chamadas estão desligadas nesta conversa.' using errcode = 'check_violation';
  end if;
  if v_chamada.situacao not in ('tocando', 'em_andamento') then
    raise exception 'Esta chamada já terminou.' using errcode = 'check_violation';
  end if;
  if plt_privado.fn_chat_chamada_dentro(p_chamada_id) >= 50 and not exists (
       select 1 from public.plt_chat_chamada_participantes p
        where p.chamada_id = p_chamada_id and p.usuario_id = v_eu
          and p.entrou_em is not null and p.saiu_em is null) then
    raise exception 'A chamada está cheia (até 50 pessoas).' using errcode = 'check_violation';
  end if;

  insert into public.plt_chat_chamada_participantes (chamada_id, usuario_id, resposta, entrou_em)
  values (p_chamada_id, v_eu, 'atendeu', now())
  on conflict (chamada_id, usuario_id) do update
     set resposta  = case when plt_chat_chamada_participantes.resposta = 'ligou' then 'ligou' else 'atendeu' end,
         entrou_em = coalesce(plt_chat_chamada_participantes.entrou_em, now()),
         saiu_em   = null;

  if v_chamada.situacao = 'tocando' and v_eu <> v_chamada.iniciada_por then
    update public.plt_chat_chamadas
       set situacao = 'em_andamento', atendida_em = now()
     where id = p_chamada_id;
  end if;

  perform plt_privado.fn_chat_chamada_avisar(p_chamada_id,
    jsonb_build_object('acao', 'atendida', 'por', v_eu, 'aparelho', left(p_aparelho, 40)));

  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
  values (v_eu, 'chat_chamada_entrou', jsonb_build_object('chamada_id', p_chamada_id));

  return plt_privado.fn_chat_chamada_resposta(p_chamada_id, v_eu, false);
end;
$$;

-- 6.2 · Iniciar (recriada da vigente, 20261201140000): ↩️ a regra da
-- auditoria ("começar segue a regra de escrever") sai — vale a configuração
-- do grupo; o tablet não recebe ligação particular; nada com as chamadas
-- desligadas.
create or replace function public.plt_fn_chat_chamada_iniciar(
  p_auth uuid, p_conversa_id bigint, p_video boolean, p_aparelho text default null)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu       uuid := plt_privado.fn_chat_chamada_pessoa(p_auth);
  v_tipo     text;
  v_nome     text;
  v_cham     text;
  v_viva     bigint;
  v_id       bigint;
  v_eu_nome  text;
  v_eu_foto  text;
  v_qtd      integer;
begin
  if v_eu is null then
    raise exception 'Entre de novo na plataforma para usar as chamadas.' using errcode = 'insufficient_privilege';
  end if;
  if p_video is null then
    raise exception 'Diga se a chamada é de voz ou de vídeo.' using errcode = 'check_violation';
  end if;
  select c.tipo, c.nome, c.chamadas into v_tipo, v_nome, v_cham
    from public.plt_chat_conversas c
    join public.plt_chat_participantes p on p.conversa_id = c.id
   where c.id = p_conversa_id and p.usuario_id = v_eu and p.saiu_em is null;
  if v_tipo is null then
    raise exception 'Você não participa desta conversa.' using errcode = 'insufficient_privilege';
  end if;
  if not coalesce((select k.chamadas_ligadas from public.plt_chat_config k where k.id = 1), false) then
    raise exception 'As chamadas estão desligadas. O administrador liga em Configurações → Chat.' using errcode = 'check_violation';
  end if;
  if not plt_privado.fn_chat_chamada_permitida(v_tipo) then
    raise exception 'Esta conversa não tem chamadas.' using errcode = 'check_violation';
  end if;
  if v_tipo = 'particular' and exists (
       select 1 from public.plt_chat_participantes o
         join public.plt_usuarios ou on ou.id = o.usuario_id
        where o.conversa_id = p_conversa_id and ou.conta_tablet) then
    raise exception 'O tablet do setor não recebe ligação particular — ele só toca nas chamadas do grupo dele.'
      using errcode = 'check_violation';
  end if;
  if v_tipo = 'particular' and not plt_privado.fn_chat_pode_escrever(p_conversa_id, v_eu) then
    raise exception 'A outra pessoa não está ativa na plataforma.' using errcode = 'check_violation';
  end if;
  if v_tipo <> 'particular' and v_cham = 'desligadas' then
    raise exception 'As chamadas estão desligadas neste grupo.' using errcode = 'check_violation';
  end if;

  select c.id into v_viva from public.plt_chat_chamadas c
   where c.conversa_id = p_conversa_id and c.situacao in ('tocando', 'em_andamento');
  if v_viva is not null then
    return public.plt_fn_chat_chamada_entrar(p_auth, v_viva, p_aparelho);
  end if;

  if not plt_privado.fn_chat_pode_ligar(p_conversa_id, v_eu) then
    raise exception 'Neste grupo, só os administradores começam chamada. Quando houver uma em andamento, você pode entrar.'
      using errcode = 'check_violation';
  end if;

  begin
    insert into public.plt_chat_chamadas (conversa_id, iniciada_por, video)
    values (p_conversa_id, v_eu, p_video)
    returning id into v_id;
  exception when unique_violation then
    select c.id into v_viva from public.plt_chat_chamadas c
     where c.conversa_id = p_conversa_id and c.situacao in ('tocando', 'em_andamento');
    return public.plt_fn_chat_chamada_entrar(p_auth, v_viva, p_aparelho);
  end;

  insert into public.plt_chat_chamada_participantes (chamada_id, usuario_id, resposta, entrou_em)
  values (v_id, v_eu, 'ligou', now());
  -- toca para quem está no grupo — inclusive a conta do tablet do setor, se
  -- ela é membro (o tablet só toca em chamada de grupo)
  insert into public.plt_chat_chamada_participantes (chamada_id, usuario_id, resposta)
  select v_id, p.usuario_id, 'tocando'
    from public.plt_chat_participantes p
    join public.plt_usuarios u on u.id = p.usuario_id and u.ativo
   where p.conversa_id = p_conversa_id and p.saiu_em is null and p.usuario_id <> v_eu;
  get diagnostics v_qtd = row_count;

  select u.nome, u.foto_caminho into v_eu_nome, v_eu_foto from public.plt_usuarios u where u.id = v_eu;
  perform plt_privado.fn_chat_chamada_avisar(v_id,
    jsonb_build_object('acao', 'tocar', 'de_id', v_eu, 'de_nome', v_eu_nome, 'de_foto', v_eu_foto,
                       'tipo_conversa', v_tipo, 'nome_conversa', v_nome),
    true);

  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
  values (v_eu, 'chat_chamada_iniciada',
          jsonb_build_object('chamada_id', v_id, 'conversa_id', p_conversa_id,
                             'video', p_video, 'chamados', v_qtd));

  return plt_privado.fn_chat_chamada_resposta(v_id, v_eu, true);
end;
$$;

-- ============================================================================
-- 2b · Dados e regras do grupo: editar (+ "chamadas") e o painel (+ criador)
-- ============================================================================

-- Mudar os dados (recriada da vigente, 20261201131000): + o campo "chamadas"
-- (só quem administra o grupo).
create or replace function public.plt_fn_chat_editar_conversa(p_conversa_id bigint, p_campos jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu      uuid := plt_privado.fn_usuario_atual();
  v_c       public.plt_chat_conversas%rowtype;
  v_novo    public.plt_chat_conversas%rowtype;
  v_chave   text;
  v_mudou   text[] := '{}';
  v_u       uuid;
  v_setores bigint[];
begin
  select * into v_c from public.plt_chat_conversas c where c.id = p_conversa_id for update;
  if not found or v_eu is null or not plt_privado.fn_chat_participa(p_conversa_id) then
    raise exception 'Você não participa desta conversa.' using errcode = 'insufficient_privilege';
  end if;
  if v_c.tipo = 'particular' then
    raise exception 'Conversa particular não tem dados para mudar.' using errcode = 'check_violation';
  end if;
  if p_campos is null or jsonb_typeof(p_campos) <> 'object' then
    raise exception 'Nada para mudar.' using errcode = 'check_violation';
  end if;
  if not plt_privado.fn_chat_pode_editar_dados(p_conversa_id, v_eu) then
    raise exception 'Só quem administra muda os dados deste grupo.' using errcode = 'insufficient_privilege';
  end if;
  v_novo := v_c;

  for v_chave in select jsonb_object_keys(p_campos) loop
    case v_chave
      when 'nome' then
        v_novo.nome := btrim(coalesce(p_campos ->> 'nome', ''));
        if char_length(v_novo.nome) not between 1 and 60 then
          raise exception 'Dê um nome (até 60 caracteres).' using errcode = 'check_violation';
        end if;
      when 'descricao' then
        v_novo.descricao := nullif(btrim(coalesce(p_campos ->> 'descricao', '')), '');
        if char_length(coalesce(v_novo.descricao, '')) > 500 then
          raise exception 'A descrição tem no máximo 500 caracteres.' using errcode = 'check_violation';
        end if;
      when 'foto_caminho' then
        v_novo.foto_caminho := nullif(p_campos ->> 'foto_caminho', '');
        if v_novo.foto_caminho is not null and split_part(v_novo.foto_caminho, '/', 1) <> p_conversa_id::text then
          raise exception 'Esta foto não é deste grupo.' using errcode = 'check_violation';
        end if;
      when 'so_admins_enviam', 'so_admins_editam', 'visibilidade', 'chamadas' then
        if v_c.tipo <> 'canal' then
          raise exception 'Esta regra só existe nos grupos.' using errcode = 'check_violation';
        end if;
        if not plt_privado.fn_chat_administra(p_conversa_id, v_eu) then
          raise exception 'Só quem administra o grupo muda as regras dele.' using errcode = 'insufficient_privilege';
        end if;
        if v_chave = 'visibilidade' then
          v_novo.visibilidade := p_campos ->> 'visibilidade';
          if v_novo.visibilidade not in ('privado', 'aberto') then
            raise exception 'Escolha se o grupo é privado ou aberto.' using errcode = 'check_violation';
          end if;
        elsif v_chave = 'chamadas' then
          v_novo.chamadas := p_campos ->> 'chamadas';
          if v_novo.chamadas is null or v_novo.chamadas not in ('todos', 'admins', 'desligadas') then
            raise exception 'Escolha quem pode iniciar chamada neste grupo.' using errcode = 'check_violation';
          end if;
        elsif jsonb_typeof(p_campos -> v_chave) <> 'boolean' then
          raise exception 'Regra num formato que o chat não aceita.' using errcode = 'check_violation';
        elsif v_chave = 'so_admins_enviam' then
          v_novo.so_admins_enviam := (p_campos ->> v_chave)::boolean;
        else
          v_novo.so_admins_editam := (p_campos ->> v_chave)::boolean;
        end if;
      when 'obrigatorio', 'publico_setores' then
        if v_c.tipo <> 'avisos' then
          raise exception 'Esta regra só existe nos canais de avisos.' using errcode = 'check_violation';
        end if;
        if not plt_privado.fn_eh_admin() then
          raise exception 'Só o administrador muda o público e a obrigação de um canal de avisos.' using errcode = 'insufficient_privilege';
        end if;
        if v_c.id = plt_privado.fn_chat_avisos_id() then
          raise exception 'Os Avisos gerais são sempre da empresa toda e obrigatórios.' using errcode = 'check_violation';
        end if;
        if v_chave = 'obrigatorio' then
          if jsonb_typeof(p_campos -> 'obrigatorio') <> 'boolean' then
            raise exception 'Regra num formato que o chat não aceita.' using errcode = 'check_violation';
          end if;
          v_novo.obrigatorio := (p_campos ->> 'obrigatorio')::boolean;
        else
          if jsonb_typeof(p_campos -> 'publico_setores') = 'null' then
            v_novo.publico_setores := null;
          elsif jsonb_typeof(p_campos -> 'publico_setores') = 'array' then
            select array_agg(distinct s.id order by s.id) into v_setores
              from jsonb_array_elements_text(p_campos -> 'publico_setores') x(v)
              join public.plt_setores s on s.id = x.v::bigint and s.ativo;
            if coalesce(cardinality(v_setores), 0) = 0 then
              raise exception 'Escolha pelo menos um setor (ou a empresa toda).' using errcode = 'check_violation';
            end if;
            v_novo.publico_setores := v_setores;
          else
            raise exception 'Público num formato que o chat não aceita.' using errcode = 'check_violation';
          end if;
        end if;
      else
        raise exception 'Campo desconhecido.' using errcode = 'check_violation';
    end case;
  end loop;

  update public.plt_chat_conversas c
     set nome = v_novo.nome, descricao = v_novo.descricao, foto_caminho = v_novo.foto_caminho,
         so_admins_enviam = v_novo.so_admins_enviam, so_admins_editam = v_novo.so_admins_editam,
         visibilidade = v_novo.visibilidade, obrigatorio = v_novo.obrigatorio,
         publico_setores = v_novo.publico_setores, chamadas = v_novo.chamadas
   where c.id = p_conversa_id;

  if v_novo.nome is distinct from v_c.nome then
    v_mudou := array_append(v_mudou, 'nome');
    perform plt_privado.fn_chat_sistema(p_conversa_id, v_eu, 'nome', jsonb_build_object('nome', v_novo.nome));
  end if;
  if v_novo.descricao is distinct from v_c.descricao then
    v_mudou := array_append(v_mudou, 'descricao');
    perform plt_privado.fn_chat_sistema(p_conversa_id, v_eu, 'descricao', jsonb_build_object('apagada', v_novo.descricao is null));
  end if;
  if v_novo.foto_caminho is distinct from v_c.foto_caminho then
    v_mudou := array_append(v_mudou, 'foto');
    if not (v_c.foto_caminho is null and exists (
              select 1 from (select m.autor_id, m.dados ->> 'acao' as acao, m.criada_em
                               from public.plt_chat_mensagens m
                              where m.conversa_id = p_conversa_id
                              order by m.id desc limit 1) u
               where u.acao = 'criou' and u.autor_id = v_eu
                 and u.criada_em > now() - interval '2 minutes')) then
      perform plt_privado.fn_chat_sistema(p_conversa_id, v_eu, 'foto', jsonb_build_object('apagada', v_novo.foto_caminho is null));
    end if;
  end if;
  if v_novo.so_admins_enviam is distinct from v_c.so_admins_enviam then
    v_mudou := array_append(v_mudou, 'so_admins_enviam');
    perform plt_privado.fn_chat_sistema(p_conversa_id, v_eu, 'so_admins_enviam', jsonb_build_object('ligado', v_novo.so_admins_enviam));
  end if;
  if v_novo.so_admins_editam is distinct from v_c.so_admins_editam then
    v_mudou := array_append(v_mudou, 'so_admins_editam');
    perform plt_privado.fn_chat_sistema(p_conversa_id, v_eu, 'so_admins_editam', jsonb_build_object('ligado', v_novo.so_admins_editam));
  end if;
  if v_novo.visibilidade is distinct from v_c.visibilidade then
    v_mudou := array_append(v_mudou, 'visibilidade');
    perform plt_privado.fn_chat_sistema(p_conversa_id, v_eu, 'visibilidade', jsonb_build_object('valor', v_novo.visibilidade));
  end if;
  if v_novo.chamadas is distinct from v_c.chamadas then
    v_mudou := array_append(v_mudou, 'chamadas');
    perform plt_privado.fn_chat_sistema(p_conversa_id, v_eu, 'chamadas', jsonb_build_object('valor', v_novo.chamadas));
  end if;
  if v_novo.obrigatorio is distinct from v_c.obrigatorio then
    v_mudou := array_append(v_mudou, 'obrigatorio');
    perform plt_privado.fn_chat_sistema(p_conversa_id, v_eu, 'obrigatorio', jsonb_build_object('ligado', v_novo.obrigatorio));
  end if;
  if v_novo.publico_setores is distinct from v_c.publico_setores then
    v_mudou := array_append(v_mudou, 'publico');
    perform plt_privado.fn_chat_sistema(p_conversa_id, v_eu, 'publico', '{}'::jsonb);
    for v_u in select u.id from public.plt_usuarios u where u.ativo loop
      if plt_privado.fn_chat_no_publico(p_conversa_id, v_u) then
        perform plt_privado.fn_chat_por_na_conversa(p_conversa_id, v_u, 'membro');
      elsif exists (select 1 from public.plt_chat_participantes p
                     where p.conversa_id = p_conversa_id and p.usuario_id = v_u
                       and p.saiu_em is null and p.papel = 'membro') then
        perform plt_privado.fn_chat_tirar_da_conversa(p_conversa_id, v_u);
      end if;
    end loop;
    perform plt_privado.fn_chat_avisar_membros(p_conversa_id);
  end if;

  if cardinality(v_mudou) = 0 then
    return public.plt_fn_chat_dados_conversa(p_conversa_id);
  end if;

  perform plt_privado.fn_chat_sinal_conversa(p_conversa_id, 'conversa_alterada',
    jsonb_build_object('conversa_id', p_conversa_id, 'nome', v_novo.nome, 'descricao', v_novo.descricao,
                       'foto_caminho', v_novo.foto_caminho, 'so_admins_enviam', v_novo.so_admins_enviam,
                       'so_admins_editam', v_novo.so_admins_editam, 'visibilidade', v_novo.visibilidade,
                       'chamadas', v_novo.chamadas,
                       'obrigatorio', plt_privado.fn_chat_obrigatorio(p_conversa_id)));
  if 'nome' = any (v_mudou) or 'foto' = any (v_mudou) then
    for v_u in select p.usuario_id from public.plt_chat_participantes p
                where p.conversa_id = p_conversa_id and p.saiu_em is null loop
      perform plt_privado.fn_chat_sinal(v_u, 'renomeada',
        jsonb_build_object('conversa_id', p_conversa_id, 'nome', v_novo.nome, 'foto_caminho', v_novo.foto_caminho));
    end loop;
  end if;
  if 'so_admins_enviam' = any (v_mudou) or 'chamadas' = any (v_mudou) then
    perform plt_privado.fn_chat_avisar_permissoes(p_conversa_id);
  end if;

  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
  values (v_eu, case when v_mudou = array['nome'] then 'chat_canal_renomeado' else 'chat_conversa_editada' end,
          jsonb_build_object('conversa_id', p_conversa_id, 'campos', to_jsonb(v_mudou)));

  return public.plt_fn_chat_dados_conversa(p_conversa_id);
end;
$$;

-- O aviso de permissão (recriada da vigente, 20261201131000): + pode_ligar.
create or replace function plt_privado.fn_chat_avisar_permissoes(p_conversa_id bigint)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_u uuid;
begin
  for v_u in
    select p.usuario_id from public.plt_chat_participantes p
      join public.plt_usuarios u on u.id = p.usuario_id and u.ativo
     where p.conversa_id = p_conversa_id and p.saiu_em is null
  loop
    perform plt_privado.fn_chat_sinal(v_u, 'permissao',
      jsonb_build_object('conversa_id', p_conversa_id,
                         'pode_escrever', plt_privado.fn_chat_pode_escrever(p_conversa_id, v_u),
                         'pode_ligar', plt_privado.fn_chat_pode_ligar(p_conversa_id, v_u)));
  end loop;
end;
$$;

-- Os dados do grupo (recriada da vigente, 20261201131000): + quem criou, as
-- chamadas do grupo e o que EU posso nelas; sai o "arquivada".
create or replace function public.plt_fn_chat_dados_conversa(p_conversa_id bigint)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu uuid := plt_privado.fn_usuario_atual();
  v_c  public.plt_chat_conversas%rowtype;
  v_p  public.plt_chat_participantes%rowtype;
begin
  if v_eu is null or not plt_privado.fn_chat_participa(p_conversa_id) then
    raise exception 'Você não participa desta conversa.' using errcode = 'insufficient_privilege';
  end if;
  select * into v_c from public.plt_chat_conversas c where c.id = p_conversa_id;
  select * into v_p from public.plt_chat_participantes p where p.conversa_id = p_conversa_id and p.usuario_id = v_eu;
  return jsonb_build_object(
    'conversa_id', v_c.id, 'tipo', v_c.tipo, 'nome', v_c.nome, 'descricao', v_c.descricao,
    'foto_caminho', v_c.foto_caminho, 'visibilidade', v_c.visibilidade,
    'so_admins_enviam', v_c.so_admins_enviam, 'so_admins_editam', v_c.so_admins_editam,
    'chamadas', v_c.chamadas,
    'criada_por', case when v_c.tipo = 'canal' then v_c.criada_por end,
    'obrigatorio', plt_privado.fn_chat_obrigatorio(v_c.id),
    'padrao', v_c.tipo = 'avisos' and v_c.id = plt_privado.fn_chat_avisos_id(),
    'criada_em', v_c.criada_em,
    'membros', (select count(*)::int from public.plt_chat_participantes x
                 where x.conversa_id = v_c.id and x.saiu_em is null),
    'administradores', (select count(*)::int from public.plt_chat_participantes x
                         where x.conversa_id = v_c.id and x.saiu_em is null and x.papel = 'administrador'),
    'membros_pagina', coalesce((select jsonb_agg(to_jsonb(x) order by x.ordem, x.nome, x.usuario_id)
                                  from public.plt_fn_chat_membros_v2(p_conversa_id) x), '[]'::jsonb),
    'publico_setores', case when v_c.tipo = 'avisos' then coalesce((
        select jsonb_agg(jsonb_build_object('id', s.id, 'nome', s.nome) order by s.ordem, s.nome)
          from public.plt_setores s where s.id = any (v_c.publico_setores)), '[]'::jsonb) end,
    'eu', jsonb_build_object(
      'papel', v_p.papel,
      'criador', v_c.tipo = 'canal' and v_c.criada_por = v_eu,
      'administra', plt_privado.fn_chat_administra(v_c.id, v_eu),
      'pode_editar', plt_privado.fn_chat_pode_editar_dados(v_c.id, v_eu),
      'pode_escrever', plt_privado.fn_chat_pode_escrever(v_c.id, v_eu),
      'pode_ligar', plt_privado.fn_chat_pode_ligar(v_c.id, v_eu),
      'pode_sair', v_c.tipo = 'canal' or (v_c.tipo = 'avisos' and not plt_privado.fn_chat_obrigatorio(v_c.id)),
      'admin_plataforma', plt_privado.fn_eh_admin()));
end;
$$;

-- ============================================================================
-- 3 · ARQUIVAR É PESSOAL E FICA (como no WhatsApp)
-- ============================================================================

-- As preferências (recriada da vigente, 20261201101000): "arquivada" =
-- arquivou e não desarquivou (a mensagem nova não tira da pasta).
create or replace function public.plt_fn_chat_preferir(
  p_conversa_id bigint,
  p_acao        text,
  p_ate         timestamptz default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu    uuid := plt_privado.fn_usuario_atual();
  v_tipo  text;
  v_qtd   integer;
  v_p     public.plt_chat_participantes%rowtype;
  v_ult   bigint;
  v_saida jsonb;
begin
  if v_eu is null or not plt_privado.fn_chat_participa(p_conversa_id) then
    raise exception 'Você não participa desta conversa.' using errcode = 'insufficient_privilege';
  end if;
  select c.tipo into v_tipo from public.plt_chat_conversas c where c.id = p_conversa_id;
  perform pg_advisory_xact_lock(hashtextextended('plt_chat_fixar:' || v_eu::text, 0));

  case p_acao
    when 'fixar' then
      if exists (select 1 from public.plt_chat_participantes p
                  where p.conversa_id = p_conversa_id and p.usuario_id = v_eu and p.fixada_em is not null) then
        null;
      else
        select count(*)::int into v_qtd from public.plt_chat_participantes p
         where p.usuario_id = v_eu and p.saiu_em is null and p.fixada_em is not null;
        if v_qtd >= 5 then
          raise exception 'Você já tem 5 conversas fixadas. Desafixe uma para fixar esta.'
            using errcode = 'check_violation';
        end if;
        update public.plt_chat_participantes p
           set fixada_em = clock_timestamp(), arquivada_ate = null
         where p.conversa_id = p_conversa_id and p.usuario_id = v_eu;
      end if;
    when 'desafixar' then
      update public.plt_chat_participantes p set fixada_em = null
       where p.conversa_id = p_conversa_id and p.usuario_id = v_eu;
    when 'arquivar' then
      if v_tipo = 'avisos' then
        raise exception 'Os Avisos gerais não se arquivam.' using errcode = 'check_violation';
      end if;
      select coalesce(max(m.id), 0) into v_ult from public.plt_chat_mensagens m where m.conversa_id = p_conversa_id;
      update public.plt_chat_participantes p set arquivada_ate = v_ult, fixada_em = null
       where p.conversa_id = p_conversa_id and p.usuario_id = v_eu;
    when 'desarquivar' then
      update public.plt_chat_participantes p set arquivada_ate = null
       where p.conversa_id = p_conversa_id and p.usuario_id = v_eu;
    when 'silenciar' then
      if p_ate is null or p_ate <= now() or (p_ate <> 'infinity' and p_ate > now() + interval '1 year') then
        raise exception 'Escolha por quanto tempo silenciar.' using errcode = 'check_violation';
      end if;
      update public.plt_chat_participantes p set silenciada_ate = p_ate
       where p.conversa_id = p_conversa_id and p.usuario_id = v_eu;
    when 'dessilenciar' then
      update public.plt_chat_participantes p set silenciada_ate = null
       where p.conversa_id = p_conversa_id and p.usuario_id = v_eu;
    when 'nao_lida' then
      update public.plt_chat_participantes p set marcada_nao_lida = true
       where p.conversa_id = p_conversa_id and p.usuario_id = v_eu;
    when 'lida' then
      update public.plt_chat_participantes p set marcada_nao_lida = false
       where p.conversa_id = p_conversa_id and p.usuario_id = v_eu and p.marcada_nao_lida;
    else
      raise exception 'Ação desconhecida.' using errcode = 'check_violation';
  end case;

  select * into v_p from public.plt_chat_participantes p
   where p.conversa_id = p_conversa_id and p.usuario_id = v_eu;
  v_saida := jsonb_build_object(
    'conversa_id', p_conversa_id,
    'fixada_em', v_p.fixada_em,
    -- SESSAO-68: arquivada é arquivada (a mensagem nova não tira da pasta)
    'arquivada', v_p.arquivada_ate is not null,
    'silenciada_ate', v_p.silenciada_ate,
    'marcada_nao_lida', v_p.marcada_nao_lida);
  perform plt_privado.fn_chat_sinal(v_eu, 'conversa_alterada', v_saida);
  return v_saida;
end;
$$;

-- O que vai ao vivo (recriada POR INTEIRO da vigente, 20261201100500): o
-- sinal pessoal leva "arquivada" = a conversa está na pasta (a tela não toca,
-- não avisa e não tira da pasta); a apagada nunca leva conteúdo.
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

-- O push da mensagem (recriada da vigente, 20261201160000): quem arquivou a
-- conversa não recebe (arquivada = para de chegar notificação).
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
     and p.arquivada_ate is null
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

-- ============================================================================
-- 5 · PÁGINAS: 10 mensagens (teto no banco) · 7 conversas (+ as fixadas)
-- ============================================================================

-- A página de mensagens (recriada da vigente, 20261201160000): ↩️ 10 por
-- página e NUNCA mais que 10, nem pedindo; "pular até a citada" passa pela
-- mesma página (o navegador pede as páginas seguintes até achar, no máximo
-- 100 mensagens para trás); a apagada não leva texto nem para o admin.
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

comment on function public.plt_fn_chat_mensagens_v2(bigint, bigint, integer, bigint) is
  'Chat 2.0: uma página de mensagens (cursor por id) com citação, reações, favorita, fixadas e ponteiros; "ouvido" no áudio; enquete, ciência e "visto por N"; "minha_resposta" na chamada. ↩️ SESSAO-68 (o dono, 02/12): 10 por página e nunca mais que 10 (o teto é do banco); pular até uma citada só até 100 mensagens para trás; a apagada não leva conteúdo para ninguém.';
revoke all on function public.plt_fn_chat_mensagens_v2(bigint, bigint, integer, bigint) from public, anon;
grant execute on function public.plt_fn_chat_mensagens_v2(bigint, bigint, integer, bigint) to authenticated;

-- A lista 2.0 (recriada da vigente, 20261201131000 — a forma muda, drop +
-- create): ↩️ 7 por página e nunca mais que 7 (as fixadas, até 5, vêm junto
-- na 1ª página); arquivada é arquivada (fica na pasta, fora do contador);
-- "arquivadas_nao_lidas" para a pasta; + as chamadas do grupo e se EU posso
-- ligar; sai o "grupo arquivado".
drop function if exists public.plt_fn_chat_conversas_v2(text, text, timestamptz, bigint, integer, bigint);
create function public.plt_fn_chat_conversas_v2(
  p_filtro      text        default 'todas',
  p_busca       text        default null,
  p_antes_em    timestamptz default null,
  p_antes_id    bigint      default null,
  p_limite      integer     default 7,
  p_conversa_id bigint      default null
)
returns table (
  conversa_id          bigint,
  tipo                 text,
  titulo               text,
  foto_caminho         text,
  outro_id             uuid,
  outro_ativo          boolean,
  papel                text,
  pode_escrever        boolean,
  administra           boolean,
  membros              integer,
  atividade_em         timestamptz,
  ultima_id            bigint,
  ultima_previa        text,
  ultima_autor_id      uuid,
  ultima_autor_nome    text,
  ultima_tipo          text,
  ultima_previa_dados  jsonb,
  ultima_apagada       boolean,
  ultima_lida_id       bigint,
  nao_lidas            integer,
  mencoes_nao_lidas    integer,
  fixada_em            timestamptz,
  arquivada            boolean,
  silenciada_ate       timestamptz,
  marcada_nao_lida     boolean,
  total_nao_lidas      integer,
  arquivadas           integer,
  so_admins_enviam     boolean,
  obrigatorio          boolean,
  arquivadas_nao_lidas integer,
  chamadas             text,
  pode_ligar           boolean
)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
#variable_conflict use_column
declare
  v_eu       uuid := plt_privado.fn_usuario_atual();
  v_filtro   text := coalesce(nullif(btrim(p_filtro), ''), 'todas');
  v_busca    text := nullif(replace(replace(plt_privado.fn_chat_sem_acento(btrim(coalesce(p_busca, ''))), '%', ''), '_', ''), '');
  v_lim      integer := least(greatest(coalesce(p_limite, 7), 1), 7);
  v_primeira boolean := p_antes_em is null and p_conversa_id is null;
  v_padrao   bigint := plt_privado.fn_chat_avisos_id();
begin
  if v_eu is null then
    raise exception 'Sessão sem cadastro ativo na plataforma.' using errcode = 'insufficient_privilege';
  end if;
  if v_filtro not in ('todas', 'nao_lidas', 'grupos', 'canais', 'particulares', 'mencoes', 'arquivadas') then
    raise exception 'Filtro desconhecido.' using errcode = 'check_violation';
  end if;

  return query
  with minhas as (
    select c.id, c.tipo, c.nome, c.criada_em, p.papel, p.ultima_lida_id,
           p.fixada_em, p.arquivada_ate, p.silenciada_ate, p.marcada_nao_lida,
           c.foto_caminho as c_foto, c.so_admins_enviam as c_so_admins,
           c.obrigatorio as c_obrig, c.chamadas as c_chamadas
      from public.plt_chat_participantes p
      join public.plt_chat_conversas c on c.id = p.conversa_id
     where p.usuario_id = v_eu
       and p.saiu_em is null
       and (p_conversa_id is null or c.id = p_conversa_id)
  ), base as (
    select mi.*, u.id as u_id, u.texto as u_texto, u.autor_id as u_autor, u.tipo as u_tipo,
           u.dados as u_dados, u.apagada_em as u_apagada,
           coalesce(u.criada_em, mi.criada_em) as atividade,
           o.id as o_id, o.nome as o_nome, o.foto_caminho as o_foto, o.ativo as o_ativo,
           coalesce(mi.silenciada_ate > now(), false) as silenciada,
           -- SESSAO-68: arquivada é arquivada (a mensagem nova não tira da pasta)
           (mi.arquivada_ate is not null) as arquivada_ef
      from minhas mi
      left join lateral (
        select m.id, m.texto, m.autor_id, m.tipo, m.dados, m.apagada_em, m.criada_em
          from public.plt_chat_mensagens m
         where m.conversa_id = mi.id
         order by m.id desc
         limit 1
      ) u on true
      left join lateral (
        select x.id, x.nome, x.foto_caminho, x.ativo
          from public.plt_chat_participantes y
          join public.plt_usuarios x on x.id = y.usuario_id
         where mi.tipo = 'particular'
           and v_busca is not null
           and y.conversa_id = mi.id
           and y.usuario_id <> v_eu
         limit 1
      ) o on true
     where mi.tipo <> 'particular' or u.id is not null or p_conversa_id is not null or mi.fixada_em is not null
  ), contadas as (
    select b.*,
           case when b.tipo = 'particular' then b.o_nome else b.nome end as tit,
           n.qtd as nl,
           mm.qtd as mn,
           ((b.silenciada or v_filtro = 'mencoes') and n.qtd > 0) as mn_contado
      from base b
      cross join lateral (
        select count(*)::int as qtd
          from (select 1
                  from public.plt_chat_mensagens m
                 where m.conversa_id = b.id
                   and m.id > b.ultima_lida_id
                   and m.autor_id is distinct from v_eu
                 limit 100) x
      ) n
      cross join lateral (
        select count(*)::int as qtd
          from (select 1
                  from public.plt_chat_mensagens m
                 where (b.silenciada or v_filtro = 'mencoes')
                   and n.qtd > 0
                   and m.conversa_id = b.id
                   and m.id > b.ultima_lida_id
                   and m.autor_id is distinct from v_eu
                   and (m.tipo = 'mencao'
                     or coalesce((m.dados ->> 'todos')::boolean, false)
                     or coalesce(m.dados -> 'mencoes' ? v_eu::text, false))
                 limit 100) y
      ) mm
  ), totais as (
    -- o contador (badge) não soma as arquivadas; a pasta diz quantas têm não lida
    select coalesce(sum(case when k.arquivada_ef then 0
                             when k.silenciada then coalesce(k.mn, 0) else k.nl end), 0)::int
             + count(*) filter (where k.marcada_nao_lida and k.nl = 0 and not k.silenciada and not k.arquivada_ef)::int as total,
           count(*) filter (where k.arquivada_ef)::int as arq,
           count(*) filter (where k.arquivada_ef and (k.nl > 0 or k.marcada_nao_lida))::int as arq_nl
      from contadas k
     where v_primeira
  ), filtradas as (
    select k.*,
           row_number() over (partition by k.fixada_em is null order by k.atividade desc, k.id desc) as rn
      from contadas k
     where (p_conversa_id is not null
            or case
                 when v_filtro = 'arquivadas' then k.arquivada_ef
                 else not k.arquivada_ef and case v_filtro
                   when 'todas'        then true
                   when 'nao_lidas'    then k.nl > 0 or k.marcada_nao_lida
                   when 'grupos'       then k.tipo = 'canal'
                   when 'canais'       then k.tipo = 'avisos'
                   when 'particulares' then k.tipo = 'particular'
                   when 'mencoes'      then k.mn > 0
                 end
               end)
       and (v_busca is null or plt_privado.fn_chat_sem_acento(coalesce(k.tit, '')) like '%' || v_busca || '%')
       and (p_conversa_id is not null
            or (v_primeira and k.fixada_em is not null and v_filtro <> 'arquivadas')
            or (k.fixada_em is null
                and (p_antes_em is null or (k.atividade, k.id) < (p_antes_em, coalesce(p_antes_id, 0)))))
  )
  select f.id,
         f.tipo,
         case when f.tipo = 'particular' then op.nome else f.nome end,
         case when f.tipo = 'particular' then op.foto_caminho else f.c_foto end,
         op.id,
         op.ativo,
         f.papel,
         plt_privado.fn_chat_pode_escrever(f.id, v_eu),
         plt_privado.fn_chat_administra(f.id, v_eu),
         (select count(*)::int from public.plt_chat_participantes x
           where x.conversa_id = f.id and x.saiu_em is null),
         f.atividade,
         f.u_id,
         case when f.u_apagada is null then left(f.u_texto, 80) end,
         f.u_autor,
         case when f.u_id is not null then coalesce(ua.nome, 'Sistema') end,
         f.u_tipo,
         case when f.u_apagada is null then plt_privado.fn_chat_previa_dados(f.u_tipo, f.u_dados) end,
         f.u_apagada is not null,
         f.ultima_lida_id,
         f.nl,
         case when f.mn_contado or f.nl = 0 then coalesce(f.mn, 0)
              else (select count(*)::int
                      from (select 1
                              from public.plt_chat_mensagens m
                             where m.conversa_id = f.id
                               and m.id > f.ultima_lida_id
                               and m.autor_id is distinct from v_eu
                               and (m.tipo = 'mencao'
                     or coalesce((m.dados ->> 'todos')::boolean, false)
                     or coalesce(m.dados -> 'mencoes' ? v_eu::text, false))
                             limit 100) z)
         end,
         f.fixada_em,
         f.arquivada_ef,
         f.silenciada_ate,
         f.marcada_nao_lida,
         case when v_primeira then (select t.total from totais t) end,
         case when v_primeira then (select t.arq from totais t) end,
         f.c_so_admins,
         f.tipo = 'avisos' and (f.c_obrig or f.id = v_padrao),
         case when v_primeira then (select t.arq_nl from totais t) end,
         f.c_chamadas,
         plt_privado.fn_chat_pode_ligar(f.id, v_eu)
    from filtradas f
    left join public.plt_usuarios ua on ua.id = f.u_autor
    left join lateral (
      select x.id, x.nome, x.foto_caminho, x.ativo
        from public.plt_chat_participantes y
        join public.plt_usuarios x on x.id = y.usuario_id
       where f.tipo = 'particular'
         and y.conversa_id = f.id
         and y.usuario_id <> v_eu
       limit 1
    ) op on true
   where f.fixada_em is not null and p_conversa_id is null and v_primeira
      or f.rn <= v_lim
      or p_conversa_id is not null
   order by (f.fixada_em is null), f.fixada_em, f.atividade desc, f.id desc;
end;
$$;

comment on function public.plt_fn_chat_conversas_v2(text, text, timestamptz, bigint, integer, bigint) is
  'Chat 2.0: a lista de conversas — as fixadas (até 5, ordem de fixação) na 1ª página + a página (cursor atividade+id), filtros, busca pelo nome; a 1ª página traz o total do badge e as arquivadas. ↩️ SESSAO-68 (o dono, 02/12): 7 por página e nunca mais que 7; arquivada é arquivada (fica na pasta, fora do contador; arquivadas_nao_lidas para a pasta); + chamadas do grupo e pode_ligar.';
revoke all on function public.plt_fn_chat_conversas_v2(text, text, timestamptz, bigint, integer, bigint) from public, anon;
grant execute on function public.plt_fn_chat_conversas_v2(text, text, timestamptz, bigint, integer, bigint) to authenticated;

-- ============================================================================
-- 4 · FIGURINHAS SÓ DENTRO DA PLATAFORMA
-- ============================================================================

-- Pode ler o arquivo da figurinha? (o link assinado passa por aqui) — quem
-- VÊ a figurinha (a regra única da SESSAO-62: criou, tem, pacote da empresa
-- ou dele, mensagem numa conversa em que está).
create or replace function plt_privado.fn_chat_figurinha_pode_ler(p_nome text)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select p_nome ~ '^figurinhas/[0-9a-f]{64}\.webp$'
     and exists (select 1 from public.plt_chat_figurinhas f
                  where f.sha256 = substring(p_nome from 12 for 64)
                    and plt_privado.fn_chat_figurinha_visivel(f.id, plt_privado.fn_usuario_atual()));
$$;

do $$
begin
  if to_regclass('storage.buckets') is not null then
    -- o armário fica PRIVADO (o dono: "só dentro da plataforma")
    update storage.buckets set public = false where id = 'plt-figurinhas' and public;
  end if;
  if to_regclass('storage.objects') is not null then
    drop policy if exists plt_figurinhas_ler on storage.objects;
    create policy plt_figurinhas_ler on storage.objects
      for select to authenticated
      using (bucket_id = 'plt-figurinhas' and (select plt_privado.fn_chat_figurinha_pode_ler(name)));
  end if;
end;
$$;

-- A limpeza das figurinhas sem dono: UMA VEZ POR SEMANA, aos sábados de
-- madrugada (o dono, 02/12) — 04:40 UTC de sábado = 01:40 de Brasília.
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    if exists (select 1 from cron.job where jobname = 'plt-chat-figurinhas-limpar') then
      perform cron.unschedule('plt-chat-figurinhas-limpar');
    end if;
    perform cron.schedule('plt-chat-figurinhas-limpar', '40 4 * * 6',
      'select plt_privado.fn_chat_figurinhas_limpeza_relogio()');
  end if;
end;
$$;

-- ============================================================================
-- 7 · GRAVAÇÃO PARA E-MAIL DE FORA: O CÓDIGO DE CONFIRMAÇÃO
-- ============================================================================
create table if not exists public.plt_chat_gravacao_codigos (
  id            bigint generated always as identity primary key,
  usuario_id    uuid        not null references public.plt_usuarios (id) on delete cascade,
  chamada_id    bigint      not null references public.plt_chat_chamadas (id),
  email         text        not null,
  resumo        text        not null,
  criado_em     timestamptz not null default now(),
  expira_em     timestamptz not null,
  erros         smallint    not null default 0,
  confirmado_em timestamptz,
  constraint plt_chat_gravacao_codigos_email_ck check (char_length(email) between 6 and 254 and email = lower(email)),
  constraint plt_chat_gravacao_codigos_resumo_ck check (resumo ~ '^[0-9a-f]{64}$'),
  constraint plt_chat_gravacao_codigos_erros_ck check (erros between 0 and 5),
  constraint plt_chat_gravacao_codigos_horas_ck check (expira_em > criado_em and (confirmado_em is null or confirmado_em >= criado_em))
);
create index if not exists plt_chat_gravacao_codigos_usuario_idx on public.plt_chat_gravacao_codigos (usuario_id, criado_em desc);
create index if not exists plt_chat_gravacao_codigos_chamada_idx on public.plt_chat_gravacao_codigos (chamada_id);
alter table public.plt_chat_gravacao_codigos enable row level security;
revoke all on table public.plt_chat_gravacao_codigos from public, anon, authenticated;
comment on table public.plt_chat_gravacao_codigos is
  'SESSAO-68 (o dono, 02/12): o código de 6 dígitos que confirma um e-mail de FORA da Domoby antes de gravar a chamada para ele. Guarda só o resumo (sha-256 de chamada:e-mail:código), vale 10 min, até 5 tentativas, só para aquela chamada e aquela pessoa. É também a régua do limite por pessoa (2 pedidos por janela; a janela cresce 30 s a cada 2 falhas). Só as portas da função chat-gravacao (chave de serviço) leem e gravam. Os códigos de mais de 2 dias da pessoa saem quando ela pede outro.';

-- A régua do limite de uma pessoa (o dono: "duas confirmações a cada 30 s;
-- os 30 aumentam de 30 em 30 a cada 2 erros ou tempo ultrapassado, voltando a
-- 30 toda 00 h ou se ele confirmar o e-mail da chamada"). Conta a partir do
-- que vier por último: a meia-noite de Brasília de hoje ou a última
-- confirmação. Falha = cada código errado + cada código que venceu sem uso.
create or replace function plt_privado.fn_chat_codigo_limite(p_eu uuid)
returns table (janela_s integer, falhas integer, pode_pedir_em timestamptz)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  with ref as (
    select greatest(
             (date_trunc('day', now() at time zone 'America/Sao_Paulo')) at time zone 'America/Sao_Paulo',
             coalesce((select max(k.confirmado_em) from public.plt_chat_gravacao_codigos k
                        where k.usuario_id = p_eu), '-infinity'::timestamptz)) as r
  ), f as (
    select coalesce(sum(k.erros
                        + case when k.confirmado_em is null and k.expira_em <= now() and k.erros < 5 then 1 else 0 end), 0)::int as n
      from public.plt_chat_gravacao_codigos k, ref
     where k.usuario_id = p_eu and k.criado_em >= ref.r
  ), j as (
    select (30 + 30 * (f.n / 2))::int as s, f.n from f
  )
  select j.s, j.n,
         (select x.criado_em + make_interval(secs => j.s)
            from (select k.criado_em from public.plt_chat_gravacao_codigos k, ref
                   where k.usuario_id = p_eu and k.criado_em >= ref.r
                     and k.criado_em > now() - make_interval(secs => j.s)
                   order by k.criado_em desc
                   offset 1 limit 1) x)
    from j;
$$;

-- O estado do limite em segundos (o que a tela mostra: "peça de novo em 42 s").
create or replace function plt_privado.fn_chat_codigo_estado(p_eu uuid)
returns jsonb
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select jsonb_build_object(
    'janela_s', l.janela_s,
    'falhas', l.falhas,
    'espera_s', greatest(0, ceil(extract(epoch from (coalesce(l.pode_pedir_em, now()) - now()))))::int)
    from plt_privado.fn_chat_codigo_limite(p_eu) l;
$$;

-- E-mail de quem grava é de fora? (a mesma régua da gravação)
create or replace function plt_privado.fn_chat_email_externo(p_email text)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select split_part(lower(btrim(p_email)), '@', 2)
         <> coalesce((select g.dominio_empresa from public.plt_chat_gravacao_config g where g.id = 1), 'domoby.com.br');
$$;

-- 7.1 · Pedir o código (só a função chat-gravacao, depois de conferir o
-- login): confere a chamada, o e-mail e o LIMITE; grava o resumo (a função
-- manda o código para o e-mail pela automação). Devolve {ok, codigo_id,
-- expira_em, ...estado} ou {ok: false, motivo: 'espera', ...estado}.
create or replace function public.plt_fn_chat_gravacao_codigo_pedir(
  p_auth uuid, p_chamada_id bigint, p_email text, p_resumo text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu      uuid := plt_privado.fn_chat_chamada_pessoa(p_auth);
  v_email   text := lower(btrim(coalesce(p_email, '')));
  v_cfg     public.plt_chat_gravacao_config%rowtype;
  v_ch      public.plt_chat_chamadas%rowtype;
  v_pode    timestamptz;
  v_id      bigint;
  v_expira  timestamptz;
begin
  if v_eu is null then
    raise exception 'Entre de novo na plataforma para gravar.' using errcode = 'insufficient_privilege';
  end if;
  if not coalesce((select plt_privado.fn_chat_recursos() ->> 'gravacao')::boolean, false) then
    raise exception 'A gravação está desligada. O administrador liga em Configurações → Chat.' using errcode = 'check_violation';
  end if;
  select * into v_ch from public.plt_chat_chamadas c where c.id = p_chamada_id;
  if v_ch.id is null or not exists (
       select 1 from public.plt_chat_chamada_participantes p
        where p.chamada_id = p_chamada_id and p.usuario_id = v_eu
          and p.entrou_em is not null and p.saiu_em is null) then
    raise exception 'Entre na chamada para gravar.' using errcode = 'insufficient_privilege';
  end if;
  if v_ch.situacao <> 'em_andamento' then
    raise exception 'Só dá para gravar uma chamada em andamento.' using errcode = 'check_violation';
  end if;
  if length(v_email) > 254 or v_email !~ '^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$' then
    raise exception 'Confira o e-mail: ele não parece um endereço válido.' using errcode = 'check_violation';
  end if;
  if not plt_privado.fn_chat_email_externo(v_email) then
    raise exception 'E-mail da Domoby não precisa de código.' using errcode = 'check_violation';
  end if;
  select * into v_cfg from public.plt_chat_gravacao_config where id = 1;
  if not v_cfg.permitir_externo then
    raise exception 'O administrador não permite enviar gravações para e-mail de fora da empresa.' using errcode = 'check_violation';
  end if;
  if p_resumo is null or p_resumo !~ '^[0-9a-f]{64}$' then
    raise exception 'Código num formato que o chat não aceita.' using errcode = 'check_violation';
  end if;

  -- um pedido por vez por pessoa (duas abas não furam o limite)
  perform pg_advisory_xact_lock(hashtextextended('plt_chat_codigo:' || v_eu::text, 0));
  select l.pode_pedir_em into v_pode from plt_privado.fn_chat_codigo_limite(v_eu) l;
  if v_pode is not null and v_pode > now() then
    return jsonb_build_object('ok', false, 'motivo', 'espera') || plt_privado.fn_chat_codigo_estado(v_eu);
  end if;

  delete from public.plt_chat_gravacao_codigos k
   where k.usuario_id = v_eu and k.criado_em < now() - interval '2 days';
  v_expira := now() + interval '10 minutes';
  insert into public.plt_chat_gravacao_codigos (usuario_id, chamada_id, email, resumo, expira_em)
  values (v_eu, p_chamada_id, v_email, p_resumo, v_expira)
  returning id into v_id;

  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
  values (v_eu, 'chat_gravacao_codigo_pedido',
          jsonb_build_object('chamada_id', p_chamada_id, 'email', v_email));

  return jsonb_build_object('ok', true, 'codigo_id', v_id, 'expira_em', v_expira)
         || plt_privado.fn_chat_codigo_estado(v_eu);
end;
$$;

-- 7.2 · Conferir o código digitado (a função manda o resumo do que a pessoa
-- digitou). Errado conta como falha; 5 erros queimam o código. Certo:
-- confirma o e-mail SÓ para aquela chamada e volta o limite a 30 s.
create or replace function public.plt_fn_chat_gravacao_codigo_conferir(
  p_auth uuid, p_chamada_id bigint, p_email text, p_resumo text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu    uuid := plt_privado.fn_chat_chamada_pessoa(p_auth);
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_k     public.plt_chat_gravacao_codigos%rowtype;
begin
  if v_eu is null then
    raise exception 'Entre de novo na plataforma para gravar.' using errcode = 'insufficient_privilege';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('plt_chat_codigo:' || v_eu::text, 0));
  select * into v_k from public.plt_chat_gravacao_codigos k
   where k.usuario_id = v_eu and k.chamada_id = p_chamada_id and k.email = v_email
     and k.confirmado_em is null
   order by k.id desc limit 1
   for update;
  if v_k.id is null then
    return jsonb_build_object('ok', false, 'motivo', 'sem_codigo') || plt_privado.fn_chat_codigo_estado(v_eu);
  end if;
  if v_k.erros >= 5 then
    return jsonb_build_object('ok', false, 'motivo', 'esgotado') || plt_privado.fn_chat_codigo_estado(v_eu);
  end if;
  if v_k.expira_em <= now() then
    return jsonb_build_object('ok', false, 'motivo', 'vencido') || plt_privado.fn_chat_codigo_estado(v_eu);
  end if;
  if p_resumo is null or p_resumo <> v_k.resumo then
    update public.plt_chat_gravacao_codigos set erros = erros + 1 where id = v_k.id;
    return jsonb_build_object('ok', false, 'motivo', case when v_k.erros + 1 >= 5 then 'esgotado' else 'errado' end,
                              'restam', greatest(0, 4 - v_k.erros))
           || plt_privado.fn_chat_codigo_estado(v_eu);
  end if;
  update public.plt_chat_gravacao_codigos set confirmado_em = now() where id = v_k.id;
  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
  values (v_eu, 'chat_gravacao_email_confirmado',
          jsonb_build_object('chamada_id', p_chamada_id, 'email', v_email));
  return jsonb_build_object('ok', true) || plt_privado.fn_chat_codigo_estado(v_eu);
end;
$$;

-- 7.3 · O estado do limite (a janela "Gravar" mostra quanto falta).
create or replace function public.plt_fn_chat_gravacao_codigo_estado(p_auth uuid)
returns jsonb
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select plt_privado.fn_chat_codigo_estado(plt_privado.fn_chat_chamada_pessoa(p_auth));
$$;

-- 7.4 · Iniciar a gravação (recriada da vigente, 20261201150000): a chave
-- "Gravação" ligada; e-mail de fora só com o código confirmado NESTA chamada
-- por ESTA pessoa (o "confirmar" da tela não vale mais — p_confirmou_externo
-- fica na assinatura só para a função de hoje não quebrar).
create or replace function public.plt_fn_chat_gravacao_iniciar(
  p_auth uuid, p_chamada_id bigint, p_destino text default null, p_confirmou_externo boolean default false)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu       uuid := plt_privado.fn_chat_chamada_pessoa(p_auth);
  v_chamada  public.plt_chat_chamadas%rowtype;
  v_cfg      public.plt_chat_gravacao_config%rowtype;
  v_destino  text;
  v_externo  boolean;
  v_velha    bigint;
  v_id       bigint;
  v_nome     text;
begin
  if v_eu is null then
    raise exception 'Entre de novo na plataforma para gravar.' using errcode = 'insufficient_privilege';
  end if;
  if not coalesce((select plt_privado.fn_chat_recursos() ->> 'gravacao')::boolean, false) then
    raise exception 'A gravação está desligada. O administrador liga em Configurações → Chat.' using errcode = 'check_violation';
  end if;
  select * into v_chamada from public.plt_chat_chamadas where id = p_chamada_id for update;
  if v_chamada.id is null or not exists (
       select 1 from public.plt_chat_participantes p
        where p.conversa_id = v_chamada.conversa_id and p.usuario_id = v_eu and p.saiu_em is null) then
    raise exception 'Você não participa desta conversa.' using errcode = 'insufficient_privilege';
  end if;
  if v_chamada.situacao <> 'em_andamento' then
    raise exception 'Só dá para gravar uma chamada em andamento.' using errcode = 'check_violation';
  end if;
  if not exists (
       select 1 from public.plt_chat_chamada_participantes p
        where p.chamada_id = p_chamada_id and p.usuario_id = v_eu
          and p.entrou_em is not null and p.saiu_em is null) then
    raise exception 'Entre na chamada para gravar.' using errcode = 'check_violation';
  end if;

  select * into v_cfg from public.plt_chat_gravacao_config where id = 1;
  v_destino := lower(btrim(coalesce(nullif(btrim(p_destino), ''), v_cfg.email_padrao)));
  if length(v_destino) > 254
     or v_destino !~ '^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$' then
    raise exception 'Confira o e-mail: ele não parece um endereço válido.' using errcode = 'check_violation';
  end if;
  v_externo := split_part(v_destino, '@', 2) <> v_cfg.dominio_empresa;
  if v_externo and not v_cfg.permitir_externo then
    raise exception 'O administrador não permite enviar gravações para e-mail de fora da empresa.'
      using errcode = 'check_violation';
  end if;
  if v_externo and not exists (
       select 1 from public.plt_chat_gravacao_codigos k
        where k.usuario_id = v_eu and k.chamada_id = p_chamada_id and k.email = v_destino
          and k.confirmado_em is not null) then
    raise exception 'Este e-mail não é da Domoby: digite o código que mandamos para ele.' using errcode = 'check_violation';
  end if;

  select g.id into v_velha
    from public.plt_chat_gravacoes g
   where g.chamada_id = p_chamada_id and g.situacao = 'gravando'
     and not exists (
       select 1 from public.plt_chat_chamada_participantes p
        where p.chamada_id = p_chamada_id and p.usuario_id = g.gravada_por
          and p.entrou_em is not null and p.saiu_em is null);
  if v_velha is not null then
    update public.plt_chat_gravacoes set situacao = 'falhou', parou_em = now() where id = v_velha;
    perform plt_privado.fn_chat_gravacao_avisar(v_velha, 'parou');
  end if;

  begin
    insert into public.plt_chat_gravacoes (chamada_id, gravada_por, video, destino)
    values (p_chamada_id, v_eu, v_chamada.video, v_destino)
    returning id into v_id;
  exception when unique_violation then
    select u.nome into v_nome
      from public.plt_chat_gravacoes g join public.plt_usuarios u on u.id = g.gravada_por
     where g.chamada_id = p_chamada_id and g.situacao = 'gravando';
    raise exception '% já está gravando esta chamada.', coalesce(v_nome, 'Alguém') using errcode = 'check_violation';
  end;

  perform plt_privado.fn_chat_gravacao_avisar(v_id, 'comecou');

  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
  values (v_eu, 'chat_gravacao_iniciada',
          jsonb_build_object('gravacao_id', v_id, 'chamada_id', p_chamada_id,
                             'conversa_id', v_chamada.conversa_id, 'destino', v_destino,
                             'externo', v_externo, 'video', v_chamada.video));

  return jsonb_build_object(
    'gravacao_id',  v_id,
    'chamada_id',   p_chamada_id,
    'conversa_id',  v_chamada.conversa_id,
    'video',        v_chamada.video,
    'destino',      v_destino,
    'externo',      v_externo,
    'email_padrao', v_cfg.email_padrao,
    'iniciada_em',  (select g.iniciada_em from public.plt_chat_gravacoes g where g.id = v_id),
    'titulo',       plt_privado.fn_chat_gravacao_titulo(v_chamada.conversa_id),
    'eu_nome',      (select u.nome from public.plt_usuarios u where u.id = v_eu));
end;
$$;

-- ============================================================================
-- 8 · AS CHAVES DE CONFIGURAÇÕES → CHAT
-- ============================================================================

-- A configuração do chat (recriada da vigente, 20261201131000): + as três chaves.
create or replace function public.plt_fn_chat_config()
returns jsonb
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select jsonb_build_object(
    'criar_grupos', coalesce((select k.criar_grupos from public.plt_chat_config k where k.id = 1), 'todos'),
    'pode_criar_grupo', plt_privado.fn_chat_pode_criar_grupo(),
    'sou_admin', plt_privado.fn_eh_admin(),
    'recursos', plt_privado.fn_chat_recursos())
  where plt_privado.fn_usuario_atual() is not null;
$$;

-- Ligar uma chave: SÓ a função do servidor, depois de conferir que o segredo
-- da conta externa existe e responde (chamadas → chat-chamada; gravação →
-- chat-gravacao; avisos → chat-push). Confere que quem pediu é administrador.
create or replace function public.plt_fn_chat_recurso_ligar(p_auth uuid, p_recurso text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu uuid;
begin
  select u.id into v_eu from public.plt_usuarios u
   where u.auth_user_id = p_auth and u.ativo and u.papel = 'admin' limit 1;
  if v_eu is null then
    raise exception 'Só o administrador liga as chaves do chat.' using errcode = 'insufficient_privilege';
  end if;
  case p_recurso
    when 'chamadas' then
      update public.plt_chat_config set chamadas_ligadas = true, atualizado_em = now(), atualizado_por = v_eu where id = 1;
    when 'gravacao' then
      if not coalesce((select k.chamadas_ligadas from public.plt_chat_config k where k.id = 1), false) then
        raise exception 'Ligue as chamadas antes da gravação.' using errcode = 'check_violation';
      end if;
      update public.plt_chat_config set gravacao_ligada = true, atualizado_em = now(), atualizado_por = v_eu where id = 1;
    when 'avisos' then
      update public.plt_chat_push_config set ligado = true, atualizado_em = now() where id = 1;
    else
      raise exception 'Chave desconhecida.' using errcode = 'check_violation';
  end case;
  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
  values (v_eu, 'chat_recurso_ligado', jsonb_build_object('recurso', p_recurso));
  return plt_privado.fn_chat_recursos();
end;
$$;

-- Desligar uma chave: o administrador, direto (desligar não depende de conta
-- externa). Desligar as chamadas desliga a gravação junto.
create or replace function public.plt_fn_chat_recurso_desligar(p_recurso text)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_eu uuid := plt_privado.fn_usuario_atual();
begin
  if v_eu is null or not plt_privado.fn_eh_admin() then
    raise exception 'Só o administrador desliga as chaves do chat.' using errcode = 'insufficient_privilege';
  end if;
  case p_recurso
    when 'chamadas' then
      update public.plt_chat_config set chamadas_ligadas = false, gravacao_ligada = false,
                                        atualizado_em = now(), atualizado_por = v_eu where id = 1;
    when 'gravacao' then
      update public.plt_chat_config set gravacao_ligada = false, atualizado_em = now(), atualizado_por = v_eu where id = 1;
    when 'avisos' then
      update public.plt_chat_push_config set ligado = false, atualizado_em = now() where id = 1;
    else
      raise exception 'Chave desconhecida.' using errcode = 'check_violation';
  end case;
  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
  values (v_eu, 'chat_recurso_desligado', jsonb_build_object('recurso', p_recurso));
  return plt_privado.fn_chat_recursos();
end;
$$;

-- ============================================================================
-- 9 · A BUSCA (portão de qualidade): por janelas, da mais nova para trás
-- ============================================================================
-- Recriada da vigente (20261201101000) — mesma forma. Medida no ensaio ×100,
-- a busca geral de uma palavra comum passava do teto da Lei (mediana 155 ms,
-- p90 554 ms): o índice acha TODAS as mensagens com a palavra e o banco relê
-- cada uma para ordenar. Agora a busca anda por JANELAS de número de mensagem
-- (500, depois o dobro…), da mais nova para trás: em cada janela o índice da
-- palavra e o da chave primária se cruzam e o banco relê só o que cai nela; para
-- quando tem a página (20). A resposta é a MESMA (as mais novas primeiro).
create or replace function public.plt_fn_chat_buscar(
  p_termo       text,
  p_conversa_id bigint  default null,
  p_antes_id    bigint  default null,
  p_limite      integer default 20
)
returns table (
  mensagem_id     bigint,
  conversa_id     bigint,
  conversa_tipo   text,
  conversa_titulo text,
  autor_id        uuid,
  autor_nome      text,
  tipo            text,
  texto           text,
  criada_em       timestamptz
)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
#variable_conflict use_column
declare
  v_eu      uuid := plt_privado.fn_usuario_atual();
  v_q       tsquery := plt_privado.fn_chat_consulta_busca(p_termo);
  v_minhas  bigint[];
  v_lim     integer := least(greatest(coalesce(p_limite, 20), 1), 50);
  v_achou   integer := 0;
  v_n       integer;
  v_topo    bigint;
  v_piso    bigint;
  v_janela  bigint := 500;
begin
  if v_eu is null then
    raise exception 'Sessão sem cadastro ativo na plataforma.' using errcode = 'insufficient_privilege';
  end if;
  if v_q is null then
    raise exception 'Digite pelo menos 2 letras de uma palavra para buscar.' using errcode = 'check_violation';
  end if;
  if p_conversa_id is not null then
    if not plt_privado.fn_chat_participa(p_conversa_id) then
      raise exception 'Você não participa desta conversa.' using errcode = 'insufficient_privilege';
    end if;
    v_minhas := array[p_conversa_id];
  else
    v_minhas := array(select plt_privado.fn_chat_minhas_conversas());
  end if;

  -- numa conversa só, o índice da conversa já anda na ordem certa: a página sai direto
  if p_conversa_id is not null then
    v_janela := null;
  end if;
  v_topo := coalesce(p_antes_id, (select max(m.id) + 1 from public.plt_chat_mensagens m));
  v_piso := (select min(m.id) from public.plt_chat_mensagens m);
  if v_topo is null or v_piso is null then
    return;
  end if;

  while v_achou < v_lim and v_topo > v_piso loop
    return query
    select m.id, m.conversa_id, c.tipo,
           case when c.tipo = 'particular' then o.nome else c.nome end,
           m.autor_id, coalesce(u.nome, 'Sistema'), m.tipo, left(m.texto, 200), m.criada_em
      from public.plt_chat_mensagens m
      join public.plt_chat_conversas c on c.id = m.conversa_id
      left join public.plt_usuarios u on u.id = m.autor_id
      left join lateral (
        select x.nome from public.plt_chat_participantes y
          join public.plt_usuarios x on x.id = y.usuario_id
         where c.tipo = 'particular' and y.conversa_id = c.id and y.usuario_id <> v_eu
         limit 1) o on true
     where m.apagada_em is null
       and to_tsvector('portuguese', plt_privado.fn_chat_sem_acento(m.texto)) @@ v_q
       and m.conversa_id = any (v_minhas)
       and m.id < v_topo
       and (v_janela is null or m.id >= v_topo - v_janela)
     order by m.id desc
     limit v_lim - v_achou;
    get diagnostics v_n = row_count;
    v_achou := v_achou + v_n;
    exit when v_janela is null;
    v_topo := v_topo - v_janela;
    v_janela := v_janela * 2;
  end loop;
end;
$$;
comment on function public.plt_fn_chat_buscar(text, bigint, bigint, integer) is
  'Chat 2.0: a busca das mensagens (as de todas as minhas conversas, ou de uma) por palavras em português sem acento, as mais novas primeiro, cursor por id, 20 por página (teto 50). ↩️ SESSAO-68 (portão): anda por janelas de id (500, dobrando; numa conversa só, a página sai direto pelo índice da conversa) — o índice da palavra cruza com o da chave e o banco relê só o que cai na janela; para ao completar a página.';
revoke all on function public.plt_fn_chat_buscar(text, bigint, bigint, integer) from public, anon;
grant execute on function public.plt_fn_chat_buscar(text, bigint, bigint, integer) to authenticated;

-- ============================================================================
-- Permissões
-- ============================================================================
revoke all on function plt_privado.fn_chat_apagar_conteudo(bigint) from public, anon, authenticated;
-- o histórico de edições e os registros de cada mensagem nunca se leem direto (só pelas portas): o
-- revoke de setembro reafirmado — nenhuma porta de fora recupera o que foi apagado
revoke all on table public.plt_chat_versoes, public.plt_chat_reacoes, public.plt_chat_favoritas, public.plt_chat_fixadas,
                    public.plt_chat_votos, public.plt_chat_ciencias, public.plt_chat_ouvidos, public.plt_chat_arquivos
  from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_recursos() from public, anon;
-- a abertura do app é "security invoker": quem tem login lê as três chaves (três sim/não, nada mais)
grant execute on function plt_privado.fn_chat_recursos() to authenticated;
revoke all on function plt_privado.fn_chat_pode_ligar(bigint, uuid) from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_pode_entrar_chamada(bigint, uuid) from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_figurinha_pode_ler(text) from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_codigo_limite(uuid) from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_codigo_estado(uuid) from public, anon, authenticated;
revoke all on function plt_privado.fn_chat_email_externo(text) from public, anon, authenticated;

revoke all on function public.plt_fn_chat_gravacao_codigo_pedir(uuid, bigint, text, text) from public, anon, authenticated;
revoke all on function public.plt_fn_chat_gravacao_codigo_conferir(uuid, bigint, text, text) from public, anon, authenticated;
revoke all on function public.plt_fn_chat_gravacao_codigo_estado(uuid) from public, anon, authenticated;
revoke all on function public.plt_fn_chat_recurso_ligar(uuid, text) from public, anon, authenticated;
revoke all on function public.plt_fn_chat_recurso_desligar(text) from public, anon;
grant execute on function public.plt_fn_chat_recurso_desligar(text) to authenticated;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    execute 'grant execute on function public.plt_fn_chat_gravacao_codigo_pedir(uuid, bigint, text, text) to service_role';
    execute 'grant execute on function public.plt_fn_chat_gravacao_codigo_conferir(uuid, bigint, text, text) to service_role';
    execute 'grant execute on function public.plt_fn_chat_gravacao_codigo_estado(uuid) to service_role';
    execute 'grant execute on function public.plt_fn_chat_recurso_ligar(uuid, text) to service_role';
  end if;
end;
$$;

notify pgrst, 'reload schema';

-- (a abertura do app — 7 conversas e as três chaves — segue abaixo, recriada
-- da vigente por roteiro)

-- ============================================================================
-- 5b · A abertura do app (recriada da vigente, 20261201102000, por roteiro —
--      A-97): DUAS trocas conferidas — a 1ª página do chat passa a 7 (+ as
--      fixadas) e entram as três chaves do chat ('chat_recursos').
--      md5 do corpo de origem (o da 20261201102000): d5e4f2133a293ab9b93c2658a9f2ee7c
-- ============================================================================
create or replace function public.plt_fn_abertura(
  p_rota text default null, p_meu_painel boolean default false, p_contexto jsonb default null)
returns jsonb
language plpgsql
volatile
security invoker
set search_path = public, pg_temp
as $$
declare
  v_id      uuid;
  v_perfil  jsonb;
  v_setores bigint[];
  v_ret     jsonb;
  v_ctx     jsonb := '{}'::jsonb;
begin
  select u.id,
         jsonb_build_object(
           'id', u.id, 'nome', u.nome, 'usuario', u.usuario, 'email', u.email, 'telefone', u.telefone,
           'matricula', u.matricula, 'papel', u.papel, 'senha_padrao', u.senha_padrao, 'ativo', u.ativo,
           'arquivado_em', u.arquivado_em, 'tema', u.tema, 'foto_caminho', u.foto_caminho,
           'modulos', u.modulos, 'super_admin', u.super_admin,
           -- SESSAO-36: a conta de tablet vive só no /tablet; o liga/desliga do auxílio
           'conta_tablet', u.conta_tablet, 'pode_auxiliar', u.pode_auxiliar)
    into v_id, v_perfil
    from public.plt_usuarios u
   where u.auth_user_id = auth.uid() and u.ativo
   limit 1;

  -- O instante da leitura: o canal pessoal entra pedindo a reprise desde aqui
  -- (nada que saia entre ler e ouvir se perde).
  v_ret := jsonb_build_object('agora_ms', floor(extract(epoch from clock_timestamp()) * 1000)::bigint);
  if v_id is null then
    return v_ret || jsonb_build_object('perfil', null, 'vinculos', '[]'::jsonb);
  end if;

  if p_rota is not null and length(p_rota) > 300 then
    p_rota := left(p_rota, 300);
  end if;

  select coalesce(array_agg(us.setor_id order by us.setor_id), '{}') into v_setores
    from public.plt_usuario_setores us where us.usuario_id = v_id;

  v_ret := v_ret || jsonb_build_object(
    'perfil', v_perfil,
    'vinculos', coalesce((
      select jsonb_agg(jsonb_build_object(
               'setor_id', us.setor_id, 'lider_do_setor', us.lider_do_setor,
               'setor', case when s.id is null then null
                             else jsonb_build_object('id', s.id, 'nome', s.nome, 'codigo', s.codigo) end)
             order by us.setor_id)
        from public.plt_usuario_setores us
        left join public.plt_setores s on s.id = us.setor_id
       where us.usuario_id = v_id), '[]'::jsonb),
    'setores', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', s.id, 'codigo', s.codigo, 'nome', s.nome, 'papel_no_fluxo', s.papel_no_fluxo,
               'ordem', s.ordem, 'ativo', s.ativo, 'limite_execucoes_por_pessoa', s.limite_execucoes_por_pessoa,
               'modo_delegacao', s.modo_delegacao, 'qualidade_envio_tipos', s.qualidade_envio_tipos,
               'qualidade_recebimento_tipos', s.qualidade_recebimento_tipos)
             order by s.ordem, s.id)
        from public.plt_setores s where s.ativo), '[]'::jsonb),
    'avisos', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', a.id, 'tipo', a.tipo, 'titulo', a.titulo, 'corpo', a.corpo, 'card_id', a.card_id,
               'lida_em', a.lida_em, 'criada_em', a.criada_em)
             order by a.criada_em desc, a.id desc)
        from (select n.id, n.tipo, n.titulo, n.corpo, n.card_id, n.lida_em, n.criada_em
                from public.plt_notificacoes n
               where n.destinatario_id = v_id
               order by n.criada_em desc, n.id desc limit 20) a), '[]'::jsonb),
    'conversas', coalesce((
      select jsonb_agg(to_jsonb(c) - 'ordinality' order by c.ordinality)
        -- ↩️ SESSAO-68 (o dono, 02/12): as fixadas (até 5) + 7 (o teto é do banco)
        from public.plt_fn_chat_conversas_v2('todas', null::text, null::timestamptz, null::bigint, 7, null::bigint) with ordinality as c), '[]'::jsonb),
    -- SESSAO-68: as três chaves do chat (Chamadas, Gravação, Avisos com o
    -- sistema fechado) — desligada = nenhum botão e nenhum pedaço baixado
    'chat_recursos', plt_privado.fn_chat_recursos(),
    'tarefas', coalesce((
      select jsonb_agg(to_jsonb(t) order by t.criada_em, t.id)
        from (select tt.id, tt.titulo, tt.descricao, tt.card_id, tt.setor_id, tt.responsavel_id, tt.criada_por_id,
                     tt.delegacao, tt.situacao, tt.prazo, tt.iniciada_em, tt.concluida_em, tt.criada_em,
                     tt.tarefa_mae_id, tt.origem, tt.evento_referencia_id, tt.privada, tt.tempo_acumulado
                from public.plt_tarefas tt
               where tt.responsavel_id = v_id and tt.situacao <> 'concluida' and tt.tarefa_mae_id is null) t), '[]'::jsonb),
    'execucoes', coalesce((
      select jsonb_agg(to_jsonb(x) order by x.iniciou_em, x.evento_inicio_id)
        from public.plt_fn_minhas_execucoes() x), '[]'::jsonb),
    -- SESSAO-38 (D-172): a régua do tempo útil (o horário de cada setor e as
    -- pausas de setor) — o card conta só o expediente, no aparelho
    'regua_tempo', public.plt_fn_regua_tempo(),
    -- migration 80: os catálogos que os quadros, o PCP, os pedidos e a janela
    -- do card usam (antes: 2 leituras a mais ao abrir qualquer um deles)
    'etiquetas', coalesce((
      select jsonb_agg(jsonb_build_object('id', e.id, 'nome', e.nome, 'cor', e.cor, 'arquivada_em', e.arquivada_em)
             order by e.nome)
        from public.plt_etiquetas e), '[]'::jsonb),
    'campos', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', c.id, 'nome', c.nome, 'tipo', c.tipo, 'opcoes', c.opcoes, 'em_pecas', c.em_pecas,
               'em_pedidos', c.em_pedidos, 'em_avulsos', c.em_avulsos, 'arquivado_em', c.arquivado_em)
             order by c.nome)
        from public.plt_campos c), '[]'::jsonb));

  if p_meu_painel then
    v_ret := v_ret || jsonb_build_object('meu_painel', jsonb_build_object(
      'cards', coalesce((
        select jsonb_agg(to_jsonb(c) order by c.desde nulls last, c.id)
          from (select cc.id, cc.tipo, cc.pedido_id, cc.card_pai_id, cc.item_seq, cc.item_codigo, cc.item_descricao,
                       cc.indice_unidade, cc.total_unidades, cc.setor_atual_id, cc.etapa_atual_id, cc.desde,
                       cc.executor_atual_id, cc.responsavel_id, cc.delegado_em, cc.qualidade_atual, cc.concluido_em,
                       cc.pausado_em, cc.liberado_completo_em, cc.produto_tiny_id, cc.etiquetas, cc.parecer_pendente_id
                  from public.plt_cards cc
                 where cc.responsavel_id = v_id and cc.concluido_em is null and cc.arquivado_em is null) c), '[]'::jsonb),
      'setores_chave', array_to_string(v_setores, ','),
      'tarefas_sistema', case when cardinality(v_setores) = 0 then '[]'::jsonb else coalesce((
        select jsonb_agg(to_jsonb(t) order by t.criada_em, t.id)
          from (select tt.id, tt.titulo, tt.descricao, tt.card_id, tt.setor_id, tt.responsavel_id, tt.criada_por_id,
                       tt.delegacao, tt.situacao, tt.prazo, tt.iniciada_em, tt.concluida_em, tt.criada_em,
                       tt.tarefa_mae_id, tt.origem, tt.evento_referencia_id, tt.privada, tt.tempo_acumulado
                  from public.plt_tarefas tt
                 where tt.origem = 'sistema' and tt.setor_id = any (v_setores) and tt.situacao <> 'concluida') t), '[]'::jsonb) end,
      'fila_prioridade', coalesce((select u.fila_prioridade from public.plt_usuarios u where u.id = v_id), '[]'::jsonb),
      'metas', coalesce((
        select jsonb_agg(to_jsonb(m) - 'ordinality' order by m.ordinality)
          from public.plt_fn_metas_painel(false, 20, 0) with ordinality as m), '[]'::jsonb)));
  end if;

  -- O gesto de abrir: o registro da navegação da 1ª rota (que já carimba a
  -- presença) — o que a casca gravava em duas requisições a mais. Sem rota é a
  -- releitura do perfil depois de um gesto (editar o perfil, o tema): nada a
  -- gravar — a presença já veio do próprio gesto.
  if p_rota is not null and length(btrim(p_rota)) > 0 then
    -- ↩️ SESSAO-48 (frente 5): a 1ª abertura de cada PÁGINA diz por que abriu —
    -- o navegador (navegou, atualizou, voltou; a aba descartada) e a própria
    -- plataforma (versão nova, pedaço sumido, troca de setor). Só o que o banco
    -- conhece entra na trilha; sem contexto (a tela de antes ou trocar de conta
    -- sem recarregar), '{}' como sempre — não é abertura.
    if jsonb_typeof(p_contexto) = 'object' then
      v_ctx := jsonb_build_object('abertura', true)
        || case when p_contexto->>'carga' in ('navigate', 'reload', 'back_forward', 'prerender')
                then jsonb_build_object('carga', p_contexto->>'carga') else '{}'::jsonb end
        || case when p_contexto->'descartada' = 'true'::jsonb
                then jsonb_build_object('descartada', true) else '{}'::jsonb end
        || case when p_contexto->>'recarga' in ('versao_nova', 'versao_nova_botao', 'pedaco_sumido', 'troca_setor')
                then jsonb_build_object('recarga', p_contexto->>'recarga') else '{}'::jsonb end
        || case when jsonb_typeof(p_contexto->'versao') = 'string' and (p_contexto->>'versao') ~ '^[0-9a-f]{6,40}$'
                then jsonb_build_object('versao', p_contexto->>'versao') else '{}'::jsonb end;
    end if;
    perform public.plt_fn_registrar_log('navegacao', p_rota, v_ctx);
  end if;

  return v_ret;
end;
$$;

comment on function public.plt_fn_abertura(text, boolean, jsonb) is
  'SESSAO-32 (Lei §2): a primeira abertura do app numa requisição — perfil, vínculos, setores, os 20 avisos do sino, a 1ª página do chat, a bolinha, os catálogos de etiquetas e campos, a régua do tempo e (p_meu_painel) os dados do Meu Painel; com rota, grava a navegação da 1ª tela (e a presença). SESSAO-36: conta de tablet e auxílio. SESSAO-48: p_contexto. SESSAO-60: a 1ª página do chat no formato 2.0. ↩️ SESSAO-68: 7 conversas (+ fixadas) e as três chaves do chat (chat_recursos).';
revoke all on function public.plt_fn_abertura(text, boolean, jsonb) from public, anon;
grant execute on function public.plt_fn_abertura(text, boolean, jsonb) to authenticated;

-- fim da SESSAO-68 (estrutura)
