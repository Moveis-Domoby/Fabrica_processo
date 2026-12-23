---
titulo: "Handoff — 2026-12-23 · SESSAO-89 (Fábrica › Produtos: o visualizador 3D)"
tipo: handoff
data: 2026-12-23
atualizado: 2026-12-23
tags: [handoff, sessao, sessao-89, area/produtos, 3d]
---

# 📋 Handoff — 23/12/2026 · SESSAO-89

Demanda: [[SESSAO-89 - Produtos - Visualizador 3D]] · diário (o detalhe técnico e as medidas): [[SESSAO-89]] · mapa: [[MOC - Produtos]] · banco: [[Banco - Produtos e Modelos]] · contrato: [[PLT - Pacote do Movel (contrato com o Factory)]].

## 1. O que o dono pediu
17/12: "nessa rota produtos abre o visualizador 3D com todos os níveis de detalhes criados dentro do factory"; 23/12, 06:45: "continuar a implementação da biblioteca 3d"; 23/12, 10:50: "Carregar os 5 já". **Etapa 1 de 6.**

## 2. O que foi feito
- **A forma 3D num arquivo próprio:** ao receber um pacote com forma, ela vai também para um arquivo compactado só dela; a versão guarda onde está. A tela do 3D baixa só esse arquivo (dezenas de KB), nunca o pacote inteiro. Só quem tem "ver modelos" lê; o visitante nunca.
- **O visualizador** (WebGL puro, escrito no sistema a partir do comportamento do FACTORY — nada copiado), no endereço próprio `/fabrica/produtos/modelos/<código>/3d` (tela cheia, fora do menu; `?versao=` e `?peca=`): chapas, furos, fitas, ferragens, perfis, sapatas, vidro e arestas; girar na mesma distância, pinça e rodinha, andar com dois dedos ou botão direito/Shift, Centralizar, câmera de 20°, Explodir, Raio-x, 1 toque marca a peça e as iguais (nome, medidas, material, quantas), 2 toques abrem porta e gaveta, dobradiça como no SketchUp, lista de peças recolhível. Sem WebGL ou com arquivo quebrado: a foto e o aviso.
- **Onde aparece:** "Ver em 3D" no detalhe do modelo e "ver 3D" em cada versão com forma; o selo "3D" e o filtro "Com 3D" na lista; "Ver em 3D" na aba Produtos do Tiny.
- **A carga do 3D dos 5** (roteiro com `--seco`, confere as medidas com folga de 15 mm, rodar de novo não muda nada). Rodada no ensaio local; em produção, pelo publicador.

![Lista com 3D](imagens/sessao89/01-lista-filtro-com-3d.png) ![Detalhe](imagens/sessao89/02-detalhe-ver-em-3d.png)
![Peça e iguais](imagens/sessao89/04-toque-marca-peca-e-iguais.png) ![Porta aberta e dobradiça](imagens/sessao89/06-girar-e-aproximar-dobradica.png)
![Explodir](imagens/sessao89/07-explodir.png) ![Raio-x](imagens/sessao89/08-raio-x.png) ![Peças](imagens/sessao89/10-lista-de-pecas.png)
![Gaveta](imagens/sessao89/15-balcao-gaveta-aberta.png) ![Basculante](imagens/sessao89/14-nicho-basculante.png)
![Celular](imagens/sessao89/16-celular-390-peca-pelo-endereco.png) ![Pinça](imagens/sessao89/17-celular-pinca-e-dois-dedos.png) ![Tablet](imagens/sessao89/18-tablet-768-explodido-e-pecas.png)
![Sem 3D](imagens/sessao89/19-sem-3d-aviso-com-foto.png) ![Sem WebGL](imagens/sessao89/21-sem-webgl-foto-e-aviso.png) ![Quebrado](imagens/sessao89/22-forma-quebrada-aviso.png) ![Tiny](imagens/sessao89/23-produtos-do-tiny-ver-em-3d.png)

## 3. Como testar, passo a passo (depois de ligado — item 6)
1. **Fábrica › Produtos › Modelos**, toque **Com 3D**: aparecem os 5 (Armário Multiuso, Balcão 2PT_4GAV, os dois Closets, o Nicho), cada um com o selo "3D".
2. Abra o **Armário Multiuso** → **Ver em 3D**. O móvel aparece inteiro, com o selo "Rascunho · retrato da carga inicial" no canto.
3. Arraste para girar: ele gira sem aproximar nem afastar. Rodinha (ou pinça no tablet): aproxima. Shift + arrastar, botão direito ou dois dedos: anda com o móvel. **Centralizar** devolve.
4. **Um toque numa porta:** as duas portas ficam laranja; em cima aparece "Chapa porta vertical · 1.651 × 310,5 × 15,5 mm · BRANCO TX · 2 iguais".
5. **Dois toques na porta:** ela abre; aproxime da dobradiça: o caneco foi com a porta, o braço ficou na lateral. Dois toques de novo: fecha.
6. Arraste **Explodir**: as peças se separam (e a distância não muda). **Raio-x**: o interior à vista.
7. **Peças (15)**: a lista com medidas, material e quantidade; toque em "Prateleira": as 4 iguais ficam marcadas no 3D.
8. Abra o **Balcão** e dê dois toques numa gaveta: ela sai. O **Nicho**: dois toques na porta basculante.
9. No tablet do galpão: o mesmo, com os dedos.
10. Aba **Produtos do Tiny**: o móvel ligado a um desses modelos mostra **Ver em 3D**.
11. Um modelo sem 3D pelo endereço direto (troque o código no endereço): a foto e "Este modelo ainda não tem 3D…".

## 4. Critérios de aceite
- ✅ Pacote com forma pela porta (ensaio): o arquivo da forma à parte e o caminho na versão; sem forma, nada muda (bateria).
- ✅ A guarda barra toda mudança no conteúdo; a forma só entra uma vez, só na carga inicial (seis casos na bateria).
- ✅ "Ver modelos" abre; sem ela, nem a tela, nem a porta, nem o arquivo; visitante nunca (bateria + vitrine com a regra de verdade).
- ✅ "Ver em 3D" no detalhe, "ver 3D" por versão, o selo e o filtro "Com 3D", "Ver em 3D" na aba do Tiny (prints 01, 02, 23).
- ✅ `?versao` e `?peca` (print 16; versão inexistente → aviso); sem 3D → aviso com a foto (print 19).
- ✅ A versão que vale: aprovada; sem ela, a mais nova com 3D e o selo (bateria + prints).
- ✅ Nos 5 móveis: girar, pinça, andar, centralizar, 20°, explodir, raio-x, marcar com as iguais, 2 toques em porta e gaveta, dobradiça, lista (prints 03–18). ⚠️ **Vídeo:** não gravado (o navegador da fila só tira prints); os gestos de celular e tablet foram provados com toques simulados de dois dedos e medidos.
- ✅ Sem WebGL: a foto e o aviso, sem erro no console (print 21). Arquivo quebrado: "Não deu para abrir o 3D deste modelo" (print 22).
- ✅ A carga no ensaio põe a forma nos 5; de novo, nada muda; a forma trocada é recusada pelas medidas.
- ✅ JS inicial igual (+114 bytes); o pedaço do 3D 13 KB compactado (teto 60); abrir custa 1 leitura (do detalhe) ou 2 (endereço direto); tempos nos 5 no diário.
- ✅ Fechar solta a memória: 10 ciclos, contexto e bloco voltam a zero, a tela de desenho sai da página.
- ✅ `tsc`, lint, testes (1.920), build e a bateria do banco (ver o reporte da fila).

## 5. Decisões
Do dono (vigentes): [[D-719 - O 3D mora em Fabrica Produtos com todos os niveis de detalhe|D-719]] · [[D-720 - Carregar ja o 3D dos 5 moveis que tem forma pronta|D-720]].
⏳ Provisórias (para o dono confirmar): [[D-721 - A forma 3D e guardada tambem a parte|D-721]] (a forma à parte; quem lê pela regra do armário) · [[D-722 - Qual 3D aparece a aprovada sem ela a mais nova com 3D|D-722]] (inclui o caso "aprovada sem forma e rascunho com forma" → mostra o do rascunho com o selo) · [[D-723 - Quem ve o 3D quem tem ver modelos|D-723]] · [[D-724 - O visualizador do sistema e reescrito em WebGL puro|D-724]] · [[D-725 - O endereco proprio do 3D com a peca marcada pelo endereco|D-725]] · [[D-726 - A excecao na guarda da versao por a forma onde nao havia|D-726]].

## 6. A ordem de ligar (para o publicador)
**Ligada pela fila em 23/12/2026 à tarde, fora da janela, com o OK do dono no chat ("pode publicar agora", por volta das 16:00).** **Só entre 22h e 5h** (fora disso: "fora da janela"). Antes: trazer a main mais nova para a frente e rodar o portão de novo (lint, testes, build, `npm run test:banco`). Uma sessão por vez. **Ordem: banco → função da API → site → carga do 3D.**

**1 · Banco** — ✅ ligado pela fila em 23/12/2026 16:26 (antes e depois iguais: 69 versões, 87 ligações, 627 produtos do Tiny, 0 chaves, cargos e usuários iguais; coluna nova vazia; guarda com a exceção; regra do armário criada). `--so 20261223100000_plt_89_forma3d.sql`. Só estrutura (coluna nova vazia, índices, guarda, funções, regra do armário); **nenhum dado gravado, mudado ou apagado**. Conferências **antes e depois** (só leitura — tudo igual, salvo o indicado):
```sql
select count(*), md5(string_agg(id||':'||modelo_id||':'||codigo_recebido||':'||versao||':'||situacao||':'||origem||':'||impressao||':'||arquivo_caminho||':'||coalesce(foto_caminho,'')||':'||md5(resumo::text), ',' order by id)) from public.plt_modelo_versoes;
select count(*), md5(string_agg(modelo_id||':'||produto_tiny_id, ',' order by modelo_id, produto_tiny_id)) from public.plt_modelo_produtos where desligado_em is null;  -- 87 em 23/12
select count(*), md5(string_agg(tiny_id::text||':'||md5(coalesce(raw::text,''))||':'||coalesce(tipo_estoque,''), ',' order by tiny_id)) from public.produtos;
select escopo, revogada_em is null as ativa, count(*), md5(string_agg(id::text||hash, ',' order by id)) from public.plt_chaves_api group by 1,2 order by 1,2;
select md5(string_agg(id::text||':'||array_to_string(permissoes, ','), ';' order by id)) from public.plt_cargos;
select md5(string_agg(id::text||':'||array_to_string(permissoes_efetivas, ','), ';' order by id)) from public.plt_usuarios;
```
Depois, também: `select count(*) from plt_modelo_versoes where forma3d_caminho is not null` = **0**; `select count(*) from plt_modelos` = 69 (igual); a guarda com a exceção: `select prosrc ~ 'carga_inicial' from pg_proc where proname = 'fn_modelo_versao_guarda'` = true; a regra: `select count(*) from pg_policies where schemaname='storage' and policyname='plt_modelos_forma3d_ler'` = 1; a varredura das funções de regra (E-391) em zero.

**2 · Função da API** — ✅ ligada pela fila em 23/12/2026 16:26 (sem chave: /api/modelos e /api/setores = 401; nenhuma chave criada). publicar `api` (leva `../_shared/pacote-do-movel.ts` e o novo `../_shared/forma3d.ts`). Conferir: sem chave em `/functions/v1/api/modelos` → 401 (como antes). **Não criar chave nenhuma.**

**3 · Site** — ✅ enviado à main pela fila em 23/12/2026 ~16:30. por último entre as partes de código.

**4 · Carga do 3D** — ✅ rodada pela fila em 23/12/2026 16:27 (seco: 5 conferidas, 0 recusadas; depois: Gravadas 5; conferido: versões 0 com 3D 5 e sem 64, 0 aprovadas, 87 ligações com o mesmo md5, 5 arquivos em formas/, md5 das versões igual). **dado autorizado pelo dono em 23/12/2026, 10:50 ("Carregar os 5 já")**: grava SÓ o caminho da forma nas versões 0 dos 5 modelos dos anexos e os 5 arquivos no armário privado (+ 5 linhas no registro). Na pasta principal (onde estão os anexos), com as duas variáveis no ambiente, nunca à vista, **uma vez**:
`node scripts/produtos/carga-3d-inicial.mjs --seco --anexos "_escritorio/handoffs/sessao-89-anexos"` (esperado: "Conferidas: 5 · recusadas: 0") e depois sem `--seco` (esperado: "Gravadas: 5"). Conferir:
`select count(*) filter (where forma3d_caminho is not null), count(*) filter (where forma3d_caminho is null) from plt_modelo_versoes where versao = 0` = **5 e 64** · `select count(*) from plt_modelo_versoes where situacao = 'aprovada'` = 0 · as ligações = as 87 de antes (o md5 acima igual) · `select count(*) from storage.objects where bucket_id = 'plt-modelos' and name like 'formas/%'` = **5** · o md5 das versões do item 1 igual (a coluna nova fica fora dele).

**Conferência no ar:** Fábrica › Produtos › Modelos → "Com 3D" = 5. Abra o Armário Multiuso em 3D: gire, explode, dois toques na porta, marque uma peça.

## 7. Desempenho
Abertura do 3D: 1 leitura vindo do detalhe (o arquivo), 2 pelo endereço direto (a porta + o arquivo), 1 na segunda vez (o arquivo vem do cache do navegador). Nenhum relógio. Ensaio ×100: lista 10,7 ms, "Com 3D" 12,3 ms, detalhe 5,4 ms, endereço 2,9 ms; a regra do armário usa o índice. Pedaço do 3D: 13 KB compactado. JS inicial: +114 bytes. Montagem 24–73 ms e toque até 8 ms no computador (o maior, 84 mil triângulos). ⚠️ O JS inicial da main já está em ~250 KB pelo `index.html` (o teto) — não é desta sessão, mas a próxima tela que entrar no inicial passa do teto.

## 8. O cofre
A demanda, a Ordem, este handoff, o diário, D-719…D-726, a nota do banco, o mapa da área e o das sessões, o contrato (a forma à parte e a conferência no formato do visualizador), E-471 e A-372. O resumo do verificador está no reporte da fila.

## 9. Ficou pendente
- **Vídeo curto no celular e no tablet**: a fila não grava vídeo; fazer na conferência no ar, num tablet de verdade (e medir a abertura lá — a meta é < 2 s).
- **A porta pública do QR** (etapa 1b) e a forma dos outros 64 modelos (vêm do FACTORY).

### Aguardando decisão do dono
As provisórias do item 5 — principalmente a regra "qual 3D aparece" no caso de uma versão aprovada SEM forma (hoje mostra o 3D do rascunho mais novo, com o selo "Rascunho").

### Próximo passo sugerido
Ligar (item 6) e abrir os 5 no tablet do galpão; depois, decidir a etapa 1b (o QR da etiqueta abrir o 3D fora do sistema).
