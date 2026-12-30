---
titulo: "SESSAO-96 — diário: o corte no card"
tipo: execucao
data: 2026-12-24
atualizado: 2026-12-24
tags: [execucao, sessao, factory, corte, area/kanban-producao, area/tablet-tv, area/produtos]
---

# SESSAO-96 — diário (fila do Escritório, 23–24/12/2026)

Demanda: [[SESSAO-96 - Corte no Card]] · handoff: [[handoff_2026_12_24_sessao96_corte_no_card]] · formato: [[PLT - FACTORY - Formato do Projeto de Corte]] · banco: [[Banco - Cortes do FACTORY]].

## Antes de codar
- Mesa: worktree `sessao-96-corte-no-card`, nascida de `origin/main` (07a0739d, a 95). O número 96 estava livre (91, 93, 94, 95 em outras frentes).
- **A 94 não estava na main** (o ramo dela também não tinha atualização do banco) → a frente 5 (a etiqueta do corte) **não foi feita**: fica como **96b** ([[D-812 - A etiqueta do corte fica para a 96b|D-812]]).
- **A 93 também não estava na main** → a sugestão "qual móvel é qual card" pela comparação das peças com o modelo não foi feita; a escolha é à mão ([[D-811 - Qual movel e qual card e escolha a mao por enquanto|D-811]]).
- Carimbo: `20261224100000` (catálogo) e `20261224110000` (cortes), depois da 91 (`20261223210000`); a 93 e a 94 ainda não têm atualização.
- Bateria do banco **antes** de mexer: 1 falha de tempo que já existia (SESSAO-79, "a lista sem programação" 594 ms no banco de teste — PC carregado com outras mesas) e, por causa do `&&`, as provas de permissão não rodaram.

## Leitura do formato (só leitura em `G:\Meu Drive\FACTORY\Projetos`)
- 9 projetos com `.factorypcp` (de 19 pastas). As pastas da tela ficam em `factory_pcp_pastas.json` (Minimarcenaria = 0019, 0038).
- 3 projetos (0006, 0058, 0070) têm peças sem o contorno no lugar (`_g.cont`). A conta do lugar foi tirada do próprio arquivo: lado B espelha na largura, gira `ang`, desloca `dx, dy` — **1.381 de 1.381** peças conferidas (A-410). Depois disso, os 9 leem sem falha.
- `_num` numera por material (o 14218 tem duas "chapa 1"): a identidade da chapa é a `ordem` na máquina; o tempo por chapa casa por número + material + espessura.
- A pasta do FACTORY foi comparada antes e depois (lista com hora completa): **igual**.

## O que foi feito (arquivos)
- `supabase/functions/_shared/projeto-factory.ts` — o leitor, a classificação, a impressão, o material na tela, a conta do lugar, o caminho da gravação (`receberProjeto`) e a porta de verdade (`portaDoCorteDoSupabase`).
- `supabase/functions/api/index.ts` + `escopo.ts` — `POST /cortes`, escopo `cortes` fechado nos dois sentidos, limite 60/min, registro `corte_api` sem nome nem corpo.
- `supabase/migrations/20261224100000_plt_96_catalogo.sql` (gerada; `scripts/permissoes/gerar.mjs` aponta para ela) e `20261224110000_plt_96_cortes.sql` (6 tabelas, travas, projeções, espião, portas, `fn_quadro_cards` recriada da viva com a chave `corte`, armário `plt-cortes` com a regra).
- `scripts/factory/cortes/enviar-projetos.mjs` (o roteiro do PC: `--seco`, `--so-dentro`, `--so <código>`, `--direto`) e `scripts/factory/cortes/exemplos/` (os dois projetos dos anexos, sem nome de cliente).
- `_docs/Fabrica n8n/domoby-factory-cortes.json` (gerado por um roteiro de rascunho, conferido pelo teste).
- Tela: `src/kanban/corte/` (`corte.ts`, `api.ts`, `LinhaDoCorte`, `BotaoChapas` (pedaço próprio), `PainelChapas`, `DesenhoDaChapa`, `BlocoCorteDoCard`); ligações em `CartaoUnidade`, `QuadroKanban` (a máquina pelo setor), `QuadroSetor` e `TelaSetor` (o botão), `JanelaDoCard` (o bloco); `admin/api.ts` e `PainelOutrosProgramas.tsx` (a opção da chave "Só projetos de corte").
- Testes: `src/kanban/corte/{projetoFactory,fluxoN8n,corte}.test.ts` (61), `supabase/testes/blocos/sessao-96-cortes.mjs` (62 provas), `espiao.mjs` (as 6 tabelas na lista das outras frentes).
- Vitrine: `vite.vitrine96.config.ts` + `vitrine-s96/` (banco local PGlite, os projetos pela porta de verdade, PIN de mentira 11/22, o sinal ao vivo do banco perguntado pelo servidor local — só no teste).

## Decisões técnicas
- O corpo da porta é o **arquivo como está** (o n8n manda o binário; o roteiro também), com a pasta e a hora em cabeçalhos — nada de montar envelope.
- O que entra decide o banco (`plt_fn_corte_conferir`): pedido existe? Minimarcenaria? já está dentro? aceito à mão? O de fora vira só código, nome, pasta e a sugestão do JP.
- Sem chave estrangeira para `pedidos` (como a 88 com `produtos`).
- A marca é projeção dos fatos; a chapa só aceita mudar a marca dentro do gatilho (`plt.corte_projetando`). Tirei a coluna `cortada_fato_id` (faria ciclo chapa ↔ fato e travaria a limpeza do espião).
- A tela "Chapas" abre **por cima** do quadro/tablet (sem endereço novo): o tablet é preso em `/tablet` e o PIN já vive lá ([[D-810 - Versao nova nunca herda marca e Conferi o que falta tira o aviso|D-810]] traz o resto).
- O sinal ao vivo é o **mesmo canal do setor** (`fn_avisar('setor_<id>')`): a marca avisa o setor da máquina; receber/ligar avisa as duas.
- Quem liga: `podeAlguma('producao.chapas.ligar', 'pcp.pedido.liberar')` na tela e `fn_corte_pode_ligar()` no banco (o guarda dos botões pediu a pergunta na tela).

## Erros e como foram resolvidos
- `fn_espiao_limpando()` não existe → as travas usam `old.espiao is not null and plt.espiao_limpeza = on` (o jeito da 88).
- Bloco da bateria: nome repetido (`P18` era o pedido e o arquivo) → renomeado; conta do armário errada no teste → compara com o tamanho de antes; o sinal ao vivo sai uma vez por transação e setor → o teste zera a marca antes de medir.
- Lint: `maxX` reatribuído dentro do `useMemo` (react-hooks) → contas depois do `map`; `Date.now()` no render da vitrine → constante.
- Guarda dos botões: a permissão nova precisava de pergunta na tela e o `PainelChapas` grava → `usePermissao().podeAlguma`.
- **E-510:** abri um comando com `cd` (regra 20) para rodar o gerador; nada quebrou; os seguintes por caminho absoluto.
- O desenho no tablet: os nomes passavam da peça → o nome corta pelo espaço da peça e a medida só aparece se couber.

## Testes
- `npx tsc -b`: limpo. `npm run lint`: limpo. `npm test`: ver o handoff (217 arquivos; os 2 do guarda dos botões consertados).
- `npm run build`: verde. `npm run medir:inicial`: **208,7 KB** (a 90 deixou 208,6; a tela "Chapas" é pedaço próprio `PainelChapas-*.js`; a linha do card entra no pedaço do quadro).
- `node supabase/testes/so-bloco.mjs sessao-96-cortes.mjs`: **62 provas verdes**.
- A bateria inteira, depois de dois ajustes: a matriz das permissões precisava de um cenário para `producao.chapas.ligar`, porque nenhuma porta pública traz o código no corpo (ele mora na função privada); entrou em `cenarios.mjs`, na lista "Fora do sistema". A prova do espião reaplica a atualização de 11/12 e a trava dela recusava o `fn_quadro_cards` recriado; o corpo ganhou a marca "RECRIADA DEPOIS DA TROCA" (A-326). Na rodada final: espião **109 verdes**, permissões **207 verdes / 6.958 chamadas**, escrita **38 verdes**, migrations e blocos verdes em tudo da 96 (o sinal ao vivo agora é contado pelo tópico do setor; o pedido "que não existe" é 2147480001, que bloco nenhum cria). Ficou **só a falha de tempo da SESSAO-79**, que já existia antes (306 ms).
- Ensaio ×100 (900 projetos, 5.400 chapas): lista p50 41 ms / p95 70 ms; detalhe 6,6 ms; quadro (10 cards com corte) 7,5 ms; fora 4,9 ms; sem varredura sequencial.
- Roteiro do PC `--seco` na pasta de verdade: 9 projetos lidos, 0 falhas; com `--so-dentro`: 5 (0019, 0038, 0054 da Minimarcenaria; 0068, 0069 de pedido).

## Validação na tela (vitrine, banco local)
Prints em `Handoffs/imagens/sessao96/`: os cards da CNC com "CNC: 0 de 4 chapas · 58 min previstos"; no tablet (1024×768) a lista com a ocupação e o selo Minimarcenaria, o projeto 14214 com "+ 1 móvel de fora do pedido", o desenho da chapa 3 (36 peças, as viradas tracejadas com "B"), o PIN, a marca "Cortada por … às 00:25" e o "Desfazer"; numa **segunda aba** (outra pessoa, outro contexto) a tela mudou sozinha depois do desfazer; no celular (390×844) os pedidos e os móveis (PCP), "Fora do sistema" e o bloco "Corte" da janela. **O site de verdade não foi testado:** sem o banco ligado, a tela "Chapas" não tem o que mostrar.

## Continuação de 29/12/2026 (mais-1, fila) — juntar a 93 e a 94
Pedido: `_escritorio/handoffs/sessao-96-corte-no-card-mais-1-prompt-claude-code.md` (o dono, 28/12 21:32: "Sim, pode seguir" — publicar e refazer a conta pronta das permissões para os administradores ganharem a de ligar projeto a pedido).
- **Junções:** `origin/main` (a 98, só site; conflitos só no cofre: a Ordem com as duas linhas, índices gerados de novo) → `sessao-93-produtos-puxar-do-factory` (e62fc8f8; conflitos: a lista das outras frentes no `espiao.mjs` com as peças E as seis do corte, a bateria com a 93 antes da 96, uma lição) → `sessao-94-etiqueta-da-peca` (c3fc6917, o estado aprovado da mais-1 da 94; conflitos: o gerador do catálogo, o quadro com os dois botões — Etiquetas e Chapas —, a bateria 93 → 94 → 96, mapas e lições). A pasta de trabalho da 93 e da 94 não foi tocada (só os ramos).
- **Carimbos novos:** `20261224160000_plt_96_catalogo.sql` e `20261224170000_plt_96_cortes.sql` (eram 100000/110000, antes da 93). Trocados no gerador, no bloco da bateria, no handoff, na nota do banco e no esquema (que ganhou as linhas 70 e 71 — a 96 não tinha posto).
- **A lista do espião** recriada da versão da 93 (+ `plt_modelo_pecas`) com as seis do corte. **O catálogo** gerado de novo (`node scripts/permissoes/gerar.mjs`) por cima do da 94: tem `producao.card.imprimir_etiquetas` e `producao.chapas.ligar`; a diferença com o da 94 é só a linha da 96.
- **Outras funções:** a 96 recria `fn_espiao_tabelas` (a última antes era a da 93) e `fn_quadro_cards` (a última continua a `20261211320000`; nem a main, nem a 93, nem a 94 a recriam). Nenhuma outra função da 96 aparece nas da 93/94.
- **A prova "nada se perde entre sessões"** (`testar-migrations.mjs`): retrato da lista do espião e do catálogo depois de cada atualização (rodada 1); acusa item que sumiu (lista `PERDA_DE_PROPOSITO` vazia); um ensaio à mão prova que a prova acusa; no fim, as 7 tabelas e as 2 permissões conferidas.
- **Pasta do Drive de 29/12 (21 pastas, 12 com o arquivo do projeto):** datas no nome ("28 12", "28-12", "28/12/2026", "28.12.26") saem antes de procurar o número (`classificar` em `_shared/projeto-factory.ts` — a função `api` leva junto); o seco lista também as pastas sem o arquivo (pelo nome da pasta). Testes: 6 casos novos em `projetoFactory.test.ts` e `scripts/factory/cortes/enviar-projetos.test.mjs` (pasta de mentira no temporário).
- **Seco de verdade (só leitura):** 12 projetos, 0 falhas; `--so-dentro` = 8 (0019, 0038, 0054 Minimarcenaria; 0068, 0069, 0071, 0074 com dois pedidos, 0081). **A 0055 não tem o arquivo do projeto** (a pasta só tem a saída da seccionadora): pelo nome é Minimarcenaria, mas não há o que mandar até o FACTORY salvar o projeto lá.
- **Erros:** dois `cd` (E-541); o build quebrou sem a biblioteca do QR da 94 na mesa (`npm install` depois da bateria). Lições: E-540, A-430, E-541.

## Continuação de 30/12/2026 (mais-3, fila) — "Pode subir"
- O dono, pela sala, 30/12 17:21: **"Pode subir"** (logo depois de "Continue", a mais-2, que rodou junto nesta mesma mesa).
- A publicação de 29/12 22:29 caiu no meio: trouxe a main (a 94 publicada; conflitos só no cofre e nas listas da bateria, commit `0733e448`) e fez **só consultas de leitura** no banco vivo (lista do espião, catálogo, tabelas do corte, regra do escopo, chaves, retrato das permissões das 27 pessoas). Pelo registro dela, **nada foi aplicado** — o publicador confere de novo antes (seção 6 do handoff: 0 tabelas `plt_corte_%`, catálogo sem `producao.chapas.ligar`).
- A main não andou depois disso (`HEAD..origin/main` vazio em 30/12). O executor não publica: o handoff (seção 6) ficou com "o dono mandou subir", a 93 e a 94 no ar e a janela de dia (fora de 18h–18h40).

## Continuação de 30/12/2026 (mais-2, fila) — "Continue"
- Rodou junto com a mais-3 nesta mesa. Lido como: conferir a frente depois da junção que a publicação interrompida fez (`0733e448`, conflitos resolvidos pelo publicador e nunca revistos) e deixar o portão verde. Nenhum código mudou.
- A resolução da junção conferida: `espiao.mjs` com as seis do corte na lista das outras frentes; `testar-migrations.mjs` com a prova "nada se perde" e a ordem 93 → 94 → 96 → 97 → 99. Certo.
- Portão: lint limpo; build verde; JS inicial 208,5 KB (igual); `npm test` 222 arquivos, 2.044 verdes.
- `npm run test:banco`: todas as provas da 96 e "nada se perde" verdes (43 tabelas no espião, 209 permissões); **2 falhas só de tempo** em blocos que a 96 não toca (a lista "sem programação" da SESSAO-79, 324 ms × teto 300; o dia do vendedor, p95 56 ms × 50), com mais duas baterias rodando ao mesmo tempo na máquina. A publicação de 29/12 viu a mesma da SESSAO-79 (387 ms) nas mesmas condições.

## Publicação de 30/12 (mais-3-publicar, a fila)

- 18:46: fora da janela 18h–18h40. Main mais nova já na mesa (`HEAD..origin/main` vazio).
- Antes (leitura): 0 tabelas `plt_corte_%`; regra do escopo sem `cortes`; 0 chaves de API; catálogo vivo (200 códigos) inteiro dentro do arquivo do catálogo (0 faltas); lista do espião viva (37) inteira dentro do arquivo dos cortes; retrato das permissões guardado (27 pessoas, soma 2.242, 0 com a nova). Obs.: a saída da consulta corta em 20 KB, então o retrato pessoa a pessoa só tinha 10 pessoas — para as 27 valeu a soma.
- Banco: catálogo ✔ e cortes ✔ (Tiny intacto nas duas). Depois: perdas 0; 8 ganharam (7 admin + 1 super_admin); as 6 tabelas vazias; `cortes` na regra; o armário; 43 no espião; 209 no catálogo.
- Função `api` publicada (leva `_shared/projeto-factory.ts`, que só a `api` usa). `POST /api/cortes` sem chave → 401. O 403 com chave de escrita não foi testado: não existe chave nenhuma.
- Site: subido pela porta (ver o relatório da publicação). Carga dos projetos: **não feita** (exige rodar o roteiro com a chave de serviço fora da porta) — pendente.
