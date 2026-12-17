-- ============================================================================
-- SESSAO-82c · OS DOIS VENDEDORES LIGADOS AO TINY E A GÉSSICA SEM O TABLET
-- SÓ DADOS — MUDA DADO (autorizado pelo dono em 14/12/2026, 22:15, chat do Cowork)
--
-- O Cowork perguntou: "Ligar Gabriel ao 'Morais' e Géssica à 'Gessica' do Tiny:
-- autorizo o publicador a fazer ou você faz na Equipe?" e "A Géssica tem um acesso
-- pessoal ao modo tablet que não vem do cargo e ficou com ela. Tiro?".
-- O dono: "2 - Faz voces mesmo" / "3 - Pode tirar".
--
-- 1 · Gabriel Ferreira de Morais → vendedor do Tiny 968751856 ("Morais");
--     Lisandra Gessica           → vendedor do Tiny 1041888907 ("Gessica - vendedora", "Gessica").
--     Cada pessoa se acha pelo cadastro: o nome (sem diferença de maiúscula, acento
--     ou espaço repetido), o cargo Vendedor e ativa. Exatamente uma de cada; zero ou
--     mais de uma → falha com a frase e NADA muda. Código já em outra pessoa → falha.
-- 2 · Tira da Géssica SÓ o ajuste pessoal "abrir o modo tablet" (modos.tablet.abrir
--     nos extras). Nenhum outro ajuste muda. A conta pronta é recalculada pelo gatilho
--     do cadastro (nunca escrita à mão); a trilha "permissoes_da_pessoa" registra com
--     o motivo (o mesmo caminho da SESSAO-81).
-- 3 · A ligação ao Tiny entra na trilha como a porta da Equipe registra
--     ("usuario_vendedor_tiny", com o antes e o depois), mais o motivo.
--
-- Idempotente: rodar de novo acha tudo feito e não grava nada (nem trilha).
-- Banco sem o cadastro real (o banco vazio da bateria, sem nenhum Vendedor ativo):
-- nada a fazer, só o aviso.
-- ============================================================================
set local lock_timeout = '5s';

do $vendedores$
declare
  v_motivo constant text :=
    'SESSAO-82c: autorizado pelo dono em 14/12/2026, 22:15 ("2 - Faz voces mesmo" — ligar Gabriel e Géssica ao vendedor do Tiny; "3 - Pode tirar" — o acesso pessoal da Géssica ao modo tablet)';
  v_alvos constant text[][] := array[
    array['gabriel ferreira de morais', '968751856',  'Gabriel Ferreira de Morais'],
    array['lisandra gessica',           '1041888907', 'Lisandra Gessica']];
  v_cargo   bigint;
  v_ids     uuid[] := '{}';
  v_id      uuid;
  v_n       int;
  v_outro   text;
  v_antes   text;
  v_gessica uuid;
  i         int;
begin
  select c.id into v_cargo from public.plt_cargos c where c.tipo = 'cargo' and c.chave = 'vendedor';
  if v_cargo is null
     or not exists (select 1 from public.plt_usuarios u where u.cargo_id = v_cargo and u.ativo) then
    raise notice 'SESSAO-82c: este banco não tem nenhum Vendedor ativo (não é o cadastro real) — nada a fazer';
    return;
  end if;

  -- 1 · achar as duas pessoas e conferir tudo ANTES de mudar qualquer coisa
  for i in 1 .. array_length(v_alvos, 1) loop
    select count(*), (array_agg(u.id))[1] into v_n, v_id
      from public.plt_usuarios u
     where u.cargo_id = v_cargo and u.ativo
       and translate(lower(btrim(regexp_replace(u.nome, '\s+', ' ', 'g'))),
                     'áàâãäéèêëíìîïóòôõöúùûüç', 'aaaaaeeeeiiiiooooouuuuc') = v_alvos[i][1];
    if v_n = 0 then
      raise exception 'Não achei "%" com o cargo Vendedor e ativa. Nada foi mudado.', v_alvos[i][3]
        using errcode = 'check_violation';
    elsif v_n > 1 then
      raise exception 'Há % pessoas "%" com o cargo Vendedor e ativas: não sei qual ligar. Nada foi mudado.', v_n, v_alvos[i][3]
        using errcode = 'check_violation';
    end if;
    select u.nome into v_outro from public.plt_usuarios u
     where u.vendedor_tiny_id = v_alvos[i][2] and u.id <> v_id;
    if v_outro is not null then
      raise exception 'O vendedor do Tiny % já está ligado a %. Nada foi mudado.', v_alvos[i][2], v_outro
        using errcode = 'check_violation';
    end if;
    select u.vendedor_tiny_id into v_antes from public.plt_usuarios u where u.id = v_id;
    if v_antes is not null and v_antes <> v_alvos[i][2] then
      raise exception '% já está ligada a outro vendedor do Tiny (%). Nada foi mudado.', v_alvos[i][3], v_antes
        using errcode = 'check_violation';
    end if;
    v_ids := v_ids || v_id;
  end loop;
  v_gessica := v_ids[2];

  -- 2 · ligar ao vendedor do Tiny (só quem ainda não está), com a trilha
  for i in 1 .. array_length(v_alvos, 1) loop
    update public.plt_usuarios u set vendedor_tiny_id = v_alvos[i][2]
     where u.id = v_ids[i] and u.vendedor_tiny_id is null;
    get diagnostics v_n = row_count;
    if v_n = 1 then
      insert into public.plt_logs_atividade (usuario_id, acao, rota, contexto)
      select null, 'usuario_vendedor_tiny', null,
             jsonb_build_object('alvo_id', u.id, 'alvo', u.nome, 'antes', null, 'depois', v_alvos[i][2],
                                'motivo', v_motivo, 'por_sistema', true)
        from public.plt_usuarios u where u.id = v_ids[i];
    end if;
    raise notice 'SESSAO-82c: % → vendedor do Tiny % (%)', v_alvos[i][3], v_alvos[i][2],
      case when v_n = 1 then 'ligado agora' else 'já estava' end;
  end loop;

  -- 3 · a Géssica sem o ajuste pessoal "abrir o modo tablet" (só esse); o gatilho
  --     recalcula a conta pronta e a trilha registra com o motivo
  perform set_config('plt.permissoes_motivo', v_motivo, true);
  update public.plt_usuarios u
     set permissoes_extra = array_remove(u.permissoes_extra, 'modos.tablet.abrir')
   where u.id = v_gessica
     and 'modos.tablet.abrir' = any (u.permissoes_extra);
  get diagnostics v_n = row_count;
  perform set_config('plt.permissoes_motivo', '', true);
  raise notice 'SESSAO-82c: a Géssica % o ajuste pessoal "abrir o modo tablet"',
    case when v_n = 1 then 'perdeu' else 'já não tinha' end;
end $vendedores$;
