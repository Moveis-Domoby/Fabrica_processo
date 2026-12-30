-- ============================================================================
-- SESSAO-94 · OS CARGOS — MUDA DADO
-- Autorizado pelo dono em 28/12/2026, às 21:32, com as palavras: "Sim, pode
-- seguir" — à pergunta "dar a permissão de imprimir etiquetas a todos os cargos
-- que já veem o quadro dos setores (galpão, líderes, PCP e logística) e publicar
-- as etiquetas depois da revisão" (D-796, agora vigente).
--
-- O que faz: todo cargo que hoje vê o quadro dos setores (tem "ver o quadro dos
-- setores dela" ou "ver o quadro de qualquer setor") ganha "imprimir as
-- etiquetas das peças". A escolha sai da própria permissão de ver o quadro,
-- nunca de uma lista de nomes.
--
-- Só ACRESCENTA:
--   · nenhum cargo perde nada; nenhuma outra permissão muda (o gatilho do cargo
--     só reordena a lista, como em toda gravação de cargo);
--   · os ajustes por pessoa (extras e tiradas) não são tocados: quem teve a
--     chave tirada à mão continua sem ela;
--   · fica de fora o Admin completo (já tem tudo), o cargo arquivado e o cargo
--     que vive numa tela só (tablet, TV, entregador: D-608 — a conta de aparelho
--     fica com o que a tela dela abre, e a tela do tablet não imprime).
-- A conta pronta de quem tem esses cargos é recalculada pelo gatilho do cargo
-- (fn_cargo_mudou) e a tela de cada pessoa relê na hora; cada cargo mudado ganha
-- um registro "cargo editado" com o antes e o depois, como qualquer mudança de
-- cargo (aqui sem autor: é o sistema).
-- Rodar de novo não muda nada (idempotente): quem já tem a chave fica de fora.
-- Depois do catálogo da 94 (20261224135000), que cria a chave.
-- ============================================================================
set local lock_timeout = '5s';

select set_config('plt.permissoes_motivo',
  'a permissão de imprimir as etiquetas das peças, para quem vê o quadro dos setores (autorizado pelo dono em 28/12/2026, 21:32)', true);

with alvo as (
  select c.*
    from public.plt_cargos c
   where c.tipo = 'cargo'
     and c.arquivado_em is null
     and c.modo is null
     and not ('*' = any (c.permissoes))
     and c.permissoes && array['producao.quadro.ver', 'producao.quadro.ver_todos']
     and not ('producao.card.imprimir_etiquetas' = any (c.permissoes))
   for update
), mudou as (
  update public.plt_cargos c
     set permissoes = c.permissoes || array['producao.card.imprimir_etiquetas']
    from alvo a
   where c.id = a.id
  returning c.*
)
insert into public.plt_logs_atividade (usuario_id, acao, contexto)
select null, 'cargo_editado',
       jsonb_build_object('cargo_id', m.id, 'nome', m.nome,
         'motivo', current_setting('plt.permissoes_motivo', true),
         'antes', to_jsonb(a) - 'criado_por',
         'depois', to_jsonb(m) - 'criado_por')
  from mudou m join alvo a on a.id = m.id;

select set_config('plt.permissoes_motivo', '', true);
