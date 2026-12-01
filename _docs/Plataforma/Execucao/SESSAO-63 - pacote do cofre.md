---
titulo: "SESSAO-63 — pacote do cofre (para a junção colar)"
tipo: execucao
data: 2026-12-01
atualizado: 2026-12-01
tags: [execucao, sessao-63, pacote-do-cofre, area/painel-chat-automacoes]
---

# 📦 SESSAO-63 — pacote do cofre

> Regra da noite de 01/12 (guia §1.5): as frentes em paralelo não escrevem nas notas compartilhadas. Aqui está, já redigido e **sem número**, o que iria para elas. A junção (SESSAO-66) numera (`D-?`, `E-?`, `A-?`, `RF-?`) e cola. Diário: [[SESSAO-63]].

## Decisões de produto (notas novas em `Plataforma/Decisoes/`, todas ⏳ provisórias)

- **D-? · Chamadas de voz e vídeo pelo LiveKit, nada de mídia na Supabase** (P16 do guia, decidida pelo orquestrador). Nuvem gratuita para começar (5.000 minutos-participante/mês, 100 ao mesmo tempo, corte ao passar); o mesmo código roda num servidor próprio (a Hostinger) trocando só endereço e chave. A Supabase guarda quem ligou para quem, toca pelo canal pessoal e emite a credencial pela função `chat-chamada`.
- **D-? · Onde se liga**: particular e grupo; Avisos gerais e canais de avisos **não**. Regra num lugar só (banco `fn_chat_chamada_permitida` + navegador `podeLigarNaConversa`).
- **D-? · Uma chamada viva por conversa**: quem liga num grupo com chamada viva entra nela; no grupo aparece "Entrar na chamada".
- **D-? · Perdida em 45 s**, decidida pelo fato (o navegador de quem liga, ou o aviso de sala vazia/quem ligou saiu do LiveKit — o que vier primeiro); sem relógio no banco.
- **D-? · Particular acaba quando um sai; grupo acaba quando o último sai**; recusar no grupo não derruba; todos recusando → "recusada".
- **D-? · O tablet do setor toca** (o tablet participa do chat pela regra de setembro). O Modo TV não toca. ↩️ revisa a nota do chat de setembro só no ponto "o chat fica fora do /tablet" — o chat continua fora; **as chamadas** entram.
- **D-? · Até 16 quadros de vídeo por página e até 50 pessoas na chamada**; a 51ª recebe "A chamada está cheia (até 50 pessoas)".
- **D-? · Atender uma chamada nova encerra a atual** (como no WhatsApp), com o aviso na janela "recebendo".
- **D-? · "Economia de dados"** = só áudio (a própria câmera desliga e o vídeo dos outros para de vir); liga sozinha com a rede fraca por 6 s, com aviso; volta pelo botão.
- **D-? · Toque sintetizado no navegador** em vez de arquivo de som (zero bytes; só existe quando toca).

## Requisitos (`PLT - Requisitos`)

- **RF-? · Chamadas de voz e vídeo no chat** — particular e grupo; tocar, atender (com vídeo ou só voz), recusar, cancelar, perdida, entrar depois; microfone, câmera, trocar câmera, onde ouvir, compartilhar tela (computador), economia de dados, minimizar e navegar; histórico por cursor (a junção mostra). SESSAO-63.

## Memória de aprendizado

- **E-? (Testes e Validação ao Vivo)** · O navegador da mesa usa a **câmera e o microfone de verdade** do computador do dono: um `getUserMedia` de teste ligou os dois por um instante. **Correção:** a vitrine troca `getUserMedia`/`getDisplayMedia`/`enumerateDevices` por mídia falsa (quadro desenhado + tom) antes de qualquer coisa — e mede o "nada ficou ligado" contando as faixas falsas vivas.
- **E-? (Testes e Validação ao Vivo / Banco)** · No PGlite da bateria não há transação aberta entre comandos: `savepoint` falha. Use `set role` + `try/finally reset role`, como os blocos antigos.
- **E-? (Front Telas e React)** · **Atalho que entra numa chamada tem de fechar o que está tocando**: com a janela "chamada entrando" aberta, o "Entrar na chamada" do cabeçalho entrava mas a janela seguia tocando (o aviso "atendida" que volta é da mesma aba). **Correção:** todo caminho de entrar (cabeçalho, 📞 na particular) passa pelo mesmo "atender" quando há toque daquela chamada.
- **E-? (Front Telas e React)** · `vi.mock` não pegou o `import()` preguiçoso de um pedaço (React `lazy`) no Vitest: a tela de verdade rodou. **Correção:** o provedor aceita o componente por propriedade só para teste (como já aceita o serviço).
- **A-? (Testes e Validação ao Vivo)** · **Chamada de verdade sem conta nenhuma**: servidor LiveKit oficial em modo dev (`--dev`, chave pública `devkey/secret`) + vitrine com o banco/função falsos entre abas (BroadcastChannel + localStorage) + mídia falsa → 1:1, grupo, tela compartilhada e economia de dados provados com a mídia passando pelo servidor de verdade.
- **A-? (Banco e SQL)** · Bloco da bateria em **arquivo próprio** (`supabase/testes/blocos/`) chamado por uma linha: frentes paralelas não brigam no arquivo de 27 mil linhas.
- **A-? (Desempenho e Tempo Real)** · Evento novo no canal pessoal que já existe (`fn_chat_sinal(pessoa, 'chamada', …)`) em vez de canal novo: zero política, zero assinatura a mais.

## Esquema do banco (`Banco - Chat Tarefas Automacoes e Configuracoes`, bloco novo no fim)

**SESSAO-63 · `20261201140000_plt_chat_chamadas.sql` (só na branch — nada aplicado):** tabelas **`plt_chat_chamadas`** (id, conversa_id → conversas, iniciada_por → usuários, `video boolean`, `situacao` tocando/em_andamento/encerrada/perdida/recusada/cancelada, criada_em, atendida_em, encerrada_em; único parcial "uma viva por conversa"; índices `(conversa_id, id desc)` e `(iniciada_por)`; gatilho `fn_chat_chamada_guardar`) e **`plt_chat_chamada_participantes`** (PK chamada+usuário, `resposta` ligou/tocando/atendeu/recusou/perdeu, entrou_em, saiu_em; índice `(usuario_id, chamada_id desc)`; gatilho `fn_chat_chamada_participante_guardar`, que deixa a exclusão de cadastro sem história levar os vínculos). RLS ligada **sem política** (o navegador não lê as tabelas). Regras em `plt_privado`: `fn_chat_chamada_permitida(tipo)`, `fn_chat_chamada_sala(id)`, `fn_chat_chamada_pessoa(auth)`, `fn_chat_chamada_dentro(id)`, `fn_chat_chamada_avisar` (evento `chamada` no canal pessoal pelo `fn_chat_sinal`), `fn_chat_chamada_fechar`, `fn_chat_chamada_saida`, `fn_chat_chamada_resposta`. Portas **só da chave de serviço** (a função `chat-chamada`): `plt_fn_chat_chamada_iniciar(auth, conversa, video, aparelho)`, `_entrar(auth, chamada, aparelho)`, `_recusar(auth, chamada)`, `_encerrar(auth, chamada, motivo)`, `_aviso(sala, evento, identidade)`. Portas de leitura (logado, cursor 30/50): `plt_fn_chat_chamadas(conversa, antes_id, limite)`, `plt_fn_chat_minhas_chamadas(antes_id, limite)`. Trilha: `chat_chamada_iniciada|entrou|recusada|encerrada`. Total: +2 tabelas `plt_`, +0 políticas.

## Lei de desempenho (andamento)

- Abrir o chat e abrir uma conversa: **sem requisição nova** (os botões usam o que o cabeçalho já tem; as chamadas vivas chegam pelo canal pessoal). Ligar = 1 ida à função; atender = 1; recusar/encerrar = 1. Histórico só no clique (a junção).
- Pacote inicial +2,9 KB; o LiveKit (152 KB) só baixa quando toca ou liga.
- **Dívida nova (registrar):** no `/tablet` o provedor das chamadas abre o canal pessoal (o chat não está montado lá) — 1 assinatura de websocket a mais por tablet. Esperado e pequeno; registrar para a conta de canais do plano gratuito.

## Modelo de sistema (`Design - Meu Painel Chat Automacoes e Tech`)

- **Tela da chamada**: fundo `grafite-950` (vídeo aparece melhor), botões redondos de 56 px com legenda embaixo (44 px nos pequenos), sair em `danificado-forte`, "ligado" em `acao` (amarelo é ação: a economia ligada), "desligado" em branco com o ícone riscado. Quem fala: anel `acao`. Janelinha minimizada no alto à direita (longe do balão do chat e dos botões do rodapé), arrastável. Janela "recebendo" no alto, centralizada, `alertdialog`.
- Camadas: minimizada 52 · tela cheia 58 · recebendo 59 · avisos passageiros 60.

## Ordem das sessões / mapa do projeto

- `000 - ORDEM DAS SESSOES`: **63 · Chat 2.0 — Chamadas de voz e vídeo** — 🔨 na branch, esperando a validação do dono (noite de 01/12).
- `MOC - Meu Painel Chat e Automacoes` → últimas sessões: **63** · [[SESSAO-63 - Chat 2.0 - Chamadas de Voz e Video]] · [[handoff_2026_12_01_sessao63_chamadas_voz_video|handoff]] — 🔨 na branch.
- `MOC - Sessoes e Handoffs`: a linha da 63.

## 🔢 Números dados pela junção (SESSAO-66)

Na ordem em que aparecem acima:

- [[D-446 - Chamadas de voz e video pelo LiveKit, nada de midia na Supab|D-446]] ← D-? · Chamadas de voz e vídeo pelo LiveKit, nada de mídia na Supabase (P16 do guia, decidida pelo orquestrad…
- [[D-447 - Onde se liga|D-447]] ← D-? · Onde se liga: particular e grupo; Avisos gerais e canais de avisos não. Regra num lugar só (banco `fn_…
- [[D-448 - Uma chamada viva por conversa|D-448]] ← D-? · Uma chamada viva por conversa: quem liga num grupo com chamada viva entra nela; no grupo aparece "Entr…
- [[D-449 - Perdida em 45 s|D-449]] ← D-? · Perdida em 45 s, decidida pelo fato (o navegador de quem liga, ou o aviso de sala vazia/quem ligou sai…
- [[D-450 - Particular acaba quando um sai grupo acaba quando o ultimo s|D-450]] ← D-? · Particular acaba quando um sai; grupo acaba quando o último sai; recusar no grupo não derruba; todos r…
- [[D-451 - O tablet do setor toca|D-451]] ← D-? · O tablet do setor toca (o tablet participa do chat pela regra de setembro). O Modo TV não toca. ↩️ rev…
- [[D-452 - Ate 16 quadros de video por pagina e ate 50 pessoas na chama|D-452]] ← D-? · Até 16 quadros de vídeo por página e até 50 pessoas na chamada; a 51ª recebe "A chamada está cheia (at…
- [[D-453 - Atender uma chamada nova encerra a atual|D-453]] ← D-? · Atender uma chamada nova encerra a atual (como no WhatsApp), com o aviso na janela "recebendo".…
- [[D-454 - Economia de dados|D-454]] ← D-? · "Economia de dados" = só áudio (a própria câmera desliga e o vídeo dos outros para de vir); liga sozin…
- [[D-455 - Toque sintetizado no navegador|D-455]] ← D-? · Toque sintetizado no navegador em vez de arquivo de som (zero bytes; só existe quando toca).…
- RF-140 ← RF-? · Chamadas de voz e vídeo no chat — particular e grupo; tocar, atender (com vídeo ou só voz), recusar, …
- E-358 ← E-? (Testes e Validação ao Vivo) · O navegador da mesa usa a câmera e o microfone de verdade do computador d…
- E-359 ← E-? (Testes e Validação ao Vivo / Banco) · No PGlite da bateria não há transação aberta entre comandos: `sav…
- E-360 ← E-? (Front Telas e React) · Atalho que entra numa chamada tem de fechar o que está tocando: com a janela "ch…
- E-361 ← E-? (Front Telas e React) · `vi.mock` não pegou o `import()` preguiçoso de um pedaço (React `lazy`) no Vites…
- A-282 ← A-? (Testes e Validação ao Vivo) · Chamada de verdade sem conta nenhuma: servidor LiveKit oficial em modo de…
- A-283 ← A-? (Banco e SQL) · Bloco da bateria em arquivo próprio (`supabase/testes/blocos/`) chamado por uma linha: f…
- A-284 ← A-? (Desempenho e Tempo Real) · Evento novo no canal pessoal que já existe (`fn_chat_sinal(pessoa, 'chamada'…
