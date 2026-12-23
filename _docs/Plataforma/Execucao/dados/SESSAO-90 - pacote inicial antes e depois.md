---
titulo: "SESSAO-90 — o pacote inicial por arquivo, pasta e pacote: antes e depois"
tipo: dados
data: 2026-12-23
tags: [execucao, sessao-90, dados, desempenho]
---

# SESSAO-90 — o pacote inicial, antes e depois

Medido com `npm run medir:inicial -- --top 60` na mesma máquina, com o `.env.local` preenchido. **Antes** = a main `0c7bfd4` (o ramo antes de qualquer mudança de código); **depois** = o ramo no commit da frente 2. Diário: [[SESSAO-90]].

## Antes (main 0c7bfd4)

```
JS inicial: 242.8 KB comprimidos em 17 arquivos (teto 250 KB)
JS inicial: 250.0 KB comprimidos (gzip 9) · 826.4 KB brutos · 17 arquivos — teto 250, aviso 225 ⚠️  acima do aviso
Por arquivo (comprimido · bruto):
    171.6 KB ·   556.6 KB  assets/index-C8fklvCW.js
     52.5 KB ·   204.5 KB  assets/supabase-CkDnYutW.js
      7.4 KB ·    19.4 KB  assets/hooks-DTf8pmnR.js
      5.2 KB ·    15.5 KB  assets/useBaseQuery-DGOWvY1D.js
      3.1 KB ·     8.0 KB  assets/react-SIfiwpqq.js
      2.7 KB ·     7.1 KB  assets/removable-BBQuWpl8.js
      1.4 KB ·     2.9 KB  assets/components-DVWQqkqZ.js
      1.3 KB ·     3.5 KB  assets/react-dom-x9LNwWQc.js
      1.2 KB ·     2.6 KB  assets/regras-CE7gVmFs.js
      1.1 KB ·     2.3 KB  assets/canais-dX8AYbWK.js
      0.8 KB ·     1.3 KB  assets/createLucideIcon-Dil53cPt.js
      0.5 KB ·     1.1 KB  assets/useInfiniteQuery-BwCYtm9y.js
      0.4 KB ·     0.6 KB  assets/tempo-Dgcb93Fz.js
      0.3 KB ·     0.4 KB  assets/jsx-runtime-0vZSBttN.js
      0.3 KB ·     0.4 KB  assets/QueryClientProvider-OuN2uZ6A.js
      0.1 KB ·     0.1 KB  assets/check-BFYoFg6t.js
      0.1 KB ·     0.1 KB  assets/useQuery-Bz4CIw6j.js
Por pacote (node_modules) — 598.8 KB brutos (bruto · ~comprimido):
    174.3 KB · ~  53.9 KB  react-dom
     94.1 KB · ~  24.2 KB  @supabase/auth-js
     37.0 KB · ~  13.3 KB  react-router
     33.3 KB · ~  11.2 KB  @tanstack/query-core
     29.8 KB · ~   7.7 KB  @supabase/realtime-js
     26.5 KB · ~   8.2 KB  tailwind-merge
     25.1 KB · ~   6.4 KB  @supabase/phoenix
     21.1 KB · ~   5.4 KB  @supabase/storage-js
     15.9 KB · ~   4.9 KB  @radix-ui/react-select
     14.8 KB · ~   3.8 KB  @supabase/postgrest-js
     14.4 KB · ~   4.8 KB  lucide-react
     10.4 KB · ~   3.2 KB  @radix-ui/react-toast
     10.0 KB · ~   2.6 KB  @supabase/supabase-js
      7.7 KB · ~   3.0 KB  react
      7.5 KB · ~   2.3 KB  @floating-ui/core
      6.9 KB · ~   2.1 KB  @floating-ui/dom
      6.9 KB · ~   2.1 KB  @radix-ui/react-collection
      5.6 KB · ~   1.7 KB  react-remove-scroll
      5.4 KB · ~   1.7 KB  @radix-ui/react-dismissable-layer
      5.2 KB · ~   1.3 KB  iceberg-js
      4.5 KB · ~   1.4 KB  @radix-ui/react-dialog
      3.7 KB · ~   1.2 KB  @radix-ui/react-popper
      3.7 KB · ~   1.1 KB  @floating-ui/utils
      3.5 KB · ~   1.1 KB  @radix-ui/react-focus-scope
      3.4 KB · ~   1.1 KB  scheduler
      3.1 KB · ~   0.9 KB  @floating-ui/react-dom
      2.8 KB · ~   0.7 KB  @supabase/functions-js
      2.6 KB · ~   0.8 KB  @radix-ui/react-presence
      2.4 KB · ~   0.9 KB  @tanstack/react-query
      2.3 KB · ~   0.7 KB  @radix-ui/react-slot
      1.7 KB · ~   0.5 KB  @radix-ui/react-context
      1.5 KB · ~   0.5 KB  react-remove-scroll-bar
      1.4 KB · ~   0.4 KB  aria-hidden
      1.2 KB · ~   0.4 KB  @radix-ui/react-use-controllable-state
      1.1 KB · ~   0.3 KB  use-sidecar
      1.0 KB · ~   0.3 KB  tslib
      0.9 KB · ~   0.3 KB  @radix-ui/primitive
      0.7 KB · ~   0.2 KB  @radix-ui/react-focus-guards
      0.7 KB · ~   0.2 KB  react-style-singleton
      0.6 KB · ~   0.2 KB  use-callback-ref
      0.5 KB · ~   0.2 KB  @radix-ui/react-use-size
      0.5 KB · ~   0.2 KB  @radix-ui/react-primitive
      0.5 KB · ~   0.1 KB  @radix-ui/react-compose-refs
      0.4 KB · ~   0.1 KB  @radix-ui/react-use-effect-event
      0.4 KB · ~   0.1 KB  clsx
      0.4 KB · ~   0.1 KB  @radix-ui/react-visually-hidden
      0.3 KB · ~   0.1 KB  @radix-ui/react-portal
      0.3 KB · ~   0.1 KB  @radix-ui/react-use-previous
      0.2 KB · ~   0.1 KB  @radix-ui/react-id
      0.2 KB · ~   0.1 KB  @radix-ui/react-use-callback-ref
      0.2 KB · ~   0.1 KB  @radix-ui/react-direction
      0.1 KB · ~   0.0 KB  @radix-ui/number
      0.1 KB · ~   0.0 KB  get-nonce
      0.1 KB · ~   0.0 KB  @radix-ui/react-use-layout-effect
Por pasta (código nosso) — 228.4 KB brutos (bruto · ~comprimido):
     21.0 KB · ~   6.5 KB  src/componentes/ui
     17.0 KB · ~   5.2 KB  src/App.tsx
     14.0 KB · ~   4.7 KB  (sem fonte)
     12.7 KB · ~   3.9 KB  src/componentes/Layout.tsx
      8.2 KB · ~   2.5 KB  src/kanban/api.ts
      7.9 KB · ~   2.4 KB  src/afazeres/ModalTarefa.tsx
      7.7 KB · ~   2.4 KB  src/navegacao/pedacos.ts
      7.4 KB · ~   2.3 KB  src/permissoes/telas.ts
      6.5 KB · ~   2.0 KB  src/notificacoes/SinoNotificacoes.tsx
      5.8 KB · ~   1.8 KB  src/chat/grupos
      5.6 KB · ~   1.7 KB  src/componentes/MenuDoUsuario.tsx
      5.4 KB · ~   1.7 KB  src/tech/BolhaSugestao.tsx
      4.6 KB · ~   1.4 KB  src/afazeres/BolhaExecucao.tsx
      4.6 KB · ~   1.4 KB  src/paginas/Entrar.tsx
      4.2 KB · ~   1.3 KB  src/chat/ProvedorChat.tsx
      4.0 KB · ~   1.2 KB  src/notificacoes/AlertaTrocaSenha.tsx
      3.9 KB · ~   1.2 KB  src/chat/api.ts
      3.8 KB · ~   1.2 KB  src/chat/BalaoChat.tsx
      3.6 KB · ~   1.1 KB  src/afazeres/api.ts
      3.5 KB · ~   1.1 KB  src/chat/cache.ts
      3.5 KB · ~   1.1 KB  src/main.tsx
      3.4 KB · ~   1.1 KB  src/autenticacao/RecuperarSenha.tsx
      3.3 KB · ~   1.0 KB  src/notificacoes/api.ts
      3.2 KB · ~   1.4 KB  src/chat/chamadas
      2.9 KB · ~   0.9 KB  src/lib/recarga.ts
      2.8 KB · ~   0.9 KB  src/chat/cacheMensagens.ts
      2.7 KB · ~   0.8 KB  src/lib/medicao.ts
      2.6 KB · ~   0.8 KB  src/autenticacao/api.ts
      2.6 KB · ~   0.8 KB  src/chat/midia
      2.5 KB · ~   0.8 KB  src/espiao/FaixaEspiao.tsx
      2.5 KB · ~   0.8 KB  src/chat/consultas.ts
      2.3 KB · ~   0.7 KB  src/notificacoes/AlertaCardEsquecido.tsx
      2.3 KB · ~   1.1 KB  src/chat/canais.ts
      2.3 KB · ~   0.7 KB  src/tech/regras.ts
      2.1 KB · ~   0.7 KB  src/autenticacao/ProvedorSessao.tsx
      1.7 KB · ~   0.5 KB  src/perfil/api.ts
      1.7 KB · ~   0.5 KB  src/chat/mensagem
      1.6 KB · ~   0.5 KB  src/chat/notificacoes
      1.6 KB · ~   0.5 KB  src/lib/aoVivo.ts
      1.5 KB · ~   0.5 KB  src/lib/versaoNova.ts
      1.5 KB · ~   0.4 KB  src/autenticacao/abertura.ts
      1.4 KB · ~   0.4 KB  src/navegacao/enderecosAntigos.ts
      1.3 KB · ~   0.4 KB  src/perfil/tema.ts
      1.2 KB · ~   0.4 KB  src/perfil/SeletorTemaRapido.tsx
      1.2 KB · ~   0.4 KB  src/afazeres/meuTrabalho.ts
      1.2 KB · ~   0.4 KB  src/kanban/janela
      1.1 KB · ~   0.4 KB  src/autenticacao/guardas.tsx
      1.1 KB · ~   0.3 KB  src/utilitarios/tipos.ts
      1.1 KB · ~   0.3 KB  src/busca/BotaoBuscaGeral.tsx
      1.1 KB · ~   0.3 KB  src/autenticacao/trocaDeSenha.ts
      1.0 KB · ~   0.3 KB  src/tablet/TecladoPin.tsx
      1.0 KB · ~   0.3 KB  src/chat/rede.ts
      0.9 KB · ~   0.3 KB  src/componentes/Marca.tsx
      0.9 KB · ~   0.3 KB  src/autenticacao/sugestaoEmail.ts
      0.7 KB · ~   0.2 KB  src/componentes/AvisoAoVivoPausado.tsx
      0.7 KB · ~   0.2 KB  src/chat/presenca.ts
      0.7 KB · ~   0.2 KB  src/autenticacao/inatividade.ts
      0.7 KB · ~   0.2 KB  src/kanban/cardEsquecido.ts
      0.6 KB · ~   0.2 KB  src/componentes/AvisoVersaoNova.tsx
      0.6 KB · ~   0.2 KB  src/dashboards/intervalo.ts
  … mais 26
Por arquivo de fonte — 827.2 KB brutos (bruto · ~comprimido):
    170.7 KB · ~  52.6 KB  node_modules/react-dom/cjs/react-dom-client.production.js
     58.1 KB · ~  14.9 KB  node_modules/@supabase/auth-js/dist/module/GoTrueClient.js
     26.5 KB · ~   8.2 KB  node_modules/tailwind-merge/dist/bundle-mjs.mjs
     25.1 KB · ~   6.4 KB  node_modules/@supabase/phoenix/priv/static/phoenix.mjs
     21.1 KB · ~   5.4 KB  node_modules/@supabase/storage-js/dist/index.mjs
     17.0 KB · ~   5.2 KB  src/App.tsx
     15.9 KB · ~   4.9 KB  node_modules/@radix-ui/react-select/dist/index.mjs
     14.8 KB · ~   3.8 KB  node_modules/@supabase/postgrest-js/dist/index.mjs
     14.0 KB · ~   4.7 KB  (sem fonte)
     12.7 KB · ~   3.9 KB  src/componentes/Layout.tsx
     10.4 KB · ~   3.2 KB  node_modules/@radix-ui/react-toast/dist/index.mjs
      9.9 KB · ~   2.6 KB  node_modules/@supabase/supabase-js/dist/index.mjs
      8.4 KB · ~   2.2 KB  node_modules/@supabase/realtime-js/dist/module/RealtimeChannel.js
      8.3 KB · ~   2.1 KB  node_modules/@supabase/realtime-js/dist/module/RealtimeClient.js
      8.2 KB · ~   3.1 KB  node_modules/react-router/dist/production/lib/hooks.js
      8.2 KB · ~   2.5 KB  src/kanban/api.ts
      7.9 KB · ~   2.4 KB  src/afazeres/ModalTarefa.tsx
      7.7 KB · ~   2.4 KB  src/navegacao/pedacos.ts
      7.6 KB · ~   2.0 KB  node_modules/@supabase/auth-js/dist/module/lib/webauthn.js
      7.5 KB · ~   2.3 KB  node_modules/@floating-ui/core/dist/floating-ui.core.mjs
      7.4 KB · ~   2.3 KB  src/permissoes/telas.ts
      7.3 KB · ~   2.8 KB  node_modules/react/cjs/react.production.js
      7.1 KB · ~   1.8 KB  node_modules/@supabase/auth-js/dist/module/GoTrueAdminApi.js
      6.9 KB · ~   2.1 KB  node_modules/@floating-ui/dom/dist/floating-ui.dom.mjs
      6.9 KB · ~   1.8 KB  node_modules/@supabase/auth-js/dist/module/lib/helpers.js
      6.9 KB · ~   2.6 KB  node_modules/react-router/dist/production/lib/router/utils.js
      6.9 KB · ~   2.1 KB  node_modules/@radix-ui/react-collection/dist/index.mjs
      6.5 KB · ~   2.0 KB  src/notificacoes/SinoNotificacoes.tsx
      6.2 KB · ~   1.9 KB  node_modules/react-router/dist/production/lib/dom/lib.js
      6.2 KB · ~   2.1 KB  node_modules/@tanstack/query-core/build/modern/queryObserver.js
      6.1 KB · ~   2.0 KB  node_modules/@tanstack/query-core/build/modern/query.js
      5.6 KB · ~   1.7 KB  src/componentes/MenuDoUsuario.tsx
      5.4 KB · ~   1.7 KB  node_modules/@radix-ui/react-dismissable-layer/dist/index.mjs
      5.4 KB · ~   1.7 KB  src/tech/BolhaSugestao.tsx
      5.2 KB · ~   1.3 KB  node_modules/iceberg-js/dist/index.mjs
      4.6 KB · ~   1.4 KB  src/afazeres/BolhaExecucao.tsx
      4.6 KB · ~   1.4 KB  src/paginas/Entrar.tsx
      4.5 KB · ~   1.4 KB  node_modules/@radix-ui/react-dialog/dist/index.mjs
      4.2 KB · ~   1.3 KB  node_modules/@tanstack/query-core/build/modern/queryClient.js
      4.2 KB · ~   1.3 KB  src/chat/ProvedorChat.tsx
      4.0 KB · ~   1.2 KB  src/notificacoes/AlertaTrocaSenha.tsx
      4.0 KB · ~   1.0 KB  node_modules/@supabase/auth-js/dist/module/lib/webauthn.errors.js
      3.9 KB · ~   1.2 KB  src/chat/api.ts
      3.8 KB · ~   1.2 KB  src/chat/BalaoChat.tsx
      3.7 KB · ~   1.2 KB  node_modules/@radix-ui/react-popper/dist/index.mjs
      3.6 KB · ~   1.1 KB  src/chat/grupos/frasesSistema.ts
      3.6 KB · ~   1.1 KB  src/afazeres/api.ts
      3.5 KB · ~   1.1 KB  node_modules/@radix-ui/react-focus-scope/dist/index.mjs
      3.5 KB · ~   1.1 KB  src/chat/cache.ts
      3.5 KB · ~   1.1 KB  src/main.tsx
      3.4 KB · ~   1.1 KB  src/autenticacao/RecuperarSenha.tsx
      3.4 KB · ~   1.0 KB  node_modules/scheduler/cjs/scheduler.production.js
      3.3 KB · ~   1.0 KB  src/notificacoes/api.ts
      3.3 KB · ~   1.0 KB  node_modules/@tanstack/query-core/build/modern/mutation.js
      3.2 KB · ~   0.8 KB  node_modules/@supabase/realtime-js/dist/module/lib/serializer.js
      3.2 KB · ~   1.2 KB  node_modules/react-dom/cjs/react-dom.production.js
      3.1 KB · ~   1.0 KB  node_modules/react-remove-scroll/dist/es2015/SideEffect.js
      3.1 KB · ~   0.9 KB  node_modules/react-router/dist/production/lib/dom/ssr/components.js
      3.1 KB · ~   0.9 KB  node_modules/@floating-ui/react-dom/dist/floating-ui.react-dom.mjs
      3.0 KB · ~   0.8 KB  node_modules/@supabase/auth-js/dist/module/lib/fetch.js
  … mais 265
(o comprimido por fonte é a fatia do bruto × o comprimido do arquivo: estimativa; o total por arquivo é exato)
```

## Depois (frente 2)

```
JS inicial: 208.6 KB comprimidos (gzip 9, pelo index.html) em 15 arquivos — teto 250 KB, aviso 225 KB
JS inicial: 208.6 KB comprimidos (gzip 9) · 684.2 KB brutos · 15 arquivos — teto 250, aviso 225 ✅
Por arquivo (comprimido · bruto):
    131.8 KB ·   417.7 KB  assets/index-DmxIH-Sv.js
     52.2 KB ·   203.5 KB  assets/supabase-Bv4JKmmz.js
      7.4 KB ·    19.4 KB  assets/hooks-DTf8pmnR.js
      5.2 KB ·    15.5 KB  assets/useBaseQuery-DGOWvY1D.js
      3.1 KB ·     8.0 KB  assets/react-SIfiwpqq.js
      2.7 KB ·     7.1 KB  assets/removable-BBQuWpl8.js
      1.4 KB ·     2.9 KB  assets/components-DVWQqkqZ.js
      1.3 KB ·     3.5 KB  assets/react-dom-x9LNwWQc.js
      1.1 KB ·     2.3 KB  assets/canais-CYJn1aRH.js
      0.8 KB ·     1.3 KB  assets/createLucideIcon-Dil53cPt.js
      0.5 KB ·     1.0 KB  assets/tslib.es6-Tae09705.js
      0.5 KB ·     1.1 KB  assets/useInfiniteQuery-BwCYtm9y.js
      0.3 KB ·     0.4 KB  assets/jsx-runtime-0vZSBttN.js
      0.3 KB ·     0.4 KB  assets/QueryClientProvider-OuN2uZ6A.js
      0.1 KB ·     0.1 KB  assets/useQuery-Bz4CIw6j.js
Por pacote (node_modules) — 531.2 KB brutos (bruto · ~comprimido):
    174.2 KB · ~  55.1 KB  react-dom
     94.1 KB · ~  24.1 KB  @supabase/auth-js
     37.0 KB · ~  13.4 KB  react-router
     33.3 KB · ~  11.3 KB  @tanstack/query-core
     29.8 KB · ~   7.7 KB  @supabase/realtime-js
     26.5 KB · ~   8.4 KB  tailwind-merge
     25.1 KB · ~   6.4 KB  @supabase/phoenix
     21.1 KB · ~   5.4 KB  @supabase/storage-js
     14.8 KB · ~   3.8 KB  @supabase/postgrest-js
     10.4 KB · ~   3.3 KB  @radix-ui/react-toast
     10.0 KB · ~   2.6 KB  @supabase/supabase-js
      8.8 KB · ~   3.1 KB  lucide-react
      7.7 KB · ~   3.0 KB  react
      6.9 KB · ~   2.2 KB  @radix-ui/react-collection
      5.4 KB · ~   1.7 KB  @radix-ui/react-dismissable-layer
      5.2 KB · ~   1.3 KB  iceberg-js
      3.4 KB · ~   1.1 KB  scheduler
      2.8 KB · ~   0.7 KB  @supabase/functions-js
      2.6 KB · ~   0.8 KB  @radix-ui/react-presence
      2.4 KB · ~   0.9 KB  @tanstack/react-query
      2.3 KB · ~   0.7 KB  @radix-ui/react-slot
      1.6 KB · ~   0.5 KB  @radix-ui/react-context
      1.2 KB · ~   0.4 KB  @radix-ui/react-use-controllable-state
      1.0 KB · ~   0.5 KB  tslib
      0.9 KB · ~   0.3 KB  @radix-ui/primitive
      0.5 KB · ~   0.2 KB  @radix-ui/react-primitive
      0.5 KB · ~   0.1 KB  @radix-ui/react-compose-refs
      0.4 KB · ~   0.1 KB  @radix-ui/react-use-effect-event
      0.4 KB · ~   0.1 KB  clsx
      0.4 KB · ~   0.1 KB  @radix-ui/react-visually-hidden
      0.3 KB · ~   0.1 KB  @radix-ui/react-portal
      0.2 KB · ~   0.1 KB  @radix-ui/react-use-callback-ref
      0.0 KB · ~   0.0 KB  @radix-ui/react-use-layout-effect
Por pasta (código nosso) — 153.8 KB brutos (bruto · ~comprimido):
     19.1 KB · ~   6.0 KB  src/App.tsx
     14.8 KB · ~   4.9 KB  (sem fonte)
     12.9 KB · ~   4.1 KB  src/componentes/Layout.tsx
      9.7 KB · ~   3.1 KB  src/navegacao/pedacos.ts
      7.4 KB · ~   2.3 KB  src/permissoes/telas.ts
      5.6 KB · ~   1.8 KB  src/componentes/MenuDoUsuario.tsx
      4.5 KB · ~   1.4 KB  src/chat/ProvedorChat.tsx
      4.1 KB · ~   1.3 KB  src/componentes/ui
      3.9 KB · ~   1.2 KB  src/chat/api.ts
      3.9 KB · ~   1.2 KB  src/chat/BalaoChat.tsx
      3.5 KB · ~   1.1 KB  src/chat/cache.ts
      3.3 KB · ~   1.0 KB  src/notificacoes/api.ts
      2.9 KB · ~   0.9 KB  src/lib/recarga.ts
      2.8 KB · ~   0.9 KB  src/chat/cacheMensagens.ts
      2.8 KB · ~   0.9 KB  src/espiao/FaixaEspiao.tsx
      2.7 KB · ~   0.9 KB  src/main.tsx
      2.7 KB · ~   0.9 KB  src/lib/medicao.ts
      2.6 KB · ~   0.8 KB  src/autenticacao/api.ts
      2.5 KB · ~   0.8 KB  src/notificacoes/SinoNotificacoes.tsx
      2.5 KB · ~   0.8 KB  src/chat/consultas.ts
      2.3 KB · ~   1.1 KB  src/chat/canais.ts
      2.3 KB · ~   0.7 KB  src/tech/regras.ts
      2.1 KB · ~   0.7 KB  src/chat/grupos
      2.1 KB · ~   0.7 KB  src/autenticacao/ProvedorSessao.tsx
      1.7 KB · ~   0.5 KB  src/perfil/api.ts
      1.6 KB · ~   0.5 KB  src/lib/aoVivo.ts
      1.5 KB · ~   0.5 KB  src/lib/versaoNova.ts
      1.4 KB · ~   0.5 KB  src/autenticacao/abertura.ts
      1.4 KB · ~   0.5 KB  src/navegacao/enderecosAntigos.ts
      1.3 KB · ~   0.4 KB  src/perfil/tema.ts
      1.3 KB · ~   0.4 KB  src/kanban/janela
      1.3 KB · ~   0.4 KB  src/chat/notificacoes
      1.2 KB · ~   0.4 KB  src/perfil/SeletorTemaRapido.tsx
      1.2 KB · ~   0.4 KB  src/afazeres/meuTrabalho.ts
      1.2 KB · ~   0.4 KB  src/autenticacao/guardas.tsx
      1.1 KB · ~   0.4 KB  src/busca/BotaoBuscaGeral.tsx
      1.1 KB · ~   0.4 KB  src/utilitarios/tipos.ts
      1.0 KB · ~   0.3 KB  src/chat/rede.ts
      0.9 KB · ~   0.3 KB  src/componentes/Marca.tsx
      0.7 KB · ~   0.2 KB  src/componentes/AvisoAoVivoPausado.tsx
      0.7 KB · ~   0.2 KB  src/chat/presenca.ts
      0.7 KB · ~   0.2 KB  src/autenticacao/inatividade.ts
      0.7 KB · ~   0.2 KB  src/componentes/pedacosDaCasca.ts
      0.6 KB · ~   0.2 KB  src/componentes/AvisoVersaoNova.tsx
      0.6 KB · ~   0.2 KB  src/chat/chamadas
      0.6 KB · ~   0.2 KB  src/notificacoes/AlertasNaCasca.tsx
      0.6 KB · ~   0.2 KB  src/chat/posicao.ts
      0.5 KB · ~   0.1 KB  src/lib/pedacoDaCasca.ts
      0.4 KB · ~   0.1 KB  src/kanban/setores.ts
      0.4 KB · ~   0.1 KB  src/navegacao/rotas.ts
      0.4 KB · ~   0.1 KB  src/espiao/api.ts
      0.4 KB · ~   0.1 KB  src/notificacoes/AvisosUrgentesNaCasca.tsx
      0.4 KB · ~   0.1 KB  src/lib/opacidadeFlutuantes.ts
      0.4 KB · ~   0.1 KB  src/tech/JanelaSugestaoNaUrl.tsx
      0.4 KB · ~   0.1 KB  src/permissoes/motor.ts
      0.4 KB · ~   0.1 KB  src/chat/recursos.ts
      0.3 KB · ~   0.1 KB  src/tech/abrirSugestao.ts
      0.3 KB · ~   0.1 KB  src/lib/telaPequena.ts
      0.3 KB · ~   0.1 KB  src/lib/supabase.ts
      0.3 KB · ~   0.1 KB  src/tablet/presenca.ts
  … mais 10
Por arquivo de fonte — 684.9 KB brutos (bruto · ~comprimido):
    170.5 KB · ~  53.8 KB  node_modules/react-dom/cjs/react-dom-client.production.js
     58.1 KB · ~  14.9 KB  node_modules/@supabase/auth-js/dist/module/GoTrueClient.js
     26.5 KB · ~   8.4 KB  node_modules/tailwind-merge/dist/bundle-mjs.mjs
     25.1 KB · ~   6.4 KB  node_modules/@supabase/phoenix/priv/static/phoenix.mjs
     21.1 KB · ~   5.4 KB  node_modules/@supabase/storage-js/dist/index.mjs
     19.1 KB · ~   6.0 KB  src/App.tsx
     14.8 KB · ~   3.8 KB  node_modules/@supabase/postgrest-js/dist/index.mjs
     14.8 KB · ~   4.9 KB  (sem fonte)
     12.9 KB · ~   4.1 KB  src/componentes/Layout.tsx
     10.4 KB · ~   3.3 KB  node_modules/@radix-ui/react-toast/dist/index.mjs
      9.9 KB · ~   2.5 KB  node_modules/@supabase/supabase-js/dist/index.mjs
      9.7 KB · ~   3.1 KB  src/navegacao/pedacos.ts
      8.4 KB · ~   2.2 KB  node_modules/@supabase/realtime-js/dist/module/RealtimeChannel.js
      8.3 KB · ~   2.1 KB  node_modules/@supabase/realtime-js/dist/module/RealtimeClient.js
      8.2 KB · ~   3.1 KB  node_modules/react-router/dist/production/lib/hooks.js
      7.6 KB · ~   2.0 KB  node_modules/@supabase/auth-js/dist/module/lib/webauthn.js
      7.4 KB · ~   2.3 KB  src/permissoes/telas.ts
      7.3 KB · ~   2.8 KB  node_modules/react/cjs/react.production.js
      7.1 KB · ~   1.8 KB  node_modules/@supabase/auth-js/dist/module/GoTrueAdminApi.js
      6.9 KB · ~   1.8 KB  node_modules/@supabase/auth-js/dist/module/lib/helpers.js
      6.9 KB · ~   2.6 KB  node_modules/react-router/dist/production/lib/router/utils.js
      6.9 KB · ~   2.2 KB  node_modules/@radix-ui/react-collection/dist/index.mjs
      6.3 KB · ~   2.0 KB  node_modules/react-router/dist/production/lib/dom/lib.js
      6.2 KB · ~   2.1 KB  node_modules/@tanstack/query-core/build/modern/queryObserver.js
      6.1 KB · ~   2.0 KB  node_modules/@tanstack/query-core/build/modern/query.js
      5.6 KB · ~   1.8 KB  src/componentes/MenuDoUsuario.tsx
      5.4 KB · ~   1.7 KB  node_modules/@radix-ui/react-dismissable-layer/dist/index.mjs
      5.2 KB · ~   1.3 KB  node_modules/iceberg-js/dist/index.mjs
      4.5 KB · ~   1.4 KB  src/chat/ProvedorChat.tsx
      4.2 KB · ~   1.3 KB  node_modules/@tanstack/query-core/build/modern/queryClient.js
      4.0 KB · ~   1.0 KB  node_modules/@supabase/auth-js/dist/module/lib/webauthn.errors.js
      3.9 KB · ~   1.2 KB  src/chat/api.ts
      3.9 KB · ~   1.2 KB  src/chat/BalaoChat.tsx
      3.5 KB · ~   1.1 KB  src/chat/cache.ts
      3.4 KB · ~   1.1 KB  node_modules/scheduler/cjs/scheduler.production.js
      3.3 KB · ~   1.0 KB  src/notificacoes/api.ts
      3.3 KB · ~   1.0 KB  node_modules/@tanstack/query-core/build/modern/mutation.js
      3.2 KB · ~   0.8 KB  node_modules/@supabase/realtime-js/dist/module/lib/serializer.js
      3.2 KB · ~   1.2 KB  node_modules/react-dom/cjs/react-dom.production.js
      3.1 KB · ~   1.0 KB  node_modules/react-router/dist/production/lib/dom/ssr/components.js
      3.0 KB · ~   0.8 KB  node_modules/@supabase/auth-js/dist/module/lib/fetch.js
      3.0 KB · ~   1.1 KB  node_modules/@tanstack/query-core/build/modern/utils.js
      2.9 KB · ~   0.9 KB  src/lib/recarga.ts
      2.8 KB · ~   0.9 KB  src/chat/cacheMensagens.ts
      2.8 KB · ~   0.9 KB  src/espiao/FaixaEspiao.tsx
      2.7 KB · ~   0.9 KB  src/main.tsx
      2.7 KB · ~   1.0 KB  node_modules/react-router/dist/production/lib/router/history.js
      2.7 KB · ~   0.9 KB  src/lib/medicao.ts
      2.7 KB · ~   1.3 KB  node_modules/react-router/dist/production/lib/components.js
      2.6 KB · ~   0.8 KB  src/autenticacao/api.ts
      2.6 KB · ~   0.8 KB  node_modules/@radix-ui/react-presence/dist/index.mjs
      2.5 KB · ~   0.6 KB  node_modules/@supabase/auth-js/dist/module/lib/errors.js
      2.5 KB · ~   0.8 KB  src/notificacoes/SinoNotificacoes.tsx
      2.5 KB · ~   0.8 KB  src/chat/consultas.ts
      2.5 KB · ~   0.8 KB  src/componentes/ui/Notificacao.tsx
      2.3 KB · ~   0.7 KB  node_modules/@radix-ui/react-slot/dist/index.mjs
      2.3 KB · ~   1.1 KB  src/chat/canais.ts
      2.3 KB · ~   0.7 KB  src/tech/regras.ts
      2.2 KB · ~   0.6 KB  node_modules/@supabase/auth-js/dist/module/lib/base64url.js
      2.1 KB · ~   0.7 KB  src/autenticacao/ProvedorSessao.tsx
  … mais 170
(o comprimido por fonte é a fatia do bruto × o comprimido do arquivo: estimativa; o total por arquivo é exato)
```
