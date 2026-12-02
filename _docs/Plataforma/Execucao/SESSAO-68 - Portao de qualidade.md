---
titulo: "SESSAO-68 — o portão de qualidade do Chat 2.0 (antes de publicar)"
tipo: execucao
data: 2026-12-02
atualizado: 2026-12-02
tags: [execucao, sessao-68, chat, portao, area/chat]
---

# 🚦 SESSAO-68 — o portão de qualidade

> O dono (02/12 04:04): *"Só depois de rodar path gate e esses tipos de testes, com TUDO validado sobe, mas só se não tiver nenhum erro, nenhum peso e nada desse tipo."* Regra do pedido: qualquer item vermelho, intermitente ou sem prova = **não passa**.

## Resultado: 🔴 PORTÃO VERMELHO

Itens 1, 2, 3, 4, 7, 8 e 9 **verdes com prova**. **Item 5 vermelho** (o roteiro do navegador não foi feito inteiro nas três larguras, e o console das vitrines das chamadas mostra avisos de desenvolvimento) e **item 6 parcial** (a checagem automática passou; o teclado de ponta a ponta não foi feito). Por isso: **não publicar**. O que falta está no fim.

Registros dos comandos (fora do repositório): `C:\Users\wccau\.escritorio\tmp-s68\` · prints: `C:\Users\wccau\.escritorio\telas\domoby\sessao-68-chat-decisoes-do-dono\`. Commit medido: o último da branch antes do cofre (`18ed982`).

| # | Item | Comando | Resultado | Prova |
|---|---|---|---|---|
| 1 | Código | `npm run lint` · `npx tsc -b` | ✅ 0 erro, 0 aviso · 0 erro | `lint-final.log` (só o cabeçalho do eslint) |
| 2 | Montagem e peso | `npm run build` | ✅ ok — **JS inicial 237,4 KB** (auditoria 238,6; teto do portão 240) | `build-final.log`; pedaços abaixo |
| 3 | Testes | `npm test -- --maxWorkers 3` ×2 | ✅ **160 arquivos · 1.226 testes** verdes nas duas (rodadas 5 e 6) | `gate-test-5.log`, `gate-test-6.log` |
| 4 | Banco | `npm run test:banco` ×2 · bloco novo roda as 2 atualizações 2× · `node supabase/testes/bancada-chat-auditoria.mjs` | ✅ **2.832 ✔ · 0 ✘ · TUDO VERDE** nas duas (rodadas 3 e 4); portas ≤ 50 ms (a maior p90: 28,8 ms) | `gate-banco-3/4.log`, `bancada-final.log` |
| 5 | Caminhos no navegador | vitrine `vite.vitrine68.config.ts` + vitrines das chamadas/gravação com o servidor de chamadas local | 🔴 **parcial** (ver abaixo) | prints 01–22 |
| 6 | Acessibilidade | `axe-core` (só desenvolvimento) nas telas do chat | 🟡 **0 erro grave** nas telas do chat depois das correções; teclado de ponta a ponta **não feito** | abaixo |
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

**Falta (por isso vermelho):** rolar e paginar de 10 em 10 na tela; foto, print colado, documento, áudio, emoji e figurinha; responder, reagir, encaminhar, favoritar, fixar; criar grupo como funcionário pela tela; promover/rebaixar pela tela; canal de avisos com "Li e estou ciente"; enquete; grupo com chamadas "desligadas" na tela; o tablet tocando; os passos de chamada e gravação em 375 e 768. **Console:** nas telas do chat, zero erro e zero aviso; nas vitrines das chamadas e da gravação aparecem só coisas de desenvolvimento — o ícone da aba que falta (404) e o aviso "Abort connection attempt due to user initiated disconnect" do serviço de chamadas (o modo estrito do React monta e desmonta duas vezes só em desenvolvimento) — mas a regra do portão é "zero aviso", então não passa.

## 6 · Acessibilidade

`axe-core` nas telas da vitrine (conversa do grupo, dados do grupo, Configurações → Chat, lista): achou **contraste** abaixo de 4,5 no texto fraco do chat (as horas, 3,3:1) e no verde dos botões de chamada (3,3:1), e **dois nomes acessíveis** que não começavam pelo texto visível (a faixa da mensagem fixada e o título do grupo no cabeçalho). Consertados (texto "suave", verde escuro, nomes) → **0 erro grave** nas telas do chat; restam só os da barra da própria vitrine e avisos moderados de "região" (a vitrine não tem a casca do app). **Teclado de ponta a ponta: não feito.**

## 7 · Segurança

- Bateria (blocos 67 e 68, papel simulado): ler, apagar, reagir, votar, gravar e ligar em conversa alheia recusados (67); apagar a mensagem do outro, apagar sistema, rebaixar e tirar o criador, pedir código além do limite, código de outra pessoa ou de outra chamada, gravar para fora sem código, ligar com a chave desligada, ligar para o tablet em particular, ligar a chave sem ser admin — todos recusados (68). Tabelas de registro das mensagens e dos códigos sem leitura de fora.
- Busca de segredo no diff (`eyJ…`, `sk_live`, chaves, senhas): nada.
- `npm audit --omit=dev`: **1 alta** — `react-router` (validação de origem). **Antiga** (o arquivo de pacotes do app não mudou, fora a ferramenta de acessibilidade só de desenvolvimento); vale como pendência para o dono (`npm audit fix`), fora deste pedido.

## 8 · Peso no banco e Realtime

- Mensagem: ~420 B com os índices (igual). Apagar de verdade **diminui** (o conteúdo e o histórico saem). Código da gravação: ~120 B por pedido, e os de mais de 2 dias somem quando a pessoa pede outro. 1 ano (30 pessoas): realista **~165 MB**, pesado ~800 MB (a pergunta do tamanho do banco continua com o dono). Páginas de 10/7: menos leitura por tela; o banco não cresce por isso.
- Realtime: ≈ **1,8 de 2 milhões**/mês (presença ≈ 0,36 com o online/ausente novo + o resto ≈ 1,44). Cabe, com ~10% de folga.

## O que fazer para o portão ficar verde

1. Fazer na vitrine o roteiro que falta (lista acima), nas três larguras, e com o teclado.
2. Para "zero aviso" nas chamadas: rodar a vitrine das chamadas a partir de uma montagem de produção (sem o modo estrito de desenvolvimento) e com ícone da aba.
3. Rodar de novo lint, build, testes 2× e bateria 2× (já verdes nesta sessão).
