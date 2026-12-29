-- ============================================================================
-- PLATAFORMA DE PRODUÇÃO DOMOBY · SESSAO-97 (28/12/2026) — O SALDO QUE NÃO
-- CHEGAVA AO TINY ("Campo quantidade inválido") e o nome do aviso de teste
--
-- O que estava acontecendo (lido no banco vivo em 28/12 pelo Cowork):
--   seis produtos parados na fila do saldo do Tiny desde 06/11 com "Gravar no
--   Tiny: Campo quantidade inválido". Todos no mesmo caso: o depósito "Fábrica"
--   da loja negativo e a plataforma com MAIS peças livres que o total do Tiny.
--   A conta do ramo "a plataforma manda" escolhia SAÍDA com quantidade
--   NEGATIVA (ex.: Tiny −5, depósito −7, livres 0 → "saída de −5"); o Tiny
--   recusa. A escrita certa é ENTRADA da diferença (→ entrada de 5).
--
-- O que muda:
--   1. plt_fn_tiny_estoque_leitura recriada (mesma assinatura, mesmas
--      permissões), a partir da versão da migration 76 (20261016010000 — a
--      última que a define no repositório; o publicador confere que o corpo
--      vivo é ela antes de aplicar). SÓ o ramo (2) muda, na escolha do tipo:
--        alvo > 0                      → B (balanço), quantidade = o alvo
--        alvo ≤ 0 e livres > total     → E (entrada), quantidade = livres − total
--        alvo ≤ 0 e livres < total     → S (saída),   quantidade = total − livres
--      A quantidade nunca sai zero nem negativa. O depósito escolhido, as
--      observações e os ramos (1) ponto de partida e (3) ler ficam iguais.
--   2. DADO autorizado pelo dono ("Ajuste os 3 pontos ai", 28/12/2026 21:28):
--      o aviso para outro programa "Estoque de peças - teste" passa a se chamar
--      "Estoque de peças - troca de etapa". Só o nome: o mesmo registro,
--      ligado, mesmo endereço, mesmos eventos, mesmo segredo.
-- Nada nas tabelas da integração; nada no fluxo do n8n; nenhuma função do
-- servidor; os produtos parados não são mexidos (a varredura da madrugada os
-- põe de volta na fila).
-- ============================================================================

set local lock_timeout = '5s';

-- ----------------------------------------------------------------------------
-- A leitura do Tiny — recriada POR INTEIRO; só a escolha do tipo no ramo (2)
-- ----------------------------------------------------------------------------
create or replace function public.plt_fn_tiny_estoque_leitura(
  p_produto_tiny_id bigint,
  p_versao          integer,
  p_resposta        jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_fila       public.plt_tiny_estoque_fila%rowtype;
  v_ret        jsonb;
  v_prod       jsonb;
  v_saldo      numeric;
  v_tiny       integer;
  v_livres     integer;
  v_reservadas integer;
  v_alvo       integer;
  v_dep        jsonb;
  v_dep_saldo  numeric;
  v_conta      text;
  v_deposito   text;
  v_id         bigint;
  v_qtd        numeric;
  v_tipo       text;
  v_sku        text;
  v_n          integer;
  v_evento_leitura bigint;
begin
  select * into v_fila from public.plt_tiny_estoque_fila
   where produto_tiny_id = p_produto_tiny_id for update;
  if not found then
    return jsonb_build_object('acao', 'nada', 'motivo', 'fora_da_fila');
  end if;

  v_ret := coalesce(p_resposta -> 'retorno', p_resposta);
  if coalesce(v_ret ->> 'status', '') <> 'OK' or v_ret -> 'produto' is null then
    perform plt_privado.fn_tiny_estoque_falhou(p_produto_tiny_id,
      'Leitura do Tiny: ' || left(coalesce((v_ret -> 'erros')::text, v_ret::text, 'sem resposta'), 400));
    return jsonb_build_object('acao', 'nada', 'motivo', 'erro_na_leitura');
  end if;

  v_prod  := v_ret -> 'produto';
  v_saldo := plt_privado.fn_tiny_numero(v_prod ->> 'saldo');
  if v_saldo is null then
    perform plt_privado.fn_tiny_estoque_falhou(p_produto_tiny_id, 'Leitura do Tiny sem saldo.');
    return jsonb_build_object('acao', 'nada', 'motivo', 'erro_na_leitura');
  end if;
  select pr.codigo into v_sku from public.produtos pr where pr.tiny_id = p_produto_tiny_id;

  -- A leitura fica guardada no mesmo formato da carga (o detalhe do produto
  -- mostra "o que o Tiny diz" a partir dela).
  insert into public.eventos (tipo, tiny_id, payload)
    values ('estoque_fabrica', p_produto_tiny_id,
            jsonb_build_object(
              'cnpj', '27556613000166', 'tipo', 'estoque', 'origem', 'leitura',
              'motivo', v_fila.motivo,
              'dados', jsonb_build_object(
                'idProduto', p_produto_tiny_id, 'sku', coalesce(v_prod ->> 'codigo', v_sku),
                'nome', v_prod ->> 'nome', 'saldo', v_saldo,
                'saldoReservado', plt_privado.fn_tiny_numero(v_prod ->> 'saldoReservado'),
                'depositos', coalesce(v_prod -> 'depositos', '[]'::jsonb))))
    returning id into v_evento_leitura;
  -- SESSAO-30: a leitura entra na linha do produto no mesmo gesto (projeção).
  perform plt_privado.fn_estoque_numeros_leitura(v_evento_leitura);

  perform pg_advisory_xact_lock(hashtextextended('plt_estoque_produto:' || p_produto_tiny_id, 0));
  select x.livres, x.reservadas into v_livres, v_reservadas
    from plt_privado.fn_estoque_pecas(p_produto_tiny_id) x;
  v_tiny := greatest(floor(v_saldo), 0)::int;   -- negativo no Tiny = nada no galpão (D-53)

  -- (1) PONTO DE PARTIDA: as livres ficam com o saldo do Tiny (menos as
  --     reservadas, que também estão no galpão).
  if v_fila.copiar then
    v_alvo := greatest(v_tiny - v_reservadas, 0);
    -- SESSAO-32: o teto — saldo que viraria mais peças do que cabe num gesto
    -- é insumo cadastrado como "simples" no Tiny: para com o motivo (a leitura
    -- acima já ficou registrada).
    if v_alvo - v_livres > plt_privado.fn_estoque_teto_pecas() then
      perform plt_privado.fn_tiny_estoque_parar(p_produto_tiny_id,
        plt_privado.fn_tiny_estoque_msg_teto(v_saldo, coalesce(v_prod ->> 'unidade', (select pr.unidade from public.produtos pr where pr.tiny_id = p_produto_tiny_id))));
      return jsonb_build_object('acao', 'nada', 'motivo', 'saldo_grande_demais', 'tiny', v_saldo, 'pecas', v_alvo - v_livres);
    end if;
    if v_alvo > v_livres then
      perform plt_privado.fn_estoque_criar_pecas(p_produto_tiny_id, v_alvo - v_livres, null, 'api',
        'Ponto de partida: o saldo do Tiny.',
        jsonb_build_object('motivo', 'tiny_copia', 'produto_tiny_id', p_produto_tiny_id, 'sku', v_sku,
                           'saldo_tiny', v_saldo, 'antes', v_livres, 'depois', v_alvo));
    elsif v_alvo < v_livres then
      perform plt_privado.fn_estoque_baixar_pecas(p_produto_tiny_id, v_livres - v_alvo, null, 'api',
        'Ponto de partida: o saldo do Tiny.',
        jsonb_build_object('motivo', 'tiny_copia', 'produto_tiny_id', p_produto_tiny_id, 'sku', v_sku,
                           'saldo_tiny', v_saldo, 'antes', v_livres, 'depois', v_alvo));
    end if;
    perform plt_privado.fn_tiny_estoque_concluir(p_produto_tiny_id, p_versao, true);
    return jsonb_build_object('acao', 'nada', 'motivo', 'copiado', 'livres', v_alvo, 'tiny', v_saldo);
  end if;

  -- (2) A PLATAFORMA MANDA: o Tiny fica com as livres (o número da tela).
  if v_fila.enviar then
    if v_saldo = v_livres then
      perform plt_privado.fn_tiny_estoque_concluir(p_produto_tiny_id, p_versao);
      return jsonb_build_object('acao', 'nada', 'motivo', 'ja_igual', 'livres', v_livres);
    end if;
    -- O depósito "Fábrica" da empresa da loja é onde as peças prontas estão e
    -- onde a venda baixa; sem ele (ou sem o id do produto na loja), o Geral
    -- da fábrica. A SOMA das duas empresas fica igual às livres.
    select d -> 'deposito' into v_dep
      from jsonb_array_elements(coalesce(v_prod -> 'depositos', '[]'::jsonb)) d
     where d -> 'deposito' ->> 'empresa' = 'lojadomoby' and d -> 'deposito' ->> 'nome' = 'Fábrica'
     limit 1;
    v_id := case when v_dep is not null then plt_privado.fn_tiny_id_loja(v_sku) end;
    if v_dep is not null and v_id is not null then
      v_conta := 'loja';
      v_deposito := 'Fábrica';
    else
      select d -> 'deposito' into v_dep
        from jsonb_array_elements(coalesce(v_prod -> 'depositos', '[]'::jsonb)) d
       where d -> 'deposito' ->> 'nome' = 'Geral'
         and coalesce(d -> 'deposito' ->> 'empresa', '') <> 'lojadomoby'
       limit 1;
      v_conta := 'fabrica';
      v_deposito := 'Geral';
      v_id := p_produto_tiny_id;
    end if;
    v_dep_saldo := coalesce(plt_privado.fn_tiny_numero(v_dep ->> 'saldo'), 0);
    v_qtd := v_dep_saldo + (v_livres - v_saldo);   -- o alvo: o saldo que o depósito precisa ter
    -- SESSAO-97: o Tiny recusa balanço negativo E recusa quantidade zero ou
    -- negativa em entrada/saída ("Campo quantidade inválido"). Com o depósito
    -- já negativo (a loja vendeu sem saldo) e a plataforma ACIMA do total do
    -- Tiny, a saída antiga saía com quantidade negativa — o certo é ENTRADA da
    -- diferença. Alvo zero também vai por entrada/saída (nunca quantidade zero);
    -- o resultado no Tiny é o mesmo do balanço a zero.
    if v_qtd > 0 then
      v_tipo := 'B';                        -- balanço: o depósito passa a ter v_qtd
    elsif v_livres > v_saldo then
      v_tipo := 'E';                        -- falta saldo no Tiny: entrada da diferença
      v_qtd := v_livres - v_saldo;
    else
      v_tipo := 'S';                        -- sobra saldo no Tiny: saída da diferença
      v_qtd := v_saldo - v_livres;
    end if;
    return jsonb_build_object(
      'acao', 'ajustar', 'conta', v_conta, 'id_produto', v_id, 'deposito', v_deposito,
      'tipo', v_tipo, 'quantidade', v_qtd, 'sku', v_sku,
      'tiny_antes', v_saldo, 'tiny_depois', v_livres,
      'estoque', jsonb_build_object('estoque', jsonb_build_object(
         'idProduto', v_id, 'tipo', v_tipo, 'quantidade', v_qtd, 'deposito', v_deposito,
         'observacoes', left(format('Plataforma Domoby: estoque = %s', v_livres), 100))));
  end if;

  -- (3) LER: Tiny acima do que está no galpão pela plataforma → sobe (D-76).
  if v_tiny > v_livres + v_reservadas then
    v_n := v_tiny - v_livres - v_reservadas;
    -- SESSAO-32: o teto (ver o ponto de partida acima).
    if v_n > plt_privado.fn_estoque_teto_pecas() then
      perform plt_privado.fn_tiny_estoque_parar(p_produto_tiny_id,
        plt_privado.fn_tiny_estoque_msg_teto(v_saldo, coalesce(v_prod ->> 'unidade', (select pr.unidade from public.produtos pr where pr.tiny_id = p_produto_tiny_id))));
      return jsonb_build_object('acao', 'nada', 'motivo', 'saldo_grande_demais', 'tiny', v_saldo, 'pecas', v_n);
    end if;
    perform plt_privado.fn_estoque_criar_pecas(p_produto_tiny_id, v_n, null, 'api',
      'Entrou pelo Tiny.',
      jsonb_build_object('motivo', 'tiny', 'produto_tiny_id', p_produto_tiny_id, 'sku', v_sku,
                         'saldo_tiny', v_saldo, 'antes', v_livres, 'depois', v_livres + v_n,
                         'quantidade', v_n));
    perform plt_privado.fn_estoque_reposicao_coberta(p_produto_tiny_id);
  end if;
  perform plt_privado.fn_tiny_estoque_concluir(p_produto_tiny_id, p_versao);
  return jsonb_build_object('acao', 'nada', 'motivo', case when v_n > 0 then 'subiu' else 'sem_mudanca' end,
                            'entraram', coalesce(v_n, 0), 'tiny', v_saldo);
end;
$$;


comment on function public.plt_fn_tiny_estoque_leitura(bigint, integer, jsonb) is
  'D-76/D-77: o n8n devolve a leitura do Tiny (saldo somado das duas empresas). SESSAO-32: nunca cria (nem copia) mais de fn_estoque_teto_pecas() peças de uma vez — acima disso o produto para na fila com o motivo (insumo cadastrado como "simples" no Tiny), e a leitura fica registrada. SESSAO-97: o ajuste devolvido nunca tem quantidade zero nem negativa — alvo positivo é balanço; senão entrada (falta no Tiny) ou saída (sobra no Tiny) da diferença.';

revoke all on function public.plt_fn_tiny_estoque_leitura(bigint, integer, jsonb) from public, anon, authenticated;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant execute on function public.plt_fn_tiny_estoque_leitura(bigint, integer, jsonb) to service_role;
  end if;
end;
$$;

-- ----------------------------------------------------------------------------
-- O nome do aviso (dado autorizado pelo dono em 28/12/2026). Idempotente: na
-- segunda vez não acha o nome antigo e não faz nada.
-- ----------------------------------------------------------------------------
update public.plt_webhooks
   set nome = 'Estoque de peças - troca de etapa'
 where nome = 'Estoque de peças - teste'
   and 'movimentacao_etapa' = any (eventos);
