---
id: D-757
aliases: [D-757]
titulo: "As regras técnicas do puxador do FACTORY (número, medidas, fitas, tubos)"
tipo: decisao
data: 2026-12-23
status: provisoria
revisa: []
revisada_por: []
complementa: [D-750]
area: [produtos]
tags: [decisao, area/produtos, provisoria, factory]
---
# D-757 · ⏳ PROVISÓRIA — As regras técnicas do puxador do FACTORY (número, medidas, fitas, tubos) (23/12/2026, SESSAO-93)

⏳ Escolhas da SESSAO-93, esperando o dono.
1. **O número da peça** é o da forma 3D do FACTORY (a posição da peça na varredura dele, 1, 2, 3…). A lista do FACTORY dá às cópias de um componente (gavetas iguais) o número da primeira; o puxador dá a cada peça física o seu, casando pela chapa e, entre cópias, pela ordem (a mesma regra do `PcpEtiquetas.casa` do FACTORY) e confere medida e material com a peça da forma. Provado nos 5 que já tinham 3D: os 127 números batem com o 3D do sistema.
2. **O comprimento é o sentido do veio** (regra 3 do contrato): quando o FACTORY diz que o veio corre na menor medida, as duas trocam. Assim as fitas "C" e "L" batem com o rótulo do próprio FACTORY (C = lados do comprimento).
3. **As fitas** vão para c1/c2 ou l1/l2 pela medida de cada borda com fita, lida da geometria da chapa.
4. **Os tubos** (não estão na forma 3D) ganham os números depois das chapas; a parede é a estimativa do próprio FACTORY (1,2 mm).
5. **As medidas e o peso** saem da ficha da Carga do FACTORY; o móvel cuja medida (ou a da forma 3D) passa de 15 mm da do modelo fica de fora com o motivo. **Exceção, um a um, por código (rodada 2), pronta mas vazia:** um móvel posto na lista `MEDIDA_A_CONFERIR` entra com "medida a conferir" se a regra confirmar que a sobra é só na altura, a ficha bate e o tampo é engrossado; o pacote leva a altura montada. A Mesa de reunião com central de carregamento cabe nela (sobra de 30 mm = o tampo engrossado), mas só entra quando o dono disser (perguntado no chat em 24/12, 00:49, sem resposta; o pedido mandava deixar entrar só se fosse a central).
6. **Ferragens:** o leitor não dá a lista; vão vazias. **Consumo:** os metros de fita por fita, somados das bordas.
7. **A pasta do FACTORY nunca é tocada:** os dados e o plugin são copiados para uma pasta provisória (apagada no fim) e o leitor roda com um APPDATA só dele.
8. **A versão do FACTORY** (o texto do `versao.txt`) vai no resumo e no pacote, fora da impressão do conteúdo.

Demanda: [[SESSAO-93 - Produtos - Puxar do Factory]] · handoff: [[handoff_2026_12_23_sessao93_produtos_puxar_do_factory]] · diário: [[SESSAO-93]] · mapa: [[MOC - Produtos]].
