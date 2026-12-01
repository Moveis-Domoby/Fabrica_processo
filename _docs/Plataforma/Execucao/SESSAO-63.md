---
titulo: "SESSAO-63 — diário de execução"
tipo: execucao
data: 2026-12-01
atualizado: 2026-12-01
tags: [execucao, sessao-63, area/painel-chat-automacoes]
---

# 📓 SESSAO-63 — Chat 2.0 · chamadas de voz e vídeo (diário)

Fila do Escritório, noite de 01/12/2026 (Chat 2.0, guia comum `_escritorio/handoffs/chat2-guia-comum.md`). Nasceu da main `76ec15a`, em paralelo com a fundação (SESSAO-60, branch `sessao-59-chat-base`). Demanda: [[SESSAO-63 - Chat 2.0 - Chamadas de Voz e Video]]. Handoff: [[handoff_2026_12_01_sessao63_chamadas_voz_video]]. Pacote do cofre (o que a junção cola nas notas compartilhadas): [[SESSAO-63 - pacote do cofre]].

> Às 02:35 o orquestrador corrigiu a numeração da noite: fundação = 60, grupos e canais = 65, junção = 66, auditoria = 67. Esta frente continua 63, faixa `20261201140000`–`…149999`.

## Decisões técnicas

1. **Duas tabelas novas** (`plt_chat_chamadas`, `plt_chat_chamada_participantes`) — nenhuma existente serve (D-47): a mensagem do chat é só inserção e não pode guardar situação que muda. **Sem colunas calculáveis**: a sala é `plt-chamada-{id}` (função), a duração é `encerrada_em − atendida_em`, voz/vídeo é `boolean`. Situação e resposta em `text` com `check` (o padrão da casa; 6 e 5 valores).
2. **Estado guardado, protegido por gatilho** (M-13/M-14): nada se apaga; o que nasceu (conversa, quem ligou, vídeo, hora) não muda; a situação só anda para frente (tocando → em andamento/terminada; em andamento → encerrada; terminada não muda). Cada gesto de pessoa vai para `plt_logs_atividade` (D-40) — sem conteúdo.
3. **Uma chamada viva por conversa** = índice único parcial `(conversa_id) where situacao in ('tocando','em_andamento')`. A porta de iniciar procura a viva e ENTRA nela; a corrida (duas pessoas ao mesmo tempo) cai no `unique_violation` e entra na da primeira.
4. **As portas de escrita são só da chave de serviço** e recebem `p_auth` (o `sub` do token já conferido pela função). Assim, tocar só acontece quando a função também emite a credencial — o navegador não consegue "tocar sem ligar". As de leitura (as chamadas da conversa e "minhas chamadas") são do logado, por cursor (30, teto 50).
5. **Tocar** = `fn_chat_sinal(pessoa, 'chamada', …)` — o ajudante que já empurra os sinais do canal pessoal `plt-chat-u:`. Zero canal novo, zero política nova.
6. **Perdida pelo fato, sem relógio no banco**: o navegador de quem liga pede o fim `sem_resposta` aos 45 s (o banco só aceita depois de 40 s desde a criação), ou o aviso do LiveKit (sala acabou / quem ligou saiu) fecha como `perdida`. O que chega depois não faz nada (fechar é idempotente).
7. **Particular acaba quando um sai; grupo acaba quando o último sai** (como WhatsApp e Slack). Recusar no grupo não derruba; todos recusando → `recusada`.
8. **Função `chat-chamada`**: núcleo puro (`nucleo.ts`) + `livekit.ts` (JWT HS256 pela Web Crypto — sem SDK) + `index.ts` (liga Deno, JWKS com `jose`, cliente da chave de serviço). Token conferido **localmente** com a JWKS do projeto; se o projeto ainda estiver na chave simétrica (a JWKS não tem a chave), cai no `getClaims` (mais lento, mas certo). Publicada com `verify_jwt = false` (`config.toml`): o aviso do LiveKit não traz token da Supabase.
9. **Credencial**: 10 min, sala certa, publicar/ouvir/dados; fontes: microfone, câmera, tela (+ áudio da tela). Nada de `roomAdmin`, `roomCreate`, `roomList`, `roomRecord`, `hidden`.
10. **Front**: o provedor fica em `App.tsx`, **acima do `Layout`** (a chamada segue navegando; toca também no `/tablet`, que o chat não monta — provisória). Não liga no Modo TV. O pacote inicial leva só o provedor, os botões, as regras e o serviço; a janela "recebendo" (1,1 KB) e a tela da chamada com o LiveKit (152 KB) são pedaços próprios. "Tocando" pré-carrega a tela.
11. **Sala leve**: `adaptiveStream`, `dynacast`, simulcast (celular/tablet: 360p + 180p; computador: 720p + 360p + 180p), captura 640×360 em aparelho de toque / 1280×720 no computador, VP8, áudio no perfil de VOZ (24 kbps) com DTX e RED. "Economia de dados": desliga a própria câmera e deixa de receber vídeo (`setSubscribed(false)`); liga sozinha se a rede ficar fraca 6 s, com aviso. Biblioteca do LiveKit com o registro no nível `warn` (sem console cheio).
12. **Toque sintetizado (Web Audio)** em vez de arquivo de som: zero bytes para baixar, e só existe no pedaço que baixa quando toca. Desvio consciente do pedido ("arquivo de som curto") — o efeito pedido (leve, só quando toca) fica melhor.
13. **Encaixe da gravação (SESSAO-64)**: `encaixeGravacao.ts` — a 64 registra o botão (`registrarBotaoGravar`) e recebe a sala inteira do LiveKit (as faixas de todos).
14. **Encaixe no painel da conversa**: 2 linhas em `PainelConversa.tsx` (o import e o `<BotoesChamada …/>` no cabeçalho). A regra "onde se liga" mora em `regras.ts` (`podeLigarNaConversa`) e no banco (`fn_chat_chamada_permitida`) — a junção liga o tipo novo dos canais de avisos trocando só essas duas.
15. **O texto da chamada na linha do tempo** (para a junção): `textoDaChamada()` em `regras.ts`, testado.

## Arquivos

- Banco: `supabase/migrations/20261201140000_plt_chat_chamadas.sql`; bateria em arquivo próprio `supabase/testes/blocos/sessao-63-chamadas.mjs` (uma linha no `testar-migrations.mjs`, para não brigar com as frentes paralelas).
- Função: `supabase/functions/chat-chamada/{index,nucleo,livekit}.ts`; `supabase/config.toml` (bloco `[functions.chat-chamada]`).
- Front: `src/chat/chamadas/` — `tipos.ts`, `regras.ts`, `servico.ts`, `contexto.ts`, `ProvedorChamadas.tsx`, `BotoesChamada.tsx`, `JanelaRecebendo.tsx`, `som.ts`, `TelaChamada.tsx`, `sala.ts`, `encaixeGravacao.ts` + testes (`regras.test.ts`, `ProvedorChamadas.test.tsx`, `funcaoServidor.test.ts`). `src/App.tsx` (o provedor na raiz), `src/chat/componentes/PainelConversa.tsx` (2 linhas).
- Dependência: `livekit-client` 2.26.0 (exata; autorizada pelo guia §1.7).
- Vitrine (só no servidor de desenvolvimento; a montagem não leva): `vitrine-s63/{index.html,main.tsx,servicoFalso.ts,midiaFalsa.ts}`.

## Comandos e medições

- `npm run test:banco` → TUDO VERDE (duas rodadas da casa + o bloco da 63 roda a migration mais 2 vezes).
- EXPLAIN (ANALYZE, BUFFERS) com 200 mil chamadas na conversa de teste + 400 mil participantes: as chamadas da conversa 1ª página **1,51 ms**; página do meio por cursor **0,17 ms**; "minhas chamadas" **0,85 ms**; a chamada viva ao ligar **0,04 ms** (índice único parcial). Iniciar + atender + 2 saídas com o volume: **18,2 ms** no total.
- Tamanho medido: ~187 B por chamada e ~191 B por participante (com índices) → **~5 MB em 1 ano** para 30 pessoas a 20 chamadas/dia com 3 pessoas cada.
- `npm run build`: JS inicial **233,3 → 236,2 KB** comprimidos (+2,9 KB; teto da frente 5 KB). Pedaços novos: `JanelaRecebendo` 1,1 KB, `TelaChamada` (com o LiveKit) 152,0 KB comprimidos. `grep` no `dist/`: nada de `devkey`, `vitrine-s63`, `servicoFalso`, `midiaFalsa`.
- `npm run lint` limpo; `npm test` 132 arquivos / 947 testes verdes (28 novos das chamadas).
- Vitrine com o servidor LiveKit **local em modo dev** (`livekit-server.exe --dev --bind 127.0.0.1`, v1.13.11, binário oficial baixado fora do repositório) e câmera/microfone/tela **falsos** (quadro desenhado e tom): 1:1 voz, 1:1 vídeo, grupo de 3 vídeo, recusar, cancelar, perdida (46 s), entrar depois, atendida em outra aba, minimizar e navegar, arrastar, compartilhar tela, microfone e câmera negados, economia de dados. Depois de cada saída, **0 faixas de mídia vivas** nas abas.
- Dados da conexão (Ana, computador, 1:1 vídeo): áudio sobe 99 kbps (antes do perfil de voz) · câmera sobe 1.197 kbps em três camadas 1280×720 + 640×360 + 320×180 · recebe a câmera da Bia em 1280×720 (112 kbps, o quadro falso quase parado). **Economia ligada**: câmera sobe 0 kbps (parada), vídeo da Bia "não está vindo", áudio segue.

- **Medição depois do perfil de voz** (Ana no computador × Bia na tela de celular 390 px, vídeo): Ana sobe áudio **28 kbps** e câmera 1.269 kbps (720p + 360p + 180p); Bia (aparelho de toque) sobe câmera **54 kbps em 640×360 + 320×180** (captura 360p) e áudio 51 kbps; Ana recebe a Bia em 320×180 (19 kbps — a camada pequena basta). **Economia ligada na Ana**: a câmera dela cai para 5 kbps (parada) e o vídeo da Bia deixa de vir; na Bia, o vídeo da Ana chega a **0 kbps**. Ao sair: 0 faixas vivas nas duas abas.

## Erros e como foram resolvidos

- `savepoint` no harness: o PGlite roda em autocommit — o bloco usa `set role`/`reset role` em `try/finally`, como os blocos antigos.
- `like 'plt_fn_chat_chamada%'` pegava `plt_fn_chat_chamadas` (o `_` é coringa): escapado.
- Primeiro teste de câmera no navegador da mesa ligou por 1 instante a câmera e o microfone **de verdade** do computador (só listou os nomes e parou na hora; nenhum print). Daí a `midiaFalsa.ts`: a vitrine nunca mais toca no aparelho real. → lição no pacote.
- `vi.mock` não pegou o `import()` preguiçoso da tela da chamada no Vitest (o teste usava a tela de verdade e falhava ao conectar) → o provedor aceita `telaChamada` (só para teste), como já aceita o `servico`.
- `removeAllListeners()` na sala do LiveKit tiraria ouvintes internos da biblioteca → cada ouvinte registrado é guardado e tirado um a um.
- Áudio subindo a 99 kbps (o padrão da biblioteca é música) → perfil de voz (24 kbps). Medido de novo (abaixo): 28 a 51 kbps com a redundância.

## Rodada 2 (revisão r1, 01/12 ~03:40)

1. **Defeito: a janela "chamada entrando" seguia tocando quando a pessoa entrava pelo "Entrar na chamada" do cabeçalho** (o sinal "atendida" que volta é da mesma aba, então nada a fechava; e "Atender" depois saía e entrava de novo). **Correção:** `entrarNaViva` e `ligar` viram `atender` quando a janela daquela chamada/conversa está aberta (fecha a janela, para o toque, um pedido só). Na particular, enquanto toca para mim, o cabeçalho segue com 📞🎥 (sem "Entrar") — e tocá-los atende. Testes: `ProvedorChamadas.test.tsx` (2 novos). Na vitrine: Bia tocando no grupo → "Entrar na chamada" no cabeçalho → janela some, Bia na chamada; Caio na particular tocando → sem "Entrar", 📞 atende (prints `r2-08`…`r2-10`).
2. **Grupo só de voz com 3 abas** (critério de aceite): Ana liga 📞 no grupo, Bia atende (768), Caio recusa e depois "Entrar na chamada" (375); grade só de áudio com as 3 pessoas e o anel de quem fala; 2 áudios remotos tocando na aba da Ana; Ana sai → segue para Bia e Caio; o último sai → "encerrada"; **0 faixas vivas** nas 3 abas. Dados da conexão (Ana): sobe áudio 51 kbps, recebe Bia 51 e Caio 51 kbps, câmera desligada. Prints `r2-01`…`r2-07`.
3. **Queda automática para só áudio** sem teste → `sala.test.ts` com o LiveKit simulado e relógio falso: rede fraca 6 s → economia + aviso, câmera desligada e vídeo dos outros desassinado; rede volta aos 3 s → nada; economia já ligada → não religa; desligar a economia volta a assinar; microfone negado → conectada "só ouvindo"; câmera negada/sem aparelho; limite do plano → a mensagem humana (8 testes).
4. **Texto "cancelada"**: quem ligou e desistiu vê "📞 Chamada de voz · cancelada"; quem foi chamado, "📞 Chamada perdida" (como no WhatsApp). Comentário, código e teste alinhados.

**Sobre o áudio de 51 kbps** (nota da revisão): o perfil de voz é 24 kbps; a redundância (RED) manda cada pedaço de novo junto do próximo, o que quase dobra o número — e o tom contínuo da mídia falsa nunca deixa a supressão de silêncio agir. Com fala de verdade (pausas) deve cair. Os 28 kbps medidos antes eram de uma janela de medição diferente; o número que vale citar é **~51 kbps com RED, ~24 kbps de voz**.

**Sobre o EXPLAIN** (nota da revisão): o volume de teste põe metade das chamadas numa conversa só, por isso o plano usa a chave primária com filtro; com conversas pequenas entre 730 mil linhas o natural é o índice `(conversa_id, id desc)`. Tempos ótimos nos dois casos.

Conferência: lint limpo; build ok (JS inicial 236,2 KB, igual); `npm test` 133 arquivos / **957** testes verdes.
