-- ============================================================================
-- SESSAO-81 · 4 · A MARCA DO ESPIÃO FECHADA PARA QUEM NÃO ESTÁ LOGADO
--
-- O alerta de segurança da Supabase: public.plt_espiao_marca() (security definer)
-- podia ser executada pelo visitante sem login. Ela só devolve o teste do modo espião
-- em que a pessoa logada está (para o visitante, vazio) — não vaza nada, mas não
-- precisa estar aberta. Só estrutura (permissão de execução).
--
-- Quem usa: o VALOR PADRÃO da coluna `espiao` das 31 tabelas marcadas. Quem grava
-- nelas é a pessoa logada (authenticated), a chave de serviço (as funções do servidor,
-- o n8n) e as portas security definer (com o dono delas). Nenhuma política nem visão
-- chama esta função (as regras chamam plt_privado.fn_espiao_atual direto), e o
-- visitante não grava em tabela marcada nenhuma (nenhuma regra para anon) —
-- conferido no banco local; a bateria das permissões prova.
-- ============================================================================
revoke execute on function public.plt_espiao_marca() from public, anon;
grant execute on function public.plt_espiao_marca() to authenticated, service_role;
