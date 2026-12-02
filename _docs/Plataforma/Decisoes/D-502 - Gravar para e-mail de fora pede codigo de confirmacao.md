---
id: D-502
aliases: [D-502]
titulo: "Gravar para e-mail de fora pede código de confirmação"
tipo: decisao
data: 2026-12-02
status: vigente
revisa: ["[[D-457 - E-mail de fora da empresa|D-457]]"]
revisada_por: []
complementa: []
area: [painel-chat-automacoes]
tags: [decisao, area/painel-chat-automacoes, chat-2]
---
# D-502 · Gravar para e-mail de fora pede código de confirmação (02/12/2026, SESSAO-68)

Palavras do dono (02/12/2026, 04:03–04:04, respondendo as perguntas da noite do Chat 2.0): *"A confirmação vai para o próprio e-mail, e um usuário só pode pedir duas confirmações a cada 30 segundos. Esses 30 aumentam de 30 em 30 a cada 2 erros ou tempo ultrapassado, resetando o temporizador do usuário para 30 toda 00 horas ou se ele confirmar o e-mail da chamada em que ele está participando."*

Vale **só para e-mail de fora** da Domoby (resposta do dono, 02/12 04:04); `@domoby.com.br` não pede código. A plataforma manda um **código de 6 dígitos para esse e-mail** (pela automação do n8n, com o Gmail da empresa); a pessoa digita na janela "Gravar". O código é guardado só como resumo, vale **10 minutos**, até 5 tentativas, **só para aquela chamada e aquela pessoa**. **Limite por pessoa, no banco:** até **2 pedidos por janela**; a janela começa em **30 s** e cresce **+30 s a cada 2 falhas** (código errado ou código que venceu sem uso); volta a **30 s à meia-noite (Brasília)** ou quando a pessoa **confirma** o e-mail na chamada em que está. A tela mostra quanto falta para pedir de novo. ↩️ Revisa o "aviso de confirmação" da noite.

Decisão do dono. Demanda: [[SESSAO-68 - Chat 2.0 - Decisoes do Dono e Portao de Qualidade]] · portão: [[SESSAO-68 - Portao de qualidade]] · handoff: [[handoff_2026_12_02_sessao68_chat2_decisoes_do_dono]].
