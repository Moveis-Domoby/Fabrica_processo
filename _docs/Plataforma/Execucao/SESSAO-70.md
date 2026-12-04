---
titulo: "SESSAO-70 — diário: contato e evento no clipe do chat"
tipo: execucao
data: 2026-12-03
atualizado: 2026-12-03
tags: [execucao, sessao-70, chat, area/chat]
---

# 📓 SESSAO-70 — diário (03/12/2026, fila do Escritório)

Demanda: [[SESSAO-70 - Chat 2.0 - Contato e Evento no Clipe]] · portão: [[SESSAO-70 - Portao de qualidade]] · handoff: [[handoff_2026_12_03_sessao70_chat_contato_e_evento]]. Branch `sessao-70-chat-contato-e-evento` (nasce da main `3783763`). Em paralelo: `sessao-69-chat-correcoes-do-teste` (não mexi em altura, fundo, gravador, imagens, downloads, botão de ligar, controles nativos fora do evento).

## Decisões técnicas

1. **Respostas do evento em `plt_chat_votos`** (0/1/2) — sem tabela nova; o resultado é o da enquete (`fn_chat_resultado_enquete(id, 3, eu)`) e vai na chave `enquete` da mensagem, então o evento ao vivo `voto` e o `aplicarVoto` do cache já existentes servem sem mudança. Porta própria (`plt_fn_chat_responder_evento`) em vez de generalizar a de votar (a enquete fica intacta).
2. **Contato da plataforma = só `usuario_id`**; o cartão sai de `fn_chat_contato_cartao` na **mesma** leitura (página, envio, ao vivo) — nenhuma ida por cartão. A prévia (`fn_chat_previa_dados`, agora `stable`) lê o nome — a lista, o sinal pessoal e o push dizem "👤 Contato: nome" sem guardar o nome.
3. **Nome no texto** para o contato de fora e o evento: entram na busca (índice GIN do texto) sem peso novo. O contato da plataforma não entra (D-511).
4. **Editar evento** guarda a versão de antes em `plt_chat_versoes` como texto legível (`fn_chat_evento_resumo`) — sem coluna nova.
5. **Encerrado** calculado igual no banco e na tela (`fn_chat_evento_termina` / `terminaEm`); a tela não usa relógio (calcula ao desenhar).
6. **Lembrete automático: fora** (D-515) — o .ics com alarme cobre.
7. **Seletor de data próprio** (`src/chat/contatoEvento/SeletorData.tsx`, contas em `dias.ts`) e **Interruptor** (`Interruptor.tsx`): a plataforma não tinha (todas as telas usam o nativo). Interruptor a juntar com o da SESSAO-69.
8. Migration gerada por roteiro (A-300): as 7 funções vigentes copiadas por inteiro, trocas conferidas uma a uma.

## Arquivos

- Banco: `supabase/migrations/20261203110000_plt_chat_contato_e_evento.sql`; bateria `supabase/testes/blocos/sessao-70-contato-evento.mjs` (+1 linha em `testar-migrations.mjs`).
- Função do servidor: `supabase/functions/chat-push/nucleo.ts` (texto do aviso).
- Telas: `src/chat/contatoEvento/` (formato, dias, api, ModalContato, ModalEvento, MensagemContato, MensagemEvento, ModalQuemVai, SeletorData, Interruptor, pessoasEscolhidas, sobDemanda + 3 testes); tocados: `EncaixeAnexo`, `Compositor` (passa `eu`), `MenuDeAcoes` (círculo colorido; 44 px no computador), `porTipo`, `previa`, `Bolha` (apagar/encaminhar), `tipos`, `contextoConversa` + `PainelConversa` (administra, trocarMensagem, abrirConversa).
- Vitrine: `vite.vitrine70.config.ts` + `vitrine-s70/` (por cima da `vitrine-s68`).

## Erros e como foram resolvidos

- **E-395** — o gerador trocou `$$` por `$` (`String.replace` com texto). Trocado por função; bateria verde.
- Vitrine: a 1ª leitura da conversa corria antes de semear os exemplos (dois pedidos ao mesmo tempo) → semear vira uma promessa só.
- Formulário do evento no computador: data e hora lado a lado deixavam o calendário estreito → um embaixo do outro.
- Teste do contato de fora: o erro do campo ficava depois de digitar → o erro do campo some ao digitar nele.

## Medições

- Pacote inicial: **237,4 → 237,5 KB** (+0,1 KB = as duas frases da prévia na lista, que mora no pacote inicial). Pedaços novos (comprimidos): MensagemEvento 2,9 · MensagemContato 2,0 · ModalEvento 4,8 · ModalContato 1,7 · ModalQuemVai 1,1 · pessoasEscolhidas 0,3; PainelConversa 30,4 → 31,1; `formato` (compartilhado) 3,5 → 5,5.
- ×100 (bateria): página com 10 eventos 10,9 ms · responder 2,0 ms (porta inteira) · resultado 0,8 ms · quem vai 0,9 ms · editar 6,4 ms · cancelar 4,6 ms. 315 mil respostas no volume.
- Peso: 138 B por resposta → 1 ano (100 eventos × 30 pessoas) ≈ 400 kB. Contato e evento são mensagens (o tamanho do texto + dados ≤ 1,3 kB).
- Vitrine: abrir a conversa = 1 leitura de mensagens (os cartões não pedem nada); "Quem vai" = 1 leitura no clique.
