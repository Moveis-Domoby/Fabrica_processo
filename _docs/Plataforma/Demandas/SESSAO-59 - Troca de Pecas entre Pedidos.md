---
titulo: "SESSAO-59 — Trocar peças entre pedidos, sem voltar ao PCP"
tipo: demanda
status: entregue no ramo
data: 2026-12-01
atualizado: 2026-12-01
tags: [plataforma, demanda, area/kanban-producao, area/pcp, area/expedicao]
---

# 🎯 SESSAO-59 — Trocar peças entre pedidos, sem voltar ao PCP

> Gravada pela fila do Escritório em 01/12/2026, a partir do pedido planejado com o dono no Cowork (01/12, ~02:00). O texto abaixo é o pedido, fiel. Status: `🔨 em desenvolvimento`.

## Leitura da sessão

- Mapas: [[MOC - Kanban e Producao]] · [[MOC - PCP]] · [[MOC - Expedicao]]
- Decisões que regem: [[D-201 - O PEDIDO NOVO USA PELO PCP A PECA SEM DONO QUE JA ESTA|D-201]] (o fato que troca o dono da peça no lugar) · [[D-330 - Mover para o PCP a peca em producao volta ao PCP como vaga|D-330]] · [[D-132 - O PCP segue o Tiny pedido Faturado Pronto para envio|D-132]]
- Banco: [[Banco - PCP e Liberacao 3]] · [[Banco - Cards e Eventos do Kanban]]
- Design: [[Design - Kanban Execucao e Qualidade]] · [[Design - Logistica ROTAS e Pedidos]]

## O pedido do dono (texto fiel)

**Origem:** pedido de suporte da fábrica (Solicitações · Melhoria · prioridade 8 · Alta, com o print da janela "Liberar peça do pedido 14020" de 30/11, 11:59), planejado com o dono no Cowork em 01/12, por volta das 02:00.
- **Confira se o número 59 está livre na main.**
- A demanda **não existe no cofre**. Este pedido é a demanda inteira. O primeiro passo é gravá-la (veja "Regras desta mesa").

**O texto do suporte:** *"Os pedidos poderiam ser liberados sem necessariamente terem que voltar ao pcp. Poderia ser trocado dentro de limpeza, corte, montagem etc."*

**Como o dono explicou:** um pedido tem a mesa pronta, esperando a expedição. Outro pedido, mais urgente, tem a mesma mesa ainda no FITAMENTO. Troca-se o pedido dono das duas peças: o urgente fica com a pronta, e o outro fica com a do FITAMENTO, exatamente onde ela está. **Nada muda além do pedido dono de cada peça.**

**Respostas do dono (01/12, 02:10):**
1. **Etiqueta física:** não é problema da plataforma. Quem troca sabe o que está fazendo. Sem reimpressão, sem aviso e sem bloqueio por causa disso.
2. **A troca vale para qualquer card de peça de pedido**, não só para a peça pronta. O exemplo do suporte foi entre FITAMENTO e LIMPEZA E EMBALAGEM.

## Como é hoje (banco vivo, lido em 01/12 por volta da 01:55; confira de novo antes de escrever)

- **`plt_fn_liberar_peca`** (com `plt_privado.fn_liberar_peca_avaliar` e `plt_fn_liberar_peca_destino`):
  - só aceita peça **pronta** (setor `aguardo` ou `rotas`) e em perfeito estado;
  - o destino precisa ter **a vaga ainda no PCP** (`fn_vagas_pedido` com `card_id is null` e a mesma `fn_chave_peca`);
  - se o destino já tem esse móvel liberado, recusa com *"O pedido N já tem esse móvel liberado para a produção — a peça só vai para um pedido que ainda espera esse móvel no PCP."* É o erro do print;
  - quando passa, **arquiva** a peça de origem, **cria uma peça nova** no destino (em `aguardo`) e devolve o pedido de origem ao PCP (ou ao stand-by).
- **Esse jeito não serve para a troca.** Arquivar uma peça em produção cortaria a execução aberta, a fila, a pessoa e os tempos dela.
- **Já existe um fato que troca o dono de uma peça no lugar:** `peca_vinculada`.
  - A projeção `plt_privado.fn_projetar_peca_vinculada` muda `pedido_id`, `card_pai_id`, `item_seq`, `indice_unidade`, `total_unidades`, `item_codigo` e `item_descricao`. Depois recalcula a liberação dos dois pedidos com `fn_recalcular_liberacao`.
  - Hoje quem usa é `plt_privado.fn_vincular_peca_producao` (peça de reposição ou de pedido cancelado passando para um pedido), entre outras.
  - Ele tem um segundo gatilho, `fn_destino_peca_vinculada`, que só age quando a peça tem `destino_pendente_em`.
- **Armadilha:** o índice único `plt_cards_unidade_vaga_uq` (pedido, item, k, código, descrição) **não é adiável**.
  - Trocar duas peças de vaga direto bate nele.
  - A troca precisa de um passo intermediário dentro da mesma transação, **sem gravar na história um fato que não aconteceu** (por exemplo, "a peça ficou sem pedido").

## O que fazer

### Frente 1 · A troca no banco (uma regra só)

- **Uma porta de leitura** (nome sugerido `plt_fn_troca_avaliar(p_peca_id, p_numero)`), numa requisição:
  - **com `p_numero` vazio:** devolve a peça de origem (pedido, k/n, setor · etapa, entrega prevista) e se ela pode trocar, com o motivo quando não pode;
  - **com o número do outro pedido:** devolve as peças desse pedido que podem trocar com ela. Cada uma vem com k/n, setor · etapa, quem está trabalhando nela e a entrega prevista do pedido. Se nenhuma puder, devolve o motivo em português de gente.
- **Uma porta de escrita** (nome sugerido `plt_fn_trocar_pecas(p_peca_a, p_peca_b, p_motivo, p_chave, p_tiny)`):
  - uma transação só, **idempotente** pela chave do gesto: o mesmo toque repetido produz um efeito só;
  - trava as duas peças e os dois cards de pedido **sempre na mesma ordem** (pelo id), para duas trocas ao mesmo tempo não se travarem;
  - confere tudo de novo depois de travar;
  - grava **um fato em cada peça** (nome sugerido `peca_trocada`). O fato guarda o pedido de antes e o de depois, o k/n de antes e o de depois, a outra peça, o motivo, a chave e o autor;
  - a projeção troca **só o vínculo**: pedido, card do pedido, item, k/n, e o código e a descrição do item **do pedido novo** (como o `peca_vinculada` faz). Ela pode reaproveitar a projeção do `peca_vinculada` ou ser uma irmã dela. Escolha, resolva o índice único e registre a escolha;
  - recalcula a liberação dos dois pedidos;
  - registra no log de atividade e na Auditoria, em português;
  - o sino avisa o PCP e a logística: *"Fulano trocou a Mesa X entre os pedidos 14020 e 14030: o 14030 ficou com a peça de PEDIDOS EM AGUARDO e o 14020 com a do FITAMENTO."*;
  - o quadro, o PCP, a Expedição e o tablet que estiverem abertos mudam na hora, pelo aviso ao vivo de sempre.
- **O que NÃO muda (pedido do dono: só o dono de cada peça muda):**
  - setor, etapa, posição na fila, execução aberta, quem está trabalhando, pausa, tempos, qualidade, etiquetas (marcadores), anexos, mensagens e história de cada peça;
  - tudo isso é da peça física e fica com ela;
  - o que a tela mostra a partir do pedido (número, cliente, entrega prevista) passa a ser do pedido novo, naturalmente.
- **Quando pode trocar** (o banco recusa explicando o motivo, e a tela nem oferece):
  - as duas são peças de pedido (`tipo = 'unidade'`, com `pedido_id`), de **pedidos diferentes**;
  - **mesmo móvel:** a mesma `fn_chave_peca` (produto, cor e medidas);
  - cada uma está num setor de produção (`papel_no_fluxo = 'producao'`) ou em PEDIDOS EM AGUARDO;
  - nunca vale para peça em ESTOQUE, em EM DECISÃO PÓS DEVOLUÇÃO ou em ROTAS;
  - nunca vale para peça arquivada, cancelada (etapa que cancela a fabricação), danificada, entregue ou retirada por entrega parcial;
  - as duas não podem estar prontas ao mesmo tempo, porque aí não há nada a adiantar *(provisória)*;
  - nenhum dos dois pedidos pode estar entregue ou cancelado, nem no Tiny nem pela plataforma;
  - **pedido programado para entrega** que ficaria com a peça menos adiantada: recusa com *"O pedido N está programado para a entrega de dd/mm: tire-o da programação antes."* É a mesma regra que o "Não lançar agora" já usa em `plt_fn_liberar_peca`.
- **Pedido adiantado no Tiny** (Faturado, Pronto para envio ou Enviado) que fica com a peça que não está pronta:
  - a janela mostra a situação real;
  - no mesmo gesto, oferece as mesmas saídas da janela de liberar peça: "Voltar para Em aberto (Tiny)", "Voltar para Preparando envio (Tiny)" ou "Deixar como está";
  - a mudança vai pela fila de saída para o Tiny que já existe;
  - confira o que `plt_privado.fn_pedido_voltar_pcp` faz além do Tiny. Se devolver ao PCP um pedido sem vaga aberta mostrar algo estranho, use só a parte do Tiny. Registre a escolha.
- **Quem pode** *(provisória)*: a mesma permissão de "Liberar peça" (logística e admin, `fn_pode_ver_expedicao`). Se o PCP tiver um papel próprio que libera unidades, ele entra também.
- **Motivo:** opcional, até 300 letras.

### Frente 2 · As telas

- **No menu do card de peça de pedido** (no quadro e na janela do card, ao lado de "Mover para o PCP"): **"Trocar com peça de outro pedido"**. Só aparece para quem pode, e só nos cards que podem trocar.
- **A janela "Trocar peça do pedido N":**
  - campo "Com qual pedido?" (o número), no mesmo padrão de busca da janela de liberar peça;
  - quando acha o pedido, mostra as peças desse móvel no outro pedido, uma por linha: k/n, setor · etapa e quem está nela;
  - se houver só uma, ela já vem marcada; se houver mais de uma, a pessoa escolhe;
  - antes de confirmar, mostra o resumo com as entregas previstas. Exemplo: *"O 14030 fica com a peça de PEDIDOS EM AGUARDO (pronta). O 14020 fica com a peça do FITAMENTO · Fitando."*;
  - motivo opcional, o aviso do Tiny quando couber (frente 1) e o botão **"Trocar"**;
  - os erros do banco aparecem na própria janela, em português;
  - lê uma vez quando o pedido é encontrado, nunca a cada letra digitada.
- **Na janela "Liberar peça" (a do print):**
  - quando o destino já tem esse móvel em produção, a janela mostra a oferta no lugar do erro vermelho. Exemplo: *"O 14030 tem esta mesa no FITAMENTO · Fitando. Trocar? A pronta vai para o 14030 e o 14020 fica com a do fitamento, sem voltar ao PCP."*;
  - se o destino tiver mais de uma, mostra a lista, com a **menos adiantada já marcada** (é a que mais adianta o pedido de destino) *(provisória)*;
  - escolhendo trocar, some a pergunta "Lançar produto novo para o PCP…" e o botão vira "Trocar";
  - quando o destino ainda tem a vaga no PCP, a janela segue exatamente como hoje.
- **Tablet:** nenhum botão novo, mas o card no tablet mostra o pedido novo na hora.
- Vale no computador, a 375 e a 768, com botão grande.

### Frente 3 · O cofre

- As decisões provisórias registradas.
- O esquema do banco atualizado com as portas e o fato novos.
- A memória de execução e o handoff.

## Decisões provisórias desta demanda (registre como ⏳)

1. Só troca peça de pedido com peça de pedido. Peça de reposição de estoque fica fora, porque ela já entra pela "Liberar unidades".
2. Quem pode: a permissão de "Liberar peça" (logística e admin), mais o PCP se ele tiver papel próprio para liberar.
3. Duas peças prontas não trocam entre si.
4. Pedido programado para entrega não fica com a peça menos adiantada.
5. Os tempos ficam com a peça física e nada é recalculado.
6. Na janela de liberar peça, vem marcada a peça menos adiantada do destino.

## Fora do escopo

- **Etiqueta física:** reimprimir, avisar ou bloquear. É decisão do dono, não é provisória.
- Troca com peça de reposição de estoque ou sem pedido. Pode virar ideia no handoff.
- Botão novo no tablet.
- Mudar o "Mover para o PCP", o "Liberar unidades" ou o caminho de hoje do "Liberar peça" quando o destino ainda tem a vaga no PCP.
- Mexer no n8n.
- Apagar ou editar fato: nunca. Correção é fato novo.

## Critérios de aceite

- [ ] **O caso do dono:** o pedido A tem a Mesa X 1/1 em PEDIDOS EM AGUARDO, e o pedido B tem a Mesa X 1/1 no FITAMENTO, com alguém fitando. Depois da troca:
  - a peça que era de A continua em PEDIDOS EM AGUARDO e agora é do B (1/1);
  - a peça que era de B continua no FITAMENTO, com a mesma pessoa, a execução aberta e o tempo correndo, e agora é do A;
  - nenhuma peça nasce, nenhuma é arquivada e nenhum pedido volta ao PCP;
  - B passa a contar como completo, e A deixa de contar.
- [ ] **O caso do suporte:** a troca entre FITAMENTO e LIMPEZA E EMBALAGEM funciona do mesmo jeito.
- [ ] **B com 2 Mesas X em produção:** a lista mostra as duas, e a troca mexe só na escolhida.
- [ ] **Recusas com o motivo:** móvel diferente (cor ou medida), mesmo pedido, pedido entregue ou cancelado, peça cancelada, danificada, em ROTAS ou em ESTOQUE, as duas prontas, pedido programado que ficaria com a menos adiantada, e quem não tem permissão.
- [ ] **O mesmo toque duas vezes** gera uma troca só. Duas trocas ao mesmo tempo sobre as mesmas peças: uma passa e a outra recusa, sem travar.
- [ ] **O índice único da vaga** não estoura em nenhum caso.
- [ ] **O registro:** a história das duas peças, a Auditoria e o sino contam a troca.
- [ ] **Janela de liberar peça:** com o móvel do destino em produção, ela oferece a troca; com a vaga ainda no PCP, segue como hoje.
- [ ] **Tiny:** um pedido "Pronto para envio" que fica com a peça não pronta mostra as 3 saídas, e elas funcionam.
- [ ] Prints da janela no computador, a 375 e a 768.

## Regras desta mesa (fila do Escritório)

- **O dono não responde durante a execução.** O que faltar vira decisão provisória registrada.
- **Grave a demanda** em `_docs/Plataforma/Demandas/SESSAO-59 - Troca de Pecas entre Pedidos.md`, no padrão do `TEMPLATE - Demanda.md` (status `em desenvolvimento`), com o texto deste pedido. Ponha a linha da 59 na Ordem das Sessões.
- **Ciclo do `CLAUDE.md`:**
  - task list espelhando as frentes;
  - diário em `_docs/Plataforma/Execucao/SESSAO-59.md`;
  - um commit por frente;
  - tsc, lint, vitest, build e a bateria do banco. Se uma falha já existia antes, só registre.
- **Banco:**
  - leia no banco vivo, antes de escrever, as funções citadas em "Como é hoje";
  - as atualizações são numeradas a partir de `20261201100000_` e ficam só escritas em arquivo;
  - siga a Lei de Desempenho e Escala: índice no que filtrar, uma requisição por janela, nada de polling.
- **Valide no navegador** com o usuário de teste o que der antes da subida: o item do menu, a janela, os estados e os textos (com as respostas simuladas nos testes da tela). **Não troque peças de pedidos reais para testar.**
- **ClickUp:** não mexa.
- **Handoff** em `_docs/Handoffs/`:
  - como testar, passo a passo;
  - as provisórias em português de gente;
  - a ideia da troca com peça de reposição, para depois.
- **Reporte:** `_escritorio/handoffs/sessao-59-troca-de-pecas-entre-pedidos-reporte.md`. Na primeira linha do "O que foi feito (para o dono)", escreva **"PRONTO PARA SUBIR"** ou **"NÃO SUBA AINDA — motivo"**.

## Para o publicador

- **Banco:** aplique as atualizações na ordem, conferindo antes e depois:
  - as portas novas existem;
  - quem pode executar cada uma está certo;
  - o "Liberar peça" de hoje segue igual.
- **Funções do servidor:** nenhuma esperada.
- **Conferência no ar, só leitura:**
  - abrir "Trocar com peça de outro pedido" num card real;
  - digitar um pedido que tenha o mesmo móvel e ver a lista aparecer;
  - **sem confirmar. Não troque peças de pedidos reais.**
- **Depois, o site.**

Texto para o dono sempre em português de gente, sem códigos.

## Resultado (preencher ao entregar)

📦 Entregue no ramo em 01/12/2026 (fila do Escritório), esperando a revisão e a publicação: [[handoff_2026_12_01_sessao59_troca_de_pecas]] · diário [[SESSAO-59]] · provisórias [[D-405 - Troca de pecas so entre pecas de pedido|D-405]]…[[D-410 - Na janela de liberar peca vem marcada a menos adiantada|D-410]].
