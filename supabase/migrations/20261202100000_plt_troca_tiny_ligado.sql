-- ============================================================================
-- PLATAFORMA DE PRODUÇÃO DOMOBY · SESSAO-59b — a janela da troca sabe se a
-- ida ao Tiny está ligada
-- Data: 2026-12-02 · fila do Escritório · OK do dono no chat da sala (02/12):
-- "Pode fazer esse ajuste".
--
-- A janela "Trocar com peça de outro pedido" (aberta pelo card) mostrava os
-- botões "Voltar para Em aberto (Tiny)" e "Voltar para Preparando envio (Tiny)"
-- ativos mesmo com a ida ao Tiny desligada — só ao confirmar o banco recusava
-- explicando. A janela de liberar peça já sabe (vem na leitura da Expedição).
-- Aqui a porta de leitura da troca passa a dizer também `tiny_ligado`, com a
-- MESMA conta das outras telas (plt_privado.fn_tiny_entrega_desde() is not null).
--
-- Só estrutura: recria a porta pública de leitura (mesma assinatura, mesma
-- régua, mesmos grants), parte da versão viva (20261201100000). Não grava, não
-- muda e não apaga dado nenhum. A regra da troca (plt_privado.fn_troca_*) e a
-- porta de escrita NÃO mudam. Idempotente.
-- ============================================================================

create or replace function public.plt_fn_troca_avaliar(p_peca_id bigint, p_numero integer default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
begin
  -- ⏳ provisória: a mesma régua do "Liberar peça" (logística, PCP e admin)
  if plt_privado.fn_usuario_atual() is null or not plt_privado.fn_pode_ver_expedicao() then
    raise exception 'Trocar peça entre pedidos é gesto da logística, do PCP ou de admin.'
      using errcode = 'insufficient_privilege';
  end if;
  -- SESSAO-59b: + a ida ao Tiny ligada (desligada, a janela apaga as duas saídas do Tiny e diz o porquê)
  return coalesce(plt_privado.fn_troca_avaliar(p_peca_id, p_numero), '{}'::jsonb)
         || jsonb_build_object('tiny_ligado', plt_privado.fn_tiny_entrega_desde() is not null);
end;
$$;
comment on function public.plt_fn_troca_avaliar(bigint, integer) is
  'SESSAO-59 (+59b: tiny_ligado): a janela "Trocar peça do pedido N" (só leitura) — sem número, a peça e se pode trocar; com o número, as peças do outro pedido que podem trocar com ela ou o motivo; e se a ida ao Tiny está ligada.';
revoke all on function public.plt_fn_troca_avaliar(bigint, integer) from public, anon;
grant execute on function public.plt_fn_troca_avaliar(bigint, integer) to authenticated;
