-- ============================================================================
-- SESSAO-74 · 4 de 5 · AS POLÍTICAS, AS COLUNAS E AS PORTAS DE CARGOS E EQUIPE
-- Só estrutura. Em política, sempre (select plt_privado.fn_pode('…')): o
-- Postgres calcula uma vez por consulta.
-- ============================================================================

-- ------------------------------------------------------- 1 · as políticas
drop policy if exists plt_caminhoes_admin_insere on public.plt_caminhoes;
create policy plt_caminhoes_admin_insere on public.plt_caminhoes for insert to authenticated
  with check ((select plt_privado.fn_pode('configuracoes.caminhoes.gerir')));
drop policy if exists plt_caminhoes_admin_edita on public.plt_caminhoes;
create policy plt_caminhoes_admin_edita on public.plt_caminhoes for update to authenticated
  using ((select plt_privado.fn_pode('configuracoes.caminhoes.gerir')))
  with check ((select plt_privado.fn_pode('configuracoes.caminhoes.gerir')));
drop policy if exists plt_caminhoes_admin_exclui on public.plt_caminhoes;
create policy plt_caminhoes_admin_exclui on public.plt_caminhoes for delete to authenticated
  using ((select plt_privado.fn_pode('configuracoes.caminhoes.gerir')));

drop policy if exists plt_cards_admin_ajusta on public.plt_cards;
create policy plt_cards_admin_ajusta on public.plt_cards for update to authenticated
  using ((select plt_privado.fn_pode('producao.setor.qualquer')))
  with check ((select plt_privado.fn_pode('producao.setor.qualquer')));
drop policy if exists plt_cards_criacao on public.plt_cards;
create policy plt_cards_criacao on public.plt_cards for insert to authenticated
  with check ((select plt_privado.fn_pode('producao.setor.qualquer'))
              or ((select plt_privado.fn_pode('producao.quadro.ver'))
                  and setor_atual_id = any (array(select plt_privado.fn_setores_do_usuario()))));
drop policy if exists plt_cards_leitura on public.plt_cards;
create policy plt_cards_leitura on public.plt_cards for select to authenticated
  using ((select plt_privado.fn_pode('producao.setor.qualquer'))
         or ((select plt_privado.fn_pode('producao.quadro.ver'))
             and setor_atual_id = any (array(select plt_privado.fn_setores_do_usuario())))
         or executor_atual_id = (select plt_privado.fn_usuario_atual())
         or participantes @> array[(select plt_privado.fn_usuario_atual())]);

drop policy if exists plt_chaves_api_admin on public.plt_chaves_api;
create policy plt_chaves_api_admin on public.plt_chaves_api for all to authenticated
  using ((select plt_privado.fn_pode('configuracoes.api.gerir')))
  with check ((select plt_privado.fn_pode('configuracoes.api.gerir')));
drop policy if exists plt_webhooks_admin on public.plt_webhooks;
create policy plt_webhooks_admin on public.plt_webhooks for all to authenticated
  using ((select plt_privado.fn_pode('configuracoes.api.gerir')))
  with check ((select plt_privado.fn_pode('configuracoes.api.gerir')));
drop policy if exists plt_webhook_entregas_admin on public.plt_webhook_entregas;
create policy plt_webhook_entregas_admin on public.plt_webhook_entregas for select to authenticated
  using ((select plt_privado.fn_pode('configuracoes.api.gerir')));

drop policy if exists plt_etapas_gestao_insere on public.plt_etapas;
create policy plt_etapas_gestao_insere on public.plt_etapas for insert to authenticated
  with check (setor_id = any (array(select plt_privado.fn_setores_que_giro('configuracoes.setores.etapas'))));
drop policy if exists plt_etapas_gestao_edita on public.plt_etapas;
create policy plt_etapas_gestao_edita on public.plt_etapas for update to authenticated
  using (setor_id = any (array(select plt_privado.fn_setores_que_giro('configuracoes.setores.etapas'))))
  with check (setor_id = any (array(select plt_privado.fn_setores_que_giro('configuracoes.setores.etapas'))));
drop policy if exists plt_etapas_gestao_exclui on public.plt_etapas;
create policy plt_etapas_gestao_exclui on public.plt_etapas for delete to authenticated
  using (setor_id = any (array(select plt_privado.fn_setores_que_giro('configuracoes.setores.etapas'))));

drop policy if exists plt_eventos_leitura on public.plt_eventos;
create policy plt_eventos_leitura on public.plt_eventos for select to authenticated
  using ((select plt_privado.fn_pode('producao.setor.qualquer'))
         or exists (select 1 from public.plt_cards c
                     where c.id = plt_eventos.card_id
                       and (c.setor_atual_id = any (array(select plt_privado.fn_setores_do_usuario()))
                            or c.executor_atual_id = (select plt_privado.fn_usuario_atual())))
         or setor_origem_id = any (array(select plt_privado.fn_setores_do_usuario()))
         or setor_destino_id = any (array(select plt_privado.fn_setores_do_usuario())));
drop policy if exists plt_eventos_registro on public.plt_eventos;
create policy plt_eventos_registro on public.plt_eventos for insert to authenticated
  with check ((select plt_privado.fn_usuario_atual()) is not null
              and ((select plt_privado.fn_pode('producao.setor.qualquer'))
                   or setor_origem_id = any (array(select plt_privado.fn_setores_do_usuario()))
                   or setor_destino_id = any (array(select plt_privado.fn_setores_do_usuario()))));

do $$
declare
  v_t text;
  v_p text;
begin
  foreach v_t in array array['plt_horarios_funcionamento', 'plt_pausas_tempo'] loop
    v_p := case v_t when 'plt_pausas_tempo' then 'plt_pausas' else 'plt_horarios' end;
    execute format('drop policy if exists %I on public.%I', v_p || '_admin_insere', v_t);
    execute format('create policy %I on public.%I for insert to authenticated with check ((select plt_privado.fn_pode(''configuracoes.tempo.regras'')))', v_p || '_admin_insere', v_t);
    execute format('drop policy if exists %I on public.%I', v_p || '_admin_edita', v_t);
    execute format('create policy %I on public.%I for update to authenticated using ((select plt_privado.fn_pode(''configuracoes.tempo.regras''))) with check ((select plt_privado.fn_pode(''configuracoes.tempo.regras'')))', v_p || '_admin_edita', v_t);
    execute format('drop policy if exists %I on public.%I', v_p || '_admin_exclui', v_t);
    execute format('create policy %I on public.%I for delete to authenticated using ((select plt_privado.fn_pode(''configuracoes.tempo.regras'')))', v_p || '_admin_exclui', v_t);
  end loop;
end $$;

drop policy if exists plt_logs_atividade_leitura on public.plt_logs_atividade;
create policy plt_logs_atividade_leitura on public.plt_logs_atividade for select to authenticated
  using ((select plt_privado.fn_pode('super.auditoria')) or usuario_id = (select plt_privado.fn_usuario_atual()));
drop policy if exists plt_medicoes_web_leitura on public.plt_medicoes_web;
create policy plt_medicoes_web_leitura on public.plt_medicoes_web for select to authenticated
  using ((select plt_privado.fn_pode('super.auditoria')));

drop policy if exists plt_metas_criacao on public.plt_metas;
create policy plt_metas_criacao on public.plt_metas for insert to authenticated
  with check (criada_por_id = (select plt_privado.fn_usuario_atual())
              and ((select plt_privado.fn_pode('dashboards.metas.ver_todas'))
                   or (setor_id is not null and setor_id = any (array(select plt_privado.fn_setores_que_giro('dashboards.metas.gerir'))))
                   or (usuario_id is not null
                       and (usuario_id = (select plt_privado.fn_usuario_atual())
                            or exists (select 1 from public.plt_usuario_setores us
                                        where us.usuario_id = plt_metas.usuario_id
                                          and us.setor_id = any (array(select plt_privado.fn_setores_que_giro('dashboards.metas.gerir'))))))));
drop policy if exists plt_metas_edicao on public.plt_metas;
create policy plt_metas_edicao on public.plt_metas for update to authenticated
  using ((select plt_privado.fn_pode('dashboards.metas.ver_todas')) or criada_por_id = (select plt_privado.fn_usuario_atual()))
  with check ((select plt_privado.fn_pode('dashboards.metas.ver_todas')) or criada_por_id = (select plt_privado.fn_usuario_atual()));
drop policy if exists plt_metas_leitura on public.plt_metas;
create policy plt_metas_leitura on public.plt_metas for select to authenticated
  using ((select plt_privado.fn_pode('dashboards.metas.ver_todas'))
         or usuario_id = (select plt_privado.fn_usuario_atual())
         or setor_id = any (array(select plt_privado.fn_setores_do_usuario()))
         or criada_por_id = (select plt_privado.fn_usuario_atual())
         or (usuario_id is not null
             and exists (select 1 from public.plt_usuario_setores us
                          where us.usuario_id = plt_metas.usuario_id
                            and us.setor_id = any (array(select plt_privado.fn_setores_que_giro('dashboards.metas.gerir'))))));

-- O dono da caixa; o admin também lia a dos outros (continua, pela permissão de avisos).
drop policy if exists plt_notificacoes_proprias on public.plt_notificacoes;
create policy plt_notificacoes_proprias on public.plt_notificacoes for select to authenticated
  using (destinatario_id = (select plt_privado.fn_usuario_atual())
         or (select plt_privado.fn_pode('configuracoes.avisos.dos_outros')));

drop policy if exists plt_programacoes_leitura on public.plt_programacoes;
create policy plt_programacoes_leitura on public.plt_programacoes for select to authenticated
  using ((select plt_privado.fn_pode_alguma(array['rotas.programacao.ver', 'rotas.entregas.ver', 'rotas.entregas_do_dia.ver'])));

drop policy if exists plt_setores_admin_insere on public.plt_setores;
create policy plt_setores_admin_insere on public.plt_setores for insert to authenticated
  with check ((select plt_privado.fn_pode('configuracoes.setores.editar')));
drop policy if exists plt_setores_admin_edita on public.plt_setores;
create policy plt_setores_admin_edita on public.plt_setores for update to authenticated
  using ((select plt_privado.fn_pode('configuracoes.setores.editar')))
  with check ((select plt_privado.fn_pode('configuracoes.setores.editar')));
drop policy if exists plt_setores_admin_exclui on public.plt_setores;
create policy plt_setores_admin_exclui on public.plt_setores for delete to authenticated
  using ((select plt_privado.fn_pode('configuracoes.setores.editar')));

drop policy if exists plt_tarefas_atualizacao on public.plt_tarefas;
create policy plt_tarefas_atualizacao on public.plt_tarefas for update to authenticated
  using (responsavel_id = (select plt_privado.fn_usuario_atual())
         or (not privada and ((select plt_privado.fn_pode('inicio.afazeres.todos'))
                              or setor_id = any (array(select plt_privado.fn_setores_que_giro('inicio.afazeres.time'))))))
  with check (responsavel_id = (select plt_privado.fn_usuario_atual())
              or (not privada and ((select plt_privado.fn_pode('inicio.afazeres.todos'))
                                   or setor_id = any (array(select plt_privado.fn_setores_que_giro('inicio.afazeres.time'))))));
drop policy if exists plt_tarefas_criacao on public.plt_tarefas;
create policy plt_tarefas_criacao on public.plt_tarefas for insert to authenticated
  with check (origem = 'pessoa'
              and ((select plt_privado.fn_pode('inicio.afazeres.todos'))
                   or setor_id = any (array(select plt_privado.fn_setores_que_giro('inicio.afazeres.time')))
                   or criada_por_id = (select plt_privado.fn_usuario_atual())));
drop policy if exists plt_tarefas_leitura on public.plt_tarefas;
create policy plt_tarefas_leitura on public.plt_tarefas for select to authenticated
  using (responsavel_id = (select plt_privado.fn_usuario_atual())
         or criada_por_id = (select plt_privado.fn_usuario_atual())
         or (not privada and ((select plt_privado.fn_pode('inicio.afazeres.todos'))
                              or setor_id = any (array(select plt_privado.fn_setores_do_usuario())))));

drop policy if exists plt_visualizacoes_leitura on public.plt_visualizacoes;
create policy plt_visualizacoes_leitura on public.plt_visualizacoes for select to authenticated
  using ((select plt_privado.fn_pode('producao.setor.qualquer'))
         or usuario_id = (select plt_privado.fn_usuario_atual())
         or escopo = 'global'
         or (escopo = 'setor' and setor_id = any (array(select plt_privado.fn_setores_do_usuario()))));
drop policy if exists plt_visualizacoes_proprias_insere on public.plt_visualizacoes;
create policy plt_visualizacoes_proprias_insere on public.plt_visualizacoes for insert to authenticated
  with check ((select plt_privado.fn_pode('producao.setor.qualquer')) or usuario_id = (select plt_privado.fn_usuario_atual()));
drop policy if exists plt_visualizacoes_proprias_edita on public.plt_visualizacoes;
create policy plt_visualizacoes_proprias_edita on public.plt_visualizacoes for update to authenticated
  using ((select plt_privado.fn_pode('producao.setor.qualquer')) or usuario_id = (select plt_privado.fn_usuario_atual()))
  with check ((select plt_privado.fn_pode('producao.setor.qualquer')) or usuario_id = (select plt_privado.fn_usuario_atual()));
drop policy if exists plt_visualizacoes_proprias_exclui on public.plt_visualizacoes;
create policy plt_visualizacoes_proprias_exclui on public.plt_visualizacoes for delete to authenticated
  using ((select plt_privado.fn_pode('producao.setor.qualquer')) or usuario_id = (select plt_privado.fn_usuario_atual()));

-- As pessoas. Inserir e excluir é só pelas portas e pela função do servidor; a
-- política fica para quem tem a permissão E está acima.
drop policy if exists plt_usuarios_admin_insere on public.plt_usuarios;
drop policy if exists plt_usuarios_admin_exclui on public.plt_usuarios;
create policy plt_usuarios_admin_exclui on public.plt_usuarios for delete to authenticated
  using ((select plt_privado.fn_pode('configuracoes.equipe.excluir')) and plt_privado.fn_eh_do_meu_time(id));
drop policy if exists plt_usuarios_edicao on public.plt_usuarios;
create policy plt_usuarios_edicao on public.plt_usuarios for update to authenticated
  using (id = (select plt_privado.fn_usuario_atual())
         or ((select plt_privado.fn_pode('configuracoes.equipe.editar')) and plt_privado.fn_eh_do_meu_time(id)))
  with check (id = (select plt_privado.fn_usuario_atual())
              or ((select plt_privado.fn_pode('configuracoes.equipe.editar')) and plt_privado.fn_eh_do_meu_time(id)));

-- Os vínculos: o gestor põe e tira gente ABAIXO dele nos setores que gere, e não
-- faz outro gestor; quem age em qualquer setor (admin) faz tudo com quem está abaixo.
create or replace function plt_privado.fn_pode_vincular(p_usuario uuid, p_setor_id bigint, p_gestor boolean) returns boolean
language sql stable security definer set search_path = '' as $$
  select case when plt_privado.fn_chamada_do_sistema() then true else coalesce((
    select plt_privado.fn_pode_como_gestor('configuracoes.equipe.vinculos', p_setor_id)
       and (eu.nivel = 'super_admin' or plt_privado.fn_nivel_ordem(a.nivel) < plt_privado.fn_nivel_ordem(eu.nivel))
       and (not coalesce(p_gestor, false) or plt_privado.fn_pode('producao.setor.qualquer'))
      from public.plt_usuarios eu, public.plt_usuarios a
     where eu.id = plt_privado.fn_usuario_atual() and a.id = p_usuario), false) end
$$;
revoke all on function plt_privado.fn_pode_vincular(uuid, bigint, boolean) from public, anon;
grant execute on function plt_privado.fn_pode_vincular(uuid, bigint, boolean) to authenticated;
drop policy if exists plt_usuario_setores_gestao_insere on public.plt_usuario_setores;
create policy plt_usuario_setores_gestao_insere on public.plt_usuario_setores for insert to authenticated
  with check (plt_privado.fn_pode_vincular(usuario_id, setor_id, lider_do_setor));
drop policy if exists plt_usuario_setores_gestao_edita on public.plt_usuario_setores;
create policy plt_usuario_setores_gestao_edita on public.plt_usuario_setores for update to authenticated
  using (plt_privado.fn_pode_vincular(usuario_id, setor_id, lider_do_setor))
  with check (plt_privado.fn_pode_vincular(usuario_id, setor_id, lider_do_setor));
drop policy if exists plt_usuario_setores_gestao_exclui on public.plt_usuario_setores;
create policy plt_usuario_setores_gestao_exclui on public.plt_usuario_setores for delete to authenticated
  using (plt_privado.fn_pode_vincular(usuario_id, setor_id, lider_do_setor));

-- O Comercial (SESSAO-75): a regra da tabela abre para quem tem QUALQUER botão das
-- listas; o gatilho abaixo confere o botão de cada mudança (renomear, clientes,
-- mensagem, custo, disparo…). Ler: quem vê as listas ou o dashboard.
do $$
declare
  v_t text;
  v_ant text;
  v_grava constant text := $a$array['comercial.listas.criar', 'comercial.listas.renomear', 'comercial.listas.apagar', 'comercial.listas.membros', 'comercial.listas.corrigir_nome', 'comercial.listas.mensagem', 'comercial.listas.custo', 'comercial.listas.enviar_membro', 'comercial.listas.disparar']$a$;
begin
  foreach v_t in array array['listas_disparo', 'listas_disparo_membros', 'listas_disparo_eventos'] loop
    execute format('drop policy if exists %I on public.%I', v_t || '_comercial', v_t);
    foreach v_ant in array array['ver', 'insere', 'edita', 'exclui'] loop
      execute format('drop policy if exists %I on public.%I', v_t || '_' || v_ant, v_t);
    end loop;
    execute format($p$create policy %I on public.%I for select to authenticated
      using ((select plt_privado.fn_pode_alguma(array['comercial.listas.ver', 'comercial.dashboard.ver'])))$p$, v_t || '_ver', v_t);
    execute format($p$create policy %I on public.%I for insert to authenticated
      with check ((select plt_privado.fn_pode_alguma(%s)))$p$, v_t || '_insere', v_t, v_grava);
    execute format($p$create policy %I on public.%I for update to authenticated
      using ((select plt_privado.fn_pode_alguma(%s)))
      with check ((select plt_privado.fn_pode_alguma(%s)))$p$, v_t || '_edita', v_t, v_grava, v_grava);
    execute format($p$create policy %I on public.%I for delete to authenticated
      using ((select plt_privado.fn_pode_alguma(array['comercial.listas.apagar', 'comercial.listas.membros'])))$p$, v_t || '_exclui', v_t);
  end loop;
end $$;

-- Cada mudança pede o botão dela. A máquina (o envio, as respostas da Interleads,
-- os relógios) passa: o motor responde sim para a chamada do sistema.
create or replace function plt_privado.fn_lista_disparo_conferir() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_falta text;
begin
  if tg_table_name = 'listas_disparo' then
    v_falta := case
      when tg_op = 'INSERT' and not plt_privado.fn_pode('comercial.listas.criar') then 'criar listas de disparo'
      when tg_op = 'DELETE' and not plt_privado.fn_pode('comercial.listas.apagar') then 'apagar a lista'
      when tg_op = 'UPDATE' and new.status is distinct from old.status and not plt_privado.fn_pode('comercial.listas.disparar') then 'disparar'
      when tg_op = 'UPDATE' and new.intervalo_disparo_segundos is distinct from old.intervalo_disparo_segundos
           and not plt_privado.fn_pode('comercial.listas.disparar') then 'disparar'
      when tg_op = 'UPDATE' and new.nome is distinct from old.nome and not plt_privado.fn_pode('comercial.listas.renomear') then 'renomear a lista'
      when tg_op = 'UPDATE' and (new.modelo, new.atendimento) is distinct from (old.modelo, old.atendimento)
           and not plt_privado.fn_pode('comercial.listas.mensagem') then 'escolher a mensagem e o atendimento'
      when tg_op = 'UPDATE' and (new.tarifa_aplicada, new.custo_disparo) is distinct from (old.tarifa_aplicada, old.custo_disparo)
           and not plt_privado.fn_pode('comercial.listas.custo') then 'mudar o custo por mensagem'
    end;
  else
    v_falta := case
      when tg_op = 'INSERT' and not plt_privado.fn_pode('comercial.listas.membros') then 'pôr clientes na lista'
      -- apagar a lista leva os clientes junto
      when tg_op = 'DELETE' and not plt_privado.fn_pode_alguma(array['comercial.listas.membros', 'comercial.listas.apagar']) then 'tirar clientes da lista'
      when tg_op = 'UPDATE' and new.nome_cliente is distinct from old.nome_cliente
           and not plt_privado.fn_pode('comercial.listas.corrigir_nome') then 'corrigir o nome do cliente'
      when tg_op = 'UPDATE' and (to_jsonb(new) - 'nome_cliente' - 'atualizado_em') is distinct from (to_jsonb(old) - 'nome_cliente' - 'atualizado_em')
           and not plt_privado.fn_pode_alguma(array['comercial.listas.enviar_membro', 'comercial.listas.disparar']) then 'enviar para o cliente'
    end;
  end if;
  if v_falta is not null then
    raise exception 'Você não tem a permissão de %.', v_falta using errcode = 'insufficient_privilege';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end $$;
revoke all on function plt_privado.fn_lista_disparo_conferir() from public, anon, authenticated;
drop trigger if exists listas_disparo_permissao on public.listas_disparo;
create trigger listas_disparo_permissao before insert or update or delete on public.listas_disparo
  for each row execute function plt_privado.fn_lista_disparo_conferir();
drop trigger if exists listas_disparo_membros_permissao on public.listas_disparo_membros;
create trigger listas_disparo_membros_permissao before insert or update or delete on public.listas_disparo_membros
  for each row execute function plt_privado.fn_lista_disparo_conferir();

drop policy if exists tarifas_comercial on public.tarifas_mensagem_whatsapp;
create policy tarifas_comercial on public.tarifas_mensagem_whatsapp for all to authenticated
  using ((select plt_privado.fn_pode_alguma(array['comercial.listas.ver', 'comercial.dashboard.ver'])))
  with check ((select plt_privado.fn_pode('comercial.listas.custo')));
drop policy if exists webhook_eventos_crm_comercial_leitura on public.webhook_eventos_crm;
create policy webhook_eventos_crm_comercial_leitura on public.webhook_eventos_crm for select to authenticated
  using ((select plt_privado.fn_pode_alguma(array['comercial.listas.ver', 'comercial.dashboard.ver'])));

-- O armário dos arquivos (só onde existe).
do $$
begin
  if to_regclass('storage.objects') is not null and to_regprocedure('storage.foldername(text)') is not null then
    drop policy if exists plt_imagens_escrita on storage.objects;
    create policy plt_imagens_escrita on storage.objects for insert to authenticated
      with check (bucket_id = 'plt-imagens' and (select plt_privado.fn_pode('configuracoes.imagens.enviar')));
    drop policy if exists plt_imagens_remocao on storage.objects;
    create policy plt_imagens_remocao on storage.objects for delete to authenticated
      using (bucket_id = 'plt-imagens' and (select plt_privado.fn_pode('configuracoes.imagens.enviar')));
    drop policy if exists plt_imagens_estoque_logistica on storage.objects;
    create policy plt_imagens_estoque_logistica on storage.objects for insert to authenticated
      with check (bucket_id = 'plt-imagens' and (storage.foldername(name))[1] = 'produtos'
                  and (select plt_privado.fn_pode('logistica.estoque.imagem')));
  end if;
end $$;

-- ------------------------------- 2 · ninguém lê o nível dos outros direto
-- As colunas novas nunca tiveram grant; as antigas (e o vazamento do super
-- admin) fecham aqui. Uma tela antiga que ainda as peça recebe erro.
revoke select (papel, super_admin, modulos, pode_auxiliar, nivel, areas, cargo_id, permissoes_extra,
               permissoes_tiradas, permissoes_efetivas, conta_teste) on public.plt_usuarios from authenticated, anon;

-- ---------------------------------------- 3 · as portas de Cargos e permissões
create or replace function plt_privado.fn_sou_super() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.plt_usuarios u where u.id = plt_privado.fn_usuario_atual() and u.nivel = 'super_admin')
$$;

-- As opções para quem olha: áreas, níveis que pode dar e os cargos que pode escolher.
create or replace function plt_privado.fn_cargos_visiveis() returns setof public.plt_cargos
language sql stable security definer set search_path = '' as $$
  select c.* from public.plt_cargos c, public.plt_usuarios eu
   where eu.id = plt_privado.fn_usuario_atual()
     and c.tipo = 'cargo'
     and case eu.nivel
           when 'super_admin' then true
           when 'admin' then c.nivel <> 'super_admin'
           when 'gestor' then plt_privado.fn_nivel_ordem(c.nivel) < 3 and c.area = any (eu.areas) and c.modo is null
           else false
         end
$$;

create or replace function public.plt_fn_cargos() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_super boolean := plt_privado.fn_sou_super();
begin
  if not plt_privado.fn_pode('configuracoes.cargos.ver') then
    raise exception 'Você não tem acesso aos cargos.' using errcode = 'insufficient_privilege';
  end if;
  return jsonb_build_object(
    'areas', plt_privado.fn_areas_lista(),
    'niveis', plt_privado.fn_niveis_que_posso(),
    'posso_dar', to_jsonb(plt_privado.fn_permissoes_que_posso_dar(plt_privado.fn_usuario_atual())),
    'pode_gerir', plt_privado.fn_pode('configuracoes.cargos.gerir'),
    'cargos', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', c.id, 'nome', c.nome, 'nivel', c.nivel, 'area', c.area, 'modo', c.modo,
               'completo', '*' = any (c.permissoes),
               'permissoes', to_jsonb(plt_privado.fn_permissoes_calcular(c.nivel, c.permissoes, '{}', '{}')),
               'arquivado_em', c.arquivado_em,
               -- para quem está abaixo, o dono conta como Admin
               'pessoas', (select count(*)::int from public.plt_usuarios u
                             join public.plt_cargos uc on uc.id = u.cargo_id
                            where u.arquivado_em is null
                              and (u.cargo_id = c.id or (not v_super and c.chave = 'admin' and uc.nivel = 'super_admin'))),
               'pode_editar', plt_privado.fn_pode_gerir_cargo(c.nivel))
             order by c.arquivado_em nulls first, plt_privado.fn_nivel_ordem(c.nivel) desc, c.nome)
        from plt_privado.fn_cargos_visiveis() c), '[]'::jsonb));
end $$;

create or replace function plt_privado.fn_areas_lista() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', a.id, 'codigo', a.chave, 'nome', a.nome) order by a.id), '[]'::jsonb)
    from public.plt_cargos a where a.tipo = 'area' and a.arquivado_em is null
$$;

create or replace function plt_privado.fn_niveis_que_posso() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(n.nivel order by plt_privado.fn_nivel_ordem(n.nivel) desc), '[]'::jsonb)
    from unnest(array['super_admin', 'admin', 'gestor', 'administrativo', 'operador']) n (nivel), public.plt_usuarios eu
   where eu.id = plt_privado.fn_usuario_atual()
     and (eu.nivel = 'super_admin'
          or plt_privado.fn_nivel_ordem(n.nivel) < plt_privado.fn_nivel_ordem(eu.nivel)
          -- o admin cria outro admin, como hoje; nunca acima
          or (eu.nivel = 'admin' and n.nivel = 'admin'))
$$;

-- Editar cargo: só de nível ABAIXO; cargo de nível Admin, só o super admin.
create or replace function plt_privado.fn_pode_gerir_cargo(p_nivel text) returns boolean
language sql stable security definer set search_path = '' as $$
  select plt_privado.fn_pode('configuracoes.cargos.gerir')
     and (plt_privado.fn_pode('super.cargos_admin')
          or coalesce((select plt_privado.fn_nivel_ordem(p_nivel) < least(plt_privado.fn_nivel_ordem(eu.nivel), 4)
                         from public.plt_usuarios eu where eu.id = plt_privado.fn_usuario_atual()), false))
$$;

create or replace function public.plt_fn_cargo_salvar(
  p_id bigint, p_nome text, p_nivel text, p_area text, p_permissoes text[], p_modo text default null) returns bigint
language plpgsql security definer set search_path = '' as $$
declare
  v_eu     uuid := plt_privado.fn_usuario_atual();
  v_antes  public.plt_cargos%rowtype;
  v_perm   text[] := coalesce(p_permissoes, '{}');
  v_mudou  text[];
  v_id     bigint := p_id;
begin
  if v_eu is null or not plt_privado.fn_pode_gerir_cargo(p_nivel) then
    raise exception 'Você só cria e edita cargos de nível abaixo do seu.' using errcode = 'insufficient_privilege';
  end if;
  if nullif(btrim(p_nome), '') is null then
    raise exception 'Dê um nome ao cargo.' using errcode = 'check_violation';
  end if;
  if p_nivel = 'super_admin' then
    raise exception 'Este nível tem um cargo só, que já existe.' using errcode = 'check_violation';
  end if;
  if not exists (select 1 from public.plt_cargos a where a.tipo = 'area' and a.chave = p_area and a.arquivado_em is null) then
    raise exception 'Escolha a área do cargo.' using errcode = 'check_violation';
  end if;
  if p_modo is not null and plt_privado.fn_nivel_ordem(p_nivel) > 1 then
    raise exception 'O cargo que vive numa tela só é de nível Operador.' using errcode = 'check_violation';
  end if;
  if p_id is not null then
    select * into v_antes from public.plt_cargos c where c.id = p_id and c.tipo = 'cargo' for update;
    if v_antes.id is null or not plt_privado.fn_pode_gerir_cargo(v_antes.nivel) then
      raise exception 'Você só cria e edita cargos de nível abaixo do seu.' using errcode = 'insufficient_privilege';
    end if;
  end if;
  perform plt_privado.fn_permissoes_conferir(v_perm, p_nivel = 'admin');
  -- Ninguém dá (nem tira de um cargo) permissão que não tem.
  v_mudou := array(select x from unnest(v_perm) x where not (x = any (coalesce(v_antes.permissoes, '{}')))
                   union select x from unnest(coalesce(v_antes.permissoes, '{}')) x where not (x = any (v_perm)));
  if not (v_mudou <@ (plt_privado.fn_permissoes_que_posso_dar(v_eu) || array['*']
                      || array(select k.codigo from plt_privado.fn_catalogo() k where k.modo is not null))) then
    raise exception 'Você não tem esta permissão, então não pode dar nem tirar.' using errcode = 'insufficient_privilege';
  end if;
  perform set_config('plt.permissoes_motivo', 'mudança no cargo', true);
  if p_id is null then
    insert into public.plt_cargos (nome, nivel, area, permissoes, modo, criado_por)
      values (btrim(p_nome), p_nivel, p_area, v_perm, p_modo, v_eu) returning id into v_id;
  else
    update public.plt_cargos set nome = btrim(p_nome), nivel = p_nivel, area = p_area, permissoes = v_perm, modo = p_modo where id = p_id;
    if not exists (select 1 from public.plt_usuarios u where u.ativo and u.nivel in ('super_admin', 'admin')
                     and (u.nivel = 'super_admin' or 'configuracoes.permissoes.ajustar' = any (u.permissoes_efetivas))) then
      raise exception 'Alguém precisa continuar podendo mexer nas permissões.' using errcode = 'check_violation';
    end if;
  end if;
  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
  select v_eu, case when p_id is null then 'cargo_criado' else 'cargo_editado' end,
         jsonb_build_object('cargo_id', v_id, 'nome', c.nome,
           'antes', case when p_id is null then null else to_jsonb(v_antes) - 'criado_por' end,
           'depois', to_jsonb(c) - 'criado_por')
    from public.plt_cargos c where c.id = v_id;
  return v_id;
exception when unique_violation then
  raise exception 'Já existe um cargo com este nome.' using errcode = 'unique_violation';
end $$;

create or replace function public.plt_fn_cargo_arquivar(p_id bigint, p_trocar_por bigint default null) returns integer
language plpgsql security definer set search_path = '' as $$
declare
  v_eu   uuid := plt_privado.fn_usuario_atual();
  v_c    public.plt_cargos%rowtype;
  v_novo public.plt_cargos%rowtype;
  v_n    integer;
begin
  select * into v_c from public.plt_cargos c where c.id = p_id and c.tipo = 'cargo' for update;
  if v_eu is null or v_c.id is null or not plt_privado.fn_pode_gerir_cargo(v_c.nivel) then
    raise exception 'Você só arquiva cargos de nível abaixo do seu.' using errcode = 'insufficient_privilege';
  end if;
  if v_c.arquivado_em is not null then
    return 0;
  end if;
  if v_c.chave in ('super_admin', 'admin', 'tablet') then
    raise exception 'Este cargo é usado pela própria plataforma e não se arquiva.' using errcode = 'check_violation';
  end if;
  select count(*)::int into v_n from public.plt_usuarios u where u.cargo_id = p_id;
  if v_n > 0 then
    if p_trocar_por is null or p_trocar_por = p_id then
      raise exception 'Este cargo tem % pessoa(s). Escolha para qual cargo elas vão.', v_n using errcode = 'check_violation';
    end if;
    select * into v_novo from public.plt_cargos c where c.id = p_trocar_por and c.tipo = 'cargo' and c.arquivado_em is null;
    if v_novo.id is null or not plt_privado.fn_pode_gerir_cargo(v_novo.nivel) or not plt_privado.fn_posso_dar_cargo(v_novo.id) then
      raise exception 'Você não pode passar as pessoas para este cargo.' using errcode = 'insufficient_privilege';
    end if;
    perform set_config('plt.permissoes_motivo', 'o cargo "' || v_c.nome || '" foi arquivado', true);
    update public.plt_usuarios u set cargo_id = v_novo.id where u.cargo_id = p_id;
  end if;
  update public.plt_cargos set arquivado_em = now() where id = p_id;
  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
  values (v_eu, 'cargo_arquivado', jsonb_build_object('cargo_id', p_id, 'nome', v_c.nome, 'pessoas', v_n, 'trocado_por', p_trocar_por));
  return v_n;
end $$;

create or replace function public.plt_fn_area_salvar(p_id bigint, p_nome text, p_arquivar boolean default false) returns bigint
language plpgsql security definer set search_path = '' as $$
declare
  v_id    bigint := p_id;
  v_antes public.plt_cargos%rowtype;
  v_chave text;
begin
  if not plt_privado.fn_pode('super.areas') then
    raise exception 'Você não tem a permissão de mudar as áreas.' using errcode = 'insufficient_privilege';
  end if;
  if nullif(btrim(p_nome), '') is null then
    raise exception 'Dê um nome à área.' using errcode = 'check_violation';
  end if;
  if p_id is null then
    v_chave := btrim(regexp_replace(translate(lower(btrim(p_nome)), 'áàâãäéèêëíìîïóòôõöúùûüç', 'aaaaaeeeeiiiiooooouuuuc'), '[^a-z0-9]+', '_', 'g'), '_');
    insert into public.plt_cargos (tipo, chave, nome, criado_por)
      values ('area', v_chave, btrim(p_nome), plt_privado.fn_usuario_atual()) returning id into v_id;
  else
    select * into v_antes from public.plt_cargos a where a.id = p_id and a.tipo = 'area' for update;
    if v_antes.id is null then
      raise exception 'Área não encontrada.' using errcode = 'no_data_found';
    end if;
    if coalesce(p_arquivar, false) and exists (select 1 from public.plt_cargos c where c.tipo = 'cargo' and c.area = v_antes.chave and c.arquivado_em is null) then
      raise exception 'Ainda há cargos nesta área. Mude a área deles antes.' using errcode = 'check_violation';
    end if;
    update public.plt_cargos set nome = btrim(p_nome), arquivado_em = case when p_arquivar then now() end where id = p_id;
  end if;
  insert into public.plt_logs_atividade (usuario_id, acao, contexto)
  values (plt_privado.fn_usuario_atual(), 'area_salva', jsonb_build_object('area_id', v_id, 'antes', v_antes.nome, 'depois', btrim(p_nome), 'arquivada', coalesce(p_arquivar, false)));
  return v_id;
exception when unique_violation then
  raise exception 'Já existe uma área com este nome.' using errcode = 'unique_violation';
end $$;

-- ------------------------------------------------------ 4 · as portas da Equipe
-- Posso dar este cargo? Nível abaixo do meu (o admin também dá Admin), da minha
-- área se sou gestor, e sem nenhuma permissão que eu não tenha.
create or replace function plt_privado.fn_posso_dar_cargo(p_cargo_id bigint) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from plt_privado.fn_cargos_visiveis() c, public.plt_usuarios eu
     where c.id = p_cargo_id and c.arquivado_em is null and eu.id = plt_privado.fn_usuario_atual()
       and (eu.nivel = 'super_admin'
            or ((plt_privado.fn_nivel_ordem(c.nivel) < plt_privado.fn_nivel_ordem(eu.nivel) or (eu.nivel = 'admin' and c.nivel = 'admin'))
                and plt_privado.fn_permissoes_calcular(c.nivel, c.permissoes, '{}', '{}')
                    <@ plt_privado.fn_permissoes_que_posso_dar(eu.id))))
$$;

create or replace function public.plt_fn_equipe_abertura() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_eu    uuid := plt_privado.fn_usuario_atual();
  v_super boolean := plt_privado.fn_sou_super();
  v_todos boolean;
begin
  if v_eu is null or not plt_privado.fn_pode('configuracoes.equipe.ver') then
    raise exception 'Você não tem acesso à equipe.' using errcode = 'insufficient_privilege';
  end if;
  -- o admin vê todo mundo (só mexe em quem está abaixo); o gestor, só o time dele
  select u.nivel in ('super_admin', 'admin') into v_todos from public.plt_usuarios u where u.id = v_eu;
  return jsonb_build_object(
    'areas', plt_privado.fn_areas_lista(),
    'niveis', plt_privado.fn_niveis_que_posso(),
    'posso_dar', to_jsonb(plt_privado.fn_permissoes_que_posso_dar(v_eu)),
    'cargos', coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'nome', c.nome, 'nivel', c.nivel, 'area', c.area, 'modo', c.modo)
                                         order by plt_privado.fn_nivel_ordem(c.nivel) desc, c.nome)
                          from plt_privado.fn_cargos_visiveis() c
                         where c.arquivado_em is null and plt_privado.fn_posso_dar_cargo(c.id)), '[]'::jsonb),
    'setores_que_giro', to_jsonb(array(select plt_privado.fn_setores_que_giro('configuracoes.equipe.cadastrar', 'configuracoes.equipe.vinculos'))),
    -- a conta do tablet de cada setor é do APARELHO, não de uma pessoa (E-114)
    'pessoas', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', u.id, 'nome', u.nome, 'usuario', u.usuario, 'email', u.email, 'telefone', u.telefone,
               'matricula', u.matricula, 'senha_padrao', u.senha_padrao, 'ativo', u.ativo, 'arquivado_em', u.arquivado_em,
               'foto_caminho', u.foto_caminho, 'conta_teste', u.conta_teste,
               'nivel', case when escondido then 'admin' else u.nivel end,
               'areas', case when escondido then (select to_jsonb(array[a.area]) from public.plt_cargos a where a.chave = 'admin' and a.tipo = 'cargo') else to_jsonb(u.areas) end,
               'cargo_id', case when escondido then plt_privado.fn_cargo_da_chave('admin') else u.cargo_id end,
               'cargo', case when escondido then (select a.nome from public.plt_cargos a where a.chave = 'admin' and a.tipo = 'cargo') else c.nome end,
               'personalizado', not escondido and (cardinality(u.permissoes_extra) + cardinality(u.permissoes_tiradas) > 0),
               'ultima_atividade', (select max(l.criado_em) from public.plt_logs_atividade l where l.usuario_id = u.id),
               'pode_mexer', u.id <> v_eu and plt_privado.fn_usuario_alcanca(v_eu, u.id),
               'setores', coalesce((select jsonb_agg(jsonb_build_object('setor_id', us.setor_id, 'nome', s.nome, 'gestor', us.lider_do_setor) order by s.ordem, s.id)
                                      from public.plt_usuario_setores us join public.plt_setores s on s.id = us.setor_id
                                     where us.usuario_id = u.id), '[]'::jsonb))
             order by u.nome, u.id)
        from public.plt_usuarios u
        left join public.plt_cargos c on c.id = u.cargo_id
        cross join lateral (select u.nivel = 'super_admin' and not v_super as escondido) e
       where not u.conta_tablet
         and (v_todos or u.id = v_eu or plt_privado.fn_usuario_alcanca(v_eu, u.id))), '[]'::jsonb));
end $$;

-- A ficha de permissões de uma pessoa (a árvore e o "ver como esta pessoa vê").
create or replace function public.plt_fn_pessoa_permissoes(p_usuario_id uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_eu uuid := plt_privado.fn_usuario_atual();
begin
  if v_eu is null or not plt_privado.fn_pode('configuracoes.permissoes.ajustar')
     or not plt_privado.fn_eh_do_meu_time(p_usuario_id) then
    raise exception 'Você só vê as permissões de quem é do seu time.' using errcode = 'insufficient_privilege';
  end if;
  return (select jsonb_build_object(
                   'usuario_id', u.id, 'nome', u.nome, 'nivel', u.nivel, 'cargo_id', u.cargo_id, 'cargo', c.nome,
                   'do_cargo', to_jsonb(plt_privado.fn_permissoes_calcular(u.nivel, coalesce(c.permissoes, '{}'), '{}', '{}')),
                   'extra', to_jsonb(u.permissoes_extra), 'tiradas', to_jsonb(u.permissoes_tiradas),
                   'efetivas', to_jsonb(u.permissoes_efetivas),
                   'posso_dar', to_jsonb(plt_privado.fn_permissoes_que_posso_dar(v_eu)))
            from public.plt_usuarios u left join public.plt_cargos c on c.id = u.cargo_id where u.id = p_usuario_id);
end $$;

create or replace function public.plt_fn_pessoa_cargo(p_usuario_id uuid, p_cargo_id bigint, p_areas text[] default null) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_eu uuid := plt_privado.fn_usuario_atual();
  v_u  public.plt_usuarios%rowtype;
  v_c  public.plt_cargos%rowtype;
begin
  select * into v_u from public.plt_usuarios where id = p_usuario_id for update;
  if v_eu is null or v_u.id is null or not plt_privado.fn_pode('configuracoes.permissoes.ajustar')
     or not plt_privado.fn_eh_do_meu_time(p_usuario_id) then
    raise exception 'Você só troca o cargo de quem é do seu time.' using errcode = 'insufficient_privilege';
  end if;
  if v_u.conta_tablet then
    raise exception 'A conta do tablet de um setor não troca de cargo.' using errcode = 'check_violation';
  end if;
  if p_cargo_id is distinct from v_u.cargo_id and not plt_privado.fn_posso_dar_cargo(p_cargo_id) then
    raise exception 'Você não pode dar este cargo.' using errcode = 'insufficient_privilege';
  end if;
  select * into v_c from public.plt_cargos where id = p_cargo_id;
  if p_areas is not null and exists (select 1 from unnest(p_areas) x where not exists
       (select 1 from public.plt_cargos a where a.tipo = 'area' and a.chave = x and a.arquivado_em is null)) then
    raise exception 'Escolha uma área que exista.' using errcode = 'check_violation';
  end if;
  -- só o super admin define a área de um admin; o gestor não muda a área de ninguém
  if p_areas is not null and not plt_privado.fn_sou_super()
     and (v_c.nivel = 'admin' or not plt_privado.fn_pode('configuracoes.equipe.editar')) then
    raise exception 'Você não pode mudar a área desta pessoa.' using errcode = 'insufficient_privilege';
  end if;
  if plt_privado.fn_ultimo_que_administra(p_usuario_id)
     and not ('*' = any (v_c.permissoes) or 'configuracoes.permissoes.ajustar' = any (v_c.permissoes) or v_c.nivel = 'super_admin') then
    raise exception 'Alguém precisa continuar podendo mexer nas permissões.' using errcode = 'check_violation';
  end if;
  if v_u.nivel = 'super_admin' and v_c.nivel <> 'super_admin'
     and not exists (select 1 from public.plt_usuarios u where u.nivel = 'super_admin' and u.ativo and u.id <> v_u.id) then
    raise exception 'A plataforma precisa de pelo menos uma pessoa neste nível.' using errcode = 'check_violation';
  end if;
  update public.plt_usuarios
     set cargo_id = p_cargo_id,
         areas = coalesce(p_areas, case when p_cargo_id is distinct from cargo_id then array[v_c.area] else areas end)
   where id = p_usuario_id;
end $$;

create or replace function public.plt_fn_pessoa_ajustar(p_usuario_id uuid, p_extra text[], p_tiradas text[]) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_eu      uuid := plt_privado.fn_usuario_atual();
  v_u       public.plt_usuarios%rowtype;
  v_cargo   text[];
  v_extra   text[];
  v_tiradas text[];
begin
  select * into v_u from public.plt_usuarios where id = p_usuario_id for update;
  if v_eu is null or v_u.id is null or not plt_privado.fn_pode('configuracoes.permissoes.ajustar')
     or not plt_privado.fn_eh_do_meu_time(p_usuario_id) then
    raise exception 'Você só ajusta as permissões de quem é do seu time.' using errcode = 'insufficient_privilege';
  end if;
  if v_u.conta_tablet or v_u.nivel = 'super_admin' then
    raise exception 'Esta conta não tem ajuste de permissão.' using errcode = 'check_violation';
  end if;
  perform plt_privado.fn_permissoes_conferir(coalesce(p_extra, '{}') || coalesce(p_tiradas, '{}'));
  select plt_privado.fn_permissoes_calcular(c.nivel, c.permissoes, '{}', '{}') into v_cargo
    from public.plt_cargos c where c.id = v_u.cargo_id;
  -- extra que o cargo já dá (e tirada que ele não tem) não é ajuste
  v_extra := array(select distinct x from unnest(coalesce(p_extra, '{}')) x where not (x = any (coalesce(v_cargo, '{}'))) order by x);
  v_tiradas := array(select distinct x from unnest(coalesce(p_tiradas, '{}')) x where x = any (coalesce(v_cargo, '{}')) order by x);
  if exists (
       (select unnest(v_extra) except select unnest(v_u.permissoes_extra))
       union all (select unnest(v_u.permissoes_extra) except select unnest(v_extra))
       union all (select unnest(v_tiradas) except select unnest(v_u.permissoes_tiradas))
       union all (select unnest(v_u.permissoes_tiradas) except select unnest(v_tiradas))
       except select unnest(plt_privado.fn_permissoes_que_posso_dar(v_eu))) then
    raise exception 'Você não tem esta permissão, então não pode dar nem tirar.' using errcode = 'insufficient_privilege';
  end if;
  if 'configuracoes.permissoes.ajustar' = any (v_tiradas) and plt_privado.fn_ultimo_que_administra(p_usuario_id) then
    raise exception 'Alguém precisa continuar podendo mexer nas permissões.' using errcode = 'check_violation';
  end if;
  update public.plt_usuarios set permissoes_extra = v_extra, permissoes_tiradas = v_tiradas where id = p_usuario_id;
  return public.plt_fn_pessoa_permissoes(p_usuario_id);
end $$;

-- O caminho de reserva da tela (quando a abertura falha): o perfil e os setores, numa leitura.
create or replace function public.plt_fn_meu_perfil() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('perfil', plt_privado.fn_meu_perfil(), 'vinculos', plt_privado.fn_meus_vinculos())
$$;
revoke all on function public.plt_fn_meu_perfil() from public, anon;
grant execute on function public.plt_fn_meu_perfil() to authenticated;

-- ----------------------------- 5 · a função do servidor pergunta ao mesmo motor
-- `autenticacao` roda com a chave de serviço: diz QUEM pede e recebe a resposta
-- do motor para aquela pessoa. Só a chave de serviço executa.
create or replace function public.plt_fn_equipe_autorizar(
  p_auth uuid, p_acao text, p_alvo uuid default null, p_cargo_id bigint default null,
  p_setores bigint[] default '{}', p_gestor_de bigint[] default '{}', p_areas text[] default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_eu     public.plt_usuarios%rowtype;
  v_antes  text := current_setting('request.jwt.claim.sub', true);
  v_claims text := current_setting('request.jwt.claims', true);
  v_erro   text;
  v_codigo text := case p_acao when 'cadastrar' then 'configuracoes.equipe.cadastrar' when 'editar' then 'configuracoes.equipe.editar'
                               when 'pin' then 'configuracoes.equipe.pin' when 'pin_setor' then 'configuracoes.setores.pin'
                               when 'espiar_pin' then 'producao.quadro.espiar_pin' end;
begin
  select * into v_eu from public.plt_usuarios u where u.auth_user_id = p_auth and u.ativo;
  if v_eu.id is null or v_codigo is null then
    return jsonb_build_object('pode', false, 'erro', 'Sessão inválida. Entre de novo.');
  end if;
  -- responde como a pessoa, pelo mesmo caminho das telas
  perform set_config('request.jwt.claim.sub', p_auth::text, true);
  perform set_config('request.jwt.claims', jsonb_build_object('sub', p_auth, 'role', 'authenticated')::text, true);
  v_erro := case
    when not plt_privado.fn_pode(v_codigo) then 'Você não tem esta permissão. Fale com um administrador.'
    when p_acao in ('editar', 'pin') and p_alvo is distinct from v_eu.id and not plt_privado.fn_eh_do_meu_time(p_alvo)
      then 'Você só mexe em quem é do seu time e está abaixo do seu nível.'
    when p_acao = 'pin' and p_alvo = v_eu.id and plt_privado.fn_nivel_ordem(v_eu.nivel) < 4
      then 'O seu PIN é definido por quem está acima de você.'
    when p_cargo_id is not null
         and (p_alvo is null or p_cargo_id is distinct from (select a.cargo_id from public.plt_usuarios a where a.id = p_alvo))
         and not plt_privado.fn_posso_dar_cargo(p_cargo_id) then 'Você não pode dar este cargo.'
    when p_acao = 'cadastrar' and p_cargo_id is null then 'Escolha o cargo da pessoa.'
    when p_acao = 'cadastrar' and exists (
           select 1 from unnest(p_setores) s where s not in (select plt_privado.fn_setores_que_giro('configuracoes.equipe.cadastrar')))
      then 'Você só cadastra gente nos setores em que é gestor.'
    -- o gestor de produção cadastra no time dele: num setor que ele gere, ou na
    -- mesma área quando ela não tem setor (a pessoa nasce com a área do cargo)
    when p_acao = 'cadastrar' and cardinality(p_setores) = 0 and v_eu.nivel = 'gestor'
         and (select c.area in ('producao', 'pcp_pedidos', 'logistica', 'rotas') from public.plt_cargos c where c.id = p_cargo_id)
      then 'Escolha um setor seu para a pessoa.'
    when p_areas is not null and exists (select 1 from unnest(p_areas) x where not exists
           (select 1 from public.plt_cargos a where a.tipo = 'area' and a.chave = x and a.arquivado_em is null))
      then 'Escolha uma área que exista.'
    -- a área de um admin só o dono define; o gestor não muda a área de ninguém
    when p_areas is not null and not plt_privado.fn_sou_super()
         -- SESSAO-76c (B-045): ao cadastrar, a área do próprio cargo escolhido não é "mudar a
         -- área" (a pessoa nasce com ela) — o gestor cadastra no time, com a área dele
         and not (p_acao = 'cadastrar' and p_areas <@ coalesce((select array[c.area] from public.plt_cargos c where c.id = p_cargo_id), '{}'::text[]))
         and (not plt_privado.fn_pode('configuracoes.equipe.editar')
              or coalesce((select c.nivel = 'admin' from public.plt_cargos c
                            where c.id = coalesce(p_cargo_id, (select a.cargo_id from public.plt_usuarios a where a.id = p_alvo))), false))
      then 'Você não pode mudar a área desta pessoa.'
    when cardinality(p_gestor_de) > 0 and not plt_privado.fn_pode('producao.setor.qualquer')
      then 'Só um administrador define quem é gestor de setor.'
    when p_acao = 'editar' and p_cargo_id is not null and plt_privado.fn_ultimo_que_administra(p_alvo)
         and (select not (c.nivel in ('super_admin', 'admin')) from public.plt_cargos c where c.id = p_cargo_id)
      then 'Esta é a última pessoa que administra a plataforma. Escolha outra antes.'
  end;
  perform set_config('request.jwt.claim.sub', coalesce(v_antes, ''), true);
  perform set_config('request.jwt.claims', coalesce(v_claims, ''), true);
  return jsonb_build_object('pode', v_erro is null, 'erro', v_erro, 'quem', v_eu.id);
end $$;

revoke all on function
  public.plt_fn_cargos(), public.plt_fn_cargo_salvar(bigint, text, text, text, text[], text), public.plt_fn_cargo_arquivar(bigint, bigint),
  public.plt_fn_area_salvar(bigint, text, boolean), public.plt_fn_equipe_abertura(), public.plt_fn_pessoa_permissoes(uuid),
  public.plt_fn_pessoa_cargo(uuid, bigint, text[]), public.plt_fn_pessoa_ajustar(uuid, text[], text[]),
  public.plt_fn_equipe_autorizar(uuid, text, uuid, bigint, bigint[], bigint[], text[]),
  plt_privado.fn_sou_super(), plt_privado.fn_cargos_visiveis(), plt_privado.fn_areas_lista(), plt_privado.fn_niveis_que_posso(),
  plt_privado.fn_pode_gerir_cargo(text), plt_privado.fn_posso_dar_cargo(bigint)
from public, anon, authenticated;
grant execute on function
  public.plt_fn_cargos(), public.plt_fn_cargo_salvar(bigint, text, text, text, text[], text), public.plt_fn_cargo_arquivar(bigint, bigint),
  public.plt_fn_area_salvar(bigint, text, boolean), public.plt_fn_equipe_abertura(), public.plt_fn_pessoa_permissoes(uuid),
  public.plt_fn_pessoa_cargo(uuid, bigint, text[]), public.plt_fn_pessoa_ajustar(uuid, text[], text[])
to authenticated;
grant execute on function public.plt_fn_equipe_autorizar(uuid, text, uuid, bigint, bigint[], bigint[], text[]) to service_role;
