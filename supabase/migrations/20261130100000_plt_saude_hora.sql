-- ============================================================================
-- SESSAO-58 · frente 2 — a HORA DO BANCO para o termômetro do sistema
--
-- O termômetro (função do servidor `saude`, chamada de fora pelo vigia do n8n
-- a cada 5 min) compara a hora do banco com a hora da função: diferença maior
-- que 60 s é falha. Nenhuma leitura que já existe devolve `now()` sem varrer
-- nada — esta é a função mínima que o pedido do dono autoriza ("a hora do
-- banco (now(), por uma leitura que já exista ou uma função mínima)").
--
-- Só estrutura: nenhuma tabela, nenhum dado gravado, mudado ou apagado.
-- Só a chave de serviço executa (é ela que o termômetro usa — o mesmo caminho
-- que quebrou em 29/11); público, anônimo e logado, não.
-- Pode rodar quantas vezes for preciso (create or replace).
-- ============================================================================

create or replace function public.plt_fn_saude_hora()
returns timestamptz
language sql
stable
set search_path = pg_catalog, pg_temp
as $$
  select now()
$$;

comment on function public.plt_fn_saude_hora() is
  'SESSAO-58: a hora do banco (now()) para o termômetro do sistema (função saude). Só service_role executa.';

revoke all on function public.plt_fn_saude_hora() from public, anon, authenticated;
grant execute on function public.plt_fn_saude_hora() to service_role;
