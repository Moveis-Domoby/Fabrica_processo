---
titulo: "SESSAO-60 — pacote do cofre (para a junção colar)"
tipo: execucao
data: 2026-12-01
atualizado: 2026-12-01
tags: [execucao, sessao-60, chat, pacote-do-cofre, area/chat]
---

# 📦 SESSAO-60 — pacote do cofre

> Regra da noite de 01/12 (guia comum §1.5): as frentes não escrevem nas notas compartilhadas. Tudo o que iria para elas está aqui, **sem número** (`D-?`, `E-?`, `A-?`, `RF-?`) — a junção (SESSAO-66) numera e cola. Diário: [[SESSAO-60]] · handoff: [[handoff_2026_12_01_sessao60_chat2_fundacao]].

## 1. Decisões de produto (todas ⏳ provisórias — o dono valida)

Cada uma vira uma nota em `Plataforma/Decisoes/` (copiar o frontmatter de uma vizinha, `status: provisoria`, área chat).

- **D-? · Páginas do chat: 30 mensagens e 15 conversas** (P1) — ↩️ revisa [[D-067 - Chat por websocket leitura so por pagina 10 mensagens 5|D-67]] (10 e 5). As fixadas vêm junto, na 1ª página, fora das 15. Motivo: com 10 a tela do computador não enche e pede outra página na hora. Teto no banco: 50 mensagens / 30 conversas. Desfazer: trocar os números em `src/chat/api.ts` e o padrão das portas.
- **D-? · Fixar até 5 conversas, na ordem de fixação** (P3). A 6ª avisa "Você já tem 5 conversas fixadas. Desafixe uma para fixar esta." Fixada não arquiva (arquivar desafixa).
- **D-? · Fixar até 3 mensagens por conversa** (P4). Quem fixa: na particular os dois; no grupo quem administra; nos Avisos gerais quem publica. Fica numa função só (`fn_chat_pode_fixar_mensagem`) que a frente de grupos troca.
- **D-? · Reações: 1 por pessoa por mensagem** (P5): tocar de novo tira; outra troca. 6 rápidas (👍 ❤️ 😂 😮 😢 🙏); o "+" do seletor só aparece quando a frente de emojis ligar. Não se reage a mensagem apagada nem do sistema.
- **D-? · Presença só "online agora"** (P14), sem "visto por último". Entra com a aba à vista; sai 30 s depois de a aba ficar escondida.
- **D-? · Confirmação de leitura sempre ligada** (P15): ✓ enviada, ✓✓ (azul de informação) lida por todos; "Dados da mensagem" (só nas minhas) mostra quem leu e quem falta — pelo ponteiro de cada um, sem uma linha por leitura. Contas de tablet e pessoas inativas não contam.
- **D-? · "Digitando…" só com a conversa aberta.** O aviso aparece no cabeçalho e na linha da conversa aberta; as conversas fechadas da lista **não** mostram. Motivo: ouvir todas custaria um canal por conversa e dobraria as mensagens do websocket do plano gratuito. Se o dono quiser na lista inteira, vira estudo de custo.
- **D-? · Os gestos pessoais do chat não vão para a trilha de atividade** (reagir, favoritar, fixar, arquivar, silenciar, marcar como não lida, ler) — a mesma escolha de setembro para "abrir particular": mostrariam a admins quem conversa com quem. Continuam na trilha: aviso publicado, grupo criado/renomeado, gente posta/tirada. ↩️ toca [[D-040 - Auditoria total toda atividade de usuario gera log persistido|D-40]] — o dono decide.
- **D-? · Na tela, a conversa em grupo se chama "grupo"** (era "canal"); "Canais" ficam para os canais de avisos (filtros Grupos × Canais). No banco o tipo segue `canal`; as mensagens de erro do banco que dizem "canal" ficam para a frente de grupos.
- **D-? · Avisos gerais não se arquivam.** Silenciar pode (a regra "canal obrigatório: no máximo 8 h" é da frente de grupos, P11).
- **D-? · @todos:** por ora, quem administra o grupo ou publica nos avisos (a regra P12 — mais de 10 pessoas, só admins — é da frente de grupos, que troca `fn_chat_pode_mencionar_todos`).
- **D-? · Encaminhar:** até 5 conversas de uma vez; texto, anexo, áudio e figurinha (enquete, chamada, sistema não); as menções não viajam; marca "Encaminhada"; o mesmo gesto repetido não duplica.
- **D-? · Busca de mensagens:** sem diferença de acento e por começo de palavra ("mensagem" acha "mensagens"); apagada não aparece; 20 por página.
- **D-? · Rascunho por conversa guardado no aparelho** (por pessoa).
- **D-? · "Ir até a mensagem" traz até 300 mensagens de uma vez;** mais que isso, a tela pede para usar a busca.

## 2. Requisitos (RF-?)

- RF-? Lista: fixar (≤5, ordem), arquivar (pasta no fim; volta sozinha com mensagem nova, salvo silenciada), silenciar (8 h / 1 semana / sempre), marcar como não lida, filtros (Todas, Não lidas, Menções, Grupos, Canais, Particulares), busca pelo nome; menu por ⋮, botão direito ou segurar.
- RF-? Prévia por tipo num lugar só; "digitando…"/"gravando áudio…"; bolinha de online nas particulares.
- RF-? Conversa: responder (deslizar ou menu; citação no compositor com ✕; tocar na citação rola até a original), reagir, encaminhar, favoritar (+ tela "Mensagens favoritas" em `/inicio/chat/favoritas`), fixar mensagem (faixa no topo), dados da mensagem, ✓/✓✓, formatação estilo WhatsApp e links, separador de data, divisória "N mensagens não lidas", botão ↓ com contador, rascunho, busca na conversa, "Não enviada — tocar para reenviar", teclado (Enter, Shift+Enter, ↑ edita a última, Esc).
- RF-? Envio idempotente (o mesmo id do aparelho = uma mensagem).

## 3. Esquema do banco (para a nota [[Banco - Chat Tarefas Automacoes e Configuracoes]] — bloco novo no fim)

- `plt_chat_mensagens`: + `dados jsonb` (validado por tipo), `resposta_a bigint → plt_chat_mensagens` (índice parcial), `encaminhada boolean not null default false`, `cliente_id uuid` (único por autor, parcial). Tipos: texto, aniversario, mencao, **sistema, anexo, audio, figurinha, enquete, chamada**. Gatilhos: `plt_chat_mensagens_validar` (novo), `_imutavel` e `_transmitir` (recriados). Índice `plt_chat_mensagens_busca_idx` (GIN parcial, português sem acento).
- `plt_chat_participantes`: + `fixada_em`, `arquivada_ate` (id da última na hora de arquivar), `silenciada_ate`, `marcada_nao_lida`. Leitura pela API **por coluna** (as preferências ficam fora).
- Novas: `plt_chat_reacoes` (PK mensagem+pessoa, índice pessoa), `plt_chat_favoritas` (PK pessoa+mensagem, índice mensagem), `plt_chat_fixadas` (PK mensagem, índices conversa+hora e quem fixou). RLS ligada, nenhum grant: só pelas portas.
- Portas novas: `plt_fn_chat_enviar_v2`, `_encaminhar`, `_reagir`, `_reacoes`, `_favoritar`, `_favoritas`, `_fixar_mensagem`, `_preferir`, `_conversas_v2`, `_mensagens_v2`, `_leitores`, `_buscar`. Recriadas (mesma forma): `plt_fn_chat_enviar`, `plt_fn_chat_marcar_lida`, `plt_fn_abertura`.
- Internas (`plt_privado`): `fn_chat_inserir` (a única que grava mensagem), `fn_chat_validar_dados` + `fn_chat_validar_<tipo>`, `fn_chat_previa_dados`, `fn_chat_mensagem_json`, `fn_chat_min_lida`, `fn_chat_avisar_min_lida`, `fn_chat_sinal_conversa`, `fn_chat_pode_mencionar_todos`, `fn_chat_pode_fixar_mensagem`, `fn_chat_sem_acento`, `fn_chat_consulta_busca`, `fn_chat_pode_transmitir`.
- Websocket: tópicos `plt-chat-u:{pessoa}`, `plt-chat-c:{conversa}` (só o banco escreve), **`plt-chat-e:{conversa}`** (efêmeros — o participante escreve) e **`plt-chat-online`** (presença). Políticas `plt_chat_transmitir` (insert) e `plt_chat_online_ouvir` (select).

## 4. Memória de aprendizado

- **E-? (Git Shell e Windows)** · `git worktree remove --force` numa cópia com uma **junção** para o `node_modules` de outra pasta **apaga o conteúdo do alvo** (seguiu a junção). Correção: desfazer a junção antes (`(Get-Item <junção>).Delete()` ou `rmdir` sem `/s`) e só então remover a cópia; se aconteceu, `npm ci`.
- **E-? (Git Shell e Windows)** · Dois `cd` no começo da sessão (E-74, 6ª e 7ª vez), um deles num comando de teste rápido em `/tmp`. Correção: nem para arquivo de rascunho — caminho absoluto sempre.
- **E-? (Publicação/medição)** · Medir o pacote inicial numa cópia **sem `.env.local`** dá um número falso e menor (151,9 × 233,2 KB): `src/lib/supabase.ts` lança erro sem as variáveis e a montagem joga fora o cliente do banco. Correção: arquivo de ambiente com valores falsos só para medir.
- **E-? (Front Telas e React)** · `.toque-seguro` põe `position: relative` e **anula** o `absolute` de um botão (o ⋮ da lista virou um vão de 44 px). Correção: em botão posicionado, tamanho próprio de 44 px (`size-11`), sem `toque-seguro`.
- **E-? (Banco e SQL)** · Validação com `jsonb_typeof(x->'chave') <> 'string'` **passa calada** quando a chave falta (nulo no `if`). Correção: `coalesce(jsonb_typeof(...), '') <> 'string'`.
- **E-? (Desempenho e Tempo Real)** · O Realtime confere a escrita do navegador **na entrada do canal**, sem olhar o evento: política de insert por nome de evento não segura nada. Correção: tópico separado para o que o navegador pode escrever (`plt-chat-e:`), o dos dados fica só do banco.
- **A-? (Banco e SQL)** · "Volta sozinha quando chega mensagem" sem escrita no envio: guardar o id da última mensagem na hora do gesto (`arquivada_ate`) e comparar na leitura.
- **A-? (Testes e Validação)** · Vitrine com raiz numa subpasta: o Tailwind 4 só olha a raiz do Vite — `@source '../src'` num CSS da vitrine; e `server.fs.allow` com o caminho absoluto da mesa (as fontes do `node_modules`).
- **A-? (Front Telas e React)** · O que só aparece quando o usuário abre (o painel do balão) vira pedaço sob demanda: o pacote inicial caiu 4,4 KB mesmo com o chat 2.0 inteiro.
- **E-? (Migrations)** · **Número de migration repetido com a main** (revisão r1): a frente usou o começo da faixa (`20261201100000`) sem conferir a main, e a troca de peças (SESSAO-59, em paralelo) já tinha ligado essa versão. Correção: renumerar dentro da faixa (`…100500`) e, antes de gravar a 1ª migration, `git fetch` + conferir as versões da faixa na main.
- **E-? (Desempenho)** · A lista e a abertura gastam quase tudo contando as não lidas, e a contagem lia a mensagem (o autor) — medir lado a lado com a de hoje achou. Correção: o índice (conversa, id) com `INCLUDE (autor_id)`; contar o resto (menções) só onde faz falta.
- **A-? (Testes)** · `supabase/testes/bancada-chat.mjs`: esquema + migrations + volume ×100 em 12 s, com a versão de hoje e a nova lado a lado (mediana de 31) — para comparar versões sem rodar a bateria inteira.
- **E-? (Git Shell e Windows)** · `String.replace(a, b)` com `$$` no texto novo (SQL com `do $$`) vira `$` — usar `replace(a, () => b)` ou `split/join`.
- **E-? (Migrations)** · E-81 de novo: o bloco do chat de setembro na bateria reexecuta a migration 38 inteira; o bloco da 60 reaplica as suas primeiro (e a porta de mensagens vigente) antes de provar.

## 5. Lei de desempenho (dívidas para a última parte de [[PLT - Lei de Desempenho - Dividas e Andamento 4]])

- Dívida ?: **busca geral** (sem tela nesta frente — a fundação só usa a busca dentro da conversa) com um termo presente em quase todas as mensagens ordena todos os achados: PGlite 0,17–0,3 s com 36 mil. Fica para a frente que ligar a tela da busca geral. Saída se pesar: limitar aos últimos N meses ou a um teto de achados.
- Nota de segurança (baixa): no "digitando…" e na presença, quem transmite diz o próprio id e nome (o Realtime não carimba quem enviou) — um participante pode fingir ser outro no "digitando…"; a conta do tablet entra na presença. A junção pode filtrar o tablet e conferir o id contra os participantes.
- ~~Dívida: a contagem das não lidas da lista~~ → resolvida na revisão r1 (índice com o autor incluído): lista 32 → 18,5 ms, abertura 33 → 21 ms no mesmo volume. Se um dia crescer muito: contador guardado por gatilho.

## 6. Modelo de sistema (para [[Design - Meu Painel Chat Automacoes e Tech]])

Lista 2.0 (pílulas `acao`/borda; ⋮ por linha, botão direito, segurar 450 ms; fixada com alfinete; silenciada com sino cortado e contador cinza; não lida marcada = bolinha vermelha; menção = "@" azul; online = bolinha verde `perfeito-forte`; pasta "Arquivadas" no fim); Conversa 2.0 (faixa das fixadas; divisória "N não lidas" em `info-fundo`; ✓/✓✓ com o ✓✓ em `info-borda` sobre a bolha escura; chips de reação; "Encaminhada"; citação com borda `acao`; ↓ flutuante com contador `info-forte`); menu de ações próprio (caixinha no computador, folha de baixo no celular). O registro `porTipo` e os encaixes do compositor: ver o handoff.

## 7. Ordem das sessões (linhas para [[000 - ORDEM DAS SESSOES]])

| 59º | (troca de peças entre pedidos — outro pedido da noite) | — |
| 60º 🌙 | [[SESSAO-60 - Chat 2.0 - Fundacao Lista e Mensagens]] | 📦 entregue no ramo (01/12, fila, noite do Chat 2.0) — nada publicado por ordem do dono · [[handoff_2026_12_01_sessao60_chat2_fundacao\|handoff]] · [[SESSAO-60\|diário]] |
| 61º 🌙 | Chat 2.0 · arquivos, prints e áudio | nasce da 60 |
| 62º 🌙 | Chat 2.0 · emojis e figurinhas | nasce da 60 |
| 63º 🌙 | Chat 2.0 · chamadas de voz e vídeo | nasce da main |
| 64º 🌙 | Chat 2.0 · gravação das chamadas | nasce da 63 |
| 65º 🌙 | Chat 2.0 · grupos, canais e enquetes | nasce da 60 |
| 66º 🌙 | Chat 2.0 · junção e notificações | junta tudo |
| 67º 🌙 | Chat 2.0 · auditoria final | depois da junção |

## 8. Mapa do projeto

O benchmark mora em `Plataforma/Inspiracao/` ([[Chat 2.0 - Benchmark de Mercado (01-12-2026)]]) — ligar no [[MOC - Meu Painel Chat e Automacoes]].

## 🔢 Números dados pela junção (SESSAO-66)

Na ordem em que aparecem acima:

- [[D-411 - Paginas do chat 30 mensagens e 15 conversas|D-411]] ← D-? · Páginas do chat: 30 mensagens e 15 conversas (P1) — ↩️ revisa [[D-067 - Chat por websocket leitura so …
- [[D-412 - Fixar ate 5 conversas, na ordem de fixacao|D-412]] ← D-? · Fixar até 5 conversas, na ordem de fixação (P3). A 6ª avisa "Você já tem 5 conversas fixadas. Desafixe…
- [[D-413 - Fixar ate 3 mensagens por conversa|D-413]] ← D-? · Fixar até 3 mensagens por conversa (P4). Quem fixa: na particular os dois; no grupo quem administra; n…
- [[D-414 - Reacoes 1 por pessoa por mensagem|D-414]] ← D-? · Reações: 1 por pessoa por mensagem (P5): tocar de novo tira; outra troca. 6 rápidas (👍 ❤️ 😂 😮 😢 🙏); o …
- [[D-415 - Presenca so online agora|D-415]] ← D-? · Presença só "online agora" (P14), sem "visto por último". Entra com a aba à vista; sai 30 s depois de …
- [[D-416 - Confirmacao de leitura sempre ligada|D-416]] ← D-? · Confirmação de leitura sempre ligada (P15): ✓ enviada, ✓✓ (azul de informação) lida por todos; "Dados …
- [[D-417 - Digitando so com a conversa aberta|D-417]] ← D-? · "Digitando…" só com a conversa aberta. O aviso aparece no cabeçalho e na linha da conversa aberta; as …
- [[D-418 - Os gestos pessoais do chat nao vao para a trilha de atividad|D-418]] ← D-? · Os gestos pessoais do chat não vão para a trilha de atividade (reagir, favoritar, fixar, arquivar, sil…
- [[D-419 - Na tela, a conversa em grupo se chama grupo|D-419]] ← D-? · Na tela, a conversa em grupo se chama "grupo" (era "canal"); "Canais" ficam para os canais de avisos (…
- [[D-420 - Avisos gerais nao se arquivam|D-420]] ← D-? · Avisos gerais não se arquivam. Silenciar pode (a regra "canal obrigatório: no máximo 8 h" é da frente …
- [[D-421 - arroba todos|D-421]] ← D-? · @todos: por ora, quem administra o grupo ou publica nos avisos (a regra P12 — mais de 10 pessoas, só a…
- [[D-422 - Encaminhar|D-422]] ← D-? · Encaminhar: até 5 conversas de uma vez; texto, anexo, áudio e figurinha (enquete, chamada, sistema não…
- [[D-423 - Busca de mensagens|D-423]] ← D-? · Busca de mensagens: sem diferença de acento e por começo de palavra ("mensagem" acha "mensagens"); apa…
- [[D-424 - Rascunho por conversa guardado no aparelho|D-424]] ← D-? · Rascunho por conversa guardado no aparelho (por pessoa).…
- [[D-425 - Ir ate a mensagem traz ate 300 mensagens de uma vez|D-425]] ← D-? · "Ir até a mensagem" traz até 300 mensagens de uma vez; mais que isso, a tela pede para usar a busca.…
- RF-136 ← RF-? Lista: fixar (≤5, ordem), arquivar (pasta no fim; volta sozinha com mensagem nova, salvo silenciada), s…
- RF-137 ← RF-? Prévia por tipo num lugar só; "digitando…"/"gravando áudio…"; bolinha de online nas particulares.…
- RF-138 ← RF-? Conversa: responder (deslizar ou menu; citação no compositor com ✕; tocar na citação rola até a origina…
- RF-139 ← RF-? Envio idempotente (o mesmo id do aparelho = uma mensagem).…
- E-335 ← E-? (Git Shell e Windows) · `git worktree remove --force` numa cópia com uma junção para o `node_modules` de…
- E-336 ← E-? (Git Shell e Windows) · Dois `cd` no começo da sessão (E-74, 6ª e 7ª vez), um deles num comando de teste…
- E-337 ← E-? (Publicação/medição) · Medir o pacote inicial numa cópia sem `.env.local` dá um número falso e menor (15…
- E-338 ← E-? (Front Telas e React) · `.toque-seguro` põe `position: relative` e anula o `absolute` de um botão (o ⋮ d…
- E-339 ← E-? (Banco e SQL) · Validação com `jsonb_typeof(x->'chave') <> 'string'` passa calada quando a chave falta (…
- E-340 ← E-? (Desempenho e Tempo Real) · O Realtime confere a escrita do navegador na entrada do canal, sem olhar o e…
- A-271 ← A-? (Banco e SQL) · "Volta sozinha quando chega mensagem" sem escrita no envio: guardar o id da última mensa…
- A-272 ← A-? (Testes e Validação) · Vitrine com raiz numa subpasta: o Tailwind 4 só olha a raiz do Vite — `@source '.…
- A-273 ← A-? (Front Telas e React) · O que só aparece quando o usuário abre (o painel do balão) vira pedaço sob deman…
- E-341 ← E-? (Migrations) · Número de migration repetido com a main (revisão r1): a frente usou o começo da faixa (`2…
- E-342 ← E-? (Desempenho) · A lista e a abertura gastam quase tudo contando as não lidas, e a contagem lia a mensagem…
- A-274 ← A-? (Testes) · `supabase/testes/bancada-chat.mjs`: esquema + migrations + volume ×100 em 12 s, com a versão …
- E-343 ← E-? (Git Shell e Windows) · `String.replace(a, b)` com `$$` no texto novo (SQL com `do $$`) vira `$` — usar …
- E-344 ← E-? (Migrations) · E-81 de novo: o bloco do chat de setembro na bateria reexecuta a migration 38 inteira; o …
