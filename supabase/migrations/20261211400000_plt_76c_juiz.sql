-- ============================================================================
-- SESSAO-76c · O JUIZ: O QUE OS TESTES NO NAVEGADOR ACHARAM (metades A e B)
--
-- Só ESTRUTURA (funções, gatilhos, políticas): nenhuma linha existente é gravada,
-- mudada ou apagada.
--
--   1 · O envio que SAI do sistema (B-X13): as funções do servidor que mandam
--       algo para fora (o envio direto ao cliente, o "Enviar teste agora" da
--       mensagem da véspera, a ligação com a Interleads) perguntam também se
--       quem chamou está dentro de um teste do modo espião — e, se está, nada sai.
--   2 · A recusa em PORTUGUÊS na gravação direta do navegador (B-025, B-047,
--       B-057, B-058, B-070, B-077): antes de a regra da tabela recusar em inglês
--       ("new row violates row-level security policy…"), um gatilho confere a
--       MESMA regra e recusa com a frase de permissão.
--   3 · Nunca "ok, 0 linhas" calado (B-008, B-009, B-026, B-057): quem ENXERGA a
--       linha e tenta mudar ou apagar sem a permissão recebe a frase (a regra de
--       mudar/apagar passa a deixar a linha chegar ao gatilho, que decide).
--       Quem não enxerga a linha continua sem ela (para essa pessoa ela não existe).
--   4 · Tarefa para outra pessoa (B-040, B-041): "quem criou sou eu" não basta —
--       pede a permissão dos afazeres do time (no time e nos setores que a pessoa
--       gere) ou a de todos.
--   5 · A leitura das listas de disparo (B-004): sem a permissão de ver, a leitura
--       responde com a frase (antes voltava vazia).
--   6 · O aviso de erro das automações (B-082): é do dono — o público passa a ser
--       quem recebe os avisos do sistema, e o texto não cita o nível do dono.
-- ============================================================================
set local lock_timeout = '5s';

-- ------------------------------------------------------------------ 1 · o que sai
-- O teste do modo espião em que está a pessoa de um login (a função do servidor
-- não tem o login no banco: pergunta por ele).
create or replace function plt_privado.fn_espiao_de(p_auth uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select u.espiao_sessao from public.plt_usuarios u
   where u.auth_user_id = p_auth and u.ativo and u.espiao_sessao is not null
$$;
revoke all on function plt_privado.fn_espiao_de(uuid) from public, anon, authenticated;

-- A pergunta de toda função do servidor que manda algo para FORA do sistema: a
-- pessoa tem alguma das permissões E não está dentro de um teste. Devolve nulo
-- (sem a permissão) ou {pessoa_id, no_teste}: no_teste = true → nada sai.
create or replace function public.plt_fn_servidor_pode_sair(p_auth uuid, p_codigos text[]) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('pessoa_id', u.id, 'no_teste', plt_privado.fn_espiao_de(p_auth) is not null)
    from public.plt_usuarios u
   where u.auth_user_id = p_auth and u.ativo
     and exists (select 1 from unnest(p_codigos) c where plt_privado.fn_usuario_pode(u.id, c))
$$;
revoke all on function public.plt_fn_servidor_pode_sair(uuid, text[]) from public, anon, authenticated;
grant execute on function public.plt_fn_servidor_pode_sair(uuid, text[]) to service_role;
comment on function public.plt_fn_servidor_pode_sair(uuid, text[]) is
  'SESSAO-76c (B-X13): as funções do servidor que mandam algo para fora (disparar-membro-individual, aviso-entrega "Enviar teste agora", interleads ligar/desligar) perguntam aqui. Nulo = sem a permissão; no_teste = true = a pessoa está dentro de um teste do modo espião e nada sai.';

-- 1b · As chamadas e a gravação (a função do servidor grava pela chave de serviço,
-- com o login de quem chamou): de dentro de um teste, nenhuma chamada toca para
-- ninguém, ninguém entra numa chamada, nada se grava e nenhum código vai por e-mail.
create or replace function plt_privado.fn_espiao_chamada_nao_sai() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  -- a chamada, a gravação e o código contam ao NASCER
  if tg_op = 'UPDATE' and tg_table_name <> 'plt_chat_chamada_participantes' then
    return new;
  end if;
  -- na lista de quem está na chamada, só conta quem ENTRA (as outras linhas são o convite)
  if tg_table_name = 'plt_chat_chamada_participantes'
     and ((to_jsonb(new) ->> 'entrou_em') is null or (tg_op = 'UPDATE' and (to_jsonb(old) ->> 'entrou_em') is not null)) then
    return new;
  end if;
  if exists (select 1 from public.plt_usuarios u
              where u.id = (to_jsonb(new) ->> tg_argv[0])::uuid and u.espiao_sessao is not null) then
    raise exception 'No teste, isto não sai do sistema.' using errcode = 'insufficient_privilege';
  end if;
  return new;
end $$;
revoke all on function plt_privado.fn_espiao_chamada_nao_sai() from public, anon, authenticated;
comment on function plt_privado.fn_espiao_chamada_nao_sai() is
  'SESSAO-76c: de dentro de um teste do modo espião, nenhuma chamada começa, ninguém entra, nada se grava e nenhum código de gravação vai por e-mail (nada sai do sistema).';
do $$
declare
  r record;
begin
  for r in select * from (values
      ('plt_chat_chamadas', 'iniciada_por'), ('plt_chat_chamada_participantes', 'usuario_id'),
      ('plt_chat_gravacoes', 'gravada_por'), ('plt_chat_gravacao_codigos', 'usuario_id')
    ) as t (tabela, coluna) loop
    if to_regclass('public.' || r.tabela) is null then
      raise exception 'A tabela % não existe (a lista das chamadas do espião está errada).', r.tabela;
    end if;
    execute format('drop trigger if exists plt_espiao_chamada_nao_sai on public.%I', r.tabela);
    execute format('create trigger plt_espiao_chamada_nao_sai before insert or update on public.%I
                      for each row execute function plt_privado.fn_espiao_chamada_nao_sai(%L)', r.tabela, r.coluna);
  end loop;
end $$;

-- ----------------------------------------------- 2 e 3 · a recusa em português
-- Só a gravação DIRETA do navegador (o papel logado): as portas do banco, a
-- máquina e a chave de serviço têm a regra delas. Confere a MESMA regra da tabela.
-- tg_argv: [modo, código, coluna do setor, frase]
--   pode      → a permissão
--   giro      → o setor da linha entre os que a pessoa gere com a permissão
--   vincular  → a regra de pôr e tirar gente dos setores
--   meta      → a regra das metas (criar e mudar)
create or replace function plt_privado.fn_recusa_em_portugues() returns trigger
language plpgsql set search_path = '' as $$
declare
  v_linhas jsonb[];
  v_l      jsonb;
  v_ok     boolean;
  v_eu     uuid;
begin
  if current_user <> 'authenticated' then
    return case when tg_op = 'DELETE' then old else new end;
  end if;
  v_linhas := case tg_op
                when 'INSERT' then array[to_jsonb(new)]
                when 'DELETE' then array[to_jsonb(old)]
                else array[to_jsonb(old), to_jsonb(new)] end;
  v_eu := plt_privado.fn_usuario_atual();
  foreach v_l in array v_linhas loop
    v_ok := case tg_argv[0]
      when 'pode' then plt_privado.fn_pode(tg_argv[1])
      when 'giro' then (v_l ->> tg_argv[2])::bigint in (select plt_privado.fn_setores_que_giro(tg_argv[1]))
      when 'vincular' then plt_privado.fn_pode_vincular((v_l ->> 'usuario_id')::uuid, (v_l ->> 'setor_id')::bigint,
                                                        coalesce((v_l ->> 'lider_do_setor')::boolean, false))
      when 'meta' then
        case when tg_op = 'INSERT' then
          (v_l ->> 'criada_por_id')::uuid is not distinct from v_eu
          and (plt_privado.fn_pode('dashboards.metas.ver_todas')
               or ((v_l ->> 'setor_id') is not null
                   and (v_l ->> 'setor_id')::bigint in (select plt_privado.fn_setores_que_giro('dashboards.metas.gerir')))
               or ((v_l ->> 'usuario_id') is not null
                   and ((v_l ->> 'usuario_id')::uuid = v_eu
                        or exists (select 1 from public.plt_usuario_setores us
                                    where us.usuario_id = (v_l ->> 'usuario_id')::uuid
                                      and us.setor_id in (select plt_privado.fn_setores_que_giro('dashboards.metas.gerir'))))))
        else
          plt_privado.fn_pode('dashboards.metas.ver_todas') or (v_l ->> 'criada_por_id')::uuid is not distinct from v_eu
        end
      else false end;
    if not coalesce(v_ok, false) then
      raise exception '%', tg_argv[3] using errcode = 'insufficient_privilege';
    end if;
  end loop;
  return case when tg_op = 'DELETE' then old else new end;
end $$;
revoke all on function plt_privado.fn_recusa_em_portugues() from public, anon;
grant execute on function plt_privado.fn_recusa_em_portugues() to authenticated;
comment on function plt_privado.fn_recusa_em_portugues() is
  'SESSAO-76c: a gravação direta do navegador sem a permissão recusa com a frase em português (antes: a regra da tabela recusava em inglês, ou mudava 0 linhas calada). Confere a mesma regra da política da tabela; as portas do banco passam.';

do $$
declare
  r record;
begin
  for r in select * from (values
      ('plt_caminhoes',       'pode',     'configuracoes.caminhoes.gerir', '',         'Você não tem a permissão de cuidar dos caminhões.'),
      ('plt_chaves_api',      'pode',     'configuracoes.api.gerir',       '',         'Você não tem a permissão de cuidar da API.'),
      ('plt_webhooks',        'pode',     'configuracoes.api.gerir',       '',         'Você não tem a permissão de cuidar da API.'),
      ('plt_setores',         'pode',     'configuracoes.setores.editar',  '',         'Você não tem a permissão de criar e editar setores.'),
      ('plt_etapas',          'giro',     'configuracoes.setores.etapas',  'setor_id', 'Você não tem a permissão de editar as etapas deste setor.'),
      ('plt_usuario_setores', 'vincular', '',                              '',         'Você não tem a permissão de pôr e tirar gente deste setor.'),
      ('plt_metas',           'meta',     '',                              '',         'Você não tem a permissão de criar ou mudar esta meta.')
    ) as t (tabela, modo, codigo, coluna, frase) loop
    if to_regclass('public.' || r.tabela) is null then
      raise exception 'A tabela % não existe (a lista da recusa em português está errada).', r.tabela;
    end if;
    execute format('drop trigger if exists plt_recusa_em_portugues on public.%I', r.tabela);
    execute format('create trigger plt_recusa_em_portugues before insert or update or delete on public.%I
                      for each row execute function plt_privado.fn_recusa_em_portugues(%L, %L, %L, %L)',
                   r.tabela, r.modo, r.codigo, r.coluna, r.frase);
  end loop;
end $$;

-- 3 · mudar e apagar: a linha que a pessoa ENXERGA chega ao gatilho (que decide
-- com a frase); a regra de leitura continua decidindo o que ela enxerga.
drop policy if exists plt_caminhoes_admin_edita on public.plt_caminhoes;
create policy plt_caminhoes_admin_edita on public.plt_caminhoes for update to authenticated
  using ((select plt_privado.fn_usuario_atual()) is not null)
  with check ((select plt_privado.fn_pode('configuracoes.caminhoes.gerir')));
drop policy if exists plt_caminhoes_admin_exclui on public.plt_caminhoes;
create policy plt_caminhoes_admin_exclui on public.plt_caminhoes for delete to authenticated
  using ((select plt_privado.fn_usuario_atual()) is not null);

drop policy if exists plt_setores_admin_edita on public.plt_setores;
create policy plt_setores_admin_edita on public.plt_setores for update to authenticated
  using ((select plt_privado.fn_usuario_atual()) is not null)
  with check ((select plt_privado.fn_pode('configuracoes.setores.editar')));
drop policy if exists plt_setores_admin_exclui on public.plt_setores;
create policy plt_setores_admin_exclui on public.plt_setores for delete to authenticated
  using ((select plt_privado.fn_usuario_atual()) is not null);

drop policy if exists plt_etapas_gestao_edita on public.plt_etapas;
create policy plt_etapas_gestao_edita on public.plt_etapas for update to authenticated
  using ((select plt_privado.fn_usuario_atual()) is not null)
  with check (setor_id = any (array(select plt_privado.fn_setores_que_giro('configuracoes.setores.etapas'))));
drop policy if exists plt_etapas_gestao_exclui on public.plt_etapas;
create policy plt_etapas_gestao_exclui on public.plt_etapas for delete to authenticated
  using ((select plt_privado.fn_usuario_atual()) is not null);

drop policy if exists plt_usuario_setores_gestao_edita on public.plt_usuario_setores;
create policy plt_usuario_setores_gestao_edita on public.plt_usuario_setores for update to authenticated
  using ((select plt_privado.fn_usuario_atual()) is not null)
  with check (plt_privado.fn_pode_vincular(usuario_id, setor_id, lider_do_setor));
drop policy if exists plt_usuario_setores_gestao_exclui on public.plt_usuario_setores;
create policy plt_usuario_setores_gestao_exclui on public.plt_usuario_setores for delete to authenticated
  using ((select plt_privado.fn_usuario_atual()) is not null);

drop policy if exists plt_metas_edicao on public.plt_metas;
create policy plt_metas_edicao on public.plt_metas for update to authenticated
  using ((select plt_privado.fn_usuario_atual()) is not null)
  with check ((select plt_privado.fn_pode('dashboards.metas.ver_todas')) or criada_por_id = (select plt_privado.fn_usuario_atual()));

-- As listas de disparo e os clientes delas: quem enxerga a lista chega ao gatilho
-- de sempre (fn_lista_disparo_conferir), que recusa com a frase de cada botão.
do $$
declare
  v_t text;
begin
  foreach v_t in array array['listas_disparo', 'listas_disparo_membros'] loop
    if to_regclass('public.' || v_t) is null then continue; end if;
    execute format('drop policy if exists %I on public.%I', v_t || '_edita', v_t);
    execute format($p$create policy %I on public.%I for update to authenticated
      using ((select plt_privado.fn_pode_alguma(array['comercial.listas.ver', 'comercial.dashboard.ver'])))
      with check ((select plt_privado.fn_pode_alguma(array['comercial.listas.criar', 'comercial.listas.renomear', 'comercial.listas.apagar',
        'comercial.listas.membros', 'comercial.listas.corrigir_nome', 'comercial.listas.mensagem', 'comercial.listas.custo',
        'comercial.listas.enviar_membro', 'comercial.listas.disparar'])))$p$, v_t || '_edita', v_t);
    execute format('drop policy if exists %I on public.%I', v_t || '_exclui', v_t);
    execute format($p$create policy %I on public.%I for delete to authenticated
      using ((select plt_privado.fn_pode_alguma(array['comercial.listas.ver', 'comercial.dashboard.ver'])))$p$, v_t || '_exclui', v_t);
  end loop;
end $$;

-- ------------------------------------------------ 4 · tarefa para outra pessoa
create or replace function plt_privado.fn_tarefa_para_outros() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_eu    uuid := plt_privado.fn_usuario_atual();
  v_mae   record;
  v_setor bigint := new.setor_id;
begin
  -- a máquina (o sistema, a automação) segue a regra dela
  if v_eu is null or new.origem is distinct from 'pessoa' then
    return new;
  end if;
  if tg_op = 'UPDATE' and new.responsavel_id is not distinct from old.responsavel_id
     and new.setor_id is not distinct from old.setor_id then
    return new;
  end if;
  -- a subtarefa: a herança normal (o responsável vazio ou o mesmo da mãe) segue a regra dela;
  -- com OUTRO responsável, a mesma régua da tarefa comum, no setor da mãe (r2 da revisão)
  if new.tarefa_mae_id is not null then
    select t.responsavel_id, t.setor_id into v_mae from public.plt_tarefas t where t.id = new.tarefa_mae_id;
    if new.responsavel_id is null or new.responsavel_id is not distinct from v_mae.responsavel_id then
      return new;
    end if;
    v_setor := v_mae.setor_id;
  end if;
  -- para mim mesma, sem setor ou num setor meu: é afazer meu
  if (new.responsavel_id is null or new.responsavel_id = v_eu)
     and (v_setor is null or v_setor in (select plt_privado.fn_setores_do_usuario())) then
    return new;
  end if;
  if plt_privado.fn_pode('inicio.afazeres.todos') then
    return new;
  end if;
  if plt_privado.fn_pode('inicio.afazeres.time')
     and (v_setor is null or v_setor in (select plt_privado.fn_setores_que_giro('inicio.afazeres.time')))
     -- o time: quem está num setor que a pessoa gere (a mesma régua das metas)
     and (new.responsavel_id is null or new.responsavel_id = v_eu
          or exists (select 1 from public.plt_usuario_setores us
                      where us.usuario_id = new.responsavel_id
                        and us.setor_id in (select plt_privado.fn_setores_que_giro('inicio.afazeres.time')))) then
    return new;
  end if;
  raise exception 'Você não tem a permissão de criar tarefa para outra pessoa (os afazeres do time).'
    using errcode = 'insufficient_privilege';
end $$;
revoke all on function plt_privado.fn_tarefa_para_outros() from public, anon, authenticated;
comment on function plt_privado.fn_tarefa_para_outros() is
  'SESSAO-76c (B-040/B-041): tarefa para outra pessoa (ou num setor que não é seu) pede a permissão dos afazeres do time (no time e nos setores que gere) ou a de todos. "Quem criou sou eu" não basta.';
drop trigger if exists plt_tarefas_para_outros on public.plt_tarefas;
create trigger plt_tarefas_para_outros before insert or update of responsavel_id, setor_id on public.plt_tarefas
  for each row execute function plt_privado.fn_tarefa_para_outros();

-- 4b · mudar a tarefa (r2 da revisão): quem ENXERGA a tarefa (inclusive quem a criou para
-- outra pessoa) e não pode mudá-la recebe a frase — nunca "ok, 0 linhas" calado. A regra de
-- mudar é a mesma de antes (o responsável; a pública, para quem cuida de todas ou do time do
-- setor); a regra da tabela passa a deixar a linha visível chegar a este gatilho.
create or replace function plt_privado.fn_tarefa_mudar_recusa() returns trigger
language plpgsql set search_path = '' as $$
begin
  -- só a gravação direta do navegador (as portas e a máquina têm a regra delas)
  if current_user <> 'authenticated' then
    return new;
  end if;
  if old.responsavel_id is not distinct from plt_privado.fn_usuario_atual()
     or (not old.privada and (plt_privado.fn_pode('inicio.afazeres.todos')
                              or old.setor_id in (select plt_privado.fn_setores_que_giro('inicio.afazeres.time')))) then
    return new;
  end if;
  raise exception 'Você não tem a permissão de mudar esta tarefa (ela é de outra pessoa).' using errcode = 'insufficient_privilege';
end $$;
revoke all on function plt_privado.fn_tarefa_mudar_recusa() from public, anon;
grant execute on function plt_privado.fn_tarefa_mudar_recusa() to authenticated;
comment on function plt_privado.fn_tarefa_mudar_recusa() is
  'SESSAO-76c r2: mudar uma tarefa que a pessoa enxerga mas não pode mudar (ex.: a que ela criou para outra pessoa) recusa com a frase, em vez de "0 linhas" calado. A mesma régua da regra de mudar de antes.';
drop trigger if exists plt_tarefas_mudar_recusa on public.plt_tarefas;
create trigger plt_tarefas_mudar_recusa before update on public.plt_tarefas
  for each row execute function plt_privado.fn_tarefa_mudar_recusa();
drop policy if exists plt_tarefas_atualizacao on public.plt_tarefas;
create policy plt_tarefas_atualizacao on public.plt_tarefas for update to authenticated
  using (responsavel_id = (select plt_privado.fn_usuario_atual())
         or criada_por_id = (select plt_privado.fn_usuario_atual())
         or (not privada and ((select plt_privado.fn_pode('inicio.afazeres.todos'))
                              or setor_id = any (array(select plt_privado.fn_setores_do_usuario())))))
  with check (responsavel_id = (select plt_privado.fn_usuario_atual())
              or (not privada and ((select plt_privado.fn_pode('inicio.afazeres.todos'))
                                   or setor_id = any (array(select plt_privado.fn_setores_que_giro('inicio.afazeres.time'))))));

-- ------------------------------------- 5 · a leitura das listas, com a frase
create or replace function plt_privado.fn_ler_ou_recusar(p_codigos text[], p_frase text) returns boolean
language plpgsql stable security definer set search_path = '' as $$
begin
  if not plt_privado.fn_pode_alguma(p_codigos) then
    raise exception '%', p_frase using errcode = 'insufficient_privilege';
  end if;
  return true;
end $$;
revoke all on function plt_privado.fn_ler_ou_recusar(text[], text) from public, anon;
grant execute on function plt_privado.fn_ler_ou_recusar(text[], text) to authenticated;   -- a regra chama (E-391)
comment on function plt_privado.fn_ler_ou_recusar(text[], text) is
  'SESSAO-76c (B-004): na regra de leitura da tela principal, recusa com a frase quem não tem a permissão (em vez de devolver a lista vazia, calada).';

drop policy if exists listas_disparo_ver on public.listas_disparo;
create policy listas_disparo_ver on public.listas_disparo for select to authenticated
  using ((select plt_privado.fn_ler_ou_recusar(array['comercial.listas.ver', 'comercial.dashboard.ver'],
                                                'Você não tem a permissão de ver as listas de disparo.')));

-- ------------------------------------------ 6 · o erro das automações é do dono
-- (o catálogo dos avisos, da SESSAO-80 — só a linha das automações muda: o público
-- e o texto, que não cita mais o nível do dono)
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
    ('automacao_falhou',         'erros',     'Erros de automação e integrações', 62, 'Uma automação da plataforma falhou',      'Uma automação da plataforma parou com erro.',                                    'sistema',   false, true),
    ('estoque_tiny_parado',      'erros',     'Erros de automação e integrações', 63, 'O estoque parou de ir para o Tiny',       'Depois de 5 tentativas, o saldo de um móvel não foi atualizado no Tiny.',       'admin',     false, true),
    ('webhook_falhou',           'erros',     'Erros de automação e integrações', 64, 'Aviso para uma integração não entregue',  'A plataforma não conseguiu avisar uma integração depois de 5 tentativas.',     'admin',     false, true)
  ) as c(tipo, grupo, grupo_nome, ordem, nome, descricao, publico, obrigatorio, erro);
$function$;

-- ------------------------------ 7 · o que a conta temporária faz é do teste (B-X16)
-- A conta temporária só existe dentro do teste, mas a função de login (a chave de
-- serviço) grava o "entrou" dela SEM a marca — e o registro de atividade não se apaga:
-- o "Encerrar e apagar" travava. Todo registro e aviso de uma conta temporária nasce
-- com a marca do teste dela; a limpeza apaga, e nenhum registro real ganha exceção.
create or replace function plt_privado.fn_espiao_marca_da_conta() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_teste uuid;
begin
  if new.espiao is null then
    select u.espiao into v_teste from public.plt_usuarios u
     where u.id = (to_jsonb(new) ->> tg_argv[0])::uuid and u.espiao is not null;
    if v_teste is not null then
      new.espiao := v_teste;
    end if;
  end if;
  return new;
end $$;
revoke all on function plt_privado.fn_espiao_marca_da_conta() from public, anon, authenticated;
comment on function plt_privado.fn_espiao_marca_da_conta() is
  'SESSAO-76c (B-X16): o registro de atividade e o aviso de uma conta temporária do modo espião nascem com a marca do teste dela (mesmo gravados pela chave de serviço), para o "Encerrar e apagar" levar tudo.';
drop trigger if exists plt_espiao_marca_da_conta on public.plt_logs_atividade;
create trigger plt_espiao_marca_da_conta before insert on public.plt_logs_atividade
  for each row execute function plt_privado.fn_espiao_marca_da_conta('usuario_id');
drop trigger if exists plt_espiao_marca_da_conta on public.plt_notificacoes;
create trigger plt_espiao_marca_da_conta before insert on public.plt_notificacoes
  for each row execute function plt_privado.fn_espiao_marca_da_conta('destinatario_id');
