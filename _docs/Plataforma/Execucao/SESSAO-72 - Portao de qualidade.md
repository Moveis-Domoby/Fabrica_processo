---
titulo: "SESSAO-72 — o portão de qualidade (chamadas: correções e recursos)"
tipo: execucao
data: 2026-12-04
atualizado: 2026-12-05
tags: [execucao, sessao-72, chat, portao, area/chat]
---

# 🚦 SESSAO-72 — o portão de qualidade

> Vale o portão da [[SESSAO-68 - Portao de qualidade|SESSAO-68]] (itens 1–9) + os itens fixos 10 e 11 da [[SESSAO-69 - Portao de qualidade|SESSAO-69]] + as chamadas de verdade pedidas pela demanda. Registros: `C:\Users\wccau\.escritorio\frentes\domoby\tmp-s72\portao3\` (fora do repositório). Prints: `C:\Users\wccau\.escritorio\telas\domoby\sessao-72-chat-chamadas-recursos\`.

| # | Item | Como | Resultado | Prova |
|---|---|---|---|---|
| 1 | Código | `npm run lint` + `tsc -b` | ✅ 0 erro, 0 aviso | `1-lint.log`, `2-build.log` |
| 2 | Montagem e peso | `npm run build` + soma exata dos arquivos iniciais (base × ramo, o mesmo `.env.local`) | ✅ **JS inicial 239,3 KB** (base 239,3) — **+11 bytes** comprimidos (A-302); junção de teste com a main (a 70 dentro): **239,4 KB** (igual à da 71). Pedaços: tela da chamada 155,2 → **169,3 KB** (os recursos todos); motor 3,33 → 3,48; gravador 4,48 → 4,89; janela Gravar 2,92 → 2,95; **novo** chat da chamada 1,65; balão 0,24 → 1,22 (a porta do painel de emojis); emojis e conversa iguais. Nada de vitrine, chave de teste ou servidor local no `dist/`; nenhuma biblioteca nova | `2-build.log`, `juncao-build.log` |
| 3 | Testes | `npm test` 2× | ✅ **173 arquivos · 1.312** verdes, duas vezes | `3-testes-1/2.log` |
| 4 | Banco | `npm run test:banco` 2× | ✅ **2.979 ✔ / 0 ✘ — TUDO VERDE** nas duas; a migration roda 2× no bloco; EXPLAIN ×100: as consultas de moderar 0,11 e 0,12 ms (índice), a porta inteira ~2 ms | `4-banco-1/2.log` |
| 5 | Caminhos no navegador | vitrine `vitrine-s72` (montagem de produção) + **LiveKit 1.13.11 local** + duas abas com câmera e microfone falsos + o Drive falso | ✅ ver abaixo; **0 erro, 0 aviso** de console nas duas abas | prints 01–33 |
| 6 | Acessibilidade | teclado nos caminhos; rótulos | ✅ todos os botões com nome; interruptores com `aria-pressed`; painéis com `aria-expanded`/`aria-controls`; os atalhos de teclado; foco visível (o mesmo botão de antes) | testes + navegador |
| 7 | Segurança | bloco do banco (papel e alvos), busca de segredo no diff, `npm audit --omit=dev` | ✅ moderar: membro, de fora, fora da chamada e particular recusados; criador não sai; token do LiveKit só da sala, 60 s; recados da sala conferidos na chegada; nenhum segredo; 1 alta **antiga** (`react-router`, nenhuma dependência mudou) | bloco `sessao-72-recursos.mjs`, `funcaoServidor.test.ts`, `recursos.test.ts` |
| 8 | Peso no banco | — | ✅ nada novo guardado; uma linha de trilha por ação de moderação | — |
| 9 | Cofre | `verificar.mjs --gerar` + `verificar.mjs` | ✅ ver o handoff (resumo do verificador) | — |
| 10 | Varredura de permissão | o bloco da 69 + o desta sessão | ✅ **0 linhas** | `4-banco-*.log` |
| 11 | `storage.objects` como `authenticated` | o bloco da 69 | ✅ sem erro | `4-banco-*.log` |

## 5 · As chamadas de verdade (duas abas, servidor local)
- **Retorno da voz:** em cada aba, os únicos elementos de som têm a faixa "remote audio" (1 por pessoa do outro lado); o microfone local nunca toca. Teste automático: `retornoDaVoz.test.tsx`. Pedido do microfone com cancelamento de eco/ruído/ganho: `sala.test.ts`.
- **Compartilhar tela:** o navegador recebeu `CaptureController` com "não mudar o foco", `selfBrowserSurface: exclude`; quem apresenta fica na grade com o quadradinho "Você está apresentando" (print 02); quem assiste vê a tela ajustada (palco 1334×473, caixa 840×473, **sem rolagem**) — também em 375×812, 812×375, 768×1024, 1366×768, 1920×1080 (prints 03, 15–19).
- **Reações:** 👏 subiu na outra aba com o nome; 9 cliques seguidos → só 5 chegaram e "Devagar" apareceu (prints 04).
- **Mão:** ordem 1º Bia, 2º Você; aviso e som; "Abaixar todas as mãos" (admin) zerou nas duas abas; Bia (não administra) sem botões de moderar (prints 05, 06).
- **Silenciar e tirar (admin, API do LiveKit local):** o microfone da Bia desligou de verdade e ela viu o aviso; "Tirar da chamada" com confirmação → a aba dela saiu da chamada com "Um administrador do grupo tirou você da chamada. Você continua na conversa." (prints 07, 11, 12).
- **Atalhos:** Espaço segurado ligou o microfone e soltar desligou; Ctrl+D, Ctrl+E e "?" funcionaram (print 08).
- **Chat da chamada:** a mensagem enviada no painel apareceu na conversa do grupo na tela do chat, com a chamada minimizada (prints 09, 10).
- **Rabiscos:** a Bia (1366×768) desenhou de (25%, 25%) a (75%, 60%); na tela de quem apresenta (1920×1080, canvas 1395×784) o traço caiu em (24,9%, 24,7%)–(75,1%, 60,2%); no dela (840×473) (24,8%, 24,9%)–(75,0%, 60,0%); 6,5 s depois o canvas estava vazio (prints 13, 14).
- **"Você está no mudo":** com o microfone desligado e falando (`?volume=alto`), o aviso apareceu e sumiu ao ligar (print 23).
- **Gravação de 3 min:** "enviado" crescendo a cada 256 kB; **92% enviado antes de parar** (2,0 de 2,2 MB); 9 partes (8 durante); decodificado: 3:05,96, **mono**, sem erro; o relógio deu 186 s (começo sem corte) — detalhe no diário (print 21). Câmera ligada no meio de uma gravação de voz → o aviso (print 22); com a câmera da Bia ligada, "Gravar" gravou **vídeo** 1280×720 numa chamada de voz.
- **Tamanhos e temas:** 375, 768, 1280, 1920 em claro e grafite — grade, menu Mais, pessoas e chat; nenhuma rolagem lateral (prints 30–33). ⚠️ o tema grafite da vitrine não pinta o painel do chat (a vitrine não aplica o tema do perfil; o app aplica).
- **Ao sair:** 0 faixas de mídia vivas na aba de quem saiu.

## Não foi possível ver aqui
- O LiveKit da nuvem e o Google Drive de verdade (o roteiro de duas pessoas está no handoff).
- Os 4 arquivos de teste do chat que carregam a fonte das bandeiras falharam **só na junção de teste** (a pasta temporária usa as dependências por atalho e o servidor de teste recusa o arquivo de fora) — os mesmos passam na mesa, 2×.
