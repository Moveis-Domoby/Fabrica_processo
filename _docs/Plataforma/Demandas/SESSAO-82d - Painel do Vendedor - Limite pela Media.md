---
titulo: "SESSAO-82d — Painel do vendedor: o limite do dia pela média de móveis que sai, sem configurar caminhão"
tipo: demanda
status: entregue no ramo
data: 2026-12-17
atualizado: 2026-12-17
tags: [plataforma, demanda, area/comercial, area/logistica-rotas]
---

> Gravada pela fila do Escritório em 17/12/2026 a partir do pedido (o arquivo da fila: `_escritorio/handoffs/sessao-82d-limite-pela-media-prompt-claude-code.md`). O pedido é a demanda inteira; o texto abaixo é o dele. Nasce da [[SESSAO-82 - Painel do Vendedor - Programacao da Rota]]. Entrega: [[handoff_2026_12_17_sessao82d_limite_pela_media]] · diário [[SESSAO-82d]] · decisões [[D-640 - O limite do dia pela media de moveis que sai sem configurar caminhao|D-640]]…[[D-643 - O ClickUp sai da casa nenhuma sessao mexe mais nele|D-643]].

# 🎯 SESSAO-82d — Painel do vendedor: o limite do dia pela média de móveis que sai, sem configurar caminhão

**Origem:** o dono, no chat com o Cowork, em 17/12/2026, à 01:16, depois de ver que a tela dos vendedores (82 e 82b, no ar desde 15/12) não mostra nada, porque nenhum caminhão foi liberado nem configurado.
- O texto fiel está abaixo.
- **Ordem de publicar nesta madrugada:** "Sim, publicar nesta madrugada", 17/12, 01:2x.

**Frente:** `sessao-82d-limite-pela-media`. Nasce da **main de hoje**: a 81, a 82, a 82b e a 82c estão no ar. As suas atualizações do banco vêm depois das que já estão na main.
**A demanda não existe no cofre.** Este pedido é a demanda inteira. Grave-a em `_docs/Plataforma/Demandas/SESSAO-82d - Painel do Vendedor - Limite pela Media.md` e acrescente a linha na Ordem.

## O pedido do dono (texto fiel)
> **17/12, 01:16** — "1 - Vamos momentaneamente colocar uma regra de que a media de moveis que realmente saem em uma entrega é o limite para os vendedores, pedidos que ainda nao foram programados devem ocupar a tela dos vendedores no dia da data de entregas do mesmo, por exemplo: O pedido ainda nao foi programado e a data de entrega dele é para sexta feira, com isso na tela dos vendedores,a sexta ja deve aparecer ocupada com esse pedido, puxe apenas a media de moceis por enquanto, nada mais que isso
> 3 - J revisei e estou de acordo [as decisões provisórias do plano do Painel do vendedor]
> 4 - Fodase o clickup, para de usar isso ai"
>
> **A resposta dele à pergunta do Cowork** ("a média é por dia ou por saída do caminhão?"): **"Por dia, sábado à parte"**.
> - O Cowork tinha mostrado os números dos últimos 60 dias: cerca de 16 móveis por dia de segunda a sexta, 12 no sábado e 8 por saída.

## Leitura da sessão
- **Mapas:** [[MOC - Comercial]] · [[MOC - Logistica e ROTAS]]
- **Handoffs no cofre:** [[handoff_2026_12_14_sessao82_painel_do_vendedor]] · [[handoff_2026_12_14_sessao82b_pedidos_de_vaga]] · [[handoff_2026_12_14_sessao82c_vendedores_ligados_ao_tiny]].
- **O código de hoje:** as portas do painel, do dia, da simulação, do pedido de vaga e da aprovação.
  - Estão nas atualizações do banco da 82 e da 82b.
  - **Vale a versão mais nova de cada porta:** a 82b recriou o painel, o dia e a simulação.
- **Telas:** `src/comercial/vagas/` · `src/rotas/AbaPedidosDeVaga.tsx` · `src/paginas/caminhoes/CapacidadeVagas.tsx`
- [[PLT - Lei de Desempenho e Escala]] · [[PLT - Como Funcionam as Permissoes]]

## Como é hoje (main de 15/12)
- **O painel só mostra dias quando existe caminhão liberado.** Para isso o caminhão precisa estar marcado "aparece para os vendedores" e ter limite e saídas.
  - Hoje os três caminhões estão desligados e sem limite. O vendedor vê "a logística ainda não abriu vagas", e o "Simular" fica apagado.
- **A ocupação do dia já soma os previstos:** pedidos vivos sem programação, na data de entrega deles, fora da retirada.
  - Mas ela só conta o que está programado nos caminhões liberados.
- **A unidade da carga é "volumes"**, pela regra única do volume do produto.
- **O pedido de vaga e a reserva são por saída** (dia + caminhão + rota).
- **Fechar é por saída** de um caminhão. Não existe fechar o dia inteiro sem caminhão.
- **Números reais** (programações dos últimos 60 dias, todos os caminhões):
  - por dia com entrega: 45 dias, média de 15,3 móveis e mediana de 14;
  - segunda a sexta: 38 dias, média de 15,8;
  - sábado: 7 dias, média de 12,4;
  - por rota: 87 rotas, média de 7,9.

## O que fazer

### Frente 1 · O "modo média" (provisório, por ordem do dono)
- **Quando vale:** enquanto **nenhum** caminhão estiver liberado para os vendedores com limite e saídas.
  - Quando a logística liberar um caminhão do jeito que já existe, o modo configurado volta a mandar e o modo média sai de cena sozinho *(provisória: o dono disse "momentaneamente")*.
  - Hoje os três estão desligados, então o modo média passa a valer assim que publicar.
- **A unidade é o móvel**, não o volume: "puxe apenas a média de móveis".
  - A contagem é a quantidade de unidades dos itens do pedido, sem frete. É a mesma conta de "móveis" que a logística já usa, só que contando unidades.
  - Na tela, a palavra é "móveis".
- **O limite do dia** é a média de móveis que **saiu** por dia de entrega nos últimos 60 dias.
  - Conta as programações com data já passada, **de todos os caminhões**, só nos dias que tiveram entrega.
  - São **duas médias**: uma para segunda a sexta e outra para sábado. Domingo não tem saída.
  - Arredonde para inteiro (para baixo).
  - A média se refaz sozinha a cada leitura, sem relógio e sem tabela nova. Ela entra na mesma requisição do painel e tem de caber no teto de desempenho.
- **A ocupação do dia** soma, na mesma unidade (móveis):
  - **o programado do dia em qualquer caminhão**, porque a média foi tirada de todos;
  - **as reservas ativas daquele dia**;
  - **os previstos sem programação na data de entrega deles.** É a regra que o dono descreveu: o pedido sem programação com entrega na sexta deixa a sexta ocupada.
- **Livre** = limite − ocupação, nunca abaixo de zero. O rótulo segue: Folgado · Apertado (80%) · Lotado · Sem saída.
- **Nada além disso:**
  - nenhuma média por caminhão ou por saída;
  - nada de cubagem;
  - nenhuma configuração nova para a logística preencher.

### Frente 2 · A tela do vendedor no modo média
- **O calendário** aparece com os dias de segunda a sábado das próximas 3 semanas, com "X de Y móveis" e as partes da barra: na rota, reservado, previsto e livre.
  - Some o aviso "a logística ainda não abriu vagas".
  - Mostre uma linha discreta: "Limite pela média de móveis que saíram por dia nos últimos 60 dias".
- **O dia, num toque:**
  - as rotas já programadas daquele dia, se houver, com o anonimato de sempre e a contagem em móveis;
  - os previstos sem caminhão;
  - "X de Y móveis no dia".
- **A simulação** responde **pelo dia**: "Cabe no dia" ou "Passa da média do dia em N móveis".
  - Se o dia já tem rota programada, mantenha a posição sugerida e os km e minutos a mais na melhor rota existente, do jeito de hoje.
  - Se não tem, mostre só o cabe ou não cabe.
  - "Melhores datas" passa a listar os próximos dias com folga.
- **O pedido de vaga no modo média pede o dia,** sem caminhão nem saída.
  - A reserva aprovada conta no dia.
  - A trava da aprovação passa a ser pelo dia.
  - Dois aprovados ao mesmo tempo não passam da média sem a confirmação.

### Frente 3 · O lado da logística no modo média
- **Na aba "Pedidos de vaga":**
  - o pedido do modo média chega com o dia;
  - a logística pode aprovar **só o dia** ou já escolher caminhão e saída;
  - recusar e desfazer continuam iguais.
- **Configurações › Caminhões › Capacidade e vagas:**
  - um quadro "Modo média ativo", com as duas médias da hora (segunda a sexta e sábado) e de quantos dias elas saíram;
  - **"Fechar o dia inteiro"**, com o motivo, que vale no modo média, sem caminhão. Pense em 25/12 e 01/01.
  - Reaproveite a tabela dos fechamentos se der (um fechamento sem caminhão vale o dia todo) e diga a escolha na decisão.
- **O modo configurado continua funcionando** para quando a logística quiser usar.

### Frente 4 · O cofre: as provisórias confirmadas e o ClickUp fora
- **As provisórias confirmadas:** marque como **confirmadas pelo dono em 17/12, 01:16** ("J revisei e estou de acordo") todas as decisões provisórias da 82, da 82b e da 82c, e as do plano que elas registraram.
  - Atualize o índice das decisões.
  - As da Frente 1 nascem já confirmadas (são do dono), menos a marcada como provisória.
- **O ClickUp sai da casa:**
  - O dono não quer mais o ClickUp ("para de usar isso ai").
  - Tire a regra do ClickUp do `CLAUDE.md` da raiz, da nota do repositório que ele copia, das Regras de Ouro (se estiver lá) e do modelo de demanda.
  - Registre a decisão do dono.
  - Nenhuma sessão mexe mais no ClickUp.

## Fora do escopo
- Meus clientes e Meus resultados (a 83, parada).
- Cubagem e média por caminhão.
- Mudar a regra dos previstos, que já está certa.
- O Tiny.
- Dados existentes: nenhuma mudança de dado.

## Critérios de aceite
- [ ] **Sem nenhum caminhão liberado:**
  - o vendedor vê as 3 semanas de segunda a sábado com "X de Y móveis";
  - o limite de segunda a sexta e o de sábado batem com uma consulta direta no banco (médias dos últimos 60 dias, por dia com entrega, todos os caminhões).
- [ ] **O caso do dono:**
  - um pedido vivo, sem programação, com entrega numa sexta, faz a sexta aparecer com os móveis dele em "previsto" e a vaga diminuída;
  - para outro vendedor, ele aparece anônimo (bairro, cidade e móveis);
  - programado em qualquer caminhão, ele passa de "previsto" para "na rota" sem contar duas vezes.
- [ ] **Liberar um caminhão** do jeito configurado volta ao modo configurado, e desligar volta ao modo média.
- [ ] **Simulação** pelo dia, e o pedido de vaga pelo dia: aprovar só o dia, aprovar com caminhão e saída, a trava pelo dia.
- [ ] **"Fechar o dia inteiro"** deixa o dia "Sem saída" para o vendedor, com o motivo.
- [ ] **A prova do anonimato** segue verde com o modo média.
- [ ] **Desempenho:** a porta do painel com p95 ≤ 150 ms e a do dia ≤ 50 ms no ensaio, sem varredura grande. Índice, se precisar.
- [ ] **Testes:** a bateria do banco, lint, tipos, testes e build verdes.
- [ ] **Telas** no celular (375) e no tablet (768). Teste no navegador com o usuário de teste, sem nada sair, e apague os rastros.
- [ ] **Cofre:**
  - as provisórias confirmadas e o ClickUp fora das regras;
  - diário e handoff com "como testar passo a passo";
  - verificador com zero erro.

## Para o publicador
- **Só entre 22h e 5h.** Fora disso, pare. A ordem do dono é publicar nesta madrugada; se não couber até as 5h, pare e diga.
- **Ordem:** banco → funções (se houver) → site.
- **Nenhuma mudança de dado existente.** Se surgir uma linha de configuração nova, ela é estrutura prevista no handoff.
- **Depois de ligar, confira só lendo:**
  - as duas médias que a porta calcula batem com a consulta direta;
  - os três caminhões seguem desligados, então o modo média está valendo.
