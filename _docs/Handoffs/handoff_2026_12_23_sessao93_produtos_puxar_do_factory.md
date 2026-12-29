---
titulo: "Handoff — 2026-12-23 · SESSAO-93 (Fábrica › Produtos: o sistema puxa do FACTORY)"
tipo: handoff
data: 2026-12-23
atualizado: 2026-12-23
tags: [handoff, sessao, sessao-93, area/produtos, factory, pecas]
---

# 📋 Handoff — 23/12/2026 · SESSAO-93

Demanda: [[SESSAO-93 - Produtos - Puxar do Factory]] · diário (o detalhe técnico e as medidas): [[SESSAO-93]] · mapa: [[MOC - Produtos]] · banco: [[Banco - Produtos e Modelos]] · contrato: [[PLT - Pacote do Movel (contrato com o Factory)]].

## 1. O que o dono pediu
23/12, 22:25: "coloca na fila para etiquetar todas as peças da forma como ele fez e rodar as outras peças em 3D, só tem 5 por enquanto"; 22:35: "A fila roda o leitor no seu PC" e "de lá nós apenas vamos sugando os dados com o que eu for atualizando aqui no pc com o código dele". **Primeira de duas** (a 94 é a etiqueta).

## 2. O que foi feito
- **O puxador** (`scripts/produtos/puxar-do-factory/`): roda o leitor do próprio FACTORY no PC do dono, sobre uma cópia provisória da pasta de dados e do plugin (o FACTORY nunca é tocado), com a trava de só leitura dele ligada, um processo por móvel. Tira de cada móvel a lista de peças (uma por peça física: medidas, material, veio, fitas, furos e rasgos, a colagem D/E com o par), a forma 3D, as medidas e o peso (a ficha da Carga do FACTORY), os tubos. **68 de 69 lidos** (1.036 peças) em menos de 3 min, com o FACTORY "versão 0.1.0 · montado em 23/12/2026 20:09 · 10e86b2" (gravado no resumo). A **Mesa de reunião com central de carregamento** ficou de fora: a forma 3D tem 748 mm de altura e o cadastro 718 — conferido peça a peça, a diferença é o **tampo engrossado** (a estrutura vai a 717 mm, as réguas coladas por baixo e o tampo levam a 748), **não a central de carregamento** (que fica embaixo do tampo, de 653 a 732,5 mm). O pedido mandava deixar entrar só se fosse a central; perguntei ao dono no chat (24/12, 00:49), sem resposta. O caminho para ela entrar com "medida a conferir" está pronto: é pôr o código dela numa lista e puxar de novo (ver o item 9).
- **O número da peça** é o da forma 3D — o que vai na etiqueta e no QR; cada peça física tem o seu (as gavetas iguais também). **Provado nos 5 que já tinham 3D:** os 127 números batem com o 3D que já está no sistema.
- **Rodar de novo não estraga nada:** o que não mudou fica igual (a carga responde "repetido"); o que mudou vira a próxima versão. Provado de verdade: a biblioteca do FACTORY foi atualizada no meio da sessão e só os 3 closets que mudaram viraram versão nova.
- **O contrato 1.1:** a colagem (duplado/engrossado) opcional; o pacote da 1 continua aceito.
- **As peças viram linhas no banco**, presas à versão, imutáveis (tabela nova — nenhuma que existe servia).
- **A carga** (`scripts/produtos/carga-puxada-factory.mjs`, com `--seco`): grava as versões novas "Esperando aprovação", com peças e 3D; de novo, nada muda.
- **Na tela:** "Ver as peças" no detalhe (número, nome, medidas, material, "fita 2C + 1L", D1/E1, "no 3D" abre a peça marcada); a origem "Puxada do FACTORY" nas versões; **"Aprovar os selecionados"** no filtro "Esperando aprovação".

![Com 3D](imagens/sessao93/01-lista-filtro-com-3d.png) ![Selecionados](imagens/sessao93/02-esperando-dois-selecionados.png) ![Confirmar](imagens/sessao93/03-confirmar-aprovar-selecionados.png) ![Aprovados](imagens/sessao93/04-aprovados-em-lote.png)
![Peças com colagem](imagens/sessao93/05-detalhe-lista-de-pecas-colagem.png) ![Peça 6 no 3D](imagens/sessao93/06-3d-versao-nova-peca-6-marcada.png) ![Celular lista](imagens/sessao93/07-celular-390-esperando-com-selecao.png) ![Celular peças](imagens/sessao93/08-celular-390-pecas-do-closet.png)
![Material legível](imagens/sessao93/10-r2-lista-de-pecas-material.png)

## 3. Como testar, passo a passo (depois de ligado — item 6)
1. **Fábrica › Produtos › Modelos:** aparece "68 modelos esperando aprovação". Toque **Com 3D**: 68 (os 5 de antes + os novos), cada um com o selo "3D".
2. Abra a **Mesa Executiva em L** → **Ver as peças**: 27 peças; as réguas e os tampos com **E1** e **E2** (engrossado, par 1 e 2); as fitas como "2L", "1C", "4 lados"; os tubos no fim.
3. Toque **no 3D** na peça 6: abre o 3D com o **tampo de 1.360 × 600** marcado e o selo "Esperando aprovação · versão 1".
4. Abra 2 outros móveis em 3D (um closet com gavetas: dois toques na gaveta abre).
5. Na lista de versões do detalhe: "Versão 1 · Esperando aprovação · **Puxada do FACTORY**"; a "versão 0" continua lá, rascunho.
6. Filtro **Esperando aprovação** → marque 2 modelos → **Aprovar os selecionados (2)** → **Aprovar**: aviso "2 modelos aprovados"; o contador cai para 66; no detalhe de cada um, "Aprovada" com o seu nome.
7. No celular: as caixas de marcar e a lista de peças cabem na tela.

## 4. Critérios de aceite
- ✅ O puxador roda nesta máquina e lê 68 de 69 (a mesa de reunião de fora, com o motivo conferido: o tampo engrossado); o resumo traz as peças e o tempo de cada um (`_escritorio/handoffs/sessao-93-saida/resumo.json`).
- ✅ Nos 5 com 3D, cada número da lista é a peça marcada no 3D (`conferir-numeros.mjs`; e o teste do montador).
- ✅ Os pacotes passam pelo validador da porta; o 1.1 aceita a colagem e o pacote da 1 continua aceito (bateria + teste).
- ✅ As peças viram linhas presas à versão, com índice; a guarda barra mudar, apagar e pôr peça depois; a versão continua imutável (bateria).
- ✅ A carga no ensaio (os 68 pacotes de verdade) grava as versões "Esperando aprovação"; de novo, nada muda; as versões 0 e as ligações iguais (bateria).
- ✅ O detalhe mostra a lista de peças com fitas e colagem; o 3D dos novos abre com o selo (prints 05, 06, 08 — vitrine local).
- ✅ "Aprovar os selecionados" com o mesmo registro do aprovar de um (bateria + prints 02–04).
- ✅ Nada gravado em `C:\FACTORY-dev` nem no `%APPDATA%` do dono: retrato antes/depois das rodadas finais igual (`cmp`); as duas mudanças no FACTORY durante a sessão foram do Cowork e do roteiro do Drive, com cópia de segurança e LEIA lá (detalhe no diário).
- ✅ `tsc`, lint, testes, build e bateria do banco: ver o reporte da fila.

## 5. Decisões
Do dono (vigentes): [[D-750 - O sistema puxa os dados do FACTORY rodando o codigo dele no PC do dono|D-750]] · [[D-751 - A fila roda o leitor do FACTORY no PC do dono para os 69 moveis DOMOBY|D-751]].
⏳ Provisórias: [[D-752 - As versoes puxadas do FACTORY entram esperando aprovacao|D-752]] · [[D-753 - A colagem da peca entra no contrato como versao 1.1|D-753]] (+ o teto de 5.000 peças físicas) · [[D-754 - As pecas viram linhas no banco uma por peca fisica|D-754]] · [[D-755 - Aprovar os selecionados na lista de modelos|D-755]] · [[D-756 - Puxar de novo so cria versao quando o conteudo mudou|D-756]] · [[D-757 - As regras tecnicas do puxador do FACTORY|D-757]] (o número, o comprimento no sentido do veio, os tubos depois das chapas com a parede estimada, as medidas pela ficha da Carga).

## 6. A ordem de ligar (para o publicador)
**Só entre 22h e 5h** (fora disso: "fora da janela"). Antes: trazer a main mais nova, rodar o portão (lint, testes, build, `npm run test:banco` com `SAIDA_93` apontando a saída). Uma sessão por vez. **Sobe depois da 89, da 90 e da 95** (todas já na main; a frente já traz a main de 24/12 com a 83, a 91 e a 95 dentro — a atualização do banco desta, `20261224130000`, vem depois da da 91, `20261223210000`). **Ordem: banco → função `api` → site → carga.**

**1 · Banco** — ✅ ligado pela fila em 29/12/2026 01:53 (antes e depois iguais: 69 modelos, 69 versões com a mesma impressão, 5 com 3D, 89 ligações ativas, 627 produtos do Tiny, 0 chaves, cargos iguais; peças = 0; a origem nova no lugar). `--so 20261224130000_plt_93_pecas_do_modelo.sql`. **Só estrutura** (nenhum dado gravado, mudado ou apagado). Antes e depois (só leitura — tudo igual):
```sql
select count(*), md5(string_agg(id||':'||modelo_id||':'||codigo_recebido||':'||versao||':'||situacao||':'||origem||':'||impressao||':'||coalesce(forma3d_caminho,''), ',' order by id)) from public.plt_modelo_versoes;
select count(*) from public.plt_modelos;  -- 69
select count(*) filter (where forma3d_caminho is not null) from public.plt_modelo_versoes;  -- 5
select count(*), md5(string_agg(modelo_id||':'||produto_tiny_id, ',' order by modelo_id, produto_tiny_id)) from public.plt_modelo_produtos where desligado_em is null;  -- 87
select count(*), md5(string_agg(tiny_id::text||':'||md5(coalesce(raw::text,'')), ',' order by tiny_id)) from public.produtos;
select escopo, revogada_em is null as ativa, count(*) from public.plt_chaves_api group by 1,2 order by 1,2;
select md5(string_agg(id::text||':'||array_to_string(permissoes, ','), ';' order by id)) from public.plt_cargos;
```
Depois, também: `select count(*) from public.plt_modelo_pecas` = **0**; `select pg_get_constraintdef(oid) ~ 'puxada_factory' from pg_constraint where conname = 'plt_modelo_versoes_origem_ck'` = true; as portas `plt_fn_modelo_pecas` e `plt_fn_modelos_aprovar` com execute para `authenticated` e não para `anon`; a varredura das funções de regra (E-391) em zero.

**2 · Função `api`** — ✅ ligada pela fila em 29/12/2026 01:53 (sem chave, `/api/modelos` = 401). publicar (o validador do pacote mudou: o contrato 1.1 e as peças). Sem chave, `/functions/v1/api/modelos` continua **401**. **Não criar chave.**

**3 · Site** — ✅ ligado pela fila em 29/12/2026 01:54 (a tela de entrar abre sem erro no console). depois do banco e da função.

**4 · Carga** — ✅ rodada pela fila em 29/12/2026 01:54 (seco: 68 novos, 1.036 peças; gravada: "Novos: 68 · peças gravadas: 1036"; depois: 68 esperando aprovação, 0 aprovadas, "Com 3D" = 68, peças = 1.036, versões 0 e as 89 ligações com a mesma impressão de antes). **dado autorizado pelo dono em 23/12/2026, 22:25 ("rodar as outras peças em 3D") e 22:35 ("A fila roda o leitor no seu PC")**: grava uma versão nova por móvel lido (68), "Esperando aprovação", com as peças e a forma 3D (+ os arquivos no armário privado e 68 linhas no registro). Não toca as versões 0, as ligações, nada aprovado. Na pasta principal, com as duas variáveis no ambiente (nunca à vista), **uma vez**:
`node scripts/produtos/carga-puxada-factory.mjs --seco` (esperado: "Novos: 68 · já existiam: 0 · conflitos: 0 · recusados: 0 · peças a gravar: 1036") e depois sem `--seco` (esperado: "Novos: 68 … peças gravadas: 1036"). Conferir:
`select count(*) from plt_modelo_versoes where origem = 'puxada_factory' and situacao = 'pendente'` = **68** · `select count(*) from plt_modelo_versoes where situacao = 'aprovada'` = 0 · o md5 das versões 0 (`... where versao = 0`) igual ao de antes · as ligações com o mesmo número e md5 de antes (87 em 23/12 à tarde; o dono ligou mais dois closets às 23:23 — vale o número anotado antes) · `select count(distinct modelo_id) from plt_modelo_versoes where forma3d_caminho is not null` = **68** (o "Com 3D": os 5 de antes estão entre os 68) · `select count(*) from plt_modelo_pecas` = **1036** (a soma do resumo).

**Conferência no ar** (sem login): o site abre na tela de entrar, sem erro no console. **Para o dono conferir logado:** "Com 3D" com os novos · abrir 3 móveis em 3D · a lista de peças de um · aprovar os selecionados (item 3).

## 7. Como puxar de novo (quando o dono atualizar o FACTORY)
Quando o dono disser **"atualiza o FACTORY"** (ou "puxa de novo os móveis do FACTORY"), a fila segue a receita da SESSAO-95 ([[PLT - FACTORY - Atualizar pelo Drive e puxar de novo]]): primeiro **atualiza pelo Drive** (`scripts/factory/atualizar-do-drive/atualizar.mjs`, com `--seco` e `--conferir`), depois **puxa**. Para puxar, a fila roda, na pasta principal:
`node scripts/produtos/puxar-do-factory/puxar.mjs` (padrões: `--factory C:\FACTORY-dev`, `--saida _escritorio/handoffs/sessao-93-saida`) — o resumo diz quantos mudaram — e depois o publicador roda a carga (`--seco` e sem). Só os que mudaram viram versão nova, esperando aprovação.

## 8. Desempenho
"Ver as peças" e "Ver mais": 1 leitura por clique (50 por vez, teto 100 no banco); "Aprovar os selecionados": 1. Nada no JS inicial (a tela de modelos é um pedaço próprio). Ensaio ×100 (175 mil peças): peças da versão p50 5,7 ms pelo índice; lista 39,9 ms. Nenhum relógio, nenhum `postgres_changes`.

## 9. Ficou pendente
- A **Mesa de reunião com central de carregamento** ficou de fora (a sobra de 30 mm é o tampo engrossado, não a central). Perguntado ao dono no chat às 00:49 de 24/12, sem resposta. **Se ele disser para entrar:** a fila põe o código dela (`b0a9bb2c`) na lista `MEDIDA_A_CONFERIR` do `scripts/produtos/puxar-do-factory/puxar.mjs`, puxa de novo (ela entra com o aviso "medida a conferir" e a altura montada de 748 mm; os outros 68 ficam iguais) e o publicador roda a carga de novo (só ela é nova).
- **Os 3 closets que estão na CNC** (comparação biblioteca de antes × de depois das 23:05): ver o diário — os rasgos de fundo não mudaram (7 × 8 mm nos de fundo de 6,5 mm; 3,5 × 5 mm no de fundo de 3 mm).
- **Tubos e o 3D:** os tubos têm número na lista (depois das chapas), mas não existem no 3D — o QR de um tubo, na etiqueta da 94, não tem peça para marcar no 3D.
- **Ferragens**: o leitor não dá a lista; a versão vai sem elas (o consumo de fita vai).
- **A parede dos tubos** é a estimativa do FACTORY (1,2 mm).
- O **vídeo** no tablet e a conferência no ar, logado (só o dono).

### Aguardando decisão do dono
As provisórias do item 5 — principalmente: entrar "Esperando aprovação", o aprovar em lote, e a altura da mesa de reunião.

### Próximo passo sugerido
Ligar (item 6), aprovar os 68 conferindo alguns no 3D, e seguir para a etiqueta da peça (a 94), que lê estas peças.
