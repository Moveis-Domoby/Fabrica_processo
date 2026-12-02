-- ============================================================================
-- SESSAO-68 · Chat 2.0 — AJUSTE DE DADOS: as mensagens que JÁ estão apagadas
-- perdem o conteúdo e o histórico de edições.
--
-- ✅ AUTORIZADO PELO DONO, com todas as letras (02/12/2026, 04:03):
--    "Por enquanto, vamos deixar que apagar uma mensagem de fato delete ela da
--     existência, não vamos guardar esses dados por enquanto."
--    + o pedido da sessão: "as mensagens que já estão apagadas em produção têm
--    o conteúdo e o histórico apagados também. Autorizado pelo dono."
--
-- O que muda (só nas mensagens com apagada_em preenchido): o texto vira vazio,
-- os dados somem, e saem as versões anteriores (histórico de edições), as
-- reações, favoritas, fixação, votos, ciências e "ouvido" delas — pela MESMA
-- maquinaria da porta de apagar (plt_privado.fn_chat_apagar_conteudo, da
-- 20261202100000, que precisa estar aplicada antes). A marca fica: quem
-- (autor) e quando (apagada_em). Nada muda nas mensagens não apagadas nem no
-- histórico de edição delas.
--
-- Conferência ANTES (só leitura) — anote os números:
--   select count(*) as apagadas_com_conteudo
--     from public.plt_chat_mensagens m
--    where m.apagada_em is not null and (m.texto <> '' or m.dados is not null);
--   select count(*) as versoes_de_apagadas
--     from public.plt_chat_versoes v join public.plt_chat_mensagens m on m.id = v.mensagem_id
--    where m.apagada_em is not null;
--   select count(*) as apagadas_total from public.plt_chat_mensagens where apagada_em is not null;
-- Conferência DEPOIS (só leitura): as duas primeiras dão 0; a terceira dá o
-- MESMO número de antes (nenhuma marca "Mensagem apagada" some).
--
-- Arquivos: no chat de hoje (o de setembro) não há arquivo em mensagem; se
-- houver algum caminho que ficou sem uso, a limpeza diária dos órfãos (24 h)
-- o tira do armário.
--
-- Roda duas vezes sem erro: na segunda não há nada a fazer.
-- ============================================================================
set local lock_timeout = '5s';

do $$
declare
  v_id  bigint;
  v_qtd integer := 0;
begin
  for v_id in
    select m.id
      from public.plt_chat_mensagens m
     where m.apagada_em is not null
       and (m.texto <> '' or m.dados is not null
            or exists (select 1 from public.plt_chat_versoes v where v.mensagem_id = m.id))
     order by m.id
  loop
    perform plt_privado.fn_chat_apagar_conteudo(v_id);
    v_qtd := v_qtd + 1;
  end loop;
  raise notice 'SESSAO-68: % mensagem(ns) apagada(s) perderam o conteúdo.', v_qtd;
  if v_qtd > 0 then
    insert into public.plt_logs_atividade (usuario_id, acao, contexto)
    values (null, 'chat_apagadas_sem_conteudo', jsonb_build_object('mensagens', v_qtd));
  end if;
end;
$$;

-- fim da SESSAO-68 (ajuste de dados autorizado)
