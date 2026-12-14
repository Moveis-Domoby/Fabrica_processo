---
titulo: "Memória de aprendizado — Acesso Seguranca e Credenciais"
tipo: memoria-tema
tema: acesso
atualizado: 2026-11-18
tags: [memoria, aprendizado, tema/acesso]
---

# 🧠 Memoria - Acesso Seguranca e Credenciais

> Lições deste tema, movidas de [[PLT - Memoria de Aprendizado]] em 18/11/2026 sem reescrever. Entrada nova entra **aqui**, na seção do tipo dela, com o id no título (`### E-NNN`); o próximo número livre está no índice.

## 🔴 Erros e correções (E-NN)

### E-2

- [2026-08-11] **E-02** · OAuth de usuário em fluxo servidor-a-servidor expirou e derrubou produção → **correção:** Service Account para máquina-a-máquina. → promovida

### E-3

- [2026-08-??] **E-03** · Token do Tiny vazou num print e teve que ser trocado → **correção:** credencial nunca em chat/print/nota; colar direto na ferramenta. → promovida

### E-12

- [2026-08-26] **E-12** (Claude Code) · A string de conexão do Postgres não era aceita pelo driver e o erro dizia só `Invalid URL` — a senha continha **`#`**, que em URL começa o fragmento e faz o resto da string sumir **em silêncio** → **correção:** o aplicador de migrations passou a fatiar a string à mão (corte na ÚLTIMA arroba) e entregar a senha crua ao driver, em vez de mandar o dono editar/escapar a própria senha. **Lição geral: credencial não passa por parser de URL; e diagnosticar segredo é conferir FORMA (tem `#`? tem espaço? quantas arrobas?), nunca imprimir conteúdo.**

### E-13

- [2026-08-26] **E-13** (Claude Code) · Primo do [[Memoria - Acesso Seguranca e Credenciais#E-12|E-12]]: valor com `#` em arquivo `.env` é cortado em silêncio por leitores dotenv (o `#` vira comentário) → **correção:** valor com `#`/espaço sempre **entre aspas duplas** no `.env`; em campo de formulário (painel), sempre cru e sem aspas. Documentado no próprio `.env.example`.

### E-50

- [2026-09-27] **E-50** (Claude Code, achado na SESSAO-26 — o erro é da S03) · Os `revoke select (cpf, convite_token, pin_hash)` de `plt_usuarios` **nunca valeram em produção**: o Supabase concede SELECT na TABELA inteira ao `authenticated` por padrão, e no Postgres o grant de tabela passa por cima de revoke por coluna. Ensaio [[Memoria - Testes e Validacao ao Vivo#A-11|A-11]] no banco real, como `authenticated`: CPF 3/3, hash do PIN 1/1, token de convite 3/3 legíveis por qualquer logado. O harness não pegou porque no PGlite o `authenticated` não tem grant de tabela ([[Memoria - Banco e SQL 1#E-14|E-14]] de novo: permissão só se prova no banco real) → **correção:** migration 38 troca para `revoke select` da tabela + `grant select` coluna a coluna (menos as sensíveis e a data de nascimento), com o dono aprovando (resposta 6). **Lição: esconder coluna é `revoke` da TABELA + `grant` das colunas permitidas — e conferir com `has_column_privilege` no banco real; revoke de coluna sozinho é enfeite. Consequência permanente: coluna nova em `plt_usuarios` só é legível pelo navegador com `grant select (coluna)` explícito.** → promovida (regra 10 do CLAUDE.md, junto com o `--so` para sessões em paralelo)

### E-134

- [2026-10-21] **E-134** (Claude Code, SESSAO-38 · F4) · No ensaio no banco real (bloco `DO` com `RAISE`), li `plt_presenca_segmentos` logo depois de `set_config('role','authenticated')` — "permission denied" (a tabela é fechada, como deve) e o ensaio parou antes da prova → **correção:** voltar a `role postgres` antes de cada leitura de conferência e só usar `authenticated` para chamar as portas. **Lição: no ensaio como `authenticated`, trocar de papel é por trecho — porta como a pessoa, conferência como dono.**

### E-160

- [2026-10-27] **E-160** (Claude Code, SESSAO-41) · `recuperarSenha.ts` (a lógica) e `RecuperarSenha.tsx` (a tela) na mesma pasta: no Windows o nome é o mesmo para o sistema — o `tsc` acusou "differs only in casing" e o Vite guardou o arquivo errado em cache (tela de entrada em branco no navegador) → **correção:** a lógica virou `trocaDeSenha.ts` e o servidor de visualização foi reiniciado. **Lição: nunca dois arquivos com o mesmo nome em caixas diferentes; tela em branco depois de renomear = reiniciar o servidor de visualização.**

### E-243

- [2026-11-09] **E-243** (Claude Code, SESSAO-47 · frente da entrega) · O tamanho do pacote inicial medido numa cópia sem `.env.local` saiu **149,5 KB** — errado: sem as variáveis do ambiente o construtor joga fora o cliente do banco inteiro → **correção:** com variáveis de mentira (sem valor nenhum) o número bate com o da pasta principal (231 KB). **Lição: pacote se mede com as variáveis presentes (de mentira, numa cópia isolada).**

### E-332

- [2026-11-30] **E-332** (Claude Code, [[SESSAO-58 - Login Honesto e Alarme de Queda|SESSAO-58]]) · **Ler sem olhar o `error` transforma queda em "senha incorreta".** Em 29/11 o servidor de dados recusou a chave de serviço por ~16 h; a função de entrada lia a trava e a pessoa com `const { data } = await …maybeSingle()` — `data` vinha vazio, "não achei" virava "Usuário ou senha incorretos." (e ainda contava tentativa errada). O dono achou que tinha esquecido a senha, trocou a senha no banco e continuou recusado. **Correção:** um ajudante único (`banco` em `supabase/functions/autenticacao/nucleo.ts`) — sem erro e sem linha = "não existe"; com erro = queda → 503 `{ erro: <frase de instabilidade>, codigo: "indisponivel" }`, sem contar tentativa, com uma linha no registro (ação, onde, código, mensagem). Na tela, aviso âmbar com "Tentar de novo". **Regra:** `data` vazio só significa "não existe" se o `error` foi olhado. As outras funções do servidor ainda leem assim (lista no handoff da 58).

## 🟢 Acertos que viraram padrão (A-NN)

### A-50

- [2026-10-02] **A-50** (Claude Code, SESSAO-27) · **Painel do navegador do app escondido não desenha: `requestAnimationFrame` e `ResizeObserver` não disparam até ele pintar** (e a captura de tela dá "não terminou de desenhar"). Medir por script logo após abrir a página pode mostrar o estado de ANTES do primeiro quadro (o canvas "em 100%"). **Como conferir:** tirar uma captura (força o desenho) e só então medir; e não concluir "o código não roda" sem essa prova — com marcas temporárias no console (tiradas antes do commit), a montagem aparecia e o ajuste só vinha depois do desenho.

### A-66

- [2026-10-16] **A-66** (Claude Code, SESSAO-32) · **Banco aplicado → conferência pessoa por pessoa no banco real → só então o site.** Script no scratchpad (`conferir-78.mjs`): para cada pessoa ativa, `begin; set local role authenticated; request.jwt.claims` com a identidade dela → as portas novas (com e sem rota, Visão do dia, bolinha contra a visão antiga) → tempo do servidor por `clock_timestamp()` no mesmo pacote → `rollback` (nada fica gravado). Pegou o [[Memoria - Banco e SQL 1#E-103|E-103]] que o harness não pegava; depois da correção: 6/6 sem erro, abertura p50 11 ms, Visão do dia p50 27 ms, bolinha idêntica à visão antiga. Completa o [[Memoria - Migrations Aplicador e Ensaio 1#E-73|E-73]] (banco e site juntos): entre os dois, a prova como o navegador chama.

### A-75

- [2026-10-17] **A-75** (Claude Code, SESSAO-33 — em casa) · **Conferir porta nova no banco real pelo conector sem gravar nada: bloco `DO` que termina em `RAISE`.** `set_config('request.jwt.claims', …)` + `set local role authenticated` como o dono e depois como outra pessoa; mede-se com `clock_timestamp()`; o `RAISE` no fim devolve o resultado na mensagem e desfaz tudo (não depende de `begin…rollback`, cujo resultado o conector não devolve). **Medir 5× no mesmo bloco:** a 1ª chamada é fria (unidades 84 ms, painel 28 ms) e as seguintes dão o número de verdade (1,6–2,1 ms) — um número só engana. Completa o [[Memoria - Acesso Seguranca e Credenciais#A-66|A-66]] quando não há script à mão.

### A-115

- [2026-10-27] **A-115** (Claude Code, SESSAO-41) · **"A sessão expira" se diagnostica no REGISTRO DO SERVIDOR, não no código.** Os registros do login (auth_logs) mostraram entradas da conta do tablet de minutos em minutos sem nenhuma saída entre elas e só UMA sessão viva no fim do dia; as recusas "sessão não encontrada" vinham da função de login validando o token. Causa: trocar a senha pelo admin derruba todas as sessões da conta (o servidor de login faz isso de propósito) — e a entrada pelo PIN do setor trocava a senha a cada entrada. Remédio padrão para conta de DISPOSITIVO: senha DERIVADA no servidor (HMAC da chave de serviço com o id da conta), estável, nunca guardada; e `signOut({ scope: 'local' })` para sair só do aparelho.

### A-123

- [2026-10-28] **A-123** (Claude Code, ajuste 28/10) · **"O aviso não chegou" se investiga pela LINHA DO TEMPO do servidor antes de mexer no tempo real:** os `edge_logs` (via `query_logs`) trazem em `log_attributes` quem chamou (`request.sb.auth_user`), a sessão (`…jwt.authorization.payload.session_id`), o IP e o caminho de cada requisição — dá para remontar quem estava logado, onde, e o que cada aba fez (recarregou = `plt_fn_abertura`; saiu = `/auth/v1/logout`; o aviso abriu = `plt_fn_senha_pedidos`). Junto com uma leitura do banco (os pedidos e os avisos com as horas) provou que o 1º pedido não existiu (e-mail digitado errado) — o websocket estava certo. Duas aberturas no mesmo segundo depois de um login = duas abas.

### A-207

- [2026-11-09] **A-207** (Claude Code, SESSAO-47 · frente da entrega) · **Cópia isolada sem `.env.local`: testes de tela e montagem rodam com variáveis de mentira** (`VITE_SUPABASE_URL=https://teste.invalid`, `VITE_SUPABASE_ANON_KEY=chave-de-teste-sem-valor`) — nenhum segredo lido, e o pacote sai com o tamanho de verdade.

### A-222

- [2026-11-12] **A-222** (Claude Code, ajuste da SESSAO-48 — a plataforma como aplicativo) · **Ícone de aplicativo sem programa de imagem:** uma página HTML no rascunho que desenha o mesmo SVG do favicon (a fonte Poppins 700 copiada do `node_modules/@fontsource/poppins/files/` para o lado da página) e o Edge sem janela fotografando com `--default-background-color=00000000` (fundo transparente), `--force-device-scale-factor=1` e `--window-size=N,N`. Abaixo de ~500 px o Edge desenha a página mais larga e corta a foto no canto de cima à esquerda ([[Memoria - Front Telas e React 1#E-265|E-265]]) — com o SVG preso em (0,0) e do tamanho N, o corte sai exato (192 e 180 conferidos com `file`). Ícone adaptável do Android ("maskable"): quadrado cheio, desenho a 80% (a bolinha do canto passava da zona segura de 40% do raio). Conferir no site montado (`npm run preview`) carregando cada ícone (`naturalWidth`) e o cartão (`application/manifest+json`).

### A-260

- [2026-11-23] **A-260** (Claude Code, SESSAO-56) · **Chave de serviço externo na URL:** nenhuma mensagem de erro pode levar a URL (nem `e.message`) — registrar só o nome do buscador e o código da resposta.

### A-268

- [2026-11-30] **A-268** (Claude Code, SESSAO-58) · **Função do servidor testável sem Deno:** o miolo vai para um módulo sem `Deno.*` e sem import `npm:` (`nucleo.ts`, `termometro.ts`), com o banco, a rede e o registro **injetados**; o `index.ts` só liga as peças (`createClient` + `Deno.serve`). O Vitest chama a porta com um banco de mentira que recusa consulta a consulta (um construtor encadeável cujo `then` pergunta a uma regra do teste). Lembrar: a bateria do banco que lia texto do `index.ts` precisa apontar para o módulo novo (o bloco 33 lia a frase do DESATIVADO). Publicar os dois arquivos juntos.

### E-391

- [2026-12-03] **E-391** (Claude Code, SESSAO-69 — o incidente da publicação do Chat 2.0) · **Uma função de regra sem permissão derruba a leitura da TABELA INTEIRA:** a `20261202100000` fez `revoke all ... from authenticated` em `plt_privado.fn_chat_figurinha_pode_ler(text)`, usada na regra de leitura das figurinhas em `storage.objects`. O Postgres confere o `execute` de toda função citada nas regras de SELECT da tabela antes de ler qualquer linha — então **toda** leitura de arquivo privado de quem está logado deu "permission denied" (chat, anexos dos cards e sugestões; o link assinado voltava 400) de 02:21 a ~03:01 de 03/12. Os envios seguiam (as regras de gravar não usam a função), por isso nada parecia "quebrado" no banco. O portão não viu porque o banco de teste não tinha o esquema `storage` (a regra nem nascia) e roda como dono. *Correção:* `grant execute ... to authenticated` (migration `20261203100000`, aplicada à mão pelo orquestrador com o OK do dono) + a **varredura** "nenhuma função citada em regra de `authenticated`/`public` sem `execute` para `authenticated`" e a leitura de `storage.objects` **como `authenticated`** num banco irmão que nasce com `storage` (bloco `sessao-69-permissoes.mjs`) — itens fixos do portão ([[Memoria - Testes e Validacao ao Vivo#A-297|A-297]]). Regra: **função de regra = `security definer` + grant para `authenticated`; nunca `revoke` de `authenticated` numa função que alguma regra usa.**

### E-410

- [2026-12-09] **E-410** (Claude Code, SESSAO-74) · **Comparar com um valor vazio abre a trava:** na regra "sem PIN, só quem executa passa — ou quem digitou o próprio PIN", escrevi `not (pode_executar or (p_operador = v_sessao and pode_pin))`. Sem PIN, `p_operador = v_sessao` é **nulo**, o "ou" vira nulo, o "não" vira nulo e o `if` **não dispara**: a logística passava pela trava de executar. Quem pegou foi a bateria antiga ("a logística não move card"). **Correção:** toda comparação com parâmetro que pode vir vazio dentro de uma trava vai em `coalesce(…, false)`. Ligação: [[Memoria - Banco e SQL 1]].

### A-310

- [2026-12-09] **A-310** (Claude Code, SESSAO-74) · **Trocar as regras de acesso sem perder nada: a bateria antiga vira a prova de equivalência.** Uma "ponte" só do teste reconverte cada pessoa que os blocos antigos montam pelas colunas antigas (papel, módulos, setores) pela regra de reserva, no modo exato; assim as 3.039 provas antigas de "pode" e "não pode" passaram a provar o motor novo. Junto: "ninguém perdeu nada" compara, pessoa a pessoa, **as funções antigas de verdade** (rodando no banco de antes) com o motor novo — 26 contas × 184 permissões.

### A-311

- [2026-12-09] **A-311** (Claude Code, SESSAO-74) · **A matriz de permissões se gera do catálogo:** para cada porta que cita uma permissão, chame-a duas vezes com o cargo "tudo menos esta" e "tudo"; a única diferença entre as chamadas é a permissão, então o resultado TEM que mudar (recusa × passa, ou dados diferentes). Permissão nova entra sozinha; o que a chamada genérica não prova vira um caso montado (`supabase/testes/permissoes/cenarios.mjs`).

### E-431

- [2026-12-14] **E-431** (Claude Code, SESSAO-81, fila) · **A regra de reserva da conversão desfez a decisão do cargo nas contas que caíram nela.** A conversão de 08/12 dava a quem não estava na lista nominal o cargo mais próximo e, como ajuste individual, "tudo o que a pessoa tinha e o cargo não dá". O cargo Tablet do setor tinha sido decidido SEM chat e SEM sugestões ([[D-608 - As contas de modo ficam com o que a tela delas abre|D-608]]) — e a reserva devolveu os 7 códigos às 6 contas de tablet, como ajuste. A bateria provava o cargo, não as contas reais. **Correção:** a atualização que tira exatamente os 7 códigos das contas de aparelho (autorizada pelo dono, 14/12) e a prova no banco das provas: toda conta de tablet sem ajuste individual. **Regra:** regra de "cobrir o antes" na conversão tem que respeitar o que a decisão TIRA do cargo — a lista do que se tira por decisão entra como exceção na própria reserva; e a conferência de depois olha as contas, não só os cargos.

### A-324

- [2026-12-14] **A-324** (Claude Code, SESSAO-81, fila) · **Apagar coluna com guarda dentro da própria atualização:** a atualização que apaga confere, ANTES, que nenhuma função dos esquemas da plataforma nem regra de leitura ainda cita a coluna (sem comentário e sem texto entre aspas; "papel" só quando é o da pessoa — o apelido da tabela, o new/old do gatilho dela, a lista do insert, o set do update) e **falha sem apagar** se achar. O guarda fica no banco (`plt_privado.fn_colunas_antigas_citadas()`) e a bateria das permissões o prova nos dois sentidos (limpo → vazio; com o gatilho antigo de volta → a atualização falha e as colunas ficam).
