-- ============================================================================
-- SESSAO-82b · O TIPO DE MOTIVO "RECUSA DO PEDIDO DE VAGA" (só estrutura)
--
-- O check dos tipos de plt_motivos recriado com "vaga_recusa" e VALIDADO aqui
-- (E-19: o check de atualização antiga é "not valid"; a mais nova valida — o
-- validate saiu da base da SESSAO-51, 20261116010000). Arquivo pequeno de
-- propósito: os blocos da bateria que reaplicam a base da 51 reaplicam este logo
-- depois. Nenhuma linha muda (os motivos iniciais vêm em 20261214210000).
-- ============================================================================
set local lock_timeout = '5s';

alter table public.plt_motivos drop constraint if exists plt_motivos_tipo_ck;
alter table public.plt_motivos add constraint plt_motivos_tipo_ck
  check (tipo in ('nao_entregue', 'desfazer_entrega', 'devolucao', 'pausa', 'saida', 'standby', 'mover',
                  'entrega_parcial', 'conferencia', 'volta_pcp', 'vaga_recusa')) not valid;
alter table public.plt_motivos validate constraint plt_motivos_tipo_ck;
