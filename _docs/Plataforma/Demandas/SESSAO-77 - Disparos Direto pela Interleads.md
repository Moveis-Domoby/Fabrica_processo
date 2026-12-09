---
titulo: "SESSAO-77 — Disparos direto pela Interleads"
tipo: demanda
status: entregue no ramo
data: 2026-12-09
atualizado: 2026-12-09
tags: [plataforma, demanda, comercial, area/comercial]
---

# 🎯 SESSAO-77 — Disparos direto pela Interleads: modelo aprovado, atendimento configurável e respostas de volta

> Gravada pela fila do Escritório em 09/12/2026. Nasce da main (`c30abce`). Branch: `sessao-77-disparos-pela-interleads`. Atualização do banco: `20261209100000`. Os números 74, 75 e 76 estão reservados para as permissões novas.

## O pedido (o dono, 08/12/2026 23:15)

- "Manda para a fila realizar tudo, só não dispara nenhuma mensagem pra ninguém."
- "Deixa isso sendo possível configurar dentro do sistema domoby, no sistema domoby vamos melhorar a tela de disparo, podendo adicionar etiquetas, selecionar o atendente responsável e tudo mais desse tipo."
- **Atualização, 23:28:** "Cadastrei uma mensagem de utility com o nome principal de status_atualizado para utilizar de testes disparando para o meu numero 74999334788"

O modelo de teste é `status_atualizado` (Utilidade, português, aprovado), com três variáveis numeradas: "Olá, {{1}}. Passando para informar que o seu pedido {{2}} foi atualizado para o status: {{3}}. Caso tenha alguma dúvida, é só responder esta mensagem." O envio continua sendo do dono, depois da publicação, só para esse número e só com esse modelo.

## Critérios de aceite

- [x] Nenhuma mensagem enviada, nada mudado na conta da Interleads, nenhum dado existente alterado.
- [x] A lista guarda o modelo e o atendimento; o membro guarda os números da Interleads; o segredo só o servidor lê.
- [x] Lista com modelo sai pela Interleads; sem modelo, o caminho antigo no servidor (e a tela não dispara).
- [x] Contato achado com e sem o 9º dígito; conversa aberta reaproveitada; etiquetas somadas; nunca manda duas vezes.
- [x] A resposta marca "respondeu" e passa a conversa; a falha de entrega encerra com o motivo; evento repetido não muda nada.
- [x] Cartão e janela "Mensagem e atendimento", "Iniciar disparo" com modelo e tarifa, conversa no histórico, Configurações › Interleads.
- [x] Testes das regras, do servidor e das telas; bateria do banco; vitrine em 375, 768 e 1280, claro e escuro.
- [x] O modelo de teste do dono, `status_atualizado`, é suportado: na vitrine e nos testes, com o texto exato.
- [ ] O teste de envio de verdade: é do dono, depois de publicado (o handoff diz como).

## Leitura da sessão

- O pedido da fila: `_escritorio/handoffs/sessao-77-disparos-pela-interleads-prompt-claude-code.md` e os anexos dele (fora do git)
- [[MOC - Comercial]] · [[Banco - Comercial]] · [[PLT - Comercial - Maquina de Estados do Disparo]] · [[SUPA - Comercial - Edge Functions]]

## Decisões

[[D-532 - O disparo sai direto pela Interleads com modelo aprovado|D-532]] · [[D-533 - Etiquetas e quem atende se configuram por lista na tela|D-533]] · provisórias: [[D-534 - A conversa e passada quando o cliente responde|D-534]] · [[D-535 - O segredo das respostas mora numa tabela so do servidor|D-535]] · [[D-536 - O que cada falha do disparo faz e nunca mandar duas vezes|D-536]]

Diário: [[SESSAO-77]] · Handoff: [[handoff_2026_12_09_sessao77_disparos_pela_interleads]]
