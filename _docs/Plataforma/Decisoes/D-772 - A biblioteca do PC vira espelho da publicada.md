---
id: D-772
aliases: [D-772]
titulo: "A biblioteca do PC vira espelho da publicada: o que saiu do pacote sai daqui"
tipo: decisao
data: 2026-12-23
status: provisoria
revisa: []
revisada_por: []
complementa: [D-770]
area: [produtos]
tags: [decisao, area/produtos, factory, provisoria]
---
# D-772 · ⏳ PROVISÓRIA — A biblioteca do PC vira espelho da publicada: o que saiu do pacote sai daqui (23/12/2026, SESSAO-95)

⏳ Escolha do pedido da SESSAO-95, esperando o dono. Nas pastas da biblioteca (móveis e variações, ferragens e variações, materiais, componentes, construção, orgânico e usinagens), o arquivo que existe no PC e não existe mais no pacote publicado **sai daqui para a cópia de segurança** (nunca é apagado). Ficam de fora a lixeira, o cache e as cópias "copia-antes-…" do FACTORY, e os arquivos de trabalho que o próprio pacote do Parizot nunca leva (.log, .tmp, .skb, .bak). Projetos, sobras, etiquetas, consumo, opções e a pasta do PCP não se trazem nem se tiram.

No código, só sai o arquivo que estava na versão anotada da última atualização (o mesmo cuidado do atualizador do próprio FACTORY): arquivo que nunca veio de uma versão publicada fica.

**Desfazer:** a volta pela cópia de segurança (`--voltar`), ou trocar a regra para "só traz, nunca tira".

Demanda: [[SESSAO-95 - Factory - Atualizar pelo Drive]] · handoff: [[handoff_2026_12_23_sessao95_factory_atualizar_pelo_drive]] · diário: [[SESSAO-95]] · uso: [[PLT - FACTORY - Atualizar pelo Drive e puxar de novo]] · mapa: [[MOC - Produtos]].
