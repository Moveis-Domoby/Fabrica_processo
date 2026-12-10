---
titulo: "Mapa — Comercial"
tipo: mapa
area: comercial
atualizado: 2026-11-25
tags: [mapa, moc, area/comercial]
---

# 🗺️ MOC - Comercial

> O pós-venda da loja dentro da plataforma (o antigo Painel de Recompra): espelho das vendas do Tiny, recompra, campanhas e disparo pelo WhatsApp oficial, direto pela Interleads (o DataCrazy ficou só como reserva no servidor). Os crons de disparo rodam **só na fábrica**. As notas do módulo têm prefixo próprio e o atendimento humano tem pasta própria.

**No código:** `src/comercial/` · `supabase/functions/` (`_shared/interleads*.ts`, `_shared/enviar-modelo.ts`, `interleads`, `webhook-interleads`, `enviar-proximo-disparo`, `disparar-membro-individual`)

**API da Interleads** (rotas, ids da conta 48, eventos, modelos do WhatsApp): [[000 - INTERLEADS (indice)]]

**Notas da área:** [[PLT - Comercial - Integracao Interleads]] · [[PLT - Comercial - Debito Tecnico]] · [[PLT - Comercial - Dicionario de Metricas]] · [[PLT - Comercial - Fluxo do Dado]] · [[PLT - Comercial - Identidade do Cliente]] · [[PLT - Comercial - Integracao DataCrazy]] · [[PLT - Comercial - Legado e Cutover]] · [[PLT - Comercial - Maquina de Estados do Disparo]] · [[PLT - Comercial - Telas]] · [[SUPA - Comercial - Cron e Rotinas]] · [[SUPA - Comercial - Dominio de Dados]] · [[SUPA - Comercial - Edge Functions]] · [[000 - ATENDIMENTO (indice)]]

**Perguntas em aberto:** ver a seção "União das Plataformas" das perguntas em aberto — [[PLT - Perguntas em Aberto]]

## Últimas sessões da área (a mais nova primeiro)

- **78** · [[SESSAO-78 - Disparos - Variaveis do Pedido e Nomes]] · [[handoff_2026_12_09_sessao78_variaveis_do_pedido_e_nomes|handoff]] — 📦 entregue no ramo (09/12)
- **77** · [[SESSAO-77 - Disparos Direto pela Interleads]] · [[handoff_2026_12_09_sessao77_disparos_pela_interleads|handoff]] — 📦 entregue no ramo (09/12)
- **54** · [[SESSAO-54 - Comercial - Janelas da Plataforma e Limpeza da Funcao Antiga]] · [[handoff_2026_11_18_sessao54_comercial_janelas_e_limpeza|handoff]] — ✅ no ar (25/11)
- **32** · [[SESSAO-32 - Desempenho e Escala - Adequacao de Toda a Plataforma]] · [[handoff_2026_10_16_sessao32_desempenho_escala|handoff]]
- **21** · [[SESSAO-21 - Uniao 3 - Cutover e Desligamento]] · [[handoff_2026_09_22_sessao21_cutover|handoff]]
- **20** · [[SESSAO-20 - Uniao 2 - Modulo Comercial no Front]] · [[handoff_2026_09_16_sessao20_modulo_comercial|handoff]]
- **19** · [[SESSAO-19 - Uniao 1 - Banco do Comercial na Fabrica]] · [[handoff_2026_09_15_sessao19_banco_comercial|handoff]]

<!-- gerado:inicio -->
## Decisões vigentes (5)

- [[D-046 - Uniao das Plataformas o Painel de Recompra vira o modulo|D-46]] · União das Plataformas: o Painel de Recompra vira o módulo Comercial
- [[D-139 - SESSAO-32 o Comercial abre no mes atual e o periodo inteiro|D-139]] · SESSAO-32: o Comercial abre no mês atual e o período inteiro vem pronto do banco
- [[D-532 - O disparo sai direto pela Interleads com modelo aprovado|D-532]] · O disparo sai direto pela Interleads, com modelo aprovado pela Meta
- [[D-533 - Etiquetas e quem atende se configuram por lista na tela|D-533]] · Etiquetas e quem atende se configuram por lista, na tela
- [[D-561 - Falta o dado da variavel a mensagem nao sai|D-561]] · Falta o dado da variável: a mensagem não sai

## Provisórias ⏳ — valem até o dono dizer o contrário (12)

- [[D-351 - A janela de confirmacao do Comercial pergunta no titulo e|D-351]] · A janela de confirmação do Comercial pergunta no título e avisa no corpo
- [[D-352 - Os avisos do Comercial sao os da casa e somem em 5 segundos|D-352]] · Os avisos do Comercial são os da casa e somem em 5 segundos
- [[D-353 - O texto de remover membros diz o que acontece com quem sai da|D-353]] · O texto de remover membros diz o que acontece com quem sai da lista
- [[D-354 - Os erros de parar o disparo e encerrar ganham titulo proprio|D-354]] · Os erros de parar o disparo e encerrar ganham título próprio
- [[D-355 - Durante o gesto a janela fica aberta com o botao girando|D-355]] · Durante o gesto a janela fica aberta com o botão girando
- [[D-356 - Trocar a ordem da tabela de clientes volta a pagina 1|D-356]] · Trocar a ordem da tabela de clientes volta à página 1
- [[D-357 - A ordem da tabela de clientes viaja dentro dos filtros|D-357]] · A ordem da tabela de clientes viaja dentro dos filtros
- [[D-534 - A conversa e passada quando o cliente responde|D-534]] · A conversa é passada quando o cliente responde, não no envio
- [[D-535 - O segredo das respostas mora numa tabela so do servidor|D-535]] · O segredo do endereço das respostas mora numa tabela própria, só do servidor
- [[D-536 - O que cada falha do disparo faz e nunca mandar duas vezes|D-536]] · O que cada falha do disparo faz, e nunca mandar duas vezes
- [[D-559 - O ultimo pedido do cliente no disparo e o mais recente em qualquer situacao|D-559]] · O último pedido do cliente no disparo é o mais recente, em qualquer situação
- [[D-560 - A regra do nome de pessoa nas listas de disparo|D-560]] · A regra do "nome de pessoa" nas listas de disparo

## Onde mais ler (só o que a demanda tocar)

- **Banco:** [[Banco - Comercial]]
- **Lições:** [[Memoria - Tiny n8n e Integracoes 1]] · [[Memoria - Tiny n8n e Integracoes 2]]
<!-- gerado:fim -->
