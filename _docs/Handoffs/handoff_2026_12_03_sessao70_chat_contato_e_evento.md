---
titulo: Handoff — 2026-12-03 — SESSAO-70 · Chat 2.0 · Contato e Evento no clipe
tipo: handoff
data: 2026-12-03
atualizado: 2026-12-03
tags: [handoff, sessao, sessao-70, chat, area/chat]
---

# 📋 Handoff — 03/12/2026 — SESSAO-70 · Contato e Evento no clipe

Demanda: [[SESSAO-70 - Chat 2.0 - Contato e Evento no Clipe]] · diário (o detalhe técnico): [[SESSAO-70]] · portão: [[SESSAO-70 - Portao de qualidade]]. Branch `sessao-70-chat-contato-e-evento` (fila do Escritório). Prints: `C:\Users\wccau\.escritorio\telas\domoby\sessao-70-chat-contato-e-evento\`.

## 1. O que o dono pediu

> 03/12 02:56: "Veja o botão de clip do WhatsApp, vamos colocar o botão de contato e evento lá também."

## 2. O que foi feito

- **O clipe** ficou na ordem do WhatsApp, com ícones coloridos: Documento, Fotos e vídeos, **Contato**, Enquete (grupos e canais), **Evento**. Setas, Enter e Esc funcionam. Onde a pessoa não pode escrever, o clipe nem aparece.
- **Contato:** escolher alguém da plataforma (cartão com foto, nome e setor, botões "Conversar" e "Ligar" — o "Ligar" só com as chamadas ligadas) ou um contato de fora (nome, telefone e/ou e-mail, empresa; botões "Copiar", "Abrir no WhatsApp" e "Enviar e-mail"). Quem saiu da plataforma aparece como "não está mais ativa", sem botões.
- **Evento:** nome, descrição, dia e hora (calendário próprio da plataforma, nada do navegador), fim opcional, dia inteiro, local ou link. No cartão: "Vou · Talvez · Não vou" com a contagem (muda ao vivo para todos), "Quem vai", "Adicionar à agenda" (arquivo que abre na agenda do Windows/celular, com lembrete 30 min antes), e — para quem criou e os administradores do grupo — "Editar" e "Cancelar evento". Cancelado fica riscado; depois do horário, "Encerrado"; nos dois as respostas param.
- **Lista de conversas e aviso com o sistema fechado:** "👤 Contato: nome" e "📅 Evento: nome" (ou "Evento cancelado").

## 3. Como testar, passo a passo (depois de ligado)

1. Abra o chat num grupo → toque no clipe 📎: aparecem Documento, Fotos e vídeos, Contato, Enquete, Evento, com ícones coloridos.
2. **Contato** → aba "Pessoa da plataforma" → escolha alguém → "Enviar contato". O cartão aparece com foto, nome e setor; toque "Conversar": abre a conversa com essa pessoa.
3. Clipe → Contato → aba "Contato de fora" → nome "Transportadora Teste", telefone (84) 99999-0000 → a ajuda mostra "Vai como +55 (84) 99999-0000" → Enviar. No cartão: "Copiar", "Abrir no WhatsApp" (abre o WhatsApp com o número), "Enviar e-mail" (só se pôs e-mail).
4. Clipe → **Evento** → nome, escolha o dia no calendário (setas do teclado também andam), hora, local → "Enviar evento". O cartão aparece com o dia por extenso.
5. Toque "Vou" (fica amarelo, a conta sobe); toque "Talvez" (troca). Peça a outra pessoa no grupo para responder: a conta muda na sua tela sem recarregar. "Quem vai" mostra os nomes por resposta.
6. "Adicionar à agenda": baixa um arquivo que abre na agenda (Windows: Calendário/Outlook) com o lembrete.
7. "Editar" → mude o local → Salvar: o cartão muda para todos e ganha "editada". "Cancelar evento" → confirmar: fica riscado e "Cancelado".
8. Numa conversa com alguém que saiu da plataforma, ou num grupo "só administradores enviam" (sendo membro comum): o clipe não aparece.

## 4. Critérios de aceite

✅ todos — um por um, com o comando e a prova, no [[SESSAO-70 - Portao de qualidade|portão]] (verde). O que **não** deu para ver de verdade: o arquivo de agenda aberto no Calendário do Windows (o conteúdo foi conferido linha a linha e o lembrete está nele) e o "Ligar" real (sem conta de chamadas — o botão abre a conversa e pede a ligação, como os outros botões de ligar).

## 5. Decisões (todas ⏳ provisórias — o dono confirma ou troca)

- [[D-511 - O contato da plataforma guarda so a pessoa o de fora guarda o nome|D-511]] · contato da plataforma guarda só a pessoa (o nome dela não entra na busca); o de fora guarda o nome (entra).
- [[D-512 - As respostas do evento moram na tabela dos votos|D-512]] · respostas na tabela dos votos (sem tabela nova; ~400 kB/ano).
- [[D-513 - Evento quem mexe e quando congela|D-513]] · quem edita/cancela; quando encerra; evento em qualquer conversa.
- [[D-514 - Encaminhar contato sim evento nao|D-514]] · encaminhar: contato sim, evento não.
- [[D-515 - Lembrete do evento pelo arquivo de agenda sem rotina nova|D-515]] · lembrete automático pelo sistema fica fora; a agenda avisa.
- [[D-516 - O clipe na ordem do WhatsApp so com o que existe|D-516]] · o que entra no clipe (sem Pix, Câmera, Áudio, Nova figurinha).
- [[D-517 - Seletor de data e interruptor proprios no evento|D-517]] · calendário e interruptor próprios.

## 6. O que está no ar e o que não está — a ordem de ligar (para o publicador)

✅ **Ligada pela fila em 03/12/2026 (~05:44–05:50)**, depois da SESSAO-69. **Condições** (pedido da fila): a SESSAO-69 publicada antes (traz a atualização anterior e a permissão das figurinhas); fora do expediente; review `APROVADO`; portão verde; `atualizar` + lint, build, `npm test`, `npm run test:banco` (2×) de novo.

1. ✅ ligado pela fila em 03/12/2026 05:44 (antes: 0 contato/evento, sem a regra nova, 31 mensagens; depois: os dois tipos aceitos, as 3 portas novas existem, 31 mensagens, varredura de permissão 0 linhas) — **Banco — só `20261203110000_plt_chat_contato_e_evento.sql`.** Não grava, não muda e não apaga dado existente (só regras, funções e permissões) — **nenhuma autorização de dados é necessária.**
   - Antes (leitura): `select count(*) from plt_chat_mensagens where tipo in ('contato','evento')` = 0; `select conname from pg_constraint where conname = 'plt_chat_mensagens_contato_evento_ck'` = 0 linhas; `select count(*) from plt_chat_mensagens` (anote).
   - Depois (leitura): o `check` de tipo aceita os dois (`select pg_get_constraintdef(oid) from pg_constraint where conname='plt_chat_mensagens_tipo_ck'` contém `contato` e `evento`); `select to_regprocedure('public.plt_fn_chat_responder_evento(bigint,smallint)') is not null` = true (idem `plt_fn_chat_editar_evento(bigint,text,jsonb)` e `plt_fn_chat_cancelar_evento(bigint)`); a contagem de mensagens igual à de antes.
   - **Obrigatória:** a varredura de permissão das funções de política (a da SESSAO-69 §0) = **0 linhas**. Senão, não suba o site e avise.
2. ✅ ligado pela fila em 03/12/2026 05:46 — **Função do servidor `chat-push`** (o texto do aviso: "👤 Contato" / "📅 Evento"). Antes/depois: a função responde como antes (os avisos com o sistema fechado continuam desligados na chave — não mexer).
3. ✅ ligado pela fila em 03/12/2026 ~05:50 — **Site** logo depois (o código das telas). Conferência: abre sem erro no console na tela de entrada.
- Volta (se precisar): o site anterior não manda contato nem evento; o banco novo não quebra o site anterior (as portas antigas mantêm a forma).

## 7. Desempenho

Pacote inicial 237,4 → 237,5 KB (+0,1 KB: as duas frases da prévia na lista, que precisam estar lá); formulários e cartões em pedaços próprios, só baixam no clique ou quando a conversa tem o tipo. Abrir a conversa continua 1 leitura (os cartões não pedem nada); "Quem vai" = 1 leitura no clique; responder/editar/cancelar = 1 escrita, tela otimista. ×100: maior porta de tela 10,9 ms; escritas ≤ 6,4 ms. Nenhum relógio buscando dado. Nenhuma dívida nova.

## 8. O cofre

Verificador: o resumo está no portão (zero erro). Notas: as 7 decisões, [[Memoria - Chat 2.0 (continuacao)]] (E-395, A-300), [[Banco - Chat 2.0]] (bloco novo), mapa da área e ordem das sessões. Numeração pulada (D-511, E-395, A-300) para não bater com a SESSAO-69 em paralelo.

## 9. Ficou pendente

- **Juntar o interruptor** com o interruptor comum que a SESSAO-69 está criando (mesmo padrão; quando as duas estiverem na main).
- O nome de alguém da plataforma não entra na busca do chat (D-511).
- Lembrete automático pelo sistema (D-515) — só se o dono pedir.

### Aguardando decisão do dono
As provisórias D-511 a D-517.

### Próximo passo sugerido
Publicar depois da SESSAO-69, fora do expediente, e o dono testar o passo a passo do §3 com outra pessoa no grupo.
