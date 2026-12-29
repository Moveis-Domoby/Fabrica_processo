---
titulo: "SESSAO-99 — Dashboard comercial: \"Menos comprados\" só com o que é do catálogo"
tipo: demanda
status: entregue no ramo
data: 2026-12-28
atualizado: 2026-12-28
tags: [plataforma, demanda, area/comercial, dashboard]
---

> Gravada pela fila do Escritório em 28/12/2026 a partir do pedido (o arquivo da fila: `_escritorio/handoffs/sessao-99-menos-comprados-so-catalogo-prompt-claude-code.md`), copiado aqui sem reescrever. Diário: [[SESSAO-99]] · handoff: [[handoff_2026_12_28_sessao99_menos_comprados_so_catalogo]] · mapa: [[MOC - Comercial]].

# 🎯 SESSAO-99 — Dashboard comercial: "Menos comprados" só com o que é do catálogo

**Origem:** pedido do dono no chat com o Cowork, em 28/12/2026, às 21:31, já com a ordem de mandar para a fila.
**Número:** 99. Se estiver ocupado na Ordem ou na fila, use o próximo livre e diga no reporte. (97 = saldo do Tiny e 98 = Dashboards em três telas, as duas rodando em 28/12.)
**Frente:** `sessao-99-menos-comprados-so-catalogo`. Nasce da main mais nova (`origin/main`; em 28/12 era `2ffb2925`).
**A demanda não existe no cofre.** Este pedido é a demanda inteira. Grave-a em `_docs/Plataforma/Demandas/SESSAO-99 - Menos Comprados So com o Catalogo.md` e acrescente a linha na Ordem.

## O pedido do dono (texto fiel)
> **28/12, 21:31** — "dentro dos dashs comerciais, precisamos adicionar mais alguns filtros, avalie primeiro como o modulo está atualmente e como podemos fazer isso sem quebrar os filtros ja existentes, ao fim do planejamento, mande para a fila.
>
> Precisamos ver quais sao os menos vendidos sem a lista dos personalizados. Pois atualmente quando clicamos em menso vendidos aparece uma lista imensa de personalizados, porem nao faz sentido eles estarem ali, uma vez que personalizado nao é catalogo e realmente será vendido no maximo 2 vezes, por isso precisamos remover os personalizados da lista e deixar apenas o que realmente vendemos do catalogo"

## O que é
O quadro "Top 30 Menos Comprados" (Comercial › Dashboard) passa a abrir só com móveis do catálogo. Um filtro mostra o que ficou de fora, e outro mostra o que é do catálogo e não vendeu nada no período.

## Como é hoje (lido na main `2ffb2925` e no banco vivo em 28/12)

**Na tela:** `src/comercial/components/Dashboard/TopItemsPanel.tsx`.
- Dois quadros, Mais e Menos, alimentados por **uma leitura só** (`useTopItemsOverallQuery` → `fn_dashboard_top_items_overall`). "Menos" é o fundo da mesma lista, invertido e cortado em 30.
- O seletor de mês fica no quadro "Mais" e vale para os dois. Abre no mês atual.
- O quadro "Menos" tem a lixeira ("Remover da lista"), que esconde um item só naquela visita, e o "Restaurar (N)".

**No banco:** a conta é por **nome digitado no pedido**, sem o código do produto (`plt_comercial_itens_mes`: mês, nome, quantidade). A quantidade é o número de **vezes** que o item aparece em pedidos, não de unidades.

**Quem mais usa a mesma porta:** o filtro "Itens comprados" do Painel de recompra (`useFilterOptions.ts`) usa `fn_dashboard_top_items_overall(null, null)`, e o filtro procura o cliente por esse mesmo nome. **Mudar essa porta quebraria o filtro de lá. Não a altere.**

**Só tirar os nomes com "personalizado" não resolve.** Em todo o período há 1.085 nomes, 735 deles vendidos uma única vez. Só 229 desses 735 têm "personalizado" no nome. O resto é:
- sob medida sem a palavra ("MESA DE REUNIÃO 300x120cm") ou com erro de digitação ("personaliado");
- o mesmo móvel do catálogo escrito de outro jeito. O balcão 566 tem 13 nomes. Um campeão de vendas digitado diferente aparece hoje como "menos vendido";
- frete, fechadura, lâmpada e móveis que já saíram do cadastro.

Por isso a regra é **reconhecer o que É do catálogo**, e não só esconder uma palavra.

## Leitura da sessão
- **Mapas:** [[MOC - Comercial]]
- **Banco:** [[Banco - Comercial]] (o trecho da atualização 86, a "tela pronta")
- **Notas:** [[PLT - Comercial - Dicionario de Metricas]] · [[PLT - Comercial - Telas]] (seção 3) · [[PLT - Comercial - Debito Tecnico]] (DT-BD3, DT-G9) · [[PLT - Lei de Desempenho e Escala]] · [[PLT - Como Funcionam as Permissoes]]
- **No código:** `TopItemsPanel.tsx`, `src/comercial/data/queries.ts`, `useFilterOptions.ts` e a atualização `20261016110000_plt_comercial_tela_pronta.sql`

## A regra do catálogo
Cada item de pedido cai em **um só** grupo, testando de cima para baixo. O catálogo é o cadastro de produtos (`produtos`) ativo, fora dos apagados no Tiny (`plt_produtos_excluidos_tiny`).

| # | O item do pedido | Grupo | Conta em |
|---|---|---|---|
| 1 | Tem "personalizado" no nome (`plt_privado.fn_eh_personalizado`), **mesmo com o código de um móvel do catálogo** | Fora | o próprio nome |
| 2 | O código é de um produto ativo classificado como **móvel** (`tipo_estoque_efetivo`) | **Catálogo** | esse produto |
| 3 | O código é de um produto ativo de outro tipo (insumo, peça) | Fora | esse produto |
| 4 | Sem código, ou com código que não está no cadastro ativo, mas o nome normalizado é **igual** ao de um móvel ativo | **Catálogo** | esse produto |
| 5 | Código fora do cadastro ativo, com venda não personalizada nos **últimos 90 dias** | **Catálogo** | esse código, com o nome da venda mais recente |
| 6 | Todo o resto | Fora | o próprio nome |

- **Na regra 4,** produto sem código só vale se for fabricado (classe `F`). Isso deixa de fora "FECHADURA (COM INSTALAÇÃO)", "CORTE CNC", "FITAMENTO" e "CAPA MDF", que estão cadastrados como móvel e são serviço.
- **A regra 5 existe por causa de furo no cadastro.** O código 454 (Armário Alto fechado branco) vendeu dezenas de vezes, até dezembro, e não está no cadastro. Sem a regra ele sumiria. Já os códigos antigos, sem venda há mais de 90 dias, saíram de linha e ficam fora.
- **O nome mostrado** é o do cadastro, não o digitado no pedido.
- **A classificação usa o cadastro de hoje,** inclusive para meses antigos. Mudar o tipo em Configurações › Móveis, insumos e peças muda a lista na próxima leitura.

## O que fazer

### Frente 1 · O banco: uma porta nova, nada recriado
- **Porta nova** para o quadro "Menos comprados". Recebe o período, o grupo (catálogo, sem venda, fora do catálogo), os itens escondidos pela lixeira e a página (30 por vez). Devolve, por linha: a chave, o nome, as vezes vendidas e a data da última venda; e o total da lista.
- **A conta não pode varrer os pedidos a cada abertura.** Recomendação do Cowork: uma tabela pronta por mês com (mês, código, nome normalizado, se é personalizado, vezes, última venda), e a regra do catálogo aplicada **na leitura**, com o cadastro de hoje. São cerca de 150 linhas por mês, e trocar o cadastro não obriga a refazer nada. Se a sua medição mostrar caminho melhor, use e registre.
- **A base é a mesma do quadro de hoje:** os mesmos pedidos, a mesma data, a mesma contagem por vezes. A soma de Catálogo + Fora tem de ser **igual** à soma da porta antiga no mesmo período.
- **Mantida no fato,** pelo caminho que já mantém `plt_comercial_vendas`, à prova de falha: um erro aqui nunca derruba a gravação do pedido vindo do Tiny. Pedido alterado ou excluído desfaz a conta antiga. A "última venda" precisa continuar certa quando a venda mais recente some.
- **Carga inicial** da tabela nova a partir dos pedidos. É dado derivado; nenhum dado existente muda.
- **Permissão:** `comercial.dashboard.ver`, que já existe. Nenhuma nova. Modo espião conforme a regra da casa. Nada executável por visitante.

### Frente 2 · A tela: os filtros do quadro "Menos comprados"
**Filtro 1, "Mostrar":**
| Opção | O que lista |
|---|---|
| **Só catálogo** (o padrão) | os móveis do catálogo que venderam no período, do que vendeu menos para o que vendeu mais |
| **Personalizados e avulsos** | o que ficou de fora pela regra acima |
| **Todos** | **exatamente a lista de hoje**, com a leitura de hoje |

**Filtro 2, só dentro de "Só catálogo":**
| Opção | O que lista |
|---|---|
| **Vendeu no período** (o padrão) | a lista acima |
| **Não vendeu nada** | os móveis ativos com código que não tiveram nenhuma venda no período, com "última venda em dd/mm/aaaa" ou "nunca vendeu". Primeiro os que nunca venderam, depois os parados há mais tempo |

- **"Não vendeu nada" é uma opção à parte de propósito.** Em dezembro eram 86 móveis nessa situação. Juntos na lista principal, os 30 primeiros seriam todos zeros.
- Ficam fora de "Não vendeu nada": o produto "pai" de variações (`tipo_variacao = 'P'`) e os sem código. Embaixo da lista, uma linha discreta: "N móveis sem código no Tiny não entram nesta lista."
- **Empate** (muita coisa vende uma vez no mês): primeiro o que está há mais tempo sem vender, depois o nome.
- **Cada linha do catálogo** mostra o nome, as vezes e, em letra menor, a última venda.
- **"Mostrar mais 30"** no fim, com a página vindo do banco, e o total à vista ("30 de 93").
- **A lixeira e o "Restaurar"** continuam funcionando em todas as opções. Esconder um item puxa o próximo, como hoje.
- **O seletor de mês** continua valendo para os dois quadros.
- **Um "?" no quadro** explica: "Catálogo é o móvel ativo no cadastro. Personalizado, sob medida, serviço e móvel fora de linha ficam em Personalizados e avulsos."
- Carregando, vazio e erro com texto próprio. "Todos os móveis do catálogo venderam neste período." quando "Não vendeu nada" vier vazio.
- Use os componentes de filtro da casa. Funciona a 375, a 768 e no computador.

**O quadro "Mais comprados" não muda em nada:** nem leitura, nem números, nem ordem.

### Frente 3 · Cofre
- A demanda, a linha na Ordem, o diário e o handoff com "como testar passo a passo".
- [[PLT - Comercial - Telas]], [[PLT - Comercial - Dicionario de Metricas]] e [[Banco - Comercial]] atualizados; em [[PLT - Comercial - Debito Tecnico]] e no Legado, o que ficou resolvido dos "Menos vendidos de verdade".
- Uma nota por decisão abaixo.

## Números de conferência (Cowork, 28/12 à noite; o banco anda, explique a diferença com consulta e não ajuste a regra para bater)
| Período | Catálogo: móveis / vezes | Fora: vezes | Total | Não vendeu nada |
|---|---|---|---|---|
| Novembro/2026 | 105 / 322 | 48 | 370 | 78 |
| Dezembro/2026 | 93 / 277 | 26 | 303 | 86 |
| Todo o período | 196 / 8.209 | 961 | 9.170 | 4 |

- **Os 90 dias da regra 5** contam a partir de hoje, então os códigos fora do cadastro mudam com o tempo.
- **Primeiros de "todo o período":** a mesa master 1,35 m freijó, o Armário Baixo 2 portas jacarandá e o Balcão caixa preto 120 x 110.

## Armadilhas
1. **Não toque em `fn_dashboard_top_items_overall`, `fn_dashboard_items` nem em `plt_comercial_itens_mes`.** O filtro do Painel de recompra e o mapa de sazonalidade vivem delas.
2. **O personalizado com código de catálogo:** quase metade dos personalizados do último ano usa o código do móvel base. O teste do nome vem **antes** do código.
3. **`id_produto` do pedido não serve:** é da conta do Tiny da loja, e o cadastro é da conta da fábrica. A ligação é pelo código.
4. **Mais de um produto com o mesmo nome:** prefira o que tem código, depois o de menor número.
5. **O site de hoje precisa continuar funcionando** entre a subida do banco e a do site.
6. **A 98 está mexendo nos Dashboards gerais.** Ela não toca no Comercial. Se houver encontro, é só no cofre.

## Fora do escopo
- Tirar os **cancelados e devolvidos** da conta. O dono já decidiu (09/12) que não são venda, mas o Dashboard inteiro ainda os conta. Fazer só neste quadro deixaria os dois lado a lado com réguas diferentes. Registre como pendência no handoff.
- Contar unidades em vez de vezes.
- O filtro "Itens comprados" do Painel de recompra, que também lista os personalizados (ideia para o handoff).
- Criar ou corrigir produto no Tiny. O handoff traz a **lista dos códigos vendidos nos últimos 90 dias que não estão no cadastro**, para o dono corrigir.
- Os outros quadros do Dashboard, os meses anteriores a 12 no seletor e o Painel do vendedor.

## Critérios de aceite
- [ ] O quadro abre em "Só catálogo" e "Vendeu no período", sem nenhum personalizado, avulso, serviço ou insumo.
- [ ] Um móvel vendido com nomes diferentes e o mesmo código aparece uma vez só, com a soma.
- [ ] Personalizado com código de catálogo não soma no móvel do catálogo.
- [ ] "Todos" mostra a mesma lista de antes, na mesma ordem (prova: antes e depois em três períodos).
- [ ] Catálogo + Fora = total da porta antiga, em três períodos.
- [ ] "Não vendeu nada" lista só móvel ativo com código, com a última venda certa.
- [ ] "Mais comprados", o filtro "Itens comprados" do Painel de recompra e a sazonalidade: números idênticos antes e depois (impressão digital da resposta das portas).
- [ ] Lixeira, "Restaurar", seletor de mês e "Mostrar mais 30" funcionando juntos.
- [ ] Pedido novo, alterado, com item trocado e excluído: a conta acompanha (bateria do banco, com dados inventados).
- [ ] Quem não tem o Dashboard comercial é recusado pela porta; visitante também.
- [ ] No máximo uma leitura a mais na abertura do Dashboard; a porta nova com p95 ≤ 50 ms no ensaio ×100.
- [ ] `tsc`, lint, testes, build dentro do teto e `test:banco` verdes. Verificador do cofre com zero erro.
- [ ] Validado no navegador com o usuário de teste. Prints das quatro listas, a 1440 e a 375.

## Decisões
**Do dono (28/12, vigentes):**
1. "Menos comprados" mostra só o que é do catálogo; personalizado não entra.

**Provisórias (⏳, leve ao dono no handoff):**
1. Catálogo é o móvel ativo no cadastro, achado pelo código ou pelo nome igual.
2. Código fora do cadastro entra se vendeu nos últimos 90 dias.
3. Sob medida, serviço, insumo e móvel fora de linha ficam junto dos personalizados.
4. A opção "Não vendeu nada", separada da lista principal.
5. "Mais comprados" fica sem o filtro.

## Regras desta mesa (fila do Escritório)
- **O dono não responde durante a execução.** O que faltar e for reversível vira decisão provisória registrada. O que for irreversível ou mexer em dado existente fica parado, com a pergunta no reporte.
- **O repositório é público:** nenhum nome de cliente, telefone ou número de pedido real em nota, teste, commit ou print.
- **Ciclo do `CLAUDE.md`:** a lista de tarefas espelha as frentes; o diário fica em `_docs/Plataforma/Execucao/SESSAO-99.md`; um commit por frente.
- **Banco:** só escrito em arquivo, com carimbo maior que o último da main (em 28/12, `20261223210000`) e que os das frentes prontas ainda fora do ar (93, 94, 96 e 97).
- **Não use o ClickUp.**
- **Reporte:** `_escritorio/handoffs/sessao-99-menos-comprados-so-catalogo-reporte.md`. Na primeira linha do "O que foi feito (para o dono)", escreva **"PRONTO PARA SUBIR"** ou **"NÃO SUBA AINDA — motivo"**.

## Para o publicador
- **Quando:** só entre 22h e 5h. Fora disso, pare e diga "fora da janela".
- **Antes:** traga a main mais nova para a frente e rode o portão de novo. Uma publicação por vez.
- **Ordem:** banco → site. Nenhuma função do servidor é esperada; se aparecer, pare e diga.
- **O que o banco pode fazer:** criar a tabela pronta, a porta e a manutenção dela, e carregar a tabela nova a partir dos pedidos. **Nenhum dado existente muda.** Qualquer outra gravação: pare.
- **Banco, antes e depois:** as respostas das portas antigas do Dashboard idênticas; Catálogo + Fora igual ao total antigo; nada executável por visitante; um pedido que chegue do Tiny depois da subida entra na conta sem pendência.
- **Conferência no ar, só leitura:** abrir Comercial › Dashboard, ver o quadro sem personalizados, passar pelas quatro listas e abrir o filtro "Itens comprados" do Painel de recompra.

Texto para o dono sempre em português de gente, sem códigos.
