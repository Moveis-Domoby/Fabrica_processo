---
titulo: "SESSAO-66 — pacote do cofre (a junção cola o próprio pacote também)"
tipo: execucao
data: 2026-12-01
atualizado: 2026-12-01
tags: [execucao, sessao-66, chat, pacote-do-cofre, area/chat]
---

# 📦 SESSAO-66 — pacote do cofre

> O que a junção decidiu e aprendeu, no mesmo formato dos pacotes das frentes — numerado e colado pelo mesmo roteiro. Diário: [[SESSAO-66]] · handoff: [[handoff_2026_12_01_sessao66_chat2_juncao_notificacoes]].

## 1. Decisões de produto (⏳ provisórias)

- **D-? · A chamada vira UMA mensagem na conversa, que anda com ela** (tocando → em andamento → encerrada com a duração / perdida / recusada / cancelada). A mensagem é o fato "houve uma chamada"; a situação vai nos dados (como a enquete encerrada). Texto do ponto de vista de quem lê ("Chamada perdida" para quem não atendeu). "Ligar de volta" depois; "Entrar" enquanto está viva.
- **D-? · A gravação concluída vira um aviso na conversa** ("Ana gravou a chamada de vídeo (12 min) · enviada para contato@…"). O e-mail só aparece quando é o padrão da empresa; o e-mail digitado continua só para quem gravou (respeita a decisão da frente da gravação) — os outros leem "enviada ao Drive da empresa".
- **D-? · Avisos dentro do app**: som curto (3,9 kB, baixado na 1ª vez que tocar) quando a conversa não está aberta ou a aba está escondida, no máximo 1 a cada 2 s; contador "(3) Sistema Domoby" no título da aba; aviso do navegador com a aba escondida (só se a pessoa já permitiu — o app nunca pede sozinho). Conversa silenciada não toca; menção toca. O som desliga em Meu Perfil (por aparelho).
- **D-? · Avisos com o sistema fechado (push)**: um convite discreto no topo da lista do chat ("Receber avisos de mensagens e chamadas com o sistema fechado? Ativar"); "Agora não" esconde por 30 dias; quem bloqueou vê em Meu Perfil o que fazer; no iPhone a tela explica que só funciona com o app na tela inicial. Até 10 aparelhos por pessoa; Meu Perfil lista e desliga cada um.
- **D-? · Quem recebe o push de mensagem**: quem participa, menos quem escreveu, menos quem silenciou (menção fura), **menos a conta do tablet do setor** (é um aparelho do galpão, não uma pessoa). Mensagens seguidas da mesma conversa trocam o aviso anterior (um aviso por conversa, com "(+N)"). Sistema, aniversário e a mensagem da chamada não viram push (a chamada tem o próprio).
- **D-? · Chamada no push**: prioridade alta, vale 45 s; "Atender" e "Recusar" onde o navegador deixa; tocar abre a conversa e entra na chamada. Quando a chamada acaba, o aviso "tocando" some e quem não atendeu fica com "Chamada perdida".
- **D-? · O push nasce DESLIGADO no banco** (uma linha de configuração numa tabela nova): só liga depois de a função estar publicada com as chaves — o último passo do "Para ligar", com o OK do dono.
- **D-? · A enquete virou item do clipe** (Foto ou vídeo · Documento · Enquete), como no WhatsApp; o botão solto do gráfico saiu.
- **D-? · A conta do tablet não aparece como "online agora"** (é um aparelho).

## 2. Requisitos

- RF-? · Notificações do chat: som, contador no título da aba, aviso do navegador com a aba escondida e push com o sistema fechado (mensagem e chamada), ligados pela pessoa, com Meu Perfil → Avisos do chat.
- RF-? · Chamadas e gravação na linha do tempo da conversa ("Ligar de volta", "Entrar", aviso da gravação).

## 3. Memória de aprendizado

- **E-? (Migrations)** · **Duas frentes recriaram a mesma porta a partir da base** (a página de mensagens: a de arquivos pôs o "ouvido", a de grupos a enquete) — a que roda depois apagava a mudança da outra, e a bateria de cada uma passava porque cada bloco reaplica a sua. **Correção:** na junção, listar toda função recriada por mais de uma migration (`create or replace function` × arquivo) e comparar os corpos com a base; a junção recria a versão com as duas mudanças.
- **E-? (Banco e SQL)** · **Gatilho novo numa tabela que a bateria enche com volume ×100** (200 mil chamadas) virou 200 mil mensagens e a bateria não terminava. **Correção:** desligar só os gatilhos da junção na carga sintética (os de guarda continuam) e registrar no bloco por quê.
- **E-? (Banco e SQL)** · **Gatilho adiado (constraint trigger `deferrable initially deferred`) deixa evento pendente** e o `alter table … disable trigger` na mesma transação falha ("pending trigger events"). **Correção:** `set constraints all immediate;` antes do `alter table`.
- **E-? (Banco e SQL)** · **Mensagem de sistema com texto vazio** viola a regra do texto (só anexo, áudio, figurinha e chamada podem ser vazios). **Correção:** gravar uma frase de reserva ("gravou a chamada"); a tela monta a frase pelos dados.
- **E-? (Git Shell e Windows)** · **Resolvedor de conflito que falhou + `git add -A` + continuar** comitou os marcadores de conflito num índice gerado (`SUPA - Esquema do Banco`, nome com espaço — o laço de shell partiu o caminho). **Correção:** parar o laço quando o resolvedor falha e conferir `git grep -n "^<<<<<<< "` antes de cada `--continue`; o índice gerado se refaz com o verificador.
- **E-? (Git Shell e Windows)** · **O `cd` escapou mais duas vezes** (E-74/E-334) num laço de leitura de arquivos do cofre e num `for` de migrations. **Correção:** `"$W/…"` absoluto até em laço de leitura.
- **A-? (Testes e Validação ao Vivo)** · **Web Push testado de verdade sem serviço de push**: (1) a cifra e a assinatura VAPID são provadas no Vitest com um "serviço de push" simulado que confere a assinatura e DECIFRA o conteúdo com a chave do "navegador"; (2) o service worker é provado no navegador da mesa com o protocolo de depuração do Chrome (`ServiceWorker.deliverPushMessage`) — entrega a mensagem direto ao worker, sem conta no Google.
- **A-? (Testes e Validação ao Vivo)** · Vitrine com raiz numa subpasta não serve a pasta `public/` do site: `publicDir` apontando para ela (o service worker e o som).
- **A-? (Front Telas e React)** · O aviso da página e o push usam a MESMA etiqueta por conversa (`c-{id}`): o aparelho mostra um só; e com o push ligado neste aparelho a página não mostra o seu.

## 4. Lei de desempenho

- Push: o gatilho de cada mensagem só chama a função se alguém da conversa (fora o autor) tem aparelho assinado — junção pela chave das participações + o índice da pessoa nas assinaturas; nada de relógio (a fila do pg_net, depois do commit). Porta de quem recebe: < 1 ms no grupo de teste.
- A mensagem da chamada acha a mensagem pelo índice parcial `plt_chat_mensagens_chamada_idx` (só as de chamada) — o gatilho de "a chamada andou" não varre as mensagens.
- Dívida: o cabeçalho da conversa no celular (390 px) com ligar + vídeo + busca + menu corta o nome do grupo cedo ("Mont…") — para a auditoria (SESSAO-67) decidir se a busca vai para o menu no celular.

## 🔢 Números dados pela junção (SESSAO-66)

Na ordem em que aparecem acima:

- [[D-477 - A chamada vira UMA mensagem na conversa, que anda com ela|D-477]] ← D-? · A chamada vira UMA mensagem na conversa, que anda com ela (tocando → em andamento → encerrada com a du…
- [[D-478 - A gravacao concluida vira um aviso na conversa|D-478]] ← D-? · A gravação concluída vira um aviso na conversa ("Ana gravou a chamada de vídeo (12 min) · enviada para…
- [[D-479 - Avisos dentro do app|D-479]] ← D-? · Avisos dentro do app: som curto (3,9 kB, baixado na 1ª vez que tocar) quando a conversa não está abert…
- [[D-480 - Avisos com o sistema fechado push|D-480]] ← D-? · Avisos com o sistema fechado (push): um convite discreto no topo da lista do chat ("Receber avisos de …
- [[D-481 - Quem recebe o push de mensagem|D-481]] ← D-? · Quem recebe o push de mensagem: quem participa, menos quem escreveu, menos quem silenciou (menção fura…
- [[D-482 - Chamada no push|D-482]] ← D-? · Chamada no push: prioridade alta, vale 45 s; "Atender" e "Recusar" onde o navegador deixa; tocar abre …
- [[D-483 - O push nasce DESLIGADO no banco|D-483]] ← D-? · O push nasce DESLIGADO no banco (uma linha de configuração numa tabela nova): só liga depois de a funç…
- [[D-484 - A enquete virou item do clipe|D-484]] ← D-? · A enquete virou item do clipe (Foto ou vídeo · Documento · Enquete), como no WhatsApp; o botão solto d…
- [[D-485 - A conta do tablet nao aparece como online agora|D-485]] ← D-? · A conta do tablet não aparece como "online agora" (é um aparelho).…
- RF-142 ← RF-? · Notificações do chat: som, contador no título da aba, aviso do navegador com a aba escondida e push c…
- RF-143 ← RF-? · Chamadas e gravação na linha do tempo da conversa ("Ligar de volta", "Entrar", aviso da gravação).…
- E-374 ← E-? (Migrations) · Duas frentes recriaram a mesma porta a partir da base (a página de mensagens: a de arquiv…
- E-375 ← E-? (Banco e SQL) · Gatilho novo numa tabela que a bateria enche com volume ×100 (200 mil chamadas) virou 20…
- E-376 ← E-? (Banco e SQL) · Gatilho adiado (constraint trigger `deferrable initially deferred`) deixa evento pendent…
- E-377 ← E-? (Banco e SQL) · Mensagem de sistema com texto vazio viola a regra do texto (só anexo, áudio, figurinha e…
- E-378 ← E-? (Git Shell e Windows) · Resolvedor de conflito que falhou + `git add -A` + continuar comitou os marcador…
- E-379 ← E-? (Git Shell e Windows) · O `cd` escapou mais duas vezes (E-74/E-334) num laço de leitura de arquivos do c…
- A-291 ← A-? (Testes e Validação ao Vivo) · Web Push testado de verdade sem serviço de push: (1) a cifra e a assinatu…
- A-292 ← A-? (Testes e Validação ao Vivo) · Vitrine com raiz numa subpasta não serve a pasta `public/` do site: `publ…
- A-293 ← A-? (Front Telas e React) · O aviso da página e o push usam a MESMA etiqueta por conversa (`c-{id}`): o apar…
