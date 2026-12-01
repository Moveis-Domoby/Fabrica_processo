---
titulo: "SESSAO-67 — Chat 2.0 · Auditoria final hostil (o crítico de tudo) e correções"
tipo: demanda
status: entregue no ramo
data: 2026-12-01
atualizado: 2026-12-01
tags: [plataforma, demanda, chat, area/chat]
---

# 🎯 SESSAO-67 — Chat 2.0 · Auditoria final hostil e correções

> Gravada pela fila do Escritório em 01/12/2026 a partir do pedido da noite do Chat 2.0. Nasce da junção ([[SESSAO-66 - Chat 2.0 - Juncao e Notificacoes]], branch `sessao-66-chat-juncao-e-notificacoes`), que já tem o Chat 2.0 inteiro. Branch: `sessao-67-chat-auditoria-final`. Faixa de atualizações do banco: `20261201170000`–`20261201179999`. Status: `📦 entregue no ramo` (nada publicado — ordem do dono para a noite).

## O pedido (resumo fiel)

Do dono, 01/12/2026 (via orquestrador): *"os críticos criticando TUDO sem exceção, para que nenhuma ponta solta exista, seja peso desnecessário no sistema e no banco, seja layout feio e mal otimizado e coisas do tipo"*. Cada frente já tinha passado pelo próprio revisor; esta é o segundo olhar, de fora, sobre o conjunto.

## O que é

1. **Auditar primeiro, sem consertar:** a rubrica do crítico (guia da noite §5) no chat inteiro; a lista de achados com onde, o quê, a prova, a gravidade e a correção proposta → [[SESSAO-67 - Auditoria do Chat 2.0]].
2. **Consertar** do mais grave para o menos, com commits pequenos; o que não der com segurança fica como pendência, com o porquê.
3. **Provar de novo** cada correção.

Auditar no conjunto: banco (migrations juntas, índices, colunas, jsonb, RLS, tetos, `EXPLAIN` ×100 das 10 portas mais chamadas, tamanho em 1 ano), rede (o roteiro real contado), websocket (canais por pessoa, vazamentos, mensagens do Realtime por mês), navegador (pacote e pedaços, memória, câmera/microfone/URL esquecidos), layout em 375/768/1280, acessibilidade, segurança (tentar quebrar cada porta), pontas soltas, e a coerência com o pedido do dono e o benchmark.

**Fora do escopo:** recurso novo (vira sugestão no reporte).

## Critérios de aceite

- [x] Nota de auditoria completa, com prova em cada achado.
- [x] Todos os achados críticos e importantes corrigidos (ou justificados com o porquê); detalhes corrigidos quando baratos.
- [x] lint, build, test e test:banco (duas vezes) limpos depois das correções.
- [x] Tabela final de números (pacote, pedaços, requisições do roteiro, `EXPLAIN`, tamanho estimado em 1 ano) no reporte e no handoff consolidado.
- [x] Handoff consolidado atualizado com o que mudou e com a lista do que ficou pendente.
- [x] Rubrica do crítico inteira com prova.

## Leitura da sessão

- Guia da noite: `_escritorio/handoffs/chat2-guia-comum.md` (inteiro; §5 = a rubrica)
- O reporte e as revisões da junção · o handoff consolidado [[handoff_2026_12_01_sessao66_chat2_juncao_notificacoes]]
- Banco: [[Banco - Chat 2.0]] · Memória: [[Memoria - Chat 2.0 (noite de 01-12-2026)]] · Mapa: [[MOC - Meu Painel Chat e Automacoes]]

Diário: [[SESSAO-67]] · handoff: [[handoff_2026_12_01_sessao67_chat2_auditoria_final]].
