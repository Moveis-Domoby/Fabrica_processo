-- ============================================================================
-- SESSAO-82 · OS CARGOS — MUDA DADO (autorizado pelo dono em 14/12/2026, 04:52)
--
-- 1 · O cargo Vendedor fica SÓ com o Painel do vendedor, o chat que tinha e as
--     sugestões ("eles não terão praticamente nada de permissões além dessa tela,
--     do chat interno completo e das coisas pessoais"). Sai: Rotas, PCP,
--     Logística, Pedidos, Produção, o Comercial antigo e os avisos da logística.
--     As telas livres (Meu painel, Meus afazeres, Meu perfil, Avisos) continuam.
-- 2 · Os três cargos que programam a rota (a logística avalia) ganham ver e
--     responder os pedidos de vaga e definir a capacidade dos caminhões
--     (provisória: o pedido do dono diz "a logística avalia").
--
-- Só toca os 4 cargos pela chave; a conta pronta de quem tem esses cargos é
-- recalculada no fim. Rodar de novo não muda nada (idempotente). Os ajustes por
-- pessoa (extras e tiradas) não mudam.
-- ============================================================================
set local lock_timeout = '5s';

update public.plt_cargos
   set permissoes = array[
         'chat.conversar', 'chat.gravar', 'chat.grupo.criar', 'chat.ligar', 'chat.mencionar_todos', 'chat.mensagem.fixar',
         'inicio.sugestoes.enviar',
         'comercial.painel_vendedor.ver', 'comercial.painel_vendedor.pedir_vaga'],
       atualizado_em = now()
 where tipo = 'cargo' and chave = 'vendedor'
   and permissoes is distinct from array[
         'chat.conversar', 'chat.gravar', 'chat.grupo.criar', 'chat.ligar', 'chat.mencionar_todos', 'chat.mensagem.fixar',
         'inicio.sugestoes.enviar',
         'comercial.painel_vendedor.ver', 'comercial.painel_vendedor.pedir_vaga'];

update public.plt_cargos c
   set permissoes = c.permissoes || array(
         select x from unnest(array['rotas.vagas.ver', 'rotas.vagas.responder', 'rotas.capacidade.definir']) x
          where not (x = any (c.permissoes))),
       atualizado_em = now()
 where c.tipo = 'cargo' and c.chave in ('adm_logistica', 'adm_pcp_logistica', 'operador_rotas')
   and not (c.permissoes @> array['rotas.vagas.ver', 'rotas.vagas.responder', 'rotas.capacidade.definir']);

-- a conta pronta de quem tem esses cargos acompanha
update public.plt_usuarios u
   set permissoes_efetivas = plt_privado.fn_permissoes_calcular(u.nivel, c.permissoes, u.permissoes_extra, u.permissoes_tiradas)
  from public.plt_cargos c
 where c.id = u.cargo_id
   and c.chave in ('vendedor', 'adm_logistica', 'adm_pcp_logistica', 'operador_rotas')
   and u.permissoes_efetivas is distinct from
       plt_privado.fn_permissoes_calcular(u.nivel, c.permissoes, u.permissoes_extra, u.permissoes_tiradas);
