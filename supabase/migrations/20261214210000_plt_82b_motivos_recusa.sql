-- ============================================================================
-- SESSAO-82b · OS MOTIVOS INICIAIS DE RECUSA DO PEDIDO DE VAGA — GRAVA DADO
--
-- AUTORIZADO no pedido da SESSAO-82 ("Para o publicador", item 3: "Os motivos
-- iniciais de recusa", pela regra da casa) e no da 82b ("Mudança de dado: só os
-- motivos iniciais de recusa"). Só ACRESCENTA quatro linhas em plt_motivos, do
-- tipo novo "vaga_recusa" (nenhuma linha que já existe muda). A lista é editável
-- em Configurações › Utilitários; o "Outro" (com o texto) aparece sempre na tela,
-- como nas outras listas da casa — não é uma linha. Rodar de novo não duplica.
-- ============================================================================
set local lock_timeout = '5s';

insert into public.plt_motivos (tipo, texto, ordem)
select x.tipo, x.texto, x.ordem
  from (values
    ('vaga_recusa', 'Saída lotada', 10),
    ('vaga_recusa', 'Fora da região da rota', 20),
    ('vaga_recusa', 'O móvel não fica pronto até a data', 30),
    ('vaga_recusa', 'Dia sem saída', 40)
  ) as x(tipo, texto, ordem)
 where not exists (select 1 from public.plt_motivos m
                    where m.tipo = x.tipo and lower(btrim(m.texto)) = lower(btrim(x.texto)));
