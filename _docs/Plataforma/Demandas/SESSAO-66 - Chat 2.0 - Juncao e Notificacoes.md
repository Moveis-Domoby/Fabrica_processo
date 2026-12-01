---
titulo: "SESSAO-66 — Chat 2.0 · Junção de todas as frentes + notificações"
tipo: demanda
status: entregue no ramo
data: 2026-12-01
atualizado: 2026-12-01
tags: [plataforma, demanda, chat, area/chat]
---

# 🎯 SESSAO-66 — Chat 2.0 · Junção de todas as frentes + notificações

> Gravada pela fila do Escritório em 01/12/2026 a partir do pedido da noite do Chat 2.0. Nasce da fundação ([[SESSAO-60 - Chat 2.0 - Fundacao Lista e Mensagens]], branch `sessao-59-chat-base`) e traz as outras cinco frentes. Branch: `sessao-66-chat-juncao-e-notificacoes`. Faixa de atualizações do banco: `20261201160000`–`20261201169999`. Status: `📦 entregue no ramo` (nada publicado — ordem do dono para a noite).

## O pedido (resumo fiel)

Do dono, 01/12/2026 02:11 (via orquestrador): o chat no nível do WhatsApp, pronto e bem validado; nada publicado esta noite. A junção (guia da noite §4.1) junta as frentes numa branch, costura o que ficou entre elas e liga as **notificações** (P18): som, contador no título da aba, aviso do navegador e push com a aba fechada (mensagem e chamada).

## O que é

- **Frente A · a junção:** arquivos (61), emojis (62), grupos (65), chamadas + gravação (63/64) trazidos por `cherry-pick`, nessa ordem; conflitos resolvidos; as atualizações do banco na ordem das faixas; a bateria duas vezes.
- **Frente B · costuras:** a chamada vira mensagem na conversa ("📞 Chamada de voz · 4 min", "Chamada perdida", "em andamento — Entrar", "Ligar de volta"); a gravação vira aviso; sem botão de ligar nos canais de avisos; "Mídia, links e documentos" nos dados do grupo; enquete no clipe; prévia sem asteriscos; um só canal pessoal para chat e chamadas.
- **Frente C · notificações:** som, título, aviso do navegador, service worker mínimo, assinaturas, função `chat-push` (segredos `VAPID_PUBLICA`, `VAPID_PRIVADA`, `VAPID_CONTATO`), chamada pelo fato; convite no chat; Meu Perfil → Avisos do chat; iPhone explicado.
- **Frente D · o cofre:** os pacotes das 7 frentes numerados e colados.
- **Frente E · o handoff do Chat 2.0 inteiro** para o dono.

## Leitura da sessão

- Guia da noite: `_escritorio/handoffs/chat2-guia-comum.md` (§1.5, §4, §5, P18)
- Os reportes, últimas revisões e handoffs das frentes 60–65 · os pacotes do cofre `SESSAO-6x - pacote do cofre`
- Mapa: [[MOC - Meu Painel Chat e Automacoes]] · Banco: [[Banco - Chat Tarefas Automacoes e Configuracoes]]

## Fora do escopo

Recurso novo além do que as frentes fizeram (só costuras e notificações) · refatorar o que já foi aprovado sem motivo.

## Critérios de aceite

- [x] Uma branch com todas as frentes, sem nada perdido; lint/build/test/test:banco limpos; bateria duas vezes.
- [x] Chamadas e gravação na linha do tempo; sem botões de ligar nos canais de avisos.
- [x] Som, título da aba, aviso do navegador e push (mensagem e chamada) funcionando no navegador da mesa (push com servidor simulado), com prints.
- [x] Cofre compartilhado em dia, numerado, sem conflito com a troca de peças (59).
- [x] Handoff consolidado com "Como testar" e "Para ligar".
- [x] Pacote inicial medido (237,1 KB ≤ 250).

Diário: [[SESSAO-66]] · handoff: [[handoff_2026_12_01_sessao66_chat2_juncao_notificacoes]] · pacote: [[SESSAO-66 - pacote do cofre]].
