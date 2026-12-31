---
titulo: "SESSAO-101 — Comercial sem cancelados nem devolvidos"
tipo: demanda
status: entregue no ramo
data: 2026-12-29
atualizado: 2026-12-29
tags: [plataforma, demanda, area/comercial, dashboard]
---

> Gravada pela fila do Escritório em 29/12/2026 a partir do pedido (o arquivo da fila: `_escritorio/handoffs/sessao-101-comercial-sem-cancelados-prompt-claude-code.md`), copiado aqui sem reescrever. Diário: [[SESSAO-101]] · handoff: [[handoff_2026_12_29_sessao101_comercial_sem_cancelados]] · mapa: [[MOC - Comercial]].

# SESSAO-101 — Comercial sem cancelados nem devolvidos

**Origem:** oferta do Cowork aceita pelo dono em 28/12/2026, às 23:46 ("sim"), sobre a regra que ele deu em 09/12.
**Situação:** 🔨 na fila do Escritório em 29/12/2026, às 18:42, com a autorização do dono para recalcular os totais (veja "Para o publicador").
**Número:** 101 (99 = Menos comprados, 100 = bolinha do setor). Se estiver ocupado, use o próximo livre e diga no reporte.
**Frente:** `sessao-101-comercial-sem-cancelados`. Nasce da `origin/main` mais nova, **já com a 99 dentro** (no ar desde 29/12, 17:36). Confira: esta sessão mexe na conta que a 99 criou.
**A demanda não existe no cofre.** Este pedido é a demanda inteira. Grave-a em `_docs/Plataforma/Demandas/SESSAO-101 - Comercial sem Cancelados nem Devolvidos.md` e acrescente a linha na Ordem.

## O pedido do dono
> **09/12 (regra):** venda é tudo o que não foi cancelado nem devolvido; cancelados e devolvidos vão para um filtro à parte, e a visão padrão do Comercial fica sem eles.
>
> **28/12, 23:46** — "sim", à pergunta: "Quer que eu prepare a próxima sessão tirando cancelados e devolvidos do Dashboard comercial inteiro?"

> **29/12, 18:41** — "Sim, mande", à pergunta: "posso mandar para a fila o Comercial sem cancelados nem devolvidos, recalculando os totais do Dashboard comercial e do Painel de recompra?"

## Como é hoje (main `3c95c82` e banco vivo em 28/12)
- **Todo pedido que não foi excluído no Tiny conta como venda.** `plt_comercial_vendas` não guarda a situação, e o gatilho de `pedidos` nem dispara quando muda só a situação ou o marcador.
- **O Dashboard e o Painel de recompra dividem a mesma base:** `plt_comercial_vendas`, `plt_comercial_clientes`, `plt_comercial_mes`, `plt_comercial_itens_mes` e a porta dos números (`fn_dashboard_scorecards`). Mudar só o Dashboard deixaria os dois com "recorrentes" e faturamento diferentes. **Por isso os dois mudam juntos.**
- **O Painel do vendedor já segue a regra** (a 83). A classificação está pronta em `plt_privado.fn_vv_de`: `venda`, `cancelado` ou `devolvido`; cancelado **e** devolvido conta uma vez, como cancelado.
- **São 209 pedidos em todo o período:** 197 cancelados e 12 devolvidos não cancelados. 147 clientes só têm pedido desse tipo.

## Leitura da sessão
- **Mapas:** [[MOC - Comercial]]
- **Notas:** [[Banco - Comercial]] · [[PLT - Comercial - Dicionario de Metricas]] · [[PLT - Comercial - Telas]] · [[PLT - Lei de Desempenho e Escala]] · os handoffs da 83 e da 99
- **No código:** `src/comercial/` (`FilterBar`, `ScorecardsRow`, `KPICards`, `CustomersTable`, `ItemsModal`, `CustomerLifetimeModal`, `useTopClientsData`) e as atualizações da 86 (`20261016110000`), da 83 e da 99

## O que fazer

### Frente 1 · O banco: a venda sabe se vale
- **A venda pronta ganha o estado** (`venda`, `cancelado`, `devolvido`). A regra fica escrita **uma vez só**, dividida com a do Painel do vendedor.
- **Nenhuma linha sai de `plt_comercial_vendas`.** Cancelados e devolvidos ficam marcados, e as contas passam a somar só `venda`:
  - o mês e os itens do mês;
  - a vida do cliente (pedidos, faturamento, itens, primeira e última compra, intervalo);
  - a ordem da compra e a compra anterior;
  - a conta da 99 ("Menos comprados").
- **Cliente sem nenhuma venda** sai da conta de clientes.
- **O gatilho passa a ouvir a situação e o marcador.** Cancelou ou devolveu: sai da conta na hora. Voltou atrás: entra de novo. Continua à prova de falha: erro aqui nunca derruba a gravação do Tiny.
- **Todas as portas do Dashboard e do Painel de recompra** contam só `venda` no padrão, tanto no caminho pronto quanto no que lê venda a venda.
- **A conferência** (`fn_comercial_conferir`) e a reconstrução seguem a regra nova.
- **Índice** para achar os de fora por data sem varrer a tabela.

### Frente 2 · O Dashboard
- Todos os quadros sem cancelados nem devolvidos: números, faturamento, sazonalidade, mais e menos comprados, recompradores, recordes, frequência e tempo entre compras.
- **Uma linha discreta sob os números do topo:** "Fora da conta: N cancelados (R$ X) e N devolvidos (R$ Y)", no mesmo período, vinda na mesma leitura.

### Frente 3 · O Painel de recompra
- **Filtro novo "Situação":** **Vendas** (o padrão) · **Cancelados e devolvidos**.
- Em "Cancelados e devolvidos", os números do topo e a tabela mostram os clientes com esses pedidos no período, **inclusive quem nunca teve venda**. "Pedidos na vida" continua contando só venda e pode ser 0.
- **Nesse modo,** ficam desligados, com a explicação, os filtros que dependem da vida do cliente: quantidade de compras, inativo antes de, tempo de recompra e gasto.
- **Criar lista de disparo a partir desse modo** pergunta antes: "Estes clientes cancelaram ou devolveram. Criar a lista mesmo assim?"
- Todos os filtros de hoje continuam iguais e combinam com o padrão "Vendas".

### Frente 4 · O histórico do cliente
- Nas janelas de histórico e de itens, os cancelados e devolvidos **continuam aparecendo**, com o selo "Cancelado" ou "Devolvido", e **não somam** nos totais.
- "Top Produtos" dos recordes conta só venda.

### Frente 5 · Cofre
A demanda, a linha na Ordem, o diário, o handoff com "como testar passo a passo", uma nota por decisão, o Dicionário de Métricas (o aviso "as telas de cima ainda contam os cancelados" sai) e [[Banco - Comercial]].

## Armadilhas
1. **O disparo não pode mudar.** `fn_vendas_disparo_por_telefone` (o ganho da campanha) e `plt_fn_disparo_pedidos` (o último pedido nas mensagens) leem a mesma tabela e continuam vendo **todos** os pedidos. Prove com a resposta idêntica antes e depois.
2. **O gatilho desfaz a conta antiga antes de pôr a nova.** Se a linha antiga não era venda, não há o que desfazer: subtrair de novo deixaria o mês errado. Teste venda → cancelado → venda.
3. **A junção com a conta de clientes** nas portas hoje é obrigatória. No modo "Cancelados e devolvidos" ela esconderia quem nunca teve venda.
4. **`fn_vendas_cliente` devolve tabela:** campo novo pede apagar e criar de novo, com quem pode executar igual a antes. As visões antigas só ganham coluna no fim.
5. **Portas recriadas** estão na trava das permissões e do modo espião: leve o comentário `-- RECRIADA DEPOIS DA TROCA (SESSAO-101): …` dentro do corpo.
6. **Parta do corpo vivo no banco,** não do arquivo antigo.
7. **O site de hoje precisa funcionar** entre a subida do banco e a do site.
8. **A 99 garante** Catálogo + Fora = total da porta antiga. Isso tem de continuar valendo depois.

## Fora do escopo
- A regra dos **7 dias na recompra**, que o dono também deu em 09/12. O Dashboard ainda chama de recomprador quem tem 2 pedidos em qualquer intervalo. Registre como pendência no handoff.
- Achar a pessoa pelo CPF (aqui continua pelo telefone).
- Ganhos de campanha que depois foram cancelados. Registre quantos são, sem mudar nada.
- As Listas de disparo e o Painel do vendedor.

## Critérios de aceite
- [ ] Dashboard e Painel de recompra, no mesmo período, dão os mesmos números de pedidos, faturamento, clientes e recorrentes.
- [ ] Os números batem com `_escritorio/handoffs/sessao-101-anexos/conferencia.md`. O banco anda: explique a diferença com consulta.
- [ ] Vendas + cancelados + devolvidos = o total de antes, em pedidos e em valor, em três períodos.
- [ ] Todos os meses batem com o Painel do vendedor no total de pedidos por estado.
- [ ] Bateria com dados inventados: cancelar, devolver, voltar atrás, os dois juntos, excluir no Tiny, trocar item de pedido cancelado, cliente com a única compra cancelada.
- [ ] O filtro "Situação" lista quem só teve cancelado, e combina com período, busca e item.
- [ ] Os outros filtros do Painel de recompra funcionam um a um e juntos.
- [ ] Histórico do cliente com o selo, e os totais sem os de fora.
- [ ] As duas portas do disparo idênticas antes e depois.
- [ ] Nenhuma leitura a mais na abertura das duas telas; portas com p95 ≤ 50 ms no ×100, ou a medida no banco real pelo publicador.
- [ ] `tsc`, lint, testes, build e `test:banco` verdes. Verificador do cofre com zero erro.
- [ ] Validado no navegador com o usuário de teste, sem criar lista nem disparar. Prints a 1440 e a 375.

## Decisões
**Do dono (vigentes):** venda é o que não foi cancelado nem devolvido; o padrão do Comercial fica sem eles, com um filtro à parte (09/12).

**Provisórias (⏳, leve ao dono):**
1. No Dashboard, os de fora aparecem numa linha; o filtro fica no Painel de recompra.
2. O histórico do cliente mostra os de fora com selo, sem somar.
3. Os filtros de vida do cliente ficam desligados em "Cancelados e devolvidos".
4. O disparo continua vendo todos os pedidos.

## Regras desta mesa (fila do Escritório)
- **O dono não responde durante a execução.** O que for reversível vira decisão provisória; o irreversível fica parado, com a pergunta no reporte.
- **O repositório é público:** nenhum cliente, telefone, número de pedido real ou **faturamento** em nota, teste, commit ou print. O arquivo de conferência **não entra no git**.
- **Ciclo do `CLAUDE.md`:** a lista de tarefas espelha as frentes; o diário fica em `_docs/Plataforma/Execucao/SESSAO-101.md`; um commit por frente.
- **Banco:** só escrito em arquivo, com carimbo maior que o da 100 (`20261228220000`) e que os das outras frentes ainda fora do ar.
- **Não use o ClickUp.**
- **Reporte:** `_escritorio/handoffs/sessao-101-comercial-sem-cancelados-reporte.md`. Na primeira linha do "O que foi feito (para o dono)": **"PRONTO PARA SUBIR"** ou **"NÃO SUBA AINDA — motivo"**.

## Para o publicador
- **De dia também:** o dono liberou em 29/12/2026, às 17:01 ("nao vamos trabalhar apenas a noite"). **Só não aplique banco entre 18h e 18h40:** a mensagem da véspera sai às 18h15; espere passar e siga. Com a fábrica trabalhando, use tempo de espera curto nas travas; se não sair, espere e tente de novo, sem forçar.
- **Antes:** traga a main mais nova e rode o portão de novo.
- **Ordem:** banco → site. Nenhuma função do servidor é esperada; se aparecer, pare e diga.
- **Dado autorizado:** marcar o estado em cada venda pronta e **recalcular as contas prontas do Comercial** (mês, itens do mês, clientes, ordem da compra e a conta da 99). **Autorizado pelo dono em 29/12/2026, às 18:41.** Pergunta do Cowork: "posso mandar para a fila o Comercial sem cancelados nem devolvidos, recalculando os totais do Dashboard comercial e do Painel de recompra?" Resposta dele: "Sim, mande".
- **Não se toca** em `pedidos`, `clientes`, `pedido_itens`, nas listas de disparo nem nas contas do Painel do vendedor.
- **Antes e depois:** guarde os totais por mês. Vendas + cancelados + devolvidos tem de dar o total antigo; a conferência da casa dá zero diferença; as duas portas do disparo ficam idênticas; nada executável por visitante.
- **Conferência no ar, só leitura:** o Dashboard e o Painel de recompra no mesmo mês com os mesmos números, a linha "Fora da conta" e o filtro "Situação".

Texto para o dono sempre em português de gente, sem códigos.
