-- ============================================================================
-- SESSAO-75 · AS DECISÕES DE 10/12 NO BANCO E A PERGUNTA DAS FUNÇÕES DO SERVIDOR
--
-- Só ESTRUTURA: nenhuma linha existente é gravada, mudada ou apagada.
--
--   1. Só o dono mexe num administrador (D-555, vigente pelo dono em 10/12/2026):
--      dados, cargo, permissões, áreas e arquivar de quem é Admin (ou o próprio
--      dono) — o gatilho recusa qualquer pessoa que não seja o super admin. É o
--      cinto por cima do motor (fn_usuario_alcanca já não deixa um admin alcançar
--      outro): vale também para porta nova que esquecer de perguntar.
--   2. plt_fn_servidor_pode — as funções do servidor (o disparo, a Interleads)
--      perguntam ao MESMO motor, com o login de quem chamou.
-- ============================================================================
set local lock_timeout = '5s';

-- ---------------------------------------------------------------- 1 · D-555
create or replace function plt_privado.fn_so_o_dono_mexe_em_admin() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_eu uuid;
begin
  -- a máquina (a função do servidor que já perguntou ao motor, os gatilhos) passa
  if plt_privado.fn_chamada_do_sistema() then
    return new;
  end if;
  if old.nivel not in ('admin', 'super_admin') then
    return new;
  end if;
  v_eu := plt_privado.fn_usuario_atual();
  if old.id = v_eu or exists (select 1 from public.plt_usuarios u where u.id = v_eu and u.ativo and u.nivel = 'super_admin') then
    return new;
  end if;
  if (new.nome, new.usuario, new.email, new.telefone, new.cpf, new.cargo_id, new.nivel, new.areas,
      new.permissoes_extra, new.permissoes_tiradas, new.ativo, new.arquivado_em)
     is distinct from
     (old.nome, old.usuario, old.email, old.telefone, old.cpf, old.cargo_id, old.nivel, old.areas,
      old.permissoes_extra, old.permissoes_tiradas, old.ativo, old.arquivado_em) then
    raise exception 'Só o dono mexe no cadastro de um administrador.' using errcode = 'insufficient_privilege';
  end if;
  return new;
end $$;
revoke all on function plt_privado.fn_so_o_dono_mexe_em_admin() from public, anon, authenticated;
comment on function plt_privado.fn_so_o_dono_mexe_em_admin() is
  'SESSAO-75 (D-555, vigente 10/12/2026): só o super admin edita, troca o cargo, as permissões, as áreas ou arquiva um Admin; o próprio admin mexe só no que é dele.';

drop trigger if exists plt_usuarios_so_o_dono_mexe_em_admin on public.plt_usuarios;
create trigger plt_usuarios_so_o_dono_mexe_em_admin before update on public.plt_usuarios
  for each row execute function plt_privado.fn_so_o_dono_mexe_em_admin();

-- --------------------------------------- 2 · a pergunta das funções do servidor
-- Devolve o id da pessoa ativa daquele login quando ela tem QUALQUER uma das
-- permissões (o super admin, sempre); nulo quando não tem. Só a chave de serviço chama.
create or replace function public.plt_fn_servidor_pode(p_auth uuid, p_codigos text[]) returns uuid
language sql stable security definer set search_path = '' as $$
  select u.id
    from public.plt_usuarios u
   where u.auth_user_id = p_auth and u.ativo
     and exists (select 1 from unnest(p_codigos) c where plt_privado.fn_usuario_pode(u.id, c))
$$;
revoke all on function public.plt_fn_servidor_pode(uuid, text[]) from public, anon, authenticated;
grant execute on function public.plt_fn_servidor_pode(uuid, text[]) to service_role;
comment on function public.plt_fn_servidor_pode(uuid, text[]) is
  'SESSAO-75: as funções do servidor (disparar-membro-individual, interleads) perguntam ao motor com o login de quem chamou. Devolve o id da pessoa se ela tem alguma das permissões; nulo se não.';
