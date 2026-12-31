---
id: D-892
aliases: [D-892]
titulo: "O teste de velocidade mede até 3 vezes e vale a melhor medida"
tipo: decisao
data: 2026-12-30
status: provisoria
revisa: []
revisada_por: []
complementa: []
area: [processo]
tags: [decisao, area/processo, testes, desempenho, provisoria]
---
# D-892 · ⏳ PROVISÓRIA — O teste de velocidade mede até 3 vezes e vale a melhor medida (30/12/2026, SESSAO-102)

Todo teste de velocidade da bateria do banco passa por **um ajudante único** (`supabase/testes/velocidade.mjs`). Ele mede; se passou do teto, **mede de novo ali mesmo** (no mesmo ponto do banco de teste, sem fechar a transação), **até 3 vezes**, com pausas de 1 s e 3 s. **Vale a melhor medida**; as três saem na tela. **Nenhum teto mudou.** Reprovou nas 3 (com a vez do PC garantida pelo condutor): é lentidão de verdade, a bateria reprova e o fim diz em separado "velocidade: N" e "funcionamento: N". Onde a mesma conferência misturava velocidade e funcionamento (índice + teto; contagem de etiquetas + teto; pessoas do scorecard + teto), elas viraram duas: **o funcionamento não ganha segunda chance**. A medida que grava só repete desfazendo a tentativa (ponto de volta) ou fazendo outra igual. A bateria aponta (como reprovação) teste novo que mede tempo por fora do ajudante.

**Por quê:** com o PC dividido entre várias mesas, o mesmo teste deu 122 ms numa rodada e 323 ms noutra — o teto reprovava código bom e a bateria inteira (24 min) era repetida por isso. **Desfazer:** `tentativas: 1` no ajudante volta ao comportamento antigo.

Demanda: [[SESSAO-102 - Testes do Banco Um por Vez]] · diário: [[SESSAO-102]] · lição: [[Memoria - Processo de Sessao Cofre e Dono#E-561|E-561]] · mapa: [[MOC - Processo de Trabalho]].
