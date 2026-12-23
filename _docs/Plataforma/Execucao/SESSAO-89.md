---
titulo: "SESSAO-89 — diário de execução (o visualizador 3D)"
tipo: execucao
data: 2026-12-23
atualizado: 2026-12-23
tags: [execucao, sessao-89, area/produtos, 3d]
---

# 📓 SESSAO-89 — diário (23/12/2026, fila do Escritório)

Demanda: [[SESSAO-89 - Produtos - Visualizador 3D]] · handoff: [[handoff_2026_12_23_sessao89_produtos_visualizador_3d]] · mapa: [[MOC - Produtos]] · banco: [[Banco - Produtos e Modelos]].

## Leitura
CLAUDE.md, Regras de Ouro, o pedido (2×), o LEIA dos anexos e a nota do formato (anexos da 88), a página do FACTORY (só como referência de comportamento — nada copiado), o handoff da 88, a nota do banco, a atualização da 88 (tabelas, guarda, portas, armário), `pacote-do-movel.ts`, a carga inicial, as telas de Modelos, `telas.ts`, `App.tsx`, `Layout.tsx`, `rotulos.ts`, a bateria da 88 e o guarda do espião (bloco 8). Número 89 livre na Ordem e na fila. Base: `origin/main` = `3b4805f` (a publicação da 88).

## Lista de tarefas (espelha as frentes)
1. Frente 1 — a forma à parte: o validador da forma (`forma3d.ts`), a porta grava o arquivo da forma, a coluna, a guarda com a exceção, a regra do armário, as portas da tela. ✅
2. Frente 2 — o visualizador: montagem, vista, toque, motor, controle, componente, página, rota, catálogo, botões, selo, filtro, aba do Tiny, sem WebGL, forma quebrada, tela cheia. ✅
3. Frente 3 — a carga do 3D dos 5: roteiro com `--seco`, conferência das medidas, idempotente; ensaio local. ✅
4. Bateria do banco, testes, lint, build, vitrine, medidas (pedaço, JS inicial, tempos, memória). ✅
5. Cofre: demanda, Ordem, decisões D-719…D-726, nota do banco, mapa, contrato, lições E-471 e A-372, este diário, o handoff. ✅

## Decisões técnicas
- **Validador da forma** (`supabase/functions/_shared/forma3d.ts`, puro): confere o formato que o visualizador lê (cada índice no lugar, cada número de verdade); campo a mais aceito; `pecas` opcional. Usado pela porta (dentro de `validarPacote`, no lugar da conferência leve da 88), pela carga do 3D e pela tela (antes de desenhar). As 5 formas e o exemplo passam. Mudou a expectativa de um teste da 88: o campo da falha "outra versão" agora é `forma3d.v`.
- **O caminho do arquivo é a impressão da própria forma** (`formas/<código>/v<versão>-<sha256 da forma canônica, 16>.json.gz`): imutável de verdade; a mesma forma, o mesmo caminho (idempotente).
- **Ordem da gravação** (igual à 88): pacote → forma → foto → a linha; falhou a linha, apaga o que subiu agora. A carga do 3D: valida → confere o modelo e as medidas → sobe a forma → põe o caminho; falhou o caminho, apaga a forma subida agora.
- **Quem lê o arquivo: regra no armário** (não endereço assinado): `TO authenticated`, pasta `formas`, `(select fn_pode('produtos.modelos.ver'))` e `fn_forma3d_pode_ler(name)` (o arquivo é de uma versão visível — espião filtra; solto nunca abre). A função tem `execute` para `authenticated` (E-391); a varredura da 69 roda em todas as migrations.
- **"Tem 3D" sem coluna nova em `plt_modelos`**: `exists` com o índice parcial `plt_modelo_versoes_com_3d_idx` (nada que já existe muda; a lista ×100 fica em 10–12 ms).
- **A tela nunca diz "não tem" com 3D**: `buscarDetalheModelo` liga `tem_forma3d` quando a versão tem caminho (o resumo guardado da versão 0 fica imutável no banco).
- **Abrir o 3D**: do detalhe, o caminho vai junto no estado da navegação → 1 leitura (o arquivo). Pelo endereço direto → 2 (a porta `plt_fn_modelo_forma3d` + o arquivo). Segunda abertura: o arquivo vem do cache do navegador (0 leitura de arquivo). Na aba guarda-se o arquivo compactado (os 20 últimos), não o móvel montado (`gcTime: 0` no React Query).
- **O visualizador** (`src/produtos/visualizador3d/`): `montar.ts` (o bloco de pontos, 20 bytes por ponto, as arestas vivas >~25°, as unidades e os seis trechos, os movimentos), `camera.ts` (girar na mesma distância, 20° no lado menor, andar com limite, o toque por triângulo), `motor.ts` (WebGL puro, só desenha quando pedem, `liberar()` com `loseContext`), `controle.ts` (a tela de desenho, os gestos — fora do React, E-471), `Visualizador3D.tsx`, `arquivo.ts` (baixar, descompactar, validar, cache). Cores pelos tokens novos `--dm-3d-marcada` (o laranja aprovado = `--dm-atencao-forte`) e `--dm-3d-fundo`; no tema escuro as linhas viram claras.
- **Tela cheia dentro da casca**: `Layout.tsx` trata `/fabrica/produtos/modelos/<código>/3d` como a tela de altura fixa (como o chat) e recolhe o menu sozinho (como a área de trabalho das automações) — o sino, a setinha e o menu continuam.
- **Vitrine** `vite.vitrine89.config.ts` + `vitrine-s89/` (da 88): carga inicial (anexos da 88), carga do 3D (o roteiro de verdade), o exemplo; o download do armário pergunta ao banco como a pessoa (a regra de verdade). `ANEXOS_88=… ANEXOS_89=… npx vite --config vite.vitrine89.config.ts --port 5189`.

## Arquivos
Banco: `supabase/migrations/20261223100000_plt_89_forma3d.sql` · bateria `supabase/testes/blocos/sessao-89-forma3d.mjs` (+ a linha no `testar-migrations.mjs`). Compartilhado: `supabase/functions/_shared/forma3d.ts`, `pacote-do-movel.ts` (forma à parte, `carregarForma3d`, `portaDaCarga3dDoSupabase`). Roteiro: `scripts/produtos/carga-3d-inicial.mjs`. Tela: `src/produtos/visualizador3d/*`, `src/paginas/ProdutosModelo3D.tsx`, `src/produtos/api.ts`, `AbaModelos.tsx`, `DetalheDoModelo.tsx`, `AbaProdutosTiny.tsx`, `src/App.tsx`, `src/permissoes/telas.ts`, `src/auditoria/rotulos.ts`, `src/componentes/Layout.tsx`, `src/estilos/tokens.css`. Testes: `src/produtos/visualizador3d/visualizador3d.test.ts`, `src/produtos/pacoteDoMovel.test.ts`.

## Erros e como foram resolvidos
- `tsc`: `f.malhas` perdeu o estreitamento dentro do `forEach` → usa o tamanho já conferido.
- Lint do React (10 erros: refs escritos na renderização, mutação da cena memorizada) → o controle fora do React (E-471).
- Escape de barra invertida sumiu numa edição pelo Bash (E-9) → as expressões das rotas editadas pela ferramenta de arquivo.
- Primeira medida do JS inicial deu +50 KB → a cópia da main foi construída sem `.env.local`; refeita no mesmo ambiente: +114 bytes (A-372).
- A bateria inteira reprovou 1: a prova da 88 exige que toda função interna `fn_modelo*` seja privada, e a função da regra do armário PRECISA executar para quem está logado (E-391) → renomeada para `plt_privado.fn_forma3d_pode_ler` (fora do grupo; a prova da 88 continua valendo para as outras).
- Na vitrine, o teste "sem WebGL" ficou preso na aba (script de início) → fechar e reabrir o navegador antes dos testes seguintes.

## Medidas
- **Pedaço do 3D:** `ProdutosModelo3D-*.js` 35,1 KB (13,0 KB compactado; teto 60).
- **JS inicial:** main 255.853 bytes compactados × ramo 255.967 (+114 bytes — a rota preguiçosa e o catálogo). Nenhum código do 3D no inicial (conferido no pacote). Observação: o inicial da main já está em ~250 KB pelo `index.html` (o teto) — não é desta sessão.
- **Tempos (Node, sem a placa de vídeo):** Closet 4GAV-3NI-2CAB 83.928 triângulos, monta 29 ms, toque 5,4 ms · Closet 4GAVETÕES 79.356, 28 ms, 3,3 ms · Armário Multiuso 67.704, 60 ms, 5,3 ms · Balcão 56.792, 43 ms, 4,0 ms · Nicho 16.494, toque < 1 ms. **No navegador (computador):** montagem 24–73 ms, desenho de um quadro 0,1–0,4 ms, toque 0,7–8 ms; abrir pelo endereço (página inteira, modo de desenvolvimento) 290–480 ms. Tablet médio: não havia aparelho; estimativa pela proporção ~3–4× → < 2 s.
- **Memória:** 10 aberturas e fechamentos seguidos na mesma aba: depois de cada fechamento, contextos vivos 0, blocos vivos 0, nenhuma tela de desenho na página; a memória da página oscilou entre 27 e 68 MB sem subir.
- **Leituras:** do detalhe 1 (o arquivo); pelo endereço 2; de novo 1 (só a porta; o arquivo veio do cache).
- **Ensaio ×100:** ver a nota do banco.
