---
titulo: "SESSAO-69 — o portão de qualidade (correções do primeiro teste do dono)"
tipo: execucao
data: 2026-12-03
atualizado: 2026-12-03
tags: [execucao, sessao-69, chat, portao, area/chat]
---

# 🚦 SESSAO-69 — o portão de qualidade

> Regra do dono (02/12 04:04): *"Só depois de rodar path gate e esses tipos de testes, com TUDO validado sobe, mas só se não tiver nenhum erro, nenhum peso e nada desse tipo."* Qualquer item vermelho, intermitente ou sem prova = **não passa**. Vale o portão da [[SESSAO-68 - Portao de qualidade|SESSAO-68]] (itens 1–9) + os novos 10–13.

## Resultado: 🟢 PORTÃO VERDE — pronto para publicar

Commit medido: `291042b` (o último de código; depois dele só o cofre). Registros (fora do repositório): `C:\Users\wccau\.escritorio\tmp-s69\portao\` · prints: `C:\Users\wccau\.escritorio\telas\domoby\sessao-69-chat-correcoes-do-teste\`. A bateria inteira rodou em sequência, numa vez só, na mesma máquina, de 04:01 às 04:45 de 03/12.

| # | Item | Comando | Resultado | Prova |
|---|---|---|---|---|
| 1 | Código | `npm run lint` · `npx tsc -b` | ✅ 0 erro, 0 aviso · 0 erro | `1-lint.log`, `1-tsc.log` (vazio) |
| 2 | Montagem e peso | `npm run build` | ✅ **JS inicial 238,2 KB** (main 237,4; teto 240) | `2-build.log` |
| 3 | Testes | `npm test` ×2 | ✅ **167 arquivos · 1.261 testes** verdes nas duas | `3-test-r1.log`, `3-test-r2.log` |
| 4 | Banco | `npm run test:banco` ×2 | ✅ **2.857 ✔ · 0 ✘ · TUDO VERDE** nas duas; a atualização nova roda 2× (e mais 1× no banco irmão) | `4-banco-r1.log`, `4-banco-r2.log` |
| 5 | Navegador | vitrine `vite.vitrine69.config.ts` com a **casca de verdade** (`?casca=real`) | ✅ 375, 768 e 1280: **0 erro, 0 aviso** no console, **nenhuma requisição falhando**; caminhos da sessão + passeio de regressão (lista, conversa, dados do grupo, outra conversa, favoritas, Configurações → Chat) | prints 01–11 |
| 6 | Acessibilidade | `axe-core` (já instalado, só desenvolvimento) + teclado | ✅ **0 erro grave** (conversa com o telefone apagado, o painel dele, dados do grupo, criar grupo, Configurações → Chat); 1 aviso moderado antigo (ordem dos títulos nos dados do grupo). Teclado: setas no grupo de opções, espaço no interruptor/caixa, Esc no painel do telefone (testes `Controles.test.tsx`, `ChamadasDesligadas.test.tsx`) | abaixo |
| 7 | Segurança | busca de segredo no diff · `npm audit --omit=dev` · bateria | ✅ nada no diff; 1 alta **antiga** (`react-router`, a mesma da SESSAO-68 — pacotes não mudaram); a leitura do armário por quem não participa continua recusada (item 11) | abaixo |
| 8 | Peso no banco | — | ✅ só um `grant`: nenhuma tabela, coluna, porta ou linha nova | — |
| 9 | Cofre | `verificar.mjs --gerar` + `verificar.mjs` | ✅ zero erro (resumo no handoff) | o handoff |
| **10** | **Varredura das funções de regra** | bloco `sessao-69-permissoes.mjs` (a consulta do pedido §0) | ✅ **0 linhas** no banco principal **e** no banco irmão com o armário; e **prova que pega**: sem o `grant`, acha `fn_chat_figurinha_pode_ler` em `plt_figurinhas_ler` | `4-banco-r*.log` (seção SESSAO-69) |
| **11** | **Leitura de `storage.objects` como quem está logado** | o mesmo bloco, papel `authenticated` simulado | ✅ sem erro nos 4 armários privados (chat, anexos dos cards, sugestões, figurinhas), cada um só com o que a pessoa lê; sem o `grant`, o chat e os anexos dão "permission denied" (o incidente reproduzido) | idem |
| **12** | **Áudio decodificado, 10×** | `node scripts/teste-audio/gravacao-audio.mjs --vezes 10` | ✅ **80 gravações** (10 rodadas × 4 caminhos × microfone na hora e lento) — **todas** com som nos primeiros 300 ms (menor energia 0,277; limiar 0,02) e duração = tempo na tela (maior diferença **53 ms**; teto 150) | `12-audio-10x.log` |
| **13** | **Altura sem faixa e sem rolar** | medição na página | ✅ `scrollHeight === clientHeight` em **1920×1080 (1080/1080), 1366×768, 1280×720, 768×1024, 375×812** e sem rolagem lateral | prints `02-altura-*` |

## Detalhes

- **Pedaços (KB comprimidos, main → agora):** painel da conversa 30,3 → 31,0 (papel, telefone apagado, folga das bolinhas) · gravação 4,7 → 5,2 (o "preparando") · visualizador 3,0 → 3,2 (a mensagem de falha) · avatar 1,9 → 2,1 (foto do grupo que tenta de novo) · dados do grupo 7,6 → 7,3, tela de envio 2,7 → 2,6, Configurações → Chat 2,9 → 2,8 (os controles comuns). Nada das chamadas no pedaço do telefone apagado (teste confere).
- **Áudio — antes do conserto** (mesmo roteiro, código da main): com o microfone lento, os 4 caminhos saíram com os primeiros 300 ms mudos (energia 0,000) enquanto a tela já mostrava "gravando". Depois: "Preparando o microfone…" ~900 ms, o "gravando" 3–9 ms depois do `start()` do gravador.
- **Contraste do papel de parede:** texto direto sobre o papel ≥ 10,5:1 em claro, grafite, meia-noite e areia; nenhum texto passou a ficar abaixo de 4,5 por causa dele. Achado e corrigido: "Entrar" da chamada 1,2 → 12,3 nos escuros. Anterior, fora do escopo: texto suave nas pílulas do tema grafite 4,18 (dívida no handoff).
- **Rolagem a 375 com processador 4× mais lento:** p95 20,9 ms por quadro com e sem o papel (77/63 vs 68 quadros/s), nenhuma travada acima de 50 ms por causa dele.
- **O que não se viu de verdade:** o Opera GX do dono (o teste foi no Chrome — mesmo motor Chromium), Firefox, Safari e Edge para o nome do download (no Chromium saiu "Orçamento Guarda-roupa 6 portas (rev 2).pdf"; o nome vem do cabeçalho do armário, que todos respeitam), e um fone Bluetooth real (simulado: 900 ms de silêncio digital).

## Itens fixos daqui em diante (A-297)

Todo portão do chat — e toda publicação que mexer em regra ou função do banco — roda os itens **10 e 11** (estão na bateria, `npm run test:banco`) e o publicador roda a varredura no banco de produção **depois** de aplicar ([[handoff_2026_12_03_sessao69_chat_correcoes_do_teste|handoff §6]]).
