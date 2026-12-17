-- ============================================================================
-- SESSAO-76 · O QUE O NAVEGADOR GRAVA DIRETO NAS TABELAS SEM MARCA
--
-- Só ESTRUTURA: uma função de gatilho e um gatilho por tabela; nenhuma linha
-- existente é gravada, mudada ou apagada.
--
-- As tabelas sem a marca do modo espião que o navegador grava direto (pela regra
-- de cada uma, sem porta): o cadastro dos setores, etapas, caminhões, horários,
-- pausas, quem trabalha em cada setor, a própria pessoa (Meu Perfil), os avisos
-- para outros sistemas, as chaves da API, as tarifas do WhatsApp, as visões
-- salvas dos painéis e o "visto agora". De dentro de um teste do modo espião,
-- isso mexeria no real. O gatilho:
--   · 'recusa' — de dentro de um teste, recusa com a frase de sempre;
--   · 'ignora' — de dentro de um teste, não grava nada e não dá erro (o "visto agora").
-- Ele só olha a gravação feita PELO NAVEGADOR (o papel logado): as portas do
-- banco (security definer, que rodam como o dono das funções) passam — elas já
-- têm o guarda, o filtro e a recusa da SESSAO-75/76. Por isso a função de gatilho
-- NÃO é security definer: o current_user tem que ser o de quem grava.
-- ============================================================================
set local lock_timeout = '5s';

create or replace function plt_privado.fn_espiao_so_o_real() returns trigger
language plpgsql set search_path = '' as $$
begin
  -- só o papel logado do navegador (a chave de serviço, a máquina e as portas passam).
  -- Dois "if" separados: o banco não promete a ordem de um "or", e só o papel logado
  -- pode perguntar o teste da pessoa.
  if current_user <> 'authenticated' then
    return case when tg_op = 'DELETE' then old else new end;
  end if;
  if plt_privado.fn_espiao_atual() is null then
    return case when tg_op = 'DELETE' then old else new end;
  end if;
  if tg_argv[0] = 'ignora' then
    return null;
  end if;
  raise exception 'No modo espião só dá para mexer no que nasceu no teste. Use ''Copiar para o teste''.'
    using errcode = 'insufficient_privilege';
end $$;
comment on function plt_privado.fn_espiao_so_o_real() is
  'SESSAO-76: de dentro de um teste do modo espião, o navegador não grava direto nas tabelas sem marca (recusa com a frase de sempre, ou ignora sem gravar o "visto agora"). As portas do banco passam.';
revoke all on function plt_privado.fn_espiao_so_o_real() from public, anon;
grant execute on function plt_privado.fn_espiao_so_o_real() to authenticated;

do $$
declare
  r record;
begin
  for r in select * from (values
      ('plt_setores', 'recusa'), ('plt_etapas', 'recusa'), ('plt_caminhoes', 'recusa'),
      ('plt_horarios_funcionamento', 'recusa'), ('plt_pausas_tempo', 'recusa'), ('plt_usuario_setores', 'recusa'),
      ('plt_usuarios', 'recusa'), ('plt_webhooks', 'recusa'), ('plt_chaves_api', 'recusa'),
      ('tarifas_mensagem_whatsapp', 'recusa'), ('plt_visualizacoes', 'recusa'), ('plt_presencas', 'ignora')
    ) as t (tabela, modo) loop
    if to_regclass('public.' || r.tabela) is null then
      raise exception 'A tabela % não existe (a lista do "só o real" está errada).', r.tabela;
    end if;
    execute format('drop trigger if exists plt_espiao_so_o_real on public.%I', r.tabela);
    execute format('create trigger plt_espiao_so_o_real before insert or update or delete on public.%I
                      for each row execute function plt_privado.fn_espiao_so_o_real(%L)', r.tabela, r.modo);
  end loop;
end $$;
