---
titulo: Diário — SESSAO-99 · "Menos comprados" só com o catálogo
tipo: execucao
data: 2026-12-28
atualizado: 2026-12-28
tags: [execucao, sessao-99, area/comercial]
---

# 📓 Diário — SESSAO-99 · "Menos comprados" só com o catálogo

Demanda: [[SESSAO-99 - Menos Comprados So com o Catalogo]] · handoff: [[handoff_2026_12_28_sessao99_menos_comprados_so_catalogo]] · mapa: [[MOC - Comercial]].
Fila do Escritório, worktree própria, ramo `sessao-99-menos-comprados-so-catalogo`, nascido da `origin/main` `2ffb2925` (conferida em 28/12 ~21:40: a main não andou). Nada aplicado, nada publicado. Número 99 livre (92–98 com outras sessões/mesas).

## Leitura
Camada 1 (CLAUDE.md + Regras de Ouro), a demanda 2×, [[MOC - Comercial]], a atualização 86 (`20261016110000_plt_comercial_tela_pronta.sql`), as versões vivas de `fn_comercial_vendas_de` (87, sem o excluído no Tiny) e `fn_dashboard_top_items_overall` (permissões, `20261211120000`), a 83 (o modelo de dado derivado com gatilhos próprios), a nota do banco dos produtos (Integração Tiny), [[PLT - Como Funcionam as Permissoes]], o trecho dos itens no Dicionário, Telas (seção 3), Débito (DT-BD3, DT-G9) e Legado.

## Decisões técnicas
- **Onde nasce a conta:** gatilho novo em `plt_comercial_vendas` (a venda pronta), não em `pedidos`. A base fica igual à do quadro de hoje por construção: os mesmos pedidos (o excluído no Tiny já sai lá), a mesma data e o mesmo nome (o nome de cada item sai de `itens_comprados` pela `fn_comercial_itens_nomes`, item a item — conta o mesmo que `item_nomes`). O código vem de `pedidos.raw->itens[ord-1]->item->>codigo` (a mesma posição: `itens_comprados` é montado na ordem de `raw->itens`). `id_produto` não serve (conta da loja). Nenhuma função antiga recriada.
- **À prova de falha:** o gatilho chama `fn_comercial_cat_refazer` num bloco próprio; erro → `plt_comercial_itens_cat_pendentes`; a próxima gravação de venda refaz até 3 por vez (5 tentativas). Não deu para usar a `plt_comercial_pendentes` da 86: o `fn_comercial_refazer_pedido` apaga a linha do pedido no fim, o que apagaria a anotação.
- **O que guarda:** detalhe por item (desfazer exato; a "última venda" recontada quando a mais recente some), a conta por (mês, código, nome) com a linha `tudo`, e — depois do primeiro ensaio — a conta por (mês, código) sem personalizado ([[Memoria - Desempenho e Tempo Real#A-420|A-420]]).
- **A regra na leitura** (`fn_comercial_cat_classificar`, a inteira; `fn_comercial_cat_catalogo`, o caminho curto para meses inteiros). Nome normalizado = minúsculas, sem acento, só letras e números. Desempate de nome repetido: com código, depois código mais curto/menor, depois `tiny_id`. Produto repetido no mesmo código: o móvel, depois o menor `tiny_id`.
- **Regra 5 alcança o inativo e o apagado no Tiny** vendidos nos últimos 90 dias (o código deixou de estar no cadastro ativo) — a leitura literal da demanda; registrado em [[D-832 - Codigo fora do cadastro entra se vendeu nos ultimos 90 dias|D-832]].
- **Página por deslocamento** (lista agregada inteira a cada chamada; cursor não economiza), 30, teto 100. A lixeira manda as chaves escondidas e pede só a primeira página, do tamanho que estava na tela (`primeiraPagina`), para não perder o "Mostrar mais" e continuar em 1 leitura por gesto.
- **"Todos"** = a lista de antes, da leitura de antes (o fundo da lista do "Mais comprados", que já veio) — nenhuma leitura nova; "Mostrar mais 30" corta mais da mesma lista. A lixeira dela é por nome, como hoje.
- **Tela:** `Selecao` e `Dica` da casa; a lixeira visível em tela de toque (`[@media(hover:hover)]` em vez de `sm:`, que escondia no tablet); a barra pelo maior da própria lista (DT-G9). O balão da explicação ancorado no cabeçalho do quadro (ancorado no quadro, ele abria embaixo, atrás do quadro seguinte — os quadros têm `transform`).

## Arquivos
`supabase/migrations/20261228200000_plt_99_menos_comprados.sql` · `supabase/testes/blocos/sessao-99-menos-comprados.mjs` (+ a linha na `testar-migrations.mjs`) · `supabase/testes/ensaio-s99.mjs` · `src/comercial/data/queries.ts` (`useMenosCompradosQuery`) · `src/comercial/components/Dashboard/MenosCompradosQuadro.tsx` (novo) · `TopItemsPanel.tsx` (o quadro "Mais" intacto; o "Menos" virou o componente novo).

## Ensaio ×100 (banco local PGlite; `node supabase/testes/ensaio-s99.mjs 100`)
Volume: 1.085 nomes × 100 na linha `tudo` + 12 meses de 200 × 100 = 348,5 mil linhas na conta; 1.200 produtos.
| Lista | antes do caminho curto | com o caminho curto |
|---|---|---|
| Só catálogo · um mês | p95 326 ms | p95 128 ms |
| Só catálogo · período inteiro | p95 1.055 ms | p95 222 ms |
| Personalizados e avulsos · período inteiro | p95 1.217 ms | 1,2–2,5 s (máquina disputada) → **dívida** |
| Não vendeu nada · um mês | p95 414 ms | p95 238–260 ms |
O PGlite é várias vezes mais lento que o Postgres (a leitura de 1.200 produtos sozinha custa 1,5–20 ms nele). O Docker da máquina não estava ligado: sem medida em Postgres de verdade aqui; a medida em produção (só leitura, `explain analyze`) está no handoff.

## Erros e como foram resolvidos
- [[Memoria - Git Shell e Windows 2#E-531|E-531]]: o `replace` do JS com `$$` no texto novo quebrou o `as $$` de uma função → troca por fatias.
- [[Memoria - Git Shell e Windows 2#E-530|E-530]]: `cd` na própria mesa no começo dos comandos (reincidência da E-74), sem estrago.
- O teste do inativo/apagado esperava "fora"; pela regra 5 eles entram (vendidos há pouco) — o teste é que estava errado.

## Comandos
`node supabase/testes/so-bloco.mjs sessao-99-menos-comprados.mjs` (verde) · `npm run test:banco` — 1ª rodada: 1 falha de tempo num bloco antigo (a lista "sem programação", 324 ms contra o teto de 300, com vitest, build e o navegador rodando junto) e, nas provas, o espião reprovou as 4 tabelas novas ("sem tabela nova") → entraram na lista "de outra frente" da prova, como as da 83; 2ª rodada **verde** (3820 conferências; a mesma lista em 295 ms; permissões 207, espião 109, escrita 38) · `npx vitest run` (215 arquivos, 1.957 testes verdes) · `npm run lint` (limpo) · `npm run build` (JS inicial 208,7 KB; pedaço do Dashboard comercial 17,4 KB comprimido).
