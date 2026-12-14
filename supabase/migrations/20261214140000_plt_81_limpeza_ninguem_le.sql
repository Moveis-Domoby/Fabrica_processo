-- ============================================================================
-- SESSAO-81 · 5 · A LIMPEZA DAS COLUNAS ANTIGAS, PARTE 1: NINGUÉM MAIS LÊ
--
-- AUTORIZAÇÃO DO DONO (14/12/2026, 04:56, chat do Cowork): "4 - Pode avaliar a
-- limpeza agora, nao teremos volta por enquanto, salva num backup aqui na minha
-- maquina". Fecha a D-545.
--
-- Só estrutura (nenhuma linha gravada, mudada ou apagada). Com as colunas antigas
-- ainda no lugar, tudo continua funcionando, com a função de login antiga e a nova:
--   · o gatilho do cadastro deixa de ler papel, super_admin e modulos: sem cargo,
--     a conta de aparelho recebe o cargo de tablet e qualquer outra pessoa é
--     recusada com "Escolha o cargo da pessoa." (decisão provisória da SESSAO-81);
--   · a máquina da conversão de 08/12 (a regra de reserva e "quem tinha o quê
--     antes da troca") sai: a conversão acabou e nada mais a chama (conferido nas
--     funções, regras, gatilhos e visões do banco, no site, nas funções do servidor
--     e nos roteiros).
-- A última atualização da limpeza (a próxima) é a que apaga as colunas.
-- ============================================================================

CREATE OR REPLACE FUNCTION plt_privado.fn_usuario_permissoes()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_cargo public.plt_cargos%rowtype;
begin
  -- SESSAO-81 (a limpeza das colunas antigas): quem nasce sem cargo é só a conta
  -- de aparelho (o tablet do setor, criado no primeiro uso do PIN) — ela recebe o
  -- cargo de tablet. Qualquer outra pessoa nasce com o cargo escolhido (a Equipe, a
  -- função de login, o primeiro admin da instalação): sem cargo, recusa. Ninguém
  -- nasce com acesso por omissão.
  if tg_op = 'INSERT' and new.cargo_id is null then
    if new.conta_tablet then
      new.cargo_id := plt_privado.fn_cargo_da_chave('tablet');
    else
      raise exception 'Escolha o cargo da pessoa.' using errcode = 'check_violation';
    end if;
  end if;
  select * into v_cargo from public.plt_cargos c where c.id = new.cargo_id and c.tipo = 'cargo';
  if new.cargo_id is not null and v_cargo.id is null then
    raise exception 'Escolha um cargo que exista.' using errcode = 'check_violation';
  end if;
  perform plt_privado.fn_permissoes_conferir(new.permissoes_extra || new.permissoes_tiradas);
  if exists (select 1 from plt_privado.fn_catalogo() k
              where k.codigo = any (new.permissoes_extra) and (k.modo is not null or k.so_super)) then
    raise exception 'Esta permissão não se dá a uma pessoa: ela vem do cargo.' using errcode = 'check_violation';
  end if;
  if v_cargo.id is not null then
    new.nivel := v_cargo.nivel;
    if cardinality(new.areas) = 0 and v_cargo.area is not null then
      new.areas := array[v_cargo.area];
    end if;
  else
    new.nivel := 'operador';
  end if;
  new.permissoes_efetivas := plt_privado.fn_permissoes_calcular(
    new.nivel, coalesce(v_cargo.permissoes, '{}'), new.permissoes_extra, new.permissoes_tiradas);
  return new;
end $function$;

drop function if exists plt_privado.fn_converter_pela_reserva(uuid, boolean);
drop function if exists plt_privado.fn_permissoes_de_hoje(uuid);
drop function if exists plt_privado.fn_regras_de_hoje(uuid);
drop function if exists plt_privado.fn_reserva_chave(text, boolean, text[], boolean, boolean, boolean, boolean);
drop function if exists plt_privado.fn_permissoes_da_regra(text);
