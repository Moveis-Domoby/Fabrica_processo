---
titulo: Comercial — Dicionário de Métricas
tipo: nota
atualizado: 2026-12-29
tags: [comercial, plataforma, metricas, definicoes, glossario]
---

# 📐 PLT — Comercial — Dicionário de Métricas

> [!info] Origem e estado
> Migrada do cofre da loja (Painel de Recompra) em 17/09/2026. Vale para o módulo Comercial na plataforma da fábrica — as RPCs foram copiadas **sem alteração** na SESSAO-19 e a paridade foi verificada ao centavo na SESSAO-20, então as definições abaixo valem no banco novo.

> [!warning] Regra de ouro
> Duas palavras do produto ainda têm **duas definições vivas ao mesmo tempo**: *itens* e *custo*. Antes de dizer que um número está errado, confira qual definição aquele componente está usando. *("Recorrente" foi unificado em 2026-09-09 — ver abaixo.)*

---

## 🔴 Termos ambíguos (resolver isso é dívida técnica)

### "Itens" — duas definições

| Onde | O que significa | Fonte |
|---|---|---|
| `vendas_marketing.numero_itens` | **unidades vendidas** | vindo do Tiny (hoje via a view sobre o pipeline da fábrica) |
| `vw_clientes_consolidados.total_itens` | soma dessas unidades | `SUM(numero_itens)` |
| Coluna "Itens" da tabela de clientes | unidades | `SUM(numero_itens)` no período |
| `fn_dashboard_items.quantidade` | **ocorrências** (linhas de item) | `COUNT(*)` desde a migration `20260801042738` do recompra |
| `fn_dashboard_top_items_overall.quantidade` | ocorrências | idem |
| `plt_fn_comercial_menos_comprados.vezes` (SESSAO-99) | ocorrências — a mesma base da linha de cima (Catálogo + Fora = o total dela no mesmo período); agrupadas pelo **produto do cadastro** no catálogo e pelo nome digitado fora dele | a conta pronta por código e nome ([[D-836 - A conta do menos comprados nasce na venda pronta e a regra e lida na hora\|D-836]]) |

**Por que mudou:** a migration `20260801042738_change_items_count_logic.sql` trocou `SUM(item_qtd)` por `COUNT(*)` porque os campos de quantidade no JSON do Tiny eram pouco confiáveis (formatos variados, ausência caindo no default `1`). Contar ocorrências é robusto e mede **popularidade**, não volume. A decisão é defensável — e o rótulo da UI foi corrigido em 2026-09-08 (DT-G4: `SeasonalityHeatmap` passou a escrever "Em {count} pedido(s)", contagem mantida por decisão do time).

> [!todo] Decisão de fundo ainda pendente
> Ocorrências × unidades continua sendo uma escolha por métrica. A solução estrutural (tabela de itens + catálogo, DT-BD3) ficou na Sessão 3 do plano antigo — ver [[PLT - Comercial - Legado e Cutover]].

### "Recorrente" — ✅ UMA definição (unificado em 2026-09-09, decisão #4)

**Recorrente = cliente com 2 ou mais pedidos NA VIDA, independente do período filtrado.**

Vale em todos os lugares: `fn_dashboard_scorecards.recurrents` (KPIs e ScorecardsRow) e `fn_filter_customers.is_recorrente` (badges da tabela). Migration `20260909200000` do recompra (DT-F14), portada com o resto na S19; validado na loja: ano 2026 → KPI 558 = tabela 558.

Histórico: até a Fase E existiam duas definições ("recorrente do período" na tabela = 1ª compra anterior ao início do período); a decisão #4 (2026-09-08) escolheu **2+ na vida** e a tabela divergiu do KPI até 2026-09-09 (DT-F14, `handoff_2026_09_09_sessao0_1.md` (no `_Docs/Handoffs/` do repo antigo da loja — não migrado)).

> [!note] A definição unificada infla janelas curtas — comportamento conhecido e aceito
> "Recorrente" pelo histórico completo significa que quase todo mundo que compra num mês qualquer já é recorrente. A **Taxa de Recompra** é, portanto, uma métrica híbrida: numerador *lifetime*, denominador *período*. Em janelas curtas ela tende a 100%.

### "Custo da campanha" — duas definições

| Coluna | Origem |
|---|---|
| `listas_disparo.custo_disparo` | manual, legado |
| `vw_scorecards_lista.custo_total_real` | `COALESCE(tarifa_aplicada × total_enviados, custo_disparo, 0)` |

O `COALESCE` faz o fallback **silenciosamente**. Campanhas antigas e novas não são comparáveis sem olhar se `tarifa_aplicada IS NULL`.

---

## ✅ Venda, cancelado e devolvido em todo o Comercial (SESSAO-101, 29/12/2026)

| Termo | Definição |
|---|---|
| **Venda** | Pedido que existe no Tiny (o excluído não entra), não cancelado (a situação) e sem o marcador "Devolvido". Cancelado **e** devolvido conta uma vez, como cancelado ([[D-880 - Venda e o que nao foi cancelado nem devolvido e o Comercial inteiro fica sem eles|D-880]]). |
| **Todos os números abaixo** | Contam **só venda**: pedidos, faturamento, clientes, recorrentes, gráfico, sazonalidade, mais e menos comprados, recompradores, recordes, frequência e tempo entre compras; a "ordem da compra" e a vida do cliente também. Cliente sem nenhuma venda não é cliente da conta. |
| **Fora da conta** (Dashboard) | Os cancelados e os devolvidos do mesmo período dos cards, em número e valor. Vendas + cancelados + devolvidos = o total de antes. |
| **Situação "Cancelados e devolvidos"** (Painel de recompra) | Os clientes com esses pedidos no período, inclusive quem nunca teve venda; "Pedidos na vida" e "recorrente" continuam contando só venda. |
| **Disparo** | O ganho da campanha e o "último pedido" das mensagens continuam vendo **todos** os pedidos ([[D-884 - O disparo continua vendo todos os pedidos|D-884]]). |

## ✅ Métricas do painel principal (KPICards — `/comercial/recompra`)

Fonte única: `fn_dashboard_scorecards(p_filters jsonb)` — desde a Fase E (2026-09-08) recebe o **mesmo objeto de filtros** da tabela. ↪️ 29/12 (SESSAO-101): a tela lê `plt_fn_comercial_numeros(p_filters)`, que devolve os mesmos números + a conta de fora.

| Card | Fórmula |
|---|---|
| **Total Clientes** | `COUNT(DISTINCT identidade)` no período |
| **Total Pedidos** | `COUNT(id)` no período |
| **Faturamento** | `COALESCE(SUM(valor_pedido), 0)` no período |
| **Novos** | `total_clients − recurrents` |
| **Recorrentes** | clientes do período com `COUNT(id)` de vida ≥ 2 |
| **Taxa de Recompra** | `(recurrents / total_clients) × 100`, 1 casa |

> [!note] "Novos" não é aquisição
> Significa "cliente cuja vida inteira tem exatamente 1 pedido", não "cliente adquirido neste período". O card mede *unicidade de vida*.

---

## ✅ Métricas do Dashboard (ScorecardsRow — `/comercial/dashboard`)

Mesma RPC, com seletor de período próprio (default `all`).

| Card | Fórmula |
|---|---|
| Fat. Total | `SUM(valor_pedido)` no período — rótulo vira "(Período)" quando o seletor não está em "Tudo" (DT-G12, corrigido 2026-09-08) |
| Total Pedidos | `COUNT(id)` no período |
| Clientes Únicos | distinct identidade no período |
| Recompradores | clientes do período com vida ≥ 2 |
| Taxa Recompra | `recurrents / total_clients × 100` |
| Ticket Médio | `total_revenue / total_orders` |

---

## ✅ Métricas de campanha (vw_scorecards_lista)

Denominador base — **exclui quem teve erro de envio**:

```sql
total_enviados = count(*) FILTER (
  WHERE data_envio IS NOT NULL
    AND (motivo_perda IS NULL OR motivo_perda <> 'erro_envio_mensagem')
)
```

| Métrica | Fórmula |
|---|---|
| `receita_gerada` | `COALESCE(SUM(valor_ganho) FILTER (status='ganho'), 0)` |
| `custo_total_real` | `COALESCE(tarifa_aplicada × total_enviados, custo_disparo, 0)` |
| `taxa_resposta_pct` | `100 × total_respondidos / NULLIF(total_enviados,0)` |
| `taxa_conversao_pct` | `100 × total_ganhos / NULLIF(total_enviados,0)` |
| `ticket_medio` | `receita_gerada / total_ganhos` (ou `0`) |
| **`roi_pct`** | `(receita − custo) / custo × 100` se `custo > 0`, senão **`NULL`** (UI mostra `—`) |

`roi_pct` é ROI clássico (lucro sobre investimento), **não** retorno bruto. ROI de 0% = empatou.

> [!warning] ROI em campanha em andamento parece prejuízo consolidado
> Enquanto houver membros abertos, Conversão 0% e ROI −100% são **parciais** — a view está certa (reconciliada em produção em 10/09), o problema é apresentação. Ficou planejado exibir "ROI (parcial)" (Sessão 8 do plano antigo, nunca executada).

---

## ⚠️ Métricas com pegadinha de leitura

### "Tempo médio entre compras" — truncamento (DT-BD7, aberto)

`EXTRACT(DAY FROM interval)` descarta as horas: 45 dias e 20 horas viram 45. A média fica **sistematicamente subestimada**. Correto: `EXTRACT(EPOCH FROM (...)) / 86400`.

### Semântica do período no TransitionChart (DT-G8, aberto)

O filtro `data_compra >= p_start` incide sobre a **compra de chegada**. Com o default de 3 meses, o gráfico responde:

> *"Dos clientes que fizeram a 2ª compra nos últimos 3 meses, quanto tempo eles levaram."*

E **não** "tempo médio entre compras nos últimos 3 meses". Nada na UI explica isso — fonte clássica de "o número não bate".

### Segmentação do PurchaseFrequencyChart é por período, não por vida

Com `period='all'` (default) coincide com a vida. Ao trocar para "6 meses", um cliente com 10 compras históricas mas 1 no semestre cai no balde **"1 compra"**. Nada na UI avisa. *(O erro de cálculo do Ticket Médio do gráfico — dividir por clientes — foi corrigido em 2026-09-08, DT-G5: hoje divide por pedidos do segmento.)*

### `LIMIT 15` silencioso (DT-BD8, aberto)

Segmentos com mais de 15 compras no período são descartados — a soma das barras de faturamento por segmento pode não bater com o card Fat. Total.

---

## ✅ Painel do vendedor — Meus clientes e Meus resultados (SESSAO-83, 23/12/2026)

> [!note] Mesma regra em todo o Comercial (↪️ 29/12/2026, SESSAO-101)
> As métricas do **Painel do vendedor** seguem a regra do dono de 14/12 e 23/12/2026: **não contam cancelados nem devolvidos**. Desde a SESSAO-101 ([[D-880 - Venda e o que nao foi cancelado nem devolvido e o Comercial inteiro fica sem eles|D-880]]) o Painel de Recompra e o Dashboard comercial (acima) seguem a **mesma regra**, escrita uma vez só no banco. O que ainda difere entre as telas é a **pessoa** (aqui pelo CPF/CNPJ; lá pelo telefone) e o "recomprador" (aqui 7 dias; lá 2 pedidos em qualquer intervalo). Banco: [[Banco - Comercial]] (blocos de 23/12 e 29/12/2026).

| Termo | Definição |
|---|---|
| **Venda** | Pedido que existe no Tiny (o excluído não entra), não cancelado (a situação) e sem o marcador "Devolvido". Cancelado **e** devolvido conta uma vez, como cancelado. |
| **Pessoa** | O CPF/CNPJ (só dígitos, 11+); sem documento, o telefone só com dígitos e **sem o 55** (8+); sem os dois, o cadastro do cliente. Uma pessoa pode ter vários cadastros. |
| **Vendedor** | O código do vendedor no pedido do Tiny (`id_vendedor`), ligado à pessoa da equipe (`plt_usuarios.vendedor_tiny_id`). 0 ou vazio = sem vendedor / fábrica: não entra em vendedor nenhum. Empresa e varejo não se separam. |
| **Cliente do vendedor** | Pessoa com pelo menos uma **venda** com ele. A janela mostra só os pedidos feitos com ele. |
| **Faturamento / Vendas / Ticket** | Soma / número das vendas do vendedor no período (pela data do pedido); ticket = faturamento ÷ vendas. |
| **Clientes** | Pessoas distintas com venda dele no período. |
| **Novo** | A **primeira venda da vida** da pessoa, na loja inteira, caiu no período ([[D-730 - Novos e recompra no Painel do vendedor\|D-730]]). |
| **Voltou a comprar (recompra)** | Venda com ele no período **7 dias ou mais** depois da primeira venda da vida da pessoa. Quem é novo e volta no mesmo período conta nos dois. |
| **Sem comprar há N dias** | A **última venda na loja inteira** foi há N dias ou mais (quem comprou depois com outro vendedor sai). Ordem: o maior total com ele primeiro. "Todos": a compra mais recente **com o próprio vendedor** primeiro (e é ela que aparece — [[D-727 - Em Todos a ultima compra e a feita com o proprio vendedor|D-727]], 23/12). |
| **O período** | Mês atual: do dia 1 até **ontem**, contra os mesmos dias do mês anterior (mais curto: até o último dia dele). Mês fechado: inteiro × inteiro. No dia 1: "Ainda sem dias fechados". |
| **Entregas no prazo** | Dos pedidos-venda dele **entregues na plataforma** no período, quantos até a data prevista que vale; sem data prevista não conta como no prazo. Antes de 19/10/2026: "Sem registro" ([[D-731 - Entregas no prazo do vendedor\|D-731]]). |
| **Móveis que mais vendeu** | Os 5 itens das vendas do período cujo produto é **móvel** (`produtos.tipo_estoque_efetivo`), em unidades; empate, pelo valor. |
| **Fora da conta** | Cancelados e devolvidos dos pedidos feitos no período, em número e valor. |

## 📏 Convenções de janela temporal (módulo de disparo)

| Timer | Unidade | Onde |
|---|---|---|
| `janela_resposta_dias` (default 3) | **dias úteis, pulando só domingo** (sábado conta, feriado não é tratado) | `addDiasUteisSemDomingo` |
| `janela_resultado_dias` (default 7) | **dias corridos** | `addDiasCorridos` |
| `intervalo_disparo_segundos` (default 60) | segundos, mas a granularidade real do cron é **1 minuto** | `enviar-proximo-disparo` |

## Ver também

- [[PLT - Comercial - Identidade do Cliente]] · [[PLT - Comercial - Maquina de Estados do Disparo]]
- [[PLT - Comercial - Telas]] · [[PLT - Comercial - Debito Tecnico]] · [[SUPA - Comercial - Dominio de Dados]]
