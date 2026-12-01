---
titulo: "SESSAO-65 — diário de execução (Chat 2.0 · grupos, canais de avisos e enquetes)"
tipo: execucao
data: 2026-12-01
atualizado: 2026-12-01
tags: [execucao, sessao-65, chat, area/chat]
---

# 📓 SESSAO-65 — Chat 2.0 · Grupos, canais de avisos e enquetes (diário)

Fila do Escritório, noite de 01/12/2026, branch `sessao-65-chat-grupos-e-canais` (nasce da fundação, `sessao-59-chat-base` = SESSAO-60). Demanda: [[SESSAO-65 - Chat 2.0 - Grupos Canais de Avisos e Enquetes]] · handoff: [[handoff_2026_12_01_sessao65_chat2_grupos_canais]] · pacote: [[SESSAO-65 - pacote do cofre]].

Regras da noite: ninguém publica; banco só no PGlite; o cofre compartilhado só pela junção (66); o dono não responde (dúvida → provisória conservadora).

## 1. Leitura

`CLAUDE.md`, Regras de Ouro, o guia comum da noite, reporte + reviews + publicação da fundação, o handoff da fundação, as migrations do chat de setembro (`20260927180000`), da conversa do card (`20261014180000`, só as partes do chat), as três da fundação (`20261201100500 · 101000 · 102000`) e o front do chat (`src/chat/**`). A nota do domínio no Banco não foi aberta inteira: os nomes saíram das migrations (E-36).

## 2. Decisões técnicas

- **"Grupo" na tela, `canal` no banco.** Trocar o código do tipo reescreveria todas as conversas de hoje e quebraria o site no ar. Ficou: tela e mensagens do banco dizem "grupo" / "canal de avisos"; o código interno segue `canal` / `avisos`.
- **Vários canais de avisos sem mexer em dado:** sai o índice único `plt_chat_conversas_avisos_uq`; `fn_chat_avisos_id()` passa a ser "o mais antigo" (os Avisos gerais de setembro). O padrão é sempre obrigatório e da empresa toda pela regra `fn_chat_obrigatorio` — não foi preciso marcar o Avisos gerais nos dados.
- **Colunas novas em `plt_chat_conversas`** (todas com padrão ou nulas): `descricao`, `foto_caminho`, `so_admins_enviam`, `so_admins_editam` (padrão sim), `visibilidade` (privado), `obrigatorio`, `publico_setores bigint[]` (nulo = empresa toda; array no lugar de tabela — D-47), `arquivada_em`.
- **Tabelas novas:** `plt_chat_config` (uma linha: quem cria grupos), `plt_chat_votos` (estado, como reações), `plt_chat_ciencias` (fato, só inserção, gatilho recusa mudar/apagar). RLS ligada e nenhum acesso direto: só pelas portas.
- **Mensagem de sistema sem frase pronta:** `fn_chat_sistema` grava `dados = {acao, alvos:[{id,nome}] (até 5), qtd, nome|ligado|valor|apagada}`; o texto é um marcador neutro ("Atualização do grupo") para as telas antigas. A frase sai de `src/chat/grupos/frasesSistema.ts`. O nome do alvo guardado é o do momento (fato histórico; evita um join por mensagem na página).
- **Regras recriadas a partir da vigente:** `fn_chat_pode_escrever` (+ arquivado, só admins enviam, escritor/administrador nos canais), `fn_chat_administra` (+ canais de avisos), `fn_chat_pode_mencionar_todos` (P12), `fn_chat_pode_fixar_mensagem` (P4: no grupo, quem edita os dados), `fn_chat_validar_texto` (+ `pedir_ciencia`), `fn_chat_validar_enquete` (a filha da frente), `fn_chat_entrar_nos_avisos` (todos os canais da empresa toda).
- **Canal obrigatório pelo gatilho**, não pela porta da fundação: `plt_chat_participantes_obrigatorio` (BEFORE UPDATE com WHEN — o "lida" de todo dia nem chama a função) recusa silenciar > 8 h, arquivar e sair (salvo o gatilho do público, com a marca de sessão `plt.chat_publico`).
- **Público pelo FATO:** gatilho em `plt_usuario_setores` (insert/delete) põe/tira dos canais por setor; o de `plt_usuarios` (insert) põe nos da empresa toda; o de `plt_usuarios` (ativo → falso) garante admin nos grupos em que a pessoa era a única.
- **Da fundação, a menor mudança possível (anotada):** `plt_fn_chat_enviar_v2` (+ pedir ciência; frases novas), `plt_fn_chat_mensagens_v2` (+ `enquete`, `ciencia`, `vistos` só nas mensagens que precisam), `plt_fn_chat_conversas_v2` (+ foto do grupo e 3 colunas no fim: `so_admins_enviam`, `conversa_arquivada`, `obrigatorio`) — por isso a 101000 da fundação ganhou `drop function if exists` antes do create (senão ela não roda de novo depois desta).
- **"Visto por N"** pelo ponteiro: os ponteiros do canal são lidos UMA vez, em ordem, e cada mensagem conta com `width_bucket` (busca binária). Medido: 71 → 50 ms na página do canal com 3.168 pessoas (×100).
- **Foto do grupo:** no balde privado `plt-chat` (o mesmo dos anexos; aqui só nasce se não existir), pasta `{conversa}/grupo/{uuid}.webp` (ou `.jpg` no navegador que não gera WebP). Política própria: grava quem pode editar os dados; lê quem participa e, no grupo aberto, qualquer pessoa ativa (aparece no Explorar). Links assinados em lote (uma chamada para as fotos que aparecem juntas).
- **Portas de setembro:** `plt_fn_chat_adicionar_membros` e `plt_fn_chat_remover_membro` recriadas com a mesma forma (+ mensagem de sistema, + regras). `plt_fn_chat_criar_canal` e `plt_fn_chat_renomear_canal` ficaram como estão (recriá-las mudava a contagem de mensagens que a bateria da fundação confere).
- **Front:** tudo novo em `src/chat/grupos/`; telas escondidas em pedaços sob demanda (`sobDemanda.tsx`); a enquete entra no `porTipo` com `Suspense` próprio (a conversa não pisca). O painel "Dados do grupo" abre com UMA leitura (os dados trazem a 1ª página dos membros). `ModalMembros` da fundação saiu (substituído pelo painel).

## 3. Erros e acertos

- **`sed` comeu a barra invertida** do `\.(webp|jpg)` (E-9 de novo) — corrigido com a ferramenta de arquivo; conferido com `grep`. Lição no pacote.
- **`text[] || 'nome'`** é lido como literal de vetor no PL/pgSQL (`malformed array literal`) — trocado por `array_append`.
- **A forma nova da lista quebrava a 2ª rodada da fundação** ("cannot change return type") — `drop function if exists` na 101000.
- **A bateria da fundação contava 42 mensagens** porque a criação de grupo pela porta de setembro passou a gravar a mensagem "criou" — a porta de setembro voltou a ser a de setembro.
- **Menção: a lista reabria depois de escolher** ("@Bruno Lima c…" casava de novo) e o Enter escolhia o resultado da busca anterior — achado na vitrine; corrigido (a menção já escolhida não reabre; Enter espera a busca da pausa curta).
- **Pacote do chat cresceu 10 KB** com os painéis no mesmo pedaço — movidos para pedaços sob demanda: +2,5 KB no pedaço do chat.

## 4. Arquivos

- Banco: `supabase/migrations/20261201130000_plt_chat2_grupos_esquema.sql`, `20261201131000_plt_chat2_grupos_portas.sql`, `20261201139000_plt_chat2_grupos_dados_existentes.sql` (⚠️ dados — autorização do dono); a linha do drop em `20261201101000_plt_chat2_fundacao_portas.sql`.
- Bateria: bloco "SESSAO-65" em `supabase/testes/testar-migrations.mjs`.
- Front: `src/chat/grupos/*` (api, tipos, foto, frases, cache, contexto, desenhos, enquete, modais, dados do grupo, membros, explorar, menções, encaixes, sob demanda, testes); ajustes em `Compositor.tsx`, `PainelConversa.tsx`, `ListaConversas.tsx`, `AvatarChat.tsx`, `acoesDaConversa.tsx`, `ConteudoDoBalao.tsx`, `consultas.ts`, `ProvedorChat.tsx`, `tipos.ts`, `porTipo.ts`, `previa.ts`, `formatacao.tsx`, `paginas/Chat.tsx`; `paginas/ConfigChat.tsx` + rota, menu, pré-carga e rótulos da trilha.
- Vitrine: `vitrine-s65/` + `vite.vitrine65.config.ts` (`npx vite --config vite.vitrine65.config.ts --port 5165`, `?papel=admin`).

## 5. Comandos e resultados

- `npm run test:banco`: **2.417 ✔, 0 ✘** (rodadas 3 e 4; a verificação antiga do n8n também passou desta vez).
- `npm run lint`: 0. `npm run build`: "JS inicial: 230.2 KB" (fundação 229,2 → +1,0 KB).
- `npm test`: com a máquina carregada (outras mesas rodando) a suíte inteira teve de 1 a 9 testes estourando o tempo — **cada vez em arquivos diferentes**, todos passam sozinhos; com `--maxWorkers=4`: 959/960 (o que falhou, do calendário das rotas, passa sozinho). Os do chat (46) passaram em todas as rodadas isoladas.

## 6. Números (×100, PGlite)

Membros 1ª página (grupo de 3.000) 14,9 ms · com busca 49,2 · cursor 11,5 · explorar (1.200 abertos) 5,1 · com busca 12,3 · página do canal da empresa (3.168 pessoas, ciência, visto, enquete) 50,4 · quem falta 23,8 · lista 30,5 · abertura 34,2. Peso: ciência 122 B/linha, voto 169 B/linha.
