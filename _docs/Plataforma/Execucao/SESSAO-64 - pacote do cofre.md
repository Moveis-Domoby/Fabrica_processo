---
titulo: "SESSAO-64 — pacote do cofre (para a junção colar)"
tipo: execucao
data: 2026-12-01
atualizado: 2026-12-01
tags: [execucao, sessao-64, pacote-do-cofre, area/painel-chat-automacoes]
---

# 📦 SESSAO-64 — pacote do cofre

> Regra da noite de 01/12 (guia §1.5): as frentes em paralelo não escrevem nas notas compartilhadas. Aqui está, já redigido e **sem número**, o que iria para elas. A junção (SESSAO-66) numera e cola. Diário: [[SESSAO-64]].

## Decisões de produto (notas novas em `Plataforma/Decisoes/`, todas ⏳ provisórias)

- **D-? · Gravação no navegador de quem grava, direto para o Google Drive da conta da empresa** (P17 do guia, decidida pelo orquestrador). Nada de mídia na Supabase. Outro e-mail = o arquivo continua da empresa e é **compartilhado** (só leitura) com ele, que recebe o e-mail com o link. Não há anexo no e-mail (limite de 25 MB do Gmail).
- **D-? · E-mail de fora da empresa**: permitido por padrão **com confirmação** ("Este e-mail não é da Domoby. Enviar mesmo assim?"); o admin pode proibir em Configurações → Chamadas. "Da empresa" = o domínio guardado na configuração (`domoby.com.br`).
- **D-? · Uma gravação por vez em cada chamada**; depois de parar, outra pessoa pode gravar. Só grava quem **está dentro** da chamada **em andamento**.
- **D-? · Quem grava pode parar; ninguém mais para a gravação dos outros** (como no Teams/Meet sem organizador). Sair da chamada para a gravação e termina de enviar.
- **D-? · O e-mail de destino só aparece para quem gravou** (os outros veem quem gravou, quando e o link).
- **D-? · Chamada de voz grava só o áudio; de vídeo, a grade composta** (quem fala ou a tela compartilhada em destaque + miniaturas, nomes, hora e o selo "Gravado na plataforma Domoby").
- **D-? · Plano B do envio** (as partes passam pela função e pelo n8n) fica pronto e **desligado**; liga trocando uma chave da função, sem publicar de novo.

## Requisitos (`PLT - Requisitos`)

- **RF-? ·** Gravar as chamadas de voz e vídeo do chat para o Google Drive da empresa, com aviso a todos ("● Gravando · Fulano"), destino padrão configurável, outro e-mail com confirmação para fora da empresa, uma por vez, envio durante a chamada que retoma depois de queda, e-mail com o link ao fim, registro na trilha de atividade.

## Memória de aprendizado

- **E-? (Processo · frentes em paralelo) · Formatador rodado num arquivo de outra frente vira conflito na junção.** O `prettier --write` em `TelaChamada.tsx` (das chamadas) reescreveu 266 linhas para um ajuste de 13. **Correção:** em arquivo alheio, só as linhas funcionais; o formatador roda só nos arquivos próprios da frente.

- **E-? (Front · mídia) · O navegador diz que grava um formato e falha no 1º quadro.** `MediaRecorder.isTypeSupported('video/mp4;codecs=avc1…')` = verdadeiro no Chromium sem codificador H.264, e o gravador dá "encoder configuration is not supported" ao começar. **Correção:** testar de verdade (~0,4 s num canvas e num silêncio, sem câmera/microfone) cada formato aceito, na ordem de preferência, e guardar o vencedor para a página. Nunca confiar só no `isTypeSupported`.
- **E-? (Front · mídia) · Destino de `AudioContext` sem fonte não gera dado** — o `MediaRecorder` fica parado (0 bytes) e o MP4/WebM nunca sai. **Correção:** um "silêncio vivo" (oscilador em volume zero) ligado ao destino. Vale para o teste do formato e para o misturador da chamada (todos com o microfone bloqueado).
- **E-? (Banco · desempenho) · Cursor composto em junção precisa valer dos dois lados.** A lista de gravações por conversa (`chamadas ⋈ gravações`, ordem `c.id desc, g.id desc`) com o cursor só em `(g.chamada_id, g.id)` fazia o índice da conversa varrer 39 mil chamadas (47,6 ms ×100). Acrescentar `c.id <= cursor` derrubou para 0,7 ms.
- **A-? (Integração · Google Drive) · Sessão de envio retomável aberta no servidor, partes mandadas pelo navegador.** O n8n (credencial) abre a sessão com o nome, a pasta e o cabeçalho `Origin` do site; o navegador manda partes de 32 × 256 kB direto ao endereço da sessão (sem credencial); queda → `Content-Range: bytes */*` diz até onde chegou. A sessão é um endereço-capacidade: não vai ao banco; a função só aceita endereço do `www.googleapis.com/upload/drive/v3`.
- **A-? (Testes) · O "Google simulado" de uma peça só** (`src/chat/chamadas/gravacao/googleSimulado.ts`) serve ao Vitest e a um servidor local de 60 linhas que grava o arquivo no disco — o mesmo protocolo nas duas pontas, com quedas programáveis (`cair(n)`, `perderResposta(n)`).
- **A-? (Front) · Recurso que vive além da tela fica fora do React** (o gravador): minimizar/desmontar a tela não para nada; um estado leve com `useSyncExternalStore` alimenta o botão e o selo.

## Esquema do banco (bloco novo no fim de [[Banco - Chat Tarefas Automacoes e Configuracoes]])

**Gravação das chamadas (SESSAO-64, migration `20261201150000_plt_chat_gravacao.sql` — só na branch, NÃO aplicada; P17):** tabelas **`plt_chat_gravacao_config`** (uma linha: `email_padrao` [padrão `contato@domoby.com.br`], `dominio_empresa` [`domoby.com.br`], `permitir_externo` [true], `atualizado_em`, `atualizado_por` → plt_usuarios, índice da FK; semente da linha 1 com `on conflict do nothing`) e **`plt_chat_gravacoes`** (`id`, `chamada_id` → plt_chat_chamadas, `gravada_por` → plt_usuarios, `video`, `destino` [e-mail minúsculo, check], `situacao` gravando/enviando/concluida/falhou, `iniciada_em`, `parou_em`, `tamanho_bytes`, `drive_arquivo_id` [check de formato]; checks de horas e de concluída-com-arquivo; índice **único parcial** `(chamada_id) where situacao = 'gravando'`, `(chamada_id, id desc)`, `(gravada_por)`; gatilho `plt_chat_gravacoes_guardar` → `fn_chat_gravacao_guardar`: nada se apaga, situação só anda para frente). RLS ligada **sem política** e `revoke all` nas duas — só pelas portas. **Portas da função `chat-gravacao`** (só `service_role`): `plt_fn_chat_gravacao_iniciar(p_auth, p_chamada_id, p_destino, p_confirmou_externo)`, `_parar`, `_dados`, `_concluir(p_auth, id, p_tamanho_bytes, p_drive_arquivo_id)`, `_falhar`. **Do navegador** (`authenticated`): `plt_fn_chat_gravacao_config()`, `plt_fn_chat_gravacao_config_salvar(p_email_padrao, p_permitir_externo)` (só admin), `plt_fn_chat_gravacoes(p_conversa_id, p_antes_id, p_limite)` (cursor; destino só para quem gravou; link calculado). Internas: `fn_chat_gravacao_avisar` (evento `gravacao` no canal pessoal de cada participante da chamada), `_titulo`, `_minha`. Trilha: `chat_gravacao_iniciada|parada|concluida|falhou|config`. Só lê as tabelas das chamadas (SESSAO-63); não toca `plt_chat_mensagens`. ~211 B por gravação.

## Lei de desempenho

- Portas novas medidas ×100 (73 mil gravações): ≤ 1 ms de leitura; 4 escritas em 18 ms. Nenhuma varredura sequencial.
- Rede: abrir o chat e abrir uma conversa = **0 a mais**; abrir a chamada = 0 a mais; tocar "Gravar" = 1 (a configuração) + 1 (iniciar); cada parte de 8 MB = 1 pedido ao Google (não à Supabase); parar = 2 (parar + concluir). Canal novo: nenhum (evento novo no canal pessoal + mensagem da sala do LiveKit).
- Relógios: o cronômetro da tela (1 s) e o relógio de quadros do compositor (Worker, 24 qps) **desenham**, não buscam dado.
- Dívida: nenhuma nova.

## Modelo de sistema (Design do chat)

- O selo vermelho "● Gravando · Fulano" (pílula `bg-danificado-forte`, ponto pulsando + texto — nunca só cor), no cabeçalho da chamada; no celular desce para uma linha própria; compacto ("Gravando") na janelinha.
- O botão da barra segue o "Controle" da chamada (56 px, legenda embaixo); desabilitado = opacidade + `aria-disabled` e o toque **explica** o porquê (nunca botão mudo).
- `Modal` ganhou `camada="chamada"` para abrir por cima da tela da chamada.

## Ordem das sessões / Mapa do projeto

- SESSAO-64 — Chat 2.0 · Gravação das chamadas: 🔨 em desenvolvimento (fila, 01/12), esperando a validação do dono; nasce das chamadas (63); a junção (66) liga o aviso na linha do tempo.
- Mapa [[MOC - Meu Painel Chat e Automacoes]]: + a gravação (demanda, diário, handoff, este pacote); + a nota dos 3 fluxos do n8n em `Fabrica n8n/`.

## 🔢 Números dados pela junção (SESSAO-66)

Na ordem em que aparecem acima:

- [[D-456 - Gravacao no navegador de quem grava, direto para o Google Dr|D-456]] ← D-? · Gravação no navegador de quem grava, direto para o Google Drive da conta da empresa (P17 do guia, deci…
- [[D-457 - E-mail de fora da empresa|D-457]] ← D-? · E-mail de fora da empresa: permitido por padrão com confirmação ("Este e-mail não é da Domoby. Enviar …
- [[D-458 - Uma gravacao por vez em cada chamada|D-458]] ← D-? · Uma gravação por vez em cada chamada; depois de parar, outra pessoa pode gravar. Só grava quem está de…
- [[D-459 - Quem grava pode parar ninguem mais para a gravacao dos outro|D-459]] ← D-? · Quem grava pode parar; ninguém mais para a gravação dos outros (como no Teams/Meet sem organizador). S…
- [[D-460 - O e-mail de destino so aparece para quem gravou|D-460]] ← D-? · O e-mail de destino só aparece para quem gravou (os outros veem quem gravou, quando e o link).…
- [[D-461 - Chamada de voz grava so o audio de video, a grade composta|D-461]] ← D-? · Chamada de voz grava só o áudio; de vídeo, a grade composta (quem fala ou a tela compartilhada em dest…
- [[D-462 - Plano B do envio|D-462]] ← D-? · Plano B do envio (as partes passam pela função e pelo n8n) fica pronto e desligado; liga trocando uma …
- RF-141 ← RF-? · Gravar as chamadas de voz e vídeo do chat para o Google Drive da empresa, com aviso a todos ("● Grava…
- E-362 ← E-? (Processo · frentes em paralelo) · Formatador rodado num arquivo de outra frente vira conflito na junção…
- E-363 ← E-? (Front · mídia) · O navegador diz que grava um formato e falha no 1º quadro. `MediaRecorder.isTypeSuppor…
- E-364 ← E-? (Front · mídia) · Destino de `AudioContext` sem fonte não gera dado — o `MediaRecorder` fica parado (0 b…
- E-365 ← E-? (Banco · desempenho) · Cursor composto em junção precisa valer dos dois lados. A lista de gravações por …
- A-285 ← A-? (Integração · Google Drive) · Sessão de envio retomável aberta no servidor, partes mandadas pelo navegad…
- A-286 ← A-? (Testes) · O "Google simulado" de uma peça só (`src/chat/chamadas/gravacao/googleSimulado.ts`) serve ao …
- A-287 ← A-? (Front) · Recurso que vive além da tela fica fora do React (o gravador): minimizar/desmontar a tela não …
