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

## Prova da gravação de 3 min (vitrine, servidor local, Drive falso)
Voz MP4 (antes da escolha do dono) — o envio durante a gravação: `00:40 enviado 256 kB · 01:00 512 kB · 01:23 768 kB · 01:43 1,0 MB · 02:03 1,3 MB · 02:23 1,5 MB · 02:43 1,8 MB · 03:05 2,0 de 2,2 MB` (92% antes de parar); 9 partes (8 de 256 kB durante, o resto de 175 kB no fim). Decodificado: `Duration 00:03:05.96`, Opus 48 kHz **mono**, nenhum erro; o relógio da gravação deu 186 s (arquivo ≥ relógio: o começo não se perdeu). WebM (o caminho escolhido): 25 s, Opus mono a 46 kbit/s, `Duration: N/A` (esperado); `ffmpeg -c copy -movflags +faststart` → MP4 de 25,08 s, mesmo tamanho. Vídeo numa chamada de voz com a câmera da outra pessoa ligada: 1280×720 H.264 + Opus mono, 20,2 s.

## Comandos
- `livekit-server.exe --dev --bind 127.0.0.1` (v1.13.11, fora do repositório) · `node vitrine-s64/servidorGoogleFalso.ts 8764 <pasta>` · `npx vite build/preview --config vite.vitrine72.config.ts --port 5172`
- `ffmpeg` pelo `imageio-ffmpeg` numa pasta de rascunho (nada instalado no sistema).
- Medida exata do pacote: soma gzip dos arquivos iniciais do `dist` (base x ramo, mesmo `.env.local`).
