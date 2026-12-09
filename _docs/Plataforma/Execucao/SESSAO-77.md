---
titulo: "SESSAO-77 — diário: disparos direto pela Interleads"
tipo: execucao
data: 2026-12-09
atualizado: 2026-12-09
tags: [execucao, sessao-77, comercial, area/comercial]
---

# 📓 SESSAO-77 — diário

Demanda: [[SESSAO-77 - Disparos Direto pela Interleads]] · handoff: [[handoff_2026_12_09_sessao77_disparos_pela_interleads]]. Numeração: a 72 e a 73 (ainda fora da main) usaram até D-531, E-406 e A-304 → aqui D-532…536, E-407…408, A-305.

## Decisões técnicas

- **Uma regra só para o servidor, a tela e os testes:** `_shared/interleads-puro.ts` não tem nada de Deno. A prévia da tela usa a mesma função que monta a mensagem que sai.
- **O formato das variáveis no envio** mora em `montarProcessedParams`, em `supabase/functions/_shared/interleads-puro.ts` — o lugar único a trocar se o teste do dono mostrar outro formato. Trocou: publicar de novo `enviar-proximo-disparo` e `disparar-membro-individual`.
- **`_shared/enviar-modelo.ts`** faz tudo o que vem depois da reivindicação atômica (que continua em cada função): manda, guarda os números, põe etiquetas, registra, e trata a falha ([[D-536 - O que cada falha do disparo faz e nunca mandar duas vezes|D-536]]). Os números são gravados **antes** das etiquetas: o aviso de "não entregue" pode chegar em segundos.
- **Envio incerto** ([[Memoria - Tiny n8n e Integracoes 2#A-305|A-305]]): `interleads_contato_id` preenchido num membro que aguarda envio quer dizer "a tentativa anterior caiu no meio".
- **O modelo é conferido na caixa antes de mandar** (memória de 5 min; antes de recusar, relê sem memória): nome, idioma, aprovação e o texto igual ao escolhido.
- **O aviso de mudança do Chatwoot não traz sempre o `status` da mensagem.** A falha é lida de três lugares: `status`, a cópia em `conversation.messages` e `content_attributes.external_error`.
- **A resposta vale para o envio mais recente** (não "o mais recente que ainda espera"): senão o mesmo evento repetido, ou a 2ª mensagem do cliente, marcaria uma lista mais antiga.
- **Fixo não ganha o 9:** `84 3222-1111` com o 9 seria o celular de outra pessoa.
- **`interleads` com a conferência de token do portão ligada** (o padrão) e a pessoa conferida de novo dentro. `webhook-interleads` desligada, escrita no `config.toml`.
- **`atendimento` guarda também os nomes** (`pessoa_nome`, `time_nome`, `reserva_time_nome`) — acréscimo ao formato do pedido, para o cartão não ir à Interleads.
- **`estado` ganhou `chave_problema`:** sem ele, uma queda da Interleads apareceria como "recusou a chave".
- **A lista em rascunho também ouve o aviso ao vivo** ([[Memoria - Front Telas e React 2#E-408|E-408]]).

## Arquivos

- Banco: `supabase/migrations/20261209100000_plt_disparo_interleads.sql` · bateria `supabase/testes/blocos/sessao-77-disparo-interleads.mjs`.
- Servidor: `supabase/functions/_shared/{interleads-puro,interleads,enviar-modelo}.ts` · `interleads/` · `webhook-interleads/` · `enviar-proximo-disparo/` e `disparar-membro-individual/` (primeiro commit: como estavam no ar, v15).
- Tela: `src/comercial/components/ListasDisparo/{CartaoMensagem,MensagemAtendimentoModal}.tsx` (novos), `ListasDisparoDetalhe`, `DispararModal`, `MembroAuditoriaModal`, `AuditoriaModal` · `src/comercial/lib/disparo/interleads.ts` · `src/paginas/ConfigInterleads.tsx` · rota, menu, pedaços e rótulos da trilha.
- Testes: `interleadsPuro.test.ts`, `interleadsServidor.test.ts` (a Interleads e o banco falsos), `ListasDisparoDetalhe.test.tsx`, `ConfigInterleads.test.tsx`.
- Vitrine: `npx vite --config vite.vitrine77.config.ts --port 5177` (`?tema=grafite`, `?chave=falta|recusada`, `?status=disparando`; `window.vitrine.responder()` no console).

## Erros e como foram resolvidos

- O bloco da bateria passava pelo motivo errado: o banco de teste não dá às tabelas o acesso que a Supabase dá a quem está logado, então toda recusa era "permission denied". O bloco agora dá o acesso antes, e as recusas vêm da regra certa.
- As baterias perto da meia-noite falharam em dois testes que recuam o relógio ([[Memoria - Testes e Validacao ao Vivo#E-407|E-407]]).
- Com o computador a 100%, três tempos de outras sessões passaram do teto de 50 ms por pouco (50,9, 56,0 e 63,4 ms) em rodadas diferentes; não são desta sessão.

## Números

- Lint limpo; build: JS inicial 239,4 → 239,5 KB (teto 250); a tela da lista 16,2 → 19,9 KB; Configurações › Interleads 2,0 KB.
- `npm test`: 176 arquivos, 1.393 verdes. (Uma rodada antes, com a bateria do banco junto, 3 arquivos do chat falharam por carga; sozinhos e na rodada final, verdes.)
- `npm run test:banco`: duas rodadas seguidas, 3.062 ✔ / 0 ✘ (00:39 e 00:47). As duas anteriores pegaram a meia-noite e a carga: 2 falhas cada, nenhuma desta sessão.
- As quatro funções: tipos conferidos sem Deno (não há Deno nesta máquina); nenhuma rodou no ambiente da Supabase.

## Rodada 2 (revisão r1, 09/12)

- **A atualização do dono das 23:28** (o modelo de teste `status_atualizado`, para o número dele) entrou no pedido depois da primeira leitura e ficou de fora da rodada 1. Agora está na vitrine e nos testes com o texto exato. Nenhuma regra precisou mudar: só corpo de texto, três variáveis numeradas, suportado. O envio sai `{ body: { "1", "2", "3" } }`; o idioma vem do catálogo, não do código.
- **A lista com um número só:** o caminho existe sem tela nova. Painel de recompra → "Todo o período" → busca pelo telefone → Listas → marcar → Nova lista. Conferido com o login de teste, só lendo: a busca por `74999334788` dá um cliente, com esse telefone. Nenhuma lista foi criada.
- **Sugestões da revisão, feitas:** se a conversa nova voltar sem a mensagem na resposta, o número dela é lido uma vez (erro nessa leitura não devolve o cliente à fila), para o aviso de "não entregue" achar o cliente; e Configurações diz "Em Negociação" e "Aguardando resposta", os nomes que a lista mostra.
- O Painel de recompra não abriu no servidor de desenvolvimento (504, dependências remontadas: dois servidores da mesma mesa dividem a pasta de cache). Na versão montada, abriu normal.
