---
titulo: "SESSAO-71 — o portão de qualidade (excluir grupo, a pasta do super admin, avisos de 5 s)"
tipo: execucao
data: 2026-12-03
atualizado: 2026-12-03
tags: [execucao, sessao-71, chat, portao, area/chat]
---

# 🚦 SESSAO-71 — o portão de qualidade

> Regra do dono (02/12 04:04): *"Só depois de rodar path gate e esses tipos de testes, com TUDO validado sobe, mas só se não tiver nenhum erro, nenhum peso e nada desse tipo."* Vale o portão da [[SESSAO-68 - Portao de qualidade|SESSAO-68]] (itens 1–9) + os itens fixos 10 e 11 da [[SESSAO-69 - Portao de qualidade|SESSAO-69]].

## Resultado: 🟢 PORTÃO VERDE — pronto para publicar

Registros (fora do repositório): `C:\Users\wccau\.escritorio\tmp-s71\portao\` · prints: `C:\Users\wccau\.escritorio\telas\domoby\sessao-71-chat-excluir-grupo-e-avisos\`.

| # | Item | Comando | Resultado | Prova |
|---|---|---|---|---|
| 1 | Código | `npx eslint .` · `npx tsc -b` | ✅ 0 erro, 0 aviso · 0 erro | `1-lint.log`, `1-tsc.log` (vazios) |
| 2 | Montagem e peso | `npm run build` | ✅ **JS inicial 239,3 KB** (base 238,2; teto do portão 240) | `2-build.log` |
| 3 | Testes | `npx vitest run --maxWorkers 3` ×2 | ✅ **169 arquivos · 1.272 testes** verdes nas duas (base: 167 · 1.261) | `3-test-r1.log`, `3-test-r2.log` |
| 4 | Banco | `npm run test:banco` ×2 | ✅ **2.950 ✔ · 0 ✘ · TUDO VERDE** nas duas; a atualização nova roda 2× (e no banco irmão com o armário); bloco da 71 com papel `authenticated` simulado | `4-banco-r1.log`, `4-banco-r2.log` |
| 5 | Navegador | vitrine `vite.vitrine71.config.ts` (`http://[::1]:5171`) | ✅ 375, 768, 1280 e 1920×1080, claro e grafite: **0 erro, 0 aviso** no console; criar → excluir como criador; membro sem o botão; excluído ao vivo com a conversa aberta; abrir o excluído; apagar da lista; os outros apagam → vazio; super admin vê a pasta e lê só para leitura (1 ida ao abrir); admin comum sem a pasta; aviso some em 5,0 s, pausado 8 s com o mouse e some no tempo que faltava | prints 01–14, 20–23 |
| 6 | Acessibilidade | `axe-core` (só desenvolvimento) | ✅ **0 erro grave** nas telas novas no claro (o que sobra é a barra da própria vitrine, 3,5:1); no grafite, o texto suave sobre o cinza dá 4,18 — a dívida **anterior** do tema (69); as duas coisas novas que caíam nela (a faixa da pasta e o selo "só leitura") passaram ao texto normal | abaixo |
| 7 | Segurança | bateria (papel simulado) · busca de segredo no diff · `npm audit --omit=dev` | ✅ ex-membro não lê nem age (13 portas + armário + canal ao vivo); não criador não exclui (nem promovido, nem admin da plataforma); só o super admin lê o vazio e não age nele; nenhum segredo; 1 alta **antiga** (`react-router`, pacotes não mudaram) | bloco `sessao-71-excluir-grupo.mjs` |
| 8 | Peso no banco | ×100 + conta | ✅ todas ≤ 50 ms (tabela abaixo); 2 colunas pequenas que nascem vazias; ~3 linhas de trilha por grupo excluído | `bancada.log` |
| 9 | Cofre | `verificar.mjs --gerar` + `verificar.mjs` | ✅ zero erro (resumo no handoff) | o handoff |
| 10 | Varredura das funções de regra | blocos 69 e 71 | ✅ **0 linhas** no banco principal e no irmão com o armário (a regra do armário recriada mantém o grant) | `4-banco-r*.log` |
| 11 | Leitura de `storage.objects` como `authenticated` | bloco 69 (banco irmão com todas as migrations, inclusive esta) | ✅ sem erro nos 4 armários | idem |

## ×100 — mediana / p90 (3.123 conversas, 6.347 participações, 96.600 mensagens; a pessoa é super admin)

Lista "Todas" 32,7/39,7 ms (A/B no mesmo banco com a porta de antes: 26,8/31,2 — a diferença são os 100 excluídos a mais na lista) · "Grupos" 27,7/34,0 · pasta "Grupos excluídos" 32,6/37,5 · página seguinte 33,4/38,7 · uma conversa só 4,3/5,3 · excluir 3,7/4,9 · apagar da lista 1,9/2,8 · ler o vazio 3,6/9,5 · dados do vazio 1,4/2,4 · mídia do vazio 1,6/2,3 · mensagens comuns 3,5/3,8 · enviar (com o gatilho novo) 3,1/5,9 · regra do armário 0,5–0,7/0,8–1,1 · dados do grupo 2,7/4,3. Na 1ª medição a pasta passou de 50 ms no p90 (lia a última mensagem dos 900 vazios antes de cortar a página) → consertado e medido de novo.

## Requisições

Excluir 1 · apagar 1 · abrir o excluído 0 · a pasta 1 por página de 7 · abrir um vazio 1 (contado na vitrine: `plt_fn_chat_vazia_mensagens` só) · dados do vazio 1 no clique · o aviso ao vivo troca o cache no lugar.

## Itens fixos

Os itens 10 e 11 continuam fixos ([[Memoria - Testes e Validacao ao Vivo#A-297|A-297]]); o publicador roda a varredura no banco de produção depois de aplicar.

## Rodada 2 (revisão r1)

Depois dos ajustes (fechar a conversa ao apagar da lista, os modais sem a faixa vazia, os textos), de novo e na mesma máquina — registros em `C:\Users\wccau\.escritorio\tmp-s71\portao-r2\`: lint 0 · tipos 0 · montagem 239,3 KB · testes ×2 **170 arquivos · 1.274** verdes · bateria ×2 **2.950 ✔ / 0 ✘, TUDO VERDE**. Navegador (vitrine, 1280 e 390): apagar com o grupo aberto volta para a lista (pelo aviso e pelo menu da linha), sem caixa de escrever nem "Conta excluída"; os dois modais sem faixa vazia; console 0 erro / 0 aviso. Junção de teste com a main (a 70 dentro): 239,4 KB e bateria 3.046 ✔ / 0 ✘, com "responder ao evento" recusado ao ex-membro.
