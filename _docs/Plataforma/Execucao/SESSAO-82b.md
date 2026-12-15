---
titulo: "SESSAO-82b — diário de execução"
tipo: execucao
data: 2026-12-14
atualizado: 2026-12-14
tags: [execucao, sessao, area/comercial, area/logistica-rotas]
---

# 📓 SESSAO-82b — diário (fila do Escritório, 14/12/2026, noite)

Demanda: [[SESSAO-82 - Painel do Vendedor - Programacao da Rota]] (as frentes 6 e 7, as provas que ficaram e os ajustes da revisão da 82) · Handoff: [[handoff_2026_12_14_sessao82b_pedidos_de_vaga]] · a parte 1: [[SESSAO-82]].
Ramo `sessao-82b-painel-do-vendedor-vagas`, nascido da 82 (aprovada, não publicada). Modo fila: sem dono na conversa; nenhuma pergunta ao chat foi precisa (a mudança de dado — os motivos iniciais — está autorizada no pedido).

## Decisões técnicas

- **Quatro atualizações**, depois das da 82: `20261214190000_plt_82b_catalogo` (gerada; o gerador passou a gravar nela — a da 82 vai ao ar antes e não se reescreve), `20261214195000_plt_82b_motivo_tipo` (o check dos tipos de motivo com `vaga_recusa`, validado — [[Memoria - Migrations Aplicador e Ensaio 1#A-330|A-330]]), `20261214200000_plt_82b_pedidos_de_vaga` (toda a estrutura) e `20261214210000_plt_82b_motivos_recusa` (o único dado: 4 motivos).
- **Fatos + projeção** ([[D-629 - O pedido de vaga e a reserva com prazo duas tabelas a validade geral e a vencida na leitura|D-629]]): `plt_vagas` nasce na porta de pedir e só muda pelo gatilho dos fatos (`fn_vaga_projetar`, com a marca `plt.vagas_projecao`); `plt_vagas_fatos` só cresce. As duas na lista do espião (a marca, o guarda — o fato pendura no pedido de vaga — e a limpeza; a exceção de apagar é a de sempre, `plt.espiao_limpeza`).
- **Vencida na leitura** (`fn_vaga_ativa`): nenhum relógio. A ocupação = paradas + reservas que valem (`fn_vagas_ocupacao`); a ligada conta a carga do pedido e o tira dos previstos.
- **A trava da saída**: `pg_advisory_xact_lock` pela chave (dia, caminhão, saída) em aprovar e em "aceitar esta data"; a ocupação é lida DEPOIS da trava.
- **Fechar ao programar**: gatilho em `plt_programacoes` (insert e troca de dia/caminhão/saída) — qualquer caminho de programar passa por ali. O real fecha o real; o teste fecha o do teste.
- **Os avisos**: `fn_avisar_publico` para o pedido (público `vagas_logistica`) e um insert direto para o vendedor (`vaga_resposta`), com o filtro de cada um na gravação. Dentro do teste os dois nascem marcados.
- **As portas da 82 recriadas** (o calendário, o dia, a simulação, a capacidade) e as da logística (os candidatos com a chave `reserva`; o calendário com `reservas`), partindo da versão viva, com "RECRIADA DEPOIS DA TROCA".
- **O sinal ao vivo**: + `plt_vagas` e + `plt_pedido_datas` (a data mudada na plataforma). A data do Tiny não: a tabela dos pedidos é da integração ([[D-631 - A reserva fecha ao programar os avisos dos pedidos de vaga e o sinal ao vivo|D-631]]). Quem vê os pedidos de vaga também ouve o tópico (o contador).
- **A tela**: "Pedir esta vaga" em cada saída simulada; "Meus pedidos de vaga" num botão (abre no toque); o Simular bloqueado com o pino na fábrica; bairro e cidade na simulação; a aba "Pedidos de vaga" na Programação; o selo e "Programar na reserva"; as reservas no calendário (semana) e em "Já programadas"; a validade em Capacidade e vagas; a lista de recusa em Utilitários › Motivos da entrega ([[D-630 - A logistica responde o pedido de vaga aprovar recusar desfazer e aceitar a data sugerida|D-630]], [[D-632 - A tela do vendedor o Pedir esta vaga o pino na fabrica e Meus pedidos de vaga no toque|D-632]]).

## Erros e correções

1. **O check dos motivos** (2ª rodada da bateria): a base da 51 validava o check e as linhas novas o quebravam. O validate saiu da base (E-19); o check novo mora num arquivo pequeno, reaplicado logo depois da base nas cadeias da bateria (A-330).
2. **`replace` com `$'`** no roteiro que acrescentou uma função: o bloco das permissões duplicou e a função ficou pela metade ([[Memoria - Git Shell e Windows 2#E-435|E-435]]). Recortado por posição e refeito.
3. **A trava das portas do espião** (as atualizações de 11/12, rodadas duas vezes na prova do espião) recusava a versão recriada dos candidatos e do calendário. A trava (no gerador e nos dois arquivos, idênticos — `espiao-filtro.mjs --conferir` = "igual") passou a aceitar a versão marcada "RECRIADA DEPOIS DA TROCA", como a do gerador das permissões (A-326). No banco real nada muda: aquelas atualizações já estão ligadas.
4. **A prova do anonimato** pegou o id do card da programação dentro de "Meus pedidos de vaga" (do próprio vendedor, mas a regra é nenhum id): a projeção guarda a programação sem o card.
5. Na tela: o texto "ainda não ocupam" no singular; a mesma recusa aceita duas vezes virava duas reservas — agora o banco recusa ("Você já aceitou uma data…").
6. Um `cd` para dentro da própria mesa ao rodar os tipos (sem estrago; E-435).

## Arquivos

- Banco: as quatro atualizações acima; a base da 51 sem o validate; a trava das duas atualizações do espião de 11/12 e o gerador `scripts/permissoes/espiao-filtro.mjs`; `scripts/permissoes/gerar.mjs` (o arquivo do catálogo); bateria `supabase/testes/blocos/sessao-82b-pedidos-de-vaga.mjs` (+ a ligação e as cadeias em `testar-migrations.mjs`; `espiao.mjs`: as tabelas novas de outra frente).
- Tela: `src/comercial/vagas/{api.ts, ModalSimular.tsx, JanelaDoDia.tsx, ProgramacaoDaRota.tsx, MeusPedidosDeVaga.tsx, pedidosDeVaga.test.ts}`, `src/rotas/{pedidosDeVaga.ts, AbaPedidosDeVaga.tsx, AbaProgramar.tsx, AbaCalendario.tsx, AbaJaProgramadas.tsx, api.ts}`, `src/paginas/{Programacao.tsx, Utilitarios.tsx, caminhoes/CapacidadeVagas.tsx}`, `src/admin/capacidade.ts`, `src/notificacoes/api.ts`, `src/permissoes/catalogo.ts`.

## Medições

- Ensaio local (o bloco, 60+ pedidos de vaga, mediana de 5): a lista da logística ~52 ms antes do ajuste (a conta da ocupação passou a ser só para os que aguardam); o contador 2,2 ms; o detalhe 15,6 ms; os demais no handoff. **O ×100 e o EXPLAIN no banco real** ficam para o publicador.
- Rede (ambiente local): a aba do vendedor abre com 1 requisição (o calendário); "Meus pedidos de vaga", 1 no toque; o dia, 1 no toque; pedir, 1 (e o calendário relê). A aba da logística: a lista + o contador (a dívida); o detalhe, 1 no toque.
- Pacote: JS inicial 175,6 KB comprimido (igual); a tela do vendedor 6,8 → 10,1 KB; a Programação 36,8 KB.

## Rodada 2 (revisão r1, 14/12 noite)

1. **Uma leitura por toque.** O gesto relê só o que está na tela: na logística, a lista (que traz a contagem e atualiza o contador da aba) — o detalhe respondido é esquecido e fecha junto; no vendedor, o calendário depois de pedir, e "Meus pedidos" depois de cancelar/aceitar/ligar (o calendário de trás relê UMA vez, ao fechar a janela, se algo mudou). O **eco** do sinal ao vivo do próprio gesto é ignorado (a tela guarda a hora do último gesto; o sinal que chega até 5 s depois não relê — não é relógio). Medido na rede (ambiente local): pedir = escrita + 1 leitura (era 3); recusar = escrita + 1 (era 9); aceitar = escrita + 1 (era 4); fechar "Meus pedidos" = 1.
2. **A lista dentro dos 50 ms.** A linha a mais só conta (não é montada); a ocupação é somada **por conjunto**, só das saídas da página com pedido aguardando (a mesma conta de `fn_vagas_ocupacao` — a bateria compara); o item é montado na mesma consulta (sem uma chamada por linha). Perfil local (70 pedidos em 20 saídas): 38 → 7,5 ms; na bateria (60+ pedidos): p95 **12,7 ms** (era 80,8).
3. **O aviso do sino** abre "Meus pedidos de vaga" também com o painel já aberto (a tela observa o `?vagas=1`).
4. **A recusa já aceita**: "Meus pedidos" traz `tem_seguinte`; a tela troca os botões por "Data aceita: veja o pedido novo." O banco recusa outra data se houver um pedido seguinte que não foi cancelado.
