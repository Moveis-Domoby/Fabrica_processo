---
titulo: "SESSAO-60 — Chat 2.0 · Fundação: lista de conversas e mensagens no nível do WhatsApp"
tipo: demanda
status: em desenvolvimento
data: 2026-12-01
atualizado: 2026-12-01
tags: [plataforma, demanda, chat, area/chat]
---

# 🎯 SESSAO-60 — Chat 2.0 · Fundação: lista de conversas e mensagens no nível do WhatsApp

> Gravada pela fila do Escritório em 01/12/2026 a partir do pedido da noite do Chat 2.0 (o texto abaixo é o pedido, fiel). Status: `🔨 em desenvolvimento`. A branch da fila chama-se `sessao-59-chat-base` (o número 59 ficou com o pedido da troca de peças, que rodou em paralelo).

## O pedido do dono (texto fiel)

Do dono, 01/12/2026 02:11 (resumo fiel do guia da noite): *o chat interno da plataforma no nível do WhatsApp e dos apps de mercado, saindo pronto e muito bem validado, sem ponta solta, sem peso desnecessário no sistema e no banco, sem layout feio* — arquivos, prints e áudio; todos os emojis; figurinhas; grupos e canais; **fixar até 5 conversas pela ordem de fixação**; chamadas com gravação; benchmark *"TODAS AS FUNCIONALIDADES NECESSÁRIAS, SEM FALTAR NENHUMA"*; sessão noturna sem publicar nada; "críticos criticando TUDO". O benchmark e as decisões provisórias da noite: [[Chat 2.0 - Benchmark de Mercado (01-12-2026)]].

## O que é

A **fundação** do Chat 2.0: o banco e as telas da lista de conversas e da conversa no nível do WhatsApp, e os encaixes (contratos) que as frentes de arquivos, emojis e grupos preenchem.

## Leitura da sessão

- Mapas: [[MOC - Meu Painel Chat e Automacoes]]
- Banco: [[Banco - Chat Tarefas Automacoes e Configuracoes]]
- Design: [[Design - Meu Painel Chat Automacoes e Tech]]
- Lei: [[PLT - Lei de Desempenho e Escala]] (§4 tempo real)
- Demanda de origem do chat: [[SESSAO-26 - Chat Interno]]

## Requisitos cobertos

Os novos do Chat 2.0 ficam no pacote do cofre da sessão (a junção numera).

## Comportamento esperado

### O que fazer

### Frente A · Banco da fundação (faixa `20261201100000`–`20261201109999`; diário em `Execucao/SESSAO-60.md`)
Tudo conforme o guia §4.2 e §4.3:
1. `plt_chat_mensagens`: tipos novos, `dados jsonb`, `resposta_a`, `encaminhada`, `cliente_id` (idempotência), validador por tipo com as funções-filhas (as dos tipos ainda não ligados recusam).
2. `plt_fn_chat_enviar_v2` (porta única de envio; a antiga continua viva e passa a chamar a nova por dentro, se fizer sentido).
3. **Reações**: tabela própria (1 por pessoa por mensagem), porta para pôr/trocar/tirar, evento `reacao` no websocket da conversa e, para o autor, no tópico dele. Na página de mensagens, as reações vêm **agregadas** (emoji, quantidade, se eu reagi) numa coluna, sem uma linha por reação.
4. **Favoritas** (pessoal): tabela própria; porta para favoritar/desfavoritar; porta paginada por cursor "Mensagens favoritas" (todas as conversas, mais recentes primeiro), com a prévia e o nome da conversa.
5. **Mensagens fixadas** na conversa: até 3 (P4), com quem fixou e quando; evento `fixada`.
6. **Preferências da pessoa na conversa** (em `plt_chat_participantes`): fixada (com a hora, para a ordem; até 5 — P3), arquivada, silenciada até, marcada como não lida. Índices pensando na consulta da lista.
7. **Lista de conversas v2** (`plt_fn_chat_conversas`): as fixadas (≤ 5, ordem de fixação) vêm na 1ª página junto com a página normal (15 — P1); filtros `todas | nao_lidas | grupos | canais | particulares | mencoes | arquivadas`; busca pelo nome da conversa/pessoa; arquivada volta para a lista quando chega mensagem nova (salvo silenciada); silenciada não soma no badge, **menos** quando há menção a você.
8. **Página de mensagens v2** (30 — P1): `dados`, a prévia da citada (autor, tipo, trecho), reações agregadas, favorita (minha), e para as **minhas** mensagens o estado de leitura (✓ enviada, ✓✓ lida — na particular, pelo ponteiro do outro; no grupo, "lida por todos" pelo menor ponteiro). Uma consulta, sem laço por mensagem.
9. **"Dados da mensagem"**: porta paginada de quem leu e quem ainda não leu (pelo ponteiro).
10. **Busca de mensagens**: em português (`to_tsvector('portuguese', …)`), dentro da conversa e geral (só onde participo), por cursor, com índice. Meça o peso do índice e escreva no reporte; se o índice pesar mais que o texto, justifique ou use a alternativa mais leve.
11. **Websocket**: política para o participante **enviar** os efêmeros `digitando`/`gravando_audio` no tópico da conversa (só nas dele); canal privado de presença "online agora".
12. **Abertura do app**: a 1ª página da lista que a abertura já traz passa a vir no formato novo (fixadas + 15).
13. Verificações novas no harness (`supabase/testes/`): cada porta, cada regra (6ª fixada recusada, 4ª mensagem fixada recusada, reação duplicada vira troca, envio repetido com o mesmo `cliente_id` não duplica, de fora da conversa não lê nada — mensagem, reação, favorita, busca, dados da mensagem), `EXPLAIN` ×100.

### Frente B · Lista de conversas 2.0 (tela cheia e painel do balão)
- Fixar/desafixar (ícone de alfinete; ordem de fixação; aviso na 6ª), arquivar (pasta "Arquivadas" no fim da lista), silenciar (8 h, 1 semana, sempre; ícone de sino cortado), marcar como não lida (bolinha), filtros rápidos em pílulas, busca.
- Menu da conversa: clique com o botão direito/⋮ no computador e segurar no celular.
- Prévia da última mensagem conforme o tipo ("🎤 Áudio 0:42", "📷 Foto", "📄 relatorio.pdf", "Figurinha", "📊 Enquete: …", "📞 Chamada perdida") — os textos dos tipos que ainda não existem já ficam prontos aqui, num lugar só.
- "Digitando…" / "gravando áudio…" no lugar da prévia; bolinha de online nas particulares.

### Frente C · Conversa 2.0
- **Compositor com encaixes** (guia §4.6): `EncaixeEmoji`, `EncaixeAnexo`, `EncaixeAudio` vazios (não renderizam nada até a frente dona ligar). Com texto vazio, o botão de enviar continua como hoje; a frente de arquivos troca por microfone.
- **Desenho das mensagens por tipo** (registro `porTipo`): texto, sistema (centralizado, discreto), aniversário e menção (como hoje). Os outros tipos mostram "Esta mensagem precisa de uma versão mais nova" até a frente dona trocar.
- **Responder** (deslizar para a direita no celular; botão no menu; a citação aparece no compositor com ✕; tocar na citação rola até a original, carregando páginas por cursor se preciso, com limite e aviso).
- **Reagir** (6 rápidas: 👍 ❤️ 😂 😮 😢 🙏, mais um "+" que a frente de emojis liga ao seletor; sem ela, o "+" não aparece), chips de reação embaixo da bolha com contagem, toque mostra quem reagiu.
- **Encaminhar** para até 5 conversas de uma vez (seletor com busca), marca "Encaminhada".
- **Favoritar** (estrela na bolha) e a tela **"Mensagens favoritas"** (rota filha do chat, no padrão pai→filho), com "ir para a mensagem".
- **Fixar mensagem**: faixa no topo da conversa com as fixadas (até 3, tocar alterna e rola até ela).
- **Dados da mensagem** (só nas minhas): quem leu, quem falta.
- **✓ / ✓✓** nas minhas mensagens (lida = azul de informação do modelo de sistema).
- **Formatação estilo WhatsApp** (*negrito*, _itálico_, ~tachado~, ```monoespaçado```, listas com `-` e `1.`, citação com `>`) e links clicáveis (abrem em nova aba, `rel="noopener noreferrer"`), escapando tudo o mais.
- Separador de data ("Hoje", "Ontem", "segunda-feira", "12/11/2026"), divisória "N mensagens não lidas" ao abrir, botão "↓" com contador quando há mensagens novas abaixo.
- **Rascunho** por conversa guardado no aparelho.
- **Busca dentro da conversa** (lupa no cabeçalho, resultados por página, setas para pular entre eles).
- "Não enviada — tocar para reenviar" (idempotente).
- Teclado: Enter envia, Shift+Enter quebra linha, ↑ com o campo vazio edita a última mensagem minha (como no Slack/WhatsApp Web), Esc cancela resposta/edição.

### Frente D · Pacote do cofre e handoff
- Pacote do cofre (guia §1.5) com: decisões P1, P3, P4, P5, P14, P15 (e outras que você tomar), o esquema novo, as lições, as linhas das sessões 60–67 na Ordem das Sessões (para a junção colar).
- Handoff em `_docs/Handoffs/` com **os contratos para as frentes de arquivos (61), emojis (62), grupos (65) e junção (66)** (nome de cada encaixe, de cada função-filha de validação, formato do `dados` de cada tipo com exemplo, eventos do websocket) e o "Para ligar com o dono" desta parte.

### Fora do escopo (é de outra frente)
Anexos, prints, áudio, mídia da conversa (61) · emojis e figurinhas (62) · dados do grupo, papéis, canais de avisos, enquetes, @todos (65) · chamadas e gravação (63/64) · notificações do navegador e som (66).

### Critérios de aceite
- [ ] Abrir o chat = 1 requisição; abrir uma conversa = 1 requisição; contadas em teste.
- [ ] Fixar até 5 na ordem de fixação, com o aviso na 6ª; arquivar, silenciar, não lida e filtros funcionando, inclusive no painel do balão.
- [ ] Responder, reagir, encaminhar, favoritar (+ tela), fixar mensagem (até 3), dados da mensagem, ✓/✓✓, digitando, online, formatação, links, separadores, rascunho, busca — cada um com teste e print em 375/768/1280.
- [ ] Envio idempotente provado (mesmo `cliente_id` duas vezes = 1 mensagem).
- [ ] O site antigo continua funcionando com o banco novo (a porta antiga vive) — provado em teste.
- [ ] Quem não participa não lê nada, por nenhuma porta — provado no harness.
- [ ] Encaixes vazios não mostram nada; nenhum botão sem efeito.
- [ ] Rubrica do crítico (guia §5) inteira com prova.

## Notas para o Claude Code

- Noite de 01/12: **ninguém publica**; o cofre compartilhado só é escrito pela junção (SESSAO-66); cada frente grava a demanda, o diário, o handoff e o pacote do cofre.
- Faixa de migration desta frente: `20261201100000`–`20261201109999`. ↪️ a `20261201100000` ficou com a troca de peças (SESSAO-59, no ar); a 1ª da fundação é a `20261201100500` (revisão r1).

## Tarefas no ClickUp (lista PRODUÇÃO do DPTO TI)

Nesta noite a fila não mexe no ClickUp (o dono cuida).

## Resultado (preencher ao entregar)

Entregue no ramo em 01/12/2026, com a rodada 2 da revisão (número da atualização, registro do encaminhar, "não enviada" à vista, tempo das portas, prints) — ver [[handoff_2026_12_01_sessao60_chat2_fundacao]] e o diário [[SESSAO-60]].
