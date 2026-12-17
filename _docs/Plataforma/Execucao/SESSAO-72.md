---
titulo: "SESSAO-72 — diário de execução"
tipo: execucao
data: 2026-12-04
tags: [plataforma, execucao, chat, area/chat]
---

# 📓 SESSAO-72 — diário (fila do Escritório, 04/12/2026)

Demanda: [[SESSAO-72 - Chat 2.0 - Chamadas Correcoes e Recursos]] · Portão: [[SESSAO-72 - Portao de qualidade]] · Handoff: [[handoff_2026_12_04_sessao72_chat_chamadas_recursos]]

## Base e números
- Mesa: worktree `sessao-72-chat-chamadas-recursos`, nascida do topo da 71 (`06169d9`). A 70 está na main remota e **não** neste ramo (a junção é do publicador, como na 71).
- Numeração: SESSAO-72 livre; migration `20261204100000`; decisões D-522…D-527; lições E-398, E-399, A-302, A-303.

## O que foi feito (arquivos)
- **Banco** `supabase/migrations/20261204100000_plt_chat_chamada_recursos.sql`: `plt_fn_chat_chamada_moderar` e `plt_fn_chat_gravacao_iniciar_v2` (só chave de serviço). Bloco `supabase/testes/blocos/sessao-72-recursos.mjs` + uma linha no `testar-migrations.mjs`; o bloco da 63 deixou de contar a porta nova entre "as 5 portas".
- **Função `chat-chamada`**: ações `silenciar`, `silenciar_todos`, `remover` (`nucleo.ts`) e `assinarTokenModerar` (`livekit.ts`: `{room, roomAdmin}` por 60 s); Twirp `ListParticipants` → `MutePublishedTrack` só no microfone (aceita o nome e o número do tipo), `RemoveParticipant` (404 = já saiu). Testes em `funcaoServidor.test.ts`.
- **Função `chat-gravacao`**: `iniciar` chama a `_v2` com `p_video` (booleano do navegador ou nulo).
- **Gravação** (`src/chat/chamadas/gravacao/`): o gravador liga NO CLIQUE e guarda os pedaços até a sessão abrir (número provisório negativo anunciado na sala; o de verdade troca sem segundo aviso — `estado.ts`); `EnvioRetomavel` com `parteMinima` (sobe tudo o que já dá, em múltiplos de 256 kB); misturador mono; vídeo 700 kbit/s; voz em WebM primeiro (D-522); `algumaCameraLigada` decide vídeo; aviso da câmera no meio; o teste do formato pré-aquece quando a janela abre (promessa guardada).
- **Tela** (`src/chat/chamadas/`): `TelaChamada.tsx` refeita (um quadro por pessoa com foto/inicial, a minha tela num quadradinho, palco com zoom, faixa embaixo — na lateral no celular deitado, painel lateral de chat/pessoas, menu "Mais", atalhos, aviso de mudo); `controle.tsx` (o botão saiu da tela); `recursos/` (protocolo, useRecursos, CamadaRabiscos, PalcoTela, Reacoes, PainelParticipantes, ChatDaChamada, AjudaChamada, atalhos, preferencias, recursos.css); `sala.ts` (CaptureController `no-focus-change`, `selfBrowserSurface: 'exclude'`, a mensagem de "tirado da chamada", log da biblioteca só de erros); `som.ts` (avisos sonoros); `ProvedorLigado.tsx`/`contexto.ts`/`servico.ts` (`moderar`).
- **Chat**: `contexto.ts` + `ProvedorChat.tsx` (`ponteChat`, uma linha); `ConteudoDoBalao.tsx` exporta o painel de emojis preguiçoso (A-302).
- **n8n**: `_docs/Fabrica n8n/domoby-gravacao-converter-mp4.json` (novo, desligado) e o nó desligado no fim do `domoby-gravacao-concluir.json`.
- **Vitrine**: `vitrine-s72/` + `vite.vitrine72.config.ts` (chamada de verdade no LiveKit local, chat da vitrine da 71, moderar pela passagem `/lk`); `vitrine-s63/midiaFalsa.ts` (`?volume=alto`); `vitrine-s64/servicoGravacaoFalso.ts` (sem `parte_bytes`).

## Decisões técnicas
1. **Porta nova `_v2`** em vez de parâmetro a mais (E-398: ambiguidade quando a bateria reaplica a antiga).
2. **Moderar pelo servidor**: o banco confere quem administra; o LiveKit só recebe o pedido com token da sala. O aviso a quem foi silenciado vai pela sala (o servidor já silenciou de verdade).
3. **Estado para quem entra depois** reenviado por cada um (sem `canUpdateOwnMetadata`).
4. **Chat da chamada**: a tela da chamada mora fora do provedor do chat → `ponteChat`; e a chamada desce para a camada 45 com o chat ou o seletor de emojis aberto (as janelas do chat são portais na camada 50).
5. **Peso**: ver A-302 — ícones exclusivos (Focus, Grid2x2), o painel de emojis pela porta do balão, o chat pelo `ConteudoDoBalao`.
6. **WebM na voz**: medido (A-303) e perguntado ao dono (D-522).

## Erros e como foram resolvidos
- A barra de reações duplicada (celular + computador) se fechava sozinha → uma só (E-399).
- "Gravar" pelo "Mais" nunca começava: o clique na janela fechava o menu e desmontava o botão → o menu respeita janelas abertas (E-399).
- Servidor LiveKit 1.9.11: erro `DATA_TRACK_LOSSY closed unexpectedly` com o cliente 2.26 → trocado pelo 1.13.11 (o mesmo da 63/68): console limpo.
- Celular deitado: o palco ficava com 60 px de altura → faixa na lateral, legendas escondidas em telas baixas.
- O envio "não andava" na vitrine: a vitrine da 64 forçava partes de 1 MB → tirado (produção não manda `parte_bytes`).
- Pacote inicial +321 bytes sem código novo → A-302 (+15 bytes no fim).

## Prova da gravação de 3 min (vitrine, servidor local, Drive falso) — refeita na rodada 2 em WebM, o formato que vai ao ar
Três pessoas na chamada de voz. O "enviado": `00:46 256 kB · 01:26 512 kB · 02:26 768 kB · 02:52 1,0 MB · 03:01 1,0 de 1,1 MB` — **94,2% antes de parar** (1.048.576 de 1.113.385 bytes); 5 partes (4 de 256 kB durante, 65 kB no fim). Na voz a parte fecha a cada ~43 s: logo antes de uma parte fechar, o que falta subir é no máximo ~256 kB (às 02:49 era 76%). Decodificado: Opus 48 kHz **mono**, 3:02,04 para 182 s de relógio (o começo não se perdeu), nenhum erro; `Duration: N/A` no cabeçalho (esperado no WebM). `ffmpeg -c copy -movflags +faststart` → MP4 de 3:02,04 a 49 kbit/s. Vídeo numa chamada de voz com a câmera da outra pessoa ligada (rodada 1): MP4 1280×720 H.264 + Opus mono, 20,2 s.

## Rodada 2 (revisão r1, 06/12)
- **O "+" das reações** ([[Memoria - Front Telas e React 2#E-401|E-401]]): `ConteudoDoBalao` exporta `carregarPainelEmoji` (o carregador); o único `lazy` é o de `Reacoes.tsx`.
- **O Espaço** ([[Memoria - Front Telas e React 2#E-403|E-403]]): `sala.definirMicrofone(valor)` em fila + `microfoneVaiFicar()`; a limpeza de `useAtalhos` solta o Espaço; a espera guarda o estado que o microfone VAI ter. Achado junto: depois de CLICAR no botão do microfone, o foco ficava nele e o Espaço "apertava" o botão (ligava e ficava ligado) — agora, se a pessoa chegou ali pelo ponteiro, o Espaço fala; pelo Tab, aperta o botão.
- **Fixar no quadro** ([[Memoria - Front Telas e React 2#E-402|E-402]]): posição no elemento de fora. O "Voltar para a chamada" foi para a barra do palco; a própria tela não tem mais "fixar" (ele fechava a visão grande).
- **Segunda apresentação:** `LocalTrackUnpublished`/`TrackUnpublished` da tela fecham os rabiscos dos dois lados (e avisam a sala); a visão grande zera quando o compartilhamento acaba.
- **Barra de reações:** foco só ao abrir; o Reagir não é "fora"; o Esc devolve o foco a ele.
- **Barra do palco:** linha própria acima da imagem (`order-first`), não por cima.
- **"Silenciar todos"** (nota da revisão): o aviso vai só a quem estava com o microfone ligado.
- **Testes:** `TelaChamada.test.tsx` (a tela inteira, só o LiveKit simulado): no código da rodada 1, 10 dos 11 falham; no novo, passam. `sala.test.ts` ganhou a fila (espera e chamada encerrada).

## Rodada 3 (revisão r2, 06/12)
- **O Espaço com o microfone ligado** apertava o botão com o foco ([[Memoria - Front Telas e React 2#E-403|E-403]], completada): `atalhos.ts` barra o aperto e as repetições (`espacoPreso`, até soltar, mesmo se o foco mudar); só passa quem chegou pelo Tab ou está numa janela, na chamada entrando, no seletor ou no chat. O Enter aperta sempre.
- **Além do pedido, o mesmo defeito ao lado:** enquanto a chamada conecta, o foco está no "Cancelar"/"Sair" e o Espaço cancelava (`useAtalhosEsperando`).
- **Opcional da revisão:** no celular deitado com a caneta ligada, a barra do palco cabe numa linha (a tela compartilhada foi de 296×167 para 368×206).
- **Testes:** 7 novos em `TelaChamada.test.tsx`; 5 falham no código da rodada 2 (os outros 2 guardam o que já estava certo: Tab, Enter e janela).

## Comandos
- `livekit-server.exe --dev --bind 127.0.0.1` (v1.13.11, fora do repositório) · `node vitrine-s64/servidorGoogleFalso.ts 8764 <pasta>` · `npx vite build/preview --config vite.vitrine72.config.ts --port 5172`
- `ffmpeg` pelo `imageio-ffmpeg` numa pasta de rascunho (nada instalado no sistema).
- Medida exata do pacote: soma gzip dos arquivos iniciais do `dist` (base x ramo, mesmo `.env.local`).

---

## 72b — 17/12/2026 (fila): a junção com a 85 e o chat que comia letras

Pedido: `_escritorio/handoffs/sessao-72b-ligacoes-recursos-prompt-claude-code.md`. A 85 está `publicado` (`fila/feitos/…85….status`). Mesma frente; a main trazida por merge (180 commits atrás).

**Junção (Frente 1)**
- Conflitos de código: `sala.ts` (o microfone), `TelaChamada.tsx` (as importações, o "Iniciando", os rótulos dos botões), `testar-migrations.mjs` (os blocos da 73…84 + o da 72). O resto juntou sozinho (`ProvedorLigado`, `ProvedorChat`, `contexto`, `servico`, `sala.test`, a vitrine).
- `sala.ts`: a 85 manda na captura (o publicar do que o navegador entregou, `alternar` da câmera, `tentarDeNovo`, a espera); a fila do microfone da 72 (`definirMicrofone`/`microfoneVaiFicar`, o Espaço) passou a ir pela captura quando o microfone ainda não subiu (ligar = "quero" + pedir; desligar = "não quero"). Saíram o `permissaoDaFalha` e o `MediaDevicesError` (a 85 já tinha tirado). O nível do console continua só erro (a 72). O `ehAparelhoDeToque` mora em `toque.ts` (85).
- Cofre: as lições da 72 (E-398…E-403, A-302/303) somadas às da main; os índices regerados; a Ordem e o mapa com as duas linhas. Os números D-522…D-527 constavam na main como "reservados e nunca usados" — continuam da 72 (o índice gerado deixa de listá-los).
- Banco: `20261204100000` → **`20261217210000`** (depois da 84 e da 82d `20261217200000`). Gravar parte da viva (20261211120000, com `chat.gravar`); as duas recusam de dentro de um teste do espião (`fn_espiao_de(p_auth)`); o filtro do espião nas leituras de conversa e participantes. Bloco da bateria: +`chat.gravar`, +espião, +"sem auth.uid()", +a permissão de administrar grupos.
- `npm ci` (a main trouxe o `pdfjs-dist`: o tsc não achava o módulo — E-414 de novo, sem custo).

**Frente 2** — `Cronometro` (o tempo numa peça só), `ChatDaChamada` com `memo` + "fechar" estável, `ponteChat` assinável (`assinar`/`definir` + `useSyncExternalStore`). Teste com a conversa simulada contando os desenhos (sem o `memo`: 6; com: 0). Lição E-442.

**Frente 3** — `silenciadoPorAdministrador` (o recado "silenciou" → "não quero" + desliga; o aviso só para quem estava ligado, ia ligar, ou foi posto no mudo pelo servidor há < 10 s); `TrackMuted` da faixa local → "não quero"; "silenciar todos" manda o recado a todos (quem decide o aviso é o aparelho); o "Esperando você permitir o microfone" no Espaço/Ctrl+D; "Você está no mudo" só com `microfone === 'desligado'`; `falhou` marca a ligação como terminada (a reprise não toca). Testes em `TelaChamada.test.tsx` e `tiradoDaChamada.test.tsx` (sem a marca: a janela volta). Lição E-443.
- Achado na vitrine: o aviso "Fulano silenciou o seu microfone" sumiu na primeira versão — o servidor põe no mudo ANTES de o recado chegar, e o "estava ligado?" já dava não. Corrigido com a hora do mudo pelo servidor; teste acrescentado.

**Frente 4** — `atalhosDoComputador` (a lista do Mac: ⌘, Control, Option), `falhaDaTela.ts` (o sistema bloqueou × desistiu; o texto do Mac/Windows); `?tela=sistema` na mídia falsa da vitrine. As teclas já iam por `e.code`.

**Medidas** — vitest 205 arquivos / 1.782 testes ✔ 2×; banco 1ª 3.786 ✔ / 0 ✘; 2ª e 3ª 3.431 ✔ / 1 ✘ (só o tempo da lista da SESSAO-79, 346,9 e 300,1 ms contra 300 — fora desta frente; a bateria para nele) + permissões/espião/escrita verdes de novo à parte; JS inicial 248,8 KB (a 85 mediu 248,7; teto 250); vitrine (LiveKit local 1.13.11): 40 textos a 4× com a Bia reagindo e ligando/desligando o microfone (289 ações) → 0 perdas; 10 no celular 390 → 0; silenciar, silenciar todos com a pergunta aberta + permitir depois → mudo; tirar; Mac (Chrome) com a tela bloqueada; ⌘+D, Control+Option+H e a lista do "?". Console sem erro nem aviso.
