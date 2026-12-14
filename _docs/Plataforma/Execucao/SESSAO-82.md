---
titulo: "SESSAO-82 — diário de execução"
tipo: execucao
data: 2026-12-14
atualizado: 2026-12-14
tags: [execucao, sessao, area/comercial, area/logistica-rotas, area/acesso-usuarios]
---

# 📓 SESSAO-82 — diário (fila do Escritório, 14/12/2026)

Demanda: [[SESSAO-82 - Painel do Vendedor - Programacao da Rota]] · Handoff: [[handoff_2026_12_14_sessao82_painel_do_vendedor]].
Ramo `sessao-82-painel-do-vendedor-rota`, nascido da 81 (aprovada, não publicada). Modo fila: sem dono na conversa.

## Escopo entregue

As frentes **1 a 5, 8 e 9** (o caminho que a própria demanda abre quando falta tempo); o **"Pedir esta vaga" escondido**; as frentes **6 e 7** (pedido de vaga, reserva, aba da logística, avisos do sino) ficam para a **82b**. As permissões de pedir vaga e de ver/responder os pedidos de vaga já nascem no catálogo, **reservadas**, e já estão nos cargos (o Vendedor e os três da logística) — a 82b só liga as portas.

## Decisões técnicas

- Catálogo num arquivo novo (`20261214160000_plt_82_catalogo`): a 81 ainda não está no ar, mas o arquivo dela é o que o publicador da 81 liga — não se reescreve.
- **O fechamento** em tabela própria (`plt_saidas_fechadas`), não em `plt_rotas_saida` — o porquê na [[D-624 - A capacidade dos caminhoes e o dia ou a saida fechada|D-624]].
- **A regra da carga** em `plt_privado.fn_carga_*`; `plt_fn_entregas_do_dia` **não foi recriada** (porta trancada pela impressão digital das atualizações de 11/12; a recriação pede o marcador e uma prova a mais). A bateria prova que as duas contas batem.
- A ordem das paradas de uma saída: `fn_vagas_paradas` repete a ordem da Programação (a salva; sem ela, o mais perto a partir da última com ponto; sem ponto no fim) — a mesma conta de `fn_rota_inserir`.
- **O anonimato** é montado no banco (`plt_fn_vendedor_dia`): o `case` só abre os dados quando a condição é VERDADEIRA (`coalesce(… = …, false)` — [[Memoria - Banco e SQL 2#E-433|E-433]]).
- **Os km pelas ruas:** um modo novo da `calcular-rota` (`modo: 'acrescimo'`): confere o login localmente e o motor (`plt_fn_servidor_pode_sair`: de dentro de um teste do espião não sai nada — a tela fica com a linha reta), pede os pontos à porta só da máquina (`plt_fn_vagas_pontos`), calcula sem e com o pedido (cache primeiro; 1,1 s entre as consultas ao serviço) e devolve **só números**.
- **O sinal ao vivo:** gatilhos nas tabelas que já mudam com os fatos (programar, desprogramar, ordenar, entregar, não entregue — todos passam por `plt_programacoes` —, a parada avulsa, o "Sai às", o fechamento e a capacidade) mandam "mudou" com `{dia}` no tópico `plt-aviso:vagas` (uma vez por dia por transação). Mudança só de data prevista de pedido **não** avisa (anotado como pendência).
- O espião: as portas novas que gravam o que não tem marca recusam de dentro do teste no começo (a frase de sempre) e entram em `PODE_DENTRO` com o motivo (o gerador só trata portas de antes de 11/12).
- Na bateria antiga: o bloco da SESSAO-27 reaplica tudo; agora cada catálogo reaplicado usa o corpo do mais novo ([[Memoria - Migrations Aplicador e Ensaio 2#E-434|E-434]]); o bloco da SESSAO-55 esperava que um operador sem Rotas lesse os caminhões — agora recebe a lista vazia (Frente 8).

## Erros e correções

1. A prova do anonimato reprovou na primeira rodada: o pedido da fábrica saía aberto (E-433). Corrigido e coberto (um previsto da fábrica também).
2. A bateria inteira parou no catálogo antigo reaplicado (E-434). Primeira correção (pular os catálogos antigos) quebrou a conversão; a segunda (o corpo do mais novo) passou.
3. Na bateria inteira, a ponte de teste reconverte quem nasce pelas colunas antigas — o bloco novo reconfirma o cargo das pessoas de teste depois de criar.
4. Na tela: `Selecao` com valor vazio ficava muda ([[Memoria - Front Telas e React 2#A-329|A-329]]); a busca de endereço fora do ar não abria o mapa para marcar à mão — agora abre na fábrica.
5. As provas das permissões: (a) a matriz não achou a permissão do painel — a pergunta morava só numa regra privada; as portas do calendário e do dia passaram a perguntar ao motor também (a matriz prova na porta pública); (b) o público "logistica" mudou (o Gabriel e a Géssica saem dos avisos da logística — é o pedido do dono): a prova aceita essa saída e só ela; (c) a prova do espião "sem tabela nova" contava a tabela dos fechamentos (de outra frente, depois do espião) — fica de fora pelo nome; (d) os dois sinais novos ganharam o gesto na prova "de dentro não sai, de fora sai" (o do caminhão zera a marca "já avisei nesta transação", porque a prova roda numa transação só).
6. Na bateria inteira, um pedido de outro bloco caía no mesmo dia da prova do painel: a prova escolhe um dia útil sem pedido nenhum.
7. Um `cd` no terceiro comando (para rodar o gerador) — reincidência da E-74, sem efeito (dentro da mesa); depois só caminhos absolutos.

## Arquivos

- Banco: `supabase/migrations/20261214160000_plt_82_catalogo.sql` (gerado), `20261214170000_plt_82_painel_vendedor.sql`, `20261214180000_plt_82_cargos.sql`; bateria `supabase/testes/blocos/sessao-82-painel-vendedor.mjs` (+ a ligação em `testar-migrations.mjs`, os dois ajustes acima); `scripts/permissoes/gerar.mjs` (o arquivo do catálogo), `scripts/permissoes/espiao-filtro.mjs` (`PODE_DENTRO`).
- Função do servidor: `supabase/functions/calcular-rota/index.ts` (o modo "acrescimo").
- Tela: `src/comercial/paginas/PainelVendedor.tsx`, `src/comercial/vagas/{api.ts, api.test.ts, ProgramacaoDaRota.tsx, JanelaDoDia.tsx, ModalSimular.tsx}`, `src/paginas/Caminhoes.tsx` + `src/paginas/caminhoes/CapacidadeVagas.tsx`, `src/admin/{capacidade.ts, vendedorTiny.ts}`, `src/paginas/equipe/EditarUsuario.tsx`, `src/permissoes/{catalogo.ts, telas.ts, guardaDosBotoes.test.ts}`, `src/App.tsx`.

## Medições

- Ensaio local (o bloco, a saída com 40 paradas, 5 rodadas, mediana): calendário de 3 semanas 6,5 ms; o dia 20,5 ms; a simulação do dia 38,2 ms; "melhores datas" 50,2 ms. **O ×100 no banco real e o EXPLAIN com dado de produção não foram feitos** (a fila não toca o banco real) — ficam para o publicador, na janela (roteiro no handoff).
- Rede (ambiente local): a aba abre com 1 requisição (`plt_fn_vendedor_painel`); o toque no dia, 1 (`plt_fn_vendedor_dia`); a busca de móveis, 1 por busca (com "Ver mais" por cursor); os km pelas ruas, 1 no toque.
- Pacote: JS inicial 175,6 KB comprimido (antes 175 KB); a tela do vendedor é um pedaço próprio (6,8 KB comprimido); Caminhões 5,8 KB.

## O que os dados dizem (da demanda, lidos pelo dono no banco vivo em 14/12 05:10) (banco vivo, lido em 14/12 às 05:10; confira de novo antes de escrever)
- **A rota é montada perto da data.**
  - Das programações dos últimos 60 dias, 114 foram feitas no próprio dia, 184 na véspera e só 38 com 2 a 5 dias de antecedência.
  - Às 05:10 de 14/12, `plt_programacoes` não tinha nenhuma linha com data de hoje em diante.
  - **Consequência:** a ocupação de um dia tem de somar os **previstos**, ou a tela mostra tudo livre. Previstos são os vivos de `plt_privado.vw_pedidos_para_rota`, sem programação, com `data_prevista` naquele dia, fora da retirada (a regra da SESSAO-79).
  - Para 15/12 e 16/12 eram 27 pedidos e 59 unidades.
- **O volume** segue a regra de `plt_fn_entregas_do_dia` (a versão viva está na última migration que a recria): unidades × `qtd_volumes` do produto achado por `plt_privado.fn_produto_do_item(codigo, descricao)`, com vazio ou 0 contando 1, sem frete ([[D-063 - Frete nao vira peca de producao o resto nasce no PCP e o PCP|D-63]]).
  - **O item do pedido não se liga ao produto pelo id**: nenhum dos 1.134 itens dos últimos 90 dias bate pelo id. A ligação é pelo código ou pelo nome. Use sempre essa função.
  - Dos 1.342 móveis vendidos nos últimos 90 dias, 1.124 têm volume no Tiny e só 46 têm mais de 1. Na prática, 1 volume ≈ 1 móvel.
  - 331 dos 563 produtos ativos estão sem volume (quase todos sem venda). Medidas de embalagem: só 2 têm.
- **Carga por rota** (Hyundai HR, 60 dias, 70 rotas): média de 4,6 pedidos e 8,6 volumes; mediana de 7; p90 de 15,1; máximo de 58. HR - Shaolin: 9 rotas, com média de 3,8 volumes.
  - Rotas por dia: cerca de 2 de terça a sexta e cerca de 1,5 na segunda e no sábado. Nenhuma no domingo.
- **`plt_caminhoes`:** Hyundai HR (3), HR - Shaolin (4) e Fiorino - Shaolin (5). A `capacidade` é texto livre e está nula nos três.
- **Vendedor do pedido:** `pedidos.raw->>'id_vendedor'`, também em `pedidos.vendedor`, que é o nome.
  - 968751856 = "Morais" (Gabriel Ferreira de Morais).
  - 1041888907 = "Gessica - vendedora" e "Gessica" (Lisandra Gessica).
  - 1053514220 = Felipe (saiu).
  - 0 ou vazio = fábrica ou sem vendedor.
  - Há 1 pedido "Morais" com id 0 (26/10): ele fica anônimo.
- **O cargo `vendedor`** tinha 95 permissões às 05:10 (confira depois da 81, que recalcula o catálogo), entre elas `rotas.programacao.programar`, `rotas.programacao.desprogramar`, PCP, Estoque e o Comercial inteiro.
  - Uso nos últimos 30 dias: Géssica, 4 navegações e 1 entrada; Gabriel, nenhum registro.
- **`plt_geocache`** pode ser lido por qualquer pessoa ativa (`plt_geocache_leitura`). As linhas `rota:carro:…` trazem a chave com os pontos de cada rota.
  - Só `src/rotas/api.ts` (`buscarRotaPelasRuas`) lê direto pelo navegador.

