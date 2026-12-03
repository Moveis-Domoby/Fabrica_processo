-- SESSAO-69 · Chat 2.0 — a permissão que faltou na regra de leitura das figurinhas
--
-- O INCIDENTE (03/12/2026, das 02:21 até ~03:01): a regra de leitura das
-- figurinhas no armário (`plt_figurinhas_ler`, em storage.objects) chama
-- plt_privado.fn_chat_figurinha_pode_ler(text) — e a 20261202100000 tirou o
-- `execute` dessa função de `authenticated`. O Postgres confere a permissão de
-- TODA função citada nas regras de SELECT da tabela antes de olhar qualquer
-- linha: sem ela, TODA leitura de arquivo privado de quem está logado dava
-- "permission denied for function fn_chat_figurinha_pode_ler" (link assinado
-- 400 no chat, nos anexos dos cards e nas sugestões). Os envios seguiam
-- funcionando (as regras de gravar não usam a função) — por isso as fotos e
-- os arquivos ficaram gravados, mas nada abria.
--
-- JÁ APLICADO EM PRODUÇÃO pelo orquestrador às ~03:01 de 03/12, com a
-- autorização expressa do dono ("Pode aplicar agora"). Este arquivo só
-- registra o conserto (E-24: ajuste direto no banco vira migration).
-- Idempotente: `grant` repetido não muda nada. Só permissão; nenhum dado.
--
-- A bateria local ganhou a varredura que pega isto (nenhuma função citada em
-- regra de `authenticated`/`public` sem `execute` para `authenticated`) e a
-- leitura de storage.objects como `authenticated` em cada armário privado.

do $$
begin
  if to_regprocedure('plt_privado.fn_chat_figurinha_pode_ler(text)') is not null then
    grant execute on function plt_privado.fn_chat_figurinha_pode_ler(text) to authenticated;
  end if;
end;
$$;
