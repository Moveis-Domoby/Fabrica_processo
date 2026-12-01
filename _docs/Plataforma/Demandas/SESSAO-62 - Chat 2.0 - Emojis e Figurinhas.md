---
titulo: "SESSAO-62 — Chat 2.0 · Emojis (todos) e figurinhas (adicionar, favoritar, importar)"
tipo: demanda
status: em desenvolvimento
data: 2026-12-01
atualizado: 2026-12-01
tags: [plataforma, demanda, chat, area/chat]
---

# 🎯 SESSAO-62 — Chat 2.0 · Emojis e figurinhas

> Gravada pela fila do Escritório em 01/12/2026 a partir do pedido da noite do Chat 2.0. Branch `sessao-62-chat-emojis-e-figurinhas`, nascida da fundação ([[SESSAO-60 - Chat 2.0 - Fundacao Lista e Mensagens]], branch `sessao-59-chat-base`). Faixa de migration `20261201120000`–`20261201129999`. Status: `🔨 em desenvolvimento` (nada publicado — ordem do dono para a noite).

## O pedido do dono (texto fiel)

Do dono, 01/12/2026 02:11: *"Adicionar emojis, todos os do WhatsApp"* e *"Adicionar, favoritar e importar figurinhas"*. O guia da noite ([[Chat 2.0 - Benchmark de Mercado (01-12-2026)]], §2.4) e as provisórias P8 (emojis) e P9 (figurinhas) valem.

## O que é

- **Emojis:** o seletor completo (todas as categorias do padrão Unicode que o WhatsApp usa), busca em português, tons de pele, recentes, bandeiras no Windows, emoji sozinho grande, atalho `:` + letras, inserir no cursor, o "+" das reações.
- **Figurinhas (banco):** arquivo guardado uma vez pelo conteúdo, coleção da pessoa, favoritas, pacotes (da pessoa e da empresa), o tipo `figurinha` ligado, limpeza da madrugada.
- **Figurinhas (telas):** a aba Figurinhas no painel do emoji, a bolha sem balão, tocar na recebida (adicionar, favoritar, ver pacote), importar (arquivos e `.wastickers`/`.zip`), criar de uma foto (recorte quadrado), a tela "Minhas figurinhas".

**Fora:** GIFs da internet, emojis próprios da empresa, remover fundo, figurinha com texto escrito, anexos e áudio (SESSAO-61), grupos (SESSAO-65).

## Leitura da sessão

- Mapa: [[MOC - Meu Painel Chat e Automacoes]]
- Banco: [[Banco - Chat Tarefas Automacoes e Configuracoes]]
- Design: [[Design - Meu Painel Chat Automacoes e Tech]]
- Lei: [[PLT - Lei de Desempenho e Escala]]
- A fundação: [[handoff_2026_12_01_sessao60_chat2_fundacao]] (§8, os contratos)

## Critérios de aceite

- [x] Seletor com todas as categorias, busca em português, tons de pele e recentes; só baixa no clique; bandeiras no Windows (print no Chrome do Windows da mesa).
- [x] Emoji sozinho grande; atalho `:` + letras; inserção no cursor; "+" das reações.
- [x] Figurinhas: enviar, adicionar a recebida, favoritar, pacotes, pacote da empresa (admin), importar arquivos e `.wastickers`/`.zip`, criar de foto, gerenciar — prints em 375/768/1280 (vitrine).
- [x] Mesmo arquivo enviado várias vezes = um arquivo (provado no banco local).
- [x] Pacote inicial sem crescimento além de 5 kB (+0,2 KB); pedaços e dados medidos.
- [ ] Rubrica do crítico — com a revisão da fila.

## Resultado

Diário: [[SESSAO-62]] · pacote do cofre: [[SESSAO-62 - pacote do cofre]] · handoff: [[handoff_2026_12_01_sessao62_chat2_emojis_figurinhas]].
