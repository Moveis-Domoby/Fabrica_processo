---
titulo: Handoff — 2026-12-08 — SESSAO-73 · A capa dos cards
tipo: handoff
data: 2026-12-08
atualizado: 2026-12-09
tags: [handoff, sessao, sessao-73, kanban, anexos, area/kanban-producao]
---

# 📋 Handoff — 08/12/2026 — SESSAO-73 · A capa com a prévia do anexo

Demanda: [[SESSAO-73 - Capa com a Previa do Anexo nos Cards]] · diário (o detalhe técnico e as medições): [[SESSAO-73]]. Branch `sessao-73-capa-dos-cards`, da main `c30abce`. **Nada aplicado nem publicado por esta sessão; banco e site ligados pela fila em 09/12/2026 ~02:56 (seção 3).**

## 1. O que foi feito

- **Capa no card**, em todos os setores de produção e no tablet: a imagem inteira, a página 1 do PDF ou um quadro com o tipo e o nome. Os cards que já têm anexo ganham capa sozinhos.
- **Clicar na capa abre o arquivo** em tela cheia; segurar e arrastar a capa continua levando o card.
- **Visualizador:** zoom, PDF dentro do sistema, áudio, setas e deslizar, abrir em outra guia, baixar, tornar/remover capa, tirar.
- **Janela do card:** a capa no topo com o botão "Capa" e os anexos já à vista, em miniaturas.
- **PCP:** nenhuma capa.

![[sessao73-quadro-1280.png]]
![[sessao73-visualizador-pdf-1280.png]]
![[sessao73-visualizador-imagem-1280.png]]
![[sessao73-janela-1280.png]]
![[sessao73-tablet-768.png]]
![[sessao73-celular-janela-375.png]]
![[sessao73-pcp-sem-capa.png]]

## 2. Como testar, passo a passo (depois de publicado)

1. Abra o quadro de um setor e crie ou escolha um card avulso de teste. Abra o card e envie uma foto: a foto vira a capa, no topo do card e da janela.
2. No quadro, clique na capa: a foto abre em tela cheia. Feche com Esc: você volta ao quadro.
   Amplie a foto, arraste e diminua até 100%: ela volta ao lugar. No tablet, abrir e fechar a pinça não troca de arquivo.
3. Segure a capa e arraste: o card muda de coluna como sempre.
4. Envie um PDF no mesmo card: a capa continua a foto. Na janela, toque nos três pontinhos do PDF → **Tornar capa**: a capa vira a primeira folha.
5. Clique no PDF: as folhas aparecem rolando, com zoom e "página 1 de N".
6. Na janela, botão **Capa** → **Remover a capa**: o card fica sem capa.
7. Com outra pessoa olhando o mesmo quadro, repita o 4: a tela dela muda sozinha.
8. Abra o PCP e um card de lá com comprovante: nenhuma capa; os anexos aparecem na janela e abrem com um clique.

## 3. A ordem de ligar (para o publicador)

0. **Antes de tudo:** só os commits "SESSAO-73" entram. Qualquer commit da 72 → pare.
1. **Banco — só a `20261208100000_plt_capa_dos_cards.sql`** (`--so`).
   - **Dados:** nenhum. Só colunas novas vazias, dois tipos de fato, índices e funções — a bateria compara cards, anexos e fatos antes e depois. Autorização de dado não é necessária. Ela valida a lista dos tipos de fato (lê a tabela de eventos uma vez, sem mudar nada) e espera no máximo 5 s por uma trava: se desistir, rode de novo.
   - **Antes (leitura):** `select proname, count(*) from pg_proc p where pronamespace = 'public'::regnamespace and proname in ('plt_fn_anexo_registrar','plt_fn_anexos','plt_fn_anexo_remover') group by 1` → 1 de cada. `select to_regprocedure('public.plt_fn_card_capa(bigint,bigint,uuid)')` → nulo. Guarde `select count(*), count(*) filter (where removido_em is null) from public.plt_anexos`.
   - **Depois (leitura):** a primeira consulta continua **1 de cada**; `to_regprocedure(...)` de `plt_fn_card_capa(bigint,bigint,uuid)` e de `plt_fn_anexo_miniatura(bigint,text,text,integer,integer)` não nulos; a contagem dos anexos igual; `select count(*) from public.plt_cards where capa_anexo_id is not null or capa_tirada_em is not null` → **0**; `select count(*) from public.plt_anexos where miniatura is not null` → **0**; `select convalidated from pg_constraint where conname = 'plt_eventos_tipo_check'` → `true`.
   - **Obrigatória:** a varredura das funções de regra → **0 linhas** (a consulta está em `supabase/testes/blocos/sessao-69-permissoes.mjs`) e a leitura de `storage.objects` como `authenticated` sem erro. Falhou → **não suba o site** e avise.
   - O site de antes continua funcionando com o banco novo (anexar, comprovante, janela).
2. **Funções do servidor:** nenhuma.
3. **Site:** logo depois do banco.
4. **Conferência na tela:** o quadro da **CNC** (em 08/12 o usuário de teste via ali o único card com anexo, "Lote 2 - Mini marcenaria", um PDF de 14 folhas; na LIMPEZA E EMBALAGEM não havia nenhum à vista) e um card do PCP, sem capa.
   - ⚠️ **Abrir um PDF antigo no site novo grava a miniatura dele** (é o comportamento pedido, e não muda o arquivo nem a capa). Para conferir sem gravar nada, veja a capa em quadro "PDF" e abra uma **imagem**.

> **Ligado pela fila em 09/12/2026 ~02:56:**
> - **Banco — ✅ ligado pela fila em 09/12/2026 ~02:56:** só a `20261208100000_plt_capa_dos_cards.sql` (a `20261201100000` da troca de peças já estava no ar desde 01/12: marcada como já aplicada, com prova). O trecho de estrutura que a trava marcou foi ligado com a autorização do dono escrita no pedido (09/12 01:26, "Pode subir") e reconfirmada no chat da sala.
> - **Antes:** 1 de cada das três portas do anexo; as duas portas novas não existiam; 289 anexos (287 ativos); 2465 cards; a regra dos fatos já tinha `peca_trocada`.
> - **Depois:** 1 de cada (também das duas novas e da janela); as duas portas novas existem, só para quem está logado; 289/287 anexos; 0 cards com capa escolhida ou tirada; 0 miniaturas; regra dos fatos validada; varredura das funções de regra = **0 linhas**; leitura do armário: permissão das funções e do esquema conferida para `authenticated` (o papel simulado não cabe na consulta de leitura da porta). Integração do Tiny idêntica.
> - **Funções do servidor:** nenhuma.
> - **Site — ✅ ligado pela fila em 09/12/2026 ~02:56** (junção com a main da SESSAO-77; lição desta sessão renumerada para E-409 porque a 77 usou a E-407).

## 4. Critérios de aceite

Todos conferidos na vitrine com o banco local (duas pessoas em duas abas, 1280, 768 e 375 com toque) e na bateria. Ressalvas:
- **Setores de fim de linha:** não há quadro com esses cards hoje (Estoque é lista; Pedidos em aguardo e ROTAS têm tela própria). A regra vale no banco e na janela do card.
- **Ao vivo:** o sinal é o do quadro do setor, o mesmo de sempre.
- **Não visto:** tablet Android de verdade (só o tamanho e o toque simulados); foto HEIC real; as capas com os dados reais (o banco de produção ainda não tem a atualização). Contra o banco de produção, só leitura: a montagem final abriu um PDF real de 14 folhas.

**Revisão r1 (rodada 2):** consertado o zoom da imagem em tela cheia — voltar a 100% põe a foto no lugar e fechar a pinça não troca de arquivo. Na revisão r2 (rodada 3), o mesmo para a roda do mouse. O conserto vale também para as fotos do chat. O banco não mudou.

**Olhar no primeiro PDF novo depois de ligar:** o envio da miniatura ao armário de verdade só foi provado no banco local. Se falhar, o anexo entra igual e a capa fica no quadro "PDF".

## 5. Desempenho

Quadro e janela: 1 leitura + 1 ida ao armário. JS inicial 239,4 → 239,5 KB. Deslocamento da tela 0,00005. Banco ×100: a capa soma ~4 ms ao quadro (56 → 61 ms; já passava de 50 antes, num volume que a fábrica não tem). Nenhum relógio buscando dado.

## 6. Decisões para o dono (provisórias)

[[D-528 - A capa do card a regra quem muda e nunca no PCP|D-528]] · [[D-529 - A janela do card mostra os anexos direto|D-529]] · [[D-530 - A miniatura nasce no aparelho e o PDF antigo ganha ao abrir|D-530]] · [[D-531 - O visualizador dos anexos o que entrou e o que ficou de fora do Trello|D-531]]

## 7. Ficou pendente

- **Sugestão:** um botão para esconder as capas do quadro, se ele ficar alto demais no dia a dia.
- O comprovante do entregador continua sem miniatura (fora do escopo; não aparece em capa).
- O botão voltar do celular não fecha só o visualizador.

## 8. O cofre

`verificar.mjs --gerar` e depois `verificar.mjs`: **✅ zero erro** (14 avisos, nenhum de nota desta sessão); camada 1 em 31,7 de 40 KB; 0 ligação quebrada em nota viva.
