---
titulo: "Handoff — 2026-12-22 · SESSAO-88 (Fábrica › Produtos: o pacote do móvel e a porta do FACTORY)"
tipo: handoff
data: 2026-12-22
atualizado: 2026-12-22
tags: [handoff, sessao, sessao-88, area/produtos]
---

# 📋 Handoff — 22/12/2026 · SESSAO-88

Demanda: [[SESSAO-88 - Produtos - Pacote do Movel e Porta do Factory]] · diário (o detalhe técnico): [[SESSAO-88]] · mapa: [[MOC - Produtos]] · contrato: [[PLT - Pacote do Movel (contrato com o Factory)]].

## 1. O que o dono pediu
"Converter a biblioteca [do FACTORY] em um modelo completamente otimizado para caber bem leve dentro do banco", com o FACTORY e o sistema independentes, conversando por uma porta; o modelo que chega "aprova no sistema"; e (22/12) "manda pra fila a primeira parte já da implementação completa". Esta é a **etapa 0 de 6**: o pacote, a porta, a área Produtos e a ligação com o Tiny.

## 2. O que foi feito
- **O contrato do pacote do móvel** no cofre, igual ao anexo, com o que precisou ser fixado no fim da nota; o **exemplo válido** para o Parizot em `scripts/produtos/exemplo-pacote-v1.json` (o Armário Multiuso com a forma 3D).
- **A porta do FACTORY**: manda o pacote e consulta a situação. Chave própria "só modelos": não lê nem mexe em mais nada, e as chaves antigas não entram nela. O mesmo pacote duas vezes não duplica; versão só sobe; o pacote inteiro vai compactado para um armário privado e o banco guarda só um resumo de poucos KB; envios demais (20 por minuto) esperam; toda chamada vai para o registro (nunca o corpo).
- **Fábrica › Produtos › Modelos** (tela nova): a lista (50 por vez, "Ver mais"), a busca, os filtros, quantos esperam aprovação; o modelo aberto com o resumo, as versões, os produtos ligados e **o que muda** da versão esperando para a aprovada; **Aprovar** (pergunta antes), **Recusar** (motivo obrigatório, que o FACTORY lê), **Ligar produtos** (as cores, várias de uma vez), **Desligar** (pergunta antes), **Unir** (código novo de um móvel que já existe). A aba **Produtos do Tiny** mostra os móveis com o modelo ou "sem modelo" e a **sugestão pelo nome**, que a pessoa confirma.
- **A carga inicial** dos 69 modelos da pasta DOMOBY como rascunhos (sem peças), pelo mesmo caminho da porta; rodar de novo não duplica.
- **Permissões novas** (ver; aprovar e recusar; ligar e desligar): só o Admin completo e o Super admin. Nenhum cargo mudou.

![A lista](imagens/sessao88/01-modelos-lista.png)
![A comparação](imagens/sessao88/02-detalhe-comparacao.png)
![Produtos do Tiny](imagens/sessao88/10-produtos-do-tiny-sugestao.png) ![Celular](imagens/sessao88/11-celular-produtos-do-tiny.png)

## 3. Como testar, passo a passo
Antes: o publicador liga o banco, publica a função da API e sobe o site (ordem no item 6), e roda a carga inicial.
1. Menu **Fábrica › Produtos › Modelos**. Aparecem os 69 rascunhos, com foto, "retrato da carga inicial" e "sem produto ligado".
2. Toque nos filtros (**Rascunhos**, **Sem produto ligado**) e busque "balcão": a lista filtra; com mais de 50, aparece "Ver mais".
3. Abra um rascunho: o resumo (medidas e peso), as versões e o aviso de que rascunho não pode ser aprovado. Não há botão "Aprovar".
4. **Ligar produtos**: aparecem primeiro os móveis do Tiny mais parecidos (as cores). Marque um e toque "Ligar 1". Ele aparece na lista do modelo. **Desligar** pergunta antes e o produto volta a "sem modelo" (se for só teste, desligue no fim).
5. Aba **Produtos do Tiny**: no topo, quantos têm e quantos não têm modelo; marque "Só os sem modelo"; ao lado de cada móvel, a sugestão; **Confirmar** liga (nada liga sozinho).
6. Para ver a aprovação e a comparação, o FACTORY precisa mandar um pacote completo (ou um teste com a chave de modelos e o exemplo): ele aparece em "Esperando aprovação"; ao abrir, o quadro "o que muda"; **Aprovar** pergunta antes; **Recusar** exige o motivo.
7. **Configurações › API e integrações**: o escopo ganhou "Só modelos (FACTORY)". **A chave do FACTORY é você quem cria**, quando for passar ao Parizot.
8. Entre com alguém sem o Admin completo: o item Modelos não aparece no menu.

## 4. Critérios de aceite
- ✅ O contrato no cofre (igual ao anexo + as diferenças no fim) e o exemplo passa no validador (teste).
- ✅ Exemplo → 201 "pendente"; de novo → 200 "repetido", sem duplicar (bateria do banco, pelo mesmo caminho da função).
- ✅ Mesma versão com outro conteúdo → 409; versão maior → nova pendente e a antiga "substituída".
- ✅ Fora do contrato → 422 com o campo (21 casos); grande demais → 413; envios demais → 429 (o 20º fecha o minuto).
- ✅ **Os seis casos do escopo** provados (`src/produtos/pacoteDoMovel.test.ts`): leitura e escrita barradas em modelos; modelos barrada em setores, cards e automações, até nas de leitura; e as antigas como eram.
- ✅ O pacote no armário privado (sem regra para quem está logado nem para o visitante); a linha guarda só o resumo (628 bytes para um pacote de 261 KB).
- ✅ A tela no menu Fábrica › Produtos › Modelos, com as duas abas, filtros, busca e paginação (vitrine local).
- ✅ Aprovar, recusar (motivo obrigatório), ligar vários, desligar e unir funcionam e vão para o registro (bateria + vitrine).
- ✅ Depois de recusar, a consulta do FACTORY devolve o motivo.
- ✅ A comparação mostra o que mudou (peso, m² de chapa, ferragens — print 02).
- ✅ Rascunho não aprova; pode ser ligado.
- ✅ A sugestão aparece e não liga nada sozinha.
- ✅ A carga cria 69 rascunhos; de novo, continua com 69 (no ensaio local, com as fotos dos anexos).
- ✅ Sem a permissão, a tela não aparece e as portas recusam; nenhum cargo existente mudou (bateria).
- ⏳ Produtos do Tiny e chaves iguais antes e depois: a conferência é do publicador (item 6) — a atualização não toca as duas.
- ✅ Ensaio ×100 e crescimento medido (item 7); celular 390 e tablet 768 com print; tsc, lint, testes, build, bateria verdes; a tela num pedaço próprio.

## 5. Decisões
Do dono (vigentes): [[D-700 - O FACTORY e o sistema sao independentes e conversam por uma porta|D-700]] · [[D-712 - A ordem das etapas do FACTORY no sistema|D-712]] · [[D-713 - Nas pecas do movel manda o modelo|D-713]] · [[D-714 - O pacote que chega so vale depois de aprovado|D-714]] · [[D-715 - O preco e calculado pelo sistema|D-715]] · [[D-716 - O Parizot nunca tem acesso ao codigo do sistema|D-716]] · [[D-717 - Cada coisa do FACTORY no seu lugar|D-717]].
⏳ Provisórias (para o dono confirmar): [[D-701 - O codigo do modelo e a identidade permanente e existe Unir|D-701]] (código permanente e "Unir") · [[D-702 - A carga inicial so a pasta DOMOBY como rascunho versao 0|D-702]] (a carga como rascunho, na "versão 0", para a 1ª do FACTORY entrar por cima) · [[D-703 - O contrato do pacote do movel versao 1|D-703]] (o contrato e o que foi fixado: "teste" = instalação "teste") · [[D-704 - A miniatura do modelo mora no armario publico das fotos|D-704]] (a miniatura no armário público das fotos) · [[D-705 - O escopo modelos na chave da API fechado nos dois sentidos|D-705]] · [[D-706 - Um produto do Tiny tem no maximo um modelo|D-706]] · [[D-707 - A sugestao pelo nome nunca liga sozinha|D-707]] · [[D-708 - Os tetos do pacote e o limite de 20 envios por minuto|D-708]] (20 por minuto) · [[D-709 - A versao aprovada vale ate outra ser aprovada|D-709]] · [[D-710 - As permissoes dos modelos nascem so no Admin completo e no Super admin|D-710]] · [[D-711 - Modelos em Fabrica Produtos|D-711]] · [[D-718 - Tres tabelas novas para os modelos|D-718]] (três tabelas novas — exceção à D-47).

## 6. O que está no ar e o que não está — a ordem de ligar (para o publicador)
**✅ Junção feita pela fila em 22–23/12/2026 (catálogo gerado de novo com a permissão da 86; a 86 e a 87 não recriaram a lista do espião).** Antes: nada no ar. **Só depois da 86 e da 87 publicadas** e **só entre 22h e 5h**. Antes: trazer a main mais nova e rodar o portão de novo. **Na junção, obrigatório:** (a) **rodar `node scripts/permissoes/gerar.mjs`** — a 86 mudou o catálogo (a permissão de remarcar rota); sem gerar de novo, a atualização do catálogo da 88 (que vem depois) **tiraria a permissão da 86 do banco**. O roteiro do gerador vai dar um conflito pequeno (as duas trocam o nome do arquivo do catálogo na mesma linha): fica o da 88 (`20261222100000_plt_88_catalogo.sql`), gerado de novo com as permissões das duas; a prova das permissões confere (banco = código). (b) Se a 86 ou a 87 recriarem `fn_espiao_tabelas`, juntar as listas (ver o diário).

**1 · Banco** — ✅ ligado pela fila em 23/12/2026, ~00:20 (as duas; antes e depois bateram: produtos, chaves (0), cargos iguais; as 3 permissões novas em 7 pessoas do Admin completo e no dono; a da 86 mantida; tabelas vazias; armário privado). (`--so` nas duas, nesta ordem: `20261222100000_plt_88_catalogo.sql`, `20261222110000_plt_88_modelos.sql`). Só estrutura; **nenhum dado gravado, mudado ou apagado**. Conferências **antes e depois** (só leitura — tudo tem que ficar igual):
```sql
select count(*), md5(string_agg(tiny_id::text||':'||md5(coalesce(raw::text,''))||':'||coalesce(tipo_estoque,''), ',' order by tiny_id)) from public.produtos;
select escopo, revogada_em is null as ativa, count(*), md5(string_agg(id::text||hash, ',' order by id)) from public.plt_chaves_api group by 1,2 order by 1,2;
select md5(string_agg(id::text||':'||array_to_string(permissoes, ','), ';' order by id)) from public.plt_cargos;
select md5(string_agg(id::text||':'||array_to_string(permissoes_efetivas, ','), ';' order by id)) from public.plt_usuarios;
```
(a última muda **só** para quem tem o Admin completo ou é Super admin — eles ganham as três permissões; confira com `select nome from plt_usuarios where permissoes_efetivas && array['produtos.modelos.ver']`). Depois, também: `select count(*) from plt_modelos` = 0, `plt_modelo_versoes` = 0, `plt_modelo_produtos` = 0; `select public from storage.buckets where id = 'plt-modelos'` = false; `select pg_get_constraintdef(oid) from pg_constraint where conname = 'plt_chaves_api_escopo_ck'` com os três escopos.

**2 · Função da API** — ✅ ligada pela fila em 23/12/2026, ~00:20 (sem chave: /modelos, /modelos/:codigo e /setores → 401; nenhuma chave criada).: publicar `api` (leva `../_shared/pacote-do-movel.ts`). Conferir: sem chave em `/functions/v1/api/modelos` → 401; sem chave em `/functions/v1/api/setores` → 401 (como antes). **Não criar chave nenhuma.**

**3 · Site** — ✅ ligado pela fila em 23/12/2026, ~00:30 (a tela Modelos no pacote publicado; Vercel verde): subir por último entre as partes de código.

**4 · Carga inicial** — ✅ rodada pela fila em 23/12/2026, ~00:35, uma vez: Novos 69; 69 rascunhos, 0 aprovados, 0 ligações, 69 fotos e 69 pacotes no armário; cobertura 205 móveis, 97 com sugestão, 108 sem nada; produtos do Tiny iguais — **dado novo em tabela nova, autorizado pelo dono na ordem de 22/12** ("Manda pra fila a primeira parte já da implementação completa"; o pedido manda o publicador rodar a carga uma vez). Na pasta principal (onde estão os anexos), com as duas variáveis no ambiente, nunca à vista:
`node scripts/produtos/carga-inicial-factory.mjs --anexos "_escritorio/handoffs/sessao-88-anexos"` (antes, `--seco` confere os 69 sem gravar). Esperado: "Novos: 69". Conferir: `select count(*), count(*) filter (where situacao = 'rascunho') from plt_modelo_versoes where origem = 'carga_inicial'` = 69 e 69; `select count(*) from plt_modelo_versoes where situacao = 'aprovada'` = 0; `select count(*) from plt_modelo_produtos` = 0; `select count(*) from storage.objects where bucket_id = 'plt-imagens' and name like 'modelos/%'` = 69 e `bucket_id = 'plt-modelos'` = 69.

**Conferência no ar:** Fábrica › Produtos › Modelos com os 69 rascunhos; a aba Produtos do Tiny com a contagem; e `select public.plt_fn_modelos_cobertura()` para os números do item 9.

## 7. Desempenho
Abertura da tela: **1 requisição** (a lista, com quantos esperam); aba, detalhe, "Ver mais": 1 cada; fotos sem leitura a mais; nenhum relógio. Ensaio ×100 (7.000 modelos, 30.000 versões, 21.400 móveis): lista 18 ms, busca 22 ms, detalhe 4 ms; produtos do Tiny 85 ms e 76 ms (a sugestão uma vez por nome da página — review r1) — **dívida registrada** (a tabela da integração não tem índice de nome; no real são 205 móveis). Crescimento: ~48 MB ×100 → **~0,5 MB no tamanho real** (meta < 5 MB). JS inicial 241 KB (teto 250); a tela num pedaço de 8,3 KB.

## 8. O cofre
Ver o resumo do verificador no reporte da fila. Notas: a demanda, a Ordem, este handoff, o diário, as decisões D-700…D-718, o contrato, a seção nova em [[PLT - API Aberta]], [[Banco - Produtos e Modelos]] (a área nova `produtos` no verificador), [[MOC - Produtos]] e a linha no mapa do projeto, a seção do menu em [[MOC - Interface e Navegacao]], E-470 e A-370/A-371, a dívida da 88.

## 9. Ficou pendente
**A cobertura** (os 205 móveis ativos do Tiny lidos em 22/12, com os 69 rascunhos, no banco local): **97 com sugestão** (29 modelos) e **108 sem nada**. Algumas sugestões erram (ex.: "Armário Baixo 2 portas" → "Armário Aéreo 2PT"; as mesas executivas → "Mesa Industrial") — por isso a pessoa confirma.

**Os móveis vendidos sem nenhum modelo** (a lista para o Parizot; entre parênteses, quantas cores ou tamanhos): Aparador Retrô (3), com adega, vazado · Aparador industrial para frigobar · Armário Close · Armário multiuso 2 portas com chave · Armário multiuso NV · Base L (branca e preta) · Balcão/cantinho do café Ponta Negra · Balcão caixa (5), para notebook, Mini balcão caixa · Cantinho do café industrial (6 cores/bases) · Carrinho auxiliar, alto, alto com gaveta · Closet Open (3 módulos) · Closet fechado (3 módulos) · Cômoda · Escrivaninha Industrial com metalon 20x20 (6) · Estante Basic vazada · Estante colmeia 15 nichos horizontal · Expositor de esmaltes · Gaveteiro arquivo freijó · Gaveteiro 3 gavetas (4 cores) · Kit 3 prateleiras (6) · Kit 2 mesas de canto · Prateleira · Mesa Boss com gaveta lateral (4) · Mesa executiva com gaveta lateral (5) · Mesa executiva com gaveteiro lateral (3) · Mesa/escrivaninha Boss Plus (2) · Mesa/escrivaninha Close 30mm · Mesa L esmalteria · Mesa esmalteria (3 tipos) · Mesa de cabeceira Retrô (2) e com gaveta (2) · Mesa de canto redonda (2) · Mesa redonda (2) · Mesa master metalon · Painel canaletado · Penteadeira camarim (3 tipos) · Rack Retrô (2) · Sapateira Alice · Sapateira Basic · Vassoureiro com porta · Centro de loja em MDF. Não são móveis desenhados (cadastrados como móvel no Tiny): as cadeiras (8), capa de MDF, corte CNC, fechadura, fitamento, chapa de MDF.

### Aguardando decisão do dono
As provisórias do item 5 — principalmente: a carga na "versão 0", o "teste" pela instalação, o limite de 20 por minuto, a miniatura no armário público e a nota mínima da sugestão. E um comportamento que vem junto da "versão 0": ela **continua "Rascunho" para sempre** no histórico de versões, mesmo depois de o FACTORY mandar a 1 (rascunho não vira "substituída"). É inofensivo — a lista e a situação do modelo usam a versão mais nova —, mas aparece no histórico.

### Próximo passo sugerido
Criar a chave "Só modelos (FACTORY)" e passar ao Parizot com o contrato e o exemplo; depois, a etapa 1 (o 3D dentro do sistema).
