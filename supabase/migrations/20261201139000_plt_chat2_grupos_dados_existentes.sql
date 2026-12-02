-- ============================================================================
-- SESSAO-65 · Chat 2.0 · Grupos — os grupos que já existem
--
-- ↩️ SESSAO-68 (o dono, 02/12/2026 04:03: "Não existem grupos pois até então
-- não era possível criar um"): o ajuste de dados que dava um administrador aos
-- grupos sem nenhum NÃO é necessário. Este arquivo virou só CONFERÊNCIA DE
-- LEITURA: não grava, não muda e não apaga nada — conta os grupos sem
-- administrador ativo e avisa (NOTICE). Se aparecer algum, o publicador NÃO
-- aplica nada para ele: anota e leva ao dono (a regra viva
-- plt_privado.fn_chat_garantir_admin continua valendo para o que acontecer
-- daqui em diante: o último administrador que sai passa a vez).
--
-- A mesma conferência, para rodar à mão (só leitura):
--   select count(*) from plt_chat_conversas c
--    where c.tipo = 'canal'
--      and not exists (select 1 from plt_chat_participantes p join plt_usuarios u on u.id = p.usuario_id and u.ativo
--                       where p.conversa_id = c.id and p.saiu_em is null and p.papel = 'administrador');
--   → esperado: 0
-- ============================================================================
do $$
declare
  v_n integer;
begin
  select count(*) into v_n
    from public.plt_chat_conversas c
   where c.tipo = 'canal'
     and not exists (select 1 from public.plt_chat_participantes p
                       join public.plt_usuarios u on u.id = p.usuario_id and u.ativo
                      where p.conversa_id = c.id and p.saiu_em is null and p.papel = 'administrador');
  if v_n > 0 then
    raise notice 'Conferência (SESSAO-68): % grupo(s) sem administrador ativo — NADA foi mudado; anote e leve ao dono.', v_n;
  else
    raise notice 'Conferência (SESSAO-68): nenhum grupo sem administrador ativo.';
  end if;
end;
$$;
