---
titulo: "Diário — SESSAO-85 (ligações: a janela fantasma e a câmera e o microfone)"
tipo: diario
data: 2026-12-17
atualizado: 2026-12-17
tags: [diario, sessao-85, area/painel-chat-automacoes]
---

# 📓 SESSAO-85 — diário

Demanda: [[SESSAO-85 - Ligacoes - Janela Fantasma e Camera e Microfone]] · handoff: [[handoff_2026_12_17_sessao85_ligacoes_janela_e_camera]] · executada pela fila do Escritório na madrugada de 17/12 (sem o dono na conversa), na mesa `sessao-85-ligacoes-janela-e-camera` (base: a main da publicação da 82c, `caf5017`). Número 85 livre (a 84 existe só como ramo).

## Leitura
Camada 1 (CLAUDE.md + Regras de Ouro), o pedido duas vezes, o mapa do chat, D-449 / D-499 / D-500, o handoff da 63, o código das chamadas e do canal, a biblioteca do canal (`@supabase/realtime-js` 2.112.4) e a do LiveKit (`livekit-client` 2.26.0), a porta `plt_fn_chat_minhas_chamadas` (versão viva: `20261211320000_plt_espiao_portas.sql`) e `plt_fn_registrar_log` (aceita qualquer ação até 80 caracteres).

## Task list (espelho da demanda)
- [x] F1 · decidir na ordem dos avisos (referência = verdade) · ligação encerrada não toca · reprise espera a rajada e confere 1× no banco (< 45 s, hora do servidor, toca o que falta) · sem resposta = não abre · reprise sem aviso de canto · "Entrar na chamada" só confirmado
- [x] F2 · reconexão pede desde o último aviso (`updateJoinPayload`, mantendo privado/presença/credencial) · marca de reprise passada aos ouvintes (a do servidor ou, sem ela, o que chega ao entrar) · hora do servidor com 5 s de folga · comentário "usado uma vez" corrigido
- [x] F3 · pergunta no clique · uma pergunta para os dois, microfone sozinho se a câmera falhar · só voz sem câmera · 2 s → a explicação no nome do navegador · botão "Esperando você permitir" · motivos certos · liberou/conectou/voltou → liga sozinho o que a pessoa queria · encerrar solta tudo, mesmo o que chegar depois
- [x] F4 · motivo no registro de atividade (1 por ligação × aparelho × motivo, com o navegador, sem mídia nem nome do aparelho)
- [x] Cofre: demanda, linha na Ordem, diário, handoff, 4 provisórias (D-641…D-644), 2 lições (E-437, E-438)

## Decisões técnicas
- **Canal (F2):** `canais.ts` guarda por tópico `comReprise`, `ultimoAvisoEm` e `entrouEm`. Em CHANNEL_ERROR / TIMED_OUT / CLOSED, `reprisarSoOQueFaltou` lê `canal.joinPush.payload()` e chama `updateJoinPayload(pedidoDaReconexao(...))`: troca só `config.broadcast.replay.since` (= hora do servidor do último aviso − 5 s) e mantém o resto (a credencial fica por cima, a biblioteca junta raso). Caiu antes de qualquer aviso: mantém o "desde" da abertura. Canais sem reprise (quadros, conversa) não mudam. O ouvinte ganhou o 3º argumento `{ reprise }`: `meta.replayed` do servidor **ou** (canal com reprise e mensagem chegando enquanto entra / até 1,5 s depois de entrar).
- **Por que "último aviso" e não "último sinal de vida" (batida do coração):** a batida é mais recente, mas o aviso do banco chega por replicação com atraso; com o marco no último aviso nada se perde (aviso repetido é inofensivo — o sino e o chat já descartam repetido).
- **Motor (F1):** `ProvedorLigado.tsx` — `setChamada/setRecebendo/setEspera/setVivas` escrevem primeiro na referência e depois no estado. `terminadas` (Set por aba), `pendentes` (Map dos avisos de reprise sem "encerrar"), rajada de 300 ms, `servico.ultimaChamada()` (porta existente, limite 1). Abre só se: mesmo número, situação `tocando`, minha resposta `tocando`, não fui eu que liguei, idade < 45 s pela `horaDoServidor`; `tocaPorMs` = 45 s − idade. `em_andamento` confirmado → só o "Entrar na chamada".
- **Captura (F3/F4):** `captura.ts` novo (sem a biblioteca do LiveKit: mora no pedaço do motor). `getUserMedia({audio, video})` no clique; os dois falharam → câmera fica com o motivo e o microfone é pedido sozinho. `motivoDaFalha`: NotAllowed → bloqueado (ou Windows, se a mensagem fala de "system" ou o site está liberado), NotFound → sem aparelho, NotReadable → em uso, resto → outro. Vigia: `permissions` "change" para liberada, `devicechange`, foco da janela (não para "bloqueado": no Firefox perguntaria de novo a cada clique). `encerrar()` para tudo e desliga o que chegar depois. `sala.ts` publica as faixas prontas com `new LocalAudioTrack/LocalVideoTrack(faixa, restrições, false)` + `publishTrack({ source })` — a biblioteca as trata como próprias (mudo/religar funcionam como antes). Botão sem faixa publicada → pede pela captura (nunca a espera calada de 10 s da biblioteca).
- **Tela:** `avisosAparelho.tsx` (os textos por motivo e por navegador) e `ListaDeAvisos` em `TelaChamada.tsx` (a linha da pergunta aberta é a forte); a janelinha minimizada mostra "Toque em Permitir, no alto da janela."
- **Registro:** `servico.registrar` → `registrarAtividade('chat_chamada_aparelho', …, {chamada_id, aparelho, motivo, navegador})`; rótulo novo na Auditoria. O registro espera o número da ligação.

## Erros e acertos no caminho
- O nome da permissão do microfone no navegador é `microphone` (eu tinha posto o nome em português) — pego ao escrever o teste da vigia; corrigido.
- O navegador de teste ("HeadlessChrome") caía como Safari no texto — corrigido (Chrome/Chromium antes do Safari), com teste.
- Primeiro teste da rajada passava no código antigo só porque o pedaço da janela ainda não tinha carregado — o teste carrega o pedaço antes; agora falha no antigo (11 de 12 falham no código de hoje; passa no novo).
- Vitrine: a simulação mudava as duas permissões uma por vez (a câmera via o microfone ainda bloqueado) — corrigida para mudar tudo e depois avisar.
- `cd` acidental no começo (regra 20) — sem efeito, mas registrado.

## Comandos e medições
- Testes: `npm test` → **199 arquivos, 1675 testes, tudo verde**; `npm run lint` limpo; `tsc` limpo; `npm run build` ok.
- Novos testes: `janelaFantasma.test.tsx` (12), `canais.test.ts` (5, um com a biblioteca de verdade), `captura.test.tsx` (10), `sala.test.ts` (+6).
- Pacote inicial (gzip, `index.html` + pré-carregados): **248,4 → 248,7 KB** (teto 250). Pedaços: motor 3,3 → 5,8; tela da chamada 150,5 → 151,9; janela 1,3 → 1,3.
- Vitrine: servidor LiveKit local v1.14.1 (`--dev --bind 127.0.0.1`, baixado para uma pasta ignorada da mesa) + `npm run dev -- --port 5157`. Derrubados no fim.
- Rede: nenhuma requisição nova na abertura nem nas telas; 1 leitura só depois de uma reprise com "tocar" sem "encerrar" (raro); 1 registro por falha. Sem relógio buscando dado.

## Rodada 2 (review r1: o adendo do Mac)
O adendo do pedido (17/12, 01:40: o computador do Guilherme é um Mac) ficou de fora na rodada 1 — o pedido foi lido antes do adendo e não relido. Feito agora:
- `captura.ts`: o motivo `windows` virou `sistema` (bloqueado pelo sistema do computador); `nomeDoSistema(ua)` → Windows / Mac / null (iPhone, iPad e Android são null: texto geral); o registro leva `sistema` junto com o navegador.
- `avisosAparelho.tsx`: o texto do bloqueio pelo sistema segue o computador — Mac: Ajustes do Sistema → Privacidade e Segurança → Câmera / Microfone, ligar o navegador e **abri-lo de novo**; Windows: o texto de antes; desconhecido: um texto geral que não nomeia nenhum dos dois.
- Testes: os quatro navegadores do Mac reconhecidos (Safari, Chrome, Edge, Firefox), o texto do Mac nunca diz "Windows" (em nenhum motivo) e o do Windows nunca diz "Mac"; na sala, Safari + Mac bloqueado pelo sistema, com o registro levando Safari e Mac. 1680 testes verdes.
- Vitrine: `?so=mac` (Safari no Mac; `&nav=chrome` → Chrome no Mac) e `?midia=sistema`. Prints 18–23 na pasta da sala.
- Um escape de fronteira de palavra (barra invertida + b) virou um caractere estranho ao gravar por um roteiro em Python (a detecção do Windows não funcionava) — pego pelo teste e corrigido; lição antiga [[Memoria - Regras de Negocio - Producao PCP Estoque e Rotas 1#E-15|E-15]] (editar com a ferramenta de arquivo, ou texto cru, e conferir).

## Os trechos que a 72 também toca (para quem juntar)
A 72 (`sessao-72-chat-chamadas-recursos`, parada) mexe em: `ProvedorLigado.tsx` (14 linhas), `TelaChamada.tsx` (reescrita grande: 949 linhas), `contexto.ts`, `sala.ts` (106 linhas), `sala.test.ts`, `servico.ts`, `som.ts`, `ProvedorChat.tsx`. Os choques esperados: em `sala.ts`, o bloco de conectar (aqui não liga mais o microfone/câmera) e os `alternarMicrofone/alternarCamera` (aqui passam por `alternar(a)` e pela captura); em `TelaChamada.tsx`, `Avisos` (aqui virou `ListaDeAvisos` + `avisosDosAparelhos`), os rótulos dos botões Microfone/Câmera, `Iniciando` e `Minimizada`; em `contexto.ts`, `NaChamada.captura` e `Recebendo.tocaPorMs`; em `servico.ts`, o 3º argumento do ouvinte, `ultimaChamada` e `registrar`. Nada da 72 foi trazido.
