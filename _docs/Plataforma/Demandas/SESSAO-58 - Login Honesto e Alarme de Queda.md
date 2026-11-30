---
titulo: "SESSAO-58 — O login não mente quando o servidor cai, e um alarme avisa o dono"
tipo: demanda
status: entregue no ramo
data: 2026-11-30
atualizado: 2026-11-30
tags: [plataforma, demanda, area/acesso-usuarios, area/publicacao-infra, area/tiny-n8n]
---

# 🎯 SESSAO-58 — O login não mente quando o servidor cai, e um alarme avisa o dono

> Gravada pela fila do Escritório em 30/11/2026, a partir do pedido do dono (o texto abaixo é o pedido, fiel). Status: `🔨 em desenvolvimento`.

## Leitura da sessão

- Mapas: [[MOC - Acesso e Usuarios]] · [[MOC - Publicacao e Infra]] · [[MOC - Tiny e n8n]]
- Banco: [[Banco - Usuarios Acesso e Logs]]
- Design: [[Design - Navegacao Menu Cabecalho e Perfil]]
- Lições do tema: [[Memoria - Acesso Seguranca e Credenciais]] · [[Memoria - Publicacao Vercel e Funcoes]]

## O pedido do dono (texto fiel)

**Origem:** incidente de 29 e 30/11, investigado com o dono na madrugada de 30/11 (Cowork, só leitura no banco vivo e nos registros da Supabase). O pedido dele foi: **"manda para a fila os ajustes sugeridos, pois isso não pode mais acontecer"**.
- **Confira se o número 58 está livre na main.**
- A demanda **não existe no cofre**. Este pedido é a demanda inteira. O primeiro passo é gravá-la (veja "Regras desta mesa").

> **Segunda tentativa (30/11, depois da 01:00).** A primeira (`sessao-58-login-honesto-e-alarme`) parou no meio da frente 1: o limite de uso do modelo acabou, e nada foi commitado nem publicado. Comece do zero a partir da main. Não reaproveite a mesa antiga.

## O que aconteceu (registros da Supabase, lidos em 30/11 ~00:15)

- **29/11, 11:34 UTC (08:34 de Brasília):** o servidor de dados da Supabase (PostgREST) registrou `Warp server error: Thread killed by timeout manager` e reiniciou sozinho.
- **Desde 11:35 UTC:** todas as chamadas das funções do servidor para `/rest/v1/` passaram a voltar **401**. As funções registraram `PGRST303 — JWT issued at future`. Exemplos:
  - `processar-timers-disparo`: "Processar Timers Error";
  - `tiny-auth-refresh`: "[CRITICAL ERROR] Erro ao ler token do banco";
  - `verificar-vendas-disparo`: "Erro ao buscar membros";
  - `enviar-proximo-disparo`: respondeu 500 a cada minuto.
- As chamadas do navegador com o acesso da pessoa logada também foram recusadas, quase todas.
- **O servidor de login (Auth) continuou bem:** renovar a sessão, pedir o e-mail de recuperação e o próprio `/auth/v1/health` respondiam normalmente.
- **As chaves não mudaram:** as chaves JWT são de 3 meses atrás (a atual em ECC, a anterior em HS256, ainda válida). As chaves antigas estão ligadas, e as permissões do `service_role` e do `authenticator` estão normais.
- **Nenhuma atualização do banco** desde 24/11.
- **Resolveu em 30/11, 03:17 UTC (00:17 de Brasília),** quando o dono reiniciou o projeto (Settings → General → Restart project). A partir daí, zero recusas.
- **Ficou quase 16 horas fora e ninguém soube.**
  - O dono só percebeu porque saiu da conta, tentou entrar e recebeu **"Usuário ou senha incorretos."** Ele achou que tinha esquecido a senha: pediu recuperação, trocou a senha direto no banco e continuou recebendo "senha incorreta".
  - Os tablets, os disparos do Comercial e a renovação do acesso ao Tiny ficaram parados o tempo todo. A última renovação do Tiny gravada foi em 29/11, 09:30 UTC.

## Por que o login disse "senha incorreta" (código de hoje, `supabase/functions/autenticacao/index.ts`, versão 18 no ar)

Na ação `entrar`:
1. `travaBloqueada(trava)` lê `plt_pin_tentativas` e **ignora o `error`**. Com o 401, `data` vem vazio, e a função segue como se não houvesse trava.
2. A busca em `plt_usuarios` pelo usuário ou e-mail também **ignora o `error`**. `linha` vem `null`.
3. `!linha` cai em `travaErrou(trava)`, que também falha calada, e devolve **401 "Usuário ou senha incorretos."**
4. A função **nunca chegou** a conferir a senha em `/auth/v1/token`.

O mesmo jeito de escrever (ler sem olhar o `error` e tratar "não veio nada" como "não existe") aparece em outras ações da mesma função: PIN, tablet, convite, trocar senha etc.

## O que fazer

### Frente 1 · Login honesto (função `autenticacao` + telas de entrada)
- **Toda leitura e escrita no banco dentro da `autenticacao` confere o `error`.**
  - "Não achou a linha" (sem erro) é uma coisa. "O banco recusou ou não respondeu" é outra.
  - Faça um ajudante único. Não espalhe `if (error)` copiado.
- **Falha do banco ou do servidor de login → resposta 503**, com um código próprio (ex.: `{ erro: 'indisponivel' }`) e a frase:
  > *"O sistema está com instabilidade para entrar. Sua senha não foi recusada — tente de novo em alguns minutos."*
  - **Não conta como tentativa errada:** nada de `travaErrou` quando a falha é do servidor, para ninguém ser bloqueado por causa de uma queda.
  - Vale para **todas** as ações da função que dizem "incorreto", "não encontrado" ou "inválido" para quem está do outro lado: `entrar`, as de PIN (`pin-verificar`, `pin-identificar`, `entrar-pin`), `tablet-entrar`, `setor-pin-conferir`, `convite-info`, `trocar-senha` e `alterar-senha`.
- **A tentativa em `/auth/v1/token`:**
  - credencial errada (400 do Auth) → continua "Usuário ou senha incorretos.";
  - erro 5xx, sem resposta ou fora do tempo → 503 "instabilidade";
  - a regra do DESATIVADO continua igual.
- **O erro de verdade vai para o registro da função** em uma linha clara, com a ação, o código (ex.: `PGRST303`) e a mensagem. Nunca a senha, o PIN ou o token.
- **Nas telas de entrada** (computador, modo tablet com PIN do setor e PIN da pessoa):
  - o 503 aparece como **aviso de instabilidade**: âmbar, com o ícone de alerta da casa, diferente do vermelho de senha errada;
  - o botão vira **"Tentar de novo"**;
  - o campo de senha **não é limpo**.
- **Compatibilidade:** o site antigo, com a função nova, mostra a frase do 503 como erro comum, o que já é melhor que hoje. O site novo, com a função antiga, segue como hoje. Nada quebra se as duas subirem em momentos diferentes.
- **Sem mudança de banco**, a menos que seja indispensável. Se for, numere a partir de `20261130100000_`.

### Frente 2 · Termômetro do sistema (função nova `saude`)
- Uma função nova, `supabase/functions/saude/`, com **`verify_jwt = false`** no `config.toml`. Ela é chamada de fora, pelo vigia da frente 3.
- Ela testa as peças que caíram em 29/11 e devolve **200** se tudo está bem ou **503** se alguma falhou:
  - **dados pela chave do servidor:** uma leitura mínima (1 linha, coluna pequena) numa tabela pequena e estável, pelo mesmo cliente `servidor` que as funções usam. Foi exatamente isso que quebrou;
  - **login:** `GET /auth/v1/health`;
  - **relógio:** a hora do banco (`now()`, por uma leitura que já exista ou uma função mínima) comparada com a hora da função. Diferença maior que 60 s = falha.
- **A resposta** diz só o essencial, sem dado de ninguém e sem chave. Exemplo:
  ```json
  { "ok": false, "partes": { "dados": "falhou: PGRST303", "login": "ok", "relogio": "ok" }, "hora": "..." }
  ```
- **Barata:** uma requisição de cada tipo, sem varrer tabela e com tempo-limite curto em cada teste (ex.: 5 s). Vai ser chamada a cada 5 minutos.

### Frente 3 · O vigia e o alarme (fora da Supabase, para avisar mesmo quando ela cai)
- **Um fluxo do n8n** (o n8n da casa roda na Hostinger, fora da Supabase) gravado no repositório como arquivo para importar. Siga o lugar e o padrão onde a casa já guarda fluxos do n8n.
  - A cada 5 minutos, chama a `saude`.
  - **2 falhas seguidas** (503, sem resposta ou fora do tempo) → **alarme**:
    > *"⚠️ Plataforma Domoby com problema desde HH:MM: [partes que falharam]. Se ninguém consegue entrar: Supabase → projeto Fabrica → Settings → General → Restart project."*
  - **Ao voltar** → *"✅ Plataforma Domoby voltou ao normal às HH:MM (ficou X min com problema)."*
  - **Não repete o alarme** a cada 5 minutos. No máximo um lembrete por hora enquanto durar.
  - **Canal (provisória):** e-mail para o dono, com um nó de WhatsApp pronto e desligado, para o dono ligar se quiser. O endereço e o número ficam como campos do fluxo para o dono preencher na importação. **Não escreva e-mail nem telefone de ninguém no repositório.**
- **O que não fazer:** importar o fluxo no n8n de produção. Isso fica com o dono, em "Para ligar com o dono", passo a passo, em português de gente, com print se ajudar.

### Frente 4 · O cofre aprende
- **Lição na Memória de Aprendizado** (na nota de tema certa): o sintoma ("ninguém entra; os registros das funções dizem `PGRST303 JWT issued at future`"), a causa (o servidor de dados da Supabase reiniciou em estado ruim; não foram as chaves nem o código) e o remédio (Restart project).
- **Roteiro curto "Quando ninguém consegue entrar"**, no lugar onde a casa guarda roteiros de operação. Se não houver um, no handoff e linkado nos Próximos Passos:
  1. abrir a `saude` no navegador;
  2. olhar os registros das funções;
  3. Restart project;
  4. se não resolver, chamado no suporte da Supabase com a frase do erro.

## Fora do escopo
- Mudar a região do projeto (o dono decidiu não migrar agora).
- Mexer nas chaves, nos segredos ou na configuração da Supabase.
- Reescrever as outras funções. Se achar nelas o mesmo "erro vira não encontrado", **liste no reporte**, não corrija.
- Painel de saúde dentro da plataforma (pode virar ideia no handoff).

## Critérios de aceite
- [ ] Com o banco recusando (simule o `error` do cliente nos testes), o `entrar` responde 503 com a frase de instabilidade, **não** conta tentativa errada e **não** diz "senha incorreta".
- [ ] Senha errada de verdade continua "Usuário ou senha incorretos." e conta tentativa. A trava das 5 tentativas segue igual.
- [ ] O mesmo vale para as ações de PIN, tablet, convite e troca de senha.
- [ ] A tela de entrada (computador e tablet) mostra o aviso âmbar com "Tentar de novo" e sem limpar a senha. Prints em computador, 375 e 768.
- [ ] A `saude` devolve 200 com tudo bem e 503 apontando a parte que falhou. Testes cobrem dados, login e relógio falhando, um de cada vez.
- [ ] O fluxo do n8n está no repositório: 2 falhas seguidas dão alarme, a volta avisa, sem repetir a cada 5 minutos e sem e-mail ou telefone gravado.
- [ ] Lição e roteiro no cofre.

## Regras da execução (fila do Escritório)

- O dono não responde durante a execução: o que faltar vira decisão provisória registrada. As provisórias já sabidas: o canal do alarme (e-mail, WhatsApp desligado), 2 falhas seguidas, intervalo de 5 min, lembrete de 1 h e limite de 60 s no relógio.
- Funções: alterar `autenticacao` e criar `saude` no repositório; a publicação é do publicador.
- Não pode: mexer em segredo, chave, credencial ou n8n de produção. Nada de e-mail, telefone ou senha de ninguém no repositório.

## Resultado (preencher ao entregar)

Entregue no ramo em 30/11/2026 pela fila — [[handoff_2026_11_30_sessao58_login_honesto_alarme|handoff]] · [[SESSAO-58|diário]]. Nada publicado; o vigia no n8n fica para o dono importar.
