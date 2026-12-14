-- ============================================================================
-- SESSAO-81 · 1 · AS CONTAS DE TABLET SEM O CHAT E SEM AS SUGESTÕES
--
-- AUTORIZAÇÃO DO DONO (14/12/2026, 04:56, chat do Cowork): "2 - Pode tirar".
--
-- Na conversão de 08/12, a regra de reserva devolveu às 6 contas de tablet, como
-- ajuste individual, tudo o que elas tinham e o cargo "Tablet do setor" não dá — e
-- o cargo, pela D-608, não dá o chat nem as sugestões. Ficaram estes 7 códigos em
-- cada conta. Esta atualização tira EXATAMENTE esses 7, SÓ das contas de aparelho
-- com o cargo de tablet. Mais nada, em mais ninguém.
--
-- O gatilho do cadastro recalcula a conta pronta; a trilha registra, com o motivo.
-- Idempotente: rodar de novo não acha nada para tirar e não grava nada.
-- ============================================================================
do $tablets$
declare
  v_tirar constant text[] := array['chat.conversar', 'chat.gravar', 'chat.grupo.criar', 'chat.ligar',
                                   'chat.mencionar_todos', 'chat.mensagem.fixar', 'inicio.sugestoes.enviar'];
  v_n int;
begin
  perform set_config('plt.permissoes_motivo',
    'SESSAO-81: as contas de tablet ficam com o que a tela delas abre, sem o chat e sem as sugestões (autorizado pelo dono em 14/12/2026: "Pode tirar")', true);
  update public.plt_usuarios u
     set permissoes_extra = array(select x from unnest(u.permissoes_extra) x where x <> all (v_tirar) order by x)
   where u.conta_tablet
     and u.cargo_id = (select c.id from public.plt_cargos c where c.tipo = 'cargo' and c.chave = 'tablet')
     and u.permissoes_extra && v_tirar;
  get diagnostics v_n = row_count;
  raise notice 'SESSAO-81: % conta(s) de tablet sem o chat e as sugestões', v_n;
  perform set_config('plt.permissoes_motivo', '', true);
end $tablets$;
