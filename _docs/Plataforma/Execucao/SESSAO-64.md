---
titulo: "SESSAO-64 — diário de execução"
tipo: execucao
data: 2026-12-01
atualizado: 2026-12-01
tags: [execucao, sessao-64, area/painel-chat-automacoes]
---

# 📓 SESSAO-64 — Chat 2.0 · gravação das chamadas (diário)

Fila do Escritório, noite de 01/12/2026 (Chat 2.0, guia comum `_escritorio/handoffs/chat2-guia-comum.md`). Nasceu da branch das chamadas `sessao-63-chat-chamadas` (`3a1a91b`). Demanda: [[SESSAO-64 - Chat 2.0 - Gravacao das Chamadas]]. Handoff: [[handoff_2026_12_01_sessao64_gravacao_chamadas]]. Pacote do cofre: [[SESSAO-64 - pacote do cofre]]. Faixa de migration `20261201150000`–`…159999` (usada: `20261201150000`).

## Decisões técnicas

1. **Banco: 2 tabelas novas, só o fato.** `plt_chat_gravacao_config` (uma linha, molde de `plt_tempo_config` — nenhuma tabela existente é configuração do chat; a fundação não criou) e `plt_chat_gravacoes` (chamada, quem gravou, vídeo, destino, situação, início, parou_em, tamanho, id do arquivo). **Sem coluna calculável:** a duração é `parou_em − iniciada_em` e o link é `https://drive.google.com/file/d/{id}/view` — os dois saem na porta. `video` = o da chamada (a chamada de voz grava só o áudio). Nada da sessão de envio do Google no banco (é um endereço-capacidade; fica no navegador e passa pela função).
2. **Uma gravação por vez**: índice único parcial `(chamada_id) where situacao = 'gravando'`. Depois de parar (`enviando`), outro pode gravar. A gravação de quem **saiu** da chamada sem avisar (aba fechada à força) é marcada `falhou` pelo **fato** no próximo `iniciar` (nada de relógio).
3. **Aviso a todos**: evento `gravacao` (`comecou|parou`) no **canal pessoal** de cada participante da chamada (o mesmo das chamadas — zero canal novo). Quem entra depois: o navegador de quem grava manda a mensagem da sala do LiveKit (tópico `plt-gravacao`) **só para quem entrou** (`destinationIdentities`). Quem grava saiu da sala → o selo some nos outros.
4. **Portas**: 5 da função (`iniciar`, `parar`, `dados`, `concluir`, `falhar` — só a chave de serviço, a pessoa chega pelo `sub` do token, conferido localmente) + 3 do navegador (`plt_fn_chat_gravacao_config`, `…_config_salvar` só admin, `plt_fn_chat_gravacoes` por cursor 30/teto 50; o e-mail de destino só aparece para quem gravou). Trilha: `chat_gravacao_iniciada` (com destino e se é de fora), `_parada`, `_concluida`, `_falhou`, `_config`. Sem conteúdo.
5. **A função `chat-gravacao`** (núcleo injetável, testado no Vitest): n8n com **tempo-limite 8 s, 3 tentativas (0,5 s, 1 s) e disjuntor** (3 pedidos seguidos sem n8n → 60 s sem tentar, resposta na hora). n8n fora no `iniciar` → a gravação vira `falhou` (o selo some) e a pessoa lê "Não consegui iniciar a gravação agora. A chamada continua normalmente." **Sessão que não é do Google é recusada** (nada de mandar o n8n buscar outro endereço — prova com `169.254.169.254`). `Origin` do site validado e passado ao n8n. Concluir: o id do arquivo vem do navegador (resposta final do Google) ou o n8n acha pela sessão; n8n fora no fim **com** o id → conclui e avisa que o e-mail não saiu; **sem** o id → 502 "tentar de novo" (o navegador tenta 3× com espera crescente).
6. **Plano B** atrás da chave `GRAVACAO_ENVIO=n8n` (segredo/variável da função, sem publicar de novo): as partes (4 MB) vão à função → n8n → Google; a função confere a pessoa e a situação a cada parte e só aceita parte do meio múltipla de 256 kB.
7. **O gravador (navegador)** — pedaço próprio que só baixa no toque: misturador (`AudioContext`, acompanha quem entra e sai), compositor (canvas 1280×720, relógio num **Worker** para não parar com a aba escondida; cores dos tokens do tema), `MediaRecorder` a cada 1 s, envio retomável (partes de 8 MB = 32 × 256 kB; queda → espera 1, 2, 4… até 30 s e pergunta "até onde chegou?"; teto de 350 MB na memória). Vive fora do React: minimizar não para; sair da chamada para e termina de enviar; `beforeunload` só enquanto grava/envia; `pagehide` manda o "falhou" com `fetch keepalive`.
8. **Selo e botão** pelo encaixe que as chamadas deixaram (`registrarBotaoGravar`) + um encaixe novo igual para o selo (`registrarSeloGravacao`), com a importação de uma linha no topo de `TelaChamada.tsx`. Ajuste mínimo na tela das chamadas: o selo no cabeçalho (no celular desce para uma linha própria) e na janelinha. `Modal` ganhou `camada="chamada"` (abre por cima da tela da chamada).
9. **Configurações → Chamadas** (`/configuracoes/chamadas`, só admin): e-mail padrão + "Permitir enviar gravação para e-mail de fora da empresa". 1 leitura ao abrir.

## Erros e como foram resolvidos (viraram lição no pacote)

- **O navegador mente sobre o formato.** O Chromium da mesa diz que grava "MP4 com H.264" (`isTypeSupported` = verdadeiro) e o gravador **falha no 1º quadro** ("The given encoder configuration is not supported"). Na tela, a gravação começava e caía na hora. Correção: antes de gravar, um **teste de ~0,4 s** de cada formato aceito num canvas e num silêncio (sem câmera nem microfone), guardado para a página; o primeiro que **grava de verdade** vence. No Chromium da mesa venceu `video/mp4` (que saiu H.264 baseline + Opus); no Chrome de verdade deve vencer o primeiro.
- **Áudio sem fonte não gera dado.** O teste acima voltava vazio para todos os formatos: um destino de `AudioContext` sem nenhuma fonte não produz quadros e o gravador fica parado. O mesmo aconteceria na chamada se todos estivessem com o microfone bloqueado. Correção: um **"silêncio vivo"** (oscilador em volume zero) ligado ao destino, no teste e no misturador.
- Recarregar o código com a chamada aberta (servidor de desenvolvimento) desconectou a sala — e provou de graça o "sair da chamada = para e termina de enviar" (aviso + "Gravação enviada ✓").

## Arquivos

- Banco: `supabase/migrations/20261201150000_plt_chat_gravacao.sql`; bateria `supabase/testes/blocos/sessao-64-gravacao.mjs` (+1 linha em `testar-migrations.mjs`).
- Função: `supabase/functions/chat-gravacao/{index,nucleo}.ts`; `supabase/config.toml` (portão desligado, como a `chat-chamada`).
- n8n: `_docs/Fabrica n8n/domoby-gravacao-{abrir-sessao,concluir,repassar-parte}.json`.
- Navegador: `src/chat/chamadas/gravacao/` (regras, estado, servico, transportes, envioRetomavel, googleSimulado, misturador, compositor, gravador, BotaoGravar, SeloGravacao, JanelaGravar, registrar, useRelogioDaTela + 6 arquivos de teste); `src/chat/chamadas/{encaixeGravacao,TelaChamada}.tsx`; `src/componentes/ui/Modal.tsx`; `src/paginas/ConfigChamadas.tsx`; rota/menu/pedaço/rótulos (`App.tsx`, `Layout.tsx`, `navegacao/pedacos.ts`, `auditoria/rotulos.ts`).
- Vitrine (só desenvolvimento, fora do site): `vitrine-s64/` (main, servicoGravacaoFalso, servidorGoogleFalso — o "Drive + n8n" falso que grava o arquivo no disco).

## Comandos e números

- `npm run test:banco`: bloco SESSAO-64 **todo verde** (≈ 75 verificações, 2 rodadas). Fora dele, falhas **alheias e de tempo** que variam entre rodadas (rodada 1: SESSAO-33 do fluxo do n8n, a mesma já registrada pelas chamadas; rodada 2: SESSAO-56 "20 mil paradas → 52 ms; orçamento 50", com a máquina carregada por outras mesas).
- EXPLAIN ×100 (73 mil gravações sobre 100 mil chamadas): 1ª página **0,96 ms**; página do meio por cursor **0,71 ms** (na 1ª versão 47,6 ms — o cursor só no lado das gravações fazia o índice da conversa varrer 39 mil chamadas; o cursor passou a valer nos dois lados); "quem está gravando" **0,07 ms**; iniciar + parar + dados + concluir **18 ms no total**. 211 B por gravação → ~150 kB por ano.
- Build: JS inicial **237,0 KB** (base das chamadas 236,2 → **+0,8 KB**: rota, menu e rótulos). Pedaço da chamada 151,96 → **154,12 KB** (+2,2: botão, selo, estado). Pedaços novos: gravador **4,48 KB**, janela "Gravar" **1,65 KB**, plano B **0,48 KB**, Configurações → Chamadas **1,78 KB**. `dist/` sem vitrine nem Google simulado.
- Vitrine (LiveKit local `--dev`, câmera falsa, Google falso na porta 8764): MP4 de vídeo 1:1 **98 s, 5,2 MB, H.264 1280×720 ~22 qps + Opus, som presente**; retomada com 2 pedidos derrubados no meio (nada repetido, nada perdido); WebM só de voz do grupo **16 s, 100 kB (~49 kbit/s)**; plano B **49 s, 2,9 MB**, partes pela "função + n8n". Conferido com o ffmpeg (decodifica inteiro, volume médio −30 dB do tom falso). Ao sair: **0 faixas vivas, 0 `<video>`**.

## Rodada 2 (revisão r1)

1. **A tela da chamada voltou à formatação da base.** Na rodada 1 o formatador reescreveu `TelaChamada.tsx` inteiro (+212/−54); agora o arquivo é o da base das chamadas com **13 linhas a mais e 2 trocadas** (o registro da gravação, o selo no cabeçalho com a linha própria no celular, o selo na janelinha). Lição para o pacote: em arquivo de outra frente, nunca rodar o formatador no arquivo inteiro.
2. **Prints dos estados de erro** (pasta da sala, `r2-*`), com a vitrine simulando cada caso (`?semgravador=1`, `?configfalha=1`, `POST /expirar` no Drive falso, Drive falso derrubado): navegador sem gravador (1280 e 375), janela "Gravar" em 768, n8n fora ("Não consegui iniciar a gravação agora…", 768), gravação interrompida pelo envio (aviso vermelho, 768), Configurações → Chamadas em 1280 e "Não consegui carregar agora" (1280 e 375).
3. **O resumo do verificador** foi para o handoff (seção 6).
- Conferência: lint limpo; build ok (JS inicial 237,0 KB, pedaço da chamada 154,12 KB — iguais); os 96 testes de `src/chat/chamadas` verdes.
