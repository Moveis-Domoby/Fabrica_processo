---
titulo: "SESSAO-60 — diário de execução (Chat 2.0 · fundação)"
tipo: execucao
data: 2026-12-01
atualizado: 2026-12-01
tags: [execucao, sessao-60, chat, area/chat]
---

# 📓 SESSAO-60 — Chat 2.0 · Fundação (diário)

Fila do Escritório, noite de 01/12/2026, branch `sessao-59-chat-base` (o nº 59 ficou com a troca de peças — no cofre esta é a **60**). Demanda: [[SESSAO-60 - Chat 2.0 - Fundacao Lista e Mensagens]] · handoff: [[handoff_2026_12_01_sessao60_chat2_fundacao]] · benchmark: [[Chat 2.0 - Benchmark de Mercado (01-12-2026)]] · pacote do cofre: [[SESSAO-60 - pacote do cofre]].

Regras da noite (guia comum): ninguém publica; banco só no PGlite; o cofre compartilhado só pela junção (66) — aqui só arquivos próprios; o dono não responde (dúvida de negócio → provisória conservadora).

## Linha do tempo

- **02:20** leitura: guia comum, pedido, camada 1, `src/chat/` inteiro, migrations `20260927180000` (38), `20261014180000` (menções/editar/apagar), `20261016020000` (RLS com `(select …)`), a abertura vigente `20261111050000`. ⚠️ dois `cd` no começo (E-74 de novo) — ver o pacote.
- **02:35** recado do orquestrador: a numeração mudou (59 → **60** no cofre). Nada do cofre tinha sido gravado ainda.
- **02:40–03:00** banco: 3 migrations (abaixo). `npm run test:banco` verde com as 3 por cima do esquema inteiro (rodada 1, antes das verificações novas).
- **03:00–03:20** bateria: bloco SESSAO-60 no fim do `testar-migrations.mjs` (~100 verificações). 3 falhas na 1ª rodada → corrigidas (abaixo). Rodada 2 e 3 **verdes**.
- **03:20–04:30** front: camada de dados, cache, desenho por tipo, compositor com encaixes, lista 2.0, conversa 2.0, favoritas, balão sob demanda. `tsc`, `lint`, `vitest` verdes.
- **04:30–05:10** vitrine (`vitrine-s60/`) e prints em 375/768/1280; 4 ajustes vistos na vitrine.

## Banco — o que mudou (faixa 20261201100000–109999)

| Migration | O quê |
|---|---|
| `20261201100500_plt_chat2_fundacao_esquema.sql` | `plt_chat_mensagens` + `dados jsonb`, `resposta_a` (FK, índice parcial), `encaminhada`, `cliente_id` (único por autor, parcial); tipos novos no check (`not valid` + `validate`); texto vazio só em anexo/áudio/figurinha/chamada; **validador por tipo** (despachante + 7 filhas; anexo/áudio/figurinha/enquete/chamada **recusam**) chamado por gatilho `before insert or update of dados` (security definer — E-14); `fn_chat_previa_dados`; preferências em `plt_chat_participantes` (`fixada_em`, `arquivada_ate`, `silenciada_ate`, `marcada_nao_lida`) com a leitura da API **por coluna** (as preferências ficam fora — E-50); tabelas `plt_chat_reacoes` (PK mensagem+pessoa), `plt_chat_favoritas` (PK pessoa+mensagem), `plt_chat_fixadas` (PK mensagem); busca: `fn_chat_sem_acento` + GIN parcial `plt_chat_mensagens_busca_idx` + `fn_chat_consulta_busca` (prefixo); maquinaria única `plt_privado.fn_chat_inserir` (idempotente; trata `unique_violation` de dois envios ao mesmo tempo); `fn_chat_mensagem_json`; `fn_chat_min_lida` / `fn_chat_avisar_min_lida` (✓✓); recriadas da vigente: `fn_chat_mensagem_imutavel` (+ citada/encaminhada/cliente_id imutáveis), `fn_chat_transmitir_mensagem` (+ dados, citada, cliente_id; sinal pessoal com `tipo`, `previa_dados`, `menciona` por destino; `mensagem_mudou` pessoal quando a última muda), `fn_chat_pode_ouvir` (+ `plt-chat-e:`); políticas `plt_chat_transmitir` (insert: broadcast só nos efêmeros, presença só `plt-chat-online`) e `plt_chat_online_ouvir`. |
| `20261201101000_plt_chat2_fundacao_portas.sql` | `plt_fn_chat_enviar_v2`; a antiga `plt_fn_chat_enviar` passa a chamar a nova (mesma forma); `plt_fn_chat_encaminhar`; `plt_fn_chat_reagir` / `plt_fn_chat_reacoes`; `plt_fn_chat_favoritar` / `plt_fn_chat_favoritas`; `plt_fn_chat_fixar_mensagem`; `plt_fn_chat_preferir`; `plt_fn_chat_marcar_lida` (recriada: desmarca a "não lida", avisa o ✓✓); `plt_fn_chat_conversas_v2`; `plt_fn_chat_mensagens_v2` (jsonb: mensagens + fixadas + min_lida + ponteiro; `p_ate_id`); `plt_fn_chat_leitores`; `plt_fn_chat_buscar`. Grants: só `authenticated`. |
| `20261201102000_plt_chat2_fundacao_abertura.sql` | `plt_fn_abertura` recriada da vigente (20261111050000) por roteiro, **uma troca** (a linha `conversas` → `plt_fn_chat_conversas_v2('todas', …, 15)`). md5 do corpo de origem no cabeçalho (`926de6a71bed21570d767ed84539996d`) — conferir com o banco vivo antes de aplicar (A-96). |

**Por que portas `_v2` em vez de mudar a forma das de hoje:** o bloco do chat de setembro na bateria reexecuta a migration 38 inteira (recria as portas antigas). Com a mesma porta ganhando argumentos, nasceria uma sobrecarga (A-12) e as chamadas sem argumento ficariam ambíguas; e o site de hoje continua chamando a porta antiga com 5 por página. Duas portas, cada uma com um contrato.

**Arquivar sem gravar no envio:** `arquivada_ate` guarda o id da última mensagem na hora de arquivar; arquivada efetiva = `arquivada_ate >= última` ou silenciada. Mensagem nova traz a conversa de volta sem nenhuma escrita no caminho quente.

**Efêmeros num tópico próprio (`plt-chat-e:{id}`):** o Realtime confere a escrita do navegador **na entrada do canal**, sem o nome do evento; se o participante pudesse escrever em `plt-chat-c:`, poderia forjar uma "mensagem". No tópico dos efêmeros, o pior forjável é um "digitando…".

## Bateria — falhas e correções

1. `SyntaxError: Identifier 'p1' has already been declared` — o bloco solto no módulo reusou um nome; renomeado.
2. "sistema sem a ação" passava: `jsonb_typeof(null) <> 'string'` dá nulo e o `if` não dispara → `coalesce(jsonb_typeof(...), '')`. (lição no pacote)
3. Favoritas: o planejador escolheu o índice da mensagem de trás para a frente (o volume tinha uma pessoa só) — a verificação passou a exigir "índice e sem varredura", não um índice específico.
4. Peso do GIN: 1,64× o texto logo depois da carga em lote (lista de pendências do GIN cheia) → depois de `reindex`, **0,20×**. A verificação mede o índice refeito.
5. Rodada final (`banco5.log`): ver o reporte. Numa rodada intermediária (`banco4.log`) falhou 1 verificação **antiga e sem relação** (SESSAO-33, o fluxo do n8n com a ponte da API nova); a rodada anterior e a seguinte passaram — instabilidade daquele bloco (registrado como pendência no handoff).

## Números (PGlite, volume ×100: 36.192 mensagens, 6.002 reações, 602 favoritas, 122 conversas da pessoa)

| Porta | mediana | pior |
|---|---|---|
| lista 2.0 (1ª página) | 40–69 ms | 72 ms |
| lista 2.0 com filtro + busca | 43–46 ms | 68 ms |
| página de 30 mensagens | 5 ms | 13 ms |
| página no meio (cursor) | 4 ms | 5 ms |
| favoritas (30) | 4–5 ms | 63 ms |
| busca geral, termo que está em **todas** as 36 mil | 204–308 ms | 370 ms |
| busca dentro da conversa | 20–28 ms | 32 ms |
| abertura do app inteira | 44–77 ms | 80 ms |

PGlite roda em WebAssembly (bem mais lento que o Postgres de produção); o que manda é o plano: a página anda pelo `plt_chat_mensagens_conversa_idx` (Index Only Scan, 33 buffers, 0,15 ms); a busca geral pelo GIN (Bitmap Index Scan, 18 ms para 1.320 achados); favoritas e reações pelas chaves. O pior caso (termo presente em todas as mensagens) ordena todos os achados — anotado como dívida no pacote.

**Peso:** mensagem 263 B/linha com todos os índices; reação 141 B/linha; o GIN 0,20× o texto. Estimativa 1 ano, 30 pessoas, ~200 mensagens/dia útil (≈ 50 mil/ano): **≈ 13 MB** de mensagens + ≈ 1,5 MB de reações (≈ 10 mil) + favoritas/fixadas desprezíveis. O banco está em ~232 MB de 500 MB.

**Pacote:** JS inicial **233,2 KB** (main, medido com `.env.local` falso — sem ele o cliente do banco some na montagem e a conta dá 151,9 KB, falsa) → **228,8 KB** (esta branch): **−4,4 KB**, porque o painel do balão virou pedaço sob demanda (`ConteudoDoBalao`). Pedaços: `PainelConversa` 20,2 KB gz (lista + conversa, compartilhado pelo balão e pela tela cheia), `ChatFavoritas` 1,65 KB, `Chat` 0,62 KB, `ConteudoDoBalao` 0,23 KB. A 1ª versão (balão no pacote inicial) dava 248,4 KB — corrigida.

**Rede (contada no teste `chat.integracao.test.tsx`):** abrir o app = 1 leitura do chat (a 1ª página, já dentro da abertura); balão fechado = canal da pessoa + presença; abrir uma conversa = 1 leitura (30) + o canal dela + o dos efêmeros; mensagem, reação, "lida" e "digitando" chegam pelo websocket sem reler; pílula = 1 leitura por clique; voltar para "Todas" não relê.

## Front — arquivos

`src/chat/`: `tipos.ts`, `api.ts` (portas v2, 15/30), `cache.ts` (fixadas no topo, silenciada, preferências), `cacheMensagens.ts` (local→gravada, reações com o eco, fixadas, ✓✓, trecho), `consultas.ts` (eventos da conversa no lugar), `ProvedorChat.tsx` (eventos pessoais novos + presença), `canais.ts` (+ `transmitir`, `topicoDosEfemeros`), `efemeros.ts`, `presenca.ts`, `mensagem/` (`porTipo.ts`, `corpos.tsx`, `Bolha.tsx`, `formatacao.tsx`, `formatacaoRegras.ts`, `previa.ts`), `compositor/` (`Compositor.tsx`, `contrato.ts`, `EncaixeEmoji.tsx`, `EncaixeAnexo.tsx`, `EncaixeAudio.tsx`, `rascunho.ts`), `conversa/` (`FaixaFixadas.tsx`, `BuscaNaConversa.tsx`), `componentes/` (`ListaConversas.tsx`, `PainelConversa.tsx`, `MenuDeAcoes.tsx`, `ModaisDaMensagem.tsx`, `acoesDaConversa.tsx`, `ConteudoDoBalao.tsx`), `BalaoChat.tsx` (painel por `lazy`). `src/paginas/ChatFavoritas.tsx` (rota `/inicio/chat/favoritas`), `Chat.tsx` (`?m=` vai até a mensagem). Textos: "canal" de conversa em grupo virou **grupo** na tela (os filtros Grupos × Canais).

Testes novos/reescritos: `chat.integracao.test.tsx` (4 casos: leituras e canais; reenvio com o mesmo id; reação e o eco; pílula), `cache2.test.ts` (7), `mensagem/formatacao.test.tsx` (7, inclui HTML do usuário e `javascript:`), `formato.test.ts` (+ dia da semana). Total do projeto: **936 verdes**.

## Vitrine

`vitrine-s60/` + `vite.vitrine.config.ts` (commitados de propósito: servem às frentes seguintes). `@/lib/supabase` → `vitrine-s60/supabaseFalso.ts` (estado na memória, websocket simulado, `?cena=vazia|erro|lento`, `window.vitrine.digitando()/gravando()/chega()/reacao()/falharProximo()`). Achados na vitrine e corrigidos: (1) a vitrine sem estilos — Tailwind 4 só olhava a pasta da vitrine → `vitrine-s60/estilos.css` com `@source '../src'`; (2) vão de 44 px sob cada linha da lista — `.toque-seguro` põe `position: relative` e anulava o `absolute` do ⋮; (3) cabeçalho dos botões quebrando em 22 rem → "Novo grupo" só ícone; (4) título da conversa espremido no celular → "Pessoas do grupo" vai para o ⋮ no celular e no balão.

## Incidente de ambiente (sem efeito no código)

Para medir o pacote da main criei uma cópia temporária (`git worktree add`) com uma **junção** para o `node_modules` da mesa. `git worktree remove --force` seguiu a junção e **apagou o conteúdo do `node_modules` da mesa**. `npm ci` reinstalou; testes, lint e montagem de novo verdes. Lição no pacote.

## Rodada 2 (revisão r1 — 01/12, madrugada)

- **Número repetido:** a main já tinha a `20261201100000_plt_troca_de_pecas.sql` (SESSAO-59, no ar). `git merge origin/main` (sem conflito de texto) e a 1ª da fundação virou **`20261201100500_plt_chat2_fundacao_esquema.sql`** (referências na bateria, no handoff, aqui e na demanda). Bateria com os dois blocos juntos: a troca de peças e o chat verdes (`banco7`, `banco8`).
- **Encaminhar para os Avisos gerais:** o laço do `plt_fn_chat_encaminhar` grava `chat_aviso_publicado` (sem o conteúdo, com `encaminhada: true`) quando a mensagem é nova e o destino é `avisos`. Verificação nova: uma linha só com o gesto repetido, sem o texto.
- **"Não enviada" escondido no celular:** ao marcar a bolha como "falhou", a conversa desce até o botão (`data-reenviar` + `scrollIntoView`, depois de dois quadros). Medido na vitrine em 375: botão 618–662 px numa área que vai até 662. Teste de integração confere a rolagem.
- **Tempo das portas:** `supabase/testes/bancada-chat.mjs` (12 s: esquema + migrations + volume ×100, `vacuum analyze` como o autovacuum de produção) mede hoje × 2.0 lado a lado. Achado: quase todo o tempo das duas listas é **contar as não lidas** (sem a contagem a lista cai para ~10 ms). Remédio: o índice `plt_chat_mensagens_conversa_idx` (a mesma chave de setembro) passa a incluir `autor_id` — a contagem lê só o índice; as menções (que precisam de `tipo`/`dados`) só se contam para a silenciada, o filtro "Menções" e as linhas da página; a outra pessoa da particular só é buscada para as linhas da página (ou com busca). Resultado (mediana de 31, duas vezes): **lista hoje 32–33 ms → nova 18,5–20,7 ms; abertura hoje 33 ms → nova 21–22 ms**. Com o índice novo valendo para as duas, a de hoje fica em ~10 ms e a nova pedindo 5 em ~12 ms (o resto é a página maior, P1).
- **Sem internet:** `src/chat/rede.ts` (eventos online/offline do navegador; nenhuma requisição) — faixa na lista e na conversa; com a consulta pausada pela falta de rede, "Sem internet: … aparecem quando a conexão voltar" em vez de "Carregando…" eterno; "Failed to fetch" e afins viram "Sem conexão com a internet. Confira a rede e tente de novo." (teste).
- **Prints da régua** (pasta da sala, `r2-*`): não enviada visível 375; segurar abre o menu 375; deslizar responde 375; conversa sem rede 375; lista sem rede 375; carregando 375; vazia 375; erro 375; nome comprido + conversa vazia 375; lista 768; 1 conversa 768; 50 conversas (4 páginas, fim da lista, sem rolagem lateral) 768; balão 768.
- **Gestos:** na vitrine, eventos de ponteiro do tipo **toque** (pointerType touch): segurar 450 ms abre o menu (com as reações); deslizar 75 px para a direita move a bolha e abre "Respondendo a…". O que só um aparelho de verdade confirma: a rolagem nativa competindo com o deslize, a vibração/realce do sistema ao segurar e o menu de texto do próprio celular.
- **Pacote:** main com a troca **233,2 KB** → branch **229,2 KB** (−4,0). Medição na cópia temporária, desta vez **desfazendo a junção antes** de apagar a cópia (a lição da rodada 1 funcionou: `node_modules` da mesa intacto).
- Testes: 134 arquivos, **948 verdes**; lint 0; tipos ok; montagem ok.
