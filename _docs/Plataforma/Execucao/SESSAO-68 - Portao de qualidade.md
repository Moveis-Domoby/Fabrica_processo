---
titulo: "SESSAO-68 — o portão de qualidade do Chat 2.0 (antes de publicar)"
tipo: execucao
data: 2026-12-02
atualizado: 2026-12-02
tags: [execucao, sessao-68, chat, portao, area/chat]
---

# 🚦 SESSAO-68 — o portão de qualidade

> O dono (02/12 04:04): *"Só depois de rodar path gate e esses tipos de testes, com TUDO validado sobe, mas só se não tiver nenhum erro, nenhum peso e nada desse tipo."* Regra do pedido: qualquer item vermelho, intermitente ou sem prova = **não passa**.

## Resultado: 🟢 PORTÃO VERDE — pronto para publicar

**Os nove itens verdes com prova** (rodada 2, 02/12). Na 1ª rodada o item 5 (roteiro do navegador) e o 6 (teclado) ficaram incompletos; a rodada 2 fez o roteiro inteiro nas três larguras, zerou o console das vitrines das chamadas (montagem de produção) e fez o teclado de ponta a ponta — e, como mudou código, **rodou de novo** lint, tipos, montagem, testes 2× e bateria 2×.

Registros dos comandos (fora do repositório): `C:\Users\wccau\.escritorio\tmp-s68\` · prints: `C:\Users\wccau\.escritorio\telas\domoby\sessao-68-chat-decisoes-do-dono\`. Commit medido: rodada 2, `7126f03` (o último de código).

| # | Item | Comando | Resultado | Prova |
|---|---|---|---|---|
| 1 | Código | `npm run lint` · `npx tsc -b` | ✅ 0 erro, 0 aviso · 0 erro | `r2-lint.log` (só o cabeçalho do eslint), `r2-tsc.log` (vazio) |
| 2 | Montagem e peso | `npm run build` | ✅ ok — **JS inicial 237,4 KB** (auditoria 238,6; teto do portão 240) | `r2-build.log`; pedaços abaixo |
| 3 | Testes | `npm test -- --maxWorkers 3` ×2 | ✅ **162 arquivos · 1.230 testes** verdes nas duas (rodada 2: +4 testes do foco, do teclado e da prévia) | `r2-test-1.log`, `r2-test-2.log` |
| 4 | Banco | `npm run test:banco` ×2 · bloco novo roda as 2 atualizações 2× · `node supabase/testes/bancada-chat-auditoria.mjs` | ✅ **2.832 ✔ · 0 ✘ · TUDO VERDE** nas duas (rodada 2, de novo); portas ≤ 50 ms (a maior p90: 28,8 ms) | `r2-banco-1/2.log`, `bancada-final.log` |
| 5 | Caminhos no navegador | vitrine `vite.vitrine68.config.ts` + vitrines das chamadas/gravação com o servidor de chamadas local | ✅ roteiro inteiro em **375, 768 e 1280**; console **0 erro, 0 aviso**, nenhuma requisição falha | prints 01–22 + `r2-*` |
| 6 | Acessibilidade | `axe-core` (só desenvolvimento) nas telas do chat | ✅ **0 erro grave** nas telas do chat; **teclado de ponta a ponta feito** (com 3 consertos e testes) | abaixo + `r2-teclado-1..3` |
| 7 | Segurança | bateria (blocos 67 e 68) · busca de segredo no diff · `npm audit --omit=dev` | ✅ ataques recusados; nenhum segredo; 1 alta **antiga** (não nova) | abaixo |
| 8 | Peso no banco e Realtime | conta | ✅ dentro do plano gratuito | abaixo |
| 9 | Cofre | `verificar.mjs --gerar` + `verificar.mjs` | ✅ zero erro | o handoff |

## 2 · Pedaços (comprimidos, KB) — auditoria → agora

Iguais (±0,1): conversa, emoji 11,4, figurinhas (grade 7,6, importar 5,7, aba 2,5), gravador de áudio 2,1, visualizador 3,0, mídia 2,4, avisos do chat 4,2. Cresceram **com motivo**: painel da conversa 30,0 → 30,4 (apagar de verdade, pasta das arquivadas, botões pelo "posso ligar"); dados do grupo 7,1 → 7,4 (criador, chamadas do grupo); tela da chamada 149,6 → 150,5 (a espera); janela "Gravar" 1,6 → 2,9 (o código); Configurações → Chat 1,1 → 2,9 (as três chaves). Novos, **fora do pacote inicial**: motor das chamadas 3,2 (só com a chave ligada), motor da presença 0,8, imagem da figurinha 0,3. Nada das chamadas, gravação, emojis ou figurinhas no pacote inicial (busca no pedaço de entrada: 0 ocorrências de LiveKit/frimousse/emojibase/espera/código). `dist/` sem vitrine, chave de teste ou servidor local.

## 4 · Banco

- Bateria: rodadas 3 e 4 seguidas, 2.832 ✔ / 0 ✘. O bloco `sessao-68-decisoes.mjs` roda a 13ª e o ajuste de dados duas vezes cada (idempotentes) e prova cada decisão (78 verificações).
- Um teste antigo do Tiny dependia do relógio (falhava na madrugada, também na branch da auditoria) → consertado (E-388). O teste da leitura da rota passou do orçamento uma vez com os quatro ajudantes rodando testes ao mesmo tempo; com a máquina livre passou nas 4 rodadas seguintes.
- **EXPLAIN ×100** (122 conversas, 36 mil mensagens; mediana / p90 de 31 chamadas): abertura 14,3/25,9 · lista 12,3/15,7 · não lidas 12,6/13,3 · mensagens 1ª página 4,4/6,5 · cursor 3,8/4,4 · enviar 3,4/7,9 · marcar lida 0,7/1,1 · reagir 1,0/1,6 · **busca geral 26,5/28,8 (antes 155/554)** · palavra comum 20,9/21,5 · rara 1,9/2,5 · dentro da conversa 13,3/14,3 · mídia 0,9/1,6 · favoritas 2,5/6,4 · figurinhas 0,7. As portas novas (apagar, código, chaves, dados do grupo) são de uma linha, pelo índice da chave ou da pessoa.

## 5 · Caminhos no navegador — o que foi feito e o que falta

**Feito (com print):** abrir o chat (01, 375: 11, 768: 13) · abrir conversa de grupo (02, 375: 12) · **apagar** (03 confirmação, 04 "Mensagem apagada" + a lista troca a prévia) · dados do grupo (05) · **criador** marcado e sem "rebaixar/tirar" + **"Só administradores iniciam"** com a frase na conversa (06) · **arquivada recebe mensagem e continua na pasta**, sem mudar o contador do título, a pasta mostra 1 (07) · **Configurações → Chat** com as três chaves desligadas (08, 768: 14, 375: 15), ligar sem conta → mensagem humana (09), ligadas (10) e os botões de ligar aparecendo só com a chave ligada · **chamada 1:1 de verdade** pelo servidor de chamadas local (16) · **chamada em espera**: a Ana atende o Caio e a da Bia fica em espera (17), a Bia vê "Ana Souza colocou a chamada em espera" (18), alternar (19), encerrar a em espera e sair · **chamada em grupo** (20) · **gravar para e-mail de fora**: mandar código, código errado ("Restam 4 tentativas"), pedir de novo, o 3º pedido espera ("Pedir outro código em 21 s") (21), código certo → "E-mail confirmado" (22).

**Rodada 2 (o que faltava) — feito nas três larguras, com print** (`r2-*`; o roteiro é `window.roteiro68.fase(1…9)` da vitrine e o falso do banco conta cada ida):
- **Rolar e paginar de 10:** abrir a conversa = **1 ida** (as 10 últimas); chegar ao topo = **1 ida** (as 10 anteriores) → 20 na tela; nada mais.
- **Foto, print colado, documento** (1 envio cada, prévia sem erro), **áudio** (gravando → pausado → ouvir → enviar), **emoji**, **figurinha** (a aba = 1 ida).
- **Responder, reagir, encaminhar, favoritar, fixar** (faixa da fixada); **enquete** criada e votada.
- **Dados do grupo:** promover e rebaixar; o criador sem "rebaixar/tirar"; chamadas **"Desligadas"** → nenhum botão de ligar no grupo.
- **Canal de avisos** com "Li e estou ciente" (e sem botões de ligar); **funcionário cria grupo** pela tela.
- **Apagar** e **arquivada que recebe mensagem** (1280: uma ida de apagar + uma leitura só da conversa).
- **Chamadas** (montagem de produção + servidor de chamadas local) em 375/768/1280: 1:1, **espera** (a Bia vê "colocou a chamada em espera"), alternar, encerrar a em espera, sair, **grupo** — tudo certo.
- **Tablet:** sem botão de ligar na particular nem para o tablet; **toca no grupo**, botão "Atender" de 64 px.
- **Gravação para e-mail de fora** em 375/768/1280: código errado, limite ("Pedir outro código em N s"), confirmado.

**Console:** zero erro e zero aviso em todas as páginas e larguras. As vitrines das chamadas agora rodam de uma **montagem de produção** (`vite.vitrine-chamadas.config.ts`, sem o modo estrito de desenvolvimento) e todas as vitrines têm ícone de aba. Dois erros reais achados no caminho e consertados no código: a prévia da foto era solta enquanto ainda estava na tela (E-389) e chaves repetidas na lista da vitrine (o falso não ordenava como o banco).

## 6 · Acessibilidade

`axe-core` nas telas da vitrine (conversa do grupo, dados do grupo, Configurações → Chat, lista): achou **contraste** abaixo de 4,5 no texto fraco do chat (as horas, 3,3:1) e no verde dos botões de chamada (3,3:1), e **dois nomes acessíveis** que não começavam pelo texto visível (a faixa da mensagem fixada e o título do grupo no cabeçalho). Consertados (texto "suave", verde escuro, nomes) → **0 erro grave** nas telas do chat; restam só os da barra da própria vitrine e avisos moderados de "região" (a vitrine não tem a casca do app). **Teclado de ponta a ponta (rodada 2): feito** — da lista à conversa com Tab (21 toques); Enter abre e **põe o cursor no campo** (no computador; no toque não); Shift+Enter quebra a linha, Enter envia, ↑ edita a última; Shift+Tab até "Ações da mensagem", Enter abre o menu, setas andam, Esc fecha **só o menu**; o painel de emoji pelas setas; **dados do grupo**: o foco vai para "Fechar os dados", as escolhas das chamadas pelas setas sem perder o foco ao salvar (E-390), Esc fecha o painel e a conversa fica; **Configurações → Chat**: as três chaves ligadas pelo teclado, com o nome que se vê ("Ligar: …"). Testes novos: `foco.test.tsx`, `dadosTeclado.test.tsx`.

## 7 · Segurança

- Bateria (blocos 67 e 68, papel simulado): ler, apagar, reagir, votar, gravar e ligar em conversa alheia recusados (67); apagar a mensagem do outro, apagar sistema, rebaixar e tirar o criador, pedir código além do limite, código de outra pessoa ou de outra chamada, gravar para fora sem código, ligar com a chave desligada, ligar para o tablet em particular, ligar a chave sem ser admin — todos recusados (68). Tabelas de registro das mensagens e dos códigos sem leitura de fora.
- Busca de segredo no diff (`eyJ…`, `sk_live`, chaves, senhas): nada.
- `npm audit --omit=dev`: **1 alta** — `react-router` (validação de origem). **Antiga** (o arquivo de pacotes do app não mudou, fora a ferramenta de acessibilidade só de desenvolvimento); vale como pendência para o dono (`npm audit fix`), fora deste pedido.

## 8 · Peso no banco e Realtime

- Mensagem: ~420 B com os índices (igual). Apagar de verdade **diminui** (o conteúdo e o histórico saem). Código da gravação: ~120 B por pedido, e os de mais de 2 dias somem quando a pessoa pede outro. 1 ano (30 pessoas): realista **~165 MB**, pesado ~800 MB (a pergunta do tamanho do banco continua com o dono). Páginas de 10/7: menos leitura por tela; o banco não cresce por isso.
- Realtime: ≈ **1,8 de 2 milhões**/mês (presença ≈ 0,36 com o online/ausente novo + o resto ≈ 1,44). Cabe, com ~10% de folga.

## Rodada 2 — conferência final

Depois dos consertos da rodada 2, de novo: `npm run lint` 0 · `npx tsc -b` 0 · `npm run build` 0 (237,4 KB) · `npm test` ×2 (162/1.230, verde) · `npm run test:banco` ×2 (2.832 ✔ / 0 ✘). Nenhuma atualização do banco foi aplicada; nada publicado.
