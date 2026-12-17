---
titulo: "SESSAO-84 — diário: a variável de data e o aviso do domingo"
tipo: execucao
data: 2026-12-17
atualizado: 2026-12-17
tags: [execucao, sessao, area/comercial]
---

# SESSAO-84 · diário (fila do Escritório, 17/12/2026, madrugada)

Demanda: [[SESSAO-84 - Variavel de Data nas Mensagens]] · handoff: [[handoff_2026_12_17_sessao84_variavel_de_data]].

## Leitura
CLAUDE.md, Regras de Ouro, o pedido (2x), o código vivo: `interleads-puro.ts`, `aviso-entrega-puro.ts`, `enviar-modelo.ts`, `aviso-entrega.ts`, `diaDaEntrega.ts`, as duas telas, `DispararModal`, `CartaoMensagem`; no banco: `fn_avisos_catalogo` (corpo vivo = 82b, 42 linhas), `fn_avisar_publico` (SESSAO-44), `fn_aviso_ligado`/`fn_aviso_filtrar` (D-202), `plt_avisos_entrega(_eventos)` e a projeção (o que não conhece só registra), `listas_disparo_eventos` e o tipo fechado `tipo_evento_disparo`. Número 84 conferido: só a 85 existe noutra mesa; nenhuma atualização depois de `20261214230000` em ramo nenhum.

## Task list (espelha as frentes)
1. ✅ Frente 1 — a opção "Data (a partir do dia do envio)" nas duas listas, antes de "Texto fixo"; "Qual dia" D a D+30 com o dia ao lado; nasce sem dia; "Escolha o dia."; a linha de ajuda; várias variáveis.
2. ✅ Frente 2 — "quarta-feira (16/12)" (o `dataPorExtenso` mudou de casa e é repassado), nunca "hoje/amanhã".
3. ✅ Frente 3 — a conta num lugar só (`_shared/data-envio-puro.ts`), `hojeNaFabrica` levado para lá; o relógio por parâmetro no disparo (`dispararPelaInterleads(..., agora)`) e na véspera (`rodadaDeAvisos({ agora })` → `mandarModelo({ agoraMs })`).
4. ✅ Frente 4 — as prévias (janela, cartão, "Iniciar Disparo", véspera); "D+1 do dia do envio" sem ninguém aguardando/encerrada; a linha da meia-noite (ritmo real = máx(intervalo, 60 s)); o "amanhã" da véspera no fuso de Natal.
5. ✅ Frente 5 — o aviso `mensagem_domingo`; as portas só do servidor; o "já avisou" no histórico com índice único; depois do envio, falha só registra; a linha do domingo no "Iniciar Disparo".

## Decisões técnicas
- **Formato gravado:** `{ fonte: 'data_envio', dias: n }` (n inteiro 0..30). `lerModelo`/`lerModeloVespera` recusam fora disso; a véspera agora copia `dias` (armadilha 2).
- **`valoresDasVariaveis(..., agora)`**: 5º parâmetro, padrão `Date.now()`; `null` = "D+n do dia do envio". `DadosDoAviso.agora_ms` na véspera.
- **Histórico da lista:** reaproveitado o tipo `mensagem_definida` com `payload.etapa = 'aviso_domingo'` (armadilha 6: sem valor novo no tipo fechado). A linha do tempo mostra "Data de domingo: logística avisada".
- **Trava:** `insert … on conflict do nothing` contra índice único parcial; a fila e o "Enviar" juntos esperam um pelo outro. O "já avisou" nunca é lido do sino.
- **A porta recebe os domingos** (calculados no servidor com a mesma conta da tela) e confere de novo: só domingo, só depois do dia do envio.
- **Uma mensagem com dois domingos** (ex.: D+1 e D+8 no sábado): um aviso só, com as duas datas; cada domingo trava sozinho.
- **Véspera:** chave = o dia de envio (`dados->>'dia_envio'`), só `modo = 'producao'`.
- **Nenhum `card_id`** no aviso (não suja a história de card nenhum).
- **Tela:** a hora lida uma vez ao abrir; no `DispararModal` (sempre montado) a prévia e os avisos estão em componentes de dentro que só montam aberto (A-331).

## Arquivos
- novo `supabase/functions/_shared/data-envio-puro.ts`; mudados `interleads-puro.ts`, `aviso-entrega-puro.ts`, `enviar-modelo.ts`, `aviso-entrega.ts`; `src/rotas/diaDaEntrega.ts` (repasse).
- telas: `MensagemAtendimentoModal.tsx`, `CartaoMensagem.tsx`, `DispararModal.tsx`, `ListasDisparoDetalhe.tsx`, `AuditoriaModal.tsx`, `ConfigMensagensEntrega.tsx`; `src/notificacoes/api.ts` (o toque → `/fabrica/rotas/programacao`).
- banco `supabase/migrations/20261217100000_plt_84_aviso_domingo.sql`; bateria `supabase/testes/blocos/sessao-84-aviso-domingo.mjs` (registrado no fim de `testar-migrations.mjs`).
- testes `src/comercial/lib/disparo/dataEnvio.test.ts` (27); `variaveisDoPedido.test.ts` (a lista de opções com a nova).

## Comandos e resultados
- `npm run lint` ✅ · `npm run build` ✅ (o aviso dos pedaços > 500 kB já existia) · `npm test` ✅ 197 arquivos, 1669 testes (1 falhava pela opção nova na lista; atualizado).
- `npm run test:banco` — ver o handoff (§4).
- Tela no navegador (servidor de teste na porta 5284, banco real, login de teste): as duas telas, nada salvo.

## Erros e como foram resolvidos
- Roteiro de troca com `\d` e crases dentro de heredoc não achou o trecho → refeito com a ferramenta de edição (E-436).
- Um `cd /tmp` antes de um teste (E-74 de novo) → `npx --prefix … --root …` (E-436).
