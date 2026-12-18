---
titulo: "SESSAO-86 — diário: o aviso urgente para quem remarca a entrega"
tipo: execucao
data: 2026-12-18
atualizado: 2026-12-18
tags: [execucao, sessao, area/logistica-rotas, area/meu-painel-chat, area/acesso-usuarios]
---

# 📓 SESSAO-86 — diário

Demanda: [[SESSAO-86 - Aviso Urgente para Quem Remarca a Entrega]] · handoff: [[handoff_2026_12_18_sessao86_aviso_urgente]] · fila do Escritório, 18/12/2026 (madrugada), sem o dono na conversa.

## Antes de codar

- **Base:** a 82d (limite pela média) está aprovada mas a publicação parou (estado `publicacao-parada`) e ela mexe na Programação (`AbaProgramar.tsx`, `src/rotas/api.ts`) — pelo pedido, **a frente nasceu dela** (avanço rápido do ramo dela, `456304d`). A 87 ainda não está na main: não foi trazida; ela usa `20261218100000` e mexe no `Layout.tsx` e no `notificacoes/api.ts` → as minhas atualizações são `20261218110000` e `20261218120000`, e as mudanças nesses dois arquivos são mínimas (uma linha de montagem e o tipo/as portas do aviso).
- **Numeração:** a 87 (no ramo dela) usou até D-673 / E-450 / A-350; a 72b, D-650 / E-443. Esta sessão: **D-680…D-694**, **E-460…E-462**, **A-360…A-361** (folga para não colidir).
- **Leitura viva:** `plt_fn_aviso_entrega_responder` só existe na `20261211100000` (a 80) — é o corpo vivo; `plt_fn_programar_entrega` vem da `20261211370000`; `fn_avisos_catalogo` da `20261217100000` (84, 43 tipos); `fn_aviso_publico_de` da `20261214200000` (82b); `fn_aviso_transmitir` da `20261014180000`; `fn_aviso_entrega_reprogramado` da 80. Montadas por cópia + trocas contadas (`.tmp86/montar.mjs`, fora do git).
- **Pessoas:** João Lucas `280ab52e-…` (já usado na 81) e Guilherme `ac679f3b-…` (o retrato da 74: Admin). Como o Guilherme é Admin e o Admin tem o "tudo", a permissão nasce **explícita**.

## Decisões técnicas

1. **A urgência fora do retorno do catálogo** ([[D-692 - A urgencia mora ao lado do catalogo de avisos e e copiada|D-692]], lição [[Memoria - Banco e SQL 2#A-360|A-360]]): uma coluna a mais em `fn_avisos_catalogo` muda o tipo de retorno e quebra todo `create or replace` antigo que a bateria reaplica (80, 82b, 84…). A urgência ficou em `plt_privado.fn_aviso_urgente(tipo)`; o aviso ganhou a coluna `urgente` (copiada no `before insert`).
2. **A leitura do sino virou porta** (`plt_fn_meus_avisos`): a leitura direta dos 20 mais novos perderia o urgente antigo. A porta faz a união (os N mais novos + todos os urgentes em aberto, até 50), cada ramo pelo seu índice — **a primeira versão leu todos os avisos da pessoa num CTE** (materializado duas vezes): p95 76 ms com 20 mil avisos; reescrita com os dois ramos direto na tabela, **p95 8,8 ms**.
3. **A trava é gatilho, calada** ([[D-694 - O aviso urgente nao se apaga pela tela e a trava pula|D-694]]): `return null` pula a linha urgente no update/delete — o "Marcar todas" do site de antes continua funcionando para os outros. Exceções: a marca `plt.aviso_urgente_porta` (só as duas portas ligam, `set_config(…, true)`), a linha do espião (a limpeza do teste) e a cascata (`pg_trigger_depth() > 1`, a pessoa apagada).
4. **"Preciso remarcar" sem coluna nova:** o aviso desse caso nasce na mesma transação do fato `tirado_da_rota` → `e.criado_em = n.criada_em`; o "remarcado" é o primeiro `reprogramado` **depois** do `tirado` (por id — no teste tudo roda numa transação só e o tempo empata).
5. **O "X" pelo banco:** a tela não pergunta o nível (o guarda reprova); `extra.pode_fechar` vem do banco e a porta confere `nivel = 'super_admin'`.
6. **Ao vivo:** o sino já ouvia o canal da pessoa — ganhou `aviso_lido` (o "Li"/"X" num aparelho tira dos outros) e `aviso_mudou` (a remarcação); o cartão lê o mesmo cache (`enabled: false`), como o card esquecido. Nenhuma requisição a mais, nenhum relógio.
7. **"Remarcar"** leva a `/fabrica/rotas/programacao?busca=<número>`; `escolhaInicial` aceita a busca e a aba acompanha a troca do endereço com a tela aberta. Quem só remarca vê o "Programar" só com o pedido do selo marcado (um por vez).
8. **Recolher** ([[D-693 - Recolher a pilha de avisos urgentes numa pilula que continua no canto|D-693]], lição [[Memoria - Front Telas e React 2#E-462|E-462]]): achado no teste — a pilha cobria o "Programar".

## Arquivos

- Banco: `supabase/migrations/20261218110000_plt_86_catalogo.sql` (gerado por `node scripts/permissoes/gerar.mjs`, com `ARQ_CATALOGO` trocado — o da 82b já está no ar), `supabase/migrations/20261218120000_plt_86_aviso_urgente.sql`; provas `supabase/testes/blocos/sessao-86-aviso-urgente.mjs` (na bateria depois da 82d) e o cenário da permissão em `supabase/testes/permissoes/cenarios.mjs`.
- Telas: `src/notificacoes/AvisosUrgentes.tsx` (+ teste), `SinoNotificacoes.tsx`, `api.ts`; `src/componentes/Layout.tsx` (monta o cartão); `src/rotas/AbaProgramar.tsx`, `filtrosProgramacao.ts`; `src/rotas/avisoEntrega/AvisosDaRota.tsx` (exporta `LinkConversa`); `src/permissoes/catalogo.ts`.
- Vitrine: `vite.vitrine86.config.ts`, `vitrine-s86/` (cópia do banco local da 80; semente com João, Guilherme, dono, um Admin comum e quatro clientes que responderam).

## Erros e como foram resolvidos

- **`$$` virou `$`** ao montar a atualização (`String.replace` por texto) → troca por função ([[Memoria - Banco e SQL 2#E-461|E-461]]).
- **Três `cd`** ([[Memoria - Git Shell e Windows 2#E-460|E-460]]): um para a pasta das migrations, um de volta, um antes do `tsc` — sem estrago (só a pasta de trabalho do app mudou), corrigido com caminho absoluto.
- **O bloco:** `permission denied` para `authenticated` na tabela (o banco de teste não dá os grants do Supabase) → grant dentro da transação do bloco, desfeito no fim; a prova do espião primeiro usou um card real (o guarda recusou "pendurar no real") → aviso sem card.
- **O "X" fora do canto:** `toque-seguro` põe `position: relative` e anulou o `absolute` → o botão foi para a linha do cabeçalho do cartão.
- **No celular a pilha cobria o sino** → começa logo abaixo da barra de cima (`top-12`).

- **Os números do bloco colidiam** com outro bloco da bateria (pedidos 986001…986020 já usados): na bateria inteira o pedido não ganhou cartão → os do bloco viraram 986601…986604.
- **A prova do espião** roda todas as atualizações duas vezes: na segunda, o catálogo da 82b (sem o código novo) rodou depois do ajuste do João e do Guilherme e recusou o código ("não existe no catálogo"). Em produção nenhum catálogo antigo roda de novo → a prova passou a rodar, na segunda passada, só o catálogo mais novo.
- **O pacote inicial passou do teto** (251,9 KB > 250): o cartão importava o link da conversa e puxava a tela da rota para a abertura → o cartão virou pedaço próprio (`AvisosUrgentesNaCasca` lê o cache do sino e só carrega o cartão quando há urgente) → 241,3 KB.

## Comandos e resultados

- `node supabase/testes/so-bloco.mjs sessao-86-aviso-urgente.mjs` → 54 ✔.
- `npm run test:banco` (máquina livre): a bateria principal deu **3497 ✔ e 1 ✘** — o ✘ é a medida antiga "a lista responde dentro do teto" da sessão 79 (358,8 ms, teto 300), a mesma que a 82d registrou também na main pura (392 ms); nada desta sessão toca essa lista. O bloco desta sessão todo verde na bateria (o sino com 20 mil avisos: p95 33,4 ms, teto 50). Como o `&&` para no primeiro ✘, as outras três rodaram à parte: **PERMISSÕES VERDES** (207 conferências, 6520 chamadas da matriz), **ESPIÃO VERDE** (109), **VARREDURA DE ESCRITA VERDE** (38).
- `npm run lint` verde · `npm run build` verde (JS inicial 241,3 KB) · `npm test` 202 arquivos / 1721 testes verdes (+2 do cartão na casca depois).
- Vitrine: `npx vite --config vite.vitrine86.config.ts --port 5186` → prints em `Handoffs/imagens/sessao86-*.png`.
