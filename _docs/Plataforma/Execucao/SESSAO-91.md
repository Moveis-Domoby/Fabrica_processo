---
titulo: Diário — SESSAO-91 · "Não avisar" só com motivo
tipo: execucao
data: 2026-12-23
atualizado: 2026-12-23
tags: [execucao, sessao-91, area/logistica-rotas]
---

# 📓 Diário — SESSAO-91 · "Não avisar" só com motivo

Demanda: [[SESSAO-91 - Nao Avisar So com Motivo]] · handoff: [[handoff_2026_12_23_sessao91_nao_avisar_com_motivo]] · mapa: [[MOC - Logistica e ROTAS]].
Fila do Escritório, worktree própria, ramo `sessao-91-nao-avisar-com-motivo`, nascido da `origin/main` `55833fe` (a 89 e a 90 dentro; a 83 ainda não). Nada aplicado, nada publicado.

## Leitura
Camada 1 (CLAUDE.md + Regras de Ouro), o pedido duas vezes, o mapa de Logística, o handoff da 80 (mensagem da véspera), as migrations vivas: `plt_fn_programacao_nao_avisar` ← `20261211370000` (espião, escrita); `fn_aviso_entrega_alvos` ← `20261211320000`; `plt_fn_aviso_entrega_preparar`, `fn_aviso_selo`, `fn_logar_programacao` ← `20261211100000` (nenhuma das posteriores — 84, 86 — recriou essas). A nota do domínio: [[Banco - Logistica ROTAS e Entregas 3]].

## Numeração
SESSAO-91 livre. Carimbo `20261223210000` (depois do `20261223200000` da 83, que está no ramo dela). D-736…D-742 (a 83 tem D-728…D-732, a 90 D-733…D-735); E-474 e A-375 (a 83 tem E-472/A-373, a 90 E-473/A-374). No esquema, item 65 (o 64 fica para a 83).

## Decisões técnicas
1. **Não mexer no retorno de `fn_aviso_entrega_alvos`** (armadilha 2 do pedido): a rodada (`preparar`) lê o motivo da programação pelo `card_id` (único) na hora de criar o "Não avisado"; o selo (`fn_aviso_selo`) faz o mesmo. Assim `plt_fn_programadas` e os outros que chamam `alvos` não mudam.
2. **O motivo vai copiado para o aviso** (`plt_avisos_entrega.nao_avisar_motivo/_texto`) e para o fato `nao_avisado` (`dados.nao_avisar_motivo/_texto`) no momento da rodada: desprogramar apaga a linha da programação, e o motivo precisa ficar ([[D-742 - O motivo vai junto para o Nao avisado da vespera|D-742]]). A coluna do aviso é gravada no `insert` (como o `motivo` já era); a projeção do fato `nao_avisado` não mudou.
3. **Porta nova de 4 parâmetros sem valor padrão; a de 2 recriada só para desmarcar** ([[Memoria - Banco e SQL 2#A-375|A-375]]): sem ambiguidade de sobrecarga e o site antigo continua desmarcando entre o banco e o site.
4. **A regra do banco** (`plt_programacoes_nao_avisar_motivo_ck`) aceita a marca antiga sem motivo (os 12) e recusa: código fora da lista, texto fora do "Outro", "Outro" sem texto, motivo sem a marca. Validada na hora (tabela pequena).
5. **Auditoria:** a frase do motivo vem pronta do banco (`motivo_texto`, `motivo_antes`, por `fn_nao_avisar_rotulo`) e o código (`nao_avisar_motivo`) fica para contar depois; a tela esconde o código (chave de máquina) e põe "· motivo: …" na linha. Ação nova `aviso_entrega_nao_avisar_motivo` ("Trocou o motivo de não avisar o cliente"), no grupo ROTAS.
6. **Tela:** `ModalNaoAvisar` com `EscolhaUnica` (cartões, já existia) e a caixa de texto do "Outro" com a conta de letras; o selo do "Não avisar" vira botão (detalhe no `title`/toque; quem programa toca e troca o motivo). Trocar só **antes da rodada** (`situacao = 'agendado'`): depois, o selo mostra o que foi junto no "Não avisado" — achado na validação ao vivo (24/12 já tinha rodado), registrado em [[D-740 - O motivo pode ser trocado pela mesma janelinha|D-740]].
7. Rótulo curto do "Outro" no selo: o começo do texto (até 28 letras, com "…").

## Arquivos
- `supabase/migrations/20261223210000_plt_91_nao_avisar_motivo.sql` (montada a partir dos corpos vivos da 80 com trocas conferidas — troca por `split/join`, sem o problema do `$$` da [[Memoria - Banco e SQL 2#E-461|E-461]]).
- `supabase/testes/blocos/sessao-91-nao-avisar-com-motivo.mjs` + a linha em `testar-migrations.mjs`; `supabase/testes/permissoes/cenarios.mjs` (`p_motivo` = `'outro'` para esta porta).
- `src/rotas/avisoEntrega/api.ts` (motivos, rótulos, detalhe, `marcarNaoAvisar` com motivo, `textoDoSelo`), `AvisosDaRota.tsx` (selo + `ModalNaoAvisar`), `naoAvisar.test.tsx`; `src/auditoria/rotulos.ts` (+ teste).

## Erros e como foram resolvidos
- O bloco novo copiou as pessoas do bloco da 80 (`papel`, `modulos`) e quebrou rodando sozinho → pessoas por cargo/nível, como o da 86 ([[Memoria - Banco e SQL 2#E-474|E-474]]).
- Lint: `_a` sem uso e expressão constante no falso `rpc` do teste → assinatura `(nome, args)`.
- Primeira bateria inteira (antes da mudança) caiu num teste de TEMPO alheio (a lista "sem programação" da 79: 314 ms com a máquina ocupada por outro teste em paralelo) e, pelo `&&`, as provas de permissão e espião não rodaram → a bateria final roda os quatro roteiros um a um.

## Testes
- Bloco da 91 sozinho (`so-bloco.mjs`): **verde**, 30 conferências; ensaio ×100: "Já programadas" (50 linhas, selos com motivo) **15,8 ms** com 20.000 avisos a mais.
- `npm run lint` ✅ · `npx tsc -b` ✅ · `npm test` ✅ **213 arquivos / 1.934 testes** · `npm run build` ✅ · `npm run medir:inicial` **208,7 KB** (antes 208,6 KB na 90; a tela mexida é pedaço próprio).
- Bateria inteira (os quatro roteiros): ver o handoff (§4).

## Validação na tela (banco real, só leitura)
Site local (porta 5191) com o usuário de teste. Já programadas mostrou os marcados antigos: os de 24/12 já como "Não avisado: motivo não informado" (a rodada de 23/12 18h15 já tinha corrido) e os de 26/12 como "Não avisar · motivo não informado". A janelinha aberta e **cancelada** (no "Outro" com "abc", o "Confirmar" ficou travado). O selo **com** motivo e a janela de troca preenchida foram vistos com a resposta da leitura alterada **só no navegador** (a porta nova ainda não existe no banco real). Nada gravado. Prints em `C:\Users\wccau\.escritorio\telas\domoby\sessao-91-nao-avisar-com-motivo\` (01–09, computador, 768 e 375).

## A bateria inteira (depois)
Os quatro roteiros, um a um: **permissões ✅ (207 conferências)**, **varredura de escrita do espião ✅ (38; a porta nova chamada de dentro do teste com os ids reais, motivo válido: nenhuma linha real mudou)**. A do espião reprovou primeiro: a porta antiga recriada estava na trava de impressão digital da 76 → o comentário "RECRIADA DEPOIS DA TROCA" no corpo ([[Memoria - Banco e SQL 2#E-475|E-475]]); depois, **espião ✅ (109)**. A das atualizações: tudo verde menos **dois testes de tempo de outras sessões** (a lista "sem programação" da 79, ~314 ms, e o dia do vendedor no modo média da 82d) — os mesmos números com e sem esta mudança (a 79 já tinha caído na rodada de antes, sem a 91); rodada de novo com a máquina parada: ver o handoff §9.
- Rodada final das atualizações: 3.677 ✔, o bloco da 91 verde (30); 2 ✘ de tempo (a 79, ~314 ms, e a lista de vagas da 82b, p95 51,6 ms). No meio, o bloco da 91 caiu na bateria inteira ("Você não tem a permissão de programar") — rodando sozinho passava: a pessoa de teste precisa do `update` depois do `insert` (recalcula as permissões, como na 86) e, por garantia, a permissão de programar como ajuste da pessoa. A/B do selo (antes × depois) no mesmo banco: 13,4×14,1 · 13,8×12,8 · 12,4×13,2 ms — sem piora.

## Rodada 2 (24/12/2026) — a junção com a main nova
Review r1: juntar a main (a 83 foi ligada em 23/12, 22:53; a 95 também entrou). `git merge origin/main` (`07a0739`): conflitos em `testar-migrations.mjs` (as duas linhas de bloco: a 83 antes da 91), no esquema (o item 64 da 83, confirmado no arquivo dela, antes do 65 da 91), na Ordem (a 91 antes da 95) e nos três gerados (`PLT - Decisoes de Produto`, `PLT - Memoria de Aprendizado`, `MOC - Comercial`: o lado da main e `verificar.mjs --gerar`). Conferido: nenhum marcador sobrou (`git grep`, marcadores no começo da linha — [[Memoria - Git Shell e Windows 1#E-262|E-262]]) e `node --check` na bateria. Numeração sem colisão (a 95 usa D-770…D-773). A atualização da 83 não mexe em nada desta (a programação, os avisos, a porta, o selo, a trilha).
Depois: lint ✅ · build ✅ · testes 215/1.957 ✅ · permissões 207 ✅ · espião 109 ✅ · varredura 38 ✅ · atualizações 3.761 ✔ (o bloco da 91, 30 ✔) e 3 ✘ alheios — a 79 e a 82b de tempo e o painel de tempos da 38, que depende do relógio (a prova recua 30 min; rodada às 00:5x, a pausa cai no dia anterior; passou em todas as rodadas de 23/12 com o mesmo código). Na 1ª rodada de 24/12, também o limite da 68 (janela de 30 s); na 2ª passou. A tela não mudou na rodada 2 (a junção não tocou nos arquivos dela): sem prints novos.
