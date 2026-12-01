-- ============================================================================
-- SESSAO-67 · Chat 2.0 — a auditoria final: o que precisava de arquivo próprio
--
-- As correções da auditoria nas portas, regras e gatilhos da noite foram feitas
-- NO PRÓPRIO arquivo de cada frente (nenhuma das 11 foi aplicada em produção —
-- recriar a mesma função em dois arquivos era um dos defeitos procurados).
-- Aqui só o que muda uma permissão que JÁ ESTÁ NO AR desde setembro:
--
--   · a leitura DIRETA (pela API) das tabelas de mensagens e de conversas sai
--     de quem tem login. Com ela, quem participa de uma conversa lia o texto
--     de uma mensagem APAGADA, o `dados` (caminho dos arquivos) e o id do
--     aparelho de quem enviou. O site não lê essas tabelas direto (nem o de
--     hoje, nem o novo: tudo passa pelas portas, que continuam iguais) — busca
--     em src/ por `.from('plt_chat_` dá zero, na main e nesta branch.
--     As regras de leitura (RLS) ficam como estão: sem a permissão, nada passa.
--
-- Não grava, não muda e não apaga dado nenhum. Idempotente (revoke repete).
-- Para voltar: grant select on public.plt_chat_conversas, public.plt_chat_mensagens to authenticated;
-- ============================================================================
set local lock_timeout = '5s';

revoke select on public.plt_chat_mensagens from authenticated;
revoke select on public.plt_chat_conversas from authenticated;

comment on table public.plt_chat_mensagens is
  'Mensagens do chat (SESSAO-26 → Chat 2.0): SÓ INSERÇÃO — o gatilho recusa editar e apagar fora da maquinaria do chat, até para a chave de serviço. autor_id nulo = o Sistema (aniversário). Conteúdo nunca vai para a trilha de atividade. SESSAO-67: leitura SÓ pelas portas plt_fn_chat_* (sem leitura direta pela API — o texto apagado e os dados não saem).';
