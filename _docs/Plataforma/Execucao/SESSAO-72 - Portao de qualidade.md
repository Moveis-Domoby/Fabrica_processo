---
titulo: "SESSAO-72 — o portão de qualidade (chamadas: correções e recursos)"
tipo: execucao
data: 2026-12-04
atualizado: 2026-12-17
tags: [execucao, sessao-72, chat, portao, area/chat]
---

# 🚦 SESSAO-72 — o portão de qualidade

> Vale o portão da [[SESSAO-68 - Portao de qualidade|SESSAO-68]] (itens 1–9) + os itens fixos 10 e 11 da [[SESSAO-69 - Portao de qualidade|SESSAO-69]] + as chamadas de verdade pedidas pela demanda. Registros: `C:\Users\wccau\.escritorio\frentes\domoby\tmp-s72\portao-r3\` (rodada 3: o portão inteiro refeito depois do último ajuste; a junção com a main é da rodada 2, e a main não mudou desde então; fora do repositório). Prints: `C:\Users\wccau\.escritorio\telas\domoby\sessao-72-chat-chamadas-recursos\`.

## 72b · a junção com a 85, as permissões e o modo espião (17/12)

Registros: `C:\Users\wccau\.escritorio\frentes\domoby\tmp-72b-*.log` (fora do repositório). Prints: `C:\Users\wccau\.escritorio\telas\domoby\sessao-72b-ligacoes-recursos\` (01–05 e 07–09; o Espaço com a permissão pendente ficou só no teste automático).

| # | Item | Resultado |
|---|---|---|
| 1 | `tsc -b` + `npm run lint` | ✅ 0 erro |
| 2 | `npm run build` | ✅ JS inicial **248,8 KB** (17 arquivos; a 85 mediu 248,7; teto 250) — a ponte do chat assinável é o único acréscimo no pacote inicial |
| 3 | `npm test` 2× | ✅ **205 arquivos · 1.782** verdes, duas vezes; os testes da 85 (`sala`, `captura`, `janelaFantasma`) sem nenhuma mudança |
| 4 | `npm run test:banco` 3× | ⚠️ 1ª: **3.786 ✔ / 0 ✘** (TUDO VERDE · PERMISSÕES VERDES 207 / matriz 6.499 · ESPIÃO VERDE 109 · ESCRITA VERDE 38); 2ª e 3ª: **3.431 ✔ / 1 ✘** — o único ✘ é o tempo da lista "sem programação" da SESSAO-79 no banco de teste (teto 300 ms: 299,8 na 1ª, 346,9 na 2ª, 300,1 na 3ª), que esta frente não toca (a atualização daqui só cria duas funções das chamadas); a bateria para nele, então as provas de permissões e do espião rodaram de novo à parte: **PERMISSÕES VERDES 207 / ESPIÃO VERDE 109 / ESCRITA VERDE 38** · todo o bloco da 72 verde nas três · bloco da 72 com `chat.gravar`, espião, "sem auth.uid()" e a permissão de administrar grupos; moderar ×100: 0,15 / 0,18 ms, a porta inteira 2,1 ms |
| 5 | Varredura de permissão · `storage.objects` | ✅ 0 linhas · sem erro |
| 6 | O chat da chamada (Frente 2) | ✅ teste: o relógio, quem fala, reação, mão e rede não redesenham a conversa (sem o `memo`: 6 desenhos); **vitrine com o LiveKit local, processador 4×: 40 textos de 79 letras, 0 perdas**, com a Bia reagindo e ligando/desligando o microfone (289 ações); celular 390: 10 textos, 0 perdas |
| 7 | Frente 3 (os 4 casos) | ✅ testes: silenciado (pelo servidor e pelo recado, com a pergunta aberta) + permitir/fone → mudo; Espaço e Ctrl+D com a pergunta aberta → "Esperando você permitir o microfone", soltou + permitiu → mudo; "Você está no mudo" só com o microfone (bloqueado → o aviso dos aparelhos); tirado → as faixas paradas e a reprise (até com o banco dizendo "tocando") não abre a janela (sem a correção, abre). Vitrine: silenciar, "silenciar todos" com a pergunta aberta + Permitir → mudo; tirar |
| 8 | Frente 4 (Mac) | ✅ testes com teclas de Mac simuladas (⌘+D/⌘+E, Control+Option+H com "˙", Option+Espaço não fala), a lista do "?" no Mac e no Windows, a tela: "by system" × desistiu; vitrine `?so=mac&nav=chrome&tela=sistema`: o aviso dos Ajustes do Sistema, ⌘+D, Control+Option+H e a lista. **O Mac de verdade: só no teste do dono** |
| 9 | Os da 72 na junção | ✅ os 18 testes da tela inteira (o "+" das reações, o Espaço, fixar, duas apresentações) e a vitrine (chamada, chat, reação, mão, silenciar, tirar, atalhos). ⏭️ a gravação de 3 min e os rabiscos em duas telas não foram refeitos na vitrine (código igual ao da rodada 2) |
| 10 | Console | ✅ sem erro nem aviso na vitrine |
| 11 | Cofre | ✅ `verificar.mjs` zero erro (21 avisos, os da main) |

## A 72 (04–06/12)

| # | Item | Como | Resultado | Prova |
|---|---|---|---|---|
| 1 | Código | `npm run lint` + `tsc -b` | ✅ 0 erro, 0 aviso | `1-lint.log`, `2-build.log` |
| 2 | Montagem e peso | `npm run build` + soma exata dos arquivos iniciais (base × ramo, o mesmo `.env.local`) | ✅ **JS inicial 239,3 KB** (base 239,3) — **+29 bytes** comprimidos (A-302); junção de teste com a main (a 70 e a 71 dentro): **239,4 KB**. Pedaços: tela da chamada 155,2 → **169,7 KB** (os recursos todos); motor 3,33 → 3,48; gravador 4,48 → 4,90; janela Gravar 2,92 → 2,95; **novo** chat da chamada 1,65; balão 0,24 → 1,19 (a porta do painel de emojis); emojis e conversa iguais. Nada de vitrine, chave de teste ou servidor local no `dist/`; nenhuma biblioteca nova | `2-build.log`, `juncao2-build.log` |
| 3 | Testes | `npm test` 2× | ✅ **174 arquivos · 1.332** verdes, duas vezes | `3-testes-1/2.log` |
| 4 | Banco | `npm run test:banco` 2× | ✅ **2.979 ✔ / 0 ✘ — TUDO VERDE** nas duas; a migration roda 2× no bloco; EXPLAIN ×100: as consultas de moderar 0,11 e 0,12 ms (índice), a porta inteira 1,0 a 1,5 ms. Junção de teste com a main: **3.075 ✔ / 0 ✘** | `4-banco-1/2.log`, `juncao2-banco.log` |
| 5 | Caminhos no navegador | vitrine `vitrine-s72` (montagem de produção) + **LiveKit 1.13.11 local** + duas abas com câmera e microfone falsos + o Drive falso | ✅ ver abaixo (rodadas 3, 2 e 1); **0 erro** de console | prints r3-01 a r3-03, r2-01 a r2-10 e 01–33 |
| 6 | Acessibilidade | teclado nos caminhos; rótulos | ✅ todos os botões com nome; interruptores com `aria-pressed`; painéis com `aria-expanded`/`aria-controls`; os atalhos de teclado; foco visível (o mesmo botão de antes) | testes + navegador |
| 7 | Segurança | bloco do banco (papel e alvos), busca de segredo no diff, `npm audit --omit=dev` | ✅ moderar: membro, de fora, fora da chamada e particular recusados; criador não sai; token do LiveKit só da sala, 60 s; recados da sala conferidos na chegada; nenhum segredo; 1 alta **antiga** (`react-router`, nenhuma dependência mudou) | bloco `sessao-72-recursos.mjs`, `funcaoServidor.test.ts`, `recursos.test.ts` |
| 8 | Peso no banco | — | ✅ nada novo guardado; uma linha de trilha por ação de moderação | — |
| 9 | Cofre | `verificar.mjs --gerar` + `verificar.mjs` | ✅ zero erro (13 avisos antigos) | — |
| 10 | Varredura de permissão | o bloco da 69 + o desta sessão | ✅ **0 linhas** | `4-banco-*.log` |
| 11 | `storage.objects` como `authenticated` | o bloco da 69 | ✅ sem erro | `4-banco-*.log` |

## Rodada 3 · o Espaço com o microfone ligado (revisão r2, 06/12)

Montagem de produção, LiveKit local, duas abas. "Segurar" = o aperto, 14 repetições da tecla e soltar, como um teclado de verdade.

| Caminho | Resultado | Print |
|---|---|---|
| Entrar (microfone ligado, foco no "Sair"), segurar Espaço e soltar; depois um toque curto | ✅ continua na chamada; microfone ligado | r3-01 |
| Minimizar, voltar, ligar o microfone com Ctrl+D (foco no "Sair"), segurar Espaço | ✅ continua na chamada; microfone ligado | — |
| Clicar em **Tela** com o mouse, segurar Espaço | ✅ a apresentação continua | r3-02 |
| Ligar para alguém e segurar Espaço desde antes de conectar | ✅ a ligação continua | — |
| No mudo, clicar no microfone e segurar Espaço | ✅ mudo → fala → mudo | — |
| Pelo **Tab**: Espaço na Mão e no Sair; **Enter** no Sair, sem Tab | ✅ apertam | — |
| Espaço digitado na busca de emojis | ✅ entra no texto; o microfone não muda | — |
| Celular deitado (812×375) com a caneta ligada | ✅ barra em uma linha (40 px); tela compartilhada 368×206 | r3-03 |

Console: 0 erro, 0 aviso. Ao sair: 0 faixa viva.

## Rodada 2 · os caminhos que a revisão r1 achou quebrados (06/12)

> ⚠️ O portão da rodada 1 dizia verde com o "+" das reações derrubando a chamada: o botão não estava nos caminhos. Estes itens agora fazem parte dos caminhos da chamada, no navegador (montagem de produção, LiveKit 1.13.11 local, **três** pessoas) e em `TelaChamada.test.tsx` (no código da rodada 1, 10 dos 11 testes falham).

| Caminho | Resultado | Prints |
|---|---|---|
| **"+" das reações** (aba com chat, aba sem chat e celular pelo "Mais"): abrir, buscar "foguete" digitando por 4 s, escolher | ✅ a busca não perdeu o foco; o emoji chegou na outra ponta com o nome; a chamada seguiu nas três abas | r2-01, r2-08 |
| **Barra de reações:** Tab até o 😮 e esperar 2,5 s; clicar em Reagir com ela aberta; Esc | ✅ foco no 😮; fechou (e não reabriu); o foco voltou ao Reagir | — |
| **Espaço**, logo depois de clicar no microfone | ✅ mudo → fala → mudo | — |
| **Espaço, caso A:** segurando, o administrador silencia pelo servidor, solta | ✅ ligado → mudo → **mudo** | — |
| **Espaço, caso B:** segurando, minimiza, solta | ✅ ligado → **mudo** → mudo; 5 toques muito rápidos → mudo | — |
| **Fixar pelo quadro** com o mouse e com toque de verdade (390×844) | ✅ dentro do quadro, visível, recebe o clique; fixa e desafixa | r2-02 a r2-04 |
| **Duas apresentações**, parando pela barra, pelo quadradinho e pelo navegador | ✅ nas três: a segunda começa no quadradinho, sem rabiscos liberados nem para quem assiste (a chamada em espera usa o mesmo aviso de "a tela saiu") | r2-05, r2-06 |
| **A barra do palco** em 1280×720, 1920×1080, 1366×768, 768×1024, 375×812 e 812×375 | ✅ nunca sobre a imagem; a tela inteira visível, sem rolar; rabisco a 2% do alto caiu no mesmo ponto nas duas telas (19,8%/1,6% a 80,1%/32,2%) e sumiu | r2-07, r2-09 |
| **"Silenciar todos"** com alguém já no mudo | ✅ o aviso foi só a quem estava com o microfone ligado | — |
| **Gravação de 3 min em WebM** (o que vai ao ar) | ✅ **94,2% enviado antes de parar**; mono; 3:02,04 para 182 s de relógio; sem erro ao decodificar | r2-10 |
| De novo: chat (o espaço digitado não mexe no microfone), mão, Ctrl+D, Ctrl+E, "?", zoom 100%, tela cheia, tirar da chamada, 0 faixa viva ao sair | ✅ | — |

Console: **0 erro** em todas as abas. Avisos: só os do próprio navegador quando o telefone toca numa aba em que ninguém tocou ainda (ele segura o som e a vibração; a janela aparece — é assim desde a primeira versão das chamadas).

## 5 · As chamadas de verdade (rodada 1: duas abas, servidor local)
- **Retorno da voz:** em cada aba, os únicos elementos de som têm a faixa "remote audio" (1 por pessoa do outro lado); o microfone local nunca toca. Teste automático: `retornoDaVoz.test.tsx`. Pedido do microfone com cancelamento de eco/ruído/ganho: `sala.test.ts`.
- **Compartilhar tela:** o navegador recebeu `CaptureController` com "não mudar o foco", `selfBrowserSurface: exclude`; quem apresenta fica na grade com o quadradinho "Você está apresentando" (print 02); quem assiste vê a tela ajustada (palco 1334×473, caixa 840×473, **sem rolagem**) — também em 375×812, 812×375, 768×1024, 1366×768, 1920×1080 (prints 03, 15–19).
- **Reações:** 👏 subiu na outra aba com o nome; 9 cliques seguidos → só 5 chegaram e "Devagar" apareceu (prints 04).
- **Mão:** ordem 1º Bia, 2º Você; aviso e som; "Abaixar todas as mãos" (admin) zerou nas duas abas; Bia (não administra) sem botões de moderar (prints 05, 06).
- **Silenciar e tirar (admin, API do LiveKit local):** o microfone da Bia desligou de verdade e ela viu o aviso; "Tirar da chamada" com confirmação → a aba dela saiu da chamada com "Um administrador do grupo tirou você da chamada. Você continua na conversa." (prints 07, 11, 12).
- **Atalhos:** Espaço segurado ligou o microfone e soltar desligou; Ctrl+D, Ctrl+E e "?" funcionaram (print 08).
- **Chat da chamada:** a mensagem enviada no painel apareceu na conversa do grupo na tela do chat, com a chamada minimizada (prints 09, 10).
- **Rabiscos:** a Bia (1366×768) desenhou de (25%, 25%) a (75%, 60%); na tela de quem apresenta (1920×1080, canvas 1395×784) o traço caiu em (24,9%, 24,7%)–(75,1%, 60,2%); no dela (840×473) (24,8%, 24,9%)–(75,0%, 60,0%); 6,5 s depois o canvas estava vazio (prints 13, 14).
- **"Você está no mudo":** com o microfone desligado e falando (`?volume=alto`), o aviso apareceu e sumiu ao ligar (print 23).
- **Gravação:** a prova de 3 min está na rodada 2 (WebM). Câmera ligada no meio de uma gravação de voz → o aviso (print 22); com a câmera da Bia ligada, "Gravar" gravou **vídeo** 1280×720 numa chamada de voz.
- **Tamanhos e temas:** 375, 768, 1280, 1920 em claro e grafite — grade, menu Mais, pessoas e chat; nenhuma rolagem lateral (prints 30–33). ⚠️ o tema grafite da vitrine não pinta o painel do chat (a vitrine não aplica o tema do perfil; o app aplica).
- **Ao sair:** 0 faixas de mídia vivas na aba de quem saiu.

## Não foi possível ver aqui
- O LiveKit da nuvem e o Google Drive de verdade (o roteiro de duas pessoas está no handoff).
- O Chrome de verdade deixando de pular para a tela escolhida (aqui a captura é falsa: só se prova que o pedido foi feito).
- Os testes de tela não foram refeitos na junção (na rodada 1, 4 arquivos que carregam a fonte das bandeiras falharam só lá, porque a pasta temporária usa as dependências por atalho); na mesa passam, 2×.
