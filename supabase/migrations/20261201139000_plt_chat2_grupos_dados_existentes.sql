-- ============================================================================
-- SESSAO-65 · Chat 2.0 · Grupos — AJUSTE DE DADOS QUE JÁ EXISTEM
--
-- ⚠️ PRECISA DA AUTORIZAÇÃO DO DONO PARA MEXER EM DADOS. O publicador NÃO
-- aplica sem o "pode" escrito do dono (handoff da SESSAO-65, §6).
--
-- O que faz: os grupos que HOJE estão sem nenhum administrador ativo (quem
-- criou foi arquivado, por exemplo) ganham um — o membro mais antigo (ativo,
-- que não seja a conta do tablet) — e uma mensagem de sistema "virou
-- administrador" fica no grupo. É a regra nova "ninguém fica preso num grupo
-- sem admin" valendo também para o passado.
--
-- O que grava: para cada grupo nessa situação, muda o papel de UMA pessoa
-- (membro → administrador) e insere UMA mensagem de sistema. Nada é apagado.
-- Grupos com administrador ativo não mudam. Rodar de novo não faz nada (o
-- grupo já tem admin).
--
-- Conferência ANTES (só leitura) — quantos grupos serão tocados:
--   select count(*) from plt_chat_conversas c
--    where c.tipo = 'canal' and c.arquivada_em is null
--      and not exists (select 1 from plt_chat_participantes p join plt_usuarios u on u.id = p.usuario_id and u.ativo
--                       where p.conversa_id = c.id and p.saiu_em is null and p.papel = 'administrador');
-- Conferência DEPOIS: a mesma consulta dá 0 (ou só grupos sem nenhum membro ativo).
--
-- Depende da 20261201130000 (a regra plt_privado.fn_chat_garantir_admin).
-- ============================================================================
set local lock_timeout = '5s';

do $$
declare
  v_c bigint;
begin
  for v_c in
    select c.id
      from public.plt_chat_conversas c
     where c.tipo = 'canal' and c.arquivada_em is null
       and not exists (select 1 from public.plt_chat_participantes p
                         join public.plt_usuarios u on u.id = p.usuario_id and u.ativo
                        where p.conversa_id = c.id and p.saiu_em is null and p.papel = 'administrador')
     order by c.id
  loop
    perform plt_privado.fn_chat_garantir_admin(v_c);
  end loop;
end;
$$;
