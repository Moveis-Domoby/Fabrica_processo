---
titulo: "SESSAO-58 — diário de execução"
tipo: execucao
data: 2026-11-30
atualizado: 2026-11-30
tags: [execucao, sessao-58, area/acesso-usuarios, area/publicacao-infra]
---

# 📓 SESSAO-58 — O login honesto, o termômetro e o vigia (diário)

Fila do Escritório, 30/11/2026 (2ª tentativa — a 1ª parou por limite de uso, nada commitado; começou do zero a partir da main `5121c02`). Demanda: [[SESSAO-58 - Login Honesto e Alarme de Queda]]. Handoff: [[handoff_2026_11_30_sessao58_login_honesto_alarme]].

## Leitura

Camada 1 (`CLAUDE.md` + Regras de Ouro); o pedido 2×; [[MOC - Acesso e Usuarios]], [[MOC - Publicacao e Infra]], [[MOC - Tiny e n8n]]; [[Banco - Usuarios Acesso e Logs]] (fim); o fluxo de alerta que já existe (`domoby-alerta-erro-automacoes.json`, o padrão `$env.SUPABASE_FABRICA_URL`); `supabase/functions/autenticacao/index.ts` inteiro (1379 linhas); `src/autenticacao/api.ts`, `src/paginas/Entrar.tsx`, `src/tablet/ModalPinOperador.tsx`, `TecladoPin`, `BadgeEstado` (o ícone de alerta da casa é o `AlertTriangle` do estado "atenção").

Numeração conferida em todas as mesas: topo era D-402 / E-331 / A-267 → usei **D-403, D-404, E-332, E-333, A-268**. Migration: `20261130100000` (a faixa que o pedido mandou).

## Base (antes de mexer)

`npm test`: 124 arquivos / 864 testes verdes. `npm run test:banco`: TUDO VERDE.

## Frente 1 · login honesto — commit `d048ef8`

- **Decisão técnica:** o miolo da função foi de `index.ts` para **`nucleo.ts`** (sem `Deno.*`, sem import `npm:`), numa fábrica `criarAtendimento(ambiente)`; o `index.ts` só cria o cliente (agora com **fetch com tempo-limite de 10 s**) e chama `Deno.serve`. O corpo das ações ficou no mesmo nível de recuo de antes para a diferença mostrar só o que mudou. Transformação feita por roteiro com troca exata (cada trecho conferido como único) — 17 + 31 trocas.
- **Ajudante único:** `banco(onde, consulta)` devolve `data` ou lança `Indisponivel`; `bancoComRegra` devolve o erro da REGRA (23xxx, 22xxx, P0001 — único repetido etc.) para as ações que já o tratavam (409 "já existe") e lança o resto; `bancoTalvez` para o que é só registro (trilha `plt_logs_atividade`, `travaLimpar`, marcar `pin_busca` antigo, `plt_fn_senha_usado`) — loga e não derruba o gesto; `tentarSenha` para `/auth/v1/token` (5xx, 429, exceção/tempo → `Indisponivel`; 400/403 voltam para a ação); `login(onde, chamada)` para `auth.getUser` e `auth.admin.*` (status 0, ≥ 500, 429 ou `AuthRetryableFetchError` → queda).
- **A porta:** `Indisponivel` cai no `catch` geral → uma linha no registro `autenticacao: indisponivel {"acao","onde","codigo","mensagem"}` e **503 `{ erro: <frase>, codigo: 'indisponivel' }`**. Frase por ação (provisória [[D-404 - O login honesto queda do servidor e aviso de instabilidade nunca senha incorreta|D-404]]).
- **Mudança de comportamento além do pedido, por honestidade:** `trocar-senha` gravava `senha_padrao=false` calado — agora a falha é 503 (repetir conclui). Escritas que já conferiam o erro (criar/editar usuário, PIN do setor) ficaram como estavam; os "desfazer" (rollback) seguem melhor esforço.
- **Tipos:** com o cliente injetado como `any`, o `tsc` do projeto (que agora enxerga o `nucleo.ts` pelo teste) pediu anotações em 6 pontos (`(data ?? []) as {...}[]`, `String(m ?? '')`, `_req` no `entrarPin`).
- **Site:** `ErroInstabilidade` em `api.ts` (503 + `codigo`, ou 502/503/504 sem corpo da função, ou sem resposta); `AvisoInstabilidade` (âmbar `atencao-*`, `AlertTriangle`, `role="alert"`, botão opcional "Tentar de novo"); `Entrar` (estado `aviso` separado do `erro`; o botão vira "Tentar de novo"; senha e PIN do setor não se limpam); `ModalPinOperador` (o "Tentar de novo" reenvia o mesmo PIN, ou o nome escolhido no PIN duplicado).
- **Testes:** `src/autenticacao/loginHonesto.test.ts` (31 — banco de mentira com regra por consulta), `api.instabilidade.test.ts` (4), `Entrar.test.tsx` (+3), `src/tablet/ModalPinOperador.test.tsx` (2, novo).

## Frente 2 · termômetro — commit `ff76f22`

- `supabase/functions/saude/termometro.ts` (puro) + `index.ts` (liga as peças). Dados: `plt_setores` `select id limit 1`; login: `GET /auth/v1/health` com a chave pública; relógio: `rpc plt_fn_saude_hora` × relógio da função (ponto médio antes/depois; > 60 s = falha). As três em paralelo, 5 s cada (`AbortController` + corrida). Falha mostra só o código (ou mensagem curta sem URL).
- **Atualização do banco `20261130100000_plt_saude_hora.sql`:** nenhuma leitura existente devolvia `now()` sem varrer (a `plt_fn_dash_agora` é o painel inteiro) → função mínima, só estrutura, execução só `service_role`. Bateria: bloco "SESSAO-58" (3 ✔).
- **Tropeço:** o bloco 33 da bateria (gancho do token) lia a frase do DESATIVADO de `autenticacao/index.ts` → `frase33: null`, 1 ✘. Corrigido apontando para `nucleo.ts` (A-268).
- `supabase/config.toml` novo, só com `[functions.saude] verify_jwt = false` (não havia o arquivo; a publicação é pelo conector, que recebe o mesmo valor).
- Testes: `src/saude/termometro.test.ts` (8 — cada parte falhando sozinha, fora do tempo, a função de hora ainda não ligada, nenhuma URL na resposta).

## Frente 3 · vigia no n8n — commit `0412a4d`

- `_docs/Fabrica n8n/domoby-vigia-saude-plataforma.json`, gerado por roteiro (o código do nó de decisão escrito à parte e embutido). Nós: agendamento 5 min → Configuração (campos vazios) → HTTP GET `{{$env.SUPABASE_FABRICA_URL}}/functions/v1/saude` (15 s, resposta completa, nunca estoura; erro de rede segue) → Código (memória em `$getWorkflowStaticData('global')`) → e-mail (SMTP) + WhatsApp (HTTP genérico, `disabled: true`).
- `src/saude/vigia.test.ts` (7) roda **o próprio `jsCode` do arquivo** com relógio de mentira: 1 falha não avisa; 2 dão alarme ("desde 08:35" no fuso de Brasília); 3 h = alarme + 2 lembretes; volta avisa 1 vez com a duração; `simular_falha`; o arquivo sem e-mail/telefone, WhatsApp desligado.
- Nota [[N8N - Vigia da Plataforma]] + ligação nos dois mapas; provisórias em [[D-403 - O alarme de queda da plataforma e-mail 2 falhas 5 min lembrete de 1 h|D-403]].
- **Tropeço (shell):** crase dentro de `node -e "…"` no Git Bash vira substituição de comando — duas vezes (teste da tela e bloco da bateria); resolvido escrevendo com a ferramenta de arquivo. (Já é a lição [[Memoria - Git Shell e Windows 1#E-9|E-9]] em espírito: editar com a ferramenta de arquivo.)

## Frente 4 · o cofre aprende

[[Memoria - Acesso Seguranca e Credenciais#E-332|E-332]] (ler sem olhar o erro), [[Memoria - Publicacao Vercel e Funcoes#E-333|E-333]] (o incidente: sintoma, causa, remédio), [[Memoria - Acesso Seguranca e Credenciais#A-268|A-268]] (função testável sem Deno); uma linha nas Regras de Ouro; o roteiro "Quando ninguém consegue entrar" no handoff (a casa não tem pasta de roteiros de operação), ligado nos Próximos Passos.

## Validação no navegador (porta 5158, site local contra o banco de produção — a função publicada ainda é a ANTIGA)

1. Senha errada de propósito com o usuário de teste → "Usuário ou senha incorretos." (resposta real da função no ar).
2. Queda simulada **só no navegador** (rota interceptada devolvendo 503 + código): aviso âmbar, botão "Tentar de novo", senha mantida, campo sem vermelho — computador, 768 e 375; modo tablet com o PIN do setor mantido e "Tentar de novo".
3. Entrar com o usuário de teste → Meu painel (o site novo com a função antiga funciona: compatibilidade).
- Os prints mostravam o e-mail do usuário de teste → refeitos com "usuario.teste" no campo; o print da senha errada foi refeito com a resposta 401 simulada (a real foi vista no passo 1).
- Não visto na tela: o "quem é você?" do tablet (precisa do PIN de um setor) — coberto pelo teste de tela.

## Outras funções com o mesmo jeito de ler (listadas, não corrigidas — fora do escopo)

- `api/index.ts`: 6 leituras sem olhar o erro (a chave da API → "chave inválida" numa queda; pedido por número; cards/setores) e 1 gravação calada (último uso da chave).
- `calcular-rota/index.ts`: 2 leituras (`linha`, `guardado`).
- `geocodificar/index.ts`: 3 leituras (`linha`, `cacheados`, `agora`).
- (As funções do Comercial/Tiny que o incidente mostrou — `processar-timers-disparo`, `tiny-auth-refresh`, `verificar-vendas-disparo`, `enviar-proximo-disparo` — não estão no repositório.)

## Testes no fim

Ver o handoff, seção 8 (lint, tipos, montagem, testes, bateria do banco).
