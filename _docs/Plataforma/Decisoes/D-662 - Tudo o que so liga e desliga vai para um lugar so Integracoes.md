---
id: D-662
aliases: [D-662]
titulo: "Tudo o que só liga e desliga vai para um lugar só: Configurações › Sistema › Integrações"
tipo: decisao
data: 2026-12-18
status: vigente
revisa: []
revisada_por: []
complementa: ["[[D-202 - OS AVISOS QUE CADA UM RECEBE ESCOLHIDOS EM CONFIGURACOES|D-202]]"]
area: [interface, tiny-n8n]
tags: [decisao, area/interface, area/tiny-n8n]
---
# D-662 · ✅ Tudo o que só liga e desliga vai para um lugar só: Configurações › Sistema › Integrações (17/12/2026, SESSAO-87)

✅ Decisão do dono, registrada pela SESSAO-87 (fila do Escritório).

Decisão do dono (17/12, 17:39): "concatenar algumas rotas redundantes como rota de apenas ligar ou desligar api vai para um único lugar". As nove chaves (saldo do estoque com o Tiny, reposição automática, entregue vai ao Tiny, consulta de hora em hora, respostas da Interleads, mensagem da véspera, chamadas, gravação, avisos com o sistema fechado), o acesso da fábrica no Tiny, os avisos para outros programas, as chaves de acesso e o espaço usado moram em Integrações. As telas Chat, Chamadas, API e integrações, Interleads e Espaço dos arquivos deixaram de existir; nas telas de onde uma chave saiu fica o estado e o link "Mudar em Integrações", sem botão.

- Cada chave chama a mesma porta de hoje e sempre pergunta antes.
- A tela abre com uma leitura só (a porta `plt_fn_integracoes_abrir`).

Demanda: [[SESSAO-87 - Configuracoes por Area e Integracoes]].
