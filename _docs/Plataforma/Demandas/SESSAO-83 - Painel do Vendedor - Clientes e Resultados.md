---
titulo: "SESSAO-83 — Painel do vendedor: Meus clientes e Meus resultados"
tipo: demanda
status: entregue no ramo
data: 2026-12-23
atualizado: 2026-12-23
tags: [plataforma, demanda, comercial, painel-do-vendedor, area/comercial]
---

> Gravada pela fila do Escritório em 23/12/2026 a partir do pedido (o arquivo da fila: `_escritorio/handoffs/sessao-83-painel-do-vendedor-clientes-e-resultados-prompt-claude-code.md`), copiado aqui sem reescrever. Diário: [[SESSAO-83]] · handoff: [[handoff_2026_12_23_sessao83_painel_do_vendedor_clientes_e_resultados]] · mapa: [[MOC - Comercial]]. Os anexos (o design aprovado e a conferência com dados reais) **não entram no git**.

# 🎯 SESSAO-83 — Painel do vendedor: Meus clientes e Meus resultados

**Origem:** pedido do dono de 14/12/2026 (04:52) e o design aprovado por ele em 23/12/2026, às 07:03.
**Número:** 83 (reservado desde 14/12). Se estiver ocupado, use o próximo livre e diga no reporte.
**Frente:** `sessao-83-painel-do-vendedor-clientes-e-resultados`. Nasce da **main mais nova** (em 23/12 era a da publicação da 88).
**Anexos:** `_escritorio/handoffs/sessao-83-anexos/` (comece pelo `LEIA.md`).

**A demanda não existe no cofre.** Este pedido é a demanda inteira. Grave-a em `_docs/Plataforma/Demandas/SESSAO-83 - Painel do Vendedor - Clientes e Resultados.md` e acrescente a linha na Ordem.

## O pedido do dono (texto fiel)
> **14/12, 04:52** — "Eu preciso de uma tela para os vendedores [...] O que eles porecisam ver nessa tela navegavel entre abas internas -> Meu clientes/ meus resultados/ Programação da rota [...] se o cliente for deles, eles veem tudo"
>
> **23/12, 06:48** — "manda pra fila a implementaçao das abas restantes, a de meus clientes e meus resultados para cada vendedor, monte o design aqui primeiro para eu aprovar, monte um design real com dados corretos"
>
> **23/12, 07:03** — "Aprovado" (sobre o design dos anexos)

## A ideia de cada aba
- **Meus clientes** responde "quando chega?" e "quem eu chamo de volta?".
- **Meus resultados** responde "como estou no mês?".

## Leitura da sessão
- **Mapas:** [[MOC - Comercial]] · [[MOC - Logistica e ROTAS]] · [[MOC - Acesso e Usuarios]]
- **Comercial:** [[PLT - Comercial - Dicionario de Metricas]] · [[PLT - Comercial - Identidade do Cliente]] · [[PLT - Comercial - Telas]] · [[Banco - Comercial]]
- **O handoff da 82, da 82b e da 82d** (a casca, a ligação com o Tiny, a reserva) · [[D-622 - O vendedor fica so com o Painel do vendedor o chat e o que e pessoal|D-622]], D-623 e D-626
- [[PLT - Como Funcionam as Permissoes]] · [[PLT - Lei de Desempenho e Escala]]
- **No código:** `src/comercial/paginas/PainelVendedor.tsx` (as duas abas dizem "Em breve."), `src/comercial/vagas/ProgramacaoDaRota.tsx` (o seletor de vendedor), `src/componentes/ui/`, `src/permissoes/telas.ts` e `catalogo.ts`
- **No banco:** `plt_privado.fn_vagas_quem`, `fn_vendedor_do_pedido`, `fn_data_entrega`, `fn_eh_retirada`, `vw_pedidos_vivos`, `vw_endereco_entrega`, `plt_comercial_vendas` e os gatilhos que a mantêm

## As regras do dono (valem nas duas abas)
- **Venda** = tudo o que não foi cancelado nem devolvido. Pedido excluído no Tiny também não é venda.
  - Cancelado: a situação do pedido. Devolvido: o marcador "Devolvido" do pedido no Tiny. Cancelado **e** devolvido conta uma vez só, como cancelado.
- **Recompra** = compra com 7 dias ou mais depois da primeira.
- **A pessoa** é achada pelo CPF ou CNPJ; sem documento, pelo telefone só com dígitos (sem o 55); sem os dois, pelo cadastro. Há 24 pessoas com mais de um cadastro.
- **O vendedor** é o código do Tiny ligado à pessoa. Pedido sem vendedor ou da fábrica não entra em nenhum vendedor.
- Empresa e varejo não se separam.

> **Atenção:** as telas atuais do Comercial ainda contam os cancelados. **Não as altere.** Os números desta sessão seguem a regra do dono e por isso não vão bater com o Dashboard comercial; explique isso no handoff.

## O que fazer
O design aprovado manda no arranjo, nos textos e na ordem. Use os componentes e as cores da casa (o design está no tema esmeralda escuro; a tela obedece ao tema de cada um).

### Frente 1 · Meus clientes
**Topo**
- O seletor "Ver como o vendedor" é só para quem pode ver qualquer vendedor. O vendedor comum não o vê. Nestas duas abas não existe "Todos": sem escolha, abre o primeiro vendedor ligado. A escolha vale para as três abas.
- **Busca** por nome, telefone, CPF ou CNPJ e número do pedido, no servidor e com índice. Ela procura dentro do filtro escolhido.
- **Filtros, com a contagem:** Pedido em aberto (o padrão) · Sem comprar há 60 dias · Há 90 dias · Há 180 dias · Todos.

**Filtro "Pedido em aberto"**
- Uma linha por pedido vivo (`vw_pedidos_vivos`) com venda dele. Colunas: cliente com bairro e cidade, telefone com copiar, pedido (número, valor e móvel ou quantidade), situação agora, previsto.
- **Os grupos, nesta ordem, e só os que têm pedido.** Cada pedido entra em um só, testando de cima para baixo:
  1. **Prontos, esperando retirada:** retirada na loja e tudo pronto. Aparece por penúltimo na tela, mas é testado primeiro, porque não é atraso nosso.
  2. **Saem hoje:** na rota de hoje.
  3. **Atrasados:** a data prevista passou, **ou** estava numa rota de dia anterior e não teve baixa.
  4. **Previstos para hoje, sem caminhão.**
  5. **Próximos dias** (inclui o já programado para outro dia).
  6. **Sem data prevista.**
  - Ordem na tela: Atrasados · Saem hoje · Previstos para hoje, sem caminhão · Próximos dias · Prontos, esperando retirada · Sem data prevista. Dentro do grupo, o mais antigo primeiro.
- **A situação:** "No PCP", "Em produção" ou "Pronto", e embaixo o detalhe:
  - "1 de 2 peças prontas";
  - "1ª saída, às 9h30" (o "Sai às" da saída; sem horário definido, só a saída);
  - em destaque: "Sai às 9h30 e ainda não ficou pronto";
  - em destaque: "Estava na rota de 22/12, sem baixa";
  - "Programado para 24/12, 1ª saída";
  - "Sem caminhão marcado";
  - "Reservado para 24/12" (a reserva da 82b que ainda vale);
  - "Não entregue: {motivo}", com a data combinada, quando for a última resposta;
  - "Entregue em parte, 2 de 3".
  - Destaque nunca é só cor: a frase diz.
- **A data prevista** é a da plataforma (`fn_data_entrega`). "Hoje" é o dia de Natal (America/Fortaleza).

**Filtros "Sem comprar" e "Todos"**
- Uma linha por pessoa: cliente com bairro e cidade, telefone, última compra e há quantos dias, pedidos com ele, total comprado com ele.
- **Sem comprar há N dias:** a última compra **em toda a loja** foi há N dias ou mais. Quem voltou a comprar com outro vendedor sai da lista; a tela não diz com quem. A "última compra" mostrada é a da loja inteira.
  - Ordem: maior total comprado primeiro.
- **Todos:** a compra mais recente primeiro.
- Paginação no servidor por cursor, 50 por página.

**Um toque no cliente** (uma requisição) abre a janela:
- nome, bairro e cidade, telefone com copiar, quantos pedidos com ele e o total;
- os pedidos **feitos com ele**, do mais novo para o mais antigo: número, data, valor, situação e itens. Os vivos com a mesma situação da lista; os outros com "Entregue em dd/mm" (sem a data, só "Entregue"), "Cancelado" ou "Devolvido".
  - Cancelado e devolvido aparecem na janela, mas não somam no total nem na contagem.
- Se o cliente também comprou com outro vendedor, a tela não mostra nem insinua.
- Mais de 20 pedidos: "Ver mais".

**O telefone é só para copiar.** Nenhum botão de mensagem.

### Frente 2 · Meus resultados
- **Seletor de mês** (padrão: o atual), até onde há venda dele.
- **A comparação é justa:** no mês atual, do dia 1 até **ontem**, contra os mesmos dias do mês anterior. Mês fechado compara inteiro com inteiro. A tela escreve o período ("1 a 22 de dezembro, comparado com 1 a 22 de novembro").
  - No dia 1, mostre o mês com "Ainda sem dias fechados". Mês anterior mais curto: vai até o último dia dele.
- **Quatro números**, com a diferença em % e o valor de antes: Faturamento, Vendas, Ticket médio, Clientes. Sem base anterior, não mostre %.
- **Faturamento por mês:** seis meses, cada barra em duas partes (até o mesmo dia; o resto do mês), com o valor em cima. Passar o mouse ou tocar mostra os dois valores. Um gráfico com texto acessível.
  - As observações sobre julho que estão no design são do design: **não vão para a tela**. Mês sem venda mostra "sem vendas".
- **Quem comprou:** novos (a primeira compra da vida na loja foi no período) e voltaram a comprar (a regra da recompra), com o número de antes. Quem comprou pela primeira vez e voltou no mesmo período conta nos dois.
- **Entregas no prazo:** dos pedidos dele entregues no período, quantos até a data prevista; a porcentagem, "57 de 83 pedidos entregues" e o mês anterior. O registro começa em 19/10/2026: antes disso, "Sem registro".
- **Móveis que mais vendeu:** os cinco primeiros, em unidades; empate, pelo valor. Só móvel: fora acessório, lâmpada, fechadura e serviço (use a classificação de produto que já existe).
- **Fora da conta:** cancelados e devolvidos, em número e valor, dos pedidos feitos no período.
- **Sem** comparação com outro vendedor, meta ou comissão.
- Uma requisição por mês, com tudo pronto do banco.

### Frente 3 · O banco
- **Portas novas**, com `fn_vagas_quem` ou a mesma regra: quem é, qual código e se pode ver outro. O vendedor só vê o próprio, sempre decidido no servidor.
- **As tabelas da integração do Tiny (`pedidos`, `clientes`, `pedido_itens`) não se alteram.** Se a leitura precisar de índice por vendedor e pessoa, guarde o derivado em tabela da plataforma, mantido pelos gatilhos que já cuidam de `plt_comercial_vendas`.
  - Pode ser coluna nova nela ou tabela própria. Escolha pela medição e registre a decisão.
  - Só acrescente: **nenhum número das telas atuais do Comercial pode mudar** (prove, antes e depois).
  - Troca de vendedor, cancelamento, marcador ou documento do cliente no Tiny tem de atualizar o derivado.
- **Permissão:** as que já existem (`comercial.painel_vendedor.ver` e `.ver_todos`). Nenhuma nova, nenhum cargo muda.
- Modo espião filtrado nas portas novas.
- **Ao vivo:** a lista de pedidos em aberto atualiza por websocket, com sinal sem dado de cliente, reaproveitando um canal que já exista. Sem canal que sirva, atualize ao voltar para a aba e registre. Nada de relógio.

### Frente 4 · A prova
- **O vendedor A nunca recebe** cliente exclusivo, pedido ou número do vendedor B nem da fábrica: a prova chama todas as portas como A e procura dados de B, inclusive pela busca (nome, telefone, documento e número de pedido de B).
- Cliente que comprou com os dois: A vê só os pedidos de A.
- **A conta:** compare com os números de `conferencia.md` (anexos). O banco andou desde então; explique diferença com consulta, não ajuste a regra para bater.

## Fora do escopo
- Mensagem, disparo, metas, comissão e ranking.
- Painel de recompra, Dashboard comercial e Listas de disparo.
- A aba Programação da rota (só o seletor passa a ser comum às três).
- **Corrigir as vendas de julho de 2026.** Não há nenhuma no código do Gabriel e há o dobro no da Géssica. É no Tiny, e o dono vai decidir. Não crie exceção no código. ↪️ 23/12/2026, 08:05, o dono: **as vendas de julho estão certas** — são todas da Géssica, porque o Gabriel estava de férias. Não há o que corrigir.

## Critérios de aceite
- [ ] As duas abas iguais ao design no arranjo, na ordem e nos textos, no computador, no tablet (768) e no celular (375, em cartões).
- [ ] Como vendedor: só os clientes dele, sem seletor; busca por nome, telefone, documento e número.
- [ ] Um pedido de cada situação conferido, incluindo o que sai hoje sem estar pronto e o que estava na rota de ontem sem baixa.
- [ ] Retirada pronta nunca aparece como atrasada.
- [ ] Quem comprou depois com outro vendedor não aparece em "Sem comprar".
- [ ] Meus resultados de novembro/2026 e de 1 a 22 de dezembro batem com a consulta direta no banco.
- [ ] Cancelados e devolvidos fora das vendas e mostrados à parte.
- [ ] Os números das telas atuais do Comercial iguais antes e depois.
- [ ] A prova da Frente 4 passa.
- [ ] Uma requisição por aba e uma por toque. Portas com p95 ≤ 50 ms no ×100 (resultados ≤ 150 ms), sem varredura sequencial em tabela grande.
- [ ] `tsc`, lint, testes, build e `test:banco` verdes; as abas em pedaço próprio do site.
- [ ] Validado no navegador com o usuário de teste, sem disparar nada para fora e apagando os rastros.
- [ ] Cofre: demanda, Ordem, diário, handoff com "como testar passo a passo", uma nota por decisão, o Dicionário de Métricas com estas definições. Verificador com zero erro.

## Decisões
**Do dono, vigentes (o design aprovado em 23/12):** o conteúdo e o arranjo das duas abas; abre nos pedidos em aberto com os atrasados primeiro; comparação pelos mesmos dias; "sem comprar" olha a loja inteira; o vendedor vê as entregas no prazo; sem comparação entre vendedores; telefone só para copiar.
**Provisórias (⏳, leve ao dono no handoff):** a ordem dos testes dos grupos; quem compra e volta no mesmo mês conta nos dois; os meses antes de 19/10 sem entregas no prazo; onde mora o dado derivado.

## Regras desta mesa
- **O dono não responde durante a execução.** O que faltar e for reversível vira decisão provisória; o irreversível fica parado, com a pergunta no reporte.
- **O repositório é público.** Nada de nome, telefone, documento, número de pedido real ou faturamento em nota, teste, commit ou print do cofre. Use dados inventados. **Nenhum arquivo dos anexos entra no git.**
- **Não use o ClickUp.**
- A atualização do banco fica só escrita em arquivo, com carimbo depois da última (`20261222110000_`).
- **Reporte:** `_escritorio/handoffs/sessao-83-painel-do-vendedor-clientes-e-resultados-reporte.md`. Na primeira linha do "O que foi feito (para o dono)": **"PRONTO PARA SUBIR"** ou **"NÃO SUBA AINDA — motivo"**.

## Para o publicador
- **Só entre 22h e 5h.** Fora disso, pare e diga "fora da janela".
- **Antes:** traga a main mais nova para a frente e rode o portão de novo.
- **Ordem:** banco → site. Funções do servidor, só se houver.
- **Dado:** só o preenchimento do dado derivado novo desta sessão. Nada que já existe muda.
  - Antes e depois, compare: a contagem e a soma de `plt_comercial_vendas`, os números do Dashboard comercial e os cargos com as permissões. Tudo igual.
- **Depois de ligar:** pelo "ver como", o Gabriel vê os clientes dele e nenhum exclusivo da Géssica, e o contrário; as duas abas abrem com números.

Texto para o dono sempre em português de gente, sem códigos.
