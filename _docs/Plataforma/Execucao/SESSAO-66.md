---
titulo: "SESSAO-66 — diário de execução (Chat 2.0 · junção e notificações)"
tipo: execucao
data: 2026-12-01
atualizado: 2026-12-01
tags: [execucao, sessao-66, chat, area/chat]
---

# 📓 SESSAO-66 — Chat 2.0 · junção e notificações (diário)

Fila do Escritório, manhã de 01/12/2026, branch `sessao-66-chat-juncao-e-notificacoes` (nasce de `sessao-59-chat-base` = SESSAO-60). Demanda: [[SESSAO-66 - Chat 2.0 - Juncao e Notificacoes]] · handoff: [[handoff_2026_12_01_sessao66_chat2_juncao_notificacoes]] · pacote: [[SESSAO-66 - pacote do cofre]].

## 1. Estado das frentes ao começar

| Frente | Estado na fila | Última revisão |
|---|---|---|
| 60 fundação | publicação parada (aprovada r2) | APROVADO |
| 61 arquivos | publicação parada (aprovada r2) | APROVADO, gerente sim |
| 62 emojis | "bloqueado" só pela regra da noite | BLOQUEADO + gerente sim |
| 63 chamadas | publicação parada (aprovada r2) | APROVADO |
| 64 gravação | "bloqueado" só pela regra da noite | BLOQUEADO + gerente sim |
| 65 grupos | "bloqueado" só pela regra da noite (r3) | BLOQUEADO + gerente sim |

Todas aprovadas — nada ficou de fora.

## 2. A junção (cherry-pick, nesta ordem)

`sessao-59-chat-base..sessao-61-chat-anexos-e-audio` (13) → `..sessao-62-chat-emojis-e-figurinhas` (13) → `..sessao-65-chat-grupos-e-canais` (18) → `76ec15a..sessao-64-chat-gravacao` (17 — chamadas + gravação; `76ec15a` = `git merge-base`). Conflitos resolvidos:

1. `supabase/testes/testar-migrations.mjs` (4×): cada frente chamava o seu bloco no mesmo ponto — ficaram todos, na ordem 61 → 62 → 65 → 63 → 64 (→ 66). Um marcador `=======` sobrou (lint acusou) e foi tirado.
2. `src/chat/mensagem/porTipo.ts` (2×): texto = o desenho dos grupos (menções/ciência) **com** o "sem balão" dos emojis; anexo/áudio = os pedaços da 61; figurinha = a da 62; enquete = a da 65.
3. `src/chat/componentes/PainelConversa.tsx` (2×): imports e estados das três (mídia da 61, dados do grupo/votos/ciência da 65); o `ModalMembros` antigo saiu (a 65 o trocou por "Dados do grupo"); os botões de ligar (63) entram antes da lupa.
4. `supabase/config.toml`: as duas funções com o portão desligado (`chat-limpar-orfaos`, `chat-chamada`) + a `chat-push`.
5. `src/App.tsx`, `src/componentes/Layout.tsx`: as duas rotas/itens de Configurações (Chat da 65, Chamadas da 64) e o Espaço dos arquivos (61).
6. `src/auditoria/rotulos.ts`: os rótulos das três frentes; "aviso publicado" ficou com o texto da 65 ("num canal de avisos").
7. `_docs/Supabase-fabrica/SUPA - Esquema do Banco.md` (índice gerado): marcadores comitados por engano (o laço do shell partiu o nome com espaço) — o verificador refaz o índice no fim.
8. `src/chat/midia/audio.test.tsx`: o contrato do encaixe ganhou `campo/texto/trocarTexto` (62) — o teste da 61 passou a mandar os três.

Depois da junção: lint 0, `tsc` 0, **152 arquivos / 1.114 testes verdes**, bateria do banco **TUDO VERDE** (antes da migration da junção).

## 3. O banco que uma frente apagava da outra

Varredura `create or replace function` × migration: `plt_fn_chat_mensagens_v2` era recriada pela fundação, pela 61 (+ "ouvido") e pela 65 (+ enquete/ciência/visto) — as duas a partir da fundação: **a 65 apagava o "ouvido" da 61**. A migration da junção (`20261201160000`) recria com as duas mudanças + `minha_resposta` da chamada. As outras repetidas (`conversas_v2`, `enviar_v2`, os validadores, `pode_fixar`, `pode_mencionar_todos`) só fundação → grupos (a 65 parte da fundação): sem perda. Nenhuma migration desfaz a anterior além disso.

## 4. A migration da junção (`20261201160000_plt_chat2_juncao_notificacoes.sql`)

Ver [[Banco - Chat 2.0]] (seção SESSAO-66). Pontos técnicos:
- Mensagem da chamada pelo gatilho em `plt_chat_chamadas` (insert → `fn_chat_inserir`; situação mudou → update dos dados com `plt.chat_maquinaria`). Achar a mensagem: índice parcial por `(dados->>'chamada_id')::bigint`.
- Gravação concluída → mensagem `sistema` (`acao: gravou_chamada`). **Erro achado na bateria:** texto vazio viola `plt_chat_mensagens_texto_ck` (sistema exige texto) → texto de reserva "gravou a chamada".
- Push: `plt_chat_push_assinaturas` + `plt_chat_push_config` (1 linha, desligada); gatilho de mensagem nova e gatilho **adiado** em chamadas (os participantes são gravados depois da chamada, na mesma transação). `net.http_post` por `execute` (o banco de teste não tem pg_net).
- **Bateria:** o bloco da fundação reaplica a `100500` (que devolve o validador da chamada ao "não ligado") → a chamada dos blocos 63/64 falhava. Correção (E-81): reaplicar a `160000` antes dos blocos das chamadas. A carga ×100 dos blocos 63/64 (200 mil chamadas) virava 200 mil mensagens → os gatilhos da junção desligados só na carga sintética; e o gatilho adiado travava o `alter table` ("pending trigger events") → `set constraints all immediate` antes.

## 5. A função `chat-push`

`supabase/functions/chat-push/` (index, nucleo, webpush). Web Push à mão pela Web Crypto: VAPID (JWT ES256) + cifra aes128gcm (RFC 8291). Testada em `src/chat/notificacoes/push.servidor.test.ts` (11 testes) com um serviço de push simulado que confere a assinatura e **decifra** com a chave do "navegador"; a morta (410) volta ao banco; 500 não apaga a assinatura. Sem biblioteca nova.

## 6. O front

- `src/chat/chamadas/MensagemChamada.tsx` (pedaço de 1,28 kB) — "Entrar"/"Ligar de volta"; `entrarPorId`/`recusarPorId` no provedor das chamadas; o provedor lê `?chamada=…&acao=atender|recusar` (aberto pela notificação) e ouve o service worker (troca de tela sem recarregar).
- `src/chat/notificacoes/` — `avisosNoApp.ts` (som, título, aviso do navegador, a decisão pura `comoAvisar`), `push.ts` (ativar/desativar, iPhone, aparelhos), `AvisosDoChat.tsx` (convite + seção de Meu Perfil, pedaço de 4,2 kB). `public/sw-avisos.js` (só push e clique). `public/sons/mensagem.wav` (3,9 kB, gerado aqui).
- Costuras: enquete no clipe (o botão solto saiu); `EncaixeMidiaDaConversa` ligado; prévia sem asteriscos (`semFormatacao`); tablet fora do "online agora"; o `\s` do "já existe" (nota da revisão da 61); rótulos `chat_chamada_*` e `chat_push_*`.

## 7. Validação na tela (vitrine `vitrine-s66`, porta 5166)

Prints em `telas/domoby/sessao-66-chat-juncao-e-notificacoes/` (01 a 11). O service worker de verdade no Chromium da mesa, com `ServiceWorker.deliverPushMessage` (protocolo de depuração): aba em foco → nenhum aviso; fora de foco → **um** aviso por conversa (o segundo trocou o primeiro); chamada com "Atender"/"Recusar" e insistente; "fim" → fechou o "tocando" e deixou "Chamada perdida". Dentro do app: outra tela à vista → só som; aba escondida → som + aviso do navegador; título "(7) → (8) → (9)". Permissão negada → mensagem com o que fazer, o convite some.

## 8. Números

- Pacote inicial: **237,1 KB** comprimidos (main 233,2; fundação 229,2). Pedaços novos: MensagemChamada 1,28 kB · AvisosDoChat 4,21 kB · MeuPerfil 3,45 kB (era ~3,3).
- Bateria: ver o handoff (duas rodadas).

## 9. Erros da sessão (viraram lições)

O `cd` escapou duas vezes (laço de leitura do cofre e de migrations) — E-334 de novo; o resolvedor de conflitos com nome com espaço; o texto vazio da mensagem de sistema; os gatilhos novos × a carga da bateria; o gatilho adiado × `alter table`. Ver [[Memoria - Chat 2.0 (noite de 01-12-2026)]].

## 10. Rodada 2 (revisão r1)

1. **Atender pela notificação** (`ProvedorChamadas.tsx`): o tipo, o nome e o vídeo agora são lidos antes de limpar o endereço — a chamada de grupo entrava como particular. 2 testes novos no provedor (atender pelo endereço entra como `canal` com o nome e a câmera; recusar só pede recusar). → [[Memoria - Chat 2.0 (noite de 01-12-2026)#E-380|E-380]]
2. **Desligar o próprio aparelho** em Meu Perfil: `lerMeusAparelhos` marca `este` pelo fim do endereço; `desligarAparelho` usa `desativarPush()` quando é este (cancela no navegador + apaga no banco). 3 testes (`push.cliente.test.ts`). Na tela: "(este aparelho)". → E-381
3. **Handoff:** o resumo do verificador escrito; o exemplo do passo 3 corrigido (na particular o nome vai no título); o passo 10 com "(este aparelho)".
- Notas da revisão também feitas: cache só no GET com 200 da `chat-push`; endereços de push só dos serviços conhecidos (no banco — regra da tabela — e na função, segunda trava; teste e verificação na bateria); "publicar a função e ligar o push juntos" no Para ligar; a cota de chamadas das funções nos riscos. Fica: os dois ícones no aviso da gravação (ⓘ do sistema + ⏺ da frase da gravação) — enfeite, para a auditoria.
