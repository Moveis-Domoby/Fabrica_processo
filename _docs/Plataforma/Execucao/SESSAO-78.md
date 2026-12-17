---
titulo: "SESSAO-78 — diário: variáveis do pedido e nomes nas listas de disparo"
tipo: execucao
data: 2026-12-09
atualizado: 2026-12-09
tags: [execucao, sessao-78, comercial, area/comercial]
---

# 📓 SESSAO-78 — diário

Demanda: [[SESSAO-78 - Disparos - Variaveis do Pedido e Nomes]] · handoff: [[handoff_2026_12_09_sessao78_variaveis_do_pedido_e_nomes]]. Fila do Escritório, sem o dono na conversa. Numeração: as permissões (74, ainda fora da main) foram até D-558, E-412, A-311 e a atualização `20261209190000` → aqui D-559…561, E-413, A-312 e `20261210100000`.

## Decisões técnicas

- **Onde mora a regra (A.3):** a **busca** numa porta do banco (`plt_fn_disparo_pedidos`), com a regra de acesso do Comercial; o **formato, as faltas e a limpeza da Meta** em `supabase/functions/_shared/interleads-puro.ts` (o arquivo puro da 77). Por quê: a busca precisa de `plt_comercial_vendas` e `pedidos`, que ninguém logado lê direto (só por porta DEFINER), e o servidor lê pela mesma porta; o formato precisa rodar na tela sem requisição a mais ([[Memoria - Tiny n8n e Integracoes 2#A-312|A-312]]).
- **O vínculo pelo telefone** usa `plt_comercial_vendas.telefone_normalizado` (já sem o 55, com índice junto da data) — nenhuma tabela nem índice novo. As formas do 9º dígito repetem `formasDoTelefone` em SQL (o 9 só em celular); a bateria prova as duas direções.
- **Pedido excluído no Tiny** não entra (as vendas prontas já o tiram). Cancelado entra ([[D-559 - O ultimo pedido do cliente no disparo e o mais recente em qualquer situacao|D-559]]).
- **"Andamento na fábrica" não entrou:** o estado do pedido na fábrica (PCP, produção, aguardo, em rota…) é calculado dentro da lista da tela de Pedidos (`plt_fn_pedidos_lista`), não há leitura pronta por pedido. Próximo passo: separar esse cálculo numa função e oferecer a opção.
- **Corrigir o nome é uma porta INVOKER** (`plt_fn_disparo_corrigir_nome`): a regra de acesso das tabelas do disparo vale; a trava do disparo, da lista encerrada e do membro já enviado fica no banco, não só na tela; o evento nasce na mesma transação. Tipo de evento novo `nome_corrigido` (estrutura).
- **O nome que não parece de pessoa barra o envio só quando o modelo usa o nome** ([[D-560 - A regra do nome de pessoa nas listas de disparo|D-560]]); o aviso mostra sempre. A conta "não vão receber" do "Iniciar disparo" é a mesma função que o servidor usa para recusar.
- **Só quem ainda vai receber** (aguardando envio) entra no aviso: quem já recebeu não muda mais. O lápis só onde o problema é o nome; o "Remover" em toda linha com problema.
- **Erros novos no servidor:** `dado` (falta o dado deste cliente → encerra, a fila segue) e `banco` (não deu para ler os pedidos → volta para a fila e tenta no minuto seguinte).
- **A leitura dos pedidos na tela** é uma requisição (react-query, chave = lista + nº de membros), só quando o modelo salvo ou o escolhido na janela usa o pedido; a janela e o cartão dividem a mesma; nada de relógio.
- O valor sai como `R$ 600,00` com espaço comum (o formatador do navegador põe um espaço invisível).
- Defeito antigo achado no teste: nome só com espaços saía em branco no histórico do erro ("A mensagem não saiu para  ."). Agora cai no telefone.

## Arquivos

- Banco: `supabase/migrations/20261210100000_plt_disparo_pedido_e_nomes.sql` · bateria `supabase/testes/blocos/sessao-78-disparo-pedido-e-nomes.mjs` (chamada no fim de `testar-migrations.mjs`).
- Servidor: `_shared/interleads-puro.ts` (fontes do pedido, formatos, `motivoDoNome`, `faltasDoPedido`, `faltasParaEnviar`), `_shared/interleads.ts` (categorias `dado` e `banco`), `_shared/enviar-modelo.ts` (`lerPedidoDoMembro`, a conferência antes de mandar). Sobem de novo as duas que enviam: `enviar-proximo-disparo` e `disparar-membro-individual`. `interleads` e `webhook-interleads` também importam os arquivos comuns, mas nada do que elas fazem mudou (só ganharam duas categorias de erro que nunca usam): não precisam subir.
- Tela: `src/comercial/lib/disparo/pedidosDaLista.ts` (novo: leitura, correção, a conta do aviso) · `ListasDisparoDetalhe`, `CartaoMensagem`, `MensagemAtendimentoModal`, `DispararModal`, `AuditoriaModal`, `MembroAuditoriaModal`.
- Testes: `variaveisDoPedido.test.ts` (novo), `interleadsServidor.test.ts` e `ListasDisparoDetalhe.test.tsx` (casos novos).
- Vitrine: `npx vite --config vite.vitrine78.config.ts --port 5178` (`?modelo=status`, `?tema=grafite`, `?status=disparando`).

## Erros e como foram resolvidos

- O ` ` do teste virou o caractere de verdade e o lint recusou ([[Memoria - Git Shell e Windows 2#E-413|E-413]]): `String.fromCharCode(160)`.
- O tipo do banco do envio ganhou `rpc`: os bancos falsos dos testes do servidor ganharam a porta (`pedidos_dos_membros`).

## Números

- Bateria do banco, 1ª rodada (02:52–~03:05): tudo verde; o bloco da 78 com 25 conferências. O ×100 montou 600.000 vendas em 63 s.
- EXPLAIN ×100: o último pedido de 500 membros em 24,5 ms (35 ms a chamada inteira), pelo `plt_comercial_vendas_disparo_idx`, sem varredura das vendas.
- Build: JS inicial 239,5 KB (teto 250, igual à 77); a tela da lista ~21,8 KB comprimida (era 19,9).
- 2ª rodada da bateria (03:13): tudo verde; o ×100 em 45,2 ms no plano (41 ms a chamada), com o computador carregado logo depois do `npm test`.
- As duas rodadas: 3.086 ✔ / 0 ✘. Lint limpo. `npm test`: 177 arquivos, 1.451 verdes.

## Rodada 2 (revisão r1, 09/12)

- **A main andou** (a capa dos cards, `01a4d47`) e a branch não juntava mais: conflito no item 32 da lista de atualizações do esquema (as duas criaram um 32) e nos dois índices gerados do cofre. Trazida a main para a branch (junção, nada na main): a capa ficou no 32, esta sessão no **33**; os índices regerados (`--gerar`, zero erro). `git merge-tree` com a main: sem conflito.
- A main trouxe uma dependência nova (leitor de PDF da capa): o build quebrou até o `npm ci`, e o primeiro `npm ci` falhou no meio por um servidor da vitrine deixado aberto na mesa ([[Memoria - Git Shell e Windows 2#E-414|E-414]]). Tudo de novo, do zero.
- Números com a main junto: lint limpo; build verde, JS inicial 239,6 KB, a tela da lista 22,0 KB; `npm test` 179 arquivos / 1.479 verdes; bateria 2× (03:53 e 03:59) 3.130 ✔ / 0 ✘ cada; ×100 em 18,8 e 32,4 ms no plano.
