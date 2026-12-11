---
titulo: "SESSAO-76 — diário (permissões, parte 3, etapa 1)"
tipo: execucao
data: 2026-12-11
atualizado: 2026-12-11
tags: [plataforma, execucao, permissoes, espiao, testes]
---

# 📓 SESSAO-76 — diário

Demanda: [[SESSAO-76 - Permissoes Pendencias e Ambiente de Teste]] · handoff: [[handoff_2026_12_11_sessao76_permissoes_pendencias]] · guia das etapas 76a/76b: [[SESSAO-76-como-testar]]

## 0 · A base (11/12, ~05:05)

- A mesa nasceu da branch da 75 (último commit `95a2031`). `git log origin/main..HEAD`: os commits da 74/75 e os 7 da main que a 75 r3 trouxe por cherry-pick (a 79 e o cofre da Interleads).
- `git fetch origin main` + `git cherry HEAD origin/main`: a main não andou desde a 75 r3 (último commit da main `9d474d4`, 10/12 05:15). Os três "+" do `git cherry` são os commits que a 75 trouxe com conflito resolvido (o conteúdo está na mesa; nenhum commit novo a trazer). **A SESSAO-80 ainda não está na main**: fica para a 76c.
- Geradores na base: `gerar.mjs --conferir` e `espiao-filtro.mjs --conferir` → "igual".

## 1 · Frente 1 — a dívida do espião das portas que gravam

**O ponto de partida:** a 75 deixou 105 portas (voláteis) lendo tabela marcada sem o filtro. O guarda de cada tabela marcada já protegia as gravações NAS tabelas marcadas; faltava (a) a porta enxergar a linha do teste de fora, (b) as gravações em tabelas **sem** marca.

**O que foi feito:**
- `scripts/permissoes/espiao-filtro.mjs` ganhou o segundo gerador (`gerarEscrita`) → `supabase/migrations/20261211370000_plt_espiao_portas_escrita.sql` (581 KB, trava de impressão digital): o filtro nas 105 + as listas `RECUSA_DENTRO` (73, recusa no começo do corpo), `IGNORA_DENTRO` (3, `return` sem gravar), `TROCAS_ESCRITA` (`plt_fn_registrar_log`: o "visto agora" só fora do teste) e `PODE_DENTRO` (13, com o motivo). `--conferir` cobre os dois arquivos.
- `SO_O_REAL` ganhou `fn_estoque_contar` e `fn_estoque_por_produto` (a 320000 regerada: só esses dois corpos mudam).
- `20261211360000_plt_espiao_estoque.sql` (à mão, da versão viva da SESSAO-48): os 3 gatilhos por comando dos números do estoque e o recontar com `c.espiao is null` (o comentário no meio da linha comentou o `) x` na 1ª versão — trocado por `/* */`).
- `20261211380000_plt_espiao_so_o_real.sql`: o navegador não grava direto nas 12 tabelas sem marca que as regras deixam gravar (achadas por `pg_policies` com INSERT/UPDATE/DELETE/ALL fora das marcadas). A função de gatilho NÃO é security definer (olha o `current_user`). **1ª versão com `or`**: a chave de serviço caiu em "permission denied for function fn_espiao_atual" — achado pelo ambiente de teste ao gravar o PIN ([[Memoria - Testes e Validacao ao Vivo#A-319|A-319]]); virou dois `if`.
- `espiao-divida.json` = `[]`; `espiao.mjs` bloco 8: "nenhuma porta (de leitura ou que grava) lê tabela marcada sem o filtro" + "a lista da dívida está vazia". O `delete from` deixou de contar como leitura nos dois lados ([[Memoria - Banco e SQL 2#E-423|E-423]]: `plt_fn_desprogramar_entrega` era falso positivo).
- **A varredura de escrita** `supabase/testes/permissoes/espiao-escrita.mjs` (entrou no `npm run test:banco`):
  1. o dono, dentro do teste, chama as **198 portas que gravam** com os ids reais (e de novo com o card copiado); depois de cada uma, a impressão de **122 tabelas** (public, plt_privado, storage, realtime, auth: contagem + md5 do conteúdo, só `espiao is null` nas marcadas) tem que ser igual; ponto de volta por chamada;
  2. o que o navegador grava direto nas 12 tabelas (update e delete de tudo) — nada real muda; recusa com a frase; o "visto agora" sem erro; fora do teste passa; a chave de serviço passa (com e sem o dono no teste);
  3. o fato no card do teste não muda nada real;
  4. de fora (um admin e o dono de volta ao real), as 198 com os ids do teste: nada do teste muda;
  5. os números do estoque medidos a cada passo (entra, muda, sai) + o recontar com uma peça do teste viva + a contagem por produto igual dentro e fora + a prova da prova (a peça real muda os números);
  6. os 8 sinais ao vivo, um por um: dentro 0, fora ≥ 1;
  7. o guarda estático: toda porta que grava (ela ou as funções que chama) tabela sem marca está numa das listas (87 portas) e as listas não citam porta que não existe.
- **Discrimina:** `node supabase/testes/permissoes/espiao-escrita.mjs --sem-correcao` (sem as 3 atualizações da 76) → **6 falhas** (as 11 portas de configuração, o navegador direto, a frase, o estoque e o recontar). Com elas: **29 conferências, verde**.
- As 11 portas que a varredura achou **fora** da dívida (não liam tabela marcada, gravavam o real): `plt_fn_definir_limite_execucoes`, `_definir_nascimento`, `_estoque_definir_cobertura` / `_corte` / `_top_x`, `_pcp_ocultos_dias`, `_pessoa_entrar`, `_setor_qualidade_definir`, `_tiny_entrega_ligar`, `_tiny_estoque_ligar` / `_desligar`.

## 2 · Frente 3 — o ambiente de teste (`scripts/teste-permissoes/`)

- `semente.mjs`: o banco local como na Supabase (papéis, `auth.uid/jwt/role`, uso do esquema `auth`, **privilégios padrão** dados ao papel logado antes das migrations, para as revogações delas valerem como lá), as 13 pessoas "TESTE …" + o cargo "TESTE Admin Financeiro" e os dados de mentira.
- `servidor.mjs`: o "Supabase de mentira" (HTTP + websocket feito à mão, sem dependência nova): `/auth/v1` (token por senha e por renovação, `user`, `logout`, `admin/users`), `/rest/v1` (`rest.mjs`: a tradução do formato do PostgREST — colunas, apelido, uma relação, eq/neq/gt/gte/lt/lte/like/ilike/is/in/cs/cd/ov, `not.`, `or=`, order, limit/offset, contagem, objeto único, insert/upsert/update/delete, rpc), `/storage/v1` (subir, assinar, baixar, listar, apagar — gravando em `storage.objects` como a pessoa, com as regras do armário), `/functions/v1` (a `autenticacao` **de verdade**: `nucleo.ts` importado no Node; a Interleads falsa; o resto "nada sai"), `/realtime/v1/websocket` (o Phoenix 2.0.0: entrar, sair, batida, broadcast; o que o banco grava em `realtime.messages` sai para quem ouve o tópico). Cada chamada roda como a pessoa do token (papel e `request.jwt.claim.sub`), numa fila (o PGlite é uma conexão só).
- `subir.mjs`: monta, semeia, sobe o servidor, grava os PINs pela função de verdade (setor MONTAGEM = 76; pessoas 7601–7603), sobe o app com `vite.teste-permissoes.config.ts` (o `.env.local` NÃO é lido: pasta de ambiente própria, endereço conferido "127.0.0.1"; cache por porta), imprime os logins, guarda os PIDs em `.teste-permissoes/<porta>.pid`. `--conferir`: login do gestor, abertura, a arquivada recusada, o app respondendo.
- `desligar.mjs`: pede `POST /local/desligar` e, se não sair, `taskkill /PID … /T /F` só nos PIDs guardados.
- **A queda (05:53):** derrubei os servidores com `Stop-Process` em todo `node.exe` com "sessao-76" no comando — o agente e o Escritório caíram juntos; o trabalho ficou na mesa sem commit ([[Memoria - Git Shell e Windows 2#E-422|E-422]]). Retomada: commits por frente e o "desligar" por PID.
- **Duas cópias ao mesmo tempo (provado, retomada):** cópia A (app 5710, servidor 5709) no ar; a B `--conferir` (5679) subiu, logou, abriu e saiu com a A no ar; depois uma C (5946) no ar junto com a A: um card criado na A (`TESTE so na copia A`) aparece na A e **não** na C; o login de uma não vale na outra (401); `desligar 5946` derrubou só a C e a A continuou respondendo; depois `desligar` derrubou a A.
- `matriz.mjs`: a matriz gerada do catálogo + do banco do ambiente (quem tem cada permissão = a conta pronta de cada pessoa de teste; o tablet pelo cargo) → A: 106 do catálogo + 6 de fora; B: 89 + 18 (a lista exata no cabeçalho de cada arquivo). `--fila` copia para `_escritorio/handoffs/` sem apagar marcações; `--conferir` reprova se o catálogo mudou.

## 3 · Frente 2 — o `<Pode>` e o guarda do front

- Botões que passaram a perguntar: Chat ("Novo grupo" → `chat.grupo.criar`; fixar mensagem; "@todos"), Sugestões (arrastar e mover na ficha → `inicio.sugestoes.mover`), Configurações (o limite, a qualidade e o PIN do setor → `configuracoes.setores.limite/qualidade/pin`; os setores da pessoa → `configuracoes.equipe.vinculos`; os avisos dos outros → `configuracoes.avisos.dos_outros`; o nível Admin nos cargos → `super.cargos_admin`), Modo espião ("Convidar pessoa" → `super.convidados`). Comercial e Dashboards já perguntavam.
- `src/permissoes/guardaDosBotoes.test.ts`: (1) toda ação do catálogo aparece numa pergunta da tela ou está em `EXCECOES` com o motivo (modo, aviso, decidido pelo banco, e **39 da operação** como dívida para a 76c); (2) a exceção paga sai da lista; (3) nas telas cobertas, todo arquivo que grava pergunta a permissão ou está em `EXCECOES_ARQUIVO` com o motivo.

## 4 · Os testes

- `npm run lint` limpo · `tsc -b` limpo · vitest **189 arquivos, 1.568 ✔** · build: ver o reporte.
- build verde (JS inicial 240,2 KB comprimidos, teto 250).
- `test:banco`: `banco2`–`banco5` paravam na medição de tempo do bloco da 79 (319, 605, 351, 315 ms contra o teto de 300; na 75: 288–299) — o computador estava ocupado por outras mesas. **A/B:** a bateria antiga inteira sem as 3 atualizações da 76 → 193,9 ms; com → 189,4 ms (uma atrás da outra, as duas verdes); e o bloco num banco novo: 9–10 ms nos dois. As provas das permissões rodadas à parte: verdes (201 · 5.823 · 5.070). **`banco6` e `banco7` (seguidas): COMPLETAS E VERDES** — 3.511 ✔ cada; a medição da 79 em 263,8 e 267,3 ms.

## 5 · O navegador (o ambiente, antes da queda e na retomada)

Prints em `Handoffs/imagens/sessao76/`: 01 o gestor entrou; 02 **metade A** — o quadro da MONTAGEM do gestor (cards de mentira na fila e trabalhando); 03 **metade A** — o PCP pelo endereço direto leva o gestor para a casa; 04 **metade B** — o super admin abre um teste no Modo espião (a faixa roxa); 05 **metade B** — "Encerrar e apagar tudo" pela função de login de verdade; 06 o ambiente no celular (390). Achado no caminho: o "meu trabalho" dava 403 (o papel logado sem uso do esquema `auth` no banco local) — corrigido na semente.

## 6 · Rodada 2 (a revisão r1)

1. **O ambiente local recusava gravação que a Supabase aceita** (o tema do Meu Perfil, até fora do teste): `rest.mjs` punha `returning to_jsonb(linha)` em toda gravação, e o papel logado não lê `plt_usuarios` inteira (leitura por coluna) → `42501`. Agora, como o PostgREST, só há `returning` com `Prefer: return=representation`, e só das colunas do `select=` (numa consulta com `with … returning`). O `--conferir` ganhou 6 gravações diretas pelo próprio supabase-js, fora do teste (o tema e a fila de prioridade do gestor, uma visão salva criada e apagada, um caminhão, um setor) e a recusa do tema dentro de um teste. Era a mesma causa do 403 do "meu trabalho" visto antes ([[Memoria - Testes e Validacao ao Vivo#E-424|E-424]]).
2. **Faltava um commit da main:** `08bee01` (só o cofre) trazido por cherry-pick (`aff333e`). A SESSAO-80 entrou na main depois da revisão (05:42 em diante) — para a 76c.
3. **O tema de dentro do teste dizia "tente de novo":** `salvarTema` repassa a frase do modo espião (`ehRecusaDoEspiao`), o Meu Perfil e o seletor rápido mostram a mensagem do erro, e no Meu Perfil a marcação volta ao tema guardado (antes ficava no escolhido). Teste: `src/perfil/api.tema.test.ts`. Prints `r2-01` (fora: grava), `r2-02` (dentro: a frase, a marcação em "Claro"), `r2-03` (o mesmo a 390).

## Etapa 76b · os testes do escritório no navegador (11/12, 11:10–12:25, fila)

- **O que:** a metade B da matriz (107 linhas) no ambiente local (`npm run teste:permissoes`, app na 5490), sem mudar código. Resultado: **70 ✅ · 31 ❌ · 6 ⏭️**, com o resumo por causa no topo da matriz (`_escritorio/handoffs/sessao-76-matriz-B.md`); prints em `%USERPROFILE%\.escritorio\telas\domoby\sessao-76b-testes-escritorio\`.
- **Como:** uma varredura por pessoa (perfil do motor, menu e cada endereço direto) e, por linha, o par de fronteira; a recusa do banco pela mesma chamada da tela repetida como quem não pode ([[Memoria - Testes e Validacao ao Vivo#A-320|A-320]]).
- **Os ❌ mais graves (para a 76c):** de dentro do modo espião o envio direto para cliente REAL sai; "Encerrar e apagar" falha quando a conta temporária já entrou (os registros de atividade dela travam a exclusão); qualquer pessoa grava tarefa para outra pelo banco; o Gestor (membro comum) troca nome e descrição de grupo; o Gestor não consegue cadastrar ("Você não pode mudar a área desta pessoa."); Entregador e Tablet têm as permissões do chat e não chegam à tela. Lista completa no resumo da matriz.
- **Limites do ambiente:** gravação em lote (`columns=`), Interleads falsa sem modelos e sem conferir permissão, sem armário de arquivos, anexo de mentira das sugestões sem tipo.
- **Erro meu:** [[Memoria - Testes e Validacao ao Vivo#E-425|E-425]] (o ajuste do Personalizado substituído e devolvido).
- **Desligado** pelo `npm run teste:permissoes:desligar` (PIDs 25140 e 19736).
- **Rodada 2 (revisão):** B-074 e B-075 estavam ✅ sem print. Refeitas pela tela no ambiente (porta 5400): "Novo campo" em Utilitários e "Mudar" o prazo em PCP › Pedidos ocultos (45 dias e de volta a 30), com o "não pode" da Admin Fin. e do Adm PCP. Prints `B-074-*` e `B-075-*`. Desligado pelos PIDs 17960 e 12572.
