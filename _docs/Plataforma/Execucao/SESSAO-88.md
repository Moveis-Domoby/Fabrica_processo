---
titulo: "Diário — SESSAO-88 (Fábrica › Produtos: o pacote do móvel e a porta do FACTORY)"
tipo: diario
data: 2026-12-22
atualizado: 2026-12-22
tags: [diario, sessao-88, area/produtos]
---

# 📓 SESSAO-88 — diário

Demanda: [[SESSAO-88 - Produtos - Pacote do Movel e Porta do Factory]] · handoff: [[handoff_2026_12_22_sessao88_produtos_pacote_do_movel]] · mapa: [[MOC - Produtos]] · executada pela fila do Escritório em 22/12/2026 (sem o dono na conversa), na mesa `sessao-88-produtos-pacote-do-movel` (base: `origin/main` = `df0b573`, a publicação da 72b). Número 88 livre (a 83 reservada; a 86 e a 87 existem como ramos).

## Leitura
Camada 1 (CLAUDE.md, Regras de Ouro), o pedido duas vezes, os anexos (o contrato inteiro, o formato da forma 3D, o catálogo), `regras-revisor.md`, [[PLT - API Aberta]], [[PLT - Como Funcionam as Permissoes]], a nota do banco da tabela `produtos` e a das chaves da API; os reportes da 86 e da 87 (para os números: a 86 vai até D-694, E-462, A-361 → esta usa **D-700…D-718, E-470, A-370…A-371**). Código: a função `api`, `plt_chaves_api` (o check sem nome `plt_chaves_api_escopo_check`), `telas.ts`, `catalogo.ts`, `pedacos.ts`, `App.tsx`, `rotulos.ts`, `ClassificacaoProdutos`, `AdminApi`, o gerador das permissões, o espião (`fn_espiao_tabelas` viva = a da 82b), os blocos de teste da 82b/82d.

## Decisões técnicas
1. **Um arquivo só para as regras**: `supabase/functions/_shared/pacote-do-movel.ts` (TypeScript que só usa sintaxe apagável — o Deno, o Vite/Vitest e o Node 26 o importam direto). Tem o validador, a impressão digital (JSON canônico + SHA-256), o resumo, a compactação (`CompressionStream`), o **caminho da gravação** (`receberPacote` com uma "porta" de banco + armário) e a porta de verdade (`portaDoSupabase`) usada pela função e pela carga.
2. **Ordem da gravação**: valida → `plt_fn_modelo_conferir` (novo/repetido/conflito) → sobe o pacote (e a miniatura) → `plt_fn_modelo_receber` (com trava por código) → se a linha falha, apaga o que subiu agora. O caminho do arquivo é o conteúdo (código, versão, 16 letras da impressão): reenviar reaproveita; "já existe" no armário vale como subido.
3. **Carga inicial = versão 0** (D-702): senão a 1ª exportação do FACTORY (versão 1, mesmo código) dava 409. A carga pula (409 = "o FACTORY já mandou").
4. **"Pacote de teste" = `origem.instalacao = "teste"`** (o contrato não dizia como marcar — D-703).
5. **Situação pelo resumo**: com peças = pendente; sem peças = rascunho.
6. **Projeção por gatilho** (M-13): nome, linha, situação, foto, versões pendente/aprovada/última e a contagem de ligados em `plt_modelos`.
7. **Unir**: a versão do código novo muda de modelo (a trava só deixa com `plt.modelo_unir`); o código novo ganha `unido_a_id` e os envios seguintes caem no destino. A versão que só sobe é contada por `codigo_recebido`.
8. **Limite**: 20 POST por minuto por chave, contados no próprio registro (`plt_logs_atividade`, ação `modelo_api`, pelo índice `(acao, criado_em)`).
9. **Miniatura no armário público** `plt-imagens` (D-704): a lista não precisa assinar links.
10. **Sugestão pelo nome**: `fn_modelo_nome_normal` (sem acento, sem medidas com ou sem espaço, "3PT" = "3 portas") × `fn_produto_sem_cor` (do primeiro " -" em diante sai). O mais parecido pelo índice **GiST** (`<->`, A-370), nota mínima **0,5** (com 0,35 vinham "Cantinho do café → Mesa Industrial"; medido com os 205 móveis reais).
11. **Escopo**: `supabase/functions/api/escopo.ts`, puro e testado (os seis casos e os antigos).
12. **Área nova do cofre** `produtos` (o verificador: `scripts/cofre/areas.mjs` e `ONDE_LER`), grupo novo `produtos` no catálogo de permissões; as listas de prefixos das provas (`provas.mjs`, `inventario.mjs`, `catalogo.test.ts`) ganharam `produtos`.

## Arquivos
- Banco: `supabase/migrations/20261222100000_plt_88_catalogo.sql` (gerado; o `ARQ_CATALOGO` do gerador aponta para ele), `20261222110000_plt_88_modelos.sql`; bloco `supabase/testes/blocos/sessao-88-modelos.mjs` (no fim da bateria).
- Função: `supabase/functions/api/index.ts` (rotas `/modelos`), `supabase/functions/api/escopo.ts`, `supabase/functions/_shared/pacote-do-movel.ts`.
- Tela: `src/paginas/ProdutosModelos.tsx`, `src/produtos/` (api, formatar, componentes: AbaModelos, AbaProdutosTiny, DetalheDoModelo, LigarProdutos, UnirModelo, comuns), `telas.ts`, `pedacos.ts`, `App.tsx`, `rotulos.ts` (7 rótulos + a tela), `AdminApi.tsx` e `admin/api.ts` (a opção "Só modelos (FACTORY)").
- Roteiros: `scripts/produtos/exemplo-pacote-v1.json` (270 KB; impressão `5c7f58a2…`), `scripts/produtos/carga-inicial-factory.mjs` (`--seco`, `--anexos`).
- Vitrine: `vite.vitrine88.config.ts` + `vitrine-s88/` (`npx vite --config vite.vitrine88.config.ts --port 5188`, com `ANEXOS_88=<pasta dos anexos>`).

## Erros e como foram resolvidos
- `record "v_ult" is not assigned yet` (plpgsql) na lista: trocado por duas variáveis simples.
- A carga depois do exemplo dava 409 no `8ed8c55b` → a carga vira versão 0 (D-702) e o bloco roda a carga antes do exemplo (a ordem real).
- Produtos do Tiny ×100 a **45 s** (GIN + `%` comparando milhares por linha) → GiST + `<->` e o nome normalizado só nas linhas da página: **117 ms** (A-370).
- O guarda dos botões reprovou a página por um `.delete(` do `URLSearchParams` → a troca de aba virou `setParametros({...})`.
- `peso_kg` repetido num teste (tsc) e um `quando` exportado junto com componentes (lint) → arquivo `formatar.ts`.
- A prova das permissões não via `produtos.*` como usado pelo banco (a lista de prefixos) → `produtos` nas três listas.
- Vitrine: campo de busca espremido, resumo repetido na 1ª versão, janela de confirmação com o corpo vazio, "versão 0" na lista → corrigidos (A-371).
- **E-470**: um `cd` (reincidência) e duas trocas por `node -e` com crase quebradas pelo Bash.

## Testes (o fim)
- `tsc -b`, `npm run lint`: limpos. `npm test`: 207 arquivos, **1.838 testes** verdes (antes das últimas trocas de tela; rodado de novo no fim — ver o reporte).
- Bloco do banco da 88: **59 provas verdes** (só o bloco). A bateria inteira: ver o reporte.
- Build: JS inicial **241,0 KB** comprimidos (teto 250); a tela num pedaço próprio (`ProdutosModelos`, 29,7 KB / 8,3 KB comprimidos).

## Ensaio ×100 (banco local, PGlite)
7.070 modelos, 30.407 versões, 21.400 móveis do Tiny: as três tabelas crescem **~48 MB** (1,6 KB por versão com os índices) → no tamanho real (÷100) **~0,5 MB** (meta < 5 MB). p50: lista 18 ms · esperando 18 ms · busca 22 ms · página seguinte 18 ms · detalhe 4 ms · produtos do Tiny 117 ms (1ª página, com as contas) e 276 ms (busca "só sem modelo") — dívida registrada (a tabela da integração não tem índice de nome). O plano da lista "esperando" usa o índice parcial.

## A cobertura (os 205 móveis ativos do Tiny, lidos em 22/12 pela tela de classificação, só leitura)
Rodada no banco local com a carga dos 69 rascunhos e os 205 nomes reais (`plt_fn_modelos_cobertura`): **97 ganham sugestão** (29 modelos diferentes), **108 ficam sem nada**, 0 ligados. A lista vai no handoff. A sugestão erra em alguns (ex.: "Armário Baixo 2 portas" → "Armário Aéreo 2PT"; "Mesa executiva industrial" → "Mesa Industrial") — é por isso que nunca liga sozinha.

## Junção com a 86 e a 87
Nenhum arquivo de código delas foi trazido. Pontos de contato (mudança mínima aqui): `telas.ts` (1 linha), `pedacos.ts` (1), `App.tsx` (2), `rotulos.ts` (7 rótulos + 2 telas + o prefixo `modelo_` no grupo das integrações), `catalogo.ts` (1 grupo + 3 linhas), `AdminApi.tsx`/`admin/api.ts` (1 opção, 1 tipo). A 87 tira a tela "API e integrações" e põe o formulário da chave em Integrações: na junção, a opção "Só modelos (FACTORY)" vai junto para o formulário novo. **O catálogo de permissões é gerado**: se a 86 ou a 87 mudaram o catálogo, na junção cada uma tem o seu arquivo — rode `node scripts/permissoes/gerar.mjs` de novo com o arquivo da última (a 88, 22/12). A `fn_espiao_tabelas` é recriada aqui da versão da 82b + 3 linhas: se a 86/87 também a recriarem, junte as listas.

## Rodada 2 (review r1, 22/12)
- **A prova do detalhe dependia dos anexos**: sem a pasta dos anexos (outra mesa), a carga usa 69 pacotes sintéticos e o `8ed8c55b` não estava entre eles, então o detalhe tinha 2 versões e não 3. Agora o primeiro pacote sintético tem o código e o nome do Armário Multiuso do exemplo: a versão 0 dele existe com ou sem os anexos. As outras provas que usam esse código (a sugestão, a situação, a recusa) passam a valer também sem os anexos.
- **O tempo da aba Produtos do Tiny no ×100 ficava no limite** (o revisor mediu 510 ms com a máquina carregada; eu, 276 ms). O custo era a sugestão: uma busca do "mais parecido" por linha (~2,5 ms cada no banco local, 51 linhas). Agora a sugestão é calculada **uma vez por nome distinto da página** (as cores do mesmo móvel têm o mesmo nome sem a cor). Medido à parte com os nomes reais do catálogo ×100: 1ª página 149 → 78 ms; busca "sem modelo" 198 → 98 ms. Na bateria (sem os anexos, nomes sintéticos): **85 ms e 76 ms** (teto da prova: 300 ms, o "nenhuma > 300 ms" da lei).
- **A bateria inteira rodou sem os anexos** (`env -u ANEXOS_88 npm run test:banco`, nada à mão): TUDO VERDE, PERMISSÕES VERDES (207), ESPIÃO VERDE (109), VARREDURA DE ESCRITA VERDE (38). Na rodada 1 eu tinha rodado com `ANEXOS_88` apontando para a pasta principal.
- O handoff: gerar o catálogo de novo na junção virou **passo obrigatório** (a 86 mudou o catálogo); a versão 0 que fica "Rascunho" no histórico foi para a D-702 e para "Aguardando decisão".
